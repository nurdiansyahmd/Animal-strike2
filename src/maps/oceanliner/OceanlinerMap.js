/* Oceanliner - original procedural Three.js yacht, no Blender/GLB. */
export const OCEANLINER_CONFIG = Object.freeze({
  ship: { length: 104, width: 32, deckY: 0, poolLength: 12, poolWidth: 6 },
  ocean: { waveHeight: 0.65, waveSpeed: 1, foamIntensity: 0.48, waterColor: [0.045, 0.30, 0.43], sunReflection: 1.1 },
  lighting: { sunIntensity: 2.0, ambientIntensity: 1.3 },
  performance: { oceanSegments: 128, oceanSize: 1800 },
});
export function createOceanliner(T, cfg = OCEANLINER_CONFIG) {
  const scene = new T.Scene();
  const mat = (color, metalness = 0, roughness = 0.65) => new T.MeshStandardMaterial({color, metalness, roughness});
  const white=mat(0xf0f4f5,.12,.38), rail=mat(0xb7c6cc,.82,.24), wood=mat(0xa58b68,0,.72),
    dark=mat(0x263b4c,.32,.35), glass=mat(0x7eb9cb,.12,.18), sofa=mat(0xc6bca9,0,.86),
    teal=mat(0x3d8398,.12,.3), cushion=mat(0xdce5e5,0,.8);
  const amb=new T.HemisphereLight(0xdceeff,0x36505a,cfg.lighting.ambientIntensity),sun=new T.DirectionalLight(0xffefd3,cfg.lighting.sunIntensity);
  sun.position.set(85,120,-75);scene.add(amb,sun);
  const add=(geom,material,x,y,z,group=scene)=>{const m=new T.Mesh(geom,material);m.position.set(x,y,z);group.add(m);return m;};
  const box=(x,y,z,sx,sy,sz,material,group)=>add(new T.BoxGeometry(sx,sy,sz),material,x,y,z,group);
  // Hull: custom elliptical bow/stern with a keel, 104 m length x 32 m beam.
  const verts=[],faces=[],N=48;
  const section=(y,shrink)=>{
    for(let i=0;i<=N;i++){
      const a=2*Math.PI*i/N;
      const x=52+Math.cos(a)*51*shrink;
      const z=16+Math.sin(a)*15*shrink;
      verts.push(x,y,z);
    }
  };
  section(-5,0.76);section(-1.25,1);section(-0.15,0.96);
  for(let k=0;k<2;k++)for(let i=0;i<N;i++){
    const a=k*(N+1)+i,b=a+N+1;
    faces.push(a,b,a+1,b,b+1,a+1);
  }
  const hullGeo=new T.BufferGeometry();hullGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3));hullGeo.setIndex(faces);hullGeo.computeVertexNormals();
  const hull=add(hullGeo,white.clone(),0,0,0);hull.material.side=T.DoubleSide;
  // Main teak deck, pool at midship, two symmetrical long exterior lanes.
  box(52,-.13,16,100,.26,27,wood);
  // Safety rails: visible narrow steel bars. Solid grid perimeter provides player boundary.
  for(const z of [1.5,30.5]){
    for(let x=3;x<=101;x+=3.2)box(x,.69,z,.075,1.4,.075,rail);
    box(52,1.36,z,99,.075,.10,rail);
    box(52,.78,z,99,.035,.06,rail);
  }
  for(const x of [2,102]){
    for(let z=3;z<=29;z+=2.7)box(x,.69,z,.075,1.4,.075,rail);
    box(x,1.36,16,.10,.075,27,rail);
  }
  // Grid-aligned superstructure: x 34..70, z 8/22 walls, height 2.4 m.
  for(let x=17;x<35;x++)for(const z of [4,11]){
    if([20,27,33].includes(x))continue;
    box(x*2+1,1.2,z*2+1,2,2.4,2,white);
  }
  for(let z=5;z<11;z++)for(const x of [17,34]){
    if([6,9].includes(z))continue;
    box(x*2+1,1.2,z*2+1,2,2.4,2,white);
  }
  for(let x=19;x<33;x++){
    if([22,29].includes(x))continue;
    box(x*2+1,1.2,15,2,2.4,2,white);
  }
  // Glass walls and frames above the lounge, with open ground-level entrances.
  for(let x=35;x<=69;x+=3){
    box(x,2.7,8.1,.10,.75,.08,rail);
    box(x,2.7,23.9,.10,.75,.08,rail);
  }
  box(52,3.15,16,38,.22,17,white);
  box(52,3.55,16,35,.20,15,dark);
  // Decorative upper observation balcony, not navigable in this first gameplay build.
  box(52,4.0,16,20,.18,10,wood);
  for(let x=43;x<=61;x+=2){box(x,4.55,11.1,.055,1.1,.055,rail);box(x,4.55,20.9,.055,1.1,.055,rail);}
  box(52,5.05,11.1,20,.08,.06,rail);box(52,5.05,20.9,20,.08,.06,rail);
  // Pool visual, inside collision-restricted 12 x 6 m footprint.
  const poolX=52,poolZ=19;
  box(poolX,-.04,poolZ,12,.09,6,white);
  box(poolX,-.025,poolZ,11.4,.015,5.4,teal);
  const waterMat=new T.MeshPhysicalMaterial({color:0x47bbd3,roughness:.08,metalness:0,transparent:true,opacity:.77,depthWrite:false,clearcoat:1,clearcoatRoughness:.06});
  const poolWater=box(poolX,.025,poolZ,11.1,.018,5.1,waterMat);
  for(const z of [15.8,22.2])box(poolX,.12,z,12.7,.16,.32,white);
  for(const x of [45.8,58.2])box(x,.12,poolZ,.32,.16,6.4,white);
  // Poolside loungers and tables, decorative and low enough to avoid surprise bullet blockers.
  for(const [x,z] of [[44,25],[50,25],[56,25],[62,25],[44,13],[62,13]]){
    box(x,.22,z,1.2,.12,2.0,sofa);
    box(x,.39,z+.72,1.2,.3,.55,cushion);
  }
  // Cover aligns exactly with 'x' tiles in the grid.
  const covers=[[10,4],[12,11],[15,7],[37,5],[40,11],[44,7],[8,9],[43,3],[36,12],[14,12],[38,9],[6,6],[47,9],[19,9],[32,9]];
  for(const [x,z] of covers){
    const px=x*2+1,pz=z*2+1;
    box(px,.52,pz,1.8,1.04,1.8,wood);
    box(px,1.05,pz,1.84,.08,1.84,white);
  }
  // Dining, galley and lounge details inside the partitioned cabin.
  for(const [x,z] of [[39,11],[43,11],[61,11],[65,11],[39,19],[65,19]]){
    box(x,.43,z,1.5,.09,.9,sofa);
    for(const dx of [-.55,.55])box(x+dx,.21,z,.12,.42,.12,dark);
  }
  for(const [x,z] of [[41,17],[45,17],[59,17],[63,17]])box(x,.55,z,1.1,1.1,.65,white);
  for(const x of [37,67])box(x,1.05,15,.7,2.1,1.4,teal);
  // Portholes on hull sides.
  const ring=mat(0x94a8b0,.85,.2);
  for(const z of [1.2,30.8])for(let x=12;x<96;x+=8){
    const m=add(new T.TorusGeometry(.45,.085,8,16),ring,x,-2.0,z);
    m.rotation.x=Math.PI/2;
    add(new T.CircleGeometry(.39,16),glass,x,-2,z).rotation.x=z<16?Math.PI/2:-Math.PI/2;
  }
  // Large Gerstner wave plane, low tessellation and GPU-only animation.
  const oceanGeom=new T.PlaneGeometry(cfg.performance.oceanSize,cfg.performance.oceanSize,cfg.performance.oceanSegments,cfg.performance.oceanSegments);
  oceanGeom.rotateX(-Math.PI/2);
  const oceanMat=new T.ShaderMaterial({
    uniforms:{uTime:{value:0},uWave:{value:cfg.ocean.waveHeight},uSpeed:{value:cfg.ocean.waveSpeed},uFoam:{value:cfg.ocean.foamIntensity},uColor:{value:new T.Vector3(...cfg.ocean.waterColor)},uSun:{value:cfg.ocean.sunReflection}},
    vertexShader:`uniform float uTime,uWave,uSpeed; varying vec3 vWorld;varying vec3 vNormal;varying float vCrest;
      vec3 wave(vec2 p,vec2 dir,float freq,float amp,float speed,float steep){float a=dot(normalize(dir),p)*freq+uTime*uSpeed*speed;return vec3(normalize(dir).x*steep*amp*cos(a),amp*sin(a),normalize(dir).y*steep*amp*cos(a));}
      void main(){vec3 p=position;vec2 q=p.xz;vec3 w=wave(q,vec2(1.,.35),.075,uWave,.65,.32)+wave(q,vec2(-.4,1.),.13,uWave*.37,1.1,.22)+wave(q,vec2(.7,-1.),.24,uWave*.16,1.6,.14)+wave(q,vec2(1.,1.),.38,uWave*.07,2.2,.09);p+=w;vCrest=w.y;float e=.35;vec2 dx=vec2(e,0.),dz=vec2(0.,e);float hx=wave(q+dx,vec2(1.,.35),.075,uWave,.65,.32).y+wave(q+dx,vec2(-.4,1.),.13,uWave*.37,1.1,.22).y;float hz=wave(q+dz,vec2(1.,.35),.075,uWave,.65,.32).y+wave(q+dz,vec2(-.4,1.),.13,uWave*.37,1.1,.22).y;vNormal=normalize(vec3((w.y-hx)/e,1.,(w.y-hz)/e));vec4 wp=modelMatrix*vec4(p,1.);vWorld=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`,
    fragmentShader:`uniform float uTime,uWave,uFoam,uSun;uniform vec3 uColor;varying vec3 vWorld,vNormal;varying float vCrest;
      void main(){vec3 N=normalize(vNormal+vec3(sin(vWorld.x*.8+uTime)*.08,0.,cos(vWorld.z*.7-uTime*.8)*.08));vec3 V=normalize(cameraPosition-vWorld);vec3 L=normalize(vec3(.4,.85,-.3));float fr=pow(1.-max(dot(N,V),0.),3.);float diff=max(dot(N,L),0.);float glint=pow(max(dot(reflect(-L,N),V),0.),90.)*uSun;float ripple=sin(vWorld.x*.55+uTime*1.5)*sin(vWorld.z*.72-uTime*1.2)*.03;float foam=smoothstep(uWave*.62,uWave*.98,vCrest)*uFoam;float shore=1.-smoothstep(10.,18.,min(abs(vWorld.z-16.),min(abs(vWorld.x-52.),100.)));foam=max(foam,shore*.04);vec3 c=uColor*(.58+.4*diff)+vec3(.23,.41,.52)*fr+vec3(1.,.9,.66)*glint+vec3(ripple);c=mix(c,vec3(.78,.91,.93),foam);gl_FragColor=vec4(c,1.);}`,
    side:T.DoubleSide,
  });
  const ocean=add(oceanGeom,oceanMat,52,-2.6,16);ocean.frustumCulled=false;
  // Sky/horizon. Scene background uses the game's sky color; no external textures.
  scene.background=null; // Use the dynamic game sky without clearing the target.
  scene.fog=new T.FogExp2(0x8bbddc,.0018);
  return {scene,update(time,f){
    const u=oceanMat.uniforms;
    u.uTime.value=f?.climate?.[0]??time;
    const rain=f?.field?.[3]||0;
    u.uWave.value=cfg.ocean.waveHeight*(1+.42*rain);
    u.uFoam.value=cfg.ocean.foamIntensity*(1+.84*rain);
    if(f?.light){
      sun.color.setRGB(...f.light.color);
      sun.position.set(...f.light.dir).multiplyScalar(120);
      amb.color.setRGB(...f.light.ambient).multiplyScalar(1.67);
      scene.fog.color.setRGB(...f.fog.color);
      scene.fog.density=f.fog.density*.6;
      u.uSun.value=cfg.ocean.sunReflection*f.light.color[0];
      u.uColor.value.set(...cfg.ocean.waterColor).multiplyScalar(1-.47*f.climate[3]-.18*rain);
    }
    poolWater.material.opacity=.75+.04*Math.sin(time*1.5);}};
}
