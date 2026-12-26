import { Suspense } from 'react';
import { connection } from 'next/server';
import TradingViewWidget from "@/components/TradingViewWidget";
import DashboardOverview from '@/components/DashboardOverview';
import { getNews } from '@/lib/actions/finnhub.actions';
import { getWatchlistItems } from '@/lib/actions/watchlist.actions';
import {
    HEATMAP_WIDGET_CONFIG,
    MARKET_DATA_WIDGET_CONFIG,
    MARKET_OVERVIEW_WIDGET_CONFIG,
    TOP_STORIES_WIDGET_CONFIG
} from "@/lib/constants";

const DashboardContent = async () => {
    await connection();
    const scriptUrl = `https://s3.tradingview.com/external-embedding/embed-widget-`;
    const [watchlist, news] = await Promise.all([
        getWatchlistItems().catch(() => []),
        getNews().catch(() => []),
    ]);

    return (
        <>
            <DashboardOverview watchlist={watchlist} news={news} />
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

const Home = () => (
    <Suspense fallback={<div className="py-10 text-gray-400" aria-busy="true">Loading your dashboard…</div>}>
        <DashboardContent />
    </Suspense>
);

export default Home;