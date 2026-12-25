var __freeze = Object.freeze;
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __template = (cooked, raw) => __freeze(__defProp(cooked, "raw", { value: __freeze(raw || cooked.slice()) }));

// worker/r2-worker.js
function base64UrlEncode(value) {
  return btoa(String.fromCharCode(...new Uint8Array(value))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
__name(base64UrlEncode, "base64UrlEncode");
function base64UrlDecode(value) {
  const padded = String(value || "").replace(/-/g, "+").replace(/_/g, "/") + "===".slice((String(value || "").length + 3) % 4);
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}
__name(base64UrlDecode, "base64UrlDecode");
async function hmacBytes(secret, value) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(secret)), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
}
__name(hmacBytes, "hmacBytes");
async function createAdminSession(env, remember = false) {
  const lifetime = remember ? 30 * 24 * 60 * 60 * 1e3 : 2 * 60 * 60 * 1e3;
  const payload = base64UrlEncode(new TextEncoder().encode(JSON.stringify({ exp: Date.now() + lifetime, nonce: crypto.randomUUID() })));
  const signature = base64UrlEncode(await hmacBytes(env.ADMIN_SESSION_SECRET || env.ADMIN_SECRET, payload));
  return payload + "." + signature;
}
__name(createAdminSession, "createAdminSession");
async function verifyAdminSession(env, token) {
  if (!token || !(env.ADMIN_SESSION_SECRET || env.ADMIN_SECRET)) return false;
  const [payload, signature] = String(token).split(".");
  if (!payload || !signature) return false;
  try {
    const data = JSON.parse(new TextDecoder().decode(base64UrlDecode(payload)));
    if (!data.exp || Number(data.exp) <= Date.now()) return false;
    const expected = await hmacBytes(env.ADMIN_SESSION_SECRET || env.ADMIN_SECRET, payload);
    const supplied = base64UrlDecode(signature);
    if (supplied.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < expected.length; i++) diff |= expected[i] ^ supplied[i];
    return diff === 0;
  } catch {
    return false;
  }
}
__name(verifyAdminSession, "verifyAdminSession");
function adminPassword(env) {
  return String(env.ADMIN_PASSWORD || env.ESNTLS_ADMIN_PASSWORD || env.ADMIN_PASS || "");
}
__name(adminPassword, "adminPassword");
var __freeze2 = Object.freeze;
var __defProp2 = Object.defineProperty;
var __name2 = /* @__PURE__ */ __name((target, value) => __defProp2(target, "name", { value, configurable: true }), "__name");
var __template2 = /* @__PURE__ */ __name((cooked, raw) => __freeze2(__defProp2(cooked, "raw", { value: __freeze2(raw || cooked.slice()) })), "__template");
var PUBLIC_BASE = "https://pub-43c9cf7fd2904289881c21839332521c.r2.dev/";
var DEFAULT_SUPPLIER_IMAGE_ROUTE_BASE = "https://esntls-r2.qmako41212.workers.dev/supplier-image/";
var DEFAULT_BACKGROUND_URL = "https://esntlsclub.com/img/esntls-blank-concrete-background.jpg";
var FALLBACK_BACKGROUND_URL = "https://raw.githubusercontent.com/qmako4/esntlsclub/main/img/esntls-blank-concrete-background.jpg";
var DEFAULT_GRASS_BACKGROUND_URL = "https://esntlsclub.com/img/esntls-grass-background.jpg";
var SHOPIFY_API_VERSION = "2026-04";
var YUPOO_IMPORT_LIMIT = 30;
var YUPOO_PAGE_CRAWL_LIMIT = 12;
var GRASS_JOB_ROOT = "studio-jobs/";
var GRASS_JOB_STALE_AFTER_MS = 2 * 60 * 1e3;
var GRASS_JOB_OPENAI_TIMEOUT_MS = 85 * 1e3;
var GRASS_JOB_FOREGROUND_TIMEOUT_MS = 180 * 1e3;
var GRASS_JOB_TERMINAL_STATUSES = ["complete", "partial", "failed", "cancelled"];
var WHATSAPP_ORDER_ROOT = "supplier-whatsapp/orders/";
var SUPPLIER_ORDER_ROOT = "supplier-orders/orders/";
var SUPPLIER_TRACKING_SYNC_ROOT = "supplier-tracking-sync/";
var SUPPLIER_TRACKING_LOCK_KEY = `${SUPPLIER_TRACKING_SYNC_ROOT}lock.json`;
var SUPPLIER_PORTAL_ORDER_ROOT = "supplier-portal/orders/";
var SUPPLIER_PORTAL_SYNC_ROOT = "supplier-portal/sync/";
var SUPPLIER_PORTAL_SYNC_LOCK_KEY = `${SUPPLIER_PORTAL_SYNC_ROOT}lock.json`;
var SUPPLIER_PORTAL_HIDDEN_ITEM_ROOT = "supplier-portal/hidden-items/";
var SUPPLIER_PORTAL_METROPOLIS_IMAGE_URL = "https://raw.githubusercontent.com/qmako4/esntlsclub/main/img/gel-runners-metropolis-grey.jpg";
var SUPPLIER_FINANCE_STATE_KEY = "supplier-portal/finance/state.json";
var WHATSAPP_DEFAULT_GRAPH_VERSION = "v21.0";
var JSON_CONTENT_TYPE = "application/json; charset=utf-8";
var googleSheetsTokenCache = { cacheKey: "", accessToken: "", expiresAt: 0 };
var SUPPLIER_SHEET_COLS = {
  ORDER_DATE: 0,
  ORDER_NAME: 1,
  CUSTOMER_NAME: 2,
  ADDRESS_1: 3,
  ADDRESS_2: 4,
  CITY: 5,
  POSTCODE: 6,
  COUNTRY: 7,
  PRODUCT_IMAGE: 8,
  PRODUCT_IMAGE_URL: 9,
  PRODUCT_NAME: 10,
  OPTION: 11,
  QUANTITY: 12,
  SUPPLIER_STATUS: 13,
  TRACKING_NUMBER: 14,
  COURIER: 15,
  SUPPLIER_NOTES: 16,
  SHOPIFY_UPDATED: 17
};
var cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, PUT, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Admin-Session, X-Admin-Secret, X-ESNTLS-Service-Token, X-Supplier-Portal-Token",
  "Access-Control-Max-Age": "86400"
};
function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" }
  });
}
__name(json, "json");
__name2(json, "json");
var PRODUCT_SEARCH_QUERY = `
query ProductsBySourceTag($query: String!) {
  products(first: 1, query: $query) {
    nodes { id title handle tags }
  }
}`;
var PRODUCT_VARIANTS_QUERY = `
query ProductVariantsForPriceSync($id: ID!) {
  product(id: $id) {
    id
    title
    handle
    variants(first: 100) {
      nodes { id title sku price }
    }
  }
}`;
var PRODUCT_VARIANTS_BULK_UPDATE_MUTATION = `
mutation ProductVariantsBulkUpdateForPriceSync($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
  productVariantsBulkUpdate(productId: $productId, variants: $variants) {
    product { id title handle }
    productVariants { id price }
    userErrors { field message }
  }
}`;
var RECENT_SUPPLIER_ORDERS_QUERY = `
query RecentSupplierOrders($first: Int!, $query: String) {
  orders(first: $first, query: $query, sortKey: UPDATED_AT, reverse: true) {
    nodes {
      id
      name
      createdAt
      cancelledAt
      displayFinancialStatus
      displayFulfillmentStatus
      currentSubtotalPriceSet { shopMoney { amount currencyCode } }
      shippingLines(first: 12) { nodes { title code discountedPriceSet { shopMoney { amount } } } }
      shippingAddress {
        name
        address1
        address2
        city
        province
        country
        zip
      }
      lineItems(first: 50) {
        nodes {
          id
          name
          title
          sku
          quantity
          currentQuantity
          discountedTotalSet { shopMoney { amount } }
          variantTitle
          image { url }
          product { id title handle }
          variant {
            id
            title
            sku
            selectedOptions { name value }
            product { id title handle }
          }
          customAttributes { key value }
        }
      }
    }
  }
}`;
var SHOPIFY_WEBHOOK_STATUS_QUERY = `
query SupplierWebhookStatus($topics: [WebhookSubscriptionTopic!]) {
  shop { name myshopifyDomain }
  webhookSubscriptions(first: 50, topics: $topics) {
    nodes { id topic uri format createdAt updatedAt }
  }
}`;
var SHOPIFY_PRODUCT_WEBHOOK_CREATE_MUTATION = `
mutation EnsureProductUpdateWebhook($uri: String!) {
  webhookSubscriptionCreate(
    topic: PRODUCTS_UPDATE
    webhookSubscription: { uri: $uri, format: JSON }
  ) {
    webhookSubscription { id topic uri }
    userErrors { field message }
  }
}`;
var SUPPLIER_TRACKING_ORDER_QUERY = `
query SupplierTrackingOrder($query: String!) {
  orders(first: 1, query: $query) {
    nodes {
      id
      name
      displayFulfillmentStatus
      fulfillable
      fulfillmentOrders(first: 20) {
        nodes {
          id
          status
          requestStatus
          lineItems(first: 50) {
            nodes {
              id
              remainingQuantity
              requiresShipping
              sku
              productTitle
              variantTitle
              lineItem {
                id
                name
                title
                sku
                quantity
                currentQuantity
                variantTitle
                product { id title handle }
                variant {
                  id
                  title
                  sku
                  selectedOptions { name value }
                  product { id title handle }
                }
                customAttributes { key value }
              }
            }
          }
        }
      }
    }
  }
}`;
var SUPPLIER_TRACKING_FULFILLMENT_MUTATION = `
mutation SupplierTrackingFulfillment($fulfillment: FulfillmentInput!) {
  fulfillmentCreate(fulfillment: $fulfillment) {
    fulfillment {
      id
      status
      trackingInfo { number company url }
    }
    userErrors { field message }
  }
}`;
var SHOPIFY_PAYMENTS_PAYOUTS_QUERY = `
query ShopifyPaymentsPayouts($first: Int!, $query: String, $reverse: Boolean!) {
  shop {
    name
    myshopifyDomain
  }
  shopifyPaymentsAccount {
    balance {
      amount
      currencyCode
    }
    payouts(first: $first, query: $query, reverse: $reverse, sortKey: ISSUED_AT) {
      nodes {
        id
        issuedAt
        net {
          amount
          currencyCode
        }
        status
        transactionType
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
}`;
var PRODUCT_VARIANTS_STOCK_QUERY = `
query ProductVariantsForStock($id: ID!) {
  product(id: $id) {
    id
    title
    handle
    options {
      id
      name
      values
      optionValues { id name }
    }
    variants(first: 100) {
      nodes {
        id
        title
        sku
        price
        inventoryPolicy
        availableForSale
        inventoryQuantity
        sellableOnlineQuantity
        selectedOptions { name value }
      }
    }
  }
}`;
var PRODUCT_VARIANTS_BULK_CREATE_STOCK_MUTATION = `
mutation ProductVariantsBulkCreateForStock($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
  productVariantsBulkCreate(productId: $productId, variants: $variants) {
    product { id title handle }
    productVariants {
      id
      title
      sku
      price
      inventoryPolicy
      availableForSale
      selectedOptions { name value }
    }
    userErrors { field message }
  }
}`;
var PRODUCT_VARIANTS_POLICY_UPDATE_MUTATION = `
mutation ProductVariantsPolicyUpdate($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
  productVariantsBulkUpdate(productId: $productId, variants: $variants, allowPartialUpdates: true) {
    product { id title handle }
    productVariants {
      id
      title
      sku
      inventoryPolicy
      availableForSale
      selectedOptions { name value }
    }
    userErrors { field message }
  }
}`;
var STAGED_UPLOAD_MUTATION = `
mutation StagedUploadsCreate($input: [StagedUploadInput!]!) {
  stagedUploadsCreate(input: $input) {
    stagedTargets {
      url
      resourceUrl
      parameters { name value }
    }
    userErrors { field message }
  }
}`;
var PRODUCT_SET_MUTATION = `
mutation ProductSet($input: ProductSetInput!, $synchronous: Boolean!) {
  productSet(input: $input, synchronous: $synchronous) {
    product {
      id
      title
      handle
      variants(first: 100) { nodes { id title sku price } }
    }
    userErrors { field message }
  }
}`;
var PRODUCT_UPDATE_MEDIA_MUTATION = `
mutation ProductUpdateMedia($product: ProductUpdateInput!, $media: [CreateMediaInput!]) {
  productUpdate(product: $product, media: $media) {
    product {
      id
      title
      handle
      featuredMedia { preview { image { url } } }
    }
    userErrors { field message }
  }
}`;
var PRODUCT_UPDATE_STATUS_MUTATION = `
mutation ProductUpdateStatus($product: ProductUpdateInput!) {
  productUpdate(product: $product) {
    product { id title handle status }
    userErrors { field message }
  }
}`;
var PUBLICATIONS_QUERY = `
query PublicationsForStorefront {
  publications(first: 20) { nodes { id name } }
}`;
var PUBLISHABLE_PUBLISH_MUTATION = `
mutation PublishProductToOnlineStore($id: ID!, $publicationId: ID!) {
  publishablePublish(id: $id, input: { publicationId: $publicationId }) {
    publishable { ... on Product { id title handle } }
    userErrors { field message }
  }
}`;
var DISCOUNT_BY_CODE_QUERY = `
query DiscountByCode($code: String!) {
  codeDiscountNodeByCode(code: $code) {
    id
    codeDiscount {
      ... on DiscountCodeBasic {
        title
        status
        summary
        codes(first: 1) { nodes { code } }
      }
    }
  }
}`;
var B30_DISCOUNT_CREATE_MUTATION = `
mutation CreateB30BundleDiscount($input: DiscountCodeBasicInput!) {
  discountCodeBasicCreate(basicCodeDiscount: $input) {
    codeDiscountNode {
      id
      codeDiscount {
        ... on DiscountCodeBasic {
          title
          status
          summary
          codes(first: 1) { nodes { code } }
        }
      }
    }
    userErrors { field code message }
  }
}`;
var B30_DISCOUNT_UPDATE_MUTATION = `
mutation UpdateB30BundleDiscount($id: ID!, $input: DiscountCodeBasicInput!) {
  discountCodeBasicUpdate(id: $id, basicCodeDiscount: $input) {
    codeDiscountNode {
      id
      codeDiscount {
        ... on DiscountCodeBasic {
          title
          status
          summary
          codes(first: 1) { nodes { code } }
        }
      }
    }
    userErrors { field code message }
  }
}`;
var BXGY_DISCOUNT_CREATE_MUTATION = `
mutation CreateBxgyDiscount($input: DiscountCodeBxgyInput!) {
  discountCodeBxgyCreate(bxgyCodeDiscount: $input) {
    codeDiscountNode {
      id
      codeDiscount {
        ... on DiscountCodeBxgy {
          title
          status
          summary
          codes(first: 1) { nodes { code } }
        }
      }
    }
    userErrors { field code message }
  }
}`;
var BXGY_DISCOUNT_UPDATE_MUTATION = `
mutation UpdateBxgyDiscount($id: ID!, $input: DiscountCodeBxgyInput!) {
  discountCodeBxgyUpdate(id: $id, bxgyCodeDiscount: $input) {
    codeDiscountNode {
      id
      codeDiscount {
        ... on DiscountCodeBxgy {
          title
          status
          summary
          codes(first: 1) { nodes { code } }
        }
      }
    }
    userErrors { field code message }
  }
}`;
var COLOR_PATTERNS = [
  [/black\s*(?:and|&|\+|\/)\s*white|white\s*(?:and|&|\+|\/)\s*black/i, "Black & White"],
  [/black\s*(?:and|&|\+|\/)\s*grey|grey\s*(?:and|&|\+|\/)\s*black|black\s*(?:and|&|\+|\/)\s*gray|gray\s*(?:and|&|\+|\/)\s*black/i, "Black & Grey"],
  [/grey\s*(?:and|&|\+|\/)\s*white|white\s*(?:and|&|\+|\/)\s*grey|gray\s*(?:and|&|\+|\/)\s*white|white\s*(?:and|&|\+|\/)\s*gray/i, "Grey & White"],
  [/blue\s*(?:and|&|\+|\/)?\s*lime|lime\s*(?:and|&|\+|\/)?\s*blue/i, "Blue Lime"],
  [/light\s*blue/i, "Light Blue"],
  [/dark\s*blue/i, "Dark Blue"],
  [/\bnavy\b/i, "Navy"],
  [/\bpink\b/i, "Pink"],
  [/\bbrown\b/i, "Brown"],
  [/\bbeige\b/i, "Beige"],
  [/\bcream\b/i, "Cream"],
  [/\bred\b/i, "Red"],
  [/\bgreen\b/i, "Green"],
  [/\blime\b/i, "Lime"],
  [/\bwhite\b/i, "White"],
  [/\bblack\b/i, "Black"],
  [/\bgr[ae]y\b/i, "Grey"],
  [/\bblue\b/i, "Blue"]
];
function productText(product) {
  return `${product.title || ""} ${product.categories.join(" ")}`;
}
__name(productText, "productText");
__name2(productText, "productText");
function stableNameIndex(value, count) {
  if (!count) return 0;
  const text = String(value || "");
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = hash * 31 + text.charCodeAt(index) >>> 0;
  }
  return hash % count;
}
__name(stableNameIndex, "stableNameIndex");
__name2(stableNameIndex, "stableNameIndex");
function chooseNameVariant(product, variants) {
  const key = `${product?.id || ""}|${productText(product)}`;
  return variants[stableNameIndex(key, variants.length)];
}
__name(chooseNameVariant, "chooseNameVariant");
__name2(chooseNameVariant, "chooseNameVariant");
function inferPlaceholderColor(product) {
  const text = productText(product);
  const hit = COLOR_PATTERNS.find(([pattern]) => pattern.test(text));
  return hit ? hit[1] : "";
}
__name(inferPlaceholderColor, "inferPlaceholderColor");
__name2(inferPlaceholderColor, "inferPlaceholderColor");
function inferPlaceholderBase(product) {
  const text = productText(product).toLowerCase();
  if (/\b(sandals?|slides?|sliders?)\b/.test(text)) return /\b(slides?|sliders?)\b/.test(text) ? "Classic Slides" : "Classic Sandals";
  if (/\b(gel|kayano|asics)\b/.test(text)) return "Gel Runners";
  if (/\b(b30|gats?|technical)\b/.test(text)) return chooseNameVariant(product, ["Panelled Runners", "Retro Trainers", "Court Runners", "Low Trainers"]);
  if (/\b(b22|runner|sneakers?|trainers?|shoes?|footwear)\b/.test(text)) return chooseNameVariant(product, ["Runner Sneakers", "Court Trainers", "Everyday Runners", "Clean Trainers", "Panelled Sneakers"]);
  if (/\b(t-?shirt|tee|shirt)\b/.test(text)) return "Simple T-Shirt";
  if (/\b(shorts?)\b/.test(text)) return "Summer Shorts";
  if (/\b(tracksuit)\b/.test(text)) return "Core Tracksuit";
  if (/\b(parka)\b/.test(text)) return "Parka Jacket";
  if (/\b(puffer)\b/.test(text)) return "Puffer Jacket";
  if (/\b(jacket|windrunner|coat|outerwear|clothing)\b/.test(text)) return "Lightweight Jacket";
  if (/\b(watches?|timepieces?|datejust|daytona|submariner|oyster|gmt|rolex|cartier|patek|audemars|royal\s*oak)\b/.test(text)) return "Classic Watch";
  if (/\b(earphones?|earbuds?|headphones?|airpods?)\b/.test(text)) return "Essential Earphones";
  if (/\b(sunglasses?|glasses|shades)\b/.test(text)) return "Sunglasses";
  if (/\b(wallets?|card\s*holders?|cardholders?)\b/.test(text)) return "Card Holder";
  if (/\b(belts?)\b/.test(text)) return "Leather Belt";
  if (/\b(caps?|hats?|beanies?)\b/.test(text)) return "Cap";
  if (/\b(bracelets?|necklaces?|rings?|chains?|jewell?ery)\b/.test(text)) return "Jewellery Piece";
  if (/\b(messenger|bags?|backpacks?|totes?|duffles?|crossbody)\b/.test(text)) return "Messenger Bag";
  if (/\b(accessories?)\b/.test(text)) return "Essential Accessory";
  return "Select Piece";
}
__name(inferPlaceholderBase, "inferPlaceholderBase");
__name2(inferPlaceholderBase, "inferPlaceholderBase");
function buildPlaceholderTitle(product) {
  const base = inferPlaceholderBase(product);
  const color = inferPlaceholderColor(product);
  return color ? `The ${base} - ${color}` : `The ${base}`;
}
__name(buildPlaceholderTitle, "buildPlaceholderTitle");
__name2(buildPlaceholderTitle, "buildPlaceholderTitle");
function normalizePlaceholderTitleOverride(value) {
  const title = String(value || "").replace(/\s+/g, " ").trim();
  if (!title) return "";
  if (title.length < 3) throw new Error("Shopify name must be at least 3 characters");
  if (title.length > 80) throw new Error("Shopify name must be 80 characters or less");
  return title;
}
__name(normalizePlaceholderTitleOverride, "normalizePlaceholderTitleOverride");
__name2(normalizePlaceholderTitleOverride, "normalizePlaceholderTitleOverride");
function slugify(value) {
  return String(value || "product").toLowerCase().replace(/['"]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}
__name(slugify, "slugify");
__name2(slugify, "slugify");
function splitList(value) {
  if (Array.isArray(value)) return value.map(String).map((item) => item.trim()).filter(Boolean);
  if (!value) return [];
  return String(value).split(",").map((item) => item.trim()).filter(Boolean);
}
__name(splitList, "splitList");
__name2(splitList, "splitList");
function isDefaultClothingSizeList(value) {
  const clothing = /* @__PURE__ */ new Set(["XS", "S", "M", "L", "XL"]);
  const sizes = splitList(value).map((size) => size.toUpperCase());
  return sizes.length > 0 && sizes.every((size) => clothing.has(size));
}
__name(isDefaultClothingSizeList, "isDefaultClothingSizeList");
__name2(isDefaultClothingSizeList, "isDefaultClothingSizeList");
function productLooksLikeFootwear(product) {
  const text = `${product.title || ""} ${product.categories.join(" ")}`.toLowerCase();
  return /\b(sandals?|slides?|sliders?|trainers?|sneakers?|shoes?|footwear|gats?|b22|b30|asics|gel|kayano|saucony)\b/.test(text);
}
__name(productLooksLikeFootwear, "productLooksLikeFootwear");
__name2(productLooksLikeFootwear, "productLooksLikeFootwear");
function uniqueList(values) {
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const value of values || []) {
    const clean = String(value || "").replace(/\s+/g, " ").trim();
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}
__name(uniqueList, "uniqueList");
__name2(uniqueList, "uniqueList");
function splitOptionValues(value) {
  if (Array.isArray(value) || typeof value === "string") return uniqueList(splitList(value));
  return [];
}
__name(splitOptionValues, "splitOptionValues");
__name2(splitOptionValues, "splitOptionValues");
function cleanOptionName(value, fallback = "Style") {
  const name = String(value || "").replace(/\s+/g, " ").trim().slice(0, 30);
  return name || fallback;
}
__name(cleanOptionName, "cleanOptionName");
__name2(cleanOptionName, "cleanOptionName");
function priceAmount(value) {
  const cleaned = String(value || "").replace(/[£$,\s]/g, "");
  const match = cleaned.match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]).toFixed(2) : "";
}
__name(priceAmount, "priceAmount");
__name2(priceAmount, "priceAmount");
function normalizeStoredProduct(raw) {
  const title = raw.name || raw.title || raw.productName || "";
  const categories = splitList(raw.category || raw.categories);
  const image = raw.image || raw.imageUrl || raw.featuredImage || raw.thumbnail || raw.images?.[0]?.url || raw.images?.[0] || "";
  const variationValues = splitOptionValues(raw.variationValues ?? raw.variations ?? raw.variantValues ?? raw.colours ?? raw.colors);
  const variationName = variationValues.length ? cleanOptionName(raw.variationName || raw.variantOptionName || raw.optionName || raw.optionLabel, "Style") : "";
  return {
    id: raw.id || raw.productId || raw.slug || slugify(title),
    title,
    price: priceAmount(raw.price || raw.price_gbp || raw.sale_price_gbp),
    link: raw.link || "",
    image,
    sizes: splitList(raw.sizes || raw.size || raw.availableSizes),
    variationName,
    variationValues,
    categories,
    active: raw.active !== false,
    raw
  };
}
__name(normalizeStoredProduct, "normalizeStoredProduct");
__name2(normalizeStoredProduct, "normalizeStoredProduct");
function inferSizes(product, env) {
  if (productLooksLikeFootwear(product) && (!product.sizes.length || isDefaultClothingSizeList(product.sizes))) {
    return splitList(env.DEFAULT_FOOTWEAR_SIZES || "UK 5,UK 6,UK 7,UK 8,UK 9,UK 10,UK 11,UK 12");
  }
  if (product.sizes.length) return product.sizes;
  const text = `${product.title || ""} ${product.categories.join(" ")}`.toLowerCase();
  if (/\b(t-?shirts?|tees?|shirts?|shorts?|jackets?|tracksuits?|hoodies?|clothing|tops?|parkas?|puffers?|coats?|casablanca)\b/.test(text)) {
    return splitList(env.DEFAULT_CLOTHING_SIZES || "XS,S,M,L,XL");
  }
  if (/\b(watches?|timepieces?|datejust|daytona|submariner|oyster|gmt|rolex|cartier|patek|audemars|royal\s*oak|earphones?|earbuds?|headphones?|airpods?|sunglasses?|glasses|shades|wallets?|card\s*holders?|cardholders?|belts?|caps?|hats?|beanies?|bracelets?|necklaces?|rings?|chains?|jewell?ery|messenger|bags?|backpacks?|totes?|duffles?|crossbody|accessories?)\b/.test(text)) {
    return splitList(env.DEFAULT_ACCESSORY_SIZES || "One Size");
  }
  return splitList(env.DEFAULT_SIZES || "One Size");
}
__name(inferSizes, "inferSizes");
__name2(inferSizes, "inferSizes");
function buildProductVariantPlan(product, env) {
  const sizes = uniqueList(inferSizes(product, env));
  const variationValues = splitOptionValues(product.variationValues);
  let variationName = variationValues.length ? cleanOptionName(product.variationName, "Style") : "";
  if (variationName.toLowerCase() === "size") variationName = "Style";
  const productOptions = [];
  if (sizes.length) {
    productOptions.push({ name: "Size", position: 1, values: sizes.map((size) => ({ name: size })) });
  }
  if (variationValues.length) {
    productOptions.push({
      name: variationName,
      position: productOptions.length + 1,
      values: variationValues.map((value) => ({ name: value }))
    });
  }
  const sizeList = sizes.length ? sizes : [null];
  const variationList = variationValues.length ? variationValues : [null];
  const variants = [];
  for (const size of sizeList) {
    for (const variation of variationList) {
      const optionValues = [];
      const skuParts = ["ESNTLS", slugify(product.id)];
      if (size) {
        optionValues.push({ optionName: "Size", name: size });
        skuParts.push(slugify(size).toUpperCase());
      }
      if (variation) {
        optionValues.push({ optionName: variationName, name: variation });
        skuParts.push(slugify(variation).toUpperCase());
      }
      variants.push({
        optionValues,
        price: product.price,
        sku: skuParts.join("-")
      });
    }
  }
  return { sizes, variationName, variationValues, productOptions, variants };
}
__name(buildProductVariantPlan, "buildProductVariantPlan");
__name2(buildProductVariantPlan, "buildProductVariantPlan");
function numericShopifyVariantId(value) {
  const match = String(value || "").match(/(\d+)(?:\D*)$/);
  return match ? match[1] : "";
}
__name(numericShopifyVariantId, "numericShopifyVariantId");
__name2(numericShopifyVariantId, "numericShopifyVariantId");
function shopifyVariantKey(optionValues) {
  return (optionValues || []).map((optionValue) => optionValue.name).filter(Boolean).join("|") || "Default";
}
__name(shopifyVariantKey, "shopifyVariantKey");
__name2(shopifyVariantKey, "shopifyVariantKey");
function buildShopifyVariantMap(shopifyVariants, variantPlan) {
  const nodes = Array.isArray(shopifyVariants) ? shopifyVariants : [];
  const map = {};
  const planned = variantPlan?.variants || [];
  nodes.forEach((node) => {
    const id = numericShopifyVariantId(node?.id);
    if (!id) return;
    const title = String(node?.title || "").trim();
    if (title && title.toLowerCase() !== "default title") {
      map[title] = id;
      const normalizedTitle = title.split(/\s*\/\s*/).filter(Boolean).join("|");
      if (normalizedTitle && normalizedTitle !== title) map[normalizedTitle] = id;
    }
  });
  if (Object.keys(map).length) return map;
  planned.forEach((plannedVariant, index) => {
    const key = shopifyVariantKey(plannedVariant.optionValues);
    if (map[key]) return;
    const node = nodes[index];
    const id = numericShopifyVariantId(node?.id);
    if (id) map[key] = id;
  });
  if (Object.keys(map).length) return map;
  nodes.forEach((node) => {
    const id = numericShopifyVariantId(node?.id);
    if (id) map[node.title || "Default"] = id;
  });
  return map;
}
__name(buildShopifyVariantMap, "buildShopifyVariantMap");
__name2(buildShopifyVariantMap, "buildShopifyVariantMap");
async function shopifyVariantMapForProduct(env, productId, sourceProduct) {
  const variantPlan = buildProductVariantPlan(sourceProduct, env);
  const data = await shopifyGraphql(env, PRODUCT_VARIANTS_QUERY, { id: productId });
  return buildShopifyVariantMap(data.product?.variants?.nodes || [], variantPlan);
}
__name(shopifyVariantMapForProduct, "shopifyVariantMapForProduct");
__name2(shopifyVariantMapForProduct, "shopifyVariantMapForProduct");
function shopifyVariantSize(node) {
  const selected = (node?.selectedOptions || []).find((option) => /^size$/i.test(String(option?.name || "")));
  return String(selected?.value || node?.title || "").replace(/\s+/g, " ").trim();
}
__name(shopifyVariantSize, "shopifyVariantSize");
__name2(shopifyVariantSize, "shopifyVariantSize");
function buildShopifyVariantMapFromNodes(nodes) {
  const map = {};
  for (const node of nodes || []) {
    const id = numericShopifyVariantId(node?.id);
    const size = shopifyVariantSize(node);
    if (id && size && size.toLowerCase() !== "default title") map[size] = id;
  }
  return map;
}
__name(buildShopifyVariantMapFromNodes, "buildShopifyVariantMapFromNodes");
__name2(buildShopifyVariantMapFromNodes, "buildShopifyVariantMapFromNodes");
function productIsB30(rawProduct) {
  const text = `${rawProduct?.name || rawProduct?.title || ""} ${rawProduct?.brand || ""} ${rawProduct?.category || rawProduct?.categories || ""}`.toLowerCase();
  return /\bb30\b/.test(text);
}
__name(productIsB30, "productIsB30");
__name2(productIsB30, "productIsB30");
function shopifyProductIdForRawProduct(rawProduct) {
  return rawProduct?.shopifyPlaceholder?.shopifyProductId || rawProduct?.shopifyProductId || "";
}
__name(shopifyProductIdForRawProduct, "shopifyProductIdForRawProduct");
__name2(shopifyProductIdForRawProduct, "shopifyProductIdForRawProduct");
async function restoreB30ShopifyStockFromR2(env, requestBody = {}) {
  const { payload, list } = await readProductsPayload(env);
  const requestedSizes = uniqueList(splitList(requestBody.sizes || env.DEFAULT_FOOTWEAR_SIZES || "UK 5,UK 6,UK 7,UK 8,UK 9,UK 10,UK 11,UK 12"));
  const sizes = requestedSizes.length ? requestedSizes : ["UK 5", "UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11", "UK 12"];
  const inventoryPolicy = String(requestBody.inventoryPolicy || "CONTINUE").toUpperCase() === "DENY" ? "DENY" : "CONTINUE";
  const createMissing = requestBody.createMissing !== false;
  const dryRun = requestBody.dryRun === true;
  const updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  const products = [];
  const skipped = [];
  for (const rawProduct of list) {
    if (!productIsB30(rawProduct)) continue;
    const shopifyProductId = shopifyProductIdForRawProduct(rawProduct);
    if (!shopifyProductId) {
      skipped.push({ id: rawProduct.id, name: rawProduct.name || rawProduct.title || "", reason: "Missing linked Shopify product ID" });
      continue;
    }
    const product = normalizeStoredProduct({ ...rawProduct, sizes });
    const data = await shopifyGraphql(env, PRODUCT_VARIANTS_STOCK_QUERY, { id: shopifyProductId });
    const shopifyProduct = data.product;
    if (!shopifyProduct) {
      skipped.push({ id: rawProduct.id, name: product.title, reason: "Shopify product was not found" });
      continue;
    }
    const variants = shopifyProduct.variants?.nodes || [];
    const bySize = /* @__PURE__ */ new Map();
    for (const variant of variants) {
      const size = shopifyVariantSize(variant);
      if (size) bySize.set(size.toLowerCase(), variant);
    }
    const missingSizes = sizes.filter((size) => !bySize.has(size.toLowerCase()));
    const created = [];
    if (createMissing && missingSizes.length && !dryRun) {
      const createData = await shopifyGraphql(env, PRODUCT_VARIANTS_BULK_CREATE_STOCK_MUTATION, {
        productId: shopifyProduct.id,
        variants: missingSizes.map((size) => ({
          optionValues: [{ optionName: "Size", name: size }],
          price: product.price,
          inventoryItem: { sku: `ESNTLS-${slugify(product.id)}-${slugify(size).toUpperCase()}` },
          inventoryPolicy
        }))
      });
      const result = createData.productVariantsBulkCreate;
      if (result.userErrors.length) throw new Error(`Shopify B30 variant create failed for ${product.title}: ${JSON.stringify(result.userErrors)}`);
      created.push(...result.productVariants || []);
      for (const variant of created) {
        const size = shopifyVariantSize(variant);
        if (size) bySize.set(size.toLowerCase(), variant);
      }
    }
    const targets = sizes.map((size) => bySize.get(size.toLowerCase())).filter(Boolean);
    const needsPolicyUpdate = targets.filter((variant) => variant.inventoryPolicy !== inventoryPolicy);
    const policyUpdated = [];
    if (needsPolicyUpdate.length && !dryRun) {
      const updateData = await shopifyGraphql(env, PRODUCT_VARIANTS_POLICY_UPDATE_MUTATION, {
        productId: shopifyProduct.id,
        variants: needsPolicyUpdate.map((variant) => ({ id: variant.id, inventoryPolicy }))
      });
      const result = updateData.productVariantsBulkUpdate;
      if (result.userErrors.length) throw new Error(`Shopify B30 stock policy update failed for ${product.title}: ${JSON.stringify(result.userErrors)}`);
      policyUpdated.push(...result.productVariants || []);
      for (const variant of policyUpdated) {
        const size = shopifyVariantSize(variant);
        if (size) bySize.set(size.toLowerCase(), variant);
      }
    }
    const refreshedData = dryRun ? { product: shopifyProduct } : await shopifyGraphql(env, PRODUCT_VARIANTS_STOCK_QUERY, { id: shopifyProduct.id });
    const refreshedProduct = refreshedData.product || shopifyProduct;
    const refreshedVariants = refreshedProduct.variants?.nodes || [];
    const variantMap = buildShopifyVariantMapFromNodes(refreshedVariants);
    if (!dryRun) {
      rawProduct.sizes = sizes;
      rawProduct.shopifyVariants = variantMap;
      rawProduct.shopifyVariantId = Object.values(variantMap)[0] || rawProduct.shopifyVariantId || "";
      rawProduct.delivery = rawProduct.delivery || "7-12 Days";
      rawProduct.active = rawProduct.active !== false;
      rawProduct.archived = false;
      rawProduct.hidden = false;
      if (rawProduct.shopifyPlaceholder) {
        rawProduct.shopifyPlaceholder.sizes = sizes;
        rawProduct.shopifyPlaceholder.variants = variantMap;
        rawProduct.shopifyPlaceholder.variantCount = Object.keys(variantMap).length;
        rawProduct.shopifyPlaceholder.stockRestoredAt = updatedAt;
      }
      rawProduct.b30ShopifyStockRestore = {
        inventoryPolicy,
        sizes,
        created: created.map((variant) => ({ id: numericShopifyVariantId(variant.id), title: variant.title || shopifyVariantSize(variant) })),
        policyUpdated: policyUpdated.map((variant) => ({ id: numericShopifyVariantId(variant.id), title: variant.title || shopifyVariantSize(variant) })),
        updatedAt
      };
    }
    products.push({
      id: rawProduct.id,
      name: product.title,
      shopifyTitle: refreshedProduct.title,
      shopifyUrl: storefrontUrl(env, refreshedProduct.handle),
      missingBefore: missingSizes,
      created: created.map((variant) => ({ id: numericShopifyVariantId(variant.id), title: variant.title || shopifyVariantSize(variant) })),
      policyUpdated: policyUpdated.map((variant) => ({ id: numericShopifyVariantId(variant.id), title: variant.title || shopifyVariantSize(variant) })),
      variants: variantMap
    });
  }
  if (!dryRun) await writeProductsPayload(env, payload);
  return { ok: true, dryRun, inventoryPolicy, sizes, updated: products.length, skipped: skipped.length, products, skippedProducts: skipped, updatedAt };
}
__name(restoreB30ShopifyStockFromR2, "restoreB30ShopifyStockFromR2");
__name2(restoreB30ShopifyStockFromR2, "restoreB30ShopifyStockFromR2");
function sourceTags(product) {
  return [
    "ESNTLS-BLANK-WORKFLOW",
    `ESNTLS-ID-${product.id}`,
    `ESNTLS-SOURCE-ID-${product.id}`,
    `ESNTLS-SOURCE-TITLE-${slugify(product.title)}`,
    ...product.categories
  ].filter(Boolean);
}
__name(sourceTags, "sourceTags");
__name2(sourceTags, "sourceTags");
function shopifyStoreDomain(env) {
  if (!env.SHOPIFY_STORE_DOMAIN) throw new Error("SHOPIFY_STORE_DOMAIN env var not set");
  return env.SHOPIFY_STORE_DOMAIN.replace(/^https?:\/\//, "").replace(/\/$/, "");
}
__name(shopifyStoreDomain, "shopifyStoreDomain");
__name2(shopifyStoreDomain, "shopifyStoreDomain");
function storefrontUrl(env, handle) {
  return `https://${shopifyStoreDomain(env)}/products/${handle}`;
}
__name(storefrontUrl, "storefrontUrl");
__name2(storefrontUrl, "storefrontUrl");
function extractShopifyHandle(value, env) {
  if (!value) return "";
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    const storeHost = shopifyStoreDomain(env).replace(/^www\./, "").toLowerCase();
    const isShopify = host === storeHost || host.endsWith(".myshopify.com");
    if (!isShopify) return "";
    const match = url.pathname.match(/\/products\/([^/?#]+)/i);
    return match ? decodeURIComponent(match[1]) : "";
  } catch {
    return "";
  }
}
__name(extractShopifyHandle, "extractShopifyHandle");
__name2(extractShopifyHandle, "extractShopifyHandle");
function extractWixSlug(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    if (!/essentialsblanks\.net$/i.test(url.hostname.replace(/^www\./, ""))) return "";
    const match = url.pathname.match(/\/product-page\/([^/?#]+)/i);
    return match ? decodeURIComponent(match[1]) : "";
  } catch {
    return "";
  }
}
__name(extractWixSlug, "extractWixSlug");
__name2(extractWixSlug, "extractWixSlug");
function isShopifyCheckoutUrl(value, env) {
  return !!extractShopifyHandle(value, env);
}
__name(isShopifyCheckoutUrl, "isShopifyCheckoutUrl");
__name2(isShopifyCheckoutUrl, "isShopifyCheckoutUrl");
function isWixCheckoutUrl(value) {
  return !!extractWixSlug(value);
}
__name(isWixCheckoutUrl, "isWixCheckoutUrl");
__name2(isWixCheckoutUrl, "isWixCheckoutUrl");
function hasUsableWixBackup(backup) {
  return !!(backup && (backup.url || backup.id) && backup.status !== "error" && backup.status !== "skipped");
}
__name(hasUsableWixBackup, "hasUsableWixBackup");
__name2(hasUsableWixBackup, "hasUsableWixBackup");
function getCheckoutLinks(rawProduct, env) {
  const existing = rawProduct.checkoutLinks && typeof rawProduct.checkoutLinks === "object" ? { ...rawProduct.checkoutLinks } : {};
  const currentLink = rawProduct.link || "";
  if (!existing.shopify) {
    const shopifyUrl = rawProduct.shopifyPlaceholder?.shopifyUrl || rawProduct.shopifyUrl || "";
    if (shopifyUrl) existing.shopify = shopifyUrl;
  }
  if (!existing.shopify && currentLink && isShopifyCheckoutUrl(currentLink, env)) {
    existing.shopify = currentLink;
  }
  if (!existing.originalWix && currentLink && isWixCheckoutUrl(currentLink)) {
    existing.originalWix = currentLink;
  }
  if (!existing.wix) {
    const wixUrl = rawProduct.wixBackupPlaceholder?.url || rawProduct.wixLink || rawProduct.wixUrl || existing.originalWix || "";
    if (wixUrl) existing.wix = wixUrl;
  }
  if (!existing.active) {
    existing.active = isShopifyCheckoutUrl(currentLink, env) ? "shopify" : isWixCheckoutUrl(currentLink) ? "wix" : "";
  }
  return existing;
}
__name(getCheckoutLinks, "getCheckoutLinks");
__name2(getCheckoutLinks, "getCheckoutLinks");
function rememberCheckoutLinks(rawProduct, env, updates = {}) {
  const links = getCheckoutLinks(rawProduct, env);
  if (updates.shopifyUrl) links.shopify = updates.shopifyUrl;
  if (updates.wixUrl) links.wix = updates.wixUrl;
  if (updates.originalWix && !links.originalWix) links.originalWix = updates.originalWix;
  if (updates.active) links.active = updates.active;
  links.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  rawProduct.checkoutLinks = links;
  return links;
}
__name(rememberCheckoutLinks, "rememberCheckoutLinks");
__name2(rememberCheckoutLinks, "rememberCheckoutLinks");
function checkoutUrlForMode(rawProduct, env, mode) {
  const links = getCheckoutLinks(rawProduct, env);
  if (mode === "shopify") {
    return rawProduct.shopifyPlaceholder?.shopifyUrl || links.shopify || (isShopifyCheckoutUrl(rawProduct.link, env) ? rawProduct.link : "");
  }
  if (mode === "wix") {
    return rawProduct.wixBackupPlaceholder?.url || links.wix || links.originalWix || (isWixCheckoutUrl(rawProduct.link) ? rawProduct.link : "");
  }
  return "";
}
__name(checkoutUrlForMode, "checkoutUrlForMode");
__name2(checkoutUrlForMode, "checkoutUrlForMode");
function buildDescriptionHtml() {
  return [
    "<p><strong>Blank item = original item.</strong></p>",
    "<p><strong>Buy the blank item shown at checkout. You'll receive the original item you selected.</strong></p>"
  ].join("");
}
__name(buildDescriptionHtml, "buildDescriptionHtml");
__name2(buildDescriptionHtml, "buildDescriptionHtml");
function shopifyOrderDisplayName(order) {
  return String(order?.name || order?.order_number || order?.id || "").replace(/\s+/g, " ").trim();
}
__name(shopifyOrderDisplayName, "shopifyOrderDisplayName");
__name2(shopifyOrderDisplayName, "shopifyOrderDisplayName");
function shopifyOrderId(order) {
  return String(order?.admin_graphql_api_id || order?.id || shopifyOrderDisplayName(order) || "").trim();
}
__name(shopifyOrderId, "shopifyOrderId");
__name2(shopifyOrderId, "shopifyOrderId");
function supplierWhatsappOrderKey(order, deliveryId = "") {
  const stable = shopifyOrderId(order) || deliveryId || crypto.randomUUID();
  return `${WHATSAPP_ORDER_ROOT}${slugify(stable)}.json`;
}
__name(supplierWhatsappOrderKey, "supplierWhatsappOrderKey");
__name2(supplierWhatsappOrderKey, "supplierWhatsappOrderKey");
function safeMessageLine(value) {
  return String(value || "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
}
__name(safeMessageLine, "safeMessageLine");
__name2(safeMessageLine, "safeMessageLine");
function normalizeTitleKey(value) {
  return safeMessageLine(value).toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}
__name(normalizeTitleKey, "normalizeTitleKey");
__name2(normalizeTitleKey, "normalizeTitleKey");
function normalizeShopifyNumericId(value) {
  return numericShopifyVariantId(value);
}
__name(normalizeShopifyNumericId, "normalizeShopifyNumericId");
__name2(normalizeShopifyNumericId, "normalizeShopifyNumericId");
function shopifyLineItems(order) {
  if (Array.isArray(order?.line_items)) return order.line_items;
  if (Array.isArray(order?.lineItems)) return order.lineItems;
  if (Array.isArray(order?.lineItems?.nodes)) return order.lineItems.nodes;
  if (Array.isArray(order?.lineItems?.edges)) {
    return order.lineItems.edges.map((edge) => edge?.node).filter(Boolean);
  }
  return [];
}
__name(shopifyLineItems, "shopifyLineItems");
__name2(shopifyLineItems, "shopifyLineItems");
function shopifyLineItemSku(lineItem) {
  return safeMessageLine(lineItem?.sku || lineItem?.variant?.sku || lineItem?.node?.sku || "");
}
__name(shopifyLineItemSku, "shopifyLineItemSku");
__name2(shopifyLineItemSku, "shopifyLineItemSku");
function shopifySourceIdFromSku(lineItem) {
  const sku = shopifyLineItemSku(lineItem);
  const match = sku.match(/^ESNTLS[-_]?0*([0-9]+)(?:[-_]|$)/i);
  return match ? String(Number(match[1])) : "";
}
__name(shopifySourceIdFromSku, "shopifySourceIdFromSku");
__name2(shopifySourceIdFromSku, "shopifySourceIdFromSku");
function linkedShopifyProductIds(rawProduct) {
  const placeholder = rawProduct?.shopifyPlaceholder || {};
  return uniqueList([
    rawProduct?.shopifyProductId,
    placeholder.shopifyProductId,
    rawProduct?.shopify?.productId
  ].map(normalizeShopifyNumericId).filter(Boolean));
}
__name(linkedShopifyProductIds, "linkedShopifyProductIds");
__name2(linkedShopifyProductIds, "linkedShopifyProductIds");
function linkedShopifyVariantIds(rawProduct) {
  const placeholder = rawProduct?.shopifyPlaceholder || {};
  const maps = [
    placeholder.variants,
    rawProduct?.shopifyVariantMap,
    rawProduct?.shopifyVariants,
    rawProduct?.variants
  ];
  const ids = [];
  for (const map of maps) {
    if (!map || typeof map !== "object" || Array.isArray(map)) continue;
    for (const value of Object.values(map)) {
      const id = normalizeShopifyNumericId(value);
      if (id) ids.push(id);
    }
  }
  return uniqueList(ids);
}
__name(linkedShopifyVariantIds, "linkedShopifyVariantIds");
__name2(linkedShopifyVariantIds, "linkedShopifyVariantIds");
function linkedShopifyTitleKeys(rawProduct) {
  const placeholder = rawProduct?.shopifyPlaceholder || {};
  return uniqueList([
    rawProduct?.shopifyTitle,
    placeholder.shopifyTitle,
    placeholder.title,
    rawProduct?.blankTitle
  ].map(normalizeTitleKey).filter(Boolean));
}
__name(linkedShopifyTitleKeys, "linkedShopifyTitleKeys");
__name2(linkedShopifyTitleKeys, "linkedShopifyTitleKeys");
function resolveEsntlsProductForShopifyLineItem(lineItem, products) {
  const skuSourceId = shopifySourceIdFromSku(lineItem);
  if (skuSourceId) {
    const match = products.find((product) => String(product.raw?.id || product.id) === skuSourceId);
    if (match) return match;
  }
  const productId = normalizeShopifyNumericId(lineItem?.product_id || lineItem?.productId || lineItem?.product?.id);
  const variantId = normalizeShopifyNumericId(lineItem?.variant_id || lineItem?.variantId || lineItem?.variant?.id);
  const titleKey = normalizeTitleKey(lineItem?.title || lineItem?.product_title || lineItem?.productTitle || "");
  if (productId) {
    const match = products.find((product) => linkedShopifyProductIds(product.raw).includes(productId));
    if (match) return match;
  }
  if (variantId) {
    const match = products.find((product) => linkedShopifyVariantIds(product.raw).includes(variantId));
    if (match) return match;
  }
  if (titleKey) {
    const match = products.find((product) => linkedShopifyTitleKeys(product.raw).includes(titleKey));
    if (match) return match;
  }
  return null;
}
__name(resolveEsntlsProductForShopifyLineItem, "resolveEsntlsProductForShopifyLineItem");
__name2(resolveEsntlsProductForShopifyLineItem, "resolveEsntlsProductForShopifyLineItem");
var fastDeliverySourceIds = ["2", "3", "4", "5", "6", "9", "11", "12", "14", "21", "22", "23", "24", "27", "28", "35", "36", "37", "39", "42", "43", "44", "101"];
var fastDeliveryWatchHandle = "essentials-watch-green-face";
function fastParkaSourceId(lineItem) {
  const sku = shopifyLineItemSku(lineItem);
  if (sku.toUpperCase() === "ESNTLS-101-ONE-SIZE") return "101";
  const id = sku.match(/^ESNTLS-(\d{2,3})-FAST-(?:XS|S|M|L|XL|UK-?(?:[5-9]|1[0-3]))(?:-(?:BLACK|WHITE))?$/i)?.[1];
  const sourceId = String(Number(id));
  return fastDeliverySourceIds.includes(sourceId) ? sourceId : "";
}
__name(fastParkaSourceId, "fastParkaSourceId");
__name2(fastParkaSourceId, "fastParkaSourceId");
function linkedNextDayVariantRefs(rawProduct) {
  const id = String(rawProduct?.id ?? "");
  if (!id || fastDeliverySourceIds.includes(id)) return [];
  if (rawProduct.active === false || rawProduct.archived === true || rawProduct.hidden === true) return [];
  if (rawProduct.deliveryConfigured !== true) return [];
  if (!/next\s*day/i.test(String(rawProduct.delivery || ""))) return [];
  const map = rawProduct.shopifyPlaceholder?.nextDayVariants || rawProduct.shopifyVariants || rawProduct.shopifyPlaceholder?.variants || {};
  const refs = [];
  if (map && typeof map === "object" && !Array.isArray(map)) {
    for (const [size, value] of Object.entries(map)) {
      const variantId = normalizeShopifyNumericId(value);
      if (variantId) refs.push({ id, size: size || "One Size", variantId });
    }
  }
  if (!refs.length) {
    const variantId = normalizeShopifyNumericId(rawProduct.shopifyVariantId);
    if (variantId) refs.push({ id, size: "One Size", variantId });
  }
  return refs;
}
__name(linkedNextDayVariantRefs, "linkedNextDayVariantRefs");
async function linkedNextDayStock(env, onlyId) {
  const { list } = await readProductsPayload(env);
  const refs = list.flatMap(linkedNextDayVariantRefs).filter((ref) => !onlyId || ref.id === String(onlyId));
  const stock = {};
  if (!refs.length) return onlyId ? [] : stock;
  const ids = [...new Set(refs.map((ref) => "gid://shopify/ProductVariant/" + ref.variantId))];
  const data = await shopifyGraphql(env, `query($ids:[ID!]!){nodes(ids:$ids){... on ProductVariant{id price compareAtPrice inventoryQuantity selectedOptions{name value} inventoryItem{tracked} product{status}}}}`, { ids });
  const byId = new Map((data.nodes || []).filter(Boolean).map((node) => [normalizeShopifyNumericId(node.id), node]));
  for (const ref of refs) {
    const variant = byId.get(ref.variantId);
    if (!variant || variant.product?.status && variant.product.status !== "ACTIVE" || !variant.inventoryItem?.tracked || (!onlyId && !(Number(variant.inventoryQuantity) > 0))) continue;
    const size = variant.selectedOptions?.find((option) => option.name === "Size")?.value || ref.size || "One Size";
    const colour = variant.selectedOptions?.find((option) => option.name !== "Size" && option.name !== "Title")?.value;
    (stock[ref.id] ||= []).push({
      id: ref.variantId,
      size,
      colour,
      price: variant.price,
      compareAtPrice: variant.compareAtPrice,
      quantity: variant.inventoryQuantity
    });
  }
  return onlyId ? stock[String(onlyId)] || [] : stock;
}
__name(linkedNextDayStock, "linkedNextDayStock");
function fastParkaShippedQuantity(order, lineItem) {
  const lineId = normalizeShopifyNumericId(lineItem?.admin_graphql_api_id || lineItem?.id);
  if (!lineId) return 0;
  const quantity = (order.fulfillments || []).flatMap((fulfillment) => {
    if (String(fulfillment.status).toUpperCase() !== "SUCCESS") return [];
    return fulfillment.fulfillmentLineItems?.nodes || fulfillment.line_items || [];
  }).filter((entry) => normalizeShopifyNumericId(entry.lineItem?.id || entry.admin_graphql_api_id || entry.id) === lineId).reduce((total, entry) => total + (Number(entry.quantity) || 0), 0);
  return Math.max(0, Math.min(quantity, Number(lineItem.current_quantity ?? lineItem.quantity) || 0));
}
__name(fastParkaShippedQuantity, "fastParkaShippedQuantity");
function isSupplierWhatsappExcludedItem(lineItem, product) {
  const sku = shopifyLineItemSku(lineItem);
  if (/^ESNTLS[-_]?0*54(?:[-_]|$)/i.test(sku)) return true;
  const sourceId = String(product?.raw?.id || product?.id || "").trim();
  if (sourceId === "54") return true;
  const text = normalizeTitleKey([
    product?.title,
    product?.raw?.name,
    lineItem?.title,
    lineItem?.name,
    lineItem?.product_title,
    lineItem?.variant_title,
    product?.raw?.shopifyPlaceholder?.shopifyTitle
  ].filter(Boolean).join(" "));
  return /\bair pro\b/.test(text) || /\bclassic essentials earphones\b/.test(text);
}
__name(isSupplierWhatsappExcludedItem, "isSupplierWhatsappExcludedItem");
__name2(isSupplierWhatsappExcludedItem, "isSupplierWhatsappExcludedItem");
function optionLooksLikeSize(value) {
  const text = safeMessageLine(value).toUpperCase();
  return /^(UK\s*)?\d{1,2}(?:\.\d)?$/.test(text) || /^UK\s*\d{1,2}(?:\.\d)?$/.test(text) || /^(XXS|XS|S|M|L|XL|XXL|XXXL|ONE SIZE|OS|OSFA)$/.test(text);
}
__name(optionLooksLikeSize, "optionLooksLikeSize");
__name2(optionLooksLikeSize, "optionLooksLikeSize");
function normalizeSupplierOption(value) {
  const text = safeMessageLine(value);
  if (!text || /^default title$/i.test(text)) return "";
  const ukMatch = text.match(/^UK\s*([0-9]{1,2}(?:\.\d)?)$/i) || text.match(/^([0-9]{1,2}(?:\.\d)?)$/);
  if (ukMatch) return `UK ${ukMatch[1]}`;
  return text;
}
__name(normalizeSupplierOption, "normalizeSupplierOption");
__name2(normalizeSupplierOption, "normalizeSupplierOption");
function lineItemOptionParts(lineItem) {
  const parts = [];
  const variantTitle = normalizeSupplierOption(lineItem?.variant_title || lineItem?.variantTitle || lineItem?.variant?.title);
  if (variantTitle) {
    parts.push(...variantTitle.split(/\s*\/\s*/).map(normalizeSupplierOption).filter(Boolean));
  }
  const selectedOptions = lineItem?.selectedOptions || lineItem?.variant?.selectedOptions || [];
  if (Array.isArray(selectedOptions)) {
    for (const option of selectedOptions) {
      const name = safeMessageLine(option?.name);
      const value = normalizeSupplierOption(option?.value);
      if (!value || /^title$/i.test(name)) continue;
      parts.push(value);
    }
  }
  const properties = Array.isArray(lineItem?.properties) ? lineItem.properties : [];
  for (const property of properties) {
    const name = safeMessageLine(property?.name);
    const value = normalizeSupplierOption(property?.value);
    if (!value || name.startsWith("_")) continue;
    if (/email|phone|mobile|contact/i.test(name)) continue;
    parts.push(value);
  }
  const sizes = [];
  const other = [];
  for (const part of uniqueList(parts)) {
    if (optionLooksLikeSize(part)) sizes.push(part);
    else other.push(part);
  }
  return [...other, ...sizes];
}
__name(lineItemOptionParts, "lineItemOptionParts");
__name2(lineItemOptionParts, "lineItemOptionParts");
function fallbackShopifyLineItemTitle(lineItem) {
  const title = safeMessageLine(lineItem?.title || lineItem?.product_title || lineItem?.productTitle || lineItem?.name);
  const variant = safeMessageLine(lineItem?.variant_title || lineItem?.variantTitle);
  if (title && variant && title.toLowerCase().endsWith(` - ${variant}`.toLowerCase())) {
    return title.slice(0, -variant.length - 3).trim();
  }
  return title || "Unknown item";
}
__name(fallbackShopifyLineItemTitle, "fallbackShopifyLineItemTitle");
__name2(fallbackShopifyLineItemTitle, "fallbackShopifyLineItemTitle");
function formatSupplierLineItem(lineItem, product) {
  const title = safeMessageLine(product?.title || product?.raw?.name || fallbackShopifyLineItemTitle(lineItem));
  const titleKey = normalizeTitleKey(title);
  const optionParts = lineItemOptionParts(lineItem).filter((option) => {
    if (optionLooksLikeSize(option)) return true;
    const optionKey = normalizeTitleKey(option);
    return optionKey && !titleKey.includes(optionKey);
  });
  const quantity = Math.max(1, Number(lineItem?.quantity || lineItem?.current_quantity || 1));
  const base = [title, ...optionParts].filter(Boolean).join(" - ");
  return quantity > 1 ? `${base} x${quantity}` : base;
}
__name(formatSupplierLineItem, "formatSupplierLineItem");
__name2(formatSupplierLineItem, "formatSupplierLineItem");
function shippingAddressLines(order) {
  const shipping = order?.shipping_address || order?.shippingAddress || {};
  const name = safeMessageLine(
    shipping.name || [shipping.first_name || shipping.firstName, shipping.last_name || shipping.lastName].filter(Boolean).join(" ")
  );
  const province = safeMessageLine(shipping.province || shipping.province_code || shipping.provinceCode);
  const country = safeMessageLine(shipping.country || shipping.country_name || shipping.countryName || shipping.countryFullName || shipping.country_code);
  return [
    name,
    shipping.address1,
    shipping.address2,
    shipping.city,
    province,
    shipping.zip || shipping.postal_code || shipping.postalCode,
    country
  ].map(safeMessageLine).filter(Boolean);
}
__name(shippingAddressLines, "shippingAddressLines");
__name2(shippingAddressLines, "shippingAddressLines");
function shippingAddressFields(order) {
  const shipping = order?.shipping_address || order?.shippingAddress || {};
  return {
    name: safeMessageLine(
      shipping.name || [shipping.first_name || shipping.firstName, shipping.last_name || shipping.lastName].filter(Boolean).join(" ")
    ),
    address1: safeMessageLine(shipping.address1),
    address2: safeMessageLine(shipping.address2),
    city: safeMessageLine(shipping.city),
    province: safeMessageLine(shipping.province || shipping.province_code || shipping.provinceCode),
    postcode: safeMessageLine(shipping.zip || shipping.postal_code || shipping.postalCode),
    country: safeMessageLine(shipping.country || shipping.country_name || shipping.countryName || shipping.countryFullName || shipping.country_code)
  };
}
__name(shippingAddressFields, "shippingAddressFields");
__name2(shippingAddressFields, "shippingAddressFields");
function r2PublicUrlForKey(key) {
  const cleanKey = safeMessageLine(key).replace(/^\/+/, "");
  return cleanKey ? `${PUBLIC_BASE}${cleanKey}` : "";
}
__name(r2PublicUrlForKey, "r2PublicUrlForKey");
__name2(r2PublicUrlForKey, "r2PublicUrlForKey");
function cleanSupplierImageKey(value) {
  const key = safeMessageLine(value).replace(/^\/+/, "");
  if (!key || key.includes("..") || key.includes("\\")) return "";
  return key;
}
__name(cleanSupplierImageKey, "cleanSupplierImageKey");
__name2(cleanSupplierImageKey, "cleanSupplierImageKey");
function encodeR2KeyPath(key) {
  const cleanKey = cleanSupplierImageKey(key);
  return cleanKey ? cleanKey.split("/").map(encodeURIComponent).join("/") : "";
}
__name(encodeR2KeyPath, "encodeR2KeyPath");
__name2(encodeR2KeyPath, "encodeR2KeyPath");
function supplierImageRouteBase(env) {
  const configured = safeMessageLine(env?.SUPPLIER_IMAGE_ROUTE_BASE || DEFAULT_SUPPLIER_IMAGE_ROUTE_BASE).replace(/\/+$/, "");
  return configured ? `${configured}/` : DEFAULT_SUPPLIER_IMAGE_ROUTE_BASE;
}
__name(supplierImageRouteBase, "supplierImageRouteBase");
__name2(supplierImageRouteBase, "supplierImageRouteBase");
function r2KeyFromImageUrl(value) {
  const image = safeMessageLine(value);
  if (!image) return "";
  if (image.startsWith(PUBLIC_BASE)) {
    return cleanSupplierImageKey(decodeURIComponent(image.slice(PUBLIC_BASE.length).split(/[?#]/)[0]));
  }
  try {
    const parsed = new URL(image);
    if (/^(www\.)?esntlsclub\.com$/i.test(parsed.hostname) && parsed.pathname.startsWith("/media/")) {
      return cleanSupplierImageKey(decodeURIComponent(parsed.pathname.slice("/media/".length)));
    }
    if (/^esntls-r2\.qmako41212\.workers\.dev$/i.test(parsed.hostname) && parsed.pathname.startsWith("/supplier-image/")) {
      return cleanSupplierImageKey(decodeURIComponent(parsed.pathname.slice("/supplier-image/".length)));
    }
  } catch {
  }
  if (image.startsWith("/media/")) {
    return cleanSupplierImageKey(decodeURIComponent(image.slice("/media/".length).split(/[?#]/)[0]));
  }
  return "";
}
__name(r2KeyFromImageUrl, "r2KeyFromImageUrl");
__name2(r2KeyFromImageUrl, "r2KeyFromImageUrl");
function supplierSheetImageUrlForR2Key(env, key) {
  const encoded = encodeR2KeyPath(key);
  return encoded ? `${supplierImageRouteBase(env)}${encoded}` : "";
}
__name(supplierSheetImageUrlForR2Key, "supplierSheetImageUrlForR2Key");
__name2(supplierSheetImageUrlForR2Key, "supplierSheetImageUrlForR2Key");
function supplierSheetImageUrlFromSource(env, value) {
  const image = safeMessageLine(value);
  const key = r2KeyFromImageUrl(image);
  return key ? supplierSheetImageUrlForR2Key(env, key) : image;
}
__name(supplierSheetImageUrlFromSource, "supplierSheetImageUrlFromSource");
__name2(supplierSheetImageUrlFromSource, "supplierSheetImageUrlFromSource");
function supplierImageSourceUrl(value) {
  const image = safeMessageLine(value);
  if (!image) return "";
  if (image.startsWith(PUBLIC_BASE)) return image;
  if (/^https?:\/\//i.test(image)) {
    try {
      const parsed = new URL(image);
      if (/^(www\.)?esntlsclub\.com$/i.test(parsed.hostname) && parsed.pathname.startsWith("/media/")) {
        return r2PublicUrlForKey(decodeURIComponent(parsed.pathname.slice("/media/".length)));
      }
    } catch {
      return image;
    }
    return image;
  }
  if (image.startsWith("/media/")) return r2PublicUrlForKey(image.slice("/media/".length));
  if (image.startsWith("/")) return `https://esntlsclub.com${image}`;
  return r2PublicUrlForKey(image);
}
__name(supplierImageSourceUrl, "supplierImageSourceUrl");
__name2(supplierImageSourceUrl, "supplierImageSourceUrl");
async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(value || "")));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
__name(sha256Hex, "sha256Hex");
__name2(sha256Hex, "sha256Hex");
function extensionFromUrlOrContentType(sourceUrl, contentType) {
  try {
    const pathname = new URL(sourceUrl).pathname;
    const ext = pathname.match(/\.([a-z0-9]{2,5})$/i)?.[1]?.toLowerCase();
    if (["jpg", "jpeg", "png", "webp", "gif", "avif"].includes(ext)) return ext === "jpeg" ? "jpg" : ext;
  } catch {
  }
  return extensionForContentType(contentType);
}
__name(extensionFromUrlOrContentType, "extensionFromUrlOrContentType");
__name2(extensionFromUrlOrContentType, "extensionFromUrlOrContentType");
async function mirrorSupplierSheetImage(env, sourceUrl, product) {
  if (!sourceUrl || sourceUrl.startsWith(PUBLIC_BASE) || !/^https?:\/\//i.test(sourceUrl)) return sourceUrl || "";
  if (!env.BUCKET) return "";
  const hash = (await sha256Hex(sourceUrl)).slice(0, 24);
  const productId = slugify(product?.raw?.id || product?.id || "unmatched") || "unmatched";
  const initialKey = `supplier-sheet-images/${productId}-${hash}`;
  const existing = await env.BUCKET.list({ prefix: initialKey, limit: 1 });
  const existingKey = existing.objects?.[0]?.key;
  if (existingKey) return r2PublicUrlForKey(existingKey);
  const response = await fetch(sourceUrl, {
    headers: { "User-Agent": "ESNTLS supplier sheet image sync" }
  });
  if (!response.ok) return "";
  const contentType = String(response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!contentType.startsWith("image/")) return "";
  const key = `${initialKey}.${extensionFromUrlOrContentType(sourceUrl, contentType)}`;
  await env.BUCKET.put(key, await response.arrayBuffer(), {
    httpMetadata: { contentType, cacheControl: "public, max-age=31536000, immutable" }
  });
  return r2PublicUrlForKey(key);
}
__name(mirrorSupplierSheetImage, "mirrorSupplierSheetImage");
__name2(mirrorSupplierSheetImage, "mirrorSupplierSheetImage");
async function firstSupplierSheetImageUrl(env, product, lineItem) {
  const raw = product?.raw || {};
  const candidates = [
    product?.image,
    raw.image,
    raw.imageUrl,
    raw.featuredImage,
    raw.thumbnail,
    raw.img,
    Array.isArray(raw.images) ? raw.images[0] : "",
    Array.isArray(raw.imgs) ? raw.imgs[0] : "",
    Array.isArray(raw.media) ? raw.media[0]?.url || raw.media[0] : "",
    lineItem?.image?.src,
    lineItem?.image?.url,
    lineItem?.variant?.image?.url
  ];
  for (const candidate of candidates) {
    const sourceUrl = supplierImageSourceUrl(candidate);
    if (!sourceUrl) continue;
    const image = await mirrorSupplierSheetImage(env, sourceUrl, product);
    if (image) return supplierSheetImageUrlFromSource(env, image);
  }
  return "";
}
__name(firstSupplierSheetImageUrl, "firstSupplierSheetImageUrl");
__name2(firstSupplierSheetImageUrl, "firstSupplierSheetImageUrl");
function esntlsProductPageUrl(product) {
  const id = product?.raw?.id || product?.id;
  return id ? `https://esntlsclub.com/product.html?id=${encodeURIComponent(id)}` : "";
}
__name(esntlsProductPageUrl, "esntlsProductPageUrl");
__name2(esntlsProductPageUrl, "esntlsProductPageUrl");
function sheetString(value) {
  return String(value ?? "").replace(/\r?\n/g, " ").trim();
}
__name(sheetString, "sheetString");
__name2(sheetString, "sheetString");
function googleSheetFormulaString(value) {
  return String(value || "").replace(/"/g, '""');
}
__name(googleSheetFormulaString, "googleSheetFormulaString");
__name2(googleSheetFormulaString, "googleSheetFormulaString");
function googleImageFormula(imageUrl) {
  if (!imageUrl) return "";
  const escaped = googleSheetFormulaString(imageUrl);
  return `=IFERROR(IMAGE("${escaped}",4,96,96),"Image unavailable")`;
}
__name(googleImageFormula, "googleImageFormula");
__name2(googleImageFormula, "googleImageFormula");
function supplierOrderLogKey(order, deliveryId = "") {
  const stable = shopifyOrderId(order) || deliveryId || crypto.randomUUID();
  return `${SUPPLIER_ORDER_ROOT}${slugify(stable)}.json`;
}
__name(supplierOrderLogKey, "supplierOrderLogKey");
__name2(supplierOrderLogKey, "supplierOrderLogKey");
function supplierPortalBusinessId(value) {
  return slugify(value || "esntlsclub") || "esntlsclub";
}
__name(supplierPortalBusinessId, "supplierPortalBusinessId");
__name2(supplierPortalBusinessId, "supplierPortalBusinessId");
function supplierPortalOrderKey(orderName, businessId = "esntlsclub") {
  const stable = safeMessageLine(orderName) || crypto.randomUUID();
  const business = supplierPortalBusinessId(businessId);
  const keyBase = business === "esntlsclub" ? stable : `${business}-${stable}`;
  return `${SUPPLIER_PORTAL_ORDER_ROOT}${slugify(keyBase)}.json`;
}
__name(supplierPortalOrderKey, "supplierPortalOrderKey");
__name2(supplierPortalOrderKey, "supplierPortalOrderKey");
function supplierPortalItemKey(lineItem, product, index) {
  const stable = safeMessageLine(
    lineItem?.admin_graphql_api_id || lineItem?.id || lineItem?.variant_id || lineItem?.variantId || [product?.raw?.id || product?.id || "item", fallbackShopifyLineItemTitle(lineItem), index + 1].join("-")
  );
  return slugify(stable) || `item-${index + 1}`;
}
__name(supplierPortalItemKey, "supplierPortalItemKey");
__name2(supplierPortalItemKey, "supplierPortalItemKey");
function supplierPortalAddressLines(shipping) {
  return [
    shipping.name,
    shipping.address1,
    shipping.address2,
    shipping.city,
    shipping.province,
    shipping.postcode,
    shipping.country
  ].map(safeMessageLine).filter(Boolean);
}
__name(supplierPortalAddressLines, "supplierPortalAddressLines");
__name2(supplierPortalAddressLines, "supplierPortalAddressLines");
function supplierPortalOrderStatus(items) {
  const visibleItems = Array.isArray(items) ? items : [];
  if (!visibleItems.length) return "empty";
  const shipped = visibleItems.filter((item) => item.fastDelivery ? item.shippedQuantity >= item.quantity : /^yes\b|^already\b/i.test(safeMessageLine(item.shopifyUpdated)));
  if (shipped.length === visibleItems.length) return "fulfilled";
  if (shipped.length) return "partial";
  return "open";
}
__name(supplierPortalOrderStatus, "supplierPortalOrderStatus");
__name2(supplierPortalOrderStatus, "supplierPortalOrderStatus");
function supplierPortalLineItemIds(lineItem) {
  return {
    shopifyLineItemId: safeMessageLine(lineItem?.admin_graphql_api_id || lineItem?.id),
    shopifyProductId: normalizeShopifyNumericId(lineItem?.product_id || lineItem?.productId || lineItem?.product?.id || lineItem?.variant?.product?.id),
    shopifyVariantId: normalizeShopifyNumericId(lineItem?.variant_id || lineItem?.variantId || lineItem?.variant?.id)
  };
}
__name(supplierPortalLineItemIds, "supplierPortalLineItemIds");
__name2(supplierPortalLineItemIds, "supplierPortalLineItemIds");
async function buildSupplierSheetRows(env, order) {
  const { list } = await readProductsPayload(env);
  const products = list.map((raw) => {
    const normalized = normalizeStoredProduct(raw);
    return { ...normalized, raw };
  });
  const shipping = shippingAddressFields(order);
  if (!shipping.name && !shipping.address1) throw new Error("Order is missing a shipping address");
  const orderDate = sheetString(order?.created_at || order?.createdAt || (/* @__PURE__ */ new Date()).toISOString());
  const orderName = shopifyOrderDisplayName(order);
  const rows = [];
  const excludedLineItems = [];
  const unresolvedLineItems = [];
  for (const lineItem of shopifyLineItems(order)) {
    const product = resolveEsntlsProductForShopifyLineItem(lineItem, products);
    if (fastParkaSourceId(lineItem) || isSupplierWhatsappExcludedItem(lineItem, product)) {
      excludedLineItems.push(fallbackShopifyLineItemTitle(lineItem));
      continue;
    }
    const optionParts = lineItemOptionParts(lineItem);
    const quantity = Math.max(1, Number(lineItem?.quantity || lineItem?.current_quantity || 1));
    const productTitle = safeMessageLine(product?.title || product?.raw?.name || fallbackShopifyLineItemTitle(lineItem));
    const imageUrl = await firstSupplierSheetImageUrl(env, product, lineItem);
    const productPage = esntlsProductPageUrl(product);
    if (!product) unresolvedLineItems.push(fallbackShopifyLineItemTitle(lineItem));
    rows.push([
      orderDate,
      orderName,
      shipping.name,
      shipping.address1,
      shipping.address2,
      shipping.city || shipping.province,
      shipping.postcode,
      shipping.country,
      googleImageFormula(imageUrl),
      "",
      productTitle,
      optionParts.join(" - "),
      quantity,
      "New",
      "",
      "",
      product ? "" : "Check item match",
      "No"
    ]);
  }
  return { rows, excludedLineItems, unresolvedLineItems };
}
__name(buildSupplierSheetRows, "buildSupplierSheetRows");
__name2(buildSupplierSheetRows, "buildSupplierSheetRows");
var SUPPLIER_PORTAL_FREE_DELIVERY_HISTORY = "supplier-portal/free-7-14-delivery-v1.json";
function supplierDeliveryRouting(lines) {
  const rates = Array.isArray(lines) ? lines : lines?.nodes || [];
  if (!rates.length) return "unknown";
  const freeStandard = rates.some((line) => {
    const rate = [line.title, line.code].filter(Boolean).join(" ");
    const amount = line.discountedPriceSet?.shopMoney?.amount ?? line.discounted_price_set?.shop_money?.amount ?? line.discounted_price ?? line.priceSet?.shopMoney?.amount ?? line.price_set?.shop_money?.amount ?? line.price;
    return amount != null && String(amount).trim() !== "" && Number(amount) === 0 && /\b7\s*(?:[-–—]|to)\s*14\s*(?:business\s+|working\s+)?days?\b/i.test(rate);
  });
  if (!freeStandard) return "other";
  const mixed = rates.some((line) => /next[\s-]+day|overnight|(?:fast|express)\s*(?:uk\s*)?delivery/i.test([line.title, line.code].filter(Boolean).join(" ")));
  return mixed ? "mixed" : "supplier";
}
function supplierPortalDispatchOnlyItem(item) {
  return Boolean(item?.fastDelivery || item?.supplierLocalDispatch);
}
function supplierPortalProjectFreeDelivery(order, historical) {
  if (order.businessId !== "esntlsclub") return order;
  const route = order.supplierDeliveryRoute && order.supplierDeliveryRoute !== "unknown"
    ? order.supplierDeliveryRoute
    : historical[order.orderName];
  if (route !== "supplier" && route !== "mixed") return null;
  const items = (order.items || []).filter((item) => !supplierPortalDispatchOnlyItem(item));
  return items.length ? { ...order, items, status: supplierPortalOrderStatus(items) } : null;
}
async function buildSupplierPortalOrder(env, order, products = null) {
  const productList = products || (await readProductsPayload(env)).list.map((raw) => {
    const normalized = normalizeStoredProduct(raw);
    return { ...normalized, raw };
  });
  const supplierDeliveryRoute = supplierDeliveryRouting(order?.shipping_lines);
  const localVariantIds = supplierDeliveryRoute === "mixed" ? new Set(productList.flatMap((p) => linkedNextDayVariantRefs(p.raw || p)).map((v) => v.variantId)) : null;
  const shipping = shippingAddressFields(order);
  if (!shipping.name && !shipping.address1) throw new Error("Order is missing a shipping address");
  const orderDate = sheetString(order?.created_at || order?.createdAt || (/* @__PURE__ */ new Date()).toISOString());
  const orderName = shopifyOrderDisplayName(order);
  const items = [];
  const excludedLineItems = [];
  const unresolvedLineItems = [];
  let index = 0;
  for (const lineItem of shopifyLineItems(order)) {
    const product = resolveEsntlsProductForShopifyLineItem(lineItem, productList);
    if (isSupplierWhatsappExcludedItem(lineItem, product)) {
      excludedLineItems.push(fallbackShopifyLineItemTitle(lineItem));
      index++;
      continue;
    }
    const fastDelivery = Boolean(fastParkaSourceId(lineItem));
    const shippedQuantity = fastDelivery ? fastParkaShippedQuantity(order, lineItem) : 0;
    const optionParts = lineItemOptionParts(lineItem);
    const quantity = Math.max(1, Number(lineItem?.quantity || lineItem?.current_quantity || 1));
    const productTitle = safeMessageLine(product?.title || product?.raw?.name || fallbackShopifyLineItemTitle(lineItem));
    const imageUrl = await firstSupplierSheetImageUrl(env, product, lineItem);
    if (!product) unresolvedLineItems.push(fallbackShopifyLineItemTitle(lineItem));
    items.push({
      itemKey: supplierPortalItemKey(lineItem, product, index),
      sourceProductId: safeMessageLine(product?.raw?.id || product?.id || fastParkaSourceId(lineItem)),
      productName: productTitle,
      option: optionParts.join(" - "),
      quantity,
      ...fastDelivery ? {
        fastDelivery,
        shippedQuantity,
        netSales: Number(lineItem.discountedTotalAmount ?? Number(lineItem.price || 0) * quantity - Number(lineItem.total_discount || 0)) || 0
      } : {},
      imageUrl,
      productPageUrl: "",
      ...supplierPortalLineItemIds(lineItem),
      supplierLocalDispatch: Boolean(fastDelivery || /(?:^|-)FAST(?:-|$)/i.test(shopifyLineItemSku(lineItem)) || /(?:fast\s+uk\s+delivery|next[\s-]+day\s+delivery)/i.test([lineItem.title, lineItem.name].filter(Boolean).join(" ")) || localVariantIds?.has(normalizeShopifyNumericId(lineItem.variant_id || lineItem.variant?.id))),
      supplierStatus: fastDelivery ? "ESNTLS dispatch \xB7 Do not ship" : "New",
      trackingNumber: "",
      courier: "",
      supplierNotes: product ? "" : "Check item match",
      shopifyUpdated: "No",
      shopifyFulfillmentId: "",
      trackingUpdatedAt: ""
    });
    index++;
  }
  return {
    key: supplierPortalOrderKey(orderName, "esntlsclub"),
    businessId: "esntlsclub",
    supplierDeliveryRoute,
    businessName: "ESNTLS Club",
    orderId: shopifyOrderId(order),
    orderName,
    orderNumber: orderNameNumber(order),
    orderDate,
    salesTotal: Number(order?.current_subtotal_price || order?.subtotal_price || order?.total_price || 0) || 0,
    financialStatus: safeMessageLine(order?.financial_status || order?.displayFinancialStatus).toUpperCase(),
    cancelledAt: safeMessageLine(order?.cancelled_at || order?.cancelledAt),
    shipping: items.length && items.every((item) => item.fastDelivery) ? {} : shipping,
    addressLines: items.length && items.every((item) => item.fastDelivery) ? [] : supplierPortalAddressLines(shipping),
    items,
    status: supplierPortalOrderStatus(items),
    excludedLineItems,
    unresolvedLineItems,
    sourceUpdatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
__name(buildSupplierPortalOrder, "buildSupplierPortalOrder");
__name2(buildSupplierPortalOrder, "buildSupplierPortalOrder");
function supplierPortalMergeItem(incoming, existingItems) {
  const existing = existingItems.find((item) => item.itemKey === incoming.itemKey) || existingItems.find((item) => {
    if (incoming.fastDelivery || item.fastDelivery) return false;
    return normalizeTitleKey(item.productName) === normalizeTitleKey(incoming.productName) && normalizeTitleKey(item.option) === normalizeTitleKey(incoming.option);
  });
  if (!existing) return incoming;
  return {
    ...incoming,
    itemKey: existing.itemKey || incoming.itemKey,
    sourceProductId: incoming.sourceProductId || existing.sourceProductId || "",
    productName: incoming.productName || existing.productName || "",
    option: incoming.option || existing.option || "",
    quantity: incoming.quantity || existing.quantity || 1,
    imageUrl: incoming.imageUrl || existing.imageUrl || "",
    productPageUrl: "",
    shopifyLineItemId: incoming.shopifyLineItemId || existing.shopifyLineItemId || "",
    shopifyProductId: incoming.shopifyProductId || existing.shopifyProductId || "",
    shopifyVariantId: incoming.shopifyVariantId || existing.shopifyVariantId || "",
    supplierStatus: existing.supplierStatus || incoming.supplierStatus,
    trackingNumber: existing.trackingNumber || incoming.trackingNumber,
    courier: existing.courier || incoming.courier,
    supplierNotes: existing.supplierNotes || incoming.supplierNotes,
    shopifyUpdated: existing.shopifyUpdated || incoming.shopifyUpdated,
    shopifyFulfillmentId: existing.shopifyFulfillmentId || incoming.shopifyFulfillmentId,
    trackingUpdatedAt: existing.trackingUpdatedAt || incoming.trackingUpdatedAt
  };
}
__name(supplierPortalMergeItem, "supplierPortalMergeItem");
__name2(supplierPortalMergeItem, "supplierPortalMergeItem");
function mergeSupplierPortalOrder(existing, incoming, options = {}) {
  const existingItems = Array.isArray(existing?.items) ? existing.items : [];
  const items = incoming.items.map((item) => supplierPortalMergeItem(item, existingItems));
  const mergedItems = options.preserveUnmatchedExisting ? [
    ...items,
    ...existingItems.filter((existingItem) => {
      return !items.some((item) => {
        return item.itemKey === existingItem.itemKey || normalizeTitleKey(item.productName) === normalizeTitleKey(existingItem.productName) && normalizeTitleKey(item.option) === normalizeTitleKey(existingItem.option);
      });
    })
  ] : items;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return {
    ...incoming,
    key: existing?.key || incoming.key,
    salesTotal: Number(incoming?.salesTotal || existing?.salesTotal || 0) || 0,
    financialStatus: incoming.financialStatus || existing?.financialStatus || "",
    cancelledAt: incoming.cancelledAt || existing?.cancelledAt || "",
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    lastShopifySyncAt: now,
    items: mergedItems,
    status: supplierPortalOrderStatus(mergedItems)
  };
}
__name(mergeSupplierPortalOrder, "mergeSupplierPortalOrder");
__name2(mergeSupplierPortalOrder, "mergeSupplierPortalOrder");
async function readSupplierPortalOrder(env, orderNameOrKey) {
  if (!env.BUCKET) throw new Error("BUCKET binding is not configured");
  const value = safeMessageLine(orderNameOrKey);
  const key = value.startsWith(SUPPLIER_PORTAL_ORDER_ROOT) ? value : supplierPortalOrderKey(value);
  const object = await env.BUCKET.get(key);
  if (!object) return null;
  const order = JSON.parse(await object.text());
  return { ...order, key };
}
__name(readSupplierPortalOrder, "readSupplierPortalOrder");
__name2(readSupplierPortalOrder, "readSupplierPortalOrder");
async function writeSupplierPortalOrder(env, order) {
  if (!env.BUCKET) throw new Error("BUCKET binding is not configured");
  const key = order.key || supplierPortalOrderKey(order.orderName, order.businessId || "esntlsclub");
  const payload = {
    ...order,
    key,
    status: supplierPortalOrderStatus(order.items),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  await env.BUCKET.put(key, JSON.stringify(payload, null, 2), {
    httpMetadata: { contentType: JSON_CONTENT_TYPE }
  });
  return payload;
}
__name(writeSupplierPortalOrder, "writeSupplierPortalOrder");
__name2(writeSupplierPortalOrder, "writeSupplierPortalOrder");
function supplierPortalHiddenItemKey(orderName, itemKey = "", businessId = "esntlsclub") {
  const business = supplierPortalBusinessId(businessId);
  const orderPart = slugify(business === "esntlsclub" ? orderName || "order" : `${business}-${orderName || "order"}`);
  const itemPart = slugify(itemKey || crypto.randomUUID());
  return `${SUPPLIER_PORTAL_HIDDEN_ITEM_ROOT}${orderPart}-${itemPart}.json`;
}
__name(supplierPortalHiddenItemKey, "supplierPortalHiddenItemKey");
__name2(supplierPortalHiddenItemKey, "supplierPortalHiddenItemKey");
function supplierPortalHiddenItemPrefix(orderName, businessId = "esntlsclub") {
  const business = supplierPortalBusinessId(businessId);
  const orderPart = slugify(business === "esntlsclub" ? orderName || "order" : `${business}-${orderName || "order"}`);
  return `${SUPPLIER_PORTAL_HIDDEN_ITEM_ROOT}${orderPart}-`;
}
__name(supplierPortalHiddenItemPrefix, "supplierPortalHiddenItemPrefix");
__name2(supplierPortalHiddenItemPrefix, "supplierPortalHiddenItemPrefix");
function supplierPortalHiddenItemMatches(hidden, item) {
  if (!hidden || !item) return false;
  if (safeMessageLine(hidden.itemKey) && safeMessageLine(hidden.itemKey) === safeMessageLine(item.itemKey)) return true;
  return normalizeTitleKey(hidden.productName) === normalizeTitleKey(item.productName) && normalizeTitleKey(hidden.option) === normalizeTitleKey(item.option);
}
__name(supplierPortalHiddenItemMatches, "supplierPortalHiddenItemMatches");
__name2(supplierPortalHiddenItemMatches, "supplierPortalHiddenItemMatches");
async function listSupplierPortalHiddenItems(env, orderNameOrOrder, businessId = "esntlsclub") {
  if (!env.BUCKET) return [];
  const orderName = typeof orderNameOrOrder === "object" ? orderNameOrOrder?.orderName : orderNameOrOrder;
  const business = typeof orderNameOrOrder === "object" ? orderNameOrOrder?.businessId || businessId : businessId;
  const prefix = supplierPortalHiddenItemPrefix(orderName, business);
  const listed = await env.BUCKET.list({ prefix, limit: 1e3 });
  const hidden = [];
  for (const object of listed.objects || []) {
    const stored = await env.BUCKET.get(object.key);
    if (!stored) continue;
    try {
      hidden.push({ ...JSON.parse(await stored.text()), key: object.key });
    } catch {
    }
  }
  return hidden;
}
__name(listSupplierPortalHiddenItems, "listSupplierPortalHiddenItems");
__name2(listSupplierPortalHiddenItems, "listSupplierPortalHiddenItems");
async function applySupplierPortalHiddenItems(env, order) {
  const hiddenItems = await listSupplierPortalHiddenItems(env, order);
  if (!hiddenItems.length) return order;
  const items = (order.items || []).filter((item) => {
    return !hiddenItems.some((hidden) => supplierPortalHiddenItemMatches(hidden, item));
  });
  return {
    ...order,
    items,
    hiddenItems: uniqueList([
      ...Array.isArray(order.hiddenItems) ? order.hiddenItems : [],
      ...hiddenItems.map((hidden) => [hidden.productName, hidden.option].filter(Boolean).join(" - "))
    ]),
    status: supplierPortalOrderStatus(items)
  };
}
__name(applySupplierPortalHiddenItems, "applySupplierPortalHiddenItems");
__name2(applySupplierPortalHiddenItems, "applySupplierPortalHiddenItems");
async function writeSupplierPortalHiddenItem(env, order, item, requestBody = {}) {
  if (!env.BUCKET) throw new Error("BUCKET binding is not configured");
  const record = {
    businessId: supplierPortalBusinessId(order.businessId || "esntlsclub"),
    businessName: safeMessageLine(order.businessName || "ESNTLS Club"),
    orderName: safeMessageLine(order.orderName),
    orderKey: safeMessageLine(order.key),
    itemKey: safeMessageLine(item.itemKey),
    productName: safeMessageLine(item.productName),
    option: safeMessageLine(item.option),
    reason: safeMessageLine(requestBody.reason || "Removed from supplier portal"),
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  const key = supplierPortalHiddenItemKey(record.orderName, record.itemKey || `${record.productName}-${record.option}`, record.businessId);
  await env.BUCKET.put(key, JSON.stringify(record, null, 2), {
    httpMetadata: { contentType: JSON_CONTENT_TYPE }
  });
  return { ...record, key };
}
__name(writeSupplierPortalHiddenItem, "writeSupplierPortalHiddenItem");
__name2(writeSupplierPortalHiddenItem, "writeSupplierPortalHiddenItem");
async function hideSupplierPortalItem(env, requestBody = {}) {
  const orderKey = safeMessageLine(requestBody.orderKey || requestBody.key || requestBody.orderName);
  if (!orderKey) throw new Error("Missing order key");
  const order = await readSupplierPortalOrder(env, orderKey);
  if (!order) throw new Error("Supplier portal order was not found");
  const itemKey = safeMessageLine(requestBody.itemKey);
  const productName = safeMessageLine(requestBody.productName);
  const option = safeMessageLine(requestBody.option);
  const matches = (order.items || []).filter((item) => {
    if (itemKey && safeMessageLine(item.itemKey) === itemKey) return true;
    if (!productName) return false;
    return normalizeTitleKey(item.productName) === normalizeTitleKey(productName) && (!option || normalizeTitleKey(item.option) === normalizeTitleKey(option));
  });
  if (!matches.length) throw new Error("Matching portal item was not found");
  const hidden = [];
  for (const item of matches) {
    hidden.push(await writeSupplierPortalHiddenItem(env, order, item, requestBody));
  }
  const hiddenKeys = new Set(matches.map((item) => safeMessageLine(item.itemKey)));
  const remainingItems = (order.items || []).filter((item) => !hiddenKeys.has(safeMessageLine(item.itemKey)));
  if (!remainingItems.length) {
    await env.BUCKET.delete(order.key);
  } else {
    await writeSupplierPortalOrder(env, {
      ...order,
      items: remainingItems,
      hiddenItems: uniqueList([
        ...Array.isArray(order.hiddenItems) ? order.hiddenItems : [],
        ...hidden.map((item) => [item.productName, item.option].filter(Boolean).join(" - "))
      ]),
      status: supplierPortalOrderStatus(remainingItems)
    });
  }
  return {
    ok: true,
    status: "hidden",
    orderName: order.orderName,
    hiddenCount: hidden.length,
    remainingItems: remainingItems.length
  };
}
__name(hideSupplierPortalItem, "hideSupplierPortalItem");
__name2(hideSupplierPortalItem, "hideSupplierPortalItem");
async function upsertSupplierPortalOrder(env, order, options = {}) {
  const incoming = await applySupplierPortalHiddenItems(env, await buildSupplierPortalOrder(env, order, options.products || null));
  if (!incoming.items.length) {
    return {
      ok: true,
      status: "skipped",
      reason: "No supplier portal items after exclusions",
      orderName: incoming.orderName,
      excludedLineItems: incoming.excludedLineItems
    };
  }
  const existing = await readSupplierPortalOrder(env, incoming.key);
  const merged = mergeSupplierPortalOrder(existing, incoming);
  merged.source = options.source || merged.source || "shopify";
  const saved = await writeSupplierPortalOrder(env, merged);
  return {
    ok: true,
    status: existing ? "updated" : "created",
    orderName: saved.orderName,
    itemCount: saved.items.length,
    key: saved.key
  };
}
__name(upsertSupplierPortalOrder, "upsertSupplierPortalOrder");
__name2(upsertSupplierPortalOrder, "upsertSupplierPortalOrder");
async function listSupplierPortalOrders(env, limit = 100, project = null) {
  if (!env.BUCKET) throw new Error("BUCKET binding is not configured");
  const safeLimit = Math.max(1, Math.min(1000, Number(limit || 100)));
  const orders = [];
  let cursor = void 0;
  while (true) {
    const listed = await env.BUCKET.list({
      prefix: SUPPLIER_PORTAL_ORDER_ROOT,
      limit: 1e3,
      cursor
    });
    const objects = listed.objects || [];
    for (let offset = 0; offset < objects.length; offset += 10) {
      const batch = await Promise.all(objects.slice(offset, offset + 10).map(async (object) => {
        const stored = await env.BUCKET.get(object.key);
        if (!stored) return null;
        try {
          const order = JSON.parse(await stored.text());
          return { ...order, key: object.key, uploaded: object.uploaded };
        } catch {
          return { key: object.key, status: "unreadable", items: [] };
        }
      }));
      orders.push(...batch.filter(Boolean));
    }
    if (!listed.truncated || !listed.cursor) break;
    cursor = listed.cursor;
  }
  orders.sort((a, b) => {
    const byDate = String(b.orderDate || b.createdAt || b.uploaded || "").localeCompare(String(a.orderDate || a.createdAt || a.uploaded || ""));
    if (byDate) return byDate;
    const byNumber = Number(b.orderNumber || 0) - Number(a.orderNumber || 0);
    if (byNumber) return byNumber;
    return String(b.businessId || "").localeCompare(String(a.businessId || ""));
  });
  return (project ? orders.map(project).filter(Boolean) : orders).slice(0, safeLimit);
}
__name(listSupplierPortalOrders, "listSupplierPortalOrders");
__name2(listSupplierPortalOrders, "listSupplierPortalOrders");
async function buildSupplierWhatsappOrder(env, order) {
  const { list } = await readProductsPayload(env);
  const products = list.map((raw) => {
    const normalized = normalizeStoredProduct(raw);
    return { ...normalized, raw };
  });
  const address = shippingAddressLines(order);
  if (!address.length) throw new Error("Order is missing a shipping address");
  const sentLineItems = [];
  const excludedLineItems = [];
  for (const lineItem of shopifyLineItems(order)) {
    const product = resolveEsntlsProductForShopifyLineItem(lineItem, products);
    if (fastParkaSourceId(lineItem) || isSupplierWhatsappExcludedItem(lineItem, product)) {
      excludedLineItems.push(fallbackShopifyLineItemTitle(lineItem));
      continue;
    }
    sentLineItems.push(formatSupplierLineItem(lineItem, product));
  }
  if (!sentLineItems.length) {
    return {
      orderName: shopifyOrderDisplayName(order),
      message: "",
      sentLineItems,
      excludedLineItems,
      skipReason: "No supplier line items after exclusions"
    };
  }
  return {
    orderName: shopifyOrderDisplayName(order),
    message: [...address, "", ...sentLineItems].join("\n"),
    sentLineItems,
    excludedLineItems,
    skipReason: ""
  };
}
__name(buildSupplierWhatsappOrder, "buildSupplierWhatsappOrder");
__name2(buildSupplierWhatsappOrder, "buildSupplierWhatsappOrder");
function normalizeWhatsappNumber(value) {
  return String(value || "").replace(/[^\d]/g, "").replace(/^00/, "");
}
__name(normalizeWhatsappNumber, "normalizeWhatsappNumber");
__name2(normalizeWhatsappNumber, "normalizeWhatsappNumber");
function whatsappRecipients(env) {
  const recipients = [
    ...splitList(env.WHATSAPP_SUPPLIER_TO),
    ...splitList(env.WHATSAPP_OWNER_TO)
  ].map(normalizeWhatsappNumber).filter(Boolean);
  return uniqueList(recipients);
}
__name(whatsappRecipients, "whatsappRecipients");
__name2(whatsappRecipients, "whatsappRecipients");
function maskWhatsappRecipient(value) {
  const number = normalizeWhatsappNumber(value);
  if (number.length <= 4) return "****";
  return `${"*".repeat(Math.max(0, number.length - 4))}${number.slice(-4)}`;
}
__name(maskWhatsappRecipient, "maskWhatsappRecipient");
__name2(maskWhatsappRecipient, "maskWhatsappRecipient");
async function hmacSha256Base64(secret, data) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, data);
  return bytesToBase64(new Uint8Array(signature));
}
__name(hmacSha256Base64, "hmacSha256Base64");
__name2(hmacSha256Base64, "hmacSha256Base64");
function bytesToBase64(bytes) {
  let binary = "";
  const chunkSize = 32768;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}
__name(bytesToBase64, "bytesToBase64");
__name2(bytesToBase64, "bytesToBase64");
function base64ToBytes(value) {
  try {
    const binary = atob(String(value || "").trim());
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return new Uint8Array();
  }
}
__name(base64ToBytes, "base64ToBytes");
__name2(base64ToBytes, "base64ToBytes");
function base64UrlEncodeBytes(bytes) {
  return bytesToBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
__name(base64UrlEncodeBytes, "base64UrlEncodeBytes");
__name2(base64UrlEncodeBytes, "base64UrlEncodeBytes");
function base64UrlEncodeJson(value) {
  return base64UrlEncodeBytes(new TextEncoder().encode(JSON.stringify(value)));
}
__name(base64UrlEncodeJson, "base64UrlEncodeJson");
__name2(base64UrlEncodeJson, "base64UrlEncodeJson");
function pemToArrayBuffer(pem) {
  const normalized = String(pem || "").replace(/\\n/g, "\n").replace(/-----BEGIN PRIVATE KEY-----/g, "").replace(/-----END PRIVATE KEY-----/g, "").replace(/\s+/g, "");
  const bytes = base64ToBytes(normalized);
  if (!bytes.length) throw new Error("GOOGLE_PRIVATE_KEY is not a valid private key");
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}
__name(pemToArrayBuffer, "pemToArrayBuffer");
__name2(pemToArrayBuffer, "pemToArrayBuffer");
async function signGoogleJwt(unsignedJwt, privateKeyPem) {
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToArrayBuffer(privateKeyPem),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(unsignedJwt)
  );
  return base64UrlEncodeBytes(new Uint8Array(signature));
}
__name(signGoogleJwt, "signGoogleJwt");
__name2(signGoogleJwt, "signGoogleJwt");
async function getGoogleSheetsAccessToken(env) {
  const email = safeMessageLine(env.GOOGLE_SERVICE_ACCOUNT_EMAIL);
  const privateKey = String(env.GOOGLE_PRIVATE_KEY || "").replace(/\\n/g, "\n").trim();
  if (!email) throw new Error("GOOGLE_SERVICE_ACCOUNT_EMAIL env var not set");
  if (!privateKey) throw new Error("GOOGLE_PRIVATE_KEY env var not set");
  const now = Math.floor(Date.now() / 1e3);
  const cacheKey = `${email}:${privateKey.slice(-48)}`;
  if (googleSheetsTokenCache.cacheKey === cacheKey && googleSheetsTokenCache.accessToken && googleSheetsTokenCache.expiresAt > now + 60) {
    return googleSheetsTokenCache.accessToken;
  }
  const unsignedJwt = [
    base64UrlEncodeJson({ alg: "RS256", typ: "JWT" }),
    base64UrlEncodeJson({
      iss: email,
      scope: "https://www.googleapis.com/auth/spreadsheets",
      aud: "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now
    })
  ].join(".");
  const assertion = `${unsignedJwt}.${await signGoogleJwt(unsignedJwt, privateKey)}`;
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion
    })
  });
  const data = await readJsonResponse(response);
  if (!response.ok || data.error || !data.access_token) {
    throw new Error(`Google Sheets authentication failed: ${data.error_description || data.error || response.status}`);
  }
  googleSheetsTokenCache = {
    cacheKey,
    accessToken: data.access_token,
    expiresAt: now + Math.max(60, Number(data.expires_in || 3600))
  };
  return data.access_token;
}
__name(getGoogleSheetsAccessToken, "getGoogleSheetsAccessToken");
__name2(getGoogleSheetsAccessToken, "getGoogleSheetsAccessToken");
function googleSheetsTabName(env) {
  return sheetString(env.SUPPLIER_SHEET_TAB || "Orders") || "Orders";
}
__name(googleSheetsTabName, "googleSheetsTabName");
__name2(googleSheetsTabName, "googleSheetsTabName");
function googleSheetsA1SheetName(tabName) {
  const name = googleSheetFormulaString(tabName);
  return /^[A-Za-z0-9_]+$/.test(name) ? name : `'${name.replace(/'/g, "''")}'`;
}
__name(googleSheetsA1SheetName, "googleSheetsA1SheetName");
__name2(googleSheetsA1SheetName, "googleSheetsA1SheetName");
function supplierSheetConfigured(env) {
  return Boolean(env.GOOGLE_SUPPLIER_SHEET_ID && env.GOOGLE_SERVICE_ACCOUNT_EMAIL && env.GOOGLE_PRIVATE_KEY);
}
__name(supplierSheetConfigured, "supplierSheetConfigured");
__name2(supplierSheetConfigured, "supplierSheetConfigured");
function supplierWhatsappEnabled(env) {
  return /^true$/i.test(String(env.SUPPLIER_WHATSAPP_ENABLED || "").trim());
}
__name(supplierWhatsappEnabled, "supplierWhatsappEnabled");
__name2(supplierWhatsappEnabled, "supplierWhatsappEnabled");
async function appendRowsToSupplierGoogleSheet(env, rows) {
  if (!rows.length) return { status: "skipped", reason: "No supplier rows to append" };
  const sheetId = safeMessageLine(env.GOOGLE_SUPPLIER_SHEET_ID);
  if (!sheetId) throw new Error("GOOGLE_SUPPLIER_SHEET_ID env var not set");
  const accessToken = await getGoogleSheetsAccessToken(env);
  const range = `${googleSheetsA1SheetName(googleSheetsTabName(env))}!A:R`;
  const endpoint = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      majorDimension: "ROWS",
      values: rows
    })
  });
  const data = await readJsonResponse(response);
  if (!response.ok || data.error) {
    throw new Error(`Google Sheets append failed: ${JSON.stringify(data.error || data)}`);
  }
  return {
    status: "appended",
    spreadsheetId: sheetId,
    tab: googleSheetsTabName(env),
    rowCount: rows.length,
    updatedRange: data.updates?.updatedRange || ""
  };
}
__name(appendRowsToSupplierGoogleSheet, "appendRowsToSupplierGoogleSheet");
__name2(appendRowsToSupplierGoogleSheet, "appendRowsToSupplierGoogleSheet");
async function getSupplierGoogleSheetValues(env, range, options = {}) {
  const sheetId = safeMessageLine(env.GOOGLE_SUPPLIER_SHEET_ID);
  if (!sheetId) throw new Error("GOOGLE_SUPPLIER_SHEET_ID env var not set");
  const params = new URLSearchParams();
  if (options.valueRenderOption) params.set("valueRenderOption", options.valueRenderOption);
  const suffix = params.toString() ? `?${params.toString()}` : "";
  const endpoint = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/${encodeURIComponent(range)}${suffix}`;
  const response = await fetch(endpoint, {
    headers: { "Authorization": `Bearer ${await getGoogleSheetsAccessToken(env)}` }
  });
  const data = await readJsonResponse(response);
  if (!response.ok || data.error) {
    throw new Error(`Google Sheets read failed: ${JSON.stringify(data.error || data)}`);
  }
  return data;
}
__name(getSupplierGoogleSheetValues, "getSupplierGoogleSheetValues");
__name2(getSupplierGoogleSheetValues, "getSupplierGoogleSheetValues");
async function batchUpdateSupplierGoogleSheetValues(env, updates, valueInputOption = "USER_ENTERED") {
  if (!updates.length) return { status: "skipped", rowCount: 0 };
  const sheetId = safeMessageLine(env.GOOGLE_SUPPLIER_SHEET_ID);
  if (!sheetId) throw new Error("GOOGLE_SUPPLIER_SHEET_ID env var not set");
  const endpoint = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values:batchUpdate`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${await getGoogleSheetsAccessToken(env)}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      valueInputOption,
      data: updates
    })
  });
  const data = await readJsonResponse(response);
  if (!response.ok || data.error) {
    throw new Error(`Google Sheets update failed: ${JSON.stringify(data.error || data)}`);
  }
  return {
    status: "updated",
    rowCount: updates.length,
    totalUpdatedCells: data.totalUpdatedCells || 0
  };
}
__name(batchUpdateSupplierGoogleSheetValues, "batchUpdateSupplierGoogleSheetValues");
__name2(batchUpdateSupplierGoogleSheetValues, "batchUpdateSupplierGoogleSheetValues");
function supplierTrackingSyncEnabled(env) {
  return !/^false$/i.test(String(env.SUPPLIER_TRACKING_SYNC_ENABLED || "true").trim());
}
__name(supplierTrackingSyncEnabled, "supplierTrackingSyncEnabled");
__name2(supplierTrackingSyncEnabled, "supplierTrackingSyncEnabled");
function supplierTrackingCell(row, index) {
  return sheetString(Array.isArray(row) ? row[index] : "");
}
__name(supplierTrackingCell, "supplierTrackingCell");
__name2(supplierTrackingCell, "supplierTrackingCell");
function supplierTrackingStatusAllowsUpdate(value) {
  const text = safeMessageLine(value).toLowerCase();
  return !text || text === "no" || text === "pending" || text === "ready" || text === "retry";
}
__name(supplierTrackingStatusAllowsUpdate, "supplierTrackingStatusAllowsUpdate");
__name2(supplierTrackingStatusAllowsUpdate, "supplierTrackingStatusAllowsUpdate");
function splitTrackingNumbers(value) {
  return uniqueList(String(value || "").split(/[\r\n,;]+/).map(safeMessageLine).filter(Boolean));
}
__name(splitTrackingNumbers, "splitTrackingNumbers");
__name2(splitTrackingNumbers, "splitTrackingNumbers");
function normalizeTrackingCompany(value) {
  const text = safeMessageLine(value);
  const key = normalizeTitleKey(text);
  const known = {
    "china post": "China Post",
    "dhl": "DHL",
    "dpd": "DPD",
    "evri": "Evri",
    "fedex": "FedEx",
    "hermes": "Evri",
    "parcelforce": "Parcelforce",
    "royal mail": "Royal Mail",
    "ups": "UPS",
    "usps": "USPS",
    "yodel": "Yodel"
  };
  return known[key] || text;
}
__name(normalizeTrackingCompany, "normalizeTrackingCompany");
__name2(normalizeTrackingCompany, "normalizeTrackingCompany");
function supplierTrackingRowsFromValues(values) {
  const rows = [];
  for (let index = 1; index < (values || []).length; index++) {
    const row = values[index] || [];
    const orderName = supplierTrackingCell(row, SUPPLIER_SHEET_COLS.ORDER_NAME);
    const trackingNumbers = splitTrackingNumbers(supplierTrackingCell(row, SUPPLIER_SHEET_COLS.TRACKING_NUMBER));
    const shopifyUpdated = supplierTrackingCell(row, SUPPLIER_SHEET_COLS.SHOPIFY_UPDATED);
    if (!orderName || !trackingNumbers.length || !supplierTrackingStatusAllowsUpdate(shopifyUpdated)) continue;
    rows.push({
      rowNumber: index + 1,
      orderName,
      productName: supplierTrackingCell(row, SUPPLIER_SHEET_COLS.PRODUCT_NAME),
      option: supplierTrackingCell(row, SUPPLIER_SHEET_COLS.OPTION),
      quantity: Math.max(1, Number(supplierTrackingCell(row, SUPPLIER_SHEET_COLS.QUANTITY) || 1)),
      supplierStatus: supplierTrackingCell(row, SUPPLIER_SHEET_COLS.SUPPLIER_STATUS),
      trackingNumbers,
      courier: normalizeTrackingCompany(supplierTrackingCell(row, SUPPLIER_SHEET_COLS.COURIER))
    });
  }
  return rows;
}
__name(supplierTrackingRowsFromValues, "supplierTrackingRowsFromValues");
__name2(supplierTrackingRowsFromValues, "supplierTrackingRowsFromValues");
function supplierSheetImageUrlFromCell(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  const imageFormula = text.match(/IMAGE\s*\(\s*"((?:[^"]|"")*)"/i);
  const quotedUrl = text.match(/"(https?:\/\/(?:[^"]|"")+)"/i);
  const bareUrl = text.match(/https?:\/\/[^\s")]+/i);
  const raw = imageFormula?.[1] || quotedUrl?.[1] || bareUrl?.[0] || "";
  const url = safeMessageLine(raw.replace(/""/g, '"'));
  return /^https?:\/\//i.test(url) ? url : "";
}
__name(supplierSheetImageUrlFromCell, "supplierSheetImageUrlFromCell");
__name2(supplierSheetImageUrlFromCell, "supplierSheetImageUrlFromCell");
async function supplierPortalSheetImageUrl(env, row) {
  const sourceUrl = supplierSheetImageUrlFromCell(row.raw[SUPPLIER_SHEET_COLS.PRODUCT_IMAGE]) || supplierSheetImageUrlFromCell(row.raw[SUPPLIER_SHEET_COLS.PRODUCT_IMAGE_URL]);
  if (!sourceUrl) return "";
  const key = r2KeyFromImageUrl(sourceUrl);
  if (key) return supplierSheetImageUrlForR2Key(env, key);
  const source = supplierImageSourceUrl(sourceUrl);
  if (!source) return "";
  const mirrored = await mirrorSupplierSheetImage(env, source, {
    id: `sheet-${row.rowNumber}`,
    raw: { id: `sheet-${row.rowNumber}` }
  }).catch(() => "");
  return supplierSheetImageUrlFromSource(env, mirrored || source);
}
__name(supplierPortalSheetImageUrl, "supplierPortalSheetImageUrl");
__name2(supplierPortalSheetImageUrl, "supplierPortalSheetImageUrl");
async function supplierPortalSheetRowsFromValues(env, values) {
  const rows = [];
  for (let index = 1; index < (values || []).length; index++) {
    const raw = values[index] || [];
    const orderName = supplierTrackingCell(raw, SUPPLIER_SHEET_COLS.ORDER_NAME);
    const productName = supplierTrackingCell(raw, SUPPLIER_SHEET_COLS.PRODUCT_NAME);
    if (!orderName || !productName) continue;
    const row = {
      raw,
      rowNumber: index + 1,
      orderDate: supplierTrackingCell(raw, SUPPLIER_SHEET_COLS.ORDER_DATE),
      orderName,
      customerName: supplierTrackingCell(raw, SUPPLIER_SHEET_COLS.CUSTOMER_NAME),
      address1: supplierTrackingCell(raw, SUPPLIER_SHEET_COLS.ADDRESS_1),
      address2: supplierTrackingCell(raw, SUPPLIER_SHEET_COLS.ADDRESS_2),
      city: supplierTrackingCell(raw, SUPPLIER_SHEET_COLS.CITY),
      postcode: supplierTrackingCell(raw, SUPPLIER_SHEET_COLS.POSTCODE),
      country: supplierTrackingCell(raw, SUPPLIER_SHEET_COLS.COUNTRY),
      productName,
      option: supplierTrackingCell(raw, SUPPLIER_SHEET_COLS.OPTION),
      quantity: Math.max(1, Number(supplierTrackingCell(raw, SUPPLIER_SHEET_COLS.QUANTITY) || 1)),
      supplierStatus: supplierTrackingCell(raw, SUPPLIER_SHEET_COLS.SUPPLIER_STATUS) || "New",
      trackingNumber: supplierTrackingCell(raw, SUPPLIER_SHEET_COLS.TRACKING_NUMBER),
      courier: normalizeTrackingCompany(supplierTrackingCell(raw, SUPPLIER_SHEET_COLS.COURIER)),
      supplierNotes: supplierTrackingCell(raw, SUPPLIER_SHEET_COLS.SUPPLIER_NOTES),
      shopifyUpdated: supplierTrackingCell(raw, SUPPLIER_SHEET_COLS.SHOPIFY_UPDATED) || "No",
      imageUrl: ""
    };
    row.imageUrl = await supplierPortalSheetImageUrl(env, row);
    rows.push(row);
  }
  return rows;
}
__name(supplierPortalSheetRowsFromValues, "supplierPortalSheetRowsFromValues");
__name2(supplierPortalSheetRowsFromValues, "supplierPortalSheetRowsFromValues");
function groupSupplierPortalSheetRows(rows) {
  const grouped = /* @__PURE__ */ new Map();
  for (const row of rows) {
    const key = normalizeTitleKey(row.orderName);
    if (!grouped.has(key)) grouped.set(key, { orderName: row.orderName, rows: [] });
    grouped.get(key).rows.push(row);
  }
  return [...grouped.values()];
}
__name(groupSupplierPortalSheetRows, "groupSupplierPortalSheetRows");
__name2(groupSupplierPortalSheetRows, "groupSupplierPortalSheetRows");
function supplierPortalOrderFromSheetGroup(group) {
  const first = group.rows[0] || {};
  const shipping = {
    name: first.customerName || "",
    address1: first.address1 || "",
    address2: first.address2 || "",
    city: first.city || "",
    province: "",
    postcode: first.postcode || "",
    country: first.country || ""
  };
  const items = group.rows.map((row) => ({
    itemKey: `sheet-row-${row.rowNumber}`,
    sourceProductId: "",
    productName: row.productName,
    option: row.option,
    quantity: row.quantity,
    imageUrl: row.imageUrl,
    productPageUrl: "",
    shopifyLineItemId: "",
    shopifyProductId: "",
    shopifyVariantId: "",
    supplierStatus: row.supplierStatus || "New",
    trackingNumber: row.trackingNumber || "",
    courier: row.courier || "",
    supplierNotes: row.supplierNotes || "",
    shopifyUpdated: row.shopifyUpdated || "No",
    shopifyFulfillmentId: "",
    trackingUpdatedAt: row.trackingNumber ? (/* @__PURE__ */ new Date()).toISOString() : ""
  }));
  return {
    key: supplierPortalOrderKey(group.orderName),
    orderId: group.orderName,
    orderName: group.orderName,
    orderNumber: orderNameNumber({ name: group.orderName }),
    orderDate: first.orderDate || "",
    shipping,
    addressLines: supplierPortalAddressLines(shipping),
    items,
    status: supplierPortalOrderStatus(items),
    excludedLineItems: [],
    unresolvedLineItems: [],
    source: "google-sheet-import",
    sourceUpdatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
__name(supplierPortalOrderFromSheetGroup, "supplierPortalOrderFromSheetGroup");
__name2(supplierPortalOrderFromSheetGroup, "supplierPortalOrderFromSheetGroup");
function groupSupplierTrackingRows(rows) {
  const grouped = /* @__PURE__ */ new Map();
  for (const row of rows) {
    const key = row.orderName.toLowerCase();
    if (!grouped.has(key)) grouped.set(key, { orderName: row.orderName, rows: [] });
    grouped.get(key).rows.push(row);
  }
  return [...grouped.values()];
}
__name(groupSupplierTrackingRows, "groupSupplierTrackingRows");
__name2(groupSupplierTrackingRows, "groupSupplierTrackingRows");
function shopifyOrderSearchQuery(orderName) {
  const clean = safeMessageLine(orderName);
  const numeric = clean.match(/\d+/)?.[0];
  return numeric ? `name:${numeric}` : clean.replace(/["\\]/g, " ");
}
__name(shopifyOrderSearchQuery, "shopifyOrderSearchQuery");
__name2(shopifyOrderSearchQuery, "shopifyOrderSearchQuery");
function supplierTrackingTimestamp() {
  return `${(/* @__PURE__ */ new Date()).toISOString().replace("T", " ").slice(0, 16)} UTC`;
}
__name(supplierTrackingTimestamp, "supplierTrackingTimestamp");
__name2(supplierTrackingTimestamp, "supplierTrackingTimestamp");
function supplierTrackingStatusUpdate(env, rowNumber, value) {
  const tab = googleSheetsA1SheetName(googleSheetsTabName(env));
  return {
    range: `${tab}!R${rowNumber}`,
    majorDimension: "ROWS",
    values: [[sheetString(value).slice(0, 240)]]
  };
}
__name(supplierTrackingStatusUpdate, "supplierTrackingStatusUpdate");
__name2(supplierTrackingStatusUpdate, "supplierTrackingStatusUpdate");
function trackingInfoForSupplierRows(rows) {
  const numbers = uniqueList(rows.flatMap((row) => row.trackingNumbers || []));
  if (!numbers.length) throw new Error("Tracking number is missing");
  const couriers = uniqueList(rows.map((row) => row.courier).filter(Boolean));
  const trackingInfo = numbers.length === 1 ? { number: numbers[0] } : { numbers };
  if (couriers.length === 1) trackingInfo.company = couriers[0];
  return trackingInfo;
}
__name(trackingInfoForSupplierRows, "trackingInfoForSupplierRows");
__name2(trackingInfoForSupplierRows, "trackingInfoForSupplierRows");
function supplierTrackingOptionParts(value) {
  return uniqueList(String(value || "").split(/\s+-\s+|\/|,|[\r\n]+/).map(normalizeSupplierOption).filter(Boolean));
}
__name(supplierTrackingOptionParts, "supplierTrackingOptionParts");
__name2(supplierTrackingOptionParts, "supplierTrackingOptionParts");
function fulfillmentTrackingLineItem(line) {
  const lineItem = line?.lineItem || {};
  const productTitle = safeMessageLine(line?.productTitle);
  const variantTitle = safeMessageLine(line?.variantTitle || lineItem.variantTitle || lineItem.variant_title);
  return {
    ...lineItem,
    sku: lineItem.sku || line?.sku || "",
    title: lineItem.title || productTitle,
    name: lineItem.name || [productTitle, variantTitle].filter(Boolean).join(" - "),
    variantTitle,
    variant_title: variantTitle,
    quantity: lineItem.quantity || line?.totalQuantity || 1,
    currentQuantity: lineItem.currentQuantity || line?.remainingQuantity || 1,
    current_quantity: lineItem.currentQuantity || line?.remainingQuantity || 1
  };
}
__name(fulfillmentTrackingLineItem, "fulfillmentTrackingLineItem");
__name2(fulfillmentTrackingLineItem, "fulfillmentTrackingLineItem");
function supplierTrackingLineTitleKeys(lineItem, product, fulfillmentLine) {
  return uniqueList([
    product?.title,
    product?.raw?.name,
    product?.raw?.title,
    fallbackShopifyLineItemTitle(lineItem),
    lineItem?.title,
    lineItem?.name,
    fulfillmentLine?.productTitle
  ].map(normalizeTitleKey).filter(Boolean));
}
__name(supplierTrackingLineTitleKeys, "supplierTrackingLineTitleKeys");
__name2(supplierTrackingLineTitleKeys, "supplierTrackingLineTitleKeys");
function supplierTrackingTitleMatchesRow(row, lineItem, product, fulfillmentLine) {
  const target = normalizeTitleKey(row.productName);
  if (!target) return false;
  return supplierTrackingLineTitleKeys(lineItem, product, fulfillmentLine).some((key) => {
    if (!key) return false;
    return key === target || key.includes(target) || target.includes(key);
  });
}
__name(supplierTrackingTitleMatchesRow, "supplierTrackingTitleMatchesRow");
__name2(supplierTrackingTitleMatchesRow, "supplierTrackingTitleMatchesRow");
function supplierTrackingOptionMatchesRow(row, lineItem) {
  const targets = supplierTrackingOptionParts(row.option).map(normalizeTitleKey).filter(Boolean);
  if (!targets.length) return true;
  const candidates = uniqueList([
    ...lineItemOptionParts(lineItem),
    lineItem?.variantTitle,
    lineItem?.variant_title
  ].map(normalizeSupplierOption).filter(Boolean)).map(normalizeTitleKey).filter(Boolean);
  if (!candidates.length) return true;
  return targets.every((target) => candidates.some((candidate) => {
    return candidate === target || candidate.includes(target) || target.includes(candidate);
  }));
}
__name(supplierTrackingOptionMatchesRow, "supplierTrackingOptionMatchesRow");
__name2(supplierTrackingOptionMatchesRow, "supplierTrackingOptionMatchesRow");
function supplierTrackingLineMatchesRows(lineItem, product, fulfillmentLine, rows) {
  return rows.filter((row) => {
    return supplierTrackingTitleMatchesRow(row, lineItem, product, fulfillmentLine) && supplierTrackingOptionMatchesRow(row, lineItem);
  });
}
__name(supplierTrackingLineMatchesRows, "supplierTrackingLineMatchesRows");
__name2(supplierTrackingLineMatchesRows, "supplierTrackingLineMatchesRows");
function fulfillmentOrderCanBeFulfilled(fulfillmentOrder) {
  const status = safeMessageLine(fulfillmentOrder?.status).toUpperCase();
  if (!status) return true;
  return !["CANCELLED", "CLOSED", "INCOMPLETE", "ON_HOLD"].includes(status);
}
__name(fulfillmentOrderCanBeFulfilled, "fulfillmentOrderCanBeFulfilled");
__name2(fulfillmentOrderCanBeFulfilled, "fulfillmentOrderCanBeFulfilled");
function buildSupplierTrackingFulfillmentInput(order, rows, products) {
  const lineCandidates = [];
  const selected = [];
  const selectedIds = /* @__PURE__ */ new Set();
  for (const fulfillmentOrder of order?.fulfillmentOrders?.nodes || []) {
    if (!fulfillmentOrderCanBeFulfilled(fulfillmentOrder)) continue;
    for (const fulfillmentLine of fulfillmentOrder?.lineItems?.nodes || []) {
      const remainingQuantity = Number(fulfillmentLine?.remainingQuantity || 0);
      if (!remainingQuantity || fulfillmentLine?.requiresShipping === false) continue;
      const lineItem = fulfillmentTrackingLineItem(fulfillmentLine);
      const product = resolveEsntlsProductForShopifyLineItem(lineItem, products);
      if (fastParkaSourceId(lineItem) || isSupplierWhatsappExcludedItem(lineItem, product)) continue;
      const matchingRows = supplierTrackingLineMatchesRows(lineItem, product, fulfillmentLine, rows);
      const candidate = {
        fulfillmentOrderId: fulfillmentOrder.id,
        lineItemId: fulfillmentLine.id,
        quantity: Math.max(1, remainingQuantity),
        matchingRows
      };
      lineCandidates.push(candidate);
      if (matchingRows.length && !selectedIds.has(candidate.lineItemId)) {
        selectedIds.add(candidate.lineItemId);
        selected.push(candidate);
      }
    }
  }
  if (!selected.length && lineCandidates.length === 1 && rows.length === 1) {
    selected.push(lineCandidates[0]);
    selectedIds.add(lineCandidates[0].lineItemId);
  }
  const byFulfillmentOrder = /* @__PURE__ */ new Map();
  for (const item of selected) {
    if (!byFulfillmentOrder.has(item.fulfillmentOrderId)) byFulfillmentOrder.set(item.fulfillmentOrderId, []);
    byFulfillmentOrder.get(item.fulfillmentOrderId).push({
      id: item.lineItemId,
      quantity: item.quantity
    });
  }
  return {
    lineItemsByFulfillmentOrder: [...byFulfillmentOrder.entries()].map(([fulfillmentOrderId, fulfillmentOrderLineItems]) => ({
      fulfillmentOrderId,
      fulfillmentOrderLineItems
    })),
    matchedLineItems: selected.length,
    candidateLineItems: lineCandidates.length
  };
}
__name(buildSupplierTrackingFulfillmentInput, "buildSupplierTrackingFulfillmentInput");
__name2(buildSupplierTrackingFulfillmentInput, "buildSupplierTrackingFulfillmentInput");
async function acquireSupplierTrackingSyncLock(env, source = "manual") {
  if (!env.BUCKET) return { ok: true, runId: crypto.randomUUID(), release: /* @__PURE__ */ __name2(async () => {
  }, "release") };
  const now = Date.now();
  const existing = await env.BUCKET.get(SUPPLIER_TRACKING_LOCK_KEY);
  if (existing) {
    try {
      const lock = JSON.parse(await existing.text());
      if (lock.startedAt && now - Number(lock.startedAt) < 90 * 1e3) {
        return { ok: false, reason: "Tracking sync is already running", lock };
      }
    } catch {
    }
  }
  const runId = crypto.randomUUID();
  await env.BUCKET.put(SUPPLIER_TRACKING_LOCK_KEY, JSON.stringify({
    runId,
    source,
    startedAt: now,
    startedAtIso: new Date(now).toISOString()
  }, null, 2), { httpMetadata: { contentType: JSON_CONTENT_TYPE } });
  return {
    ok: true,
    runId,
    release: /* @__PURE__ */ __name2(async () => {
      try {
        const current = await env.BUCKET.get(SUPPLIER_TRACKING_LOCK_KEY);
        if (!current) return;
        const lock = JSON.parse(await current.text());
        if (lock.runId === runId) await env.BUCKET.delete(SUPPLIER_TRACKING_LOCK_KEY);
      } catch {
      }
    }, "release")
  };
}
__name(acquireSupplierTrackingSyncLock, "acquireSupplierTrackingSyncLock");
__name2(acquireSupplierTrackingSyncLock, "acquireSupplierTrackingSyncLock");
async function writeSupplierTrackingSyncLog(env, record) {
  if (!env.BUCKET) return;
  const stamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-");
  const key = `${SUPPLIER_TRACKING_SYNC_ROOT}${stamp}-${crypto.randomUUID()}.json`;
  try {
    await env.BUCKET.put(key, JSON.stringify(record, null, 2), {
      httpMetadata: { contentType: JSON_CONTENT_TYPE }
    });
  } catch (error) {
    console.error("supplier_tracking_log_failed", error);
  }
}
__name(writeSupplierTrackingSyncLog, "writeSupplierTrackingSyncLog");
__name2(writeSupplierTrackingSyncLog, "writeSupplierTrackingSyncLog");
async function runSupplierTrackingSync(env, requestBody = {}) {
  if (!supplierSheetConfigured(env)) {
    return {
      ok: false,
      status: "not_configured",
      reason: "Set GOOGLE_SUPPLIER_SHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, and GOOGLE_PRIVATE_KEY"
    };
  }
  const dryRun = requestBody.dryRun !== false;
  const source = safeMessageLine(requestBody.source || "admin");
  const scanLimit = clampInteger(requestBody.scanLimit || env.SUPPLIER_TRACKING_SCAN_LIMIT, 500, 10, 2e3);
  const orderLimit = clampInteger(requestBody.limit || env.SUPPLIER_TRACKING_SYNC_LIMIT, 10, 1, 50);
  const tab = googleSheetsA1SheetName(googleSheetsTabName(env));
  const range = `${tab}!A1:R${scanLimit + 1}`;
  const sheet = await getSupplierGoogleSheetValues(env, range, { valueRenderOption: "FORMATTED_VALUE" });
  const candidateRows = supplierTrackingRowsFromValues(sheet.values || []);
  const groups = groupSupplierTrackingRows(candidateRows).slice(0, orderLimit);
  const productsPayload = await readProductsPayload(env).catch(() => ({ list: [] }));
  const products = (productsPayload.list || []).map((raw) => {
    const normalized = normalizeStoredProduct(raw);
    return { ...normalized, raw };
  });
  const results = [];
  const sheetUpdates = [];
  for (const group of groups) {
    let rowStatus = "";
    try {
      const orderData = await shopifyGraphql(env, SUPPLIER_TRACKING_ORDER_QUERY, {
        query: shopifyOrderSearchQuery(group.orderName)
      });
      const order = orderData?.orders?.nodes?.[0];
      if (!order) throw new Error(`Shopify order ${group.orderName} was not found`);
      const trackingInfo = trackingInfoForSupplierRows(group.rows);
      const fulfillmentLines = buildSupplierTrackingFulfillmentInput(order, group.rows, products);
      if (!fulfillmentLines.lineItemsByFulfillmentOrder.length) {
        rowStatus = `Already fulfilled or no matching lines - ${supplierTrackingTimestamp()}`;
        results.push({
          orderName: group.orderName,
          status: "skipped",
          reason: "Already fulfilled or no matching fulfillment lines",
          rows: group.rows.map((row) => row.rowNumber),
          candidateLineItems: fulfillmentLines.candidateLineItems
        });
      } else if (dryRun) {
        rowStatus = `Dry run - ready to update ${supplierTrackingTimestamp()}`;
        results.push({
          orderName: group.orderName,
          status: "dry-run",
          rows: group.rows.map((row) => row.rowNumber),
          trackingNumbers: trackingInfo.numbers || [trackingInfo.number],
          courier: trackingInfo.company || "",
          matchedLineItems: fulfillmentLines.matchedLineItems
        });
      } else {
        const fulfillment = {
          trackingInfo,
          notifyCustomer: /^true$/i.test(String(env.SUPPLIER_TRACKING_NOTIFY_CUSTOMER || "").trim()),
          lineItemsByFulfillmentOrder: fulfillmentLines.lineItemsByFulfillmentOrder
        };
        const data = await shopifyGraphql(env, SUPPLIER_TRACKING_FULFILLMENT_MUTATION, { fulfillment });
        const userErrors = data?.fulfillmentCreate?.userErrors || [];
        if (userErrors.length) {
          throw new Error(userErrors.map((error) => error.message).join("; "));
        }
        rowStatus = `Yes - ${supplierTrackingTimestamp()}`;
        results.push({
          orderName: group.orderName,
          status: "fulfilled",
          rows: group.rows.map((row) => row.rowNumber),
          trackingNumbers: trackingInfo.numbers || [trackingInfo.number],
          courier: trackingInfo.company || "",
          fulfillmentId: data?.fulfillmentCreate?.fulfillment?.id || "",
          matchedLineItems: fulfillmentLines.matchedLineItems
        });
      }
    } catch (error) {
      rowStatus = `Failed: ${safeMessageLine(error.message).slice(0, 180)}`;
      results.push({
        orderName: group.orderName,
        status: "failed",
        rows: group.rows.map((row) => row.rowNumber),
        error: error.message
      });
    }
    if (!dryRun && rowStatus) {
      for (const row of group.rows) {
        sheetUpdates.push(supplierTrackingStatusUpdate(env, row.rowNumber, rowStatus));
      }
    }
  }
  const sheetUpdate = !dryRun ? await batchUpdateSupplierGoogleSheetValues(env, sheetUpdates) : { status: "dry-run", rowCount: 0 };
  const summary = {
    ok: true,
    status: dryRun ? "dry-run" : "complete",
    dryRun,
    source,
    scannedRows: Math.max(0, (sheet.values || []).length - 1),
    candidateRows: candidateRows.length,
    candidateOrders: groupSupplierTrackingRows(candidateRows).length,
    processedOrders: groups.length,
    fulfilledOrders: results.filter((result) => result.status === "fulfilled").length,
    failedOrders: results.filter((result) => result.status === "failed").length,
    skippedOrders: results.filter((result) => result.status === "skipped").length,
    sheetUpdate,
    results
  };
  await writeSupplierTrackingSyncLog(env, {
    ...summary,
    results: results.map((result) => ({
      orderName: result.orderName,
      status: result.status,
      rows: result.rows,
      error: result.error || "",
      reason: result.reason || ""
    })),
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  });
  return summary;
}
__name(runSupplierTrackingSync, "runSupplierTrackingSync");
__name2(runSupplierTrackingSync, "runSupplierTrackingSync");
async function syncSupplierTrackingFromSheet(env, requestBody = {}) {
  const dryRun = requestBody.dryRun !== false;
  let lock = null;
  if (!dryRun) {
    lock = await acquireSupplierTrackingSyncLock(env, requestBody.source || "admin");
    if (!lock.ok) {
      return { ok: true, status: "skipped", reason: lock.reason || "Tracking sync is already running" };
    }
  }
  try {
    return await runSupplierTrackingSync(env, requestBody);
  } finally {
    if (lock?.release) await lock.release();
  }
}
__name(syncSupplierTrackingFromSheet, "syncSupplierTrackingFromSheet");
__name2(syncSupplierTrackingFromSheet, "syncSupplierTrackingFromSheet");
async function checkShopifyWebhookStatus(env, expectedUri) {
  const data = await shopifyGraphql(env, SHOPIFY_WEBHOOK_STATUS_QUERY, { topics: ["ORDERS_CREATE", "PRODUCTS_UPDATE"] });
  const webhooks = data?.webhookSubscriptions?.nodes || [];
  const expected = safeMessageLine(expectedUri);
  const expectedProductUri = expected.replace(/\/shopify-order-webhook$/, "/shopify-product-webhook");
  return {
    ok: true,
    shop: data?.shop || null,
    expectedUri: expected,
    expectedProductUri,
    installed: expected ? webhooks.some((webhook) => webhook.topic === "ORDERS_CREATE" && safeMessageLine(webhook.uri) === expected) : webhooks.length > 0,
    productUpdateInstalled: expectedProductUri ? webhooks.some((webhook) => webhook.topic === "PRODUCTS_UPDATE" && safeMessageLine(webhook.uri) === expectedProductUri) : false,
    webhookCount: webhooks.length,
    webhooks
  };
}
__name(checkShopifyWebhookStatus, "checkShopifyWebhookStatus");
__name2(checkShopifyWebhookStatus, "checkShopifyWebhookStatus");
async function ensureShopifyProductUpdateWebhook(env, uri) {
  const expectedUri = safeMessageLine(uri);
  if (!expectedUri || !/^https:\/\//i.test(expectedUri)) throw new Error("A secure Shopify product webhook URL is required");
  const current = await shopifyGraphql(env, SHOPIFY_WEBHOOK_STATUS_QUERY, { topics: ["PRODUCTS_UPDATE"] });
  const existing = (current?.webhookSubscriptions?.nodes || []).find((webhook) => webhook.topic === "PRODUCTS_UPDATE" && safeMessageLine(webhook.uri) === expectedUri);
  if (existing) return { ok: true, status: "already-installed", webhook: existing };
  const data = await shopifyGraphql(env, SHOPIFY_PRODUCT_WEBHOOK_CREATE_MUTATION, { uri: expectedUri });
  const result = data?.webhookSubscriptionCreate || {};
  const errors = result.userErrors || [];
  if (errors.length) throw new Error(errors.map((error) => error.message).filter(Boolean).join("; ") || "Shopify rejected the product webhook");
  if (!result.webhookSubscription) throw new Error("Shopify did not return the new product webhook");
  return { ok: true, status: "installed", webhook: result.webhookSubscription };
}
__name(ensureShopifyProductUpdateWebhook, "ensureShopifyProductUpdateWebhook");
__name2(ensureShopifyProductUpdateWebhook, "ensureShopifyProductUpdateWebhook");
function secureStringEqual(a, b) {
  return constantTimeEqualBytes(
    new TextEncoder().encode(String(a || "")),
    new TextEncoder().encode(String(b || ""))
  );
}
__name(secureStringEqual, "secureStringEqual");
__name2(secureStringEqual, "secureStringEqual");
function supplierPortalToken(env) {
  return safeMessageLine(env.SUPPLIER_PORTAL_TOKEN);
}
__name(supplierPortalToken, "supplierPortalToken");
__name2(supplierPortalToken, "supplierPortalToken");
function supplierPortalAuthorized(req, url, env) {
  return { ok: true };
}
__name(supplierPortalAuthorized, "supplierPortalAuthorized");
__name2(supplierPortalAuthorized, "supplierPortalAuthorized");
var SUPPLIER_FINANCE_PORTAL_STYLE = String.raw`<style>
  .owner-finance-panel{margin:0 0 20px;background:#11110f;color:#fff;border-radius:22px;padding:18px;box-shadow:0 16px 45px rgba(0,0,0,.18)}
  .owner-finance-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}.owner-finance-head h2{margin:0;font-size:20px}.owner-finance-panel .secondary{color:#fff;border-color:#555}
  .finance-login{display:grid;grid-template-columns:1fr auto;gap:10px}.finance-login input{background:#fff;color:#111}.finance-error{color:#ffaaa3;font-size:12px;margin-top:8px}
  .finance-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.finance-stat{background:#20201d;border:1px solid #34342f;border-radius:16px;padding:13px}.finance-label{color:#aaa89f;font-size:11px;font-weight:800;text-transform:uppercase}.finance-value{font-size:23px;font-weight:900;margin-top:5px}.finance-share{color:#62d868}
  .finance-actions{display:grid;grid-template-columns:1fr auto auto;gap:9px;align-items:end;margin-top:14px}.finance-actions label{font-size:12px;color:#c5c2b8}.finance-actions input{margin-top:5px}.finance-note{font-size:12px;color:#c5c2b8;line-height:1.45;margin:12px 0}
  .finance-costs{display:grid;gap:8px;margin-top:14px}.finance-cost-row{display:grid;grid-template-columns:1fr 120px auto;gap:8px;align-items:center;background:#20201d;border-radius:14px;padding:10px}.finance-product{font-weight:800}.finance-option{font-size:11px;color:#aaa89f;margin-top:3px}.finance-history{margin-top:14px;font-size:12px;color:#c5c2b8}.finance-history-row{border-top:1px solid #34342f;padding:9px 0}
  .finance-orders{display:grid;gap:9px;margin:12px 0 18px}.finance-order{background:#20201d;border:1px solid #34342f;border-radius:16px;padding:12px}.finance-order-head{display:flex;justify-content:space-between;gap:10px;align-items:baseline}.finance-order-name{font-size:16px;font-weight:900}.finance-order-date{font-size:11px;color:#aaa89f}.finance-order-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-top:10px}.finance-order-cell{background:#171715;border-radius:10px;padding:8px}.finance-order-cell span{display:block;color:#aaa89f;font-size:9px;font-weight:800;text-transform:uppercase}.finance-order-cell strong{display:block;font-size:14px;margin-top:3px}.finance-order-warning{color:#ffca79;font-size:11px;margin-top:8px}
  @media(max-width:740px){.finance-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.finance-login,.finance-actions,.finance-cost-row{grid-template-columns:1fr}.finance-cost-row button,.finance-actions button{width:100%}.finance-order-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.finance-order-cell:last-child{grid-column:1/-1}}
</style>`;
var _a;
var SUPPLIER_FINANCE_PORTAL_SCRIPT = String.raw(_a || (_a = __template([`<script>
(function(){
  var SESSION_KEY='esntls_owner_finance_session';
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]})}
  function money(v){return '\xA3'+Number(v||0).toFixed(2)}
  function session(){return sessionStorage.getItem(SESSION_KEY)||''}
  async function request(path,options){
    var o=options||{};var h=Object.assign({'Content-Type':'application/json','X-Admin-Session':session()},o.headers||{});
    var r=await fetch('/supplier-finance-api/'+path,Object.assign({},o,{headers:h,cache:'no-store'}));
    var d=await r.json().catch(function(){return{}});if(!r.ok||d.error)throw new Error(d.error||'Request failed');return d;
  }
  function shell(){return document.getElementById('ownerFinancePanel')}
  function loginHtml(message){return '<div class="owner-finance-head"><h2>Owner Finance</h2><button class="secondary" data-finance-close>Close</button></div><p class="finance-note">Private \u2014 supplier costs and profit split require your admin password.</p><form class="finance-login" id="financeLogin"><input id="financePassword" type="password" autocomplete="current-password" placeholder="Admin password" required><button>Unlock</button></form><div class="finance-error">'+esc(message||'')+'</div>'}
  function render(f){
    var warning=[];if(f.missingCostItems)warning.push(f.missingCostItems+' item(s) need a supplier cost');if(f.missingSalesOrders)warning.push(f.missingSalesOrders+' older order(s) need Sync Orders for sales totals');
    var costs=(f.costCatalog||[]).map(function(x){return '<div class="finance-cost-row"><div><div class="finance-product">'+esc(x.productName)+'</div><div class="finance-option">'+esc(x.option||'All options')+'</div></div><input type="number" min="0" step="0.01" data-cost-input="'+esc(x.costKey)+'" value="'+(x.unitCost==null?'':esc(Number(x.unitCost).toFixed(2)))+'" placeholder="Unit cost \xA3"><button data-cost-save="'+esc(x.costKey)+'">Save</button></div>'}).join('');
    var orderBreakdown=(f.orderBreakdown||[]).map(function(o){return '<div class="finance-order"><div class="finance-order-head"><div class="finance-order-name">'+esc(o.orderName||'Order')+'</div><div class="finance-order-date">'+esc(o.orderDate?new Date(o.orderDate).toLocaleString('en-GB'):'')+'</div></div><div class="finance-order-grid"><div class="finance-order-cell"><span>Sale</span><strong>'+money(o.salesTotal)+'</strong></div><div class="finance-order-cell"><span>Supplier</span><strong>'+money(o.supplierCost)+'</strong></div><div class="finance-order-cell"><span>Profit</span><strong>'+money(o.estimatedProfit)+'</strong></div><div class="finance-order-cell"><span>Your 50%</span><strong>'+money(o.yourShare)+'</strong></div><div class="finance-order-cell"><span>Brother 50%</span><strong>'+money(o.brotherShare)+'</strong></div></div>'+(o.missingCostItems?'<div class="finance-order-warning">'+esc(o.missingCostItems)+' item(s) still need a supplier cost, so this profit is provisional.</div>':'')+'</div>'}).join('');
    var history=(f.settlements||[]).slice(0,5).map(function(s){return '<div class="finance-history-row">'+esc(new Date(s.paidAt).toLocaleString('en-GB'))+' \xB7 Supplier '+money(s.supplierPaid)+' \xB7 Profit '+money(s.estimatedProfit)+'</div>'}).join('');
    shell().innerHTML='<div class="owner-finance-head"><div><h2>Owner Finance</h2><div class="finance-option">50/50 profit split</div></div><button class="secondary" data-finance-close>Close</button></div><div class="finance-note"><strong>Counting starts after '+esc(f.cutoffOrderName||'#1233')+'.</strong> Brogan Coyle\u2019s cutoff order and every earlier order are excluded.</div><div class="finance-grid"><div class="finance-stat"><div class="finance-label">Sales this period</div><div class="finance-value">'+money(f.salesTotal)+'</div></div><div class="finance-stat"><div class="finance-label">Supplier owed</div><div class="finance-value">'+money(f.supplierOwed)+'</div></div><div class="finance-stat"><div class="finance-label">Estimated profit</div><div class="finance-value">'+money(f.estimatedProfit)+'</div></div><div class="finance-stat"><div class="finance-label">Your 50%</div><div class="finance-value finance-share">'+money(f.yourShare)+'</div></div><div class="finance-stat"><div class="finance-label">Brother 50%</div><div class="finance-value finance-share">'+money(f.brotherShare)+'</div></div><div class="finance-stat"><div class="finance-label">Unpaid orders</div><div class="finance-value">'+esc(f.outstandingOrderCount)+'</div></div></div><div class="finance-note">'+esc(warning.join(' \xB7 ')||'All item costs are ready. Profit is sales minus supplier and other costs, before payment fees and tax.')+'</div><div class="finance-actions"><label>Other costs this period<input id="financeOtherCosts" type="number" min="0" step="0.01" value="'+esc(Number(f.otherCosts||0).toFixed(2))+'"></label><button data-finance-other>Save costs</button><button data-finance-settle>Mark supplier paid & reset</button></div><h3>Profit by order</h3><div class="finance-orders">'+(orderBreakdown||'<div class="finance-note">No orders after the cutoff yet.</div>')+'</div><h3>Supplier cost per item</h3><div class="finance-costs">'+(costs||'<div class="finance-note">No products found yet.</div>')+'</div><div class="finance-history"><strong>Recent payments</strong>'+(history||'<div class="finance-history-row">No payments recorded yet.</div>')+'</div>'+(f.settlements&&f.settlements.length?'<button class="secondary" data-finance-undo style="margin-top:10px">Undo last reset</button>':'');
  }
  async function load(){try{var d=await request('summary');render(d.finance)}catch(e){if(/unauthorized/i.test(e.message)){sessionStorage.removeItem(SESSION_KEY);shell().innerHTML=loginHtml('Session expired. Sign in again.')}else{shell().innerHTML=loginHtml(e.message)}}}
  document.addEventListener('DOMContentLoaded',function(){
    var top=document.querySelector('.top-inner');if(!top)return;
    var button=document.createElement('button');button.type='button';button.className='secondary';button.textContent='Owner Finance';button.id='ownerFinanceBtn';top.insertBefore(button,document.getElementById('logoutBtn'));
    var panel=document.createElement('section');panel.id='ownerFinancePanel';panel.className='owner-finance-panel hidden';var filters=document.querySelector('.filters');filters.parentNode.insertBefore(panel,filters);
    button.addEventListener('click',function(){panel.classList.remove('hidden');if(session())load();else panel.innerHTML=loginHtml('')});
    panel.addEventListener('click',async function(e){
      if(e.target.closest('[data-finance-close]')){panel.classList.add('hidden');return}
      var save=e.target.closest('[data-cost-save]');if(save){var key=save.getAttribute('data-cost-save');var input=panel.querySelector('[data-cost-input="'+CSS.escape(key)+'"]');try{render((await request('update',{method:'POST',body:JSON.stringify({action:'set-cost',costKey:key,unitCost:input.value})})).finance)}catch(err){alert(err.message)}return}
      if(e.target.closest('[data-finance-other]')){try{render((await request('update',{method:'POST',body:JSON.stringify({action:'set-other-costs',otherCosts:document.getElementById('financeOtherCosts').value})})).finance)}catch(err){alert(err.message)}return}
      if(e.target.closest('[data-finance-settle]')){if(!confirm('Confirm the supplier has been paid? This records the payment and resets the outstanding count.'))return;try{render((await request('update',{method:'POST',body:JSON.stringify({action:'settle'})})).finance)}catch(err){alert(err.message)}return}
      if(e.target.closest('[data-finance-undo]')){if(!confirm('Undo the most recent supplier payment reset?'))return;try{render((await request('update',{method:'POST',body:JSON.stringify({action:'undo-last-settlement'})})).finance)}catch(err){alert(err.message)}}
    });
    panel.addEventListener('submit',async function(e){if(e.target.id!=='financeLogin')return;e.preventDefault();var p=document.getElementById('financePassword');try{var r=await fetch('/admin-login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:p.value})});var d=await r.json();p.value='';if(!r.ok||!d.token)throw new Error(d.error||'Login failed');sessionStorage.setItem(SESSION_KEY,d.token);await load()}catch(err){panel.innerHTML=loginHtml(err.message)}});
  });
})();
<\/script>`])));
function supplierPortalHtmlResponse() {
  const publicPortalBootstrap = `<style>#login,#logoutBtn{display:none!important}</style><script>localStorage.setItem("esntls_supplier_portal_token","public");<\/script>`;
  const html = SUPPLIER_PORTAL_HTML.replace("</head>", publicPortalBootstrap + "</head>");
  return new Response(html, {
    headers: {
      ...cors,
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}
__name(supplierPortalHtmlResponse, "supplierPortalHtmlResponse");
__name2(supplierPortalHtmlResponse, "supplierPortalHtmlResponse");
var _b;
function ownerFinanceHtmlResponse() {
  const html = String.raw(_b || (_b = __template([`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>ESNTLS Owner Finance</title><meta name="description" content="Supplier payments and your 50/50 profit balances">
<style>
:root{color-scheme:light;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#17251e;background:#f3f5f1}*{box-sizing:border-box}body{margin:0}button,input{font:inherit}button{cursor:pointer;min-height:46px;padding:11px 16px;border:0;border-radius:12px;background:#167348;color:white;font-weight:700}button:disabled{opacity:.55;cursor:wait}button.secondary{background:#eef3ed;color:#285b3e;border:1px solid #ccd9cd}input{width:100%;min-height:48px;padding:12px;border:1px solid #becabe;border-radius:10px;background:white;color:#17251e;font-size:16px}input:focus,button:focus-visible,summary:focus-visible{outline:3px solid #8edbb0;outline-offset:3px}.page{max-width:1020px;margin:auto;padding:28px 16px 64px}.header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:24px}.brand{font-size:19px;font-weight:900;letter-spacing:-.6px}.brand span{color:#167348}h1{font-size:30px;letter-spacing:-1px;margin:0 0 8px}h2{font-size:20px;margin:0 0 8px}h3{font-size:17px;margin:0}.muted{color:#627167;font-size:14px;line-height:1.5}.intro{margin-bottom:22px}.balances{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.card,.section{background:white;border:1px solid #d9e2d7;border-radius:18px;padding:20px}.card{border-top:4px solid #167348}.amount{font-size:32px;font-weight:850;letter-spacing:-1px;margin:12px 0}.ledger{display:flex;justify-content:space-between;gap:12px;color:#627167;font-size:13px;margin:7px 0}.ledger strong{color:#263e2e}.stats{display:flex;flex-wrap:wrap;gap:10px 24px;margin:20px 0;color:#627167;font-size:14px}.stats strong{color:#17251e}.section{margin-top:16px}.payment-fields{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:16px 0}.paid-so-far{display:flex;justify-content:space-between;gap:8px;margin:4px 0 8px;font-size:13px;font-weight:400;color:#627167}.paid-so-far strong{color:#17251e}.take-off{display:flex;align-items:center;gap:8px;margin:-4px 0 14px;font-weight:400;color:#627167}.take-off input{width:20px;min-height:20px;height:20px;margin:0;accent-color:#b3261e}label{display:block;font-size:14px;font-weight:700}label input{margin-top:8px}.actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.notice{padding:14px 16px;background:#fff4dc;border:1px solid #edd49b;color:#765615;border-radius:12px;font-size:14px;margin:16px 0;line-height:1.5}.status{min-height:20px;margin-top:12px;font-size:14px;color:#167348}.status.error{color:#aa2929}details>summary{cursor:pointer;font-size:17px;font-weight:750;padding:2px 0;min-height:36px}.detail-body{margin-top:16px}.cost-row{display:grid;grid-template-columns:1fr 120px auto;gap:12px;align-items:center;padding:14px 0;border-top:1px solid #e5ebe3}.cost-name{font-size:14px;font-weight:700}.cost-row .muted{font-size:12px}.missing{color:#906212}.search{margin:14px 0}.order{border-top:1px solid #e5ebe3;padding:14px 0}.order-head{display:flex;justify-content:space-between;gap:12px}.order-grid{display:flex;flex-wrap:wrap;gap:10px 22px;margin-top:8px;font-size:13px;color:#627167}.order-grid strong{color:#17251e}.history-row{border-top:1px solid #e5ebe3;padding:12px 0;font-size:14px}.history-row .muted{font-size:12px}.other-costs{display:grid;grid-template-columns:1fr auto;gap:12px;align-items:end;max-width:420px}.loading{padding:30px;text-align:center}.note{margin:12px 0 0}.credit{color:#906212}.payment-preview{font-size:13px;color:#167348;margin-top:7px}.section p{margin:8px 0}
@media(max-width:680px){.page{padding:22px 12px 44px}.balances,.payment-fields{grid-template-columns:1fr}.card,.section{padding:18px}.card .amount{margin:9px 0;font-size:30px}.ledger{font-size:14px}.cost-row{grid-template-columns:1fr 110px}.cost-row button{grid-column:1/-1}.other-costs{grid-template-columns:1fr}.actions button{width:100%}.order-head{flex-wrap:wrap}.header button{padding:10px 14px}.stats{gap:8px 16px}}
</style></head><body><main class="page"><header class="header"><div class="brand">ESNTLS <span>CLUB</span></div><button id="refreshBtn" class="secondary" type="button">Refresh</button></header>
<section class="intro"><h1>Owner finance</h1><div class="muted">What is still owed, after payments.</div></section>
<div id="pageStatus" class="status" role="status" aria-live="polite"></div><div id="ownerFinancePanel"><div class="loading">Loading balances\u2026</div></div></main>
<script>
(function(){
  var finance=null,busy=false,pendingPayment=null,lastAddedAt=0;
  var panel=document.getElementById('ownerFinancePanel');
  function newPaymentId(){try{if(window.crypto&&crypto.randomUUID)return crypto.randomUUID()}catch(e){}return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)}
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]})}
  function money(v){return new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(Number(v||0))}
  function amount(v){return Number(v||0).toFixed(2)}
  function message(text,error){var el=document.getElementById('pageStatus');el.textContent=text||'';el.className='status'+(error?' error':'')}
  async function request(path,body){var controller=new AbortController();var timer=setTimeout(function(){controller.abort()},60000);var options={cache:'no-store',signal:controller.signal};if(body){options.method='POST';options.headers={'Content-Type':'application/json'};options.body=JSON.stringify(body)}try{var response=await fetch('/supplier-finance-api/'+path,options);var data=await response.json().catch(function(){return{}});if(!response.ok||data.error||!data.finance)throw new Error(data.error||'Could not load finance. Please try again.');return data.finance}catch(e){if(e.name==='AbortError')throw new Error(body?'The request timed out. Refresh balances to check whether your change saved before trying again.':'Loading took too long. Tap Refresh to try again.');throw e}finally{clearTimeout(timer)}}
  function card(title,total,paid,remaining){return '<article class="card"><h3>'+title+'</h3><div class="amount">'+money(Math.max(0,remaining))+'</div><div class="muted">Remaining to pay</div><div class="ledger"><span>Total earned / cost</span><strong>'+money(total)+'</strong></div><div class="ledger"><span>Already paid</span><strong>'+money(paid)+'</strong></div>'+(remaining<0?'<div class="muted credit">Paid above balance: '+money(-remaining)+'</div>':'')+'</article>'}
  function field(id,label,paid){return '<label>'+label+'<div class="paid-so-far"><span>Paid so far</span><strong>'+money(paid)+'</strong></div><input id="'+id+'" type="number" min="-1000000000" max="1000000000" step="0.01" inputmode="decimal" placeholder="0.00" autocomplete="off" value=""><div class="payment-preview" data-preview="'+id+'"></div></label>'}
  function render(f){
    finance=f;
    var orders=(f.orderBreakdown||[]).map(function(o){return '<div class="order"><div class="order-head"><strong>'+esc(o.orderName||'Order')+'</strong><span class="muted">'+esc(o.orderDate?new Date(o.orderDate).toLocaleDateString('en-GB'):'')+'</span></div><div class="order-grid"><span>Sales <strong>'+money(o.salesTotal)+'</strong></span><span>Supplier <strong>'+money(o.supplierCost)+'</strong></span><span>Profit <strong>'+money(o.estimatedProfit)+'</strong></span><span>Each 50% <strong>'+money(o.yourShare)+'</strong></span></div>'+(o.missingCostItems?'<p class="muted missing">Missing supplier costs \u2014 profit is provisional.</p>':'')+'</div>'}).join('');
    var costs=(f.costCatalog||[]).map(function(x){return '<div class="cost-row" data-product="'+esc(String(x.productName).toLowerCase())+'"><div><div class="cost-name">'+esc(x.productName)+'</div><div class="muted '+(x.unitCost==null?'missing':'')+'">'+(x.unitCost==null?'Cost needed':'All sizes / options')+'</div></div><label><span class="muted">Unit cost \xA3</span><input aria-label="'+esc(x.productName)+' supplier cost" type="number" min="0" step="0.01" inputmode="decimal" data-cost-input="'+esc(x.costKey)+'" value="'+(x.unitCost==null?'':amount(x.unitCost))+'"></label><button type="button" data-cost-save="'+esc(x.costKey)+'">Save cost</button></div>'}).join('');
    var history=(f.paymentHistory||[]).slice().reverse().map(function(h){if(h.added){var parts=[];if(h.added.supplierPaid)parts.push('Supplier '+signed(h.added.supplierPaid));if(h.added.ownerPaid)parts.push('Qasim '+signed(h.added.ownerPaid));if(h.added.brotherPaid)parts.push('Nadeem '+signed(h.added.brotherPaid));return '<div class="history-row"><strong>Payment added: '+esc(parts.join(' \xB7 '))+'</strong><div class="muted">'+esc(new Date(h.paidAt).toLocaleString('en-GB'))+'</div><div>New totals: supplier '+money(h.supplierPaid)+' \xB7 Qasim '+money(h.ownerPaid)+' \xB7 Nadeem '+money(h.brotherPaid)+'</div></div>'}return '<div class="history-row"><strong>Paid totals updated</strong><div class="muted">'+esc(new Date(h.paidAt).toLocaleString('en-GB'))+'</div><div>Supplier '+money(h.supplierPaid)+' \xB7 Qasim '+money(h.ownerPaid)+' \xB7 Nadeem '+money(h.brotherPaid)+'</div></div>'}).join('');
    var resets=(f.settlements||[]).map(function(h){return '<div class="history-row"><strong>Previous period closed</strong><div class="muted">'+esc(new Date(h.paidAt).toLocaleString('en-GB'))+'</div><div>Supplier '+money(h.supplierPaid)+' \xB7 Profit '+money(h.estimatedProfit)+'</div></div>'}).join('');
    panel.innerHTML=(f.missingCostItems||f.missingSalesOrders?'<div class="notice"><strong>Unspecified supplier costs count as £0.</strong> '+(f.missingCostItems?esc(f.missingCostItems)+' ordered item(s) need supplier costs. ':'')+(f.missingSalesOrders?esc(f.missingSalesOrders)+' order(s) need a sales total.':'')+' Check flagged sales totals before treating the payout as final.</div>':'')+'<div class="balances">'+card('Supplier',f.supplierOwed,f.supplierPaid,f.supplierRemaining)+card('Qasim\u2019s 50%',f.yourShare,f.yourSharePaid,f.yourShareRemaining)+card('Nadeem\u2019s 50%',f.brotherShare,f.brotherSharePaid,f.brotherShareRemaining)+'</div><div class="stats"><span>Sales <strong>'+money(f.salesTotal)+'</strong></span><span>Profit <strong>'+money(f.estimatedProfit)+'</strong></span><span>Orders <strong>'+esc(f.outstandingOrderCount)+'</strong></span></div>'+(f.missingCostItems||f.missingSalesOrders?'<div class="notice"><strong>Unspecified supplier costs count as £0.</strong> '+(f.missingCostItems?esc(f.missingCostItems)+' ordered item(s) need supplier costs. ':'')+(f.missingSalesOrders?esc(f.missingSalesOrders)+' order(s) need a sales total.':'')+' Check flagged sales totals before treating the payout as final.</div>':'')+'<section class="section"><h2>Add a payment</h2><p class="muted">Enter only the <strong>new payment</strong>, e.g. 500. It is added to the total paid so far. Made a mistake? Tick <strong>Take off</strong> to subtract instead.</p><form id="paymentForm"><div class="payment-fields">'+field('supplierPaid','Add supplier payment (\xA3)',f.supplierPaid)+field('ownerPaid','Add Qasim\u2019s share payment (\xA3)',f.yourSharePaid)+field('brotherPaid','Add Nadeem\u2019s share payment (\xA3)',f.brotherSharePaid)+'</div><label class="take-off"><input id="paymentTakeOff" type="checkbox"> Take off instead (fix a mistake)</label><div class="actions"><button type="submit">Add payment</button><span class="muted">Only records payments \u2014 does not transfer money.</span></div><div id="paymentStatus" class="status" role="status"></div></form></section><details class="section"><summary>Supplier costs'+(f.missingCostItems?' \u2014 missing costs need attention':'')+'</summary><div class="detail-body"><input class="search" id="costSearch" type="search" placeholder="Find a product\u2026" aria-label="Find a product"><div>'+(costs||'<p class="muted">No products yet.</p>')+'</div></div></details><details class="section"><summary>Profit by order ('+esc(f.outstandingOrderCount)+')</summary><div class="detail-body"><p class="muted">Order profit is sales minus supplier cost. Other business costs are deducted from the overall profit above.</p>'+(orders||'<p class="muted">No orders in this period.</p>')+'</div></details><details class="section"><summary>Other business costs</summary><div class="detail-body"><p class="muted">Enter the total fees, shipping and other costs for this period. These reduce profit before the 50/50 split.</p><form id="otherCostsForm" class="other-costs"><label>Total other costs (\xA3)<input id="otherCosts" type="number" min="0" step="0.01" inputmode="decimal" required value="'+amount(f.otherCosts)+'"></label><button type="submit">Save costs</button></form></div></details><details class="section"><summary>Payment history</summary><div class="detail-body">'+(history||'<p class="muted">Existing paid totals: supplier '+money(f.supplierPaid)+', Qasim '+money(f.yourSharePaid)+', Nadeem '+money(f.brotherSharePaid)+'. Future changes will appear here.</p>')+resets+'</div></details><p class="muted note">Counting starts after '+esc(f.cutoffOrderName||'#1233')+'. That order and earlier orders are excluded. Supplier payments reduce the balance owed, not the profit. Profit is an estimate; add all fees and taxes under other costs.</p>';
    preview();
  }
  function signed(v){v=Number(v||0);return (v<0?'\u2212':'+')+money(Math.abs(v))}
  function paymentSign(){var t=document.getElementById('paymentTakeOff');return t&&t.checked?-1:1}
  function paymentInputs(){if(!finance)return [];return [['supplierPaid',finance.supplierOwed,finance.supplierPaid],['ownerPaid',finance.yourShare,finance.yourSharePaid],['brotherPaid',finance.brotherShare,finance.brotherSharePaid]].map(function(p){return {id:p[0],owed:p[1],paid:p[2],input:document.getElementById(p[0])}}).filter(function(p){return p.input})}
  function preview(){paymentInputs().forEach(function(p){var label=panel.querySelector('[data-preview="'+p.id+'"]');var raw=String(p.input.value).trim();if(raw===''){label.textContent='';label.className='payment-preview';return}var n=Number(raw)*paymentSign();if(!Number.isFinite(n)||Math.abs(n*100-Math.round(n*100))>1e-6){label.textContent='Enter a valid amount';label.className='payment-preview missing';return}var total=Math.round((p.paid+n)*100)/100;if(total<0){label.textContent='Total paid can\u2019t go below \xA30';label.className='payment-preview missing';return}var left=Math.round((p.owed-total)*100)/100;label.className='payment-preview';label.textContent='New total '+money(total)+' \xB7 '+(left<0?'paid above balance '+money(-left):'remaining '+money(left))})}
  async function load(){if(busy)return;if(finance&&hasUnsavedPayments()&&!confirm('Discard the payment you have not added yet and refresh?'))return;busy=true;document.getElementById('refreshBtn').disabled=true;message('Loading\u2026');try{render(await request('summary'));message('')}catch(e){if(!finance)panel.innerHTML='<div class="notice">Balances could not be loaded. Use Refresh to try again.</div>';message(e.message,true)}finally{busy=false;document.getElementById('refreshBtn').disabled=false}}
  function hasUnsavedPayments(){return paymentInputs().some(function(p){var v=String(p.input.value).trim();return v!==''&&Number(v)!==0})}
  async function save(body,button,onSuccess){if(busy)return;busy=true;var open=Array.from(panel.querySelectorAll('details')).map(function(d){return d.open});var buttons=Array.from(document.querySelectorAll('button'));buttons.forEach(function(b){b.disabled=true});var old=button.textContent;button.textContent='Saving\u2026';message('');try{render(await request('update',body));if(onSuccess)onSuccess();panel.querySelectorAll('details').forEach(function(d,i){d.open=open[i]});message(body.action==='add-payments'?(Number(body.supplierPaid||0)<0||Number(body.ownerPaid||0)<0||Number(body.brotherPaid||0)<0?'Payment taken off. ':'Payment added. ')+'Totals and remaining balances are up to date.':'Saved. Remaining balances are up to date.')}catch(e){message(e.message,true)}finally{busy=false;buttons.forEach(function(b){b.disabled=false});button.textContent=old}}
  panel.addEventListener('submit',function(e){e.preventDefault();if(e.target.id==='paymentForm'){if(busy)return;var body={action:'add-payments'},bad=false,any=false;paymentInputs().forEach(function(p){var raw=String(p.input.value).trim();if(raw==='')return;var n=Number(raw)*paymentSign();if(!Number.isFinite(n)||Math.abs(n*100-Math.round(n*100))>1e-6||Math.round((p.paid+n)*100)<0){bad=true;return}if(n===0)return;body[p.id]=amount(n);any=true});if(bad){message('Check the amounts: up to two decimal places, and the total paid can\u2019t go below \xA30.',true);return}if(!any){if(Date.now()-lastAddedAt<3000)return;message('Enter an amount to add, e.g. 500.',true);return}var key=JSON.stringify(body);if(!pendingPayment||pendingPayment.key!==key)pendingPayment={key:key,id:newPaymentId()};body.paymentId=pendingPayment.id;save(body,e.target.querySelector('button'),function(){pendingPayment=null;lastAddedAt=Date.now()})}else if(e.target.id==='otherCostsForm'){if(!e.target.reportValidity())return;if(hasUnsavedPayments()){message('Add your payment first, or clear the payment boxes, before changing other costs.',true);return}save({action:'set-other-costs',otherCosts:document.getElementById('otherCosts').value},e.target.querySelector('button'))}});
  panel.addEventListener('click',function(e){var button=e.target.closest('[data-cost-save]');if(!button)return;if(hasUnsavedPayments()){message('Add your payment first, or clear the payment boxes, before changing product costs.',true);return}var key=button.getAttribute('data-cost-save');var input=Array.from(panel.querySelectorAll('[data-cost-input]')).find(function(x){return x.getAttribute('data-cost-input')===key});if(input.value===''||!input.reportValidity()){message('Enter a valid supplier cost.',true);return}save({action:'set-cost',costKey:key,unitCost:input.value},button)});
  panel.addEventListener('change',function(e){if(e.target.id==='paymentTakeOff'){var b=panel.querySelector('#paymentForm button');if(b)b.textContent=e.target.checked?'Take off payment':'Add payment';preview()}});
  panel.addEventListener('input',function(e){if(e.target.id==='costSearch'){var q=e.target.value.toLowerCase();panel.querySelectorAll('[data-product]').forEach(function(row){row.hidden=row.getAttribute('data-product').indexOf(q)===-1})}else preview()});
  window.addEventListener('beforeunload',function(e){if(hasUnsavedPayments()){e.preventDefault();e.returnValue=''}});
  document.getElementById('refreshBtn').addEventListener('click',load);load();
})();
<\/script></body></html>`])));
  return new Response(html, { headers: { ...cors, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
__name(ownerFinanceHtmlResponse, "ownerFinanceHtmlResponse");
__name2(ownerFinanceHtmlResponse, "ownerFinanceHtmlResponse");
function supplierPortalPublicItem(item) {
  const productName = safeMessageLine(item?.productName);
  const imageUrl = /gel runners.*metropolis grey|metropolis grey.*gel runners/i.test(productName) ? SUPPLIER_PORTAL_METROPOLIS_IMAGE_URL : safeMessageLine(item?.imageUrl);
  return {
    ...item,
    imageUrl,
    productPageUrl: ""
  };
}
__name(supplierPortalPublicItem, "supplierPortalPublicItem");
__name2(supplierPortalPublicItem, "supplierPortalPublicItem");
function supplierPortalPublicOrder(order) {
  const items = (Array.isArray(order?.items) ? order.items : []).map(supplierPortalPublicItem);
  if (!items.some((item) => item.fastDelivery)) return { ...order, items };
  return {
    ...order,
    shipping: {},
    addressLines: [],
    items: items.map((item) => item.fastDelivery ? item : { ...item, dispatchAddressLines: order.addressLines || [] })
  };
}
__name(supplierPortalPublicOrder, "supplierPortalPublicOrder");
__name2(supplierPortalPublicOrder, "supplierPortalPublicOrder");
function supplierFinanceMoney(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number * 100) / 100 : 0;
}
__name(supplierFinanceMoney, "supplierFinanceMoney");
__name2(supplierFinanceMoney, "supplierFinanceMoney");
function supplierFinanceCostKey(item) {
  return slugify(safeMessageLine(item?.sourceProductId || item?.productName || "item")) || "item";
}
__name(supplierFinanceCostKey, "supplierFinanceCostKey");
__name2(supplierFinanceCostKey, "supplierFinanceCostKey");
function supplierFinanceDefaultUnitCost(item) {
  const name = safeMessageLine(item?.productName).toLowerCase();
  if (!name) return 0;
  if (/\bb30\b|\bb22\b/.test(name)) return 53;
  if (/asics.*(metropolis|gel kayano)|gel kayano|metropolis grey/.test(name)) return 28;
  if (/maya.*puffer/.test(name)) return 65;
  if (/casablanca.*t-?shirt/.test(name)) return 17;
  if (/pm messenger bag/.test(name)) return 27;
  if (/macmillan.*black badge/.test(name)) return 70;
  if (/c goose gilet/.test(name)) return 40;
  if (/adizero evo sl/.test(name)) return 30;
  if (/wyndham parka/.test(name)) return 85;
  if (/burberry.*jacket/.test(name)) return 65;
  return 0;
}
__name(supplierFinanceDefaultUnitCost, "supplierFinanceDefaultUnitCost");
__name2(supplierFinanceDefaultUnitCost, "supplierFinanceDefaultUnitCost");
function supplierFinanceItemKey(order, item) {
  return `${safeMessageLine(order?.key || order?.orderName)}::${safeMessageLine(item?.itemKey || supplierFinanceCostKey(item))}`;
}
__name(supplierFinanceItemKey, "supplierFinanceItemKey");
__name2(supplierFinanceItemKey, "supplierFinanceItemKey");
var SUPPLIER_FINANCE_CUTOFF_ORDER_NAME = "#1233";
var SUPPLIER_FINANCE_CUTOFF_ORDER_DATE = "2026-09-22T19:05:17Z";
function supplierFinanceOrderAfterCutoff(order) {
  const orderTime = Date.parse(safeMessageLine(order?.orderDate || order?.createdAt || order?.created_at));
  const cutoffTime = Date.parse(SUPPLIER_FINANCE_CUTOFF_ORDER_DATE);
  if (Number.isFinite(orderTime) && Number.isFinite(cutoffTime)) return orderTime > cutoffTime;
  const orderNumber = Number((safeMessageLine(order?.orderName).match(/\d+/) || [])[0]);
  const cutoffNumber = Number((SUPPLIER_FINANCE_CUTOFF_ORDER_NAME.match(/\d+/) || [])[0]);
  return Number.isFinite(orderNumber) && Number.isFinite(cutoffNumber) && orderNumber > cutoffNumber;
}
__name(supplierFinanceOrderAfterCutoff, "supplierFinanceOrderAfterCutoff");
__name2(supplierFinanceOrderAfterCutoff, "supplierFinanceOrderAfterCutoff");
async function readSupplierFinanceState(env) {
  if (!env.BUCKET) throw new Error("BUCKET binding is not configured");
  const object = await env.BUCKET.get(SUPPLIER_FINANCE_STATE_KEY);
  if (!object) return { costs: {}, settledItemKeys: [], otherCosts: 0, supplierPaid: 0, ownerPaid: 0, brotherPaid: 0, paymentHistory: [], settlements: [] };
  try {
    const state = JSON.parse(await object.text());
    return {
      costs: state && typeof state.costs === "object" ? state.costs : {},
      settledItemKeys: Array.isArray(state?.settledItemKeys) ? state.settledItemKeys : [],
      otherCosts: supplierFinanceMoney(state?.otherCosts),
      supplierPaid: supplierFinanceMoney(state?.supplierPaid),
      ownerPaid: supplierFinanceMoney(state?.ownerPaid),
      brotherPaid: supplierFinanceMoney(state?.brotherPaid),
      paymentHistory: Array.isArray(state?.paymentHistory) ? state.paymentHistory : [],
      settlements: Array.isArray(state?.settlements) ? state.settlements : []
    };
  } catch {
    throw new Error("Could not read the saved finance data. No balances have been changed.");
  }
}
__name(readSupplierFinanceState, "readSupplierFinanceState");
__name2(readSupplierFinanceState, "readSupplierFinanceState");
async function writeSupplierFinanceState(env, state) {
  const payload = {
    costs: state.costs || {},
    settledItemKeys: uniqueList(state.settledItemKeys || []).slice(-1e4),
    otherCosts: supplierFinanceMoney(state.otherCosts),
    supplierPaid: supplierFinanceMoney(state.supplierPaid),
    ownerPaid: supplierFinanceMoney(state.ownerPaid),
    brotherPaid: supplierFinanceMoney(state.brotherPaid),
    paymentHistory: (state.paymentHistory || []).slice(-100),
    settlements: (state.settlements || []).slice(-50),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  await env.BUCKET.put(SUPPLIER_FINANCE_STATE_KEY, JSON.stringify(payload, null, 2), {
    httpMetadata: { contentType: JSON_CONTENT_TYPE }
  });
  return payload;
}
__name(writeSupplierFinanceState, "writeSupplierFinanceState");
__name2(writeSupplierFinanceState, "writeSupplierFinanceState");
function supplierFinanceSnapshot(orders, state) {
  const settled = new Set(state.settledItemKeys || []);
  const costCatalog = /* @__PURE__ */ new Map();
  const outstandingItems = [];
  const outstandingOrderKeys = /* @__PURE__ */ new Set();
  const periodOrders = (orders || []).filter((order) => supplierFinanceOrderAfterCutoff(order) && (!order.financialStatus || order.financialStatus === "PAID") && !order.cancelledAt);
  for (const order of periodOrders) {
    const orderKey = safeMessageLine(order.key || order.orderName);
    for (const item of order.items || []) {
      const costKey = supplierFinanceCostKey(item);
      const unitCostRaw = state.costs?.[costKey];
      const hasSavedCost = unitCostRaw !== void 0 && unitCostRaw !== null && unitCostRaw !== "";
      const unitCost = hasSavedCost ? supplierFinanceMoney(unitCostRaw) : supplierFinanceDefaultUnitCost(item);
      if (!costCatalog.has(costKey)) {
        costCatalog.set(costKey, {
          costKey,
          productName: safeMessageLine(item.productName || "Unknown item"),
          option: "All sizes / options",
          unitCost
        });
      }
      const itemKey = supplierFinanceItemKey(order, item);
      const quantity = Math.max(1, Number(item.quantity || 1));
      const payableKeys = item.fastDelivery ? Array.from({ length: quantity }, (_, index) => itemKey + "::unit-" + (index + 1)).filter((key) => !settled.has(key)) : settled.has(itemKey) ? [] : [itemKey];
      if (!payableKeys.length) continue;
      outstandingOrderKeys.add(orderKey);
      outstandingItems.push({
        itemKey,
        payableKeys,
        fastDelivery: Boolean(item.fastDelivery),
        netSales: item.fastDelivery ? supplierFinanceMoney((item.netSales || 0) * payableKeys.length / quantity) : 0,
        costKey,
        orderKey,
        orderName: safeMessageLine(order.orderName),
        productName: safeMessageLine(item.productName || "Unknown item"),
        option: safeMessageLine(item.option),
        quantity: item.fastDelivery ? payableKeys.length : quantity,
        unitCost
      });
    }
  }
  const outstandingOrders = periodOrders.filter((order) => outstandingOrderKeys.has(safeMessageLine(order.key || order.orderName)));
  const salesForOrder = /* @__PURE__ */ __name((order) => {
    const orderItems = outstandingItems.filter((item) => item.orderKey === safeMessageLine(order.key || order.orderName));
    const ordinarySales = orderItems.some((item) => !item.fastDelivery) ? supplierFinanceMoney(order.salesTotal) - (order.items || []).filter((item) => item.fastDelivery).reduce((total, item) => total + (item.netSales || 0), 0) : 0;
    return supplierFinanceMoney(ordinarySales + orderItems.reduce((total, item) => total + item.netSales, 0));
  }, "salesForOrder");
  const salesTotal = supplierFinanceMoney(outstandingOrders.reduce((sum, order) => sum + salesForOrder(order), 0));
  const supplierOwed = supplierFinanceMoney(outstandingItems.reduce((sum, item) => sum + (item.unitCost === null ? 0 : item.unitCost * item.quantity), 0));
  const otherCosts = supplierFinanceMoney(state.otherCosts);
  const incompleteOrderKeys = new Set(outstandingItems.filter(i => i.unitCost === null).map(i => i.orderKey));
  const costedOrders = outstandingOrders.filter(o => !incompleteOrderKeys.has(safeMessageLine(o.key || o.orderName)));
  const costedKeys = new Set(costedOrders.map(o => safeMessageLine(o.key || o.orderName)));
  const costedSalesTotal = supplierFinanceMoney(costedOrders.reduce((n,o) => n + salesForOrder(o),0));
  const costedSupplierCost = supplierFinanceMoney(outstandingItems.filter(i => costedKeys.has(i.orderKey)).reduce((n,i) => n + i.unitCost*i.quantity,0));
  const provisionalProfit = supplierFinanceMoney(salesTotal - supplierOwed - otherCosts);
  const estimatedProfit = supplierFinanceMoney(costedSalesTotal - costedSupplierCost - otherCosts);
  const supplierPaid = supplierFinanceMoney(state.supplierPaid);
  const ownerPaid = supplierFinanceMoney(state.ownerPaid);
  const brotherPaid = supplierFinanceMoney(state.brotherPaid);
  const yourShare = supplierFinanceMoney(estimatedProfit / 2);
  const brotherShare = supplierFinanceMoney(estimatedProfit - yourShare);
  const supplierRemaining = supplierFinanceMoney(supplierOwed - supplierPaid);
  const orderBreakdown = outstandingOrders.map((order) => {
    const orderKey = safeMessageLine(order.key || order.orderName);
    const items = outstandingItems.filter((item) => item.orderKey === orderKey);
    const orderSales = salesForOrder(order);
    const orderSupplierCost = supplierFinanceMoney(items.reduce((sum, item) => sum + (item.unitCost === null ? 0 : item.unitCost * item.quantity), 0));
    const orderProfit = supplierFinanceMoney(orderSales - orderSupplierCost);
    return {
      orderKey,
      orderName: safeMessageLine(order.orderName),
      orderDate: safeMessageLine(order.orderDate || order.createdAt || order.created_at),
      salesTotal: orderSales,
      supplierCost: orderSupplierCost,
      estimatedProfit: orderProfit,
      yourShare: supplierFinanceMoney(orderProfit / 2),
      brotherShare: supplierFinanceMoney(orderProfit / 2),
      missingCostItems: items.filter((item) => item.unitCost === null).length
    };
  }).sort((a, b) => String(b.orderDate || "").localeCompare(String(a.orderDate || "")));
  return {
    currency: "GBP",
    cutoffOrderName: SUPPLIER_FINANCE_CUTOFF_ORDER_NAME,
    cutoffOrderDate: SUPPLIER_FINANCE_CUTOFF_ORDER_DATE,
    salesTotal,
    supplierOwed,
    supplierPaid,
    supplierRemaining,
    otherCosts,
    estimatedProfit,
    provisionalProfit,
    costedSalesTotal,
    excludedOrderCount: incompleteOrderKeys.size,
    yourShare,
    yourSharePaid: ownerPaid,
    yourShareRemaining: supplierFinanceMoney(yourShare - ownerPaid),
    brotherShare,
    brotherSharePaid: brotherPaid,
    brotherShareRemaining: supplierFinanceMoney(brotherShare - brotherPaid),
    paymentHistory: (state.paymentHistory || []).slice().reverse(),
    outstandingItemCount: outstandingItems.length,
    outstandingOrderCount: outstandingOrders.length,
    missingCostItems: outstandingItems.filter((item) => item.unitCost === null).length,
    missingSalesOrders: outstandingOrders.filter((order) => supplierFinanceMoney(order.salesTotal) <= 0).length,
    costCatalog: [...costCatalog.values()].sort((a, b) => `${a.productName} ${a.option}`.localeCompare(`${b.productName} ${b.option}`)),
    outstandingItems,
    orderBreakdown,
    settlements: (state.settlements || []).slice().reverse()
  };
}
__name(supplierFinanceSnapshot, "supplierFinanceSnapshot");
__name2(supplierFinanceSnapshot, "supplierFinanceSnapshot");
async function handleSupplierFinanceApi(req, env, parts) {
  const [orders, savedState] = await Promise.all([
    listSupplierPortalOrders(env, 1000),
    readSupplierFinanceState(env)
  ]);
  let state = savedState;
  const action = parts[1] || "summary";
  if (req.method === "GET" && action === "summary") {
    return json({ ok: true, finance: supplierFinanceSnapshot(orders, state) });
  }
  if (req.method !== "POST" || action !== "update") return json({ error: "Not found" }, 404);
  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }
  if (body.action === "set-cost") {
    const costKey = safeMessageLine(body.costKey);
    const unitCost = supplierFinanceMoney(body.unitCost);
    if (!costKey) return json({ error: "Missing cost key" }, 400);
    if (Number(body.unitCost) < 0 || !Number.isFinite(Number(body.unitCost))) return json({ error: "Enter a valid supplier cost" }, 400);
    state.costs[costKey] = unitCost;
  } else if (body.action === "set-other-costs") {
    if (Number(body.otherCosts) < 0 || !Number.isFinite(Number(body.otherCosts))) return json({ error: "Enter a valid cost amount" }, 400);
    state.otherCosts = supplierFinanceMoney(body.otherCosts);
  } else if (body.action === "set-payments") {
    const fields = ["supplierPaid", "ownerPaid", "brotherPaid"];
    const provided = fields.filter((field) => Object.prototype.hasOwnProperty.call(body, field));
    if (!provided.length) return json({ error: "Enter at least one paid total" }, 400);
    for (const field of provided) {
      const value = body[field];
      if (typeof value !== "number" && typeof value !== "string" || String(value).trim() === "" || !Number.isFinite(Number(value)) || Number(value) < 0 || Number(value) > 1e9 || Math.abs(Number(value) * 100 - Math.round(Number(value) * 100)) > 1e-4) {
        return json({ error: "Enter valid paid totals in pounds, with up to two decimal places" }, 400);
      }
    }
    const previous = Object.fromEntries(fields.map((field) => [field, supplierFinanceMoney(state[field])]));
    for (const field of provided) state[field] = supplierFinanceMoney(body[field]);
    if (fields.some((field) => supplierFinanceMoney(state[field]) !== previous[field])) {
      state.paymentHistory = [...state.paymentHistory || [], {
        id: crypto.randomUUID(),
        paidAt: (/* @__PURE__ */ new Date()).toISOString(),
        previous,
        supplierPaid: state.supplierPaid,
        ownerPaid: state.ownerPaid,
        brotherPaid: state.brotherPaid
      }];
    }
  } else if (body.action === "add-payments") {
    const fields = ["supplierPaid", "ownerPaid", "brotherPaid"];
    const paymentId = safeMessageLine(body.paymentId).slice(0, 100);
    if (!paymentId) return json({ error: "Missing payment id. Refresh the page and try again." }, 400);
    const alreadyAdded = (state.paymentHistory || []).some((entry) => entry && entry.paymentId === paymentId);
    if (!alreadyAdded) {
      const provided = fields.filter((field) => Object.prototype.hasOwnProperty.call(body, field) && String(body[field] ?? "").trim() !== "");
      if (!provided.length) return json({ error: "Enter an amount to add" }, 400);
      const added = {};
      for (const field of provided) {
        const value = body[field];
        const n = Number(value);
        if (typeof value !== "number" && typeof value !== "string" || !Number.isFinite(n) || Math.abs(n) > 1e9 || Math.abs(n * 100 - Math.round(n * 100)) > 1e-4) {
          return json({ error: "Enter valid amounts in pounds, with up to two decimal places" }, 400);
        }
        if (n !== 0) added[field] = supplierFinanceMoney(n);
      }
      if (!Object.keys(added).length) return json({ error: "Enter an amount to add" }, 400);
      const previous = Object.fromEntries(fields.map((field) => [field, supplierFinanceMoney(state[field])]));
      for (const field of Object.keys(added)) {
        if (supplierFinanceMoney(previous[field] + added[field]) < 0) return json({ error: "The total paid can\u2019t go below \u00A30" }, 400);
      }
      for (const field of Object.keys(added)) state[field] = supplierFinanceMoney(previous[field] + added[field]);
      state.paymentHistory = [...state.paymentHistory || [], {
        id: crypto.randomUUID(),
        paymentId,
        paidAt: (/* @__PURE__ */ new Date()).toISOString(),
        previous,
        added,
        supplierPaid: state.supplierPaid,
        ownerPaid: state.ownerPaid,
        brotherPaid: state.brotherPaid
      }];
    }
  } else if (body.action === "settle") {
    const snapshot = supplierFinanceSnapshot(orders, state);
    if (!snapshot.outstandingItemCount) return json({ error: "There is no outstanding supplier balance" }, 400);
    if (snapshot.missingCostItems) return json({ error: `Add costs for ${snapshot.missingCostItems} item${snapshot.missingCostItems === 1 ? "" : "s"} before marking paid` }, 400);
    const settledKeys = snapshot.outstandingItems.flatMap((item) => item.payableKeys || [item.itemKey]);
    const settlement = {
      id: crypto.randomUUID(),
      paidAt: (/* @__PURE__ */ new Date()).toISOString(),
      itemKeys: settledKeys,
      supplierPaid: snapshot.supplierOwed,
      ownerPaid: snapshot.yourSharePaid,
      brotherPaid: snapshot.brotherSharePaid,
      previousSupplierPaid: snapshot.supplierPaid,
      salesTotal: snapshot.salesTotal,
      otherCosts: snapshot.otherCosts,
      estimatedProfit: snapshot.estimatedProfit,
      yourShare: snapshot.yourShare,
      brotherShare: snapshot.brotherShare
    };
    state.settledItemKeys = uniqueList([...state.settledItemKeys || [], ...settledKeys]);
    state.settlements = [...state.settlements || [], settlement];
    state.otherCosts = 0;
    state.supplierPaid = 0;
    state.ownerPaid = 0;
    state.brotherPaid = 0;
  } else if (body.action === "undo-last-settlement") {
    const last = (state.settlements || []).pop();
    if (!last) return json({ error: "There is no settlement to undo" }, 400);
    const undoKeys = new Set(last.itemKeys || []);
    state.settledItemKeys = (state.settledItemKeys || []).filter((key) => !undoKeys.has(key));
    state.otherCosts = supplierFinanceMoney(last.otherCosts);
    state.supplierPaid = supplierFinanceMoney(last.previousSupplierPaid ?? last.supplierPaid ?? 0);
    state.ownerPaid = supplierFinanceMoney(last.ownerPaid || 0);
    state.brotherPaid = supplierFinanceMoney(last.brotherPaid || 0);
  } else {
    return json({ error: "Unknown finance action" }, 400);
  }
  state = await writeSupplierFinanceState(env, state);
  return json({ ok: true, finance: supplierFinanceSnapshot(orders, state) });
}
__name(handleSupplierFinanceApi, "handleSupplierFinanceApi");
__name2(handleSupplierFinanceApi, "handleSupplierFinanceApi");
async function handleSupplierPortalApi(req, env, ctx, parts, url) {
  const authorized = supplierPortalAuthorized(req, url, env);
  if (!authorized.ok) return json({ error: authorized.error }, authorized.status);
  const action = parts[1] || "orders";
  if (req.method === "GET" && action === "orders") {
    if (url.searchParams.get("sync") === "1") {
      await syncAllSupplierOrdersToPortal(env, { source: "portal-refresh" });
    }
    const limit = clampInteger(url.searchParams.get("limit"), 100, 1, 300);
    const status = safeMessageLine(url.searchParams.get("status")).toLowerCase();
    const query = normalizeTitleKey(url.searchParams.get("q"));
    const routingSnapshot = await env.BUCKET.get(SUPPLIER_PORTAL_FREE_DELIVERY_HISTORY);
    const historical = routingSnapshot ? JSON.parse(await routingSnapshot.text()) : {};
    let orders = await listSupplierPortalOrders(env, limit, (order) => supplierPortalProjectFreeDelivery(order, historical));
    if (status && status !== "all") {
      orders = orders.filter((order) => safeMessageLine(order.status).toLowerCase() === status);
    }
    if (query) {
      orders = orders.filter((order) => normalizeTitleKey([
        order.orderName,
        ...order.addressLines || [],
        ...(order.items || []).flatMap((item) => [item.productName, item.option, item.trackingNumber])
      ].join(" ")).includes(query));
    }
    orders = orders.map(supplierPortalPublicOrder);
    return json({ ok: true, count: orders.length, orders, updatedAt: (/* @__PURE__ */ new Date()).toISOString() });
  }
  if (req.method === "POST" && action === "sync") {
    let body;
    try {
      body = await req.json();
    } catch (e) {
      body = {};
    }
    return json(await syncAllSupplierOrdersToPortal(env, { ...body, source: "portal-manual-sync" }));
  }
  if (req.method === "POST" && action === "tracking") {
    let body;
    try {
      body = await req.json();
    } catch (e) {
      return json({ error: "Invalid JSON body" }, 400);
    }
    try {
      return json(await updateSupplierPortalTracking(env, body));
    } catch (error) {
      return json({ error: error.message }, 500);
    }
  }
  return json({ error: "Not found" }, 404);
}
__name(handleSupplierPortalApi, "handleSupplierPortalApi");
__name2(handleSupplierPortalApi, "handleSupplierPortalApi");
var _a2;
var SUPPLIER_PORTAL_HTML = String.raw(_a2 || (_a2 = __template2([`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>ESNTLS Supplier Portal</title>
  <style>
    :root {
      color-scheme: light;
      --bg: #f5f2eb;
      --ink: #171714;
      --muted: #6d695f;
      --line: #ddd6c8;
      --card: #fffdf8;
      --green: #47a447;
      --dark: #11110f;
      --warn: #9a5b00;
      --bad: #a32121;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: Arial, Helvetica, sans-serif;
      letter-spacing: 0;
    }
    button, input, select, textarea { font: inherit; }
    button {
      border: 0;
      border-radius: 999px;
      background: var(--dark);
      color: #fff;
      min-height: 44px;
      padding: 0 18px;
      font-weight: 800;
      cursor: pointer;
    }
    button.secondary { background: transparent; color: var(--ink); border: 1px solid var(--line); }
    button:disabled { opacity: .55; cursor: wait; }
    input, textarea, select {
      width: 100%;
      border: 1px solid var(--line);
      background: #fff;
      color: var(--ink);
      border-radius: 14px;
      min-height: 44px;
      padding: 10px 12px;
      outline: none;
    }
    textarea { min-height: 74px; resize: vertical; }
    .shell { max-width: 1120px; margin: 0 auto; padding: 18px; }
    .top {
      position: sticky;
      top: 0;
      z-index: 5;
      background: rgba(245,242,235,.94);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--line);
    }
    .top-inner {
      max-width: 1120px;
      margin: 0 auto;
      padding: 14px 18px;
      display: grid;
      gap: 12px;
      grid-template-columns: 1fr auto auto auto;
      align-items: center;
    }
    h1 { margin: 0; font-size: 22px; line-height: 1.05; }
    .sub { color: var(--muted); font-size: 13px; margin-top: 4px; }
    .lang-btn { min-width: 98px; }
    .filters { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; margin: 18px 0; }
    .status-tabs {
      display: grid;
      grid-template-columns: repeat(2, minmax(130px, 1fr));
      gap: 8px;
    }
    .status-tab {
      border: 1px solid var(--line);
      background: #fff;
      color: var(--ink);
      border-radius: 999px;
      min-height: 44px;
      padding: 0 16px;
      font-weight: 900;
      box-shadow: none;
    }
    .status-tab.active {
      background: var(--dark);
      border-color: var(--dark);
      color: #fff;
      box-shadow: 0 10px 24px rgba(20,18,12,.12);
    }
    .status-tab[data-status="fulfilled"].active {
      background: #145f22;
      border-color: #145f22;
    }
    .login {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
    }
    .login-card {
      width: min(420px, 100%);
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 24px;
      padding: 22px;
      box-shadow: 0 16px 50px rgba(20,18,12,.08);
    }
    .login-card h1 { margin-bottom: 8px; }
    .login-card form { display: grid; gap: 12px; margin-top: 18px; }
    .orders { display: grid; gap: 22px; }
    .order-section { display: grid; gap: 12px; }
    .section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 0 2px;
    }
    .section-title {
      margin: 0;
      font-size: 18px;
      line-height: 1.1;
      font-weight: 900;
    }
    .section-count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 30px;
      border-radius: 999px;
      padding: 5px 11px;
      background: #ede7da;
      color: var(--ink);
      font-size: 12px;
      font-weight: 900;
      white-space: nowrap;
    }
    .section-orders { display: grid; gap: 14px; }
    .order {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 22px;
      overflow: hidden;
      box-shadow: 0 10px 34px rgba(20,18,12,.06);
    }
    .order-head {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 10px;
      padding: 16px;
      border-bottom: 1px solid var(--line);
    }
    .order-title { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; font-size: 18px; font-weight: 900; }
    .business-badge {
      display: inline-flex;
      align-items: center;
      border-radius: 999px;
      padding: 5px 9px;
      background: #171714;
      color: #fff;
      font-size: 11px;
      line-height: 1;
      text-transform: uppercase;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      border-radius: 999px;
      padding: 7px 11px;
      font-size: 12px;
      font-weight: 900;
      text-transform: uppercase;
      background: #ede7da;
      color: var(--ink);
      white-space: nowrap;
    }
    .badge.fulfilled { background: #dff1df; color: #145f22; }
    .badge.partial { background: #fff0cd; color: var(--warn); }
    .badge.failed { background: #ffe0df; color: var(--bad); }
    .address {
      padding: 0 16px 14px;
      color: var(--muted);
      font-size: 14px;
      line-height: 1.45;
    }
    .items { display: grid; gap: 0; }
    .item {
      display: grid;
      grid-template-columns: 116px 1fr;
      gap: 14px;
      padding: 16px;
      border-top: 1px solid var(--line);
    }
    .photo {
      width: 116px;
      aspect-ratio: 1;
      border-radius: 18px;
      border: 1px solid var(--line);
      background: #ebe6dc;
      object-fit: cover;
    }
    .photo-link { display: block; width: 116px; color: inherit; text-decoration: none; }
    .photo-link .photo { display: block; }
    .item-main { display: grid; gap: 10px; }
    .item-title { color: inherit; font-weight: 900; line-height: 1.2; text-decoration: none; }
    a.item-title { text-decoration: underline; text-underline-offset: 3px; }
    .item-meta { color: var(--muted); font-size: 13px; }
    .tracking-grid {
      display: grid;
      grid-template-columns: 1.25fr .85fr auto;
      gap: 10px;
      align-items: end;
    }
    .field label { display: block; font-size: 12px; font-weight: 800; margin: 0 0 5px; color: var(--muted); }
    .status-line { color: var(--muted); font-size: 12px; min-height: 16px; }
    .empty {
      text-align: center;
      padding: 50px 18px;
      color: var(--muted);
      border: 1px dashed var(--line);
      border-radius: 22px;
      background: rgba(255,253,248,.5);
    }
    .hidden { display: none !important; }
    @media (max-width: 740px) {
      .shell { padding: 12px; }
      .top-inner { grid-template-columns: 1fr; }
      .top-inner button { width: 100%; }
      .filters { grid-template-columns: 1fr; }
      .order-head { grid-template-columns: 1fr; }
      .item { grid-template-columns: 92px 1fr; gap: 11px; padding: 13px; }
      .photo { width: 92px; border-radius: 15px; }
      .photo-link { width: 92px; }
      .tracking-grid { grid-template-columns: 1fr; }
      button { width: 100%; }
    }
  </style>
</head>
<body>
  <section id="login" class="login hidden">
    <div class="login-card">
      <h1 id="loginTitle">ESNTLS Supplier</h1>
      <div id="loginSub" class="sub">Enter the supplier access token to view orders.</div>
      <form id="loginForm">
        <input id="tokenInput" type="password" autocomplete="current-password" placeholder="Access token">
        <button id="loginBtn" type="submit">Open Orders</button>
      </form>
      <div id="loginError" class="status-line"></div>
    </div>
  </section>

  <main id="app" class="hidden">
    <div class="top">
      <div class="top-inner">
        <div>
          <h1 id="portalTitle">ESNTLS Supplier Portal</h1>
          <div id="summary" class="sub">Loading orders...</div>
        </div>
        <button id="langBtn" class="secondary lang-btn" type="button">\u4E2D\u6587</button>
        <button id="syncBtn" type="button">Sync Orders</button>
        <button id="logoutBtn" class="secondary" type="button">Logout</button>
      </div>
    </div>
    <div class="shell">
      <div class="filters">
        <input id="searchInput" type="search" placeholder="Search order, name, item, tracking">
        <div id="statusTabs" class="status-tabs" role="group" aria-label="Order status">
          <button id="statusUnfulfilled" class="status-tab active" type="button" data-status="unfulfilled" aria-pressed="true">Unfulfilled</button>
          <button id="statusFulfilled" class="status-tab" type="button" data-status="fulfilled" aria-pressed="false">Fulfilled</button>
        </div>
      </div>
      <section id="orders" class="orders"></section>
    </div>
  </main>

  <script>
    (function () {
      var TOKEN_KEY = "esntls_supplier_portal_token";
      var LANG_KEY = "esntls_supplier_portal_lang";
      var state = { orders: [], loading: false, activeStatus: "unfulfilled" };
      var params = new URLSearchParams(location.search);
      var passedToken = params.get("t") || params.get("token");
      var passedLang = params.get("lang");
      if (passedLang === "zh" || passedLang === "en") {
        localStorage.setItem(LANG_KEY, passedLang);
      }
      if (passedToken) {
        localStorage.setItem(TOKEN_KEY, passedToken);
        history.replaceState(null, "", location.pathname);
      }

      var login = document.getElementById("login");
      var app = document.getElementById("app");
      var ordersEl = document.getElementById("orders");
      var summaryEl = document.getElementById("summary");
      var loginError = document.getElementById("loginError");
      var searchInput = document.getElementById("searchInput");
      var statusTabs = document.getElementById("statusTabs");
      var langBtn = document.getElementById("langBtn");

      var copy = {
        en: {
          loginTitle: "ESNTLS Supplier",
          loginSub: "Enter the supplier access token to view orders.",
          tokenPlaceholder: "Access token",
          loginBtn: "Open Orders",
          portalTitle: "ESNTLS Supplier Portal",
          loading: "Loading orders...",
          syncing: "Syncing Shopify orders...",
          syncBtn: "Sync Orders",
          logoutBtn: "Logout",
          langBtn: "\u4E2D\u6587",
          searchPlaceholder: "Search order, name, item, tracking",
          statusTabsLabel: "Order status",
          all: "All orders",
          unfulfilled: "Unfulfilled",
          open: "Open",
          partial: "Partial",
          fulfilled: "Fulfilled",
          unfulfilledOrders: "Unfulfilled orders",
          fulfilledOrders: "Fulfilled orders",
          selectedOrders: "Selected orders",
          failed: "Failed",
          empty: "Empty",
          noOrders: "No orders found.",
          tracking: "Tracking number",
          trackingPlaceholder: "Paste tracking number",
          courier: "Courier",
          courierPlaceholder: "Optional",
          save: "Save",
          saving: "Saving",
          qty: "Qty",
          noUpdate: "No Shopify update yet",
          tokenRejected: "Token not accepted.",
          addTracking: "Add a tracking number first.",
          summary: function (total, shown) { return total + " orders saved. " + shown + " shown."; }
        },
        zh: {
          loginTitle: "ESNTLS \u4F9B\u5E94\u5546",
          loginSub: "\u8BF7\u8F93\u5165\u4F9B\u5E94\u5546\u8BBF\u95EE\u53E3\u4EE4\u67E5\u770B\u8BA2\u5355\u3002",
          tokenPlaceholder: "\u8BBF\u95EE\u53E3\u4EE4",
          loginBtn: "\u6253\u5F00\u8BA2\u5355",
          portalTitle: "ESNTLS \u4F9B\u5E94\u5546\u540E\u53F0",
          loading: "\u6B63\u5728\u52A0\u8F7D\u8BA2\u5355...",
          syncing: "\u6B63\u5728\u540C\u6B65 Shopify \u8BA2\u5355...",
          syncBtn: "\u540C\u6B65\u8BA2\u5355",
          logoutBtn: "\u9000\u51FA",
          langBtn: "English",
          searchPlaceholder: "\u641C\u7D22\u8BA2\u5355\u3001\u59D3\u540D\u3001\u5546\u54C1\u3001\u7269\u6D41\u5355\u53F7",
          statusTabsLabel: "\u8BA2\u5355\u72B6\u6001",
          all: "\u5168\u90E8\u8BA2\u5355",
          unfulfilled: "\u672A\u5B8C\u6210",
          open: "\u5F85\u5904\u7406",
          partial: "\u90E8\u5206\u5B8C\u6210",
          fulfilled: "\u5DF2\u53D1\u8D27",
          unfulfilledOrders: "\u672A\u5B8C\u6210\u8BA2\u5355",
          fulfilledOrders: "\u5DF2\u5B8C\u6210\u8BA2\u5355",
          selectedOrders: "\u7B5B\u9009\u8BA2\u5355",
          failed: "\u5931\u8D25",
          empty: "\u7A7A\u8BA2\u5355",
          noOrders: "\u6CA1\u6709\u627E\u5230\u8BA2\u5355\u3002",
          tracking: "\u7269\u6D41\u5355\u53F7",
          trackingPlaceholder: "\u7C98\u8D34\u7269\u6D41\u5355\u53F7",
          courier: "\u5FEB\u9012\u516C\u53F8",
          courierPlaceholder: "\u53EF\u9009",
          save: "\u4FDD\u5B58",
          saving: "\u4FDD\u5B58\u4E2D",
          qty: "\u6570\u91CF",
          noUpdate: "\u5C1A\u672A\u66F4\u65B0 Shopify",
          tokenRejected: "\u8BBF\u95EE\u53E3\u4EE4\u9519\u8BEF\u3002",
          addTracking: "\u8BF7\u5148\u586B\u5199\u7269\u6D41\u5355\u53F7\u3002",
          summary: function (total, shown) { return "\u5DF2\u4FDD\u5B58 " + total + " \u4E2A\u8BA2\u5355\uFF0C\u5F53\u524D\u663E\u793A " + shown + " \u4E2A\u3002"; }
        }
      };

      function token() { return localStorage.getItem(TOKEN_KEY) || ""; }
      function currentLang() { return localStorage.getItem(LANG_KEY) === "zh" ? "zh" : "en"; }
      function t(key) { return (copy[currentLang()] && copy[currentLang()][key]) || copy.en[key] || key; }
      function setText(id, value) {
        var el = document.getElementById(id);
        if (el) el.textContent = value;
      }
      function updateStaticText() {
        var lang = currentLang();
        document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
        setText("loginTitle", t("loginTitle"));
        setText("loginSub", t("loginSub"));
        setText("loginBtn", t("loginBtn"));
        setText("portalTitle", t("portalTitle"));
        setText("syncBtn", t("syncBtn"));
        setText("logoutBtn", t("logoutBtn"));
        setText("langBtn", t("langBtn"));
        setText("statusUnfulfilled", t("unfulfilled"));
        setText("statusFulfilled", t("fulfilled"));
        statusTabs.setAttribute("aria-label", t("statusTabsLabel"));
        document.getElementById("tokenInput").placeholder = t("tokenPlaceholder");
        searchInput.placeholder = t("searchPlaceholder");
      }
      function updateStatusButtons() {
        statusTabs.querySelectorAll("[data-status]").forEach(function (button) {
          var active = button.getAttribute("data-status") === state.activeStatus;
          button.classList.toggle("active", active);
          button.setAttribute("aria-pressed", active ? "true" : "false");
        });
      }
      function statusLabel(value) {
        var key = String(value || "open").toLowerCase();
        return t(key) || value || t("open");
      }
      function escapeHtml(value) {
        return String(value || "").replace(/[&<>"']/g, function (char) {
          return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", """: "&quot;", "'": "&#39;" })[char];
        });
      }
      function escapeAttr(value) { return escapeHtml(value); }
      function showApp() {
        login.classList.toggle("hidden", Boolean(token()));
        app.classList.toggle("hidden", !token());
      }
      async function api(path, options) {
        var response = await fetch("/supplier-portal-api/" + path, Object.assign({
          cache: "no-store",
          headers: { "X-Supplier-Portal-Token": token(), "Content-Type": "application/json" }
        }, options || {}));
        var data = await response.json().catch(function () { return {}; });
        if (!response.ok || data.error) throw new Error(data.error || "Request failed");
        return data;
      }
      function filteredOrders() {
        var q = (searchInput.value || "").toLowerCase().trim();
        var status = state.activeStatus;
        return state.orders.filter(function (order) {
          var orderStatus = String(order.status || "open").toLowerCase();
          if (status === "unfulfilled" && orderStatus === "fulfilled") return false;
          if (status === "fulfilled" && orderStatus !== "fulfilled") return false;
          if (!q) return true;
          return [
            order.businessName,
            order.orderName,
            (order.addressLines || []).join(" "),
            (order.items || []).map(function (item) {
              return [item.productName, item.option, item.trackingNumber].join(" ");
            }).join(" ")
          ].join(" ").toLowerCase().indexOf(q) !== -1;
        });
      }
      function sectionHtml(title, orders) {
        return '<section class="order-section">' +
          '<div class="section-head"><h2 class="section-title">' + escapeHtml(title) + '</h2><span class="section-count">' + orders.length + '</span></div>' +
          '<div class="section-orders">' + orders.map(renderOrder).join("") + '</div>' +
        '</section>';
      }
      function renderOrder(order) {
        var items = (order.items || []).map(function (item) {
          var productUrl = item.productPageUrl || "";
          var imgInner = item.imageUrl ? '<img class="photo" src="' + escapeAttr(item.imageUrl) + '" alt="">' : '<div class="photo"></div>';
          var img = imgInner;
          var title = '<div class="item-title">' + escapeHtml(item.productName) + '</div>';
          var meta = [item.option, item.quantity ? t("qty") + " " + item.quantity : ""].filter(Boolean).join(" / ");
          return '<div class="item" data-order-key="' + escapeAttr(order.key) + '" data-item-key="' + escapeAttr(item.itemKey) + '">' +
            img +
            '<div class="item-main">' +
              '<div>' + title + '<div class="item-meta">' + escapeHtml(meta) + '</div></div>' +
              (item.dispatchAddressLines && item.dispatchAddressLines.length ? '<div class="address">' + item.dispatchAddressLines.map(escapeHtml).join("<br>") + '</div>' : '') +
              (item.fastDelivery ? '<div class="status-line"><strong>' + escapeHtml(currentLang() === "zh" ? "ESNTLS \u53D1\u8D27 \xB7 \u4F9B\u5E94\u5546\u8BF7\u52FF\u53D1\u8D27" : "Fast delivery \xB7 ESNTLS ships \xB7 Do not dispatch") + '</strong></div>' : '<div class="tracking-grid">' +
                '<div class="field"><label>' + escapeHtml(t("tracking")) + '</label><input data-field="tracking" value="' + escapeAttr(item.trackingNumber || "") + '" placeholder="' + escapeAttr(t("trackingPlaceholder")) + '"></div>' +
                '<div class="field"><label>' + escapeHtml(t("courier")) + '</label><input data-field="courier" value="' + escapeAttr(item.courier || "") + '" placeholder="' + escapeAttr(t("courierPlaceholder")) + '"></div>' +
                '<button type="button" data-action="save">' + escapeHtml(t("save")) + '</button>' +
              '</div>') +
              '<div class="status-line">' + escapeHtml(item.shopifyUpdated || t("noUpdate")) + '</div>' +
            '</div>' +
          '</div>';
        }).join("");
        var businessName = order.businessName || "ESNTLS Club";
        var sub = [businessName, order.orderDate || ""].filter(Boolean).join(" / ");
        return '<article class="order">' +
          '<div class="order-head"><div><div class="order-title"><span class="business-badge">' + escapeHtml(businessName) + '</span><span>' + escapeHtml(order.orderName || "Order") + '</span></div><div class="sub">' + escapeHtml(sub) + '</div></div><span class="badge ' + escapeAttr(order.status || "open") + '">' + escapeHtml(statusLabel(order.status)) + '</span></div>' +
          '<div class="address">' + escapeHtml((order.addressLines || []).join("\\n")).replace(/\\n/g, "<br>") + '</div>' +
          '<div class="items">' + items + '</div>' +
        '</article>';
      }
      function render() {
        updateStaticText();
        updateStatusButtons();
        var orders = filteredOrders();
        summaryEl.textContent = t("summary")(state.orders.length, orders.length);
        if (!orders.length) {
          ordersEl.innerHTML = '<div class="empty">' + escapeHtml(t("noOrders")) + '</div>';
          return;
        }
        var sectionTitle = state.activeStatus === "fulfilled" ? t("fulfilledOrders") : t("unfulfilledOrders");
        ordersEl.innerHTML = sectionHtml(sectionTitle || t("selectedOrders"), orders);
      }
      async function loadOrders(sync) {
        if (!token()) { showApp(); return; }
        updateStaticText();
        summaryEl.textContent = sync ? t("syncing") : t("loading");
        try {
          var data = await api("orders?limit=300&_=" + Date.now() + (sync ? "&sync=1" : ""));
          state.orders = data.orders || [];
          showApp();
          render();
        } catch (error) {
          if (/unauthorized/i.test(error.message)) {
            localStorage.removeItem(TOKEN_KEY);
            loginError.textContent = t("tokenRejected");
            showApp();
          } else {
            summaryEl.textContent = error.message;
          }
        }
      }
      document.getElementById("loginForm").addEventListener("submit", function (event) {
        event.preventDefault();
        localStorage.setItem(TOKEN_KEY, document.getElementById("tokenInput").value.trim());
        loadOrders(false);
      });
      document.getElementById("logoutBtn").addEventListener("click", function () {
        localStorage.removeItem(TOKEN_KEY);
        showApp();
      });
      document.getElementById("syncBtn").addEventListener("click", function () { loadOrders(true); });
      langBtn.addEventListener("click", function () {
        localStorage.setItem(LANG_KEY, currentLang() === "zh" ? "en" : "zh");
        updateStaticText();
        render();
      });
      searchInput.addEventListener("input", render);
      statusTabs.addEventListener("click", function (event) {
        var button = event.target.closest("[data-status]");
        if (!button) return;
        state.activeStatus = button.getAttribute("data-status") || "unfulfilled";
        render();
      });
      ordersEl.addEventListener("click", async function (event) {
        var button = event.target.closest("[data-action='save']");
        if (!button) return;
        var item = button.closest(".item");
        var tracking = item.querySelector("[data-field='tracking']").value.trim();
        var courier = item.querySelector("[data-field='courier']").value.trim();
        if (!tracking) return alert(t("addTracking"));
        button.disabled = true;
        button.textContent = t("saving");
        try {
          await api("tracking", {
            method: "POST",
            body: JSON.stringify({
              orderKey: item.getAttribute("data-order-key"),
              itemKey: item.getAttribute("data-item-key"),
              trackingNumber: tracking,
              courier: courier
            })
          });
          await loadOrders(false);
        } catch (error) {
          alert(error.message);
          button.disabled = false;
          button.textContent = t("save");
        }
      });
      updateStaticText();
      showApp();
      loadOrders(false);
    })();
  <\/script>
</body>
</html>`], [`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>ESNTLS Supplier Portal</title>
  <style>
    :root {
      color-scheme: light;
      --bg: #f5f2eb;
      --ink: #171714;
      --muted: #6d695f;
      --line: #ddd6c8;
      --card: #fffdf8;
      --green: #47a447;
      --dark: #11110f;
      --warn: #9a5b00;
      --bad: #a32121;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: Arial, Helvetica, sans-serif;
      letter-spacing: 0;
    }
    button, input, select, textarea { font: inherit; }
    button {
      border: 0;
      border-radius: 999px;
      background: var(--dark);
      color: #fff;
      min-height: 44px;
      padding: 0 18px;
      font-weight: 800;
      cursor: pointer;
    }
    button.secondary { background: transparent; color: var(--ink); border: 1px solid var(--line); }
    button:disabled { opacity: .55; cursor: wait; }
    input, textarea, select {
      width: 100%;
      border: 1px solid var(--line);
      background: #fff;
      color: var(--ink);
      border-radius: 14px;
      min-height: 44px;
      padding: 10px 12px;
      outline: none;
    }
    textarea { min-height: 74px; resize: vertical; }
    .shell { max-width: 1120px; margin: 0 auto; padding: 18px; }
    .top {
      position: sticky;
      top: 0;
      z-index: 5;
      background: rgba(245,242,235,.94);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--line);
    }
    .top-inner {
      max-width: 1120px;
      margin: 0 auto;
      padding: 14px 18px;
      display: grid;
      gap: 12px;
      grid-template-columns: 1fr auto auto auto;
      align-items: center;
    }
    h1 { margin: 0; font-size: 22px; line-height: 1.05; }
    .sub { color: var(--muted); font-size: 13px; margin-top: 4px; }
    .lang-btn { min-width: 98px; }
    .filters { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; margin: 18px 0; }
    .status-tabs {
      display: grid;
      grid-template-columns: repeat(2, minmax(130px, 1fr));
      gap: 8px;
    }
    .status-tab {
      border: 1px solid var(--line);
      background: #fff;
      color: var(--ink);
      border-radius: 999px;
      min-height: 44px;
      padding: 0 16px;
      font-weight: 900;
      box-shadow: none;
    }
    .status-tab.active {
      background: var(--dark);
      border-color: var(--dark);
      color: #fff;
      box-shadow: 0 10px 24px rgba(20,18,12,.12);
    }
    .status-tab[data-status="fulfilled"].active {
      background: #145f22;
      border-color: #145f22;
    }
    .login {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
    }
    .login-card {
      width: min(420px, 100%);
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 24px;
      padding: 22px;
      box-shadow: 0 16px 50px rgba(20,18,12,.08);
    }
    .login-card h1 { margin-bottom: 8px; }
    .login-card form { display: grid; gap: 12px; margin-top: 18px; }
    .orders { display: grid; gap: 22px; }
    .order-section { display: grid; gap: 12px; }
    .section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 0 2px;
    }
    .section-title {
      margin: 0;
      font-size: 18px;
      line-height: 1.1;
      font-weight: 900;
    }
    .section-count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 30px;
      border-radius: 999px;
      padding: 5px 11px;
      background: #ede7da;
      color: var(--ink);
      font-size: 12px;
      font-weight: 900;
      white-space: nowrap;
    }
    .section-orders { display: grid; gap: 14px; }
    .order {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 22px;
      overflow: hidden;
      box-shadow: 0 10px 34px rgba(20,18,12,.06);
    }
    .order-head {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 10px;
      padding: 16px;
      border-bottom: 1px solid var(--line);
    }
    .order-title { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; font-size: 18px; font-weight: 900; }
    .business-badge {
      display: inline-flex;
      align-items: center;
      border-radius: 999px;
      padding: 5px 9px;
      background: #171714;
      color: #fff;
      font-size: 11px;
      line-height: 1;
      text-transform: uppercase;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      border-radius: 999px;
      padding: 7px 11px;
      font-size: 12px;
      font-weight: 900;
      text-transform: uppercase;
      background: #ede7da;
      color: var(--ink);
      white-space: nowrap;
    }
    .badge.fulfilled { background: #dff1df; color: #145f22; }
    .badge.partial { background: #fff0cd; color: var(--warn); }
    .badge.failed { background: #ffe0df; color: var(--bad); }
    .address {
      padding: 0 16px 14px;
      color: var(--muted);
      font-size: 14px;
      line-height: 1.45;
    }
    .items { display: grid; gap: 0; }
    .item {
      display: grid;
      grid-template-columns: 116px 1fr;
      gap: 14px;
      padding: 16px;
      border-top: 1px solid var(--line);
    }
    .photo {
      width: 116px;
      aspect-ratio: 1;
      border-radius: 18px;
      border: 1px solid var(--line);
      background: #ebe6dc;
      object-fit: cover;
    }
    .photo-link { display: block; width: 116px; color: inherit; text-decoration: none; }
    .photo-link .photo { display: block; }
    .item-main { display: grid; gap: 10px; }
    .item-title { color: inherit; font-weight: 900; line-height: 1.2; text-decoration: none; }
    a.item-title { text-decoration: underline; text-underline-offset: 3px; }
    .item-meta { color: var(--muted); font-size: 13px; }
    .tracking-grid {
      display: grid;
      grid-template-columns: 1.25fr .85fr auto;
      gap: 10px;
      align-items: end;
    }
    .field label { display: block; font-size: 12px; font-weight: 800; margin: 0 0 5px; color: var(--muted); }
    .status-line { color: var(--muted); font-size: 12px; min-height: 16px; }
    .empty {
      text-align: center;
      padding: 50px 18px;
      color: var(--muted);
      border: 1px dashed var(--line);
      border-radius: 22px;
      background: rgba(255,253,248,.5);
    }
    .hidden { display: none !important; }
    @media (max-width: 740px) {
      .shell { padding: 12px; }
      .top-inner { grid-template-columns: 1fr; }
      .top-inner button { width: 100%; }
      .filters { grid-template-columns: 1fr; }
      .order-head { grid-template-columns: 1fr; }
      .item { grid-template-columns: 92px 1fr; gap: 11px; padding: 13px; }
      .photo { width: 92px; border-radius: 15px; }
      .photo-link { width: 92px; }
      .tracking-grid { grid-template-columns: 1fr; }
      button { width: 100%; }
    }
  </style>
</head>
<body>
  <section id="login" class="login hidden">
    <div class="login-card">
      <h1 id="loginTitle">ESNTLS Supplier</h1>
      <div id="loginSub" class="sub">Enter the supplier access token to view orders.</div>
      <form id="loginForm">
        <input id="tokenInput" type="password" autocomplete="current-password" placeholder="Access token">
        <button id="loginBtn" type="submit">Open Orders</button>
      </form>
      <div id="loginError" class="status-line"></div>
    </div>
  </section>

  <main id="app" class="hidden">
    <div class="top">
      <div class="top-inner">
        <div>
          <h1 id="portalTitle">ESNTLS Supplier Portal</h1>
          <div id="summary" class="sub">Loading orders...</div>
        </div>
        <button id="langBtn" class="secondary lang-btn" type="button">\u4E2D\u6587</button>
        <button id="syncBtn" type="button">Sync Orders</button>
        <button id="logoutBtn" class="secondary" type="button">Logout</button>
      </div>
    </div>
    <div class="shell">
      <div class="filters">
        <input id="searchInput" type="search" placeholder="Search order, name, item, tracking">
        <div id="statusTabs" class="status-tabs" role="group" aria-label="Order status">
          <button id="statusUnfulfilled" class="status-tab active" type="button" data-status="unfulfilled" aria-pressed="true">Unfulfilled</button>
          <button id="statusFulfilled" class="status-tab" type="button" data-status="fulfilled" aria-pressed="false">Fulfilled</button>
        </div>
      </div>
      <section id="orders" class="orders"></section>
    </div>
  </main>

  <script>
    (function () {
      var TOKEN_KEY = "esntls_supplier_portal_token";
      var LANG_KEY = "esntls_supplier_portal_lang";
      var state = { orders: [], loading: false, activeStatus: "unfulfilled" };
      var params = new URLSearchParams(location.search);
      var passedToken = params.get("t") || params.get("token");
      var passedLang = params.get("lang");
      if (passedLang === "zh" || passedLang === "en") {
        localStorage.setItem(LANG_KEY, passedLang);
      }
      if (passedToken) {
        localStorage.setItem(TOKEN_KEY, passedToken);
        history.replaceState(null, "", location.pathname);
      }

      var login = document.getElementById("login");
      var app = document.getElementById("app");
      var ordersEl = document.getElementById("orders");
      var summaryEl = document.getElementById("summary");
      var loginError = document.getElementById("loginError");
      var searchInput = document.getElementById("searchInput");
      var statusTabs = document.getElementById("statusTabs");
      var langBtn = document.getElementById("langBtn");

      var copy = {
        en: {
          loginTitle: "ESNTLS Supplier",
          loginSub: "Enter the supplier access token to view orders.",
          tokenPlaceholder: "Access token",
          loginBtn: "Open Orders",
          portalTitle: "ESNTLS Supplier Portal",
          loading: "Loading orders...",
          syncing: "Syncing Shopify orders...",
          syncBtn: "Sync Orders",
          logoutBtn: "Logout",
          langBtn: "\u4E2D\u6587",
          searchPlaceholder: "Search order, name, item, tracking",
          statusTabsLabel: "Order status",
          all: "All orders",
          unfulfilled: "Unfulfilled",
          open: "Open",
          partial: "Partial",
          fulfilled: "Fulfilled",
          unfulfilledOrders: "Unfulfilled orders",
          fulfilledOrders: "Fulfilled orders",
          selectedOrders: "Selected orders",
          failed: "Failed",
          empty: "Empty",
          noOrders: "No orders found.",
          tracking: "Tracking number",
          trackingPlaceholder: "Paste tracking number",
          courier: "Courier",
          courierPlaceholder: "Optional",
          save: "Save",
          saving: "Saving",
          qty: "Qty",
          noUpdate: "No Shopify update yet",
          tokenRejected: "Token not accepted.",
          addTracking: "Add a tracking number first.",
          summary: function (total, shown) { return total + " orders saved. " + shown + " shown."; }
        },
        zh: {
          loginTitle: "ESNTLS \u4F9B\u5E94\u5546",
          loginSub: "\u8BF7\u8F93\u5165\u4F9B\u5E94\u5546\u8BBF\u95EE\u53E3\u4EE4\u67E5\u770B\u8BA2\u5355\u3002",
          tokenPlaceholder: "\u8BBF\u95EE\u53E3\u4EE4",
          loginBtn: "\u6253\u5F00\u8BA2\u5355",
          portalTitle: "ESNTLS \u4F9B\u5E94\u5546\u540E\u53F0",
          loading: "\u6B63\u5728\u52A0\u8F7D\u8BA2\u5355...",
          syncing: "\u6B63\u5728\u540C\u6B65 Shopify \u8BA2\u5355...",
          syncBtn: "\u540C\u6B65\u8BA2\u5355",
          logoutBtn: "\u9000\u51FA",
          langBtn: "English",
          searchPlaceholder: "\u641C\u7D22\u8BA2\u5355\u3001\u59D3\u540D\u3001\u5546\u54C1\u3001\u7269\u6D41\u5355\u53F7",
          statusTabsLabel: "\u8BA2\u5355\u72B6\u6001",
          all: "\u5168\u90E8\u8BA2\u5355",
          unfulfilled: "\u672A\u5B8C\u6210",
          open: "\u5F85\u5904\u7406",
          partial: "\u90E8\u5206\u5B8C\u6210",
          fulfilled: "\u5DF2\u53D1\u8D27",
          unfulfilledOrders: "\u672A\u5B8C\u6210\u8BA2\u5355",
          fulfilledOrders: "\u5DF2\u5B8C\u6210\u8BA2\u5355",
          selectedOrders: "\u7B5B\u9009\u8BA2\u5355",
          failed: "\u5931\u8D25",
          empty: "\u7A7A\u8BA2\u5355",
          noOrders: "\u6CA1\u6709\u627E\u5230\u8BA2\u5355\u3002",
          tracking: "\u7269\u6D41\u5355\u53F7",
          trackingPlaceholder: "\u7C98\u8D34\u7269\u6D41\u5355\u53F7",
          courier: "\u5FEB\u9012\u516C\u53F8",
          courierPlaceholder: "\u53EF\u9009",
          save: "\u4FDD\u5B58",
          saving: "\u4FDD\u5B58\u4E2D",
          qty: "\u6570\u91CF",
          noUpdate: "\u5C1A\u672A\u66F4\u65B0 Shopify",
          tokenRejected: "\u8BBF\u95EE\u53E3\u4EE4\u9519\u8BEF\u3002",
          addTracking: "\u8BF7\u5148\u586B\u5199\u7269\u6D41\u5355\u53F7\u3002",
          summary: function (total, shown) { return "\u5DF2\u4FDD\u5B58 " + total + " \u4E2A\u8BA2\u5355\uFF0C\u5F53\u524D\u663E\u793A " + shown + " \u4E2A\u3002"; }
        }
      };

      function token() { return localStorage.getItem(TOKEN_KEY) || ""; }
      function currentLang() { return localStorage.getItem(LANG_KEY) === "zh" ? "zh" : "en"; }
      function t(key) { return (copy[currentLang()] && copy[currentLang()][key]) || copy.en[key] || key; }
      function setText(id, value) {
        var el = document.getElementById(id);
        if (el) el.textContent = value;
      }
      function updateStaticText() {
        var lang = currentLang();
        document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
        setText("loginTitle", t("loginTitle"));
        setText("loginSub", t("loginSub"));
        setText("loginBtn", t("loginBtn"));
        setText("portalTitle", t("portalTitle"));
        setText("syncBtn", t("syncBtn"));
        setText("logoutBtn", t("logoutBtn"));
        setText("langBtn", t("langBtn"));
        setText("statusUnfulfilled", t("unfulfilled"));
        setText("statusFulfilled", t("fulfilled"));
        statusTabs.setAttribute("aria-label", t("statusTabsLabel"));
        document.getElementById("tokenInput").placeholder = t("tokenPlaceholder");
        searchInput.placeholder = t("searchPlaceholder");
      }
      function updateStatusButtons() {
        statusTabs.querySelectorAll("[data-status]").forEach(function (button) {
          var active = button.getAttribute("data-status") === state.activeStatus;
          button.classList.toggle("active", active);
          button.setAttribute("aria-pressed", active ? "true" : "false");
        });
      }
      function statusLabel(value) {
        var key = String(value || "open").toLowerCase();
        return t(key) || value || t("open");
      }
      function escapeHtml(value) {
        return String(value || "").replace(/[&<>"']/g, function (char) {
          return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\\"": "&quot;", "'": "&#39;" })[char];
        });
      }
      function escapeAttr(value) { return escapeHtml(value); }
      function showApp() {
        login.classList.toggle("hidden", Boolean(token()));
        app.classList.toggle("hidden", !token());
      }
      async function api(path, options) {
        var response = await fetch("/supplier-portal-api/" + path, Object.assign({
          cache: "no-store",
          headers: { "X-Supplier-Portal-Token": token(), "Content-Type": "application/json" }
        }, options || {}));
        var data = await response.json().catch(function () { return {}; });
        if (!response.ok || data.error) throw new Error(data.error || "Request failed");
        return data;
      }
      function filteredOrders() {
        var q = (searchInput.value || "").toLowerCase().trim();
        var status = state.activeStatus;
        return state.orders.filter(function (order) {
          var orderStatus = String(order.status || "open").toLowerCase();
          if (status === "unfulfilled" && orderStatus === "fulfilled") return false;
          if (status === "fulfilled" && orderStatus !== "fulfilled") return false;
          if (!q) return true;
          return [
            order.businessName,
            order.orderName,
            (order.addressLines || []).join(" "),
            (order.items || []).map(function (item) {
              return [item.productName, item.option, item.trackingNumber].join(" ");
            }).join(" ")
          ].join(" ").toLowerCase().indexOf(q) !== -1;
        });
      }
      function sectionHtml(title, orders) {
        return '<section class="order-section">' +
          '<div class="section-head"><h2 class="section-title">' + escapeHtml(title) + '</h2><span class="section-count">' + orders.length + '</span></div>' +
          '<div class="section-orders">' + orders.map(renderOrder).join("") + '</div>' +
        '</section>';
      }
      function renderOrder(order) {
        var items = (order.items || []).map(function (item) {
          var productUrl = item.productPageUrl || "";
          var imgInner = item.imageUrl ? '<img class="photo" src="' + escapeAttr(item.imageUrl) + '" alt="">' : '<div class="photo"></div>';
          var img = imgInner;
          var title = '<div class="item-title">' + escapeHtml(item.productName) + '</div>';
          var meta = [item.option, item.quantity ? t("qty") + " " + item.quantity : ""].filter(Boolean).join(" / ");
          return '<div class="item" data-order-key="' + escapeAttr(order.key) + '" data-item-key="' + escapeAttr(item.itemKey) + '">' +
            img +
            '<div class="item-main">' +
              '<div>' + title + '<div class="item-meta">' + escapeHtml(meta) + '</div></div>' +
              (item.dispatchAddressLines && item.dispatchAddressLines.length ? '<div class="address">' + item.dispatchAddressLines.map(escapeHtml).join("<br>") + '</div>' : '') +
              (item.fastDelivery ? '<div class="status-line"><strong>' + escapeHtml(currentLang() === "zh" ? "ESNTLS \u53D1\u8D27 \xB7 \u4F9B\u5E94\u5546\u8BF7\u52FF\u53D1\u8D27" : "Fast delivery \xB7 ESNTLS ships \xB7 Do not dispatch") + '</strong></div>' : '<div class="tracking-grid">' +
                '<div class="field"><label>' + escapeHtml(t("tracking")) + '</label><input data-field="tracking" value="' + escapeAttr(item.trackingNumber || "") + '" placeholder="' + escapeAttr(t("trackingPlaceholder")) + '"></div>' +
                '<div class="field"><label>' + escapeHtml(t("courier")) + '</label><input data-field="courier" value="' + escapeAttr(item.courier || "") + '" placeholder="' + escapeAttr(t("courierPlaceholder")) + '"></div>' +
                '<button type="button" data-action="save">' + escapeHtml(t("save")) + '</button>' +
              '</div>') +
              '<div class="status-line">' + escapeHtml(item.shopifyUpdated || t("noUpdate")) + '</div>' +
            '</div>' +
          '</div>';
        }).join("");
        var businessName = order.businessName || "ESNTLS Club";
        var sub = [businessName, order.orderDate || ""].filter(Boolean).join(" / ");
        return '<article class="order">' +
          '<div class="order-head"><div><div class="order-title"><span class="business-badge">' + escapeHtml(businessName) + '</span><span>' + escapeHtml(order.orderName || "Order") + '</span></div><div class="sub">' + escapeHtml(sub) + '</div></div><span class="badge ' + escapeAttr(order.status || "open") + '">' + escapeHtml(statusLabel(order.status)) + '</span></div>' +
          '<div class="address">' + escapeHtml((order.addressLines || []).join("\\\\n")).replace(/\\\\n/g, "<br>") + '</div>' +
          '<div class="items">' + items + '</div>' +
        '</article>';
      }
      function render() {
        updateStaticText();
        updateStatusButtons();
        var orders = filteredOrders();
        summaryEl.textContent = t("summary")(state.orders.length, orders.length);
        if (!orders.length) {
          ordersEl.innerHTML = '<div class="empty">' + escapeHtml(t("noOrders")) + '</div>';
          return;
        }
        var sectionTitle = state.activeStatus === "fulfilled" ? t("fulfilledOrders") : t("unfulfilledOrders");
        ordersEl.innerHTML = sectionHtml(sectionTitle || t("selectedOrders"), orders);
      }
      async function loadOrders(sync) {
        if (!token()) { showApp(); return; }
        updateStaticText();
        summaryEl.textContent = sync ? t("syncing") : t("loading");
        try {
          var data = await api("orders?limit=300&_=" + Date.now() + (sync ? "&sync=1" : ""));
          state.orders = data.orders || [];
          showApp();
          render();
        } catch (error) {
          if (/unauthorized/i.test(error.message)) {
            localStorage.removeItem(TOKEN_KEY);
            loginError.textContent = t("tokenRejected");
            showApp();
          } else {
            summaryEl.textContent = error.message;
          }
        }
      }
      document.getElementById("loginForm").addEventListener("submit", function (event) {
        event.preventDefault();
        localStorage.setItem(TOKEN_KEY, document.getElementById("tokenInput").value.trim());
        loadOrders(false);
      });
      document.getElementById("logoutBtn").addEventListener("click", function () {
        localStorage.removeItem(TOKEN_KEY);
        showApp();
      });
      document.getElementById("syncBtn").addEventListener("click", function () { loadOrders(true); });
      langBtn.addEventListener("click", function () {
        localStorage.setItem(LANG_KEY, currentLang() === "zh" ? "en" : "zh");
        updateStaticText();
        render();
      });
      searchInput.addEventListener("input", render);
      statusTabs.addEventListener("click", function (event) {
        var button = event.target.closest("[data-status]");
        if (!button) return;
        state.activeStatus = button.getAttribute("data-status") || "unfulfilled";
        render();
      });
      ordersEl.addEventListener("click", async function (event) {
        var button = event.target.closest("[data-action='save']");
        if (!button) return;
        var item = button.closest(".item");
        var tracking = item.querySelector("[data-field='tracking']").value.trim();
        var courier = item.querySelector("[data-field='courier']").value.trim();
        if (!tracking) return alert(t("addTracking"));
        button.disabled = true;
        button.textContent = t("saving");
        try {
          await api("tracking", {
            method: "POST",
            body: JSON.stringify({
              orderKey: item.getAttribute("data-order-key"),
              itemKey: item.getAttribute("data-item-key"),
              trackingNumber: tracking,
              courier: courier
            })
          });
          await loadOrders(false);
        } catch (error) {
          alert(error.message);
          button.disabled = false;
          button.textContent = t("save");
        }
      });
      updateStaticText();
      showApp();
      loadOrders(false);
    })();
  <\/script>
</body>
</html>`])));
function constantTimeEqualBytes(a, b) {
  if (!a.length || !b.length) return false;
  let diff = a.length ^ b.length;
  const max = Math.max(a.length, b.length);
  for (let i = 0; i < max; i++) {
    const ai = i < a.length ? a[i] : 0;
    const bi = i < b.length ? b[i] : 0;
    diff |= ai ^ bi;
  }
  return diff === 0;
}
__name(constantTimeEqualBytes, "constantTimeEqualBytes");
__name2(constantTimeEqualBytes, "constantTimeEqualBytes");
async function verifyShopifyWebhookRequest(req, rawBody, env) {
  const secret = env.SHOPIFY_WEBHOOK_SECRET || env.SHOPIFY_CLIENT_SECRET || "";
  if (!secret) {
    return { ok: false, status: 500, error: "SHOPIFY_WEBHOOK_SECRET or SHOPIFY_CLIENT_SECRET is not configured" };
  }
  const supplied = req.headers.get("X-Shopify-Hmac-Sha256") || "";
  if (!supplied) return { ok: false, status: 401, error: "Missing Shopify HMAC" };
  const expected = base64ToBytes(await hmacSha256Base64(secret, rawBody));
  const actual = base64ToBytes(supplied);
  if (!constantTimeEqualBytes(expected, actual)) {
    return { ok: false, status: 401, error: "Invalid Shopify HMAC" };
  }
  return { ok: true };
}
__name(verifyShopifyWebhookRequest, "verifyShopifyWebhookRequest");
__name2(verifyShopifyWebhookRequest, "verifyShopifyWebhookRequest");
async function handleShopifyOrderWebhook(req, env, ctx) {
  const rawBody = await req.arrayBuffer();
  const verification = await verifyShopifyWebhookRequest(req, rawBody, env);
  if (!verification.ok) return json({ error: verification.error }, verification.status);
  let order;
  try {
    order = JSON.parse(new TextDecoder().decode(rawBody));
  } catch {
    return json({ error: "Invalid Shopify webhook JSON" }, 400);
  }
  const deliveryId = req.headers.get("X-Shopify-Webhook-Id") || "";
  ctx.waitUntil(
    processSupplierOrderWebhook(env, order, {
      deliveryId,
      source: "shopify-orders-create-webhook",
      force: false,
      dryRun: false
    }).catch((error) => logSupplierOrderError(env, order, error, { deliveryId, source: "shopify-orders-create-webhook" }))
  );
  return json({ ok: true, accepted: true, orderName: shopifyOrderDisplayName(order) || null }, 202);
}
__name(handleShopifyOrderWebhook, "handleShopifyOrderWebhook");
__name2(handleShopifyOrderWebhook, "handleShopifyOrderWebhook");
function shopifyProductWebhookImage(product) {
  const candidates = [
    product?.image,
    product?.featured_image,
    Array.isArray(product?.images) ? product.images[0] : null
  ];
  for (const candidate of candidates) {
    const value = safeMessageLine(candidate?.src || candidate?.url || candidate);
    if (value) return value;
  }
  return "";
}
__name(shopifyProductWebhookImage, "shopifyProductWebhookImage");
__name2(shopifyProductWebhookImage, "shopifyProductWebhookImage");
async function syncShopifyProductToSupplierPortal(env, product) {
  if (!env.BUCKET) throw new Error("BUCKET binding is not configured");
  const productId = normalizeShopifyNumericId(product?.admin_graphql_api_id || product?.id);
  if (!productId) throw new Error("Shopify product webhook is missing a product id");
  const productName = safeMessageLine(product?.title);
  const imageUrl = shopifyProductWebhookImage(product);
  const syncedAt = (/* @__PURE__ */ new Date()).toISOString();
  let cursor = void 0;
  let scannedOrders = 0;
  let updatedOrders = 0;
  let updatedItems = 0;
  do {
    const listed = await env.BUCKET.list({ prefix: SUPPLIER_PORTAL_ORDER_ROOT, limit: 1e3, cursor });
    for (const object of listed.objects || []) {
      const stored = await env.BUCKET.get(object.key);
      if (!stored) continue;
      let order;
      try {
        order = JSON.parse(await stored.text());
      } catch {
        continue;
      }
      scannedOrders++;
      let changed = false;
      const items = (Array.isArray(order.items) ? order.items : []).map((item) => {
        if (normalizeShopifyNumericId(item?.shopifyProductId) !== productId) return item;
        const next = {
          ...item,
          productName: productName || item.productName || "",
          imageUrl: imageUrl || item.imageUrl || "",
          shopifyProductSyncedAt: syncedAt
        };
        if (next.productName !== item.productName || next.imageUrl !== item.imageUrl || next.shopifyProductSyncedAt !== item.shopifyProductSyncedAt) {
          changed = true;
          updatedItems++;
        }
        return next;
      });
      if (!changed) continue;
      await writeSupplierPortalOrder(env, {
        ...order,
        key: object.key,
        items,
        lastShopifyProductSyncAt: syncedAt
      });
      updatedOrders++;
    }
    cursor = listed.truncated ? listed.cursor : void 0;
  } while (cursor);
  return { ok: true, productId, productName, imageUrl, scannedOrders, updatedOrders, updatedItems, syncedAt };
}
__name(syncShopifyProductToSupplierPortal, "syncShopifyProductToSupplierPortal");
__name2(syncShopifyProductToSupplierPortal, "syncShopifyProductToSupplierPortal");
async function handleShopifyProductWebhook(req, env, ctx) {
  const rawBody = await req.arrayBuffer();
  const verification = await verifyShopifyWebhookRequest(req, rawBody, env);
  if (!verification.ok) return json({ error: verification.error }, verification.status);
  let product;
  try {
    product = JSON.parse(new TextDecoder().decode(rawBody));
  } catch {
    return json({ error: "Invalid Shopify webhook JSON" }, 400);
  }
  const productId = normalizeShopifyNumericId(product?.admin_graphql_api_id || product?.id);
  ctx.waitUntil(syncShopifyProductToSupplierPortal(env, product).catch((error) => {
    console.error("supplier_portal_product_sync_failed", { productId, error: error.message });
  }));
  return json({ ok: true, accepted: true, productId: productId || null }, 202);
}
__name(handleShopifyProductWebhook, "handleShopifyProductWebhook");
__name2(handleShopifyProductWebhook, "handleShopifyProductWebhook");
async function processSupplierOrderWebhook(env, order, options = {}) {
  if (!env.BUCKET) throw new Error("BUCKET binding is not configured");
  const key = supplierOrderLogKey(order, options.deliveryId);
  if (!options.force) {
    const existing = await env.BUCKET.get(key);
    if (existing) {
      return { ok: true, status: "skipped", reason: "Order already processed", key };
    }
  }
  const built = await buildSupplierSheetRows(env, order);
  const baseRecord = {
    orderId: shopifyOrderId(order),
    orderName: shopifyOrderDisplayName(order),
    source: options.source || "manual",
    deliveryId: options.deliveryId || "",
    rowCount: built.rows.length,
    excludedLineItems: built.excludedLineItems,
    unresolvedLineItems: built.unresolvedLineItems,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  if (!built.rows.length) {
    if (options.dryRun !== false) {
      return {
        ok: true,
        status: "skipped",
        reason: "No supplier line items after exclusions",
        key,
        orderName: baseRecord.orderName,
        rowCount: 0,
        excludedLineItems: built.excludedLineItems,
        unresolvedLineItems: built.unresolvedLineItems
      };
    }
    if (shopifyLineItems(order).some(fastParkaSourceId)) {
      const portal2 = await upsertSupplierPortalOrder(env, order, { source: options.source || "shopify" });
      if (portal2.status === "created" || portal2.status === "updated") {
        await writeSupplierOrderLog(env, key, { ...baseRecord, status: "recorded", portal: portal2 });
        return { ok: true, status: "recorded", orderName: baseRecord.orderName, portal: portal2 };
      }
    }
    await writeSupplierOrderLog(env, key, { ...baseRecord, status: "skipped", reason: "No supplier line items after exclusions" });
    return { ok: true, status: "skipped", reason: "No supplier line items after exclusions", key };
  }
  if (options.dryRun !== false) {
    return {
      ok: true,
      status: "dry-run",
      key,
      orderName: baseRecord.orderName,
      rowCount: built.rows.length,
      rows: built.rows,
      excludedLineItems: built.excludedLineItems,
      unresolvedLineItems: built.unresolvedLineItems
    };
  }
  const portal = await upsertSupplierPortalOrder(env, order, {
    source: options.source || "supplier-order-webhook"
  }).catch((error) => ({ status: "error", error: error.message }));
  const sheet = supplierSheetConfigured(env) ? await appendRowsToSupplierGoogleSheet(env, built.rows).catch((error) => ({ status: "error", error: error.message })) : {
    status: "not_configured",
    reason: "Set GOOGLE_SUPPLIER_SHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, and GOOGLE_PRIVATE_KEY"
  };
  const whatsapp = supplierWhatsappEnabled(env) ? await sendShopifyOrderToWhatsApp(env, order, {
    deliveryId: options.deliveryId,
    source: options.source || "supplier-order-webhook",
    dryRun: false,
    force: true
  }) : { status: "disabled" };
  const status = sheet.status === "appended" || portal.status === "created" || portal.status === "updated" ? "recorded" : "not_configured";
  await writeSupplierOrderLog(env, key, {
    ...baseRecord,
    status,
    portal,
    sheet,
    whatsapp,
    appendedAt: sheet.status === "appended" ? (/* @__PURE__ */ new Date()).toISOString() : ""
  });
  return {
    ok: status === "recorded",
    status,
    key,
    orderName: baseRecord.orderName,
    rowCount: built.rows.length,
    portal,
    sheet,
    whatsapp,
    excludedLineItems: built.excludedLineItems,
    unresolvedLineItems: built.unresolvedLineItems
  };
}
__name(processSupplierOrderWebhook, "processSupplierOrderWebhook");
__name2(processSupplierOrderWebhook, "processSupplierOrderWebhook");
function clampInteger(value, fallback, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(min, Math.min(max, Math.trunc(number)));
}
__name(clampInteger, "clampInteger");
__name2(clampInteger, "clampInteger");
function orderNameNumber(order) {
  const match = String(order?.name || order?.order_number || order?.number || "").match(/\d+/);
  return match ? Number(match[0]) : 0;
}
__name(orderNameNumber, "orderNameNumber");
__name2(orderNameNumber, "orderNameNumber");
function graphOrderLineItemToWebhookLineItem(lineItem) {
  const variant = lineItem?.variant || {};
  const product = lineItem?.product || variant.product || {};
  const imageUrl = safeMessageLine(lineItem?.image?.url);
  return {
    admin_graphql_api_id: lineItem?.id || "",
    id: lineItem?.id || "",
    title: lineItem?.title || lineItem?.name || "",
    name: lineItem?.name || lineItem?.title || "",
    sku: lineItem?.sku || variant.sku || "",
    quantity: lineItem?.quantity,
    current_quantity: lineItem?.currentQuantity,
    discountedTotalAmount: lineItem?.discountedTotalSet?.shopMoney?.amount,
    variant_title: lineItem?.variantTitle || variant.title || "",
    product_id: product.id || "",
    variant_id: variant.id || "",
    image: imageUrl ? { src: imageUrl, url: imageUrl } : void 0,
    product,
    variant,
    selectedOptions: variant.selectedOptions || [],
    properties: Array.isArray(lineItem?.customAttributes) ? lineItem.customAttributes.map((attribute) => ({
      name: attribute?.key || "",
      value: attribute?.value || ""
    })) : []
  };
}
__name(graphOrderLineItemToWebhookLineItem, "graphOrderLineItemToWebhookLineItem");
__name2(graphOrderLineItemToWebhookLineItem, "graphOrderLineItemToWebhookLineItem");
function graphOrderToWebhookOrder(order) {
  const shipping = order?.shippingAddress || {};
  return {
    admin_graphql_api_id: order?.id || "",
    id: order?.id || "",
    name: order?.name || "",
    created_at: order?.createdAt || "",
    financial_status: order?.displayFinancialStatus || "",
    cancelled_at: order?.cancelledAt || "",
    fulfillments: order?.fulfillments || [],
    fulfillment_status: order?.displayFulfillmentStatus || "",
    current_subtotal_price: order?.currentSubtotalPriceSet?.shopMoney?.amount || "0",
    shipping_address: {
      name: shipping.name || "",
      address1: shipping.address1 || "",
      address2: shipping.address2 || "",
      city: shipping.city || "",
      province: shipping.province || "",
      country: shipping.country || "",
      zip: shipping.zip || ""
    },
    shipping_lines: order?.shippingLines?.nodes || [],
    line_items: (order?.lineItems?.nodes || []).map(graphOrderLineItemToWebhookLineItem)
  };
}
__name(graphOrderToWebhookOrder, "graphOrderToWebhookOrder");
__name2(graphOrderToWebhookOrder, "graphOrderToWebhookOrder");
function supplierSyncSkipsOrder(order, options) {
  const orderNumber = orderNameNumber(order);
  if (options.afterOrderNumber && orderNumber && orderNumber <= options.afterOrderNumber) {
    return `At or before #${options.afterOrderNumber}`;
  }
  if (!options.includeUnpaid && String(order?.displayFinancialStatus || "").toUpperCase() !== "PAID") {
    return `Financial status ${order?.displayFinancialStatus || "unknown"}`;
  }
  if (order?.cancelledAt) return "Cancelled";
  if (!options.includeFulfilled && String(order?.displayFulfillmentStatus || "").toUpperCase() === "FULFILLED" && !shopifyLineItems(order).some(fastParkaSourceId)) {
    return "Already fulfilled";
  }
  if (!order?.shippingAddress) return "Missing shipping address";
  return "";
}
__name(supplierSyncSkipsOrder, "supplierSyncSkipsOrder");
__name2(supplierSyncSkipsOrder, "supplierSyncSkipsOrder");
async function syncRecentSupplierOrdersToSheet(env, requestBody = {}) {
  const first = clampInteger(requestBody.first, 50, 1, 50);
  const afterOrderNumber = clampInteger(requestBody.afterOrderNumber, 0, 0, 999999999);
  const options = {
    afterOrderNumber,
    includeFulfilled: requestBody.includeFulfilled === true,
    includeUnpaid: requestBody.includeUnpaid === true
  };
  const dryRun = requestBody.dryRun !== false;
  const force = requestBody.force === true;
  const query = safeMessageLine(requestBody.query || "");
  const data = await shopifyGraphql(env, RECENT_SUPPLIER_ORDERS_QUERY, { first, query });
  const nodes = data?.orders?.nodes || [];
  const skippedOrders = [];
  const candidates = [];
  for (const order of nodes) {
    const reason = supplierSyncSkipsOrder(order, options);
    if (reason) {
      skippedOrders.push({ orderName: order?.name || "", reason });
      continue;
    }
    candidates.push(order);
  }
  candidates.sort((a, b) => orderNameNumber(a) - orderNameNumber(b));
  const results = [];
  for (const order of candidates) {
    const supplierOrder = graphOrderToWebhookOrder(order);
    const result = await processSupplierOrderWebhook(env, supplierOrder, {
      dryRun,
      force,
      source: "admin-supplier-sheet-sync"
    });
    results.push({
      orderName: result.orderName || supplierOrder.name,
      status: result.status,
      rowCount: result.rowCount || 0,
      key: result.key,
      excludedLineItems: result.excludedLineItems || [],
      unresolvedLineItems: result.unresolvedLineItems || []
    });
  }
  return {
    ok: true,
    dryRun,
    first,
    query,
    afterOrderNumber,
    fetched: nodes.length,
    considered: candidates.length,
    appendedOrders: results.filter((result) => result.status === "appended").length,
    appendedRows: results.reduce((total, result) => total + (result.status === "appended" ? Number(result.rowCount || 0) : 0), 0),
    skippedOrders,
    results
  };
}
__name(syncRecentSupplierOrdersToSheet, "syncRecentSupplierOrdersToSheet");
__name2(syncRecentSupplierOrdersToSheet, "syncRecentSupplierOrdersToSheet");
function supplierPortalSyncEnabled(env) {
  return !/^false$/i.test(String(env.SUPPLIER_PORTAL_SYNC_ENABLED || "true").trim());
}
__name(supplierPortalSyncEnabled, "supplierPortalSyncEnabled");
__name2(supplierPortalSyncEnabled, "supplierPortalSyncEnabled");
async function acquireSupplierPortalSyncLock(env, source = "manual") {
  if (!env.BUCKET) return { ok: true, runId: crypto.randomUUID(), release: /* @__PURE__ */ __name2(async () => {
  }, "release") };
  const now = Date.now();
  const existing = await env.BUCKET.get(SUPPLIER_PORTAL_SYNC_LOCK_KEY);
  if (existing) {
    try {
      const lock = JSON.parse(await existing.text());
      if (lock.startedAt && now - Number(lock.startedAt) < 90 * 1e3) {
        return { ok: false, reason: "Supplier portal sync is already running", lock };
      }
    } catch {
    }
  }
  const runId = crypto.randomUUID();
  await env.BUCKET.put(SUPPLIER_PORTAL_SYNC_LOCK_KEY, JSON.stringify({
    runId,
    source,
    startedAt: now,
    startedAtIso: new Date(now).toISOString()
  }, null, 2), { httpMetadata: { contentType: JSON_CONTENT_TYPE } });
  return {
    ok: true,
    runId,
    release: /* @__PURE__ */ __name2(async () => {
      try {
        const current = await env.BUCKET.get(SUPPLIER_PORTAL_SYNC_LOCK_KEY);
        if (!current) return;
        const lock = JSON.parse(await current.text());
        if (lock.runId === runId) await env.BUCKET.delete(SUPPLIER_PORTAL_SYNC_LOCK_KEY);
      } catch {
      }
    }, "release")
  };
}
__name(acquireSupplierPortalSyncLock, "acquireSupplierPortalSyncLock");
__name2(acquireSupplierPortalSyncLock, "acquireSupplierPortalSyncLock");
async function writeSupplierPortalSyncLog(env, record) {
  if (!env.BUCKET) return;
  const stamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-");
  const key = `${SUPPLIER_PORTAL_SYNC_ROOT}${stamp}-${crypto.randomUUID()}.json`;
  try {
    await env.BUCKET.put(key, JSON.stringify(record, null, 2), {
      httpMetadata: { contentType: JSON_CONTENT_TYPE }
    });
  } catch (error) {
    console.error("supplier_portal_sync_log_failed", error);
  }
}
__name(writeSupplierPortalSyncLog, "writeSupplierPortalSyncLog");
__name2(writeSupplierPortalSyncLog, "writeSupplierPortalSyncLog");
async function runSupplierPortalRecentOrderSync(env, requestBody = {}) {
  if (!env.BUCKET) throw new Error("BUCKET binding is not configured");
  const first = clampInteger(requestBody.first || env.SUPPLIER_PORTAL_SYNC_FIRST, 50, 1, 50);
  const afterOrderNumber = clampInteger(requestBody.afterOrderNumber, 0, 0, 999999999);
  const query = safeMessageLine(requestBody.query || env.SUPPLIER_PORTAL_SYNC_QUERY || "financial_status:paid");
  const dryRun = requestBody.dryRun === true;
  const options = {
    afterOrderNumber,
    includeFulfilled: requestBody.includeFulfilled === true,
    includeUnpaid: requestBody.includeUnpaid === true
  };
  const productsPayload = await readProductsPayload(env).catch(() => ({ list: [] }));
  const products = (productsPayload.list || []).map((raw) => {
    const normalized = normalizeStoredProduct(raw);
    return { ...normalized, raw };
  });
  const data = await shopifyGraphql(env, RECENT_SUPPLIER_ORDERS_QUERY, { first, query });
  const nodes = data?.orders?.nodes || [];
  const results = [];
  const skippedOrders = [];
  for (const order of nodes) {
    const reason = supplierSyncSkipsOrder(order, options);
    if (reason) {
      skippedOrders.push({ orderName: order?.name || "", reason });
      continue;
    }
    if (shopifyLineItems(order).some(fastParkaSourceId)) {
      const shipment = await shopifyGraphql(env, `query FastParkaShipments($id: ID!) {
        order(id: $id) { fulfillments(first: 15) {
          status
          fulfillmentLineItems(first: 40) { nodes { quantity lineItem { id } } }
        } }
      }`, { id: order.id });
      order.fulfillments = shipment.order?.fulfillments || [];
    }
    const supplierOrder = graphOrderToWebhookOrder(order);
    if (dryRun) {
      const portalOrder = await buildSupplierPortalOrder(env, supplierOrder, products);
      results.push({
        orderName: portalOrder.orderName,
        status: portalOrder.items.length ? "ready" : "skipped",
        itemCount: portalOrder.items.length,
        excludedLineItems: portalOrder.excludedLineItems
      });
      continue;
    }
    results.push(await upsertSupplierPortalOrder(env, supplierOrder, {
      products,
      source: requestBody.source || "supplier-portal-poll"
    }));
  }
  const summary = {
    ok: true,
    status: dryRun ? "dry-run" : "complete",
    dryRun,
    first,
    query,
    fetched: nodes.length,
    syncedOrders: results.filter((result) => result.status === "created" || result.status === "updated").length,
    skippedOrders,
    results,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  await writeSupplierPortalSyncLog(env, {
    ...summary,
    results: results.map((result) => ({
      orderName: result.orderName,
      status: result.status,
      itemCount: result.itemCount || 0,
      reason: result.reason || ""
    }))
  });
  return summary;
}
__name(runSupplierPortalRecentOrderSync, "runSupplierPortalRecentOrderSync");
__name2(runSupplierPortalRecentOrderSync, "runSupplierPortalRecentOrderSync");
async function syncRecentSupplierOrdersToPortal(env, requestBody = {}) {
  const dryRun = requestBody.dryRun === true;
  let lock = null;
  if (!dryRun) {
    lock = await acquireSupplierPortalSyncLock(env, requestBody.source || "manual");
    if (!lock.ok) {
      return { ok: true, status: "skipped", reason: lock.reason || "Supplier portal sync is already running" };
    }
  }
  try {
    return await runSupplierPortalRecentOrderSync(env, requestBody);
  } finally {
    if (lock?.release) await lock.release();
  }
}
__name(syncRecentSupplierOrdersToPortal, "syncRecentSupplierOrdersToPortal");
__name2(syncRecentSupplierOrdersToPortal, "syncRecentSupplierOrdersToPortal");
function xclusivelineSupplierEnabled(env) {
  if (!safeMessageLine(env.XCLUSIVELINE_SUPPLIER_ORDERS_URL)) return false;
  return !/^false$/i.test(String(env.XCLUSIVELINE_SUPPLIER_ENABLED || "true").trim());
}
__name(xclusivelineSupplierEnabled, "xclusivelineSupplierEnabled");
__name2(xclusivelineSupplierEnabled, "xclusivelineSupplierEnabled");
function xclusivelineSupplierHeaders(env, includeJson = false) {
  const token = safeMessageLine(env.XCLUSIVELINE_SUPPLIER_SERVICE_TOKEN);
  if (!token) throw new Error("XCLUSIVELINE_SUPPLIER_SERVICE_TOKEN is not configured");
  return {
    ...includeJson ? { "Content-Type": JSON_CONTENT_TYPE } : {},
    "Accept": JSON_CONTENT_TYPE,
    "X-Supplier-Service-Token": token
  };
}
__name(xclusivelineSupplierHeaders, "xclusivelineSupplierHeaders");
__name2(xclusivelineSupplierHeaders, "xclusivelineSupplierHeaders");
function xclusivelineSupplierOrdersUrl(env, requestBody = {}) {
  const base = safeMessageLine(env.XCLUSIVELINE_SUPPLIER_ORDERS_URL);
  if (!base) throw new Error("XCLUSIVELINE_SUPPLIER_ORDERS_URL is not configured");
  const url = new URL(base);
  const first = clampInteger(
    requestBody.xclusivelineFirst || requestBody.externalFirst || requestBody.first || env.XCLUSIVELINE_SUPPLIER_SYNC_FIRST || env.SUPPLIER_PORTAL_SYNC_FIRST,
    50,
    1,
    50
  );
  url.searchParams.set("first", String(first));
  const query = safeMessageLine(requestBody.xclusivelineQuery || requestBody.externalQuery || env.XCLUSIVELINE_SUPPLIER_SYNC_QUERY || "financial_status:paid");
  if (query) url.searchParams.set("query", query);
  if (requestBody.includeFulfilled === true) url.searchParams.set("includeFulfilled", "true");
  if (requestBody.includeUnpaid === true) url.searchParams.set("includeUnpaid", "true");
  return url;
}
__name(xclusivelineSupplierOrdersUrl, "xclusivelineSupplierOrdersUrl");
__name2(xclusivelineSupplierOrdersUrl, "xclusivelineSupplierOrdersUrl");
function supplierPortalExternalOrderNumber(order) {
  const numeric = Number(order?.orderNumber);
  if (Number.isFinite(numeric) && numeric > 0) return numeric;
  const match = safeMessageLine(order?.orderName || order?.name).match(/\d+/);
  return match ? Number(match[0]) : 0;
}
__name(supplierPortalExternalOrderNumber, "supplierPortalExternalOrderNumber");
__name2(supplierPortalExternalOrderNumber, "supplierPortalExternalOrderNumber");
function normalizeExternalSupplierPortalItem(item, index, businessId, orderName) {
  const itemKey = safeMessageLine(item?.itemKey) || slugify([businessId, orderName, item?.productName || item?.name || "item", item?.option || "", index + 1].join("-")) || `item-${index + 1}`;
  return {
    itemKey,
    sourceProductId: safeMessageLine(item?.sourceProductId || item?.productId || item?.id),
    productName: safeMessageLine(item?.productName || item?.name || item?.title || "Unknown item"),
    option: safeMessageLine(item?.option || item?.variantTitle || item?.variant_title),
    quantity: Math.max(1, Number(item?.quantity || 1)),
    imageUrl: safeMessageLine(item?.imageUrl || item?.image || item?.image_url),
    productPageUrl: "",
    shopifyLineItemId: safeMessageLine(item?.shopifyLineItemId || item?.lineItemId),
    shopifyProductId: safeMessageLine(item?.shopifyProductId || item?.productShopifyId),
    shopifyVariantId: safeMessageLine(item?.shopifyVariantId || item?.variantShopifyId),
    supplierStatus: safeMessageLine(item?.supplierStatus || "New"),
    trackingNumber: safeMessageLine(item?.trackingNumber),
    courier: safeMessageLine(item?.courier),
    supplierNotes: safeMessageLine(item?.supplierNotes),
    shopifyUpdated: safeMessageLine(item?.shopifyUpdated || "No"),
    shopifyFulfillmentId: safeMessageLine(item?.shopifyFulfillmentId),
    trackingUpdatedAt: safeMessageLine(item?.trackingUpdatedAt)
  };
}
__name(normalizeExternalSupplierPortalItem, "normalizeExternalSupplierPortalItem");
__name2(normalizeExternalSupplierPortalItem, "normalizeExternalSupplierPortalItem");
function normalizeExternalSupplierPortalOrder(order, source = {}) {
  const businessId = supplierPortalBusinessId(order?.businessId || source.businessId || "external");
  const businessName = safeMessageLine(order?.businessName || source.businessName || businessId.toUpperCase());
  const orderName = safeMessageLine(order?.orderName || order?.name || order?.order_number || order?.id);
  const shipping = order?.shipping || {};
  const normalizedShipping = {
    name: safeMessageLine(shipping.name),
    address1: safeMessageLine(shipping.address1),
    address2: safeMessageLine(shipping.address2),
    city: safeMessageLine(shipping.city),
    province: safeMessageLine(shipping.province),
    postcode: safeMessageLine(shipping.postcode || shipping.zip || shipping.postal_code),
    country: safeMessageLine(shipping.country)
  };
  const addressLines = Array.isArray(order?.addressLines) && order.addressLines.length ? order.addressLines.map(safeMessageLine).filter(Boolean) : supplierPortalAddressLines(normalizedShipping);
  const items = (Array.isArray(order?.items) ? order.items : []).map((item, index) => {
    return normalizeExternalSupplierPortalItem(item, index, businessId, orderName);
  });
  return {
    key: supplierPortalOrderKey(orderName, businessId),
    businessId,
    businessName,
    orderId: safeMessageLine(order?.orderId || order?.id),
    orderName,
    orderNumber: supplierPortalExternalOrderNumber({ ...order, orderName }),
    orderDate: safeMessageLine(order?.orderDate || order?.createdAt || order?.created_at || (/* @__PURE__ */ new Date()).toISOString()),
    salesTotal: Number(order?.salesTotal || order?.subtotal || order?.current_subtotal_price || order?.total || 0) || 0,
    shipping: normalizedShipping,
    addressLines,
    items,
    status: supplierPortalOrderStatus(items),
    excludedLineItems: Array.isArray(order?.excludedLineItems) ? order.excludedLineItems.map(safeMessageLine).filter(Boolean) : [],
    unresolvedLineItems: Array.isArray(order?.unresolvedLineItems) ? order.unresolvedLineItems.map(safeMessageLine).filter(Boolean) : [],
    sourceUpdatedAt: safeMessageLine(order?.sourceUpdatedAt || (/* @__PURE__ */ new Date()).toISOString())
  };
}
__name(normalizeExternalSupplierPortalOrder, "normalizeExternalSupplierPortalOrder");
__name2(normalizeExternalSupplierPortalOrder, "normalizeExternalSupplierPortalOrder");
async function syncXclusivelineSupplierOrdersToPortal(env, requestBody = {}) {
  if (!xclusivelineSupplierEnabled(env)) {
    return {
      ok: true,
      status: "disabled",
      businessId: "xclusiveline",
      reason: "XCLUSIVELINE supplier sync is not configured"
    };
  }
  const dryRun = requestBody.dryRun === true;
  const requestUrl = xclusivelineSupplierOrdersUrl(env, requestBody);
  const request = new Request(requestUrl.toString(), {
    headers: xclusivelineSupplierHeaders(env)
  });
  const response = env.XCLUSIVELINE_SUPPLIER_WORKER && typeof env.XCLUSIVELINE_SUPPLIER_WORKER.fetch === "function" ? await env.XCLUSIVELINE_SUPPLIER_WORKER.fetch(request) : await fetch(request);
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.error) {
    throw new Error(data.error || `XCLUSIVELINE supplier sync failed: ${response.status} at ${requestUrl.origin}${requestUrl.pathname}`);
  }
  const results = [];
  const skippedOrders = Array.isArray(data.skippedOrders) ? data.skippedOrders : [];
  for (const externalOrder of Array.isArray(data.orders) ? data.orders : []) {
    const incoming = await applySupplierPortalHiddenItems(env, normalizeExternalSupplierPortalOrder(externalOrder, {
      businessId: data.businessId || "xclusiveline",
      businessName: data.businessName || "XCLUSIVELINE"
    }));
    if (!incoming.items.length) {
      results.push({
        businessId: incoming.businessId,
        businessName: incoming.businessName,
        orderName: incoming.orderName,
        status: "skipped",
        reason: "No supplier portal items after exclusions"
      });
      continue;
    }
    if (dryRun) {
      results.push({
        businessId: incoming.businessId,
        businessName: incoming.businessName,
        orderName: incoming.orderName,
        status: "ready",
        itemCount: incoming.items.length,
        key: incoming.key
      });
      continue;
    }
    const existing = await readSupplierPortalOrder(env, incoming.key);
    const merged = mergeSupplierPortalOrder(existing, incoming);
    merged.source = "xclusiveline-supplier-api";
    merged.externalSyncedAt = (/* @__PURE__ */ new Date()).toISOString();
    const saved = await writeSupplierPortalOrder(env, merged);
    results.push({
      businessId: saved.businessId,
      businessName: saved.businessName,
      orderName: saved.orderName,
      status: existing ? "updated" : "created",
      itemCount: saved.items.length,
      key: saved.key
    });
  }
  return {
    ok: true,
    status: dryRun ? "dry-run" : "complete",
    dryRun,
    businessId: data.businessId || "xclusiveline",
    businessName: data.businessName || "XCLUSIVELINE",
    fetched: data.fetched || data.orders?.length || 0,
    syncedOrders: results.filter((result) => result.status === "created" || result.status === "updated").length,
    skippedOrders,
    results,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
__name(syncXclusivelineSupplierOrdersToPortal, "syncXclusivelineSupplierOrdersToPortal");
__name2(syncXclusivelineSupplierOrdersToPortal, "syncXclusivelineSupplierOrdersToPortal");
var WIX_SUPPLIER_START_AT = "2026-10-15T19:44:06.000Z";
function wixSupplierOrderEligible(order) {
  const created = Date.parse(order?.createdDate || "");
  return Number.isFinite(created) && created >= Date.parse(WIX_SUPPLIER_START_AT) && order.status === "APPROVED" && order.paymentStatus === "PAID" && !order.imported && !order.channelInfo?.externalOrderId;
}
__name(wixSupplierOrderEligible, "wixSupplierOrderEligible");
async function wixSupplierApi(env, path, body) {
  const response = await fetch("https://www.wixapis.com" + path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: env.WIX_API_TOKEN, "wix-site-id": env.WIX_SITE_ID, "Content-Type": "application/json" },
    ...body ? { body: JSON.stringify(body) } : {},
    signal: AbortSignal.timeout(15e3)
  });
  if (!response.ok) throw new Error("Wix orders API returned " + response.status);
  return response.json();
}
__name(wixSupplierApi, "wixSupplierApi");
function buildWixSupplierPortalOrder(order, products) {
  const recipient = order.recipientInfo || order.shippingInfo?.logistics?.shippingDestination || {};
  const address = recipient.address || {};
  const contact = recipient.contactDetails || {};
  const items = (order.lineItems || []).map((line) => {
    const wixId = String(line.catalogReference?.catalogItemId || "");
    const product = products.find((p) => wixId && [p.wixProductId, p.wixBackupProductId, p.wixBackupPlaceholder?.id].some((id) => String(id || "") === wixId));
    const options = line.catalogReference?.options?.options || {};
    const option = Object.entries(options).map(([name2, value]) => name2 + ": " + String(value)).join(" / ");
    const fulfilled = order.fulfillmentStatus === "FULFILLED";
    return {
      itemKey: "wix-" + safeMessageLine(line.id),
      sourceProductId: product ? String(product.id) : "wix-" + wixId,
      productName: product?.name || line.productName?.original || "Unknown item",
      option,
      quantity: Number(line.quantity || 1),
      imageUrl: line.image?.url || product?.images?.[0] || "",
      productPageUrl: "",
      wixLineItemId: safeMessageLine(line.id),
      wixProductId: wixId,
      supplierStatus: fulfilled ? "Already fulfilled" : "New",
      shopifyUpdated: fulfilled ? "Already fulfilled in Wix" : "No",
      trackingNumber: "",
      courier: "",
      supplierNotes: ""
    };
  });
  const shipping = {
    name: [contact.firstName, contact.lastName].filter(Boolean).join(" "),
    address1: address.addressLine || [address.streetAddress?.number, address.streetAddress?.name].filter(Boolean).join(" "),
    address2: address.addressLine2 || "",
    city: address.city || "",
    province: address.subdivisionFullname || address.subdivision || "",
    postcode: address.postalCode || "",
    country: address.countryFullname || address.country || ""
  };
  if (!shipping.name && !shipping.address1) throw new Error("Wix order has no delivery address");
  const name = "#" + order.number;
  return {
    key: supplierPortalOrderKey(order.id, "esntls-wix"),
    businessId: "esntls-wix",
    businessName: "ESNTLS \xB7 Wix",
    orderId: order.id,
    orderName: name,
    orderNumber: Number(order.number),
    orderDate: order.createdDate,
    salesTotal: Number(order.priceSummary?.total?.amount || 0),
    currency: order.currency,
    shipping,
    addressLines: supplierPortalAddressLines(shipping),
    items,
    status: supplierPortalOrderStatus(items),
    source: "wix",
    sourceUpdatedAt: order.updatedDate,
    excludedLineItems: [],
    unresolvedLineItems: []
  };
}
__name(buildWixSupplierPortalOrder, "buildWixSupplierPortalOrder");
async function syncWixSupplierOrdersToPortal(env, requestBody = {}) {
  if (!env.WIX_API_TOKEN || !env.WIX_SITE_ID) return { ok: true, businessId: "esntls-wix", status: "not_configured", reason: "Wix API credentials are not configured", syncedOrders: 0 };
  const products = (await readProductsPayload(env)).list;
  const results = [];
  let cursor;
  do {
    const search = cursor ? { cursorPaging: { limit: 100, cursor } } : {
      filter: { createdDate: { $gte: WIX_SUPPLIER_START_AT } },
      sort: [{ fieldName: "createdDate", order: "DESC" }],
      cursorPaging: { limit: 100 }
    };
    const data = await wixSupplierApi(env, "/ecom/v1/orders/search", { search });
    for (const order of data.orders || []) {
      if (!wixSupplierOrderEligible(order)) continue;
      try {
        let incoming = buildWixSupplierPortalOrder(order, products);
        incoming = await applySupplierPortalHiddenItems(env, incoming);
        if (!incoming.items.length) continue;
        const existing = await readSupplierPortalOrder(env, incoming.key);
        if (!existing && order.fulfillmentStatus === "FULFILLED") continue;
        if (requestBody.dryRun !== true) await writeSupplierPortalOrder(env, mergeSupplierPortalOrder(existing, incoming));
        results.push({ orderName: incoming.orderName, status: requestBody.dryRun ? "ready" : existing ? "updated" : "created" });
      } catch (error) {
        results.push({ orderName: "#" + order.number, status: "failed", error: error.message });
      }
    }
    cursor = data.metadata?.cursors?.next;
  } while (cursor);
  return {
    ok: !results.some((r) => r.status === "failed"),
    businessId: "esntls-wix",
    startAt: WIX_SUPPLIER_START_AT,
    syncedOrders: results.filter((r) => r.status === "created" || r.status === "updated").length,
    results
  };
}
__name(syncWixSupplierOrdersToPortal, "syncWixSupplierOrdersToPortal");
async function updateWixSupplierTracking(env, order, items) {
  const base = "/ecom/v1/fulfillments/orders/" + encodeURIComponent(order.orderId);
  const data = await wixSupplierApi(env, base);
  const fulfillments = data.orderWithFulfillments?.fulfillments || [];
  let fulfillmentId = "";
  for (const item of items) {
    const existing = fulfillments.filter((f) => f.completed !== false && (f.lineItems || []).some((l) => l.id === item.wixLineItemId));
    const same = existing.find((f) => f.trackingInfo?.trackingNumber === item.trackingNumber);
    if (same) {
      fulfillmentId = same.id;
      continue;
    }
    if (existing.length) throw new Error("Item is already fulfilled in Wix; edit its tracking in Wix to avoid duplicate fulfilment");
    const result = await wixSupplierApi(env, base + "/create-fulfillment", { fulfillment: {
      lineItems: [{ id: item.wixLineItemId, quantity: item.quantity }],
      trackingInfo: { trackingNumber: item.trackingNumber, shippingProvider: item.courier || "Other" }
    } });
    fulfillmentId = result.fulfillmentId;
  }
  return { status: "fulfilled", fulfillmentId };
}
__name(updateWixSupplierTracking, "updateWixSupplierTracking");
async function syncExternalSupplierOrdersToPortal(env, requestBody = {}) {
  const sources = [];
  try {
    sources.push(await syncWixSupplierOrdersToPortal(env, requestBody));
  } catch (error) {
    sources.push({ ok: false, businessId: "esntls-wix", status: "failed", error: error.message, syncedOrders: 0 });
  }
  if (xclusivelineSupplierEnabled(env)) {
    try {
      sources.push(await syncXclusivelineSupplierOrdersToPortal(env, requestBody));
    } catch (error) {
      sources.push({
        ok: false,
        status: "failed",
        businessId: "xclusiveline",
        businessName: "XCLUSIVELINE",
        error: error.message,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
  }
  const summary = {
    ok: sources.every((source) => source.ok !== false),
    status: "complete",
    sources,
    syncedOrders: sources.reduce((total, source) => total + Number(source.syncedOrders || 0), 0),
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  await writeSupplierPortalSyncLog(env, {
    ...summary,
    source: requestBody.source || "external-supplier-sync"
  });
  return summary;
}
__name(syncExternalSupplierOrdersToPortal, "syncExternalSupplierOrdersToPortal");
__name2(syncExternalSupplierOrdersToPortal, "syncExternalSupplierOrdersToPortal");
async function syncAllSupplierOrdersToPortal(env, requestBody = {}) {
  const local = await syncRecentSupplierOrdersToPortal(env, requestBody);
  const external = await syncExternalSupplierOrdersToPortal(env, requestBody);
  return {
    ok: local.ok !== false && external.ok !== false,
    status: "complete",
    local,
    external,
    syncedOrders: Number(local.syncedOrders || 0) + Number(external.syncedOrders || 0),
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
__name(syncAllSupplierOrdersToPortal, "syncAllSupplierOrdersToPortal");
__name2(syncAllSupplierOrdersToPortal, "syncAllSupplierOrdersToPortal");
async function importSupplierSheetOrdersToPortal(env, requestBody = {}) {
  if (!supplierSheetConfigured(env)) {
    return {
      ok: false,
      status: "not_configured",
      reason: "Set GOOGLE_SUPPLIER_SHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, and GOOGLE_PRIVATE_KEY"
    };
  }
  if (!env.BUCKET) throw new Error("BUCKET binding is not configured");
  const dryRun = requestBody.dryRun !== false;
  const scanLimit = clampInteger(requestBody.scanLimit || env.SUPPLIER_PORTAL_IMPORT_SCAN_LIMIT, 2e3, 10, 5e3);
  const orderLimit = clampInteger(requestBody.limit || env.SUPPLIER_PORTAL_IMPORT_LIMIT, 500, 1, 1e3);
  const tab = googleSheetsA1SheetName(googleSheetsTabName(env));
  const range = `${tab}!A1:R${scanLimit + 1}`;
  const sheet = await getSupplierGoogleSheetValues(env, range, { valueRenderOption: "FORMULA" });
  const rows = await supplierPortalSheetRowsFromValues(env, sheet.values || []);
  const groups = groupSupplierPortalSheetRows(rows).slice(0, orderLimit);
  const results = [];
  for (const group of groups) {
    const incoming = await applySupplierPortalHiddenItems(env, supplierPortalOrderFromSheetGroup(group));
    if (!incoming.items.length) {
      results.push({
        orderName: group.orderName,
        status: "skipped",
        reason: "No supplier portal items found",
        rowCount: group.rows.length
      });
      continue;
    }
    if (dryRun) {
      results.push({
        orderName: group.orderName,
        status: "ready",
        itemCount: incoming.items.length,
        rowCount: group.rows.length
      });
      continue;
    }
    const existing = await readSupplierPortalOrder(env, incoming.key);
    const merged = mergeSupplierPortalOrder(existing, incoming, { preserveUnmatchedExisting: true });
    merged.source = existing?.source || "google-sheet-import";
    merged.sheetImportedAt = (/* @__PURE__ */ new Date()).toISOString();
    const saved = await writeSupplierPortalOrder(env, merged);
    results.push({
      orderName: saved.orderName,
      status: existing ? "updated" : "created",
      itemCount: saved.items.length,
      rowCount: group.rows.length,
      key: saved.key
    });
  }
  const summary = {
    ok: true,
    status: dryRun ? "dry-run" : "complete",
    dryRun,
    range,
    scannedRows: Math.max(0, (sheet.values || []).length - 1),
    importedRows: rows.length,
    importedOrders: groups.length,
    createdOrders: results.filter((result) => result.status === "created").length,
    updatedOrders: results.filter((result) => result.status === "updated").length,
    results,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  await writeSupplierPortalSyncLog(env, {
    ...summary,
    results: results.map((result) => ({
      orderName: result.orderName,
      status: result.status,
      itemCount: result.itemCount || 0,
      rowCount: result.rowCount || 0,
      reason: result.reason || ""
    }))
  });
  return summary;
}
__name(importSupplierSheetOrdersToPortal, "importSupplierSheetOrdersToPortal");
__name2(importSupplierSheetOrdersToPortal, "importSupplierSheetOrdersToPortal");
async function createShopifyFulfillmentForSupplierRows(env, orderName, rows) {
  const orderData = await shopifyGraphql(env, SUPPLIER_TRACKING_ORDER_QUERY, {
    query: shopifyOrderSearchQuery(orderName)
  });
  const order = orderData?.orders?.nodes?.[0];
  if (!order) throw new Error(`Shopify order ${orderName} was not found`);
  const productsPayload = await readProductsPayload(env).catch(() => ({ list: [] }));
  const products = (productsPayload.list || []).map((raw) => {
    const normalized = normalizeStoredProduct(raw);
    return { ...normalized, raw };
  });
  const trackingInfo = trackingInfoForSupplierRows(rows);
  const fulfillmentLines = buildSupplierTrackingFulfillmentInput(order, rows, products);
  if (!fulfillmentLines.lineItemsByFulfillmentOrder.length) {
    return {
      status: "skipped",
      reason: "Already fulfilled or no matching fulfillment lines",
      trackingNumbers: trackingInfo.numbers || [trackingInfo.number],
      courier: trackingInfo.company || "",
      matchedLineItems: fulfillmentLines.matchedLineItems,
      candidateLineItems: fulfillmentLines.candidateLineItems
    };
  }
  const fulfillment = {
    trackingInfo,
    notifyCustomer: /^true$/i.test(String(env.SUPPLIER_TRACKING_NOTIFY_CUSTOMER || "").trim()),
    lineItemsByFulfillmentOrder: fulfillmentLines.lineItemsByFulfillmentOrder
  };
  const data = await shopifyGraphql(env, SUPPLIER_TRACKING_FULFILLMENT_MUTATION, { fulfillment });
  const userErrors = data?.fulfillmentCreate?.userErrors || [];
  if (userErrors.length) {
    throw new Error(userErrors.map((error) => error.message).join("; "));
  }
  return {
    status: "fulfilled",
    fulfillmentId: data?.fulfillmentCreate?.fulfillment?.id || "",
    trackingNumbers: trackingInfo.numbers || [trackingInfo.number],
    courier: trackingInfo.company || "",
    matchedLineItems: fulfillmentLines.matchedLineItems,
    candidateLineItems: fulfillmentLines.candidateLineItems
  };
}
__name(createShopifyFulfillmentForSupplierRows, "createShopifyFulfillmentForSupplierRows");
__name2(createShopifyFulfillmentForSupplierRows, "createShopifyFulfillmentForSupplierRows");
function portalTrackingRowsFromItems(items) {
  return (items || []).map((item) => ({
    rowNumber: 0,
    orderName: "",
    productName: item.productName,
    option: item.option,
    quantity: Math.max(1, Number(item.quantity || 1)),
    trackingNumbers: splitTrackingNumbers(item.trackingNumber),
    courier: normalizeTrackingCompany(item.courier)
  })).filter((row) => row.trackingNumbers.length);
}
__name(portalTrackingRowsFromItems, "portalTrackingRowsFromItems");
__name2(portalTrackingRowsFromItems, "portalTrackingRowsFromItems");
async function updateXclusivelineSupplierTracking(env, order, selectedItems) {
  const trackingUrl = safeMessageLine(env.XCLUSIVELINE_SUPPLIER_TRACKING_URL);
  if (!trackingUrl) {
    return {
      status: "saved",
      externalStatus: "not_configured",
      warning: "Tracking was saved in the supplier portal. The XCLUSIVELINE tracking connection is not configured."
    };
  }
  const request = new Request(trackingUrl, {
    method: "POST",
    headers: xclusivelineSupplierHeaders(env, true),
    body: JSON.stringify({
      orderName: order.orderName,
      orderId: order.orderId,
      items: selectedItems.map((item) => ({
        itemKey: item.itemKey,
        sourceProductId: item.sourceProductId,
        productName: item.productName,
        option: item.option,
        quantity: Math.max(1, Number(item.quantity || 1)),
        shopifyLineItemId: item.shopifyLineItemId,
        shopifyProductId: item.shopifyProductId,
        shopifyVariantId: item.shopifyVariantId,
        trackingNumber: item.trackingNumber,
        courier: item.courier,
        supplierNotes: item.supplierNotes
      }))
    })
  });
  const response = env.XCLUSIVELINE_SUPPLIER_WORKER && typeof env.XCLUSIVELINE_SUPPLIER_WORKER.fetch === "function" ? await env.XCLUSIVELINE_SUPPLIER_WORKER.fetch(request) : await fetch(request);
  const data = await response.json().catch(() => ({}));
  if (response.status === 404) {
    return {
      status: "saved",
      externalStatus: "not_found",
      warning: "Tracking was saved in the supplier portal, but the XCLUSIVELINE tracking endpoint is unavailable."
    };
  }
  if (!response.ok || data.error) {
    throw new Error(data.error || `XCLUSIVELINE tracking update failed: ${response.status}`);
  }
  return data;
}
__name(updateXclusivelineSupplierTracking, "updateXclusivelineSupplierTracking");
__name2(updateXclusivelineSupplierTracking, "updateXclusivelineSupplierTracking");
function supplierSheetRowMatchesPortalItem(row, order, item) {
  if (normalizeTitleKey(supplierTrackingCell(row, SUPPLIER_SHEET_COLS.ORDER_NAME)) !== normalizeTitleKey(order.orderName)) return false;
  const sheetProduct = normalizeTitleKey(supplierTrackingCell(row, SUPPLIER_SHEET_COLS.PRODUCT_NAME));
  const itemProduct = normalizeTitleKey(item.productName);
  if (sheetProduct && itemProduct && sheetProduct !== itemProduct && !sheetProduct.includes(itemProduct) && !itemProduct.includes(sheetProduct)) {
    return false;
  }
  const sheetOption = normalizeTitleKey(supplierTrackingCell(row, SUPPLIER_SHEET_COLS.OPTION));
  const itemOption = normalizeTitleKey(item.option);
  return !sheetOption || !itemOption || sheetOption === itemOption || sheetOption.includes(itemOption) || itemOption.includes(sheetOption);
}
__name(supplierSheetRowMatchesPortalItem, "supplierSheetRowMatchesPortalItem");
__name2(supplierSheetRowMatchesPortalItem, "supplierSheetRowMatchesPortalItem");
async function updateSupplierSheetTrackingForPortalItems(env, order, items) {
  if (!supplierSheetConfigured(env) || !items.length) return { status: "skipped", reason: "Google Sheet is not configured" };
  const scanLimit = clampInteger(env.SUPPLIER_TRACKING_SCAN_LIMIT, 500, 10, 2e3);
  const tab = googleSheetsA1SheetName(googleSheetsTabName(env));
  const range = `${tab}!A1:R${scanLimit + 1}`;
  const sheet = await getSupplierGoogleSheetValues(env, range, { valueRenderOption: "FORMATTED_VALUE" });
  const values = sheet.values || [];
  const updates = [];
  for (let index = 1; index < values.length; index++) {
    const row = values[index] || [];
    const item = items.find((candidate) => supplierSheetRowMatchesPortalItem(row, order, candidate));
    if (!item) continue;
    const rowNumber = index + 1;
    updates.push({
      range: `${tab}!N${rowNumber}:R${rowNumber}`,
      majorDimension: "ROWS",
      values: [[
        item.supplierStatus || "Shipped",
        item.trackingNumber || "",
        item.courier || "",
        item.supplierNotes || supplierTrackingCell(row, 16),
        item.shopifyUpdated || "No"
      ]]
    });
  }
  if (!updates.length) return { status: "skipped", reason: "No matching Sheet rows found" };
  return batchUpdateSupplierGoogleSheetValues(env, updates);
}
__name(updateSupplierSheetTrackingForPortalItems, "updateSupplierSheetTrackingForPortalItems");
__name2(updateSupplierSheetTrackingForPortalItems, "updateSupplierSheetTrackingForPortalItems");
async function updateSupplierPortalTracking(env, requestBody = {}) {
  const orderKey = safeMessageLine(requestBody.orderKey || requestBody.key || requestBody.orderName);
  if (!orderKey) throw new Error("Missing order key");
  const order = await readSupplierPortalOrder(env, orderKey);
  if (!order) throw new Error("Supplier portal order was not found");
  const requestedItems = Array.isArray(requestBody.items) && requestBody.items.length ? requestBody.items : [{
    itemKey: requestBody.itemKey,
    trackingNumber: requestBody.trackingNumber,
    courier: requestBody.courier,
    supplierNotes: requestBody.supplierNotes
  }];
  const selectedItems = [];
  const now = (/* @__PURE__ */ new Date()).toISOString();
  for (const requestItem of requestedItems) {
    const itemKey = safeMessageLine(requestItem.itemKey);
    const item = (order.items || []).find((candidate) => candidate.itemKey === itemKey);
    if (!item) throw new Error(`Order item ${itemKey || "(missing)"} was not found`);
    if (item.fastDelivery) throw new Error("ESNTLS dispatches this item. Supplier tracking is disabled.");
    const trackingNumbers = splitTrackingNumbers(requestItem.trackingNumber);
    if (!trackingNumbers.length) throw new Error(`Tracking number is missing for ${item.productName}`);
    item.trackingNumber = trackingNumbers.join(", ");
    item.courier = normalizeTrackingCompany(requestItem.courier || item.courier);
    item.supplierNotes = safeMessageLine(requestItem.supplierNotes || item.supplierNotes);
    item.supplierStatus = "Tracking received";
    item.shopifyUpdated = `Pending - ${supplierTrackingTimestamp()}`;
    item.trackingUpdatedAt = now;
    selectedItems.push(item);
  }
  let shopify = null;
  try {
    shopify = supplierPortalBusinessId(order.businessId) === "esntls-wix" ? await updateWixSupplierTracking(env, order, selectedItems) : supplierPortalBusinessId(order.businessId) === "xclusiveline" ? await updateXclusivelineSupplierTracking(env, order, selectedItems) : await createShopifyFulfillmentForSupplierRows(env, order.orderName, portalTrackingRowsFromItems(selectedItems));
    const trackingTimestamp = supplierTrackingTimestamp();
    const statusText = shopify.status === "fulfilled" ? `Yes - ${trackingTimestamp}` : shopify.status === "saved" ? `Saved in portal - ${trackingTimestamp}` : `Already fulfilled or no matching lines - ${trackingTimestamp}`;
    for (const item of selectedItems) {
      item.supplierStatus = shopify.status === "fulfilled" ? "Shipped" : shopify.status === "saved" ? "Tracking saved" : "Already fulfilled";
      item.shopifyUpdated = statusText;
      item.shopifyFulfillmentId = shopify.fulfillmentId || item.shopifyFulfillmentId || "";
    }
  } catch (error) {
    shopify = { status: "failed", error: error.message };
    for (const item of selectedItems) {
      item.supplierStatus = "Tracking saved";
      item.shopifyUpdated = `Failed: ${safeMessageLine(error.message).slice(0, 180)}`;
    }
  }
  const saved = await writeSupplierPortalOrder(env, order);
  const sheet = supplierPortalBusinessId(saved.businessId) === "esntlsclub" ? await updateSupplierSheetTrackingForPortalItems(env, saved, selectedItems).catch((error) => ({
    status: "error",
    error: error.message
  })) : { status: "skipped", reason: "External business is not written to the ESNTLS Google Sheet" };
  return {
    ok: shopify.status !== "failed",
    status: shopify.status,
    orderName: saved.orderName,
    order: supplierPortalPublicOrder(saved),
    shopify,
    sheet
  };
}
__name(updateSupplierPortalTracking, "updateSupplierPortalTracking");
__name2(updateSupplierPortalTracking, "updateSupplierPortalTracking");
async function sendShopifyOrderToWhatsApp(env, order, options = {}) {
  if (!env.BUCKET) throw new Error("BUCKET binding is not configured");
  const key = supplierWhatsappOrderKey(order, options.deliveryId);
  if (!options.force) {
    const existing = await env.BUCKET.get(key);
    if (existing) {
      return { ok: true, status: "skipped", reason: "Order already processed", key };
    }
  }
  const built = await buildSupplierWhatsappOrder(env, order);
  const baseRecord = {
    orderId: shopifyOrderId(order),
    orderName: built.orderName,
    source: options.source || "manual",
    deliveryId: options.deliveryId || "",
    sentLineItems: built.sentLineItems,
    excludedLineItems: built.excludedLineItems,
    message: built.message,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  if (built.skipReason) {
    await writeWhatsappOrderLog(env, key, { ...baseRecord, status: "skipped", reason: built.skipReason });
    return { ok: true, status: "skipped", reason: built.skipReason, key, message: built.message };
  }
  if (options.dryRun !== false) {
    return { ok: true, status: "dry-run", key, orderName: built.orderName, message: built.message };
  }
  const recipients = whatsappRecipients(env);
  if (!env.WHATSAPP_ACCESS_TOKEN) throw new Error("WHATSAPP_ACCESS_TOKEN env var not set");
  if (!env.WHATSAPP_PHONE_NUMBER_ID) throw new Error("WHATSAPP_PHONE_NUMBER_ID env var not set");
  if (!recipients.length) throw new Error("Set WHATSAPP_SUPPLIER_TO and optionally WHATSAPP_OWNER_TO");
  const results = [];
  for (const recipient of recipients) {
    const response = await sendWhatsappOrderMessage(env, recipient, built.message);
    results.push({ to: maskWhatsappRecipient(recipient), ...response });
  }
  await writeWhatsappOrderLog(env, key, {
    ...baseRecord,
    status: "sent",
    sentAt: (/* @__PURE__ */ new Date()).toISOString(),
    recipients: results
  });
  return { ok: true, status: "sent", key, orderName: built.orderName, recipients: results, message: built.message };
}
__name(sendShopifyOrderToWhatsApp, "sendShopifyOrderToWhatsApp");
__name2(sendShopifyOrderToWhatsApp, "sendShopifyOrderToWhatsApp");
async function sendWhatsappOrderMessage(env, to, message) {
  if (env.WHATSAPP_TEMPLATE_NAME) {
    return sendWhatsappTemplateMessage(env, to, message);
  }
  return sendWhatsappTextMessage(env, to, message);
}
__name(sendWhatsappOrderMessage, "sendWhatsappOrderMessage");
__name2(sendWhatsappOrderMessage, "sendWhatsappOrderMessage");
function whatsappGraphMessagesUrl(env) {
  const version = String(env.WHATSAPP_GRAPH_VERSION || WHATSAPP_DEFAULT_GRAPH_VERSION).replace(/^\/+/, "");
  return `https://graph.facebook.com/${version}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
}
__name(whatsappGraphMessagesUrl, "whatsappGraphMessagesUrl");
__name2(whatsappGraphMessagesUrl, "whatsappGraphMessagesUrl");
async function sendWhatsappTextMessage(env, to, message) {
  const response = await fetch(whatsappGraphMessagesUrl(env), {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { preview_url: false, body: message }
    })
  });
  return parseWhatsappSendResponse(response);
}
__name(sendWhatsappTextMessage, "sendWhatsappTextMessage");
__name2(sendWhatsappTextMessage, "sendWhatsappTextMessage");
async function sendWhatsappTemplateMessage(env, to, message) {
  const response = await fetch(whatsappGraphMessagesUrl(env), {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: {
        name: env.WHATSAPP_TEMPLATE_NAME,
        language: { code: env.WHATSAPP_TEMPLATE_LANGUAGE || "en_GB" },
        components: [{
          type: "body",
          parameters: [{ type: "text", text: message }]
        }]
      }
    })
  });
  return parseWhatsappSendResponse(response);
}
__name(sendWhatsappTemplateMessage, "sendWhatsappTemplateMessage");
__name2(sendWhatsappTemplateMessage, "sendWhatsappTemplateMessage");
async function parseWhatsappSendResponse(response) {
  const data = await readJsonResponse(response);
  if (!response.ok || data.error) {
    throw new Error(`WhatsApp API failed: ${JSON.stringify(data.error || data)}`);
  }
  return {
    providerMessageId: data.messages?.[0]?.id || "",
    providerStatus: data.messages?.[0]?.message_status || "accepted"
  };
}
__name(parseWhatsappSendResponse, "parseWhatsappSendResponse");
__name2(parseWhatsappSendResponse, "parseWhatsappSendResponse");
async function writeWhatsappOrderLog(env, key, record) {
  await env.BUCKET.put(key, JSON.stringify(record, null, 2), {
    httpMetadata: { contentType: JSON_CONTENT_TYPE }
  });
}
__name(writeWhatsappOrderLog, "writeWhatsappOrderLog");
__name2(writeWhatsappOrderLog, "writeWhatsappOrderLog");
async function writeSupplierOrderLog(env, key, record) {
  await env.BUCKET.put(key, JSON.stringify(record, null, 2), {
    httpMetadata: { contentType: JSON_CONTENT_TYPE }
  });
}
__name(writeSupplierOrderLog, "writeSupplierOrderLog");
__name2(writeSupplierOrderLog, "writeSupplierOrderLog");
async function logSupplierOrderError(env, order, error, meta = {}) {
  try {
    const key = supplierOrderLogKey(order, meta.deliveryId);
    await writeSupplierOrderLog(env, key, {
      orderId: shopifyOrderId(order),
      orderName: shopifyOrderDisplayName(order),
      source: meta.source || "shopify-orders-create-webhook",
      deliveryId: meta.deliveryId || "",
      status: "error",
      error: error?.message || String(error),
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
  } catch (logError) {
    console.error(JSON.stringify({
      event: "supplier_order_log_failed",
      error: logError?.message || String(logError)
    }));
  }
}
__name(logSupplierOrderError, "logSupplierOrderError");
__name2(logSupplierOrderError, "logSupplierOrderError");
async function listWhatsappOrderLogs(env, limit = 50) {
  const safeLimit = Math.max(1, Math.min(100, Number(limit || 50)));
  const listed = await env.BUCKET.list({ prefix: WHATSAPP_ORDER_ROOT, limit: safeLimit });
  const logs = [];
  for (const object of listed.objects || []) {
    const stored = await env.BUCKET.get(object.key);
    if (!stored) continue;
    try {
      const record = JSON.parse(await stored.text());
      logs.push({
        key: object.key,
        uploaded: object.uploaded,
        status: record.status,
        orderName: record.orderName,
        sentAt: record.sentAt || "",
        createdAt: record.createdAt || "",
        reason: record.reason || "",
        error: record.error || "",
        message: record.message || "",
        recipients: record.recipients || [],
        excludedLineItems: record.excludedLineItems || []
      });
    } catch {
      logs.push({ key: object.key, uploaded: object.uploaded, status: "unreadable" });
    }
  }
  logs.sort((a, b) => String(b.createdAt || b.uploaded || "").localeCompare(String(a.createdAt || a.uploaded || "")));
  return { ok: true, logs };
}
__name(listWhatsappOrderLogs, "listWhatsappOrderLogs");
__name2(listWhatsappOrderLogs, "listWhatsappOrderLogs");
async function listSupplierOrderLogs(env, limit = 50) {
  const safeLimit = Math.max(1, Math.min(100, Number(limit || 50)));
  const listed = await env.BUCKET.list({ prefix: SUPPLIER_ORDER_ROOT, limit: safeLimit });
  const logs = [];
  for (const object of listed.objects || []) {
    const stored = await env.BUCKET.get(object.key);
    if (!stored) continue;
    try {
      const record = JSON.parse(await stored.text());
      logs.push({
        key: object.key,
        uploaded: object.uploaded,
        status: record.status,
        orderName: record.orderName,
        rowCount: record.rowCount || 0,
        sheet: record.sheet || null,
        whatsapp: record.whatsapp || null,
        appendedAt: record.appendedAt || "",
        createdAt: record.createdAt || "",
        reason: record.reason || "",
        error: record.error || "",
        excludedLineItems: record.excludedLineItems || [],
        unresolvedLineItems: record.unresolvedLineItems || []
      });
    } catch {
      logs.push({ key: object.key, uploaded: object.uploaded, status: "unreadable" });
    }
  }
  logs.sort((a, b) => String(b.createdAt || b.uploaded || "").localeCompare(String(a.createdAt || a.uploaded || "")));
  return { ok: true, logs };
}
__name(listSupplierOrderLogs, "listSupplierOrderLogs");
__name2(listSupplierOrderLogs, "listSupplierOrderLogs");
function sampleShopifyOrderForWhatsappTest() {
  return {
    id: `test-${Date.now()}`,
    name: "#WHATSAPP-TEST",
    shipping_address: {
      name: "Test Customer",
      address1: "1 Test Street",
      city: "London",
      zip: "SW1A 1AA",
      country: "United Kingdom"
    },
    line_items: [{
      title: "Test ESNTLS Item",
      variant_title: "UK 8",
      sku: "ESNTLS-001-UK8",
      quantity: 1
    }]
  };
}
__name(sampleShopifyOrderForWhatsappTest, "sampleShopifyOrderForWhatsappTest");
__name2(sampleShopifyOrderForWhatsappTest, "sampleShopifyOrderForWhatsappTest");
function buildShopifyImagePrompt(product, hasBackground) {
  const backgroundLine = hasBackground ? "Use the provided ESNTLS grey concrete background plate as the final background so Shopify and Wix blank products share the same backdrop." : "Replace the original background with a neutral grey concrete floor/background matching clean ESNTLS Shopify blank product photography.";
  return [
    "Create a blank placeholder product image for ESNTLS Blanks.",
    `The source image for "${product.title}" is the subject reference.`,
    backgroundLine,
    "Use the source only to understand the broad item category, color family, angle, and scale.",
    "Create a new generic blank version of the item, not the exact source product with logos removed.",
    "The output must not be recognizable as the original branded/designer item. Change model-specific details such as panel shapes, overlays, sole tooling, tread pattern, stitching layout, lace arrangement, badges, hardware, trim, and decorative shapes.",
    "Keep it believable as the same kind of product and the same general colour, but make the design clearly different and unbranded.",
    "Remove visible branding, logos, labels, tags, marks, monograms, and readable text.",
    "Final composition should be one clean square ecommerce product photo with the full item visible, centered, and comfortably surrounded by grey concrete.",
    "Use only a subtle natural contact shadow. No unrealistic shadows, no floating effect, no props, no packaging, no text, no watermark, no extra products, no model.",
    "If a hand is in the source and is needed to hold the item naturally, keep the hand realistic and unchanged; otherwise show only the item.",
    "Do not use grass or any green outdoor background."
  ].join("\n");
}
__name(buildShopifyImagePrompt, "buildShopifyImagePrompt");
__name2(buildShopifyImagePrompt, "buildShopifyImagePrompt");
async function readJsonResponse(response) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}
__name(readJsonResponse, "readJsonResponse");
__name2(readJsonResponse, "readJsonResponse");
async function fetchWithTimeout(url, options = {}, timeoutMs = 0, label = "Request") {
  const timeout = Number(timeoutMs || 0);
  if (!timeout) return fetch(url, options);
  const controller = new AbortController();
  const parentSignal = options.signal;
  let timer = null;
  const abortFromParent = /* @__PURE__ */ __name2(() => controller.abort(parentSignal.reason), "abortFromParent");
  if (parentSignal) {
    if (parentSignal.aborted) controller.abort(parentSignal.reason);
    else parentSignal.addEventListener("abort", abortFromParent, { once: true });
  }
  timer = setTimeout(() => {
    controller.abort(new Error(`${label} timed out after ${Math.round(timeout / 1e3)}s`));
  }, timeout);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted && !(parentSignal && parentSignal.aborted)) {
      throw new Error(`${label} timed out after ${Math.round(timeout / 1e3)}s`);
    }
    throw error;
  } finally {
    if (timer) clearTimeout(timer);
    if (parentSignal) parentSignal.removeEventListener("abort", abortFromParent);
  }
}
__name(fetchWithTimeout, "fetchWithTimeout");
__name2(fetchWithTimeout, "fetchWithTimeout");
async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
__name(sleep, "sleep");
__name2(sleep, "sleep");
function shouldRetryImageDownload(status) {
  return [404, 408, 409, 425, 429, 500, 502, 503, 504].includes(Number(status));
}
__name(shouldRetryImageDownload, "shouldRetryImageDownload");
__name2(shouldRetryImageDownload, "shouldRetryImageDownload");
function base64ToBlob(base64, type = "image/png") {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type });
}
__name(base64ToBlob, "base64ToBlob");
__name2(base64ToBlob, "base64ToBlob");
function normalizeOpenAIImageMime(type, filename = "") {
  const raw = String(type || "").split(";")[0].trim().toLowerCase();
  if (raw === "image/jpeg" || raw === "image/jpg" || raw === "image/pjpeg") return "image/jpeg";
  if (raw === "image/png") return "image/png";
  if (raw === "image/webp") return "image/webp";
  if (raw.startsWith("image/")) return raw;
  const name = String(filename || "").toLowerCase();
  if (/\.(jpe?g)$/.test(name)) return "image/jpeg";
  if (/\.png$/.test(name)) return "image/png";
  if (/\.webp$/.test(name)) return "image/webp";
  return raw || "image/jpeg";
}
__name(normalizeOpenAIImageMime, "normalizeOpenAIImageMime");
__name2(normalizeOpenAIImageMime, "normalizeOpenAIImageMime");
function isOpenAIImageMime(type) {
  return ["image/jpeg", "image/png", "image/webp"].includes(String(type || "").toLowerCase());
}
__name(isOpenAIImageMime, "isOpenAIImageMime");
__name2(isOpenAIImageMime, "isOpenAIImageMime");
function requireOpenAIImageMime(type, label = "Image") {
  if (!isOpenAIImageMime(type)) {
    throw new Error(`${label} must be JPEG, PNG, or WebP. The source returned ${type || "an unknown format"}.`);
  }
  return type;
}
__name(requireOpenAIImageMime, "requireOpenAIImageMime");
__name2(requireOpenAIImageMime, "requireOpenAIImageMime");
async function openAIImagePart(part, fallbackFilename = "image.jpg") {
  const blob = part instanceof Blob ? part : part && part.blob;
  if (!(blob instanceof Blob)) throw new Error("Missing image blob");
  const filename = part && (part.filename || part.name) || fallbackFilename;
  const type = normalizeOpenAIImageMime(part && part.type || blob.type, filename);
  requireOpenAIImageMime(type, filename);
  const currentType = String(blob.type || "").split(";")[0].trim().toLowerCase();
  if (currentType === type) return { blob, filename };
  return { blob: new Blob([await blob.arrayBuffer()], { type }), filename };
}
__name(openAIImagePart, "openAIImagePart");
__name2(openAIImagePart, "openAIImagePart");
async function blobToBase64(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  const chunkSize = 32768;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}
__name(blobToBase64, "blobToBase64");
__name2(blobToBase64, "blobToBase64");
async function fetchImageBlob(url, label, options = {}) {
  const attempts = Math.max(1, Number(options.attempts || 5));
  let lastStatus = 0;
  let lastError = null;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetchWithTimeout(url, { headers: { accept: "image/*,*/*" } }, Number(options.timeoutMs || 15e3), `${label} download`);
      if (response.ok) {
        const pathname = new URL(url).pathname;
        const type = normalizeOpenAIImageMime(response.headers.get("content-type"), pathname);
        return { blob: await response.blob(), type, filename: slugify(pathname.split("/").pop()) || "image" };
      }
      lastStatus = response.status;
      await response.body?.cancel?.();
      if (!shouldRetryImageDownload(response.status)) break;
    } catch (error) {
      lastError = error;
    }
    if (attempt < attempts) await sleep(250 * attempt);
  }
  if (lastStatus) throw new Error(`${label} download failed: ${lastStatus}`);
  throw new Error(`${label} download failed${lastError ? `: ${lastError.message}` : ""}`);
}
__name(fetchImageBlob, "fetchImageBlob");
__name2(fetchImageBlob, "fetchImageBlob");
function isAllowedYupooHost(hostname) {
  const host = String(hostname || "").toLowerCase();
  return host === "yupoo.com" || host.endsWith(".yupoo.com");
}
__name(isAllowedYupooHost, "isAllowedYupooHost");
__name2(isAllowedYupooHost, "isAllowedYupooHost");
function validateYupooUrl(value, label = "Yupoo URL") {
  let parsed;
  try {
    parsed = new URL(String(value || "").trim());
  } catch {
    throw new Error(`${label} is not a valid URL`);
  }
  if (!/^https?:$/.test(parsed.protocol)) throw new Error(`${label} must start with http or https`);
  if (!isAllowedYupooHost(parsed.hostname)) throw new Error(`${label} must be a yupoo.com link`);
  return parsed;
}
__name(validateYupooUrl, "validateYupooUrl");
__name2(validateYupooUrl, "validateYupooUrl");
function decodeHtmlEntities(value) {
  return String(value || "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&#39;/g, "'").replace(/&#x3D;/gi, "=").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&#x([a-f0-9]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));
}
__name(decodeHtmlEntities, "decodeHtmlEntities");
__name2(decodeHtmlEntities, "decodeHtmlEntities");
function normalizeYupooHtml(html) {
  return decodeHtmlEntities(html).replace(/\\\//g, "/").replace(/\\u002f/gi, "/").replace(/\\u003a/gi, ":").replace(/\\u0026/gi, "&").replace(/\\u003d/gi, "=");
}
__name(normalizeYupooHtml, "normalizeYupooHtml");
__name2(normalizeYupooHtml, "normalizeYupooHtml");
function cleanYupooImageUrl(value, baseUrl) {
  let raw = decodeHtmlEntities(value).trim();
  if (!raw) return "";
  if (raw.startsWith("//")) raw = "https:" + raw;
  let parsed;
  try {
    parsed = new URL(raw, baseUrl);
  } catch {
    return "";
  }
  if (!isAllowedYupooHost(parsed.hostname)) return "";
  if (!/(?:^|\.)photo\.yupoo\.com$|(?:^|\.)pic\.yupoo\.com$/i.test(parsed.hostname)) return "";
  if (/\/(?:icons?|avatar|logo|qrcode)\b/i.test(parsed.pathname)) return "";
  if (/\/(?:square|small|thumb|thumbnail|tiny|medium)\.(?:jpe?g|png|webp)$/i.test(parsed.pathname)) return "";
  if (!/\.(?:jpe?g|png|webp)(?:$|\?)/i.test(parsed.pathname + parsed.search)) return "";
  parsed.hash = "";
  return parsed.href;
}
__name(cleanYupooImageUrl, "cleanYupooImageUrl");
__name2(cleanYupooImageUrl, "cleanYupooImageUrl");
function uniquePush(list, seen, value) {
  if (!value || seen.has(value)) return false;
  seen.add(value);
  list.push(value);
  return true;
}
__name(uniquePush, "uniquePush");
__name2(uniquePush, "uniquePush");
function yupooImageFolderKey(value) {
  try {
    const parsed = new URL(value);
    const parts = parsed.pathname.split("/").filter(Boolean);
    if (parts.length < 3) return "";
    return parsed.origin + "/" + parts.slice(0, -1).join("/");
  } catch {
    return "";
  }
}
__name(yupooImageFolderKey, "yupooImageFolderKey");
__name2(yupooImageFolderKey, "yupooImageFolderKey");
function isGenericYupooImage(value) {
  try {
    return /\/(?:big|square|small|thumb|thumbnail|tiny|medium)\.(?:jpe?g|png|webp)$/i.test(new URL(value).pathname);
  } catch {
    return false;
  }
}
__name(isGenericYupooImage, "isGenericYupooImage");
__name2(isGenericYupooImage, "isGenericYupooImage");
function addYupooImage(list, seen, value) {
  if (!value || seen.has(value)) return false;
  const folder = yupooImageFolderKey(value);
  if (folder) {
    const existingIndex = list.findIndex((item) => yupooImageFolderKey(item) === folder);
    if (existingIndex >= 0) {
      const existing = list[existingIndex];
      if (isGenericYupooImage(existing) && !isGenericYupooImage(value)) {
        seen.delete(existing);
        seen.add(value);
        list[existingIndex] = value;
        return true;
      }
      return false;
    }
  }
  return uniquePush(list, seen, value);
}
__name(addYupooImage, "addYupooImage");
__name2(addYupooImage, "addYupooImage");
function extractYupooImageUrls(html, pageUrl) {
  const normalized = normalizeYupooHtml(html);
  const images = [];
  const seen = /* @__PURE__ */ new Set();
  const directRe = /((?:https?:)?\/\/(?:photo|pic)\.yupoo\.com\/[^"'<>\s\\)]+?\.(?:jpe?g|png|webp)(?:\?[^"'<>\s\\)]*)?)/gi;
  for (const match of normalized.matchAll(directRe)) {
    uniquePush(images, seen, cleanYupooImageUrl(match[1], pageUrl));
  }
  return images;
}
__name(extractYupooImageUrls, "extractYupooImageUrls");
__name2(extractYupooImageUrls, "extractYupooImageUrls");
function extractYupooPageLinks(html, pageUrl) {
  const normalized = normalizeYupooHtml(html);
  const base = new URL(pageUrl);
  const links = [];
  const seen = /* @__PURE__ */ new Set([base.href]);
  const hrefRe = /\b(?:href|data-href)=["']([^"']+)["']/gi;
  for (const match of normalized.matchAll(hrefRe)) {
    const href = decodeHtmlEntities(match[1]).trim();
    if (!href || /^(?:#|javascript:|mailto:|tel:)/i.test(href)) continue;
    let parsed;
    try {
      parsed = new URL(href, base.href);
    } catch {
      continue;
    }
    if (parsed.hostname !== base.hostname) continue;
    if (!/^https?:$/.test(parsed.protocol)) continue;
    if (/\.(?:jpe?g|png|webp|css|js|svg|ico)(?:$|\?)/i.test(parsed.pathname)) continue;
    if (parsed.pathname === "/" || parsed.pathname === base.pathname && parsed.search === base.search) continue;
    if (/\/(?:categories|collections|tag|search|login|about|contact)\b/i.test(parsed.pathname)) continue;
    parsed.hash = "";
    uniquePush(links, seen, parsed.href);
    if (links.length >= YUPOO_PAGE_CRAWL_LIMIT) break;
  }
  return links;
}
__name(extractYupooPageLinks, "extractYupooPageLinks");
__name2(extractYupooPageLinks, "extractYupooPageLinks");
function yupooImageName(imageUrl, index) {
  let name = "";
  try {
    const parsed = new URL(imageUrl);
    name = decodeURIComponent(parsed.pathname.split("/").filter(Boolean).pop() || "");
  } catch {
  }
  name = name.replace(/[^a-z0-9._-]+/gi, "_").replace(/^_+|_+$/g, "");
  if (!/\.(?:jpe?g|png|webp)$/i.test(name)) name = `${name || "image"}.jpg`;
  return `yupoo_${String(index + 1).padStart(2, "0")}_${name}`;
}
__name(yupooImageName, "yupooImageName");
__name2(yupooImageName, "yupooImageName");
async function fetchYupooHtml(pageUrl) {
  const response = await fetch(pageUrl, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; ESNTLSPhotoStudio/1.0)",
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
    }
  });
  if (!response.ok) throw new Error(`Yupoo page fetch failed: HTTP ${response.status}`);
  return response.text();
}
__name(fetchYupooHtml, "fetchYupooHtml");
__name2(fetchYupooHtml, "fetchYupooHtml");
async function listYupooImages(rawUrl, requestedLimit) {
  const start = validateYupooUrl(rawUrl);
  const parsedLimit = parseInt(requestedLimit || YUPOO_IMPORT_LIMIT, 10);
  const limit = Math.min(Math.max(parsedLimit || YUPOO_IMPORT_LIMIT, 1), YUPOO_IMPORT_LIMIT);
  if (/\.(?:jpe?g|png|webp)(?:$|\?)/i.test(start.pathname + start.search)) {
    const direct = cleanYupooImageUrl(start.href, start.href);
    return { ok: true, sourceUrl: start.href, count: direct ? 1 : 0, images: direct ? [{ url: direct, name: yupooImageName(direct, 0) }] : [] };
  }
  const queue = [start.href];
  const seenPages = /* @__PURE__ */ new Set();
  const seenImages = /* @__PURE__ */ new Set();
  const images = [];
  while (queue.length && seenPages.size < YUPOO_PAGE_CRAWL_LIMIT && images.length < limit) {
    const pageUrl = queue.shift();
    if (seenPages.has(pageUrl)) continue;
    seenPages.add(pageUrl);
    const html = await fetchYupooHtml(pageUrl);
    for (const imageUrl of extractYupooImageUrls(html, pageUrl)) {
      if (addYupooImage(images, seenImages, imageUrl) && images.length >= limit) break;
    }
    if (images.length >= limit) break;
    for (const link of extractYupooPageLinks(html, pageUrl)) {
      if (!seenPages.has(link) && !queue.includes(link)) queue.push(link);
      if (queue.length + seenPages.size >= YUPOO_PAGE_CRAWL_LIMIT) break;
    }
  }
  return {
    ok: true,
    sourceUrl: start.href,
    crawledPages: seenPages.size,
    count: images.length,
    images: images.slice(0, limit).map((url, index) => ({ url, name: yupooImageName(url, index) }))
  };
}
__name(listYupooImages, "listYupooImages");
__name2(listYupooImages, "listYupooImages");
async function proxyYupooImage(rawUrl) {
  const parsed = validateYupooUrl(rawUrl, "Yupoo image URL");
  const imageUrl = cleanYupooImageUrl(parsed.href, parsed.href);
  if (!imageUrl) throw new Error("URL is not a supported Yupoo image");
  const response = await fetch(imageUrl, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; ESNTLSPhotoStudio/1.0)",
      "Accept": "image/jpeg,image/png,image/webp,image/*;q=0.8,*/*;q=0.2",
      "Referer": parsed.origin + "/"
    }
  });
  if (!response.ok) throw new Error(`Yupoo image download failed: HTTP ${response.status}`);
  const type = normalizeOpenAIImageMime(response.headers.get("content-type"), imageUrl);
  if (!type.startsWith("image/")) throw new Error("Yupoo URL did not return an image");
  requireOpenAIImageMime(type, "Yupoo image");
  return new Response(response.body, {
    status: 200,
    headers: {
      ...cors,
      "Content-Type": type,
      "Cache-Control": "public, max-age=3600"
    }
  });
}
__name(proxyYupooImage, "proxyYupooImage");
__name2(proxyYupooImage, "proxyYupooImage");
async function requestOpenAIImageEdit(env, product, source, background, model, size) {
  const form = new FormData();
  const sourcePart = await openAIImagePart(source, "source.jpg");
  const backgroundPart = background ? await openAIImagePart(background, "esntls-background.jpg") : null;
  form.append("model", model);
  form.append("prompt", buildShopifyImagePrompt(product, !!background));
  form.append("size", size);
  if (env.OPENAI_IMAGE_QUALITY) form.append("quality", env.OPENAI_IMAGE_QUALITY);
  if (backgroundPart) {
    form.append("image[]", sourcePart.blob, sourcePart.filename);
    form.append("image[]", backgroundPart.blob, backgroundPart.filename);
  } else {
    form.append("image", sourcePart.blob, sourcePart.filename);
  }
  const response = await fetch("https://api.openai.com/v1/images/edits", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}` },
    body: form
  });
  const data = await readJsonResponse(response);
  if (!response.ok) throw new Error(`OpenAI image generation failed: ${JSON.stringify(data)}`);
  const first = data.data && data.data[0];
  if (first && first.b64_json) return base64ToBlob(first.b64_json, "image/png");
  if (first && first.url) {
    const imageResponse = await fetch(first.url);
    if (!imageResponse.ok) throw new Error(`Generated image URL download failed: ${imageResponse.status}`);
    return imageResponse.blob();
  }
  throw new Error(`OpenAI image response did not include b64_json or url: ${JSON.stringify(data)}`);
}
__name(requestOpenAIImageEdit, "requestOpenAIImageEdit");
__name2(requestOpenAIImageEdit, "requestOpenAIImageEdit");
function grassReplacementPrompt(productName = "uploaded product") {
  return [
    "Use case: realistic ecommerce flat-lay background replacement for ESNTLSCLUB.",
    `Input image 1 is the product photo named "${String(productName || "uploaded product").trim() || "uploaded product"}".`,
    "Input image 2 is the original ESNTLSCLUB green grass background. Use it as the physical ground surface that the product is lying on.",
    "Create a 3:4 overhead flat-lay product photo where the product appears naturally placed on that exact supplied grass background.",
    "Preserve the product exactly: its shape, silhouette, colour, logos, printed text, texture, stitching, fabric grain, mesh holes, tags, defects, marks, wear, folds, and edge details.",
    "Preserve the exact number of products shown. Do not add duplicates, alternative colourways, extra garments, props, or a different arrangement. If the input contains a group or set, keep the same items and overlap order.",
    "Preserve any existing hands, arms, hangers, packaging, and other foreground details exactly. Do not add or remove them.",
    "Do not smooth, repaint, recolour, relight, retouch, redesign, clean, repair, de-wrinkle, upscale, or restyle the product. Avoid AI smoothing and retain the genuine fabric and material texture.",
    "Preserve the supplied ESNTLSCLUB background's exact green grass colour, texture, blade pattern, lighting, and natural imperfections. Do not replace it with different grass or generate a new outdoor environment.",
    "Do not invent, duplicate, extend, or add ESNTLSCLUB text, logos, watermarks, labels, props, hands, hangers, flowers, plants, soil, walls, or scenery.",
    "Only add subtle realism where the product touches the grass: a soft natural contact shadow, slight grass compression, and a small amount of grass naturally overlapping the lowest product edges.",
    "Shadows must be soft and believable. Do not create dramatic, floating, glossy, harsh, oversized, or unrealistic shadows.",
    "Keep realistic product scale and perspective. Size the product proportionally to the background like a genuine overhead photograph, not an oversized pasted cutout.",
    "Leave visible green grass around the product on every side. Most clothing should fill approximately 50-68% of the canvas. Shoes, watches, jewellery, and smaller accessories should appear proportionally smaller.",
    "Do not let the product touch the image borders unless it is already intentionally cropped in the source image.",
    "Centre the product like a clean ecommerce flat-lay. The result should look naturally photographed on grass, not AI-generated or digitally composited.",
    "If anything is uncertain, prioritise preserving the uploaded product and supplied grass background over inventing or improving details."
  ].join(" ");
}
__name(grassReplacementPrompt, "grassReplacementPrompt");
__name2(grassReplacementPrompt, "grassReplacementPrompt");
function buildGrassImagePrompt(prompt, hasReferences = false) {
  const fallback = grassReplacementPrompt();
  const referenceLine = hasReferences ? "Use the additional reference images only to match the finished ESNTLS artificial-grass product-photo look: real phone photo, natural scale, camera distance, soft grounding, and grass texture. Do not copy or add products, boxes, cards, logos, stickers, packaging, hands, props, text, or layout from the reference images." : "";
  return [String(prompt || fallback).trim() || fallback, referenceLine].filter(Boolean).join(" ");
}
__name(buildGrassImagePrompt, "buildGrassImagePrompt");
__name2(buildGrassImagePrompt, "buildGrassImagePrompt");
async function requestOpenAIGrassImageEdit(env, source, background, prompt, model, size, quality, references = [], options = {}) {
  const form = new FormData();
  const sourcePart = await openAIImagePart(source, "product.jpg");
  const backgroundPart = background ? await openAIImagePart(background, "esntls-background.jpg") : null;
  form.append("model", model);
  form.append("image[]", sourcePart.blob, sourcePart.filename);
  if (backgroundPart) form.append("image[]", backgroundPart.blob, backgroundPart.filename);
  for (const reference of references.slice(0, 6)) {
    const referencePart = await openAIImagePart(reference, reference.filename || "esntls-reference.jpg");
    form.append("image[]", referencePart.blob, referencePart.filename);
  }
  form.append("prompt", buildGrassImagePrompt(prompt, references.length > 0));
  form.append("size", size);
  if (quality) form.append("quality", quality);
  if (model === "gpt-image-1" || model.startsWith("gpt-image-1.5")) {
    form.append("input_fidelity", "high");
  }
  form.append("n", "1");
  const timeoutMs = Number(options.timeoutMs || 0);
  const response = await fetchWithTimeout("https://api.openai.com/v1/images/edits", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}` },
    body: form
  }, timeoutMs, `${model} image generation`);
  const data = await readJsonResponse(response);
  if (!response.ok) throw new Error(`${model}: OpenAI image generation failed: ${JSON.stringify(data)}`);
  const first = data.data && data.data[0];
  if (first && first.b64_json) return { blob: base64ToBlob(first.b64_json, "image/png"), model, size };
  if (first && first.url) {
    const imageResponse = await fetchWithTimeout(first.url, {}, Number(options.downloadTimeoutMs || 3e4), `${model} generated image download`);
    if (!imageResponse.ok) throw new Error(`${model}: Generated image URL download failed: ${imageResponse.status}`);
    return { blob: await imageResponse.blob(), model, size };
  }
  throw new Error(`${model}: OpenAI image response did not include b64_json or url: ${JSON.stringify(data)}`);
}
__name(requestOpenAIGrassImageEdit, "requestOpenAIGrassImageEdit");
__name2(requestOpenAIGrassImageEdit, "requestOpenAIGrassImageEdit");
async function createGrassPreview(env, formData) {
  if (!env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY env var not set");
  const image = formData.get("image") || formData.get("image[]");
  if (!(image instanceof Blob)) throw new Error("Missing image file");
  let backgroundFile = formData.get("background");
  let background = null;
  if (backgroundFile instanceof Blob) {
    background = {
      blob: backgroundFile,
      type: normalizeOpenAIImageMime(backgroundFile.type, backgroundFile.name),
      filename: backgroundFile.name || "esntls-background.jpg"
    };
  } else {
    const backgroundUrl = env.GRASS_BACKGROUND_IMAGE_URL || DEFAULT_GRASS_BACKGROUND_URL;
    background = await fetchImageBlob(backgroundUrl, "Grass background image");
  }
  const source = {
    blob: image,
    type: normalizeOpenAIImageMime(image.type, image.name),
    filename: image.name || "product.jpg"
  };
  const prompt = formData.get("prompt") || "";
  const quality = formData.get("quality") || env.OPENAI_IMAGE_QUALITY || "medium";
  const referenceFiles = [
    ...formData.getAll("reference"),
    ...formData.getAll("reference[]")
  ].filter((item) => item instanceof Blob).map((file, index) => ({
    blob: file,
    type: normalizeOpenAIImageMime(file.type, file.name),
    filename: file.name || `esntls-reference-${index + 1}.jpg`
  }));
  const referenceUrls = [
    ...formData.getAll("referenceUrl"),
    ...formData.getAll("referenceUrl[]")
  ].map((value) => String(value || "").trim()).filter(Boolean);
  const references = [...referenceFiles];
  for (const referenceUrl of referenceUrls.slice(0, Math.max(0, 6 - references.length))) {
    references.push(await fetchImageBlob(referenceUrl, "Reference image"));
  }
  try {
    const result = await requestOpenAIGrassImageEdit(
      env,
      source,
      background,
      prompt,
      env.OPENAI_GRASS_IMAGE_MODEL || env.OPENAI_IMAGE_MODEL || "gpt-image-2",
      env.OPENAI_GRASS_IMAGE_SIZE || "768x1024",
      quality,
      references
    );
    return {
      ok: true,
      b64: await blobToBase64(result.blob),
      contentType: result.blob.type || "image/png",
      model: result.model,
      size: result.size
    };
  } catch (primaryError) {
    const result = await requestOpenAIGrassImageEdit(
      env,
      source,
      background,
      prompt,
      env.OPENAI_GRASS_FALLBACK_MODEL || "gpt-image-1",
      env.OPENAI_GRASS_FALLBACK_SIZE || "1024x1536",
      quality,
      references
    );
    return {
      ok: true,
      b64: await blobToBase64(result.blob),
      contentType: result.blob.type || "image/png",
      model: result.model,
      size: result.size,
      fallbackReason: primaryError.message
    };
  }
}
__name(createGrassPreview, "createGrassPreview");
__name2(createGrassPreview, "createGrassPreview");
async function createGrassJob(req, env, formData, ctx) {
  if (!env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY env var not set");
  const images = [
    ...formData.getAll("image"),
    ...formData.getAll("image[]")
  ].filter((item) => item instanceof Blob);
  if (!images.length) throw new Error("Missing image file");
  const maxImages = Math.max(1, Math.min(Number(env.GRASS_JOB_MAX_IMAGES || 24), 40));
  const selectedImages = images.slice(0, maxImages);
  const jobId = crypto.randomUUID();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const prefix = grassJobPrefix(jobId);
  const promptList = [
    ...formData.getAll("prompt[]"),
    ...formData.getAll("prompts[]")
  ].map((value) => String(value || "").trim());
  const fallbackPrompt = String(formData.get("prompt") || "").trim();
  const quality = String(formData.get("quality") || env.OPENAI_IMAGE_QUALITY || "medium").trim() || "medium";
  const referenceUrls = [
    ...formData.getAll("referenceUrl"),
    ...formData.getAll("referenceUrl[]")
  ].map((value) => String(value || "").trim()).filter(Boolean).slice(0, 6);
  let background = { kind: "default", url: env.GRASS_BACKGROUND_IMAGE_URL || DEFAULT_GRASS_BACKGROUND_URL };
  const backgroundFile = formData.get("background");
  const backgroundUrl = String(formData.get("backgroundUrl") || "").trim();
  if (backgroundFile instanceof Blob) {
    const filename = safeJobFilename(backgroundFile.name || "esntls-background.jpg");
    const contentType = requireOpenAIImageMime(normalizeOpenAIImageMime(backgroundFile.type, filename), "Background image");
    const key = `${prefix}background/${crypto.randomUUID()}-${filename}`;
    await env.BUCKET.put(key, backgroundFile, {
      httpMetadata: { contentType, cacheControl: "private, max-age=604800" },
      customMetadata: { createdBy: "esntls-grass-job", role: "background" }
    });
    background = { kind: "stored", key, filename, contentType };
  } else if (backgroundUrl) {
    background = { kind: "url", url: backgroundUrl };
  }
  const items = [];
  for (let i = 0; i < selectedImages.length; i++) {
    const image = selectedImages[i];
    const filename = safeJobFilename(image.name || `product-${i + 1}.jpg`);
    const contentType = requireOpenAIImageMime(normalizeOpenAIImageMime(image.type, filename), `Product image ${i + 1}`);
    const key = `${prefix}sources/${String(i + 1).padStart(2, "0")}-${crypto.randomUUID()}-${filename}`;
    await env.BUCKET.put(key, image, {
      httpMetadata: { contentType, cacheControl: "private, max-age=604800" },
      customMetadata: { createdBy: "esntls-grass-job", role: "source" }
    });
    items.push({
      id: crypto.randomUUID(),
      index: i,
      status: "queued",
      sourceKey: key,
      originalName: filename,
      contentType,
      prompt: promptList[i] || fallbackPrompt || grassReplacementPrompt(filename),
      createdAt: now
    });
  }
  const job = {
    id: jobId,
    status: "queued",
    createdAt: now,
    updatedAt: now,
    startedAt: null,
    finishedAt: null,
    quality,
    background,
    referenceUrls,
    total: items.length,
    completed: 0,
    failed: 0,
    cancelled: 0,
    items
  };
  await writeGrassJob(env, job);
  const queue = await enqueueGrassJob(env, job.id, ctx, "created");
  return json({ ok: true, job: publicGrassJob(job), queue }, 202);
}
__name(createGrassJob, "createGrassJob");
__name2(createGrassJob, "createGrassJob");
async function getGrassJobs(req, env, ctx) {
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (id) {
    let job = await readGrassJob(env, id);
    if (!job) return json({ error: "Background job was not found" }, 404);
    if (isStaleGrassJob(job)) {
      job = await resumeGrassJob(env, job, ctx, "stale-read-recovery");
    }
    return json({ ok: true, job: publicGrassJob(job) });
  }
  const listed = await env.BUCKET.list({ prefix: GRASS_JOB_ROOT, limit: 100 });
  const jobs = [];
  for (const object of listed.objects || []) {
    if (!object.key.endsWith("/job.json")) continue;
    const record = await env.BUCKET.get(object.key);
    if (!record) continue;
    try {
      jobs.push(publicGrassJob(await record.json(), { includeItems: false }));
    } catch {
    }
  }
  jobs.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  const limit = Math.max(1, Math.min(Number(url.searchParams.get("limit") || 12), 30));
  return json({ ok: true, jobs: jobs.slice(0, limit), truncated: listed.truncated, cursor: listed.cursor || null });
}
__name(getGrassJobs, "getGrassJobs");
__name2(getGrassJobs, "getGrassJobs");
async function resumeGrassJobFromRequest(req, env, ctx) {
  const body = await req.json().catch(() => ({}));
  const id = body.id || new URL(req.url).searchParams.get("id");
  if (!id) return json({ error: "Missing background job id" }, 400);
  const job = await readGrassJob(env, id);
  if (!job) return json({ error: "Background job was not found" }, 404);
  if (isGrassJobTerminal(job.status)) return json({ ok: true, job: publicGrassJob(job), alreadyFinished: true });
  const resumed = await resumeGrassJob(env, job, ctx, "manual-resume");
  return json({ ok: true, job: publicGrassJob(resumed) }, 202);
}
__name(resumeGrassJobFromRequest, "resumeGrassJobFromRequest");
__name2(resumeGrassJobFromRequest, "resumeGrassJobFromRequest");
async function retryFailedGrassJob(req, env, ctx) {
  const body = await req.json().catch(() => ({}));
  const id = body.id || new URL(req.url).searchParams.get("id");
  if (!id) return json({ error: "Missing background job id" }, 400);
  const job = await readGrassJob(env, id);
  if (!job) return json({ error: "Background job was not found" }, 404);
  let retried = 0;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  for (const item of job.items || []) {
    if (item.status !== "failed") continue;
    item.status = "queued";
    item.error = null;
    item.finishedAt = null;
    item.retriedAt = now;
    item.retryCount = Number(item.retryCount || 0) + 1;
    retried++;
  }
  if (!retried) return json({ ok: true, job: publicGrassJob(job), retried: 0 });
  job.status = "queued";
  job.finishedAt = null;
  job.failed = 0;
  job.completed = (job.items || []).filter((item) => item.status === "complete").length;
  job.cancelled = (job.items || []).filter((item) => item.status === "cancelled").length;
  await writeGrassJob(env, job);
  const queue = await enqueueGrassJob(env, job.id, ctx, "retry-failed");
  const queuedJob = await readGrassJob(env, job.id);
  return json({ ok: true, retried, job: publicGrassJob(queuedJob || job), queue }, 202);
}
__name(retryFailedGrassJob, "retryFailedGrassJob");
__name2(retryFailedGrassJob, "retryFailedGrassJob");
async function cancelGrassJob(req, env) {
  const body = await req.json().catch(() => ({}));
  const id = body.id || new URL(req.url).searchParams.get("id");
  if (!id) return json({ error: "Missing background job id" }, 400);
  const job = await readGrassJob(env, id);
  if (!job) return json({ error: "Background job was not found" }, 404);
  if (isGrassJobTerminal(job.status)) return json({ ok: true, job: publicGrassJob(job), alreadyFinished: true });
  const now = (/* @__PURE__ */ new Date()).toISOString();
  for (const item of job.items || []) {
    if (["queued", "running"].includes(item.status)) {
      item.status = "cancelled";
      item.error = null;
      item.cancelledAt = now;
    }
  }
  job.status = "cancelled";
  job.cancelledAt = now;
  job.finishedAt = now;
  job.completed = (job.items || []).filter((item) => item.status === "complete").length;
  job.failed = (job.items || []).filter((item) => item.status === "failed").length;
  job.cancelled = (job.items || []).filter((item) => item.status === "cancelled").length;
  await writeGrassJob(env, job);
  return json({ ok: true, job: publicGrassJob(job) });
}
__name(cancelGrassJob, "cancelGrassJob");
__name2(cancelGrassJob, "cancelGrassJob");
async function enqueueGrassJob(env, jobId, ctx, reason) {
  const job = await readGrassJob(env, jobId);
  if (!job || isGrassJobTerminal(job.status)) return { method: "none", count: 0 };
  const pending = (job.items || []).map((item, index) => ({ item, index })).filter(({ item }) => item && item.status === "queued");
  if (!pending.length) return { method: "none", count: 0 };
  if (!env.GRASS_JOB_QUEUE || typeof env.GRASS_JOB_QUEUE.sendBatch !== "function") {
    throw new Error("The ESNTLS background queue is not configured");
  }
  job.queue = {
    method: "queue",
    reason,
    count: pending.length,
    enqueuedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  await writeGrassJob(env, job);
  const messages = pending.map(({ item, index }) => ({
    body: { type: "esntls-grass-job-item", jobId, itemId: item.id, index }
  }));
  for (let index = 0; index < messages.length; index += 100) {
    await env.GRASS_JOB_QUEUE.sendBatch(messages.slice(index, index + 100));
  }
  return { method: "queue", reason, count: messages.length, enqueuedAt: (/* @__PURE__ */ new Date()).toISOString() };
}
__name(enqueueGrassJob, "enqueueGrassJob");
__name2(enqueueGrassJob, "enqueueGrassJob");
async function resumeGrassJob(env, job, ctx, reason) {
  for (const item of job.items || []) {
    if (item.status === "running") {
      item.status = "queued";
      item.error = null;
      item.resumedAt = (/* @__PURE__ */ new Date()).toISOString();
    }
  }
  job.status = "queued";
  job.finishedAt = null;
  await writeGrassJob(env, job);
  await enqueueGrassJob(env, job.id, ctx, reason);
  return await readGrassJob(env, job.id) || job;
}
__name(resumeGrassJob, "resumeGrassJob");
__name2(resumeGrassJob, "resumeGrassJob");
async function processGrassJobItem(env, jobId, itemId, fallbackIndex, options = {}) {
  let job = await readGrassJob(env, jobId);
  if (!job || isGrassJobTerminal(job.status)) return;
  const foundIndex = (job.items || []).findIndex((item2) => item2.id === itemId);
  const index = foundIndex >= 0 ? foundIndex : fallbackIndex;
  const item = job.items[index];
  if (!item || ["complete", "failed", "cancelled"].includes(item.status)) {
    await finalizeGrassJob(env, jobId);
    return;
  }
  if (item.status === "running" && !options.force) {
    const attemptedAt = grassItemAttemptTime(item);
    if (Number.isFinite(attemptedAt) && Date.now() - attemptedAt <= GRASS_JOB_STALE_AFTER_MS) return;
  }
  item.status = "running";
  item.startedAt = item.startedAt || (/* @__PURE__ */ new Date()).toISOString();
  item.lastAttemptAt = (/* @__PURE__ */ new Date()).toISOString();
  item.error = null;
  job.status = "running";
  job.startedAt = job.startedAt || (/* @__PURE__ */ new Date()).toISOString();
  job.finishedAt = null;
  await writeGrassJob(env, job);
  try {
    const source = await grassJobBlobPart(env, item.sourceKey, item.originalName);
    const background = await grassJobBackgroundPart(env, job);
    const references = await grassJobReferenceParts(job.referenceUrls || []);
    const generated = await generateGrassJobImage(env, source, background, item.prompt, job.quality, references, options);
    const latest = await readGrassJob(env, jobId);
    if (!latest || latest.status === "cancelled") return;
    const latestIndex = (latest.items || []).findIndex((entry) => entry.id === item.id);
    const latestItem = latest.items[latestIndex >= 0 ? latestIndex : index];
    if (!latestItem || latestItem.status === "cancelled") return;
    const bytes = new Uint8Array(await generated.blob.arrayBuffer());
    const filename = outputGrassJobFilename(item.originalName, generated.blob.type);
    const key = `${grassJobPrefix(jobId)}outputs/${String((latestIndex >= 0 ? latestIndex : index) + 1).padStart(2, "0")}-${crypto.randomUUID()}-${filename}`;
    await env.BUCKET.put(key, bytes, {
      httpMetadata: { contentType: generated.blob.type || "image/png", cacheControl: "public, max-age=31536000, immutable" },
      customMetadata: { createdBy: "esntls-grass-job", source: item.originalName || "" }
    });
    latestItem.status = "complete";
    latestItem.finishedAt = (/* @__PURE__ */ new Date()).toISOString();
    latestItem.error = null;
    latestItem.result = {
      key,
      url: PUBLIC_BASE + key,
      filename,
      contentType: generated.blob.type || "image/png",
      size: bytes.byteLength,
      model: generated.model,
      imageSize: generated.size,
      fallbackReason: generated.fallbackReason || ""
    };
    await writeGrassJob(env, latest);
  } catch (error) {
    const latest = await readGrassJob(env, jobId);
    if (!latest || latest.status === "cancelled") return;
    const latestIndex = (latest.items || []).findIndex((entry) => entry.id === item.id);
    const latestItem = latest.items[latestIndex >= 0 ? latestIndex : index];
    if (latestItem && latestItem.status !== "cancelled") {
      latestItem.status = "failed";
      latestItem.finishedAt = (/* @__PURE__ */ new Date()).toISOString();
      latestItem.error = error.message || "Generation failed";
      await writeGrassJob(env, latest);
    }
  }
  await finalizeGrassJob(env, jobId);
}
__name(processGrassJobItem, "processGrassJobItem");
__name2(processGrassJobItem, "processGrassJobItem");
async function generateGrassJobImage(env, source, background, prompt, quality, references, options = {}) {
  const timeoutMs = Math.max(15e3, Number(options.timeoutMs || env.GRASS_JOB_OPENAI_TIMEOUT_MS || GRASS_JOB_OPENAI_TIMEOUT_MS));
  try {
    return await requestOpenAIGrassImageEdit(
      env,
      source,
      background,
      prompt,
      env.OPENAI_GRASS_IMAGE_MODEL || env.OPENAI_IMAGE_MODEL || "gpt-image-2",
      env.OPENAI_GRASS_IMAGE_SIZE || "768x1024",
      quality,
      references,
      { timeoutMs }
    );
  } catch (primaryError) {
    if (/timed out after/i.test(primaryError.message || "")) throw primaryError;
    const result = await requestOpenAIGrassImageEdit(
      env,
      source,
      background,
      prompt,
      env.OPENAI_GRASS_FALLBACK_MODEL || "gpt-image-1",
      env.OPENAI_GRASS_FALLBACK_SIZE || "1024x1536",
      quality,
      references,
      { timeoutMs }
    );
    return { ...result, fallbackReason: primaryError.message };
  }
}
__name(generateGrassJobImage, "generateGrassJobImage");
__name2(generateGrassJobImage, "generateGrassJobImage");
async function finalizeGrassJob(env, jobId) {
  const job = await readGrassJob(env, jobId);
  if (!job) return null;
  job.completed = (job.items || []).filter((item) => item.status === "complete").length;
  job.failed = (job.items || []).filter((item) => item.status === "failed").length;
  job.cancelled = (job.items || []).filter((item) => item.status === "cancelled").length;
  const total = job.total || (job.items || []).length || 0;
  if (job.status === "cancelled") {
    job.finishedAt = job.finishedAt || (/* @__PURE__ */ new Date()).toISOString();
  } else if (job.completed + job.failed + job.cancelled >= total) {
    job.status = job.completed === total ? "complete" : job.completed > 0 ? "partial" : job.cancelled ? "cancelled" : "failed";
    job.finishedAt = (/* @__PURE__ */ new Date()).toISOString();
  } else {
    job.status = "running";
    job.finishedAt = null;
  }
  await writeGrassJob(env, job);
  return job;
}
__name(finalizeGrassJob, "finalizeGrassJob");
__name2(finalizeGrassJob, "finalizeGrassJob");
function grassItemAttemptTime(item) {
  return Date.parse(item.lastAttemptAt || item.startedAt || item.createdAt || "");
}
__name(grassItemAttemptTime, "grassItemAttemptTime");
__name2(grassItemAttemptTime, "grassItemAttemptTime");
function resetStaleGrassJobItems(job, force = false) {
  const now = Date.now();
  let reset = 0;
  for (const item of job.items || []) {
    if (item.status !== "running") continue;
    const attemptAt = grassItemAttemptTime(item);
    const stale = !Number.isFinite(attemptAt) || now - attemptAt > GRASS_JOB_STALE_AFTER_MS;
    if (!force && !stale) continue;
    item.status = "queued";
    item.error = null;
    item.resumedAt = (/* @__PURE__ */ new Date()).toISOString();
    reset++;
  }
  if (reset) {
    job.status = "queued";
    job.finishedAt = null;
  }
  return reset;
}
__name(resetStaleGrassJobItems, "resetStaleGrassJobItems");
__name2(resetStaleGrassJobItems, "resetStaleGrassJobItems");
async function processNextGrassJobItem(env, jobId, options = {}) {
  let job = await readGrassJob(env, jobId);
  if (!job) throw new Error("Background job was not found");
  if (isGrassJobTerminal(job.status)) return job;
  const reset = resetStaleGrassJobItems(job, !!options.force);
  if (reset) await writeGrassJob(env, job);
  job = await readGrassJob(env, jobId) || job;
  if ((job.items || []).some((item2) => item2.status === "running")) return job;
  const index = (job.items || []).findIndex((item2) => item2.status === "queued");
  if (index < 0) return await finalizeGrassJob(env, jobId) || job;
  const item = job.items[index];
  await processGrassJobItem(env, jobId, item.id, index, {
    timeoutMs: Math.max(15e3, Number(options.timeoutMs || env.GRASS_JOB_FOREGROUND_TIMEOUT_MS || GRASS_JOB_FOREGROUND_TIMEOUT_MS))
  });
  return await readGrassJob(env, jobId) || job;
}
__name(processNextGrassJobItem, "processNextGrassJobItem");
__name2(processNextGrassJobItem, "processNextGrassJobItem");
function grassJobPrefix(jobId) {
  return `${GRASS_JOB_ROOT}${jobId}/`;
}
__name(grassJobPrefix, "grassJobPrefix");
__name2(grassJobPrefix, "grassJobPrefix");
function grassJobRecordKey(jobId) {
  return `${grassJobPrefix(jobId)}job.json`;
}
__name(grassJobRecordKey, "grassJobRecordKey");
__name2(grassJobRecordKey, "grassJobRecordKey");
async function readGrassJob(env, jobId) {
  const object = await env.BUCKET.get(grassJobRecordKey(jobId));
  if (!object) return null;
  return await object.json();
}
__name(readGrassJob, "readGrassJob");
__name2(readGrassJob, "readGrassJob");
async function writeGrassJob(env, job) {
  const record = { ...job, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
  await env.BUCKET.put(grassJobRecordKey(job.id), JSON.stringify(record, null, 2) + "\n", {
    httpMetadata: { contentType: JSON_CONTENT_TYPE, cacheControl: "private, max-age=0, no-store" },
    customMetadata: { createdBy: "esntls-grass-job", role: "record" }
  });
  return record;
}
__name(writeGrassJob, "writeGrassJob");
__name2(writeGrassJob, "writeGrassJob");
function isGrassJobTerminal(status) {
  return GRASS_JOB_TERMINAL_STATUSES.includes(String(status || ""));
}
__name(isGrassJobTerminal, "isGrassJobTerminal");
__name2(isGrassJobTerminal, "isGrassJobTerminal");
function isStaleGrassJob(job) {
  if (!job || isGrassJobTerminal(job.status)) return false;
  if (job.queue?.method === "queue") return false;
  const updatedAt = Date.parse(job.updatedAt || job.startedAt || job.createdAt || "");
  if (!Number.isFinite(updatedAt)) return false;
  const incomplete = Number(job.completed || 0) + Number(job.failed || 0) + Number(job.cancelled || 0) < Number(job.total || job.items?.length || 0);
  return incomplete && Date.now() - updatedAt > GRASS_JOB_STALE_AFTER_MS;
}
__name(isStaleGrassJob, "isStaleGrassJob");
__name2(isStaleGrassJob, "isStaleGrassJob");
function publicGrassJob(job, options = {}) {
  const includeItems = options.includeItems !== false;
  const publicValue = {
    id: job.id,
    status: job.status,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    startedAt: job.startedAt || null,
    finishedAt: job.finishedAt || null,
    quality: job.quality || "medium",
    total: job.total || job.items?.length || 0,
    completed: job.completed || 0,
    failed: job.failed || 0,
    cancelled: job.cancelled || 0
  };
  if (includeItems) {
    publicValue.items = (job.items || []).map((item, index) => ({
      id: item.id,
      status: item.status,
      originalName: item.originalName || `product-${index + 1}.jpg`,
      error: item.error || null,
      result: item.result || null
    }));
  }
  return publicValue;
}
__name(publicGrassJob, "publicGrassJob");
__name2(publicGrassJob, "publicGrassJob");
async function grassJobBlobPart(env, key, fallbackFilename) {
  const object = await env.BUCKET.get(key);
  if (!object) throw new Error("Stored job source image was not found");
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  const contentType = requireOpenAIImageMime(normalizeOpenAIImageMime(headers.get("content-type"), fallbackFilename || key), fallbackFilename || key);
  return {
    blob: new Blob([await object.arrayBuffer()], { type: contentType }),
    type: contentType,
    filename: fallbackFilename || key.split("/").pop() || "image.jpg"
  };
}
__name(grassJobBlobPart, "grassJobBlobPart");
__name2(grassJobBlobPart, "grassJobBlobPart");
async function grassJobBackgroundPart(env, job) {
  if (job.background?.kind === "stored" && job.background.key) {
    return await grassJobBlobPart(env, job.background.key, job.background.filename || "esntls-background.jpg");
  }
  const url = job.background?.url || env.GRASS_BACKGROUND_IMAGE_URL || DEFAULT_GRASS_BACKGROUND_URL;
  return await fetchImageBlob(url, "Grass background image");
}
__name(grassJobBackgroundPart, "grassJobBackgroundPart");
__name2(grassJobBackgroundPart, "grassJobBackgroundPart");
async function grassJobReferenceParts(referenceUrls) {
  const references = [];
  for (const referenceUrl of (referenceUrls || []).slice(0, 6)) {
    references.push(await fetchImageBlob(referenceUrl, "Reference image"));
  }
  return references;
}
__name(grassJobReferenceParts, "grassJobReferenceParts");
__name2(grassJobReferenceParts, "grassJobReferenceParts");
function safeJobFilename(value) {
  const clean = String(value || "image.jpg").replace(/[\/'\\?%*:|"<>]/g, "-").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-+|-+$/g, "").slice(0, 96);
  return clean || "image.jpg";
}
__name(safeJobFilename, "safeJobFilename");
__name2(safeJobFilename, "safeJobFilename");
function extensionForContentType(contentType) {
  const type = String(contentType || "").split(";")[0].trim().toLowerCase();
  if (type === "image/jpeg" || type === "image/jpg") return "jpg";
  if (type === "image/webp") return "webp";
  if (type === "image/gif") return "gif";
  if (type === "image/avif") return "avif";
  return "png";
}
__name(extensionForContentType, "extensionForContentType");
__name2(extensionForContentType, "extensionForContentType");
function outputGrassJobFilename(originalName, contentType) {
  const base = safeJobFilename(originalName || "esntls-grass-output.png").replace(/\.[a-z0-9]+$/i, "") || "esntls-grass-output";
  return `${base}-grass.${extensionForContentType(contentType)}`;
}
__name(outputGrassJobFilename, "outputGrassJobFilename");
__name2(outputGrassJobFilename, "outputGrassJobFilename");
function validateR2ObjectKey(value, label) {
  const key = String(value || "").trim();
  if (!key) throw new Error(`${label} is required`);
  if (key.startsWith("/") || key.includes("..") || key.includes("\\")) throw new Error(`${label} is invalid`);
  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]{0,240}$/.test(key)) throw new Error(`${label} contains unsupported characters`);
  return key;
}
__name(validateR2ObjectKey, "validateR2ObjectKey");
__name2(validateR2ObjectKey, "validateR2ObjectKey");
function validateR2ImageKey(value, label) {
  const key = validateR2ObjectKey(value, label);
  if (!/\.(?:jpe?g|png|webp|gif|avif)$/i.test(key)) throw new Error(`${label} must be an image key`);
  return key;
}
__name(validateR2ImageKey, "validateR2ImageKey");
__name2(validateR2ImageKey, "validateR2ImageKey");
function contentTypeFromImageKey(key) {
  if (/\.jpe?g$/i.test(key)) return "image/jpeg";
  if (/\.png$/i.test(key)) return "image/png";
  if (/\.webp$/i.test(key)) return "image/webp";
  if (/\.gif$/i.test(key)) return "image/gif";
  if (/\.avif$/i.test(key)) return "image/avif";
  return "application/octet-stream";
}
__name(contentTypeFromImageKey, "contentTypeFromImageKey");
__name2(contentTypeFromImageKey, "contentTypeFromImageKey");
async function getSupplierSheetImage(req, env, parts) {
  if (!env.BUCKET) return json({ error: "BUCKET binding is not configured" }, 500);
  let key;
  try {
    key = validateR2ImageKey(parts.slice(1).map((part) => decodeURIComponent(part)).join("/"), "image key");
  } catch {
    return json({ error: "Invalid image key" }, 400);
  }
  const object = await env.BUCKET.get(key);
  if (!object) return json({ error: "Image not found" }, 404);
  const headers = new Headers(cors);
  object.writeHttpMetadata(headers);
  if (!headers.get("Content-Type")) headers.set("Content-Type", contentTypeFromImageKey(key));
  if (!headers.get("Cache-Control")) headers.set("Cache-Control", "public, max-age=86400");
  headers.set("X-Robots-Tag", "noindex");
  return new Response(req.method === "HEAD" ? null : object.body, { headers });
}
__name(getSupplierSheetImage, "getSupplierSheetImage");
__name2(getSupplierSheetImage, "getSupplierSheetImage");
async function copyR2Object(env, requestBody) {
  if (!env.BUCKET) throw new Error("BUCKET binding is not configured");
  const sourceKey = validateR2ImageKey(requestBody.sourceKey, "sourceKey");
  const destKey = validateR2ImageKey(requestBody.destKey, "destKey");
  const object = await env.BUCKET.get(sourceKey);
  if (!object) throw new Error("Source image was not found");
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  const contentType = normalizeOpenAIImageMime(headers.get("content-type"), sourceKey);
  await env.BUCKET.put(destKey, await object.arrayBuffer(), {
    httpMetadata: { contentType, cacheControl: "public, max-age=31536000, immutable" },
    customMetadata: { createdBy: "esntls-admin-copy", sourceKey }
  });
  return { ok: true, sourceKey, key: destKey, url: PUBLIC_BASE + destKey };
}
__name(copyR2Object, "copyR2Object");
__name2(copyR2Object, "copyR2Object");
function sourceImageFromRequestBody(value) {
  const source = value && typeof value === "object" ? value : null;
  const base64 = String(source?.base64 || "").replace(/^data:[^;]+;base64,/, "");
  if (!base64) return null;
  const filename = slugify(source.filename || "source-image") || "source-image";
  const type = normalizeOpenAIImageMime(source.contentType, filename);
  return { blob: base64ToBlob(base64, type), type, filename };
}
__name(sourceImageFromRequestBody, "sourceImageFromRequestBody");
__name2(sourceImageFromRequestBody, "sourceImageFromRequestBody");
function studioMediaKeyFromUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  let url;
  try {
    url = new URL(raw);
  } catch {
    return "";
  }
  if (!url.pathname.startsWith("/media/")) return "";
  const key = url.pathname.slice("/media/".length).split("/").map((part) => decodeURIComponent(part)).join("/");
  return key.startsWith("photo-studio-v2/generated/") ? key : "";
}
__name(studioMediaKeyFromUrl, "studioMediaKeyFromUrl");
__name2(studioMediaKeyFromUrl, "studioMediaKeyFromUrl");
async function sourceImageFromStudioMedia(env, value) {
  if (!env.ESNTLS_STUDIO_MEDIA) return null;
  const key = studioMediaKeyFromUrl(value);
  if (!key) return null;
  const object = await env.ESNTLS_STUDIO_MEDIA.get(key);
  if (!object) return null;
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  const filename = slugify(key.split("/").pop()) || "source-image";
  const type = normalizeOpenAIImageMime(headers.get("content-type"), filename);
  return { blob: new Blob([await object.arrayBuffer()], { type }), type, filename };
}
__name(sourceImageFromStudioMedia, "sourceImageFromStudioMedia");
__name2(sourceImageFromStudioMedia, "sourceImageFromStudioMedia");
async function generateBlankImage(env, product, sourceOverride = null) {
  if (!env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY env var not set");
  if (!product.image) throw new Error("Product is missing an image");
  const source = sourceOverride || await sourceImageFromStudioMedia(env, product.image) || await fetchImageBlob(product.image, "Source image");
  let background = null;
  const backgroundUrls = splitList(env.SHOPIFY_BLANK_BACKGROUND_URL);
  if (!backgroundUrls.length) backgroundUrls.push(DEFAULT_BACKGROUND_URL, FALLBACK_BACKGROUND_URL);
  for (const backgroundUrl of backgroundUrls) {
    try {
      background = await fetchImageBlob(backgroundUrl, "Background image");
      break;
    } catch {
      background = null;
    }
  }
  return requestOpenAIImageEdit(
    env,
    product,
    source,
    background,
    env.OPENAI_IMAGE_MODEL || "gpt-image-2",
    env.OPENAI_IMAGE_SIZE || "1024x1024"
  );
}
__name(generateBlankImage, "generateBlankImage");
__name2(generateBlankImage, "generateBlankImage");
var cachedShopifyAccessToken = null;
var cachedShopifyAccessTokenExpiresAt = 0;
async function getShopifyAccessToken(env) {
  if (env.SHOPIFY_CLIENT_ID && env.SHOPIFY_CLIENT_SECRET) {
    try {
      return await getShopifyClientCredentialsToken(env);
    } catch (error) {
      if (!env.SHOPIFY_ADMIN_ACCESS_TOKEN) throw error;
      if (!/app_not_installed/i.test(error.message)) throw error;
    }
  }
  if (env.SHOPIFY_ADMIN_ACCESS_TOKEN) return env.SHOPIFY_ADMIN_ACCESS_TOKEN;
  throw new Error("Set SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET, or replace SHOPIFY_ADMIN_ACCESS_TOKEN with a valid Shopify Admin API access token.");
}
__name(getShopifyAccessToken, "getShopifyAccessToken");
__name2(getShopifyAccessToken, "getShopifyAccessToken");
async function getShopifyClientCredentialsToken(env) {
  if (cachedShopifyAccessToken && Date.now() < cachedShopifyAccessTokenExpiresAt - 6e4) return cachedShopifyAccessToken;
  const body = new URLSearchParams({
    client_id: env.SHOPIFY_CLIENT_ID,
    client_secret: env.SHOPIFY_CLIENT_SECRET,
    grant_type: "client_credentials"
  });
  const response = await fetch(`https://${shopifyStoreDomain(env)}/admin/oauth/access_token`, {
    method: "POST",
    headers: {
      "Accept": "application/json",
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body
  });
  const data = await readJsonResponse(response);
  if (!response.ok || !data.access_token) throw new Error(`Shopify access token request failed: ${JSON.stringify(data)}`);
  cachedShopifyAccessToken = data.access_token;
  cachedShopifyAccessTokenExpiresAt = Date.now() + Number(data.expires_in || 86400) * 1e3;
  return cachedShopifyAccessToken;
}
__name(getShopifyClientCredentialsToken, "getShopifyClientCredentialsToken");
__name2(getShopifyClientCredentialsToken, "getShopifyClientCredentialsToken");
async function shopifyGraphql(env, query, variables) {
  const response = await fetch(`https://${shopifyStoreDomain(env)}/admin/api/${SHOPIFY_API_VERSION}/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": await getShopifyAccessToken(env)
    },
    body: JSON.stringify({ query, variables })
  });
  const data = await readJsonResponse(response);
  if (!response.ok || data.errors?.length) {
    const details = JSON.stringify(data.errors || data);
    if (response.status === 401 || /Invalid API key or access token/i.test(details)) {
      throw new Error("Shopify authentication failed. Add SHOPIFY_CLIENT_ID and SHOPIFY_CLIENT_SECRET from the installed Shopify app, or replace SHOPIFY_ADMIN_ACCESS_TOKEN with a valid Admin API access token.");
    }
    throw new Error(`Shopify GraphQL failed: ${details}`);
  }
  return data.data;
}
__name(shopifyGraphql, "shopifyGraphql");
__name2(shopifyGraphql, "shopifyGraphql");
async function getShopifyPaymentsPayouts(env, requestBody = {}) {
  const first = clampInteger(requestBody.first || 25, 25, 1, 50);
  const query = safeMessageLine(requestBody.query || "");
  const data = await shopifyGraphql(env, SHOPIFY_PAYMENTS_PAYOUTS_QUERY, {
    first,
    query: query || null,
    reverse: requestBody.reverse !== false
  });
  const account = data.shopifyPaymentsAccount;
  if (!account) throw new Error("Shopify Payments account was not returned. The store might not use Shopify Payments, or the app is missing Payments access.");
  const payouts = account.payouts?.nodes || [];
  const upcomingStatuses = /* @__PURE__ */ new Set(["SCHEDULED", "IN_TRANSIT", "PENDING"]);
  return {
    ok: true,
    shop: data.shop,
    balance: account.balance || [],
    payoutSchedule: null,
    upcomingPayouts: payouts.filter((payout) => upcomingStatuses.has(String(payout.status || "").toUpperCase())),
    recentPayouts: payouts,
    pageInfo: account.payouts?.pageInfo || null,
    checkedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
__name(getShopifyPaymentsPayouts, "getShopifyPaymentsPayouts");
__name2(getShopifyPaymentsPayouts, "getShopifyPaymentsPayouts");
async function launchFootwearBundleDiscount(env, bundle) {
  const code = bundle.code;
  const existingData = await shopifyGraphql(env, DISCOUNT_BY_CODE_QUERY, { code });
  const existing = existingData.codeDiscountNodeByCode;
  const object = await env.BUCKET.get("products.json");
  if (!object) throw new Error("products.json was not found in R2");
  const payload = JSON.parse(await object.text());
  const products = Array.isArray(payload) ? payload : Array.isArray(payload.products) ? payload.products : [];
  const productIds = [...new Set(products.filter((product) => String(product.brand || "").toLowerCase() === bundle.brand).map((product) => product.shopifyPlaceholder?.shopifyProductId || product.shopifyProductId).filter(Boolean))];
  if (productIds.length < 2) throw new Error(`At least two linked ${bundle.label} Shopify products are required`);
  const input = {
    title: bundle.title,
    code,
    startsAt: new Date(Date.now() - 6e4).toISOString(),
    context: { all: "ALL" },
    minimumRequirement: { quantity: { greaterThanOrEqualToQuantity: "2" } },
    customerGets: {
      value: { discountAmount: { amount: bundle.discountAmount, appliesOnEachItem: false } },
      items: { products: { productsToAdd: productIds } }
    },
    combinesWith: { orderDiscounts: false, productDiscounts: false, shippingDiscounts: true }
  };
  const updateInput = { ...input };
  delete updateInput.code;
  const data = existing ? await shopifyGraphql(env, B30_DISCOUNT_UPDATE_MUTATION, { id: existing.id, input: updateInput }) : await shopifyGraphql(env, B30_DISCOUNT_CREATE_MUTATION, { input });
  const result = existing ? data.discountCodeBasicUpdate : data.discountCodeBasicCreate;
  if (result.userErrors.length) throw new Error(`Shopify ${bundle.label} discount failed: ${JSON.stringify(result.userErrors)}`);
  return {
    ok: true,
    status: existing ? "updated" : "created",
    eligibleProductCount: productIds.length,
    id: result.codeDiscountNode.id,
    discount: result.codeDiscountNode.codeDiscount
  };
}
__name(launchFootwearBundleDiscount, "launchFootwearBundleDiscount");
__name2(launchFootwearBundleDiscount, "launchFootwearBundleDiscount");
async function launchB30BundleDiscount(env) {
  return launchFootwearBundleDiscount(env, {
    brand: "b30",
    label: "B30",
    code: "B30PAIR",
    title: "Any 2 B30s for GBP 179.99",
    discountAmount: "19.99"
  });
}
__name(launchB30BundleDiscount, "launchB30BundleDiscount");
__name2(launchB30BundleDiscount, "launchB30BundleDiscount");
async function launchB22BundleDiscount(env) {
  return launchFootwearBundleDiscount(env, {
    brand: "b22",
    label: "B22",
    code: "B22PAIR",
    title: "Any 2 B22s for GBP 229.99",
    discountAmount: "29.99"
  });
}
__name(launchB22BundleDiscount, "launchB22BundleDiscount");
__name2(launchB22BundleDiscount, "launchB22BundleDiscount");
async function launchAirProAddonDiscount(env) {
  const code = "AIRPROADDON";
  const existingData = await shopifyGraphql(env, DISCOUNT_BY_CODE_QUERY, { code });
  const existing = existingData.codeDiscountNodeByCode;
  const object = await env.BUCKET.get("products.json");
  if (!object) throw new Error("products.json was not found in R2");
  const payload = JSON.parse(await object.text());
  const products = Array.isArray(payload) ? payload : Array.isArray(payload.products) ? payload.products : [];
  const airProProduct = products.find((product) => String(product.id) === "54" || /\bair\s*pro\b/i.test(String(product.name || product.title || "")));
  const shopifyProductId = airProProduct?.shopifyPlaceholder?.shopifyProductId || airProProduct?.shopifyProductId;
  if (!shopifyProductId) throw new Error("Linked Air Pro Shopify product was not found");
  const otherProductIds = [...new Set(products.filter((product) => product !== airProProduct).map((product) => product.shopifyPlaceholder?.shopifyProductId || product.shopifyProductId).filter(Boolean).filter((productId) => productId !== shopifyProductId))];
  if (!otherProductIds.length) throw new Error("No linked Shopify products were found for the Air Pro add-on requirement");
  const input = {
    title: "Air Pro add-on - GBP 10 off",
    code,
    startsAt: new Date(Date.now() - 6e4).toISOString(),
    usesPerOrderLimit: 1,
    customerBuys: {
      value: { quantity: "1" },
      items: { products: { productsToAdd: otherProductIds } }
    },
    customerGets: {
      value: { discountOnQuantity: { quantity: "1", effect: { amount: "10.00" } } },
      items: { products: { productsToAdd: [shopifyProductId] } }
    },
    customerSelection: { all: true },
    combinesWith: { orderDiscounts: false, productDiscounts: true, shippingDiscounts: true }
  };
  const updateInput = { ...input };
  delete updateInput.code;
  const data = existing ? await shopifyGraphql(env, BXGY_DISCOUNT_UPDATE_MUTATION, { id: existing.id, input: updateInput }) : await shopifyGraphql(env, BXGY_DISCOUNT_CREATE_MUTATION, { input });
  const result = existing ? data.discountCodeBxgyUpdate : data.discountCodeBxgyCreate;
  if (result.userErrors.length) throw new Error(`Shopify Air Pro discount failed: ${JSON.stringify(result.userErrors)}`);
  return {
    ok: true,
    status: existing ? "updated" : "created",
    code,
    shopifyProductId,
    eligibleProductCount: otherProductIds.length,
    id: result.codeDiscountNode.id,
    discount: result.codeDiscountNode.codeDiscount
  };
}
__name(launchAirProAddonDiscount, "launchAirProAddonDiscount");
__name2(launchAirProAddonDiscount, "launchAirProAddonDiscount");
async function launchTelegramDiscount(env) {
  const code = "TELEGRAM5";
  const existingData = await shopifyGraphql(env, DISCOUNT_BY_CODE_QUERY, { code });
  const existing = existingData.codeDiscountNodeByCode;
  const input = {
    title: "Join Telegram - GBP 5 off",
    code,
    startsAt: new Date(Date.now() - 6e4).toISOString(),
    context: { all: "ALL" },
    customerGets: {
      value: { discountAmount: { amount: "5.00", appliesOnEachItem: false } },
      items: { all: true }
    },
    combinesWith: { orderDiscounts: false, productDiscounts: false, shippingDiscounts: true }
  };
  const updateInput = { ...input };
  delete updateInput.code;
  const data = existing ? await shopifyGraphql(env, B30_DISCOUNT_UPDATE_MUTATION, { id: existing.id, input: updateInput }) : await shopifyGraphql(env, B30_DISCOUNT_CREATE_MUTATION, { input });
  const result = existing ? data.discountCodeBasicUpdate : data.discountCodeBasicCreate;
  if (result.userErrors.length) throw new Error(`Shopify Telegram discount failed: ${JSON.stringify(result.userErrors)}`);
  return {
    ok: true,
    status: existing ? "updated" : "created",
    code,
    id: result.codeDiscountNode.id,
    discount: result.codeDiscountNode.codeDiscount
  };
}
__name(launchTelegramDiscount, "launchTelegramDiscount");
__name2(launchTelegramDiscount, "launchTelegramDiscount");
async function launchB30TelegramDiscount(env) {
  const code = "B30TG";
  const existingData = await shopifyGraphql(env, DISCOUNT_BY_CODE_QUERY, { code });
  const existing = existingData.codeDiscountNodeByCode;
  const object = await env.BUCKET.get("products.json");
  if (!object) throw new Error("products.json was not found in R2");
  const payload = JSON.parse(await object.text());
  const products = Array.isArray(payload) ? payload : Array.isArray(payload.products) ? payload.products : [];
  const productIds = [...new Set(products.filter((product) => String(product.brand || "").toLowerCase() === "b30").map((product) => product.shopifyPlaceholder?.shopifyProductId || product.shopifyProductId).filter(Boolean))];
  if (!productIds.length) throw new Error("No linked B30 Shopify products were found");
  const input = {
    title: "Telegram B30 - GBP 10 off",
    code,
    startsAt: new Date(Date.now() - 6e4).toISOString(),
    context: { all: "ALL" },
    customerGets: {
      value: { discountAmount: { amount: "10.00", appliesOnEachItem: false } },
      items: { products: { productsToAdd: productIds } }
    },
    combinesWith: { orderDiscounts: false, productDiscounts: false, shippingDiscounts: true }
  };
  const updateInput = { ...input };
  delete updateInput.code;
  const data = existing ? await shopifyGraphql(env, B30_DISCOUNT_UPDATE_MUTATION, { id: existing.id, input: updateInput }) : await shopifyGraphql(env, B30_DISCOUNT_CREATE_MUTATION, { input });
  const result = existing ? data.discountCodeBasicUpdate : data.discountCodeBasicCreate;
  if (result.userErrors.length) throw new Error(`Shopify B30 Telegram discount failed: ${JSON.stringify(result.userErrors)}`);
  return {
    ok: true,
    status: existing ? "updated" : "created",
    code,
    eligibleProductCount: productIds.length,
    id: result.codeDiscountNode.id,
    discount: result.codeDiscountNode.codeDiscount
  };
}
__name(launchB30TelegramDiscount, "launchB30TelegramDiscount");
__name2(launchB30TelegramDiscount, "launchB30TelegramDiscount");
async function findExistingShopifyProduct(env, product) {
  const tagged = await shopifyGraphql(env, PRODUCT_SEARCH_QUERY, {
    query: `(tag:ESNTLS-SOURCE-ID-${product.id}) OR (tag:ESNTLS-ID-${product.id})`
  });
  if (tagged.products.nodes[0]) return tagged.products.nodes[0];
  const bySku = await shopifyGraphql(env, PRODUCT_SEARCH_QUERY, {
    query: `sku:ESNTLS-${product.id}-`
  });
  const found = (bySku.products.nodes || []).find((node) => !String(node.handle || "").startsWith("esntls-fast-"));
  return found || null;
}
__name(findExistingShopifyProduct, "findExistingShopifyProduct");
__name2(findExistingShopifyProduct, "findExistingShopifyProduct");
async function uploadProductImageToShopify(env, product, imageBlob) {
  const mimeType = normalizeOpenAIImageMime(imageBlob && imageBlob.type, "blank.jpg");
  const extension = mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg";
  const filename = `${slugify(product.id)}-${slugify(product.title)}-blank.${extension}`;
  const staged = await shopifyGraphql(env, STAGED_UPLOAD_MUTATION, {
    input: [{ filename, mimeType, httpMethod: "POST", resource: "PRODUCT_IMAGE" }]
  });
  const errors = staged.stagedUploadsCreate.userErrors;
  if (errors.length) throw new Error(`Shopify staged upload failed: ${JSON.stringify(errors)}`);
  const target = staged.stagedUploadsCreate.stagedTargets[0];
  const form = new FormData();
  for (const parameter of target.parameters) form.append(parameter.name, parameter.value);
  const currentType = String(imageBlob && imageBlob.type || "").split(";")[0].trim().toLowerCase();
  const uploadBlob = currentType === mimeType ? imageBlob : new Blob([await imageBlob.arrayBuffer()], { type: mimeType });
  form.append("file", uploadBlob, filename);
  const uploadResponse = await fetch(target.url, { method: "POST", body: form });
  if (!uploadResponse.ok) throw new Error(`Shopify staged file POST failed: ${uploadResponse.status} ${await uploadResponse.text()}`);
  return { resourceUrl: target.resourceUrl, filename };
}
__name(uploadProductImageToShopify, "uploadProductImageToShopify");
__name2(uploadProductImageToShopify, "uploadProductImageToShopify");
async function uploadExistingProductImageToShopify(env, product) {
  if (!product.image) throw new Error("Product is missing an image");
  const source = await sourceImageFromStudioMedia(env, product.image) || await fetchImageBlob(product.image, "Source image");
  return uploadProductImageToShopify(env, product, source.blob);
}
__name(uploadExistingProductImageToShopify, "uploadExistingProductImageToShopify");
__name2(uploadExistingProductImageToShopify, "uploadExistingProductImageToShopify");
async function publishProductToOnlineStore(env, productId) {
  if (env.SHOPIFY_PUBLISH_ONLINE_STORE === "false") return null;
  const publications = await shopifyGraphql(env, PUBLICATIONS_QUERY, {});
  const publication = publications.publications.nodes.find((node) => node.name === "Online Store");
  if (!publication) throw new Error("Could not find the Shopify Online Store publication.");
  const data = await shopifyGraphql(env, PUBLISHABLE_PUBLISH_MUTATION, { id: productId, publicationId: publication.id });
  const errors = data.publishablePublish.userErrors;
  if (errors.length) throw new Error(`Shopify publishablePublish failed: ${JSON.stringify(errors)}`);
  return data.publishablePublish.publishable;
}
__name(publishProductToOnlineStore, "publishProductToOnlineStore");
__name2(publishProductToOnlineStore, "publishProductToOnlineStore");
async function activateAndPublishShopifyProduct(env, productId) {
  const updated = await shopifyGraphql(env, PRODUCT_UPDATE_STATUS_MUTATION, {
    product: { id: productId, status: "ACTIVE" }
  });
  const errors = updated.productUpdate.userErrors;
  if (errors.length) throw new Error(`Shopify product status update failed: ${JSON.stringify(errors)}`);
  let published = null;
  try {
    published = await publishProductToOnlineStore(env, productId);
  } catch (error) {
    published = { status: "error", error: error.message };
  }
  return {
    ...updated.productUpdate.product,
    published
  };
}
__name(activateAndPublishShopifyProduct, "activateAndPublishShopifyProduct");
__name2(activateAndPublishShopifyProduct, "activateAndPublishShopifyProduct");
function startingStockPlan(raw) {
  const delivery = String(raw.delivery || "");
  // Standard delivery is always available; the quantity applies only to UK stock.
  if (/7\s*[-–]\s*14/i.test(delivery) && !/next\s*day/i.test(delivery)) return null;
  const quantities = raw.initialShopifyQuantities || null;
  const quantity = raw.initialShopifyQuantity;
  if (!quantities && quantity == null) return null;
  if ((quantities ? Object.values(quantities) : [quantity]).some(value => !Number.isInteger(value) || value < 0 || value > 2147483647))
    throw new Error("Starting stock must be a non-negative whole number");
  const next = /next\s*day/i.test(delivery);
  const standard = /3\s*days?|7\s*[-–]\s*14/i.test(delivery);
  return {quantity, quantities, next, separate: next && standard};
}

// Inventory is set atomically at creation. Retrying an upload must not replenish sold units.
function startingQuantity(stock, variant) {
  if (!stock.quantities) return stock.quantity;
  const label = variant.optionValues.map(option => option.name).join(" / ");
  const size = variant.optionValues.find(option => option.optionName === "Size")?.name;
  return stock.quantities[label] ?? stock.quantities[size] ?? 0;
}

function initialVariantInventory(variants, stock, fastHandle, locationId, unlimitedStandard = false) {
  if (!stock) return unlimitedStandard ? variants.map(variant => ({
    ...variant,
    inventoryItem: {sku:variant.sku, tracked:false},
    inventoryPolicy:"CONTINUE"
  })) : variants;
  return variants.map(({sku, ...variant}) => ({
    ...variant,
    inventoryItem: {sku:fastHandle ? sku.replace(/^(ESNTLS-\d+)-/, "$1-FAST-") : sku, tracked:true},
    inventoryPolicy:"DENY",
    inventoryQuantities:[{locationId, name:"available", quantity:startingQuantity(stock, variant)}]
  }));
}

async function ensureUnlimitedStandardVariants(env, productId) {
  const variants = await deliveryVariants(env, {id:productId});
  if (!variants.length) throw new Error("The standard Shopify checkout item has no variants");
  const updates = variants.filter(variant => variant.inventoryPolicy !== "CONTINUE" || variant.inventoryItem?.tracked);
  if (!updates.length) return;
  const data = await shopifyGraphql(env, PRODUCT_VARIANTS_POLICY_UPDATE_MUTATION, {
    productId,
    variants: updates.map(variant => ({id:variant.id, inventoryPolicy:"CONTINUE", inventoryItem:{tracked:false}}))
  });
  const errors = data.productVariantsBulkUpdate.userErrors;
  if (errors.length) throw new Error(`Shopify standard stock update failed: ${JSON.stringify(errors)}`);
}

async function createShopifyProduct(env, product, imageResourceUrl, visibleTitle, stock = null, fastHandle = "", unlimitedStandard = false) {
  const variantPlan = buildProductVariantPlan(product, env);
  const productSet = await shopifyGraphql(env, PRODUCT_SET_MUTATION, {
    synchronous: true,
    input: {
      title: visibleTitle,
      descriptionHtml: buildDescriptionHtml(),
      vendor: env.SHOPIFY_VENDOR || "ESNTLS Club",
      productType: env.SHOPIFY_PRODUCT_TYPE || "Placeholder",
      status: env.SHOPIFY_PRODUCT_STATUS || "ACTIVE",
      ...(fastHandle ? {handle:fastHandle} : {}),
      tags: fastHandle ? ["ESNTLS-NEXT-DAY", "ESNTLS-FAST-SOURCE-" + product.id] : sourceTags(product),
      productOptions: variantPlan.productOptions,
      variants: initialVariantInventory(variantPlan.variants, stock, fastHandle, env.UK_STOCK_LOCATION_ID || "gid://shopify/Location/94012604666", unlimitedStandard)
    }
  });
  const errors = productSet.productSet.userErrors;
  if (errors.length) throw new Error(`Shopify productSet failed: ${JSON.stringify(errors)}`);
  const created = productSet.productSet.product;
  const mediaUpdate = await shopifyGraphql(env, PRODUCT_UPDATE_MEDIA_MUTATION, {
    product: { id: created.id },
    media: [{ originalSource: imageResourceUrl, mediaContentType: "IMAGE", alt: `${visibleTitle} blank product image` }]
  });
  const mediaErrors = mediaUpdate.productUpdate.userErrors;
  if (mediaErrors.length) throw new Error(`Shopify productUpdate media failed: ${JSON.stringify(mediaErrors)}`);
  await publishProductToOnlineStore(env, created.id);
  return {
    ...created,
    sizes: variantPlan.sizes,
    variationName: variantPlan.variationName,
    variationValues: variantPlan.variationValues,
    variantCount: variantPlan.variants.length,
    shopifyVariants: buildShopifyVariantMap(created.variants?.nodes || [], variantPlan),
    featuredImageUrl: mediaUpdate.productUpdate.product.featuredMedia?.preview?.image?.url || null,
    shopifyUrl: storefrontUrl(env, created.handle)
  };
}
__name(createShopifyProduct, "createShopifyProduct");
__name2(createShopifyProduct, "createShopifyProduct");
async function createWixBackupProduct(env, product, visibleTitle) {
  if (!env.WIX_API_TOKEN || !env.WIX_SITE_ID) {
    return { status: "skipped", reason: "WIX_API_TOKEN or WIX_SITE_ID is not configured" };
  }
  const variantPlan = buildProductVariantPlan(product, env);
  const variantPrice = { actualPrice: { amount: product.price } };
  const options = [];
  if (variantPlan.sizes.length) {
    options.push({
      name: "Size",
      optionRenderType: "TEXT_CHOICES",
      choicesSettings: { choices: variantPlan.sizes.map((size) => ({ choiceType: "CHOICE_TEXT", name: size })) }
    });
  }
  if (variantPlan.variationValues.length) {
    options.push({
      name: variantPlan.variationName,
      optionRenderType: "TEXT_CHOICES",
      choicesSettings: { choices: variantPlan.variationValues.map((value) => ({ choiceType: "CHOICE_TEXT", name: value })) }
    });
  }
  const response = await fetch("https://www.wixapis.com/stores/v3/products", {
    method: "POST",
    headers: {
      Authorization: env.WIX_API_TOKEN,
      "wix-site-id": env.WIX_SITE_ID,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      product: {
        name: visibleTitle,
        visible: true,
        productType: "PHYSICAL",
        physicalProperties: {},
        options,
        variantsInfo: {
          variants: variantPlan.variants.map((variant) => ({
            visible: true,
            choices: variant.optionValues.map((optionValue) => ({
              optionChoiceNames: { optionName: optionValue.optionName, choiceName: optionValue.name, renderType: "TEXT_CHOICES" }
            })),
            price: variantPrice,
            physicalProperties: {}
          }))
        }
      }
    })
  });
  const data = await readJsonResponse(response);
  if (!response.ok) throw new Error(`Wix backup API ${response.status}: ${JSON.stringify(data).slice(0, 500)}`);
  const wixProduct = data.product || {};
  return {
    status: "created",
    id: wixProduct.id,
    name: wixProduct.name,
    slug: wixProduct.slug,
    url: wixProduct.slug ? `https://www.essentialsblanks.net/product-page/${wixProduct.slug}` : ""
  };
}
__name(createWixBackupProduct, "createWixBackupProduct");
__name2(createWixBackupProduct, "createWixBackupProduct");
async function resolveShopifyProductForPriceSync(env, rawProduct, product) {
  const storedId = rawProduct.shopifyPlaceholder?.shopifyProductId || rawProduct.shopifyProductId || "";
  if (storedId) return { id: storedId, source: "stored" };
  const tagged = await findExistingShopifyProduct(env, product);
  if (tagged?.id) return { id: tagged.id, title: tagged.title, handle: tagged.handle, source: "tag" };
  const handle = extractShopifyHandle(rawProduct.link || rawProduct.shopifyPlaceholder?.shopifyUrl, env);
  if (!handle) return null;
  const data = await shopifyGraphql(env, PRODUCT_SEARCH_QUERY, { query: `handle:${handle}` });
  const found = data.products.nodes[0] || null;
  return found ? { id: found.id, title: found.title, handle: found.handle, source: "handle" } : null;
}
__name(resolveShopifyProductForPriceSync, "resolveShopifyProductForPriceSync");
__name2(resolveShopifyProductForPriceSync, "resolveShopifyProductForPriceSync");
async function updateShopifyLinkedPrice(env, rawProduct, product, price) {
  if (!env.SHOPIFY_STORE_DOMAIN) return { status: "skipped", reason: "SHOPIFY_STORE_DOMAIN is not configured" };
  const target = await resolveShopifyProductForPriceSync(env, rawProduct, product);
  if (!target?.id) return { status: "skipped", reason: "No linked Shopify product found" };
  const data = await shopifyGraphql(env, PRODUCT_VARIANTS_QUERY, { id: target.id });
  const shopifyProduct = data.product;
  if (!shopifyProduct) return { status: "skipped", reason: `Shopify product ${target.id} was not found` };
  const variants = shopifyProduct.variants.nodes || [];
  if (!variants.length) return { status: "skipped", reason: "Shopify product has no variants to update" };
  const updated = await shopifyGraphql(env, PRODUCT_VARIANTS_BULK_UPDATE_MUTATION, {
    productId: shopifyProduct.id,
    variants: variants.map((variant) => ({ id: variant.id, price }))
  });
  const payload = updated.productVariantsBulkUpdate;
  if (payload.userErrors.length) throw new Error(`Shopify price update failed: ${JSON.stringify(payload.userErrors)}`);
  return {
    status: "updated",
    productId: shopifyProduct.id,
    title: shopifyProduct.title,
    handle: shopifyProduct.handle,
    url: storefrontUrl(env, shopifyProduct.handle),
    variantCount: payload.productVariants.length,
    source: target.source
  };
}
__name(updateShopifyLinkedPrice, "updateShopifyLinkedPrice");
__name2(updateShopifyLinkedPrice, "updateShopifyLinkedPrice");
async function loadWixCatalogFromR2(env) {
  if (!env.BUCKET) return [];
  const object = await env.BUCKET.get("wix-products.json");
  if (!object) return [];
  try {
    const data = JSON.parse(await object.text());
    return Array.isArray(data.products) ? data.products : [];
  } catch {
    return [];
  }
}
__name(loadWixCatalogFromR2, "loadWixCatalogFromR2");
__name2(loadWixCatalogFromR2, "loadWixCatalogFromR2");
async function resolveWixProductIdsForPriceSync(env, rawProduct) {
  const ids = /* @__PURE__ */ new Set();
  const backupId = rawProduct.wixBackupPlaceholder?.id || rawProduct.wixBackupProductId || rawProduct.wixProductId || "";
  if (backupId) ids.add(String(backupId));
  const slug = extractWixSlug(rawProduct.link || rawProduct.wixBackupPlaceholder?.url || "");
  if (slug) {
    const catalog = await loadWixCatalogFromR2(env);
    const hit = catalog.find(
      (item) => String(item.slug || "").toLowerCase() === slug.toLowerCase() || String(item.url || "").toLowerCase().includes(`/product-page/${slug.toLowerCase()}`)
    );
    if (hit?.id) ids.add(String(hit.id));
    if (!hit?.id && env.WIX_API_TOKEN && env.WIX_SITE_ID) {
      try {
        const product = await fetchWixProductBySlug(env, slug);
        if (product?.id) ids.add(String(product.id));
      } catch {
      }
    }
  }
  return [...ids];
}
__name(resolveWixProductIdsForPriceSync, "resolveWixProductIdsForPriceSync");
__name2(resolveWixProductIdsForPriceSync, "resolveWixProductIdsForPriceSync");
function wixHeaders(env) {
  return {
    "Authorization": env.WIX_API_TOKEN,
    "wix-site-id": env.WIX_SITE_ID,
    "Content-Type": "application/json"
  };
}
__name(wixHeaders, "wixHeaders");
__name2(wixHeaders, "wixHeaders");
async function fetchWixProduct(env, productId) {
  const response = await fetch(`https://www.wixapis.com/stores/v3/products/${encodeURIComponent(productId)}`, {
    method: "GET",
    headers: wixHeaders(env)
  });
  const data = await readJsonResponse(response);
  if (!response.ok) throw new Error(`Wix get product ${productId} failed: ${response.status} ${JSON.stringify(data).slice(0, 500)}`);
  return data.product || data;
}
__name(fetchWixProduct, "fetchWixProduct");
__name2(fetchWixProduct, "fetchWixProduct");
async function fetchWixProductBySlug(env, slug) {
  const response = await fetch(`https://www.wixapis.com/stores/v3/products/slug/${encodeURIComponent(slug)}`, {
    method: "GET",
    headers: wixHeaders(env)
  });
  const data = await readJsonResponse(response);
  if (!response.ok) throw new Error(`Wix get product by slug ${slug} failed: ${response.status} ${JSON.stringify(data).slice(0, 500)}`);
  return data.product || data;
}
__name(fetchWixProductBySlug, "fetchWixProductBySlug");
__name2(fetchWixProductBySlug, "fetchWixProductBySlug");
async function patchWixProductPrice(env, wixProduct, price) {
  const variants = wixProduct.variantsInfo?.variants || [];
  if (!variants.length) throw new Error(`Wix product ${wixProduct.id} has no variants to update`);
  const variantPrice = { actualPrice: { amount: price } };
  const product = {
    id: wixProduct.id,
    revision: wixProduct.revision,
    options: wixProduct.options || [],
    variantsInfo: {
      variants: variants.map((variant) => ({
        id: variant.id,
        price: variantPrice
      }))
    }
  };
  const response = await fetch(`https://www.wixapis.com/stores/v3/products/${encodeURIComponent(wixProduct.id)}`, {
    method: "PATCH",
    headers: wixHeaders(env),
    body: JSON.stringify({ product })
  });
  const data = await readJsonResponse(response);
  if (!response.ok) throw new Error(`Wix price update ${wixProduct.id} failed: ${response.status} ${JSON.stringify(data).slice(0, 500)}`);
  return data.product || data;
}
__name(patchWixProductPrice, "patchWixProductPrice");
__name2(patchWixProductPrice, "patchWixProductPrice");
async function updateWixLinkedPrices(env, rawProduct, price) {
  if (!env.WIX_API_TOKEN || !env.WIX_SITE_ID) {
    return { status: "skipped", reason: "WIX_API_TOKEN or WIX_SITE_ID is not configured", products: [] };
  }
  const ids = await resolveWixProductIdsForPriceSync(env, rawProduct);
  if (!ids.length) return { status: "skipped", reason: "No linked Wix product found", products: [] };
  const products = [];
  for (const id of ids) {
    const wixProduct = await fetchWixProduct(env, id);
    const patched = await patchWixProductPrice(env, wixProduct, price);
    products.push({
      id,
      name: patched.name || wixProduct.name || "",
      slug: patched.slug || wixProduct.slug || "",
      variantCount: (wixProduct.variantsInfo?.variants || []).length
    });
  }
  return { status: "updated", count: products.length, products };
}
__name(updateWixLinkedPrices, "updateWixLinkedPrices");
__name2(updateWixLinkedPrices, "updateWixLinkedPrices");
async function searchWixInventoryItems(env, productId) {
  const response = await fetch("https://www.wixapis.com/stores/v3/inventory-items/search", {
    method: "POST",
    headers: wixHeaders(env),
    body: JSON.stringify({
      search: {
        filter: { productId: { $eq: productId } },
        cursorPaging: { limit: 100 }
      }
    })
  });
  const data = await readJsonResponse(response);
  if (!response.ok) throw new Error(`Wix inventory search ${productId} failed: ${response.status} ${JSON.stringify(data).slice(0, 500)}`);
  return data.inventoryItems || [];
}
__name(searchWixInventoryItems, "searchWixInventoryItems");
__name2(searchWixInventoryItems, "searchWixInventoryItems");
async function createWixInventoryItem(env, productId, variantId) {
  const inventoryItem = {
    productId,
    trackQuantity: false,
    inStock: true
  };
  if (variantId) inventoryItem.variantId = variantId;
  const response = await fetch("https://www.wixapis.com/stores/v3/inventory-items", {
    method: "POST",
    headers: wixHeaders(env),
    body: JSON.stringify({ inventoryItem })
  });
  const data = await readJsonResponse(response);
  if (!response.ok) throw new Error(`Wix inventory create ${productId} failed: ${response.status} ${JSON.stringify(data).slice(0, 500)}`);
  return data.inventoryItem || data;
}
__name(createWixInventoryItem, "createWixInventoryItem");
__name2(createWixInventoryItem, "createWixInventoryItem");
async function patchWixInventoryItemInStock(env, item, inventoryQuantity) {
  if (!item?.id || item.revision === void 0 || item.revision === null) {
    throw new Error("Wix inventory item is missing id or revision");
  }
  const quantity = Math.max(Number(item.quantity) || 0, inventoryQuantity);
  const inventoryItem = {
    id: item.id,
    revision: item.revision,
    trackQuantity: item.trackQuantity === true
  };
  if (item.trackQuantity === true) {
    inventoryItem.quantity = quantity;
  } else {
    inventoryItem.inStock = true;
  }
  const response = await fetch(`https://www.wixapis.com/stores/v3/inventory-items/${encodeURIComponent(item.id)}`, {
    method: "PATCH",
    headers: wixHeaders(env),
    body: JSON.stringify({ inventoryItem, reason: "MANUAL" })
  });
  const data = await readJsonResponse(response);
  if (!response.ok) throw new Error(`Wix inventory update ${item.id} failed: ${response.status} ${JSON.stringify(data).slice(0, 500)}`);
  return data.inventoryItem || data;
}
__name(patchWixInventoryItemInStock, "patchWixInventoryItemInStock");
__name2(patchWixInventoryItemInStock, "patchWixInventoryItemInStock");
async function restoreWixProductInventory(env, productId, inventoryQuantity) {
  let items = await searchWixInventoryItems(env, productId);
  let created = 0;
  if (!items.length) {
    const product = await fetchWixProduct(env, productId);
    const variants = product.variantsInfo?.variants || [];
    if (variants.length) {
      items = [];
      for (const variant of variants) {
        if (!variant.id) continue;
        items.push(await createWixInventoryItem(env, productId, variant.id));
        created++;
      }
    } else {
      items = [await createWixInventoryItem(env, productId, "")];
      created++;
    }
  }
  const updatedItems = [];
  for (const item of items) {
    updatedItems.push(await patchWixInventoryItemInStock(env, item, inventoryQuantity));
  }
  return {
    productId,
    created,
    updated: updatedItems.length,
    itemIds: updatedItems.map((item) => item.id).filter(Boolean)
  };
}
__name(restoreWixProductInventory, "restoreWixProductInventory");
__name2(restoreWixProductInventory, "restoreWixProductInventory");
async function updateWixLinkedAvailability(env, rawProduct, inventoryQuantity, cache = null) {
  if (!env.WIX_API_TOKEN || !env.WIX_SITE_ID) {
    return { status: "skipped", reason: "WIX_API_TOKEN or WIX_SITE_ID is not configured", products: [] };
  }
  const ids = await resolveWixProductIdsForPriceSync(env, rawProduct);
  if (!ids.length) return { status: "skipped", reason: "No linked Wix product found", products: [] };
  const products = [];
  for (const id of ids) {
    if (cache?.has(id)) {
      products.push(cache.get(id));
      continue;
    }
    const restored = await restoreWixProductInventory(env, id, inventoryQuantity);
    if (cache) cache.set(id, restored);
    products.push(restored);
  }
  return { status: "updated", count: products.length, products };
}
__name(updateWixLinkedAvailability, "updateWixLinkedAvailability");
__name2(updateWixLinkedAvailability, "updateWixLinkedAvailability");
async function restoreStandardStockFromR2(env, requestBody) {
  if (!env.BUCKET) throw new Error("BUCKET binding is not configured");
  const defaults = [
    { id: 25, price: "\xA349.99" },
    { id: 26, price: "\xA349.99" },
    { id: 34, price: "\xA389.99" }
  ];
  const delivery = String(requestBody.delivery || "7-12 Days").trim() || "7-12 Days";
  const inventoryQuantity = Number(requestBody.inventoryQuantity) > 0 ? Math.floor(Number(requestBody.inventoryQuantity)) : 100;
  const requestedProducts = Array.isArray(requestBody.products) && requestBody.products.length ? requestBody.products : defaults;
  const object = await env.BUCKET.get("products.json");
  if (!object) throw new Error("products.json was not found in R2");
  const payload = JSON.parse(await object.text());
  const list = Array.isArray(payload) ? payload : payload.products;
  if (!Array.isArray(list)) throw new Error("products.json is not an array");
  const updated = [];
  const skipped = [];
  const wixInventoryCache = /* @__PURE__ */ new Map();
  for (const update of requestedProducts) {
    const rawProduct = list.find((item) => String(item.id) === String(update.id));
    if (!rawProduct) {
      skipped.push({ id: update.id, reason: "Product was not found" });
      continue;
    }
    const price = update.price || rawProduct.price;
    rawProduct.price = String(price);
    rawProduct.delivery = delivery;
    rawProduct.active = rawProduct.active !== false;
    rawProduct.archived = false;
    rawProduct.hidden = false;
    rawProduct.outOfStock = false;
    const result = {
      id: rawProduct.id,
      name: rawProduct.name || rawProduct.title || "",
      price: rawProduct.price,
      delivery,
      wixPrice: { status: "skipped", reason: "Not attempted", products: [] },
      wixInventory: { status: "skipped", reason: "Not attempted", products: [] }
    };
    const numericPrice = priceAmount(rawProduct.price);
    if (numericPrice) {
      try {
        result.wixPrice = await updateWixLinkedPrices(env, rawProduct, numericPrice);
      } catch (error) {
        result.wixPrice = { status: "error", error: error.message, products: [] };
      }
    }
    try {
      result.wixInventory = await updateWixLinkedAvailability(env, rawProduct, inventoryQuantity, wixInventoryCache);
    } catch (error) {
      result.wixInventory = { status: "error", error: error.message, products: [] };
    }
    rawProduct.stockRestore = {
      delivery,
      inventoryQuantity,
      result,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    updated.push(result);
  }
  await env.BUCKET.put("products.json", JSON.stringify(payload, null, 2) + "\n", {
    httpMetadata: { contentType: "application/json" }
  });
  return {
    ok: true,
    delivery,
    inventoryQuantity,
    updated: updated.length,
    skipped: skipped.length,
    products: updated,
    skippedProducts: skipped,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
__name(restoreStandardStockFromR2, "restoreStandardStockFromR2");
__name2(restoreStandardStockFromR2, "restoreStandardStockFromR2");
async function syncLinkedPriceFromR2(env, requestBody) {
  if (!env.BUCKET) throw new Error("BUCKET binding is not configured");
  const productId = requestBody.productId;
  if (productId === void 0 || productId === null || productId === "") throw new Error("Missing productId");
  const price = priceAmount(requestBody.price);
  if (!price) throw new Error("Missing or invalid numeric price");
  const object = await env.BUCKET.get("products.json");
  if (!object) throw new Error("products.json was not found in R2");
  const payload = JSON.parse(await object.text());
  const list = Array.isArray(payload) ? payload : payload.products;
  if (!Array.isArray(list)) throw new Error("products.json is not an array");
  const rawProduct = list.find((item) => String(item.id) === String(productId));
  if (!rawProduct) throw new Error(`Product ${productId} was not found`);
  const product = normalizeStoredProduct({ ...rawProduct, price });
  const result = {
    ok: true,
    productId: product.id,
    price,
    shopify: { status: "skipped", reason: "Not attempted" },
    wix: { status: "skipped", reason: "Not attempted", products: [] },
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  try {
    result.shopify = await updateShopifyLinkedPrice(env, rawProduct, product, price);
  } catch (error) {
    result.shopify = { status: "error", error: error.message };
  }
  try {
    result.wix = await updateWixLinkedPrices(env, rawProduct, price);
  } catch (error) {
    result.wix = { status: "error", error: error.message, products: [] };
  }
  rawProduct.price = requestBody.price;
  rawProduct.linkedPriceSync = result;
  await env.BUCKET.put("products.json", JSON.stringify(payload, null, 2) + "\n", {
    httpMetadata: { contentType: "application/json" }
  });
  return result;
}
__name(syncLinkedPriceFromR2, "syncLinkedPriceFromR2");
__name2(syncLinkedPriceFromR2, "syncLinkedPriceFromR2");
async function readProductsPayload(env) {
  if (!env.BUCKET) throw new Error("BUCKET binding is not configured");
  const object = await env.BUCKET.get("products.json");
  if (!object) throw new Error("products.json was not found in R2");
  const payload = JSON.parse(await object.text());
  const list = Array.isArray(payload) ? payload : payload.products;
  if (!Array.isArray(list)) throw new Error("products.json is not an array");
  return { payload, list };
}
__name(readProductsPayload, "readProductsPayload");
__name2(readProductsPayload, "readProductsPayload");
async function writeProductsPayload(env, payload) {
  await env.BUCKET.put("products.json", JSON.stringify(payload, null, 2) + "\n", {
    httpMetadata: { contentType: "application/json" }
  });
}
__name(writeProductsPayload, "writeProductsPayload");
__name2(writeProductsPayload, "writeProductsPayload");
async function renameCategoryLabel(env, body) {
  const from = String(body?.from || "").trim().replace(/\s+/g, " ");
  const to = String(body?.to || "").trim().replace(/\s+/g, " ");
  if (!from || !to) throw new Error("Both category names are required");
  if (from.toLowerCase() === to.toLowerCase()) throw new Error("The new name must be different");
  if (from.length > 40 || to.length > 40) throw new Error("Category names must be 40 characters or fewer");
  if (["All", "New Items"].includes(from)) throw new Error("This menu item cannot be renamed");
  let labels = {};
  const existing = await env.BUCKET.get("category-labels.json");
  if (existing) {
    try {
      const parsed = JSON.parse(await existing.text());
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) labels = parsed;
    } catch {}
  }
  for (const [key, value] of Object.entries(labels)) {
    if (value === from) labels[key] = to;
    if (key === from) delete labels[key];
  }
  labels[from] = to;
  await env.BUCKET.put("category-labels.json", JSON.stringify(labels, null, 2) + "\n", {
    httpMetadata: { contentType: "application/json" }
  });
  return { ok: true, from, to, labels, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
}
__name(renameCategoryLabel, "renameCategoryLabel");
__name2(renameCategoryLabel, "renameCategoryLabel");
async function syncProductLinkedPrice(env, rawProduct, price, updatedAt = (/* @__PURE__ */ new Date()).toISOString()) {
  const product = normalizeStoredProduct({ ...rawProduct, price });
  const result = {
    ok: true,
    productId: product.id,
    price,
    shopify: { status: "skipped", reason: "Not attempted" },
    wix: { status: "skipped", reason: "Not attempted", products: [] },
    updatedAt
  };
  try {
    result.shopify = await updateShopifyLinkedPrice(env, rawProduct, product, price);
  } catch (error) {
    result.shopify = { status: "error", error: error.message };
  }
  try {
    result.wix = await updateWixLinkedPrices(env, rawProduct, price);
  } catch (error) {
    result.wix = { status: "error", error: error.message, products: [] };
  }
  rawProduct.price = price;
  rawProduct.linkedPriceSync = result;
  return result;
}
__name(syncProductLinkedPrice, "syncProductLinkedPrice");
__name2(syncProductLinkedPrice, "syncProductLinkedPrice");
function saleEndDate(requestBody, startsAt) {
  const explicit = Date.parse(requestBody.endsAt || requestBody.endAt || "");
  if (Number.isFinite(explicit) && explicit > startsAt.getTime()) return new Date(explicit);
  const hours = Number(requestBody.durationHours || requestBody.hours || 24);
  const safeHours = Number.isFinite(hours) && hours > 0 ? Math.min(hours, 24 * 14) : 24;
  return new Date(startsAt.getTime() + safeHours * 60 * 60 * 1e3);
}
__name(saleEndDate, "saleEndDate");
__name2(saleEndDate, "saleEndDate");
async function startTimedSaleFromR2(env, requestBody) {
  const productId = requestBody.productId;
  if (productId === void 0 || productId === null || productId === "") throw new Error("Missing productId");
  const salePrice = priceAmount(requestBody.salePrice ?? requestBody.price);
  const regularPrice = priceAmount(requestBody.regularPrice ?? requestBody.afterPrice ?? requestBody.originalPrice);
  if (!salePrice) throw new Error("Missing or invalid salePrice");
  if (!regularPrice) throw new Error("Missing or invalid regularPrice");
  const { payload, list } = await readProductsPayload(env);
  const rawProduct = list.find((item) => String(item.id) === String(productId));
  if (!rawProduct) throw new Error(`Product ${productId} was not found`);
  const now = /* @__PURE__ */ new Date();
  const endsAt = saleEndDate(requestBody, now);
  const result = await syncProductLinkedPrice(env, rawProduct, salePrice, now.toISOString());
  rawProduct.originalPrice = regularPrice;
  rawProduct.timedSale = {
    active: true,
    label: String(requestBody.label || "24 hour deal").trim() || "24 hour deal",
    salePrice,
    regularPrice,
    startsAt: now.toISOString(),
    endsAt: endsAt.toISOString(),
    createdAt: now.toISOString(),
    lastSync: result
  };
  await writeProductsPayload(env, payload);
  return {
    ok: true,
    productId: rawProduct.id,
    name: rawProduct.name || rawProduct.title || "",
    salePrice,
    regularPrice,
    startsAt: rawProduct.timedSale.startsAt,
    endsAt: rawProduct.timedSale.endsAt,
    sync: result
  };
}
__name(startTimedSaleFromR2, "startTimedSaleFromR2");
__name2(startTimedSaleFromR2, "startTimedSaleFromR2");
async function processExpiredTimedSales(env) {
  const { payload, list } = await readProductsPayload(env);
  const now = Date.now();
  const updatedAt = new Date(now).toISOString();
  const expired = [];
  const skipped = [];
  for (const rawProduct of list) {
    const sale = rawProduct && rawProduct.timedSale;
    if (!sale || sale.active === false) continue;
    const endMs = Date.parse(sale.endsAt || sale.endAt || "");
    if (!Number.isFinite(endMs)) {
      skipped.push({ id: rawProduct.id, reason: "Timed sale has no valid endsAt" });
      continue;
    }
    if (endMs > now) continue;
    const regularPrice = priceAmount(sale.regularPrice || rawProduct.originalPrice);
    if (!regularPrice) {
      skipped.push({ id: rawProduct.id, reason: "Timed sale has no valid regularPrice" });
      continue;
    }
    const result = await syncProductLinkedPrice(env, rawProduct, regularPrice, updatedAt);
    rawProduct.originalPrice = "";
    rawProduct.timedSale = {
      ...sale,
      active: false,
      expiredAt: updatedAt,
      lastSync: result
    };
    expired.push({
      id: rawProduct.id,
      name: rawProduct.name || rawProduct.title || "",
      price: regularPrice,
      sync: result
    });
  }
  if (expired.length) await writeProductsPayload(env, payload);
  return { ok: true, checked: list.length, expired: expired.length, products: expired, skipped, updatedAt };
}
__name(processExpiredTimedSales, "processExpiredTimedSales");
__name2(processExpiredTimedSales, "processExpiredTimedSales");
async function ensureWixBackupForProduct(env, rawProduct, product, visibleTitle) {
  let wixBackup = rawProduct.wixBackupPlaceholder || null;
  if (hasUsableWixBackup(wixBackup)) return wixBackup;
  try {
    wixBackup = await createWixBackupProduct(env, product, visibleTitle);
  } catch (error) {
    wixBackup = { status: "error", error: error.message };
  }
  rawProduct.wixBackupPlaceholder = wixBackup;
  return wixBackup;
}
__name(ensureWixBackupForProduct, "ensureWixBackupForProduct");
__name2(ensureWixBackupForProduct, "ensureWixBackupForProduct");
async function switchCheckoutLinksFromR2(env, requestBody) {
  if (!env.BUCKET) throw new Error("BUCKET binding is not configured");
  const mode = String(requestBody.mode || "").toLowerCase();
  if (!["shopify", "wix"].includes(mode)) throw new Error("Mode must be shopify or wix");
  const object = await env.BUCKET.get("products.json");
  if (!object) throw new Error("products.json was not found in R2");
  const payload = JSON.parse(await object.text());
  const list = Array.isArray(payload) ? payload : payload.products;
  if (!Array.isArray(list)) throw new Error("products.json is not an array");
  const productId = requestBody.productId;
  const targets = productId === void 0 || productId === null || productId === "" ? list : list.filter((item) => String(item.id) === String(productId));
  if (productId !== void 0 && productId !== null && productId !== "" && !targets.length) {
    throw new Error(`Product ${productId} was not found`);
  }
  const updated = [];
  const skipped = [];
  for (const rawProduct of targets) {
    if (!requestBody.includeArchived && (rawProduct.active === false || rawProduct.archived === true || rawProduct.hidden === true)) {
      skipped.push({ id: rawProduct.id, name: rawProduct.name || rawProduct.title || "", reason: "Product is hidden or archived" });
      continue;
    }
    const product = normalizeStoredProduct(rawProduct);
    rememberCheckoutLinks(rawProduct, env);
    if (!checkoutUrlForMode(rawProduct, env, "wix") && requestBody.createMissingWixBackup !== false) {
      if (!product.title || !product.price) {
        if (mode === "wix") {
          skipped.push({ id: product.id, name: product.title, reason: "Missing product name or price for Wix backup" });
          continue;
        }
      } else {
        const visibleTitle = rawProduct.shopifyPlaceholder?.shopifyTitle || buildPlaceholderTitle(product);
        const wixBackup = await ensureWixBackupForProduct(env, rawProduct, product, visibleTitle);
        if (hasUsableWixBackup(wixBackup) && wixBackup.url) {
          rememberCheckoutLinks(rawProduct, env, { wixUrl: wixBackup.url });
        }
      }
    }
    const url = checkoutUrlForMode(rawProduct, env, mode);
    if (!url) {
      skipped.push({ id: product.id, name: product.title, reason: `No ${mode} checkout link saved` });
      continue;
    }
    rawProduct.link = url;
    const links = rememberCheckoutLinks(rawProduct, env, { active: mode });
    updated.push({
      id: product.id,
      name: product.title,
      link: url,
      active: links.active,
      shopify: links.shopify || "",
      wix: links.wix || ""
    });
  }
  await env.BUCKET.put("products.json", JSON.stringify(payload, null, 2) + "\n", {
    httpMetadata: { contentType: "application/json" }
  });
  return {
    ok: true,
    mode,
    scope: productId === void 0 || productId === null || productId === "" ? "all" : "single",
    updated: updated.length,
    skipped: skipped.length,
    products: updated,
    skippedProducts: skipped,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
__name(switchCheckoutLinksFromR2, "switchCheckoutLinksFromR2");
__name2(switchCheckoutLinksFromR2, "switchCheckoutLinksFromR2");
const checkoutResultFields = ["link", "shopifyVariants", "shopifyVariantId", "shopifyPlaceholder", "checkoutLinks", "wixBackupPlaceholder"];

// Compare-and-swap because an image generation can overlap other catalogue edits.
async function changePublishCatalogue(env, change) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const object = await env.BUCKET.get("products.json");
    if (!object) throw new Error("Product catalogue unavailable");
    const payload = await object.json();
    const list = Array.isArray(payload) ? payload : payload.products;
    if (!Array.isArray(list)) throw new Error("Invalid product catalogue");
    const outcome = change(list);
    if (!outcome.write) return outcome.value;
    const saved = await env.BUCKET.put("products.json", JSON.stringify(payload, null, 2) + "\n", {
      onlyIf:{etagMatches:object.etag}, httpMetadata:{contentType:"application/json"}
    });
    if (saved) return outcome.value;
  }
  throw new Error("Catalogue busy. Please retry.");
}

function sendCheckoutJob(env, product) {
  return env.GRASS_JOB_QUEUE.send({type:"esntls-shopify-publish", productId:product.id, key:product.publishJob.key});
}

async function enqueueNewCheckout(env, body) {
  if (!env.GRASS_JOB_QUEUE) throw new Error("Checkout queue unavailable");
  if (!/^[a-f0-9-]{36}$/i.test(body.key || "")) throw new Error("Invalid publish reference");
  const draft = body.product;
  if (!draft?.name || !draft.price || !draft.images?.length) throw new Error("Product name, price and photos are required");
  const product = await changePublishCatalogue(env, list => {
    const existing = list.find(p => p.publishJob?.key === body.key);
    if (existing) return {value:existing};
    const id = list.reduce((max,p) => Math.max(max,Number(p.id)||0),89) + 1;
    const saved = {...draft,id,publishJob:{key:body.key,status:"queued",attempts:0,title:String(body.shopifyTitleOverride || ""),updated:Date.now()}};
    list.unshift(saved);
    return {write:true,value:saved};
  });
  if (product.publishJob.status === "queued") {
    try { await sendCheckoutJob(env, product); }
    catch { console.warn("Checkout enqueue deferred to scheduler",product.id); }
  }
  return {ok:true,product};
}

async function runCheckoutJob(env, message) {
  const find = list => list.find(p => p.id === message.productId && p.publishJob?.key === message.key);
  const claim = await changePublishCatalogue(env, list => {
    const p = find(list), job = p?.publishJob;
    if (!job || ["complete","failed"].includes(job.status)) return {};
    if (job.status === "running" && Date.now()-job.updated < 16*60000) return {};
    if (job.attempts >= 3 || p.active === false || p.archived) {
      Object.assign(job,{status:"failed",error:job.error || "Checkout setup stopped",updated:Date.now()});
      return {write:true};
    }
    Object.assign(job,{status:"running",attempts:job.attempts+1,updated:Date.now()});
    return {write:true,value:{attempt:job.attempts,title:job.title}};
  });
  if (!claim) return;
  try {
    await createShopifyPlaceholderFromR2(env,{productId:message.productId,shopifyTitleOverride:claim.title,createWixBackup:true,publishAttempt:claim.attempt,publishKey:message.key});
  } catch (error) {
    const retry = await changePublishCatalogue(env, list => {
      const job = find(list)?.publishJob;
      if (!job || job.status !== "running" || job.attempts !== claim.attempt) return {};
      Object.assign(job,{status:claim.attempt < 3 ? "queued" : "failed",error:"Checkout could not be linked",updated:Date.now()});
      return {write:true,value:job.status === "queued"};
    });
    if (retry) throw error;
  }
}

async function recoverCheckoutJobs(env) {
  if (!env.GRASS_JOB_QUEUE) return;
  const {list} = await readProductsPayload(env);
  for (const product of list) {
    const job = product.publishJob;
    if (!job || Date.now()-(job.requeued || 0) < 16*60000) continue;
    if ((job.status === "queued" && Date.now()-job.updated > 120000) ||
        (job.status === "running" && Date.now()-job.updated >= 16*60000)) {
      await sendCheckoutJob(env,product);
      await changePublishCatalogue(env, current => {
        const latest = current.find(p => p.publishJob?.key === job.key)?.publishJob;
        if (!latest || latest.updated !== job.updated) return {};
        latest.requeued = Date.now();
        return {write:true};
      });
    }
  }
}

async function createShopifyPlaceholderFromR2(env, requestBody) {
  if (!env.BUCKET) throw new Error("BUCKET binding is not configured");
  const productId = requestBody.productId;
  if (productId === void 0 || productId === null || productId === "") throw new Error("Missing productId");
  const object = await env.BUCKET.get("products.json");
  if (!object) throw new Error("products.json was not found in R2");
  const payload = JSON.parse(await object.text());
  const list = Array.isArray(payload) ? payload : payload.products;
  if (!Array.isArray(list)) throw new Error("products.json is not an array");
  const rawProduct = list.find((item) => String(item.id) === String(productId));
  if (!rawProduct) throw new Error(`Product ${productId} was not found`);
  if (["running","queued"].includes(rawProduct.publishJob?.status) && !requestBody.publishAttempt)
    throw new Error("Shopify setup is already running automatically");
  const product = normalizeStoredProduct(rawProduct);
  if (!product.active) throw new Error("Product is inactive");
  if (!product.title) throw new Error("Product is missing a name");
  if (!product.price) throw new Error("Product is missing a valid price");
  if (!product.image) throw new Error("Product is missing an image");
  rememberCheckoutLinks(rawProduct, env);
  const stock = startingStockPlan(rawProduct);
  const unlimitedStandard = /7\s*[-–]\s*14/i.test(String(rawProduct.delivery || ""));
  const existing = await findExistingShopifyProduct(env, product);
  let status = "created";
  const titleOverride = normalizePlaceholderTitleOverride(requestBody.shopifyTitleOverride || requestBody.shopifyTitle || requestBody.visibleTitle);
  let visibleTitle = existing?.title || titleOverride || buildPlaceholderTitle(product);
  let shopifyProduct;
  let uploadedFilename = "";
  if (existing) {
    status = "existing";
    const activeProduct = await activateAndPublishShopifyProduct(env, existing.id);
    if (unlimitedStandard) await ensureUnlimitedStandardVariants(env, existing.id);
    const shopifyVariants = await shopifyVariantMapForProduct(env, existing.id, product);
    shopifyProduct = {
      id: activeProduct.id || existing.id,
      title: activeProduct.title || existing.title,
      handle: activeProduct.handle || existing.handle,
      shopifyUrl: storefrontUrl(env, activeProduct.handle || existing.handle),
      shopifyVariants,
      variantCount: Object.keys(shopifyVariants || {}).length,
      productStatus: activeProduct.status || "",
      published: activeProduct.published
    };
  } else {
    const useExistingImage = requestBody.useExistingImage === true || rawProduct.grassBackground?.status === "done";
    const upload = useExistingImage ? await uploadExistingProductImageToShopify(env, product) : await uploadProductImageToShopify(env, product, await generateBlankImage(env, product, sourceImageFromRequestBody(requestBody.sourceImage)));
    uploadedFilename = upload.filename;
    shopifyProduct = await createShopifyProduct(env, product, upload.resourceUrl, visibleTitle, stock?.separate ? null : stock, "", unlimitedStandard);
  }
  let nextDayVariants = rawProduct.shopifyPlaceholder?.nextDayVariants;
  if (stock?.separate) {
    const handle = "esntls-fast-" + product.id;
    const data = await shopifyGraphql(env, PRODUCT_SEARCH_QUERY, {query:"handle:" + handle});
    const fast = data.products.nodes.find(node => node.handle === handle);
    if (fast) {
      nextDayVariants = await shopifyVariantMapForProduct(env, fast.id, product);
      await activateAndPublishShopifyProduct(env, fast.id);
    } else {
      const createdFast = await createShopifyProduct(env, product, shopifyProduct.featuredImageUrl || product.image, visibleTitle + " · UK next-day delivery", stock, handle);
      nextDayVariants = createdFast.shopifyVariants;
    }
  }
  let wixBackup = rawProduct.wixBackupPlaceholder || null;
  if (requestBody.createWixBackup !== false && !hasUsableWixBackup(wixBackup)) {
    wixBackup = await ensureWixBackupForProduct(env, rawProduct, product, visibleTitle);
  }
  const shopifyUrl = shopifyProduct.shopifyUrl;
  rawProduct.link = shopifyUrl;
  rawProduct.shopifyVariants = shopifyProduct.shopifyVariants || {};
  rawProduct.shopifyVariantId = Object.values(rawProduct.shopifyVariants)[0] || "";
  rememberCheckoutLinks(rawProduct, env, {
    shopifyUrl,
    wixUrl: hasUsableWixBackup(wixBackup) ? wixBackup.url : "",
    active: "shopify"
  });
  rawProduct.shopifyPlaceholder = {
    status,
    sourceId: product.id,
    sourceTitle: product.title,
    shopifyProductId: shopifyProduct.id,
    shopifyTitle: shopifyProduct.title,
    requestedShopifyTitle: titleOverride || "",
    ...(nextDayVariants ? {nextDayVariants} : {}),
    shopifyUrl,
    uploadedFilename,
    sizes: shopifyProduct.sizes || inferSizes(product, env),
    variationName: shopifyProduct.variationName || product.variationName || "",
    variationValues: shopifyProduct.variationValues || product.variationValues || [],
    variantCount: shopifyProduct.variantCount || 0,
    variants: rawProduct.shopifyVariants,
    productStatus: shopifyProduct.productStatus || "",
    published: shopifyProduct.published || null,
    generatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  if (wixBackup) rawProduct.wixBackupPlaceholder = wixBackup;
  const persistCheckout = () => changePublishCatalogue(env, (latest) => {
    const item = latest.find((entry) => String(entry.id) === String(productId));
    if (!item || item.active === false || item.archived) throw new Error("Product removed or archived");
    if (requestBody.publishAttempt && (item.publishJob?.key !== requestBody.publishKey || item.publishJob?.attempts !== requestBody.publishAttempt)) return {};
    for (const key of checkoutResultFields) if (key in rawProduct) item[key] = rawProduct[key];
    delete item.checkoutCreationError;
    if (item.publishJob) {
      Object.assign(item.publishJob, { status: "complete", updated: Date.now() });
      delete item.publishJob.error;
    }
    return { write: true };
  });
  // Save the Shopify link before delivery profiles. A profile error used to
  // discard a product that Shopify had already created.
  await persistCheckout();
  if (/next\s*day|3\s*days?|7\s*[-–]\s*14/i.test(String(rawProduct.delivery || ""))) {
    try {
      await syncProductDelivery(env, { productId, delivery: rawProduct.delivery, link: shopifyUrl }, rawProduct);
    } catch (error) {
      rawProduct.shopifyPlaceholder.deliverySyncError = error.message;
      await persistCheckout();
    }
  }
  return { ok: true, status, productId: product.id, shopifyUrl, shopify: rawProduct.shopifyPlaceholder, wixBackup, checkoutLinks: rawProduct.checkoutLinks };
}
__name(createShopifyPlaceholderFromR2, "createShopifyPlaceholderFromR2");
__name2(createShopifyPlaceholderFromR2, "createShopifyPlaceholderFromR2");
var r2_worker_default = {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(processExpiredTimedSales(env));
    ctx.waitUntil(recoverCheckoutJobs(env));
    if (supplierPortalSyncEnabled(env)) {
      ctx.waitUntil(syncRecentSupplierOrdersToPortal(env, {
        dryRun: false,
        source: "cron"
      }).catch((error) => writeSupplierPortalSyncLog(env, {
        ok: false,
        status: "failed",
        source: "cron",
        error: error.message,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      })));
      ctx.waitUntil(syncExternalSupplierOrdersToPortal(env, {
        dryRun: false,
        source: "cron-external"
      }).catch((error) => writeSupplierPortalSyncLog(env, {
        ok: false,
        status: "failed",
        source: "cron-external",
        error: error.message,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      })));
    }
    if (supplierTrackingSyncEnabled(env)) {
      ctx.waitUntil(syncSupplierTrackingFromSheet(env, {
        dryRun: false,
        source: "cron"
      }).catch((error) => writeSupplierTrackingSyncLog(env, {
        ok: false,
        status: "failed",
        source: "cron",
        error: error.message,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      })));
    }
  },
  async queue(batch, env) {
    for (const message of batch.messages || []) {
      const body = typeof message.body === "string" ? (() => {
        try {
          return JSON.parse(message.body);
        } catch {
          return {};
        }
      })() : message.body || {};
      if (body.type === "esntls-shopify-publish") {
        try { await runCheckoutJob(env, body); message.ack(); }
        catch { message.retry({delaySeconds:30}); }
        continue;
      }
      if (body.type !== "esntls-grass-job-item" || !body.jobId || !body.itemId) {
        message.ack();
        continue;
      }
      try {
        await processGrassJobItem(env, body.jobId, body.itemId, Number(body.index || 0));
        message.ack();
      } catch (error) {
        message.retry({ delaySeconds: 30 });
      }
    }
  },
  async fetch(req, env, ctx) {
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    const url = new URL(req.url);
    const parts = url.pathname.split("/").filter(Boolean);
    if (req.method === "GET" && parts[0] === "fast-parka-stock") {
      const sourceId = parts[1];
      const sourceIds = fastDeliverySourceIds;
      if (sourceId && !sourceIds.includes(sourceId)) {
        try {
          return json({ variants: await linkedNextDayStock(env, sourceId) });
        } catch {
          return json({ variants: [] }, 502);
        }
      }
      const requested = sourceId ? [sourceId] : sourceIds;
      try {
        const data = await shopifyGraphql(env, `query FastParkaStock($first: Int!, $query: String!) {
          products(first: $first, query: $query) { nodes { handle status variants(first: 10) { nodes {
            id sku price compareAtPrice inventoryQuantity inventoryPolicy selectedOptions { name value } inventoryItem { tracked }
          } } } }
        }`, { first: requested.length, query: requested.map((id) => "handle:" + (id === "101" ? fastDeliveryWatchHandle : "esntls-fast-" + id)).join(" OR ") });
        const stock = Object.fromEntries(requested.map((id) => [id, []]));
        for (const product of data.products?.nodes || []) {
          const id = product.handle === fastDeliveryWatchHandle ? "101" : product.handle.replace(/^esntls-fast-/, "");
          if (!requested.includes(id) || product.status !== "ACTIVE") continue;
          stock[id] = product.variants.nodes.filter((variant) => fastParkaSourceId(variant) === id && variant.inventoryPolicy === "DENY" && variant.inventoryItem.tracked && (sourceId || variant.inventoryQuantity > 0)).map((variant) => ({
            id: normalizeShopifyNumericId(variant.id),
            size: variant.selectedOptions.find((option) => option.name === "Size")?.value || "One Size",
            colour: variant.selectedOptions.find((option) => option.name === "Colour")?.value,
            price: variant.price,
            compareAtPrice: variant.compareAtPrice,
            quantity: variant.inventoryQuantity
          }));
        }
        if (!sourceId) {
          try {
            Object.assign(stock, await linkedNextDayStock(env));
          } catch {
          }
        }
        return json(sourceId ? { variants: stock[sourceId] } : { stock });
      } catch {
        return json(sourceId ? { variants: [] } : { stock: {} }, 502);
      }
    }
    if (req.method === "POST" && parts[0] === "shopify-order-webhook") {
      return handleShopifyOrderWebhook(req, env, ctx);
    }
    if (req.method === "POST" && parts[0] === "shopify-product-webhook") {
      return handleShopifyProductWebhook(req, env, ctx);
    }
    if ((req.method === "GET" || req.method === "HEAD") && parts[0] === "supplier-image") {
      return getSupplierSheetImage(req, env, parts);
    }
    if (req.method === "GET" && parts[0] === "supplier-portal") {
      return supplierPortalHtmlResponse();
    }
    if (req.method === "GET" && parts[0] === "owner-finance") {
      return ownerFinanceHtmlResponse();
    }
    if (parts[0] === "supplier-portal-api") {
      return handleSupplierPortalApi(req, env, ctx, parts, url);
    }
    if (parts[0] === "supplier-finance-api") {
      return handleSupplierFinanceApi(req, env, parts);
    }
    if (req.method === "POST" && parts[0] === "admin-login") {
      let body;
      try {
        body = await req.json();
      } catch {
        return json({ error: "Invalid JSON body" }, 400);
      }
      const password = adminPassword(env);
      if (!password || !(env.ADMIN_SESSION_SECRET || env.ADMIN_SECRET)) {
        return json({ error: "Admin login is not configured" }, 503);
      }
      if (String(body.password || "") !== password) return json({ error: "Invalid password" }, 401);
      const remember = body.remember === true;
      return json({ ok: true, token: await createAdminSession(env, remember), expiresIn: remember ? 2592000 : 7200 });
    }
    if (req.method === "GET" && parts[0] === "admin-session") {
      return await verifyAdminSession(env, req.headers.get("X-Admin-Session"))
        ? json({ ok: true }) : json({ error: "Session expired" }, 401);
    }
    const adminAuthorized = await verifyAdminSession(env, req.headers.get("X-Admin-Session")) || Boolean(env.ADMIN_SECRET && req.headers.get("X-Admin-Secret") === env.ADMIN_SECRET);
    const serviceAuthorized = Boolean(
      env.ESNTLS_STORE_SERVICE_TOKEN && req.headers.get("X-ESNTLS-Service-Token") === env.ESNTLS_STORE_SERVICE_TOKEN
    );
    if (!adminAuthorized && !serviceAuthorized) {
      return json({ error: "Unauthorized" }, 401);
    }
    if (req.method === "POST" && parts[0] === "shopify-product-webhook-ensure") {
      try {
        return json(await ensureShopifyProductUpdateWebhook(env, `${url.origin}/shopify-product-webhook`));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "POST" && parts[0] === "sync-delivery") {
      try { return json(await syncProductDelivery(env, await req.json())); }
      catch(error) { return json({error:error.message},400); }
    }
    if (parts[0] === "product-stock" && ["GET", "POST"].includes(req.method)) {
      try {
        return json(req.method === "GET"
          ? await readProductStock(env, parts[1])
          : await saveProductStock(env, await req.json()));
      } catch (error) { return json({ error: error.message }, 400); }
    }
    if (req.method === "POST" && parts[0] === "publish-new-product") {
      try {return json(await enqueueNewCheckout(env,await req.json()),202);}
      catch(error){return json({error:error.message},503);}
    }
    if (req.method === "POST" && parts[0] === "shopify-create-product") {
      let body;
      try {
        body = await req.json();
      } catch (e) {
        return json({ error: "Invalid JSON body" }, 400);
      }
      try {
        return json(await createShopifyPlaceholderFromR2(env, body));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "POST" && parts[0] === "whatsapp-test-order") {
      let body;
      try {
        body = await req.json();
      } catch (e) {
        body = {};
      }
      try {
        const order = body.order || sampleShopifyOrderForWhatsappTest();
        return json(await sendShopifyOrderToWhatsApp(env, order, {
          dryRun: body.dryRun !== false,
          force: true,
          source: "admin-test"
        }));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "GET" && parts[0] === "whatsapp-order-log") {
      try {
        return json(await listWhatsappOrderLogs(env, url.searchParams.get("limit")));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "POST" && parts[0] === "supplier-sheet-test-order") {
      let body;
      try {
        body = await req.json();
      } catch (e) {
        body = {};
      }
      try {
        const order = body.order || sampleShopifyOrderForWhatsappTest();
        return json(await processSupplierOrderWebhook(env, order, {
          dryRun: body.dryRun !== false,
          force: true,
          source: "admin-sheet-test"
        }));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "GET" && parts[0] === "supplier-order-log") {
      try {
        return json(await listSupplierOrderLogs(env, url.searchParams.get("limit")));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "POST" && parts[0] === "supplier-sheet-sync-recent") {
      let body;
      try {
        body = await req.json();
      } catch (e) {
        body = {};
      }
      try {
        return json(await syncRecentSupplierOrdersToSheet(env, body));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "GET" && parts[0] === "shopify-webhook-status") {
      try {
        return json(await checkShopifyWebhookStatus(env, `${url.origin}/shopify-order-webhook`));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "GET" && parts[0] === "shopify-payouts") {
      try {
        return json(await getShopifyPaymentsPayouts(env, {
          first: url.searchParams.get("first") || 25,
          query: url.searchParams.get("query") || "",
          reverse: url.searchParams.get("reverse") !== "false"
        }));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "POST" && parts[0] === "supplier-tracking-sync") {
      let body;
      try {
        body = await req.json();
      } catch (e) {
        body = {};
      }
      try {
        return json(await syncSupplierTrackingFromSheet(env, body));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "POST" && parts[0] === "supplier-portal-import-sheet") {
      let body;
      try {
        body = await req.json();
      } catch (e) {
        body = {};
      }
      try {
        return json(await importSupplierSheetOrdersToPortal(env, body));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "POST" && parts[0] === "supplier-portal-hide-item") {
      let body;
      try {
        body = await req.json();
      } catch (e) {
        body = {};
      }
      try {
        return json(await hideSupplierPortalItem(env, body));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "POST" && parts[0] === "launch-b30-bundle") {
      try {
        return json(await launchB30BundleDiscount(env));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "POST" && parts[0] === "launch-b22-bundle") {
      try {
        return json(await launchB22BundleDiscount(env));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "POST" && parts[0] === "launch-air-pro-addon") {
      try {
        return json(await launchAirProAddonDiscount(env));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "POST" && parts[0] === "launch-telegram-discount") {
      try {
        return json(await launchTelegramDiscount(env));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "POST" && parts[0] === "launch-b30-telegram-discount") {
      try {
        return json(await launchB30TelegramDiscount(env));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "POST" && parts[0] === "sync-linked-price") {
      let body;
      try {
        body = await req.json();
      } catch (e) {
        return json({ error: "Invalid JSON body" }, 400);
      }
      try {
        return json(await syncLinkedPriceFromR2(env, body));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "POST" && parts[0] === "rename-category") {
      let body;
      try {
        body = await req.json();
      } catch (e) {
        return json({ error: "Invalid JSON body" }, 400);
      }
      try {
        return json(await renameCategoryLabel(env, body));
      } catch (error) {
        return json({ error: error.message }, 400);
      }
    }
    if (req.method === "POST" && parts[0] === "timed-sale") {
      let body;
      try {
        body = await req.json();
      } catch (e) {
        return json({ error: "Invalid JSON body" }, 400);
      }
      try {
        return json(await startTimedSaleFromR2(env, body));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "POST" && parts[0] === "process-expired-sales") {
      try {
        return json(await processExpiredTimedSales(env));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "POST" && parts[0] === "restore-standard-stock") {
      let body;
      try {
        body = await req.json();
      } catch (e) {
        return json({ error: "Invalid JSON body" }, 400);
      }
      try {
        return json(await restoreStandardStockFromR2(env, body));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "POST" && parts[0] === "restore-b30-shopify-stock") {
      let body;
      try {
        body = await req.json();
      } catch (e) {
        return json({ error: "Invalid JSON body" }, 400);
      }
      try {
        return json(await restoreB30ShopifyStockFromR2(env, body));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "POST" && parts[0] === "checkout-link-mode") {
      let body;
      try {
        body = await req.json();
      } catch (e) {
        return json({ error: "Invalid JSON body" }, 400);
      }
      try {
        return json(await switchCheckoutLinksFromR2(env, body));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "POST" && parts[0] === "grass-preview") {
      let formData;
      try {
        formData = await req.formData();
      } catch (e) {
        return json({ error: "Invalid multipart form data" }, 400);
      }
      try {
        return json(await createGrassPreview(env, formData));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (parts[0] === "grass-jobs") {
      if (req.method === "POST" && !parts[1]) {
        let formData;
        try {
          formData = await req.formData();
        } catch (e) {
          return json({ error: "Invalid multipart form data" }, 400);
        }
        try {
          return await createGrassJob(req, env, formData, ctx);
        } catch (error) {
          return json({ error: error.message }, 500);
        }
      }
      if (req.method === "GET" && !parts[1]) {
        try {
          return await getGrassJobs(req, env, ctx);
        } catch (error) {
          return json({ error: error.message }, 500);
        }
      }
      if (req.method === "POST" && parts[1] === "resume") {
        try {
          return await resumeGrassJobFromRequest(req, env, ctx);
        } catch (error) {
          return json({ error: error.message }, 500);
        }
      }
      if (req.method === "POST" && parts[1] === "work") {
        const body = await req.json().catch(() => ({}));
        const id = body.id || url.searchParams.get("id");
        if (!id) return json({ error: "Missing background job id" }, 400);
        try {
          const job = await processNextGrassJobItem(env, id, { force: !!body.force });
          return json({ ok: true, job: publicGrassJob(job) });
        } catch (error) {
          return json({ error: error.message }, 500);
        }
      }
      if (req.method === "POST" && parts[1] === "retry-failed") {
        try {
          return await retryFailedGrassJob(req, env, ctx);
        } catch (error) {
          return json({ error: error.message }, 500);
        }
      }
      if (req.method === "POST" && parts[1] === "cancel") {
        try {
          return await cancelGrassJob(req, env);
        } catch (error) {
          return json({ error: error.message }, 500);
        }
      }
    }
    if (req.method === "POST" && parts[0] === "yupoo-images") {
      let body;
      try {
        body = await req.json();
      } catch (e) {
        return json({ error: "Invalid JSON body" }, 400);
      }
      try {
        return json(await listYupooImages(body.url, body.limit));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "GET" && parts[0] === "yupoo-image") {
      try {
        return await proxyYupooImage(url.searchParams.get("url"));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "GET" && parts[0] === "object") {
      const key = parts.slice(1).map(decodeURIComponent).join("/");
      if (!key || key.includes("..") || key.includes("\\")) {
        return json({ error: "Invalid object key" }, 400);
      }
      const object = await env.BUCKET.get(key);
      if (!object) return json({ error: "Object not found" }, 404);
      const headers = new Headers(cors);
      object.writeHttpMetadata(headers);
      headers.set("etag", object.httpEtag);
      headers.set("Cache-Control", "no-store, max-age=0");
      return new Response(req.method === "HEAD" ? null : object.body, { status: 200, headers });
    }
    if (req.method === "GET" && parts[0] === "list") {
      const out = [];
      let cursor;
      do {
        const r = await env.BUCKET.list({ limit: 1e3, cursor });
        out.push(...r.objects.map((o) => ({
          key: o.key,
          url: PUBLIC_BASE + o.key,
          size: o.size,
          uploaded: o.uploaded
        })));
        cursor = r.truncated ? r.cursor : null;
      } while (cursor);
      return json({ objects: out });
    }
    if (req.method === "POST" && parts[0] === "copy-r2-object") {
      let body;
      try {
        body = await req.json();
      } catch (e) {
        return json({ error: "Invalid JSON body" }, 400);
      }
      try {
        return json(await copyR2Object(env, body));
      } catch (error) {
        return json({ error: error.message }, 500);
      }
    }
    if (req.method === "PUT" && parts[0] === "upload") {
      const key = parts.slice(1).map(decodeURIComponent).join("/");
      if (!key) return json({ error: "Missing key" }, 400);
      if (key === "products.json") {
        const body = await req.json();
        const incoming = Array.isArray(body) ? body : body.products;
        if (!Array.isArray(incoming)) return json({error:"Invalid catalogue"},400);
        await changePublishCatalogue(env, latest => {
          const byId = new Map(latest.map(p => [String(p.id),p]));
          const rows = incoming.map(entry => {
            const saved = byId.get(String(entry.id)), job = saved?.publishJob;
            if (job && entry.publishJob?.key !== job.key && entry.created_at !== saved.created_at)
              throw new Error("Product number already used. Refresh products before saving.");
            const row = job ? {...entry,publishJob:job} : {...entry};
            const sameProduct = !saved?.created_at || !entry.created_at || entry.created_at === saved.created_at;
            const incomingLinked = entry.shopifyVariantId || entry.shopifyPlaceholder?.shopifyProductId;
            const savedLinked = saved?.shopifyVariantId || saved?.shopifyPlaceholder?.shopifyProductId;
            if (sameProduct && savedLinked && !incomingLinked)
              for (const field of checkoutResultFields) if (field in saved && (row[field] == null || row[field] === "")) row[field] = saved[field];
            if (job && job.status === "complete" && entry.publishJob?.status !== "complete")
              for (const field of checkoutResultFields) if (field in saved) row[field] = saved[field];
            return row;
          });
          const submitted = new Set(rows.map(p => String(p.id)));
          for (const p of latest) if (p.publishJob && !submitted.has(String(p.id)) && String(p.id) !== url.searchParams.get("removeProduct")) rows.push(p);
          latest.splice(0,latest.length,...rows);
          return {write:true};
        });
        return json({ok:true,key,url:PUBLIC_BASE+key});
      }
      await env.BUCKET.put(key, req.body, {
        httpMetadata: { contentType: req.headers.get("Content-Type") || "application/octet-stream" }
      });
      return json({ ok: true, key, url: PUBLIC_BASE + key });
    }
    if (req.method === "DELETE" && parts[0] === "delete") {
      const key = parts.slice(1).map(decodeURIComponent).join("/");
      if (!key) return json({ error: "Missing key" }, 400);
      await env.BUCKET.delete(key);
      return json({ ok: true });
    }
    if (req.method === "POST" && parts[0] === "wix-sync") {
      if (!env.WIX_API_TOKEN) return json({ error: "WIX_API_TOKEN env var not set" }, 500);
      if (!env.WIX_SITE_ID) return json({ error: "WIX_SITE_ID env var not set" }, 500);
      const all = [];
      let cursor = null;
      let pages = 0;
      do {
        const search = cursor ? { cursorPaging: { limit: 100, cursor } } : { cursorPaging: { limit: 100 } };
        const body = JSON.stringify({ search });
        const r = await fetch("https://www.wixapis.com/stores/v3/products/search", {
          method: "POST",
          headers: {
            "Authorization": env.WIX_API_TOKEN,
            "wix-site-id": env.WIX_SITE_ID,
            "Content-Type": "application/json"
          },
          body
        });
        if (!r.ok) {
          const t = await r.text().catch(() => "");
          return json({ error: "Wix API " + r.status, detail: t.slice(0, 500) }, 502);
        }
        const data = await r.json();
        for (const p of data.products || []) {
          all.push({
            id: p.id,
            name: (p.name || "").trim(),
            slug: p.slug,
            url: "https://www.essentialsblanks.net/product-page/" + p.slug,
            image: p.media && p.media.main && p.media.main.image && p.media.main.image.url || "",
            priceMin: p.actualPriceRange && p.actualPriceRange.minValue && p.actualPriceRange.minValue.amount || "",
            priceMax: p.actualPriceRange && p.actualPriceRange.maxValue && p.actualPriceRange.maxValue.amount || "",
            compareMin: p.compareAtPriceRange && p.compareAtPriceRange.minValue && p.compareAtPriceRange.minValue.amount || "",
            visible: p.visible !== false,
            availability: p.inventory && p.inventory.availabilityStatus || ""
          });
        }
        cursor = data.pagingMetadata && data.pagingMetadata.cursors && data.pagingMetadata.cursors.next || null;
        pages++;
      } while (cursor && pages < 50);
      const payload = JSON.stringify({
        updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
        count: all.length,
        products: all
      });
      await env.BUCKET.put("wix-products.json", payload, {
        httpMetadata: { contentType: "application/json" }
      });
      return json({ ok: true, count: all.length, updatedAt: (/* @__PURE__ */ new Date()).toISOString() });
    }
    if (req.method === "POST" && parts[0] === "wix-orders-sync") {
      if (!env.WIX_API_TOKEN) return json({ error: "WIX_API_TOKEN env var not set" }, 500);
      if (!env.WIX_SITE_ID) return json({ error: "WIX_SITE_ID env var not set" }, 500);
      const all = [];
      let cursor = null;
      let pages = 0;
      const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1e3);
      do {
        const search = cursor ? { cursorPaging: { limit: 50, cursor } } : { cursorPaging: { limit: 50 }, sort: [{ fieldName: "createdDate", order: "DESC" }] };
        const r = await fetch("https://www.wixapis.com/ecom/v1/orders/search", {
          method: "POST",
          headers: {
            "Authorization": env.WIX_API_TOKEN,
            "wix-site-id": env.WIX_SITE_ID,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ search })
        });
        if (!r.ok) {
          const t = await r.text().catch(() => "");
          return json({ error: "Wix Orders API " + r.status, detail: t.slice(0, 500) }, 502);
        }
        const data = await r.json();
        let stopPaging = false;
        for (const o of data.orders || []) {
          if (new Date(o.createdDate) < cutoff) {
            stopPaging = true;
            break;
          }
          const ship = o.recipientInfo && o.recipientInfo.address || {};
          const contact = o.recipientInfo && o.recipientInfo.contactDetails || {};
          all.push({
            id: o.id,
            number: o.number,
            createdDate: o.createdDate,
            paymentStatus: o.paymentStatus,
            fulfillmentStatus: o.fulfillmentStatus,
            archived: !!o.archived,
            status: o.status,
            total: o.priceSummary && o.priceSummary.total && o.priceSummary.total.amount || "0.00",
            currency: o.currency,
            buyer: {
              name: ((contact.firstName || "") + " " + (contact.lastName || "")).trim(),
              email: o.buyerInfo && o.buyerInfo.email || "",
              phone: contact.phone || ""
            },
            shipping: {
              addressLine: ship.addressLine || "",
              city: ship.city || "",
              postalCode: ship.postalCode || "",
              country: ship.country || "",
              countryFullname: ship.countryFullname || ""
            },
            lineItems: (o.lineItems || []).map((li) => ({
              productId: li.catalogReference && li.catalogReference.catalogItemId || "",
              productName: li.productName && li.productName.original || "",
              image: li.image && li.image.url || "",
              quantity: li.quantity || 1,
              price: li.price && li.price.amount || "0.00",
              options: li.catalogReference && li.catalogReference.options && li.catalogReference.options.options || {}
            }))
          });
        }
        if (stopPaging) break;
        cursor = data.metadata && data.metadata.cursors && data.metadata.cursors.next || null;
        pages++;
      } while (cursor && pages < 30);
      const payload = JSON.stringify({
        updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
        count: all.length,
        orders: all
      });
      await env.BUCKET.put("wix-orders.json", payload, {
        httpMetadata: { contentType: "application/json" }
      });
      return json({ ok: true, count: all.length, updatedAt: (/* @__PURE__ */ new Date()).toISOString() });
    }
    if (req.method === "POST" && parts[0] === "wix-create-product") {
      if (!env.WIX_API_TOKEN) return json({ error: "WIX_API_TOKEN env var not set" }, 500);
      if (!env.WIX_SITE_ID) return json({ error: "WIX_SITE_ID env var not set" }, 500);
      let body;
      try {
        body = await req.json();
      } catch (e) {
        return json({ error: "Invalid JSON body" }, 400);
      }
      const name = (body.name || "").trim();
      const priceAmount2 = String(body.priceAmount || "").replace(/[£$,\s]/g, "");
      const compareAmount = String(body.comparePriceAmount || "").replace(/[£$,\s]/g, "");
      const sizes = Array.isArray(body.sizes) ? body.sizes.map((s) => String(s).trim()).filter(Boolean) : [];
      const colours = Array.isArray(body.colours) ? body.colours.map((c) => String(c).trim()).filter(Boolean) : [];
      if (!name) return json({ error: "Missing name" }, 400);
      if (!priceAmount2 || isNaN(parseFloat(priceAmount2))) {
        return json({ error: "Missing or invalid price (expected a number like 89.99)" }, 400);
      }
      const variantPrice = { actualPrice: { amount: priceAmount2 } };
      if (compareAmount && !isNaN(parseFloat(compareAmount))) {
        variantPrice.compareAtPrice = { amount: compareAmount };
      }
      const options = [];
      if (sizes.length) {
        options.push({
          name: "Size",
          optionRenderType: "TEXT_CHOICES",
          choicesSettings: { choices: sizes.map((s) => ({ choiceType: "CHOICE_TEXT", name: s })) }
        });
      }
      if (colours.length) {
        options.push({
          name: "Color",
          optionRenderType: "TEXT_CHOICES",
          choicesSettings: { choices: colours.map((c) => ({ choiceType: "CHOICE_TEXT", name: c })) }
        });
      }
      const sizeList = sizes.length ? sizes : [null];
      const colourList = colours.length ? colours : [null];
      const variants = [];
      for (const sz of sizeList) {
        for (const co of colourList) {
          const choices = [];
          if (sz) choices.push({ optionChoiceNames: { optionName: "Size", choiceName: sz, renderType: "TEXT_CHOICES" } });
          if (co) choices.push({ optionChoiceNames: { optionName: "Color", choiceName: co, renderType: "TEXT_CHOICES" } });
          variants.push({
            visible: true,
            choices,
            price: variantPrice,
            physicalProperties: {}
          });
        }
      }
      const product = {
        name,
        visible: true,
        productType: "PHYSICAL",
        physicalProperties: {},
        options,
        variantsInfo: { variants }
      };
      const r = await fetch("https://www.wixapis.com/stores/v3/products", {
        method: "POST",
        headers: {
          "Authorization": env.WIX_API_TOKEN,
          "wix-site-id": env.WIX_SITE_ID,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ product })
      });
      if (!r.ok) {
        const t = await r.text().catch(() => "");
        return json({ error: "Wix API " + r.status, detail: t.slice(0, 500) }, 502);
      }
      const data = await r.json();
      const p = data.product || {};
      const publicUrl = p.slug ? "https://www.essentialsblanks.net/product-page/" + p.slug : "";
      return json({ ok: true, id: p.id, slug: p.slug, name: p.name, url: publicUrl });
    }
    return json({ error: "Not found" }, 404);
  }
};
const deliveryProfileIds = {
  next: "gid://shopify/DeliveryProfile/120193614074",
  standard: "gid://shopify/DeliveryProfile/120194040058",
  three: "gid://shopify/DeliveryProfile/120488788218",
  threeAndStandard: "gid://shopify/DeliveryProfile/120488820986"
};

async function deliveryVariants(env, identifier) {
  const variants = [];
  let after = null;
  do {
    const data = await shopifyGraphql(env, `query($identifier: ProductIdentifierInput!, $after: String) {
      productByIdentifier(identifier: $identifier) {
        variants(first: 100, after: $after) {
          nodes { id deliveryProfile { id } inventoryPolicy inventoryItem { tracked } }
          pageInfo { hasNextPage endCursor }
        }
      }
    }`, { identifier, after });
    const page = data.productByIdentifier?.variants;
    if (!page) break;
    variants.push(...page.nodes);
    after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (after);
  return variants;
}

async function setVariantDelivery(env, variants, target, managedProfiles) {
  const changes = new Map();
  for (const variant of variants) {
    const current = variant.deliveryProfile?.id;
    if (current === target || (!target && !managedProfiles.includes(current))) continue;
    const profile = target || current;
    if (!changes.has(profile)) changes.set(profile, []);
    changes.get(profile).push(variant.id);
  }
  for (const [id, ids] of changes) {
    for (let offset = 0; offset < ids.length; offset += 100) {
      const field = target ? "variantsToAssociate" : "variantsToDissociate";
      const data = await shopifyGraphql(env,
        "mutation($id:ID!,$profile:DeliveryProfileInput!){deliveryProfileUpdate(id:$id,profile:$profile){userErrors{message}}}",
        { id, profile: { [field]: ids.slice(offset, offset + 100) } });
      const errors = data.deliveryProfileUpdate.userErrors;
      if (errors.length) throw new Error(errors.map(error => error.message).join("; "));
    }
  }
}

async function syncProductDelivery(env, body, storedProduct) {
  const id = String(body.productId || "");
  if (!/^\d+$/.test(id)) throw new Error("Invalid product ID");
  const delivery = String(body.delivery || "");
  const three = splitList(delivery).includes("3 Days");
  const standard = /7\s*[-–]\s*14/i.test(delivery);
  const next = /next\s*day/i.test(delivery);
  if (!three && !standard && !next) throw new Error("Choose at least one delivery option");
  if (!storedProduct) {
    const {list} = await readProductsPayload(env);
    storedProduct = list.find(item => String(item.id) === id);
  }
  if (!storedProduct) throw new Error("Product was not found");
  const savedId = normalizeShopifyNumericId(shopifyProductIdForRawProduct(storedProduct));
  const handle = extractShopifyHandle(body.link || storedProduct.shopifyLink || storedProduct.link, env);
  const identifier = handle ? {handle} : savedId ? {id: "gid://shopify/Product/" + savedId} : {handle: "blank-item-" + id.padStart(3, "0")};
  const fastHandle = id === "101" ? fastDeliveryWatchHandle : "esntls-fast-" + id;
  let [blankVariants, fastVariants] = await Promise.all([
    deliveryVariants(env, identifier), deliveryVariants(env, {handle:fastHandle})
  ]);
  if (next && !blankVariants.length) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    blankVariants = await deliveryVariants(env, identifier);
  }
  if ((three || standard) && !blankVariants.length)
    throw new Error("Link or generate the Shopify checkout product before enabling standard delivery");
  if (next && !three && !standard && !fastVariants.length && !fastDeliverySourceIds.includes(id) &&
      blankVariants.length && blankVariants.every(v => v.inventoryPolicy === "DENY" && v.inventoryItem.tracked)) {
    await setVariantDelivery(env, blankVariants, deliveryProfileIds.next, []);
    return {ok:true, productId:id, delivery, standard, three, next};
  }
  if (next && (!fastVariants.length || !fastVariants.every(v => v.inventoryPolicy === "DENY" && v.inventoryItem.tracked)))
    throw new Error("Set up the UK stock product in Shopify with tracked inventory and overselling disabled before enabling next-day delivery");
  if (blankVariants.some(v => fastVariants.some(f => f.id === v.id)))
    throw new Error("The blank item and the next-day stock item must be separate Shopify products");
  const profiles = deliveryProfileIds;
  const target = three ? (standard ? profiles.threeAndStandard : profiles.three) : (standard ? profiles.standard : null);
  await setVariantDelivery(env, blankVariants, target, [profiles.standard, profiles.three, profiles.threeAndStandard]);
  await setVariantDelivery(env, fastVariants, next ? profiles.next : null, [profiles.next]);
  return {ok:true, productId:id, delivery, standard, three, next};
}

// Stock editing for products that already exist. Next-day units live on a tracked
// Shopify product; 7-14 day sizes use the blank product, which is never counted.
const stockLocationId = env => env.UK_STOCK_LOCATION_ID || "gid://shopify/Location/94012604666";
const variantLabel = variant => variant.selectedOptions.map(option => option.value).join(" / ").replace(/^Default Title$/, "One Size");
const hasTrackedStock = item => Boolean(item?.variants.length) && item.variants.every(v => v.inventoryPolicy === "DENY" && v.inventoryItem.tracked);

async function stockProduct(env, identifier) {
  const data = await shopifyGraphql(env, `query($identifier: ProductIdentifierInput!, $location: ID!) {
    productByIdentifier(identifier: $identifier) {
      id title handle status publishedAt
      featuredMedia { preview { image { url } } }
      variants(first: 100) { nodes {
        id sku price inventoryPolicy inventoryQuantity
        selectedOptions { name value }
        inventoryItem { id tracked inventoryLevel(locationId: $location) { quantities(names: ["available"]) { quantity } } }
      } }
    }
  }`, { identifier, location: stockLocationId(env) });
  const item = data.productByIdentifier;
  return item ? { ...item, variants: item.variants.nodes } : null;
}

async function loadStockProducts(env, productId, edits = {}) {
  const id = String(productId || "");
  if (!/^\d+$/.test(id)) throw new Error("Invalid product ID");
  const { list } = await readProductsPayload(env);
  const saved = list.find(item => String(item.id) === id);
  if (!saved) throw new Error("Product was not found");
  if (["running", "queued"].includes(saved.publishJob?.status)) throw new Error("Shopify is still setting this product up. Try again in a minute.");
  const raw = { ...saved, ...edits };
  const savedId = normalizeShopifyNumericId(shopifyProductIdForRawProduct(saved));
  const handle = extractShopifyHandle(raw.link || saved.shopifyLink, env);
  const identifier = handle ? { handle } : savedId ? { id: "gid://shopify/Product/" + savedId } : { handle: "blank-item-" + id.padStart(3, "0") };
  const fastHandle = id === "101" ? fastDeliveryWatchHandle : "esntls-fast-" + id;
  const [blank, fast] = await Promise.all([stockProduct(env, identifier), stockProduct(env, { handle: fastHandle })]);
  return { id, raw, blank, fast, fastHandle, product: normalizeStoredProduct(raw) };
}

function stockRows(env, { product, blank, fast }) {
  const holder = fast || (hasTrackedStock(blank) ? blank : null);
  const rows = (holder?.variants || []).map(variant => ({
    label: variantLabel(variant),
    quantity: variant.inventoryItem.inventoryLevel?.quantities[0]?.quantity ?? variant.inventoryQuantity ?? 0
  }));
  // Sizes on the site that the next-day product does not have yet.
  const oneOption = !holder || holder.variants.every(v => v.selectedOptions.length === 1 && v.selectedOptions[0].name === "Size");
  if (oneOption) for (const variant of buildProductVariantPlan(product, env).variants) {
    const label = variant.optionValues.map(option => option.name).join(" / ");
    if (!rows.some(row => row.label === label)) rows.push({ label, quantity: 0 });
  }
  const order = label => label.startsWith("UK ") ? parseFloat(label.slice(3)) : ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"].indexOf(label.split(" / ")[0]);
  return rows.sort((a, b) => order(a.label) - order(b.label));
}

async function readProductStock(env, productId) {
  const state = await loadStockProducts(env, productId);
  return { ok: true, productId: state.id, hasNextDay: Boolean(state.fast) || hasTrackedStock(state.blank), rows: stockRows(env, state) };
}

async function openStockProduct(env, item) {
  if (item.status !== "ACTIVE" || !item.publishedAt) {
    const opened = await activateAndPublishShopifyProduct(env, item.id);
    if (opened.published?.status === "error") throw new Error("Shopify could not publish the checkout item: " + opened.published.error);
  }
}

async function addNextDaySizes(env, fast, labels, quantities, price) {
  if (!labels.length) return;
  const prefix = String(fast.variants[0]?.sku || "").match(/^ESNTLS-\d+-FAST-/i)?.[0] || fast.handle.replace(/^esntls-fast-/, "ESNTLS-") + "-FAST-";
  const data = await shopifyGraphql(env, `mutation($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
    productVariantsBulkCreate(productId: $productId, variants: $variants) { userErrors { message } }
  }`, { productId: fast.id, variants: labels.map(label => ({
    optionValues: [{ optionName: "Size", name: label }],
    price,
    inventoryPolicy: "DENY",
    inventoryItem: { sku: prefix + slugify(label).toUpperCase(), tracked: true },
    inventoryQuantities: [{ locationId: stockLocationId(env), availableQuantity: quantities[label] }]
  })) });
  const errors = data.productVariantsBulkCreate.userErrors;
  if (errors.length) throw new Error("Shopify could not add a size: " + errors.map(error => error.message).join("; "));
}

async function saveProductStock(env, body) {
  const delivery = String(body.delivery || "");
  const next = /next\s*day/i.test(delivery);
  const standard = /7\s*[-–]\s*14/i.test(delivery);
  const three = splitList(delivery).includes("3 Days");
  if (!next && !standard && !three) throw new Error("Choose at least one delivery option");
  const changes = Array.isArray(body.rows) ? body.rows : [];
  for (const row of changes) if (!Number.isInteger(row.quantity) || row.quantity < 0 || row.quantity > 1000000 || !Number.isInteger(row.was))
    throw new Error("Enter a whole quantity of zero or more for " + row.label);
  const price = priceAmount(body.price);
  if (!price) throw new Error("Enter a selling price before putting this product in stock");
  const edits = { price: body.price, delivery };
  for (const key of ["link", "name", "category"]) if (body[key]) edits[key] = body[key];
  const state = await loadStockProducts(env, body.productId, edits);
  const { id, blank, fastHandle, product } = state;
  let fast = state.fast;
  if (!blank && (standard || three || !fast)) throw new Error("This product has no Shopify checkout item yet. Open Advanced checkout settings and tap Generate Shopify Product first.");
  if (fast && blank?.id === fast.id && (standard || three)) throw new Error("This product sells from its next-day stock item only. It needs a separate checkout item before other delivery options can be added.");
  const known = stockRows(env, state);
  for (const row of changes) if (!known.some(item => item.label === row.label)) throw new Error("Size " + row.label + " is not on this product");
  const quantities = Object.fromEntries(known.map(row => [row.label, row.quantity]));
  for (const row of changes) {
    // A sale since the page was opened must not be overwritten.
    if (row.quantity !== row.was && quantities[row.label] !== row.was) throw new Error("Stock for " + row.label + " changed to " + quantities[row.label] + " since you opened this. Check the quantities and save again.");
    quantities[row.label] = row.quantity;
  }
  // Next-day units can stay on the checkout item only while it has no other delivery option.
  const usesBlank = next && !fast && !standard && !three && !fastDeliverySourceIds.includes(id) && hasTrackedStock(blank);
  if (next && !fast && !usesBlank) {
    if (!Object.values(quantities).some(quantity => quantity > 0)) throw new Error("Enter a next-day quantity for at least one size, or turn off Next Day.");
    const image = blank.featuredMedia?.preview?.image?.url;
    if (!image) throw new Error("The Shopify checkout item has no picture yet. Generate the Shopify product first.");
    await createShopifyProduct(env, product, image, blank.title + " · Fast UK delivery", { quantities }, fastHandle);
    fast = await stockProduct(env, { handle: fastHandle });
    if (!fast) throw new Error("Shopify is still saving the next-day stock. Reopen this product in a minute to check it.");
  } else if (next) {
    const holder = fast || blank;
    if (!hasTrackedStock(holder)) throw new Error("The next-day item in Shopify must track stock and stop selling at zero");
    const byLabel = new Map(holder.variants.map(variant => [variantLabel(variant), variant]));
    const updates = changes.filter(row => row.quantity !== row.was && byLabel.has(row.label));
    if (updates.length) {
      const data = await shopifyGraphql(env, `mutation($input: InventorySetQuantitiesInput!, $key: String!) {
        inventorySetQuantities(input: $input) @idempotent(key: $key) { userErrors { message } }
      }`, { key: crypto.randomUUID(), input: { name: "available", reason: "correction", quantities: updates.map(row => ({
        inventoryItemId: byLabel.get(row.label).inventoryItem.id,
        locationId: stockLocationId(env),
        quantity: row.quantity,
        changeFromQuantity: row.was
      })) } });
      const errors = data.inventorySetQuantities.userErrors;
      if (errors.length) throw new Error("Shopify did not change the stock: " + errors.map(error => error.message).join("; "));
    }
    await addNextDaySizes(env, holder, changes.filter(row => row.quantity > 0 && !byLabel.has(row.label)).map(row => row.label), quantities, price);
    if (body.priceChanged && fast) {
      const data = await shopifyGraphql(env, PRODUCT_VARIANTS_BULK_UPDATE_MUTATION, { productId: fast.id, variants: fast.variants.map(variant => ({ id: variant.id, price })) });
      const errors = data.productVariantsBulkUpdate.userErrors;
      if (errors.length) throw new Error("Shopify next-day price update failed: " + errors.map(error => error.message).join("; "));
    }
    await openStockProduct(env, holder);
  }
  if (standard || three) await openStockProduct(env, blank);
  if (standard) await ensureUnlimitedStandardVariants(env, blank.id);
  await syncProductDelivery(env, { productId: id, delivery, link: state.raw.link }, state.raw);
  const nextDayVariants = next ? await shopifyVariantMapForProduct(env, (fast || blank).id, product) : null;
  if (nextDayVariants) await changePublishCatalogue(env, list => {
    const item = list.find(entry => String(entry.id) === id);
    if (!item) return {};
    item.shopifyPlaceholder = { ...item.shopifyPlaceholder, nextDayVariants };
    return { write: true };
  });
  return { ok: true, productId: id, delivery, nextDayVariants };
}

export {
  r2_worker_default as default
};
//# sourceMappingURL=r2-worker.js.map
