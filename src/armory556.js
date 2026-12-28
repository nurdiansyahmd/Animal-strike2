// Shared by the server, the game and the range. Never accept client-provided multipliers.
const Kit556 = (() => {
  const groups = {
    ar: "ak17 m4a1 m4a1s scarh famas galil sg553 aug",
    smg: "mp5 p90 mac10 mp9 mp7 ump45 bizon",
    mg: "pkm mg42 m249 negev",
    sniper: "ssg08 svd awm scar20 g3sg1",
    shotgun: "autoshotgun dbarrel shotgun sawedoff mag7",
    pistol: "usp fiveseven glock18 dualberettas tec9 deagle r8 p2000 p250 cz75",
  };
  const types = Object.fromEntries(
    Object.entries(groups).flatMap(([c, ids]) => ids.split(" ").map((k) => [k, c])),
  );
  // "ak17" is the historical AK-47 save key. Append to preserve existing catalog seeds.
  types.ak17mk2 = "ar";
  const guns = Object.keys(types);
  const slots = {
    optic: [
      ["dot", "Red dot", 1, { ads: 1.02 }, 1],
      ["reflex", "Reflex", 2, { ads: 0.98 }, 1],
      ["holo", "Holographic", 4, { ads: 1.04 }, 1],
      ["acog", "Prism 4×", 7, { ads: 1.12, speed: 0.98 }, 4],
      ["scope", "Precision 8×", 10, { ads: 1.18, speed: 0.95 }, 8],
      ["variable", "Variable 1–6×", 12, { ads: 1.15, speed: 0.97 }, 6],
    ],
    muzzle: [
      ["brake", "Compensator", 1, { recoil: 0.88, ads: 1.05 }],
      ["flash", "Flash hider", 3, { recoil: 0.96, equip: 1.03 }],
      ["sil", "Suppressor", 6, { range: 0.92, ads: 1.07, acc: 0.96 }],
    ],
    barrel: [
      ["short", "Short barrel", 1, { range: 0.85, speed: 1.04, ads: 0.92, acc: 1.08 }],
      ["long", "Extended", 3, { range: 1.15, speed: 0.96, acc: 0.94, ads: 1.06 }],
    ],
    under: [
      ["vertical", "Vertical grip", 1, { recoil: 0.89, ads: 1.06 }],
      ["angle", "Angled grip", 3, { ads: 0.93, recoil: 1.04 }],
      ["tac", "Tactical grip", 8, { hip: 0.83, speed: 0.97 }],
    ],
    mag: [
      ["fast", "Fast magazine", 1, { reload: 0.82, mag: 0.91 }],
      ["ext", "Extended", 5, { mag: 1.3, reload: 1.15, speed: 0.96 }],
    ],
    stock: [
      ["light", "Lightweight", 1, { speed: 1.035, recoil: 1.11 }],
      ["tac", "Tactical", 4, { acc: 0.955, equip: 1.1 }],
      ["heavy", "Heavy", 8, { recoil: 0.84, speed: 0.95, ads: 1.08 }],
    ],
    grip: [
      ["rubber", "Rubberized", 1, { recoil: 0.94, equip: 1.05 }],
      ["stip", "Stippled", 3, { ads: 0.94, hip: 1.05 }],
      ["grain", "Granulated", 6, { acc: 0.945, speed: 0.97 }],
    ],
    laser: [
      ["red", "Red laser", 1, { hip: 0.86 }],
      ["green", "Green laser", 5, { hip: 0.82, ads: 1.03 }],
    ],
    light: [
      ["lamp", "Standard light", 1, { equip: 1.03 }],
      ["tac", "Tactical light", 4, { equip: 1.05, speed: 0.99 }],
    ],
    cosmetic: [
      ["tag", "Dog tag", 1],
      ["sticker", "Strike decal", 3],
      ["counter", "Kill counter", 9],
      ["polar", "Polar skin", 15],
      ["gold", "Mastery gold", 30],
    ],
  };
  slots.optic.push(
    ["prism", "Vanguard Prism 3.5×", 1, { ads: 1.1, speed: 0.985 }, 3.5],
    ["flip", "Hybrid Flip 1× / 4×", 1, { ads: 1.15, speed: 0.97 }, 4],
    ["longscope", "High-Power 6–10×", 1, { ads: 1.22, speed: 0.95 }, 6],
  );
  // The player and the preview use separate zoom state for every adjustable optic.
  function power(id, value) {
    if (id === "flip") return value === 1 ? 1 : 4;
    const min = id === "longscope" ? 6 : 1;
    const max = id === "longscope" ? 10 : 6;
    return Math.min(max, Math.max(min, Math.round(value || (min === 6 ? 6 : 3))));
  }
  function scrollPower(id, value, delta) {
    if (id === "flip" && delta) return delta > 0 ? 1 : 4;
    return power(id, Math.max(1, power(id, value) - Math.sign(delta)));
  }
  slots.under.push(["beam", "Tac-Laser Module", 1, { hip: 0.84, equip: 1.03 }]);
  slots.mag.push(["drum", "50-Round Drum", 1, { mag: 50 / 30, reload: 1.27, speed: 0.92, ads: 1.09 }]);
  // Finishes are just approved IDs in the existing cosmetic slot. No stat modifiers.
  const skins = {
    core: {name:"Ancient Core", tint:0x27ede3, edge:0xd99f55, light:[.18,1,.93], shell:[.067,.095,.135]},
    ember:{name:"Ember Core", tint:0xff612c, edge:0xffb46a, light:[1,.32,.067], shell:[.14,.075,.085]},
    glacial:{name:"Glacial Rift",frost:true,tint:0x84eaff,edge:0xeaffff,light:[.31,.81,1],shell:[.69,.82,.9]},
    astral:{name:"Astral Core", tint:0xb188ff, edge:0xb8d5ff, light:[.68,.43,1], shell:[.097,.08,.18]}
  };
  for (const [id,v] of Object.entries(skins)) slots.cosmetic.push([id,v.name,1]);
  const platform = {
    cosmetic:Object.fromEntries(Object.entries(skins).map(([id,v])=>[id,v.name])),
    optic: { dot: "V-100 Micro Red Dot", holo: "Apex Holo Sight", prism: "Vanguard Prism 3.5×", flip: "Hybrid Flip 1× / 4×", longscope: "High-Power 6–10×" },
    muzzle: { sil: "Hex Suppressor", brake: "Heavy Compensator", flash: "Energy Flash Hider" },
    under: { angle: "Angled Foregrip", vertical: "Vertical Stubby Grip", beam: "Tac-Laser Module" },
    mag: { fast: "Fast Reload Mag", ext: "Extended Energy Mag", drum: "50-Round Drum" },
    stock: { light: "Lightweight Skeleton", heavy: "Heavy Recoil Stock", tac: "Folding CQB Stock" },
  };
  const catalog = Object.fromEntries(
    Object.entries(platform).map(([s, labels]) => [
      s,
      Object.entries(labels).map(([id, name]) => [
        id,
        name,
        1,
        ...slots[s].find((v) => v[0] === id).slice(3),
      ]),
    ]),
  );
  const options = (k, s) => (k === "ak17mk2" ? catalog[s] || [] : slots[s]);
  const keys = Object.keys(slots),
    level = (x) => Math.min(30, 1 + Math.floor(Math.max(0, +x || 0) / 100));
  function allowed(k, s, v) {
    const c = types[k];
    if (!guns.includes(k)) return false;
    if (k === "ak17mk2") return options(k, s).some((row) => row[0] === v);
    if (Object.hasOwn(skins,v)) return false;
    if (["prism", "flip", "longscope", "drum", "beam"].includes(v)) return false;
    if (s === "optic")
      return c === "sniper"
        ? ["scope", "variable", "acog"].includes(v)
        : v === "scope"
          ? false
          : v === "acog" || v === "variable"
            ? ["ar", "mg"].includes(c)
            : k !== "dualberettas";
    if (s === "under" || s === "stock")
      return c !== "pistol" && !["p90", "famas", "aug", "sawedoff"].includes(k);
    if (s === "mag") return !["r8", "dbarrel", "sawedoff", "shotgun", "autoshotgun", "mag7"].includes(k);
    if (s === "muzzle") return !(["usp", "mp5", "m4a1s"].includes(k) || (c === "shotgun" && v === "sil"));
    if (s === "barrel") return k !== "r8" && k !== "dbarrel";
    return keys.includes(s);
  }
  function clean(k, raw, lv = 30) {
    let out = {};
    for (const slot of keys) {
      const opt = options(k, slot).find((o) => o[0] === raw?.[slot]);
      if (opt && opt[2] <= lv && allowed(k, slot, opt[0])) out[slot] = opt[0];
    }
    return out;
  }
  function state(raw, xp = null) {
    const active = {},
      presets = [];
    const cfg = (k, x) => clean(k, x, xp ? level(xp[k]) : 30);
    for (const k of guns)
      if (raw?.active?.[k] && typeof raw.active[k] === "object") active[k] = cfg(k, raw.active[k]);
    for (let i = 0; i < 5; i++) {
      const p = raw?.presets?.[i],
        k = p?.gun;
      presets.push(
        guns.includes(k)
          ? {
              gun: k,
              name: String(p.name || "Kit " + (i + 1))
                .replace(/[<>&"'\x00-\x1f]/g, "")
                .slice(0, 24),
              mods: cfg(k, p.mods),
            }
          : null,
      );
    }
    const carried = {};
    for (const s of ["primary", "secondary"]) {
      let k = raw?.carried?.[s];
      if (guns.includes(k) && (types[k] === "pistol") === (s === "secondary")) carried[s] = k;
    }
    return { active, presets, carried };
  }
  const stock = {
    acc: 1,
    ads: 1,
    recoil: 1,
    range: 1,
    mag: 1,
    reload: 1,
    speed: 1,
    hip: 1,
    equip: 1,
    pen: 0,
    bipod: 0,
    dmg: 1,
    rof: 1,
  };
  function stats(cfg) {
    const m = { ...stock };
    for (const slot of keys) {
      const o = slots[slot].find((o) => o[0] === cfg?.[slot]);
      if (!o) continue;
      for (const [name, v] of Object.entries(o[3] || {})) m[name] *= v;
    }
    m.recoil = Math.max(0.69, m.recoil);
    m.speed = Math.min(1.06, m.speed);
    return m;
  }
  // Credit at most the verified match XP, limited by total kills in the submitted match.
  function reward(old, counts, kills, budget) {
    const out = {};
    let rest = Math.min(256, Math.max(0, kills | 0));
    const unit = Math.min(25, Math.floor(Math.max(0, budget | 0) / Math.max(1, rest)));
    for (const k of guns) {
      const base = Math.min(2900, Math.max(0, old?.[k] | 0)),
        inc = Math.min(rest, Math.max(0, counts?.[k] | 0));
      rest -= inc;
      if (base || inc) out[k] = Math.min(2900, base + inc * unit);
    }
    return out;
  }
  const ease = (a,b,t) => {
    const x=Math.min(1,Math.max(0,(t-a)/(b-a)));
    return x*x*(3-2*x);
  };
  // Normalized reload time, shared by the preview, first person and compressed peer poses.
  function motion(t, dry, mag, kick=0) {
    const heavy=mag==="drum", fast=mag==="fast", long=mag==="ext";
    const leave=fast?.105:.14, out=heavy?.44:fast?.33:.39;
    const seat=(dry?.728:.785)+(heavy?.025:fast?-.05:0);
    const contact=ease(0,leave,t)*(1-ease(seat,seat+.14,t));
    const take=ease(leave,out,t)*(1-ease(out+.065,seat,t));
    const swap=ease(out-.06,out+.085,t);
    const pull=dry?ease(seat-.01,.855,t)*(1-ease(.9,.997,t)):0;
    const slide=dry?ease(.827,.89,t)*(1-ease(.89,.943,t)):0;
    const snap=ease(seat-.044,seat,t)*(1-ease(seat,seat+.05,t));
    const fire=t?0:ease(0,.86,kick);
    return {contact,take,pull,snap,swap,release:leave+(out-leave)*.57,
      x:-(.024+.056*swap+(heavy?.022:0))*take,
      y:-(heavy?.285:long?.314:fast?.244:.268)*take+.002*snap,
      z:take*(.019-.062*swap), roll:-take*(heavy?.12:.21),
      tilt:take*(fast?.11:.24)*(1-1.65*swap),
      bolt:.065*slide+.052*fire,trigger:.008*fire};
  }
  return { skins, motion, ease, power, scrollPower, types, guns, keys, slots, options, allowed, level, clean, state, stats, reward };
})();
if (typeof module !== "undefined" && module.exports) module.exports = Kit556;
