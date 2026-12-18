// Service worker minimal : il rend le site installable comme une application (Chrome l'exige), comme sur le CV.
// Il ne met rien en cache : chaque page est chargée depuis le réseau, comme sans lui.
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", function (e) { e.respondWith(fetch(e.request)); });
