import nodemailer from 'nodemailer';
import {
    NEWS_SUMMARY_EMAIL_TEMPLATE,
    STOCK_ALERT_LOWER_EMAIL_TEMPLATE,
    STOCK_ALERT_UPPER_EMAIL_TEMPLATE,
    WELCOME_EMAIL_TEMPLATE,
} from '@/lib/nodemailer/templates';
import { escapeHtml, normalizeAppUrl, replaceTemplateToken } from '@/lib/nodemailer/template-utils';
import { createEmailUnsubscribeUrl } from '@/lib/email/preferences';

const withConfiguredAppUrl = (template: string) => {
    const appUrl = escapeHtml(normalizeAppUrl(process.env.BETTER_AUTH_URL));
    return template
        .replaceAll('https://stock-market-dev.vercel.app/', () => `${appUrl}/`)
        .replaceAll('https://signalist.app', () => appUrl);
};

export const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.NODEMAILER_EMAIL!,
        pass: process.env.NODEMAILER_PASSWORD!,
    },
})

export const sendVerificationEmail = async ({ email, name, url }: { email: string; name: string; url: string }) => {
    const safeName = escapeHtml(name);
    const safeUrl = escapeHtml(url);

    await transporter.sendMail({
        from: `"Signalist" <${process.env.NODEMAILER_EMAIL}>`,
        to: email,
        subject: 'Verify your Signalist email address',
        text: `Hi ${name}, verify your email address to confirm that you own this account: ${url}`,
        html: `<html><body style="background:#090d16;color:#e5e7eb;font-family:Arial,sans-serif;padding:32px"><main style="max-width:560px;margin:auto;background:#141b2d;border:1px solid #30394c;border-radius:12px;padding:28px"><p style="color:#FDD458;font-weight:700">SIGNALIST</p><h1 style="color:#fff">Verify your email</h1><p>Hi ${safeName}, confirm that you own this email address to complete verification for your Signalist account.</p><p style="margin:28px 0"><a href="${safeUrl}" style="display:inline-block;background:#FDD458;color:#111827;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:700">Verify email</a></p><p style="color:#9ca3af;font-size:13px">If you did not create this account, you can ignore this message.</p></main></body></html>`,
    });
};

export const sendWelcomeEmail = async ({ email, name,intro }: WelcomeEmailData) =>{
    const htmlTemplate = withConfiguredAppUrl(
        replaceTemplateToken(
            replaceTemplateToken(WELCOME_EMAIL_TEMPLATE, '{{name}}', escapeHtml(name)),
            '{{intro}}',
            escapeHtml(intro)
        )
    );

    const mailOptions = {
        from: `"Signalist" <signalist@jsmastery.pro>`,
        to: email,
        subject: `Welcome to Signalist - your stock market toolkit is ready!`,
        text: 'Thanks for joining Signalist',
        html: htmlTemplate,
    }

    await transporter.sendMail(mailOptions);
}

export const sendNewsSummaryEmail = async (
    { userId, email, date, newsContent }: { userId: string; email: string; date: string; newsContent: string }
): Promise<void> => {
    const unsubscribeUrl = createEmailUnsubscribeUrl(userId, 'dailyNews');
    const safeNewsContent = escapeHtml(newsContent.slice(0, 12000)).replaceAll('\n', '<br>');
    const htmlTemplate = withConfiguredAppUrl(
        replaceTemplateToken(
            replaceTemplateToken(
                replaceTemplateToken(NEWS_SUMMARY_EMAIL_TEMPLATE, '{{date}}', escapeHtml(date)),
                '{{newsContent}}',
                safeNewsContent
            ),
            '{{unsubscribeUrl}}',
            escapeHtml(unsubscribeUrl)
        )
    );

    const mailOptions = {
        from: `"Signalist News" <signalist@jsmastery.pro>`,
        to: email,
        subject: `📈 Market News Summary Today - ${date}`,
        text: `Today's market news summary from Signalist. Unsubscribe from daily market news: ${unsubscribeUrl}`,
        html: htmlTemplate,
        headers: getUnsubscribeHeaders(unsubscribeUrl),
    };

    await transporter.sendMail(mailOptions);
};

export const sendStockPriceAlertEmail = async ({
    userId,
    email,
    symbol,
    company,
    alertType,
    currentPrice,
    targetPrice,
}: {
    userId: string;
    email: string;
    symbol: string;
    company: string;
    alertType: 'upper' | 'lower';
    currentPrice: string;
    targetPrice: string;
}): Promise<void> => {
    const unsubscribeUrl = createEmailUnsubscribeUrl(userId, 'priceAlerts');
    const template = alertType === 'upper' ? STOCK_ALERT_UPPER_EMAIL_TEMPLATE : STOCK_ALERT_LOWER_EMAIL_TEMPLATE;
    let html = template;
    for (const [token, value] of Object.entries({
        '{{symbol}}': symbol,
        '{{company}}': company,
        '{{currentPrice}}': currentPrice,
        '{{targetPrice}}': targetPrice,
        '{{timestamp}}': new Date().toLocaleString('en-US', { timeZone: 'UTC', timeZoneName: 'short' }),
    })) {
        html = replaceTemplateToken(html, token, escapeHtml(value));
    }
    html = replaceTemplateToken(html, '{{unsubscribeUrl}}', escapeHtml(unsubscribeUrl));
    html = withConfiguredAppUrl(html);

    await transporter.sendMail({
        from: '"Signalist Alerts" <signalist@jsmastery.pro>',
        to: email,
        subject: `${symbol} price alert: target reached`,
        text: `${company} (${symbol}) reached the ${alertType} price alert at ${currentPrice}. Target: ${targetPrice}. Unsubscribe from price alert emails: ${unsubscribeUrl}`,
        html,
        headers: getUnsubscribeHeaders(unsubscribeUrl),
    });
};

export const sendStockVolumeAlertEmail = async ({
    userId,
    email,
    symbol,
    company,
    multiplier,
    currentVolume,
    averageVolume,
}: {
    userId: string;
    email: string;
    symbol: string;
    company: string;
    multiplier: number;
    currentVolume: number;
    averageVolume: number;
}): Promise<void> => {
    const unsubscribeUrl = createEmailUnsubscribeUrl(userId, 'volumeAlerts');
    const appUrl = escapeHtml(normalizeAppUrl(process.env.BETTER_AUTH_URL));
    const safeSymbol = escapeHtml(symbol);
    const safeCompany = escapeHtml(company);
    const safeUnsubscribeUrl = escapeHtml(unsubscribeUrl);
    const observed = Math.round(currentVolume).toLocaleString('en-US');
    const average = Math.round(averageVolume).toLocaleString('en-US');
    await transporter.sendMail({
        from: '"Signalist Alerts" <signalist@jsmastery.pro>',
        to: email,
        subject: `${symbol} volume spike alert`,
        text: `${company} (${symbol}) traded ${observed} shares, at least ${multiplier.toFixed(1)}x its recent average of ${average}. Unsubscribe from volume alert emails: ${unsubscribeUrl}`,
        html: `<html><body style="background:#050505;color:#e5e7eb;font-family:Arial,sans-serif;padding:32px"><main style="max-width:560px;margin:auto;background:#141414;border:1px solid #30333A;border-radius:12px;padding:28px"><p style="color:#FDD458;text-transform:uppercase;letter-spacing:.15em">Signalist volume alert</p><h1>${safeCompany} (${safeSymbol})</h1><p>Trading volume reached <strong>${observed} shares</strong>, which is at least <strong>${multiplier.toFixed(1)}×</strong> the recent average of ${average} shares.</p><p style="margin-top:28px"><a href="${appUrl}" style="color:#FDD458">Open Signalist</a></p><p style="margin-top:28px;font-size:13px;color:#9ca3af">You’re receiving this because you enabled volume alert emails. <a href="${safeUnsubscribeUrl}" style="color:#FDD458">Unsubscribe</a></p></main></body></html>`,
        headers: getUnsubscribeHeaders(unsubscribeUrl),
    });
};

const getUnsubscribeHeaders = (url: string) => ({
    'List-Unsubscribe': `<${url}>`,
    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
});