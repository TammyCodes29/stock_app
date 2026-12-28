export function isAdminEmail(email?: string | null, emailVerified = false) {
    if (!email || emailVerified !== true) return false;
    const admins = new Set((process.env.ADMIN_EMAILS || '')
        .split(',')
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean));
    return admins.has(email.trim().toLowerCase());
}