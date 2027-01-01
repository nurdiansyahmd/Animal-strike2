import "/src/fps66.js";
const F66 = globalThis.ASFps66;
import { camera65, bindCamera } from "./camera.mjs";
import { rigidPose } from "./roster.mjs";
import * as T from "three";
import { v, group, gun, parts, rad, shadow } from "./art.mjs";
import { sample579, clips579, solver579 } from "/src/render/fox-motion579.mjs";
export { clips579, sample579 };
const q = () => new T.Quaternion(),
  vec = () => [0, 0, 0];
export const trx = () => ({ p: vec(), r: vec(), s: [1, 1, 1] });
export const defaults = () => ({
  object: trx(),
  gun: trx(),
  arms: trx(),
  fps66: F66.defaults(),
  outfit66: "Standard",
  camera: trx(),
  mount: camera65.defaults(),
  offsets: Object.create(null),
  keys: Object.create(null),
  mapping: Object.create(null),
  fov: 68,
  eye: 1.62,
  weaponFov: 68,
  distance: 3.7,
  yaw: -40,
  tilt: 8,
  target: 1.05,
  tpp: 42,
  hand: 1,
  foot: 1,
  grip: -0.3,
  ground: 0,
  reach: 0,
  step: 1,
  lift: 1,
  lean: 0,
  pace: 1,
  blend: 0.15,
  weight: 1,
  spring: true,
  brush: {
    stiff: 36,
    damping: 7,
    gravity: 0.23,
    inertia: 0.55,
    angle: 32,
    wind: 0.14,
    mix: 0.8,
    radius: 0.07,
    curve: [1, 0.8, 0.55, 0.4],
  },
  ear: {
    stiff: 62,
    damping: 9,
    gravity: 0.03,
    inertia: 0.25,
    angle: 12,
    wind: 0.03,
    mix: 0.8,
    radius: 0.03,
    curve: [1, 1, 1, 1],
  },
  floor: true,
  collide: true,
  lod: 18,
  rate: 90,
  collider: [0, 0.8, 0.11, 0.21],
  hit: [
    ["Head", 0, 1.67, 0, 0.39, 0.38, 0.39, 4],
    ["Chest", 0, 1.18, 0, 0.56, 0.6, 0.38, 1],
    ["Legs", 0, 0.47, 0, 0.47, 0.85, 0.34, 0.75],
  ],
  tint: "#ffffff",
  rough: 0.76,
  metal: 0,
  wire: false,
  normal: 0.6,
  emission: "#000000",
  glow: 0,
});
export function config(c = {}) {
  function validate(a, b) {
    if (typeof b === "number") return Number.isFinite(a) && Math.abs(a) < 1e5 ? a : b;
    if (typeof b === "string") return typeof a === "string" ? a : b;
    if (typeof b === "boolean") return typeof a === "boolean" ? a : b;
    if (Array.isArray(b)) return b.map((n, i) => validate(a?.[i], n));
    return Object.fromEntries(Object.entries(b).map(([k, n]) => [k, validate(a?.[k], n)]));
  }
  const d = validate(c, defaults());
  d.fps66 = F66.profile(c.fps66) || F66.defaults();
  d.outfit66 = F66.skins.includes(c.outfit66) ? c.outfit66 : "Standard";
  d.mount = camera65.mount(c.mount);
  if (camera65.validScale(c.object?.s)) d.object.s = c.object.s.slice();
  for (const k of ["keys", "offsets", "mapping"]) d[k] = Object.create(null);
  for (let [k, v] of Object.entries(c.offsets || {})) if (k.length < 128) d.offsets[k] = validate(v, trx());
  for (let [k, v] of Object.entries(c.mapping || {})) if (typeof v === "string") d.mapping[k] = v;
  for (let [clip, tracks] of Object.entries(c.keys || {})) {
    const pairs = Object.entries(tracks).map(([k, list]) => [
      k,
      Array.isArray(list)
        ? list
            .filter((t) => Number.isFinite(t?.frame) && t.frame >= 0)
            .map((t) => ({
              frame: t.frame,
              ...validate(t, trx()),
              ...(k === "@object" && camera65.validScale(t.s) ? { s: t.s.slice() } : {}),
            }))
            .sort((a, b) => a.frame - b.frame)
        : [],
    ]);
    d.keys[clip] = Object.fromEntries(pairs);
  }
  return d;
}
export function apply(obj, t, relative = false) {
  const pos = v().fromArray(t.p),
    rot = q().setFromEuler(new T.Euler(...t.r.map((n) => n * rad), "YXZ")),
    s = v().fromArray(t.s);
  if (relative) {
    obj.position.add(pos);
    obj.quaternion.multiply(rot);
    obj.scale.multiply(s);
  } else {
    obj.position.copy(pos);
    obj.quaternion.copy(rot);
    obj.scale.copy(s);
  }
}
export function values(c, clip, key, frame) {
  let list = Object.hasOwn(c.keys[clip] || {}, key) ? c.keys[clip][key] : null;
  if (!list?.length)
    return key[0] === "@" ? c[key.slice(1)] : Object.hasOwn(c.offsets, key) ? c.offsets[key] : null;
  let i = list.findIndex((t) => t.frame >= frame);
  if (i <= 0) return list[i < 0 ? list.length - 1 : 0];
  let a = list[i - 1],
    b = list[i],
    f = (frame - a.frame) / (b.frame - a.frame),
    o = trx();
  for (const k of ["p", "s", "r"])
    o[k] = a[k].map((x, j) => {
      let diff = b[k][j] - x;
      if (k === "r") diff -= Math.round(diff / 360) * 360;
      return x + diff * f;
    });
  return o;
}
export function bindInfo(a) {
  const bones = Object.create(null),
    rest = Object.create(null);
  a.model.traverse((b) => {
    if (b.isBone) {
      bones[b.name] = b;
      rest[b.name] = { p: b.position.clone(), q: b.quaternion.clone(), s: b.scale.clone() };
    }
  });
  a.rest = rest;
  a.bones = bones;
  bindCamera(a);
  a.springs = Object.create(null);
  a.previous = null;
}
export function resetPose(a) {
  for (const [k, b] of Object.entries(a.bones)) {
    let t = a.rest[k];
    b.position.copy(t.p);
    b.quaternion.copy(t.q);
    b.scale.copy(t.s);
  }
}
export function actor(name, model, clips = []) {
  let root = group(),
    object = group(),
    socket = group(),
    a = { name, root, object, model, clips, socket, c: defaults(), sh: shadow(), materials: [] };
  model.traverse((m) => {
    if (m.isMesh) {
      m.frustumCulled = false;
      for (const mat of [].concat(m.material))
        if (!a.materials.some((o) => o.mat === mat)) a.materials.push({ mat, color: mat.color.clone() });
    }
  });
  root.add(object, a.sh);
  object.add(model, socket);
  bindInfo(a);
  if (name === "fox") a.solver = solver579(T, model);
  return a;
}
export function equip(a, id, mesh) {
  a.socket.clear();
  a.id = id;
  a.weapon = mesh.clone();
  a.socket.add(a.weapon);
}
export function surface(a) {
  const c = a.c;
  for (const { mat, color } of a.materials) {
    mat.color.copy(color).multiply(new T.Color(c.tint));
    const rgb = F66.styles[c.outfit66]?.tint;
    if (rgb) mat.color.multiply(new T.Color().fromArray(rgb));
    mat.roughness = c.rough;
    mat.metalness = c.metal;
    mat.normalScale?.setScalar(c.normal);
    mat.emissive?.set(c.emission);
    mat.emissiveIntensity = c.glow;
    mat.wireframe = c.wire;
  }
}
export function spring(a, dt, impulse = 0, distance = 0) {
  const c = a.c;
  if (!c.spring || distance > c.lod * 2) return;
  const pos = a.root.position,
    st = a.springs,
    prev = a.lastPos || pos;
  const d = dt > 0 ? Math.min(0.0667, dt) : 0,
    vel = d > 0 ? pos.clone().sub(prev).divideScalar(d) : v();
  const accel = vel
    .clone()
    .sub(a.vel || vel)
    .clampLength(0, 5);
  a.vel = vel;
  a.lastPos = pos.clone();
  const steps = Math.max(1, Math.ceil(d * (distance > c.lod ? 30 : Math.min(180, c.rate)))),
    h = d / steps;
  a.clock = (a.clock || 0) + d;
  for (let [key, b] of Object.entries(a.bones)) {
    const ear = /ear/i.test(key);
    if (!ear && !/tail|brush/i.test(key)) continue;
    const k = ear ? c.ear : c.brush,
      idx = Number(key.match(/\d+$/)?.[0] || 0);
    let state = (st[key] ??= { x: 0, y: 0, vx: 0, vy: 0, q: q() });
    const frac = Math.min(2.999, (idx / 5) * 3),
      j = Math.floor(frac),
      stiff = k.stiff * T.MathUtils.lerp(k.curve[j], k.curve[j + 1], frac - j);
    const flick = state.q.angleTo(b.quaternion);
    state.q.copy(b.quaternion);
    if (d > 0) {
      state.vx += impulse * 0.3 - k.inertia * (accel.y * 0.32 + accel.z * 0.075);
      state.vy += impulse - k.inertia * (accel.x * 0.25 + Math.min(0.12, flick) * 0.48);
    }
    for (let i = 0; i < steps; i++) {
      state.vx += (k.gravity * 1.9 - stiff * state.x - k.damping * state.vx) * h;
      state.vy +=
        (k.wind * Math.sin(a.clock * 3.8 - idx * 0.44) * 6 - stiff * state.y - k.damping * state.vy) * h;
      for (let axis of ["x", "y"])
        state[axis] = T.MathUtils.clamp(state[axis] + state["v" + axis] * h, -k.angle * rad, k.angle * rad);
    }
    b.rotateX(state.x * k.mix);
    b.rotateY(state.y * k.mix);
    if (!ear && (c.floor || c.collide) && b.parent?.isBone) {
      const pt = a.object.worldToLocal(b.getWorldPosition(v())),
        [x, y, z, r] = c.collider,
        offset = pt.clone().sub(v(x, y, z));
      if (c.floor && pt.y < k.radius) b.parent.rotateX(-Math.min(0.35, (k.radius - pt.y) * 3));
      if (c.collide && idx > 1 && offset.length() < r + k.radius)
        b.parent.rotateX(Math.min(0.25, (r + k.radius - offset.length()) * 2));
    }
  }
}
// Align a two-bone chain in world space, preserving lengths and the preferred bend plane.
function ik(A, B, C, target, pole, weight) {
  if (!A || !B || !C || !weight) return;
  const start = A.getWorldPosition(v()),
    el = B.getWorldPosition(v()),
    end = C.getWorldPosition(v()),
    u = start.distanceTo(el),
    l = el.distanceTo(end);
  if (u * l < 0.00001) return;
  const dir = target.clone().sub(start),
    len = T.MathUtils.clamp(dir.length(), Math.abs(u - l) + 0.00001, u + l - 0.00001);
  dir.normalize();
  const bend = pole.addScaledVector(dir, -pole.dot(dir)).normalize(),
    m = (len * len + u * u - l * l) / (2 * len);
  const joint = start
    .clone()
    .addScaledVector(dir, m)
    .addScaledVector(bend, Math.sqrt(Math.max(0, u * u - m * m)));
  function align(a, b, to) {
    let p = a.getWorldPosition(v()),
      D = q().setFromUnitVectors(b.getWorldPosition(v()).sub(p).normalize(), to.clone().sub(p).normalize()),
      parent = a.parent.getWorldQuaternion(q());
    a.quaternion.slerp(parent.clone().invert().multiply(D).multiply(parent).multiply(a.quaternion), weight);
  }
  align(A, B, joint);
  align(B, C, target);
}
export function animate(a, g, m, dt) {
  const c = a.c,
    clip = g.clip,
    frame = g.time * 30,
    offset = (key) => values(c, clip, key, frame),
    isRig = g.rigMode;
  apply(a.object, offset("@object"));
  const b = a.bones;
  resetPose(a);
  if (isRig) {
    a.socket.visible = false;
    a.model.updateMatrixWorld(true);
    return;
  }
  let src = a.solver || g.source,
    original = clip.startsWith("File / ") && a.fileAction;
  if (original) {
    a.fileAction.time = g.time;
    a.mixer.update(0);
  } else if (src) {
    src.pose(m);
    if (!a.imported && a.model.userData.rigidPreview) rigidPose(a, m, src);
    if (!a.solver && a.retarget) {
      for (let [key, ref] of Object.entries(src.bones)) {
        const dest = b[c.mapping[key] || key];
        if (!dest) continue;
        dest.quaternion.multiply(ref.quaternion);
        if (key === "Pelvis")
          dest.position.y += ((ref.position.y - 0.878) * (a.rest[dest.name].p.y || 0.878)) / 0.878;
      }
    }
  }
  if (!Object.keys(b).length && !a.imported) {
    a.model.position.y = (m.lift || 0) + 0.025 * Math.sin(m.phase * 2) * (m.forward || 0);
    a.model.scale.y = 1 - (m.crouch || 0) * 0.19;
    a.model.rotation.x = -0.1 * (m.forward || 0) + 1.45 * (m.dead || 0);
  }
  a.socket.visible = !!m.armed && !original && !g.noGun;
  if (src) src.gun.decompose(a.socket.position, a.socket.quaternion, a.socket.scale);
  apply(a.socket, offset("@gun"), true);
  let mag = a.weapon?.getObjectByName("Magazine");
  if (mag) mag.position.y = -0.17 * Math.sin(Math.PI * (m.reload || 0)) ** 2;
  const bone = (k) => b[c.mapping[k] || k];
  if ((a.solver || a.retarget) && !original) {
    const rot = a.root.getWorldQuaternion(q());
    for (let s of ["L", "R"]) {
      const sign = s === "L" ? -1 : 1;
      if (
        c.hand &&
        a.socket.visible &&
        ((!m.melee && !m.thrown) || sign > 0) &&
        !m.reload &&
        (!a.solver || c.reach || c.hand < 1 || offset("@gun").p.some(Boolean) || offset("@gun").r.some(Boolean))
      ) {
        const target = a.socket.localToWorld(
          sign > 0 ? v(0.041, -0.062, 0.1) : v(-0.05, -0.062, c.grip + 0.086 + c.reach),
        );
        ik(
          bone("Arm" + s),
          bone("Forearm" + s),
          bone("Hand" + s),
          target,
          v(sign * 0.6, -1, 0.3).applyQuaternion(rot),
          c.hand,
        );
      }
      const foot = bone("Foot" + s);
      if (foot && c.foot && (c.ground || a.retarget) && !m.air && !m.dead) {
        const end = foot.getWorldPosition(v());
        end.y = Math.max(end.y, (0.14 + c.ground) * a.object.scale.y + a.root.position.y);
        ik(bone("Thigh" + s), bone("Shin" + s), foot, end, v(0.2 * sign, 0, -1).applyQuaternion(rot), c.foot);
      }
    }
  }
  for (const [key, bone] of Object.entries(b)) {
    let t = offset(key);
    if (t) apply(bone, t, true);
    if (a.transition > 0 && a.previous?.[key]) {
      const prev = a.previous[key],
        alpha = a.transition / Math.max(0.001, c.blend);
      bone.quaternion.slerp(prev.q, Math.min(1, alpha));
      bone.position.lerp(prev.p, Math.min(1, alpha));
    }
  }
  if (dt > 0) a.transition = Math.max(0, (a.transition || 0) - dt);
  spring(a, dt, g.impulse, g.distance || 0);
}
export function blend(a) {
  a.previous = Object.fromEntries(
    Object.entries(a.bones).map(([k, b]) => [k, { p: b.position.clone(), q: b.quaternion.clone() }]),
  );
  a.transition = a.c.blend;
}
