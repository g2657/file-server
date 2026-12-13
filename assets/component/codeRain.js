import * as THREE from "three";

const TEXTURE_PREFIX =
  "https://z2586300277.github.io/3d-file-server/threeExamples/application/codeCloud/";

const initParams = {
  count: 1000,
  elementSize: 4,
  range: 50,
  speed: 0.05,
  speedVariation: 0.1,
  opacity: 0.8,
  randomInterval: 100,
};

const meta = {
  init: [
    { key: "count", type: "number", label: "初始数量", min: 100, max: 5000, step: 100 },
    { key: "range", type: "number", label: "初始分布范围", min: 20, max: 100, step: 1 },
    { key: "elementSize", type: "number", label: "初始元素大小", min: 1, max: 10, step: 0.1 },
  ],
  props: [
    { key: "userData.count", type: "number", label: "数量", min: 100, max: 5000, step: 100 },
    { key: "userData.elementSize", type: "number", label: "元素大小", min: 1, max: 10, step: 0.1 },
    { key: "userData.range", type: "number", label: "分布范围", min: 20, max: 100, step: 1 },
    { key: "userData.speed", type: "number", label: "下落速度", min: 0.01, max: 0.2, step: 0.005 },
    { key: "userData.speedVariation", type: "number", label: "速度变化", min: 0, max: 0.3, step: 0.005 },
    { key: "userData.opacity", type: "number", label: "透明度", min: 0, max: 1, step: 0.01 },
    { key: "userData.randomInterval", type: "number", label: "随机间隔(ms)", min: 50, max: 500, step: 10 },
  ],
};

const vertexShader = `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `;

const fragmentShader = `
                varying vec2 vUv;
                uniform sampler2D texture1;
                uniform sampler2D texture2;
                uniform sampler2D texture3;
                uniform sampler2D texture4;
                uniform sampler2D texture5;
                uniform sampler2D texture6;
                uniform sampler2D texture7;
                uniform sampler2D texture8;
                uniform sampler2D texture9;
                uniform float random;
                uniform float uOpacity;
                
                void main() {
                    float selfRandom = vUv.y - fract(vUv.y);
                    float k = abs(sin(selfRandom * random)) * 10.0;
                    vec4 col;
                    
                    if(k < 1.0) {
                        col = texture2D(texture1, vec2(fract(vUv.x), fract(vUv.y)));
                    } else if(k < 2.0) {
                        col = texture2D(texture2, vec2(fract(vUv.x), fract(vUv.y)));
                    } else if(k < 3.0) {
                        col = texture2D(texture3, vec2(fract(vUv.x), fract(vUv.y)));
                    } else if(k < 4.0) {
                        col = texture2D(texture4, vec2(fract(vUv.x), fract(vUv.y)));
                    } else if(k < 5.0) {
                        col = texture2D(texture5, vec2(fract(vUv.x), fract(vUv.y)));
                    } else if(k < 6.0) {
                        col = texture2D(texture6, vec2(fract(vUv.x), fract(vUv.y)));
                    } else if(k < 7.0) {
                        col = texture2D(texture7, vec2(fract(vUv.x), fract(vUv.y)));
                    } else if(k < 8.0) {
                        col = texture2D(texture8, vec2(fract(vUv.x), fract(vUv.y)));
                    } else {
                        col = texture2D(texture9, vec2(fract(vUv.x), fract(vUv.y)));
                    }

                    gl_FragColor = col * uOpacity;
                }
            `;

function create(storage) {
  const params = { ...initParams, ...(storage ?? {}), ...(storage?.initParams ?? {}) };

  const root = new THREE.Group();
  root.name = "CodeRain";

  const cloudGroup = new THREE.Group();
  root.add(cloudGroup);

  const loader = new THREE.TextureLoader();
  const textures = {};
  for (let i = 1; i <= 9; i++) {
    textures[`texture${i}`] = {
      value: loader.load(`${TEXTURE_PREFIX}${i}.png`),
    };
  }

  // uOpacity 默认 1.0，保持与原示例一致的画面
  const uniforms = {
    ...textures,
    random: { value: Math.random() },
    uOpacity: { value: 1 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    depthWrite: false,
    transparent: true,
    opacity: params.opacity,
  });

  // 用 onBeforeRender 拿到当前渲染相机（等价于原示例传入的 camera）
  const captureCamera = (renderer, scene, camera) => {
    root.userData.state.camera = camera;
  };

  const state = {
    camera: null,
    accum: 0,
    randomInterval: params.randomInterval,
  };
  root.userData.state = state;

  const clearElements = () => {
    while (cloudGroup.children.length > 0) {
      const child = cloudGroup.children[0];
      if (child.geometry) child.geometry.dispose();
      cloudGroup.remove(child);
    }
  };

  const createElements = () => {
    clearElements();

    const { count, elementSize, range, speed, speedVariation } = params;

    for (let i = 0; i < count; i++) {
      // 随机位置
      const pos = new THREE.Vector3(
        Math.random() * range - range / 2,
        Math.random() * range - range / 2,
        Math.random() * range - range / 2,
      );

      // 速度属性
      pos.vX = (Math.random() - 0.5) / 3 / 10;
      pos.vY = -(speed + Math.random() * speedVariation) / 5;

      // 几何体
      const geometry = new THREE.PlaneGeometry(elementSize, elementSize);
      const s = Math.floor(Math.random() * 1000) + 1;
      geometry.attributes.uv.array = geometry.attributes.uv.array.map((e) => e + s);

      // 网格
      const plane = new THREE.Mesh(geometry, material);
      plane.position.copy(pos);
      plane.userData.pos = pos;
      plane.onBeforeRender = captureCamera;

      cloudGroup.add(plane);
    }
  };

  // 只更新下落速度（不需要重建几何体）
  const refreshVelocities = () => {
    cloudGroup.children.forEach((plane) => {
      const pos = plane.userData.pos;
      pos.vX = (Math.random() - 0.5) / 3 / 10;
      pos.vY = -(params.speed + Math.random() * params.speedVariation) / 5;
    });
  };

  createElements();

  root.userData.cloudGroup = cloudGroup;
  root.userData.material = material;
  root.userData.params = params;

  const defineRebuildNumber = (key, min, max, integer = false) => {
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
        createElements();
      },
    });
  };

  defineRebuildNumber("count", 100, 5000, true);
  defineRebuildNumber("elementSize", 1, 10);
  defineRebuildNumber("range", 20, 100);

  Object.defineProperty(root.userData, "speed", {
    enumerable: true,
    configurable: true,
    get() {
      return params.speed;
    },
    set(value) {
      const num = Number(value);
      if (!Number.isFinite(num) || num === params.speed) return;
      params.speed = Math.min(0.2, Math.max(0.01, num));
      refreshVelocities();
    },
  });

  Object.defineProperty(root.userData, "speedVariation", {
    enumerable: true,
    configurable: true,
    get() {
      return params.speedVariation;
    },
    set(value) {
      const num = Number(value);
      if (!Number.isFinite(num) || num === params.speedVariation) return;
      params.speedVariation = Math.min(0.3, Math.max(0, num));
      refreshVelocities();
    },
  });

  Object.defineProperty(root.userData, "opacity", {
    enumerable: true,
    configurable: true,
    get() {
      return uniforms.uOpacity.value;
    },
    set(value) {
      const num = Number(value);
      if (!Number.isFinite(num)) return;
      const clamped = Math.min(1, Math.max(0, num));
      uniforms.uOpacity.value = clamped;
      material.opacity = clamped;
    },
  });

  Object.defineProperty(root.userData, "randomInterval", {
    enumerable: true,
    configurable: true,
    get() {
      return params.randomInterval;
    },
    set(value) {
      const num = Number(value);
      if (!Number.isFinite(num) || num <= 0) return;
      params.randomInterval = num;
      state.randomInterval = num;
    },
  });

  root.userData.dispose = () => {
    clearElements();
    for (let i = 1; i <= 9; i++) {
      uniforms[`texture${i}`].value?.dispose();
    }
    material.dispose();
  };

  return root;
}

function setStorage(root, storage) {
  if (!storage) return;
  if (storage.count !== undefined) root.userData.count = storage.count;
  if (storage.elementSize !== undefined) root.userData.elementSize = storage.elementSize;
  if (storage.range !== undefined) root.userData.range = storage.range;
  if (storage.speed !== undefined) root.userData.speed = storage.speed;
  if (storage.speedVariation !== undefined) root.userData.speedVariation = storage.speedVariation;
  if (storage.opacity !== undefined) root.userData.opacity = storage.opacity;
  if (storage.randomInterval !== undefined) root.userData.randomInterval = storage.randomInterval;
}

function getStorage(root) {
  const { params, material } = root.userData;
  return {
    count: params.count,
    elementSize: params.elementSize,
    range: params.range,
    speed: params.speed,
    speedVariation: params.speedVariation,
    opacity: material.uniforms.uOpacity.value,
    randomInterval: params.randomInterval,
  };
}

function update(root, delta) {
  const state = root.userData.state;
  const cloudGroup = root.userData.cloudGroup;
  if (!state || !cloudGroup) return;

  const { camera, params, material } = root.userData;

  // 面向相机 + 下落（与原示例一致，逐帧累加 vY）
  for (let i = 0; i < cloudGroup.children.length; i++) {
    const plane = cloudGroup.children[i];
    if (state.camera) plane.rotation.copy(state.camera.rotation);
    const pos = plane.userData.pos;
    plane.position.y += pos.vY;
    if (plane.position.y <= -params.range / 2) {
      plane.position.y = params.range / 2;
    }
  }
  void camera;

  // 等价于原来的 setInterval：每 randomInterval 毫秒换一次随机数
  const stepMs = Math.min(Math.max(delta ?? 0, 0), 0.1) * 1000;
  state.accum += stepMs;
  if (state.accum >= state.randomInterval) {
    state.accum = 0;
    material.uniforms.random.value = Math.random();
  }
}

export default {
  id: "codeRain",
  name: "数字雨",
  description: "9 张字符纹理 + random uniform 随机切换的数字雨，按原示例实现；相机朝向由 onBeforeRender 获取",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
  update,
};
