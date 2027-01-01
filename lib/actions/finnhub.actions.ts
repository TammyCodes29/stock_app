import { getDateRange, mapWithConcurrency, validateArticle, formatArticle } from '@/lib/utils';
import { POPULAR_STOCK_SYMBOLS } from '@/lib/constants';
import { cache } from 'react';
import {
    parseFinnhubCandles,
    parseFinnhubEarningsCalendar,
    parseFinnhubNewsSentiment,
    type FinnhubEarningsEvent,
} from '@/lib/finnhub/features';
import {
    parseFinnhubCompanyProfile,
    parseFinnhubFinancials,
    parseFinnhubNews,
    parseFinnhubQuote,
    parseFinnhubSearchResponse,
    parseFinnhubStockProfile,
    isValidFinnhubSymbol,
    type FinnhubCompanyProfile,
    type FinnhubQuote,
    type FinnhubSearchResponse,
    type FinnhubSearchResult,
} from '@/lib/finnhub/validation';
import { fetchFinnhubJson as fetchJSON, FinnhubApiError } from '@/lib/finnhub/client';

const FINNHUB_BASE_URL = 'https://finnhub.io/api/v1';
const MAX_NEWS_SYMBOLS = 6;
const REQUEST_CONCURRENCY = 3;

const getFinnhubToken = () => {
    const token = process.env.FINNHUB_API_KEY;
    if (!token) throw new Error('FINNHUB_API_KEY is not configured');
    return token;
};

const createFinnhubUrl = (endpoint: string, params: Record<string, string>, token: string) => {
    const url = new URL(`${FINNHUB_BASE_URL}/${endpoint}`);
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
    url.searchParams.set('token', token);
    return url.toString();
};

const logFinnhubFailure = (operation: string, error: unknown) => {
    const status = error instanceof FinnhubApiError ? error.status : undefined;
    const kind = error instanceof Error ? error.name : 'UnknownError';
    console.error(`[Finnhub] ${operation} failed`, { kind, ...(status ? { status } : {}) });
};


export async function getStockQuote(symbol: string, options: { fresh?: boolean } = {}): Promise<FinnhubQuote> {
    const normalizedSymbol = symbol.trim().toUpperCase();
    if (!isValidFinnhubSymbol(normalizedSymbol)) {
        throw new Error('Invalid stock symbol');
    }

    const token = getFinnhubToken();

    const url = createFinnhubUrl('quote', { symbol: normalizedSymbol }, token);
    return fetchJSON(url, parseFinnhubQuote, options.fresh ? undefined : 60);
}

export async function getStockDetails(symbol: string) {
    const normalizedSymbol = symbol.trim().toUpperCase();
    if (!isValidFinnhubSymbol(normalizedSymbol)) {
        throw new Error('Invalid stock symbol');
    }

    const token = process.env.FINNHUB_API_KEY;
    if (!token) {
        return {
            profile: null,
            quote: null,
            metrics: {},
            news: [],
            sentiment: null,
            hasProviderErrors: true,
            failedDataSections: ['company profile', 'current quote', 'financial metrics', 'related news', 'news sentiment'],
        };
    }

    const makeUrl = (endpoint: string) => createFinnhubUrl(endpoint, { symbol: normalizedSymbol }, token);

    const [profileResult, quoteResult, financialsResult, newsResult, sentimentResult] = await Promise.allSettled([
        fetchJSON(makeUrl('stock/profile2'), parseFinnhubStockProfile, 3600),
        getStockQuote(normalizedSymbol),
        fetchJSON(createFinnhubUrl('stock/metric', { symbol: normalizedSymbol, metric: 'all' }, token), parseFinnhubFinancials, 3600),
        getNews([normalizedSymbol]),
        fetchJSON(makeUrl('news-sentiment'), parseFinnhubNewsSentiment, 1800),
    ]);

    const profile = profileResult.status === 'fulfilled' && Object.values(profileResult.value).some((value) => value !== undefined)
        ? profileResult.value
        : null;

    const failedDataSections: string[] = [];
    if (profileResult.status === 'rejected') failedDataSections.push('company profile');
    if (quoteResult.status === 'rejected') failedDataSections.push('current quote');
    if (financialsResult.status === 'rejected') failedDataSections.push('financial metrics');
    if (newsResult.status === 'rejected') failedDataSections.push('related news');
    if (sentimentResult.status === 'rejected') failedDataSections.push('news sentiment');

    return {
        profile,
        quote: quoteResult.status === 'fulfilled' ? quoteResult.value : null,
        metrics: financialsResult.status === 'fulfilled' ? financialsResult.value.metric ?? {} : {},
        news: newsResult.status === 'fulfilled' ? newsResult.value : [],
        sentiment: sentimentResult.status === 'fulfilled' ? sentimentResult.value : null,
        hasProviderErrors: failedDataSections.length > 0,
        failedDataSections,
    };
}

export async function getEarningsCalendar(): Promise<{ events: FinnhubEarningsEvent[]; unavailable: boolean }> {
    try {
        const token = getFinnhubToken();
        const from = new Date();
        const to = new Date(from);
        to.setUTCDate(to.getUTCDate() + 30);
        const url = createFinnhubUrl('calendar/earnings', {
            from: from.toISOString().slice(0, 10),
            to: to.toISOString().slice(0, 10),
        }, token);
        const events = await fetchJSON(url, parseFinnhubEarningsCalendar, 3600);
        return { events, unavailable: false };
    } catch (error) {
        logFinnhubFailure('earnings calendar', error);
        return { events: [], unavailable: true };
    }
}

export async function getStockDailyVolumes(symbol: string, days = 45): Promise<number[]> {
    const normalizedSymbol = symbol.trim().toUpperCase();
    if (!isValidFinnhubSymbol(normalizedSymbol)) throw new Error('Invalid stock symbol');

    const range = getDateRange(days);
    const from = Math.floor(new Date(`${range.from}T00:00:00.000Z`).getTime() / 1000);
    const to = Math.floor(new Date(`${range.to}T23:59:59.000Z`).getTime() / 1000);
    const url = createFinnhubUrl('stock/candle', {
        symbol: normalizedSymbol,
        resolution: 'D',
        from: String(from),
        to: String(to),
    }, getFinnhubToken());
    return (await fetchJSON(url, parseFinnhubCandles)).volumes;
}

export async function getNews(symbols?: string[]): Promise<MarketNewsArticle[]> {
    try {
        const range = getDateRange(5);
        const token = getFinnhubToken();
        const cleanSymbols = [...new Set((symbols || [])
            .map((s) => s?.trim().toUpperCase())
            .filter((s): s is string => Boolean(s) && /^[A-Z0-9.^-]{1,20}$/.test(s)))].slice(0, MAX_NEWS_SYMBOLS);

        const maxArticles = 6;

        // If we have symbols, try to fetch company news per symbol and round-robin select
        if (cleanSymbols.length > 0) {
            const perSymbolArticles: Record<string, RawNewsArticle[]> = {};

            await mapWithConcurrency(cleanSymbols, REQUEST_CONCURRENCY, async (sym) => {
                    try {
                        const url = createFinnhubUrl('company-news', { symbol: sym, from: range.from, to: range.to }, token);
                        const articles = await fetchJSON(url, parseFinnhubNews, 300);
                        perSymbolArticles[sym] = articles.filter(validateArticle);
                    } catch (error) {
                        logFinnhubFailure(`company news for ${sym}`, error);
                        perSymbolArticles[sym] = [];
                    }
                });

            const collected: MarketNewsArticle[] = [];
            // Round-robin up to 6 picks
            for (let round = 0; round < maxArticles; round++) {
                for (let i = 0; i < cleanSymbols.length; i++) {
                    const sym = cleanSymbols[i];
                    const list = perSymbolArticles[sym] || [];
                    if (list.length === 0) continue;
                    const article = list.shift();
                    if (!article || !validateArticle(article)) continue;
                    collected.push(formatArticle(article, true, sym, round));
                    if (collected.length >= maxArticles) break;
                }
                if (collected.length >= maxArticles) break;
            }

            if (collected.length > 0) {
                // Sort by datetime desc
                collected.sort((a, b) => (b.datetime || 0) - (a.datetime || 0));
                return collected.slice(0, maxArticles);
            }
            // If none collected, fall through to general news
        }

        // General market news fallback or when no symbols provided
        const generalUrl = createFinnhubUrl('news', { category: 'general' }, token);
        const general = await fetchJSON(generalUrl, parseFinnhubNews, 300);

        const seen = new Set<string>();
        const unique: RawNewsArticle[] = [];
        for (const art of general || []) {
            if (!validateArticle(art)) continue;
            const key = `${art.id}-${art.url}-${art.headline}`;
            if (seen.has(key)) continue;
            seen.add(key);
            unique.push(art);
            if (unique.length >= 20) break; // cap early before final slicing
        }

        const formatted = unique.slice(0, maxArticles).map((a, idx) => formatArticle(a, false, undefined, idx));
        return formatted;
    } catch (error) {
        logFinnhubFailure('news request', error);
        throw new Error('Failed to fetch news');
    }
}

const searchStocksCached = cache(async (query?: string): Promise<StockWithWatchlistStatus[]> => {
    try {
        const token = process.env.FINNHUB_API_KEY;
        if (!token) throw new Error('FINNHUB_API_KEY is not configured');

        const trimmed = typeof query === 'string' ? query.trim() : '';

        let results: FinnhubSearchResult[] = [];

        if (!trimmed) {
            // Fetch top 10 popular symbols' profiles
            const top = POPULAR_STOCK_SYMBOLS.slice(0, 10);
            const profiles = await mapWithConcurrency(top, REQUEST_CONCURRENCY, async (sym): Promise<{ sym: string; profile: FinnhubCompanyProfile | null }> => {
                    try {
                        const url = createFinnhubUrl('stock/profile2', { symbol: sym }, token);
                        const profile = await fetchJSON(url, parseFinnhubCompanyProfile, 3600);
                        return { sym, profile };
                    } catch (error) {
                        logFinnhubFailure(`company profile for ${sym}`, error);
                        return { sym, profile: null };
                    }
                });

            results = profiles
                .map(({ sym, profile }) => {
                    const symbol = sym.toUpperCase();
                    const name: string | undefined = profile?.name || profile?.ticker || undefined;
                    if (!name) return undefined;
                    const r: FinnhubSearchResult = {
                        symbol,
                        description: name,
                        displaySymbol: symbol,
                        type: 'Common Stock',
                        exchange: profile?.exchange,
                    };
                    return r;
                })
                .filter((x): x is FinnhubSearchResult => Boolean(x));
        } else {
            const url = createFinnhubUrl('search', { q: trimmed }, token);
            const data: FinnhubSearchResponse = await fetchJSON(url, parseFinnhubSearchResponse, 1800);
            results = Array.isArray(data?.result) ? data.result : [];
        }

        const mapped: StockWithWatchlistStatus[] = results
            .map((r) => {
                const upper = (r.symbol || '').toUpperCase();
                const name = r.description || upper;
                const exchange = r.exchange || r.displaySymbol || 'US';
                const type = r.type || 'Stock';
                const item: StockWithWatchlistStatus = {
                    symbol: upper,
                    name,
                    exchange,
                    type,
                    isInWatchlist: false,
                };
                return item;
            })
            .slice(0, 15);

        return mapped;
    } catch (error) {
        logFinnhubFailure('stock search', error);
        throw new Error('Stock search is temporarily unavailable.');
    }
});

export async function getStockSearchResults(query?: string): Promise<StockWithWatchlistStatus[]> {
    return searchStocksCached(query);
}