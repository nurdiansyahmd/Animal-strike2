// One shared glTF resource. Scene 0 is the assembled factory rifle. Optional
// modules have their own scenes, in the same local space as the factory sockets.
import * as T from "../../vendor/three.module.js";
import { GLTFLoader } from "../../vendor/feedworks/GLTFLoader.js";
const slots = ["stock", "mag", "muzzle", "under", "optic"];
let pending;
export function loadAK() {
  if (!pending)
    pending = new GLTFLoader()
      .loadAsync(new URL("../../Assets/models/weapons/AK17.glb?v=565", import.meta.url).href)
      .then((file) => {
        const parts = new Map(),
          clips = new Map();
        for (const scene of file.scenes)
          scene.traverse((o) => {
            if (o.isMesh && o.userData.part) parts.set(o.userData.lod + ":" + o.userData.part, o);
          });
        if (parts.size !== 42) throw Error("Incomplete AK17 module set");
        for (const clip of file.animations) {
          const tracks = clip.tracks.map((t) => ({
            key: t.name.split(".")[0].slice(2).split("_")[0],
            sample: t.createInterpolant(),
          }));
          clips.set(clip.name, { duration: clip.duration, tracks });
        }
        const source = parts.get("2:body").material;
        const game = source.clone();
        // In-game Three renders straight to a linear display. Keep studio sRGB intact.
        game.map = source.map.clone();
        game.map.colorSpace = T.NoColorSpace;
        game.map.needsUpdate = true;
        game.roughness = 1.22;
        game.metalness = 0.58;
        game.color.setScalar(0.79);
        game.envMapIntensity = 0.43;
        const light = game.clone();
        light.normalMap = light.aoMap = light.metalnessMap = light.roughnessMap = null;
        light.metalness = 0.35;
        light.roughness = 0.58;
        const dark = game.clone();
        dark.emissive.setScalar(0);
        const lowDark = light.clone();
        lowDark.emissive.setScalar(0);
        return { parts, clips, source, game, light, dark, lowDark };
      })
      .catch((e) => {
        console.warn("[AK17] Modular fallback active", e);
        return null;
      });
  return pending;
}
export function assemble(asset, root, cfg, lod = 2, studio = false) {
  const selected = ["body", "trigger", "bolt"];
  for (const s of slots)
    if (cfg[s] || (s !== "under" && s !== "optic")) selected.push(s + "_" + (cfg[s] || "factory"));
  const joints = {};
  root.clear();
  for (const name of selected) {
    const object = asset.parts.get(lod + ":" + name);
    const m = new T.Mesh(object.geometry, studio ? asset.source : lod === 2 ? asset.game : asset.light);
    const key = name.split("_")[0];
    m.name = name;
    m.userData.part = { slot: key, joint: key, x: 0, y: 0, z: 0 };
    joints[key] = m;
    root.add(m);
  }
  return joints;
}
export function animate(asset, joints, progress, empty, kick) {
  const clip = asset.clips.get(progress > 0 ? (empty ? "EmptyReload" : "TacticalReload") : "Fire");
  const time = clip.duration * (progress > 0 ? progress : 0.365 * Math.min(1, Math.max(0, kick || 0)));
  for (const name of ["trigger", "bolt", "mag"]) joints[name].position.set(0, 0, 0);
  for (const t of clip.tracks) joints[t.key].position.fromArray(t.sample.evaluate(time));
  joints.mag.rotation.z = -joints.mag.position.y * 0.74;
}
// Slots are reused across actors. No model clone, network fetch or GPU upload on a shot.
export function runtime(world, vm, prepare) {
  const pools = [[], []],
    used = [0, 0];
  let state = "idle",
    asset;
  function prime() {
    if (state !== "idle") return;
    state = "loading";
    loadAK().then((data) => {
      state = data ? "ready" : "fallback";
      asset = data;
      if (data) prepare(data);
    });
  }
  function begin() {
    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < used[k]; i++) pools[k][i].root.visible = false;
      used[k] = 0;
    }
  }
  function hold(base, pov, cfg, lod, anim, tacOff) {
    prime();
    if (!asset) return false;
    const k = +pov,
      i = used[k]++;
    let item = pools[k][i];
    if (!item) {
      const root = new T.Group();
      root.matrixAutoUpdate = false;
      (pov ? vm : world).add(root);
      item = pools[k][i] = { root };
    }
    if (item.cfg !== cfg || item.lod !== lod) {
      item.cfg = cfg;
      item.lod = lod;
      item.joints = assemble(asset, item.root, cfg, lod);
    }
    const root = item.root;
    root.matrix.fromArray(base);
    root.matrixWorldNeedsUpdate = true;
    root.visible = true;
    animate(asset, item.joints, anim.progress, anim.empty, anim.fire);
    if (cfg.under === "beam")
      item.joints.under.material =
        lod === 2 ? (tacOff ? asset.dark : asset.game) : tacOff ? asset.lowDark : asset.light;
    return true;
  }
  return { prime, begin, hold, active: (k) => used[k], status: () => state };
}
