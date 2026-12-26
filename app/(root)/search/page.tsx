import StockSearch from '@/components/StockSearch';
import { getCurrentWatchlistSymbols } from '@/lib/actions/watchlist.actions';
import { searchStocks } from '@/lib/actions/finnhub.actions';

const SearchPage = async () => {
    const [initialStocks, initialWatchlistSymbols] = await Promise.all([
        searchStocks(),
        getCurrentWatchlistSymbols(),
    ]);

    return (
        <section className="space-y-8">
            <div>
                <p className="text-sm font-medium uppercase tracking-[0.2em] text-yellow-400">Explore the market</p>
                <h1 className="mt-2 text-3xl font-semibold text-gray-100">Search stocks</h1>
                <p className="mt-2 text-gray-400">Find a company to review or add to your watchlist.</p>
            </div>
            <StockSearch initialStocks={initialStocks} initialWatchlistSymbols={initialWatchlistSymbols} />
        </section>
    );
};

export default SearchPage;