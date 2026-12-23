// Simulation and renderer-list integration. Exercises the same code as a
// browser frame without requiring a GPU, account or active multiplayer room.
import { game } from "./harness.mjs";
const { run } = game();
run(
  "(" +
    function () {
      Object.assign(G, { state: "menu", mapIdx: 14, mode: "bomb", team: "T" });
      Object.assign(S, {
        autoPerf: false,
        adapt554: false,
        advanced559: true,
        vfx533: true,
        fxQuality554: "high",
        post: true,
        heat554: true,
        dynLights: true,
        bots: false,
        decals: true,
      });
      startMatch();
      G.paused = false;
      G.freeze = false;
      const b = G.bomb,
        p = G.player;
      const point = [103.43, 0.9, 54.55, 0.27, -0.29, 0];
      cameraSetup = () => {
        G.camPos = point.slice(0, 3);
        return point;
      };
      Object.assign(p, { x: 103, y: 0, z: 53, yaw: 0, alive: true, carrying: true });
      let frame;
      Renderer.render = (f) => {
        frame = f;
      };
      const draw = () => {
        renderScene(0.016);
        const l = Renderer.layers.env;
        assert(l.data.subarray(0, l.n * 20).every(Number.isFinite));
        const ids = Array.from({ length: l.n }, (_, i) => Math.floor(-l.data[i * 20 + 19] + 0.001));
        const stats = VFX559.report();
        assert(stats.used <= stats.limit);
        assert(Number.isFinite(stats.power));
        return ids.filter((k) => k >= 40);
      };
      assert(!draw().includes(41));
      p.carrying = false;
      Object.assign(b, { x: 103, y: 0, z: 53, yaw: 0, state: "dropped", carrier: null });
      assert(!draw().includes(42));
      Object.assign(b, { state: "planted", timer: 38.14 });
      const start = JSON.stringify(b);
      G.time = 1.86;
      const high = draw();
      assert.equal(high.filter((n) => n === 42).length, 4);
      assert(high.includes(41) && high.includes(44) && high.includes(43) && high.includes(40));
      assert(frame.energy559 > 0 && frame.advanced559);
      assert(frame.lights.some((o) => o.x === 103 && o.z === 53 && o.b > o.r));
      assert(Combat554.report().heatSources > 0);
      assert.equal(JSON.stringify(b), start);
      S.fxQuality554 = "low";
      const low = draw();
      assert(low.length < high.length);
      assert(low.includes(42));
      assert(low.includes(47));
      assert(!frame.advanced559);
      assert.equal(Combat554.report().heatSources, 0);
      S.fxQuality554 = "ultra";
      assert(draw().length >= high.length);
      S.decals = false;
      assert(!draw().includes(42));
      S.decals = true;
      FX.areas.push({ type: "smoke", x: 103, y: 0, z: 53, r: 2.2, age: 1.2, dur: 11 });
      assert.equal(draw().length, 0);
      FX.areas.length = 0;
      b.timer = 1;
      draw();
      assert(VFX559.power >= 1);
      b.yaw = Math.PI / 4;
      assert.equal(draw().filter((k) => k === 42).length, 4);
      S.dynLights = false;
      draw();
      assert.equal(frame.lights, null);
      S.dynLights = true;
      b.state = "defused";
      G.roundEndT = 4.7;
      assert(draw().includes(41));
      G.roundEndT = 3.8;
      assert(!draw().length);
      b.state = "exploded";
      G.roundEndT = 4.82;
      assert(draw().includes(43));
      G.roundEndT = 3;
      assert.equal(draw().length, 0);
      b.state = "planted";
      S.advanced559 = false;
      assert.equal(draw().length, 0);
      assert.equal(frame.energy559, 0);
      S.advanced559 = true;
      point[2] += 60;
      assert(!draw().length);
      point[2] -= 60;
      G.mode = "tdm";
      assert(!draw().length);
      Combat554.blast(103, 0.05, 53, false);
      assert(draw().includes(40));
      S.vfx533 = false;
      assert(!draw().length);
      console.log(
        "Advanced VFX · quality, animated footprints, light, heat, visibility, transitions, combat and toggles OK",
      );
    }.toString() +
    ")()",
);
