import * as THREE from "three";
import { CSS3DObject } from "three/examples/jsm/renderers/CSS3DRenderer.js";

const initParams = {
  text: "Three-Editor",
  fontSize: 16,
  color: "#eafcff",
  bold: "600",
  url: "https://z2586300277.github.io",
  imgSrc: "https://z2586300277.github.io/three-cesium-examples/files/author/z2586300277.png",
  scale: 0.05,
};

const PARAM_KEYS = ["text", "fontSize", "color", "bold", "url", "imgSrc"];

const meta = {
  init: [
    { key: "text", type: "string", label: "文本" },
    { key: "fontSize", type: "number", label: "字体大小", min: 10, max: 40, step: 1 },
    { key: "color", type: "color", label: "文字颜色" },
    { key: "url", type: "string", label: "链接地址" },
    { key: "imgSrc", type: "string", label: "图片地址" },
    { key: "scale", type: "number", label: "整体缩放", min: 0.005, max: 1, step: 0.005 },
  ],
  props: [
    { key: "userData.params.text", type: "string", label: "显示文本" },
    { key: "userData.params.fontSize", type: "number", label: "字体大小", min: 10, max: 40, step: 1 },
    { key: "userData.params.color", type: "color", label: "文字颜色" },
    {
      key: "userData.params.bold",
      type: "select",
      label: "字重",
      options: [
        { label: "纤细", value: "400" },
        { label: "常规", value: "500" },
        { label: "加粗", value: "600" },
        { label: "特粗", value: "700" },
      ],
    },
    { key: "userData.params.url", type: "string", label: "链接地址" },
    { key: "userData.params.imgSrc", type: "string", label: "图片地址" },
  ],
};

function toHexColor(value, fallback = "#eafcff") {
  if (typeof value === "string" && value.trim()) return value;
  if (typeof value === "number") return "#" + value.toString(16).padStart(6, "0").slice(-6);
  if (value && typeof value === "object") {
    const hex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
    const to255 = (n) => (n <= 1 ? n * 255 : n);
    return "#" + hex(to255(value.r ?? 1)) + hex(to255(value.g ?? 1)) + hex(to255(value.b ?? 1));
  }
  return fallback;
}

function hostOf(url) {
  if (!url) return "NO LINK";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch (error) {
    return String(url).replace(/^https?:\/\//, "").split("/")[0] || "NO LINK";
  }
}

function create(storage, args) {
  const init = { ...initParams, ...(storage ?? {}), ...(storage?.initParams ?? {}) };

  const state = {
    text: String(init.text ?? initParams.text),
    fontSize: Number(init.fontSize ?? initParams.fontSize) || initParams.fontSize,
    color: toHexColor(init.color, initParams.color),
    bold: String(init.bold ?? initParams.bold),
    url: init.url ?? initParams.url,
    imgSrc: init.imgSrc ?? initParams.imgSrc,
  };

  const pid = "hud" + Math.random().toString(36).slice(2, 8);
  const q = "." + pid;

  const container = document.createElement("div");
  container.className = `${pid}-tag`;
  container.innerHTML = `
    <style>
      ${q}-tag {
        pointer-events: none;
        user-select: none;
        -webkit-user-select: none;
        font-family: "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
      }

      ${q}-frame {
        position: relative;
        width: 262px;
        padding: 1px;
        background: linear-gradient(135deg, #3ef0ff 0%, #4d7dff 46%, #a86bff 100%);
        clip-path: polygon(13px 0, 100% 0, 100% calc(100% - 13px), calc(100% - 13px) 100%, 0 100%, 0 13px);
        pointer-events: auto;
        cursor: pointer;
      }

      ${q}-inner {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 9px 12px 11px 14px;
        background:
          repeating-linear-gradient(135deg, rgba(62, 240, 255, 0.045) 0 1px, transparent 1px 6px),
          linear-gradient(160deg, #0a1524 0%, #060a12 100%);
        clip-path: polygon(13px 0, 100% 0, 100% calc(100% - 13px), calc(100% - 13px) 100%, 0 100%, 0 13px);
        overflow: hidden;
      }

      ${q}-rail {
        position: absolute;
        left: 6px;
        top: 10px;
        bottom: 10px;
        width: 2px;
        border-radius: 2px;
        background: linear-gradient(180deg, #3ef0ff, #8b6bff 60%, transparent);
        box-shadow: 0 0 8px rgba(62, 240, 255, 0.7);
        pointer-events: none;
      }

      ${q}-topbar {
        display: flex;
        align-items: center;
        gap: 6px;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 8px;
        letter-spacing: 2.2px;
        color: #5c7f9c;
        text-transform: uppercase;
        line-height: 1;
      }
      ${q}-code { flex: 1; white-space: nowrap; overflow: hidden; }
      ${q}-dots { display: flex; gap: 3px; }
      ${q}-dots i { width: 3px; height: 3px; background: #1d6a8a; }
      ${q}-dots i:nth-child(1) { background: #3ef0ff; box-shadow: 0 0 5px #3ef0ff; }

      ${q}-edit {
        width: 14px;
        height: 14px;
        display: grid;
        place-items: center;
        padding: 0;
        border: 1px solid rgba(62, 240, 255, 0.35);
        background: rgba(62, 240, 255, 0.08);
        color: #9fe6ff;
        font-size: 8px;
        line-height: 1;
        cursor: pointer;
      }
      ${q}-edit:hover { border-color: #3ef0ff; background: rgba(62, 240, 255, 0.2); }

      ${q}-main {
        display: flex;
        align-items: center;
        gap: 11px;
        min-width: 0;
      }

      ${q}-avatar {
        flex: 0 0 auto;
        width: 42px;
        height: 46px;
        padding: 1px;
        box-sizing: border-box;
        background: linear-gradient(150deg, #3ef0ff, #8b6bff);
        clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
      }
      ${q}-img {
        display: block;
        width: 100%;
        height: 100%;
        box-sizing: border-box;
        padding: 4px;
        object-fit: contain;
        background: #060b13;
        clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
      }

      ${q}-link {
        flex: 1 1 auto;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 5px;
        text-decoration: none;
        pointer-events: auto;
        cursor: pointer;
      }
      ${q}-name {
        display: block;
        line-height: 1;
        letter-spacing: 0.6px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        text-shadow: 0 0 12px rgba(62, 240, 255, 0.35);
      }
      ${q}-domain {
        display: block;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 9px;
        letter-spacing: 0.8px;
        color: #35c8e8;
        line-height: 1;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        opacity: 0.85;
        text-decoration: underline;
        text-underline-offset: 2px;
      }

      ${q}-panel {
        position: absolute;
        top: calc(100% + 6px);
        left: 0;
        right: 0;
        display: none;
        flex-direction: column;
        gap: 7px;
        padding: 9px 10px;
        background: #05080e;
        border: 1px solid rgba(62, 240, 255, 0.32);
        box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.6), 0 10px 24px rgba(0, 0, 0, 0.6);
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      }
      ${q}-panel.open { display: flex; }
      ${q}-hintline {
        font-size: 8px;
        letter-spacing: 1.4px;
        color: #3d6d85;
        text-transform: uppercase;
      }
      ${q}-inputrow {
        display: flex;
        align-items: center;
        gap: 6px;
        border-bottom: 1px solid rgba(62, 240, 255, 0.35);
        padding-bottom: 4px;
      }
      ${q}-caret { color: #3ef0ff; font-size: 11px; line-height: 1; }
      ${q}-input {
        flex: 1 1 auto;
        min-width: 0;
        background: transparent;
        border: none;
        outline: none;
        padding: 0;
        color: #a8f0ff;
        font-size: 11px;
        font-family: inherit;
        caret-color: #3ef0ff;
      }
      ${q}-input::placeholder { color: #2f5568; }
      ${q}-row { display: flex; justify-content: flex-end; gap: 6px; }
      ${q}-btn {
        padding: 4px 10px;
        font-size: 10px;
        letter-spacing: 1px;
        font-family: inherit;
        cursor: pointer;
        border: 1px solid rgba(62, 240, 255, 0.35);
        background: transparent;
        color: #8fd8ea;
      }
      ${q}-btn:hover { border-color: #3ef0ff; color: #d9fbff; }
      ${q}-primary {
        border-color: #3ef0ff;
        background: rgba(62, 240, 255, 0.16);
        color: #e8feff;
      }
      ${q}-primary:hover { background: rgba(62, 240, 255, 0.28); }
    </style>

    <div class="${pid}-frame">
      <div class="${pid}-inner">
        <span class="${pid}-rail"></span>

        <div class="${pid}-topbar">
          <span class="${pid}-code">AUTHOR / CARD</span>
          <span class="${pid}-dots"><i></i><i></i><i></i></span>
          <button class="${pid}-edit" type="button" title="编辑文字 / 链接">✎</button>
        </div>

        <div class="${pid}-main">
          <div class="${pid}-avatar">
            <img class="${pid}-img" alt="" draggable="false">
          </div>
          <a class="${pid}-link" target="_blank" rel="noopener noreferrer">
            <span class="${pid}-name"></span>
            <span class="${pid}-domain"></span>
          </a>
        </div>
      </div>

      <div class="${pid}-panel">
        <span class="${pid}-hintline">EDIT · 文本——链接</span>
        <div class="${pid}-inputrow">
          <span class="${pid}-caret">❯</span>
          <input class="${pid}-input" type="text" placeholder="Three-Editor——https://...">
        </div>
        <div class="${pid}-row">
          <button class="${pid}-btn ${pid}-cancel" type="button">ESC</button>
          <button class="${pid}-btn ${pid}-primary ${pid}-confirm" type="button">ENTER</button>
        </div>
      </div>
    </div>
  `;

  const els = {
    frame: container.querySelector(`${q}-frame`),
    img: container.querySelector(`${q}-img`),
    link: container.querySelector(`${q}-link`),
    name: container.querySelector(`${q}-name`),
    domain: container.querySelector(`${q}-domain`),
    edit: container.querySelector(`${q}-edit`),
    panel: container.querySelector(`${q}-panel`),
    input: container.querySelector(`${q}-input`),
    cancel: container.querySelector(`${q}-cancel`),
    confirm: container.querySelector(`${q}-confirm`),
  };

  const applyDom = () => {
    els.name.textContent = state.text;
    els.name.style.fontSize = `${state.fontSize}px`;
    els.name.style.color = state.color;
    els.name.style.fontWeight = state.bold;
    els.domain.textContent = hostOf(state.url);
    if (state.url) {
      els.link.setAttribute("href", state.url);
      els.link.setAttribute("title", state.url);
      els.link.style.cursor = "pointer";
    } else {
      els.link.removeAttribute("href");
      els.link.removeAttribute("title");
      els.link.style.cursor = "default";
    }
    if (els.img.getAttribute("src") !== state.imgSrc) els.img.src = state.imgSrc;
    els.img.alt = state.text;
  };

  const params = { editMode: false };
  for (const key of PARAM_KEYS) {
    Object.defineProperty(params, key, {
      enumerable: true,
      configurable: true,
      get() { return state[key]; },
      set(value) {
        if (key === "color") state.color = toHexColor(value, state.color);
        else if (key === "fontSize") state.fontSize = Number(value) || state.fontSize;
        else if (key === "bold") state.bold = String(value);
        else state[key] = value ?? state[key];
        applyDom();
      },
    });
  }

  // 根对象直接是 CSS3DObject，交给宿主的 css3DRender 通道投影渲染
  const mesh = new CSS3DObject(container);
  container.style.pointerEvents = "none";

  const initScale = Number(init.scale ?? initParams.scale);
  if (Number.isFinite(initScale) && initScale > 0) mesh.scale.setScalar(initScale);

  mesh.userData.params = params;
  mesh.userData.dom = els;
  mesh.userData.transformControls = args?.transformControls ?? null;

  const attachToTransform = () => {
    const tc = mesh.userData.transformControls;
    if (tc && typeof tc.attach === "function") tc.attach(mesh);
  };

  const openEditor = () => {
    params.editMode = true;
    els.input.value = `${state.text}——${state.url}`;
    els.panel.classList.add("open");
    requestAnimationFrame(() => {
      els.input.focus();
      els.input.select();
    });
  };

  const closeEditor = (commit) => {
    if (commit) {
      const [rawText, rawUrl] = els.input.value.split("——");
      if (rawText !== undefined && rawText.trim()) state.text = rawText.trim();
      if (rawUrl !== undefined) state.url = rawUrl.trim();
    }
    params.editMode = false;
    els.panel.classList.remove("open");
    els.input.value = `${state.text}——${state.url}`;
    applyDom();
  };

  // 文字区是可点击链接：不触发选中
  els.link.addEventListener("click", (event) => {
    event.stopPropagation();
  });

  // 卡片其他区域点击 → 选中并附加变换控制器
  els.frame.addEventListener("click", (event) => {
    event.stopPropagation();
    attachToTransform();
  });

  els.edit.addEventListener("click", (event) => {
    event.stopPropagation();
    if (params.editMode) closeEditor(false);
    else openEditor();
  });

  els.cancel.addEventListener("click", (event) => {
    event.stopPropagation();
    closeEditor(false);
  });

  els.confirm.addEventListener("click", (event) => {
    event.stopPropagation();
    closeEditor(true);
  });

  els.input.addEventListener("keydown", (event) => {
    event.stopPropagation();
    if (event.key === "Enter") closeEditor(true);
    if (event.key === "Escape") closeEditor(false);
  });

  applyDom();
  return mesh;
}

function setStorage(root, storage) {
  storage ??= {};
  const params = root.userData.params;
  if (!params) return;
  for (const key of PARAM_KEYS) {
    if (storage[key] !== undefined) params[key] = storage[key];
  }
}

function getStorage(root) {
  const params = root.userData.params ?? {};
  return {
    text: params.text,
    fontSize: params.fontSize,
    color: params.color,
    bold: params.bold,
    url: params.url,
    imgSrc: params.imgSrc,
  };
}

export default {
  id: "css3dLabel",
  name: "3D 标签",
  description: "CSS3D 科幻 HUD 铭牌（无动效），切角发光边框与六边形头像，文字区可点击跳转",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
};
