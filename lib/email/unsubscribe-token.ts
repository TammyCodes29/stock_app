import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';
import type { EmailNotificationCategory } from '@/lib/email/preferences-types';

export type EmailUnsubscribeClaims = {
    userId: string;
    category: EmailNotificationCategory;
};

const isEmailNotificationCategory = (value: unknown): value is EmailNotificationCategory =>
    value === 'dailyNews' || value === 'priceAlerts' || value === 'volumeAlerts';

const getEncryptionKey = (secret: string) =>
    createHmac('sha256', secret).update('signalist-email-unsubscribe-v1').digest();

const TOKEN_AAD = Buffer.from('signalist-email-unsubscribe-v1');

export const createEmailUnsubscribeToken = (
    userId: string,
    category: EmailNotificationCategory,
    secret: string
) => {
    if (!userId.trim() || userId.length > 128 || !secret || !isEmailNotificationCategory(category)) {
        throw new Error('A valid user and encryption secret are required to create an unsubscribe token.');
    }

    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', getEncryptionKey(secret), iv);
    cipher.setAAD(TOKEN_AAD);
    const payload = Buffer.from(JSON.stringify({ version: 1, userId, category }));
    const ciphertext = Buffer.concat([cipher.update(payload), cipher.final()]);
    return `${iv.toString('base64url')}.${ciphertext.toString('base64url')}.${cipher.getAuthTag().toString('base64url')}`;
};

export const verifyEmailUnsubscribeToken = (token: string, secret: string): EmailUnsubscribeClaims | null => {
    if (!secret || token.length > 1024) return null;

    const [encodedIv, encodedPayload, encodedTag, extra] = token.split('.');
    if (!encodedIv || !encodedPayload || !encodedTag || extra !== undefined ||
        !/^[A-Za-z0-9_-]+$/.test(encodedIv) || !/^[A-Za-z0-9_-]+$/.test(encodedPayload) || !/^[A-Za-z0-9_-]+$/.test(encodedTag)) {
        return null;
    }

    try {
        const iv = Buffer.from(encodedIv, 'base64url');
        const ciphertext = Buffer.from(encodedPayload, 'base64url');
        const tag = Buffer.from(encodedTag, 'base64url');
        if (iv.length !== 12 || tag.length !== 16 || ciphertext.length > 512) return null;

        const decipher = createDecipheriv('aes-256-gcm', getEncryptionKey(secret), iv);
        decipher.setAAD(TOKEN_AAD);
        decipher.setAuthTag(tag);
        const payload = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
        const claims: unknown = JSON.parse(payload.toString('utf8'));
        if (!claims || typeof claims !== 'object') return null;
        const value = claims as Record<string, unknown>;
        if (value.version !== 1 || typeof value.userId !== 'string' || !value.userId.trim() || value.userId.length > 128 || !isEmailNotificationCategory(value.category)) {
            return null;
        }
        return { userId: value.userId, category: value.category };
    } catch {
        return null;
    }
};