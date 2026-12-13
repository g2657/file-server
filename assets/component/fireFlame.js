import * as THREE from "three";

const ORIGINAL_FIRE_TEXTURE =
  "https://z2586300277.github.io/three-cesium-examples/files/images/fire.png";

const initParams = {
  size: 7,
  textureUrl: ORIGINAL_FIRE_TEXTURE,
};

const meta = {
  init: [
    { key: "size", type: "number", label: "初始尺寸", min: 0.5, max: 40, step: 0.1 },
    { key: "textureUrl", type: "string", label: "火焰贴图 URL" },
  ],
  props: [
    { key: "userData.size", type: "number", label: "尺寸", min: 0.5, max: 40, step: 0.1 },
    { key: "userData.magnitude", type: "number", label: "火焰高度", min: 0, max: 6, step: 0.01 },
    { key: "userData.lacunarity", type: "number", label: "细节频率", min: 1, max: 8, step: 0.01 },
    { key: "userData.gain", type: "number", label: "细节强度", min: 0, max: 1, step: 0.01 },
    { key: "userData.noiseScale", type: "vec4", label: "噪声缩放" },
    { key: "userData.seed", type: "number", label: "随机种子", min: 0, max: 20, step: 0.01 },
    { key: "userData.speed", type: "number", label: "流动速度", min: 0, max: 5, step: 0.01 },
    { key: "userData.depthTest", type: "boolean", label: "深度测试（可被场景遮挡）" },
    { key: "userData.renderOrder", type: "number", label: "渲染排序", min: -10, max: 100, step: 1 },
  ],
};

class FireMaterial extends THREE.ShaderMaterial {
  constructor() {
    super({
      defines: { ITERATIONS: "10", OCTIVES: "3" },
      uniforms: {
        fireTex: { value: null },
        color: { value: null },
        time: { value: 0.0 },
        seed: { value: 0.0 },
        invModelMatrix: { value: null },
        scale: { value: null },
        noiseScale: { value: new THREE.Vector4(1, 2, 1, 0.3) },
        magnitude: { value: 2.5 },
        lacunarity: { value: 3.0 },
        gain: { value: 0.6 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
        }`,
      fragmentShader: /* glsl */ `
        vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
        vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

        float snoise(vec3 v) {
          const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
          const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

          vec3 i = floor(v + dot(v, C.yyy));
          vec3 x0 = v - i + dot(i, C.xxx);

          vec3 g = step(x0.yzx, x0.xyz);
          vec3 l = 1.0 - g;
          vec3 i1 = min(g.xyz, l.zxy);
          vec3 i2 = max(g.xyz, l.zxy);

          vec3 x1 = x0 - i1 + C.xxx;
          vec3 x2 = x0 - i2 + C.yyy;
          vec3 x3 = x0 - D.yyy;

          i = mod289(i);
          vec4 p = permute(permute(permute(
                    i.z + vec4(0.0, i1.z, i2.z, 1.0))
                    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
                    + i.x + vec4(0.0, i1.x, i2.x, 1.0));

          float n_ = 0.142857142857;
          vec3 ns = n_ * D.wyz - D.xzx;

          vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

          vec4 x_ = floor(j * ns.z);
          vec4 y_ = floor(j - 7.0 * x_);

          vec4 x = x_ * ns.x + ns.yyyy;
          vec4 y = y_ * ns.x + ns.yyyy;
          vec4 h = 1.0 - abs(x) - abs(y);

          vec4 b0 = vec4(x.xy, y.xy);
          vec4 b1 = vec4(x.zw, y.zw);

          vec4 s0 = floor(b0) * 2.0 + 1.0;
          vec4 s1 = floor(b1) * 2.0 + 1.0;
          vec4 sh = -step(h, vec4(0.0));

          vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
          vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

          vec3 p0 = vec3(a0.xy, h.x);
          vec3 p1 = vec3(a0.zw, h.y);
          vec3 p2 = vec3(a1.xy, h.z);
          vec3 p3 = vec3(a1.zw, h.w);

          vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
          p0 *= norm.x;
          p1 *= norm.y;
          p2 *= norm.z;
          p3 *= norm.w;

          vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
          m = m * m;
          return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
        }

        uniform vec3 color;
        uniform float time;
        uniform float seed;
        uniform mat4 invModelMatrix;
        uniform vec3 scale;
        uniform vec4 noiseScale;
        uniform float magnitude;
        uniform float lacunarity;
        uniform float gain;
        uniform sampler2D fireTex;

        varying vec3 vWorldPos;

        float turbulence(vec3 p) {
          float sum = 0.0;
          float freq = 1.0;
          float amp = 1.0;
          for (int i = 0; i < OCTIVES; i++) {
            sum += abs(snoise(p * freq)) * amp;
            freq *= lacunarity;
            amp *= gain;
          }
          return sum;
        }

        vec4 samplerFire (vec3 p, vec4 scale) {
          vec2 st = vec2(sqrt(dot(p.xz, p.xz)), p.y);
          if (st.x <= 0.0 || st.x >= 1.0 || st.y <= 0.0 || st.y >= 1.0) return vec4(0.0);
          p.y -= (seed + time) * scale.w;
          p *= scale.xyz;
          st.y += sqrt(st.y) * magnitude * turbulence(p);
          if (st.y <= 0.0 || st.y >= 1.0) return vec4(0.0);
          return texture2D(fireTex, st);
        }

        vec3 localize(vec3 p) {
          return (invModelMatrix * vec4(p, 1.0)).xyz;
        }

        void main() {
          vec3 rayPos = vWorldPos;
          vec3 rayDir = normalize(rayPos - cameraPosition);
          float rayLen = 0.0288 * length(scale.xyz);
          vec4 col = vec4(0.0);
          for(int i = 0; i < ITERATIONS; i++) {
            rayPos += rayDir * rayLen;
            vec3 lp = localize(rayPos);
            lp.y += 0.5;
            lp.xz *= 2.0;
            col += samplerFire(lp, noiseScale);
          }
          col.a = col.r;
          gl_FragColor = col;
        }`,
    });
  }
}

// 与原始示例一致：BoxGeometry + FireMaterial，scale 作为体积尺寸
class Fire extends THREE.Mesh {
  constructor(scale = 7) {
    const geometry = new THREE.BoxGeometry();
    const material = new FireMaterial();
    super(geometry, material);

    this.scale.set(scale, scale, scale);
    this.material.transparent = true;
    this.material.depthWrite = false;
    this.material.depthTest = false;

    this.material.uniforms.invModelMatrix.value = new THREE.Matrix4();
    this.material.uniforms.scale.value = this.scale;
    this.material.uniforms.seed.value = Math.random() * 19.19;
    this.material.uniforms.color.value = new THREE.Color(0xeeeeee);
  }

  update(time) {
    this.updateMatrixWorld();
    this.material.uniforms.invModelMatrix.value.copy(this.matrixWorld).invert();
    this.material.uniforms.time.value = time;
  }

  setTexture(texture) {
    texture.magFilter = texture.minFilter = THREE.LinearFilter;
    texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
    this.material.uniforms.fireTex.value = texture;
  }
}

function createFireMaterialTexture() {
  // 仅当远程 fire.png 加载失败时使用，避免火焰完全不可见
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    const v = (y + 0.5) / size;
    for (let x = 0; x < size; x += 1) {
      const u = (x + 0.5) / size;
      const heat = Math.min(
        1,
        Math.max(0, Math.pow(1 - v, 0.9) * Math.pow(Math.max(0, 1 - u), 1.5)),
      );
      const index = (y * size + x) * 4;
      data[index] = Math.round(heat * 0.12 * 255);
      data[index + 1] = Math.round(Math.pow(heat, 1.8) * 0.12 * 255);
      data[index + 2] = Math.round(Math.pow(heat, 3.5) * 0.12 * 255);
      data[index + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.needsUpdate = true;
  return texture;
}

function create(storage) {
  const params = { ...initParams, ...(storage ?? {}), ...(storage?.initParams ?? {}) };

  const size = Number(params.size);
  const fire = new Fire(Number.isFinite(size) && size > 0 ? size : initParams.size);
  fire.name = "Fire";

  const state = { time: 0, speed: 1 };
  fire.userData.state = state;

  Object.defineProperty(fire.userData, "size", {
    enumerable: true,
    configurable: true,
    get() {
      return fire.scale.x;
    },
    set(value) {
      const num = Number(value);
      if (!Number.isFinite(num) || num <= 0) return;
      // 与原示例一致：scale 直接决定体积尺寸（uniform.scale 即引用该向量）
      fire.scale.setScalar(num);
    },
  });

  Object.defineProperty(fire.userData, "speed", {
    enumerable: true,
    configurable: true,
    get() {
      return state.speed;
    },
    set(value) {
      const num = Number(value);
      state.speed = Number.isFinite(num) && num >= 0 ? num : 1;
    },
  });

  for (const key of ["seed", "magnitude", "lacunarity", "gain"]) {
    Object.defineProperty(fire.userData, key, {
      enumerable: true,
      configurable: true,
      get() {
        return fire.material.uniforms[key].value;
      },
      set(value) {
        const num = Number(value);
        if (Number.isFinite(num)) fire.material.uniforms[key].value = num;
      },
    });
  }

  Object.defineProperty(fire.userData, "noiseScale", {
    enumerable: true,
    configurable: true,
    get() {
      const value = fire.material.uniforms.noiseScale.value;
      return { x: value.x, y: value.y, z: value.z, w: value.w };
    },
    set(value) {
      if (!value || typeof value !== "object") return;
      const uniform = fire.material.uniforms.noiseScale.value;
      for (const axis of ["x", "y", "z", "w"]) {
        const num = Number(value[axis]);
        if (value[axis] !== undefined && Number.isFinite(num)) uniform[axis] = num;
      }
    },
  });

  Object.defineProperty(fire.userData, "depthTest", {
    enumerable: true,
    configurable: true,
    get() {
      return fire.material.depthTest;
    },
    set(value) {
      fire.material.depthTest = !!value;
    },
  });

  Object.defineProperty(fire.userData, "renderOrder", {
    enumerable: true,
    configurable: true,
    get() {
      return fire.renderOrder;
    },
    set(value) {
      const num = Number(value);
      if (Number.isFinite(num)) fire.renderOrder = Math.round(num);
    },
  });

  state.speed = 1;

  const textureLoader = new THREE.TextureLoader();
  const url = params.textureUrl || ORIGINAL_FIRE_TEXTURE;
  textureLoader.load(
    url,
    (texture) => fire.setTexture(texture),
    undefined,
    () => fire.setTexture(createFireMaterialTexture()),
  );

  fire.update(0);
  return fire;
}

function setStorage(root, storage) {
  if (!storage) return;
  if (storage.size !== undefined) root.userData.size = storage.size;
  if (storage.speed !== undefined) root.userData.speed = storage.speed;
  if (storage.seed !== undefined) root.userData.seed = storage.seed;
  if (storage.magnitude !== undefined) root.userData.magnitude = storage.magnitude;
  if (storage.lacunarity !== undefined) root.userData.lacunarity = storage.lacunarity;
  if (storage.gain !== undefined) root.userData.gain = storage.gain;
  if (storage.noiseScale !== undefined) root.userData.noiseScale = storage.noiseScale;
  if (storage.depthTest !== undefined) root.userData.depthTest = storage.depthTest;
  if (storage.renderOrder !== undefined) root.userData.renderOrder = storage.renderOrder;
  root.update(root.userData.state.time);
}

function getStorage(root) {
  const uniforms = root.material.uniforms;
  return {
    size: root.scale.x,
    speed: root.userData.state.speed,
    seed: uniforms.seed.value,
    magnitude: uniforms.magnitude.value,
    lacunarity: uniforms.lacunarity.value,
    gain: uniforms.gain.value,
    noiseScale: {
      x: uniforms.noiseScale.value.x,
      y: uniforms.noiseScale.value.y,
      z: uniforms.noiseScale.value.z,
      w: uniforms.noiseScale.value.w,
    },
    depthTest: root.material.depthTest,
    renderOrder: root.renderOrder,
  };
}

function update(root, delta) {
  const state = root.userData.state;
  if (!state) return;
  const step = Math.min(Math.max(delta ?? 0, 0), 0.1);
  state.time += step * state.speed;
  // 与原示例的 clock.getElapsedTime() 等价
  root.update(state.time);
}

export default {
  id: "fireFlame",
  name: "火焰",
  description: "原示例体积火焰的组件化封装，着色器与材质设定（透明、不写深度、不做深度测试）保持原样",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
  update,
};
