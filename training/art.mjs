import * as T from "three";
const shapes = {
  ...characterMeshes523(T),
  b: new T.BoxGeometry(),
  cyl: new T.CylinderGeometry(0.5, 0.5, 1, 12),
};
export const v = (...x) => new T.Vector3(...x),
  group = () => new T.Group(),
  rad = Math.PI / 180;
const matrix = new T.Matrix4(),
  pt = v(),
  nw = v(),
  normal = new T.Matrix3(),
  quat = new T.Quaternion(),
  angle = new T.Euler(),
  c = new T.Color();
export function batch() {
  const vertices = [],
    normals = [],
    colors = [],
    indices = [];
  function part(key, m, col) {
    const geo = shapes[key] || shapes.b,
      attr = geo.attributes;
    normal.getNormalMatrix(m);
    let k = vertices.length / 3;
    if (Array.isArray(col)) c.setRGB(...col.slice(0, 3), T.SRGBColorSpace);
    else c.set(col);
    for (let i = 0; i < attr.position.count; i++) {
      pt.fromBufferAttribute(attr.position, i).applyMatrix4(m);
      nw.fromBufferAttribute(attr.normal, i).applyNormalMatrix(normal);
      vertices.push(pt.x, pt.y, pt.z);
      normals.push(nw.x, nw.y, nw.z);
      colors.push(c.r, c.g, c.b);
    }
    if (geo.index) for (let i of geo.index.array) indices.push(i + k);
    else for (let i = 0; i < attr.position.count; i++) indices.push(k + i);
  }
  function block(x, y, z, w, h, d, color, k = "b", rx = 0, ry = 0, rz = 0) {
    matrix.compose(pt.set(x, y, z), quat.setFromEuler(angle.set(rx, ry, rz, "YXZ")), nw.set(w, h, d));
    part(k, matrix, color);
  }
  function mesh() {
    const geo = new T.BufferGeometry();
    for (const [name, data] of [
      ["position", vertices],
      ["normal", normals],
      ["color", colors],
    ])
      geo.setAttribute(name, new T.Float32BufferAttribute(data, 3));
    geo.setIndex(indices);
    return new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }));
  }
  return { block, part, mesh };
}
export function parts(rows) {
  const b = batch();
  for (let r of rows) b.part(r[0], matrix.fromArray(r, 1), r.slice(17, 20));
  return b.mesh();
}
export function gun(id, pv, db) {
  const g = group();
  if (!db[id]) g.add(parts(pv.weapons[id].parts));
  else {
    const main = batch(),
      mag = batch();
    for (const [key, x, y, z, w, h, d, rx, ry, rz, r, b, c, j] of db[id][1])
      (j === "mag" ? mag : main).block(x, y, z, w, h, d, [r, b, c], key, rx, ry, rz);
    const clip = mag.mesh();
    clip.name = "Magazine";
    g.add(main.mesh(), clip);
  }
  return g;
}
export function label(text, x, y, z, width, size = 44, fg = "#f8f3db", bg = "#17323f", flip = false) {
  let can = document.createElement("canvas");
  can.width = 512;
  can.height = 96;
  let a = can.getContext("2d");
  a.fillStyle = bg;
  a.fillRect(0, 0, 512, 96);
  a.fillStyle = fg;
  a.font = "bold " + size + "px Arial";
  a.textAlign = "center";
  a.fillText(text, 256, 48 + size * 0.35, 482);
  let t = new T.CanvasTexture(can);
  t.colorSpace = T.SRGBColorSpace;
  const o = new T.Mesh(
    new T.PlaneGeometry(width, (width * 96) / 512),
    new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }),
  );
  o.position.set(x, y, z);
  if (flip) o.rotation.y = Math.PI;
  return o;
}
export function shadow(w = 1.3) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  let a = c.getContext("2d"),
    gr = a.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "#0d162499");
  gr.addColorStop(1, "#0d162400");
  a.fillStyle = gr;
  a.fillRect(0, 0, 128, 128);
  let o = new T.Mesh(
    new T.PlaneGeometry(w, w * 0.63),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }),
  );
  o.rotation.x = -Math.PI / 2;
  o.position.y = 0.014;
  return o;
}
export function mannequin() {
  const b = batch(),
    p = b.block,
    a = "#dadcd9",
    d = "#495663";
  p(0, 1.65, 0, 0.235, 0.3, 0.25, a, "orb");
  p(0, 1.48, 0, 0.13, 0.14, 0.13, d, "cyl");
  p(0, 1.25, 0, 0.43, 0.49, 0.24, a, "pad");
  p(0, 0.935, 0, 0.35, 0.23, 0.24, d, "pad");
  for (let s of [-1, 1]) {
    p(s * 0.12, 0.465, 0, 0.14, 0.81, 0.16, a, "limb");
    p(s * 0.12, 0.06, 0.035, 0.16, 0.12, 0.27, d, "snug");
    p(s * 0.284, 1.13, 0, 0.119, 0.675, 0.14, a, "limb", 0, 0, s * 0.13);
    p(s * 0.12, 0.456, 0, 0.141, 0.12, 0.168, d, "orb");
  }
  return b.mesh();
}
export function arena(scene) {
  const light = new T.HemisphereLight(0xfff9ee, 0xd2d8ed, 1.7),
    sun = new T.DirectionalLight(0xffedd3, 2.35);
  sun.position.set(-9, 14, -8);
  scene.add(sun, light);
  scene.fog = new T.FogExp2(0xb5cbd8, 0.009);
  const sky = new T.Mesh(
    new T.SphereGeometry(165, 36, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      vertexShader:
        "varying float h; void main(){h=position.y/165.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying float h;void main(){gl_FragColor=vec4(mix(vec3(.88,.92,.95),vec3(.23,.56,.85),smoothstep(0.,.64,h)),1.);}",
    }),
  );
  scene.add(sky);
  const b = batch(),
    p = b.block,
    navy = "#293e4b",
    trim = "#516775",
    warm = "#dd712e",
    cream = "#e2d5bc",
    white = "#fcf1dc",
    mint = "#38bfa7";
  p(6, -0.12, -47, 45, 0.24, 125, "#9da7a8");
  for (let i = -16; i <= 28; i += 2) p(i, 0.001, -47, 0.014, 0.002, 124, "#79868b");
  for (let i = -108; i <= 14; i += 2) p(6, 0.001, i, 44, 0.002, 0.015, "#778691");
  for (let x of [-14, 27]) {
    p(x, 1, -47, 0.45, 2, 120, cream);
    p(x, 2, -47, 0.5, 0.11, 120, trim);
    for (let i = -108; i < 15; i += 6) {
      p(x, 1.6, i, 0.56, 3.2, 0.32, navy);
      p(x, 3.1, i, 0.1, 0.12, 6, navy);
    }
  }
  for (let z of [-106, 12]) {
    for (let i = -12; i < 27; i += 6) {
      let height = i === 0 ? 4.7 : 3.1 + (i % 3) * 0.45;
      p(i, height / 2, z, 5.95, height, 0.45, cream);
      p(i, 0.55, z, 6, 1.1, 0.5, trim);
      p(i, height, z, 6, 0.16, 0.6, navy);
      p(i, 1.1, z, 6, 0.12, 0.52, warm);
      p(i - 3, 1.65, z, 0.18, 3.4, 0.66, navy);
    }
    scene.add(
      label("A S    /    TRAINING     01", 0, 3.5, z + (z > 0 ? -0.26 : 0.26), 5, 41, white, navy, z > 0),
    );
  }
  for (let i = 0; i < 45; i++) {
    const a = i * 2.4,
      h = 9 + 8 * Math.sin(i * 72) ** 2;
    p(
      Math.sin(a) * 60,
      h * 0.14,
      Math.cos(a) * 61 - 24,
      24,
      h,
      24,
      i % 2 ? "#708690" : "#7b96a3",
      "blade",
      0.06,
      a,
      0.22,
    );
  }
  const tower = batch();
  {
    const p = tower.block;
    for (let x of [-9, 9]) {
      p(x, 1.5, 1, 3.6, 3, 5, cream);
      p(x, 3.1, 1, 4.3, 0.26, 5.7, navy);
      p(x, 1.25, 1, 3.65, 0.23, 5.1, warm);
      for (let s of [-1, 1]) {
        p(x + 1.52 * s, 4.2, 1, 0.15, 2.2, 4.8, trim);
        p(x, 4.1, 1 + s * 2.36, 3, 0.78, 0.12, navy);
        p(x, 3.42, 1 + s * 2.36, 3, 0.55, 0.12, warm);
      }
      p(x, 5.2, 1, 3.9, 0.19, 5.5, navy);
      p(x, 6, 1, 0.08, 2.4, 0.08, navy);
      p(x + 0.63, 6.8, 1, 1.2, 0.65, 0.06, warm);
      for (let i = 0; i < 5; i++) {
        const z = -6 - i * 18;
        p(x, 1.75, z, 3.3, 3.5, 5, cream);
        p(x, 3.44, z, 3.6, 0.32, 5.3, navy);
        p(x, 1.3, z, 3.4, 1.1, 5.1, trim);
      }
    }
  }
  const structures = group();
  scene.add(structures);
  for (let s of [-1, 1]) {
    p(s * 5.4, 0.004, -49, 0.085, 0.006, 107, warm);
    for (let i = 0; i < 108; i += 2) p(s * 1.8, 0.004, 2 - i, 0.075, 0.006, 1.3, white);
    for (let i = 0; i < 3; i++) p(s * (4.1 + i * 0.26), 0.005, 3, 0.16, 0.008, 2.05, warm, "b", 0, 0.34);
  }
  p(0, 0.005, 1.5, 10.8, 0.005, 0.09, white);
  for (let n of [5, 10, 20, 30, 50, 75, 100]) {
    p(0, 0.004, 2 - n, 10.8, 0.004, 0.038, white);
    for (let s of [-1, 1]) {
      tower.block(s * 5.9, 1, 2 - n, 0.15, 2, 0.15, navy);
      structures.add(label(n + " M", s * 5.9, 1.94, 2.1 - n, 2, 65, white, "#1d3945"));
    }
  }
  structures.add(tower.mesh());
  // Roster measurement wall. 10 cm ticks and a 1.8 m datum.
  p(15.25, 1.6, -5.9, 22.5, 3.2, 0.32, navy);
  p(15.25, 3.21, -5.9, 22.9, 0.15, 0.59, trim);
  for (let i = 1; i <= 25; i++)
    p(
      15.25,
      i * 0.1,
      -5.726,
      22.4,
      i === 18 ? 0.023 : 0.01,
      0.01,
      i === 18 ? warm : i % 5 ? "#405966" : "#74939e",
    );
  for (let i = -1; i < 11; i++) {
    const x = 7 + i * 1.8;
    p(x - 0.88, 1.25, -5.71, 0.02, 2.5, 0.02, trim);
    p(x, 0.01, -4.6, 1.63, 0.014, 1.32, i === 7 ? mint : trim);
    for (let j = 1; j < 25; j++) p(x - 0.83, 0.1 * j, -5.69, j % 5 ? 0.08 : 0.2, 0.014, 0.02, white);
  }
  scene.add(
    label("01    /    ROSTER      +      10 CM GRID", 12, 2.82, -5.7, 5, 33, white, navy),
    label("1.80 M    /    REFERENCE", 23, 2.82, -5.7, 4, 38, "#ffa658", navy),
  );
  const dummy = mannequin();
  dummy.position.set(25, 0, -4.6);
  scene.add(dummy, label("1.80 M", 25, 0.2, -3.9, 1.47, 54, navy, "#f4af59"));
  for (let i = 0; i < 4; i++) {
    const x = 14 + i * 3.2;
    p(x, 1.6, 9, 3.2, 3.2, 0.4, navy);
    p(x, 1.6, 8.74, 0.1, 3, 0.15, warm);
  }
  scene.add(label("02    /    DYNAMICS", 18.5, 2.5, 8.75, 5, 44, white, navy, true));
  scene.add(b.mesh());
  return { sun, light, structures };
}
