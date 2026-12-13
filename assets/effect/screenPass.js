import * as THREE from 'three'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'

class ScreenMaskPass extends ShaderPass {

    constructor() {

        super({

            name: 'ScreenMaskShader',

            uniforms: {

                tDiffuse: { value: null },

                opacity: { value: 1.0 },

                intensity: { value: 1.0 },

                maskColor: { value: new THREE.Color(1, 1, 1) },

                R: { value: 0.2 },

                sr: { value: 1.2 }

            },

            vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
                }
            `,

            fragmentShader: `
                uniform float opacity;
                uniform float intensity;
                uniform sampler2D tDiffuse;
                uniform vec3 maskColor;
                uniform float R;
                uniform float sr;
                varying vec2 vUv;
                void main() {
                    // 阴影颜色
                    vec4 texel = texture2D( tDiffuse, vUv );
                    // 距离中心的距离
                    float dist = sqrt((vUv.x-0.5)*(vUv.x-0.5)+(vUv.y-0.5)*(vUv.y-0.5));
                    // 渐变, sr 是开始黑色参数
                    float rr = (sr - smoothstep(R, R + 0.5, dist));
                    // 叠加黑色
                    texel *= vec4(maskColor * rr * vec3(intensity,intensity,intensity), 1.0);
                    gl_FragColor = opacity * texel;
                }
            `
        })

    }

}

function install() {

    const screenMaskPass = new ScreenMaskPass()

    screenMaskPass.enabled = false

    return screenMaskPass

}

/* 屏幕遮罩存储 */
function getStorage(screenMaskPass) {

    if (!screenMaskPass) return

    const { uniforms } = screenMaskPass

    return {

        intensity: uniforms.intensity.value,

        maskColor: uniforms.maskColor.value.getHex(),

        R: uniforms.R.value,

        sr: uniforms.sr.value

    }

}

/* 设置屏幕遮罩存储 */
function setStorage(screenMaskPass, storage) {

    if (!screenMaskPass) return

    const { uniforms } = screenMaskPass

    if (!storage) return

    uniforms.intensity.value = storage.intensity

    uniforms.maskColor.value.set(storage.maskColor)

    uniforms.R.value = storage.R

    uniforms.sr.value = storage.sr

}

/* 屏幕遮罩控制面板 */
function setPanel(screenMaskPass, folder) {

    const { uniforms } = screenMaskPass

    folder.addHexColor(uniforms.maskColor.value).name('颜色')

    folder.add(uniforms.intensity, 'value').name('强度')

    folder.add(uniforms.R, 'value').name('半径')

    folder.add(uniforms.sr, 'value').name('sr参数')

}

const meta = {

    init: [],

    props: [

        { key: 'uniforms.maskColor.value', type: 'color', label: '颜色' },

        { key: 'uniforms.intensity.value', type: 'number', label: '强度', min: 0, max: 10, step: 0.01 },

        { key: 'uniforms.R.value', type: 'number', label: '半径', min: 0, max: 5, step: 0.01 },

        { key: 'uniforms.sr.value', type: 'number', label: 'sr参数', min: 0, max: 10, step: 0.01 }

    ]

}

export default { id: 'screenMaskPass', name: '屏幕遮罩', install, getStorage, setStorage, setPanel, meta }