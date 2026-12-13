import * as THREE from "three";

const BASE_URL = "https://z2586300277.github.io/3d-file-server/threeExamples/application/magicCircle/";

const initParams = {
  height: 2,
  circleRadius: 1,
  circleRotateSpeed: 0.02,
  ringRadius: 0.5,
  ringScaleOffset: 0.01,
  ringRotateSpeed: 0.01,
  particlesMinSize: 0.04,
  particlesMaxSize: 0.15,
  particlesRangeRadius: 0.8,
  particlesFloatSpeed: 0.01,
  particleGroups: 10,
};

const meta = {
  init: [
    { key: "height", type: "number", label: "高度", min: 0.1, max: 50, step: 0.1 },
    { key: "circleRadius", type: "number", label: "底纹半径", min: 0.1, max: 20, step: 0.1 },
    { key: "ringRadius", type: "number", label: "光环半径", min: 0.1, max: 20, step: 0.1 },
    { key: "particleGroups", type: "number", label: "粒子组数", min: 1, max: 40, step: 1 },
  ],
  props: [
    { key: "userData.circleRadius", type: "number", label: "底纹半径", min: 0.1, max: 20, step: 0.1 },
    { key: "userData.height", type: "number", label: "高度", min: 0.1, max: 50, step: 0.1 },
    { key: "userData.ringRadius", type: "number", label: "光环半径", min: 0.1, max: 20, step: 0.1 },
    { key: "userData.circleRotateSpeed", type: "number", label: "底纹旋转速度", min: 0, max: 0.5, step: 0.001 },
    { key: "userData.ringRotateSpeed", type: "number", label: "光环旋转速度", min: 0, max: 0.5, step: 0.001 },
    { key: "userData.particleGroups", type: "number", label: "粒子组数", min: 1, max: 40, step: 1 },
    { key: "rebuildMagic", type: "function", label: "重建魔法阵" },
  ],
};

// 同一实例共用贴图，避免重复请求
const textureCache = new Map();
function loadTexture(url) {
  if (textureCache.has(url)) return textureCache.get(url);
  const texture = new THREE.TextureLoader().load(url);
  textureCache.set(url, texture);
  return texture;
}

// 圆柱侧壁几何（原实现）
function getCylinderGeo(radius = 1, height = 1, segment = 64) {
  const bottomPos = [];
  const topPos = [];
  const bottomUvs = [];
  const topUvs = [];
  const angleOffset = (Math.PI * 2) / segment;
  const uvOffset = 1 / (segment - 1);

  for (let i = 0; i < segment; i++) {
    const x = Math.cos(angleOffset * i) * radius;
    const z = Math.sin(angleOffset * i) * radius;
    bottomPos.push(x, 0, z);
    topPos.push(x, height, z);
    bottomUvs.push(i * uvOffset, 0);
    topUvs.push(i * uvOffset, 1);
  }

  const positions = bottomPos.concat(topPos);
  const uvs = bottomUvs.concat(topUvs);
  const index = [];

  for (let i = 0; i < segment; i++) {
    if (i != segment - 1) {
      index.push(i + segment + 1, i, i + segment);
      index.push(i, i + segment + 1, i + 1);
    } else {
      index.push(segment, i, i + segment);
      index.push(i, segment, 0);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(positions), 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uvs), 2));
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array(index), 1));
  return geo;
}

function create(storage) {
  const incoming = { ...initParams, ...((storage && storage.initParams) ?? {}) };

  const num = (value, fallback, min) => {
    const next = Number(value);
    if (!Number.isFinite(next)) return fallback;
    return min === undefined ? next : Math.max(min, next);
  };

  const params = {
    height: num(storage?.height ?? incoming.height, initParams.height, 0.05),
    circleRadius: num(storage?.circleRadius ?? incoming.circleRadius, initParams.circleRadius, 0.05),
    circleRotateSpeed: num(storage?.circleRotateSpeed ?? incoming.circleRotateSpeed, initParams.circleRotateSpeed, 0),
    ringRadius: num(storage?.ringRadius ?? incoming.ringRadius, initParams.ringRadius, 0.05),
    ringScaleOffset: num(storage?.ringScaleOffset ?? incoming.ringScaleOffset, initParams.ringScaleOffset),
    ringRotateSpeed: num(storage?.ringRotateSpeed ?? incoming.ringRotateSpeed, initParams.ringRotateSpeed, 0),
    particlesMinSize: num(storage?.particlesMinSize ?? incoming.particlesMinSize, initParams.particlesMinSize, 0),
    particlesMaxSize: num(storage?.particlesMaxSize ?? incoming.particlesMaxSize, initParams.particlesMaxSize, 0),
    particlesRangeRadius: num(
      storage?.particlesRangeRadius ?? incoming.particlesRangeRadius,
      initParams.particlesRangeRadius,
      0.05
    ),
    particlesFloatSpeed: num(storage?.particlesFloatSpeed ?? incoming.particlesFloatSpeed, initParams.particlesFloatSpeed, 0),
    particleGroups: Math.max(0, Math.round(num(storage?.particleGroups ?? incoming.particleGroups, initParams.particleGroups))),
  };

  const root = new THREE.Group();
  root.name = "魔法阵";

  const pointTextures = [
    loadTexture(BASE_URL + "point1.png"),
    loadTexture(BASE_URL + "point2.png"),
    loadTexture(BASE_URL + "point3.png"),
    loadTexture(BASE_URL + "point4.png"),
  ];
  const textures = {
    magic: loadTexture(BASE_URL + "magic.png"),
    guangyun: loadTexture(BASE_URL + "guangyun.png"),
  };

  const state = {
    params,
    pointTextures,
    textures,
    circle: null,
    ring1: null,
    ring2: null,
    particles: [],
  };
  Object.defineProperty(root.userData, "__magic", {
    value: state,
    enumerable: false,
    configurable: true,
  });

  // 粒子（单顶点 Points，靠整体位移漂浮）
  const getParticles = (radius, height, texture, pointMinSize, pointMaxSize, pointFloatSpeed) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3));
    const material = new THREE.PointsMaterial({
      size: Math.random() * (pointMaxSize - pointMinSize) + pointMinSize,
      map: texture,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      transparent: true,
      opacity: 0.2 + Math.random() * 0.8,
    });
    const particlesObj = new THREE.Points(geometry, material);
    particlesObj.userData.floatSpeed = 0.001 + Math.random() * pointFloatSpeed;
    particlesObj.userData.radius = radius;
    particlesObj.position.x = Math.random() * radius * 2 - radius;
    particlesObj.position.y = Math.random() * height;
    particlesObj.position.z = Math.random() * radius * 2 - radius;
    particlesObj.frustumCulled = false;
    return particlesObj;
  };

  const rebuild = () => {
    // 清理旧对象（贴图缓存复用，不释放）
    [...root.children].forEach((child) => {
      root.remove(child);
      if (child.geometry && child.geometry.dispose) child.geometry.dispose();
      if (child.material && child.material.dispose) child.material.dispose();
    });
    state.particles = [];

    // 圆形底面
    const circleGeo = new THREE.CircleGeometry(state.params.circleRadius, 64);
    const circleMat = new THREE.MeshBasicMaterial({
      map: state.textures.magic,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const circleObj = new THREE.Mesh(circleGeo, circleMat);
    circleObj.name = "魔法阵底纹";
    circleObj.rotateX(-Math.PI / 2);
    root.add(circleObj);
    state.circle = circleObj;

    // 光环（两层，第二层反向旋转 + 缩放脉动）
    const ringGeo = getCylinderGeo(state.params.ringRadius, state.params.height);
    const ringMat = new THREE.MeshBasicMaterial({
      map: state.textures.guangyun,
      transparent: true,
      side: THREE.DoubleSide,
      wireframe: false,
      depthWrite: false,
    });

    const ring1Obj = new THREE.Mesh(ringGeo, ringMat);
    ring1Obj.name = "光环1";
    root.add(ring1Obj);
    state.ring1 = ring1Obj;

    const ring2Obj = ring1Obj.clone();
    ring2Obj.name = "光环2";
    ring2Obj.userData.ringScaleOffset = state.params.ringScaleOffset;
    root.add(ring2Obj);
    state.ring2 = ring2Obj;

    // 粒子：组数 × 4 种贴图
    for (let j = 0; j < state.params.particleGroups; j += 1) {
      for (let i = 0; i < state.pointTextures.length; i += 1) {
        const particlesObj = getParticles(
          state.params.particlesRangeRadius,
          state.params.height,
          state.pointTextures[i],
          state.params.particlesMinSize,
          state.params.particlesMaxSize,
          state.params.particlesFloatSpeed
        );
        state.particles.push(particlesObj);
        root.add(particlesObj);
      }
    }
  };

  rebuild();

  // ---- 面板属性代理 ----
  const defineParam = (key, { rebuildOnChange = false, min } = {}) => {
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
        state.params[key] = key === "particleGroups" ? Math.round(clamped) : clamped;
        if (rebuildOnChange) rebuild();
      },
    });
  };

  defineParam("height", { rebuildOnChange: true, min: 0.05 });
  defineParam("circleRadius", { rebuildOnChange: true, min: 0.05 });
  defineParam("ringRadius", { rebuildOnChange: true, min: 0.05 });
  defineParam("particleGroups", { rebuildOnChange: true, min: 0 });
  defineParam("circleRotateSpeed", { min: 0 });
  defineParam("ringRotateSpeed", { min: 0 });

  Object.defineProperty(root, "rebuildMagic", {
    value: () => rebuild(),
    enumerable: false,
    configurable: true,
  });

  return root;
}

function setStorage(root, storage) {
  const state = root.userData.__magic;
  if (!state || !storage) return;

  const keys = [
    "height",
    "circleRadius",
    "ringRadius",
    "particleGroups",
    "circleRotateSpeed",
    "ringRotateSpeed",
  ];
  keys.forEach((key) => {
    if (storage[key] !== undefined) root.userData[key] = storage[key];
  });

  // 其余参数只影响重建结果，直接写入后重建
  let needRebuild = false;
  ["ringScaleOffset", "particlesMinSize", "particlesMaxSize", "particlesRangeRadius", "particlesFloatSpeed"].forEach(
    (key) => {
      const next = Number(storage[key]);
      if (Number.isFinite(next) && next !== state.params[key]) {
        state.params[key] = next;
        needRebuild = true;
      }
    }
  );
  if (needRebuild) root.rebuildMagic();
}

function getStorage(root) {
  const state = root.userData.__magic;
  if (!state) return { ...initParams };
  return { ...state.params };
}

function update(root, delta) {
  const state = root.userData.__magic;
  if (!state || !state.circle) return;

  const params = state.params;
  // 原实现按帧累加，这里换算成真实时间：60fps 时系数为 1
  const factor = Math.min(Number.isFinite(delta) ? delta : 0, 0.1) * 60;

  // 圆形底面
  state.circle.rotateZ(params.circleRotateSpeed * factor);

  // 光环
  state.ring1.rotateY(params.ringRotateSpeed * factor);
  state.ring2.rotateY(-params.ringRotateSpeed * factor);
  if (state.ring2.scale.x < 0.9 || state.ring2.scale.x > 1.4) {
    state.ring2.userData.ringScaleOffset *= -1;
  }
  state.ring2.scale.x -= state.ring2.userData.ringScaleOffset * factor;
  state.ring2.scale.z -= state.ring2.userData.ringScaleOffset * factor;

  // 粒子
  for (let i = 0; i < state.particles.length; i += 1) {
    const particlesObj = state.particles[i];
    particlesObj.position.y += particlesObj.userData.floatSpeed * factor;
    if (particlesObj.position.y >= params.height) {
      particlesObj.position.y = 0;
      particlesObj.position.x =
        Math.random() * particlesObj.userData.radius * 2 - particlesObj.userData.radius;
      particlesObj.position.z =
        Math.random() * particlesObj.userData.radius * 2 - particlesObj.userData.radius;
      particlesObj.userData.floatSpeed = 0.001 + Math.random() * params.particlesFloatSpeed;
    }
  }
}

export default {
  id: "magicCircle",
  name: "魔法阵",
  description: "魔法阵特效：旋转底纹 + 双层扫光圆环 + 上升粒子，全部参数可在面板调节",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
  update,
};
