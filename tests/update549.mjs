// Run against the production game in an isolated browser harness. No remote services.
import assert from "node:assert/strict";
import wire from "../src/wire548.js";
import { game } from "./harness.mjs";
const packet = {
  t: "relay",
  to: "all",
  epoch: 42,
  d: {
    k: "s",
    seq: 1,
    e: [["snd", "boom", -0.13, 12]],
    a: [[2, 0, -12.01, 0.001, 1.011, -1.272, 120, 1234567, "café 🌿", false, null, [1, 3], 2.5e12]],
  },
};
const bytes = wire.encode(packet);
assert(bytes);
assert.deepEqual(wire.decode(bytes), packet);
assert.deepEqual(wire.decode(JSON.stringify(packet)), packet);
assert.throws(() => wire.decode(bytes.subarray(0, -1)));
assert.throws(() => wire.decode(new Uint8Array(4)));
const { run, advance } = game();
run(
  "(" +
    function () {
      const start = (i, mode = "tdm") => {
        Object.assign(S, { autoPerf: false, detail522: "high", bots: true, shadows: "medium", greedy542: true });
        Object.assign(G, { state: "menu", mapIdx: i, mode, team: "T" });
        startMatch();
        G.freeze = false;
        G.paused = false;
      };
      // Every original tile remains covered once. Liquids remain holes.
      let floorDrop = 0;
      for (let i = 0; i < 11; i++) {
        if (!MAPS[i]) continue;
        start(i);
        const check = (enabled) => {
          S.greedy542 = enabled;
          const seen = new Uint8Array(W.w * W.h);
          let n = 0;
          Perf549.floors(
            {
              box(x, y, z, w, h, d, color, mat) {
                assert.equal(y, -0.1);
                assert.equal(h, 0.2);
                n++;
                for (let j = (z - d / 2) / CS; j < (z + d / 2) / CS; j++)
                  for (let k = (x - w / 2) / CS; k < (x + w / 2) / CS; k++) seen[j * W.w + k]++;
              },
            },
            W.w,
            W.h,
            W.theme,
          );
          for (let j = 0; j < seen.length; j++) assert.equal(seen[j], W.ch[j] === "w" ? 0 : 1, W.mapName);
          return n;
        };
        const old = check(false),
          merged = check(true);
        assert(merged <= old, W.mapName);
        floorDrop += old - merged;
      }
      assert(floorDrop > 0);
      start(11);
      const [x, z] = W.spawnT[0],
        [u, v] = W.spawnC[0];
      const first = findPath(x, z, u, v),
        allocations = Nav547.allocations();
      assert(first?.length > 0);
      for (let i = 0; i < 32; i++) assert.deepEqual(findPath(x, z, u, v), first);
      assert.equal(Nav547.allocations(), allocations);
      assert.equal(Nav547.route(new Uint8Array([1, 0, 0, 1]), 2, null, 0, 3), null);
      assert.equal(Nav547.route(new Uint8Array([1, 1]), 2, [0, 0.8], 0, 1), null);
      assert.deepEqual(Nav547.route(new Uint8Array([1, 1]), 2, [0, 0.5], 0, 1), [1]);
      const w = W.walk.slice(),
        hm = W.hm.slice();
      let stub;
      globalThis.Worker = class {
        constructor() {
          stub = this;
        }
        postMessage(m) {
          if (m.kind === "map") this.grid = m;
          else this.req = m;
        }
        reply(job) {
          const a = this.grid;
          this.onmessage({
            data: { id: job.id, version: job.version, path: Nav547.route(a.walk, a.w, a.level, job.s, job.g) },
          });
        }
        terminate() {}
      };
      const bot = { ai: {}, x, z };
      S.worker547 = true;
      assert.equal(Jobs547.request(bot, u, v), undefined);
      stub.reply(stub.req);
      assert.deepEqual(Jobs547.request(bot, u, v), first);
      Jobs547.request(bot, u, v);
      const old = stub.req;
      Jobs547.invalidate();
      Jobs547.request(bot, u, v);
      stub.reply(old);
      assert.equal(Jobs547.request(bot, u, v), undefined, "stale reply must not be used");
      stub.reply(stub.req);
      assert.deepEqual(Jobs547.request(bot, u, v), first);
      Jobs547.stop();
      S.worker547 = false;
      assert.deepEqual(Jobs547.request(bot, u, v), first);
      const sun = (Renderer.layers.sun539 = new Renderer.layers.static.constructor(128));
      sun.mesh = { visible: false };
      sun.sync = () => {};
      Renderer.cache541 = true;
      const eye = [50, 4.62, 112, 0, -0.14, 0];
      const draw = () => Cull539.begin(eye, 16 / 9, 1.05, 240, [0.5, 1, 0.3], 720);
      S.cache541 = true;
      draw();
      const rev = sun.rev;
      assert(sun.cache541);
      assert.equal(sun.n, Cull539.report().staticTotal);
      eye[3] = Math.PI;
      draw();
      assert.equal(sun.rev, rev);
      S.shadows = "ultra";
      draw();
      assert(!sun.cache541);
      S.shadows = "off";
      draw();
      assert(!sun.active539);
      assert.deepEqual(W.walk, w);
      assert.deepEqual(W.hm, hm);
      const list = Perf549.clearLights();
      for (const i of [8, 2, 9, 4, 7, 6, 3, 1, 5]) Perf549.light(list, 0, 0, 0, [1, 1, 1], 1, 2, i, 4);
      assert.deepEqual(
        list.map((e) => e.s),
        [1, 2, 3, 4],
      );
      Perf549.aiTick();
      let scans = 0;
      for (let i = 0; i < 20; i++) scans += +Perf549.scan(bot, { scanT: 0 });
      assert(scans > 0 && scans < 20);
      assert(Perf549.scan(bot, { scanT: -0.06 }));
      assert(Perf549.scan(bot, { target: {}, scanT: 0 }));
      const p = G.player;
      S.hud545 = true;
      assert.equal(Perf549.hud(p, 1000), 7);
      assert.equal(Perf549.hud(p, 1001), 0);
      S.hud545 = false;
      assert.equal(Perf549.hud(p, 1002), 7);
      S.autoPerf = true;
      Perf517.level = 0;
      for (let i = 0; i < 10; i++) Perf549.end(performance.now());
      Perf549.adapt(0.5, 35, 16);
      assert.equal(Perf549.stage(), 0);
      Perf549.adapt(1, 35, 16);
      assert.equal(Perf549.stage(), 1);
      Perf549.adapt(4, 16, 16.67);
      assert.equal(Perf549.stage(), 0);
      assert.equal(Diag5161.report().current.performance.engine.frames, 10);
      // Actual TDM snapshots, a separately maintained receive baseline and a shot event.
      let data;
      const original = Net.relay;
      Net.ws = { wire548: true, bufferedAmount: 0 };
      Link518.reset();
      S.wire548 = true;
      Net.relay = (to, d) => (data = { t: "relay", to, epoch: 1, d });
      Net.sendSnap();
      const raw = new TextEncoder().encode(JSON.stringify(data)).length;
      const frame = Wire548.encode(data);
      assert(frame && frame.length < raw);
      const decoded = Link518.decode(Wire548.decode(frame).d);
      assert.equal(decoded.a.length, G.actors.length);
      const full = JSON.parse(JSON.stringify(decoded));
      p.x += 0.123;
      G.time += 0.05;
      Net.events = [["f", p.id, 1, 0]];
      Net.sendSnap();
      assert.equal(data.d.patch548, 1);
      assert(!data.d.a);
      assert(!("sl" in data.d.m));
      const delta = Link518.decode(Wire548.decode(Wire548.encode(data)).d);
      assert.equal(delta.m.sl, full.m.sl);
      assert.deepEqual(delta.e, [["f", p.id, 1, 0]]);
      assert.equal(delta.a[0][1], r2(p.x));
      S.wire548 = false;
      Net.sendSnap();
      assert(!data.d.patch548);
      assert("sl" in data.d.m);
      Net.relay = original;
      Net.ws = null;
      Link518.reset();
      console.log(
        "5.49 OK · merged floor boxes",
        floorDrop,
        "· TDM keyframe",
        G.actors.length,
        "actors",
        raw,
        "JSON bytes to",
        frame.length,
        "binary bytes",
      );
    }.toString() +
    ")()",
);
