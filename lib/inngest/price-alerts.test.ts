import assert from 'node:assert/strict';
import test from 'node:test';
import { isPriceAlertTriggered } from './price-alerts.ts';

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