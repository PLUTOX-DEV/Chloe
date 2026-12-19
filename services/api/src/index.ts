import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { createHmac, timingSafeEqual, createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const app = express();
const prisma = new PrismaClient();
const allowedOrigins = (process.env.MINI_APP_ORIGIN || "").split(",").map(v => v.trim()).filter(Boolean);
app.use(helmet());
app.use(cors({ origin(origin, cb) { if (!origin || allowedOrigins.includes(origin)) return cb(null, true); return cb(new Error("Origin not allowed")); } }));
app.use(express.json({ limit: "32kb" }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: "draft-7", legacyHeaders: false }));

function verifyInitData(initData: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) return null;
  params.delete("hash");
  const check = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k,v]) => `${k}=${v}`).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const expected = createHmac("sha256", secret).update(check).digest("hex");
  const actual = Buffer.from(hash, "hex"), expectedBytes = Buffer.from(expected, "hex");
  if (actual.length !== expectedBytes.length || !timingSafeEqual(actual, expectedBytes)) return null;
  const authDate = Number(params.get("auth_date") || 0), now = Date.now() / 1000;
  if (!authDate || now - authDate > 3600 || authDate > now + 30) return null;
  try {
    const user = JSON.parse(params.get("user") || "null");
    if (!user?.id || !user?.first_name) return null;
    return { id: String(user.id), firstName: String(user.first_name), username: user.username ? String(user.username) : null };
  } catch { return null; }
}
function walletKey() { const key=process.env.WALLET_ENCRYPTION_KEY || ""; if (!/^[a-f0-9]{64}$/i.test(key)) throw new Error("WALLET_ENCRYPTION_KEY must be a 32-byte hex key"); return Buffer.from(key,"hex"); }
function encryptWallet(value:string) { const iv=randomBytes(12); const cipher=createCipheriv("aes-256-gcm",walletKey(),iv); const encrypted=Buffer.concat([cipher.update(value,"utf8"),cipher.final()]); return [iv.toString("hex"),cipher.getAuthTag().toString("hex"),encrypted.toString("hex")].join(":"); }
function decryptWallet(value:string|null) { if(!value)return null; try { const [iv,tag,data]=value.split(":"); const decipher=createDecipheriv("aes-256-gcm",walletKey(),Buffer.from(iv,"hex")); decipher.setAuthTag(Buffer.from(tag,"hex")); return Buffer.concat([decipher.update(Buffer.from(data,"hex")),decipher.final()]).toString("utf8"); } catch { return null; } }
async function getPlayer(initData: unknown) {
  if (typeof initData !== "string") return null;
  const user = verifyInitData(initData);
  if (!user) return null;
  return prisma.player.upsert({
    where: { telegramId: BigInt(user.id) },
    update: { firstName: user.firstName, username: user.username },
    create: { telegramId: BigInt(user.id), firstName: user.firstName, username: user.username }
  });
}
async function requireAdmin(req: express.Request, res: express.Response) {
  const player = await getPlayer(req.header("x-telegram-init-data"));
  if (!player) { res.status(401).json({ error: "Telegram authentication required." }); return null; }
  const admins = (process.env.ADMIN_TELEGRAM_IDS || "").split(",").map(x => x.trim()).filter(Boolean);
  if (!admins.includes(player.telegramId.toString())) { res.status(403).json({ error: "Admin access denied." }); return null; }
  return player;
}

app.get("/health", (_req,res) => res.json({ ok: true, service: "chloe-api" }));
app.post("/auth/telegram", async (req,res) => {
  const player = await getPlayer(req.body?.initData);
  if (!player) return res.status(401).json({ error: "Invalid, expired, or missing Telegram init data." });
  return res.json({ player: { id: player.id, firstName: player.firstName, username: player.username, bestScore: player.bestScore, totalGames: player.totalGames } });
});
app.post("/scores", rateLimit({ windowMs: 60 * 1000, limit: 20, standardHeaders: "draft-7", legacyHeaders: false }), async (req,res) => {
  const player = await getPlayer(req.body?.initData);
  if (!player) return res.status(401).json({ error: "Telegram authentication failed." });
  const score = Number(req.body?.score), duration = Number(req.body?.duration);
  if (!Number.isSafeInteger(score) || score < 0 || score > 100000 || !Number.isSafeInteger(duration) || duration < 1 || duration > 3600 || score > duration * 10)
    return res.status(400).json({ error: "Invalid score or duration." });
  const [, updated] = await prisma.$transaction([
    prisma.gameSession.create({ data: { playerId: player.id, score, duration } }),
    prisma.player.update({ where: { id: player.id }, data: { bestScore: Math.max(player.bestScore, score), totalGames: { increment: 1 } } })
  ]);
  return res.status(201).json({ saved: true, bestScore: updated.bestScore, totalGames: updated.totalGames });
});
app.get("/leaderboard", async (_req,res) => {
  const rows = await prisma.player.findMany({ where: { bestScore: { gt: 0 } }, orderBy: [{ bestScore: "desc" }, { updatedAt: "asc" }], take: 100, select: { firstName: true, username: true, bestScore: true } });
  return res.json({ entries: rows.map((p,i) => ({ rank: i+1, displayName: p.username ? "@" + p.username : p.firstName, score: p.bestScore })) });
});
app.get("/quests", async (_req,res) => res.json({ quests: await prisma.quest.findMany({ where: { active: true }, orderBy: { createdAt: "desc" } }) }));
app.put("/profile/wallet", async (req,res) => {
  const player = await getPlayer(req.body?.initData);
  if (!player) return res.status(401).json({ error: "Telegram authentication failed." });
  const address = String(req.body?.address || "").trim();
  if (address && !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) return res.status(400).json({ error: "Enter a valid Solana public address." });
  let encrypted:string|null=null; if(address){ try { encrypted=encryptWallet(address); } catch { return res.status(503).json({error:"Wallet encryption is not configured. Contact the administrator."}); } }
  await prisma.player.update({ where: { id: player.id }, data: { walletAddress: encrypted } });
  return res.json({ saved: true });
});

app.get("/admin/overview", async (req,res) => {
  if (!await requireAdmin(req,res)) return;
  const [players, games, points, topPlayers, recentPlayers, activeQuests] = await Promise.all([
    prisma.player.count(), prisma.gameSession.count(), prisma.gameSession.aggregate({ _sum: { score: true } }),
    prisma.player.findMany({ orderBy: { bestScore: "desc" }, take: 10, select: { id:true, firstName:true, username:true, bestScore:true, totalGames:true, walletAddress:true } }),
    prisma.player.findMany({ orderBy: { createdAt: "desc" }, take: 10, select: { id:true, firstName:true, username:true, bestScore:true, totalGames:true, createdAt:true } }),
    prisma.quest.count({ where: { active:true } })
  ]);
  return res.json({ players, games, scoreSum: points._sum.score || 0, activeQuests, topPlayers: topPlayers.map(p=>({...p,walletAddress:undefined})), recentPlayers });
});
app.get("/admin/players", async (req,res) => {
  if (!await requireAdmin(req,res)) return;
  const q = String(req.query.q || "").slice(0,80);
  const players = await prisma.player.findMany({ where: q ? { OR: [{ firstName:{contains:q,mode:"insensitive"} },{ username:{contains:q,mode:"insensitive"} }] } : {}, orderBy:{createdAt:"desc"}, take:100, select:{id:true,telegramId:true,firstName:true,username:true,bestScore:true,totalGames:true,walletAddress:true,createdAt:true} });
  return res.json({ players: players.map(p=>({...p,telegramId:p.telegramId.toString(),walletAddress:decryptWallet(p.walletAddress)})) });
});
app.delete("/admin/players/:id", async (req,res) => {
  if (!await requireAdmin(req,res)) return;
  await prisma.player.delete({ where: { id: req.params.id } });
  return res.json({ deleted:true });
});
app.get("/admin/quests", async (req,res) => {
  if (!await requireAdmin(req,res)) return;
  return res.json({ quests: await prisma.quest.findMany({orderBy:{createdAt:"desc"}}) });
});
app.post("/admin/quests", async (req,res) => {
  if (!await requireAdmin(req,res)) return;
  const title=String(req.body?.title||"").trim(), description=String(req.body?.description||"").trim(), points=Number(req.body?.points||0), url=String(req.body?.url||"").trim();
  if (!title || !description || !Number.isInteger(points) || points<0 || points>100000) return res.status(400).json({error:"Provide a title, description and valid points."});
  const quest=await prisma.quest.create({data:{title,description,points,url:url||null}});
  return res.status(201).json({quest});
});
app.delete("/admin/quests/:id", async (req,res) => {
  if (!await requireAdmin(req,res)) return;
  await prisma.quest.delete({where:{id:req.params.id}});
  return res.json({deleted:true});
});
app.post("/admin/announcements", async (req,res) => {
  if (!await requireAdmin(req,res)) return;
  const title=String(req.body?.title||"").trim(), message=String(req.body?.message||"").trim();
  if (!title || !message) return res.status(400).json({error:"Title and message are required."});
  const announcement=await prisma.announcement.create({data:{title,message,published:false}});
  return res.status(201).json({announcement});
});

app.post("/admin/announcements/:id/publish", async (req,res) => {
  if (!await requireAdmin(req,res)) return;
  const chatId=process.env.ANNOUNCEMENT_CHAT_ID, token=process.env.TELEGRAM_BOT_TOKEN;
  if (!chatId || !token) return res.status(503).json({error:"Set ANNOUNCEMENT_CHAT_ID and TELEGRAM_BOT_TOKEN on the API service."});
  const item=await prisma.announcement.findUnique({where:{id:req.params.id}});
  if(!item) return res.status(404).json({error:"Announcement not found."});
  if(item.published) return res.status(409).json({error:"Announcement already published."});
  const sent=await fetch("https://api.telegram.org/bot"+token+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:chatId,text:"📢 "+item.title+"\n\n"+item.message})});
  const result=await sent.json() as {ok?:boolean;description?:string};
  if(!sent.ok || !result.ok) return res.status(502).json({error:result.description||"Telegram delivery failed."});
  await prisma.announcement.update({where:{id:item.id},data:{published:true}});
  return res.json({published:true});
});

app.get("/admin/announcements", async (req,res) => {
  if (!await requireAdmin(req,res)) return;
  return res.json({announcements:await prisma.announcement.findMany({orderBy:{createdAt:"desc"},take:50})});
});

const port=Number(process.env.PORT||process.env.API_PORT||4000);
app.listen(port,()=>console.log(`Chloe API listening on ${port}`));
process.on("SIGTERM",async()=>{await prisma.$disconnect();process.exit(0);});
