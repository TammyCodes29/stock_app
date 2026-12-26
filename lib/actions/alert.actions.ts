'use server';

import { Types } from 'mongoose';
import { headers } from 'next/headers';
import { connectToDatabase } from '@/database/mongoose';
import { StockAlertModel } from '@/database/models/alert.model';
import { auth } from '@/lib/better-auth/auth';

const getCurrentUser = async () => {
    const session = await auth.api.getSession({ headers: await headers() });
    return session?.user ?? null;
};

const normalizeSymbol = (symbol: string) => symbol.trim().toUpperCase();

export async function getPriceAlerts(symbol?: string) {
    const user = await getCurrentUser();
    if (!user) return [];

    await connectToDatabase();
    const filter: { userId: string; symbol?: string } = { userId: user.id };
    if (symbol !== undefined) {
        if (typeof symbol !== 'string' || !/^[A-Z0-9.^-]{1,20}$/i.test(symbol.trim())) return [];
        filter.symbol = normalizeSymbol(symbol);
    }

    const alerts = await StockAlertModel.find(filter).sort({ createdAt: -1 }).lean();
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
    }));
}

export async function createPriceAlert(data: AlertData) {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: 'Sign in to create a price alert.' };
    if (!user.email) return { success: false, error: 'Your account needs an email address to receive alerts.' };
    if (!data || typeof data !== 'object') return { success: false, error: 'Enter valid alert details.' };

    const symbol = typeof data.symbol === 'string' ? normalizeSymbol(data.symbol) : '';
    const company = typeof data.company === 'string' ? data.company.trim() : '';
    const threshold = Number(data.threshold);
    if (!/^[A-Z0-9.^-]{1,20}$/.test(symbol)) {
        return { success: false, error: 'Enter a valid stock symbol.' };
    }
    if (!company || company.length > 150) {
        return { success: false, error: 'Enter a valid company name.' };
    }
    if (!Number.isFinite(threshold) || threshold <= 0 || threshold > 1_000_000_000) {
        return { success: false, error: 'Enter a valid price above zero.' };
    }
    if (data.alertType !== 'upper' && data.alertType !== 'lower') {
        return { success: false, error: 'Choose whether the alert is above or below your target.' };
    }

    try {
        await connectToDatabase();
        const alertName = (typeof data.alertName === 'string' ? data.alertName.trim() : '').slice(0, 80) || `${symbol} price alert`;
        const alert = await StockAlertModel.create({
            userId: user.id,
            email: user.email,
            symbol,
            company,
            alertName,
            alertType: data.alertType,
            threshold,
        });

        return { success: true, alert: { id: String(alert._id) } };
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
        const result = await StockAlertModel.deleteOne({ _id: alertId, userId: user.id });
        if (result.deletedCount === 0) return { success: false, error: 'This alert could not be found.' };
        return { success: true };
    } catch (error) {
        console.error('Failed to delete price alert:', error);
        return { success: false, error: 'Could not delete this alert. Please try again.' };
    }
}