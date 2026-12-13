import { SSAOPass } from 'three/examples/jsm/postprocessing/SSAOPass.js'

/* 常量 */
const initParams = { kernelSize: 32 }

const meta = {

    init: [

        { key: 'kernelSize', type: 'number', label: '采样核数量', min: 1, max: 64, step: 1 }

    ],

    props: [

        { key: 'output', type: 'select', label: '输出模式', options: [

            { label: '合成画面', value: SSAOPass.OUTPUT.Default },

            { label: '仅遮蔽', value: SSAOPass.OUTPUT.SSAO },

            { label: '模糊', value: SSAOPass.OUTPUT.Blur },

            { label: '深度', value: SSAOPass.OUTPUT.Depth },

            { label: '法线', value: SSAOPass.OUTPUT.Normal }

        ] },

        { key: 'kernelRadius', type: 'number', label: '采样半径', min: 0, max: 100, step: 0.5 },

        { key: 'minDistance', type: 'number', label: '最小距离', min: 0, max: 10, step: 0.001 },

        { key: 'maxDistance', type: 'number', label: '最大距离', min: 0, max: 50, step: 0.01 }

    ]

}

/* 创建 */
function install({ scene, camera }) {

    const kernelSize = Math.max(1, Math.round(initParams.kernelSize))

    return new SSAOPass(scene, camera, undefined, undefined, kernelSize)

}

/* 读取 */
function getStorage(pass) {

    return {

        output: pass.output,

        kernelRadius: pass.kernelRadius,

        minDistance: pass.minDistance,

        maxDistance: pass.maxDistance

    }

}

/* 写回 */
function setStorage(pass, storage) {

    if (!storage) return

    if (storage.output !== undefined) pass.output = storage.output

    if (storage.kernelRadius !== undefined) pass.kernelRadius = storage.kernelRadius

    if (storage.minDistance !== undefined) pass.minDistance = storage.minDistance

    if (storage.maxDistance !== undefined) pass.maxDistance = storage.maxDistance

}

/* 导出 */
export default {

    id: 'officialSSAO',

    name: '官方屏幕空间遮蔽',

    description: 'SSAOPass。采样核数量只能在安装前确定。可调输出、采样半径和距离。宽高由通道尺寸同步',

    initParams,

    meta,

    install,

    getStorage,

    setStorage

}
