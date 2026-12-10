// Service worker: deixa o app abrir offline.
// Aumente a versão ao publicar mudanças.
const VERSION = "v12";
const CACHE = "vergara-" + VERSION;
const SHELL = ["./", "index.html", "style.css", "app.js", "content.js", "method.js", "firebase-config.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "icons/icon-maskable-512.png", "icons/logo.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// Estratégia: tenta a rede e atualiza o cache; sem rede, usa o cache.
// Só trata arquivos do próprio app e o SDK do Firebase (gstatic). Chamadas de
// dados do Firestore/Auth não passam por aqui.
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const ok = url.origin === self.location.origin || url.hostname === "www.gstatic.com";
  if (!ok) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((m) => m || caches.match("index.html")))
  );
});
