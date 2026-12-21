/* 极简 Service Worker：网络优先，失败时回退缓存，保证 PWA 可安装且弱网可用 */
const CACHE = 'iot-shell-v1';
const SHELL = [
  './', './index.html', './login.html', './manifest.json',
  './css/common.css', './css/font-awesome.min.css',
  './js/config.js', './js/onenet.js', './js/alarm-bridge.js',
  './js/chart.umd.min.js', './icon-192.png', './icon-512.png'
];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL).catch(function () {}); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { return k === CACHE ? null : caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  // 跨域请求（OneNet API、视频流等）不缓存，直接走网络
  if (url.origin !== self.location.origin) return;

  e.respondWith(
    fetch(req).then(function (resp) {
      if (resp && resp.ok) {
        var copy = resp.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return resp;
    }).catch(function () {
      return caches.match(req).then(function (cached) {
        return cached || caches.match('./index.html');
      });
    })
  );
});
