// One rigid transform per original mesh. The source clips drive the transforms,
// so no vertex data is rebuilt when legs, panels, or the crystal move.
import * as T from "../../vendor/three.module.js";
import { GLTFLoader } from "../../vendor/feedworks/GLTFLoader.js";

const vs = `
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in vec4 tint;
uniform mat4 vp;
uniform highp sampler2D joints;
out vec3 n, world;
out vec2 coord;
flat out vec4 surface;
void main(){
  int id=int(tint.a)/4;
  mat4 m=mat4(texelFetch(joints,ivec2(0,id),0),texelFetch(joints,ivec2(1,id),0),
              texelFetch(joints,ivec2(2,id),0),texelFetch(joints,ivec2(3,id),0));
  world=(m*vec4(position,1.)).xyz;
  mat3 r=mat3(m);
  n=r*(normal/max(vec3(1e-12),vec3(dot(r[0],r[0]),dot(r[1],r[1]),dot(r[2],r[2]))));
  coord=uv;
  surface=vec4(tint.rgb,mod(tint.a,4.));
  gl_Position=vp*vec4(world,1.);
}`;
const fs = `
precision highp float;
uniform sampler2D paint;
uniform vec3 eye, sun, haze;
uniform float fogD, power;
in vec3 n,world;
in vec2 coord;
flat in vec4 surface;
out vec4 color;
void main(){
  vec3 N=normalize(n), V=normalize(eye-world);
  vec3 atlas=texture(paint,coord).rgb;
  vec3 c=surface.a<.5 ? atlas : surface.rgb;
  float glow=surface.a>1.5?1.:smoothstep(.14,.52,min(c.b,c.g)-c.r);
  float shine=pow(max(0.,dot(N,normalize(V+sun))),32.);
  float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
  vec3 lit=c*(.58+.19*N.y+.52*max(0.,dot(N,sun)))+vec3(.25*shine+.083*rim);
  vec3 result=mix(lit,c*(1.14+.23*power)+vec3(.13,.19,.2)*rim,glow);
  color=vec4(mix(haze,result,exp(-pow(length(eye-world)*fogD,1.35))),1.);
}`;
const attributes = [
  ["position", 3, 0],
  ["normal", 3, 3],
  ["uv", 2, 6],
  ["tint", 4, 8],
];

export async function loadSpike() {
  const asset = await new GLTFLoader().loadAsync(
    new URL("../../Assets/models/objectives/Spike_Plant.glb?v=558", import.meta.url).href,
  );
  const root = asset.scene,
    mixer = new T.AnimationMixer(root);
  const actions = {};
  for (const name of ["Plant", "Active"]) {
    const clip = T.AnimationClip.findByName(asset.animations, name);
    if (!clip?.duration) throw Error("Missing Spike animation " + name);
    const action = mixer.clipAction(clip).setLoop(T.LoopOnce, 1);
    action.clampWhenFinished = true;
    actions[name] = action;
  }
  const parts = [];
  let vertices = 0,
    indices = 0,
    paint;
  root.traverse((o) => {
    if (!o.isMesh) return;
    parts.push(o);
    vertices += o.geometry.attributes.position.count;
    indices += o.geometry.index.count;
    if (o.material.map) paint = o.material.map;
  });
  if (!paint || !indices || parts.length > 256) throw Error("Unexpected Spike mesh layout");
  paint.colorSpace = T.NoColorSpace;
  const data = new Float32Array(vertices * 12),
    ids = new Uint32Array(indices);
  const transforms = new Float32Array(256 * 16);
  const fluxIndices = [];
  let first = 0,
    k = 0;
  for (let part = 0; part < parts.length; part++) {
    const o = parts[part],
      m = o.material,
      g = o.geometry;
    const { position: p, normal: n, uv } = g.attributes;
    const lit = !!m.emissive?.getHex();
    const type = m.map ? 0 : lit ? 2 : 1;
    const c = (lit ? m.emissive : m.color).clone().convertLinearToSRGB();
    for (let i = 0; i < p.count; i++) {
      const j = (first + i) * 12;
      data[j] = p.getX(i);
      data[j + 1] = p.getY(i);
      data[j + 2] = p.getZ(i);
      data[j + 3] = n.getX(i);
      data[j + 4] = n.getY(i);
      data[j + 5] = n.getZ(i);
      if (uv) {
        data[j + 6] = uv.getX(i);
        data[j + 7] = uv.getY(i);
      }
      data[j + 8] = c.r;
      data[j + 9] = c.g;
      data[j + 10] = c.b;
      data[j + 11] = part * 4 + type;
    }
    for (const i of g.index.array) {
      ids[k++] = first + i;
      if (type === 2) fluxIndices.push(first + i);
    }
    first += p.count;
    // Only the hierarchy and animation bindings are needed after packing.
    o.geometry = null;
    o.material = null;
  }
  const joints = new T.DataTexture(transforms, 4, 256, T.RGBAFormat, T.FloatType);
  const geom = new T.BufferGeometry(),
    buffer = new T.InterleavedBuffer(data, 12);
  for (const [name, count, offset] of attributes)
    geom.setAttribute(name, new T.InterleavedBufferAttribute(buffer, count, offset));
  geom.setIndex(new T.BufferAttribute(ids, 1));
  const uniforms = {
    vp: { value: new T.Matrix4() },
    joints: { value: joints },
    paint: { value: paint },
    eye: { value: new T.Vector3() },
    sun: { value: new T.Vector3() },
    haze: { value: new T.Vector3() },
    fogD: { value: 0 },
    power: { value: 1 },
  };
  const mesh = new T.Mesh(
    geom,
    new T.RawShaderMaterial({
      vertexShader: vs,
      fragmentShader: fs,
      glslVersion: T.GLSL3,
      uniforms,
      side: T.DoubleSide,
    }),
  );
  mesh.frustumCulled = false;
  const scene = new T.Scene();
  scene.add(mesh);
  const classic = new WeakMap();
  // Share animation buffers. The half-resolution selective bloom pass only
  // submits luminous faces. Opaque geometry already populated the depth buffer.
  const luminous = new T.BufferGeometry();
  for (const key of Object.keys(geom.attributes)) luminous.setAttribute(key, geom.attributes[key]);
  luminous.setIndex(new T.BufferAttribute(new Uint32Array(fluxIndices), 1));
  const bloomScene = new T.Scene();
  const glow = {
    vp: uniforms.vp,
    joints: uniforms.joints,
    flux: { value: 0 },
    reference: { value: null },
    hasDepth: { value: false },
  };
  const source = new T.Mesh(
    luminous,
    new T.RawShaderMaterial({
      glslVersion: T.GLSL3,
      vertexShader: vs,
      side: T.DoubleSide,
      uniforms: glow,
      fragmentShader: `
precision highp float;
uniform float flux;
uniform highp sampler2D reference;
uniform bool hasDepth;
flat in vec4 surface;
out vec4 color;
void main(){
  if(hasDepth){
    ivec2 p=min(ivec2(gl_FragCoord.xy*2.),textureSize(reference,0)-1);
    if(gl_FragCoord.z>texelFetch(reference,p,0).x+.00018)discard;
  }
  color=vec4(surface.rgb*flux,1.);
}`,
    }),
  );
  source.frustumCulled = false;
  bloomScene.add(source);
  let previous;
  return {
    data,
    ids,
    transforms,
    image: paint.image,
    pose(name, phase, x, y, z, yaw, scale) {
      const action = actions[name];
      if (previous !== action) {
        previous?.stop();
        action.reset().play();
        action.paused = true;
        previous = action;
      }
      action.time = phase * action.getClip().duration;
      mixer.update(0);
      root.position.set(x, y, z);
      root.rotation.y = yaw;
      root.scale.setScalar(scale);
      root.updateMatrixWorld(true);
      for (let i = 0; i < parts.length; i++) transforms.set(parts[i].matrixWorld.elements, i * 16);
      joints.needsUpdate = true;
    },
    bloom(renderer, cam, f, depth) {
      glow.hasDepth.value = !!depth;
      glow.reference.value = depth;
      glow.flux.value = 0.45 * f.energy559;
      renderer.render(bloomScene, cam);
    },
    draw(renderer, cam, VP, f) {
      uniforms.vp.value.copy(VP);
      uniforms.eye.value.copy(cam.position);
      uniforms.sun.value.fromArray(f.light.dir);
      uniforms.haze.value.fromArray(f.fog.color);
      uniforms.fogD.value = f.fog.density;
      uniforms.power.value = 0.55 + 0.45 * Math.sin(f.climate[0] * 5) + (f.energy559 || 0);
      renderer.render(scene, cam);
    },
    drawClassic(gl, VP, f) {
      const old = gl.getParameter(gl.CURRENT_PROGRAM),
        vao = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
      const unit = gl.getParameter(gl.ACTIVE_TEXTURE),
        cull = gl.isEnabled(gl.CULL_FACE);
      try {
        let render = classic.get(gl);
        if (!render) {
          render = initClassic(gl, data, ids, paint.image);
          classic.set(gl, render);
        }
        render(VP, f, transforms);
      } finally {
        gl.useProgram(old);
        gl.bindVertexArray(vao);
        gl.activeTexture(unit);
        if (cull) gl.enable(gl.CULL_FACE);
      }
    },
  };
}

// The Classic renderer owns its WebGL2 context. Unit 0 holds the map atlas.
function initClassic(gl, data, ids, image) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, "#version 300 es\n" + source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  for (const [key, arr] of [
    [gl.ARRAY_BUFFER, data],
    [gl.ELEMENT_ARRAY_BUFFER, ids],
  ]) {
    gl.bindBuffer(key, gl.createBuffer());
    gl.bufferData(key, arr, gl.STATIC_DRAW);
  }
  attributes.forEach(([, count, offset], i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, count, gl.FLOAT, false, 48, offset * 4);
  });
  gl.useProgram(program);
  const u = {};
  for (const name of ["vp", "joints", "paint", "eye", "sun", "haze", "fogD", "power"])
    u[name] = gl.getUniformLocation(program, name);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform1i(u.paint, 1);
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 4, 256);
  gl.uniform1i(u.joints, 2);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
  return (VP, f, matrices) => {
    gl.useProgram(program);
    gl.bindVertexArray(vao);
    gl.disable(gl.CULL_FACE);
    gl.activeTexture(gl.TEXTURE2);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4, 256, gl.RGBA, gl.FLOAT, matrices);
    gl.uniformMatrix4fv(u.vp, false, VP);
    gl.uniform3fv(u.sun, f.light.dir);
    gl.uniform3fv(u.haze, f.fog.color);
    gl.uniform3f(u.eye, f.camera.x, f.camera.y, f.camera.z);
    gl.uniform1f(u.fogD, f.fog.density);
    gl.uniform1f(u.power, 0.55 + 0.45 * Math.sin(f.climate[0] * 5) + (f.energy559 || 0));
    gl.drawElements(gl.TRIANGLES, ids.length, gl.UNSIGNED_INT, 0);
  };
}
