'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Pencil, X } from 'lucide-react';
import { toast } from 'sonner';
import WatchlistButton from '@/components/WatchlistButton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import EmptyState from '@/components/ui/empty-state';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { removeFromWatchlist, updateWatchlistNote } from '@/lib/actions/watchlist.actions';

type WatchlistTableProps = {
    watchlist: Array<{ symbol: string; company: string; note: string; addedAt: string }>;
};

const WatchlistTable = ({ watchlist: initialWatchlist }: WatchlistTableProps) => {
    const [watchlist, setWatchlist] = useState(initialWatchlist);
    const [editingSymbol, setEditingSymbol] = useState<string | null>(null);
    const [draftNote, setDraftNote] = useState('');
    const [savingSymbol, setSavingSymbol] = useState<string | null>(null);
    const [pendingRemoval, setPendingRemoval] = useState<{ symbol: string; company: string } | null>(null);
    const [isRemoving, setIsRemoving] = useState(false);

    const saveNote = async (symbol: string, note: string) => {
        setSavingSymbol(symbol);
        try {
            const result = await updateWatchlistNote(symbol, note);
            if (!result.success) {
                toast.error(result.error);
                return;
            }
            setWatchlist((items) => items.map((item) => item.symbol === symbol ? { ...item, note: note.trim() } : item));
            setEditingSymbol((current) => current === symbol ? null : current);
            toast.success('Watchlist note updated');
        } catch {
            toast.error('The watchlist note could not be saved. Please try again.');
        } finally {
            setSavingSymbol((current) => current === symbol ? null : current);
        }
    };

    const confirmRemoval = async () => {
        if (!pendingRemoval || isRemoving) return;
        setIsRemoving(true);
        try {
            const result = await removeFromWatchlist(pendingRemoval.symbol);
            if (!result.success) {
                toast.error(result.error);
                return;
            }
            setWatchlist((items) => items.filter((item) => item.symbol !== pendingRemoval.symbol));
            toast.success(`${pendingRemoval.symbol} removed from your watchlist`);
            setPendingRemoval(null);
        } catch {
            toast.error('The stock could not be removed. Please try again.');
        } finally {
            setIsRemoving(false);
        }
    };

    if (watchlist.length === 0) {
        return (
            <EmptyState
                title="Your watchlist is empty."
                action={<Link href="/search" className="text-yellow-400 hover:underline">Find stocks to follow</Link>}
                className="rounded-xl bg-white/5 p-8 text-center"
            />
        );
    }

    return (
        <>
        <div className="overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-white/5 text-gray-400">
                    <tr>
                        <th className="px-5 py-4 font-medium">Company</th>
                        <th className="px-5 py-4 font-medium">Symbol</th>
                        <th className="px-5 py-4 font-medium">Note</th>
                        <th className="px-5 py-4 font-medium">Added</th>
                        <th className="px-5 py-4 text-right font-medium">Action</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                    {watchlist.map((item) => (
                        <tr key={item.symbol}>
                            <td className="px-5 py-4">
                                <Link href={`/stocks/${encodeURIComponent(item.symbol)}?from=watchlist`} className="font-medium text-gray-100 hover:text-yellow-400">
                                    {item.company}
                                </Link>
                            </td>
                            <td className="px-5 py-4 text-gray-300">{item.symbol}</td>
                            <td className="px-5 py-4">
                                {editingSymbol === item.symbol ? (
                                    <div className="flex min-w-56 items-center gap-2">
                                        <Input
                                            value={draftNote}
                                            onChange={(event) => setDraftNote(event.target.value)}
                                            maxLength={250}
                                            aria-label={`Note for ${item.symbol}`}
                                            placeholder="Add a note"
                                        />
                                        <Button type="button" size="icon" aria-label="Save note" disabled={savingSymbol === item.symbol} onClick={() => void saveNote(item.symbol, draftNote)}>
                                            <Check />
                                        </Button>
                                        <Button type="button" size="icon" variant="ghost" aria-label="Cancel editing note" onClick={() => setEditingSymbol(null)}>
                                            <X />
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2">
                                        <span className="max-w-48 truncate text-gray-400">{item.note || '—'}</span>
                                        <Button
                                            type="button"
                                            size="icon"
                                            variant="ghost"
                                            aria-label={`Edit note for ${item.symbol}`}
                                            onClick={() => { setEditingSymbol(item.symbol); setDraftNote(item.note); }}
                                        >
                                            <Pencil />
                                        </Button>
                                    </div>
                                )}
                            </td>
                            <td className="px-5 py-4 text-gray-400">{new Date(item.addedAt).toLocaleDateString('en-US', { timeZone: 'UTC' })}</td>
                            <td className="px-5 py-4 text-right">
                                <WatchlistButton
                                    symbol={item.symbol}
                                    company={item.company}
                                    isInWatchlist
                                    showTrashIcon
                                    type="icon"
                                    onRemoveRequest={() => setPendingRemoval({ symbol: item.symbol, company: item.company })}
                                />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
        <Dialog
            open={Boolean(pendingRemoval)}
            onOpenChange={(open) => {
                if (!open && !isRemoving) setPendingRemoval(null);
            }}
        >
            <DialogContent className="border border-gray-700 bg-[#111a31] text-gray-200">
                <DialogHeader>
                    <DialogTitle>Remove {pendingRemoval?.symbol} from your watchlist?</DialogTitle>
                    <DialogDescription>
                        {pendingRemoval?.company} will be removed from your watchlist. You can add it again later.
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <Button type="button" variant="outline" disabled={isRemoving} onClick={() => setPendingRemoval(null)}>
                        Cancel
                    </Button>
                    <Button type="button" variant="destructive" disabled={isRemoving} onClick={() => void confirmRemoval()}>
                        {isRemoving ? 'Removing…' : 'Remove stock'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
        </>
    );
};

export default WatchlistTable;