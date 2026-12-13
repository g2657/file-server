import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js'

/* 导出 */
export default {

    id: 'officialSMAA',

    name: '官方 SMAA',

    description: '形态抗锯齿，没有可调参数。在线性颜色空间工作，放在颜色校正前面',

    install: () => new SMAAPass()

}
