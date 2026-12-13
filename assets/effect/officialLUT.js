import * as THREE from 'three'
import { LUTPass } from 'three/examples/jsm/postprocessing/LUTPass.js'

/* 常量 */
const meta = {

    props: [

        { key: 'intensity', type: 'number', label: '调色强度', min: 0, max: 1, step: 0.01 }

    ]

}

/* 仅本文件使用 */
function createDefaultLut(size = 33) {

    const data = new Uint8Array(size * size * size * 4)

    const clamp01 = value => Math.min(1, Math.max(0, value))

    let index = 0

    for (let b = 0; b < size; b += 1) {

        for (let g = 0; g < size; g += 1) {

            for (let r = 0; r < size; r += 1) {

                const rr = r / (size - 1)

                const gg = g / (size - 1)

                const bb = b / (size - 1)

                data[index++] = Math.round(clamp01((rr - 0.5) * 1.08 + 0.5 + 0.02) * 255)

                data[index++] = Math.round(clamp01((gg - 0.5) * 1.08 + 0.5) * 255)

                data[index++] = Math.round(clamp01((bb - 0.5) * 1.08 + 0.5 - 0.02) * 255)

                data[index++] = 255

            }

        }

    }

    const texture = new THREE.Data3DTexture(data, size, size, size)

    texture.format = THREE.RGBAFormat

    texture.type = THREE.UnsignedByteType

    texture.minFilter = THREE.LinearFilter

    texture.magFilter = THREE.LinearFilter

    texture.wrapS = THREE.ClampToEdgeWrapping

    texture.wrapT = THREE.ClampToEdgeWrapping

    texture.wrapR = THREE.ClampToEdgeWrapping

    texture.unpackAlignment = 1

    texture.needsUpdate = true

    return texture

}

/* 创建 */
function install() {

    return new LUTPass({ lut: createDefaultLut(33), intensity: 1 })

}

/* 读取 */
function getStorage(pass) {

    return { intensity: pass.intensity }

}

/* 写回 */
function setStorage(pass, storage) {

    if (!storage) return

    if (storage.intensity !== undefined) pass.intensity = storage.intensity

}

/* 导出 */
export default {

    id: 'officialLUT',

    name: '官方颜色查找表',

    description: 'LUTPass。安装时带一张轻微对比的暖色三维查找表。可调混合强度。更换查找表直接设置 pass.lut',

    meta,

    install,

    getStorage,

    setStorage

}
