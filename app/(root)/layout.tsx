import Header from "@/components/Header";
import {getAuth} from "@/lib/better-auth/auth";
import { Suspense } from "react";
import { connection } from "next/server";
import {headers} from "next/headers";
import {redirect} from "next/navigation";
import { isAdminEmail } from '@/lib/admin';
import LoadingScreen from '@/components/ui/loading-screen';

export const instant = false;

const AuthenticatedContent = async ({ children }: { children: React.ReactNode }) => {
    await connection();
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers: await headers() });

    if(!session?.user) redirect('/sign-in');

    const user = {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image ?? null,
    }

    return (
        <main className="min-h-screen text-gray-400">
            <Header user={user} isAdmin={isAdminEmail(user.email, session.user.emailVerified)} />

            <div className="container py-10">
                {children}
            </div>
        </main>
    )
}

const Layout = ({ children }: { children: React.ReactNode }) => (
    <Suspense fallback={<LoadingScreen message="Checking your account…" />}>
        <AuthenticatedContent>{children}</AuthenticatedContent>
    </Suspense>
);

export default Layout;