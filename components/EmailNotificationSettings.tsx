'use client';

import { useEffect, useState } from 'react';
import { Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { getEmailPreferences, updateEmailPreferences } from '@/lib/actions/email-preferences.actions';
import {
    DEFAULT_EMAIL_NOTIFICATION_PREFERENCES,
    EMAIL_NOTIFICATION_CATEGORIES,
    EMAIL_NOTIFICATION_LABELS,
    type EmailNotificationPreferences,
} from '@/lib/email/preferences-types';

type Props = { open: boolean; onOpenChange: (open: boolean) => void };
type Status = 'loading' | 'ready' | 'saving' | 'saved' | 'error';

const EmailNotificationSettings = ({ open, onOpenChange }: Props) => {
    const [preferences, setPreferences] = useState<EmailNotificationPreferences>(DEFAULT_EMAIL_NOTIFICATION_PREFERENCES);
    const [status, setStatus] = useState<Status>('loading');
    const [error, setError] = useState('');

    useEffect(() => {
        if (!open) return;
        let mounted = true;

        void getEmailPreferences().then((result) => {
            if (!mounted) return;
            if (!result.success) {
                setStatus('error');
                setError(result.error);
                return;
            }
            setPreferences(result.preferences);
            setStatus('ready');
        }).catch(() => {
            if (!mounted) return;
            setStatus('error');
            setError('Email preferences could not be loaded. Please try again.');
        });

        return () => { mounted = false; };
    }, [open]);

    const save = async () => {
        setStatus('saving');
        setError('');
        try {
            const result = await updateEmailPreferences(preferences);
            if (!result.success) {
                setStatus('ready');
                setError(result.error);
                return;
            }
            setStatus('saved');
        } catch {
            setStatus('ready');
            setError('Email preferences could not be saved. Please try again.');
        }
    };

    const busy = status === 'loading' || status === 'saving';

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="border border-gray-700 bg-[#111a31] text-gray-200">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Mail aria-hidden="true" /> Email notification settings</DialogTitle>
                    <DialogDescription>Choose which recurring Signalist emails you want to receive.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                    {EMAIL_NOTIFICATION_CATEGORIES.map((category) => (
                        <label key={category} className="flex cursor-pointer items-start gap-3 rounded-lg border border-white/10 bg-white/5 p-3">
                            <input
                                type="checkbox"
                                checked={preferences[category]}
                                disabled={status === 'loading' || status === 'saving' || status === 'error'}
                                onChange={(event) => {
                                    setPreferences((current) => ({ ...current, [category]: event.target.checked }));
                                    setStatus('ready');
                                }}
                                className="mt-1 size-4 accent-yellow-400"
                            />
                            <span>
                                <span className="block text-sm font-medium text-gray-100">{EMAIL_NOTIFICATION_LABELS[category]}</span>
                                <span className="mt-1 block text-xs text-gray-400">
                                    {category === 'dailyNews'
                                        ? 'A daily email with market headlines and a summary.'
                                        : category === 'priceAlerts'
                                            ? 'An email when one of your saved price alerts is reached.'
                                            : 'An email when one of your saved volume alerts is reached.'}
                                </span>
                            </span>
                        </label>
                    ))}
                    <p className="text-xs text-gray-400">Account and security emails, such as verification messages, are not affected. Browser push notifications have separate settings.</p>
                    {status === 'loading' && <p role="status" className="text-sm text-gray-400">Loading preferences…</p>}
                    {status === 'saved' && <p role="status" className="text-sm text-emerald-300">Email preferences saved.</p>}
                    {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
                </div>
                <DialogFooter>
                    <Button type="button" disabled={busy || status === 'error'} onClick={() => void save()}>
                        {status === 'saving' ? 'Saving…' : 'Save preferences'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default EmailNotificationSettings;