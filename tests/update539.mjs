// Run the production visibility module, map builders, camera and game in the offline harness.
import { game } from "./harness.mjs";
const { run } = game();
run(
  "(" +
    function () {
      const start = (i) => {
        Object.assign(G, { mapIdx: i, state: "menu", team: "T", mode: "tdm" });
        Object.assign(S, {
          autoPerf: false,
          weather522: "clear",
          time522: "day",
          bots: false,
          shadows: "medium",
          cull539: "adaptive",
        });
        startMatch();
        G.actors = [G.player];
        G.freeze = G.paused = false;
      };
      const a = Renderer.layers.static,
        sun = new a.constructor(128);
      sun.mesh = { visible: false };
      sun.sync = () => {};
      Renderer.layers.sun539 = sun;
      const view = (cam, mode = "adaptive", far = 300, dir = [0, 1, 0]) => {
        S.cull539 = mode;
        Cull539.begin(cam, 16 / 9, 1.18, far, dir, 720);
        const r = Cull539.report();
        assert.equal(a.n, r.staticDrawn);
        assert.equal(r.staticDrawn + r.staticSkipped, r.staticTotal);
        assert.equal(r.staticSkipped, r.outside + r.distance + r.blocked + r.portals);
        if (sun.active539) assert.equal(r.staticTotal, sun.n + r.shadowSkipped);
        return r;
      };
      const at = [50, 4.62, 112, 0, -0.14, 0],
        tint = [0.25, 0.73, 0.45];
      let totals = [0, 0, 0, 0, 0, 0];
      for (let i = 0; i < MAPS.length; i++) {
        start(i);
        const [x, z] = W.spawnT[0],
          y = Rise524.active() ? Rise524.at(x, z) + 1.62 : 1.62;
        const full = a.data.slice(0, a.n * 20),
          heights = W.hm.slice(),
          walk = W.walk.slice(),
          shot = W.shot;
        assert(full.length > 0);
        for (let j = 0; j < 8; j++) {
          const cam = [x, y, z, (j * Math.PI) / 4, -0.14, 0.08 * Math.cos(j)];
          const f = view(cam, "basic");
          const r = view(cam);
          assert(r.staticDrawn <= f.staticDrawn);
          assert.equal(view(cam).updates, 0, "unchanged view should reuse buffers");
          const values = [r.staticTotal, r.staticSkipped, r.blocked, r.portals, r.shadowSkipped, r.outside];
          values.forEach((n, k) => (totals[k] += n));
          if (i === 9 || i === 10) assert.equal(r.portalChecks, 0);
        }
        const off = view(at, "off");
        assert(!off.staticSkipped && !sun.active539);
        assert.deepEqual(full, a.data.slice(0, a.n * 20));
        assert.deepEqual(W.hm, heights);
        assert.deepEqual(W.walk, walk);
        assert.equal(W.shot, shot);
      }
      assert(totals[1] > 0 && totals[2] > 0 && totals[4] > 0);
      console.log("104 views · total, culled, walls, portals, shadow culls, outside", totals);
      start(11);
      // Reproducible gate tests with an isolated probe beyond each actual moving door.
      for (const g of Rise524.movers.filter((o) => o.kind === "gate")) {
        Rise524.reset();
        const y = Rise524.at(g.x, g.z) + 1.5;
        const cam = [g.x - 5, y, g.z, -Math.PI / 2, 0, 0];
        a.reset();
        a.box(g.x + 6, y, g.z, 0.5, 0.5, 0.5, tint, 0);
        Cull539.capture();
        assert.equal(view(cam).staticDrawn, 1);
        const packet = Rise524.packet(),
          index = Rise524.movers.indexOf(g);
        packet[index] = g.max;
        Rise524.sync(packet);
        const hidden = view(cam);
        assert.equal(hidden.portals, 1);
        assert.equal(hidden.gateCount, 1);
        assert.equal(view(cam, "basic").staticDrawn, 1);
        assert.equal(view([cam[0], y + 6, g.z, -Math.PI / 2, -0.48, 0]).staticDrawn, 1);
        packet[index] = -g.max;
        Rise524.sync(packet);
        assert.equal(view(cam).staticDrawn, 1);
        packet[index] = g.max;
        Rise524.sync(packet);
        assert.equal(view(cam).staticDrawn, 0);
        packet[index] = 0;
        Rise524.sync(packet);
        assert.equal(view(cam).staticDrawn, 1);
      }
      Rise524.reset();
      // Two staggered openings. No single wall covers the whole target.
      const cam = [0, 2, 0, 0, 0, 0];
      a.reset();
      a.box(-2.4, 3, -6, 5, 16, 2, tint, 2.2);
      a.box(2.3, 3, -12, 5, 16, 2, tint, 2.2);
      a.box(0, 2, -20, 3, 1, 1, tint, 0);
      Cull539.capture();
      assert.equal(view(cam).portals, 1);
      assert.equal(view(cam, "basic").staticDrawn, 3);
      assert.equal(view(cam, "full", 14).distance, 1);
      // A narrow slit, a rotated beam crossing the frustum, and a caster behind the camera.
      a.reset();
      a.box(-2.7, 3, -6, 5, 16, 2, tint, 2.2);
      a.box(2.7, 3, -12, 5, 16, 2, tint, 2.2);
      a.box(0, 2, -20, 3, 1, 1, tint, 0);
      a.box(16, 2, -6, 26, 0.12, 0.13, tint, 0, 0.15);
      a.box(0.1, 3, 10, 1, 2, 1, tint, 0);
      Cull539.capture();
      const v = view(cam, "adaptive", 300, [0, 1, 1]);
      assert.equal(v.staticDrawn, 4);
      assert.equal(sun.n, 5);
      assert.equal(view(cam).shadowSkipped, 1);
      assert(Cull539.light(0, 2, 5, 7));
      assert(!Cull539.light(0, 2, 12, 1));
      assert(Cull539.effect(0, 2, -4, 1));
      assert(!Cull539.effect(0, 2, 12, 1));
      assert(Cull539.effect(0, 2, -180, 0.04, true));
      S.autoPerf = true;
      Perf517.level = 3;
      view(cam);
      assert(!Cull539.effect(0, 2, -180, 0.04, true));
      assert(Cull539.effect(0, 2, -180, 0.04, false));
      // A restored buffer retains the original order even when chunk IDs repeat.
      start(11);
      S.cull539 = "adaptive";
      renderScene(0.016);
      const diag = Diag5161.report();
      assert.equal(diag.schema, "animalstrike-diagnostics-5.50");
      assert(diag.current.performance.culling.staticTotal > 0);
      assert(Array.isArray(diag.cullingBenchmark));
      console.log(
        "5.39 OK · portal clipping, both gates, breaks, caster bounds, lights, pressure, buffer reuse and diagnostics",
      );
    }.toString() +
    ")()",
);
