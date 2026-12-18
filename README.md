# Chloe Runner

An independent proposal for a Chloe-themed Telegram Mini App endless runner. This is not an official Chloe Mood Coin product or an endorsed partnership.

## Repository structure

- `apps/mini-app` — React, Vite, TypeScript and Phaser 3 browser game.
- `apps/bot` — Telegraf bot with a Telegram Mini App launch button.
- `services/api` — Express API with Telegram Web App init-data verification, score submission and leaderboard endpoints.
- `packages/database` — Prisma schema for players and game sessions.

## Stack

Node.js 20+, npm workspaces, React, Phaser 3, Express, Telegraf, PostgreSQL and Prisma.

## Local setup

1. Install Node.js 20 or newer and PostgreSQL.
2. Copy `.env.example` to `.env` and set `DATABASE_URL`, `TELEGRAM_BOT_TOKEN` and `MINI_APP_URL`.
3. Run `npm install`.
4. Run `npm run db:generate`, then `npm run db:push`.
5. Start the API with `npm run dev:api`.
6. Start the game with `npm run dev:game`.
7. Start the bot with `npm run dev:bot`.

For local browser testing, open the Vite URL. Telegram identity and global score submission require launching through Telegram with a configured bot and API.

## Current milestone

Implemented:
- Playable Phaser endless-runner prototype with jump, obstacles, increasing speed, score and local personal best.
- Telegram Web App init-data verification on the API.
- Player upsert and PostgreSQL models for players and game sessions.
- Score submission endpoint with basic plausibility checks.
- Top-100 all-time leaderboard endpoint.
- Telegram bot `/start` launch button.
- GitHub Actions build workflow.

Not yet implemented:
- Admin dashboard and granular admin management UI.
- Daily/weekly leaderboard periods and scheduled channel posts.
- Quests, streaks and rewards.
- Private wallet submission/encryption.
- Stronger server-authoritative anti-cheat, load testing and production deployment.

The current client-side runner is a prototype. A plausibility check does not make scores cheat-proof. Do not use scores for financial or token rewards until authoritative game simulation and independent security review are in place.

## Brand and rewards

Obtain written permission before using official Chloe artwork, presenting this project as affiliated, or launching publicly under the Chloe brand. Do not promise or distribute tokens or airdrops without explicit written authorization.

## Security

Never commit real bot tokens, database credentials or production secrets. Configure secrets in your hosting provider. Restrict CORS to the deployed Mini App origin before production.
