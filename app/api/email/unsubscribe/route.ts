import { setEmailNotificationPreference } from '@/lib/email/preferences';
import { EMAIL_NOTIFICATION_LABELS } from '@/lib/email/preferences-types';
import { verifyEmailUnsubscribeToken } from '@/lib/email/unsubscribe-token';
import { escapeHtml } from '@/lib/nodemailer/template-utils';

const htmlResponse = (content: string, status = 200) => new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Signalist email preferences</title></head><body style="margin:0;padding:40px 16px;background:#090d16;color:#e5e7eb;font-family:Arial,sans-serif"><main style="max-width:560px;margin:auto;padding:28px;background:#141b2d;border:1px solid #30394c;border-radius:12px"><p style="color:#FDD458;font-weight:700;letter-spacing:.15em">SIGNALIST</p>${content}</main></body></html>`,
    {
        status,
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
            'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
            'X-Content-Type-Options': 'nosniff',
            'Referrer-Policy': 'no-referrer',
        },
    }
);

const claimsFor = (token: string | null) => {
    const secret = process.env.BETTER_AUTH_SECRET?.trim();
    if (!token || !secret) return null;
    return verifyEmailUnsubscribeToken(token, secret);
};

export async function GET(request: Request) {
    const token = new URL(request.url).searchParams.get('token');
    const claims = claimsFor(token);
    if (!claims) {
        return htmlResponse('<h1>Unsubscribe link is invalid</h1><p>This link may be incomplete or out of date. Sign in to Signalist to update your email preferences.</p>', 400);
    }

    const label = escapeHtml(EMAIL_NOTIFICATION_LABELS[claims.category]);
    const safeToken = escapeHtml(token ?? '');
    return htmlResponse(`<h1>Unsubscribe from ${label}?</h1><p>This will stop ${label.toLowerCase()} emails. Other email categories and browser push notifications will not change.</p><form method="post" action="/api/email/unsubscribe?token=${safeToken}"><button type="submit" name="confirm" value="unsubscribe" style="border:0;border-radius:8px;padding:12px 18px;background:#FDD458;color:#111827;font-weight:700;cursor:pointer">Confirm unsubscribe</button></form><p style="margin-top:24px;color:#9ca3af;font-size:14px">If you opened this link by mistake, close this page without confirming.</p>`);
}

export async function POST(request: Request) {
    let form: FormData;
    try {
        form = await request.formData();
    } catch {
        form = new FormData();
    }

    const queryToken = new URL(request.url).searchParams.get('token');
    const formToken = form.get('token');
    const token = queryToken ?? (typeof formToken === 'string' ? formToken : null);
    const isOneClickRequest = form.get('List-Unsubscribe') === 'One-Click';
    const isConfirmation = form.get('confirm') === 'unsubscribe';
    if (!isOneClickRequest && !isConfirmation) {
        return htmlResponse('<h1>Unsubscribe confirmation required</h1><p>Use the confirmation button in your email link, or your email client’s one-click unsubscribe option.</p>', 400);
    }

    const claims = claimsFor(token);
    if (!claims) {
        return htmlResponse('<h1>Unsubscribe link is invalid</h1><p>This link may be incomplete or out of date. Sign in to Signalist to update your email preferences.</p>', 400);
    }

    try {
        const updated = await setEmailNotificationPreference(claims.userId, claims.category, false);
        if (!updated) return htmlResponse('<h1>Account not found</h1><p>This Signalist account is no longer available.</p>', 404);
        return htmlResponse(`<h1>You’re unsubscribed</h1><p>You will no longer receive ${escapeHtml(EMAIL_NOTIFICATION_LABELS[claims.category]).toLowerCase()} from Signalist. You can change your email preferences in your account settings at any time.</p>`);
    } catch {
        return htmlResponse('<h1>Could not update your preferences</h1><p>Please try again in a moment.</p>', 503);
    }
}