export type PushSubscriptionInput = {
    endpoint: string;
    expirationTime: number | null;
    keys: {
        p256dh: string;
        auth: string;
    };
};

const isAllowedPushHost = (hostname: string) =>
    hostname === 'fcm.googleapis.com'
    || hostname === 'updates.push.services.mozilla.com'
    || hostname.endsWith('.push.services.mozilla.com')
    || hostname === 'web.push.apple.com'
    || hostname.endsWith('.push.apple.com')
    || hostname === 'notify.windows.com'
    || hostname.endsWith('.notify.windows.com');

export const parsePushSubscription = (value: unknown): PushSubscriptionInput | null => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const record = value as Record<string, unknown>;
    const keys = record.keys;

    if (typeof record.endpoint !== 'string' || record.endpoint.length > 2048) return null;
    if (!keys || typeof keys !== 'object' || Array.isArray(keys)) return null;

    let endpoint: URL;
    try {
        endpoint = new URL(record.endpoint);
    } catch {
        return null;
    }

    if (
        endpoint.protocol !== 'https:'
        || endpoint.username
        || endpoint.password
        || (endpoint.port && endpoint.port !== '443')
        || !isAllowedPushHost(endpoint.hostname.toLowerCase())
    ) return null;

    const subscriptionKeys = keys as Record<string, unknown>;
    if (
        typeof subscriptionKeys.p256dh !== 'string'
        || !/^[A-Za-z0-9_-]{32,256}$/.test(subscriptionKeys.p256dh)
        || typeof subscriptionKeys.auth !== 'string'
        || !/^[A-Za-z0-9_-]{16,128}$/.test(subscriptionKeys.auth)
    ) return null;

    const expirationTime = record.expirationTime;
    if (expirationTime !== undefined && expirationTime !== null && (typeof expirationTime !== 'number' || !Number.isFinite(expirationTime))) {
        return null;
    }

    return {
        endpoint: endpoint.toString(),
        expirationTime: typeof expirationTime === 'number' ? expirationTime : null,
        keys: { p256dh: subscriptionKeys.p256dh, auth: subscriptionKeys.auth },
    };
};