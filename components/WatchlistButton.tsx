'use client';

import { useState, useTransition } from 'react';
import { Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { addToWatchlist, removeFromWatchlist } from '@/lib/actions/watchlist.actions';
import { Button } from '@/components/ui/button';

const WatchlistButton = ({
    symbol,
    company,
    isInWatchlist,
    showTrashIcon = false,
    type = 'button',
    onWatchlistChange,
    onRemoveRequest,
}: WatchlistButtonProps) => {
    const [previousMembership, setPreviousMembership] = useState(isInWatchlist);
    const [isAdded, setIsAdded] = useState(isInWatchlist);
    const [isPending, startTransition] = useTransition();

    if (isInWatchlist !== previousMembership) {
        setPreviousMembership(isInWatchlist);
        setIsAdded(isInWatchlist);
    }

    const handleClick = () => {
        if (isAdded && onRemoveRequest) {
            onRemoveRequest(symbol);
            return;
        }

        startTransition(async () => {
            try {
                const result = isAdded
                    ? await removeFromWatchlist(symbol)
                    : await addToWatchlist(symbol, company);

                if (!result.success) {
                    toast.error(result.error);
                    return;
                }

                const nextState = !isAdded;
                setIsAdded(nextState);
                onWatchlistChange?.(symbol, nextState);
                toast.success(nextState ? `${symbol} added to watchlist` : `${symbol} removed from watchlist`);
            } catch {
                toast.error('The watchlist could not be updated. Please try again.');
            }
        });
    };

    if (type === 'icon') {
        return (
            <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={isAdded ? `Remove ${symbol} from watchlist` : `Add ${symbol} to watchlist`}
                disabled={isPending}
                onClick={handleClick}
                className="text-gray-300 hover:text-yellow-400"
            >
                {showTrashIcon ? <Trash2 /> : <Star className={isAdded ? 'fill-yellow-400 text-yellow-400' : ''} />}
            </Button>
        );
    }

    return (
        <Button
            type="button"
            variant={isAdded ? 'outline' : 'default'}
            disabled={isPending}
            onClick={handleClick}
            className="gap-2"
        >
            <Star className={isAdded ? 'fill-current' : ''} />
            {isPending ? 'Saving…' : isAdded ? 'In Watchlist' : 'Add to Watchlist'}
        </Button>
    );
};

export default WatchlistButton;