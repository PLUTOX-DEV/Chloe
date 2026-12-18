# Chloe Runner

An independent, unofficial proposal for a Chloe-themed Telegram Mini App endless runner. This is not an official Chloe Mood Coin product or an endorsed partnership.

## Monorepo

- `apps/mini-app` — React, Vite, TypeScript and Phaser 3 game; Telegram profile bootstrap, score sync, leaderboard, quests and private wallet form.
- `apps/admin` — responsive Telegram-authenticated admin console for metrics, player search/deletion, quest management and announcement drafts.
- `apps/bot` — Telegraf bot with `/start`, `/help`, `/leaderboard` and optional hourly leaderboard posting.
- `services/api` — Express API, Telegram init-data verification, score persistence, leaderboard, quests, admin APIs and encrypted wallet storage.
- `packages/database` — Prisma schema for players, game sessions, quests and announcements.

## Stack

Node.js 20+, npm workspaces, React, Phaser 3, Express, Telegraf, PostgreSQL, Prisma and TypeScript.

## Local setup

1. Install Node.js 20+ and PostgreSQL.
2. Run `npm install` at the repository root.
3. Copy `services/api/.env.example` to `services/api/.env`; configure the database, bot token, admin Telegram IDs, Mini App origin and wallet encryption key.
4. Copy `apps/bot/.env.example` to `apps/bot/.env`; configure the same bot token, public Mini App URL, API URL and optional leaderboard chat ID.
5. Set `VITE_API_URL=http://localhost:4000` in the root `.env` file for the Vite apps.
6. Run `npm run db:generate`, then `npm run db:push` for local development. For a fresh production database, run `npm run db:migrate` to apply the checked-in SQL migration.
7. In separate terminals run `npm run dev:api`, `npm run dev:game`, `npm run dev:admin` and `npm run dev:bot`.

The API and bot load their own workspace-level `.env` files. The Vite apps load the root `.env`. For Telegram testing, expose the Mini App and API over HTTPS and configure the bot's Mini App URL with BotFather.

## Required environment

API:
- `DATABASE_URL`
- `TELEGRAM_BOT_TOKEN`
- `ADMIN_TELEGRAM_IDS` — comma-separated numeric Telegram user IDs.
- `MINI_APP_ORIGIN` — comma-separated allowed browser origins.
- `WALLET_ENCRYPTION_KEY` — 32-byte key encoded as 64 hex characters. Generate with `openssl rand -hex 32`.

Bot:
- `TELEGRAM_BOT_TOKEN`
- `MINI_APP_URL`
- `API_URL`
- `LEADERBOARD_CHAT_ID` — optional; when set, the bot posts the top 10 hourly. Add the bot to the target group/channel and grant permission to post.

## Current implementation

- Playable Phaser endless runner with touch/keyboard jump, obstacles, collision, scoring and difficulty progression.
- Telegram Mini App identity verification using signed init data and freshness checks.
- Persistent player profiles and game sessions.
- Score submission with basic plausibility limits.
- Public top-100 all-time leaderboard.
- Quest listing and admin quest creation/deletion.
- Telegram-authenticated admin APIs and dashboard; admin allowlist is enforced server-side.
- Player deletion removes the associated game sessions through cascading relation.
- Optional Solana address submission; addresses are AES-256-GCM encrypted before storage and only returned by the admin player endpoint.
- Bot commands and optional hourly leaderboard publishing.
- Announcement draft storage in the admin API.
- GitHub Actions workflow runs Prisma generation and workspace builds.

## Important production limitations

This repository is an MVP foundation, not a security-audited production game. Scores are still produced by a client-side Phaser simulation. The API applies basic plausibility checks, but this is not robust anti-cheat and must not be used to determine token or financial rewards. A server-authoritative simulation or replay-verification design and independent security review are required before rewards.

Quest points are currently informational; quest completion verification, reward issuance, daily/weekly leaderboard periods, and announcement delivery workflows need additional implementation. Configure secrets in hosting environments, use HTTPS, restrict CORS to exact deployed origins, enable database backups, and monitor API errors before public launch.

## Brand and rewards

Obtain written permission before using official Chloe artwork, presenting this project as affiliated, or launching publicly under the Chloe brand. Do not promise or distribute tokens or airdrops without explicit authorization.
