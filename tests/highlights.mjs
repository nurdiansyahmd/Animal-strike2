// v5.21. Exercise the actual map, damage, display and results code without a GPU.
import {game} from "./harness.mjs";
const {run}=game();
run(`
  function start521(mode="tdm",idx=0){
    S.bots=true; G.mode=mode; G.mapIdx=idx; G.team="CT"; G.state="menu";
    startMatch();
    G.roundOver=G.freeze=false;
    const player=G.player;
    const rivals=G.actors.filter(a=>a.team!==player.team);
    for(const a of G.actors){a.prot=a.armor=0;a.helmet=false;}
    return [player,...rivals];
  }
  assert.equal($("s_recap521").checked,true);
  assert.equal($("s_showcase521").checked,true);
  let checks=0;
  for(const mode of ["tdm","type","ffa"]){
    for(let i=0;i<MAPS.length;i++)if(mapModeOk(i,mode)){
      const [p]=start521(mode,i);
      const prior=p.spawnSeq;
      p.alive=false;p.deaths=1;p.deadT=2.9;
      Mode.update(STEP);
      assert(!p.alive && p.spawnSeq===prior);
      p.deadT=3.01;Mode.update(STEP);
      assert(p.alive && p.spawnSeq===prior+1);
      assert(Spawn521.safeCell(p.x,p.z));
      assert.equal(p.prot,3);
      if(mode!=="ffa")assert(spawnList(p.team).some(q=>q[0]===p.x&&q[1]===p.z));
      if(mode==="type")assert(p.ctCode);
      assert(!p.book521);
      checks++;
    }
  }
  console.log("Smart Respawn. Legal positions, unchanged timer, protection and code in",checks,"map and mode combinations");
  {
    const [p,e]=start521();p.deaths=1;p.alive=false;p.x=30;p.z=25;
    G.actors=[p,e];e.x=27;e.z=15;e.yaw=0;
    const opts=W.spawnC;
    assert(opts.some(q=>Spawn521.score(p,...q).visible>0));
    const result=Spawn521.choose(p);
    assert.equal(Spawn521.score(p,...result).visible,0);
    assert.equal(Spawn521.safeCell(-5,-5),false);
    const a=opts[0],b=opts.at(-1);
    W.spawnC=[a,b]; G.actors=[p];
    const at=(point,label)=>{const c=Spawn521.choose(p);assert(c[0]===point[0]&&c[1]===point[1],label)};
    Spawn521.remember(...a,G.time);
    at(b,"recent death avoided");
    G.time+=11;
    assert.equal(Spawn521.score(p,...a).heat,0);
    for(const type of ["fire","toxic","poop"]){
      FX.areas=[{type,x:b[0],z:b[1],y:0,r:3,age:1,dur:5}];
      at(a,"damage area avoided");
    }
    FX.areas=[];FX.nades=[{type:"he",x:a[0],z:a[1],y:.5}];
    at(b,"active hazard avoided");FX.nades=[];
    e.team=p.team;e.x=b[0];e.z=b[1];G.actors=[p,e];at(a,"occupied tile avoided");
    W.spawnC=[b];at(b,"only available tile fallback");W.spawnC=opts;
    for(const mode of ["bomb","ghost","prophunt","zombie"]){
      G.mode=mode;assert.equal(Spawn521.choose(p),null);
    }
  }
  console.log("Visibility, death history, hazard checks, occupancy, fallback and round exclusions OK");
  {
    const [p,k,other]=start521();
    p.prot=1;damage(p,40,k,"ak17",false,1,0);
    assert.equal(p.book521,null);p.prot=0;
    k.name="Milo <test> & Co";
    damage(k,21,p,"ak17",false,1,0);damage(p,15,other,"ak17",false,1,0);
    const old=p.book521;
    damage(p,29,k,"ak17",false,1,0);
    assert.equal(old[2],15);
    damage(p,500,k,"ak17",true,1,0);
    const r=Recap521.current(p);
    assert.equal(r[7],1);assert.equal(r[8],85);assert.equal(r[9],2);
    assert.equal(r[10],21);assert.equal(r[11],1);assert.equal(r[12],100);
    assert.equal(r[13],3);assert.equal(r[14],21);
    assert.equal(r[5],WEAPONS.ak17.name);
    k.name="Renamed"; UI.hud(.01);
    const panel=$("death521");
    assert(!panel.hidden && panel.innerHTML.includes("Milo &lt;test&gt; &amp; Co"));
    assert(!panel.innerHTML.includes("<test>")&&panel.innerHTML.includes("HEADSHOT"));
    G.keys.Tab=true;Recap521.hud(p);assert(panel.hidden);
    G.keys.Tab=false;S.recap521=false;Recap521.hud(p);assert(panel.hidden);
    S.recap521=true;Recap521.hud(p);assert(!panel.hidden);
    const seq=p.spawnSeq;
    respawn(p);Recap521.hud(p);
    assert(panel.hidden && !p.book521 && !p.lastAttacker);
    Net.applyEvent(["k",k.id,p.id,"ak17",1,-1,seq]);
    assert(p.alive);
    Recap521.sync(p,{10:p.spawnSeq,37:r},G.time);
    assert(!p.book521);
  }
  {
    const [p,k]=start521();
    p.armor=80;
    damage(p,35,k,"glock18",false,1,0,"body");
    assert.equal(p.book521[2],p.maxHp-p.hp);
    assert(p.book521[2]<35 && p.armor<80);
    p.hp=p.maxHp;p.armor=0;
    damage(p,1000,k,"ak17",false,1,0);
    assert(Recap521.current(p)[12]>p.maxHp);
    const [s]=start521();damage(s,999,s,"he",false,1,0);
    assert.equal(Recap521.current(s)[3],1);
    assert(Recap521.markup(s.book521).includes("Self damage"));
    const [t]=start521();damage(t,999,null,"bomb",false,1,0);
    assert.equal(Recap521.current(t)[3],2);
    const [v,u]=start521("type");assert(CT.kill(u,v));
    assert.equal(v.book521[8],100);assert.equal(v.book521[6],-1);
    assert(!Recap521.markup(v.book521).includes("99999"));
    for(const mode of ["ghost","prophunt"]){
      const [h,j]=start521(mode);
      Recap521.hit(h,j,100);Recap521.finish(h,j,"ak17",false);
      assert.equal(h.book521[6],-1);
    }
    const [z]=start521();
    for(let i=0;i<50;i++)Recap521.hit(z,{id:900+i,team:"T"},1);
    assert.equal(z.book521[2],50);assert(z.book521.length<=66);
  }
  console.log("Effective HP, multiple sources, healing, armor, overkill, bounded history and recap visibility OK");
  {
    const [p,k,l]=start521();assert.equal(matchMvp(),null);
    const fake={...k,clone:true,kills:50},z={...l,zombie:true,kills:80};
    G.actors.push(fake,z);
    assert.equal(matchMvp(),null);
    k.kills=l.kills=2;k.assists=l.assists=1;
    const winner=matchMvp();
    G.actors.reverse();assert.equal(matchMvp(),winner);
    G.actors=G.actors.filter(a=>a!==fake&&a!==z);
    k.mvps=2;k.name="<b>Player</b>";
    assert.equal(matchMvp(),k);
    const roundAward=k.mvps;
    damage(p,400,k,"ak17",false,1,0);
    endMatch("T");
    assert.equal(G.mvp521,k.id);
    assert.equal(k.mvps,roundAward);
    const badge=$("rMvp521").innerHTML;
    assert(badge.includes("MATCH MVP")&&badge.includes("&lt;b&gt;Player&lt;/b&gt;"));
    assert($("rDeath521").innerHTML.includes("DEATH RECAP"));
    assert($("rtable").innerHTML.includes("K</th>"));
    start521();assert.equal($("rMvp521").innerHTML,"");assert.equal($("rDeath521").innerHTML,"");
    endMatch(null);assert.equal($("rMvp521").innerHTML,"");
    const [me]=start521();me.kills=3;S.showcase521=false;endMatch("CT");
    assert(!$("rMvp521").innerHTML && $("rsub").textContent.includes("MATCH MVP"));
  }
  console.log("MVP tie order, eligible players, escaping, final death, no duplicates, scoreless and reset OK");
`);
