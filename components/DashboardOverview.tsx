import Link from 'next/link';
import EmptyState from '@/components/ui/empty-state';
import SectionCard from '@/components/ui/section-card';

export const DashboardWatchlistOverview = ({ watchlist }: {
    watchlist: Array<{ symbol: string; company: string; note: string; addedAt: string }>;
}) => (
    <SectionCard title="Your watchlist" description="Stocks you’re following." action={<Link href="/watchlist" className="text-sm text-yellow-400 hover:underline">View all</Link>}>
        {watchlist.length === 0 ? (
            <EmptyState title="Your watchlist is empty." action={<Link href="/search" className="text-yellow-400 hover:underline">Search for a stock to get started.</Link>} />
        ) : (
            <ul className="divide-y divide-white/10">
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
    </SectionCard>
);

export const DashboardNewsOverview = ({ news }: { news: MarketNewsArticle[] }) => (
    <SectionCard title="Market news" description="Recent headlines from Finnhub.">
        {news.length === 0 ? (
            <EmptyState title="No recent market headlines were returned." />
        ) : (
            <ul className="divide-y divide-white/10">
                {news.slice(0, 4).map((article) => (
                    <li key={article.id} className="py-3 first:pt-0 last:pb-0">
                        <a href={article.url} target="_blank" rel="noreferrer" className="font-medium text-gray-100 hover:text-yellow-400">
                            {article.headline}
                        </a>
                        <p className="mt-1 text-xs text-gray-500">{article.source} · {new Date(article.datetime * 1000).toLocaleDateString('en-US', { timeZone: 'UTC' })}</p>
                    </li>
                ))}
            </ul>
        )}
    </SectionCard>
);