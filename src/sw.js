// Kho tài nguyên trên máy người chơi. Chỉ ĐỌC kho mà src/ui/asset-pack.js đã tải và đối chiếu mã băm;
// mọi thứ khác (trang Sảnh, API, script, tệp chưa có trong kho) đi thẳng ra mạng như trước.
const CACHE = 'hv-assets-v1', PATIENCE_MS = 1500, REST_MS = 60000;
let restUntil = 0;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

// Trình duyệt có lúc kẹt kho (đóng trang giữa lúc đang ghi): lệnh đọc không bao giờ trả lời.
// Chờ tối đa 1,5 giây rồi ra mạng, và nghỉ dùng kho một phút để không tấm hình nào phải chờ nữa.
function lookUp(key) {
  if (Date.now() < restUntil) return Promise.resolve(null);
  return new Promise(resolve => {
    const timer = setTimeout(() => { restUntil = Date.now() + REST_MS; resolve(null); }, PATIENCE_MS);
    const answer = hit => { clearTimeout(timer); resolve(hit || null); };
    caches.open(CACHE).then(cache => cache.match(key)).then(answer, () => answer(null));
  });
}
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Safari xin nhạc theo từng đoạn (Range): trả nguyên tệp sẽ làm <audio> im tiếng, nên để ra mạng.
  // Chính trình tải (X-HV-Pack) luôn cần bản mới từ mạng, không được trả lại bản trong kho.
  if (url.origin !== self.location.origin || request.headers.has('range') || request.headers.has('x-hv-pack')) return;
  // Trang trận chỉ lấy từ kho khi Sảnh xác nhận (pack=1) bản trong kho đúng là bản đi cùng Sảnh đang mở.
  const battlePage = url.pathname.endsWith('/battle.html') && url.searchParams.get('pack') === '1';
  const art = !url.search && url.pathname.includes('/assets/') && /\.(?:webp|png|jpe?g|svg|wav|mp3|m4a|woff2)$/.test(url.pathname);
  if (!battlePage && !art) return;
  event.respondWith(lookUp(url.pathname).then(hit => hit || fetch(request)));
});
