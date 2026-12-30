import { game } from "./harness.mjs";
import assert from "node:assert/strict";
import api from "../src/camera65.js";
const c = {
  mount: api.defaults(),
  eye: 1.62,
  fov: 71,
  weaponFov: 64,
  camera: { p: [0, 0, 0], r: [0, 0, 0], s: [1, 1, 1] },
};
const m = { heightScale: 1, nativeDrop: 0.3 };
const head = { p: [0, 1.64, -0.09], r: [0.13, 0.15, -0.08] };
const state = {};
const drive = (dt = 0, pt = head) => api.solve(state, c, c.camera, pt, m, dt);
assert.equal(drive().p[1], 1.64);
assert.equal(drive().r[0], 0);
c.mount.follow = 0.5;
assert.equal(drive().r[1], 0.075);
const eased = drive(0.016, { ...head, p: [0, 1.3, -0.08] }).p[1];
assert(eased > 1.3 && eased < 1.64);
assert.equal(drive(0, null).mode, "Manual");
assert.equal(drive(0, null).p[1], 1.62);
assert.equal(api.mount(undefined).mode, "Manual");
assert.equal(api.mount({ mode: "Auto Eye", smooth: 900 }).smooth, 400);
assert.equal(api.profile({ ...c, eye: NaN }), null);
assert.equal(api.profile({ ...c, weaponFov: 900 }), null);
assert.equal(api.profile({ ...c, camera: { p: [1, 0, 0], r: [0, 0, 0] } }), null);
assert.equal(api.profile({ ...c, secret: "x" }).secret, undefined);
const start = [0, 1, 1],
  end = [0, 1, 0];
const blocked = api.confine(start, end, () => 0.45, 0.075);
assert.equal(blocked[2], 0.625);
assert.deepEqual(
  api.confine(start, end, () => Infinity, 0.075),
  end,
);
c.mount.mode = "Manual";
c.mount.smooth = 0;
c.camera.p = [0.025, 0.025, -0.04];
c.camera.r = [1, 3, 0];
const { run, ctx } = game();
ctx.testCamera = c;
run(`(()=>{
  Object.assign(G,{mode:'tdm',mapIdx:0,animal:'fox'})
  Object.assign(S,{bots:false,animate519:true,camBob:false,fireShake:false})
  startMatch()
  const a=G.player
  Object.assign(a,{animal:"fox",yaw:0,pitch:0,cur:"ak17",alive:true,prot:0,eyeH:1.62,crK:0})
  G.frameDt=.016
  const near=(x,y)=>assert(Math.abs(x-y)<.0001,x+' differs from '+y)
  const baseline=cameraSetup()
  assert.equal(PlayerCamera65.shot(a),null)
  PlayerCamera65.install({fox:testCamera})
  const cam=cameraSetup()
  near(cam[1]-a.y,1.645);near(cam[0]-a.x,.025);near(cam[2]-a.z,-.04)
  near(cam[3],3*Math.PI/180);near(cam[4],Math.PI/180)
  let shot=PlayerCamera65.shot(a)
  near(shot.origin[1],cam[1]);near(shot.pitch,cam[4]);near(shot.yaw,cam[3])
  a.punchY=.025;a.punchP=.031
  near(PlayerCamera65.shot(a).yaw,cam[3]+.025)
  near(PlayerCamera65.shot(a).pitch,cam[4]+.031)
  a.punchP=a.punchY=0
  a.eyeH=1.32;a.crouch=true;a.crK=1
  near(cameraSetup()[1]-a.y,1.345)
  const original=Renderer.render
  Renderer.render=frame=>{near(frame.camera.vfov,71*Math.PI/180);if(frame.viewmodel)near(frame.viewmodel.vfov,64*Math.PI/180)}
  renderScene(.016);Renderer.render=original
  a.spawnSeq++
  assert.equal(PlayerCamera65.shot(a),null)
  a.animal="cat"
  assert.equal(PlayerCamera65.current(a),null)
  a.eyeH=1.62;a.crK=0;a.crouch=false
  const settings={...testCamera,mount:{...testCamera.mount,mode:"Auto Eye"}}
  PlayerCamera65.install({cat:settings,fox:settings})
  Motion519.tick(a,1/60)
  const standing=cameraSetup()[1]-a.y
  assert(standing>1.59&&standing<1.9)
  a.eyeH=1.32;a.crK=1;a.crouch=true
  assert(cameraSetup()[1]-a.y<standing-.22)
  a.animal="fox";a.crouch=false;a.crK=0;a.eyeH=1.62
  const matrix=new Float32Array(16)
  mTRS(matrix,0,1.52,0,0,0,0,1,1,1)
  Renderer.fox579=()=>({cameraHead:()=>matrix})
  near(cameraSetup()[1]-a.y,1.52+.118+.025)
  matrix[13]=1.42
  near(cameraSetup()[1]-a.y,1.42+.118+.025)
  localStorage.getItem=k=>k==="as65:camera:pig"?JSON.stringify({...testCamera,eye:1.81,localScale:[1,1,1]}):null
  a.animal="pig"
  near(cameraSetup()[1]-a.y,1.835)
  Net.online=true
  assert.equal(PlayerCamera65.current(a),null)
  a.animal="fox"
  PlayerCamera65.install({fox:{...testCamera,eye:2.9}})
  const capped=cameraSetup()
  assert(Math.hypot(capped[0]-a.x,capped[1]-a.y-1.62,capped[2]-a.z)<=.23001)
  a.alive=false
  assert.equal(PlayerCamera65.current(a),null)
  assert.equal(PlayerCamera65.shot(a),null)
})()`);
console.log(
  "FPS Camera 6.5 OK · anchor, smoothing, collision, camera and shot, crouch, pose, FOV, multiplayer limits",
);
