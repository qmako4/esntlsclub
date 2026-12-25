var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker/site-cdn-worker.js
var GITHUB_ORIGIN = "https://raw.githubusercontent.com/qmako4/esntlsclub/6ee42a21bd9238e384ff84d855048dc02c717cf9";
// Previous release: 8ce8c6a77f9d18ed47cbca4ba45ae5271083cea5. Rollback to the pre-redesign storefront: f7afc8e86a2d4dd0a0ccadfe44b00dc49d5a0574
var R2_PUBLIC_ORIGIN = "https://pub-43c9cf7fd2904289881c21839332521c.r2.dev";
var MEDIA_CACHE_VERSION = "4";
var SOURCE_CACHE_VERSION = "89-boxing-day-admin-category";
var PUBLIC_ROOT_FILES = /* @__PURE__ */ new Set([
  "admin.html",
  "admin-config.js",
  "cart.js",
  "christmas.js",
  "image-compressor.html",
  "index.html",
  "index-old.html",
  "product.html",
  "product-old.html",
  "products.json",
  "stock-story-generator.html",
  "support.html",
  "sync.html",
  "data/customer-reviews.json",
  "data/product-reviews.json"
]);
var CONTENT_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mp4": "video/mp4",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp"
};
function extensionFor(pathname) {
  const dot = pathname.lastIndexOf(".");
  return dot === -1 ? "" : pathname.slice(dot).toLowerCase();
}
__name(extensionFor, "extensionFor");
function publicFileFor(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded === "/") return "index.html";
  const normalized = decoded.replace(/^\/+/, "");
  if (!normalized || normalized.includes("..") || normalized.includes("\\")) return null;
  if (normalized === "product") return "product.html";
  if (normalized === "admin") return "admin.html";
  if (normalized === "support") return "support.html";
  if (PUBLIC_ROOT_FILES.has(normalized)) return normalized;
  if (/^img\/[A-Za-z0-9._-]+\.(?:gif|jpe?g|png|svg|webp)$/i.test(normalized)) {
    return normalized;
  }
  if (/^img\/review-media\/[A-Za-z0-9._-]+\.(?:jpe?g|mp4)$/i.test(normalized)) {
    return normalized;
  }
  return null;
}
__name(publicFileFor, "publicFileFor");
function mediaKeyFor(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (!decoded.startsWith("/media/")) return null;
  const key = decoded.slice("/media/".length);
  if (!key || key.includes("..") || key.includes("\\")) return null;
  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]*\.(?:gif|jpe?g|json|png|svg|webp)$/i.test(key)) return null;
  return key;
}
__name(mediaKeyFor, "mediaKeyFor");
function cacheSettings(file) {
  const extension = extensionFor(file);
  if (file === "admin.html") {
    return { browserTtl: 0, edgeTtl: 0 };
  }
  if ([".gif", ".ico", ".jpeg", ".jpg", ".mp4", ".png", ".svg", ".webp"].includes(extension)) {
    return { browserTtl: 86400, edgeTtl: 604800 };
  }
  return { browserTtl: 60, edgeTtl: 300 };
}
__name(cacheSettings, "cacheSettings");
function responseHeaders(originHeaders, file, browserTtl, colo) {
  const headers = new Headers(originHeaders);
  const extension = extensionFor(file);
  headers.delete("content-encoding");
  headers.delete("content-length");
  headers.delete("content-security-policy");
  headers.delete("cross-origin-resource-policy");
  headers.delete("expires");
  headers.delete("x-frame-options");
  if (file === "admin.html") {
    headers.set("Cache-Control", "no-store, max-age=0");
  } else if (file === "product.html") {
    headers.set("Cache-Control", "no-cache");
  } else {
    headers.set("Cache-Control", `public, max-age=${browserTtl}, stale-while-revalidate=86400`);
  }
  headers.set("Content-Type", CONTENT_TYPES[extension] || "application/octet-stream");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-ESNTLS-Edge", colo || "unknown");
  headers.set("X-ESNTLS-Source-Version", SOURCE_CACHE_VERSION);
  headers.set("X-Frame-Options", "SAMEORIGIN");
  return headers;
}
__name(responseHeaders, "responseHeaders");
var RESIZE_WIDTHS = [160, 320, 480, 640, 960, 1280];
function resizeWidthFor(request, key) {
  if (!/\.(?:jpe?g|png|webp)$/i.test(key)) return 0;
  const requested = Number(new URL(request.url).searchParams.get("w"));
  if (!requested) return 0;
  return RESIZE_WIDTHS.find((w) => w >= requested) || RESIZE_WIDTHS[RESIZE_WIDTHS.length - 1];
}
__name(resizeWidthFor, "resizeWidthFor");
async function resizeImage(env, object, width) {
  if (!env.IMAGES) return null;
  try {
    const result = await env.IMAGES.input(object.body).transform({ width, fit: "scale-down" }).output({ format: "image/webp", quality: 80 });
    const response = result.response();
    if (!response.ok || !response.body) return null;
    return { body: response.body, contentType: "image/webp" };
  } catch (error) {
    return null;
  }
}
__name(resizeImage, "resizeImage");
async function serveMedia(request, key, env, context) {
  const extension = extensionFor(key);
  const isJson = extension === ".json";
  const browserTtl = isJson ? 30 : 604800;
  const edgeTtl = isJson ? 60 : 2592e3;
  const width = resizeWidthFor(request, key);
  const cacheUrl = new URL(request.url);
  cacheUrl.search = "";
  cacheUrl.searchParams.set("__edge", MEDIA_CACHE_VERSION);
  if (width) cacheUrl.searchParams.set("w", String(width));
  const cacheKey = new Request(cacheUrl.toString(), { method: "GET" });
  const cache = caches.default;
  const cached = await cache.match(cacheKey);
  if (cached) {
    const cachedHeaders = new Headers(cached.headers);
    cachedHeaders.set("Cache-Control", `public, max-age=${browserTtl}`);
    cachedHeaders.set("X-ESNTLS-Edge", request.cf && request.cf.colo || "unknown");
    cachedHeaders.set("X-ESNTLS-Media-Cache", "HIT");
    return new Response(request.method === "HEAD" ? null : cached.body, {
      status: cached.status,
      statusText: cached.statusText,
      headers: cachedHeaders
    });
  }
  const object = await env.MEDIA_BUCKET.get(key);
  if (object === null) {
    return new Response("Not found", {
      status: 404,
      headers: {
        "Cache-Control": "public, max-age=60",
        "Content-Type": "text/plain; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "X-ESNTLS-Edge": request.cf && request.cf.colo || "unknown"
      }
    });
  }
  const objectHeaders = new Headers();
  object.writeHttpMetadata(objectHeaders);
  objectHeaders.set("etag", object.httpEtag);
  const headers = responseHeaders(
    objectHeaders,
    key,
    browserTtl,
    request.cf && request.cf.colo
  );
  headers.set("X-ESNTLS-Media", "edge");
  headers.set("X-ESNTLS-Media-Cache", "MISS");
  headers.set("Cache-Control", `public, max-age=${browserTtl}, s-maxage=${edgeTtl}`);
  let body = object.body;
  let cacheable = true;
  if (width && request.method === "GET") {
    const resized = await resizeImage(env, object, width);
    if (resized) {
      body = resized.body;
      headers.set("Content-Type", resized.contentType);
      headers.delete("etag");
      headers.set("X-ESNTLS-Resized", String(width));
    } else {
      const original = await env.MEDIA_BUCKET.get(key);
      if (original) body = original.body;
      cacheable = false;
      headers.set("Cache-Control", "public, max-age=300");
    }
  }
  if (isJson) {
    headers.delete("etag");
    body = (await object.text()).split(`${R2_PUBLIC_ORIGIN}/`).join("/media/");
  }
  const response = new Response(request.method === "HEAD" ? null : body, {
    status: 200,
    headers
  });
  if (request.method === "GET" && cacheable) {
    const cacheResponse = response.clone();
    cacheResponse.headers.set("Cache-Control", `public, max-age=${edgeTtl}`);
    context.waitUntil(cache.put(cacheKey, cacheResponse));
  }
  return response;
}
__name(serveMedia, "serveMedia");
var site_cdn_worker_default = {
  async fetch(request, env, context) {
    const url = new URL(request.url);
    if (url.hostname === "www.esntlsclub.com") {
      url.hostname = "esntlsclub.com";
      url.protocol = "https:";
      return Response.redirect(url.toString(), 308);
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", {
        status: 405,
        headers: { Allow: "GET, HEAD" }
      });
    }
    const mediaKey = mediaKeyFor(url.pathname);
    if (mediaKey) return serveMedia(request, mediaKey, env, context);
    const file = publicFileFor(url.pathname);
    if (!file) {
      return new Response("Not found", {
        status: 404,
        headers: {
          "Cache-Control": "public, max-age=60",
          "Content-Type": "text/plain; charset=utf-8",
          "X-Content-Type-Options": "nosniff"
        }
      });
    }
    const { browserTtl, edgeTtl } = cacheSettings(file);
    const adminNoCache = file === "admin.html" ? `&t=${Date.now()}` : "";
    const originUrl = `${GITHUB_ORIGIN}/${file}?edge=${SOURCE_CACHE_VERSION}${adminNoCache}`;
    const originResponse = await fetch(originUrl, {
      cf: {
        cacheEverything: true,
        cacheTtl: edgeTtl,
        cacheTtlByStatus: {
          "200-299": edgeTtl,
          "404": 60,
          "500-599": 0
        }
      },
      headers: {
        Accept: request.headers.get("Accept") || "*/*",
        "User-Agent": "ESNTLS-Club-Edge/1.0",
        "Cache-Control": "no-cache"
      }
    });
    const headers = responseHeaders(
      originResponse.headers,
      file,
      browserTtl,
      request.cf && request.cf.colo
    );
    return new Response(request.method === "HEAD" ? null : originResponse.body, {
      status: originResponse.status,
      statusText: originResponse.statusText,
      headers
    });
  }
};
export {
  site_cdn_worker_default as default
};
//# sourceMappingURL=site-cdn-worker.js.map
