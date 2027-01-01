// Kho tài nguyên trên máy người chơi. Chỉ ĐỌC kho mà src/ui/asset-pack.js đã tải và đối chiếu mã băm;
// mọi thứ khác (trang HTML, API, tệp chưa có trong kho) đi thẳng ra mạng như trước.
const CACHE = 'hv-assets-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Safari xin nhạc theo từng đoạn (Range): trả nguyên tệp sẽ làm <audio> im tiếng, nên để ra mạng.
  // Chính trình tải (X-HV-Pack) luôn cần bản mới từ mạng, không được trả lại bản trong kho.
  if (url.origin !== self.location.origin || url.search || !url.pathname.includes('/assets/') ||
    request.headers.has('range') || request.headers.has('x-hv-pack')) return;
  event.respondWith((async () => {
    try {
      const hit = await (await caches.open(CACHE)).match(url.pathname);
      if (hit) return hit;
    } catch (_) {}
    return fetch(request);
  })());
});
