import * as T from "three";
import { v, group, batch, shadow } from "./art.mjs";
export async function physics(scene) {
  const R = (await import("./lib/rapier.mjs")).default;
  await R.init();
  const w = new R.World({ x: 0, y: -9.81, z: 0 });
  w.timestep = 1 / 60;
  const items = [],
    bodies = [],
    rag = [],
    walls = [],
    targets = [];
  function body(obj, pos, dims, type, opts = {}) {
    const desc = type === "static" ? R.RigidBodyDesc.fixed() : R.RigidBodyDesc.dynamic();
    const b = w.createRigidBody(
      desc.setTranslation(pos.x, pos.y, pos.z).setLinearDamping(0.15).setAngularDamping(0.18),
    );
    w.createCollider(
      R.ColliderDesc.cuboid(...dims.map((x) => x / 2))
        .setFriction(0.64)
        .setRestitution(0.19)
        .setDensity(opts.density || 6),
      b,
    );
    if (obj) {
      obj.position.copy(pos);
      scene.add(obj);
      const sh = shadow(dims[0] * 1.5);
      scene.add(sh);
      const e = { obj, b, sh, type, age: 0, ...opts };
      items.push(e);
      obj.userData.prop = e;
    }
    return b;
  }
  function remove(it) {
    w.removeRigidBody(it.b);
    scene.remove(it.obj, it.sh);
    it.sh.geometry.dispose();
    it.sh.material.map.dispose();
    it.sh.material.dispose();
    items.splice(items.indexOf(it), 1);
  }
  body(null, v(5, -0.25, -46), [45, 0.5, 125], "static");
  for (const [x, z, xs, zs] of [
    [-14, -47, 0.4, 120],
    [27, -47, 0.4, 120],
    [6, 12, 44, 0.4],
    [6, -106, 44, 0.4],
    [15.25, -5.9, 22.5, 0.35],
    [19, 9, 13, 0.5],
    [-9, 1, 3.6, 5],
    [9, 1, 3.6, 5],
  ]) {
    body(null, v(x, 1.5, z), [xs, 3, zs], "static");
    walls.push([x, z, xs, zs]);
  }
  const crate = batch(),
    a = crate.block;
  a(0, 0, 0, 0.76, 0.76, 0.76, "#ba7b41");
  for (let s of [-1, 1]) {
    a(0.29 * s, 0, 0, 0.07, 0.79, 0.79, "#413d3a");
    a(0, 0.3 * s, 0, 0.79, 0.08, 0.79, "#62462d");
    a(0, 0, 0.39 * s, 0.72, 0.09, 0.025, "#e8b777", "b", 0, 0, 0.79);
  }
  const box = crate.mesh(),
    fragment = new T.Mesh(
      new T.BoxGeometry(0.365, 0.36, 0.36),
      new T.MeshStandardMaterial({ color: 0xcd8b4b }),
    ),
    barrel = new T.Mesh(
      new T.CylinderGeometry(0.35, 0.35, 1, 18),
      new T.MeshStandardMaterial({ color: 0x247583, metalness: 0.25 }),
    );
  function reset() {
    for (let it of [...items]) remove(it);
    for (const [x, z, n] of [
      [16, 6, 3],
      [19, 6, 2],
      [22, 6, 1],
      [-4, -7, 2],
      [4, -10, 3],
    ]) {
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n - i; j++)
          body(
            box.clone(),
            v(x + (j - (n - i - 1) / 2) * 0.81, 0.41 + i * 0.81, z),
            [0.79, 0.79, 0.79],
            "crate",
          );
      body(barrel.clone(), v(x + 1.45, 0.52, z + 0.67), [0.7, 1, 0.7], "barrel");
    }
  }
  reset();
  function hit(obj, dir, point, power = 1) {
    while (obj && !obj.userData.prop) obj = obj.parent;
    const it = obj?.userData.prop;
    if (!it) return false;
    const pos = v().copy(it.b.translation());
    if (it.type === "crate" && (!it.hits || it.hits < 1)) {
      it.hits = 1;
    } else if (it.type === "crate") {
      remove(it);
      for (let s of [-1, 1])
        for (let j of [-1, 1])
          for (let k of [-1, 1]) {
            const b = body(
              fragment.clone(),
              pos.clone().add(v(s, j, k).multiplyScalar(0.2)),
              [0.36, 0.36, 0.36],
              "debris",
              { ttl: 7 },
            );
            b.setLinvel(v(s, 2 + j, k).addScaledVector(dir, 2 * power), true);
            b.setAngvel(v(4 * s, 3 * j, 4 * k), true);
          }
      return true;
    }
    it.b.applyImpulseAtPoint(dir.clone().multiplyScalar(6 * power), point, true);
    return true;
  }
  function drop(obj, pos, dir) {
    const b = body(obj.clone(), pos, [0.14, 0.21, 0.68], "weapon", { ttl: 24, density: 42 });
    b.setLinvel(
      dir
        .clone()
        .multiplyScalar(3)
        .add(v(0, 1, 0)),
      true,
    );
    b.setAngvel(v(3, 5, 1), true);
  }
  let puppet = null;
  function restore() {
    for (const b of bodies) w.removeRigidBody(b);
    bodies.length = rag.length = 0;
    puppet = null;
  }
  function fall(actor, dir) {
    restore();
    actor.root.updateMatrixWorld(true);
    const bones = actor.bones;
    if (!bones.Pelvis) return false;
    const nodes = {};
    for (const name of [
      "Pelvis",
      "Chest",
      "Head",
      "ArmL",
      "ForearmL",
      "HandL",
      "ArmR",
      "ForearmR",
      "HandR",
      "ThighL",
      "ShinL",
      "FootL",
      "ThighR",
      "ShinR",
      "FootR",
    ]) {
      const bone = bones[name];
      if (!bone) continue;
      const pos = bone.getWorldPosition(v()),
        r = name === "Pelvis" || name === "Head" || name === "Chest" ? 0.135 : 0.063;
      const b = body(null, pos, [r * 2, r * 2, r * 2], "joint", { density: 170 });
      bodies.push(b);
      nodes[name] = { b, pos, bone };
      b.setLinvel(dir.clone().multiplyScalar(name === "Head" ? 3 : 1.5), true);
    }
    for (let [first, last] of [
      ["Pelvis", "Chest"],
      ["Chest", "Head"],
      ...["L", "R"].flatMap((k) =>
        [
          ["Chest", "Arm"],
          ["Arm", "Forearm"],
          ["Forearm", "Hand"],
          ["Pelvis", "Thigh"],
          ["Thigh", "Shin"],
          ["Shin", "Foot"],
        ].map(([a, b]) => [a === "Chest" || a === "Pelvis" ? a : a + k, b + k]),
      ),
    ]) {
      const n = nodes[first],
        m = nodes[last];
      if (!n || !m) continue;
      const delta = m.pos.clone().sub(n.pos);
      const joint = w.createImpulseJoint(R.JointData.spherical(delta, v()), n.b, m.b, true);
      joint.setContactsEnabled(false);
      if (!["ArmL", "ArmR", "ThighL", "ThighR"].includes(last))
        rag.push({ n, m, delta: delta.normalize(), q: n.bone.getWorldQuaternion(new T.Quaternion()) });
    }
    actor.socket.visible = false;
    puppet = { actor, nodes };
    return true;
  }
  function ragPose() {
    if (!puppet) return;
    const { bone, b } = puppet.nodes.Pelvis;
    bone.position.copy(bone.parent.worldToLocal(v().copy(b.translation())));
    for (const { n, m, delta, q } of rag) {
      const dir = v().copy(m.b.translation()).sub(n.b.translation()).normalize();
      n.bone.quaternion
        .copy(n.bone.parent.getWorldQuaternion(new T.Quaternion()).invert())
        .multiply(new T.Quaternion().setFromUnitVectors(delta, dir))
        .multiply(q);
    }
  }
  let acc = 0;
  function tick(dt) {
    acc += Math.min(0.08, dt);
    while (acc >= 1 / 60) {
      w.step();
      acc -= 1 / 60;
    }
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      it.age += dt;
      if (it.age > it.ttl || it.obj.position.y < -8) {
        remove(it);
        continue;
      }
      it.obj.position.copy(it.b.translation());
      it.obj.quaternion.copy(it.b.rotation());
      it.sh.position.set(it.obj.position.x, 0.018, it.obj.position.z);
    }
    ragPose();
  }
  return {
    tick,
    items,
    hit,
    drop,
    reset,
    fall,
    restore,
    walls,
    castLens(o, dir, max) {
      const ray = new R.Ray(v(...o), v(...dir));
      const hit = w.castRay(ray, max, true);
      return hit?.timeOfImpact ?? max;
    },
    get puppet() {
      return puppet?.actor;
    },
  };
}
