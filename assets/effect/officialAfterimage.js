import { AfterimagePass } from 'three/examples/jsm/postprocessing/AfterimagePass.js'

/* 常量 */
const meta = {

    props: [

        { key: 'damp', type: 'number', label: '残影衰减', min: 0, max: 0.99, step: 0.01 }

    ]

}

/* 创建 */
function install() {

    return new AfterimagePass(0.92)

}

/* 读取 */
function getStorage(pass) {

    return { damp: pass.damp }

}

/* 写回 */
function setStorage(pass, storage) {

    if (!storage) return

    if (storage.damp !== undefined) pass.damp = storage.damp

}

/* 导出 */
export default {

    id: 'officialAfterimage',

    name: '官方残影',

    description: 'AfterimagePass。damp 越大残影越长，1 会永远不消退，所以上限为 0.99',

    meta,

    install,

    getStorage,

    setStorage

}
