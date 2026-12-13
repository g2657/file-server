import * as THREE from 'three'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'

/* 常量 */
const meta = {

    props: [

        { key: 'strength', type: 'number', label: '泛光强度', min: 0, max: 10, step: 0.01 },

        { key: 'radius', type: 'number', label: '扩散半径', min: 0, max: 2, step: 0.01 },

        { key: 'threshold', type: 'number', label: '亮度阈值', min: 0, max: 2, step: 0.01 }

    ]

}

/* 创建 */
function install({ renderer }) {

    const size = renderer.getSize(new THREE.Vector2())

    return new UnrealBloomPass(size, 0.6, 0.4, 0.85)

}

/* 读取 */
function getStorage(pass) {

    return {

        strength: pass.strength,

        radius: pass.radius,

        threshold: pass.threshold

    }

}

/* 写回 */
function setStorage(pass, storage) {

    if (!storage) return

    if (storage.strength !== undefined) pass.strength = storage.strength

    if (storage.radius !== undefined) pass.radius = storage.radius

    if (storage.threshold !== undefined) pass.threshold = storage.threshold

}

/* 导出 */
export default {

    id: 'officialBloom',

    name: '官方泛光',

    description: 'UnrealBloomPass。可调强度、扩散半径和亮度阈值，分辨率随渲染器变化',

    meta,

    install,

    getStorage,

    setStorage

}
