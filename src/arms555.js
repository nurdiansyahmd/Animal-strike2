// Local weapon coordinates in metres. -Z is down the barrel. The same list drives the
// studio, world and view model. Bindings are named so animations need no mesh scans.
const Arms555 = (() => {
  const K = Kit556,
    tau = Math.PI * 2,
    empty = {},
    cache = new Map(),
    local = new Float32Array(16),
    out = new Float32Array(16);
  const ink = [0.047, 0.062, 0.083],
    black = [0.022, 0.031, 0.046],
    gun = [0.152, 0.189, 0.227],
    steel = [0.324, 0.37, 0.416],
    pale = [0.64, 0.7, 0.75],
    bronze = [0.87, 0.49, 0.156],
    rub = [0.082, 0.094, 0.113],
    wood = [0.51, 0.225, 0.086],
    tan = [0.56, 0.46, 0.315],
    teal = [0.092, 0.75, 0.69];
  const mk = "ak17mk2";
  const lenses = { prism: 3.5, flip: 4, longscope: 6, dot: 1, reflex: 1, holo: 1, acog: 4, scope: 8, variable: 6, factory: 1 };
  // Visual dimensions in the shared weapon space. Radius and depth are
  // independent of magnification and of the current mesh detail setting.
  const optics = {
    reflex: { radius: 0.022, depth: 0.028, pistolRadius: 0.0185 },
    dot: { radius: 0.024, depth: 0.035, pistolRadius: 0.02 },
    holo: { radius: 0.027, depth: 0.041, pistolRadius: 0.022 },
    prism: { radius: 0.024, depth: 0.108 },
    flip: { radius: 0.022, depth: 0.084 },
    longscope: { radius: 0.024, depth: 0.195 },
    acog: { radius: 0.03, depth: 0.101 },
    variable: { radius: 0.031, depth: 0.128 },
    scope: { radius: 0.032, depth: 0.144 },
    factory: { radius: 0.032, depth: 0.144 },
  };
  const finish = { metal: 0.281, rubber: 0.306, wood: 0.329, paint: 0.352, lit: 4 };
  function build(key, c = {}, lod = 2) {
    const type = K.types[key],
      pistol = type === "pistol",
      mg = type === "mg",
      sg = type === "shotgun",
      smg = type === "smg",
      sn = type === "sniper";
    const high = lod > 1,
      mid = lod > 0,
      ak = key === "ak17",
      bull = ["aug", "p90", "famas"].includes(key),
      drum = c.mag === "drum" || mg || key === "bizon",
      pump = ["shotgun", "sawedoff"].includes(key);
    const rev = key === "r8",
      short = key === "sawedoff",
      side = key === "dualberettas",
      optic = c.optic || (sn ? "factory" : null);
    // Silhouette differences are local to the weapon. They never affect actor hitboxes.
    const extension = {
      ak17mk2: -0.036,
      m4a1: 0.02,
      m4a1s: -0.06,
      scarh: 0.052,
      sg553: -0.065,
      galil: 0.021,
      mp9: -0.085,
      mac10: -0.116,
      mp5: -0.063,
      mp7: -0.032,
      bizon: 0.052,
      mg42: 0.113,
      m249: -0.043,
      ssg08: -0.074,
      awm: 0.088,
      svd: 0.046,
      scar20: -0.04,
      mag7: -0.18,
      p250: -0.01,
      tec9: 0.068,
      p2000: -0.014,
      usp: 0.015,
    };
    const all = [],
      seed = K.guns.indexOf(key),
      long = c.barrel === "long" ? 0.095 : c.barrel === "short" ? -0.083 : 0;
    const width = pistol ? 0.054 : mg ? 0.092 : 0.073,
      h = pistol ? 0.052 : mg ? 0.116 : 0.092;
    const tube =
      (pistol
        ? key === "deagle"
          ? 0.258
          : rev
            ? 0.245
            : 0.204
        : smg
          ? 0.445
          : sn
            ? 0.9
            : short
              ? 0.45
              : bull
                ? 0.45
                : sg
                  ? 0.76
                  : mg
                    ? 0.805
                    : 0.696) +
      (extension[key] ?? (seed % 4) * 0.014) +
      (pistol ? 0.47 : 1) * long;
    const fore = pistol
      ? tube - 0.038
      : Math.max(0.286, Math.min(tube - 0.084, smg ? 0.36 : sn ? 0.575 : sg ? 0.51 : mg ? 0.562 : 0.482));
    const paint =
      c.cosmetic === "polar"
        ? [0.63, 0.77, 0.81]
        : c.cosmetic === "gold"
          ? [0.927, 0.64, 0.167]
          : ["scarh", "aug", "mag7", "p90"].includes(key)
            ? tan
            : ak
              ? [0.135, 0.157, 0.174]
              : seed % 3 === 0
                ? [0.21, 0.25, 0.266]
                : gun;
    const panels =
      ak || key === "svd" || key === "dbarrel" || short ? wood : c.cosmetic === "polar" ? gun : rub;
    let joint = "",
      slot = "body";
    function box(
      x,
      y,
      z,
      w,
      d,
      l,
      col = ink,
      p = 0,
      r = 0,
      shape = "box",
      mat = col === rub ? "rubber" : col === wood ? "wood" : col === paint ? "paint" : "metal",
      yaw = 0,
    ) {
      all.push({ x, y, z, w, d, l, col, p, r, shape, mat, yaw, joint, slot });
    }
    const pad = (x, y, z, w, d, l, col, p = 0, r = 0) =>
      box(x, y, z, w, d, l, col, p, r, mid ? "pad" : "box");
    const pipe = (x, y, z, d, l, col) => box(x, y, z, d, l, d, col, Math.PI / 2, 0, "cyl");
    const stud = (x, y, z, d, col) => box(x, y, z, d, 0.005, d, col, 0, Math.PI / 2, "cyl");
    const profile = optics[optic] || optics.dot;
    const rad = pistol ? profile.pistolRadius || profile.radius : profile.radius;
    // Seat the housing on the slide or rail. The rail loses its teeth on low
    // detail, so extend the foot downwards without moving the sight axis.
    const railTop = pistol ? (rev ? 0.054 : 0.068) : mid ? 0.089 : 0.072;
    const opticY = (pistol ? 0.083 : 0.106) + rad;
    const sockets = {
      muzzle: [0, 0.036, -tube],
      optic: [0, opticY, -0.053],
      under: [0, -0.052, -fore + 0.061],
      mag: [0, -0.117, pistol ? 0.01 : bull ? 0.146 : -0.147],
      stock: [0, -0.013, 0.178],
      light: [width * 0.74, 0, -fore + 0.06],
      laser: [-width * 0.74, 0, -fore + 0.06],
      grip: [0, -0.066, 0.018],
    };
    if (!pistol) {
      slot = "stock";
      const end =
        c.stock === "light" ? 0.292 : c.stock === "heavy" ? 0.406 : short ? 0.126 : bull ? 0.32 : 0.364;
      if (!short) {
        pipe(0, 0.014, end * 0.47, 0.041, end * 0.86, gun);
        const depth = end * (bull ? 0.92 : ak ? 0.87 : 0.49);
        pad(
          0,
          -0.008,
          end - depth * 0.5,
          0.072,
          c.stock === "heavy" ? 0.136 : 0.101,
          depth,
          c.stock ? ink : panels,
          -0.06,
        );
        pad(0, -0.024, end, 0.079, 0.146, 0.029, rub, -0.096);
        pad(0, 0.035, end - depth * 0.49, 0.067, 0.032, depth * 0.87, c.stock === "tac" ? steel : paint);
        if (mid)
          for (const s of [-1, 1]) {
            box(0.036 * s, -0.011, end - depth * 0.47, 0.005, 0.041, depth * 0.62, black, -0.16);
            box(0.038 * s, -0.012, end - depth * 0.47, 0.004, 0.023, depth * 0.55, gun, -0.16);
            stud(0.04 * s, 0.008, end - 0.042, 0.014, steel);
          }
      }
      slot = "body";
      pad(0, 0.013, -0.101, width, h, 0.345, paint);
      pad(0, 0.052, -0.093, width * 0.91, 0.045, 0.315, ak ? gun : ink);
      box(0, -0.026, -0.114, width * 0.97, 0.037, 0.254, ink);
      pad(0, 0.019, -(fore + 0.215) / 2, 0.078, 0.076, fore - 0.19, panels);
      pipe(0, 0.035, -(tube + 0.215) / 2, 0.029, tube - 0.18, black);
      pipe(0, 0.06, -(fore + 0.208) / 2, 0.028, fore - 0.204, ak ? gun : rub);
      if (key === "dbarrel") pipe(0, 0.002, -(tube + 0.215) / 2, 0.032, tube - 0.18, gun);
      if (sg) pipe(0, -0.004, -(tube + 0.156) / 2, 0.026, tube - 0.237, ink);
      if (pump) {
        joint = "pump";
        pad(0, -0.026, -fore + 0.067, 0.086, 0.054, 0.151, wood);
        joint = "";
      }
      if (mid) {
        box(0, 0.078, -0.13, 0.046, 0.014, 0.34, steel);
        for (let i = 0; i < (high ? 19 : 7); i++)
          box(0, 0.088, 0.024 - i * (high ? 0.017 : 0.046), 0.05, 0.009, high ? 0.009 : 0.025, ink);
        for (const s of [-1, 1]) {
          box(s * width * 0.48, 0.012, -0.103, 0.009, 0.05, 0.297, gun);
          box(s * width * 0.53, 0.012, -0.116, 0.006, 0.037, 0.222, ink);
          for (let i = 0; i < 5; i++)
            stud(s * width * 0.589, -0.011, 0.021 - i * 0.054, 0.011, i === 1 ? bronze : steel);
          for (let i = 0; i < 7; i++)
            box(
              s * 0.039,
              0.026,
              -0.257 - (i * (fore - 0.288)) / 7,
              0.005,
              0.026,
              0.011,
              ak ? wood : black,
              -0.27,
            );
          if (high)
            for (let i = 0; i < 8; i++)
              box(s * 0.041, -0.003, -0.255 - (i * (fore - 0.285)) / 8, 0.003, 0.014, 0.008, ak ? rub : gun);
          box(0.043 * s, 0.013, -0.105, 0.004, 0.012, 0.062, black);
          for (let i = 0; i < 6; i++)
            box(
              0.045 * s,
              0.013,
              -0.084 - i * 0.008,
              0.002,
              0.007,
              i === 2 ? 0.006 : 0.003,
              i < 2 ? bronze : pale,
            );
        }
        box(0.035, 0.035, -0.114, 0.014, 0.033, 0.12, black);
        joint = "bolt";
        pad(0.042, 0.036, -0.11, 0.009, 0.022, 0.098, steel);
        pad(sn ? 0.064 : 0.055, sn ? 0.025 : 0.041, sn ? 0.006 : -0.076, 0.055, 0.016, 0.022, gun);
        joint = "";
        if (sn) pad(0.074, 0.025, 0.006, 0.027, 0.026, 0.023, black);
        box(-0.044, -0.002, -0.068, 0.01, 0.013, 0.072, steel, 0.32);
      }
      if (mid) {
        if (["m4a1", "m4a1s", "famas"].includes(key) && !optic) {
          pad(0, 0.141, -0.105, 0.036, 0.018, 0.198, gun);
          for (const z of [-0.19, -0.02]) pad(0, 0.115, z, 0.031, 0.063, 0.023, ink, z < -0.1 ? 0.35 : -0.35);
        }
        if (key === "bizon") pipe(0, -0.051, -0.262, 0.085, 0.307, ink);
        if (sn) {
          pad(0, 0.046, 0.233, 0.076, 0.046, 0.177, ink, -0.046);
          for (const sign of [-1, 1]) pad(sign * 0.027, -0.037, -fore + 0.057, 0.017, 0.021, 0.21, gun, 0.07);
        }
        if (mg) {
          pad(0, 0.019, -0.131, 0.108, 0.112, 0.22, paint);
          for (let i = 0; i < 6; i++)
            pipe(-0.078, -0.02 - i * 0.015, -0.138, 0.014, 0.092, i % 2 ? bronze : gun);
          pad(-0.059, -0.052, -0.145, 0.051, 0.127, 0.119, ink);
        }
        if (key === "p90") {
          pad(0, -0.029, -0.231, 0.062, 0.119, 0.056, ink, 0.29);
          pad(0, -0.088, -0.132, 0.04, 0.025, 0.222, gun);
        }
        if (key === "scarh") pad(0, 0.059, -0.252, 0.086, 0.046, 0.307, tan);
        if (key === "aug" || key === "famas") pad(0, -0.044, 0.041, 0.062, 0.057, 0.243, paint);
      }
      if (!optic) {
        pad(0, 0.069, -tube + 0.084, 0.016, 0.076, 0.019, gun);
        box(0, 0.098, -0.046, 0.05, 0.015, 0.022, ink);
      }
    } else {
      pad(0, 0.006, -0.066, width, 0.059, 0.218, ink);
      if (key === "tec9") {
        pipe(0, 0.039, -0.158, 0.065, 0.19, gun);
        if (mid)
          for (let i = 0; i < 5; i++)
            for (const sign of [-1, 1]) stud(0.032 * sign, 0.039, -0.125 - 0.025 * i, 0.012, black);
      }
      if (rev) {
        box(0, 0.014, -0.061, 0.071, 0.084, 0.071, steel, Math.PI / 2, 0, "cyl");
        pad(0, 0.042, -0.161, 0.039, 0.032, 0.146, gun);
      } else {
        joint = "slide";
        pad(
          0,
          0.044,
          -(tube - 0.075) * 0.5,
          width * 0.98,
          0.051,
          tube + 0.055,
          key === "deagle" ? steel : paint,
        );
        if (mid)
          for (let j = 0; j < 7; j++)
            for (let s of [-1, 1]) box(s * 0.027, 0.043, 0.028 - j * 0.008, 0.003, 0.035, 0.004, black, 0.23);
        box(0, 0.069, -0.092, 0.029, 0.004, 0.055, black);
        box(0, 0.07, -0.096, 0.025, 0.004, 0.047, gun);
        if (!optic) {
          box(0, 0.073, -tube + 0.029, 0.008, 0.01, 0.012, ink);
          box(0, 0.073, 0.002, 0.039, 0.01, 0.015, rub);
        }
        joint = "";
      }
      pipe(0, 0.036, -tube + 0.05, 0.019, 0.135, black);
    }
    slot = "grip";
    pad(0, -0.069, 0.018, 0.055, 0.14, 0.073, c.grip === "rubber" ? rub : panels, -0.19);
    pad(0, -0.128, 0.03, 0.059, 0.024, 0.078, ink, -0.19);
    if (mid)
      for (let j = 0; j < 7; j++)
        box(
          0,
          -0.055 - j * 0.01,
          0.014 + j * 0.002,
          0.057,
          0.004,
          0.071,
          c.grip === "grain" ? steel : black,
          -0.19,
        );
    slot = "body";
    box(0, -0.074, -0.047, 0.021, 0.009, 0.085, ink);
    box(0, -0.049, -0.084, 0.021, 0.054, 0.01, ink, -0.17);
    joint = "trigger";
    pad(0, -0.047, -0.037, 0.014, 0.042, 0.012, steel, 0.32);
    joint = "";
    if (!rev && !pump && !["dbarrel", "sawedoff", "autoshotgun"].includes(key)) {
      slot = "mag";
      joint = "mag";
      const z = sockets.mag[2],
        len =
          (pistol ? 0.061 : smg ? 0.204 : drum ? 0.146 : 0.17) *
          (c.mag === "ext" ? 1.3 : c.mag === "fast" ? 0.88 : 1),
        y = pistol ? -0.115 : -0.016,
        mw = drum ? 0.126 : pistol ? 0.044 : 0.055;
      const angle = ak ? 0.3 : bull ? 0.06 : pistol ? -0.18 : 0.12;
      if (key === "p90") {
        pad(0, 0.072, -0.122, 0.056, 0.039, 0.368, [0.37, 0.258, 0.128]);
      } else {
        pad(0, y - len * 0.48, z, mw, len, drum ? 0.127 : smg ? 0.062 : 0.084, drum ? paint : ink, angle);
        pad(
          0,
          y - len * 0.96,
          z - angle * len * 0.47,
          mw * 1.07,
          0.021,
          drum ? 0.128 : 0.087,
          c.mag === "fast" ? bronze : gun,
          angle,
        );
        if (mid && !pistol)
          for (let j = -1; j < 2; j++)
            box(0, y - len * 0.52, z + j * 0.018, mw + 0.003, len * 0.74, 0.006, gun, angle);
        if (high) box(0, y + 0.013, z + 0.015, 0.021, 0.018, 0.048, bronze);
      }
      joint = "";
    }
    slot = "barrel";
    pipe(0, 0.036, -tube + 0.025, 0.034, 0.076, steel);
    slot = "muzzle";
    const sil = c.muzzle === "sil" || ["mp5", "usp", "m4a1s"].includes(key);
    const ml = sil ? 0.177 : c.muzzle ? 0.086 : 0.049,
      md = sil ? 0.052 : 0.038;
    pipe(0, 0.036, -tube - ml / 2, md, ml, ink);
    if (mid)
      for (let j = 0; j < 4; j++)
        pipe(0, 0.036, -tube - (ml * (j + 0.5)) / 4, md + 0.002, 0.006, c.muzzle === "brake" ? black : gun);
    pipe(0, 0.036, -tube - ml - 0.001, md * 0.64, 0.003, black);
    slot = "under";
    if (c.under === "beam") {
      pipe(0, -0.065, -0.368, 0.043, 0.113, ink);
      pipe(0, -0.065, -0.425, 0.026, 0.005, [1, 0.19, 0.03]);
      all.at(-1).mat = "lit";
    } else if (c.under) {
      pad(0, -0.016, -fore + 0.068, 0.055, 0.026, 0.117, gun);
      pad(
        0,
        -0.072,
        -fore + 0.064,
        0.044,
        0.12,
        0.048,
        rub,
        c.under === "angle" ? -0.72 : c.under === "tac" ? 0.27 : 0.04,
      );
      if (mid)
        for (let i = 0; i < 6; i++)
          box(
            0,
            -0.043 - 0.012 * i,
            -fore + 0.064,
            0.047,
            0.004,
            0.048,
            ink,
            c.under === "angle" ? -0.72 : 0,
          );
    }
    for (const s of ["light", "laser"])
      if (c[s]) {
        slot = s;
        const [x, y, z] = sockets[s],
          d = s === "laser" ? 0.02 : 0.035;
        box(x * 0.84, 0, z, 0.025, 0.03, 0.061, rub);
        pipe(x, 0, z, d, 0.114, gun);
        pipe(x, 0, z - 0.047, d * 1.24, 0.036, ink);
        box(
          x,
          0,
          z - 0.066,
          d * 0.76,
          0.003,
          d * 0.76,
          s === "light" ? pale : c.laser === "green" ? teal : [1, 0.12, 0.067],
          Math.PI / 2,
          0,
          "cyl",
          "lit",
        );
      }
    if (key === mk && optic) {
      // Simplified housings for Classic and for the initial glTF download.
      slot = "optic";
      const [,y,z] = sockets.optic;
      const wide = optic === "holo", hybrid = optic === "flip";
      const wall = .004, depth = profile.depth;
      pad(0, (railTop+y-rad)/2, z-depth*.47, rad*1.85, y-rad-railTop, depth+.022, ink);
      function windowFrame(at, size, len) {
        const top = wide ? .8 : .57;
        const h = wide ? .78 : .57;
        const outline = [[-1,-1],[1,-1],[1,h],[top,1],[-top,1],[-1,h]];
        for (let j=0; j<outline.length; j++) {
          const [a,b]=outline[j], [c,d]=outline[(j+1)%outline.length], r=size+wall/2;
          box(r*(a+c)/2, y+r*(b+d)/2, at-len/2, Math.hypot(c-a,d-b)*r+wall, wall, len, j===3 ? gun : ink, 0, Math.atan2(d-b,c-a));
        }
        stud(-size-.005,y-size*.57,at-len/2,.012,steel);
      }
      if (wide || optic === "dot") {
        windowFrame(z,rad,wide ? .036 : .018);
        if (wide) for (const k of [-1,1]) pad(.014*k,y-rad-.009,z+.004,.011,.008,.006,gun);
      } else {
        if (hybrid) {
          const frontIndex = all.length;
          windowFrame(-.175,.0196,.019);
          pad(0,(railTop+y-.0196)/2,-.185,.042,y-.0196-railTop,.038,gun);
          for(let i=frontIndex;i<all.length;i++) all[i].bore = true;
          joint = "flip";
        }
        const n=mid ? 18 : 10, width=2*Math.tan(Math.PI/n);
        for (let i=0; i<n; i++) {
          const a=i*tau/n, dx=Math.sin(a),dy=Math.cos(a);
          const ring=(at,r,len,col)=>box(r*dx,y+r*dy,at,(r+.003)*width,wall,len,col,0,-a);
          ring(z-.007,rad+.002,.016,ink);
          if (mid) ring(z-.019,rad+.004,.008,gun);
          if (high) {
            ring(z-depth+.01,rad+.007,.021,rub);
            all.at(-1).bore = true;
          }
          ring(z-depth*.5,rad+.002,depth,gun);
          all.at(-1).bore = true;
        }
        box(0,y+rad+.008,z-depth*.46,.018,.011,.018,ink,0,0,"cyl");
        joint = "";
      }
    } else if (optic) {
      slot = "optic";
      const [, y, z] = sockets.optic;
      const tubeSight = ["factory", "variable", "acog", "scope", "prism"].includes(optic);
      const length = profile.depth * (pistol ? 0.84 : 1);
      const wall = rad * 0.18,
        radius = rad + wall / 2;
      const baseTop = y - rad - wall * 0.4;
      pad(
        0,
        (railTop + baseTop) / 2,
        z - length * 0.44,
        Math.min(rad * 1.67, 0.048),
        baseTop - railTop,
        length + 0.011,
        ink,
      );
      const count = mid ? 20 : 10;
      // Cover the joints between adjacent segments even on the ten-sided LOD.
      const span = 2 * Math.tan(Math.PI / count);
      for (let i = 0; i < count; i++) {
        const a = (i * tau) / count,
          sx = Math.sin(a),
          sy = Math.cos(a);
        box(
          radius * sx,
          y + radius * sy,
          z - length / 2,
          (rad + wall) * span,
          wall,
          length,
          i === 0 ? gun : ink,
          0,
          -a,
        );
        if (high && tubeSight) {
          const rim = rad + wall * 1.31;
          box(rim * sx, y + rim * sy, z - 0.016, (rim + wall * 0.39) * span, wall * 0.78, 0.024, rub, 0, -a);
        }
      }
      if (tubeSight || optic === "holo") {
        const knob = rad * 0.7,
          offset = rad + wall * 1.95,
          center = z - length * 0.48;
        box(0, y + offset, center, knob, knob * 0.62, knob, gun, 0, 0, "cyl");
        box(offset, y, center, knob, knob * 0.7, knob, ink, 0, Math.PI / 2, "cyl");
      }
      if (mid) box(-rad - wall * 1.24, y, z - length * 0.63, wall * 0.64, rad * 0.27, rad * 0.54, bronze);
    }
    slot = "cosmetic";
    if (c.cosmetic === "tag") {
      joint = "charm";
      pad(-0.047, -0.041, -0.092, 0.012, 0.045, 0.029, bronze);
      joint = "";
    }
    if (c.cosmetic === "counter") {
      // A two-digit, seven-segment display on the shooter's side. Only active bars are submitted.
      box(-width * 0.5 - 0.015, 0.015, -0.121, 0.015, 0.044, 0.069, black);
      for (let i = 0; i < 2; i++) {
        const origin = -0.137 + i * 0.031;
        for (const [j, [dy, dz]] of [
          [1, 0],
          [0.5, 1],
          [-0.5, 1],
          [-1, 0],
          [-0.5, -1],
          [0.5, -1],
          [0, 0],
        ].entries()) {
          box(
            -width * 0.5 - 0.024,
            0.015 + dy * 0.015,
            origin + dz * 0.009,
            0.002,
            dz ? 0.014 : 0.003,
            dz ? 0.003 : 0.017,
            teal,
            0,
            0,
            "box",
            "lit",
          );
          all.at(-1).digit = i;
          all.at(-1).bar = j;
        }
      }
    }
    if (c.cosmetic === "sticker") {
      box(-width * 0.5 - 0.009, 0.013, -0.13, 0.007, 0.039, 0.066, black);
      for (let i = 0; i < 3; i++)
        box(
          -width * 0.5 - 0.014,
          0.013,
          -0.146 + i * 0.016,
          0.004,
          0.021,
          0.007,
          bronze,
          0.34,
          0,
          "box",
          "lit",
        );
    }
    const result = { parts: all, sockets, optic, rad, muzzle: tube + ml, pistol, side, rev, pump };
    if (key === mk) {
      if (optic === "flip") result.front = [0, opticY, -.175];
      const mz = { sil: 0.871, flash: 0.798, brake: 0.797 }[c.muzzle] || 0.712;
      // Inner half-width, half-height, axis and glass plane in the GLB source grid.
      const [rx, ry, cy, cz] = {
        dot: [35,32,319,1178], holo: [44,37,309,1266],
        prism: [41,41,311,1327], flip: [36,36,309,1370],
        longscope: [38,38,308,1425],
      }[optic] || [0,0,352,1370];
      const u = 0.00056;
      result.forge = {
        ...result,
        rad: rx * u, radY: ry * u,
        front: optic === "flip" ? [0, (500-cy)*u, (1080-1400)*u] : null,
        muzzle: mz,
        sockets: {
          ...sockets,
          optic: [0, (500-cy)*u, (cz-1400)*u],
          muzzle: [0, 0.00224, -mz],
          mag: [0, -0.095, -0.161],
          under: [0, -0.052, c.under === "angle" ? -0.38 : -0.364],
          stock: [0, -0.016, 0.054],
        },
      };
    }
    return result;
  }
  function quality() {
    return S.detail555 === "low" ? 0 : S.detail555 === "high" ? 2 : Math.max(0, 2 - Perf549.stage());
  }
  function spec(k, c, lod) {
    const id = k + ":" + lod + ":" + K.keys.map((s) => c[s] || "").join(".");
    if (!cache.has(id)) {
      if (cache.size >= 96) cache.delete(cache.keys().next().value);
      cache.set(id, build(k, c, lod));
    }
    return cache.get(id);
  }
  const own = (a) => a && a.isPlayer && !a.zombie;
  function enabled(a, w) {
    return !!(
      a &&
      w &&
      !a.zombie &&
      K.guns.includes(a.cur) &&
      !a.ghost &&
      (a.cur === mk || S.detail555 !== "original" || Smith556.config(a, w))
    );
  }
  function inspect(a) {
    if (own(a) && a.alive && enabled(a, WEAPONS[a.cur]) && !a.reloadT && !a.ads && !a.scoped) {
      a.inspect555 = G.time + 0.0;
      a.inspectKey = a.cur;
    }
  }
  function inspecting(a) {
    if (a.inspect555 == null) return 0;
    const t = G.time - a.inspect555;
    if (
      t < 0 ||
      t > (a.cur===mk ? 3.25 : 2.15) ||
      a.inspectKey !== a.cur ||
      a.reloadT ||
      a.ads ||
      a.scoped ||
      a.kick > 0.24 ||
      a.switchT > 0 ||
      !a.alive
    ) {
      a.inspect555 = null;
      return 0;
    }
    if(a.cur===mk) return K.ease(0,.52,t)*(1-K.ease(2.63,3.25,t));
    return Math.sin((t * Math.PI) / 2.15) ** 2;
  }
  function sight(a, w) {
    if (!enabled(a, w)) return null;
    return Smith556.config(a, w)?.optic || (w.scope ? "factory" : null);
  }
  function aim(a) {
    return a?.alive && a.adsK > 0.74 && sight(a, WEAPONS[a.cur]) && a.boltT <= 0;
  }
  function zoom(a, w) {
    const o = sight(a, w);
    if (o === "variable") return K.power(o, a.mag555);
    if (o === "flip") return K.power(o, a.flip565);
    if (o === "longscope") return K.power(o, a.scope565);
    if (o === "factory") return w.st.zoom[Math.max(0, a.scoped - 1)] || w.st.zoom[0];
    return lenses[o] || 1;
  }
  function pip(a, w) {
    return (
      S.pip555 &&
      quality() === 2 &&
      S.lens555 !== "low" &&
      Renderer.backend?.includes("WebGL 2") &&
      a?.alive &&
      G.state === "play" &&
      zoom(a, w) > 1 &&
      !MAPS[G.mapIdx]?.blender
    );
  }
  // Project the actual glass transform (4x4 matrix + RGBA mode) into a
  // radius in viewport heights. Only the magnified reticle uses mode -37.96.
  function insetRadius(glass, vfov) {
    const d = glass.data;
    for (let i = 0; i < glass.n * 20; i += 20) {
      if (d[i + 19] > -37.5 || d[i + 19] < -38) continue;
      const radius = Math.hypot(d[i], d[i + 1], d[i + 2]) / 2;
      const offset = Math.hypot(d[i + 12], d[i + 13]);
      const depth = -d[i + 14];
      if (depth <= 0 || offset > radius * 0.05) return 0;
      // Keep the inset centred on the aim ray and inside the rim during recoil.
      return (radius - offset) / (2 * depth * Math.tan(vfov / 2));
    }
    return 0;
  }
  function modelOf(a) {
    const m = spec(a.cur, mod(a) || empty, quality());
    return m.forge && Renderer.readyAK565?.() ? m.forge : m;
  }
  function pose(a, w, ak, dt, x, y, z, yaw, pitch, roll) {
    if (!enabled(a, w)) return false;
    const model = modelOf(a);
    const i = inspecting(a),
      breathe = S.wSway === false ? 0 : Math.sin(G.time * 2.32) * 0.0023;
    if(a.cur===mk){
      const age=G.time-(a.inspect555??G.time);
      const side=1-2*K.ease(1.28,2.05,age);
      const focus=K.ease(.46,.96,age)*(1-K.ease(1.12,1.7,age));
      const rest=Weapon575.inertia(a,dt);
      // Orbit around the receiver. Keep the optic on the aim ray during ADS.
      x+=i*(-.161+.137*side)+rest.x*(1-ak);
      y+=i*(.169+.055*focus)+rest.y*(1-ak)+breathe*(1-ak);
      z-=i*(.274+.052*(1-side*side))-.011*breathe*ak;
      yaw+=i*1.22*side+rest.yaw;
      pitch+=i*(.17-.24*focus)+rest.pitch;
      roll+=i*(.41*side+.31*focus)+rest.roll;
    }else{
    x -= i * 0.159;
    y += i * 0.164 + breathe * (1 - ak);
    z -= i * 0.253;
    yaw += i * (0.99 + 0.3 * Math.sin(G.time * 3));
    roll += i * 0.36;
    pitch += i * 0.12;
    }
    if (a.cur === mk) {
      // Keep the stock clear of the camera in hip fire and show the action on reload.
      const pull = a.reloadT ? Math.sin(Math.PI * clamp(a.reloadT / (a.reloadDur || 1), 0, 1)) : 0;
      y += 0.025 * (1 - ak) + pull * 0.105;
      z -= 0.034 * (1 - ak) + 0.1 * pull;
      yaw += 0.072 * (1 - ak) + 0.21 * pull;
      roll -= 0.045 * (1 - ak);
      if (!model.optic) {
        const lock = 1 - ak;
        x *= lock;
        y = y * lock - (model.radY === 0 ? model.sockets.optic[1] : .108) * ak;
        yaw *= lock;
        roll *= lock;
        pitch *= lock;
      }
    }
    if (model.optic) {
      const k = ak * ak * (3 - 2 * ak),
        lock = 1 - k;
      x *= lock;
      y = y * lock - model.sockets.optic[1] * k;
      z = z * lock + (-0.175 + (a.kick || 0) * 0.009) * k;
      yaw *= lock;
      pitch *= lock;
      roll *= lock;
    }
    mTRS(_B, x, y, z, yaw, pitch, roll, 1, 1, 1);
    return true;
  }
  function cycle(a, w) {
    const peer = a.cur === mk && (a.remote || a.proxy);
    const t =
      a.reloadT > 0
        ? peer
          ? ((a.phase565 || 0) & 127) / 127
          : clamp(1 - a.reloadT / (a.reloadDur || 1), 0, 1)
        : 0;
    const take = Math.sin(Math.PI * clamp((t - 0.12) / 0.64, 0, 1)) ** 2;
    const charge = Math.sin(Math.PI * clamp((t - 0.68) / 0.3, 0, 1)) ** 2;
    const bolt = Math.sin(Math.PI * clamp((a.boltT || 0) / (w.st.bolt || 60 / w.rpm), 0, 1));
    const locked = a.inv?.[a.cur]?.mag === 0 && (!t || t < 0.78);
    const dry = peer ? !!(a.phase565 & 128) : a.inv?.[a.cur]?.mag === 0;
    const motion=a.cur===mk ? K.motion(t,dry,mod(a)?.mag,a.kick) : null;
    return {
      motion,
      progress: t,
      empty: dry,
      fire: a.kick || 0,
      take: motion?.take ?? take,
      charge: motion?.pull ?? charge,
      action: Math.max(charge, bolt, a.kick || 0),
      slide: Math.max(charge, a.kick || 0, locked ? 1 : 0),
    };
  }
  const digitBits = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111];
  function litSegment(part, kills) {
    const value = Math.min(99, kills || 0);
    return (
      part.bar === undefined ||
      !!(digitBits[part.digit ? value % 10 : Math.floor(value / 10)] & (1 << part.bar))
    );
  }
  function draw(b, base, a, pov, tip) {
    const k = a.cur,
      w = WEAPONS[k];
    if (!enabled(a, w)) return false;
    const c = Smith556.config(a, w) || empty;
    const d = pov ? 0 : Math.hypot(a.x - (G.camPos?.[0] || 0), a.z - (G.camPos?.[2] || 0));
    if (!pov && d > 26 && k !== mk) return false;
    const lod = pov ? quality() : d < 9 && quality() > 0 ? 1 : 0;
    const basic = spec(k, c, lod),
      anim = cycle(a, w);
    if (c.optic === "flip") {
      const target = a.flip565 === 1 ? 1 : 0;
      const age = G.time - (a.flipAt565 ?? -1);
      const f = age < 0 ? 1 : Math.min(age / .16, 1);
      anim.fold = (1-target) + (target*2-1) * f*f*(3-2*f);
    }
    if(k===mk) Weapon575.bind(a,c,anim,pov);
    anim.aperture = (a.adsK || 0) * (1 - (anim.fold || 0));
    const glb =
      k === mk &&
      (pov || (d < 16 && quality() > 0)) &&
      Renderer.holdAK565?.(b, base, pov, c, pov && lod === 2 ? 2 : 1, anim, a.tacOff);
    const model = glb ? basic.forge : basic;
    if(tip){
      tip[0]=model.sockets.muzzle[0];
      tip[1]=model.sockets.muzzle[1];
      tip[2]=-model.muzzle;
    }
    const skin = a.eq?.skin,
      sk = skin && skin !== "none" && c.cosmetic !== "gold" && c.cosmetic !== "polar";
    const t = G.time;
    if (!glb)
      for (let hand = 0; hand <= (model.side ? 1 : 0); hand++) {
        let j = 0;
        for (const part of model.parts) {
          let { x, y, z, p, r, yaw, col, shape, joint, mat } = part;
          if (pov && part.bore && anim.aperture > .88) continue;
          if (joint === "flip") x += .067 * anim.fold;
          if (hand) x -= 0.33;
          if (joint === "slide") z += 0.047 * anim.slide;
          if (joint === "bolt" || joint === "pump") z += anim.motion?.bolt ?? 0.075 * anim.action;
          if(joint==="mag"&&anim.detached)continue;
          if (joint === "mag" && anim.motion) {
            const m=anim.motion;
            x+=m.x;y+=m.y;z+=m.z;r+=m.roll;p+=m.tilt;
          } else if (joint === "mag") {
            y -= anim.take * 0.232;
            x -= anim.take * 0.046;
            r += anim.take * 0.22;
          }
          if (joint === "trigger") p -= 0.46 * (a.kick || 0);
          if (joint === "charm") {
            p += 0.34 * Math.sin(t * 6);
            z += 0.011 * Math.sin(t * 6);
          }
          if(anim.skin?.frost){
            if(part.slot==="mag"||joint==="mag"){
              col=mat==="rubber"?[.14,.51,.73]:[.19,.68,.94];
              if(mat==="paint")mat="metal";
            }else if(["grip","body","stock"].includes(part.slot)&&!["rubber","lit"].includes(mat))
              col=mat==="metal"?[.41,.57,.72]:anim.skin.shell;
          }else if(anim.skin && (mat==="paint"||mat==="wood"||mat==="metal")) col=anim.skin.shell;
          else if (sk && mat !== "lit" && (mat === "paint" || mat === "wood")) col = skinCol(skin, col, j);
          if (
            mat === "lit" &&
            ((a.tacOff &&
              (part.slot === "light" ||
                part.slot === "laser" ||
                (part.slot === "under" && c.under === "beam"))) ||
              !litSegment(part, a.kills))
          ) {
            col = ink;
            mat = "rubber";
          }
          mTRS(local, x, y, z, yaw, p, r, part.w, part.d, part.l);
          mMul(out, base, local);
          if (b.shape && shape !== "box") b.shape(shape, out, ...col, finish[mat]);
          else b.pushM(out, ...col, finish[mat]);
          j++;
        }
      }
    if(!glb && anim.skin?.frost){
      for(const side of [-1,1])for(let i=0;i<3;i++){
        mTRS(local,.034*side,.027,-.36-.042*i,0,0,0,.003,.005,.032);
        mMul(out,base,local);
        b.pushM(out,...anim.skin.light,4);
      }
    }else if(!glb && anim.skin){
      for(const side of [-1,1]){
        mTRS(local,.034*side,.012,-.111,0,.785,0,.005,.038,.038);
        mMul(out,base,local);
        b.pushM(out,...anim.skin.light,4);
      }
    }
    if (pov && model.optic) {
      const open = model.optic === "flip" && a.flip565 === 1;
      const [x, y, z] = open && model.front ? model.front : model.sockets.optic;
      const mode =
        open ? 34 : model.optic === "holo"
          ? 35
          : model.optic === "reflex"
            ? 36
            : lenses[model.optic] > 1 || model.optic === "factory"
              ? 37
              : 34;
      const q = S.lens555 === "low" ? 0 : S.lens555 === "high" ? 2 : lod;
      const weather =
        S.wet555 === false
          ? 0
          : Env522.field[3] > 0.06
            ? 1
            : W.themeKey === "dust"
              ? 2
              : W.themeKey === "icerush" || W.themeKey === "snow"
                ? 3
                : 0;
      const micro = open && model.front;
      const rx = micro ? .0196 : model.rad, ry = micro ? .01792 : model.radY || rx;
      mTRS(local, x, y, glb ? z : z - 0.004, 0, 0, 0, rx * 2, ry * 2, 0.0005);
      mMul(out, base, local);
      // Pack shape and quality separately from opacity and weather. No extra draw.
      const shape = k !== mk ? 0 : open || model.optic === "dot" ? 1 :
        model.optic === "holo" ? 2 : model.optic === "prism" ? 3 :
        model.optic === "flip" ? 4 : model.optic === "longscope" ? 5 : 0;
      b.pushM(out, clamp((a.adsK - 0.43) * 2.2, 0, 1), q + 4 * shape, weather, -mode - 0.96);

    }
    return true;
  }
  function mod(a) {
    return Smith556.config(a, WEAPONS[a.cur]);
  }
  function hand(a, w, s) {
    const cfg = mod(a) || empty,
      model = modelOf(a);
    if (s === 1) return _B;
    const motion = cycle(a, w),
      t = motion.take,
      u = motion.charge;
    if(motion.motion){
      const m=motion.motion, g=cfg.under, drum=cfg.mag==="drum";
      const cx=g==="beam"?-.030:-.012, cy=g==="vertical"?-.102:g==="angle"?-.077:g==="beam"?-.051:-.044;
      const cz=g==="angle"?-.38:g==="beam"?-.314:g==="vertical"?-.365:-.36;
      const anchor=(v,b,c)=>lerp(lerp(v,b,m.contact),c,m.pull);
      const gx=anchor(cx,m.x-.02+(drum?-.021:0),.048),
        gy=anchor(cy,m.y-(drum?.123:.108),.036),
        gz=anchor(cz,m.z-.177,-.247+m.bolt);
      const bend=anchor(g==="angle"?.37:g==="vertical"?-.18:.03,m.tilt,.35);
      // Solve the transform about the palm, not the weapon origin.
      mTRS(local,gx,gy,gz,anchor(g==="beam"?.15:0,.19,-.61),bend,anchor(g==="vertical"?-.24:0,m.roll,-1.03),1,1,1);
      for(let j=0;j<3;j++)local[12+j]+=.012*local[j]+.043*local[4+j]-(w.lh||0)*local[8+j];
      mMul(out,_B,local);
      if(a.inspect555!=null){
        // Release the foregrip while the receiver rolls across to the other side.
        const age=G.time-a.inspect555;
        const off=K.ease(1.34,1.77,age)*(1-K.ease(2.82,3.24,age));
        out[12]-=.43*off;out[13]-=.52*off;
      }
      return out;
    }
    const grip = cfg.under && cfg.under !== "beam";
    const target = grip ? model.sockets.under[2] : w.lh || -0.02;
    const mag = model.sockets.mag;
    const contact = Math.sqrt(t);
    const z = lerp(lerp(target, mag[2], contact), model.pistol ? 0.02 : -0.024, u);
    mTRS(
      local,
      -0.031 * t + (model.pistol ? -0.04 : 0),
      -0.175 * t +
        0.059 * u -
        (grip ? (cfg.under === "angle" ? 0.025 : 0.048) * (1 - contact) : 0),
      z - (w.lh || 0) + (model.pump ? 0.074 * motion.action : 0),
      0.14 * t,
      0.17 * t,
      -0.23 * t,
      1,
      1,
      1,
    );
    mMul(out, _B, local);
    return out;
  }
  return {
    build,
    spec,
    litSegment,
    modelOf,
    power: (a) => (mod(a)?.muzzle === "sil" ? 0.24 : mod(a)?.muzzle === "flash" ? 0.43 : 1),
    mod,
    draw,
    pose,
    enabled,
    inspect,
    aim,
    zoom,
    sight,
    hand,
    pip,
    insetRadius,
    quality,
    cache,
  };
})();
