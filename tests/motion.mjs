// The existing harness executes real client simulation and draw calls in a VM.
// No browser, server, GPU or cloud credentials are required for these cases.
import { game } from "./harness.mjs";
const {run}=game();
run(`
  G.mode="tdm"; G.mapIdx=0; S.bots=false; startMatch(); G.freeze=false; G.alpha=1;
  const hero=G.player, tile=cellIdx(6,7);
  function setup(height=1.2) {
    G.actors=[hero]; G.mode="tdm";G.freeze=G.roundOver=G.paused=false;
    for(let z=2;z<=12;z++) for(let x=3;x<=10;x++) {
      const i=cellIdx(x,z);
      W.step[i]=W.hm[i]=W.hi2[i]=W.lo[i]=W.lo2[i]=0;
      W.hex[i]=W.hez[i]=1;
      if(W.rails) W.rails[i]=null;
    }
    W.hm[tile]=height;
    Object.assign(hero,{x:13,y:0,z:16.45,px:13,py:0,pz:16.45,team:"CT",
      vx:0,vy:0,vz:0,crouch:false,yaw:0,alive:true,walk:false,remote:false,
      isPlayer:true,onGround:true,propLock:false,vaultReady:0,motion519:null,deadT:0});
    Motion519.cancel(hero);
    G.keys={KeyW:true}; G.jumpPress=G.time;
  }
  const plan=()=>Motion519.plan(hero,0,-1);
  setup();const v=plan();
  assert(v && v.end===0 && v.span>2.8);
  let high=0;
  for(let j=0;j<70;j++) {
    simStep();
    high=Math.max(high,hero.y);
    if(hero.z<16.36 && hero.z>13.64)assert(hero.y>1.19);
    if(!hero.vault519)break;
    assert(hero.vaultPose>0);
  }
  assert(high>1.2 && hero.onGround && hero.z<13.64);
  assert.equal(hero.vaultPose,0);
  assert(hero.motion519.power>0);
  assert.equal(hero.y,0);
  setup();W.hm[cellIdx(6,6)]=1.2;
  assert(Math.abs(plan().end-1.2)<.01);
  for(let i=0;i<60;i++){simStep();if(!hero.vault519)break;}
  assert(Math.abs(hero.y-1.2)<.01 && hero.onGround);
  setup(0);simStep();assert(hero.vy>0 && !hero.vault519);
  setup(2.4);assert.equal(plan(),null);
  setup(.5);W.step[tile]=1;assert.equal(plan(),null);
  setup();W.lo2[tile]=2.3;W.hi2[tile]=3.1;assert.equal(plan(),null);
  setup();W.rails[tile]=[[12,14,15,16,1.22,2.5]];assert.equal(plan(),null);
  setup();G.actors.push({x:13,z:15.5,y:1.2,alive:true});assert.equal(plan(),null);
  setup();G.freeze=true;assert.equal(plan(),null);
  setup();G.mode="ghost";hero.team="T";assert.equal(plan(),null);
  setup();G.mode="prophunt";assert.equal(plan(),null);
  setup();hero.crouch=true;assert.equal(plan(),null);
  setup();S.vault519=false;simStep();assert(hero.vy>0 && !hero.vault519);S.vault519=true;
  setup();simStep();assert(hero.vault519);G.freeze=true;simStep();assert(!hero.vault519);
  setup();simStep();assert(hero.vault519);spawnActor(hero,13,18,0);assert(!hero.vault519 && !hero.vaultPose);
  console.log("Vault, climb, jump, clearances, occupied path, mode restrictions, cancellation and reset OK");

  setup(0); G.jumpPress=-9;
  let max=actorSpeed(hero),ranges=[];
  for(let i=0;i<10;i++){simStep();ranges.push(-hero.vz);}
  assert(ranges[0]>0 && ranges[0]<max*.25);
  assert(ranges.every((v,i)=>v<=max+.0001 && (!i || v>=ranges[i-1]-.00001)));
  assert(Math.abs(ranges.at(-1)-max)<.001);
  G.keys={}; for(let i=0;i<8;i++)simStep();assert(Math.abs(hero.vz)<.001);
  assert.equal(Object.keys(Motion519.styles).length,10);
  const samples=new Set();
  const draw={
    box(){},pushM(m){assert(m.every(Number.isFinite));},
    shape(kind,m){assert(m.every(Number.isFinite));}
  };
  Renderer.holdWeaponVisual=()=>true;
  Renderer.layers.dynamic.shape=draw.shape;
  for(const animal of ANIMAL_KEYS) {
    hero.animal=animal;hero.motion519=null;
    assert.equal(actorSpeed(hero),max);
    G.time=7;hero.yaw=0;
    for(let j=0;j<15;j++)Motion519.tick(hero,STEP);
    const pos=[hero.x,hero.y,hero.z,hero.yaw,hero.eyeH,hero.hp];
    for(const model of ["classic","smooth"]) {
      S.charModel=model;
      drawActorBody(draw,hero);
    }
    assert.deepEqual([hero.x,hero.y,hero.z,hero.yaw,hero.eyeH,hero.hp],pos);
    samples.add(Array.from(hero.motion519.head).join(","));
  }
  assert.equal(samples.size,10);
  setup(0);hero.x=hero.px=14;hero.y=hero.py=.5;hero.z=hero.pz=15;
  W.hm[tile]=.5; W.step[tile]=1;
  for(let i=0;i<30;i++)Motion519.tick(hero,STEP);
  assert(Math.abs(hero.motion519.feet[0].lift)<.001);
  assert(hero.motion519.feet[1].lift<-.2);
  const joint=Motion519.solve({x:0,y:.74,z:0},{x:0,y:.1,z:0},0,1,.36,{});
  assert(Math.abs(Math.hypot(joint.y-.1,joint.z)-.36)<1e-6);
  assert(joint.z<0);
  console.log("Movement ramp, matching speed, 10 distinct poses, two model paths and foot IK OK");

  for(const species of ANIMAL_KEYS) {
    setup(0);hero.animal=species;hero.alive=false;hero.deathYaw=.36;
    const anchor=[hero.x,hero.y,hero.z];
    for(let j=0;j<110;j++) {
      hero.deadT+=STEP;Motion519.tick(hero,STEP);
      drawActorBody(draw,hero);
    }
    const d=hero.motion519.rag;
    assert(d.age>=1.6);
    for(const q of d.nodes)assert(Number.isFinite(q.y)&&q.y>=q.r-.0001);
    assert(d.nodes[1].y<.65);
    for(const e of d.links) {
      const p=e.p,q=e.q;
      if(e.k===1) assert(Math.abs(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)-e.len)<.065);
    }
    assert.deepEqual([hero.x,hero.y,hero.z],anchor);
    spawnActor(hero,13,18,0);assert.equal(hero.motion519,null);
  }
  console.log("Joint constraints, settled falls and independent actor coordinates OK");
`);
