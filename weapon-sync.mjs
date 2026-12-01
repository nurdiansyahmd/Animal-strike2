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
export function makeWeaponRuntime(T){
 const world=new T.Scene(), vm=new T.Scene();
 for(const scene of [world,vm]){scene.add(new T.HemisphereLight(0xeaf3ff,0x777067,1.8));const light=new T.DirectionalLight(0xfff1dc,2);light.position.set(1,3,2);scene.add(light);}
 let config={items:{}},loader=null;
 const cache=new Map(),used=[0,0],pool=[[],[]];
 // Memuat GLB sekali, hasil disimpan di cache
 const ready=(file)=>{
  if(!cache.has(file)){
   const state={scene:null};cache.set(file,state);
   loader??=import('/vendor/feedworks/GLTFLoader.js').then(m=>new m.GLTFLoader());
   loader.then(l=>l.loadAsync(assetURL(file)))
    .then(g=>{buildModel(T,g.scene,1);state.scene=g.scene;console.info('[Weapon GLB] Model dimuat:',file);})
    .catch(e=>console.warn('[Weapon GLB] Fallback:',file,e));
  }
  return cache.get(file).scene;
 };
 loadAllConfigs().then(c=>{
  config=c;
  // PRELOAD: semua GLB langsung dimuat saat game dibuka
  for(const e of Object.values(c.items))ready(e.file);
 });
 return {
  begin(){for(let k=0;k<2;k++){for(let i=0;i<used[k];i++)pool[k][i].root.visible=false;used[k]=0;}},
  hold(base,id,isPOV,ads){
   if(!Object.hasOwn(config.items,id))return false;
   const e=config.items[id], pose=isPOV?e.poses.pov:e.poses.world;
   if(!pose)return false;
   const a=ready(e.file);if(!a)return false; // GLB belum siap → sementara model default
   const k=isPOV?1:0,i=used[k],scene=k?vm:world;
   let slot=pool[k][i];
   // dibangun ulang bila senjata ATAU asset berubah (mis. GLB baru selesai dimuat)
   if(!slot||slot.id!==id||slot.asset!==a){
    if(slot)scene.remove(slot.root);
    const root=new T.Group();root.matrixAutoUpdate=false;
    const model=buildModel(T,a,e.length);root.add(model);scene.add(root);
    slot=pool[k][i]={id,asset:a,root,model};
   }
   let p=pose;
   if(isPOV&&e.poses.ads&&ads>0){const t=Math.min(1,ads),b=e.poses.ads,lerp=(x,y)=>x+(y-x)*t;p={position:p.position.map((n,j)=>lerp(n,b.position[j])),rotation:p.rotation.map((n,j)=>n+(((b.rotation[j]-n+540)%360+360)%360-180)*t),scale:lerp(p.scale,b.scale)};}
   applyPose(T,slot.model,e,p);slot.root.matrix.fromArray(base);slot.root.matrixWorldNeedsUpdate=true;slot.root.visible=true;used[k]++;return true;
  },
  draw(renderer,camera,pov){if(!used[pov?1:0])return;const old=renderer.autoClear;renderer.autoClear=false;try{renderer.render(pov?vm:world,camera);}finally{renderer.autoClear=old;}}
 };
}
