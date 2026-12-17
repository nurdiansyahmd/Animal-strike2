// Standalone local lab. Runs the game loop with no server, GPU, accounts or humans.
// Train with v5.19-style decisions to avoid scoring a policy on its own outputs.
import {game} from "../tests/harness.mjs";
import {openSync,writeSync,closeSync} from 'node:fs';
const path=process.argv[2];
if (!path) throw Error("Usage: node ai/simulate520.mjs <new.jsonl>");
const f=openSync(path,"wx",0o600);
try {
for(let round=0;round<12;round++){
  const {run,ctx}=game();
  ctx.round=round;
  const result=run(`
    G.mode=round%3===1?"ffa":"tdm";
    G.mapIdx=[0,1,2,3,4,6,0,1,8,2,3,4][round];
    G.team="CT"; S.bots=true; S.smart520=false;S.adapt520=false;
    S.difficulty="normal"; S.animate519=S.ragdoll519=false;
    Math.random=(()=>{let n=195237+547*round;return ()=>(n=n*16807%2147483647)/2147483647;})();
    startMatch();
    const observer=G.player;
    G.actors=G.actors.filter(p=>p!==observer);
    observer.alive=false; observer.isPlayer=false;
    const extra=makeBot(observer.team);respawn(extra);
    const prev=new Map(),rows=[];
    for(let frame=0;frame<=60*50 && G.state==="play";frame++){
      simStep();
      if(frame%27!==0)continue;
      for(const b of G.actors){
        if(!b.alive||!b.ai||b.clone) {prev.delete(b.id);continue;}
        const t=b.ai.target?.alive?b.ai.target:null;
        const th=t||TacticalV14.lastThreat(b);
        const s={hp:Math.round(100*b.hp/Math.max(1,b.maxHp||100)),enemy_visible:t?1:0,
         enemy_distance:t?Math.round(Math.hypot(t.x-b.x,t.z-b.z)*100)/100:120,
         ammo:Math.max(0,b.inv[b.cur]?.mag||0),under_fire:+TacticalV14.underFire(b),
         cover_available:th&&TacticalV14.findCover(b,th,false)?1:0,
         grenade_near:TacticalV14.nadeThreat(b)?1:0};
        const p=prev.get(b.id);
        if(p&&p.seq===b.spawnSeq)
          rows.push({v:1,sim:round,mode:G.mode,map:G.mapIdx,ts:p.ts,s:p.s,ns:s,dt_ms:450,end:0});
        prev.set(b.id,{seq:b.spawnSeq,s,ts:round*60000+frame*1000/60});
      }
    }
    rows;
  `);
  for(const r of result)writeSync(f,JSON.stringify(r)+"\n");
  console.log("Scene",round,result[0]?.mode,result.length,"transitions,",result.filter(o=>o.s.hp>o.ns.hp).length,"HP drops");
}
} finally {closeSync(f);}
