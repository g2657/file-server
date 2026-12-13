import * as THREE from "three";

const initParams = {
  speed: 1,
};

const meta = {
  init: [
    { key: "speed", type: "number", label: "初始速度", min: 0, max: 5, step: 0.01 },
  ],
  props: [
    { key: "userData.speed", type: "number", label: "扩散速度", min: 0, max: 5, step: 0.01 },
    { key: "userData.density", type: "number", label: "波纹间距(密度)", min: 1, max: 24, step: 0.1 },
    { key: "userData.opacity", type: "number", label: "整体透明度", min: 0, max: 1, step: 0.01 },
    { key: "userData.tail", type: "number", label: "拖尾强度", min: 0, max: 1, step: 0.01 },
    { key: "userData.ridgeWidth", type: "number", label: "波脊宽度", min: 0.01, max: 0.5, step: 0.005 },
    { key: "userData.ridgeBright", type: "number", label: "波脊亮度", min: 0, max: 2, step: 0.01 },
    { key: "userData.edgeFade", type: "number", label: "外缘渐隐", min: 0, max: 1, step: 0.01 },
    { key: "userData.color", type: "color", label: "主色" },
    { key: "userData.ridgeColor", type: "color", label: "波脊色" },
    { key: "userData.depthTest", type: "boolean", label: "深度测试（被场景遮挡）" },
  ],
};

function create(storage) {
  const params = { ...initParams, ...(storage ?? {}), ...(storage?.initParams ?? {}) };

  // 根节点只承载编辑器的变换，原始 rotation.x = PI/2 放在内部网格上
  const root = new THREE.Group();
  root.name = "WarningWave";

  // 用线性色值初始化，保证与原来的 vec3 常量完全一致
  const colorMain = new THREE.Color().setRGB(1.0, 0.06, 0.04, THREE.LinearSRGBColorSpace);
  const colorRidge = new THREE.Color().setRGB(1.0, 0.72, 0.62, THREE.LinearSRGBColorSpace);

  const geometry = new THREE.PlaneGeometry(10, 10, 10, 10);
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    // 深度修复：透明像素不写深度，避免把后面的物体切掉
    depthWrite: false,
    // 仍然参与深度比较，会被不透明物体正确遮挡
    depthTest: true,
    // 与地面共面时避免 z-fighting
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    uniforms: {
      uTime: { value: 0 },
      uDensity: { value: 6.0 },
      uOpacity: { value: 1.0 },
      uTail: { value: 0.30 },
      uRidgeWidth: { value: 0.095 },
      uRidgeBright: { value: 0.85 },
      uEdgeFade: { value: 0.35 },
      uColor: { value: colorMain },
      uRidgeColor: { value: colorRidge },
    },
    vertexShader: `
                            varying vec2 vUv;
                            void main() {
                                vUv = uv;
                                
                                gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
                            }
                        `,
    fragmentShader: `
                            varying vec2 vUv;
                            uniform float uTime;
                            uniform float uDensity;
                            uniform float uOpacity;
                            uniform float uTail;
                            uniform float uRidgeWidth;
                            uniform float uRidgeBright;
                            uniform float uEdgeFade;
                            uniform vec3 uColor;
                            uniform vec3 uRidgeColor;

                            void main(){
                                vec2 center = vec2(0.5,0.5);
                                float dis = distance(vUv,center);

                                // 圆形软边遮罩
                                float mask = 1.0 - smoothstep(0.470, 0.500, dis);
                                if(mask <= 0.0) discard;

                                // 波纹相位：间距由 uDensity 控制
                                float phase = fract(dis * uDensity - uTime);

                                // 拖尾 + 平滑波脊
                                float tail = phase * uTail;
                                float ridge = smoothstep(1.0 - uRidgeWidth, 0.995, phase);
                                float wave = tail + ridge * uRidgeBright;

                                // 外缘渐隐
                                wave *= 1.0 - smoothstep(0.300, 0.500, dis) * uEdgeFade;

                                // 波脊偏亮
                                vec3 color = mix(uColor, uRidgeColor, ridge * 0.85);

                                gl_FragColor = vec4(color, clamp(wave * mask, 0.0, 1.0) * uOpacity);
                            }
                        `,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = Math.PI / 2;
  root.add(mesh);

  const state = {
    time: 0,
    speed: Number.isFinite(Number(params.speed)) ? Number(params.speed) : initParams.speed,
  };
  root.userData.mesh = mesh;
  root.userData.state = state;

  const defineNumber = (key, uniformName, min, max) => {
    Object.defineProperty(root.userData, key, {
      enumerable: true,
      configurable: true,
      get() {
        return material.uniforms[uniformName].value;
      },
      set(value) {
        const num = Number(value);
        if (!Number.isFinite(num)) return;
        const clamped = Math.min(max, Math.max(min, num));
        material.uniforms[uniformName].value = clamped;
      },
    });
  };

  const defineColor = (key, uniformName) => {
    Object.defineProperty(root.userData, key, {
      enumerable: true,
      configurable: true,
      get() {
        return material.uniforms[uniformName].value;
      },
      set(value) {
        if (value !== undefined && value !== null) material.uniforms[uniformName].value.set(value);
      },
    });
  };

  Object.defineProperty(root.userData, "speed", {
    enumerable: true,
    configurable: true,
    get() {
      return state.speed;
    },
    set(value) {
      const num = Number(value);
      state.speed = Number.isFinite(num) && num >= 0 ? num : 1;
    },
  });

  defineNumber("density", "uDensity", 1, 24);
  defineNumber("opacity", "uOpacity", 0, 1);
  defineNumber("tail", "uTail", 0, 1);
  defineNumber("ridgeWidth", "uRidgeWidth", 0.01, 0.5);
  defineNumber("ridgeBright", "uRidgeBright", 0, 2);
  defineNumber("edgeFade", "uEdgeFade", 0, 1);
  defineColor("color", "uColor");
  defineColor("ridgeColor", "uRidgeColor");

  Object.defineProperty(root.userData, "depthTest", {
    enumerable: true,
    configurable: true,
    get() {
      return material.depthTest;
    },
    set(value) {
      material.depthTest = !!value;
    },
  });

  return root;
}

function setStorage(root, storage) {
  if (!storage) return;
  if (storage.speed !== undefined) root.userData.speed = storage.speed;
  if (storage.density !== undefined) root.userData.density = storage.density;
  if (storage.opacity !== undefined) root.userData.opacity = storage.opacity;
  if (storage.tail !== undefined) root.userData.tail = storage.tail;
  if (storage.ridgeWidth !== undefined) root.userData.ridgeWidth = storage.ridgeWidth;
  if (storage.ridgeBright !== undefined) root.userData.ridgeBright = storage.ridgeBright;
  if (storage.edgeFade !== undefined) root.userData.edgeFade = storage.edgeFade;
  if (storage.color !== undefined) root.userData.color = storage.color;
  if (storage.ridgeColor !== undefined) root.userData.ridgeColor = storage.ridgeColor;
  if (storage.depthTest !== undefined) root.userData.depthTest = storage.depthTest;
}

function getStorage(root) {
  const material = root.userData.mesh.material;
  return {
    speed: root.userData.state.speed,
    density: material.uniforms.uDensity.value,
    opacity: material.uniforms.uOpacity.value,
    tail: material.uniforms.uTail.value,
    ridgeWidth: material.uniforms.uRidgeWidth.value,
    ridgeBright: material.uniforms.uRidgeBright.value,
    edgeFade: material.uniforms.uEdgeFade.value,
    color: material.uniforms.uColor.value.getHex(),
    ridgeColor: material.uniforms.uRidgeColor.value.getHex(),
    depthTest: material.depthTest,
  };
}

function update(root) {
  const state = root.userData.state;
  const mesh = root.userData.mesh;
  if (!state || !mesh) return;
  // 与原示例一致：每帧累加 0.01
  state.time += 0.01 * state.speed;
  mesh.material.uniforms.uTime.value = state.time;
}

export default {
  id: "warningWave",
  name: "警告信息",
  description: "红色雷达波纹，间距/透明度/拖尾/波脊宽度与亮度/外缘渐隐/主色与波脊色全部可调；透明不写深度并参与深度测试",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
  update,
};
