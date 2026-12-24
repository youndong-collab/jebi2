// 온라인이면 항상 최신 화면을 받고, 오프라인이면 저장해 둔 파일로 실행한다.
// CACHE와 FILES는 배포할 때 자동으로 채운다. 1편과 주소가 같으므로 저장 이름은 반드시 jebi2- 로 시작한다
const CACHE = 'jebi2-fc430bea35';
const FILES = ['./', 'js/gl.js?v=5ff586f336', 'js/models.js?v=d692fb4e50', 'js/ships.js?v=3944454e96', 'js/audio.js?v=9f01cb6b48', 'js/weapons.js?v=098b4029de', 'js/stage.js?v=f8feb4dbd7', 'js/land.js?v=81772ce7fb', 'js/stagetwo.js?v=a261d067b7', 'js/city.js?v=a608cb9767', 'js/stagethree.js?v=4ec6637482', 'js/gorge.js?v=edc009d9c0', 'js/stagefour.js?v=cc5053eef0', 'js/starsea.js?v=a2045cbaca', 'js/stagefive.js?v=dcdceb6b03', 'js/ending.js?v=cf39661aab', 'js/dev.js?v=a8079f132c', 'js/game.js?v=74b0f951db', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const fresh = r => fetch(r, { cache: 'no-cache' });
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => fresh(f).then(r => { if (!r.ok) throw Error(f); return c.put(f, r); })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('jebi2-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), page = e.request.mode === 'navigate';
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const key = page ? './' : e.request, saved = () => caches.open(CACHE).then(c => c.match(key));
  const load = () => fresh(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy))); }
    return r;
  });
  // 내용 표시(?v=)가 붙은 파일은 바뀌지 않으므로 저장해 둔 것을 먼저 쓴다
  if (u.searchParams.has('v')) e.respondWith(saved().then(m => m || load()));
  else e.respondWith(load().catch(() => saved().then(m => m || Response.error())));
});
