// Fox, Y up, local forward -Z. Solve in model space before applying the actor's
// world matrix. The same solver supplies the standalone GLB clips and live play.
const { sin, cos, PI, max, min, sqrt, abs } = Math;
const sat = (x) => max(0, min(x, 1));
const ease = (x) => {
  const u = sat(x);
  return u * u * (3 - 2 * u);
};
export const clips579 = {
  Idle: 3,
  Walk: 1,
  Run: 0.62,
  Backpedal: 1.05,
  StrafeLeft: 0.88,
  StrafeRight: 0.88,
  Crouch: 2.5,
  CrouchWalk: 1.18,
  Jump: 1.1,
  Aim: 2,
  Shoot: 1,
  Reload: 2.2,
  Slash: 0.81,
  Throw: 1.15,
  Hit: 0.65,
  Down: 1.3,
};
export function sample579(name, time) {
  const duration = clips579[name],
    u = time / duration,
    phase = u * 2 * PI;
  const m = { time: phase / 2.44, phase, breath: sin(phase), armed: true, lh: -0.3 };
  switch (name) {
    case "Idle":
      m.armed = false;
      break;
    case "Walk":
      m.forward = 0.55;
      break;
    case "Run":
      m.forward = 1;
      break;
    case "Backpedal":
      m.forward = -0.47;
      break;
    case "StrafeLeft":
      m.side = -0.7;
      break;
    case "StrafeRight":
      m.side = 0.7;
      break;
    case "Crouch":
      m.crouch = ease(u * 4) * ease((1 - u) * 4);
      break;
    case "CrouchWalk":
      m.crouch = 1;
      m.forward = 0.39;
      break;
    case "Jump":
      m.air = ease((u - 0.12) * 5) * ease((0.83 - u) * 6);
      m.land = 0.96 * max(0, sin(PI * sat((u - 0.7) / 0.3))) + 0.64 * sin(PI * sat(u / 0.21));
      m.lift = 0.44 * max(0, 1 - ((u - 0.49) / 0.32) ** 2);
      break;
    case "Aim":
      m.pitch = 0.34 * sin(phase);
      m.aim = 0.88;
      break;
    case "Shoot":
      m.kick = sin(PI * sat((u - 0.12) / 0.24)) ** 3 + 0.82 * sin(PI * sat((u - 0.49) / 0.24)) ** 3;
      break;
    case "Reload":
      m.reload = u;
      break;
    case "Slash":
      m.melee = true;
      m.swing = sin(PI * u) ** 2;
      break;
    case "Throw":
      m.thrown = true;
      m.toss = u;
      break;
    case "Hit":
      m.hurt = sin(PI * sat(1.45 * u)) ** 2;
      break;
    case "Down":
      m.dead = ease(u * 1.64);
      m.armed = false;
      break;
  }
  return m;
}

export function solver579(T, root) {
  const V = (...args) => new T.Vector3(...args),
    Q = () => new T.Quaternion();
  const bones = {},
    bind = {},
    globalQ = {},
    point = {},
    euler = new T.Euler();
  root.traverse((b) => {
    if (!b.isBone) return;
    bones[b.name] = b;
    bind[b.name] = b.position.clone();
    globalQ[b.name] = Q();
    point[b.name] = V();
  });
  const hips = bones.Pelvis,
    gun = new T.Matrix4(),
    chest = new T.Matrix4(),
    head = new T.Matrix4();
  const p = V(),
    q = Q(),
    v = V(),
    ik = V(),
    pole = V(),
    tip = V(),
    line = V(),
    bend = V(),
    hand = Q(),
    rot = Q(),
    weapon = Q();
  const aim = (a, x, y, z) => a.setFromEuler(euler.set(x, y, z, "YXZ"));
  // Update absolute model-space joints in parent order without traversing the scene.
  function joint(name, x = 0, y = 0, z = 0, absolute = false) {
    const b = bones[name],
      parent = b.parent.name,
      a = globalQ[name];
    if (!absolute) aim(b.quaternion, x, y, z);
    if (b === hips) {
      a.copy(b.quaternion);
      point[name].copy(b.position);
      return;
    }
    if (absolute) b.quaternion.copy(globalQ[parent]).invert().multiply(q);
    point[name].copy(b.position).applyQuaternion(globalQ[parent]).add(point[parent]);
    a.copy(globalQ[parent]).multiply(b.quaternion);
  }
  function pivot(name) {
    const b = bones[name],
      parent = b.parent.name;
    return p.copy(b.position).applyQuaternion(globalQ[parent]).add(point[parent]);
  }
  function align(name, child, delta) {
    q.setFromUnitVectors(v.copy(bind[child]).normalize(), delta.normalize());
    joint(name, 0, 0, 0, true);
  }
  // The pole is projected onto the solve plane. Keep a slight bend at full reach.
  function solve(A, B, C, target, guide) {
    const start = pivot(A),
      a = bind[B].length(),
      b = bind[C].length();
    line.subVectors(target, start);
    const length = max(abs(a - b) + 0.002, min(a + b - 0.0004, line.length()));
    line.normalize();
    const d = (length * length + a * a - b * b) / (2 * length);
    bend.copy(guide).addScaledVector(line, -line.dot(guide)).normalize();
    ik.copy(line)
      .multiplyScalar(d)
      .addScaledVector(bend, sqrt(max(0, a * a - d * d)));
    align(A, B, ik);
    ik.copy(line)
      .multiplyScalar(length - d)
      .addScaledVector(bend, -sqrt(max(0, a * a - d * d)));
    align(B, C, ik);
  }
  const sideData = [-1, 1].map((s) => {
    const k = s < 0 ? "L" : "R";
    // Build the closed-hand frame from the bind pose, with thumb toward +Y.
    const forward = bind["Fingers" + k].clone().normalize();
    const up = bind["Thumb" + k]
      .clone()
      .addScaledVector(forward, -forward.dot(bind["Thumb" + k]))
      .normalize();
    const back = forward.clone().negate();
    const grip = Q()
      .setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(up, back), up, back))
      .invert();
    return { k, s, grip };
  });
  const one = V(1, 1, 1);
  function pose(m) {
    const {
      phase = 0,
      time = 0,
      crouch = 0,
      side = 0,
      forward = 0,
      air = 0,
      land = 0,
      kick = 0,
      hurt = 0,
      armed = false,
      melee = false,
      thrown = false,
      swing = 0,
      toss = 0,
      aim: ads = 0,
      reload = 0,
      dead = 0,
      pitch = 0,
      lh = -0.3,
      zombie = false,
      rag = null,
    } = m;
    const pace = sat(Math.hypot(side, forward)),
      run = pace * (1 - air),
      stride = sin(phase),
      bob = cos(phase * 2);
    const breath = m.breath ?? sin(time * 2.44),
      rise = m.lift || 0;
    const r = sin(reload * PI) ** 2,
      busy = armed && !zombie && !rag;
    const turn = (busy ? (melee ? -0.23 : -0.59) : 0) + 0.07 * stride * run + 0.26 * r + 0.5 * swing;
    const lean = -(m.leanOffset||0) -0.12 * forward - 0.28 * crouch - 0.18 * land + 0.16 * hurt - 0.2 * zombie;
    const dip = 0.291 * crouch + 0.112 * land + (0.034 + 0.032 * bob) * run + 0.016 * air;
    hips.position.copy(bind.Pelvis);
    hips.position.x += 0.035 * run * stride + 0.008 * breath;
    hips.position.y += rise - 0.011 - dip + 0.005 * breath;
    hips.position.z += 0.098 * crouch + 0.026 * land;
    if (dead) {
      hips.position.set(0.03 * dead, 0.872 - 0.67 * dead, 0.48 * dead);
    }
    joint("Pelvis", 1.53 * dead + 0.12 * lean, 0.18 * turn - 0.09 * stride * run, 0.038 * run * stride);
    joint("Spine", 0.54 * lean - 0.016 * breath + 0.035 * kick, 0.37 * turn, -0.06 * side - 0.075 * hurt);
    joint(
      "Chest",
      0.34 * lean + 0.017 * breath + 0.035 * kick + 0.14 * pitch,
      0.45 * turn + 0.09 * stride * run,
      -0.1 * r,
    );
    joint("Neck", -0.25 * lean, -0.38 * turn, 0.035 * hurt);
    joint(
      "Head",
      0.54 * pitch - 0.61 * lean - 0.08 * kick + 0.014 * breath + 0.08 * hurt,
      -0.59 * turn + 0.055 * breath,
      0.027 * breath,
    );
    head.compose(point.Head, globalQ.Head, one);
    chest.compose(point.Chest, globalQ.Chest, one);
    for (let i = 0; i < 6; i++) {
      const wave = phase + 0.7 * i;
      joint(
        "Brush" + i,
        (i ? -0.062 : -0.22) * crouch + (i ? 0.026 : 0.074) * breath + 0.03 * run * sin(wave),
        (i ? 0.062 : 0.15) * (sin(time * 2.44 - i * 0.51) + run * sin(wave)) -
          0.038 * side -
          (i ? 0.005 : 0.82) * dead,
        -0.025 * breath + 0.029 * run * cos(wave),
      );
    }
    // Weapon socket and both wrists are solved from one transform. Reload releases
    // the support hand before bringing it to the magazine, then back to the rail.
    const arc = melee
      ? 0.34 - 1.13 * swing
      : thrown
        ? 0.23 + 1.54 * sin(PI * toss * 1.32)
        : pitch + 0.105 * kick + 0.28 * r;
    aim(weapon, arc, 0.19 * r + 0.38 * swing, -0.46 * r - 0.18 * swing);
    const lift = hips.position.y - bind.Pelvis.y;
    const anchor = tip.set(
      0.145 - 0.081 * r - 0.19 * swing,
      1.374 + lift + 0.048 * ads - 0.035 * crouch - 0.12 * r + 0.013 * breath,
      -0.295 + 0.067 * kick + 0.066 * r - 0.117 * swing - 0.049 * forward,
    );
    if (melee || thrown)
      anchor.set(
        0.22 - 0.24 * swing,
        1.22 + lift + 0.18 * swing + 0.19 * sin(PI * toss),
        -0.38 - 0.13 * swing,
      );
    gun.compose(anchor, weapon, one);
    for (const { s, k, grip } of sideData) {
      const left = s < 0,
        leg = "Thigh" + k,
        shin = "Shin" + k,
        foot = "Foot" + k;
      const cycle = phase + (left ? 0 : PI),
        step = cos(cycle),
        up = max(0, -sin(cycle));
      const amount = (0.285 + 0.115 * run) * (1 - 0.5 * crouch);
      const toe = up * run,
        ground = m.feet?.[left ? 0 : 1]?.lift || 0;
      const push = amount * step,
        sideStep = 0.285 * side * step;
      tip.set(
        s * (0.17 + 0.039 * crouch + 0.025 * air) + sideStep,
        0.148 + rise + ground + toe * (0.14 + 0.058 * run) * (m.strideHeight??1) + air * (left ? 0.214 : 0.066),
        0.032 - forward * push + 0.095 * abs(side) * s + (left ? -0.18 : 0.19) * air + s * 0.067 * crouch,
      );
      if (rag) {
        const j = left ? 3 : 9;
        align(leg, shin, ik.subVectors(rag[j + 1], rag[j]));
        align(shin, foot, ik.subVectors(rag[j + 2], rag[j + 1]));
        joint(foot, 0.2, s * 0.2, 0);
      } else if (dead) {
        joint(leg, -0.27 * dead, -0.13 * s * dead, 0.24 * s * dead);
        joint(shin, 0.52 * dead);
        joint(foot, -0.18 * dead, s * 0.22, 0);
      } else {
        solve(leg, shin, foot, tip, pole.set(s * (0.14 + 0.32 * crouch), 0, -1));
        aim(q, -0.28 * toe + 0.11 * air, -s * 0.093, 0.017 * s * run);
        joint(foot, 0, 0, 0, true);
      }
      joint("Toe" + k, 0.21 * toe);
      joint(
        "Ear" + k,
        0.057 * sin(phase + 1.1) * run + 0.055 * breath + 0.18 * hurt,
        s * 0.028 * breath,
        0.043 * s * sin(2.44 * time + s),
      );
      const holds = busy && (!left || (!melee && !thrown && lh != null));
      const arm = "Arm" + k,
        fore = "Forearm" + k,
        paw = "Hand" + k;
      joint("Clavicle" + k, holds ? -0.08 : 0, (holds ? 0.11 : 0.03) * s, 0.025 * s);
      if (rag) {
        const j = left ? 6 : 12;
        align(arm, fore, ik.subVectors(rag[j + 1], rag[j]));
        align(fore, paw, ik.subVectors(rag[j + 2], rag[j + 1]));
        joint(paw);
      } else if (holds || zombie) {
        if (zombie) {
          tip.set(0.26 * s, 1.35 + lift + 0.09 * s * stride, -0.48);
          hand.copy(grip);
        } else {
          if (left) {
            const shift = ease(reload / 0.25) * ease((1 - reload) / 0.24);
            tip.set(
              -0.05 - 0.043 * shift,
              -0.062 - 0.144 * shift,
              Math.max(-0.36, lh) + 0.086 + shift * 0.156,
            );
          } else tip.set(0.041, melee || thrown ? -0.052 : -0.062, melee || thrown ? 0.032 : 0.1);
          tip.applyMatrix4(gun);
          hand
            .copy(weapon)
            .multiply(aim(rot, left ? 0.08 : -0.045, s * 0.08, left ? 0.43 : 0))
            .multiply(grip);
        }
        solve(arm, fore, paw, tip, pole.set(s * 0.58, -1, 0.37));
        q.copy(hand);
        joint(paw, 0, 0, 0, true);
      } else {
        const sway = forward * step * 0.27;
        // Unarmed pendulum stays in body space, including jumps and falling.
        joint(arm, 0.09 - sway, s * 0.02, s * (-0.44 + 0.17 * air - 0.25 * dead));
        joint(fore, 0.31 + 0.15 * run + 0.29 * crouch + 0.22 * dead, -s * 0.15, 0);
        joint(paw, 0.08, 0.03 * s, 0.09 * s);
      }
      joint("Fingers" + k, 0, 0, s * (holds ? -1.18 : -0.29));
      joint("Thumb" + k, holds ? 0.37 : 0.09, 0, s * 0.16);
    }
    return gun;
  }
  return { pose, bones, gun, head, chest, point };
}
