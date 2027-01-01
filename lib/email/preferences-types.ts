export const EMAIL_NOTIFICATION_CATEGORIES = ['dailyNews', 'priceAlerts', 'volumeAlerts'] as const;

export type EmailNotificationCategory = (typeof EMAIL_NOTIFICATION_CATEGORIES)[number];

export type EmailNotificationPreferences = Record<EmailNotificationCategory, boolean>;

export const DEFAULT_EMAIL_NOTIFICATION_PREFERENCES: EmailNotificationPreferences = {
    dailyNews: true,
    priceAlerts: true,
    volumeAlerts: true,
};

export const EMAIL_NOTIFICATION_LABELS: Record<EmailNotificationCategory, string> = {
    dailyNews: 'Daily market news',
    priceAlerts: 'Price alert emails',
    volumeAlerts: 'Volume alert emails',
};

export const normalizeEmailNotificationPreferences = (value: unknown): EmailNotificationPreferences => {
    const stored = value && typeof value === 'object' ? value as Record<string, unknown> : {};
    return {
        dailyNews: typeof stored.dailyNews === 'boolean' ? stored.dailyNews : true,
        priceAlerts: typeof stored.priceAlerts === 'boolean' ? stored.priceAlerts : true,
        volumeAlerts: typeof stored.volumeAlerts === 'boolean' ? stored.volumeAlerts : true,
    };
};

export const isEmailNotificationPreferences = (value: unknown): value is EmailNotificationPreferences => {
    if (!value || typeof value !== 'object') return false;
    const preferences = value as Record<string, unknown>;
    return EMAIL_NOTIFICATION_CATEGORIES.every((category) => typeof preferences[category] === 'boolean');
};