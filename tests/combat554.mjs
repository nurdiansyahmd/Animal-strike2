// Exercise the real room filters, combat events and render lists without requiring a hardware GPU.
import { game } from "./harness.mjs";
const { run } = game();
run(
  "(" +
    function () {
      const ids = [0, 1, 2, 3, 4, 5, 6, 8, 11, 12, 14];
      assert.deepEqual(
        [...mapOptions554().matchAll(/value="(\d+)"/g)].map((m) => Number(m[1])),
        ids,
      );
      for (const name of [
        "Arena 01",
        "arena_01.glb",
        "ARENA-1",
        "Feedwork",
        "Feedworks: Shift Clash",
        "feedworks_tdm_v8.glb",
        "MIDNIGHT LIBRARY",
        "Oceanliner.glb",
      ])
        assert(retired554(name), name);
      for (const name of ["Arena 10", "arena_02.glb", "Farm Mart", "Rise", "IceRush"])
        assert(!retired554(name), name);
      assert.deepEqual(
        [8, 11, 12].map((i) => MAPS[i].name),
        ["Farm Mart", "Rise", "IceRush"],
      );
      for (const mode of Object.keys(MODE_NAMES)) {
        for (const i of [7, 9, 10, 13]) assert(!mapModeOk(i, mode));
        for (let n = 0; n < 80; n++) {
          const i = randomModeMap(mode);
          assert(ids.includes(i) && mapModeOk(i, mode));
        }
      }
      Object.assign(G, { state: "menu", mode: "tdm", team: "T", mapIdx: 12 });
      Object.assign(S, {
        post: true,
        heat554: true,
        fxQuality554: "high",
        vfx533: true,
        adapt554: true,
        autoPerf: false,
        bots: false,
        decals: true,
        dynLights: true,
      });
      startMatch();
      G.paused = false;
      G.freeze = false;
      G.time = 3;
      const p = G.player;
      Object.assign(p, {
        x: 125,
        px: 125,
        z: 105,
        pz: 105,
        y: 0,
        py: 0,
        yaw: 0,
        pitch: 0,
        cur: "ak17",
        adsK: 0,
        prot: 0,
        alive: true,
        switchT: 0,
        scoped: 0,
      });
      G.actors = [p];
      cameraSetup = () => {
        G.camPos = [125, 1.6, 105];
        return [125, 1.6, 105, 0, -0.035, 0];
      };
      const frame = (dt = 0.016) => {
        G.time += dt;
        updateFx(dt);
        renderScene(dt);
      };
      const modes = (layer) => {
        const a = Renderer.layers[layer];
        return Array.from({ length: a.n }, (_, i) => Math.floor(-a.data[i * 20 + 19] + 0.001));
      };
      const has = (m, layer = "env") => assert(modes(layer).includes(m), "missing " + layer + " mode " + m);
      const C = Combat554,
        stats = () => C.report();
      frame();
      assert.equal(stats().quality, "high");
      assert(C.scale(WEAPONS.usp, "usp") < C.scale(WEAPONS.ak17, "ak17"));
      C.shot(p, WEAPONS.ak17, "ak17");
      p.flashT = 0.05;
      frame();
      assert.equal(stats().shots, 1);
      assert.equal(stats().shells, 1);
      has(24, "vmGlass");
      has(33);
      p.flashT = 0;
      Net.applyEvent(["f", p.id, WKEYS.indexOf("ak17"), 125, 0, 101, 0]);
      assert.equal(stats().shots, 1, "no local echo");
      const other = { ...p, id: 1234, isPlayer: false, z: 102 };
      G.actors.push(other);
      Net.applyEvent(["f", other.id, WKEYS.indexOf("ak17"), 125, 0, 99, 0]);
      assert.equal(stats().shots, 2);
      frame();
      has(24);
      other.ghost = true;
      C.shot(other, WEAPONS.ak17, "ak17");
      assert.equal(stats().shots, 2);
      G.actors.pop();
      const used = { ...RH };
      C.nearMiss(125.7, eyeY(p), 100, 125.7, eyeY(p), 110);
      assert.deepEqual({ ...RH }, used);
      for (let j = 0; j < 36; j++) frame(0.033);
      assert(stats().bounces > 0, "no shell contact");
      for (let j = 0; j < 44; j++) frame(0.033);
      assert.equal(stats().shells, 0);
      assert.equal(gfMatAt(72, 2.5, 62, cellIdx(36, 31)), "ice");
      assert.equal(gfMatAt(125, 0, 100, -1), "snow");
      const before = FX.decals.length;
      gfImpact(125, 0, 100, 0, 1, 0, true, -1);
      assert.equal(FX.decals.length, before);
      decal(125, 0, 100, 0, 1, 0, "metal");
      frame();
      has(29);
      updateFx(21);
      assert.equal(FX.decals.length, 0);
      for (const mat of ["snow", "metal", "wood", "leaf", "ice", "glass", "water", "stone", "sand", "dirt"]) {
        C.clear();
        C.impact(125, 0, 100, 0, 1, 0, mat);
        assert(stats().active > 0);
        if (mat === "metal") {
          frame();
          has(24);
          has(32);
        }
      }
      const reset = () => {
        C.clear();
        FX.areas.length = 0;
        FX.flash = 0;
        FX.lights.length = 0;
      };
      for (const type of ["fire", "toxic", "smoke"]) {
        reset();
        addArea(type, 125, 0, 97, p);
        const a = FX.areas[0];
        a.age = 2;
        frame();
        has(type === "fire" ? 26 : type === "toxic" ? 30 : 25);
        if (type === "fire") {
          assert(stats().heatSources > 0);
          S.post = false;
          frame();
          assert.equal(stats().heatSources, 0);
          S.post = true;
          S.heat554 = false;
          frame();
          assert.equal(stats().heatSources, 0);
          S.heat554 = true;
          p.scoped = true;
          frame();
          assert.equal(stats().heatSources, 0);
          p.scoped = false;
        } else {
          const blocked = () => smokeBlocks(125, 1.6, 105, 125, 1.6, 90);
          assert(blocked());
          const core = modes("env").filter((m) => m === 10).length;
          assert(core > 0);
          for (const quality of ["low", "medium", "high", "ultra"]) {
            S.fxQuality554 = quality;
            frame();
            assert(blocked());
            assert.equal(modes("env").filter((m) => m === 10).length, core);
          }
          S.fxQuality554 = "high";
          S.vfx533 = false;
          frame();
          assert(blocked());
          a.z = 105;
          frame();
          assert.equal($("vapor554").dataset.kind, type);
          assert.equal($("vapor554").style.opacity, "1");
          S.vfx533 = true;
          a.age = a.dur - 0.5;
          frame();
          assert(!blocked());
        }
      }
      reset();
      explodeFx(125, 0.11, 97, false);
      frame(0.08);
      frame(0.08);
      has(27);
      has(31);
      has(28);
      assert.equal($("vapor554").style.opacity, "0");
      for (let i = 0; i < 12; i++) frame(0.08);
      has(25);
      reset();
      S.autoPerf = true;
      Perf517.level = 4;
      frame();
      assert.equal(stats().quality, "low");
      assert.equal(stats().capacity, 300);
      S.adapt554 = false;
      frame();
      assert.equal(stats().quality, "high");
      const stress = () => {
        for (let i = 0; i < 450; i++) C.impact(125, 1, 100, 0, 1, 0, "metal");
      };
      stress();
      const full = stats();
      assert(full.active <= full.capacity && full.dropped > 0);
      C.clear();
      stress();
      assert.equal(stats().created, full.created);
      S.adapt554 = true;
      frame();
      assert(stats().active <= 300);
      S.vfx533 = false;
      frame();
      C.shot(p, WEAPONS.ak17, "ak17");
      assert.equal(stats().active, 0);
      assert.equal(stats().heatSources, 0);
      assert.equal(stats().created, stats().free);
      console.log(
        "5.54.10 OK · retired IDs, 11 arenas, remote/local fire, shell collision, impacts, cloud visibility, heat, blasts and pool reuse",
      );
    }.toString() +
    ")()",
);
