import { Suspense } from 'react';
import { connection } from 'next/server';
import { getEarningsCalendar } from '@/lib/actions/finnhub.actions';
import EmptyState from '@/components/ui/empty-state';
import ErrorState from '@/components/ui/error-state';
import SectionCard from '@/components/ui/section-card';
import SectionHeading from '@/components/ui/section-heading';

const formatEstimate = (value: number | null, kind: 'eps' | 'revenue') => {
    if (value === null) return 'Pending';
    if (kind === 'revenue') return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(value);
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
};

const EarningsContent = async () => {
    await connection();
    const { events, unavailable } = await getEarningsCalendar();

    return (
        <section className="space-y-8">
            <SectionHeading
                eyebrow="Upcoming events"
                title="Earnings calendar"
                description="Scheduled earnings releases for the next 30 days, supplied by Finnhub."
            />
            <SectionCard title="Upcoming earnings" description="Release timing and analyst estimates may change; verify important dates with the company.">
                {unavailable ? (
                    <ErrorState title="The earnings calendar is currently unavailable." description="This may be a temporary connection or provider issue. Please try again later." />
                ) : events.length === 0 ? (
                    <EmptyState title="No earnings releases were returned for this period." />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[760px] text-left text-sm">
                            <thead className="text-gray-400"><tr>
                                <th className="pb-3 font-medium">Date</th>
                                <th className="pb-3 font-medium">Symbol</th>
                                <th className="pb-3 font-medium">Timing</th>
                                <th className="pb-3 font-medium">EPS estimate</th>
                                <th className="pb-3 font-medium">Revenue estimate</th>
                            </tr></thead>
                            <tbody className="divide-y divide-white/10">
                                {events.map((event) => (
                                    <tr key={`${event.date}-${event.symbol}`}>
                                        <td className="py-3 text-gray-300">{new Date(`${event.date}T00:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' })}</td>
                                        <td className="py-3 font-semibold text-gray-100">{event.symbol}</td>
                                        <td className="py-3 uppercase text-gray-300">{event.hour || 'TBD'}</td>
                                        <td className="py-3 text-gray-300">{formatEstimate(event.epsEstimate, 'eps')}</td>
                                        <td className="py-3 text-gray-300">{formatEstimate(event.revenueEstimate, 'revenue')}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </SectionCard>
        </section>
    );
};

const EarningsPage = () => (
    <Suspense fallback={<EmptyState title="Loading earnings calendar…" className="animate-pulse bg-white/5" />}>
        <EarningsContent />
    </Suspense>
);

export default EarningsPage;