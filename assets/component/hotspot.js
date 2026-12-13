import * as THREE from "three";
import { createApp, h, reactive } from "vue";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";

// 默认配置（cardHeight / mediaAspect 用 0 表示自适应，方便数值面板绑定）
const initParams = {
  title: "",
  description: "这就是三维编辑器的热点配置组件, 在热点列表点击编辑即可修改内容。",
  mediaUrl: "https://z2586300277.github.io/file-server/video/camera_video.mp4",
  mediaType: "video",
  cardWidth: 300,
  cardHeight: 0,
  mediaAspect: 0,
};

// 素材真实尺寸未知时按 16:9 排版，避免视频初始比例塌成一条
const FALLBACK_ASPECT = 16 / 9;

const meta = {
  props: [
    { key: "INFO_CONFIG.title", type: "string", label: "标题" },
    { key: "INFO_CONFIG.description", type: "string", label: "描述" },
    { key: "INFO_CONFIG.mediaUrl", type: "string", label: "媒体URL" },
    {
      key: "INFO_CONFIG.mediaType",
      type: "select",
      label: "媒体类型",
      options: [
        { label: "图片", value: "image" },
        { label: "视频", value: "video" },
      ],
    },
    { key: "INFO_CONFIG.cardWidth", type: "number", label: "卡片宽度", min: 180, max: 800, step: 1 },
    { key: "INFO_CONFIG.cardHeight", type: "number", label: "卡片高度(0=自适应)", min: 0, max: 1200, step: 1 },
    { key: "INFO_CONFIG.mediaAspect", type: "number", label: "媒体宽高比(0=自动)", min: 0, max: 5, step: 0.01 },
    { key: "previewCard", type: "function", label: "显示/隐藏卡片" },
    { key: "editCard", type: "function", label: "编辑卡片内容" },
  ],
};

// CSS2D 元素在全局 DOM 中，类名和动画名统一加 hs- 前缀避免污染
const GLOBAL_STYLE = `
@keyframes hs-blink{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.55;transform:scale(.9)}}
@keyframes hs-ripple{0%{transform:scale(.55);opacity:.9}100%{transform:scale(2.6);opacity:0}}
@keyframes hs-fadeIn{from{opacity:0;transform:translateY(-50%) translateX(-10px)}to{opacity:1;transform:translateY(-50%) translateX(0)}}
.hs-dot{position:relative;width:18px;height:18px;border-radius:50%;background:radial-gradient(circle,#ffffff 22%,#00d4ff 58%,rgba(0,212,255,0) 74%);box-shadow:0 0 14px rgba(0,212,255,.95),0 0 6px rgba(0,212,255,.9);animation:hs-blink 1.6s ease-in-out infinite;}
.hs-ripple{position:absolute;left:0;top:0;width:18px;height:18px;border:1px solid rgba(0,212,255,.9);border-radius:50%;animation:hs-ripple 2.2s ease-out infinite;}
`;

const CARD_BASE = {
  padding: "16px",
  color: "#eaf6ff",
  background: "linear-gradient(150deg, rgba(10,22,40,.96) 0%, rgba(20,42,68,.94) 100%)",
  borderRadius: "10px",
  border: "1px solid rgba(0,212,255,.32)",
  boxShadow:
    "0 0 22px rgba(0,212,255,.16), 0 12px 36px rgba(0,0,0,.55), inset 0 0 30px rgba(0,212,255,.05)",
  fontFamily: "PingFang SC, Microsoft YaHei, sans-serif",
  backdropFilter: "blur(10px)",
  position: "relative",
  overflow: "hidden",
  boxSizing: "border-box",
  minWidth: "180px",
  minHeight: "80px",
};

const TOP_BAR_STYLE = {
  position: "absolute",
  left: "0",
  top: "0",
  width: "100%",
  height: "2px",
  background: "linear-gradient(90deg, #00d4ff 0%, rgba(0,212,255,.15) 55%, rgba(0,212,255,0) 100%)",
  pointerEvents: "none",
};

const MEDIA_STYLE = {
  width: "100%",
  height: "100%",
  objectFit: "contain",
  display: "block",
};

const INPUT_STYLE = {
  width: "100%",
  boxSizing: "border-box",
  padding: "6px 8px",
  fontSize: "13px",
  color: "#eaf6ff",
  background: "rgba(0,20,40,.65)",
  border: "1px solid rgba(0,212,255,.26)",
  borderRadius: "6px",
  outline: "none",
  fontFamily: "inherit",
};

const TEXTAREA_STYLE = {
  ...INPUT_STYLE,
  resize: "vertical",
  minHeight: "64px",
  lineHeight: "1.6",
};

const LABEL_STYLE = {
  fontSize: "12px",
  letterSpacing: ".5px",
  color: "rgba(160,210,240,.75)",
};

const BTN_BASE = {
  padding: "6px 14px",
  borderRadius: "6px",
  fontSize: "12px",
  fontWeight: "600",
  cursor: "pointer",
  fontFamily: "inherit",
  transition: "opacity .2s ease, box-shadow .2s ease",
};

const BTN_PRIMARY = {
  ...BTN_BASE,
  border: "1px solid rgba(0,212,255,.6)",
  color: "#001628",
  background: "linear-gradient(135deg, #00e0ff, #0077ff)",
  boxShadow: "0 0 12px rgba(0,212,255,.45)",
};

const BTN_GHOST = {
  ...BTN_BASE,
  border: "1px solid rgba(255,255,255,.16)",
  color: "rgba(210,232,248,.85)",
  background: "rgba(255,255,255,.06)",
};

const EDIT_BTN_STYLE = {
  position: "absolute",
  right: "10px",
  top: "10px",
  width: "26px",
  height: "26px",
  padding: "0",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: "7px",
  border: "1px solid rgba(0,212,255,.35)",
  background: "rgba(0,212,255,.12)",
  color: "#8ee9ff",
  cursor: "pointer",
  zIndex: 5,
  transition: "background .2s ease, box-shadow .2s ease",
};

function pencilIcon() {
  return h(
    "svg",
    {
      width: 13,
      height: 13,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 2,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      style: { display: "block" },
    },
    [h("path", { d: "M12 20h9" }), h("path", { d: "M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" })]
  );
}

// 计算媒体区高度：优先用真实宽高比，未知时按 16:9，并受卡片固定高度约束
function computeMediaHeight(options, contentWidth) {
  const aspect = options.mediaAspect > 0 ? options.mediaAspect : FALLBACK_ASPECT;
  let height = Math.round(contentWidth / aspect);
  // 标题 + 间距 + 描述 + 上下内边距大致占 96px
  const maxHeight = options.cardHeight ? Math.max(60, options.cardHeight - 96) : Infinity;
  height = Math.min(height, maxHeight);
  return Math.max(60, height);
}

function create(storage) {
  const root = new THREE.Group();
  root.name = "热点信息";

  const incoming = {
    ...initParams,
    ...((storage && storage.initParams) ?? {}),
    ...((storage && storage.INFO_CONFIG) ?? {}),
  };

  // 响应式配置（tweakpane / 外部脚本直接改属性即可刷新视图）
  const options = reactive({
    title: incoming.title || `热点配置${Math.floor(Math.random() * 100)}`,
    description: incoming.description ?? initParams.description,
    mediaUrl: incoming.mediaUrl ?? initParams.mediaUrl,
    mediaType: incoming.mediaType === "video" ? "video" : "image",
    cardWidth: Number(incoming.cardWidth) || initParams.cardWidth,
    cardHeight: Number(incoming.cardHeight) || 0,
    mediaAspect: Number(incoming.mediaAspect) || 0,
  });

  // 卡片内编辑态
  const state = reactive({
    editing: false,
    draftTitle: "",
    draftDescription: "",
    draftMediaUrl: "",
    draftMediaType: "video",
  });

  // 容器
  const container = document.createElement("div");
  container.style.cssText = "position:relative;pointer-events:auto;cursor:pointer;";

  const styleEl = document.createElement("style");
  styleEl.textContent = GLOBAL_STYLE;
  container.appendChild(styleEl);

  // 热点圆点（内核 + 扩散光环）
  const hotspot = document.createElement("div");
  hotspot.style.cssText = "position:relative;width:18px;height:18px;z-index:1;";
  hotspot.innerHTML = `<div class="hs-ripple"></div><div class="hs-dot"></div>`;
  container.appendChild(hotspot);

  // 卡片 + 折线容器
  const cardWrap = document.createElement("div");
  cardWrap.style.cssText = "position:absolute;left:9px;top:9px;display:none;";
  cardWrap.innerHTML = `
      <svg style="position:absolute;left:0;top:0;overflow:visible;filter:drop-shadow(0 0 4px rgba(0,212,255,.65));" width="60" height="120">
          <path d="M 0 0 L 0 -120 L 60 -120" stroke="#00d4ff" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="0" cy="0" r="3" fill="#7feaff"/>
      </svg>
  `;

  // 卡片挂载点
  const cardEl = document.createElement("div");
  cardEl.style.cssText = "position:absolute;left:60px;top:-120px;transform:translateY(-50%);";

  let hideTimer = null;
  let pinned = false;

  const showCard = () => {
    clearTimeout(hideTimer);
    cardWrap.style.display = "block";
    cardWrap.style.animation = "hs-fadeIn .3s ease";
  };

  const hideCard = () => {
    clearTimeout(hideTimer);
    cardWrap.style.display = "none";
  };

  const startEdit = () => {
    state.draftTitle = options.title ?? "";
    state.draftDescription = options.description ?? "";
    state.draftMediaUrl = options.mediaUrl ?? "";
    state.draftMediaType = options.mediaType === "video" ? "video" : "image";
    state.editing = true;
    showCard();
  };

  const commitEdit = () => {
    if (options.mediaUrl !== state.draftMediaUrl) options.mediaAspect = 0;
    if (options.mediaType !== state.draftMediaType) options.mediaAspect = 0;
    options.title = state.draftTitle;
    options.description = state.draftDescription;
    options.mediaUrl = state.draftMediaUrl;
    options.mediaType = state.draftMediaType === "video" ? "video" : "image";
    state.editing = false;
  };

  const cancelEdit = () => {
    state.editing = false;
  };

  const app = createApp({
    setup() {
      const field = (text, control) =>
        h("label", { style: { display: "grid", gap: "5px" } }, [
          h("span", { style: LABEL_STYLE }, text),
          control,
        ]);

      const renderEditor = () =>
        h("div", { style: { display: "grid", gap: "10px" } }, [
          field(
            "标题",
            h("input", {
              value: state.draftTitle,
              style: INPUT_STYLE,
              onInput: (e) => {
                state.draftTitle = e.target.value;
              },
            })
          ),
          field(
            "描述",
            h("textarea", {
              value: state.draftDescription,
              rows: 3,
              style: TEXTAREA_STYLE,
              onInput: (e) => {
                state.draftDescription = e.target.value;
              },
            })
          ),
          field(
            "媒体地址",
            h("input", {
              value: state.draftMediaUrl,
              style: INPUT_STYLE,
              onInput: (e) => {
                state.draftMediaUrl = e.target.value;
              },
            })
          ),
          field(
            "媒体类型",
            h(
              "select",
              {
                value: state.draftMediaType,
                style: { ...INPUT_STYLE, cursor: "pointer" },
                onChange: (e) => {
                  state.draftMediaType = e.target.value;
                },
              },
              [h("option", { value: "image" }, "图片"), h("option", { value: "video" }, "视频")]
            )
          ),
          h("div", { style: { display: "flex", gap: "8px", justifyContent: "flex-end" } }, [
            h("button", { onClick: cancelEdit, style: BTN_GHOST }, "取消"),
            h("button", { onClick: commitEdit, style: BTN_PRIMARY }, "保存"),
          ]),
        ]);

      const renderMedia = (mediaHeight) => {
        const isVideo = options.mediaType === "video";
        return h(
          "div",
          {
            style: {
              width: "100%",
              height: mediaHeight + "px",
              borderRadius: "8px",
              overflow: "hidden",
              border: "1px solid rgba(0,212,255,.18)",
              background: "rgba(0,0,0,.28)",
              boxShadow: "inset 0 0 18px rgba(0,0,0,.45)",
            },
          },
          [
            h(isVideo ? "video" : "img", {
              key: isVideo ? "video" : "img",
              src: options.mediaUrl,
              // 卡片收起时也先拉取元数据，尽快拿到真实宽高比
              preload: "metadata",
              playsinline: true,
              controls: isVideo,
              style: MEDIA_STYLE,
              // 加载后获取真实尺寸并计算宽高比
              onLoadedmetadata: isVideo
                ? (e) => {
                    const vw = e.target.videoWidth;
                    const vh = e.target.videoHeight;
                    if (vw && vh) options.mediaAspect = vw / vh;
                  }
                : undefined,
              onLoad: !isVideo
                ? (e) => {
                    const iw = e.target.naturalWidth;
                    const ih = e.target.naturalHeight;
                    if (iw && ih) options.mediaAspect = iw / ih;
                  }
                : undefined,
            }),
          ]
        );
      };

      const renderView = () => {
        const hasMedia = !!options.mediaUrl;
        const contentWidth = Math.max(0, (options.cardWidth || initParams.cardWidth) - 32);
        const mediaHeight = computeMediaHeight(options, contentWidth);

        return h("div", { style: { display: "grid", gap: "10px" } }, [
          // 标题行（右侧留出编辑按钮空间）
          h(
            "div",
            {
              style: {
                display: "flex",
                alignItems: "center",
                gap: "8px",
                paddingRight: "30px",
                minHeight: "22px",
              },
            },
            [
              h("span", {
                style: {
                  flex: "0 0 auto",
                  width: "4px",
                  height: "16px",
                  borderRadius: "2px",
                  background: "linear-gradient(180deg,#00e5ff,#0066ff)",
                  boxShadow: "0 0 8px rgba(0,212,255,.8)",
                },
              }),
              h(
                "div",
                {
                  style: {
                    fontSize: "17px",
                    fontWeight: "600",
                    lineHeight: "1.35",
                    letterSpacing: ".3px",
                    color: "#f2fbff",
                    overflowWrap: "anywhere",
                    wordBreak: "break-word",
                  },
                },
                options.title
              ),
            ]
          ),
          // 细分隔线（右侧渐隐）
          h("div", {
            style: {
              height: "1px",
              background: "linear-gradient(90deg, rgba(0,212,255,.45), rgba(0,212,255,0))",
            },
          }),
          hasMedia && renderMedia(mediaHeight),
          options.description &&
            h(
              "div",
              {
                style: {
                  fontSize: "13px",
                  lineHeight: "1.75",
                  color: "rgba(203,228,247,.75)",
                  textAlign: "justify",
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                  wordBreak: "break-word",
                },
              },
              options.description
            ),
          // 缩放手柄
          h("div", {
            style: {
              position: "absolute",
              right: "0",
              bottom: "0",
              width: "16px",
              height: "16px",
              cursor: "se-resize",
              background:
                "linear-gradient(135deg, transparent 44%, rgba(0,212,255,.45) 44%, rgba(0,212,255,.85) 62%, transparent 62%)",
            },
            onMousedown: (e) => {
              e.stopPropagation();
              const startX = e.clientX;
              const startY = e.clientY;
              const startW = options.cardWidth;
              const startH = options.cardHeight || e.target.parentElement.offsetHeight;
              const onMove = (ev) => {
                options.cardWidth = Math.max(180, Math.round(startW + ev.clientX - startX));
                options.cardHeight = Math.max(80, Math.round(startH + ev.clientY - startY));
              };
              const onUp = () => {
                document.removeEventListener("mousemove", onMove);
                document.removeEventListener("mouseup", onUp);
              };
              document.addEventListener("mousemove", onMove);
              document.addEventListener("mouseup", onUp);
            },
          }),
        ]);
      };

      // 右上角编辑按钮
      const editButton = () =>
        h(
          "button",
          {
            title: "编辑内容",
            style: EDIT_BTN_STYLE,
            onMousedown: (e) => e.stopPropagation(),
            onClick: (e) => {
              e.stopPropagation();
              startEdit();
            },
            onMouseenter: (e) => {
              e.currentTarget.style.background = "rgba(0,212,255,.3)";
              e.currentTarget.style.boxShadow = "0 0 12px rgba(0,212,255,.55)";
            },
            onMouseleave: (e) => {
              e.currentTarget.style.background = "rgba(0,212,255,.12)";
              e.currentTarget.style.boxShadow = "none";
            },
          },
          [pencilIcon()]
        );

      return () =>
        h(
          "div",
          {
            style: {
              ...CARD_BASE,
              width: options.cardWidth + "px",
              height: options.cardHeight ? options.cardHeight + "px" : "auto",
            },
          },
          [
            h("div", { style: TOP_BAR_STYLE }),
            state.editing ? renderEditor() : editButton(),
            state.editing ? null : renderView(),
          ].filter(Boolean)
        );
    },
  });
  app.mount(cardEl);
  cardWrap.appendChild(cardEl);
  container.appendChild(cardWrap);

  // 悬浮显示 / 移出延迟隐藏（编辑中常显）
  container.onmouseenter = () => {
    showCard();
  };
  container.onmouseleave = () => {
    if (state.editing || pinned) return;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      cardWrap.style.display = "none";
    }, 5000);
  };

  const label = new CSS2DObject(container);
  label.center.set(0.5, 0.5);
  root.add(label);

  // 响应式配置直接挂在根对象上，供面板 / 脚本修改
  root.INFO_CONFIG = options;

  // 面板按钮：切换卡片常显，便于编辑时预览内容
  Object.defineProperty(root, "previewCard", {
    value: () => {
      pinned = !pinned;
      if (pinned) showCard();
      else hideCard();
    },
    enumerable: false,
    configurable: true,
  });

  // 面板按钮：直接以编辑态打开卡片
  Object.defineProperty(root, "editCard", {
    value: () => {
      pinned = true;
      startEdit();
    },
    enumerable: false,
    configurable: true,
  });

  // 组件从场景移除时释放 Vue 实例
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    clearTimeout(hideTimer);
    try {
      app.unmount();
    } catch (error) {
      /* 忽略重复卸载 */
    }
    root.remove(label);
  };
  root.addEventListener("removed", dispose);

  return root;
}

function setStorage(root, storage) {
  if (!root.INFO_CONFIG || !storage) return;
  const cfg = { ...storage, ...((storage && storage.INFO_CONFIG) ?? {}) };
  const options = root.INFO_CONFIG;

  if (cfg.title !== undefined) options.title = cfg.title ?? "";
  if (cfg.description !== undefined) options.description = cfg.description ?? "";
  if (cfg.mediaUrl !== undefined) {
    const nextUrl = cfg.mediaUrl ?? "";
    // 换素材时重置宽高比，等新的 onLoad / onLoadedmetadata 重新计算
    if (nextUrl !== options.mediaUrl) options.mediaAspect = 0;
    options.mediaUrl = nextUrl;
  }
  if (cfg.mediaType !== undefined) {
    const nextType = cfg.mediaType === "video" ? "video" : "image";
    if (nextType !== options.mediaType) options.mediaAspect = 0;
    options.mediaType = nextType;
  }
  if (cfg.cardWidth !== undefined) options.cardWidth = Number(cfg.cardWidth) || initParams.cardWidth;
  if (cfg.cardHeight !== undefined) options.cardHeight = Number(cfg.cardHeight) || 0;
  if (cfg.mediaAspect !== undefined) options.mediaAspect = Number(cfg.mediaAspect) || 0;
}

function getStorage(root) {
  const options = root.INFO_CONFIG ?? {};
  return {
    INFO_CONFIG: {
      title: options.title ?? "",
      description: options.description ?? "",
      mediaUrl: options.mediaUrl ?? "",
      mediaType: options.mediaType ?? "video",
      cardWidth: Number(options.cardWidth) || initParams.cardWidth,
      cardHeight: Number(options.cardHeight) || 0,
      mediaAspect: Number(options.mediaAspect) || 0,
    },
  };
}

export default {
  id: "hotspot",
  name: "热点信息",
  description: "CSS2D 悬浮热点卡片：脉冲热点 + 折线引出 + Vue 渲染卡片，右上角可内联编辑标题/描述/媒体",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
};
