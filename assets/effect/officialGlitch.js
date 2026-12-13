import { GlitchPass } from 'three/examples/jsm/postprocessing/GlitchPass.js'

/* 常量 */
const meta = {

    props: [

        { key: 'goWild', type: 'boolean', label: '持续故障' }

    ]

}

/* 创建 */
function install() {

    const pass = new GlitchPass()

    pass.goWild = false

    return pass

}

/* 读取 */
function getStorage(pass) {

    return { goWild: pass.goWild }

}

/* 写回 */
function setStorage(pass, storage) {

    if (!storage) return

    if (storage.goWild !== undefined) pass.goWild = storage.goWild

}

/* 导出 */
export default {

    id: 'officialGlitch',

    name: '官方故障',

    description: 'GlitchPass。关闭时间歇故障，开启后每帧持续故障。位移和色差由通道自己随机，不对外暴露',

    meta,

    install,

    getStorage,

    setStorage

}
