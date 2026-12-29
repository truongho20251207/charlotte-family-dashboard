/* Service worker cho Family Dashboard (chạy được trên Safari iOS 12)
   Luôn lấy bản mới từ mạng trước, chỉ dùng bản lưu khi mất mạng. */
var CACHE_NAME = "family-dashboard-v3"; /* đổi số này khi muốn xóa cache cũ */
var FILES = ["/", "/index.html", "/manifest.json"];

self.addEventListener("install", function (event) {
    event.waitUntil(
        caches.open(CACHE_NAME).then(function (cache) {
            /* lưu từng file, thiếu một file cũng không làm hỏng cài đặt */
            return Promise.all(FILES.map(function (url) {
                return cache.add(url).catch(function () {});
            }));
        }).then(function () {
            return self.skipWaiting();
        })
    );
});

self.addEventListener("activate", function (event) {
    event.waitUntil(
        caches.keys().then(function (names) {
            return Promise.all(names.map(function (name) {
                if (name !== CACHE_NAME) {
                    return caches.delete(name);
                }
            }));
        }).then(function () {
            return self.clients.claim();
        })
    );
});

self.addEventListener("fetch", function (event) {
    var request = event.request;

    /* Bỏ qua dữ liệu thời tiết và mọi địa chỉ bên ngoài */
    if (request.method !== "GET" ||
        request.url.indexOf(self.location.origin + "/") !== 0) {
        return;
    }

    event.respondWith(
        fetch(request.url, { cache: "no-store", credentials: "same-origin" }).then(function (response) {
            if (response.ok && !response.redirected) {
                var copy = response.clone();
                event.waitUntil(
                    caches.open(CACHE_NAME).then(function (cache) {
                        return cache.put(request, copy);
                    }).catch(function () {})
                );
            }
            return response;
        }).catch(function () {
            return caches.match(request).then(function (cached) {
                return cached || Response.error();
            });
        })
    );
});
