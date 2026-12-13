import { HalftonePass } from 'three/examples/jsm/postprocessing/HalftonePass.js'

/* 常量 */
const KEYS = ['shape', 'radius', 'rotateR', 'rotateG', 'rotateB', 'scatter', 'blending', 'blendingMode', 'greyscale', 'disable']

const meta = {

    props: [

        { key: 'uniforms.shape.value', type: 'select', label: '网点形状', options: [

            { label: '圆点', value: 1 },

            { label: '椭圆', value: 2 },

            { label: '线条', value: 3 },

            { label: '方块', value: 4 },

            { label: '菱形', value: 5 }

        ] },

        { key: 'uniforms.radius.value', type: 'number', label: '网点半径', min: 1, max: 100, step: 0.5 },

        { key: 'uniforms.rotateR.value', type: 'number', label: '红通道角度', min: 0, max: Math.PI * 2, step: 0.01 },

        { key: 'uniforms.rotateG.value', type: 'number', label: '绿通道角度', min: 0, max: Math.PI * 2, step: 0.01 },

        { key: 'uniforms.rotateB.value', type: 'number', label: '蓝通道角度', min: 0, max: Math.PI * 2, step: 0.01 },

        { key: 'uniforms.scatter.value', type: 'number', label: '散射强度', min: 0, max: 5, step: 0.01 },

        { key: 'uniforms.blending.value', type: 'number', label: '混合强度', min: 0, max: 5, step: 0.01 },

        { key: 'uniforms.blendingMode.value', type: 'select', label: '混合模式', options: [

            { label: '线性', value: 1 },

            { label: '正片叠底', value: 2 },

            { label: '相加', value: 3 },

            { label: '变亮', value: 4 },

            { label: '变暗', value: 5 }

        ] },

        { key: 'uniforms.greyscale.value', type: 'boolean', label: '灰度' },

        { key: 'uniforms.disable.value', type: 'boolean', label: '禁用网点' }

    ]

}

/* 创建 */
function install() {

    return new HalftonePass({

        shape: 1,

        radius: 4,

        rotateR: Math.PI / 12,

        rotateG: Math.PI / 12 * 2,

        rotateB: Math.PI / 12 * 3,

        scatter: 0,

        blending: 1,

        blendingMode: 1,

        greyscale: false,

        disable: false

    })

}

/* 读取 */
function getStorage(pass) {

    const storage = {}

    for (const key of KEYS) storage['uniforms.' + key + '.value'] = pass.uniforms[key].value

    return storage

}

/* 写回 */
function setStorage(pass, storage) {

    if (!storage) return

    for (const key of KEYS) {

        const value = storage['uniforms.' + key + '.value']

        if (value !== undefined) pass.uniforms[key].value = value

    }

}

/* 导出 */
export default {

    id: 'officialHalftone',

    name: '官方半色调',

    description: 'HalftonePass。可调网点形状、半径、三通道角度、散射和混合。宽高由通道尺寸写入，不对外暴露',

    meta,

    install,

    getStorage,

    setStorage

}
