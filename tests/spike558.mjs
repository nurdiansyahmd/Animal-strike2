import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { game } from "./harness.mjs";
const bytes = readFileSync(new URL("../Assets/models/objectives/Spike_Plant.glb", import.meta.url));
assert.equal(bytes.toString("ascii", 0, 4), "glTF");
assert.equal(bytes.readUInt32LE(8), bytes.length);
const model = JSON.parse(bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)));
for (const [name, duration] of [
  ["Plant", 2.4],
  ["Active", 3.2],
]) {
  const clip = model.animations.find((a) => a.name === name);
  assert(clip && clip.channels.length >= 100);
  assert(Math.abs(Math.max(...clip.samplers.map((s) => model.accessors[s.input].max[0])) - duration) < 0.001);
}
const { run } = game();
run(
  "(" +
    function () {
      G.mode = "bomb";
      G.mapIdx = 14;
      G.team = "T";
      G.state = "menu";
      S.bots = true;
      startMatch();
      G.freeze = false;
      G.paused = false;
      const p = G.player,
        b = G.bomb,
        q = G.actors.find((a) => a.ai && a.team === "T"),
        ct = G.actors.find((a) => a.team === "CT");
      assert.equal(b.carrier, p);
      assert.equal(G.actors.filter((a) => a.carrying).length, 1);
      const move = (a, x, z) =>
        Object.assign(a, { x, z, y: Mirage557.at(x, z), onGround: true, vy: 0, yaw: 0 });
      for (const a of G.actors) move(a, 69, 13);
      move(p, 103, 53);
      let listener;
      const add = window.addEventListener;
      window.addEventListener = (k, fn) => {
        if (k === "keydown") listener = fn;
      };
      setupInput();
      window.addEventListener = add;
      const press = (o = {}) => listener({ code: "KeyG", preventDefault() {}, ...o });
      const tick = (n) => {
        for (let i = 0; i < n; i++) Mode.bomb.update(STEP);
      };
      press({ repeat: true });
      Chat.open = true;
      press();
      Chat.open = false;
      G.paused = true;
      press();
      G.paused = false;
      assert.equal(b.carrier, p);
      G.keys.KeyE = true;
      tick(30);
      assert(p.planting > 0);
      press();
      G.keys.KeyE = false;
      assert.equal(p.planting, 0);
      assert(!p.carrying);
      assert.equal(b.state, "dropped");
      assert(Math.abs(b.z - 51.48) < 0.01);
      move(ct, b.x, b.z);
      move(q, b.x, b.z);
      q.clone = true;
      tick(1);
      assert.equal(b.state, "dropped");
      q.clone = false;
      tick(1);
      assert.equal(b.carrier, q);
      assert(q.carrying);
      press();
      assert(q.carrying);
      q.alive = false;
      Mode.bomb.onKill(q);
      assert.equal(b.state, "dropped");
      move(p, b.x, b.z);
      tick(1);
      assert.equal(b.carrier, p);
      // Even when walls force a drop at the carrier's feet, it stays there.
      press();
      b.x = p.x;
      b.z = p.z;
      tick(10);
      assert.equal(b.state, "dropped");
      move(p, 103, 54);
      tick(1);
      move(p, b.x, b.z);
      tick(1);
      assert.equal(b.carrier, p);
      // Select only living attackers. Exercise both ends of the human draw.
      q.alive = true;
      q.remote = true;
      q.netId = 201;
      q.ai = null;
      const random = Math.random;
      Math.random = () => 0;
      const first = Spike558.choose();
      Math.random = () => 0.99999;
      const last = Spike558.choose();
      Math.random = random;
      assert(first !== last);
      assert([p, q].includes(first) && [p, q].includes(last));
      q.alive = false;
      assert.equal(Spike558.choose(), p);
      q.alive = true;
      p.team = "CT";
      q.team = "CT";
      const fallback = Spike558.choose();
      assert(fallback.ai && fallback.team === "T");
      p.team = "T";
      q.team = "T";
      press();
      move(q, b.x, b.z);
      tick(1);
      assert.equal(b.carrier, q);
      const drop = { k: "drop558", rn: G.roundNum, sq: q.spawnSeq, rev: b.rev };
      Net.hostRecv(202, drop);
      Net.hostRecv(201, { ...drop, sq: -1 });
      Net.hostRecv(201, { ...drop, rn: -1 });
      assert.equal(b.carrier, q);
      Net.hostRecv(201, drop);
      assert.equal(b.state, "dropped");
      move(p, 103, 55);
      tick(1);
      move(q, b.x, b.z);
      tick(1);
      assert.equal(b.carrier, q);
      Net.hostRecv(201, drop);
      assert.equal(b.carrier, q);
      move(q, 103, 53);
      q.useKey = true;
      tick(190);
      assert.equal(b.state, "carried");
      tick(4);
      assert.equal(b.state, "planted");
      assert(b.timer > 39 && b.timer <= 40);
      assert.equal(Spike558.relinquish(q, true), false);
      move(ct, b.x, b.z);
      ct.remote = true;
      ct.useKey = true;
      tick(310);
      assert.equal(b.state, "defused");
      Mode.bomb.newRound();
      assert.equal(G.actors.filter((a) => a.carrying).length, 1);
      assert([p, q].includes(G.bomb.carrier));
      assert.equal(G.bomb.rev, 0);
      console.log(
        "Spike GLB, random assignment, keyboard, plant cancellation, recovery, death, stale drops, bot fallback, plant and defuse OK",
      );
    }.toString() +
    ")()",
);
