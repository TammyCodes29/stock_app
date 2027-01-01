export const CLAIMED_ALERT_TIMEOUT_MS = 10 * 60 * 1000;
export const SENDING_ALERT_TIMEOUT_MS = 30 * 60 * 1000;

export const getStaleAlertDeliveryCutoffs = (now: Date) => {
    if (!Number.isFinite(now.getTime())) throw new Error('A valid recovery time is required');

    return {
        claimedBefore: new Date(now.getTime() - CLAIMED_ALERT_TIMEOUT_MS),
        sendingBefore: new Date(now.getTime() - SENDING_ALERT_TIMEOUT_MS),
    };
};

export const getAlertDeliveryRecoveryPlan = (now: Date) => {
    const { claimedBefore, sendingBefore } = getStaleAlertDeliveryCutoffs(now);

    return {
        claimed: {
            filter: {
                deliveryStatus: 'claimed' as const,
                $or: [
                    { claimStartedAt: { $lt: claimedBefore } },
                    { claimStartedAt: { $exists: false }, triggeredAt: { $lt: claimedBefore } },
                ],
            },
            update: {
                $set: { active: true, deliveryStatus: 'pending' as const },
                $unset: {
                    claimToken: 1,
                    claimStartedAt: 1,
                    sendingStartedAt: 1,
                    triggeredAt: 1,
                    triggeredPrice: 1,
                    currentVolume: 1,
                    averageVolume: 1,
                },
            },
        },
        sending: {
            filter: {
                deliveryStatus: 'sending' as const,
                $or: [
                    { sendingStartedAt: { $lt: sendingBefore } },
                    { sendingStartedAt: { $exists: false }, triggeredAt: { $lt: sendingBefore } },
                ],
            },
            update: {
                $set: { active: false, deliveryStatus: 'failed' as const },
                $unset: { claimToken: 1, claimStartedAt: 1, sendingStartedAt: 1 },
            },
        },
    };
};