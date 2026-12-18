import { game } from "./harness.mjs";
const { run } = game();
run(
  "(" +
    function () {
      const R = Rise524,
        pt = (x, z) => cellIdx(cellOf(x), cellOf(z));
      const start = (mode) => {
        G.state = "menu";
        G.mode = mode;
        G.team = "T";
        G.mapIdx = 11;
        S.bots = true;
        startMatch();
        assert.equal(W.mapName, "Rise");
        assert.equal(W.carved, 0);
        for (const a of G.actors) assert.equal(a.y, groundAt(a));
        G.freeze = false;
        return G.player;
      };
      const p = start("bomb");
      assert.equal(R.pois.length, 22);
      assert.equal(W.walk.reduce((a, b) => a + b, 0) * CS * CS, 6104);
      const visit = () => {
        const first = pt(...W.spawnT[0]),
          seen = new Set([first]),
          q = [first];
        while (q.length) {
          const i = q.pop();
          for (const j of [i - 1, i + 1, i - W.w, i + W.w])
            if (!seen.has(j) && R.grade(i, j)) {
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
          for (const team of [W.spawnT, W.spawnC]) assert(findPath(...team[0], x, z)?.length, name);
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
          R.tick(STEP);
        }
      };
      position(p, 97, 22);
      walk(p, 0, 1, 2.05);
      assert(p.z > 30 && p.y === 9);
      position(p, 109, 34);
      walk(p, 0, 1, 1.14);
      assert(p.z > 37 && p.y === 6 && p.alive);
      for (const o of R.movers.slice(0, 2)) {
        const a = G.actors[1];
        position(a, o.x, o.z);
        position(p, ...o.button);
        R.use(p);
        assert(!o.closed);
        position(a, 69, 13);
        G.freeze = true;
        R.use(p);
        assert(!o.closed);
        G.freeze = false;
        G.keys.KeyE = true;
        R.tick(STEP);
        G.keys.KeyE = false;
        R.tick(0.7);
        assert(o.closed);
        assert(!W.walk[o.cells[0]]);
        assert.equal(rayWorld(o.x + 4, R.at(o.x, o.z) + 1.5, o.z, -1, 0, 0, 6), 3);
        assert(o.cells.includes(RH.cell));
      }
      visit();
      for (const o of R.movers) {
        const i = o.cells[0];
        assert(R.hit(i, o.max));
        assert(!o.closed && o.hp === 0 && W.walk[i] && W.hm[i] === R.level[i]);
      }
      const broken = R.packet();
      R.reset();
      assert(R.movers.every((o) => o.hp === o.max));
      R.sync(broken);
      assert(R.movers.every((o) => o.hp === 0));
      Mode.bomb.newRound();
      assert(R.movers.every((o) => o.hp === o.max));
      G.freeze = false;
      const pane = R.movers[2];
      assert(Math.abs(rayWorld(90.5, 10.6, 33.55, 0, -1, 0, 4) - 1.6) < 0.001, "solid floor beyond glass");
      const panel = R.movers[3];
      position(p, 49, 69);
      const hp = panel.hp;
      const shot = bulletTrace(
        p,
        WEAPONS[p.cur],
        p.cur,
        { hits: new Set(), dist: 0, mul: 1, pen: 0 },
        49,
        eyeY(p),
        69,
        -1,
        0,
        0,
        6,
        false,
      );
      assert(shot.stop && panel.hp < hp, "weapon damages cover");
      position(p, 91, 35.6);
      const depth = rayWorld(p.x, eyeY(p), p.z, 0, 0, -1, 10);
      assert(Math.abs(depth - 2.536) < 0.01);
      R.remoteShot(p, WEAPONS[p.cur], [91, eyeY(p), p.z - depth]);
      assert(!pane.closed);
      for (const mode of ["bomb", "tdm", "ffa"]) {
        const a = mode === "bomb" ? p : start(mode);
        G.actors = [a];
        a.prot = 3;
        if (mode === "bomb") {
          a.carrying = true;
          G.bomb.carrier = a;
        }
        position(a, 117, 43);
        a.riseSafe = null;
        const deaths = a.deaths;
        walk(a, 1, 0, 2.3);
        assert(!a.alive && a.deaths === deaths + 1 && a.hp === 0, "cliff death " + mode);
        R.tick(STEP);
        assert.equal(a.deaths, deaths + 1);
        if (mode === "bomb") {
          const b = G.bomb;
          assert.equal(b.state, "dropped");
          assert(R.safeCell(b.x, b.z) && b.y === R.at(b.x, b.z) && b.x === 117);
        }
      }
      for (const letter of ["A", "B"]) {
        const hero = start("bomb"),
          [x, z] = letter === "A" ? [109, 45] : [25, 37];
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
      S.weather522 = "storm";
      S.weather = true;
      S.detail522 = "high";
      start("tdm");
      renderScene(0.02);
      assert(Env522.report().puddles > 0 && Env522.report().precipitation > 0);
      let found = false;
      for (let i = 0; i < W.walk.length; i++) {
        const x = (i % W.w) * CS + 1,
          z = Math.floor(i / W.w) * CS + 1,
          y = R.at(x, z);
        if (!W.walk[i] || y < 2 || !Env522.surface(x, z, y)) continue;
        assert(!Env522.surface(x, z, 0));
        assert(Env522.waterY(x, z) > y);
        found = true;
        break;
      }
      assert(found);
      console.log("Rise: 22 callouts, plant/defuse, gates, shots, elevations, falls, bomb recovery and rain OK");
    }.toString() +
    ")()",
);
