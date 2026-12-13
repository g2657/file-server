import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { VignetteShader } from 'three/examples/jsm/shaders/VignetteShader.js'

/* 常量 */
const meta = {

    props: [

        { key: 'uniforms.offset.value', type: 'number', label: '暗角起始', min: 0, max: 10, step: 0.01 },

        { key: 'uniforms.darkness.value', type: 'number', label: '暗角强度', min: 0, max: 10, step: 0.01 }

    ]

}

/* 创建 */
function install() {

    const pass = new ShaderPass(VignetteShader)

    pass.uniforms.offset.value = 1

    pass.uniforms.darkness.value = 1

    return pass

}

/* 读取 */
function getStorage(pass) {

    return {

        'uniforms.offset.value': pass.uniforms.offset.value,

        'uniforms.darkness.value': pass.uniforms.darkness.value

    }

}

/* 写回 */
function setStorage(pass, storage) {

    if (!storage) return

    if (storage['uniforms.offset.value'] !== undefined) pass.uniforms.offset.value = storage['uniforms.offset.value']

    if (storage['uniforms.darkness.value'] !== undefined) pass.uniforms.darkness.value = storage['uniforms.darkness.value']

}

/* 导出 */
export default {

    id: 'officialVignette',

    name: '官方暗角',

    description: 'VignetteShader。可调暗角起始和强度',

    meta,

    install,

    getStorage,

    setStorage

}
