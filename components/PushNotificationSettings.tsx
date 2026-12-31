'use client';

import { useEffect, useState } from 'react';
import { BellRing } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
    getPushNotificationPublicKey,
    hasSavedPushSubscription,
    removePushSubscription,
    savePushSubscription,
} from '@/lib/actions/push-subscription.actions';

type Props = { open: boolean; onOpenChange: (open: boolean) => void };
type Status = 'loading' | 'unconfigured' | 'unsupported' | 'enabled' | 'disabled' | 'saving' | 'error';

const decodeVapidKey = (key: string) => {
    const padded = key.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - key.length % 4) % 4);
    const decoded = window.atob(padded);
    const bytes = new Uint8Array(decoded.length);
    for (let index = 0; index < decoded.length; index++) bytes[index] = decoded.charCodeAt(index);
    return bytes;
};

const PushNotificationSettings = ({ open, onOpenChange }: Props) => {
    const [status, setStatus] = useState<Status>('loading');
    const [publicKey, setPublicKey] = useState<string | null>(null);
    const [subscription, setSubscription] = useState<PushSubscription | null>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!open) return;
        let mounted = true;

        void (async () => {
            if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
                if (mounted) setStatus('unsupported');
                return;
            }
            try {
                const key = await getPushNotificationPublicKey();
                if (!mounted) return;
                setPublicKey(key);
                if (!key) {
                    setStatus('unconfigured');
                    return;
                }
                await navigator.serviceWorker.register('/push-sw.js');
                const registration = await navigator.serviceWorker.ready;
                const current = await registration.pushManager.getSubscription();
                if (!mounted) return;
                setSubscription(current);
                const saved = current ? await hasSavedPushSubscription(current.endpoint) : false;
                if (mounted) setStatus(saved ? 'enabled' : 'disabled');
            } catch {
                if (mounted) {
                    setStatus('error');
                    setError('Could not check notification settings. Reload the page and try again.');
                }
            }
        })();

        return () => { mounted = false; };
    }, [open]);

    const enable = async () => {
        if (!publicKey) return setStatus('unconfigured');
        setStatus('saving');
        setError('');
        let current = subscription;
        let createdHere = false;
        try {
            const permission = await Notification.requestPermission();
            if (permission !== 'granted') {
                setStatus('disabled');
                setError(permission === 'denied'
                    ? 'Notifications are blocked. Allow them in your browser’s site settings, then try again.'
                    : 'Notification permission was not granted.');
                return;
            }
            await navigator.serviceWorker.register('/push-sw.js');
            const registration = await navigator.serviceWorker.ready;
            current = await registration.pushManager.getSubscription();
            if (!current) {
                current = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeVapidKey(publicKey) });
                createdHere = true;
            }
            const result = await savePushSubscription(current.toJSON());
            if (!result.success) {
                if (createdHere) await current.unsubscribe();
                setStatus('disabled');
                setError(result.error ?? 'Could not save this device subscription.');
                return;
            }
            setSubscription(current);
            setStatus('enabled');
        } catch {
            if (createdHere && current) await current.unsubscribe().catch(() => false);
            setStatus('error');
            setError('Could not enable push notifications. Check browser permission and try again.');
        }
    };

    const disable = async () => {
        if (!subscription) return setStatus('disabled');
        setStatus('saving');
        setError('');
        try {
            const result = await removePushSubscription(subscription.endpoint);
            if (!result.success) {
                setStatus('enabled');
                setError(result.error ?? 'Could not remove this device subscription.');
                return;
            }
            await subscription.unsubscribe();
            setSubscription(null);
            setStatus('disabled');
        } catch {
            setStatus('enabled');
            setError('Could not disable this device. Please try again.');
        }
    };

    const busy = status === 'loading' || status === 'saving';
    const statusText: Record<Status, string> = {
        loading: 'Checking this device…',
        unconfigured: 'Push is not configured on this deployment yet. Email alerts are unaffected.',
        unsupported: 'This browser does not support web push notifications.',
        enabled: 'Push notifications are enabled for this device.',
        disabled: 'Push notifications are off for this device.',
        saving: 'Updating this device…',
        error: 'Notification settings could not be loaded.',
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><BellRing aria-hidden="true" /> Stock alert notifications</DialogTitle>
                    <DialogDescription>Push notifications are messages your browser can show even when Signalist is closed. When a price or volume alert is reached, Signalist can send a short alert to this device; email alerts keep working too.</DialogDescription>
                </DialogHeader>
                <div className="space-y-3 text-sm text-gray-300">
                    <p>Your browser asks permission and creates a device subscription. Signalist stores that subscription on your account so its alert service knows where to send messages. You can turn it off here or in browser site settings.</p>
                    <p>Push requires HTTPS. On iPhone or iPad, add Signalist to your Home Screen first; desktop Chrome, Edge, and Firefox can use browser notifications directly.</p>
                    <p aria-live="polite" className="rounded-lg border border-white/10 bg-white/5 p-3">{statusText[status]}</p>
                    {error && <p role="alert" className="text-red-300">{error}</p>}
                </div>
                <DialogFooter>
                    {status === 'enabled' && <Button type="button" variant="outline" disabled={busy} onClick={() => void disable()}>Turn off on this device</Button>}
                    {status === 'disabled' && <Button type="button" disabled={busy} onClick={() => void enable()}>Enable push notifications</Button>}
                    {status === 'error' && publicKey && <Button type="button" disabled={busy} onClick={() => void enable()}>Try again</Button>}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default PushNotificationSettings;