import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const file=new URL('../AnimalStrike.html',import.meta.url);
const html=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(m[1]);
const between=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+a.length);if(i<0||j<0)throw Error(a+'..'+b);return html.slice(i,j)};

const down=between('canvas.addEventListener("mousedown", (e) => {','window.addEventListener("mouseup", (e) => {');
const up=html.slice(html.indexOf('window.addEventListener("mouseup", (e) => {')).split('\n        });')[0]+'\n        });';
const pieces=[...["nav547","wire548","perf549","camera65"].map(n=>fs.readFileSync(new URL("../src/"+n+".js",import.meta.url),"utf8")),down,up,
between('const Link518 = {','// End of the v5.18 link controller.'),
between('const PART_Q = {','const VIEW_D = {'),
between('function visualPool(list)', 'function burst(x, y, z,'),
between('function tracer(x0, y0, z0,','function decal('),
between('function updateFx(dt) {','function spotEnemies(dt) {'),
'globalThis.tc={ptr:new Map(),'+between("down(a) {\n          const P = G.player;","release() {\n          G.input.fire")+'};',

between('const holdFire =','// damage at distance'),
between("const PlayerCamera65 =", "function cameraSetup()"),
between('function canFire(a)', 'function rayVsActor('),
between('function emitFire(', 'function fireRocket('),
between('function netEv(e)', 'function announce('),
between('function playerControl(P, dt)', 'function updateFx('),
between('function update(dt) {\n        if (!G.player) return;', '/* ---------------- Rendering ---------------- */'),
between('const Snd = {','const Music = {'),
'const Net = {online:true,isHost:true,events:[],snapT:0,ws:{bufferedAmount:0},relay(to,v){sent.push([to,v])},',
between('hostTick(dt) {','hostRecv(from, d) {'),
between('applyEvent(ev) {','clientTick(dt) {'),
'};',
'Object.assign(globalThis, {Net,Snd,frame,simStep,playerControl,doFire,emitFire});'
];
const noop=()=>{}, noopGroup=new Proxy({}, {get:()=>noop});
const eventStart=[], nodes=[], sent=[], counter={};
let now=0;
function param(){return {value:0,setValueAtTime:noop,exponentialRampToValueAtTime:noop}}
class Context{
 constructor(){this.sampleRate=48000;this.state='running';this.destination={}}
 get currentTime(){return now/1000}
 createBuffer(c,l,s){let d=new Float32Array(l);return {getChannelData:()=>d,sampleRate:s,duration:l/s}}
 addEventListener(){}
}
for(const name of ['Gain','BufferSource','Oscillator','BiquadFilter','DynamicsCompressor','StereoPanner'])Context.prototype['create'+name]=function(){
 nodes.push(name);const node={connect:noop,disconnect:noop,start(t){eventStart.push([name,t,now])},stop:noop};for(const k of ['pan','frequency','Q','gain','playbackRate','threshold','ratio','knee','attack','release'])node[k]=param();return node;
};
const weapon={type:'auto',rpm:600,rv:0,rh:0,snd:'ak17',st:{mode:'auto',maxBloom:1,perShot:.01}};
const player=(id=1)=>({id,isPlayer:id===1,cur:'test',x:0,z:0,y:0,yaw:0,pitch:0,inv:{test:{mag:30,res:0}},switchT:0,reloadT:0,alive:true,nextFire:0,recoilIdx:0,punchY:0,punchP:0});
const G={state:'play',mode:'tdm',time:0,actors:[],player:player(),keys:{},input:{fire:true,press:true},camPos:[0,0,0],camYaw:0,mouseDX:0,mouseDY:0,audioOn:true,noise:noop};
G.actors=[G.player];
const inputs={},capture=(k,fn)=>inputs[k]=fn;
// The sandbox below stubs drawing, browser audio, and networking. Tests verify calls and timing only.
const box={addEventListener:noop,canvas:{addEventListener:capture},Chat:{open:false},WTab:{open:false},isLocked:()=>true,isRoundMode:()=>false,console,window:{AudioContext:Context,addEventListener:capture},performance:{now:()=>now},document:{hidden:false,addEventListener:capture},
 G, S:{volume:.6,fpsCap:0,resScale:1,autoPerf:true,autoTarget:60,particles:'high',shadows:'high',bloom:'high'}, WEAPONS:{test:weapon},WKEYS:['test'],ANIMAL_KEYS:[],TEAMS:[],W:{items:[]},FX:{parts:[],tracers:[],flash:0,shake:0,rockets:[],nades:[],areas:[],shots:[],beams:[]}, aflags:()=>0,
 Bot520:noopGroup,Diag5161:noopGroup,UI:noopGroup,Music:noopGroup,TC:noopGroup,PH:noopGroup,PerfHint:noopGroup,BigMap:noopGroup,Skills:noopGroup,Mode:noopGroup,ZD:{snap:()=>null,update:noop},r2:v=>v||0,r3:v=>v||0,
 clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),lerp:(a,b,t)=>a+(b-a)*t,rand:(a,b)=>(a+b)*.5,
 wmod:()=>({rof:1,recoil:1}),recoilStep:()=>[0,0],curSpread:()=>0,fireBullet:()=>null,sent};
for (const k of ['requestAnimationFrame','gfLowAmmo','tickOver','render','updateActor','separateActors','updateRockets','updateBullets','updateNades','updateAreas','spotEnemies'])box[k]=noop;
vm.createContext(box);vm.runInContext(pieces.join('\n'),box);
const {Snd,Net,frame,playerControl}=box;Snd.init();
const start=()=>{G.player=player();G.actors=[G.player];G.input={press:true,fire:true};sent.length=0;nodes.length=0;eventStart.length=0;G.time=0;Net.snapT=0;Net.events=[]};
const count=()=>({steps:Math.round(G.time*60),events:30-G.player.inv.test.mag,snapshots:sent.length,networkEvents:sent.reduce((n,[,s])=>n+s.e.length,0),audioNodes:nodes.length,sourceStarts:eventStart.length});
start();
for(let i=1;i<=30;i++)frame(now=i*16.667);
assert.equal(count().events,5);assert.equal(count().snapshots,10);
start();frame(now+=500);assert.equal(count().events,1);assert.equal(count().snapshots,2);
assert.equal(count().steps,6);
start();G.input={};inputs.mousedown({button:0});now+=30;inputs.mouseup({button:0});playerControl(G.player,1/60);
assert.equal(count().events,1);
playerControl(G.player,1/60);assert.equal(count().events,1);
start();G.input={};box.tc.down('fire');now+=25;box.tc.up('fire');playerControl(G.player,1/60);
assert.equal(count().events,1); console.log('touch test',count().events);
{
 for(const reason of ['pause','old','switch','reload','spawn','hidden','dead']){
   start();G.paused=false;box.document.hidden=false;G.input={};inputs.mousedown({button:0});inputs.mouseup({button:0});
   if(reason==='pause')G.paused=true;
   if(reason==='old')now+=250;
   if(reason==='switch')G.input.pressSlot='another';
   if(reason==='reload')G.player.reloadT=1;
   if(reason==='spawn')G.player.spawnSeq=2;
   if(reason==='hidden')box.document.hidden=true;
   if(reason==='dead')G.player.alive=false;
   playerControl(G.player,1/60);
   assert.equal(count().events,0,reason);
 }
 console.log('pause, stale input, switch, reload, respawn, hidden & dead checks passed');
}
start();Net.ws.bufferedAmount=530000;frame(now+=100);assert.equal(count().snapshots,0);assert.equal(Net.events.length,1);Net.ws.bufferedAmount=0;Net.sendSnap();assert.equal(count().networkEvents,1);
start();const other=player(2);G.actors.push(other);for(let i=0;i<4;i++)Net.applyEvent(['f',2,0,null,null,null,0]);assert.equal(eventStart.length,20);

{
  const st=vm.runInContext('ShotTiming',box);
  st.reset();
  box.window.OfflineAudioContext=class Offline extends Context {
    constructor(ch,n,sr){super();this.n=n;this.sampleRate=sr;this.ch=ch}
    async startRendering(){return {length:this.n, duration:this.n/this.sampleRate}}
  };
  const pending=[];
  box.setTimeout=(fn,t)=>pending.push(fn);
  Snd.warmShotBuffers();while(pending.length)await pending.shift()();
  assert.equal(Object.keys(Snd.renderedShots).length,9);
  for(const k in Snd.GUN){
    start();Snd.play(k,0,0,G.player);
    assert.equal(nodes.length,3);
    assert.equal(eventStart.length,1);
    assert.equal(eventStart[0][1],now/1000)
  }
  console.log('cache simulated. nodes per local shot',nodes.length);
  start();G.actors.push(other);
  for(let i=0;i<4;i++)Net.applyEvent(['f',2,0,null,null,null,0]);
  const offsets=eventStart.map(e=>Math.round((e[1]-now/1000)*1000));
  assert.deepEqual(offsets,[0,18,36,54]);console.log('remote offsets (ms)',offsets);
  assert.equal(st.counts.errors,0);assert.equal(st.counts.other,4);assert.equal(st.counts.local,9);
  box.setInterval=()=>1;box.Renderer={stats:()=>({calls:2})};
  vm.runInContext(between('const Diag5161 = (() => {','</script>'), box);
  const d=vm.runInContext('Diag5161',box);
  box.Diag5161=d;
  st.snapshot('send',3); now+=300; st.snapshot('send',2);
  d.begin(now); now+=450; d.begin(now);
  assert.equal(d.report().current.shotTiming.maxGapMs,300);
  assert(d.report().events.some(e=>e.type==='snapshot-send-gap'));
  assert(d.report().events.some(e=>e.type==='frame-spike'));
  assert(d.summary().includes('local 9 / other 4'));
  console.log('F8 diagnostics, JSON, summary and timing events OK');
}

// The frame clock uses actual elapsed time, while simulation still clamps dt.
const perf=vm.runInContext('Perf517',box);
const draw=(n,hz)=>{for(let i=0;i<n;i++)frame(now+=1000/hz)};
start();G.input={};G.paused=false;box.document.hidden=false;perf.reset();
frame(now+=20);draw(25,60);frame(now+=500);
assert.equal(G.fps,28);assert.equal(perf.worst,500);
assert.equal(perf.level,0);
console.log('25 normal intervals plus one 500ms interval: 28 FPS and no immediate downgrade');
const cfg = box.S;
const prefs=JSON.stringify(cfg);
draw(750,30);
assert.equal(perf.level,4);assert.equal(perf.scale(),0.6);
assert.equal(perf.particles().cap,180);assert.equal(perf.shadows(),'off');
const low=perf.report();assert.equal(low.changes,4);
draw(3600,60);
assert.equal(perf.level,0);assert.equal(perf.scale(),1);
assert.equal(JSON.stringify(cfg),prefs);
cfg.autoPerf=false;draw(450,30);
assert.equal(perf.level,0);
cfg.autoPerf=true;cfg.fpsCap=30;perf.reset();
assert.equal(perf.target(),30);draw(620,60);
assert.equal(G.fps,30);assert.equal(perf.level,0);
cfg.fpsCap=0;perf.reset();cfg.resScale=0.6;draw(400,20);
assert.equal(perf.scale(),0.5);assert.equal(cfg.resScale,0.6);
box.document.hidden=true;inputs.visibilitychange();now+=15000;
box.document.hidden=false;inputs.visibilitychange();draw(55,60);
assert.equal(G.fps,60);assert(perf.worst<20);
cfg.resScale=1;perf.reset();
console.log('Auto Performance: scale down, recovery, manual, cap, floor and tab change OK');
const {particle,particlePool,tracer,tracerPool,updateFx}=vm.runInContext('({particle,particlePool,tracer,tracerPool,updateFx})',box);
box.FX.parts.length=box.FX.tracers.length=0;
for(let round=0;round<20;round++){
 for(let i=0;i<2000;i++){
   particle(0,1,0,0,0,0,.04,.02,[1,1,1],1,0);
   tracer(0,0,0,1,1,1,null,.04,.01);
 }
 assert.equal(box.FX.parts.length,800);assert.equal(box.FX.tracers.length,80);
 assert.equal(new Set(box.FX.parts).size,800);
 updateFx(.05);
 assert.equal(box.FX.parts.length,0);assert.equal(box.FX.tracers.length,0);
}
assert.equal(particlePool.stats().created,800);assert.equal(tracerPool.stats().created,80);
console.log('40,000 particles + 40,000 traces reuse 800 + 80 objects.');
