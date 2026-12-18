// Animal Strike 5.25–5.27 · fixed-step movement and cosmetic first-person animation.
// The simulation owns collision/accuracy. Camera and recoil offsets are presentation only.
const Feel525 = (() => {
  const ease = (x) => x * x * (3 - 2 * x);
  const state = new WeakMap();
  const blend = (x, y, t) => x + (y - x) * t;
  const left = new Float32Array(16),
    local = new Float32Array(16);
  function step(a, dt) {
    if (!a || !a.isPlayer) return;
    const y = a.y;
    const delta = y - a.py;
    const carry =
      a.onGround &&
      a.ground525 &&
      a.alive &&
      a.life525 === a.spawnSeq &&
      !a.vaultPose &&
      Math.abs(delta) <= STEP_UP + 0.001 &&
      Math.hypot(a.x - a.px, a.z - a.pz) < 0.95;
    a.before525 = carry ? a.stair525 || 0 : 0;
    a.stair525 = carry && S.stairs525 !== false ? clamp(a.before525 * Math.exp(-dt * 22) - delta, -0.54, 0.54) : 0;
    a.ground525 = a.onGround;
    a.life525 = a.spawnSeq;
  }
  function eye(a) {
    if (S.stairs525 === false || !a.alive || a.life525 !== a.spawnSeq) return 0;
    return blend(a.before525 || 0, a.stair525 || 0, G.alpha ?? 1);
  }
  // Brake the opposing component before accelerating into the new direction.
  // Keep the tangent velocity when sliding, without speeding up diagonal movement.
  function control(a, wx, wz, sp, acc, dt) {
    const base = sp / (a.crouch ? 0.42 : 1) / (a.walk ? 0.52 : 1);
    const length = Math.hypot(wx, wz),
      speed = Math.hypot(a.vx, a.vz);
    const x = wx * sp,
      z = wz * sp;
    if (length > 0.01) {
      const along = (a.vx * wx + a.vz * wz) / length;
      if (along < -0.01) {
        const brake = Math.min(-along, (base * acc * dt) / 0.037);
        a.vx += (brake * wx) / length;
        a.vz += (brake * wz) / length;
        if (along + brake < -0.01) return;
        dt = Math.max(0, dt - (brake * 0.037) / Math.max(0.001, base * acc));
      }
    }
    const dx = x - a.vx,
      dz = z - a.vz,
      len = Math.hypot(dx, dz);
    const duration = length < 0.01 ? 0.049 : speed > sp + 0.08 ? 0.098 : 0.067;
    const k = len < 1e-6 ? 1 : Math.min(1, (base * acc * dt) / (duration * len));
    a.vx += dx * k;
    a.vz += dz * k;
    if (length < 0.01 && Math.hypot(a.vx, a.vz) < 0.06) a.vx = a.vz = 0;
  }
  function ads(a) {
    const v = a.adsK || 0;
    if (!S.gun526 || a.prevGun525 !== a.cur) return v;
    const f = blend(a.prevAds525 ?? v, v, G.alpha ?? 1);
    return blend(f, ease(f), 0.62);
  }
  function reset(a) {
    a.stair525 = a.before525 = 0;
    a.ground525 = false;
    a.prevAds525 = 0;
    a.prevGun525 = null;
    state.delete(a);
    if (a.isPlayer) {
      G.vpP = G.vpY = G.cbK = G.cbRoll = G.landDip = G.kickV = 0;
      if (G.vm) Object.assign(G.vm, { bob: 0, swayX: 0, swayY: 0, land: 0, low: 0, cr: 0 });
    }
  }
  // Exact solution for a critically damped spring. No unstable acceleration on a slow frame.
  function damp(q, k, target, hz, dt) {
    const dx = q[k] - target,
      d = q[k + 1] + hz * dx,
      e = Math.exp(-hz * dt);
    q[k] = target + (dx + d * dt) * e;
    q[k + 1] = (q[k + 1] - hz * d * dt) * e;
    return q[k];
  }
  function weapon(a, w, dt, ak) {
    let p = state.get(a);
    if (!p || p.cur !== a.cur || p.life !== a.spawnSeq) {
      p = {
        cur: a.cur,
        life: a.spawnSeq,
        q: new Float32Array(10),
        impact: a.landT,
        transfer: 0,
        x: 0,
        y: 0,
        z: 0,
        pitch: 0,
        yaw: 0,
        roll: 0,
      };
      state.set(a, p);
    }
    const q = p.q,
      s = Math.min(0.08, Math.max(0, dt)),
      k = 1 - 0.91 * ak;
    const side = (a.vx * Math.cos(a.yaw) - a.vz * Math.sin(a.yaw)) / 6.2;
    const ahead = (-a.vx * Math.sin(a.yaw) - a.vz * Math.cos(a.yaw)) / 6.2;
    const inertia = S.wSway ? damp(q, 0, clamp(side, -1, 1), 17, s) : 0;
    const forward = S.wSway ? damp(q, 2, clamp(ahead, -1, 1), 20, s) : 0;
    if (a.landT !== p.impact) {
      p.impact = a.landT;
      if (S.viewBob) q[5] = -clamp((G.landDip || 0) * 12, 0, 1.35);
    }
    const dip = damp(q, 4, 0, 21, s);
    const weight = w.cls === "sniper" || w.pellets ? 1.19 : w.cls === "pistol" ? 0.81 : 1;
    const kick = damp(q, 6, a.kick || 0, 65 / weight, s);
    const run = damp(q, 8, S.viewBob && a.onGround ? Math.min(1, Math.hypot(a.vx, a.vz) / 6.2) : 0, 21, s);
    const phase = G.vm.bob;
    p.x = k * (-inertia * 0.019 + Math.sin(phase) * 0.004 * run);
    p.y = k * (dip + 0.0035 * run * Math.sin(phase * 2 + 0.36));
    p.z = k * (-0.017 * forward) + 0.021 * weight * kick;
    p.roll = k * (-0.067 * inertia + 0.017 * run * Math.sin(phase + 0.53));
    p.pitch = k * (dip * 0.9 - 0.015 * forward) + 0.023 * kick;
    p.yaw = k * (-0.032 * inertia + 0.009 * run * Math.cos(phase));
    p.transfer = 0;
    if (a.reloadT > 0 && a.reloadDur > 0 && !meleeLike(w)) {
      const t = clamp(1 - a.reloadT / a.reloadDur, 0, 1);
      const pulse = (mid, r) => ease(clamp(1 - Math.abs(t - mid) / r, 0, 1));
      const remove = pulse(0.38, 0.265),
        seat = pulse(0.68, 0.186),
        bolt = pulse(0.844, 0.123);
      p.transfer = a.shellRel ? pulse(0.5, 0.45) : 0.98 * remove + 0.42 * seat;
      p.x += 0.042 * remove - 0.026 * seat;
      p.y += 0.022 * seat - 0.027 * remove;
      p.pitch += 0.079 * seat - 0.066 * bolt;
      p.z += 0.032 * bolt;
      p.roll += 0.165 * remove - 0.076 * seat;
    }
    if (a.switchT > 0) {
      const t = clamp(1 - a.switchT / (a.switchDur || 0.45), 0, 1);
      const arc = Math.sin(Math.PI * t) ** 2;
      p.x += arc * 0.069;
      p.yaw -= arc * 0.18;
      p.roll += arc * 0.28;
      p.y += Math.sin(2 * Math.PI * t) * arc * -0.041;
    }
    return p;
  }
  function grip(a, w, base) {
    const p = state.get(a);
    if (!S.gun526 || !p?.transfer || p.cur !== a.cur || !a.reloadT) return base;
    const v = p.transfer;
    mTRS(local, -0.029 * v, -0.104 * v, -v * (w.lh || 0) * 0.77, 0.16 * v, 0.23 * v, -0.29 * v, 1, 1, 1);
    mMul(left, base, local);
    return left;
  }
  return { step, eye, control, ads, reset, weapon, grip };
})();
// A 3D sphere that misses the expanded view cannot cover a screen pixel.
// Leave a margin for arms, trails, camera roll and shadows near the viewer.
const View527 = (() => {
  const v = { tested: 0, skipped: 0, occluded: 0, actors: 0 };
  let cx, cy, cz, dx, dz, cp, sp, tx, ty, lx, ly;
  function begin(cam, aspect, vf) {
    [cx, cy, cz] = cam;
    dx = -Math.sin(cam[3]);
    dz = -Math.cos(cam[3]);
    sp = Math.sin(cam[4]);
    cp = Math.cos(cam[4]);
    ty = Math.tan(vf / 2);
    tx = ty * aspect;
    const roll = Math.abs(Math.sin(cam[5] || 0)) + 0.065;
    const old = tx;
    tx += ty * roll;
    ty += old * roll;
    lx = Math.hypot(tx, 1);
    ly = Math.hypot(ty, 1);
    v.tested = v.skipped = v.occluded = v.actors = 0;
  }
  function visible(x, y, z, r) {
    const u = x - cx,
      m = y - cy,
      w = z - cz,
      forward = u * dx + w * dz;
    const depth = forward * cp + m * sp;
    if (depth < -r) return false;
    return (
      Math.abs(u * dz - w * dx) <= depth * tx + lx * r && Math.abs(m * cp - forward * sp) <= depth * ty + ly * r
    );
  }
  function actor(a) {
    if (a.prop >= 0 || a.boss || a.mountId || a.netMount || !a.alive || G.mode === "type") return true;
    const show = visible(a.x, a.y + 1, a.z, S.shadows !== "off" && Perf517.step() < 3 ? 5.6 : 3.5);
    if (!show) v.actors++;
    return show;
  }
  // Occlude a detail block only if a whole continuous strip of tall solid
  // architecture separates the camera from its bounds. Never inspect cover or moving doors.
  function strip(axis, x, z, ax, az, r, h) {
    const d = ax - x;
    if (Math.abs(d) < r + 5) return false;
    const sign = d < 0 ? -1 : 1;
    for (let i = Math.floor(x / 2) + sign; sign * (ax - i * 2 - 1) > r + 1; i += sign) {
      const cut = i * 2 + 1;
      if (cut < 0 || (cut >= 128 && axis === 0) || cut >= 136) break;
      const a = (cut - x) / (d - sign * r),
        b = (cut - x) / (d + sign * r),
        offset = az - z;
      const lo = Math.floor((z + Math.min(a * (offset - r), b * (offset - r)) - 0.15) / 2);
      const hi = Math.floor((z + Math.max(a * (offset + r), b * (offset + r)) + 0.15) / 2);
      const high = Math.max(cy + a * (h - cy), cy + b * (h - cy)) + 0.35;
      if (lo < 0 || hi >= (axis ? 64 : 68) || high >= 19.5) continue;
      let solid = true;
      for (let j = lo; j <= hi; j++) {
        const n = axis ? i * 64 + j : j * 64 + i;
        if (Rise524.level[n] >= 0 || W.hm[n] <= high) {
          solid = false;
          break;
        }
      }
      if (solid) return true;
    }
    return false;
  }
  function block(g) {
    v.tested++;
    const h = (g.maxY - g.minY) * 0.5;
    if (!visible(g.x, g.minY + h, g.z, Math.sqrt(h * h + 2 * g.radius * g.radius) + 0.75)) {
      v.skipped++;
      return false;
    }
    if (
      g.range < 90 &&
      cy < 13 &&
      (strip(0, cx, cz, g.x, g.z, g.radius, g.maxY) || strip(1, cz, cx, g.z, g.x, g.radius, g.maxY))
    ) {
      v.occluded++;
      return false;
    }
    return true;
  }
  return { begin, visible, block, actor, report: () => ({ ...v }) };
})();
// v5.28 · Movement is still predicted locally. The room host owns the collision
// correction, bounded pose history, validation of firearm hits and damage.
const Sync528 = (() => {
  let sequence = 0,
    history = new WeakMap(),
    moves = new WeakMap(),
    samples = new Array(64),
    received = 0;
  let corrected = 0,
    checked = 0,
    rejected = 0,
    rewinds = 0,
    remoteHz = 20;
  const capAge = 0.35;
  function reset() {
    history = new WeakMap();
    moves = new WeakMap();
    samples.fill(null);
    received = checked = rejected = rewinds = corrected = 0;
    remoteHz = 20;
  }
  function record(a, time) {
    if (!a.alive) return;
    let h = history.get(a);
    if (!h || h.spawn !== a.spawnSeq || time < h.end) {
      h = { spawn: a.spawnSeq, count: 0, end: -1, slots: Array.from({ length: 28 }, () => ({})) };
      history.set(a, h);
    }
    if (time === h.end) return;
    const p = h.slots[h.count++ % 28];
    p.t = h.end = time;
    p.x = a.x;
    p.y = a.y;
    p.z = a.z;
    p.crouch = a.crouch;
    p.boss = a.boss;
  }
  function past(a, time) {
    const h = history.get(a);
    if (!h || h.spawn !== a.spawnSeq) return a;
    let newer = null;
    for (let j = 1; j <= Math.min(h.count, 28); j++) {
      const p = h.slots[(h.count - j) % 28];
      if (p.t <= time) {
        if (!newer || Math.hypot(newer.x - p.x, newer.z - p.z) > 3) return p;
        const t = clamp((time - p.t) / (newer.t - p.t), 0, 1);
        return {
          x: lerp(p.x, newer.x, t),
          y: lerp(p.y, newer.y, t),
          z: lerp(p.z, newer.z, t),
          crouch: t < 0.5 ? p.crouch : newer.crouch,
          boss: p.boss,
        };
      }
      newer = p;
    }
    return newer && newer.t - time < 0.055 ? newer : null;
  }
  function remember(a) {
    const n = ++sequence;
    samples[n % 64] = { n, life: a.spawnSeq, x: a.x, y: a.y, z: a.z };
    return n;
  }
  // Compare accepted poses with the world at arrival. Stepping, crouch, the
  // overhead slab and a newly closed gate use the same resolver as local movement.
  function accept(a, d) {
    if (!Number.isSafeInteger(d.n528) || d.n528 <= 0) return true;
    let m = moves.get(a);
    if (!m || m.life !== a.spawnSeq) {
      m = { life: a.spawnSeq, n: 0, fix: 0 };
      moves.set(a, m);
    }
    if (d.n528 <= m.n) return false;
    m.n = d.n528;
    if (m.fix && d.ack528 >= m.fix[0]) m.fix = 0;
    if (G.mode === "prophunt" || d.vt || a.mountId) return true;
    const p = { x: d.x, y: d.y, z: d.z, vx: 0, vy: 0, vz: 0, crouch: !!d.c };
    const outside = p.x < 0 || p.z < 0 || p.x > W.w * CS || p.z > W.h * CS || p.y > 80 || p.y < -100;
    if (outside) {
      p.x = a.x;
      p.y = a.y;
      p.z = a.z;
    } else {
      collideActor(p);
      if (d.g) {
        const y = groundAt(p);
        if (y > p.y + 0.022 && y - p.y <= STEP_UP + 0.001) p.y = y;
      }
    }
    if (outside || Math.hypot(d.x - p.x, d.z - p.z, d.y - p.y) > 0.021) {
      d.x = p.x;
      d.y = p.y;
      d.z = p.z;
      if (!m.fix) m.fix = [m.n, m.life, r3(p.x), r3(p.y), r3(p.z)];
    }
    return true;
  }
  function fixFor(a) {
    return moves.get(a)?.fix || 0;
  }
  function reconcile(a, packet) {
    if (!Array.isArray(packet) || packet.length !== 5 || !packet.every(Number.isFinite)) return;
    const [n, life, x, y, z] = packet;
    if (!Number.isSafeInteger(n) || n <= received || n > sequence || life !== a.spawnSeq || !a.alive) return;
    received = n;
    const old = samples[n % 64];
    if (!old || old.n !== n || old.life !== life || a.vaultPose) return;
    const dx = x - old.x,
      dy = y - old.y,
      dz = z - old.z;
    // Resolve only the remaining normal displacement. The client may have
    // reached the same wall locally while waiting for the host. Preserve
    // the player's travel along the wall, or away from it, in that case.
    const size = dx * dx + dy * dy + dz * dz;
    if (size < 1e-8) return;
    const done = ((a.x - old.x) * dx + (a.y - old.y) * dy + (a.z - old.z) * dz) / size;
    const remain = 1 - clamp(done, 0, 1);
    if (remain < 1e-5) return;
    const fromX = a.x,
      fromY = a.y,
      fromZ = a.z;
    a.x += dx * remain;
    a.y += dy * remain;
    a.z += dz * remain;
    collideActor(a);
    a.px = a.x;
    a.py = a.y;
    a.pz = a.z;
    const shift = { x: fromX - a.x, y: fromY - a.y, z: fromZ - a.z };
    a.adjust528 = Math.hypot(shift.x, shift.y, shift.z) < 0.46 ? shift : null;
    corrected++;
  }
  function easeCamera(a, dt) {
    const v = a.adjust528;
    if (!v) return;
    const k = Math.exp(-dt * 28);
    v.x *= k;
    v.y *= k;
    v.z *= k;
    if (Math.abs(v.x) + Math.abs(v.y) + Math.abs(v.z) < 0.001) a.adjust528 = null;
  }
  function display(a, now) {
    const tick = now + Net.clockOff - Link518.buffer / 1000;
    const dt = now - (a.now528 ?? -1);
    if (a.view528 == null || dt < 0 || dt > 0.35 || Math.abs(a.view528 - tick) > 0.3) a.view528 = tick;
    else a.view528 += clamp(tick - a.view528, 0, dt * 1.18);
    a.now528 = now;
    return a.view528;
  }
  function trace(t, B, x, y, z, dx, dy, dz) {
    return [
      t.spawnSeq,
      r3(t.view528 ?? Net.lastSnapT),
      ...B.origin,
      r3(x),
      r3(y),
      r3(z),
      r3(t.x),
      r3(t.y),
      r3(t.z),
      dx,
      dy,
      dz,
    ];
  }
  function openLine(o, d, len, w) {
    const max = Math.min(w.st.wallPen || 0, 4);
    let thick = 0;
    const t = rayWorld(...o, ...d, len);
    if (t >= len - 0.035) return true;
    if (max <= 0.02) return false;
    for (let i = t + 0.02; i < len; i += 0.05) {
      if (solidAt(o[0] + i * d[0], o[1] + i * d[1], o[2] + i * d[2])) {
        if (Rise524.active()) {
          const ix = cellIdx(cellOf(o[0] + i * d[0]), cellOf(o[2] + i * d[2]));
          if (Rise524.contact(ix, o[1] + i * d[1])) return false;
        }
        thick += 0.05;
        if (thick > max) return false;
      }
    }
    return true;
  }
  function check(a, t, d, w) {
    const f = d.ray528;
    if (!Array.isArray(f) || f.length !== 14 || !f.every(Number.isFinite) || f[0] !== t.spawnSeq) return false;
    if (f[1] < G.time - capAge - 0.04 || f[1] > G.time + 0.085) return false;
    const when = clamp(f[1], G.time - capAge, G.time),
      pastTarget = past(t, when);
    if (!pastTarget) return false;
    const [ox, oy, oz, ix, iy, iz, tx, ty, tz] = f.slice(2, 11);
    const stale = Math.hypot(tx - pastTarget.x, ty - pastTarget.y, tz - pastTarget.z);
    if (stale > 0.46) return false;
    const source = a.net || a;
    const travel = Math.hypot(ix - ox, iy - oy, iz - oz);
    if (travel > (w.range || 120) * wmod(a, w).range + 0.4 || travel < 0.001) return false;
    const travelT = w.st.vel > 0 ? Math.min(0.34, travel / w.st.vel) : 0;
    const radius = 1.7 + travelT * 10;
    if (
      Math.min(
        Math.hypot(ox - a.x, oy - eyeY(a), oz - a.z),
        Math.hypot(ox - source.x, oy - (source.y + 1.5), oz - source.z),
      ) > radius
    )
      return false;
    const direction = [(ix - ox) / travel, (iy - oy) / travel, (iz - oz) / travel];
    // The observed contact follows a projectile with gravity and optional penetration.
    // Rebase small interpolation errors on the *historical* hitbox, never the live actor.
    const drift = Math.hypot(f[11] - direction[0], f[12] - direction[1], f[13] - direction[2]);
    if (drift > 0.09 + travelT * 0.2) return false;
    const sx = ix + pastTarget.x - tx,
      sy = iy + pastTarget.y - ty,
      sz = iz + pastTarget.z - tz;
    const hit = rayVsActor(
      sx - f[11] * 0.85,
      sy - f[12] * 0.85,
      sz - f[13] * 0.85,
      f[11],
      f[12],
      f[13],
      pastTarget,
      1.01,
    );
    if (!hit || Math.abs(hit.t - 0.85) > 0.11 || !openLine([ox, oy, oz], direction, travel, w)) return false;
    if (d.h && !hit.head) return false;
    d.h = hit.head ? 1 : 0;
    d.p = hit.part;
    const limit = w.laser ? w.dmg * (hit.head ? w.headMul : 1) : dmgAt(a, w, travel, hit.part, t.zombie);
    d.dmg = Math.min(Math.max(0, Number(d.dmg) || 0), Math.ceil(limit));
    if (when < G.time - 0.016) rewinds++;
    return d.dmg > 0;
  }
  function validate(a, t, d, w) {
    if (!w?.st) return true;
    checked++;
    const ok = check(a, t, d, w);
    if (!ok) rejected++;
    return ok;
  }
  return {
    record,
    past,
    reset,
    remember,
    accept,
    fixFor,
    reconcile,
    easeCamera,
    display,
    trace,
    validate,
    ack: () => received,
    rate: () => remoteHz,
    setRate: (v) => {
      remoteHz = [10, 15, 20, 30, 60].includes(v) ? v : 20;
    },
    report: () => ({
      validated: checked - rejected,
      rejected,
      rewinds,
      corrected,
      remoteHz: Net.client ? remoteHz : null,
    }),
  };
})();
