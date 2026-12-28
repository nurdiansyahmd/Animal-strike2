// Node-only regression suite. No connection to Render or Supabase.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";
import { game } from "./harness.mjs";
import lib from "../net518.cjs";

function checkManager() {
  let time=100000;
  const clients=new Map(), rooms=new Map(), messages=[];
  const r={code:"TEST",hostId:1,ownerId:1,epoch:0,state:"lobby",players:new Set([1,2,3])};
  rooms.set(r.code,r);
  const fake=id=>({id,ws:{open:true,close(){this.open=false;}},v518:true,room:r.code,joinedAt:time});
  const mgr=lib.network({clients,rooms,send:(p,m)=>messages.push([p.id,m]),
    broadcast:(room,e)=>messages.push([room.hostId,e]),now:()=>time,
    leave:p=>{r.players.delete(p.id);mgr.forget(p);mgr.replace(r,p.id);}});
  const a=fake(1),b=fake(2),c=fake(3);
  for(const p of [a,b,c]) {clients.set(p.id,p);mgr.join(p);}
  function metrics(p,fields={}) {
    mgr.metrics(p,r,{fps:60,ping:40,jitter:5,queue:0,synced:true,epoch:r.epoch,...fields});
  }
  metrics(a,{fps:15,ping:150}); metrics(b); metrics(c,{afk:true});
  mgr.start(c,r); assert.equal(r.hostId,1);
  mgr.start(a,r); assert.equal(r.hostId,2); assert.equal(r.ownerId,1);
  r.state="playing";mgr.state(r);
  for(let i=0;i<24;i++) {
    time+=1000; r.lastFrame=time;
    metrics(a);metrics(b,{fps:8,ping:460});metrics(c,{afk:true});
    mgr.tick();
    if(i<19) assert.equal(r.hostId,2);
  }
  assert.equal(r.hostId,1);
  assert(messages.some(([,m])=>m.t==="netWarning"));
  time+=4000;
  metrics(c,{afk:false});mgr.tick();
  assert.equal(r.hostId,3); // A stopped sending, B now has stale samples.
  const before=c.joinedAt, token=c.ticket;
  c.ws.open=false;mgr.drop(c);
  assert.equal(r.players.size,3);
  const temp={...fake(4),room:null};
  clients.set(4,temp);
  const req={code:r.code,id:3,ticket:"unrelated"};
  assert.equal(mgr.resume(temp,temp.ws,req),temp);
  time+=29999;
  assert.equal(mgr.resume(temp,temp.ws,{...req,ticket:token}),c);
  assert.equal(c.joinedAt,before);assert.equal(clients.size,3);
  c.ws.open=false;mgr.drop(c);
  time+=30001;mgr.tick();
  assert(!clients.has(3));assert(!r.players.has(3));assert(!c.ticket);
  console.log("Selection, warnings, cooldown, stalled host, AFK, valid/invalid resume and 30s expiry OK");
}

function checkCodec() {
  const g=game(), L=g.run("Link518");
  const snap=(x=0) => ({t:2,a:Array.from({length:10},(_,i)=>[i,x+i,...Array(33).fill(0)]),
    m:{sc:[2,5]},rk:[],e:[]});
  const encode=(s)=>JSON.parse(JSON.stringify(L.encode(s)));
  const full=encode(snap());
  assert(full.a);assert(L.decode(full));
  g.advance(50);
  const delta=encode(snap(1));
  assert(!delta.a);assert(delta.ch);
  const ratio=JSON.stringify(delta).length/JSON.stringify(full).length;
  assert(ratio<0.65);
  assert.deepEqual(L.decode(delta).a,snap(1).a);
  assert.equal(L.decode(delta),null);
  encode(snap(2));
  assert.equal(L.decode(encode(snap(3))),null);
  assert.equal(L.repairs,1);
  g.advance(1001);
  const restored=encode(snap(4));
  assert(restored.a);assert.deepEqual(L.decode(restored).a,snap(4).a);
  const changed=snap(); changed.a.pop();assert(encode(changed).a);
  let time=0;
  for(let i=0;i<140;i++){g.advance(50);L.arrival(time+=.05);}
  assert(L.buffer>=60 && L.buffer<=80);
  const stable=L.buffer;
  for(let i=0;i<12;i++){g.advance(i%2 ? 15:230);L.arrival(time+=.05);}
  assert(L.buffer>stable+30 && L.buffer<=200);
  assert.equal(L.interval(150000),.1);
  g.advance(3000);assert.equal(L.interval(0),1/15);
  g.advance(3000);assert.equal(L.interval(0),.05);
  console.log("Delta codec, missing baseline resync, interpolation and 10/15/20 Hz OK. Synthetic frame size",Math.round(ratio*100)+"% of full.");
}

async function checkSockets() {
  if(!globalThis.WebSocket) {
    console.log("Live WebSocket test requires Node with built-in WebSocket. Run on Node 22+.");
    return;
  }
  const listener=createServer();
  await new Promise(resolve=>listener.listen(0,"127.0.0.1",resolve));
  const port=listener.address().port;
  await new Promise(resolve=>listener.close(resolve));
  const url="ws://127.0.0.1:"+port+"/ws";
  const server=spawn(process.execPath,["server.js"],{
    cwd:new URL("../",import.meta.url),env:{PATH:process.env.PATH,PORT:String(port),ANIMALSTRIKE_AI:process.env.CHECK_AI520==="1"?"1":"0"},
    stdio:["ignore","pipe","inherit"]
  });
  const instances=[];
  async function until(fn,what) {
    for(let i=0;i<240;i++) {
      if(fn())return;
      await sleep(10);
    }
    for(const g of instances)console.log(g.run("JSON.stringify({id:Net.myId,host:Net.room?.hostId,state:G.state,sync:Link518.syncWait,rx:Link518.received,seq:Link518.seq,retries:Link518.reconnects,online:Net.online,players:Net.room?.players?.length})"));
    throw Error("Timed out: "+what);
  }
  async function client(name) {
    const g=game();
    instances.push(g);
    Object.assign(g.ctx,{WebSocket,url,name});
    g.run("Net.name=name;OnlineUI.build();");
    g.run(`
      const reports=[];
      const forward=Net.send.bind(Net);
      Net.send=function(packet) {
        forward(packet);
        if (packet.t==="result") {
          assert.equal(packet.epoch,Net.room.epoch);
          assert(Net.isHost);
          assert.equal(new Set(packet.rows.map(row=>row[0])).size,packet.rows.length);
          reports.push(packet);
        }
      };
    `);
    await g.run("Net.connect(url)");
    return g;
  }
  const id=g=>g.run("Net.myId");
  const tick=(g,n=4)=>{
    for(let i=0;i<n;i++) {g.advance(17);g.run("frame(clock)");}
  };
  const players=g=>g.run("Net.room?.players.length");
  const ready=g=>g.run("G.state==='play' && G.player!=null && !Link518.syncWait");
  try {
    let started=false;server.stdout.on("data",()=>{started=true});
    await until(()=>started,"server startup");
    const a=await client("Alice"), b=await client("Budi");
    a.run('Net.send({t:"create",pub:false,mode:"tdm",map:7,bots:false,pw:"test",smart520:false,difficulty:"easy",weather522:"storm",time522:"night",seed522:-1})');
    await until(()=>players(a)===1,"room");
    assert(a.run('mapModeOk(Net.room.map, "tdm")'), "retired map on create must resolve to a playable arena");
    a.run('Net.send({t:"cfg",map:0})');
    await until(()=>a.run("Net.room.map===0"),"choose Dust Farm");
    a.run('Net.send({t:"cfg",map:14})');
    await until(()=>a.run("Net.room.map===14"),"choose Mirage Relay");
    a.run('Net.send({t:"cfg",map:0})');
    await until(()=>a.run("Net.room.map===0"),"restore Dust Farm");
    a.run('for (const map of [7,9,10,13]) Net.send({t:"cfg",map})');
    b.ctx.roomCode=a.run("Net.room.code");
    b.run('Net.send({t:"join",code:roomCode,pw:"test"})');
    await until(()=>players(a)===2 && players(b)===2,"two clients");
    a.run('Net.send({t:"smith556",rev:1,data:{active:{ak17:{optic:"dot",muzzle:"brake",dmg:9000},ak17mk2:{mag:"drum",optic:"prism",under:"beam",cosmetic:"glacial",laser:"green",dmg:999}}}})');
    await until(()=>b.run('Net.room.players.some(p=>p.guns556?.ak17?.optic==="dot")'),"Gunsmith broadcast");
    assert(b.run('Net.room.players.every(p=>!p.guns556?.ak17?.dmg)'));
    assert(b.run('Net.room.players.some(p=>p.guns556?.ak17mk2?.mag==="drum"&&p.guns556.ak17mk2.optic==="prism"&&p.guns556.ak17mk2.under==="beam"&&p.guns556.ak17mk2.cosmetic==="glacial"&&!p.guns556.ak17mk2.laser&&!p.guns556.ak17mk2.dmg)'));
    a.run('Net.send({t:"smith556",rev:2,data:{active:{}}})');
    await until(()=>b.run('Net.room.players.every(p=>!p.guns556?.ak17)'),"clear Gunsmith");
    a.run('OnlineUI.setAnimal("crocodile")');
    await until(()=>b.run('Net.room.players.some(p=>p.animal==="crocodile")'),"crocodile in lobby");
    assert.equal(b.run("Net.room.pw"),undefined);
    for(const g of [a,b])assert.equal(g.run("Net.room.map"),0,"invalid room map accepted");
    assert(b.run("!Bot520.enabled() && Bot520.level()==='easy'"));
    b.run('Net.send({t:"cfg",smart520:true,difficulty:"hard",weather522:"snow",time522:"morning"}); S.difficulty="hard";S.adapt520=true');
    await sleep(60);
    assert(b.run("!Bot520.enabled() && Bot520.level()==='easy' && !Bot520.adaptive()"));
    a.run('Net.send({t:"cfg",difficulty:"auto",smart520:1,kl:40,weather522:"bad",time522:["day"]})');
    await sleep(50);
    assert(a.run("!Bot520.enabled() && Bot520.level()==='easy'"));
    const climateSeed=a.run("Net.room.seed522");
    assert(Number.isInteger(climateSeed)&&climateSeed>0);
    for(const g of [a,b]){
      assert.equal(g.run("Net.room.seed522"),climateSeed);
      assert(g.run('Net.room.weather522==="storm" && Net.room.time522==="night"'));
    }
    a.run('Net.send({t:"cfg",weather522:"rain",time522:"sunset"})');
    await until(()=>b.run('Net.room.weather522==="rain" && Net.room.time522==="sunset"'),"owner sets weather");
    a.run("Net.ping=190;G.fps=26;Link518.pulse()");
    b.run("Net.ping=20;G.fps=90;Link518.pulse()");
    await until(()=>a.run("Link518.hostFPS!==null") && b.run("Link518.hostRTT!==null"),"network probes");
    a.run("Net.hostStart()");
    await until(()=>ready(a)&&ready(b),"normal start");
    assert(a.run('G.player.animal==="crocodile"'));
    assert(b.run('G.actors.some(p=>p.netId!==Net.myId&&p.animal==="crocodile")'));
    a.run('Net.send({t:"cfg",weather522:"clear",time522:"morning"})');
    assert.equal(a.run("Net.isOwner && !Net.isHost"),true);
    assert.equal(b.run("Net.isHost && !Net.isOwner"),true);
    assert.equal(b.run("Net.room.pw"),undefined);
    for(const g of [a,b])assert.equal(g.run("Net.room.map"),0,"invalid room map accepted");
    assert(b.run("!Bot520.enabled() && Bot520.level()==='easy' && !Bot520.adaptive()"));
    tick(a);tick(b,12);
    await until(()=>a.run("Link518.deltas>0"),"deltas");
    assert(b.run("Perf549.stats.binarySent>0 && Perf549.stats.sparse>0"));
    assert(a.run("Perf549.stats.binaryReceived>0"));
    const aid=id(a),bid=id(b);
    b.run("G.score.T=7;G.actors.find(p=>p.remote).kills=4;Link518.force=true;Net.sendSnap()");
    await until(()=>a.run("G.score.T===7 && G.player.kills===4"),"score update");
    // A partial encounter must survive a disconnect, resync and a host transfer.
    b.run(`{
      const p=G.player, t=G.actors.find(a=>a.remote);
      assert(p.team!==t.team);
      p.prot=t.prot=p.armor=t.armor=0;
      damage(t,23,p,"ak17",false,1,0);
      damage(p,15,t,"ak17",false,1,0);
      Net.sendSnap();
    }`);
    await until(()=>a.run("G.player.book521?.[2]===23 && G.player.book521?.[4]===15"),"partial encounter");
    a.run("Net.ws.close()");
    await until(()=>a.run("Link518.reconnects===1 && Net.connected && Net.room?.players.some(p=>p.id===Net.myId && !p.away)") && b.run("Link518.force"),"owner reconnect");
    tick(b,6);
    await until(()=>ready(a),"owner resync");
    assert.equal(id(a),aid); assert.equal(a.run("G.player.kills"),4);
    assert.equal(a.run("G.score.T"),7);
    assert.equal(b.run("G.actors.length"),2);
    b.run("Net.ws.close()");
    await until(()=>a.run("Net.isHost") && b.run("Link518.reconnects===1 && !Net.isHost && Net.connected"),"host transfer");
    tick(a,10);
    await until(()=>ready(b),"former host becomes client");
    assert(a.run('G.player.animal==="crocodile"'));
    assert(b.run('G.actors.some(p=>p.netId!==Net.myId&&p.animal==="crocodile")'));
    console.log("Crocodile replicated to both players after reconnection and host migration.");
    for (const g of [a,b]){
      assert.equal(g.run("Net.room.seed522"),climateSeed);
      assert(g.run('Net.room.weather522==="rain" && Net.room.time522==="sunset"'));
      const e=g.run("renderScene(.016);Env522.report()");
      assert.equal(e.weather,"rain");assert.equal(e.time,"sunset");assert.equal(e.seed,climateSeed);
    }
    console.log("Owner-only weather and time, validation, match lock, reconnect and host migration OK.");
    assert.equal(id(b),bid);
    assert.equal(b.run("G.score.T"),7);
    assert.equal(a.run("G.player.kills"),4);
    assert.equal(a.run("G.player.netId"),aid);
    assert.equal(b.run("G.actors.length"),2);
    assert.equal(a.run("G.actors.filter(x=>x.isPlayer).length"),1);
    assert.equal(b.run("G.actors.filter(x=>x.isPlayer).length"),1);
    assert(!a.run("JSON.stringify(Diag5161.report()).includes(Link518.ticket)"));
    console.log("Two real sockets and game clients: owner/host split, client reconnect, host reconnect, roles, score, identities and roster OK");
    assert(a.run("G.player.book521[2]===23 && G.player.book521[4]===15"));
    a.run(`{
      const t=G.actors.find(a=>a.remote);
      t.prot=0;t.armor=0;
      damage(t,500,G.player,"ak17",false,1,0);
      Net.sendSnap();
    }`);
    await until(()=>b.run("!!Recap521.current(G.player)"),"remote death recap after migration");
    b.run(`{
      const row=Recap521.current(G.player);
      assert.equal(row[8],100); assert.equal(row[9],2); assert.equal(row[10],23);
      Recap521.hud(G.player);
      assert(!$("death521").hidden);
    }`);
    assert(!a.run("Recap521.current(G.player)"));
    a.run("G.actors.find(a=>a.remote).deadT=3.02;simStep();Net.sendSnap()");
    await until(()=>b.run("G.player.alive && !G.player.book521 && G.player.prot>0"),"smart respawn and clean book");
    b.run('Recap521.hud(G.player);assert($("death521").hidden)');
    a.run("endMatch('T')");
    await until(()=>b.run("G.state==='over'"),"match end");
    assert.equal(a.run("G.mvp521"),b.run("G.mvp521"));
    assert.equal(a.run("G.mvp521"),a.run("G.player.id"));
    assert(b.run('$("rMvp521").innerHTML.includes("MATCH MVP")'));
    console.log("Live recap after reconnect and host migration, actual HP, respawn and synchronized MVP OK");
    a.run("backToRoom()"); b.run("backToRoom()");
    await until(()=>a.run("Net.room.state==='lobby'")&&b.run("Net.room.state==='lobby'"),"lobby");
    // Intentionally stop the host's simulation (socket stays open).
    // Only clients with a current baseline may take the live role.
    a.run('Net.send({t:"cfg",mode:"tdm",map:0,bots:true,difficulty:"hard",smart520:true})');
    await until(()=>b.run("Net.room.bots && Bot520.enabled() && Bot520.level()==='hard'"),"bots enabled");
    a.run("Net.hostStart()");
    await until(()=>ready(a)&&ready(b),"second start");
    const frozen=a.run("Net.isHost")?a:b, next=frozen===a?b:a;
    tick(frozen,9);
    const roster=g=>g.run("JSON.stringify(G.actors.filter(p=>!isHuman(p)&&!p.zombie).map(p=>[p.id,p.persona520]).sort())");
    const stable=roster(frozen);
    assert.equal(JSON.parse(stable).length,8);
    assert(JSON.parse(stable).every(r=>r[1]>=1&&r[1]<=4));
    await until(()=>roster(next)===stable,"replicated personalities");
    assert(next.run("scoreboardHTML().includes('Support') && Bot520.level()==='hard'"));
    frozen.run('Net.send({t:"cfg",difficulty:"easy",smart520:false})');
    const usingAI=process.env.CHECK_AI520==="1";
    assert.equal(frozen.run('Net.room.ai520'),usingAI);
    frozen.advance(530);
    frozen.run("for(const a of G.actors)if(a.ai)HybridBot.request(a)");
    if(usingAI)await until(()=>frozen.run("HybridBot.decisions.size>0"),"server model reply");
    else assert.equal(frozen.run("HybridBot.pending520.size"),0);
    for (let i=0;i<9 && !next.run("Net.isHost");i++) {
      next.advance(500); next.run("G.fps=60;Link518.pulse()");
      await sleep(525);
    }
    await until(()=>next.run("Net.isHost") && frozen.run("Net.client"),"live stalled host replacement");
    tick(next,6);
    await until(()=>ready(frozen),"demotion");
    assert.equal(next.run("Link518.warnings>0"),true);
    assert.equal(roster(next),stable);
    assert.equal(roster(frozen),stable);
    assert(next.run("Bot520.enabled() && Bot520.level()==='hard' && !Bot520.adaptive()"));
    console.log("Room AI policy, validation, owner and host split, role sync, migration and optional model",usingAI?"on":"off","OK");
    assert.equal(frozen.run("G.actors.filter(a=>a.isPlayer).length"),1);
    next.run("endMatch('CT')");
    await until(()=>frozen.run("G.state==='over'"),"end after host stall");
    next.run("backToRoom()");frozen.run("backToRoom()");
    await until(()=>a.run("Net.room.state==='lobby'")&&b.run("Net.room.state==='lobby'"),"back after host stall");
    console.log("Live handoff with both sockets connected, network warning and bots OK");
    for (const mode of ["bomb","zombie","ffa","type","prophunt","ghost"]) {
      a.ctx.whichMode=mode;
      a.run('Net.send({t:"cfg",mode:whichMode,map:whichMode==="bomb"?11:0,bots:true})');
      await until(()=>b.run("Net.room.mode")===mode,"cfg "+mode);
      a.run("Net.hostStart()");
      await until(()=>ready(a)&&ready(b),"start "+mode);
      const host=a.run("Net.isHost")?a:b, peer=host===a?b:a;
      tick(host,12);tick(peer,5);
      await until(()=>peer.run("Link518.deltas>0"),"stream "+mode);
      if(mode==="bomb"){
        assert(host.run("Rise524.active()"));
        host.run(`{
          const a=G.actors.find(a=>a.remote), b=G.bomb;
          for(const h of G.actors)h.carrying=false;
          a.team='T'; a.carrying=true; b.carrier=a;
          Net.sendSnap();
        }`);
        await until(()=>peer.run("G.player?.carrying && G.bomb?.carrier===G.player && G.player.team==='T'"),"Spike ownership");
        peer.run("Spike558.key()");
        await until(()=>host.run("G.bomb.state==='dropped'"),"client drop received by host");
        host.run("Net.sendSnap()");
        await until(()=>peer.run("G.bomb.state==='dropped' && !G.player.carrying && !G.bomb.carrier"),"drop replicated");
        for(const k of ["x","y","z","yaw","rev"])
          assert(Math.abs(host.run("G.bomb."+k)-peer.run("G.bomb."+k))<.011,k);
        console.log("Spike ownership, remote drop and replicated location OK");
        host.run("G.freeze=false;Rise524.hit(Rise524.movers[2].cells[0],1);Net.sendSnap()");
        await until(()=>peer.run("Rise524.active() && Rise524.movers[2].hp===0"),"Rise breakable on joining player");
      }
      const oldID=id(host),times=host.run("Link518.reconnects");
      host.run("Net.ws.close()");
      await until(()=>peer.run("Net.isHost")&&host.run("Net.client")&&host.run("Link518.reconnects")>times,"handoff "+mode);
      tick(peer,12);
      await until(()=>ready(host),"resume "+mode);
      tick(host,4);
      assert.equal(id(host),oldID);
      assert.equal(host.run("G.mode"),mode);
      if(mode==="bomb"){
        assert(host.run("Rise524.active() && !Rise524.movers[2].closed"));
        assert(peer.run("Rise524.active() && !Rise524.movers[2].closed"));
      }
      assert.equal(peer.run("G.actors.filter(a=>a.isPlayer || a.remote).length"),2);
      assert(peer.run("G.actors.every(a=>Number.isFinite(a.x))"));
      assert(peer.run("G.actors.length===new Set(G.actors.map(a=>a.id)).size"));
      peer.run("endMatch('CT')");
      await until(()=>host.run("G.state==='over'"),"end "+mode);
      host.run("backToRoom()");peer.run("backToRoom()");
      await until(()=>a.run("Net.room.state==='lobby'")&&b.run("Net.room.state==='lobby'"),"lobby "+mode);
      console.log("Bots, handoff and reconnect OK:",mode);
    }
    a.run('Net.send({t:"cfg",mode:"tdm",map:0,bots:true})');
    await until(()=>b.run("Net.room.mode==='tdm'"),"last match cfg");
    a.run("Net.hostStart()");
    await until(()=>ready(a)&&ready(b),"last match start");
    const last=a.run("Net.isHost")?a:b, absent=last===a?b:a;
    const c=await client("Late join");
    // Simulate a v5.39 guest. The relay must send full metadata in every JSON delta.
    c.run(`
      Net.ws.send(JSON.stringify({t:"hello",name:"Late join",protocol:518,wire548:0}));
      const oldDecode=Link518.decode.bind(Link518);
      let legacyDeltas=0;
      Link518.decode=function(s){
        if(s.ch && !s.patch548 && Number.isFinite(s.m.sl))legacyDeltas++;
        return oldDecode(s);
      };
    `);
    c.ctx.roomCode=a.run("Net.room.code");
    c.run('Net.send({t:"join",code:roomCode,pw:"test"})');
    await until(()=>players(last)===3 && c.run("Net.inMatch"),"mid-match join");
    tick(last,6);
    await until(()=>ready(c),"late full sync");
    assert.equal(c.run("G.actors.filter(a=>a.isPlayer).length"),1);
    await until(()=>roster(c)===roster(last),"late join bot roles");
    assert(c.run("G.actors.filter(a=>isHuman(a)).every(a=>!Bot520.badge(a))"));
    // Check transmission of the new visual phase from a client through the
    // authoritative host and back to a third participant in a delta frame.
    absent.run("G.player.vaultPose=45; Net.clientTick(.05)");
    last.ctx.vaultID=id(absent);
    await until(()=>last.run("G.actors.some(a=>a.netId===vaultID && a.vaultPose===45)"),"vault pose to host");
    last.run("Net.sendSnap()");
    await until(()=>c.run("G.actors.some(a=>a.vaultPose===45)"),"vault pose to third client");
    absent.run("G.player.vaultPose=0; Net.clientTick(.05)");
    await until(()=>last.run("G.actors.some(a=>a.netId===vaultID && a.vaultPose===0)"),"clear vault");
    last.run("Net.sendSnap()");
    await until(()=>c.run("!G.actors.some(a=>a.vaultPose)"),"clear vault on third client");
    assert(c.run("legacyDeltas>0 && Perf549.stats.binaryReceived===0"));
    console.log("Vault phase synchronized across all three clients, including JSON-only guest");
    c.run("Net.leave()");
    await until(()=>players(last)===2,"mid-match exit");
    // A failed initial connection attempts a clean retry. Finish while
    // the peer is absent, then let the delayed retry reach the relay.
    let retry;
    absent.ctx.setTimeout=(fn,delay)=>{if(delay===500)retry=fn;};
    absent.ctx.WebSocket=class {constructor(){throw Error("offline");}};
    absent.run("Net.ws.close()");
    await until(()=>retry && last.run("Net.room.players.some(p=>p.away)"),"hold slot");
    last.run("G.player.kills=20;G.score.T=17;endMatch('T')");
    await sleep(80);
    absent.ctx.WebSocket=WebSocket;
    retry();
    await until(()=>absent.run("G.state==='over' && !Link518.retry"),"resume during results");
    assert.equal(absent.run("G.score.T"),17);
    assert.equal(absent.run("G.mvp521"),last.run("G.player.id"));
    assert(absent.run('$("rMvp521").innerHTML.includes("MATCH MVP")'));
    console.log("Mid-match join and final scoreboard after a failed reconnect attempt OK");
    last.run("backToRoom()"); absent.run("backToRoom()");
    await until(()=>a.run("Net.room.state==='lobby'")&&b.run("Net.room.state==='lobby'"),"final lobby");
    b.run("Net.leave()");
    await until(()=>players(a)===1,"voluntary exit");
    const reports=[...a.run("reports"),...b.run("reports")];
    assert.equal(reports.length,9);
    for(const result of reports) assert.deepEqual(Array.from(result.rows,x=>x[0]).sort(),[aid,bid].sort());
    console.log("One result per match, correct IDs after migration, back to lobby and voluntary release OK");
  } finally {
    for(const g of instances)g.run("Net.disconnect()");
    server.kill();
  }
}
checkManager();
checkCodec();
await checkSockets();
