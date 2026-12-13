import * as THREE from "three";

// 初始参数
const initParams = {
  particleCount: 1000,
  particleSize: 1,
  fallSpeed: 0.1,
  swayFactor: 0.1,
  range: 100,
  color: 0xffffff,
};

const meta = {
  init: [
    { key: "particleCount", type: "number", label: "粒子数量", min: 100, max: 5000, step: 100 },
    { key: "particleSize", type: "number", label: "粒子大小", min: 1, max: 20, step: 0.1 },
    { key: "range", type: "number", label: "分布范围", min: 10, max: 500, step: 1 },
  ],
  props: [
    { key: "userData.particleCount", type: "number", label: "粒子数量", min: 100, max: 20000, step: 100 },
    { key: "userData.particleSize", type: "number", label: "粒子大小", min: 0.1, max: 20, step: 0.1 },
    { key: "userData.fallSpeed", type: "number", label: "下落速度", min: 0, max: 5, step: 0.01 },
    { key: "userData.swayFactor", type: "number", label: "摇摆幅度", min: 0, max: 2, step: 0.01 },
    { key: "userData.range", type: "number", label: "分布范围", min: 10, max: 1000, step: 1 },
    { key: "userData.color", type: "color", label: "雪花颜色" },
    { key: "userData.animate", type: "boolean", label: "启用动画" },
  ],
};

function toHex(value, fallback) {
  if (value && typeof value === "object") {
    return new THREE.Color(value.r ?? 0, value.g ?? 0, value.b ?? 0).getHex();
  }
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") return new THREE.Color(value).getHex();
  return fallback;
}

// 柔和的白色圆形雪花贴图（与原实现一致）
function createSnowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");

  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
  gradient.addColorStop(0.3, "rgba(255, 255, 255, 0.8)");
  gradient.addColorStop(0.7, "rgba(255, 255, 255, 0.2)");
  gradient.addColorStop(1, "rgba(255, 255, 255, 0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);

  const texture = new THREE.Texture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createGeometry(particleCount, range) {
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount * 3; i += 3) {
    positions[i] = Math.random() * range * 2 - range; // x
    positions[i + 1] = Math.random() * range * 2 - range; // y
    positions[i + 2] = Math.random() * range * 2 - range; // z
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

function createMaterial(params, snowTexture, holder) {
  const material = new THREE.PointsMaterial({
    size: params.particleSize,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false, // 防止深度排序问题
    sizeAttenuation: true, // 粒子大小会随距离衰减
  });

  material.map = snowTexture;
  material.alphaMap = snowTexture;

  // 着色器定制：注入 uColor 并处理边缘
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uColor = { value: new THREE.Color(params.color) };

    shader.fragmentShader = shader.fragmentShader.replace(
      `#include <common>`,
      `
      #include <common>
      uniform vec3 uColor;
      `
    );

    // three r152+ 把 output_fragment 改名为 opaque_fragment，这里做兼容
    const outputChunk = shader.fragmentShader.includes(`#include <opaque_fragment>`)
      ? `#include <opaque_fragment>`
      : `#include <output_fragment>`;

    shader.fragmentShader = shader.fragmentShader.replace(
      outputChunk,
      `
      ${outputChunk}
      // 应用颜色
      gl_FragColor.rgb = uColor * gl_FragColor.a;

      // 平滑边缘
      float alpha = gl_FragColor.a;
      if (alpha < 0.05) discard; // 去除边缘杂点
      `
    );

    holder.shader = shader;
  };

  return material;
}

function create(storage) {
  const init = { ...initParams, ...((storage && storage.initParams) ?? {}) };

  const num = (value, fallback) => {
    const next = Number(value);
    return Number.isFinite(next) ? next : fallback;
  };

  const params = {
    particleCount: Math.max(1, Math.round(num(storage?.particleCount ?? init.particleCount, initParams.particleCount))),
    particleSize: Math.max(0.01, num(storage?.particleSize ?? init.particleSize, initParams.particleSize)),
    fallSpeed: Math.max(0, num(storage?.fallSpeed ?? init.fallSpeed, initParams.fallSpeed)),
    swayFactor: Math.max(0, num(storage?.swayFactor ?? init.swayFactor, initParams.swayFactor)),
    range: Math.max(1, num(storage?.range ?? init.range, initParams.range)),
    color: toHex(storage?.color, initParams.color),
  };

  const root = new THREE.Group();
  root.name = "下雪";

  const snowTexture = createSnowTexture();
  const holder = { shader: null };
  const material = createMaterial(params, snowTexture, holder);
  const geometry = createGeometry(params.particleCount, params.range);

  const points = new THREE.Points(geometry, material);
  points.name = "雪花粒子";
  // 粒子位置逐帧变化，避免包围盒裁剪
  points.frustumCulled = false;
  root.add(points);

  const state = {
    params,
    material,
    geometry,
    points,
    holder,
    snowTexture,
  };

  Object.defineProperty(root.userData, "__snow", {
    value: state,
    enumerable: false,
    configurable: true,
  });

  // ---- 面板属性代理 ----
  Object.defineProperty(root.userData, "particleCount", {
    enumerable: true,
    configurable: true,
    get() {
      return state.params.particleCount;
    },
    set(value) {
      const next = Math.max(1, Math.round(Number(value)));
      if (!Number.isFinite(next) || next === state.params.particleCount) return;
      state.params.particleCount = next;
      const oldGeometry = state.points.geometry;
      const geometryNext = createGeometry(next, state.params.range);
      state.points.geometry = geometryNext;
      state.geometry = geometryNext;
      if (oldGeometry && oldGeometry.dispose) oldGeometry.dispose();
    },
  });

  Object.defineProperty(root.userData, "range", {
    enumerable: true,
    configurable: true,
    get() {
      return state.params.range;
    },
    set(value) {
      const next = Number(value);
      if (!Number.isFinite(next) || next <= 0 || next === state.params.range) return;
      state.params.range = next;
      const oldGeometry = state.points.geometry;
      const geometryNext = createGeometry(state.params.particleCount, next);
      state.points.geometry = geometryNext;
      state.geometry = geometryNext;
      if (oldGeometry && oldGeometry.dispose) oldGeometry.dispose();
    },
  });

  Object.defineProperty(root.userData, "particleSize", {
    enumerable: true,
    configurable: true,
    get() {
      return state.material.size;
    },
    set(value) {
      const next = Number(value);
      if (!Number.isFinite(next) || next <= 0) return;
      state.params.particleSize = next;
      state.material.size = next;
    },
  });

  Object.defineProperty(root.userData, "fallSpeed", {
    enumerable: true,
    configurable: true,
    get() {
      return state.params.fallSpeed;
    },
    set(value) {
      const next = Number(value);
      if (!Number.isFinite(next)) return;
      state.params.fallSpeed = Math.max(0, next);
    },
  });

  Object.defineProperty(root.userData, "swayFactor", {
    enumerable: true,
    configurable: true,
    get() {
      return state.params.swayFactor;
    },
    set(value) {
      const next = Number(value);
      if (!Number.isFinite(next)) return;
      state.params.swayFactor = Math.max(0, next);
    },
  });

  Object.defineProperty(root.userData, "color", {
    enumerable: true,
    configurable: true,
    get() {
      return state.params.color;
    },
    set(value) {
      const next = toHex(value, initParams.color);
      state.params.color = next;
      // 着色器已编译时更新 uniform，否则等首次编译读取 params.color
      if (state.holder.shader && state.holder.shader.uniforms.uColor) {
        state.holder.shader.uniforms.uColor.value.set(next);
      } else if (state.material) {
        state.material.color.set(next);
      }
    },
  });

  root.userData.animate = storage?.animate === undefined ? true : !!storage.animate;

  return root;
}

function setStorage(root, storage) {
  const state = root.userData.__snow;
  if (!state || !storage) return;

  if (storage.particleCount !== undefined) root.userData.particleCount = storage.particleCount;
  if (storage.range !== undefined) root.userData.range = storage.range;
  if (storage.particleSize !== undefined) root.userData.particleSize = storage.particleSize;
  if (storage.fallSpeed !== undefined) root.userData.fallSpeed = storage.fallSpeed;
  if (storage.swayFactor !== undefined) root.userData.swayFactor = storage.swayFactor;
  if (storage.color !== undefined) root.userData.color = storage.color;
  if (storage.animate !== undefined) root.userData.animate = !!storage.animate;
}

function getStorage(root) {
  const state = root.userData.__snow;
  return {
    particleCount: state ? state.params.particleCount : initParams.particleCount,
    particleSize: state ? state.material.size : initParams.particleSize,
    fallSpeed: state ? state.params.fallSpeed : initParams.fallSpeed,
    swayFactor: state ? state.params.swayFactor : initParams.swayFactor,
    range: state ? state.params.range : initParams.range,
    color: state ? state.params.color : initParams.color,
    animate: root.userData.animate !== false,
  };
}

function update(root, delta) {
  const state = root.userData.__snow;
  if (!state) return;
  if (root.userData.animate === false) return;

  const attribute = state.points.geometry.getAttribute("position");
  if (!attribute) return;

  const array = attribute.array;
  const { fallSpeed, swayFactor, range } = state.params;
  // 原实现按帧累加，这里换算成真实时间：60fps 时系数为 1，速度与原来一致
  const factor = Math.min(Number.isFinite(delta) ? delta : 0, 0.1) * 60;

  for (let i = 0; i < array.length; i += 3) {
    // 下落
    array[i + 1] -= fallSpeed * factor;

    // 摇摆
    array[i] -= Math.sin(i) * swayFactor * factor;
    array[i + 2] -= Math.sin(i) * swayFactor * factor;

    // 当雪花落到底部时，重置到顶部
    if (array[i + 1] < -range) {
      array[i + 1] = range;
    }
  }

  attribute.needsUpdate = true;
}

export default {
  id: "snow",
  name: "下雪",
  description: "粒子雪花：柔光贴图 + 叠加混合，随时间下落并在底部回收到顶部，支持颜色与密度调节",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
  update,
};
