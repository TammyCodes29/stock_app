import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchFinnhubJson, FinnhubApiError } from './client.ts';

test('Finnhub client retries rate limits and honors Retry-After', async () => {
    let attempts = 0;
    const waits: number[] = [];
    const result = await fetchFinnhubJson(
        'https://finnhub.io/api/v1/quote',
        (value) => value as { c: number },
        undefined,
        {
            fetcher: async () => {
                attempts++;
                return attempts === 1
                    ? new Response('', { status: 429, headers: { 'retry-after': '0' } })
                    : Response.json({ c: 120 });
            },
            wait: async (ms) => { waits.push(ms); },
        }
    );

    assert.deepEqual(result, { c: 120 });
    assert.equal(attempts, 2);
    assert.deepEqual(waits, [0]);
});

test('unrevalidated Finnhub requests bypass the response cache', async () => {
    let requestOptions: RequestInit | undefined;
    await fetchFinnhubJson('https://finnhub.io/api/v1/quote', (value) => value, undefined, {
        fetcher: async (_input, options) => {
            requestOptions = options;
            return Response.json({ c: 1 });
        },
        wait: async () => undefined,
    });
    assert.equal(requestOptions?.cache, 'no-store');
});

test('Finnhub client retries network failures but does not retry client errors', async () => {
    let attempts = 0;
    const result = await fetchFinnhubJson(
        'https://finnhub.io/api/v1/quote',
        (value) => value as { c: number },
        undefined,
        {
            fetcher: async () => {
                attempts++;
                if (attempts === 1) throw new Error('network unavailable');
                return Response.json({ c: 42 });
            },
            wait: async () => undefined,
        }
    );
    assert.equal(result.c, 42);
    assert.equal(attempts, 2);

    let clientErrorAttempts = 0;
    await assert.rejects(
        fetchFinnhubJson('https://finnhub.io/api/v1/quote', (value) => value, undefined, {
            fetcher: async () => {
                clientErrorAttempts++;
                return new Response('', { status: 401 });
            },
            wait: async () => undefined,
        }),
        (error: unknown) => error instanceof FinnhubApiError && error.status === 401
    );
    assert.equal(clientErrorAttempts, 1);
});

test('Finnhub client fails after bounded attempts and rejects invalid response shapes', async () => {
    let attempts = 0;
    await assert.rejects(fetchFinnhubJson(
        'https://finnhub.io/api/v1/quote',
        (value) => value,
        undefined,
        {
            maxAttempts: 2,
            fetcher: async () => {
                attempts++;
                return new Response('', { status: 503 });
            },
            wait: async () => undefined,
        }
    ), /status 503/);
    assert.equal(attempts, 2);

    await assert.rejects(fetchFinnhubJson(
        'https://finnhub.io/api/v1/quote',
        (value) => {
            if (typeof value !== 'number') throw new Error('bad shape');
            return value;
        },
        undefined,
        {
            fetcher: async () => Response.json({ value: 1 }),
            wait: async () => undefined,
        }
    ), /bad shape/);
});