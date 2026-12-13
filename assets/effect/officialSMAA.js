import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js'

/* 常量 */
const meta = {

    props: [

        { key: 'threshold', type: 'number', label: '边缘阈值', min: 0, max: 1, step: 0.01 },

        { key: 'searchSteps', type: 'number', label: '搜索步数', min: 1, max: 128, step: 1 }

    ]

}

/* 仅本文件使用 */
function material(pass, newer, older) {

    return pass[newer] || pass[older]

}

function bind(pass) {

    let threshold = 0.1

    let searchSteps = 8

    const apply = () => {

        const edges = material(pass, '_materialEdges', 'materialEdges')

        const weights = material(pass, '_materialWeights', 'materialWeights')

        if (edges) {

            edges.defines.SMAA_THRESHOLD = String(threshold)

            edges.needsUpdate = true

        }

        if (weights) {

            weights.defines.SMAA_MAX_SEARCH_STEPS = String(Math.max(1, Math.round(searchSteps)))

            weights.needsUpdate = true

        }

    }

    Object.defineProperty(pass, 'threshold', {

        configurable: true,

        get: () => threshold,

        set(value) {

            const next = Number(value)

            if (!Number.isFinite(next)) return

            threshold = next

            apply()

        }

    })

    Object.defineProperty(pass, 'searchSteps', {

        configurable: true,

        get: () => searchSteps,

        set(value) {

            const next = Number(value)

            if (!Number.isFinite(next)) return

            searchSteps = Math.max(1, Math.min(128, Math.round(next)))

            apply()

        }

    })

    return pass

}

/* 创建 */
function install() {

    return bind(new SMAAPass())

}

/* 读取 */
function getStorage(pass) {

    return {

        threshold: pass.threshold,

        searchSteps: pass.searchSteps

    }

}

/* 写回 */
function setStorage(pass, storage) {

    if (!storage) return

    if (storage.threshold !== undefined) pass.threshold = storage.threshold

    if (storage.searchSteps !== undefined) pass.searchSteps = storage.searchSteps

}

/* 导出 */
export default {

    id: 'officialSMAA',

    name: '官方 SMAA',

    description: '形态抗锯齿。边缘阈值越低找到的边缘越多，搜索步数越高边缘找得越远。分辨率在 setSize 里更新，放在颜色校正前面',

    meta,

    install,

    getStorage,

    setStorage

}
