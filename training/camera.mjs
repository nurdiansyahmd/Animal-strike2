import * as T from "three";
import "/src/camera65.js";
export const camera65 = globalThis.ASCamera65;
const V = () => new T.Vector3(),
  Q = () => new T.Quaternion();
function resolveBones(a) {
  const names = Object.keys(a.bones);
  const norm = (k) =>
    k
      .toLowerCase()
      .replace(/^mixamorig[0-9]*:?/, "")
      .replace(/[^a-z0-9]/g, "");
  const aliases = (...list) => names.find((k) => list.includes(norm(k)));
  return {
    head: aliases("head", "bip01head", "biphead", "headjoint", "jhead", "defhead"),
    left: aliases("lefteye", "eyeleft", "eyel", "leye", "defeyel"),
    right: aliases("righteye", "eyeright", "eyer", "reye", "defeyer"),
  };
}
// Capture the original bind axes so a Z-up FBX does not point the camera at the floor.
export function bindCamera(a) {
  a.object.updateWorldMatrix(true, true);
  a.jointNames = resolveBones(a);
  const inv = a.object.getWorldQuaternion(Q()).invert();
  for (const [name, b] of Object.entries(a.bones)) {
    a.rest[name].cameraQ = inv.clone().multiply(b.getWorldQuaternion(Q())).invert();
  }
  a.lensState = {};
}
function anchorFor(a, settings) {
  if (settings.mode === "Manual") return null;
  const names = a.jointNames,
    byName = (k) => a.bones[k],
    both = settings.mode === "Auto Eye" && names.left && names.right;
  const name =
    settings.mode === "Head Bone" && settings.bone !== "Head"
      ? settings.bone
      : a.c.mapping.Head && a.c.mapping.Head !== "None"
        ? a.c.mapping.Head
        : names.head;
  const joint = byName(name);
  if (!joint && !both) return null;
  const rootInverse = a.root.getWorldQuaternion(Q()).invert(),
    relative = joint
      ? a.object
          .getWorldQuaternion(Q())
          .invert()
          .multiply(joint.getWorldQuaternion(Q()))
          .multiply(a.rest[name].cameraQ)
      : Q();
  let centre, source;
  if (both) {
    centre = byName(names.left).getWorldPosition(V()).lerp(byName(names.right).getWorldPosition(V()), 0.5);
    source = "Eye midpoint";
  } else {
    centre = joint.getWorldPosition(V());
    source = name;
    if (settings.mode === "Auto Eye") {
      const [up, forward] = camera65.eyeOffset(a.cached ? "fox" : a.name);
      const offset = new T.Vector3(0, up, forward)
        .applyQuaternion(relative)
        .multiply(a.object.scale)
        .applyQuaternion(a.object.getWorldQuaternion(Q()));
      centre.add(offset);
      source = name + " · estimated eyes";
    }
  }
  const p = centre.sub(a.object.getWorldPosition(V())).applyQuaternion(rootInverse);
  const e = new T.Euler().setFromQuaternion(relative, "YXZ");
  return { p: p.toArray(), r: [e.x, e.y, e.z], source };
}
export function driveCamera(g, a, t, m, dt, lookPitch, lookYaw, cast) {
  const c = a.c,
    mount = c.mount,
    root = a.root,
    obj = a.object;
  obj.updateWorldMatrix(true, false);
  const anchor = anchorFor(a, mount);
  const result = camera65.solve(
    a.lensState,
    c,
    t,
    anchor,
    {
      ...m,
      heightScale: obj.scale.y,
      nativeDrop: obj.userData.nativeDrop ?? (a.model.userData.rigidPreview && !a.imported ? 0.26 : 0.291),
    },
    dt,
  );
  const origin = obj.getWorldPosition(V()),
    world = (v) => origin.clone().add(V().fromArray(v).applyQuaternion(root.quaternion));
  const start = root.position.clone();
  start.y += 1.32 - 0.3 * (m.crouch || 0) + (m.lift || 0);
  const proposed = world(result.p).toArray();
  const limited = mount.collision ? camera65.confine(start.toArray(), proposed, cast, mount.pad) : proposed;
  const cam = g.fps;
  cam.position.fromArray(limited);
  cam.rotation.set(
    T.MathUtils.clamp(lookPitch + result.r[0], -1.55, 1.55),
    lookYaw + result.r[1],
    result.r[2],
    "YXZ",
  );
  cam.updateMatrixWorld(true);
  // Translation handles live in actor space. The rotation handles follow the
  // camera's optical axis, irrespective of the orbit camera's orientation.
  const base = world(result.off);
  const source = anchor?.source || (mount.mode === "Manual" ? "Manual" : "Manual fallback");
  g.lens = {
    source,
    base,
    clipped: limited !== proposed,
    height: cam.position.y - root.position.y,
    anchor: anchor ? world(anchor.p) : base,
    mode: result.mode,
  };
}
