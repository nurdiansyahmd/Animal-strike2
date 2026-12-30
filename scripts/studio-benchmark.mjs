import init from "jolt-physics/wasm-compat";
import R from "@dimforge/rapier3d-compat";
const shapes = [
  [0, -0.1, 0, 10, 0.1, 10],
  ...Array.from({ length: 60 }, (_, i) => [
    (i % 6) * 0.515 - 1.5,
    1 + Math.floor(i / 12) * 0.7,
    Math.floor((i % 12) / 6) * 0.52,
    0.25,
    0.25,
    0.25,
  ]),
];
function run(fn, y) {
  let durations = [];
  for (let i = 0; i < 300; i++) {
    let t = performance.now();
    fn();
    if (i >= 10) durations.push(performance.now() - t);
  }
  durations.sort((a, b) => a - b);
  return [y(), durations[145], durations[275]];
}
let t = performance.now();
await R.init();
console.log("Rapier init", performance.now() - t);
for (let k = 0; k < 3; k++) {
  const w = new R.World({ x: 0, y: -9.81, z: 0 });
  let test;
  shapes.forEach(([x, y, z, ...sizes], i) => {
    let b = w.createRigidBody(
      (i ? R.RigidBodyDesc.dynamic() : R.RigidBodyDesc.fixed()).setTranslation(x, y, z),
    );
    if (i === 1) test = b;
    w.createCollider(R.ColliderDesc.cuboid(...sizes), b);
  });
  console.log(
    "Rapier",
    run(
      () => w.step(),
      () => test.translation().y,
    ),
  );
  w.free();
}
t = performance.now();
const J = await init();
console.log("Jolt init", performance.now() - t);
for (let k = 0; k < 3; k++) {
  const s = new J.JoltSettings(),
    f = new J.ObjectLayerPairFilterTable(2),
    l = new J.BroadPhaseLayerInterfaceTable(2, 2);
  f.EnableCollision(0, 1);
  f.EnableCollision(1, 1);
  for (let i = 0; i < 2; i++) l.MapObjectToBroadPhaseLayer(i, new J.BroadPhaseLayer(i));
  s.mObjectLayerPairFilter = f;
  s.mBroadPhaseLayerInterface = l;
  s.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(l, 2, f, 2);
  const sim = new J.JoltInterface(s),
    bi = sim.GetPhysicsSystem().GetBodyInterface();
  let test;
  shapes.forEach(([x, y, z, ...dims], i) => {
    const half = new J.Vec3(...dims),
      shape = new J.BoxShape(half, 0.005),
      pos = new J.RVec3(x, y, z),
      q = new J.Quat(0, 0, 0, 1);
    let settings = new J.BodyCreationSettings(
        shape,
        pos,
        q,
        i ? J.EMotionType_Dynamic : J.EMotionType_Static,
        i ? 1 : 0,
      ),
      b = bi.CreateBody(settings);
    bi.AddBody(b.GetID(), J.EActivation_Activate);
    if (i === 1) test = b;
    [settings, half, pos, q].forEach((a) => J.destroy(a));
  });
  console.log(
    "Jolt",
    run(
      () => sim.Step(1 / 60, 1),
      () => test.GetPosition().GetY(),
    ),
  );
  J.destroy(sim);
  J.destroy(s);
}
