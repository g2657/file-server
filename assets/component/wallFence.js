import * as THREE from "three";

const initParams = {
  radius: 30,
  height: 20,
  radialSegments: 4,
  heightSegments: 64,
};

const meta = {
  init: [
    { key: "radius", type: "number", label: "初始半径", min: 1, max: 200, step: 0.5 },
    { key: "height", type: "number", label: "初始高度", min: 1, max: 120, step: 0.5 },
    { key: "radialSegments", type: "number", label: "初始棱数", min: 3, max: 64, step: 1 },
  ],
  props: [
    { key: "userData.radius", type: "number", label: "半径", min: 1, max: 200, step: 0.5 },
    { key: "userData.height", type: "number", label: "高度", min: 1, max: 120, step: 0.5 },
    { key: "userData.radialSegments", type: "number", label: "棱数", min: 3, max: 64, step: 1 },
    { key: "userData.heightSegments", type: "number", label: "高度分段", min: 1, max: 128, step: 1 },
    { key: "userData.color", type: "color", label: "墙体颜色" },
    { key: "userData.amplitude", type: "number", label: "波动幅度", min: 0, max: 5, step: 0.01 },
    { key: "userData.frequency", type: "number", label: "波动频率", min: 0, max: 40, step: 0.1 },
    { key: "userData.speed", type: "number", label: "流动速度", min: 0, max: 5, step: 0.01 },
  ],
};

const vertexShader = `
                        varying vec2 vUv; 
                        void main(){
                            vUv = uv;
                            gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
                        }
                        `;

const fragmentShader = `
                        uniform float uTime;
                        uniform vec3 uColor;
                        uniform float uAmplitude;
                        uniform float uFrequency;
                        varying vec2 vUv;
                        #define PI 3.14159265

                        void main(){

                        vec4 baseColor = vec4(uColor,1.);
						
                        vec4 finalColor;
                            
                        float amplitude = uAmplitude;
                        float frequency = uFrequency;
                        
                        float x = vUv.x;

                        float y = sin(x * frequency) ;
                        float t = 0.01*(-uTime*130.0);
                        y += sin(x*frequency*2.1 + t)*4.5;
                        y += sin(x*frequency*1.72 + t*1.121)*4.0;
                        y += sin(x*frequency*2.221 + t*0.437)*5.0;
                        y += sin(x*frequency*3.1122+ t*4.269)*2.5;
                        y *= amplitude*0.06;
                        y /= 3.;
                        y += 0.55;

                        vec4 color = gl_FragColor.rgba;

                        float r = step(0.5, fract(vUv.y - uTime));

                        baseColor.a = step(vUv.y,y) * (y-vUv.y)/y;
                        
                        gl_FragColor = baseColor;

                        }
                        `;

function createGeometry(params) {
  return new THREE.CylinderGeometry(
    params.radius,
    params.radius,
    params.height,
    params.radialSegments,
    params.heightSegments,
    true,
  );
}

function create(storage) {
  const params = { ...initParams, ...(storage ?? {}), ...(storage?.initParams ?? {}) };

  const root = new THREE.Group();
  root.name = "WallFence";

  // 用线性色值初始化，等价于原来的 vec4(0.0, 1., 0.5, 1.)
  const wallColor = new THREE.Color().setRGB(0.0, 1.0, 0.5, THREE.LinearSRGBColorSpace);

  const uniforms = {
    uTime: { value: 0 },
    uColor: { value: wallColor },
    uAmplitude: { value: 1.0 },
    uFrequency: { value: 10.0 },
  };

  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    uniforms,
    vertexShader,
    fragmentShader,
  });

  const mesh = new THREE.Mesh(createGeometry(params), material);
  mesh.position.y = params.height / 2;
  root.add(mesh);

  root.userData.mesh = mesh;
  root.userData.params = params;
  root.userData.uniforms = uniforms;
  root.userData.time = 0;

  const rebuildGeometry = () => {
    const previous = mesh.geometry;
    mesh.geometry = createGeometry(params);
    mesh.position.y = params.height / 2;
    if (previous && typeof previous.dispose === "function") previous.dispose();
  };

  const defineGeometryNumber = (key, min, max, integer = false) => {
    Object.defineProperty(root.userData, key, {
      enumerable: true,
      configurable: true,
      get() {
        return params[key];
      },
      set(value) {
        const num = Number(value);
        if (!Number.isFinite(num)) return;
        const clamped = Math.min(max, Math.max(min, num));
        const next = integer ? Math.round(clamped) : clamped;
        if (next === params[key]) return;
        params[key] = next;
        rebuildGeometry();
      },
    });
  };

  const defineUniformNumber = (key, uniformName, min, max) => {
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

  defineGeometryNumber("radius", 1, 200);
  defineGeometryNumber("height", 1, 120);
  defineGeometryNumber("radialSegments", 3, 64, true);
  defineGeometryNumber("heightSegments", 1, 128, true);

  defineUniformNumber("amplitude", "uAmplitude", 0, 5);
  defineUniformNumber("frequency", "uFrequency", 0, 40);

  Object.defineProperty(root.userData, "color", {
    enumerable: true,
    configurable: true,
    get() {
      return uniforms.uColor.value;
    },
    set(value) {
      if (value === undefined || value === null) return;
      uniforms.uColor.value.set(value);
    },
  });

  Object.defineProperty(root.userData, "speed", {
    enumerable: true,
    configurable: true,
    get() {
      return root.userData.speedValue ?? 1;
    },
    set(value) {
      const num = Number(value);
      root.userData.speedValue = Number.isFinite(num) && num >= 0 ? num : 1;
    },
  });

  root.userData.speedValue = 1;
  root.userData.dispose = () => {
    if (mesh.geometry) mesh.geometry.dispose();
    material.dispose();
  };

  return root;
}

function setStorage(root, storage) {
  if (!storage) return;
  if (storage.radius !== undefined) root.userData.radius = storage.radius;
  if (storage.height !== undefined) root.userData.height = storage.height;
  if (storage.radialSegments !== undefined) root.userData.radialSegments = storage.radialSegments;
  if (storage.heightSegments !== undefined) root.userData.heightSegments = storage.heightSegments;
  if (storage.color !== undefined) root.userData.color = storage.color;
  if (storage.amplitude !== undefined) root.userData.amplitude = storage.amplitude;
  if (storage.frequency !== undefined) root.userData.frequency = storage.frequency;
  if (storage.speed !== undefined) root.userData.speed = storage.speed;
}

function getStorage(root) {
  const { params, uniforms } = root.userData;
  return {
    radius: params.radius,
    height: params.height,
    radialSegments: params.radialSegments,
    heightSegments: params.heightSegments,
    color: uniforms.uColor.value.getHex(),
    amplitude: uniforms.uAmplitude.value,
    frequency: uniforms.uFrequency.value,
    speed: root.userData.speedValue ?? 1,
  };
}

function update(root) {
  const { uniforms } = root.userData;
  if (!uniforms) return;
  // 与原示例一致：每帧累加 0.01
  root.userData.time += 0.01 * (root.userData.speedValue ?? 1);
  uniforms.uTime.value = root.userData.time;
}

export default {
  id: "wallFence",
  name: "围墙",
  description: "四棱柱波浪能量围墙（CylinderGeometry + 自定义 shader 波动边界），着色器与原示例一致，颜色/幅度/频率已参数化",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
  update,
};
