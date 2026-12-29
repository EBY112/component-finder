// Komponent Tanıyıcı - çevrimdışı çalışma katmanı
const V = 'komponent-v6';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable.png', './apple-touch-icon.png', './direnc.html', './direnc-goz.js', './kamera.js', './direnc-worker.js'];
const BIG = [
  './ocr/tesseract.min.js', './ocr/worker.min.js', './ocr/eng.bin',
  './ocr/tesseract-core-simd-lstm.wasm.js', './ocr/tesseract-core-lstm.wasm.js',
  './ort/ort.wasm.min.js', './ort/ort-wasm.js', './ort/ort-wasm.bin', './models/direnc-1.bin', './models/direnc-2.bin', './models/direnc-3.bin', './models/bant.bin',
  './models/model.bin', './models/classes.json'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(x => new Request(x, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Sayfa isteyince büyük dosyaları (yazı okuma + model motoru, ~22 MB) arka planda indir
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'precache') {
    e.waitUntil(caches.open(V).then(async c => {
      for (const u of BIG) {
        try { if (!(await c.match(u))) await c.add(u); } catch (err) {}
      }
      const cl = await self.clients.matchAll();
      cl.forEach(x => x.postMessage({ type: 'precached' }));
    }));
  }
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const same = u.origin === location.origin;

  // Sayfanın kendisi: önce ağ (güncel sürüm), yoksa önbellek
  if (same && (r.mode === 'navigate' || u.pathname.endsWith('/index.html'))) {
    const key = u.pathname.endsWith('/direnc.html') ? './direnc.html' : './index.html';
    e.respondWith(
      fetch(r).then(res => {
        if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(key, cp)); }
        return res;
      }).catch(() => caches.match(key).then(m => m || caches.match('./index.html')))
    );
    return;
  }

  // Diğer dosyalar ve yazı tipleri: önce önbellek, yoksa ağdan alıp sakla
  if (same || /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(
      caches.match(r).then(m => m || fetch(r).then(res => {
        if (res && (res.ok || res.type === 'opaque')) {
          const cp = res.clone();
          caches.open(V).then(c => c.put(r, cp));
        }
        return res;
      }))
    );
  }
});
