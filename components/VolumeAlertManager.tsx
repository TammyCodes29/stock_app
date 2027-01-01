'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { BellPlus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createVolumeAlert, deleteVolumeAlert, getVolumeAlerts } from '@/lib/actions/volume-alert.actions';

type VolumeAlertView = {
    id: string;
    symbol: string;
    company: string;
    thresholdMultiplier: number;
    active: boolean;
    deliveryStatus: 'pending' | 'claimed' | 'sending' | 'sent' | 'skipped' | 'failed' | 'unknown';
    currentVolume: number | null;
    averageVolume: number | null;
};

const formatVolume = (value: number) => Math.round(value).toLocaleString('en-US');

const VolumeAlertManager = ({ symbol, company, initialAlerts }: {
    symbol: string;
    company: string;
    initialAlerts: VolumeAlertView[];
}) => {
    const [alerts, setAlerts] = useState(initialAlerts);
    const [multiplier, setMultiplier] = useState('2');
    const [isSaving, setIsSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const hasProcessingDelivery = alerts.some((alert) => alert.deliveryStatus === 'claimed' || alert.deliveryStatus === 'sending');

    useEffect(() => {
        if (!hasProcessingDelivery) return;

        let isMounted = true;
        const interval = window.setInterval(() => {
            void getVolumeAlerts(symbol).then((latestAlerts) => {
                if (isMounted) setAlerts(latestAlerts);
            }).catch(() => undefined);
        }, 15_000);

        return () => {
            isMounted = false;
            window.clearInterval(interval);
        };
    }, [hasProcessingDelivery, symbol]);

    const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setIsSaving(true);
        try {
            const result = await createVolumeAlert({ symbol, company, thresholdMultiplier: multiplier });
            if (!result.success || !('alert' in result) || !result.alert) {
                toast.error('error' in result ? result.error : 'The volume alert was not returned after saving.');
                return;
            }
            const createdAlert = result.alert;
            setAlerts((current) => [createdAlert, ...current]);
            toast.success('Volume alert created');
        } catch {
            toast.error('The volume alert could not be saved. Please try again.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        setDeletingId(id);
        try {
            const result = await deleteVolumeAlert(id);
            if (!result.success) {
                toast.error(result.error);
                return;
            }
            setAlerts((current) => current.filter((alert) => alert.id !== id));
            toast.success('Volume alert deleted');
        } catch {
            toast.error('The volume alert could not be deleted. Please try again.');
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <section className="space-y-4 rounded-xl border border-white/10 bg-white/5 p-5">
            <div>
                <h2 className="text-xl font-semibold text-gray-100">Volume spike alerts</h2>
                <p className="mt-1 text-sm text-gray-400">Email once when a session’s volume reaches your chosen multiple of its previous 20-session average.</p>
            </div>
            <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-3">
                <label className="space-y-2">
                    <span className="block text-sm font-medium text-gray-200">Volume multiple</span>
                    <Input type="number" min="1.01" max="100" step="0.01" required value={multiplier} onChange={(event) => setMultiplier(event.target.value)} className="w-36" />
                </label>
                <Button type="submit" disabled={isSaving}><BellPlus />{isSaving ? 'Creating…' : 'Create volume alert'}</Button>
            </form>
            {alerts.length === 0 ? (
                <p className="text-sm text-gray-400">No volume alerts for {symbol}.</p>
            ) : (
                <ul className="divide-y divide-white/10">
                    {alerts.map((alert) => (
                        <li key={alert.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                            <div>
                                <p className="font-medium text-gray-100">{alert.symbol} volume ≥ {alert.thresholdMultiplier.toFixed(1)}× average</p>
                                <p className="mt-1 text-sm text-gray-400">
                                    {alert.active ? 'Monitoring' : alert.deliveryStatus === 'sent' ? 'Triggered · Email sent' : alert.deliveryStatus === 'skipped' ? 'Triggered · Email skipped because email notifications are off' : alert.deliveryStatus === 'failed' ? 'Triggered · Email failed or outcome is unknown; not automatically retried' : alert.deliveryStatus === 'unknown' ? 'Triggered · Legacy delivery status unavailable' : alert.deliveryStatus === 'claimed' || alert.deliveryStatus === 'sending' ? 'Triggered · Email delivery in progress' : 'Triggered'}
                                    {alert.currentVolume != null && alert.averageVolume != null ? ` · ${formatVolume(alert.currentVolume)} vs ${formatVolume(alert.averageVolume)} shares` : ''}
                                </p>
                            </div>
                            <Button type="button" variant="ghost" size="icon" aria-label={`Delete volume alert for ${symbol}`} disabled={deletingId === alert.id || alert.deliveryStatus === 'claimed' || alert.deliveryStatus === 'sending'} onClick={() => void handleDelete(alert.id)}>
                                <Trash2 />
                            </Button>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
};

export default VolumeAlertManager;