import assert from "node:assert/strict";
import K from "../src/armory556.js";
import { game } from "./harness.mjs";

assert.equal(K.guns.length, 39);
assert.equal(K.keys.length, 10);
assert.deepEqual(K.clean("ak17", { optic: "scope", under: "vertical", dmg: 10, foo: {}, laser: "green" }, 1), {
  under: "vertical",
});
assert.deepEqual(K.clean("dualberettas", { under: "vertical", stock: "heavy", optic: "dot" }), {});
assert.deepEqual(K.clean("awm", { optic: "dot", mag: "ext" }), { mag: "ext" });
assert.deepEqual(K.clean("r8", { mag: "fast", barrel: "short", laser: "red" }), { laser: "red" });
assert.deepEqual(K.clean("sword", { grip: "grain" }), {});
assert.equal(K.level(-20), 1);
assert.equal(K.level(100), 2);
assert.equal(K.level(2920), 30);
const xp = K.reward({}, { ak17: 8, m4a1: 2 }, 5, 100);
assert.deepEqual(xp, { ak17: 100 });
assert.deepEqual(K.reward({ ak17: 2892 }, { ak17: 900 }, 1, 400), { ak17: 2900 });
assert.deepEqual(K.reward({ ak17: 200 }, { ak17: 20 }, 0, 0), { ak17: 200 });
const data = K.state(
  {
    active: { ak17: { optic: "reflex", light: "tac", cosmetic: "gold" }, mortar: { optic: "scope" } },
    presets: Array(9).fill({ gun: "ak17", name: "<bad>".repeat(9), mods: { optic: "variable" } }),
    carried: { primary: "r8", secondary: "usp" },
  },
  xp,
);
assert.deepEqual(data.active, { ak17: { optic: "reflex" } });
assert.equal(data.presets.length, 5);
assert.equal(data.presets[0].name.length, 24);
assert(!data.presets[1].name.includes("<"));
assert.deepEqual(data.presets[0].mods, {});
assert.deepEqual(data.carried, { secondary: "usp" });
const { run } = game();
run(
  "(" +
    function () {
      const K = Kit556,
        X = Smith556;
      for (const k of K.guns) {
        assert(WEAPONS[k]?.st, k);
        const cfg = {};
        for (const s of K.keys) {
          for (const [id] of K.slots[s]) {
            if (!K.allowed(k, s, id)) continue;
            cfg[s] = id;
            assert.equal(K.clean(k, cfg)[s], id);
            const st = K.stats(cfg);
            assert(Object.values(st).every(Number.isFinite));
            assert(st.recoil >= 0.69 && st.speed <= 1.06 && st.dmg === 1 && st.rof === 1);
          }
        }
        let n = 0;
        for (const l of [0, 1, 2]) {
          const m = Arms555.build(k, cfg, l);
          assert(m.parts.length >= n, k + " LOD");
          n = m.parts.length;
          for (const p of m.parts) {
            assert([p.x, p.y, p.z, p.w, p.d, p.l, p.p, p.r, p.yaw, ...p.col].every(Number.isFinite), k);
            assert(p.w > 0 && p.d > 0 && p.l > 0, k);
            assert(["box", "pad", "cyl"].includes(p.shape));
          }
          if (m.optic) assert(m.rad > 0 && m.sockets.optic[1] > 0.1);
        }
      }
      Object.assign(G, { state: "menu", mode: "tdm", team: "T", mapIdx: 12 });
      S.bots = false;
      const item = {
        gun: "ak17",
        mods: { optic: "dot", mag: "fast", muzzle: "brake", under: "vertical", light: "lamp", laser: "red" },
        name: "Test build",
      };
      assert(!X.change("equip", 0, { gun: "ak17", mods: { optic: "variable" } }));
      assert(X.change("save", 0, item));
      assert(X.change("equip", 0, item));
      assert(X.change("delete", 0));
      assert(!X.data.presets[0]);
      assert(X.change("equip", 0, { gun: "glock18", mods: { optic: "dot" } }));
      assert.equal(LOADOUT.secondary, "glock18");
      startMatch();
      G.paused = false;
      G.freeze = false;
      const p = G.player,
        w = WEAPONS.ak17;
      Object.assign(p, {
        cur: "ak17",
        alive: true,
        adsK: 0,
        ads: false,
        reloadT: 0,
        switchT: 0,
        scoped: 0,
        boltT: 0,
      });
      assert(!X.change("legacy", 0, item));
      assert.equal(X.config(p, w).optic, "dot");
      assert.equal(TAC.of(p), "laser");
      assert.equal(magOf(p, w), Math.round(0.91 * w.mag));
      assert.equal(wmod(p, w).recoil, 0.88 * 0.89);
      assert.equal(wmod(p, w).dmg, 1);
      assert(!X.config({ isPlayer: false }, w));
      G.time = 1;
      Arms555.inspect(p);
      assert.equal(p.inspect555, 1);
      G.time = 2;
      renderScene(0.016);
      p.ads = true;
      p.adsK = 1;
      renderScene(0.016);
      assert.equal(p.inspect555, null);
      assert.equal(Renderer.layers.vmGlass.n, 1);
      assert(Arms555.aim(p));
      assert.equal(Arms555.zoom(p, w), 1);
      p.kills = 4;
      for (let i = 0; i < 4; i++) X.hit(p, "ak17");
      X.award(p, 100);
      assert.equal(X.xp.ak17, 100);
      G.state = "menu";
      assert(X.change("legacy", 0, item));
      assert(!X.config(p, w));
      S.detail555 = "original";
      assert(!Arms555.enabled(p, w));
      assert(X.change("equip", 0, { gun: "ak17", mods: { optic: "reflex" } }));
      assert(Arms555.enabled(p, w));
    }.toString() +
    ")()",
);
console.log(
  "5.55 / 5.56 OK · weapon meshes, sockets, compatibility, limits, presets, XP, inspect, ADS, glass, match lock and legacy restore",
);
