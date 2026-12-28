import nodemailer from 'nodemailer';
import {
    NEWS_SUMMARY_EMAIL_TEMPLATE,
    STOCK_ALERT_LOWER_EMAIL_TEMPLATE,
    STOCK_ALERT_UPPER_EMAIL_TEMPLATE,
    WELCOME_EMAIL_TEMPLATE,
} from '@/lib/nodemailer/templates';
import { escapeHtml, normalizeAppUrl, replaceTemplateToken } from '@/lib/nodemailer/template-utils';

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
    { email, date, newsContent }: { email: string; date: string; newsContent: string }
): Promise<void> => {
    const safeNewsContent = escapeHtml(newsContent.slice(0, 12000)).replaceAll('\n', '<br>');
    const htmlTemplate = withConfiguredAppUrl(
        replaceTemplateToken(
            replaceTemplateToken(NEWS_SUMMARY_EMAIL_TEMPLATE, '{{date}}', escapeHtml(date)),
            '{{newsContent}}',
            safeNewsContent
        )
    );

    const mailOptions = {
        from: `"Signalist News" <signalist@jsmastery.pro>`,
        to: email,
        subject: `📈 Market News Summary Today - ${date}`,
        text: `Today's market news summary from Signalist`,
        html: htmlTemplate,
    };

    await transporter.sendMail(mailOptions);
};

export const sendStockPriceAlertEmail = async ({
    email,
    symbol,
    company,
    alertType,
    currentPrice,
    targetPrice,
}: {
    email: string;
    symbol: string;
    company: string;
    alertType: 'upper' | 'lower';
    currentPrice: string;
    targetPrice: string;
}): Promise<void> => {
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
    html = withConfiguredAppUrl(html);

    await transporter.sendMail({
        from: '"Signalist Alerts" <signalist@jsmastery.pro>',
        to: email,
        subject: `${symbol} price alert: target reached`,
        text: `${company} (${symbol}) reached the ${alertType} price alert at ${currentPrice}. Target: ${targetPrice}.`,
        html,
    });
};

export const sendStockVolumeAlertEmail = async ({
    email,
    symbol,
    company,
    multiplier,
    currentVolume,
    averageVolume,
}: {
    email: string;
    symbol: string;
    company: string;
    multiplier: number;
    currentVolume: number;
    averageVolume: number;
}): Promise<void> => {
    const appUrl = escapeHtml(normalizeAppUrl(process.env.BETTER_AUTH_URL));
    const safeSymbol = escapeHtml(symbol);
    const safeCompany = escapeHtml(company);
    const observed = Math.round(currentVolume).toLocaleString('en-US');
    const average = Math.round(averageVolume).toLocaleString('en-US');
    await transporter.sendMail({
        from: '"Signalist Alerts" <signalist@jsmastery.pro>',
        to: email,
        subject: `${symbol} volume spike alert`,
        text: `${company} (${symbol}) traded ${observed} shares, at least ${multiplier.toFixed(1)}x its recent average of ${average}.`,
        html: `<html><body style="background:#050505;color:#e5e7eb;font-family:Arial,sans-serif;padding:32px"><main style="max-width:560px;margin:auto;background:#141414;border:1px solid #30333A;border-radius:12px;padding:28px"><p style="color:#FDD458;text-transform:uppercase;letter-spacing:.15em">Signalist volume alert</p><h1>${safeCompany} (${safeSymbol})</h1><p>Trading volume reached <strong>${observed} shares</strong>, which is at least <strong>${multiplier.toFixed(1)}×</strong> the recent average of ${average} shares.</p><p style="margin-top:28px"><a href="${appUrl}" style="color:#FDD458">Open Signalist</a></p></main></body></html>`,
    });
};