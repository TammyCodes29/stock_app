'use server';

import {getAuth} from "@/lib/better-auth/auth";
import {inngest} from "@/lib/inngest/client";
import {headers} from "next/headers";

const getVerificationCallbackURL = () =>
    new URL('/verification-complete', process.env.BETTER_AUTH_URL ?? 'http://localhost:3000').toString();

export const signUpWithEmail = async ({email, password, fullName, country, investmentGoals, riskTolerance, preferredIndustry}: SignUpFormData): Promise<
    { success: true; emailQueued: boolean } | { success: false; error: string }
> => {
    try {
        const auth = await getAuth();
        await auth.api.signUpEmail({
            body: {email, password, name: fullName, callbackURL: getVerificationCallbackURL()},
        });
    } catch (error) {
        console.error('Sign up failed', error);
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to create an account',
        };
    }

    try {
        await inngest.send({
            name: 'app/user.created',
            data: {
                email,
                name: fullName,
                country,
                investmentGoals,
                riskTolerance,
                preferredIndustry,
            },
        });
        return {success: true, emailQueued: true};
    } catch (error) {
        console.error('Account created, but the welcome email event could not be queued', error);
        return {success: true, emailQueued: false};
    }
};

export const signInWithEmail = async ({ email, password }: SignInFormData) => {
    try {
        const auth = await getAuth();
        const response = await auth.api.signInEmail({ body: { email, password } });

        return { success: true, data: response };
    } catch {
        return {
            success: false,
            error: 'We could not sign you in. Check your email and password. If you have not created an account, sign up.',
        };
    }
};

export const resendVerificationEmail = async (email: string): Promise<
    { success: true } | { success: false; error: string }
> => {
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return { success: false, error: 'Enter a valid email address first.' };
    }

    try {
        const auth = await getAuth();
        await auth.api.sendVerificationEmail({ body: { email: normalizedEmail, callbackURL: getVerificationCallbackURL() } });
    } catch {
        // Keep the response indistinguishable for registered and unregistered addresses.
    }

    return { success: true };
};

export const signOut = async() =>{
    try {
        const auth = await getAuth();
        await auth.api.signOut({ headers: await headers() });
    } catch (e) {
        console.log('Sign out failed', e);
        return {success: false, error: 'Sign out failed'};
    }
}