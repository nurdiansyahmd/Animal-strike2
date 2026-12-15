"use strict";
/* =====================================================================
   ANIMAL STRIKE — Map: Cargo Vessel v3 (3 Decks · 411 Props · Realistic Ocean)
   - Lower Deck (y = 0.0 m) : Dalam lambung kapal + Site B (175 properti, 4 tangga naik)
   - Main Deck  (y = 3.0 m) : Dek utama + Helipad Site A + T/CT Spawn + Anjungan Lt.1 (182 properti, 3 tangga naik)
   - Bridge L2  (y = 6.0 m) : Anjungan Lt. 2 + Wheelhouse + Wings (54 properti)
   ===================================================================== */

// =========================================================================
// SETTING CUACA MANUAL — ganti nilainya menjadi: "sunny" | "sunset" | "storm"
// =========================================================================
const SHIP_WEATHER = "sunny";

const SHIP_WEATHERS = {
  sunny: {
    label: "Cerah",
    sky: [0.46, 0.74, 0.97],
    fog: [0.74, 0.86, 0.95],
    fogD: 0.0042,
    sun: [1.0, 0.96, 0.88],
    sunDir: [0.48, 0.72, -0.45],
    amb: [0.54, 0.62, 0.72],
    ground: [0.22, 0.34, 0.44],
    sky2: "clouds",
    waveAmp: 1.0,
    waveSpd: 1.0,
    rain: false,
    lightning: false,
  },
  sunset: {
    label: "Sunset",
    sky: [0.24, 0.25, 0.44],
    fog: [0.94, 0.54, 0.32],
    fogD: 0.0056,
    sun: [1.0, 0.64, 0.36],
    sunDir: [-0.82, 0.26, -0.32],
    amb: [0.48, 0.36, 0.46],
    ground: [0.24, 0.22, 0.3],
    sky2: "clouds",
    waveAmp: 1.15,
    waveSpd: 1.05,
    rain: false,
    lightning: false,
  },
  storm: {
    label: "Badai",
    sky: [0.11, 0.14, 0.19],
    fog: [0.19, 0.23, 0.29],
    fogD: 0.0095,
    sun: [0.45, 0.52, 0.62],
    sunDir: [0.25, 0.65, 0.45],
    amb: [0.24, 0.28, 0.36],
    ground: [0.1, 0.13, 0.18],
    sky2: "clouds",
    waveAmp: 2.35,
    waveSpd: 1.65,
    rain: true,
    lightning: true,
  },
};

window.ShipMap = (() => {
  const DECK_H = 3.0;
  const WATER_Y = 1.2;
  const GW = 46,
    GH = 24;
  let curWeather = SHIP_WEATHERS[SHIP_WEATHER] ? SHIP_WEATHER : "sunny";

  // DECK 0: LOWER DECK (y = 0.0 m, dalam lambung kapal — Site B + 175 properti + 4 tangga)
  const LOWER_GRID = [
    "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww",
    "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww",
    "wwwwwww#####################################ww",
    "wwwww##........#.||,.;x.LL..,.P;.#.~~.LL.;.#ww",
    "wwww#....12345.#..........12345..#.........#ww",
    "www#..,;...p.(.#.(,.||.p...x.,.;.D.:.||.,x.#ww",
    "ww#..,(;,.||.x.D.................D.........#ww",
    "ww#............D.;.X,.q.(.||.;.x.#.;,.(.~:.#ww",
    "ww#.~;.X.p,.(;.#.................#.........#ww",
    "ww#............#.,p..;.,.P..(.||.#.||.p,.X.#ww",
    "ww#.||.,q.P.x..#...BBBBBBBBB.,x;.#.........#ww",
    "ww#............D.|.Bx,BB(BpB.....D.x.~;.||.#ww",
    "ww#.;,.(.||.p,.D.|.BBBBBBBBB.X(,.D.........#ww",
    "ww#............#...BBBP;BBxB.....#.,(.P.a;.#ww",
    "ww#.LL.x;.~.X,.#.;.B,BBBBeBB.||p.#.........#ww",
    "ww#............#...BBBBBBBBB.....#.||.x,.~.#ww",
    "ww#..,p.(.|;.x.D.P.;.||.,.q.;.(,.#.........#ww",
    "ww#............D.................D.;p.(.LL.#ww",
    "www#..;,..P.(h.#.,x.(.p.|..X.;.x.D.........#ww",
    "wwww#....12345.#..........12345..#.P.,.~.x.#ww",
    "wwwww##........#.||.;,.~....,.P;.#..;.,.||.#ww",
    "wwwwwww#####################################ww",
    "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww",
    "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww",
  ];

  // DECK 1: MAIN DECK (y = 3.0 m — Helipad Site A + T/CT Spawn + Anjungan Lt.1 + 182 properti + 3 tangga)
  const MAIN_GRID = [
    "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww",
    "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww",
    "wwwwwww=====================================ww",
    "wwwww==&;......;.&..,.p.;.......&..;..:.&..=ww",
    "wwww=....     ............     ....p,..x.;.=ww",
    "www=.$,.(.x.;...pPAAAAA;p.........#OODD#OO#=ww",
    "ww=.x.;.KK.,.p..,AAAAAAA(.p.;..12345......#=ww",
    "ww=.,..pKK..(.;.AAAAAAAAA.........O.LL.RR;O=ww",
    "ww=$...x...++.,.AAAAAAAAA.KK.,.x..D.,.m.x.#=ww",
    "ww=.TTT.........AAAAAAAAA.KK.P..;.D....CCCO=ww",
    "ww=$TTT.;,.KK.x.P,AAAAApx.........#n(,.CCC#=ww",
    "ww=.TTT.........;AAApAAAP....12345O.Rc.CCCO=ww",
    "ww=:TTT.(.pKK.;...................O.mp.CCCO=ww",
    "ww=.TTT.........++.^.++.x.,.KK.(..#x...CCC#=ww",
    "ww=$TTT,.x.++.P.++.^.++.;.P.KK..,.D.;.,CCCO=ww",
    "ww=............,....,..X.p.;...x..D.LL.~(x#=ww",
    "ww=.x.(.KK.,.;..KK...;.KK.,.q.p...O..P.,.RO=ww",
    "ww=.;..,KK..p.x.KK..x..KK..~...12345......#=ww",
    "www=.$.X..;.,...,.P...p..x.(..;...#OODD#OO#=ww",
    "wwww=....     ..:..,..x...     ...p.,..;.x.=ww",
    "wwwww==&.......;.p..&...:.......&..;..,.&..=ww",
    "wwwwwww=====================================ww",
    "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww",
    "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww",
  ];

  // DECK 2: ANJUNGAN / BRIDGE DECK (y = 6.0 m — Wheelhouse + Wings + 54 properti)
  const BRIDGE_GRID = [
    "                                              ",
    "                                              ",
    "                                              ",
    "                                 ==========   ",
    "                                 =&p.,.n;:=   ",
    "                                 =;x....PL=   ",
    "                                    ....p;=   ",
    "                                 =p,OODDOO=   ",
    "                                 =;xOn..R#=   ",
    "                                 =n.On.mRO=   ",
    "                                 =,.D..mLO=   ",
    "                                  ..D..cR#=   ",
    "                                 =..D..,L#=   ",
    "                                 =p.On.mRO=   ",
    "                                 =(.On..(O=   ",
    "                                 =n;OP..;#=   ",
    "                                 =x,OODDOO=   ",
    "                                    ....p;=   ",
    "                                 =;x....PL=   ",
    "                                 =&p.,.n;:=   ",
    "                                 ==========   ",
    "                                              ",
    "                                              ",
    "                                              ",
  ];

  const DECKS = [LOWER_GRID, MAIN_GRID, BRIDGE_GRID];
  const WALK_CH = new Set(".TCABhaeD");
  const RAIN = [];
  let lightningT = 4;

  function makeTheme(key) {
    const w = SHIP_WEATHERS[key] || SHIP_WEATHERS.sunny;
    return {
      sky: w.sky.slice(),
      fog: w.fog.slice(),
      fogD: w.fogD,
      floor: [0.34, 0.38, 0.43],
      floorMode: 2,
      wall: [0.9, 0.91, 0.93],
      wallMode: 0,
      top: [0.18, 0.24, 0.3],
      crate: [0.64, 0.46, 0.24],
      sun: w.sun.slice(),
      sunDir: w.sunDir.slice(),
      amb: w.amb.slice(),
      ground: w.ground.slice(),
      site: [0.96, 0.76, 0.14],
      sky2: w.sky2,
      water: [0.04, 0.24, 0.38],
      win: [0.12, 0.22, 0.32],
      ocean: true,
      waveAmp: w.waveAmp,
      waveSpd: w.waveSpd,
      rain: w.rain,
      lightning: w.lightning,
    };
  }

  function register(THEMES, MAPS) {
    THEMES.ship = makeTheme(curWeather);
    MAPS.push({
      name: "Cargo Vessel",
      theme: "ship",
      shipMap: true,
      desc: "Kapal kargo 3 lantai tengah laut · Helipad (A), Ruang Kargo Bawah (B) & 411 properti",
      grid: MAIN_GRID,
    });
    // Ganti cuaca langsung dari Console browser: setShipWeather("storm" | "sunset" | "sunny")
    window.setShipWeather = function (mode) {
      if (!SHIP_WEATHERS[mode])
        return console.warn("Pilihan cuaca: sunny | sunset | storm");
      curWeather = mode;
      Object.assign(THEMES.ship, makeTheme(mode));
      if (
        window.W &&
        window.W.themeKey === "ship" &&
        window.Renderer &&
        window.Renderer.setOcean
      ) {
        window.Renderer.setOcean({
          on: true,
          shipBox: window.W.shipBox,
          level: WATER_Y,
          amp: THEMES.ship.waveAmp,
          spd: THEMES.ship.waveSpd,
        });
      }
      console.info(
        "[Cargo Vessel] Cuaca diganti ke:",
        SHIP_WEATHERS[mode].label,
      );
    };
  }

  function registerMaterials(GF_MAT_TILE) {
    Object.assign(GF_MAT_TILE, {
      "=": "metal",
      "^": "metal",
      "&": "metal",
      $: "metal",
      "+": "metal",
      ":": "metal",
      ";": "metal",
      "|": "metal",
      "~": "metal",
      L: "metal",
      R: "metal",
      n: "glass",
      m: "wood",
      c: "wood",
      p: "wood",
      P: "wood",
      ",": "cloth",
      "(": "wood",
    });
  }

  // Dimensi kolisi properti: [hx, hz, height, stepable]
  const PROP_BOX = {
    x: [0.82, 0.82, 1.18, 0],
    X: [0.88, 0.88, 2.38, 0],
    ",": [0.78, 0.78, 1.02, 0],
    "(": [0.84, 0.84, 1.62, 0],
    ";": [0.76, 0.76, 1.14, 0],
    "+": [0.96, 0.96, 0.95, 1],
    $: [0.72, 0.68, 1.22, 0],
    p: [0.82, 0.78, 1.08, 0],
    P: [0.84, 0.8, 1.72, 0],
    "&": [0.9, 0.65, 1.56, 0],
    "~": [0.86, 0.7, 1.75, 0],
    q: [0.84, 0.72, 1.92, 0],
    K: [1.0, 1.0, 2.9, 0],
    "|": [0.94, 0.72, 2.62, 0],
    ":": [0.55, 0.55, 2.25, 0],
    "^": [0.74, 0.74, 4.4, 0],
    n: [0.75, 0.55, 1.55, 0],
    m: [0.8, 0.65, 1.02, 0],
    c: [0.46, 0.46, 0.98, 0],
    L: [0.78, 0.48, 1.98, 0],
    R: [0.68, 0.58, 2.42, 0],
  };

  function load(W, def, th, CS, Renderer, buildStatic, buildRadar) {
    const w = GW,
      h = GH,
      n = w * h;
    W.w = w;
    W.h = h;
    W.ch = new Array(n);
    W.hm = new Float32Array(n);
    W.hr = new Float32Array(n);
    W.hex = new Float32Array(n).fill(CS / 2);
    W.hez = new Float32Array(n).fill(CS / 2);
    W.walk = new Uint8Array(n);
    W.lo = new Float32Array(n);
    W.lo2 = new Float32Array(n);
    W.hi2 = new Float32Array(n);
    W.step = new Uint8Array(n);
    W.reach = new Uint8Array(n);
    W.upReg = new Int16Array(n).fill(-1);
    W.rails = null;
    W.cellBoxes = new Array(n);
    W.ramps = [];
    W.spawnT = [];
    W.spawnC = [];
    W.siteA = [];
    W.siteB = [];
    W.items = [];
    W.reachList = [];
    W.carved = 0;
    W.roofLim = 6.5;
    W.shadowY = 16;
    W.shipBox = [4, 4, 88, 44];

    for (let z = 0; z < h; z++) {
      for (let x = 0; x < w; x++) {
        const i = z * w + x;
        const c0 = LOWER_GRID[z][x],
          c1 = MAIN_GRID[z][x],
          c2 = BRIDGE_GRID[z][x];
        const boxes = [];
        W.ch[i] = c1 !== " " ? c1 : c0;
        const cc = [x * CS + CS / 2, z * CS + CS / 2];

        // Air luar kapal = penghalang gerak tak terlihat (peluru tembus)
        if (c0 === "w" && c1 === "w") {
          boxes.push([1.0, 1.0, 0, 50, 0, 0]);
          W.hm[i] = 50;
          W.cellBoxes[i] = boxes;
          continue;
        }

        const addDeck = (d, ch) => {
          if (ch === "w" || ch === " ") return;
          const by = d * DECK_H;
          if (d > 0) boxes.push([1.0, 1.0, by - 0.24, by, 1, 1]); // dak lantai 1 & 2
          if (ch === "#") {
            boxes.push([1.0, 1.0, by, by + DECK_H, 0, 1]);
          } else if (ch === "O") {
            boxes.push([1.0, 1.0, by, by + 1.05, 0, 1]);
            boxes.push([1.0, 1.0, by + 2.1, by + DECK_H, 0, 1]);
          } else if (ch === "D") {
            boxes.push([1.0, 1.0, by + 2.35, by + DECK_H, 0, 1]);
          } else if (ch === "=") {
            // Cegah jatuh ke laut (1.05 m), peluru bisa tembus di atas coaming 0.45 m
            boxes.push([0.92, 0.92, by, by + 1.05, 0, 0]);
            boxes.push([0.92, 0.92, by, by + 0.45, 0, 1]);
          } else if ("12345".includes(ch)) {
            boxes.push([1.0, 1.0, by, by + +ch * 0.52, 1, 1]);
            W.step[i] = 1;
          } else if (PROP_BOX[ch]) {
            const p = PROP_BOX[ch];
            boxes.push([p[0], p[1], by, by + p[2], p[3], 1]);
          }
        };

        addDeck(0, c0);
        addDeck(1, c1);
        addDeck(2, c2);

        // Atap Wheelhouse Lt. 2 (y = 9.0 m)
        if (x >= 36 && x <= 41 && z >= 7 && z <= 16)
          boxes.push([1.0, 1.0, 8.85, 9.2, 0, 1]);

        W.cellBoxes[i] = boxes;

        // Walkability & spawn/site/items
        const w0 = WALK_CH.has(c0),
          w1 = WALK_CH.has(c1),
          w2 = WALK_CH.has(c2);
        if (w0 || w1 || w2) {
          W.walk[i] = 1;
          W.reach[i] = 1;
          if (c1 === "." || c1 === "A") W.reachList.push([x, z, 3.0]);
          else if (c0 === "." || c0 === "B") W.reachList.push([x, z, 0.0]);
        }
        if (c1 === "T") W.spawnT.push([cc[0], cc[1], 3.0]);
        if (c1 === "C") W.spawnC.push([cc[0], cc[1], 3.0]);
        if (c1 === "A") W.siteA.push([cc[0], cc[1], 3.0]);
        if (c0 === "B") W.siteB.push([cc[0], cc[1], 0.0]);
        if (c0 === "h")
          W.items.push({
            type: "medkit",
            x: cc[0],
            z: cc[1],
            active: true,
            t: 0,
          });
        if (c0 === "a")
          W.items.push({
            type: "armor",
            x: cc[0],
            z: cc[1],
            active: true,
            t: 0,
          });
        if (c0 === "e")
          W.items.push({
            type: "helmet",
            x: cc[0],
            z: cc[1],
            active: true,
            t: 0,
          });
      }
    }

    // 7 Tangga antar-lantai untuk navigasi bot & zombie
    const addRamp = (d, bx, bz, sx, sz, tx, tz) => {
      W.ramps.push({
        bx: bx * CS + 1,
        bz: bz * CS + 1,
        sx: sx * CS + 1,
        sz: sz * CS + 1,
        tx: tx * CS + 1,
        tz: tz * CS + 1,
        botY: d * DECK_H,
        topY: (d + 1) * DECK_H,
        reg: d,
      });
    };
    addRamp(0, 8, 4, 9, 4, 14, 4); // L1 Lower -> Main (NW)
    addRamp(0, 8, 19, 9, 19, 14, 19); // L2 Lower -> Main (SW)
    addRamp(0, 25, 4, 26, 4, 31, 4); // L3 Lower -> Main (Mid-N)
    addRamp(0, 25, 19, 26, 19, 31, 19); // L4 Lower -> Main (Mid-S)
    addRamp(1, 30, 6, 31, 6, 36, 6); // U1 Main -> Anjungan Lt.2 (N)
    addRamp(1, 30, 17, 31, 17, 36, 17); // U2 Main -> Anjungan Lt.2 (S)
    addRamp(1, 28, 11, 29, 11, 34, 11); // U3 Main -> Anjungan Lt.2 (Tengah)

    const cen = (a) =>
      a.reduce(
        (s, p) => [s[0] + p[0] / a.length, s[1] + p[1] / a.length],
        [0, 0],
      );
    W.siteAC = cen(W.siteA);
    W.siteBC = cen(W.siteB);
    W.siteAY = 3.0;
    W.siteBY = 0.0;

    Renderer.setOcean?.({
      on: true,
      shipBox: W.shipBox,
      level: WATER_Y,
      amp: th.waveAmp ?? 1.0,
      spd: th.waveSpd ?? 1.0,
    });
    buildStatic();
    buildRadar();
  }

  function drawProp(b, LT, d, c, x, z, by, grid, CS) {
    const mx = x * CS + 1,
      mz = z * CS + 1;
    const h = (x * 73 + z * 151 + d * 37) % 997;
    const v = 0.92 + ((x * 7 + z * 13) % 5) * 0.03;
    const WH = [0.92 * v, 0.93 * v, 0.95 * v],
      ST = [0.36 * v, 0.4 * v, 0.45 * v],
      DK = [0.16, 0.18, 0.21];
    const YL = [0.95, 0.74, 0.1],
      OR = [0.95, 0.36, 0.1],
      RD = [0.78, 0.17, 0.14];
    const CB = [0.76 * v, 0.58 * v, 0.36 * v],
      CB2 = [0.64 * v, 0.46 * v, 0.26 * v],
      WD = [0.62 * v, 0.44 * v, 0.23 * v];
    const B = (ox, oy, oz, sx, sy, sz, col, md, ry, rx, rz) =>
      b.box(
        mx + ox,
        by + oy,
        mz + oz,
        sx,
        sy,
        sz,
        col,
        md || 0,
        ry || 0,
        rx || 0,
        rz || 0,
      );

    if (c === "#") {
      const col =
        d === 0
          ? [0.24 * v, 0.27 * v, 0.31 * v]
          : [0.9 * v, 0.91 * v, 0.93 * v];
      B(0, DECK_H / 2, 0, CS, DECK_H, CS, col, d === 0 ? 2 : 0);
      if (d > 0) B(0, 0.12, 0, CS + 0.04, 0.24, CS + 0.04, [0.22, 0.28, 0.36]);
    } else if (c === "O") {
      const col = [0.9 * v, 0.91 * v, 0.93 * v];
      B(0, 0.525, 0, CS, 1.05, CS, col);
      B(0, 2.55, 0, CS, 0.9, CS, col);
      B(0, 1.06, 0, CS + 0.08, 0.06, CS + 0.08, ST);
    } else if (c === "D") {
      const col =
        d === 0
          ? [0.24 * v, 0.27 * v, 0.31 * v]
          : [0.9 * v, 0.91 * v, 0.93 * v];
      B(0, 2.675, 0, CS, 0.65, CS, col);
      B(0, 2.33, 0, CS + 0.04, 0.07, CS + 0.04, YL);
    } else if (c === "=") {
      const out = (nx, nz) =>
        nx < 0 ||
        nz < 0 ||
        nx >= GW ||
        nz >= GH ||
        grid[nz][nx] === "w" ||
        grid[nz][nx] === " ";
      const wN = out(x, z - 1),
        wS = out(x, z + 1),
        wW = out(x - 1, z),
        wE = out(x + 1, z);
      const rail = (ox, oz, sx, sz) => {
        B(ox, 0.22, oz, sx, 0.44, sz, [0.22, 0.27, 0.33]);
        B(ox, 0.72, oz, sx, 0.06, sz, WH);
        B(ox, 1.02, oz, sx, 0.07, sz, WH);
      };
      if (wN) rail(0, -0.88, CS, 0.1);
      if (wS) rail(0, 0.88, CS, 0.1);
      if (wW) rail(-0.88, 0, 0.1, CS);
      if (wE) rail(0.88, 0, 0.1, CS);
      if (!wN && !wS && !wW && !wE) rail(0, 0, CS, 0.1);
      for (const px of [-0.88, 0.88])
        for (const pz of [-0.88, 0.88])
          if (
            (wN && pz < 0) ||
            (wS && pz > 0) ||
            (wW && px < 0) ||
            (wE && px > 0)
          )
            B(px, 0.52, pz, 0.09, 1.04, 0.09, WH);
      if (d === 1 && x === 7 && (wN || wS)) {
        const lc = wN ? [1, 0.15, 0.15] : [0.15, 1, 0.35];
        B(0, 1.24, wN ? -0.88 : 0.88, 0.2, 0.22, 0.2, lc, 1);
        LT.push({ x: mx, y: by + 1.4, z: mz, c: lc, k: 1.5, r: 7 });
      }
    } else if ("12345".includes(c)) {
      const hh = +c * 0.52;
      B(0, hh / 2, 0, CS, hh, CS, [0.46, 0.5, 0.56], 2);
      B(0, hh - 0.02, 0, CS + 0.02, 0.05, CS + 0.02, YL);
    } else if (c === "x") {
      B(0, 0.58, 0, 1.62, 1.16, 1.62, WD, 3);
      B(0, 0.58, 0, 1.68, 0.14, 1.68, DK);
    } else if (c === "X") {
      B(0, 0.6, 0, 1.72, 1.2, 1.72, WD, 3);
      B(0.06, 1.78, -0.05, 1.54, 1.16, 1.54, CB, 3, 0.12);
    } else if (c === ",") {
      B(-0.32, 0.36, -0.26, 0.88, 0.72, 0.84, CB, 3);
      B(0.36, 0.28, 0.26, 0.78, 0.56, 0.8, CB2, 3, 0.08);
      B(
        -0.08,
        0.82,
        0.06,
        0.82,
        0.44,
        0.72,
        [0.82 * v, 0.65 * v, 0.42 * v],
        3,
        -0.14,
      );
    } else if (c === "(") {
      B(0, 0.07, 0, 1.62, 0.14, 1.62, [0.55, 0.39, 0.2], 3);
      B(-0.34, 0.58, -0.22, 0.86, 0.88, 0.92, CB, 3);
      B(0.38, 0.52, 0.22, 0.78, 0.76, 0.86, CB2, 3);
      B(
        -0.18,
        1.28,
        -0.06,
        0.86,
        0.56,
        0.82,
        [0.84 * v, 0.66 * v, 0.42 * v],
        3,
        0.1,
      );
      B(0.32, 1.18, 0.2, 0.62, 0.52, 0.62, [0.22, 0.44, 0.74]);
    } else if (c === ";") {
      B(0, 0.07, 0, 1.48, 0.14, 1.48, [0.55, 0.39, 0.2], 3);
      const dc = [
        [0.14, 0.42, 0.78],
        [0.82, 0.18, 0.16],
        [0.18, 0.56, 0.32],
      ];
      for (const [ox, oz, k] of [
        [-0.36, -0.34, 0],
        [0.36, -0.34, 1],
        [0, 0.34, 2],
      ]) {
        B(ox, 0.62, oz, 0.52, 0.96, 0.52, dc[(h + k) % 3]);
        B(ox, 0.62, oz, 0.55, 0.12, 0.55, WH);
      }
    } else if (c === "+") {
      B(0, 0.44, 0, 1.92, 0.88, 1.92, [0.46 * v, 0.5 * v, 0.54 * v], 2);
      B(0, 0.91, 0, 1.96, 0.08, 1.96, ST);
      B(0, 0.08, 0, 1.96, 0.16, 1.96, (x + z) % 2 ? YL : DK);
    } else if (c === "$") {
      B(0, 0.25, 0, 1.38, 0.5, 1.24, ST);
      B(0, 0.78, 0, 0.96, 0.65, 0.76, DK);
      B(0, 0.78, 0, 0.56, 0.7, 0.96, [0.48, 0.36, 0.22]);
      for (const oz of [-0.45, 0.45]) B(-0.55, 0.65, oz, 0.24, 0.6, 0.24, YL);
    } else if (c === "p") {
      B(0, 0.08, 0, 1.65, 0.16, 1.55, [0.58, 0.42, 0.21], 3);
      B(
        0,
        0.6,
        0,
        1.48,
        0.88,
        1.36,
        h % 2 ? [0.24, 0.44, 0.32] : [0.78, 0.68, 0.42],
      );
      for (const ox of [-0.48, 0.48]) B(ox, 0.6, 0, 0.08, 0.92, 1.4, YL);
    } else if (c === "P") {
      B(0, 0.08, 0, 1.68, 0.16, 1.58, [0.58, 0.42, 0.21], 3);
      B(0, 0.62, 0, 1.54, 0.92, 1.44, [0.86, 0.52, 0.14]);
      B(0, 1.38, 0, 1.28, 0.62, 1.18, CB, 3, 0.06);
      for (const ox of [-0.52, 0.52]) B(ox, 0.92, 0, 0.07, 1.56, 1.48, DK);
    } else if (c === "&") {
      B(0, 0.55, 0, 1.76, 0.65, 1.16, OR);
      B(0, 1.08, 0, 1.3, 0.52, 0.95, WH);
      B(0, 1.12, 0, 1.34, 0.16, 0.6, [0.14, 0.22, 0.3]);
      for (const ox of [-0.75, 0.75]) B(ox, 0.78, 0, 0.12, 1.56, 1.28, ST);
    } else if (c === "~") {
      B(0, 0.85, 0, 1.66, 1.48, 1.28, [0.16, 0.44, 0.34]);
      B(0, 0.1, 0, 1.76, 0.2, 1.4, DK);
      B(-0.5, 1.66, 0, 0.24, 0.32, 0.24, ST);
      B(0.55, 1.05, 0.65, 0.35, 0.35, 0.04, YL, 1);
    } else if (c === "q") {
      B(-0.22, 0.58, 0, 1.1, 0.82, 1.1, YL);
      B(-0.22, 1.38, 0, 1.0, 0.82, 1.02, DK);
      B(0.45, 0.95, -0.35, 0.12, 1.85, 0.12, ST);
      B(0.45, 0.95, 0.35, 0.12, 1.85, 0.12, ST);
      B(0.75, 0.48, 0, 0.65, 0.72, 0.85, CB, 3);
    } else if (c === "K") {
      const pal = [
        [0.76, 0.2, 0.16],
        [0.15, 0.4, 0.72],
        [0.18, 0.54, 0.3],
        [0.86, 0.5, 0.12],
        [0.52, 0.56, 0.6],
      ];
      const col =
        pal[(Math.floor(x / 2) * 3 + Math.floor(z / 2) * 5) % pal.length];
      B(0, 1.45, 0, CS, 2.9, CS, col, 3);
    } else if (c === "|") {
      const UP = [0.16, 0.32, 0.64],
        BM = [0.95, 0.48, 0.1];
      for (const ox of [-0.88, 0.88])
        for (const oz of [-0.66, 0.66]) B(ox, 1.3, oz, 0.1, 2.6, 0.1, UP);
      for (let L = 0; L < 3; L++) {
        const y0 = 0.12 + L * 0.82;
        B(0, y0, 0, 1.84, 0.08, 1.38, BM);
        B(-0.42, y0 + 0.36, 0, 0.78, 0.62, 1.16, L % 2 ? CB : CB2, 3);
        B(
          0.44,
          y0 + 0.32,
          0,
          0.74,
          0.54,
          1.1,
          (h + L) % 2 ? [0.22, 0.44, 0.74] : [0.84, 0.66, 0.4],
        );
      }
    } else if (c === ":") {
      B(0, 0.9, 0, 0.68, 1.8, 0.68, WH);
      B(0, 1.95, 0, 0.95, 0.55, 0.78, WH);
      B(-0.49, 1.95, 0, 0.05, 0.42, 0.62, RD);
    } else if (c === "^") {
      B(0, 1.7, 0, 1.18, 3.4, 1.18, YL);
      B(0, 0.2, 0, 1.38, 0.4, 1.38, DK);
      B(0, 3.9, 0, 1.44, 1.12, 1.44, YL);
      B(-0.73, 3.95, 0, 0.04, 0.55, 0.9, [0.12, 0.24, 0.34]);
      if (z <= 13) {
        B(-3.2, 6.2, 1.0, 7.6, 0.46, 0.46, YL, 0, 0, 0, -0.32);
        B(-6.6, 5.4, 1.0, 0.06, 3.4, 0.06, DK);
        B(-6.6, 3.6, 1.0, 0.36, 0.36, 0.24, RD);
        B(0, 4.7, 0, 0.22, 0.22, 0.22, [1, 0.25, 0.1], 1);
      }
    } else if (c === "n") {
      B(0, 0.52, 0, 1.45, 1.04, 0.95, [0.24, 0.28, 0.34]);
      B(-0.15, 1.15, 0, 0.92, 0.32, 0.85, [0.16, 0.2, 0.25], 0, 0, 0, 0.35);
      B(-0.22, 1.35, -0.22, 0.08, 0.38, 0.42, [0.15, 0.85, 0.65], 1);
      B(-0.22, 1.35, 0.24, 0.08, 0.38, 0.38, [0.25, 0.65, 1.0], 1);
    } else if (c === "m") {
      B(0, 0.92, 0, 1.56, 0.1, 1.24, [0.56, 0.4, 0.24], 3);
      B(0, 0.98, 0, 1.24, 0.02, 0.94, [0.92, 0.9, 0.82]);
      for (const ox of [-0.66, 0.66])
        for (const oz of [-0.52, 0.52]) B(ox, 0.45, oz, 0.1, 0.9, 0.1, DK);
    } else if (c === "c") {
      B(0, 0.46, 0, 0.72, 0.12, 0.72, DK);
      B(0.28, 0.78, 0, 0.14, 0.64, 0.68, [0.18, 0.26, 0.38]);
      B(0, 0.22, 0, 0.18, 0.44, 0.18, ST);
      B(0, 0.05, 0, 0.68, 0.08, 0.68, DK);
    } else if (c === "L") {
      B(0, 0.98, 0, 1.48, 1.96, 0.82, [0.34, 0.42, 0.5]);
      B(0, 0.98, 0.42, 0.04, 1.84, 0.02, DK);
    } else if (c === "R") {
      B(0, 1.2, 0, 1.25, 2.4, 1.05, [0.18, 0.21, 0.26]);
      for (let k = 0; k < 5; k++) {
        B(-0.63, 0.4 + k * 0.42, 0, 0.04, 0.24, 0.85, [0.1, 0.12, 0.16]);
        B(
          -0.65,
          0.4 + k * 0.42,
          -0.25,
          0.03,
          0.07,
          0.14,
          k % 2 ? [0.2, 1.0, 0.45] : [1.0, 0.65, 0.15],
          1,
        );
      }
    }
  }

  const PIX = {
    A: ["01110", "10001", "11111", "10001", "10001"],
    B: ["11110", "10001", "11110", "10001", "11110"],
  };

  function buildStatic(W, b, LT, CS, isClassicGL) {
    // 1. Seluruh lantai & 411 properti di 3 dek
    for (let d = 0; d < 3; d++) {
      const g = DECKS[d],
        by = d * DECK_H;
      for (let z = 0; z < GH; z++) {
        for (let x = 0; x < GW; x++) {
          const c = g[z][x],
            mx = x * CS + 1,
            mz = z * CS + 1;
          if (c === "w" || c === " ") continue;
          const flCol =
            d === 0
              ? c === "B"
                ? [0.48, 0.3, 0.16]
                : [0.23, 0.26, 0.3]
              : d === 1
                ? c === "A"
                  ? [0.2, 0.22, 0.26]
                  : [0.34, 0.38, 0.43]
                : [0.38, 0.42, 0.47];
          b.box(mx, by - 0.12, mz, CS, 0.24, CS, flCol, 2);
          // Lampu langit-langit Lower Deck + pencahayaan interior
          if (d === 1 && x % 6 === 0 && z % 5 === 0 && c !== "=") {
            b.box(mx, by - 0.27, mz, 0.9, 0.07, 0.35, [1.0, 0.92, 0.72], 1);
            if (x === 18 || x === 30 || x === 48 || x === 66)
              LT.push({
                x: mx,
                y: by - 0.6,
                z: mz,
                c: [1.0, 0.88, 0.68],
                k: 1.6,
                r: 12,
              });
          }
          if (!".TCABhae".includes(c)) drawProp(b, LT, d, c, x, z, by, g, CS);
        }
      }
    }

    // 2. Lambung kapal bawah air, haluan lancip, atap wheelhouse, 2 cerobong & radar
    const HULL_TOP = [0.2, 0.24, 0.3],
      HULL_BOT = [0.58, 0.14, 0.12],
      WH = [0.92, 0.93, 0.95];
    b.box(48, -1.1, 24, 78, 2.2, 39.2, HULL_BOT, 0);
    b.box(48, 0.15, 24, 78.2, 0.2, 39.5, WH, 0);
    b.box(8.5, 0.4, 24, 10, 5.2, 16, HULL_TOP, 0);
    b.box(3.2, 0.4, 24, 6.4, 5.2, 6.4, HULL_TOP, 0, Math.PI / 4);
    b.box(8.5, -1.1, 24, 9.6, 2.2, 15.4, HULL_BOT, 0);

    // Atap Anjungan Lt. 2 + Cerobong Asap + Tiang Radar
    b.box(78, 9.12, 24, 12.6, 0.24, 20.6, [0.85, 0.87, 0.9], 0);
    b.box(78, 10.6, 18.5, 3.0, 3.0, 2.6, [0.84, 0.22, 0.14], 0);
    b.box(78, 12.3, 18.5, 3.1, 0.55, 2.7, [0.14, 0.15, 0.17], 0);
    b.box(78, 10.6, 29.5, 3.0, 3.0, 2.6, [0.84, 0.22, 0.14], 0);
    b.box(78, 12.3, 29.5, 3.1, 0.55, 2.7, [0.14, 0.15, 0.17], 0);
    b.box(75, 12.2, 24, 0.4, 6.2, 0.4, WH, 0);
    b.box(75, 14.5, 24, 0.26, 0.28, 4.4, WH, 0);
    b.box(75, 15.4, 24, 0.28, 0.28, 0.28, [1.0, 0.18, 0.14], 1);

    // 3. Helipad (Site A di Main Deck y = 3.0 m, pusat x=41, z=17)
    const hx = 41,
      hz = 17,
      hy = 3.0,
      PW = 17.6,
      PD = 13.6;
    const YL = [0.98, 0.8, 0.14],
      GRN = [0.22, 1.0, 0.45];
    b.box(hx, hy + 0.02, hz - PD / 2 + 0.15, PW, 0.02, 0.28, YL, 0);
    b.box(hx, hy + 0.02, hz + PD / 2 - 0.15, PW, 0.02, 0.28, YL, 0);
    b.box(hx - PW / 2 + 0.15, hy + 0.02, hz, 0.28, 0.02, PD, YL, 0);
    b.box(hx + PW / 2 - 0.15, hy + 0.02, hz, 0.28, 0.02, PD, YL, 0);
    const rad = 4.6,
      segs = 16,
      segLen = (2 * Math.PI * rad) / segs + 0.08;
    for (let k = 0; k < segs; k++) {
      const a = (k / segs) * Math.PI * 2;
      b.box(
        hx + Math.cos(a) * rad,
        hy + 0.022,
        hz + Math.sin(a) * rad,
        0.36,
        0.02,
        segLen,
        YL,
        0,
        -a,
      );
    }
    b.box(hx - 1.7, hy + 0.025, hz, 0.72, 0.02, 4.8, [0.97, 0.97, 0.95], 0);
    b.box(hx + 1.7, hy + 0.025, hz, 0.72, 0.02, 4.8, [0.97, 0.97, 0.95], 0);
    b.box(hx, hy + 0.025, hz, 3.4, 0.02, 0.72, [0.97, 0.97, 0.95], 0);
    for (let k = -2; k <= 2; k++)
      for (const dz of [-PD / 2 + 0.2, PD / 2 - 0.2])
        b.box(hx + k * 3.8, hy + 0.08, hz + dz, 0.26, 0.12, 0.26, GRN, 1);
    for (const dx of [-PW / 2 + 0.2, PW / 2 - 0.2]) {
      b.box(hx + dx, hy + 0.08, hz, 0.26, 0.12, 0.26, GRN, 1);
      LT.push({ x: hx + dx, y: hy + 0.5, z: hz, c: GRN, k: 1.3, r: 6 });
    }
    // Jaring pengaman utara & tiang windsock
    b.box(
      hx,
      hy + 0.1,
      3.2,
      PW + 1.2,
      0.06,
      1.7,
      [0.35, 0.39, 0.44],
      2,
      0,
      -0.18,
    );
    const wx = hx - PW / 2 - 0.5,
      wz = 4.6;
    b.box(wx, hy + 1.5, wz, 0.1, 3.0, 0.1, WH, 0);
    for (let k = 0; k < 5; k++)
      b.box(
        wx + 0.25 + k * 0.24,
        hy + 2.85 - k * 0.04,
        wz,
        0.23,
        0.36 - k * 0.04,
        0.36 - k * 0.04,
        k % 2 ? WH : [1.0, 0.38, 0.08],
        0,
      );

    // 4. Papan Site A (Helipad y=3.0) & Site B (Lower Deck y=0.0)
    for (const [L, sx, sy, sz] of [
      ["A", 41, 3.0, 17],
      ["B", 46, 0.0, 26],
    ]) {
      b.box(sx, sy + 1.3, sz, 0.12, 2.6, 0.12, [0.2, 0.2, 0.2], 0);
      b.box(sx, sy + 2.35, sz, 1.1, 1.1, 0.1, [0.1, 0.1, 0.1], 0);
      PIX[L].forEach((row, ry) =>
        row.split("").forEach((p, rx) => {
          if (p === "1") {
            b.box(
              sx - 0.36 + rx * 0.18,
              sy + 2.71 - ry * 0.18,
              sz - 0.06,
              0.16,
              0.16,
              0.03,
              YL,
              1,
            );
            b.box(
              sx - 0.36 + rx * 0.18,
              sy + 2.71 - ry * 0.18,
              sz + 0.06,
              0.16,
              0.16,
              0.03,
              YL,
              1,
            );
          }
        }),
      );
    }

    // 5. Fallback laut datar bila pemain memilih Classic WebGL2
    if (isClassicGL) {
      b.box(46, WATER_Y - 0.1, 24, 420, 0.2, 420, [0.04, 0.24, 0.38], 0);
    }
  }

  function drawRadar(W, ctx, CS) {
    for (let z = 0; z < GH; z++) {
      for (let x = 0; x < GW; x++) {
        const c = MAIN_GRID[z][x],
          c2 = BRIDGE_GRID[z][x];
        ctx.fillStyle =
          c === "w"
            ? "rgba(14,56,98,0.85)"
            : c === "="
              ? "rgba(220,230,245,0.85)"
              : c === "#" || c === "O" || c2 === "#" || c2 === "O"
                ? "rgba(205,215,230,0.9)"
                : "12345".includes(c) || c === " "
                  ? "rgba(255,210,70,0.75)"
                  : c === "A"
                    ? "rgba(70,195,120,0.45)"
                    : c === "K" || c === "^"
                      ? "rgba(185,115,65,0.85)"
                      : PROP_BOX[c]
                        ? "rgba(145,125,95,0.7)"
                        : "rgba(32,42,56,0.75)";
        ctx.fillRect(x * 8, z * 8, 8, 8);
      }
    }
    ctx.fillStyle = "#ffd23f";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("A", (W.siteAC[0] / CS) * 8, (W.siteAC[1] / CS) * 8);
    ctx.fillStyle = "#ff8a47";
    ctx.fillText("B", (W.siteBC[0] / CS) * 8, (W.siteBC[1] / CS) * 8);
  }

  // Hujan & kilatan petir saat SHIP_WEATHER === "storm"
  function drawWeather(b, dt, cam, W, weatherOn) {
    W.stormFlash = Math.max(0, (W.stormFlash || 0) - dt * 2.4);
    if (!weatherOn || !W.theme) return;
    if (W.theme.lightning) {
      lightningT -= dt;
      if (lightningT <= 0) {
        lightningT = 4 + Math.random() * 7;
        W.stormFlash = 0.85;
      }
    }
    if (!W.theme.rain) return;
    if (!RAIN.length)
      for (let i = 0; i < 260; i++)
        RAIN.push([
          (Math.random() - 0.5) * 44,
          Math.random() * 18,
          (Math.random() - 0.5) * 44,
        ]);
    for (const r of RAIN) {
      r[1] -= dt * 24;
      r[0] -= dt * 4;
      if (r[1] < 0) {
        r[1] = 16 + Math.random() * 4;
        r[0] = (Math.random() - 0.5) * 44;
        r[2] = (Math.random() - 0.5) * 44;
      }
      b.box(
        cam[0] + r[0],
        Math.max(2.9, r[1]),
        cam[2] + r[2],
        0.03,
        0.55,
        0.03,
        [0.75, 0.86, 0.98],
        4,
      );
    }
  }

  // Shader lautan Three.js GLSL3 realistis (Gerstner Waves + Fresnel + Sun Specular + Hull Foam + Wake)
  function oceanShaders(TONE) {
    return {
      vs: `
in vec3 position;
uniform mat4 uVP; uniform float uTime, uLevel, uAmp, uSpd; uniform vec2 uCenter;
out vec3 vWorld; out vec3 vWaveN; out float vCrest;
void wave(vec2 p, vec2 d, float wl, float st, float sp, inout vec3 dp, inout vec3 tx, inout vec3 tz){
  float k = 6.2831853 / wl, s2 = st * uAmp, a = s2 / k;
  float ph = k * dot(d, p) + uTime * sp * uSpd;
  float c = cos(ph), s = sin(ph);
  dp.x += d.x * a * c; dp.y += a * s; dp.z += d.y * a * c;
  tx += vec3(-d.x*d.x*s2*s, d.x*s2*c, -d.x*d.y*s2*s);
  tz += vec3(-d.x*d.y*s2*s, d.y*s2*c, -d.y*d.y*s2*s);
}
void main(){
  vec2 wp = position.xz + uCenter;
  float dist = length(position.xz);
  float att = 1.0 - smoothstep(130.0, 620.0, dist);
  vec3 dp = vec3(wp.x, uLevel, wp.y);
  vec3 tx = vec3(1.0, 0.0, 0.0), tz = vec3(0.0, 0.0, 1.0);
  wave(wp, normalize(vec2( 0.85,  0.52)), 26.0, 0.14*att, 1.50, dp, tx, tz);
  wave(wp, normalize(vec2(-0.42,  0.91)), 15.5, 0.12*att, 2.00, dp, tx, tz);
  wave(wp, normalize(vec2( 0.25, -0.97)),  9.2, 0.09*att, 2.60, dp, tx, tz);
  wave(wp, normalize(vec2(-0.92, -0.38)),  5.4, 0.06*att, 3.10, dp, tx, tz);
  vWorld = dp;
  vWaveN = normalize(cross(tz, tx));
  vCrest = clamp((dp.y - uLevel) * 1.15, 0.0, 1.0);
  gl_Position = uVP * vec4(dp, 1.0);
}`,
      fs: `
precision highp float;
in vec3 vWorld; in vec3 vWaveN; in float vCrest;
uniform vec3 uCam, uLight, uLightCol, uHor, uZen, uFog;
uniform float uFogD, uBright, uTime; uniform vec4 uShipBox;
${TONE}
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
float fbm2(vec2 p){ return n2(p)*0.55 + n2(p*2.07+13.1)*0.3 + n2(p*4.13+7.4)*0.15; }
float sdBox2(vec2 p, vec2 b0, vec2 b1){ vec2 c=(b0+b1)*0.5, e=(b1-b0)*0.5, d=abs(p-c)-e; return length(max(d,0.0))+min(max(d.x,d.y),0.0); }
out vec4 o;
void main(){
  float dShip = sdBox2(vWorld.xz, uShipBox.xy + 1.6, uShipBox.zw - 1.6);
  if (dShip < 0.0) discard; // jaga Lower Deck tetap kering
  vec3 V = normalize(uCam - vWorld);
  float dist = length(uCam - vWorld);
  vec2 p1 = vWorld.xz*0.28 + vec2(uTime*0.32, uTime*0.18), p2 = vWorld.xz*0.62 + vec2(-uTime*0.24, uTime*0.41);
  float rFade = 1.0 - smoothstep(45.0, 320.0, dist);
  float h0 = fbm2(p1)+fbm2(p2)*0.5, hx = fbm2(p1+vec2(0.18,0))+fbm2(p2+vec2(0.18,0))*0.5, hz = fbm2(p1+vec2(0,0.18))+fbm2(p2+vec2(0,0.18))*0.5;
  vec3 N = normalize(vWaveN + vec3((h0-hx)*0.45*rFade, 0.0, (h0-hz)*0.45*rFade));
  float ndv = max(dot(N, V), 0.0), fres = 0.03 + 0.97*pow(1.0-ndv, 4.5);
  vec3 R = reflect(-V, N);
  vec3 skyRef = mix(uHor, uZen, pow(clamp(R.y, 0.0, 1.0), 0.55));
  float sss = pow(max(dot(V, -uLight + N*0.5), 0.0), 3.0) * (0.35 + vCrest*0.85);
  vec3 waterCol = mix(vec3(0.015,0.10,0.20), vec3(0.03,0.32,0.38), clamp(vCrest*0.65+sss*0.7, 0.0, 1.0));
  vec3 col = mix(waterCol, skyRef, clamp(fres*0.92, 0.0, 1.0));
  vec3 H = normalize(uLight + V);
  col += uLightCol * (pow(max(dot(N,H),0.0), 260.0)*2.5 + pow(max(dot(N,H),0.0), 36.0)*0.22) * (0.4 + 0.6*rFade);
  float fn = fbm2(vWorld.xz*0.55 - vec2(uTime*0.45, 0.0));
  float hullFoam = (1.0 - smoothstep(0.0, 4.2, abs(dShip))) * smoothstep(0.24, 0.72, fn + (1.0-smoothstep(0.0,1.4,abs(dShip)))*0.55);
  float sternX = vWorld.x - uShipBox.z;
  float wake = step(0.0, sternX)*(1.0-smoothstep(0.0,55.0,sternX))*(1.0-smoothstep(0.0,6.5+max(0.0,sternX)*0.22,abs(vWorld.z-24.0)))*smoothstep(0.35,0.78,fbm2(vWorld.xz*0.42-vec2(uTime*1.3,0.0)));
  float foam = clamp(hullFoam*0.95 + wake*0.65 + smoothstep(0.60,0.95,vCrest*fn*1.45)*rFade*0.55, 0.0, 1.0);
  col = mix(col, vec3(0.92,0.96,1.0)*(0.72+0.28*max(dot(N,uLight),0.0)), foam);
  float fogF = clamp(1.0 - exp(-pow(dist * uFogD, 1.35)), 0.0, 1.0);
  o = vec4(tone(mix(col, uFog, fogF)) * uBright, 1.0);
}`,
    };
  }

  return {
    register,
    registerMaterials,
    load,
    buildStatic,
    drawRadar,
    drawWeather,
    oceanShaders,
  };
})();
