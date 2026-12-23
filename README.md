This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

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

Open [http://localhost:8288](http://localhost:8288). The Dev Server should discover the `signalist` app and its `sign-up-email` function. If discovery does not find the app, provide its actual Next.js port explicitly, for example: `npm run inngest:dev -- -u http://localhost:3001/api/inngest`.

Use `npm run inngest:dev` rather than a bare `npx inngest-cli@latest dev`; the project command uses the pinned local CLI and avoids stale shared `npx` caches. For a one-off `npx` run with npm 12, explicitly allow the CLI's install script with `--allow-scripts=inngest-cli --ignore-scripts=false`. If a previous `npx` install skipped that script, its cached copy may still be incomplete; use a fresh npm cache or the project command.

The local Dev Server is separate from the hosted Inngest dashboard. To list a deployed app in Inngest Cloud, deploy the app with its `/api/inngest` endpoint publicly reachable, then sync that endpoint in the dashboard under **Apps** (or use your hosting provider's Inngest integration).

You can start editing the page by modifying `app/(root)`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
