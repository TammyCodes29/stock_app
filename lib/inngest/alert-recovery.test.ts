import assert from 'node:assert/strict';
import test from 'node:test';
import { getAlertDeliveryRecoveryPlan, getStaleAlertDeliveryCutoffs } from './alert-recovery.ts';

test('alert recovery uses separate safe leases for pre-send claims and uncertain sends', () => {
    const now = new Date('2026-12-30T12:00:00.000Z');
    const cutoffs = getStaleAlertDeliveryCutoffs(now);
    const plan = getAlertDeliveryRecoveryPlan(now);

    assert.equal(cutoffs.claimedBefore.toISOString(), '2026-12-30T11:50:00.000Z');
    assert.equal(cutoffs.sendingBefore.toISOString(), '2026-12-30T11:30:00.000Z');
    assert.deepEqual(plan.claimed.update.$set, { active: true, deliveryStatus: 'pending' });
    assert.deepEqual(plan.sending.update.$set, { active: false, deliveryStatus: 'failed' });
    assert.deepEqual(plan.claimed.filter.$or, [
        { claimStartedAt: { $lt: cutoffs.claimedBefore } },
        { claimStartedAt: { $exists: false }, triggeredAt: { $lt: cutoffs.claimedBefore } },
    ]);
    assert.deepEqual(plan.sending.filter.$or, [
        { sendingStartedAt: { $lt: cutoffs.sendingBefore } },
        { sendingStartedAt: { $exists: false }, triggeredAt: { $lt: cutoffs.sendingBefore } },
    ]);
    assert.throws(() => getStaleAlertDeliveryCutoffs(new Date(Number.NaN)), /valid recovery time/);
});