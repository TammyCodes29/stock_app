import Link from 'next/link';

const VerificationCompletePage = () => (
    <main className="flex min-h-screen items-center justify-center px-6 py-12 text-gray-200">
        <section className="w-full max-w-lg space-y-5 rounded-2xl border border-white/10 bg-white/5 p-8 text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-yellow-400">Signalist</p>
            <h1 className="text-3xl font-semibold text-white">Email verification complete</h1>
            <p className="text-gray-300">Your verification link was accepted. Your email address is now confirmed.</p>
            <Link href="/" className="inline-flex h-10 items-center justify-center rounded-lg bg-yellow-400 px-5 font-semibold text-gray-950 hover:bg-yellow-300">
                Continue to Signalist
            </Link>
        </section>
    </main>
);

export default VerificationCompletePage;