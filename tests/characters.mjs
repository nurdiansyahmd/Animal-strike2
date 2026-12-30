// Regression checks for the procedural characters, using real draw lists.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { game } from "./harness.mjs";
import assert from "node:assert/strict";
// Import the bundled ES module even on Node 18, where .js defaults to CommonJS.
const core = readFileSync(new URL("../vendor/three.core.js", import.meta.url));
const T = await import("data:text/javascript;base64," + core.toString("base64"));

const meshes = vm.runInNewContext(
  readFileSync(new URL("../src/render/character-meshes.js", import.meta.url), "utf8") +
    "\ncharacterMeshes523(T)",
  { T },
);
const tris = { sphere: 352, cyl: 56 };
for (const [name, g] of Object.entries(meshes)) {
  const pos = g.attributes.position,
    n = g.attributes.normal;
  assert(pos.array.every(Number.isFinite) && n.array.every(Number.isFinite), name);
  assert(
    g.index.array.every((i) => i < pos.count),
    name,
  );
  for (let i = 0; i < n.count; i++) assert(new T.Vector3().fromBufferAttribute(n, i).length() > 0.98, name);
  tris[name] = g.index.count / 3;
}
const { ctx, run } = game();
ctx.tris = tris;
const roster = run("ANIMAL_KEYS.slice()");
const pv = JSON.parse(readFileSync(new URL("../editor/preview-data.json", import.meta.url)));
assert.deepEqual(pv.animals, Array.from(roster));
for (const items of pv.bodies) for (const i of items) assert(pv.bodyParts[i]);
for (const w of Object.values(pv.weapons)) {
  for (const animal of roster) assert(pv.bodies[w.world[animal].body]?.length > 80);
}
for (const [name, ...v] of pv.bodyParts) {
  assert(name in tris && v.length === 20 && v.every(Number.isFinite));
}
run(
  "(" +
    function () {
      assert.deepEqual(ANIMAL_KEYS, [
        "cow",
        "chicken",
        "pig",
        "horse",
        "sheep",
        "monkey",
        "cat",
        "fox",
        "panda",
        "crocodile",
      ]);
      assert(Locker.animalOk("crocodile"));
      assert.deepEqual(ANIMAL_LV, { cat: 5, fox: 12, panda: 20 });
      G.mode = "tdm";
      G.mapIdx = 0;
      S.bots = false;
      startMatch();
      G.freeze = false;
      G.alpha = 1;
      const a = G.player;
      S.detail555 = "original"; // Isolate character geometry from the independent weapon LOD.
      Object.assign(a, {
        x: 10,
        y: 0,
        z: 9,
        px: 10,
        py: 0,
        pz: 9,
        yaw: 0,
        pitch: 0,
        cur: "ak17",
        alive: true,
        prot: 0,
        helmet: true,
      });
      const signatures = new Set(),
        counts = [[], [], [], []];
      let parts = [],
        total = 0;
      const capture = {
        box() {},
        pushM(m, r, g, b) {
          assert([...m, r, g, b].every(Number.isFinite));
        },
        shape(name, m, r, g, b, mode) {
          if (!tris[name]) throw Error("Missing geometry " + name);
          const list = [...m, r, g, b, mode];
          if (!list.every(Number.isFinite)) throw Error(a.animal + " invalid " + name + " " + list.join(" "));
          total += tris[name];
          parts.push([name, ...list]);
        },
      };
      function sample(model, distance) {
        S.charModel = model;
        G.camPos = [a.x, a.y + 1, a.z - distance];
        parts = [];
        total = 0;
        drawActorBody(capture, a);
        return total;
      }
      const shots = () => [
        rayVsActor(10, 1.66, 5, 0, 0, 1, a, 50),
        rayVsActor(10, 0.95, 5, 0, 0, 1, a, 50),
        rayVsActor(8, 1.66, 8.59, 1, 0, 0, a, 50),
        rayVsActor(8, 0.67, 9.81, 1, 0, 0, a, 50),
      ];
      const ref = JSON.stringify(shots()),
        speed = actorSpeed(a);
      a.animal = "cat";
      Motion519.tick(a, STEP);
      for (const model of ["smooth", "classic"]) {
        installSizes651({});
        sample(model, 2);
        const unit = Math.hypot(_B[4], _B[5], _B[6]);
        Net.onMsg({ t: "scale651", scales: { cat: [1.75, 1.75, 1.75], fox: [0, 0, 0] } });
        assert.equal(published64.fox, undefined);
        sample(model, 2);
        assert(Math.abs(Math.hypot(_B[4], _B[5], _B[6]) / unit - 1.75) < 0.0001);
        assert.equal(JSON.stringify(shots()), ref);
        assert.equal(actorSpeed(a), speed);
      }
      installSizes651({});
      for (const k of ANIMAL_KEYS) {
        a.animal = k;
        setEq(a, DEF_EQ);
        Motion519.tick(a, STEP);
        assert.equal(actorSpeed(a), speed);
        assert.equal(JSON.stringify(shots()), ref);
        const state = [a.x, a.y, a.z, a.hp, a.pitch, a.yaw, a.cur];
        let prev = Infinity;
        for (const [i, dist] of [2, 12, 23, 48].entries()) {
          const n = sample("smooth", dist);
          counts[i].push(n);
          assert(n > 0 && n < prev, k + " LOD " + i);
          prev = n;
          if (!i) {
            assert(parts.length > 110, k);
            signatures.add(JSON.stringify(parts));
          }
        }
        assert(sample("high", 12) > counts[1].at(-1));
        assert.equal(sample("classic", 2), 0);
        assert.deepEqual(state, [a.x, a.y, a.z, a.hp, a.pitch, a.yaw, a.cur]);
        for (const helmet in EQUIP.helmet)
          for (const acc in ACCS) {
            setEq(a, { ...DEF_EQ, helmet, acc });
            a.helmet = true;
            sample("high", 2);
          }
        a.helmet = false;
        setEq(a, DEF_EQ);
        sample("high", 2);
        a.helmet = true;
        for (const flag of ["boss", "zombie", "ghost", "carrying", "clone", "slowT", "hurtT"]) {
          const old = a[flag];
          a[flag] = 1;
          sample("smooth", 3);
          a[flag] = old;
        }
        for (const key of ["ak17", "knife", "glock18"]) {
          if (!WEAPONS[key]) continue;
          a.cur = key;
          sample("smooth", 3);
          parts = [];
          Cast523.hands(capture, a, WEAPONS[key]);
          assert(
            parts.length >= 13 && parts.every(([k]) => ["dot", "orb", "snug", "pad", "limb"].includes(k)),
          );
        }
        a.cur = "ak17";
      }
      assert.equal(signatures.size, 10);
      console.log(
        "All animals, five helmets, 12 accessories, first-person gloves, gameplay hitboxes and speed OK.",
      );
      console.log(
        "Body triangles by distance",
        counts.map((list) => [Math.min(...list), Math.max(...list)]),
      );
      Net.connected = false;
      OnlineUI.openLocal({ mode: "tdm", map: 0 });
      OnlineUI.setAnimal("crocodile");
      assert.equal(Net.room.players[0].animal, "crocodile");
      assert.equal(G.animal, "crocodile");
      OnlineUI.setAnimal("panda");
      assert.equal(G.animal, "crocodile");
      console.log("Offline selection and unlock restrictions OK.");
    }.toString() +
    ")()",
);
