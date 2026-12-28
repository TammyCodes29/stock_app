export const parseAvatarImageUrl = (value: unknown): { success: true; image: string | null } | { success: false } => {
    if (value === null) return { success: true, image: null };
    if (typeof value !== 'string') return { success: false };

    const trimmed = value.trim();
    if (!trimmed) return { success: true, image: null };
    if (trimmed.length > 2048) return { success: false };

    try {
        const url = new URL(trimmed);
        if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) {
            return { success: false };
        }

        return { success: true, image: url.href };
    } catch {
        return { success: false };
    }
};