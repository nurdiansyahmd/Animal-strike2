// Animal Strike 5.34–5.39. Visibility is presentation-only.
// Build from finalized geometry (including Prop Hunt and library additions).
// Never derive gameplay geometry or a remote player's visibility from these lists.
const Cull539 = (() => {
  const stride = 20,
    tile = 8;
  const planes = Array.from({ length: 6 }, () => new Float64Array(4));
  let x = 0,
    y = 0,
    z = 0,
    enabled = false,
    pressure = 0,
    px = 1,
    scene = null;
  const stats = {};
  const special = new WeakMap();
  const state = { override: null, pose: null, last: [], tick: null, running: false, stop: false };
  function reset(mode) {
    Object.assign(stats, {
      mode,
      staticTotal: 0,
      staticDrawn: 0,
      staticSkipped: 0,
      percent: 0,
      chunks: 0,
      drawnChunks: 0,
      outside: 0,
      distance: 0,
      blocked: 0,
      portals: 0,
      gateCount: 0,
      portalChecks: 0,
      shadowSkipped: 0,
      shadowDrawn: 0,
      particles: 0,
      lights: 0,
      meshes: 0,
      meshesSkipped: 0,
      updates: 0,
      cpuMs: 0,
      pressure: 0,
      portalReused: 0,
      source: "grid",
    });
  }
  reset("off");
  // Inward facing unit plane, in coordinates relative to the eye.
  function plane(i, a, b, c, d) {
    const v = planes[i],
      k = 1 / Math.hypot(a, b, c);
    v[0] = a * k;
    v[1] = b * k;
    v[2] = c * k;
    v[3] = d * k;
  }
  function camera(cam, aspect, vf, far) {
    [x, y, z] = cam;
    const sy = Math.sin(cam[3]),
      cy = Math.cos(cam[3]),
      sp = Math.sin(cam[4]),
      cp = Math.cos(cam[4]),
      sr = Math.sin(cam[5] || 0),
      cr = Math.cos(cam[5] || 0);
    const f0 = -sy * cp,
      f1 = sp,
      f2 = -cy * cp;
    const r0 = cy * cr + sy * sp * sr,
      r1 = cp * sr,
      r2 = -sy * cr + cy * sp * sr;
    const u0 = -cy * sr + sy * sp * cr,
      u1 = cp * cr,
      u2 = sy * sr + cy * sp * cr;
    const h = Math.tan(vf * 0.5),
      w = h * aspect;
    plane(0, -f0, -f1, -f2, far);
    plane(1, f0, f1, f2, 0);
    plane(2, w * f0 + r0, w * f1 + r1, w * f2 + r2, 0);
    plane(3, w * f0 - r0, w * f1 - r1, w * f2 - r2, 0);
    plane(4, h * f0 + u0, h * f1 + u1, h * f2 + u2, 0);
    plane(5, h * f0 - u0, h * f1 - u1, h * f2 - u2, 0);
  }
  // Return 1 for far clip, 2 for a different separating plane and 0 for possible overlap.
  function outside(cx, cy, cz, ex, ey, ez, pad) {
    const dx = cx - x,
      dy = cy - y,
      dz = cz - z;
    for (let j = 0; j < 6; j++) {
      const p = planes[j];
      if (
        p[0] * dx +
          p[1] * dy +
          p[2] * dz +
          p[3] +
          Math.abs(p[0]) * ex +
          Math.abs(p[1]) * ey +
          Math.abs(p[2]) * ez <
        -pad
      )
        return j ? 2 : 1;
    }
    return 0;
  }
  function bucket(cache, cx, cy, cz, ex, ey, ez) {
    // Isolate spanning slabs, tall walls and trim so a wide floor never pins a street to the camera.
    const band = ex > 4 || ez > 4 ? "wide" : ey > 2 ? "tall" : Math.floor(cy / 5);
    const key = Math.floor(cx / tile) + "/" + Math.floor(cz / tile) + "/" + band;
    let b = cache.get(key);
    if (!b) {
      b = {
        n: 0,
        lo: Infinity,
        hi: -Infinity,
        left: Infinity,
        right: -Infinity,
        front: Infinity,
        back: -Infinity,
        show: true,
        sun: false,
      };
      cache.set(key, b);
    }
    b.lo = Math.min(b.lo, cy - ey);
    b.hi = Math.max(b.hi, cy + ey);
    b.left = Math.min(b.left, cx - ex);
    b.right = Math.max(b.right, cx + ex);
    b.front = Math.min(b.front, cz - ez);
    b.back = Math.max(b.back, cz + ez);
    b.n++;
    return b;
  }
  function finish(cache) {
    const list = Array.from(cache.values());
    for (const b of list) {
      b.x = (b.right + b.left) * 0.5;
      b.y = (b.hi + b.lo) * 0.5;
      b.z = (b.front + b.back) * 0.5;
      b.ex = (b.right - b.left) * 0.5;
      b.ey = (b.hi - b.lo) * 0.5;
      b.ez = (b.back - b.front) * 0.5;
    }
    return list;
  }
  function bounds(b, pad) {
    return outside(b.x, b.y, b.z, b.ex, b.ey, b.ez, pad);
  }
  function section(lines, cut, start, end, lo, hi) {
    let spans = lines.get(cut);
    if (!spans) {
      spans = [];
      lines.set(cut, spans);
    }
    spans.push({ cut, start, end, lo, hi });
  }
  function spans(lines) {
    const result = [];
    for (const row of lines.values()) {
      row.sort((a, b) => a.start - b.start);
      let prev;
      for (const s of row) {
        if (prev && s.start === prev.end && prev.lo === s.lo && prev.hi === s.hi) prev.end = s.end;
        else {
          prev = s;
          result.push(s);
        }
      }
    }
    return result;
  }
  function build(layer, rise, imported) {
    const cache = new Map(),
      a = layer.data.slice(0, layer.n * stride),
      runs = [],
      rows = new Map(),
      cols = new Map();
    let floor = -10,
      last = null;
    for (let i = 0; i < a.length; i += stride) {
      const cx = a[i + 12],
        cy = a[i + 13],
        cz = a[i + 14];
      const ex = (Math.abs(a[i]) + Math.abs(a[i + 4]) + Math.abs(a[i + 8])) * 0.5;
      const ey = (Math.abs(a[i + 1]) + Math.abs(a[i + 5]) + Math.abs(a[i + 9])) * 0.5;
      const ez = (Math.abs(a[i + 2]) + Math.abs(a[i + 6]) + Math.abs(a[i + 10])) * 0.5;
      const b = bucket(cache, cx, cy, cz, ex, ey, ez);
      floor = Math.min(floor, cy - ey - 2);
      // Preserve the order of the original instances, including coplanar trim.
      if (!last || last.b !== b) {
        last = { b, start: i, end: i };
        runs.push(last);
      }
      last.end = i + stride;
      // Only solid, opaque wall volumes. Exclude visual GLB collision proxies, glass,
      // destructibles, thin partitions and all rotated geometry.
      if (imported || a[i + 1] || a[i + 2] || a[i + 4] || a[i + 6] || a[i + 8] || a[i + 9]) continue;
      const cell = Math.floor(cz / CS) * W.w + Math.floor(cx / CS);
      if (
        W.themeKey === "icerush"
          ? Math.abs(a[i + 19] - 1.8) > 0.0001 || cy - ey > -4.99 || ex < 0.99 || ez < 0.99
          : rise
          ? Math.abs(a[i + 19] - 2.2) > 0.0001 || cy - ey > -4.99 || ex < 0.99 || ez < 0.99
          : W.ch[cell] !== "#" || ex !== CS / 2 || ez !== CS / 2 || cy !== WALL_H / 2 || ey !== cy
      )
        continue;
      section(rows, cz, cx - ex, cx + ex, cy - ey, cy + ey);
      section(cols, cx, cz - ez, cz + ez, cy - ey, cy + ey);
    }
    for (const r of runs) r.data = a.subarray(r.start, r.end);
    const sides = [spans(cols), spans(rows)];
    if (rise)
      for (const gate of Rise524.movers) {
        if (gate.kind !== "gate") continue;
        const base = Rise524.at(gate.x, gate.z);
        // Inner rectangle of the rendered metal plate. A broken or open gate is a portal.
        sides[0].push({
          gate,
          cut: gate.x,
          start: gate.z - 1.97,
          end: gate.z + 1.97,
          lo: base + 0.02,
          hi: base + 3.43,
        });
      }
    return {
      list: finish(cache),
      runs,
      sides,
      layer,
      floor,
      n: layer.n,
      imported,
      dirtySun: true,
      epoch: 0,
      gates: sides[0].filter((w) => w.gate),
    };
  }
  function capture() {
    const def = MAPS[G.mapIdx]?.name === W.mapName ? MAPS[G.mapIdx] : MAPS.find((m) => m.name === W.mapName);
    scene = build(Renderer.layers.static, Rise524.active(), !!(def?.visualGLB || def?.blender || def?.oceanliner));
  }
  // Portals are open intervals between wall spans. For each axis subtract only
  // slope intervals blocked for the full projected height of the target.
  // Keep separate windows through successive streets. Overflow always fails open.
  const windows = new Float64Array(24);
  const bands = [[], [], [], []];
  function prepare(s) {
    // Entity rotation, ADS, roll and zoom affect the frustum but not the open
    // intervals from the same eye position. A gate change invalidates this frame.
    let mask = 0;
    for (let i = 0; i < s.gates.length; i++) {
      const g = s.gates[i].gate;
      if (g.closed && g.hp > 0) {
        mask |= 1 << i;
        stats.gateCount++;
      }
    }
    if (s.epoch && s.cx === x && s.cy === y && s.cz === z && s.mask === mask) return;
    s.cx = x;
    s.cy = y;
    s.cz = z;
    s.mask = mask;
    s.epoch++;
    for (const a of bands) a.length = 0;
    for (let axis = 0; axis < 2; axis++) {
      const eye = axis ? z : x,
        across = axis ? x : z;
      for (const wall of s.sides[axis]) {
        if (wall.gate) {
          if (!wall.gate.closed || !(wall.gate.hp > 0)) continue;
        }
        const delta = wall.cut - eye,
          d = Math.abs(delta);
        if (d < 0.25) continue;
        wall.d = d;
        wall.a = (wall.start + 0.035 - across) / d;
        wall.b = (wall.end - 0.035 - across) / d;
        if (wall.b <= wall.a) continue;
        bands[axis * 2 + (delta < 0 ? 1 : 0)].push(wall);
      }
    }
  }
  function through(b, axis) {
    const along = axis ? b.z - z : b.x - x,
      across = axis ? b.x - x : b.z - z;
    const half = (axis ? b.ez : b.ex) + 0.11,
      wide = (axis ? b.ex : b.ez) + 0.11;
    const near = Math.abs(along) - half,
      far = near + 2 * half;
    if (near < 0.5) return 0;
    const min = across - wide,
      max = across + wide;
    const left = min / (min < 0 ? near : far),
      right = max / (max > 0 ? near : far);
    windows[0] = left;
    windows[1] = right;
    const bottom = b.lo - y - 0.11,
      top = b.hi - y + 0.11;
    const low = bottom / (bottom < 0 ? near : far),
      high = top / (top > 0 ? near : far);
    let len = 2;
    const list = bands[axis * 2 + (along < 0 ? 1 : 0)];
    for (let i = 0; i < list.length; i++) {
      const w = list[i];
      if (
        w.d >= near ||
        w.b <= left ||
        w.a >= right ||
        y + low * w.d <= w.lo + 0.02 ||
        y + high * w.d >= w.hi - 0.02
      )
        continue;
      if (w.a <= left && w.b >= right) return w.gate ? 2 : 1;
      for (let j = len - 2; j >= 0; j -= 2) {
        const l = windows[j],
          h = windows[j + 1];
        if (w.b <= l || w.a >= h) continue;
        if (w.a <= l && w.b >= h) {
          len -= 2;
          windows[j] = windows[len];
          windows[j + 1] = windows[len + 1];
        } else if (w.a <= l) windows[j] = w.b;
        else if (w.b >= h) windows[j + 1] = w.a;
        else {
          if (len >= windows.length) return 0;
          windows[j + 1] = w.a;
          windows[len++] = w.b;
          windows[len++] = h;
        }
      }
      if (!len) return 2;
    }
    return 0;
  }
  function occluded(b) {
    stats.portalChecks++;
    const a = Math.abs(b.x - x) > Math.abs(b.z - z) ? 0 : 1;
    return through(b, a) || through(b, 1 - a);
  }
  function shadow(b, dir, floor) {
    if (!dir || dir[1] < 0.04) return true;
    // Receiver volume swept along the light ray, padded for PCF filtering.
    const t = (0.5 * Math.max(0, b.hi - floor)) / dir[1],
      sx = -dir[0] * t,
      sy = -dir[1] * t,
      sz = -dir[2] * t;
    return !outside(
      b.x + sx,
      b.y + sy,
      b.z + sz,
      b.ex + Math.abs(sx),
      b.ey + Math.abs(sy),
      b.ez + Math.abs(sz),
      2.5,
    );
  }
  function compact(s, out, key) {
    while (out.cap < s.n) out.grow();
    let i = 0;
    for (const run of s.runs)
      if (run.b[key]) {
        out.data.set(run.data, i);
        i += run.data.length;
      }
    out.n = i / stride;
  }
  function begin(cam, aspect, vf, far, dir, height) {
    const mode = state.override || S.cull539 || "adaptive";
    reset(mode);
    enabled = mode !== "off";
    const s = scene;
    if (!s || s.layer !== Renderer.layers.static) {
      enabled = false;
      return;
    }
    const start = performance.now();
    pressure = mode === "adaptive" ? Perf517.step() : 0;
    stats.pressure = pressure;
    px = height / (2 * Math.tan(vf / 2));
    camera(cam, aspect, vf, far);
    const full = enabled && mode !== "basic" && !s.imported;
    if (full) prepare(s);
    const sun = Renderer.layers.sun539;
    const quality = Perf517.shadows();
    // A fixed shadow map must contain the whole static set, including geometry
    // behind the eye. The 4K preset keeps the original path to bound memory.
    const cache = !!(
      sun &&
      Renderer.cache541 &&
      S.cache541 !== false &&
      !W.theme?.indoor &&
      (quality === "medium" || quality === "high") &&
      s.n > 0
    );
    const cast = sun && (enabled || cache) && !W.theme?.indoor && quality !== "off";
    if (sun) sun.cache541 = cache;
    if (sun) sun.active539 = !!cast;
    let changed = false,
      changedSun = s.dirtySun;
    stats.chunks = s.list.length;
    stats.staticTotal = s.n;
    for (const b of s.list) {
      // Keep a safety margin at the edge when turning. Performance mode
      // narrows the excess padding, never the actual visible frustum.
      const miss = enabled ? bounds(b, b.show ? Math.max(0.33, 0.65 - pressure * 0.08) : 0.27) : 0;
      let hide = 0;
      if (!miss && full) {
        if (b.epoch === s.epoch) stats.portalReused++;
        else {
          b.epoch = s.epoch;
          b.occluder = occluded(b);
        }
        hide = b.occluder;
      }
      const keep = !(miss || hide);
      if (keep !== b.show) {
        changed = true;
        b.show = keep;
      }
      if (keep) {
        stats.drawnChunks++;
        stats.staticDrawn += b.n;
      } else if (miss === 1) stats.distance += b.n;
      else if (miss) stats.outside += b.n;
      else if (hide === 1) stats.blocked += b.n;
      else stats.portals += b.n;
      if (cast) {
        const use = cache || keep || shadow(b, dir, s.floor);
        if (use !== b.sun) {
          changedSun = true;
          b.sun = use;
        }
        if (use) stats.shadowDrawn += b.n;
        else stats.shadowSkipped += b.n;
      }
    }
    if (changed) {
      compact(s, s.layer, "show");
      Renderer.commitStatic();
      stats.updates++;
    }
    if (cast && changedSun) {
      compact(s, sun, "sun");
      sun.rev = (sun.rev || 0) + 1;
      s.dirtySun = false;
      sun.sync();
      sun.mesh.visible = false;
      stats.updates++;
    }
    stats.staticSkipped = s.n - stats.staticDrawn;
    stats.percent = s.n ? Math.round((stats.staticSkipped * 1000) / s.n) / 10 : 0;
    stats.cpuMs = +(performance.now() - start).toFixed(3);
  }
  function effect(cx, cy, cz, r, small = false) {
    if (!enabled || (cx - x) ** 2 + (cy - y) ** 2 + (cz - z) ** 2 < 10) return true;
    const tooSmall =
      small &&
      pressure >= 1 &&
      2 * r * px <
        (0.35 + 0.15 * pressure) *
          Math.max(0, (cx - x) * planes[1][0] + (cy - y) * planes[1][1] + (cz - z) * planes[1][2] - r);
    if (!tooSmall && !outside(cx, cy, cz, r, r, r, 0.32)) return true;
    stats.particles++;
    return false;
  }
  function light(cx, cy, cz, r) {
    if (!enabled || !outside(cx, cy, cz, r, r, r, 0.85)) return true;
    stats.lights++;
    return false;
  }
  // Feedworks and Oceanliner have their own static meshes. Never occlude them
  // using the navigation grid. Exclude moving, skinned and displaced surfaces.
  function external(T, renderer, root, world, cam) {
    stats.source = "mesh";
    if (!enabled) {
      renderer.render(world, cam);
      return;
    }
    let groups = special.get(root);
    if (!groups) {
      root.updateWorldMatrix(true, true);
      const cache = new Map(),
        box = new T.Box3();
      root.traverse((o) => {
        if (
          !o.isMesh ||
          o.children.length ||
          o.isSkinnedMesh ||
          o.isInstancedMesh ||
          o.morphTargetInfluences ||
          o.material?.isShaderMaterial ||
          !o.frustumCulled ||
          !o.geometry
        )
          return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        if (box.isEmpty()) return;
        const a = box.min,
          b = box.max;
        const g = bucket(
          cache,
          (a.x + b.x) / 2,
          (a.y + b.y) / 2,
          (a.z + b.z) / 2,
          (b.x - a.x) / 2,
          (b.y - a.y) / 2,
          (b.z - a.z) / 2,
        );
        (g.items ??= []).push(o);
      });
      groups = finish(cache);
      special.set(root, groups);
    }
    const hidden = [];
    try {
      for (const g of groups) {
        stats.meshes += g.n;
        if (!bounds(g, 0.55)) continue;
        for (const o of g.items)
          if (o.visible) {
            o.visible = false;
            hidden.push(o);
          }
      }
      stats.meshesSkipped = hidden.length;
      renderer.render(world, cam);
    } finally {
      for (const o of hidden) o.visible = true;
    }
  }
  function report() {
    return { ...stats };
  }
  return { capture, begin, light, effect, external, report, state };
})();
