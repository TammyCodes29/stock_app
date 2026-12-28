'use server';

import { headers } from 'next/headers';
import { connectToDatabase } from '@/database/mongoose';
import { StockAlertModel } from '@/database/models/alert.model';
import { StockVolumeAlertModel } from '@/database/models/volume-alert.model';
import { Watchlist } from '@/database/models/watchlist.model';
import { getAuth } from '@/lib/better-auth/auth';
import { isAdminEmail } from '@/lib/admin';

export async function getAdminDashboardData() {
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers: await headers() });
    if (!isAdminEmail(session?.user?.email, session?.user?.emailVerified)) return { authorized: false as const };

    const mongoose = await connectToDatabase();
    const db = mongoose.connection.db;
    if (!db) throw new Error('MongoDB connection not found');

    const [users, watchlistItems, priceAlerts, volumeAlerts, recentPriceAlerts, recentVolumeAlerts] = await Promise.all([
        db.collection('user').countDocuments({}),
        Watchlist.countDocuments({}),
        StockAlertModel.countDocuments({}),
        StockVolumeAlertModel.countDocuments({}),
        StockAlertModel.find({}, { symbol: 1, deliveryStatus: 1, createdAt: 1 }).sort({ createdAt: -1 }).limit(8).lean(),
        StockVolumeAlertModel.find({}, { symbol: 1, deliveryStatus: 1, createdAt: 1 }).sort({ createdAt: -1 }).limit(8).lean(),
    ]);

    const recentActivity = [
        ...recentPriceAlerts.map((alert) => ({
            id: String(alert._id),
            kind: 'Price alert',
            symbol: alert.symbol,
            status: alert.deliveryStatus ?? 'pending',
            createdAt: alert.createdAt.toISOString(),
        })),
        ...recentVolumeAlerts.map((alert) => ({
            id: String(alert._id),
            kind: 'Volume alert',
            symbol: alert.symbol,
            status: alert.deliveryStatus ?? 'pending',
            createdAt: alert.createdAt.toISOString(),
        })),
    ].sort((left, right) => right.createdAt.localeCompare(left.createdAt)).slice(0, 8);

    return {
        authorized: true as const,
        counts: { users, watchlistItems, priceAlerts, volumeAlerts },
        recentActivity,
    };
}