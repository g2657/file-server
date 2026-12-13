import { FXAAPass } from 'three/examples/jsm/postprocessing/FXAAPass.js'

/* 导出 */
export default {

    id: 'officialFXAA',

    name: '官方 FXAA',

    description: '快速近似抗锯齿，没有可调参数。分辨率在 setSize 里更新，放在颜色校正前面',

    install: () => new FXAAPass()

}
