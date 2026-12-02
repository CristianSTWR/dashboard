async function actualizarInsigniaApp(cantidad) {
    const appNavigator = self.navigator;
    if (!appNavigator) return;

    try {
        if (cantidad > 0 && typeof appNavigator.setAppBadge === "function") {
            await appNavigator.setAppBadge(cantidad);
        } else if (cantidad === 0) {
            if (typeof appNavigator.clearAppBadge === "function") {
                await appNavigator.clearAppBadge();
            } else if (typeof appNavigator.setAppBadge === "function") {
                await appNavigator.setAppBadge(0);
            }
        }
    } catch (error) {
        console.warn("No se pudo actualizar la insignia de FactuPlus:", error);
    }
}

async function informarClientesInsignia(cantidad) {
    try {
        const clientes = await self.clients.matchAll({
            type: "window",
            includeUncontrolled: true
        });

        for (const cliente of clientes) {
            cliente.postMessage({
                type: "factuplus:push-badge-updated",
                pendientes: cantidad
            });
        }
    } catch (error) {
        console.warn("No se pudo sincronizar el contador en la ventana:", error);
    }
}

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
        data: {
            url: payload.url || "/inventario",
            notificationId: payload.notificationId
        },
        tag: payload.tag,
        renotify: false
    };

    const tareas = [self.registration.showNotification(title, options)];
    const pendientes = Number(payload.pendingCount);

    if (Number.isSafeInteger(pendientes) && pendientes >= 0) {
        tareas.push(
            actualizarInsigniaApp(pendientes).then(() =>
                informarClientesInsignia(pendientes)
            )
        );
    }

    event.waitUntil(Promise.all(tareas));
});

self.addEventListener("notificationclick", (event) => {
    event.notification.close();

    const destination = new URL(
        event.notification.data?.url || "/inventario",
        self.location.origin
    );

    if (destination.origin !== self.location.origin) {
        destination.href = new URL("/inventario", self.location.origin).href;
    }

    const notificationId = event.notification.data?.notificationId;

    if (notificationId) {
        destination.searchParams.set("notificacion_id", notificationId);
    }

    event.waitUntil((async () => {
        try {
            const clients = await self.clients.matchAll({
                type: "window",
                includeUncontrolled: true
            });

            for (const client of clients) {
                try {
                    if (new URL(client.url).origin !== self.location.origin) {
                        continue;
                    }

                    await client.navigate(destination.href);
                    await client.focus();
                    return;
                } catch (error) {
                    console.warn("Error reutilizando ventana:", error);
                }
            }

            await self.clients.openWindow(destination.href);

        } catch (error) {
            console.error("Error abriendo notificación:", error);

            try {
                await self.clients.openWindow(
                    new URL("/inventario", self.location.origin).href
                );
            } catch (fallbackError) {
                console.error("Error abriendo FactuPlus:", fallbackError);
            }
        }
    })());
});
