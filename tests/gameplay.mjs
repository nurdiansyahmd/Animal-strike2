// Offline integration smoke test. Keep the game, input, simulation, map builders and
// draw-list code. Replace the browser, GPU, persistence and remote endpoints.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const page = readFileSync(new URL("../AnimalStrike.html", import.meta.url), "utf8");
const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
assert.equal(scripts.length, 3);
const all = scripts.join("\n");
const boot = all.indexOf("(async function boot()");
const diagnostics = all.indexOf("const Dev516 =");
assert(boot > 0 && diagnostics > boot);

const noop = () => {};
const nodes = new Map();
function get(id) {
  if (!nodes.has(id)) nodes.set(id, element());
  return nodes.get(id);
}
function element() {
  const draw = new Proxy({
    measureText: text => ({width: String(text).length * 7}),
    createLinearGradient: () => ({addColorStop: noop}),
    createRadialGradient: () => ({addColorStop: noop})
  }, {get: (obj, key) => obj[key] ?? noop});
  return {
    width: 240, height: 160, getContext: () => draw,
    style: { setProperty: noop, removeProperty: noop }, dataset: {},
    classList: { add: noop, remove: noop, contains: () => false, toggle: noop },
    getBoundingClientRect: () => ({left: 0, top: 0, width: 240, height: 160}),
    setAttribute: noop, getAttribute: noop, removeAttribute: noop,
    listeners: {}, addEventListener(k, cb) { this.listeners[k] = cb; },
    removeEventListener: noop, querySelectorAll: () => [], querySelector: get,
    append: noop, appendChild: noop, removeChild: noop, remove: noop,
    focus: noop, blur: noop, closest: noop, insertAdjacentHTML: noop,
    children: [], play: async () => {}, pause: noop, load: noop, cloneNode: element
  };
}
let time = 10;
const storage = { getItem: noop, setItem: noop };
const ctx = vm.createContext({
  console, URL, URLSearchParams, location: new URL("https://test.invalid/"),
  history: {replaceState: noop}, setInterval: noop, setTimeout: noop,
  clearInterval: noop, clearTimeout: noop, navigator: {userAgent: "test"},
  localStorage: storage, sessionStorage: storage,
  document: {
    body: element(), documentElement: element(), getElementById: get,
    createElement: element, addEventListener: noop, querySelector: get,
    querySelectorAll: () => [], hidden: false
  },
  Audio: function() { return element(); }, Image: function() { return element(); },
  addEventListener: noop, removeEventListener: noop, requestAnimationFrame: noop,
  performance: {now: () => time}, matchMedia: () => ({matches: false, addEventListener: noop}),
  innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, assert,
  fetch: async () => ({ok: true, json: async () => ({})}), isSecureContext: true
});
ctx.window = ctx;
const run = script => vm.runInContext(script, ctx);
run("Math.random = (() => { let n = 517; return () => ((n = n * 16807 % 2147483647) / 2147483647); })()");
run(all.slice(0, boot) + all.slice(diagnostics));
run(`
  let draws = 0;
  Renderer = {
    backend: "test", ready: true, layers: RendererGL.layers, commitStatic() {},
    resize(scale) {
      assert(Number.isFinite(scale));
      return {width: 1280, height: 720, aspect: 16 / 9};
    },
    render(f) {
      assert(Number.isFinite(f.camera.x));
      assert(Number.isFinite(f.camera.yaw));
      draws++;
    },
    project() { return null; },
    stats() { return {width: 1280, height: 720, objects: 10}; }
  };
  G.baseVFov = 1.2;
  S.bots = true;
  setupInput();
  Music.init();
  Menu.build();
  Settings.open();
  Settings.sync();
  const autoCheck = $("s_autoPerf"), targetSelect = $("s_autoTarget");
  assert.equal(autoCheck.checked, true);
  autoCheck.checked = false;
  autoCheck.listeners.input();
  assert(targetSelect.disabled);
  autoCheck.checked = true;
  autoCheck.listeners.input();
  assert(!targetSelect.disabled);
`);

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
      time += 17;
      ctx.clock = time;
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
assert.equal(maps.size, run("MAPS.length"));
console.log("Settings and offline starts OK. Mock renderer,", modes.length, "modes,", maps.size, "maps,", count, "combinations.");
