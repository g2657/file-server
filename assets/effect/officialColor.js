import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'

/* 常量 */
const ColorShader = {

    uniforms: {

        tDiffuse: { value: null },

        brightness: { value: 0 },

        contrast: { value: 0 },

        hue: { value: 0 },

        saturation: { value: 0 }

    },

    vertexShader: /* glsl */`

        varying vec2 vUv;

        void main() {

            vUv = uv;

            gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

        }

    `,

    fragmentShader: /* glsl */`

        uniform sampler2D tDiffuse;

        uniform float brightness;

        uniform float contrast;

        uniform float hue;

        uniform float saturation;

        varying vec2 vUv;

        void main() {

            gl_FragColor = texture2D( tDiffuse, vUv );

            float angle = hue * 3.14159265;

            float s = sin( angle );

            float c = cos( angle );

            vec3 weights = ( vec3( 2.0 * c, -sqrt( 3.0 ) * s - c, sqrt( 3.0 ) * s - c ) + 1.0 ) / 3.0;

            gl_FragColor.rgb = vec3(

                dot( gl_FragColor.rgb, weights.xyz ),

                dot( gl_FragColor.rgb, weights.zxy ),

                dot( gl_FragColor.rgb, weights.yzx )

            );

            float average = ( gl_FragColor.r + gl_FragColor.g + gl_FragColor.b ) / 3.0;

            float sat = min( saturation, 0.99 );

            if ( sat > 0.0 ) {

                gl_FragColor.rgb += ( average - gl_FragColor.rgb ) * ( 1.0 - 1.0 / ( 1.001 - sat ) );

            } else {

                gl_FragColor.rgb += ( average - gl_FragColor.rgb ) * ( -sat );

            }

            gl_FragColor.rgb += brightness;

            float con = min( contrast, 0.99 );

            if ( con > 0.0 ) {

                gl_FragColor.rgb = ( gl_FragColor.rgb - 0.5 ) / ( 1.0 - con ) + 0.5;

            } else {

                gl_FragColor.rgb = ( gl_FragColor.rgb - 0.5 ) * ( 1.0 + con ) + 0.5;

            }

        }

    `

}

const meta = {

    props: [

        { key: 'uniforms.brightness.value', type: 'number', label: '亮度', min: -2, max: 2, step: 0.01 },

        { key: 'uniforms.contrast.value', type: 'number', label: '对比度', min: -1, max: 1, step: 0.01 },

        { key: 'uniforms.hue.value', type: 'number', label: '色相', min: -1, max: 1, step: 0.01 },

        { key: 'uniforms.saturation.value', type: 'number', label: '饱和度', min: -1, max: 1, step: 0.01 }

    ]

}

/* 创建 */
function install() {

    return new ShaderPass(ColorShader)

}

/* 读取 */
function getStorage(pass) {

    return {

        'uniforms.brightness.value': pass.uniforms.brightness.value,

        'uniforms.contrast.value': pass.uniforms.contrast.value,

        'uniforms.hue.value': pass.uniforms.hue.value,

        'uniforms.saturation.value': pass.uniforms.saturation.value

    }

}

/* 写回 */
function setStorage(pass, storage) {

    if (!storage) return

    if (storage['uniforms.brightness.value'] !== undefined) pass.uniforms.brightness.value = storage['uniforms.brightness.value']

    if (storage['uniforms.contrast.value'] !== undefined) pass.uniforms.contrast.value = storage['uniforms.contrast.value']

    if (storage['uniforms.hue.value'] !== undefined) pass.uniforms.hue.value = storage['uniforms.hue.value']

    if (storage['uniforms.saturation.value'] !== undefined) pass.uniforms.saturation.value = storage['uniforms.saturation.value']

}

/* 导出 */
export default {

    id: 'officialColor',

    name: '官方色彩调节',

    description: '先调色相和饱和度，再调亮度和对比度。0 是原图。色相 -1 到 1 转满一圈。对比度和饱和度接近 1 会非常极端，计算上不能再往上',

    meta,

    install,

    getStorage,

    setStorage

}
