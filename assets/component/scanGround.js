import * as THREE from "three";

const initParams = {
  texUrl: "https://z2586300277.github.io/3d-file-server/images/channels/wave.png",
  planeSize: 2,
  displayScale: 20, // 几何仍是 2×2，整体放大显示（着色器波纹按局部坐标计算，放大网格才能等比放大扫描范围）
  speed: 0.6, // 原实现每帧 uTime += 0.01，60fps 约合每秒 0.6
};

const meta = {
  init: [
    { key: "texUrl", type: "string", label: "波纹贴图URL" },
    { key: "planeSize", type: "number", label: "地面尺寸", min: 1, max: 200, step: 1 },
    { key: "displayScale", type: "number", label: "显示缩放", min: 1, max: 100, step: 1 },
  ],
  props: [
    { key: "userData.scanColor", type: "color", label: "扫描主色" },
    { key: "userData.scanColorDark", type: "color", label: "扫描暗部色" },
    { key: "userData.displayScale", type: "number", label: "显示缩放", min: 1, max: 200, step: 1 },
    { key: "userData.speed", type: "number", label: "扫描速度", min: 0, max: 5, step: 0.01 },
    { key: "reloadTexture", type: "function", label: "重新加载贴图" },
  ],
};

const VERTEX_SHADER = `
        varying vec2 vUv;
        varying vec3 vPosition;
        void main() {
            vUv = uv;
            vPosition = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `;

const FRAGMENT_SHADER = `
        #define uScanOrigin vec3(0.0, 0.0, 0.0)
        #define uScanWaveRatio1 3.2
        #define uScanWaveRatio2 2.8

        uniform float uTime;
        uniform sampler2D uScanTex;
        uniform vec3 uScanColor;
        uniform vec3 uScanColorDark;
        
        varying vec2 vUv;
        varying vec3 vPosition;

        float circleWave(vec3 p, vec3 origin, float distRatio) {
            float t = uTime;
            float dist = distance(p, origin) * distRatio;
            float radialMove = fract(dist - t);
            float fadeOutMask = 1.0 - smoothstep(1.0, 3.0, dist);
            radialMove *= fadeOutMask;
            float cutInitialMask = 1.0 - step(t, dist);
            return radialMove * cutInitialMask;
        }

        vec3 getScanColor(vec3 worldPos, vec2 uv, vec3 col) {
            // 纹理采样
            float scanMask = texture2D(uScanTex, uv).r;
            
            // 波浪效果
            float cw = circleWave(worldPos, uScanOrigin, uScanWaveRatio1);
            float cw2 = circleWave(worldPos, uScanOrigin, uScanWaveRatio2);
            
            // 扫描遮罩
            float mask1 = smoothstep(0.3, 0.0, 1.0 - cw);
            mask1 *= (1.0 + scanMask * 0.7);
            
            float mask2 = smoothstep(0.07, 0.0, 1.0 - cw2) * 0.8;
            mask1 += mask2;
            
            float mask3 = smoothstep(0.09, 0.0, 1.0 - cw) * 1.5;
            mask1 += mask3;

            // 颜色混合
            vec3 scanCol = mix(uScanColorDark, uScanColor, mask1);
            return scanCol * mask1; // 只返回扫描区域的颜色
        }

        void main() {
            vec3 col = vec3(0.0);
            col = getScanColor(vPosition, vUv * 10.0, col);
            
            // 计算alpha通道
            float alpha = length(col);  // 根据颜色强度计算透明度
            
            gl_FragColor = vec4(col, alpha);
        }
    `;

function loadTexture(url) {
  const texture = new THREE.TextureLoader().load(url);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function toHex(value, fallback) {
  if (value && typeof value === "object") {
    return new THREE.Color(value.r ?? 0, value.g ?? 0, value.b ?? 0).getHex();
  }
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") return new THREE.Color(value).getHex();
  return fallback;
}

function create(storage) {
  const init = { ...initParams, ...((storage && storage.initParams) ?? {}) };
  // 逐项取值：storage 顶层的 scale 是根节点三分量变换，不能拿来当显示缩放
  const texUrl = storage?.texUrl || init.texUrl || initParams.texUrl;
  const planeSize = Number(storage?.planeSize ?? init.planeSize) || initParams.planeSize;
  const displayScaleRaw = Number(storage?.displayScale ?? init.displayScale);
  const displayScale =
    Number.isFinite(displayScaleRaw) && displayScaleRaw > 0 ? displayScaleRaw : initParams.displayScale;
  const speedRaw = Number(storage?.speed ?? init.speed);
  const speed = Number.isFinite(speedRaw) ? speedRaw : initParams.speed;
  const scanColor = toHex(storage?.scanColor, 0x00ffff);
  const scanColorDark = toHex(storage?.scanColorDark, 0x0088ff);

  const root = new THREE.Group();
  root.name = "扫光地面";

  const texture = loadTexture(texUrl);

  // 材质：与原实现一致（DoubleSide / 透明 / 叠加混合）
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0.0 },
      uScanTex: { value: texture },
      uScanColor: { value: new THREE.Color(scanColor) },
      uScanColorDark: { value: new THREE.Color(scanColorDark) },
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
  });

  const geometry = new THREE.PlaneGeometry(planeSize, planeSize);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "扫光面";
  mesh.rotation.x = Math.PI / 2;
  // 放大网格而不是几何：着色器用局部坐标算波纹，等比缩放才能整体放大扫描范围
  mesh.scale.setScalar(displayScale);
  root.add(mesh);

  const state = {
    texUrl,
    planeSize,
    displayScale,
    uniforms: material.uniforms,
    material,
    mesh,
    time: 0,
  };
  Object.defineProperty(root.userData, "__scan", {
    value: state,
    enumerable: false,
    configurable: true,
  });

  // 面板属性代理：颜色面板写的是十六进制数字，这里同步到 uniform
  Object.defineProperty(root.userData, "scanColor", {
    enumerable: true,
    configurable: true,
    get() {
      return material.uniforms.uScanColor.value.getHex();
    },
    set(value) {
      material.uniforms.uScanColor.value.set(toHex(value, 0x00ffff));
    },
  });

  Object.defineProperty(root.userData, "scanColorDark", {
    enumerable: true,
    configurable: true,
    get() {
      return material.uniforms.uScanColorDark.value.getHex();
    },
    set(value) {
      material.uniforms.uScanColorDark.value.set(toHex(value, 0x0088ff));
    },
  });

  Object.defineProperty(root.userData, "displayScale", {
    enumerable: true,
    configurable: true,
    get() {
      return state.displayScale;
    },
    set(value) {
      const next = Number(value);
      if (!Number.isFinite(next) || next <= 0) return;
      state.displayScale = next;
      mesh.scale.setScalar(next);
    },
  });

  root.userData.speed = speed;

  // 面板按钮：按当前 URL 重新加载贴图
  Object.defineProperty(root, "reloadTexture", {
    value: () => {
      const oldTexture = material.uniforms.uScanTex.value;
      material.uniforms.uScanTex.value = loadTexture(state.texUrl);
      if (oldTexture && oldTexture.dispose) oldTexture.dispose();
    },
    enumerable: false,
    configurable: true,
  });

  return root;
}

function setStorage(root, storage) {
  const state = root.userData.__scan;
  if (!state || !storage) return;

  if (storage.scanColor !== undefined) {
    root.userData.scanColor = storage.scanColor;
  }
  if (storage.scanColorDark !== undefined) {
    root.userData.scanColorDark = storage.scanColorDark;
  }
  if (storage.displayScale !== undefined) {
    root.userData.displayScale = storage.displayScale;
  }
  if (storage.speed !== undefined) {
    const next = Number(storage.speed);
    root.userData.speed = Number.isFinite(next) ? next : initParams.speed;
  }
  if (storage.texUrl !== undefined && storage.texUrl !== state.texUrl) {
    state.texUrl = storage.texUrl || initParams.texUrl;
    root.reloadTexture();
  }
  if (storage.planeSize !== undefined) {
    const size = Number(storage.planeSize);
    if (Number.isFinite(size) && size > 0 && size !== state.planeSize) {
      state.planeSize = size;
      const oldGeometry = state.mesh.geometry;
      state.mesh.geometry = new THREE.PlaneGeometry(size, size);
      if (oldGeometry && oldGeometry.dispose) oldGeometry.dispose();
    }
  }
}

function getStorage(root) {
  const state = root.userData.__scan;
  return {
    scanColor: state ? state.uniforms.uScanColor.value.getHex() : 0x00ffff,
    scanColorDark: state ? state.uniforms.uScanColorDark.value.getHex() : 0x0088ff,
    displayScale: state ? state.displayScale : initParams.displayScale,
    speed: Number.isFinite(Number(root.userData.speed)) ? Number(root.userData.speed) : initParams.speed,
    texUrl: state ? state.texUrl : initParams.texUrl,
    planeSize: state ? state.planeSize : initParams.planeSize,
  };
}

function update(root, delta) {
  const state = root.userData.__scan;
  if (!state) return;

  const speed = Number(root.userData.speed);
  const step = Math.min(Number.isFinite(delta) ? delta : 0, 0.1);
  state.time += step * (Number.isFinite(speed) ? speed : initParams.speed);
  state.uniforms.uTime.value = state.time;
}

export default {
  id: "scanGround",
  name: "扫光地面",
  description: "着色器波纹扫光地面：环形波向外扩散，叠加混合的青色扫描光带，支持显示缩放",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
  update,
};
