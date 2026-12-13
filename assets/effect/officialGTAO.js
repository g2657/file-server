import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js'

/* 常量 */
const meta = {

    props: [

        { key: 'output', type: 'select', label: '输出模式', options: [

            { label: '合成画面', value: GTAOPass.OUTPUT.Default },

            { label: '关闭', value: GTAOPass.OUTPUT.Off },

            { label: '原始画面', value: GTAOPass.OUTPUT.Diffuse },

            { label: '深度', value: GTAOPass.OUTPUT.Depth },

            { label: '法线', value: GTAOPass.OUTPUT.Normal },

            { label: '仅遮蔽', value: GTAOPass.OUTPUT.AO },

            { label: '降噪结果', value: GTAOPass.OUTPUT.Denoise }

        ] },

        { key: 'blendIntensity', type: 'number', label: '混合强度', min: 0, max: 10, step: 0.01 },

        { key: 'radius', type: 'number', label: '采样半径', min: 0, max: 100, step: 0.01 },

        { key: 'distanceExponent', type: 'number', label: '距离指数', min: 0, max: 8, step: 0.01 },

        { key: 'thickness', type: 'number', label: '厚度', min: 0, max: 20, step: 0.01 },

        { key: 'distanceFallOff', type: 'number', label: '距离衰减', min: 0, max: 10, step: 0.01 },

        { key: 'scale', type: 'number', label: '缩放', min: 0, max: 10, step: 0.01 },

        { key: 'samples', type: 'number', label: '采样数', min: 1, max: 64, step: 1 },

        { key: 'screenSpaceRadius', type: 'boolean', label: '屏幕空间半径' },

        { key: 'denoiseLumaPhi', type: 'number', label: '降噪亮度', min: 0, max: 50, step: 0.1 },

        { key: 'denoiseDepthPhi', type: 'number', label: '降噪深度', min: 0, max: 20, step: 0.1 },

        { key: 'denoiseNormalPhi', type: 'number', label: '降噪法线', min: 0, max: 20, step: 0.1 },

        { key: 'denoiseRadius', type: 'number', label: '降噪半径', min: 0, max: 64, step: 0.5 },

        { key: 'denoiseRings', type: 'number', label: '降噪环数', min: 1, max: 16, step: 1 },

        { key: 'denoiseRadiusExponent', type: 'number', label: '降噪指数', min: 0, max: 8, step: 0.1 },

        { key: 'denoiseSamples', type: 'number', label: '降噪采样', min: 1, max: 64, step: 1 }

    ]

}

/* 采样数和降噪采样会改着色器宏，必须走官方更新函数 */
function bind(pass) {

    const ao = pass.gtaoMaterial

    const denoise = pass.pdMaterial

    const number = (value, fallback) => {

        const next = Number(value)

        return Number.isFinite(next) ? next : fallback

    }

    const integer = (value, min, max, fallback) => {

        const next = Math.round(Number(value))

        if (!Number.isFinite(next)) return fallback

        return Math.max(min, Math.min(max, next))

    }

    const field = (key, get, set) => {

        Object.defineProperty(pass, key, { configurable: true, get, set })

    }

    field('radius', () => ao.uniforms.radius.value, value => { ao.uniforms.radius.value = number(value, ao.uniforms.radius.value) })

    field('distanceExponent', () => ao.uniforms.distanceExponent.value, value => { ao.uniforms.distanceExponent.value = number(value, ao.uniforms.distanceExponent.value) })

    field('thickness', () => ao.uniforms.thickness.value, value => { ao.uniforms.thickness.value = number(value, ao.uniforms.thickness.value) })

    field('distanceFallOff', () => ao.uniforms.distanceFallOff.value, value => { ao.uniforms.distanceFallOff.value = number(value, ao.uniforms.distanceFallOff.value) })

    field('scale', () => ao.uniforms.scale.value, value => { ao.uniforms.scale.value = number(value, ao.uniforms.scale.value) })

    field('samples', () => ao.defines.SAMPLES, value => {

        const next = integer(value, 1, 64, ao.defines.SAMPLES)

        if (next !== ao.defines.SAMPLES) pass.updateGtaoMaterial({ samples: next })

    })

    field('screenSpaceRadius', () => ao.defines.SCREEN_SPACE_RADIUS === 1, value => {

        const next = Boolean(value)

        if (next !== (ao.defines.SCREEN_SPACE_RADIUS === 1)) pass.updateGtaoMaterial({ screenSpaceRadius: next })

    })

    field('denoiseLumaPhi', () => denoise.uniforms.lumaPhi.value, value => { denoise.uniforms.lumaPhi.value = number(value, denoise.uniforms.lumaPhi.value) })

    field('denoiseDepthPhi', () => denoise.uniforms.depthPhi.value, value => { denoise.uniforms.depthPhi.value = number(value, denoise.uniforms.depthPhi.value) })

    field('denoiseNormalPhi', () => denoise.uniforms.normalPhi.value, value => { denoise.uniforms.normalPhi.value = number(value, denoise.uniforms.normalPhi.value) })

    field('denoiseRadius', () => denoise.uniforms.radius.value, value => { denoise.uniforms.radius.value = number(value, denoise.uniforms.radius.value) })

    field('denoiseRings', () => pass.pdRings, value => {

        const next = integer(value, 1, 16, pass.pdRings)

        if (next !== pass.pdRings) pass.updatePdMaterial({ rings: next })

    })

    field('denoiseRadiusExponent', () => pass.pdRadiusExponent, value => {

        const next = number(value, pass.pdRadiusExponent)

        if (next !== pass.pdRadiusExponent) pass.updatePdMaterial({ radiusExponent: next })

    })

    field('denoiseSamples', () => pass.pdSamples, value => {

        const next = integer(value, 1, 64, pass.pdSamples)

        if (next !== pass.pdSamples) pass.updatePdMaterial({ samples: next })

    })

    return pass

}

const STORAGE_KEYS = ['output', 'blendIntensity', 'radius', 'distanceExponent', 'thickness', 'distanceFallOff', 'scale', 'samples', 'screenSpaceRadius', 'denoiseLumaPhi', 'denoiseDepthPhi', 'denoiseNormalPhi', 'denoiseRadius', 'denoiseRings', 'denoiseRadiusExponent', 'denoiseSamples']

/* 创建 */
function install({ scene, camera }) {

    return bind(new GTAOPass(scene, camera))

}

/* 读取 */
function getStorage(pass) {

    const storage = {}

    for (const key of STORAGE_KEYS) storage[key] = pass[key]

    return storage

}

/* 写回 */
function setStorage(pass, storage) {

    if (!storage) return

    for (const key of STORAGE_KEYS) {

        if (storage[key] !== undefined) pass[key] = storage[key]

    }

}

/* 导出 */
export default {

    id: 'officialGTAO',

    name: '官方地面环境遮蔽',

    description: 'GTAOPass。比环境遮蔽更干净，也更贵。采样数、降噪环数和降噪采样会重编着色器。默认合成到画面上',

    meta,

    install,

    getStorage,

    setStorage

}
