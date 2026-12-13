import * as THREE from "three";

const CLOUD_TEXTURE_URL = "https://z2586300277.github.io/3d-file-server/images/channels/cloud.png";

const initParams = {
  count: 800,
  layers: 1,
  spread: 500,
  baseY: -15,
  heightSpan: 200,
  sizeScale: 1,
  speed: 30, // 原实现每毫秒 0.03，即每秒 30 个单位
  opacity: 0.9,
  edgeNoise: 0.3, // 边缘噪声侵蚀强度，0 为完全使用贴图原始轮廓
  bump: 1.2, // 由贴图 alpha 梯度生成的伪法线强度
  silver: 0.6, // 银边透光强度
  sunAngle: 35, // 太阳在屏幕平面内的方位角（度）
  colorTop: 0xffffff, // 受光颜色
  colorBottom: 0xc8d8e8, // 阴影颜色
  sunColor: 0xfff4dd, // 银边 / 阳光颜色
  fogColor: 0x4584b4,
  fogNear: -100,
  fogFar: 3000,
};

const meta = {
  init: [
    { key: "count", type: "number", label: "云朵数量", min: 50, max: 5000, step: 50 },
    { key: "layers", type: "number", label: "云层数", min: 1, max: 8, step: 1 },
    { key: "spread", type: "number", label: "横向范围", min: 50, max: 3000, step: 50 },
    { key: "sizeScale", type: "number", label: "云朵大小", min: 0.1, max: 5, step: 0.1 },
  ],
  props: [
    { key: "userData.count", type: "number", label: "云朵数量", min: 50, max: 5000, step: 50 },
    { key: "userData.layers", type: "number", label: "云层数", min: 1, max: 8, step: 1 },
    { key: "userData.spread", type: "number", label: "横向范围", min: 50, max: 3000, step: 50 },
    { key: "userData.sizeScale", type: "number", label: "云朵大小", min: 0.1, max: 5, step: 0.1 },
    { key: "userData.baseY", type: "number", label: "云层高度", min: -1000, max: 3000, step: 10 },
    { key: "userData.heightSpan", type: "number", label: "高度跨度", min: 10, max: 2000, step: 10 },
    { key: "userData.speed", type: "number", label: "滚动速度", min: 0, max: 300, step: 1 },
    { key: "userData.opacity", type: "number", label: "不透明度", min: 0, max: 1, step: 0.01 },
    { key: "userData.edgeNoise", type: "number", label: "边缘扰动", min: 0, max: 1, step: 0.01 },
    { key: "userData.bump", type: "number", label: "立体起伏", min: 0, max: 4, step: 0.01 },
    { key: "userData.silver", type: "number", label: "银边透光", min: 0, max: 2, step: 0.01 },
    { key: "userData.sunAngle", type: "number", label: "太阳方位(度)", min: -180, max: 180, step: 1 },
    { key: "userData.colorTop", type: "color", label: "受光颜色" },
    { key: "userData.colorBottom", type: "color", label: "阴影颜色" },
    { key: "userData.sunColor", type: "color", label: "阳光颜色" },
    { key: "userData.fogColor", type: "color", label: "雾颜色" },
    { key: "userData.fogNear", type: "number", label: "雾起始", min: -1000, max: 5000, step: 10 },
    { key: "userData.fogFar", type: "number", label: "雾结束", min: 0, max: 20000, step: 10 },
    { key: "rebuildClouds", type: "function", label: "重新生成云层" },
  ],
};

const VERTEX_SHADER = `
  attribute float aPhase;
  attribute float aOpacity;

  uniform float uTime;

  varying vec2 vUv;
  varying float vDepth;
  varying float vOpacity;
  varying float vPhase;

  void main() {
    vUv = uv;
    vOpacity = aOpacity;
    vPhase = aPhase;

    // 从实例矩阵提取平移与缩放
    vec3 instancePos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
    float sx = length(instanceMatrix[0].xyz);
    float sy = length(instanceMatrix[1].xyz);

    // 极缓慢的整体漂浮，保持原实现的静态观感
    instancePos.x += sin(uTime * 0.12 + aPhase) * 3.0;
    instancePos.y += cos(uTime * 0.09 + aPhase * 1.7) * 1.5;

    vec2 local = vec2(position.x * sx, position.y * sy);

    // 面向相机的 2D 随机旋转，避免相机转动时看到平面侧边
    float angle = aPhase * 0.5;
    float cs = cos(angle);
    float sn = sin(angle);
    vec2 rotated = vec2(local.x * cs - local.y * sn, local.x * sn + local.y * cs);

    vec4 mvPosition = modelViewMatrix * vec4(instancePos, 1.0);
    mvPosition.xy += rotated;

    vDepth = -mvPosition.z;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform vec3 uColorLit;
  uniform vec3 uColorShadow;
  uniform vec3 uSunColor;
  uniform vec3 uFogColor;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uOpacity;
  uniform float uEdgeNoise;
  uniform float uBump;
  uniform float uSilver;
  uniform vec2 uSunDir;

  varying vec2 vUv;
  varying float vDepth;
  varying float vOpacity;
  varying float vPhase;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  void main() {
    vec4 tex = texture2D(uMap, vUv);

    // 低强度噪声扰动贴图轮廓，去掉整齐的方片感
    vec2 np = vUv * 6.0 + vPhase * 3.1 + vec2(uTime * 0.03, uTime * 0.02);
    float n = noise(np) * 0.6 + noise(np * 2.3) * 0.4;
    float alpha = tex.a * mix(1.0, 0.55 + 0.9 * n, uEdgeNoise);
    alpha *= uOpacity * vOpacity;
    if (alpha < 0.01) discard;

    // 用贴图 alpha 的梯度做伪法线，云团表面产生起伏
    float eps = 0.01;
    float aL = texture2D(uMap, vUv - vec2(eps, 0.0)).a;
    float aR = texture2D(uMap, vUv + vec2(eps, 0.0)).a;
    float aD = texture2D(uMap, vUv - vec2(0.0, eps)).a;
    float aU = texture2D(uMap, vUv + vec2(0.0, eps)).a;
    vec3 normal = normalize(vec3(-(aR - aL) * uBump, -(aU - aD) * uBump, 1.0));

    vec3 lightDir = normalize(vec3(uSunDir * 0.6, 0.85));
    float diffuse = clamp(dot(normal, lightDir) * 0.5 + 0.5, 0.0, 1.0);

    // 顶部略亮、底部略暗
    float vertical = smoothstep(0.0, 1.0, vUv.y);
    float lit = clamp(diffuse * 0.65 + vertical * 0.35, 0.0, 1.0);

    // 颜色仍以贴图细节为主，只用光照色轻微调制
    vec3 color = tex.rgb * mix(uColorShadow, uColorLit, lit);

    // 银边：贴图薄边缘 + 朝向太阳的一侧被点亮
    float thin = 1.0 - smoothstep(0.12, 0.5, tex.a);
    float silver = thin * clamp(dot(normalize(vUv - 0.5 + vec2(1e-5)), uSunDir), 0.0, 1.0);
    color += uSunColor * silver * uSilver;

    // 深度雾
    float fogFactor = smoothstep(uFogNear, uFogFar, vDepth);
    color = mix(color, uFogColor, fogFactor);

    gl_FragColor = vec4(color, alpha * (1.0 - fogFactor * 0.85));
  }
`;

function toHex(value, fallback) {
  if (value && typeof value === "object") {
    return new THREE.Color(value.r ?? 0, value.g ?? 0, value.b ?? 0).getHex();
  }
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") return new THREE.Color(value).getHex();
  return fallback;
}

// 非数字或非正数时回退默认值（编辑器可能传 0 过来）
function positive(value, fallback) {
  const next = Number(value);
  return Number.isFinite(next) && next > 0 ? next : fallback;
}

function numberOr(value, fallback) {
  const next = Number(value);
  return Number.isFinite(next) ? next : fallback;
}

function distribute(total, layerCount) {
  const counts = [];
  let remaining = Math.max(0, Math.round(total));
  for (let i = 0; i < layerCount; i += 1) {
    const left = layerCount - i;
    const take = i === layerCount - 1 ? remaining : Math.round(remaining / left);
    counts.push(Math.max(0, take));
    remaining -= take;
  }
  return counts;
}

async function create(storage) {
  const incoming = { ...initParams, ...((storage && storage.initParams) ?? {}) };

  const params = {
    count: Math.max(1, Math.round(positive(storage?.count ?? incoming.count, initParams.count))),
    layers: Math.max(1, Math.round(positive(storage?.layers ?? incoming.layers, initParams.layers))),
    spread: positive(storage?.spread ?? incoming.spread, initParams.spread),
    baseY: numberOr(storage?.baseY ?? incoming.baseY, initParams.baseY),
    heightSpan: positive(storage?.heightSpan ?? incoming.heightSpan, initParams.heightSpan),
    sizeScale: positive(storage?.sizeScale ?? incoming.sizeScale, initParams.sizeScale),
    speed: Math.max(0, numberOr(storage?.speed ?? incoming.speed, initParams.speed)),
    opacity: Math.min(1, Math.max(0, numberOr(storage?.opacity ?? incoming.opacity, initParams.opacity))),
    edgeNoise: Math.min(1, Math.max(0, numberOr(storage?.edgeNoise ?? incoming.edgeNoise, initParams.edgeNoise))),
    bump: Math.max(0, numberOr(storage?.bump ?? incoming.bump, initParams.bump)),
    silver: Math.max(0, numberOr(storage?.silver ?? incoming.silver, initParams.silver)),
    sunAngle: numberOr(storage?.sunAngle ?? incoming.sunAngle, initParams.sunAngle),
    colorTop: toHex(storage?.colorTop, initParams.colorTop),
    colorBottom: toHex(storage?.colorBottom, initParams.colorBottom),
    sunColor: toHex(storage?.sunColor, initParams.sunColor),
    fogColor: toHex(storage?.fogColor, initParams.fogColor),
    fogNear: numberOr(storage?.fogNear ?? incoming.fogNear, initParams.fogNear),
    fogFar: numberOr(storage?.fogFar ?? incoming.fogFar, initParams.fogFar),
  };
  // 防止 smoothstep(edge0 > edge1) 的未定义行为
  if (params.fogFar <= params.fogNear) params.fogFar = params.fogNear + 1;

  const root = new THREE.Group();
  root.name = "天空云";

  // 云朵贴图（与原实现一致），加载失败时用空白纹理兜底
  let texture = new THREE.Texture();
  try {
    texture = await new THREE.TextureLoader().loadAsync(CLOUD_TEXTURE_URL);
    texture.colorSpace = THREE.SRGBColorSpace;
  } catch (error) {
    console.warn("[skyCloud] 云朵贴图加载失败:", error);
  }

  const sunDirOf = (angleDeg) => {
    const rad = (angleDeg * Math.PI) / 180;
    return new THREE.Vector2(Math.cos(rad), Math.sin(rad));
  };

  const uniforms = {
    uMap: { value: texture },
    uTime: { value: 0 },
    uColorLit: { value: new THREE.Color(params.colorTop) },
    uColorShadow: { value: new THREE.Color(params.colorBottom) },
    uSunColor: { value: new THREE.Color(params.sunColor) },
    uFogColor: { value: new THREE.Color(params.fogColor) },
    uFogNear: { value: params.fogNear },
    uFogFar: { value: params.fogFar },
    uOpacity: { value: params.opacity },
    uEdgeNoise: { value: params.edgeNoise },
    uBump: { value: params.bump },
    uSilver: { value: params.silver },
    uSunDir: { value: sunDirOf(params.sunAngle) },
  };

  // 所有云层共用一个材质
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide,
    transparent: true,
  });

  const state = { params, uniforms, material, texture, layers: [], time: 0 };
  Object.defineProperty(root.userData, "__cloud", {
    value: state,
    enumerable: false,
    configurable: true,
  });

  const rebuild = () => {
    state.layers.forEach((layer) => {
      root.remove(layer.mesh);
      if (layer.mesh.geometry.dispose) layer.mesh.geometry.dispose();
    });
    state.layers = [];

    const counts = distribute(state.params.count, state.params.layers);
    const gap = state.params.heightSpan / state.params.layers;
    const perLayerSpan = Math.max(1, state.params.heightSpan / state.params.layers);
    const dummy = new THREE.Object3D();

    counts.forEach((count, index) => {
      if (count <= 0) return;

      const geometry = new THREE.PlaneGeometry(64, 64);

      const phases = new Float32Array(count);
      const opacities = new Float32Array(count);
      for (let i = 0; i < count; i += 1) {
        phases[i] = Math.random() * Math.PI * 2;
        opacities[i] = 0.4 + Math.random() * 0.6;
      }
      geometry.setAttribute("aPhase", new THREE.InstancedBufferAttribute(phases, 1));
      geometry.setAttribute("aOpacity", new THREE.InstancedBufferAttribute(opacities, 1));

      const mesh = new THREE.InstancedMesh(geometry, material, count);
      mesh.name = `云层${index + 1}`;
      mesh.frustumCulled = false;

      // 与原实现一致的分布：越靠下的层云更大、流动更快
      const layerBaseY = state.params.baseY - index * gap;
      const sizeFactor = 1 + index * 0.18;

      for (let j = 0; j < count; j += 1) {
        dummy.position.x = (Math.random() * 2 - 1) * state.params.spread;
        dummy.position.y = layerBaseY - Math.random() * Math.random() * perLayerSpan;
        dummy.position.z = j;
        dummy.rotation.set(0, 0, 0);
        const scale = (Math.random() * Math.random() * 1.5 + 0.5) * state.params.sizeScale * sizeFactor;
        dummy.scale.set(scale, scale, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(j, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;

      root.add(mesh);
      state.layers.push({ mesh, count, speedFactor: 1 + index * 0.35 });
    });
  };

  rebuild();

  // ---- 面板属性代理 ----
  const defineRebuildParam = (key, min, integer = false) => {
    Object.defineProperty(root.userData, key, {
      enumerable: true,
      configurable: true,
      get() {
        return state.params[key];
      },
      set(value) {
        const next = Number(value);
        if (!Number.isFinite(next)) return;
        const clamped = integer ? Math.round(Math.max(min, next)) : Math.max(min, next);
        if (clamped === state.params[key]) return;
        state.params[key] = clamped;
        rebuild();
      },
    });
  };

  const defineUniformParam = (key, uniformName, min) => {
    Object.defineProperty(root.userData, key, {
      enumerable: true,
      configurable: true,
      get() {
        return state.params[key];
      },
      set(value) {
        const next = Number(value);
        if (!Number.isFinite(next)) return;
        const clamped = min === undefined ? next : Math.max(min, next);
        if (clamped === state.params[key]) return;
        state.params[key] = clamped;
        uniforms[uniformName].value = clamped;
        if (key === "fogNear" || key === "fogFar") {
          if (state.params.fogFar <= state.params.fogNear) {
            state.params.fogFar = state.params.fogNear + 1;
          }
          uniforms.uFogNear.value = state.params.fogNear;
          uniforms.uFogFar.value = state.params.fogFar;
        }
      },
    });
  };

  const defineColorParam = (key, uniformName) => {
    Object.defineProperty(root.userData, key, {
      enumerable: true,
      configurable: true,
      get() {
        return uniforms[uniformName].value.getHex();
      },
      set(value) {
        const next = toHex(value, state.params[key]);
        state.params[key] = next;
        uniforms[uniformName].value.set(next);
      },
    });
  };

  defineRebuildParam("count", 1, true);
  defineRebuildParam("layers", 1, true);
  defineRebuildParam("spread", 1);
  defineRebuildParam("sizeScale", 0.01);
  defineRebuildParam("baseY", -100000);
  defineRebuildParam("heightSpan", 1);

  // 滚动速度只参与 update 计算，不写 uniform
  Object.defineProperty(root.userData, "speed", {
    enumerable: true,
    configurable: true,
    get() {
      return state.params.speed;
    },
    set(value) {
      const next = Number(value);
      if (!Number.isFinite(next)) return;
      state.params.speed = Math.max(0, next);
    },
  });

  defineUniformParam("opacity", "uOpacity", 0);
  defineUniformParam("edgeNoise", "uEdgeNoise", 0);
  defineUniformParam("bump", "uBump", 0);
  defineUniformParam("silver", "uSilver", 0);
  defineUniformParam("fogNear", "uFogNear");
  defineUniformParam("fogFar", "uFogFar", 0);

  defineColorParam("colorTop", "uColorLit");
  defineColorParam("colorBottom", "uColorShadow");
  defineColorParam("sunColor", "uSunColor");
  defineColorParam("fogColor", "uFogColor");

  Object.defineProperty(root.userData, "sunAngle", {
    enumerable: true,
    configurable: true,
    get() {
      return state.params.sunAngle;
    },
    set(value) {
      const next = Number(value);
      if (!Number.isFinite(next)) return;
      state.params.sunAngle = next;
      uniforms.uSunDir.value.copy(sunDirOf(next));
    },
  });

  Object.defineProperty(root, "rebuildClouds", {
    value: () => rebuild(),
    enumerable: false,
    configurable: true,
  });

  return root;
}

function setStorage(root, storage) {
  const state = root.userData.__cloud;
  if (!state || !storage) return;

  // 先应用轻量参数，最后再应用会触发重建的参数
  [
    "speed",
    "opacity",
    "edgeNoise",
    "bump",
    "silver",
    "sunAngle",
    "colorTop",
    "colorBottom",
    "sunColor",
    "fogColor",
    "fogNear",
    "fogFar",
  ].forEach((key) => {
    if (storage[key] !== undefined) root.userData[key] = storage[key];
  });

  ["count", "layers", "spread", "sizeScale", "baseY", "heightSpan"].forEach((key) => {
    if (storage[key] !== undefined) root.userData[key] = storage[key];
  });
}

function getStorage(root) {
  const state = root.userData.__cloud;
  if (!state) return { ...initParams };
  return { ...state.params };
}

function update(root, delta) {
  const state = root.userData.__cloud;
  if (!state || !state.layers.length) return;

  const step = Math.min(Number.isFinite(delta) ? delta : 0, 0.1);
  state.time += step;
  state.uniforms.uTime.value = state.time;

  const speed = state.params.speed;
  for (let i = 0; i < state.layers.length; i += 1) {
    const layer = state.layers[i];
    // 沿用原实现：整体沿 z 滚动，滚满一层实例长度后回绕
    layer.mesh.position.z = -((state.time * speed * layer.speedFactor) % layer.count);
  }
}

export default {
  id: "skyCloud",
  name: "天空云",
  description: "贴图云海：cloud.png 为底 + 贴图梯度伪法线光照 + 银边透光，多层视差滚动",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
  update,
};
