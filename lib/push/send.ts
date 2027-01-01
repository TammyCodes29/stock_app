import { sendNotification } from 'web-push';
import { connectToDatabase } from '@/database/mongoose';
import { PushSubscriptionModel } from '@/database/models/push-subscription.model';
import { mapWithConcurrencySettled } from '@/lib/utils';

export type StockAlertPushPayload = {
    title: string;
    body: string;
    url: string;
    tag: string;
};

export async function sendPushNotificationToUser(userId: string, payload: StockAlertPushPayload) {
    const publicKey = process.env.VAPID_PUBLIC_KEY?.trim();
    const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
    const subject = process.env.VAPID_SUBJECT?.trim();
    if (!publicKey || !privateKey || !subject) return { sent: 0, failed: 0, skipped: true };

    try {
        await connectToDatabase();
        const subscriptions = await PushSubscriptionModel.find({ userId }).lean();
        const outcomes = await mapWithConcurrencySettled(subscriptions, 4, async (subscription) => {
            try {
                await sendNotification(
                    {
                        endpoint: subscription.endpoint,
                        expirationTime: subscription.expirationTime,
                        keys: subscription.keys,
                    },
                    JSON.stringify(payload),
                    {
                        TTL: 60 * 60,
                        urgency: 'high',
                        topic: payload.tag.slice(0, 32),
                        timeout: 10_000,
                        vapidDetails: { subject, publicKey, privateKey },
                    }
                );
                return 'sent';
            } catch (error) {
                const statusCode = error && typeof error === 'object' && 'statusCode' in error
                    ? (error as { statusCode?: unknown }).statusCode
                    : undefined;
                if (statusCode === 404 || statusCode === 410) {
                    await PushSubscriptionModel.deleteOne({ _id: subscription._id, userId }).catch(() => undefined);
                }
                return 'failed';
            }
        });

        const sent = outcomes.filter((outcome) => outcome.status === 'fulfilled' && outcome.value === 'sent').length;
        const failed = outcomes.length - sent;
        return { sent, failed, skipped: false };
    } catch (error) {
        console.error('Push notification delivery failed:', error instanceof Error ? error.name : 'UnknownError');
        return { sent: 0, failed: 0, skipped: true };
    }
}