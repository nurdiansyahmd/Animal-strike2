// Exercise the existing cloud module with an isolated pg double. Never reads the deployment's environment.
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import K from "../src/armory556.js";
const file = new URL("../cloud.js", import.meta.url);
const req = createRequire(file);
const row = { id: "p1", wx556: null, smith556: null, xp: 0 };
const calls = [];
class Pool {
  on() {}
  async connect() {
    return this;
  }
  release() {}
  async query(sql, args = []) {
    calls.push(sql);
    if (/INSERT INTO matches /.test(sql)) return { rows: [{ id: "m1" }] };
    if (/SELECT (wx556|\*) FROM players/.test(sql)) {
      assert.equal(args[0], row.id);
      return { rows: [{ ...row }] };
    }
    const field = sql.match(/UPDATE players SET (smith556|wx556)=\$2::jsonb/);
    if (field) {
      assert.equal(args[0], row.id);
      row[field[1]] = JSON.parse(args[1]);
    }
    if (sql.includes("smith556=NULL, wx556=NULL")) row.smith556 = row.wx556 = null;
    return { rows: [] };
  }
}
const mock = {
  module: { exports: {} },
  console,
  require: (name) => (name === "pg" ? { Pool } : req(name)),
  setInterval: () => ({ unref() {} }),
  process: { once() {}, env: { DATABASE_URL: "local-test" } },
};
vm.runInNewContext(readFileSync(file, "utf8"), mock);
const cloud = mock.module.exports;
assert(cloud.enabled);
assert.equal(cloud.cleanEqCode("00000000~dc1200000003",1),"00000000~001200000003");
assert.equal(cloud.cleanEqCode("00000000~004",1),"00000000~00");
assert.equal(cloud.cleanEqCode("00000000~0012345678901",1),"00000000~00");
for (const field of ["smith556", "wx556"])
  assert(calls.some((sql) => sql.includes("ADD COLUMN IF NOT EXISTS " + field + " JSONB")));
const build = K.state({ active: { ak17: { muzzle: "brake" }, ak17mk2:{mag:"drum",under:"beam",cosmetic:"astral"} },presets:[{gun:"ak17mk2",mods:{optic:"prism",cosmetic:"ember"}},{gun:"ak17mk2",mods:{cosmetic:"glacial"}}], carried: { primary: "ak17mk2" } }, {});
assert.equal(build.presets[1].mods.cosmetic,"glacial");
await cloud.saveSmith556(row.id, build);
assert.deepEqual((await cloud.profile(row.id)).smith556, build);
const result = async (secs) => {
  let done = false;
  await cloud.saveMatchRetry(
    { mode: "tdm", map: "IceRush", online: true, secs, humans: 2 },
    [{ pid: row.id, secs, k: 4, a: 0, hs: 1, d: 1, dmg: 600, mvp: 0, res: "win", wx556: { ak17: 40 } }],
    (g) => {
      done = true;
      assert.equal(g.get(row.id) > 0, secs >= 30);
    },
  );
  assert(done);
  assert(calls.includes("COMMIT"));
};
await result(20);
assert.equal(row.wx556, null);
await result(120);
assert.deepEqual(row.wx556, { ak17: 100 });
await result(200);
assert.equal((await cloud.profile(row.id)).wx556.ak17, 200);
assert.equal((await cloud.reset(row.id)).smith556, null);
assert.equal(row.wx556, null);
console.log("5.56 cloud OK · mock pg migration, profile, builds, match threshold, bounded weapon XP and reset");
