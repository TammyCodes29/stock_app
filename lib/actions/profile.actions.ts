'use server';

import { headers } from 'next/headers';
import { getAuth } from '@/lib/better-auth/auth';
import { parseAvatarImageUrl } from '@/lib/actions/profile-validation';

export const updateAvatarImage = async (imageUrl: string | null): Promise<
    { success: true; image: string | null } | { success: false; error: string }
> => {
    const requestHeaders = await headers();
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers: requestHeaders });
    if (!session?.user) return { success: false, error: 'Please sign in again to change your profile photo.' };

    const parsedImage = parseAvatarImageUrl(imageUrl);
    if (!parsedImage.success) {
        return { success: false, error: 'Enter a valid HTTPS image URL.' };
    }

    try {
        const result = await auth.api.updateUser({
            body: { image: parsedImage.image },
            headers: requestHeaders,
        });
        if (!result.status) {
            return { success: false, error: 'Could not update your profile photo. Please try again.' };
        }

        return { success: true, image: parsedImage.image };
    } catch {
        return { success: false, error: 'Could not update your profile photo. Please try again.' };
    }
};