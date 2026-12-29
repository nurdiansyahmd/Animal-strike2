// Animal Strike 5.21. Attributes and lighting use the same units as the WebGL renderer.
// Three.js uses GL clip coordinates. Remap z once, after projection, including shadows.
export const sceneShader = /* wgsl */ `
struct Frame {
  vp: mat4x4f, invVP: mat4x4f, sunVP: mat4x4f,
  eyeFog: vec4f, sunBrightness: vec4f, sunColorFlash: vec4f,
  ambientCount: vec4f, groundDetail: vec4f, fogSpec: vec4f,
  horizonSun: vec4f, zenithSoft: vec4f, options: vec4f,
  lamp: array<vec4f,8>, power: array<vec4f,8>,
  climate: vec4f, field: vec4f, arena: vec4f
}
@group(0) @binding(0) var<uniform> u: Frame;
@group(0) @binding(1) var shadowTex: texture_depth_2d;
@group(0) @binding(2) var shadowSampler: sampler_comparison;
@group(0) @binding(3) var inkTex:texture_2d<f32>;
@group(0) @binding(4) var inkSampler:sampler;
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
  var point=v.p;
  // Match the WebGL back-face depth pass for thick Mirage wall boxes only.
  // Reflecting local X reverses the winding of a symmetric box without
  // moving its boundary, so filtered shadows no longer stripe the plaster.
  if(abs(fract(u.field.x)-.03125)<.005 && abs(v.col.w-1.8)<.001){point.x=-point.x;}
  if(abs(v.col.w-1.98)<.001){return ShadowOut(vec4f(2.,2.,2.,1.),v.col.w);}
  return ShadowOut(clipZ(u.sunVP*(model(v)*vec4f(point,1.0))),v.col.w);
}
@fragment fn shadowFS(v: ShadowOut) {
  if (v.mode<0.0 || (v.mode>0.5 && v.mode<1.5) || (v.mode>3.5 && v.mode<4.5)) { discard; }
}
fn sunVisibility(pos: vec3f, n: vec3f, l: f32) -> f32 {
  if (u.options.x<1.0 || l<=0.0) { return 1.0; }
  let p=u.sunVP*vec4f(pos+n*(0.025+0.06*(1.0-l)),1.0);
  let st=p.xyz/p.w*vec3f(0.5,-0.5,0.5)+0.5;
  if (any(st<vec3f(0.0)) || any(st>vec3f(1.0))) { return 1.0; }
  var total=0.0;
  if(u.arena.w>.5){
    let k=.83*u.zenithSoft.w/u.options.x;
    for(var i=0;i<4;i++){
      let offset=vec2f(select(-k,k,i>=2),select(-k,k,i%2==1));
      total+=textureSampleCompareLevel(shadowTex,shadowSampler,st.xy+offset,st.z-.0004);
    }
    return total*.25;
  }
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
  let direct=mix(diffuse,smoothstep(.06,.95,diffuse),select(0.,.19,u.arena.x>.5&&!rounded))*sunVisibility(p,n,diffuse);
  let fill=mix(u.groundDetail.rgb,u.ambientCount.rgb,n.y*0.5+0.5)*1.08;
  var lit=c*(u.sunColorFlash.rgb*direct+fill+u.sunColorFlash.w);
  let halfDot=max(dot(n,normalize(sun+eye)),0.0);
  var wet522=0.0;
  if(n.y>0.96 && abs(p.y)<0.009 && u.climate.z>0.01 && u.eyeFog.w>0.0){
    wet522=u.climate.z*(0.48+0.52*n522(p.xz*0.72));
    lit*=1.0-wet522*0.35;
    lit+=wet522*(u.fogSpec.rgb*0.28*pow(1.0-clamp(eye.y,0.0,1.0),2.0)+u.sunColorFlash.rgb*pow(halfDot,110.0)*direct*0.42);
  }
  if(direct>0. && u.fogSpec.w>0.){lit+=u.sunColorFlash.rgb*pow(halfDot,40.0)*u.fogSpec.w*direct;}
  if (rounded) { lit+=c*u.ambientCount.rgb*0.35*pow(max(0.0,1.0-dot(n,eye)),2.5); }
  for (var i=0u; i<u32(u.ambientCount.w); i++) {
    let delta=u.lamp[i].xyz-p;
    let distance2=dot(delta,delta);
    if(distance2>=u.lamp[i].w*u.lamp[i].w || u.lamp[i].w<=0.){continue;}
    let d=sqrt(distance2)+0.0001;
    let k=clamp(1.0-d/max(u.lamp[i].w,0.0001),0.0,1.0);
    lit+=c*u.power[i].rgb*k*k*max(dot(n,delta/d)*0.75+0.25,0.0);
    if(wet522>0.01){lit+=u.power[i].rgb*k*k*wet522*pow(max(dot(reflect(-eye,n),delta/d),0.0),17.0);}
  }
  if(u.arena.x>.5){
    let hi=max(0.,max(max(lit.r,lit.g),lit.b)-.704);
    lit*=(.704+hi/(1.+3.5*hi))/(.704+hi);
  }
  return tone(mix(lit,u.fogSpec.rgb,fogFactor(p)));
}
// Shared procedural material library. Climate = seconds, clouds, wetness, night.
// Field = quality, wind X/Z, precipitation. Output is in the game's display space.
fn h522(p: vec2f) -> f32 {
  var q = fract(vec3f(p.x,p.y,p.x) * 0.1031);
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
fn n522(p: vec2f) -> f32 {
  var i = floor(p);
  var a = fract(p);
  var k = a*a*(3.0-2.0*a);
  return mix(mix(h522(i),h522(i+vec2f(1.0,0.0)),k.x),mix(h522(i+vec2f(0.0,1.0)),h522(i+1.0),k.x),k.y);
}
fn fb522(p: vec2f) -> f32 {
  var r = vec2f(1.6*p.x-1.21*p.y,1.21*p.x+1.6*p.y)+7.0;
  var s = vec2f(1.6*r.x-1.21*r.y,1.21*r.x+1.6*r.y)+3.0;
  var signal522 = n522(p)*0.522+n522(r)*0.273+n522(s)*0.14;
  if (u.field.x>1.5) { signal522+=n522(s*2.11)*0.065; }
  return signal522;
}
fn sky522(color522: vec3f,ray: vec3f,sun: vec3f,warm: vec3f,horizon: vec3f) -> vec3f {
  if (ray.y<=0.003 || u.climate.y<0.0) {return color522;}
  var skyUV = ray.xz/(ray.y+0.13);
  var result522 = color522;
  if(u.climate.w>0.03){
    var star = skyUV*140.0;
    var sparkle = h522(floor(star));
    var core = 1.0-smoothstep(0.01,0.21,length(fract(star)-0.5));
    result522+=vec3f(0.78,0.88,1.0)*(core*smoothstep(0.955,1.0,sparkle)*u.climate.w);
    result522+=vec3f(0.81,0.87,1.0)*smoothstep(0.99932,0.99955,dot(ray,sun))*u.climate.w;
  }
  if(u.climate.y<0.01){return result522;}
  var p = skyUV*1.65+u.field.yz*u.climate.x*0.027;
  var a = fb522(p+fb522(p*0.48+0.015*u.climate.x)*0.65);
  var b = n522(p*3.8+u.climate.x*0.014);
  var cover = smoothstep(0.66-u.climate.y*0.58,0.90-u.climate.y*0.45,a+b*0.12);
  var facing = max(dot(sun,ray),0.0);
  var lit = mix(horizon*0.73,vec3f(0.93,0.97,1.0)*warm,clamp(0.32+0.69*a-0.46*u.field.w,0.0,1.0));
  if (u.field.x>1.5) {
    var shade = fb522(p+sun.xz*0.18+0.25);
    lit+=warm*(a-shade)*0.28;
    lit+=warm*(1.0-cover)*pow(facing,6.0)*0.65;
  }
  lit*=1.0-0.48*u.climate.w;
  return mix(result522,lit,cover*smoothstep(0.005,0.14,ray.y));
}
// 40 halo, 41 vapour, 42 fissures, 43 pressure wave, 44 embers,
// 45 shadow, 46 neutral smoke, 47 light mist, 48 crystal, 49 rune. Coordinates are in [-1,1].
fn pigment559(q:vec2f,p:vec3f,kind:f32,rgb:vec3f,t:f32)->vec4f{
  var r=length(q);
  if(r>=1.){discard;}
  var alpha=1.;
  var c=rgb;
  if(kind<40.5){
    var glow=exp(-5.3*r*r);
    alpha=glow*(1.-smoothstep(.62,1.,r));
    c+=vec3f(.24,.21,.15)*glow*glow;
  }else if(kind>48.5){
    // Illuminated double lozenge and two interrupted rails.
    let glyph=abs(abs(q.x)*1.28+abs(q.y+.06)-.57);
    let rune=min(glyph,abs(abs(q.x)*1.28+abs(q.y-.38)-.23));
    let rail=max(abs(abs(q.x)-.62),abs(q.y)-.23);
    let line575=min(rune,rail);
    alpha=1.-smoothstep(.026,.097,line575);
    c+=vec3f(.36,.36,.43)*exp(-37.*line575);
  }else if(kind>47.5){
    // Faceted prisms share the existing soft particle batch.
    let ax575=abs(q.x);
    let ay575=abs(q.y);
    let edge575=max(ax575*1.48,ax575*.83+ay575);
    let ridge575=abs(ay575-.36+.29*q.x);
    let glint575=exp(-33.*min(ridge575,abs(edge575-.94)));
    let shade575=.43+.27*step(0.,q.x)+.35*step(.36,ay575+.29*q.x);
    c=rgb*shade575+vec3f(.46,.51,.57)*glint575;
    alpha=(1.-smoothstep(.9,1.,edge575))*.97;
  }else if(kind>46.5){
    var v=q*1.87+p.xz+vec2f(.08*t,-.95*t);
    var d=n522(v)+.37*n522(v*2.41);
    alpha=(1.-smoothstep(.19,1.,r))*smoothstep(.16,.91,d);
    c*=.94-.19*q.y;
  }else if(kind<41.5 || kind>45.5){
    // Warp two octaves in different directions, then advect the fine veil.
    var h=.5+.5*q.y;
    var v=q*vec2f(1.62,1.31)+vec2f(.09*t,-.78*t)+p.xz*2.37;
    var s=n522(v+vec2f(.12*t,.26*t))-.5;
    var b=n522(v*1.47+vec2f(2.1+s,.2*t))-.5;
    var w=v+vec2f(s-b*.76,b+s*.83)*1.29;
    var large=fb522(w*1.87);
    var fine=n522(w*6.92+vec2f(-.13*t,-.65*t));
    var field=.84*large+.16*fine+.29*b;
    var edge=1.-smoothstep(.14,1.,r);
    alpha=edge*smoothstep(.16,.69,field)*(.73+.26*large);
    if(kind<41.5){
      var light=clamp(1.16-h*1.11+s*.29,0.,1.);
      c=mix(vec3f(.16,.27,.345),rgb,light)+vec3f(.12,.31,.29)*large;
      alpha*=.91+.36*light;
    }else{
      c=rgb*(.7+.61*large)+vec3f(.14,.15,.18)*h;
    }
  }else if(kind<42.5){
    // Split a rough angular distance field into tapered forks at the feet.
    var grain=q*4.5+p.xz*1.47;
    var wobble=.22*(n522(grain)-.5)+.064*(n522(grain*3.71)-.5);
    var a=atan2(q.y,q.x)+wobble/max(r,.21);
    var seam=abs(sin(3.*a+.73))*r*.34;
    var fork=abs(sin(5.*a+3.4*r))*r*.2+.009+.049*abs(r-.46);
    var d=min(seam,fork);
    var taper=1.-smoothstep(.19,.96,r);
    var line=1.-smoothstep(.003,.014+.009*taper,d);
    var aura=exp(-32.*d);
    var pulse=.83+.17*sin(r*15.-t*5.);
    c=mix(vec3f(.015,.075,.119),rgb,aura)+vec3f(.39,.45,.49)*line*pulse;
    alpha=taper*clamp(.91*line+.78*exp(-17.*d)+.39*exp(-6.*r*r),0.,1.);
  }else if(kind<43.5){
    var d=abs(r-.84+.013*sin(11.*q.x+7.*q.y+4.*t));
    alpha=.77*exp(-67.*d)+.22*exp(-12.*d);
  }else if(kind<44.5){
    alpha=exp(-6.*r*r)+.24*exp(-29.*abs(q.x))*(1.-r);
  }else{
    alpha=1.-smoothstep(.22,.96,r);
  }
  if(alpha<.005){discard;}
  return vec4f(c,alpha);
}
fn env522(p: vec3f,local522: vec3f,face: vec3f,tint: vec4f,eye: vec3f,fog: vec3f,light: vec3f,sun: vec3f,ambient: vec3f,mist: f32,bright: f32) -> vec4f {
  var kind = floor(-tint.w+0.001);
  var opacity = clamp(fract(-tint.w)*1.05,0.0,1.0);
  var t = u.climate.x;
  var rgb = tint.rgb;
  if(kind<2.5) {
    // Surface normals use multiple wave directions and raindrop rings.
    if (face.y<0.9) {discard;}
    var puddle = step(1.5,kind);
    var edge = length(local522.xz*2.0)+puddle*(fb522(p.xz*3.4)*0.35-0.18);
    if (puddle>0.5 && edge>1.0) {discard;}
    var st = p.xz;
    var a = sin(dot(st,vec2f(2.8,4.1))+t*1.76);
    var b = sin(dot(st,vec2f(6.3,-3.8))-t*2.1);
    var slope = vec2f(a+b*0.45,b*0.61-a*0.26)*mix(0.12,0.019,puddle);
    var weave = n522(st*7.2+t*0.43)-0.5;
    slope+=vec2f(weave,weave*-0.5)*0.075;
    if(u.field.w>0.05 && u.field.x>0.5) {
      var grid = st*2.1;
      var id = h522(floor(grid));
      var phase = fract(t*1.35+id*19.0);
      var q = fract(grid)-(vec2f(id,fract(4.9*id))*0.42+0.29);
      var d = length(q);
      var ring = sin(92.0*(d-phase*0.43))*max(0.0,1.0-abs(d-phase*0.43)*14.0);
      slope+=q/max(0.001,d)*ring*(1.0-phase)*0.16*u.field.w;
    }
    var n = normalize(vec3f(slope.x,1.0,slope.y));
    var v = normalize(eye-p);
    var ray = reflect(-v,n);
    var fresnel = pow(1.0-clamp(dot(n,v),0.0,1.0),3.0);
    var sky = mix(fog,ambient*1.32,clamp(ray.y,0.0,1.0));
    if (u.field.x>1.5) {sky*=0.81+0.36*fb522(ray.xz/(0.22+abs(ray.y))*2.8+t*0.035);}
    var shine = max(0.0,dot(ray,light));
    var shore = smoothstep(0.85,1.0,edge)*puddle;
    var base = rgb*(ambient*0.72+sun*0.24)*(1.0+weave*0.19);
    rgb=mix(base,sky,(0.28+0.61*fresnel)*(1.0-shore*0.68));
    rgb+=sun*0.093*shore;
    if (u.field.x>1.5) {
      var caustic = sin(st.x*12.0+t+weave)*cos(st.y*9.1-t*0.61+a);
      rgb+=vec3f(0.039,0.060,0.072)*smoothstep(0.66,1.0,caustic);
    }
    // Punctual highlights on puddles
    if(puddle>0.5 && u.field.x>0.5){
      for(var i=0u;i<u32(u.ambientCount.w);i++){
        let delta=u.lamp[i].xyz-p;
        let d=length(delta)+0.0001;
        let k=clamp(1.0-d/max(u.lamp[i].w,0.0001),0.0,1.0);
        rgb+=u.power[i].rgb*k*k*pow(max(0.0,dot(ray,delta/d)),14.0)*0.87;
      }
    }
    rgb+=sun*(pow(shine,150.0)*1.12+pow(shine,16.0)*0.12);
    if(puddle<0.5) {rgb+=vec3f(0.17,0.3,0.33)*smoothstep(1.15,1.59,a+0.7*b+weave*0.36);}
    return vec4f(mix(rgb,fog,mist)*bright,1.0);
  }
  if(kind<4.5) {
    var height522 = local522.y+0.5;
    if (kind<3.5 && abs(local522.x)>0.5-0.46*height522) {discard;}
    var vein = 1.0-smoothstep(0.0,0.075,abs(local522.x));
    rgb*=(0.56+0.6*height522+0.13*vein)*(ambient+sun*0.59);
    return vec4f(mix(rgb,fog,mist)*bright,1.0);
  }
  if(kind<5.5){
    var smokeUV = p.xz*1.6+p.xy*0.79+vec2f(t*0.12,-t*0.31);
    var depth522 = fb522(smokeUV+fb522(smokeUV*0.73));
    var fill522 = 0.57+0.69*depth522+0.05*face.y;
    if(u.arena.y>.5){
      fill522=mix(fill522,.712+.225*smoothstep(.345,.46,depth522)+.18*smoothstep(.608,.708,depth522),.63);
      rgb*=mix(vec3f(.775,.847,1.048),vec3f(1.1,1.043,.926),smoothstep(.14,.86,depth522+.143*face.y));
    }
    return vec4f(mix(rgb*fill522*(ambient*0.78+sun*0.54+0.1),fog,mist)*bright,1.0);
  }
  if(abs(face.z)<0.9) {discard;}
  var q = local522.xy*2.0;
  var rad = length(q);
  var alpha = opacity;
  if(kind>39.5){
    let particle=pigment559(q,p,kind,rgb,t);
    return vec4f(particle.rgb*bright,particle.a*alpha*(1.-mist)*smoothstep(.04,.24,length(eye-p)));
  }
  if(kind>33.5){
    // Match the glazing to the open profile in the mesh.
    var shape565=floor((tint.g+.01)*.25);
    var quality565=tint.g-4.*shape565;
    if(shape565>.5 && shape565<1.5){
      rad=max(max(abs(q.x)+.033*(q.y+1.),abs(q.y)),max((abs(q.x)+q.y)/1.55,(abs(q.x)-q.y)/1.81));
    }else if(shape565>1.5 && shape565<2.5){
      var rim565=max(abs(q)-vec2f(.70,.65),vec2f(0.));
      rad=max(max(abs(q.x),abs(q.y)),length(rim565*vec2f(3.33,2.85)));
    }
    if(rad>1.){discard;}
    // Camera-space glass. Project the bore ray into the aperture so the dot
    // only appears where the player's actual aim passes through the lens.
    var u555=clamp(dot(normalize(-p),vec3f(0.,0.,1.)),0.,1.);
    var fr555=.045+.92*pow(1.-u555,3.);
    var bevel555=smoothstep(.71,1.,rad);
    var coat555=mix(vec3f(.075,.59,.69),vec3f(.36,.22,.72),clamp(.5+.62*q.y,0.,1.));
    var streak555=1.-smoothstep(.006,.152,abs(q.x*.44+q.y-.61));
    var a555=.047+.21*bevel555+fr555;
    if(shape565>.5){
      coat555=mix(vec3f(.97,.38,.11),vec3f(.06,.73,.83),smoothstep(-.93,.75,q.y-.38*q.x));
      a555=.036+.18*bevel555+.32*fr555;
    }
    if(quality565>.5){
      a555+=.113*streak555;
      coat555+=vec3f(.32,.39,.42)*streak555;
      if(tint.b>.5&&quality565>1.5){
        var tex555=q*5.2;
        if(tint.b<1.5){tex555.y+=t*.18;}
        var b555=h522(floor(tex555));
        var drop555=length(fract(tex555)-vec2f(.21+b555*.57,.41));
        a555+=.38*smoothstep(.69,.95,b555)*(1.-smoothstep(.045,.123,drop555))*smoothstep(.39,.8,rad);
        if(tint.b>1.5){coat555=mix(coat555,vec3f(.79,.68,.48),.32);}
      }
    }
    var aim555=p.xy/.043;
    var d555=length(aim555);
    var dot555=1.-smoothstep(.014,.032,d555);
    var led555=vec3f(1.,.071,.034);
    if(shape565>.5){
      var v565=p.xy/.022;
      var e565=abs(v565);
      var dist565=length(v565);
      var axis565=min(e565.x,e565.y);
      var hair565=1.-smoothstep(.008,.025,axis565);
      var lines565=0.;
      dot555=1.-smoothstep(.022,.051,dist565);
      if(shape565>1.5&&shape565<2.5){
        // Holo. Four cardinal marks and an open ring.
        var ring565=1.-smoothstep(.009,.028,abs(dist565-.276));
        dot555=max(dot555,.92*max(ring565,hair565*(1.-smoothstep(.043,.079,abs(dist565-.278)))));
      }else if(shape565>2.5){
        var hx565=1.-smoothstep(.007,.023,e565.y);
        var hy565=1.-smoothstep(.007,.023,e565.x);
        var ticks565=abs(fract(e565*8.+.5)-.5);
        var gridX565=(1.-smoothstep(.06,.15,ticks565.x))*(1.-smoothstep(.034,.064,e565.y));
        var gridY565=(1.-smoothstep(.06,.15,ticks565.y))*(1.-smoothstep(.046,.068,e565.x));
        if(shape565<3.5){
          // Prism. The tip of the chevron is on the bore ray.
          dot555=(1.-smoothstep(.018,.052,abs(v565.y+1.28*e565.x)))*(1.-smoothstep(.115,.157,dist565));
          lines565=max(max(hx565,gridX565)*smoothstep(.20,.23,e565.x)*(1.-smoothstep(.61,.65,e565.x)),
                       max(hy565,gridY565)*smoothstep(.16,.19,-v565.y)*(1.-smoothstep(.58,.64,e565.y)));
        }else if(shape565<4.5){
          dot555=max(dot555,1.-smoothstep(.011,.034,abs(dist565-.21)));
          lines565=max(hair565,max(gridY565,gridX565))*smoothstep(.31,.35,dist565);
        }else{
          // High-power. Fine center, heavy outer posts, descending graduations.
          dot555=1.-smoothstep(.017,.034,dist565);
          lines565=max(max(gridX565,gridY565),max(hair565,(1.-smoothstep(.035,.061,axis565))*smoothstep(.41,.52,dist565)))*smoothstep(.045,.068,dist565);
          a555+=.26*smoothstep(.45,.95,rad);
        }
        lines565*=tint.r;
        coat555=mix(coat555,vec3f(.009,.014,.021),lines565);
        a555+=lines565;
      }
    }else if(kind>34.5&&kind<35.5){
      dot555=max(dot555,.89*(1.-smoothstep(.006,.019,abs(d555-.182))));
    }else if(kind>35.5&&kind<36.5){
      led555=vec3f(.071,1.,.63);
      dot555=max(dot555,(1.-smoothstep(.01,.025,abs(aim555.y+abs(aim555.x))))*(1.-smoothstep(.12,.16,d555)));
    }else if(kind>36.5){
      var cross555=(1.-smoothstep(.003,.009,min(abs(aim555.x),abs(aim555.y))))*smoothstep(.032,.055,d555);
      if(cross555>.01){coat555=mix(coat555,vec3f(.013,.022,.028),cross555);a555+=cross555;}
    }
    var power555=tint.r*(dot555+.38*(1.-smoothstep(.0,.091,d555)));
    return vec4f(mix(coat555,led555,min(1.,power555)),min(1.,a555+power555));
  }
  if(kind>23.5){
    if(rad>1.){discard;}
    var dEye=length(eye-p);
    var seed554=dot(tint.rgb,vec3f(6.5,2.1,4.9));
    if(kind<24.5){
      // Muzzle core, lobes and incandescent halo, including the hand layer.
      var phi=atan2(q.y,q.x);
      var tip=.34+.33*pow(abs(cos(phi*2.5+t*13.)),6.)+.12*sin(phi*9.+t*51.);
      var core=1.-smoothstep(.061,.34,rad);
      var jet=1.-smoothstep(.08,tip+.15,rad);
      var halo=pow(max(0.,1.-rad),2.);
      alpha*=min(1.,core+jet*.93+halo*.53);
      rgb=mix(vec3f(1.,.182,.019),vec3f(1.,.76,.18),jet);
      if(tint.b>tint.r){rgb=vec3f(.1,.51,.98);}
      rgb=mix(rgb,vec3f(1.,.988,.832),core);
    }else if(kind<25.5 || (kind>29.5 && kind<30.5) || kind>32.5){
      // Wind-advected density slices. Integrate transmittance front to back.
      var drift554=vec2f(.21,-.46)*t;
      var uv554=q*1.74+drift554+vec2f(seed554,0.);
      var swirl=n522(uv554*1.3+vec2f(t*.04,0.));
      uv554+=vec2f(.57,-.41)*(swirl-.5);
      var density554=n522(uv554*1.8);
      var trans=1.;
      var bound=1.-rad*rad;
      var light554=0.;
      for(var j=0;j<5;j++){
        var h=f32(j)*.4-.8;
        var noise554=n522(uv554+vec2f(.61,-.48)*h);
        var fog554=clamp((bound-h*h)*(.39+noise554*.86+.36*(density554-.5)),0.,.96);
        light554+=trans*fog554*(.59+.32*noise554+.24*q.y-.17*h);
        trans*=1.-fog554;
      }
      var rim554=smoothstep(.22,.73,rad)*(1.-smoothstep(.64,1.,rad));
      rgb=rgb*(.5+light554*.66)+vec3f(.122,.132,.153)*rim554;
      alpha*=(1.-trans)*(1.-smoothstep(.61,1.,rad))*smoothstep(.033,.26,dEye);
      if(kind>29.5 && kind<30.5){
        rgb=mix(vec3f(.095,.324,.151),vec3f(.751,1.,.22),light554*.65+density554*.26);
        alpha*=1.-smoothstep(.01,.88,q.y);
      }
      if(kind>32.5){alpha*=.43+.54*swirl;}
    }else if(kind<26.5){
      // Flame tongue with a fast moving inner core and a slower envelope.
      var v=q.y*.5+.5;
      var wave=n522(vec2f(q.x*2.6,t*1.46-v*2.41)+p.xz*.7);
      var x=q.x+.52*(wave-.5)*v+.16*v*sin(7.*v+t*4.+p.z);
      var ridge=n522(vec2f(x*5.,v*2.15-t*3.)+vec2f(p.x,p.z));
      var fuel=clamp(1.14-v-abs(x)*.94+.68*(ridge-.5)+.31*(wave-.5),0.,1.);
      rgb=mix(vec3f(.84,.06,.006),vec3f(1.,.487,.035),smoothstep(.08,.48,fuel));
      rgb=mix(rgb,vec3f(1.,.973,.664),smoothstep(.47,.95,fuel));
      alpha*=smoothstep(.035,.235,fuel)*(1.-smoothstep(.60,1.,rad))*smoothstep(.01,.17,v);
    }else if(kind<27.5){
      var plume=fb522(q*2.3+vec2f(.26*t,-2.31*t)+p.xz*.56);
      var boil=clamp(1.-rad+1.06*(plume-.46),0.,1.);
      rgb=mix(vec3f(.151,.073,.068),vec3f(.982,.219,.017),smoothstep(.02,.52,boil));
      rgb=mix(rgb,vec3f(1.,.953,.62),smoothstep(.43,.98,boil));
      alpha*=smoothstep(.01,.34,boil)*(1.-smoothstep(.72,1.,rad));
    }else if(kind<28.5){
      var dust554=n522(p.xz*8.)*.34+.66*n522(p.xz*2.);
      alpha*=clamp((1.-smoothstep(.16,.96,rad))*(dust554+.55)+.31*(dust554-.5),0.,1.)*(1.-smoothstep(.84,1.,rad));
    }else if(kind<29.5){
      var grit=n522(q*8.+p.xz*1.4);
      var bore=rad+grit*.14;
      var splinter=pow(abs(sin(atan2(q.y,q.x)*4.+.36*grit)),24.);
      alpha*=max(1.-smoothstep(.36,.49,bore),splinter*(1.-smoothstep(.28,.96,rad)));
      rgb=mix(vec3f(.034,.043,.059),rgb,smoothstep(.22,.36,bore));
    }else if(kind<31.5){
      var ring554=1.-smoothstep(.006,.061,abs(rad-.81+.009*sin(t*14.+q.y*19.)));
      rgb=mix(vec3f(.803,.463,.151),vec3f(1.,.973,.802),ring554);
      alpha*=ring554*.77+.09*(1.-smoothstep(.63,.85,rad));
    }else{
      var line554=(1.-smoothstep(.04,.85,abs(q.x)))*(1.-smoothstep(.05,1.,abs(q.y)));
      alpha*=line554;
      rgb=mix(rgb,vec3f(1.,.98,.89),line554*.62);
    }
    if(alpha<.013){discard;}
    return vec4f(mix(rgb,fog,mist)*bright,alpha);
  }
  if(kind>19.5){
    if(rad>1.){discard;}
    var axis=min(abs(q.x),abs(q.y));
    if(kind<20.5){
      // A short expanding pressure front, with a hot inner lip.
      var band=1.-smoothstep(.014,.097,abs(rad-.826));
      alpha*=.82*band+.23*(1.-smoothstep(.56,.84,rad));
      rgb=mix(rgb,vec3f(1.,.957,.715),band*.68);
    }else if(kind<21.5){
      var cut=abs(q.x*q.y)*2.;
      var ring=1.-smoothstep(.016,.063,abs(rad-.77));
      var orbit=smoothstep(.32,.51,cut);
      var ticks=(1.-smoothstep(.022,.049,axis))*smoothstep(.53,.72,rad);
      alpha*=(ring*(.38+.62*orbit)+ticks)*(1.-smoothstep(.84,1.,rad));
      rgb+=.32*ticks;
    }else if(kind<22.5){
      var weave=abs(abs(q.x)-abs(q.y));
      var spine=1.-smoothstep(.01,.11,axis);
      var rays=1.-smoothstep(.03,.125,weave);
      var star=max(spine,rays*.58)*(1.-rad);
      alpha*=max(star,1.-smoothstep(.02,.42,rad));
      rgb+=.68*(1.-smoothstep(.04,.36,rad));
    }else{
      var ray=1.-smoothstep(0.,.126,axis);
      var hot=1.-smoothstep(.077,.41,rad);
      var flare=hot+ray*(1.-rad);
      if(flare<.072){discard;}
      rgb=mix(vec3f(1.,.327,.059),vec3f(1.,.979,.762),min(1.,flare));
      alpha*=smoothstep(.055,.31,flare);
    }
    if(alpha<.01){discard;}
    return vec4f(mix(rgb,fog,mist)*bright,alpha);
  }
  if(kind<12.5) {
    if(rad>1.0){discard;}
    var uv = q*1.8+vec2f(t*0.11,-t*0.24)+tint.rgb.xy*18.3;
    var n = fb522(uv+0.5*n522(uv*2.4));
    var profile = 1.0-smoothstep(0.19,1.0,rad);
    alpha*=clamp(profile*(n*1.15+0.27)+profile*(1.0-profile)*(n-0.5)*1.9,0.0,1.0);
    var scatter = clamp(0.62+0.18*q.y+0.42*n,0.25,1.25);
    if (u.field.x>1.5 && kind<10.5) {
      // March four density slices through the interior of the smoke puff.
      var transmit = 1.0;
      for(var j=0;j<4;j++){
        var h = f32(j)*0.5-0.75;
        var density = n522(uv*1.6+h*vec2f(0.9,-0.6));
        transmit*=1.0-clamp((density+0.25)*(1.0-rad*rad-h*h)*0.81,0.0,1.0);
      }
      scatter+=0.29*transmit-0.07;
      alpha=max(alpha,opacity*(1.0-transmit));
    }
    rgb*=scatter*(ambient*0.75+sun*0.55+0.12);
    if(u.arena.y>.5&&kind<10.5){
      rgb+=vec3f(.085,.098,.132)*smoothstep(.23,.68,rad)*smoothstep(.08,.68,q.y+.28);
    }
    if(kind>11.5) {
      var tongues = n522(q*vec2f(4.1,1.65)+vec2f(t*0.36,-t*2.3));
      var flame = clamp((1.0-rad)*1.13+n*0.38-q.y*0.16+0.48*(tongues-0.5),0.0,1.0);
      alpha*=smoothstep(-0.35,0.23,flame+0.16-q.y*0.66);
      rgb=mix(vec3f(1.0,0.18,0.018),vec3f(1.0,0.96,0.56),flame*flame);
      alpha*=1.0-smoothstep(0.48,1.0,q.y);
    }
  } else if(kind<13.5){
    alpha*=(1.0-q.y*q.y)*(1.0-q.x*q.x);
  } else if(kind<15.5){
    alpha*=1.0-smoothstep(0.12,1.0,rad);
    if(kind>14.5){rgb*=1.22;}
    if(kind<14.5 && u.field.x>1.5) {
      var snowUV = abs(q);
      var rib = min(snowUV.x,abs(snowUV.x*0.5-snowUV.y*0.866));
      var crystal = 1.0-smoothstep(0.015,0.125,rib);
      alpha=max(alpha*0.74,crystal*opacity*(1.0-smoothstep(0.65,1.0,rad)));
    }
  } else if(kind<16.5){
    alpha*=1.0-smoothstep(0.02,0.12,abs(rad-0.83));
  } else if(kind<17.5){
    var toe = length((q-vec2f(0.0,0.34))*vec2f(1.17,1.54));
    var heel = length((q+vec2f(0.0,0.57))*vec2f(1.5,2.6));
    var tread = 0.55+0.45*smoothstep(0.0,0.25,fract(q.y*6.0));
    alpha*=(1.0-smoothstep(0.78,1.0,min(toe,heel)))*tread;
    rgb*=ambient+sun*0.39;
  } else if(kind<18.5) {
    alpha*=1.0-smoothstep(0.82,1.0,abs(q.y)+q.x*q.x);
    rgb*=ambient+sun*(0.45+0.32*abs(q.x));
  } else {
    alpha*=1.0-smoothstep(0.32,1.0,rad);
    rgb+=0.22*(1.0-rad);
  }
  if(alpha<0.009){discard;}
  return vec4f(mix(rgb,fog,mist)*bright,alpha);
}
// Local coordinates keep patterns attached to each animated part.
// Rise: stone setts, aged plaster, clay roofing, foundation masonry and the lower cloud bank.
// v5.29 · A quarter step in the quality channel selects the Rise palette.
// The low bits of the stone material identify the edges facing solid geometry.
// Straight world-space paving. The hardware filters all nine mip levels.
// Explicit gradients are computed before the material branches.
// IceRush, 1.52–1.96. World-space pigment is prefiltered by the existing ink atlas.
// The material suffix of the floor stores four contact edges, not texture coordinates.
fn ice550(base:vec3f,p:vec3f,normal:vec3f,cp:vec3f,localN:vec3f,dim:vec3f,wash:vec4f,m:f32,reach:f32,footprint:f32)->vec3f {
  var col=base;
  if(p.x<26.1 && p.z>71.9 && p.z<94.1){
    var strip=min(abs(p.x-10.63),min(abs(p.x-18.44),abs(p.x-23.25)));
    var beam=(1.-smoothstep(5.,7.1,abs(p.z-83.)))/(1.0+.98*strip*strip+.4*p.y*p.y);
    col*=vec3f(1.21,1.047,.914);
    col+=vec3f(.252,.106,.019)*beam;
  }
  var nearK=1.0-smoothstep(12.0,43.0,reach);
  var aa=clamp(footprint*0.48,0.002,0.14);
  var uv=cp.xy;
  var spanXY=dim.xy;
  if(abs(localN.x)>.5){uv=cp.zy;spanXY=dim.zy;}
  if(abs(localN.y)>.5){uv=cp.xz;spanXY=dim.xz;}
  var side=(vec2f(0.5)-abs(uv))*spanXY;
  var rim=min(side.x,side.y);
  var soft=wash.g-.5;
  var speck=(wash.b-.5)*nearK;
  var along=uv.x*spanXY.x;
  var up=uv.y*spanXY.y;
  if(m<1.59 && normal.y>.95) {
    var masks=floor(fract(m*25.0)*40.0+.5);
    if(masks>17.0){masks=0.0;}
    var a=(cp.xz+.5)*dim.xz;
    var b=(.5-cp.xz)*dim.xz;
    var edge=2.0;
    if(fract(masks*.5)>.4){edge=min(edge,a.x);}
    if(fract(floor(masks*.5)*.5)>.4){edge=min(edge,b.x);}
    if(fract(floor(masks*.25)*.5)>.4){edge=min(edge,a.y);}
    if(masks>7.5){edge=min(edge,b.y);}
    var ao=1.0-smoothstep(.0,1.55,edge);
    if(m<1.55){
      var powder=n522(p.xz*.39+soft*.38);
      var frost=smoothstep(.25,.83,powder+soft*.26+speck*.12);
      // Soft drifts and swept, bluish patches along the cargo lanes.
      var drift=smoothstep(.41,.76,powder*.63+.185+speck*.19+soft*.53);
      col*=.91+.19*frost+.11*speck+.068*soft;
      col=mix(col*vec3f(.88,.932,.986),col*vec3f(1.08,1.055,1.022),drift);
      col+=vec3f(.034,.025,.018)*(1.0-frost);
      col*=1.0-.058*(1.0-smoothstep(.01,.23,abs(powder-.38)))*nearK;
    }else{
      var seam=abs(fract(p.xz*.625+.5)-.5)*1.6;
      var d=min(seam.x,seam.y);
      var tile=(1.0-smoothstep(.002,.019+aa,d))*.23/(1.0+aa*31.0);
      col*=1.0+.06*soft+.021*speck-tile*nearK;
    }
    if(m<1.55 && p.y>.04){return col;}
    return col*mix(vec3f(1.0),vec3f(.46,.52,.66),max(wash.a,ao*.35));
  }
  var hi=smoothstep(-.5,.49,uv.y);
  col*=.919+.135*hi+.047*soft+.021*speck;
  if(m>1.62 && m<1.66){
    col=mix(col*vec3f(.33,.7,1.),vec3f(.8,1.,.99),hi*.64+soft*.21+.12);
    var facet=uv.x+uv.y*.43+soft*.18;
    col*=.79+.27*smoothstep(-.44,.5,facet);
    col+=vec3f(.18,.24,.28)*(1.-smoothstep(.01,.1,abs(facet-.17)))*nearK;
    col+=vec3f(.24,.16,.042)*(1.-smoothstep(.015,.048+aa,rim));
  }else if(m>1.66 && m<1.7){
    var flute=abs(fract(along*2.6)-.5);
    var stripe=smoothstep(.12,.2+aa,flute)-smoothstep(.29,.39+aa,flute)*.98;
    col*=1.0-.156*stripe*nearK+.055*soft;
    col*=.832+.168*smoothstep(.014,.32,rim);
  }else if(m>1.7 && m<1.74){
    var gleam=abs(uv.x-.37*uv.y+.19);
    col=mix(col*.57,col*1.21,hi)+vec3f(.224,.312,.38)*(.63*(1.-smoothstep(.02,.12,gleam))+.38*hi);
  }else if(m>1.74 && m<1.78){
    var stripe=abs(fract((along+.65*up)*2.32)-.5);
    col*=mix(.53,.088+.912*smoothstep(.2-aa,.26+aa,stripe),nearK);
  }else if(m>1.78 && m<1.82){
    var s=abs(fract((along+spanXY.x*.5)*.25+.5)-.5)*4.;
    var t=abs(fract(p.y*.4+.5)-.5)*2.5;
    col*=1.-.24*(1.-smoothstep(.003,.023+aa,min(s,t)))*nearK/(1.+aa*28.);
    col*=.86+.14*smoothstep(.0,1.7,p.y);
  }else if(m>1.82 && m<1.86){
    var vane=fract(up*5.2);
    col*=1.-.36*(1.-smoothstep(.0,.28+aa,vane))*nearK;
  }else if(m>1.86 && m<1.90){
    col*=.94+.28*hi+.067*soft;
    col+=vec3f(.062,.132,.118)*(1.-smoothstep(.02,.38,rim));
  }else if(m>1.90 && m<1.94){
    // Twin mountain chevrons on the side of a freight module.
    var x=abs(uv.x*spanXY.x)/max(.1,spanXY.y);
    var g=abs(uv.y+.18);
    var mark=abs(uv.y+.03+1.18*x);
    var logo=(1.-smoothstep(.044,.055+aa*.21,mark))*(1.-smoothstep(.274,.286,g));
    var second=abs(uv.y-.22+1.18*x);
    logo+= (1.-smoothstep(.044,.055+aa*.21,second))*(1.-smoothstep(.14,.16,abs(uv.y-.11)));
    col=mix(col,vec3f(.962,.962,.928),clamp(logo,0.,1.));
  }else if(m>1.94){
    var glacier=hi+.18*soft+.09*speck+.077*sin(along*1.57);
    col=mix(col*vec3f(.46,.67,.88),vec3f(.868,.932,1.),smoothstep(-.18,1.1,glacier));
    col+=vec3f(.087,.069,.056)*(1.0-smoothstep(.0,.46,rim));
  }
  var bevel=1.-smoothstep(.0,.034+aa*.26,rim);
  col=mix(col,col*1.12+vec3f(.043,.055,.076),bevel*nearK);
  return col;
}
// Mirage Relay. Reuse the filtered stone atlas, then fade fine ornament by pixel footprint.
// Counter-rotating portal rings share the weather clock. No image sequences or update jobs.
fn souk557(base:vec3f,p:vec3f,normal:vec3f,cp:vec3f,localN:vec3f,dim:vec3f,wash:vec4f,m:f32,reach:f32,footprint:f32,clock557:f32)->vec3f {
  var col=base;
  var uv=cp.xy;
  var spanXY=dim.xy;
  var world=p.xy;
  if(abs(localN.x)>.5){uv=cp.zy;spanXY=dim.zy;world=p.zy;}
  if(abs(localN.y)>.5){uv=cp.xz;spanXY=dim.xz;world=p.xz;}
  var side=(vec2f(.5)-abs(uv))*spanXY;
  var rim=min(side.x,side.y);
  var aa=clamp(footprint*.47,.001,.14);
  var detail=(1.-smoothstep(12.,49.,reach))*(1.-smoothstep(.021,.12,aa));
  var ink=wash.g-.5;
  var grain=(wash.b-.5)*detail;
  var stone=wash.r-.755;
  if(m<1.59){
    var mask=floor(fract(m*25.)*40.+.5);
    var a=(cp.xz+.5)*dim.xz;
    var b=(.5-cp.xz)*dim.xz;
    var edge=1.9;
    if(fract(mask*.5)>.4){edge=min(edge,a.x);}
    if(fract(floor(mask*.25)*.5)>.4){edge=min(edge,b.x);}
    if(fract(floor(mask*.5)*.5)>.4){edge=min(edge,a.y);}
    if(mask>7.5){edge=min(edge,b.y);}
    var shadow=1.-smoothstep(.02,1.62,edge);
    col*=1.+stone*1.54+.085*ink+.039*grain;
    col*=vec3f(1.,1.,1.)-vec3f(.235,.227,.188)*shadow;
    if(m>1.55){col*=vec3f(1.04,1.015,.998);}
    return col;
  }else if(m<1.62){
    var line=sin((world.x+ink*.064+grain*.045)*68.);
    if(spanXY.x>1.2&&spanXY.y>.76){
      var seam=abs(fract(uv.x*spanXY.x*2.8+.5)-.5);
      col*=1.-.27*(1.-smoothstep(.012,.027+aa*2.,seam))*detail;
    }
    col*=1.+.21*ink+.115*grain+.072*line*detail;
  }else if(m<1.70){
    // Eight-point stars, little turquoise tiles and an ochre border.
    var q=abs(fract(world*1.44+.5)-.5);
    if(m>1.66){q=abs(fract(uv*spanXY*1.05+.5)-.5);}
    var l=max(q.x,q.y);
    var diamond=(q.x+q.y)*.7071;
    var star=min(l,diamond);
    var ceramic=mix(vec3f(.09,.275,.34),vec3f(.04,.57,.57),smoothstep(.2,.405,l));
    if(m>1.66){ceramic=mix(vec3f(.46,.08,.065),vec3f(.72,.21,.09),smoothstep(.2,.405,l));}
    var motif=mix(ceramic,vec3f(.89,.74,.51),1.-smoothstep(.014,.022+aa,abs(star-.212)));
    motif=mix(motif,vec3f(.936,.817,.641),smoothstep(.274,.30+aa,star));
    motif=mix(motif,vec3f(.99,.6,.16),1.-smoothstep(.055,.077+aa,star));
    motif*=1.-.24*smoothstep(.48-aa,.51,l);
    motif=mix(motif,vec3f(.88,.64,.33),1.-smoothstep(.01,.025+aa,abs(side.y-.062)));
    return mix(col,motif,detail)*(.98+.13*ink+.09*grain);
  }else if(m<1.74){
    var band=abs(fract((uv.x+.5)*8.)-.5);
    col=mix(col,vec3f(.933,.78,.567),smoothstep(.205,.24+aa,band));
    col*=.94+.08*cos(uv.x*50.265)+.12*grain;
  }else if(m<1.78){
    var q=abs(fract(vec2f(world.x+world.y,world.y-world.x)*4.1)-.5);
    var fret=1.-smoothstep(.046,.074+aa*3.,min(q.x,q.y));
    col=mix(col,vec3f(.62,.342,.17),fret*detail);
  }else if(m<1.82){
    // Uniform honed sandstone. No brick mask, diagonal brush or per-box seams.
    let drift=n522(world*.318)-.5;
    let sand=n522(vec2f(world.x*.83+world.y*.56,world.y*.83-world.x*.56)*5.7)-.5;
    let warmth=1.+.052*drift+.024*sand*detail;
    col*=warmth*(.884+.116*smoothstep(.06,2.7,p.y));
    col*=1.-.083*(1.-smoothstep(.012,.74,side.y));
    return col;
  }else if(m>1.85&&m<1.86){
    col=vec3f(.32,.941,.724)*(.87+.157*grain+.33*uv.y);
    col*=.65+.35*smoothstep(.01,.276,rim);
  }else if(m<1.86){
    col*=1.+.056*(n522(world*.68)-.5);
  }else if(m<1.90){
    col*=.96+.092*ink+.055*grain;
    col+=vec3f(.134,.095,.048)*(1.-smoothstep(.012,.025+aa,rim))*detail;
  }else if(m<1.94){
    var p2=uv*2.;
    var r=length(p2);
    var t=clock557*1.85;
    var swirl=p2/max(.01,r);
    var a=r*9.7-t+.61*ink;
    var b=r*6.8+t*.76+.54*grain;
    var wave=dot(swirl,vec2f(sin(a),cos(a)));
    var surge=dot(swirl,vec2f(sin(b),cos(b)));
    var phase=wave*.105+surge*.043;
    var power=smoothstep(.11,.865,r+phase);
    col=mix(vec3f(.017,.037,.143),vec3f(.025,.48,.73),power);
    col+=vec3f(.19,.8,1.18)*smoothstep(.62,.96,r)*(.78+.39*wave);
    col+=vec3f(.086,.52,.81)*smoothstep(.78,.98,abs(wave+surge*.28))*smoothstep(.09,.84,r);
    col+=vec3f(.18,.56,.77)*smoothstep(.73,1.,wave*surge+grain*.72+.21)*r;
    return col*(1.-smoothstep(.994,1.04,r))+.055;
  }else if(m<1.97){
    // One radius in metres across every rotated sector of the basin.
    let radius=length(uv*spanXY);
    let arc=sin(radius*17.4-clock557*5.6+wash.g*.71);
    let chop=sin(dot(p.xz,vec2f(7.3,-5.6))+clock557*3.2+grain);
    let glint=smoothstep(.86,1.,.65*arc+.35*chop);
    return col*(1.+.083*ink+.061*grain+.092*arc+.05*chop)+vec3f(.096,.148,.154)+vec3f(.31,.24,.21)*glint*detail;
  }else{
    let wave=.5+.5*sin(p.y*24.-clock557*13.8+dot(p.xz,vec2f(3.3,5.1)));
    let rimLight=smoothstep(.23,.5,min(abs(cp.x),abs(cp.z)));
    return mix(vec3f(.09,.64,.816),vec3f(.921,1.,1.),clamp(.79*base.r+.22*wave+.13*rimLight,0.,1.));
  }
  return col*(1.+.122*detail*(1.-smoothstep(.002,.027+aa,rim)));
}
fn stone533(c:vec3f,ink:vec4f,lc:vec3f,dim:vec3f,m:f32,dist:f32)->vec3f{
 var edges=floor((m-2.1)*1000.+.51);
 var a=(lc.xz+.5)*dim.xz;
 var b=(.5-lc.xz)*dim.xz;
 var d=2.;
 if(fract(edges*.5)>.45){d=min(d,a.x);}
 if(fract(floor(edges*.5)*.5)>.45){d=min(d,b.x);}
 if(fract(floor(edges*.25)*.5)>.45){d=min(d,a.y);}
 if(edges>7.5){d=min(d,b.y);}
 var ao=1.-smoothstep(.03,1.16,d);
 var detail=1.-smoothstep(8.,29.,dist);
 var stone=mix(.74,ink.r,detail);
 var rock=mix(c,vec3f(.595,.594,.632),.48)*stone*1.17;
 rock*=mix(vec3f(.938,.97,1.044),vec3f(1.04,1.018,.956),ink.g);
 return rock*mix(vec3f(1.),vec3f(.57,.65,.78),ao);
}
// Low-frequency brush colour shared by architectural materials.
// Keep sky, effects, and optical glass separate from colour grading.
fn paint530(sourceColor:vec3f,n:vec3f,p:vec3f,eye:vec3f,m:f32,edge:f32,brush:vec4f,style:vec4f,depth:f32,coord555:vec3f)->vec3f{
 var c=sourceColor;
 if(m>4.5){
   if(style.z>.5){
     var rim=1.-max(0.,dot(n,normalize(eye-p)));
     var band=smoothstep(-.32,.43,n.y*.84-n.x*.33);
     c*=.896+.182*band;
     c+=vec3f(.106,.148,.174)*rim*rim*smoothstep(.1,.71,rim);
   }
   return c;
 }
 if(m>.27 && m<.37){
   // Dielectric and metal surfaces with a GGX lobe, Schlick Fresnel and local wear.
   var view555=normalize(eye-p);
   var key555=normalize(vec3f(-.34,.82,.46));
   var hv555=normalize(key555+view555);
   var nv555=max(.01,dot(n,view555));
   var nl555=max(.01,dot(n,key555));
   var nh555=max(.01,dot(n,hv555));
   var rough555=.35;
   var metal555=.79;
   if(m>.30){rough555=.76;metal555=.02;}
   if(m>.32&&m<.34){rough555=.59;}
   if(m>.34){rough555=.47;metal555=.43;}
   var uv555=vec2f(coord555.z+coord555.x*.39,coord555.y+coord555.x*.55);
   if(style.z>.5){
     var grain555=n522(uv555*vec2f(23.,145.));
     var lines555=n522(uv555*vec2f(9.,66.));
     c*=.954+grain555*.098;
     if(m>.32&&m<.34){c*=.72+.52*lines555;}
     c+=vec3f(.125,.119,.107)*smoothstep(.846,.97,lines555)*grain555;
     c+=vec3f(.076,.091,.107)*(1.-smoothstep(.0001,.0024,edge))*.51;
     rough555=max(.25,rough555-.11*u.climate.z);
   }
   var a555=pow(rough555,4.);
   var den555=nh555*nh555*(a555-1.)+1.;
   var k555=(rough555+1.)*(rough555+1.)/8.;
   var ggx555=a555/(3.14159*den555*den555);
   var f555=mix(vec3f(.04),c,metal555);
   f555+=(vec3f(1.)-f555)*pow(clamp(1.-dot(view555,hv555),0.,1.),5.);
   return c+min(vec3f(.39),f555*(ggx555*nl555*.24/((nv555*(1.-k555)+k555)*(nl555*(1.-k555)+k555))));
 }
 if(m>.15 && m<.4){
   if(style.z>.5){
     var edgeLight=1.-smoothstep(.0001,.004,edge);
     var sheen=smoothstep(.65,.93,dot(n,normalize(vec3f(-.47,.85,.35))));
     c=c*vec3f(.973,1.,1.035)+vec3f(.036,.052,.073)*(sheen+edgeLight*.92);
   }
   return c;
 }
 if(style.x<.5 || (m>=2.08 && m<2.15)){return c;}
 var face=smoothstep(-.56,.45,n.y+n.z*.24-n.x*.17);
 var nearPaint=1.-smoothstep(9.,34.,depth);
 var mark=mix(brush.g,brush.b,.28*nearPaint);
 var strokeMask=smoothstep(.42,.45,mark)+smoothstep(.63,.66,mark)-1.;
 var tint=dot(c,vec3f(.26,.62,.12));
 var wash=mix(vec3f(tint),c,1.085);
 wash*=mix(vec3f(.893,.938,1.021),vec3f(1.025,1.012,.979),face);
 wash*=1.+.061*(mark-.5)+.028*strokeMask;
 if(m<2.08 || m>2.49){
    var bevel=(1.-smoothstep(.001,.026,edge))*nearPaint;
    wash+=vec3f(.079,.066,.043)*bevel*(.33+.67*face);
 }
 return max(vec3f(0.),wash);
}
fn glaze529(base:vec3f,p:vec3f,n:vec3f,lc:vec3f,dim:vec3f,m:f32,quality:f32,dist:f32)->vec3f{
  var c=base;
  var uv=p.xz;
  if(abs(n.x)>.59){uv=p.zy;}else if(abs(n.z)>.59){uv=p.xy;}
  var nearDetail=(1.-smoothstep(14.,49.,dist))*smoothstep(.25,1.24,quality);
  if(m<2.25){
    var grain=uv*vec2f(.48,1.81);
    var wash=n522(uv*.39);
    var stroke=n522(grain+vec2f(.0,uv.x*.33));
    var pigment=floor(6.*wash+1.95*stroke)/8.;
    c*=.898+.275*pigment;
    c+=vec3f(.065,.045,.027)*smoothstep(.48,.75,stroke)*nearDetail;
    if(nearDetail>.01 && abs(n.y)<.5){
      var p2=uv*vec2f(1.64,3.79);
      p2.x+=floor(p2.y)*.5;
      var erode=wash*.60+stroke*.22+n522(uv*3.21)*.126+.12*h522(floor(p2));
      var rough=smoothstep(.713,.734,erode);
      var brick=smoothstep(.74,.758,erode);
      var b=abs(fract(p2)-.5);
      var grout=smoothstep(.407,.474,max(b.x,b.y));
      var patches=mix(vec3f(.614,.339,.26),vec3f(.845,.567,.396),h522(floor(p2)));
      c=mix(c,vec3f(.893,.761,.62),rough*nearDetail*.82);
      c=mix(c,mix(patches,vec3f(.891,.732,.591),grout),brick*nearDetail*.91);
    }
  }else if(m<2.283){
    var slope=lc.y-lc.x*.59;
    var shine=(1.-smoothstep(.018,.044,abs(slope-.034)))+.46*(1.-smoothstep(.032,.095,abs(slope-.18)));
    c=mix(vec3f(.115,.205,.277),vec3f(.432,.659,.744),smoothstep(-.49,.56,lc.y));
    c+=vec3f(.228,.241,.223)*shine;
    c*=.867+.135*n522(uv*2.);
  }else if(m<2.295){
    var q=lc.xy*vec2f(5.48,1.);
    var ridge=.09*sin(5.*q.x)+.06*sin(q.x*2.8+.62);
    var line=length(q-vec2f(.32,.084));
    var rays=.04*sin(atan2(q.y-.084,q.x-.32)*26.);
    c=mix(vec3f(.986,.649,.361),vec3f(.33,.493,.704),smoothstep(-.13,.44,q.y));
    c+=vec3f(.94,.811,.446)*rays;
    c=mix(c,vec3f(1.,.914,.592),1.-smoothstep(.257,.265,line));
    c=mix(c,vec3f(.376,.428,.604),1.-smoothstep(ridge-.02,ridge+.008,q.y+.084));
    c=mix(c,vec3f(.121,.355,.395),1.-smoothstep(-.195-ridge,-.183-ridge,q.y));
    c=mix(c,vec3f(.065,.233,.304),1.-smoothstep(-.303+.08*sin(q.x*3.),-.296+.08*sin(q.x*3.),q.y));
    var bird=q+vec2f(.398,-.16);
    var wings=abs(bird.y-.17*abs(sin(6.1*bird.x)));
    if(abs(bird.x)<.246&&wings<.028-.112*abs(bird.x)){c=vec3f(.999,.926,.746);}
    c*=.864+.195*n522(uv*5.92);
  }else if(m<2.35){
    var tiles=uv*vec2f(4.1,2.54);
    var light=sin(6.283185*fract(tiles.x)+.79);
    c*=.925+.126*light+vec3f(.19,.124,.081)*h522(floor(tiles));
  }else if(m<2.45){
    c*=mix(vec3f(.63,.663,.749),vec3f(1.04,1.03,1.01),smoothstep(-.5,.206,lc.y));
  }else{
    c=mix(c,vec3f(.741,.794,.992),.33);
  }
  return c;
}
fn riseSurface(col:vec3f,p:vec3f,normal:vec3f,m:f32)->vec3f{
  var c=col;
  var uv=p.xz;
  if(abs(normal.x)>0.59){uv=p.zy;}
  else if(abs(normal.z)>0.59){uv=p.xy;}
  if(m>2.35 && m<2.45){
    var tile=uv*vec2f(1.79,3.2);
    if(m>2.35){tile=uv*vec2f(1.24,2.84);}
    tile+=0.032*vec2f(n522(uv*3.4),n522(uv*4.1));
    tile.x+=floor(tile.y)*0.5;
    var cell=floor(tile);
    var f=fract(tile);
    var e=abs(f-0.5);
    var depth=max(e.x,e.y)+0.35*max(0.0,e.x+e.y-0.816);
    var mortar=smoothstep(0.441,0.49,depth);
    var mineral=h522(cell);
    var edge=smoothstep(0.35,0.473,f.y)-smoothstep(0.95,1.0,f.y);
    c*=0.858+0.225*mineral+0.086*n522(uv*8.)-0.27*mortar+0.12*edge;
    c.b+=0.052*(1.0-mineral);
  }else if(m<2.25){
    var patches=fb522(uv*0.51);
    var grit=n522(uv*15.3);
    var crack=abs(patches-0.465);
    var line=(1.0-smoothstep(0.0001,0.006,crack))*smoothstep(.68,.79,n522(uv*.97));
    var weather=smoothstep(.57,.79,patches+grit*.07);
    c*=.852+.17*patches+.101*grit-.135*line;
    c=mix(c,vec3f(.66,.377,.261)*(.76+grit*.28),.36*weather);
  }else if(m<2.35){
    var s=uv*vec2f(4.1,2.54);
    var wave=sin(6.283185*fract(s.x));
    c*=.841+wave*.137+.19*h522(floor(s))+.12*smoothstep(.49,.96,fract(s.y));
    c*=.72+.28*smoothstep(.0,.085,fract(s.y));
  }else{
    var billow=fb522(uv*.065)+.27*fb522(uv*.173);
    c=mix(vec3f(.302,.388,.623),vec3f(.987,.92,.971),smoothstep(.25,.875,billow));
  }
  return c;
}
fn coat523(c:vec3f,p:vec3f,face:vec3f,m:f32,dist:f32)->vec3f{
  if(m<4.52 || m>5.49 || dist>13.0){return c;}
  var detail=1.0-smoothstep(4.0,13.0,dist);
  var w=abs(face);
  var uv=p.xy;
  if(w.x>w.y && w.x>w.z){uv=p.zy;}
  if(w.y>w.x && w.y>w.z){uv=p.xz;}
  var value=1.0;
  if(m<4.66){
    var brush=vec2f(uv.x+0.067*sin(uv.y*5.0+uv.x*4.0),uv.y);
    var strands=n522(brush*vec2f(91.0,16.0));
    value=0.88+0.15*strands+0.09*n522(uv*18.0);
  }else if(m<4.76){
    var cell=uv*vec2f(13.0,10.0);
    cell.x+=0.5*floor(cell.y)+0.12*n522(cell);
    var d=abs(fract(cell)-0.5);
    var edge=length(d*d);
    value=1.09-0.27*smoothstep(0.146,0.26,edge)-0.16*h522(floor(cell));
  }else if(m<4.86){
    var f=uv*154.0;
    value=0.96+0.035*sin(f.x+f.y)*sin(f.x-f.y)+0.085*n522(uv*41.0);
  }else if(m<4.96){
    var tuft=fb522(uv*14.0);
    value=0.78+tuft*0.44;
  }
  return c*mix(1.0,value,detail);
}
@fragment fn mainFS(v: Surface) -> @location(0) vec4f {
  var c=v.color.rgb; let m=v.color.w;
  let dx533=dpdx(v.world); let dy533=dpdy(v.world);
  if (m < -0.5) {return env522(v.world,v.local,v.localN,v.color,u.eyeFog.xyz,u.fogSpec.rgb,u.sunBrightness.xyz,u.sunColorFlash.rgb,u.ambientCount.rgb,fogFactor(v.world),u.sunBrightness.w);}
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
  if(rounded){c=coat523(c,v.local,v.localN,m,distance(u.eyeFog.xyz,v.world));}
  let polar550=m>1.505&&m<1.99&&abs(fract(u.field.x)-.0625)<.007;
  let bazaar557=m>1.505&&m<1.99&&abs(fract(u.field.x)-.03125)<.005;
  let stoneTop=m>2.08&&m<2.15&&n.y>.9;
  var ink=vec4f(.5);
  let dist533=distance(v.world,u.eyeFog.xyz);
  if (!rounded) {
    if(stoneTop){
      let k=vec2f(1./5.76,1./5.16);
      ink=textureSampleGrad(inkTex,inkSampler,v.world.xz*k,dx533.xz*k,dy533.xz*k);
    }else if((u.arena.x>.5||bazaar557)&&m<3.5&&!(bazaar557&&((m>=1.78&&m<=1.85)||m>1.97))){
      let axis=select(vec3f(1,0,0),vec3f(0,0,1),abs(n.x)>.56&&abs(n.y)<=.56);
      let up=select(vec3f(0,1,0),vec3f(0,0,1),abs(n.y)>.56);
      ink=textureSampleGrad(inkTex,inkSampler,vec2f(dot(axis,v.world),dot(up,v.world))*.134,
        vec2f(dot(axis,dx533),dot(up,dx533))*.134,vec2f(dot(axis,dy533),dot(up,dy533))*.134);
    }
    if(bazaar557){
      c=souk557(c,v.world,n,v.local,v.localN,v.scale,ink,m,dist533,max(length(dx533),length(dy533)),u.climate.x);
      if((m>1.90&&m<1.94)||m>1.97){return vec4f(tone(mix(c,u.fogSpec.rgb,fogFactor(v.world))),1.);}
    }else if(polar550){
      if(m<1.59 && n.y>.95){ink.a=textureSampleGrad(inkTex,inkSampler,v.world.xz/160.,dx533.xz/160.,dy533.xz/160.).a;}
      c=ice550(c,v.world,n,v.local,v.localN,v.scale,ink,m,dist533,max(length(dx533),length(dy533)));
    }else if(stoneTop){
      c=stone533(c,ink,v.local,v.scale,m,dist533)*.9;
      if(u.climate.z>.01){c*=1.-u.climate.z*(.169+.182*n522(v.world.xz*.72));}
    }else if(m>2.08 && m<2.49){
      if(m<2.25||m>2.295){c=riseSurface(c,v.world,n,m);}
      if(fract(u.field.x)>.1){c=glaze529(c,v.world,n,v.local,v.scale,m,u.field.x,distance(v.world,u.eyeFog.xyz));}
      if(n.y>.96 && m<2.15){c*=1.-u.climate.z*(.169+.182*n522(v.world.xz*.72));}
    }
    else if (m>1.5 && m<2.5) {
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
    if(!polar550&&!bazaar557){
    if (u.groundDetail.w>0.5 && !stoneTop && u.arena.x<.5) {
      c*=0.9+0.2*noise(v.world*0.33)+0.07*(noise(v.world*7.3)-0.5);
      if (abs(n.y)<0.5) { c*=mix(0.8,1.0,smoothstep(0.0,0.9,v.world.y)); }
    }
    let edges=select((0.5-abs(v.local))*v.scale,vec3f(1000.0),abs(v.localN)>vec3f(0.5));
    let edgeDist=min(edges.x,min(edges.y,edges.z));
    if(fract(u.field.x)>.1 && m>.4 && m<3.5 && edgeDist<.036 && m!=2.2 && !(m>=2.08 && m<2.15)){
      c+=vec3f(.143,.121,.093)*(1.-smoothstep(.001,.036,edgeDist));
    }
    if(!stoneTop){c*=mix(0.72,1.0,smoothstep(0.,select(.045,.005,m>.15&&m<.4),edgeDist));}
    if(u.arena.x>.5 && abs(n.y)<.5){c*=mix(.82,1.,smoothstep(.0,.94,v.world.y));}
    c=paint530(c,n,v.world,u.eyeFog.xyz,m,edgeDist,ink,u.arena,dist533,v.local);
    }
  }else{c=paint530(c,n,v.world,u.eyeFog.xyz,m,1.,ink,u.arena,dist533,v.local);}
  var result=shade(c,n,v.world,rounded);
  if(m>5.22 && m<5.5){
    let halfVector=normalize(u.sunBrightness.xyz+normalize(u.eyeFog.xyz-v.world));
    result+=vec3f(0.61,0.73,0.84)*pow(max(dot(n,halfVector),0.0),88.0)*0.78;
  }
  return vec4f(result,1.0);
}
// The Spike uses one rigid transform per mesh and a single indexed draw.
@group(2) @binding(0) var<uniform> spikePose: array<mat4x4f,256>;
struct SpikeOut {
  @builtin(position) clip: vec4f, @location(0) world: vec3f, @location(1) normal: vec3f,
  @location(2) @interpolate(flat) color: vec4f, @location(3) uv: vec2f
}
@vertex fn spikeVS(@location(0) point:vec3f,@location(1) normal:vec3f,
                   @location(2) uv:vec2f,@location(3) paint:vec4f) -> SpikeOut {
  let matrix=spikePose[u32(paint.w)/4u];
  let pos=matrix*vec4f(point,1.);
  let a=matrix[0].xyz;let b=matrix[1].xyz;let c=matrix[2].xyz;
  let n=mat3x3f(a,b,c)*(normal/max(vec3f(1e-12),vec3f(dot(a,a),dot(b,b),dot(c,c))));
  return SpikeOut(clipZ(u.vp*pos),pos.xyz,n,vec4f(paint.rgb,f32(u32(paint.w)%4u)),uv);
}
@fragment fn spikeFS(v:SpikeOut)->@location(0) vec4f {
  let atlas=textureSample(albedo,texSampler,v.uv).rgb;
  let c=select(v.color.rgb,atlas,v.color.w<.5);
  let N=normalize(v.normal);
  let V=normalize(u.eyeFog.xyz-v.world);
  let sun=u.sunBrightness.xyz;
  let glow=select(smoothstep(.14,.52,min(c.b,c.g)-c.r),1.,v.color.w>1.5);
  let shine=pow(max(0.,dot(N,normalize(V+sun))),32.);
  let rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
  let lit=c*(.58+.19*N.y+.52*max(0.,dot(N,sun)))+vec3f(.25*shine+.083*rim);
  let power=.55+.45*sin(u.climate.x*5.)+u.options.z;
  let result=mix(lit,c*(1.14+.23*power)+vec3f(.13,.19,.2)*rim,glow);
  return vec4f(mix(result,u.fogSpec.rgb,fogFactor(v.world)),1.);
}
struct WeaponOut {
  @builtin(position) clip: vec4f, @location(0) world: vec3f, @location(1) normal: vec3f,
  @location(2) color: vec4f, @location(3) uv: vec2f
}
// Joint palette uses the same binding layout as the spike with a separate buffer.
@vertex fn foxVS(@location(0) point:vec3f,@location(1) n:vec3f,@location(2) uv:vec2f,
                  @location(3) ids:vec4f,@location(4) weights:vec4f) -> WeaponOut {
  let j=vec4u(ids);
  let m=spikePose[j.x]*weights.x + spikePose[j.y]*weights.y +
        spikePose[j.z]*weights.z + spikePose[j.w]*weights.w;
  let pos=m*vec4f(point,1.);
  let normal=normalize((m*vec4f(n,0.)).xyz);
  return WeaponOut(clipZ(u.vp*pos),pos.xyz,normal,spikePose[255][0],uv);
}
@vertex fn weaponVS(v: Vertex,@location(7) uv: vec2f) -> WeaponOut {
  let p=model(v)*vec4f(v.p,1.0);
  // The Balisong uses tag 7 for its trail and 6 for the energized blade.
  if(v.col.w>6.5){
    return WeaponOut(clipZ(u.vp*p),p.xyz,v.n,v.col,uv);
  }
  if(v.col.w>5.5){
    let along=clamp((-v.p.x-.007)/.1,0.,1.);
    return WeaponOut(clipZ(u.vp*p),p.xyz,mappedNormal(v),vec4f(along,1.,1.,6.),uv);
  }
  if(v.col.w>4.5){
    // Vapor only lives in the first person pass, whose models are in view space.
    let q=p.xyz+vec3f((uv.x-.5)*v.n.x,(uv.y-select(.095,.5,v.n.z<0.))*v.n.y,0.);
    return WeaponOut(clipZ(u.vp*vec4f(q,1.)),q,v.n,v.col,uv);
  }
  return WeaponOut(clipZ(u.vp*p),p.xyz,mappedNormal(v),v.col,uv);
}
@fragment fn weaponFS(v: WeaponOut) -> @location(0) vec4f {
  let tex=textureSample(albedo,texSampler,v.uv)*vec4f(v.color.rgb,select(v.color.w,1.,v.color.w<0.));
  if(v.color.w>6.5){
    return vec4f(v.normal,clamp(v.uv.x*v.color.z,0.,1.));
  }
  if(v.color.w>5.5){
    let w=v.color.x;
    let charge=mix(vec3f(.09,.01,.23),vec3f(.66,.14,1.),smoothstep(0.,.67,w));
    return vec4f(charge+smoothstep(.33,1.,w)*vec3f(.52,.55,.86)+tex.g*.16,1.);
  }
  if(v.color.w>4.5){
    let phase=v.normal.z;
    let p=v.uv;
    if(phase<0.){
      let r=length(p-vec2f(.5))*2.;
      let a=-phase*exp(-5.4*r*r)*(1.-smoothstep(.75,.99,r))*v.color.z;
      return vec4f(mix(vec3f(.01,.54,1.),vec3f(.59,1.,1.),exp(-10.*r*r)),a*v.color.y);
    }
    let t=v.color.x*.58+phase*8.;
    let y=p.y;
    let x=(p.x-.5)*2.-.28*y*sin(t+phase);
    let st=vec2f(x*1.8+phase*4.,y*3.9-t);
    let bend=n522(.85*st+vec2f(.19*t,2.))-.5;
    let strand=n522(st*1.93+bend*2.7+.13*t);
    let thin=n522(4.1*st+strand*2.+.24*t);
    let d=x+.45*bend+y*.32*sin(y*7.-t)+.07*(strand-.5);
    let fade=smoothstep(.01,.19,y)*(1.-smoothstep(.32,1.,y))*(1.-smoothstep(.3,.5,abs(p.x-.5)));
    let halo=exp(-abs(d)*3.45);
    let ribbon=exp(-abs(d)*12.)*(.43+strand);
    let alpha=fade*(.27*halo+.66*ribbon)*(.22+.51*strand+.27*thin);
    return vec4f(vec3f(.62,.856,1.)+vec3f(.15,.08,0.)*thin,alpha*v.color.y);
  }
  if(v.color.w>3.){
    let n=normalize(v.normal);
    let eye=normalize(u.eyeFog.xyz-v.world);
    let edge=pow(1.-clamp(abs(dot(n,eye)),0.,1.),2.2);
    return vec4f(mix(shade(tex.rgb,n,v.world,true),tex.rgb,.44)+vec3f(.10,.24,.3)*edge,v.color.w-3.);
  }
  if(v.color.w>1.5){return vec4f(tex.rgb,1.);}
  if(v.color.w<0. && length(v.world.xy)<v.color.w*v.world.z) { discard; }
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
  col=sky522(col,ray,u.sunBrightness.xyz,u.sunColorFlash.rgb,u.horizonSun.rgb);
  // Thin auroral curtain above the terminal, strongest at night.
  if(abs(fract(u.field.x)-.0625)<.007 && ray.y>.013 && u.climate.y>=0.){
    var t=u.climate.x*.045;
    var a=ray.x*2.3+ray.z*2.9;
    var v=ray.y-.275-.08*sin(a*2.4+t)-.15*sin(a*.7-t);
    var curtain=smoothstep(-.115,.041,v)*(1.-smoothstep(.008,.39,v));
    var folds=.68+.32*n522(vec2f(5.2*a+t,.66*v));
    col+=mix(vec3f(.012,.24,.18),vec3f(.135,.066,.261),smoothstep(.01,.31,v))*curtain*folds*(.55+u.climate.w);
  }

  return vec4f(tone(col),1.0);
}
`;

// Post-processing uses top-left texture coordinates. Scope offsets are authored with +Y up.
export const postShader = /* wgsl */ `
struct Post {
  screen: vec4f, center: vec4f, relief: vec4f, controls: vec4f,
  lift: vec4f, gain: vec4f, balance: vec4f, extra: vec4f, heat: array<vec4f,3>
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
  if(k<=0. && u.heat[0].z>0.){
    for(var j=0;j<3;j++){
      let h=u.heat[j];if(h.z<=0.){break;}
      let q=(aim-h.xy)/h.z;
      let rr=dot(q,q);
      if(rr<1.){
        let a=(1.-rr)*(1.-rr)*h.w*smoothstep(.017,.058,length(cd));
        uv+=px*a*vec2f(sin(q.y*23.-u.extra.w*12.+q.x*5.),-sin(q.x*19.+q.y*7.-u.extra.w*9.));
      }
    }
  }
  if(u.screen.z>0.0 && k<=0.0){
    let band=1.0-smoothstep(0.035,0.17,abs(cd.y));
    let wave=sin(uv.x*54.0+u.extra.w*1.64)*sin(uv.y*83.0+u.extra.w*3.1);
    uv.y+=band*wave*u.screen.z*px.y*smoothstep(0.04,0.13,length(cd));
  }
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

// In-place GPU advection of visible atmospheric sprites. Every frame starts
// from stable world-space seeds, so switching backends cannot accumulate drift.
export const breezeShader = /* wgsl */ `
struct Params {data: array<vec4f,39>}
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var<storage,read_write> inst: array<vec4f>;
@compute @workgroup_size(64)
fn breeze(@builtin(global_invocation_id) id: vec3u){
  if(id.x>=u32(params.data[20].y)){return;}
  let i=id.x*5u;
  let mode=floor(-inst[i+4u].w+0.001);
  let pos=inst[i+3u];
  let wind=params.data[38].yz;
  let t=params.data[37].x;
  if(mode==13.0) {
    let fall=inst[i+1u];
    let slant=wind*fall.y*-0.16;
    inst[i+1u]=fall+vec4f(slant.x,0.0,slant.y,0.0);
  } else if(mode==14.0 || mode==15.0) {
    let drift=wind*sin(t*2.1+pos.x*3.0+pos.z)*0.087;
    inst[i+3u]=pos+vec4f(drift.x,0.0,drift.y,0.0);
  }
}`;
