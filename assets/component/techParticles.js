import * as THREE from "three";

// shader 内部硬编码 720.0，保持一致
const POINTS_PER_CIRCLE = 720;
const CIRCLE_TEXTURE_URL =
  "https://z2586300277.github.io/3d-file-server/images/texture/circle.png";
const NOISE_TEXTURE_URL =
  "https://z2586300277.github.io/3d-file-server/images/texture/noise.png";

const initParams = {
  radius: 8,
  ringGap: 0.2,
  circles: 5,
};

const meta = {
  init: [
    { key: "radius", type: "number", label: "初始半径", min: 1, max: 60, step: 0.1 },
    { key: "ringGap", type: "number", label: "圈间距", min: 0.01, max: 3, step: 0.01 },
    { key: "circles", type: "number", label: "圈数", min: 2, max: 10, step: 1 },
  ],
  props: [
    { key: "userData.radius", type: "number", label: "半径", min: 1, max: 60, step: 0.1 },
    { key: "userData.ringGap", type: "number", label: "圈间距", min: 0.01, max: 3, step: 0.01 },
    { key: "userData.circles", type: "number", label: "圈数", min: 2, max: 10, step: 1 },
    { key: "userData.size", type: "number", label: "粒子大小", min: 0.01, max: 3, step: 0.01 },
    { key: "userData.pointColor", type: "color", label: "基础色" },
    { key: "userData.color1", type: "color", label: "波动色 1" },
    { key: "userData.color2", type: "color", label: "波动色 2" },
    { key: "userData.color3", type: "color", label: "波动色 3" },
    { key: "userData.speed", type: "number", label: "波动速度", min: 0, max: 5, step: 0.01 },
  ],
};

function buildGeometry(radius, ringGap, circles) {
  const curve = new THREE.EllipseCurve(0, 0, radius, radius, 0, 2 * Math.PI, false, 0);
  const pointsPos = [];

  for (let i = 0; i < circles; i++) {
    pointsPos.push(...curve.getPoints(POINTS_PER_CIRCLE - 1));
    curve.xRadius += ringGap;
    curve.yRadius += ringGap;
  }

  const aIndex = pointsPos.map((_, index) => index);
  const geometry = new THREE.BufferGeometry().setFromPoints(pointsPos);

  geometry.rotateX(Math.PI * 0.5);
  geometry.translate(0, 0.1, 2.5);

  const geoPosList = geometry.getAttribute("position").array;
  const aNormals = new Float32Array(geoPosList.length);

  for (let i = 0; i < geoPosList.length / 3; i++) {
    const i3 = i * 3;
    geoPosList[i3 + 1] += Math.floor(i / POINTS_PER_CIRCLE) * 0.15;
    const baseIndex = (i % POINTS_PER_CIRCLE) * 3;
    // 原示例取最后一圈作为方向参考
    const offsetIndex =
      ((i % POINTS_PER_CIRCLE) + POINTS_PER_CIRCLE * (circles - 1)) * 3;
    aNormals[i3] = geoPosList[offsetIndex] - geoPosList[baseIndex];
    aNormals[i3 + 1] = geoPosList[offsetIndex + 1] - geoPosList[baseIndex + 1];
    aNormals[i3 + 2] = geoPosList[offsetIndex + 2] - geoPosList[baseIndex + 2];
  }

  geometry.setAttribute("aNormal", new THREE.BufferAttribute(aNormals, 3));
  geometry.setAttribute("aIndex", new THREE.BufferAttribute(new Float32Array(aIndex), 1));
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(geoPosList), 3));

  return geometry;
}

// 仅在 circle.png 加载失败时兜底，避免粒子变成方块
function createDotTexture(size = 64) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.5, "rgba(255,255,255,0.85)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

// 仅在 noise.png 加载失败时兜底
function createNoiseFallback() {
  const texture = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, THREE.RGBAFormat);
  texture.needsUpdate = true;
  return texture;
}

function create(storage) {
  const params = { ...initParams, ...(storage ?? {}), ...(storage?.initParams ?? {}) };

  const state = {
    radius: Number(params.radius) > 0 ? Number(params.radius) : initParams.radius,
    ringGap: Number(params.ringGap) > 0 ? Number(params.ringGap) : initParams.ringGap,
    circles: Math.max(2, Math.round(Number(params.circles) || initParams.circles)),
    speed: 1,
  };

  const uTime = { value: 0 };
  const loader = new THREE.TextureLoader();

  let dotFallback = null;
  const getDotFallback = () => {
    if (!dotFallback) dotFallback = createDotTexture();
    return dotFallback;
  };

  const pointsMaterial = new THREE.PointsMaterial({
    color: 0x409eff,
    size: 0.4,
    map: loader.load(CIRCLE_TEXTURE_URL, undefined, undefined, () => {
      const fallback = getDotFallback();
      pointsMaterial.map = fallback;
      pointsMaterial.alphaMap = fallback;
      pointsMaterial.needsUpdate = true;
    }),
    alphaMap: loader.load(CIRCLE_TEXTURE_URL, undefined, undefined, () => {
      const fallback = getDotFallback();
      pointsMaterial.map = fallback;
      pointsMaterial.alphaMap = fallback;
      pointsMaterial.needsUpdate = true;
    }),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const uniformPerlin = {
    value: loader.load(NOISE_TEXTURE_URL, undefined, undefined, () => {
      uniformPerlin.value = createNoiseFallback();
    }),
  };
  const colorUniforms = {
    baseColor1: { value: new THREE.Color(0x90ee90) },
    baseColor2: { value: new THREE.Color(0xffa500) },
    baseColor3: { value: new THREE.Color(0x9b30ff) },
  };

  pointsMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uTime;
    shader.uniforms.uPerlinTexture = uniformPerlin;
    shader.uniforms.baseColor1 = colorUniforms.baseColor1;
    shader.uniforms.baseColor2 = colorUniforms.baseColor2;
    shader.uniforms.baseColor3 = colorUniforms.baseColor3;

    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      /* glsl */ `
    #include <common>
    attribute float aIndex;
    attribute vec3 aNormal;
    uniform float uTime;
    uniform sampler2D uPerlinTexture;
    varying float vIndex;
    varying float vSelfIndex;
    varying float vCircleNum;

    float getStrength(float aIndex,float uTime,vec3 aNormal){
            float selfIndex = mod(aIndex, 720.0);
            float circleNum = (aIndex - selfIndex) / 720.0;

            vec3 pDir = normalize(aNormal);
            float waveWidth = 90.0;
            float totalLength = 720.0;
            float modUtime = mod(uTime * 50.0, 720.0);
            float dw = waveWidth*0.5;

            float smoothStart = smoothstep(modUtime , modUtime+dw, selfIndex);
            float smoothEnd = 1.0-smoothstep(modUtime+waveWidth - dw,modUtime+waveWidth, selfIndex);

            float strength = min(smoothStart,smoothEnd);

            float isOver=step(720.0,modUtime+waveWidth);
            float over=(modUtime+waveWidth-720.0);
            float isOverStep1=(1.0-step(dw,over))*isOver;
            float isOverStep2=step(dw,over);

            float overStep1Left=min(smoothstep(modUtime,modUtime+dw,selfIndex),(1.0-smoothstep(modUtime+waveWidth - dw,modUtime+waveWidth, selfIndex)));
            float overStep1Right=1.0-smoothstep(modUtime+waveWidth - dw,modUtime+waveWidth, selfIndex+720.0);
            float overStep1=max(overStep1Left,overStep1Right);

            float overStep2Left=smoothstep(modUtime,modUtime+dw,selfIndex);
            float overStep2Right=min(smoothstep(modUtime,modUtime+dw,selfIndex+720.0),(1.0-smoothstep(modUtime+waveWidth - dw,modUtime+waveWidth, selfIndex+720.0)));
            float overStep2=max(overStep2Left,overStep2Right);

            float os=isOverStep1*overStep1+overStep2*isOverStep2;

            strength=(1.0-isOver)*strength+isOver*os;
            return strength;
        }
    `,
    );

    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      /* glsl */ `
           #include <begin_vertex>
               float selfIndex = mod(aIndex, 720.0);
             float circleNum = (aIndex - selfIndex) / 720.0;
            vec3 pDir = normalize(aNormal);

            float noise=texture(uPerlinTexture,vec2((selfIndex/720.0),mod(uTime*0.1,1.0))).r;

            float strength=getStrength(aIndex,uTime,aNormal);
                strength+=getStrength(aIndex,uTime+10.0+noise,aNormal);
                strength+=getStrength(aIndex,uTime+20.0+noise,aNormal);
                strength+=getStrength(aIndex,uTime+30.0+noise,aNormal);
                strength+=getStrength(aIndex,uTime+40.0+noise,aNormal);
                strength+=getStrength(aIndex,uTime+50.0+noise,aNormal);
                strength+=getStrength(aIndex,uTime+60.0+noise,aNormal);
                strength+=getStrength(aIndex,uTime+70.0+noise,aNormal);
                strength+=getStrength(aIndex,uTime+80.0+noise,aNormal);
                strength+=getStrength(aIndex,uTime+90.0+noise,aNormal);

                transformed.x += pDir.x * strength*0.5;
                transformed.z += pDir.z* strength*0.5;
                    transformed.y += strength*circleNum*noise*0.6 ;

            vIndex = aIndex;
    `,
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <common>",
      /* glsl */ `

         varying float vIndex;

          uniform float uTime;
          uniform vec3 baseColor1;
          uniform sampler2D uPerlinTexture;
          uniform vec3 baseColor2;
          uniform vec3 baseColor3;
        #include <common>
    `,
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      "vec4 diffuseColor = vec4( diffuse, opacity );",
      /* glsl */ `
        vec3 whiteColor = vec3( 1.0,1.0,1.0);
        float selfIndex=mod(vIndex,720.0);
        float circleNum=(vIndex - selfIndex)/720.0;
        vec3  baseColor=mix(baseColor1,baseColor2,mod(uTime*0.1,1.0));
         baseColor=mix(baseColor,baseColor3,mod(uTime*0.2,1.0));
        vec3 finalColor=mix(baseColor,diffuse,circleNum/5.0);
        finalColor*=1.0;
        vec4 diffuseColor = vec4( finalColor, opacity );
    `,
    );
  };

  const geometry = buildGeometry(state.radius, state.ringGap, state.circles);
  const points = new THREE.Points(geometry, pointsMaterial);
  points.name = "TechParticles";

  points.userData.state = state;
  points.userData.uTime = uTime;
  points.userData.colorUniforms = colorUniforms;

  const rebuildGeometry = () => {
    const previous = points.geometry;
    points.geometry = buildGeometry(state.radius, state.ringGap, state.circles);
    if (previous && typeof previous.dispose === "function") previous.dispose();
  };

  Object.defineProperty(points.userData, "radius", {
    enumerable: true,
    configurable: true,
    get() {
      return state.radius;
    },
    set(value) {
      const num = Number(value);
      if (!Number.isFinite(num) || num <= 0 || num === state.radius) return;
      state.radius = num;
      rebuildGeometry();
    },
  });

  Object.defineProperty(points.userData, "ringGap", {
    enumerable: true,
    configurable: true,
    get() {
      return state.ringGap;
    },
    set(value) {
      const num = Number(value);
      if (!Number.isFinite(num) || num <= 0 || num === state.ringGap) return;
      state.ringGap = num;
      rebuildGeometry();
    },
  });

  Object.defineProperty(points.userData, "circles", {
    enumerable: true,
    configurable: true,
    get() {
      return state.circles;
    },
    set(value) {
      const num = Math.max(2, Math.round(Number(value)));
      if (!Number.isFinite(num) || num === state.circles) return;
      state.circles = num;
      rebuildGeometry();
    },
  });

  Object.defineProperty(points.userData, "speed", {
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

  Object.defineProperty(points.userData, "size", {
    enumerable: true,
    configurable: true,
    get() {
      return pointsMaterial.size;
    },
    set(value) {
      const num = Number(value);
      if (Number.isFinite(num) && num > 0) pointsMaterial.size = num;
    },
  });

  Object.defineProperty(points.userData, "pointColor", {
    enumerable: true,
    configurable: true,
    get() {
      return pointsMaterial.color;
    },
    set(value) {
      if (value !== undefined && value !== null) pointsMaterial.color.set(value);
    },
  });

  for (const key of ["color1", "color2", "color3"]) {
    const uniformKey = `baseColor${key.slice(-1)}`;
    Object.defineProperty(points.userData, key, {
      enumerable: true,
      configurable: true,
      get() {
        return colorUniforms[uniformKey].value;
      },
      set(value) {
        if (value !== undefined && value !== null) colorUniforms[uniformKey].value.set(value);
      },
    });
  }

  return points;
}

function setStorage(root, storage) {
  if (!storage) return;
  if (storage.radius !== undefined) root.userData.radius = storage.radius;
  if (storage.ringGap !== undefined) root.userData.ringGap = storage.ringGap;
  if (storage.circles !== undefined) root.userData.circles = storage.circles;
  if (storage.size !== undefined) root.userData.size = storage.size;
  if (storage.pointColor !== undefined) root.userData.pointColor = storage.pointColor;
  if (storage.color1 !== undefined) root.userData.color1 = storage.color1;
  if (storage.color2 !== undefined) root.userData.color2 = storage.color2;
  if (storage.color3 !== undefined) root.userData.color3 = storage.color3;
  if (storage.speed !== undefined) root.userData.speed = storage.speed;
}

function getStorage(root) {
  const { state, colorUniforms } = root.userData;
  return {
    radius: state.radius,
    ringGap: state.ringGap,
    circles: state.circles,
    size: root.material.size,
    speed: state.speed,
    pointColor: root.material.color.getHex(),
    color1: colorUniforms.baseColor1.value.getHex(),
    color2: colorUniforms.baseColor2.value.getHex(),
    color3: colorUniforms.baseColor3.value.getHex(),
  };
}

function update(root) {
  const { uTime, state } = root.userData;
  if (!uTime) return;
  // 与原示例一致：每帧累加 0.01
  uTime.value += 0.01 * state.speed;
}

export default {
  id: "techParticles",
  name: "科技粒子",
  description: "环形波动科技粒子（EllipseCurve 多点 + onBeforeCompile 注入波动 shader），参数与原示例一致",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
  update,
};
