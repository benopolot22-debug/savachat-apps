self.addEventListener("push", function(event) {
let data = {};

try {
data = event.data.json();
} catch (e) {
data = {
title: "SAVAchat",
body: event.data ? event.data.text() : "New notification"
};
}

const options = {
body: data.body || "You have a new message",
icon: "/icon.png",
badge: "/icon.png",
tag: data.tag || "savachat",
data: {
url: data.url || "/"
},
vibrate: [200, 100, 200]
};

event.waitUntil(
self.registration.showNotification(
data.title || "SAVAchat",
options
)
);
});

self.addEventListener("notificationclick", function(event) {
event.notification.close();

event.waitUntil(
clients.openWindow(
event.notification.data.url || "/"
)
);
});