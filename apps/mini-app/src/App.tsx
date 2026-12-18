/// <reference types="vite/client" />
import { useCallback, useEffect, useRef, useState } from "react";
import Phaser from "phaser";

declare global { interface Window { Telegram?: { WebApp?: { ready: () => void; expand: () => void; initData: string; initDataUnsafe?: { user?: { first_name?: string } } } } } }

function Runner({ onScore, onOver }: { onScore: (n: number) => void; onOver: (n: number, duration: number) => void }) {
 const mount = useRef<HTMLDivElement>(null);
 useEffect(() => {
  if (!mount.current) return;
  class GameScene extends Phaser.Scene {
   player!: Phaser.GameObjects.Rectangle; obstacles: Phaser.GameObjects.Rectangle[] = []; score = 0; speed = 270; spawn = 0; tick = 0; ended = false; startedAt = Date.now();
   constructor(){ super("runner"); }
   create(){
    const w=this.scale.width,h=this.scale.height;
    this.add.rectangle(w/2,h/2,w,h,0x171725); this.add.rectangle(w/2,h-24,w,4,0x9d8cff);
    this.player=this.add.rectangle(76,h-49,34,38,0xffc4d8);
    this.physics.add.existing(this.player);
    const body=this.player.body as Phaser.Physics.Arcade.Body; body.setGravityY(1250); body.setCollideWorldBounds(true);
    this.physics.world.setBounds(0,0,w,h-26);
    const jump=()=>{ if(this.ended)return; const b=this.player.body as Phaser.Physics.Arcade.Body; if(b.blocked.down||b.touching.down)b.setVelocityY(-500); };
    this.input.on("pointerdown",jump); this.input.keyboard?.on("keydown-SPACE",jump);
   }
   update(_t:number,dt:number){
    if(this.ended)return; this.tick+=dt; this.spawn+=dt;
    if(this.tick>=120){this.score+=1;this.tick=0;onScore(this.score);}
    if(this.spawn>Math.max(620,1350-this.score*3)){const o=this.add.rectangle(this.scale.width+20,this.scale.height-45,25,36,0x91e2c4);this.obstacles.push(o);this.spawn=0;}
    for(const o of [...this.obstacles]){o.x-=this.speed*dt/1000;if(o.x < -30){o.destroy();this.obstacles=this.obstacles.filter(x=>x!==o);continue;}if(Phaser.Geom.Intersects.RectangleToRectangle(this.player.getBounds(),o.getBounds())){this.ended=true;onOver(this.score, Math.max(1, Math.floor((Date.now()-this.startedAt)/1000)));}}
    this.speed=Math.min(540,270+this.score*1.8);
   }
  }
  const game=new Phaser.Game({type:Phaser.AUTO,width:720,height:260,parent:mount.current,backgroundColor:"#171725",physics:{default:"arcade"},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:GameScene});
  return ()=>game.destroy(true);
 },[onScore,onOver]);
 return <div ref={mount} className="game-host"/>;
}

export default function App(){
 const [score,setScore]=useState(0); const [best,setBest]=useState(()=>Number(localStorage.getItem("chloe-best")||0)); const [playing,setPlaying]=useState(false); const [over,setOver]=useState(false); const [name,setName]=useState("Runner");
 useEffect(()=>{const tg=window.Telegram?.WebApp;tg?.ready();tg?.expand();setName(tg?.initDataUnsafe?.user?.first_name||"Runner");},[]);
 const onScore=useCallback((n:number)=>setScore(n),[]);
 const onOver=useCallback(async(n:number,duration:number)=>{setOver(true);setPlaying(false);setBest(old=>{const next=Math.max(old,n);localStorage.setItem("chloe-best",String(next));return next;});const initData=window.Telegram?.WebApp?.initData;const api=import.meta.env.VITE_API_URL;if(initData&&api){try{await fetch(api+"/scores",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData,score:n,duration})});}catch(error){console.error("Could not sync score",error);}}},[]);
 return <main className="shell"><header><b>🐾 CHLOE RUNNER</b><span>INDEPENDENT DEMO</span></header><section className="hero"><small>WELCOME, {name.toUpperCase()}</small><h1>Run, Chloe, run.</h1><p>Jump over obstacles, build your score and beat your personal best.</p></section><section className="stats"><div><small>SCORE</small><strong>{score}</strong></div><div><small>PERSONAL BEST</small><strong>{best}</strong></div></section><section className="game-card">{playing?<Runner onScore={onScore} onOver={onOver}/>:<div className="placeholder"><div>🐶</div><b>{over?"Run complete!":"Ready, set, run!"}</b><span>{over?"You scored "+score+" points.":"Tap start when you're ready."}</span></div>}{!playing&&<button onClick={()=>{setScore(0);setOver(false);setPlaying(true);}}>{over?"RUN AGAIN":"START RUN"}</button>}{playing&&<p className="hint">Tap the game to jump · Space on desktop</p>}</section><footer>Local demo build. Global accounts, verified scores and leaderboards activate when the API is configured.</footer></main>;
}
