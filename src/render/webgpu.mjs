// Experimental Animal Strike v5.21 renderer. Three.js supplies the cameras,
// instanced draw lists, GLB loading and poses. All passes here run on WebGPU.
import { sceneShader, postShader, breezeShader } from "./webgpu-shaders.mjs?v=579";

const depthFormat = "depth24plus";
const blend = {
  color: { srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha" },
  alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha" },
};
const vertexData = {
  arrayStride: 24,
  attributes: [
    { shaderLocation: 0, offset: 0, format: "float32x3" },
    { shaderLocation: 1, offset: 12, format: "float32x3" },
  ],
};
const textured = {
  arrayStride: 32,
  attributes: [...vertexData.attributes, { shaderLocation: 7, offset: 24, format: "float32x2" }],
};
const instances = {
  arrayStride: 80,
  stepMode: "instance",
  attributes: Array.from({ length: 5 }, (_, i) => ({
    shaderLocation: i + 2,
    offset: i * 16,
    format: "float32x4",
  })),
};
const resource = (buffer) => ({ buffer });

async function pipelines(device, format, samples) {
  async function compile(label, code) {
    const module = device.createShaderModule({ label, code });
    if (module.getCompilationInfo) {
      const info = await module.getCompilationInfo();
      const error = info.messages.find((m) => m.type === "error");
      if (error) throw Error(label + " line " + error.lineNum + " " + error.message);
    }
    return module;
  }
  const [mod, post] = await Promise.all([compile("World", sceneShader), compile("Lens", postShader)]);
  const both = GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
    frag = GPUShaderStage.FRAGMENT;
  const layout = (...entries) =>
    device.createBindGroupLayout({
      entries: entries.map((item, binding) => ({ binding, visibility: frag, ...item })),
    });
  const uniform = { buffer: { type: "uniform" }, visibility: both };
  const depth = layout(uniform);
  const main = layout(uniform, { texture: { sampleType: "depth" } }, { sampler: { type: "comparison" } }, {texture:{}},{sampler:{}});
  const map = layout({ texture: {} }, { sampler: {} });
  const lens = layout(uniform, { texture: {} }, { sampler: {} });
  const joints=layout({buffer:{type:"uniform"},visibility:GPUShaderStage.VERTEX});
  const foxFormat={arrayStride:64,attributes:[...vertexData.attributes,
    {shaderLocation:2,offset:24,format:"float32x2"},
    {shaderLocation:3,offset:32,format:"float32x4"},
    {shaderLocation:4,offset:48,format:"float32x4"}]};
  const spikeFormat={arrayStride:48,attributes:[...vertexData.attributes,
    {shaderLocation:2,offset:24,format:"float32x2"},{shaderLocation:3,offset:32,format:"float32x4"}]};
  const stack = (...bindGroupLayouts) => device.createPipelineLayout({ bindGroupLayouts });
  const view = stack(main),
    weapon = stack(main, map);
  function create(label, layout, vs, fs, buffers, opts = {}) {
    const { alpha, shadow, mask, sky, postFX } = opts;
    const module = postFX ? post : mod;
    return device.createRenderPipelineAsync({
      label,
      layout,
      vertex: { module, entryPoint: vs, buffers },
      fragment: {
        module,
        entryPoint: fs,
        targets: shadow
          ? []
          : [
              {
                format,
                blend: alpha ? blend : undefined,
                writeMask: mask ? 0 : GPUColorWrite.ALL,
              },
            ],
      },
      primitive: { topology: "triangle-list", cullMode: opts.twoSided ? "none" : "back" },
      depthStencil: postFX
        ? undefined
        : {
            format: depthFormat,
            depthWriteEnabled: !alpha && !sky,
            depthCompare: sky ? "always" : alpha ? "less-equal" : "less",
            // The 3x3 PCF kernel crosses texels on sloped surfaces, especially at 1024px.
            ...(shadow ? { depthBiasSlopeScale: 2.25, depthBiasClamp: 0.003 } : {}),
          },
      multisample: { count: postFX || shadow ? 1 : samples },
    });
  }
  const geometry = [vertexData, instances],
    model = [textured, instances];
  const specs = {
    sky: create("Sky", view, "skyVS", "skyFS", [], { sky: true }),
    solid: create("Scene", view, "mainVS", "mainFS", geometry),
    mask: create("Ghost depth", view, "mainVS", "mainFS", geometry, { mask: true }),
    glass: create("Glass and ghosts", view, "mainVS", "mainFS", geometry, { alpha: true }),
    shadow: create("Sun", stack(depth), "shadowVS", "shadowFS", geometry, { shadow: true }),
    fox: create("Fox",stack(main,map,joints),"foxVS","weaponFS",[foxFormat]),
    spike: create("Spike",stack(main,map,joints),"spikeVS","spikeFS",[spikeFormat],{twoSided:true}),
    glb: create("Weapon", weapon, "weaponVS", "weaponFS", model, { twoSided: true }),
    window: create("Weapon glass", weapon, "weaponVS", "weaponFS", model, { twoSided: true, alpha: true }),
    post: create("Color and lens", stack(lens), "quad", "grade", [], { postFX: true }),
  };
  const p = { depth, main, map, lens, joints };
  p.breeze = await device.createComputePipelineAsync({layout:"auto", label:"Weather drift",
    compute:{module:await compile("Breeze",breezeShader),entryPoint:"breeze"}});

  await Promise.all(
    Object.entries(specs).map(async ([key, value]) => {
      p[key] = await value;
    }),
  );
  return p;
}

function interleave(g, includeUV = false, reuse) {
  const { position: p, normal: n, uv } = g.attributes;
  const stride = includeUV ? 8 : 6,
    out = reuse || new Float32Array(p.count * stride);
  for (let i = 0, j = 0; i < p.count; i++, j += stride) {
    out[j] = p.getX(i);
    out[j + 1] = p.getY(i);
    out[j + 2] = p.getZ(i);
    out[j + 3] = n?.getX(i) ?? 0;
    out[j + 4] = n?.getY(i) ?? 1;
    out[j + 5] = n?.getZ(i) ?? 0;
    if (includeUV && uv) {
      out[j + 6] = uv.getX(i);
      out[j + 7] = uv.getY(i);
    }
  }
  return out;
}

function build(device, context, canvas, format, samples, p, src) {
  const { layers, shapes, ghosts, cube, looks } = src;
  const queue = device.queue;
  const buf = (size, usage, label) =>
    device.createBuffer({ size: Math.ceil(size / 4) * 4, usage: usage | GPUBufferUsage.COPY_DST, label });
  function upload(data, usage, label) {
    const gpu = buf(data.byteLength, usage, label);
    queue.writeBuffer(gpu, 0, data);
    return gpu;
  }
  function mesh(data, index) {
    // Uint32 also keeps writes aligned for an odd number of 16-bit indices.
    const ids = index ? new Uint32Array(index) : null;
    return {
      vertex: upload(data, GPUBufferUsage.VERTEX, "Mesh"),
      index: ids ? upload(ids, GPUBufferUsage.INDEX, "Mesh index") : null,
      count: ids?.length ?? data.length / 6,
    };
  }
  const box = mesh(cube);
  const geo = { box };
  for (const [kind, s] of Object.entries(shapes)) geo[kind] = mesh(interleave(s.src), s.src.index?.array);
  const set = (layer, geometry = box) => ({ layer, geometry, capacity: 0, buffer: null });
  const terrain = set(layers.static);
  const casters = set(layers.sun539);
  let sunRevision = -1;
  const dynamic = [set(layers.dynamic), ...Object.keys(shapes).map((k) => set(shapes[k], geo[k]))];
  const world = [terrain, ...dynamic];
  const shadowWorld = [casters, ...dynamic];
  const spirit = Object.keys(ghosts).map((k) => set(ghosts[k], geo[k]));
  const hands = [set(layers.viewmodel), ...Object.keys(layers).filter(k=>k.startsWith("hand_"))
    .map(k=>set(layers[k],geo[k.slice(5)]))],
    glass = [set(layers.vmGlass)];
  const haze = [set(layers.env)];
  let breezeBuffer, breezeGroup;
  const movable = [...dynamic, ...spirit, ...haze];
  let staticVersion = -1;
  function sync(batch) {
    const l = batch.layer;
    if (!l.n) return;
    if (batch.capacity < l.n) {
      batch.buffer?.destroy();
      batch.capacity = l.cap;
      batch.buffer = buf(l.data.byteLength, GPUBufferUsage.VERTEX | (l===layers.env ? GPUBufferUsage.STORAGE : 0), "Instances");
    }
    queue.writeBuffer(batch.buffer, 0, l.data, 0, 20 * l.n);
  }

  // Bind two immutable snapshots per frame so the viewmodel never overwrites world uniforms.
  const pack = (size, label) => ({
    values: new Float32Array(size),
    gpu: buf(size * 4, GPUBufferUsage.UNIFORM, label),
  });
  const main = pack(160, "World"),
    hand = pack(160, "First-person"),
    lens = pack(44, "Post");
  const group = (layout, ...items) =>
    device.createBindGroup({ layout, entries: items.map((resource, binding) => ({ binding, resource })) });
  const sunGroup = group(p.depth, resource(main.gpu));
  const compare = device.createSampler({ compare: "less-equal", magFilter: "linear", minFilter: "linear" });
  const linear = device.createSampler({ magFilter: "linear", minFilter: "linear" });
  const stone=device.createTexture({
    label:"Stone and pigment", size:[src.pigment[0].size,src.pigment[0].size],
    format:"rgba8unorm",mipLevelCount:src.pigment.length,
    usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST
  });
  src.pigment.forEach(({size,data},mipLevel)=>queue.writeTexture(
    {texture:stone,mipLevel},data,{bytesPerRow:size*4},[size,size]));
  const surface=stone.createView(), filter=device.createSampler({
    addressModeU:"repeat",addressModeV:"repeat",minFilter:"linear",magFilter:"linear",
    mipmapFilter:"linear",maxAnisotropy:4
  });
  let shadow, shadowView;
  let staticDepth=null,staticView=null,cachedRev=-1;
  const lastSun=new Float64Array(16);
  function free541(){
    staticDepth?.destroy();
    staticDepth=staticView=null;
    cachedRev=-1;
  }
  function setSun(size) {
    const dim = Math.max(1, size);
    if (shadow?.width === dim) return;
    free541();
    shadow?.destroy();
    shadow = device.createTexture({
      size: [dim, dim],
      format: depthFormat,
      label: "Sun map",
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
    });
    shadowView = shadow.createView();
    for (const state of [main, hand]) state.group = group(p.main, resource(state.gpu), shadowView, compare,surface,filter);
  }
  let width = 0,
    height = 0,
    depth,
    color,
    ms,
    depthView,
    msView,
    postView,
    postGroup;
  const limit = device.limits.maxTextureDimension2D;
  function resize(w, h) {
    const scale = Math.min(1, limit / w, limit / h);
    w = Math.max(1, Math.floor(w * scale));
    h = Math.max(1, Math.floor(h * scale));
    if (w !== width || h !== height) {
      width = canvas.width = w;
      height = canvas.height = h;
      depth?.destroy();
      color?.destroy();
      ms?.destroy();
      const usage = GPUTextureUsage.RENDER_ATTACHMENT;
      const desc = { size: [w, h], sampleCount: samples, usage };
      depth = device.createTexture({ ...desc, format: depthFormat, label: "Depth" });
      depthView = depth.createView();
      if (samples > 1) {
        ms = device.createTexture({ ...desc, format, label: "MSAA" });
        msView = ms.createView();
      }
      color = postView = postGroup = null;
    }
    return { width, height, aspect: width / height };
  }
  function postTarget() {
    if (!postView) {
      color = device.createTexture({
        size: [width, height],
        format,
        label: "Before lens",
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
      });
      postView = color.createView();
      postGroup = group(p.lens, resource(lens.gpu), postView, linear);
    }
    return postView;
  }
  function uniforms(f, mat, size) {
    const L = f.light,
      eye = f.camera,
      q = f.quality || {},
      d = main.values;
    d.set(mat.vp, 0);
    d.set(mat.inv, 16);
    d.set(mat.sun, 32);
    d.set([eye.x, eye.y, eye.z, f.fog.density], 48);
    d.set(L.dir, 52);
    d[55] = f.brightness ?? 1;
    d.set(L.color, 56);
    d[59] = f.flash || 0;
    d.set(L.ambient, 60);
    d[63] = Math.min(f.lights?.length || 0, 8);
    d.set(L.ground, 64);
    d[67] = q.textures ? 1 : 0;
    d.set(f.fog.color, 68);
    d[71] = 0.12 * (q.specInt ?? 1);
    d.set(f.sky?.horizon || f.clear, 72);
    d[75] = f.sky?.sun || 0;
    d.set(f.sky?.zenith || f.clear, 76);
    d[79] = q.shadowSoft ?? 1;
    d[80] = size;
    d[81] = layers.env.n;
    d[82] = f.energy559 || 0;
    d.set(f.climate,148);
    d.set(f.field,152);
    d.set(f.arena,156);
    for (let i = 0; i < d[63]; i++) {
      const v = f.lights[i];
      d.set([v.x, v.y, v.z, v.rad], 84 + 4 * i);
      d.set([v.r, v.g, v.b, 0], 116 + 4 * i);
    }
    queue.writeBuffer(main.gpu, 0, d);
    if (f.viewmodel) {
      const v = hand.values;
      v.set(d);
      v.set(mat.vm, 0);
      v.fill(0, 48, 52);
      v.set(f.viewmodel.lightDir, 52);
      v[63] = v[67] = v[80] = 0;
      v[71] = 0.25 * (q.specInt ?? 1);
      queue.writeBuffer(hand.gpu, 0, v);
    }
    if (f.real) {
      const r = f.real,
        s = r.scope,
        lk = looks[r.look] || looks.neutral,
        k = r.warmth || 0;
      lens.values.set([
        width,
        height,
        0,
        0,
        s?.cx || 0,
        s?.cy || 0,
        s?.k || 0,
        s?.ret || 0,
        s?.shx || 0,
        s?.shy || 0,
        s?.shK || 0,
        0,
        r.exposure ?? 1,
        (r.contrast ?? 1) * lk.con,
        (r.saturation ?? 1) * lk.sat,
        r.vignette || 0,
        ...lk.lift,
        lk.split,
        ...lk.gain,
        0,
        1 + k * 0.08,
        1 + k * 0.01,
        1 - k * 0.1,
        0,
        r.chromAb || 0,
        r.sharpen || 0,
        r.grain || 0,
        performance.now() / 1000,
      ]);
      lens.values[2]=r.heat522||0;
      if(r.heat554)lens.values.set(r.heat554,32);
      else lens.values.fill(0,32);
      queue.writeBuffer(lens.gpu, 0, lens.values);
    }
  }

  // The Three.js weapon pool owns poses, including ADS. Share static geometry
  // and textures across actors and send just one instance stream per frame.
  const meshes = new WeakMap(),
    textures = new Map();
  const wrap = device.createSampler({
    minFilter: "linear",
    magFilter: "linear",
    addressModeU: "repeat",
    addressModeV: "repeat",
  });
  function imageGroup(map) {
    const image = map?.image;
    if (!textures.has(image)) {
      const size = [image?.width || 1, image?.height || 1];
      if (Math.max(...size) > limit) throw Error("Weapon texture exceeds adapter limits");
      const tex = device.createTexture({
        size,
        format: "rgba8unorm",
        label: "GLB color",
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT,
      });
      if (image)
        queue.copyExternalImageToTexture({ source: image, flipY: !!map.flipY }, { texture: tex }, size);
      else queue.writeTexture({ texture: tex }, new Uint8Array([255, 255, 255, 255]), {}, size);
      textures.set(image, group(p.map, tex.createView(), wrap));
      if(map?.isCanvasTexture){
        const clean=()=>{map.removeEventListener("dispose",clean);textures.delete(image);tex.destroy()};
        map.addEventListener("dispose",clean);
      }
    }
    return textures.get(image);
  }
  const weaponSets = [
    { solid: [], glass: [], vapor: [] },
    { solid: [], glass: [], vapor: [] },
  ];
  let stream = new Float32Array(20 * 128),
    gpuStream,
    weaponCount = 0;
  // Use the same bone transforms as Three.js. A shared immutable vertex
  // buffer per LOD and a small joint palette per visible character.
  const foxDraws=[],foxSlots=[];
  function stageFox(node){
    const g=node.geometry;
    let geo=meshes.get(g);
    if(!geo){
      const attrs=g.attributes;
      const data=new Float32Array(attrs.position.count*16);
      let offset=0;
      for(const a of [attrs.position,attrs.normal,attrs.uv,attrs.skinIndex,attrs.skinWeight]){
        for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)data[i*16+offset+j]=a.getComponent(i,j);
        offset+=a.itemSize;
      }
      geo=mesh(data,g.index.array);
      meshes.set(g,geo);
    }
    let slot=foxSlots[foxDraws.length];
    if(!slot){
      const palette=buf(256*64,GPUBufferUsage.UNIFORM,"Fox bones");
      slot={palette,bind:group(p.joints,resource(palette)),tint:new Float32Array([1,1,1,1])};
      foxSlots.push(slot);
    }
    node.skeleton.update();
    queue.writeBuffer(slot.palette,0,node.skeleton.boneMatrices,0,node.skeleton.bones.length*16);
    node.material.color.toArray(slot.tint);
    queue.writeBuffer(slot.palette,255*64,slot.tint);
    slot.geo=geo;slot.texture=imageGroup(node.material.map);foxDraws.push(slot);
  }
  function drawFox(pass){
    if(!foxDraws.length)return;
    pass.setPipeline(p.fox);
    for(const slot of foxDraws){
      pass.setBindGroup(1,slot.texture);pass.setBindGroup(2,slot.bind);
      put(pass,slot.geo,slot.geo.count);objects++;
    }
  }
  function weapons(runtime, pov) {
    if(!pov)foxDraws.length=0;
    const lists = weaponSets[+pov];
    lists.solid.length = lists.glass.length = lists.vapor.length = 0;
    runtime?.visitMeshes?.(pov, (node) => {
      if(node.userData?.fox579){stageFox(node);return}
      const g = node.geometry;
      if (!g?.attributes?.position) return;
      let item = meshes.get(g);
      if (!item) {
        const geo = mesh(interleave(g, true), g.index?.array);
        if (!g.index) geo.count = g.attributes.position.count;
        item = geo;
        meshes.set(g, item);
      }
      // Finger poses, forearm profiles and wrist effects share the dynamic upload path.
      if(g.userData?.flex578 && item.flexVersion!==g.attributes.position.version){
        item.flexStream=interleave(g,true,item.flexStream);
        queue.writeBuffer(item.vertex,0,item.flexStream);
        item.flexVersion=g.attributes.position.version;
      }
      // Animated ribbons carry a small dynamic stream. Reuse its GPU allocation.
      if (node.material?.userData?.trail577 && item.frame577!==g.attributes.position.version) {
        const pos=g.attributes.position, tint=g.attributes.color;
        const dst=item.stream577??=new Float32Array(pos.count*8);
        for(let i=0,j=0;i<pos.count;i++,j+=8){
          dst[j]=pos.getX(i);dst[j+1]=pos.getY(i);dst[j+2]=pos.getZ(i);
          dst[j+3]=tint.getX(i);dst[j+4]=tint.getY(i);dst[j+5]=tint.getZ(i);
          dst[j+6]=tint.getW(i);
        }
        queue.writeBuffer(item.vertex,0,dst);
        item.frame577=pos.version;
      }
      function add(m, first, count) {
        if (!m || !m.visible || !count) return;
        if (weaponCount * 20 >= stream.length) {
          const old = stream;
          stream = new Float32Array(old.length * 2);
          stream.set(old);
        }
        const off = weaponCount * 20;
        stream.set(node.matrixWorld.elements, off);
        const c = m.color;
        // A solid first-person scope can use the alpha channel for its exit pupil.
        const pupil = pov && !m.transparent && m.userData?.pupil?.value;
        // Positive alpha tags above one share the GLB pipeline without extra bindings.
        const vapor = m.userData?.vapor576 && m.uniforms;
        if (m.userData?.trail577) {
          stream.set([1,1,m.opacity,7],off+16);
        } else if(m.userData?.edge577) {
          stream.set([1,1,1,6],off+16);
        } else if (vapor) {
          stream.set([vapor.clock.value, vapor.strength.value, vapor.charge.value, 5], off + 16);
        } else {
          const alpha = pupil ? -pupil : m.userData?.unlit575 ? 2 :
            m.userData?.ice576 ? 3 + m.opacity : m.opacity ?? 1;
          stream.set([c?.r ?? 1, c?.g ?? 1, c?.b ?? 1, alpha], off + 16);
        }
        const dest = vapor ? lists.vapor : m.transparent ? lists.glass : lists.solid;
        dest.push({ item, texture: imageGroup(m.map), first, count, slot: weaponCount++ });
      }
      if (Array.isArray(node.material)) {
        for (const entry of g.groups) add(node.material[entry.materialIndex], entry.start, entry.count);
      } else add(node.material, 0, item.count);
    });
  }

  let calls = 0,
    triangles = 0,
    objects = 0,
    postEnabled = false;
  function put(pass, geo, count, first = 0, n = 1) {
    pass.setVertexBuffer(0, geo.vertex);
    if (geo.index) {
      pass.setIndexBuffer(geo.index, "uint32");
      pass.drawIndexed(count, n, first);
    } else pass.draw(count, n, first);
    calls++;
    triangles += (n * count) / 3;
  }
  function draw(pass, batches, pipeline) {
    pass.setPipeline(pipeline);
    for (const batch of batches) {
      if (!batch.layer.n) continue;
      pass.setVertexBuffer(1, batch.buffer);
      put(pass, batch.geometry, batch.geometry.count, 0, batch.layer.n);
    }
  }
  let spikeResource;
  function drawSpike(pass, model) {
    if(!model)return;
    if(!spikeResource){
      const pose=buf(model.transforms.byteLength,GPUBufferUsage.UNIFORM,"Spike transforms");
      spikeResource={pose,geo:mesh(model.data,model.ids),bind:group(p.joints,resource(pose)),
        atlas:imageGroup({image:model.image,flipY:false})};
    }
    const item=spikeResource;
    queue.writeBuffer(item.pose,0,model.transforms);
    pass.setPipeline(p.spike);
    pass.setBindGroup(1,item.atlas);
    pass.setBindGroup(2,item.bind);
    put(pass,item.geo,item.geo.count);
    objects++;
  }
  function drawWeapons(pass, pov) {
    const lists = weaponSets[+pov];
    for (const key of ["solid", "glass", "vapor"]) {
      if (!lists[key].length) continue;
      pass.setPipeline(key === "solid" ? p.glb : p.window);
      for (const part of lists[key]) {
        pass.setBindGroup(1, part.texture);
        pass.setVertexBuffer(1, gpuStream, part.slot * 80, 80);
        put(pass, part.item, part.count, part.first);
      }
    }
  }
  const depthAttachment = (view) => ({
    view,
    depthClearValue: 1,
    depthLoadOp: "clear",
    depthStoreOp: "discard",
  });
  function render(f, mat, sunSize, revision, runtime) {
    const size = Math.min(sunSize, limit);
    setSun(size);
    uniforms(f, mat, size);
    if (staticVersion !== revision) {
      sync(terrain);
      staticVersion = revision;
    }
    if (size && layers.sun539.active539 && layers.sun539.rev !== sunRevision) {
      sync(casters);
      sunRevision = layers.sun539.rev;
    }
    for (const b of movable) sync(b);
    if (f.viewmodel) {
      for(const b of hands) sync(b);
      sync(glass[0]);
    }
    weaponCount = 0;
    weapons(runtime, false);
    if (f.viewmodel) weapons(runtime, true);
    if (weaponCount) {
      if (!gpuStream || gpuStream.size < stream.byteLength) {
        gpuStream?.destroy();
        gpuStream = buf(stream.byteLength, GPUBufferUsage.VERTEX, "GLB poses");
      }
      queue.writeBuffer(gpuStream, 0, stream, 0, 20 * weaponCount);
    }
    calls = triangles = 0;
    objects = terrain.layer.n + weaponCount;
    for (const b of movable) objects += b.layer.n;
    if (f.viewmodel) objects += hands.reduce((n,b)=>n+b.layer.n,0) + layers.vmGlass.n;
    const cmd = device.createCommandEncoder({ label: "Animal Strike" });
    if (layers.env.n) {
      if (breezeBuffer !== haze[0].buffer) {
        breezeBuffer = haze[0].buffer;
        breezeGroup = group(p.breeze.getBindGroupLayout(0), resource(main.gpu), resource(breezeBuffer));
      }
      const compute = cmd.beginComputePass();
      compute.setPipeline(p.breeze);
      compute.setBindGroup(0,breezeGroup);
      compute.dispatchWorkgroups(Math.ceil(layers.env.n/64));
      compute.end();
    }
    if ((!size || !layers.sun539.cache541) && staticDepth) free541();
    if (size) {
      const pass = (view,batches,load) => {
        const rp=cmd.beginRenderPass({
          label: "Shadow map", colorAttachments: [],
          depthStencilAttachment:{ ...depthAttachment(view),depthLoadOp:load,depthStoreOp:"store" }
        });
        rp.setBindGroup(0,sunGroup);
        draw(rp,batches,p.shadow);
        rp.end();
      };
      if(layers.sun539.cache541) {
        if(!staticDepth) {
          staticDepth=device.createTexture({size:[size,size],format:depthFormat,label:"Static depth",
            usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC});
          staticView=staticDepth.createView();
        }
        let dirty=cachedRev!==sunRevision;
        for(let i=0;i<16&&!dirty;i++)dirty=lastSun[i]!==mat.sun[i];
        if(dirty){
          pass(staticView,[casters],"clear");
          cachedRev=sunRevision;lastSun.set(mat.sun);src.shadowStat?.("build");
        }else src.shadowStat?.("hit");
        cmd.copyTextureToTexture({texture:staticDepth},{texture:shadow},[size,size,1]);
        pass(shadowView,dynamic,"load");
      } else {
        src.shadowStat?.("off");
        pass(shadowView,layers.sun539.active539?shadowWorld:world,"clear");
      }
    }
    const screen = context.getCurrentTexture().createView();
    postEnabled = !!f.real;
    const target = postEnabled ? postTarget() : screen;
    function begin(pov) {
      const last = pov || !f.viewmodel;
      const attachment = {
        view: msView || target,
        loadOp: pov ? "load" : "clear",
        clearValue: [...f.clear, 1],
        storeOp: msView && last ? "discard" : "store",
      };
      if (last && msView) attachment.resolveTarget = target;
      return cmd.beginRenderPass({
        label: pov ? "Hands" : "World",
        colorAttachments: [attachment],
        depthStencilAttachment: depthAttachment(depthView),
      });
    }
    // The depth clear for the viewmodel leaves the world colors intact.
    const pass = begin(false);
    pass.setBindGroup(0, main.group);
    pass.setPipeline(p.sky);
    pass.draw(3);
    calls++;
    triangles++;
    draw(pass, world, p.solid);
    drawSpike(pass, f.spike);
    drawFox(pass);
    drawWeapons(pass, false);
    draw(pass, spirit, p.mask);
    draw(pass, spirit, p.glass);
    draw(pass, haze, p.glass);
    pass.end();
    if (f.viewmodel) {
      const pov = begin(true);
      pov.setBindGroup(0, hand.group);
      draw(pov, hands, p.solid);
      draw(pov, glass, p.glass);
      drawWeapons(pov, true);
      pov.end();
    }
    if (f.real) {
      const fx = cmd.beginRenderPass({
        label: "Post",
        colorAttachments: [{ view: screen, loadOp: "clear", clearValue: [0, 0, 0, 1], storeOp: "store" }],
      });
      fx.setPipeline(p.post);
      fx.setBindGroup(0, postGroup);
      fx.draw(3);
      fx.end();
      calls++;
      triangles++;
    }
    queue.submit([cmd.finish()]);
  }
  function stats() {
    return {
      calls,
      triangles,
      objects,
      width,
      height,
      shadows: main.values[80],
      lights: main.values[63],
      bloom: "off",
      post: postEnabled,
      samples,
    };
  }
  function pause() {
    // A GLB map can be active for many rounds. Release the largest attachments.
    depth?.destroy();
    color?.destroy();
    ms?.destroy();
    free541();
    shadow?.destroy();
    depth = color = ms = shadow = shadowView = depthView = msView = postView = postGroup = null;
    main.group = hand.group = null;
    width = height = 0;
    canvas.width = canvas.height = 1;
  }
  return { resize, render, stats, pause };
}

// Never acquire a WebGPU context on the input/WebGL canvas. Loss, timeout,
// validation and shader errors can all return to WebGL without reloading the room.
export async function startWebGPU(src, signal, onFailure) {
  signal.throwIfAborted();
  const gpu = navigator.gpu;
  if (!globalThis.isSecureContext || !gpu) throw Error("WebGPU unavailable on this browser or origin");
  const adapter = await gpu.requestAdapter({ powerPreference: "high-performance" });
  if (!adapter) throw Error("No WebGPU adapter");
  const software = adapter.info?.isFallbackAdapter ?? adapter.isFallbackAdapter ?? false;
  if (src.auto && software) throw Error("Auto skipped software WebGPU");
  signal.throwIfAborted();
  const device = await adapter.requestDevice();
  let canvas,
    context,
    disposed = false,
    activated = false,
    failed;
  function dispose() {
    if (disposed) return;
    disposed = true;
    signal.removeEventListener("abort", dispose);
    canvas?.remove();
    try {
      context?.unconfigure();
    } catch {}
    device.destroy();
  }
  function fail(message) {
    if (disposed) return;
    failed = Error(message);
    dispose();
    if (activated) onFailure(failed);
  }
  signal.addEventListener("abort", dispose, { once: true });
  device.lost.then((info) => fail("WebGPU device lost (" + info.reason + ")"));
  device.addEventListener("uncapturederror", (e) => fail(e.error.message || "WebGPU device error"));
  try {
    signal.throwIfAborted();
    device.pushErrorScope("validation");
    canvas = document.createElement("canvas");
    canvas.id = "game-webgpu";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "pointer-events:none;display:none";
    context = canvas.getContext("webgpu");
    if (!context) throw Error("No WebGPU canvas");
    const format = gpu.getPreferredCanvasFormat(),
      samples = src.aa ? 4 : 1;
    context.configure({ device, format, alphaMode: "opaque" });
    const pipeline = await pipelines(device, format, samples);
    signal.throwIfAborted();
    if (failed) throw failed;
    const api = build(device, context, canvas, format, samples, pipeline, src);
    const issue = await device.popErrorScope();
    if (issue) throw Error(issue.message);
    signal.throwIfAborted();
    if (failed) throw failed;
    src.canvas.after(canvas);
    activated = true;
    return {
      ...api,
      dispose,
      software,
      show(on) {
        if (!on) api.pause();
        canvas.style.display = on ? "block" : "none";
      },
    };
  } catch (e) {
    dispose();
    throw e;
  }
}
