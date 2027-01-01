import { solver579, sample579, clips579 } from "./fox-motion579.mjs?v=579";

// Share meshes, textures, inverse binds and animations. Each visible fox has
// its own bones so the same frame can contain many unrelated poses.
export async function loadFox579(T, loader) {
  const file = await loader.loadAsync(
    new URL("../../Assets/models/characters/Fox579.glb", import.meta.url).href,
  );
  const source = file.scene.getObjectByName("FoxBody");
  const low = (await file.parser.getDependency("mesh", file.parser.json.extras.foxLow)).geometry;
  if (!source?.isSkinnedMesh || !low.attributes.skinIndex || !source.material.map)
    throw Error("Incomplete Fox rig");
  const material = source.material.clone();
  material.map.colorSpace = T.NoColorSpace;
  material.envMapIntensity = 0.33;
  material.roughness = 0.82;
  material.normalScale.set(0.45, 0.45);
  const rig = source.skeleton;
  function instance(scene, preview = false) {
    const root = new T.Group(),
      base = rig.bones[0].clone(true);
    root.name = "Fox579";
    root.add(base);
    root.matrixAutoUpdate = false;
    const skin = new T.SkinnedMesh(source.geometry, material.clone());
    if (preview) {
      skin.material.map = material.map.clone();
      skin.material.map.colorSpace = T.SRGBColorSpace;
      skin.material.map.needsUpdate = true;
    }
    skin.name = "FoxSkin579";
    skin.frustumCulled = false;
    skin.userData.fox579 = true;
    const skeleton = new T.Skeleton(
      rig.bones.map((b) => base.getObjectByName(b.name)),
      rig.boneInverses,
    );
    skin.bind(skeleton, new T.Matrix4());
    root.add(skin);
    scene.add(root);
    const solve = solver579(T, root);
    const rag = Array.from({ length: 15 }, () => new T.Vector3());
    const inverse = new T.Matrix4(),
      result = { gun: new T.Matrix4(), head: new T.Matrix4(), chest: new T.Matrix4() };
    const pos = new T.Vector3(),
      rot = new T.Quaternion(),
      scale = new T.Vector3(),
      euler = new T.Euler();
    function update(base, a, o) {
      root.visible = true;
      const { time, pose, armed, melee, thrown, lh, lod, animate, mode } = o;
      const p = pose || a.motion519,
        dead = !a.alive;
      const size = a.boss ? 1.8 : 1;
      const cr = a.crK ?? (a.crouch ? 1 : 0);
      if (preview || dead) root.matrix.fromArray(base);
      else {
        // The fox bends at its knees instead of accepting the box rig's vertical squash.
        pos.set(a.x, a.y, a.z);
        scale.setScalar(size);if(o.visual64)scale.fromArray(o.visual64).multiplyScalar(size);
        rot.setFromEuler(euler.set(0, a.yaw || 0, 0));
        root.matrix.compose(pos, rot, scale);
      }
      const useRag = dead && p?.rag && pose;
      if (useRag) {
        root.matrix.multiply(inverse.makeTranslation(0, -0.114, 0));
        inverse.copy(root.matrix).invert();
        for (let i = 0; i < rag.length; i++) rag[i].copy(p.rag.nodes[i]).applyMatrix4(inverse);
      }
      root.matrixWorldNeedsUpdate = true;
      let m;
      if (preview) {
        const name = Object.hasOwn(clips579, mode) ? mode : "Idle";
        m = sample579(name, time % clips579[name]);
      } else {
        const active = animate && !dead,
          sy = Math.sin(a.yaw || 0),
          cy = Math.cos(a.yaw || 0);
        const vx = a.vx || 0,
          vz = a.vz || 0;
        m = {
          time: active ? time + (a.id || 0) * 0.31 : 0,
          armed,
          melee,
          thrown,
          lh,
          phase: active ? (pose?.stride ?? (a.phase || 0) * 2.2) : 0,
          side: active ? (p?.side ?? (cy * vx - sy * vz) / 5.6) : 0,
          forward: active ? (p?.forward ?? (-sy * vx - cy * vz) / 5.6) : 0,
          air: active ? (p?.air ?? (a.onGround ? 0 : 1)) : 0,
          land: active ? p?.impact || 0 : 0,
          feet: active ? p?.feet : null,
          crouch: dead ? 0 : cr,
          rag: useRag ? rag : null,
          pitch: armed ? a.pitch || 0 : 0,
          kick: armed ? Math.min(1, Math.max(a.kick || 0, (a.flashT || 0) * 16)) : 0,
          aim: a.adsK || 0,
          hurt: a.hurtT > 0 ? Math.min(1, a.hurtT * 6) : 0,
          reload: a.reloadT && a.reloadDur ? Math.min(1, Math.max(0, 1 - a.reloadT / a.reloadDur)) : 0,
          swing: a.swingT > 0 ? Math.sin(Math.PI * a.swingT) : 0,
          toss: a.throwT > 0 ? 1 - a.throwT : 0,
          zombie: a.zombie,
        };
      }
      solve.pose(m);
      if(o.cameraOnly)return solve.head;
      skin.geometry = lod > 0 ? source.geometry : low;
      const c = skin.material.color;
      if (preview) c.setRGB(0.92, 0.93, 0.96);
      else if (a.hurtT > 0) c.setRGB(1, 0.43, 0.39);
      else if (a.zombie) c.setRGB(0.46, 0.97, 0.44);
      else if (a.team === "CT") c.setRGB(0.78, 0.87, 1);
      else if (a.team === "T") c.setRGB(1, 0.81, 0.7);
      else c.setRGB(0.92, 0.92, 0.94);
      if(o.outfitTint&&!a.zombie&&!(a.hurtT>0)){
        const [r,g,b]=o.outfitTint;c.setRGB(c.r*r,c.g*g,c.b*b);
      }
      for (const k of ["gun", "head", "chest"]) result[k].multiplyMatrices(root.matrix, solve[k]);
      result.armed = m.armed;
      result.kick = m.kick || 0;
      result.reload = m.reload || 0;
      return result;
    }
    return { root, skin, update };
  }
  return { instance, clips: file.animations };
}

export function foxRuntime579(T, world) {
  const pool = [];
  let lensRig=null;
  let used = 0,
    studio = null,
    asset = null,
    loading = null,
    retry = 0;
  function fail(e) {
    console.warn("[Fox] Using built-in character", e);
    retry = Date.now() + 30000;
    asset = null;
    lensRig=null;
    if (studio) studio.root.visible = false;
  }
  function prime() {
    if (asset || loading || Date.now() < retry) return loading;
    loading = import("../../vendor/feedworks/GLTFLoader.js")
      .then(async ({ GLTFLoader }) => {
        asset = await loadFox579(T, new GLTFLoader());
      })
      .catch(fail)
      .finally(() => (loading = null));
    return loading;
  }
  return {
    prime,
    state: () => (asset ? "ready" : loading ? "loading" : retry ? "fallback" : "idle"),
    active: () => used > 0,
    begin() {
      for (let i = 0; i < used; i++) pool[i].root.visible = false;
      used = 0;
    },
    cameraHead(a,o){
      if(!asset){prime();return null}
      lensRig??=asset.instance(new T.Group());
      return lensRig.update(null,a,o).elements;
    },
    clearPreview() {
      if (studio) studio.root.visible = false;
    },
    draw(matrix, a, o) {
      if (!asset) {
        prime();
        return null;
      }
      let slot;
      try {
        if (o.stage) {
          if (!studio) {
            const sky = new T.HemisphereLight(0xf2f7ff, 0xe0c9bf, 1.43);
            const key = new T.DirectionalLight(0xfff1db, 2.04),
              rim = new T.DirectionalLight(0x8dddff, 2.4);
            key.position.set(2, 4, -4);
            rim.position.set(-2, 3, 2);
            o.stage.add(sky, key, rim);
            studio = asset.instance(o.stage, true);
          }
          return studio.update(matrix, a, o);
        }
        slot = pool[used] ??= asset.instance(world);
        const frame = slot.update(matrix, a, o);
        used++;
        return frame;
      } catch (e) {
        if (slot) slot.root.visible = false;
        fail(e);
        return null;
      }
    },
  };
}
