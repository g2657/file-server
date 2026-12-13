import * as THREE from "three";
import gsap from "gsap";

const LABEL_TEXTURE_URL =
  "https://z2586300277.github.io/3d-file-server/images/channels/label.png";
const PILLAR_TEXTURE_URL =
  "https://z2586300277.github.io/3d-file-server/images/channels/light_column.png";

const initParams = {
  color: 0xffffff,
  pillarWidth: 3,
  pillarHeight: 20,
  circleSize: 6,
  circleOffsetY: -10,
  pulseScale: 1.5,
  pulseDuration: 1,
};

const meta = {
  init: [
    { key: "pillarWidth", type: "number", label: "初始光柱宽度", min: 0.5, max: 20, step: 0.1 },
    { key: "pillarHeight", type: "number", label: "初始光柱高度", min: 1, max: 100, step: 0.5 },
    { key: "circleSize", type: "number", label: "初始光圈尺寸", min: 0.5, max: 40, step: 0.1 },
  ],
  props: [
    { key: "userData.color", type: "color", label: "颜色" },
    { key: "userData.pillarWidth", type: "number", label: "光柱宽度", min: 0.5, max: 20, step: 0.1 },
    { key: "userData.pillarHeight", type: "number", label: "光柱高度", min: 1, max: 100, step: 0.5 },
    { key: "userData.circleSize", type: "number", label: "光圈尺寸", min: 0.5, max: 40, step: 0.1 },
    { key: "userData.circleOffsetY", type: "number", label: "光圈高度", min: -100, max: 100, step: 0.1 },
    { key: "userData.pulseScale", type: "number", label: "脉冲放大", min: 1, max: 5, step: 0.05 },
    { key: "userData.pulseDuration", type: "number", label: "脉冲时长(秒)", min: 0.1, max: 5, step: 0.05 },
  ],
};

function create(storage) {
  const params = { ...initParams, ...(storage ?? {}), ...(storage?.initParams ?? {}) };

  const root = new THREE.Group();
  root.name = "LightMarker";

  const textureLoader = new THREE.TextureLoader();
  const labelTexture = textureLoader.load(LABEL_TEXTURE_URL);
  const pillarTexture = textureLoader.load(PILLAR_TEXTURE_URL);

  // 光圈
  const circleMaterial = new THREE.MeshBasicMaterial({
    color: params.color,
    map: labelTexture,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const circle = new THREE.Mesh(
    new THREE.PlaneGeometry(params.circleSize, params.circleSize),
    circleMaterial,
  );
  circle.rotation.x = -Math.PI / 2;
  circle.position.set(0, params.circleOffsetY, 0);

  // 光柱（交叉两个面）
  const pillarMaterial = new THREE.MeshBasicMaterial({
    color: params.color,
    map: pillarTexture,
    alphaMap: pillarTexture,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pillar = new THREE.Mesh(
    new THREE.PlaneGeometry(params.pillarWidth, params.pillarHeight),
    pillarMaterial,
  );
  const pillarCross = pillar.clone().rotateY(Math.PI / 2);
  pillar.add(pillarCross);
  pillar.add(circle);
  root.add(pillar);

  // 光圈脉冲
  let scaleTween = null;
  const startPulse = () => {
    if (scaleTween) scaleTween.kill();
    circle.scale.set(1, 1, 1);
    scaleTween = gsap.to(circle.scale, {
      duration: params.pulseDuration + Math.random() * 0.5,
      x: params.pulseScale,
      y: params.pulseScale,
      repeat: -1,
    });
  };
  startPulse();

  // 重建几何体，不用 scale，避免与脉冲动画冲突
  const rebuildPillar = () => {
    const next = new THREE.PlaneGeometry(params.pillarWidth, params.pillarHeight);
    const previous = pillar.geometry;
    pillar.geometry = next;
    pillarCross.geometry = next;
    if (previous && typeof previous.dispose === "function") previous.dispose();
  };

  const rebuildCircle = () => {
    const next = new THREE.PlaneGeometry(params.circleSize, params.circleSize);
    const previous = circle.geometry;
    circle.geometry = next;
    if (previous && typeof previous.dispose === "function") previous.dispose();
  };

  root.userData.pillar = pillar;
  root.userData.circle = circle;
  root.userData.params = params;

  Object.defineProperty(root.userData, "color", {
    enumerable: true,
    configurable: true,
    get() {
      return pillarMaterial.color;
    },
    set(value) {
      if (value === undefined || value === null) return;
      pillarMaterial.color.set(value);
      circleMaterial.color.set(value);
      params.color = pillarMaterial.color.getHex();
    },
  });

  Object.defineProperty(root.userData, "pillarWidth", {
    enumerable: true,
    configurable: true,
    get() {
      return params.pillarWidth;
    },
    set(value) {
      const num = Number(value);
      if (!Number.isFinite(num) || num <= 0 || num === params.pillarWidth) return;
      params.pillarWidth = num;
      rebuildPillar();
    },
  });

  Object.defineProperty(root.userData, "pillarHeight", {
    enumerable: true,
    configurable: true,
    get() {
      return params.pillarHeight;
    },
    set(value) {
      const num = Number(value);
      if (!Number.isFinite(num) || num <= 0 || num === params.pillarHeight) return;
      params.pillarHeight = num;
      rebuildPillar();
    },
  });

  Object.defineProperty(root.userData, "circleSize", {
    enumerable: true,
    configurable: true,
    get() {
      return params.circleSize;
    },
    set(value) {
      const num = Number(value);
      if (!Number.isFinite(num) || num <= 0 || num === params.circleSize) return;
      params.circleSize = num;
      rebuildCircle();
    },
  });

  Object.defineProperty(root.userData, "circleOffsetY", {
    enumerable: true,
    configurable: true,
    get() {
      return params.circleOffsetY;
    },
    set(value) {
      const num = Number(value);
      if (!Number.isFinite(num)) return;
      params.circleOffsetY = num;
      circle.position.y = num;
    },
  });

  Object.defineProperty(root.userData, "pulseScale", {
    enumerable: true,
    configurable: true,
    get() {
      return params.pulseScale;
    },
    set(value) {
      const num = Number(value);
      if (!Number.isFinite(num) || num < 1) return;
      params.pulseScale = num;
      startPulse();
    },
  });

  Object.defineProperty(root.userData, "pulseDuration", {
    enumerable: true,
    configurable: true,
    get() {
      return params.pulseDuration;
    },
    set(value) {
      const num = Number(value);
      if (!Number.isFinite(num) || num <= 0) return;
      params.pulseDuration = num;
      startPulse();
    },
  });

  root.userData.dispose = () => {
    if (scaleTween) scaleTween.kill();
    if (pillar.geometry) pillar.geometry.dispose();
    pillarMaterial.dispose();
    circleMaterial.dispose();
  };

  return root;
}

function setStorage(root, storage) {
  if (!storage) return;
  if (storage.color !== undefined) root.userData.color = storage.color;
  if (storage.pillarWidth !== undefined) root.userData.pillarWidth = storage.pillarWidth;
  if (storage.pillarHeight !== undefined) root.userData.pillarHeight = storage.pillarHeight;
  if (storage.circleSize !== undefined) root.userData.circleSize = storage.circleSize;
  if (storage.circleOffsetY !== undefined) root.userData.circleOffsetY = storage.circleOffsetY;
  if (storage.pulseScale !== undefined) root.userData.pulseScale = storage.pulseScale;
  if (storage.pulseDuration !== undefined) root.userData.pulseDuration = storage.pulseDuration;
}

function getStorage(root) {
  const { params, pillar } = root.userData;
  return {
    color: pillar.material.color.getHex(),
    pillarWidth: params.pillarWidth,
    pillarHeight: params.pillarHeight,
    circleSize: params.circleSize,
    circleOffsetY: params.circleOffsetY,
    pulseScale: params.pulseScale,
    pulseDuration: params.pulseDuration,
  };
}

export default {
  id: "lightMarker",
  name: "亮光标记",
  description: "交叉光柱 + 底部脉冲光圈（Additive + 不写深度），GSAP 循环缩放动画与原示例一致",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
};
