// Validate the production render lists with the offline renderer. The optional
// WebGPU browser checks compile the two shader paths and exercise device loss.
import { game } from "./harness.mjs";
const { run } = game();
run(
  "(" +
    function () {
      const set = (k, on) => {
        const el = $("s_" + k);
        el.checked = on;
        el.listeners.input();
      };
      const mip = Arena533.levels();
      assert.equal(mip.length, 9);
      assert.equal(mip, Arena533.levels());
      for (let i = 0; i < mip.length; i++) {
        const m = mip[i];
        assert.equal(m.size, 256 >> i);
        assert.equal(m.data.length, m.size * m.size * 4);
        if (i) {
          const prev = mip[i - 1],
            w = prev.size;
          for (let j = 0; j < m.size * m.size; j += 17) {
            const k = ((j % m.size) * 2 + Math.floor(j / m.size) * 2 * w) * 4;
            for (let c = 0; c < 4; c++) {
              let v =
                prev.data[k + c] + prev.data[k + c + 4] + prev.data[k + c + w * 4] + prev.data[k + c + w * 4 + 4];
              assert.equal(m.data[4 * j + c], Math.round(v / 4));
            }
          }
        }
      }
      const start = (i, mode = "tdm") => {
        Object.assign(G, { state: "menu", mode, team: "T", mapIdx: i });
        Object.assign(S, { bots: false, weather522: "clear", time522: "day", detail522: "high", autoPerf: false });
        startMatch();
        G.freeze = G.paused = false;
        G.actors = [G.player];
        G.time = 4;
        renderScene(0.016);
        return G.player;
      };
      const layers = Renderer.layers;
      const finite = () => {
        for (const L of [layers.dynamic, layers.viewmodel, layers.env, layers.static])
          assert(L.data.subarray(0, L.n * 20).every(Number.isFinite), "finite " + W.mapName);
      };
      const has = (l, k) => {
        for (let j = 19; j < l.n * 20; j += 20) if (Math.floor(-l.data[j] + 0.001) === k) return true;
        return false;
      };
      const profiles = new Set();
      for (let i = 0; i < MAPS.length; i++) {
        if (!MAPS[i]) continue;
        const a = start(i);
        const heights = W.hm.slice(),
          walk = W.walk.slice();
        profiles.add(Arena533.report().profile);
        assert.equal(W.mapName, MAPS[i].name);
        assert.equal(Arena533.flags[0], 1);
        for (const time of ["day", "night"]) {
          S.time522 = time;
          for (const on of [false, true]) {
            set("palette530", on);
            renderScene(0.017);
            finite();
            assert.equal(Arena533.flags[0], +on);
            assert.equal($("s_style529").disabled, !on);
            assert.deepEqual(W.hm, heights);
            assert.deepEqual(W.walk, walk);
          }
        }
      }
      assert.equal(profiles.size, MAPS.filter(Boolean).length);
      start(11); // The next cases exercise the Rise bridge.
      const r = G.player;
      Object.assign(r, {
        px: 50,
        py: 3,
        pz: 112,
        x: 50,
        y: 3,
        z: 112,
        yaw: 0,
        pitch: -0.14,
        cur: "ak17",
        switchT: 0,
      });
      const detail = (enabled, level) => {
        S.detail522 = level;
        set("lod531", enabled);
        renderScene(0.016);
        return Arena533.report().riseParts;
      };
      const full = detail(false, "high"),
        opt = detail(true, "high"),
        low = detail(true, "low");
      assert(full > opt && opt >= low && low > 200, [full, opt, low].join("/"));
      assert(Arena533.report().partsSkipped > 0);
      assert(Arena533.report().reducedShadows);
      const state = () => [r.hp, r.x, r.y, r.z, r.cur, r.inv.ak17.mag, r.spawnSeq, r.reloadT];
      const before = state();
      S.detail555 = "original"; // Verify the legacy procedural finish independently.
      set("finish532", false);
      renderScene(0.016);
      const base = layers.viewmodel.n;
      set("finish532", true);
      renderScene(0.016);
      assert(layers.viewmodel.n > base);
      r.flashT = 0.05;
      Env522.blast(50, 3.4, 107, true);
      Env522.impact(51, 4, 108, "metal");
      Net.applyEvent(["cast533", "clone", 51, 3, 106]);
      renderScene(0.016);
      finite();
      for (const k of [20, 21, 22]) assert(has(layers.env, k), "accent " + k);
      assert(has(layers.vmGlass, 24));
      assert.deepEqual(state(), before);
      for (let j = 0; j < 200; ++j) Env522.skill533("poopbomb", 51, 3, 107);
      renderScene(0.016);
      assert(Env522.report().accents533 <= 10);
      addArea("smoke", 50, 3, 107, r);
      FX.areas[0].age = 2;
      set("vfx533", false);
      renderScene(0.016);
      assert.equal(Env522.report().accents533, 0);
      assert(!has(layers.vmGlass, 24));
      assert(has(layers.env, 10));
      assert(smokeAt(50, 3, 107, 0));
      assert.deepEqual(state(), before);
      set("vfx533", true);
      set("palette530", true);
      const z = start(0, "zombie");
      assert.equal(Skills.canUse(z), false);
      z.held = "poopbomb";
      ZD.useHeld(z);
      renderScene(0.016);
      assert(!z.held);
      assert(FX.shots.some((s) => s.type === "mpoop"));
      assert.equal(Env522.report().accents533, 1);
      z.held = "clone";
      ZD.useHeld(z);
      renderScene(0.016);
      assert(G.actors.some((a) => a.clone));
      assert.equal(Env522.report().accents533, 2);
      for (let i = 0; i < 10; i++) renderScene(0.09);
      assert.equal(Env522.report().accents533, 0);
      assert.equal(Diag5161.report().schema, "animalstrike-diagnostics-5.56.13");
      console.log(
        "5.33 OK · 9 mip levels, 10 map profiles, LOD, equipment, smoke, combat accents, clone & bomb skills",
      );
    }.toString() +
    ")()",
);
