// Glacial Rift. Local coordinates and vertex islands are those of the v5.65.1 AK17.
// The source drawing uses Z=1400, Y=500 as origin, at 0.56 mm per pixel.
import * as T from "../../vendor/three.module.js";
const U = 0.00056,
  clamp = (x) => Math.max(0, Math.min(1, x)),
  PALE = 0xc0dbea;
const remapped = new WeakMap(),
  decorations = new Map();
let loading, maps;
export function primeFrost() {
  if (!loading) {
    const loader = new T.TextureLoader();
    loading = Promise.all(
      ["albedo", "normal", "surface", "light"].map(async (name) => {
        const url = new URL("../../Assets/models/weapons/GlacialRift/" + name + ".webp?v=576", import.meta.url);
        const t = await loader.loadAsync(url.href);
        t.flipY = false;
        t.anisotropy = 4;
        t.name = "Glacial " + name;
        return t;
      }),
    )
      .then(([map, normalMap, surface, emissiveMap]) => {
        const color = map.clone();
        color.colorSpace = T.SRGBColorSpace;
        color.needsUpdate = true;
        maps = { map, color, normalMap, surface, emissiveMap };
        return true;
      })
      .catch((e) => {
        console.warn("[Glacial Rift] Using solid coatings", e);
        return false;
      });
  }
  return loading;
}
function magPoint(n, t, w = 0) {
  return [
    1116 - 11 * t - 6.65 * t * t + w * (1 - 0.043 * t),
    562 + t * 72 - 1.1 * t * t + w * (0.04 + 0.133 * t),
  ];
}
const magRows = (name) => (name === "mag_drum" ? 0 : name === "mag_fast" ? 4 : name === "mag_ext" ? 6 : 5);
function magUV(z, y, n) {
  if (!n) return [clamp((z - 980) / 252), clamp((y - 609) / 255)];
  // Invert the curvature of the original ribbed magazine using its longitudinal parameter.
  let t = Math.min(n, (y - 562) / 68),
    w = 0;
  for (let k = 0; k < 4; k++) {
    w = (z - 1116 + 11 * t + 6.65 * t * t) / (1 - 0.043 * t);
    const residual = 562 + t * 72 - 1.1 * t * t + w * (0.04 + 0.133 * t) - y;
    const deriv =
      72 - 2.2 * t + 0.133 * w + ((0.04 + 0.133 * t) * (11 + 13.3 * t + 0.043 * w)) / (1 - 0.043 * t);
    t -= residual / Math.max(25, deriv);
  }
  return [clamp(0.5 + w / 142), clamp(t / n)];
}
// Map each connected face island into one chart. Shared vertices on rounded edges
// must not interpolate across a separate material swatch or the reverse-side stamp.
function chart(name, z, y, x, nx, t) {
  if (name.startsWith("mag_")) return -2;
  if (name === "trigger") return 7;
  if (name === "iron") return t === 14 ? 15 : t === 4 ? 7 : t === 0 ? 6 : 2;
  if (name === "bolt") return t === 2 ? 4 : 3;
  if (name === "muzzle_factory") return t === 4 ? 7 : 3;
  if (name.startsWith("stock_")) {
    if (name === "stock_factory" && z > 1544 && z < 1818 && y < 483 && Math.abs(nx) < 0.25) return -4;
    if (t === 13 || t === 4) return 7;
    if (t === 7 || z < 1543 || z > 1870 || (t === 6 && z > 1810)) return 3;
    if (name === "stock_factory" && Math.abs(nx) > 0.96 && Math.abs(x) > 38) return -1;
    return t === 0 ? 6 : t === 1 ? 4 : 2;
  }
  if (z > 1434 && z < 1498 && y > 406 && y < 479 && Math.abs(nx) < 0.25 && t === 6) return -5;
  if (t === 11) return nx > 0 && z > 1210 ? -3 : -1;
  if (t === 4 || t === 13) return 7;
  if (t === 7) return 3;
  if (t === 6 && y > 610) return 5;
  if (y < 409 && z > 600) return t === 0 ? 6 : 2;
  if (z < 600) return Math.abs(nx) > 0.89 && z > 207 ? -1 : 3;
  if (y > 563 && z < 1352) return 3;
  if (z > 850 && z < 1001 && y < 466) return 4;
  if (y > 622 && z >= 1340 && t === 5) return 6;
  if (Math.abs(nx) > 0.955 && (Math.abs(x) > 34 || y > 610)) return -1;
  if (Math.abs(x) > 53 && t === 2) return 4;
  if (z < 853 && y > 445 && y < 516 && Math.abs(x) < 36) return 12;
  if (y > 552 && z < 960) return t === 2 ? 6 : 4;
  return t === 0 || t === 5 ? 6 : 2;
}
export function frostGeometry(original, name) {
  if (remapped.has(original)) return remapped.get(original);
  const { position: pos, normal: n, uv: old } = original.attributes,
    ids = original.index.array;
  const parent = new Uint32Array(pos.count),
    islands = [];
  for (let i = 0; i < parent.length; i++) parent[i] = i;
  function root(i) {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  }
  for (let j = 0; j < ids.length; j += 3) {
    const a = root(ids[j]);
    parent[root(ids[j + 1])] = a;
    parent[root(ids[j + 2])] = a;
  }
  for (let i = 0; i < pos.count; i++) {
    const p = (islands[root(i)] ??= { x: 0, y: 0, z: 0, n: 0, count: 0 });
    p.count++;
    p.x += pos.getX(i);
    p.y += pos.getY(i);
    p.z += pos.getZ(i);
    p.n += n.getX(i);
  }
  const uv = new T.BufferAttribute(new Float32Array(pos.count * 2), 2);
  for (let i = 0; i < pos.count; i++) {
    const a = islands[root(i)],
      scale = a.count * U;
    const t = Math.floor(old.getX(i) * 4) + 4 * Math.floor(old.getY(i) * 4);
    const kind = (a.chart ??= chart(
      name,
      1400 + a.z / scale,
      500 - a.y / scale,
      a.x / scale,
      a.n / a.count,
      t,
    ));
    const z = 1400 + pos.getZ(i) / U,
      y = 500 - pos.getY(i) / U;
    if (kind === -2) {
      const [s, d] = magUV(z, y, magRows(name));
      uv.setXY(i, (18 + 476 * s) / 2048, (530 + 476 * d) / 1024);
    } else if (kind === -4 || kind === -5) {
      // Map the sloping receiver cap and the entire stock crown in one chart
      // each. The top view has its own frost veins, not a stretched side view.
      const stock = kind === -4,
        lateral = pos.getX(i) / U;
      const across = clamp(0.5 + lateral / (stock ? 94 : 105));
      const along = clamp(stock ? (z - 1544) / 276 : (z - 1434) / 64);
      uv.setXY(
        i,
        (1536 + 5 + 246 * (stock ? along : across)) / 2048,
        (768 + 5 + 246 * (stock ? across : along)) / 1024,
      );
    } else if (kind < 0) {
      const src = kind === -3 ? 2597 - z : z;
      uv.setXY(i, src / 2048, Math.max(3, Math.min(506, y - 320)) / 1024);
    } else {
      const s = (old.getX(i) * 4) % 1,
        d = (old.getY(i) * 4) % 1;
      uv.setXY(i, ((kind % 8) * 256 + 8 + s * 240) / 2048, (512 + (kind >> 3) * 256 + 8 + d * 240) / 1024);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", pos);
  g.setAttribute("normal", n);
  g.setAttribute("uv", uv);
  g.setIndex(original.index);
  g.boundingSphere = original.boundingSphere;
  g.boundingBox = original.boundingBox;
  remapped.set(original, g);
  return g;
}
// Coordinates are (outward, along the barrel, down). Raised facets are restricted
// to the sides. No triangles protrude into the optic rail or bolt travel.
const point = (x, z, y) => [x * U, (500 - y) * U, (z - 1400) * U];
function meshPart(label, high) {
  const key = label + "_" + high;
  if (decorations.has(key)) return decorations.get(key);
  const vertices = [],
    tex = [];
  const tri = (a, b, c, tile = 10) => {
    vertices.push(...a, ...b, ...c);
    const u = (tile % 8) * 0.125,
      v = tile >= 8 ? 0.75 : 0.5;
    tex.push(u + 0.012, v + 0.03, u + 0.112, v + 0.077, u + 0.047, v + 0.229);
  };
  function crystal(side, start, end, w, h, phase) {
    const [x, z, y] = start,
      [ex, ez, ey] = end;
    const len = Math.hypot(ez - z, ey - y) || 1,
      dy = (ey - y) / len,
      dz = (ez - z) / len;
    const tip = point(ex * side, ez, ey),
      base = point(side * (x - w * 0.7), z, y);
    const count = high ? 6 : 4;
    function ring(i) {
      const a = (i / count) * Math.PI * 2 + phase,
        r = h * Math.sin(a),
        t = 0.22 + 0.13 * Math.cos(a + phase);
      return point(
        side * (x + t * (ex - x) + w * Math.cos(a)),
        z + t * (ez - z) - r * dy,
        y + t * (ey - y) + r * dz,
      );
    }
    for (let j = 0; j < count; j++) {
      const a = ring(j),
        b = ring(j + 1);
      tri(tip, a, b, [10, 11, 13, 10, 11, 13][j]);
      tri(base, b, a, j % 2 ? 13 : 10);
    }
  }
  function line(side, x, path, w) {
    for (let i = 1; i < path.length; i++) {
      const [z, y] = path[i - 1],
        [q, r] = path[i],
        l = (w * 0.5) / Math.hypot(q - z, r - y);
      const u = (r - y) * l,
        v = (z - q) * l;
      const a = point(side * x, z + u, y + v),
        b = point(side * x, z - u, y - v),
        c = point(side * x, q - u, r - v),
        d = point(side * x, q + u, r + v);
      tri(a, b, c, 15);
      tri(a, c, d, 15);
    }
  }
  for (const side of [-1, 1]) {
    const shard = (a, b, w, h, p = 0) => crystal(side, a, b, w, h, p);
    if (label === "body") {
      shard([53, 1233, 440], [76, 1307, 414], 12, 17, 1.1);
      shard([55, 1280, 453], [86, 1342, 416], 14, 16, 0.22);
      shard([53, 1322, 463], [67, 1390, 437], 10, 14, 0.61);
      shard([51, 881, 481], [69, 920, 450], 9, 14, 0.24);
      shard([49, 1003, 551], [57, 1009, 579], 6, 9, 0.6);
      if (high) {
        shard([51, 1197, 449], [68, 1250, 435], 8, 9);
        shard([51, 1304, 448], [64, 1342, 453], 9, 11, 0.82);
        shard([52, 1338, 451], [66, 1371, 466], 7, 9, 1.58);
        shard([48, 1164, 552], [56, 1139, 573], 7, 7);
        shard([24, 453, 438], [30, 476, 423], 5, 6);
        shard([20, 310, 495], [28, 333, 479], 4, 6);
        shard([20, 484, 496], [27, 523, 481], 6, 7);
      }
    } else if (label === "stock") {
      shard([38, 1609, 492], [51, 1661, 466], 10, 14, 0.23);
      shard([42, 1669, 496], [56, 1729, 456], 15, 21, 1.1);
      shard([45, 1725, 500], [62, 1795, 476], 14, 17, 0.6);
      if (high) {
        shard([47, 1709, 502], [62, 1739, 526], 12, 11, 1.35);
        shard([31, 1650, 481], [43, 1708, 467], 9, 10, 0.3);
        shard([14, 1681, 482], [20, 1721, 461], 13, 14, 0.73);
      }
    } else if (label === "vents") {
      for (let j = 0; j < 3; j++) {
        line(
          side,
          37,
          [
            [639 + j * 67, 427],
            [679 + j * 67, 427],
          ],
          5,
        );
        line(
          side,
          40,
          [
            [639 + j * 100, 496],
            [692 + j * 100, 496],
          ],
          5.5,
        );
        if (high)
          line(
            side,
            40,
            [
              [647 + j * 100, 532],
              [679 + j * 100, 532],
            ],
            2.3,
          );
      }
      line(
        side,
        54.8,
        [
          [1037, 416],
          [1078, 439],
          [1102, 441],
          [1124, 466],
        ],
        1.9,
      );
      line(
        side,
        53.7,
        [
          [1147, 552],
          [1178, 515],
          [1192, 507],
        ],
        1.8,
      );
      line(
        side,
        54.1,
        [
          [1370, 455],
          [1401, 484],
          [1437, 513],
        ],
        1.55,
      );
      line(
        side,
        23,
        [
          [309, 479],
          [329, 486],
          [337, 499],
          [345, 507],
        ],
        1.4,
      );
      if (high) {
        line(
          side,
          54.4,
          [
            [1076, 439],
            [1061, 448],
            [1049, 448],
            [1034, 460],
          ],
          1.15,
        );
        line(
          side,
          55.3,
          [
            [685, 469],
            [676, 479],
            [662, 484],
          ],
          1.45,
        );
        line(
          side,
          54.2,
          [
            [1075, 527],
            [1048, 537],
            [1026, 552],
            [1003, 558],
          ],
          1.6,
        );
        line(
          side,
          55.2,
          [
            [837, 488],
            [866, 465],
            [887, 469],
          ],
          1.4,
        );
        line(
          side,
          23,
          [
            [476, 489],
            [496, 495],
            [513, 484],
          ],
          1.5,
        );
      }
    } else if (label === "rear") {
      line(
        side,
        54,
        [
          [1721, 504],
          [1741, 527],
          [1720, 552],
          [1742, 570],
        ],
        1.7,
      );
      line(
        side,
        44,
        [
          [1790, 595],
          [1810, 619],
          [1838, 626],
          [1861, 653],
        ],
        1.65,
      );
    } else if (label.startsWith("mag_")) {
      const rows = magRows(label);
      const X = rows ? 41 : 121;
      const pix = (t, r) => (rows ? magPoint(rows, t * rows, r) : [1106 + r * 1.45, 741 + (t - 0.5) * 188]);
      for (const path of [
        [
          [0.18, -35],
          [0.37, -12],
          [0.48, -21],
          [0.55, 1],
          [0.66, 11],
          [0.7, 34],
          [0.82, 32],
        ],
        [
          [0.55, 1],
          [0.49, 8],
          [0.47, 31],
          [0.41, 48],
        ],
        [
          [0.55, 1],
          [0.62, -17],
          [0.7, -21],
          [0.79, -43],
        ],
        [
          [0.37, -12],
          [0.32, 16],
          [0.2, 24],
        ],
      ]) {
        line(
          side,
          X,
          path.map(([t, r]) => pix(t, r)),
          high ? 1.95 : 2.35,
        );
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(tex, 2));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  decorations.set(key, g);
  return g;
}
// Each nozzle is fixed to its owning joint. Both renderers expand identical
// view-facing quads in the vertex stage. A negative phase is a small light halo.
function jets(name) {
  const label = "jets:" + name;
  if (decorations.has(label)) return decorations.get(label);
  const p = [],
    n = [],
    uv = [],
    indices = [];
  function jet(x, z, y, w, h, phase) {
    const i = p.length / 3;
    for (const [s, d] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      p.push(...point(x, z, y));
      n.push(w * U, h * U, phase);
      uv.push(s, d);
    }
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  if (name === "body") {
    jet(0, 686, 406, 205, 160, 0.31);
    jet(-13, 820, 404, 158, 214, 2.47);
    jet(0, 1210, 404, 250, 187, 1.36);
    jet(-30, 1330, 430, 191, 227, 3.53);
    for (const s of [-1, 1]) {
      jet(s * 54, 736, 495, 290, 82, -0.27);
      jet(s * 49, 713, 426, 190, 63, -0.22);
    }
  } else if (name === "stock") {
    jet(-4, 1698, 470, 223, 177, 4.43);
  } else {
    const rows = magRows(name);
    const [z, y] = rows ? magPoint(rows, rows * 0.52, 0) : [1106, 739];
    const [a, b] = rows ? magPoint(rows, rows * 0.91, 0) : [1106, 851];
    for (const s of [-1, 1]) jet(s * (rows ? 43 : 123), z, y, 190, 174, -0.8);
    jet(-39, a + 63, b + 19, 166, 194, 1.42);
    jet(-25, a - 49, b - 3, 148, 210, 5.12);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeBoundingSphere();
  g.boundingSphere.radius += 0.18;
  decorations.set(label, g);
  return g;
}
function vaporMaterial() {
  const m = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 }, strength: { value: 0 }, charge: { value: 0 } },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
    varying vec2 fuv;
    varying float phase;
    void main(){
      vec4 center=modelViewMatrix*vec4(position,1.);
      fuv=uv; phase=normal.z;
      center.xy+=vec2(uv.x-.5,uv.y-(phase<0.?.5:.095))*normal.xy;
      gl_Position=projectionMatrix*center;
    }`,
    fragmentShader: `
    varying vec2 fuv;
    varying float phase;
    uniform float clock, strength, charge;
    float h(vec2 p){
      vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),
                 mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);
    }
    void main(){
      vec2 p=fuv;
      vec3 rgb=vec3(.62,.856,1.);
      float alpha=0.;
      if(phase<0.){
        float r=length(p-.5)*2.;
        alpha=-phase*exp(-5.4*r*r)*(1.-smoothstep(.75,.99,r))*charge;
        rgb=mix(vec3(.01,.54,1.),vec3(.59,1.,1.),exp(-10.*r*r));
      }else{
        float t=clock*.58+phase*8.;
        float y=p.y;
        float x=(p.x-.5)*2.-.28*y*sin(t+phase);
        vec2 st=vec2(x*1.8+phase*4.,y*3.9-t);
        float bend=noise(.85*st+vec2(.19*t,2.))-.5;
        float strand=noise(st*1.93+bend*2.7+.13*t);
        float thin=noise(4.1*st+strand*2.+.24*t);
        float d=x+.45*bend+y*.32*sin(y*7.-t)+.07*(strand-.5);
        float fade=smoothstep(.01,.19,y)*(1.-smoothstep(.32,1.,y))*(1.-smoothstep(.3,.5,abs(p.x-.5)));
        float halo=exp(-abs(d)*3.45);
        float ribbon=exp(-abs(d)*12.)*(.43+strand);
        alpha=fade*(.27*halo+.66*ribbon)*(.22+.51*strand+.27*thin);
        rgb+=vec3(.15,.08,0.)*thin;
      }
      if(alpha*strength<.004)discard;
      gl_FragColor=vec4(rgb,alpha*strength);
      #include <colorspace_fragment>
    }`,
  });
  m.userData.vapor576 = true;
  return m;
}
// The viewmodel and the studio use different output transforms. Roll off strong
// highlights before the final transform, leaving the glowing ice on its own pass.
// Keep the exit pupil discard from the optic material when a tube is present.
function ceramic(material, studio) {
  const original = material.onBeforeCompile;
  const key = "glacial:ceramic:" + (studio ? "srgb" : "linear") + (material.userData.pupil ? ":pupil" : "");
  material.customProgramCacheKey = () => key;
  material.onBeforeCompile = function (shader, renderer) {
    original.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      float br=max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b);
      float limit=${studio ? ".41" : ".56"};
      float excess=max(0.,br-limit);
      float compressed=limit+excess/(1.+excess*3.15);
      outgoingLight*=compressed/(limit+excess);
      outgoingLight=mix(outgoingLight, min(vec3(.95),diffuseColor.rgb)*vec3(.88,.935,1.),.13);
      #include <opaque_fragment>
   `,
    );
  };
  return material;
}
function coat(studio, high, perspective) {
  const surface = new T.MeshStandardMaterial({ color: PALE, roughness: 0.64, metalness: 0.12 });
  const magazine = new T.MeshStandardMaterial({
    color: 0x479ec4,
    transparent: true,
    depthWrite: false,
    roughness: 0.19,
    metalness: 0.16,
    opacity: 0.81,
  });
  const shards = new T.MeshStandardMaterial({
    color: 0x69caff,
    transparent: true,
    opacity: 0.78,
    side: T.DoubleSide,
    depthWrite: false,
    forceSinglePass: true,
    metalness: 0.1,
    roughness: 0.13,
    envMapIntensity: 1.18,
  });
  const light = new T.MeshBasicMaterial({ color: 0x75edff, toneMapped: false, side: T.DoubleSide });
  const center = new T.MeshBasicMaterial({ color: 0xe6ffff, toneMapped: false });
  light.userData.unlit575 = center.userData.unlit575 = true;
  magazine.userData.ice576 = shards.userData.ice576 = true;
  const fx = high && perspective ? vaporMaterial() : null;
  ceramic(surface, studio);
  const set = { surface, magazine, shards, light, center, fx, studio, high };
  primeFrost().then((ok) => {
    if (!ok) return;
    const { map, color, surface: pack, normalMap, emissiveMap } = maps;
    for (const mat of [surface, magazine, shards]) {
      mat.map = studio ? color : map;
      mat.color.setScalar(mat === surface ? (studio ? 0.9 : 0.76) : studio ? 1 : 0.87);
      mat.emissive.setRGB(0.96, 1, 1);
      mat.emissiveMap = emissiveMap;
      if (high && mat !== shards) {
        mat.normalMap = normalMap;
        mat.normalScale.set(0.56, 0.56);
        mat.metalnessMap = mat.roughnessMap = pack;
        mat.roughness = mat.metalness = 1;
      }
      mat.needsUpdate = true;
    }
    surface.emissiveIntensity = 0.36;
    magazine.emissiveIntensity = 0.68;
    shards.emissiveIntensity = 0.22;
    if (set.sight) {
      set.sight.copy(surface);
      set.sight.userData.pupil = set.exit;
      set.sight.needsUpdate = true;
    }
  });
  return set;
}
function addDetail(parent, g, m, order = 0) {
  const child = new T.Mesh(g, m);
  child.renderOrder = order;
  parent.add(child);
  return child;
}
let heart;
function coreGeo() {
  if (heart) return heart;
  heart = new T.IcosahedronGeometry(1, 0);
  return heart;
}
function materials(root, studio, lod, pov) {
  const k = studio ? "studio" : (pov ? "pov" : "peer") + lod;
  const sets = (root.userData.iceCoats ??= {});
  return (sets[k] ??= coat(studio, lod === 2, studio || pov));
}
export function fitFrost(root, joints, cfg, lod, studio, pov, ocular) {
  const m = materials(root, studio, lod, pov);
  const high = m.high,
    parts = { m, fumes: [], core: null };
  joints.frost576 = parts;
  for (const key of ["body", "stock", "mag", "iron", "trigger", "bolt", "muzzle"]) {
    const mesh = joints[key];
    if (!mesh || (key === "muzzle" && cfg.muzzle)) continue;
    mesh.geometry = frostGeometry(mesh.geometry, mesh.name);
    if (mesh.material.userData.pupil) {
      m.sight ??= ceramic(ocular(m.surface), studio);
      m.exit = m.sight.userData.pupil;
      mesh.material = m.sight;
    } else mesh.material = key === "mag" ? m.magazine : m.surface;
  }
  const { body, stock, mag } = joints;
  addDetail(body, meshPart("body", high), m.shards, 2);
  addDetail(body, meshPart("vents", high), m.light);
  if (!cfg.stock) {
    addDetail(stock, meshPart("stock", high), m.shards, 2);
    if (high) addDetail(stock, meshPart("rear", high), m.light);
  }
  const rows = magRows(mag.name),
    [z, y] = rows ? magPoint(rows, rows * 0.52, 0) : [1106, 739];
  const core = (parts.core = addDetail(mag, coreGeo(), m.center));
  core.position.set(...point(0, z, y));
  core.rotation.x = -0.4;
  core.scale.set(0.009, 0.027, 0.012);
  if (high) addDetail(mag, meshPart(mag.name, true), m.light);
  if (m.fx)
    for (const mesh of cfg.stock ? [body, mag] : [body, mag, stock]) {
      const label = mesh === mag ? mag.name : mesh === stock ? "stock" : "body";
      parts.fumes.push(addDetail(mesh, jets(label), m.fx, 4));
    }
}
export function frostPupil(joints) {
  const m = joints.frost576?.m;
  if (m?.exit) m.exit.value = joints.optic?.material.userData.pupil?.value || 0;
}
export function tickFrost(joints, a) {
  const { m, fumes, core } = joints.frost576;
  const t = a.time || 0,
    ads = clamp(a.aim576 || 0);
  const visible = 1 - clamp((ads - 0.09) / 0.59);
  const charge = clamp((a.level || 0) / 3);
  const pulse = a.animated
    ? 1 +
      0.088 * Math.sin(2.1 * t) +
      0.075 * Math.sin(t * 0.93) +
      0.11 * charge +
      0.14 * Math.sin(Math.PI * (a.progress || 0))
    : 1;
  const gain = pulse * (1 - 0.61 * ads);
  m.magazine.emissiveIntensity = 0.73 * gain;
  m.surface.emissiveIntensity = 0.45 * gain;
  if (m.sight) m.sight.emissiveIntensity = m.surface.emissiveIntensity;
  m.light.color.setRGB(0.17 * gain, 0.73 * gain, 0.97 * gain);
  m.center.color.setRGB(0.78 * gain, 1.23 * gain, 1.42 * gain);
  core.scale.y = 0.026 * pulse;
  if (m.fx) {
    const u = m.fx.uniforms;
    u.clock.value = t;
    u.strength.value = visible * (m.studio ? 0.97 : 0.76);
    u.charge.value = 0.64 * gain;
    for (const puff of fumes) puff.visible = !!a.animated && visible > 0.02 && a.vapor576 !== false;
  }
}
export function frostDrop(mesh, base, group, name) {
  mesh.geometry = frostGeometry(base, name);
  mesh.material = materials(group, false, 1, false).magazine;
}
