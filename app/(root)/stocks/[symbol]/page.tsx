import Link from 'next/link';
import { getStockDetails } from '@/lib/actions/finnhub.actions';
import { getCurrentWatchlistSymbols } from '@/lib/actions/watchlist.actions';
import { getPriceAlerts } from '@/lib/actions/alert.actions';
import TradingViewWidget from '@/components/TradingViewWidget';
import WatchlistButton from '@/components/WatchlistButton';
import StockAlertManager from '@/components/StockAlertManager';
import {
    CANDLE_CHART_WIDGET_CONFIG,
    COMPANY_FINANCIALS_WIDGET_CONFIG,
    COMPANY_PROFILE_WIDGET_CONFIG,
    TECHNICAL_ANALYSIS_WIDGET_CONFIG,
} from '@/lib/constants';
import { formatMarketCapValue, formatPrice } from '@/lib/utils';

const StockDetailsPage = async ({ params }: StockDetailsPageProps) => {
    const { symbol: routeSymbol } = await params;
    const symbol = routeSymbol.trim().toUpperCase();
    const [details, watchlistSymbols, alerts] = await Promise.all([
        getStockDetails(symbol),
        getCurrentWatchlistSymbols(),
        getPriceAlerts(symbol),
    ]);
    const company = details.profile?.name || symbol;
    const quote = details.quote;
    const metrics = details.metrics;
    const priceChange = quote?.dp;

    return (
        <section className="space-y-8">
            <Link href="/search" className="text-sm text-yellow-400 hover:underline">← Back to search</Link>

            <div className="flex flex-wrap items-start justify-between gap-5">
                <div>
                    <p className="text-sm font-medium uppercase tracking-[0.2em] text-yellow-400">{symbol}</p>
                    <h1 className="mt-2 text-3xl font-semibold text-gray-100">{company}</h1>
                    <p className="mt-2 text-sm text-gray-400">
                        {[details.profile?.exchange, details.profile?.country, details.profile?.currency].filter(Boolean).join(' · ') || 'Company information'}
                    </p>
                </div>
                <WatchlistButton
                    symbol={symbol}
                    company={company}
                    isInWatchlist={watchlistSymbols.includes(symbol)}
                />
            </div>

            {details.hasProviderErrors && (
                <p role="status" className="rounded-lg border border-yellow-400/20 bg-yellow-400/5 p-4 text-sm text-yellow-200">
                    Some market data could not be loaded from Finnhub. Available company and chart information is still shown.
                </p>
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

                <TradingViewWidget
                    title="Technical analysis"
                    scriptUrl="https://s3.tradingview.com/external-embedding/embed-widget-technical-analysis.js"
                    config={TECHNICAL_ANALYSIS_WIDGET_CONFIG(symbol)}
                    height={400}
                />
            </div>

            <section className="space-y-4">
                <div>
                    <h2 className="text-2xl font-semibold text-gray-100">Related news</h2>
                    <p className="mt-1 text-sm text-gray-400">Recent headlines connected to {company}.</p>
                </div>
                {details.news.length === 0 ? (
                    <p className="rounded-xl border border-white/10 bg-white/5 p-5 text-gray-400">No recent news is available.</p>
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
                                <span className="text-xs text-gray-500">{article.source} · {new Date(article.datetime * 1000).toLocaleDateString()}</span>
                                <h3 className="mt-2 font-semibold text-gray-100">{article.headline}</h3>
                                <p className="mt-2 text-sm leading-6 text-gray-400">{article.summary}</p>
                            </a>
                        ))}
                    </div>
                )}
            </section>
        </section>
    );
};

export default StockDetailsPage;