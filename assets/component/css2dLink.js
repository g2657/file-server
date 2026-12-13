import * as THREE from "three";
import { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";

const initParams = {
  text: "主页",
  fontSize: 15,
  color: "#d8ecff",
  bold: "600",
  url: "https://z2586300277.github.io",
  imgSrc: "https://z2586300277.github.io/three-cesium-examples/files/author/z2586300277.png",
};

const PARAM_KEYS = ["text", "fontSize", "color", "bold", "url", "imgSrc"];

const meta = {
  init: [
    { key: "text", type: "string", label: "文本" },
    { key: "fontSize", type: "number", label: "字体大小", min: 10, max: 40, step: 1 },
    { key: "color", type: "color", label: "文字颜色" },
    { key: "url", type: "string", label: "链接地址" },
    { key: "imgSrc", type: "string", label: "图片地址" },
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

function toHexColor(value, fallback = "#d8ecff") {
  if (typeof value === "string" && value.trim()) return value;
  if (typeof value === "number") return "#" + value.toString(16).padStart(6, "0").slice(-6);
  if (value && typeof value === "object") {
    const hex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
    const to255 = (n) => (n <= 1 ? n * 255 : n);
    return "#" + hex(to255(value.r ?? 1)) + hex(to255(value.g ?? 1)) + hex(to255(value.b ?? 1));
  }
  return fallback;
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

  const pid = "c2l" + Math.random().toString(36).slice(2, 8);
  const q = "." + pid;

  const container = document.createElement("div");
  container.className = `${pid}-wrap`;
  container.innerHTML = `
    <style>
      ${q}-wrap {
        pointer-events: none;
        user-select: none;
        -webkit-user-select: none;
        font-family: system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      }

      ${q}-pill {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 9px;
        padding: 6px 11px 6px 8px;
        border-radius: 12px;
        background: linear-gradient(155deg, rgba(38, 56, 82, 0.86) 0%, rgba(12, 19, 31, 0.82) 100%);
        border: 1px solid rgba(126, 196, 255, 0.2);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.08);
        backdrop-filter: blur(8px) saturate(140%);
        -webkit-backdrop-filter: blur(8px) saturate(140%);
        transition: transform 0.26s cubic-bezier(0.2, 0.8, 0.3, 1), box-shadow 0.26s ease,
          border-color 0.26s ease, background 0.26s ease;
      }
      ${q}-pill:hover {
        transform: translateY(-1.5px);
        border-color: rgba(126, 196, 255, 0.46);
        background: linear-gradient(155deg, rgba(44, 66, 96, 0.9) 0%, rgba(14, 22, 35, 0.86) 100%);
        box-shadow: 0 8px 18px rgba(0, 0, 0, 0.4), 0 0 0 3px rgba(96, 176, 255, 0.09),
          inset 0 1px 0 rgba(255, 255, 255, 0.13);
      }

      ${q}-avatar {
        flex: 0 0 auto;
        width: 28px;
        height: 28px;
        padding: 1.5px;
        border-radius: 9px;
        background: linear-gradient(150deg, #63d6ff 0%, #7f8dff 52%, #f08add 100%);
        box-shadow: 0 2px 8px rgba(96, 176, 255, 0.28);
        pointer-events: auto;
        cursor: pointer;
        transition: transform 0.26s ease, box-shadow 0.26s ease, filter 0.26s ease;
      }
      ${q}-avatar:hover {
        transform: scale(1.08);
        box-shadow: 0 3px 12px rgba(96, 176, 255, 0.55);
        filter: brightness(1.08);
      }
      ${q}-img {
        display: block;
        width: 100%;
        height: 100%;
        box-sizing: border-box;
        padding: 2.5px;
        border-radius: 7.5px;
        object-fit: contain;
        background: linear-gradient(160deg, #1c2a40, #0a111c);
      }

      ${q}-link {
        pointer-events: auto;
        text-decoration: none;
        font-weight: 600;
        letter-spacing: 0.3px;
        line-height: 1;
        white-space: nowrap;
        max-width: 140px;
        overflow: hidden;
        text-overflow: ellipsis;
        transition: filter 0.22s ease, transform 0.22s ease;
      }
      ${q}-link:hover {
        transform: translateY(-1px);
        filter: drop-shadow(0 0 7px currentColor);
      }

      ${q}-edit {
        flex: 0 0 auto;
        pointer-events: auto;
        width: 18px;
        height: 18px;
        display: grid;
        place-items: center;
        padding: 0;
        border-radius: 6px;
        border: 1px solid rgba(255, 255, 255, 0.12);
        background: rgba(255, 255, 255, 0.05);
        color: #d6e6f8;
        font-size: 9px;
        line-height: 1;
        cursor: pointer;
        opacity: 0;
        transform: scale(0.85);
        transition: all 0.2s ease;
      }
      ${q}-pill:hover ${q}-edit,
      ${q}-pill.${pid}-editing ${q}-edit {
        opacity: 1;
        transform: scale(1);
      }
      ${q}-edit:hover {
        background: rgba(96, 176, 255, 0.24);
        border-color: rgba(96, 176, 255, 0.6);
        box-shadow: 0 0 9px rgba(96, 176, 255, 0.5);
      }

      ${q}-panel {
        position: absolute;
        top: calc(100% + 7px);
        left: 0;
        width: 208px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 8px;
        border-radius: 12px;
        background: rgba(13, 21, 34, 0.96);
        border: 1px solid rgba(126, 196, 255, 0.26);
        box-shadow: 0 12px 26px rgba(0, 0, 0, 0.46);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        opacity: 0;
        transform: translateY(-4px);
        pointer-events: none;
        transition: opacity 0.2s ease, transform 0.2s ease;
      }
      ${q}-panel.open {
        opacity: 1;
        transform: translateY(0);
        pointer-events: auto;
      }
      ${q}-input {
        pointer-events: auto;
        width: 100%;
        box-sizing: border-box;
        padding: 6px 9px;
        border-radius: 8px;
        border: 1px solid rgba(126, 196, 255, 0.24);
        background: rgba(8, 14, 24, 0.9);
        color: #eaf4ff;
        font-size: 12px;
        font-family: inherit;
        outline: none;
        transition: border-color 0.2s ease, box-shadow 0.2s ease;
      }
      ${q}-input::placeholder { color: #6b7c92; }
      ${q}-input:focus {
        border-color: #6cb8ff;
        box-shadow: 0 0 0 3px rgba(108, 184, 255, 0.15);
      }
      ${q}-row {
        display: flex;
        justify-content: flex-end;
        gap: 6px;
      }
      ${q}-btn {
        pointer-events: auto;
        padding: 5px 12px;
        border-radius: 8px;
        font-size: 11px;
        font-weight: 500;
        font-family: inherit;
        cursor: pointer;
        border: 1px solid rgba(255, 255, 255, 0.13);
        transition: all 0.2s ease;
      }
      ${q}-ghost {
        background: rgba(255, 255, 255, 0.06);
        color: #cfd8e3;
      }
      ${q}-ghost:hover { background: rgba(255, 255, 255, 0.14); }
      ${q}-primary {
        border-color: transparent;
        color: #fff;
        background: linear-gradient(135deg, #3a7eff, #8b5cff);
        box-shadow: 0 3px 10px rgba(58, 126, 255, 0.38);
      }
      ${q}-primary:hover {
        transform: translateY(-1px);
        box-shadow: 0 6px 16px rgba(58, 126, 255, 0.5);
      }
      ${q}-primary:active { transform: translateY(0) scale(0.98); }
    </style>

    <div class="${pid}-pill">
      <div class="${pid}-avatar" title="点击选中并拖动">
        <img class="${pid}-img" alt="" draggable="false">
      </div>
      <a class="${pid}-link" target="_blank" rel="noopener noreferrer"></a>
      <button class="${pid}-edit" type="button" title="编辑文字 / 链接">✏️</button>

      <div class="${pid}-panel">
        <input class="${pid}-input" type="text" placeholder="文本——链接地址">
        <div class="${pid}-row">
          <button class="${pid}-btn ${pid}-ghost ${pid}-cancel" type="button">取消</button>
          <button class="${pid}-btn ${pid}-primary ${pid}-confirm" type="button">确认</button>
        </div>
      </div>
    </div>
  `;

  const els = {
    pill: container.querySelector(`${q}-pill`),
    avatar: container.querySelector(`${q}-avatar`),
    img: container.querySelector(`${q}-img`),
    link: container.querySelector(`${q}-link`),
    edit: container.querySelector(`${q}-edit`),
    panel: container.querySelector(`${q}-panel`),
    input: container.querySelector(`${q}-input`),
    cancel: container.querySelector(`${q}-cancel`),
    confirm: container.querySelector(`${q}-confirm`),
  };

  const applyDom = () => {
    els.link.textContent = state.text;
    els.link.href = state.url;
    els.link.title = state.url;
    els.link.style.fontSize = `${state.fontSize}px`;
    els.link.style.color = state.color;
    els.link.style.fontWeight = state.bold;
    if (els.img.getAttribute("src") !== state.imgSrc) els.img.src = state.imgSrc;
    els.img.alt = state.text;
  };

  // params 上的访问器会同步刷新 DOM，便于右侧面板直接修改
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

  const mesh = new CSS2DObject(container);
  mesh.userData.params = params;
  mesh.userData.dom = els;
  mesh.userData.transformControls = args?.transformControls ?? null;

  const openEditor = () => {
    params.editMode = true;
    els.pill.classList.add(`${pid}-editing`);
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
      if (rawUrl !== undefined && rawUrl.trim()) state.url = rawUrl.trim();
    }
    params.editMode = false;
    els.pill.classList.remove(`${pid}-editing`);
    els.panel.classList.remove("open");
    els.input.value = `${state.text}——${state.url}`;
    applyDom();
  };

  els.avatar.addEventListener("click", (event) => {
    event.stopPropagation();
    const tc = mesh.userData.transformControls;
    if (tc && typeof tc.attach === "function") tc.attach(mesh);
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
  id: "css2dLink",
  name: "2D链接",
  description: "精致小巧的 CSS2D 链接标签，方角柔化+头像圆角呼应，编辑面板悬浮展开",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
};
