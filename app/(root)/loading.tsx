const Loading = () => (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
        <div className="h-8 w-56 animate-pulse rounded bg-white/10" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-white/10" />
        <div className="h-48 animate-pulse rounded-xl border border-white/10 bg-white/5" />
        <span className="sr-only">Loading page content…</span>
    </div>
);

export default Loading;