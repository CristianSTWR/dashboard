self.addEventListener("push", (event) => {
    let payload = {};

    if (event.data) {
        try {
            payload = event.data.json();
        } catch {
            payload = { body: event.data.text() };
        }
    }

    const title = payload.title || "FactuPlus";
    const options = {
        body: payload.body || "Hay una actualización en el inventario.",
        icon: "/icons/icon-192.png",
        badge: "/icons/icon-192.png",
        data: { url: payload.url || "/inventario" },
        tag: payload.tag,
        renotify: false
    };

    event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
    event.notification.close();

    const destination = new URL(
        event.notification.data?.url || "/inventario",
        self.location.origin
    );
    if (destination.origin !== self.location.origin) {
        destination.pathname = "/inventario";
        destination.search = "";
    }

    event.waitUntil(
        self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(
            async (clients) => {
                for (const client of clients) {
                    if (client.url.startsWith(self.location.origin)) {
                        await client.navigate(destination.href);
                        return client.focus();
                    }
                }

                return self.clients.openWindow(destination.href);
            }
        )
    );
});
