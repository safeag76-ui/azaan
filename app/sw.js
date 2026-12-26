const C = 'prayer-v2.40', F = ["./", "adhkar.js", "apple-touch-icon.png", "cities.js", "fonts.css", "fonts/OFL-AmiriQuran.txt", "fonts/OFL-ElMessiri.txt", "fonts/OFL-IBMPlexSansArabic.txt", "fonts/amiri-quran-arabic-400-normal.woff2", "fonts/el-messiri-arabic-700-normal.woff2", "fonts/el-messiri-latin-700-normal.woff2", "fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2", "fonts/ibm-plex-sans-arabic-arabic-600-normal.woff2", "fonts/ibm-plex-sans-arabic-latin-400-normal.woff2", "fonts/ibm-plex-sans-arabic-latin-600-normal.woff2", "icon-192.png", "icon-512.png", "icon-maskable.png", "img/an-book.webp", "img/an-bot.webp", "img/an-dial.webp", "img/an-frame.webp", "img/an-h-bot.webp", "img/an-h-mid.webp", "img/an-h-top.webp", "img/an-icons.webp", "img/an-juz.webp", "img/an-mid.webp", "img/an-needle.webp", "img/an-ring.webp", "img/an-scene.webp", "img/an-sura.webp", "img/an-top.webp", "img/arch.webp", "img/asr.webp", "img/c-dial.webp", "img/c-needle.webp", "img/c-ring.webp", "img/day.webp", "img/fajr.webp", "img/h-bot.webp", "img/h-dark-bot.webp", "img/h-dark-mid.webp", "img/h-dark-top.webp", "img/h-mid.webp", "img/h-top.webp", "img/icons.webp", "img/isha.webp", "img/maghrib.webp", "img/p-bot.webp", "img/p-dark-bot.webp", "img/p-dark-mid.webp", "img/p-dark-top.webp", "img/p-mid.webp", "img/p-top.webp", "img/q-frame.webp", "img/q-hizb.webp", "img/q-juz.webp", "img/q-sura.webp", "img/q-thumn.webp", "libya.js", "mag.js", "manifest.webmanifest", "quran/salah.mp3", "times.js", "voices.js", "hadith/day.js", "quran/index.js", "quran/timed.js", "quran/parts.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
// ما فُتح سابقًا من سور وأحاديث ينتقل إلى الإصدار الجديد، ثم تُحذف النسخ القديمة
self.addEventListener('activate', e => e.waitUntil((async () => {
  const c = await caches.open(C);
  for (const k of await caches.keys()) if (k.startsWith('prayer-') && k !== C) {
    const o = await caches.open(k);
    for (const r of await o.keys()) if (!await c.match(r)) await c.put(r, await o.match(r));
    await caches.delete(k);
  }
  await clients.claim();
})()));
// الشبكة أولًا ثم النسخة المحفوظة عند انقطاع الإنترنت. الصوت يُترك للمتصفح لأن الآيفون يطلبه مجزّأً
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope) || e.request.headers.has('range') || e.request.url.endsWith('.mp3')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.status === 200) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window' }).then(w => w[0] ? w[0].focus() : clients.openWindow('./'))); });
