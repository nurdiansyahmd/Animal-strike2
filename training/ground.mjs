import { rangeFX } from "./muzzle.mjs";
import { camera65, driveCamera } from "./camera.mjs";
import * as T from "three";
import { GLTFLoader } from "/vendor/feedworks/GLTFLoader.js";
import { createHands } from "/src/render/hands578.mjs";
import { solver579 } from "/src/render/fox-motion579.mjs";
import { v, group, parts, gun, arena, label, shadow, rad } from "./art.mjs";
import { legacyBody } from "./roster.mjs";
import { cloneRig } from "./lib/clone.mjs";
import {
  surface,
  resetPose,
  actor,
  equip,
  animate,
  sample579,
  clips579,
  values,
  apply,
  blend,
} from "./actors.mjs";
import { physics } from "./dynamics.mjs";
const $ = (id) => document.getElementById(id),
  clamp = T.MathUtils.clamp,
  esc = (x) =>
    String(x).replace(
      /[&<>"']/g,
      (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[x],
    );
const options = (list, key) =>
  list.map((k) => `<option value="${esc(k)}" ${k === key ? "selected" : ""}>${esc(k)}</option>`).join("");
let toastTimer;
function note(t) {
  $("toast").textContent = t;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").hidden = true), 3500);
}
function error(e) {
  console.error(e);
  note(e.message || e);
}
const scene = new T.Scene(),
  vm = new T.Scene(),
  fps = new T.PerspectiveCamera(68, 1, 0.02, 240),
  tp = new T.PerspectiveCamera(42, 1, 0.015, 240),
  vc = new T.PerspectiveCamera(68, 1, 0.008, 8);
const g = {
  $,
  esc,
  options,
  note,
  error,
  scene,
  vm,
  fps,
  tp,
  vc,
  actors: [],
  edit: false,
  page: "Range",
  clip: "Aim",
  time: 0,
  playing: true,
  loop: true,
  layout: "Split",
  speed: 1,
  weapon: "ak17",
  mouse: 0,
  impulse: 0,
  ratio: 50,
  choose,
  arm,
  layoutFn: layout,
  setClip,
  duration,
  range,
  loadStudio,
  draw,
  refresh: () => {},
  sample,
  act,
  shoot,
  api,
  focus,
  reset: () => dyn?.restore(),
};
let renderer,
  pv,
  armory,
  hands,
  dyn,
  gunVM,
  stage,
  inside = false,
  loaded = false,
  studio,
  token,
  playtest = false,
  showHits = false;
const keys = new Set(),
  load = new GLTFLoader(),
  guns = {},
  ray = new T.Raycaster(),
  station = v(0, 0, 2),
  spawn = v(),
  boards = [],
  boardLayer = group(),
  hitLayer = group(),
  signs = group(),
  fxLayer = group();
scene.add(boardLayer, hitLayer, signs, fxLayer);
const barrelFX = rangeFX(fxLayer);
let landTime = 0;
let yaw = 0,
  pitch = 0,
  vert = 0,
  cycle = 0,
  distance = 10,
  hp = 100,
  score = 0,
  shots = 0,
  moving = false,
  aim = false,
  trigger = false,
  resetAt = 0,
  wait = 0,
  reloading = 0,
  kick = 0,
  currentHP = 100,
  ammo = 30,
  playTime = 0,
  marker = 0,
  headOnly = false,
  infinite = true;
const state = () => g.a.c,
  weaponData = () => pv.weapons[g.weapon];
function mode() {
  return g.edit && !playtest;
}
function layout() {
  const split = mode() && g.layout === "Split",
    first = mode() ? g.layout !== "TPP" : g.page !== "Roster" && g.page !== "Orbit";
  $("fps").hidden = !first;
  $("tpp").hidden = first && !split;
  $("fps").style.flex = split ? g.ratio : 1;
  $("tpp").style.flex = split ? 100 - g.ratio : 1;
  $("sync").style.left = (split ? g.ratio : 50) + "%";
  $("label").textContent =
    g.page === "Roster" && !mode()
      ? g.a.imported
        ? "ROSTER  /  10 + IMPORT + 1"
        : "ROSTER  /  10 + 1"
      : "TPP  /  Orbit";
}
function duration() {
  return g.clip.startsWith("File / ") ? g.a.fileAction?.getClip().duration || 1 : clips579[g.clip] || 1;
}
function setClip(clip, play = true) {
  g.a.lensState = {};
  blend(g.a);
  g.clip = clip;
  g.playing = play;
  g.time = 0;
  dyn?.restore();
  const file = g.a.clips.find((a) => "File / " + a.name === clip);
  g.a.fileAction?.stop();
  g.a.fileAction = null;
  if (file) {
    const a = g.a;
    a.mixer ??= new T.AnimationMixer(a.model);
    a.fileAction = a.mixer.clipAction(file);
    a.fileAction.reset().play();
    a.fileAction.paused = true;
  }
}
function arm(id) {
  if (!Object.hasOwn(pv.weapons, id)) return;
  barrelFX.clear();
  g.weapon = id;
  guns[id] ??= gun(id, pv, armory);
  for (let a of g.actors) equip(a, id, guns[id]);
  if (gunVM) vm.remove(gunVM);
  gunVM = guns[id].clone();
  vm.add(gunVM);
  ammo = 30;
  reloading = 0;
  g.noGun = false;
}
function choose(a) {
  dyn?.restore();
  g.a = a;
  g.noGun = false;
  setClip(g.clip.startsWith("File / ") ? "Idle" : g.clip);
  g.checkArms = false;
  for (const other of g.actors) {
    other.root.visible = other === a;
    other.root.rotation.set(0, 0, 0);
    other.root.position.copy(station);
  }
  focus();
  g.refresh();
}
function focus() {
  const c = state();
  c.yaw = -42;
  c.tilt = 8;
  // Fit framing to the actual transform without changing the model or its keys.
  const t = values(c, g.clip, "@object", g.time * 30);
  const [x, y, z] = t.s;
  const aspect = Math.max(0.25, tp.aspect || 1);
  const halfView = Math.tan((c.tpp * rad) / 2);
  const width = (0.86 * Math.max(x, z)) / aspect;
  c.distance = Math.max(0.06, Math.max(1.2 * y, width) / halfView + 0.62 * Math.max(x, z));
  c.target = t.p[1] + 1.05 * y;
}
function sample() {
  const c = state(),
    isFile = g.clip.startsWith("File / "),
    m = sample579(isFile ? "Idle" : g.clip, g.time);
  m.lh = armory[g.weapon]?.[0] ?? null;
  const w = weaponData();
  m.melee ||= w.type === "melee";
  m.thrown ||= ["grenade", "smoke"].includes(w.type);
  if (m.melee || m.thrown) m.lh = null;
  if (mode()) {
    if (m.forward) m.forward *= c.step;
    if (m.side) m.side *= c.step;
    m.strideHeight = c.lift;
    m.leanOffset = c.lean * rad;
    m.lh = m.lh == null ? null : c.grip;
  } else if (g.page !== "Roster" && g.page !== "Orbit") {
    m.forward = spawn.z;
    m.side = spawn.x;
    m.air = vert !== 0 ? 0.85 : 0;
    m.crouch = keys.has("KeyC") || keys.has("ControlLeft") ? 1 : 0;
    m.phase = cycle;
    m.land = Math.sin((Math.PI * landTime) / 0.245);
    m.pitch = pitch;
    m.aim = aim ? 1 : 0;
    m.kick = kick;
    m.reload = reloading ? 1 - reloading / 2.2 : 0;
    m.swing = m.melee ? kick : 0;
    m.armed = true;
    m.breath = Math.sin(playTime * 2.4);
    m.time = playTime;
  }
  return m;
}
function act(dt = 0) {
  const a = g.a,
    c = state(),
    m = sample(),
    frame = g.time * 30;
  if (g.page === "Roster" && !mode()) {
    for (const other of g.actors) if (other.root.visible) animate(other, g, m, dt);
  } else if (dyn.puppet !== a) animate(a, g, m, dt);
  g.impulse = 0;
  const ct = values(c, g.clip, "@camera", frame);
  const point = a.root.position;
  if (!g.baking && (mode() || g.page === "Range" || g.page === "Dynamics"))
    driveCamera(g, a, ct, m, dt, mode() ? (m.pitch || 0) * 0.45 : pitch, mode() ? 0 : yaw, dyn.castLens);
  fps.fov = c.fov - (aim ? 15 : 0);
  vc.fov = c.weaponFov - (aim ? 12 : 0);
  const base = weaponData()[aim ? "ads" : "hip"]?.base || weaponData().hip.base;
  new T.Matrix4().fromArray(base).decompose(gunVM.position, gunVM.quaternion, gunVM.scale);
  const reload = m.reload || 0,
    roll = Math.sin(reload * Math.PI),
    bounce = Math.sin(m.phase * 2) * 0.012 * Math.hypot(m.forward || 0, m.side || 0);
  const family66 = m.melee
    ? "knife"
    : m.thrown
      ? "other"
      : weaponData().type === "secondary"
        ? "pistol"
        : "rifle";
  const [px, py, pz, ry, rx, rz] = globalThis.ASFps66.pose(c.fps66, family66, aim ? 1 : 0);
  gunVM.position.add(v(px, py, pz));
  gunVM.rotation.x += rx;
  gunVM.rotation.y += ry;
  gunVM.rotation.z += rz;
  gunVM.position.y += bounce - 0.062 * roll + 0.002 * Math.sin(g.time * 4);
  gunVM.position.z += (m.kick || 0) * 0.062;
  gunVM.rotation.x += 0.26 * roll + 0.09 * (m.kick || 0) + 0.88 * (m.swing || 0);
  gunVM.rotation.z -= roll * 0.62;
  apply(gunVM, values(c, g.clip, "@arms", frame), true);
  gunVM.updateMatrix();
  const check = g.edit && g.checkArms;
  gunVM.visible = !g.noGun && !check;
  let mag = gunVM.getObjectByName("Magazine");
  if (mag) mag.position.y = -0.17 * roll * roll;
  hands.begin();
  hands.dress(a.name, c.outfit66, c.fps66, performance.now() / 1000);
  if (check) {
    vc.fov = 30;
    hands.inspect(0.96 + 0.28 * Math.sin(performance.now() * 0.0015), vc.aspect || 1);
  } else if (!g.noGun)
    hands.weapon(m.lh != null ? gunVM.matrix.elements : null, gunVM.matrix.elements, {
      lh: m.lh ?? -0.2,
      grip: "rifle",
      reload,
      kick: m.kick || 0,
      swing: m.swing,
      tool: m.melee,
      thrown: m.thrown,
      pistol: weaponData().type === "secondary",
    });
  if (g.page === "Roster" && !mode()) {
    const centre = g.a.imported ? 15.1 : 16;
    tp.fov = (2 * Math.atan((g.a.imported ? 11.85 : 10.85) / (12 * Math.max(0.28, tp.aspect)))) / rad;
    tp.position.set(centre, 2.2, 7.4);
    tp.lookAt(centre, 1.14, -4.6);
  } else {
    const target = point.clone().add(v(0, c.target, 0)),
      d = c.distance,
      y = c.yaw * rad,
      t = c.tilt * rad;
    tp.fov = c.tpp;
    tp.position
      .copy(target)
      .add(v(Math.sin(y) * Math.cos(t), Math.sin(t), -Math.cos(y) * Math.cos(t)).multiplyScalar(d));
    tp.lookAt(target);
  }
  tp.far = Math.max(240, c.distance * 4);
  g.distance = c.distance;
  g.studioTick?.(m, dt);
}
function draw() {
  const { width: w, height: h } = renderer.domElement.getBoundingClientRect();
  if (!w || !h) return;
  if (renderer.domElement.clientWidth !== g.w || renderer.domElement.clientHeight !== g.h) {
    g.w = w;
    g.h = h;
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(Math.min(1.4, devicePixelRatio || 1));
  }
  renderer.info.reset();
  renderer.setScissorTest(true);
  for (const [id, cam] of [
    ["fps", fps],
    ["tpp", tp],
  ]) {
    const r = $(id).getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const x = Math.round(r.left),
      y = Math.round(h - r.bottom),
      rw = Math.round(r.width),
      rh = Math.round(r.height);
    renderer.setScissor(x, y, rw, rh);
    renderer.setViewport(x, y, rw, rh);
    renderer.clear();
    cam.aspect = rw / rh;
    cam.updateProjectionMatrix();
    const hidden = cam === fps && g.a.root.visible;
    const decor = g.overlay?.visible;
    if (hidden) g.a.root.visible = false;
    if (g.overlay && cam === fps) g.overlay.visible = false;
    barrelFX.draw(g, cam, gunVM, vc);
    renderer.render(scene, cam);
    if (hidden) g.a.root.visible = true;
    if (g.overlay) g.overlay.visible = decor;
    if (cam === fps) {
      vc.aspect = cam.aspect;
      vc.updateProjectionMatrix();
      renderer.clearDepth();
      renderer.render(vm, vc);
    }
  }
  renderer.setScissorTest(false);
}
function makeBoard() {
  const t = group(),
    s = new T.MeshStandardMaterial({ color: 0x243546 }),
    plate = new T.Mesh(new T.BoxGeometry(1.35, 1.5, 0.085), s);
  plate.position.y = 1.46;
  t.add(plate);
  const post = new T.Mesh(new T.BoxGeometry(0.12, 1.2, 0.14), s);
  post.position.y = 0.54;
  t.add(post);
  for (let i = 0; i < 6; i++) {
    let o = new T.Mesh(
      new T.CircleGeometry(0.6 - 0.096 * i, 48),
      new T.MeshBasicMaterial({ color: [0xf5ecd7, 0xb54727, 0xf5ecd7, 0x263d4e, 0xf5ecd7, 0xe25724][i] }),
    );
    o.position.set(0, 1.5, 0.045 + i * 0.003);
    o.userData.ring = i;
    t.add(o);
  }
  t.add(shadow(1.6));
  boards.push(t);
  boardLayer.add(t);
}
function clearHits() {
  for (const m of [...hitLayer.children]) {
    m.geometry.dispose();
    m.material.dispose();
    m.removeFromParent();
  }
}
function rebuildHit() {
  clearHits();
  for (let [name, x, y, z, w, h, d, mult] of state().hit) {
    const o = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshBasicMaterial({
        wireframe: true,
        color: { Head: 0xff634a, Chest: 0xffac31, Legs: 0xc77dff }[name],
        depthTest: false,
      }),
    );
    o.position.set(x, y, z);
    o.userData = { mult, name };
    o.renderOrder = 8;
    hitLayer.add(o);
  }
}
g.rebuildHit = rebuildHit;
function targetReset() {
  if (g.dummy) {
    g.dummy.removeFromParent();
    for (const { mat } of g.targetActor.materials) mat.dispose();
    const sh = g.targetActor.sh;
    sh.geometry.dispose();
    sh.material.map?.dispose();
    sh.material.dispose();
    g.dummy.traverse((o) => o.skeleton?.dispose());
  }
  dyn.restore();
  const a = g.a;
  resetPose(a);
  const model = cloneRig(a.model),
    mats = new Map();
  function copy(m) {
    if (!mats.has(m)) mats.set(m, m.clone());
    return mats.get(m);
  }
  model.traverse((o) => {
    if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(copy) : copy(o.material);
  });
  const target = actor(a.name, model);
  target.c = structuredClone(a.c);
  target.imported = a.imported;
  target.retarget = a.retarget;
  g.targetActor = target;
  g.dummy = target.root;
  scene.add(g.dummy);
  g.dummy.position.set(0, 0, 2 - distance);
  g.dummy.rotation.y = Math.PI;
  currentHP = 100;
  resetAt = 0;
  marker = 0;
  $("hit").textContent = "";
}
function targetTick(dt = 0) {
  const active = g.page === "Range" && !mode();
  for (const it of dyn.items) {
    it.obj.visible = it.sh.visible = mode() || g.page !== "Roster";
  }
  g.dummy.visible = active;
  boardLayer.visible = active || mode();
  if (mode()) boards.forEach((o, i) => o.position.set(i ? 2.1 : -2.1, 0, -6));
  hitLayer.visible = (active && showHits) || (mode() && g.showBoxes);
  if (active) {
    const a = g.targetActor;
    if (resetAt && playTime >= resetAt) {
      dyn.restore();
      currentHP = 100;
      resetAt = 0;
      stats();
    }
    if (dyn.puppet !== a) {
      if (currentHP > 0) g.dummy.position.set(moving ? Math.sin(playTime * 1.6) * 2.6 : 0, 0, 2 - distance);
      const clip =
        currentHP <= 0
          ? "Down"
          : moving
            ? Math.cos(playTime * 1.6) > 0
              ? "StrafeLeft"
              : "StrafeRight"
            : "Idle";
      const time = clip === "Down" ? Math.min(1.29, playTime - resetAt + 1.7) : playTime % clips579[clip];
      animate(a, { clip, time, source: g.source, noGun: true, distance }, sample579(clip, time), dt);
      a.object.updateWorldMatrix(true, false);
      a.object.matrixWorld.decompose(hitLayer.position, hitLayer.quaternion, hitLayer.scale);
    }
    hitLayer.visible = showHits && currentHP > 0;
    for (const { mat, color } of a.materials) {
      mat.color.copy(color);
      if (marker > 0) mat.color.lerp(new T.Color(0xff7755), 0.65);
    }
    boards.forEach((o, i) => o.position.set(i === 0 ? -3.85 : 3.85, 0, 2 - distance));
  } else if (mode()) {
    g.a.object.updateWorldMatrix(true, false);
    g.a.object.matrixWorld.decompose(hitLayer.position, hitLayer.quaternion, hitLayer.scale);
  }
}
function stats() {
  if (g.page === "Range")
    $("info").innerHTML =
      `<strong>${infinite ? "∞" : ammo}</strong> &nbsp; / &nbsp; ${shots} shots<br>${score} hits &nbsp; · &nbsp; ${Math.max(0, currentHP)} HP`;
  else
    $("info").textContent =
      g.page === "Roster"
        ? g.a.imported
          ? g.a.name + "  /  10 characters + reference"
          : "10 characters  /  1.80 m standard"
        : g.page === "Orbit"
          ? "Drag to rotate · Wheel to zoom"
          : "Shoot twice to break a crate";
}
function shoot() {
  if (wait > 0 || reloading > 0 || g.noGun || (!["Range", "Dynamics"].includes(g.page) && !playtest)) return;
  if (!infinite && ammo <= 0) {
    reloading = 2.2;
    return;
  }
  if (!infinite) ammo--;
  wait = weaponData().type === "melee" ? 0.42 : 0.16;
  shots++;
  kick = 1;
  fps.updateMatrixWorld(true);
  ray.setFromCamera({ x: 0, y: 0 }, fps);
  ray.far = weaponData().type === "melee" ? 2.1 : 130;
  hitLayer.updateMatrixWorld(true);
  boardLayer.updateMatrixWorld(true);
  const list = dyn.items.map((x) => x.obj);
  if (g.page === "Range") {
    list.push(boardLayer);
    if (currentHP > 0) list.push(hitLayer);
  }
  const hit = ray.intersectObjects(list, true)[0];
  barrelFX.fire(g.weapon, ray.ray, hit);
  if (hit) {
    let obj = hit.object,
      txt = "";
    if (obj.userData.mult) {
      if (!headOnly || obj.userData.name === "Head") {
        let damage = Math.round(32 * obj.userData.mult);
        currentHP -= damage;
        score++;
        txt = obj.userData.name + "  −" + damage;
        if (currentHP <= 0) {
          txt += "  KO";
          resetAt = playTime + 1.7;
          dyn.fall(g.targetActor, ray.ray.direction);
        }
      } else txt = "Head only";
    } else if (dyn.hit(obj, ray.ray.direction, hit.point)) txt = "Impact";
    else {
      score++;
      txt = "+" + (obj.userData.ring ?? 0) * 10;
    }
    $("hit").textContent = txt;
    marker = 0.28;
  }
  stats();
}
function setPage(page) {
  barrelFX.clear();
  g.page = page;
  aim = trigger = false;
  reloading = kick = wait = 0;
  keys.clear();
  playtest = false;
  g.playtest = false;
  g.rigMode = false;
  g.noGun = false;
  g.showBoxes = false;
  dyn.restore();
  g.a.root.position.copy(station);
  yaw = pitch = vert = landTime = 0;
  station.set(page === "Dynamics" ? 18 : 0, 0, page === "Dynamics" ? 0 : 2);
  if (page === "Dynamics") yaw = Math.PI;
  for (let [i, a] of g.actors.entries()) {
    a.root.visible = page === "Roster" ? !a.imported || a === g.a : a === g.a;
    if (page === "Roster") {
      a.root.position.set(a.imported ? 5.2 : 7 + i * 1.8, 0.02, -4.6);
      a.root.rotation.y = Math.PI;
    } else {
      a.root.position.copy(station);
      a.root.rotation.y = yaw;
    }
  }
  setClip(page === "Roster" ? "Idle" : "Aim");
  signs.visible = page === "Roster";
  g.importLabel.visible = !!g.a.imported;
  g.stage.structures.visible = page !== "Roster";
  layout();
  rebuildHit();
  if (page === "Range") targetReset();
  targetTick();
}
function range(page = "Range", test = false) {
  g.edit = false;
  $("shell").className = "";
  $("title").textContent = "Training Ground";
  setPage(page);
  playtest = test;
  g.playtest = test;
  $("tabs").innerHTML = ["Range", "Roster", "Orbit", "Dynamics"]
    .map(
      (x) =>
        `<button data-page="${x}" class="${page === x ? "active" : ""}">${x === "Roster" ? "Compare" : x}</button>`,
    )
    .join("");
  $("tabs").onclick = (e) => {
    if (e.target.dataset.page) range(e.target.dataset.page, test);
  };
  $("tools").innerHTML =
    '<button id="studio" class="accent">' +
    (test ? "Back to Studio" : "Character Studio") +
    '</button><a href="/">Lobby ↗</a>';
  $("studio").onclick = () => (studio ? enter() : loadStudio());
  const view = page === "Roster" || page === "Orbit";
  $("deck").innerHTML =
    (view
      ? `<label>Motion<select id="motion">${options(Object.keys(clips579), g.clip)}</select></label>`
      : "") +
    (["Range", "Orbit"].includes(page)
      ? `<select id="subject" aria-label="Character">${options(
          g.actors.map((o) => o.name),
          g.a.name,
        )}</select>`
      : "") +
    (page !== "Roster"
      ? `<select id="weapon" aria-label="Weapon">${options(Object.keys(pv.weapons), g.weapon)}</select>`
      : "") +
    (page === "Range"
      ? `<select id="distance" aria-label="Distance">${[5, 10, 20, 30, 50, 100].map((n) => "<option " + (n === distance ? "selected" : "") + ' value="' + n + '">' + n + " m</option>").join("")}</select>` +
        [
          ["moving", "Moving", moving],
          ["boxes", "Hitbox", showHits],
          ["head", "Head only", headOnly],
          ["inf", "∞ Ammo", infinite],
        ]
          .map(([k, n, on]) => `<label><input id="${k}" type="checkbox" ${on ? "checked" : ""}>${n}</label>`)
          .join("")
      : "") +
    (page === "Dynamics" ? '<button id="drop">Drop weapon · G</button>' : "") +
    '<button id="reset">Reset</button>';
  const on = (id, fn) => {
    if ($(id)) $(id).onchange = (e) => fn(e.target);
  };
  on("motion", (e) => setClip(e.value));
  on("subject", (e) => {
    choose(g.actors.find((a) => a.name === e.value));
    if (page === "Range") {
      targetReset();
      rebuildHit();
      targetTick();
      stats();
    }
  });
  on("weapon", (e) => arm(e.value));
  on("distance", (e) => {
    distance = +e.value;
    dyn.restore();
    currentHP = 100;
    resetAt = 0;
    targetTick();
    stats();
  });
  on("moving", (e) => (moving = e.checked));
  on("boxes", (e) => (showHits = e.checked));
  on("head", (e) => (headOnly = e.checked));
  on("inf", (e) => (infinite = e.checked));
  if ($("drop")) $("drop").onclick = drop;
  $("reset").onclick = () => {
    currentHP = 100;
    resetAt = score = shots = 0;
    ammo = 30;
    dyn.reset();
    if (page === "Orbit") focus();
    range(page, test);
  };
  $("hint").textContent =
    page === "Roster"
      ? "Compare silhouettes on a 10 cm grid · Use Orbit for a closer look"
      : view
        ? "Drag to orbit • Scroll to zoom • Character height reference is 1.80 m"
        : "Click to capture · WASD move · Shift walk · C crouch · Space jump · Click fire · RMB aim · R reload · G drop · Esc release";
  stats();
}
function drop() {
  if (g.noGun) {
    g.noGun = false;
    return;
  }
  let d = fps.getWorldDirection(v());
  dyn.drop(
    gunVM,
    fps.position
      .clone()
      .addScaledVector(d, 0.75)
      .add(v(0, -0.14, 0)),
    d,
  );
  g.noGun = true;
  note("Weapon dropped • G to equip another");
}
function move(dt) {
  const y = keys.has("KeyW") - keys.has("KeyS"),
    s = keys.has("KeyD") - keys.has("KeyA"),
    walk = keys.has("ShiftLeft") || keys.has("KeyC");
  spawn
    .set(s, 0, y)
    .normalize()
    .multiplyScalar(walk ? 0.45 : 1);
  const p = g.a.root.position,
    l = dt * 5.3,
    d = v(spawn.x, 0, -spawn.z)
      .applyAxisAngle(v(0, 1, 0), yaw)
      .multiplyScalar(l);
  for (let k of ["x", "z"]) {
    p[k] += d[k];
    if (
      dyn.walls.some(([x, z, w, h]) => Math.abs(x - p.x) < w * 0.5 + 0.33 && Math.abs(z - p.z) < h * 0.5 + 0.33)
    )
      p[k] -= d[k];
  }
  p.x = clamp(p.x, -13, 26);
  p.z = clamp(p.z, -105, 11);
  landTime = Math.max(0, landTime - dt);
  if (keys.has("Space") && p.y <= 0) vert = 4.3;
  if (p.y > 0 || vert) {
    vert -= 11.5 * dt;
    p.y += dt * vert;
    if (p.y <= 0) {
      landTime = 0.245;
      p.y = 0;
      vert = 0;
    }
  }
  cycle += dt * 11 * spawn.length();
  g.a.root.rotation.y = yaw;
}

async function api(path, body) {
  const r = await fetch("/api/studio/" + path, {
    method: body ? "PUT" : "GET",
    cache: "no-store",
    headers: { Authorization: token || "", "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw Error((await r.json().catch(() => ({}))).error || "Server error");
  if (path.endsWith(".mjs")) {
    const code = (await r.text()).replace(
      /from\s*(['"])\//g,
      (_, quote) => "from " + quote + location.origin + "/",
    );
    const url = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
    try {
      return await import(url);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return r.json();
}
function enter() {
  if (document.pointerLockElement) document.exitPointerLock();
  keys.clear();
  aim = trigger = false;
  setPage("Orbit");
  g.edit = true;
  $("shell").className = "edit";
  $("title").textContent = "Character Studio";

  layout();
  studio.start();
}
async function loadStudio(key = "") {
  const login = $("login");
  try {
    let jwt;
    try {
      if (localStorage.getItem("animalStrike.authMode") !== "guest")
        jwt = JSON.parse(localStorage.getItem("animalStrike.session") || "null")?.access_token;
    } catch {}
    token = key ? "Studio " + key : jwt ? "Bearer " + jwt : "";
    if (!token) {
      login.showModal();
      return;
    }
    g.user = await api("session");
    $("secret").value = "";
    login.close();
    note("Loading Character Studio…");
    const [editor, rig] = await Promise.all([api("editor.mjs"), api("rig.mjs")]);
    studio = editor.init(g, rig);
    enter();
  } catch (e) {
    if (e.message.includes("administrator")) {
      $("denied").textContent = key
        ? "Access denied. Check the key and server settings."
        : "This account does not have editor access.";
      if (!login.open) login.showModal();
    } else error(e);
  }
}
$("auth").onsubmit = (e) => {
  e.preventDefault();
  loadStudio($("secret").value);
};
$("cancel").onclick = () => $("login").close();
$("sync").onclick = () => {
  g.layout = "TPP";
  layout();
  g.refresh();
};
function bind() {
  const el = $("fps");
  el.oncontextmenu = (e) => e.preventDefault();
  el.onpointerdown = (e) => {
    if (mode()) return;
    if (
      document.pointerLockElement !== el &&
      e.pointerType === "mouse" &&
      el.requestPointerLock &&
      !g.dragOnly
    ) {
      try {
        el.requestPointerLock()?.catch(() => {
          g.dragOnly = true;
          note("Drag to look around");
        });
      } catch {
        g.dragOnly = true;
      }
      return;
    }
    if (e.button === 2) aim = true;
    else {
      trigger = true;
      shoot();
    }
  };
  document.onpointerlockerror = () => {
    g.dragOnly = true;
  };
  document.onpointerlockchange = () => {
    trigger = aim = false;
    keys.clear();
  };
  window.addEventListener("mousemove", (e) => {
    if (!mode() && (document.pointerLockElement === el || (g.dragOnly && e.target === el && e.buttons))) {
      yaw -= e.movementX * 0.002;
      pitch = clamp(pitch - e.movementY * 0.002, -1.32, 1.32);
    }
  });
  let orbit;
  const o = $("tpp");
  o.oncontextmenu = (e) => e.preventDefault();
  o.addEventListener("pointerdown", (e) => {
    if (e.defaultPrevented || g.gizmo?.axis || g.painting || (mode() && e.button === 0 && g.selecting)) return;
    orbit = [e.clientX, e.clientY, e.shiftKey, e.ctrlKey];
    o.setPointerCapture(e.pointerId);
  });
  window.addEventListener("pointermove", (e) => {
    if (!orbit || g.gizmo?.dragging) return;
    const c = state(),
      [x, y, pan, zoom] = orbit;
    orbit[0] = e.clientX;
    orbit[1] = e.clientY;
    if (zoom) c.distance = Math.max(0.06, c.distance + (e.clientY - y) * 0.016);
    else if (pan) c.target = c.target + (e.clientY - y) * 0.004;
    else {
      c.yaw += (e.clientX - x) * 0.4;
      c.tilt = clamp(c.tilt + (e.clientY - y) * 0.36, -30, 82);
    }
  });
  window.addEventListener("pointerup", () => {
    if (orbit && mode()) g.refreshOrbit?.();
    orbit = null;
    aim = trigger = false;
  });
  o.onwheel = (e) => {
    e.preventDefault();
    if (g.page === "Roster" && !mode()) return;
    state().distance = Math.max(0.06, state().distance * Math.exp(clamp(e.deltaY * 0.001, -1, 1)));
    g.refreshOrbit?.();
  };
  window.addEventListener("blur", () => {
    keys.clear();
    aim = trigger = false;
    orbit = null;
  });
  window.addEventListener("keydown", (e) => {
    if (mode() || $("login").open || e.target.matches("input,textarea")) return;
    if (e.code === "Space") e.preventDefault();
    keys.add(e.code);
    if (e.repeat) return;
    if (e.code === "KeyR" && !reloading) reloading = 2.2;
    if (e.code === "KeyG" && ["Dynamics", "Range"].includes(g.page)) drop();
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
}
let then = 0,
  n = 0,
  measured = 0;
function tick(t) {
  if (g.baking) {
    requestAnimationFrame(tick);
    return;
  }
  let dt = Math.min(0.075, Math.max(0, (t - then) * 0.001));
  then = t;
  playTime += dt;
  barrelFX.tick(dt);
  wait -= dt;
  kick = Math.max(0, kick - dt * 7);
  if (marker > 0 && (marker -= dt) <= 0) $("hit").textContent = "";
  if (reloading > 0) {
    reloading = Math.max(0, reloading - dt);
    if (!reloading) {
      ammo = 30;
      stats();
    }
  }
  if (!mode() && ["Range", "Dynamics"].includes(g.page)) move(dt);
  if (g.playing) {
    g.time += dt * g.speed * state().pace;
    if (g.time >= duration()) {
      if (g.loop) g.time %= duration();
      else {
        g.time = duration();
        g.playing = false;
      }
    }
  }
  act(!mode() || g.playing ? dt : 0);
  if (trigger && !mode()) shoot();
  targetTick(dt);
  dyn.tick(!mode() || g.playing ? dt : 0);
  draw();
  if (!mode() && $("info") && currentHP === 100 && resetAt === 0 && $("info").innerText.includes(" 0 HP"))
    stats();
  n++;
  if (t - measured > 650) {
    $("metrics").textContent =
      `${Math.round((n * 1000) / (t - measured))} fps   ·   ${renderer.info.render.calls} calls   ·   ${(renderer.info.render.triangles / 1000).toFixed(0)}k tris   ·   v6.6.0`;
    n = 0;
    measured = t;
  }
  requestAnimationFrame(tick);
}
async function init() {
  renderer = new T.WebGLRenderer({
    canvas: $("world"),
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.autoClear = false;
  renderer.info.autoReset = false;
  g.renderer = renderer;
  g.stage = arena(scene);
  vm.add(new T.HemisphereLight(0xffffff, 0xeee1cf, 1.55));
  const key = new T.DirectionalLight(0xfff1de, 2);
  key.position.set(-2, 6, 2);
  vm.add(key);
  const read = async (p) => {
    const r = await fetch(p, p.startsWith("/api/") ? { cache: "no-store" } : {});
    if (!r.ok) throw Error("Unable to load " + p);
    return r.json();
  };
  let fox, gloves, published, profiles, fpsProfiles;
  [pv, armory, dyn, fox, gloves, published, profiles, fpsProfiles] = await Promise.all([
    read("/editor/preview-data.json"),
    read("armory.json"),
    physics(scene),
    load.loadAsync("/Assets/models/characters/Fox579.glb"),
    load.loadAsync("/Assets/models/arms/Emberclaw578.glb"),
    read("/api/studio/published").catch(() => null),
    read("/api/studio/cameras").catch(() => ({})),
    read("/api/studio/arms").catch(() => ({})),
  ]);
  g.importLabel = label("IMPORT", 5.2, 0.19, -3.9, 1.63, 51, "#102f30", "#ffb25c");
  signs.add(g.importLabel);
  g.cameraProfiles = profiles;
  g.fpsProfiles = fpsProfiles;
  let outfits = {};
  try {
    outfits = JSON.parse(localStorage.getItem("animalStrike.equipment") || "{}");
  } catch {}
  g.pv = pv;
  g.dyn = dyn;
  hands = createHands(T, vm, gloves, () => {});
  for (let [i, name] of pv.animals.entries()) {
    const model =
      name === "fox"
        ? fox.scene
        : legacyBody(pv.bodies[pv.weapons.ak17.world[name].body].map((j) => pv.bodyParts[j]));
    const a = actor(name, model);
    const api = globalThis.ASFps66;
    a.c.fps66 = api.local(name) || api.profile(fpsProfiles[name]) || api.defaults();
    a.c.outfit66 = api.outfit(outfits, name);
    if (a.c.outfit66 !== "Standard") surface(a);
    a.c.object.s = camera65.validScale(published?.[name]) ? published[name].slice() : [1, 1, 1];
    Object.assign(a.c, camera65.profile(profiles[name]) || {});
    a.baseScale = published ? [...a.c.object.s] : null;
    scene.add(a.root);
    g.actors.push(a);
    if (name === "fox") {
      g.fox = a;
      g.source = solver579(T, model.clone(true));
      g.foxClips = fox.animations;
    }
    signs.add(
      label(
        name.toUpperCase(),
        7 + i * 1.8,
        0.19,
        -3.9,
        1.63,
        51,
        name === "fox" ? "#102f30" : "#eef4fa",
        name === "fox" ? "#56e6cc" : "#1c3244",
      ),
    );
  }
  window.addEventListener("storage", async (e) => {
    if (e.key !== "as651:scale") return;
    try {
      const table = await read("/api/studio/published");
      for (const a of g.actors) {
        if (a.imported || !camera65.validScale(table[a.name]) || a.scaleStatus?.kind === "saving") continue;
        const untouched = !a.baseScale || a.c.object.s.every((n, i) => n === a.baseScale[i]);
        if (untouched && !g.edit && !g.playtest) a.c.object.s = table[a.name].slice();
        a.baseScale = table[a.name].slice();
        a.scaleStatus = null;
      }
    } catch {
      note("Server scale unavailable. Keeping current values.");
    }
  });
  pv.weapons.ak17mk2 = { ...pv.weapons.ak17, name: "AK17 Mk2" };
  g.weaponList = Object.keys(pv.weapons);
  arm("ak17");
  choose(g.fox);
  makeBoard();
  makeBoard();
  bind();
  range();
  $("splash").remove();
  loaded = true;
  tick(performance.now());
}
init().catch((e) => {
  error(e);
  if ($("progress")) $("progress").textContent = "Unable to load range · " + e.message;
});
