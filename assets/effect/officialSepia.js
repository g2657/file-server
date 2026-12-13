import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { SepiaShader } from 'three/examples/jsm/shaders/SepiaShader.js'

/* 常量 */
const meta = {

    props: [

        { key: 'uniforms.amount.value', type: 'number', label: '怀旧强度', min: 0, max: 2, step: 0.01 }

    ]

}

/* 创建 */
function install() {

    return new ShaderPass(SepiaShader)

}

/* 读取 */
function getStorage(pass) {

    return { 'uniforms.amount.value': pass.uniforms.amount.value }

}

/* 写回 */
function setStorage(pass, storage) {

    if (!storage) return

    if (storage['uniforms.amount.value'] !== undefined) pass.uniforms.amount.value = storage['uniforms.amount.value']

}

/* 导出 */
export default {

    id: 'officialSepia',

    name: '官方怀旧色调',

    description: 'SepiaShader。可调怀旧强度，1 为完全怀旧',

    meta,

    install,

    getStorage,

    setStorage

}
