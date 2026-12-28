import Link from 'next/link';

type DashboardOverviewProps = {
    watchlist: Array<{ symbol: string; company: string; note: string; addedAt: string }>;
    news: MarketNewsArticle[];
};

const DashboardOverview = ({ watchlist, news }: DashboardOverviewProps) => (
    <section className="mb-10 grid gap-6 xl:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-white/5 p-5">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <h2 className="text-xl font-semibold text-gray-100">Your watchlist</h2>
                    <p className="mt-1 text-sm text-gray-400">Stocks you’re following.</p>
                </div>
                <Link href="/watchlist" className="text-sm text-yellow-400 hover:underline">View all</Link>
            </div>
            {watchlist.length === 0 ? (
                <div className="mt-5 rounded-lg border border-white/10 p-4 text-sm text-gray-400">
                    Your watchlist is empty. <Link href="/search" className="text-yellow-400 hover:underline">Search for a stock</Link> to get started.
                </div>
            ) : (
                <ul className="mt-4 divide-y divide-white/10">
                    {watchlist.slice(0, 5).map((stock) => (
                        <li key={stock.symbol} className="py-3 first:pt-0 last:pb-0">
                            <Link href={`/stocks/${encodeURIComponent(stock.symbol)}`} className="flex items-center justify-between gap-3 hover:text-yellow-400">
                                <span className="truncate font-medium text-gray-100">{stock.company}</span>
                                <span className="shrink-0 text-sm text-gray-400">{stock.symbol}</span>
                            </Link>
                            {stock.note && <p className="mt-1 truncate text-xs text-gray-500">{stock.note}</p>}
                        </li>
                    ))}
                </ul>
            )}
        </div>

        <div className="rounded-xl border border-white/10 bg-white/5 p-5">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <h2 className="text-xl font-semibold text-gray-100">Market news</h2>
                    <p className="mt-1 text-sm text-gray-400">Recent headlines from Finnhub.</p>
                </div>
            </div>
            {news.length === 0 ? (
                <p className="mt-5 rounded-lg border border-white/10 p-4 text-sm text-gray-400">Market news is temporarily unavailable.</p>
            ) : (
                <ul className="mt-4 divide-y divide-white/10">
                    {news.slice(0, 4).map((article) => (
                        <li key={article.id} className="py-3 first:pt-0 last:pb-0">
                            <a href={article.url} target="_blank" rel="noreferrer" className="font-medium text-gray-100 hover:text-yellow-400">
                                {article.headline}
                            </a>
                            <p className="mt-1 text-xs text-gray-500">{article.source} · {new Date(article.datetime * 1000).toLocaleDateString()}</p>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    </section>
);

export default DashboardOverview;