import { game } from "./harness.mjs";
const { run } = game();
run(
  "(" +
    function () {
      const R = Mirage557,
        pt = (x, z) => cellIdx(cellOf(x), cellOf(z));
      const start = (mode) => {
        G.state = "menu";
        G.mode = mode;
        G.team = "T";
        G.mapIdx = 14;
        S.bots = true;
        startMatch();
        assert.equal(W.mapName, "Mirage Relay");
        assert.equal(W.carved, 0);
        for (const a of G.actors) assert.equal(a.y, groundAt(a));
        G.freeze = false;
        return G.player;
      };
      const p = start("bomb");
      assert.equal(R.pois.length, 31);
      assert.equal(W.walk.reduce((a, b) => a + b, 0) * 4, 7228);
      const visit = () => {
        const first = pt(...W.spawnT[0]),
          seen = new Set([first]),
          q = [first];
        while (q.length) {
          const i = q.pop();
          for (const j of [i - 1, i + 1, i - W.w, i + W.w])
            if (!seen.has(j) && W.walk[j] && Math.abs(R.level[i] - R.level[j]) < 0.56) {
              seen.add(j);
              q.push(j);
            }
        }
        assert.equal(
          seen.size,
          W.walk.reduce((a, b) => a + b, 0),
        );
        for (const [name, x, z] of R.pois) {
          assert.equal(R.label(x, z), name);
          assert(seen.has(pt(x, z)), name);
          for (const point of [...W.spawnT, ...W.spawnC])
            assert(pt(...point) === pt(x, z) || findPath(...point, x, z)?.length, name);
        }
      };
      visit();
      const spawnCells = new Set(W.reachList.map(([i, j]) => j * W.w + i));
      assert(spawnCells.size > 1000);
      for (const [x, z] of [
        [79, 77],
        [9, 65],
        [49, 79],
        [133, 81],
      ])
        assert(!spawnCells.has(pt(x, z)));
      const position = (a, x, z) =>
        Object.assign(a, { x, z, y: R.at(x, z), vx: 0, vy: 0, vz: 0, wishX: 0, wishZ: 0, onGround: true });
      const walk = (a, dx, dz, t) => {
        a.wishX = dx;
        a.wishZ = dz;
        for (let j = 0; j < t / STEP && a.alive; j++) {
          updateActor(a, STEP);
        }
      };

      assert(
        W.spawnT.length &&
          W.spawnC.length &&
          W.spawnT.every((q) => q[1] >= 140) &&
          W.spawnC.every((q) => q[1] <= 16),
      );
      for (const name of Object.keys(MODE_NAMES))
        assert.equal(mapModeOk(14, name), ["bomb", "tdm", "ffa"].includes(name));
      for (const p of W.items) assert(R.safeCell(p.x, p.z));
      for (const p of R.props) assert(!R.safeCell(p.x, p.z));

      assert.equal(R.material(pt(107, 47)), "metal");
      assert.equal(R.material(pt(95, 41)), "stone");
      const close = (a, b) => assert(Math.abs(a - b) < 0.001, a + " vs " + b);
      close(rayWorld(115, 1.5, 67, 0, 1, 0, 20), 5.3);
      close(rayWorld(109, 5, 31, 0, -1, 0, 20), 2.48);
      close(rayWorld(27, 1.6, 41, 1, 0, 0, 12), 1);
      position(p, 35, 71);
      walk(p, 0, -1, 1.51);
      assert(p.y > 1.4 && p.alive, JSON.stringify([p.x, p.y, p.z]));
      walk(p, 0, -1, 2.2);
      assert(p.z < 56 && p.onGround && p.alive);
      position(p, 91, 29);
      walk(p, 1, 0, 2.85);
      assert(p.y > 2.4 && p.x > 102);
      for (const [x, z, u, v, dx, dz] of [
        [80, 79, 49, 79, 0, -1],
        [11, 66, 133, 81, -1, 0],
      ]) {
        position(p, x, z);
        p.relayUntil557 = 0;
        const yaw = p.yaw;
        for (let j = 0; j < 80; j++) {
          walk(p, dx, dz, STEP);
          if (p.relayUntil557 > 0) break;
        }
        assert.equal(p.x, u);
        assert.equal(p.z, v);
        assert.equal(p.yaw, yaw);
        assert.equal(p.px, p.x);
        assert.equal(p.pz, p.z);
        assert.equal(p.vx, 0);
        assert.equal(p.vz, 0);
        assert(!R.relay(p));
        position(p, x + dx * 2.3, z + dz * 2.3);
        assert(!R.relay(p));
        p.relayUntil557 = 0;
        const friend = G.actors.find((a) => a !== p && a.alive);
        position(friend, u, v);
        assert(R.relay(p));
        assert(p.x !== u || p.z !== v);
        assert(R.safeCell(p.x, p.z));
        position(friend, 61, 55);
      }
      // Two distinct lanes out of each arrival room and the southern connector.
      assert(R.route(45, 79, 45, 67) && R.route(51, 79, 51, 67));
      assert(!R.route(49, 79, 49, 67));
      assert(R.route(133, 78, 121, 78) && R.route(133, 84, 121, 84));
      assert(!R.route(133, 81, 121, 81));
      assert(R.route(69, 83, 89, 83));
      position(p, 80, 76.8);
      p.relayUntil557 = 0;
      G.freeze = true;
      walk(p, 0, 0, STEP);
      G.freeze = false;
      assert.equal(p.x, 80);
      assert(
        !R.relay({ ...p, remote: true }) && !R.relay({ ...p, proxy: true }) && !R.relay({ ...p, alive: false }),
      );
      const other = {};
      bufInterp(
        other,
        [
          [1, 80, 0, 78, 0, 0],
          [2, 49, 0, 79, 0, 0],
        ],
        1.5,
      );
      assert.equal(other.x, 80); // no phantom flight across the bazaar
      for (const letter of ["A", "B"]) {
        const hero = start("bomb"),
          [x, z] = letter === "A" ? [103, 53] : [31, 49];
        position(hero, x, z);
        G.bomb.carrier.carrying = false;
        G.bomb.carrier = hero;
        hero.carrying = true;
        G.keys.KeyE = true;
        for (let j = 0; j < 200; j++) Mode.bomb.update(STEP);
        assert.equal(G.bomb.state, "planted");
        assert.equal(G.bomb.y, R.at(x, z));
        const defender = G.actors.find((a) => a.team === "CT");
        position(defender, x, z);
        defender.remote = true;
        defender.useKey = true;
        for (let j = 0; j < 310; j++) Mode.bomb.update(STEP);
        assert.equal(G.bomb.state, "defused");
        G.keys.KeyE = false;
      }

      S.weather522 = "default";
      S.weather = true;
      S.detail522 = "high";
      for (const mode of ["tdm", "ffa"]) {
        start(mode);
        renderScene(0.02);
        assert.equal(Env522.report().weather, "clear");
        assert.equal(W.terrain550, R);
        assert.equal(Arena533.report().profile, "Amber souk");
      }

      // Measure instance counts, not elapsed time. Fly the same 8 headings through every named location.
      Object.assign(S, { autoPerf: false, lod531: true, cull539: "adaptive", shadows: "medium" });
      const sample = (quality) => {
        S.detail522 = quality;
        loadMap(14);
        const layer = Renderer.layers.static;
        const total = layer.n;
        assert(layer.data.subarray(0, total * 20).every(Number.isFinite));
        const visible = [];
        for (const [, x, z] of R.pois)
          for (let i = 0; i < 8; i++) {
            const cam = [x, 1.62 + R.at(x, z), z, (i * Math.PI) / 4, -0.06, 0];
            Cull539.begin(cam, 16 / 9, 1.18, 300, [-0.52, 0.766, 0.38], 720);
            const report = Cull539.report();
            assert.equal(report.staticSkipped + layer.n, total);
            assert(layer.n > 0);
            visible.push(layer.n);
          }
        const mean = visible.reduce((a, b) => a + b, 0) / visible.length;
        assert(mean < total * 0.25);
        console.log(
          quality,
          visible.length,
          "views",
          total,
          "static instances,",
          Math.round(mean),
          "mean visible,",
          Math.round(1000 * (1 - mean / total)) / 10,
          "% culled",
        );
        return total;
      };
      const high = sample("high"),
        physical = W.hm.slice(),
        paths = W.walk.slice();
      assert(sample("low") < high * 0.84);
      assert.deepEqual(W.hm, physical);
      assert.deepEqual(W.walk, paths);
      loadMap(0);
      assert.equal(W.terrain550, null);
      loadMap(11);
      assert.equal(W.terrain550, Rise524);
      loadMap(12);
      assert.equal(W.terrain550, IceRush550);
      loadMap(14);
      assert.equal(W.terrain550, R);
      console.log(
        "Mirage Relay OK · 31 callouts, two relays, both spawn groups, stairs/drop, roof, sun, plant/defuse A+B, map switching",
      );
    }.toString() +
    ")()",
);
