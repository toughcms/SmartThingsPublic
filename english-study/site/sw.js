// 홈 화면 앱용 서비스 워커
// 항상 인터넷에서 최신 파일을 먼저 받고, 인터넷이 끊겼을 때만 마지막으로 본 화면을 보여줍니다.
const CACHE = 'study-app-v21';

self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    // 오디오는 바뀌지 않으므로 그대로, 나머지(화면·코드)는 매번 서버에 새 버전이 있는지 확인합니다.
    fetch(req, { cache: /\/audio\//.test(req.url) ? 'default' : 'no-cache' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
