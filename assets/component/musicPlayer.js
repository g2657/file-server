import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";

const STYLE_ID = "music-player-widget-style";
const DEFAULT_AUDIO_URL =
  "https://z2586300277.github.io/3d-file-server/files/audio/Avicii-WeBurn.mp3";
const FFT_SIZE = 4096;

// Simplex 4D Noise by Ian McEwan, Ashima Arts —— 与原示例完全一致，材质与深度材质共用
const NOISE_FUNCTIONS = `
  vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
  float permute(float x){return floor(mod(((x*34.0)+1.0)*x, 289.0));}
  vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
  float taylorInvSqrt(float r){return 1.79284291400159 - 0.85373472095314 * r;}

  vec4 grad4(float j, vec4 ip)
  {
    const vec4 ones = vec4(1.0, 1.0, 1.0, -1.0);
    vec4 p,s;

    p.xyz = floor( fract (vec3(j) * ip.xyz) * 7.0) * ip.z - 1.0;
    p.w = 1.5 - dot(abs(p.xyz), ones.xyz);
    s = vec4(lessThan(p, vec4(0.0)));
    p.xyz = p.xyz + (s.xyz*2.0 - 1.0) * s.www;

    return p;
  }

  float simplexNoise4d(vec4 v)
  {
    const vec2  C = vec2( 0.138196601125010504,
                          0.309016994374947451);
    vec4 i  = floor(v + dot(v, C.yyyy) );
    vec4 x0 = v -   i + dot(i, C.xxxx);

    vec4 i0;

    vec3 isX = step( x0.yzw, x0.xxx );
    vec3 isYZ = step( x0.zww, x0.yyz );
    i0.x = isX.x + isX.y + isX.z;
    i0.yzw = 1.0 - isX;

    i0.y += isYZ.x + isYZ.y;
    i0.zw += 1.0 - isYZ.xy;

    i0.z += isYZ.z;
    i0.w += 1.0 - isYZ.z;

    vec4 i3 = clamp( i0, 0.0, 1.0 );
    vec4 i2 = clamp( i0-1.0, 0.0, 1.0 );
    vec4 i1 = clamp( i0-2.0, 0.0, 1.0 );

    vec4 x1 = x0 - i1 + 1.0 * C.xxxx;
    vec4 x2 = x0 - i2 + 2.0 * C.xxxx;
    vec4 x3 = x0 - i3 + 3.0 * C.xxxx;
    vec4 x4 = x0 - 1.0 + 4.0 * C.xxxx;

    i = mod(i, 289.0);
    float j0 = permute( permute( permute( permute(i.w) + i.z) + i.y) + i.x);
    vec4 j1 = permute( permute( permute( permute (
               i.w + vec4(i1.w, i2.w, i3.w, 1.0 ))
             + i.z + vec4(i1.z, i2.z, i3.z, 1.0 ))
             + i.y + vec4(i1.y, i2.y, i3.y, 1.0 ))
             + i.x + vec4(i1.x, i2.x, i3.x, 1.0 ));

    vec4 ip = vec4(1.0/294.0, 1.0/49.0, 1.0/7.0, 0.0) ;

    vec4 p0 = grad4(j0,   ip);
    vec4 p1 = grad4(j1.x, ip);
    vec4 p2 = grad4(j1.y, ip);
    vec4 p3 = grad4(j1.z, ip);
    vec4 p4 = grad4(j1.w, ip);

    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;
    p4 *= taylorInvSqrt(dot(p4,p4));

    vec3 m0 = max(0.6 - vec3(dot(x0,x0), dot(x1,x1), dot(x2,x2)), 0.0);
    vec2 m1 = max(0.6 - vec2(dot(x3,x3), dot(x4,x4)            ), 0.0);
    m0 = m0 * m0;
    m1 = m1 * m1;
    return 49.0 * ( dot(m0*m0, vec3( dot( p0, x0 ), dot( p1, x1 ), dot( p2, x2 )))
                 + dot(m1*m1, vec2( dot( p3, x3 ), dot( p4, x4 ) ) ) ) ;
  }
`;

function ensureStyle() {
  if (typeof document === "undefined") return;
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    @keyframes mpPulse {
      0% { transform: scale(1); opacity: 0.55; }
      70% { transform: scale(1.55); opacity: 0; }
      100% { transform: scale(1.55); opacity: 0; }
    }
    .mp-chip {
      display: flex;
      align-items: center;
      gap: 11px;
      padding: 8px 15px 8px 8px;
      border-radius: 999px;
      background: linear-gradient(135deg, rgba(12, 24, 44, 0.92), rgba(6, 14, 26, 0.88));
      border: 1px solid rgba(120, 200, 255, 0.34);
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45), inset 0 0 20px rgba(70, 150, 255, 0.12);
      backdrop-filter: blur(8px);
      color: #dff1ff;
      font-family: -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
      pointer-events: auto;
      cursor: pointer;
      user-select: none;
      transition: transform 0.18s ease, box-shadow 0.25s ease, border-color 0.25s ease;
    }
    .mp-chip:hover {
      transform: translateY(-1px);
      border-color: rgba(140, 215, 255, 0.6);
      box-shadow: 0 14px 34px rgba(0, 0, 0, 0.5), 0 0 22px rgba(80, 170, 255, 0.35);
    }
    .mp-chip.is-playing {
      border-color: rgba(140, 255, 220, 0.55);
      box-shadow: 0 14px 34px rgba(0, 0, 0, 0.5), 0 0 26px rgba(90, 240, 200, 0.35);
    }
    .mp-play {
      position: relative;
      width: 38px;
      height: 38px;
      border-radius: 50%;
      background: radial-gradient(circle at 32% 28%, #9ee9ff, #3b8dff 62%, #1d55c9);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 0 16px rgba(80, 170, 255, 0.6);
      flex: 0 0 auto;
    }
    .mp-chip.is-playing .mp-play {
      background: radial-gradient(circle at 32% 28%, #b6ffe6, #23d3a5 62%, #0f8f74);
      box-shadow: 0 0 18px rgba(60, 230, 180, 0.6);
    }
    .mp-play svg { width: 15px; height: 15px; fill: #04101f; display: block; }
    .mp-ring {
      position: absolute;
      inset: -3px;
      border-radius: 50%;
      border: 1px solid rgba(120, 200, 255, 0.6);
      animation: mpPulse 1.9s ease-out infinite;
    }
    .mp-title { font-size: 12.5px; font-weight: 700; letter-spacing: 0.4px; line-height: 1.1; }
    .mp-sub { font-size: 10.5px; opacity: 0.62; margin-top: 3px; }
    .mp-bars { display: flex; align-items: flex-end; gap: 2.5px; height: 18px; margin-left: 2px; }
    .mp-bars span {
      width: 3px;
      height: 100%;
      border-radius: 2px;
      background: linear-gradient(180deg, #8ff3ff, #3b8dff);
      transform: scaleY(0.15);
      transform-origin: bottom;
      transition: transform 0.07s linear;
    }
  `;

  document.head.appendChild(style);
}

const initParams = {
  radius: 2.5,
  detail: 50,
  gain: 1,
  opacity: 1,
  brightness: 1,
  saturation: 1,
  hueShift: 0,
  rimStrength: 0,
  audioUrl: DEFAULT_AUDIO_URL,
  title: "Avicii - We Burn",
};

const meta = {
  init: [
    { key: "radius", type: "number", label: "初始半径", min: 0.5, max: 20, step: 0.1 },
    { key: "detail", type: "number", label: "初始细分", min: 4, max: 90, step: 1 },
    { key: "audioUrl", type: "string", label: "音频地址" },
  ],
  props: [
    { key: "userData.radius", type: "number", label: "半径", min: 0.5, max: 20, step: 0.1 },
    { key: "userData.detail", type: "number", label: "细分", min: 4, max: 90, step: 1 },
    { key: "userData.opacity", type: "number", label: "不透明度", min: 0.05, max: 1, step: 0.01 },
    { key: "userData.brightness", type: "number", label: "亮度", min: 0, max: 3, step: 0.01 },
    { key: "userData.saturation", type: "number", label: "饱和度", min: 0, max: 2, step: 0.01 },
    { key: "userData.hueShift", type: "number", label: "色相偏移", min: 0, max: 1, step: 0.01 },
    { key: "userData.tint", type: "color", label: "色调" },
    { key: "userData.rimStrength", type: "number", label: "边缘光强度", min: 0, max: 3, step: 0.01 },
    { key: "userData.rimColor", type: "color", label: "边缘光颜色" },
    { key: "userData.gain", type: "number", label: "音频强度倍数", min: 0, max: 5, step: 0.05 },
    { key: "userData.title", type: "string", label: "显示标题" },
    { key: "userData.audioUrl", type: "string", label: "音频地址" },
  ],
};

function create(storage) {
  ensureStyle();

  const params = { ...initParams, ...(storage ?? {}), ...(storage?.initParams ?? {}) };

  const root = new THREE.Group();
  root.name = "MusicPlayer";

  const uniforms = {
    uTime: { value: 0 },
    uStrength: { value: 0 },
    uOpacity: { value: 1 },
    uBrightness: { value: 1 },
    uSaturation: { value: 1 },
    uHueShift: { value: 0 },
    uRimStrength: { value: 0 },
    uTint: { value: new THREE.Color().setRGB(1, 1, 1, THREE.LinearSRGBColorSpace) },
    uRimColor: { value: new THREE.Color().setRGB(0.5, 0.8, 1.0, THREE.LinearSRGBColorSpace) },
  };

  const material = new THREE.MeshStandardMaterial();
  material.roughness = 0.7;

  const depthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
  });

  const patchVertex = (shader, anchor) => {
    // 关键：所有自定义 uniform 都必须挂到 shader.uniforms，否则 GLSL 里取到 0
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      `
              #include <common>
              attribute float aOffset;
              varying vec2 vUv;
              uniform float uTime;
              uniform float uStrength;
              ${NOISE_FUNCTIONS}
          `,
    );
    shader.vertexShader = shader.vertexShader.replace(
      `#include <${anchor}>`,
      `#include <${anchor}>
            vec3 newPos = position;
            float strength = uStrength;
            newPos += normal * simplexNoise4d(vec4(position, uTime)) * strength;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(newPos, 1.0);
          `,
    );
  };

  material.onBeforeCompile = (shader) => {
    patchVertex(shader, "fog_vertex");

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <common>",
      `#include <common>
          uniform float uTime;
          uniform float uStrength;
          uniform float uOpacity;
          uniform float uBrightness;
          uniform float uSaturation;
          uniform float uHueShift;
          uniform float uRimStrength;
          uniform vec3 uTint;
          uniform vec3 uRimColor;
        `,
    );

    // 基于原示例的 vNormal 彩虹做美化
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `#include <opaque_fragment>
          vec3 nrm = normalize(vNormal);

          // 法线映射到 0~1，补全原实现被截断的负半部分，得到完整彩虹
          vec3 rainbow = nrm * 0.5 + 0.5;

          // 色相旋转
          vec3 hueAxis = vec3(0.57735);
          float angle = uHueShift * 6.2831853;
          float ca = cos(angle);
          float sa = sin(angle);
          rainbow = rainbow * ca + cross(hueAxis, rainbow) * sa + hueAxis * dot(hueAxis, rainbow) * (1.0 - ca);

          // 饱和度
          float luma = dot(rainbow, vec3(0.299, 0.587, 0.114));
          rainbow = mix(vec3(luma), rainbow, uSaturation);

          // 亮度 + 色调
          rainbow *= uBrightness * uTint;

          // 菲涅尔边缘光
          float fres = pow(1.0 - abs(dot(nrm, normalize(vViewPosition))), 2.2);
          rainbow += uRimColor * fres * uRimStrength;

          // 音频轻微提亮
          rainbow += uStrength * 0.06;

          gl_FragColor = vec4(rainbow, uOpacity);
        `,
    );
  };

  depthMaterial.onBeforeCompile = (shader) => {
    patchVertex(shader, "clipping_planes_vertex");
  };

  const mesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(params.radius, Math.round(params.detail)),
    material,
  );
  mesh.customDepthMaterial = depthMaterial;
  mesh.castShadow = true;
  root.add(mesh);

  // ---------- CSS2D 播放器 UI ----------
  const container = document.createElement("div");
  container.className = "mp-chip";
  container.innerHTML = `
    <div class="mp-play">
      <div class="mp-ring"></div>
      <svg class="mp-icon-play" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
      <svg class="mp-icon-pause" viewBox="0 0 24 24" style="display:none"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>
    </div>
    <div>
      <div class="mp-title"></div>
      <div class="mp-sub">点击播放</div>
    </div>
    <div class="mp-bars">
      <span></span><span></span><span></span><span></span>
    </div>
  `;

  const iconPlay = container.querySelector(".mp-icon-play");
  const iconPause = container.querySelector(".mp-icon-pause");
  const titleEl = container.querySelector(".mp-title");
  const subEl = container.querySelector(".mp-sub");
  const bars = Array.from(container.querySelectorAll(".mp-bars span"));

  titleEl.textContent = params.title;

  const label = new CSS2DObject(container);
  label.position.set(0, params.radius + 1.2, 0);
  mesh.add(label);

  const state = {
    time: 0,
    playing: false,
    listener: null,
    audio: null,
    analyser: null,
    mediaElement: null,
  };

  const syncUI = () => {
    iconPlay.style.display = state.playing ? "none" : "block";
    iconPause.style.display = state.playing ? "block" : "none";
    subEl.textContent = state.playing ? "正在播放" : "点击播放";
    container.classList.toggle("is-playing", state.playing);
  };

  const play = () => {
    try {
      if (!state.listener) {
        state.listener = new THREE.AudioListener();
        root.add(state.listener);
        const audio = new THREE.Audio(state.listener);
        const mediaElement = new Audio(params.audioUrl);
        // 跨域资源必须用 anonymous，否则 MediaElementSource 会被静音
        mediaElement.crossOrigin = "anonymous";
        mediaElement.loop = true;
        audio.setMediaElementSource(mediaElement);
        state.audio = audio;
        state.mediaElement = mediaElement;
        state.analyser = new THREE.AudioAnalyser(audio, FFT_SIZE);
      }
      state.listener.context.resume?.();
      const promise = state.mediaElement.play();
      if (promise?.catch) promise.catch(() => {});
      state.playing = true;
    } catch (error) {
      state.playing = false;
    }
    syncUI();
  };

  const pause = () => {
    state.mediaElement?.pause?.();
    state.playing = false;
    uniforms.uStrength.value = 0;
    syncUI();
  };

  const toggle = () => {
    if (state.playing) pause();
    else play();
  };

  container.addEventListener("click", (event) => {
    event.stopPropagation();
    toggle();
  });
  container.addEventListener("dblclick", (event) => {
    event.stopPropagation();
  });

  syncUI();

  root.userData.mesh = mesh;
  root.userData.material = material;
  root.userData.uniforms = uniforms;
  root.userData.params = params;
  root.userData.state = state;
  root.userData.bars = bars;

  const rebuildGeometry = () => {
    const previous = mesh.geometry;
    mesh.geometry = new THREE.IcosahedronGeometry(params.radius, Math.round(params.detail));
    label.position.set(0, params.radius + 1.2, 0);
    if (previous && typeof previous.dispose === "function") previous.dispose();
  };

  const defineNumber = (key, uniformName, min, max) => {
    Object.defineProperty(root.userData, key, {
      enumerable: true,
      configurable: true,
      get() {
        return uniforms[uniformName].value;
      },
      set(value) {
        const num = Number(value);
        if (!Number.isFinite(num)) return;
        uniforms[uniformName].value = Math.min(max, Math.max(min, num));
      },
    });
  };

  const defineColor = (key, uniformName) => {
    Object.defineProperty(root.userData, key, {
      enumerable: true,
      configurable: true,
      get() {
        return uniforms[uniformName].value;
      },
      set(value) {
        if (value === undefined || value === null) return;
        uniforms[uniformName].value.set(value);
      },
    });
  };

  Object.defineProperty(root.userData, "radius", {
    enumerable: true,
    configurable: true,
    get() {
      return params.radius;
    },
    set(value) {
      const num = Number(value);
      if (!Number.isFinite(num) || num <= 0 || num === params.radius) return;
      params.radius = num;
      rebuildGeometry();
    },
  });

  Object.defineProperty(root.userData, "detail", {
    enumerable: true,
    configurable: true,
    get() {
      return params.detail;
    },
    set(value) {
      const num = Math.round(Number(value));
      if (!Number.isFinite(num) || num < 1 || num === params.detail) return;
      params.detail = Math.min(90, num);
      rebuildGeometry();
    },
  });

  // 不透明度：小于 1 时自动切到透明 + 双面 + 不写深度，形成玻璃球效果
  Object.defineProperty(root.userData, "opacity", {
    enumerable: true,
    configurable: true,
    get() {
      return uniforms.uOpacity.value;
    },
    set(value) {
      const num = Number(value);
      if (!Number.isFinite(num)) return;
      const clamped = Math.min(1, Math.max(0.05, num));
      uniforms.uOpacity.value = clamped;
      params.opacity = clamped;
      const solid = clamped > 0.995;
      material.transparent = !solid;
      material.depthWrite = solid;
      material.side = solid ? THREE.FrontSide : THREE.DoubleSide;
      material.opacity = clamped;
      material.needsUpdate = true;
    },
  });

  defineNumber("brightness", "uBrightness", 0, 3);
  defineNumber("saturation", "uSaturation", 0, 2);
  defineNumber("hueShift", "uHueShift", 0, 1);
  defineNumber("rimStrength", "uRimStrength", 0, 3);
  defineColor("tint", "uTint");
  defineColor("rimColor", "uRimColor");

  Object.defineProperty(root.userData, "gain", {
    enumerable: true,
    configurable: true,
    get() {
      return params.gain;
    },
    set(value) {
      const num = Number(value);
      if (Number.isFinite(num) && num >= 0) params.gain = num;
    },
  });

  Object.defineProperty(root.userData, "title", {
    enumerable: true,
    configurable: true,
    get() {
      return params.title;
    },
    set(value) {
      if (value === undefined || value === null) return;
      params.title = String(value);
      titleEl.textContent = params.title;
    },
  });

  Object.defineProperty(root.userData, "audioUrl", {
    enumerable: true,
    configurable: true,
    get() {
      return params.audioUrl;
    },
    set(value) {
      if (value === undefined || value === null) return;
      params.audioUrl = String(value);
      if (state.mediaElement) {
        state.mediaElement.pause();
        state.mediaElement.src = params.audioUrl;
      }
    },
  });

  // 应用初始值（统一走 setter，保证材质状态与 uniform 一致）
  root.userData.brightness = Number(params.brightness) || 0;
  root.userData.saturation = params.saturation ?? 1;
  root.userData.hueShift = Number(params.hueShift) || 0;
  root.userData.rimStrength = Number(params.rimStrength) || 0;
  if (params.tint !== undefined && params.tint !== null) root.userData.tint = params.tint;
  if (params.rimColor !== undefined && params.rimColor !== null) root.userData.rimColor = params.rimColor;
  root.userData.opacity = Number(params.opacity) || 1;

  root.userData.dispose = () => {
    pause();
    if (state.mediaElement) {
      state.mediaElement.removeAttribute?.("src");
      state.mediaElement.load?.();
    }
    mesh.geometry.dispose();
    material.dispose();
    depthMaterial.dispose();
  };

  return root;
}

function setStorage(root, storage) {
  if (!storage) return;
  if (storage.radius !== undefined) root.userData.radius = storage.radius;
  if (storage.detail !== undefined) root.userData.detail = storage.detail;
  if (storage.opacity !== undefined) root.userData.opacity = storage.opacity;
  if (storage.brightness !== undefined) root.userData.brightness = storage.brightness;
  if (storage.saturation !== undefined) root.userData.saturation = storage.saturation;
  if (storage.hueShift !== undefined) root.userData.hueShift = storage.hueShift;
  if (storage.tint !== undefined) root.userData.tint = storage.tint;
  if (storage.rimStrength !== undefined) root.userData.rimStrength = storage.rimStrength;
  if (storage.rimColor !== undefined) root.userData.rimColor = storage.rimColor;
  if (storage.gain !== undefined) root.userData.gain = storage.gain;
  if (storage.title !== undefined) root.userData.title = storage.title;
  if (storage.audioUrl !== undefined) root.userData.audioUrl = storage.audioUrl;
}

function getStorage(root) {
  const { params, uniforms } = root.userData;
  return {
    radius: params.radius,
    detail: params.detail,
    opacity: uniforms.uOpacity.value,
    brightness: uniforms.uBrightness.value,
    saturation: uniforms.uSaturation.value,
    hueShift: uniforms.uHueShift.value,
    tint: uniforms.uTint.value.getHex(),
    rimStrength: uniforms.uRimStrength.value,
    rimColor: uniforms.uRimColor.value.getHex(),
    gain: params.gain,
    title: params.title,
    audioUrl: params.audioUrl,
  };
}

function update(root, delta, elapsed) {
  const { uniforms, state, bars, params } = root.userData;
  if (!uniforms || !state) return;

  const step = Math.min(Math.max(delta ?? 0, 0), 0.1);
  state.time = Number.isFinite(elapsed) ? elapsed : state.time + step;
  uniforms.uTime.value = state.time;

  // 音频频谱 -> 噪声位移强度（与原示例同一套换算）
  let level = 0;
  const analyser = state.analyser;
  if (state.playing && analyser?.getFrequencyData) {
    const data = analyser.getFrequencyData();
    if (data) {
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i];
      sum /= data.length * 25.5;
      level = sum * (params?.gain ?? 1);
    }
  }
  uniforms.uStrength.value = level;

  // 音量条
  if (bars?.length) {
    const v = Math.min(1, level * 0.9);
    for (let i = 0; i < bars.length; i++) {
      const wobble = 0.65 + 0.35 * Math.sin(state.time * 7 + i * 1.7);
      const scale = Math.max(0.15, Math.min(1, 0.15 + v * wobble));
      bars[i].style.transform = `scaleY(${scale})`;
    }
  }
}

export default {
  id: "musicPlayer",
  name: "音乐播放器",
  description: "音频驱动噪声球体（Simplex 4D 位移 + vNormal 彩虹渲染 + 深度材质同步阴影），支持不透明度/亮度/饱和度/色相/色调/边缘光调节",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
  update,
};
