import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { RGBShiftShader } from 'three/examples/jsm/shaders/RGBShiftShader.js'

/* 常量 */
const meta = {

    props: [

        { key: 'uniforms.amount.value', type: 'number', label: '色差偏移', min: 0, max: 0.05, step: 0.0005 },

        { key: 'uniforms.angle.value', type: 'number', label: '偏移角度', min: 0, max: Math.PI * 2, step: 0.01 }

    ]

}

/* 创建 */
function install() {

    const pass = new ShaderPass(RGBShiftShader)

    pass.uniforms.amount.value = 0.0015

    return pass

}

/* 读取 */
function getStorage(pass) {

    return {

        'uniforms.amount.value': pass.uniforms.amount.value,

        'uniforms.angle.value': pass.uniforms.angle.value

    }

}

/* 写回 */
function setStorage(pass, storage) {

    if (!storage) return

    if (storage['uniforms.amount.value'] !== undefined) pass.uniforms.amount.value = storage['uniforms.amount.value']

    if (storage['uniforms.angle.value'] !== undefined) pass.uniforms.angle.value = storage['uniforms.angle.value']

}

/* 导出 */
export default {

    id: 'officialRgbShift',

    name: '官方 RGB 色差',

    description: 'RGBShiftShader。可调偏移量和角度，角度单位为弧度',

    meta,

    install,

    getStorage,

    setStorage

}
