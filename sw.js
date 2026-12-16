/* Service worker: uygulama gibi yükleme + anlık bildirim */
const SURUM = "v1";
const ONBELLEK = "arsiv-" + SURUM;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== ONBELLEK) await caches.delete(k);
    await self.clients.claim();
  })());
});

// Önce ağ, olmazsa önbellek (yalnızca bu sitenin kendi dosyaları; Supabase isteklerine dokunulmaz)
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== self.location.origin) return;
  e.respondWith((async () => {
    try {
      const yanit = await fetch(r);
      if (yanit.ok) { const c = await caches.open(ONBELLEK); c.put(r, yanit.clone()); }
      return yanit;
    } catch {
      return (await caches.match(r)) || (r.mode === "navigate" ? await caches.match("./") : Response.error());
    }
  })());
});

self.addEventListener("push", (e) => {
  let v = {};
  try { v = e.data ? e.data.json() : {}; } catch { v = { body: e.data ? e.data.text() : "" }; }
  const baslik = v.title || "Yeni uyarı / rapor";
  e.waitUntil(self.registration.showNotification(baslik, {
    body: v.body || "",
    icon: "ikon-192.png",
    badge: "ikon-192.png",
    tag: v.tag || undefined,        // aynı kayıt iki kez bildirilmesin
    data: { url: v.url || "./" },
    lang: "tr",
    requireInteraction: !!v.onemli,  // önemli uyarılar kullanıcı kapatana kadar kalır
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const hedef = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil((async () => {
    const acik = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of acik) {
      if (c.url.startsWith(self.registration.scope)) { await c.focus(); if ("navigate" in c) await c.navigate(hedef); return; }
    }
    await self.clients.openWindow(hedef);
  })());
});
