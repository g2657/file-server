import { SAOPass } from 'three/examples/jsm/postprocessing/SAOPass.js'

/* 常量 */
const PARAM_KEYS = ['output', 'saoBias', 'saoIntensity', 'saoScale', 'saoKernelRadius', 'saoMinResolution', 'saoBlur', 'saoBlurRadius', 'saoBlurStdDev', 'saoBlurDepthCutoff']

const meta = {

    props: [

        { key: 'params.output', type: 'select', label: '输出模式', options: [

            { label: '合成画面', value: SAOPass.OUTPUT.Default },

            { label: '仅遮蔽', value: SAOPass.OUTPUT.SAO },

            { label: '法线', value: SAOPass.OUTPUT.Normal }

        ] },

        { key: 'params.saoBias', type: 'number', label: '偏移', min: 0, max: 1, step: 0.001 },

        { key: 'params.saoIntensity', type: 'number', label: '强度', min: 0, max: 1, step: 0.01 },

        { key: 'params.saoScale', type: 'number', label: '缩放', min: 0, max: 100, step: 0.1 },

        { key: 'params.saoKernelRadius', type: 'number', label: '采样半径', min: 1, max: 200, step: 1 },

        { key: 'params.saoMinResolution', type: 'number', label: '最小分辨率', min: 0, max: 1, step: 0.0001 },

        { key: 'params.saoBlur', type: 'boolean', label: '开启模糊' },

        { key: 'params.saoBlurRadius', type: 'number', label: '模糊半径', min: 0, max: 32, step: 1 },

        { key: 'params.saoBlurStdDev', type: 'number', label: '模糊标准差', min: 0, max: 32, step: 0.5 },

        { key: 'params.saoBlurDepthCutoff', type: 'number', label: '模糊深度阈值', min: 0, max: 0.1, step: 0.001 }

    ]

}

/* 创建 */
function install({ scene, camera }) {

    return new SAOPass(scene, camera)

}

/* 读取 */
function getStorage(pass) {

    const storage = {}

    for (const key of PARAM_KEYS) storage['params.' + key] = pass.params[key]

    return storage

}

/* 写回 */
function setStorage(pass, storage) {

    if (!storage) return

    for (const key of PARAM_KEYS) {

        const value = storage['params.' + key]

        if (value !== undefined) pass.params[key] = value

    }

}

/* 导出 */
export default {

    id: 'officialSAO',

    name: '官方环境光遮蔽',

    description: 'SAOPass。可调输出、强度、半径和模糊。分辨率随通道尺寸更新',

    meta,

    install,

    getStorage,

    setStorage

}
