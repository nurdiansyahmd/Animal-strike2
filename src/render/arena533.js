// Animal Strike 5.33. Shared map paint, colour and distance policies.
// The channels hold stone brightness, a broad wash, dry brush and a seam mask.
// All patterns wrap exactly and are generated once, independently of gameplay RNG.
const Arena533 = (() => {
  const profiles = {
    dust: ["Harvest", 0xffdaa9, 0x9bb9d3, 0x83b4d5, 0.91],
    dunes: ["Ochre", 0xffca8c, 0xb5b0c0, 0x7ebace, 0.9],
    snow: ["Glacier", 0xffebcf, 0x86aad5, 0x8fc3ed, 0.84],
    docks: ["Breakwater", 0xffcb94, 0x769fb6, 0x78b9cb, 0.97],
    jungle: ["Canopy", 0xffdc90, 0x70a99d, 0x7fc9b8, 0.98],
    neon: ["Arcade", 0xff94bc, 0x8385d2, 0x6158a9, 1],
    valley: ["Highland", 0xffdf9f, 0x91b6ac, 0x83b9df, 0.96],
    library: ["Lamplight", 0xf8bd75, 0x9b8da9, 0x596294, 0.99],
    mart: ["Market", 0xffedcd, 0x90bdbb, 0x91c6e0, 0.94],
    feedworks: ["Kiln", 0xffc989, 0x86a5b4, 0x88b3c6, 0.94],
    oceanliner: ["Regatta", 0xffdfa5, 0x80b8cc, 0x74b9e3, 0.94],
    rise: ["Fresco", 0xffce99, 0x939fcf, 0x78acd8, 0.93],
    icerush: ["Polar light", 0xffdfcc, 0x9eb9ed, 0x5278bc, 0.89],
    mirage: ["Amber souk", 0xffd3a1, 0x87a5c6, 0x6cafe3, 0.92],
    imported: ["Studio", 0xffdead, 0x92adc2, 0x8ebadb, 0.95],
  };
  const key = (zone, name) => (name === "Dust II" ? "dunes" : Object.hasOwn(profiles, zone) ? zone : "imported");
  const rgb = (v) => [(v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
  for (const p of Object.values(profiles)) for (let i = 1; i <= 3; i++) p[i] = rgb(p[i]);
  const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
  const tint = (a, b, k, gain) => a.map((v, i) => v * gain * (1 - k + k * b[i]));
  let atlas;
  function levels() {
    if (atlas) return atlas;
    const n = 256,
      a = new Uint8Array(n * n * 4);
    const smooth = (v) => {
      v = Math.max(0, Math.min(1, v));
      return v * v * (3 - 2 * v);
    };
    const wave = (x, y) => Math.sin(2 * Math.PI * (x + y));
    for (let j = 0; j < n; j++) {
      const v = (j + 0.5) / n,
        y = v * 12,
        row = Math.floor(y),
        dy = y - row;
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n,
          x = u * 8 + 0.5 * (row % 2),
          col = Math.floor(x) % 8,
          dx = x - Math.floor(x);
        const shade = ((Math.imul(col + 417 * row, 2654435761) >>> 16) & 255) / 255;
        const ex = Math.min(dx, 1 - dx) * 1.56,
          ey = Math.min(dy, 1 - dy);
        const edge = Math.min(ex, ey, 0.72 * (ex + ey) - 0.042);
        const wash = 0.49 + 0.21 * wave(2 * u, v) + 0.17 * wave(-u, 3 * v) + 0.1 * wave(5 * u, 4 * v);
        const brush =
          0.5 +
          0.21 * wave(6 * u, 14 * v + 0.15 * wash) +
          0.16 * wave(11 * u, 23 * v) +
          0.085 * wave(29 * u, 61 * v);
        const grout = 1 - smooth((edge - 0.012) / 0.051);
        const bevel = (1 - grout) * (1 - smooth((edge - 0.057) / 0.056)) * (dy < 0.11 || dx < 0.065 ? 1 : -0.5);
        const k = (j * n + i) * 4;
        a[k] = Math.round(174 + 22 * shade + 11 * wash + 6 * brush - 39 * grout + 13 * bevel);
        a[k + 1] = Math.round(255 * wash);
        a[k + 2] = Math.round(255 * brush);
        a[k + 3] = Math.round(255 * grout);
      }
    }
    // Reuse the spare alpha channel for world-space floor occlusion.
    if (typeof IceRush550 !== "undefined") IceRush550.bake(a,n);
    atlas = [{ size: n, data: a }];
    for (let size = n / 2; size >= 1; size >>= 1) {
      const data = new Uint8Array(size * size * 4),
        prev = atlas[atlas.length - 1].data,
        stride = size * 8;
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++)
          for (let c = 0; c < 4; c++) {
            const i = y * stride * 2 + x * 8 + c;
            data[(y * size + x) * 4 + c] =
              (prev[i] + prev[i + 4] + prev[i + stride] + prev[i + stride + 4] + 2) >> 2;
          }
      atlas.push({ size, data });
    }
    return atlas;
  }
  function raw(gl) {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    levels().forEach(({ size, data }, i) =>
      gl.texImage2D(gl.TEXTURE_2D, i, gl.RGBA8, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data),
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const ext = gl.getExtension("EXT_texture_filter_anisotropic");
    if (ext)
      gl.texParameterf(
        gl.TEXTURE_2D,
        ext.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(4, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
      );
  }
  let map;
  function three(T, renderer) {
    if (map) return map;
    const { size, data } = levels()[0];
    map = new T.DataTexture(data, size, size, T.RGBAFormat, T.UnsignedByteType);
    map.name = "Stone and pigment";
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.magFilter = T.LinearFilter;
    map.anisotropy = Math.max(1, Math.min(4, renderer.capabilities.getMaxAnisotropy()));
    map.mipmaps = levels().map(({ data, size }) => ({ data, width: size, height: size }));
    map.generateMipmaps = false;
    map.needsUpdate = true;
    return map;
  }
  const flags = new Float32Array(4);
  let active = "imported",
    visible = 0,
    omitted = 0;
  function grade(th, zone, name, night) {
    active = key(zone, name);
    const enabled = S.palette530 !== false && (zone !== "rise" || S.style529 !== false);
    const [, sun, fill, sky, gain] = profiles[active];
    flags[0] = enabled ? 1 : 0;
    flags[1] = S.vfx533 === false ? 0 : 1;
    flags[2] = S.finish532 === false ? 0 : 1;
    flags[3] =
      S.lod531 !== false && (S.detail522 === "low" || S.detail522 === "medium" || Perf517.step() >= 1) ? 1 : 0;
    visible = omitted = 0;
    if (!enabled) return th;
    const strength = night ? 0.12 : th.indoor ? 0.21 : 0.32;
    return {
      ...th,
      sky: mix(th.sky, sky, strength),
      fog: mix(th.fog, mix(fill, sky, 0.4), strength * 0.66),
      sun: tint(th.sun, sun, 0.41, night ? 1.03 : gain),
      amb: tint(th.amb, fill, 0.38, 1.09),
      ground: tint(th.ground, fill, 0.54, 1.035),
    };
  }
  // Colour baked and lit materials from a saved baseline, never compound changes.
  const records = new WeakMap();
  function dress(scene, asWeapon = false) {
    if (!scene?.traverse) return;
    const id = asWeapon ? "weapon" : active;
    const on = asWeapon ? S.finish532 !== false : !!flags[0];
    const tag = id + (on ? "1" : "0");
    let record = records.get(scene);
    if (record?.tag === tag) return;
    if (!record) {
      const mats = new Set();
      scene.traverse((o) => {
        if (o.isMesh)
          for (const m of Array.isArray(o.material) ? o.material : [o.material])
            if (m?.color && !m.transparent && !m.isShaderMaterial) mats.add(m);
      });
      record = { list: Array.from(mats, (m) => [m, m.color.clone(), m.roughness, m.metalness]) };
      records.set(scene, record);
    }
    record.tag = tag;
    const [, sun, fill] = profiles[active];
    for (const [m, c, r, metal] of record.list) {
      m.color.copy(c);
      if (r != null) m.roughness = r;
      if (metal != null) m.metalness = metal;
      if (!on) continue;
      const l = c.r * 0.24 + c.g * 0.62 + c.b * 0.14;
      const lift = asWeapon ? 0.016 : 0.006;
      const tint = asWeapon ? [0.95, 0.99, 1] : l > 0.34 ? sun : fill;
      const v = (x, i) => Math.max(0, (l + (x - l) * 1.12) * (0.78 + 0.22 * tint[i]) + lift * (1 - l));
      m.color.setRGB(v(c.r, 0), v(c.g, 1), v(c.b, 2));
      if (r != null && !m.roughnessMap)
        m.roughness = asWeapon ? Math.min(0.72, Math.max(0.29, r * 0.84)) : Math.max(0.55, r);
      if (metal != null && !m.metalnessMap && asWeapon) m.metalness = Math.min(0.61, metal + 0.045);
    }
  }
  function count(n, skip) {
    visible += n;
    omitted += skip;
  }
  function report() {
    return {
      profile: flags[0] ? profiles[active][0] : "Original",
      finish: !!flags[2],
      reducedShadows: !!flags[3],
      mips: atlas?.length || 0,
      riseParts: visible,
      partsSkipped: omitted,
    };
  }
  return { levels, raw, three, grade, flags, report, dress, count, key };
})();
