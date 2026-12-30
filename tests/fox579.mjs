import { loadFox579 } from "../src/render/fox579.mjs";
import { clips579 } from "../src/render/fox-motion579.mjs";
import assert from "node:assert/strict";
import { mkdtempSync, cpSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { game } from "./harness.mjs";
const path = mkdtempSync(join(tmpdir(), "as579-"));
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
  const data = await parse("characters/Fox579.glb");
  const asset = await loadFox579(T, {
    loadAsync: async (href) => {
      assert.ok(href.endsWith("/Assets/models/characters/Fox579.glb"));
      return data;
    },
  });
  assert.equal(asset.clips.length, 16);
  assert.deepEqual(
    asset.clips.map((a) => a.name),
    Object.keys(clips579),
  );
  const menu = readFileSync(new URL("../AnimalStrike.html", import.meta.url), "utf8")
    .split('id="foxClip579"')[1]
    .split("</select>")[0];
  for (const clip of asset.clips) {
    assert.ok(menu.includes(clip.name));
    assert.ok(Math.abs(clip.duration - clips579[clip.name]) < 1e-5);
    for (const t of clip.tracks) {
      assert.ok(t.values.every(Number.isFinite));
      if (t.name.endsWith("quaternion")) {
        for (let i = 0; i < t.values.length; i += 4)
          assert.ok(Math.abs(new T.Quaternion().fromArray(t.values, i).length() - 1) < 1e-5);
      }
      if (!["Down", "Throw"].includes(clip.name)) {
        const d = t.getValueSize();
        for (let i = 0; i < d; i++)
          assert.ok(
            Math.abs(t.values[i] - t.values[t.values.length - d + i]) < 0.00001,
            clip.name + " " + t.name,
          );
      }
    }
  }
  const scene = new T.Scene(),
    A = asset.instance(scene),
    B = asset.instance(scene),
    studio = asset.instance(scene, true);
  const base = new T.Matrix4().identity().elements;
  const a = {
    id: 1,
    team: "CT",
    animal: "fox",
    alive: true,
    onGround: true,
    x: 1,
    y: 0,
    z: 0,
    yaw: 0,
    crK: 0,
  };
  const options = { time: 1, animate: true, armed: true, lod: 2, lh: -0.29 };
  const a1 = A.update(base, a, options);
  const rest = a1.gun.clone(),
    head = a1.head.elements[13];
  const lensHead = asset.instance(new T.Group()).update(null, a, { ...options, cameraOnly: true });
  assert.ok(lensHead.elements.every(Number.isFinite));
  assert.ok(Math.abs(lensHead.elements[13] - head) < 1e-6);
  const testScale = asset
    .instance(new T.Group())
    .update(base, a, { ...options, visual64: [0.55, 1.75, 6.1] });
  assert.ok(Math.abs(testScale.head.elements[13] - head * 1.75) < 1e-5);
  const b1 = B.update(base, { ...a, team: "T", crK: 1 }, { ...options, lod: 0 });
  assert.notEqual(A.skin.skeleton.bones[0], B.skin.skeleton.bones[0]);
  assert.equal(A.skin.skeleton.bones.length, 33);
  assert.ok(head - b1.head.elements[13] > 0.24);
  assert.notEqual(A.skin.material.color.getHex(), B.skin.material.color.getHex());
  for (const [obj, budget] of [
    [A, 34000],
    [B, 9500],
  ]) {
    const geo = obj.skin.geometry;
    assert.ok(geo.index.count / 3 <= budget && geo.index.count / 3 >= budget - 30);
    const weights = geo.attributes.skinWeight,
      ids = geo.attributes.skinIndex;
    assert.ok(ids.array.every((i) => i < 33));
    for (let i = 0; i < weights.count; i++) {
      const v = new T.Vector4().fromBufferAttribute(weights, i);
      assert.ok(Math.abs(v.x + v.y + v.z + v.w - 1) < 1e-5);
    }
  }
  for (const mode of Object.keys(clips579)) {
    for (const p of [0, 0.2, 0.5, 0.75, 0.999]) {
      const f = studio.update(base, a, { ...options, time: p * clips579[mode], mode });
      assert.ok(f.gun.elements.every(Number.isFinite));
      scene.updateMatrixWorld(true);
      studio.skin.skeleton.update();
      assert.ok(studio.skin.skeleton.boneMatrices.every(Number.isFinite), mode);
    }
  }
  assert.ok(!A.update(base, { ...a, flashT: 0.055 }, options).gun.equals(rest));
  assert.ok(!A.update(base, { ...a, reloadT: 0.7, reloadDur: 1.4 }, options).gun.equals(rest));
  const { ctx, run } = game();
  let count = 0;
  ctx.model = {
    state: () => "ready",
    draw(matrix, actor, opts) {
      count++;
      const frame = A.update(matrix, actor, opts);
      scene.updateMatrixWorld(true);
      A.skin.skeleton.update();
      assert.ok(frame.head.elements.every(Number.isFinite));
      assert.ok(A.skin.skeleton.boneMatrices.every(Number.isFinite));
      return frame;
    },
  };
  run(`(()=>{
    Object.assign(G,{mode:"tdm",mapIdx:0,animal:"fox"});
    Object.assign(S,{bots:false,animate519:true,ragdoll519:true,charModel:"smooth"});
    startMatch();
    const player=G.player;
    Object.assign(player,{animal:"fox",x:10,y:0,z:9,px:10,py:0,pz:9,yaw:0,pitch:0,cur:"ak17",alive:true,prot:0,helmet:true});
    G.camPos=[10,1,6];G.alpha=1;
    Renderer.fox579=()=>model;
    const b=Renderer.layers.dynamic;
    b.shape=(name,m,r,g,b,mode)=>assert([...m,r,g,b,mode].every(Number.isFinite));
    function draw(){Motion519.tick(player,1/60);drawActorBody(b,player)}
    draw();player.x+=.058;draw();
    player.crK=1;player.reloadT=.85;player.reloadDur=1.7;draw();
    player.cur="knife";player.swingT=.5;draw();
    player.alive=false;player.deadT=.02;draw();
    assert(player.motion519.rag);
    player.alive=true;player.animal="cat";draw();
    player.animal="fox";S.charModel="classic";draw();
  })()`);
  assert.equal(count, 5);
  console.log("Fox 5.79 OK · 16 clips, 33 bones, two LODs, weapon grips, crouch, ragdoll, classic fallback");
} finally {
  rmSync(path, { recursive: true, force: true });
}
