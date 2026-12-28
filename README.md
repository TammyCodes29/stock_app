# Signalist

Signalist is a stock-market dashboard built with Next.js, Better Auth, MongoDB, Finnhub, TradingView, Inngest, OpenRouter, and Nodemailer.

## Getting Started

Install dependencies, then create a `.env.local` file in the project root and fill in the required values locally. The `.env.example` file is intentionally not present; do not commit real credentials.

```powershell
npm install
```

Required integrations: `MONGODB_URI`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `FINNHUB_API_KEY`, an `OPENROUTER_API_KEY` for AI email generation, and Gmail SMTP credentials (`NODEMAILER_EMAIL`, `NODEMAILER_PASSWORD`). Finnhub requests run on the server and read only `FINNHUB_API_KEY`; do not use a `NEXT_PUBLIC_` prefix. If your local key is currently named `NEXT_PUBLIC_FINNHUB_API_KEY`, rename just the variable to `FINNHUB_API_KEY` in `.env.local` and restart the app. If a Finnhub key was previously exposed in a client bundle or shared, rotate it. Keep real credentials in `.env.local` or your hosting provider’s secret settings; never commit them. For the requested sender address to be accepted, configure it as a verified Gmail sending alias or use its actual mail provider.

Start the app with `npm run dev`, then open [http://localhost:3000](http://localhost:3000). Signed-in users can view market widgets, search stocks, inspect company data, news and provider-calculated sentiment, manage a personal watchlist and notes, create price and volume-spike alerts, view a 30-day earnings calendar, and receive scheduled market-news email summaries.

## Market features

The earnings calendar and daily volume history use Finnhub's `/calendar/earnings` and `/stock/candle` endpoints. Volume alerts compare the latest daily candle with the previous 20 sessions and can send one email when the chosen multiple is reached. The stock news-sentiment card uses Finnhub's `/news-sentiment` endpoint; this is provider-calculated sentiment, not an AI recommendation, and may be unavailable on some Finnhub plans. Unavailable premium/provider data is shown as unavailable rather than replaced with invented values.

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

The daily market-news email is scheduled for 12:00 UTC. Active price and volume alerts are checked every 15 minutes by default; set `PRICE_ALERT_CHECK_CRON` to a valid Inngest cron expression to change the schedule. Scheduled price checks bypass the normal short quote cache, and independent symbols/recipients are processed with bounded concurrency so a single provider or SMTP failure does not stop the rest of the batch. Leave both the Next.js app and Inngest Dev Server running while testing locally. The configured SMTP account must be able to send messages, and the Finnhub key must have access to the relevant endpoints.

Price and volume alerts are atomically claimed and moved through `pending`, `claimed`, `sending`, `sent`, and `failed`; deletion is refused while delivery is claimed or sending. This prevents overlapping runs and most retries from resending an alert. SMTP and MongoDB cannot provide a shared exactly-once transaction: if the process stops after SMTP accepts a message but before the final database status update, the alert remains in `sending` and is intentionally not auto-retried to avoid a duplicate. Review that state before any manual recovery.

## WakaTime for external edits

The WebStorm project watcher in `.idea/watcherTasks.xml` runs `scripts/wakatime-write.ps1` on external file writes, including Junie edits. It uses the installed WakaTime CLI and its existing local configuration (or `WAKATIME_CLI_LOCATION`); no API key is stored in this repository. The helper excludes environment/secrets files, IDE metadata, dependencies, and generated output. It tracks qualifying external writes generally—not only Junie writes—so Git operations may also produce heartbeats. In WebStorm, check **Settings → Tools → File Watchers** and ensure **WakaTime external writes** is enabled with **Trigger the watcher on external changes** enabled; reopen the project if the watcher does not appear.

Run the deterministic unit tests with `npm test`. They cover price/volume threshold rules, action-input validation and user scoping, Finnhub response parsing and mocked retries/failures, email escaping/template replacement, stable date ranges, and independent bounded concurrency. They do not contact Finnhub, MongoDB, OpenRouter, Inngest Cloud, or SMTP.

Run the browser smoke tests with `npm run playwright:install` once to install Chromium, then `npm run test:smoke`. Playwright checks the sign-in/sign-up pages, the signed-out watchlist redirect, and the Inngest route without submitting a form, creating an account, or sending an event. It reuses a local server on `http://localhost:3000` when available, otherwise starts Next.js there. The auth page checks use the app's normal Better Auth session lookup, so `.env.local` must contain a working `MONGODB_URI` and MongoDB must be reachable. Use `npm run test:smoke:headed` to watch the browser; set `PLAYWRIGHT_BASE_URL` to test a server on another URL instead of starting one. If Google Chrome is installed, PowerShell can use it instead of Playwright's downloaded Chromium with `$env:PLAYWRIGHT_CHANNEL='chrome'; npm run test:smoke`.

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
