// Cosmetic simulation. Never writes to ammo, player motion, damage or the gameplay RNG.
const Weapon575 = (() => {
  const id = "ak17mk2",
    cold = [0.59, 0.69, 0.73],
    white = [0.91, 1, 1];
  const pool = (n) => Array.from({ length: n }, () => ({ live: false }));
  const mags = pool(5),
    bursts = pool(3),
    lamp = { k: 0 };
  const unit = (x) => Math.min(1, Math.max(0, x));
  let actors = new WeakMap(),
    victims = new WeakMap(),
    serial = 0,
    finishCount = 0,
    dropCount = 0;
  function clear() {
    for (const p of [...mags, ...bursts]) p.live = false;
    actors = new WeakMap();
    victims = new WeakMap();
    serial = finishCount = dropCount = lamp.k = 0;
  }
  function state(a) {
    let s = actors.get(a);
    if (!s || s.seq !== a.spawnSeq) {
      s = {
        seq: a.spawnSeq,
        time: -100,
        heat: 0,
        shots: 0,
        ground: a.onGround,
        yaw0: a.yaw,
        x: 0,
        y: 0,
        pitch: 0,
        yaw: 0,
        roll: 0,
        fall: 0,
        side: 0,
        released: -1,
      };
      actors.set(a, s);
    }
    return s;
  }
  function skin(a) {
    return a?.cur === id ? Kit556.skins[Smith556.config(a, WEAPONS[id])?.cosmetic] : null;
  }
  const hot = (s) => unit(s.heat - Math.max(0, G.time - s.time) * 0.295);
  function shot(a, key) {
    if (!a || key !== id) return;
    const s = state(a);
    s.heat = unit(hot(s) + 0.126);
    s.time = G.time;
    s.shots++;
    s.side = Math.sin(s.shots * 2.41);
  }
  function inertia(a, delta) {
    const s = state(a),
      dt = Math.min(0.06, Math.max(0, delta || 0));
    const k = 1 - Math.exp(-12 * dt),
      yaw = a.yaw - s.yaw0;
    const slide = clamp((a.vx || 0) * Math.cos(a.yaw) - (a.vz || 0) * Math.sin(a.yaw), -6, 6);
    if (!s.ground && a.onGround) s.fall = Math.min(1, s.fall + 0.57);
    if (!a.onGround) s.fall = unit(-(a.vy || 0) * 0.045);
    s.ground = a.onGround;
    if (a.onGround) s.fall *= Math.exp(-12 * dt);
    const turn = S.wSway ? clamp(Math.sin(yaw) / Math.max(dt, 0.001), -5, 5) : 0;
    s.yaw0 = a.yaw;
    const recoil = unit(a.kick || 0),
      bob = S.viewBob ? Math.sin((G.vm?.bob || 0) * 2) * Math.abs(slide) : 0;
    const boost = S.gun526 ? 1 : 0;
    s.x += k * ((-0.0016 * slide + 0.0018 * turn) * boost - s.x);
    s.y += k * ((-0.026 * s.fall + 0.0008 * bob) * boost - s.y);
    s.pitch = boost * (0.036 * recoil - 0.032 * s.fall);
    s.roll = boost * (s.side * 0.027 * recoil + 0.006 * slide + 0.003 * turn);
    s.yaw = boost * (s.side * 0.021 * recoil - 0.003 * turn);
    return s;
  }
  function color(a, fallback) {
    return (S.vfx533 && S.reactive575 && Combat554.quality() > 0 && skin(a)?.light) || fallback;
  }
  function bind(a, c, anim, pov) {
    const s = state(a);
    anim.skin = Kit556.skins[c.cosmetic];
    anim.time = G.time;
    anim.aim576 = pov ? a.adsK || 0 : 0;
    anim.vapor576 = S.frost576 !== false;
    anim.heat = S.vfx533 ? hot(s) : 0;
    anim.animated = S.reactive575 && S.vfx533 && Combat554.quality() > 0 && (pov || Combat554.quality() > 1);
    anim.level = anim.animated ? Math.min(3, a.wx556?.[id] || 0) : 0;
    anim.inspect = pov && a.inspect555 != null ? Math.max(0, G.time - a.inspect555) : -1;
    if (!pov || a !== G.player || !a.alive || !anim.empty || !anim.progress) return;
    const stamp = a.reload575 || 0;
    if (
      S.vfx533 &&
      Combat554.quality() > 0 &&
      S.shell575 &&
      anim.progress >= anim.motion.release &&
      anim.motion.swap < 0.8
    )
      anim.detached = true;
    if (s.released === stamp || anim.progress < anim.motion.release) return;
    s.released = stamp;
    if (!S.vfx533 || Combat554.quality() < 1 || !S.shell575 || anim.progress > 0.64) return;
    const p = mags.find((p) => !p.live) || mags[serial++ % mags.length];
    const sn = Math.sin(a.yaw),
      cs = Math.cos(a.yaw),
      x = a.x - sn * 0.39 + 0.075 * cs,
      z = a.z - cs * 0.39 - 0.075 * sn;
    Object.assign(p, {
      live: true,
      x,
      z,
      y: eyeY(a) - 0.38,
      vy: -0.58,
      vx: -cs * 0.62 - sn * 0.28 + (a.vx || 0) * 0.35,
      vz: sn * 0.62 - cs * 0.28 + (a.vz || 0) * 0.35,
      t: 0,
      yaw: a.yaw,
      roll: -0.17,
      id: c.mag || "factory",
      frost:!!anim.skin?.frost,
      bounce: 0,
    });
    dropCount++;
  }
  // Confirmed kills only. Keep the spectacle local to the shooter and out of hidden spaces.
  function elimination(a, v, key) {
    if (
      key !== id ||
      !a ||
      !v ||
      a === v ||
      a !== G.player ||
      (victims.get(v) === v.spawnSeq && victims.has(v))
    )
      return;
    victims.set(v, v.spawnSeq);
    const skin = Kit556.skins[Smith556.config(a, WEAPONS[id])?.cosmetic];
    if (!skin || !S.finisher575 || !S.vfx533 || Combat554.hidden(v) || Combat554.quality() === 0) return;
    if (Math.hypot(v.x - a.x, v.z - a.z) > 36) return;
    const p = bursts.find((p) => !p.live) || bursts[serial++ % bursts.length];
    const big = (a.wx556?.[id] || 1) % 3 === 0;
    Object.assign(p, {
      live: true,
      x: v.x,
      y: v.y + 0.08,
      z: v.z,
      light: skin.light,
      t: 0,
      big,
      life: big ? 1.24 : 0.49,
    });
    if (big) finishCount++;
  }
  function magazine(p, dt, b) {
    p.t += dt;
    if (p.t >= 3.4 || !S.shell575 || !S.vfx533 || Combat554.quality() === 0) {
      p.live = false;
      return;
    }
    for (let left = dt; left > 0 && p.bounce < 3; left -= 0.016) {
      const d = Math.min(left, 0.016),
        x = p.x + d * p.vx,
        z = p.z + d * p.vz;
      let floor = Combat554.floorAt(x, p.y, z);
      if (floor < 0 || floor > p.y + 0.08) {
        p.vx *= -0.21;
        p.vz *= -0.21;
        floor = Combat554.floorAt(p.x, p.y, p.z);
      } else {
        p.x = x;
        p.z = z;
      }
      p.vy -= d * 10.9;
      p.y += d * p.vy;
      p.yaw += d * (3 - p.bounce);
      p.roll = Math.max(-1.57, p.roll - 5.5 * d);
      if (floor >= 0 && p.y < floor + (p.id === "drum" ? 0.067 : 0.023)) {
        p.y = floor + (p.id === "drum" ? 0.067 : 0.023);
        p.vy *= -0.29;
        p.vx *= 0.42;
        p.vz *= 0.42;
        p.roll = -1.57;
        p.bounce++;
      }
    }
    const k = unit((3.4 - p.t) * 3);
    if (!Renderer.drop575?.(p, k))
      b.box(p.x, p.y, p.z, 0.043 * k, 0.164 * k, 0.071 * k, [0.09, 0.12, 0.16], 0, p.yaw, 0, p.roll);
  }
  function world(b, view, dt, sprite) {
    lamp.k = 0;
    if (G.state === "menu") return;
    for (const p of mags) if (p.live) magazine(p, dt, b);
    const q = Combat554.quality();
    for (const p of bursts)
      if (p.live) {
        p.t += dt;
        const u = p.t / p.life;
        if (u >= 1 || !q || !S.vfx533 || !S.finisher575) {
          p.live = false;
          continue;
        }
        const { x, y, z, light, big } = p;
        if (!View527.visible(x, y + 0.7, z, 2) || !Combat554.clearPath(view, x, y + 0.83, z)) continue;
        const strength = Math.sin(Math.PI * Math.sqrt(u)),
          r = (big ? 1.45 : 0.65) * Math.sqrt(u);
        sprite(43, x, y, z, r * 2, r * 2, light, strength * 0.83, 0, -Math.PI / 2, u);
        sprite(40, x, y + 0.78, z, 1.25, 1.55, light, strength * 0.48);
        if (big) {
          sprite(42, x, y + 0.012, z, 2.38, 2.38, light, strength * 0.88, 0, -Math.PI / 2, -u);
          sprite(44, x, y + 1, z, 0.62, 2.9, light, strength * 0.65);
          const core = unit(1 - (u - 0.33) * 4.2) * strength;
          sprite(48, x, y + 0.92, z, 0.51 * core, 0.95 * core, light, core, view[3], view[4], u * 0.62);
          if (q > 1)
            for (let j = 0; j < 6; j++) {
              const az = (j * Math.PI) / 3 + u * 2.32;
              sprite(
                49,
                x + Math.cos(az) * 0.69,
                y + 0.91 + u * 0.28,
                z + Math.sin(az) * 0.69,
                0.25,
                0.27,
                light,
                strength * 0.86,
              );
            }
          if (q > 1) Object.assign(lamp, { x, y: y + 0.76, z, color: light, k: strength * 2.1 });
        }
        const n = big ? 4 + q * 3 : 3 + q;
        for (let i = 0; i < n; i++) {
          const h = i * 2.4 + u * 1.5,
            dist = r * (0.47 + 0.21 * (i % 3));
          const height = (big ? 1.97 : 1.03) * strength * (0.45 + (i % 4) * 0.21);
          const s = (big ? 0.125 : 0.073) * strength;
          const px = x + Math.cos(h) * dist,
            py = y + height,
            pz = z + Math.sin(h) * dist;
          sprite(
            48,
            px,
            py,
            pz,
            s,
            s * 1.94,
            i % 4 === 1 ? white : light,
            0.92 * strength,
            view[3],
            view[4],
            h + u * 4,
          );
          if (big && q > 1 && i % 3 === 0) sprite(40, px, py, pz, s * 2.65, s * 2.65, light, 0.48 * strength);
        }
      }
    const a = G.player;
    if (G.state === "play" && q > 1 && a?.alive && a.cur === id && S.vfx533 && !a.ads && !a.scoped) {
      const h = hot(state(a));
      if (h > 0.42) {
        const m = muzzlePos(a);
        Combat554.heat(m[0], m[1] + 0.048, m[2], 0.082, 0.18 * h);
      }
    }
  }
  function view(b, base, a, w, ads) {
    if (a.cur !== id || !S.vfx533 || !Arms555.enabled(a, w) || ads > 0.64) return;
    const q = Combat554.quality();
    if (q === 0) return;
    const s = state(a),
      h = hot(s);
    const frost=skin(a)?.frost;
    const fallback=frost && !Renderer.readyAK565?.() && S.reactive575 && S.frost576!==false;
    if (!fallback && h < 0.001 && !a.reloadT && a.inspect555 == null) return;
    const z = -Arms555.modelOf(a).muzzle,
      y = Renderer.readyAK565?.() ? 0.002 : 0.035;
    const c = S.reactive575 && skin(a),
      at = Math.max(0, G.time - s.time);
    const fx = (kind, x, dy, dz, width, height, rgb, alpha, roll = 0) => {
      if (alpha > 0.01)
        part(
          b,
          base,
          0,
          0,
          0,
          0,
          x,
          y + dy,
          z + dz,
          width,
          height,
          0.002,
          rgb,
          -kind - 0.95 * unit(alpha * (1 - ads)),
          roll,
        );
    };
    if(fallback){
      const mag=a.reloadT>0 ? Kit556.motion(1-a.reloadT/(a.reloadDur||1),false,Arms555.mod(a)?.mag) : null;
      for(const [x,dy,dz] of [[-.022,.06,-.365],[.015,.082,-.119],[-.022,.067,.182],[-.029+(mag?.x||0),-.135+(mag?.y||0),-.179+(mag?.z||0)]]){
        const u=(G.time*.47+dz*5+2)%1;
        fx(46,x+.026*Math.sin(6*u+dz*41),dy-y+.08*u,dz-z,.09+.05*u,.128+.064*u,cold,.33*Math.sin(Math.PI*u),.3*Math.sin(6*u));
      }
    }
    if (at < 0.095)
      fx(40, 0, 0, -0.02, 0.39, 0.32, c?.light || [1, 0.54, 0.25], 0.59 * (1 - at / 0.095) * Arms555.power(a));
    if (h > 0.27) {
      fx(40, 0, 0, 0.036, 0.18, 0.14, c?.light || [1, 0.34, 0.09], (h - 0.27) * 0.5);
      for (let i = 0; i < Math.min(2, q); i++) {
        const u = (G.time * 1.43 + 0.5 * i) % 1;
        fx(
          46,
          0.022 * Math.sin(7 * u + i),
          0.031 + u * 0.18,
          -0.014 - 0.103 * u,
          0.082 + u * 0.086,
          0.136 + 0.18 * u,
          cold,
          Math.sin(u * Math.PI) * 0.44 * (h - 0.27),
          Math.sin(u * 5 + i) * 0.24,
        );
      }
    }
    if(frost)return;
    // Small arcing discharge on the left side of the prism. No screen-space overlay.
    if (c && q >= 2 && (a.inspect555 != null || a.reloadT > 0 || at < 0.16)) {
      const t = G.time,
        wave =
          at < 0.16
            ? 1 - at / 0.16
            : a.reloadT
              ? Math.sin(Math.PI * unit(a.reloadT / (a.reloadDur || 1)))
              : Math.sin(Math.PI * unit((t - a.inspect555) / 3.25));
      if (wave > 0.04)
        for (const dir of [-1, 1]) {
          let old = 0;
          for (let i = 1; i <= 5; i++) {
            const dx = 0.013,
              dy = i === 5 ? 0 : 0.008 * Math.sin(57 * t + i * 9 + dir * 4);
            const sz = Math.hypot(dx, dy - old);
            const midZ = -0.104 + dir * dx * (i - 0.5),
              midY = -0.002 + (dy + old) * 0.5;
            part(
              b,
              base,
              -0.049,
              midY,
              midZ,
              -Math.atan2(dy - old, dir * dx),
              0,
              0,
              0,
              0.0011 * wave,
              0.0012 * wave,
              sz,
              c.light,
              4,
            );
            old = dy;
          }
        }
    }
    if (c && q >= 2 && a.inspect555 != null) {
      const u = (G.time - a.inspect555) / 3.25;
      const pulse = Math.sin(Math.PI * unit(u)) ** 2;
      for (let j = 0; j < 6; j++) {
        const r = G.time * 3 + (j * Math.PI) / 3;
        fx(
          49,
          0.084 * Math.sin(r),
          0.018 + 0.098 * Math.cos(r),
          -0.118 - z,
          0.024,
          0.046,
          c.light,
          0.81 * pulse,
          r,
        );
      }
    }
  }
  function report() {
    const a = G.player,
      s = a && actors.get(a);
    return {
      skin: skin(a)?.name || null,
      heat: s ? +hot(s).toFixed(3) : 0,
      kills: a?.wx556?.[id] || 0,
      drops: dropCount,
      finishers: finishCount,
      magazines: mags.filter((p) => p.live).length,
      effects: bursts.filter((p) => p.live).length,
    };
  }
  return { shot, bind, color, elimination, clear, inertia, world, view, report, lamp };
})();
