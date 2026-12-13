import { FXAAPass } from 'three/examples/jsm/postprocessing/FXAAPass.js'

/* 常量 */
const meta = {

    props: [

        { key: 'uniforms.contrastThreshold.value', type: 'number', label: '对比阈值', min: 0, max: 1, step: 0.001 },

        { key: 'uniforms.relativeThreshold.value', type: 'number', label: '相对阈值', min: 0, max: 1, step: 0.001 },

        { key: 'uniforms.subpixelBlending.value', type: 'number', label: '亚像素混合', min: 0, max: 2, step: 0.01 }

    ]

}

const HOOKS = [

    ['contrastThreshold', '_ContrastThreshold', 0.0312],

    ['relativeThreshold', '_RelativeThreshold', 0.063],

    ['subpixelBlending', '_SubpixelBlending', 1]

]

/* 仅本文件使用 */
function hookShader(pass) {

    const material = pass.material

    let shader = material.fragmentShader

    for (const [uniform, local, fallback] of HOOKS) {

        const pattern = new RegExp(`float\\s+${local}\\s*=\\s*([0-9.]+)\\s*;`)

        const found = shader.match(pattern)

        const value = found ? Number(found[1]) : fallback

        material.uniforms[uniform] = { value }

        if (found) shader = shader.replace(pattern, `uniform float ${uniform};\n\tfloat ${local} = ${uniform};`)

    }

    material.fragmentShader = shader

    material.needsUpdate = true

    return pass

}

/* 创建 */
function install() {

    return hookShader(new FXAAPass())

}

/* 读取 */
function getStorage(pass) {

    return {

        'uniforms.contrastThreshold.value': pass.uniforms.contrastThreshold.value,

        'uniforms.relativeThreshold.value': pass.uniforms.relativeThreshold.value,

        'uniforms.subpixelBlending.value': pass.uniforms.subpixelBlending.value

    }

}

/* 写回 */
function setStorage(pass, storage) {

    if (!storage) return

    if (storage['uniforms.contrastThreshold.value'] !== undefined) pass.uniforms.contrastThreshold.value = storage['uniforms.contrastThreshold.value']

    if (storage['uniforms.relativeThreshold.value'] !== undefined) pass.uniforms.relativeThreshold.value = storage['uniforms.relativeThreshold.value']

    if (storage['uniforms.subpixelBlending.value'] !== undefined) pass.uniforms.subpixelBlending.value = storage['uniforms.subpixelBlending.value']

}

/* 导出 */
export default {

    id: 'officialFXAA',

    name: '官方 FXAA',

    description: '快速近似抗锯齿。对比阈值和相对阈值越低处理的边缘越多，亚像素混合为 0 时只沿边缘平滑。分辨率在 setSize 里更新，放在颜色校正前面',

    meta,

    install,

    getStorage,

    setStorage

}
