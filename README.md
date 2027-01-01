# Signalist

Signalist is a stock-market dashboard built with Next.js, Better Auth, MongoDB, Finnhub, TradingView, Inngest, OpenRouter, and Nodemailer.

## Getting Started

Install dependencies, then create a `.env.local` file in the project root and fill in the required values locally. The `.env.example` file is intentionally not present; do not commit real credentials.

```powershell
npm install
```

Required integrations: `MONGODB_URI`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `FINNHUB_API_KEY`, an `OPENROUTER_API_KEY` for AI email generation, and Gmail SMTP credentials (`NODEMAILER_EMAIL`, `NODEMAILER_PASSWORD`). Finnhub requests run on the server and read only `FINNHUB_API_KEY`; do not use a `NEXT_PUBLIC_` prefix. If your local key is currently named `NEXT_PUBLIC_FINNHUB_API_KEY`, rename just the variable to `FINNHUB_API_KEY` in `.env.local` and restart the app. If a Finnhub key was previously exposed in a client bundle or shared, rotate it. Keep real credentials in `.env.local` or your hosting provider’s secret settings; never commit them. For the requested sender address to be accepted, configure it as a verified Gmail sending alias or use its actual mail provider.

Push notifications are optional. To enable them, create VAPID keys as described below and configure `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT` in `.env.local` and the deployment environment. Email alerts work without these values.

Start the app with `npm run dev`, then open [http://localhost:3000](http://localhost:3000). Signed-in users can view market widgets, search stocks, inspect company data, news and provider-calculated sentiment, manage a personal watchlist and notes, create price and volume-spike alerts, view a 30-day earnings calendar, and receive scheduled market-news email summaries.

## Market features

The earnings calendar and daily volume history use Finnhub's `/calendar/earnings` and `/stock/candle` endpoints. Volume alerts compare the latest daily candle with the previous 20 sessions and can send one email when the chosen multiple is reached. The stock news-sentiment card uses Finnhub's `/news-sentiment` endpoint; this is provider-calculated sentiment, not an AI recommendation, and may be unavailable on some Finnhub plans. Unavailable premium/provider data is shown as unavailable rather than replaced with invented values.

## Email preferences and unsubscribe

Signed-in users can open the avatar menu → **Email notification settings** to independently enable or disable daily market-news, price-alert, and volume-alert emails. Existing accounts without saved preferences remain opted in so this update does not silently stop their current emails. The same preferences are updated by the category-specific unsubscribe links in those recurring emails; opening a link shows a confirmation page, while email clients that support RFC 8058 can use the one-click unsubscribe headers. Verification and welcome emails are account-related messages and are not controlled by these recurring-email preferences. Browser push notifications have separate settings.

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

Open [http://localhost:8288](http://localhost:8288). The Dev Server should discover the `signalist` app and its `sign-up-email`, `daily-news-summary`, `check-price-alerts`, and `check-volume-alerts` functions. If discovery does not find the app, provide the actual Next.js port explicitly, for example: `npm run inngest:dev -- -u http://localhost:3001/api/inngest`.

The daily market-news email is scheduled for 12:00 UTC. Active price and volume alerts are checked every 15 minutes by default; set `PRICE_ALERT_CHECK_CRON` to a valid Inngest cron expression to change the schedule. Scheduled price checks bypass the normal short quote cache, and independent symbols/recipients are processed with bounded concurrency so a single provider or SMTP failure does not stop the rest of the batch. Leave both the Next.js app and Inngest Dev Server running while testing locally. The configured SMTP account must be able to send messages, and the Finnhub key must have access to the relevant endpoints.

Price and volume alerts are atomically claimed and moved through `pending`, `claimed`, `sending`, `sent`, and `failed`; older triggered records without delivery history are shown as `unknown`. A stale `claimed` alert is safely returned to `pending` after 10 minutes; a stale `sending` alert becomes failed/uncertain after 30 minutes and is not automatically resent because SMTP may already have accepted the email. The alert screens refresh while a delivery is in progress, and deletion is blocked while a current claim or send is active.

## Push notifications (optional)

A PWA (Progressive Web App) is a normal website with a small browser-readable manifest and service worker. The manifest describes the app name/icon and lets supported browsers offer an install-to-home-screen experience; the service worker is a background script that can receive a push message and show a notification even when the page is closed. This project uses the service worker for notifications and an installable app shell; it does **not** cache pages for offline use.

To configure web push:

1. Run `npm run push:generate-vapid-keys` in the project terminal. It prints a public and private key. Store them once and reuse the same pair; changing the pair invalidates existing device subscriptions. Do not paste the private key into chat or commit it.
2. Set `VAPID_PUBLIC_KEY` to the public key, `VAPID_PRIVATE_KEY` to the private key, and `VAPID_SUBJECT` to a contact such as `mailto:you@example.com` in `.env.local` and your hosting provider's environment settings. The public key is sent to the browser only when a signed-in user opens notification settings; the private key stays on the server.
3. Use HTTPS (localhost is treated as secure for development), sign in, open the avatar menu → **Stock alert notifications**, and choose **Enable push notifications**. The browser asks for permission only after that click. Each browser/device has its own subscription; up to ten devices can be linked to one account. Turning notifications off or signing out removes the current device subscription.
4. Keep the Inngest app synced and let a price or volume alert trigger. The server sends a push message to that user's registered devices; clicking it opens the related stock page. Email delivery remains a separate channel and is unaffected when push is unavailable.

The app cannot force a notification to appear: the user must grant browser permission, the OS must allow notifications, and the browser/device must support web push. On iPhone and iPad, the site generally must be added to the Home Screen first. A denied permission usually has to be changed in the browser's site settings. Avoid storing subscription endpoints in logs; they are sensitive delivery addresses.

## WakaTime for external edits

The WebStorm project watcher in `.idea/watcherTasks.xml` is **disabled by default** because it is a machine-specific Windows/PowerShell integration. If you choose to enable it locally, it calls `scripts/wakatime-write.ps1` for qualifying external file writes, including Junie edits, and uses the installed WakaTime CLI's local configuration (or `WAKATIME_CLI_LOCATION`); no API key is stored here. The helper excludes environment/secrets files, IDE metadata, dependencies, and generated output. It tracks qualifying external writes generally—not only Junie writes—so Git operations may also produce heartbeats. Enable **WakaTime external writes** in WebStorm's **Settings → Tools → File Watchers** only on a machine where PowerShell and the local WakaTime CLI are configured; ensure **Trigger the watcher on external changes** is checked.

Run the deterministic unit tests with `npm test`. They cover price/volume threshold rules, action-input validation and user scoping, alert recovery cutoffs, push-subscription validation, avatar file signatures, Finnhub response parsing and mocked retries/failures, email escaping/template replacement, stable date ranges, and independent bounded concurrency. They do not contact Finnhub, MongoDB, OpenRouter, Inngest Cloud, push providers, or SMTP.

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
