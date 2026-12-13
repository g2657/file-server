import * as THREE from "three";

// 每片草叶固定 5 个顶点（bl、br、tr、tl、tc），着色器里的 gl_VertexID 判定依赖该值
const BLADE_VERTEX_COUNT = 5;

const initParams = {
  size: 50,
  count: 100000,
  bladeWidth: 0.1,
  bladeHeight: 0.8,
  bladeHeightVariation: 0.6,
  bladeTipOffset: 0.1,
  cloudTextureUrl:
    "https://z2586300277.github.io/3d-file-server/threeExamples/shader/cloud.jpg",
  offsetX: 0.5,
  offsetY: 0.3,
  groundColor: 0x33994d,
};

const meta = {
  init: [
    { key: "size", type: "number", label: "草地尺寸", min: 10, max: 100, step: 1 },
    { key: "count", type: "number", label: "草叶数量", min: 1000, max: 200000, step: 1000 },
    { key: "bladeWidth", type: "number", label: "草叶宽度", min: 0.01, max: 0.5, step: 0.01 },
    { key: "bladeHeight", type: "number", label: "草叶高度", min: 0.1, max: 2, step: 0.01 },
    { key: "bladeHeightVariation", type: "number", label: "高度变化", min: 0, max: 1, step: 0.01 },
    { key: "bladeTipOffset", type: "number", label: "尖端偏移", min: 0, max: 0.5, step: 0.01 },
    { key: "cloudTextureUrl", type: "string", label: "云纹理URL" },
  ],
  props: [
    { key: "userData.offsetX", type: "number", label: "云纹理X偏移", min: 0, max: 1, step: 0.01 },
    { key: "userData.offsetY", type: "number", label: "云纹理Y偏移", min: 0, max: 1, step: 0.01 },
    { key: "userData.groundColor", type: "color", label: "地面颜色" },
    { key: "userData.animate", type: "boolean", label: "启用动画" },
    { key: "userData.rebuild", type: "function", label: "重建草地" },
  ],
};

const VERTEX_SHADER = `
uniform float uTime;
uniform float offsetX;
uniform float offsetY;

varying vec3 vPosition;
varying vec2 vUv;
varying vec3 vNormal;

float wave(float waveSize, float tipDistance, float centerDistance) {
  // 每片草叶的第 5 个顶点是叶尖
  bool isTip = (gl_VertexID + 1) % 5 == 0;

  float waveDistance = isTip ? tipDistance : centerDistance;
  return sin((uTime / 500.0) + waveSize) * waveDistance;
}

void main() {
  vPosition = position;
  vUv = uv;

  // 云影移动
  vUv.x += uTime * 0.0001 * offsetX;
  vUv.y += uTime * 0.0001 * offsetY;

  vNormal = normalize(normalMatrix * normal);
  if (vPosition.y < 0.0) {
    vPosition.y = 0.0;
  } else {
    vPosition.x += wave(uv.x * 10.0, 0.3, 0.1);
  }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vPosition, 1.0);
}
`;

const FRAGMENT_SHADER = `
uniform sampler2D uCloud;
uniform float uTime;
uniform vec3 uColor;

varying vec3 vPosition;
varying vec2 vUv;
varying vec3 vNormal;

void main() {
  vec3 color = mix(uColor * 0.7, uColor, vPosition.y);
  color = mix(color, texture2D(uCloud, vUv).rgb, 0.4);
  float lighting = normalize(dot(vNormal, vec3(10)));
  gl_FragColor = vec4(color + lighting * 0.03, 1.0);
}
`;

function interpolate(val, oldMin, oldMax, newMin, newMax) {
  return ((val - oldMin) * (newMax - newMin)) / (oldMax - oldMin) + newMin;
}

function loadCloudTexture(url) {
  const texture = new THREE.TextureLoader().load(url);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function createFloorGeometry(size) {
  return new THREE.CircleGeometry(size / 2, 8).rotateX(Math.PI / 2);
}

// 地面下沉量：原来是 -Number.EPSILON（浮点里等于 0），会与草叶根部共面产生深度错乱
function getFloorOffset(size) {
  return -Math.max(0.01, size * 0.0005);
}

class GrassGeometry extends THREE.BufferGeometry {
  constructor(params) {
    super();

    const { size, count, bladeWidth, bladeHeight, bladeHeightVariation, bladeTipOffset } = params;

    const positions = [];
    const uvs = [];
    const indices = [];

    const surfaceMin = (size / 2) * -1;
    const surfaceMax = size / 2;

    for (let i = 0; i < count; i += 1) {
      const radius = (size / 2) * Math.random();
      const theta = Math.random() * 2 * Math.PI;

      const x = radius * Math.cos(theta);
      const y = radius * Math.sin(theta);

      uvs.push(
        ...Array.from({ length: BLADE_VERTEX_COUNT }).flatMap(() => [
          interpolate(x, surfaceMin, surfaceMax, 0, 1),
          interpolate(y, surfaceMin, surfaceMax, 0, 1),
        ])
      );

      const blade = this.computeBlade([x, 0, y], i, {
        bladeWidth,
        bladeHeight,
        bladeHeightVariation,
        bladeTipOffset,
      });
      positions.push(...blade.positions);
      indices.push(...blade.indices);
    }

    this.setAttribute("position", new THREE.BufferAttribute(new Float32Array(positions), 3));
    this.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uvs), 2));
    this.setIndex(indices);
    this.computeVertexNormals();
  }

  computeBlade(center, index = 0, params) {
    const { bladeWidth, bladeHeight, bladeHeightVariation, bladeTipOffset } = params;

    const height = bladeHeight + Math.random() * bladeHeightVariation;
    const vIndex = index * BLADE_VERTEX_COUNT;

    // 随机草叶方向和弯曲角度
    const yaw = Math.random() * Math.PI * 2;
    const yawVec = [Math.sin(yaw), 0, -Math.cos(yaw)];
    const bend = Math.random() * Math.PI * 2;
    const bendVec = [Math.sin(bend), 0, -Math.cos(bend)];

    // 底部、中部和顶部顶点
    const bl = yawVec.map((n, i) => n * (bladeWidth / 2) * 1 + center[i]);
    const br = yawVec.map((n, i) => n * (bladeWidth / 2) * -1 + center[i]);
    const tl = yawVec.map((n, i) => n * (bladeWidth / 4) * 1 + center[i]);
    const tr = yawVec.map((n, i) => n * (bladeWidth / 4) * -1 + center[i]);
    const tc = bendVec.map((n, i) => n * bladeTipOffset + center[i]);

    tl[1] += height / 2;
    tr[1] += height / 2;
    tc[1] += height;

    return {
      positions: [...bl, ...br, ...tr, ...tl, ...tc],
      indices: [
        vIndex,
        vIndex + 1,
        vIndex + 2,
        vIndex + 2,
        vIndex + 4,
        vIndex + 3,
        vIndex + 3,
        vIndex,
        vIndex + 2,
      ],
    };
  }
}

function rebuild(root) {
  const state = root.userData.__grass;
  if (!state) return;

  const grassGeometry = new GrassGeometry(state.params);
  state.grassMesh.geometry.dispose();
  state.grassMesh.geometry = grassGeometry;

  const floorGeometry = createFloorGeometry(state.params.size);
  state.floorMesh.geometry.dispose();
  state.floorMesh.geometry = floorGeometry;
  state.floorMesh.position.y = getFloorOffset(state.params.size);
}

function create(storage) {
  const params = { ...initParams };
  const incoming = { ...(storage ?? {}), ...((storage && storage.initParams) ?? {}) };
  Object.keys(initParams).forEach((key) => {
    if (incoming[key] !== undefined && incoming[key] !== null) params[key] = incoming[key];
  });

  const root = new THREE.Group();
  root.name = "草地";

  const uniforms = {
    uCloud: { value: loadCloudTexture(params.cloudTextureUrl) },
    offsetX: { value: params.offsetX },
    offsetY: { value: params.offsetY },
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(params.groundColor) },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    transparent: false,
    depthTest: true,
    depthWrite: true,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
  });

  // 地面单独材质：共享 uniforms，但通过 polygonOffset 把深度往后推，避免与草叶根部 z-fighting
  const floorMaterial = material.clone();
  floorMaterial.uniforms = uniforms;
  floorMaterial.side = THREE.DoubleSide;
  floorMaterial.polygonOffset = true;
  floorMaterial.polygonOffsetFactor = 1;
  floorMaterial.polygonOffsetUnits = 1;

  const grassMesh = new THREE.Mesh(new GrassGeometry(params), material);
  grassMesh.name = "草叶";
  grassMesh.frustumCulled = false;

  const floorMesh = new THREE.Mesh(createFloorGeometry(params.size), floorMaterial);
  floorMesh.name = "地面";
  floorMesh.position.y = getFloorOffset(params.size);
  floorMesh.renderOrder = 0;

  root.add(grassMesh, floorMesh);

  const state = {
    params,
    uniforms,
    material,
    floorMaterial,
    grassMesh,
    floorMesh,
    time: 0,
  };
  Object.defineProperty(root.userData, "__grass", {
    value: state,
    enumerable: false,
    configurable: true,
  });

  let offsetX = params.offsetX;
  Object.defineProperty(root.userData, "offsetX", {
    enumerable: true,
    configurable: true,
    get() {
      return offsetX;
    },
    set(value) {
      offsetX = value;
      state.params.offsetX = value;
      uniforms.offsetX.value = value;
    },
  });

  let offsetY = params.offsetY;
  Object.defineProperty(root.userData, "offsetY", {
    enumerable: true,
    configurable: true,
    get() {
      return offsetY;
    },
    set(value) {
      offsetY = value;
      state.params.offsetY = value;
      uniforms.offsetY.value = value;
    },
  });

  Object.defineProperty(root.userData, "groundColor", {
    enumerable: true,
    configurable: true,
    get() {
      return uniforms.uColor.value.getHex();
    },
    set(value) {
      if (value && typeof value === "object") {
        uniforms.uColor.value.setRGB(value.r ?? 0, value.g ?? 0, value.b ?? 0);
      } else {
        uniforms.uColor.value.set(value);
      }
      state.params.groundColor = uniforms.uColor.value.getHex();
    },
  });

  root.userData.animate = true;

  Object.defineProperty(root.userData, "rebuild", {
    value: () => rebuild(root),
    enumerable: false,
    configurable: true,
  });

  return root;
}

function setStorage(root, storage) {
  const state = root.userData.__grass;
  if (!state) return;
  storage ??= {};

  // 几何参数变更（如外部恢复 params）时重建
  if (storage.params && typeof storage.params === "object") {
    Object.assign(state.params, storage.params);
    if (storage.params.size !== undefined) state.params.size = storage.params.size;
    rebuild(root);
    state.uniforms.offsetX.value = state.params.offsetX;
    state.uniforms.offsetY.value = state.params.offsetY;
    state.uniforms.uColor.value.set(state.params.groundColor);
    root.userData.offsetX = state.params.offsetX;
    root.userData.offsetY = state.params.offsetY;
  }

  if (storage.cloudTextureUrl !== undefined) {
    const oldTexture = state.uniforms.uCloud.value;
    state.uniforms.uCloud.value = loadCloudTexture(storage.cloudTextureUrl);
    state.params.cloudTextureUrl = storage.cloudTextureUrl;
    if (oldTexture && oldTexture.dispose) oldTexture.dispose();
  }

  if (storage.offsetX !== undefined) root.userData.offsetX = storage.offsetX;
  if (storage.offsetY !== undefined) root.userData.offsetY = storage.offsetY;
  if (storage.groundColor !== undefined) root.userData.groundColor = storage.groundColor;
  if (storage.animate !== undefined) root.userData.animate = storage.animate;
}

function getStorage(root) {
  return {
    offsetX: root.userData.offsetX,
    offsetY: root.userData.offsetY,
    groundColor: root.userData.groundColor,
    animate: root.userData.animate !== false,
  };
}

function update(root, delta) {
  const state = root.userData.__grass;
  if (!state) return;
  if (root.userData.animate === false) return;

  // 原实现每帧 uTime += 10（约 600/秒），这里按真实时间推进，避免帧率影响
  const step = Math.min(Number.isFinite(delta) ? delta : 0, 0.1);
  state.time += step * 600;
  state.uniforms.uTime.value = state.time;
}

export default {
  id: "grass",
  name: "草地",
  description: "着色器风动草地：随机草叶 + 云影纹理 + 摆动动画，地面独立 polygonOffset 修复深度错乱",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
  update,
};
