import { FilmPass } from 'three/examples/jsm/postprocessing/FilmPass.js'

/* 常量 */
const meta = {

    props: [

        { key: 'uniforms.intensity.value', type: 'number', label: '胶片颗粒', min: 0, max: 1, step: 0.01 },

        { key: 'uniforms.grayscale.value', type: 'boolean', label: '灰度画面' }

    ]

}

/* 创建 */
function install() {

    return new FilmPass(0.15, false)

}

/* 读取 */
function getStorage(pass) {

    return {

        'uniforms.intensity.value': pass.uniforms.intensity.value,

        'uniforms.grayscale.value': pass.uniforms.grayscale.value

    }

}

/* 写回 */
function setStorage(pass, storage) {

    if (!storage) return

    if (storage['uniforms.intensity.value'] !== undefined) pass.uniforms.intensity.value = storage['uniforms.intensity.value']

    if (storage['uniforms.grayscale.value'] !== undefined) pass.uniforms.grayscale.value = storage['uniforms.grayscale.value']

}

/* 导出 */
export default {

    id: 'officialFilm',

    name: '官方胶片颗粒',

    description: 'FilmPass。可调颗粒强度和灰度',

    meta,

    install,

    getStorage,

    setStorage

}
