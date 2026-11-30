import {ROOT,kinds,defaultPose,validFile,assetURL,readConfig,buildModel,applyPose} from './weapon-sync.mjs';
const $=id=>document.getElementById(id), status=(s,error=false)=>{$('status').textContent=s;$('status').classList.toggle('err',error);};
const labels=['Primary Weapon','Secondary Weapon','Melee','Grenade','Smoke Grenade'];
const put=(el,arr)=>el.replaceChildren(...arr.map(([k,v])=>new Option(v,k)));
const field=(id,fn,min,max,step,label)=>{const a=[];for(let i=0;i<3;i++){const n=document.createElement('input');n.type='number';n.min=min;n.max=max;n.step=step;n.setAttribute('aria-label',`${label} ${'XYZ'[i]}`);n.addEventListener('input',()=>{if(n.value!==''&&n.validity.valid)fn(i,+n.value);});a.push(n);$(id).append(n);}return a;};
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
(async()=>{
 let T,Loader;
 try{[T,{GLTFLoader:Loader}]=await Promise.all([import('/vendor/three.module.js'),import('/vendor/feedworks/GLTFLoader.js')]);}
 catch(e){throw Error('Three.js / GLTFLoader tidak ditemukan. Pertahankan folder vendor dari project. '+e.message);}
 const response=await fetch('/weapon-catalog.json');if(!response.ok)throw Error('weapon-catalog.json tidak ditemukan.');const catalog=await response.json();
 const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(2,devicePixelRatio));$('stage').prepend(renderer.domElement);
 const scene=new T.Scene();scene.background=new T.Color(0x152338);
 scene.add(new T.HemisphereLight(0xeaf3ff,0x777067,1.8));const light=new T.DirectionalLight(0xfff1dc,2);light.position.set(1,3,2);scene.add(light);
 const grid=new T.GridHelper(8,16,0x4c6986,0x304360);scene.add(grid);
 const cam=new T.PerspectiveCamera(68,1,.01,30),base=new T.Group(),body=new T.Group(),hand=new T.Group();scene.add(base,body);base.add(hand);
 const box=(g,color,x,y,z,w,h,d)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}));m.position.set(x,y,z);g.add(m);return m;};
 box(body,0x5279a5,0,1.13,0,.47,.68,.34);box(body,0xd3c0a2,0,1.71,0,.39,.39,.37);box(body,0xd3c0a2,-.13,1.98,0,.095,.17,.12);box(body,0xd3c0a2,.13,1.98,0,.095,.17,.12);box(body,0x25394f,-.13,.53,0,.17,.55,.18);box(body,0x25394f,.13,.53,0,.17,.55,.18);
 box(hand,0xd3c0a2,.01,-.045,.02,.085,.08,.09);const arm=box(hand,0x5279a5,.035,-.12,.15,.085,.085,.2);arm.rotation.x=.5;
 const axes=new T.AxesHelper(.22);base.add(axes);
 const marker=new T.Mesh(new T.SphereGeometry(.016,12,8),new T.MeshBasicMaterial({color:0xffc33e,depthTest:false}));marker.renderOrder=3;
 const load=new Loader(),config={version:1,items:Object.create(null)},drafts=Object.create(null);
 try{const r=await fetch(ROOT+'weapons.json',{cache:'no-cache'});if(r.ok)Object.assign(config.items,readConfig(await r.json()).items);}catch(e){status(e.message,true);}
 let id,entry,asset,model,view='pov',token=0,orbit=.9,elev=.2,distance=3.1,moving=false,dirty=false,source='';
 const current=()=>entry.poses[view]??=defaultPose();
 const edited=()=>{dirty=true;};
 function modelReset(){if(model)base.remove(model);model=null;if(asset){model=buildModel(T,asset,entry.length);base.add(model);model.userData.normalized.add(marker);}}
 function setView(v){view=v;document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));$('cross').hidden=v==='world';sync();}
 function sync(){if(!entry)return;const p=current();$('file').value=entry.file;$('length').value=entry.length;$('forward').value=entry.forward;$('scale').value=p.scale;$('copy').disabled=view==='pov';const mk=entry.markers[$('marker').value]||[0,0,0];for(let i=0;i<3;i++){gp[i].value=entry.grip[i];pp[i].value=p.position[i];rp[i].value=p.rotation[i];mp[i].value=mk[i];}}
 const gp=field('grip',(i,v)=>{entry.grip[i]=v;edited();},-3,3,.001,'Pivot');
 const pp=field('position',(i,v)=>{current().position[i]=v;edited();},-4,4,.001,'Posisi');
 const rp=field('rotation',(i,v)=>{current().rotation[i]=v;edited();},-720,720,.1,'Rotasi');
 const mp=field('markerCoords',(i,v)=>{(entry.markers[$('marker').value]??=[0,0,0])[i]=v;edited();},-3,3,.001,'Marker');
 function fileState(){const next=$('file').value.trim();if(next!==entry.file){entry.file=next;edited();}}
 $('file').onchange=()=>{fileState();token++;asset=null;modelReset();source='';status('Klik Muat dari folder untuk melihat file ini.');};
 function selectItem(){token++;id=$('item').value;const d=catalog[id];if(!d)return;entry=drafts[id]??=structuredClone(config.items[id]??{type:d.type,file:id+'.glb',length:d.type==='melee'?1.1:d.type==='primary'?.85:.19,forward:'-z',grip:[0,0,0],poses:{pov:defaultPose(),world:defaultPose()},markers:{}});
  if(id==='sword'&&!config.items[id]&&!entry.swordSeeded){entry.forward='-y';entry.grip=[0,entry.length*.34,0];entry.swordSeeded=true;}
  asset=null;source='';modelReset();const gun=d.type==='primary'||d.type==='secondary';document.querySelector('[data-view="ads"]').disabled=!gun;$('markerBox').hidden=!gun;setView('pov');status('Pilih file model untuk '+d.name+'.');}
 function selectType(preferred){const type=$('kind').value;put($('item'),Object.entries(catalog).filter(([,d])=>d.type===type).map(([k,d])=>[k,d.name+' ('+k+')']));if(typeof preferred==='string'&&catalog[preferred]?.type===type)$('item').value=preferred;selectItem();}
 function persist(){fileState();if(!validFile(entry.file))throw Error('Nama file tidak valid. Gunakan nama .glb tanpa path.');if(!asset||source!==entry.file)throw Error('Muat model dengan nama yang sama sebelum menyimpan.');const clean=readConfig({version:1,items:{...config.items,[id]:entry}});if(!clean.items[id])throw Error('Setelan pose atau model tidak valid.');config.items[id]=clean.items[id];return JSON.stringify(clean,null,2)+'\n';}
 async function openAsset(local){fileState();if(!validFile(entry.file))throw Error('Masukkan nama tujuan dengan ekstensi .glb.');const key=++token,file=entry.file;status('Memuat '+file+'…');let data;
  if(local){const bytes=await local.arrayBuffer();if(bytes.byteLength<20||new DataView(bytes).getUint32(0,true)!==0x46546c67)throw Error('File bukan GLB biner.');data=await new Promise((ok,no)=>load.parse(bytes,ROOT,ok,no));}
  else data=await load.loadAsync(assetURL(file));
  if(key!==token)return;asset=data.scene;modelReset();source=file;status('Model siap: '+file+(local?' · salin file .glb ke folder game sebelum deploy.':''));}
 const safe=fn=>async(...args)=>{try{await fn(...args);}catch(e){status(e.message,true);}};
 $('load').onclick=safe(()=>openAsset());$('browse').onclick=()=>$('local').click();$('local').onchange=safe(async()=>{const f=$('local').files[0];$('local').value='';if(!f)return;$('file').value=f.name.replace(/\.txt$/i,'.glb');await openAsset(f);});
 $('length').oninput=()=>{const n=$('length');if(n.value&&n.validity.valid){entry.length=+n.value;modelReset();edited();}};
 $('scale').oninput=()=>{const n=$('scale');if(n.value&&n.validity.valid){current().scale=+n.value;edited();}};
 $('forward').onchange=()=>{entry.forward=$('forward').value;edited();};$('auto').onclick=()=>{if(model){entry.forward=model.userData.axis;sync();edited();}};
 $('flip').onclick=()=>{entry.forward=entry.forward.startsWith('-')?entry.forward.slice(1):'-'+entry.forward;sync();edited();};
 $('marker').onchange=sync;$('kind').onchange=selectType;$('item').onchange=selectItem;
 $('reset').onclick=()=>{entry.poses[view]=defaultPose();sync();edited();};$('copy').onclick=()=>{entry.poses[view]=JSON.parse(JSON.stringify(entry.poses.pov));sync();edited();};
 document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
 $('cameraReset').onclick=()=>{orbit=.9;elev=.2;distance=3.1;};$('motion').onclick=()=>{moving=!moving;$('motion').classList.toggle('active',moving);};
 const stage=$('stage');let drag=null;
 stage.onpointerdown=e=>{if(e.button!==0)return;drag=[e.clientX,e.clientY];stage.setPointerCapture(e.pointerId);};
 stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=()=>drag=null;
 stage.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY];const mode=$('tool').value,p=current(),i=$('axis').selectedIndex;
  if(mode==='orbit'){if(view==='world'){orbit-=dx*.012;elev=clamp(elev+dy*.01,-.7,.9);}return;}
  if(mode==='scale')p.scale=+(clamp(p.scale*Math.exp(dx*.009),.01,8)).toFixed(3);
  else {const r=mode==='rotation',v=r?720:4;p[mode][i]=+clamp(p[mode][i]+(i===1?-dy:dx)*(r?.5:.002),-v,v).toFixed(3);}
  edited();sync();};
 stage.addEventListener('wheel',e=>{if(view!=='world')return;e.preventDefault();distance=clamp(distance*Math.exp(e.deltaY*.001),1,8);},{passive:false});
 $('import').onclick=()=>$('json').click();$('json').onchange=safe(async()=>{const f=$('json').files[0];$('json').value='';if(!f)return;const data=readConfig(JSON.parse(await f.text()));Object.assign(config.items,data.items);for(const k of Object.keys(data.items))delete drafts[k];selectType(id);status('JSON digabung. Muat model untuk item yang dipilih.');});
 function download(text){const u=URL.createObjectURL(new Blob([text],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='weapons.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),4000);}
 $('export').onclick=safe(()=>{download(persist());dirty=false;status('Unduhan weapons.json siap. Simpan ke Assets/models/weapons/.');});
 const localHost=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 $('save').disabled=!localHost||typeof window.showSaveFilePicker!=='function';
 $('save').onclick=safe(async()=>{const text=persist();try{const f=await showSaveFilePicker({suggestedName:'weapons.json',types:[{description:'Weapon presets',accept:{'application/json':['.json']}}]});const w=await f.createWritable();await w.write(text);await w.close();dirty=false;status('File tersimpan. Pastikan lokasinya Assets/models/weapons/weapons.json.');}catch(e){if(e.name!=='AbortError')throw e;}});
 addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
 put($('kind'),kinds.map((k,i)=>[k,labels[i]]));put($('forward'),['x','-x','y','-y','z','-z'].map(k=>[k,k.toUpperCase()]));$('kind').value='melee';selectType('sword');
 const ro=new ResizeObserver(()=>{const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);cam.aspect=w/Math.max(1,h);cam.updateProjectionMatrix();});ro.observe(stage);
 function frame(t){requestAnimationFrame(frame);const w=catalog[id], world=view==='world', a=view==='ads',p=current();const anim=moving?Math.sin(t*.006):0;
  body.visible=grid.visible=world;cam.fov=world?45:68;
  if(world){cam.position.set(Math.sin(orbit)*distance,1.25+Math.sin(elev)*distance,Math.cos(orbit)*distance);cam.lookAt(.1,1.18,0);base.position.set(.2,1.3,-.38);base.rotation.set((w.type==='melee'||w.type==='grenade'||w.type==='smoke'?.5:0)+anim*.5,0,0,'YXZ');}
  else {cam.position.set(0,0,0);cam.rotation.set(0,0,0);const h=w.hip;base.position.set(a?0:h[0],a?w.adsY:h[1]+anim*.012,h[2]-(a?.06:0));base.rotation.set(h[3]+anim*.32,h[4],h[5],'YXZ');}
  cam.updateProjectionMatrix();if(model){applyPose(T,model,entry,p);marker.visible=$('markerBox').open&&!$('markerBox').hidden;marker.position.fromArray(entry.markers[$('marker').value]||[0,0,0]);}renderer.render(scene,cam);
 }
 requestAnimationFrame(frame);safe(()=>openAsset())();
})().catch(e=>status(e.message,true));
