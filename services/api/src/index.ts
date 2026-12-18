import express from "express";
import cors from "cors";
import { createHmac, timingSafeEqual } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const app = express();
const prisma = new PrismaClient();
app.use(cors({ origin: true }));
app.use(express.json({ limit: "32kb" }));

function verifyTelegramInitData(initData: string, token: string): Record<string, string> | null {
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");
  const check = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => k + "=" + v).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const expected = createHmac("sha256", secret).update(check).digest("hex");
  const actual = Buffer.from(hash, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  if (actual.length !== expectedBuffer.length || !timingSafeEqual(actual, expectedBuffer)) return null;
  const authDate = Number(params.get("auth_date") || 0);
  if (!authDate || Date.now() / 1000 - authDate > 3600 || authDate > Date.now() / 1000 + 30) return null;
  return Object.fromEntries(params.entries());
}

async function authenticatedPlayer(initData: unknown) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || typeof initData !== "string") return null;
  const data = verifyTelegramInitData(initData, token);
  if (!data) return null;
  let user: { id?: number; first_name?: string; username?: string };
  try { user = JSON.parse(data.user || "null"); } catch { return null; }
  if (!user?.id || !user.first_name) return null;
  return prisma.player.upsert({
    where: { telegramId: BigInt(user.id) },
    update: { firstName: user.first_name, username: user.username },
    create: { telegramId: BigInt(user.id), firstName: user.first_name, username: user.username }
  });
}

app.get("/health", (_req, res) => res.json({ ok: true, service: "chloe-api" }));

app.post("/auth/telegram", async (req, res) => {
  const player = await authenticatedPlayer(req.body?.initData);
  if (!player) return res.status(401).json({ error: "Invalid, expired, or missing Telegram init data." });
  return res.json({ player: { id: player.id, firstName: player.firstName, username: player.username, bestScore: player.bestScore, totalGames: player.totalGames } });
});

app.post("/scores", async (req, res) => {
  const player = await authenticatedPlayer(req.body?.initData);
  if (!player) return res.status(401).json({ error: "Telegram authentication failed." });
  const score = Number(req.body?.score);
  const duration = Number(req.body?.duration);
  if (!Number.isSafeInteger(score) || score < 0 || score > 100000 || !Number.isSafeInteger(duration) || duration < 1 || duration > 3600) {
    return res.status(400).json({ error: "Invalid score or duration." });
  }
  // Basic plausibility guard only. Client-side gameplay is not cheat-proof.
  if (score > duration * 10) return res.status(422).json({ error: "Score exceeds the current plausibility limit." });
  const [, updated] = await prisma.$transaction([
    prisma.gameSession.create({ data: { playerId: player.id, score, duration } }),
    prisma.player.update({ where: { id: player.id }, data: { bestScore: Math.max(player.bestScore, score), totalGames: { increment: 1 } } })
  ]);
  return res.status(201).json({ saved: true, bestScore: updated.bestScore, totalGames: updated.totalGames });
});

app.get("/leaderboard", async (_req, res) => {
  const players = await prisma.player.findMany({
    orderBy: [{ bestScore: "desc" }, { updatedAt: "asc" }],
    take: 100,
    select: { firstName: true, username: true, bestScore: true }
  });
  return res.json({ entries: players.map((p, i) => ({ rank: i + 1, displayName: p.username ? "@" + p.username : p.firstName, score: p.bestScore })) });
});

const port = Number(process.env.API_PORT || 4000);
app.listen(port, () => console.log("Chloe API listening on " + port));
