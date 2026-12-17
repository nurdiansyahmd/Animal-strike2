// Local training only. No network, database or credentials. Reads /ai-data JSONL
// (or Supabase {rec} rows) and emits a separate HTML candidate for review.
// Label = HP decreased during a short, nonterminal bot sensor interval.
// An action recommendation from the old model is never used as ground truth.
import {createReadStream,readFileSync,writeFileSync} from "node:fs";
import {createInterface} from "node:readline";
import {pathToFileURL} from "node:url";

export function sample(raw) {
  const r=raw?.rec??raw,s=r?.s,n=r?.ns;
  if (!s||!n||r.end!==0||!["tdm","ffa"].includes(r.mode)||
      !Number.isFinite(r.ts)||!Number.isFinite(r.dt_ms)||r.dt_ms<350||r.dt_ms>750||
      ![n.hp,s.hp,s.enemy_distance,s.ammo].every(Number.isFinite)||
      s.hp<=0||s.hp>100||n.hp<0||n.hp>s.hp||s.enemy_distance<0||s.enemy_distance>1000||
      s.ammo<0||s.ammo>500||
      ![s.enemy_visible,s.under_fire,s.grenade_near,s.cover_available].every(k=>k===0||k===1))return null;
  return {time:r.ts,group:Number.isInteger(r.sim)?r.sim:null,y:+(n.hp<s.hp),
    x:[1,s.hp/100, Math.min(120,s.enemy_distance)/120,s.enemy_visible,s.cover_available,
       Math.min(30,s.ammo)/30,s.under_fire,s.grenade_near]};
}
const prob=(w,x)=>1/(1+Math.exp(-w.reduce((v,b,i)=>v+b*x[i],0)));
export function train(rows) {
  rows.sort((a,b)=>a.time-b.time);
  const groups=[...new Set(rows.map(r=>r.group))];
  let fit,test;
  if(!groups.includes(null)&&groups.length>=5){
    // Local simulation supplies a match key. Never split a scene between sets.
    const heldOut=new Set(groups.slice(Math.floor(.8*groups.length)));
    fit=rows.filter(r=>!heldOut.has(r.group));
    test=rows.filter(r=>heldOut.has(r.group));
  }else{
    // Existing live logs omit all identities. Separate the newest records
    // by time with a gap at least as long as the maximum accepted interval.
    const split=Math.floor(rows.length*.8);
    test=rows.slice(split);
    fit=rows.slice(0,split).filter(r=>r.time+750<test[0].time);
  }
  for (const data of [fit,test]) {
    const yes=data.reduce((n,r)=>n+r.y,0);
    if(data.length<150||yes<15||data.length-yes<15)throw Error("Too few examples or HP drops in a split. Collect more distinct matches.");
  }
  const prior=fit.reduce((s,r)=>s+r.y,0)/fit.length;
  const w=[Math.log(prior/(1-prior)),0,0,0,0,0,0,0],grad=Array(8).fill(0);
  for(let step=0;step<300;step++){
    grad.fill(0);
    for(const {x,y} of fit){
      const err=prob(w,x)-y;
      for(let i=0;i<w.length;i++)grad[i]+=err*x[i];
    }
    for(let i=0;i<w.length;i++)w[i]-=2*(grad[i]/fit.length+(i ? .001*w[i] : 0));
  }
  const weights=w.map(n=>+n.toFixed(6));
  const loss=p=>test.reduce((s,r)=>s+(r.y-p(r))**2,0)/test.length;
  const baseline=loss(()=>prior),brier=loss(r=>prob(weights,r.x));
  if(!Number.isFinite(brier)||brier>=baseline)throw Error("No holdout improvement over the constant baseline. Original model kept.");
  return {fit:fit.length,test:test.length,baseline,brier,weights};
}
async function main(){
  const [, ,src,out]=process.argv;
  if(!src)throw Error("Usage: node ai/train520.mjs <log.jsonl> [new-candidate.html]");
  const rows=[];let skipped=0;
  for await(const line of createInterface({input:createReadStream(src),crlfDelay:Infinity})){
    if(!line.trim())continue;
    let s;
    try{s=sample(JSON.parse(line));}catch{}
    if(!s){skipped++;continue;}
    rows.push(s);
    if(rows.length>100000)throw Error("Use a window of at most 100,000 valid examples");
  }
  const r=train(rows);
  console.log(JSON.stringify({...r,skipped},null,2));
  if(out) {
    const source=readFileSync(new URL("../AnimalStrike.html",import.meta.url),"utf8");
    const pattern=/const riskWeights520 = \[[^\]]+\];/g;
    if(source.match(pattern)?.length!==1)throw Error("Unexpected client version");
    writeFileSync(out,source.replace(pattern,"const riskWeights520 = "+JSON.stringify(r.weights)+";"),{flag:"wx"});
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
