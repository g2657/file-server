import * as THREE from "three";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { GroundedSkybox } from "three/addons/objects/GroundedSkybox.js";

const initParams = {
  url: "https://threejs.org/examples/textures/equirectangular/blouberg_sunrise_2_1k.hdr",
  height: 15,
  radius: 100,
};

const meta = {
  init: [
    { key: "url", type: "string", label: "HDR 地址" },
    { key: "height", type: "number", label: "地面高度", min: 0.1, max: 1000, step: 0.1 },
    { key: "radius", type: "number", label: "穹顶半径", min: 1, max: 10000, step: 1 },
  ],
  props: [
    { key: "userData.url", type: "string", label: "HDR 地址" },
    { key: "userData.height", type: "number", label: "地面高度", min: 0.1, max: 1000, step: 0.1 },
    { key: "userData.radius", type: "number", label: "穹顶半径", min: 1, max: 10000, step: 1 },
    { key: "reloadEnv", type: "function", label: "重新加载 HDR" },
  ],
};

function toNumber(value, fallback, min) {
  const next = Number(value);
  if (!Number.isFinite(next)) return fallback;
  return min === undefined ? next : Math.max(min, next);
}

async function loadEnvMap(url) {
  if (!url) return null;
  const envMap = await new RGBELoader().loadAsync(url);
  envMap.mapping = THREE.EquirectangularReflectionMapping;
  return envMap;
}

function disposeSkybox(skybox) {
  if (!skybox) return;
  if (skybox.geometry && skybox.geometry.dispose) skybox.geometry.dispose();
  if (skybox.material && skybox.material.dispose) skybox.material.dispose();
}

async function create(storage) {
  const init = { ...initParams, ...((storage && storage.initParams) ?? {}) };

  const params = {
    url: typeof storage?.url === "string" && storage.url ? storage.url : init.url,
    height: toNumber(storage?.height ?? init.height, initParams.height, 0.1),
    radius: toNumber(storage?.radius ?? init.radius, initParams.radius, 1),
  };

  const root = new THREE.Group();
  root.name = "groundSky";

  let disposed = false;

  let envMap = null;
  try {
    envMap = await loadEnvMap(params.url);
  } catch (error) {
    console.warn("[groundSky] HDR 加载失败:", params.url, error);
  }

  const state = { params, envMap, skybox: null, loading: false };
  Object.defineProperty(root.userData, "__sky", {
    value: state,
    enumerable: false,
    configurable: true,
  });

  // 用当前 envMap 重建穹顶（切换高度 / 半径时同步执行）
  const rebuild = () => {
    if (!state.envMap) return;
    const next = new GroundedSkybox(state.envMap, state.params.height, state.params.radius);
    next.name = "地面天空";

    const old = state.skybox;
    root.add(next);
    if (old) {
      root.remove(old);
      disposeSkybox(old);
    }
    state.skybox = next;
  };

  // 重新拉取 HDR 并重建（切换地址时异步执行）
  const reloadEnv = async () => {
    if (state.loading || disposed || !state.params.url) return;
    state.loading = true;
    try {
      const next = await loadEnvMap(state.params.url);
      if (disposed) {
        if (next && next.dispose) next.dispose();
        return;
      }
      const old = state.envMap;
      state.envMap = next;
      if (next) rebuild();
      if (old && old.dispose) old.dispose();
    } catch (error) {
      console.warn("[groundSky] HDR 重新加载失败:", state.params.url, error);
    } finally {
      state.loading = false;
    }
  };

  if (envMap) rebuild();

  // ---- 面板属性代理 ----
  Object.defineProperty(root.userData, "url", {
    enumerable: true,
    configurable: true,
    get() {
      return state.params.url;
    },
    set(value) {
      const next = typeof value === "string" ? value.trim() : "";
      if (!next || next === state.params.url) return;
      state.params.url = next;
      reloadEnv();
    },
  });

  Object.defineProperty(root.userData, "height", {
    enumerable: true,
    configurable: true,
    get() {
      return state.params.height;
    },
    set(value) {
      const next = toNumber(value, state.params.height, 0.1);
      if (next === state.params.height) return;
      state.params.height = next;
      rebuild();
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
      rebuild();
    },
  });

  // 面板按钮：强制重新加载 HDR
  Object.defineProperty(root, "reloadEnv", {
    value: () => {
      reloadEnv();
    },
    enumerable: false,
    configurable: true,
  });

  root.addEventListener("removed", () => {
    disposed = true;
  });

  return root;
}

function setStorage(root, storage) {
  const state = root.userData.__sky;
  if (!state || !storage) return;

  if (storage.url !== undefined) root.userData.url = storage.url;
  if (storage.height !== undefined) root.userData.height = storage.height;
  if (storage.radius !== undefined) root.userData.radius = storage.radius;
}

function getStorage(root) {
  const state = root.userData.__sky;
  if (!state) {
    return { url: initParams.url, height: initParams.height, radius: initParams.radius };
  }
  return {
    url: state.params.url,
    height: state.params.height,
    radius: state.params.radius,
  };
}

export default {
  id: "groundSky",
  name: "groundSky",
  description: "地面贴合天空盒：HDR 全景穹顶配合 GroundedSkybox，自动把地平线压到地面高度",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
};
