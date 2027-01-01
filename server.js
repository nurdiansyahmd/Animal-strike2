#!/usr/bin/env node
/* =====================================================================
   ANIMAL STRIKE — multiplayer & matchmaking server
   Node.js 18+. The optional cloud service uses pg.
   - Serves AnimalStrike.html at  http://HOST:PORT/  (+ static assets: .js .glb .png ...)
   - WebSocket endpoint at        ws://HOST:PORT/ws
   - Quick-match matchmaking, public room browser, private rooms (5-letter code)
   - Relays game traffic between the room host (authoritative) and players
   - v5.8 Cloud Save: XP + stats in PostgreSQL (Supabase) when DATABASE_URL is set (see cloud.js)
   - v5.9 Accounts: Supabase Auth login (Email/Password) when SUPABASE_URL + SUPABASE_ANON_KEY are set
   - v5.9.1: login valid for 24 h (env SESSION_HOURS) · nickname saved with the account
   - v5.9.3 anti-cheat: server decides unlocks (animals / skins / accessories), times BOT matches itself,
     only counts online matches with 2+ real players, flags suspicious host reports
   Run:  node server.js            (PORT env var to change port, default 8080)
   ===================================================================== */
"use strict";
const http = require("http"),
  fs = require("fs"),
  path = require("path"),
  crypto = require("crypto"),
  os = require("os");
const Kit556=require("./src/armory556");
const cloud = require("./cloud"); // v5.8 Cloud Save
// Hybrid AI v1.1: optional decision service. Off unless explicitly enabled.
const AI_ENABLED = process.env.ANIMALSTRIKE_AI === "1";
let hybridAI = null;
if (AI_ENABLED) {
  import("./ai/hybridAI.mjs")
    .then(({ HybridAI }) => HybridAI.fromFiles(
      path.join(__dirname, "ai/ai_config.json"),
      path.join(__dirname, "ai/ai_model.json")))
    .then(ai => { hybridAI = ai; console.log("[hybrid-ai] ready"); })
    .catch(err => console.error("[hybrid-ai] disabled:", err.message));
}
/* Hybrid AI v2.0 data logger: records bot transitions (state -> action -> next state)
   for retraining in Google Colab. Off unless ANIMALSTRIKE_AI_LOG=1.
   - Stores ONLY bot sensor data, mode and map. No player names, IDs or IPs.
   - In-memory ring buffer + v2.1: saved permanently in Supabase (cloud.js, table ai_transitions).
   - Download: GET /ai-data with header "Authorization: Bearer <ANIMALSTRIKE_AI_LOG_TOKEN>". */
const AI_LOG = {
  enabled: AI_ENABLED && process.env.ANIMALSTRIKE_AI_LOG === "1",
  token: String(process.env.ANIMALSTRIKE_AI_LOG_TOKEN || ""),
  MAX: 20000,          // max records kept (~5 MB)
  LINK_MS: 3000,       // next state must arrive within 3 s to be a valid transition
  records: [],
  pending: new Map(),  // "room|bot" -> { s, a, src, at, mode, map }
  dropped: 0,
  r2: (v) => Math.round(v * 100) / 100,
  clean(st) {
    return {
      hp: this.r2(+st.hp), enemy_distance: this.r2(+st.enemy_distance),
      enemy_visible: +st.enemy_visible, cover_available: +st.cover_available,
      ammo: Math.round(+st.ammo), under_fire: +st.under_fire, grenade_near: +st.grenade_near,
    };
  },
  push(rec) {
    this.records.push(rec);
    if (this.records.length > this.MAX) { this.records.shift(); this.dropped++; }
    cloud.aiSave(rec); // v2.1: also stored permanently in Supabase
  },
  // Called after a VALID decision. Links the previous decision of this bot to its outcome.
  observe(r, botId, state, decision) {
    if (!this.enabled) return;
    const key = r.code + "|" + botId, now = Date.now();
    const st = this.clean(state), prev = this.pending.get(key);
    if (prev) {
      const dt = now - prev.at;
      if (dt <= this.LINK_MS)
        this.push({ v: 1, ts: prev.at, mode: prev.mode, map: prev.map, s: prev.s,
          a: prev.a, src: prev.src, ns: st, dt_ms: dt, end: 0 });
      else this.expire(prev); // gap too long: outcome unknown (died / round ended)
    }
    this.pending.set(key, { s: st, a: decision.action, src: decision.source, at: now,
      mode: r.mode, map: r.map });
  },
  // A decision with no follow-up: bot probably died, or round/match ended.
  expire(prev) {
    this.push({ v: 1, ts: prev.at, mode: prev.mode, map: prev.map, s: prev.s,
      a: prev.a, src: prev.src, ns: null, dt_ms: null, end: 1 });
  },
  flushRoom(code) {
    if (!this.enabled) return;
    for (const [k, prev] of this.pending)
      if (k.startsWith(code + "|")) { this.expire(prev); this.pending.delete(k); }
  },
  sweep() {
    if (!this.enabled) return;
    const now = Date.now();
    for (const [k, prev] of this.pending)
      if (now - prev.at > this.LINK_MS) { this.expire(prev); this.pending.delete(k); }
  },
  authorized(req) {
    if (this.token.length < 16) return false;
    const h = String(req.headers.authorization || "");
    const got = Buffer.from(h.startsWith("Bearer ") ? h.slice(7) : "");
    const want = Buffer.from(this.token);
    return got.length === want.length && crypto.timingSafeEqual(got, want);
  },
};
if (AI_LOG.enabled) setInterval(() => AI_LOG.sweep(), 5000).unref();

const PORT = +process.env.PORT || 8080;
const HTML = path.join(__dirname, "AnimalStrike.html");
const Wire548=require("./src/wire548.js");
const MAX_PLAYERS = 10,
  MAX_MSG = 256 * 1024,
  MODES = ["tdm", "bomb", "zombie", "type", "ffa", "prophunt", "ghost"], // v4.1: + Prop Hunt · v5.0: + Ghost Mode
  MAP_COUNT = 15;
const retiredMaps = new Set([7, 9, 10, 13]); // Keep wire IDs stable for the remaining maps.
const RISE_MAP = 11;
const ICE_RUSH_MAP = 12;
const MIRAGE_MAP = 14;
const TYPE_BANNED = new Set([5]);
const mapModeOk = (map, mode) => Number.isInteger(map) && map >= 0 && map < MAP_COUNT &&
  ((map !== RISE_MAP && map !== ICE_RUSH_MAP && map !== MIRAGE_MAP) || ["bomb","tdm","ffa"].includes(mode)) &&
  !retiredMaps.has(map) && (mode !== "type" || !TYPE_BANNED.has(map));
const randomModeMap = (mode) => {
  const ok = Array.from({length: MAP_COUNT}, (_, i) => i).filter(i => mapModeOk(i, mode));
  return ok[(Math.random() * ok.length) | 0];
};
const ANIMALS = [
  "cow",
  "chicken",
  "pig",
  "horse",
  "sheep",
  "monkey",
  "cat",
  "fox",
  "panda",
  "crocodile",
]; // v5.7: + cat, fox, panda
// v4.5: match settings live in the room, so they survive a host change
const KL_OPTS = [40, 60, 80, 100, 200],
  BR_OPTS = [3, 5, 7, 9],
  ZR_OPTS = [10, 15, 20];
const pickOpt = (v, list, def) => (list.includes(+v) ? +v : def);

const clients = new Map(); // id -> client
const rooms = new Map(); // code -> room
let nextId = 1,
  nextNo = 1;

/* ---------------- HTTP (game page + static assets) ---------------- */
const ROOT = __dirname;
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".bin": "application/octet-stream",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
};
// never serve server code / config / hidden files
const BLOCKED = new Set([
  "server.js",
  "net518.cjs",
  "cloud.js",
  "package.json",
  "package-lock.json",
  "start-server.bat",
]);
const zlib = require("zlib");
const GZIP = new Set([
  ".html",
  ".js",
  ".mjs",
  ".json",
  ".css",
  ".svg",
  ".gltf",
]);
// Share a single gzip job across simultaneous page loads. Only immutable public code
// goes in this cache. New ETags invalidate it. Model files still stream directly.
const akAsset = path.join(ROOT,"Assets","models","weapons","AK17.glb");
const spikeAsset = path.join(ROOT,"Assets","models","objectives","Spike_Plant.glb");
const hotCode = new Set([HTML,spikeAsset,akAsset, ...["vendor/three.core.js", "vendor/three.module.js",
  "src/fps66.js", "src/render/coat66.mjs","vendor/feedworks/GLTFLoader.js", "src/render/combat554.js", "src/weapon575.js", "src/render/relic575.mjs", "src/render/glacial576.mjs", "src/render/balisong577.mjs", "src/render/hands578.mjs", "src/render/fox579.mjs", "src/render/fox-motion579.mjs", "src/render/ak565.mjs", "src/render/culling539.js", "src/maps/icerush.js", "src/maps/mirage.js", "src/perf549.js", "src/nav547.js", "src/wire548.js", "weapon-sync.mjs"].map(name => path.join(ROOT, name))]);
const zipped = new Map();
function codeGzip(file, etag) {
  const prior = zipped.get(file);
  if (prior && prior.etag === etag) return prior.task;
  const task = fs.promises.readFile(file).then(bytes =>
    new Promise((resolve, reject) => zlib.gzip(bytes, {level: 6},
      (error, out) => error ? reject(error) : resolve(out))));
  zipped.set(file, {etag, task});
  task.catch(() => {
    if (zipped.get(file)?.task === task) zipped.delete(file);
  });
  return task;
}
function sendFile(req, res, file, cache) {
  fs.stat(file, (e, st) => {
    if (e || !st.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      return res.end("Not found");
    }
    const ext = path.extname(file).toLowerCase(),
      lm = st.mtime.toUTCString(),
      etag =
        '"' +
        st.size.toString(36) +
        "-" +
        Math.floor(st.mtimeMs).toString(36) +
        '"';
    const head = {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": cache,
      "Last-Modified": lm,
      ETag: etag,
      Vary: "Accept-Encoding",
    };
    // unchanged file -> 304 (no re-download)
    if (
      req.headers["if-none-match"] === etag ||
      (!req.headers["if-none-match"] && req.headers["if-modified-since"] === lm)
    ) {
      res.writeHead(304, head);
      return res.end();
    }
    const gz =
      (GZIP.has(ext) || file===spikeAsset || file===akAsset) &&
      st.size > 1024 &&
      /\bgzip\b/.test(req.headers["accept-encoding"] || "");
    if (gz) head["Content-Encoding"] = "gzip";
    else head["Content-Length"] = st.size;
    if (gz && hotCode.has(file) && st.size <= (file===spikeAsset||file===akAsset?12:3) * 1024 * 1024) {
      codeGzip(file, etag).then(bytes => {
        if (res.destroyed) return;
        head["Content-Length"] = bytes.length;
        res.writeHead(200, head);
        res.end(req.method === "HEAD" ? undefined : bytes);
      }).catch(() => {
        if (!res.destroyed && !res.headersSent) res.writeHead(500);
        res.end();
      });
      return;
    }
    res.writeHead(200, head);
    if (req.method === "HEAD") return res.end();
    const rs = fs.createReadStream(file);
    rs.on("error", () => res.destroy());
    gz ? rs.pipe(zlib.createGzip({ level: 6 })).pipe(res) : rs.pipe(res);
  });
}
/* ---------------- v5.13 Weapon editor API (database weapon_configs) ----------------
   GET    /api/weapons                         -> semua config (game + editor, publik)
   GET    /api/weapons/_me                     -> cek admin (Bearer JWT Supabase)
   PUT    /api/weapons/:id        {entry}      -> simpan 1 senjata (admin)
   DELETE /api/weapons/:id                     -> hapus 1 senjata (admin)
   GET    /api/weapons/:id/history             -> riwayat (admin)
   POST   /api/weapons/:id/restore/:historyId  -> pulihkan versi (admin) */
const W_STATUS = { jwt: 401, expired: 401, forbidden: 403, noadmin: 403, authoff: 503, invalid: 400, notfound: 404, badjson: 400, toolarge: 413 };
function apiJson(res, code, data) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(data));
}
function readBody(req, limit = 65536) {
  return new Promise((ok, no) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) {
        no(Object.assign(new Error("Body terlalu besar."), { code: "toolarge" }));
        req.destroy();
      } else chunks.push(c);
    });
    req.on("end", () => {
      try {
        ok(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {});
      } catch (e) {
        no(Object.assign(new Error("JSON tidak valid."), { code: "badjson" }));
      }
    });
    req.on("error", no);
  });
}
async function weaponApi(req, res, u) {
  const parts = u.split("/").filter(Boolean).slice(2); // after "api","weapons"
  const m = req.method;
  const admin = () => {
    const h = String(req.headers.authorization || "");
    return cloud.adminFromJwt(h.startsWith("Bearer ") ? h.slice(7) : "");
  };
  try {
    if (!parts.length) {
      if (m !== "GET" && m !== "HEAD") return apiJson(res, 405, { error: "Method tidak didukung." });
      return apiJson(res, 200, await cloud.listWeapons());
    }
    if (!cloud.enabled) return apiJson(res, 503, { error: "Database belum aktif di server (DATABASE_URL)." });
    if (parts[0] === "_me" && parts.length === 1 && m === "GET")
      return apiJson(res, 200, { email: await admin() });
    const id = parts[0];
    if (!/^[a-z][a-z0-9_]{0,39}$/.test(id)) return apiJson(res, 400, { error: "ID senjata tidak valid." });
    if (parts.length === 1 && m === "PUT") {
      const by = await admin();
      const body = await readBody(req);
      return apiJson(res, 200, { item: await cloud.saveWeapon(id, body.entry, by) });
    }
    if (parts.length === 1 && m === "DELETE") {
      const by = await admin();
      return apiJson(res, 200, { deleted: await cloud.deleteWeapon(id, by) });
    }
    if (parts.length === 2 && parts[1] === "history" && m === "GET") {
      await admin();
      return apiJson(res, 200, { items: await cloud.weaponHistory(id) });
    }
    if (parts.length === 3 && parts[1] === "restore" && m === "POST") {
      const by = await admin();
      if (!/^\d{1,18}$/.test(parts[2])) return apiJson(res, 400, { error: "ID riwayat tidak valid." });
      return apiJson(res, 200, { item: await cloud.restoreWeapon(id, parts[2], by) });
    }
    return apiJson(res, 404, { error: "Endpoint tidak ditemukan." });
  } catch (e) {
    const code = W_STATUS[e.code] || 500;
    if (code === 500) console.warn("[weapons]", m, u, e.message);
    return apiJson(res, code, { error: code === 500 ? "Kesalahan server." : e.message });
  }
}
const studioApi=require("./studio-server/api.cjs")({cloud,readBody,apiJson,
  onScale(scales){
    for(const client of clients.values()){
      try{send(client,{t:"scale651",scales})}catch{}
    }
  }
});
const server = http.createServer((req, res) => {
  let u;
  try {
    u = decodeURIComponent(req.url.split("?")[0]);
  } catch (e) {
    res.writeHead(400);
    return res.end("Bad request");
  }
  if(u.startsWith("/api/studio/"))return studioApi(req,res,u);
  // v5.13 weapon API (harus sebelum cek GET/HEAD karena memakai PUT/DELETE/POST)
  if (u === "/api/weapons" || u.startsWith("/api/weapons/")) {
    weaponApi(req, res, u);
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405);
    return res.end();
  }
  if (u === "/" || u === "/index.html" || u === "/AnimalStrike.html")
    return sendFile(req, res, HTML, "no-cache");
  // Hybrid AI v2.1: training data download (token protected, hidden when disabled)
  // With Cloud Save ON the data comes from Supabase (permanent), otherwise from memory.
  if (u === "/ai-data" || u === "/ai-data/stats") {
    if (!AI_LOG.enabled || !AI_LOG.authorized(req)) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      return res.end("Not found");
    }
    const q = new URL(req.url, "http://x").searchParams;
    const fail = (e) => {
      console.warn("[ai-data]", e.message);
      res.writeHead(503, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "database" }));
    };
    if (u === "/ai-data/stats") {
      const mem = { pending: AI_LOG.pending.size, uptime_s: Math.round(process.uptime()) };
      if (cloud.enabled) {
        cloud.aiStats()
          .then((s) => {
            res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
            res.end(JSON.stringify(Object.assign({ storage: "supabase" }, s, mem)));
          })
          .catch(fail);
        return;
      }
      const byAction = {};
      for (const x of AI_LOG.records) byAction[x.a] = (byAction[x.a] || 0) + 1;
      res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      return res.end(JSON.stringify(Object.assign({ storage: "memory",
        records: AI_LOG.records.length, max: AI_LOG.MAX, dropped: AI_LOG.dropped, byAction }, mem)));
    }
    const head = { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store",
      "Content-Disposition": 'attachment; filename="animalstrike_ai_data.jsonl"' };
    if (cloud.enabled) {
      cloud.aiExport(q.get("after") || "0", q.get("limit") || 5000)
        .then((rows) => {
          res.writeHead(200, head);
          if (req.method === "HEAD") return res.end();
          res.end(rows.map((x) => JSON.stringify(x)).join("\n") + (rows.length ? "\n" : ""));
        })
        .catch(fail);
      return;
    }
    res.writeHead(200, head);
    if (req.method === "HEAD") return res.end();
    return res.end(AI_LOG.records.map((x) => JSON.stringify(x)).join("\n") + "\n");
  }
  if (u === "/health") {
    // v5.8: keep-alive for UptimeRobot / GitHub Actions (also keeps Supabase from pausing)
    cloud
      .health()
      .then((h) => {
        res.writeHead(200, {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        });
        res.end(
          JSON.stringify(Object.assign({ ok: true, players: clients.size }, h)),
        );
      })
      .catch((e) => {
        res.writeHead(503, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, db: "error" }));
      });
    return;
  }
  if (u === "/auth-config") {
    // v5.9: public Supabase settings for the login popup (the anon key is public by design)
    res.writeHead(200, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    return res.end(JSON.stringify(cloud.authConfig()));
  }
  if (u === "/status") {
    res.writeHead(200, {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    });
    return res.end(
      JSON.stringify({ ok: true, players: clients.size, rooms: rooms.size }),
    );
  }
  const file = path.normalize(path.join(ROOT, u));
  const rel = path.relative(ROOT, file);
  const parts = rel.split(path.sep);
  if (
    rel.startsWith("..") ||
    // Updates extracted over older installs can leave retired assets on disk.
    /^src\/maps\/oceanliner\//i.test(parts.join("/")) ||
    (parts.length===3 && parts[0].toLowerCase()==="assets" &&
     parts[1].toLowerCase()==="maps" && /\.glb$/i.test(parts[2]) &&
     /^(?:arena0?1|oceanliner|midnightlibrary|feedworks?(?:shiftclash|tdm)?)(?:v\d+)?$/.test(
       parts[2].toLowerCase().slice(0,-4).replace(/[^a-z0-9]/g,"")
     )) ||
    path.isAbsolute(rel) ||
    parts.some((p) => p.startsWith(".") || p === "node_modules" || p === "tests" || p === "ai") ||
    parts[0].toLowerCase()==="studio-server" ||
    BLOCKED.has(rel.toLowerCase()) ||
    !MIME[path.extname(file).toLowerCase()]
  ) {
    res.writeHead(404, { "Content-Type": "text/plain" });
    return res.end("Not found");
  }
  // assets (models/textures) cache 7 days; code always revalidated
  const ext = path.extname(file).toLowerCase();
  // vendor libraries (three.js) + models/textures: cache 7 days; game code always revalidated (cheap 304)
  const cache =
    rel.split(path.sep)[0] === "vendor" ||
    ![".html", ".js", ".mjs", ".json", ".css"].includes(ext)
      ? "public, max-age=604800"
      : "no-cache";
  sendFile(req, res, file, cache);
});

/* ---------------- Minimal RFC6455 WebSocket ---------------- */
class Sock {
  constructor(socket) {
    this.s = socket;
    this.buf = Buffer.alloc(0);
    this.frag = null;
    this.alive = true;
    this.open = true;
    this.dead = false;
    this.onmsg = null;
    this.onclose = null;
    socket.setNoDelay(true);
    socket.on("data", (d) => this.data(d));
    socket.on("close", () => this.closed());
    socket.on("error", () => this.closed());
  }
  data(d) {
    this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d;
    for (;;) {
      if (this.buf.length < 2) return;
      const b0 = this.buf[0],
        b1 = this.buf[1],
        fin = b0 & 0x80,
        op = b0 & 0x0f,
        masked = b1 & 0x80;
      let len = b1 & 0x7f,
        off = 2;
      if (len === 126) {
        if (this.buf.length < 4) return;
        len = this.buf.readUInt16BE(2);
        off = 4;
      } else if (len === 127) {
        if (this.buf.length < 10) return;
        if (this.buf.readUInt32BE(2)) return this.close(1009);
        len = this.buf.readUInt32BE(6);
        off = 10;
      }
      if (len > MAX_MSG) return this.close(1009);
      const need = off + (masked ? 4 : 0) + len;
      if (this.buf.length < need) return;
      let payload = Buffer.from(
        this.buf.subarray(off + (masked ? 4 : 0), need),
      );
      if (masked) {
        const m = this.buf.subarray(off, off + 4);
        for (let i = 0; i < payload.length; i++) payload[i] ^= m[i & 3];
      }
      this.buf = this.buf.subarray(need);
      if (op === 8) {
        this.close(1000);
        return;
      }
      if (op === 9) {
        this.frame(10, payload);
        continue;
      }
      if (op === 10) {
        this.alive = true;
        continue;
      }
      if (op === 1 || op === 2) {
        if(this.frag)return this.close(1002);
        if (fin) this.msg(payload,op);
        else {this.frag=[payload];this.fragOp=op;this.fragBytes=len;}
      } else if (op === 0 && this.frag) {
        this.fragBytes+=len;
        if(this.fragBytes>MAX_MSG)return this.close(1009);
        this.frag.push(payload);
        if (fin) {
          const p = Buffer.concat(this.frag);
          this.frag = null;
          this.msg(p,this.fragOp);
        }
      }
    }
  }
  msg(p,op) {
    this.alive = true;
    if (this.onmsg) {
      try {
        this.onmsg(op===2?p:p.toString("utf8"));
      } catch (e) {
        console.error(e);
      }
    }
  }
  frame(op, payload) {
    if (!this.open) return;
    if (op !== 8 && this.s.writableLength > 4 * 1024 * 1024) return this.close(1008); // too slow, drop
    const len = payload.length;
    let h;
    if (len < 126) h = Buffer.from([0x80 | op, len]);
    else if (len < 65536) {
      h = Buffer.alloc(4);
      h[0] = 0x80 | op;
      h[1] = 126;
      h.writeUInt16BE(len, 2);
    } else {
      h = Buffer.alloc(10);
      h[0] = 0x80 | op;
      h[1] = 127;
      h.writeUInt32BE(0, 2);
      h.writeUInt32BE(len, 6);
    }
    try {
      this.s.write(Buffer.concat([h, payload]));
    } catch (e) {}
  }
  send(str) {
    this.frame(1, Buffer.from(str, "utf8"));
  }
  close(code) {
    if (!this.open) return;
    const b = Buffer.alloc(2);
    b.writeUInt16BE(code || 1000);
    this.frame(8, b);
    this.open = false;
    try {
      this.s.end();
    } catch (e) {}
    this.closed();
  }
  closed() {
    if (this.dead) return;
    this.dead = true;
    this.open = false;
    try {
      this.s.destroy();
    } catch (e) {}
    if (this.onclose) this.onclose();
  }
}

server.on("upgrade", (req, socket) => {
  if (
    req.url.split("?")[0] !== "/ws" ||
    String(req.headers.upgrade).toLowerCase() !== "websocket"
  ) {
    socket.destroy();
    return;
  }
  const key = req.headers["sec-websocket-key"];
  if (!key) {
    socket.destroy();
    return;
  }
  const acc = crypto
    .createHash("sha1")
    .update(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11")
    .digest("base64");
  socket.write(
    "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " +
      acc +
      "\r\n\r\n",
  );
  onConnect(new Sock(socket));
});

/* ---------------- Rooms & matchmaking ---------------- */
const clean = (s) =>
  String(s || "")
    .replace(/[<>&"'`]/g, "")
    .trim()
    .slice(0, 16) || "Player";
const send = (c, o) => c.ws.send(JSON.stringify(o));
const links = require("./net518.cjs").network({
  clients, rooms, send, broadcast:broadcastRoom, leave:leaveRoom
});
setInterval(links.tick, 500).unref();
function newCode() {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let c;
  do {
    c = "";
    for (let i = 0; i < 5; i++) c += A[(Math.random() * A.length) | 0];
  } while (rooms.has(c));
  return c;
}
// v2.9 room browser / waiting room: room number, room name, password lock, ready state, bots flag
const cleanRoom = (s) =>
  String(s || "")
    .replace(/[<>&"'`\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 24);
const cleanPw = (s) =>
  String(s || "")
    .replace(/[^\x21-\x7e]/g, "")
    .slice(0, 12);
const WEATHER522 = ["default","clear","cloudy","rain","storm","snow","fog","dynamic","random"];
const TIME522 = ["default","morning","day","afternoon","sunset","night","random"];
function roomInfo(r) {
  return {
    code: r.code,
    no: r.no,
    name: r.name,
    lock: !!r.pw,
    bots: r.bots !== false,
    smart520: r.smart520, difficulty:r.difficulty, ai520:AI_ENABLED,
    weather522:r.weather522, time522:r.time522, seed522:r.seed522,
    kl: r.kl,
    br: r.br,
    zr: r.zr,
    mode: r.mode,
    map: r.map,
    public: r.public,
    hostId: r.hostId, ownerId:r.ownerId, epoch:r.epoch,
    state: r.state, ended:!!r.ended,
    players: [...r.players].map((id) => {
      const c = clients.get(id);
      return {
        id,
        name: c.name,
        animal: c.animal,
        guns556: c.guns556 || {},
        team: c.team,
        ready: !!c.ready, away:!!c.away, afk:!!c.afk,
      };
    }),
  };
}
function broadcastRoom(r, ev) {
  const info = roomInfo(r),
    s = JSON.stringify({ t: "room", room: info, ev: ev || {} });
  const sh = JSON.stringify({
    t: "room",
    room: Object.assign({}, info, { pw: r.pw || "" }),
    ev: ev || {},
  }); // only the room owner sees the password
  for (const id of r.players) clients.get(id).ws.send(id === r.ownerId ? sh : s);
}
function roomList() {
  return [...rooms.values()]
    .filter((r) => r.public)
    .sort((a, b) => a.no - b.no)
    .map((r) => {
      const h = clients.get(r.hostId);
      return {
        code: r.code,
        no: r.no,
        name: r.name,
        host: h ? h.name : "",
        lock: !!r.pw,
        bots: r.bots !== false,
        mode: r.mode,
        map: r.map,
        n: r.players.size,
        max: MAX_PLAYERS,
        state: r.state,
      };
    });
}
function lobbyUsers() {
  const out = [];
  for (const c of clients.values())
    if (!c.room && c.named) {
      out.push({ id: c.id, name: c.name, animal: c.animal });
      if (out.length >= 60) break;
    }
  return out;
}
function createRoom(c, mode, map, pub, name, pw, bots, m) {
  m = m || {};
  const no = nextNo;
  nextNo = nextNo >= 999 ? 1 : nextNo + 1;
  const r = {
    code: newCode(), v518: !!c.v518,
    no,
    name: cleanRoom(name) || (c.name + "'s room").slice(0, 24),
    pw: cleanPw(pw),
    bots: bots !== false,
    smart520: m.smart520!==false,
    weather522:WEATHER522.includes(m.weather522)?m.weather522:"default",
    time522:TIME522.includes(m.time522)?m.time522:"default",
    seed522:crypto.randomInt(1,0x7fffffff),
    difficulty:["easy","normal","hard"].includes(m.difficulty)?m.difficulty:"normal",
    kl: pickOpt(m.kl, KL_OPTS, 40),
    br: pickOpt(m.br, BR_OPTS, 7),
    zr: pickOpt(m.zr, ZR_OPTS, 10),
    mode: MODES.includes(mode) ? mode : "tdm",
    map:
      mapModeOk(map, MODES.includes(mode) ? mode : "tdm") ? map : randomModeMap(MODES.includes(mode) ? mode : "tdm"),
    public: !!pub,
    hostId: c.id, ownerId:c.id, epoch:0,
    state: "lobby",
    players: new Set(),
    created: Date.now(),
  };
  rooms.set(r.code, r);
  return r;
}
function joinRoom(c, r) {
  if (c.room === r.code) return broadcastRoom(r, {});
  leaveRoom(c);
  r.players.add(c.id);
  c.room = r.code;
  c.aiTick = null;
  c.team = null;
  c.ready = false;
  c.joinedAt = Date.now();
  links.join(c);
  broadcastRoom(r, { joined: c.id });
}
function leaveRoom(c) {
  const r = c.room && rooms.get(c.room);
  c.room = null;
  c.aiTick = null;
  if (!r) return;
  r.players.delete(c.id);
  links.forget(c);
  if (!r.players.size) {
    AI_LOG.flushRoom(r.code);
    rooms.delete(r.code);
    return;
  }
  const hostChanged = links.replace(r,c.id);
  broadcastRoom(r, { left: c.id, leftName: c.name, hostChanged });
}

/* ---------------- v5.9.3 anti-cheat helpers ---------------- */
// level from a server profile → unlocks · the requested animal is re-applied (e.g. after login or a level-up)
function setLevel(c, profile) {
  if (!profile) return;
  c.lv = cloud.levelOf(profile.xp);
  c.wx556=profile.wx556||{};
  if (applyAnimal(c)) {
    const r = c.room && rooms.get(c.room);
    if (r) broadcastRoom(r, {});
  }
}
// level known by the server (from the database). Without Cloud Save nothing can be checked → everything allowed.
const lvOf = (c) => (!cloud.enabled ? 999 : c.lv || 1);
const acLog = (c, what) => {
  const now = Date.now();
  if (now - (c.acT || 0) < 10000) return; // max one log line per player every 10 s
  c.acT = now;
  console.warn(
    "[anticheat] #" +
      c.id +
      " " +
      (c.name || "") +
      (c.pid ? " (" + c.pid.slice(0, 8) + ")" : "") +
      ": " +
      what,
  );
};
// animal requested by the player → used only when unlocked (re-checked after login / level-up)
function applyAnimal(c, want) {
  if (want !== undefined) c.wantAnimal = want;
  const k = c.wantAnimal;
  if (!ANIMALS.includes(k)) return false;
  const ok = cloud.animalOk(k, lvOf(c)),
    nk = ok
      ? k
      : ANIMALS.includes(c.animal) && cloud.animalOk(c.animal, lvOf(c))
        ? c.animal
        : "cow";
  if (!ok && c.pid) acLog(c, "locked animal " + k);
  const changed = nk !== c.animal;
  c.animal = nk;
  return changed;
}
// cosmetics inside relayed game messages are re-checked against the real level of their owner
function cleanRelay(c, d) {
  if (!cloud.enabled || !d || typeof d !== "object") return d;
  if (d.k === "eq" && d.eq && typeof d.eq === "object") {
    const lv = lvOf(c),
      e = Object.assign({}, d.eq);
    e.outfits = require("./src/fps66.js").outfits(e.outfits);
    if (e.skin !== undefined && !cloud.skinOk(e.skin, lv)) {
      if (e.skin !== "none") acLog(c, "locked skin " + e.skin);
      e.skin = "none";
    }
    if (e.acc !== undefined && !cloud.accOk(e.acc, lv)) {
      if (e.acc !== "none") acLog(c, "locked accessory " + e.acc);
      e.acc = "none";
    }
    return Object.assign({}, d, { eq: e });
  }
  if ((d.k === "meta" || d.k === "init") && Array.isArray(d.meta)) {
    // host roster: [actorId, name, netId (= client id), equipment code]
    const meta = d.meta.slice(0, 64).map((x) => {
      if (!Array.isArray(x)) return x;
      const owner = clients.get(+x[2]);
      const lv = owner ? lvOf(owner) : 1; // humans: their own level (bots, netId 0, keep their random cosmetics)
      const ec = x[2] ? cloud.cleanEqCode(x[3], lv) : x[3];
      return [x[0], x[1], x[2], ec];
    });
    return Object.assign({}, d, { meta });
  }
  return d;
}

function relay(c, to, d) {
  d = cleanRelay(c, d); // v5.9.3
  const r = c.room && rooms.get(c.room);
  if (!r) return;
  if (!d || typeof d.k!=="string") return;
  const snap = d.k === "s";
  if (["s","init","meta","lcfg","echo518"].includes(d.k) && r.hostId !== c.id) return;
  if (snap && c.v518) {
    if (to !== "all" || r.state !== "playing" || r.ended || !Number.isSafeInteger(d.seq) ||
        !Array.isArray(d.e) || (!Array.isArray(d.a) && !Array.isArray(d.ch))) return;
    // Expand sparse metadata only for peers that did not negotiate v5.48.
    // Never reuse a baseline across a gap, room epoch or change of host.
    if(d.patch548){
      const base=r.frame548;
      if(base && base.epoch===r.epoch && base.host===c.id && base.seq===d.base && !d.a){
        base.m={...base.m,...d.m};
        base.seq=d.seq;
      }else r.frame548=null;
    }else r.frame548={epoch:r.epoch,host:c.id,seq:d.seq,m:d.m};
    r.lastFrame = Date.now();
    if (d.a) r.hasFrame=true;
    if (d.e.some(e => e?.[0] === "end")) {
      r.ended = true;
      r.endedAt = Date.now();
      // Retain only the final scoreboard state for peers resuming during results.
      if (d.a) r.finalState = {...d,e:d.e.filter(e=>e?.[0]==="end")};
    }
  }
  const message={ t: "msg", from: c.id, epoch:r.epoch, d };
  let text=null,legacy=null,bytes;
  const deliver = id => {
    const peer = clients.get(id);
    if (!links.connected(peer)) return;
    const backlogged = peer.ws.s.writableLength > 192 * 1024;
    if (d.k === "st" && backlogged) return;
    if (snap && c.v518) {
      // Never append stale poses to a congested connection. Events are ordered
      // separately until the next full frame restores the per-peer baseline.
      if ((backlogged && !r.ended) || (peer.needsFull && !d.a)) {
        peer.needsFull = true;
        if (d.e.length) send(peer,{t:"msg",from:c.id,epoch:r.epoch,d:{k:"ev518",seq:d.seq,e:d.e}});
        return;
      }
      if (d.a) peer.needsFull = false;
    }
    if(snap && !peer.wire548 && d.patch548) {
      if(!r.frame548){
        peer.needsFull=true;
        if(d.e.length)send(peer,{t:"msg",from:c.id,epoch:r.epoch,d:{k:"ev518",seq:d.seq,e:d.e}});
        return;
      }
      legacy??=JSON.stringify({...message,d:{...d,patch548:undefined,m:r.frame548.m}});
      peer.ws.send(legacy);
      return;
    }
    if(snap && peer.wire548 && c.wire548 && c.sentBinary548) {
      if(bytes===undefined)bytes=Wire548.encode(message);
      if(bytes){peer.ws.frame(2,bytes);return}
    }
    peer.ws.send(text??=JSON.stringify(message));
  };
  if (to === "all") {
    for (const id of r.players) if (id !== c.id) deliver(id);
  } else {
    const id = to === "host" ? r.hostId : to;
    if (id !== c.id && r.players.has(id)) deliver(id);
  }
}

function handle(c, m) {
  const r = c.room && rooms.get(c.room);
  switch (m.t) {
    case "begin518":
      if (c.v518) links.start(c,r);
      return;
    case "metrics518":
      return links.metrics(c,r,m);
    case "relay":
      if (c.v518 && (!r || m.epoch !== r.epoch)) return;
      return relay(c, m.to, m.d);
    // Optional AI decisions: only room host can query during active matches.
    // NOTE: host supplies sensor data; this does NOT make bot simulation server-authoritative.
    case "bot_ai_decide": {
      if (!AI_ENABLED || !hybridAI || !r || r.state !== "playing" ||
          r.hostId !== c.id || r.bots === false) return;
      const botId = m.botId;
      if (!(typeof botId === "string" || Number.isSafeInteger(botId)) ||
          String(botId).length > 32 || !/^[a-zA-Z0-9_-]+$/.test(String(botId))) return;
      if (!m.state || typeof m.state !== "object" || Array.isArray(m.state)) return;
      // Per-host/per-bot throttle and bounded cache (max 64 bot IDs per match).
      if (!c.aiTick) c.aiTick = new Map();
      if (!c.aiTick.has(String(botId)) && c.aiTick.size >= 64) return;
      const now = Date.now();
      if (now - (c.aiTick.get(String(botId)) || 0) < 200) return;
      c.aiTick.set(String(botId), now);
      try {
        const decision = hybridAI.decide(m.state);
        AI_LOG.observe(r, String(botId), m.state, decision); // v2.0: only valid states are logged
        return send(c, { t: "bot_ai_result", botId, qid:Number.isSafeInteger(m.qid)?m.qid:undefined, ...decision });
      } catch (_) { return; } // Ignore malformed bot state; do not disrupt room.
    }
    case "ping":
      return send(c, { t: "pong", c: m.c });
    case "chat": {
      // v2.7 in-game chat: validated + rate-limited, broadcast to the room (sender gets an echo)
      // v2.9 outside a room the message goes to the lobby channel (everyone browsing rooms)
      const text = String(m.text || "")
        .replace(/[\u0000-\u001f\u007f]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 120);
      if (!text) return;
      const now = Date.now();
      c.chatT = (c.chatT || []).filter((t) => now - t < 5000);
      if (c.chatT.length >= 5 || now - (c.chatLast || 0) < 600)
        return send(c, {
          t: "chat",
          id: 0,
          name: "SERVER",
          tm: null,
          team: false,
          text: "Slow down - too many messages",
        });
      c.chatT.push(now);
      c.chatLast = now;
      if (!r) {
        const out = JSON.stringify({
          t: "chat",
          id: c.id,
          name: c.name,
          tm: null,
          team: false,
          lobby: true,
          text,
        });
        for (const o of clients.values()) if (!o.room) o.ws.send(out);
        return;
      }
      const tm = ["T", "CT", "Z"].includes(m.tm) ? m.tm : null;
      const out = JSON.stringify({
        t: "chat",
        id: c.id,
        name: c.name,
        tm,
        team: !!m.team && !!tm,
        text,
      });
      for (const id of r.players) clients.get(id).ws.send(out);
      return;
    }
    case "smith556": {
      const reply=ok=>send(c,{t:"saved556",rev:m.rev,ok});
      if(r?.state==="playing"||r?.launching||!Number.isSafeInteger(m.rev)||!m.data||cloud.enabled&&!c.pid)return reply(false);
      const data=Kit556.state(m.data,cloud.enabled?(c.wx556||{}):null);
      c.guns556=data.active;
      if(r)broadcastRoom(r,{});
      if(!cloud.enabled)return reply(true);
      const id=c.pid;
      c.writing556=(c.writing556||Promise.resolve()).then(()=>cloud.saveSmith556(id,data))
        .then(()=>reply(true)).catch(()=>reply(false));
      return;
    }
    case "hello":
      if(!cloud.enabled&&!c.room&&m.guns556)c.guns556=Kit556.state({active:m.guns556}).active;
      if (!c.room && m.protocol === 518) c.v518 = true;
      if(!c.room&&c.v518)c.wire548=m.wire548===1;
      c.name = clean(m.name);
      c.named = true;
      if (ANIMALS.includes(m.animal)) applyAnimal(c, m.animal); // v5.9.3
      if (c.pid && cloud.enabled) cloud.setName(c.pid, c.name).catch(() => {}); // v5.9.1: nickname follows the account
      if (r) broadcastRoom(r, {});
      return;
    case "list":
      return send(c, {
        t: "rooms",
        list: roomList(),
        lobby: lobbyUsers(),
        online: Array.from(clients.values()).filter(links.connected).length,
      });
    case "quick": {
      const mode = MODES.includes(m.mode) ? m.mode : "tdm";
      const cand = [...rooms.values()]
        .filter(
          (x) =>
            x.public && !!x.v518 === !!c.v518 && !x.ended && !x.launching &&
            !x.pw &&
            x.mode === mode &&
            x.players.size < MAX_PLAYERS &&
            x.code !== c.room,
        )
        .sort((a, b) => b.players.size - a.players.size);
      return joinRoom(
        c,
        cand[0] || createRoom(c, mode, m.map, true, "", "", m.bots, m),
      );
    }
    case "create":
      return joinRoom(
        c,
        createRoom(c, m.mode, m.map, m.pub, m.name, m.pw, m.bots, m),
      );
    case "join": {
      const t = rooms.get(
        String(m.code || "")
          .toUpperCase()
          .trim(),
      );
      if (!t) return send(c, { t: "error", msg: "Room not found" });
      if (!!c.v518 !== !!t.v518)
        return send(c,{t:"error",msg:"Different versions. Refresh all players to v6.6.0."});
      if (t.ended || t.launching) return send(c,{t:"error",msg:"Match is changing. Try again shortly."});
      if (t.players.size >= MAX_PLAYERS)
        return send(c, { t: "error", msg: "Room is full" });
      if (t.pw && c.room !== t.code && String(m.pw || "") !== t.pw)
        return send(c, {
          t: "error",
          code: "pw",
          room: t.code,
          name: t.name,
          msg: m.pw ? "Wrong password" : "This room is locked",
        });
      return joinRoom(c, t);
    }
    case "leave":
      leaveRoom(c);
      return send(c, { t: "left" });
    case "set":
      if (m.name) {
        c.name = clean(m.name);
        if (c.pid && cloud.enabled)
          cloud.setName(c.pid, c.name).catch(() => {});
      }
      if (ANIMALS.includes(m.animal)) applyAnimal(c, m.animal); // v5.9.3
      if (m.team === "T" || m.team === "CT" || m.team === null) c.team = m.team;
      if (typeof m.ready === "boolean") c.ready = m.ready;
      if (r) broadcastRoom(r, {});
      return;
    case "kick": {
      if (!r || r.ownerId !== c.id || r.state !== "lobby" || r.launching > Date.now()) return;
      const v = clients.get(+m.id);
      if (!v || v === c || v.room !== r.code) return;
      leaveRoom(v);
      return send(v, { t: "kicked", room: r.code, name: r.name });
    }
    case "cfg":
      if (!r || r.ownerId !== c.id || r.state !== "lobby" || r.launching > Date.now()) return;
      if (MODES.includes(m.mode)) r.mode = m.mode;
      if (mapModeOk(m.map, r.mode)) r.map = m.map;
      if (!mapModeOk(r.map, r.mode)) r.map = randomModeMap(r.mode);
      if (typeof m.pub === "boolean") r.public = m.pub;
      if (typeof m.bots === "boolean") r.bots = m.bots;
      if (typeof m.smart520 === "boolean") r.smart520=m.smart520;
      if (WEATHER522.includes(m.weather522)) r.weather522=m.weather522;
      if (TIME522.includes(m.time522)) r.time522=m.time522;
      if (["easy","normal","hard"].includes(m.difficulty)) r.difficulty=m.difficulty;
      if (KL_OPTS.includes(m.kl)) r.kl = m.kl;
      if (BR_OPTS.includes(m.br)) r.br = m.br;
      if (ZR_OPTS.includes(m.zr)) r.zr = m.zr;
      if (typeof m.name === "string") r.name = cleanRoom(m.name) || r.name;
      if (typeof m.pw === "string") r.pw = cleanPw(m.pw);
      return broadcastRoom(r, {});
    /* ---------- v5.8 Cloud Save ---------- */
    case "auth":
      if (!cloud.enabled) return send(c, { t: "cloudErr", code: "off" });
      if (c.authBusy) return;
      if (Date.now() - (c.authT || 0) < 1500) return; // v5.9.3: login spam guard
      c.authT = Date.now();
      c.authBusy = true;
      cloud
        .auth({
          id: m.id,
          token: m.token,
          jwt: m.jwt,
          name: m.name || c.name,
          local: m.local,
        })
        .then((a) => {
          c.pid = a.id;
          setLevel(c, a.profile);
          const rm = c.room && rooms.get(c.room);
          if(rm?.state!=="playing"){
            c.guns556=Kit556.state(a.profile?.smith556,c.wx556||{}).active;
            if(rm)broadcastRoom(rm,{});
          }
          send(c, {
            t: "cloud",
            id: a.id,
            token: a.token,
            profile: a.profile,
            acct: a.acct,
            linked: a.linked,
            name: a.name,
          });
        })
        .catch((e) => {
          const code = ["auth", "jwt", "authoff", "expired"].includes(e.code)
            ? e.code
            : "db";
          if (code === "db") console.warn("[cloud] auth error:", e.message);
          send(c, { t: "cloudErr", code });
        })
        .finally(() => {
          c.authBusy = false;
        });
      return;
    case "result": {
      // the room host reports the scoreboard of an online match
      if (
        !cloud.enabled ||
        !r ||
        r.hostId !== c.id ||
        !r.startedAt ||
        (c.v518 && m.epoch!==r.epoch) ||
        r.reported
      )
        return;
      if (!Array.isArray(m.rows)) return;
      r.reported = true;
      const now = Date.now(),
        mode = cloud.MODES.includes(m.mode) ? m.mode : r.mode,
        rows = [];
      const matchSecs = (now - r.startedAt) / 1000;
      for (const x of m.rows.slice(0, MAX_PLAYERS)) {
        if (!Array.isArray(x)) continue;
        const p = clients.get(+x[0]);
        if (
          !p ||
          !p.pid ||
          p.room !== r.code ||
          rows.some((y) => y.pid === p.pid)
        )
          continue;
        const secs = (now - Math.max(r.startedAt, p.joinedAt || 0)) / 1000;
        const st = cloud.clampStats(
          { k: x[2], a: x[3], d: x[4], hs: x[5], dmg: x[6], mvp: x[7] },
          secs,
          mode,
        );
        if (st.flag)
          acLog(c, "suspicious report for #" + p.id + ": " + st.flag);
        rows.push(
          Object.assign(st, {
            pid: p.pid,
            cid: p.id,
            wx556: x[8],
            res: cloud.RESULTS.includes(x[1]) ? x[1] : "loss",
            secs,
          }),
        );
      }
      // v5.9.3: a full online match needs 2+ real players — alone (or with your own alt) it counts like a BOT match
      const humans = rows.length,
        online = humans >= 2;
      cloud.saveMatchRetry(
        { mode, map: m.map, online, secs: matchSecs, humans },
        rows,
        (gained) => {
          for (const row of rows) {
            const p = clients.get(row.cid);
            if (p && p.pid === row.pid)
              cloud
                .profile(row.pid)
                .then((pr) => {
                  setLevel(p, pr);
                  send(p, {
                    t: "cloud",
                    profile: pr,
                    gained: gained.get(row.pid) || 0,
                  });
                })
                .catch(() => {});
          }
        },
      );
      return;
    }
    case "offstart": // v5.9.3: a BOT / offline match starts — the server keeps its own clock
      if (!cloud.enabled) return;
      if (Date.now() - (c.offStartT || 0) < 3000) return;
      c.offStartT = c.offStart = Date.now();
      c.offMode = cloud.MODES.includes(m.mode) ? m.mode : "tdm";
      return;
    case "offres": {
      // BOT / offline match (XP from server-measured time, capped, see cloud.js)
      if (!cloud.enabled || !c.pid) return;
      const now = Date.now();
      if (now - (c.lastOff || 0) < 15000) return;
      if (!c.offStart) return acLog(c, "BOT result without a match start");
      const secs = Math.min(1800, (now - c.offStart) / 1000),
        mode = c.offMode || "tdm";
      c.offStart = 0; // one result per started match
      c.lastOff = now;
      if (cloud.MODES.includes(m.mode) && m.mode !== mode)
        acLog(c, "BOT result mode mismatch");
      const st = cloud.clampStats(m, secs, mode);
      if (st.flag) acLog(c, "suspicious BOT report: " + st.flag);
      const row = Object.assign(st, {
        pid: c.pid,
        wx556: m.wx556,
        res: cloud.RESULTS.includes(m.res) ? m.res : "loss",
        secs,
      });
      cloud.saveMatchRetry(
        { mode, map: m.map, online: false, secs, humans: 1 },
        [row],
        (gained) => {
          if (c.pid === row.pid)
            cloud
              .profile(row.pid)
              .then((pr) => {
                setLevel(c, pr);
                send(c, {
                  t: "cloud",
                  profile: pr,
                  gained: gained.get(row.pid) || 0,
                });
              })
              .catch(() => {});
        },
      );
      return;
    }
    case "preset":
      if (!cloud.enabled || !c.pid || r?.state==="playing" || r?.launching) return;
      const resetId556=c.pid;
      c.writing556=Promise.resolve(c.writing556)
        .then(()=>cloud.reset(resetId556))
        .then((pr) => {
          setLevel(c, pr);
          c.guns556={};
          const currentRoom=c.room&&rooms.get(c.room);
          if(currentRoom)broadcastRoom(currentRoom,{});
          send(c, { t: "cloud", profile: pr });
        })
        .catch(() => send(c, { t: "cloudErr", code: "db" }));
      return;
    case "state":
      if (!r || r.hostId !== c.id || !["lobby", "playing"].includes(m.state))
        return;
      if (c.v518 && (m.epoch !== r.epoch || (m.state === "playing" && !r.launching))) return;
      if (r.state !== m.state) {
        r.state = m.state;
        links.state(r);
        for (const id of r.players) clients.get(id).aiTick = null;
        AI_LOG.flushRoom(r.code); // v2.0: match start/end closes open transitions
        if (m.state === "playing") {
          for (const id of r.players) clients.get(id).ready = false; // back to "not ready" for the next match
          r.startedAt = Date.now();
          r.reported = false; // v5.8: server-side match clock for Cloud Save
        }
        broadcastRoom(r, {});
      }
      return;
  }
}

function onConnect(ws) {
  let c = {
    id: nextId++,
    ws,
    name: "Player",
    animal: "cow",
    team: null,
    ready: false,
    named: false,
    room: null,
    n: 0,
    win: Date.now(),
  };
  clients.set(c.id, c);
  ws.onmsg = (s) => {
    if (c.ws !== ws || !ws.open) return;
    const now = Date.now();
    if (now - c.win > 1000) {
      c.win = now;
      c.n = 0;
    }
    if (++c.n > 400) {
      if (c.n === 401) acLog(c, "message flood");
      return;
    } // flood guard
    const binary=Buffer.isBuffer(s);
    if(binary&&(!c.v518||!c.wire548||!c.room||rooms.get(c.room)?.hostId!==c.id))return;
    if (!binary&&s.length>16384&&!s.startsWith('{"t":"relay"'))return;
    let m;
    try {
      m=binary?Wire548.decode(s):JSON.parse(s);
      if(binary&&(m?.t!=="relay"||m.to!=="all"||m.d?.k!=="s"))return;
      c.sentBinary548=binary;
    } catch (e) {
      return;
    }
    if (m?.t === "resume518") {
      c = links.resume(c,ws,m);
      return;
    }
    if (m && typeof m.t === "string") handle(c, m);
  };
  ws.onclose = () => {
    if (c.ws === ws) links.drop(c);
  };
  send(c, { t: "welcome", id: c.id, version: 1, protocol:518, wire548:1 });
}

// keep-alive: drop dead connections
setInterval(() => {
  for (const c of clients.values()) {
    if (c.away) continue;
    if (!c.ws.alive) {
      c.ws.close(1001);
      continue;
    }
    c.ws.alive = false;
    c.ws.frame(9, Buffer.alloc(0));
  }
}, 15000);

const localStudio=process.env.AS_STUDIO_LOCAL==='1';
server.listen(PORT, localStudio?'127.0.0.1':undefined, () => {
  if(localStudio) {
    console.log("  Animal Strike • Studio v6.6.0    http://127.0.0.1:"+PORT);
    console.log("  Training Ground → Character Studio");
    console.log("  Developer key (this session only)  "+process.env.STUDIO_KEY);
    console.log("  Loopback only • Ctrl+C to stop");
    return;
  }
  const ips = [];
  // Some containers disallow interface enumeration. It only supplies optional LAN hints.
  let interfaces = {};
  try { interfaces = os.networkInterfaces(); } catch (_) {}
  for (const list of Object.values(interfaces))
    for (const i of list || [])
      if (i.family === "IPv4" && !i.internal) ips.push(i.address);
  console.log("\n  🐮 ANIMAL STRIKE server running\n");
  console.log("  Cloud Save:     " + cloud.status());
  console.log("  Login:          " + cloud.authStatus());
  console.log("  Hybrid AI:      " + (AI_ENABLED ? "ON" : "OFF") +
    " · Data log: " + (AI_LOG.enabled ? (AI_LOG.token.length >= 16 ? "ON" : "ON (download disabled: token < 16 chars)") : "OFF"));
  console.log(
    "  Anti-cheat:     " +
      (cloud.enabled
        ? "ON (unlocks + XP checked by the server)"
        : "OFF (needs Cloud Save)"),
  );
  console.log("  This PC:        http://localhost:" + PORT);
  for (const ip of ips)
    console.log("  Same network:   http://" + ip + ":" + PORT);
  console.log(
    '\n  Everyone opens one of the links above in Chrome/Edge, then clicks "PLAY ONLINE".',
  );
  console.log(
    "  For players over the internet, forward port " +
      PORT +
      " or host this on a Node.js server.\n",
  );
});
