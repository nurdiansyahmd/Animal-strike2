import { createHands } from "../src/render/hands578.mjs";
// Exercise the actual game code, glove morph targets and imported knife clips.
import assert from "node:assert/strict";
import { mkdtempSync, cpSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { game } from "./harness.mjs";
import { prepareMaterials } from "../weapon-sync.mjs";
import { loadBalisong, mount577 } from "../src/render/balisong577.mjs";

const path = mkdtempSync(join(tmpdir(), "as578-"));
try {
  writeFileSync(join(path, "package.json"), '{"type":"module"}');
  for (const file of [
    "three.module.js",
    "three.core.js",
    "feedworks/GLTFLoader.js",
    "feedworks/BufferGeometryUtils.js",
  ])
    cpSync(new URL("../vendor/" + file, import.meta.url), join(path, file));
  const T = await import(pathToFileURL(join(path, "three.module.js")));
  const { GLTFLoader } = await import(pathToFileURL(join(path, "feedworks/GLTFLoader.js")));
  globalThis.self = globalThis;
  globalThis.createImageBitmap = async () => ({ width: 2048, height: 2048 });
  async function parse(name) {
    const bytes = readFileSync(new URL("../Assets/models/" + name, import.meta.url));
    assert.equal(bytes.readUInt32LE(8), bytes.length);
    return new GLTFLoader().parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
      "",
    );
  }
  const asset = await parse("arms/Emberclaw578.glb");
  const view = new T.Scene(),
    world = new T.Scene();
  const hands = createHands(T, view, asset, prepareMaterials);
  const identity = new T.Matrix4().elements;
  const left = view.getObjectByName("Left578"),
    right = view.getObjectByName("Right578");
  const fingers = right.getObjectByName("Digits578").geometry;
  assert.notEqual(fingers, left.getObjectByName("Digits578").geometry);
  function verify(expected) {
    let n = 0,
      tris = 0;
    view.updateMatrixWorld(true);
    view.getObjectByName("Emberclaw578").traverseVisible((o) => {
      if (!o.isMesh) return;
      n++;
      tris += o.geometry.index.count / 3;
      assert.ok(o.matrixWorld.elements.every(Number.isFinite));
      for (const a of Object.values(o.geometry.attributes)) assert(a.array.every(Number.isFinite));
    });
    assert.equal(n, expected * 3);
    assert(tris <= 32000);
  }
  hands.begin();
  verify(0);
  hands.weapon(null, identity, { pistol: true, kick: 0 });
  verify(1);
  const initial = fingers.attributes.position.version;
  hands.weapon(null, identity, { pistol: true, kick: 0 });
  assert.equal(fingers.attributes.position.version, initial);
  hands.weapon(null, identity, { pistol: true, kick: 1 });
  assert(fingers.attributes.position.version > initial);
  for (const grip of [null, "beam", "angle", "vertical"]) {
    hands.weapon(identity, identity, { lh: -0.36, grip });
    verify(2);
  }
  for (const aspect of [0.6, 1.33, 16 / 9, 2.33]) {
    for (const t of [0, 0.3, 0.91, 1.63, 2.85]) {
      hands.inspect(t, aspect);
      verify(2);
      assert.ok(left.matrixWorld.determinant() < 0 && right.matrixWorld.determinant() > 0);
    }
  }
  const F = globalThis.ASFps66;
  assert.equal(fingers.attributes.position.count % 5, 0);
  const pelt = view.getObjectByName("Pelt"),
    shape = new Set();
  for (const name of F.animals) {
    for (const outfit of F.skins) {
      const profile = F.defaults();
      profile.fx = "Off";
      hands.dress(name, outfit, profile, 0.1);
      hands.begin();
      hands.weapon(null, identity, { tool: true });
      verify(2);
      hands.begin();
      hands.weapon(null, identity, { pistol: true });
      verify(2);
      hands.begin();
      hands.weapon(identity, identity, { lh: -0.33 });
      verify(2);
      shape.add(pelt.geometry.attributes.position.array.join(","));
      assert.deepEqual(F.pose(profile, "rifle", 1).map(Math.abs), [0, 0, 0, 0, 0, 0]);
      assert.equal(F.outfit({ outfits: F.unpack(F.pack({ [name]: outfit })) }, name), outfit);
    }
  }
  assert(shape.size >= 8);
  hands.begin();
  hands.inspect(0.8, 16 / 9);
  const open = fingers.attributes.position.array.slice();
  hands.dress("fox", "Standard", { ...F.defaults(), index: 0.6 });
  hands.inspect(0.8, 16 / 9);
  const curled = fingers.attributes.position.array;
  const size = curled.length / 5;
  assert.notDeepEqual(open.slice(0, size), curled.slice(0, size));
  assert.deepEqual(open.slice(size), curled.slice(size));
  assert.equal(F.profile({ sample: "invalid" }), null);
  console.log("FPS Arms 6.6 OK · 40 looks, individual fingers, dual grips, pose, ADS and equipment");
  const clip = await loadBalisong(T, { loadAsync: () => parse("weapons/Balisong577.glb") });
  const rig = mount577(T, view, world, clip, prepareMaterials);
  const actor = { spawnSeq: 1, equip577: 1 };
  const opts = { time: 0, mode: "base", aspect: 16 / 9, bob: 0, vm: { swayX: 0, swayY: 0, land: 0, bob: 0 } };
  const old = clip.model.getObjectByName("AS_R_Palm");
  function tick(time, on = true) {
    hands.begin();
    rig.begin();
    opts.time = time;
    rig.viewHold(actor, opts, on ? hands : null);
    assert.equal(old.visible, !on);
    verify(on ? 2 : 0);
  }
  tick(0);
  tick(0.5);
  tick(1.3);
  assert.equal(clip.state, "Ready");
  actor.move577 = { time: 1.4, name: "Flip", spawn: 1, serial: 1 };
  tick(1.4);
  tick(2.72);
  assert.equal(clip.state, "Flip");
  tick(2.75, false);
  tick(2.8);
  actor.move577 = { time: 3, name: "Inspect", spawn: 1, serial: 1 };
  tick(3);
  tick(9.1);
  assert.equal(clip.state, "Inspect");
  actor.swingT = 0.76;
  tick(9.2);
  assert.equal(clip.state, "Ready");
  clip.dispose();
  const { ctx, run } = game();
  ctx.hands = hands;
  run(`(()=>{
    Object.assign(G,{state:"menu",mapIdx:14,mode:"tdm",team:"CT"});
    Object.assign(S,{autoPerf:false,bots:false,gloves578:true});
    startMatch();G.paused=G.freeze=false;
    const p=G.player;
    for(const name of ANIMAL_KEYS){
      const gear=cleanEq({...DEF_EQ,skin:"cobalt",outfits:{[name]:"Inferno"}});
      const restored=eqFromCode(eqCode(gear));
      assert.equal(restored.skin,"cobalt");
      assert.equal(Arms66.outfit(restored,name),"Inferno");
    }
    assert.deepEqual(eqFromCode("00000000~00").outfits,{});
    assert.deepEqual(cleanEq({outfits:{fox:"bad",unsafe:"Arctic"}}).outfits,{});
    p.switchT=0;
    let input,frame;
    const old=window.addEventListener;
    window.addEventListener=(k,fn)=>{if(k==="keydown")input=fn};
    setupInput();window.addEventListener=old;
    Renderer.render=f=>{frame=f};
    Renderer.beginWeaponVisuals=()=>hands.begin();
    Renderer.gloves578=()=>({ready:()=>true,hold(...args){hands.weapon(...args);return true},
        inspect(t,asp){hands.inspect(t,asp);return true}});
    const press=()=>input({code:"KeyH",preventDefault(){}});
    const tick=dt=>{G.time+=dt;renderScene(.016)};
    tick(.02);assert(hands.active());
    const ammo=p.inv[p.cur].mag;
    Chat.open=true;press();Chat.open=false;assert(!inspectHands578);
    press();tick(.55);assert(inspectHands578);assert(hands.active());
    assert(frame.viewmodel.vfov<.6);assert.equal(p.inv[p.cur].mag,ammo);
    G.input.fire=true;tick(.03);assert(!inspectHands578);
    G.input.fire=false;press();tick(3);assert(!inspectHands578);
    S.gloves578=false;tick(.03);assert(!hands.active());
    S.gloves578=true;tick(.03);assert(hands.active());
    p.alive=false;tick(.03);assert(!hands.active());
  })()`);
  console.log("Emberclaw 5.78 OK · model, pose changes, both hands, grip, balisong, H and fallback");
} finally {
  rmSync(path, { recursive: true, force: true });
}
