// 5.40–5.49 Frame measurements are CPU elapsed times. Rendering includes driver
// submission/waits. Only a completed WebGL timer query represents GPU time.
const Perf549 = (() => {
  const names = ["simulation", "bots", "network", "scene", "submit", "hud", "frame"];
  const frame = new Float64Array(names.length),
    history = names.map(() => new Float32Array(180));
  let cursor = 0,
    count = 0,
    quality = 0,
    cool = 0,
    slow = 0,
    good = 0,
    limiter = "warming",
    staticSaved = 0;
  let metrics,
    radarDue = 0,
    statusDue = 0,
    slotsDue = 0,
    player = null;
  function reset() {
    metrics = {
      cacheHits: 0,
      cacheBuilds: 0,
      cacheBypass: 0,
      searches: 0,
      queued: 0,
      completed: 0,
      expired: 0,
      fallback: 0,
      scans: 0,
      postponed: 0,
      binarySent: 0,
      binaryReceived: 0,
      bytesOut: 0,
      radarDraws: 0,
      sparse: 0,
      lightRejects: 0,
      gpuMs: null,
    };
    cursor = count = quality = cool = slow = good = 0;
    limiter = "warming";
    frame.fill(0);
    player = null;
    radarDue = statusDue = slotsDue = 0;
  }
  reset();
  function add(i, start) {
    frame[i] += performance.now() - start;
  }
  function end(start) {
    frame[6] += performance.now() - start;
    for (let j = 0; j < names.length; j++) history[j][cursor] = frame[j];
    cursor = (cursor + 1) % 180;
    count = Math.min(180, count + 1);
    frame.fill(0);
  }
  function average(i, n) {
    let total = 0;
    for (let k = 0; k < n; k++) total += history[i][(cursor + 179 - k) % 180];
    return total / (n || 1);
  }
  function report() {
    const ms = {};
    for (let i = 0; i < names.length; i++) ms[names[i]] = +average(i, count).toFixed(3);
    return {
      frames: count,
      cpuAvgMs: ms,
      ...metrics,
      stage: stage(),
      pressureHint: limiter,
      mergedFloorBoxes: staticSaved,
      worker: Jobs547.status(),
      navBuffers: Nav547.allocations(),
    };
  }
  // Slow windows must repeat. At least four good seconds between recovery steps.
  function adapt(seconds, p95, budget) {
    if (!S.autoPerf || S.balance549 === false) {
      quality = slow = good = 0;
      limiter = "manual";
      return;
    }
    if (count < 8 || document.hidden) return;
    const n = Math.min(32, count);
    const busy = average(0, n) + average(5, n) + average(3, n);
    limiter =
      p95 <= budget * 1.12
        ? "steady"
        : busy > budget * 0.56
          ? "CPU"
          : metrics.gpuMs > budget * 0.82
            ? "GPU"
            : "render / pacing";
    cool = Math.max(0, cool - seconds);
    slow = p95 > budget * 1.24 ? slow + seconds : 0;
    good = p95 < budget * 1.09 ? good + seconds : 0;
    if (!cool && slow >= 1.5 && quality < 2) {
      quality++;
      cool = 2;
      slow = good = 0;
    } else if (!cool && good >= 4 && quality > 0) {
      quality--;
      cool = 4;
      slow = good = 0;
    }
  }
  function stage() {
    return !S.autoPerf || S.balance549 === false || G.state !== "play"
      ? 0
      : Math.max(quality, Math.min(2, Perf517.step()));
  }
  // Samples are read asynchronously. Do not stall the CPU to wait for a timestamp.
  let gl,
    ext,
    query = null,
    owner = null,
    current = false,
    wait = 0;
  function gpuStart(ctx) {
    if (ctx !== gl || ctx?.isContextLost?.()) {
      if (query && gl && !gl.isContextLost()) gl.deleteQuery(query);
      gl = ctx?.isContextLost?.() ? null : ctx;
      query = owner = null;
      wait = 0;
      metrics.gpuMs = null;
      ext = gl?.getExtension?.("EXT_disjoint_timer_query_webgl2");
    }
    if (!ext) return;
    if (query) {
      const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT);
      if (disjoint || gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
        if (owner === metrics)
          metrics.gpuMs = disjoint ? null : +(gl.getQueryParameter(query, gl.QUERY_RESULT) * 1e-6).toFixed(2);
        gl.deleteQuery(query);
        query = null;
      }
    }
    if (query || --wait > 0 || gl.getQuery(ext.TIME_ELAPSED_EXT, gl.CURRENT_QUERY)) return;
    query = gl.createQuery();
    if (query) {
      owner = metrics;
      gl.beginQuery(ext.TIME_ELAPSED_EXT, query);
      current = true;
      wait = 30;
    }
  }
  function gpuEnd() {
    if (current) {
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      current = false;
    }
  }
  function shadow(mode) {
    metrics[mode === "hit" ? "cacheHits" : mode === "build" ? "cacheBuilds" : "cacheBypass"]++;
  }
  function hud(p, now) {
    if (player !== p) {
      player = p;
      radarDue = statusDue = slotsDue = 0;
    }
    if (S.hud545 === false) {
      metrics.radarDraws++;
      return 7;
    }
    let flags = 0;
    if (now >= radarDue) {
      const step = 1000 / (stage() >= 1 ? 20 : 30);
      radarDue = now + step - Math.min(Math.max(0, now - radarDue), step * 0.45);
      flags |= 1;
      metrics.radarDraws++;
    }
    if (now >= statusDue) {
      statusDue = now + 500;
      flags |= 2;
    }
    if (now >= slotsDue || p.cur !== lastWeapon || slotsMode !== G.mode) {
      slotsDue = now + 100;
      lastWeapon = p.cur;
      slotsMode = G.mode;
      flags |= 4;
    }
    return flags;
  }
  let lastWeapon, slotsMode;
  function rank(list, p) {
    let place = 1,
      prior = true;
    for (const a of list) {
      if (a === p) {
        prior = false;
        continue;
      }
      if (!a.clone && (a.kills > p.kills || (a.kills === p.kills && prior))) place++;
    }
    return p.clone ? 0 : place;
  }
  // Stagger perception only. The fixed tick still advances combat and motion.
  let allowance = 0;
  function aiTick() {
    allowance = Math.max(2, Math.ceil(G.actors.length / (stage() === 2 ? 7 : 5)));
  }
  function scan(b, ai) {
    if (S.bot546 === false || ai.target || ai.scanT <= -0.05) {
      metrics.scans++;
      return true;
    }
    if (allowance > 0) {
      allowance--;
      metrics.scans++;
      return true;
    }
    metrics.postponed++;
    return false;
  }
  function interval(b, ai) {
    const normal = 0.1 + Math.random() * 0.1;
    if (S.bot546 === false || ai.target || !stage() || G.mode === "bomb") return normal;
    for (const a of G.actors) {
      if (
        a !== b &&
        a.alive &&
        (G.mode === "ffa" || a.team !== b.team) &&
        (a.x - b.x) ** 2 + (a.z - b.z) ** 2 < 28 * 28
      )
        return normal;
    }
    return normal + 0.04 * stage();
  }
  // The map's shot hull still comes from the original wall and prop builders.
  // Merge adjacent floor cells only. Preserve water holes and local wood UVs.
  function floors(b, w, h, th) {
    const open = new Uint8Array(w * h);
    let runs = 0,
      boxes = 0;
    for (let i = 0; i < open.length; i++) {
      open[i] = W.ch[i] !== "w" ? 1 : 0;
      if (open[i] && (!(i % w) || !open[i - 1])) runs++;
    }
    for (let j = 0; j < h; j++)
      for (let x = 0; x < w; x++) {
        const i = j * w + x;
        if (!open[i]) continue;
        let dx = 1,
          dz = 1;
        while (x + dx < w && open[i + dx]) dx++;
        if (S.greedy542 !== false && (th.floorMode ?? 2) <= 2.5) {
          outer: while (j + dz < h) {
            for (let k = 0; k < dx; k++) if (!open[i + dz * w + k]) break outer;
            dz++;
          }
        }
        for (let k = 0; k < dz; k++) open.fill(0, i + k * w, i + k * w + dx);
        b.box((x + dx * 0.5) * CS, -0.1, (j + dz * 0.5) * CS, dx * CS, 0.2, dz * CS, th.floor, th.floorMode ?? 2);
        boxes++;
      }
    staticSaved = runs - boxes;
  }
  function rebuild() {
    staticSaved = 0;
  }
  // Retain only the most relevant light records. Drop the farthest candidate rather than sorting a large temporary array.
  const pool = Array.from({ length: 9 }, () => ({})),
    lights = [];
  function clearLights() {
    lights.length = 0;
    return lights;
  }
  function light(out, x, y, z, c, k, r, score, cap) {
    let j = out.length;
    if (j === cap && score >= out[cap - 1].s) {
      metrics.lightRejects++;
      return;
    }
    const o = j === cap ? out[--j] : pool[j];
    o.x = x;
    o.y = y;
    o.z = z;
    o.r = c[0] * k;
    o.g = c[1] * k;
    o.b = c[2] * k;
    o.rad = r;
    o.s = score;
    while (j > 0 && out[j - 1].s > score) {
      out[j] = out[j - 1];
      j--;
    }
    out[j] = o;
  }
  function send(ws, m) {
    if (m.t === "relay" && m.d?.k === "s" && ws.wire548 && S.wire548 !== false) {
      const bytes = Wire548.encode(m);
      if (bytes) {
        ws.send(bytes);
        metrics.binarySent++;
        metrics.bytesOut += bytes.length;
        return;
      }
    }
    const text = JSON.stringify(m);
    if (m.t === "relay" && m.d?.k === "s") metrics.bytesOut += text.length;
    ws.send(text);
  }
  function receive(value) {
    const start = performance.now(),
      m = Wire548.decode(value);
    if (m?.d?.k === "s" && !document.hidden) add(2, start);
    if (typeof value !== "string") metrics.binaryReceived++;
    return m;
  }
  return {
    reset,
    add,
    end,
    report,
    adapt,
    stage,
    gpuStart,
    gpuEnd,
    shadow,
    hud,
    rank,
    aiTick,
    scan,
    interval,
    floors,
    rebuild,
    clearLights,
    light,
    send,
    receive,
    get stats() {
      return metrics;
    },
  };
})();

// One worker per client simulation. Obsolete replies are never applied to an actor.
const Jobs547 = (() => {
  let worker = null,
    disabled = false,
    version = 0,
    seq = 0,
    grid = null,
    byAI = new WeakMap();
  const pending = new Map();
  function invalidate() {
    version++;
    grid = null;
    byAI = new WeakMap();
    pending.clear();
  }
  function stop() {
    worker?.terminate();
    worker = null;
    invalidate();
  }
  function fail() {
    stop();
    disabled = true;
  }
  function status() {
    return disabled ? "fallback" : worker ? "running" : "idle";
  }
  function ready() {
    if (disabled || typeof Worker === "undefined" || S.worker547 === false || G.mode === "prophunt" || Net.client)
      return false;
    try {
      if (!worker) {
        worker = new Worker("./src/nav547.js?v=549");
        worker.onerror = worker.onmessageerror = fail;
        worker.onmessage = ({ data: d }) => {
          const job = pending.get(d.id);
          if (!job || job.version !== d.version || version !== d.version) return;
          pending.delete(d.id);
          job.path = d.path;
          job.done = true;
        };
      }
      if (grid !== W.walk) {
        invalidate();
        grid = W.walk;
        worker.postMessage({
          kind: "map",
          version,
          w: W.w,
          walk: grid,
          level: Rise524.active() ? Rise524.level : null,
        });
      }
      return true;
    } catch {
      fail();
      return false;
    }
  }
  function points(ids, gx, gz, w) {
    if (!ids) return null;
    const p = ids.map((j) => cellCenter(j % w, Math.floor(j / w)));
    if (p.length) p[p.length - 1] = [gx, gz];
    return p;
  }
  function request(b, gx, gz) {
    const ai = b.ai,
      s = cellIdx(cellOf(b.x), cellOf(b.z)),
      g = cellIdx(cellOf(gx), cellOf(gz));
    if (W.walk[s] && W.walk[g] && ready()) {
      const job = byAI.get(ai);
      if (job) {
        if (job.s === s && job.g === g && job.version === version) {
          if (job.done) {
            byAI.delete(ai);
            Perf549.stats.completed++;
            return points(job.path, gx, gz, W.w);
          }
          if (performance.now() - job.t < 80 && G.time - job.time < 0.1) return undefined;
        }
        byAI.delete(ai);
        pending.delete(job.id);
        Perf549.stats.expired++;
      } else if (pending.size < 24) {
        const id = ++seq,
          m = { id, s, g, version, t: performance.now(), time: G.time };
        byAI.set(ai, m);
        pending.set(id, m);
        try {
          worker.postMessage({ id, s, g, version });
          Perf549.stats.queued++;
          return undefined;
        } catch {
          fail();
        }
      }
    }
    Perf549.stats.fallback++;
    return findPath(b.x, b.z, gx, gz);
  }
  return { status, invalidate, stop, points, request };
})();
