import { Suspense } from 'react';
import StockSearch from '@/components/StockSearch';
import EmptyState from '@/components/ui/empty-state';
import SectionHeading from '@/components/ui/section-heading';
import { getCurrentWatchlistSymbols } from '@/lib/actions/watchlist.actions';
import { searchStocks } from '@/lib/actions/search.actions';

const SearchContent = async () => {
    const [stocksResult, watchlistResult] = await Promise.allSettled([
        searchStocks(),
        getCurrentWatchlistSymbols(),
    ]);
    const initialStocks = stocksResult.status === 'fulfilled' ? stocksResult.value : [];
    const initialWatchlistSymbols = watchlistResult.status === 'fulfilled' ? watchlistResult.value : [];

    return (
        <section className="space-y-8">
            <SectionHeading
                eyebrow="Explore the market"
                title="Search stocks"
                description="Find a company to review or add to your watchlist."
            />
            <StockSearch
                key={`${initialWatchlistSymbols.join(',')}-${stocksResult.status}`}
                initialStocks={initialStocks}
                initialWatchlistSymbols={initialWatchlistSymbols}
                initialSearchUnavailable={stocksResult.status === 'rejected'}
                watchlistUnavailable={watchlistResult.status === 'rejected'}
            />
        </section>
    );
};

const SearchPage = () => (
    <Suspense fallback={<EmptyState title="Loading stocks…" className="animate-pulse bg-white/5" />}>
        <SearchContent />
    </Suspense>
);

export default SearchPage;