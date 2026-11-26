/* =====================================================================
   ANIMAL STRIKE — v5.8 Cloud Save (Supabase / any PostgreSQL)
   - Guest accounts: random player id + secret token (only the SHA-256 hash is stored)
   - XP is calculated HERE on the server, never trusted from the browser
   - Online matches are reported by the room host and validated by the server
   - Offline / BOT matches give capped XP (per match + per day)
   - Without DATABASE_URL or without the "pg" package the game runs exactly as before
     (progress stays local in the browser)
   - v5.9.1: login valid for 24 h (SESSION_HOURS) · nickname stored with the account
   - v5.9.3 anti-cheat: levels/unlocks checked here, BOT XP from server-measured time, suspicious reports flagged
   - v5.9 Accounts: Supabase Auth (Email/Password). The browser logs in with Supabase,
     the server verifies the access token (SUPABASE_URL + SUPABASE_ANON_KEY) and links it
     to a player row (players.auth_uid). Guest progress moves to the account the first
     time that account is used.
   ===================================================================== */
'use strict';
const crypto = require('crypto');

let Pool = null;
try { ({ Pool } = require('pg')); } catch (e) { /* pg not installed -> cloud save disabled */ }

const DB_URL = process.env.DATABASE_URL || '';
const pool = Pool && DB_URL
  ? new Pool({
      connectionString: DB_URL,
      ssl: /localhost|127\.0\.0\.1/.test(DB_URL) ? false : { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 15000,
    })
  : null;
if (pool) pool.on('error', e => console.warn('[cloud] pool error:', e.message));

const enabled = !!pool;

/* ---------------- v5.9 Supabase Auth ---------------- */
const SB_URL = String(process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const SB_KEY = String(process.env.SUPABASE_ANON_KEY || '').trim();
const authEnabled = !!(enabled && SB_URL && SB_KEY);
const SESSION_HOURS = Math.max(1, +process.env.SESSION_HOURS || 24); // v5.9.1: a login is valid for 24 h

// time (seconds) of the last real login of this session, from the Supabase access token ("amr" claim).
// It stays the same when the token is refreshed, so it marks when the player actually logged in.
function jwtLoginTime(jwt) {
  try {
    const p = JSON.parse(Buffer.from(String(jwt).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    const ts = Array.isArray(p.amr) ? p.amr.map(a => +(a && a.timestamp) || 0).filter(Boolean) : [];
    return ts.length ? Math.max(...ts) : 0;
  } catch (e) { return 0; }
}
const authConfig = () => (authEnabled ? { on: true, url: SB_URL, key: SB_KEY } : { on: false });

// adds the v5.9 columns automatically (safe to run on every start)
let migrated = null;
function migrate() {
  if (!enabled) return Promise.resolve();
  if (!migrated)
    migrated = pool.query(
      `ALTER TABLE players ADD COLUMN IF NOT EXISTS auth_uid UUID;
       ALTER TABLE players ADD COLUMN IF NOT EXISTS email TEXT;
       CREATE UNIQUE INDEX IF NOT EXISTS players_auth_uid_idx ON players (auth_uid);
       ALTER TABLE players ADD COLUMN IF NOT EXISTS flags INT NOT NULL DEFAULT 0;
       ALTER TABLE matches ADD COLUMN IF NOT EXISTS humans INT;
       ALTER TABLE match_players ADD COLUMN IF NOT EXISTS flag TEXT;`)
      .catch(e => { migrated = null; console.warn('[cloud] migration failed:', e.message); throw e; });
  return migrated;
}

// asks Supabase who owns this access token -> { uid, email }
async function verifyJwt(jwt) {
  const r = await fetch(SB_URL + '/auth/v1/user', {
    headers: { apikey: SB_KEY, Authorization: 'Bearer ' + jwt },
    signal: AbortSignal.timeout(10000),
  });
  if (r.status === 401 || r.status === 403) { const e = new Error('jwt'); e.code = 'jwt'; throw e; }
  if (!r.ok) throw new Error('supabase auth ' + r.status);
  const u = await r.json();
  if (!u || !UUID_RE.test(u.id || '')) { const e = new Error('jwt'); e.code = 'jwt'; throw e; }
  const at = jwtLoginTime(jwt); // v5.9.1: older than 24 h -> the player has to log in again
  if (at && Date.now() / 1000 - at > SESSION_HOURS * 3600) { const e = new Error('expired'); e.code = 'expired'; throw e; }
  return { uid: u.id, email: String(u.email || '').slice(0, 120) };
}
const status = () => (enabled ? 'ON (DATABASE_URL set)' : Pool ? 'OFF (no DATABASE_URL)' : 'OFF ("pg" package not installed)');
const authStatus = () => (!enabled ? 'OFF (needs Cloud Save)' : SB_URL && SB_KEY ? 'ON (Email/Password · session ' + SESSION_HOURS + ' h)' : 'OFF (set SUPABASE_URL + SUPABASE_ANON_KEY)');

/* ---------------- game rules (same numbers as the client, v5.6) ---------------- */
const MODES = ['tdm', 'bomb', 'zombie', 'type', 'ffa', 'prophunt', 'ghost'];
const RESULTS = ['win', 'loss', 'draw'];
const MIGRATE_MAX_XP = 7200;        // local progress imported once, capped at level 10
const OFFLINE_MATCH_MAX_XP = 200;   // BOT / offline match (also limited by real play time, see offlineCap)
const OFFLINE_DAY_MAX_XP = 3000;    // BOT / offline XP per day
const int = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.floor(+v || 0)));

/* ---------------- anti-cheat: levels + unlocks (same numbers as the client) ---------------- */
const MAX_LV = 100;
function levelOf(xp) {
  let lv = 1, rest = Math.max(0, xp | 0);
  while (lv < MAX_LV && rest >= Math.min(3000, 400 + 100 * (lv - 1))) rest -= Math.min(3000, 400 + 100 * (lv - 1)), lv++;
  return lv;
}
// key order must match the client tables (cosmetics travel as indexes in the equipment code)
const SKIN_KEYS = ['none', 'desert', 'jungle', 'arctic', 'urban', 'crimson', 'cobalt', 'tiger', 'candy', 'toxic', 'gold', 'chrome', 'neon', 'dragon'];
const SKIN_LV = [1, 2, 4, 7, 10, 14, 18, 24, 30, 38, 50, 65, 80, 95];
const ACC_KEYS = ['none', 'party', 'shades', 'bandana', 'headset', 'flower', 'cowboy', 'tophat', 'beanie', 'viking', 'pirate', 'crown', 'halo'];
const ACC_LV = [1, 3, 6, 9, 13, 17, 22, 28, 33, 40, 48, 58, 75];
const ANIMAL_LV = { cat: 5, fox: 12, panda: 20 };
const skinOk = (k, lv) => { const i = SKIN_KEYS.indexOf(k); return i >= 0 && SKIN_LV[i] <= lv; };
const accOk = (k, lv) => { const i = ACC_KEYS.indexOf(k); return i >= 0 && ACC_LV[i] <= lv; };
const animalOk = (k, lv) => !ANIMAL_LV[k] || lv >= ANIMAL_LV[k];
// equipment code "XXX…~SA" (S = skin index, A = accessory index, base 36) → locked cosmetics replaced by "none"
function cleanEqCode(ec, lv) {
  if (typeof ec !== 'string' || ec.length > 32) return '';
  const p = ec.split('~');
  if (p.length < 2 || p[1].length < 2) return p[0];
  let s = parseInt(p[1][0], 36), a = parseInt(p[1][1], 36);
  if (!(s >= 0 && s < SKIN_KEYS.length) || SKIN_LV[s] > lv) s = 0;
  if (!(a >= 0 && a < ACC_KEYS.length) || ACC_LV[a] > lv) a = 0;
  return p[0] + '~' + s.toString(36) + a.toString(36);
}
// BOT / offline: XP grows with real (server-measured) play time — a 1-minute "match" can't give 200 XP
const offlineCap = secs => Math.min(OFFLINE_MATCH_MAX_XP, Math.round(20 + (secs / 60) * 25));

function calcXP(s, res, secs) {
  if (secs < 30) return 0;
  return s.k * 10 + s.a * 5 + s.hs * 5 + s.mvp * 25 +
    (res === 'win' ? 100 : res === 'draw' ? 60 : 40) +
    Math.round(Math.min(secs / 60, 15) * 5);
}
// plausibility limits based on the real match time measured by the server
// flag = why the report looked wrong (stored with the match for review / leaderboard exclusion)
function clampStats(s, secs, mode) {
  const mins = Math.max(1, secs / 60), perMin = mode === 'zombie' ? 40 : 20, lim = Math.ceil(10 + mins * perMin);
  const k = int(s.k, 0, lim), a = int(s.a, 0, lim), dmgCap = (k + a + 5) * 800;
  const out = { k, a, d: int(s.d, 0, lim), hs: int(s.hs, 0, k), dmg: int(s.dmg, 0, dmgCap), mvp: int(s.mvp, 0, 30) };
  const f = [];
  if ((+s.k || 0) > lim) f.push('kills');
  if ((+s.a || 0) > lim || (+s.d || 0) > lim) f.push('ad');
  if ((+s.hs || 0) > (+s.k || 0)) f.push('hs>k');
  if ((+s.dmg || 0) > dmgCap) f.push('dmg');
  if ((+s.mvp || 0) > 30) f.push('mvp');
  if (k >= 15 && out.hs === k && mode !== 'zombie') f.push('allhs');
  if (k / mins > perMin * 0.75) f.push('rate');
  out.flag = f.length ? f.join(',').slice(0, 60) : null;
  return out;
}

/* ---------------- helpers ---------------- */
const sha = t => crypto.createHash('sha256').update(String(t)).digest('hex');
const sameHash = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cleanName = s => String(s || '').replace(/[<>&"'`\u0000-\u001f]/g, '').trim().slice(0, 16) || 'Player';

async function tx(fn) {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const r = await fn(c);
    await c.query('COMMIT');
    return r;
  } catch (e) {
    try { await c.query('ROLLBACK'); } catch (x) {}
    throw e;
  } finally {
    c.release();
  }
}

/* ---------------- accounts ---------------- */
// returns { id, token? (only for new accounts), profile } or throws { code:'auth' } on a wrong token
async function auth(m) {
  const name = cleanName(m.name);
  if (m.jwt) return authAccount(m, name);
  if (m.id && m.token && UUID_RE.test(m.id)) {
    const r = await pool.query('SELECT token_hash FROM players WHERE id = $1', [m.id]);
    if (r.rows[0] && sameHash(r.rows[0].token_hash, sha(m.token))) {
      await pool.query('UPDATE players SET name = $2, last_seen = now() WHERE id = $1', [m.id, name]);
      return { id: m.id, profile: await profile(m.id) };
    }
    const e = new Error('auth'); e.code = 'auth'; throw e;
  }
  // new guest account (+ one-time import of the local v5.6/v5.7 progress, capped)
  const id = crypto.randomUUID(), token = crypto.randomBytes(24).toString('hex'), L = m.local || {};
  const imp = {
    xp: int(L.xp, 0, MIGRATE_MAX_XP), matches: int(L.matches, 0, 2000), wins: int(L.wins, 0, 2000),
    losses: int(L.losses, 0, 2000), draws: int(L.draws, 0, 2000), kills: int(L.kills, 0, 100000),
    deaths: int(L.deaths, 0, 100000), assists: int(L.assists, 0, 100000), mvps: int(L.mvps, 0, 5000),
    dmg: int(L.dmg, 0, 1e8), time: int(L.time, 0, 1e7), best: int(L.best, 0, 200),
  };
  imp.hs = int(L.hs, 0, imp.kills);
  await pool.query(
    `INSERT INTO players (id, token_hash, name, xp, matches, wins, losses, draws, kills, deaths, assists, hs, dmg, mvps, play_secs, best)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
    [id, sha(token), name, imp.xp, imp.matches, imp.wins, imp.losses, imp.draws, imp.kills, imp.deaths, imp.assists, imp.hs, imp.dmg, imp.mvps, imp.time, imp.best]);
  return { id, token, profile: await profile(id) };
}

// v5.9: logged-in player (Email/Password). Returns { id, profile, acct, linked }
async function authAccount(m, name) {
  if (!authEnabled) { const e = new Error('authoff'); e.code = 'authoff'; throw e; }
  if (typeof m.jwt !== 'string' || m.jwt.length > 4096) { const e = new Error('jwt'); e.code = 'jwt'; throw e; }
  await migrate();
  const u = await verifyJwt(m.jwt);
  const acct = { email: u.email };
  // 1) this account already has a player -> keep its nickname (v5.9.1) and send it to the device
  const r = await pool.query('SELECT id, name FROM players WHERE auth_uid = $1', [u.uid]);
  if (r.rows[0]) {
    const id = r.rows[0].id;
    await pool.query('UPDATE players SET email = $2, last_seen = now() WHERE id = $1', [id, u.email]);
    return { id, name: r.rows[0].name, profile: await profile(id), acct, linked: 'existing' };
  }
  // 2) first login: move the guest progress of this browser into the account
  if (m.id && m.token && UUID_RE.test(m.id)) {
    const g = await pool.query('SELECT token_hash, auth_uid FROM players WHERE id = $1', [m.id]);
    if (g.rows[0] && !g.rows[0].auth_uid && sameHash(g.rows[0].token_hash, sha(m.token))) {
      const up = await pool.query(
        'UPDATE players SET auth_uid = $2, email = $3, name = $4, last_seen = now() WHERE id = $1 AND auth_uid IS NULL', [m.id, u.uid, u.email, name]);
      if (up.rowCount) return { id: m.id, profile: await profile(m.id), acct, linked: 'guest' };
    }
  }
  // 3) brand-new account
  const id = crypto.randomUUID();
  await pool.query(
    'INSERT INTO players (id, token_hash, name, auth_uid, email) VALUES ($1, $2, $3, $4, $5)',
    [id, sha(crypto.randomBytes(24).toString('hex')), name, u.uid, u.email]);
  return { id, profile: await profile(id), acct, linked: 'new' };
}

// same shape as the client's Profile.d
async function profile(id) {
  const [p, modes, recent] = await Promise.all([
    pool.query('SELECT * FROM players WHERE id = $1', [id]),
    pool.query(
      `SELECT m.mode, count(*)::int AS m, sum((mp.result = 'win')::int)::int AS w, sum(mp.kills)::int AS k, sum(mp.deaths)::int AS d
       FROM match_players mp JOIN matches m ON m.id = mp.match_id WHERE mp.player_id = $1 GROUP BY m.mode`, [id]),
    pool.query(
      `SELECT (extract(epoch FROM m.ended_at) * 1000)::bigint AS t, m.mode, m.map, m.online, mp.result, mp.kills, mp.assists, mp.deaths, mp.xp
       FROM match_players mp JOIN matches m ON m.id = mp.match_id WHERE mp.player_id = $1 ORDER BY m.ended_at DESC LIMIT 10`, [id]),
  ]);
  const r = p.rows[0];
  if (!r) return null;
  const out = {
    v: 1, xp: r.xp, matches: r.matches, wins: r.wins, losses: r.losses, draws: r.draws, kills: r.kills, deaths: r.deaths,
    assists: r.assists, hs: r.hs, dmg: +r.dmg, mvps: r.mvps, time: r.play_secs, best: r.best, modes: {}, recent: [],
  };
  for (const x of modes.rows) out.modes[x.mode] = { m: x.m, w: x.w, k: x.k, d: x.d };
  out.recent = recent.rows.map(x => ({ t: +x.t, mode: x.mode, map: x.map, res: x.result, k: x.kills, a: x.assists, dd: x.deaths, xp: x.xp, on: x.online ? 1 : 0 }));
  return out;
}

// v5.9.1: nickname changes (lobby "hello") are saved to the player row
async function setName(id, name) {
  if (!enabled || !id) return;
  await pool.query('UPDATE players SET name = $2 WHERE id = $1', [id, cleanName(name)]);
}

async function reset(id) {
  await tx(async c => {
    await c.query('DELETE FROM match_players WHERE player_id = $1', [id]);
    await c.query(`UPDATE players SET xp=0, matches=0, wins=0, losses=0, draws=0, kills=0, deaths=0, assists=0, hs=0, dmg=0, mvps=0, play_secs=0, best=0 WHERE id = $1`, [id]);
  });
  return profile(id);
}

/* ---------------- matches ----------------
   rows: [{ pid, res, secs, k, a, d, hs, dmg, mvp }]   (already validated + clamped)
   returns Map pid -> xp gained                                                   */
async function saveMatch(info, rows) {
  if (!rows.length) return new Map();
  return tx(async c => {
    await migrate();
    const m = await c.query('INSERT INTO matches (mode, map, online, duration, humans) VALUES ($1,$2,$3,$4,$5) RETURNING id',
      [info.mode, String(info.map || '').slice(0, 40), !!info.online, Math.round(info.secs), info.humans || rows.length]);
    const mid = m.rows[0].id, gained = new Map();
    for (const r of rows) {
      let xp = calcXP(r, r.res, r.secs);
      if (r.flag) xp = Math.round(xp / 2); // suspicious report: half XP (the stats are already clamped)
      if (!info.online) {
        // BOT / offline: capped per match and per day
        const q = await c.query('SELECT off_day = current_date AS today, off_xp FROM players WHERE id = $1 FOR UPDATE', [r.pid]);
        if (!q.rows[0]) continue;
        const used = q.rows[0].today ? q.rows[0].off_xp : 0;
        xp = Math.max(0, Math.min(xp, offlineCap(r.secs), OFFLINE_DAY_MAX_XP - used));
        await c.query('UPDATE players SET off_day = current_date, off_xp = $2 WHERE id = $1', [r.pid, used + xp]);
      }
      await c.query(
        `INSERT INTO match_players (match_id, player_id, result, kills, deaths, assists, hs, dmg, mvp, xp, flag)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT DO NOTHING`,
        [mid, r.pid, r.res, r.k, r.d, r.a, r.hs, r.dmg, r.mvp, xp, r.flag || null]);
      if (r.flag) await c.query('UPDATE players SET flags = flags + 1 WHERE id = $1', [r.pid]);
      await c.query(
        `UPDATE players SET xp = xp + $2, matches = matches + 1,
           wins = wins + $3, losses = losses + $4, draws = draws + $5,
           kills = kills + $6, deaths = deaths + $7, assists = assists + $8, hs = hs + $9,
           dmg = dmg + $10, mvps = mvps + $11, play_secs = play_secs + $12, best = GREATEST(best, $6), last_seen = now()
         WHERE id = $1`,
        [r.pid, xp, +(r.res === 'win'), +(r.res === 'loss'), +(r.res === 'draw'), r.k, r.d, r.a, r.hs, r.dmg, r.mvp, Math.round(r.secs)]);
      gained.set(r.pid, xp);
    }
    return gained;
  });
}

// failed saves (e.g. database waking up) are retried instead of lost
const queue = [];
async function saveMatchRetry(info, rows, done) {
  try {
    done(await saveMatch(info, rows));
  } catch (e) {
    console.warn('[cloud] save failed, will retry:', e.message);
    if (queue.length < 500) queue.push({ info, rows, done, tries: 1 });
  }
}
if (enabled)
  setInterval(async () => {
    for (let n = queue.length; n > 0; n--) {
      const j = queue.shift();
      try { j.done(await saveMatch(j.info, j.rows)); }
      catch (e) { if (++j.tries < 20) queue.push(j); else console.warn('[cloud] dropped a match after 20 tries'); }
    }
  }, 30000).unref();

async function health() {
  if (!enabled) return { db: 'off' };
  const t = Date.now();
  await pool.query('SELECT 1');
  return { db: 'ok', ms: Date.now() - t };
}

if (enabled) migrate().catch(() => {});
module.exports = { levelOf, skinOk, accOk, animalOk, cleanEqCode, SKIN_KEYS, ACC_KEYS,
  enabled, authEnabled, authConfig, status, authStatus, auth, profile, reset, setName, saveMatchRetry, health, clampStats, MODES, RESULTS, int };
