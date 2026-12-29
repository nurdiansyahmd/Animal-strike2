// Source art for the FPS glove. Offline only: npm i --no-save @napi-rs/canvas
// Run node scripts/build-hands578.cjs. The game needs only the resulting GLB.
const { createCanvas } = require("@napi-rs/canvas"),
  fs = require("node:fs"),
  path = require("node:path");
const pi = Math.PI,
  { cos, sin, abs, pow } = Math,
  rad = pi / 180;
let seed = 109;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
const canvas = createCanvas(2048, 2048),
  ctx = canvas.getContext("2d");
const ash = "#434653",
  shadow = "#191b25",
  orange = "#ed7628",
  steel = "#737580";
function line(points, color, width, dash = [], fill = false) {
  ctx.beginPath();
  for (const a of points) a.length === 2 ? ctx.lineTo(...a) : ctx.bezierCurveTo(...a);
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.setLineDash(dash);
  if (fill) ctx.fill();
  else ctx.stroke();
  ctx.setLineDash([]);
}
function seam(p, w = 5) {
  line(p, "#11141f", w + 7);
  line(p, "#595966", w);
  line(p, "#aaa097", 1.7, [6, 5]);
}
function cell(i, color, style, paint = () => {}) {
  ctx.save();
  ctx.translate((i % 4) * 512, Math.floor(i / 4) * 512);
  ctx.beginPath();
  ctx.rect(0, 0, 512, 512);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 512, 512);
  if (style === "mesh" || style === "web") {
    for (let j = -512; j < 1024; j += style === "mesh" ? 6 : 10) {
      line(
        [
          [0, j],
          [512, j + 512],
        ],
        "#fff2",
        2,
      );
      line(
        [
          [0, j],
          [512, j - 512],
        ],
        "#05061752",
        3,
      );
    }
  }
  if (style === "leather" || style === "palm") {
    for (let j = 0; j < 512; j += 15)
      for (let k = 0; k < 520; k += 13) {
        const x = k + (j % 2) * 6.5;
        ctx.beginPath();
        ctx.arc(x, j + 1, 2.7, 0, 2 * pi);
        ctx.fillStyle = "#ffffff24";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, j, 2.4, 0, 2 * pi);
        ctx.fillStyle = "#0c101cbd";
        ctx.fill();
      }
  }
  if (style === "fur") {
    for (let j = 0; j < 32000; j++) {
      const x = rand() * 512,
        y = rand() * 580 - 68,
        l = 12 + rand() * 50;
      const d = sin(x * 0.04 + sin(y * 0.013)) * 4 + rand() * 6 - 3;
      line(
        [
          [x, y],
          [x + d * 0.4, y + l * 0.6],
          [x + d, y + l],
        ],
        rand() < 0.53 ? "#fffbef45" : "#352f423a",
        rand() * 1.7 + 0.4,
      );
    }
  }
  paint();
  const fade = ctx.createLinearGradient(0, 0, 0, 512);
  for (const [t, col] of [
    [0, "#09091573"],
    [0.14, "#0909150c"],
    [0.48, "#ffffff05"],
    [0.86, "#15132605"],
    [1, "#0c0a1555"],
  ])
    fade.addColorStop(t, col);
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 512, 512);
  ctx.restore();
}
// 0 dorsal and palm wrap. Centre u=.5 lies on the back, seam at the palm.
cell(0, "#30313e", "mesh", () => {
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(256, 0);
    ctx.scale(s, 1);
    let p = [
      [47, 540],
      [25, 387, 106, 328, 114, 164],
      [127, 2],
    ];
    line(p, shadow, 38);
    line(p, ash, 28);
    line(p, orange, 6);
    seam(
      [
        [67, 531],
        [57, 380, 123, 307, 130, 150],
        [142, 0],
      ],
      3,
    );
    seam(
      [
        [0, 190],
        [42, 205, 63, 191, 99, 156],
      ],
      4,
    );
    ctx.restore();
  }
  for (let j = -1; j <= 1; j++) {
    ctx.save();
    ctx.translate(253 + j * 18, 319 + j * 7);
    ctx.transform(1, 0, -0.24, 1, 0, 0);
    line(
      [
        [-7, 53],
        [-6, 18],
        [-8, 22],
        [-6, -6],
        [5, -66],
        [4, -4],
        [1, 4],
        [4, 3],
      ],
      orange,
      0,
      [],
      true,
    );
    line(
      [
        [-6, 42],
        [-5, -5],
        [4, -53],
      ],
      "#ffa259",
      1.4,
    );
    ctx.restore();
  }
});
cell(1, "#393945", "leather", () => {
  seam([
    [0, 300],
    [140, 380, 290, 222, 515, 374],
  ]);
  seam([
    [0, 76],
    [150, 123, 370, 61, 512, 70],
  ]);
});
cell(2, "#b8b0b0", "fur", () => {
  for (const j of [141, 318])
    line(
      [
        [0, j],
        [120, j - 26, 375, j + 25, 512, j],
      ],
      "#513e493b",
      7,
    );
});
cell(3, "#534550", "", () => {
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, "#181523");
  grad.addColorStop(0.44, "#89737b");
  grad.addColorStop(1, "#28222c");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
});
cell(4, "#242733", "web", () => {
  for (const y of [37, 474])
    seam(
      [
        [0, y],
        [512, y],
      ],
      7,
    );
  for (const y of [8, 504])
    line(
      [
        [0, y],
        [512, y],
      ],
      orange,
      13,
    );
  for (let i = 0; i < 512; i += 25)
    line(
      [
        [i, 64],
        [i, 453],
      ],
      "#fff2",
      2,
    );
});
cell(5, "#b5aeb1", "fur");
cell(6, "#282d3c", "mesh", () => {
  for (const x of [56, 172, 365, 462]) {
    seam(
      [
        [x, -2],
        [x - 7, 209, x + 14, 300, x + 6, 515],
      ],
      6,
    );
    line(
      [
        [x + 8, 45],
        [x + 10, 501],
      ],
      orange,
      5,
    );
  }
});
cell(7, orange, "web");
cell(8, "#4e5260", "");
cell(9, "#171924", "");
cell(10, "#373a48", "mesh", () => {
  for (const x of [112, 400])
    seam([
      [x, 0],
      [x, 512],
    ]);
  seam([
    [0, 440],
    [512, 440],
  ]);
});
cell(11, "#ff862f", "");
cell(12, "#474856", "palm");
cell(13, "#8b8891", "web");
cell(14, "#2b2b38", "leather");
cell(15, "#976857", "");
const pixels = ctx.getImageData(0, 0, 2048, 2048);
for (let j = 0; j < pixels.data.length; j += 4) {
  const n = (rand() - 0.5) * 13;
  for (let k = 0; k < 3; k++) pixels.data[j + k] += n;
}
ctx.putImageData(pixels, 0, 0);
const atlas = canvas.toBuffer("image/jpeg", 94);
// Alternate hue for the Fox forearms, fingertips and cuff. Leave the
// original JPEG in Emberclaw578.glb unchanged.
ctx.globalCompositeOperation = "multiply";
ctx.fillStyle = "#ff8b49";
ctx.fillRect(1024, 0, 512, 512);
ctx.fillRect(512, 512, 512, 512);
ctx.globalCompositeOperation = "source-atop";
ctx.fillStyle = "rgba(35,169,166,.9)";
ctx.fillRect(1536, 512, 512, 512);
ctx.fillRect(1536, 1024, 512, 512);
for (const x of [64, 180, 373, 470]) ctx.fillRect(1024 + x - 4, 512 + 43, 8, 459);
for (const y of [142, 166]) {
  ctx.fillStyle = y === 142 ? "#16716e" : "#54c9b8";
  ctx.fillRect(1024, 512 + y, 512, y === 142 ? 16 : 6);
}
fs.writeFileSync(path.join(__dirname, "../Assets/models/arms/Fox579.jpg"), canvas.toBuffer("image/jpeg", 91));
const add = (a, b) => a.map((v, j) => v + b[j]),
  mul = (a, s) => a.map((v) => v * s),
  sub = (a, b) => add(a, mul(b, -1));
const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
const unit = (v) => mul(v, 1 / (Math.hypot(...v) || 1));
const sp = (x, e) => Math.sign(x) * pow(abs(x), e);
const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1];
function surface() {
  const verts = [],
    uv = [],
    indices = [],
    seams = [];
  // Elliptical contours along a curved skeleton. The two frame axes are the
  // transverse direction and the dorsal normal. Ring direction is increasing Y.
  function loft(tile, rings, n = 24, e = 1) {
    let start = verts.length;
    for (const [j, [p, w, d, x = X, z = Z, t = j / (rings.length - 1)]] of rings.entries()) {
      const row = verts.length;
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          theta = 2 * pi * (u - 0.5);
        verts.push(add(p, add(mul(x, w * sp(sin(theta), e)), mul(z, d * sp(cos(theta), e)))));
        uv.push(((tile % 4) + 0.01 + 0.98 * u) / 4, (Math.floor(tile / 4) + 0.01 + 0.98 * (1 - t)) / 4);
        const a = row + i;
        if (i && j) indices.push(a - n - 2, a - n - 1, a, a - n - 2, a, a - 1);
      }
      seams.push([row, row + n]);
    }
    // Independent cap normals keep the silhouette of each lip intact.
    for (const [j, dir] of [
      [0, -1],
      [rings.length - 1, 1],
    ]) {
      const a = start + j * (n + 1),
        m = verts.length;
      for (let i = 0; i < n; i++) {
        verts.push(verts[a + i]);
        uv.push(uv[2 * a + i * 2], uv[2 * a + i * 2 + 1]);
      }
      for (let i = 2; i < n; i++) indices.push(m, m + i - (dir > 0 ? 1 : 0), m + i - (dir < 0 ? 1 : 0));
    }
  }
  function pad(tile, p, x, y, z, w, h, d, n = 16, e = 0.7) {
    const start = verts.length;
    loft(
      tile,
      [
        [-0.8, 0.66],
        [-0.42, 0.97],
        [0, 1],
        [0.54, 0.95],
        [0.89, 0.69],
        [1, 0.1],
      ].map(([a, r]) => [add(p, mul(z, d * a)), w * r, h * r, x, mul(y, -1)]),
      n,
      e,
    );
    // Planar mapping keeps leather grain and highlight edges continuous over caps.
    for (let j = start; j < verts.length; j++) {
      const v = sub(verts[j], p),
        project = (a) => a.reduce((s, c, i) => s + c * v[i], 0);
      uv[j * 2] = ((tile % 4) + 0.5 + (0.47 * project(x)) / w) / 4;
      uv[j * 2 + 1] = (Math.floor(tile / 4) + 0.5 - (0.47 * project(y)) / h) / 4;
    }
  }
  function finish() {
    const normals = verts.map(() => [0, 0, 0]);
    for (let j = 0; j < indices.length; j += 3) {
      const a = indices[j],
        b = indices[j + 1],
        c = indices[j + 2];
      const v = cross(sub(verts[b], verts[a]), sub(verts[c], verts[a]));
      for (const k of [a, b, c]) normals[k] = add(normals[k], v);
    }
    for (const [a, b] of seams) normals[a] = normals[b] = add(normals[a], normals[b]);
    return { p: verts.flat().map((x) => x / 1000), n: normals.map(unit).flat(), uv, indices };
  }
  return { loft, pad, finish };
}
function arm() {
  const { loft, finish } = surface();
  function band(k, rows) {
    loft(
      k,
      rows.map(([y, w, d = w]) => [[0, y, 0], w, d]),
      32,
      0.91,
    );
  }
  band(5, [
    [-129, 40],
    [-98, 39],
    [-78, 37],
    [-60, 35],
    [-46, 32],
    [-34, 30],
    [-19, 26],
    [0, 22],
    [12, 17],
  ]);
  band(6, [
    [-585, 49],
    [-323, 50],
    [-250, 55],
    [-187, 58],
    [-165, 55],
    [-141, 56],
    [-112, 51],
    [-96, 50],
    [-86, 47],
    [-77, 42],
  ]);
  band(9, [
    [-100, 47],
    [-96, 51],
    [-81, 47],
    [-76, 43],
    [-74, 38],
  ]);
  band(4, [
    [-98, 49],
    [-94, 52],
    [-80, 47],
    [-78, 45],
  ]);
  band(11, [
    [-84, 46],
    [-83, 49],
    [-80, 48],
    [-79, 44],
  ]);
  return finish();
}
function palm() {
  const { loft, pad, finish } = surface();
  const band = (k, r, n = 36, e = 0.83) =>
    loft(
      k,
      r.map(([y, w, d, c = 0, a = 0]) => [[a, y, c], w, d]),
      n,
      e,
    );
  band(
    0,
    [
      [-61, 26, 20],
      [-52, 29, 21],
      [-42, 31, 21],
      [-32, 34, 20],
      [-21, 37, 19],
      [-11, 39, 18],
      [0, 41, 17.8],
      [11, 42, 17],
      [20, 42, 16],
      [26, 41, 15],
      [31, 40, 13],
      [35, 36, 10],
      [38, 30, 6],
    ],
    48,
  );
  // Palmar impact zones, flex crease, thenar and pinky-side heel.
  pad(9, [1, 17, -14], X, [0, -1, 0], [0, 0, -1], 37, 12, 4, 32);
  pad(1, [1, 17, -15], X, [0, -1, 0], [0, 0, -1], 36, 11, 4, 32);
  for (const s of [-1, 1]) {
    const a = s * 0.34,
      x = [cos(a), sin(a), 0],
      y = [sin(a), -cos(a), 0];
    pad(9, [s * 19, -13, -13], x, y, [0, 0, -1], 16, 27, 7, 24);
    pad(12, [s * 19, -13, -14], x, y, [0, 0, -1], 15, 26, 7, 24);
  }
  // Woven strap, rolled leather edges, recessed buckle and orange pull loop.
  band(9, [
    [-75, 32, 25],
    [-73, 35, 28],
    [-69, 36, 29],
    [-45, 35, 26],
    [-42, 34, 24],
    [-40, 31, 22],
  ]);
  band(4, [
    [-72, 35, 28],
    [-71, 36, 29],
    [-68, 37, 30],
    [-48, 36, 28],
    [-45, 35.6, 27],
    [-44, 34, 26],
  ]);
  for (const y of [-70, -47])
    band(11, [
      [y - 1, 36.5, y < -60 ? 29.6 : 28.2],
      [y, 37.3, y < -60 ? 30.2 : 28.8],
      [y + 1, 36.5, y < -60 ? 29.6 : 28.2],
    ]);
  pad(9, [0, -59, 28], X, Y, Z, 17, 12, 3, 24, 0.38);
  pad(8, [0, -59, 29], X, Y, Z, 16, 11, 3, 24, 0.38);
  pad(9, [0, -59, 31], X, Y, Z, 13, 7, 1.8, 20, 0.38);
  loft(
    7,
    [
      [[0, -84, 35], 6, 1],
      [[0, -82, 35], 7, 2],
      [[0, -73, 36], 7, 2],
      [[0, -64, 34], 7, 2],
      [[0, -57, 31], 7, 2],
      [[0, -54, 29], 7, 1],
    ],
    16,
    0.42,
  );
  // Four independent beveled knuckle shields with a raised centre ridge.
  for (let i = 0; i < 4; i++) {
    const x = [-29, -9.3, 10.4, 29][i],
      y = [23, 25, 23, 18][i],
      z = [12.4, 15, 14.8, 13][i];
    const a = x * 0.011,
      b = (i - 1.4) * -0.075,
      u = [cos(a), 0, -sin(a)],
      v = [0, 1, 0],
      d = [sin(a), 0, cos(a)];
    const U = add(mul(u, cos(b)), mul(v, sin(b))),
      V = add(mul(u, -sin(b)), mul(v, cos(b)));
    pad(9, [x, y, z], U, V, d, 9.6, 14, 4.5, 16, 0.73);
    pad(8, [x, y, z + 2], U, V, d, 8.6, 12.6, 4.8, 8, 0.68);
  }
  return finish();
}
function digits(pose) {
  const { loft, pad, finish } = surface();
  const gun = pose === "Rifle" || pose === "Fire",
    wide = pose === "Support",
    open = pose === "Spread",
    relax = pose === "Relax",
    pinch = pose === "Pinch";
  function finger(points, r, thumb = false) {
    // Interpolate the phalanges. The visible tube stays continuous through
    // the joints and the nail follows the tip instead of sliding across it.
    const at = (t) => {
      const i = Math.max(0, Math.min(points.length - 2, Math.floor(t))),
        f = t - i;
      const a = points[Math.max(i - 1, 0)],
        b = points[i],
        c = points[i + 1],
        d = points[Math.min(i + 2, points.length - 1)];
      return b.map(
        (v, k) =>
          v +
          0.5 *
            f *
            (c[k] - a[k] + f * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + f * (3 * (v - c[k]) + d[k] - a[k]))),
      );
    };
    const frame = (t) => {
      const p = at(t),
        y = unit(sub(at(t + 0.006), at(t - 0.006)));
      const x = unit(cross(y, thumb ? [-0.96, 0, -0.28] : Z));
      // Around a closed fist the tangent can become parallel to Z.
      const z = thumb ? unit(cross(x, y)) : unit(cross(X, y));
      return { p, y, x: unit(cross(y, z)), z };
    };
    const rows = (data, mat) => {
      loft(
        mat,
        data.map(([t, k]) => {
          const { p, x, z } = frame(t);
          return [p, k * r, k * r * 0.97, x, z];
        }),
        16,
        0.9,
      );
    };
    rows(
      [
        [0, 0.86],
        [0.25, 1],
        [0.55, 1.03],
        [0.83, 1.05],
        [1, 1.01],
        [1.22, 0.99],
        [1.42, 0.96],
        [1.58, 0.95],
        [1.68, 0.94],
        [1.72, 0.86],
      ],
      10,
    );
    rows(
      [
        [1.56, 0.94],
        [1.58, 1],
        [1.68, 1],
        [1.75, 0.95],
        [1.78, 0.87],
      ],
      9,
    );
    rows(
      [
        [1.66, 0.99],
        [1.69, 1.014],
        [1.735, 0.99],
        [1.75, 0.95],
      ],
      11,
    );
    rows(
      [
        [1.63, 0.81],
        [1.8, 0.86],
        [1.93, 0.89],
        [2, 0.89],
        [2.14, 0.82],
        [2.38, 0.76],
        [2.69, 0.74],
        [2.9, 0.76],
        [3, 0.78],
        [3.1, 0.754],
        [3.16, 0.719],
        [3.39, 0.72],
        [3.63, 0.701],
        [3.78, 0.66],
        [3.9, 0.52],
        [3.98, 0.32],
        [4, 0.13],
      ],
      2,
    );
    const { p, x, y, z } = frame(3.58);
    pad(3, add(p, mul(z, r * 0.608)), x, y, z, 0.48 * r, 0.68 * r, 0.157 * r, 16, 0.79);
  }
  for (let i = 0; i < 4; i++) {
    const r = [10.3, 10.6, 10, 8.9][i],
      x = [-29, -9, 11, 29.5][i],
      s = i - 1.55;
    const y = [28, 30, 28, 22][i],
      h = [1, 1.06, 0.98, 0.85][i];
    let p = [
      [x * 0.96, y - 11, 1],
      [x, y + 3, 0],
    ];
    if (open || relax) {
      const a = relax ? [6, 22, 28, 33] : [4, 9, 14, 21],
        k = relax ? [22, 47, 55, 63] : [8, 12, 15, 23];
      for (let j = 0; j < 3; j++) {
        const b = rad * (a[i] + [0, 1, 1.47][j] * k[i]),
          l = h * [32, 23, 21][j];
        const spread = s * (open ? 0.228 : 0.159) + 0.018;
        p.push(add(p.at(-1), [l * spread, l * cos(b) * cos(spread), -l * sin(b) * cos(spread)]));
      }
    } else if (gun && i === 0) {
      const fire = pose === "Fire";
      p.push([x - 3, 61, -6], [x - 1, fire ? 68 : 75, -23], [x + 2, fire ? 56 : 69, -43]);
    } else if (wide) {
      p.push([x + s * 1.9, 53 * h, -14], [x + s * 2, 61 * h, -40], [x + s * 2.6, 54 * h, -62 * h]);
    } else if (pinch) {
      p.push([x + s * 2.6, 54 * h, -11], [x + s * 3, 53 * h, -32], [x + s * 4, 47 * h, -44]);
    } else if (gun) {
      p.push([x, 49 * h, -18], [x, 48 * h, -42], [x, 31 * h, -56 * h]);
    } else {
      p.push([x, 41 * h, -23], [x, 31 * h, -46], [x, 8 + 2 * i, -49 * h]);
    }
    finger(p, r);
  }
  const thumb = [
    [-21, -25, -7],
    [-34, -14, -11],
  ];
  if (open) thumb.push([-54, 0, -17], [-67, 16, -27], [-78, 35, -37]);
  else if (relax) thumb.push([-49, 2, -23], [-58, 17, -36], [-60, 35, -47]);
  else if (wide) thumb.push([-43, -6, -32], [-49, -2, -56], [-52, 9, -74]);
  else if (pinch) thumb.push([-44, 3, -23], [-47, 23, -36], [-44, 41, -49]);
  else if (gun) thumb.push([-40, -9, -32], [-42, 4, -62], [-45, 32, -73]);
  else thumb.push([-42, -5, -35], [-38, 3, -53], [-26, 17, -65]);
  finger(thumb, 12.4, true);
  return finish();
}
const g = {
  asset: { version: "2.0", generator: "AnimalStrike • Emberclaw 5.78" },
  scene: 0,
  scenes: [{ nodes: [] }],
  nodes: [],
  meshes: [],
  accessors: [],
  bufferViews: [],
  materials: [
    {
      name: "Emberclaw",
      pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 0.68 },
    },
  ],
  textures: [{ source: 0 }],
  images: [],
  buffers: [{}],
};
const chunks = [];
let length = 0;
function push(data) {
  const buf = Buffer.from(data.buffer, data.byteOffset, data.byteLength),
    pad = Buffer.alloc(-buf.length & 3);
  const i = g.bufferViews.push({ buffer: 0, byteOffset: length, byteLength: buf.length }) - 1;
  chunks.push(buf, pad);
  length += buf.length + pad.length;
  return i;
}
function access(a, s, index = false) {
  const data = index ? Uint16Array.from(a) : Float32Array.from(a);
  const attr = {
    bufferView: push(data),
    componentType: index ? 5123 : 5126,
    count: data.length / s,
    type: ["", "SCALAR", "VEC2", "VEC3"][s],
  };
  if (s === 3) {
    attr.max = [-Infinity, -Infinity, -Infinity];
    attr.min = [Infinity, Infinity, Infinity];
    data.forEach((x, i) => {
      const k = i % 3;
      attr.max[k] = Math.max(attr.max[k], x);
      attr.min[k] = Math.min(attr.min[k], x);
    });
  }
  return g.accessors.push(attr) - 1;
}
function write(name, o, targets = []) {
  const attrs = { POSITION: access(o.p, 3), NORMAL: access(o.n, 3), TEXCOORD_0: access(o.uv, 2) };
  const pr = { attributes: attrs, indices: access(o.indices, 1, true), material: 0 };
  const mesh = { name, primitives: [pr] };
  if (targets.length) {
    mesh.extras = { targetNames: targets };
    mesh.weights = targets.map(() => 0);
    pr.targets = targets.map((t) => {
      const u = digits(t);
      return { POSITION: access(sub(u.p, o.p), 3), NORMAL: access(sub(u.n, o.n), 3) };
    });
  }
  g.scenes[0].nodes.push(g.nodes.push({ name, mesh: g.meshes.push(mesh) - 1 }) - 1);
  console.log(name, o.p.length / 3, "verts", o.indices.length / 3, "triangles");
}
write("Gauntlet", palm());
write("Pelt", arm());
write("Fingers", digits("Closed"), ["Pinch", "Relax", "Spread", "Rifle", "Fire", "Support"]);
g.nodes.find((node) => node.name === "Pelt").translation = [0, -0.059, 0];
g.images.push({ mimeType: "image/jpeg", bufferView: push(atlas) });
g.buffers[0].byteLength = length;
let json = Buffer.from(JSON.stringify(g));
json = Buffer.concat([json, Buffer.alloc(-json.length & 3, 32)]);
const u32 = (x) => {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(x);
  return b;
};
fs.writeFileSync(
  path.join(__dirname, "../Assets/models/arms/Emberclaw578.glb"),
  Buffer.concat([
    Buffer.from("glTF"),
    u32(2),
    u32(28 + json.length + length),
    u32(json.length),
    Buffer.from("JSON"),
    json,
    u32(length),
    Buffer.from("BIN\0"),
    ...chunks,
  ]),
);
