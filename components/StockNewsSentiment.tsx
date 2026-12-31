import SectionCard from '@/components/ui/section-card';
import EmptyState from '@/components/ui/empty-state';

type StockNewsSentimentProps = {
    sentiment: { bullishPercent?: number; bearishPercent?: number } | null;
};

const StockNewsSentiment = ({ sentiment }: StockNewsSentimentProps) => {
    if (!sentiment || (sentiment.bullishPercent == null && sentiment.bearishPercent == null)) {
        return (
            <SectionCard title="News sentiment" description="Finnhub's aggregate sentiment signal for recent company news.">
                <EmptyState title="Sentiment data is unavailable for this symbol or Finnhub plan." description="This provider endpoint may require premium access; other company data remains available." />
            </SectionCard>
        );
    }

    const bullish = sentiment.bullishPercent;
    const bearish = sentiment.bearishPercent;
    const spread = bullish != null && bearish != null ? bullish - bearish : null;
    const label = spread == null ? 'Partial data' : spread > 0.1 ? 'Bullish tilt' : spread < -0.1 ? 'Bearish tilt' : 'Mixed';

    return (
        <SectionCard title="News sentiment" description="Provider-calculated sentiment from recent company news; not investment advice.">
            <div className="grid gap-4 sm:grid-cols-3">
                <div><p className="text-sm text-gray-400">Overall signal</p><p className="mt-1 text-xl font-semibold text-gray-100">{label}</p></div>
                <div><p className="text-sm text-gray-400">Bullish share</p><p className="mt-1 text-xl font-semibold text-emerald-300">{bullish == null ? 'Unavailable' : `${(bullish * 100).toFixed(1)}%`}</p></div>
                <div><p className="text-sm text-gray-400">Bearish share</p><p className="mt-1 text-xl font-semibold text-red-300">{bearish == null ? 'Unavailable' : `${(bearish * 100).toFixed(1)}%`}</p></div>
            </div>
            <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-white/10" aria-label={`News sentiment: ${label}`}>
                {bullish != null && <span className="bg-emerald-400" style={{ width: `${bullish * 100}%` }} />}
                {bearish != null && <span className="bg-red-400" style={{ width: `${bearish * 100}%` }} />}
            </div>
        </SectionCard>
    );
};

export default StockNewsSentiment;