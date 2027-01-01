import "../fps66.js";
const api = globalThis.ASFps66;
const TAU = 2 * Math.PI;
// Compose only when the character or its paint changes. All six meshes share
// one texture. The source image remains unmodified across equipment changes.
function atlas(T, source, coat, style, p, bytes) {
  if (typeof document === "undefined" || !source.image?.width) return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 2048;
  const c = canvas.getContext("2d");
  const [fur, fingers, mark, trim, , pattern] = coat;
  const accent = p.custom ? p.accent : style.accent || trim;
  let seed = 757;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const fill = (color, x = 0, y = 0, w = 512, h = 512) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const oval = (x, y, r, h, color, a = 0) => {
    c.beginPath();
    c.ellipse(x, y, r, h, a, 0, TAU);
    c.fillStyle = color;
    c.fill();
  };
  function tile(n, paint) {
    c.save();
    c.translate((n % 4) * 512, Math.floor(n / 4) * 512);
    c.beginPath();
    c.rect(0, 0, 512, 512);
    c.clip();
    paint();
    c.restore();
  }
  c.drawImage(source.image, 0, 0, 2048, 2048);
  for (const k of [0, 1, 4, 6, 8, 10, 12, 14]) {
    tile(k, () => {
      c.globalAlpha = k === 6 || k === 0 ? 0.84 : 0.61;
      fill(p.custom ? p.cloth : style.cloth);
      c.globalAlpha = 1;
      if (k === 0 || k === 6) {
        for (let i = -520; i < 530; i += 13) {
          c.strokeStyle = "#dff6ff19";
          c.lineWidth = 1.7;
          c.beginPath();
          c.moveTo(i, 0);
          c.lineTo(i + 510, 512);
          c.stroke();
        }
        for (const x of k === 0 ? [117, 390] : [50, 181, 365, 466]) {
          fill("#0a101b88", x - 4, 0, 12, 512);
          fill(accent, x, 0, 3, 512);
        }
        if (k === 6) {
          // Segmented shoulder stripe, intentionally clear of the exposed fur.
          fill("#0f131dab", 0, 91, 512, 63);
          fill(accent, 0, 91, 512, 9);
          fill(accent, 0, 146, 512, 3);
          for (let j = 0; j < 16; j++) {
            c.save();
            c.translate(j * 32, 111);
            c.transform(1, 0, -0.55, 1, 0, 0);
            fill(j % 4 === 0 ? accent : "#9aaac277", 0, 0, 9, 23);
            c.restore();
          }
        } else {
          // Species badge. The paw pad and knuckle shields stay readable under high contrast lighting.
          oval(256, 263, 89, 72, "#131924");
          oval(256, 263, 78, 62, accent);
          oval(256, 263, 72, 56, "#202735");
          for (let j = 0; j < 3; j++) oval(228 + j * 28, 244 - 7 * (j === 1), 10, 14, accent, (j - 1) * 0.34);
          oval(256, 277, 30, 18, accent);
        }
      }
    });
  }
  for (const k of [7, 11])
    tile(k, () => {
      c.globalAlpha = 0.97;
      fill(accent);
    });
  const paintFur = (part) => {
    const finger = part === 2;
    fill(p.custom ? p.pelt : finger ? (bytes ? p.fingertip : fingers) : fur);
    if (bytes && !finger) {
      const film = document.createElement("canvas");
      film.width = 64;
      film.height = 32;
      const ctx = film.getContext("2d"),
        pixels = ctx.createImageData(64, 32);
      for (let j = 0; j < 2048; j++)
        pixels.data.set([bytes[j * 3], bytes[3 * j + 1], bytes[3 * j + 2], 255], j * 4);
      ctx.putImageData(pixels, 0, 0);
      c.drawImage(film, 0, 0, 512, 512);
    } else if (!bytes && (!finger || pattern === "scales")) {
      c.globalAlpha = p.custom ? 0.55 : 0.97;
      if (pattern === "spots")
        for (const [x, y, w, h] of [
          [180, 147, 63, 88],
          [337, 312, 55, 97],
          [42, 310, 68, 111],
          [446, 110, 77, 119],
          [226, 210, 37, 47],
          [285, 350, 67, 48],
        ])
          oval(x, y, w, h, mark, 0.53);
      if (pattern === "band") fill(mark, 0, 154, 512, 111);
      if (pattern === "blaze") oval(256, 111, 48, 207, "#f6ddbe", 0.14);
      if (pattern === "socks") {
        fill(mark, 0, 0, 512, 106);
        for (let x = 0; x < 512; x += 14) oval(x, 90, 11, 30 + rnd() * 45, mark);
      }
      if (pattern === "stripes")
        for (let row = 0; row < 6; row++)
          for (let i = 0; i < 3; i++) oval(i * 188 + (row % 2) * 70, 32 + row * 80, 81, 13, mark, 0.22);
      if (pattern === "freckles")
        for (let j = 0; j < 85; j++) oval(512 * rnd(), 512 * rnd(), 3 + 6 * rnd(), 5, mark);
      if (pattern === "scales" || pattern === "feathers" || pattern === "wool") {
        const wing = pattern === "feathers",
          wool = pattern === "wool";
        for (let j = 18; j >= -2; j--)
          for (let i = -1; i <= 16; i++) {
            const x = i * 36 + (j % 2) * 18,
              y = j * 30 + rnd() * 6,
              r = wing ? 39 : wool ? 24 : 17;
            oval(x, y, 19, r, mark);
            oval(x, y - 2, 17, r - 2, p.custom ? p.pelt : fur);
            oval(x - 3, y - 4, 13, r * 0.7, "#fffbe627");
            oval(x - 6, y - 9, 6, 3, "#fffbe65c");
          }
      }
      c.globalAlpha = 1;
    }
    if (!bytes && pattern !== "scales" && pattern !== "freckles")
      for (let i = 0; i < 4200; i++) {
        const x = rnd() * 512,
          y = rnd() * 512;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.sin(x / 34) * 4, y + 8 + rnd() * 29);
        c.strokeStyle = i % 2 ? "#fff9e434" : "#100c201c";
        c.lineWidth = 0.5 + rnd();
        c.stroke();
      }
    const fade = c.createLinearGradient(0, 0, 0, 512);
    for (const [x, col] of [
      [0, "#090c1a85"],
      [0.29, "#090c1a06"],
      [0.61, "#ffffff0a"],
      [1, "#15132462"],
    ])
      fade.addColorStop(x, col);
    fill(fade);
  };
  for (const k of [2, 5]) tile(k, () => paintFur(k));
  const tex = new T.CanvasTexture(canvas);
  tex.flipY = false;
  tex.colorSpace = source.colorSpace;
  tex.anisotropy = source.anisotropy;
  return tex;
}
export function wardrobe(T, standard, materials, fur) {
  const original = fur.geometry.attributes.position,
    uv = fur.geometry.attributes.uv;
  const custom = fur.geometry.clone();
  fur.geometry = custom;
  const position = custom.attributes.position;
  let key = "",
    sampleKey = "",
    map;
  function apply(name, s, p) {
    const species = api.coats[p.pattern] ?? api.coats[name] ?? api.coats.fox,
      style = api.styles[s] || api.styles.Standard;
    for (const mat of materials) {
      mat.roughness = p.rough;
      mat.metalness = p.metal;
    }
    const k = [
      species[5],
      s,
      p.fingertip,
      p.custom,
      p.custom ? p.accent : "",
      p.custom ? p.cloth : "",
      p.custom ? p.pelt : "",
    ].join("|");
    if (k !== key || p.sample !== sampleKey) {
      sampleKey = p.sample;
      key = k;
      const bytes = p.sample ? Uint8Array.from(atob(p.sample), (c) => c.charCodeAt(0)) : null;
      const next = atlas(T, standard, species, style, p, bytes);
      for (const mat of materials) mat.map = next || standard;
      map?.dispose();
      map = next;
      // Shape the exposed forearm, keeping both glove and sleeve seams fixed.
      position.array.set(original.array);
      for (let i = 0; i < position.count; i++) {
        const u = uv.getX(i) * 4 - 1,
          v = uv.getY(i) * 4 - 1;
        if (u < 0 || u > 1 || v < 0 || v > 1) continue;
        const angle = u * TAU,
          fade = Math.sin(v * Math.PI);
        const relief = bytes
          ? bytes[6144 + Math.floor(v * 8) * 32 + Math.floor(u * 32)] / 128 - 1
          : species[5] === "scales"
            ? 0.045 * Math.cos(14 * angle + v * 18)
            : species[5] === "wool"
              ? 0.064 * Math.sin(angle * 11 + v * 6)
              : 0;
        const f = 1 + fade * (relief + species[4] - 1);
        position.setXYZ(i, original.getX(i) * f, original.getY(i), original.getZ(i) * f);
      }
      position.needsUpdate = true;
      custom.computeVertexNormals();
    }
    return species;
  }
  return { apply };
}

// A small, additive wrist effect. One draw call per visible cuff when enabled.
export function wristEffect(T, group) {
  const geometry = new T.BufferGeometry(),
    v = new Float32Array(3 * 4 * 32);
  geometry.setAttribute("position", new T.BufferAttribute(v, 3).setUsage(T.DynamicDrawUsage));
  const idx = [];
  for (let j = 0; j < 128; j += 4) idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
  geometry.setIndex(idx);
  geometry.userData.flex578 = true;
  const mat = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    color: 0xff7633,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const line = new T.Mesh(geometry, mat);
  line.frustumCulled = false;
  line.visible = false;
  line.name = "Wrist66";
  group.add(line);
  function update(wrist, fx, time, strength) {
    line.visible = fx !== "Off" && strength > 0;
    if (!line.visible) return;
    mat.color.set({ Glow: "#6bf6d6", Frost: "#83deff", Arc: "#c3a2ff", Embers: "#ff6823" }[fx]);
    mat.opacity = strength * (0.81 + 0.16 * Math.sin(time * 7));
    line.position.copy(wrist.position);
    line.quaternion.copy(wrist.quaternion);
    line.scale.copy(wrist.scale);
    const flicker = fx === "Embers" || fx === "Frost";
    for (let i = 0; i < 64; i++) {
      const j = i >> 1,
        t = i % 2,
        phi = (j * 1.618 + time * 0.21) * TAU;
      let a = ((j + t) * TAU) / 32 + time,
        d = 0.053,
        y = -0.092;
      if (fx === "Embers" || fx === "Frost") {
        a = phi;
        const k = (time * (fx === "Frost" ? 0.4 : 1.2) + j * 0.173) % 1;
        d += 0.018 * k;
        y -= 0.073 * k + 0.005 * t;
      } else if (fx === "Arc") y += 0.012 * Math.sin(Math.floor(time * 19) + 11 * (j + t));
      for (let j = 0; j < 2; j++) {
        const w = j === 0 ? -0.00092 : 0.00092;
        const theta = flicker ? a + w * 15 : a;
        const o = i * 6 + j * 3;
        v[o] = Math.cos(theta) * d;
        v[o + 1] = y + (flicker ? 0 : w);
        v[o + 2] = Math.sin(theta) * d;
      }
    }
    geometry.attributes.position.needsUpdate = true;
  }
  return {
    update,
    hide() {
      line.visible = false;
    },
  };
}
