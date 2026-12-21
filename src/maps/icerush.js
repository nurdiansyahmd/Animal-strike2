// IceRush · AnimalStrike 5.50. Each cell spans two metres. North is -Z.
// A single plan supplies walkability, cover, ceiling hits, render batches and chart.
function createIceRush550() {
  const w = 74,
    h = 74,
    n = w * h,
    cell = (x, z) => Math.floor(z / 2) * w + Math.floor(x / 2);
  const plan = Array(n).fill("#"),
    level = new Float32Array(n).fill(-1),
    roof = new Float32Array(n),
    blocks = new Float32Array(n),
    heights = new Float32Array(n),
    props = [];
  const inside = (x, z) => x >= 0 && x < w * 2 && z >= 0 && z < h * 2;
  const at = (x, z) => (inside(x, z) ? level[cell(x, z)] : -1);
  const safeCell = (x, z) => inside(x, z) && W.walk[cell(x, z)] === 1 && at(x, z) >= 0;
  const rect = (l, t, r, b, fn) => {
    for (let z = t + 1; z < b; z += 2) for (let x = l + 1; x < r; x += 2) fn(cell(x, z), x, z);
  };
  const floor = (l, t, r, b, y = 0) =>
    rect(l, t, r, b, (i, x, z) => {
      level[i] = typeof y === "function" ? y(x, z) : y;
      plan[i] = ".";
    });
  const zone = (l, t, r, b, tag) =>
    rect(l, t, r, b, (i) => {
      if (plan[i] === ".") plan[i] = tag;
    });
  const cover = (l, t, r, b, y) =>
    rect(l, t, r, b, (i) => {
      if (level[i] >= 0) roof[i] = y;
    });
  function prop(l, t, r, b, k, H, variant = 0) {
    const y = at(l + 1, t + 1);
    rect(l, t, r, b, (i, x, z) => {
      if (level[i] < 0 || blocks[i] || level[i] !== y) throw Error("IceRush obstacle at " + x + "," + z);
      plan[i] = H < 1.5 ? "x" : "X";
      blocks[i] = H;
    });
    props.push({ x: (l + r) / 2, z: (t + b) / 2, w: r - l, d: b - t, k, H, y, variant });
  }
  // North dock. A and B are reached by separate branches around the customs office.
  floor(68, 4, 84, 28);
  floor(70, 2, 82, 6);
  floor(70, 26, 76, 34);
  floor(82, 20, 98, 28);
  floor(94, 22, 100, 42);
  floor(40, 30, 76, 38);
  floor(38, 32, 60, 50);
  floor(42, 48, 52, 70);
  floor(50, 50, 54, 58);
  floor(36, 60, 44, 66);
  floor(24, 58, 38, 70);
  floor(28, 70, 36, 82);
  floor(32, 72, 40, 78);
  // Mid Top → coolant fountain → two elbows, then a window looking north.
  floor(56, 44, 78, 54);
  floor(62, 42, 78, 46);
  floor(66, 52, 74, 60);
  floor(62, 56, 84, 70);
  floor(66, 68, 82, 78);
  floor(78, 56, 102, 64);
  floor(90, 62, 102, 66);
  floor(52, 72, 70, 78);
  floor(50, 74, 58, 86);
  floor(52, 84, 58, 94);
  floor(74, 76, 80, 86);
  floor(70, 80, 92, 86);
  floor(70, 86, 82, 94);
  floor(70, 84, 82, 96, (_, z) => Math.min(2.4, 0.2 * (z - 83)));
  floor(70, 96, 84, 104, 2.4);
  floor(82, 96, 92, 100, 2.4);
  floor(86, 100, 92, 112, (_, z) => Math.max(0, 2.4 - 0.2 * (z - 99)));
  floor(86, 112, 92, 122);
  // B Lobby, angled Tiles connector and loading lane.
  floor(92, 40, 114, 48);
  floor(98, 42, 118, 50);
  floor(104, 46, 118, 62);
  floor(100, 48, 106, 56);
  floor(98, 52, 104, 60);
  floor(106, 60, 114, 76);
  floor(108, 72, 126, 80);
  floor(116, 68, 136, 78);
  floor(124, 76, 132, 88);
  // A is an enclosed turbine hall with a south gallery and upper viewing deck.
  floor(8, 74, 26, 94);
  floor(10, 72, 24, 74);
  floor(24, 78, 34, 84);
  floor(26, 76, 42, 98);
  floor(38, 80, 44, 98);
  floor(14, 92, 52, 98);
  floor(8, 92, 16, 108);
  floor(4, 102, 20, 112);
  floor(6, 110, 18, 114);
  floor(16, 106, 40, 114);
  floor(26, 100, 48, 112);
  floor(26, 96, 34, 102);
  floor(40, 110, 68, 118);
  floor(62, 98, 68, 124);
  floor(48, 88, 60, 102);
  floor(50, 98, 66, 106);
  floor(8, 90, 26, 94, 2.4);
  floor(8, 94, 14, 106, (_, z) => Math.max(0, 2.4 - 0.2 * (z - 93)));
  floor(24, 90, 36, 94, (x) => Math.max(0, 2.4 - 0.2 * (x - 23)));
  // Exterior cargo yard. Two ground entrances and a high one-way drop.
  floor(90, 80, 104, 86);
  floor(96, 84, 104, 110);
  floor(92, 104, 104, 110);
  floor(102, 88, 114, 94);
  floor(108, 84, 138, 94);
  floor(108, 90, 116, 112);
  floor(114, 94, 138, 108);
  floor(122, 106, 132, 110);
  floor(136, 86, 140, 104);
  floor(116, 112, 138, 118, 2.8);
  floor(136, 106, 142, 118, 2.8);
  floor(132, 106, 138, 110, 2.8);
  floor(130, 108, 138, 114, 2.8);
  floor(100, 114, 118, 126);
  floor(104, 110, 116, 118);
  floor(104, 112, 118, 118, (x) => Math.min(2.8, (x - 103) * 0.2));
  floor(118, 112, 120, 118, 2.8);
  floor(118, 108, 136, 114, 2.8);
  floor(116, 110, 118, 112, 2.8);
  // South base and armory.
  floor(62, 120, 110, 126);
  floor(62, 124, 82, 140);
  floor(64, 138, 80, 144);
  // Ceilings share the same rectangles as snow shelter and secondary ray boxes.
  cover(4, 72, 26, 94, 10.8);
  cover(24, 78, 34, 84, 5.6);
  cover(8, 94, 16, 108, 6.8);
  cover(4, 102, 20, 114, 6.8);
  cover(26, 100, 48, 114, 6.6);
  cover(42, 110, 60, 118, 5.8);
  cover(28, 68, 36, 72, 5.4);
  cover(70, 96, 92, 100, 7.8);
  cover(70, 98, 84, 104, 7.8);
  cover(96, 92, 104, 104, 5.7);
  cover(116, 112, 132, 118, 7.6);
  cover(94, 28, 100, 36, 5.4);
  cover(58, 44, 64, 54, 5.6);
  cover(108, 64, 112, 70, 5.7);
  zone(70, 8, 82, 18, "T");
  zone(66, 130, 78, 140, "C");
  zone(10, 76, 24, 90, "A");
  zone(118, 94, 136, 106, "B");
  // Equipment, offset covers and sightline breaks. All dimensions are full physical volumes.
  prop(68, 20, 72, 24, "pallet", 2.2);
  prop(80, 14, 84, 18, "cargo", 2.75, 1);
  prop(54, 30, 58, 34, "cargo", 2.7, 2);
  prop(38, 42, 42, 48, "cargo", 2.7, 0);
  prop(48, 46, 50, 48, "cell", 1.25);
  prop(48, 58, 52, 62, "pallet", 2.15);
  prop(24, 62, 28, 66, "pallet", 2.25);
  prop(36, 66, 38, 70, "cell", 2.15);
  prop(32, 84, 36, 88, "cargo", 2.7, 1);
  prop(38, 90, 42, 92, "pallet", 1.22);
  prop(26, 78, 28, 80, "cell", 2.1);
  prop(12, 78, 16, 82, "turbine", 10.8);
  prop(16, 78, 20, 80, "locker", 2.05);
  prop(12, 82, 16, 84, "locker", 1.2);
  prop(20, 86, 22, 88, "cell", 2.08);
  prop(22, 86, 24, 88, "cell", 1.18);
  prop(8, 84, 10, 88, "rack", 3.5);
  prop(22, 74, 26, 76, "rack", 3.7);
  prop(4, 104, 8, 108, "pallet", 2.05);
  prop(30, 104, 34, 106, "locker", 1.18);
  prop(40, 100, 44, 104, "rack", 3.4);
  prop(50, 114, 54, 118, "pallet", 2.2);
  prop(56, 96, 60, 98, "locker", 2.12);
  prop(50, 88, 52, 90, "cell", 1.2);
  prop(74, 44, 78, 48, "cargo", 2.7, 1);
  prop(66, 50, 68, 54, "pallet", 1.25);
  prop(70, 60, 74, 64, "fountain", 3.1);
  prop(62, 64, 66, 66, "locker", 1.24);
  prop(78, 70, 82, 74, "pallet", 2.12);
  prop(54, 72, 58, 74, "locker", 2.12);
  prop(70, 80, 72, 84, "pallet", 1.25);
  prop(70, 96, 74, 98, "locker", 1.16);
  prop(90, 56, 94, 58, "locker", 1.3);
  prop(110, 42, 116, 46, "cargo", 5.4, 1);
  prop(104, 54, 108, 58, "cargo", 2.7, 2);
  prop(116, 56, 118, 58, "cell", 1.25);
  prop(106, 70, 108, 74, "locker", 2.12);
  prop(118, 68, 122, 72, "pallet", 2.1);
  prop(130, 72, 136, 76, "cargo", 2.7, 3);
  prop(110, 88, 114, 90, "pallet", 2.16);
  prop(116, 86, 122, 90, "cargo", 5.4, 1);
  prop(130, 86, 138, 90, "cargo", 8.1, 2);
  prop(128, 90, 132, 92, "cell", 2.1);
  prop(116, 96, 120, 102, "cargo", 5.4, 3);
  prop(120, 100, 122, 102, "cell", 2.12);
  prop(120, 98, 122, 100, "cell", 1.16);
  prop(130, 96, 136, 100, "cargo", 5.4, 0);
  prop(128, 96, 130, 98, "cell", 2.15);
  prop(136, 100, 140, 104, "cargo", 2.7, 2);
  prop(110, 102, 112, 106, "locker", 1.25);
  prop(98, 104, 102, 106, "pallet", 1.25);
  prop(108, 122, 114, 126, "cargo", 2.7, 1);
  prop(78, 124, 82, 128, "pallet", 2.25);
  prop(62, 130, 66, 134, "cargo", 2.7, 2);
  const pois = [
    ["Attacker Spawn", 75, 13],
    ["A Lobby", 43, 37],
    ["A Main", 35, 63],
    ["A Site", 17, 85],
    ["A Garden", 31, 89],
    ["A Link", 53, 93],
    ["A Cave", 11, 109],
    ["A Art", 35, 109],
    ["A Hall", 57, 113],
    ["Mid Top", 71, 47],
    ["Mid Fountain", 69, 67],
    ["Mid Bend", 55, 77],
    ["Mid Bottom", 79, 83],
    ["Mid Window", 77, 99],
    ["Mid Tiles", 95, 61],
    ["B Lobby", 109, 49],
    ["B Main", 127, 75],
    ["B Link", 101, 89],
    ["B Trophy", 97, 107],
    ["B Site", 125, 101],
    ["B Tower", 121, 115],
    ["B Drop", 137, 111],
    ["B Gym", 109, 121],
    ["Defender Spawn", 73, 135],
  ];
  const def = {
    name: "IceRush",
    theme: "icerush",
    large: true,
    desc: "Arctic freight terminal · Reactor A / Cargo B",
    onlyModes: ["bomb", "tdm", "ffa"],
    grid: Array.from({ length: h }, (_, i) => plan.slice(i * w, (i + 1) * w).join("")),
  };
  const theme = {
    sky: [0.295, 0.421, 0.674],
    fog: [0.76, 0.818, 0.962],
    fogD: 0.0053,
    floor: [0.656, 0.731, 0.857],
    wall: [0.62, 0.69, 0.76],
    top: null,
    crate: [0.87, 0.513, 0.224],
    sun: [0.96, 0.815, 0.68],
    sunDir: [-0.454, 0.774, 0.441],
    amb: [0.584, 0.656, 0.786],
    ground: [0.486, 0.537, 0.672],
    site: [0.43, 0.946, 0.945],
    sky2: "clouds",
    win: null,
  };
  // Preserve an open skyline on outer lanes while taller labs cut long views.
  function wallHeight(x, z) {
    if (x <= 26 && z >= 70 && z <= 95) return 11.4;
    if (z >= 105 && x >= 117 && z <= 119 && x < 136) return 8.3;
    if (x >= 104 && z >= 82 && z <= 112) return x > 139 ? 4.8 : 7.7;
    if (x < 6 || x > 140 || z < 8 || z > 140) return 5.8;
    if (z >= 94 && z < 110 && x < 94) return 8.9;
    if (x > 64 && x < 88 && z > 18 && z < 32) return 8.6;
    return 6.6 + 1.4 * ((Math.floor(x / 16) + 3 * Math.floor(z / 18)) % 3);
  }
  for (let i = 0; i < n; i++)
    heights[i] = level[i] < 0 ? wallHeight((i % w) * 2 + 1, Math.floor(i / w) * 2 + 1) : level[i] + blocks[i];
  function install() {
    for (let i = 0; i < n; i++) {
      W.lo[i] = -5;
      W.hex[i] = W.hez[i] = 1;
      W.step[i] = +(level[i] >= 0 && !blocks[i]);
      W.hr[i] = W.hm[i] = heights[i];
      W.lo2[i] = roof[i];
      W.hi2[i] = roof[i] ? roof[i] + 0.48 : 0;
    }
    W.items = [
      [47, 51],
      [69, 61],
      [99, 61],
      [37, 95],
      [103, 93],
      [73, 101],
    ].map(([x, z], k) => ({ x, z, type: ["medkit", "helmet", "armor"][k % 3], active: true, t: 0 }));
  }
  function route(x, z, u, v) {
    let prev = cell(x, z);
    const steps = Math.ceil(Math.hypot(u - x, v - z) / 0.42);
    const legal = (a, b) => W.walk[b] && Math.abs(level[a] - level[b]) < 0.56;
    for (let j = 1; j <= steps; j++) {
      const i = cell(x + ((u - x) * j) / steps, z + ((v - z) * j) / steps);
      if (i === prev) continue;
      if (!legal(prev, i)) return false;
      const dx = (i % w) - (prev % w),
        dz = i - prev - dx;
      if (
        dx &&
        dz &&
        (!legal(prev, prev + dx) || !legal(prev + dx, i) || !legal(prev, prev + dz) || !legal(prev + dz, i))
      )
        return false;
      prev = i;
    }
    return true;
  }
  const material = (i) => (blocks[i] || level[i] < 0 || roof[i] || level[i] > 0.05 ? "metal" : "snow");
  function label(x, z) {
    const c = plan[cell(x, z)];
    if (c === "A" || c === "B") return c + " Site";
    let best = Infinity,
      name = "";
    for (const [title, u, v] of pois) {
      const d = (x - u) ** 2 + (z - v) ** 2;
      if (d < best) {
        best = d;
        name = title;
      }
    }
    return name;
  }
  function map(c) {
    for (let i = 0; i < n; i++) {
      if (level[i] < 0) continue;
      const a = plan[i],
        x = (i % w) * 8,
        z = Math.floor(i / w) * 8;
      c.fillStyle =
        { A: "#e89450", B: "#e89450", T: "#218f86", C: "#b86663" }[a] ||
        (blocks[i] ? "#2a394f" : level[i] > 0.15 ? "#91acbe" : roof[i] ? "#657b91" : "#53667b");
      c.fillRect(x, z, 8, 8);
      for (const [s, dx, dz] of [
        [-1, 0, 0],
        [1, 7, 0],
        [-w, 0, 0],
        [w, 0, 7],
      ]) {
        if (level[i + s] >= 0) continue;
        c.fillStyle = "#d7edff";
        c.fillRect(x + dx, z + dz, s === 1 || s === -1 ? 1 : 8, Math.abs(s) === w ? 1 : 8);
      }
    }
    c.textAlign = "center";
    c.font = "900 24px sans-serif";
    c.fillStyle = "#fff";
    for (const [s, x, z] of pois) if (s.endsWith("Site")) c.fillText(s[0], x * 4, z * 4 + 7);
  }
  function labels(c, ox, oy, k) {
    c.save();
    c.translate(ox, oy);
    c.scale(k, k);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold 2.1px sans-serif";
    for (const [s, x, z] of pois) {
      if (s.endsWith("Site")) continue;
      const a = s.replace("Mid ", ""),
        y = s.endsWith("Spawn") ? z - 5 : z;
      const width = Math.min(20, c.measureText(a).width + 0.94);
      c.fillStyle = "rgba(12,23,42,.84)";
      c.fillRect(x - width / 2, y - 1.43, width, 2.86);
      c.fillStyle = "#edfaff";
      c.fillText(a, x, y, width - 0.6);
    }
    c.restore();
  }

  // Precompute contact falloff for the shadow under each wall, step and piece of cargo.
  // World space prevents seams even where two differently sized floor batches meet.
  function bake(data, size) {
    const scale = 160 / size;
    for (let v = 0; v < size; v++)
      for (let u = 0; u < size; u++) {
        const x = (u + 0.5) * scale,
          z = (v + 0.5) * scale;
        let occ = 0;
        if (inside(x, z)) {
          const i = cell(x, z),
            threshold = Math.max(level[i], 0) + 0.66;
          for (let dz = -2; dz <= 2; dz++)
            for (let dx = -2; dx <= 2; dx++) {
              const gx = Math.floor(x / 2) + dx,
                gz = Math.floor(z / 2) + dz;
              if (gx < 0 || gx >= w || gz < 0 || gz >= h || heights[gz * w + gx] < threshold) continue;
              const sx = Math.max(0, Math.abs(x - (gx * 2 + 1)) - 1);
              const sz = Math.max(0, Math.abs(z - (gz * 2 + 1)) - 1);
              occ = Math.max(occ, 1 / (1 + 1.36 * (sx * sx + sz * sz)));
            }
        }
        data[(v * size + u) * 4 + 3] = Math.round(255 * occ);
      }
  }
  // Shared static kit, batched into the same instanced and culled buffers as gameplay.
  const PI = Math.PI,
    HPI = Math.PI / 2;
  const metal = 1.6,
    frost = 1.64,
    ribs = 1.68,
    glass = 1.72,
    warning = 1.76,
    panel = 1.8,
    grille = 1.84,
    energy = 1.88,
    stamp = 1.92,
    glacier = 1.96;
  const ink = 0x17233a,
    edge = 0x344155,
    steel = 0x52647c,
    tin = 0x8998af,
    milk = 0xc9d4e3,
    ice = 0xbbcfe8,
    white = 0xe9f3ff,
    sea = 0x31798a,
    deep = 0x22576c,
    azure = 0x4dc8f5,
    teal = 0x5bffdf,
    lemon = 0xffc051,
    amber = 0xff8840,
    ember = 0xff4647,
    chalk = 0xfff4da;
  const colors = new Map();
  const rgb = (c) => {
    if (!colors.has(c)) colors.set(c, [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255]);
    return colors.get(c);
  };
  let b;
  function box(x, y, z, sx, sy, sz, c, m = metal, yaw = 0, pitch = 0, roll = 0) {
    if (sx > 0.0001 && sy > 0.0001 && sz > 0.0001) b.box(x, y, z, sx, sy, sz, rgb(c), m, yaw, pitch, roll);
  }
  function lamp(x, y, z, c, k, r) {
    W.lights.push({ x, y, z, c: rgb(c), k, r });
  }
  // A facade has a local +Z normal pointing towards the viewer.
  function face(x, y, z, yaw) {
    const cs = Math.cos(yaw),
      sn = Math.sin(yaw);
    return (u, v, d, w, h, t, c, m = metal, roll = 0) =>
      box(x + cs * u + sn * d, y + v, z - sn * u + cs * d, w, h, t, c, m, yaw, 0, roll);
  }
  function stroke(f, x1, y1, x2, y2, d, t, c, m = metal) {
    const u = x2 - x1,
      v = y2 - y1;
    f((x1 + x2) / 2, (y1 + y2) / 2, d, Math.hypot(u, v) + 0.018, t, 0.022, c, m, Math.atan2(v, u));
  }
  // Stencilled locator marks and serials. Slopes are actual geometry.
  const glyphs = {
    A: [
      [-0.39, -0.5, -0.075, 0.5],
      [0.39, -0.5, 0.075, 0.5],
      [-0.24, -0.105, 0.24, -0.105],
      [-0.116, 0.45, 0.116, 0.45],
    ],
    B: [
      [-0.31, -0.5, -0.31, 0.5],
      [-0.31, 0.45, 0.23, 0.45],
      [-0.31, 0, 0.23, 0],
      [-0.31, -0.45, 0.23, -0.45],
      [0.19, 0.45, 0.32, 0.31],
      [0.32, 0.32, 0.32, 0.12],
      [0.32, 0.14, 0.19, 0],
      [0.19, 0, 0.32, -0.14],
      [0.32, -0.14, 0.32, -0.31],
      [0.32, -0.3, 0.19, -0.45],
    ],
    M: [
      [-0.36, -0.49, -0.36, 0.48],
      [-0.36, 0.46, 0, -0.02],
      [0, -0.02, 0.36, 0.46],
      [0.36, 0.48, 0.36, -0.49],
    ],
    0: [
      [-0.28, 0.47, 0.28, 0.47],
      [-0.28, -0.47, 0.28, -0.47],
      [-0.28, -0.49, -0.28, 0.49],
      [0.28, -0.49, 0.28, 0.49],
    ],
    1: [
      [-0.22, 0.24, 0.05, 0.48],
      [0.05, 0.5, 0.05, -0.49],
    ],
    2: [
      [-0.3, 0.47, 0.3, 0.47],
      [0.28, 0.47, 0.28, 0.16],
      [0.28, 0.19, -0.28, -0.22],
      [-0.28, -0.22, -0.28, -0.46],
      [-0.3, -0.46, 0.3, -0.46],
    ],
    7: [
      [-0.3, 0.46, 0.3, 0.46],
      [0.3, 0.47, -0.12, -0.5],
    ],
    "<": [
      [-0.3, 0, 0.1, 0.4],
      [-0.3, 0, 0.1, -0.4],
    ],
    ">": [
      [0.3, 0, -0.1, 0.4],
      [0.3, 0, -0.1, -0.4],
    ],
    "^": [
      [-0.38, -0.12, 0, 0.27],
      [0, 0.27, 0.38, -0.12],
    ],
  };
  function sign(f, s, x, y, d, size, c = white, m = 1) {
    for (let j = 0; j < s.length; j++) {
      const off = x + (j - (s.length - 1) * 0.5) * size * 0.895;
      for (const [a, v, q, w] of glyphs[s[j]] || [])
        stroke(f, off + a * size, y + v * size, off + q * size, y + w * size, d + 0.0006 * j, size * 0.14, c, m);
    }
  }
  function badge(f, t, x, y, scale, c) {
    f(x, y, 0.248, scale * 2.18, scale * 1.27, 0.155, ink);
    f(x, y, 0.333, scale * 2.09, scale * 1.16, 0.025, deep);
    f(x, y - scale * 0.575, 0.355, scale * 2.09, 0.055, 0.03, c, 1);
    sign(f, t, x, y, 0.369, 0.79 * scale, white);
  }
  // Greedy rectangles keep the small changes in stair height, material and shelter.
  function merge(key, emit) {
    const done = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      if (done[i]) continue;
      const k = key(i);
      if (k === null) continue;
      const x = i % w,
        z = Math.floor(i / w);
      let dx = 1,
        dz = 1;
      while (x + dx < w && dx < 10 && !done[i + dx] && key(i + dx) === k) dx++;
      grow: while (z + dz < h && dz < 10) {
        for (let j = i + dz * w; j < i + dz * w + dx; j++) if (done[j] || key(j) !== k) break grow;
        dz++;
      }
      for (let q = 0; q < dz; q++) done.fill(1, i + q * w, i + q * w + dx);
      emit(x * 2 + dx, z * 2 + dz, dx * 2, dz * 2, i, k);
    }
  }
  function shells() {
    merge(
      (i) => (level[i] < 0 ? null : level[i] + (roof[i] ? 32 : 0)),
      (x, z, sx, sz, i) => {
        const y = level[i],
          useTile = roof[i] || y > 0.01;
        let mask = 0;
        for (const [step, start, inc, len, bit] of [
          [-1, i, w, sz / 2, 1],
          [1, i + sx / 2 - 1, w, sz / 2, 2],
          [-w, i, 1, sx / 2, 4],
          [w, i + (sz / 2 - 1) * w, 1, sx / 2, 8],
        ]) {
          let count = 0;
          for (let k = 0; k < len; k++) {
            let j = start + inc * k + step;
            if (heights[j] > y + 0.7) count++;
          }
          if (count >= len * 0.65) mask += bit;
        }
        box(
          x,
          (y - 0.6) / 2,
          z,
          sx,
          y + 0.6,
          sz,
          useTile ? (roof[i] ? 0x939cab : 0x889eb1) : ice,
          (useTile ? 1.56 : 1.52) + mask * 0.001,
        );
      },
    );
    merge(
      (i) => roof[i] || null,
      (x, z, dx, dz, i, Y) => {
        box(x, Y + 0.24, z, dx, 0.48, dz, edge, panel);
        box(x, Y + 0.5, z, dx, 0.066, dz, milk);
        if (Y < 9) {
          const f = dx >= dz;
          for (const s of [-1, 1]) {
            const a = x + (f ? 0 : s * (dx / 2 - 0.35)),
              o = z + (f ? s * (dz / 2 - 0.35) : 0);
            box(a, Y - 0.045, o, f ? dx : 0.23, 0.09, f ? 0.23 : dz, ink);
            box(a, Y - 0.105, o, f ? dx * 0.78 : 0.095, 0.038, f ? 0.095 : dz * 0.79, chalk, 1);
          }
          lamp(x, Y - 1.4, z, 0xffdaa8, 0.54, 6.8);
        }
      },
    );
    // The outer shell extends a full cell around all reachable spaces, including corners.
    const skin = new Uint8Array(n);
    for (let i = 0; i < n; i++)
      if (level[i] >= 0) {
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) skin[i + dx + w * dz] = 1;
        if (level[i] > 0) {
          const x = (i % w) * 2 + 1,
            z = Math.floor(i / w) * 2 + 1;
          for (const [j, ax, az] of [
            [i - 1, -1, 0],
            [i + 1, 1, 0],
            [i - w, 0, -1],
            [i + w, 0, 1],
          ]) {
            if (level[j] < 0 || level[j] >= level[i] - 0.01) continue;
            const f = face(x + ax, level[i], z + az, Math.atan2(ax, az)),
              t = level[i] - level[j];
            f(0, -t * 0.5, 0.008, 2, t, 0.016, steel, metal);
            f(0, -0.085, 0.023, 2, 0.09, 0.03, lemon, t > 1 ? warning : metal);
            f(0, 0.007, -0.058, 1.99, 0.014, 0.11, t > 1 ? lemon : milk);
          }
        }
      }
    merge(
      (i) => (level[i] < 0 && skin[i] ? heights[i] : null),
      (x, z, sx, sz, i, H) => {
        box(x, (H - 5) / 2, z, sx, H + 5, sz, 0xb1bdce, panel);
        box(x, H + 0.084, z, sx + 0.04, 0.166, sz + 0.04, steel);
        box(x, H + 0.205, z, sx + 0.08, 0.1, sz + 0.08, white, 1.52);
      },
    );
    // Continuous runs of facades. No gameplay blockers are created by trim.
    for (const [delta, dx, dz, yaw] of [
      [-w, 0, -1, 0],
      [w, 0, 1, PI],
      [-1, -1, 0, HPI],
      [1, 1, 0, -HPI],
    ]) {
      const step = dx ? w : 1;
      const wall = (i) => level[i] >= 0 && level[i + delta] < 0;
      for (let i = 0; i < n; i++) {
        if (!wall(i) || (wall(i - step) && heights[i - step + delta] === heights[i + delta])) continue;
        let len = 1;
        while (wall(i + len * step) && heights[i + len * step + delta] === heights[i + delta]) len++;
        const x = (i % w) * 2 + 1 + dx + (dx ? 0 : len - 1),
          z = Math.floor(i / w) * 2 + 1 + dz + (dx ? len - 1 : 0);
        facade(x, z, len * 2, heights[i + delta], yaw);
      }
    }
  }
  function facade(x, z, L, H, yaw) {
    const f = face(x, 0, z, yaw),
      west = x < 49,
      reactor = x <= 26 && z >= 72 && z <= 94;
    const seed = (x * 31 + z * 11 + L) % 19,
      a = reactor ? 0x47818e : west ? 0x358398 : x > 103 ? 0xe69349 : 0x48759c;
    const belt = reactor ? 4.38 : Math.min(H - 1.75, 3.72);
    const deepIce = x >= 140 || x <= 4 || z <= 4 || z >= 144;
    const width = L - 0.054;
    if (deepIce) {
      f(0, H * 0.5, 0.035, width, H, 0.07, 0x749aba, glacier);
      f(0, 0.62, 0.075, width, 1.24, 0.15, steel);
      f(0, 1.24, 0.13, L, 0.09, 0.16, lemon);
      return;
    }
    f(0, 0.35, 0.038, width, 0.7, 0.082, steel);
    f(0, 0.115, 0.09, width, 0.23, 0.08, edge);
    f(0, 0.726, 0.053, width, 0.05, 0.115, tin);
    f(0, belt, 0.029, width, reactor ? 1.12 : 0.68, 0.066, a, panel);
    f(0, belt - 0.52, 0.033, width, 0.065, 0.075, reactor ? sea : edge);
    f(0, H - 0.28, 0.108, L, 0.49, 0.22, edge);
    f(0, H - 0.64, 0.062, width, 0.2, 0.132, tin);
    const bays = Math.max(1, Math.floor(L / 4.5)),
      bay = L / bays;
    for (let j = 0; j < bays; j++) {
      const u = -L / 2 + bay * (j + 0.5);
      if (bay > 3.6 && H > 5.6) {
        const win = seed % 4 !== 1 && !reactor,
          len = bay * 0.76,
          yt = reactor ? 7.5 : H - 1.65;
        if (win) {
          f(u, yt, 0.06, len + 0.23, 1.13, 0.12, edge);
          f(u, yt, 0.13, len, 0.92, 0.045, seed % 3 === 1 ? 0xedaf75 : 0x477897, glass);
          f(u, yt - 0.52, 0.163, len + 0.23, 0.1, 0.078, milk);
          f(u + len * 0.16, yt, 0.174, 0.084, 1.01, 0.067, steel);
        } else {
          f(u, yt, 0.051, bay * 0.61, 1, 0.118, steel);
          f(u, yt, 0.124, bay * 0.61 - 0.14, 0.84, 0.047, edge, grille);
          f(u, yt + 0.525, 0.09, bay * 0.61, 0.076, 0.17, milk);
        }
        if ((j + seed) % 3 === 0 && !reactor) {
          f(u, 2.75, 0.09, 1.42, 0.23, 0.18, edge);
          f(u, 2.77, 0.189, 1.27, 0.116, 0.034, chalk, 1);
        }
      }
      const u0 = u - bay * 0.5 + 0.14;
      f(u0, H / 2, 0.089, 0.215, H, 0.178, steel);
      if (L >= 4) {
        f(u0, 1.05, 0.154, 0.278, 2.1, 0.11, edge);
        f(u0, 2.2, 0.152, 0.258, 0.2, 0.12, milk);
      }
    }
  }
  function door(x, z, yaw, width, height, id) {
    const f = face(x, 0, z, yaw);
    f(0, height * 0.5, 0.094, width + 0.35, height + 0.36, 0.18, edge);
    f(0, height * 0.5, 0.186, width, height, 0.037, steel, grille);
    f(0, height * 0.54, 0.218, width, 0.17, 0.042, lemon);
    f(0, height + 0.1, 0.194, width + 0.74, 0.32, 0.214, ink);
    f(0, height + 0.12, 0.308, width * 0.68, 0.117, 0.035, chalk, 1);
    for (const s of [-1, 1]) {
      f(s * (width / 2 + 0.089), height * 0.5, 0.208, 0.29, height, 0.13, tin);
      f(s * (width / 2 + 0.089), 0.5, 0.282, 0.285, 0.91, 0.024, lemon, warning);
    }
    if (id) sign(f, id, 0, height * 0.7, 0.249, 0.78, milk);
  }
  const freight = [0xf09537, 0x58b594, 0xb5bfd1, 0xe2b344, 0x518fbc];
  function cargo(x, y, z, w, d, tone, snow = true) {
    const c = freight[tone % freight.length],
      h = 2.7;
    box(x, y + h * 0.5, z, w - 0.07, h - 0.1, d - 0.07, c, ribs);
    for (const s of [-1, 1]) {
      box(x + s * (w * 0.5 - 0.064), y + 1.35, z, 0.13, h, d, c, ribs);
      box(x, y + 1.35, z + s * (d * 0.5 - 0.066), w - 0.22, h, 0.133, c, ribs);
      for (const t of [-1, 1])
        box(x + s * (w / 2 - 0.092), y + 1.35, z + t * (d / 2 - 0.092), 0.198, 2.69, 0.194, c);
    }
    for (const v of [0.092, h - 0.082]) box(x, y + v, z, w + 0.016, 0.158, d + 0.016, c);
    if (snow) box(x, y + h - 0.012, z, w - 0.15, 0.068, d - 0.17, white, 1.52);
    for (let j = 0; j < 4; j++) {
      const span = j % 2 ? d : w,
        dep = j % 2 ? w : d;
      const f = face(x, y, z, j * HPI);
      const skin = dep * 0.5 + 0.012;
      if (span > dep || (span === dep && j % 2)) {
        f(0, 1.35, skin, Math.min(2.31, span - 0.45), 2.31, 0.046, c, stamp);
        for (const k of [-1, 1]) {
          f(k * (span * 0.5 - 0.61), 2.48, skin, 0.82, 0.122, 0.037, lemon, warning);
          f(k * (span * 0.5 - 0.23), 0.24, skin, 0.144, 0.313, 0.031, edge);
        }
        f(0.34 * span, 0.56, skin, 0.66, 0.28, 0.034, milk);
        f(0.34 * span, 0.57, skin + 0.023, 0.5, 0.055, 0.025, edge);
      } else {
        for (const s of [-1, 1]) {
          const u = s * (span * 0.25 - 0.042);
          f(u, 1.35, skin, span * 0.5 - 0.143, 2.29, 0.04, steel);
          f(u, 1.35, skin + 0.03, span * 0.5 - 0.224, 2.2, 0.047, c);
          f(s * 0.258, 1.35, skin + 0.086, 0.058, 2.28, 0.094, tin);
          for (const Y of [0.42, 2.18]) f(s * (span * 0.5 - 0.11), Y, skin + 0.068, 0.264, 0.132, 0.11, edge);
          f(s * 0.258, 1.15, skin + 0.145, 0.19, 0.108, 0.05, edge);
          f(s * (span * 0.5 - 0.33), 2.365, skin + 0.064, 0.47, 0.133, 0.033, lemon, warning);
        }
        f(span * 0.276, 1.55, skin + 0.078, 0.47, 0.308, 0.037, chalk);
        f(span * 0.276, 1.56, skin + 0.108, 0.32, 0.083, 0.026, ink);
      }
    }
  }
  function cellBox(x, z, y, h) {
    box(x, y + h / 2, z, 1.97, h, 1.97, ink);
    for (let j = 0; j < 4; j++) {
      const f = face(x, y, z, j * HPI);
      f(0, h * 0.5, 0.987, 1.81, h - 0.16, 0.027, 0x49dfba, energy);
      f(0, h * 0.5, 1.004, 1.65, h - 0.31, 0.014, 0x60f3c0, energy);
      stroke(f, -0.9, 0.076, 0.9, h - 0.076, 1.015, 0.14, edge);
      stroke(f, -0.89, h - 0.08, 0.89, 0.08, 1.022, 0.091, edge);
      f(0, h * 0.5, 1.033, 0.31, 0.31, 0.036, ink, metal, 0.785);
      f(0, h * 0.5, 1.06, 0.133, 0.133, 0.019, teal, 1, 0.785);
    }
    box(x, y + h, z, 1.76, 0.012, 1.76, teal, energy);
    box(x, y + h + 0.016, z, 2.44, 0.032, 0.14, edge, metal, 0.785);
    lamp(x, y + h * 0.78, z, 0x4effca, 0.5, 4);
  }
  function locker(x, y, z, w, d, h, type) {
    const bright = type === "locker",
      c = bright ? 0xc6baa8 : steel;
    box(x, y + h * 0.5, z, w - 0.084, h, d - 0.084, c);
    box(x, y + 0.09, z, w, 0.18, d, ink);
    box(x, y + h - 0.065, z, w, 0.13, d, bright ? tin : edge);
    for (let j = 0; j < 4; j++) {
      const a = j % 2 ? d : w,
        t = (j % 2 ? w : d) / 2,
        f = face(x, y, z, j * HPI);
      f(0, h * 0.48, t - 0.011, a - 0.31, h - 0.49, 0.067, edge);
      f(
        0,
        h * 0.48,
        t + 0.028,
        a - 0.46,
        h - 0.63,
        0.047,
        bright ? tin : 0x405474,
        type === "rack" ? grille : metal,
      );
      f(0, h - 0.225, t + 0.05, a - 0.37, 0.095, 0.024, bright ? chalk : amber, 1);
      if (type !== "rack") {
        const q = h * 0.5 - 0.32;
        for (const k of [-1, 1]) {
          const u = k * (a * 0.5 - 0.205);
          stroke(f, u, h * 0.48 - q, u - k * (a * 0.31), h * 0.48, t + 0.06, 0.085, edge);
          stroke(f, u, h * 0.48 + q, u - k * (a * 0.31), h * 0.48, t + 0.063, 0.085, edge);
        }
        f(0, h * 0.48, t + 0.078, 0.55, 0.334, 0.084, ink);
        f(0, h * 0.48, t + 0.132, 0.3, 0.08, 0.031, bright ? amber : azure, 1);
      }
    }
  }
  function turbine() {
    // The reactor has a terraced column around an illuminated core. The flanges
    // stay within the 4 x 4 collision footprint at shoulder height.
    box(14, 5.4, 80, 3.9, 10.8, 3.9, 0x336079);
    for (let j = 0; j < 4; j++) {
      const f = face(14, 0, 80, j * HPI);
      f(0, 5.9, 1.955, 3.17, 9.8, 0.072, 0x244253);
      f(0, 5.7, 2.005, 2.82, 8.34, 0.069, 0x3d91a7, panel);
      f(0, 5.9, 2.05, 1.46, 7.06, 0.061, ink);
      f(0, 6.08, 2.093, 0.65, 6.52, 0.061, 0x58cfee, energy);
      for (const s of [-1, 1]) {
        f(s * 1.68, 4.94, 2.012, 0.35, 9.88, 0.2, steel);
        f(s * 1.68, 6.25, 2.14, 0.11, 4.32, 0.08, 0x9fe4ff, 1);
        f(s * 0.56, 6, 2.117, 0.073, 6.92, 0.12, tin);
        f(s * 1.22, 7.62, 2.13, 0.148, 2.32, 0.115, 0x265069);
      }
      f(0, 2.06, 2.039, 3.09, 1.62, 0.094, edge);
      f(0, 2.05, 2.108, 2.66, 1.22, 0.092, tin, grille);
      for (let k = 0; k < 6; k++) f(0, 3.67 + 0.79 * k, 2.15, 0.98, 0.094, 0.078, ink);
      f(0, 8.96, 2.11, 2.23, 1.63, 0.14, deep);
      sign(f, "A", 0, 8.96, 2.21, 1.06);
      f(0, 3.08, 2.19, 2.97, 0.109, 0.076, amber, 1);
    }
    for (const [y, h, s, c] of [
      [0.25, 0.5, 4, edge],
      [3.4, 0.26, 4.34, steel],
      [3.59, 0.096, 4.25, tin],
      [8.1, 0.31, 4.5, ink],
      [9.99, 1.07, 4.7, steel],
      [10.54, 0.43, 5.2, edge],
    ])
      box(14, y, 80, s, h, s, c);
    for (const r of [-1, 1]) {
      box(20, 9.66, 80 + r * 0.84, 8, 0.46, 0.5, steel);
      box(20, 9.41, 80 + r * 0.84, 7.52, 0.055, 0.124, 0xd2f9ff, 1);
      box(14 + r * 0.81, 9.68, 86.99, 0.47, 0.47, 10.12, ink);
    }
    lamp(16.8, 3.68, 82.9, 0x56efff, 1.24, 7);
    lamp(11, 3.1, 79, 0x73e3ff, 0.88, 5);
  }
  function fountain() {
    const x = 72,
      z = 62;
    for (const [y, h, d, c, m] of [
      [0.11, 0.22, 4, edge, metal],
      [0.3, 0.16, 3.92, tin, metal],
      [0.59, 0.42, 3.76, steel, grille],
      [0.87, 0.15, 3.92, teal, 1],
      [1.06, 0.24, 4, milk, metal],
      [1.24, 0.145, 3.68, azure, energy],
    ])
      box(x, y, z, d, h, d, c, m);
    box(x, 1.69, z, 3.92, 0.87, 3.92, 0x4286a5, frost);
    box(x, 2.52, z, 3.85, 0.86, 3.85, 0x5695c6, frost);
    for (let k = 0; k < 9; k++) {
      const yaw = k * PI * 0.25,
        rr = k ? 1.11 : 0,
        d = k ? 0.82 : 1.37,
        H = k ? 1.58 + ((k * 53) % 19) / 15 : 3.2;
      box(
        x + rr * Math.sin(yaw),
        1.06 + H * 0.5,
        z + rr * Math.cos(yaw),
        d,
        H,
        d * 0.68,
        k % 2 ? 0x3587b2 : 0x74e2f5,
        frost,
        yaw,
        k ? 0.27 : -0.076,
        k % 2 ? 0.13 : -0.09,
      );
    }
    for (let j = 0; j < 4; j++) {
      const f = face(x, 0, z, j * HPI);
      for (const s of [-1, 1]) f(s * 1.72, 1.12, 1.918, 0.311, 2.24, 0.16, ink);
      f(0, 1.6, 1.861, 3.56, 0.625, 0.105, deep, glass);
      f(0, 1.94, 1.881, 3.74, 0.116, 0.174, tin);
      f(0, 0.55, 1.94, 1.64, 0.22, 0.112, amber, warning);
      lamp(x + Math.sin(j * HPI) * 2.42, 1.8, z + Math.cos(j * HPI) * 2.42, 0x36baff, 0.58, 4.2);
    }
  }
  function equipment() {
    for (const { x, y, z, w, d, H, k, variant } of props) {
      if (k === "cargo") {
        const count = Math.round(H / 2.7);
        for (let j = 0; j < count; j++)
          cargo(x, y + 2.7 * j, z, w, d, j === count - 1 ? variant : j ? 1 : 2, j === count - 1);
      } else if (k === "cell") cellBox(x, z, y, H);
      else if (k === "turbine") turbine();
      else if (k === "fountain") fountain();
      else locker(x, y, z, w, d, H, k);
    }
  }
  // Rail-mounted emergency lights and painted alleys frame each plant zone.
  function footprint(x, z, w, d, c) {
    for (let j = 0; j < 4; j++) {
      const f = face(x, 0, z, j * HPI),
        L = j % 2 ? d : w,
        t = (j % 2 ? w : d) * 0.5;
      f(0, 0.009, t - 0.075, L, 0.018, 0.152, edge);
      f(0, 0.022, t - 0.075, L - 0.16, 0.012, 0.056, c, 1);
      for (const s of [-1, 1]) {
        f(s * (L / 2 - 0.73), 0.023, t - 0.25, 1.4, 0.028, 0.15, c);
        f(s * (L / 2 - 0.19), 0.037, t - 0.185, 0.32, 0.05, 0.3, ink);
        f(s * (L / 2 - 0.19), 0.067, t - 0.185, 0.194, 0.019, 0.178, c, 1);
      }
    }
  }
  function belt(x, z, width, depth, c) {
    box(x, 0.008, z, width, 0.016, depth, c);
  }
  function hall() {
    footprint(17, 83, 14, 14, azure);
    footprint(127, 100, 18, 12, lemon);
    // Recessed amber service strips and bright panel joints against the cold metal.
    for (const x of [10.63, 18.44, 23.25]) {
      const z = x === 18.44 ? 85 : 83,
        d = x === 18.44 ? 8 : 12.8;
      box(x, 0.013, z, 0.64, 0.024, d, edge);
      box(x, 0.03, z, 0.41, 0.014, d - 0.17, 0xffbc68, 1);
      for (let j = 0; j < d - 0.05; j += 0.275) box(x, 0.042, z - 0.5 * d + j, 0.57, 0.021, 0.067, steel);
    }
    for (const z of [76.4, 83.6, 89.5]) {
      box(17, 10.41, z, 18, 0.78, 0.61, steel);
      box(17, 10.02, z, 18, 0.132, 0.74, edge);
      for (const x of [11.4, 21.5]) {
        box(x, 9.89, z, 4.88, 0.163, 0.428, ink);
        box(x, 9.78, z, 4.65, 0.087, 0.26, white, 1);
      }
    }
    for (const x of [11, 21]) {
      box(x, 10.69, 82.02, 3.32, 0.11, 18.92, 0x80a7bb, glass);
      for (const s of [-1, 1]) box(x + s * 1.51, 10.47, 82, 0.097, 0.05, 18.92, 0xe1faff, 1);
    }
    // Angled jackets, high observation windows and ducts in the north wall.
    for (const [x, z, yaw, L] of [
      [17, 72, 0, 13],
      [8, 82, HPI, 14],
      [17, 94, PI, 16],
      [26, 85, -HPI, 5.6],
    ]) {
      const f = face(x, 0, z, yaw);
      f(0, 5.74, 0.18, L, 0.53, 0.39, ink);
      f(0, 5.71, 0.383, L, 0.068, 0.042, 0x7595ab);
      f(0, 6.93, 0.155, L, 1.84, 0.244, edge);
      const ct = Math.ceil(L / 3);
      for (let k = 0; k < ct; k++) {
        const u = ((k + 0.5) * L) / ct - L * 0.5;
        f(u, 6.91, 0.313, L / ct - 0.13, 1.54, 0.1, k % 4 === 0 ? 0xf4a263 : 0x548ca3, glass);
        f(u, 7.54, 0.377, L / ct - 0.27, 0.06, 0.034, chalk, 1);
      }
      f(0, 7.95, 0.162, L, 0.254, 0.406, tin);
      for (const s of [-1, 1]) {
        const u = s * L * 0.41;
        f(u, 7.88, 0.392, 0.55, 4.79, 0.52, steel);
        f(u, 5.69, 0.407, 1.45, 0.78, 0.57, deep, metal, s * 0.65);
        f(u, 4.88, 0.37, 0.57, 1.23, 0.43, deep);
        f(u, 4.17, 0.25, 0.62, 0.18, 0.56, chalk, 1);
      }
    }
    const a = face(17, 0, 72, 0);
    a(0, 3.4, 0.115, 5.26, 4.47, 0.225, deep, panel);
    a(0, 3.4, 0.251, 4.83, 4.25, 0.08, sea);
    sign(a, "A", 0, 3.63, 0.301, 2.59);
    a(0, 1.95, 0.315, 3.41, 0.16, 0.068, lemon, warning);
    door(8, 78, HPI, 4.57, 3.68, "01");

    const entry = face(26, 0, 81, -HPI);
    entry(0, 6.94, 0.02, 6, 3.04, 0.41, steel);
    entry(0, 5.47, 0.09, 6.1, 0.25, 0.61, ink);
    entry(0, 5.31, 0.13, 5.91, 0.094, 0.38, amber, 1);
    for (const s of [-1, 1]) entry(2.97 * s, 5.01, 0.23, 0.31, 1.52, 0.62, edge, metal, -s * 0.72);
    for (const [x, y, z, c] of [
      [19, 2, 86, 0xff984b],
      [11.3, 1.6, 85, 0xffbc71],
      [18, 3.1, 74, 0x88f8ff],
      [23.6, 1, 81, 0xffaa5d],
      [17, 4, 90, 0x96eaff],
    ])
      lamp(x, y, z, c, 1.1, 6.3);
    // Exposed trunks under the gallery.
    for (const x of [13, 19, 23]) {
      const f = face(x, 0, 90, PI);
      f(0, 1.14, 0.043, 3.68, 1.87, 0.086, edge);
      f(0, 1.14, 0.11, 3.42, 1.5, 0.08, steel, grille);
      f(0, 1.89, 0.199, 3.33, 0.073, 0.09, amber, 1);
    }
    for (const s of [-1, 1]) {
      const q = s === 1 ? 0 : PI;
      const f = face(s === 1 ? 37.58 : 36, 0, s === 1 ? 100 : 114, q);
      f(0, 3.7, 0.2, 6.74, 3.38, 0.207, ink);
      f(0, 3.7, 0.34, 6.3, 3.04, 0.12, deep);
      for (let k = -1; k <= 1; k++) {
        const y = 2.92 + k * 0.7;
        stroke(f, -2.6, y, -1.15, y + 1.17, 0.451, 0.136, azure, 1);
        stroke(f, -1.15, y + 1.17, 0.18, y + 0.17, 0.452, 0.136, azure, 1);
        stroke(f, 0.18, y + 0.17, 1.36, y + 0.98, 0.453, 0.136, teal, 1);
        stroke(f, 1.36, y + 0.98, 2.61, y + 0.04, 0.454, 0.136, teal, 1);
      }
    }
  }
  function crane(x, z) {
    const gold = 0xf2a445;
    for (const [u, y] of [
      [-13, 0],
      [13, 0],
    ]) {
      box(x + u, 7, z, 1.75, 14, 2.34, steel);
      box(x + u, 10, z, 1.82, 5, 2.45, gold);
      box(x + u, 12.84, z, 2.26, 0.97, 2.86, ink);
      box(x + u, 14.51, z, 2.52, 0.14, 2.97, lemon);
      box(x + u, 14.84, z, 0.29, 0.51, 0.29, ember, 1);
    }
    box(x, 13.72, z, 35, 1.16, 2.52, gold);
    box(x, 14.352, z, 35, 0.13, 2.6, milk);
    box(x, 13.044, z, 34.8, 0.21, 2.27, edge);
    for (const s of [-1, 1]) {
      const f = face(x, 0, z, s === 1 ? 0 : PI);
      f(0, 13.74, 1.3, 33, 0.665, 0.057, 0xb7642f);
      f(0, 14.02, 1.35, 33, 0.146, 0.106, lemon);
      for (let i = -16; i < 17; i += 4) f(i, 13.73, 1.36, 0.168, 0.88, 0.139, gold);
      f(0, 15.8, 1, 33, 0.105, 0.11, gold);
      f(0, 15.1, 1, 33, 0.078, 0.084, gold);
      for (let i = -16; i <= 16; i += 2) f(i, 15.08, 1, 0.076, 1.44, 0.084, gold);
      for (const k of [-1, 1]) {
        f(k * 10.82, 10.93, 0.55, 1.14, 6.18, 1.02, gold, metal, k * 0.79);
        f(k * 15, 13.7, 1.421, 1.44, 0.51, 0.046, lemon, warning);
        f(k * 7.2, 13.04, 1.09, 2.1, 0.176, 0.73, chalk, 1);
      }
      f(8.44, 16.13, 0, 0.195, 17.17, 0.19, edge, metal, 1.328);
    }
    box(x + 0.44, 16.17, z, 1, 4.13, 1, steel);
    box(x + 0.44, 18.26, z, 1.19, 0.213, 1.21, amber);
    box(x + 0.44, 18.5, z, 0.25, 0.27, 0.25, ember, 1);
    box(x - 9.7, 11.56, z, 3.12, 2.57, 2.56, edge);
    box(x - 9.7, 11.91, z, 3.21, 1.36, 2.62, 0x5594ac, glass);
    box(x - 9.7, 10.65, z, 3.34, 0.78, 2.74, gold);
    box(x + 3, 12.47, z, 3.44, 1.08, 3.08, steel);
    box(x + 3, 12.31, z, 3.51, 0.26, 3.2, lemon, warning);
    for (const d of [-1, 1]) {
      box(x + 3 + d * 0.744, 10.42, z, 0.077, 4.14, 0.077, ink);
      box(x + 3 + d * 0.744, 8.26, z, 0.41, 0.86, 0.46, gold);
    }
    box(x + 3, 8.26, z, 2.12, 0.47, 0.74, lemon, warning);
    box(x + 3, 7.93, z, 2.25, 0.18, 0.79, edge);
  }
  function control(x, z, H, skin) {
    const f = H / 20;
    box(x, H * 0.5, z, 3.71, H, 3.71, steel);
    for (const [y, sz, h, c, m] of [
      [H - 5, 4.41, 1.9, skin],
      [H - 3.95, 5.76, 0.58, ink],
      [H - 3.54, 6.48, 0.42, tin],
      [H - 3.19, 6.94, 0.23, skin],
      [H - 1.92, 6.56, 2.21, 0x466580, glass],
      [H - 0.66, 7.42, 0.31, edge],
      [H - 0.39, 7.61, 0.17, milk],
      [H, 5.6, 0.65, steel],
    ])
      box(x, y, z, sz, h, sz, c, m);
    for (let j = 0; j < 4; j++) {
      const g = face(x, 0, z, j * HPI);
      for (let k = -1; k <= 1; k++) g(k * 3.22, H - 1.93, 3.24, 0.21, 2.37, 0.229, edge, metal, -0.083 * k);
      g(0, H - 1.04, 3.341, 5.52, 0.097, 0.04, 0xffd69b, 1);
      g(0, H - 3.72, 3.21, 3.82, 0.084, 0.32, white, 1);
      g(0, H - 7.81, 1.915, 0.264, 3.57, 0.159, skin);
    }
    box(x, H + 2.44, z, 0.222, 5.3 * f, 0.222, ink);
    box(x, H + 2.3, z, 3.1, 0.16, 0.24, tin);
    box(x, H + 2.78 * f + 2.44, z, 0.23, 0.33, 0.23, ember, 1);
    box(x + 1.53, H + 0.99, z - 1.2, 1.21, 1.47, 1.78, edge, grille);
  }
  function glacierRange() {
    // Several tilted planes form each chunk of the calving glacier.
    const noise = (k) => 0.5 + 0.5 * Math.sin(k * 132.47 + Math.cos(k * 21.01) * 24.36);
    for (let k = 0; k < 52; k++) {
      const j = Math.floor(k / 13),
        side = j * HPI,
        u = ((k % 13) - 6) * 14,
        dist = 86 + noise(k) * 8;
      const x = 74 + u * Math.cos(side) + Math.sin(side) * dist,
        z = 74 - u * Math.sin(side) + Math.cos(side) * dist;
      const h = 12 + noise(k + 91) * 20;
      box(
        x,
        h * 0.34,
        z,
        19,
        h * 1.42,
        14,
        0x6d94b8,
        glacier,
        side + 0.4 * noise(k + 617),
        0.13,
        0.51 * (noise(k + 42) - 0.5),
      );
      box(x, h * 0.55, z, 15, h * 0.72, 13, 0xa1c7d8, glacier, side + 0.31, 0.18, 0.71 * (noise(k + 141) - 0.5));
      box(x, h - 0.35, z, 23, 2.6, 17, white, glacier, side, 0.112, 0.54 * (noise(k + 42) - 0.5));
      box(x + 4, h * 0.43, z - 6, 6, h * 1.21, 6, 0x7ba2c9, glacier, side + 0.48, -0.13, -0.18);
    }
    for (const [x, z, H, angle] of [
      [146, 82, 17, 0.45],
      [144, 92, 15, 0.16],
      [146, 106, 23, 0.65],
      [122, 60, 19, 0.34],
      [111, 64, 14, 0.37],
      [100, 70, 17, 1.46],
      [38, 30, 16, 0.2],
      [71, 1, 17, 0.61],
      [65, 9, 21, 0.12],
      [88, 15, 16, 0.32],
      [67, 37, 22, 0.32],
      [57, 38, 18, 0.04],
      [44, 56, 14, 0.24],
      [82, 50, 14, 0.43],
      [91, 53, 15, 0.44],
      [58, 60, 13, 0.38],
      [82, 118, 17, 0.33],
      [98, 115, 19, 0.04],
      [58, 129, 21, 0.47],
      [91, 134, 23, 0.04],
    ]) {
      if (at(x, z) >= 0) continue;
      for (let k = -1; k <= 1; k++) {
        let ht = H * (1 - 0.11 * Math.abs(k));
        box(
          x + k * 2,
          ht * 0.5 + 4,
          z + Math.sin(k) * 1.4,
          5.32,
          ht - 7.6,
          5.3,
          0x73a1c2,
          glacier,
          angle + k * 0.18,
          0.05,
          0.18 * k,
        );
        box(
          x + k * 2.1,
          ht,
          z + Math.sin(k) * 1.4,
          5.7,
          1.33,
          5.5,
          white,
          glacier,
          angle + k * 0.18,
          0.05,
          0.18 * k,
        );
      }
    }
  }
  function stations() {
    crane(126, 81.98);
    control(106, 97, 20.5, 0xf69d46);
    control(88, 39, 19.9, sea);
    control(46, 80, 18.5, amber);
    // North departure terminal with paired route indicators.
    door(76, 2, 0, 5.1, 3.4, "07");
    box(73.3, 4.4, 27.9, 12, 2, 0.4, steel);
    box(73.3, 5.48, 27.91, 12.24, 0.18, 0.64, white, 1.52);
    box(73.3, 3.34, 27.91, 12.1, 0.16, 0.53, edge);
    box(73.3, 3.27, 27.86, 5.86, 0.065, 0.24, chalk, 1);
    for (const x of [68.57, 78.3]) box(x, 4.9, 28.12, 0.44, 2.96, 0.58, edge);
    badge(face(70.8, 0, 27.71, PI), "A>", 0, 4.4, 1.48, azure);
    badge(face(75.8, 0, 27.71, PI), "<B", 0, 4.4, 1.48, lemon);
    function backing(x, z, angle, span) {
      const nx = Math.round(Math.sin(angle)),
        nz = Math.round(Math.cos(angle));
      for (let q = -span; q <= span; q += 0.125) {
        const a = x + nz * q,
          b = z - nx * q;
        if (at(a + 0.5 * nx, b + 0.5 * nz) < 0 || at(a - 0.5 * nx, b - 0.5 * nz) >= 0) return false;
      }
      return true;
    }
    door(74.5, 120, 0, 5.82, 3.68, "02");
    badge(face(69.8, 0, 120, 0), "<A", 0, 3.56, 1.38, azure);
    badge(face(79.22, 0, 120, 0), "B>", 0, 3.56, 1.46, lemon);
    for (const [x, z, angle, tone, code, high] of [
      [42, 66, 0, azure, "A", 3],
      [26, 63, HPI, azure, "A", 3.1],
      [48, 70, PI, azure, "A>", 3.6],
      [60, 40, -HPI, azure, "M", 3.22],
      [102, 40, 0, lemon, "B", 3.22],
      [118, 52, -HPI, lemon, "B", 3.08],
      [127, 68, 0, lemon, "B", 4.04],
      [136, 73, -HPI, lemon, "B>", 3.15],
      [92, 89, HPI, lemon, "B", 3.12],
      [66, 71, HPI, azure, "A", 3.4],
      [66, 117, PI, azure, "A", 3.1],
      [100, 86, PI, lemon, "B", 3.11],
      [62, 60, HPI, azure, "M", 3.6],
      [76, 42, 0, teal, "M", 3.14],
      [94, 83, PI, lemon, "B", 3.04],
      [44, 77, HPI, azure, "A", 3.37],
      [58, 90, -HPI, azure, "A", 3],
      [63, 120, 0, azure, "A", 3.4],
      [102, 120, 0, lemon, "B", 3.44],
      [130, 118, PI, lemon, "B", 5.0],
    ]) {
      if (backing(x, z, angle, 1.56)) badge(face(x, 0, z, angle), code, 0, high, 1.43, tone);
    }
    // Cargo-bay identifiers, wheel guides and floodlights.
    const bay = face(140, 0, 96, -HPI);
    bay(0, 4.42, 0.24, 6.1, 6.39, 0.41, deep, panel);
    bay(0, 4.46, 0.51, 5.46, 5.83, 0.19, 0xe78e34, panel);
    sign(bay, "B", 0, 4.43, 0.621, 3.63);
    bay(0, 7.39, 0.7, 5.81, 0.216, 1.24, edge);
    bay(0, 7.25, 0.98, 4.86, 0.114, 0.37, white, 1);
    for (const k of [-1, 1]) bay(2.89 * k, 4.27, 0.53, 0.198, 6.24, 0.25, ink);
    lamp(138.1, 6, 96, 0xffc879, 0.9, 6);
    const bmark = face(119, 0, 84, 0);
    bmark(0, 7.04, 0.23, 5.72, 2.84, 0.42, deep);
    bmark(0, 7.04, 0.476, 5.5, 2.5, 0.106, steel);
    sign(bmark, "B 02", 0, 7.03, 0.572, 1.41);
    bmark(0, 5.88, 0.594, 5.61, 0.158, 0.154, lemon, 1);
    for (const [x, z, a] of [
      [108, 96, HPI],
      [116, 106, -HPI],
      [95, 40, 0],
      [42, 54, HPI],
      [36, 98, PI],
      [38, 39, HPI],
      [58, 88, 0],
      [75, 56, 0],
      [82, 74, -HPI],
      [66, 56, HPI],
      [80, 78, -HPI],
      [112, 46, PI],
      [104, 70, HPI],
    ]) {
      if (backing(x, z, a, 2.12)) door(x, z, a, 3.49, 3.32, "02");
    }
    // Upper window cladding leaves the view and the stair lane unobstructed.
    for (const [x, z, width, H] of [
      [76, 96, 12, 7.8],
      [124, 112, 16, 7.6],
      [61, 54, 6, 5.6],
      [98, 94, 4, 5.7],
      [111, 64, 3, 5.7],
    ]) {
      box(x, H - 0.21, z, width, 0.54, 0.41, deep);
      box(x, H - 0.541, z, width - 0.36, 0.115, 0.327, 0x92eaff, 1);
      for (const s of [-1, 1])
        box(x + s * width * 0.46, H - 0.66, z, 0.38, 1.45, 0.4, tin, metal, 0, 0, -s * 0.68);
    }
    for (const s of [-1, 1]) {
      belt(75 + s * 2.06, 19, 0.12, 20, s === 1 ? lemon : azure);
      belt(73 + s * 2.45, 133, 0.12, 14, s === 1 ? lemon : azure);
      belt(71 + s * 4.63, 62, 0.117, 11, lemon);
      belt(125 + s * 2.6, 87, 0.136, 13, lemon);
      belt(47 + s * 3.2, 56, 0.13, 11, azure);
    }
    // A bank of round-ended pipe bundles on the upper roofline.
    for (const [x, z, yaw] of [
      [73, 38, 0],
      [92, 72, 0],
      [43, 36, 0],
      [97, 111, PI],
      [70, 117, PI],
      [50, 84, 0],
      [116, 83, 0],
      [124, 57, 0.5],
    ]) {
      if (at(x, z) >= 0) continue;
      const H = wallHeight(x, z);
      const f = face(x, H, z, yaw);
      f(0, 1, 0, 6.5, 2.3, 3.88, tin, panel);
      f(0, 1, 1.94, 5.9, 1.58, 0.16, edge, grille);
      f(0, 2.24, 0, 6.67, 0.24, 4, white, 1.52);
      for (let i = 0; i < 3; i++) {
        f(-2.27 + i * 1.32, 3.07, 0, 0.98, 1.51, 0.98, steel);
        f(-2.27 + i * 1.32, 3.81, 0, 1.08, 0.17, 1.08, milk);
      }
      f(2.71, 4.27, 0, 0.098, 4.75, 0.096, ink);
      f(2.71, 6.64, 0, 0.154, 0.21, 0.14, ember, 1);
      f(2.71, 4.83, 0, 1.16, 0.084, 0.06, steel);
    }
  }
  function staticWorld(batch) {
    b = batch;
    try {
      shells();
      equipment();
      hall();
      stations();
      glacierRange();
    } finally {
      b = null;
    }
  }
  return {
    def,
    theme,
    bake,
    at,
    level,
    roof,
    props,
    safeCell,
    install,
    material,
    // The centre of Mid Fountain is exposed ice above the alloy housing.
    isIce(i,y) {
      const x=(i%w)*2+1,z=Math.floor(i/w)*2+1;
      return (x>=70 && x<74 && z>=60 && z<64 && y>=2) ||
        (level[i]<0 && (x<6||x>140||z<4||z>144) && y>1.24);
    },
    staticWorld,
    route,
    pois,
    label,
    map,
    labels,
  };
}

const IceRush550 = createIceRush550();
