import { connectToDatabase } from '@/database/mongoose';
import { normalizeAppUrl } from '@/lib/nodemailer/template-utils';
import { createEmailUnsubscribeToken } from '@/lib/email/unsubscribe-token';
import { normalizeEmailNotificationPreferences, type EmailNotificationCategory, type EmailNotificationPreferences } from '@/lib/email/preferences-types';
import { createUserIdFilter } from '@/lib/email/user-id-filter';

const getUserCollection = async () => {
    const mongoose = await connectToDatabase();
    const db = mongoose.connection.db;
    if (!db) throw new Error('MongoDB connection not found');
    return db.collection('user');
};

export const getEmailNotificationPreferences = async (userId: string): Promise<EmailNotificationPreferences | null> => {
    const users = await getUserCollection();
    const user = await users.findOne(createUserIdFilter(userId), { projection: { emailPreferences: 1 } });
    if (!user) return null;
    return normalizeEmailNotificationPreferences(user.emailPreferences);
};

export const saveEmailNotificationPreferences = async (
    userId: string,
    preferences: EmailNotificationPreferences
): Promise<boolean> => {
    const users = await getUserCollection();
    const result = await users.updateOne(
        createUserIdFilter(userId),
        {
            $set: {
                'emailPreferences.dailyNews': preferences.dailyNews,
                'emailPreferences.priceAlerts': preferences.priceAlerts,
                'emailPreferences.volumeAlerts': preferences.volumeAlerts,
            },
        }
    );
    return result.matchedCount === 1;
};

export const setEmailNotificationPreference = async (
    userId: string,
    category: EmailNotificationCategory,
    enabled: boolean
): Promise<boolean> => {
    const users = await getUserCollection();
    const result = await users.updateOne(
        createUserIdFilter(userId),
        { $set: { [`emailPreferences.${category}`]: enabled } }
    );
    return result.matchedCount === 1;
};

export const isEmailNotificationEnabled = async (
    userId: string,
    category: EmailNotificationCategory
): Promise<boolean> => {
    const preferences = await getEmailNotificationPreferences(userId);
    return preferences?.[category] ?? false;
};

export const createEmailUnsubscribeUrl = (userId: string, category: EmailNotificationCategory) => {
    const secret = process.env.BETTER_AUTH_SECRET?.trim();
    if (!secret) throw new Error('BETTER_AUTH_SECRET is required to create email unsubscribe links.');

    const url = new URL('/api/email/unsubscribe', normalizeAppUrl(process.env.BETTER_AUTH_URL));
    url.searchParams.set('token', createEmailUnsubscribeToken(userId, category, secret));
    return url.toString();
};