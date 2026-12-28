export type FinnhubQuote = {
    c?: number;
    d?: number;
    dp?: number;
    h?: number;
    l?: number;
    o?: number;
    pc?: number;
};

export type FinnhubStockProfile = {
    country?: string;
    currency?: string;
    exchange?: string;
    ipo?: string;
    logo?: string;
    marketCapitalization?: number;
    name?: string;
    ticker?: string;
    weburl?: string;
};

export type FinnhubFinancials = {
    metric?: Record<string, number>;
};

export type FinnhubCompanyProfile = {
    name?: string;
    ticker?: string;
    exchange?: string;
};

export type FinnhubSearchResult = {
    symbol: string;
    description: string;
    displaySymbol?: string;
    type: string;
    exchange?: string;
};

export type FinnhubSearchResponse = {
    count: number;
    result: FinnhubSearchResult[];
};

export const isValidFinnhubSymbol = (value: unknown): value is string =>
    typeof value === 'string' && /^[A-Z0-9.^-]{1,20}$/i.test(value.trim());

const isRecord = (value: unknown): value is Record<string, unknown> =>
    Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const optionalString = (value: Record<string, unknown>, key: string): string | undefined => {
    const field = value[key];
    if (field == null) return undefined;
    if (typeof field !== 'string') throw new Error('Finnhub returned invalid response data');
    return field;
};

const optionalNumber = (value: Record<string, unknown>, key: string): number | undefined => {
    const field = value[key];
    if (field == null) return undefined;
    if (typeof field !== 'number' || !Number.isFinite(field)) {
        throw new Error('Finnhub returned invalid response data');
    }
    return field;
};

export function parseFinnhubQuote(value: unknown): FinnhubQuote {
    if (!isRecord(value)) throw new Error('Finnhub returned invalid response data');
    return {
        c: optionalNumber(value, 'c'),
        d: optionalNumber(value, 'd'),
        dp: optionalNumber(value, 'dp'),
        h: optionalNumber(value, 'h'),
        l: optionalNumber(value, 'l'),
        o: optionalNumber(value, 'o'),
        pc: optionalNumber(value, 'pc'),
    };
}

export function parseFinnhubStockProfile(value: unknown): FinnhubStockProfile {
    if (!isRecord(value)) throw new Error('Finnhub returned invalid response data');
    return {
        country: optionalString(value, 'country'),
        currency: optionalString(value, 'currency'),
        exchange: optionalString(value, 'exchange'),
        ipo: optionalString(value, 'ipo'),
        logo: optionalString(value, 'logo'),
        marketCapitalization: optionalNumber(value, 'marketCapitalization'),
        name: optionalString(value, 'name'),
        ticker: optionalString(value, 'ticker'),
        weburl: optionalString(value, 'weburl'),
    };
}

export function parseFinnhubFinancials(value: unknown): FinnhubFinancials {
    if (!isRecord(value)) throw new Error('Finnhub returned invalid response data');
    const rawMetrics = value.metric;
    if (rawMetrics == null) return {};
    if (!isRecord(rawMetrics)) throw new Error('Finnhub returned invalid response data');

    const metric = Object.fromEntries(
        Object.entries(rawMetrics).filter((entry): entry is [string, number] =>
            typeof entry[1] === 'number' && Number.isFinite(entry[1])
        )
    );
    return { metric };
}

export function parseFinnhubCompanyProfile(value: unknown): FinnhubCompanyProfile {
    if (!isRecord(value)) throw new Error('Finnhub returned invalid response data');
    return {
        name: optionalString(value, 'name'),
        ticker: optionalString(value, 'ticker'),
        exchange: optionalString(value, 'exchange'),
    };
}

export function parseFinnhubSearchResponse(value: unknown): FinnhubSearchResponse {
    if (!isRecord(value) || !Array.isArray(value.result)) {
        throw new Error('Finnhub returned invalid response data');
    }

    const result = value.result.flatMap((item): FinnhubSearchResult[] => {
        if (!isRecord(item) || typeof item.symbol !== 'string' || typeof item.description !== 'string') return [];
        if (item.type != null && typeof item.type !== 'string') return [];
        if (item.displaySymbol != null && typeof item.displaySymbol !== 'string') return [];
        if (item.exchange != null && typeof item.exchange !== 'string') return [];
        return [{
            symbol: item.symbol,
            description: item.description,
            type: typeof item.type === 'string' ? item.type : 'Stock',
            displaySymbol: typeof item.displaySymbol === 'string' ? item.displaySymbol : undefined,
            exchange: typeof item.exchange === 'string' ? item.exchange : undefined,
        }];
    });
    const count = optionalNumber(value, 'count') ?? result.length;
    return { count, result };
}

export function parseFinnhubNews(value: unknown): RawNewsArticle[] {
    if (!Array.isArray(value)) throw new Error('Finnhub returned invalid response data');
    return value.filter((article): article is RawNewsArticle => {
        if (!isRecord(article)) return false;
        if (typeof article.id !== 'number' || !Number.isFinite(article.id)) return false;
        if (typeof article.headline !== 'string' || typeof article.summary !== 'string') return false;
        if (typeof article.url !== 'string' || typeof article.datetime !== 'number' || !Number.isFinite(article.datetime)) return false;
        return ['source', 'image', 'category', 'related'].every((field) =>
            article[field] == null || typeof article[field] === 'string'
        );
    });
}