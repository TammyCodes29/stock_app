'use server';

import { headers } from 'next/headers';
import { connectToDatabase } from '@/database/mongoose';
import { PushSubscriptionModel } from '@/database/models/push-subscription.model';
import { getAuth } from '@/lib/better-auth/auth';
import { parsePushSubscription } from '@/lib/push/validation';

const getCurrentUser = async () => {
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers: await headers() });
    return session?.user ?? null;
};

const getConfiguredPublicKey = () => {
    const publicKey = process.env.VAPID_PUBLIC_KEY?.trim();
    const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
    const subject = process.env.VAPID_SUBJECT?.trim();
    if (!publicKey || !privateKey || !subject || !/^(mailto:.+|https:\/\/\S+)$/i.test(subject)) return null;
    return publicKey;
};

export async function getPushNotificationPublicKey() {
    const user = await getCurrentUser();
    if (!user) return null;
    return getConfiguredPublicKey();
}

export async function hasSavedPushSubscription(endpoint: string) {
    const user = await getCurrentUser();
    if (!user || typeof endpoint !== 'string' || endpoint.length > 2048) return false;

    await connectToDatabase();
    return Boolean(await PushSubscriptionModel.exists({ userId: user.id, endpoint }));
}

export async function savePushSubscription(value: unknown) {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: 'Sign in to enable push notifications.' };
    if (!getConfiguredPublicKey()) {
        return { success: false, error: 'Push notifications are not configured on this deployment yet.' };
    }

    const subscription = parsePushSubscription(value);
    if (!subscription) return { success: false, error: 'This browser returned an unsupported notification subscription.' };

    try {
        await connectToDatabase();
        const existing = await PushSubscriptionModel.findOne({ endpoint: subscription.endpoint }, { userId: 1 }).lean();
        if (existing && existing.userId !== user.id) {
            return { success: false, error: 'This browser subscription is already connected to another account. Sign out there first.' };
        }

        if (!existing && await PushSubscriptionModel.countDocuments({ userId: user.id }) >= 10) {
            return { success: false, error: 'You can enable push notifications on up to 10 devices.' };
        }

        await PushSubscriptionModel.updateOne(
            { endpoint: subscription.endpoint, userId: user.id },
            { $set: { ...subscription, userId: user.id } },
            { upsert: true }
        );
        return { success: true };
    } catch (error) {
        console.error('Failed to save a push subscription:', error instanceof Error ? error.name : 'UnknownError');
        return { success: false, error: 'Could not save this device. Please try again.' };
    }
}

export async function removePushSubscription(endpoint: string) {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: 'Sign in to manage push notifications.' };
    if (typeof endpoint !== 'string' || !endpoint.startsWith('https://') || endpoint.length > 2048) {
        return { success: false, error: 'This device subscription is invalid.' };
    }

    try {
        await connectToDatabase();
        await PushSubscriptionModel.deleteOne({ userId: user.id, endpoint });
        return { success: true };
    } catch (error) {
        console.error('Failed to remove a push subscription:', error instanceof Error ? error.name : 'UnknownError');
        return { success: false, error: 'Could not disable notifications on this device. Please try again.' };
    }
}