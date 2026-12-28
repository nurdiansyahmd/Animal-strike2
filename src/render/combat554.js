// AnimalStrike 5.54.1–10 · cosmetic events only. Gameplay, spread RNG and network clocks are independent.
const Combat554 = (() => {
  "use strict";
  const names = ["low", "medium", "high", "ultra"],
    caps = [300, 800, 1600, 3000];
  const live = [],
    free = [],
    hot = new Float32Array(12),
    placed = new Set(),
    shells = [0, 12, 32, 54];
  const metal = [1, 0.62, 0.16],
    brass = [0.94, 0.64, 0.243],
    rim = [1, 0.84, 0.52],
    ember = [1, 0.29, 0.042],
    white = [1, 0.93, 0.73],
    ash = [0.23, 0.21, 0.22],
    ice = [0.7, 0.91, 1],
    soot = [0.11, 0.084, 0.076],
    lime = [0.63, 1, 0.26],
    puff = [0.65, 0.7, 0.76],
    splinter = [0.58, 0.363, 0.174],
    soil = [0.49, 0.35, 0.21];
  const tmp = new Float32Array(16);
  let seed = 1307,
    made = 0,
    lost = 0,
    bounced = 0,
    shellCount = 0,
    level = 1,
    active = 0,
    heatCount = 0,
    time = 0,
    lastT = 0,
    clinkAfter = 0,
    cam,
    aspect = 1,
    field,
    sprite,
    left = 0,
    pixelBudget = 0,
    flashes = 0,
    hotBudget = 0,
    chimes = 0;
  function dice() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const range = (min, max) => min + (max - min) * dice();
  const unit = (v) => Math.max(0, Math.min(1, v));
  const enabled = () => S.vfx533 !== false;
  const valid = (x, y, z) => Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z);
  function limit() {
    const max = names.indexOf(S.fxQuality554);
    const requested = max < 0 ? 2 : max;
    if (S.adapt554 === false) return requested;
    return Math.max(0, requested - Math.max(Perf549.stage(), Math.ceil(Perf517.step() * 0.75)));
  }
  function clear() {
    Weapon575.clear();
    while (live.length) free.push(live.pop());
    placed.clear();
    hot.fill(0);
    shellCount = lost = bounced = active = heatCount = clinkAfter = time = lastT = flashes = chimes = 0;
    seed = 1307;
    level = limit();
  }
  function distance2(x, y, z) {
    const view = G.camPos || cam;
    if (!view) return 0;
    return (view[0] - x) ** 2 + (view[1] - y) ** 2 + (view[2] - z) ** 2;
  }
  // Reserve resources for short-lived high-priority impacts, even during automatic fire.
  function emit(kind, x, y, z, life, size, color, dx = 0, dy = 0, dz = 0, gravity = 0) {
    if (!valid(x, y, z) || live.length >= caps[level] || (kind !== "blast" && live.length >= caps[level] - 8)) {
      lost++;
      return null;
    }
    let p = free.pop();
    if (!p) {
      p = {};
      made++;
    }
    p.kind = kind;
    p.x = x;
    p.y = y;
    p.z = z;
    p.life = life;
    p.t = 0;
    p.size = size;
    p.color = color;
    p.vx = dx;
    p.vy = dy;
    p.vz = dz;
    p.gravity = gravity;
    p.angle = dice() * 6.28;
    p.spin = dice() * 16 + 7;
    p.ground = -100;
    p.bounces = 0;
    p.stop = false;
    p.phase = dice();
    p.local = false;
    if (kind === "shell") shellCount++;
    live.push(p);
    return p;
  }
  function release(p) {
    if (p.kind === "shell") shellCount--;
    free.push(p);
  }
  function floorAt(x, y, z) {
    const cx = cellOf(x),
      cz = cellOf(z);
    if (!inB(cx, cz)) return -100;
    const i = cellIdx(cx, cz);
    let base = W.terrain550 ? W.terrain550.at(x, z) : 0;
    if (base < 0) return -100;
    if (W.hm[i] > y + 0.48 || (W.hi2[i] > y + 0.48 && W.lo2[i] < y + 0.26)) return -100;
    if (W.hm[i] > base && W.hm[i] <= y + 0.12) base = W.hm[i];
    if (W.hi2[i] > base && W.hi2[i] <= y + 0.12) base = W.hi2[i];
    return base;
  }
  function hidden(a) {
    return (
      a !== G.player &&
      (a.ghost || isInvis(a) || (G.mode === "prophunt" && a.prop >= 0) || (G.mode === "ghost" && a.team === "T"))
    );
  }
  function scale(w, key) {
    if (w.laser) return 0.66;
    if (key === "mp5" || w.snd === "sil" || w.silenced) return 0.37;
    return w.cls === "pistol"
      ? 0.64
      : w.cls === "shotgun"
        ? 1.43
        : w.cls === "sniper"
          ? 1.31
          : w.cls === "smg"
            ? 0.78
            : 1;
  }
  function shot(a, w, key) {
    Weapon575.shot(a,key);
    if (!enabled() || !a || !isGun(w) || w.laser || w.type === "rocket" || w.type === "throw" || hidden(a)) return;
    const own = a === G.player && !G.spectating,
      d2 = distance2(a.x, a.y, a.z);
    if (!own && d2 > 2304) return;
    const m = muzzlePos(a),
      f = dirFrom(a.yaw, a.pitch),
      rx = Math.cos(a.yaw),
      rz = -Math.sin(a.yaw);
    const k = scale(w, key),
      aim = own ? unit(a.adsK || 0) : 0;
    const x = m[0] - 0.16 * aim * rx,
      y = m[1] + 0.06 * aim,
      z = m[2] - 0.16 * aim * rz;
    flashes++;
    if (level > 0 && !(own && a.scoped)) {
      const wisp = emit(
        "vapor",
        x,
        y,
        z,
        0.31 + dice() * 0.23,
        0.29 * k,
        puff,
        f[0] * 0.79,
        0.39 + f[1] * 0.57,
        f[2] * 0.79,
        -0.42,
      );
      if (wisp) wisp.local = own;
      for (let j = 0; j < level && k > 0.5; j++) {
        const v = 2 + dice() * 4;
        emit(
          "spark",
          x,
          y,
          z,
          0.054 + 0.07 * dice(),
          0.014,
          Weapon575.color(a,metal),
          v * f[0] + dice() - 0.5,
          v * f[1] + dice() - 0.25,
          v * f[2] + dice() - 0.5,
          4,
        );
      }
      if (level >= 2) emit("heat", x + f[0] * 0.2, y + 0.04, z + f[2] * 0.2, 0.19, 0.124, white, 0, 0.19, 0);
    }
    if (shellCount >= shells[level] || (!own && d2 > (6 + level * 5) ** 2)) return;
    const side = 1.22 + dice() * 0.94,
      big = w.cls === "shotgun",
      size = big ? 0.068 : w.cls === "pistol" ? 0.037 : 0.052;
    const port=key==="ak17mk2"?.44:.19;
    const shell = emit(
      "shell",
      x - port * f[0] + rx * 0.052,
      y - 0.025,
      z - port * f[2] + rz * 0.052,
      1.8 + dice() * 0.66,
      size,
      big ? [0.85, 0.16, 0.09] : brass,
      rx * side - f[0] * 0.8 + (a.vx || 0) * 0.16,
      1.1 + dice() * 0.9,
      rz * side - f[2] * 0.8 + (a.vz || 0) * 0.16,
      10.8,
    );
    if (shell) shell.local = own;
  }
  // All rendering raycasts preserve the gameplay ray scratch result.
  function cast(x, y, z, dx, dy, dz, len) {
    const { nx, ny, nz, t, cell } = RH;
    const d = rayWorld(x, y, z, dx, dy, dz, len);
    contact.nx = RH.nx;
    contact.ny = RH.ny;
    contact.nz = RH.nz;
    RH.nx = nx;
    RH.ny = ny;
    RH.nz = nz;
    RH.t = t;
    RH.cell = cell;
    return d;
  }
  const contact = { nx: 0, ny: 0, nz: 0 };
  function visibleCloud(view, a) {
    const dx = a.x - view[0],
      dy = a.y + 1.53 - view[1],
      dz = a.z - view[2];
    const len = Math.hypot(dx, dy, dz);
    return len < 0.1 || cast(view[0], view[1], view[2], dx / len, dy / len, dz / len, len) >= len - 0.03;
  }
  function advanceShell(p, dt) {
    const len = Math.hypot(p.vx, p.vy, p.vz) * dt;
    if (len < 0.00001) return;
    const ax = (p.vx * dt) / len,
      ay = (p.vy * dt) / len,
      az = (p.vz * dt) / len;
    const d = cast(p.x, p.y, p.z, ax, ay, az, len + 0.012);
    if (d >= len + 0.012) {
      p.x += ax * len;
      p.y += ay * len;
      p.z += az * len;
      return;
    }
    const { nx, ny, nz } = contact;
    const vn = nx * p.vx + ny * p.vy + nz * p.vz;
    if (vn >= 0 || !Number.isFinite(vn)) {
      p.t = p.life;
      return;
    }
    p.x += ax * d + nx * 0.014;
    p.y += ay * d + ny * 0.014;
    p.z += az * d + nz * 0.014;
    p.vx = 0.68 * p.vx - 1.04 * vn * nx;
    p.vy = 0.68 * p.vy - 1.04 * vn * ny;
    p.vz = 0.68 * p.vz - 1.04 * vn * nz;
    p.spin *= 0.63;
    p.bounces++;
    bounced++;
    if (
      ny > 0.6 &&
      p.local &&
      p.bounces === 1 &&
      time >= clinkAfter &&
      G.audioOn &&
      !document.hidden &&
      Snd.ctx?.state === "running" &&
      Snd.master &&
      typeof Snd.ctx.createOscillator === "function"
    ) {
      const material = gfFootMat(p);
      if (!["water", "snow", "dirt", "sand", "leaf"].includes(material)) {
        // One quiet ping on the first hard-floor bounce, rate-limited even on automatic fire.
        clinkAfter = time + 0.18;
        const f = (material === "metal" ? 3380 : 2280) + p.phase * 350;
        Snd.tn(Snd.master, "sine", f, f * 0.92, 0.079, material === "wood" ? 0.009 : 0.016, Snd.ctx.currentTime);
      }
    }
    if (ny > 0.6 && (p.bounces >= 3 || Math.abs(p.vy) < 0.45)) {
      p.stop = true;
      p.vx = p.vy = p.vz = 0;
    }
    if (p.bounces > 6) p.t = p.life;
  }
  function nearMiss(x, y, z, u, v, w) {
    const a = G.player;
    if (!enabled() || !a?.alive || G.spectating || !valid(x, y, z) || !valid(u, v, w) || time < chimes) return;
    const dx = u - x,
      dy = v - y,
      dz = w - z,
      d = dx * dx + dy * dy + dz * dz;
    if (d < 9) return;
    const h = eyeY(a),
      k = ((a.x - x) * dx + (h - y) * dy + (a.z - z) * dz) / d;
    if (k < 0.04 || k > 0.96) return;
    const px = x + dx * k,
      py = y + dy * k,
      pz = z + dz * k,
      gap = Math.hypot(px - a.x, py - h, pz - a.z);
    if (
      gap < 0.23 ||
      gap > 1.4 ||
      cast(a.x, h, a.z, (px - a.x) / gap, (py - h) / gap, (pz - a.z) / gap, gap) < gap - 0.02
    )
      return;
    chimes = time + 0.19;
    if (level >= 2) emit("heat", px, py, pz, 0.11, 0.28, white, dx * 0.18, dy * 0.18, dz * 0.18);
    if (S.near554 !== false) whizz(px - a.x, pz - a.z, a.yaw, gap);
  }
  // Synthesize a short Doppler sweep using the existing audio bus. Never queue it during suspension.
  function whizz(x, z, yaw, d) {
    const ctx = Snd.ctx;
    if (
      !G.audioOn ||
      document.hidden ||
      !ctx ||
      ctx.state !== "running" ||
      !Snd.master ||
      typeof ctx.createOscillator !== "function"
    )
      return;
    const t = ctx.currentTime,
      osc = ctx.createOscillator(),
      amp = ctx.createGain(),
      pan = ctx.createStereoPanner?.();
    osc.frequency.setValueAtTime(1800, t);
    osc.frequency.exponentialRampToValueAtTime(360, t + 0.086);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(0.042 / (1 + d), t + 0.009);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.093);
    osc.connect(amp);
    if (pan) {
      pan.pan.value = clamp((x * Math.cos(yaw) - z * Math.sin(yaw)) / d, -1, 1);
      amp.connect(pan);
      pan.connect(Snd.master);
    } else amp.connect(Snd.master);
    osc.start(t);
    osc.stop(t + 0.1);
  }
  function impact(x, y, z, nx, ny, nz, mat) {
    if (!enabled() || distance2(x, y, z) > 1600) return;
    const hard = mat === "metal",
      cold = mat === "ice" || mat === "glass",
      water = mat === "water";
    const c = hard
      ? metal
      : cold
        ? ice
        : mat === "wood"
          ? splinter
          : mat === "snow"
            ? [0.9, 0.96, 1]
            : water
              ? ice
              : mat === "leaf"
                ? [0.34, 0.55, 0.18]
                : soil;
    const amt = 1 + level + (hard ? 2 : 0);
    for (let i = 0; i < amt; i++) {
      const sp = hard ? 3 + dice() * 5 : 1 + dice() * 2.5;
      const p = emit(
        hard ? "spark" : water ? "drop" : "chip",
        x + nx * 0.035,
        y + ny * 0.035,
        z + nz * 0.035,
        hard ? 0.105 + dice() * 0.18 : 0.29 + dice() * 0.26,
        hard ? 0.019 : cold ? 0.081 : mat === "wood" ? 0.118 : 0.052,
        c,
        (nx * 0.84 + dice() - 0.5) * sp,
        (ny * 0.85 + dice() * 0.86 + 0.17) * sp,
        (nz * 0.84 + dice() - 0.5) * sp,
        water ? 13 : 9,
      );
      if (p) p.ground = ny > 0.8 ? y : floorAt(x, y, z);
    }
    if (!water && level > 0)
      emit(
        "vapor",
        x + nx * 0.05,
        y + ny * 0.04,
        z + nz * 0.05,
        0.34,
        hard ? 0.32 : 0.7,
        hard ? ash : c,
        nx * 0.47,
        ny * 0.45 + 0.43,
        nz * 0.47,
        -0.12,
      );
    if (hard && level > 1) emit("flare", x + nx * 0.06, y + ny * 0.06, z + nz * 0.06, 0.066, 0.38, metal);
  }
  function scorch(x, y, z, size) {
    if (!S.decals) return;
    const floor = floorAt(x, y, z);
    if (floor < 0 || y - floor > 1.85 || Env522.surface(x, z, floor)) return;
    emit("soot", x, floor + 0.017, z, 10, size, soot);
  }
  function blast(x, y, z, big) {
    if (!enabled() || distance2(x, y, z) > 6400) return;
    const k = big ? 1.65 : 1;
    emit("blast", x, y + 0.23, z, 0.76, k, white);
    scorch(x, y, z, 3.2 * k);
    for (let j = 0; j < 3 + 2 * level; j++) {
      const a = j * 2.4,
        r = (0.4 + dice() * 0.86) * k;
      const p = emit(
        "plume",
        x + Math.cos(a) * r,
        y + 0.18,
        z + Math.sin(a) * r,
        2.7 + 1.35 * dice(),
        (1.8 + dice()) * k,
        ash,
        Math.cos(a) * r * 0.39,
        0.6 + dice() * 0.83,
        Math.sin(a) * r * 0.39,
        -0.04,
      );
      if (p) p.ground = y - 0.05;
    }
    for (let j = 0; j < 7 + level * 7; j++) {
      const a = j * 2.4,
        r = (2 + 6 * dice()) * k;
      const p = emit(
        j % 4 ? "spark" : "chip",
        x,
        y + 0.23,
        z,
        0.55 + dice() * 1.23,
        j % 4 ? 0.026 : 0.112,
        j % 4 ? ember : ash,
        Math.sin(a) * r,
        2 + 6 * dice(),
        Math.cos(a) * r,
        10,
      );
      if (p) p.ground = floorAt(x, y, z);
    }
  }
  let veil,
    lastOpacity = -1,
    lastKind = "";
  // Keep the same inside-cloud cue across presets. Density follows gameplay cloud age and bounds.
  function insideCloud(view) {
    let opacity = 0,
      kind = "";
    if (G.state === "play")
      for (const a of FX.areas) {
        if (a.type !== "toxic" && a.type !== "smoke") continue;
        const dist = Math.hypot(view[0] - a.x, (view[1] - a.y - 1.5) / 1.4, view[2] - a.z);
        const alpha = unit((0.9 * a.r - dist) * 1.6) * unit(a.age / 0.7) * unit((a.dur - a.age) / 1.2);
        if (alpha > opacity) {
          opacity = alpha;
          kind = a.type;
        }
      }
    opacity = Math.round(opacity * 32) / 32;
    if (opacity === lastOpacity && kind === lastKind) return;
    veil = veil || $("vapor554");
    if (!veil) return;
    if (kind) veil.dataset.kind = kind;
    veil.style.opacity = String(opacity);
    lastOpacity = opacity;
    lastKind = kind;
  }
  function begin(view, asp, wind, send) {
    insideCloud(view);
    if (G.state === "menu" || G.time < lastT - 0.25 || !enabled()) {
      if (live.length || placed.size || heatCount) clear();
    }
    lastT = G.time;
    cam = view;
    aspect = asp;
    field = wind;
    sprite = send;
    level = limit();
    heatCount = 0;
    hot.fill(0);
    active = 0;
    hotBudget = 7;
    left = [55, 125, 240, 390][level];
    pixelBudget = [1.1, 2.45, 4, 6][level];
  }
  function drawSprite(id, x, y, z, w, h, c, a, yaw = cam[3], pitch = cam[4], roll = 0) {
    if (left <= 0 || a <= 0.012 || w < 0.001 || h < 0.001) return;
    const d = (cam[0] - x) ** 2 + (cam[1] - y) ** 2 + (cam[2] - z) ** 2;
    if (d > (26 + 13 * level) ** 2 || !View527.visible(x, y, z, (w + h) * 0.55)) return;
    const area = (w * h) / Math.max(0.15, d);
    if (area > pixelBudget && id !== 24 && id !== 27 && id !== 31) return;
    pixelBudget -= Math.min(1, area);
    left--;
    active++;
    sprite(id, x, y, z, w, h, c, a, yaw, pitch, roll);
  }
  // Screen-height coordinates, +Y up. Limit occlusion rays before the lens pass.
  function heat(x, y, z, r, energy) {
    if (
      level < 2 ||
      !S.post ||
      !S.heat554 ||
      heatCount >= 3 ||
      hotBudget <= 0 ||
      G.player?.scoped ||
      energy < 0.025
    )
      return;
    const dx = x - cam[0],
      dy = y - cam[1],
      dz = z - cam[2],
      sn = Math.sin(cam[3]),
      cs = Math.cos(cam[3]);
    const f = -(dx * sn + dz * cs),
      cp = Math.cos(cam[4]),
      sp = Math.sin(cam[4]),
      depth = f * cp + dy * sp;
    if (depth < 0.18 || depth > 32) return;
    const unitScale = 0.5 / (depth * Math.tan(G.vfov * 0.5)),
      u = (dx * cs - dz * sn) * unitScale,
      v = (dy * cp - f * sp) * unitScale;
    const rad = Math.min(0.33, unitScale * r);
    if (rad < 0.016 || Math.abs(u) > 0.5 * aspect + rad || Math.abs(v) > 0.5 + rad) return;
    const len = Math.hypot(dx, dy, dz);
    hotBudget--;
    if (cast(cam[0], cam[1], cam[2], dx / len, dy / len, dz / len, len) < len - 0.15) return;
    let i = heatCount++ * 4;
    hot[i] = u;
    hot[i + 1] = v;
    hot[i + 2] = rad;
    hot[i + 3] = Math.min(2.25, energy);
  }
  function area(a, k, fire, tox) {
    if (!enabled() || k <= 0 || !View527.visible(a.x, a.y + 1, a.z, a.r + 2)) return;
    if (fire) {
      if (!placed.has(a.id)) {
        if (placed.size >= 96) placed.delete(placed.values().next().value);
        placed.add(a.id);
        scorch(a.x, a.y, a.z, a.r * 1.78);
      }
      heat(a.x, a.y + 1.17, a.z, a.r, 1.46 * k);
    }
    const count = fire ? 4 + 3 * level : 5;
    for (let j = 0; j < count; j++) {
      const ang = j * 2.399 + a.id * 0.78 + time * (fire ? 0.065 : tox ? 0.31 : 0.14);
      const phase = (time * (fire ? 0.72 : 0.28) + j * 0.618) % 1;
      const rr = (0.27 + 0.65 * ((j * 0.382) % 1)) * a.r * k;
      const x = a.x + Math.cos(ang) * rr,
        z = a.z + Math.sin(ang) * rr;
      if (fire) {
        const floor = floorAt(x, a.y, z);
        if (Math.abs(floor - a.y) > 0.48) continue;
        const height = (1.35 + Math.sin(j * 3 + time * 7) * 0.34) * k;
        drawSprite(
          26,
          x,
          floor + 0.48 * height,
          z,
          0.76,
          height,
          ember,
          0.93 * k,
          cam[3],
          0,
          0.075 * Math.sin(ang + time * 6),
        );
        if (level > 0)
          drawSprite(
            32,
            x + field[1] * phase * 0.51,
            floor + 0.56 + phase * 1.96,
            z + field[2] * phase * 0.51,
            0.041,
            0.123,
            metal,
            k * (1 - phase),
            cam[3],
            cam[4],
            ang,
          );
        if (level > 1 && j % 3 === 0)
          drawSprite(
            25,
            x + phase * field[1],
            floor + 1.2 + phase * 2,
            z + phase * field[2],
            1.55,
            1.9,
            ash,
            0.39 * k * Math.sin(Math.PI * phase),
          );
      } else if (tox) {
        drawSprite(30, x, a.y + 0.49 + 0.14 * Math.sin(j + time), z, 2.37 * k, 1.21 * k, lime, 0.65 * k);
        if (level)
          drawSprite(32, x, a.y + 0.09 + phase * 1.85, z, 0.06, 0.074, lime, k * Math.sin(phase * Math.PI));
      } else {
        const y = a.y + 0.42 + phase * 2.45;
        drawSprite(
          25,
          x + field[1] * phase * 0.4,
          y,
          z + field[2] * phase * 0.4,
          2.19,
          1.95,
          puff,
          0.46 * k * Math.sin(phase * Math.PI),
        );
      }
    }
  }
  function shellMesh(b, p) {
    const s = p.size * unit((p.life - p.t) * 5),
      roll = p.stop ? 1.57 : p.angle;
    const pitch = p.stop ? 0 : time * 8 + p.phase,
      yaw = p.phase * 6.28;
    if (s < 0.001) return;
    mTRS(tmp, p.x, p.y, p.z, yaw, pitch, roll, s * 0.415, s, s * 0.415);
    if (!b.shape) {
      b.pushM(tmp, ...p.color, 0);
      return;
    }
    b.shape("cyl", tmp, ...p.color, 5);
    if (level >= 2) {
      tmp[12] -= tmp[4] * 0.43;
      tmp[13] -= tmp[5] * 0.43;
      tmp[14] -= tmp[6] * 0.43;
      for (let n = 0; n < 3; n++) {
        tmp[n] *= 1.15;
        tmp[n + 4] *= 0.17;
        tmp[n + 8] *= 1.15;
      }
      b.shape("cyl", tmp, ...rim, 5);
      if(level>2&&distance2(p.x,p.y,p.z)<16){
        for(let i=0;i<3;i++){
          tmp[12+i]-=tmp[4+i]*.52;tmp[i]*=.46;tmp[4+i]*=.25;tmp[8+i]*=.46;
        }
        b.shape("cyl",tmp,...metal,5);
      }
    }
  }
  function draw(b, p) {
    VFX559.combat(p,p.t/p.life);
    const u = p.t / p.life,
      fade = 1 - u,
      s = p.size,
      c = p.color,
      x = p.x,
      y = p.y,
      z = p.z;
    switch (p.kind) {
      case "shell":
        shellMesh(b, p);
        break;
      case "heat":
        heat(x, y, z, s, fade * 0.92);
        break;
      case "soot":
        if (S.decals) drawSprite(28, x, y, z, s, s, c, Math.min(0.77, fade * 3), 0, -Math.PI * 0.5, p.angle);
        break;
      case "plume":
        if (p.t > 0.18) {
          const h = s * (0.45 + u * 1.1);
          drawSprite(
            25,
            x,
            Math.max(y, p.ground + h * 0.38),
            z,
            h,
            h * 1.04,
            c,
            Math.min(0.76, (p.t - 0.18) * 1.5) * fade,
            cam[3],
            cam[4],
            p.phase + u * 0.52,
          );
        }
        break;
      case "blast": {
        const t = p.t;
        if (t < 0.095) drawSprite(24, x, y, z, s * 5, s * 5, white, 1 - t / 0.095, cam[3], cam[4], p.angle);
        if (t < 0.42) {
          const radius = s * (1 + 9.5 * (1 - (1 - t / 0.42) ** 2));
          drawSprite(31, x, y, z, radius, radius, metal, 0.86 * (1 - t / 0.42));
        }
        for (let j = 0; j < 2 + level; j++) {
          const a = j * 2.4 + p.angle,
            r = s * unit(t * 5),
            size = s * (1 + 2.3 * unit(t * 6)) * (1 - u * 0.34);
          drawSprite(
            27,
            x + Math.cos(a) * r,
            y + s * (0.36 + u * (1.4 + j * 0.16)),
            z + Math.sin(a) * r,
            size,
            size * 1.12,
            ember,
            fade ** 1.38,
            cam[3],
            cam[4],
            a,
          );
        }
        heat(x, y + 0.74, z, 3.24 * s, fade * 2.15);
        break;
      }
      case "chip":
        b.box(x, y, z, s * fade, s * 0.42 * fade, s * 0.26 * fade, c, 0, p.angle, p.angle * 0.53, p.phase * 6);
        break;
      case "spark":
      case "drop": {
        const vx = p.vx * Math.cos(cam[3]) - p.vz * Math.sin(cam[3]);
        const a = Math.atan2(-vx, p.vy);
        drawSprite(
          32,
          x,
          y,
          z,
          s * 1.6,
          s * (2 + Math.min(7, Math.hypot(vx, p.vy))),
          c,
          Math.sqrt(fade),
          cam[3],
          cam[4],
          a,
        );
        break;
      }
      case "flare":
        drawSprite(24, x, y, z, s, s, c, fade, cam[3], cam[4], p.angle);
        break;
      case "vapor":
        drawSprite(
          33,
          x,
          y,
          z,
          s * (0.34 + u),
          s * (0.54 + 1.2 * u),
          c,
          (p.local ? 0.24 : 0.52) * fade,
          cam[3],
          cam[4],
          p.angle + u,
        );
        break;
    }
  }
  function tick(b, dt) {
    if (!enabled() || G.state === "menu") return;
    time += dt;
    let n = 0;
    for (let i = 0; i < live.length; i++) {
      const p = live[i];
      if (
        n >= caps[level] ||
        p.t >= p.life ||
        (p.kind === "shell" && shellCount > shells[level]) ||
        (p.kind === "soot" && !S.decals)
      ) {
        release(p);
        continue;
      }
      if (!p.stop) {
        p.angle += p.spin * dt;
        p.vy -= p.gravity * dt;
        if (p.kind === "shell") advanceShell(p, dt);
        else {
          const wind = p.kind === "plume" ? 0.43 : p.kind === "vapor" ? 0.13 : 0;
          p.x += (p.vx + wind * field[1]) * dt;
          p.y += p.vy * dt;
          p.z += (p.vz + wind * field[2]) * dt;
          if (p.y < p.ground) {
            release(p);
            continue;
          }
        }
      }
      live[n++] = p;
      if (View527.visible(p.x, p.y, p.z, p.kind === "blast" ? 7 * p.size : Math.max(0.12, p.size * 1.8)))
        draw(b, p);
      p.t += dt;
    }
    live.length = n;
  }
  function mark(d) {
    const s = d.material === "glass" || d.material === "ice" ? 0.255 : d.material === "wood" ? 0.137 : 0.116;
    const angle = Math.atan2(d.nx, d.nz),
      pitch = -Math.asin(clamp(d.ny, -1, 1));
    drawSprite(
      29,
      d.x,
      d.y,
      d.z,
      s,
      s,
      d.material === "metal" ? rim : d.material === "ice" || d.material === "glass" ? ice : ash,
      unit(d.life),
      angle,
      pitch,
      d.spin,
    );
  }
  function report() {
    return {
      quality: names[level],
      enabled: enabled(),
      capacity: caps[level],
      active: live.length,
      created: made,
      free: free.length,
      shells: shellCount,
      bounces: bounced,
      submitted: active,
      dropped: lost,
      heatSources: heatCount,
      shots: flashes,
    };
  }
  return {
    range,
    heat,
    clearPath(view,x,y,z){
      const dx=x-view[0],dy=y-view[1],dz=z-view[2],d=Math.hypot(dx,dy,dz);
      return d<.12||cast(view[0],view[1],view[2],dx/d,dy/d,dz/d,d)>=d-.09;
    },
    visibleCloud,
    floorAt,
    shot,
    impact,
    nearMiss,
    blast,
    clear,
    begin,
    area,
    tick,
    mark,
    scale,
    hidden,
    hot,
    report,
    quality: () => level,
  };
})();
