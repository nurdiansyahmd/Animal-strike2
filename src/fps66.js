// Character outfit and arm calibration, shared by the renderer, Studio and server.
// Keep the weapon skin slot independent. Only outfit indexes travel with equipment.
(function (host) {
  if (host.ASFps66) return;
  const animals = ["cow", "chicken", "pig", "horse", "sheep", "monkey", "cat", "fox", "panda", "crocodile"];
  // Forearm, fingers, pattern, trim, width, motif
  const coats = {
    cow: ["#f5ede1", "#594235", "#28232a", "#f0ac55", 1.1, "spots"],
    chicken: ["#fff3d6", "#ffa024", "#d8983b", "#eb5941", 0.91, "feathers"],
    pig: ["#ffb5ac", "#dd8b84", "#ae676a", "#ff969b", 1.05, "freckles"],
    horse: ["#965431", "#673a25", "#391f21", "#f4b474", 1.03, "blaze"],
    sheep: ["#f2e7d9", "#483736", "#afa098", "#93cbe1", 1.15, "wool"],
    monkey: ["#7b4829", "#d39363", "#402824", "#e9cb69", 0.95, "fur"],
    cat: ["#f89b42", "#ffe0b5", "#a44a24", "#ffd066", 0.91, "stripes"],
    fox: ["#ee762b", "#422e2a", "#562d26", "#44d8c3", 0.98, "socks"],
    panda: ["#252636", "#292936", "#e8e6dd", "#85d196", 1.14, "band"],
    crocodile: ["#628645", "#8eaa59", "#2e4928", "#c8e16d", 1.08, "scales"],
  };
  const styles = {
    Standard: { cloth: "#303341", accent: null, tint: [1, 1, 1] },
    Arctic: { cloth: "#afc4d0", accent: "#61dcff", tint: [0.69, 0.88, 1.22] },
    Inferno: { cloth: "#4b2227", accent: "#ff6735", tint: [1.17, 0.58, 0.45] },
    Jade: { cloth: "#164041", accent: "#5bffc1", tint: [0.5, 1.07, 0.82] },
  };
  const skins = Object.keys(styles),
    poses = ["Tactical", "Classic", "Low", "Centered"];
  const ranges = {
    width: [0.7, 1.35, 1],
    length: [0.7, 1.4, 1],
    elbow: [-0.32, 0.32, 0],
    bend: [-0.25, 0.25, 0],
    wrist: [-32, 32, 0],
    right: [-32, 32, 0],
    grip: [-0.12, 0.12, 0],
    curl: [-0.8, 0.8, 0],
    thumb: [-0.8, 0.8, 0],
    index: [-0.8, 0.8, 0],
    middle: [-0.8, 0.8, 0],
    ring: [-0.8, 0.8, 0],
    little: [-0.8, 0.8, 0],
    x: [-0.2, 0.2, 0],
    y: [-0.2, 0.2, 0],
    z: [-0.24, 0.18, 0],
    pitch: [-28, 28, 0],
    yaw: [-28, 28, 0],
    roll: [-40, 40, 0],
    power: [0, 1, 0.55],
    rough: [0.18, 1, 0.68],
    metal: [0, 1, 0],
  };
  const defaults = () => ({
    ...Object.fromEntries(Object.entries(ranges).map(([k, a]) => [k, a[2]])),
    pose: "Tactical",
    fx: "Auto",
    pattern: "Auto",
    custom: false,
    cloth: "#303341",
    accent: "#57dabc",
    pelt: "#c78750",
    sample: "",
    fingertip: "#997255",
  });
  const keys = {
    pose: poses,
    fx: ["Auto", "Off", "Glow", "Embers", "Frost", "Arc"],
    pattern: ["Auto", ...Object.keys(coats)],
  };
  function profile(p) {
    if (!p || typeof p !== "object" || Array.isArray(p)) return null;
    const result = defaults();
    for (const [k, x] of Object.entries(result)) {
      const v = p[k];
      if (v === undefined) continue;
      if (typeof v !== typeof x) return null;
      if (ranges[k] && (!Number.isFinite(v) || v < ranges[k][0] || v > ranges[k][1])) return null;
      if (keys[k] && !keys[k].includes(v)) return null;
      if (["pelt", "cloth", "accent", "fingertip"].includes(k) && !/^#[a-f\d]{6}$/i.test(v)) return null;
      // Cylindrical wrist texture, 64 x 32 RGB, plus a 32 x 8 radius field.
      if (k === "sample" && v !== "" && !(v.length === 8536 && /^[A-Za-z0-9+/]{8534}==$/.test(v))) return null;
      result[k] = v;
    }
    return result;
  }
  function outfits(o) {
    const result = {};
    for (const name of animals) if (skins.includes(o?.[name]) && o[name] !== "Standard") result[name] = o[name];
    return result;
  }
  function pack(o) {
    return animals
      .map((a) => Math.max(0, skins.indexOf(o?.[a])))
      .join("")
      .replace(/0+$/, "");
  }
  function unpack(s) {
    return outfits(Object.fromEntries(animals.map((a, i) => [a, skins[s?.[i]]])));
  }
  function outfit(eq, name) {
    const s = eq?.outfits?.[name];
    return skins.includes(s) ? s : "Standard";
  }
  const tint = (rgb, style) =>
    style === "Standard" ? rgb : rgb.map((v, i) => Math.min(1, v * styles[style].tint[i]));
  function local(name) {
    try {
      return profile(JSON.parse(localStorage.getItem("as66:arms:" + name)));
    } catch {
      return null;
    }
  }
  // Relative hip offsets in metres and radians. Fade fully to the native optic during ADS.
  function pose(p, kind, ads = 0) {
    const k = 1 - Math.min(1, Math.max(0, ads)),
      deg = Math.PI / 180;
    let x = 0,
      y = 0,
      z = 0,
      yaw = 0,
      pitch = 0,
      roll = 0;
    if (p.pose !== "Classic") {
      if (kind === "rifle") {
        x = 0.084;
        y = -0.012;
        z = 0.018;
        yaw = -0.018;
        roll = -0.038;
      }
      if (kind === "pistol") {
        // The trigger hand sits behind and below a short receiver. Keep
        // both wrists visible while the sights return to center during ADS.
        x = 0.03;
        y = 0.029;
        z = -0.125;
        yaw = 0.078;
      }
      if (kind === "knife") {
        x = 0.004;
        y = -0.005;
        z = -0.042;
        yaw = 0.69;
        pitch = 0.065;
        roll = -0.15;
      }
      if (p.pose === "Low") y -= 0.045;
      if (p.pose === "Centered") {
        x -= 0.14;
        y -= 0.018;
      }
    }
    return [
      (x + p.x) * k,
      (y + p.y) * k,
      (z + p.z) * k,
      (yaw + p.yaw * deg) * k,
      (pitch + p.pitch * deg) * k,
      (roll + p.roll * deg) * k,
    ];
  }
  const api = {
    animals,
    coats,
    styles,
    skins,
    poses,
    ranges,
    defaults,
    profile,
    outfits,
    pack,
    unpack,
    outfit,
    tint,
    local,
    pose,
  };
  host.ASFps66 = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
