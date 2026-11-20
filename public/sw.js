/*
 * Dojo service worker: makes the whole app work offline after the first visit (FR-09).
 *
 * Dojo stores nothing on a server, so this only caches the app itself: page HTML,
 * the hashed /assets/ files, icons, and the Google Fonts it uses.
 *
 * - Pages: network first, so an online visit always gets the latest version; the
 *   cached copy is used offline (or when the network takes longer than 4 s).
 * - /assets/ files: cache first. Their names change with every build, so a cached
 *   file is never stale.
 * - "Warm-up": the page tells us its routes. We fetch each route's HTML, then follow
 *   every /assets/ file it links and every chunk those files import, and cache them
 *   all. So after one online visit every screen opens in airplane mode, even ones the
 *   student hasn't opened yet. A warm-up runs again whenever a page arrives that uses
 *   files we haven't cached, which is what a new deploy looks like.
 *
 * Bump VERSION only to force-drop every cache (e.g. after changing this file's logic).
 */
const VERSION = "v1";
const PAGES = `dojo-pages-${VERSION}`;
const ASSETS = `dojo-assets-${VERSION}`;
const FONTS = `dojo-fonts-${VERSION}`;
const META = `dojo-meta-${VERSION}`;
const KEEP = [PAGES, ASSETS, FONTS, META];
const STATIC = [
  "/manifest.webmanifest",
  "/favicon.ico",
  "/icons/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
  "/icons/apple-touch-icon.png",
];
const NETWORK_TIMEOUT_MS = 4000;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(ASSETS)
      .then((c) => c.addAll(STATIC))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith("dojo-") && !KEEP.includes(name)) await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});

/* ---------- discovering the app's files ---------- */

const decode = (s) => s.replace(/&amp;/g, "&");

/** Same-origin /assets/ URLs and the Google Fonts stylesheet linked from a page. */
function linksInHtml(html) {
  const assets = new Set();
  for (const m of html.matchAll(
    /["'(]((?:\/)?assets\/[\w.-]+\.(?:js|css|woff2?|png|svg|jpg|webp))["')]/g,
  )) {
    assets.add(new URL(m[1].startsWith("/") ? m[1] : `/${m[1]}`, self.location.origin).href);
  }
  const fonts = new Set();
  for (const m of html.matchAll(/href="(https:\/\/fonts\.googleapis\.com\/[^"]+)"/g))
    fonts.add(decode(m[1]));
  return { assets, fonts };
}

/** Files a JS or CSS file imports: "./chunk-abc.js", "assets/chunk-abc.js", url(...). */
function linksInAsset(text, base) {
  const out = new Set();
  for (const m of text.matchAll(
    /["'`(]((?:\.\.?\/|\/?assets\/)[\w./-]+\.(?:js|css|woff2?|png|svg|jpg|webp))["'`)]/g,
  )) {
    const p = m[1];
    const url = p.startsWith(".")
      ? new URL(p, base)
      : new URL(p.startsWith("/") ? p : `/${p}`, self.location.origin);
    if (url.origin === self.location.origin && url.pathname.startsWith("/assets/"))
      out.add(url.href);
  }
  return out;
}

async function getState() {
  const res = await (await caches.open(META)).match("/__dojo/state");
  return res ? res.json() : { routes: ["/"], assets: [] };
}

async function setState(state) {
  await (await caches.open(META)).put("/__dojo/state", new Response(JSON.stringify(state)));
}

let warming = null;

/** Cache every route's HTML and every file the app needs. Never throws. */
function warm(routes) {
  if (warming) return warming;
  warming = (async () => {
    try {
      const pages = await caches.open(PAGES);
      const assets = await caches.open(ASSETS);
      const fonts = await caches.open(FONTS);
      const seen = new Set();
      const queue = [];
      const fontCss = new Set();

      for (const route of routes) {
        const res = await fetch(route, { cache: "no-store" });
        if (!res.ok) continue;
        const html = await res.clone().text();
        await pages.put(route, res);
        const found = linksInHtml(html);
        found.assets.forEach((u) => queue.push(u));
        found.fonts.forEach((u) => fontCss.add(u));
      }

      while (queue.length) {
        const url = queue.shift();
        if (seen.has(url)) continue;
        seen.add(url);
        let res = await assets.match(url);
        if (!res) {
          res = await fetch(url);
          if (!res.ok) continue;
          await assets.put(url, res.clone());
        }
        if (/\.(js|css)$/.test(url))
          linksInAsset(await res.text(), url).forEach((u) => queue.push(u));
      }

      for (const css of fontCss) {
        const res = await fetch(css, { mode: "cors" });
        if (!res.ok) continue;
        const text = await res.clone().text();
        await fonts.put(css, res);
        for (const m of text.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)) {
          if (!(await fonts.match(m[1]))) {
            const f = await fetch(m[1], { mode: "cors" });
            if (f.ok) await fonts.put(m[1], f);
          }
        }
      }

      // Drop files from earlier builds that no page uses any more.
      for (const req of await assets.keys()) {
        const path = new URL(req.url).pathname;
        if (path.startsWith("/assets/") && !seen.has(req.url)) await assets.delete(req);
      }
      await setState({ routes, assets: [...seen] });
    } catch {
      // Offline or a partial deploy: try again on the next visit.
    } finally {
      warming = null;
    }
  })();
  return warming;
}

self.addEventListener("message", (event) => {
  if (event.data?.type !== "warm" || !Array.isArray(event.data.routes)) return;
  const routes = event.data.routes.filter((r) => typeof r === "string" && r.startsWith("/"));
  event.waitUntil(
    (async () => {
      const state = await getState();
      const sameRoutes = JSON.stringify(state.routes) === JSON.stringify(routes);
      if (!sameRoutes || state.assets.length === 0) await warm(routes);
    })(),
  );
});

/* ---------- serving ---------- */

function timeout(ms) {
  return new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms));
}

async function handlePage(event) {
  const url = new URL(event.request.url);
  const key = url.pathname;
  const pages = await caches.open(PAGES);
  const network = fetch(event.request);
  network.catch(() => {}); // handled below; avoids an unhandled rejection after a cached reply
  try {
    let res;
    try {
      res = await Promise.race([network, timeout(NETWORK_TIMEOUT_MS)]);
    } catch (e) {
      // Slow network: use the cached page if there is one, otherwise keep waiting.
      const cached = e.message === "timeout" && (await pages.match(key));
      if (cached) return cached;
      res = await network;
    }
    if (res.ok && (res.headers.get("content-type") || "").includes("text/html")) {
      const copy = res.clone();
      event.waitUntil(
        (async () => {
          const html = await copy.clone().text();
          await pages.put(key, copy);
          // A page that uses files we haven't cached means a new deploy: warm up again.
          const state = await getState();
          const known = new Set(state.assets);
          const { assets } = linksInHtml(html);
          if ([...assets].some((a) => !known.has(a))) await warm(state.routes);
        })().catch(() => {}),
      );
    }
    return res;
  } catch {
    const cached = (await pages.match(key)) || (await pages.match("/"));
    if (cached) return cached;
    return new Response(
      '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Dojo</title>' +
        '<body style="font-family:system-ui,sans-serif;padding:24px;color:#2e2e2e">' +
        "<h1>You're offline</h1><p>Open Dojo once with internet and it will work offline after that.</p>",
      { headers: { "content-type": "text/html; charset=utf-8" }, status: 503 },
    );
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok || res.type === "opaque") await cache.put(request, res.clone());
  return res;
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request, { ignoreVary: true });
  const update = fetch(request)
    .then(async (res) => {
      if (res.ok) await cache.put(request, res.clone());
      return res;
    })
    .catch(() => hit);
  return hit || update;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    if (request.mode === "navigate") return event.respondWith(handlePage(event));
    if (url.pathname.startsWith("/assets/")) return event.respondWith(cacheFirst(request, ASSETS));
    if (STATIC.includes(url.pathname))
      return event.respondWith(staleWhileRevalidate(request, ASSETS));
    return; // anything else: straight to the network
  }

  if (url.hostname === "fonts.gstatic.com") return event.respondWith(cacheFirst(request, FONTS));
  if (url.hostname === "fonts.googleapis.com")
    return event.respondWith(staleWhileRevalidate(request, FONTS));
});
