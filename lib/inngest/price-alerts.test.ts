import assert from 'node:assert/strict';
import test from 'node:test';
import { isAlertDeliveryLocked, isPriceAlertDeliveryClaimable, isPriceAlertTriggered } from './price-alerts.ts';

test('upper price alerts trigger at or above the target', () => {
    assert.equal(isPriceAlertTriggered('upper', 99.99, 100), false);
    assert.equal(isPriceAlertTriggered('upper', 100, 100), true);
    assert.equal(isPriceAlertTriggered('upper', 100.01, 100), true);
});

test('lower price alerts trigger at or below the target', () => {
    assert.equal(isPriceAlertTriggered('lower', 100.01, 100), false);
    assert.equal(isPriceAlertTriggered('lower', 100, 100), true);
    assert.equal(isPriceAlertTriggered('lower', 99.99, 100), true);
});

test('invalid prices and thresholds do not trigger alerts', () => {
    assert.equal(isPriceAlertTriggered('upper', 0, 100), false);
    assert.equal(isPriceAlertTriggered('lower', -1, 100), false);
    assert.equal(isPriceAlertTriggered('upper', Number.NaN, 100), false);
    assert.equal(isPriceAlertTriggered('lower', 100, Number.POSITIVE_INFINITY), false);
});

test('only pending or legacy alerts can enter the atomic delivery claim', () => {
    assert.equal(isPriceAlertDeliveryClaimable(undefined), true);
    assert.equal(isPriceAlertDeliveryClaimable('pending'), true);
    assert.equal(isPriceAlertDeliveryClaimable('sending'), false);
    assert.equal(isPriceAlertDeliveryClaimable('sent'), false);
    assert.equal(isPriceAlertDeliveryClaimable('failed'), false);
});

test('alerts cannot be deleted while delivery is claimed or sending', () => {
    assert.equal(isAlertDeliveryLocked('pending'), false);
    assert.equal(isAlertDeliveryLocked('claimed'), true);
    assert.equal(isAlertDeliveryLocked('sending'), true);
    assert.equal(isAlertDeliveryLocked('sent'), false);
});