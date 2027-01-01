'use server';

import { headers } from 'next/headers';
import { getAuth } from '@/lib/better-auth/auth';
import { getEmailNotificationPreferences as readPreferences, saveEmailNotificationPreferences as writePreferences } from '@/lib/email/preferences';
import { isEmailNotificationPreferences, type EmailNotificationPreferences } from '@/lib/email/preferences-types';

const getCurrentUser = async () => {
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers: await headers() });
    return session?.user ?? null;
};

export async function getEmailPreferences() {
    const user = await getCurrentUser();
    if (!user) return { success: false as const, error: 'Sign in to manage email preferences.' };

    try {
        const preferences = await readPreferences(user.id);
        if (!preferences) return { success: false as const, error: 'Your account could not be found.' };
        return { success: true as const, preferences };
    } catch {
        return { success: false as const, error: 'Email preferences could not be loaded. Please try again.' };
    }
}

export async function updateEmailPreferences(preferences: EmailNotificationPreferences) {
    const user = await getCurrentUser();
    if (!user) return { success: false as const, error: 'Sign in to manage email preferences.' };
    if (!isEmailNotificationPreferences(preferences)) {
        return { success: false as const, error: 'Choose a valid setting for each email category.' };
    }

    try {
        const updated = await writePreferences(user.id, preferences);
        if (!updated) return { success: false as const, error: 'Your account could not be found.' };
        return { success: true as const };
    } catch {
        return { success: false as const, error: 'Email preferences could not be saved. Please try again.' };
    }
}