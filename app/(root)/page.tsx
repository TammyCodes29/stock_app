import { Suspense } from 'react';
import { connection } from 'next/server';
import TradingViewWidget from "@/components/TradingViewWidget";
import { DashboardNewsOverview, DashboardWatchlistOverview } from '@/components/DashboardOverview';
import { getNews } from '@/lib/actions/finnhub.actions';
import { getWatchlistItems } from '@/lib/actions/watchlist.actions';
import ErrorState from '@/components/ui/error-state';
import SectionCard from '@/components/ui/section-card';
import {
    HEATMAP_WIDGET_CONFIG,
    MARKET_DATA_WIDGET_CONFIG,
    MARKET_OVERVIEW_WIDGET_CONFIG,
    TOP_STORIES_WIDGET_CONFIG
} from "@/lib/constants";

const loadDashboardWatchlist = async () => {
    try {
        return { watchlist: await getWatchlistItems() };
    } catch {
        return { watchlist: null };
    }
};

const DashboardWatchlist = async () => {
    await connection();
    const { watchlist } = await loadDashboardWatchlist();
    if (!watchlist) {
        return <SectionCard title="Your watchlist" description="Stocks you’re following."><ErrorState title="Your watchlist could not be loaded." description="Check the database connection and retry." /></SectionCard>;
    }
    return <DashboardWatchlistOverview watchlist={watchlist} />;
};

const loadDashboardNews = async () => {
    try {
        return { news: await getNews() };
    } catch {
        return { news: null };
    }
};

const DashboardNews = async () => {
    await connection();
    const { news } = await loadDashboardNews();
    if (!news) {
        return <SectionCard title="Market news" description="Recent headlines from Finnhub."><ErrorState title="Market news is temporarily unavailable." description="Check Finnhub access and retry." /></SectionCard>;
    }
    return <DashboardNewsOverview news={news} />;
};

const DashboardContent = () => {
    const scriptUrl = `https://s3.tradingview.com/external-embedding/embed-widget-`;

    return (
        <>
            <section className="mb-10 grid gap-6 xl:grid-cols-2">
                <Suspense fallback={<SectionCard title="Your watchlist"><p className="animate-pulse text-sm text-gray-400">Loading watchlist…</p></SectionCard>}>
                    <DashboardWatchlist />
                </Suspense>
                <Suspense fallback={<SectionCard title="Market news"><p className="animate-pulse text-sm text-gray-400">Loading news…</p></SectionCard>}>
                    <DashboardNews />
                </Suspense>
            </section>
            <div className="flex min-h-screen home-wrapper">
                <section className="grid w-full gap-8 home-section">
                    <div className="md:col-span-1 xl:col-span-1">
                        <TradingViewWidget
                            title="Market Overview"
                            scriptUrl={`${scriptUrl}market-overview.js`}
                            config={MARKET_OVERVIEW_WIDGET_CONFIG}
                            className="custom-chart"
                            height={600}
                        />
                    </div>
                    <div className="md-col-span xl:col-span-2">
                        <TradingViewWidget
                            title="Stock Heatmap"
                            scriptUrl={`${scriptUrl}stock-heatmap.js`}
                            config={HEATMAP_WIDGET_CONFIG}
                            height={600}
                        />
                    </div>
                </section>
                <section className="grid w-full gap-8 home-section">
                    <div className="h-full md:col-span-1 xl:col-span-1">
                        <TradingViewWidget
                            scriptUrl={`${scriptUrl}timeline.js`}
                            config={TOP_STORIES_WIDGET_CONFIG}
                            height={600}
                        />
                    </div>
                    <div className="h-full md:col-span-1 xl:col-span-2">
                        <TradingViewWidget
                            scriptUrl={`${scriptUrl}market-quotes.js`}
                            config={MARKET_DATA_WIDGET_CONFIG}
                            height={600}
                        />
                    </div>
                </section>
            </div>
        </>
    )
}

const Home = () => <DashboardContent />;

export default Home;