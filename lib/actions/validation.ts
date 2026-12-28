export type WatchlistInput = {
    symbol: string;
    company: string;
};

export type PriceAlertInput = {
    symbol: string;
    company: string;
    threshold: number;
    alertType: 'upper' | 'lower';
    alertName: string;
};

export type VolumeAlertInput = {
    symbol: string;
    company: string;
    thresholdMultiplier: number;
};

export type ValidationResult<T> =
    | { success: true; value: T }
    | { success: false; error: string };

const normalizeSymbol = (value: unknown) =>
    typeof value === 'string' ? value.trim().toUpperCase() : '';

export function validateWatchlistInput(symbolValue: unknown, companyValue: unknown): ValidationResult<WatchlistInput> {
    const symbol = normalizeSymbol(symbolValue);
    const company = typeof companyValue === 'string' ? companyValue.trim() : '';
    if (!/^[A-Z0-9.^-]{1,20}$/.test(symbol)) {
        return { success: false, error: 'Enter a valid stock symbol.' };
    }
    if (!company || company.length > 150) {
        return { success: false, error: 'Enter a valid company name.' };
    }
    return { success: true, value: { symbol, company } };
}

export function validateWatchlistNote(noteValue: unknown): ValidationResult<string> {
    const note = typeof noteValue === 'string' ? noteValue.trim() : '';
    if (typeof noteValue !== 'string') return { success: false, error: 'Enter a valid note.' };
    if (note.length > 250) return { success: false, error: 'Notes must be 250 characters or fewer.' };
    return { success: true, value: note };
}

export function validatePriceAlertInput(data: unknown): ValidationResult<PriceAlertInput> {
    if (!data || typeof data !== 'object') return { success: false, error: 'Enter valid alert details.' };
    const input = data as Partial<AlertData>;
    const symbol = normalizeSymbol(input.symbol);
    const company = typeof input.company === 'string' ? input.company.trim() : '';
    const threshold = Number(input.threshold);

    if (!/^[A-Z0-9.^-]{1,20}$/.test(symbol)) {
        return { success: false, error: 'Enter a valid stock symbol.' };
    }
    if (!company || company.length > 150) {
        return { success: false, error: 'Enter a valid company name.' };
    }
    if (!Number.isFinite(threshold) || threshold <= 0 || threshold > 1_000_000_000) {
        return { success: false, error: 'Enter a valid price above zero.' };
    }
    if (input.alertType !== 'upper' && input.alertType !== 'lower') {
        return { success: false, error: 'Choose whether the alert is above or below your target.' };
    }

    const alertName = (typeof input.alertName === 'string' ? input.alertName.trim() : '').slice(0, 80)
        || `${symbol} price alert`;
    return { success: true, value: { symbol, company, threshold, alertType: input.alertType, alertName } };
}

export function validateVolumeAlertInput(data: unknown): ValidationResult<VolumeAlertInput> {
    if (!data || typeof data !== 'object') return { success: false, error: 'Enter valid volume alert details.' };
    const input = data as Partial<VolumeAlertInput>;
    const symbol = normalizeSymbol(input.symbol);
    const company = typeof input.company === 'string' ? input.company.trim() : '';
    const thresholdMultiplier = Number(input.thresholdMultiplier);

    if (!/^[A-Z0-9.^-]{1,20}$/.test(symbol)) {
        return { success: false, error: 'Enter a valid stock symbol.' };
    }
    if (!company || company.length > 150) {
        return { success: false, error: 'Enter a valid company name.' };
    }
    if (!Number.isFinite(thresholdMultiplier) || thresholdMultiplier <= 1 || thresholdMultiplier > 100) {
        return { success: false, error: 'Choose a volume multiplier greater than 1 and no more than 100.' };
    }
    return { success: true, value: { symbol, company, thresholdMultiplier } };
}

export function withUserScope<Filter extends Record<string, unknown>>(userId: string, filter: Filter = {} as Filter) {
    return { ...filter, userId };
}