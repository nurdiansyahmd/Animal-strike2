import * as T from "three";
import { GLTFLoader } from "/vendor/feedworks/GLTFLoader.js";
import { FBXLoader, GLTFExporter, MeshoptSimplifier } from "/training/lib/add.mjs";
import { v, group, rad } from "/training/art.mjs";
import { actor, bindInfo, resetPose, clips579, defaults } from "/training/actors.mjs";
const cap = T.MathUtils.clamp;
const vec = (b) => b.getWorldPosition(v());
const safe = (k) => k && !["__proto__", "constructor", "prototype"].includes(k);
function geometry(m) {
  const geo = m.geometry.clone();
  geo.applyMatrix4(m.matrixWorld);
  geo.deleteAttribute("skinWeight");
  geo.deleteAttribute("skinIndex");
  return geo;
}
async function reduce(m, budget) {
  const geo = m.geometry,
    a = geo.attributes,
    n = a.position.count,
    tri = geo.index?.count || n;
  if (
    tri <= budget * 3 ||
    m.isSkinnedMesh ||
    Array.isArray(m.material) ||
    Object.keys(geo.morphAttributes).length
  )
    return;
  await MeshoptSimplifier.ready;
  const idx = new Uint32Array(geo.index?.array || Array.from({ length: n }, (_, i) => i));
  const read = (attr, count) => {
    const arr = new Float32Array(n * count);
    for (let i = 0; i < n; i++) for (let k = 0; k < count; k++) arr[i * count + k] = attr.getComponent(i, k);
    return arr;
  };
  const pos = read(a.position, 3);
  let [out] = a.uv
    ? MeshoptSimplifier.simplifyWithAttributes(
        idx,
        pos,
        3,
        read(a.uv, 2),
        2,
        [0.01, 0.01],
        null,
        budget * 3,
        1,
        ["Permissive"],
      )
    : MeshoptSimplifier.simplify(idx, pos, 3, budget * 3, 1);
  if (!out.length) return;
  const [map, count] = MeshoptSimplifier.compactMesh(out),
    result = new T.BufferGeometry();
  for (const [name, attr] of Object.entries(a)) {
    const arr = new Float32Array(count * attr.itemSize);
    for (let i = 0; i < n; i++)
      if (map[i] < count)
        for (let j = 0; j < attr.itemSize; j++) arr[map[i] * attr.itemSize + j] = attr.getComponent(i, j);
    result.setAttribute(name, new T.BufferAttribute(arr, attr.itemSize));
  }
  result.setIndex(new T.BufferAttribute(out, 1));
  m.geometry = result;
  geo.dispose();
}
export async function importAsset(file, g) {
  if (!file || !/[.](fbx|glb)$/i.test(file.name)) throw Error("Select a GLB or FBX with embedded textures");
  if (file.size > 160 * 1024 * 1024) throw Error("File exceeds 160 MB");
  const data = await file.arrayBuffer(),
    isFBX = /\.fbx$/i.test(file.name);
  let src,
    clips = [],
    cached = false;
  if (isFBX && data.byteLength === 68663324 && crypto.subtle) {
    // Same source as the shipped character. Reuse the decimated static mesh to avoid
    // allocating the full 2M triangle FBX in a second browser tab.
    const sha = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", data)), (v) =>
      v.toString(16).padStart(2, "0"),
    ).join("");
    if (sha === "4ad354bd4f6a2463661be9ed973bf7d0c2e2a0dc7b693f28cab8d2ed749a5a05") {
      const m = g.fox.model.getObjectByName("FoxBody"),
        geo = m.geometry.clone();
      geo.deleteAttribute("skinIndex");
      geo.deleteAttribute("skinWeight");
      src = new T.Mesh(geo, m.material.clone());
      cached = true;
    }
  }
  const manager = new T.LoadingManager();
  manager.setURLModifier((url) => {
    if (/^(blob:|data:)/.test(url)) return url;
    if (/[.](jpeg|jpg|png|webp|tga|bmp|tif)$/i.test(url)) {
      return "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=";
    }
    throw Error("Use a self-contained model with embedded assets");
  });
  if (!src) {
    if (isFBX) {
      src = new FBXLoader(manager).parse(data, "");
      clips = src.animations || [];
    } else {
      let f = await new GLTFLoader(manager).parseAsync(data, "");
      src = f.scene;
      clips = f.animations;
    }
  }
  let meshes = [],
    total = 0;
  src.traverse((m) => {
    if (m.isCamera || m.isLight) m.visible = false;
    if (m.isMesh) {
      meshes.push(m);
      total += m.geometry.attributes.position.count;
    }
  });
  if (!meshes.length) throw Error("No mesh found");
  if (total > 12000000) throw Error("Mesh too large for this editor");
  for (let m of meshes)
    await reduce(m, Math.max(3500, Math.round((67000 * m.geometry.attributes.position.count) / total)));
  const bounds = new T.Box3().setFromObject(src, true),
    sz = bounds.getSize(v());
  if (sz.y < 1e-6 || !Number.isFinite(sz.y)) throw Error("Invalid model height");
  const unit = cached ? 1 : 1.86 / sz.y,
    center = bounds.getCenter(v()),
    model = group(),
    align = group();
  align.add(src);
  align.scale.setScalar(unit);
  align.position.set(-center.x, -bounds.min.y, -center.z).multiplyScalar(unit);
  model.add(align);
  model.updateMatrixWorld(true);
  const a = actor(file.name, model, clips);
  a.imported = true;
  a.cached = cached;
  a.file = file;
  a.markers = template(g);
  a.paint = {};
  a.sourceMesh = meshes;
  return a;
}
export function template(g) {
  const data = [];
  for (const [name, b] of Object.entries(g.fox.bones)) {
    let p = g.fox.rest[name].p.clone(),
      parent = b.parent;
    while (parent?.isBone) {
      p.add(g.fox.rest[parent.name].p);
      parent = parent.parent;
    }
    data.push({ name, parent: b.parent.isBone ? b.parent.name : null, p: p.toArray() });
  }
  return data;
}
export function addChain(list, type, parent, n, start, end) {
  const prefix = { Tail: "Tail", Ear: "ExtraEar", Jaw: "Jaw", Custom: "Chain" }[type];
  if (list.length + n > 100) throw Error("Maximum 100 markers");
  if (!prefix || !list.some((o) => o.name === parent)) throw Error("Choose a parent marker");
  const num = list.length;
  let last = parent;
  for (let i = 0; i < n; i++) {
    const name = prefix + num + "_" + i;
    list.push({
      name,
      parent: last,
      p: v()
        .fromArray(start)
        .lerp(v().fromArray(end), n === 1 ? 1 : i / (n - 1))
        .toArray(),
    });
    last = name;
  }
}
function skeleton(markers) {
  if (!Array.isArray(markers) || markers.length > 100) throw Error("Maximum 100 markers");
  const dict = new Map(),
    bones = [];
  for (let { name, parent, p } of markers) {
    if (
      !safe(name) ||
      typeof name !== "string" ||
      !/^\w{1,64}$/.test(name) ||
      dict.has(name) ||
      (!parent && bones.length) ||
      !Array.isArray(p) ||
      p.length !== 3 ||
      !p.every((x) => Number.isFinite(x) && Math.abs(x) < 10)
    )
      throw Error("Invalid rig markers");
    const b = new T.Bone();
    b.name = name;
    b.position.fromArray(p);
    if (parent) {
      const prev = dict.get(parent);
      if (!prev) throw Error("Missing parent " + parent);
      prev.b.add(b);
      b.position.sub(prev.pos);
    }
    bones.push(b);
    dict.set(name, { b, pos: v().fromArray(p) });
  }
  if (!bones.length) throw Error("Empty rig");
  return bones;
}
function skin(geo, bones, markers) {
  const points = markers.map((o) => v().fromArray(o.p)),
    segments = [];
  for (let i = 0; i < bones.length; i++) {
    const start = points[i],
      children = bones[i].children;
    for (const b of children.length ? children : [null]) {
      let end = b ? points[bones.indexOf(b)] : start;
      if (/Brush|Ear|Tail|Thigh/.test(b?.name || "") && !/Brush|Tail/.test(bones[i].name)) end = start;
      const diff = end.clone().sub(start);
      segments.push({ i, start, diff, den: diff.lengthSq() || 1 });
    }
  }
  const pos = geo.attributes.position,
    n = pos.count,
    idx = new Uint16Array(n * 4),
    w = new Float32Array(n * 4),
    cost = new Float64Array(bones.length);
  const u = v(),
    r = v(),
    isTail = bones.map((b) => /tail|brush/i.test(b.name));
  for (let j = 0; j < n; j++) {
    u.fromBufferAttribute(pos, j);
    cost.fill(Infinity);
    for (const { i, start, diff, den } of segments) {
      r.subVectors(u, start);
      r.addScaledVector(diff, -cap(r.dot(diff) / den, 0, 1));
      const d = r.lengthSq() + (isTail[i] && u.z < 0.09 ? 0.12 : 0);
      if (d < cost[i]) cost[i] = d;
    }
    let sum = 0;
    for (let k = 0; k < Math.min(4, bones.length); k++) {
      let best = 0;
      for (let i = 1; i < cost.length; i++) if (cost[i] < cost[best]) best = i;
      let id = 4 * j + k;
      idx[id] = best;
      sum += w[id] = 1 / (cost[best] + 0.0012) ** 2.35;
      cost[best] = Infinity;
    }
    for (let k = 0; k < 4; k++) w[4 * j + k] /= sum;
  }
  geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(idx, 4));
  geo.setAttribute("skinWeight", new T.Float32BufferAttribute(w, 4));
}
export function generate(a, g, markers) {
  if (!a.imported) throw Error("Import a character first");
  const bones = skeleton(markers),
    made = group(),
    boneRoot = bones[0];
  made.add(boneRoot);
  made.updateMatrixWorld(true);
  const rig = new T.Skeleton(bones);
  // Keep a clean bind mesh for repeated marker edits and avoid accumulating transforms.
  if (!a.staticParts) {
    const raw = a.model,
      was = raw.parent;
    was.remove(raw);
    raw.updateMatrixWorld(true);
    try {
      a.staticParts = a.sourceMesh.map((m) => ({ geo: geometry(m), material: m.material }));
    } finally {
      was.add(raw);
    }
  }
  let total = a.staticParts.reduce((n, p) => n + p.geo.attributes.position.count, 0);
  if (total > 480000) throw Error("Use a lower-poly source (up to 480k vertices)");
  for (let { geo, material } of a.staticParts) {
    const geom = geo.clone();
    skin(geom, bones, markers);
    const m = new T.SkinnedMesh(geom, material);
    m.frustumCulled = false;
    m.bind(rig, new T.Matrix4());
    made.add(m);
  }
  if (a.generated)
    a.model.traverse((m) => {
      if (m.isMesh) m.geometry.dispose();
    });
  a.model.removeFromParent();
  a.model = made;
  a.object.add(made);
  a.markers = structuredClone(markers);
  a.retarget = true;
  a.generated = true;
  a.clips = [];
  a.fileAction = null;
  a.mixer = null;
  a.paint = {};
  bindInfo(a);
}
export function match(a, g) {
  const names = Object.keys(a.bones),
    norm = (k) =>
      k
        .toLowerCase()
        .replace(/^mixamorig\d*:?/, "")
        .replace(/[_.: -]/g, "");
  const labels = {
    Pelvis: "hips",
    Chest: "spine2",
    Spine: "spine",
    Neck: "neck",
    Head: "head",
    Arm: "arm",
    Hand: "hand",
    Forearm: "forearm",
    Thigh: "upleg",
    Shin: "leg",
    Foot: "foot",
    Toe: "toebase",
    Clavicle: "shoulder",
  };
  for (let s in g.fox.bones) {
    const [_, part, side] = s.match(/^(.*?)([LR])?$/),
      alt = (side === "L" ? "left" : side === "R" ? "right" : "") + labels[part];
    const n = names.find((k) => norm(k) === norm(s) || norm(k) === alt);
    if (n) a.c.mapping[s] = n;
  }
  a.retarget = true;
}
export function paint(a, hit, bone, radius, strength) {
  const m = hit.object,
    slot = m.skeleton.bones.indexOf(bone);
  if (slot < 0) return;
  let meshes = [];
  a.model.traverse((o) => {
    if (o.isSkinnedMesh) meshes.push(o);
  });
  let slotID = meshes.indexOf(m);
  const { skinIndex: id, skinWeight: weight, position } = m.geometry.attributes;
  const p = v();
  a.paint ??= {};
  let n = 0;
  for (let i = 0; i < position.count; i++) {
    m.getVertexPosition(i, p).applyMatrix4(m.matrixWorld);
    const fall = 1 - p.distanceTo(hit.point) / radius;
    if (fall <= 0) continue;
    let indices = [0, 1, 2, 3].map((k) => id.getComponent(i, k)),
      ws = [0, 1, 2, 3].map((k) => weight.getComponent(i, k)),
      k = indices.indexOf(slot);
    if (k === -1) {
      if (strength < 0) continue;
      k = ws.indexOf(Math.min(...ws));
      indices[k] = slot;
      ws[k] = 0;
    }
    const x = cap(ws[k] + strength * fall, 0, 1),
      sum = ws.reduce((s, val, j) => (j === k ? s : s + val), 0);
    if (sum < 1e-6 && x < 1) {
      let target = (k + 1) % 4;
      indices[target] = slot === 0 ? 1 : 0;
      ws[target] = 1;
    }
    ws = ws.map((w, j) => (j === k ? x : (w * (1 - x)) / (sum || 1)));
    id.setXYZW(i, ...indices);
    weight.setXYZW(i, ...ws);
    a.paint[slotID + "_" + i] = [...indices, ...ws];
    n++;
  }
  id.needsUpdate = weight.needsUpdate = true;
  return n;
}
export function restorePaint(a, data) {
  const arr = [];
  a.model.traverse((m) => {
    if (m.isSkinnedMesh) arr.push(m);
  });
  for (let [k, row] of Object.entries(data || {})) {
    const [i, j] = k.split("_").map(Number),
      m = arr[i];
    if (!m || !Array.isArray(row) || row.length !== 8 || !row.every(Number.isFinite)) continue;
    if (
      row.slice(0, 4).some((x) => x < 0 || x >= m.skeleton.bones.length || !Number.isInteger(x)) ||
      row.slice(4).some((x) => x < 0 || x > 1) ||
      Math.abs(row.slice(4).reduce((s, x) => s + x, 0) - 1) > 0.001
    )
      continue;
    const attr = m.geometry.attributes;
    attr.skinIndex.setXYZW(j, ...row);
    attr.skinWeight.setXYZW(j, ...row.slice(4));
    attr.skinIndex.needsUpdate = attr.skinWeight.needsUpdate = true;
  }
  a.paint = data || {};
}
export function colors(a, bone, on) {
  a.model.traverse((m) => {
    if (!m.isSkinnedMesh) return;
    if (!on) {
      if (m._orig) {
        m.material.dispose();
        m.material = m._orig;
        delete m._orig;
        if (m._originalColor) m.geometry.setAttribute("color", m._originalColor);
        else m.geometry.deleteAttribute("color");
        delete m._originalColor;
      }
      return;
    }
    const k = m.skeleton.bones.indexOf(bone),
      g = m.geometry,
      { skinIndex: id, skinWeight: w } = g.attributes;
    if (k < 0) return;
    const col = new Float32Array(id.count * 3),
      c = new T.Color();
    for (let i = 0; i < id.count; i++) {
      let t = 0;
      for (let j = 0; j < 4; j++) if (id.getComponent(i, j) === k) t += w.getComponent(i, j);
      c.setHSL((1 - t) * 0.65, 0.9, 0.48).toArray(col, i * 3);
    }
    if (!m._orig) m._originalColor = g.getAttribute("color");
    g.setAttribute("color", new T.BufferAttribute(col, 3));
    if (!m._orig) {
      m._orig = m.material;
      m.material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
    }
  });
}
export async function bake(g, all) {
  const a = g.a,
    old = [g.clip, g.time, g.playing, g.rigMode],
    clips = [],
    limit = all ? Object.keys(clips579) : [g.clip];
  if (!Object.keys(a.bones).length) throw Error("Generate a skeleton first");
  const root = a.object,
    weapon = a.socket;
  root.name = "CharacterRoot";
  g.rigMode = false;
  g.baking = true;
  weapon.removeFromParent();
  try {
    for (let name of limit) {
      g.setClip(name, false);
      a.transition = 0;
      a.springs = {};
      a.clock = 0;
      const d = g.duration(),
        n = Math.ceil(d * 30),
        tracks = [],
        time = [],
        bones = [root, ...Object.values(a.bones)];
      if (!Number.isFinite(n) || n < 1) throw Error("The selected clip has no duration");
      if (n > 1800) throw Error("Clip exceeds 60 seconds");
      const buffer = bones.map(() => ({ rotation: [], position: [], scale: [] }));
      for (let i = 0; i <= n; i++) {
        g.time = (i * d) / n;
        time.push(g.time);
        g.act(i ? d / n : 0);
        for (let [j, b] of bones.entries()) {
          const t = buffer[j];
          t.rotation.push(...b.quaternion.toArray());
          t.position.push(...b.position.toArray());
          t.scale.push(...b.scale.toArray());
        }
      }
      for (let [j, b] of bones.entries()) {
        const t = buffer[j];
        tracks.push(
          new T.QuaternionKeyframeTrack(b.uuid + ".quaternion", time, t.rotation),
          new T.VectorKeyframeTrack(b.uuid + ".position", time, t.position),
          new T.VectorKeyframeTrack(b.uuid + ".scale", time, t.scale),
        );
      }
      clips.push(new T.AnimationClip(name, d, tracks));
    }
    resetPose(a);
    root.updateMatrixWorld(true);
    return await new GLTFExporter().parseAsync(root, {
      binary: true,
      animations: clips,
      onlyVisible: false,
      maxTextureSize: 2048,
    });
  } finally {
    root.add(weapon);
    g.baking = false;
    g.rigMode = old[3];
    g.setClip(old[0], old[2]);
    g.time = old[1];
    a.transition = 0;
    g.act(0);
  }
}
