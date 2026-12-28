import assert from 'node:assert/strict';
import test from 'node:test';
import {
    parseFinnhubCandles,
    parseFinnhubEarningsCalendar,
    parseFinnhubNewsSentiment,
} from './features.ts';

test('earnings parser validates dates and normalizes symbols', () => {
    assert.deepEqual(parseFinnhubEarningsCalendar({ earningsCalendar: [
        { date: '2026-12-30', symbol: ' aapl ', hour: 'bmo', epsEstimate: 1.25, epsActual: null, revenueEstimate: 900, revenueActual: null },
        { date: 'not-a-date', symbol: 'BAD' },
        null,
    ] }), [{
        date: '2026-12-30', symbol: 'AAPL', hour: 'bmo', epsEstimate: 1.25,
        epsActual: null, revenueEstimate: 900, revenueActual: null,
    }]);
    assert.throws(() => parseFinnhubEarningsCalendar({ earningsCalendar: {} }));
});

test('news sentiment parser accepts finite normalized sentiment values only', () => {
    assert.deepEqual(parseFinnhubNewsSentiment({ sentiment: { bullishPercent: 0.7, bearishPercent: 0.3 } }), {
        bullishPercent: 0.7,
        bearishPercent: 0.3,
    });
    assert.throws(() => parseFinnhubNewsSentiment({ sentiment: { bullishPercent: 70 } }));
    assert.throws(() => parseFinnhubNewsSentiment(null));
});

test('candle parser rejects mismatched or invalid volume arrays', () => {
    assert.deepEqual(parseFinnhubCandles({ s: 'ok', t: [1, 2], v: [100, 200] }), {
        timestamps: [1, 2],
        volumes: [100, 200],
    });
    assert.throws(() => parseFinnhubCandles({ s: 'ok', t: [1, 2], v: [100] }));
    assert.throws(() => parseFinnhubCandles({ s: 'no_data', t: [], v: [] }));
});