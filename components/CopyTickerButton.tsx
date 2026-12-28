'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

const CopyTickerButton = ({ symbol }: { symbol: string }) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(symbol);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
        } catch {
            toast.error('Could not copy the ticker. Please try again.');
        }
    };

    return (
        <Button
            type="button"
            variant="outline"
            onClick={handleCopy}
            aria-label={copied ? `${symbol} copied` : `Copy ${symbol} ticker`}
            className="gap-2 border-white/10 text-gray-200 hover:bg-white/10"
        >
            {copied ? <Check /> : <Copy />}
            {copied ? 'Copied' : 'Copy ticker'}
        </Button>
    );
};

export default CopyTickerButton;