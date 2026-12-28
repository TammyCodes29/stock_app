import { delay } from '../utils.ts';

export class FinnhubApiError extends Error {
    readonly status: number;

    constructor(status: number) {
        super(`Finnhub request failed with status ${status}`);
        this.name = 'FinnhubApiError';
        this.status = status;
    }
}

type FetchDependencies = {
    fetcher?: typeof fetch;
    wait?: (ms: number) => Promise<void>;
    maxAttempts?: number;
    timeoutMs?: number;
};

const retryDelayMs = (retryAfter: string | null, attempt: number) => {
    if (retryAfter) {
        const seconds = Number(retryAfter);
        const retryAt = Number.isFinite(seconds) ? Date.now() + seconds * 1000 : Date.parse(retryAfter);
        if (Number.isFinite(retryAt)) return Math.max(0, Math.min(2500, retryAt - Date.now()));
    }
    return Math.min(2500, 300 * 2 ** attempt);
};

export async function fetchFinnhubJson<T>(
    url: string,
    parse: (value: unknown) => T,
    revalidateSeconds?: number,
    dependencies: FetchDependencies = {}
): Promise<T> {
    const fetcher = dependencies.fetcher ?? fetch;
    const wait = dependencies.wait ?? delay;
    const maxAttempts = Math.max(1, Math.floor(dependencies.maxAttempts ?? 3));
    const options: RequestInit & { next?: { revalidate?: number } } = revalidateSeconds
        ? { cache: 'force-cache', next: { revalidate: revalidateSeconds } }
        : { cache: 'no-store' };

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        let response: Response;
        try {
            response = await fetcher(url, {
                ...options,
                signal: AbortSignal.timeout(dependencies.timeoutMs ?? 10_000),
            });
        } catch {
            if (attempt === maxAttempts - 1) throw new Error('Finnhub network request failed');
            await wait(retryDelayMs(null, attempt));
            continue;
        }

        if (!response.ok) {
            const retryable = response.status === 429 || response.status >= 500;
            if (retryable && attempt < maxAttempts - 1) {
                await wait(retryDelayMs(response.headers.get('retry-after'), attempt));
                continue;
            }
            throw new FinnhubApiError(response.status);
        }

        let value: unknown;
        try {
            value = await response.json();
        } catch {
            throw new Error('Finnhub returned invalid JSON');
        }
        return parse(value);
    }

    throw new Error('Finnhub request failed after retries');
}