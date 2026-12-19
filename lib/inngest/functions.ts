import {inngest} from "@/lib/inngest/client";
import {PERSONALIZED_WELCOME_EMAIL_PROMPT} from "@/lib/inngest/prompts";
import {sendWelcomeEmail} from "@/lib/nodemailer";

export const sendSignUpEmail = inngest.createFunction(
    {
        id: "sign-up-email",
        triggers: [{ event: "app/user.created" }],
    },
    async ({ event, step }) => {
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

// export const sendDailyNewsSummary = inngest.createFunction(
//     { id: "Send daily news summary" },
//     { event: "news/daily" },
//     async ({ step }) => {
//
//     }
// );