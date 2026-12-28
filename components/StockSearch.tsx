'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { searchStocks } from '@/lib/actions/search.actions';
import { Input } from '@/components/ui/input';
import WatchlistButton from '@/components/WatchlistButton';
import EmptyState from '@/components/ui/empty-state';
import ErrorState from '@/components/ui/error-state';

type StockSearchProps = {
    initialStocks: StockWithWatchlistStatus[];
    initialWatchlistSymbols: string[];
    initialSearchUnavailable?: boolean;
    watchlistUnavailable?: boolean;
};

const StockSearch = ({ initialStocks, initialWatchlistSymbols, initialSearchUnavailable = false, watchlistUnavailable = false }: StockSearchProps) => {
    const [query, setQuery] = useState('');
    const [searchResults, setSearchResults] = useState<StockWithWatchlistStatus[] | null>(null);
    const [watchlistSymbols, setWatchlistSymbols] = useState(() => new Set(initialWatchlistSymbols));
    const [isLoading, setIsLoading] = useState(false);
    const [searchError, setSearchError] = useState(initialSearchUnavailable ? 'Stock search is temporarily unavailable. Check your Finnhub key and try again.' : null);
    const stocks = query.trim() ? searchResults ?? [] : initialStocks;

    useEffect(() => {
        if (!query.trim()) return;

        let isCurrentRequest = true;
        const timer = setTimeout(() => {
            setIsLoading(true);
            void searchStocks(query.trim()).then((results) => {
                if (isCurrentRequest) setSearchResults(results);
            }).catch(() => {
                if (isCurrentRequest) {
                    setSearchResults([]);
                    setSearchError('Stock search failed. Check your connection or Finnhub access, then try again.');
                }
            }).finally(() => {
                if (isCurrentRequest) setIsLoading(false);
            });
        }, 300);

        return () => {
            isCurrentRequest = false;
            clearTimeout(timer);
        };
    }, [query]);

    const handleQueryChange = (value: string) => {
        setQuery(value);
        setSearchError(value.trim() ? null : initialSearchUnavailable ? 'Popular stocks could not be loaded. Check your Finnhub key and try again.' : null);
        if (value.trim()) {
            setIsLoading(true);
            setSearchResults([]);
        } else {
            setSearchResults(null);
            setIsLoading(false);
        }
    };

    const updateWatchlist = (symbol: string, isAdded: boolean) => {
        setWatchlistSymbols((current) => {
            const updated = new Set(current);
            if (isAdded) updated.add(symbol);
            else updated.delete(symbol);
            return updated;
        });
    };

    return (
        <section className="space-y-6">
            {watchlistUnavailable && <ErrorState title="Your watchlist status could not be loaded." description="You can still search, but changes may fail until the database is available." />}
            <label className="relative block max-w-2xl">
                <Search className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                <Input
                    value={query}
                    onChange={(event) => handleQueryChange(event.target.value)}
                    placeholder="Search stocks by company or symbol"
                    aria-label="Search stocks by company or symbol"
                    className="h-12 pl-12"
                />
            </label>

            <div className="grid gap-3">
                {isLoading && <p className="text-sm text-gray-400">Searching stocks…</p>}
                {!isLoading && searchError && <ErrorState title={searchError} />}
                {!isLoading && !searchError && stocks.length === 0 && (
                    <EmptyState
                        title={query.trim() ? 'No matching stocks found.' : 'No stocks are available.'}
                        description={query.trim() ? undefined : 'Check your Finnhub API configuration.'}
                        className="rounded-xl bg-white/5 p-6"
                    />
                )}
                {stocks.map((stock) => {
                    const isInWatchlist = watchlistSymbols.has(stock.symbol);
                    return (
                        <article key={stock.symbol} className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/5 p-4">
                            <Link href={`/stocks/${encodeURIComponent(stock.symbol)}?from=search`} className="min-w-0 flex-1 hover:text-yellow-400">
                                <span className="block truncate font-semibold text-gray-100">{stock.name}</span>
                                <span className="mt-1 block text-sm text-gray-400">{stock.symbol} · {stock.exchange}</span>
                            </Link>
                            <WatchlistButton
                                key={`${stock.symbol}-${isInWatchlist}`}
                                symbol={stock.symbol}
                                company={stock.name}
                                isInWatchlist={isInWatchlist}
                                onWatchlistChange={updateWatchlist}
                            />
                        </article>
                    );
                })}
            </div>
        </section>
    );
};

export default StockSearch;