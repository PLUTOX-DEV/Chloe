import { Telegraf, Markup } from "telegraf";
const token=process.env.TELEGRAM_BOT_TOKEN;const miniAppUrl=process.env.MINI_APP_URL;
if(!token)throw new Error("TELEGRAM_BOT_TOKEN is required");if(!miniAppUrl)throw new Error("MINI_APP_URL is required");
const bot=new Telegraf(token);
bot.start(async(ctx)=>{await ctx.reply("🐾 Welcome to Chloe Runner!\n\nAn independent demo endless runner. Tap below to play.",Markup.inlineKeyboard([Markup.button.webApp("▶ Play Chloe Runner",miniAppUrl)]));});
bot.command("help",ctx=>ctx.reply("Use /start to launch the game. Your demo best score is currently stored on your device."));
bot.launch().then(()=>console.log("Chloe Telegram bot started"));
process.once("SIGINT",()=>bot.stop("SIGINT"));process.once("SIGTERM",()=>bot.stop("SIGTERM"));
