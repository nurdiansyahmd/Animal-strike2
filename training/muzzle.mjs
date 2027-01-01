import * as T from "three";

// The training meshes look down -Z. Measure the centre of the leading
// face once per mesh, including the end cap of a fitted suppressor.
const sockets = new WeakMap();
function socket(weapon) {
  const geo = weapon.children[0]?.geometry;
  if (!geo) return null;
  if (sockets.has(geo)) return sockets.get(geo);
  const pos = geo.getAttribute("position");
  if (!pos?.count) return null;
  geo.computeBoundingBox();
  const z = geo.boundingBox.min.z;
  const face = new T.Box3(),
    vertex = new T.Vector3();
  for (let i = 0; i < pos.count; i++) {
    if (pos.getZ(i) < z + 0.001) face.expandByPoint(vertex.fromBufferAttribute(pos, i));
  }
  const tip = face.getCenter(new T.Vector3());
  tip.z = z;
  sockets.set(geo, tip);
  return tip;
}

export function rangeFX(root) {
  const start = new T.Vector3(),
    end = new T.Vector3(),
    target = new T.Vector3(),
    delta = new T.Vector3();
  const material = (color) =>
    new T.MeshBasicMaterial({
      color,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
  const trace = new T.Mesh(new T.BoxGeometry(1, 1, 1), material(0xffb553));
  const core = new T.Mesh(new T.IcosahedronGeometry(1, 1), material(0xfff2bd));
  const halo = new T.Mesh(core.geometry, material(0xff8236));
  root.add(trace, core, halo);
  root.visible = false;
  let left = 0,
    weaponId;
  const life = 0.09;
  return {
    clear() {
      left = 0;
      root.visible = false;
    },
    fire(id, ray, hit) {
      weaponId = id;
      if (hit) target.copy(hit.point);
      else ray.at(60, target);
      left = life;
    },
    tick(dt) {
      left = Math.max(0, left - dt);
    },
    draw(g, cam, gunVM, vc) {
      root.visible = false;
      if (
        (g.edit && g.checkArms) ||
        g.noGun ||
        g.baking ||
        !["primary", "secondary"].includes(g.pv.weapons[g.weapon].type)
      )
        return;
      const preview = g.edit && g.clip === "Shoot";
      const age = preview ? g.time - (g.time >= 0.49 ? 0.49 : 0.12) : life - left;
      if ((!preview && weaponId !== g.weapon) || age < 0 || age >= life) return;
      const first = cam === g.fps;
      const gun = first ? gunVM : g.a.weapon;
      if (!gun?.visible || (!first && !g.a.socket.visible)) return;
      const tip = socket(gun);
      if (!tip) return;
      start.copy(tip);
      gun.localToWorld(start);
      if (first) {
        const k = Math.tan((cam.fov * Math.PI) / 360) / Math.tan((vc.fov * Math.PI) / 360);
        start.x *= k;
        start.y *= k;
        start.applyMatrix4(cam.matrixWorld);
      }
      if (preview) g.fps.getWorldDirection(end).multiplyScalar(25).add(g.fps.position);
      else end.copy(target);
      const fade = 1 - age / life;
      delta.subVectors(end, start);
      const len = delta.length();
      if (len < 0.01 || !Number.isFinite(len)) return;
      root.visible = true;
      trace.position.lerpVectors(start, end, 0.5);
      trace.scale.set(0.006, 0.006, len);
      trace.lookAt(end);
      trace.material.opacity = 0.9 * fade;
      core.position.copy(start);
      halo.position.copy(start);
      core.scale.setScalar(0.021 + 0.023 * fade);
      halo.scale.setScalar(0.04 + 0.042 * fade);
      core.material.opacity = fade;
      halo.material.opacity = 0.32 * fade;
    },
  };
}
