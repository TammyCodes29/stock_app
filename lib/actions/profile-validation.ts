const MAX_AVATAR_BYTES = 512 * 1024;

export const parseAvatarImage = (value: unknown): { success: true; image: string | null } | { success: false } => {
    if (value === null) return { success: true, image: null };
    if (typeof value !== 'string') return { success: false };

    const trimmed = value.trim();
    if (!trimmed) return { success: true, image: null };
    const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(trimmed);
    if (!match) return { success: false };

    const imageBytes = Buffer.from(match[2], 'base64');
    if (!imageBytes.length || imageBytes.length > MAX_AVATAR_BYTES || imageBytes.toString('base64') !== match[2]) {
        return { success: false };
    }

    const mimeType = match[1];
    const isPng = mimeType === 'png' && imageBytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const isJpeg = mimeType === 'jpeg' && imageBytes[0] === 0xff && imageBytes[1] === 0xd8 && imageBytes[2] === 0xff;
    const isWebp = mimeType === 'webp'
        && imageBytes.subarray(0, 4).equals(Buffer.from('RIFF'))
        && imageBytes.subarray(8, 12).equals(Buffer.from('WEBP'));
    if (!isPng && !isJpeg && !isWebp) return { success: false };

    return { success: true, image: trimmed };
};