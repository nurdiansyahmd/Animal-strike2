"use strict";
// In-memory room continuity. The relay owns membership, epochs and leases.
// Only a client with a recent game state is eligible for a live handoff.
const crypto = require("node:crypto");
const clamp = (v, max) => Math.max(0, Math.min(max, Number(v) || 0));
const GRACE = 30000, COOLDOWN = 20000;
function network({clients, rooms, send, broadcast, leave, now = Date.now}) {
  const connected = p => !!p && !p.away && p.ws.open;
  const members = r => Array.from(r.players, id => clients.get(id)).filter(connected);
  function cost(p, t) {
    const h = p.health;
    if (!h || t - h.at > 5500) return 3000;
    return h.ping + 2 * h.jitter + Math.max(0, 50 - h.fps) * 4 +
      Math.min(400, h.queue / 768) + 60 * h.freezes +
      (h.hidden ? 1000 : 0) + (h.afk ? 350 : 0) + Math.min(150, (p.drops || 0) * 35);
  }
  function best(r, skip, strict = false) {
    const t = now();
    return members(r).filter(p => p.id !== skip &&
      (!strict || (p.health && !p.health.hidden && !p.health.afk &&
        t - p.health.at < 4000 && p.syncEpoch === r.epoch && t - p.synced < 6500)))
      .sort((a,b) => cost(a,t)-cost(b,t) || (a.id === r.ownerId ? -1 : b.id === r.ownerId ? 1 : a.id-b.id))[0];
  }
  function epoch(r) {
    r.epoch++;
    r.lastFrame = r.hostSince = now();
    r.slowSince = r.lastNotice = 0;
    r.launching = 0;
    for (const id of r.players) {
      const p = clients.get(id);
      p.aiTick = null;
      p.needsFull = false;
    }
  }
  function elect(r, id) {
    if (!id || r.hostId === id) return false;
    r.hostId = id;
    if(r.state==="playing") r.hasFrame=false;
    epoch(r);
    return true;
  }
  function owner(r) {
    if (r.players.has(r.ownerId)) return;
    r.ownerId = (best(r) || clients.get(r.players.values().next().value))?.id;
  }
  function replace(r, id) {
    owner(r);
    if (r.hostId !== id) return false;
    const next = (r.state === "playing" && best(r,id,true)) || best(r,id);
    if (next) return elect(r,next.id);
    if (!r.players.has(id)) return elect(r,r.ownerId);
    return false;
  }
  function join(p) {
    p.afk = false;
    p.health = null;
    p.syncEpoch = null;
    p.needsFull = false;
    if (!p.v518) return;
    p.ticket = crypto.randomBytes(32).toString("base64url");
    send(p,{t:"lease", ticket:p.ticket, code:p.room, id:p.id});
  }
  function forget(p) {
    p.ticket = null;
    p.needsFull = false;
    if (p.away) clients.delete(p.id);
    p.away = 0;
  }
  function drop(p) {
    const r = rooms.get(p.room);
    if (!r || !p.ticket) {
      leave(p);
      clients.delete(p.id);
      return;
    }
    p.away = now()+GRACE;
    p.drops = (p.drops || 0)+1;
    const hostChanged = replace(r,p.id);
    broadcast(r,{suspended:p.id, hostChanged, reason:"disconnect"});
  }
  // A ticket is private to a room slot, expires with it, and is never sent to peers.
  // Rebind the same client object so its profile and match join time survive.
  function resume(temp, ws, m) {
    const p = clients.get(m.id), r = rooms.get(m.code);
    if (temp.room || temp.named || temp.authBusy || temp.pid || !p || temp === p ||
        !p.ticket || p.ticket !== m.ticket || !r || !r.players.has(p.id) ||
        p.room !== r.code || (p.away && p.away <= now())) {
      send(temp,{t:"resumeFailed"});
      return temp;
    }
    clients.delete(temp.id);
    const old = p.ws;
    p.ws = ws;
    p.away = 0;
    p.ready = false;
    p.needsFull = false;
    p.afk = false;
    p.health = null;
    p.syncEpoch = null;
    if (old.open) old.close(1000);
    let changed = false;
    if (!connected(clients.get(r.hostId))) changed = elect(r,p.id);
    if (!changed && r.hostId === p.id) epoch(r);
    send(p,{t:"resumed",id:p.id,code:r.code});
    broadcast(r,{resumed:p.id,hostChanged:changed,reason:"resume"});
    if (r.ended && r.finalState) send(p,{t:"finished518",epoch:r.epoch,frame:r.finalState});
    return p;
  }
  function start(p,r) {
    if (!r || p.id !== r.ownerId || r.state !== "lobby" || r.launching > now()) return;
    if (members(r).length !== r.players.size) {
      send(p,{t:"error",msg:"A player is reconnecting. Wait or remove their slot."});
      return;
    }
    const next = best(r);
    if (!next) return;
    const hostChanged = elect(r,next.id);
    if (!hostChanged) epoch(r);
    r.launching = now()+6500;
    r.hasFrame = false;
    r.ended = false;
    broadcast(r,{hostChanged, reason:"selection"});
    send(next,{t:"launch",epoch:r.epoch});
  }
  function state(r) {
    r.launching = 0;
    r.ended = false;
    r.finalState = null;
    r.lastFrame = r.hostSince = now();
    if (r.state === "lobby") {
      const o = clients.get(r.ownerId);
      if (connected(o)) elect(r,o.id);
    }
  }
  function metrics(p,r,m) {
    if (!r) return;
    const t = now(), prev = p.health;
    if (prev && t - prev.at < 400) return;
    const afk = !!m.afk;
    const smooth = (key,v) => prev ? prev[key]*0.65 + v*0.35 : v;
    p.health = {
      at:t, ping:smooth("ping",clamp(m.ping,2000)||100),
      fps:smooth("fps",clamp(m.fps,300)), jitter:smooth("jitter",clamp(m.jitter,800)),
      queue:clamp(m.queue,4194304), hidden:!!m.hidden, afk, freezes:clamp(m.freezes,10)
    };
    if (m.synced && m.epoch === r.epoch && r.state === "playing") {
      p.syncEpoch = r.epoch;
      p.synced = t;
    }
    if (afk !== p.afk) {
      p.afk = afk;
      broadcast(r,{idle:p.id});
    }
    const host = clients.get(r.hostId);
    send(p,{t:"link",epoch:r.epoch,fps:host?.health ? Math.round(host.health.fps) : null,
      gap:r.state==="playing" ? Math.max(0,t-r.lastFrame) : 0});
  }
  function tick() {
    const t = now();
    for (const p of clients.values()) {
      if (p.away && p.away <= t) {
        leave(p);
        clients.delete(p.id);
      }
    }
    for (const r of rooms.values()) {
      if (r.launching && t >= r.launching) {
        r.launching=0;
        const o=clients.get(r.ownerId);
        if (connected(o)) {
          const hostChanged=elect(r,o.id);
          broadcast(r,{hostChanged,reason:"start-timeout"});
          send(o,{t:"error",msg:"Host did not start. Please try again."});
        }
      }
      // Return the room even if the last host closed the results screen by
      // closing their tab. Never re-simulate or resubmit a completed match.
      if (r.ended && t - r.endedAt > 12000) {
        r.state="lobby";
        state(r);
        broadcast(r,{reason:"finished"});
      }
      if (r.state !== "playing" || r.ended) continue;
      const p = clients.get(r.hostId), h=p?.health;
      const gap=t-r.lastFrame;
      const stalled=gap>3500;
      if (r.v518 && stalled && !r.hasFrame && gap>=10000 && members(r).length) {
        r.state="lobby";
        state(r);
        broadcast(r,{reason:"no-start"});
        for(const player of members(r)) send(player,{t:"error",msg:"Host could not load the match. Start again."});
        continue;
      }
      const weak=h && t-h.at<4500 && (h.fps<18 || h.jitter>140 || h.ping>380 ||
        h.queue>262144 || h.freezes>=3 || h.hidden || h.afk);
      if (!weak && gap<1200) {r.slowSince=0; continue;}
      if (!r.slowSince) r.slowSince=t;
      if ((gap>=1500 || t-r.slowSince>=3000) && (!r.lastNotice || t-r.lastNotice>15000)) {
        r.lastNotice=t;
        for (const peer of members(r)) send(peer,{t:"netWarning",gap:gap>=1200});
      }
      if (!stalled && (t-r.slowSince<8000 || t-r.hostSince<COOLDOWN)) continue;
      const next=best(r,r.hostId,true);
      if (!next || (!stalled && cost(next,t)+25 >= cost(p,t))) continue;
      elect(r,next.id);
      broadcast(r,{hostChanged:true,reason:stalled?"no-updates":"performance"});
    }
  }
  return {join,forget,drop,resume,start,state,metrics,tick,replace,connected};
}
module.exports={network, GRACE, COOLDOWN};
