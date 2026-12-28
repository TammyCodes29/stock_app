import WatchlistTable from '@/components/WatchlistTable';
import { getWatchlistItems } from '@/lib/actions/watchlist.actions';

const WatchlistPage = async () => {
    const watchlist = await getWatchlistItems();

    return (
        <section className="space-y-8">
            <div>
                <p className="text-sm font-medium uppercase tracking-[0.2em] text-yellow-400">Your portfolio, your way</p>
                <h1 className="mt-2 text-3xl font-semibold text-gray-100">Watchlist</h1>
                <p className="mt-2 text-gray-400">Keep the stocks you follow together in one place.</p>
            </div>
            <WatchlistTable watchlist={watchlist} />
        </section>
    );
};

export default WatchlistPage;