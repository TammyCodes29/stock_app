import { Suspense } from 'react';
import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { getAdminDashboardData } from '@/lib/actions/admin.actions';
import EmptyState from '@/components/ui/empty-state';
import ErrorState from '@/components/ui/error-state';
import SectionCard from '@/components/ui/section-card';
import SectionHeading from '@/components/ui/section-heading';

const AdminContent = async () => {
    await connection();
    let data: Awaited<ReturnType<typeof getAdminDashboardData>>;
    try {
        data = await getAdminDashboardData();
    } catch {
        return <ErrorState title="The operations dashboard could not load." description="Check the database connection and try again." />;
    }
    if (!data.authorized) redirect('/');

    return (
        <section className="space-y-8">
            <SectionHeading
                eyebrow="Restricted operations"
                title="Admin dashboard"
                description="Read-only account, watchlist, and alert delivery overview."
            />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                    ['Registered users', data.counts.users],
                    ['Watchlist entries', data.counts.watchlistItems],
                    ['Price alerts', data.counts.priceAlerts],
                    ['Volume alerts', data.counts.volumeAlerts],
                ].map(([label, count]) => (
                    <div key={label} className="rounded-xl border border-white/10 bg-white/5 p-5">
                        <p className="text-sm text-gray-400">{label}</p>
                        <p className="mt-2 text-3xl font-semibold text-gray-100">{count}</p>
                    </div>
                ))}
            </div>
            <SectionCard title="Recent alert activity" description="Only alert type, symbol, state, and creation time are shown.">
                {data.recentActivity.length === 0 ? (
                    <EmptyState title="No alerts have been created yet." />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[560px] text-left text-sm">
                            <thead className="text-gray-400"><tr>
                                <th className="pb-3 font-medium">Type</th>
                                <th className="pb-3 font-medium">Symbol</th>
                                <th className="pb-3 font-medium">Delivery</th>
                                <th className="pb-3 font-medium">Created</th>
                            </tr></thead>
                            <tbody className="divide-y divide-white/10">
                                {data.recentActivity.map((activity) => (
                                    <tr key={`${activity.kind}-${activity.id}`}>
                                        <td className="py-3 text-gray-300">{activity.kind}</td>
                                        <td className="py-3 font-medium text-gray-100">{activity.symbol}</td>
                                        <td className="py-3 capitalize text-gray-300">{activity.status}</td>
                                        <td className="py-3 text-gray-400">{new Date(activity.createdAt).toLocaleString('en-US', { timeZone: 'UTC' })} UTC</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </SectionCard>
            <p className="text-xs text-gray-500">Access requires a verified account on the server-side ADMIN_EMAILS allowlist. This page does not expose account emails or credentials.</p>
        </section>
    );
};

const AdminPage = () => (
    <Suspense fallback={<EmptyState title="Loading operations overview…" className="animate-pulse bg-white/5" />}>
        <AdminContent />
    </Suspense>
);

export default AdminPage;