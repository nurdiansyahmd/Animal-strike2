import { game } from "./harness.mjs";
import assert from "node:assert/strict";
const {run,ctx,advance}=game();
let count = 0;
const modes = run("Object.keys(MODE_NAMES)");
const maps = new Set();
for (const mode of modes) {
  ctx.modeName = mode;
  const indices = run("MAPS.map((_,i) => i).filter(i => mapModeOk(i, modeName))");
  assert(indices.length > 0);
  for (const index of indices) {
    ctx.mapIndex = index;
    run(`
      G.state = "menu";
      G.mode = modeName;
      G.mapIdx = mapIndex;
      startMatch();
      assert.equal(G.state, "play");
      assert.equal(G.mapIdx, mapIndex);
      draws = 0;
    `);
    for (let level = 0; level <= 4; level++) {
      advance();
      ctx.testLevel = level;
      run(`
        Perf517.level = testLevel;
        frame(clock);
        assert(Number.isFinite(G.player.x));
        assert(G.actors.length > 0);
      `);
    }
    assert.equal(run("draws"), 5);
    maps.add(index);
    count++;
  }
}
assert.equal(maps.size, run("MAPS.filter(Boolean).length"));
console.log("Settings and offline starts OK. Mock renderer,", modes.length, "modes,", maps.size, "maps,", count, "combinations.");
