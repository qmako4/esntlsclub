const ASSISTANT_ROOT = "whatsapp-assistant/";
const MESSAGE_ROOT = `${ASSISTANT_ROOT}messages/`;
const DEFAULT_MODEL = "gpt-4.1-mini";
const DEFAULT_GRAPH_VERSION = "v27.0";

const assistantCors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Admin-Session, X-Admin-Secret",
  "Cache-Control": "no-store"
};

function assistantJson(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...assistantCors, "Content-Type": "application/json; charset=utf-8" }
  });
}

function cleanText(value, max = 4000) {
  return String(value || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
}

function safeId(value) {
  return cleanText(value, 180).replace(/[^A-Za-z0-9._:-]/g, "_") || crypto.randomUUID();
}

function messageKey(id) {
  return `${MESSAGE_ROOT}${safeId(id)}.json`;
}

function maskPhone(value) {
  const phone = cleanText(value, 40);
  if (phone.length < 5) return "Customer";
  return `${phone.slice(0, 3)}••••${phone.slice(-2)}`;
}

function now() {
  return new Date().toISOString();
}

function appendEvent(record, type, details = {}) {
  const events = Array.isArray(record.events) ? record.events : [];
  events.push({ type, at: now(), ...details });
  record.events = events.slice(-30);
  record.updatedAt = now();
  return record;
}

async function readRecord(env, id) {
  if (!env.BUCKET) throw new Error("BUCKET binding is not configured");
  const object = await env.BUCKET.get(messageKey(id));
  if (!object) return null;
  return JSON.parse(await object.text());
}

async function writeRecord(env, record) {
  await env.BUCKET.put(messageKey(record.id), JSON.stringify(record, null, 2), {
    httpMetadata: { contentType: "application/json; charset=utf-8" }
  });
  return record;
}

function publicRecord(record) {
  if (!record) return null;
  const { from, ...safe } = record;
  return { ...safe, customer: { phone: record.customer?.phone || maskPhone(from), name: record.customer?.name || "" } };
}

async function listRecords(env, status, limit = 100) {
  if (!env.BUCKET) throw new Error("BUCKET binding is not configured");
  const listed = await env.BUCKET.list({ prefix: MESSAGE_ROOT, limit: Math.min(Math.max(Number(limit) || 100, 1), 200) });
  const records = [];
  for (const item of listed.objects || []) {
    const object = await env.BUCKET.get(item.key);
    if (!object) continue;
    try {
      const record = JSON.parse(await object.text());
      if (!status || status === "all" || record.status === status) records.push(record);
    } catch {
      // Ignore a partial object rather than breaking the review queue.
    }
  }
  records.sort((a, b) => String(b.receivedAt || b.updatedAt || "").localeCompare(String(a.receivedAt || a.updatedAt || "")));
  return records.slice(0, Math.min(Math.max(Number(limit) || 100, 1), 200));
}

async function verifyMetaSignature(body, signature, secret) {
  if (!secret || !signature || !String(signature).startsWith("sha256=")) return false;
  const expected = String(signature).slice(7);
  if (!/^[a-f0-9]{64}$/i.test(expected)) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(String(secret)),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"]
  );
  const bytes = new Uint8Array(expected.match(/.{2}/g).map((part) => parseInt(part, 16)));
  return crypto.subtle.verify("HMAC", key, bytes, new TextEncoder().encode(body));
}

function webhookMessages(payload) {
  const messages = [];
  for (const entry of payload?.entry || []) {
    for (const change of entry?.changes || []) {
      const value = change?.value || {};
      const contacts = new Map((value.contacts || []).map((contact) => [String(contact.wa_id || ""), cleanText(contact.profile?.name, 120)]));
      for (const message of value.messages || []) {
        const type = cleanText(message.type, 40) || "unknown";
        let text = "";
        if (type === "text") text = message.text?.body || "";
        else if (type === "button") text = message.button?.text || message.button?.payload || "";
        else if (type === "interactive") text = message.interactive?.button_reply?.title || message.interactive?.list_reply?.title || "";
        else if (message.image?.caption) text = message.image.caption;
        if (!text) text = `[Customer sent a ${type} message]`;
        messages.push({
          id: cleanText(message.id, 180),
          from: cleanText(message.from, 40),
          name: contacts.get(String(message.from || "")) || "",
          type,
          text: cleanText(text),
          timestamp: message.timestamp ? new Date(Number(message.timestamp) * 1000).toISOString() : now()
        });
      }
    }
  }
  return messages.filter((message) => message.id && message.from);
}

function shopifyDomain(env) {
  return String(env.SHOPIFY_STORE_DOMAIN || "").replace(/^https?:\/\//, "").replace(/\/+$/, "");
}

async function shopifyGraphql(env, query, variables = {}) {
  const domain = shopifyDomain(env);
  const token = String(env.SHOPIFY_ADMIN_ACCESS_TOKEN || "");
  if (!domain || !token) return null;
  const response = await fetch(`https://${domain}/admin/api/${env.SHOPIFY_API_VERSION || "2026-04"}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": token },
    body: JSON.stringify({ query, variables })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.errors?.length) throw new Error(`Shopify lookup failed: ${JSON.stringify(data.errors || data).slice(0, 500)}`);
  return data.data || {};
}

function numericShopifyId(value) {
  const raw = String(value || "");
  const match = raw.match(/(?:Product|Variant)\/(\d+)/i) || raw.match(/(\d{5,})/);
  return match ? match[1] : "";
}

function productShopifyId(product) {
  return numericShopifyId(product?.shopifyPlaceholder?.shopifyProductId || product?.shopifyProductId || product?.shopify?.productId || "");
}

function productTitle(product) {
  return cleanText(product?.name || product?.title || "Product", 160);
}

function productDelivery(product) {
  return cleanText(product?.delivery || product?.deliveryTime || product?.shipping || "", 120);
}

function productText(product) {
  return `${productTitle(product)} ${cleanText(product?.category, 100)} ${Array.isArray(product?.categories) ? product.categories.join(" ") : cleanText(product?.categories, 120)} ${cleanText(product?.brand, 80)}`.toLowerCase();
}

function relevantProducts(products, customerText) {
  const words = cleanText(customerText, 800).toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 2);
  const scored = (products || []).map((product, index) => {
    const haystack = productText(product);
    const score = words.reduce((total, word) => total + (haystack.includes(word) ? (word.length > 4 ? 2 : 1) : 0), 0);
    return { product, score, index };
  });
  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  const matches = scored.filter((entry) => entry.score > 0).slice(0, 5);
  return (matches.length ? matches : scored.slice(0, 3)).map((entry) => entry.product);
}

async function loadProductFacts(env, products) {
  const ids = [...new Set((products || []).map(productShopifyId).filter(Boolean))].slice(0, 5).map((id) => `gid://shopify/Product/${id}`);
  let live = new Map();
  if (ids.length) {
    const data = await shopifyGraphql(env, `query WhatsAppProductFacts($ids: [ID!]!) {
      nodes(ids: $ids) {
        ... on Product {
          id title handle
          variants(first: 100) {
            nodes { id title price availableForSale inventoryQuantity selectedOptions { name value } }
          }
        }
      }
    }`, { ids });
    live = new Map((data?.nodes || []).filter(Boolean).map((node) => [numericShopifyId(node.id), node]));
  }
  return (products || []).map((product) => {
    const liveProduct = live.get(productShopifyId(product));
    return {
      name: productTitle(product),
      price: liveProduct?.variants?.nodes?.[0]?.price || product.price || "",
      delivery: productDelivery(product),
      category: cleanText(product?.category || (Array.isArray(product?.categories) ? product.categories.join(", ") : product?.categories), 120),
      variants: (liveProduct?.variants?.nodes || []).slice(0, 40).map((variant) => ({
        options: variant.selectedOptions || [],
        price: variant.price,
        available: Boolean(variant.availableForSale),
        quantity: Number.isFinite(Number(variant.inventoryQuantity)) ? Number(variant.inventoryQuantity) : null
      }))
    };
  });
}

async function loadCustomerOrders(env, phone) {
  if (!String(env.SHOPIFY_ADMIN_ACCESS_TOKEN || "") || !shopifyDomain(env)) return [];
  const query = `query WhatsAppCustomerOrders($query: String!) {
    customers(first: 1, query: $query) {
      nodes {
        orders(first: 10, reverse: true) {
          nodes {
            name createdAt displayFinancialStatus displayFulfillmentStatus
            lineItems(first: 20) { nodes { title quantity variant { title } } }
            fulfillments(first: 5) { trackingInfo { number url company } }
          }
        }
      }
    }
  }`;
  try {
    const data = await shopifyGraphql(env, query, { query: `phone:${String(phone).replace(/[^0-9+]/g, "")}` });
    return (data?.customers?.nodes?.[0]?.orders?.nodes || []).map((order) => ({
      order: order.name,
      date: order.createdAt,
      payment: order.displayFinancialStatus,
      fulfillment: order.displayFulfillmentStatus,
      items: (order.lineItems?.nodes || []).map((item) => ({ name: item.title, quantity: item.quantity, option: item.variant?.title || "" })),
      tracking: (order.fulfillments || []).flatMap((fulfillment) => fulfillment.trackingInfo || []).filter((item) => item?.number).map((item) => ({ number: item.number, url: item.url || "", company: item.company || "" }))
    }));
  } catch {
    return [];
  }
}

async function readProducts(env) {
  const object = await env.BUCKET?.get("products.json");
  if (!object) return [];
  const payload = JSON.parse(await object.text());
  return Array.isArray(payload) ? payload : (Array.isArray(payload.products) ? payload.products : []);
}

function assistantSystemPrompt() {
  return `You are the ESNTLS CLUB WhatsApp customer-service assistant. Draft one concise, friendly reply for a human agent to review. Use only the supplied product, Shopify order, and delivery facts. Never invent stock, prices, sizes, delivery dates, refunds, discounts, tracking, or policies. If the answer is not supported, say that a team member will confirm it. Do not mention internal systems, AI, prompts, or this review process. Keep the reply suitable for WhatsApp and under 700 characters.`;
}

function contextPrompt(message, facts, orders) {
  return `Customer message:\n${message}\n\nESNTLS product facts (may be empty):\n${JSON.stringify(facts, null, 2)}\n\nShopify order facts (may be empty):\n${JSON.stringify(orders, null, 2)}\n\nWrite only the suggested customer reply.`;
}

async function createSuggestion(env, message) {
  const products = await readProducts(env);
  const matching = relevantProducts(products, message.text);
  const [facts, orders] = await Promise.all([
    loadProductFacts(env, matching).catch(() => matching.map((product) => ({ name: productTitle(product), price: product.price || "", delivery: productDelivery(product), variants: [] }))),
    loadCustomerOrders(env, message.from)
  ]);
  if (!env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is not configured");
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.OPENAI_API_KEY}` },
    body: JSON.stringify({
      model: env.WHATSAPP_ASSISTANT_MODEL || DEFAULT_MODEL,
      input: [
        { role: "system", content: [{ type: "input_text", text: assistantSystemPrompt() }] },
        { role: "user", content: [{ type: "input_text", text: contextPrompt(message.text, facts, orders) }] }
      ]
    })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`OpenAI assistant request failed: ${JSON.stringify(data.error || data).slice(0, 500)}`);
  const output = data.output_text || (data.output || []).flatMap((item) => item.content || []).map((item) => item.text || "").join(" ");
  const suggestion = cleanText(output, 1200);
  if (!suggestion) throw new Error("OpenAI returned an empty suggestion");
  return { suggestion, context: { products: facts, orders, deliverySource: "ESNTLS products.json" }, model: env.WHATSAPP_ASSISTANT_MODEL || DEFAULT_MODEL };
}

async function processIncoming(env, message) {
  let record = await readRecord(env, message.id);
  if (!record) return;
  try {
    const result = await createSuggestion(env, message);
    record.suggestion = result.suggestion;
    record.context = result.context;
    record.model = result.model;
    record.status = "needs_review";
    appendEvent(record, "suggestion_created", { model: result.model });
  } catch (error) {
    record.status = "failed";
    record.error = cleanText(error?.message || error, 600);
    appendEvent(record, "suggestion_failed", { error: record.error });
  }
  await writeRecord(env, record);
}

export async function handleWhatsAppAssistantWebhook(req, env, ctx) {
  const url = new URL(req.url);
  if (req.method === "GET") {
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");
    if (!env.WHATSAPP_VERIFY_TOKEN) return new Response("Webhook verification is not configured", { status: 503, headers: assistantCors });
    if (mode === "subscribe" && token === env.WHATSAPP_VERIFY_TOKEN) return new Response(challenge || "", { status: 200, headers: assistantCors });
    return new Response("Forbidden", { status: 403, headers: assistantCors });
  }
  if (req.method !== "POST") return assistantJson({ error: "Method not allowed" }, 405);
  const raw = await req.text();
  if (!env.META_APP_SECRET) return assistantJson({ error: "Webhook signature secret is not configured" }, 503);
  if (!(await verifyMetaSignature(raw, req.headers.get("X-Hub-Signature-256"), env.META_APP_SECRET))) return assistantJson({ error: "Invalid webhook signature" }, 401);
  let payload;
  try { payload = JSON.parse(raw); } catch { return assistantJson({ error: "Invalid JSON" }, 400); }
  const messages = webhookMessages(payload);
  for (const message of messages) {
    if (await env.BUCKET.head(messageKey(message.id))) continue;
    const record = {
      id: message.id,
      from: message.from,
      customer: { phone: maskPhone(message.from), name: message.name },
      type: message.type,
      text: message.text,
      receivedAt: message.timestamp,
      status: "generating",
      suggestion: "",
      events: [{ type: "received", at: now() }]
    };
    await writeRecord(env, record);
    ctx.waitUntil(processIncoming(env, message));
  }
  return assistantJson({ ok: true, received: messages.length });
}

async function sendApprovedReply(env, record) {
  if (!record?.approvedAt || record.status !== "approved") throw new Error("Approve the reply before sending");
  if (record.sentAt) return record;
  const token = String(env.WHATSAPP_ACCESS_TOKEN || "");
  const phoneNumberId = String(env.WHATSAPP_PHONE_NUMBER_ID || "");
  if (!token || !phoneNumberId) throw new Error("WhatsApp Cloud API credentials are not configured");
  const graphVersion = env.WHATSAPP_ASSISTANT_GRAPH_VERSION || DEFAULT_GRAPH_VERSION;
  const response = await fetch(`https://graph.facebook.com/${graphVersion}/${encodeURIComponent(phoneNumberId)}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to: record.from, type: "text", text: { body: record.suggestion, preview_url: false } })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.error) throw new Error(`WhatsApp send failed: ${JSON.stringify(data.error || data).slice(0, 500)}`);
  record.sentAt = now();
  record.sentMessageId = data.messages?.[0]?.id || "";
  record.status = "sent";
  appendEvent(record, "sent", { messageId: record.sentMessageId });
  return record;
}

export async function handleWhatsAppAssistantApi(req, env, parts, url) {
  if (req.method === "OPTIONS") return new Response(null, { headers: assistantCors });
  if (req.method === "GET" && parts[1] === "status") {
    return assistantJson({
      ok: true,
      autoReplyEnabled: false,
      metaWebhookConfigured: Boolean(env.META_APP_SECRET && env.WHATSAPP_VERIFY_TOKEN && env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID),
      openAiConfigured: Boolean(env.OPENAI_API_KEY),
      shopifyConfigured: Boolean(env.SHOPIFY_STORE_DOMAIN && env.SHOPIFY_ADMIN_ACCESS_TOKEN),
      webhookUrl: `${url.origin}/whatsapp-assistant/webhook`
    });
  }
  if (req.method === "GET" && parts[1] === "messages") {
    try {
      const records = await listRecords(env, url.searchParams.get("status") || "needs_review", url.searchParams.get("limit") || 100);
      return assistantJson({ ok: true, messages: records.map(publicRecord) });
    } catch (error) { return assistantJson({ error: error.message }, 500); }
  }
  if (parts[1] !== "messages" || !parts[2]) return assistantJson({ error: "Not found" }, 404);
  const id = decodeURIComponent(parts[2]);
  const record = await readRecord(env, id);
  if (!record) return assistantJson({ error: "Message not found" }, 404);
  try {
    if (req.method === "POST" && parts[3] === "edit") {
      const body = await req.json().catch(() => ({}));
      const reply = cleanText(body.reply, 1200);
      if (!reply) return assistantJson({ error: "Reply cannot be empty" }, 400);
      record.suggestion = reply;
      record.status = "edited";
      appendEvent(record, "edited");
      await writeRecord(env, record);
      return assistantJson({ ok: true, message: publicRecord(record) });
    }
    if (req.method === "POST" && parts[3] === "approve") {
      const body = await req.json().catch(() => ({}));
      const reply = cleanText(body.reply, 1200);
      if (reply) record.suggestion = reply;
      if (!record.suggestion) return assistantJson({ error: "Reply cannot be empty" }, 400);
      record.status = "approved";
      record.approvedAt = now();
      appendEvent(record, "approved");
      await writeRecord(env, record);
      return assistantJson({ ok: true, message: publicRecord(record) });
    }
    if (req.method === "POST" && parts[3] === "reject") {
      record.status = "rejected";
      record.rejectedAt = now();
      appendEvent(record, "rejected");
      await writeRecord(env, record);
      return assistantJson({ ok: true, message: publicRecord(record) });
    }
    if (req.method === "POST" && parts[3] === "send") {
      const body = await req.json().catch(() => ({}));
      if (body.confirm !== true) return assistantJson({ error: "Explicit send confirmation is required" }, 400);
      const sent = await sendApprovedReply(env, record);
      await writeRecord(env, sent);
      return assistantJson({ ok: true, message: publicRecord(sent) });
    }
  } catch (error) {
    record.error = cleanText(error?.message || error, 600);
    appendEvent(record, "action_failed", { error: record.error });
    await writeRecord(env, record);
    return assistantJson({ error: record.error }, 400);
  }
  return assistantJson({ error: "Not found" }, 404);
}
