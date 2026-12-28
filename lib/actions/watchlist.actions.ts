'use server';

import { auth } from '@/lib/better-auth/auth';
import { connectToDatabase } from '@/database/mongoose';
import { Watchlist } from '@/database/models/watchlist.model';
import { headers } from 'next/headers';

const getCurrentUserId = async () => {
    const session = await auth.api.getSession({ headers: await headers() });
    return session?.user?.id ?? null;
};

const normalizeSymbol = (symbol: string) => symbol.trim().toUpperCase();

export async function getWatchlistItems() {
    const userId = await getCurrentUserId();
    if (!userId) return [];

    await connectToDatabase();
    const items = await Watchlist.find({ userId }).sort({ addedAt: -1 }).lean();

    return items.map(({ symbol, company, note, addedAt }) => ({
        symbol,
        company,
        note: note ?? '',
        addedAt: new Date(addedAt ?? Date.now()).toISOString(),
    }));
}

export async function getCurrentWatchlistSymbols(): Promise<string[]> {
    const userId = await getCurrentUserId();
    if (!userId) return [];

    await connectToDatabase();
    const items = await Watchlist.find({ userId }, { symbol: 1 }).lean();
    return items.map(({ symbol }) => symbol);
}

export async function addToWatchlist(symbol: string, company: string) {
    const userId = await getCurrentUserId();
    if (!userId) return { success: false, error: 'Sign in to manage your watchlist.' };

    const normalizedSymbol = typeof symbol === 'string' ? normalizeSymbol(symbol) : '';
    const normalizedCompany = typeof company === 'string' ? company.trim() : '';
    if (!/^[A-Z0-9.^-]{1,20}$/.test(normalizedSymbol)) {
        return { success: false, error: 'Enter a valid stock symbol.' };
    }
    if (!normalizedCompany || normalizedCompany.length > 150) {
        return { success: false, error: 'Enter a valid company name.' };
    }

    try {
        await connectToDatabase();
        await Watchlist.updateOne(
            { userId, symbol: normalizedSymbol },
            { $setOnInsert: { userId, symbol: normalizedSymbol, company: normalizedCompany } },
            { upsert: true }
        );
        return { success: true };
    } catch (error) {
        console.error('Failed to add stock to watchlist:', error);
        return { success: false, error: 'Could not add this stock. Please try again.' };
    }
}

export async function removeFromWatchlist(symbol: string) {
    const userId = await getCurrentUserId();
    if (!userId) return { success: false, error: 'Sign in to manage your watchlist.' };

    const normalizedSymbol = typeof symbol === 'string' ? normalizeSymbol(symbol) : '';
    if (!/^[A-Z0-9.^-]{1,20}$/.test(normalizedSymbol)) {
        return { success: false, error: 'Enter a valid stock symbol.' };
    }

    try {
        await connectToDatabase();
        await Watchlist.deleteOne({ userId, symbol: normalizedSymbol });
        return { success: true };
    } catch (error) {
        console.error('Failed to remove stock from watchlist:', error);
        return { success: false, error: 'Could not remove this stock. Please try again.' };
    }
}

export async function updateWatchlistNote(symbol: string, note: string) {
    const userId = await getCurrentUserId();
    if (!userId) return { success: false, error: 'Sign in to update your watchlist.' };

    const normalizedSymbol = typeof symbol === 'string' ? normalizeSymbol(symbol) : '';
    const normalizedNote = typeof note === 'string' ? note.trim() : '';
    if (!/^[A-Z0-9.^-]{1,20}$/.test(normalizedSymbol)) {
        return { success: false, error: 'Enter a valid stock symbol.' };
    }
    if (normalizedNote.length > 250) {
        return { success: false, error: 'Notes must be 250 characters or fewer.' };
    }

    try {
        await connectToDatabase();
        const result = await Watchlist.updateOne(
            { userId, symbol: normalizedSymbol },
            { $set: { note: normalizedNote } }
        );
        if (result.matchedCount === 0) return { success: false, error: 'This stock is no longer in your watchlist.' };
        return { success: true };
    } catch (error) {
        console.error('Failed to update watchlist note:', error);
        return { success: false, error: 'Could not update this note. Please try again.' };
    }
}

export async function getWatchlistSymbolsByEmail(email: string): Promise<string[]> {
    if (!email) return [];

    try {
        const mongoose = await connectToDatabase();
        const db = mongoose.connection.db;
        if (!db) throw new Error('MongoDB connection not found');

        // Better Auth stores users in the "user" collection
        const user = await db.collection('user').findOne<{ _id?: unknown; id?: string; email?: string }>({ email });

        if (!user) return [];

        const userId = (user.id as string) || String(user._id || '');
        if (!userId) return [];

        const items = await Watchlist.find({ userId }, { symbol: 1 }).lean();
        return items.map((i) => String(i.symbol));
    } catch (err) {
        console.error('getWatchlistSymbolsByEmail error:', err);
        return [];
    }
}