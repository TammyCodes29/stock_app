'use server';

import { Types } from 'mongoose';
import { headers } from 'next/headers';
import { connectToDatabase } from '@/database/mongoose';
import { StockVolumeAlertModel } from '@/database/models/volume-alert.model';
import { getAuth } from '@/lib/better-auth/auth';
import { validateVolumeAlertInput, withUserScope } from '@/lib/actions/validation';
import { isAlertDeliveryLocked } from '@/lib/inngest/price-alerts';

const getCurrentUser = async () => {
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers: await headers() });
    return session?.user ?? null;
};

export async function getVolumeAlerts(symbol?: string) {
    const user = await getCurrentUser();
    if (!user) return [];
    if (symbol !== undefined && (typeof symbol !== 'string' || !/^[A-Z0-9.^-]{1,20}$/i.test(symbol.trim()))) return [];

    await connectToDatabase();
    const filter: { symbol?: string } = {};
    if (symbol) filter.symbol = symbol.trim().toUpperCase();
    const alerts = await StockVolumeAlertModel.find(withUserScope(user.id, filter)).sort({ createdAt: -1 }).lean();
    return alerts.map((alert) => ({
        id: String(alert._id),
        symbol: alert.symbol,
        company: alert.company,
        thresholdMultiplier: alert.thresholdMultiplier,
        active: alert.active,
        deliveryStatus: alert.deliveryStatus ?? (alert.active ? 'pending' : 'unknown'),
        createdAt: alert.createdAt.toISOString(),
        triggeredAt: alert.triggeredAt?.toISOString() ?? null,
        currentVolume: alert.currentVolume ?? null,
        averageVolume: alert.averageVolume ?? null,
    }));
}

export async function createVolumeAlert(data: unknown) {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: 'Sign in to create a volume alert.' };
    if (!user.email) return { success: false, error: 'Your account needs an email address to receive alerts.' };
    const validation = validateVolumeAlertInput(data);
    if (!validation.success) return { success: false, error: validation.error };

    try {
        await connectToDatabase();
        const alert = await StockVolumeAlertModel.create({ ...validation.value, userId: user.id, email: user.email });
        return {
            success: true,
            alert: {
                id: String(alert._id),
                symbol: alert.symbol,
                company: alert.company,
                thresholdMultiplier: alert.thresholdMultiplier,
                active: alert.active,
                deliveryStatus: alert.deliveryStatus,
                createdAt: alert.createdAt.toISOString(),
                triggeredAt: null,
                currentVolume: null,
                averageVolume: null,
            },
        };
    } catch (error) {
        console.error('Failed to create volume alert:', error);
        return { success: false, error: 'Could not create this alert. Please try again.' };
    }
}

export async function deleteVolumeAlert(alertId: string) {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: 'Sign in to manage your alerts.' };
    if (!Types.ObjectId.isValid(alertId)) return { success: false, error: 'This alert could not be found.' };

    try {
        await connectToDatabase();
        const existing = await StockVolumeAlertModel.findOne(
            withUserScope(user.id, { _id: alertId }),
            { deliveryStatus: 1 }
        ).lean();
        if (!existing) return { success: false, error: 'This alert could not be found.' };
        if (isAlertDeliveryLocked(existing.deliveryStatus)) {
            return { success: false, error: 'This alert is being delivered. Try removing it after delivery finishes.' };
        }
        const result = await StockVolumeAlertModel.deleteOne({
            ...withUserScope(user.id, { _id: alertId }),
            deliveryStatus: { $nin: ['claimed', 'sending'] },
        });
        if (result.deletedCount === 0) {
            return { success: false, error: 'This alert is being delivered or could not be found. Try again after delivery finishes.' };
        }
        return { success: true };
    } catch (error) {
        console.error('Failed to delete volume alert:', error);
        return { success: false, error: 'Could not delete this alert. Please try again.' };
    }
}