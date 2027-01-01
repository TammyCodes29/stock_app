import assert from 'node:assert/strict';
import test from 'node:test';
import { formatArticle, getDateRange, mapWithConcurrency, mapWithConcurrencySettled, validateArticle } from './utils.ts';

test('getDateRange uses a supplied UTC date and rejects invalid ranges', () => {
    assert.deepEqual(getDateRange(5, new Date('2026-12-26T23:30:00-05:00')), {
        from: '2026-12-22',
        to: '2026-12-27',
    });
    assert.throws(() => getDateRange(-1, new Date('2026-12-26T00:00:00Z')));
});

test('mapWithConcurrency preserves input order and caps active workers', async () => {
    let active = 0;
    let peak = 0;
    const results = await mapWithConcurrency([1, 2, 3, 4, 5], 2, async (value) => {
        active++;
        peak = Math.max(peak, active);
        await new Promise((resolve) => setTimeout(resolve, 5));
        active--;
        return value * 2;
    });

    assert.deepEqual(results, [2, 4, 6, 8, 10]);
    assert.equal(peak, 2);
});

test('mapWithConcurrencySettled keeps successful work when individual items fail', async () => {
    const results = await mapWithConcurrencySettled([1, 2, 3], 2, async (value) => {
        if (value === 2) throw new Error('isolated failure');
        return value * 10;
    });

    assert.deepEqual(results.map((result) => result.status), ['fulfilled', 'rejected', 'fulfilled']);
    assert.deepEqual(results.map((result) => result.status === 'fulfilled' ? result.value : undefined), [10, undefined, 30]);
});

test('news formatting retains stable provider IDs and rejects incomplete articles', () => {
    const article: RawNewsArticle = {
        id: 123,
        headline: 'Market update',
        summary: 'A market update.',
        url: 'https://example.com/news',
        datetime: 1_798_000_000,
    };

    assert.equal(validateArticle(article), true);
    assert.equal(formatArticle(article, true, 'AAPL').id, 'AAPL:123:1798000000:0');
    assert.notEqual(
        formatArticle(article, false, undefined, 1).id,
        formatArticle({ ...article, id: 124 }, false, undefined, 0).id,
        'different provider article IDs must not collide after adding their display index'
    );
    assert.equal(validateArticle({ ...article, url: '' }), false);
});