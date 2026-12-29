// Offline asset + in-game regression. Load the project's actual GLB in Three.js.
// Stub image decoding, with a private ESM copy of vendor for Node 18 compatibility.
import assert from "node:assert/strict";
import { mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { game } from "./harness.mjs";
import { prepareMaterials } from "../weapon-sync.mjs";
import { loadBalisong,mount577 } from "../src/render/balisong577.mjs";

const path=mkdtempSync(join(tmpdir(),"as577-"));
try {
  writeFileSync(join(path,"package.json"),'{"type":"module"}');
  for(const file of ["three.module.js","three.core.js","feedworks/GLTFLoader.js","feedworks/BufferGeometryUtils.js"])
    cpSync(new URL("../vendor/"+file,import.meta.url), join(path,file));
  const T=await import(pathToFileURL(join(path,"three.module.js")));
  const {GLTFLoader}=await import(pathToFileURL(join(path,"feedworks/GLTFLoader.js")));
  const data=readFileSync(new URL("../Assets/models/weapons/Balisong577.glb",import.meta.url));
  assert.equal(data.readUInt32LE(8),data.length);
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async blob=>{
    const bytes=new DataView(await blob.arrayBuffer());
    for(const n of [16,20])assert.equal(bytes.getUint32(n),2048);
    return {width:2048,height:2048};
  };
  const gltf=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),"");
  assert.deepEqual(gltf.animations.map(c=>[c.name,Math.round(c.duration*60)]),[["Flip",180],["Equip",72],["Inspect",600]]);
  const clip=await loadBalisong(T,{loadAsync:async()=>gltf});
  const blade=clip.model.getObjectByName("SM_Balisong_Blade");
  assert.ok(blade.position.y<-.08&&blade.position.z<-.58);
  const view=new T.Scene(),world=new T.Scene();
  const rig=mount577(T,view,world,clip,prepareMaterials);
  const base=blade.material;
  rig.begin();rig.worldHold(new T.Matrix4().elements);
  let count=0;world.traverseVisible(n=>{if(n.isMesh)count++});assert.equal(count,4);
  rig.begin();assert.equal(rig.active(false),false);
  const {ctx,run}=game();
  ctx.rig=rig;
  ctx.checkBlade=()=>{
    const trail=clip.model.getObjectByName("AS_Violet");
    assert.ok(trail.visible && blade.material!==base);
    view.updateMatrixWorld(true);
    const mesh=trail.children[0];
    const tip=new T.Vector3(-.107,0,-.007).applyMatrix4(blade.matrixWorld);
    const point=new T.Vector3().fromBufferAttribute(mesh.geometry.attributes.position,0).applyMatrix4(mesh.matrixWorld);
    assert.ok(point.distanceTo(tip)<1e-5);
  };
  ctx.checkBase=()=>assert.equal(blade.material,base);
  run(`(()=>{
    Object.assign(G,{state:"menu",mapIdx:14,mode:"tdm",team:"CT"});
    Object.assign(S,{autoPerf:false,bots:false,balisong577:"violet",vfx533:true});
    LOADOUT.melee="knife";
    startMatch();G.paused=G.freeze=false;
    const p=G.player,b=Renderer.layers.viewmodel;
    let input,frame;
    const old=window.addEventListener;
    window.addEventListener=(k,fn)=>{if(k==="keydown")input=fn};
    setupInput();window.addEventListener=old;
    const key=(code,opts={})=>input({code,preventDefault(){},...opts});
    Renderer.beginWeaponVisuals=()=>rig.begin();
    Renderer.knifeInfo577=()=>rig.info();
    Renderer.knifeView577=(a,o)=>rig.viewHold(a,o);
    Renderer.render=f=>{frame=f};
    const tick=dt=>{G.time+=dt;p.switchT=Math.max(0,p.switchT-dt);renderScene(.016)};
    key("Digit3");tick(0);
    assert.equal(rig.info().state,"Equip");assert.equal(p.switchT,.3);
    assert.equal(b.n,0);assert(Math.abs(frame.viewmodel.vfov-.452)<.01);
    tick(1.22);assert.equal(rig.info().state,"Ready");
    assert.equal(WEAPONS.knife.dmg,40);assert.equal(WEAPONS.knife.dmg2,65);
    assert.equal(WEAPONS.knife.range,2);
    Chat.open=true;key("KeyV");Chat.open=false;
    key("KeyI",{repeat:true});G.paused=true;key("KeyI");G.paused=false;
    tick(.03);assert.equal(rig.info().state,"Ready");
    key("KeyV");tick(.01);tick(.39);
    assert.equal(rig.info().state,"Flip");checkBlade();
    key("KeyI");tick(.01);tick(5.8);assert.equal(rig.info().state,"Inspect");
    p.nextFire=0;doFire(p,false);tick(.01);
    assert.equal(p.swingDelay,.08);assert.equal(rig.info().state,"Ready");
    p.swingT=0;key("Digit3");tick(.01);tick(.4);
    assert.equal(rig.info().state,"Flip");assert(rig.info().time<.5);
    S.balisong577="base";tick(.2);checkBase();
    key("Digit2");tick(.15);assert(!rig.active(true));assert(b.n>0);
    assert(Math.abs(frame.viewmodel.vfov-68*Math.PI/180)<.0001);
    key("Digit3");tick(.31);assert.equal(rig.info().state,"Equip");
    p.nextFire=0;doFire(p,true);tick(.04);assert.equal(p.swingDelay,.22);
    assert.equal(rig.info().state,"Ready");
    p.swingT=0;TC.down("reload");tick(.02);assert.equal(rig.info().state,"Flip");
    TC.down("reload");tick(.02);assert.equal(rig.info().state,"Inspect");
    p.alive=false;tick(.05);assert(!rig.active(true));
    p.alive=true;p.spawnSeq++;tick(.01);assert.equal(rig.info().state,"Equip");
    S.balisong577="original";tick(.1);assert(!rig.active(true));assert(b.n>0);
    S.balisong577="violet";Renderer.knifeView577=()=>false;
    tick(.01);assert(b.n>0);assert(!rig.active(true));
  })()`);
  clip.dispose();
  console.log("Balisong 5.77 OK · GLB, camera, animation, trail, touch, attack timing, swap, respawn and fallback");
} finally {
  rmSync(path,{recursive:true,force:true});
}
