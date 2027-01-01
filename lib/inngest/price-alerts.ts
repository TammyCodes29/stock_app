export type PriceAlertDirection = 'upper' | 'lower';
export type PriceAlertDeliveryStatus = 'pending' | 'claimed' | 'sending' | 'sent' | 'skipped' | 'failed' | 'unknown';

export const isPriceAlertDeliveryClaimable = (status: PriceAlertDeliveryStatus | null | undefined) =>
    status == null || status === 'pending';

export const isAlertDeliveryLocked = (status: PriceAlertDeliveryStatus | null | undefined) =>
    status === 'claimed' || status === 'sending';

export const isPriceAlertTriggered = (
    direction: PriceAlertDirection,
    currentPrice: number,
    threshold: number
) => {
    if (!Number.isFinite(currentPrice) || currentPrice <= 0) return false;
    if (!Number.isFinite(threshold) || threshold <= 0) return false;

    return direction === 'upper' ? currentPrice >= threshold : currentPrice <= threshold;
};