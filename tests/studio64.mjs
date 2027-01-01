import lens65 from "../src/camera65.js";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import net from "node:net";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import { createRequire } from "node:module";
const folder = await mkdtemp(join(tmpdir(), "as64-"));
const sock = net.createServer().listen(0, "127.0.0.1");
await once(sock, "listening");
const PORT = String(sock.address().port);
await new Promise((r) => sock.close(r));
const key = randomBytes(32).toString("hex");
const server = spawn(process.execPath, ["server.js"], {
  env: {
    ...process.env,
    PORT,
    STUDIO_DATA_DIR: folder,
    STUDIO_KEY: key,
    AS_STUDIO_LOCAL: "1",
    DATABASE_URL: "",
    SUPABASE_URL: "",
    ADMIN_EMAILS: "",
  },
  stdio: "ignore",
});
const base = "http://127.0.0.1:" + PORT;
async function query(path, status, authorized = false, data) {
  const response = await fetch(base + path, {
    headers: authorized ? { authorization: "Studio " + key, "content-type": "application/json" } : {},
    method: data ? "PUT" : "GET",
    body: data ? JSON.stringify(data) : undefined,
  });
  const body = await response.text();
  assert.equal(response.status, status, path + " " + body.slice(0, 80));
  if (response.headers.get("content-type")?.includes("application/json")) return JSON.parse(body);
  return body;
}
try {
  for (let i = 0; i < 100; i++) {
    if (
      await fetch(base + "/status")
        .then((r) => r.ok)
        .catch(() => false)
    )
      break;
    await sleep(50);
  }
  assert.match(await query("/", 200), /training\/index.html/);
  assert.match(await query("/training/index.html", 200), /Training Ground/);
  for (let path of ["editor.mjs", "rig.mjs", "data/store.json"]) await query("/studio-server/" + path, 404);
  const api = "/api/studio/";
  const preset = { version: 64, character: "fox", config: { eye: 1.57 } };
  const scale = { character: "fox", scale: [1.02, 1.08, 1.02] };
  for (let path of ["editor.mjs", "rig.mjs", "session", "presets", "presets/Fox"]) await query(api + path, 403);
  await query(api + "presets/Fox", 403, false, preset);
  await query(api + "publish", 403, false, scale);
  assert.deepEqual(await query(api + "published", 200), {});
  assert.equal((await query(api + "session", 200, true)).editor, "Developer");
  for (let path of ["editor.mjs", "rig.mjs"]) assert.match(await query(api + path, 200, true), /export /);
  await query(api + "presets/Fox", 404, true);
  await query(api + "presets/Fox", 400, true, {});
  await query(api + "presets/Fox", 200, true, preset);
  assert.deepEqual(await query(api + "presets/Fox", 200, true), preset);
  assert.equal((await query(api + "presets", 200, true))[0].name, "Fox");
  for (const bad of [
    [-1, 1, 2],
    [1e100, 1, 1],
    [1, 1e-99, 1],
    [1, 1, null],
    [0, 1, 1],
    [1, 1],
    ["1", 1, 1],
  ])
    await query(api + "publish", 400, true, { ...scale, scale: bad });
  await query(api + "publish", 400, true, { ...scale, character: "other.fbx" });
  assert.deepEqual(await query(api + "published", 200), {});
  for (const values of [
    [0.55, 0.55, 0.55],
    [1.75, 1.75, 1.75],
    [0.001, 6.1, 1.8],
  ]) {
    const saved = await query(api + "publish", 200, true, { character: "fox", scale: values });
    assert.deepEqual(saved.fox, values);
    assert.deepEqual(await query(api + "published", 200), saved);
  }
  await query(api + "publish", 200, true, scale);
  assert.deepEqual(await query(api + "published", 200), { fox: scale.scale });
  assert.equal((await query(api + "presets", 200, true)).length, 1);
  const av = { character: "fox", profile: { pose: "Tactical", width: 1.09, fx: "Arc" } };
  assert.deepEqual(await query(api + "arms", 200), {});
  await query(api + "arms", 403, false, av);
  for (const bad of [
    { width: -1 },
    { curl: 2 },
    { sample: "_file" },
    { fx: "unknown" },
    { pattern: "<img>" },
    { cloth: "#abc" },
  ])
    await query(api + "arms", 400, true, { character: "cow", profile: bad });
  await query(api + "arms", 400, true, { ...av, character: "unavailable" });
  await query(api + "arms", 200, true, av);
  const allArms = await query(api + "arms", 200);
  assert.equal(allArms.fox.width, 1.09);
  assert.equal(allArms.fox.fx, "Arc");
  const newBatch = await query(api + "arms", 200, true, { ...av, character: "*" });
  assert.equal(Object.keys(newBatch).length, 10);
  assert.deepEqual(newBatch.crocodile, allArms.fox);
  await query(api + "arms", 200, true, { character: "*", profile: null });
  assert.deepEqual(await query(api + "arms", 200), {});
  console.log("FPS arms publishing · access, sanitization, single, all, clear OK");
  const profile = {
    mount: lens65.defaults(),
    eye: 1.62,
    fov: 71,
    weaponFov: 65,
    camera: { p: [0, 0.05, 0], r: [0, 2, 0], s: [1, 1, 1] },
  };
  const saved = { character: "fox", profile };
  assert.deepEqual(await query(api + "cameras", 200), {});
  await query(api + "camera", 403, false, saved);
  for (const invalid of [
    { ...saved, character: "other.fbx" },
    { ...saved, profile: { ...profile, eye: 50 } },
    { ...saved, profile: {} },
    { character: "fox" },
  ])
    await query(api + "camera", 400, true, invalid);
  await query(api + "camera", 200, true, { ...saved, profile: { ...profile, private: "not public" } });
  assert.deepEqual(await query(api + "cameras", 200), { fox: profile });
  assert.equal((await query(api + "presets", 200, true)).length, 1);
  await query(api + "camera", 200, true, { character: "fox", profile: null });
  assert.deepEqual(await query(api + "cameras", 200), {});
  assert.deepEqual(await query(api + "published", 200), { fox: scale.scale });
  const multi = { cat: [2, 1, 1], cow: [0.5, 2, 1], pig: [7, 1, 2] };
  await Promise.all(
    Object.entries(multi).map(([character, scale]) => query(api + "publish", 200, true, { character, scale })),
  );
  assert.deepEqual(await query(api + "published", 200), { fox: scale.scale, ...multi });
  const handler = createRequire(import.meta.url)("../studio-server/api.cjs")({
    cloud: { adminFromJwt: async (t) => (t === "valid-test-token" ? "admin@example.invalid" : null) },
    apiJson: (res, s, d) => ({ s, d }),
  });
  const auth = (t) =>
    handler(
      { method: "GET", headers: { authorization: "Bearer " + t } },
      { setHeader() {} },
      api + "editor.mjs",
    );
  assert.equal((await auth("player")).s, 403);
  const check = await handler(
    { method: "GET", headers: { authorization: "Bearer valid-test-token" } },
    { setHeader() {}, end: (v) => v },
    api + "editor.mjs",
  );
  assert.equal(check.toString(), await readFile("studio-server/editor.mjs", "utf8"));
  console.log(
    "Studio 6.5.1 OK · public range, protected modules, admin adapter, local storage, shared scale and camera, preset validation",
  );
} finally {
  if (server.exitCode === null) {
    const stopped = once(server, "exit");
    server.kill();
    await stopped;
  }
  await rm(folder, { force: true, recursive: true });
}
