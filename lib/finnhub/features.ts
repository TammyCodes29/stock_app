export type FinnhubEarningsEvent = {
    date: string;
    symbol: string;
    hour?: string;
    epsActual: number | null;
    epsEstimate: number | null;
    revenueActual: number | null;
    revenueEstimate: number | null;
    quarter?: number;
    year?: number;
};

export type FinnhubNewsSentiment = {
    bullishPercent?: number;
    bearishPercent?: number;
};

export type FinnhubCandles = {
    timestamps: number[];
    volumes: number[];
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
    Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const optionalNullableNumber = (value: Record<string, unknown>, key: string): number | null => {
    const field = value[key];
    if (field == null) return null;
    if (typeof field !== 'number' || !Number.isFinite(field)) {
        throw new Error('Finnhub returned invalid response data');
    }
    return field;
};

const isValidDate = (value: unknown): value is string => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

export function parseFinnhubEarningsCalendar(value: unknown): FinnhubEarningsEvent[] {
    if (!isRecord(value) || !Array.isArray(value.earningsCalendar)) {
        throw new Error('Finnhub returned invalid response data');
    }

    return value.earningsCalendar.flatMap((item): FinnhubEarningsEvent[] => {
        if (!isRecord(item) || !isValidDate(item.date) || typeof item.symbol !== 'string') return [];
        const symbol = item.symbol.trim().toUpperCase();
        if (!/^[A-Z0-9.^-]{1,20}$/.test(symbol)) return [];

        try {
            const event: FinnhubEarningsEvent = {
                date: item.date,
                symbol,
                epsActual: optionalNullableNumber(item, 'epsActual'),
                epsEstimate: optionalNullableNumber(item, 'epsEstimate'),
                revenueActual: optionalNullableNumber(item, 'revenueActual'),
                revenueEstimate: optionalNullableNumber(item, 'revenueEstimate'),
            };
            if (typeof item.hour === 'string') event.hour = item.hour;
            if (typeof item.quarter === 'number' && Number.isFinite(item.quarter)) event.quarter = item.quarter;
            if (typeof item.year === 'number' && Number.isFinite(item.year)) event.year = item.year;
            return [event];
        } catch {
            return [];
        }
    });
}

export function parseFinnhubNewsSentiment(value: unknown): FinnhubNewsSentiment {
    if (!isRecord(value) || !isRecord(value.sentiment)) {
        throw new Error('Finnhub returned invalid response data');
    }
    const result: FinnhubNewsSentiment = {};
    for (const key of ['bullishPercent', 'bearishPercent'] as const) {
        const metric = value.sentiment[key];
        if (metric == null) continue;
        if (typeof metric !== 'number' || !Number.isFinite(metric) || metric < 0 || metric > 1) {
            throw new Error('Finnhub returned invalid response data');
        }
        result[key] = metric;
    }
    return result;
}

export function parseFinnhubCandles(value: unknown): FinnhubCandles {
    if (!isRecord(value) || value.s !== 'ok' || !Array.isArray(value.t) || !Array.isArray(value.v)) {
        throw new Error('Finnhub returned invalid candle data');
    }
    if (value.t.length === 0 || value.t.length !== value.v.length) {
        throw new Error('Finnhub returned invalid candle data');
    }

    const timestamps = value.t;
    const volumes = value.v;
    if (!timestamps.every((item) => typeof item === 'number' && Number.isFinite(item))
        || !volumes.every((item) => typeof item === 'number' && Number.isFinite(item) && item >= 0)) {
        throw new Error('Finnhub returned invalid candle data');
    }
    return { timestamps: timestamps as number[], volumes: volumes as number[] };
}