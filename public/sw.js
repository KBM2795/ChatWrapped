const CACHE_NAME = "chatwrapped-static-v2";
const SHELL_URLS = ["/", "/privacy", "/about", "/icon.jpg", "/manifest.webmanifest"];

// Transient in-memory holder for Android PWA Web Share Target files (never persisted)
let pendingSharedFile = null;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "CLAIM_SHARED_FILE") {
    const port = event.ports && event.ports[0];
    const file = pendingSharedFile;
    pendingSharedFile = null;
    if (port) {
      port.postMessage({ file });
    }
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Handle local Android PWA Share Target POST without ever touching a server
  if (req.method === "POST" && url.pathname === "/" && url.searchParams.get("shared") === "1") {
    event.respondWith(
      (async () => {
        try {
          const formData = await req.formData();
          const shared = formData.get("chat");
          if (shared && typeof shared.arrayBuffer === "function") {
            pendingSharedFile = shared;
          }
        } catch {
          pendingSharedFile = null;
        }
        return Response.redirect("/?share-ready=1", 303);
      })()
    );
    return;
  }

  if (req.method !== "GET") return;

  // Cache static app assets only — never cache user uploads or blob URLs
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (
          res &&
          res.status === 200 &&
          (url.pathname.startsWith("/_next/static/") ||
            url.pathname.endsWith(".mp3") ||
            SHELL_URLS.includes(url.pathname))
        ) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      });
    })
  );
});
