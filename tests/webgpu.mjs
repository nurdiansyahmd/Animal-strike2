// Optional integration test against a local server. Only this test needs Playwright.
// npm test and the game keep their existing dependency set.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

export async function testWebGPU(browser, base = "http://127.0.0.1:8080/") {
  const site = new URL(base);
  assert(["localhost", "127.0.0.1", "[::1]"].includes(site.hostname), "Use a local game server");
  const errors = [];
  const newPage = async () => {
    const page = await browser.newPage({ viewport: { width: 480, height: 300 } });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (/GL_INVALID|GPUValidationError/.test(m.text())) errors.push(m.text());
    });
    await page.addInitScript(() => {
      localStorage.setItem(
        "animalStrike.settings",
        JSON.stringify({
          shadows: "off",
          aa: false,
          resScale: 0.75,
          post: false,
          autoPerf: false,
        }),
      );
    });
    return page;
  };
  const open = async (page, renderer) => {
    const url = new URL(site);
    if (renderer) url.searchParams.set("renderer", renderer);
    await page.goto(url.href, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(
      () => typeof Renderer !== "undefined" && Renderer.ready && W.mapName && Renderer.stats().width > 1,
    );
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))),
    );
  };
  const snapshot = (page) => page.evaluate(() => Diag5161.report().current);
  const missing = await newPage();
  try {
    await missing.addInitScript(() => Object.defineProperty(navigator, "gpu", { value: undefined }));
    await open(missing, "webgpu");
    const fallback = await snapshot(missing);
    assert.match(fallback.renderer, /WebGL 2/);
    assert.match(fallback.rendererFallback, /WebGPU/);
    assert(fallback.triangles > 10);
    assert.equal(await missing.locator("#game-webgpu").count(), 0);
  } finally {
    await missing.close();
  }

  const p = await newPage();
  try {
    await p.addInitScript(() => {
      // Keep the real device and pipelines. Only the test page can request loss.
      if (!globalThis.GPUAdapter) return;
      const request = GPUAdapter.prototype.requestDevice;
      GPUAdapter.prototype.requestDevice = async function (...args) {
        const device = await request.apply(this, args);
        globalThis.testDevice521 = device;
        return device;
      };
    });
    await open(p, "");
    assert.match((await snapshot(p)).renderer, /WebGL 2/);
    assert.equal(await p.evaluate(() => !!globalThis.testDevice521), false);
    await open(p, "webgpu");
    const start = await snapshot(p);
    assert.match(start.renderer, /WebGPU/, "This test needs a WebGPU adapter. " + start.rendererFallback);
    const counts = await p.evaluate(async () => {
      const results = { WebGPU: 0, WebGL: 0 };
      const device = globalThis.testDevice521;
      for (const mode of Object.keys(MODE_NAMES)) {
        for (let i = 0; i < MAPS.length; i++) {
          if (!mapModeOk(i, mode)) continue;
          G.state = "menu";
          G.mode = mode;
          G.mapIdx = i;
          S.bots = true;
          startMatch();
          G.paused = true;
          for (const a of G.actors) a.prot = 0;
          render(0.016);
          const stats = Renderer.stats();
          const expected = MAPS[i].visualGLB || MAPS[i].blender ? "WebGL" : "WebGPU";
          if (!stats.backend.includes(expected) || stats.triangles < 20 || G.mapIdx !== i) {
            throw Error([mode, MAPS[i].name, stats.backend, Renderer.fallbackInfo].join(" / "));
          }
          results[expected]++;
          await device.queue.onSubmittedWorkDone();
          await new Promise((r) => requestAnimationFrame(r));
        }
      }
      G.state = "menu";
      G.mapIdx = 0;
      G.mode = "tdm";
      S.shadows = "medium";
      S.post = true;
      startMatch();
      G.paused = true;
      render(0.016);
      await device.queue.onSubmittedWorkDone();
      return results;
    });
    assert(counts.WebGPU >= 61); // Ten built-in arenas, including two three-mode maps.
    assert.match((await snapshot(p)).renderer, /WebGPU/);
    await p.evaluate(() => globalThis.testDevice521.destroy());
    await p.waitForFunction(
      () => Renderer.backend.includes("WebGL") && !document.querySelector("#game-webgpu"),
    );
    await p.evaluate(() => render(0.016));
    const recovered = await snapshot(p);
    assert.equal(recovered.state, "play");
    assert.match(recovered.rendererFallback, /device lost/i);
    assert(recovered.triangles > 10);
    assert.deepEqual(errors, []);
    console.log("Map and mode draws", counts, "Missing GPU and device loss OK.");
  } finally {
    await p.close();
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { chromium } = createRequire(import.meta.url)("playwright");
  const browser = await chromium.launch({ headless: false });
  try {
    await testWebGPU(browser, process.argv[2]);
  } finally {
    await browser.close();
  }
}
