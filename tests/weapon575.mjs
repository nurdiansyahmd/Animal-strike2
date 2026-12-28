import assert from "node:assert/strict";
import K from "../src/armory556.js";
import { game } from "./harness.mjs";
const ak = "ak17mk2";
const old = { mag: "drum", muzzle: "sil", optic: "flip", under: "beam", stock: "tac" };
for (const cosmetic of Object.keys(K.skins)) {
  const build = { ...old, cosmetic };
  assert.deepEqual(K.clean(ak, build, 1), build);
  assert.deepEqual(K.stats(build), K.stats(old));
  for (const id of K.guns) if (id !== ak) assert.equal(K.clean(id, build).cosmetic, undefined);
  const saved = K.state({ active: { [ak]: build }, presets: [{ gun: ak, mods: build, name: "Core" }] }, {});
  assert.deepEqual(saved.active[ak], build);
  assert.deepEqual(saved.presets[0].mods, build);
}
assert.deepEqual(K.clean(ak, { cosmetic: "__proto__" }), {});
for (const mag of ["factory", "fast", "ext", "drum"]) {
  for (const dry of [false, true]) {
    let travel = 0,
      bolt = 0;
    for (let i = 0; i <= 300; i++) {
      const m = K.motion(i / 300, dry, mag, 0);
      assert(Object.values(m).every(Number.isFinite));
      assert(m.contact >= 0 && m.contact <= 1);
      if (i === 0 || i === 300)
        assert(Math.hypot(m.x, m.y, m.z, m.roll, m.tilt, m.contact, m.pull, m.bolt) < 1e-5);
      travel = Math.max(travel, -m.y);
      bolt = Math.max(bolt, m.bolt);
    }
    assert(travel > 0.24 && travel < 0.32);
    assert(dry ? bolt > 0.06 : bolt === 0);
  }
}
assert(K.motion(0, false, "drum", 1).trigger > 0);
const { run } = game();
run(
  "(" +
    function () {
      const k = "ak17mk2",
        C = Weapon575;
      Object.assign(G, { state: "menu", mapIdx: 14, mode: "tdm", team: "T" });
      Object.assign(S, {
        autoPerf: false,
        adapt554: false,
        reactive575: true,
        shell575: true,
        finisher575: true,
        vfx533: true,
        fxQuality554: "high",
        post: true,
        dynLights: true,
        heat554: true,
        bots: false,
      });
      assert(
        Smith556.change("equip", 0, { gun: k, mods: { cosmetic: "core", mag: "fast", under: "vertical" } }),
      );
      startMatch();
      G.paused = G.freeze = false;
      const a = G.player,
        w = WEAPONS[k];
      Object.assign(a, { x: 103, y: 0, z: 53, yaw: 0, pitch: 0, alive: true, ads: false, adsK: 0, switchT: 0 });
      G.time = 1;
      renderScene(0.016);
      assert.equal(C.report().skin, "Ancient Core");
      assert.equal(Combat554.quality(), 2);
      const inv = a.inv[k];
      inv.mag = 0;
      inv.res = 90;
      startReload(a);
      a.reloadT = a.reloadDur * 0.69;
      for (let i = 0; i < 3; i++) renderScene(0.016);
      assert.equal(C.report().drops, 1);
      assert.equal(C.report().magazines, 1);
      assert.equal(inv.mag, 0);
      a.reloadT = 0;
      inv.mag = 5;
      startReload(a);
      a.reloadT = a.reloadDur * 0.58;
      renderScene(0.016);
      assert.equal(C.report().drops, 1);
      a.reloadT = 0;
      for (let i = 0; i < 12; i++) Combat554.shot(a, w, k);
      assert.equal(C.report().heat, 1);
      renderScene(0.016);
      G.time += 4;
      assert.equal(C.report().heat, 0);
      const victim = { x: 103, y: 0, z: 50, spawnSeq: 0, alive: false, team: "CT" };
      C.elimination(a, a, k);
      C.elimination(a, victim, "ak17");
      assert.equal(C.report().effects, 0);
      for (let i = 1; i <= 3; i++) {
        victim.spawnSeq = i;
        Smith556.hit(a, k);
        C.elimination(a, victim, k);
        C.elimination(a, victim, k);
        assert.equal(C.report().effects, i);
        assert.equal(C.report().finishers, i === 3 ? 1 : 0);
      }
      assert.equal(C.report().kills, 3);
      for (let i = 0; i < 45; i++) {
        G.time += 0.09;
        renderScene(0.09);
      }
      assert.equal(C.report().effects, 0);
      assert.equal(C.report().magazines, 0);
      for (let i = 0; i < 30; i++) {
        victim.spawnSeq++;
        C.elimination(a, victim, k);
        const motion = Kit556.motion(0.31, true, "fast");
        a.reload575++;
        C.bind(a, { mag: "fast" }, { progress: 0.31, empty: true, motion }, true);
      }
      assert.equal(C.report().effects, 3);
      assert.equal(C.report().magazines, 5);
      Combat554.clear();
      S.shell575 = S.finisher575 = S.reactive575 = false;
      victim.spawnSeq++;
      C.elimination(a, victim, k);
      const anim = { progress: 0.32, empty: true, motion: Kit556.motion(0.32, true, "fast") };
      C.bind(a, { cosmetic: "core" }, anim, true);
      assert(!anim.animated && !anim.detached && !C.report().effects && !C.report().magazines);
      assert.equal(inv.mag, 5);
      assert.equal(Diag5161.report().current.weapon575.skin, "Ancient Core");
      S.reactive575 = true;
      Smith556.data.active[k] = { cosmetic: "glacial" };
      const frost = {};
      a.adsK = 1;
      S.frost576 = false;
      C.bind(a, Arms555.mod(a), frost, true);
      assert(frost.skin.frost && !frost.vapor576 && frost.aim576 === 1);
      a.adsK = 0;
      S.frost576 = true;
      C.bind(a, Arms555.mod(a), frost, true);
      assert(frost.vapor576 && frost.aim576 === 0);
      renderScene(0.016);
      assert.equal(Diag5161.report().current.weapon575.skin, "Glacial Rift");
      assert.equal(inv.mag,5);
    }.toString() +
    ")()",
);
console.log("AK17 · cosmetic isolation, charge, reload, heat decay, effect budgets and toggles OK");
