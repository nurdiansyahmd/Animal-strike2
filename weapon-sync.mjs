import {foxRuntime579} from './src/render/fox579.mjs?v=660';
export const ROOT='/Assets/models/weapons/';
export const CONFIG_URL='/Assets/config/weapons.json';
export const API_URL='/api/weapons';   // endpoint database (dipakai game + editor)
export const DB_URL=API_URL;            // alias lama
export const kinds=['primary','secondary','melee','grenade','smoke'];
export const modeKeys=['pov','ads','world'];
export const defaultPose=()=>({position:[0,0,0],rotation:[0,0,0],scale:1});
export const validFile=f=>typeof f==='string' && /^[a-z0-9][a-z0-9_. -]{0,100}\.glb$/i.test(f) && !f.includes('..');
export const assetURL=f=>ROOT+encodeURIComponent(f);
const vector=(v,limit)=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<=limit);
export function readConfig(data){
 if(data?.version!==1||!data.items||typeof data.items!=='object'||Array.isArray(data.items))throw Error('Format weapons.json tidak valid.');
 const items=Object.create(null);
 for(const [id,e] of Object.entries(data.items).slice(0,200)){
  if(!/^[a-z][a-z0-9_]{0,39}$/.test(id)||!kinds.includes(e?.type)||!validFile(e.file)||!Number.isFinite(e.length)||e.length<.01||e.length>4||!vector(e.grip,3)||!['x','-x','y','-y','z','-z'].includes(e.forward)){console.warn('[Weapon GLB] Item dilewati (field tidak valid):',id);continue;}
  const poses={};
  for(const key of modeKeys){const p=e.poses?.[key];if(p&&vector(p.position,4)&&vector(p.rotation,720)&&Number.isFinite(p.scale)&&p.scale>=.01&&p.scale<=8)poses[key]=p;}
  if(!poses.pov&&!poses.world){console.warn('[Weapon GLB] Item dilewati (pose pov/world tidak valid):',id);continue;}
  const markers={}; for(const key of ['left','muzzle','sight'])if(vector(e.markers?.[key],3))markers[key]=e.markers[key];
  items[id]={type:e.type,file:e.file,length:e.length,grip:e.grip,forward:e.forward,poses,markers};
 }
 return {version:1,items};
}
export function applyPose(T,container,entry,pose){
 const {facing,normalized}=container.userData;
 container.position.fromArray(pose.position);
 container.rotation.set(...pose.rotation.map(n=>n*Math.PI/180),'YXZ');
 container.scale.setScalar(pose.scale);
 const dir=new T.Vector3();dir[entry.forward.at(-1)]=entry.forward[0]==='-'?-1:1;
 facing.quaternion.setFromUnitVectors(dir,new T.Vector3(0,0,-1));
 normalized.position.fromArray(entry.grip).multiplyScalar(-1);
}
export function buildModel(T,asset,length){
 const model=asset.clone(true);
 const removed=[];model.traverse(o=>{if(o.isCamera||o.isLight)removed.push(o);});removed.forEach(o=>o.removeFromParent());
 let meshes=0;model.traverse(o=>{if(o.isMesh)meshes++;});
 model.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(model), size=b.getSize(new T.Vector3());
 const span=Math.max(size.x,size.y,size.z);
 if(!meshes||b.isEmpty()||!Number.isFinite(span)||span<1e-8)throw Error('Model GLB kosong atau ukurannya tidak valid.');
 const container=new T.Group(), facing=new T.Group(), normalized=new T.Group(), unit=new T.Group();
 unit.scale.setScalar(length/span);
 unit.position.copy(b.getCenter(new T.Vector3())).multiplyScalar(-length/span);
 unit.add(model);normalized.add(unit);facing.add(normalized);container.add(facing);
 container.userData={facing,normalized,axis:['x','y','z'].sort((a,b)=>size[b]-size[a])[0]};return container;
}

/* ---------------- v5.14.3 Kaca / glass ----------------
   Kaca dari Sketchfab biasanya memakai KHR_materials_transmission (+ volume). Three.js membuat efek itu
   dari objek di SCENE YANG SAMA, sedangkan senjata digambar di scene terpisah → kaca tampil buram/solid.
   makeGlass() mengubahnya menjadi kaca transparan biasa: map di belakang tetap terlihat, permukaan
   tetap memantulkan environment map, warna tint dari attenuationColor dipertahankan.               */
const GLASS_NAME=/glass|lens|kaca|visor|window|scope_?glass|optic/i;
function makeGlass(T,m,o,kind){
 const tr=Math.min(1,Math.max(0,m.transmission||0));
 // seberapa tembus: transmission 1 → opacity 0.22 · kaca alpha biasa tetap memakai opacity aslinya
 const op=kind==='transmission'?Math.max(0.15,1-tr*0.78):kind==='name'?0.35:Math.max(0.12,m.opacity??1);
 // tint warna dari volume (mis. kaca scope kehijauan / kebiruan)
 if(kind==='transmission'&&m.attenuationColor&&m.color){
  const a=m.attenuationColor.clone();
  if(a.convertLinearToSRGB)a.convertLinearToSRGB();
  m.color.multiply(a);
 }
 if('transmission' in m)m.transmission=0;           // matikan transmission (butuh scene yang sama)
 if('thickness' in m)m.thickness=0;
 if(m.transmissionMap)m.transmissionMap=null;
 if(m.thicknessMap)m.thicknessMap=null;
 m.transparent=true;
 m.opacity=Math.min(op,0.85);
 m.depthWrite=false;                                // bagian di belakang kaca tetap tergambar
 m.alphaTest=0;
 if('metalness' in m)m.metalness=0;
 if('roughness' in m&&!m.roughnessMap)m.roughness=Math.min(m.roughness??0.05,0.12); // pantulan tajam
 if('envMapIntensity' in m)m.envMapIntensity=1.6;   // kilau kaca lebih jelas dari environment map
 if('ior' in m&&!(m.ior>1))m.ior=1.5;
 m.side=T.DoubleSide;                               // kaca tipis 1 sisi tetap terlihat dari dua arah
 o.renderOrder=Math.max(o.renderOrder||0,2);        // digambar setelah bagian solid senjata
 m.userData.asGlass=kind;
}

/* ---------------- v5.14.2 Pencahayaan GLB ----------------
   Game merender dengan warna mentah (ColorManagement off, output Linear, tanpa tone mapping).
   GLTFLoader menandai texture warna sebagai sRGB → GPU mengubahnya ke linear → tampil terlalu gelap.
   prepareMaterials() menyamakan material GLB dengan cara game menampilkan warna:
   - texture warna (map / emissiveMap) dibaca mentah  → warna sama seperti di Sketchfab
   - faktor warna glTF (linear) diubah ke sRGB      → warna polos tidak ikut redup
   - material tanpa texture metal penuh dibatasi    → tidak hitam bila environment lemah
   - v5.14.3: kaca (transmission / alpha blend / nama material kaca) → kaca transparan       */
export function prepareMaterials(T,root){
 const glass=[];
 root.traverse(o=>{
  if(!o.isMesh)return;
  for(const m of [].concat(o.material||[])){
   if(!m)continue;
   if(m.userData.asLit){if(m.userData.asGlass)o.renderOrder=Math.max(o.renderOrder||0,2);continue;}
   m.userData.asLit=true;
   for(const k of ['map','emissiveMap']){
    const t=m[k];
    if(t&&!t.userData.asRaw){t.colorSpace=T.NoColorSpace;t.userData.asRaw=true;t.needsUpdate=true;}
   }
   if(m.color?.convertLinearToSRGB)m.color.convertLinearToSRGB();
   if(m.emissive?.convertLinearToSRGB)m.emissive.convertLinearToSRGB();
   // ---- deteksi kaca ----
   const name=(m.name||'')+' '+(o.name||'');
   let kind=null;
   if((m.transmission||0)>0.01)kind='transmission';
   else if(m.transparent&&(m.opacity??1)<0.98)kind='blend';
   else if(GLASS_NAME.test(name)&&!m.map)kind='name';  // kaca disimpan sebagai material solid bernama "Glass"
   if(kind){makeGlass(T,m,o,kind);glass.push((m.name||o.name||'?')+' ('+kind+')');}
   else{
    if('metalness' in m&&!m.metalnessMap&&m.metalness>0.9)m.metalness=0.9;
    if('envMapIntensity' in m)m.envMapIntensity=1;
   }
   m.needsUpdate=true;
  }
 });
 if(glass.length)console.info('[Weapon GLB] Kaca:',glass.join(', '));
 return root;
}
// Environment studio sederhana (langit terang, horizon abu, tanah coklat + 2 softbox) untuk pantulan metal & kaca
export function makeEnvScene(T){
 const scene=new T.Scene();
 const geo=new T.SphereGeometry(10,32,16), pos=geo.attributes.position, col=[];
 const sky=new T.Color(0.80,0.86,0.95), hor=new T.Color(0.55,0.56,0.58), gnd=new T.Color(0.24,0.21,0.18), c=new T.Color();
 for(let i=0;i<pos.count;i++){
  const y=pos.getY(i)/10;
  if(y>=0)c.copy(hor).lerp(sky,Math.pow(y,0.6));else c.copy(hor).lerp(gnd,Math.pow(-y,0.5));
  col.push(c.r,c.g,c.b);
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
 scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
 const panel=(w,h,k,x,y,z)=>{const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(k,k,k*0.97),side:T.DoubleSide}));p.position.set(x,y,z);p.lookAt(0,0,0);scene.add(p);};
 panel(6,3,2.6,3,7,4);    // key softbox (atas kanan, sama arah lampu utama)
 panel(4,6,1.3,-8,2,-2);  // rim / fill kiri
 return scene;
}

// Gabungan config: file Assets/config/weapons.json + database. Database menang bila id sama.
// Dipakai oleh game (makeWeaponRuntime) dan weapon-editor.html.
async function fetchItems(url,label){
 try{const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error(label+' tidak tersedia ('+r.status+')');return readConfig(await r.json()).items;}
 catch(e){console.warn('[Weapon GLB]',label+':',e.message);return {};}
}
export async function loadAllConfigs(){
 const [file,db]=await Promise.all([fetchItems(CONFIG_URL,'weapons.json'),fetchItems(API_URL,'database')]);
 const items=Object.assign(Object.create(null),file,db);
 console.info('[Weapon GLB] Config → file:',Object.keys(file).join(', ')||'-','| database:',Object.keys(db).join(', ')||'-');
 return {version:1,items};
}
export function makeWeaponRuntime(T,finish){
 const world=new T.Scene(), vm=new T.Scene(),fox579=foxRuntime579(T,world);
 // Lampu per scene. Three.js r155+ tidak lagi mengalikan lampu dengan π,
 // jadi intensitas di bawah memakai skala π agar 1.0 = terang penuh seperti shader game.
 const PI=Math.PI, rig=[];
 for(const scene of [world,vm]){
  const hemi=new T.HemisphereLight(0xffffff,0xffffff,1);
  const sun=new T.DirectionalLight(0xffffff,1);
  sun.position.set(1,3,2);
  scene.add(hemi,sun,sun.target);
  rig.push({hemi,sun,pov:scene===vm});
 }
 const L={dir:[0.33,0.8,0.5],sun:[1,0.96,0.88],amb:[0.55,0.58,0.62],gnd:[0.42,0.38,0.33],bright:1};
 const applyLights=()=>{
  for(const r of rig){
   const k=L.bright*PI;
   r.hemi.color.setRGB(L.amb[0],L.amb[1],L.amb[2]);
   r.hemi.groundColor.setRGB(L.gnd[0],L.gnd[1],L.gnd[2]);
   r.hemi.intensity=k*1.05;
   r.sun.color.setRGB(L.sun[0],L.sun[1],L.sun[2]);
   r.sun.intensity=k*1.1;
   // POV: arah lampu relatif ke kamera (senjata di tangan selalu tersorot dari atas-depan)
   if(r.pov)r.sun.position.set(0.35,0.75,0.55);else r.sun.position.set(L.dir[0],L.dir[1],L.dir[2]);
  }
 };
 applyLights();
 let envTex=null,envTried=false;
 const ensureEnv=(renderer)=>{
  if(envTried)return;envTried=true;
  try{
   const pm=new T.PMREMGenerator(renderer);
   const es=makeEnvScene(T);
   envTex=pm.fromScene(es,0.04).texture;
   pm.dispose();
   es.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
   world.environment=vm.environment=envTex;
   if('environmentIntensity' in world)world.environmentIntensity=vm.environmentIntensity=0.9;
  }catch(e){console.warn('[Weapon GLB] Environment map gagal dibuat:',e);}
 };
 // v5.17. Start only when a model is requested. One transfer at a time,
 // first-person before world models. Keep the built-in graphic until ready.
 let akRuntime,akLoad,lastRenderer;
 const ak565={
   ready:()=>akRuntime?.status()==="ready",
   prime(){
    akLoad??=import('./src/render/ak565.mjs?v=576').then(mod=>{
     akRuntime=mod.runtime(world,vm,data=>{
       const warm=()=>{
         if(!lastRenderer)return;
         try{
          ensureEnv(lastRenderer);
          const mesh=new T.Mesh(data.parts.get('2:body').geometry,data.game);
          const temp=new T.Scene();temp.add(mesh);
          lastRenderer.compile(temp,new T.PerspectiveCamera(),vm);
         }catch(err){console.warn('[AK17] Shader warmup skipped',err);}
       };
       (globalThis.requestIdleCallback||globalThis.setTimeout)(warm);
     });
     akRuntime.prime();
    }).catch(e=>console.warn('[AK17] Procedural mode',e));
   },
   drop(p,k){return akRuntime?.drop(p,k);},
   hold(...args){if(!akRuntime){this.prime();return false;}return akRuntime.hold(...args)}
 };
 // Load the optional FPS gloves independently from the weapon assets.
 let hands578, loading578=false, retry578=0;
 function fail578(e){
   hands578?.begin();hands578=null;retry578=Date.now()+30000;
   console.warn('[Emberclaw] Original gloves retained',e);
 }
 function prime578(){
   if(hands578||loading578||Date.now()<retry578)return;
   loading578=true;
   Promise.all([import("./src/render/hands578.mjs?v=660"),import("./vendor/feedworks/GLTFLoader.js")])
    .then(async ([mod,{GLTFLoader}])=>{
      const gltf=await new GLTFLoader().loadAsync("/Assets/models/arms/Emberclaw578.glb");
      hands578=mod.createHands(T,vm,gltf,prepareMaterials);
    }).catch(fail578).finally(()=>{loading578=false});
 }
 const gloves578={
   ready(){return !!hands578},
   prime:prime578,
   dress(...args){try{hands578?.dress(...args)}catch(e){fail578(e)}},
   setFox(on){hands578?.setFox(on)},
   hold(...args){
    if(!hands578){prime578();return false}
    try{hands578.weapon(...args);return true}catch(e){fail578(e);return false}
   },
   inspect(t,aspect){
    if(!hands578)return false;
    try{hands578.inspect(t,aspect);return true}catch(e){fail578(e);return false}
   }
 };
 // v5.77. Resolve the animation and the GLB once. A failed transfer never
 // removes the procedural knife or blocks the other weapon loaders.
 let rig577, pending577, retry577=0;
 function fail577(e){
  rig577?.begin();rig577=null;retry577=Date.now()+30000;
  console.warn("[Balisong] Using original Knife",e);
 }
 const knife577={
  prime(){
   if(rig577||pending577||Date.now()<retry577)return pending577;
   pending577=Promise.all([import("./src/render/balisong577.mjs?v=660"),
     import("./vendor/feedworks/GLTFLoader.js")]).then(async ([mod,{GLTFLoader}])=>{
       const c=await mod.loadBalisong(T,new GLTFLoader(),assetURL("Balisong577.glb")+"?v=577");
       rig577=mod.mount577(T,vm,world,c,prepareMaterials);
       retry577=0;
     }).catch(fail577).finally(()=>{pending577=null});
   return pending577;
  },
  view(a,options){
   if(!rig577){this.prime();return false}
   try{return rig577.viewHold(a,options,options.gloves?hands578:null)}catch(e){fail577(e);return false}
  },
  world(base){return rig577?.worldHold(base)||false},
  info(){return rig577?.info()||{ready:false,state:pending577?"Loading":retry577?"Fallback":"Idle"}}
 };
 let config={items:{}}, loaderPromise=null, pending=false, primedId=null;
 const cache=new Map(), used=[0,0], pool=[[],[]], queue=[];
 let current=null, completed=0, failed=0;
 function schedule(){
  if(pending || current || !queue.length)return;
  pending=true;
  // Let the current frame finish before starting a transfer.
  setTimeout(pump,0);
 }
 async function pump(){
  pending=false;
  if(current || !queue.length)return;
  const item=queue.shift();
  current=item;
  try{
   if(!loaderPromise)loaderPromise=import('/vendor/feedworks/GLTFLoader.js').then(m=>new m.GLTFLoader());
   const loader=await loaderPromise;
   const result=await loader.loadAsync(assetURL(item.file)+'?v=5.17');
   const root=result.scene;
   if(!root)throw Error('Empty GLB scene');
   prepareMaterials(T,root);
   const size=new T.Box3().setFromObject(root).getSize(new T.Vector3());
   const span=Math.max(size.x,size.y,size.z);
   if(!Number.isFinite(span)||span<1e-8)throw Error('Empty GLB geometry');
   item.scene=root;
   completed++;
  }catch(err){
   failed++;
   item.retryAt=Date.now()+30000;
   loaderPromise=null;
   console.warn('[Models] Default visual retained:',item.file,err);
  }finally{
   current=null;
   schedule();
  }
 }
 function ready(file,priority=false){
  let item=cache.get(file);
  if(item?.scene)return item.scene;
  if(item?.retryAt && Date.now()<item.retryAt)return null;
  if(!item || item.retryAt){
   item={file,scene:null,priority,retryAt:0};
   cache.set(file,item);
   if(priority)queue.unshift(item);else queue.push(item);
   schedule();
  }else if(priority&&!item.priority&&item!==current){
   const i=queue.indexOf(item);
   if(i>0){queue.splice(i,1);queue.unshift(item);}
   item.priority=true;
  }
  return null;
 }
 function prime(id){
  if(id==="knife")return knife577.prime();
  primedId=id;
  if(id==="ak17mk2")return ak565.prime();
  const entry=config.items[id];
  if(entry)ready(entry.file,true);
 }
 loadAllConfigs().then(c=>{
  config=c;
  if(primedId)prime(primedId);
 }).catch(err=>console.warn('[Models] Default visuals retained:',err));
 return {
  prime,ak565,knife577,gloves578,fox579,
  stats(){return {fox579:fox579.state(),hands578:hands578?.active()?"active":hands578?"ready":loading578?"loading":"fallback",balisong:knife577.info(),ak17:akRuntime?.status()||"idle",loaded:completed,queued:queue.length,inFlight:current?1:0,failed};},
  begin(){fox579.begin();hands578?.begin();rig577?.begin();akRuntime?.begin();for(let k=0;k<2;k++){for(let i=0;i<used[k];i++)pool[k][i].root.visible=false;used[k]=0;}},
  hold(base,id,isPOV,ads,tip){
   if(!Object.hasOwn(config.items,id))return false;
   const e=config.items[id], pose=isPOV?e.poses.pov:e.poses.world;
   if(!pose)return false;
   const a=ready(e.file,isPOV);if(!a)return false; // GLB belum siap → sementara model default
   const k=isPOV?1:0,i=used[k],scene=k?vm:world;
   let slot=pool[k][i];
   // Reuse existing clones if the order of actors changed.
   if(!slot||slot.id!==id||slot.asset!==a){
    for(let j=i+1;j<pool[k].length;j++){
     const candidate=pool[k][j];
     if(candidate.id===id&&candidate.asset===a){
      pool[k][j]=slot; pool[k][i]=slot=candidate; break;
     }
    }
   }
   if(!slot||slot.id!==id||slot.asset!==a){
    if(slot)scene.remove(slot.root);
    const root=new T.Group();root.matrixAutoUpdate=false;
    const model=buildModel(T,a,e.length);root.add(model);scene.add(root);
    slot=pool[k][i]={id,asset:a,root,model};
   }
   // Clones share the asset materials. Apply the finish to the source once.
   finish?.(a,true);
   let p=pose;
   if(isPOV&&e.poses.ads&&ads>0){const t=Math.min(1,ads),b=e.poses.ads,lerp=(x,y)=>x+(y-x)*t;p={position:p.position.map((n,j)=>lerp(n,b.position[j])),rotation:p.rotation.map((n,j)=>n+(((b.rotation[j]-n+540)%360+360)%360-180)*t),scale:lerp(p.scale,b.scale)};}
   applyPose(T,slot.model,e,p);
   if(tip&&e.markers?.muzzle){
     // The editor places the marker under normalized. Resolve it in grip space.
     const {normalized,facing}=slot.model.userData;
     const point=new T.Vector3().fromArray(e.markers.muzzle);
     for(const node of [normalized,facing,slot.model]){
       node.updateMatrix();point.applyMatrix4(node.matrix);
     }
     point.toArray(tip);
   }
   slot.root.matrix.fromArray(base);slot.root.matrixWorldNeedsUpdate=true;slot.root.visible=true;used[k]++;return true;
  },
  /* Opsional: ikuti lampu map. light = frame.light dari game { dir, color, ambient, ground }.
     Tanpa dipanggil, senjata memakai lampu netral siang hari.                                  */
  setLighting(light,brightness){
   if(light){
    const ok=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
    if(ok(light.dir))L.dir=light.dir;
    if(ok(light.color))L.sun=light.color;
    if(ok(light.ambient))L.amb=light.ambient;
    if(ok(light.ground))L.gnd=light.ground;
   }
   if(Number.isFinite(brightness))L.bright=Math.min(2,Math.max(0.3,brightness));
   applyLights();
  },
  // The native path reads the exact same pooled clones and ADS poses as WebGL.
  visitMeshes(pov,visit){
   if(!used[pov?1:0]&&!akRuntime?.active(+pov)&&!rig577?.active(pov)&&!(pov&&hands578?.active())&&!(!pov&&fox579.active()))return;
   const scene=pov?vm:world;
   scene.updateMatrixWorld(true);
   scene.traverseVisible(o=>{if(o.isMesh) visit(o);});
  },
  draw(renderer,camera,pov){
   lastRenderer=renderer;
   if(!used[pov?1:0]&&!akRuntime?.active(+pov)&&!rig577?.active(pov)&&!(pov&&hands578?.active())&&!(!pov&&fox579.active()))return;
   ensureEnv(renderer);
   const old=renderer.autoClear,oldSort=renderer.sortObjects;
   renderer.autoClear=false;
   renderer.sortObjects=true;   // v5.14.3: game mematikan sorting; kaca butuh urutan (solid dulu, lalu kaca)
   try{renderer.render(pov?vm:world,camera);}finally{renderer.autoClear=old;renderer.sortObjects=oldSort;}
  }
 };
}
