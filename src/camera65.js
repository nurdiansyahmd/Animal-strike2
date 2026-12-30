// One camera model for the range, editor and live player. Y up, forward -Z.
// Stored translations use metres in actor space. Stored rotations use degrees.
(function (host) {
  "use strict";
  const rad = Math.PI / 180,
    clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const modes = ["Auto Eye", "Head Bone", "Manual"];
  const key = (name) => "as65:camera:" + name;
  const defaults = () => ({
    mode: modes[0],
    bone: "Head",
    follow: 0,
    smooth: 65,
    drop: 0.3,
    bob: 0.008,
    sway: 0.006,
    impact: 0.026,
    collision: true,
    pad: 0.075,
  });
  // Offset from the head joint to the midpoint between the model's eyes.
  const eyes = {
    fox: [0.118, -0.097],
    chicken: [0.217, -0.163],
    horse: [0.251, -0.203],
    pig: [0.217, -0.181],
    cow: [0.218, -0.215],
    sheep: [0.218, -0.191],
    monkey: [0.219, -0.19],
    panda: [0.213, -0.184],
    cat: [0.21, -0.206],
    crocodile: [0.218, -0.215],
  };
  function eyeOffset(name) {
    return eyes[name] || [0.105, -0.09];
  }
  const limits = {
    follow: [0, 1],
    smooth: [0, 400],
    drop: [0, 0.8],
    bob: [0, 0.08],
    sway: [0, 0.08],
    impact: [0, 0.15],
    pad: [0.025, 0.22],
  };
  function mount(raw) {
    const d = defaults();
    if (!raw) {
      d.mode = "Manual";
      d.bob = d.sway = d.impact = d.smooth = 0;
      d.drop = 0.31;
      return d;
    }
    for (const [k, [lo, hi]] of Object.entries(limits))
      if (Number.isFinite(raw[k])) d[k] = clamp(raw[k], lo, hi);
    if (modes.includes(raw.mode)) d.mode = raw.mode;
    if (typeof raw.bone === "string" && raw.bone.length && raw.bone.length < 128) d.bone = raw.bone;
    if (typeof raw.collision === "boolean") d.collision = raw.collision;
    return d;
  }
  // Copy only the static camera values. No model files, identity or keyframes go public.
  function profile(c) {
    const a = c?.mount,
      t = c?.camera,
      ok = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;
    const triple = (v, n) => Array.isArray(v) && v.length === 3 && v.every((x) => ok(x, -n, n));
    if (
      !a ||
      !modes.includes(a.mode) ||
      a.bone !== "Head" ||
      typeof a.collision !== "boolean" ||
      !Object.entries(limits).every(([k, [l, h]]) => ok(a[k], l, h)) ||
      !triple(t?.p, 0.6) ||
      !triple(t.r, 45) ||
      !ok(c.eye, 0.6, 3) ||
      !ok(c.fov, 35, 110) ||
      !ok(c.weaponFov, 35, 110)
    )
      return null;
    return {
      mount: mount(a),
      eye: c.eye,
      fov: c.fov,
      weaponFov: c.weaponFov,
      camera: { p: t.p.slice(), r: t.r.slice(), s: [1, 1, 1] },
    };
  }
  // The model and inverse normal matrix must remain representable on the GPU.
  // No gameplay size interval. Negative, singular and overflowing scales are invalid.
  const validScale = (s) =>
    Array.isArray(s) &&
    s.length === 3 &&
    [0, 1, 2].every((i) => {
      const n = s[i];
      return (
        Number.isFinite(n) &&
        n > 0 &&
        Number.isFinite(Math.fround(n * 4)) &&
        Number.isFinite(Math.fround(1 / n))
      );
    });
  function readLocal(name) {
    try {
      const data = JSON.parse(host.localStorage.getItem(key(name)));
      const saved = profile(data);
      if (saved && validScale(data.localScale)) saved.localScale = data.localScale;
      return saved;
    } catch {
      return null;
    }
  }
  // From a stable pivot to the requested lens. Keep clearance even when the
  // requested position lies just in front of an obstacle.
  function confine(start, to, cast, pad) {
    const delta = to.map((x, i) => x - start[i]),
      length = Math.hypot(...delta);
    if (length < 1e-6 || !cast) return to;
    const dir = delta.map((x) => x / length),
      hit = cast(start, dir, length + pad);
    if (!Number.isFinite(hit) || hit >= length + pad - 1e-6) return to;
    return start.map((x, i) => x + dir[i] * Math.max(0, hit - pad));
  }
  // Filter the skeletal displacement only. Never smooth the user's mouse look
  // or lerp a world-space camera through spawn points.
  function solve(state, c, t, anchor, m, dt) {
    const a = c.mount,
      crouch = clamp(m.crouch || 0, 0, 1),
      s = m.heightScale || 1;
    const mode = anchor && a.mode !== "Manual" ? a.mode : "Manual";
    const p = mode === "Manual" ? [0, (c.eye - crouch * a.drop) * s + (m.lift || 0), 0] : anchor.p.slice();
    if (mode !== "Manual") p[1] += (m.nativeDrop - a.drop) * s * crouch;
    const r =
      mode === "Manual" ? [0, 0, 0] : anchor.r.map((v) => clamp(v, -Math.PI / 3, Math.PI / 3) * a.follow);
    const mag =
      Math.min(1, Math.hypot(m.forward || 0, m.side || 0)) * (1 - (m.air || 0)) * (1 - 0.7 * (m.aim || 0));
    const phase = m.phase || 0;
    if (m.effects !== false) {
      p[1] += Math.sin(phase * 2) * a.bob * mag - a.impact * (m.land || 0);
      p[0] += a.sway * (Math.sin(phase) * mag + 0.5 * (m.side || 0));
      r[2] -= a.sway * (m.side || 0) * 1.6;
    }
    const id = mode + "/" + a.bone;
    const alpha =
      dt > 0 && a.smooth && state.id === id ? 1 - Math.exp((-1000 * Math.min(dt, 0.1)) / a.smooth) : 1;
    const mix = (v, i) => (alpha === 1 ? v : state.v[i] + (v - state.v[i]) * alpha);
    state.v = p.concat(r).map(mix);
    state.id = id;
    const off = state.v.slice(0, 3),
      baseR = state.v.slice(3);
    return { mode, off, baseR, p: off.map((x, i) => x + t.p[i]), r: baseR.map((x, i) => x + t.r[i] * rad) };
  }
  function yawVector(p, yaw) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    return [c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]];
  }
  const api = {
    validScale,
    mount,
    defaults,
    modes,
    profile,
    key,
    readLocal,
    solve,
    eyeOffset,
    confine,
    yawVector,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else host.ASCamera65 = api;
})(globalThis);
