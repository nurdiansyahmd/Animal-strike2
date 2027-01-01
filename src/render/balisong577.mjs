/** AnimalStrike • Balisong v2. The GLB is a camera-relative viewmodel.
 * Use the same THREE build as your renderer. Call update(dt) with seconds.
 */
export async function loadBalisong(T, loader, url = new URL("../../Assets/models/weapons/Balisong577.glb", import.meta.url).href) {
  const {scene:model, animations} = await loader.loadAsync(url);
  const mixer = new T.AnimationMixer(model), actions = {};
  let state="Ready", active=null, violet=false, fx=null;
  for(const name of ["Flip","Equip","Inspect"]){
    const clip=T.AnimationClip.findByName(animations,name);
    if(!clip) throw new Error("Missing clip "+name);
    const action=mixer.clipAction(clip);
    action.setLoop(T.LoopOnce,1);
    action.clampWhenFinished=true;
    actions[name]=action;
  }
  function applyFX(){
    if(fx) fx.update(violet,active===actions.Flip?active.time:-1);
  }
  mixer.addEventListener("finished", e=>{if(e.action===active) state="Ready"});
  function play(name,at=0){
    mixer.stopAllAction();
    active=actions[name].reset().play();
    state=name; active.time=at;mixer.update(0);applyFX();
  }
  return {
    model, get state(){return state},get time(){return active?.time??0},
    get duration(){return active?.getClip().duration??0},
    equip(){play("Equip")},
    inspect(){if(state==="Ready")play("Inspect")},
    flip({instant=false}={}){if(state==="Ready")play("Flip",instant?1.04:0)},
    ready(){mixer.stopAllAction();active=null;state="Ready";applyFX()},
    setViolet(on){
      if(on && !fx)fx=makeViolet(T,model,actions.Flip.getClip());
      violet=!!on;applyFX();
    },
    seek(seconds){
      if(!active)return;
      active.reset().play();state=active.getClip().name;
      active.time=Math.min(active.getClip().duration,Math.max(0,seconds));
      mixer.update(0);applyFX();
    },
    update(dt){mixer.update(Math.max(0,dt));applyFX()},
    dispose(){
      mixer.stopAllAction();mixer.uncacheRoot(model);model.removeFromParent();
      fx?.dispose();
      const unused=new Set();
      model.traverse(o=>{
        if(!o.isMesh)return;
        unused.add(o.geometry);
        for(const m of [o.material].flat()){
          unused.add(m);for(const v of Object.values(m))if(v?.isTexture)unused.add(v);
        }
      });
      unused.forEach(resource=>resource.dispose());
    }
  };
}
// Sample the animation curves in clip time: constant ribbon length at any fps,
// stable when stepping a single frame, scrubbing backwards or playing at 0.25x.
function makeViolet(T,model,clip){
  const blade=model.getObjectByName("SM_Balisong_Blade");
  const bite=model.getObjectByName("SM_Balisong_BiteHandle");
  const base=blade.material, violet=base.clone();
  violet.userData.edge577=true;
  violet.onBeforeCompile=shader=>{
    shader.vertexShader="varying float vLengthAS;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\nvLengthAS=clamp((-position.x-0.007)/0.10,0.0,1.0);");
    shader.fragmentShader="varying float vLengthAS;\n"+shader.fragmentShader.replace(
      "#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += mix(vec3(0.055,0.005,0.20), vec3(0.54,0.085,1.10),smoothstep(0.0,0.67,vLengthAS)) + smoothstep(0.33,1.0,vLengthAS)*vec3(0.76,0.49,1.20);");
  };
  violet.customProgramCacheKey=()=>"AS.Violet.02";
  const group=new T.Group();group.name="AS_Violet";model.add(group);
  const glow=new T.PointLight(0x8734ff,0.002,.148,2);
  glow.position.set(-.043,.015,0);blade.add(glow);
  const track=(node,channel)=>clip.tracks.find(t=>t.name===node.name+"."+channel)?.createInterpolant();
  const position=track(blade,"position"),rotation=track(blade,"quaternion"),hinge=track(bite,"quaternion");
  const axis=new T.Vector3(),rot=new T.Quaternion(),handle=new T.Quaternion(),p=new T.Vector3();
  const geom=new T.BufferGeometry(), N=26, data=[],colors=[],indices=[];
  for(let n=0;n<=N;n++){
    const u=n/N, v=.2+.128*Math.sin(u*Math.PI*3.1-2),w=.33-.33*Math.abs(u*5.1%2-1);
    const row=[];
    for(let h=0;h<2;h++){
      for(const [j,strip] of [[0,[0,.025,.22,.55,.88,1]],[1,[0,.01,.025]],[2,[v,v+.017,v+.032]],[3,[w,w+.014,w+.027]],[4,[.03+u*.49,.05+u*.49,.068+u*.49]]]){
        for(let i=0;i<strip.length;i++){
          const k=colors.length/4,m=strip[i];
          const a=Math.pow(1-u,1.8)*(h?.7:1)*(j?(i===1?.88:0):.58*(1-m)**1.8);
          colors.push(j?.91:.58,j?.44:.09,1,a);
          if(n>0 && i>0){
            const q=data[n-1][row.length].k;
            indices.push(q-1,q,k,k,k-1,q-1);
          }
          row.push({h,m,k});
        }
      }
    }
    data.push(row);
  }
  const coords=new T.BufferAttribute(new Float32Array(colors.length/4*3),3);
  coords.setUsage(T.DynamicDrawUsage);
  geom.setIndex(indices);geom.setAttribute("position",coords);
  geom.setAttribute("color",new T.Float32BufferAttribute(colors,4));
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,
    blending:T.AdditiveBlending,toneMapped:false});
  mat.forceSinglePass=true;
  mat.userData.trail577=true;
  const trail=new T.Mesh(geom,mat);trail.frustumCulled=false;trail.renderOrder=4;group.add(trail);
  return {
    update(enabled,t){
      blade.material=enabled?violet:base;glow.visible=enabled;
      group.visible=enabled&&t>1.105&&t<1.966;
      if(!group.visible)return;
      mat.opacity=Math.min(1,(t-1.105)*25,(1.966-t)*26);
      for(let j=0;j<=N;j++){
        const sample=t-j/N*(t<1.37?.058:.071);
        axis.fromArray(position.evaluate(sample));rot.fromArray(rotation.evaluate(sample));handle.fromArray(hinge.evaluate(sample));
        for(const {k,h,m} of data[j]){
          if(h)p.set(.127-m*.081,0,0).applyQuaternion(handle).add(bite.position);
          else p.set(-.107+m*.077,0,-.007+m*.007);
          p.applyQuaternion(rot).add(axis);coords.setXYZ(k,p.x,p.y,p.z);
        }
      }
      coords.needsUpdate=true;
    },
    dispose(){blade.material=base;glow.removeFromParent();group.removeFromParent();violet.dispose();geom.dispose();mat.dispose()}
  };
}

// One authored FPS hierarchy and one shared, open third-person prop.
// The simulation owns hit times and damage. No presentation clock gates an attack.
export function mount577(T, view, world, clip, prepare) {
  const root=clip.model, blade=root.getObjectByName("SM_Balisong_Blade");
  if(!blade || !root.getObjectByName("AS_L_Palm") || !root.getObjectByName("AS_R_Palm"))
    throw new Error("Incomplete Balisong FPS hierarchy");
  prepare(T,root);
  const opened=blade.clone(true);
  opened.position.set(0,0,-.083);
  opened.rotation.set(0,-Math.PI/2,Math.PI/2,"ZYX");
  opened.scale.setScalar(1.52);
  const armBone=root.getObjectByName("AS_R_ForearmCow");
  const skin=armBone?.material;
  const sleeve=root.getObjectByName("AS_R_SleeveCT")?.material;
  const left=new T.Group(), right=new T.Group();
  const hands=[...root.children];
  for(const node of hands)(node.name.startsWith("AS_L_")?left:right).add(node);
  const arm=new T.Group();
  root.add(left,right,arm);
  arm.matrixAutoUpdate=false;
  arm.add(armBone,root.getObjectByName("AS_R_SleeveCT"));
  const source=new T.Matrix4(), target=new T.Matrix4();
  const anchor=new T.Vector3(), dir=new T.Vector3(), axis=new T.Vector3(1,0,0);
  const stretch=new T.Vector3(), delta=new T.Quaternion(), alignment=new T.Quaternion();
  function followArm(k){
    arm.matrixWorldNeedsUpdate=true;
    if(!k){arm.matrix.identity();return}
    // Anchor the sleeve below the viewport while the glove moves across it.
    dir.copy(axis).applyQuaternion(armBone.quaternion);
    anchor.copy(armBone.position).addScaledVector(dir,-.084);
    source.compose(anchor,armBone.quaternion,stretch.set(1,1,1)).invert();
    anchor.applyQuaternion(right.quaternion).add(right.position);
    const goal=stretch.set(.343,-.282,-.568).sub(anchor);
    const distance=goal.length();
    goal.normalize();
    dir.applyQuaternion(right.quaternion);
    goal.lerp(dir,1-k).normalize();
    delta.setFromUnitVectors(dir,goal);
    alignment.copy(delta).multiply(right.quaternion).multiply(armBone.quaternion);
    stretch.set(1+k*Math.max(0,distance/.213-1),1,1);
    target.compose(anchor,alignment,stretch);
    arm.matrix.multiplyMatrices(target,source);
  }view.add(root);
  // Add the ribbon to the same transform as the blade when it is first enabled.
  const instances=[];
  let lastOwner=null,sequence,life,clock=-1,command=null,finish=null;
  let used=0,active=false,prev=false;
  root.visible=false;
  function begin(){
    prev=active;active=false;root.visible=false;
    for(let i=0;i<used;i++)instances[i].visible=false;
    used=0;
  }
  function worldHold(base){
    let slot=instances[used++];
    if(!slot){
      slot=new T.Group();slot.matrixAutoUpdate=false;
      slot.add(opened.clone(true));world.add(slot);instances.push(slot);
    }
    slot.matrix.fromArray(base);slot.matrixWorldNeedsUpdate=true;slot.visible=true;return true;
  }
  const parts=hands.filter(n=>/^AS_[LR]_/.test(n.name));
  const bones=['AS_L_Palm','AS_R_Palm','AS_R_Digit1','AS_L_ForearmCow'].map(n=>root.getObjectByName(n));
  const linked=bones.every(Boolean);
  function viewHold(a,o,gloves=null){
    if(!linked)gloves=null;
    const {time,vm,bob,mode,aspect,team,animal}=o;
    const reset=!prev||a!==lastOwner||life!==a.spawnSeq||sequence!==a.equip577||time<clock;
    const dt=reset?0:Math.max(0,time-clock);
    sequence=a.equip577;life=a.spawnSeq;lastOwner=a;clock=time;
    if(skin&&animal)skin.color.setRGB(...animal);
    if(sleeve&&team)sleeve.color.setRGB(...team);
    const useViolet=mode==="violet"&&o.effects;
    if(useViolet!==finish){
      clip.setViolet(useViolet);finish=useViolet;
      const trail=root.getObjectByName("AS_Violet");
      if(trail && trail.parent!==right)right.add(trail);
    }
    if(reset&&o.resume578){
      clip.ready();
      if(a.move577&&a.move577!==command&&time-a.move577.time<.2){
        command=a.move577;
        if(command.name==="Inspect")clip.inspect();
        else clip.flip({instant:command.name==="Quick"});
      }
    }else if(reset){
      clip.equip();
      command=null;
    }
    if(a.swingT>0||a.defusing||a.planting){
      if(clip.state!=="Ready")clip.ready();
      command=a.move577;
    }else if(a.move577 && command!==a.move577 &&
             a.move577.spawn===life && a.move577.serial===sequence){
      command=a.move577;
      if(time-command.time>=0 && time-command.time<1.5){
        clip.ready();
        if(command.name==="Inspect")clip.inspect();
        else clip.flip({instant:command.name==="Quick"});
      }
    }else if(dt && clip.state!=="Ready")clip.update(dt);
    const fit=Math.min(1,aspect/(16/9)),crouch=vm.cr||0,low=vm.low||0;
    const step=Math.sin(vm.bob),breath=Math.sin(time*2.05);
    root.position.set(step*bob*.004+vm.swayX*.21-crouch*.005,
      -.138*(1/fit-1)+breath*.0012-Math.abs(Math.cos(vm.bob))*bob*.004+
      vm.swayY*.19+vm.land*.27+crouch*.005-low*.015,0);
    root.position.y-=.36*(o.lower578||0)/fit;
    root.rotation.set(0,0,step*.011*bob);
    if(o.arms66){
      const p=o.arms66;
      root.position.x+=p.x;root.position.y+=p.y;root.position.z+=p.z;
      root.rotation.x=p.pitch*Math.PI/180;root.rotation.y=p.yaw*Math.PI/180;root.rotation.z+=p.roll*Math.PI/180;
    }
    // Pivot around the player's grip, so swing motion doesn't orbit the camera.
    const heavy=!!a.swingAlt, t=1-Math.min(1,Math.max(0,a.swingT||0));
    const hit=heavy?.66:.24;
    const arc=Math.sin(Math.min(1,t/hit)*Math.PI*.5)*Math.cos(Math.max(0,(t-hit)/(1-hit))*Math.PI*.5);
    const k=t===1?0:arc*arc;
    right.rotation.set(heavy?-.15*k:.04*k,heavy?-.72*k:.06*k,heavy?.08*k:-.22*k,"ZYX");
    right.position.set(.15,-.118,-.61).applyQuaternion(right.quaternion).multiplyScalar(-1);
    right.position.x+=.15-(heavy?.060:.132)*k;
    right.position.y+=-.118+(heavy?.074:.058)*k;
    right.position.z+=-.61-(heavy?.154:.028)*k;
    // Lift the grip above the bottom edge of the FPS viewport.
    if(gloves)right.position.y+=.026;
    followArm(k);
    left.position.set(-.055*k,-.117*k,0);
    if(gloves){
      root.updateMatrixWorld(true);
      gloves.knife(...bones,time);
    }
    for(const node of parts)node.visible=!gloves;
    root.visible=active=true;return true;
  }
  return {begin,worldHold,viewHold,active:pov=>pov?active:used>0,
    info:()=>({ready:true,state:active?clip.state:"Holstered",time:active?clip.time:0,
      active,visibleWorld:used,violet:active&&finish})};
}
