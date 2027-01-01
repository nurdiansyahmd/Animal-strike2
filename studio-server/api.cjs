// The editor and all private presets require the same authorization on every request.
const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const fps66 = require("../src/fps66.js");
const camera65 = require("../src/camera65.js");
const names = ["cow", "chicken", "pig", "horse", "sheep", "monkey", "cat", "fox", "panda", "crocodile"];
const validName = (x) => typeof x === "string" && /^[a-zA-Z0-9 _.-]{1,48}$/.test(x);
module.exports = ({ cloud, readBody, apiJson, onScale }) => {
  let writes = Promise.resolve();
  let db, ready;
  const folder = process.env.STUDIO_DATA_DIR || path.join(__dirname, "data");
  async function store() {
    if (!ready)
      ready = (async () => {
        if (cloud.studioPool) {
          const pool = cloud.studioPool;
          await pool.query(
            "CREATE TABLE IF NOT EXISTS as_studio64 (name text primary key, payload text not null, editor text not null, stamp bigint not null); ALTER TABLE as_studio64 ENABLE ROW LEVEL SECURITY",
          );
          return {
            get: async (k) => (await pool.query("SELECT payload FROM as_studio64 WHERE name=$1", [k])).rows[0],
            list: async () =>
              (
                await pool.query(
                  "SELECT name, stamp FROM as_studio64 WHERE name NOT LIKE '@%' ORDER BY stamp DESC LIMIT 200",
                )
              ).rows,
            put: (...v) =>
              pool.query(
                "INSERT INTO as_studio64 VALUES ($1,$2,$3,$4) ON CONFLICT(name) DO UPDATE SET payload=excluded.payload,editor=excluded.editor,stamp=excluded.stamp",
                v,
              ),
          };
        }
        fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
        try {
          const { DatabaseSync } = require("node:sqlite");
          db = new DatabaseSync(path.join(folder, "presets.db"));
          db.exec(
            "CREATE TABLE IF NOT EXISTS configs(name TEXT PRIMARY KEY,payload TEXT, editor TEXT, stamp INTEGER)",
          );
          return {
            get: (k) => db.prepare("SELECT payload FROM configs WHERE name=?").get(k),
            list: () =>
              db
                .prepare(
                  "SELECT name,stamp FROM configs WHERE name NOT LIKE '@%' ORDER BY stamp DESC LIMIT 200",
                )
                .all(),
            put: (...v) => db.prepare("INSERT OR REPLACE INTO configs VALUES(?,?,?,?)").run(...v),
          };
        } catch (error) {
          if (error.code !== "ERR_UNKNOWN_BUILTIN_MODULE") throw error;
          const file = path.join(folder, "store.json"),
            records = new Map(fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : []);
          return {
            get: (k) => records.get(k),
            list: () =>
              [...records.values()]
                .filter((a) => !a.name.startsWith("@"))
                .map(({ name, stamp }) => ({ name, stamp })),
            put: (name, payload, editor, stamp) => {
              records.set(name, { name, payload, editor, stamp });
              fs.writeFileSync(file + ".tmp", JSON.stringify([...records]));
              fs.renameSync(file + ".tmp", file);
            },
          };
        }
      })().catch((e) => {
        ready = null;
        throw e;
      });
    return ready;
  }
  const token = Buffer.from(process.env.STUDIO_KEY || "");
  return async (req, res, u) => {
    res.setHeader("Cache-Control", "no-store");
    const send = (n, v) => apiJson(res, n, v);
    try {
      const name = u.slice("/api/studio/".length),
        get = req.method === "GET";
      if ((name === "published" || name === "arms" || name === "cameras") && get) {
        if (
          !cloud.studioPool &&
          !ready &&
          !fs.existsSync(path.join(folder, "presets.db")) &&
          !fs.existsSync(path.join(folder, "store.json"))
        )
          return send(200, {});
        const d = await store();
        return send(
          200,
          JSON.parse(
            (await d.get(name === "arms" ? "@arms66" : name === "cameras" ? "@cameras" : "@scale"))?.payload ||
              "{}",
          ),
        );
      }
      const auth = req.headers.authorization || "",
        dev = Buffer.from(auth.startsWith("Studio ") ? auth.slice(7) : "");
      let editor;
      if (token.length >= 16 && token.length === dev.length && crypto.timingSafeEqual(token, dev))
        editor = "Developer";
      else if (auth.startsWith("Bearer "))
        try {
          editor = await cloud.adminFromJwt(auth.slice(7));
        } catch {}
      if (!editor) return send(403, { error: "Developer or administrator required" });
      if (get && name === "session") {
        await store();
        return send(200, { editor, db: cloud.studioPool ? "PostgreSQL" : db ? "SQLite" : "JSON store" });
      }
      if (get && ["editor.mjs", "rig.mjs"].includes(name)) {
        res.setHeader("Content-Type", "text/javascript; charset=utf-8");
        return res.end(fs.readFileSync(path.join(__dirname, name)));
      }
      if (get && name === "presets") return send(200, await (await store()).list());
      if (name.startsWith("presets/") && validName(name.slice(8))) {
        const k = name.slice(8),
          d = await store();
        if (get) {
          const data = await d.get(k);
          return data ? send(200, JSON.parse(data.payload)) : send(404, { error: "Preset not found" });
        }
        if (req.method === "PUT") {
          const v = await readBody(req, 4 * 1024 * 1024);
          if (
            v?.version !== 64 ||
            typeof v.character !== "string" ||
            !v.config ||
            typeof v.config !== "object" ||
            Array.isArray(v.config)
          )
            return send(400, { error: "Invalid studio preset" });
          await d.put(k, JSON.stringify(v), editor, Date.now());
          return send(200, { ok: true });
        }
      }
      if (name === "arms" && req.method === "PUT") {
        const { character, profile } = await readBody(req);
        const clean = fps66.profile(profile);
        if ((!names.includes(character) && character !== "*") || (profile !== null && !clean))
          return send(400, { error: "Invalid character or FPS arms profile" });
        const save = writes.then(async () => {
          const d = await store();
          const all = JSON.parse((await d.get("@arms66"))?.payload || "{}");
          for (const id of character === "*" ? names : [character]) {
            if (clean) all[id] = clean;
            else delete all[id];
          }
          await d.put("@arms66", JSON.stringify(all), editor, Date.now());
          return JSON.parse((await d.get("@arms66")).payload);
        });
        writes = save.catch(() => {});
        return send(200, await save);
      }
      if (name === "camera" && req.method === "PUT") {
        const { character, profile } = await readBody(req);
        const config = camera65.profile(profile);
        if (!names.includes(character) || (profile !== null && !config))
          return send(400, { error: "Invalid camera. Check character, offsets and camera limits." });
        const d = await store();
        const all = JSON.parse((await d.get("@cameras"))?.payload || "{}");
        if (config) all[character] = config;
        else delete all[character];
        await d.put("@cameras", JSON.stringify(all), editor, Date.now());
        return send(200, all);
      }
      if (name === "publish" && req.method === "PUT") {
        const { character, scale } = await readBody(req);
        if (!names.includes(character)) return send(400, { error: "Select a built-in character." });
        if (!camera65.validScale(scale))
          return send(400, { error: "Use three positive, finite scale values that can be rendered." });
        // Serialize read/modify/write for simultaneous publications to the same server.
        const save = writes.then(async () => {
          const d = await store();
          const all = JSON.parse((await d.get("@scale"))?.payload || "{}");
          all[character] = scale;
          await d.put("@scale", JSON.stringify(all), editor, Date.now());
          const saved = JSON.parse((await d.get("@scale"))?.payload || "{}");
          if (!scale.every((v, i) => saved[character]?.[i] === v)) throw Error("Scale verification failed");
          onScale?.(saved);
          return saved;
        });
        writes = save.catch(() => {});
        return send(200, await save);
      }
      return send(404, { error: "Unknown route" });
    } catch (e) {
      return send(e.code === "badjson" ? 400 : 503, { error: "Studio storage unavailable or invalid data" });
    }
  };
};
