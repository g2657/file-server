import { SSAARenderPass } from 'three/examples/jsm/postprocessing/SSAARenderPass.js'

/* 常量 */
const meta = {

    props: [

        { key: 'sampleLevel', type: 'number', label: '采样档位', min: 0, max: 5, step: 1 },

        { key: 'unbiased', type: 'boolean', label: '抵消舍入误差' }

    ]

}

/* 档位换成整数，并限制在官方抖动表 0 到 5 */
function bind(pass) {

    let sampleLevel = 2

    Object.defineProperty(pass, 'sampleLevel', {

        configurable: true,

        get: () => sampleLevel,

        set(value) {

            const next = Math.round(Number(value))

            if (!Number.isFinite(next)) return

            sampleLevel = Math.max(0, Math.min(5, next))

        }

    })

    return pass

}

/* 创建 */
function install({ scene, camera }) {

    const pass = bind(new SSAARenderPass(scene, camera))

    pass.unbiased = true

    return pass

}

/* 读取 */
function getStorage(pass) {

    return { sampleLevel: pass.sampleLevel, unbiased: pass.unbiased }

}

/* 写回 */
function setStorage(pass, storage) {

    if (!storage) return

    if (storage.sampleLevel !== undefined) pass.sampleLevel = storage.sampleLevel

    if (storage.unbiased !== undefined) pass.unbiased = storage.unbiased

}

/* 导出 */
export default {

    id: 'officialSSAA',

    name: '官方超采样',

    description: 'SSAARenderPass。把场景抖动着多画几遍再平均。档位 0 到 5 对应 1、2、4、8、16、32 次，默认 2 即 4 次。应放在后处理最前面，因为它会重新绘制场景',

    meta,

    install,

    getStorage,

    setStorage

}
