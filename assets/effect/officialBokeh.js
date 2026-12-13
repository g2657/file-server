import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js'

/* 常量 */
const meta = {

    props: [

        { key: 'uniforms.focus.value', type: 'number', label: '对焦距离', min: 0.01, max: 1000, step: 0.1 },

        { key: 'uniforms.aperture.value', type: 'number', label: '光圈', min: 0, max: 10, step: 0.0001 },

        { key: 'uniforms.maxblur.value', type: 'number', label: '最大模糊', min: 0, max: 0.1, step: 0.001 }

    ]

}

/* 创建 */
function install({ scene, camera }) {

    return new BokehPass(scene, camera, { focus: 10, aperture: 0.001, maxblur: 0.01 })

}

/* 读取 */
function getStorage(pass) {

    return {

        'uniforms.focus.value': pass.uniforms.focus.value,

        'uniforms.aperture.value': pass.uniforms.aperture.value,

        'uniforms.maxblur.value': pass.uniforms.maxblur.value

    }

}

/* 写回 */
function setStorage(pass, storage) {

    if (!storage) return

    if (storage['uniforms.focus.value'] !== undefined) pass.uniforms.focus.value = storage['uniforms.focus.value']

    if (storage['uniforms.aperture.value'] !== undefined) pass.uniforms.aperture.value = storage['uniforms.aperture.value']

    if (storage['uniforms.maxblur.value'] !== undefined) pass.uniforms.maxblur.value = storage['uniforms.maxblur.value']

}

/* 导出 */
export default {

    id: 'officialBokeh',

    name: '官方景深',

    description: 'BokehPass。用场景深度模糊画面，可调对焦距离、光圈和最大模糊。近远裁剪和宽高比随相机与尺寸更新',

    meta,

    install,

    getStorage,

    setStorage

}
