import * as THREE from "three";

const initParams = {
  count: 5000,
  particleSize: 4,
  width: 20,
  depth: 8,
  height: 25,
  riseSpeed: 0.4,
  spread: 0.3,
  turbulence: 0.3,
  density: 0.16,
  color: 0xffffff,
};

const meta = {
  init: [
    { key: "count", type: "number", label: "初始粒子数量", min: 500, max: 12000, step: 500 },
    { key: "width", type: "number", label: "初始喷口宽度", min: 1, max: 40, step: 0.1 },
    { key: "depth", type: "number", label: "初始喷口深度", min: 0.5, max: 20, step: 0.1 },
  ],
  props: [
    { key: "userData.height", type: "number", label: "上升高度", min: 5, max: 60, step: 0.1 },
    { key: "userData.turbulence", type: "number", label: "湍流强度", min: 0, max: 1, step: 0.01 },
    { key: "userData.density", type: "number", label: "浓度", min: 0.1, max: 2, step: 0.01 },
    { key: "userData.width", type: "number", label: "喷口宽度", min: 1, max: 40, step: 0.1 },
    { key: "userData.depth", type: "number", label: "喷口深度", min: 0.5, max: 20, step: 0.1 },
    { key: "userData.riseSpeed", type: "number", label: "上升速度", min: 0.05, max: 2, step: 0.01 },
    { key: "userData.spread", type: "number", label: "扩散范围", min: 0, max: 3, step: 0.01 },
    { key: "userData.count", type: "number", label: "粒子数量", min: 500, max: 12000, step: 500 },
    { key: "userData.particleSize", type: "number", label: "粒子大小", min: 0.1, max: 8, step: 0.1 },
    { key: "userData.color", type: "color", label: "蒸汽颜色" },
  ],
};

function createGeometry(params) {
  const geo = new THREE.BufferGeometry();
  const positions = [];
  const sizes = [];
  const phases = [];
  const velocities = [];

  for (let i = 0; i < params.count; i++) {
    positions.push(
      (Math.random() - 0.5) * params.width,
      Math.random() * 0.3,
      (Math.random() - 0.5) * params.depth,
    );
    sizes.push(params.particleSize * (0.6 + Math.random() * 0.8));
    phases.push(Math.random());
    velocities.push(
      (Math.random() - 0.5) * params.spread,
      params.riseSpeed * (0.8 + Math.random() * 0.4),
      (Math.random() - 0.5) * params.spread * 0.5,
    );
  }

  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("size", new THREE.Float32BufferAttribute(sizes, 1));
  geo.setAttribute("phase", new THREE.Float32BufferAttribute(phases, 1));
  geo.setAttribute("velocity", new THREE.Float32BufferAttribute(velocities, 3));
  return geo;
}

function create(storage) {
  const params = { ...initParams, ...(storage ?? {}), ...(storage?.initParams ?? {}) };

  const root = new THREE.Group();
  root.name = "Steam";

  const uniforms = {
    time: { value: 0 },
    baseColor: { value: new THREE.Color(params.color) },
    height: { value: params.height },
    turbulence: { value: params.turbulence },
    density: { value: params.density },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
        #include <common>
        #include <logdepthbuf_pars_vertex>
        attribute float size;
        attribute float phase;
        attribute vec3 velocity;
        uniform float time;
        uniform float height;
        uniform float turbulence;
        varying float vAlpha;
        varying float vAge;
        void main() {
            float age = mod(time * 0.3 + phase, 1.0);
            vAge = age;
            vec3 pos = position + velocity * age * height;
            pos.x += sin(age * 8.0 + phase * 20.0) * turbulence * (0.5 + age);
            pos.z += cos(age * 6.0 + phase * 15.0) * turbulence * (0.3 + age * 0.5);
            pos.x *= (1.0 + age * 1.5);
            pos.z *= (1.0 + age * 0.8);
            vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
            gl_Position = projectionMatrix * mvPosition;
            gl_PointSize = size * (1.0 + age * 3.0) * (250.0 / -mvPosition.z);
            float fadeIn = smoothstep(0.0, 0.1, age);
            float fadeOut = 1.0 - smoothstep(0.6, 1.0, age);
            vAlpha = fadeIn * fadeOut;
            #include <logdepthbuf_vertex>
        }
    `,
    fragmentShader: `
        #include <common>
        #include <logdepthbuf_pars_fragment>
        uniform vec3 baseColor;
        uniform float density;
        varying float vAlpha;
        varying float vAge;
        void main() {
            float dist = length(gl_PointCoord - 0.5) * 2.0;
            if (dist > 1.0) discard;
            float edge = 1.0 - smoothstep(0.3, 1.0, dist);
            vec3 color = mix(baseColor, vec3(0.85, 0.88, 0.92), vAge * 0.3);
            float alpha = vAlpha * edge * density;
            gl_FragColor = vec4(color * alpha, alpha);
            #include <logdepthbuf_fragment>
        }
    `,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    transparent: true,
  });

  const particles = new THREE.Points(createGeometry(params), material);
  particles.renderOrder = 999;
  particles.frustumCulled = false;
  root.add(particles);

  root.userData.params = params;
  root.userData.particles = particles;
  root.userData.uniforms = uniforms;
  root.userData.time = 0;

  const applyUniforms = () => {
    uniforms.baseColor.value.set(params.color);
    uniforms.height.value = params.height;
    uniforms.turbulence.value = params.turbulence;
    uniforms.density.value = params.density;
  };

  const rebuildGeometry = () => {
    const previous = particles.geometry;
    particles.geometry = createGeometry(params);
    if (previous && typeof previous.dispose === "function") previous.dispose();
  };

  // 只改 uniform 的参数
  const defineUniformNumber = (key, uniformName, min, max) => {
    Object.defineProperty(root.userData, key, {
      enumerable: true,
      configurable: true,
      get() {
        return params[key];
      },
      set(value) {
        const num = Number(value);
        if (!Number.isFinite(num)) return;
        params[key] = Math.min(max, Math.max(min, num));
        uniforms[uniformName].value = params[key];
      },
    });
  };

  // 需要重建几何体的参数
  const defineGeometryNumber = (key, min, max, integer = false) => {
    Object.defineProperty(root.userData, key, {
      enumerable: true,
      configurable: true,
      get() {
        return params[key];
      },
      set(value) {
        const num = Number(value);
        if (!Number.isFinite(num)) return;
        const clamped = Math.min(max, Math.max(min, num));
        const next = integer ? Math.round(clamped) : clamped;
        if (next === params[key]) return;
        params[key] = next;
        rebuildGeometry();
      },
    });
  };

  defineUniformNumber("height", "height", 5, 60);
  defineUniformNumber("turbulence", "turbulence", 0, 1);
  defineUniformNumber("density", "density", 0.1, 2);

  defineGeometryNumber("width", 1, 40);
  defineGeometryNumber("depth", 0.5, 20);
  defineGeometryNumber("riseSpeed", 0.05, 2);
  defineGeometryNumber("spread", 0, 3);
  defineGeometryNumber("count", 500, 12000, true);
  defineGeometryNumber("particleSize", 0.1, 8);

  Object.defineProperty(root.userData, "color", {
    enumerable: true,
    configurable: true,
    get() {
      return uniforms.baseColor.value;
    },
    set(value) {
      if (value === undefined || value === null) return;
      uniforms.baseColor.value.set(value);
      params.color = uniforms.baseColor.value.getHex();
    },
  });

  applyUniforms();

  return root;
}

function setStorage(root, storage) {
  if (!storage) return;
  const { params } = root.userData;
  if (storage.height !== undefined) root.userData.height = storage.height;
  if (storage.turbulence !== undefined) root.userData.turbulence = storage.turbulence;
  if (storage.density !== undefined) root.userData.density = storage.density;
  if (storage.width !== undefined) root.userData.width = storage.width;
  if (storage.depth !== undefined) root.userData.depth = storage.depth;
  if (storage.riseSpeed !== undefined) root.userData.riseSpeed = storage.riseSpeed;
  if (storage.spread !== undefined) root.userData.spread = storage.spread;
  if (storage.count !== undefined) root.userData.count = storage.count;
  if (storage.particleSize !== undefined) root.userData.particleSize = storage.particleSize;
  if (storage.color !== undefined) {
    root.userData.color = storage.color;
    params.color = root.userData.uniforms.baseColor.value.getHex();
  }
}

function getStorage(root) {
  const { params, uniforms } = root.userData;
  return {
    count: params.count,
    particleSize: params.particleSize,
    width: params.width,
    depth: params.depth,
    height: params.height,
    riseSpeed: params.riseSpeed,
    spread: params.spread,
    turbulence: params.turbulence,
    density: params.density,
    color: uniforms.baseColor.value.getHex(),
  };
}

function update(root) {
  const { uniforms } = root.userData;
  if (!uniforms) return;
  // 与原示例一致：每帧累加 0.01
  root.userData.time += 0.01;
  uniforms.time.value = root.userData.time;
}

export default {
  id: "steam",
  name: "蒸汽",
  description: "GPU 蒸汽粒子（Points + 自定义着色器，随高度上飘并湍流扩散），默认尺寸放大版",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
  update,
};
