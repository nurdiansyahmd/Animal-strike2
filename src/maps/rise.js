// Animal Strike v5.24 | Rise. Coordinates in metres, +Z south.
// Height datum is the boathouse floor. Courtyard is 3 m above it.
// The plan is shared by rendering, physics, navigation, objectives and the radar.
function createRise524() {
  const w = 64,
    h = 68,
    n = w * h,
    plan = Array(n).fill("#"),
    level = new Float32Array(n).fill(-1);
  const abyss = new Uint8Array(n),
    prop = new Map(),
    roof = new Map(),
    moving = new Map();
  const id = (x, z) => Math.floor(z / 2) * w + Math.floor(x / 2);
  const center = (i) => [2 * (i % w) + 1, 2 * Math.floor(i / w) + 1];
  const pois = [
    ["Attacker Spawn", 50, 112],
    ["Defender Spawn", 69, 13],
    ["A Lobby", 94, 81],
    ["A Main", 104, 65],
    ["A Wine", 119, 65],
    ["A Site", 110, 47],
    ["A Tree", 89, 54],
    ["A Garden", 84, 39],
    ["A Window", 92, 33],
    ["A Rafters", 110, 34],
    ["Mid Top", 76, 90],
    ["Mid Catwalk", 71, 72],
    ["Mid Courtyard", 61, 67],
    ["Mid Link", 47, 70],
    ["Mid Bottom", 61, 55],
    ["Mid Cubby", 83, 64],
    ["Mid Plaza", 65, 42],
    ["Mid Market", 53, 39],
    ["B Lobby", 33, 76],
    ["B Main", 32, 54],
    ["B Site", 25, 38],
    ["B Boat House", 9, 37],
  ];
  function rect(l, t, r, b, fn) {
    for (let z = t + 1; z < b; z += 2) for (let x = l + 1; x < r; x += 2) fn(id(x, z), x, z);
  }
  const floor = (l, t, r, b, y) =>
    rect(l, t, r, b, (i, x, z) => {
      level[i] = typeof y === "number" ? y : y(x, z);
      plan[i] = ".";
    });
  const zone = (l, t, r, b, c) =>
    rect(l, t, r, b, (i) => {
      if (level[i] >= 0) plan[i] = c;
    });
  const edge = (l, t, r, b) =>
    rect(l, t, r, b, (i) => {
      if (level[i] < 0) abyss[i] = 1;
    });
  const canopy = (l, t, r, b, y) =>
    rect(l, t, r, b, (i) => {
      if (level[i] >= 0) roof.set(i, y);
    });
  function furnish(x, z, k, height, rad = 0.96) {
    const i = id(x, z);
    if (level[i] < 0 || prop.has(i)) throw Error("Invalid Rise prop " + x + "," + z);
    prop.set(i, { k, height, rad });
    plan[i] = height < 1.5 ? "x" : "X";
  }
  // Defender promenade, fork to A Garden and elevated gallery.
  floor(60, 4, 78, 24, 4);
  floor(36, 18, 100, 24, 4);
  floor(78, 16, 86, 36, (x, z) => 4 + Math.min(2, Math.max(0, (z - 23) / 4)));
  floor(78, 34, 94, 42, 6);
  floor(86, 40, 94, 48, (x, z) => Math.max(5, 6 - (z - 41) / 4));

  floor(88, 30, 118, 36, 9);

  // Ascending stone gallery along the north wall. Last approach has a landing.
  floor(86, 18, 100, 24, (x, z) => 4 + Math.min(2.5, (x - 85) / 4));
  floor(94, 24, 100, 32, (x, z) => 6.5 + (z - 23) / 4);
  floor(94, 22, 100, 24, 6.5);
  floor(94, 18, 100, 22, 6.5);
  // South stairs from Window to Garden.
  floor(88, 34, 94, 42, (x, z) => 9 - (z - 33) / 4);
  floor(88, 40, 94, 48, (x, z) => Math.max(5, 7 - (z - 41) / 4));
  floor(86, 40, 88, 46, (x, z) => 6 - (z - 41) / 4);
  floor(86, 46, 88, 50, 5);
  floor(88, 46, 94, 48, 5.5);
  // A: narrow wine alley opens onto a sunlit piazza with an upper walkway.
  floor(98, 36, 118, 58, 6);
  floor(80, 48, 96, 58, 5);
  floor(96, 50, 100, 54, (x) => 5 + (x - 95) / 4);
  floor(106, 58, 112, 64, (x, z) => 6 - (z - 57) / 4);
  floor(90, 62, 124, 70, 5);
  floor(88, 60, 96, 64, 5);
  floor(88, 70, 98, 94, 5);
  floor(78, 86, 92, 94, 5);
  floor(82, 92, 88, 102, (x, z) => Math.max(3, 5 - (z - 93) / 4));
  // Long defender-to-market stair and the lower canal bowl.
  floor(36, 24, 46, 42, (x, z) => Math.max(2, 4 - (z - 23) / 4));
  floor(12, 28, 38, 50, 2);
  floor(30, 38, 46, 50, 2);
  floor(4, 30, 12, 44, 0);
  floor(12, 30, 18, 44, (x) => 0.5 + (x - 13) / 4);
  floor(24, 50, 46, 60, 2);
  floor(24, 58, 30, 68, (x, z) => Math.min(3, 2 + (z - 59) / 4));
  floor(22, 66, 38, 86, 3);
  floor(36, 68, 42, 86, 3);
  floor(36, 84, 42, 104, 3);
  // Cut off the long sightline between B Main and the canal.
  zone(30, 48, 46, 50, "#");
  rect(30, 48, 46, 50, (i) => {
    level[i] = -1;
  });
  // Market door, arcade and public stairs.
  floor(48, 34, 58, 46, 4);
  floor(44, 38, 52, 42, (x) => 2 + (x - 43) / 4);
  floor(60, 24, 74, 30, 4);
  floor(60, 28, 66, 38, 4);
  floor(58, 36, 72, 44, 4);
  floor(60, 44, 66, 52, (x, z) => Math.max(3, 4 - (z - 43) / 4));
  floor(54, 50, 70, 78, 3);
  floor(42, 66, 54, 74, 3);
  floor(46, 72, 54, 76, 3);
  // Catwalk overlooks the courtyard. Four shallow steps join its southern end.
  floor(68, 60, 76, 94, 5);
  floor(66, 86, 80, 94, 5);
  floor(62, 74, 70, 78, (x) => 3 + (x - 61) / 4);
  floor(74, 58, 88, 64, 5);
  floor(80, 64, 88, 68, 5);
  floor(82, 56, 88, 60, 5);
  // South square, two branching streets and the cliff behind the cafe.
  floor(36, 98, 66, 114, 3);
  floor(56, 102, 90, 112, 3);
  floor(44, 112, 58, 128, 3);
  floor(44, 128, 50, 132, 3);
  floor(54, 96, 66, 100, 3);
  floor(64, 110, 82, 114, 3);
  // Spawn and plant rectangles are independent of callout labels.
  zone(42, 102, 62, 114, "T");
  zone(46, 114, 56, 120, "T");
  zone(64, 8, 76, 18, "C");
  zone(100, 36, 116, 48, "A");
  zone(18, 28, 30, 46, "B");
  // Open edges only where the district meets the sky. Remaining void is behind facades.
  edge(0, 30, 4, 44);
  edge(0, 72, 22, 82);
  edge(118, 36, 128, 48);
  edge(124, 62, 128, 70);
  edge(98, 76, 128, 84);
  edge(44, 128, 60, 136);
  edge(0, 116, 44, 126);
  edge(58, 116, 128, 126);
  edge(60, 0, 78, 4);
  edge(0, 104, 36, 112);
  edge(118, 30, 128, 36);
  // Door lintels, covered markets and arcades.
  canopy(88, 30, 96, 34, 12.7);
  canopy(96, 50, 98, 54, 9.35);
  canopy(44, 38, 46, 42, 6.35);
  canopy(48, 34, 58, 46, 8.55);
  canopy(30, 50, 46, 60, 6.7);
  canopy(24, 52, 30, 58, 6.7);
  canopy(4, 30, 12, 44, 5);
  canopy(118, 62, 124, 70, 9.25);
  canopy(96, 62, 102, 70, 10.05);
  canopy(38, 86, 42, 90, 8);
  canopy(36, 86, 38, 90, 8);
  canopy(46, 66, 50, 74, 7.55);
  // Large objects occupy the same space in the world, shot grid and bot mesh.
  for (const [x, z, k, h, r] of [
    [103, 41, "generator", 2.95],
    [103, 43, "generator", 2.95],
    [111, 41, "radiant", 2.2],
    [113, 43, "radiant", 1.25],
    [117, 55, "crate", 1.92],
    [99, 55, "barrel", 1.18, 0.77],
    [121, 69, "wine", 1.45],
    [123, 65, "wine", 2.3],
    [91, 53, "tree", 6.6, 0.88],
    [81, 37, "tree", 6.1, 0.84],
    [87, 39, "planter", 1.16],
    [93, 75, "planter", 1.08],
    [89, 83, "crate", 1.37],
    [115, 63, "barrel", 1.16, 0.76],
    [93, 61, "crate", 1.92],
    [21, 37, "radiant", 2.18],
    [21, 39, "radiant", 1.12],
    [29, 45, "crate", 1.25],
    [33, 33, "boat", 1.25],
    [33, 35, "boat", 1.25],
    [33, 37, "boat", 1.25],
    [7, 33, "barrel", 1.24, 0.78],
    [7, 41, "crate", 1.85],
    [19, 29, "barrel", 1.18, 0.78],
    [43, 57, "crate", 1.88],
    [41, 57, "crate", 1.24],
    [25, 57, "barrel", 1.2, 0.77],
    [23, 69, "market", 2.33],
    [35, 81, "planter", 1.07],
    [39, 71, "crate", 1.29],
    [55, 35, "market", 2.45],
    [51, 45, "crate", 1.08],
    [71, 39, "barrel", 1.22, 0.75],
    [55, 55, "crate", 2.15],
    [57, 55, "crate", 1.13],
    [65, 61, "crate", 1.22],
    [55, 73, "planter", 1.15],
    [85, 65, "barrel", 1.17, 0.75],
    [67, 93, "crate", 1.2],
    [51, 99, "cafe", 1.17],
    [55, 99, "cafe", 1.17],
    [41, 103, "planter", 1.18],
    [61, 113, "tree", 6.8, 0.81],
    [87, 109, "crate", 1.35],
    [45, 115, "planter", 1.12],
    [63, 9, "planter", 1.12],
    [77, 15, "tree", 6.34, 0.83],
    [51, 19, "crate", 1.36],
    [87, 19, "planter", 1.19],
    [91, 91, "crate", 1.19],
  ])
    furnish(x, z, k, h, r);
  const movers = [];
  function object(name, kind, x, z, width, depth, hp, height, button) {
    const i = movers.length,
      cells = [];
    rect(x, z, x + width, z + depth, (j) => {
      cells.push(j);
      moving.set(j, i);
    });
    movers.push({
      name,
      kind,
      x: x + width / 2,
      z: z + depth / 2,
      width,
      depth,
      cells,
      max: hp,
      hp,
      height,
      button,
      closed: kind !== "gate",
      timer: 0,
    });
  }
  object("A Tree", "gate", 96, 50, 2, 4, 360, 3.85, [100.6, 49.3]);
  object("B Market", "gate", 44, 38, 2, 4, 360, 3.85, [42.5, 42.65]);
  object("A Window", "glass", 90, 32, 2, 2, 1, 2.9);
  object("Link panels", "panel", 46, 68, 2, 2, 98, 2.35);
  object("Pottery", "pot", 56, 64, 2, 2, 1, 1.04);
  object("Wine jars", "pot", 118, 62, 2, 2, 1, 1.04);
  const grid = Array.from({ length: h }, (_, i) => plan.slice(i * w, i * w + w).join(""));
  const def = {
    name: "Rise",
    theme: "rise",
    desc: "Floating Italian quarter · A / B · lethal cliffs",
    large: true,
    onlyModes: ["bomb", "tdm", "ffa"],
    grid,
  };
  const theme = {
    sky: [0.44, 0.656, 0.924],
    fog: [0.823, 0.786, 0.862],
    fogD: 0.0057,
    floor: [0.686, 0.624, 0.582],
    wall: [0.895, 0.715, 0.556],
    top: null,
    crate: [0.584, 0.322, 0.191],
    sun: [1, 0.911, 0.801],
    sunDir: [0.47, 0.802, -0.368],
    amb: [0.561, 0.563, 0.68],
    ground: [0.487, 0.4, 0.358],
    site: [0.95, 0.663, 0.278],
    sky2: "clouds",
    win: null,
  };
  const active = () => W.themeKey === "rise";
  const inside = (x, z) => x >= 0 && x < 128 && z >= 0 && z < 136;
  const at = (x, z) => (inside(x, z) ? level[id(x, z)] : -1);
  const gap = (x, z) => !inside(x, z) || !!abyss[id(x, z)];
  const top = (i) => 14 + ((Math.floor((i % w) / 5) * 23 + Math.floor(i / w / 4) * 13) % 5) * 1.36;
  const safeCell = (x, z) => inside(x, z) && W.walk[id(x, z)] === 1 && !moving.has(id(x, z)) && at(x, z) >= 0;
  function install() {
    for (let i = 0; i < n; i++) {
      const p = prop.get(i),
        pit = abyss[i];
      W.lo[i] = pit ? -60 : -5;
      W.step[i] = !p && level[i] >= 0 ? 1 : 0;
      W.hex[i] = W.hez[i] = p?.rad ?? 1;
      W.hr[i] = W.hm[i] = pit ? -50 : level[i] < 0 ? top(i) : level[i] + (p?.height || 0);
      if (roof.has(i)) {
        W.lo2[i] = roof.get(i);
        W.hi2[i] = W.lo2[i] + 0.47;
      }
      if (pit) W.ch[i] = "~";
    }
    W.reachList = W.reachList.filter(([x, z]) => !moving.has(x + z * w));
    W.items = [
      [61, 69],
      [81, 61],
      [65, 39],
      [37, 55],
      [107, 67],
      [41, 25],
    ].map(([x, z], i) => ({
      x,
      z,
      type: ["medkit", "helmet", "armor"][i % 3],
      active: true,
      t: 0,
    }));
    reset();
  }
  function change(o, closed, hp) {
    if(o.closed!==closed)Jobs547.invalidate();
    o.closed = closed;
    o.hp = hp;
    for (const i of o.cells) {
      W.step[i] = W.walk[i] = closed ? 0 : 1;
      W.hex[i] = W.hez[i] = closed && o.kind === "pot" ? 0.43 : 1;
      if (closed && o.kind === "glass") W.hez[i] = 0.064;
      if (closed && o.kind === "panel") W.hex[i] = 0.135;
      W.hm[i] = W.hr[i] = level[i] + (closed ? o.height : 0);
    }
  }
  function reset() {
    for (const o of movers) {
      change(o, o.kind !== "gate", o.max);
      o.timer = 0;
    }
  }
  function invalidate() {
    for (const a of G.actors || [])
      if (a.ai) {
        a.ai.path = null;
        a.ai.repath = 0;
      }
  }
  function label(x, z) {
    let best = Infinity,
      result = "";
    for (const [name, u, v] of pois) {
      const d = (x - u) ** 2 + (z - v) ** 2;
      if (d < best) {
        best = d;
        result = name;
      }
    }
    return result;
  }
  function nearSwitch(a) {
    if (!a?.alive || G.freeze || G.roundOver) return null;
    if (
      G.mode === "bomb" &&
      ((a.carrying && inSite(a)) ||
        (a.team === "CT" && G.bomb?.state === "planted" && Math.hypot(a.x - G.bomb.x, a.z - G.bomb.z) < 1.6))
    )
      return null;
    return movers.find(
      (o) =>
        o.button &&
        o.hp &&
        Math.hypot(a.x - o.button[0], a.z - o.button[1]) < 2.21 &&
        Math.abs(a.y - at(...o.button)) < 1.65,
    );
  }
  function use(a) {
    const o = nearSwitch(a);
    if (!o || o.timer > 0) return;
    if (
      !o.closed &&
      G.actors.some(
        (b) => b.alive && Math.abs(b.x - o.x) < o.width / 2 + 0.46 && Math.abs(b.z - o.z) < o.depth / 2 + 0.46,
      )
    ) {
      if (a.isPlayer) UI.toast("Doorway occupied");
      return;
    }
    change(o, !o.closed, o.hp);
    o.timer = 0.65;
    invalidate();
    Snd.play("imp_metal", o.x, o.z);
  }
  function contact(i, y) {
    const o = movers[moving.get(i)];
    return !!o?.closed && y > level[i] + 0.001 && y <= W.hm[i] + 0.002;
  }
  function smash(i, damage) {
    const o = movers[moving.get(i)];
    if (!o?.closed || Net.client || G.freeze || G.roundOver) return false;
    const hp = Math.max(0, o.hp - Math.max(1, Math.round(damage)));
    change(o, hp > 0, hp);
    if (!hp) {
      invalidate();
      shatter(o);
    }
    return true;
  }
  function shatter(o) {
    const glass = o.kind === "glass";
    burst(o.x, at(o.x, o.z) + 1, o.z, 18, glass ? [0.7, 0.94, 1] : [0.792, 0.481, 0.267], 3, 0.079, 0, 8, 0.58);
    Snd.play(glass ? "imp_glass" : "imp_wood", o.x, o.z);
  }
  function remoteShot(a, w, end) {
    if (!end || end.length < 3 || G.freeze || !a.alive || !w.st) return;
    const i = id(end[0], end[2]);
    if (!moving.has(i) && ![i + 1, i - 1, i + 64, i - 64].some((j) => moving.has(j))) return;
    const sy = eyeY(a),
      dx = end[0] - a.x,
      dy = end[1] - sy,
      dz = end[2] - a.z,
      d = Math.hypot(dx, dy, dz);
    if (d < 0.01 || d > (w.range || 120) * 1.35 + 2 || G.time < (a.riseFire || 0)) return;
    const dist = rayWorld(a.x, sy, a.z, dx / d, dy / d, dz / d, d + 0.55);
    if (Math.abs(dist - d) > 0.52 || !contact(RH.cell, sy + (dy * dist) / d)) return;
    a.riseFire = G.time + Math.max(0.04, 48 / (w.rpm || 500));
    smash(RH.cell, clamp(dmgAt(a, w, dist, "body", false), 8, 110));
  }
  function packet() {
    return movers.map((o) => (o.closed ? o.hp : -o.hp));
  }
  function sync(state) {
    if (!Array.isArray(state) || state.length !== movers.length) return;
    movers.forEach((o, i) => {
      const v = state[i];
      if (!Number.isInteger(v) || Math.abs(v) > o.max) return;
      if (o.hp && v === 0) shatter(o);
      if (o.closed !== v > 0 || o.hp !== Math.abs(v)) {
        change(o, v > 0, Math.abs(v));
        invalidate();
      }
    });
  }
  function rescue(B, v) {
    const last = v.riseSafe;
    let best = Infinity,
      p = null;
    if (last && safeCell(...last)) p = last;
    else
      for (const [x, z] of W.reachList) {
        const q = cellCenter(x, z),
          d = (v.x - q[0]) ** 2 + (v.z - q[1]) ** 2;
        if (d < best && safeCell(...q)) {
          best = d;
          p = q;
        }
      }
    if (p) {
      B.x = p[0];
      B.z = p[1];
      B.y = at(...p);
    }
  }
  function tick(dt) {
    for (const o of movers) o.timer = Math.max(0, o.timer - dt);
    for (const a of G.actors) {
      if (!a.alive) continue;
      if (a.onGround && safeCell(a.x, a.z)) {
        const i = id(a.x, a.z);
        if (!a.riseSafe || id(...a.riseSafe) !== i) a.riseSafe = center(i);
      }
      if (a.y < -2.4 || !inside(a.x, a.z)) {
        if (a.clone) {
          a.alive = false;
          a.deadT = 0;
        } else kill(a, null, "fall", false);
        continue;
      }
      const down = a.isPlayer ? G.keys.KeyE : a.remote ? a.useKey : false;
      if (down && !a.riseKey) use(a);
      a.riseKey = !!down;
    }
  }
  function neighbor(a, b) {
    return W.walk[b] && Math.abs(level[a] - level[b]) < 0.56;
  }
  function grade(a, b) {
    if (!neighbor(a, b)) return false;
    const dx = (b % w) - (a % w),
      dz = Math.floor(b / w) - Math.floor(a / w);
    if (!dx || !dz) return true;
    return [a + dx, a + dz * w].every((j) => neighbor(a, j) && neighbor(j, b));
  }
  function route(x, z, u, v) {
    let prev = id(x, z);
    const steps = Math.ceil(Math.hypot(u - x, v - z) / 0.45);
    for (let k = 1; k <= steps; k++) {
      const j = id(lerp(x, u, k / steps), lerp(z, v, k / steps));
      if (j !== prev && !grade(prev, j)) return false;
      prev = j;
    }
    return true;
  }
  function material(i) {
    const p = prop.get(i),
      o = movers[moving.get(i)];
    if (o?.closed) return o.kind === "gate" ? "metal" : o.kind === "panel" ? "wood" : "glass";
    if (p) return ["radiant", "generator"].includes(p.k) ? "metal" : p.k === "planter" ? "stone" : "wood";
    const [x, z] = center(i);
    return (x >= 96 && z >= 30 && z < 36) || (x < 12 && z >= 30 && z < 44) ? "wood" : "stone";
  }
  function map(c) {
    for (let i = 0; i < n; i++) {
      if (level[i] < 0) continue;
      const a = plan[i],
        x = (i % w) * 8,
        z = Math.floor(i / w) * 8;
      c.fillStyle =
        a === "A" || a === "B"
          ? "#f7a456"
          : a === "T"
            ? "#299e8a"
            : a === "C"
              ? "#d06b5a"
              : prop.has(i)
                ? "#273344"
                : level[i] > 6
                  ? "#91acbf"
                  : level[i] > 3
                    ? "#708499"
                    : "#54667b";
      c.fillRect(x, z, 8, 8);
      for (const [d, dx, dz] of [
        [-w, 0, 0],
        [w, 0, 7],
        [-1, 0, 0],
        [1, 7, 0],
      ]) {
        if (level[i + d] >= 0) continue;
        c.fillStyle = abyss[i + d] ? "#ff7248" : "#d7dee8";
        c.fillRect(x + dx, z + dz, Math.abs(d) > 1 ? 8 : 2, Math.abs(d) > 1 ? 2 : 8);
      }
    }
    c.fillStyle = "#fff";
    c.textAlign = "center";
    c.font = "bold 22px sans-serif";
    c.fillText("A", 431, 180);
    c.fillText("B", 101, 155);
  }
  function labels(c, ox, oy, k) {
    c.save();
    c.translate(ox, oy);
    c.scale(k, k);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold 2.32px sans-serif";
    for (const [s, x, z] of pois) {
      if (s.endsWith("Site")) continue;
      const t = s.replace("Mid ", ""),
        p = c.measureText(t).width;
      c.fillStyle = "rgba(9,19,32,.8)";
      const row = s.endsWith("Spawn") ? z - 6 : z;
      c.fillRect(x - p / 2 - 0.55, row - 1.48, p + 1.1, 3.03);
      c.fillStyle = "#f6f6f3";
      c.fillText(t, x, row);
    }
    for (const o of movers.slice(0, 2)) {
      c.fillStyle = o.closed ? "#ff5938" : o.hp ? "#60ffd6" : "#dcc0a8";
      c.fillRect(o.x - 1, o.z - 2, 2, 4);
    }
    c.restore();
  }
  function hud(p) {
    const el = $("riseLabel");
    if (!active()) {
      el.textContent = "";
      return;
    }
    const a = G.spectating || p;
    el.textContent = label(a.x, a.z);
  }
  function hint(a) {
    const o = nearSwitch(a);
    if (o) return "<b>E</b> · " + (o.closed ? "Open" : "Close") + " " + o.name + " gate · " + o.hp + " HP";
    if (gap(a.x, a.z)) return "⚠ FALL HAZARD";
    return "";
  }
  // Architectural kit. Large surfaces go to the static instance buffer. Fine
  // moldings, balconies and foliage share distance-filtered batches per block.
  const limestone = [0.941, 0.846, 0.706],
    ivory = [0.999, 0.933, 0.797],
    trim = [0.737, 0.615, 0.503],
    iron = [0.165, 0.206, 0.257],
    ink = [0.092, 0.112, 0.153],
    slate = [0.337, 0.36, 0.432],
    aqua = [0.195, 0.399, 0.425],
    copper = [0.58, 0.324, 0.192],
    clay = [0.765, 0.316, 0.201],
    ochre = [0.962, 0.663, 0.304],
    lemon = [1, 0.872, 0.447],
    jade = [0.143, 0.36, 0.319],
    mint = [0.531, 0.764, 0.609],
    leaf = [0.226, 0.412, 0.195],
    sage = [0.459, 0.617, 0.332],
    wood = [0.468, 0.268, 0.153],
    wood2 = [0.639, 0.42, 0.253],
    red = [0.764, 0.204, 0.153],
    wine = [0.473, 0.151, 0.201],
    plum = [0.393, 0.365, 0.558],
    blue = [0.241, 0.403, 0.611],
    rose = [0.817, 0.414, 0.346],
    bronze = [0.762, 0.514, 0.237],
    glass = [0.191, 0.263, 0.338],
    gold = [1, 0.667, 0.217],
    lit = [1, 0.763, 0.422],
    accent = [0.202, 0.956, 0.787],
    walls = [
      [0.855, 0.576, 0.407],
      [0.917, 0.751, 0.571],
      [0.84, 0.541, 0.493],
      [0.719, 0.697, 0.763],
      [0.687, 0.725, 0.741],
      [0.84, 0.692, 0.585],
      [0.911, 0.702, 0.466],
      [0.607, 0.654, 0.747],
      [0.855, 0.719, 0.635],
      [0.817, 0.559, 0.348],
    ];
  const color = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const pattern = {
    A: "010101111101101",
    B: "110101110101110",
    C: "011100100100011",
    D: "110101101101110",
    E: "111100110100111",
    F: "111100110100100",
    G: "011100101101011",
    H: "101101111101101",
    I: "111010010010111",
    L: "100100100100111",
    M: "101111111101101",
    N: "101111111111101",
    O: "010101101101010",
    P: "110101110100100",
    R: "110101110101101",
    S: "011100010001110",
    T: "111010010010010",
    U: "101101101101111",
    V: "101101101101010",
    Z: "111001010100111",
    ">": "100010001010100",
    "<": "001010100010001",
  };
  let batch, rnd;
  let scenery531 = false,
    face531 = null,
    total531 = 0;
  const detail = [],
    groups = new Map(),
    flags = [],
    chimneys = [];
  const mat = new Float32Array(16);
  function storePart(k, x, y, z, sx, sy, sz, c, m = 0, ry = 0, rx = 0, rz = 0, range = 31) {
    const key = [Math.floor(x / 8), Math.floor(z / 8), range, face531?.id || 0].join("/");
    total531++;
    let chunk = groups.get(key);
    if (!chunk) {
      chunk = {
        radius: 4,
        minY: Infinity,
        maxY: -Infinity,
        x: Math.floor(x / 8) * 8 + 4,
        z: Math.floor(z / 8) * 8 + 4,
        range,
        parts: [],
        face: face531,
      };
      groups.set(key, chunk);
      detail.push(chunk);
    }
    const d = 0.5 * Math.hypot(sx, sy, sz);
    chunk.radius = Math.max(chunk.radius, Math.abs(x - chunk.x) + d, Math.abs(z - chunk.z) + d);
    chunk.minY = Math.min(chunk.minY, y - d);
    chunk.maxY = Math.max(chunk.maxY, y + d);
    const major = Math.max(sx, sy, sz);
    const breadth = Math.max(Math.min(sx, sy), Math.min(sx, sz), Math.min(sy, sz));
    // Keep the foundation, major silhouettes and collision-bearing props in every tier.
    const far = range >= 90;
    const tier =
      range === 300 || range === 74 || (far && major > 1)
        ? 0
        : major < 0.216 || (major < 0.8 && breadth < 0.104)
          ? 3
          : major < 0.78 || (major < 2.4 && breadth < 0.143)
            ? 2
            : major < 1.31 && breadth < 0.58
              ? 1
              : 0;
    chunk.parts.push([k, mTRS(new Float32Array(16), x, y, z, ry, rx, rz, sx, sy, sz), c, m, tier, d]);
  }
  const box = (x, y, z, sx, sy, sz, c, m = 0, ry = 0, rx = 0, rz = 0) =>
    scenery531 && sx < 200
      ? storePart(null, x, y, z, sx, sy, sz, c, m, ry, rx, rz, 300)
      : batch.box(x, y, z, sx, sy, sz, c, m, ry, rx, rz);
  const fine = (...a) => storePart(null, ...a);
  const round = (x, y, z, sx, sy, sz, c, r = 43, mesh = "dot", ry = 0, rx = 0, rz = 0) =>
    storePart(mesh, x, y, z, sx, sy, sz, c, 5, ry, rx, rz, r);
  const cylinder = (x, y, z, diam, height, c, r = 43) => round(x, y, z, diam, height, diam, c, r, "cyl");
  // Local +Z points from the wall into the street. The same kit fits all four faces.
  const facadeBox = (x, y, z, sx, sy, sz, c, m, ry, rx, rz) =>
    storePart(null, x, y, z, sx, sy, sz, c, m, ry, rx, rz, 67);
  function face(x, y, z, yaw, small = false, grouped = false) {
    const co = Math.cos(yaw),
      si = Math.sin(yaw);
    const f = (u, v, d, sx, sy, sz, c, m = 0, rx = 0, rz = 0, near = false) =>
      (small || near ? fine : grouped ? facadeBox : box)(
        x + u * co + d * si,
        y + v,
        z - u * si + d * co,
        sx,
        sy,
        sz,
        c,
        m,
        yaw,
        rx,
        rz,
      );
    f.bulb = (u, v, d, c, k = 1.42) =>
      W.lights.push({ x: x + u * co + d * si, y: y + v, z: z - u * si + d * co, c, k, r: 6 });
    f.ball = (u, v, d, w, h, c) => round(x + u * co + d * si, y + v, z - u * si + d * co, w, h, w, c, 32);
    return f;
  }
  function text(f, word, u, y, d, s, c) {
    let l = u - ((word.length * 4 - 2) * s) / 2;
    for (const ch of word) {
      const a = pattern[ch];
      if (a)
        for (let i = 0; i < 5; i++)
          for (let j = 0; j < 3; j++) {
            if (a[i * 3 + j] !== "1") continue;
            let span = 1;
            while (j + span < 3 && a[i * 3 + j + span] === "1") span++;
            f(
              l + (j + (span - 1) / 2) * s,
              y + (2 - i) * s,
              d,
              s * span * 0.98,
              s * 0.98,
              0.028,
              c,
              0,
              0,
              0,
              s < 0.12,
            );
            j += span - 1;
          }
      l += 4 * s;
    }
  }
  function arch(f, u, v, depth, r, width, c, near = false) {
    for (let j = 0; j < 11; j++) {
      const a = ((j + 0.5) * Math.PI) / 11;
      f(
        u + r * Math.cos(a),
        v + r * Math.sin(a),
        depth,
        width,
        j === 5 ? r * 0.336 : r * 0.307,
        width * 1.13,
        j === 5 ? ivory : c,
        0,
        0,
        a,
        near,
      );
    }
  }
  function lantern(f, u, y) {
    f(u, y + 0.4, 0.344, 0.07, 0.086, 0.717, iron);
    f(u, y, 0.62, 0.346, 0.579, 0.345, iron);
    f(u, y, 0.62, 0.312, 0.462, 0.403, lit, 1);
    f(u, y, 0.62, 0.405, 0.462, 0.311, lit, 1);
    f(u, y + 0.318, 0.62, 0.525, 0.111, 0.522, iron);
    f(u, y + 0.433, 0.62, 0.319, 0.13, 0.316, slate);
    f(u, y - 0.376, 0.62, 0.141, 0.191, 0.14, bronze);
    f.bulb(u, y, 0.76, lit);
  }
  function flowers(f, x, y, z, w) {
    f(x, y, z, w, 0.245, 0.301, clay, 0, 0, 0, true);
    f(x, y + 0.119, z, w + 0.064, 0.071, 0.347, trim, 0, 0, 0, true);
    for (let j = 0; j < 9; j++) {
      const u = x + (j - 4) * w * 0.098;
      f.ball(u, y + 0.238 + 0.065 * rnd(), z, 0.221, 0.19, j % 2 ? leaf : sage);
      f.ball(u, y + 0.344 + rnd() * 0.079, z + 0.091, 0.126, 0.137, [ivory, rose, lemon, wine][j % 4]);
    }
  }
  function awning(f, u, v, width, c) {
    const n = Math.max(5, Math.ceil(width / 0.369) | 1);
    for (let i = 0; i < n; i++) {
      const col = i % 2 ? ivory : c,
        off = u + width * ((i + 0.5) / n - 0.5);
      f(off, v, 0.681, width / n + 0.007, 0.094, 1.544, col, 0, 0.283);
      f(off, v - 0.318, 1.386, width / n, 0.235, 0.081, col);
      f(off, v - 0.445, 1.386, (width / n) * 0.774, 0.068, 0.081, col, 0, 0, 0, true);
    }
    for (const a of [-1, 1]) f(u + a * width * 0.476, v - 0.319, 0.619, 0.065, 0.057, 1.295, iron, 0, 0.137);
  }
  function windowBay(f, u, y, shutter, balcony) {
    f(u, y, 0.044, 1.35, 2.021, 0.12, trim);
    f(u, y, 0.116, 1.094, 1.842, 0.088, glass, 2.26);
    f(u, y - 0.978, 0.153, 1.61, 0.151, 0.369, limestone);
    f(u, y + 0.999, 0.097, 1.455, 0.116, 0.215, limestone);
    if (painted) {
      f(u, y + 1.108, 0.135, 1.693, 0.106, 0.316, trim, 0, 0, 0, true);
      f(u, y - 0.877, 0.161, 1.275, 0.072, 0.172, bronze, 0, 0.456, 0, true);
      for (const d of [-1, 1]) {
        f(u + d * 0.581, y, 0.122, 0.069, 1.853, 0.192, limestone, 0, 0, 0, true);
        f(u + d * 0.727, y + 0.982, 0.145, 0.125, 0.213, 0.207, trim, 0, 0, d * 0.368, true);
      }
    }
    f(u, y, 0.171, 0.053, 1.82, 0.049, ink, 0, 0, 0, true);
    f(u, y + 0.162, 0.171, 1.087, 0.064, 0.049, ink, 0, 0, 0, true);
    for (const a of [-1, 1]) {
      f(u + a * 0.873, y, 0.133, 0.454, 1.848, 0.097, shutter);
      for (let j = -2; j <= 2; j++)
        f(u + a * 0.873, y + j * 0.315, 0.19, 0.407, 0.049, 0.055, color(shutter, 0.71), 0, 0, 0, true);
    }
    if (balcony) {
      f(u, y - 1, 0.488, 2.601, 0.2, 1.103, trim);
      f(u, y - 0.081, 0.999, 2.553, 0.072, 0.074, iron);
      for (let j = -6; j <= 6; j++) f(u + j * 0.202, y - 0.545, 0.993, 0.046, 0.914, 0.044, iron, 0, 0, 0, true);
      for (const a of [-1, 1]) {
        f(u + a * 1.215, y - 0.084, 0.54, 0.082, 0.075, 0.971, iron);
        f(u + a * 1.19, y - 0.547, 0.99, 0.079, 0.93, 0.076, iron);
        f(u + a * 0.901, y - 1.251, 0.278, 0.277, 0.372, 0.622, limestone);
      }
      flowers(f, u + 0.31, y - 0.246, 1.084, 1.12);
    }
  }
  function door(f, u, shade) {
    f(u, 1.528, 0.056, 1.83, 3.03, 0.121, iron);
    f(u, 1.315, 0.134, 1.611, 2.63, 0.092, shade, 3);
    f(u, 1.318, 0.19, 0.065, 2.637, 0.056, ink);
    for (const a of [-1, 1]) {
      f(u + a * 0.987, 1.315, 0.132, 0.158, 2.644, 0.224, limestone);
      for (let i = 0; i < 2; i++)
        f(u + a * 0.384, 0.751 + i * 1.227, 0.186, 0.57, 0.87, 0.054, color(shade, 0.81), 3, 0, 0, true);
      f(u + a * 0.135, 1.21, 0.225, 0.071, 0.237, 0.087, bronze, 0, 0, 0, true);
    }
    f(u, 2.61, 0.175, 1.732, 0.128, 0.15, limestone);
    arch(f, u, 2.61, 0.112, 0.986, 0.175, limestone, true);
  }
  function wallUnit(x, z, yaw, d, baseY, cap, style) {
    face531 = { x, z, cap, dx: Math.sin(yaw), dz: Math.cos(yaw), id: total531 + 1 };
    const f = face(x, baseY, z, yaw, false, true),
      H = cap - baseY;
    const shutter = [jade, plum, slate, wood, aqua][style % 5];
    if (painted) crafts(f, x, baseY, z, yaw, d, H, style);
    f(0, 0.41, 0.027, d, 0.824, 0.064, color(trim, 0.884), 2.4);
    f(0, 0.878, 0.058, d, 0.096, 0.128, limestone);
    f(0, H - 0.287, 0.101, d, 0.211, 0.312, trim);
    f(0, H - 0.097, 0.201, d + 0.054, 0.159, 0.571, limestone);
    f(0, H + 0.131, 0.227, d + 0.144, 0.184, 1.36, style % 3 ? clay : copper, 2.3, 0.214);
    const count = Math.max(1, Math.floor(d / 3.17));
    if (d >= 4) {
      if (style % 3 !== 0) door(f, d >= 8 ? -d * 0.231 : 0, shutter);
      if (style % 3 === 0 || d >= 8) {
        const a = d >= 8 ? d * 0.237 : 0;
        f(a, 1.913, 0.082, 2.67, 2.01, 0.116, ink);
        f(a, 1.923, 0.157, 2.384, 1.72, 0.088, glass, 2.26);
        for (let i = -1; i <= 1; i++) f(a + i * 0.601, 1.911, 0.23, 0.072, 1.82, 0.089, shutter);
        f(a, 0.965, 0.13, 2.78, 0.152, 0.333, ivory);
        if (style % 4 === 0) awning(f, a, 3.185, 3.253, style % 8 ? red : jade);
        else flowers(f, a, 1.173, 0.296, 1.921);
      }
      if (style % 4 === 1) lantern(f, d * 0.39, 3.132);
      for (let floor = 4.98; floor < H - 1.33; floor += 3.35) {
        f(0, floor - 1.283, 0.06, d, 0.136, 0.181, style % 2 ? trim : limestone);
        for (let j = 0; j < count; j++)
          windowBay(f, ((j + 0.5) * d) / count - d / 2, floor, shutter, (style + j) % 4 === 1 && floor < 6);
      }
    }
    if (d >= 3 && style % 3 === 1) {
      const u = -d / 2 + 0.271;
      f(u, H * 0.49, 0.121, 0.141, H * 0.979, 0.135, slate);
      for (let j = 0; j < 5; j++) f(u, 0.474 + j * 2.58, 0.149, 0.196, 0.081, 0.183, iron, 0, 0, 0, true);
    }
    if (style % 4 === 3) {
      for (let j = 0; j < 20; j++)
        f.ball(
          d * 0.348 + Math.sin(j) * 0.19,
          H - 0.623 - j * 0.19,
          0.27,
          0.408 + 0.311 * rnd(),
          0.567,
          j % 3 ? leaf : sage,
        );
    }
    if (d >= 6 && style % 3 === 2) {
      f(0.2, H + 1.11, -1.188, 0.842, 2.251, 0.81, rose, 2.4);
      f(0.2, H + 2.291, -1.188, 1.06, 0.245, 1.067, limestone);
      if (style % 2 === 0) chimneys.push([x - Math.sin(yaw), cap + 2.45, z - Math.cos(yaw)]);
    }
    face531 = null;
  }
  function district() {
    const isWall = (i) => level[i] < 0 && !abyss[i];
    // Encode four adjacent contacts, keeping broad flat runs in one instance.
    const contactMask = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      if (level[i] < 0) continue;
      let mask = 0;
      for (const j of [i + w, i - w, i + 1, i - 1])
        mask = mask * 2 + (isWall(j) || prop.has(j) || level[j] > level[i] + 0.17 ? 1 : 0);
      contactMask[i] = mask;
    }
    const wallsAt = (i) => Math.floor((i % w) / 5) * 7 + Math.floor(i / w / 4) * 13;
    // Greedy rectangular runs produce continuous pavements instead of per-cell seams.
    const seen = new Set();
    for (let i = 0; i < n; i++) {
      if (abyss[i] || seen.has(i)) continue;
      const facade = isWall(i),
        [x, z] = center(i),
        height = facade ? top(i) : level[i];
      const woodFloor = !facade && material(i) === "wood" && !prop.has(i) && !moving.has(i);
      const same = (j) =>
        !seen.has(j) &&
        !abyss[j] &&
        (facade
          ? isWall(j) && wallsAt(j) === wallsAt(i)
          : level[j] === height &&
            contactMask[j] === contactMask[i] &&
            woodFloor === (material(j) === "wood" && !prop.has(j) && !moving.has(j)));
      let a = 1,
        b = 1;
      while ((i % w) + a < w && same(i + a)) a++;
      outer: while (i + b * w < n) {
        for (let k = 0; k < a; k++) if (!same(i + b * w + k)) break outer;
        b++;
      }
      for (let j = 0; j < b; j++) for (let k = 0; k < a; k++) seen.add(i + j * w + k);
      const u = x + a - 1,
        v = z + b - 1,
        col = walls[wallsAt(i) % walls.length];
      if (facade) {
        box(u, (height - 5) / 2, v, a * 2, height + 5, b * 2, col, 2.2);
        box(u, height + 0.045, v, a * 2 + 0.111, 0.115, b * 2 + 0.137, clay, 2.3);
        if (a >= 2 && b >= 2) {
          const angle = 0.289,
            rise = b * Math.tan(angle);
          for (const s of [-1, 1])
            box(
              u,
              height + 0.12 + rise * 0.5,
              v + s * b * 0.5,
              a * 2 + 0.281,
              0.193,
              b / Math.cos(angle) + 0.24,
              styleClay(i),
              2.3,
              0,
              s * angle,
            );
          box(u, height + 0.132 + rise, v, a * 2 + 0.231, 0.253, 0.28, copper, 2.3);
          for (let j = 0; j < 4; j++) {
            const step = rise / 4;
            box(
              u,
              height + 0.1 + step * (j + 0.5),
              v,
              2 * a - 0.03,
              step + 0.025,
              2 * b * (0.88 - j * 0.25),
              col,
              2.2,
            );
          }
        }
      } else {
        box(
          u,
          (height - 4) / 2,
          v,
          a * 2,
          height + 4,
          b * 2,
          woodFloor ? wood2 : theme.floor,
          woodFloor ? 3 : 2.1 + contactMask[i] * 0.001,
        );
      }
    }
    for (const [i, y] of roof) {
      const [x, z] = center(i);
      box(x, y + 0.235, z, 2, 0.47, 2, wood2, 3);
      if (!roof.has(i - w)) box(x, y - 0.108, z - 0.948, 2, 0.236, 0.181, wood);
      if (!roof.has(i + w)) box(x, y - 0.108, z + 0.948, 2, 0.236, 0.181, wood);
    }
    // Exterior runs are split only when the floor or the roof line changes.
    for (const [dx, dz, yaw] of [
      [0, 1, 0],
      [0, -1, Math.PI],
      [1, 0, Math.PI / 2],
      [-1, 0, -Math.PI / 2],
    ]) {
      const step = dx ? w : 1,
        off = dx + dz * w;
      const done = new Set();
      for (let i = 0; i < n; i++) {
        if (!isWall(i) || level[i + off] < 0 || level[i + off] == null || done.has(i)) continue;
        let a = 1;
        while (a < 5) {
          const j = i + a * step;
          if (j >= n || !isWall(j) || top(j) !== top(i) || level[j + off] !== level[i + off]) break;
          done.add(j);
          a++;
        }
        const [x, z] = center(i);
        wallUnit(
          x + dx + (dz ? a - 1 : 0),
          z + dz + (dx ? a - 1 : 0),
          yaw,
          2 * a,
          level[i + off],
          top(i),
          Math.floor(rnd() * 81),
        );
      }
    }
    // Brass stair nosings, objective paint and black/yellow danger zones.
    for (let i = 0; i < n; i++) {
      const y = level[i];
      if (y < 0) continue;
      const [x, z] = center(i);
      for (const [dx, dz] of [
        [-1, 0],
        [1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const k = i + dx + dz * w,
          u = x + dx * 0.911,
          v = z + dz * 0.911;
        const yaw = dx ? Math.PI / 2 : 0;
        if (abyss[k]) {
          box(u, y + 0.014, v, 2, 0.026, 0.341, ink, 0, yaw);
          for (let j = -2; j <= 2; j++)
            box(
              u + (dz ? j * 0.4 : 0),
              y + 0.032,
              v + (dx ? j * 0.4 : 0),
              0.183,
              0.014,
              0.351,
              lemon,
              0,
              yaw - 0.381,
            );
        } else if ("AB".includes(plan[i]) && plan[i] !== plan[k])
          box(u, y + 0.018, v, 1.982, 0.02, 0.103, lemon, 1, yaw);
        else if (y - level[k] === 0.5 && level[k] >= 0)
          box(u, y + 0.012, v, 1.99, 0.023, 0.135, limestone, 0, yaw);
      }
    }
  }
  const styleClay = (i) => [clay, copper, rose, [0.613, 0.235, 0.146]][(i * 17 + Math.floor(i / w)) % 4];
  // Bucket each block once. Each tier writes one contiguous run of boxes,
  // avoiding thousands of matrix and colour copies per frame.
  function pack531(g) {
    const packs = new Map();
    let x0 = Infinity,
      x1 = -Infinity,
      z0 = Infinity,
      z1 = -Infinity;
    for (const [kind, M, c, m, tier, d] of g.parts) {
      const id = tier * 2 + (kind ? 1 : 0);
      if (!packs.has(id)) packs.set(id, { tier, raw: [], shapes: !!kind, on: true });
      const p = packs.get(id);
      if (kind) p.raw.push([kind, M, c, m]);
      else p.raw.push(...M, c[0], c[1], c[2], m);
      x0 = Math.min(x0, M[12] - d);
      x1 = Math.max(x1, M[12] + d);
      z0 = Math.min(z0, M[14] - d);
      z1 = Math.max(z1, M[14] + d);
    }
    g.parts = null;
    g.runs = Array.from(packs.values());
    for (const p of g.runs) if (!p.shapes) p.raw = new Float32Array(p.raw);
    g.x = (x0 + x1) * 0.5;
    g.z = (z0 + z1) * 0.5;
    g.radius = 0.5 * Math.max(x1 - x0, z1 - z0);
  }
  function put531(b, p) {
    const raw = p.raw;
    if (p.shapes) {
      for (let i = 0; i < raw.length; i++) {
        const e = raw[i],
          c = e[2];
        if (b.shape) b.shape(e[0], e[1], c[0], c[1], c[2], e[3]);
        else b.pushM(e[1], c[0], c[1], c[2], 0);
      }
      return raw.length;
    }
    if (b.data && b.grow && b.cap > 0) {
      const end = b.n + raw.length / 20;
      while (end > b.cap) b.grow();
      b.data.set(raw, b.n * 20);
      b.n = end;
    } else
      for (let j = 0; j < raw.length; j += 20)
        b.pushM(raw.subarray(j, j + 16), raw[j + 16], raw[j + 17], raw[j + 18], raw[j + 19]);
    return raw.length / 20;
  }
  function staticWorld(b) {
    painted = S.palette530 !== false && S.style529 !== false;
    batch = b;
    rnd = seeded(779524);
    groups.clear();
    detail.length = flags.length = chimneys.length = 0;
    total531 = 0;
    face531 = null;
    district();
    scenery531 = true;
    try {
      artwork();
    } finally {
      scenery531 = false;
    }
    for (const g of detail) pack531(g);
    batch = null;
  }
  function draw(b, cam) {
    if (painted !== (S.palette530 !== false && S.style529 !== false)) buildStatic();
    batch = b;
    const x = cam[0],
      z = cam[2],
      t = G.state === "menu" ? performance.now() * 0.001 : G.time;
    const k = Perf517.step(),
      menu = G.state === "menu" && !Cull539.state.pose;
    const density = { low: 0.62, medium: 0.81, high: 1, ultra: 1.18 }[S.detail522] || 1;
    const distance = menu ? 0.83 : (k >= 3 ? 0.56 : k >= 1 ? 0.79 : 1) * density;
    const adapt = S.lod531 !== false && !menu;
    const far = Math.max(0.6, Math.min(1.3, distance));
    let sent = 0;
    for (const group of detail) {
      const r =
        group.range >= 90
          ? group.range
          : group.range === 67
            ? Math.max(45, 67 * distance)
            : group.range * distance;
      const d2 = (x - group.x) ** 2 + (z - group.z) ** 2;
      if (d2 > (r + group.radius) ** 2) continue;
      // Details on the far side of an opaque wall are hidden. Keep any
      // projecting trims near a corner and keep both sides for overhead cameras.
      const side = group.face;
      if (adapt && side && cam[1] < side.cap - 1.6 && (x - side.x) * side.dx + (z - side.z) * side.dz < -3.5)
        continue;
      if (!menu && !View527.block(group)) continue;
      for (const p of group.runs) {
        if (adapt && p.tier) {
          const reach = (p.tier === 3 ? 12.5 : p.tier === 2 ? 21 : 32) * far + group.radius + (p.on ? 1.4 : 0);
          p.on = d2 < reach * reach;
          if (!p.on) continue;
        }
        sent += put531(b, p);
      }
    }
    Arena533.count(sent, total531 - sent);
    live(t, k);
    batch = null;
  }
  function cargo(x, y, z, k, h, r) {
    const gen = k === "generator",
      power = k === "radiant",
      steel = gen || power;
    const c = gen ? iron : power ? jade : wood2,
      rail = steel ? ink : wood,
      side = r * 2;
    box(x, y + h / 2, z, side - 0.046, h, side - 0.046, c, steel ? 0 : 3);
    for (const a of [-1, 1]) {
      box(x, y + h * 0.5 + a * (h * 0.5 - 0.095), z, side, 0.19, side, rail);
      for (const d of [-1, 1]) box(x + a * (r - 0.074), y + h * 0.5, z + d * (r - 0.074), 0.161, h, 0.161, rail);
    }
    for (let j = 0; j < 4; j++) {
      if (gen && ((j === 0 && z === 41) || (j === 2 && z === 43))) continue;
      const f = face(x, y, z, (j * Math.PI) / 2);
      if (gen) {
        f(0, 1.478, r, 1.57, 2.49, 0.055, aqua);
        for (let a = 0; a < 9; a++) f(0, 0.461 + a * 0.098, r + 0.036, 1.31, 0.058, 0.09, ink, 0, 0.215, 0, true);
        for (let a = 0; a < 12; a++) {
          const t = (a * Math.PI) / 6;
          f(0.59 * Math.cos(t), 1.98 + 0.59 * Math.sin(t), r + 0.045, 0.089, 0.331, 0.085, bronze, 0, 0, t, true);
          if (a % 2)
            f(
              0.281 * Math.cos(t),
              1.98 + 0.281 * Math.sin(t),
              r + 0.05,
              0.429,
              0.141,
              0.077,
              iron,
              0,
              0,
              t - 0.291,
              true,
            );
        }
        f(0, 1.98, r + 0.094, 0.215, 0.215, 0.097, lemon, 1);
        f(0, 0.229, r + 0.01, 1.627, 0.073, 0.056, gold, 1);
      } else {
        if (power) f(0, h / 2, r - 0.014, side - 0.316, h - 0.35, 0.044, accent, 1);
        else
          for (let i = -2; i <= 2; i++)
            f(
              i * 0.31,
              h / 2,
              r - 0.013,
              0.294,
              h - 0.362,
              0.041,
              color(wood2, 0.86 + 0.24 * rnd()),
              3,
              0,
              0,
              true,
            );
        for (const a of [-1, 1]) {
          f(
            0,
            h / 2,
            r + 0.036,
            Math.hypot(side - 0.32, h - 0.29),
            0.115,
            0.065,
            rail,
            0,
            0,
            a * Math.atan2(h - 0.29, side - 0.32),
          );
          for (const d of [-1, 1])
            f(0.764 * d, h / 2 + a * (h / 2 - 0.103), r + 0.059, 0.084, 0.085, 0.028, bronze, 0, 0, 0, true);
        }
      }
    }
  }
  function planting(x, y, z, h, big) {
    const base = big ? 0.82 : h * 0.645;
    cylinder(x, y + base * 0.5, z, 1.57, base, clay, 92);
    for (const a of [0.125, 0.9]) cylinder(x, y + base * a, z, 1.691, 0.115, a > 0.5 ? limestone : copper);
    cylinder(x, y + base, z, 1.43, 0.059, wood);
    for (let j = 0; j < 10; j++) {
      const a = j * 0.628;
      round(
        x + 0.49 * Math.cos(a),
        y + base + 0.118,
        z + 0.49 * Math.sin(a),
        0.511,
        0.456,
        0.487,
        j % 2 ? leaf : jade,
        46,
      );
      if (j % 2 === 0)
        round(
          x + 0.49 * Math.cos(a),
          y + base + 0.31,
          z + 0.49 * Math.sin(a),
          0.221,
          0.2,
          0.209,
          j % 4 ? rose : lemon,
          29,
        );
    }
    if (!big) return;
    cylinder(x, y + 2.12, z, 0.706, 3.305, wood, 101);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257;
      box(x + 0.375 * Math.cos(a), y + 3.12, z + 0.375 * Math.sin(a), 0.246, 2.04, 0.226, wood, 3, -a, 0, -0.53);
    }
    for (let j = 0; j < 17; j++) {
      const a = j * 2.4,
        d = (j % 6) / 4;
      round(
        x + d * Math.cos(a),
        y + h - 1.035 - d * 0.891 + rnd() * 0.373,
        z + d * Math.sin(a),
        1.62 + rnd() * 0.48,
        1.713,
        1.977,
        [leaf, sage, jade][j % 3],
        77,
      );
    }
  }
  function jetty() {
    // A dry dock and its mooring, on the canal side of B.
    for (const s of [-1, 1]) {
      box(33 + s * 0.843, 2.598, 35, 0.146, 1.13, 4.27, jade, 3);
      box(33 + s * 0.831, 3.178, 35, 0.185, 0.118, 4.429, bronze);
      for (const d of [-1, 1]) {
        box(33 + s * 0.524, 2.726, 35 + d * 2.46, 0.146, 1.135, 1.056, jade, 3, -s * d * 0.726);
        box(33 + s * 0.524, 3.287, 35 + d * 2.46, 0.175, 0.124, 1.053, bronze, 0, -s * d * 0.726, -d * 0.186);
      }
      box(33, 2.723, 35 + s * 2.89, 0.451, 1.362, 0.153, wood, 3);
      box(33 + s * 0.48, 3.24, 35, 0.087, 0.086, 3.973, wood2, 3, s * 0.165);
    }
    box(33, 2.369, 35, 1.47, 0.638, 4.562, wood, 3);
    for (let j = -1; j <= 1; j++) box(33, 3.018, 35 + j * 1.45, 1.63, 0.138, 0.448, wood2, 3);
    box(-0.08, -0.474, 37, 7.875, 0.316, 14.02, [0.194, 0.648, 0.741]);
    for (let j = 0; j < 54; j++)
      fine(-3.7 + 7.51 * rnd(), -0.307, 30.5 + 13 * rnd(), 0.117 + 0.57 * rnd(), 0.012, 0.046, mint);
    for (const a of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const x = 1 - j * 2.14,
          z = 37 + a * 6.861;
        cylinder(x, 0.143, z, 0.339, 3.217, wood);
        for (const t of [1, 1.44]) cylinder(x, t, z, 0.369, 0.134, limestone);
      }
  }
  function boutique(x, y, z, k, h) {
    if (k === "cafe") {
      cylinder(x, y + 0.443, z, 0.121, 0.854, iron);
      cylinder(x, y + 0.066, z, 0.481, 0.128, iron);
      cylinder(x, y + 0.903, z, 1.293, 0.131, limestone);
      cylinder(x, y + 1.031, z, 0.163, 0.188, clay);
      for (let a = 0; a < 5; a++)
        round(
          x + 0.116 * Math.cos(1.26 * a),
          y + 1.207,
          z + 0.116 * Math.sin(1.26 * a),
          0.144,
          0.149,
          0.147,
          a % 2 ? rose : lemon,
        );
      for (const s of [-1, 1]) {
        const f = face(x + s * 0.741, y, z + 0.262, -s * 1.15, true);
        f(0, 0.471, 0, 0.497, 0.094, 0.469, wood2, 3);
        for (let i = 0; i < 3; i++) f(0, 0.726 + i * 0.127, -0.225, 0.48, 0.091, 0.062, wood2, 3);
        for (const a of [-1, 1]) {
          f(a * 0.207, 0.526, -0.216, 0.056, 1.027, 0.072, iron);
          f(a * 0.207, 0.214, 0.174, 0.052, 0.462, 0.072, iron);
        }
      }
    } else if (k === "wine") {
      box(x, y + h * 0.5, z, 1.745, h, 1.84, wood, 3);
      const f = face(x, y, z, -Math.PI / 2, true),
        count = Math.floor(h / 0.479);
      for (let j = 0; j < count; j++) {
        f(0, j * 0.49 + 0.067, 0.906, 1.85, 0.089, 0.191, wood2, 3);
        for (let a = -3; a <= 3; a++) {
          const c = (a + j) % 2 ? jade : wine;
          f(a * 0.228, j * 0.49 + 0.247, 0.927, 0.147, 0.269, 0.147, c);
          f(a * 0.228, j * 0.49 + 0.436, 0.927, 0.076, 0.135, 0.076, c);
          f(a * 0.228, j * 0.49 + 0.234, 1.004, 0.137, 0.088, 0.01, ivory);
        }
      }
    } else {
      const f = face(x, y, z, x < 30 ? Math.PI / 2 : 0);
      f(0, 0.471, 0, 1.842, 0.941, 1.753, wood2, 3);
      for (const d of [-1, 1]) f(d * 0.865, h * 0.5, -0.708, 0.095, h, 0.091, wood, 3);
      const g = face(x - (x < 30 ? 0.85 : 0), y, z - (x < 30 ? 0 : 0.85), x < 30 ? Math.PI / 2 : 0);
      awning(g, 0, h - 0.138, 1.981, x < 30 ? jade : red);
      for (let i = -1; i <= 1; i++) {
        f(i * 0.594, 1.007, 0.665, 0.574, 0.207, 0.106, wood, 3);
        for (let a = -1; a <= 1; a++)
          for (let j = 0; j < 4; j++)
            f.ball(
              i * 0.594 + a * 0.177,
              1.085 + rnd() * 0.072,
              0.48 - j * 0.212,
              0.207,
              0.212,
              [lemon, red, sage][i + 1],
            );
      }
    }
  }
  function furnishAll() {
    for (const [i, { k, height: h, rad: r }] of prop) {
      const [x, z] = center(i),
        y = level[i];
      if (k === "boat") continue;
      if (k === "planter" || k === "tree") planting(x, y, z, h, k === "tree");
      else if (k === "barrel") {
        cylinder(x, y + h * 0.5, z, r * 2, h, wood2, 74);
        for (const t of [0.095, 0.27, 0.73, 0.905]) cylinder(x, y + t * h, z, r * 2 + 0.037, 0.075, iron);
        cylinder(x, y + h, z, r * 1.84, 0.048, wood);
      } else if (["market", "cafe", "wine"].includes(k)) boutique(x, y, z, k, h);
      else cargo(x, y, z, k, h, r);
    }
    jetty();
    const f = face(51, 3, 98, 0);
    awning(f, 0, 3.164, 5.262, red);
    f(0, 3.974, 0.518, 4.716, 0.963, 0.216, jade);
    for (const d of [-1, 1]) f(0, 3.973 + d * 0.45, 0.638, 4.756, 0.067, 0.053, bronze);
    text(f, "CAFE RISE", 0, 3.97, 0.642, 0.121, ivory);
    // Painted swallow medallion between the cafe windows. Brass leaves and trailing ivy.
    const crest = face(51.28, 3, 98, 0, true);
    crest(0, 5.636, 0.429, 1.791, 1.791, 0.144, jade, 0, 0, Math.PI / 4);
    crest(0, 5.636, 0.513, 1.621, 1.621, 0.059, bronze, 0, 0, Math.PI / 4);
    crest(0, 5.636, 0.554, 1.493, 1.493, 0.048, aqua, 0, 0, Math.PI / 4);
    crest(0, 5.662, 0.609, 0.201, 0.793, 0.051, ivory);
    crest(0.112, 6.039, 0.62, 0.302, 0.103, 0.057, ivory, 0, 0, 0.269);
    for (const sign of [-1, 1]) {
      crest(sign * 0.103, 5.233, 0.606, 0.093, 0.512, 0.059, ivory, 0, 0, sign * 0.416);
      for (let i = 0; i < 4; i++)
        crest(
          sign * (0.313 + i * 0.062),
          5.522 + i * 0.112,
          0.63,
          0.57 + i * 0.082,
          0.092,
          0.042,
          i === 3 ? lemon : ivory,
          0,
          0,
          sign * 0.478,
        );
      for (let j = 0; j < 11; j++) {
        const a = j * 0.178;
        crest(
          sign * 1.404 * Math.cos(a),
          5.687 + 1.313 * Math.sin(a),
          0.531,
          0.096,
          0.251,
          0.046,
          bronze,
          0,
          0,
          sign * a,
        );
      }
      for (let i = 0; i < 14; i++) {
        const u = sign * (2.615 + Math.cos(i * 1.6) * 0.143),
          v = 3.544 - i * 0.144;
        f.ball(u, v, 0.466, 0.326, 0.349, i % 3 ? leaf : sage);
        if (i % 3 === 1) f.ball(u + 0.069, v, 0.606, 0.154, 0.145, i % 2 ? rose : ivory);
      }
    }
    lantern(f, 2.83, 2.65);
    lantern(f, -2.83, 2.65);
  }
  function skyline() {
    // Campanile. Repeated clock dials and belfry galleries use the same local coordinate frame.
    const x = 75,
      z = 46,
      pi = Math.PI;
    box(x, 21, z, 5.86, 19, 5.86, clay, 2.4);
    for (const y of [20.81, 27.15, 27.55, 32.93, 33.31]) {
      box(x, y, z, 6.65, 0.259, 6.65, limestone);
      box(x, y - 0.23, z, 6.24, 0.235, 6.24, copper);
    }
    for (let k = 0; k < 4; k++) {
      const f = face(x, 21.21, z, (k * pi) / 2);
      f(0, 2.96, 2.96, 4.944, 5.598, 0.174, rose, 2.4);
      for (const s of [-1, 1]) f(2.711 * s, 2.64, 2.97, 0.36, 6.22, 0.289, limestone);
      f(0, 2.91, 3.083, 2.88, 2.88, 0.117, ink, 0, 0, pi / 4);
      for (let i = 0; i < 12; i++) {
        const a = (i * pi) / 6;
        f(0, 2.91, 3.186, 3.227, 0.857, 0.119, ivory, 0, 0, a);
        f(1.718 * Math.cos(a), 2.91 + 1.718 * Math.sin(a), 3.206, 0.19, 0.932, 0.127, bronze, 0, 0, a);
        f(1.343 * Math.cos(a), 2.91 + 1.343 * Math.sin(a), 3.286, 0.331, 0.099, 0.048, iron, 0, 0, a);
      }
      f(0.433, 3.222, 3.355, 1.211, 0.134, 0.08, iron, 0, 0, 0.624);
      f(-0.34, 3.065, 3.378, 0.951, 0.161, 0.081, iron, 0, 0, -0.442);
      for (const d of [-1, 1]) {
        f(1.34 * d, 8.896, 2.877, 1.993, 4.11, 0.29, ink);
        f(1.34 * d, 8.484, 3.063, 0.328, 1.833, 0.223, bronze);
        arch(f, 1.34 * d, 9.689, 3.104, 1.191, 0.249, limestone);
      }
      for (const d of [-1, 0, 1]) f(2.675 * d, 8.159, 3.134, 0.427, 3.437, 0.484, limestone);
    }
    box(x, 31.36, z, 5.87, 3.32, 5.87, clay, 2.4);
    round(x, 38.01, z, 8.64, 9.413, 8.64, jade, 188, "cone", pi / 4);
    cylinder(x, 42.73, z, 0.22, 2.43, bronze, 182);
    round(x, 43.784, z, 0.872, 0.934, 0.872, gold, 182);
    flags.push([x, 43.243, z, red]);
    const u = 109,
      v = 21;
    cylinder(u, 19.46, v, 13.621, 7.474, limestone, 178);
    for (const a of [19.844, 22.8]) cylinder(u, a, v, 14.33, 0.616, trim, 178);
    for (let j = 0; j < 16; j++) {
      const f = face(u, 20, v, (j * pi) / 8);
      f(0, 1.5, 6.657, 0.911, 2.19, 0.315, aqua);
      f(1.304, 1.39, 6.711, 0.41, 2.642, 0.68, ivory);
      for (let a = 0; a < 6; a++) {
        const t = ((a + 0.5) * pi) / 12;
        f(0, 3 + 7.164 * Math.sin(t), 7.154 * Math.cos(t), 0.164, 2.032, 0.182, bronze, 0, -t);
      }
    }
    round(u, 23, v, 14.213, 14.315, 14.213, aqua, 180, "orb");
    cylinder(u, 30.32, v, 2.43, 2.571, limestone, 180);
    round(u, 31.706, v, 3.1, 2.932, 3.1, jade, 180, "cone");
    round(u, 33.224, v, 0.863, 0.952, 0.863, gold, 180);
    // Sky islands have no collision. The sea of cloud is far below the death plane.
    box(64, -15.26, 68, 509, 0.46, 509, ivory, 2.47);
    for (let i = 0; i < 21; i++) {
      const a = i * 2.4,
        d = 86 + rnd() * 33,
        x = 64 + Math.cos(a) * d,
        z = 68 + Math.sin(a) * d,
        y = 2 + rnd() * 13;
      const big = i % 3 === 0,
        r = big ? 10 : 2 + rnd() * 4;
      for (let j = 0; j < 7; j++) {
        const v = j * 2.4,
          d = r * 0.479 * Math.sqrt(j / 6),
          b = r * (1.258 - j * 0.085);
        box(
          x + Math.cos(v) * d,
          y - b * 0.513,
          z + Math.sin(v) * d,
          r * 0.681,
          b,
          r * 0.655,
          j % 3 ? slate : iron,
          0,
          a + j,
          0.17 * Math.sin(v),
          -0.148 * Math.cos(v),
        );
      }
      box(x, y, z, r * 1.482, 0.717, r * 1.493, sage, 0, a);
      if (!big) {
        const m = r * 0.66;
        box(x, y + m * 0.531, z, m, m, m, walls[i % 9], 2.2);
        for (const s of [-1, 1]) {
          box(x, y + m * 1.098, z + s * m * 0.26, 1.175 * m, 0.217, 0.629 * m, clay, 2.3, 0, s * 0.417);
          for (const j of [-1, 1])
            box(x + j * 0.5 * m, y + m * 0.63, z + s * 0.228 * m, 0.18, 0.35 * m, 0.224 * m, ink);
        }
        round(x + m * 0.866, y + m * 0.71, z, m * 0.503, m * 1.72, m * 0.521, jade, 194);
      }
      if (big) {
        box(x, y + 3.29, z, 8.6, 6.603, 7.56, walls[i % 9], 2.2);
        for (let s of [-1, 1]) box(x, y + 7.39, z + s * 1.938, 9.372, 0.44, 4.683, clay, 2.3, 0, s * 0.409);
        for (let j = -1; j <= 1; j++) {
          for (const s of [-1, 1]) box(x + j * 2.472, y + 4.533, z + s * 3.779, 1.13, 1.879, 0.194, ink);
          round(x + 5.557, y + 3.391, z + j * 2.865, 2.208, 7.836, 2.291, leaf, 190);
        }
      }
      for (let j = 0; j < 3; j++) {
        const t = a + j * 0.69;
        box(
          x + Math.cos(t) * r,
          y - r + rnd() * 2,
          z + Math.sin(t) * r,
          1.541,
          2.176,
          1.291,
          slate,
          0,
          a,
          0.633,
          0.207,
        );
        round(x * 0.804 + j * 4, -10 + rnd() * 3, z * 0.868, 15.5, 7.425, 15.877, ivory, 180);
      }
    }
  }
  function wayfinding() {
    const pi = Math.PI;
    for (const [x, y, z, yaw, name] of [
      [118, 6, 52, -pi / 2, "A"],
      [23, 2, 28, 0, "B"],
      [104, 5, 62, 0, "A"],
      [33, 2, 50, 0, "B"],
      [84, 5, 48, 0, "A"],
      [51, 4, 34, 0, "B"],
      [63, 3, 96, 0, "A >"],
      [43, 3, 98, 0, "< B"],
      [60, 4, 32, pi / 2, "< B"],
      [78, 4, 12, -pi / 2, "A >"],
    ]) {
      const f = face(x, y, z, yaw),
        big = name.length === 1,
        c = name.includes("A") ? red : aqua,
        H = big ? 3.47 : 2.93;
      f(0, H, 0.389, big ? 2.24 : 3.13, big ? 2.979 : 1.493, 0.199, ivory);
      f(0, H, 0.509, big ? 2.086 : 2.982, big ? 2.842 : 1.363, 0.089, c);
      for (const side of [-1, 1])
        f(side * (big ? 0.835 : 1.203), H, 0.178, 0.119, big ? 2.274 : 1.075, 0.412, iron);
      text(f, name, 0, H, 0.568, big ? 0.444 : 0.197, ivory);
    }
    for (const o of movers) {
      const { x, z, height: h } = o,
        y = at(x, z);
      if (o.kind === "gate") {
        for (const a of [-1, 1]) {
          box(x, y + h * 0.5, z + a * 1.973, 2, h, 0.133, iron);
          box(x + a * 0.972, y + h - 0.186, z, 0.226, 0.371, 4.204, iron);
          for (let j = -3; j <= 3; j++)
            box(x + a * 1.098, y + h - 0.193, z + j * 0.48, 0.062, 0.223, 0.194, lemon, 0, 0, 0.4);
        }
        const [u, v] = o.button,
          b = at(u, v);
        box(u, b + 0.022, v, 0.896, 0.044, 0.896, iron);
        for (let j = 0; j < 4; j++) {
          const g = face(u, b, v, (j * Math.PI) / 2, true);
          g(0, 0.759, 0.168, 0.381, 0.472, 0.124, iron);
          text(g, "E", 0, 0.757, 0.243, 0.069, ivory);
        }
        for (const s of [-1, 1]) box(u, b + 0.048, v + s * 0.415, 0.783, 0.031, 0.056, gold, 1);
      }
    }
    for (const [x, z, yaw] of [
      [110, 30, 0],
      [114, 58, pi],
      [18, 50, pi],
      [33, 28, 0],
      [34, 66, 0],
      [102, 70, pi],
      [71, 44, pi],
      [81, 58, pi],
    ]) {
      const f = face(x, at(x + Math.sin(yaw), z + Math.cos(yaw)), z, yaw);
      f(0, 5.33, 0.672, 0.105, 0.112, 1.413, bronze);
      f(0, 4.31, 1.142, 1.12, 2.061, 0.117, x > 64 ? red : aqua);
      f(0, 4.34, 1.209, 0.608, 0.587, 0.039, ivory, 0, 0, 0.785);
      f(0, 4.34, 1.234, 0.382, 0.385, 0.04, bronze, 0, 0, 0.785);
    }
  }
  function gallery() {
    // Paired arches in relief on the tall timber wall under A Rafters.
    for (const x of [100.5, 105.5, 110.5, 115.5]) {
      const f = face(x, 6, 36, 0);
      f(0, 1.183, 0.058, 3.981, 2.31, 0.117, jade, 3);
      f(0, 2.411, 0.068, 3.23, 0.422, 0.124, jade, 3);
      for (const a of [-1, 1]) {
        f(2.301 * a, 1.423, 0.086, 0.355, 2.856, 0.177, limestone);
        f(2.293 * a, 0.272, 0.112, 0.46, 0.535, 0.26, trim);
        f(2.302 * a, 2.629, 0.117, 0.461, 0.252, 0.261, trim);
        f(0.911 * a, 1, 0.145, 1.563, 1.581, 0.093, aqua, 3);
        f(0.16 * a, 1.077, 0.224, 0.104, 0.298, 0.073, bronze);
      }
      for (let j = 0; j < 13; j++) {
        const t = (j * Math.PI) / 12;
        f(
          2.065 * Math.cos(t),
          2.035 + 0.643 * Math.sin(t),
          0.174,
          0.551,
          0.19,
          0.238,
          limestone,
          0,
          0,
          -0.3 * Math.cos(t),
        );
      }
      f(0, 2.945, 0.108, 5, 0.123, 0.324, limestone);
    }
    for (const d of [-1, 1]) {
      const f = face(12, 0, 37, (d * Math.PI) / 2);
      for (const s of [-1, 1]) {
        f(6.862 * s, 2.45, 0.125, 0.316, 4.901, 0.237, wood, 3);
        f(5.905 * s, 3.98, 0.122, 2.538, 0.221, 0.217, wood, 3, 0, -0.796 * s);
        lantern(f, s * 6.861, 3.04);
      }
      f(0, 4.821, 0.139, 13.883, 0.308, 0.262, wood, 3);
    }
    // Dock shelter. The suspended bell and red lifebuoy identify the canal exit.
    for (let j = -2; j <= 2; j++) box(8, 4.842, 37 + j * 2.82, 7.975, 0.267, 0.167, wood, 3);
    const dock = face(8, 0, 30, 0);
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6;
      dock(
        0.723 * Math.cos(a),
        1.981 + 0.723 * Math.sin(a),
        0.242,
        0.219,
        0.399,
        0.2,
        j % 3 ? red : ivory,
        0,
        0,
        a,
      );
    }
    for (const [x, z] of [
      [35, 55],
      [25, 53],
      [91, 31],
      [51, 37],
      [39, 89],
    ]) {
      if (!roof.has(id(x, z))) continue;
      const y = roof.get(id(x, z));
      box(x, y - 0.413, z, 0.077, 0.838, 0.075, iron);
      box(x, y - 0.802, z, 0.914, 0.177, 0.914, bronze);
      box(x, y - 0.942, z, 0.715, 0.162, 0.715, lit, 1);
      W.lights.push({ x, y: y - 1.19, z, c: lit, k: 2, r: 7 });
    }
  }
  // Terracotta barrel tiles, carved frames, hanging gardens and relief panels.
  // These pieces share spatial batches and never change the walk or shot grids.
  let painted = false;
  function leafCluster(x, y, z, yaw, size, tint) {
    for (let j = 0; j < 6; j++) {
      const a = yaw + (j - 2.5) * 0.78;
      round(
        x + 0.17 * size * Math.sin(a),
        y + 0.091 * (j % 3),
        z + 0.17 * size * Math.cos(a),
        0.224 * size,
        (0.49 + 0.06 * (j % 3)) * size,
        0.088 * size,
        j % 2 ? tint : leaf,
        26,
        "blade",
        a,
        0.64 + 0.23 * (j % 3),
        -0.163,
      );
    }
  }
  function garland(x, y, z, yaw, len, seed) {
    const f = face(x, y, z, yaw, true);
    for (let j = 0; j <= len; j++) {
      const px = 0.176 * Math.sin(0.76 * j + seed),
        py = -j * 0.168;
      f(px, py, 0.253, 0.051, 0.26, 0.047, leaf, 0, 0.08, 0.258 * Math.cos(0.6 * j));
      const a = j % 2 === 0 ? 1 : -1;
      const X = x + (px + a * 0.116) * Math.cos(yaw) + 0.376 * Math.sin(yaw);
      const Z = z - (px + a * 0.116) * Math.sin(yaw) + 0.376 * Math.cos(yaw);
      round(
        X,
        y + py,
        Z,
        0.326,
        0.42,
        0.095,
        j % 4 === 0 ? sage : j % 3 ? leaf : jade,
        26,
        "blade",
        yaw,
        0.17,
        a * 1.941,
      );
      if ((j + seed) % 4 === 1) f.ball(px, py - 0.075, 0.482, 0.163, 0.16, seed % 2 ? rose : [0.777, 0.51, 0.864]);
    }
  }
  function crafts(f, x, y, z, yaw, d, H, style) {
    if (d < 3) return;
    const co = Math.cos(yaw),
      si = Math.sin(yaw);
    // Capped pilasters, alternating corner blocks and a chamfer on the exposed edge.
    if (style % 3 !== 1) {
      const side = style % 2 ? 1 : -1;
      const u = side * (d / 2 - 0.238);
      for (let j = 0; j < Math.min(13, Math.floor(H / 0.456)); j++)
        f(
          u - side * (j % 2 ? 0.073 : 0.0),
          0.218 + j * 0.456,
          0.114,
          j % 2 ? 0.512 : 0.339,
          0.428,
          0.202,
          j % 3 ? trim : limestone,
          2.4,
        );
      f(u, 0.126, 0.102, 0.562, 0.242, 0.441, trim);
      f(u, 2.307, 0.214, 0.072, 4.432, 0.112, limestone, 0, 0, 0, true);
      if (style % 4 === 0) garland(x + co * u, y + H - 0.27, z - si * u, yaw, 13 + (style % 5), style);
    }
    if (d >= 5 && style % 3 === 0) {
      const u = d * 0.36;
      garland(x + co * u, y + 4.668, z - si * u, yaw, 10, style + 1);
      leafCluster(x + co * u + 0.39 * si, y + 4.487, z - si * u + 0.39 * co, yaw, 0.779, sage);
    }
    if (style % 2 === 0) {
      const n = Math.ceil(d / 0.36);
      for (let j = 0; j < n; j++) {
        const u = d * ((j + 0.5) / n - 0.5);
        round(
          x + co * u + si * 0.722,
          y + H + 0.061,
          z - si * u + co * 0.722,
          0.33,
          0.81,
          0.223,
          [clay, copper, [0.84, 0.373, 0.212]][(j + style) % 3],
          24,
          "cyl",
          yaw,
          1.786,
          0,
        );
      }
    }
  }
  function districtArt() {
    // Coffee shop and market trellises. Vines sit above the route markers.
    for (const [x, y, z, yaw, w] of [
      [50.99, 7.57, 98, 0, 5.73],
      [34.75, 6.66, 66, 0, 4.9],
      [107, 9.89, 70, Math.PI, 5.6],
    ]) {
      const f = face(x, y, z, yaw, true);
      f(0, 0, 0.268, w, 0.122, 0.432, wood, 3);
      for (let j = 0; j < 11; j++) {
        const u = ((j - 5) * w) / 11,
          co = Math.cos(yaw),
          si = Math.sin(yaw);
        const px = x + co * u,
          pz = z - si * u;
        round(px, y + 0.153, pz + 0.337 * co, 0.66, 0.329, 0.418, j % 2 ? leaf : jade, 32);
        if (j % 2 === 0) {
          leafCluster(px, y + 0.153, pz + 0.339 * co, yaw, 0.696, sage);
          if (j < 2 || j > 8) garland(px, y, pz + 0.214 * co, yaw, 7 + (j % 4), j + 1);
        }
        for (let l = 0; l < 3; l++)
          f.ball(
            u + 0.131 * (l - 1),
            0.068 * Math.sin(j + l),
            0.542,
            0.121,
            0.138,
            [rose, ivory, lemon][(l + j) % 3],
          );
      }
    }
    // Painted panoramic sun and hills on the former blank abutment in Mid.
    const mural = face(68, 3, 68, -Math.PI / 2, false, true);
    mural(0, 0.99, 0.026, 9.36, 1.835, 0.042, trim);
    mural(0, 0.99, 0.061, 9.12, 1.664, 0.043, aqua, 2.29);
    for (const j of [-1, 1]) {
      mural(0, 0.997 + j * 0.872, 0.09, 9.335, 0.075, 0.141, limestone);
      mural(j * 4.615, 0.992, 0.091, 0.092, 1.819, 0.114, limestone);
      for (let k = 0; k < 3; k++)
        mural(j * (4.24 - 0.36 * k), 0.986, 0.098, 0.202, 0.211, 0.055, bronze, 0, 0, 0.785);
    }
    // Beveled curb stones along the Mid catwalk.
    for (let i = 0; i < 15; i++) {
      const z = 61 + i * 1.65;
      if (at(67.88, z) !== 3 || at(68.15, z) !== 5) continue;
      fine(68.08, 4.946, z, 0.269, 0.146, 1.606, i % 3 ? limestone : trim);
      fine(67.96, 4.994, z, 0.092, 0.094, 1.605, ivory, 0, 0, 0, 0.785);
    }
    // Copper runners and slanted edge faces on both power crates.
    for (const [i, p] of prop) {
      const [x, z] = center(i),
        y = level[i];
      if (p.k === "tree") {
        for (let j = 0; j < 17; j++) {
          const a = j * 2.4,
            u = x + 1.565 * Math.sin(a),
            v = z + 1.565 * Math.cos(a);
          leafCluster(
            u,
            y + p.height - 1.57 + Math.sin(j) * 0.713,
            v,
            a,
            1.16 + Math.sin(j) * 0.223,
            j % 2 ? sage : mint,
          );
        }
      }
      if (!["crate", "radiant", "generator"].includes(p.k)) continue;
      const r = p.rad - 0.078;
      for (const a of [-1, 1])
        for (const d of [-1, 1]) {
          const tx = x + a * r,
            tz = z + d * r;
          fine(
            tx,
            y + p.height * 0.5,
            tz,
            0.195,
            p.height - 0.046,
            0.141,
            p.k === "crate" ? wood : slate,
            0,
            a * d * 0.785,
          );
          for (const edge of [0.118, p.height - 0.118])
            fine(tx, y + edge, tz, 0.221, 0.097, 0.182, p.k === "crate" ? iron : bronze, 0, a * d * 0.785);
        }
    }
  }
  function artwork() {
    furnishAll();
    skyline();
    wayfinding();
    gallery();
    if (painted) districtArt();
  }
  function live(t, k) {
    for (const o of movers) {
      const { x, z, height: h, closed, hp } = o,
        y = at(x, z);
      if (o.kind === "gate") {
        const [u, v] = o.button,
          b = at(u, v),
          c = !hp ? slate : closed ? red : accent;
        for (let i = 0; i < 3; i++)
          box(u, b + 0.201 + i * 0.162 + 0.044 * Math.sin(3 * t), v, 0.399, 0.062, 0.397, c, 1, t);
        for (const a of [-1, 1]) box(x + a * 1.079, y + h - 0.481, z, 0.075, 0.149, 3.813, c, 1);
        if (!closed) continue;
        box(x, y + 1.732, z, 1.938, 3.468, 3.985, iron);
        for (const s of [-1, 1]) {
          const f = face(x, y, z, (s * Math.PI) / 2);
          for (let j = 0; j < 6; j++) f(0, 0.286 + j * 0.557, 0.977, 3.709, 0.517, 0.104, j % 2 ? aqua : slate);
          for (let j of [-1, 1]) f(0, 1.64, 1.052, 4.267, 0.139, 0.121, ink, 0, 0, j * 0.689);
          f(0, 1.63, 1.119, 1.753, 0.442, 0.074, iron);
          f(0, 1.63, 1.174, (1.642 * hp) / o.max, 0.184, 0.06, gold, 1);
        }
      } else if (closed && o.kind === "panel") {
        for (let j = 0; j < 7; j++) box(x, y + h * 0.5, z + (j - 3) * 0.285, 0.225, h, 0.271, wood2, 3);
        for (let a of [-1, 1]) box(x, y + h * 0.5, z, 0.281, 0.138, 2.623, wood, 3, 0, a * 0.759);
      } else if (closed && o.kind === "glass") {
        for (const s of [-1, 1]) {
          box(x + s * 0.942, y + 1.446, z, 0.111, 2.895, 0.132, aqua);
          box(x, y + 1.443 + s * 1.379, z, 1.861, 0.124, 0.126, aqua);
          box(x, y + 1.42 + s * 0.21, z, 0.064, 2.356, 0.061, [0.54, 0.907, 0.982], 1, 0, 0, -0.478);
        }
        box(x, y + 1.449, z, 1.988, 0.077, 0.092, mint);
        box(x, y + 1.401, z, 0.071, 2.787, 0.091, mint);
      } else if (closed) {
        for (const [dy, r, sz, c] of [
          [0.461, 0.836, 0.806, clay],
          [0.916, 0.537, 0.218, copper],
          [0.994, 0.627, 0.112, limestone],
        ]) {
          if (batch.shape) {
            mTRS(mat, x, y + dy, z, 0, 0, 0, r, sz, r);
            batch.shape(dy > 0.5 ? "cyl" : "orb", mat, ...c, 5);
          } else box(x, y + dy, z, r, sz, r, c);
        }
      }
    }
    if (G.freeze && G.mode === "bomb") {
      for (const [x, y, z, len, yaw] of [
        [39, 3, 98, 6, 0],
        [85, 3, 102, 6, 0],
        [60, 4, 21, 6, Math.PI / 2],
        [78, 4, 21, 6, Math.PI / 2],
        [67, 4, 24, 14, 0],
      ]) {
        for (let j = 0; j < 10; j++)
          box(x, y + 0.048 + j * 0.31, z, len, 0.033, 0.043, j % 3 === 0 ? ivory : accent, 1, yaw);
      }
    }
    for (const [x, y, z, c] of flags)
      for (let i = 0; i < 6; i++)
        box(
          x + 0.192 + i * 0.349,
          y - 0.25,
          z + 0.215 * Math.sin(i * 0.88 - t * 3),
          0.384,
          1.183,
          0.153,
          c,
          0,
          -0.413 * Math.cos(i * 0.88 - t * 3),
        );
    if (k < 3)
      for (let i = 0; i < 9; i++) {
        const a = t * 0.128 + i * 0.172,
          r = 23 + i * 1.942;
        for (const s of [-1, 1])
          box(
            62 + Math.cos(a) * (r + s * 0.24),
            25 + Math.sin(a * 4 + i) * 1.34,
            57 + Math.sin(a) * (r + s * 0.24),
            0.524,
            0.065,
            0.166,
            iron,
            0,
            -a,
            0,
            s * 0.543 * Math.sin(t * 4 + i),
          );
      }
  }
  return {
    def,
    theme,
    install,
    active,
    reset,
    at,
    level,
    gap,
    prop,
    abyss,
    pois,
    top,
    movers,
    moving,
    packet,
    sync,
    contact,
    hit: smash,
    remoteShot,
    use,
    tick,
    rescue,
    label,
    material,
    grade,
    route,
    safeCell,
    map,
    labels,
    hud,
    hint,
    staticWorld,
    draw,
  };
}
