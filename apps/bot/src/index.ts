import "dotenv/config";
import { Telegraf, Markup } from "telegraf";
import cron from "node-cron";
const token=process.env.TELEGRAM_BOT_TOKEN; const miniAppUrl=process.env.MINI_APP_URL;
if(!token) throw new Error("TELEGRAM_BOT_TOKEN is required"); if(!miniAppUrl) throw new Error("MINI_APP_URL is required");
const bot=new Telegraf(token); const apiUrl=(process.env.API_URL||"http://localhost:4000").replace(/\/$/,""); const leaderboardChat=process.env.LEADERBOARD_CHAT_ID;
bot.start(async(ctx)=>ctx.reply("🐾 Welcome to Chloe Runner!\n\nAn independent demo endless runner. Tap below to play.",Markup.inlineKeyboard([Markup.button.webApp("▶ Play Chloe Runner",miniAppUrl)])));
bot.command("help",ctx=>ctx.reply("Use /start to launch the game. Use /leaderboard to view the current top players."));
bot.command("leaderboard",async(ctx)=>{try{const res=await fetch(apiUrl+"/leaderboard");if(!res.ok)throw new Error("API unavailable");const data=await res.json() as {entries:Array<{rank:number;displayName:string;score:number}>};const lines=data.entries.slice(0,10).map(x=>String(x.rank)+". "+x.displayName+" — "+x.score+" pts");await ctx.reply(lines.length?"🏆 Chloe Runner leaderboard\n\n"+lines.join("\n"):"No scores yet. Be the first to play!");}catch{await ctx.reply("The leaderboard is temporarily unavailable. Please try again.");}});
if(leaderboardChat){cron.schedule("0 * * * *",async()=>{try{const res=await fetch(apiUrl+"/leaderboard");if(!res.ok)throw new Error("API unavailable");const data=await res.json() as {entries:Array<{rank:number;displayName:string;score:number}>};const lines=data.entries.slice(0,10).map(x=>String(x.rank)+". "+x.displayName+" — "+x.score+" pts");await bot.telegram.sendMessage(leaderboardChat,lines.length?"🏆 Hourly Chloe Runner leaderboard\n\n"+lines.join("\n"):"🏆 Chloe Runner leaderboard\n\nNo scores yet. Be the first to play!");}catch(error){console.error("Scheduled leaderboard failed",error);}},{timezone:process.env.TZ||"Africa/Lagos"});}
bot.launch().then(()=>console.log("Chloe Telegram bot started"));
process.once("SIGINT",()=>bot.stop("SIGINT")); process.once("SIGTERM",()=>bot.stop("SIGTERM"));