const CACHE_VERSION = "lueyu-site-v13";
const PAGE_CACHE = `${CACHE_VERSION}-pages`;
const ASSET_CACHE = `${CACHE_VERSION}-assets`;
const DOCUMENT_NETWORK_TIMEOUT_MS = 2200;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => !key.startsWith(CACHE_VERSION)).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate" || request.destination === "document") {
    event.respondWith(networkFirstDocument(request, PAGE_CACHE));
    return;
  }
  if (
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/fonts/") ||
    url.pathname.startsWith("/images/")
  ) {
    event.respondWith(cacheFirst(request, ASSET_CACHE));
  }
});

// 文档（index.html）走带短超时的 network-first：
// 正常快速网络（<900ms）直接返回最新 HTML；若跨境源站抖动且本地已有缓存，
// 超时即先用缓存秒开，同时后台继续把最新 HTML 写入缓存供下次访问使用。
async function networkFirstDocument(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const networkPromise = fetch(request).then((response) => {
    if (response.ok) cache.put(request, response.clone());
    return response;
  });

  if (!cached) {
    try {
      return await networkPromise;
    } catch {
      const fallback = await cache.match("/");
      if (fallback) return fallback;
      return new Response("offline", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
  }

  // Prevent unhandled rejection if network fails after we already served cache.
  networkPromise.catch(() => {});

  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(cached);
      }
    }, DOCUMENT_NETWORK_TIMEOUT_MS);

    networkPromise
      .then((response) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(response);
        }
      })
      .catch(() => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(cached);
        }
      });
  });
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  const contentType = response.headers.get("content-type") || "";
  if (response.ok && !contentType.includes("text/html")) {
    cache.put(request, response.clone());
  }
  return response;
}
