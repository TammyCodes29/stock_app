'use server';

import { Types } from 'mongoose';
import { headers } from 'next/headers';
import { connectToDatabase } from '@/database/mongoose';
import { StockAlertModel } from '@/database/models/alert.model';
import { getAuth } from '@/lib/better-auth/auth';
import { validatePriceAlertInput, withUserScope } from '@/lib/actions/validation';
import { isAlertDeliveryLocked } from '@/lib/inngest/price-alerts';

const getCurrentUser = async () => {
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers: await headers() });
    return session?.user ?? null;
};

export async function getPriceAlerts(symbol?: string) {
    const user = await getCurrentUser();
    if (!user) return [];

    await connectToDatabase();
    const filter: { symbol?: string } = {};
    if (symbol !== undefined) {
        if (typeof symbol !== 'string' || !/^[A-Z0-9.^-]{1,20}$/i.test(symbol.trim())) return [];
        filter.symbol = symbol.trim().toUpperCase();
    }

    const alerts = await StockAlertModel.find(withUserScope(user.id, filter)).sort({ createdAt: -1 }).lean();
    return alerts.map((alert) => ({
        id: String(alert._id),
        symbol: alert.symbol,
        company: alert.company,
        alertName: alert.alertName,
        alertType: alert.alertType,
        threshold: alert.threshold,
        active: alert.active,
        createdAt: alert.createdAt.toISOString(),
        triggeredAt: alert.triggeredAt?.toISOString() ?? null,
        triggeredPrice: alert.triggeredPrice ?? null,
        deliveryStatus: alert.deliveryStatus ?? (alert.active ? 'pending' : 'unknown'),
    }));
}

export async function createPriceAlert(data: AlertData) {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: 'Sign in to create a price alert.' };
    if (!user.email) return { success: false, error: 'Your account needs an email address to receive alerts.' };
    const validation = validatePriceAlertInput(data);
    if (!validation.success) return { success: false, error: validation.error };
    const { symbol, company, threshold, alertType, alertName } = validation.value;

    try {
        await connectToDatabase();
        const alert = await StockAlertModel.create({
            userId: user.id,
            email: user.email,
            symbol,
            company,
            alertName,
            alertType,
            threshold,
        });

        return {
            success: true,
            alert: {
                id: String(alert._id),
                symbol: alert.symbol,
                company: alert.company,
                alertName: alert.alertName,
                alertType: alert.alertType,
                threshold: alert.threshold,
                active: alert.active,
                createdAt: alert.createdAt.toISOString(),
                triggeredAt: null,
                triggeredPrice: null,
                deliveryStatus: alert.deliveryStatus,
            },
        };
    } catch (error) {
        console.error('Failed to create price alert:', error);
        return { success: false, error: 'Could not create this alert. Please try again.' };
    }
}

export async function deletePriceAlert(alertId: string) {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: 'Sign in to manage your alerts.' };
    if (!Types.ObjectId.isValid(alertId)) return { success: false, error: 'This alert could not be found.' };

    try {
        await connectToDatabase();
        const existing = await StockAlertModel.findOne(
            withUserScope(user.id, { _id: alertId }),
            { deliveryStatus: 1 }
        ).lean();
        if (!existing) return { success: false, error: 'This alert could not be found.' };
        if (isAlertDeliveryLocked(existing.deliveryStatus)) {
            return { success: false, error: 'This alert is being delivered. Try removing it after delivery finishes.' };
        }
        const result = await StockAlertModel.deleteOne({
            ...withUserScope(user.id, { _id: alertId }),
            deliveryStatus: { $nin: ['claimed', 'sending'] },
        });
        if (result.deletedCount === 0) {
            return { success: false, error: 'This alert is being delivered or could not be found. Try again after delivery finishes.' };
        }
        return { success: true };
    } catch (error) {
        console.error('Failed to delete price alert:', error);
        return { success: false, error: 'Could not delete this alert. Please try again.' };
    }
}