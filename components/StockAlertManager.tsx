'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { BellPlus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { createPriceAlert, deletePriceAlert, getPriceAlerts } from '@/lib/actions/alert.actions';
import { formatPrice } from '@/lib/utils';

type StockAlertManagerProps = {
    symbol: string;
    company: string;
    initialAlerts: Alert[];
};

const StockAlertManager = ({ symbol, company, initialAlerts }: StockAlertManagerProps) => {
    const [alerts, setAlerts] = useState(initialAlerts);
    const [isOpen, setIsOpen] = useState(false);
    const [alertType, setAlertType] = useState<'upper' | 'lower'>('upper');
    const [threshold, setThreshold] = useState('');
    const [alertName, setAlertName] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const hasProcessingDelivery = alerts.some((alert) => alert.deliveryStatus === 'claimed' || alert.deliveryStatus === 'sending');

    useEffect(() => {
        if (!hasProcessingDelivery) return;

        let isMounted = true;
        const interval = window.setInterval(() => {
            void getPriceAlerts(symbol).then((latestAlerts) => {
                if (isMounted) setAlerts(latestAlerts);
            }).catch(() => undefined);
        }, 15_000);

        return () => {
            isMounted = false;
            window.clearInterval(interval);
        };
    }, [hasProcessingDelivery, symbol]);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setIsSaving(true);
        try {
            const result = await createPriceAlert({ symbol, company, alertName, alertType, threshold });
            if (!result.success || !('alert' in result) || !result.alert) {
                toast.error('error' in result ? result.error : 'The price alert was not returned after saving.');
                return;
            }

            const createdAlert = result.alert;
            setAlerts((current) => [createdAlert, ...current]);
            setThreshold('');
            setAlertName('');
            setIsOpen(false);
            toast.success('Price alert created');
        } catch {
            toast.error('The price alert could not be saved. Please try again.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (alertId: string) => {
        setDeletingId(alertId);
        try {
            const result = await deletePriceAlert(alertId);
            if (!result.success) {
                toast.error(result.error);
                return;
            }
            setAlerts((current) => current.filter((alert) => alert.id !== alertId));
            toast.success('Price alert deleted');
        } catch {
            toast.error('The price alert could not be deleted. Please try again.');
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <section className="space-y-4 rounded-xl border border-white/10 bg-white/5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-xl font-semibold text-gray-100">Price alerts</h2>
                    <p className="mt-1 text-sm text-gray-400">Get an email when {symbol} reaches your target.</p>
                </div>
                <Button type="button" onClick={() => setIsOpen(true)} className="gap-2">
                    <BellPlus /> Create alert
                </Button>
            </div>

            {alerts.length === 0 ? (
                <p className="text-sm text-gray-400">You do not have any price alerts for this stock.</p>
            ) : (
                <ul className="divide-y divide-white/10">
                    {alerts.map((alert) => (
                        <li key={alert.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                            <div>
                                <p className="font-medium text-gray-100">{alert.alertName}</p>
                                <p className="mt-1 text-sm text-gray-400">
                                    Price {alert.alertType === 'upper' ? '≥' : '≤'} {formatPrice(alert.threshold)}
                                    {' · '}{alert.active ? 'Active' : alert.deliveryStatus === 'failed'
                                        ? 'Triggered · Email failed or outcome is unknown; not automatically retried'
                                        : alert.deliveryStatus === 'sent'
                                            ? 'Triggered · Email sent'
                                            : alert.deliveryStatus === 'skipped'
                                                ? 'Triggered · Email skipped because email notifications are off'
                                            : alert.deliveryStatus === 'sending' || alert.deliveryStatus === 'claimed'
                                                ? 'Triggered · Email delivery in progress'
                                                : alert.deliveryStatus === 'unknown'
                                                    ? 'Triggered · Legacy delivery status unavailable'
                                                : 'Triggered'}
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={`Delete ${alert.alertName}`}
                                disabled={deletingId === alert.id || alert.deliveryStatus === 'claimed' || alert.deliveryStatus === 'sending'}
                                onClick={() => void handleDelete(alert.id)}
                                className="text-gray-400 hover:text-red-400"
                            >
                                <Trash2 />
                            </Button>
                        </li>
                    ))}
                </ul>
            )}

            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Create a price alert</DialogTitle>
                        <DialogDescription>We’ll check {company} ({symbol}) periodically and email you when the price reaches your target.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <label className="block space-y-2">
                            <span className="text-sm font-medium">Alert name</span>
                            <Input
                                value={alertName}
                                onChange={(event) => setAlertName(event.target.value)}
                                maxLength={80}
                                placeholder={`${symbol} price alert`}
                            />
                        </label>
                        <label className="block space-y-2">
                            <span className="text-sm font-medium">Notify me when the price is</span>
                            <select
                                value={alertType}
                                onChange={(event) => setAlertType(event.target.value as 'upper' | 'lower')}
                                className="h-10 w-full rounded-lg border border-white/15 bg-slate-950 px-3 text-gray-100"
                            >
                                <option value="upper">At or above my target</option>
                                <option value="lower">At or below my target</option>
                            </select>
                        </label>
                        <label className="block space-y-2">
                            <span className="text-sm font-medium">Target price (USD)</span>
                            <Input
                                type="number"
                                min="0.01"
                                max="1000000000"
                                step="0.01"
                                value={threshold}
                                onChange={(event) => setThreshold(event.target.value)}
                                placeholder="e.g. 200.00"
                                required
                            />
                        </label>
                        <Button type="submit" disabled={isSaving || !threshold} className="w-full">
                            {isSaving ? 'Creating alert…' : 'Save alert'}
                        </Button>
                    </form>
                </DialogContent>
            </Dialog>
        </section>
    );
};

export default StockAlertManager;