import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import * as echarts from "echarts";

const initParams = {
  width: 300,
  height: 240,
  interactive: false,
};

const meta = {
  init: [
    { key: "width", type: "number", label: "初始宽度(px)", min: 120, max: 1200, step: 10 },
    { key: "height", type: "number", label: "初始高度(px)", min: 120, max: 1200, step: 10 },
    { key: "interactive", type: "boolean", label: "初始允许鼠标交互" },
  ],
  props: [
    { key: "userData.width", type: "number", label: "宽度(px)", min: 120, max: 1200, step: 10 },
    { key: "userData.height", type: "number", label: "高度(px)", min: 120, max: 1200, step: 10 },
    { key: "userData.interactive", type: "boolean", label: "允许鼠标交互" },
  ],
};

function buildOption() {
  return {
    backgroundColor: "transparent",
    color: ["#67F9D8", "#FFE434", "#56A3F1"],
    tooltip: {
      show: false,
    },
    legend: {
      top: "5%",
      left: "center",
      textStyle: {
        color: "rgba(255, 255, 255, 0.8)",
      },
    },
    radar: {
      indicator: [
        { name: "销售", max: 10000 },
        { name: "管理", max: 10000 },
        { name: "信息技术", max: 10000 },
        { name: "客服", max: 10000 },
        { name: "研发", max: 10000 },
        { name: "市场", max: 10000 },
      ],
      shape: "circle",
      splitNumber: 5,
      axisName: {
        color: "rgba(255, 255, 255, 0.8)",
      },
      splitLine: {
        lineStyle: {
          color: [
            "rgba(255, 255, 255, 0.1)",
            "rgba(255, 255, 255, 0.2)",
            "rgba(255, 255, 255, 0.3)",
            "rgba(255, 255, 255, 0.4)",
            "rgba(255, 255, 255, 0.5)",
            "rgba(255, 255, 255, 0.6)",
          ].reverse(),
        },
      },
      splitArea: {
        show: false,
      },
      axisLine: {
        lineStyle: {
          color: "rgba(255, 255, 255, 0.5)",
        },
      },
    },
    series: [
      {
        name: "预算分配",
        type: "radar",
        emphasis: {
          lineStyle: {
            width: 4,
          },
        },
        data: [
          {
            value: [4200, 3000, 8000, 3500, 5000, 7000],
            name: "预算分配",
            areaStyle: {
              color: new echarts.graphic.RadialGradient(0.1, 0.6, 1, [
                {
                  color: "rgba(103, 249, 216, 0.6)",
                  offset: 0,
                },
                {
                  color: "rgba(103, 249, 216, 0.1)",
                  offset: 1,
                },
              ]),
            },
          },
          {
            value: [5000, 7000, 4000, 6000, 3000, 8000],
            name: "实际开销",
            areaStyle: {
              color: new echarts.graphic.RadialGradient(0.1, 0.6, 1, [
                {
                  color: "rgba(255, 228, 52, 0.6)",
                  offset: 0,
                },
                {
                  color: "rgba(255, 228, 52, 0.1)",
                  offset: 1,
                },
              ]),
            },
          },
        ],
      },
    ],
  };
}

function create(storage) {
  const params = { ...initParams, ...(storage ?? {}), ...(storage?.initParams ?? {}) };

  const container = document.createElement("div");
  container.style.width = `${params.width}px`;
  container.style.height = `${params.height}px`;
  // 默认不拦截鼠标，避免挡住场景拾取；需要 legend/交互时打开
  container.style.pointerEvents = params.interactive ? "auto" : "none";

  const chart = echarts.init(container);
  chart.setOption(buildOption());

  const object = new CSS2DObject(container);
  object.name = "RadarChart";

  object.userData.container = container;
  object.userData.chart = chart;
  object.userData.params = params;
  object.userData.lastSize = { w: 0, h: 0 };

  // CSS2D 元素挂到页面后才会有真实尺寸，初始化后补几次 resize
  const refreshSize = () => {
    if (!chart || chart.isDisposed?.()) return;
    chart.resize();
  };
  requestAnimationFrame(refreshSize);
  setTimeout(refreshSize, 120);
  setTimeout(refreshSize, 400);

  // 供宿主在移除组件时清理
  object.userData.dispose = () => {
    if (chart && !chart.isDisposed?.()) chart.dispose();
  };

  Object.defineProperty(object.userData, "width", {
    enumerable: true,
    configurable: true,
    get() {
      return params.width;
    },
    set(value) {
      const num = Number(value);
      if (!Number.isFinite(num) || num <= 0) return;
      params.width = num;
      container.style.width = `${num}px`;
      chart.resize();
    },
  });

  Object.defineProperty(object.userData, "height", {
    enumerable: true,
    configurable: true,
    get() {
      return params.height;
    },
    set(value) {
      const num = Number(value);
      if (!Number.isFinite(num) || num <= 0) return;
      params.height = num;
      container.style.height = `${num}px`;
      chart.resize();
    },
  });

  Object.defineProperty(object.userData, "interactive", {
    enumerable: true,
    configurable: true,
    get() {
      return params.interactive;
    },
    set(value) {
      params.interactive = !!value;
      container.style.pointerEvents = params.interactive ? "auto" : "none";
    },
  });

  return object;
}

function setStorage(root, storage) {
  if (!storage) return;
  if (storage.width !== undefined) root.userData.width = storage.width;
  if (storage.height !== undefined) root.userData.height = storage.height;
  if (storage.interactive !== undefined) root.userData.interactive = storage.interactive;
}

function getStorage(root) {
  const { params } = root.userData;
  return {
    width: params.width,
    height: params.height,
    interactive: params.interactive,
  };
}

function update(root) {
  const { chart, container, lastSize } = root.userData;
  if (!chart || !container || chart.isDisposed?.()) return;
  const w = container.clientWidth;
  const h = container.clientHeight;
  if (w > 0 && h > 0 && (w !== lastSize.w || h !== lastSize.h)) {
    lastSize.w = w;
    lastSize.h = h;
    chart.resize();
  }
}

export default {
  id: "radarChart",
  name: "雷达图",
  description: "CSS2D + ECharts 雷达图标签，配置与原示例一致；默认不拦截鼠标以避免影响编辑器拾取",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
  update,
};
