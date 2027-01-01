import { extract66 } from "/training/extract66.mjs";
import { camera65 } from "/training/camera.mjs";
import * as T from "three";
import { TransformControls } from "/training/lib/add.mjs";
import { v, group, rad } from "/training/art.mjs";
import {
  defaults,
  trx,
  config,
  animate,
  values,
  apply,
  surface,
  equip,
  clips579,
  resetPose,
} from "/training/actors.mjs";
const clamp = T.MathUtils.clamp,
  copy = structuredClone;
const tabs = ["Model", "Rig", "Animation", "Physics", "Camera", "FPS Arms", "Materials", "Hitbox", "Presets"];
const trNames = { "@object": "Character", "@gun": "Weapon", "@arms": "FPS arms", "@camera": "FPS camera" };
const suffix = (id) => trNames[id] || id;
const clean = (s) =>
  String(s)
    .replace(/[^a-z0-9 _.-]/gi, "")
    .slice(0, 42) || "Actor";
function save(data, name, type) {
  const link = document.createElement("a"),
    url = URL.createObjectURL(new Blob([data], { type }));
  link.download = name;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}
// A model cache is opt-in and never included in server requests.
async function modelCache(action, key, file) {
  const db = await new Promise((ok, no) => {
    const req = indexedDB.open("as64-characters", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("files");
    req.onsuccess = () => ok(req.result);
    req.onerror = () => no(req.error);
  });
  try {
    return await new Promise((ok, no) => {
      const tx = db.transaction("files", file || action === "delete" ? "readwrite" : "readonly");
      const store = tx.objectStore("files");
      const req = file ? store.put(file, key) : action === "list" ? store.getAllKeys() : store[action](key);
      tx.oncomplete = () => ok(req.result);
      tx.onabort = () => no(tx.error);
    });
  } finally {
    db.close();
  }
}
export function init(g, rig) {
  const { $, esc, options, note, scene, tp, api } = g,
    el = $("tpp");
  const overlay = group(),
    handles = group(),
    basis = group(),
    proxy = new T.Object3D(),
    ghost = new T.Mesh(
      new T.SphereGeometry(1, 16, 10),
      new T.MeshBasicMaterial({ color: 0xfc9a47, wireframe: true, transparent: true, opacity: 0.6 }),
    );
  basis.matrixAutoUpdate = false;
  basis.add(proxy);
  overlay.add(basis, handles, ghost);
  scene.add(overlay);
  g.overlay = overlay;
  const gizmo = new TransformControls(tp, el);
  g.gizmo = gizmo;
  gizmo.setSize(0.65);
  gizmo.setSpace("local");
  overlay.add(gizmo.getHelper());
  let tab = "Animation",
    target = "HandL",
    mode = "translate",
    showRig = true,
    chainType = "brush",
    brush = false,
    showWeight = false,
    boneMarker = false,
    link = true,
    autokey = false,
    history = [],
    future = [],
    change = null,
    pname = "Fox",
    brushSize = 0.085,
    strength = 0.28,
    neg = false,
    chain = "Tail",
    count = 6,
    pointA = [0, 0.89, 0.1],
    pointB = [-0.42, 0.5, 0.44],
    place = null,
    mirror = true,
    frameCache = -1,
    dragKey = null,
    source = "Pelvis",
    db = [],
    busy = false,
    orbitDirty = false;
  let cachedFiles = [],
    recentActor = null,
    returnState = null;
  async function readLocal() {
    cachedFiles = await modelCache("list");
    if (tab === "Presets") ui();
  }
  function cacheUI(a) {
    return section(
      "Model files · this browser",
      small("Save the original file here, then load a matching preset for edits."),
      row(
        a.file
          ? button("Keep file", async () => {
              await modelCache("put", a.name, a.file);
              note("Saved to this browser");
              await readLocal();
            })
          : "",
        button("List files", readLocal),
      ),
      ...cachedFiles.map((name) =>
        row(
          button(name, async () => importModel(await modelCache("get", name))),
          button("×", async () => {
            if (confirm("Remove cached copy of " + name + "?")) {
              await modelCache("delete", name);
              await readLocal();
            }
          }),
        ),
      ),
    );
  }
  const get = () => g.a,
    C = () => get().c,
    frame = () => Math.round(g.time * 30),
    frames = () => Math.max(1, Math.ceil(g.duration() * 30)),
    clip = () => g.clip;
  const marker = () => (boneMarker ? get().markers?.find((x) => x.name === target) : null);
  const touched = () => {
    if (!g.edit) return;
    surface(get());
    if (tab === "Hitbox") g.rebuildHit();
    if (!busy) draft();
  };
  const snapshot = () => JSON.stringify({ config: C(), markers: get().markers });
  function push(str = snapshot()) {
    if (history.at(-1) !== str) {
      history.push(str);
      if (history.length > 60) history.shift();
    }
    future = [];
  }
  function revert(from, to) {
    if (!from.length) return;
    to.push(snapshot());
    const t = JSON.parse(from.pop());
    get().c = t.config;
    get().markers = t.markers;
    touched();
    ui();
  }
  const data = () => ({
    version: 64,
    character: get().name,
    config: C(),
    markers: get().markers,
    generated: !!get().generated,
    paint: get().paint || {},
    retarget: !!get().retarget,
    weapon: g.weapon,
    clip: g.clip,
  });
  const local = () => "as64:local:" + get().name + ":" + pname;
  function draft() {
    try {
      localStorage.setItem("as64:draft:" + get().name, JSON.stringify(data()));
    } catch {
      note("Draft exceeds browser quota. Export JSON.");
    }
  }
  async function load(d) {
    if (!d || d.version !== 64 || !d.config || d.character !== get().name)
      throw Error("Select or import the matching character first");
    const a = get();
    if (a.imported && d.markers) {
      if (
        !Array.isArray(d.markers) ||
        d.markers.length > 100 ||
        d.markers.some(
          (m) =>
            !m ||
            !/^\w+$/.test(m.name) ||
            !Array.isArray(m.p) ||
            m.p.length !== 3 ||
            m.p.some((n) => !Number.isFinite(n)),
        )
      )
        throw Error("Invalid markers");
      if (d.generated) rig.generate(a, g, d.markers);
      else a.markers = d.markers;
    }
    if (d.paint && Object.keys(d.paint).length) rig.restorePaint(a, d.paint);
    a.c = config(d.config);
    a.retarget = !!d.retarget;
    g.rebuildHit();
    g.arm(d.weapon);
    g.setClip(Object.hasOwn(clips579, d.clip) ? d.clip : "Idle");
    history = [];
    future = [];
    touched();
    ui();
    note("Preset loaded");
  }
  function getTransform() {
    if (marker()) return { ...trx(), p: marker().p };
    return values(C(), clip(), target, g.time * 30) || trx();
  }
  function write(t, key = autokey) {
    t = { p: [...t.p], r: [...t.r], s: [...t.s] };
    if (target === "@object" && !camera65.validScale(t.s)) {
      note("Scale must be positive on every axis.");
      return;
    }
    if (target === "@camera") {
      t.s = [1, 1, 1];
      t.p = t.p.map((v) => clamp(v, -10, 10));
    }
    if (marker()) {
      marker().p = t.p;
      if (mirror && /[LR]$/.test(target)) {
        const mate = get().markers.find(
          (o) => o.name === target.slice(0, -1) + (target.endsWith("L") ? "R" : "L"),
        );
        if (mate) mate.p = [-t.p[0], t.p[1], t.p[2]];
      }
    } else if (key || C().keys[clip()]?.[target]?.length) {
      const set = (C().keys[clip()] ??= {}),
        list = (set[target] ??= []),
        f = frame();
      set[target] = list
        .filter((k) => k.frame !== f)
        .concat([{ frame: f, ...t }])
        .sort((a, b) => a.frame - b.frame);
    } else if (target.startsWith("@")) C()[target.slice(1)] = t;
    else C().offsets[target] = t;
    frameCache = -1;
  }
  function keyframe(remove = false) {
    if (marker()) return;
    push();
    g.playing = false;
    if (remove) {
      let set = C().keys[clip()];
      if (set?.[target]) set[target] = set[target].filter((k) => k.frame !== frame());
    } else write(getTransform(), true);
    touched();
    timeline();
    drawTimeline();
    note((remove ? "Removed" : "Keyed") + " · " + suffix(target) + " / " + frame());
  }
  function select(k) {
    target = k;
    g.playing = false;
    if (k === "@camera" && mode === "scale") {
      mode = "translate";
      gizmo.setMode(mode);
    }
    if (showWeight) rig.colors(get(), get().bones[k], true);
    ui();
  }
  function choose(name) {
    clearMode();
    let a = g.actors.find((a) => a.name === name);
    history = [];
    future = [];
    target = "@object";
    pname = clean(a.name);
    g.choose(a);
    switchTab("Model");
  }
  function clearMode() {
    gizmo.detach();
    g.rigMode = false;
    brush = showWeight = boneMarker = g.painting = false;
    place = null;
    g.showBoxes = false;
    rig.colors(get(), null, false);
    g.reset();
  }
  function switchTab(t) {
    clearMode();
    if (tab === "Camera" && t !== "Camera") {
      showRig = priorRig;
      plate.hidden = true;
      lensHelper.visible = false;
      if (target === "@camera" && t !== "Animation") target = "@object";
    }
    if (tab !== "Camera" && t === "Camera") {
      priorRig = showRig;
      showRig = false;
    }
    g.checkArms = false;
    if (tab === "FPS Arms" && t !== "FPS Arms" && target === "@arms") target = "@object";
    tab = t;
    if (tab === "FPS Arms") {
      g.layout = "FPS";
      showRig = false;
      target = "@arms";
      g.playing = false;
      mode = "translate";
      gizmo.setMode(mode);
    }
    if (tab === "Rig") {
      g.playing = false;
      g.rigMode = true;
      showRig = true;
      boneMarker = !!get().imported && !Object.keys(get().bones).length;
      if (boneMarker) target = "Pelvis";
    }
    if (tab === "Physics") {
      showRig = true;
      g.playing = true;
    }
    if (tab === "Hitbox") g.showBoxes = true;
    if (tab === "Model") target = "@object";
    if (tab === "Presets") g.playing = false;
    if (tab === "Camera") {
      target = "@camera";
      g.playing = false;
      g.layout = "Split";
      mode = "translate";
      gizmo.setMode(mode);
      get().lensState = {};
      get().transition = 0;
    }
    if (tab === "Animation" && !target.startsWith("@") && !get().bones[target]) target = "@object";
    if (["Rig", "Physics", "Hitbox", "Materials"].includes(tab) && g.layout === "FPS") g.layout = "TPP";
    g.layout === "TPP" && tab === "Camera" && (g.layout = "Split");
    g.rebuildHit();
    g.layoutFn?.();
    ui();
  }
  function leave(test = false) {
    plate.hidden = true;
    recentActor = get();
    returnState = { clip: g.clip, time: g.time, playing: g.playing };

    clearMode();
    overlay.visible = false;
    g.studioTick = null;
    g.refresh = () => {};
    g.refreshOrbit = null;
    g.selecting = false;
    g.range("Range", test);
  }
  function start() {
    if (recentActor && recentActor !== get()) {
      history = [];
      future = [];
      target = "@object";
      tab = "Model";
    } else if (returnState) {
      g.setClip(returnState.clip, returnState.playing);
      g.time = returnState.time;
      get().transition = 0;
    }

    overlay.visible = true;
    g.studioTick = update;
    g.refresh = ui;
    g.refreshOrbit = () => {
      orbitDirty = true;
    };
    pname = clean(get().name);
    switchTab(tab);
    note("Studio · " + g.user.editor + " / " + g.user.db);
  }
  // Renderer helpers are isolated from the character hierarchy and GLB export.
  const lineGeo = new T.BufferGeometry(),
    buffer = new Float32Array(6 * 1024);
  lineGeo.setAttribute("position", new T.BufferAttribute(buffer, 3));
  const lines = new T.LineSegments(
    lineGeo,
    new T.LineBasicMaterial({ color: 0x61ffdb, depthTest: false, transparent: true, opacity: 0.8 }),
  );
  lines.frustumCulled = false;
  lines.renderOrder = 21;
  overlay.add(lines);
  const unit = new T.SphereGeometry(0.019, 8, 6),
    selected = new T.MeshBasicMaterial({ color: 0xff9438, depthTest: false, transparent: true }),
    normal = new T.MeshBasicMaterial({ color: 0x68ffde, depthTest: false, transparent: true });
  const dots = [];
  // TPP-only overlay. The near symbol is selectable, the far rectangle
  // shows the actual vertical field of view and the live FPS pane's aspect.
  const lensHelper = group(),
    lensBody = new T.Mesh(
      new T.BoxGeometry(0.042, 0.029, 0.038),
      new T.MeshBasicMaterial({ color: 0xffac42, depthTest: false, depthWrite: false }),
    );
  lensBody.position.z = 0.019;
  lensBody.renderOrder = 35;
  const glass = new T.Mesh(new T.CylinderGeometry(0.018, 0.012, 0.026, 16), lensBody.material);
  glass.rotation.x = -Math.PI / 2;
  glass.position.z = -0.013;
  glass.renderOrder = 35;
  const cage = new T.BufferGeometry();
  const attr = new T.BufferAttribute(new Float32Array(12 * 6), 3);
  cage.setAttribute("position", attr);
  const cone = new T.LineSegments(
    cage,
    new T.LineBasicMaterial({
      color: 0xffbc54,
      transparent: true,
      opacity: 0.88,
      depthTest: false,
      depthWrite: false,
    }),
  );
  cone.renderOrder = 34;
  cone.frustumCulled = false;
  lensHelper.add(lensBody, glass, cone);
  overlay.add(lensHelper);
  const plate = document.createElement("output");
  plate.id = "lensHeight";
  plate.hidden = true;
  el.append(plate);
  let showLens = true,
    priorRig = false;
  function displayLens() {
    const yes = g.edit && (tab === "Camera" || target === "@camera") && g.lens;
    lensHelper.visible = !!yes && showLens;
    plate.hidden = !yes;
    if (!yes) return;
    const l = g.lens;
    const size = l.height.toFixed(3) + " m",
      msg = l.clipped ? "Wall limit" : l.source;
    plate.textContent = "FPS   •   " + size;
    plate.classList.toggle("limited", l.clipped);
    const text = $("lensValue"),
      status = $("lensSource");
    if (text && status) {
      text.textContent = size;
      status.textContent = msg;
    }
    if (!lensHelper.visible) return;
    const camera = g.fps;
    lensHelper.position.copy(camera.position);
    lensHelper.quaternion.copy(camera.quaternion);
    const depth = 0.32,
      h = depth * Math.tan((camera.fov * rad) / 2),
      w = h * camera.aspect;
    const corners = [
      [-w, h, -depth],
      [w, h, -depth],
      [w, -h, -depth],
      [-w, -h, -depth],
    ];
    let i = 0;
    const line = (a, b) => {
      attr.setXYZ(i++, ...a);
      attr.setXYZ(i++, ...b);
    };
    for (let k = 0; k < 4; k++) {
      line([0, 0, 0], corners[k]);
      line(corners[k], corners[(k + 1) % 4]);
    }
    line([0, 0, 0], [0, 0, -depth * 1.25]);
    line([-w * 0.21, h, -depth], [0, h * 1.15, -depth]);
    line([0, h * 1.15, -depth], [w * 0.21, h, -depth]);
    line([-0.023, 0, -depth], [0.023, 0, -depth]);
    attr.needsUpdate = true;
  }
  function focusLens() {
    const c = C();
    c.yaw = -78;
    c.distance = 1.24;
    c.tilt = 5;
    c.target = g.lens?.height || c.eye;
    ui();
  }

  let lastMeasurement = 0;
  function update(m, dt) {
    if (!g.edit || g.baking) return;
    displayLens();
    if (tab === "Model" && $("poseHeight") && performance.now() - lastMeasurement > 350) {
      lastMeasurement = performance.now();
      const height = new T.Box3().setFromObject(get().model, true).getSize(v()).y.toFixed(3);
      if ($("poseHeight").textContent !== height) $("poseHeight").textContent = height;
    }
    if (tab === "Presets" || tab === "Model") displayScale();
    const a = get(),
      c = C(),
      p = marker(),
      visible = showRig && !showWeight && !g.dyn.puppet;
    let n = 0,
      j = 0;
    function point(k, pt, parent) {
      if (n >= 1024) return;
      if (!dots[n]) {
        let dot = new T.Mesh(unit, normal);
        dot.renderOrder = 22;
        handles.add(dot);
        dots.push(dot);
      }
      const d = dots[n++];
      d.material = k === target ? selected : normal;
      d.position.copy(pt);
      d.userData.name = k;
      d.scale.setScalar(k === target ? 1.6 : 1);
      d.visible = true;
      if (parent) {
        pt.toArray(buffer, j);
        parent.toArray(buffer, j + 3);
        j += 6;
      }
    }
    a.root.updateMatrixWorld(true);
    if (visible) {
      if (boneMarker) {
        const dict = Object.fromEntries(
          a.markers.map((t) => [t.name, v().fromArray(t.p).applyMatrix4(a.object.matrixWorld)]),
        );
        for (const t of a.markers) point(t.name, dict[t.name], dict[t.parent]);
      } else
        for (const [name, b] of Object.entries(a.bones))
          point(
            name,
            v().setFromMatrixPosition(b.matrixWorld),
            b.parent.isBone ? v().setFromMatrixPosition(b.parent.matrixWorld) : null,
          );
    }
    for (let i = n; i < dots.length; i++) dots[i].visible = false;
    lineGeo.setDrawRange(0, j / 3);
    lineGeo.attributes.position.needsUpdate = true;
    ghost.visible = tab === "Physics" && c.collide;
    if (ghost.visible) {
      ghost.position.fromArray(c.collider).applyMatrix4(a.object.matrixWorld);
      ghost.scale.setScalar(c.collider[3] * a.object.scale.y);
    }
    const node =
      target === "@camera"
        ? g.fps
        : target === "@object"
          ? a.object
          : target === "@gun"
            ? a.socket
            : a.bones[target];
    const ok =
      (p || node) &&
      !showWeight &&
      !g.dyn.puppet &&
      !g.playing &&
      !["Materials", "Hitbox", "Physics"].includes(tab);
    if (ok && !gizmo.dragging) {
      gizmo.setSpace(target === "@camera" && mode === "translate" ? "world" : "local");
      const t = getTransform();
      apply(proxy, t);
      proxy.updateMatrix();
      if (target === "@camera" && g.lens) {
        basis.matrix.makeRotationFromQuaternion(a.root.quaternion);
        basis.matrix.setPosition(g.lens.base);
      } else if (p) basis.matrix.copy(a.object.matrixWorld);
      else if (target === "@object") basis.matrix.copy(a.root.matrixWorld);
      else {
        basis.matrix.multiplyMatrices(node.matrixWorld, proxy.matrix.clone().invert());
        const parent = node.parent.matrixWorld,
          orig = node.position.clone().sub(v().fromArray(t.p)).applyMatrix4(parent);
        basis.matrix.setPosition(orig);
      }
      basis.matrixWorldNeedsUpdate = true;
      if (!gizmo.object) gizmo.attach(proxy);
    } else if (!ok && gizmo.object) gizmo.detach();
    if (orbitDirty && !gizmo.dragging) {
      orbitDirty = false;
      if (tab === "Camera") ui();
    }
    drawTimeline();
  }
  gizmo.addEventListener("mouseDown", () => {
    push();
    g.playing = false;
  });
  gizmo.addEventListener("objectChange", () => {
    if (!gizmo.dragging) return;
    const t = copy(getTransform()),
      eu = new T.Euler().setFromQuaternion(proxy.quaternion, "YXZ");
    if (mode === "rotate") t.r = [eu.x / rad, eu.y / rad, eu.z / rad];
    if (mode === "translate") t.p = proxy.position.toArray();
    if (mode === "scale")
      t.s = target === "@object" ? proxy.scale.toArray() : proxy.scale.toArray().map((n) => clamp(n, 0.02, 5));
    write(t);
    syncInputs();
  });
  gizmo.addEventListener("mouseUp", () => {
    touched();
    ui();
  });
  function changeMode(m) {
    mode = m;
    gizmo.setMode(m);
    g.playing = false;
    ui();
  }
  const ray = new T.Raycaster();
  function pick(e) {
    let r = el.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - (2 * (e.clientY - r.top)) / r.height),
      tp,
    );
    if (lensHelper.visible && !place && !brush && ray.intersectObjects([lensBody, glass], false).length) {
      select("@camera");
      return;
    }
    if (brush || place) {
      const hit = ray.intersectObject(get().model, true).find((h) => h.object.isMesh);
      if (!hit) return;
      if (place === "lens") {
        push();
        place = null;
        target = "@camera";
        const t = copy(getTransform());
        t.p = hit.point
          .clone()
          .sub(g.lens.base)
          .applyQuaternion(get().root.quaternion.clone().invert())
          .toArray();
        write(t);
        touched();
        ui();
        note("Lens positioned at surface");
        return;
      }
      if (place) {
        const pt = get().object.worldToLocal(hit.point).toArray();
        if (place === "start") pointA = pt;
        else pointB = pt;
        place = null;
        ui();
        note("Point captured");
        return;
      }
      if (!hit.object.isSkinnedMesh || !get().bones[target]) return;
      const num = rig.paint(
        get(),
        hit,
        get().bones[target],
        brushSize,
        neg !== e.shiftKey ? -strength : strength,
      );
      rig.colors(get(), get().bones[target], true);
      $("hint").textContent = num + " vertices · hold Shift to invert brush";
    } else {
      const joint = ray.intersectObjects(
        dots.filter((o) => o.visible),
        false,
      )[0];
      if (joint) select(joint.object.userData.name);
      else if (tab === "Camera") select("@camera");
      else if (ray.intersectObject(get().model, true).length && !boneMarker) select("@object");
    }
  }
  el.addEventListener(
    "pointerdown",
    (e) => {
      if (!g.edit || e.button !== 0 || (gizmo.axis && !brush && !place) || change) return;
      if (brush || place || g.selecting) {
        e.stopImmediatePropagation();
        e.preventDefault();
        g.painting = brush;
        if (brush) el.setPointerCapture(e.pointerId);
        pick(e);
      }
    },
    true,
  );
  el.addEventListener("pointermove", (e) => {
    if (g.painting && e.buttons) pick(e);
  });
  window.addEventListener("pointerup", () => {
    if (g.painting) {
      g.painting = false;
      draft();
    }
  });
  let handlers = {},
    serial = 0;
  const id = (fn) => {
    let k = "ctl" + ++serial;
    handlers[k] = fn;
    return k;
  };
  const button = (s, fn, cls = "") => `<button class="${cls}" data-run="${id(fn)}">${esc(s)}</button>`;
  const row = (...a) => '<div class="row">' + a.join("") + "</div>";
  const selectBox = (list, key, fn, title = "") =>
    `<select title="${esc(title)}" data-set="${id(fn)}">${options(list, key)}</select>`;
  const sel = (name, list, val, fn) => `<label>${esc(name)}${selectBox(list, val, fn, name)}</label>`;
  const check = (s, on, fn) =>
    `<label>${esc(s)}<input type="checkbox" ${on ? "checked" : ""} data-set="${id(fn)}"></label>`;
  const section = (title, ...rows) => `<section><h3>${esc(title)}</h3>${rows.join("")}</section>`;
  const detail = (title, contents, open = true) =>
    `<details ${open ? "open" : ""}><summary>${esc(title)}</summary>${contents}</details>`;
  const small = (s) => `<small>${esc(s)}</small>`;
  const fmt = (x) => (Math.abs(x) < 0.0001 ? x : +x.toFixed(4));
  function num(name, x, min, max, step, fn, slide = true, code = "") {
    const k = id(fn);
    const scale = target === "@object" && code.startsWith("s");
    const bounds = scale ? 'data-scale="true"' : `min="${min}" max="${max}"`;
    return (
      `<label><span class="drag" data-scrub="${k}">${esc(name)}</span><input type="number" data-code="${code}" data-n="${k}" value="${scale ? x : fmt(x)}" ${bounds} step="${step}"></label>` +
      (slide
        ? `<input aria-label="${esc(name)}" type="range" min="${min}" max="${max}" step="any" value="${x}" data-slide="${k}">`
        : "")
    );
  }
  const prop = (obj, k, label, min, max, step = 0.01, slide = true) =>
    num(label, obj[k], min, max, step, (x) => (obj[k] = x), slide);
  const toggle = (obj, k, name) =>
    check(name, obj[k], (v) => {
      obj[k] = v;
      touched();
    });
  function transform() {
    const t = getTransform();
    return [
      ["p", "Position · m", -10, 10, 0.01],
      ["r", "Rotation · °", -360, 360, 1],
      ["s", "Scale", 0.01, 5, 0.01],
    ]
      .filter(([k]) => (!marker() || k === "p") && (target !== "@camera" || k !== "s"))
      .map(
        ([key, name, min, max, step]) =>
          `<div class="row"><b>${name}</b>${
            key === "s"
              ? button(
                  link ? "Linked" : "Free",
                  () => {
                    link = !link;
                    ui();
                  },
                  link ? "active" : "",
                )
              : ""
          }${button("↺", () => {
            push();
            let tr = copy(getTransform());
            tr[key] = trx()[key];
            write(tr);
            touched();
            ui();
          })}</div><div class="axis">` +
          t[key]
            .map((x, j) =>
              num(
                "XYZ"[j],
                x,
                min,
                max,
                step,
                (val) => {
                  let tr = copy(getTransform());
                  if (key === "s" && link)
                    tr.s = tr.s.map((y, i) =>
                      target === "@object"
                        ? i === j
                          ? val
                          : (y / tr.s[j]) * val
                        : clamp((y * val) / Math.max(0.001, tr.s[j]), 0.01, 5),
                    );
                  else tr[key][j] = val;
                  write(tr);
                  syncInputs();
                },
                false,
                key + j,
              ),
            )
            .join("") +
          "</div>",
      )
      .join("");
  }
  function syncInputs() {
    const t = getTransform();
    for (let i of $("right").querySelectorAll("[data-code]")) {
      const k = i.dataset.code;
      if (k && i !== document.activeElement) i.value = fmt(t[k[0]][+k[1]]);
    }
  }
  function syncNumber(n, x) {
    const key = n.dataset.n,
      val = n.dataset.scale ? +x : clamp(+x, +n.min, +n.max);
    if (n.dataset.scale && !camera65.validScale([val, val, val])) {
      n.value = getTransform().s[+n.dataset.code[1]];
      note("Scale must be a positive number. Previous value kept.");
      return;
    }
    if (!Number.isFinite(val) || !handlers[key]) return;
    handlers[key](val);
    n.value = n.dataset.scale ? getTransform().s[+n.dataset.code[1]] : fmt(val);
    const r = document.querySelector('[data-slide="' + key + '"]');
    if (r) r.value = val;
    if (tab === "Hitbox") g.rebuildHit();
    if (tab === "Materials") surface(get());
  }
  let scrub = null;
  function sens(e) {
    return e.shiftKey ? 0.1 : e.altKey ? 10 : 1;
  }
  function inputFor(k) {
    return document.querySelector('[data-n="' + k + '"]');
  }
  document.addEventListener("pointerdown", (e) => {
    if (!g.edit) return;
    const d = e.target.dataset,
      k = d.scrub || d.slide;
    if (!k) {
      if (d.n) push();
      return;
    }
    e.preventDefault();
    e.target.setPointerCapture(e.pointerId);
    push();
    const n = inputFor(k),
      r = e.target.getBoundingClientRect();
    if (d.slide && !e.shiftKey)
      syncNumber(n, +n.min + (+n.max - n.min) * clamp((e.clientX - r.left) / r.width, 0, 1));
    scrub = {
      n,
      x: e.clientX,
      y: e.clientY,
      value: +n.value,
      factor: d.slide ? (+n.max - n.min) / r.width : +n.step / 3,
    };
  });
  window.addEventListener("pointermove", (e) => {
    if (!scrub) return;
    const s = scrub,
      n = s.n;
    s.value = clamp(s.value + (e.clientX - s.x - (e.clientY - s.y)) * s.factor * sens(e), +n.min, +n.max);
    s.x = e.clientX;
    s.y = e.clientY;
    syncNumber(n, e.ctrlKey ? Math.round(s.value / +n.step) * +n.step : s.value);
  });
  window.addEventListener("pointerup", () => {
    if (scrub) {
      scrub = null;
      touched();
    }
  });
  for (const name of ["left", "right", "tools", "tabs"]) {
    const zone = $(name);
    zone.addEventListener("click", (e) => {
      if (!g.edit) return;
      const k = e.target.closest("[data-run]")?.dataset.run;
      if (k)
        Promise.resolve()
          .then(() => handlers[k]?.())
          .catch(g.error);
    });
    zone.addEventListener("change", (e) => {
      if (!g.edit) return;
      const n = e.target,
        d = n.dataset;
      if (d.n) {
        syncNumber(n, n.value);
        touched();
      }
      if (d.set) {
        push();
        Promise.resolve()
          .then(() => handlers[d.set]?.(n.type === "checkbox" ? n.checked : n.value))
          .catch(g.error);
      }
    });
    zone.addEventListener("input", (e) => {
      const n = e.target;
      if (g.edit && n.dataset.slide && !scrub) {
        syncNumber(inputFor(n.dataset.slide), n.value);
        touched();
      }
    });
  }

  const visibleScale = (a) => values(a.c, clip(), "@object", g.time * 30).s.slice();
  const scaleText = (s) => s.map((n) => String(+n.toPrecision(6))).join("  ×  ");
  function displayScale() {
    const a = get(),
      panel = $("scaleFeedback");
    if (!panel || a.imported) return;
    const current = visibleScale(a);
    const status = a.scaleStatus || {};
    const currentFrame = $("scaleFrame");
    if (currentFrame) currentFrame.textContent = " · frame " + frame();
    const server = a.baseScale;
    const same = server && current.every((n, i) => n === server[i]);
    const txt = (id, value) => {
      const el = $(id);
      if (el && el.textContent !== value) el.textContent = value;
    };
    txt("scaleCurrent", scaleText(current));
    txt("scaleServer", server ? scaleText(server) : "Unavailable");
    txt(
      "scaleState",
      status.kind === "saving" || status.kind === "error"
        ? status.message
        : same
          ? status.kind === "ok"
            ? "Published · verified"
            : "Matches server"
          : "Unpublished changes",
    );
    const tone = status.kind === "error" ? "error" : same && status.kind !== "saving" ? "ok" : "pending";
    if (panel.dataset.tone !== tone) panel.dataset.tone = tone;
    const button = panel.querySelector("button");
    button.disabled = status.kind === "saving";
    const caption = button.disabled ? "Publishing…" : "Publish to game";
    if (button.textContent !== caption) button.textContent = caption;
  }
  async function publishScale(a) {
    if (a.imported || a !== get() || a.scaleStatus?.kind === "saving") return;
    const scale = visibleScale(a);
    g.playing = false;
    g.selecting = true;
    a.scaleStatus = { kind: "saving", message: "Saving and checking server…" };
    displayScale();
    try {
      if (!camera65.validScale(scale)) throw Error("Use positive numbers for X, Y and Z.");
      await api("publish", { character: a.name, scale });
      const table = await api("published");
      const actual = table[a.name];
      if (!camera65.validScale(actual) || !scale.every((n, i) => n === actual[i]))
        throw Error("Could not verify this scale. Check server settings and try again.");
      a.baseScale = actual.slice();
      a.scaleStatus = { kind: "ok" };
      try {
        localStorage.setItem("as651:scale", JSON.stringify({ name: a.name, stamp: Date.now() }));
      } catch {}
      note("Published · " + a.name + " · " + scaleText(actual));
    } catch (e) {
      a.scaleStatus = {
        kind: "error",
        message: "Publish failed · " + (e.message || "Connection unavailable"),
      };
      note(a.scaleStatus.message);
    } finally {
      if (g.edit && get() === a) displayScale();
    }
  }
  function scalePanel(a) {
    if (a.imported)
      return small(
        "Imported models are available in Test Play and presets. Publish applies to built-in characters.",
      );
    const keyed = a.c.keys[clip()]?.["@object"]?.length;
    return section(
      "Publish scale",
      '<div class="scaleFeedback" id="scaleFeedback"><small>' +
        esc(a.name.toUpperCase()) +
        " · X / Y / Z</small>" +
        "<div>Current" +
        (keyed ? '<span id="scaleFrame"></span>' : "") +
        '</div><strong id="scaleCurrent"></strong>' +
        '<div>Server</div><strong id="scaleServer"></strong>' +
        '<div id="scaleState" role="status" aria-live="polite"></div>' +
        button("Publish to game", () => publishScale(a), "accent wide") +
        "</div>",
      small(
        "One click applies the current character scale to all players on this server. Camera settings, animation and hitboxes are separate.",
      ),
      small("Use positive values. Large changes can separate the visible body from its hitbox."),
      button(
        "Frame model · F",
        () => {
          g.focus();
          ui();
        },
        "wide",
      ),
    );
  }
  function animClips() {
    return [...Object.keys(clips579), ...get().clips.map((c) => "File / " + c.name)];
  }
  function inspect() {
    const c = C(),
      a = get(),
      bones = Object.keys(a.bones),
      marked = marker();
    let title = "Inspector · " + suffix(target);
    const tr = () => section(title, transform());
    const ik = () =>
      detail(
        "Hand & foot IK",
        prop(c, "hand", "Hand influence", 0, 1) +
          prop(c, "grip", "Left grip Z", -0.48, 0, 0.005) +
          prop(c, "reach", "Reach offset", -0.15, 0.15, 0.002) +
          prop(c, "foot", "Foot influence", 0, 1) +
          prop(c, "ground", "Floor offset", -0.12, 0.25, 0.002),
      );
    const visibility = () =>
      check("Show bones", showRig, (value) => (showRig = value)) +
      check("Show hitboxes", g.showBoxes, (b) => (g.showBoxes = b));
    if (tab === "FPS Arms") {
      const F = globalThis.ASFps66,
        p = c.fps66;
      const change = (fn) => {
        push();
        fn();
        touched();
        ui();
      };
      const dropdown = (key, label, list) =>
        sel(label, list, p[key], (v) => {
          p[key] = v;
          touched();
          ui();
        });
      const slider = (key, label, step = 0.01) => prop(p, key, label, ...F.ranges[key].slice(0, 2), step);
      const color = (key, label) =>
        `<label>${esc(label)}<input type="color" value="${esc(p[key])}" data-set="${id((value) => {
          p[key] = value;
          touched();
        })}"></label>`;
      const set = (profile) =>
        change(() => {
          c.fps66 = F.profile(profile) || F.defaults();
        });
      const save = async (all = false, clear = false) => {
        if (a.imported) throw Error("Select a built-in character. Import a sleeve there or copy this profile.");
        const body = clear ? null : F.profile(p);
        if (!clear && !body) throw Error("Check FPS arm limits");
        if (
          all &&
          !confirm("Replace FPS arm profiles for all ten characters? Auto preserves their individual markings.")
        )
          return;
        const result = await api("arms", { character: all ? "*" : a.name, profile: body });
        const keys = all ? F.animals : [a.name];
        if (
          !keys.every((k) =>
            clear ? !result[k] : JSON.stringify(F.profile(result[k])) === JSON.stringify(body),
          )
        )
          throw Error("Server verification failed");
        g.fpsProfiles = result;
        try {
          localStorage.setItem("as66:published", String(Date.now()));
        } catch {}
        if (clear && get() === a) set(null);
        if (all)
          for (const other of g.actors) if (!other.imported && other !== a) other.c.fps66 = F.profile(body);
        note(
          clear
            ? "Server profile removed"
            : all
              ? "Published and verified for all characters"
              : "Published and verified for " + a.name,
        );
      };
      const sample = (source) => {
        const baked = extract66(source);
        if (get() !== a) return;
        change(() => {
          p.sample = baked.sample;
          p.fingertip = baked.fingertip;
        });
        note(`Sleeve captured · ${baked.side} arm, ${baked.coverage}% coverage`);
      };
      const importSleeve = () => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".glb,.fbx";
        input.onchange = async () => {
          if (!input.files[0]) return;
          try {
            note("Reading forearm…");
            const source = await rig.importAsset(input.files[0], g);
            try {
              rig.match(source, g);
              sample(source);
            } finally {
              source.model.traverse((o) => {
                if (o.isMesh) o.geometry.dispose();
              });
            }
          } catch (e) {
            g.error(e);
          }
        };
        input.click();
      };
      const key = "as66:arms:" + a.name;
      return (
        section(
          "FPS Arms · " + a.name,
          sel("Preview skin", F.skins, c.outfit66, (v) => {
            c.outfit66 = v;
            touched();
            ui();
          }),
          dropdown("pose", "Grip preset", F.poses),
          dropdown("pattern", "Arm pattern", ["Auto", ...F.animals]),
          row(
            button(g.checkArms ? "Show weapon" : "Inspect hands", () => {
              g.checkArms = !g.checkArms;
              ui();
            }),
            button("Reset arms", () => set(null)),
          ),
          small(
            "Auto follows your animal. Equip the outfit in Locker → Character Skins. Use FPS for full width.",
          ),
        ) +
        section(
          "Use in game",
          a.imported
            ? small("Imported actors use Test Play. Copy this profile to a built-in animal to publish it.")
            : row(
                button("Apply locally", () => {
                  localStorage.setItem(key, JSON.stringify(p));
                  note("Offline profile saved · reload match");
                }),
                button("Clear local", () => {
                  localStorage.removeItem(key);
                  note("Local override cleared");
                }),
              ) +
                row(
                  button("Load local", () => {
                    const l = F.local(a.name);
                    if (!l) throw Error("No local profile");
                    set(l);
                  }),
                  button("Load server", async () => {
                    const d = await api("arms");
                    if (get() === a) set(d[a.name]);
                  }),
                ) +
                row(
                  button("Publish to game", () => save(), "accent"),
                  button("Unpublish", () => save(false, true)),
                ) +
                button("Publish to all characters", () => save(true), "wide") +
                small(
                  "Publishes static FPS settings. Offline overrides take priority. Animation keys stay in presets.",
                ),
        ) +
        detail(
          "Weapon position · hip fire",
          slider("x", "Left / right", 0.002) +
            slider("y", "Height", 0.002) +
            slider("z", "Depth", 0.002) +
            slider("pitch", "Pitch", 0.5) +
            slider("yaw", "Yaw", 0.5) +
            slider("roll", "Roll", 0.5) +
            small("ADS returns to the sight. Set Weapon FOV under Camera."),
        ) +
        detail(
          "Arm & wrist",
          slider("length", "Length") +
            slider("width", "Thickness") +
            slider("grip", "Support Z", 0.002) +
            slider("elbow", "Elbow out", 0.002) +
            slider("bend", "Elbow lift", 0.002) +
            slider("wrist", "Left wrist °", 0.5) +
            slider("right", "Right wrist °", 0.5),
        ) +
        detail(
          "Finger pose",
          slider("curl", "All fingers") +
            ["thumb", "index", "middle", "ring", "little"]
              .map((k) => slider(k, k[0].toUpperCase() + k.slice(1)))
              .join("") +
            small("Negative opens. Positive closes."),
          false,
        ) +
        detail(
          "Glove material & VFX",
          check("Custom colors", p.custom, (v) => {
            p.custom = v;
            touched();
            ui();
          }) +
            (p.custom
              ? color("cloth", "Cloth") + color("pelt", "Fur / fingers") + color("accent", "Accent")
              : "") +
            slider("rough", "Roughness") +
            slider("metal", "Metallic") +
            dropdown("fx", "Wrist FX", ["Auto", "Off", "Glow", "Embers", "Frost", "Arc"]) +
            slider("power", "Intensity"),
        ) +
        detail(
          "Arm transfer",
          small(
            "Sample forearm shape, texture and hand color from a rigged model. The FPS glove and animated fingers stay on the shared rig. One side is mirrored.",
          ) +
            row(
              button("Auto extract", () => sample(a)),
              button("Import FBX / GLB", importSleeve),
            ) +
            (p.sample
              ? row(
                  small("Captured sleeve active"),
                  button("Remove", () =>
                    change(() => {
                      p.sample = "";
                    }),
                  ),
                )
              : "") +
            row(
              button("Copy profile", () => {
                g.copy66 = F.profile(p);
                note("FPS profile copied");
              }),
              button("Paste", () => {
                if (!g.copy66) throw Error("Copy a profile first");
                set(g.copy66);
              }),
            ),
        )
      );
    }
    if (tab === "Model") {
      let size = new T.Box3().setFromObject(a.model, true).getSize(v()),
        numTri = 0;
      a.model.traverse((m) => {
        if (m.isMesh) numTri += (m.geometry.index?.count || m.geometry.attributes.position.count) / 3;
      });
      return (
        tr() +
        section(
          "Scale reference",
          '<small>Current pose · <span id="poseHeight">' +
            size.y.toFixed(3) +
            "</span> m high · " +
            Math.round(numTri).toLocaleString("en") +
            " tris</small>",
          row(
            button("Fit 1.80 m", () => {
              push();
              const h = new T.Box3().setFromObject(a.model, true).getSize(v()).y;
              if (h > 0) {
                target = "@object";
                const t = copy(getTransform());
                t.s = t.s.map((n) => (n * 1.8) / h);
                write(t, false);
              }
              touched();
              ui();
            }),
            button("Snap feet", () => {
              push();
              c.object.p[1] += a.root.position.y - new T.Box3().setFromObject(a.model, true).min.y;
              touched();
              ui();
            }),
          ),
          row(
            button("Turn 90°", () => {
              push();
              c.object.r[1] = (c.object.r[1] + 90) % 360;
              touched();
            }),
            button("Reset model", () => {
              push();
              target = "@object";
              c.object = trx();
              write(trx(), false);
              touched();
              ui();
            }),
          ),
          visibility(),
        ) +
        section(
          "Preview",
          row(
            button("Compare roster", () => {
              leave(true);
              g.range("Roster", true);
            }),
            button("Orbit", () => {
              g.layout = "TPP";
              ui();
            }),
          ),
        ) +
        scalePanel(a)
      );
    }
    if (tab === "Rig") {
      if (!a.imported)
        return (
          section(
            "Skeleton",
            small(
              "Choose a joint for pose edits in Animation. Rebinding requires importing a copy of your FBX or GLB.",
            ),
            row(button("Import FBX / GLB", () => $("modelFile").click(), "accent")),
            visibility(),
          ) + tr()
        );
      const cmds = row(
        button(
          "Markers",
          () => {
            if (showWeight) rig.colors(a, null, false);
            brush = showWeight = false;
            boneMarker = true;
            target = "Pelvis";
            ui();
          },
          boneMarker ? "active" : "",
        ),
        button(
          "Pose bones",
          () => {
            if (bones.length) {
              boneMarker = false;
              target = bones[0];
              ui();
            }
          },
          !boneMarker ? "active" : "",
        ),
      );
      if (boneMarker) {
        const coords = (label, arr) =>
          row(
            button("Pick " + label, () => {
              place = label;
              note("Click the surface in TPP");
            }),
            ...arr.map((val, j) => num("XYZ"[j], val, -3, 3, 0.01, (x) => (arr[j] = x), false)),
          );
        return (
          section(
            "Animal humanoid",
            cmds,
            small("Rest pose · edit joint centres before binding. Use TPP to place points."),
            check("Mirror L / R", mirror, (b) => (mirror = b)),
            row(
              button(
                "Generate rig + skin",
                async () => {
                  if (
                    (a.generated || bones.length) &&
                    !confirm(
                      "Rebuild this working copy? Existing skin weights and source animation tracks will be replaced.",
                    )
                  )
                    return;
                  note("Binding vertices…");
                  await new Promise((r) => setTimeout(r, 60));
                  rig.generate(a, g, a.markers);
                  rig.match(a, g);
                  bindArms66(a);
                  history = [];
                  future = [];
                  boneMarker = false;
                  target = "Pelvis";
                  touched();
                  ui();
                  note(Object.keys(a.bones).length + " bones • automatic weights applied");
                },
                "accent",
              ),
            ),
          ) +
          tr() +
          detail(
            "Add rig component",
            sel("Component", ["Tail", "Ear", "Jaw", "Custom"], chain, (k) => {
              chain = k;
              count = k === "Tail" ? 6 : 1;
              ui();
            }) +
              small("Parent · " + target) +
              num("Bones", count, 1, 16, 1, (x) => (count = Math.round(x)), false) +
              coords("start", pointA) +
              coords("end", pointB) +
              row(
                button("+ Add chain", () => {
                  push();
                  rig.addChain(a.markers, chain, target, count, pointA, pointB);
                  ui();
                }),
                button("Remove leaf", () => {
                  if (!marked?.parent || a.markers.some((t) => t.parent === target))
                    return note("Select an end bone");
                  push();
                  a.markers = a.markers.filter((t) => t !== marked);
                  target = marked.parent;
                  ui();
                }),
              ),
          ) +
          section(
            "Template",
            row(
              button("Reset markers", () => {
                push();
                target = "Pelvis";
                a.markers = rig.template(g);
                ui();
              }),
              button("No tail / ears", () => {
                push();
                target = "Pelvis";
                a.markers = a.markers.filter((t) => !/^Brush|^Ear/.test(t.name));
                ui();
              }),
            ),
          )
        );
      }
      return (
        section(
          "Skin weights",
          cmds,
          small("Select a bone in the tree, then paint directly on the TPP mesh."),
          check("Weight colours", showWeight, (on) => {
            showWeight = on;
            if (!on) brush = false;
            rig.colors(a, a.bones[target], on);
            ui();
          }),
          check("Paint brush", brush, (on) => {
            if (on && !a.bones[target]) return note("Select a bone first");
            brush = showWeight = on;
            rig.colors(a, a.bones[target], on);
            ui();
          }),
          num("Radius · m", brushSize, 0.01, 0.45, 0.005, (x) => (brushSize = x)),
          num("Strength", strength, 0.01, 1, 0.01, (x) => (strength = x)),
          check("Subtract", neg, (on) => (neg = on)),
          small(
            "Shift reverses the brush. Four normalized weights per vertex. Export GLB to keep painted geometry.",
          ),
        ) +
        section(
          "Fox retargeting",
          row(
            button("Auto map", () => {
              rig.match(a, g);
              touched();
              ui();
            }),
            button(
              "Preview Walk",
              () => {
                rig.match(a, g);
                switchTab("Animation");
                g.setClip("Walk");
                ui();
              },
              "accent",
            ),
          ),
          sel("Source", Object.keys(g.fox.bones), source, (s) => {
            source = s;
            ui();
          }),
          sel("Target", ["None", ...bones], c.mapping[source] || "None", (dest) => {
            c.mapping[source] = dest;
            a.retarget = true;
            touched();
          }),
          small(Object.keys(c.mapping).length + " / 33 mappings"),
        ) +
        tr()
      );
    }
    if (tab === "Animation")
      return (
        tr() +
        section(
          "Keyframes",
          row(
            button("◆ Insert · I", () => keyframe(), "active"),
            button("Remove", () => keyframe(true)),
          ),
          check("Auto key", autokey, (b) => (autokey = b)),
          visibility(),
        ) +
        detail(
          "Motion generator",
          sel("Preset", ["Walk", "Run", "StrafeLeft", "StrafeRight", "CrouchWalk"], g.clip, (s) => {
            g.setClip(s);
            timeline();
          }) +
            prop(c, "step", "Stride", 0.2, 1.4) +
            prop(c, "lift", "Step height", 0.2, 2) +
            prop(c, "lean", "Spine lean °", -18, 30, 0.5) +
            prop(c, "pace", "Cycle rate", 0.1, 3) +
            prop(c, "blend", "Blend time · s", 0, 0.9) +
            small("Procedural motion drives the Fox rig and mapped humanoids."),
        ) +
        ik() +
        exportControls()
      );
    if (tab === "Camera") {
      const x = c.mount,
        local = camera65.readLocal(a.name),
        online = g.cameraProfiles[a.name];
      const changeAnchor = () => {
        a.lensState = {};
        touched();
        ui();
      };
      const isLens = target === "@camera";
      const chooseLens = () => {
        target = "@camera";
        g.playing = false;
        g.selecting = true;
        mode = "translate";
        gizmo.setMode(mode);
        ui();
      };
      const resetOffset = () => {
        push();
        target = "@camera";
        write(trx(), false);
        touched();
        ui();
      };
      const loadLens = (settings) => {
        const profile = camera65.profile(settings);
        if (!profile) return note("Camera values outside gameplay limits");
        push();
        target = "@camera";
        g.playing = false;
        Object.assign(c, profile);
        // If this clip is already animated, keep its other keys intact.
        write(profile.camera, false);
        changeAnchor();
      };
      const takeProfile = () => {
        const next = camera65.profile({ ...c, camera: values(c, clip(), "@camera", g.time * 30) });
        if (!next) throw Error("Game limits · offset ±0.60 m, rotation ±45° per axis.");
        return next;
      };
      const publish = async (clear = false) => {
        const profile = clear ? null : takeProfile();
        if (
          !confirm(
            (clear ? "Remove the published camera" : "Publish the current FPS camera") +
              " for " +
              a.name +
              " on this server? Players will see the change after reloading.",
          )
        )
          return;
        g.cameraProfiles = await api("camera", { character: a.name, profile });
        note(clear ? "Server camera removed" : "Camera published · reload the game");
        ui();
      };
      return (
        section(
          "FPS camera",
          '<div class="lensCard"><strong id="lensValue">—</strong><small id="lensSource"></small></div>',
          sel("Anchor", camera65.modes, x.mode, (s) => {
            x.mode = s;
            x.bone = "Head";
            changeAnchor();
          }),
          x.mode === "Head Bone" && a.imported
            ? sel("Bone", Array.from(new Set(["Head", ...bones])), x.bone, (k) => {
                x.bone = k;
                changeAnchor();
              })
            : "",
          x.mode === "Manual" ||
            !bones.length ||
            (!a.jointNames?.head && !a.bones[c.mapping.Head] && !(a.jointNames?.left && a.jointNames?.right))
            ? prop(c, "eye", "Eye level · m", 0.6, 3, 0.005)
            : "",
          row(
            button("Frame head", focusLens),
            button("Pick on face", () => {
              chooseLens();
              place = "lens";
              note("Click the bridge of the nose in TPP · Esc cancels");
            }),
          ),
          row(
            button("Reset offset", resetOffset),
            button("Full body", () => {
              g.focus();
              ui();
            }),
          ),
          check("Show camera cone", showLens, (v) => (showLens = v)),
          check("Show bones", showRig, (v) => (showRig = v)),
        ) +
        (isLens
          ? section("Offset · actor axes", transform(), small("−Z moves forward. Shift for finer control."))
          : section(title, transform(), button("Select FPS camera", chooseLens))) +
        section(
          "Lens",
          prop(c, "fov", "FPS FOV · °", 35, 110, 0.5),
          prop(c, "weaponFov", "Weapon FOV · °", 35, 110, 0.5),
        ) +
        detail(
          "Motion & collision",
          prop(x, "smooth", "Smoothing · ms", 0, 400, 1) +
            (x.mode !== "Manual" ? prop(x, "follow", "Head rotation", 0, 1, 0.01) : "") +
            prop(x, "drop", "Crouch drop · m", 0, 0.8, 0.005) +
            prop(x, "bob", "Head bob · m", 0, 0.08, 0.001) +
            prop(x, "sway", "Sway · m", 0, 0.08, 0.001) +
            prop(x, "impact", "Landing dip · m", 0, 0.15, 0.002) +
            toggle(x, "collision", "Camera collision") +
            prop(x, "pad", "Clearance · m", 0.025, 0.22, 0.005),
        ) +
        section(
          "Game camera",
          a.imported
            ? small("Imported characters use Test Play and presets.")
            : small(
                "Uses the current frame. Apply locally affects offline games in this browser. Publish updates the server profile after reload.",
              ),
          !a.imported
            ? row(
                button(
                  "Apply locally",
                  () => {
                    localStorage.setItem(
                      camera65.key(a.name),
                      JSON.stringify({ ...takeProfile(), localScale: visibleScale(a) }),
                    );
                    note("Applied to offline games · " + a.name);
                    ui();
                  },
                  "accent",
                ),
                button("Publish", () => publish()),
              )
            : "",
          !a.imported && local
            ? row(
                button("Load local", () => loadLens(local)),
                button("Clear local", () => {
                  localStorage.removeItem(camera65.key(a.name));
                  note("Local override cleared");
                  ui();
                }),
              )
            : "",
          !a.imported && online
            ? row(
                button("Load server", () => loadLens(online)),
                button("Unpublish", () => publish(true)),
              )
            : "",
          button("Reset camera", () => loadLens(defaults())),
        ) +
        detail(
          "Viewports",
          sel("Layout", ["Split", "FPS", "TPP"], g.layout, (s) => {
            g.layout = s;
            ui();
          }) +
            num("FPS share %", g.ratio, 25, 75, 1, (n) => {
              g.ratio = n;
              g.layoutFn();
            }) +
            prop(c, "tpp", "TPP FOV", 20, 90, 0.5) +
            prop(c, "distance", "Distance", 0.3, 20, 0.05) +
            prop(c, "yaw", "Yaw °", -360, 360, 1) +
            prop(c, "tilt", "Pitch °", -45, 82, 1) +
            prop(c, "target", "Look height", 0, 3, 0.005) +
            row(
              ...[
                ["Front", 0],
                ["Side", -90],
                ["Rear", 180],
              ].map(([name, y]) =>
                button(name, () => {
                  c.yaw = y;
                  ui();
                }),
              ),
            ),
        )
      );
    }
    if (tab === "Physics") {
      const s = c[chainType],
        chart = `<svg viewBox="0 0 200 62" style="width:100%;background:#111b24"><polyline id="curve" fill="none" stroke="#52ddc2" stroke-width="2" points="${s.curve.map((x, i) => 6 + i * 62 + "," + (58 - x * 35)).join(" ")}"/></svg>`;
      return (
        section(
          "Spring bones",
          toggle(c, "spring", "Enable simulation"),
          sel("Chain", ["brush", "ear"], chainType, (k) => {
            chainType = k;
            ui();
          }),
          sel("Preset", ["Custom", "Soft", "Bushy", "Heavy", "Rigid"], "Custom", (k) => {
            const presets = {
              Soft: [12, 4, 0.33, 0.75],
              Bushy: [36, 7, 0.23, 0.55],
              Heavy: [22, 5, 0.85, 0.92],
              Rigid: [95, 13, 0.06, 0.17],
            };
            if (presets[k]) [s.stiff, s.damping, s.gravity, s.inertia] = presets[k];
            touched();
            ui();
          }),
          row(
            button("Impulse", () => {
              g.impulse = 3;
              g.playing = true;
              timeline();
            }),
            button("Reset", () => {
              a.springs = {};
              a.clock = 0;
            }),
          ),
          prop(s, "stiff", "Stiffness", 1, 130, 0.2),
          prop(s, "damping", "Damping", 0.1, 22, 0.1),
          prop(s, "gravity", "Gravity", -1, 3),
          prop(s, "inertia", "Inertia", 0, 2),
          prop(s, "wind", "Wind", 0, 4),
          prop(s, "angle", "Limit °", 0, 90, 1),
          prop(s, "mix", "Influence", 0, 1),
        ) +
        detail(
          "Stiffness curve",
          chart +
            s.curve
              .map((val, i) =>
                num(["Root", "1/3", "2/3", "Tip"][i], val, 0, 1.5, 0.01, (x) => {
                  s.curve[i] = x;
                  $("curve").setAttribute(
                    "points",
                    s.curve.map((x, i) => 6 + i * 62 + "," + (58 - x * 35)).join(" "),
                  );
                }),
              )
              .join(""),
        ) +
        detail(
          "Collision & LOD",
          toggle(c, "floor", "Floor contact") +
            toggle(c, "collide", "Body sphere") +
            prop(s, "radius", "Chain radius", 0.01, 0.25) +
            ["X", "Y", "Z", "Radius"]
              .map((k, i) => prop(c.collider, i, k, i === 3 ? 0.01 : -1, 2, 0.005, false))
              .join("") +
            prop(c, "rate", "Solver Hz", 30, 180, 1) +
            prop(c, "lod", "LOD distance · m", 1, 30, 0.25),
        ) +
        section(
          "Rapier · sandbox",
          row(
            button("Ragdoll", () => {
              g.playing = true;
              if (!g.dyn.fall(a, v(0.6, 0.15, 1))) note("Requires Pelvis and mapped Fox joints");
              timeline();
            }),
            button("Stand", () => g.reset()),
          ),
          row(
            button("Test props & drops", () => {
              leave(true);
              g.range("Dynamics", true);
            }),
          ),
        ) +
        ik()
      );
    }
    if (tab === "Materials") {
      const color = (key, label) =>
        `<label>${label}<input type="color" value="${esc(c[key])}" data-set="${id((x) => {
          c[key] = x;
          touched();
        })}"></label>`;
      return (
        section(
          "Surface · PBR",
          color("tint", "Base tint"),
          prop(c, "rough", "Roughness", 0, 1),
          prop(c, "metal", "Metallic", 0, 1),
          prop(c, "normal", "Normal intensity", 0, 2),
          color("emission", "Emission"),
          prop(c, "glow", "Emission power", 0, 5),
          toggle(c, "wire", "Wireframe"),
          button("Reset surface", () => {
            push();
            for (const k of ["tint", "rough", "metal", "normal", "emission", "glow", "wire"])
              c[k] = defaults()[k];
            touched();
            ui();
          }),
        ) +
        section(
          "Light preview",
          prop(g.stage.sun, "intensity", "Sun", 0, 6),
          prop(g.stage.light, "intensity", "Sky", 0, 4),
          small("Lighting is temporary. Material parameters are saved per character."),
        )
      );
    }
    if (tab === "Hitbox")
      return (
        section(
          "Practice hitboxes",
          visibility(),
          small("Training dummy only. Live matches retain their server rules."),
          row(
            button("Test on range", () => {
              leave(true);
              $("boxes").checked = true;
              $("boxes").onchange({ target: $("boxes") });
            }),
          ),
        ) +
        c.hit
          .map((arr) =>
            detail(
              arr[0],
              ["X", "Y", "Z", "Width", "Height", "Depth", "Damage ×"]
                .map((name, i) => prop(arr, i + 1, name, i < 3 ? -2 : 0.01, i === 6 ? 10 : 3, 0.01, false))
                .join(""),
            ),
          )
          .join("")
      );
    if (tab === "Presets")
      return (
        section(
          "Profile · " + g.user.db,
          small("Character · " + a.name),
          `<input class="wide" type="text" maxlength="48" id="preset" value="${esc(pname)}" data-set="${id(
            (val) => {
              pname = clean(val);
              $("preset").value = pname;
            },
          )}">`,
          row(
            button("Save local", localSave),
            button("Load local", () => load(JSON.parse(localStorage.getItem(local())))),
          ),
          row(button("Restore draft", () => load(JSON.parse(localStorage.getItem("as64:draft:" + a.name))))),
          row(
            button("Export JSON", () => save(JSON.stringify(data()), pname + ".json", "application/json")),
            button("Import JSON", () => $("presetFile").click()),
          ),
          row(
            button(
              "Save to DB",
              async () => {
                await api("presets/" + encodeURIComponent(pname), data());
                note("Saved to " + g.user.db);
                await listDB();
              },
              "accent",
            ),
            button("Refresh", listDB),
          ),
          ...db.map((d) =>
            row(
              button(d.name, async () => {
                await load(await api("presets/" + encodeURIComponent(d.name)));
                pname = d.name;
                ui();
              }),
            ),
          ),
        ) +
        cacheUI(a) +
        scalePanel(a) +
        exportControls()
      );
  }
  function localSave() {
    localStorage.setItem(local(), JSON.stringify(data()));
    note("Saved locally · " + pname);
  }
  async function listDB() {
    db = await api("presets");
    if (tab === "Presets") ui();
  }
  function exportControls() {
    async function bake(all) {
      if (busy) return;
      busy = true;
      note("Baking at 30 fps…");
      try {
        await new Promise((r) => setTimeout(r, 30));
        let bin = await rig.bake(g, all);
        save(bin, clean(get().name) + "-" + (all ? "Library" : clean(clip())) + ".glb", "model/gltf-binary");
        note("GLB ready");
      } finally {
        busy = false;
        ui();
      }
    }
    return section(
      "Bake to GLB",
      small("Skeleton and body animation. Weapons and FPS tracks stay in the project preset."),
      row(
        button("Clip GLB", () => bake(false)),
        button("All 16", () => bake(true)),
      ),
    );
  }

  function bindArms66(a) {
    if (!a.imported || a.c.fps66.sample) return;
    try {
      const data = extract66(a);
      a.c.fps66.sample = data.sample;
      a.c.fps66.fingertip = data.fingertip;
      return true;
    } catch {
      return false;
    }
  }
  async function importModel(file) {
    if (!file || busy) return;
    busy = true;
    try {
      note("Reading " + file.name + "…");
      await new Promise((r) => setTimeout(r, 30));
      const a = await rig.importAsset(file, g);
      if (g.pv.animals.includes(a.name)) throw Error("Rename the file");
      const old = g.actors.find((x) => x.name === a.name);
      if (old) {
        scene.remove(old.root);
        g.actors.splice(g.actors.indexOf(old), 1);
      }
      g.actors.push(a);
      scene.add(a.root);
      g.arm(g.weapon);
      choose(a.name);
      if (!Object.keys(a.bones).length) switchTab("Rig");
      else {
        rig.match(a, g);
        bindArms66(a);
        switchTab("Animation");
        g.setClip(a.clips.length ? "File / " + a.clips[0].name : "Idle");
        ui();
      }
      note(
        a.cached
          ? "Fox FBX recognized · using optimized unrigged mesh"
          : a.name +
              (a.c.fps66.sample ? " imported · FPS sleeve captured" : " imported · check the arm mapping"),
      );
    } finally {
      busy = false;
    }
  }
  function ui() {
    if (!g.edit) return;
    const a = get(),
      c = C();
    handlers = {};
    serial = 0;
    const top = $("right").scrollTop,
      left = $("left").querySelector(".tree")?.scrollTop || 0;
    $("tabs").onclick = null;
    $("tabs").innerHTML = tabs
      .map((t) =>
        button(
          t,
          () => {
            switchTab(t);
            $("right").scrollTop = 0;
            if (t === "Presets") {
              listDB().catch(g.error);
              readLocal().catch(g.error);
            }
          },
          tab === t ? "active" : "",
        ),
      )
      .join("");
    $("tools").innerHTML =
      button("↶", () => revert(history, future)) +
      button("↷", () => revert(future, history)) +
      button("Save", localSave) +
      button("Test Play", () => leave(true), "accent") +
      button("Exit", () => leave());
    let bones = boneMarker ? a.markers.map((t) => t.name) : Object.keys(a.bones);
    const tree = bones
      .map((k) => {
        let parent = boneMarker ? null : a.bones[k].parent,
          n = 0;
        while (parent?.isBone && n < 5) {
          n++;
          parent = parent.parent;
        }
        return button("  ".repeat(n) + "◇  " + k, () => select(k), target === k ? "active" : "");
      })
      .join("");
    $("left").innerHTML =
      section(
        "Character",
        button("＋ Import FBX / GLB", () => $("modelFile").click(), "wide"),
        '<div class="row">' +
          selectBox(
            g.actors.map((x) => x.name),
            a.name,
            (name) => {
              const arms = tab === "FPS Arms";
              choose(name);
              if (arms) switchTab("FPS Arms");
            },
            "Character",
          ) +
          "</div>" +
          selectBox(
            g.weaponList,
            g.weapon,
            (k) => {
              g.arm(k);
              ui();
            },
            "Weapon",
          ),
        '<input id="modelFile" hidden type="file" accept=".fbx,.glb"><input id="presetFile" hidden type="file" accept=".json">',
      ) +
      section(
        "Transform",
        row(
          ...(target === "@camera" ? ["Move", "Rotate"] : ["Move", "Rotate", "Scale"]).map((s, i) =>
            button(
              ["G", "R", "S"][i] + " " + s,
              () => changeMode(["translate", "rotate", "scale"][i]),
              mode === ["translate", "rotate", "scale"][i] ? "active" : "",
            ),
          ),
        ),
        row(
          ...Object.entries(trNames).map(([k, n]) =>
            button(
              n,
              () => {
                if (k === "@camera" && tab !== "Animation") {
                  switchTab("Camera");
                  $("right").scrollTop = 0;
                  return;
                }
                boneMarker = false;
                select(k);
              },
              k === target ? "active" : "",
            ),
          ),
        ),
      ) +
      section(
        (boneMarker ? "Markers" : "Skeleton") + " · " + bones.length,
        '<div class="tree">' +
          (tree || small("Procedural model · import a GLB or FBX for bone editing.")) +
          "</div>",
        row(
          button("Auto Rig", () => switchTab("Rig")),
          button("Retarget", () => {
            if (!a.imported) return note("Import a character first");
            if (!bones.length) return note("Generate the rig first");
            rig.match(a, g);
            switchTab("Animation");
            g.setClip("Walk");
            timeline();
          }),
        ),
      );
    $("left").querySelector(".tree").scrollTop = left;
    $("modelFile").onchange = (e) => importModel(e.target.files[0]).catch(g.error);
    $("presetFile").onchange = async (e) => {
      try {
        await load(JSON.parse(await e.target.files[0].text()));
      } catch (e) {
        g.error(e);
      }
    };
    $("right").innerHTML = inspect();
    displayScale();
    $("right").scrollTop = top;
    g.selecting = !g.playing;
    g.layoutFn();
    timeline();
    $("hint").textContent =
      "G move · R rotate · S scale · X Y Z axis · Shift fine · I key · MMB orbit · Ctrl Z undo";
  }
  function timeline() {
    $("timeline").innerHTML =
      `<div class="transport"><button id="prev">◀</button><button id="play" class="accent">${g.playing ? "Ⅱ Pause" : "▶ Play"}</button><button id="next">▶</button><button id="loop" class="${g.loop ? "active" : ""}">↻ Loop</button><select aria-label="Animation" id="clip">${options(animClips(), g.clip)}</select><button id="addKey">◆ Key</button><span id="frame"></span><small>30 fps</small><select id="speed">${options(["0.1", "0.25", "0.5", "1", "1.5", "2", "3"], String(g.speed))}</select>× <span style="flex:auto"></span><small>Viewport</small><select id="layout">${options(["Split", "FPS", "TPP"], g.layout)}</select></div><canvas id="tracks"></canvas>`;
    $("clip").onchange = (e) => {
      if (g.rigMode) switchTab("Animation");
      g.setClip(e.target.value);
      ui();
    };
    $("play").onclick = () => {
      if (g.rigMode) {
        switchTab("Animation");
        g.playing = true;
      } else g.playing = !g.playing;
      if (g.time >= g.duration()) g.time = 0;
      g.selecting = !g.playing;
      timeline();
    };
    $("prev").onclick = () => step(-1);
    $("next").onclick = () => step(1);
    $("loop").onclick = () => {
      g.loop = !g.loop;
      timeline();
    };
    $("speed").onchange = (e) => (g.speed = +e.target.value);
    $("layout").onchange = (e) => {
      g.layout = e.target.value;
      ui();
    };
    $("addKey").onclick = () => keyframe();
    const canvas = $("tracks");
    canvas.onpointerdown = (e) => {
      const p = trackPos(e);
      if (p.x < 148) {
        if (p.key) select(p.key);
        return;
      }
      g.playing = false;
      g.selecting = true;
      canvas.setPointerCapture(e.pointerId);
      const list = C().keys[clip()]?.[p.key],
        match = list?.find((t) => Math.abs(t.frame - p.frame) <= 1);
      if (match) {
        push();
        dragKey = { list, match };
      }
      seek(p.frame);
    };
    canvas.onpointermove = (e) => {
      if (!canvas.hasPointerCapture(e.pointerId)) return;
      let p = trackPos(e);
      if (dragKey) {
        dragKey.match.frame = p.frame;
        dragKey.list.sort((a, b) => a.frame - b.frame);
      }
      seek(p.frame);
    };
    canvas.onpointerup = () => {
      if (dragKey) {
        const { list, match } = dragKey;
        for (let k = list.length - 1; k >= 0; k--)
          if (list[k] !== match && list[k].frame === match.frame) list.splice(k, 1);
        draft();
      }
      dragKey = null;
    };
    frameCache = -1;
    drawTimeline();
  }
  const tracks = () => [target.startsWith("@") ? "@object" : target, "@arms", "@gun", "@camera"];
  function trackPos(e) {
    const r = $("tracks").getBoundingClientRect(),
      x = e.clientX - r.left,
      y = e.clientY - r.top;
    return {
      x,
      key: tracks()[Math.floor((y - 22) / ((r.height - 22) / 4))],
      frame: Math.round(clamp((x - 152) / (r.width - 172), 0, 1) * frames()),
    };
  }
  function seek(f) {
    g.time = clamp(f / 30, 0, g.duration());
    get().transition = 0;
    get().springs = {};
    g.playing = false;
    g.selecting = true;
    $("play").textContent = "▶ Play";
    syncInputs();
    drawTimeline();
  }
  function step(dir) {
    seek(frame() + dir);
    g.act(1 / 30);
    g.dyn.tick(1 / 30);
  }
  function drawTimeline() {
    const canvas = $("tracks");
    if (!canvas) return;
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      f = frame(),
      max = frames();
    if (frameCache === f && canvas.width === w * 2 && canvas.height === h * 2) return;
    frameCache = f;
    canvas.width = w * 2;
    canvas.height = h * 2;
    const ctx = canvas.getContext("2d"),
      x = (n) => 152 + (n * (w - 172)) / max,
      dy = (h - 22) / 4;
    ctx.scale(2, 2);
    ctx.font = "12px Arial";
    ctx.fillStyle = "#a8bacc";
    ctx.fillText("TRACKS", 14, 16);
    for (let i = 0; i <= max; i += Math.max(1, Math.ceil((max * 44) / (w - 172)))) {
      ctx.fillStyle = "#92a4b4";
      ctx.fillText(i, x(i) - 3, 16);
      ctx.fillStyle = "#344051";
      ctx.fillRect(x(i), 20, 0.7, h);
    }
    tracks().forEach((key, i) => {
      const y = 22 + i * dy + dy * 0.5;
      ctx.fillStyle = key === target ? "#173f4088" : "#26344077";
      ctx.fillRect(0, 22 + i * dy, w, dy - 1);
      ctx.fillStyle = "#d5e1ea";
      ctx.fillText(suffix(key).slice(0, 20), 14, y + 4);
      const col = i % 2 ? "#f7c66e" : "#4ee5ca";
      ctx.fillStyle = col + "77";
      ctx.fillRect(152, y, w - 172, 1);
      // Small markers are real samples from the source clip. Diamonds are editable offsets.
      if (i === 0 && get().solver) {
        const t = g.foxClips.find((c) => c.name === clip())?.tracks[0];
        ctx.fillStyle = col + "88";
        for (const time of t?.times || []) ctx.fillRect(x(time * 30), y - 2, 1.5, 5);
      }
      for (let t of C().keys[clip()]?.[key] || []) {
        ctx.save();
        ctx.fillStyle = col;
        ctx.translate(x(t.frame), y);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-4, -4, 8, 8);
        ctx.restore();
      }
    });
    ctx.fillStyle = "#ff9448";
    ctx.fillRect(x(f), 0, 1.7, h);
    ctx.fillRect(x(f) - 4, 0, 10, 6);
    $("frame").innerHTML = "Frame <em>" + f + "</em> / " + max;
    if (!g.playing) $("play").textContent = "▶ Play";
  }
  function stop(cancel) {
    if (!change) return;
    if (cancel) {
      let before = JSON.parse(change.prev);
      get().c = before.config;
      get().markers = before.markers;
    } else {
      push(change.prev);
      touched();
    }
    change = null;
    ui();
  }
  function modal() {
    const o = change,
      amount = o.input && Number.isFinite(+o.input) ? +o.input : o.step,
      t = copy(o.base),
      k = o.key;
    const plane = target === "@camera" && k === "p" && o.axis === null && !o.input;
    if (plane) {
      // Unconstrained G follows screen pixels in the TPP orbit plane.
      const pt = g.fps.position.clone().applyMatrix4(tp.matrixWorldInverse);
      const step = (2 * Math.max(0.05, -pt.z) * Math.tan((tp.fov * rad) / 2)) / Math.max(1, el.clientHeight);
      const world = v(o.dx, -o.dy, 0).multiplyScalar(step).applyQuaternion(tp.quaternion);
      const delta = world.applyQuaternion(get().root.quaternion.clone().invert()).toArray();
      t.p = t.p.map((n, i) => n + (o.snap ? Math.round(delta[i] * 20) / 20 : delta[i]));
    } else
      for (const i of o.axis === null ? (k === "s" ? [0, 1, 2] : [k === "p" ? 0 : 1]) : [o.axis]) {
        if (k === "s") {
          const n = o.base.s[i] * (o.input ? amount : 1 + amount);
          t.s[i] = target === "@object" ? n : clamp(n, 0.01, 5);
        } else t[k][i] += amount;
      }
    write(t);
    syncInputs();
    $("hint").textContent =
      "Transform  /  " +
      k.toUpperCase() +
      "   " +
      (plane ? "TPP" : "XYZ"[o.axis] || "") +
      "  " +
      (plane ? t.p.map(fmt).join(" · ") : o.input || fmt(amount)) +
      "      Enter to apply · Esc to cancel";
  }
  window.addEventListener("mousemove", (e) => {
    if (!change) return;
    change.dx += e.movementX * sens(e);
    change.dy += e.movementY * sens(e);
    change.snap = e.ctrlKey;
    change.step += (e.movementX - e.movementY) * (change.key === "r" ? 0.5 : 0.005) * sens(e);
    if (e.ctrlKey) {
      const ds = change.key === "r" ? 5 : 0.05;
      change.step = Math.round(change.step / ds) * ds;
    }
    modal();
  });
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (change) {
        e.stopImmediatePropagation();
        e.preventDefault();
        stop(e.button === 2);
      }
    },
    true,
  );
  window.addEventListener("keydown", (e) => {
    if (!g.edit || busy) return;
    const key = e.key.toLowerCase(),
      ctrl = e.ctrlKey || e.metaKey;
    if (e.target.matches("input:not([type=range]),select,textarea")) {
      if (e.target.dataset.n && ["arrowup", "arrowdown"].includes(key)) {
        e.preventDefault();
        if (!e.repeat) push();
        syncNumber(e.target, +e.target.value + (key === "arrowup" ? 1 : -1) * sens(e) * +e.target.step);
        touched();
      }
      if (key === "enter" || key === "escape") e.target.blur();
      return;
    }
    if (change) {
      e.preventDefault();
      if (key === "escape" || key === "enter") return stop(key === "escape");
      if (["x", "y", "z"].includes(key)) change.axis = "xyz".indexOf(key);
      if (/^[0-9.-]$/.test(key)) change.input += key;
      if (key === "backspace") change.input = change.input.slice(0, -1);
      modal();
      return;
    }
    if (key === "escape" && place) {
      place = null;
      note("Point placement cancelled");
      return;
    }
    if (ctrl && ["z", "y", "s"].includes(key)) {
      e.preventDefault();
      if (key === "s") localSave();
      else if (key === "y" || e.shiftKey) revert(future, history);
      else revert(history, future);
      return;
    }
    if (ctrl) return;
    if (["g", "r", "s"].includes(key)) {
      e.preventDefault();
      const k = { g: "p", r: "r", s: "s" }[key];
      if (target === "@camera" && k === "s") return note("Use FPS FOV to change the field of view");
      if (marker() && k !== "p") return note("Use G to position a marker");
      if (e.altKey) {
        push();
        const t = copy(getTransform());
        t[k] = trx()[k];
        write(t);
        ui();
        touched();
        return;
      }
      changeMode({ g: "translate", r: "rotate", s: "scale" }[key]);
      change = {
        base: copy(getTransform()),
        prev: snapshot(),
        step: 0,
        dx: 0,
        dy: 0,
        snap: false,
        key: k,
        input: "",
        axis: null,
      };
      modal();
    }
    if (key === "i") keyframe();
    if (key === "delete") keyframe(true);
    if (key === "f" && target === "@camera") return focusLens();
    if (key === "f") {
      g.focus();
      ui();
    }
    if (key === " ") {
      e.preventDefault();
      $("play").click();
    }
    if (key === "arrowright" || key === "arrowleft") {
      e.preventDefault();
      step(key === "arrowright" ? 1 : -1);
    }
  });
  return { start };
}
