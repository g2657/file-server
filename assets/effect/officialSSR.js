import * as THREE from 'three'
import { SSRPass } from 'three/examples/jsm/postprocessing/SSRPass.js'

/* 常量 */
const KEYS = ['output', 'opacity', 'maxDistance', 'thickness', 'blur', 'bouncing', 'distanceAttenuation', 'fresnel', 'infiniteThick']

const meta = {

    props: [

        { key: 'output', type: 'select', label: '输出模式', options: [

            { label: '合成画面', value: SSRPass.OUTPUT.Default },

            { label: '仅反射', value: SSRPass.OUTPUT.SSR },

            { label: '原始画面', value: SSRPass.OUTPUT.Beauty },

            { label: '深度', value: SSRPass.OUTPUT.Depth },

            { label: '法线', value: SSRPass.OUTPUT.Normal },

            { label: '金属度', value: SSRPass.OUTPUT.Metalness }

        ] },

        { key: 'opacity', type: 'number', label: '反射不透明度', min: 0, max: 2, step: 0.01 },

        { key: 'maxDistance', type: 'number', label: '最大距离', min: 0, max: 5000, step: 1 },

        { key: 'thickness', type: 'number', label: '表面厚度', min: 0, max: 10, step: 0.001 },

        { key: 'blur', type: 'boolean', label: '模糊反射' },

        { key: 'bouncing', type: 'boolean', label: '多次反弹' },

        { key: 'distanceAttenuation', type: 'boolean', label: '距离衰减' },

        { key: 'fresnel', type: 'boolean', label: '菲涅尔' },

        { key: 'infiniteThick', type: 'boolean', label: '无限厚度' }

    ]

}

/* 创建 */
function install({ renderer, scene, camera }) {

    const size = renderer.getSize(new THREE.Vector2())

    return new SSRPass({ renderer, scene, camera, width: size.x, height: size.y })

}

/* 读取 */
function getStorage(pass) {

    const storage = {}

    for (const key of KEYS) storage[key] = pass[key]

    return storage

}

/* 写回 */
function setStorage(pass, storage) {

    if (!storage) return

    for (const key of KEYS) {

        if (storage[key] !== undefined) pass[key] = storage[key]

    }

}

/* 导出 */
export default {

    id: 'officialSSR',

    name: '官方屏幕空间反射',

    description: 'SSRPass。默认作用于整个场景。可调输出、不透明度、距离、厚度、模糊、反弹、距离衰减、菲涅尔和无限厚度',

    meta,

    install,

    getStorage,

    setStorage

}
