import assert from 'node:assert/strict';
import test from 'node:test';
import {
    validatePriceAlertInput,
    validateVolumeAlertInput,
    validateWatchlistInput,
    validateWatchlistNote,
    withUserScope,
} from './validation.ts';

test('watchlist input validation normalizes symbols and rejects invalid data', () => {
    assert.deepEqual(validateWatchlistInput(' aapl ', ' Apple Inc. '), {
        success: true,
        value: { symbol: 'AAPL', company: 'Apple Inc.' },
    });
    assert.equal(validateWatchlistInput('AAPL;drop', 'Apple').success, false);
    assert.equal(validateWatchlistInput('MSFT', '').success, false);
});

test('watchlist note validation enforces the length limit', () => {
    assert.deepEqual(validateWatchlistNote('  long-term  '), { success: true, value: 'long-term' });
    assert.equal(validateWatchlistNote('x'.repeat(251)).success, false);
    assert.equal(validateWatchlistNote(null).success, false);
});

test('price alert validation checks threshold, direction, and user scope is retained', () => {
    assert.deepEqual(validatePriceAlertInput({
        symbol: 'msft', company: 'Microsoft', threshold: '400', alertType: 'upper', alertName: '',
    }), {
        success: true,
        value: { symbol: 'MSFT', company: 'Microsoft', threshold: 400, alertType: 'upper', alertName: 'MSFT price alert' },
    });
    assert.equal(validatePriceAlertInput({ symbol: 'MSFT', company: 'Microsoft', threshold: '0', alertType: 'lower' }).success, false);
    assert.deepEqual(withUserScope('user-123', { symbol: 'MSFT' }), { symbol: 'MSFT', userId: 'user-123' });
});

test('volume alert validation requires a supported stock symbol and multiplier', () => {
    assert.deepEqual(validateVolumeAlertInput({
        symbol: 'aapl', company: 'Apple Inc.', thresholdMultiplier: '2.5',
    }), {
        success: true,
        value: { symbol: 'AAPL', company: 'Apple Inc.', thresholdMultiplier: 2.5 },
    });
    assert.equal(validateVolumeAlertInput({ symbol: 'AAPL', company: 'Apple', thresholdMultiplier: '1' }).success, false);
    assert.equal(validateVolumeAlertInput({ symbol: 'AAPL', company: 'Apple', thresholdMultiplier: '1.005' }).success, false);
    assert.equal(validateVolumeAlertInput({ symbol: 'AAPL', company: 'Apple', thresholdMultiplier: '1.01' }).success, true);
    assert.equal(validateVolumeAlertInput({ symbol: 'AAPL', company: 'Apple', thresholdMultiplier: '101' }).success, false);
});