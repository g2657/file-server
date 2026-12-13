import { TAARenderPass } from 'three/examples/jsm/postprocessing/TAARenderPass.js'

/* 常量 */
const meta = {

    props: [

        { key: 'accumulate', type: 'boolean', label: '逐帧累积' },

        { key: 'sampleLevel', type: 'number', label: '每帧档位', min: 0, max: 5, step: 1 },

        { key: 'unbiased', type: 'boolean', label: '抵消舍入误差' }

    ]

}

/* 档位限制在 0 到 5，改参数时重新开始累积 */
function bind(pass) {

    let sampleLevel = 0

    let accumulate = true

    Object.defineProperty(pass, 'sampleLevel', {

        configurable: true,

        get: () => sampleLevel,

        set(value) {

            const next = Math.round(Number(value))

            if (!Number.isFinite(next)) return

            const level = Math.max(0, Math.min(5, next))

            if (level !== sampleLevel) pass.accumulateIndex = -1

            sampleLevel = level

        }

    })

    Object.defineProperty(pass, 'accumulate', {

        configurable: true,

        get: () => accumulate,

        set(value) {

            const next = Boolean(value)

            if (next !== accumulate) pass.accumulateIndex = -1

            accumulate = next

        }

    })

    return pass

}

/* 创建 */
function install({ scene, camera }) {

    const pass = bind(new TAARenderPass(scene, camera))

    pass.unbiased = true

    return pass

}

/* 读取 */
function getStorage(pass) {

    return {

        accumulate: pass.accumulate,

        sampleLevel: pass.sampleLevel,

        unbiased: pass.unbiased

    }

}

/* 写回 */
function setStorage(pass, storage) {

    if (!storage) return

    if (storage.accumulate !== undefined) pass.accumulate = storage.accumulate

    if (storage.sampleLevel !== undefined) pass.sampleLevel = storage.sampleLevel

    if (storage.unbiased !== undefined) pass.unbiased = storage.unbiased

}

/* 导出 */
export default {

    id: 'officialTAA',

    name: '官方时间抗锯齿',

    description: 'TAARenderPass。静止时把抖动采样逐帧累积，每帧次数为 2 的档位次方，档位 0 到 5。累积关掉就退回超采样。画面一动会拖影，官方没有运动重投影。放在后处理最前面，因为它会重新绘制场景',

    meta,

    install,

    getStorage,

    setStorage

}
