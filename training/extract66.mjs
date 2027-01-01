import * as T from "three";
import { resetPose } from "./actors.mjs";

// Bake a skin and a low-resolution radius field from the actual forearm surface.
// Only numeric samples leave the tool. No mesh, path, shader or image URL is published.
export function extract66(actor) {
  const norm = (s) =>
    s
      .toLowerCase()
      .replace(/^mixamorig\d*:?/, "")
      .replace(/[_.: -]/g, "");
  const find = (part, side) => {
    const prefix = side === "L" ? "left" : "right",
      k = part + side;
    const variants = [norm(k), prefix + part.toLowerCase(), part.toLowerCase() + prefix];
    if (part === "Forearm") variants.push("lowerarm" + side.toLowerCase(), prefix + "lowerarm");
    return (
      actor.bones[actor.c.mapping[k]] || Object.values(actor.bones).find((b) => variants.includes(norm(b.name)))
    );
  };
  const side = ["L", "R"].find((s) => find("Hand", s) && find("Forearm", s));
  if (!side) throw Error("Map Forearm and Hand on one side under Rig, or use a rigged FBX / GLB.");
  const upper = find("Forearm", side),
    hand = find("Hand", side);
  const snapshot = Object.values(actor.bones).map((b) => [
    b,
    b.position.clone(),
    b.quaternion.clone(),
    b.scale.clone(),
  ]);
  const sources = [],
    textures = new Map(),
    mat = new T.MeshBasicMaterial({ side: T.DoubleSide });
  const V = () => new T.Vector3();
  try {
    resetPose(actor);
    actor.root.updateMatrixWorld(true);
    const wrist = hand.getWorldPosition(V()),
      elbow = upper.getWorldPosition(V());
    const y = elbow.clone().sub(wrist),
      len = y.length();
    if (len < 0.001) throw Error("Wrist and elbow overlap. Correct the rig first.");
    y.normalize();
    const x = V()
      .crossVectors(y, Math.abs(y.z) > 0.95 ? V().set(1, 0, 0) : V().set(0, 0, 1))
      .normalize();
    const z = V().crossVectors(x, y).normalize();
    actor.model.traverse((mesh) => {
      if (!mesh.isMesh || !mesh.geometry?.attributes.position) return;
      const attr = mesh.geometry.attributes;
      const rigid = upper === mesh.parent || mesh.parent === hand || upper.getObjectById(mesh.id);
      if (!mesh.isSkinnedMesh && !rigid) return;
      const g = mesh.geometry.index ? mesh.geometry : null;
      const count = g ? g.index.count : attr.position.count;
      const indices = [],
        points = [],
        tmp = V();
      if (mesh.isSkinnedMesh) mesh.skeleton.update();
      for (let i = 0; i < attr.position.count; i++) {
        mesh.getVertexPosition(i, tmp);
        tmp.applyMatrix4(mesh.matrixWorld);
        points.push(tmp.x, tmp.y, tmp.z);
      }
      const pos = new T.Float32BufferAttribute(points, 3);
      const ids = [];
      for (let j = 0; j < count; j += 3) {
        const i = g ? g.index.getX(j) : j,
          b = g ? g.index.getX(j + 1) : j + 1,
          c = g ? g.index.getX(j + 2) : j + 2;
        tmp.fromBufferAttribute(pos, i).sub(wrist);
        const t = tmp.dot(y) / len;
        if (t < -0.4 || t > 1.3 || tmp.addScaledVector(y, -t * len).length() > len * 0.56) continue;
        indices.push(i, b, c);
        ids.push(j);
      }
      if (!indices.length) return;
      const geom = new T.BufferGeometry();
      geom.setAttribute("position", pos);
      geom.setIndex(indices);
      if (attr.uv) geom.setAttribute("uv", attr.uv);
      const baker = new T.Mesh(geom, mat);
      baker.userData = { mesh, ids };
      sources.push(baker);
    });
    const ray = new T.Raycaster(),
      dir = V(),
      origin = V();
    ray.far = 0.45 * len;
    const out = new Uint8Array(6400),
      radii = new Float32Array(256),
      hits = new Uint16Array(256);
    const valid = new Uint8Array(2048);
    let total = 0,
      mean = 0;
    const pigment = [0, 0, 0];
    let handHits = 0;
    // A short additional ring just past the wrist captures palm pigment
    // while leaving the hand topology and all finger poses intact.
    for (let i = 0; i < 2112; i++) {
      const u = i % 64,
        v = i >> 6,
        angle = 2 * Math.PI * ((u + 0.5) / 64 - 0.5);
      dir.copy(x).multiplyScalar(Math.sin(angle)).addScaledVector(z, Math.cos(angle));
      origin.copy(wrist).addScaledVector(y, len * (i >= 2048 ? -0.073 : 0.055 + (0.69 * v) / 31));
      ray.set(origin, dir);
      const hit = ray.intersectObjects(sources, false)[0];
      if (!hit || !Number.isFinite(hit.distance)) continue;
      const { mesh, ids } = hit.object.userData;
      const j = ids[hit.faceIndex],
        group = mesh.geometry.groups.find((a) => j >= a.start && j < a.start + a.count);
      const m = Array.isArray(mesh.material) ? mesh.material[group?.materialIndex || 0] : mesh.material;
      const col = actor.materials.find((o) => o.mat === m)?.color.clone() || new T.Color(1, 1, 1);
      const vc = mesh.geometry.attributes.color;
      if (vc) col.multiply(new T.Color().fromBufferAttribute(vc, hit.face.a));
      col.convertLinearToSRGB();
      let rgb = col.toArray().map((v) => Math.min(255, Math.max(0, v * 255)));
      const tex = m?.map;
      if (tex?.image?.width && hit.uv) {
        if (!textures.has(tex)) {
          const surface = document.createElement("canvas");
          surface.width = surface.height = 512;
          const ctx = surface.getContext("2d");
          ctx.drawImage(tex.image, 0, 0, 512, 512);
          textures.set(tex, ctx.getImageData(0, 0, 512, 512).data);
        }
        tex.updateMatrix();
        const uv = tex.transformUv(hit.uv);
        const idx =
          4 *
          (Math.min(511, Math.max(0, Math.floor(uv.x * 512))) +
            512 * Math.min(511, Math.max(0, Math.floor(uv.y * 512))));
        const pixels = textures.get(tex);
        rgb = rgb.map((v, k) => (v * pixels[idx + k]) / 255);
      }
      if (i >= 2048) {
        for (let h = 0; h < 3; h++) pigment[h] += rgb[h];
        handHits++;
        continue;
      }
      out.set(rgb, i * 3);
      const k = (v >> 2) * 32 + (u >> 1);
      radii[k] += hit.distance;
      hits[k]++;
      mean += hit.distance;
      total++;
      valid[i] = 1;
    }
    if (total < 390)
      throw Error("No continuous forearm surface detected. Check the rest pose and arm weights.");
    mean /= total;
    for (let i = 0; i < 2048; i++)
      if (!valid[i]) {
        let j = i;
        for (let d = 1; d < 2048; d++) {
          if (valid[i - d]) {
            j = i - d;
            break;
          }
          if (valid[i + d]) {
            j = i + d;
            break;
          }
        }
        out.copyWithin(i * 3, j * 3, j * 3 + 3);
      }
    for (let i = 0; i < 256; i++)
      out[i + 6144] = hits[i]
        ? Math.round(Math.max(104, Math.min(154, (128 * radii[i]) / hits[i] / mean)))
        : 128;
    if (!handHits) {
      for (let i = 0; i < 64; i++) for (let k = 0; k < 3; k++) pigment[k] += out[i * 3 + k];
      handHits = 64;
    }
    const fingertip =
      "#" +
      pigment
        .map((v) =>
          Math.round(v / handHits)
            .toString(16)
            .padStart(2, "0"),
        )
        .join("");
    return { fingertip, sample: btoa(String.fromCharCode(...out)), coverage: Math.round(total / 20.48), side };
  } finally {
    for (const [b, p, q, s] of snapshot) {
      b.position.copy(p);
      b.quaternion.copy(q);
      b.scale.copy(s);
    }
    actor.root.updateMatrixWorld(true);
    for (const m of sources) m.geometry.dispose();
    mat.dispose();
  }
}
