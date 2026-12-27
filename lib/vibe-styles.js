// ============================================================================
// lib/vibe-styles.js · 高审美 Vibe Motion 视频风格母本库 × DSH ctx.llm 实时推演引擎 (v2.11)
// ----------------------------------------------------------------------------
// 设计准则（SH4 / 4.4 / P7）：
//   1. 无会话污染：直连宿主 ctx.get('llm') 单次无状态推演，严禁调用 sessions.create
//   2. 25 款高审美母本（5 大分类 × 每类 5 种互异 motionArchetype × 亮暗均衡）
//   3. 去伪硬规则：全部运动提示改为生动性格描述，不写死 cubic-bezier/错峰秒数/像素值
//   4. 批次多样性硬校验：同一批 5 张卡强制 motionArchetype 互不相同 + all 模式亮暗各 >= 2
//   5. 兼容性保护：推理模型选 low/minimal 且删 temperature；非推理模型设 0.9
// ============================================================================
import { randomInt } from 'node:crypto'

export const VIBE_CATEGORIES = [
  { id: 'all', label: '全部' },
  { id: 'tech', label: '先锋科技' },
  { id: 'kinetic', label: '动态排印' },
  { id: 'analog', label: '质感胶片' },
  { id: 'geo', label: '几何数理' },
  { id: 'art', label: '治愈艺术' },
]

export const VIBE_MOTION_ARCHETYPES = [
  'bento_spring',
  'linear_beam',
  'dot_matrix',
  'riso_grain',
  'kinetic_type',
  'topo_geometry',
  'iso_diorama',
  'liquid_chrome',
  'film_shutter',
  'ink_kintsugi',
]

export const VALID_BASE_STYLE_IDS = [
  'apple_spatial',
  'precision_geek',
  'kinetic_editorial',
  'concept_morph',
  'shader_cinema',
  'custom_dna',
]

const CATEGORY_TO_BASE_STYLE = {
  tech: 'apple_spatial',
  kinetic: 'kinetic_editorial',
  analog: 'kinetic_editorial',
  geo: 'concept_morph',
  art: 'shader_cinema',
}

export const VIBE_MOTION_POOL = [
  // ---- tech (5 distinct archetypes) ----
  {
    id: 'vibe-bento-spatial',
    baseStyleId: 'apple_spatial',
    category: 'tech',
    title: 'Bento 空间展台',
    vibe: '钛金暗场 · 磨砂卡槽 · 指数急停',
    motionTag: '高阻尼急停',
    motionArchetype: 'bento_spring',
    palette: ['#090D16', '#162033', '#38BDF8', '#E2E8F0', '#818CF8'],
    visualWorldHint: '模块化半透明磨砂 Bento 展台卡片悬浮于深邃暗场，极细高光描边与克制景深虚化营造工业级空间秩序。',
    motionPhysicsHint: '利落指数急停与高阻尼稳稳落位，主卡先定锚、副卡紧随错峰归位，绝无松散晃动。',
    cameraTransitionHint: '镜头在 Bento 卡槽之间平滑推拉聚焦，转场借助单卡放大展开接管全屏或卡槽翻转露出下一幕。',
    typographyHint: '无衬线紧凑标题伴随轻盈上浮与透明度显现，数字指标采用等宽滚动落锁。',
    soundHint: '温润低频空间底噪叠加清脆短促的磨砂玻璃轻叩转场音。',
  },
  {
    id: 'vibe-linear-midnight',
    baseStyleId: 'precision_geek',
    category: 'tech',
    title: 'Linear 极夜微光',
    vibe: '黑曜石底 · 细线扫光 · 利落弹簧',
    motionTag: '刚性弹簧',
    motionArchetype: 'linear_beam',
    palette: ['#08090C', '#141720', '#5E6AD2', '#E5E7EB', '#22D3EE'],
    visualWorldHint: '极黑曜石界面空间辅以精密细边框与斜向冷光束掠过，少量高纯度电靛蓝光丝指引视觉焦点。',
    motionPhysicsHint: '高刚度干脆弹簧，动作利落精准、微幅过冲即刻稳稳锁死。',
    cameraTransitionHint: '沿着细光束方向完成高速横移穿镜与层级缩放，转场以细线切开画幅并瞬间重绘下一空间。',
    typographyHint: '现代几何无衬线体带紧凑字距利落切入，关键短句边缘同步掠过一道柔和冷白扫光。',
    soundHint: '微弱电子脉冲滴答与干脆的高频光束掠过扫频声。',
  },
  {
    id: 'vibe-dot-matrix',
    baseStyleId: 'precision_geek',
    category: 'tech',
    title: '工业点阵机械',
    vibe: '暖灰哑光 · 橙白点阵 · 刻度落锁',
    motionTag: '刻度落锁',
    motionArchetype: 'dot_matrix',
    palette: ['#E8E6E1', '#2B2B2B', '#FF5500', '#111111', '#6E6D68'],
    visualWorldHint: '灵感源自 Teenage Engineering 的浅暖灰哑光工业面板，规整圆形点阵、精密刻度尺与信号橙物理旋钮构成触感空间。',
    motionPhysicsHint: '离散机械步进与清脆刻度落锁感，旋转与位移先微幅蓄力再分档卡入刻度，结尾带极短机械回弹。',
    cameraTransitionHint: '俯仰切换式等距平移配合机械快门拨片横扫，转场像拨动实体音频控制台换档般爽快。',
    typographyHint: '工业等宽点阵字标逐格点亮或按拨码盘节奏翻跳，辅以极小号技术参数角标。',
    soundHint: '清脆微动开关咔哒声、旋钮棘轮步进声与复古合成器短促脉冲。',
  },
  {
    id: 'vibe-liquid-chrome',
    baseStyleId: 'shader_cinema',
    category: 'tech',
    title: '液态铬光色散',
    vibe: '镜面流体 · 棱镜虹彩 · 柔波折射',
    motionTag: '流体折射',
    motionArchetype: 'liquid_chrome',
    palette: ['#0A0C12', '#1C2233', '#A5F3FC', '#F0ABFC', '#F8FAFC'],
    visualWorldHint: '深邃影棚中悬浮着高反射液态金属球体与弧面玻璃，边缘溢散青粉棱镜虹彩，光影在曲面间流动反射。',
    motionPhysicsHint: '有机流体阻尼惯性，形变伴随柔和拉伸聚拢与表面张力回弹，起伏绵长连贯。',
    cameraTransitionHint: '一镜到底穿过液态反射曲面完成空间折射切换，高光爆点自然化作下一幕的照明主光。',
    typographyHint: '纤细高对比宽体字卡如浮水般随波形微颤浮现，保留清晰黑白对比。',
    soundHint: '宽阔空灵的合成器长音铺底叠加水晶泛音折射回响。',
  },
  {
    id: 'vibe-blueprint-ignite',
    baseStyleId: 'precision_geek',
    category: 'tech',
    title: '工程蓝图充能',
    vibe: '深海蓝图 · 白线标注 · 立体生长',
    motionTag: '线稿充能',
    motionArchetype: 'iso_diorama',
    palette: ['#0D2744', '#163D69', '#F8FAFC', '#F97316', '#7DD3FC'],
    visualWorldHint: '经典普鲁士蓝工程制图网格之上，纯白等距辅助线、尺寸标注与赤橙警示节点逐层充能并拔起立体结构。',
    motionPhysicsHint: '描边路径利落绘出后减速定格，随后实体面依次弹性上浮填充完成立体化。',
    cameraTransitionHint: '从正交俯视蓝图平滑倾仰拉入等轴测立体世界，转场用坐标轴延伸重写网格。',
    typographyHint: '严谨等宽制图字体随引线伸展弹出，核心结论以赤橙细框稳稳标定。',
    soundHint: '细腻制图笔划沙沙声、轻盈锁定哔声与层次感低频充能共鸣。',
  },

  // ---- kinetic (5 distinct archetypes) ----
  {
    id: 'vibe-bauhaus-jazz',
    baseStyleId: 'kinetic_editorial',
    category: 'kinetic',
    title: '包豪斯爵士快闪',
    vibe: '奶油暖纸 · 三原撞色 · 弹性撞击',
    motionTag: '弹性撞击',
    motionArchetype: 'kinetic_type',
    palette: ['#FBF6EC', '#1D2433', '#E64833', '#2359D1', '#F0B429'],
    visualWorldHint: '带有细腻纤维质感的奶油暖纸画布上，纯圆、方阵与直角三角以朱红、克莱因蓝、琥珀黄强对比几何构图共舞。',
    motionPhysicsHint: '强烈反拍弹性撞击，图形下落触底轻度压缩后回弹，碰撞带动邻近色块连锁位移。',
    cameraTransitionHint: '干脆利落的几何斜切推入与色块铺满翻页，每一拍都伴随构图重心反转。',
    typographyHint: '粗犷几何无衬线巨字紧贴形状边缘旋转切入，字块本身承担碰撞主角。',
    soundHint: '轻快爵士鼓点、木鱼卡点与跳跃低音贝斯拨弦。',
  },
  {
    id: 'vibe-swiss-grid',
    baseStyleId: 'kinetic_editorial',
    category: 'kinetic',
    title: '瑞士国际栅格',
    vibe: '暖白炭黑 · 黄金分栏 · 利落重组',
    motionTag: '栅格重组',
    motionArchetype: 'topo_geometry',
    palette: ['#F7F5EF', '#171717', '#EAB308', '#3F3F46', '#14B8A6'],
    visualWorldHint: '严谨克制的瑞士国际主义平面栅格系统，极细炭黑参考线分割暖白版面，高反差柠檬黄与青绿模块精准咬合。',
    motionPhysicsHint: '高速起动配合锐利刹车，列宽与字块像滑轨活字般瞬时推挤就位、干净利落。',
    cameraTransitionHint: '网格分割线急速平移或扩张吞没画框完成硬朗擦除，保持视觉轴线对齐。',
    typographyHint: '大字号左对齐无衬线标题搭配规整行距，关键数字在网格格口内精准裁切滑入。',
    soundHint: '干净利落的机械打字机节拍与干爽纸张翻动切音。',
  },
  {
    id: 'vibe-acid-brutalist',
    baseStyleId: 'kinetic_editorial',
    category: 'kinetic',
    title: '新粗野酸绿频闪',
    vibe: '墨黑酸绿 · 高反差硬切 · 强拍冲击',
    motionTag: '强拍硬切',
    motionArchetype: 'linear_beam',
    palette: ['#0E0E10', '#1F1F24', '#C4F82A', '#F4F4F5', '#FF3B6B'],
    visualWorldHint: '先锋街头海报道场感，纯黑底与荧光酸绿、洋红形成极致视觉张力，粗线条框体与斜向警示带营造高燃能量。',
    motionPhysicsHint: '高速突变配合短促定帧顿挫，动作爆发力强并带利落视觉强调，杜绝拖泥带水。',
    cameraTransitionHint: '强拍瞬间完成色阶反转闪烁与斜切快门硬切，紧接着大幅缩放落定核心信息。',
    typographyHint: '紧排超高对比黑体撑满视口，词组以阶梯错位撞入屏幕并伴随轻微倾斜张力。',
    soundHint: '强劲电子底鼓、短促合成器贝斯重音与清脆拍手卡点。',
  },
  {
    id: 'vibe-domino-press',
    baseStyleId: 'apple_spatial',
    category: 'kinetic',
    title: '多米诺翻转字报',
    vibe: '深墨板面 · 翻页卡片 · 阻尼余波',
    motionTag: '翻页接力',
    motionArchetype: 'bento_spring',
    palette: ['#14181F', '#232B38', '#F59E0B', '#F8FAFC', '#38BDF8'],
    visualWorldHint: '类似机场机械翻牌与立体杂志卡槽的深墨色舞台，琥珀暖金焦点条沿横向队列逐格翻转传递信息。',
    motionPhysicsHint: '节奏紧凑的多米诺波浪错峰翻转，每张翻牌落定后带微幅重力弹动余波。',
    cameraTransitionHint: '横向跟随翻牌波浪平滑轻移并在终点快速收束回全景正视。',
    typographyHint: '高辨识度粗体大写或利落中文字卡在翻转瞬间切换词句，制造清脆叙事节奏。',
    soundHint: '连续绵密的机械翻牌咔哒浪潮叠加落版低音收束。',
  },
  {
    id: 'vibe-jelly-sticker',
    baseStyleId: 'kinetic_editorial',
    category: 'kinetic',
    title: '弹力果冻贴纸',
    vibe: '糖果奶白 · 圆润描边 · 挤压回弹',
    motionTag: '果冻微弹',
    motionArchetype: 'riso_grain',
    palette: ['#FFF8F0', '#23202A', '#FF6B9D', '#38BDF8', '#FACC15'],
    visualWorldHint: '明亮愉悦的奶白工作台上散落着圆角高饱和贴纸图形，柔和阴影与厚白边营造俏皮活泼的波普手作感。',
    motionPhysicsHint: '饱满果冻挤压拉伸与轻快二次回弹，进出场充满Q弹活力。',
    cameraTransitionHint: '圆角贴纸扑面放大贴满镜头随后弹开揭示下一场景，动感轻快毫无压迫。',
    typographyHint: '饱满圆润无衬线短词配合微倾角度逐字弹出，情绪欢快富有亲和力。',
    soundHint: '俏皮气泡弹出声、软弹马林巴琴音与轻快铃铛点缀。',
  },

  // ---- analog (5 distinct archetypes) ----
  {
    id: 'vibe-riso-bounce',
    baseStyleId: 'kinetic_editorial',
    category: 'analog',
    title: 'Riso 孔版错印',
    vibe: '粗纹暖纸 · 错版叠印 · 俏皮过冲',
    motionTag: '胶片抽帧',
    motionArchetype: 'riso_grain',
    palette: ['#F4EFE6', '#24305E', '#FF4D8D', '#00A6A6', '#F7C948'],
    visualWorldHint: '模拟孔版印刷机油墨质感，温暖棉麻粗纹纸上荧光粉、青绿与群青半透明色层微微错位叠印，散落细腻网点颗粒。',
    motionPhysicsHint: '主体手工抽帧顿挫与丝滑背景运镜形成鲜明节奏反差，极具手作质感。',
    cameraTransitionHint: '油墨套色层先分离错位再骤然对齐显影下一幕，伴随柔和纸面扫光。',
    typographyHint: '复古粗黑体与打字机标注并存，边缘保留轻微油墨晕开与双色套印投影。',
    soundHint: '复古印刷机轻响、温润木吉他拨弦与轻快手鼓。',
  },
  {
    id: 'vibe-kodak-shutter',
    baseStyleId: 'custom_dna',
    category: 'analog',
    title: '复古柯达慢快门',
    vibe: '胶片暗角 · 暖橙青灰 · 柔焦呼吸',
    motionTag: '慢门呼吸',
    motionArchetype: 'film_shutter',
    palette: ['#1A1614', '#312A27', '#E8833A', '#6DA3A8', '#F5E6D3'],
    visualWorldHint: '浓郁的复古胶片影调，暖橙逆光、青灰暗部、细腻银盐颗粒与轻微光学暗角包裹着怀旧电影感空间。',
    motionPhysicsHint: '克制沉稳的惯性缓动与慢快门微拖影，所有起伏如深呼吸般平缓绵长。',
    cameraTransitionHint: '模拟真实相机快门叶片开合与柔焦失焦拉回焦点，自然过渡至下一帧画面。',
    typographyHint: '典雅人文衬线体以电影字幕式克制居中淡出，搭配暗橙等宽胶片齿孔时间码装饰。',
    soundHint: '柔和胶片沙沙底噪、清脆老相机快门咔嚓与温暖电钢琴和弦。',
  },
  {
    id: 'vibe-origami-popup',
    baseStyleId: 'concept_morph',
    category: 'analog',
    title: '折纸立体机关书',
    vibe: '象牙厚卡 · 折叠长影 · 翻页弹起',
    motionTag: '折痕弹起',
    motionArchetype: 'iso_diorama',
    palette: ['#F5F1E8', '#3B352D', '#D96B43', '#3F7A70', '#E8C589'],
    visualWorldHint: '温暖象牙色厚卡纸构成多层剪纸立体书舞台，斜射柔光投射出层次分明的长影，折痕与卡口精致可见。',
    motionPhysicsHint: '围绕折痕轴线利落翻起展开，伴随纸张挺度带来的轻柔摆动收束。',
    cameraTransitionHint: '从侧面掠过立体纸层缝隙或伴随书页翻合自然立起下一组空间建筑。',
    typographyHint: '温润书卷感衬线标题轻嵌在纸片标签上，像手工装帧书脊一样精致耐读。',
    soundHint: '真实纸张折痕清脆声、轻柔书页翻动与温馨八音盒泛音。',
  },
  {
    id: 'vibe-editorial-slowmo',
    baseStyleId: 'apple_spatial',
    category: 'analog',
    title: '杂志社论慢镜头',
    vibe: '奶油亚麻 · 大衬线排 · 从容横移',
    motionTag: '丝滑慢移',
    motionArchetype: 'ink_kintsugi',
    palette: ['#F9F6F0', '#201E1A', '#8C5E3C', '#4A5D52', '#D4A373'],
    visualWorldHint: '高端人文纸媒的留白构图，奶油亚麻底色、焦糖棕细线条与柔和植物青绿构成克制优雅的画册视觉语言。',
    motionPhysicsHint: '大惯性长尾缓出，镜头与图文以轻缓从容的速度滑行并温柔落定。',
    cameraTransitionHint: '慢速水平横摇穿过宽阔留白带或轻柔景深叠加溶解，保持画册般的呼吸感。',
    typographyHint: '高反差古典衬线大标题配合精致细体脚注，字间呼吸宽裕从容。',
    soundHint: '极简大提琴低音拨弦与空灵温柔的环境空气声。',
  },
  {
    id: 'vibe-vinyl-velvet',
    baseStyleId: 'shader_cinema',
    category: 'analog',
    title: '黑胶丝绒夜曲',
    vibe: '莓紫天鹅绒 · 暖金音轨 · 律动涟漪',
    motionTag: '低频律动',
    motionArchetype: 'dot_matrix',
    palette: ['#1B1020', '#331F3D', '#D4A853', '#F5E6C4', '#F43F5E'],
    visualWorldHint: '复古爵士沙龙般的深莓紫丝绒空间，拉丝黄铜细环与微光黑胶同心纹路在柔和暖金灯下旋转呼应。',
    motionPhysicsHint: '伴随柔和律动鼓点的低阻尼旋转与波纹微扩，节奏优雅懒散带有摇摆韵味。',
    cameraTransitionHint: '随旋转唱片沟槽俯冲穿过环形光带进入下一乐章，光斑平滑明灭。',
    typographyHint: '优雅复古衬线与精细间距无衬线副标搭配，暖金色高亮关键节拍字眼。',
    soundHint: '黑胶微弱炒豆声底噪叠加丝滑电钢七和弦与低音拨奏。',
  },

  // ---- geo (5 distinct archetypes) ----
  {
    id: 'vibe-topo-math',
    baseStyleId: 'concept_morph',
    category: 'geo',
    title: '数理拓扑推演',
    vibe: '深空坐标 · 连续变换 · 逻辑绽放',
    motionTag: '拓扑变形',
    motionArchetype: 'topo_geometry',
    palette: ['#0B1320', '#18253A', '#38BDF8', '#FBBF24', '#34D399'],
    visualWorldHint: '致敬数理可视化美学的深邃黑蓝坐标平面，精密极细等高线、向量箭头与高纯度青金翠几何体直观演完抽象原理。',
    motionPhysicsHint: '连贯的几何拓扑变形与舒展插值，前一个图形的轮廓与曲率直接丝滑重构成下一结论。',
    cameraTransitionHint: '无硬切一镜到底缩放推演，局部微元无缝放大成宏观坐标系并揭示新规律。',
    typographyHint: '清晰优雅的公式与短句标注随着对应几何曲线高亮同步淡入，留白干净零遮挡。',
    soundHint: '清透干净的合成器琶音与逻辑结论达成时的柔和清脆和弦。',
  },
  {
    id: 'vibe-flat-parallax',
    baseStyleId: 'concept_morph',
    category: 'geo',
    title: '多层扁平微弹',
    vibe: '靛蓝深空 · 圆润矢量 · 视差层叠',
    motionTag: '多层视差',
    motionArchetype: 'bento_spring',
    palette: ['#131B3A', '#24346B', '#FF7E5F', '#FFD166', '#4ECDC4'],
    visualWorldHint: '明亮饱和却层次考究的现代科普插画风格，前景、中景、远景多层圆润矢量剪影借柔和内阴影与高反差色块拉开景深。',
    motionPhysicsHint: '轻快友好的轻过冲微弹节奏，远中近多层以错落视差滑行，充满生命力。',
    cameraTransitionHint: '穿梭于圆润景深云层或星球遮罩之间自然切换到新视角，连贯充满探索感。',
    typographyHint: '干净圆润的无衬线科普短标题配合小巧对比色标牌，清晰醒目易读。',
    soundHint: '温暖轻快的电子铃琴与富有好奇心的节奏点缀。',
  },
  {
    id: 'vibe-iso-diorama',
    baseStyleId: 'apple_spatial',
    category: 'geo',
    title: '等轴测微缩沙盘',
    vibe: '柔和雾灰 · 立体建筑 · 错峰落位',
    motionTag: '错峰生长',
    motionArchetype: 'iso_diorama',
    palette: ['#EEF2F6', '#2B3A4E', '#3B82F6', '#F97316', '#10B981'],
    visualWorldHint: '洁净明亮的等轴测微缩沙盘世界，全局柔光漫反射打亮立体方体、阶梯与小路径，搭配干净明快的蓝橙绿功能色。',
    motionPhysicsHint: '组件沿纵向错峰弹入落位并激起柔和阴影收敛，整体秩序井然治愈解压。',
    cameraTransitionHint: '等轴测斜向平滑跟拍滑行，新地块从边缘依次生长拼合成下一幕空间。',
    typographyHint: '精炼现代无衬线短标牌垂直悬浮于沙盘焦点上方，清晰通透不压住建筑。',
    soundHint: '清脆木块轻落桌面声叠加温和上升和弦琶音。',
  },
  {
    id: 'vibe-clockwork-brass',
    baseStyleId: 'precision_geek',
    category: 'geo',
    title: '精密钟表齿轮系',
    vibe: '午夜墨蓝 · 拉丝黄铜 · 咬合传动',
    motionTag: '齿轮咬合',
    motionArchetype: 'dot_matrix',
    palette: ['#0A101B', '#1A2438', '#D4A853', '#F5E6C4', '#60A5FA'],
    visualWorldHint: '瑞士机械腕表机芯般精致的午夜墨蓝暗场，拉丝黄铜齿环、蓝钢指针与精细游丝呈现严谨对称的机械美学。',
    motionPhysicsHint: '干脆的擒纵节拍传递动量，主轮推进同步带动从动组件清脆咬合与微阻尼停顿。',
    cameraTransitionHint: '镜头微距钻入镂空齿轮中心轴线穿出至另一层精密刻度盘完成空间转场。',
    typographyHint: '古典精密刻字与等宽计时数字相映成趣，金白高对比映衬于墨蓝表盘之上。',
    soundHint: '真实细腻的机械腕表滴答擒纵声与清澈金属共鸣。',
  },
  {
    id: 'vibe-voxel-gravity',
    baseStyleId: 'concept_morph',
    category: 'geo',
    title: '体素重力积木',
    vibe: '清澈暖沙 · 立体像素 · 弹性堆叠',
    motionTag: '重力弹跳',
    motionArchetype: 'kinetic_type',
    palette: ['#F6EFE4', '#2B241E', '#D1603D', '#2B5B84', '#E8C594'],
    visualWorldHint: '暖沙陶土色系的极简立体像素世界，阳光斜照下的方正积木块带有鲜明受光面、背光面与柔和投影。',
    motionPhysicsHint: '自然重力加速坠落感，触底清脆弹跳并在堆叠瞬间触发相邻体素波纹传递。',
    cameraTransitionHint: '积木建筑群体错峰坍缩重组并在利落旋转中拼接成全新场景地形。',
    typographyHint: '方正利落的块状几何标题与体素网格严丝合缝，充满建筑秩序趣味。',
    soundHint: '柔和木琴敲击音随积木落下高度变化音阶，清新解压。',
  },

  // ---- art (5 distinct archetypes) ----
  {
    id: 'vibe-song-kintsugi',
    baseStyleId: 'shader_cinema',
    category: 'art',
    title: '宋韵宣纸墨金',
    vibe: '宣纸留白 · 水墨青岚 · 金缮流光',
    motionTag: '墨韵留白',
    motionArchetype: 'ink_kintsugi',
    palette: ['#F2EFE6', '#1F2928', '#B88940', '#4A6B69', '#8E352E'],
    visualWorldHint: '致敬宋代极简美学，大片温润米白宣纸留白之上铺开淡雅青岚水墨，朱砂细印与金缮细脉光丝克制点睛。',
    motionPhysicsHint: '毛细渗透式晕染缓出与优雅慢停，金缮光脉如行云流水般一笔画延展并在末端余韵停驻。',
    cameraTransitionHint: '借一缕散开的水墨青烟或一道划过的金线自然揭示下一重山水留白构图。',
    typographyHint: '风骨清峻的宋体/楷意衬线竖排或疏朗横排标题，辅以一枚精致朱红印章落款。',
    soundHint: '悠远清冽的古琴泛音、轻柔风铃与细腻纸墨呼吸环境音。',
  },
  {
    id: 'vibe-mint-breeze',
    baseStyleId: 'concept_morph',
    category: 'art',
    title: '晴空薄荷微风',
    vibe: '通透薄荷 · 琥珀暖阳 · 治愈漂浮',
    motionTag: '轻盈漂浮',
    motionArchetype: 'film_shutter',
    palette: ['#EEF7F2', '#1F3B36', '#2E9D7C', '#F2A541', '#FFDF9E'],
    visualWorldHint: '充满晴空呼吸感的治愈薄荷绿与柔和琥珀阳光交织，通透空气感层次、轻盈飘带与暖金逆光光斑营造惬意夏风氛围。',
    motionPhysicsHint: '轻柔浮力漂浮叠加顺风轻缓起伏，动作绵柔连贯像风吹过草坡般自在。',
    cameraTransitionHint: '追随一片飘过的光斑或柔和云带横摇穿越明亮景深转入下一段风景。',
    typographyHint: '舒展温和的人文无衬线或轻盈圆体标题，伴随阳光透入温和浮现。',
    soundHint: '清澈原声吉他轻扫、微风穿过树叶白噪与明亮钢片琴。',
  },
  {
    id: 'vibe-abyss-biolum',
    baseStyleId: 'shader_cinema',
    category: 'art',
    title: '深海生物冷光',
    vibe: '深渊幽蓝 · 青粉荧光 · 失重浮游',
    motionTag: '失重浮游',
    motionArchetype: 'liquid_chrome',
    palette: ['#050A14', '#10213A', '#22D3EE', '#F472B6', '#E0F2FE'],
    visualWorldHint: '静谧辽阔的万米深海暗蓝体积光空间，半透明水母光膜释放柔润青粉生物冷光，四周悬浮微米级浮游光尘。',
    motionPhysicsHint: '低速高阻尼流体推进与收缩脉冲，靠液体惯性绵长滑行，充满失重空灵美感。',
    cameraTransitionHint: '镜头随发光光膜穿过幽蓝体积光束潜入更深处，散景光晕无缝切换空间层次。',
    typographyHint: '纤薄澄明的高对比冰白字体随光脉冲轻柔聚散显影，极简干净。',
    soundHint: '深沉温暖的海底次声共鸣叠加清透水滴声与空灵长音。',
  },
  {
    id: 'vibe-aurora-ribbon',
    baseStyleId: 'shader_cinema',
    category: 'art',
    title: '暮色极光丝带',
    vibe: '暮色靛紫 · 玫橙余晖 · 一笔穿梭',
    motionTag: '丝带穿梭',
    motionArchetype: 'linear_beam',
    palette: ['#121024', '#2A1D42', '#FB7185', '#FBBF24', '#38BDF8'],
    visualWorldHint: '黄昏暮色靛蓝天穹之下，几道柔滑贝塞尔极光丝带在玫红、琥珀与青蓝间渐变呼应，织出纵深浪漫的流动空间。',
    motionPhysicsHint: '丝滑无顿挫的连续曲线惯性运动，光带牵引主角完成长弧度甩尾与优雅减速悬停。',
    cameraTransitionHint: '紧贴极光丝带一笔贯穿三幕，光带横扫过视口的刹那完成前后景无缝置换。',
    typographyHint: '细腻优雅的现代宽字距无衬线字幕随光带轨迹缓缓凝结定格。',
    soundHint: '宽广梦幻的合成器弦乐涌动与温柔扫频风声。',
  },
  {
    id: 'vibe-coral-mist',
    baseStyleId: 'concept_morph',
    category: 'art',
    title: '柔雾珊瑚水彩',
    vibe: '淡紫云雾 · 珊瑚晕染 · 轻柔舒展',
    motionTag: '柔和晕染',
    motionArchetype: 'riso_grain',
    palette: ['#F4F1FA', '#2D2640', '#7C5CFC', '#FF7E6B', '#22C55E'],
    visualWorldHint: '如晨雾般轻透的淡紫水彩纸底，温暖珊瑚橙与柔紫半透明色团层层叠加晕染，辅以少量鲜明嫩绿点缀生机。',
    motionPhysicsHint: '先慢后快再极缓落稳的柔美舒展节奏，边缘随柔和透明度交融避免生硬切边。',
    cameraTransitionHint: '圆形水彩晕染从视觉焦点柔和绽放铺满视口，温柔包裹进入下一场景。',
    typographyHint: '温和现代的圆润无衬线短句置于净空区域，色彩沉稳紫墨保证阅读清晰。',
    soundHint: '温柔钢琴单音泛起涟漪与柔和治愈环境微风。',
  },
]

function secureRandomInt(max) {
  const n = Math.max(1, Math.floor(Number(max) || 1))
  return randomInt(0, n)
}

function pickDistinctRandom(list, count) {
  const pool = Array.isArray(list) ? list.slice() : []
  const target = Math.min(Math.max(0, count), pool.length)
  const out = []
  for (let i = 0; i < target; i += 1) {
    const idx = secureRandomInt(pool.length)
    out.push(pool[idx])
    pool.splice(idx, 1)
  }
  return out
}

function cleanStr(v, maxLen = 280) {
  if (typeof v !== 'string') return ''
  return v.replace(/\r?\n+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen)
}

function normalizeHex(raw, fallback) {
  if (typeof raw !== 'string') return fallback
  const s = raw.trim()
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toUpperCase()
  if (/^#[0-9a-fA-F]{3}$/.test(s)) {
    return ('#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toUpperCase()
  }
  return fallback
}

export function isLightHex(hex) {
  const clean = normalizeHex(hex, '#090D16').slice(1)
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return (0.299 * r + 0.587 * g + 0.114 * b) > 140
}

export function normalizeVibeStyle(raw, fallbackIdx = 0, usedIds = new Set()) {
  const src = raw && typeof raw === 'object' ? raw : {}
  const fallback = VIBE_MOTION_POOL[fallbackIdx % VIBE_MOTION_POOL.length]
  const category = VIBE_CATEGORIES.some((c) => c.id === src.category && c.id !== 'all')
    ? src.category
    : fallback.category
  const baseStyleId = VALID_BASE_STYLE_IDS.includes(src.baseStyleId)
    ? src.baseStyleId
    : (CATEGORY_TO_BASE_STYLE[category] || fallback.baseStyleId || 'apple_spatial')
  const motionArchetype = VIBE_MOTION_ARCHETYPES.includes(src.motionArchetype)
    ? src.motionArchetype
    : fallback.motionArchetype

  const rawPal = Array.isArray(src.palette) ? src.palette : []
  const palette = [0, 1, 2, 3, 4].map((i) => normalizeHex(rawPal[i], fallback.palette[i]))

  let id = cleanStr(src.id, 60).replace(/[^a-zA-Z0-9_-]/g, '')
  if (!id || usedIds.has(id)) {
    id = `vibe-${Date.now().toString(36)}-${fallbackIdx}-${secureRandomInt(9999)}`
  }
  usedIds.add(id)

  return {
    id,
    baseStyleId,
    category,
    title: cleanStr(src.title, 18) || fallback.title,
    vibe: cleanStr(src.vibe, 44) || fallback.vibe,
    motionTag: cleanStr(src.motionTag, 12) || fallback.motionTag,
    motionArchetype,
    palette,
    visualWorldHint: cleanStr(src.visualWorldHint, 180) || fallback.visualWorldHint,
    motionPhysicsHint: cleanStr(src.motionPhysicsHint, 220) || fallback.motionPhysicsHint,
    cameraTransitionHint: cleanStr(src.cameraTransitionHint, 180) || fallback.cameraTransitionHint,
    typographyHint: cleanStr(src.typographyHint, 160) || fallback.typographyHint,
    soundHint: cleanStr(src.soundHint, 120) || fallback.soundHint,
  }
}

export function extractVibeStylesJson(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) return null
  const trimmed = rawText.trim()
  const candidates = [trimmed]

  const fencedMatches = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/gi) || []
  for (const m of fencedMatches) {
    const inner = m.replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim()
    if (inner) candidates.push(inner)
  }

  const firstBrace = trimmed.indexOf('{')
  const lastBrace = trimmed.lastIndexOf('}')
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    candidates.push(trimmed.slice(firstBrace, lastBrace + 1))
  }

  const firstBracket = trimmed.indexOf('[')
  const lastBracket = trimmed.lastIndexOf(']')
  if (firstBracket >= 0 && lastBracket > firstBracket) {
    candidates.push(trimmed.slice(firstBracket, lastBracket + 1))
  }

  for (const c of candidates) {
    try {
      const parsed = JSON.parse(c)
      if (parsed && Array.isArray(parsed.styles)) return parsed.styles
      if (parsed && Array.isArray(parsed.vibeStyles)) return parsed.vibeStyles
      if (Array.isArray(parsed)) return parsed
    } catch {
      // try next candidate
    }
  }
  return null
}

function pickVibeReplacement({
  category,
  usedIds,
  usedTitles,
  usedArchetypes,
  requireLight,
  excludeIds = [],
  excludeTitles = [],
  fallbackIdx = 0,
}) {
  const validCat = VIBE_CATEGORIES.some((c) => c.id === category) ? category : 'all'
  const exIdSet = new Set((Array.isArray(excludeIds) ? excludeIds : []).map((x) => cleanStr(x, 60)).filter(Boolean))
  const exTitleSet = new Set((Array.isArray(excludeTitles) ? excludeTitles : []).map((x) => cleanStr(x, 32).toLowerCase()).filter(Boolean))
  const catPool = validCat === 'all' ? VIBE_MOTION_POOL : VIBE_MOTION_POOL.filter((s) => s.category === validCat)

  const filterPool = (pool, strictEx, matchTone) => pool.filter((s) => {
    if (usedIds.has(s.id)) return false
    if (usedTitles.has(s.title.toLowerCase())) return false
    if (usedArchetypes.has(s.motionArchetype)) return false
    if (matchTone !== null && isLightHex(s.palette[0]) !== matchTone) return false
    if (strictEx && (exIdSet.has(s.id) || exTitleSet.has(s.title.toLowerCase()))) return false
    return true
  })

  const toneReq = typeof requireLight === 'boolean' ? requireLight : null
  let cands = filterPool(catPool, true, toneReq)
  if (cands.length === 0) cands = filterPool(VIBE_MOTION_POOL, true, toneReq)
  if (cands.length === 0) cands = filterPool(catPool, false, toneReq)
  if (cands.length === 0) cands = filterPool(VIBE_MOTION_POOL, false, toneReq)
  if (cands.length === 0) cands = filterPool(catPool, false, null)
  if (cands.length === 0) cands = filterPool(VIBE_MOTION_POOL, false, null)
  if (cands.length === 0) cands = VIBE_MOTION_POOL

  const [picked] = pickDistinctRandom(cands, 1)
  return normalizeVibeStyle(picked, fallbackIdx, usedIds)
}

export function enforceVibeBatchDiversity(styles, opts = {}) {
  const targetCount = Math.max(1, Number(opts.count) || 5)
  const validCat = VIBE_CATEGORIES.some((c) => c.id === opts.category) ? opts.category : 'all'
  const enforceToneBalance = validCat === 'all' && targetCount >= 4

  const usedIds = new Set()
  const usedTitles = new Set()
  const usedArchetypes = new Set()
  const result = []

  const input = Array.isArray(styles) ? styles : []
  for (let i = 0; i < input.length && result.length < targetCount; i += 1) {
    const norm = normalizeVibeStyle(input[i], i, usedIds)
    const tKey = norm.title.toLowerCase()
    const isDupTitle = usedTitles.has(tKey)
    const isDupArch = usedArchetypes.has(norm.motionArchetype)
    if (!isDupTitle && !isDupArch) {
      result.push(norm)
      usedTitles.add(tKey)
      usedArchetypes.add(norm.motionArchetype)
    } else {
      usedIds.delete(norm.id)
      const repl = pickVibeReplacement({
        category: validCat,
        usedIds,
        usedTitles,
        usedArchetypes,
        requireLight: null,
        excludeIds: opts.excludeIds,
        excludeTitles: opts.excludeTitles,
        fallbackIdx: result.length,
      })
      result.push(repl)
      usedTitles.add(repl.title.toLowerCase())
      usedArchetypes.add(repl.motionArchetype)
    }
  }

  while (result.length < targetCount) {
    const lightCnt = result.filter((s) => isLightHex(s.palette[0])).length
    const darkCnt = result.length - lightCnt
    const needTone = enforceToneBalance
      ? (lightCnt < 2 && (targetCount - result.length) <= (2 - lightCnt) ? true : (darkCnt < 2 && (targetCount - result.length) <= (2 - darkCnt) ? false : null))
      : null
    const repl = pickVibeReplacement({
      category: validCat,
      usedIds,
      usedTitles,
      usedArchetypes,
      requireLight: needTone,
      excludeIds: opts.excludeIds,
      excludeTitles: opts.excludeTitles,
      fallbackIdx: result.length,
    })
    result.push(repl)
    usedTitles.add(repl.title.toLowerCase())
    usedArchetypes.add(repl.motionArchetype)
  }

  // Rebalance light/dark >= 2 in `all` mode while preserving distinct motionArchetypes and earlier items
  if (enforceToneBalance) {
    const countTone = (wantLight) => result.filter((s) => isLightHex(s.palette[0]) === wantLight).length
    for (const wantLight of [true, false]) {
      while (countTone(wantLight) < 2) {
        // Replace from the end among items of the opposite tone
        let replaceIdx = -1
        for (let k = result.length - 1; k >= 0; k -= 1) {
          if (isLightHex(result[k].palette[0]) !== wantLight) {
            replaceIdx = k
            break
          }
        }
        if (replaceIdx < 0) break
        const old = result[replaceIdx]
        usedIds.delete(old.id)
        usedTitles.delete(old.title.toLowerCase())
        usedArchetypes.delete(old.motionArchetype)
        const repl = pickVibeReplacement({
          category: validCat,
          usedIds,
          usedTitles,
          usedArchetypes,
          requireLight: wantLight,
          excludeIds: opts.excludeIds,
          excludeTitles: opts.excludeTitles,
          fallbackIdx: replaceIdx,
        })
        result[replaceIdx] = repl
        usedTitles.add(repl.title.toLowerCase())
        usedArchetypes.add(repl.motionArchetype)
      }
    }
  }

  return result.slice(0, targetCount)
}

function pickBalancedSubset(pool, count) {
  const lights = pickDistinctRandom(pool.filter((s) => isLightHex(s.palette[0])), pool.length)
  const darks = pickDistinctRandom(pool.filter((s) => !isLightHex(s.palette[0])), pool.length)
  const picked = []
  const usedArch = new Set()
  const usedId = new Set()

  const takeFrom = (arr, limit) => {
    for (let i = 0; i < arr.length && limit > 0; i += 1) {
      if (usedId.has(arr[i].id) || usedArch.has(arr[i].motionArchetype)) continue
      usedId.add(arr[i].id)
      usedArch.add(arr[i].motionArchetype)
      picked.push(arr[i])
      limit -= 1
    }
  }

  if (lights.length >= 2 && darks.length >= 2 && count >= 4) {
    takeFrom(lights, 2)
    takeFrom(darks, 2)
  }
  const rest = pickDistinctRandom(pool.filter((s) => !usedId.has(s.id) && !usedArch.has(s.motionArchetype)), count - picked.length)
  for (const r of rest) {
    if (usedArch.has(r.motionArchetype)) continue
    usedId.add(r.id)
    usedArch.add(r.motionArchetype)
    picked.push(r)
  }
  return pickDistinctRandom(picked, Math.min(count, picked.length))
}

export function generateProceduralVibeStyles({
  category = 'all',
  excludeIds = [],
  excludeTitles = [],
  count = 5,
} = {}) {
  const validCat = VIBE_CATEGORIES.some((c) => c.id === category) ? category : 'all'
  const excludedIdSet = new Set((Array.isArray(excludeIds) ? excludeIds : []).map((x) => cleanStr(x, 60)).filter(Boolean))
  const excludedTitleSet = new Set((Array.isArray(excludeTitles) ? excludeTitles : []).map((x) => cleanStr(x, 32).toLowerCase()).filter(Boolean))

  const catPool = validCat === 'all'
    ? VIBE_MOTION_POOL
    : VIBE_MOTION_POOL.filter((s) => s.category === validCat)
  const freshPool = catPool.filter((s) => !excludedIdSet.has(s.id) && !excludedTitleSet.has(s.title.toLowerCase()))

  let chosen = []
  if (freshPool.length >= count) {
    chosen = validCat === 'all' ? pickBalancedSubset(freshPool, count) : pickDistinctRandom(freshPool, count)
  } else {
    chosen = freshPool.slice()
  }

  return enforceVibeBatchDiversity(chosen, {
    category: validCat,
    excludeIds,
    excludeTitles,
    count,
  })
}

function buildRagStyleHint(packSnapshot) {
  if (!packSnapshot || typeof packSnapshot !== 'object') return ''
  const patterns = Array.isArray(packSnapshot.patterns) ? packSnapshot.patterns : []
  if (patterns.length === 0) return ''
  const picks = pickDistinctRandom(patterns, Math.min(2, patterns.length))
  return picks
    .map((p) => {
      const name = cleanStr(p?.name || p?.id, 24)
      const tip = cleanStr(p?.whenToUse, 48)
      return name ? `- 镜头美学参考「${name}」${tip ? `：${tip}` : ''}` : ''
    })
    .filter(Boolean)
    .join('\n')
}

function buildVibePrompts({ category, seedText, matchIdea, excludeTitles, seedStyles, packSnapshot }) {
  const validCat = VIBE_CATEGORIES.find((c) => c.id === category) || VIBE_CATEGORIES[0]
  const cleanSeed = cleanStr(seedText, 180)
  const excludeList = (Array.isArray(excludeTitles) ? excludeTitles : [])
    .map((t) => cleanStr(t, 30))
    .filter(Boolean)
    .slice(0, 20)
  const ragHint = buildRagStyleHint(packSnapshot)

  const system = [
    '你是顶级 Motion Design 视觉总监，擅长为代码动画短片（WebGL2 / Canvas 2D / SVG / 动力学排印）定制风格跨度极大、极具高级感与辨识度的 Vibe Motion 视频风格方案。',
    '输出必须是纯 JSON 对象，格式为 {"styles":[...恰好5项]}，严禁输出解释文字或多余 Markdown。',
    '严禁使用 Emoji。必须保证 5 款风格之间有明显的亮暗反差、材质差异与运动性格差异（杜绝 5 张都是黑紫霓虹！），且 5 款的 motionArchetype 必须互不相同。',
    '每项字段规范：',
    '- id: 唯一英文短 slug（如 vibe-riso-spring）',
    `- baseStyleId: 只能是 ${VALID_BASE_STYLE_IDS.filter((x) => x !== 'custom_dna').join(' | ')}`,
    '- category: 只能是 tech | kinetic | analog | geo | art',
    '- title: 4~8字风格名称（如 Bento 空间展台 / Riso 孔版弹跳 / 工业点阵机械）',
    '- vibe: 三段式视觉与质感短语，用 · 分隔（如 粗纹暖纸 · 错版叠印 · 俏皮过冲）',
    '- motionTag: 4~8字运动性格短标签（如 高阻尼急停 / 果冻微弹 / 刻度落锁 / 胶片抽帧）',
    `- motionArchetype: 只能是 ${VIBE_MOTION_ARCHETYPES.join(' | ')}（5款互不相同）`,
    '- palette: 恰好 5 个 #RRGGBB 色值([背景底色,空间次级层,主焦点色,高光对比色,字卡/细节色])',
    '- visualWorldHint: 1~2 句具体的材质媒介、空间景深与光影布置描述',
    '- motionPhysicsHint: 用 1~2 句话描述鲜明的运动性格与节奏质感（如利落急停、机械刻度落锁、果冻挤压微弹、手工抽帧顿挫或慢门绵长呼吸），不要写死具体 cubic-bezier 数值、像素位移或错峰秒数',
    '- cameraTransitionHint: 标志性镜头运动与转场方式',
    '- typographyHint: 屏幕金句排印与入场动效气质',
    '- soundHint: 程序化 Web Audio 音景与卡点音色建议',
  ].join('\n')

  const lines = []
  if (matchIdea && cleanSeed) {
    lines.push(`用户已填写的视频想法/题材：「${cleanSeed}」`)
    lines.push('请围绕该题材量身定制 5 款风格截然不同、亮暗/材质/运动性格丰富反差的 Vibe Motion 视频风格方案（5 款的 motionArchetype 必须各不相同）！')
  } else {
    lines.push(`当前分类偏好：${validCat.label}（${validCat.id}）`)
    lines.push('请以以下 5 组风格母本作为审美碰撞锚点，演化创造出 5 款鲜活独特、让人眼前一亮的 Vibe Motion 视频风格（不要照抄标题，鼓励大胆演化配色与运动性格）：')
    seedStyles.forEach((s, idx) => {
      lines.push(`${idx + 1}. ${s.title}（${s.motionTag} · ${s.motionArchetype}）：${s.vibe}｜色盘 ${s.palette.join(',')}`)
    })
  }
  if (excludeList.length > 0) {
    lines.push(`请避开这些最近已经摇过的风格名（绝不重复）：${excludeList.join('、')}`)
  }
  if (ragHint) {
    lines.push(`可选视觉技法参考：\n${ragHint}`)
  }
  lines.push('请立即返回纯 JSON 对象 {"styles":[...5项]}。')

  return { system, user: lines.join('\n') }
}

async function resolveLlmRoute(llm, agentDefaultModel, reqProvider, reqModel) {
  let providers = []
  try {
    const listed = llm.listProviders?.()
    if (Array.isArray(listed)) providers = listed
  } catch {
    providers = []
  }
  const hasProviderList = providers.length > 0
  const providerIds = new Set(providers.map((p) => p?.id).filter(Boolean))

  const rp = typeof reqProvider === 'string' ? reqProvider.trim() : ''
  const rm = typeof reqModel === 'string' ? reqModel.trim() : ''
  if (rp && rm && (!hasProviderList || providerIds.has(rp))) {
    return { provider: rp, model: rm }
  }

  if (agentDefaultModel && typeof agentDefaultModel.currentSelection === 'function') {
    try {
      const sel = agentDefaultModel.currentSelection()
      if (sel && sel.provider && sel.model && (!hasProviderList || providerIds.has(sel.provider))) {
        return { provider: sel.provider, model: sel.model }
      }
    } catch {
      // fall through
    }
  }

  if (hasProviderList && typeof llm.listModels === 'function') {
    for (const p of providers) {
      if (!p || !p.id) continue
      try {
        const models = await llm.listModels(p.id)
        if (Array.isArray(models) && models.length > 0 && models[0]?.id) {
          return { provider: p.id, model: models[0].id }
        }
      } catch {
        // try next provider
      }
    }
  }
  return null
}

function selectVibeReasoningEffort(modelInfo) {
  const reasoning = modelInfo && modelInfo.reasoning
  if (!reasoning || !Array.isArray(reasoning.efforts) || reasoning.efforts.length === 0) {
    return { hasReasoning: false, effort: undefined }
  }
  const ids = reasoning.efforts.map((e) => e?.id).filter(Boolean)
  if (ids.includes('low')) return { hasReasoning: true, effort: 'low' }
  if (ids.includes('minimal')) return { hasReasoning: true, effort: 'minimal' }
  return { hasReasoning: true, effort: reasoning.defaultEffort }
}

export async function generateVibeStyles({
  ctx = null,
  packSnapshot = null,
  category = 'all',
  seedText = '',
  matchIdea = false,
  provider = '',
  model = '',
  excludeIds = [],
  excludeTitles = [],
  timeoutMs = 16000,
} = {}) {
  const validCat = VIBE_CATEGORIES.some((c) => c.id === category) ? category : 'all'
  const cleanSeed = cleanStr(seedText, 180)
  const useMatchIdea = Boolean(matchIdea && cleanSeed)
  const seedStyles = generateProceduralVibeStyles({
    category: validCat,
    excludeIds,
    excludeTitles,
    count: 5,
  })

  const llm = ctx && typeof ctx.get === 'function' ? ctx.get('llm') : undefined
  const agentDefaultModel = ctx && typeof ctx.get === 'function' ? ctx.get('agentDefaultModel') : undefined

  if (!llm || typeof llm.prepareCall !== 'function') {
    return {
      ok: true,
      source: 'procedural',
      category: validCat,
      matchIdea: useMatchIdea,
      modelLabel: '',
      styles: seedStyles,
    }
  }

  const route = await resolveLlmRoute(llm, agentDefaultModel, provider, model)
  if (!route) {
    return {
      ok: true,
      source: 'procedural',
      category: validCat,
      matchIdea: useMatchIdea,
      modelLabel: '',
      styles: seedStyles,
    }
  }

  const ac = new AbortController()
  const timer = setTimeout(() => ac.abort(new Error('VIBE_STYLES_TIMEOUT')), Math.max(1000, Number(timeoutMs) || 16000))
  if (typeof timer.unref === 'function') timer.unref()

  let modelLabel = route.model
  try {
    const prompts = buildVibePrompts({
      category: validCat,
      seedText: cleanSeed,
      matchIdea: useMatchIdea,
      excludeTitles,
      seedStyles,
      packSnapshot,
    })

    const prepared = await llm.prepareCall(
      { provider: route.provider, model: route.model, maxTokens: 2200 },
      ac.signal,
      (controls, modelInfo) => {
        if (modelInfo && typeof modelInfo.name === 'string' && modelInfo.name.trim()) {
          modelLabel = modelInfo.name.trim()
        }
        const reasoningInfo = selectVibeReasoningEffort(modelInfo)
        const next = { ...controls }
        if (reasoningInfo.hasReasoning) {
          delete next.temperature
          if (reasoningInfo.effort !== undefined) {
            next.reasoningEffort = reasoningInfo.effort
          }
        } else {
          next.temperature = 0.9
        }
        return next
      },
    )

    const options = {
      ...prepared.config,
      system: prompts.system,
      messages: [
        {
          role: 'user',
          content: [{ type: 'text', text: prompts.user }],
        },
      ],
      signal: ac.signal,
    }

    let rawText = ''
    let fallbackBlockText = ''
    for await (const chunk of prepared.stream(options)) {
      if (ac.signal.aborted) break
      if (chunk && chunk.type === 'text-delta' && typeof chunk.text === 'string') {
        rawText += chunk.text
      }
      if (chunk && chunk.type === 'block-end' && chunk.block && chunk.block.type === 'text' && typeof chunk.block.text === 'string') {
        fallbackBlockText += chunk.block.text
      }
    }

    const parsed = extractVibeStylesJson(rawText || fallbackBlockText)
    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error('VIBE_STYLES_EMPTY_PARSE')
    }

    const excludedTitleSet = new Set(
      (Array.isArray(excludeTitles) ? excludeTitles : [])
        .map((t) => cleanStr(t, 40).toLowerCase())
        .filter(Boolean),
    )
    const filteredParsed = parsed.length > 5
      ? parsed.filter((item) => !excludedTitleSet.has(cleanStr(item?.title, 40).toLowerCase()))
      : parsed

    const styles = enforceVibeBatchDiversity(filteredParsed.length > 0 ? filteredParsed : parsed, {
      category: validCat,
      excludeIds,
      excludeTitles,
      count: 5,
    })

    return {
      ok: true,
      source: 'llm',
      category: validCat,
      matchIdea: useMatchIdea,
      modelLabel,
      styles,
    }
  } catch {
    return {
      ok: true,
      source: 'procedural',
      category: validCat,
      matchIdea: useMatchIdea,
      modelLabel: '',
      styles: seedStyles,
    }
  } finally {
    clearTimeout(timer)
  }
}
