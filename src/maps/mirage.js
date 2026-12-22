// Mirage Relay • north is −Z. Coordinates in metres, snapped to the game's two-metre cells.
// The same layout drives movement, ray hits, bot paths, the overhead chart and static geometry.
function createMirage557() {
  const w = 72,
    h = 79,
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
  const brim = 1.02,
    waterY = 0.96;
  function prop(l, t, r, b, k, H, variant = 0) {
    const y = at(l + 1, t + 1);
    rect(l, t, r, b, (i, x, z) => {
      if (level[i] < 0 || blocks[i] || level[i] !== y) throw Error("Mirage obstacle at " + x + "," + z);
      plan[i] = H < 1.5 ? "x" : "X";
      const edge = k === "water" && (x !== (l + r) / 2 || z !== (t + b) / 2);
      blocks[i] = edge ? brim : H;
    });
    props.push({ x: (l + r) / 2, z: (t + b) / 2, w: r - l, d: b - t, k, H, y, variant });
  }
  // North citadel. The east ramp ends in a one-way drop onto A.
  floor(60, 10, 80, 24);
  floor(62, 6, 78, 14);
  floor(64, 4, 76, 8);
  floor(60, 20, 66, 30);
  floor(74, 20, 80, 30);
  floor(18, 26, 62, 32);
  floor(78, 26, 104, 32);
  floor(68, 22, 72, 36);
  floor(64, 32, 76, 44);
  floor(66, 42, 72, 48);
  floor(82, 30, 88, 44);
  floor(84, 40, 94, 44);
  floor(90, 26, 104, 32, (x) => 0.18 * (x - 89));
  floor(104, 26, 116, 34, 2.52);
  floor(108, 32, 114, 38, 2.52);
  // B Hall loops through Elbow, or descends directly into the freight court.
  floor(18, 28, 22, 42);
  floor(8, 38, 20, 44);
  floor(8, 42, 14, 52);
  floor(12, 46, 26, 52);
  floor(38, 30, 42, 46);
  floor(22, 34, 40, 56);
  floor(16, 52, 30, 60);
  floor(34, 54, 40, 56);
  floor(20, 58, 26, 64);
  floor(18, 62, 30, 70);
  floor(8, 62, 20, 70);
  floor(12, 68, 18, 90);
  floor(14, 84, 46, 90);
  floor(12, 90, 32, 100);
  floor(16, 100, 34, 104);
  floor(20, 104, 36, 108);
  floor(18, 88, 32, 94);
  floor(32, 96, 34, 102);
  // West exit has an upper arch to Hookah / Bazaar and a lower arch to Fountain / B Link.
  floor(42, 64, 54, 88);
  floor(40, 80, 46, 88);
  floor(36, 66, 58, 70);
  floor(30, 66, 40, 76);
  floor(32, 64, 38, 66);
  floor(32, 56, 40, 62, 1.8);
  floor(32, 62, 40, 72, (_, z) => 1.8 - 0.18 * (z - 61));
  // The two market hallways connect opposite ends of the bazaar.
  floor(56, 46, 78, 78);
  floor(40, 48, 56, 56);
  floor(78, 50, 84, 54);
  floor(78, 46, 90, 52);
  floor(78, 50, 86, 58);
  floor(84, 54, 94, 58);
  floor(78, 58, 92, 66);
  floor(80, 66, 90, 76);
  // East site and hammam. Two separated doorways into A Exit.
  floor(90, 38, 118, 48);
  floor(92, 46, 114, 60);
  floor(112, 54, 118, 62);
  floor(90, 58, 102, 66);
  floor(106, 58, 112, 68);
  floor(106, 62, 128, 70);
  floor(118, 68, 124, 94);
  floor(106, 70, 116, 80);
  floor(114, 72, 120, 76);
  floor(112, 86, 126, 100);
  floor(122, 76, 136, 80);
  floor(124, 82, 136, 86);
  floor(130, 76, 138, 86);
  // A Short. The relay is recessed into the north wall to keep the critical path clear.
  floor(84, 74, 90, 84);
  floor(72, 80, 102, 86);
  floor(94, 84, 102, 94);
  floor(78, 76, 82, 82);
  floor(92, 92, 112, 100);
  floor(98, 98, 108, 116);
  // Spawn routes and central link. Wide offset terraces smooth out the bends.
  floor(44, 86, 52, 96);
  floor(50, 92, 72, 96);
  floor(56, 96, 62, 104);
  floor(66, 76, 72, 94);
  floor(32, 100, 68, 108);
  floor(58, 104, 68, 118);
  floor(60, 116, 70, 122);
  floor(64, 120, 74, 126);
  floor(68, 124, 78, 130);
  floor(72, 128, 82, 140);
  floor(94, 112, 108, 120);
  floor(90, 118, 104, 124);
  floor(86, 122, 100, 128);
  floor(84, 126, 96, 132);
  floor(80, 130, 92, 140);
  floor(72, 138, 90, 148);
  floor(76, 146, 86, 152);
  floor(64, 108, 74, 114);
  floor(70, 110, 80, 116);
  floor(76, 112, 90, 118);
  floor(86, 110, 98, 116);
  // Setbacks separate adjacent rooms. Every opening below is at least two cells across.
  function wall(x, z, X, Z) {
    rect(x, z, X, Z, (i) => {
      plan[i] = "#";
      level[i] = -1;
    });
  }
  wall(20, 34, 24, 38);
  wall(20, 38, 22, 46);
  wall(28, 62, 30, 70);
  wall(38, 54, 40, 56);
  wall(42, 70, 44, 74);
  wall(52, 70, 54, 74);
  wall(78, 46, 80, 50);
  wall(78, 54, 80, 60);
  wall(78, 64, 80, 66);
  wall(80, 56, 82, 60);
  wall(86, 58, 90, 60);
  wall(90, 46, 92, 54);
  wall(90, 58, 92, 62);
  wall(92, 58, 96, 60);
  wall(106, 68, 108, 70);
  wall(112, 70, 116, 72);
  wall(112, 76, 116, 78);
  wall(76, 76, 78, 78);
  wall(104, 92, 106, 96);
  wall(88, 38, 92, 40);
  // Ray-tested roofs double as weather shelters.
  cover(18, 26, 44, 32, 6.2);
  cover(64, 32, 76, 44, 6.5);
  cover(104, 26, 116, 36, 8.6);
  cover(32, 56, 40, 62, 7.8);
  cover(40, 48, 56, 56, 6.6);
  cover(78, 46, 90, 58, 6.3);
  cover(106, 62, 128, 70, 6.8);
  cover(78, 76, 82, 80, 5.4);
  cover(8, 62, 12, 70, 5.4);
  cover(42, 72, 54, 80, 5.5);
  cover(130, 76, 138, 86, 5.5);
  cover(64, 108, 100, 118, 6.7);
  cover(56, 92, 66, 96, 5.4);
  zone(74, 140, 88, 146, "T");
  zone(64, 10, 76, 16, "C");
  zone(92, 42, 112, 58, "A");
  zone(24, 36, 38, 52, "B");
  // All substantial pieces of cover are physical, including counters and all three fountains.
  prop(66, 18, 70, 20, "wood", 2.08);
  prop(70, 18, 72, 20, "bags", 1.17);
  prop(76, 12, 78, 16, "wood", 2.1);
  prop(64, 36, 66, 40, "chest", 1.21);
  prop(54, 26, 58, 28, "wood", 2.2);
  prop(26, 30, 30, 32, "bags", 1.16);
  prop(10, 38, 14, 40, "wood", 2.15);
  prop(14, 50, 18, 52, "bags", 1.17);
  prop(28, 40, 34, 44, "cargo", 2.65);
  prop(34, 42, 36, 44, "relay", 2.08);
  prop(30, 44, 34, 46, "bags", 1.16);
  prop(24, 36, 28, 38, "wood", 2.15);
  prop(24, 50, 26, 52, "relay", 2.12);
  prop(36, 50, 38, 52, "wood", 1.22);
  prop(16, 52, 18, 56, "wood", 2.2);
  prop(26, 64, 28, 68, "garden", 1.24);
  prop(16, 70, 18, 74, "wood", 2.08);
  prop(12, 80, 14, 84, "bags", 1.14);
  prop(20, 94, 26, 100, "water", 1.31);
  prop(28, 100, 32, 102, "wood", 2.1);
  prop(14, 90, 16, 92, "jars", 1.24);
  prop(18, 86, 20, 88, "wood", 1.24);
  prop(30, 72, 32, 76, "wood", 2.16);
  prop(46, 72, 50, 76, "cargo", 2.4);
  prop(48, 84, 52, 86, "bags", 1.16);
  prop(42, 50, 46, 52, "wood", 1.23);
  prop(48, 48, 54, 50, "spice", 1.12, 1);
  prop(46, 54, 52, 56, "spice", 1.12, 3);
  prop(60, 46, 64, 48, "spice", 1.12, 1);
  prop(56, 58, 58, 64, "stall", 1.23, 0);
  prop(76, 68, 78, 74, "stall", 1.23, 2);
  prop(60, 76, 66, 78, "stall", 1.23, 3);
  prop(62, 60, 68, 66, "water", 1.31);
  prop(68, 58, 70, 60, "relay", 2.1);
  prop(70, 58, 72, 60, "relay", 1.25);
  prop(60, 66, 62, 68, "wood", 2.16);
  prop(60, 68, 62, 70, "bags", 1.18);
  prop(74, 48, 78, 50, "jars", 1.24);
  prop(68, 70, 72, 72, "cart", 2.03);
  prop(80, 46, 82, 48, "jars", 1.24);
  prop(84, 56, 86, 58, "chest", 1.24);
  prop(88, 26, 90, 28, "wood", 2.11);
  prop(104, 26, 106, 30, "chest", 1.2);
  prop(114, 40, 118, 42, "wood", 2.18);
  prop(96, 48, 102, 52, "rover", 2.53);
  prop(100, 52, 102, 54, "bags", 1.16);
  prop(106, 46, 108, 50, "relay", 2.12);
  prop(108, 46, 110, 48, "relay", 2.14);
  prop(92, 38, 96, 40, "wood", 2.15);
  prop(112, 56, 116, 58, "wood", 2.18);
  prop(96, 62, 100, 64, "bags", 1.13);
  prop(84, 68, 86, 72, "wood", 2.12);
  prop(116, 62, 120, 64, "bags", 1.18);
  prop(108, 74, 112, 78, "water", brim);
  prop(112, 78, 116, 80, "garden", 1.24);
  prop(122, 90, 126, 92, "cart", 2.03);
  prop(112, 96, 116, 98, "wood", 2.12);
  prop(96, 94, 100, 96, "cargo", 2.39);
  prop(100, 96, 102, 98, "relay", 1.25);
  prop(90, 80, 94, 82, "wood", 2.15);
  prop(96, 84, 98, 86, "bags", 1.14);
  prop(66, 84, 68, 88, "wood", 2.06);
  prop(38, 100, 42, 102, "wood", 2.08);
  prop(54, 106, 58, 108, "bags", 1.15);
  prop(76, 112, 78, 114, "wood", 2.08);
  prop(100, 104, 102, 108, "wood", 2.09);
  prop(62, 118, 64, 120, "jars", 1.24);
  prop(82, 132, 84, 134, "relay", 2.1);
  prop(78, 136, 80, 138, "bags", 1.18);
  prop(80, 134, 82, 136, "relay", 1.21);
  prop(72, 144, 74, 148, "wood", 2.13);
  const pois = [
    ["Defender Spawn", 69, 13],
    ["B Hall", 31, 29],
    ["Defender Nest", 69, 37],
    ["A Tower", 109, 31],
    ["B Elbow", 11, 47],
    ["B Site", 31, 49],
    ["B Window", 35, 59],
    ["Hookah Stairs", 35, 69],
    ["B Garden", 23, 65],
    ["B Teleporter", 9, 66],
    ["B Long", 15, 77],
    ["B Arch", 29, 87],
    ["B Fountain", 25, 101],
    ["B Exit", 49, 79],
    ["B Link", 47, 93],
    ["Market Hall", 49, 53],
    ["Mid Bazaar", 65, 57],
    ["Mid Market", 67, 73],
    ["Mid Link", 63, 93],
    ["A Lamps", 83, 51],
    ["Lamps Alley", 85, 61],
    ["A Site", 103, 53],
    ["A Bath", 115, 67],
    ["Bath Garden", 113, 75],
    ["A Cubby", 83, 73],
    ["A Teleporter", 80, 77],
    ["A Short", 93, 83],
    ["A Exit", 133, 81],
    ["A Lobby", 105, 97],
    ["Attacker Cave", 81, 115],
    ["Attacker Spawn", 81, 143],
  ];
  const def = {
    name: "Mirage Relay",
    theme: "mirage",
    large: true,
    desc: "Desert citadel · Mid Bazaar and twin relays",
    onlyModes: ["bomb", "tdm", "ffa"],
    grid: Array.from({ length: h }, (_, i) => plan.slice(i * w, (i + 1) * w).join("")),
  };
  const theme = {
    sky: [0.3, 0.55, 0.76],
    fog: [0.9, 0.816, 0.718],
    fogD: 0.0046,
    floor: [0.68, 0.54, 0.41],
    wall: [0.77, 0.58, 0.43],
    top: null,
    crate: [0.59, 0.39, 0.24],
    sun: [1, 0.872, 0.722],
    sunDir: [-0.52, 0.766, 0.38],
    amb: [0.63, 0.674, 0.75],
    ground: [0.57, 0.47, 0.43],
    site: [1, 0.62, 0.36],
    sky2: "clouds",
    win: null,
  };
  const wallHeight = (x, z) =>
    z > 106
      ? 7.4
      : (z < 40 && x >= 88) || (x > 27 && x < 44 && z < 68)
        ? 9.6
        : 7.2 + 1.14 * ((Math.floor(x / 14) + Math.floor(z / 16) * 2) % 3);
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
    // Exclude the relay thresholds and receiving pads from random spawns, without changing pathing.
    W.reachList = W.reachList.filter(([i, j]) => {
      const x = i * 2 + 1,
        z = j * 2 + 1;
      return !(
        (x < 12 && z > 62 && z < 70) ||
        (x > 78 && x < 82 && z >= 76 && z < 80) ||
        (x >= 130 && x < 138 && z >= 76 && z < 86) ||
        (x >= 44 && x < 54 && z >= 76 && z < 82)
      );
    });
    W.siteAC = [103, 53];
    W.siteBC = [31, 49];
    W.items = [
      [21, 69],
      [51, 53],
      [71, 37],
      [67, 73],
      [109, 67],
      [95, 85],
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
  const material = (i) => materials.get(i) || "stone";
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
    for (const [x, z] of [
      [80, 77],
      [9, 66],
      [49, 79],
      [133, 81],
    ]) {
      c.fillStyle = "#45ffff";
      c.fillRect(x * 4 - 5, z * 4 - 5, 10, 10);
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
      const a =
          {
            "A Teleporter": "01 › B",
            "B Teleporter": "02 › A",
            "B Exit": "B Exit 01",
            "A Exit": "A Exit 02",
            "Hookah Stairs": "Hookah",
            "Defender Nest": "Nest",
          }[s] || s.replace("Mid ", ""),
        y = s.endsWith("Spawn") ? z - 5 : z;
      const width = Math.min(20, c.measureText(a).width + 0.94);
      c.fillStyle = /Exit|Teleporter/.test(s) ? "#056e79" : "rgba(12,23,42,.84)";
      c.fillRect(x - width / 2, y - 1.43, width, 2.86);
      c.fillStyle = "#edfaff";
      c.fillText(a, x, y, width - 0.6);
    }
    c.restore();
  }

  const materials = new Map();
  for (const p of props)
    rect(p.x - p.w / 2, p.z - p.d / 2, p.x + p.w / 2, p.z + p.d / 2, (i) =>
      materials.set(
        i,
        ["cargo", "rover", "relay", "chest"].includes(p.k)
          ? "metal"
          : ["wood", "cart", "stall", "spice"].includes(p.k)
            ? "wood"
            : "stone",
      ),
    );

  // Only the owner of an actor resolves its crossing. Received poses follow the existing network stream.
  // Relay 01 is a north-facing approach, relay 02 is approached from the east.
  const pads = [
    {
      x: 80,
      z: 76,
      axis: 0,
      exit: "B Exit",
      spots: [
        [49, 79],
        [45, 79],
        [51, 79],
        [45, 81],
        [49, 81],
        [51, 81],
      ],
    },
    {
      x: 8,
      z: 66,
      axis: 1,
      exit: "A Exit",
      spots: [
        [133, 81],
        [133, 79],
        [133, 83],
        [135, 81],
        [135, 79],
        [135, 83],
      ],
    },
  ];
  function relay(a) {
    if (!a.alive || a.remote || a.proxy || a.mountId || a.y > 3.45 || a.y < -0.1 || a.relayUntil557 > G.time)
      return false;
    const pad = a.x < 12 ? pads[1] : pads[0],
      dx = a.x - pad.x,
      dz = a.z - pad.z;
    const d = pad.axis ? dx : dz;
    if (d < 0 || d > 1.08 || Math.abs(pad.axis ? dz : dx) > 1.53) return false;
    const spot = pad.spots.find(
      ([x, z]) => !G.actors.some((o) => o !== a && o.alive && (o.x - x) ** 2 + (o.z - z) ** 2 < 1.65),
    );
    if (!spot) return false;
    Motion519.cancel(a);
    a.adjust528 = null;
    a.x = spot[0];
    a.z = spot[1];
    a.y = at(a.x, a.z);
    a.vx = a.vy = a.vz = a.stepAcc = 0;
    a.onGround = true;
    a.jumped = false;
    a.groundT = a.groundT0 = G.time;
    a.relayUntil557 = G.time + 0.9;
    if (a.ai) a.ai.path = null;
    Feel525.reset(a);
    snapPrev(a);
    if (a.isPlayer) notify(a, "Relay " + (pad.axis ? "02" : "01") + "  →  " + pad.exit, "pickup");
    return true;
  }
  // Shared instances. Material selector 1.8 is reserved for full opaque wall volumes.
  const PI = Math.PI,
    HPI = PI / 2;
  const wood = 1.6,
    mosaic = 1.64,
    rug = 1.68,
    cloth = 1.72,
    screen557 = 1.76,
    plaster = 1.8,
    stone = 1.84,
    metal = 1.88,
    portal = 1.92,
    pool = 1.96;
  const ink = 0x29232a,
    ash = 0x423c44,
    iron = 0x3c494e,
    steel = 0x637276,
    bronze = 0xa46439,
    gold = 0xe7aa53,
    sun = 0xffd077,
    white = 0xffe1b3,
    timber = 0x583125,
    oak = 0x895134,
    wallTan = 0xdba874,
    rust = 0xb96848,
    cream = 0xebc997,
    rock = 0xb78b67,
    shade = 0x885641,
    blue = 0x125965,
    teal = 0x2c9684,
    aqua = 0x5cffff,
    leaf = 0x448456,
    olive = 0x7ba846;
  const hash = (x, z) => ((Math.imul(x, 73856093) ^ Math.imul(z, 19349663)) >>> 0) % 101;
  const colors = new Map();
  const rgb = (c) => {
    if (!colors.has(c)) colors.set(c, [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255]);
    return colors.get(c);
  };
  let b,
    reduced = false;
  function box(x, y, z, sx, sy, sz, c, m = stone, yaw = 0, pitch = 0, roll = 0) {
    if (sx > 0.0001 && sy > 0.0001 && sz > 0.0001) b.box(x, y, z, sx, sy, sz, rgb(c), m, yaw, pitch, roll);
  }
  function lamp(x, y, z, c, k, r) {
    W.lights.push({ x, y, z, c: rgb(c), k, r });
  }
  // A facade has a local +Z normal pointing towards the viewer.
  function face(x, y, z, yaw) {
    const cs = Math.cos(yaw),
      sn = Math.sin(yaw);
    return (u, v, d, w, h, t, c, m = stone, roll = 0) =>
      box(x + cs * u + sn * d, y + v, z - sn * u + cs * d, w, h, t, c, m, yaw, 0, roll);
  }
  function stroke(f, x1, y1, x2, y2, d, t, c, m = stone) {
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
    "<": [
      [-0.3, 0, 0.1, 0.4],
      [-0.3, 0, 0.1, -0.4],
    ],
    ">": [
      [0.3, 0, -0.1, 0.4],
      [0.3, 0, -0.1, -0.4],
    ],
  };
  function sign(f, s, x, y, d, size, c = white, m = 1) {
    for (let j = 0; j < s.length; j++) {
      const off = x + (j - (s.length - 1) * 0.5) * size * 0.895;
      for (const [a, v, q, w] of glyphs[s[j]] || [])
        stroke(f, off + a * size, y + v * size, off + q * size, y + w * size, d + 0.0006 * j, size * 0.14, c, m);
    }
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
          sx + 0.001,
          y + 0.6,
          sz + 0.001,
          useTile ? (roof[i] ? 0xac8770 : 0xc99875) : 0xb59074,
          (useTile ? 1.56 : 1.52) + mask * 0.001,
        );
      },
    );
    merge(
      (i) => roof[i] || null,
      (x, z, dx, dz, i, Y) => {
        box(x, Y + 0.24, z, dx, 0.48, dz, 0x936343, stone);
        if (dx > 3 && dz > 3) {
          const along = dx >= dz;
          for (const s of [-1, 1]) {
            box(
              x + (along ? 0 : s * (dx / 2 - 0.55)),
              Y - 0.16,
              z + (along ? s * (dz / 2 - 0.55) : 0),
              along ? dx : 0.27,
              0.32,
              along ? 0.27 : dz,
              timber,
              wood,
            );
          }
          lamp(x, Y - 2, z, 0xffc084, 0.77, 7);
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
            f(0, -0.073, 0.012, 2, 0.132, 0.03, t > 1 ? blue : cream, t > 1 ? mosaic : stone);
          }
        }
      }
    merge(
      (i) => (level[i] < 0 && skin[i] ? heights[i] : null),
      (x, z, sx, sz, i, H) => {
        const sand = 0xdbad86;
        box(x, (H - 5) / 2, z, sx, H + 5, sz, sand, plaster);
        box(x, H + 0.099, z, sx + 0.18, 0.197, sz + 0.18, 0xc38a64);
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
  function window557(f, x, y, balcony) {
    f(x, y, 0.058, 1.41, 1.82, 0.12, timber, wood);
    f(x, y, 0.132, 1.14, 1.56, 0.048, 0x241c23, screen557);
    if (reduced) {
      f(x, y - 0.94, 0.143, 1.65, 0.144, 0.29, rock);
      return;
    }
    f(x, y, 0.17, 0.068, 1.61, 0.054, oak, wood);
    f(x, y - 0.94, 0.143, 1.65, 0.144, 0.29, rock);
    f(x, y + 0.95, 0.25, 1.85, 0.162, 0.53, timber, wood);
    for (const s of [-1, 1]) f(x + s * 0.694, y, 0.14, 0.122, 1.8, 0.127, oak, wood);
    if (!balcony) return;
    f(x, y - 0.94, 0.51, 2.49, 0.18, 1.05, timber, wood);
    f(x, y - 0.51, 0.962, 2.45, 0.73, 0.1, oak, screen557);
    for (const s of [-1, 1]) {
      f(x + 1.16 * s, y - 0.51, 0.57, 0.117, 0.75, 0.81, oak, wood);
      f(x + 0.83 * s, y - 1.24, 0.38, 0.175, 0.54, 0.59, timber, wood);
    }
    f(x, y - 0.115, 0.955, 2.54, 0.088, 0.135, bronze, wood);
  }
  function facade(x, z, L, H, yaw) {
    const f = face(x, 0, z, yaw),
      seed = hash(2 * x, 2 * z);
    const glazed = (z > 58 && z < 80 && x > 103) || (x < 44 && z < 44) || (x > 52 && x < 90 && z < 80 && z > 32);
    if (L < 3 || (x === 8 && z >= 62 && z <= 70) || (z === 76 && x >= 78 && x <= 82)) return;
    f(0, 0.18, 0.035, L, 0.36, 0.076, 0x936c51);
    if (glazed || seed % 5 === 1) {
      f(0, 0.764, 0.018, L, 0.83, 0.052, blue, mosaic);
      f(0, 1.22, 0.045, L, 0.09, 0.1, glazed ? cream : shade);
    }
    f(0, H - 0.39, 0.086, L, 0.214, 0.192, seed % 3 ? rock : timber);
    if (L >= 6) {
      const count = Math.floor(L / 4.8),
        dx = L / count;
      for (let j = 0; j < count; j++) {
        const u = dx * (j + 0.5) - L / 2;
        if ((j + seed) % 4 !== 0) window557(f, u, Math.min(5.24, H - 2.2), (seed + j) % 5 === 1);
        else {
          f(u, 4.83, 0.34, 1.64, 1.05, 0.68, 0xc4ad91, metal);
          f(u, 4.82, 0.692, 1.39, 0.77, 0.03, iron, screen557);
          f(u - 0.94, 5.82, 0.123, 0.087, 2.58, 0.124, iron, metal);
        }
      }
      if (!reduced && seed % 3 === 1)
        for (let k = -L * 0.5 + 0.55; k < L / 2; k += 1.27) f(k, H + 0.54, -0.28, 0.64, 0.74, 0.62, wallTan);
      if (!reduced && seed % 4 === 2) {
        f(0, 3.22, 0.097, L, 0.129, 0.146, iron, metal);
        f(0, 3.22, 0.176, L, 0.028, 0.026, 0x61bbb9, 1);
        for (let i = -L * 0.5 + 0.74; i < L * 0.5; i += 2.22) f(i, 3.22, 0.102, 0.13, 0.259, 0.214, steel, metal);
      }
    }
  }
  // Block-built horseshoe arch with a recessed inner ring. Posts stay at the jambs.
  function arch(x, z, yaw, L, y = 0, top = 6.55) {
    const f = face(x, y, z, yaw),
      r = L / 2,
      base = 2.96,
      ry = Math.min(r * 0.92, top - base - 0.35);
    const depth = 0.51;
    for (const s of [-1, 1]) {
      // Short arches at corners must never leave a free-standing post in walkable space.
      const u = s * (r + 0.206);
      const tx = x + Math.cos(yaw) * u,
        tz = z - Math.sin(yaw) * u;
      const open = at(tx, tz) >= 0;
      // At passage intersections hang the rib from the vault, above all actors.
      if (open) f(u, (top + base) / 2, 0, 0.274, top - base + 0.12, depth - 0.04, rock);
      if (!open) f(u, base / 2, 0, 0.48, base, depth, rock);
      if (!open) f(u, 0.235, 0, 0.61, 0.47, 0.68, shade);
      f(s * (r + 0.11), base - 0.12, 0, 0.654, 0.246, 0.685, cream);
    }
    // voussoirs form an elliptical archivolt, with the spans above the curve filled in.
    const steps = reduced ? 7 : 11;
    for (let i = 0; i < steps; i++) {
      const a = (PI * (i + 0.5)) / steps,
        c = Math.cos(a),
        s = Math.sin(a),
        u = r * c,
        v = base + ry * s;
      const t = Math.atan2(-ry * c, r * s),
        len = (PI / steps) * Math.hypot(r * s, ry * c);
      f(u, v, 0, len + 0.062, 0.36, depth + 0.094, i === 5 ? white : i % 2 ? rock : wallTan, stone, t);
      if (!reduced && i % 2 === 0) f(u, v, 0.31, len * 0.67, 0.091, 0.023, shade, stone, t);
      const half = PI / (2 * steps),
        l = r * Math.cos(a + half),
        h = r * Math.cos(a - half),
        start = base + ry * Math.sin(Math.min(HPI, Math.min(a, PI - a) + half)) - 0.088;
      f((l + h) * 0.5, (top + start) / 2, 0, h - l + 0.01, top - start, depth - 0.038, rock);
    }
    f(0, top - 0.09, 0, L + 0.6, 0.22, 0.67, cream);
  }
  function lantern(x, z, y, drop = 1) {
    box(x, y + drop / 2, z, 0.047, drop, 0.047, iron, metal);
    box(x, y - 0.265, z, 0.33, 0.48, 0.33, 0xffc05d, 1, 0.79);
    for (const t of [0, -0.53]) box(x, y + t, z, 0.506, 0.124, 0.506, bronze, metal, 0.785);
    if (reduced) return;
    for (const t of [-1, 1]) {
      box(x + t * 0.212, y - 0.26, z, 0.045, 0.48, 0.05, timber);
      box(x, y - 0.26, z + t * 0.211, 0.05, 0.48, 0.045, timber);
    }
    box(x, y - 0.67, z, 0.142, 0.224, 0.142, gold, metal, 0.79);
  }
  function cable(x, z, X, Z, height, n, drop) {
    const dx = X - x,
      dz = Z - z,
      len = Math.hypot(dx, dz),
      yaw = Math.atan2(-dz, dx);
    const f = face(x, height, z, yaw);
    const y = (u) => -4 * drop * u * (1 - u);
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        u = (i - 1) / n;
      stroke(f, len * u, y(u), len * t, y(t), 0, 0.041, ink);
      if (i < n && i % 2 === 1) lantern(x + t * dx, z + t * dz, height + y(t) - 0.2, 0.23);
    }
  }
  function gate(x, z, yaw, id) {
    const f = face(x, 0, z, yaw);
    f(0, 2.38, 0.065, 3.977, 4.76, 0.15, ink, metal);
    f(0, 1.942, 0.177, 3.52, 3.6, 0.09, 0x25cdec, portal);
    // Pressure seal, inspection covers, rim lights and threshold.
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4,
        s = Math.sin(a),
        c = Math.cos(a);
      f(1.793 * s, 1.946 + 1.793 * c, 0.25, 1.68, 0.46, 0.293, steel, metal, -a);
      f(1.779 * s, 1.946 + 1.779 * c, 0.415, 1.34, 0.294, 0.112, iron, metal, -a);
      f(1.646 * s, 1.946 + 1.646 * c, 0.469, 1.24, 0.066, 0.046, aqua, 1, -a);
      if (!reduced)
        for (const side of [-1, 1])
          f(
            1.854 * s + 0.527 * c * side,
            1.946 + 1.854 * c - 0.527 * s * side,
            0.482,
            0.108,
            0.104,
            0.046,
            bronze,
            metal,
            0.78,
          );
    }
    for (const s of [-1, 1]) {
      f(1.857 * s, 1.519, 0.43, 0.36, 1.21, 0.172, ink, metal);
      f(1.857 * s, 1.726, 0.545, 0.217, 0.496, 0.061, teal, 1);
      f(1.857 * s, 1.171, 0.542, 0.214, 0.076, 0.054, gold, 1);
      f(1.405 * s, 0.031, 1.571, 0.068, 0.044, 2.222, aqua, 1);
    }
    f(0, 0.016, 1.594, 2.78, 0.033, 2.17, iron, screen557);
    f(0, 0.039, 1.08, 2.813, 0.033, 0.06, aqua, 1);
    f(0, 4.311, 0.179, 3.69, 0.781, 0.278, iron, metal);
    sign(f, id, 0, 4.31, 0.34, 0.484, aqua);
    lamp(x + Math.sin(yaw) * 1.56, 1.95, z + Math.cos(yaw) * 1.56, 0x35e4fc, 1.72, 5.4);
  }
  function tower(x, z, H, c, dome = false) {
    box(x, H / 2, z, 3.74, H, 3.74, c);
    box(x, H - 0.38, z, 4.23, 0.4, 4.23, shade);
    box(x, H + 0.076, z, 4.49, 0.53, 4.49, cream);
    box(x, H + 1.766, z, 3.74, 2.93, 3.74, c);
    box(x, H + 3.168, z, 4.16, 0.335, 4.16, cream);
    for (let j = 0; j < 4; j++) {
      const f = face(x, H, z, j * HPI);
      for (const u of [-0.845, 0.845]) {
        f(u, 1.609, 1.889, 0.994, 1.68, 0.071, timber, screen557);
        f(u, 2.383, 1.89, 0.727, 0.705, 0.057, timber, wood, 0.785);
        f(u, 0.672, 1.99, 1.303, 0.22, 0.368, bronze);
      }
      if (!dome) for (let i = -1; i <= 1; i++) f(i * 1.56, 3.72, 1.503, 0.52, 0.873, 0.731, wallTan);
    }
    if (dome)
      for (let j = 0; j < 5; j++)
        drum(x, H + 3.54 + j * 0.365, z, 2.027 * Math.sqrt(1 - (j / 5) ** 2), 0.39, j < 1 ? bronze : blue, metal);
    box(x, H + 4.806, z, 0.099, 3.27, 0.099, gold, metal);
    box(x, H + 6.079, z, 0.32, 0.36, 0.32, sun, metal, 0.78, 0, 0.78);
  }
  function rooftop(x, z, y) {
    for (let i = 0; i < 4; i++)
      box(x + ((i % 2) - 0.5) * 1.89, y - 1.46, z + ((i >> 1) - 0.5) * 1.89, 0.119, 4.8, 0.119, iron, metal);
    drum(x, y + 1.86, z, 1.64, 2.82, steel, metal);
    for (let j = 0; j < 4; j++) drum(x, y + 0.51 + 0.905 * j, z, 1.716, 0.134, iron, metal);
    drum(x, y + 3.455, z, 1.28, 0.25, ash, metal);
    box(x + 0.61, y + 3.88, z, 0.176, 0.746, 0.176, iron, metal);
  }
  function train(x, z, yaw, L, count, Y) {
    for (let i = 0; i < count; i++) {
      const dx = Math.sin(yaw) * i * 4,
        dz = Math.cos(yaw) * i * 4;
      arch(x + dx, z + dz, yaw, L, 0, Y);
      if (i < count - 1) lantern(x + dx + Math.sin(yaw) * 2, z + dz + Math.cos(yaw) * 2, Y - 1.02, 1.02);
    }
  }
  function vines(x, z, yaw) {
    const f = face(x, 0, z, yaw);
    for (let i = 0; i < 7; i++) f((i - 3) * 0.918, 5.214, 1.87, 0.125, 0.184, 4.06, timber, wood);
    for (let i = 0; i < 4; i++) f(0, 5.048, i * 1.063 + 0.427, 6.399, 0.174, 0.146, oak, wood);
    for (let i = 0; i < (reduced ? 12 : 29); i++) {
      const u = 3 * Math.sin(i * 3.608),
        v = 4.99 - 0.381 * Math.sin(i * 1.826),
        d = ((i * 13) % 29) * 0.13;
      f(u, v, d, 0.971, 0.52, 0.826, i % 3 ? leaf : olive, stone, i * 0.67);
      if (i % 3 === 0) {
        f(u, v - 0.253, d, 0.462, 0.498, 0.48, 0xc94773, stone, i * 0.17);
        f(u + 0.2, v - 0.674, d, 0.227, 0.361, 0.27, 0xe25d9b, stone, -0.43);
      }
    }
  }
  function flags(x, z, yaw) {
    const f = face(x, 0, z, yaw);
    f(0, 5.83, 0.185, 2.36, 0.146, 0.294, timber, wood);
    f(0, 4.242, 0.211, 2.104, 3.128, 0.067, rust, rug);
    f(0, 2.65, 0.214, 2.11, 0.083, 0.078, gold);
  }
  function detail() {
    for (const [x, z, H, c, dome] of [
      [60, 41, 10, wallTan, true],
      [93, 69, 9, rust, false],
      [46, 38, 10, cream, false],
      [103, 36, 11, wallTan, true],
      [33, 82, 9, rust, true],
      [91, 106, 10, wallTan],
      [70, 103, 9, rock, true],
      [34, 92, 8, cream],
      [121, 45, 10, wallTan],
      [58, 23, 10, wallTan],
      [94, 134, 9, wallTan, true],
      [68, 134, 8, rock],
    ])
      tower(x, z, H, c, dome);
    if (!reduced)
      for (const q of [
        [52, 39, 10],
        [126, 54, 9],
        [80, 35, 10],
        [38, 81, 9],
        [55, 114, 9],
        [97, 133, 9],
      ])
        rooftop(...q);
    // Prominent arches are independently oriented to follow their respective halls.
    train(22, 29, HPI, 6, 5, 6.2);
    train(44, 52, HPI, 8, 4, 6.6);
    train(114, 66, HPI, 8, 4, 6.8);
    for (const q of [
      [69, 46, 0, 6],
      [70, 32, 0, 4],
      [69, 78, PI, 6],
      [40, 52, -HPI, 8],
      [78, 52, -HPI, 4],
      [78, 62, -HPI, 4],
      [56, 68, HPI, 4],
      [69, 92, PI, 6],
      [68, 111, -HPI, 6],
      [82, 115, HPI, 6],
      [95, 113, HPI, 6],
      [23, 60, 0, 6],
      [15, 84, 0, 6],
      [36, 87, HPI, 6],
      [23, 62, PI, 6],
      [20, 36, PI, 4],
      [36, 56, PI, 8, 1.8, 5.99],
      [111, 36, 0, 6, 2.52, 5.77],
      [109, 62, 0, 6],
      [87, 76, PI, 6],
      [103, 100, 0, 10],
      [121, 86, 0, 6],
      [128, 78, HPI, 4],
      [128, 84, HPI, 4],
      [48, 91, 0, 8],
      [63, 26, 0, 6],
      [77, 26, 0, 6],
      [85, 35, 0, 6],
      [94, 83, HPI, 6],
    ])
      arch(...q);
    // Locators are readable from the fork without a HUD.
    for (const [x, z, a, s, y] of [
      [101, 38, 0, "A", 3.74],
      [94, 58, PI, "A", 3.42],
      [22, 44, HPI, "B", 3.32],
      [28, 34, 0, "B", 3.5],
      [63, 46, 0, "M", 3.4],
      [74, 78, PI, "M", 3.43],
      [77, 112, 0, "<B", 3.42],
      [88, 110, 0, "A>", 3.5],
      [70, 31.74, PI, "M", 5.63],
      [134, 76, 0, "02", 3.3],
      [54, 77, -HPI, "01", 3.54],
    ]) {
      const f = face(x, 0, z, a);
      const scale = s.length === 1 ? 1.54 : 1;
      f(0, y, 0.136, 2.19 * scale, 1.43 * scale, 0.193, timber, wood);
      f(0, y, 0.244, 2.09 * scale, 1.32 * scale, 0.043, s === "A" ? 0x913f2e : blue, metal);
      f(0, y - scale * 0.56, 0.28, 2 * scale, 0.048, 0.04, gold);
      sign(f, s, 0, y, 0.299, 0.94 * scale, white);
    }
    // Planter courts, painted banners and the strings of market lights.
    vines(24, 62, 0);
    vines(106, 75, HPI);
    vines(78, 71, -HPI);
    for (const q of [
      [56, 61, HPI],
      [78, 71, -HPI],
      [106, 75, HPI],
      [40, 43, -HPI],
      [98, 38, 0],
      [74, 46, 0],
      [32, 95, -HPI],
      [90, 144, -HPI],
    ])
      flags(...q);
    for (const q of [
      [56, 57.35, 78, 60, 7.12, 10, 1.43],
      [56, 64.5, 78, 69, 6.84, 10, 1.16],
      [22, 41, 40, 47, 7.36, 8, 1.69],
      [92, 45, 116, 53, 7.63, 10, 1.86],
      [12, 94, 32, 97, 7, 8, 1.68],
      [72, 142, 90, 139, 6.8, 8, 1.5],
      [92, 96, 110, 99, 7.12, 8, 1.87],
      [60, 14, 80, 18, 6.8, 8, 1.4],
    ])
      cable(...q);
    for (const q of [
      [69, 37, 5.24, 1.27],
      [82, 50, 4.87, 1.44],
      [84, 54, 4.74, 1.57],
      [36, 60, 6.51, 1.29],
      [110, 30, 7.23, 1.41],
      [77, 115, 5.27, 1.41],
      [134, 81, 4.25, 1.25],
      [48, 75, 4.49, 1.01],
    ])
      lantern(...q);
    // Woven floor rugs and stretched fabric above the alleys.
    for (const [x, z, y, X, Z] of [
      [36, 59, 1.8, 6, 3.9],
      [83, 51, 0, 4.8, 6.4],
      [110, 30, 2.52, 5, 4.8],
      [69, 37, 0, 5.34, 5.09],
    ])
      box(x, y + 0.007, z, X, 0.014, Z, 0xaa4229, rug);
    for (const [x, z, W, D] of [
      [15, 76, 6.3, 4.21],
      [89.5, 83, 5.2, 6.36],
      [67, 54.5, 22.32, 3.3],
      [49, 104, 6.24, 8.46],
      [25, 102, 18.22, 4.48],
    ]) {
      const long = W > D;
      for (const s of [-1, 1])
        box(
          x + (long ? (s * W) / 4 : 0),
          5.672,
          z + (long ? 0 : (s * D) / 4),
          long ? W * 0.52 : W,
          0.067,
          long ? D : D * 0.52,
          0xd7aa6d,
          stone,
          0,
          long ? 0 : -s * 0.205,
          long ? s * 0.205 : 0,
        );
    }
    for (const q of [
      [17, 54, 0, 5.12],
      [43, 45, 0, 8.91],
      [115, 71, 0, 8.88],
      [103, 67, 0, 8.73],
      [55, 43, 0, 9.57],
      [16, 104, 0, 9.1],
      [95, 101, 0, 8.87],
    ])
      palm(...q);
    for (const [x, z, w, d] of [
      [102, 50, 20, 16],
      [31, 44, 14, 16],
    ]) {
      for (const s of [-1, 1]) {
        box(x, 0.012, z + (s * d) / 2, w, 0.024, 0.103, 0xd2583e);
        box(x + (s * w) / 2, 0.012, z, 0.103, 0.024, d, 0xd2583e);
      }
    }
    // Attacker wayfinding, the raised B balcony and carved sills.
    arch(77, 129, 0, 10);
    arch(90, 129, 0, 12);
    for (const [x, z, yaw, txt] of [
      [77, 129, 0, "<B"],
      [90, 129, 0, "A>"],
      [23, 60, 0, "B"],
      [109, 62, 0, "A"],
      [69, 78, 0, "M"],
      [78, 62, -HPI, "A"],
      [56, 52, HPI, "B"],
    ]) {
      const f = face(x, 0, z, yaw);
      f(0, 6.078, 0.347, 2.813, 0.964, 0.23, ink, wood);
      f(0, 6.078, 0.482, 2.67, 0.84, 0.056, blue);
      sign(f, txt, 0, 6.085, 0.517, 0.605, white);
    }
    for (const [x, z, L, Y, yaw] of [
      [36, 56, 8, 1.8, PI],
      [111, 38, 6, 2.52, 0],
    ]) {
      const f = face(x, Y, z, yaw);
      f(0, -0.285, 0.069, L, 0.429, 0.159, timber, wood);
      f(0, -0.312, 0.149, L - 0.29, 0.258, 0.038, blue, mosaic);
      f(0, 5.976, 0.234, L + 0.49, 0.244, 1.48, timber, wood);
      f(0, 6.16, 0.241, L + 0.76, 0.133, 1.61, rust, stone);
      for (let j = 0; j < L; j++) f(j - L * 0.5 + 0.4, 5.772, 0.515, 0.137, 0.284, 1.072, oak, wood);
    }
    gate(80, 76, 0, "01>B");
    gate(8, 66, HPI, "02>A");
  }
  // Overlapping prisms give stepped octagonal profiles in the existing instanced batch.
  function drum(x, y, z, r, h, col, m = stone, vertical = true, full = false) {
    for (let i = 0; i < 4; i += reduced && !full ? 2 : 1)
      box(
        x,
        y + 0.0008 * i,
        z,
        r * 1.85,
        vertical ? h : r * 0.77,
        vertical ? r * 0.77 : h,
        col,
        m,
        vertical ? (i * PI) / 4 : 0,
        0,
        vertical ? 0 : (i * PI) / 4,
      );
  }
  function palm(x, z, y, H) {
    box(x, y + H * 0.5, z, 0.255, H, 0.255, oak, wood, 0.34);
    for (let i = 0; i < 9; i++) {
      const f = face(x, y + H, z, i * 2.4);
      f(0.76, (i % 2) * 0.3, 0, 1.75, 0.19, 0.39, i % 2 ? olive : leaf, stone, 0.31);
      f(1.98, (i % 2) * 0.3 - 0.13, 0, 1.15, 0.137, 0.28, i % 3 ? leaf : olive, stone, -0.67);
    }
  }
  // The square stone apron matches the navigation grid. The bowl is shallow enough
  // to jump onto. Only the solid central pedestal rises above the outer rim.
  const fountains = props.filter((p) => p.k === "water");

  function basin(x, y, z, r, h, c, m) {
    // The rim needs eight sides even when other props use reduced geometry.
    drum(x, y, z, r, h, c, m, true, true);
  }
  function fountain(p) {
    const { x, z, w, H } = p,
      r = w / 2,
      big = w === 6;
    const t = big ? 1 : 0.72;
    box(x, 0.082, z, w, 0.164, w, rock);
    box(x, 0.206, z, w - 0.18, 0.093, w - 0.18, cream);
    basin(x, 0.341, z, r, 0.19, shade);
    basin(x, 0.604, z, r * 0.98, 0.416, blue, mosaic);
    basin(x, 0.844, z, r, 0.119, cream);
    // A recessed water surface with a raised octagonal coping. Use the same radial
    // distance in all four overlapping strips, including on Low.
    for (let j = 0; j < 4; j++)
      box(x, waterY - 0.032 + j * 0.0006, z, 1.816 * r, 0.064, 0.753 * r, 0x269aab, pool, (j * PI) / 4);
    for (let i = 0; i < 8; i++) {
      const angle = (i * PI) / 4,
        f = face(x, 0, z, angle);
      f(0, 0.776, 0.909 * r, 0.754 * r, 0.046, 0.066, gold, metal);
      f(0, 0.421, 0.916 * r, 0.76 * r, 0.062, 0.059, bronze, metal);
      f(0, 0.951, 0.892 * r, 0.744 * r, 0.138, 0.103 * r, cream);
      if (!reduced) {
        f(0, 0.93, 0.946 * r, 0.66 * r, 0.045, 0.023, 0xca9050, metal);
        f(0, 0.598, 0.913 * r, 0.242, 0.242, 0.047, cream, stone, 0.785);
        f(0, 0.598, 0.942 * r, 0.152, 0.152, 0.049, teal, metal, 0.785);
      }
    }
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        const X = x + u * (r - 0.275 * t),
          Z = z + v * (r - 0.275 * t);
        box(X, 0.471, Z, 0.53 * t, 0.438, 0.53 * t, wallTan);
        box(X, 0.722, Z, 0.58 * t, 0.094, 0.58 * t, cream);
        box(X, 0.776, Z, 0.29 * t, 0.022, 0.29 * t, blue, mosaic, 0.785);
      }
    if (big) {
      basin(x, 1.038, z, 0.83, 0.157, bronze, metal);
      basin(x, 1.153, z, 1.018, 0.144, blue, mosaic);
      basin(x, 1.239, z, 1.064, 0.082, cream);
      basin(x, 1.283, z, 0.924, 0.044, 0x34aabc, pool);
    }
    basin(x, H - 0.038, z, 0.258 * t, 0.076, bronze, metal);
    basin(x, H + 0.001, z, 0.163 * t, 0.022, blue, metal);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4,
        rr = 0.232 * r;
      box(x + rr * Math.cos(a), H - 0.013, z + rr * Math.sin(a), 0.153 * t, 0.066, 0.153 * t, gold, metal, -a);
    }
  }

  // Water has no solidity. Draw it from the shared game clock without spawning
  // particles, changing the world grid, or sending any additional room messages.
  const heading = Array.from({ length: 8 }, (_, i) => [Math.cos((PI * i) / 4), Math.sin((PI * i) / 4)]);
  const waterMatrix = new Float32Array(16);
  waterMatrix[15] = 1;
  // +Y follows each chord of a parabolic jet. The other two axes form its section.
  function stream(batch, x, y, z, c, s, dr, dy, width, light, round) {
    const M = waterMatrix,
      len = Math.sqrt(dr * dr + dy * dy);
    const extend = 1 + Math.min(0.19, (width * 0.33) / len);
    M[0] = -s * width;
    M[1] = 0;
    M[2] = c * width;
    M[4] = c * dr * extend;
    M[5] = dy * extend;
    M[6] = s * dr * extend;
    M[8] = (-c * width * dy) / len;
    M[9] = (width * dr) / len;
    M[10] = (-s * width * dy) / len;
    M[12] = x;
    M[13] = y;
    M[14] = z;
    if (round && batch.shape) batch.shape("dot", M, light, 0.895, 1, 1.98);
    else batch.pushM(M, light, 0.895, 1, 1.98);
  }
  function spray(batch, cam, time, quality) {
    for (let k = 0; k < fountains.length; k++) {
      const p = fountains[k],
        x = p.x,
        z = p.z,
        r = p.w / 2;
      const ds = (cam[0] - x) ** 2 + (cam[2] - z) ** 2 + (cam[1] - 2) ** 2;
      if (ds > 56 * 56 || !View527.visible(x, 2, z, r + 0.6)) continue;
      const fine = quality > 1 && ds < 22 * 22,
        normal = quality > 0 && ds < 35 * 35;
      const increment = fine ? 1 : 2,
        steps = fine ? 12 : normal ? 9 : 6;
      const t = time + k * 1.73,
        size = r / 3;
      const lift = 0.86 + 0.115 * Math.sin(t * 2.19) + 0.055 * Math.sin(t * 3.91);
      const y0 = p.H + 0.01;
      // The trajectory ends at the water plane for every combination of height
      // and radius. In flight, a stream narrows as gravity increases its speed.
      for (let i = 0; i < 8; i += increment) {
        const c = heading[i][0],
          s = heading[i][1],
          phase = i * 2.356;
        const height = size * (lift + (i % 2 ? 0.14 : 0.61) + 0.107 * Math.cos(t * 2.82 + phase));
        const vy = Math.sqrt(19.62 * height);
        const duration = (vy + Math.sqrt(vy * vy + 19.62 * (y0 - waterY))) / 9.81;
        const start = 0.232 * r,
          target = r * (0.702 + 0.043 * Math.sin(t * 2.37 + phase));
        const stepR = (target - start) / steps;
        let last = y0;
        for (let j = 1; j <= steps; j++) {
          const v = j / steps,
            age = v * duration,
            y = y0 + age * (vy - 4.905 * age);
          const d = start + stepR * (j - 0.5);
          const shine = 0.5 + 0.5 * Math.cos(32 * v - t * 11.8 + phase);
          const width = (0.063 + 0.022 * shine + 0.018 * Math.sin(v * PI)) * (0.75 + 0.25 * size);
          stream(
            batch,
            x + c * d,
            (last + y) * 0.5,
            z + s * d,
            c,
            s,
            stepR,
            y - last,
            width,
            0.29 + 0.24 * shine,
            false,
          );
          last = y;
        }
        // Falling beads, a spreading splash at each impact and a broken white crest.
        if (normal) {
          // Keep emission frequency independent of instantaneous height.
          // Dividing the game clock by a changing duration would reverse
          // the motion of droplets in long matches.
          const baseV = Math.sqrt(19.62 * size * (i % 2 ? 1 : 1.47));
          const rate = 9.81 / (baseV + Math.sqrt(baseV * baseV + 19.62 * (y0 - waterY)));
          const number = fine ? 4 : 2;
          for (let j = 0; j < number; j++) {
            const v = (t * rate + j / number + i * 0.171) % 1,
              age = v * duration;
            const d = start + (target - start) * v,
              scatter = (j % 2 ? 1 : -1) * 0.089 * Math.sin(PI * v);
            const y = y0 + age * (vy - 4.905 * age) + 0.12 * Math.sin(PI * v + j * 3.14) * Math.sin(PI * v);
            stream(
              batch,
              x + c * d + s * scatter,
              y,
              z + s * d - c * scatter,
              c,
              s,
              0.031,
              0.021 * (vy - 9.81 * age),
              0.038,
              0.83,
              true,
            );
          }
          const v = (t * 2.9 + i * 0.77) % 1,
            d = target + 0.27 * v;
          stream(
            batch,
            x + c * d,
            waterY + 0.03 + 0.81 * v * (1 - v),
            z + s * d,
            c,
            s,
            0.042,
            0.08 * (1 - 2 * v),
            0.058,
            0.86,
            true,
          );
          stream(
            batch,
            x + c * target,
            waterY + 0.018,
            z + s * target,
            c,
            s,
            0.025,
            0.096,
            0.224 + 0.116 * v,
            0.64,
            true,
          );
        }
      }
      // Centre geyser with a pulsating crown of independent outward filaments.
      const peak = size * (2.31 + 0.37 * Math.sin(t * 1.84) + 0.145 * Math.sin(t * 4.33));
      const speed = Math.sqrt(19.62 * peak);
      const count = fine ? 14 : normal ? 9 : 5;
      for (let i = 0; i < count; i++) {
        const q = (i + 0.5) / count,
          h = q * peak;
        const d = 0.026 * Math.sin(11 * q + t * 3.07) * q;
        const width = (0.21 - 0.109 * q + 0.044 * Math.sin(16 * q - t * 9.2)) * (0.74 + 0.26 * size);
        stream(batch, x + d, y0 + h, z - d * 0.5, 1, 0, 0.009, peak / count, width, 0.43 + q * 0.2, false);
      }
      const drops = fine ? 42 : normal ? 22 : 10,
        rate = 4.905 / Math.sqrt(19.62 * 2.31 * size);
      for (let i = 0; i < drops; i++) {
        const life = (t * rate + i * 0.61803399) % 1,
          age = (life * speed) / 4.905;
        const radial = life * (0.33 + (i % 7) * 0.089) * size;
        const a = heading[i % 8];
        const y = y0 + 4 * peak * life * (1 - life) * (1.03 - 0.039 * (i % 6));
        stream(
          batch,
          x + a[0] * radial,
          y,
          z + a[1] * radial,
          a[0],
          a[1],
          0.034,
          0.026 * (speed - 9.81 * age),
          0.04 + 0.015 * (i % 3),
          0.85,
          fine,
        );
      }
    }
  }
  function pottery(x, y, z, h, c) {
    const r = h * 0.305;
    drum(x, y + h * 0.39, z, r, h * 0.615, c);
    drum(x, y + h * 0.76, z, r * 0.733, h * 0.224, c);
    drum(x, y + h * 0.925, z, r * 0.55, h * 0.14, cream);
    box(x, y + h + 0.008, z, r * 0.68, 0.012, r * 0.68, ink, wood, 0.6);
  }
  function booth(p) {
    const { x, z, w, d, variant: v, H } = p,
      a = v === 0 ? HPI : v === 2 ? -HPI : v === 1 ? 0 : PI;
    const f = face(x, 0, z, a),
      L = Math.max(d, w);
    f(0, H / 2, 0, L - 0.05, H, 1.88, oak, wood);
    f(0, H - 0.28, 0.948, L - 0.176, 0.391, 0.027, rust, rug);
    for (const s of [-1, 1]) {
      f(0, H / 2 + s * (H / 2 - 0.08), 0.98, L, 0.132, 0.055, timber, wood);
      if (p.k === "stall") f((L / 2 - 0.11) * s, 1.93, 0.82, 0.107, 3.78, 0.105, timber, wood);
    }
    for (let i = 0; i < 6; i++) {
      const u = ((i - 2.5) * (L - 0.1)) / 6,
        c = [0xcd5027, 0xef922b, 0xc0a34d, 0x893b41, olive, 0xca3528][i];
      f(u, H + 0.05, 0, L / 6 - 0.07, 0.155, 1.3, bronze, wood);
      f(u, H + 0.191, 0.15, L / 6 - 0.15, 0.167, 0.9, c);
      f(u, H + 0.312, 0.152, L / 6 - 0.335, 0.114, 0.69, c);
      f(u, H + 0.419, 0.13, 0.28, 0.112, 0.38, c, stone, 0.19);
      if (!reduced)
        for (const s of [-1, 1]) f(u + 0.185 * s, H + 0.291, 0.343, 0.201, 0.174, 0.341, c, stone, -s * 0.62);
      f(u, H + 0.17, 0.702, 0.24, 0.15, 0.04, white);
    }
    if (p.k === "spice") {
      f(0, 2.25, -0.87, L - 0.32, 1.52, 0.15, timber, wood);
      for (let i = 0; i < 2; i++) {
        f(0, 1.79 + i * 0.596, -0.71, L - 0.18, 0.09, 0.5, oak, wood);
        for (let j = 0; j < 6; j++)
          f(
            (j - 2.5) * 0.76,
            2.03 + i * 0.596,
            -0.689,
            0.399,
            0.41,
            0.315,
            [bronze, blue, cream, rust][(i + j) % 4],
          );
      }
    } else {
      const c = [0x197676, 0xb33c30, 0xbc572f, 0x267e69][v];
      box(x, 3.83, z, L + 0.34, 0.1, 2.39, c, cloth, a, 0.235);
      f(0, 3.31, 1.13, L + 0.33, 0.55, 0.089, c, cloth);
      f(0, 3.04, 1.136, L + 0.31, 0.061, 0.11, gold, wood);
    }
  }
  function crate(p) {
    const { x, z, w, d, H, k } = p,
      glow = k === "relay",
      c = glow ? 0x46e4b2 : k === "chest" ? steel : k === "cargo" ? 0xca8a38 : 0xae784c;
    const rim = glow ? iron : k === "wood" ? oak : ash;
    box(x, H / 2, z, w - 0.11, H - 0.04, d - 0.11, c, glow ? 1.855 : k === "wood" ? wood : metal);
    for (const s of [-1, 1]) {
      box(x, H * 0.5 + s * (H * 0.5 - 0.072), z, w, 0.144, d, rim, metal);
      for (const t of [-1, 1])
        box(x + s * (w / 2 - 0.085), H / 2, z + t * (d / 2 - 0.085), 0.176, H, 0.176, rim, metal);
    }
    for (let i = 0; i < 4; i++) {
      const f = face(x, 0, z, i * HPI),
        L = i % 2 ? d : w,
        D = (i % 2 ? w : d) * 0.5;
      if (L > 3) {
        for (let j = -L / 2 + 0.47; j < L / 2; j += 0.67)
          f(j, H * 0.5, D - 0.034, 0.054, H - 0.29, 0.041, rim, metal);
        f(0, H * 0.5, D, 0.148, H, 0.129, rim, metal);
      }
      if (k !== "chest") {
        stroke(f, -L / 2 + 0.096, 0.105, L / 2 - 0.096, H - 0.105, D - 0.012, 0.125, rim);
        if (glow) stroke(f, L / 2 - 0.096, 0.105, -L / 2 + 0.096, H - 0.105, D, 0.114, rim);
      }
      if (glow) {
        if (!reduced) for (const t of [-1, 1]) f(t * 0.64, 0.194, D + 0.035, 0.19, 0.064, 0.051, 0x93eab8, 1);
        f(0, H / 2, D + 0.02, 0.37, 0.37, 0.069, iron, metal, 0.785);
        f(0, H / 2, D + 0.063, 0.144, 0.144, 0.024, 0x9affed, 1, 0.785);
      } else {
        f(-L * 0.258, H * 0.715, D, 0.39, 0.231, 0.024, cream);
        f(-L * 0.258, H * 0.715, D + 0.018, 0.241, 0.041, 0.014, ink);
      }
    }
    if (glow) box(x, H, z, w * 0.83, 0.01, d * 0.83, 0x68d7b1, 1);
  }
  function rover(x, z) {
    box(x, 0.68, z, 5.97, 0.59, 3.85, ink, metal);
    box(x, 1.27, z, 5.88, 0.76, 3.7, 0x806f5b, metal);
    box(x + 0.69, 1.973, z, 4.43, 0.81, 3.32, 0x756452, metal);
    box(x + 0.65, 2.45, z, 4.59, 0.16, 3.58, 0xa18e70, metal);
    for (const s of [-1, 1]) {
      const f = face(x, 0, z + s * 1.72, 0);
      for (const u of [-1.95, 0, 1.95]) {
        drum(x + u, 0.63, z + s * 1.735, 0.654, 0.545, ink, metal, false);
        drum(x + u, 0.63, z + s * 1.985, 0.34, 0.073, steel, metal, false);
        f(u, 0.63, s * 0.322, 0.248, 0.248, 0.12, iron, metal, 0.785);
        f(u, 1.24, s * 0.18, 1.66, 0.13, 0.164, bronze, metal);
      }
      for (let j = 0; j < 4; j++) {
        const u = -0.93 + j * 1.074;
        f(u, 1.95, 0, 0.937, 0.598, 0.125, iron, metal);
        f(u, 2.04, s * 0.069, 0.736, 0.285, 0.056, j < 2 ? 0x253741 : steel, metal);
        f(u, 2.22, s * 0.092, 1, 0.06, 0.084, 0xb7a07d, metal);
      }
      f(-2.98, 1.21, -s * 0.42, 0.078, 0.187, 0.345, sun, 1);
    }
    // Split rear doors, tire carrier and marker lights.
    const rear = face(x, 0, z, HPI);
    for (const s of [-1, 1]) {
      rear(0.759 * s, 1.467, 2.94, 1.425, 1.755, 0.09, iron, metal);
      rear(0.759 * s, 1.467, 2.991, 1.294, 1.633, 0.061, 0x897660, metal);
      rear(0.189 * s, 1.449, 3.039, 0.055, 1.364, 0.062, steel, metal);
      rear(1.6 * s, 1.222, 3.047, 0.22, 0.34, 0.077, 0xf15236, 1);
      rear(0.788 * s, 1.839, 3.05, 0.89, 0.463, 0.061, ink, screen557);
    }
    rear(0, 0.571, 2.981, 3.792, 0.253, 0.201, steel, metal);
    box(x + 0.83, 2.573, z, 0.914, 0.107, 1.234, iron, metal);
    box(x + 0.83, 2.667, z, 0.787, 0.081, 1.114, steel, metal);
    box(x - 1.54, 2.017, z, 0.119, 0.58, 3.061, 0x202f36, metal, 0, 0, -0.22);
    box(x - 1.602, 2.031, z, 0.122, 0.57, 0.103, steel, metal, 0, 0, -0.22);
    box(x - 2.971, 1.2, z, 0.077, 0.504, 1.8, ink, metal);
    for (let j = 0; j < 4; j++) box(x - 3, 1.02 + j * 0.12, z, 0.073, 0.042, 1.785, steel, metal);
  }
  function equipment() {
    for (const p of props) {
      const { x, z, w, d, H, k } = p;
      switch (k) {
        case "water":
          fountain(p);
          break;
        case "rover":
          rover(x, z);
          break;
        case "stall":
        case "spice":
          booth(p);
          break;
        case "garden":
          box(x, 0.51, z, w - 0.11, 1.02, d - 0.11, blue, mosaic);
          box(x, 1.081, z, w, 0.155, d, cream);
          box(x, 1.191, z, w - 0.18, 0.09, d - 0.18, leaf);
          palm(x, z, 1.23, 3.8);
          break;
        case "jars":
          box(x, 0.22, z, w - 0.04, 0.44, d - 0.04, oak, wood);
          for (let i = 0; i < w; i++) pottery(x - w / 2 + i + 0.5, 0.44, z, 0.81, [blue, rust, rock, teal][i]);
          break;
        case "bags":
          if (reduced) {
            box(x, H * 0.5, z, w - 0.04, H, d - 0.04, 0xb69b75);
            break;
          }
          for (let j = 0; j < 4; j++)
            for (let i = 0; i < w; i++)
              for (let k = 0; k < d; k++) {
                box(
                  x - w * 0.5 + i + 0.5,
                  0.147 + j * 0.286,
                  z - d * 0.5 + k + 0.5,
                  0.98,
                  0.293,
                  0.933,
                  [0xb69360, 0xc4aa7f, 0xc19961][(i + j + k) % 3],
                  stone,
                  0.046 * (((j + k + i) % 3) - 1),
                  0.014 * ((k % 3) - 1),
                  0.031 * ((i % 3) - 1),
                );
              }
          break;
        case "cart":
          box(x, 1.142, z, w - 0.13, 1.74, d - 0.13, oak, wood);
          box(x, 1.327, z, w - 0.08, 0.68, d - 0.06, rust, rug);
          for (const a of [-1, 1])
            for (const t of [-1, 1]) drum(x + a * 1.17, 0.469, z + t * 0.97, 0.49, 0.109, timber, wood, false);
          break;
        default:
          crate(p);
      }
    }
  }
  function staticWorld(batch) {
    b = batch;
    // Detail changes only affect trim. Covers, doors, signage and collision never depend on the preset.
    reduced = typeof S !== "undefined" && S.lod531 !== false && S.detail522 === "low";
    try {
      shells();
      detail();
      equipment();
    } finally {
      b = null;
    }
  }
  return {
    def,
    theme,
    at,
    level,
    roof,
    props,
    safeCell,
    install,
    material,
    staticWorld,
    spray,
    route,
    pois,
    label,
    map,
    labels,
    relay,
  };
}
const Mirage557 = createMirage557();
