import * as THREE from "three";

const initParams = {
  src: "https://z2586300277.github.io/3d-file-server/video/vr.mp4",
  radius: 10000,
  segments: 64,
  autoplay: true,
};

const meta = {
  init: [
    { key: "src", type: "string", label: "视频地址" },
    { key: "radius", type: "number", label: "全景球半径", min: 100, max: 20000, step: 100 },
    { key: "segments", type: "number", label: "球体细分", min: 16, max: 128, step: 8 },
  ],
  props: [
    { key: "userData.src", type: "string", label: "视频地址" },
    { key: "userData.radius", type: "number", label: "全景球半径", min: 100, max: 20000, step: 100 },
    { key: "userData.autoplay", type: "boolean", label: "自动播放" },
    { key: "playVideo", type: "function", label: "播放 / 暂停" },
    { key: "reloadVideo", type: "function", label: "重新加载视频" },
  ],
};

function toNumber(value, fallback, min) {
  const next = Number(value);
  if (!Number.isFinite(next)) return fallback;
  return min === undefined ? next : Math.max(min, next);
}

function create(storage) {
  const init = { ...initParams, ...((storage && storage.initParams) ?? {}) };

  const src = typeof storage?.src === "string" && storage.src ? storage.src : init.src || initParams.src;
  const radius = toNumber(storage?.radius ?? init.radius, initParams.radius, 1);
  const segments = Math.round(toNumber(storage?.segments ?? init.segments, initParams.segments, 8));
  const autoplay = storage?.autoplay === undefined ? !!init.autoplay : !!storage.autoplay;

  const root = new THREE.Group();
  root.name = "全景视频";

  // ---- video 元素（不插入 DOM，仅作为 VideoTexture 源） ----
  const video = document.createElement("video");
  video.crossOrigin = "anonymous";
  video.src = src;
  video.loop = true;
  video.muted = true;
  video.playsInline = true;
  video.autoplay = autoplay;
  video.style.display = "none";
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");

  // 自动播放策略可能被拦截，静默忽略
  const tryPlay = () => {
    const promise = video.play();
    if (promise && typeof promise.catch === "function") promise.catch(() => {});
  };

  if (autoplay) tryPlay();

  const texture = new THREE.VideoTexture(video);
  texture.colorSpace = THREE.SRGBColorSpace;

  const material = new THREE.MeshBasicMaterial({
    map: texture,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, segments, Math.max(8, segments / 2)), material);
  mesh.name = "全景球";
  // 球体包裹整个场景，避免相机移动时被视锥裁剪
  mesh.frustumCulled = false;
  root.add(mesh);

  const state = { params: { src, radius, segments, autoplay }, video, texture, material, mesh };
  Object.defineProperty(root.userData, "__pano", {
    value: state,
    enumerable: false,
    configurable: true,
  });

  const applyRadius = () => {
    const oldGeometry = state.mesh.geometry;
    state.mesh.geometry = new THREE.SphereGeometry(
      state.params.radius,
      state.params.segments,
      Math.max(8, state.params.segments / 2)
    );
    if (oldGeometry && oldGeometry.dispose) oldGeometry.dispose();
  };

  const applySrc = () => {
    if (!state.params.src) return;
    state.video.src = state.params.src;
    state.video.load();
    if (state.params.autoplay) tryPlay();
  };

  // ---- 面板属性代理 ----
  Object.defineProperty(root.userData, "src", {
    enumerable: true,
    configurable: true,
    get() {
      return state.params.src;
    },
    set(value) {
      const next = typeof value === "string" ? value.trim() : "";
      if (!next || next === state.params.src) return;
      state.params.src = next;
      applySrc();
    },
  });

  Object.defineProperty(root.userData, "radius", {
    enumerable: true,
    configurable: true,
    get() {
      return state.params.radius;
    },
    set(value) {
      const next = toNumber(value, state.params.radius, 1);
      if (next === state.params.radius) return;
      state.params.radius = next;
      applyRadius();
    },
  });

  Object.defineProperty(root.userData, "autoplay", {
    enumerable: true,
    configurable: true,
    get() {
      return state.params.autoplay;
    },
    set(value) {
      state.params.autoplay = !!value;
      if (state.params.autoplay) tryPlay();
      else state.video.pause();
    },
  });

  // 面板按钮：播放 / 暂停切换
  Object.defineProperty(root, "playVideo", {
    value: () => {
      if (state.video.paused) tryPlay();
      else state.video.pause();
    },
    enumerable: false,
    configurable: true,
  });

  // 面板按钮：重新加载视频源（用于换地址后刷新）
  Object.defineProperty(root, "reloadVideo", {
    value: () => {
      state.video.removeAttribute("src");
      state.video.load();
      state.video.src = state.params.src;
      state.video.load();
      if (state.params.autoplay) tryPlay();
    },
    enumerable: false,
    configurable: true,
  });

  return root;
}

function setStorage(root, storage) {
  const state = root.userData.__pano;
  if (!state || !storage) return;

  if (storage.src !== undefined) root.userData.src = storage.src;
  if (storage.radius !== undefined) root.userData.radius = storage.radius;
  if (storage.autoplay !== undefined) root.userData.autoplay = storage.autoplay;
}

function getStorage(root) {
  const state = root.userData.__pano;
  if (!state) {
    return {
      src: initParams.src,
      radius: initParams.radius,
      segments: initParams.segments,
      autoplay: initParams.autoplay,
    };
  }
  return {
    src: state.params.src,
    radius: state.params.radius,
    segments: state.params.segments,
    autoplay: state.params.autoplay,
  };
}

export default {
  id: "panoVideo",
  name: "全景视频",
  description: "球面全景视频：把 vr.mp4 贴到巨大的 DoubleSide 球体内部，作为 360° 环境背景播放",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
};
