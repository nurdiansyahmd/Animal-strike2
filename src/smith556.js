// Per-weapon builds, per-player XP and five named snapshots. A match uses the lobby-approved build.
const Smith556 = (() => {
  const K = Kit556,
    ids = new WeakMap(),
    computed = new WeakMap();
  let owner = "local",
    data = K.state(),
    xp = {},
    studio = null,
    sync = "Local",
    opening = false,
    rev = 0;
  function key() {
    return "animalStrike.gunsmith556." + owner;
  }
  function read() {
    let src = {};
    try {
      src = JSON.parse(localStorage.getItem(key()) || "{}") || {};
    } catch {}
    xp = K.reward(src.xp, null, 0, 0);
    data = K.state(src.data, xp);
  }
  function write() {
    try {
      localStorage.setItem(key(), JSON.stringify({ data, xp }));
    } catch {
      status("Storage unavailable");
    }
  }
  function status(t) {
    sync = t;
    studio?.status(t);
  }
  function publish() {
    write();
    if (Net.ws?.readyState === 1) {
      if (Cloud.on) status("Saving…");
      try {
        Net.ws.send(JSON.stringify({ t: "smith556", rev: ++rev, data }));
      } catch {
        status("Not synced");
      }
    } else status("Local");
  }
  function cloud(m) {
    let p = m.profile;
    if (!p) return;
    if (m.id) {
      owner = String(m.id);
      rev++;
      studio?.close();
    }
    xp = K.reward(p.wx556, null, 0, 0);
    if (m.id || m.gained === undefined) {
      data = K.state(p.smith556, xp);
      Object.assign(LOADOUT, data.carried);
      saveLoadout();
    }
    write();
    status("Cloud");
  }
  function local() {
    owner = "local";
    rev++;
    read();
    studio?.close();
    status("Local");
  }
  function config(a, w) {
    if (!a || !w || a.zombie || !ids.has(w)) return null;
    const k = ids.get(w);
    if (Net.online && !OnlineUI.local) {
      const id = a.isPlayer ? Net.myId : a.netId || Net.meta?.[a.id]?.netId;
      if (!id) return null;
      const room = Net.room;
      if (a._room556 !== room || a._id556 !== id) {
        a._room556 = room;
        a._id556 = id;
        a._peer556 = room?.players?.find((p) => p.id === id)?.guns556;
      }
      return a._peer556?.[k] || null;
    }
    return a.isPlayer ? data.active[k] || null : null;
  }
  function mods(a, w) {
    const cfg = config(a, w);
    if (!cfg) return null;
    if (!computed.has(cfg)) computed.set(cfg, K.stats(cfg));
    return computed.get(cfg);
  }
  function hit(a, k) {
    if (!a || !K.guns.includes(k)) return;
    const counts = a.wx556 || (a.wx556 = {});
    counts[k] = (counts[k] || 0) + 1;
  }
  function award(a, amount) {
    if (Cloud.on || owner !== "local") return;
    xp = K.reward(xp, a.wx556, a.kills, amount);
    write();
  }
  function change(op, index, obj) {
    if (G.state === "play" || Net.room?.state === "playing") return false;
    if ((op === "save" || op === "delete") && (!Number.isInteger(index) || index < 0 || index > 4)) return false;
    if (op === "equip" || op === "save") {
      const k = obj?.gun;
      if (!K.guns.includes(k) || !obj.mods || typeof obj.mods !== "object") return false;
      if (Object.keys(K.clean(k, obj.mods, K.level(xp[k]))).length !== Object.keys(obj.mods).length) return false;
      if (op === "equip") {
        const slot = K.types[k] === "pistol" ? "secondary" : "primary";
        data.active[k] = obj.mods;
        if(k==="ak17mk2")Renderer.primeVisual?.(k);
        data.carried[slot] = LOADOUT[slot] = k;
        saveLoadout();
      } else data.presets[index] = obj;
    } else if (op === "delete") data.presets[index] = null;
    else if (op === "legacy") delete data.active[obj.gun];
    else return false;
    data = K.state(data, xp);
    publish();
    return true;
  }
  async function open() {
    if (opening || studio?.active() || G.state === "play" || Net.room?.state === "playing") return;
    opening = true;
    try {
      const module = await import("./studio556.mjs?v=576");
      if (G.state === "play" || Net.room?.state === "playing") return;
      studio ??= module.create({
        K,
        w: WEAPONS,
        build: Arms555.build,
        litSegment: Arms555.litSegment,
        get vapor576() { return S.frost576 !== false; },
        play: (name) => {
          Snd.init();
          Snd.play(name);
        },
        change,
        get data() {
          return data;
        },
        get xp() {
          return xp;
        },
        get sync() {
          return sync;
        },
      });
      studio.open(K.guns.includes(LOADOUT.primary) ? LOADOUT.primary : "ak17");
    } catch (e) {
      console.error("Gunsmith", e);
      UI.toast("Gunsmith unavailable. Check WebGL 2 and reload.");
    } finally {
      opening = false;
    }
  }
  function init() {
    for (const k of K.guns) if (WEAPONS[k]) ids.set(WEAPONS[k], k);
    read();
  }
  function buttons() {
    for (const nav of document.querySelectorAll(".pb-nav")) {
      const anchor = nav.querySelector("[data-lknav]") || nav.lastElementChild;
      if (!anchor || nav.querySelector(".smith556")) continue;
      const b = document.createElement("button");
      b.className = "smith556";
      b.innerHTML = "<b>⚙</b>Gunsmith";
      b.onclick = open;
      nav.insertBefore(b, anchor);
    }
    window.addEventListener(
      "keydown",
      (e) => {
        if (studio?.active()) {
          studio.key(e);
          e.stopImmediatePropagation();
          return;
        }
        if (
          e.code === "KeyI" &&
          !e.repeat &&
          !Chat.open &&
          G.state === "play" &&
          !G.paused &&
          !e.target?.matches?.("input,textarea,[contenteditable=true]")
        )
          Arms555.inspect(G.player);
      },
      true,
    );
  }
  return {
    active: () => !!studio?.active(),
    init,
    buttons,
    open,
    mods,
    config,
    cloud,
    local,
    award,
    hit,
    change,
    close: () => studio?.close(),
    get data() {
      return data;
    },
    get xp() {
      return xp;
    },
    ack: (m) => {
      if (m.rev === rev) status(m.ok ? (Cloud.on ? "Cloud" : "Local") : "Not synced");
    },
    reset() {
      xp = {};
      data = K.state();
      write();
    },
    hello: () => (owner === "local" ? data.active : {}),
  };
})();
