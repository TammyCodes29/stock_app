import nodemailer from 'nodemailer';
import {
    NEWS_SUMMARY_EMAIL_TEMPLATE,
    STOCK_ALERT_LOWER_EMAIL_TEMPLATE,
    STOCK_ALERT_UPPER_EMAIL_TEMPLATE,
    WELCOME_EMAIL_TEMPLATE,
} from '@/lib/nodemailer/templates';

export const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.NODEMAILER_EMAIL!,
        pass: process.env.NODEMAILER_PASSWORD!,
    },
})

export const sendWelcomeEmail = async ({ email, name,intro }: WelcomeEmailData) =>{
    const htmlTemplate = WELCOME_EMAIL_TEMPLATE
        .replace(`{{name}}`, name)
        .replace(`{{intro}}`, intro);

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
    const htmlTemplate = NEWS_SUMMARY_EMAIL_TEMPLATE
        .replace('{{date}}', date)
        .replace('{{newsContent}}', newsContent);

    const mailOptions = {
        from: `"Signalist News" <signalist@jsmastery.pro>`,
        to: email,
        subject: `📈 Market News Summary Today - ${date}`,
        text: `Today's market news summary from Signalist`,
        html: htmlTemplate,
    };

    await transporter.sendMail(mailOptions);
};

const escapeHtml = (value: string) => value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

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
    const html = template
        .replaceAll('{{symbol}}', escapeHtml(symbol))
        .replaceAll('{{company}}', escapeHtml(company))
        .replaceAll('{{currentPrice}}', escapeHtml(currentPrice))
        .replaceAll('{{targetPrice}}', escapeHtml(targetPrice))
        .replaceAll('{{timestamp}}', escapeHtml(new Date().toLocaleString('en-US', { timeZone: 'UTC', timeZoneName: 'short' })))
        .replaceAll('https://stock-market-dev.vercel.app/', escapeHtml(process.env.BETTER_AUTH_URL || 'https://signalist.app'));

    await transporter.sendMail({
        from: '"Signalist Alerts" <signalist@jsmastery.pro>',
        to: email,
        subject: `${symbol} price alert: target reached`,
        text: `${company} (${symbol}) reached the ${alertType} price alert at ${currentPrice}. Target: ${targetPrice}.`,
        html,
    });
};