import assert from 'node:assert/strict';
import test from 'node:test';
import {
    parseFinnhubFinancials,
    parseFinnhubNews,
    parseFinnhubQuote,
    parseFinnhubSearchResponse,
    isValidFinnhubSymbol,
} from './validation.ts';

test('Finnhub quote parser accepts optional finite numeric values only', () => {
    assert.deepEqual(parseFinnhubQuote({ c: 120.5, dp: -0.5 }), {
        c: 120.5,
        d: undefined,
        dp: -0.5,
        h: undefined,
        l: undefined,
        o: undefined,
        pc: undefined,
    });
    assert.throws(() => parseFinnhubQuote({ c: '120.5' }));
    assert.throws(() => parseFinnhubQuote(null));
});

test('Finnhub financials filter non-numeric fields and reject malformed containers', () => {
    assert.deepEqual(parseFinnhubFinancials({ metric: { peTTM: 18.2, date: 'unknown', bad: Number.NaN } }), {
        metric: { peTTM: 18.2 },
    });
    assert.throws(() => parseFinnhubFinancials({ metric: [] }));
});

test('Finnhub search and news parsers discard invalid records safely', () => {
    assert.deepEqual(parseFinnhubSearchResponse({ result: [{ symbol: 'AAPL', description: 'Apple', type: 'Common Stock' }, null] }), {
        count: 1,
        result: [{ symbol: 'AAPL', description: 'Apple', type: 'Common Stock', displaySymbol: undefined, exchange: undefined }],
    });
    assert.throws(() => parseFinnhubSearchResponse({ result: {} }));
    assert.deepEqual(parseFinnhubNews([
        { id: 1, headline: 'News', summary: 'Summary', url: 'https://example.com', datetime: 1_700_000_000 },
        { id: 'bad', headline: 'Malformed' },
    ]).map(({ id }) => id), [1]);
});

test('Finnhub symbol validation accepts supported symbols and rejects route injection', () => {
    assert.equal(isValidFinnhubSymbol(' BRK.B '), true);
    assert.equal(isValidFinnhubSymbol('AAPL;drop'), false);
    assert.equal(isValidFinnhubSymbol(null), false);
});