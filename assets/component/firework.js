import * as THREE from "three";
import gsap from "gsap";

const TEXTURE_BASE_URL =
  "https://z2586300277.github.io/3d-file-server/threeExamples/particle/particleFire/";
const TEXTURE_FILES = [
  "1.png",
  "10.png",
  "3.png",
  "4.png",
  "5.png",
  "6.png",
  "7.png",
  "8.png",
];

const initParams = {
  interval: 0.6,
  autoLaunch: true,
};

const meta = {
  init: [
    { key: "interval", type: "number", label: "生成间隔(秒)", min: 0.1, max: 5, step: 0.05 },
    { key: "autoLaunch", type: "boolean", label: "自动播放" },
  ],
  props: [
    { key: "userData.interval", type: "number", label: "生成间隔(秒)", min: 0.1, max: 5, step: 0.05 },
    { key: "userData.autoLaunch", type: "boolean", label: "自动播放" },
  ],
};

const getPixelRatio = () => Math.min(window.devicePixelRatio || 1, 2);

const getResolution = () => {
  const pixelRatio = getPixelRatio();
  return new THREE.Vector2(window.innerWidth * pixelRatio, window.innerHeight * pixelRatio);
};

function create(storage) {
  const params = { ...initParams, ...(storage ?? {}), ...(storage?.initParams ?? {}) };

  const group = new THREE.Group();
  group.name = "Firework";

  // 创建一个隐藏的矩形，用于承载包围盒
  const hiddenGeometry = new THREE.BoxGeometry(5, 5, 5);
  const hiddenMaterial = new THREE.MeshBasicMaterial({ visible: false });
  const hiddenMesh = new THREE.Mesh(hiddenGeometry, hiddenMaterial);
  group.add(hiddenMesh);

  const textureLoader = new THREE.TextureLoader();
  const textures = TEXTURE_FILES.map((file) => textureLoader.load(TEXTURE_BASE_URL + file));

  const resolution = getResolution();

  /**
   * @param {粒子数目} count
   * @param {烟花位置} position
   * @param {烟花粒子大小} size
   * @param {纹理} texture
   * @param {烟花半径} radius
   * @param {颜色} color
   */
  const createFireWork = async (count, position, size, texture, radius = 1, color) => {
    if (!texture && texture instanceof THREE.Texture) return;
    // 反转纹理
    texture.flipY = false;
    const positionsArray = new Float32Array(count * 3);

    // 粒子的随机大小
    const sizeArray = new Float32Array(count);
    // 粒子的随机存在寿命
    const lifeArray = new Float32Array(count);
    for (let index = 0; index < count; index++) {
      const spherical = new THREE.Spherical(
        radius * (0.75 + (Math.random() - 0.5) * 0.25),
        Math.random() * Math.PI,
        Math.random() * Math.PI * 2,
      );
      const pointPosition = new THREE.Vector3();
      pointPosition.setFromSpherical(spherical);

      positionsArray[index * 3] = pointPosition.x;
      positionsArray[index * 3 + 1] = pointPosition.y;
      positionsArray[index * 3 + 2] = pointPosition.z;

      sizeArray[index] = Math.random();
      // 粒子的寿命只能够在原有的基础上的更短，
      // 这样烟花粒子就消失的更快,会在vs基于原有的寿命乘上这个值
      lifeArray[index] = Math.random() + 1;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positionsArray, 3));
    geometry.setAttribute("aSize", new THREE.Float32BufferAttribute(sizeArray, 1));
    geometry.setAttribute("aLife", new THREE.Float32BufferAttribute(lifeArray, 1));

    const material = new THREE.ShaderMaterial({
      fragmentShader: `
            precision mediump float;

            uniform sampler2D uTexture;
            uniform vec3 uColor;

            varying vec2 vUv;
            uniform float uTime;
            varying vec3 vPosition;
            varying vec3 vNormal;

            void main(){
            // 注意开启材质透明

              float textureAlpha=texture(uTexture,gl_PointCoord).r;

              gl_FragColor=vec4(uColor, textureAlpha);

              // 引入three.js的内置shader代码。开启toneMapping和colorSpace
              #include <tonemapping_fragment>
              #include <colorspace_fragment>

            }`,
      vertexShader: `#include <common>
            precision mediump float;

            attribute float aSize;
            attribute float aLife;

            uniform float uTime;
            uniform float uSize;
            uniform vec2 uResolution;
            uniform float uProgress;


            varying vec3 vPosition;
            varying vec3 vNormal;

            float linearFunction (float x,float x1,float y1,float x2,float y2) {
                return x*((y2-y1)/(x2-x1))+(y2-((y2-y1)/(x2-x1))*x2);
            }


            void main(){
                /**
                * Position
                */
                vec3 newPosition=position;

                newPosition=newPosition;

                float vProgress=uProgress;
                vProgress*=aLife;


                //Explding
                // float explodingProgress=uProgress*((1.0-0)/(0.1-0));
                float explodingProgress=vProgress*10.0;
                explodingProgress=clamp(explodingProgress,0.0 ,1.0 );
                explodingProgress=1.0-pow(1.0-explodingProgress,3.0);
                newPosition*=explodingProgress;

                // Falling
                // fallingProgress
                float fallingProgress=linearFunction(vProgress,0.1,0.0,1.0,1.0);
                fallingProgress=clamp(fallingProgress,0.0 ,1.0 );
                fallingProgress=(1.0-pow(1.0-fallingProgress,3.0))*0.2;
                newPosition.y-=fallingProgress;


                //scalling
                float sizeOpenProgress=linearFunction(vProgress,0.0,0.0,0.125,1.0);
                float sizecCloseProgress=linearFunction(vProgress,0.125,1.0,1.0,0.0);
                float scallingProcess =min(sizecCloseProgress,sizecCloseProgress ) ;
                scallingProcess=clamp(scallingProcess,0.0 ,1.0 );

                //Twinkling
                float twinkProgreess=linearFunction(vProgress,0.2,0.0,0.8,1.0);
                twinkProgreess=clamp(twinkProgreess,0.0 ,1.0 );
                float twinkSize=sin(vProgress*30.0)*0.5+0.5;
                twinkSize=1.0-twinkProgreess*twinkSize;



            vec4 modelPosition=modelMatrix*vec4(newPosition,1.);
            vec4 viewPosition=viewMatrix*modelPosition;
            vec4 projectedPosition=projectionMatrix*viewPosition;
            gl_Position=projectedPosition;


            gl_PointSize=uSize*uResolution.y;
            gl_PointSize*=aSize;
            gl_PointSize*=scallingProcess;
            gl_PointSize*=twinkSize;
            // 实现粒子的透视效果，viewPosition为是模型视图变化后的posotion
            gl_PointSize*=(1.0/-viewPosition.z);

            if(gl_PointSize<1.0)
                gl_Position=vec4(9999.9);

        }`,
      uniforms: {
        uSize: new THREE.Uniform(size),
        // 屏幕分辨率
        uResolution: new THREE.Uniform(resolution),
        uTexture: new THREE.Uniform(texture),
        uColor: new THREE.Uniform(color),
        uProgress: new THREE.Uniform(0),
      },
      transparent: true,
      // 关闭粒子深度测试
      depthTest: false,
      // 开启混合
      blending: THREE.AdditiveBlending,
    });
    const fireWork = new THREE.Points(geometry, material);
    fireWork.position.copy(position);
    group.add(fireWork);

    // Destory
    const destory = () => {
      group.remove(fireWork);
      geometry.dispose();
      material.dispose();
    };

    // Animate
    gsap.to(material.uniforms.uProgress, {
      value: 1,
      duration: 3,
      ease: "linear",
      onComplete: destory,
    });
  };

  const randomCreateFireWork = () => {
    const count = Math.round(400 + Math.random() * 1000);
    const position = new THREE.Vector3(
      (Math.random() - 0.5) * 2,
      Math.random(),
      (Math.random() - 0.5) * 2,
    );
    const size = 0.1 + Math.random() * 0.1;
    const texture = textures[Math.floor(Math.random() * textures.length)];
    const radius = 1 + Math.random();
    const color = new THREE.Color();
    color.setHSL(Math.random(), 1, 0.7);
    createFireWork(count, position, size, texture, radius, color);
  };

  const state = {
    interval: Number(params.interval) > 0 ? Number(params.interval) : initParams.interval,
    autoLaunch: params.autoLaunch !== false,
    accumulated: 0,
    resolution,
    launch: randomCreateFireWork,
  };
  group.userData.state = state;

  Object.defineProperty(group.userData, "interval", {
    enumerable: true,
    configurable: true,
    get() {
      return state.interval;
    },
    set(value) {
      const num = Number(value);
      if (Number.isFinite(num) && num > 0) state.interval = num;
    },
  });

  Object.defineProperty(group.userData, "autoLaunch", {
    enumerable: true,
    configurable: true,
    get() {
      return state.autoLaunch;
    },
    set(value) {
      state.autoLaunch = !!value;
    },
  });

  return group;
}

function setStorage(root, storage) {
  if (!storage) return;
  if (storage.interval !== undefined) root.userData.interval = storage.interval;
  if (storage.autoLaunch !== undefined) root.userData.autoLaunch = storage.autoLaunch;
}

function getStorage(root) {
  const { state } = root.userData;
  return {
    interval: state.interval,
    autoLaunch: state.autoLaunch,
  };
}

function update(root, delta) {
  const state = root.userData.state;
  if (!state) return;

  // 分辨率跟随窗口变化（uniform 引用同一 Vector2）
  const next = getResolution();
  if (state.resolution.x !== next.x || state.resolution.y !== next.y) {
    state.resolution.copy(next);
  }

  if (!state.autoLaunch) return;

  const step = Math.min(Math.max(delta ?? 0, 0), 0.1);
  state.accumulated += step;
  let guard = 0;
  while (state.accumulated >= state.interval && guard < 3) {
    state.accumulated -= state.interval;
    state.launch();
    guard += 1;
  }
  if (guard >= 3) state.accumulated = 0;
}

export default {
  id: "firework",
  name: "烟花",
  description: "GSAP 驱动的烟花粒子爆炸，纹理/着色器/随机规则与原示例一致",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
  update,
};
