import { Suspense } from 'react';
import WatchlistTable from '@/components/WatchlistTable';
import EmptyState from '@/components/ui/empty-state';
import SectionHeading from '@/components/ui/section-heading';
import ErrorState from '@/components/ui/error-state';
import { getWatchlistItems } from '@/lib/actions/watchlist.actions';

const WatchlistContent = async () => {
    let watchlist;
    try {
        watchlist = await getWatchlistItems();
    } catch {
        return <section className="space-y-8"><SectionHeading eyebrow="Your portfolio, your way" title="Watchlist" description="Keep the stocks you follow together in one place." /><ErrorState title="Your watchlist could not be loaded." description="Check the database connection and try again." /></section>;
    }

    return (
        <section className="space-y-8">
            <SectionHeading
                eyebrow="Your portfolio, your way"
                title="Watchlist"
                description="Keep the stocks you follow together in one place."
            />
            <WatchlistTable key={JSON.stringify(watchlist)} watchlist={watchlist} />
        </section>
    );
};

const WatchlistPage = () => (
    <Suspense fallback={<EmptyState title="Loading your watchlist…" className="animate-pulse bg-white/5" />}>
        <WatchlistContent />
    </Suspense>
);

export default WatchlistPage;