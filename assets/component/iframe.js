import * as THREE from "three";
import { CSS3DObject } from "three/addons/renderers/CSS3DRenderer.js";

const initParams = {
  url: "https://z2586300277.github.io",
  width: 1920,
  height: 1080,
  contentScale: 0.03,
  interactive: true,
};

const meta = {
  init: [
    { key: "url", type: "string", label: "页面地址" },
    { key: "width", type: "number", label: "画布宽度(px)", min: 320, max: 3840, step: 10 },
    { key: "height", type: "number", label: "画布高度(px)", min: 200, max: 2160, step: 10 },
    { key: "contentScale", type: "number", label: "显示缩放", min: 0.002, max: 0.3, step: 0.001 },
  ],
  props: [
    { key: "userData.url", type: "string", label: "页面地址" },
    { key: "userData.width", type: "number", label: "画布宽度(px)", min: 320, max: 3840, step: 10 },
    { key: "userData.height", type: "number", label: "画布高度(px)", min: 200, max: 2160, step: 10 },
    { key: "userData.contentScale", type: "number", label: "显示缩放", min: 0.002, max: 0.3, step: 0.001 },
    { key: "userData.displayWidth", type: "number", label: "实际宽(世界单位)", min: 0.1, max: 200, step: 0.1 },
    { key: "userData.displayHeight", type: "number", label: "实际高(世界单位)", min: 0.1, max: 200, step: 0.1 },
    { key: "userData.interactive", type: "boolean", label: "允许鼠标交互" },
    { key: "reloadIframe", type: "function", label: "重新加载页面" },
  ],
};

const CONTAINER_STYLE = `
  position: relative;
  box-sizing: border-box;
  border-radius: 20px;
  background: linear-gradient(145deg, #0b1a2e, #12253d);
  box-shadow:
    0 0 0 1.5px rgba(0, 212, 255, .35),
    0 0 60px rgba(0, 212, 255, .22),
    0 40px 90px rgba(0, 0, 0, .55);
  overflow: hidden;
  transform-style: preserve-3d;
  font-family: "PingFang SC", "Microsoft YaHei", sans-serif;
`;

const INNER_STYLE = `
.ifr-bar{position:absolute;left:0;top:0;right:0;height:52px;display:flex;align-items:center;gap:10px;padding:0 18px;box-sizing:border-box;
  background:linear-gradient(90deg, rgba(0,212,255,.16), rgba(0,212,255,.02) 60%, rgba(0,212,255,0));
  border-bottom:1px solid rgba(0,212,255,.22);color:#d8f3ff;font:600 17px/1 "PingFang SC","Microsoft YaHei",sans-serif;letter-spacing:.4px;}
.ifr-dot{width:11px;height:11px;border-radius:50%;flex:0 0 auto;box-shadow:0 0 8px currentColor;}
.ifr-host{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:58%;opacity:.9;}
.ifr-badge{margin-left:auto;font-size:13px;font-weight:500;color:rgba(160,220,255,.85);padding:5px 12px;
  border:1px solid rgba(0,212,255,.3);border-radius:999px;background:rgba(0,212,255,.08);white-space:nowrap;}
.ifr-body{position:absolute;left:12px;right:12px;top:64px;bottom:12px;border-radius:12px;overflow:hidden;background:#fff;
  box-shadow:inset 0 0 0 1px rgba(0,212,255,.25), 0 0 40px rgba(0,212,255,.12);}
.ifr-frame{width:100%;height:100%;border:none;display:block;background:#fff;}
.ifr-empty{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;
  background:linear-gradient(145deg,#0b1a2e,#12253d);color:rgba(180,225,255,.85);
  font:500 20px/1.6 "PingFang SC","Microsoft YaHei",sans-serif;text-align:center;}
.ifr-empty span{font-size:15px;opacity:.6;}
`;

function parseSize(value, fallback) {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) return Math.round(value);
  if (typeof value === "string") {
    const parsed = parseFloat(value);
    if (Number.isFinite(parsed) && parsed > 0) return Math.round(parsed);
  }
  return fallback;
}

function parseScale(value, fallback) {
  const next = Number(value);
  if (!Number.isFinite(next) || next <= 0) return fallback;
  return Math.min(Math.max(next, 0.001), 4);
}

function hostOf(url) {
  try {
    const parsed = new URL(url);
    return parsed.host || url;
  } catch (error) {
    return "外部页面";
  }
}

function create(storage) {
  const init = { ...initParams, ...((storage && storage.initParams) ?? {}) };

  const params = {
    url: typeof storage?.url === "string" ? storage.url : init.url || "",
    width: parseSize(storage?.width ?? init.width, initParams.width),
    height: parseSize(storage?.height ?? init.height, initParams.height),
    contentScale: parseScale(storage?.contentScale ?? init.contentScale, initParams.contentScale),
    interactive: storage?.interactive === undefined ? !!init.interactive : !!storage.interactive,
  };

  const root = new THREE.Group();
  root.name = "网页";

  // ---------- DOM 画框 ----------
  const container = document.createElement("div");
  container.className = "ifr-root";
  container.style.cssText = CONTAINER_STYLE;
  container.innerHTML = `
      <div class="ifr-bar">
        <span class="ifr-dot" style="background:#ff5f57;color:#ff5f57"></span>
        <span class="ifr-dot" style="background:#febc2e;color:#febc2e"></span>
        <span class="ifr-dot" style="background:#28c840;color:#28c840"></span>
        <span class="ifr-host"></span>
        <span class="ifr-badge">网页</span>
      </div>
      <div class="ifr-body">
        <iframe class="ifr-frame" referrerpolicy="no-referrer"></iframe>
        <div class="ifr-empty">未设置页面地址<br/><span>在右侧属性面板填写「页面地址」</span></div>
      </div>
      <style>${INNER_STYLE}</style>
  `;

  const bar = container.querySelector(".ifr-bar");
  const hostEl = container.querySelector(".ifr-host");
  const body = container.querySelector(".ifr-body");
  const empty = container.querySelector(".ifr-empty");
  const iframe = container.querySelector("iframe");

  const object = new CSS3DObject(container);
  object.name = "网页内容";
  object.scale.setScalar(params.contentScale);
  root.add(object);

  // ---------- 包围盒 / 拾取面 ----------
  // CSS3DObject 没有 geometry，编辑器 Box3 算出来是空盒；
  // 这里放一块与显示尺寸严格一致的面，供包围盒、box3 辅助和射线拾取使用（不参与画面渲染）。
  const proxyMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const proxy = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), proxyMaterial);
  proxy.name = "网页包围盒";
  proxy.userData.__iframeBounds = true;
  root.add(proxy);

  const state = { params, container, iframe, hostEl, empty, object, proxy, root };
  Object.defineProperty(root.userData, "__iframe", {
    value: state,
    enumerable: false,
    configurable: true,
  });

  // ---------- 刷新逻辑，保证 DOM 尺寸、显示缩放、包围盒三者同步 ----------
  const applyContent = () => {
    const { width, height } = state.params;
    container.style.width = `${width}px`;
    container.style.height = `${height}px`;
    const compact = height < 200;
    bar.style.display = compact ? "none" : "flex";
    body.style.top = compact ? "12px" : "64px";
  };

  const applyScale = () => {
    object.scale.setScalar(state.params.contentScale);
  };

  const applyBounds = () => {
    const w = Math.max(0.001, state.params.width * state.params.contentScale);
    const h = Math.max(0.001, state.params.height * state.params.contentScale);
    proxy.scale.set(w, h, 1);
    proxy.updateMatrixWorld(true);
    root.updateMatrixWorld(true);
  };

  const applyLayout = () => {
    applyContent();
    applyScale();
    applyBounds();
  };

  const applyUrl = () => {
    const url = (state.params.url || "").trim();
    const current = iframe.getAttribute("src");
    if (url) {
      if (current !== url) iframe.setAttribute("src", url);
      iframe.style.display = "block";
      empty.style.display = "none";
      hostEl.textContent = hostOf(url);
      hostEl.title = url;
    } else {
      if (current) iframe.removeAttribute("src");
      iframe.style.display = "none";
      empty.style.display = "flex";
      hostEl.textContent = "未设置地址";
      hostEl.title = "";
    }
  };

  const applyPointer = () => {
    const value = state.params.interactive ? "auto" : "none";
    container.style.pointerEvents = value;
    iframe.style.pointerEvents = value;
    container.style.userSelect = "none";
  };

  // ---------- 面板属性代理 ----------
  Object.defineProperty(root.userData, "url", {
    enumerable: true,
    configurable: true,
    get() {
      return state.params.url;
    },
    set(value) {
      state.params.url = value ?? "";
      applyUrl();
    },
  });

  Object.defineProperty(root.userData, "width", {
    enumerable: true,
    configurable: true,
    get() {
      return state.params.width;
    },
    set(value) {
      const next = parseSize(value, state.params.width);
      if (next === state.params.width) return;
      state.params.width = next;
      applyLayout();
    },
  });

  Object.defineProperty(root.userData, "height", {
    enumerable: true,
    configurable: true,
    get() {
      return state.params.height;
    },
    set(value) {
      const next = parseSize(value, state.params.height);
      if (next === state.params.height) return;
      state.params.height = next;
      applyLayout();
    },
  });

  Object.defineProperty(root.userData, "contentScale", {
    enumerable: true,
    configurable: true,
    get() {
      return state.params.contentScale;
    },
    set(value) {
      const next = parseScale(value, state.params.contentScale);
      if (next === state.params.contentScale) return;
      state.params.contentScale = next;
      applyLayout();
    },
  });

  // 世界单位尺寸：直接和包围盒 AABB 尺寸一致，方便对齐场景
  Object.defineProperty(root.userData, "displayWidth", {
    enumerable: true,
    configurable: true,
    get() {
      return +(state.params.width * state.params.contentScale).toFixed(3);
    },
    set(value) {
      const next = Number(value);
      if (!Number.isFinite(next) || next <= 0) return;
      state.params.contentScale = parseScale(next / state.params.width, state.params.contentScale);
      applyLayout();
    },
  });

  Object.defineProperty(root.userData, "displayHeight", {
    enumerable: true,
    configurable: true,
    get() {
      return +(state.params.height * state.params.contentScale).toFixed(3);
    },
    set(value) {
      const next = Number(value);
      if (!Number.isFinite(next) || next <= 0) return;
      state.params.contentScale = parseScale(next / state.params.height, state.params.contentScale);
      applyLayout();
    },
  });

  Object.defineProperty(root.userData, "interactive", {
    enumerable: true,
    configurable: true,
    get() {
      return state.params.interactive;
    },
    set(value) {
      state.params.interactive = !!value;
      applyPointer();
    },
  });

  Object.defineProperty(root, "reloadIframe", {
    value: () => {
      const url = (state.params.url || "").trim();
      if (!url) return;
      iframe.removeAttribute("src");
      requestAnimationFrame(() => iframe.setAttribute("src", url));
    },
    enumerable: false,
    configurable: true,
  });

  applyLayout();
  applyUrl();
  applyPointer();

  return root;
}

function setStorage(root, storage) {
  const state = root.userData.__iframe;
  if (!state || !storage) return;

  if (storage.url !== undefined) root.userData.url = storage.url;
  if (storage.width !== undefined) root.userData.width = storage.width;
  if (storage.height !== undefined) root.userData.height = storage.height;
  if (storage.contentScale !== undefined) root.userData.contentScale = storage.contentScale;
  if (storage.interactive !== undefined) root.userData.interactive = storage.interactive;
}

function getStorage(root) {
  const state = root.userData.__iframe;
  if (!state) {
    return {
      url: initParams.url,
      width: initParams.width,
      height: initParams.height,
      contentScale: initParams.contentScale,
      interactive: initParams.interactive,
    };
  }
  return {
    url: state.params.url,
    width: state.params.width,
    height: state.params.height,
    contentScale: state.params.contentScale,
    interactive: state.params.interactive,
  };
}

export default {
  id: "iframe",
  name: "网页",
  description: "网页：CSS3D 网页画框，带标题栏与发光边框，可嵌入任意 URL；包围盒与实际显示尺寸严格一致",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
};
