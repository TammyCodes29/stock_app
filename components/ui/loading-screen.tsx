import { LoaderCircle } from 'lucide-react';

const LoadingScreen = ({
    message = 'Loading Signalist…',
    className = 'min-h-[100svh]',
}: {
    message?: string;
    className?: string;
}) => (
    <div
        role="status"
        aria-live="polite"
        aria-busy="true"
        className={`flex flex-col items-center justify-center gap-4 bg-[#090d16] px-6 text-center text-gray-300 ${className}`}
    >
        <span className="flex size-14 items-center justify-center rounded-full border border-yellow-400/20 bg-yellow-400/5">
            <LoaderCircle aria-hidden="true" className="size-8 animate-spin text-yellow-400" />
        </span>
        <span className="text-sm font-medium tracking-wide">{message}</span>
    </div>
);

export default LoadingScreen;