import { wardrobe, wristEffect } from "./coat66.mjs";
// Local-only FPS gloves. Coordinates are in metres. In the right glove's
// reference frame +Y points to the fingers and +Z out of the back of the hand.
const sat = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => ((x = sat(x)), x * x * (3 - 2 * x));
// Pose indices follow the order of the reference mesh and glTF morph targets.
const CLOSED = 0,
  PINCH = 1,
  RELAX = 2,
  SPREAD = 3,
  RIFLE = 4,
  FIRE = 5,
  SUPPORT = 6;
const names = ["Closed", "Pinch", "Relax", "Spread", "Rifle", "Fire", "Support"];
export function createHands(T, view, asset, prepare) {
  const src = asset.scene;
  prepare(T, src);
  const palm = src.getObjectByName("Gauntlet"),
    fur = src.getObjectByName("Pelt"),
    digits = src.getObjectByName("Fingers");
  if (!palm || !fur || !digits || !palm.material.map) throw Error("Incomplete glove asset");
  // Reserve highlight detail for the light fur under the FPS key light.
  for (const mat of new Set([digits.material, palm.material, fur.material])) {
    mat.envMapIntensity = 0.34;
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        outgoingLight*=vec3(.83,.79,.8);
        outgoingLight=outgoingLight/(vec3(1.)+outgoingLight*.39);
        #include <opaque_fragment>`,
      );
    };
    mat.customProgramCacheKey = () => "Emberclaw578";
  }
  const api = globalThis.ASFps66;
  const materials = new Set([digits.material, palm.material, fur.material]);
  const skin = wardrobe(T, palm.material.map, materials, fur);
  fur.geometry.userData.flex578 = true;
  let tuning = api.defaults(),
    clock = 0,
    fx = "Off",
    enabled = false,
    shapeKey = "",
    fingers66 = [],
    version = 0;
  const standard = api.defaults();
  function dress(name, style = "Standard", profile = standard, at = 0, effects = true) {
    enabled = true;
    tuning = profile;
    clock = at;
    const key = [
      profile.curl,
      profile.index,
      profile.middle,
      profile.ring,
      profile.little,
      profile.thumb,
    ].join();
    if (key !== shapeKey) {
      shapeKey = key;
      version++;
      fingers66 = [profile.index, profile.middle, profile.ring, profile.little, profile.thumb].map((x) =>
        Math.min(1, Math.max(-1, x + profile.curl)),
      );
    }
    skin.apply(name, style, profile);
    fx = !effects
      ? "Off"
      : profile.fx !== "Auto"
        ? profile.fx
        : { Arctic: "Frost", Inferno: "Embers", Jade: "Glow" }[style] || "Off";
  }
  function setFox(on) {
    dress(on ? "fox" : "cow");
  }
  const original = digits.geometry;
  if (!original.morphTargetsRelative) throw Error("Expected relative finger poses");
  // Resolve glTF shape keys once. Both renderers then use identical positions
  // and normals, including the WebGPU path that does not run Three shaders.
  const poses = names.map((name, index) => {
    const k = digits.morphTargetDictionary[name];
    if (index && k == null) throw Error("Missing " + name);
    return ["position", "normal"].map((key) => {
      const start = original.attributes[key].array;
      if (!index) return start;
      const delta = original.morphAttributes[key][k].array;
      return start.map((v, i) => v + delta[i]);
    });
  });
  const group = new T.Group();
  group.name = "Emberclaw578";
  const normal = new T.Vector3(),
    wrist = new T.Vector3(),
    axis = new T.Vector3(),
    goal = new T.Vector3();
  const q = new T.Quaternion(),
    base = new T.Matrix4(),
    local = new T.Matrix4(),
    m = new T.Matrix4();
  const unit = new T.Vector3(1, 1, 1),
    v = new T.Vector3(),
    rot = new T.Euler();
  function make(side) {
    const hand = new T.Group(),
      glove = palm.clone(),
      arm = fur.clone();
    const g = new T.BufferGeometry();
    g.setIndex(original.index);
    g.setAttribute("uv", original.attributes.uv);
    for (const key of ["position", "normal"])
      g.setAttribute(key, original.attributes[key].clone().setUsage(T.DynamicDrawUsage));
    const fingers = new T.Mesh(g, digits.material);
    fingers.name = "Digits578";
    g.userData.flex578 = true;
    fingers.frustumCulled = false;
    hand.name = side === 1 ? "Right578" : "Left578";
    hand.matrixAutoUpdate = false;
    hand.add(glove, fingers);
    group.add(hand, arm);
    const trace = wristEffect(T, group);
    let lastVersion = -1;
    let lastA = -1,
      lastB = -1,
      lastMix = -1;
    function flex(a, b, t) {
      t = a === b ? 0 : Math.round(sat(t) * 240) / 240;
      if (lastA === a && lastB === b && lastMix === t && lastVersion === version) return;
      lastVersion = version;
      lastA = a;
      lastB = b;
      lastMix = t;
      const p = g.attributes.position,
        n = g.attributes.normal;
      for (let k = 0; k < 2; k++) {
        const attribute = k ? n : p,
          arr = attribute.array,
          A = poses[a][k],
          B = poses[b][k];
        if (!t) arr.set(A);
        else if (t === 1) arr.set(B);
        else for (let i = 0; i < arr.length; i++) arr[i] = A[i] + (B[i] - A[i]) * t;
        // The asset stores index, middle, ring, little and thumb in five equal lofts.
        const size = arr.length / 5;
        if (enabled && Number.isInteger(size))
          for (let j = 0; j < 5; j++) {
            const mix = fingers66[j];
            if (!mix) continue;
            const target = poses[mix > 0 ? CLOSED : SPREAD][k];
            for (let i = j * size; i < (j + 1) * size; i++) arr[i] += (target[i] - arr[i]) * Math.abs(mix);
          }
        attribute.needsUpdate = true;
      }
    }
    function place(matrix, end, a, b = a, t = 0) {
      group.visible = hand.visible = arm.visible = true;
      hand.matrix.copy(matrix);
      const twist = side < 0 ? tuning.wrist : tuning.right;
      if (twist) hand.matrix.multiply(turn.makeRotationY((twist * Math.PI) / 180));
      matrix = hand.matrix;
      hand.matrixWorldNeedsUpdate = true;
      flex(a, b, t);
      // Keep the cuff attached as the hand rolls. Re-aim the sleeve without
      // inheriting weapon scale, even during a reload or a reverse grip.
      wrist.set(0, -0.059, 0).applyMatrix4(matrix);
      arm.position.copy(wrist);
      axis.set(0, 1, 0).transformDirection(matrix);
      // The grip is the IK target. Choose an elbow on the intersection of
      // two spheres. The pole controls which way the arm bends. When the
      // weapon is too far forward, keep contact and extend the hidden upper arm.
      if (enabled && tuning.pose !== "Classic" && anchored) {
        const left = side < 0;
        const shoulder = joint.set(left ? -0.077 : 0.23, -0.31, -0.046);
        direction.subVectors(wrist, shoulder);
        const reach = direction.length();
        if (reach > 0.001) {
          direction.multiplyScalar(1 / reach);
          pole.subVectors(end, shoulder);
          pole.x += tuning.elbow * side;
          pole.y += tuning.bend;
          pole.addScaledVector(direction, -pole.dot(direction)).normalize();
          const lower = 0.33 * tuning.length,
            upper = Math.max(0.34, reach - lower + 0.074);
          const along = Math.min(reach, (reach * reach + upper * upper - lower * lower) / (2 * reach));
          end
            .copy(shoulder)
            .addScaledVector(direction, along)
            .addScaledVector(pole, Math.sqrt(Math.max(0, upper * upper - along * along)));
        }
      } else {
        end.x += side * tuning.elbow;
        end.y += tuning.bend;
      }
      normal.subVectors(wrist, end);
      normal.normalize();
      matrix.decompose(v, q, unit);
      arm.quaternion.setFromUnitVectors(axis, normal).multiply(q);
      arm.scale.set(1.04 * tuning.width, tuning.length, 1.04 * tuning.width);
      trace.update(arm, fx, clock, tuning.power);
    }
    return {
      place,
      hide() {
        hand.visible = arm.visible = false;
        trace.hide();
      },
    };
  }
  const joint = new T.Vector3(),
    pole = joint.clone(),
    direction = joint.clone(),
    turn = new T.Matrix4();
  let anchored = false;
  const L = make(-1),
    R = make(1);
  group.visible = false;
  view.add(group);
  const mirror = new T.Matrix4().makeScale(-1, 1, 1);
  const orientation = (x, y, z) => new T.Matrix4().makeBasis(...[x, y, z].map((a) => new T.Vector3(...a)));
  const trigger = orientation([0, -1, 0], [0, 0, -1], [1, 0, 0]);
  const melee = orientation([0, 0, -1], [0, 1, 0], [1, 0, 0]);
  const vertical = orientation([0, -1, 0], [0, 0, -1], [-1, 0, 0]);
  const bias = new T.Matrix4().makeRotationZ(0.26);
  const knifeL = orientation([0, 0, -1], [1, 0, 0], [0, 1, 0]);
  const scratch = new T.Matrix4();
  function weapon(left, right, o) {
    const { lh, grip, reload, kick, tool, thrown, pistol } = o;
    anchored = !tool && !thrown;
    const tactical = enabled && tuning.pose !== "Classic";
    base.fromArray(right);
    local.copy(tool ? melee : trigger);
    if (tool) local.setPosition(0.026, -0.011, 0.009);
    else
      local.setPosition(
        thrown ? 0.043 : pistol ? 0.037 : 0.043,
        thrown ? -0.041 : pistol ? -0.075 : -0.084,
        thrown ? 0.018 : 0.032,
      );
    m.multiplyMatrices(base, local);
    R.place(
      m,
      goal.set(0.275, -0.37, -0.04),
      tool ? CLOSED : thrown ? SUPPORT : RIFLE,
      tool ? CLOSED : thrown ? SUPPORT : FIRE,
      kick || 0,
    );
    if (!left) {
      if (tactical && (tool || thrown)) {
        // Free support hand opens from the lower left, clear of the crosshair.
        const swing = o.swing || 0;
        local.copy(knifeL).multiply(scratch.makeRotationY(0.48)).premultiply(turn.makeRotationZ(0.26));
        local.setPosition(
          -0.239 - 0.072 * swing,
          -0.157 + 0.005 * Math.sin(clock * 2.7) - 0.088 * swing,
          -0.49,
        );
        L.place(local, goal.set(-0.48, -0.34, -0.29), RELAX, SPREAD, 0.67 + 0.085 * Math.sin(clock * 2.1));
      } else if (tactical && pistol) {
        local.copy(vertical).premultiply(turn.makeRotationZ(0.44)).setPosition(-0.051, -0.095, 0.031);
        m.multiplyMatrices(base, local);
        L.place(m, goal.set(-0.23, -0.51, -0.24), SUPPORT, RIFLE, 0.25);
      }
      return;
    }
    base.fromArray(left);
    const mag = reload ? ease(reload / 0.19) * ease((1 - reload) / 0.2) : 0;
    const contact = 1 - mag;
    const angled = grip === "angle",
      upright = grip === "vertical";
    const roll = upright ? 0 : angled ? 0.33 : 0.56;
    const yaw = upright || angled ? 0 : -0.35;
    local.copy(vertical);
    local.premultiply(scratch.makeRotationZ(roll * contact));
    local.premultiply(scratch.makeRotationY(yaw * contact));
    const x = upright ? -0.046 : angled ? -0.041 : -0.065;
    const y = upright || angled ? -0.057 : grip === "beam" ? -0.063 : -0.041;
    local.setPosition(x * contact - 0.046 * mag, y * contact - 0.058 * mag, lh + 0.015 + tuning.grip * contact);
    m.multiplyMatrices(base, local);
    if (tactical) goal.set(0.23, -0.61, -0.31);
    else goal.set(-0.285, -0.425, -0.093);
    L.place(m, goal, upright ? RIFLE : SUPPORT, SUPPORT, mag);
  }
  function knife(lp, rp, tip, la, time) {
    anchored = false;
    // Recover finger extension from the author's baked phalanx channel.
    // The source glove stays hidden. All clip times and pivots remain intact.
    v.copy(tip.position).sub(rp.position).applyQuaternion(q.copy(rp.quaternion).invert());
    const open = sat((v.z - 0.011) / 0.028);
    // Roll round the handle, keeping the centre of grasp fixed while the
    // forearm follows the pitch of the authored flip and catch.
    const tilt = ease((-rp.matrixWorld.elements[1] - 0.32) / 0.64);
    local.makeRotationX(-1.17 - 0.89 * tilt).multiply(bias);
    v.set(0, -0.014, 0.03).applyMatrix4(local);
    v.y += 0.028 - 0.029 * ease(open / 0.65);
    local.setPosition(v);
    m.multiplyMatrices(rp.matrixWorld, local);
    goal.set(0.214 - 0.184 * tilt, -0.398, -0.473);
    if (open < 0.5) R.place(m, goal, CLOSED, PINCH, open * 2);
    else R.place(m, goal, PINCH, SPREAD, (open - 0.5) * 2);
    local.copy(knifeL).multiply(scratch.makeRotationY(0.17)).setPosition(0.003, 0.014, -0.008);
    m.multiplyMatrices(lp.matrixWorld, local);
    goal.set(0.21, 0, 0).applyMatrix4(la.matrixWorld);
    L.place(m, goal, RELAX, SPREAD, 0.2 + 0.07 * Math.sin(time * 2.5));
  }
  function inspect(t, aspect) {
    anchored = false;
    const up = ease(t / 0.42) * ease((2.9 - t) / 0.43);
    const a = Math.min(1, aspect / (16 / 9));
    const spread =
      0.19 + 0.78 * ease((t - 0.24) / 0.61) - 0.64 * ease((t - 1.2) / 0.49) + 0.33 * ease((t - 1.82) / 0.51);
    for (const side of [-1, 1]) {
      const left = side < 0,
        swing = Math.sin(t * 3 + (left ? 0 : 0.64));
      local.makeRotationFromEuler(
        rot.set(
          -0.14 + 0.12 * swing,
          left ? Math.PI + 0.28 - 0.21 * swing : 0.47 + 0.21 * swing,
          side * (0.29 + 0.09 * swing + 0.38 * (1 - up)),
          "ZYX",
        ),
      );
      if (left) local.multiply(mirror);
      local.setPosition(
        side * (0.099 + 0.012 * swing + 0.035 * (1 - up)),
        -0.009 - ((1 - up) * 0.315) / a + (left ? -0.017 : 0) + swing * 0.006,
        -0.558,
      );
      (left ? L : R).place(
        local,
        goal.set(side * 0.253, -0.327 / a, -0.45),
        RELAX,
        SPREAD,
        left ? 0.96 - 0.66 * spread : spread,
      );
    }
  }
  return {
    dress,
    setFox,
    weapon,
    knife,
    inspect,
    begin() {
      group.visible = false;
      L.hide();
      R.hide();
    },
    active: () => group.visible,
  };
}
