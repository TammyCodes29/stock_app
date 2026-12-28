'use server';

import { headers } from 'next/headers';
import { auth } from '@/lib/better-auth/auth';
import { getStockSearchResults } from '@/lib/actions/finnhub.actions';

export async function searchStocks(query?: string): Promise<StockWithWatchlistStatus[]> {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user) throw new Error('Sign in to search stocks.');
    return getStockSearchResults(query);
}