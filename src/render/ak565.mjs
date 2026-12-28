// One shared glTF resource. Scene 0 is the assembled factory rifle. Optional
// modules have their own scenes, in the same local space as the factory sockets.
import * as T from "../../vendor/three.module.js";
import { GLTFLoader } from "../../vendor/feedworks/GLTFLoader.js";
import { dress, pulse } from "./relic575.mjs?v=575";
import { fitFrost, tickFrost, frostDrop, frostPupil } from "./glacial576.mjs?v=576";
const slots = ["stock", "mag", "muzzle", "under", "optic"];
let pending;
// A magnified sight relays the scene to the rear lens. When aligned, mask
// the inside of the barrel to the exit pupil in view space. Keep the mesh
// intact in third person, at the bench, in hip fire and while inspecting.
function ocular(base) {
  const m = base.clone(), pupil = { value: 0 };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.akPupil = pupil;
    shader.fragmentShader = "uniform float akPupil;\n" +
      shader.fragmentShader.replace("#include <clipping_planes_fragment>",
        "#include <clipping_planes_fragment>\nif (akPupil > 0. && length(vViewPosition.xy) < akPupil * vViewPosition.z) discard;");
  };
  m.userData.pupil = pupil;
  return m;
}
export function pupil(joints, id, blend, z) {
  const u = joints.optic?.material.userData.pupil;
  if (!u) return;
  const rear = id === "prism" ? 0.02296 : id === "flip" ? 0.02016 : 0.02128;
  const offset = id === "prism" ? -0.04088 : id === "flip" ? -0.0168 : 0.014;
  u.value = Math.min(1, Math.max(0, (blend - .88) / .12)) * rear * .985 / Math.max(.08, -z-offset);
  frostPupil(joints);
}
export function loadAK() {
  if (!pending)
    pending = new GLTFLoader()
      .loadAsync(new URL("../../Assets/models/weapons/AK17.glb?v=5651", import.meta.url).href)
      .then((file) => {
        const parts = new Map(),
          clips = new Map();
        for (const scene of file.scenes)
          scene.traverse((o) => {
            if (o.isMesh && o.userData.part) parts.set(o.userData.lod + ":" + o.userData.part, o);
          });
        if (parts.size !== 50) throw Error("Incomplete AK17 module set");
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
        const sight = [ocular(source), ocular(light), ocular(game)];
        return { parts, clips, source, game, light, dark, lowDark, sight };
      })
      .catch((e) => {
        console.warn("[AK17] Modular fallback active", e);
        return null;
      });
  return pending;
}
// A separate pane is needed only when the magnifier swings off the aim ray.
// Render after the opaque receiver, with depth testing against the inner rim.
let tiltedPane;
function secondaryGlass() {
  if (!tiltedPane) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d"), g = ctx.createLinearGradient(20, 0, 105, 128);
    for (const [offset, color] of [[0,"#142b43"],[.24,"#298b9b"],[.28,"#aaf7ff"],
       [.32,"#4ca3b4"],[.5,"#28536c"],[.87,"#ad7141"],[1,"#e77836"]])
      g.addColorStop(offset,color);
    ctx.fillStyle = g;
    ctx.fillRect(0,0,128,128);
    const mat = new T.MeshBasicMaterial({
      map:new T.CanvasTexture(c), transparent:true, opacity:.56, depthWrite:false
    });
    tiltedPane = new T.Mesh(new T.CircleGeometry(.02016,36),mat);
    tiltedPane.position.set(0,.10696,-.012);
  }
  return tiltedPane.clone();
}
export function assemble(asset, root, cfg, lod = 2, studio = false, pov = false, skin = null) {
  const selected = ["body", "trigger", "bolt"];
  if (!cfg.optic) selected.push("iron");
  if (cfg.optic === "flip") selected.push("magnifier_flip");
  for (const s of slots)
    if (cfg[s] || (s !== "under" && s !== "optic")) selected.push(s + "_" + (cfg[s] || "factory"));
  const joints = {};
  root.clear();
  for (const name of selected) {
    const object = asset.parts.get(lod + ":" + name);
    const m = new T.Mesh(object.geometry, studio ? asset.source : lod === 2 ? asset.game : asset.light);
    const key = name.split("_")[0];
    if ((pov || studio) && ["prism", "flip", "longscope"].includes(cfg.optic)
        && ["body", "optic", "magnifier", "muzzle", "bolt"].includes(key))
      m.material = asset.sight[studio ? 0 : lod];
    m.name = name;
    m.userData.part = { slot: key === "magnifier" || key === "iron" ? "optic" : key, joint: key, x: 0, y: 0, z: 0 };
    joints[key] = m;
    root.add(m);
  }
  if (joints.magnifier && pov) {
    joints.pane = secondaryGlass();
    joints.magnifier.add(joints.pane);
  }
  if(skin?.frost)fitFrost(root,joints,cfg,lod,studio,pov,ocular);
  else dress(root,joints,skin,lod,studio,pov);
  return joints;
}
// Rotate the lens assembly around its outboard hinge in weapon coordinates.
export function fold(m, fraction) {
  const r = -Math.PI * .5 * fraction, x = .02688, y = .07784;
  m.rotation.z = r;
  m.position.set(x * (1 - Math.cos(r)) + y * Math.sin(r), y * (1 - Math.cos(r)) - x * Math.sin(r), 0);
}
export function animate(asset, joints, progress, empty, kick, anim = {}) {
  const clip = asset.clips.get(progress > 0 ? (empty ? "EmptyReload" : "TacticalReload") : "Fire");
  const time = clip.duration * (progress > 0 ? progress : 0.365 * Math.min(1, Math.max(0, kick || 0)));
  for (const name of ["trigger", "bolt", "mag"]) joints[name].position.set(0, 0, 0);
  for (const t of clip.tracks) joints[t.key].position.fromArray(t.sample.evaluate(time));
  joints.mag.visible=!anim.detached;
  const m=anim.motion;
  if(m){
    joints.mag.position.set(m.x,m.y,m.z);
    joints.mag.rotation.set(m.tilt,0,m.roll);
    joints.bolt.position.z=m.bolt;
    joints.trigger.position.z=m.trigger;
  }else joints.mag.rotation.set(0,0,-joints.mag.position.y*.74);
  if(joints.frost576)tickFrost(joints,anim);
  else pulse(joints,anim);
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
  const loose=[];
  let count=0;
  function drop(p,k){
    if(!asset||count>=5)return false;
    const geo=asset.parts.get("1:mag_"+p.id)?.geometry;
    if(!geo)return false;
    let group=loose[count++];
    if(!group){
      group=new T.Group();group.add(new T.Mesh(geo,asset.light));
      world.add(group);loose.push(group);
    }
    const mesh=group.children[0];
    if(p.frost)frostDrop(mesh,geo,group,"mag_"+p.id);
    else {mesh.geometry=geo;mesh.material=asset.light;}
    if(!geo.boundingBox)geo.computeBoundingBox();
    geo.boundingBox.getCenter(mesh.position).negate();
    group.position.set(p.x,p.y,p.z);
    group.rotation.set(0,p.yaw,p.roll,"YXZ");
    group.scale.setScalar(k);
    group.visible=true;
    return true;
  }
  function begin() {
    while(count)loose[--count].visible=false;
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
      item.joints = assemble(asset, item.root, cfg, lod, false, pov, anim.skin);
    }
    const root = item.root;
    root.matrix.fromArray(base);
    root.matrixWorldNeedsUpdate = true;
    root.visible = true;
    animate(asset, item.joints, anim.progress, anim.empty, anim.fire, anim);
    if (pov) pupil(item.joints, cfg.optic, anim.aperture, base[14]);
    if (item.joints.magnifier) {
      fold(item.joints.magnifier, anim.fold || 0);
      if (item.joints.pane) item.joints.pane.visible = anim.fold > .04;
    }
    if (cfg.under === "beam")
      item.joints.under.material =
        lod === 2 ? (tacOff ? asset.dark : asset.game) : tacOff ? asset.lowDark : asset.light;
    return true;
  }
  return { prime, begin, hold, drop, active: (k) => used[k]+(k?0:count), status: () => state };
}

// Reuse the same cut glass for catalog renders and the interactive bench.
// Physical coatings are thin in ADS, more visible at oblique viewing angles.
let coating;
const windows = new Map();
export function displayLens(id) {
  const dot = id === "dot", holo = id === "holo";
  const kind = dot || holo ? id : "tube";
  if (!windows.has(kind)) {
    const path = new T.Shape();
    if (dot) {
      path.moveTo(-.83,-1);
      for (const [x,y] of [[-.99,-.8],[-.94,.56],[-.57,1],[.57,1],[.94,.56],[.99,-.8],[.83,-1]]) path.lineTo(x,y);
    } else if (holo) {
      path.moveTo(-.7,-1);
      path.lineTo(.7,-1);path.quadraticCurveTo(1,-1,1,-.65);
      path.lineTo(1,.65);path.quadraticCurveTo(1,1,.7,1);
      path.lineTo(-.7,1);path.quadraticCurveTo(-1,1,-1,.65);
      path.lineTo(-1,-.65);path.quadraticCurveTo(-1,-1,-.7,-1);
    }
    windows.set(kind, dot || holo ? new T.ShapeGeometry(path) : new T.CircleGeometry(1,48));
  }
  coating ??= new T.ShaderMaterial({
    side:T.DoubleSide, transparent:true, depthWrite:false, forceSinglePass:true,
    vertexShader:`
      varying vec2 p;
      varying float view;
      void main() {
        vec4 v = modelViewMatrix * vec4(position,1.);
        p = position.xy;
        view = abs(dot(normalize(v.xyz),normalize(normalMatrix * normal)));
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader:`
      varying vec2 p;
      varying float view;
      void main() {
        float f = smoothstep(.02,.63,1.-view);
        float rim = smoothstep(.62,1.15,length(p));
        float h = p.y - .4*p.x;
        vec3 c = mix(vec3(.95,.25,.046),vec3(.034,.68,.75),smoothstep(-.9,.65,h));
        c += .26*(1.-smoothstep(.0,.17,abs(h-.55)));
        gl_FragColor = vec4(c,.065+.45*f+.18*rim);
        #include <colorspace_fragment>
      }`
  });
  return new T.Mesh(windows.get(kind), coating);
}
