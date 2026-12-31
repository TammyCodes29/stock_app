self.addEventListener('push', (event) => {
    let payload = {};
    try {
        payload = event.data ? event.data.json() : {};
    } catch {
        payload = {};
    }

    const title = typeof payload.title === 'string' ? payload.title.slice(0, 100) : 'Signalist stock alert';
    const body = typeof payload.body === 'string' ? payload.body.slice(0, 240) : 'One of your stock alerts was reached.';
    let targetUrl = self.location.origin;

    if (typeof payload.url === 'string') {
        try {
            const candidate = new URL(payload.url, self.location.origin);
            if (candidate.origin === self.location.origin) targetUrl = candidate.href;
        } catch {
            // Keep the notification click on this app when the payload URL is invalid.
        }
    }

    event.waitUntil(self.registration.showNotification(title, {
        body,
        icon: '/app-icon.svg',
        badge: '/app-icon.svg',
        tag: typeof payload.tag === 'string' ? payload.tag.slice(0, 64) : 'signalist-alert',
        data: { url: targetUrl },
    }));
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const requestedUrl = event.notification.data?.url;
    let targetUrl = self.location.origin;

    if (typeof requestedUrl === 'string') {
        try {
            const candidate = new URL(requestedUrl, self.location.origin);
            if (candidate.origin === self.location.origin) targetUrl = candidate.href;
        } catch {
            // Keep the notification click on this app when stored data is invalid.
        }
    }

    event.waitUntil((async () => {
        const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        const existing = windows.find((client) => new URL(client.url).origin === self.location.origin);
        if (existing) {
            await existing.focus();
            if ('navigate' in existing) await existing.navigate(targetUrl);
            return;
        }
        await self.clients.openWindow(targetUrl);
    })());
});