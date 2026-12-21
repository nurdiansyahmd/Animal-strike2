// Exercise the real scene builders and room menus, with the test renderer.
import { game } from "./harness.mjs";
const { run } = game();
run(`
  function setup522(idx=0,w="default",time="default"){
    Object.assign(S,{weather522:w,time522:time,detail522:"high",autoPerf:false,decals:true,weather:true});
    Object.assign(G,{state:"menu",mapIdx:idx,mode:"tdm"});
    startMatch(); G.actors=[G.player];
    frame522();
  }
  function frame522(dt=.02){
    renderScene(dt);
    for(const l of [Renderer.layers.dynamic,Renderer.layers.env]){
      assert(l.data.subarray(0,l.n*20).every(Number.isFinite),"invalid FX in "+W.mapName);
    }
    return Env522.report();
  }
  function tile522(fn){
    for(let i=0;i<W.ch.length;i++){
      const x=i%W.w*CS+1,z=Math.floor(i/W.w)*CS+1;
      if(fn(i,x,z))return {x,z};
    }
    throw Error("Tile missing in "+W.mapName);
  }
  function modes522(k){
    const l=Renderer.layers.env;
    for(let i=19;i<l.n*20;i+=20)if(Math.floor(-l.data[i]+.001)===k)return true;
    return false;
  }
  setup522(5,"rain","sunset");
  assert(Env522.report().grass>0);
  assert(Env522.report().puddles>0);
  assert(Env522.report().precipitation>0&&modes522(13));
  const point=tile522((i,x,z)=>W.walk[i]&&Env522.surface(x,z));
  const original=JSON.stringify([W.hm,W.walk,W.hr,W.hi2]);
  assert(!Env522.surface(point.x,point.z,3));
  assert(!Env522.surface(-1,-1,0));
  const a522=G.player;
  Object.assign(a522,{...point,onGround:false,y:.74});
  frame522(.1);frame522(.1);
  Object.assign(a522,{onGround:true,y:0});frame522();
  assert(modes522(16)&&modes522(19),"water landing");
  gfImpact(point.x,0,point.z,0,1,0,false,-1);frame522();
  assert(Env522.report().bursts>10);
  explodeFx(point.x,.1,point.z,true);frame522();
  assert(modes522(10)&&modes522(12));
  assert.equal(JSON.stringify([W.hm,W.walk,W.hr,W.hi2]),original);
  S.weather=false;assert.equal(frame522().precipitation,0);
  assert(Env522.surface(point.x,point.z),"local particle toggle changed a shared puddle");
  S.weather=true;S.autoPerf=true;Perf517.level=4;
  assert.equal(frame522().detail,"low");
  assert(Env522.surface(point.x,point.z));
  Perf517.level=0;S.autoPerf=false;
  setup522(2);
  const deep=tile522(i=>W.ch[i]==="w");
  assert(!walkableXZ(deep.x,deep.z)&&Env522.surface(deep.x,deep.z));
  assert.equal(Env522.report().time,"sunset");
  setup522(1);
  assert(modes522(14));
  G.player.x+=1.2;frame522();
  assert(modes522(17)&&Env522.report().footprints>0,"snow tread");
  for(let k=0;k<73;k++)frame522(.1);
  assert.equal(Env522.report().footprints,0);
  setup522(0,"clear");
  G.player.clone=true;G.player.x+=1.28;frame522();assert(!modes522(17));G.player.clone=false;
  G.player.skillT=0;G.mode="ghost";G.player.team="T";frame522();
  G.player.x+=1.22;frame522();assert(!modes522(17));
  G.mode="prophunt";G.player.prop=1;frame522();
  G.player.x+=1.28;frame522();assert(!modes522(17));
  // The old library map is retired. Check shelter on IceRush instead.
  setup522(12,"storm");
  for(const p of W.items)if(W.hi2[cellIdx(cellOf(p.x),cellOf(p.z))]>0)assert(!Env522.surface(p.x,p.z,IceRush550.at(p.x,p.z)));
  assert(!Env522.surface(17,85,0));
  assert(Env522.report().puddles>0);
  setup522(8,"storm");
  const roofL=Renderer.layers.env;
  for(let i=0;i<roofL.n;i++)if(Math.floor(-roofL.data[i*20+19]+.001)===13)
    assert(roofL.data[i*20+14]>=(W.front522+1)*CS);
  setup522(0,"dynamic","night");
  G.time=74.999;frame522();
  const rain1=Env522.climate[2];G.time=75.001;frame522();
  assert(Math.abs(Env522.climate[2]-rain1)<.002);
  assert.equal(Env522.climate[3],1);
  const p=G.player;
  addArea("smoke",p.x,0,p.z,p);FX.areas[0].age=2;
  const saved522=JSON.stringify(FX.areas.map(a=>[a.r,a.x,a.age,a.dur]));
  tracer(p.x-2,1,p.z,p.x+2,1,p.z,[1,1,1],.3,.02);frame522();
  assert(modes522(10)&&smokeAt(p.x,0,p.z,0));
  assert.equal(saved522,JSON.stringify(FX.areas.map(a=>[a.r,a.x,a.age,a.dur])));
  assert(Env522.report().impulses>0);
  assert.equal(Diag5161.report().current.environment.time,"night");
  G.state="menu";
  OnlineUI.openLocal({map:0,mode:"tdm",bots:true});
  Net.send({t:"cfg",weather522:"fog",time522:"morning"});
  assert.equal(S.weather522,"fog");assert.equal(S.time522,"morning");
  Net.send({t:"cfg",weather522:"invalid",time522:"invalid"});
  assert.equal(Net.room.weather522,"fog");
  assert.equal(frame522().time,"morning");
`);
console.log(
  "v5.22 surface, impact, visibility, shelter, adaptive FX, weather transition, smoke and offline lobby checks passed.",
);
