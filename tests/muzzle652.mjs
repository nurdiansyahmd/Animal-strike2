import { game } from "./harness.mjs";
const { run } = game();
run(`(()=>{
  Object.assign(G,{mode:"tdm",mapIdx:0,animal:"fox",team:"CT"})
  Object.assign(S,{bots:false,vfx533:true,animate519:true,detail555:"high",camBob:false,fireShake:false})
  startMatch()
  const a=G.player
  Object.assign(a,{animal:"fox",alive:true,prot:0,yaw:.63,pitch:-.28,eyeH:1.62,crK:0})
  G.frameDt=.016;G.paused=false;G.freeze=false
  const near=(a,b)=>assert(Math.abs(a-b)<.00002,a+" vs "+b)
  const vb=Renderer.layers.viewmodel, orig=vb.pushM
  let flash,frame
  vb.pushM=function(m,r,g,b,mode){
    if(mode< -24 && mode> -25&&!flash)flash=[m[12],m[13],m[14]]
    return orig.call(this,m,r,g,b,mode)
  }
  Renderer.render=f=>frame=f
  const check=()=>{
    flash=null; a.flashT=.055
    renderScene(.016)
    assert(flash,"no flash "+a.cur)
    const m=muzzlePos(a),c=frame.camera
    const d=[m[0]-c.x,m[1]-c.y,m[2]-c.z]
    const M=mTRS(new Float64Array(16),0,0,0,c.yaw,c.pitch,c.roll,1,1,1)
    const coord=i=>M[i]*d[0]+M[i+1]*d[1]+M[i+2]*d[2]
    for(const i of [0,1])near(coord(i*4)/coord(8)/Math.tan(c.vfov/2),flash[i]/flash[2]/Math.tan(frame.viewmodel.vfov/2))
    near(coord(8),flash[2])
    assert(m.every(Number.isFinite))
    return m
  }
  for(const key of ["ak17","ak17mk2","m4a1s","usp"]){
    a.cur=key
    for(const h of [.72,1.6,2.5]){
      const p={mount:{...ASCamera65.defaults(),mode:"Manual",smooth:0,collision:false},eye:h,fov:87,weaponFov:49,camera:{p:[.03,.08,.04],r:[4,11,7]}}
      PlayerCamera65.install({fox:p})
      for(const ads of [0,1]){
        Object.assign(a,{adsK:ads,ads:!!ads,crK:ads,eyeH:ads?1.32:1.62,crouch:!!ads,kick:.28})
        check()
        near(frame.camera.y-a.y,h+.08-.3*ads)
      }
    }
  }
  const end=[a.x+3,a.y+3,a.z-16]
  tracer(0,0,0,...end,[1,.6,.2],.07,.022,a)
  const t=FX.tracers.at(-1)
  const tip=check()
  near(t.x0,tip[0]);near(t.y0,tip[1]);near(t.z0,tip[2])
  assert.deepEqual([t.x1,t.y1,t.z1],end)
  a.pitch+=.12;check();near(t.y0,tip[1])
  // Simulate delayed rendering. The tail of the first visible segment still
  // touches the barrel even if half the visual lifetime has already elapsed.
  const dyn=Renderer.layers.dynamic, box=dyn.box, color=[.61,.71,.81]
  let segment
  dyn.box=function(...args) {
    if(args[6]===color)segment=args
    return box.apply(this,args)
  }
  S.vfx533=false
  tracer(0,0,0,...end,color,.07,.022,a)
  FX.tracers.at(-1).life=.035
  renderScene(.016)
  const start=muzzlePos(a), length=Math.hypot(...end.map((x,i)=>x-start[i]))
  assert(segment,"missing delayed tracer")
  for(let i=0;i<3;i++) near(segment[i],start[i]+(end[i]-start[i])*3/length)
  dyn.box=box
  S.vfx533=true
  const remote={...a,id:9,isPlayer:false,yaw:0,pitch:0,crK:0,cur:"ak17",ads:false,crouch:false}
  const sample=(h)=>{
    installSizes651({fox:[1,h,1]})
    drawActorBody(Renderer.layers.dynamic,remote)
    return muzzlePos(remote)[1]-remote.y
  }
  near(sample(2.1),sample(.7)*3)
  near(sample(.55),sample(1)*.55)
  console.log("Muzzle 6.5.2 OK · 24 FPS poses, animation, ADS, FOV, shot endpoints, scaled third-person gun")
})()`);
