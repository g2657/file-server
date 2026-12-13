import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";

const STYLE_ID = "monitor-widget-style";
const DEFAULT_VIDEO_SRC =
  "https://z2586300277.github.io/file-server/video/camera_video.mp4";

const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

function ensureStyle() {
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
        @keyframes monitorPulse {
            0% { transform: scale(0.86); opacity: 0.85; }
            70% { transform: scale(1.2); opacity: 0; }
            100% { transform: scale(1.2); opacity: 0; }
        }
    `;

  document.head.appendChild(style);
}

const toCssColor = (value) => {
  if (typeof value === "number") return `#${value.toString(16).padStart(6, "0")}`;
  return String(value ?? "#d6ecff");
};

const initParams = {
  text: "",
  fontSize: "16px",
  color: "#d6ecff",
  bold: "normal",
  videoSrc: DEFAULT_VIDEO_SRC,
  poster: "",
  info: "实时监控视频预览",
};

const meta = {
  init: [
    { key: "text", type: "string", label: "初始名称" },
    { key: "videoSrc", type: "string", label: "初始视频地址" },
  ],
  props: [
    { key: "userData.text", type: "string", label: "显示名称" },
    { key: "userData.fontSize", type: "string", label: "字号" },
    { key: "userData.color", type: "color", label: "文字颜色" },
    {
      key: "userData.bold",
      type: "select",
      label: "字重",
      options: [
        { label: "正常", value: "normal" },
        { label: "加粗", value: "bold" },
      ],
    },
    { key: "userData.videoSrc", type: "string", label: "视频地址" },
    { key: "userData.poster", type: "string", label: "视频封面" },
    { key: "userData.info", type: "string", label: "说明文字" },
  ],
};

function create(storage) {
  ensureStyle();

  const params = {
    text: storage?.text || storage?.name || "摄像头" + randomInt(100, 999),
    fontSize: storage?.fontSize || initParams.fontSize,
    color: storage?.color || initParams.color,
    bold: storage?.bold || initParams.bold,
    videoSrc: storage?.videoSrc || initParams.videoSrc,
    poster: storage?.poster || "",
    info: storage?.info || initParams.info,
  };

  const container = document.createElement("div");
  container.style.position = "relative";
  container.style.display = "flex";
  container.style.flexDirection = "column";
  container.style.alignItems = "center";
  container.style.justifyContent = "center";
  container.style.textAlign = "center";
  container.style.gap = "6px";
  // 容器本身不拦截鼠标，只有可点元素接收事件，避免影响编辑器操作
  container.style.pointerEvents = "none";
  container.style.setProperty("--monitor-color", "#6eb9ff");

  container.innerHTML = `
            <div id="textDisplay" style="text-align:center; pointer-events:auto; cursor:pointer; user-select:none;">
                <span id="textSpan" style="font-size:${params.fontSize}; color:${params.color}; font-weight:${params.bold}; text-shadow:0 0 10px rgba(110, 185, 255, 0.28);"></span>
            </div>

            <div id="cameraMarker" style="position:relative; pointer-events:auto; width:44px; height:44px; cursor:pointer; display:flex; justify-content:center; align-items:center; margin:0 auto;">
                <div style="position:absolute; inset:-4px; border:1px solid rgba(110, 185, 255, 0.65); border-radius:50%; animation:monitorPulse 1.5s ease-out infinite;"></div>
                <div style="position:relative; z-index:1; width:36px; height:36px; border-radius:50%; background:radial-gradient(circle at 30% 28%, #f4fbff, #6eb9ff); box-shadow:0 0 16px rgba(110, 185, 255, 0.56); display:flex; justify-content:center; align-items:center;">
                    <svg width="20" height="20" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:block;">
                        <rect x="5" y="10" width="16" height="12" rx="2.2" fill="#10273f" />
                        <path d="M21 14L27 11V21L21 18V14Z" fill="#10273f" />
                        <circle cx="13" cy="16" r="3.2" fill="#7dd8ff" />
                    </svg>
                </div>
            </div>

            <div id="monitorPopup" style="position:absolute; left:50%; bottom:58px; transform:translate(-50%, 0px); width:248px; padding:10px 12px; border-radius:12px; background:linear-gradient(145deg, rgba(14, 29, 47, 0.96), rgba(8, 17, 28, 0.95)); border:1px solid rgba(110, 185, 255, 0.42); box-shadow:0 12px 30px rgba(0, 0, 0, 0.42), inset 0 0 18px rgba(90, 167, 255, 0.14); backdrop-filter:blur(6px); text-align:left; color:#eaf5ff; pointer-events:auto; z-index:10; display:none; opacity:0; transition:opacity .18s ease, transform .18s ease;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <span style="font-size:13px; font-weight:700; color:#98d0ff;">监控视频信息</span>
                    <button id="popupClose" style="pointer-events:auto; border:none; background:transparent; color:#cbe6ff; font-size:14px; cursor:pointer; padding:0 2px;">✕</button>
                </div>

                <div style="position:relative; width:100%; height:136px; margin-bottom:9px; border-radius:10px; overflow:hidden; background:linear-gradient(145deg, rgba(5, 12, 20, 0.94), rgba(11, 24, 39, 0.94)); border:1px solid rgba(121, 191, 255, 0.3);">
                    <video id="popupVideo" src="${params.videoSrc}" ${params.poster ? `poster="${params.poster}"` : ""} controls muted playsinline loop preload="metadata" style="width:100%; height:100%; object-fit:cover; background:#03080f;"></video>
                </div>

                <div id="popupInfo" style="font-size:12px; color:#d9edff; line-height:1.35; margin-top:4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;"></div>

                <div style="position:absolute; left:50%; bottom:-6px; width:12px; height:12px; transform:translateX(-50%) rotate(45deg); background:rgba(8, 17, 28, 0.95); border-right:1px solid rgba(110, 185, 255, 0.42); border-bottom:1px solid rgba(110, 185, 255, 0.42);"></div>
            </div>
        `;

  const textDisplay = container.querySelector("#textDisplay");
  const textSpan = container.querySelector("#textSpan");
  const cameraMarker = container.querySelector("#cameraMarker");
  const monitorPopup = container.querySelector("#monitorPopup");
  const popupClose = container.querySelector("#popupClose");
  const popupVideo = container.querySelector("#popupVideo");
  const popupInfo = container.querySelector("#popupInfo");

  const object = new CSS2DObject(container);
  object.name = String(storage?.name || params.text);
  params.text = object.name;

  const syncName = () => {
    textSpan.textContent = params.text;
    popupInfo.textContent = `${params.text}：${params.info}`;
  };

  let popupVisible = false;
  let clickTimer = null;

  const showPopup = () => {
    syncName();
    popupVisible = true;
    monitorPopup.style.display = "block";

    if (popupVideo.getAttribute("src") !== params.videoSrc) {
      popupVideo.setAttribute("src", params.videoSrc);
    }

    popupVideo.currentTime = 0;
    const playPromise = popupVideo.play();
    if (playPromise?.catch) playPromise.catch(() => {});

    requestAnimationFrame(() => {
      monitorPopup.style.opacity = "1";
      monitorPopup.style.transform = "translate(-50%, -8px)";
    });
  };

  const hidePopup = () => {
    popupVisible = false;
    popupVideo.pause();
    monitorPopup.style.opacity = "0";
    monitorPopup.style.transform = "translate(-50%, 0px)";
    setTimeout(() => {
      if (!popupVisible) {
        monitorPopup.style.display = "none";
      }
    }, 180);
  };

  const bindEvents = (target) => {
    target?.addEventListener("click", (event) => {
      event.stopPropagation();
      if (clickTimer) clearTimeout(clickTimer);
      clickTimer = setTimeout(() => {
        showPopup();
        clickTimer = null;
      }, 220);
    });

    target?.addEventListener("dblclick", (event) => {
      event.stopPropagation();
      if (clickTimer) {
        clearTimeout(clickTimer);
        clickTimer = null;
      }
      hidePopup();
    });
  };

  bindEvents(textDisplay);
  bindEvents(cameraMarker);

  popupClose?.addEventListener("click", (event) => {
    event.stopPropagation();
    hidePopup();
  });

  object.userData.params = params;
  object.userData.container = container;
  object.userData.popupVideo = popupVideo;

  syncName();

  const defineString = (key, apply) => {
    Object.defineProperty(object.userData, key, {
      enumerable: true,
      configurable: true,
      get() {
        return params[key];
      },
      set(value) {
        if (value === undefined || value === null) return;
        params[key] = String(value);
        apply?.(params[key]);
      },
    });
  };

  defineString("text", (value) => {
    object.name = value;
    syncName();
  });
  defineString("fontSize", (value) => {
    textSpan.style.fontSize = value;
  });
  defineString("bold", (value) => {
    textSpan.style.fontWeight = value;
  });
  defineString("info", () => {
    syncName();
  });
  defineString("poster", (value) => {
    if (value) popupVideo.setAttribute("poster", value);
    else popupVideo.removeAttribute("poster");
  });
  defineString("videoSrc", (value) => {
    popupVideo.setAttribute("src", value);
    if (popupVisible) {
      popupVideo.currentTime = 0;
      const playPromise = popupVideo.play();
      if (playPromise?.catch) playPromise.catch(() => {});
    }
  });

  Object.defineProperty(object.userData, "color", {
    enumerable: true,
    configurable: true,
    get() {
      return params.color;
    },
    set(value) {
      if (value === undefined || value === null) return;
      params.color = toCssColor(value);
      textSpan.style.color = params.color;
    },
  });

  object.userData.dispose = () => {
    if (clickTimer) clearTimeout(clickTimer);
    popupVideo.pause();
    popupVideo.removeAttribute("src");
  };

  return object;
}

function setStorage(root, storage) {
  if (!storage) return;
  if (storage.text !== undefined) root.userData.text = storage.text;
  if (storage.fontSize !== undefined) root.userData.fontSize = storage.fontSize;
  if (storage.color !== undefined) root.userData.color = storage.color;
  if (storage.bold !== undefined) root.userData.bold = storage.bold;
  if (storage.videoSrc !== undefined) root.userData.videoSrc = storage.videoSrc;
  if (storage.poster !== undefined) root.userData.poster = storage.poster;
  if (storage.info !== undefined) root.userData.info = storage.info;
}

function getStorage(root) {
  const { params } = root.userData;
  return {
    text: params.text,
    fontSize: params.fontSize,
    color: params.color,
    bold: params.bold,
    videoSrc: params.videoSrc,
    poster: params.poster,
    info: params.info,
  };
}

export default {
  id: "monitorWidget",
  name: "监控组件",
  description: "CSS2D 摄像头监控标记，单击弹出视频面板、双击关闭；默认视频为 file-server/camera_video.mp4",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
};
