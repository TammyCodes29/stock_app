import {inngest} from "@/lib/inngest/client";
import { randomUUID } from 'node:crypto';
import {NEWS_SUMMARY_EMAIL_PROMPT ,PERSONALIZED_WELCOME_EMAIL_PROMPT} from "@/lib/inngest/prompts";
import {sendNewsSummaryEmail, sendStockPriceAlertEmail, sendStockVolumeAlertEmail, sendWelcomeEmail} from "@/lib/nodemailer";
import {getAllUsersForNewsEmail} from "@/lib/actions/user.actions";
import {getWatchlistSymbolsByEmail} from "@/lib/actions/watchlist.actions";
import {getNews, getStockDailyVolumes, getStockQuote} from "@/lib/actions/finnhub.actions";
import { getFormattedTodayDate, formatPrice, mapWithConcurrency, mapWithConcurrencySettled } from "@/lib/utils";
import { connectToDatabase } from '@/database/mongoose';
import { StockAlertModel } from '@/database/models/alert.model';
import { StockVolumeAlertModel } from '@/database/models/volume-alert.model';
import { isPriceAlertDeliveryClaimable, isPriceAlertTriggered } from '@/lib/inngest/price-alerts';
import { calculateVolumeSpike, isVolumeAlertTriggered } from '@/lib/inngest/volume-alerts';
import { getAlertDeliveryRecoveryPlan } from '@/lib/inngest/alert-recovery';
import { sendPushNotificationToUser } from '@/lib/push/send';
import { isEmailNotificationEnabled } from '@/lib/email/preferences';

const PRICE_ALERT_CHECK_CRON = process.env.PRICE_ALERT_CHECK_CRON?.trim() || '*/15 * * * *';
const PRICE_ALERT_QUOTE_CONCURRENCY = 3;
const PRICE_ALERT_EMAIL_CONCURRENCY = 2;

export const sendSignUpEmail = inngest.createFunction({
        id: "sign-up-email",
        triggers: [{ event: "app/user.created" }],
    }, async ({ event, step }) => {
       const userProfile = `
            - Country: ${event.data.country}
            - Investment goals: ${event.data.investmentGoals}
            - Risk tolerance: ${event.data.riskTolerance}
            - Preferred industry: ${event.data.preferredIndustry}
       `

        const prompt = PERSONALIZED_WELCOME_EMAIL_PROMPT.replace('{{userProfile}}', userProfile)
        const openRouterApiKey = process.env.OPENROUTER_API_KEY;

        if (!openRouterApiKey) {
            throw new Error('OPENROUTER_API_KEY is not configured');
        }

        const response = await step.ai.infer('generate-welcome-intro', {
            model: step.ai.models.openai({
                model: process.env.OPENROUTER_MODEL || 'openrouter/free',
                apiKey: openRouterApiKey,
                baseUrl: 'https://openrouter.ai/api/v1',
            }),
            body: {
                messages: [{ role: 'user', content: prompt }],
            }
        })
        await step.run('send-welcome-email', async () => {
            const introText = response.choices?.[0]?.message.content?.trim() || 'Thanks for joining Signalist. You now have the tools to track markets and make smarter moves.'

            const { data: {name, email} } = event;

            return await sendWelcomeEmail({email, name, intro:introText})
        })
        return {
            success: true,
            message: 'Welcome email sent successfully'
        }
    }
);

export const sendDailyNewsSummary = inngest.createFunction({
        id: 'daily-news-summary',
        triggers: [{ event: 'app/send.daily.news' }, { cron: '0 12 * * *' }],
    },
    async ({ step }) => {
        // Step #1: Get all users for news delivery
        const users = await step.run('get-all-users', getAllUsersForNewsEmail)

        if(!users || users.length === 0) return { success: false, message: 'No users found for news email' };

        // Step #2: For each user, get watchlist symbols -> fetch news (fallback to general)
        const results = await step.run('fetch-user-news', async () => {
            const perUser: Array<{ user: User; articles: MarketNewsArticle[] }> = [];
            for (const user of users as User[]) {
                try {
                    const symbols = await getWatchlistSymbolsByEmail(user.email);
                    let articles = await getNews(symbols);
                    // Enforce max 6 articles per user
                    articles = (articles || []).slice(0, 6);
                    // If still empty, fallback to general
                    if (!articles || articles.length === 0) {
                        articles = await getNews();
                        articles = (articles || []).slice(0, 6);
                    }
                    perUser.push({ user, articles });
                } catch (e) {
                    console.error('daily-news: error preparing user news', user.email, e);
                    perUser.push({ user, articles: [] });
                }
            }
            return perUser;
        });

        // Step #3: (placeholder) Summarize news via AI
        const userNewsSummaries: { user: User; newsContent: string | null }[] = [];

        for (const { user, articles } of results) {
            try {
                const prompt = NEWS_SUMMARY_EMAIL_PROMPT.replace('{{newsData}}', JSON.stringify(articles, null, 2));
                const openRouterApiKey = process.env.OPENROUTER_API_KEY;

                if (!openRouterApiKey) {
                    throw new Error('OPENROUTER_API_KEY is not configured');
                }

                const response = await step.ai.infer(`summarize-news-${user.email}`, {
                    model: step.ai.models.openai({
                        model: process.env.OPENROUTER_MODEL || 'openrouter/free',
                        apiKey: openRouterApiKey,
                        baseUrl: 'https://openrouter.ai/api/v1',
                    }),
                    body: {
                        messages: [{ role: 'user', content: prompt }],
                    }
                });

                const newsContent = response.choices?.[0]?.message.content?.trim() || 'No market news.';

                userNewsSummaries.push({ user, newsContent });
            } catch {
                console.error('Failed to summarize news for : ', user.email);
                userNewsSummaries.push({ user, newsContent: null });
            }
        }

        // Step #4: (placeholder) Send the emails
        const emailSummary = await step.run('send-news-emails', async () => {
            const outcomes = await mapWithConcurrencySettled(userNewsSummaries, PRICE_ALERT_EMAIL_CONCURRENCY, async ({ user, newsContent }) => {
                if (!newsContent) return false;
                if (!await isEmailNotificationEnabled(user.id, 'dailyNews')) return false;
                await sendNewsSummaryEmail({ userId: user.id, email: user.email, date: getFormattedTodayDate(), newsContent });
                return true;
            });
            return {
                sent: outcomes.filter((outcome) => outcome.status === 'fulfilled' && outcome.value).length,
                failed: outcomes.filter((outcome) => outcome.status === 'rejected').length,
            };
        });
        return {
            success: true,
            message: 'Daily news summary delivery finished',
            ...emailSummary,
        };
    }
)

export const checkPriceAlerts = inngest.createFunction(
    {
        id: 'check-price-alerts',
        triggers: [{ cron: PRICE_ALERT_CHECK_CRON }],
    },
    async ({ step }) => {
        const recovery = await step.run('recover-stale-price-alert-deliveries', async () => {
            await connectToDatabase();
            const plan = getAlertDeliveryRecoveryPlan(new Date());
            const [requeued, markedUncertain] = await Promise.all([
                StockAlertModel.updateMany(plan.claimed.filter, plan.claimed.update),
                StockAlertModel.updateMany(plan.sending.filter, plan.sending.update),
            ]);
            return { requeued: requeued.modifiedCount, markedUncertain: markedUncertain.modifiedCount };
        });

        const alerts = await step.run('load-active-price-alerts', async () => {
            await connectToDatabase();
            const activeAlerts = await StockAlertModel.find({
                active: true,
                $or: [{ deliveryStatus: 'pending' }, { deliveryStatus: { $exists: false } }],
            }).lean();
            return activeAlerts.map((alert) => ({
                id: String(alert._id),
                userId: alert.userId,
                email: alert.email,
                symbol: alert.symbol,
                company: alert.company,
                alertType: alert.alertType,
                threshold: alert.threshold,
                deliveryStatus: alert.deliveryStatus,
            }));
        });

        const eligibleAlerts = alerts.filter((alert) => isPriceAlertDeliveryClaimable(alert.deliveryStatus));
        if (eligibleAlerts.length === 0) return { success: true, checked: alerts.length, triggered: 0, emailed: 0 };

        const symbols = [...new Set(eligibleAlerts.map((alert) => alert.symbol))];
        const quoteResults = await mapWithConcurrencySettled(symbols, PRICE_ALERT_QUOTE_CONCURRENCY, async (symbol, index) => {
            const stepId = symbol.replace(/[^A-Z0-9]/g, '-');
            const quote = await step.run(`quote-${index}-${stepId}`, () => getStockQuote(symbol, { fresh: true }));
            if (typeof quote.c !== 'number' || !Number.isFinite(quote.c) || quote.c <= 0) {
                throw new Error('Finnhub returned no usable quote');
            }
            return quote.c;
        });
        const quotes = new Map(quoteResults.flatMap((result, index) => {
            if (result.status === 'fulfilled') return [[symbols[index], result.value] as [string, number]];
            console.error('Price alert quote failed; other symbols will continue.', {
                symbol: symbols[index],
                kind: result.reason instanceof Error ? result.reason.name : 'UnknownError',
            });
            return [];
        }));

        const deliveryResults = await mapWithConcurrency(eligibleAlerts, PRICE_ALERT_EMAIL_CONCURRENCY, async (alert) => {
            try {
                const currentPrice = quotes.get(alert.symbol);
                if (currentPrice === undefined) return { claimed: false, emailed: false };

                if (!isPriceAlertTriggered(alert.alertType, currentPrice, alert.threshold)) {
                    return { claimed: false, emailed: false };
                }

                const claimToken = await step.run(`claim-alert-${alert.id}`, async () => {
                    await connectToDatabase();
                    const token = randomUUID();
                    const result = await StockAlertModel.updateOne(
                        {
                            _id: alert.id,
                            active: true,
                            $or: [{ deliveryStatus: 'pending' }, { deliveryStatus: { $exists: false } }],
                        },
                        { $set: {
                            active: false,
                            deliveryStatus: 'claimed',
                            triggeredAt: new Date(),
                            triggeredPrice: currentPrice,
                            claimToken: token,
                            claimStartedAt: new Date(),
                        } }
                    );
                    return result.modifiedCount === 1 ? token : null;
                });
                if (!claimToken) return { claimed: false, emailed: false };

                const delivery = await step.run(`email-alert-${alert.id}`, async () => {
                    await connectToDatabase();
                    if (!await isEmailNotificationEnabled(alert.userId, 'priceAlerts')) {
                        const skipped = await StockAlertModel.updateOne(
                            { _id: alert.id, deliveryStatus: 'claimed', claimToken },
                            {
                                $set: { deliveryStatus: 'skipped' },
                                $unset: { claimToken: 1, claimStartedAt: 1, sendingStartedAt: 1 },
                            }
                        );
                        if (skipped.modifiedCount !== 1) throw new Error('Could not mark opted-out price alert as skipped.');
                        return { sent: false, skipped: true, status: 'skipped' };
                    }
                    const sending = await StockAlertModel.updateOne(
                        { _id: alert.id, deliveryStatus: 'claimed', claimToken },
                        { $set: { deliveryStatus: 'sending', sendingStartedAt: new Date() } }
                    );
                    if (sending.modifiedCount !== 1) return { sent: false, status: 'not-claimed' };

                    try {
                        await sendStockPriceAlertEmail({
                            userId: alert.userId,
                            email: alert.email,
                            symbol: alert.symbol,
                            company: alert.company,
                            alertType: alert.alertType,
                            currentPrice: formatPrice(currentPrice),
                            targetPrice: formatPrice(alert.threshold),
                        });
                    } catch (error) {
                        console.error('Price-alert email failed; automatic resend is suppressed to avoid duplicates.', {
                            kind: error instanceof Error ? error.name : 'UnknownError',
                        });
                        await StockAlertModel.updateOne(
                            { _id: alert.id, deliveryStatus: 'sending', claimToken },
                            {
                                $set: { deliveryStatus: 'failed' },
                                $unset: { claimToken: 1, claimStartedAt: 1, sendingStartedAt: 1 },
                            }
                        ).catch(() => undefined);
                        return { sent: false, status: 'failed' };
                    }

                    try {
                        await StockAlertModel.updateOne(
                            { _id: alert.id, deliveryStatus: 'sending', claimToken },
                            {
                                $set: { deliveryStatus: 'sent' },
                                $unset: { claimToken: 1, claimStartedAt: 1, sendingStartedAt: 1 },
                            }
                        );
                    } catch (error) {
                        console.error('Price-alert email was sent but delivery status could not be saved.', {
                            kind: error instanceof Error ? error.name : 'UnknownError',
                        });
                    }
                    return { sent: true, status: 'sent' };
                });
                const push = await step.run(`push-alert-${alert.id}`, () => sendPushNotificationToUser(alert.userId, {
                    title: `${alert.symbol} price alert reached`,
                    body: `${alert.symbol} reached ${formatPrice(currentPrice)}.`,
                    url: `/stocks/${encodeURIComponent(alert.symbol)}`,
                    tag: `signalist-alert-${alert.id}`,
                }));
                return { claimed: true, emailed: delivery.sent, emailSkipped: 'skipped' in delivery && delivery.skipped, pushed: push.sent };
            } catch (error) {
                console.error('Price alert processing failed; other alerts will continue.', {
                    alertId: alert.id,
                    kind: error instanceof Error ? error.name : 'UnknownError',
                });
                return { claimed: false, emailed: false };
            }
        });

        return {
            success: true,
            checked: eligibleAlerts.length,
            triggered: deliveryResults.filter((result) => result.claimed).length,
            emailed: deliveryResults.filter((result) => result.emailed).length,
            emailSkipped: deliveryResults.filter((result) => 'emailSkipped' in result && result.emailSkipped).length,
            pushed: deliveryResults.reduce((total, result) => total + ('pushed' in result ? result.pushed ?? 0 : 0), 0),
            recoveredClaims: recovery.requeued,
            uncertainDeliveries: recovery.markedUncertain,
        };
    }
);

export const checkVolumeAlerts = inngest.createFunction(
    {
        id: 'check-volume-alerts',
        triggers: [{ cron: PRICE_ALERT_CHECK_CRON }],
    },
    async ({ step }) => {
        const recovery = await step.run('recover-stale-volume-alert-deliveries', async () => {
            await connectToDatabase();
            const plan = getAlertDeliveryRecoveryPlan(new Date());
            const [requeued, markedUncertain] = await Promise.all([
                StockVolumeAlertModel.updateMany(plan.claimed.filter, plan.claimed.update),
                StockVolumeAlertModel.updateMany(plan.sending.filter, plan.sending.update),
            ]);
            return { requeued: requeued.modifiedCount, markedUncertain: markedUncertain.modifiedCount };
        });

        const alerts = await step.run('load-active-volume-alerts', async () => {
            await connectToDatabase();
            const activeAlerts = await StockVolumeAlertModel.find({
                active: true,
                $or: [{ deliveryStatus: 'pending' }, { deliveryStatus: { $exists: false } }],
            }).lean();
            return activeAlerts.map((alert) => ({
                id: String(alert._id),
                userId: alert.userId,
                email: alert.email,
                symbol: alert.symbol,
                company: alert.company,
                thresholdMultiplier: alert.thresholdMultiplier,
            }));
        });
        if (alerts.length === 0) return { success: true, checked: 0, triggered: 0, emailed: 0 };

        const symbols = [...new Set(alerts.map((alert) => alert.symbol))];
        const volumeResults = await mapWithConcurrencySettled(symbols, PRICE_ALERT_QUOTE_CONCURRENCY, async (symbol, index) => {
            const stepId = symbol.replace(/[^A-Z0-9]/g, '-');
            return step.run(`volume-history-${index}-${stepId}`, () => getStockDailyVolumes(symbol, 45));
        });
        const volumesBySymbol = new Map(volumeResults.flatMap((result, index) => {
            if (result.status === 'fulfilled') return [[symbols[index], result.value] as [string, number[]]];
            console.error('Volume alert history failed; other symbols will continue.', {
                symbol: symbols[index],
                kind: result.reason instanceof Error ? result.reason.name : 'UnknownError',
            });
            return [];
        }));

        const results = await mapWithConcurrency(alerts, PRICE_ALERT_EMAIL_CONCURRENCY, async (alert) => {
            try {
                const volumes = volumesBySymbol.get(alert.symbol);
                if (!volumes || volumes.length < 21) return { claimed: false, emailed: false };
                const spike = calculateVolumeSpike(volumes, alert.thresholdMultiplier, 20);
                if (!spike || !isVolumeAlertTriggered(spike.currentVolume, spike.averageVolume, alert.thresholdMultiplier)) {
                    return { claimed: false, emailed: false };
                }

                const claimToken = await step.run(`claim-volume-alert-${alert.id}`, async () => {
                    await connectToDatabase();
                    const token = randomUUID();
                    const result = await StockVolumeAlertModel.updateOne(
                        {
                            _id: alert.id,
                            active: true,
                            $or: [{ deliveryStatus: 'pending' }, { deliveryStatus: { $exists: false } }],
                        },
                        {
                            $set: {
                                active: false,
                                deliveryStatus: 'claimed',
                                triggeredAt: new Date(),
                                currentVolume: spike.currentVolume,
                                averageVolume: spike.averageVolume,
                                claimToken: token,
                                claimStartedAt: new Date(),
                            },
                        }
                    );
                    return result.modifiedCount === 1 ? token : null;
                });
                if (!claimToken) return { claimed: false, emailed: false };

                const delivery = await step.run(`email-volume-alert-${alert.id}`, async () => {
                    await connectToDatabase();
                    if (!await isEmailNotificationEnabled(alert.userId, 'volumeAlerts')) {
                        const skipped = await StockVolumeAlertModel.updateOne(
                            { _id: alert.id, deliveryStatus: 'claimed', claimToken },
                            {
                                $set: { deliveryStatus: 'skipped' },
                                $unset: { claimToken: 1, claimStartedAt: 1, sendingStartedAt: 1 },
                            }
                        );
                        if (skipped.modifiedCount !== 1) throw new Error('Could not mark opted-out volume alert as skipped.');
                        return { sent: false, skipped: true };
                    }
                    const sending = await StockVolumeAlertModel.updateOne(
                        { _id: alert.id, deliveryStatus: 'claimed', claimToken },
                        { $set: { deliveryStatus: 'sending', sendingStartedAt: new Date() } }
                    );
                    if (sending.modifiedCount !== 1) return { sent: false };
                    try {
                        await sendStockVolumeAlertEmail({
                            userId: alert.userId,
                            email: alert.email,
                            symbol: alert.symbol,
                            company: alert.company,
                            multiplier: alert.thresholdMultiplier,
                            currentVolume: spike.currentVolume,
                            averageVolume: spike.averageVolume,
                        });
                    } catch (error) {
                        console.error('Volume-alert email failed; automatic resend is suppressed to avoid duplicates.', {
                            kind: error instanceof Error ? error.name : 'UnknownError',
                        });
                        await StockVolumeAlertModel.updateOne(
                            { _id: alert.id, deliveryStatus: 'sending', claimToken },
                            {
                                $set: { deliveryStatus: 'failed' },
                                $unset: { claimToken: 1, claimStartedAt: 1, sendingStartedAt: 1 },
                            }
                        ).catch(() => undefined);
                        return { sent: false };
                    }
                    await StockVolumeAlertModel.updateOne(
                        { _id: alert.id, deliveryStatus: 'sending', claimToken },
                        {
                            $set: { deliveryStatus: 'sent' },
                            $unset: { claimToken: 1, claimStartedAt: 1, sendingStartedAt: 1 },
                        }
                    ).catch((error) => {
                        console.error('Volume-alert email was sent but delivery status could not be saved.', {
                            kind: error instanceof Error ? error.name : 'UnknownError',
                        });
                    });
                    return { sent: true };
                });
                const push = await step.run(`push-volume-alert-${alert.id}`, () => sendPushNotificationToUser(alert.userId, {
                    title: `${alert.symbol} volume alert reached`,
                    body: `${alert.symbol} trading volume reached ${alert.thresholdMultiplier.toFixed(2)}× its 20-session average.`,
                    url: `/stocks/${encodeURIComponent(alert.symbol)}`,
                    tag: `signalist-alert-${alert.id}`,
                }));
                return { claimed: true, emailed: delivery.sent, emailSkipped: 'skipped' in delivery && delivery.skipped, pushed: push.sent };
            } catch (error) {
                console.error('Volume alert processing failed; other alerts will continue.', {
                    alertId: alert.id,
                    kind: error instanceof Error ? error.name : 'UnknownError',
                });
                return { claimed: false, emailed: false };
            }
        });

        return {
            success: true,
            checked: alerts.length,
            triggered: results.filter((result) => result.claimed).length,
            emailed: results.filter((result) => result.emailed).length,
            emailSkipped: results.filter((result) => 'emailSkipped' in result && result.emailSkipped).length,
            pushed: results.reduce((total, result) => total + ('pushed' in result ? result.pushed ?? 0 : 0), 0),
            recoveredClaims: recovery.requeued,
            uncertainDeliveries: recovery.markedUncertain,
        };
    }
);