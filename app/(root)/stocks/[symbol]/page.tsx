import { Suspense } from 'react';
import { connection } from 'next/server';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isValidFinnhubSymbol } from '@/lib/finnhub/validation';
import { getStockDetails } from '@/lib/actions/finnhub.actions';
import { getCurrentWatchlistSymbols } from '@/lib/actions/watchlist.actions';
import { getPriceAlerts } from '@/lib/actions/alert.actions';
import { getVolumeAlerts } from '@/lib/actions/volume-alert.actions';
import TradingViewWidget from '@/components/TradingViewWidget';
import WatchlistButton from '@/components/WatchlistButton';
import CopyTickerButton from '@/components/CopyTickerButton';
import StockAlertManager from '@/components/StockAlertManager';
import VolumeAlertManager from '@/components/VolumeAlertManager';
import StockNewsSentiment from '@/components/StockNewsSentiment';
import EmptyState from '@/components/ui/empty-state';
import SectionHeading from '@/components/ui/section-heading';
import {
    CANDLE_CHART_WIDGET_CONFIG,
    COMPANY_FINANCIALS_WIDGET_CONFIG,
    COMPANY_PROFILE_WIDGET_CONFIG,
} from '@/lib/constants';
import { formatMarketCapValue, formatPrice } from '@/lib/utils';

const StockDetailsContent = async ({ params, searchParams }: StockDetailsPageProps) => {
    await connection();
    const { symbol: routeSymbol } = await params;
    const { from } = await searchParams;
    const symbol = routeSymbol.trim().toUpperCase();
    if (!isValidFinnhubSymbol(symbol)) notFound();
    const [details, watchlistSymbols, alerts, volumeAlerts] = await Promise.all([
        getStockDetails(symbol),
        getCurrentWatchlistSymbols(),
        getPriceAlerts(symbol),
        getVolumeAlerts(symbol),
    ]);
    if (!details.profile && !details.hasProviderErrors) notFound();
    const company = details.profile?.name || symbol;
    const quote = details.quote;
    const metrics = details.metrics;
    const priceChange = quote?.dp;
    const backLink = from === 'watchlist'
        ? { href: '/watchlist', label: '← Back to watchlist' }
        : from === 'search'
            ? { href: '/search', label: '← Back to search' }
            : { href: '/', label: '← Back to dashboard' };

    return (
        <section className="space-y-8">
            <Link href={backLink.href} className="text-sm text-yellow-400 hover:underline">{backLink.label}</Link>

            <SectionHeading
                eyebrow={symbol}
                title={company}
                description={[details.profile?.exchange, details.profile?.country, details.profile?.currency].filter(Boolean).join(' · ') || 'Company information'}
                action={
                    <div className="flex flex-wrap gap-2">
                        <CopyTickerButton key={symbol} symbol={symbol} />
                        <WatchlistButton key={`${symbol}-${watchlistSymbols.includes(symbol)}`} symbol={symbol} company={company} isInWatchlist={watchlistSymbols.includes(symbol)} />
                    </div>
                }
            />

            {details.failedDataSections.length > 0 && (
                <aside role="status" className="rounded-lg border border-amber-400/20 bg-amber-400/5 px-4 py-3 text-sm text-amber-100">
                    Some Finnhub data could not be loaded: {details.failedDataSections.join(', ')}. The remaining information is still available.
                </aside>
            )}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border border-white/10 bg-white/5 p-5">
                    <p className="text-sm text-gray-400">Current price</p>
                    <p className="mt-2 text-2xl font-semibold text-gray-100">{quote?.c ? formatPrice(quote.c) : 'N/A'}</p>
                    <p className={`mt-1 text-sm ${priceChange && priceChange > 0 ? 'text-emerald-400' : priceChange && priceChange < 0 ? 'text-red-400' : 'text-gray-400'}`}>
                        {quote?.d != null && quote.dp != null ? `${quote.d >= 0 ? '+' : ''}${formatPrice(quote.d)} (${quote.dp >= 0 ? '+' : ''}${quote.dp.toFixed(2)}%) today` : 'Change unavailable'}
                    </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-5">
                    <p className="text-sm text-gray-400">Previous close</p>
                    <p className="mt-2 text-2xl font-semibold text-gray-100">{quote?.pc ? formatPrice(quote.pc) : 'N/A'}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-5">
                    <p className="text-sm text-gray-400">Market capitalization</p>
                    <p className="mt-2 text-2xl font-semibold text-gray-100">
                        {details.profile?.marketCapitalization
                            ? formatMarketCapValue(details.profile.marketCapitalization * 1_000_000)
                            : 'N/A'}
                    </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-5">
                    <p className="text-sm text-gray-400">P/E ratio</p>
                    <p className="mt-2 text-2xl font-semibold text-gray-100">
                        {Number.isFinite(metrics.peTTM) ? metrics.peTTM.toFixed(2) : 'N/A'}
                    </p>
                </div>
            </div>

            <StockAlertManager symbol={symbol} company={company} initialAlerts={alerts} />
            <VolumeAlertManager symbol={symbol} company={company} initialAlerts={volumeAlerts} />

            <div className="space-y-8">
                <TradingViewWidget
                    title="Price chart"
                    scriptUrl="https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js"
                    config={{ ...CANDLE_CHART_WIDGET_CONFIG(symbol), height: 600 }}
                    height={600}
                />

                <div className="grid gap-8 xl:grid-cols-2">
                    <TradingViewWidget
                        title="Company profile"
                        scriptUrl="https://s3.tradingview.com/external-embedding/embed-widget-symbol-profile.js"
                        config={COMPANY_PROFILE_WIDGET_CONFIG(symbol)}
                        height={440}
                    />
                    <TradingViewWidget
                        title="Financials"
                        scriptUrl="https://s3.tradingview.com/external-embedding/embed-widget-financials.js"
                        config={COMPANY_FINANCIALS_WIDGET_CONFIG(symbol)}
                        height={464}
                    />
                </div>

            </div>

            <section className="space-y-4">
                <div>
                    <h2 className="text-2xl font-semibold text-gray-100">Related news</h2>
                    <p className="mt-1 text-sm text-gray-400">Recent headlines connected to {company}.</p>
                </div>
                {details.news.length === 0 ? (
                    <EmptyState title="No recent news is available." className="bg-white/5 p-5" />
                ) : (
                    <div className="grid gap-3">
                        {details.news.map((article) => (
                            <a
                                key={article.id}
                                href={article.url}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-xl border border-white/10 bg-white/5 p-5 transition-colors hover:border-yellow-400/40"
                            >
                                <span className="text-xs text-gray-500">{article.source} · {new Date(article.datetime * 1000).toLocaleDateString('en-US', { timeZone: 'UTC' })}</span>
                                <h3 className="mt-2 font-semibold text-gray-100">{article.headline}</h3>
                                <p className="mt-2 text-sm leading-6 text-gray-400">{article.summary}</p>
                            </a>
                        ))}
                    </div>
                )}
            </section>
            <StockNewsSentiment sentiment={details.sentiment} />
        </section>
    );
};

const StockDetailsPage = ({ params, searchParams }: StockDetailsPageProps) => (
    <Suspense fallback={<EmptyState title="Loading company information…" className="animate-pulse bg-white/5" />}>
        <StockDetailsContent params={params} searchParams={searchParams} />
    </Suspense>
);

export default StockDetailsPage;