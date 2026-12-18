// Integration checks for the combined v5.25–v5.29 update. Use the real input,
// movement, hit validation, map and draw-list implementations in an offline VM.
import { game } from "./harness.mjs";
const { run, advance } = game();
run(
  "(" +
    function () {
      G.state = "menu";
      G.mode = "tdm";
      G.mapIdx = 11;
      S.bots = true;
      startMatch();
      G.freeze = false;
      G.alpha = 1;
      const p = G.player,
        t = G.actors[1];
      const near = (v, w, tol = 0.0001) => assert(Math.abs(v - w) < tol, v + " vs " + w);
      const input = (k, v) => {
        const control = $("s_" + k);
        if (typeof v === "boolean") control.checked = v;
        else control.value = String(v);
        control.listeners.input();
      };
      assert.equal(S.moveFeel, "precision");
      const body = { vx: 0, vz: 0 };
      for (let i = 0; i < 6; ++i) Feel525.control(body, Math.SQRT1_2, Math.SQRT1_2, 6, 1, STEP);
      near(Math.hypot(body.vx, body.vz), 6);
      for (let i = 0; i < 3; ++i) Feel525.control(body, 0, 0, 6, 1, STEP);
      assert.equal(Math.hypot(body.vx, body.vz), 0);
      body.vx = 6;
      for (let i = 0; i < 3; ++i) Feel525.control(body, -1, 0, 6, 1, STEP);
      assert(body.vx < 0 && body.vx > -6);
      Object.assign(p, {
        px: 61,
        x: 61,
        y: 3.5,
        py: 3,
        pz: 70,
        z: 70,
        vx: 0,
        vz: 0,
        alive: true,
        onGround: true,
        ground525: true,
        life525: p.spawnSeq,
      });
      Feel525.step(p, STEP);
      near(p.y + Feel525.eye(p), 3);
      p.py = p.y;
      for (let i = 0; i < 20; i++) Feel525.step(p, STEP);
      near(Feel525.eye(p), 0, 0.001);
      p.y = 3;
      p.py = 3;
      p.cur = "ak17";
      p.prevGun525 = p.cur;
      p.prevAds525 = 0;
      p.adsK = 0.8;
      G.alpha = 0.5;
      assert(Feel525.ads(p) > 0 && Feel525.ads(p) < 0.8);
      assert.equal(p.adsK, 0.8);
      G.alpha = 1;
      p.reloadDur = 2;
      p.reloadT = 1.24;
      const pose = Feel525.weapon(p, WEAPONS.ak17, 0.5, 0);
      assert(pose.transfer > 0.95);
      assert([...pose.q].every(Number.isFinite));
      near(p.reloadT, 1.24);
      input("gun526", false);
      near(Feel525.ads(p), 0.8);
      input("gun526", true);
      Feel525.reset(p);
      p.reloadT = p.adsK = 0;
      input("camBob", false);
      input("autoTarget", 90);
      input("fpsCap", 60);
      input("gfx", "competitive");
      assert.equal(S.shadows, "off");
      assert.equal(Perf517.target(), 120);
      input("gfx", "balanced");
      assert.equal(S.autoTarget, 60);
      assert.equal(S.camBob, false);
      input("gfx", "high");
      assert.equal(S.autoTarget, 90);
      assert.equal(S.fpsCap, 60);
      assert.equal(S.camBob, false);
      const cam = [59, 4.62, 74, faceYawToward(59, 74, 64, 43), 0.062, 0];
      const layer = Renderer.layers.dynamic;
      View527.begin(cam, 16 / 9, 1);
      assert(View527.visible(64, 6, 43, 1));
      assert(!View527.visible(59, 5, 90, 1));
      layer.reset();
      Rise524.draw(layer, cam);
      assert(layer.n > 100);
      const stats = View527.report();
      assert(stats.skipped > 0);
      const heights = W.hm.slice(),
        art = layer.n;
      input("style529", false);
      renderScene(0.016);
      View527.begin(cam, 16 / 9, 1);
      layer.reset();
      Rise524.draw(layer, cam);
      assert(layer.n < art);
      assert.deepEqual(W.hm, heights);
      input("style529", true);
      renderScene(0.016);
      assert.deepEqual(W.hm, heights);
      Sync528.reset();
      G.fps = 65;
      Net.ping = 20;
      Object.assign(Link518, { hz: 20, slowAt: -5000, pingJitter: 0 });
      input("net528", "auto");
      near(Link518.interval(0), 1 / 30);
      input("net528", "fast");
      Link518.slowAt = -5000;
      near(Link518.interval(0), 1 / 60);
      input("net528", "eco");
      near(Link518.interval(0), 1 / 20);
      near(Link518.interval(160000), 1 / 10);
      near(Link518.interval(0), 1 / 10); // Recover gradually.
      Object.assign(t, { x: 61, y: 3, z: 57, crouch: false, alive: true });
      Sync528.record(t, 1);
      t.x = 62;
      Sync528.record(t, 1.1);
      G.time = 1.1;
      near(Sync528.past(t, 1.05).x, 61.5);
      const d = { ray528: [t.spawnSeq, 1, 61, 4.2, 70, 61, 4.2, 57.36, 61, 3, 57, 0, 0, -1], h: 0, dmg: 999 };
      const verify = () => Sync528.validate(p, t, d, WEAPONS.ak17);
      assert(verify());
      assert(d.dmg > 0 && d.dmg <= 36);
      assert.equal(Sync528.report().rewinds, 1);
      d.h = 1;
      assert(!verify());
      d.h = 0;
      d.ray528[1] = 0.5;
      assert(!verify());
      d.ray528[1] = 1;
      d.ray528[0]++;
      assert(!verify());
      d.ray528[0]--;
      d.ray528[2] = NaN;
      assert(!verify());
      // Piercing laser uses a different firing path. Validate both head & body rays.
      const relay = Net.relay,
        actors = G.actors;
      G.actors = [p, t];
      p.cur = "laserrifle";
      p.team = "T";
      t.team = "CT";
      t.view528 = 1.1;
      Net.online = true;
      Net.isHost = false;
      for (const h of [1.2, 1.66]) {
        let packet = null;
        Net.relay = (to, msg) => {
          if (msg.k === "hit") packet = msg;
        };
        laserShot(
          p,
          faceYawToward(p.x, p.z, t.x, t.z),
          Math.atan2(t.y + h - eyeY(p), Math.hypot(t.x - p.x, t.z - p.z)),
          0,
          WEAPONS[p.cur],
        );
        assert(packet && packet.ray528);
        assert(Sync528.validate(p, t, packet, WEAPONS[p.cur]));
        assert.equal(packet.dmg, h > 1.4 ? 192 : 120);
      }
      Net.online = false;
      Net.relay = relay;
      G.actors = actors;
      p.cur = "ak17";
      const wall = { n528: 1, x: 54.1, y: 3, z: 61, g: 1 };
      assert(Sync528.accept(p, wall));
      near(wall.x, 54.36);
      assert(Sync528.fixFor(p));
      assert(!Sync528.accept(p, wall));
      assert(Sync528.accept(p, { ...wall, n528: 2, ack528: 1 }));
      assert.equal(Sync528.fixFor(p), 0);
      const n = Sync528.remember(p);
      p.z -= 0.1;
      const correction = [n, p.spawnSeq, 61.2, 3, 70];
      Sync528.reconcile(p, correction);
      near(p.x, 61.2);
      near(p.z, 69.9);
      Sync528.reconcile(p, correction);
      near(p.x, 61.2);
      Sync528.reconcile(p, [Sync528.remember(p), p.spawnSeq - 1, 64, 3, 70]);
      near(p.x, 61.2);
      assert.equal(Sync528.report().corrected, 1);
      // A wall resolved locally while a packet is in flight must not push the
      // player into the room again or undo any movement parallel to the wall.
      Object.assign(p, { x: 54.1, y: 3, z: 61 });
      const sent = Sync528.remember(p);
      collideActor(p);
      p.z += 0.12;
      Sync528.reconcile(p, [sent, p.spawnSeq, 54.36, 3, 61]);
      near(p.x, 54.36);
      near(p.z, 61.12);
      assert.equal(Sync528.ack(), sent);
      assert.equal(Sync528.report().corrected, 1);
      p.x = 54.1;
      const partial = Sync528.remember(p);
      p.x = 54.18;
      Sync528.reconcile(p, [partial, p.spawnSeq, 54.36, 3, 61.12]);
      near(p.x, 54.36);
      assert.equal(Sync528.report().corrected, 2);
      Object.assign(p, { x: 61.2, y: 3, z: 69.9 });
      G.time = 0;
      G.actors = [p];
      S.bots = false;
      G.paused = false;
      S.fpsCap = 30;
      draws = 0;
      S.autoPerf = false;
      simAcc = 0;
      presented527 = null;
      lastFrameAt = 0;
      lastT = performance.now();
    }.toString() +
    ")()",
);
for (let i = 0; i < 120; i++) {
  advance(1000 / 120);
  run("frame(clock)");
}
run("assert(Math.abs(G.time-1)<.018, String(G.time));assert(draws>=29&&draws<=31,String(draws));");
console.log(
  "5.25–5.29 OK · Precision, ADS, reload, graphics, Rise visibility, adaptive relay, hit history, corrections and capped presentation",
);
