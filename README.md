# Signalist

Signalist is a stock-market dashboard built with Next.js, Better Auth, MongoDB, Finnhub, TradingView, Inngest, OpenRouter, and Nodemailer.

## Getting Started

Install dependencies, then copy the environment template and fill in the values locally:

```powershell
npm install
Copy-Item .env.example .env.local
```

Required integrations: a MongoDB connection string, Better Auth secret and base URL, a Finnhub API key, an OpenRouter API key, and Gmail SMTP credentials (Google App Password). Keep real credentials in `.env.local` or your hosting provider’s secret settings; never commit them. For the requested sender address to be accepted, configure it as a verified Gmail sending alias or use its actual mail provider.

Start the app with `npm run dev`, then open [http://localhost:3000](http://localhost:3000). Signed-in users can view market widgets, search stocks, inspect company data and news, manage a personal watchlist and notes, create price alerts, and receive scheduled market-news email summaries.

## Inngest local development

The welcome-email function uses OpenRouter for its AI-generated introduction. Set `OPENROUTER_API_KEY` in your local `.env` or `.env.local` file; optionally set `OPENROUTER_MODEL` to a model available on OpenRouter. The default is `openrouter/free`, which may be rate-limited or have changing model availability. For a fixed model, `openai/gpt-4o-mini` is currently available through OpenRouter and may require account credits. Keep the key server-side and never commit it.

The project pins `inngest-cli` as a development dependency and allows only its install script in `package.json`. This approval is needed because npm 12 blocks dependency install scripts by default, while the Inngest CLI's install script downloads the platform-specific executable.

Run the app and Inngest Dev Server in separate terminals from the project root:

```powershell
npm run dev
```

```powershell
npm run inngest:dev
```

Open [http://localhost:8288](http://localhost:8288). The Dev Server should discover the `signalist` app and its `sign-up-email`, `daily-news-summary`, and `check-price-alerts` functions. If discovery does not find the app, provide the actual Next.js port explicitly, for example: `npm run inngest:dev -- -u http://localhost:3001/api/inngest`.

The daily market-news email is scheduled for 12:00 UTC. Active price alerts are checked every 15 minutes; each alert sends once after its upper or lower threshold is reached, then becomes inactive. Leave both the Next.js app and Inngest Dev Server running while testing locally. The configured SMTP account must be able to send messages, and the Finnhub key must have access to quote and news endpoints.

Use `npm run inngest:dev` rather than a bare `npx inngest-cli@latest dev`; the project command uses the pinned local CLI and avoids stale shared `npx` caches. For a one-off `npx` run with npm 12, explicitly allow the CLI's install script with `--allow-scripts=inngest-cli --ignore-scripts=false`. If a previous `npx` install skipped that script, its cached copy may still be incomplete; use a fresh npm cache or the project command.

The local Dev Server is separate from the hosted Inngest dashboard. To list a deployed app in Inngest Cloud, deploy the app with its `/api/inngest` endpoint publicly reachable, then sync that endpoint in the dashboard under **Apps** (or use your hosting provider's Inngest integration).

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
