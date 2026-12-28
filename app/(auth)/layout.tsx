import Link from "next/link"
import Image from "next/image"
import { Suspense } from 'react';
import {getAuth} from "@/lib/better-auth/auth";
import {headers} from "next/headers";
import {redirect} from "next/navigation";
import { connection } from "next/server";
import { Star } from 'lucide-react';
import LoadingScreen from '@/components/ui/loading-screen';

const AuthRedirect = async ({ children }: { children: React.ReactNode }) => {
    await connection();
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers: await headers() })

    if (session?.user) redirect('/')

    return children;
};

const Layout = ({ children }: { children: React.ReactNode }) => {
    return (
        <main className="auth-layout">
            <section className="auth-left-section scrollbar-hide-default">
                <Link href="/" className="auth-logo">
                    <Image
                        src="/assets/icons/logo.svg"
                        alt="Signalist Logo"
                        width={140}
                        height={32}
                        className="h-8 w-auto"
                        style={{ height: "auto" }}
                    />
                </Link>

                <div className="pb-6 lg:pd-8 flex-1">
                    <Suspense fallback={<LoadingScreen message="Checking your sign-in status…" className="min-h-72 w-full" />}>
                        <AuthRedirect>{children}</AuthRedirect>
                    </Suspense>
                </div>
            </section>

            <section className="auth-right-section">
                <div className="z-10 relative lg:mt-4 lg:mb-16">
                    <blockquote className="auth-blockquote">
                        Signalist turned my watchlist into a winning list. The alerts are spot-on, and I feel more confident making moves in the market
                    </blockquote>
                    <div className="flex items-center justify-between">
                        <div>
                            <cite className="auth-testimonial-author">- Ethan R.</cite>
                            <p className="max-md:text-xs text-gray-500">Retail Investor</p>
                        </div>
                        <div role="img" aria-label="5 out of 5 stars" className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <Star aria-hidden="true" key={star} className="size-5 fill-yellow-400 text-yellow-400" />
                            ))}
                        </div>
                    </div>
                </div>

                <div className="flex-1 relative">
                    <Image
                        src="/assets/images/dashboard.png"
                        alt="Dashboard Preview"
                        width={1440}
                        height={1150}
                        loading="eager"
                        className="auth-dashboard-preview absolute top-0"
                    />
                </div>
            </section>
        </main>
    )
}
export default Layout
