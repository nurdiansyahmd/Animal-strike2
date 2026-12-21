import { game } from "./harness.mjs";
const { run } = game();
run(
  "(" +
    function () {
      const R = IceRush550,
        pt = (x, z) => cellIdx(cellOf(x), cellOf(z));
      const start = (mode) => {
        G.state = "menu";
        G.mode = mode;
        G.team = "T";
        G.mapIdx = 12;
        S.bots = true;
        startMatch();
        assert.equal(W.mapName, "IceRush");
        assert.equal(W.carved, 0);
        for (const a of G.actors) assert.equal(a.y, groundAt(a));
        G.freeze = false;
        return G.player;
      };
      const p = start("bomb");
      assert.equal(R.pois.length, 24);
      assert.equal(W.walk.reduce((a, b) => a + b, 0) * CS * CS, 7524);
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
          W.spawnT.every((q) => q[1] < 20) &&
          W.spawnC.every((q) => q[1] > 125),
      );
      for (const name of Object.keys(MODE_NAMES))
        assert.equal(mapModeOk(12, name), ["bomb", "tdm", "ffa"].includes(name));
      for (const p of W.items) assert(R.safeCell(p.x, p.z));
      for (const p of R.props) assert(!R.safeCell(p.x, p.z));
      assert.equal(R.material(pt(17, 85)), "metal");
      assert.equal(R.material(pt(125, 101)), "snow");
      assert.equal(rayWorld(14, 1.6, 86, 0, 0, -1, 10), 4);
      const close = (a, b) => assert(Math.abs(a - b) < 0.001, a + " vs " + b);
      close(rayWorld(17, 1.5, 85, 0, 1, 0, 18), 9.3);
      close(rayWorld(125, 1.6, 101, 0, -1, 0, 4), 1.6);
      close(rayWorld(125, 5, 113, 0, -1, 0, 4), 2.2);
      const pixels = new Uint8Array(256 * 256 * 4);
      R.bake(pixels, 256);
      const alpha = (x, z) => pixels[4 * (Math.floor(z * 1.6) * 256 + Math.floor(x * 1.6)) + 3];
      assert(alpha(16.2, 81) > alpha(18.8, 84.9));
      // Physical stairs work in both directions. A direct return from B Drop is too steep.
      assert(R.route(105, 115, 127, 115));
      assert(!R.route(127, 105, 127, 113));
      position(p, 105, 115);
      walk(p, 1, 0, 2.65);
      assert(p.x > 118 && p.y > 2.7 && p.alive, JSON.stringify([p.x, p.y, p.z]));
      position(p, 127, 110);
      walk(p, 0, -1, 1.25);
      assert(p.z < 107 && p.alive && p.onGround);
      close(p.y, 0);
      for (const letter of ["A", "B"]) {
        const hero = start("bomb"),
          [x, z] = letter === "A" ? [17, 85] : [125, 101];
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
        assert.equal(Env522.report().weather, "snow");
        assert.equal(W.terrain550, R);
        assert.equal(Arena533.report().profile, "Polar light");
      }
      loadMap(0);
      assert.equal(W.terrain550, null);
      loadMap(11);
      assert.equal(W.terrain550, Rise524);
      loadMap(12);
      assert.equal(W.terrain550, R);
      console.log(
        "IceRush OK · 24 callouts, both spawn groups, stairs/drop, roof, snow, plant/defuse A+B, map switching",
      );
    }.toString() +
    ")()",
);
