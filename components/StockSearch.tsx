'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { searchStocks } from '@/lib/actions/finnhub.actions';
import { Input } from '@/components/ui/input';
import WatchlistButton from '@/components/WatchlistButton';

type StockSearchProps = {
    initialStocks: StockWithWatchlistStatus[];
    initialWatchlistSymbols: string[];
};

const StockSearch = ({ initialStocks, initialWatchlistSymbols }: StockSearchProps) => {
    const [query, setQuery] = useState('');
    const [searchResults, setSearchResults] = useState<StockWithWatchlistStatus[] | null>(null);
    const [watchlistSymbols, setWatchlistSymbols] = useState(() => new Set(initialWatchlistSymbols));
    const [isLoading, setIsLoading] = useState(false);
    const stocks = query.trim() ? searchResults ?? [] : initialStocks;

    useEffect(() => {
        if (!query.trim()) return;

        let isCurrentRequest = true;
        const timer = setTimeout(() => {
            setIsLoading(true);
            void searchStocks(query.trim()).then((results) => {
                if (isCurrentRequest) setSearchResults(results);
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
        if (value.trim()) {
            setIsLoading(true);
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
                {!isLoading && stocks.length === 0 && (
                    <p className="rounded-xl border border-white/10 bg-white/5 p-6 text-sm text-gray-400">
                        {query.trim() ? 'No matching stocks found.' : 'No stocks are available. Check your Finnhub API configuration.'}
                    </p>
                )}
                {stocks.map((stock) => {
                    const isInWatchlist = watchlistSymbols.has(stock.symbol);
                    return (
                        <article key={stock.symbol} className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/5 p-4">
                            <Link href={`/stocks/${encodeURIComponent(stock.symbol)}`} className="min-w-0 flex-1 hover:text-yellow-400">
                                <span className="block truncate font-semibold text-gray-100">{stock.name}</span>
                                <span className="mt-1 block text-sm text-gray-400">{stock.symbol} · {stock.exchange}</span>
                            </Link>
                            <WatchlistButton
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