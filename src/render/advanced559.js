// Advanced VFX. The presentation clock drives every emitter. No gameplay RNG,
// extra physics, or network events. Sprites share the existing instance pool.
const VFX559 = (() => {
  "use strict";
  const ice = [0.12, 1.16, 1.36],
    plasma = [0.6, 1.42, 1.66],
    mist = [0.43, 0.88, 0.95],
    shadow = [0.015, 0.031, 0.049],
    flare = [1.65, 0.64, 0.18],
    pink = [1.48, 0.3, 0.89],
    spark = [0.77, 1.5, 1.71],
    lightColor = [0.014, 0.85, 1],
    flat = -Math.PI / 2,
    pi = Math.PI;
  const lamp = { x: 0, y: 0, z: 0, color: lightColor, k: 0, r: 0 };
  const counts = [16, 36, 68, 100],
    ranges = [9, 16, 24, 29],
    unit = (v) => Math.min(1, Math.max(0, v)),
    fract = (v) => v - Math.floor(v);
  let view,
    send,
    level = 0,
    limit = 0,
    used = 0,
    area = 0,
    power = 0,
    phase = "idle",
    clock = 0;
  const enabled = () => S.vfx533 !== false && S.advanced559 !== false;
  function emit(kind, x, y, z, w, h, color, alpha, yaw = view[3], pitch = view[4], roll = 0) {
    if (used >= limit || !(alpha > 0.014) || w <= 0 || h <= 0) return;
    const d2 = (x - view[0]) ** 2 + (y - view[1]) ** 2 + (z - view[2]) ** 2;
    if (d2 < 0.012 || d2 > 1600 || !View527.visible(x, y, z, (w + h) * 0.57)) return;
    const cost = (w * h) / Math.max(0.2, d2);
    if (area < 0 && (kind === 41 || kind === 46 || kind === 44)) return;
    if (kind === 41 || kind === 46 || kind === 44) area -= Math.min(0.46, cost);
    send(kind, x, y, z, w, h, color, unit(alpha), yaw, pitch, roll);
    used++;
  }
  function halo(x, y, z, r, c, a) {
    emit(40, x, y, z, r, r, c, a);
  }
  function ring(x, y, z, d, c, a) {
    emit(43, x, y + 0.022, z, d, d, c, a, 0, flat);
  }
  // Damped wisps leave the four GLB footpads. Their centres are 0.28 m
  // along both local axes from the origin in the open pose.
  function spike() {
    const b = G.bomb;
    if (G.mode !== "bomb" || !b) return;
    let { x, y, z, yaw = 0 } = b,
      age = 40 - b.timer,
      strength = 1,
      after = 0;
    const state = b.state;
    if (state === "carried") {
      const a = b.carrier;
      if (!a?.alive || a.planting < 2.99) return;
      ({ x, y, z, yaw } = Spike558.spot(a, true));
      age = a.planting - 3.2;
      strength = unit(1 + age / 0.21);
    } else if (state === "defused" || state === "exploded") {
      // No need for a local transition history after reconnect or host handoff.
      after = Math.max(0, 5 - (G.roundEndT ?? 0));
      strength = unit(1 - after / (state === "exploded" ? 1.28 : 0.92));
      if (!strength) return;
      age += after;
    } else if (state !== "planted" && state !== "dropped") return;
    const d = Math.hypot(x - view[0], y + 0.31 - view[1], z - view[2]);
    if (d > ranges[level] + 5 || !View527.visible(x, y + 0.34, z, 1.5)) return;
    const fade = unit((ranges[level] + 5 - d) / 5);
    if (smokeBlocks(view[0], view[1], view[2], x, y + 0.4, z)) return;
    if (d < 8) emit(45, x, y + 0.014, z, 0.87, 0.87, shadow, 0.78, 0, flat);
    if (state === "dropped") return;
    if (!Combat554.clearPath(view, x, y + 0.4, z)) return;
    phase = state;
    const hot = unit((10 - b.timer) / 10);
    // Continuous phase and frequency as the fuse enters its last 10 seconds.
    const beat = (0.5 + 0.5 * Math.cos(2 * pi * (age * 0.94 + hot * hot * 10))) ** 3,
      burst = unit(1 - Math.abs(age - 0.06) / 0.42),
      end = state === "defused",
      blast = state === "exploded";
    const active = strength * fade,
      shock = blast ? 1 - strength : 0;
    power = active * (0.66 + 0.43 * beat + 0.43 * hot + 0.51 * burst) * (end ? strength : 1);
    if (level > 0) {
      lamp.x = x;
      lamp.y = y + 0.34;
      lamp.z = z;
      lamp.r = blast ? 3.6 : 1.47 + hot * 0.37;
      lamp.k = power * (blast ? 3.2 : 1.13);
    }
    if (!end && !blast) {
      halo(x, y + 0.39, z, 0.61 + 0.09 * beat, ice, power * 0.48);
      if (level >= 2) Combat554.heat(x, y + 0.42, z, 0.49, 0.31 * power);
    }
    if (d > ranges[level] * 0.78 || d < 0.23) return;
    const q = Math.max(0, level - (d > 8 ? 2 : d > 4 ? 1 : 0));
    if (!end && S.decals !== false) {
      const wave = blast ? shock : fract(Math.max(0, age) * 0.56);
      if (blast || burst > 0.01 || q >= 2)
        ring(
          x,
          y,
          z,
          0.68 + (blast ? 4.9 : 1.58) * wave,
          ice,
          active * (1 - wave) * (blast ? 0.9 : 0.16 + 0.48 * burst),
        );
    }
    const drift = clock * 0.83;
    for (let i = 0; i < 4; i++) {
      const a = yaw + pi * (0.25 + i * 0.5),
        dx = Math.sin(a),
        dz = Math.cos(a);
      const px = x + dx * 0.412,
        pz = z + dz * 0.412;
      if (Math.abs(Combat554.floorAt(px, y, pz) - y) > 0.09) continue;
      const jitter = 0.87 + 0.13 * Math.sin(clock * 3.73 + i * 7);
      const k = power * jitter;
      if (q > 0) emit(45, px, y + 0.013, pz, 0.52, 0.42, shadow, active * 0.66, a, flat, 0);
      if (S.decals !== false && !end) {
        const size = q > 0 ? 0.91 : 0.63;
        emit(42, px, y + 0.016, pz, size, size, ice, k * 1.12, a, flat, 0);
      }
      halo(px, y + 0.038, pz, 0.31 + 0.09 * hot, plasma, k * 0.71);
      if (!q) {
        // Low uses one cheap two-octave wisp at each contact point.
        emit(47, px, y + 0.134 + 0.15 * after, pz, 0.34, 0.312, mist, active * 0.65);
        continue;
      }
      const plume = blast ? shock * 1.58 : 0;
      // Widening ground mist and taller, independently advected wisps.
      const off = 0.085 + plume + 0.04 * Math.cos(drift + i);
      emit(
        41,
        px + dx * off,
        y + 0.094 + after * 0.22,
        pz + dz * off,
        0.51 + hot * 0.11,
        0.292 + burst * 0.14,
        mist,
        active * (0.69 + 0.23 * burst),
        view[3],
        view[4],
        0.15 * Math.sin(i + clock),
      );
      const steps = q === 3 ? 4 : q;
      for (let j = 0; j < steps; j++) {
        const u = fract(drift * 0.71 + i * 0.442 + j / steps);
        const bend = 0.112 * Math.sin(drift * 2.4 + 6 * u + i * 4.2 + j) * u;
        const r = 0.027 + u * (0.155 + 0.25 * burst) + plume;
        const w = 0.193 + 0.277 * u + 0.086 * burst;
        const h = 0.284 + 0.334 * u + hot * 0.083;
        const alpha = (0.73 + 0.23 * burst + 0.13 * hot) * active * unit(u * 8) * (1 - u * u);
        emit(
          41,
          px + dx * r + dz * bend + 0.085 * u * u,
          y + 0.098 + u * (0.385 + 0.142 * hot) + after * 0.35,
          pz + dz * r - dx * bend,
          w,
          h,
          mist,
          alpha,
          view[3],
          view[4],
          bend * 3,
        );
      }
      if (!end && q >= 2) {
        const count = q + (hot > 0.5 ? 1 : 0);
        for (let j = 0; j < count; j++) {
          const u = fract(clock * (0.63 + j * 0.12) + i * 0.323 + j * 0.618),
            r = 0.036 + 0.11 * Math.sin(j * 81 + i + u * 3) + plume;
          const h = 0.053 + (0.28 + j * 0.07) * u;
          emit(
            44,
            px + dx * r + u * 0.08,
            y + h,
            pz + dz * r,
            0.017,
            0.028 + 0.02 * burst,
            spark,
            active * Math.sin(pi * u) * jitter,
            view[3],
            view[4],
            -0.24 * Math.sin(j + i),
          );
        }
      }
    }
  }
  function draw(cam, t, sprite) {
    send = sprite;
    view = cam;
    clock = t;
    used = limit = power = lamp.k = 0;
    phase = "idle";
    level = 0;
    if (!enabled() || G.state === "menu") return;
    level = Combat554.quality();
    limit = counts[level];
    area = [1.35, 2.4, 4.5, 6.2][level];
    spike();
    if (level === 0) return;
    for (const beam of FX.beams) halo(beam.x1, beam.y1, beam.z1, 1.68, pink, 0.51);
    for (const a of FX.areas) {
      if (a.type === "fire")
        halo(a.x, a.y + 0.53, a.z, Math.min(4, a.r * 1.71), flare, 0.17 + 0.037 * Math.sin(t * 8.1));
    }
    for (const r of FX.rockets) halo(r.x, r.y, r.z, 0.84, flare, 0.49);
  }
  function combat(p, u) {
    if (!enabled() || !limit || level === 0 || used >= limit) return;
    const { x, y, z, size: s } = p;
    switch (p.kind) {
      case "blast":
        if (u < 0.5) halo(x, y + 0.25, z, s * (2.9 + u * 3), flare, 0.49 * (1 - u * 2));
        if (level >= 2 && u < 0.76) {
          const ground = Combat554.floorAt(x, y, z);
          if (ground >= 0 && y - ground < 1.4)
            ring(x, ground, z, s * (0.75 + 5.3 * Math.sqrt(u)), flare, 0.36 * (1 - u / 0.76));
        }
        break;
      case "flare":
        halo(x, y, z, s * 2.13, flare, 0.38 * (1 - u));
        break;
      case "spark":
        if (level >= 2 && u < 0.57) halo(x, y, z, s * 5.7, p.color, 0.53 * (1 - u));
        break;
      case "plume":
        if (level >= 2 && u > 0.08 && u < 0.74) {
          const h = s * (0.59 + u);
          emit(
            46,
            x,
            Math.max(y, p.ground + h * 0.39),
            z,
            h,
            h * 1.23,
            p.color,
            0.42 * Math.sin(((u - 0.08) * pi) / 0.66),
            view[3],
            view[4],
            p.phase + u * 0.3,
          );
        }
        break;
      case "vapor":
        if (level >= 2 && !p.local)
          emit(46, x, y, z, s * (0.52 + u), s * (0.83 + u), p.color, 0.26 * (1 - u), view[3], view[4], p.angle);
        break;
    }
  }
  return {
    draw,
    combat,
    enabled,
    lamp,
    get power() {
      return power;
    },
    report: () => ({ phase, used, limit, power, level }),
  };
})();
