import * as THREE from "three";

const initParams = {
  width: 22,
  depth: 22,
  count: 68000,
  bladeHeight: 0.46,
  bladeWidth: 0.022,
  bladeSegments: 5,
  windStrength: 0.16,
  windSpeed: 1.15,
  windAngle: 35,
  terrainAmp: 0.45,
  colorDark: 0x27501d,
  colorLight: 0x7ccf4b,
  tipHighlight: 0xc2ed6a,
  flowerCount: 260,
};

const meta = {
  init: [
    { key: "width", type: "number", label: "草地宽度", min: 4, max: 120, step: 1 },
    { key: "depth", type: "number", label: "草地深度", min: 4, max: 120, step: 1 },
    { key: "count", type: "number", label: "草叶数量", min: 500, max: 160000, step: 500 },
    { key: "bladeHeight", type: "number", label: "草叶高度", min: 0.05, max: 3, step: 0.01 },
    { key: "bladeWidth", type: "number", label: "草叶宽度", min: 0.004, max: 0.2, step: 0.002 },
    { key: "terrainAmp", type: "number", label: "地形起伏", min: 0, max: 3, step: 0.01 },
    { key: "flowerCount", type: "number", label: "野花数量", min: 0, max: 4000, step: 10 },
  ],
  props: [
    { key: "userData.width", type: "number", label: "草地宽度", min: 4, max: 120, step: 1 },
    { key: "userData.depth", type: "number", label: "草地深度", min: 4, max: 120, step: 1 },
    { key: "userData.count", type: "number", label: "草叶数量", min: 500, max: 160000, step: 500 },
    { key: "userData.bladeHeight", type: "number", label: "草叶高度", min: 0.05, max: 3, step: 0.01 },
    { key: "userData.bladeWidth", type: "number", label: "草叶宽度", min: 0.004, max: 0.2, step: 0.002 },
    { key: "userData.bladeSegments", type: "number", label: "草叶分段", min: 2, max: 8, step: 1 },
    { key: "userData.terrainAmp", type: "number", label: "地形起伏", min: 0, max: 3, step: 0.01 },
    { key: "userData.windStrength", type: "number", label: "风力强度", min: 0, max: 1.2, step: 0.01 },
    { key: "userData.windSpeed", type: "number", label: "风速", min: 0, max: 6, step: 0.01 },
    { key: "userData.windAngle", type: "number", label: "风向(度)", min: -180, max: 180, step: 1 },
    { key: "userData.colorDark", type: "color", label: "草根颜色" },
    { key: "userData.colorLight", type: "color", label: "草尖颜色" },
    { key: "userData.tipHighlight", type: "color", label: "嫩芽高光" },
    { key: "userData.flowerCount", type: "number", label: "野花数量", min: 0, max: 4000, step: 10 },
    { key: "rebuildGrass", type: "function", label: "重新生成草地" },
  ],
};

function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function noise2(x, z) {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi);
  const b = hash2(xi + 1, zi);
  const c = hash2(xi, zi + 1);
  const d = hash2(xi + 1, zi + 1);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbm(x, z) {
  return (
    noise2(x, z) * 0.6 + noise2(x * 2.07 + 5.2, z * 2.03 - 3.1) * 0.28 + noise2(x * 4.11 - 1.7, z * 4.23 + 7.3) * 0.12
  );
}

function toHex(value, fallback) {
  if (value && typeof value === "object") {
    return new THREE.Color(value.r ?? 0, value.g ?? 0, value.b ?? 0).getHex();
  }
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") return new THREE.Color(value).getHex();
  return fallback;
}

function toNumber(value, fallback, min, max) {
  const next = Number(value);
  if (!Number.isFinite(next)) return fallback;
  let clamped = Math.max(min, next);
  if (max !== undefined) clamped = Math.min(max, clamped);
  return clamped;
}

// 单根草叶：顶端收细、前倾并带轻微侧弯；正反两套三角面，正面渲染也两面可见
function createBladeGeometry(segments, width) {
  const rows = segments + 1;
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  for (let i = 0; i < rows; i++) {
    const t = i / segments;
    const half = Math.max(0.0012, width * 0.5 * Math.pow(1 - t, 0.85));
    const curveX = 0.14 * t * t;
    const curveZ = 0.05 * t * t;
    positions.push(-half, t, curveX, half, t, curveX);
    normals.push(-0.35, 0.9, 0.15, 0.35, 0.9, -0.15);
    const shade = 0.3 + 0.7 * Math.pow(t, 0.6);
    colors.push(shade, shade, shade, shade, shade, shade);
  }

  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    const b = i * 2 + 1;
    const c = (i + 1) * 2;
    const d = (i + 1) * 2 + 1;
    indices.push(a, c, b, b, c, d);
    indices.push(a, b, c, b, d, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  return geo;
}

function create(storage) {
  const base = { ...initParams, ...((storage && storage.initParams) ?? {}) };
  const pick = (key) => (storage && storage[key] !== undefined ? storage[key] : base[key]);

  const params = {
    width: toNumber(pick("width"), initParams.width, 2),
    depth: toNumber(pick("depth"), initParams.depth, 2),
    count: Math.round(toNumber(pick("count"), initParams.count, 200, 160000)),
    bladeHeight: toNumber(pick("bladeHeight"), initParams.bladeHeight, 0.02),
    bladeWidth: toNumber(pick("bladeWidth"), initParams.bladeWidth, 0.004),
    bladeSegments: Math.round(toNumber(pick("bladeSegments"), initParams.bladeSegments, 2, 8)),
    windStrength: toNumber(pick("windStrength"), initParams.windStrength, 0, 2),
    windSpeed: toNumber(pick("windSpeed"), initParams.windSpeed, 0),
    windAngle: toNumber(pick("windAngle"), initParams.windAngle, -180, 180),
    terrainAmp: toNumber(pick("terrainAmp"), initParams.terrainAmp, 0),
    colorDark: toHex(pick("colorDark"), initParams.colorDark),
    colorLight: toHex(pick("colorLight"), initParams.colorLight),
    tipHighlight: toHex(pick("tipHighlight"), initParams.tipHighlight),
    flowerCount: Math.round(toNumber(pick("flowerCount"), initParams.flowerCount, 0, 4000)),
  };

  const root = new THREE.Group();
  root.name = "草地";

  const windDirOf = (angleDeg) => {
    const rad = (angleDeg * Math.PI) / 180;
    return new THREE.Vector2(Math.cos(rad), Math.sin(rad));
  };

  // uniforms 在多次重建之间共享，保证风参数实时生效
  const uniforms = {
    uTime: { value: 0 },
    uWind: { value: params.windStrength },
    uWindSpeed: { value: params.windSpeed },
    uWindDir: { value: windDirOf(params.windAngle) },
  };

  const state = { params, uniforms, suspend: false, rebuild: null };
  Object.defineProperty(root.userData, "__grassField", {
    value: state,
    enumerable: false,
    configurable: true,
  });

  const heightAt = (x, z) =>
    (fbm(x * 0.075, z * 0.075) - 0.5) * 2 * state.params.terrainAmp +
    (fbm(x * 0.3 + 11, z * 0.3 - 7) - 0.5) * 0.1;
  const densityAt = (x, z) => fbm(x * 0.11 + 31, z * 0.11 + 17);

  const clear = () => {
    [...root.children].forEach((child) => {
      root.remove(child);
      child.traverse((node) => {
        if (node.geometry && node.geometry.dispose) node.geometry.dispose();
        if (node.material && node.material.dispose) node.material.dispose();
      });
    });
  };

  const rebuild = () => {
    if (state.suspend) return;
    clear();

    const W = Math.max(2, state.params.width);
    const D = Math.max(2, state.params.depth);
    const target = Math.min(160000, Math.max(200, Math.floor(state.params.count)));

    // ---- 草叶 ----
    const bladeMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.72,
      metalness: 0,
      color: 0xffffff,
      emissive: new THREE.Color(0x1c2e0d),
      emissiveIntensity: 0.2,
    });

    const sharedUniforms = uniforms;
    bladeMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = sharedUniforms.uTime;
      shader.uniforms.uWind = sharedUniforms.uWind;
      shader.uniforms.uWindSpeed = sharedUniforms.uWindSpeed;
      shader.uniforms.uWindDir = sharedUniforms.uWindDir;

      shader.vertexShader =
        "uniform float uTime;\nuniform float uWind;\nuniform float uWindSpeed;\nuniform vec2 uWindDir;\n" +
        shader.vertexShader;

      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        [
          "vec3 transformed = vec3( position );",
          "#ifdef USE_INSTANCING",
          "  vec3 iOrigin = instanceMatrix[3].xyz;",
          "  float hF = clamp( position.y, 0.0, 1.0 );",
          "  float phase = iOrigin.x * 0.55 + iOrigin.z * 0.42;",
          "  float sway = sin( uTime * uWindSpeed + phase ) * 0.62 + sin( uTime * uWindSpeed * 2.3 + phase * 1.7 ) * 0.26;",
          "  float gust = 0.6 + 0.4 * sin( uTime * 0.35 + iOrigin.x * 0.09 );",
          "  float bendAmt = hF * hF * uWind * gust;",
          "  vec2 dir = normalize( uWindDir );",
          "  transformed.x += sway * bendAmt * dir.x;",
          "  transformed.z += sway * bendAmt * dir.y;",
          "  float side = cos( uTime * uWindSpeed * 1.7 + phase * 2.1 ) * bendAmt * 0.22;",
          "  transformed.x += side * -dir.y;",
          "  transformed.z += side * dir.x;",
          "  transformed.y -= abs( sway ) * bendAmt * 0.35;",
          "#endif",
        ].join("\n")
      );
    };
    bladeMat.customProgramCacheKey = () => "grassFieldWind";

    const bladeGeo = createBladeGeometry(state.params.bladeSegments, Math.max(0.004, state.params.bladeWidth));

    // 抖动网格铺满整个方形区域：每格恰好一根草，从根本上避免出现空洞缺块
    const cols = Math.max(1, Math.round(Math.sqrt((target * W) / Math.max(D, 1e-6))));
    const rows = Math.max(1, Math.round(target / cols));
    const total = Math.max(1, cols * rows);
    const cellW = W / cols;
    const cellD = D / rows;

    const blades = new THREE.InstancedMesh(bladeGeo, bladeMat, total);

    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const eul = new THREE.Euler();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    const cDark = new THREE.Color(state.params.colorDark);
    const cLight = new THREE.Color(state.params.colorLight);
    const cTip = new THREE.Color(state.params.tipHighlight);
    const col = new THREE.Color();

    const halfW = W * 0.5;
    const halfD = D * 0.5;
    let index = 0;

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        // 格子内抖动，保持均匀覆盖又不出现网格感
        const x = -halfW + (c + 0.5 + (Math.random() - 0.5) * 0.92) * cellW;
        const z = -halfD + (r + 0.5 + (Math.random() - 0.5) * 0.92) * cellD;

        const dens = densityAt(x, z);
        // 噪声只影响高度与颜色，不再用来跳过，避免整片空洞
        const gy = heightAt(x, z);
        const hgt = state.params.bladeHeight * (0.62 + 0.42 * dens) * (0.8 + Math.random() * 0.45);
        const wid = 0.75 + Math.random() * 0.65;

        pos.set(x, gy - 0.035, z);
        eul.set(
          (Math.random() - 0.5) * 0.4,
          Math.random() * Math.PI * 2,
          (Math.random() - 0.5) * 0.4
        );
        q.setFromEuler(eul);
        scl.set(wid, hgt, wid);
        m4.compose(pos, q, scl);
        blades.setMatrixAt(index, m4);

        const t = Math.pow(Math.random(), 0.7) * (0.55 + 0.45 * dens);
        if (Math.random() < 0.14) {
          col.copy(cLight).lerp(cTip, 0.35 + Math.random() * 0.5);
        } else {
          col.copy(cDark).lerp(cLight, Math.min(1, t));
        }
        blades.setColorAt(index, col);
        index += 1;
      }
    }

    blades.count = index;
    blades.instanceMatrix.needsUpdate = true;
    if (blades.instanceColor) blades.instanceColor.needsUpdate = true;
    blades.name = "草地-草叶";
    blades.castShadow = false;
    blades.receiveShadow = true;
    blades.frustumCulled = false;
    root.add(blades);

    // ---- 野花：细秆 + 花头（同样用抖动网格保证分布均匀）----
    const fTarget = Math.max(0, Math.min(4000, Math.floor(state.params.flowerCount)));
    if (fTarget > 0) {
      const fCols = Math.max(1, Math.round(Math.sqrt((fTarget * W) / Math.max(D, 1e-6))));
      const fRows = Math.max(1, Math.round(fTarget / fCols));

      const stemGeo = new THREE.CylinderGeometry(0.004, 0.006, 1, 4, 1, true);
      stemGeo.translate(0, 0.5, 0);
      const stems = new THREE.InstancedMesh(
        stemGeo,
        new THREE.MeshStandardMaterial({ color: 0x5c8a33, roughness: 0.85, side: THREE.DoubleSide }),
        fCols * fRows
      );

      const headGeo = new THREE.IcosahedronGeometry(1, 0);
      const heads = new THREE.InstancedMesh(
        headGeo,
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.5,
          metalness: 0,
          emissive: 0x332200,
          emissiveIntensity: 0.25,
        }),
        fCols * fRows
      );

      const petal = [
        new THREE.Color(0xf7f4e4),
        new THREE.Color(0xf2d94b),
        new THREE.Color(0xd8c8f0),
        new THREE.Color(0xffffff),
        new THREE.Color(0xffd9e8),
      ];

      const fCellW = W / fCols;
      const fCellD = D / fRows;
      let fIndex = 0;

      for (let r = 0; r < fRows; r += 1) {
        for (let c = 0; c < fCols; c += 1) {
          const x = -halfW + (c + 0.5 + (Math.random() - 0.5) * 0.9) * fCellW;
          const z = -halfD + (r + 0.5 + (Math.random() - 0.5) * 0.9) * fCellD;

          const gy = heightAt(x, z);
          const stemH = 0.24 + Math.random() * 0.22;
          eul.set(
            (Math.random() - 0.5) * 0.18,
            Math.random() * Math.PI * 2,
            (Math.random() - 0.5) * 0.18
          );
          q.setFromEuler(eul);

          pos.set(x, gy - 0.02, z);
          scl.set(1, stemH, 1);
          m4.compose(pos, q, scl);
          stems.setMatrixAt(fIndex, m4);

          pos.set(x, gy + stemH, z);
          const headSize = 0.017 + Math.random() * 0.012;
          scl.set(headSize, headSize * 0.75, headSize);
          m4.compose(pos, q, scl);
          heads.setMatrixAt(fIndex, m4);
          heads.setColorAt(fIndex, petal[Math.floor(Math.random() * petal.length)]);
          fIndex += 1;
        }
      }

      stems.count = fIndex;
      heads.count = fIndex;
      stems.instanceMatrix.needsUpdate = true;
      heads.instanceMatrix.needsUpdate = true;
      if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
      stems.name = "草地-花秆";
      heads.name = "草地-花头";
      stems.castShadow = false;
      heads.castShadow = false;
      stems.receiveShadow = true;
      heads.receiveShadow = true;
      stems.frustumCulled = false;
      heads.frustumCulled = false;
      root.add(stems);
      root.add(heads);
    }
  };

  state.rebuild = rebuild;
  rebuild();

  // ---- 面板属性代理 ----
  const defineRebuildParam = (key, min, max) => {
    Object.defineProperty(root.userData, key, {
      enumerable: true,
      configurable: true,
      get() {
        return state.params[key];
      },
      set(value) {
        const next = toNumber(value, state.params[key], min, max);
        if (next === state.params[key]) return;
        state.params[key] =
          key === "count" || key === "bladeSegments" || key === "flowerCount" ? Math.round(next) : next;
        rebuild();
      },
    });
  };

  const defineColorParam = (key) => {
    Object.defineProperty(root.userData, key, {
      enumerable: true,
      configurable: true,
      get() {
        return state.params[key];
      },
      set(value) {
        const next = toHex(value, state.params[key]);
        if (next === state.params[key]) return;
        state.params[key] = next;
        rebuild();
      },
    });
  };

  defineRebuildParam("width", 2);
  defineRebuildParam("depth", 2);
  defineRebuildParam("count", 200, 160000);
  defineRebuildParam("bladeHeight", 0.02);
  defineRebuildParam("bladeWidth", 0.004);
  defineRebuildParam("bladeSegments", 2, 8);
  defineRebuildParam("terrainAmp", 0);
  defineRebuildParam("flowerCount", 0, 4000);
  defineColorParam("colorDark");
  defineColorParam("colorLight");
  defineColorParam("tipHighlight");

  // 风力参数只改 uniform，实时生效
  Object.defineProperty(root.userData, "windStrength", {
    enumerable: true,
    configurable: true,
    get() {
      return state.params.windStrength;
    },
    set(value) {
      const next = toNumber(value, state.params.windStrength, 0, 2);
      state.params.windStrength = next;
      uniforms.uWind.value = next;
    },
  });

  Object.defineProperty(root.userData, "windSpeed", {
    enumerable: true,
    configurable: true,
    get() {
      return state.params.windSpeed;
    },
    set(value) {
      const next = toNumber(value, state.params.windSpeed, 0);
      state.params.windSpeed = next;
      uniforms.uWindSpeed.value = next;
    },
  });

  Object.defineProperty(root.userData, "windAngle", {
    enumerable: true,
    configurable: true,
    get() {
      return state.params.windAngle;
    },
    set(value) {
      const next = toNumber(value, state.params.windAngle, -180, 180);
      state.params.windAngle = next;
      uniforms.uWindDir.value.copy(windDirOf(next));
    },
  });

  Object.defineProperty(root, "rebuildGrass", {
    value: () => rebuild(),
    enumerable: false,
    configurable: true,
  });

  return root;
}

function setStorage(root, storage) {
  const state = root.userData.__grassField;
  if (!state || !storage) return;

  const src = { ...((storage && storage.initParams) ?? {}), ...storage };

  let needRebuild = false;
  state.suspend = true;
  try {
    ["windStrength", "windSpeed", "windAngle"].forEach((key) => {
      if (src[key] !== undefined) root.userData[key] = src[key];
    });

    [
      "width",
      "depth",
      "count",
      "bladeHeight",
      "bladeWidth",
      "bladeSegments",
      "terrainAmp",
      "flowerCount",
      "colorDark",
      "colorLight",
      "tipHighlight",
    ].forEach((key) => {
      if (src[key] === undefined) return;
      const before = state.params[key];
      root.userData[key] = src[key];
      if (state.params[key] !== before) needRebuild = true;
    });
  } finally {
    state.suspend = false;
  }

  // 所有参数落位后只重建一次，避免重复生成数万实例
  if (needRebuild && typeof state.rebuild === "function") state.rebuild();
}

function getStorage(root) {
  const state = root.userData.__grassField;
  if (!state) return { ...initParams };
  return { ...state.params };
}

function update(root, delta, elapsed) {
  const state = root.userData.__grassField;
  if (!state) return;
  state.uniforms.uTime.value = Number.isFinite(elapsed) ? elapsed : 0;
}

export default {
  id: "grassField",
  name: "真实草地",
  description: "纯草叶实例化草地（无地面网格）：抖动网格铺满方形区域，顶点着色器风动",
  meta,
  initParams,
  create,
  setStorage,
  getStorage,
  update,
};
