import * as T from "../vendor/three.module.js";

import { loadAK, assemble, animate, pupil, fold, displayLens } from "./render/ak565.mjs?v=576";
import { makeEnvScene } from "../weapon-sync.mjs?v=576";
const labels = {
  optic: "Optic",
  muzzle: "Muzzle",
  barrel: "Barrel",
  under: "Underbarrel",
  mag: "Magazine",
  stock: "Stock",
  grip: "Rear grip",
  laser: "Laser",
  light: "Light",
  cosmetic: "Finish",
};
const classes = {
  ar: "Assault rifles",
  smg: "SMGs",
  mg: "Machine guns",
  sniper: "Snipers",
  shotgun: "Shotguns",
  pistol: "Pistols",
};
const paths = {
  optic: "M2 7h4v10H2zM6 9h9l6-4v14l-6-4H6M10 9V6h3v3M8 18h7",
  muzzle: "M2 9h6V7h14v10H8v-2H2zM12 10v4m3-4v4m3-4v4",
  barrel: "M2 8h5v8H2zM7 10h10V9h5v6h-5v-1H7M10 10v4",
  under: "M3 5h18v3H3zM9 8l-3 12h6l3-12m-6 4h4m-5 4h4",
  mag: "M5 3h10q-2 9 5 15l-10 3Q4 15 5 3zM8 6q0 7 4 12M11 6q0 6 4 11",
  stock: "M2 6h10l4 3h6v4h-7L4 19H2zM5 9h6l-6 5z",
  grip: "M4 5h16v4l-6 2-3 10H4l4-12H4zM8 14h5m-6 3h5",
  laser: "M2 10h10v5H2zM4 6h6v4m5 2h7m-4-3 2-2m-2 8 2 2",
  light: "M2 10h10l4-3v10l-4-3H2zM19 8l2-2m-2 6h3m-3 4 2 2",
  cosmetic: "M3 4h10l9 9-9 9L3 12zM8 7a2 2 0 1 0 .1 4A2 2 0 0 0 8 7z",
  range: "M12 2v5m0 10v5M2 12h5m10 0h5M12 4a8 8 0 1 1-.01 0M11 12h2",
  reset: "M4 4v6h6M4 10a8 8 0 1 1 1 7",
  spread: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  exit: "M5 5l14 14M5 19 19 5",
  lock: "M4 10h16v11H4zM8 10V7a4 4 0 0 1 8 0v3M12 14v3",
  check: "M4 12l5 5L21 5",
  plus: "M4 12h16M12 4v16",
  minus: "M4 12h16",
  delete: "M3 6h18M9 3h6M6 6l1 15h10l1-15M10 10v7m4-7v7",
  copy: "M4 16V3h11v4M9 8h11v13H9z",
};
const icon = (k) => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[k] + '"/></svg>';
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const effects = {
  acc: "Spread",
  ads: "ADS time",
  hip: "Hip spread",
  range: "Range",
  mag: "Capacity",
  reload: "Reload",
  equip: "Draw time",
  recoil: "Recoil",
  speed: "Speed",
};
const effectText = (entry) =>
  Object.entries(entry[3] || {})
    .map(([key, v]) => effects[key] + " " + (v > 1 ? "+" : "") + Math.round(100 * (v - 1)) + "%")
    .join("  ·  ") || "Cosmetic only";
const offsets = {
  optic: [0, 0.16, 0],
  muzzle: [0, 0, -0.2],
  barrel: [0, 0, -0.1],
  under: [0, -0.12, 0],
  stock: [0, 0, 0.12],
  mag: [0, -0.16, 0],
  grip: [0, -0.08, 0.06],
  light: [0.13, 0.08, 0],
  laser: [-0.13, 0.08, 0],
  cosmetic: [-0.15, 0, 0],
};
const button = (id, txt, title = "") =>
  '<button type="button" data-do="' +
  id +
  '" ' +
  (title ? 'title="' + title + '" aria-label="' + title + '"' : "") +
  ">" +
  txt +
  "</button>";
const group = (id, txt) => '<div class="f-' + id + '">' + txt + "</div>";

export function create(api) {
  const K = api.K,
    d = document.createElement("dialog");
  d.id = "forge556";
  d.setAttribute("aria-label", "Weapon Gunsmith");
  const q = (s) => d.querySelector(s),
    f = (s) => q(".f-" + s);
  const gunOptions = Object.entries(classes)
    .map(
      ([c, name]) =>
        '<optgroup label="' +
        name +
        '">' +
        K.guns
          .filter((k) => K.types[k] === c)
          .map((k) => '<option value="' + k + '">' + api.w[k].name + "</option>")
          .join("") +
        "</optgroup>",
    )
    .join("");
  d.innerHTML =
    '<header><div class="f-mark"><svg viewBox="0 0 34 28"><path d="M0 27 15 1h6L6 27zm11 0 11-20 12 20h-7l-5-9-5 9z"/></svg><div><small>ANIMALSTRIKE</small>Gunsmith</div></div><span class="f-sync"></span>' +
    button("range", icon("range") + "Firing range") +
    button("exit", icon("exit"), "Exit Gunsmith · Esc") +
    "</header>" +
    '<div class="f-work"><aside><label>Weapon<select aria-label="Choose weapon">' +
    gunOptions +
    '</select></label><div class="f-label">Attachments <span></span></div>' +
    group("slots", "") +
    "</aside>" +
    '<section class="f-stage"><canvas aria-label="3D weapon preview"></canvas>' +
    group(
      "info",
      '<small></small><strong></strong><div><b></b><progress max="100"></progress><span></span></div>',
    ) +
    group("showcase",'<div class="f-gem"><span></span>'+button("charge","Charge 0 / 3","Cycle elimination charge level")+'</div><div>'+
      button("spin","Inspect")+button("demo","Reload")+'</div>') +
    group("legend", "Drag to rotate &nbsp; / &nbsp; Scroll to zoom") +
    group(
      "tools",
      button("minus", icon("minus"), "Zoom out") +
        button("plus", icon("plus"), "Zoom in") +
        button("reset", icon("reset"), "Reset camera") +
        button("split", icon("spread") + "Parts") +
        button("aim", icon("range") + "ADS"),
    ) +
    group(
      "targets",
      '<span class="f-score"></span><i></i><small>Move to aim  ·  LMB fire  ·  RMB scope</small><div>' +
        button("aim", "ADS") +
        button("reload", "Reload · R") +
        "<b></b></div>",
    ) +
    group("toast", "") +
    "</section>" +
    '<aside class="f-rail"><div class="f-label"></div>' +
    group("choices", "") +
    group("stats", "") +
    group(
      "actions",
      button("legacy", "Legacy", "Restore original mod system for this weapon") +
        button("equip", "Equip build"),
    ) +
    "</aside></div>" +
    "<footer><small>Presets</small>" +
    group("presets", "") +
    '<input maxlength="24" aria-label="Preset name" placeholder="Preset name">' +
    button("save", "Save") +
    button("copy", icon("copy"), "Duplicate into an empty slot") +
    button("delete", icon("delete"), "Delete selected preset") +
    "</footer>";
  const canvas = q("canvas"),
    stage = f("stage"),
    renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  document.body.append(d);
  renderer.autoClear = false;
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
  const scene = new T.Scene(),
    rig = new T.Group(),
    body = new T.Group(),
    camera = new T.PerspectiveCamera(32, 1, 0.006, 95);
  scene.add(rig);
  rig.add(body);
  const geometries = {
    box: new T.BoxGeometry(),
    pad: characterMeshes523(T).pad,
    cyl: new T.CylinderGeometry(0.5, 0.5, 1, 24),
    glass: new T.CircleGeometry(1, 48),
  };
  const glass = new T.MeshPhysicalMaterial({
    color: 0x9de6ff,
    roughness: 0.11,
    metalness: 0.18,
    transparent: true,
    opacity: 0.17,
    depthWrite: false,
    side: T.DoubleSide,
  });
  scene.add(new T.HemisphereLight(0xddeeff, 0x87879b, 1.35));
  for (const [x, y, z, c, intensity] of [
    [2, 4, 3, 0xffeddb, 3.9],
    [-2, 2, -3, 0x93faff, 6],
    [-3, -0.6, 3, 0xb4d1fe, 1.9],
    [2, -3, -1, 0xffaa71, 2.7],
  ]) {
    const light = new T.DirectionalLight(c, intensity);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const mats = new Map();
  function material(p) {
    const id = p.mat + p.col.join("/");
    if (!mats.has(id)) {
      const [roughness, metalness] = {
        metal: [0.36, 0.61],
        paint: [0.43, 0.36],
        wood: [0.51, 0.04],
        rubber: [0.77, 0.04],
        lit: [0.28, 0.08],
      }[p.mat];
      const color = new T.Color(...p.col).convertSRGBToLinear().multiplyScalar(1.55);
      mats.set(
        id,
        new T.MeshStandardMaterial({ color, roughness, metalness, emissive: p.mat === "lit" ? color : 0 }),
      );
    }
    return mats.get(id);
  }
  let gun,
    mods,
    slot = "optic",
    selected = 0,
    def,
    stats,
    locked,
    zoom = 1,
    pitch = 0.12,
    yaw = 1.31,
    split = false,
    explode = 0,
    drag = null,
    frame = 0,
    dirty = false,
    timer,
    confirmDelete = false;
  let pending = false,
    burst = 0,
    range = false,
    ads = false,
    aimMix = 0,
    fire = false,
    ammo = 0,
    shots = 0,
    hits = 0,
    reloadAt = 0,
    nextShot = 0,
    kick = 0,
    sideKick = 0,
    az = 0,
    el = 0,
    mag = 3, hinge = 0,
    hitAt = 0;
  const w = () => api.w[gun],
    level = () => K.level(api.xp[gun]),
    opt = (s, k) => K.options(gun, s).find((r) => r[0] === k),
    cap = () => Math.max(1, Math.round(w().mag * stats.mag));
  function message(t) {
    clearTimeout(timer);
    f("toast").textContent = t;
    timer = setTimeout(() => (f("toast").textContent = ""), 2400);
  }
  let charge=0,spinAt=0,demoAt=0,paintTimer=0,lastRound=-10000;
  let asset,
    loading = false,
    joints,
    enter = null,
    env,
    reloadMs = 0;
  function loadModel() {
    if (loading) return;
    loading = true;
    loadAK().then((data) => {
      asset = data;
      if (!d.open || gun !== "ak17mk2") return;
      if (!data) {
        message("Using lightweight model");
        refresh();
        return;
      }
      makeModel();
      refresh();
    });
  }
  function makeModel() {
    body.clear();
    def = api.build(gun, mods, 2);
    joints = null;
    scene.environment = null;
    if (def.forge && !asset) loadModel();
    if (def.forge && asset) {
      def = def.forge;
      joints = assemble(asset, body, mods, 2, true, false, K.skins[mods.cosmetic]);
      if (!env) {
        const pm = new T.PMREMGenerator(renderer),
          room = makeEnvScene(T);
        try {
          env = pm.fromScene(room, 0.04);
        } catch (error) {
          console.warn("Preview reflections unavailable", error);
          env = { dispose() {} };
        } finally {
          pm.dispose();
          room.traverse((o) => {
            o.geometry?.dispose();
            o.material?.dispose();
          });
        }
      }
      scene.environment = env?.texture || null;
      scene.environmentIntensity = 0.62;
    } else
      for (const p of def.parts) {
        const m = new T.Mesh(geometries[p.shape], material(p));
        m.scale.set(p.w, p.d, p.l);
        m.rotation.set(p.p, p.yaw, p.r, "YXZ");
        m.userData.part = p;
        body.add(m);
      }
    if (def.optic) {
      const lens = joints ? displayLens(def.optic) : new T.Mesh(geometries.glass, glass),
        [x, y, z] = def.sockets.optic;
      lens.scale.set(def.rad, def.radY || def.rad, 1);
      lens.userData.part = { x, y, z: joints ? z : z - 0.003, slot: "optic", hinged: !!(joints && def.front) };
      body.add(lens);
      if (joints && def.front) {
        const pane = displayLens("dot");
        pane.scale.set(.0196,.01792,1);
        pane.userData.part = { x:0, y, z:def.front[2], slot:"optic", forward:true };
        body.add(pane);
      }
    }
    stats = K.stats(mods);
    mag = K.power(mods.optic);
    hinge = 0;
    q(".f-targets small").textContent = ["flip", "longscope", "variable"].includes(mods.optic)
      ? "Wheel to zoom  ·  LMB fire  ·  RMB scope" : "Move to aim  ·  LMB fire  ·  RMB scope";
    if (range) resetRange();
    request();
  }
  function choose(k, c = api.data.active[k] || {}) {
    enter = null;
    charge=spinAt=demoAt=0;
    gun = k;
    mods = K.clean(k, c);
    q("select").value = k;
    if (gun === "ak17mk2" && !range && zoom === 1) {
      yaw = 1.4;
      pitch = 0.076;
    }
    if (!available(slot).length) slot = K.keys.find((s) => available(s).length);
    makeModel();
    refresh();
  }
  const available = (s) => K.options(gun, s).filter((r) => K.allowed(gun, s, r[0]));
  function refresh() {
    const xp = api.xp[gun] || 0,
      lv = level(),
      full = lv === 30;
    f("info").querySelector("small").textContent =
      classes[K.types[gun]] +
      "   /   " +
      (range ? "Practice" : "Workbench") +
      (gun === "ak17mk2" && !joints ? (asset === null ? " · Basic" : " · Loading 3D…") : "");
    d.dataset.forge = gun === "ak17mk2" ? "ak17" : "standard";
    q('[data-do="legacy"]').textContent = gun === "ak17mk2" ? "Factory reset" : "Legacy";
    q('[data-do="legacy"]').title =
      gun === "ak17mk2" ? "Clear all six slots in preview" : "Restore original mod system for this weapon";
    showControls();
    f("stage").dataset.model = joints ? "GLB" : "";
    q(".f-info strong").textContent = w().name;
    q(".f-info b").textContent = "LV " + lv;
    q("progress").value = full ? 100 : xp % 100;
    q(".f-info span").textContent = full ? "Mastered" : (xp % 100) + " / 100 XP";
    const slots = K.keys.filter((s) => available(s).length);
    // The AK17 finish never occupies a physical attachment socket.
    const mounts = gun === "ak17mk2" ? slots.filter(s=>s!=="cosmetic") : slots;
    q(".f-label span").textContent = mounts.filter(s=>mods[s]).length + " / " + mounts.length;
    f("slots").innerHTML = slots
      .map((s) =>
        button(
          "slot-" + s,
          icon(s) +
            "<span>" +
            (s==="cosmetic"&&gun==="ak17mk2"?"Skin":labels[s]) +
            "<small>" +
            (opt(s, mods[s])?.[1] ||
              (s === "optic" && def.optic === "factory" ? "Factory scope" : s === "optic" && gun === "ak17mk2" ? "Iron Sights" : "Standard")) +
            "</small></span>" +
            (mods[s] ? "<i></i>" : ""),
        ),
      )
      .join("");
    q('[data-do="slot-' + slot + '"]').setAttribute("aria-pressed", "true");
    q(".f-rail .f-label").textContent = slot==="cosmetic"&&gun==="ak17mk2"?"Reactive skins":labels[slot] + " options";
    const ready = api.data.active[gun];
    f("info").dataset.live = ready && K.keys.every((s) => ready[s] === mods[s]) ? "Equipped" : "";
    f("stage").dataset.range = range ? "on" : "off";
    f("choices").innerHTML = [[null, slot === "optic" && gun === "ak17mk2" ? "Iron Sights" : "Standard", 1], ...available(slot)]
      .map((o, index) => {
        const cell = slot === "optic" ? [17,0,1,2,15,16][index]
          : ["optic","muzzle","under","mag","stock"].indexOf(slot)*3 + index-1;
        const finish=K.skins[o[0]];
        const tile = finish ? '<i aria-hidden="true" class="gem575" style="--glow:#'+finish.tint.toString(16).padStart(6,"0")+'"></i>'
          : gun === "ak17mk2" && (index || slot === "optic")
          ? '<i class="forgeTile" aria-hidden="true" style="background-position:' +
            (cell%3)*50 + '% ' + Math.floor(cell/3)*20 + '%"></i>' : "";
        let id = o[0],
          blocked = o[2] > lv,
          sel = (mods[slot] || null) === id;
        return (
          '<button data-part="' +
          (id || "") +
          '" aria-pressed="' +
          sel +
          '">' +
          tile +
          "<span>" +
          o[1] +
          "<small>" +
          (finish?.frost ? "Frost Edition  ·  Arctic mist" : finish ? "Reactive  ·  3 charge levels" : id ? effectText(o) : "Factory configuration") +
          "</small></span>" +
          (blocked ? "<b>" + icon("lock") + " Lv " + o[2] + "</b>" : sel ? icon("check") : "") +
          "</button>"
        );
      })
      .join("");
    locked = Object.keys(mods).some((s) => opt(s, mods[s])[2] > lv);
    for (const action of ["save", "equip", "copy"]) q('[data-do="' + action + '"]').disabled = locked;
    q('[data-do="equip"]').textContent = locked ? "Preview only" : "Equip build";
    const st = w().st;
    let rows = [
      ["Recoil", 100, stats.recoil * 100, "%"],
      ["ADS time", st.adsTime * 1000, st.adsTime * stats.ads * 1000, " ms"],
      ["Spread", 100, stats.acc * 100, "%"],
      ["Hip spread", 100, stats.acc * stats.hip * 100, "%"],
      ["Magazine", w().mag, cap(), "", true],
      ["Reload", w().reload * 100, w().reload * 100 * stats.reload, " s", false, 100],
      ["Move speed", 100, stats.speed * 100, "%", true],
      ["Range", 100, stats.range * 100, "%", true],
      ["Draw time", st.equip * 1000, st.equip * stats.equip * 1000, " ms"],
    ];
    f("stats").innerHTML =
      '<div class="f-label">Build vs. factory</div>' +
      rows
        .map(([n, a, b, u, high = false, div = 1]) => {
          const diff = Math.round(b) - Math.round(a);
          return (
            "<div><span>" +
            n +
            '</span><em class="' +
            (diff === 0 ? "" : diff > 0 === high ? "up" : "down") +
            '">' +
            (diff ? (diff > 0 ? "+" : "") + diff / div : "") +
            "</em><b>" +
            Math.round(b) / div +
            u +
            "</b></div>"
          );
        })
        .join("");
    presets();
  }
  function presets() {
    f("presets").innerHTML = api.data.presets
      .map((p, i) => button("kit-" + i, "<b>0" + (i + 1) + "</b><span>" + (p?.name || "Empty") + "</span>"))
      .join("");
    q('[data-do="kit-' + selected + '"]').setAttribute("aria-pressed", "true");
    q('[data-do="delete"]').disabled = !api.data.presets[selected];
    confirmDelete = false;
    q('[data-do="delete"]').innerHTML = icon("delete");
  }
  // Separate practice scene. No match state, network events or XP are generated here.
  const gallery = new T.Scene(),
    view = new T.PerspectiveCamera(62, 1, 0.02, 90),
    ray = new T.Raycaster(),
    targets = [],
    marks = [];
  gallery.background = new T.Color(0x223846);
  gallery.fog = new T.FogExp2(0x244052, 0.018);
  const flat = new Map();
  function tile(shape, x, y, z, sx, sy, sz, c) {
    if (!flat.has(c)) flat.set(c, new T.MeshBasicMaterial({ color: c }));
    const mesh = new T.Mesh(geometries[shape], flat.get(c));
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    gallery.add(mesh);
    return mesh;
  }
  tile("box", 0, -0.1, -15, 32, 0.2, 42, 0x16232d);
  tile("box", 0, 7, -15, 32, 0.2, 42, 0x152835);
  for (let x = -12; x <= 12; x += 4) {
    tile("box", x, 0, -15, 0.037, 0.016, 39, 0x597283);
    tile("box", x, 6.85, -15, 0.09, 0.04, 39, 0xc1f6f7);
  }
  for (let i = 0; i < 9; i++) {
    tile("box", 0, 0, -i * 4, 32, 0.01, 0.044, 0x395364);
    for (const s of [-1, 1]) {
      tile("box", 12 * s, 3, -i * 4, 0.5, 8, 4, 0x293f51);
      tile("box", 11.6 * s, 3, -i * 4, 0.34, 8, 0.3, 0x466677);
      tile("box", 11.37 * s, 3, -i * 4, 0.22, 2, 0.22, 0x6ce1d2);
    }
  }
  for (const [x, y, dist] of [
    [-3.25, 1.55, 9],
    [0, 1.62, 16],
    [9.65, 2.66, 26],
  ]) {
    tile("box", x, y / 2, -dist - 0.2, 0.14, y, 0.2, 0x9bb1be);
    tile("box", x, 0.1, -dist, 0.95, 0.2, 1, 0x546776);
    let n = 0;
    for (const c of [0x11202f, 0xd0e1e5, 0x293f4a, 0xd0e1e5, 0xef644d]) {
      const m = tile("glass", x, y, -dist + n * 0.008, 0.82 - n * 0.166, 0.82 - n * 0.166, 1, c);
      if (!n) targets.push(m);
      n++;
    }
  }
  for (let i = 0; i < 36; i++) {
    const hole = tile("glass", 0, 0, 0, 0.037, 0.037, 1, 0x0a1016);
    hole.visible = false;
    marks.push(hole);
  }
  gallery.updateMatrixWorld(true);
  function resetRange() {
    shots = hits = reloadAt = nextShot = kick = sideKick = az = el = aimMix = hitAt = 0;
    ammo = cap();
    pending = false;
    burst = 0;
    fire = false;
    marks.forEach((m) => (m.visible = false));
  }
  function mode(on, scope = false) {
    message("");
    spinAt=demoAt=0;
    range = on;
    ads = scope;
    drag = null;
    d.classList.toggle("practice", on);
    q('[data-do="range"]').innerHTML = on ? "Back to bench" : icon("range") + "Firing range";
    resetRange();
    refresh();
    request();
  }
  function reload() {
    if (reloadAt || ammo === cap()) return;
    const st = w().st;
    const time = st.shell ? st.shell[0] + st.shell[1] * (cap() - ammo) : ammo ? st.tactical : st.reload;
    reloadMs = 1000 * stats.reload * time;
    reloadAt = performance.now() + reloadMs;
    fire = false;
    pending = false;
    burst = 0;
    api.play("reload");
    request();
  }
  function shot(now) {
    if (reloadAt || now < nextShot) return;
    if (!ammo) {
      reload();
      return;
    }
    const st = w().st;
    lastRound=now;
    ammo--;
    shots++;
    nextShot = now + 60000 / Math.max(1, st.rpm);
    api.play(mods.muzzle === "sil" ? "sil" : w().snd);
    if (st.mode === "burst") {
      if (!burst) burst = st.burst[0];
      if (!--burst) nextShot = now + st.burst[1] * 1000;
    }
    const s =
      (w().scope
        ? T.MathUtils.lerp(st.hip, st.base, aimMix)
        : st.base * T.MathUtils.lerp(1, st.ads, aimMix)) *
      stats.acc *
      (aimMix < 0.5 ? stats.hip : 1);
    const v = Math.tan((view.fov * Math.PI) / 360);
    ray.setFromCamera(
      { x: ((Math.random() * 2 - 1) * s) / v / view.aspect, y: ((Math.random() * 2 - 1) * s) / v },
      view,
    );
    const hit = ray.intersectObjects(targets, false)[0];
    if (hit) {
      hits++;
      hitAt = now + 135;
      const hole = marks[hits % marks.length];
      hole.position.copy(hit.point);
      hole.position.z += 0.06;
      hole.visible = true;
    }
    kick = Math.min(0.12, kick + (st.v || 0.022) * stats.recoil);
    sideKick += (Math.random() - 0.5) * (st.h || 0.01) * stats.recoil;
  }
  function request() {
    dirty = true;
    if (d.open && !frame) frame = requestAnimationFrame(render);
  }
  let last = 0;
  function showControls(){
    const skin=K.skins[mods?.cosmetic];
    f("showcase").hidden=!joints||range;
    f("gem").hidden=!skin;
    f("stage").classList.toggle("frost576",!!skin?.frost);
    if(skin){
      f("gem").querySelector("span").textContent=skin.name;
      f("showcase").style.setProperty("--glow","#"+skin.tint.toString(16).padStart(6,"0"));
      q('[data-do="charge"]').textContent="Charge  "+charge+" / 3";
    }
    for(const [key,value] of [["spin",spinAt],["demo",demoAt]])
      q('[data-do="'+key+'"]').setAttribute("aria-pressed",String(!!value));
  }
  function render(t) {
    frame = 0;
    if (!d.open) return;
    const dt = clamp((t - last) / 1000, 0, 0.06);
    last = t;
    const width = stage.clientWidth,
      height = stage.clientHeight;
    if (!width || !height) return;
    if (canvas.clientWidth !== width || canvas.clientHeight !== height || dirty) {
      if (
        Math.abs(canvas.width - width * renderer.getPixelRatio()) > 1 ||
        Math.abs(canvas.height - height * renderer.getPixelRatio()) > 1
      )
        renderer.setSize(width, height, false);
      camera.aspect = view.aspect = width / height;
      dirty = false;
    }
    renderer.clear();
    const target = split && !range ? 1 : 0;
    explode = T.MathUtils.damp(explode, target, 15, dt);
    if (Math.abs(explode - target) < 0.003) explode = target;
    else request();
    if (range) {
      if (reloadAt && t >= reloadAt) {
        ammo = cap();
        reloadAt = 0;
      }
      aimMix = clamp(
        aimMix + ((ads && !reloadAt ? 1 : -1) * dt) / Math.max(0.06, stats.ads * w().st.adsTime),
        0,
        1,
      );
      kick *= Math.exp(-dt * 10);
      sideKick *= Math.exp(-dt * 9);
      const power = ["variable", "flip", "longscope"].includes(mods.optic) ? mag : opt("optic", mods.optic)?.[4] || (joints ? 1 : w().st.zoom[0] || 1.12);
      view.fov = (360 / Math.PI) * Math.atan(Math.tan((62 * Math.PI) / 360) / (1 + (power - 1) * aimMix));
      view.updateProjectionMatrix();
      view.position.set(0, 1.62, 0);
      view.rotation.set(el + kick, az + sideKick, 0, "YXZ");
      view.updateMatrixWorld();
      if (fire || pending || burst) {
        shot(t);
        pending = false;
        if (w().st.mode !== "auto") fire = false;
      }
      renderer.render(gallery, view);
      renderer.clearDepth();
      f("score").textContent =
        "Practice    /    " +
        hits +
        " hits  ·  " +
        shots +
        " shots    /    " +
        (shots ? Math.round((hits / shots) * 100) : 0) +
        "%" +
        (ads ? "    /    " + Number(power.toFixed(1)) + "×" : "");
      q(".f-targets b").textContent = reloadAt ? "Reloading…" : ammo + " / " + cap();
      const reticle = q(".f-targets i");
      reticle.dataset.kind = aimMix > .8 ? (def.optic === "flip" && mag === 1 ? "dot" : def.optic || (joints ? "iron" : "")) : "";
      reticle.classList.toggle("hit", t < hitAt);
      q('.f-targets [data-do="aim"]').setAttribute("aria-pressed", String(ads));
      camera.fov = 61;
      camera.position.z = 0;
      rig.rotation.set(reloadAt ? 0.38 : kick * 0.46, 0, reloadAt ? 0.46 : 0);
      body.position.set(
        (1 - aimMix) * 0.16,
        -0.153 + (def.optic ? 0.153 - def.sockets.optic[1] : 0.049) * aimMix,
        -0.37 + 0.195 * aimMix + kick * 0.3,
      );
      if (fire || burst || reloadAt || t < hitAt + 80 || kick > 0.00005 || aimMix !== Number(ads)) request();
    } else {
      camera.fov = 32;
      camera.position.z =
        Math.max(
          def.pistol ? 0.83 : 1.06,
          (def.muzzle + (def.pistol ? 0.095 : 0.44) + explode * 0.38) / (0.57 * camera.aspect * 0.84),
        ) / zoom;
      if (joints)
        camera.position.z =
          Math.max(0.91, (def.muzzle + 0.31 + explode * 0.41) / (0.57 * camera.aspect * 0.857)) / zoom;
      rig.rotation.set(pitch, yaw, joints ? 0.023 : 0.045, "YXZ");
      body.position.set(
        0,
        joints ? 0.052 : 0.035,
        (def.muzzle - (joints ? 0.292 : def.pistol ? 0.03 : 0.37)) / 2,
      );
    }
    const attach = enter && !range ? Math.max(0, 1 - (t - enter.t) / 300) : 0;
    if (attach > 0) request();
    else enter = null;
    if (joints) {
      const spin=spinAt?clamp((t-spinAt)/3250,0,1):0;
      const demo=demoAt?clamp((t-demoAt)/(1000*w().st.reload*stats.reload),0,1):0;
      const progress = range && reloadAt ? clamp(1 - (reloadAt - t) / reloadMs, 0, 1) : demo;
      const dry=!range||!ammo, recoil=range?kick*11:0;
      const motion=K.motion(progress,dry,mods.mag,recoil);
      if(!range&&spinAt){
        const turn=K.ease(0,.48,spin)+K.ease(.54,1,spin);
        rig.rotation.y+=Math.PI*turn;
        rig.rotation.x+=.4*Math.sin(spin*Math.PI*2);
        rig.rotation.z+=.16*Math.sin(spin*Math.PI);
      }
      if(!range&&demoAt)body.position.y+=.102*Math.sin(Math.PI*demo);
      animate(asset,joints,progress,dry,recoil,{time:t*.001,animated:true,aim576:range?aimMix:0,vapor576:api.vapor576,
        inspect:spinAt?spin*3.25:-1,fire:recoil,progress,motion,level:range?Math.min(3,hits):charge,
        heat:range?clamp(1-(t-lastRound)/1200,0,1):0});
      if(demo>=1||spin>=1){demoAt=spinAt=0;showControls();request();}
      else if(demoAt||spinAt)request();
      else if(K.skins[mods.cosmetic]&&!paintTimer&&!document.hidden){
        // Only the idle showcase runs on a slow clock. Pointer and range input draw immediately.
        paintTimer=setTimeout(()=>{paintTimer=0;request();},range?65:48);
      }
      if (range && !def.optic) body.position.y += (.104 - def.sockets.optic[1]) * aimMix;
      const goal = def.front && mag === 1 ? 1 : 0;
      hinge = clamp(hinge + Math.sign(goal-hinge) * dt / .16, 0, 1);
      if (hinge !== goal) request();
      pupil(joints, def.optic, range ? aimMix*(1-hinge) : 0, body.position.z);
    }
    for (const m of body.children) {
      const p = m.userData.part,
        off = offsets[p.slot];
      if (!joints || m.userData.part.joint === undefined) m.position.set(p.x, p.y, p.z);
      else if (!["trigger", "bolt", "mag"].includes(p.joint)) m.position.set(0, 0, 0);
      if (p.joint === "magnifier" || p.hinged) {
        fold(m,hinge);
        if (p.hinged) {
          m.position.x -= Math.sin(m.rotation.z)*p.y;
          m.position.y += Math.cos(m.rotation.z)*p.y;
          m.position.z = p.z;
        }
      }
      if (p.forward) m.visible = !range || hinge > .5;
      if (enter && p.slot === enter.s && off)
        m.position.addScaledVector({ x: off[0], y: off[1], z: off[2] }, attach ** 3);
      if (p.bar !== undefined) m.visible = api.litSegment(p, range ? hits : 0);
      if (explode && off) m.position.addScaledVector({ x: off[0], y: off[1], z: off[2] }, explode);
      if (!joints && p.joint === "flip") m.position.x += mag === 1 ? .067 : 0;
      if (!joints && p.bore) m.visible = !range || aimMix < .88 || (def.front && mag === 1);
      if (!joints && def.front && m.material === glass && mag === 1) {
        m.position.z = def.front[2];
        m.scale.set(.0196,.01792,1);
      } else if (!joints && m.material === glass) m.scale.set(def.rad,def.rad,1);
      if (!joints && range && p.joint === "mag" && reloadAt) m.position.y -= 0.1;
      if (!joints && range && ["slide", "bolt", "pump"].includes(p.joint)) m.position.z += kick;
    }
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  function resetView() {
    demoAt=spinAt=0;showControls();
    pitch = 0.12;
    yaw = gun === "ak17mk2" ? 1.4 : 1.31;
    zoom = 1;
    split = false;
    q('[data-do="split"]').setAttribute("aria-pressed", "false");
    request();
  }
  const current = () => ({ gun, mods: { ...mods }, name: q("input").value.trim() || w().name });
  d.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    if (b.hasAttribute("data-part")) {
      if (b.dataset.part) mods[slot] = b.dataset.part;
      else delete mods[slot];
      enter = { s: slot, t: performance.now() };
      const y = f("choices").scrollTop;
      makeModel();
      refresh();
      f("choices").scrollTop = y;
      if (locked) message("Locked parts can be tested in the firing range");
      return;
    }
    const [cmd, val] = b.dataset.do.split("-");
    if (cmd === "copy" && api.data.presets[selected] && !q("input").value)
      q("input").value = api.data.presets[selected].name;
    if (cmd !== "delete" && confirmDelete) presets();
    switch (cmd) {
      case "exit":
        close();
        break;
      case "range":
        mode(!range);
        break;
      case "aim":
        if (!range) mode(true, true);
        else {
          ads = !ads;
          request();
        }
        break;
      case "reload":
        reload();
        break;
      case "plus":
      case "minus":
        zoom = clamp(zoom * (cmd === "plus" ? 1.14 : 1 / 1.14), 0.56, 2.3);
        request();
        break;
      case "reset":
        resetView();
        break;
      case "charge":
        charge=(charge+1)%4;showControls();request();break;
      case "spin":
      case "demo": {
        const running=cmd==="spin"?spinAt:demoAt;
        resetView();
        if(!running){
          if(cmd==="spin")spinAt=performance.now();
          else demoAt=performance.now();
        }
        showControls();request();break;
      }
      case "split":
        demoAt=spinAt=0;showControls();
        split = !split;
        b.setAttribute("aria-pressed", String(split));
        request();
        break;
      case "slot":
        slot = val;
        refresh();
        f("choices").scrollTop = 0;
        break;
      case "legacy":
        if (gun === "ak17mk2") {
          choose(gun, {});
          message("Factory preview · Equip build to apply");
          break;
        }
        if (api.change(cmd, selected, { gun })) {
          choose(gun);
          message("Original mods restored");
        }
        break;
      case "equip":
        if (api.change(cmd, selected, current())) {
          refresh();
          message(w().name + " equipped · " + (K.types[gun] === "pistol" ? "Secondary" : "Primary"));
        } else message("Build unavailable");
        break;
      case "kit": {
        selected = Number(val);
        const p = api.data.presets[selected];
        q("input").value = p?.name || "";
        if (p) {
          resetView();
          choose(p.gun, p.mods);
          message("Previewing " + p.name + " · Equip to use");
        } else presets();
        break;
      }
      case "save":
      case "copy": {
        const dest = cmd === "copy" ? api.data.presets.findIndex((p) => !p) : selected;
        if (dest < 0) {
          message("All five preset slots are in use");
          break;
        }
        const p = current();
        if (cmd === "copy") p.name = p.name.slice(0, 19) + " copy";
        if (api.change("save", dest, p)) {
          selected = dest;
          q("input").value = api.data.presets[dest].name;
          presets();
          message("Preset " + (dest + 1) + " saved");
        }
        break;
      }
      case "delete":
        if (!confirmDelete) {
          confirmDelete = true;
          b.textContent = "Confirm";
          break;
        }
        if (api.change("delete", selected)) {
          q("input").value = "";
          presets();
          message("Preset deleted");
        }
        break;
    }
  };
  q("select").onchange = (e) => {
    const free = api.data.presets.findIndex((p) => !p);
    if (free >= 0) {
      selected = free;
      q("input").value = "";
    }
    resetView();
    choose(e.target.value);
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    if (range) {
      if (e.button === 2) ads = !ads;
      else if (e.button === 0) {
        pending = true;
        fire = true;
      }
    } else drag = [e.clientX, e.clientY];
    request();
  };
  canvas.onpointermove = (e) => {
    if (range) {
      const r = canvas.getBoundingClientRect();
      az = (0.5 - (e.clientX - r.left) / r.width) * 1.18;
      el = (0.5 - (e.clientY - r.top) / r.height) * 0.54;
    } else if (drag) {
      yaw += (e.clientX - drag[0]) * 0.011;
      pitch = clamp(pitch + (e.clientY - drag[1]) * 0.01, -1.35, 1.35);
      drag = [e.clientX, e.clientY];
    } else return;
    request();
  };
  const release = () => {
    drag = null;
    fire = false;
  };
  canvas.onlostpointercapture = canvas.onpointercancel = canvas.onpointerup = release;
  window.addEventListener("blur", () => {
    release();
    burst = 0;
    pending = false;
  });
  canvas.onwheel = (e) => {
    e.preventDefault();
    if (range && ["variable", "flip", "longscope"].includes(mods.optic))
      mag = K.scrollPower(mods.optic, mag, e.deltaY);
    if (!range) zoom = clamp(zoom * Math.exp(-e.deltaY * 0.001), 0.56, 2.3);
    request();
  };
  function key(e) {
    if (e.code === "Escape") {
      e.preventDefault();
      if (range) mode(false);
      else close();
    }
    if (range && e.code === "KeyR" && !e.repeat) reload();
  }
  function close() {
    release();
    clearTimeout(paintTimer);paintTimer=demoAt=spinAt=0;
    cancelAnimationFrame(frame);
    frame = 0;
    d.close();
    body.clear();
    renderer.renderLists.dispose();
    scene.environment = null;
    env?.dispose();
    env = null;
    joints = null;
  }
  document.addEventListener("visibilitychange",()=>{if(d.open&&!document.hidden)request();});
  function status(t) {
    f("sync").textContent = t;
  }
  function open(k) {
    selected = Math.max(
      0,
      api.data.presets.findIndex((p) => !p),
    );
    q("input").value = api.data.presets[selected]?.name || "";
    status(api.sync);
    message("");
    d.showModal();
    resetView();
    choose(k);
    mode(false);
  }
  new ResizeObserver(request).observe(stage);
  d.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  return { open, close, key, status, active: () => d.open };
}
