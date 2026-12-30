import * as T from "three";
import { v, group, parts } from "./art.mjs";

// The nine earlier models are built from rigid components. Preserve their original
// silhouettes and attach the parts to pivots instead of stretching entire bodies.
export function legacyBody(rows) {
  const model = group();
  model.userData.rigidPreview = true;
  const limbs = rows.flatMap(([kind], i) => (kind === "limb" ? [i] : []));
  if (limbs.length !== 9) {
    model.userData.rigidPreview = false;
    model.add(parts(rows));
    return model;
  }
  const [left, , right, , chest, armL, , armR, foreR] = limbs;
  const head = rows.findIndex((r, i) => i > foreR && r[0] === "shell" && r[14] > 1.6);
  const nodes = new Map();
  function joint(name, parent, point, pieces = []) {
    const b = new T.Bone();
    b.name = name;
    b.position.copy(point);
    if (parent) {
      let node = nodes.get(parent);
      b.position.sub(node.point);
      node.b.add(b);
    } else model.add(b);
    if (pieces.length) {
      const m = parts(pieces);
      m.position.copy(point).negate();
      b.add(m);
    }
    nodes.set(name, { b, point });
  }
  joint("Pelvis", null, v(0, 0.825, 0), rows.slice(0, left));
  joint("Chest", "Pelvis", v(0, 0.93, 0), rows.slice(chest - 1, armL - 1));
  joint("Head", "Chest", v(0, 1.5, 0), rows.slice(head));
  for (let s of [-1, 1]) {
    const k = s < 0 ? "L" : "R",
      leg = rows.slice(s < 0 ? left : right, s < 0 ? right : chest - 1);
    const arm = rows.slice(s < 0 ? armL - 1 : armR - 1, s < 0 ? armR - 1 : head);
    joint(
      "Thigh" + k,
      "Pelvis",
      v(0.14 * s, 0.79, -0.03),
      leg.filter((r) => r[14] > 0.5),
    );
    joint(
      "Shin" + k,
      "Thigh" + k,
      v(0.14 * s, 0.42, -0.06),
      leg.filter((r) => r[14] <= 0.5 && r[14] > 0.225),
    );
    joint(
      "Foot" + k,
      "Shin" + k,
      v(0.14 * s, 0.14, -0.03),
      leg.filter((r) => r[14] <= 0.225),
    );
    joint(
      "Arm" + k,
      "Chest",
      v(0.3 * s, 1.34, 0),
      arm.filter((r, i) => i !== 2 && i < 6),
    );
    joint("Forearm" + k, "Arm" + k, v(0.36 * s, 1.11, s < 0 ? -0.27 : -0.12), [arm[2], arm[6]]);
    joint("Hand" + k, "Forearm" + k, s < 0 ? v(0.16, 1.25, -0.74) : v(0.2, 1.25, -0.36), arm.slice(7));
  }
  return model;
}
export function rigidPose(a, m, src) {
  const b = a.bones,
    rest = a.rest;
  const active = Math.min(1, Math.hypot(m.forward || 0, m.side || 0)),
    crouch = m.crouch || 0;
  const dead = m.dead || 0,
    breath = m.breath || 0,
    cycle = m.phase;
  const depth = 0.26 * crouch + 0.036 * active + 0.1 * (m.land || 0);
  b.Pelvis.position.y += (m.lift || 0) - depth - 0.63 * dead;
  b.Pelvis.position.z += 0.09 * crouch + 0.36 * dead;
  b.Pelvis.rotation.x = dead * 1.52;
  b.Chest.rotation.x =
    -0.15 * crouch - 0.08 * (m.forward || 0) + 0.08 * (m.kick || 0) + 0.012 * breath - (m.leanOffset || 0);
  b.Chest.rotation.z = -0.07 * (m.side || 0) + 0.045 * (m.hurt || 0);
  b.Head.rotation.x = 0.6 * (m.pitch || 0) - b.Chest.rotation.x;
  b.Head.rotation.y = 0.045 * breath;
  for (const k of ["L", "R"]) {
    const l = k === "L",
      sign = l ? -1 : 1,
      phase = cycle + (l ? 0 : Math.PI);
    for (const key of ["Thigh", "Shin", "Foot"]) b[key + k].quaternion.copy(src.bones[key + k].quaternion);
    b["Arm" + k].rotation.x =
      (m.pitch || 0) * 0.75 + 0.08 * (m.kick || 0) - 0.15 * (m.forward || 0) + 0.25 * (m.swing || 0);
    b["Forearm" + k].rotation.z = sign * Math.sin((m.reload || 0) * Math.PI) * 0.28;
    if (!m.armed) b["Arm" + k].rotation.x = -0.32 + 0.13 * Math.sin(phase) * active;
  }
}
