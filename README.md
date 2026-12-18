# Chloe Runner

An independent, non-official proposal for a Chloe-themed Telegram Mini App endless runner. This repository is a development starter, not an endorsed Chloe Mood Coin product.

## Monorepo

- `apps/mini-app`: React, Vite, TypeScript and Phaser runner.
- `services/api`: Express API, Telegram init-data verification and Prisma persistence.
- `apps/bot`: Telegraf bot that launches the Mini App.
- `packages/database`: Prisma schema.

## Requirements

Node.js 20+, npm 10+, PostgreSQL. Redis is planned for scheduled jobs and can be added when leaderboard publishing is implemented.

## Local setup

1. Copy `.env.example` to `.env` and fill in secrets.
2. Install dependencies: `npm install`.
3. Generate Prisma client: `npm run db:generate`.
4. Apply migrations: `npm run db:push`.
5. Start the API, bot and Mini App in separate terminals using the scripts in each workspace.

Never commit real bot tokens, database credentials, or Telegram secrets.

## Current implementation

The initial scaffold includes the playable browser runner, Telegram Web App identity verification on the API, database models, and a bot launch command. Production deployment, admin RBAC/dashboard, scheduled leaderboards, wallet custody/encryption, and robust server-authoritative anti-cheat are follow-up milestones.

## Brand and rewards notice

This is an independent proposal. Obtain written permission before using official Chloe artwork/branding or presenting the project as affiliated. Do not promise token rewards or distribute tokens without explicit authorization.
