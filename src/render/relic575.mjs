// Shared inlays in the receiver's local space. Bake the facets into four indexed batches
// per detail tier. The moving dial pivots on X, without new geometry on a shot.
import * as T from "../../vendor/three.module.js";
const cache = new Map(),
  TAU = Math.PI * 2;
function build(high) {
  if (cache.has(high)) return cache.get(high);
  const parts = Array.from({ length: 4 }, () => ({ p: [], i: [] }));
  const triangle = (n, a, b, c) => {
    const g = parts[n],
      k = g.p.length / 3;
    for (const v of [a, b, c, c, b, a]) g.p.push(v[0] * 0.001, v[1] * 0.001, v[2] * 0.001);
    g.i.push(k, k + 1, k + 2, k + 3, k + 4, k + 5);
  };
  const quad = (n, a, b, c, d) => {
    triangle(n, a, b, c);
    triangle(n, c, d, a);
  };
  for (const sign of [-1, 1]) {
    const v = (x, z, y) => [x * sign, y, z];
    const line = (n, x, w, path) => {
      for (let i = 1; i < path.length; i++) {
        const [z, y] = path[i - 1],
          [q, r] = path[i],
          k = (w * 0.5) / Math.hypot(z - q, y - r),
          a = (r - y) * k,
          b = (z - q) * k;
        quad(n, v(x, z + a, y + b), v(x, z - a, y - b), v(x, q - a, r - b), v(x, q + a, r + b));
      }
    };
    const plate = (x, pts) => {
      const z = pts.reduce((k, p) => k + p[0], 0) / pts.length,
        y = pts.reduce((k, p) => k + p[1], 0) / pts.length;
      const inset = (t, [a, b], k) => v(k, z + (a - z) * t, y + (b - y) * t);
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i],
          b = pts[(i + 1) % pts.length],
          A = inset(0.92, a, x),
          B = inset(0.92, b, x);
        triangle(0, A, B, v(x + 1.25, z, y));
        quad(1, inset(1, a, x - 2.2), inset(1, b, x - 2.2), B, A);
      }
    };
    // Gilded barrel bands and luminous barrel sleeve.
    const barrel = (z, l, r, n) => {
      const point = (i, depth) => [r * Math.sin((i * TAU) / 12), 2.24 + r * Math.cos((i * TAU) / 12), depth];
      for (let i = 0; i < 12; i++) quad(n, point(i, z), point(i + 1, z), point(i + 1, z + l), point(i, z + l));
    };
    if (sign === 1 && high) {
      barrel(-561, 4, 13.3, 1);
      barrel(-552, 2, 13.4, 2);
      barrel(-533, 3, 13.2, 1);
    }
    plate(35, [
      [-192, 1],
      [-158, 20],
      [-89, 22],
      [-60, 13],
      [-33, 0],
      [-65, -10],
      [-93, -28],
      [-157, -22],
    ]);
    plate(33, [
      [-228, 31],
      [-212, 46],
      [2, 46],
      [23, 26],
      [-50, 23],
      [-115, 30],
    ]);
    line(2, 35, 1.7, [
      [-212, 40],
      [-92, 40],
      [-82, 34],
      [-70, 39],
      [-26, 39],
      [-17, 32],
      [14, 32],
    ]);
    line(2, 37, 1.8, [
      [-181, 1],
      [-158, 6],
      [-151, 3],
      [-134, 6],
      [-122, -1],
      [-78, -1],
      [-66, 4],
      [-56, -1],
      [-44, -1],
    ]);
    line(1, 31, 3, [
      [-442, 17],
      [-308, 17],
      [-294, 12],
      [-264, 12],
    ]);
    line(1, 31, 2.5, [
      [-441, -29],
      [-338, -29],
      [-325, -23],
      [-307, -23],
    ]);
    line(2, 32, 1.65, [
      [-433, -10],
      [-359, -10],
      [-349, -7],
      [-329, -10],
      [-300, -10],
    ]);
    plate(34, [
      [-313, 4],
      [-295, 18],
      [-266, 17],
      [-254, 0],
      [-280, -24],
    ]);
    line(2, 36, 2, [
      [-301, 3],
      [-282, 12],
      [-266, 2],
      [-281, -10],
      [-288, -2],
      [-279, 3],
    ]);
    if (high) {
      for (let i = 0; i < 3; i++) {
        const z = -435 + i * 56;
        line(1, 32, 1.5, [
          [z, 10],
          [z - 3, 6],
          [z - 3, -3],
          [z, -5],
        ]);
        line(2, 26, 1.25, [
          [z + 2, 26],
          [z + 28, 26],
          [z + 34, 31],
        ]);
      }
      for (let i = 0; i < 3; i++) {
        const z = -18 + i * 12;
        line(1, 34, 2, [
          [z, 10],
          [z + 5, 5],
          [z - 1, -6],
          [z + 2, -11],
        ]);
      }
      for (const dir of [1, -1]) {
        const z = -104;
        for (let i = 0; i < 3; i++) {
          let q = z + dir * (26 + i * 7);
          line(1, 38, 2, [
            [q + dir * 4, 8 - i * 2],
            [q, -2],
            [q + dir * 4, -12 + i * 2],
          ]);
        }
        line(2, 37.2, 1, [
          [z + dir * 9, 0],
          [z + dir * 16, 11],
          [z + dir * 26, 13],
          [z + dir * 30, 21],
        ]);
        line(2, 37.2, 1, [
          [z + dir * 18, -1],
          [z + dir * 22, -12],
          [z + dir * 31, -13],
          [z + dir * 35, -20],
        ]);
      }
      line(1, 25, 2.3, [
        [1, -76],
        [14, -80],
        [44, -140],
        [39, -146],
      ]);
      line(2, 26, 1.8, [
        [11, -95],
        [24, -112],
        [24, -119],
        [34, -139],
      ]);
      line(1, 34, 3, [
        [-209, -12],
        [-225, -12],
        [-231, -18],
        [-240, -18],
      ]);
    }
    // Twelve engraved segments around an independently turning faceted crystal.
    const count = high ? 24 : 12;
    for (let i = 0; i < count; i++) {
      const a = (TAU * i) / count,
        b = (TAU * (i + 1)) / count;
      const point = (d, r, x, local = false) =>
        v(x, (local ? 0 : -104) + r * Math.cos(d), (local ? 0 : -2) + r * Math.sin(d));
      quad(1, point(a, 24, 37), point(b, 24, 37), point(b, 19, 40), point(a, 19, 40));
      quad(0, point(a, 19, 40), point(b, 19, 40), point(b, 10, 38), point(a, 10, 38));
      if (high && i % 3 !== 0)
        quad(3, point(a, 18, 41, true), point(b, 18, 41, true), point(b, 17, 41, true), point(a, 17, 41, true));
    }
    if (high)
      for (let i = 0; i < 8; i++) {
        const a = (TAU * i) / 8;
        const pos = (theta, r) => [Math.cos(theta) * r, Math.sin(theta) * r];
        line(3, 42, 1.3, [pos(a - 0.15, 12), pos(a, 16), pos(a + 0.15, 12), pos(a, 10.5), pos(a - 0.15, 12)]);
      }
    for (let i = 0; i < 8; i++) {
      const pt = (j) => v(j % 2 ? 43 : 41, 8.8 * Math.cos((j * Math.PI) / 4), 11 * Math.sin((j * Math.PI) / 4));
      triangle(3, pt(i), pt(i + 1), v(51, 0, 0));
    }
  }
  // Backplate is visible from the hip. Leave clearance below the iron sight.
  const back = (x, y, d) => [x, 39 + y + d, 34 - y + d];
  const strip = (n, a, b, w, d) => {
    const k = (w * 0.5) / Math.hypot(b[0] - a[0], b[1] - a[1]);
    const v = ([x, y], s) => back(x + s * (b[1] - a[1]) * k, y - s * (b[0] - a[0]) * k, d);
    quad(n, v(a, -1), v(a, 1), v(b, 1), v(b, -1));
  };
  for (const s of [-1, 1]) {
    strip(1, [23 * s, 17], [23 * s, -16], 3, 1);
    strip(1, [0, 13], [15 * s, 0], 2, 1);
    strip(1, [15 * s, 0], [0, -13], 2, 1);
    strip(2, [0, 8], [9 * s, 0], 1.8, 1.6);
    strip(2, [9 * s, 0], [0, -8], 1.8, 1.6);
  }
  quad(2, back(0, 4, 2), back(5, 0, 2), back(0, -4, 2), back(-5, 0, 2));
  const geometry = parts.map(({ p, i }) => {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
    g.setIndex(i);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  });
  cache.set(high, geometry);
  return geometry;
}
// One moving trim batch each for the stock and mag, shared by every skin.
const trims = new Map();
function accent(key) {
  if (trims.has(key)) return trims.get(key);
  const p = [];
  function rail(x, a, b, r) {
    const d = (r * 0.5) / Math.hypot(b[0] - a[0], b[1] - a[1]),
      u = (b[1] - a[1]) * d,
      w = (a[0] - b[0]) * d;
    for (const side of [-1, 1]) {
      const v = ([z, y], s) => [side * x * 0.001, (y + w * s) * 0.001, (z + u * s) * 0.001];
      const A = v(a, 1),
        B = v(a, -1),
        C = v(b, -1),
        D = v(b, 1);
      for (const point of [A, B, C, C, D, A, C, B, A, A, D, C]) p.push(...point);
    }
  }
  if (key.startsWith("stock")) {
    const open = key === "stock_light" || key === "stock_tac";
    rail(open ? 20 : 30, [125, 4], [215, 4], 2);
    if (!open) rail(30, [121, -23], [209, -23], 1.5);
    for (let j = 0; j < 3; j++) rail(26, [239, -43 - 7 * j], [252, -48 - 7 * j], 2);
  } else if (key === "mag_drum") {
    const pos = (i) => [-164.64 + 51 * Math.cos((TAU * i) / 24), -134.96 + 51 * Math.sin((TAU * i) / 24)];
    for (let i = 0; i < 24; i++) if (i % 6 !== 5) rail(59, pos(i), pos(i + 1), 3.4);
  } else {
    const n = key === "mag_fast" ? 4 : key === "mag_ext" ? 6 : 5;
    const pos = (t, u) => [
      0.56 * (1116 - 11 * t - 6.65 * t * t + u * (1 - t * 0.043) - 1400),
      -0.56 * (62 + t * 72 - 1.1 * t * t + u * (0.04 + t * 0.133)),
    ];
    for (let i = 0; i < n; i++) {
      rail(23, pos(i + 0.17, -46), pos(i + 0.38, -46), 2.6);
      rail(23, pos(i + 0.38, -46), pos(i + 0.38, -23), 2.6);
      rail(23, pos(i + 0.56, 47), pos(i + 0.75, 47), 2.6);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  trims.set(key, g);
  return g;
}
const palettes = new Map();
function palette(skin) {
  if (!palettes.has(skin)) {
    const base = new T.MeshStandardMaterial({ color: 0x243246, metalness: 0.52, roughness: 0.37 });
    const gold = new T.MeshStandardMaterial({ color: skin.edge, metalness: 0.63, roughness: 0.29 });
    const crystal = new T.MeshBasicMaterial({ color: skin.tint, toneMapped: false });
    crystal.userData.unlit575 = true;
    palettes.set(skin, [base, gold, crystal]);
  }
  return palettes.get(skin);
}
// Mutable uniforms belong to the reused actor slot. Shared GLB and optic materials stay intact.
export function dress(root, joints, skin, lod, studio, pov) {
  const detailed = lod === 2 && (studio || pov);
  const m = (root.userData.trim575 ??= {});
  if (detailed) {
    m.steel ??= joints.stock.material.clone();
    m.steel.color.copy(joints.stock.material.color);
    if (skin) m.steel.color.multiplyScalar(0.72);
    for (const key of ["stock", "mag", "trigger"]) joints[key].material = m.steel;
    m.heat ??= joints.mag.material.clone();
    if (!joints.muzzle.material.userData.pupil) {
      m.heat.color.copy(joints.muzzle.material.color);
      joints.muzzle.material = m.heat;
    }
  }
  joints.finish575 = { skin, detailed, m };
  if (!skin) return;
  const group = new T.Group();
  group.userData.part = { slot: "cosmetic", joint: "cosmetic", x: 0, y: 0, z: 0 };
  const [shell, edge, light] = palette(skin);
  m.light ??= light.clone();
  m.light.color.copy(light.color);
  const materials = [shell, edge, m.light, m.light];
  build(detailed).forEach((geo, i) => {
    const mesh = new T.Mesh(geo, materials[i]);
    if (i === 3) {
      mesh.position.set(0, -0.002, -0.104);
      joints.finish575.dial = mesh;
    }
    group.add(mesh);
  });
  root.add(group);
  if (detailed) {
    joints.mag.add(new T.Mesh(accent(joints.mag.name), m.light));
    joints.stock.add(new T.Mesh(accent(joints.stock.name), edge));
  }
}
export function pulse(joints, anim) {
  const { m, skin, detailed, dial } = joints.finish575;
  const { time = 0, level = 0, inspect = -1, heat = 0, fire = 0, progress = 0 } = anim;
  const show = inspect >= 0 ? Math.sin(Math.PI * Math.min(1, inspect / 3.25)) ** 2 : 0;
  const reload = Math.sin(Math.PI * progress) ** 2;
  if (detailed) {
    m.steel.envMapIntensity = 0.64 + 0.38 * show + (anim.animated ? 0.07 * Math.sin(time * 1.6) : 0);
    m.steel.roughness = 0.85 - 0.28 * show - 0.07 * heat;
    m.heat.emissive.setRGB(0.31 * heat * heat, 0.051 * heat * heat, 0.01 * heat);
    m.heat.color.copy(joints.body.material.color);
    m.heat.color.g *= 1 - 0.23 * heat;
    m.heat.color.b *= 1 - 0.32 * heat;
  }
  if (!skin) return;
  const power = anim.animated
    ? 0.71 + 0.16 * level + 0.11 * Math.sin(time * (2.7 + level)) + 0.54 * fire + 0.34 * reload + 0.44 * show
    : 0.92;
  m.light.color.copy(palette(skin)[2].color).multiplyScalar(power);
  dial.rotation.x = anim.animated
    ? time * 0.57 + level * Math.PI * 0.25 + Math.PI * 2 * progress + show * 2
    : 0;
  const size = anim.animated ? 1 + 0.038 * level + 0.15 * reload + 0.13 * show + 0.048 * fire : 1;
  dial.scale.set(1 + 0.085 * reload + 0.048 * show, size, size);
}
