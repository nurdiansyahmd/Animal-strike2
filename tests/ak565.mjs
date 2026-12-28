import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import K from "../src/armory556.js";
import { game } from "./harness.mjs";

const k = "ak17mk2";
const file = readFileSync(new URL("../Assets/models/weapons/AK17.glb", import.meta.url));
assert.equal(file.readUInt32LE(0), 0x46546c67);
assert.equal(file.readUInt32LE(8), file.length);
const end = 20 + file.readUInt32LE(12);
const d = JSON.parse(file.subarray(20, end).toString());
const binary = file.subarray(end + 8);
assert.equal(d.buffers[0].byteLength, binary.length);
assert.equal(d.images.length, 4);
assert.equal(d.nodes.filter((x) => x.name.startsWith("Socket_")).length, 5);
assert.deepEqual(
  d.animations.map((a) => a.name),
  ["Fire", "TacticalReload", "EmptyReload"],
);
function read(i) {
  const a = d.accessors[i],
    v = d.bufferViews[a.bufferView];
  const data = binary.subarray(v.byteOffset, v.byteOffset + v.byteLength);
  assert.equal(data.length, v.byteLength);
  const arr =
    a.componentType === 5126
      ? new Float32Array(data.buffer, data.byteOffset, data.length / 4)
      : new Uint16Array(data.buffer, data.byteOffset, data.length / 2);
  assert(arr.every(Number.isFinite));
  return arr;
}
const tris = new Map();
for (const m of d.meshes) {
  const p = m.primitives[0],
    v = read(p.attributes.POSITION),
    n = read(p.attributes.NORMAL),
    u = read(p.attributes.TEXCOORD_0),
    i = read(p.indices);
  assert.equal(v.length, n.length);
  assert.equal(u.length * 3, v.length * 2);
  assert(u.every((x) => x >= 0 && x <= 1));
  assert(i.every((x) => x < v.length / 3));
  assert.equal(i.length % 3, 0);
  tris.set(m.name, i.length / 3);
}
// Optical axis must stay clear of the solid housing at both LODs.
// A cross-section through the center must never be capped by a solid face.
for (const lod of ["H","L"]) {
  for (const [name, cy] of Object.entries({
    optic_dot:319, optic_holo:309, optic_prism:311, optic_flip:309,
    magnifier_flip:309, optic_longscope:308
  })) {
    const p=d.meshes.find(m=>m.name===lod+"_"+name).primitives[0];
    const verts=read(p.attributes.POSITION), ids=read(p.indices), axis=(500-cy)*.00056;
    const side=(i,j)=>verts[i*3]*(verts[3*j+1]-axis)-verts[j*3]*(verts[3*i+1]-axis);
    for (let i=0; i<ids.length; i+=3) {
      const a=ids[i], b=ids[i+1], c=ids[i+2];
      const edges=[side(a,b),side(b,c),side(c,a)];
      if (Math.abs(edges.reduce((n,x)=>n+x,0)) < 1e-12) continue;
      assert(Math.min(...edges)<0 && Math.max(...edges)>0, name+" is blocked");
    }
  }
}
for(const name of ["flip","longscope"]) {
  const min=name==="flip"?1:6, max=name==="flip"?4:10;
  assert.deepEqual(K.clean("ak17",{optic:name}),{});
  assert.deepEqual(K.clean(k,{optic:name}),{optic:name});
  let value;
  for (let i=0; i<8; i++) value=K.scrollPower(name,value,100);
  assert.equal(value,min);
  for (let i=0; i<8; i++) value=K.scrollPower(name,value,-100);
  assert.equal(value,max);
  assert.equal(K.scrollPower(name,value,0),max);
}
let builds = [{}];
for (const s of K.keys) {
  const options = K.options(k, s);
  if (!options.length) continue;
  assert.equal(options.length, s === "optic" ? 5 : s==="cosmetic"?4:3);
  builds = builds.flatMap((b) => [b, ...options.map(([id]) => ({ ...b, [s]: id }))]);
}
assert.equal(builds.length, 7680);
// Finishes are optional. Each Glacial Rift selection has identical
// handling to the same five sockets without a finish.
const frosted=builds.filter(c=>c.cosmetic==="glacial");
assert.equal(frosted.length,1536);
for(const {cosmetic,...kit} of frosted){
  assert.deepEqual(K.stats({cosmetic,...kit}),K.stats(kit));
}
assert.deepEqual(K.clean(k,{cosmetic:"glacial"},1),{cosmetic:"glacial"});
assert.deepEqual(K.clean("ak17",{cosmetic:"glacial"},1),{});
for (const name of ["albedo","light","surface","normal"]) {
  const img=readFileSync(new URL("../Assets/models/weapons/GlacialRift/"+name+".webp",import.meta.url));
  assert.equal(img.toString("ascii",0,4),"RIFF");
  assert.equal(img.readUInt32LE(4)+8,img.length);
  assert.equal(img.toString("ascii",8,16),"WEBPVP8 ");
  const w=name==="albedo"?2048:1024;
  assert.equal(img.readUInt16LE(26)&0x3fff,w);
  assert.equal(img.readUInt16LE(28)&0x3fff,w/2);
}
const peak = { H: 0, L: 0 };
for (const cfg of builds) {
  assert.deepEqual(K.clean(k, cfg, 1), cfg);
  const stats = K.stats(cfg);
  assert(Object.values(stats).every(Number.isFinite));
  for (const lod of ["H", "L"]) {
    const names = ["body", "bolt", "trigger"];
    if (!cfg.optic) names.push("iron");
    if (cfg.optic === "flip") names.push("magnifier_flip");
    for (const slot of ["stock", "mag", "muzzle", "optic", "under"]) {
      if (cfg[slot] || !["optic", "under"].includes(slot)) names.push(slot + "_" + (cfg[slot] || "factory"));
    }
    const cost = names.reduce((n, key) => n + tris.get(lod + "_" + key), 0);
    assert(cost > 1000 && cost < (lod === "H" ? 35000 : 8000));
    peak[lod] = Math.max(cost, peak[lod]);
  }
}
assert.deepEqual(K.clean("ak17", { mag: "drum", optic: "prism", under: "beam" }), {});
assert.deepEqual(K.clean(k, { optic: "variable", laser: "red", barrel: "short", dmg: 888 }), {});
const { run } = game();
run(
  "(" +
    function () {
      const k = "ak17mk2",
        w = WEAPONS[k],
        cfg = { optic: "prism", under: "beam", mag: "drum", stock: "tac", muzzle: "sil" };
      assert.equal(WEAPONS.ak17.name, "AK-47");
      assert.equal(w.name, "AK17");
      assert(CATS.primary.includes(k) && CATS.primary.includes("ak17"));
      assert(WKEYS.indexOf(k) > WKEYS.indexOf("ak17"));
      assert.equal(WEAPONS.ak17.st.dmg, 36);
      assert.equal(w.st.dmg, 34);
      Object.assign(G, { state: "menu", mode: "tdm", mapIdx: 0, team: "T" });
      S.bots = false;
      const X = Smith556;
      assert(X.change("equip", 0, { gun: "ak17", mods: { optic: "dot" } }));
      assert(X.change("save", 0, { gun: k, mods: cfg, name: "Build" }));
      assert(X.change("equip", 0, X.data.presets[0]));
      assert.equal(X.data.active.ak17.optic, "dot");
      startMatch();
      G.paused = G.freeze = false;
      const a = G.player;
      Object.assign(a, { switchT: 0, adsK: 0, alive: true, ads: false, reloadT: 0 });
      assert.equal(a.cur, k);
      assert.equal(a.inv[k].mag, 50);
      assert.equal(a.inv.ak17.mag, 30);
      assert.equal(TAC.of(a), "laser");
      assert.equal(Arms555.zoom(a, w), 3.5);
      const saved = X.data.active[k];
      for (const [optic, zoom] of [["dot",1],["holo",1],["prism",3.5],["flip",4],["longscope",6]]) {
        X.data.active[k] = {optic};
        assert.equal(Arms555.zoom(a,w), zoom);
        for (const lod of [0,1,2]) {
          const m = Arms555.build(k,{optic},lod);
          assert(m.forge.rad>0 && m.forge.radY>0 && m.forge.sockets.optic[0]===0);
          assert(m.parts.every(p=>p.w>0 && p.d>0 && p.l>0));
        }
      }
      X.data.active[k] = saved;
      assert(!X.change("equip", 0, { gun: k, mods: {} }));
      for (const mag of [12, 0]) {
        a.inv[k].mag = mag;
        a.inv[k].res = 90;
        startReload(a);
        assert(Math.abs(a.reloadDur - (mag ? 2.04 : 2.4) * 1.27) < 0.0001);
        a.reloadT *= 0.5;
        const phase = aflags(a) >>> 13;
        assert.equal(phase, mag ? 64 : 192);
        assert.equal(reload565({ cur: k, remote: true, reloadT: 1, phase565: phase }), phase);
        a.reloadT = 0.001;
        updateActor(a, 0.016);
        assert.equal(a.inv[k].mag, 50);
        assert.equal(a.inv[k].res, 40 + mag);
      }
      G.time = 5;
      Arms555.inspect(a);
      G.time += 1;
      renderScene(0.016);
      assert.equal(a.inspect555, 5);
      a.ads = true;
      a.adsK = 1;
      renderScene(0.016);
      assert.equal(a.inspect555, null);
      assert.equal(Renderer.layers.vmGlass.n, 1);
      switchWeapon(a, "glock18");
      renderScene(0.016);
      G.time += 0.13;
      renderScene(0.016);
      assert(!a.lower565);
      switchWeapon(a, k);
      a.switchT = 0;
      renderScene(0.016);
    }.toString() +
    ")()",
);
console.log(
  "AK17 GLB · 7680 builds including 1536 Glacial Rift, both LODs, presets, carry, reloads, laser, inspect, switch and ADS OK",
  peak,
);
