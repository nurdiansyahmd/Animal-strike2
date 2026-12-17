// Animal Strike 5.21. Attributes and lighting use the same units as the WebGL renderer.
// Three.js uses GL clip coordinates. Remap z once, after projection, including shadows.
export const sceneShader = /* wgsl */ `
struct Frame {
  vp: mat4x4f, invVP: mat4x4f, sunVP: mat4x4f,
  eyeFog: vec4f, sunBrightness: vec4f, sunColorFlash: vec4f,
  ambientCount: vec4f, groundDetail: vec4f, fogSpec: vec4f,
  horizonSun: vec4f, zenithSoft: vec4f, options: vec4f,
  lamp: array<vec4f,8>, power: array<vec4f,8>
}
@group(0) @binding(0) var<uniform> u: Frame;
@group(0) @binding(1) var shadowTex: texture_depth_2d;
@group(0) @binding(2) var shadowSampler: sampler_comparison;
@group(1) @binding(0) var albedo: texture_2d<f32>;
@group(1) @binding(1) var texSampler: sampler;

struct Vertex {
  @location(0) p: vec3f, @location(1) n: vec3f,
  @location(2) x: vec4f, @location(3) y: vec4f, @location(4) z: vec4f,
  @location(5) t: vec4f, @location(6) col: vec4f
}
struct Surface {
  @builtin(position) clip: vec4f,
  @location(0) world: vec3f, @location(1) normal: vec3f,
  @location(2) color: vec4f, @location(3) local: vec3f,
  @location(4) scale: vec3f, @location(5) localN: vec3f
}
fn clipZ(p: vec4f) -> vec4f { return vec4f(p.xy, (p.z+p.w)*0.5, p.w); }
fn model(v: Vertex) -> mat4x4f { return mat4x4f(v.x,v.y,v.z,v.t); }
fn mappedNormal(v: Vertex) -> vec3f {
  let a=v.x.xyz; let b=v.y.xyz; let c=v.z.xyz;
  let det=dot(a,cross(b,c));
  let n=mat3x3f(cross(b,c),cross(c,a),cross(a,b))*v.n;
  return normalize(select(n,-n,det<0.0));
}
@vertex fn mainVS(v: Vertex) -> Surface {
  let p=model(v)*vec4f(v.p,1.0);
  let size=vec3f(length(v.x.xyz),length(v.y.xyz),length(v.z.xyz));
  return Surface(clipZ(u.vp*p),p.xyz,mappedNormal(v),v.col,v.p,size,v.n);
}
struct ShadowOut { @builtin(position) clip: vec4f, @location(0) mode: f32 }
@vertex fn shadowVS(v: Vertex) -> ShadowOut {
  return ShadowOut(clipZ(u.sunVP*(model(v)*vec4f(v.p,1.0))),v.col.w);
}
@fragment fn shadowFS(v: ShadowOut) {
  if ((v.mode>0.5 && v.mode<1.5) || (v.mode>3.5 && v.mode<4.5)) { discard; }
}
fn sunVisibility(pos: vec3f, n: vec3f, l: f32) -> f32 {
  if (u.options.x<1.0 || l<=0.0) { return 1.0; }
  let p=u.sunVP*vec4f(pos+n*(0.025+0.06*(1.0-l)),1.0);
  let st=p.xyz/p.w*vec3f(0.5,-0.5,0.5)+0.5;
  if (any(st<vec3f(0.0)) || any(st>vec3f(1.0))) { return 1.0; }
  var total=0.0;
  for (var i=-1; i<=1; i++) {
    for (var j=-1; j<=1; j++) {
      let uv=st.xy+vec2f(f32(i),f32(j))*(1.3*u.zenithSoft.w/u.options.x);
      total+=textureSampleCompareLevel(shadowTex,shadowSampler,uv,st.z-0.0004);
    }
  }
  return total/9.0;
}
fn tone(c: vec3f) -> vec3f {
  let excess=max(c-0.82,vec3f(0.0));
  let t=c-excess+excess/(1.0+excess*1.8);
  let lum=dot(t,vec3f(0.299,0.587,0.114));
  return max(mix(vec3f(lum),t,1.07),vec3f(0.0))*u.sunBrightness.w;
}
fn hash(p: vec3f) -> f32 {
  let q=fract(p*0.3183099+0.1)*17.0;
  return fract(q.x*q.y*q.z*(q.x+q.y+q.z));
}
fn noise(p: vec3f) -> f32 {
  let a=floor(p); let k=smoothstep(vec3f(0.0),vec3f(1.0),fract(p));
  let x=vec3f(1,0,0); let y=x.zxy; let z=x.yzx;
  let lo=mix(mix(hash(a),hash(a+x),k.x),mix(hash(a+y),hash(a+y+x),k.x),k.y);
  let hi=mix(mix(hash(a+z),hash(a+z+x),k.x),mix(hash(a+z+y),hash(a+z+y+x),k.x),k.y);
  return mix(lo,hi,k.z);
}
fn fogFactor(p: vec3f) -> f32 {
  let d=distance(p,u.eyeFog.xyz)*u.eyeFog.w;
  return 1.0-exp(-pow(max(d,0.0),1.35));
}
fn shade(c: vec3f, n: vec3f, p: vec3f, rounded: bool) -> vec3f {
  let sun=u.sunBrightness.xyz; let eye=normalize(u.eyeFog.xyz-p);
  let nd=dot(n,sun);
  let diffuse=max(select(nd,(nd+0.18)/1.18,rounded),0.0);
  let direct=diffuse*sunVisibility(p,n,diffuse);
  let fill=mix(u.groundDetail.rgb,u.ambientCount.rgb,n.y*0.5+0.5)*1.08;
  var lit=c*(u.sunColorFlash.rgb*direct+fill+u.sunColorFlash.w);
  lit+=u.sunColorFlash.rgb*pow(max(dot(n,normalize(sun+eye)),0.0),40.0)*u.fogSpec.w*direct;
  if (rounded) { lit+=c*u.ambientCount.rgb*0.35*pow(max(0.0,1.0-dot(n,eye)),2.5); }
  for (var i=0u; i<u32(u.ambientCount.w); i++) {
    let delta=u.lamp[i].xyz-p; let d=length(delta)+0.0001;
    let k=clamp(1.0-d/max(u.lamp[i].w,0.0001),0.0,1.0);
    lit+=c*u.power[i].rgb*k*k*max(dot(n,delta/d)*0.75+0.25,0.0);
  }
  return tone(mix(lit,u.fogSpec.rgb,fogFactor(p)));
}
@fragment fn mainFS(v: Surface) -> @location(0) vec4f {
  var c=v.color.rgb; let m=v.color.w;
  let n=normalize(v.normal);
  if (m>7.5) {
    let eye=normalize(u.eyeFog.xyz-v.world);
    let rim=pow(max(1.0-abs(dot(n,eye)),0.0),2.5);
    let gc=c*(u.ambientCount.rgb+u.sunColorFlash.rgb*max(dot(n,u.sunBrightness.xyz),0.0)*0.8);
    return vec4f(tone(mix(gc,vec3f(0.62,0.82,1.0),rim*0.55)),clamp((m-8.0)*(0.8+rim*0.9),0.0,1.0));
  }
  if (m>6.9) { return vec4f(c*u.sunBrightness.w,clamp((m-7.0)/0.4,0.0,1.0)); }
  if (m>5.5) { return vec4f(tone(c),0.16); }
  if (m>3.5 && m<4.5) { return vec4f(tone(c),1.0); }
  if (m>0.5 && m<1.5) { return vec4f(tone(mix(c*1.12,u.fogSpec.rgb,fogFactor(v.world)*0.55)),1.0); }
  let rounded=m>4.5;
  if (!rounded) {
    if (m>1.5 && m<2.5) {
      let uv=select(select(v.world.xy,v.world.zy,abs(n.x)>0.5),v.world.xz,abs(n.y)>0.5);
      let cell=fract(uv*0.5); let g=min(cell,1.0-cell);
      c*=mix(0.8,1.0,smoothstep(0.0,0.025,min(g.x,g.y)))*(0.9+0.18*hash(vec3f(floor(uv*0.5),1.0)));
    } else if (m>2.5) {
      let p=v.local*v.scale;
      let uv=select(select(p.xy,p.zy,abs(v.localN.x)>0.5),p.xz,abs(v.localN.y)>0.5);
      let plank=fract(uv.y*2.5+0.5);
      c*=mix(0.78,1.0,smoothstep(0.0,0.07,min(plank,1.0-plank)));
      if (u.groundDetail.w>0.5) { c*=0.92+0.14*noise(vec3f(uv.x*0.7,uv.y*16.0,floor(uv.y*2.5+0.5)*3.1)); }
    }
    if (u.groundDetail.w>0.5) {
      c*=0.9+0.2*noise(v.world*0.33)+0.07*(noise(v.world*7.3)-0.5);
      if (abs(n.y)<0.5) { c*=mix(0.8,1.0,smoothstep(0.0,0.9,v.world.y)); }
    }
    let edges=select((0.5-abs(v.local))*v.scale,vec3f(1000.0),abs(v.localN)>vec3f(0.5));
    c*=mix(0.72,1.0,smoothstep(0.0,0.045,min(edges.x,min(edges.y,edges.z))));
  }
  return vec4f(shade(c,n,v.world,rounded),1.0);
}
struct WeaponOut {
  @builtin(position) clip: vec4f, @location(0) world: vec3f, @location(1) normal: vec3f,
  @location(2) color: vec4f, @location(3) uv: vec2f
}
@vertex fn weaponVS(v: Vertex,@location(7) uv: vec2f) -> WeaponOut {
  let p=model(v)*vec4f(v.p,1.0);
  return WeaponOut(clipZ(u.vp*p),p.xyz,mappedNormal(v),v.col,uv);
}
@fragment fn weaponFS(v: WeaponOut) -> @location(0) vec4f {
  let tex=textureSample(albedo,texSampler,v.uv)*v.color;
  if(tex.w<0.01) { discard; }
  return vec4f(shade(tex.rgb,normalize(v.normal),v.world,true),tex.w);
}

struct Sky { @builtin(position) clip: vec4f, @location(0) ndc: vec2f }
@vertex fn skyVS(@builtin(vertex_index) id:u32) -> Sky {
  let p=array<vec2f,3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3))[id];
  return Sky(vec4f(p,1,1),p);
}
@fragment fn skyFS(v: Sky) -> @location(0) vec4f {
  let p=u.invVP*vec4f(v.ndc,1.0,1.0);
  let ray=normalize(p.xyz/p.w-u.eyeFog.xyz);
  var col=mix(u.horizonSun.rgb,u.zenithSoft.rgb,pow(smoothstep(0.0,1.0,ray.y),0.55));
  col+=u.horizonSun.rgb*0.07*exp(-abs(ray.y)*14.0);
  let s=max(dot(ray,u.sunBrightness.xyz),0.0);
  col+=u.sunColorFlash.rgb*u.horizonSun.w*(smoothstep(0.99935,0.99965,s)*1.6+pow(s,64.0)*0.28+pow(s,7.0)*0.12);
  return vec4f(tone(col),1.0);
}
`;

// Post-processing uses top-left texture coordinates. Scope offsets are authored with +Y up.
export const postShader = /* wgsl */ `
struct Post {
  screen: vec4f, center: vec4f, relief: vec4f, controls: vec4f,
  lift: vec4f, gain: vec4f, balance: vec4f, extra: vec4f
}
@group(0) @binding(0) var<uniform> u: Post;
@group(0) @binding(1) var color: texture_2d<f32>;
@group(0) @binding(2) var smp: sampler;
@vertex fn quad(@builtin(vertex_index) i:u32) -> @builtin(position) vec4f {
  let p=array<vec2f,3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3))[i];
  return vec4f(p,0,1);
}
fn rgb(p: vec2f) -> vec3f { return textureSampleLevel(color,smp,p,0.0).rgb; }
fn lum(c: vec3f) -> f32 { return dot(c,vec3f(0.299,0.587,0.114)); }
@fragment fn grade(@builtin(position) frag: vec4f) -> @location(0) vec4f {
  let px=1.0/u.screen.xy;
  let screenUV=frag.xy*px;
  let cd=screenUV-0.5;
  let axes=vec2f(u.screen.x/u.screen.y,-1.0);
  let aim=cd*axes; let p=aim-u.center.xy;
  let k=u.center.z; let r=0.38*(0.86+0.14*k);
  let d=length(p); let rn=d/r;
  var uv=screenUV;
  var off=cd*dot(cd,cd)*u.extra.x*0.06;
  if (k>0.0 && rn<1.05) {
    uv=0.5+(p*(1.0-0.075*rn*rn)+u.center.xy)/axes;
    off=p/axes*rn*rn*0.01*k;
  }
  var c=rgb(uv);
  if (any(off!=vec2f(0.0))) { c=vec3f(rgb(uv+off).r,c.g,rgb(uv-off).b); }
  if (u.extra.y>0.0) {
    let a=vec2f(px.x,0); let b=vec2f(0,px.y);
    c+=u.extra.y*0.9*(c-(rgb(uv+a)+rgb(uv-a)+rgb(uv+b)+rgb(uv-b))*0.25);
  }
  c=u.lift.rgb+c*u.controls.x*u.balance.rgb*(u.gain.rgb-u.lift.rgb);
  let l=lum(c);
  c+=u.lift.w*mix(vec3f(-0.02,0.015,0.045),vec3f(0.05,0.015,-0.035),smoothstep(0.15,0.75,l));
  c=(c-0.5)*u.controls.y+0.5;
  c=max(mix(vec3f(lum(c)),c,u.controls.z),vec3f(0.0));
  c=c/(1.0+max(c-1.0,vec3f(0))*0.6);
  c*=1.0-u.controls.w*smoothstep(0.25,0.85,length(cd*vec2f(1,0.85)))*0.75;
  if (u.extra.z>0.0) {
    let grain=fract(sin(dot(frag.xy+fract(u.extra.w)*vec2f(113.1,47.7),vec2f(12.9898,78.233)))*43758.5453)-0.5;
    c+=grain*u.extra.z*0.07*(1.0-l*0.6);
  }
  if (k>0.0) {
    let t=px.y;
    let inside=1.0-smoothstep(r-1.5*t,r+0.5*t,d);
    c*=vec3f(0.965,0.985,1.03)*(1.0-0.5*smoothstep(r*0.7,r,d));
    c*=1.0-u.relief.z*smoothstep(r*0.78,r*1.02,length(p-u.relief.xy));
    let glint=length((p/r-vec2f(-0.42,0.46))*vec2f(1.0,1.8));
    c+=vec3f(0.75,0.85,1)*0.045*(1.0-smoothstep(0.0,0.42,glint));
    let a=abs(aim); let axis=min(a.x,a.y); let along=max(a.x,a.y);
    let line=select(0.9,2.6,u.center.w<0.5 && along>r*0.32);
    var ink=1.0-smoothstep(line*t,(line+1.0)*t,axis);
    if (u.center.w>=0.5 && u.center.w<1.5) {
      let stepSize=r*0.085;
      let tick=clamp(round(along/stepSize),1.0,4.0);
      ink=max(ink,1.0-smoothstep(2.4*t,3.4*t,length(vec2f(axis,along-stepSize*tick))));
    }
    c=mix(c,vec3f(0.012),ink*inside);
    let rim=smoothstep(r-0.5*t,r+1.5*t,d)*(1.0-smoothstep(r+2.0*t,r+5.0*t,d));
    c=mix(vec3f(0.06,0.06,0.065)*rim,c,inside)*smoothstep(0.0,1.0,k);
  }
  return vec4f(c,1.0);
}
`;
