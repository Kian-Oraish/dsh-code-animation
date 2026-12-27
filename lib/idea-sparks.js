// ============================================================================
// lib/idea-sparks.js · 高维真随机熵源 × DSH 原生 ctx.llm 实时脑洞推演引擎 (v2.11)
// ----------------------------------------------------------------------------
// 设计准则（SH1 / SH4 / SH5 / SH7 + 4.1–4.3）：
//   1. 无会话污染：直连宿主 ctx.get('llm') 单次无状态推演，严禁调用 sessions.create
//   2. 职责正交：脑洞卡只管「拍什么」（hero/heroType/mechanism/turn/hook），
//      prompt 收敛为 40–80 字种子，绝不硬塞色盘要求或死板动效教条；styleId/visualRef 仅作「建议搭配」
//   3. 批次多样性代码强校验：3 张卡 composition 互不相同、heroType >= 2 种、多维去重
//   4. 碰撞亲和加权 + 允许取舍；困难种子不删、按 easy:3/medium:2/hard:1 降权并带 risk
//   5. 兼容性保护：推理模型选 low/minimal 且删 temperature；非推理模型设 0.9
//   6. 诚实兜底：带有效 seedText 时包含原词与具象主角；无效词回退精标种子池
// ============================================================================
import { randomInt } from 'node:crypto'

export const SPARK_CATEGORIES = [
  { id: 'random', label: '全部随机' },
  { id: 'curious_science', label: '奇妙冷知识' },
  { id: 'kinetic_contraption', label: '解压物理机关' },
  { id: 'cozy_theater', label: '治愈光影剧场' },
  { id: 'tech_launch', label: '潮酷科技秀' },
  { id: 'rhythm_typo', label: '音律卡点' },
]

export const VISUAL_REF_COMPOSITIONS = [
  'orbital_rings',
  'domino_cascade',
  'fluid_nebula',
  'isometric_bloom',
  'kinetic_poster',
  'infinite_tunnel',
  'wave_spectrum',
  'origami_morph',
]

export const VALID_HERO_TYPES = [
  'geometric',
  'typographic',
  'abstract_field',
  'object',
  'organic',
]

export const VALID_CODE_FEASIBILITIES = ['easy', 'medium', 'hard']

export const VALID_STYLE_IDS = [
  'apple_spatial',
  'precision_geek',
  'kinetic_editorial',
  'concept_morph',
  'shader_cinema',
  'custom_dna',
]

export const VALID_ASPECTS = ['16:9', '9:16', '1:1']
export const VALID_DURATIONS = ['natural', '10', '25', '45']

const FEASIBILITY_WEIGHT = { easy: 3, medium: 2, hard: 1 }
const REALISTIC_MAT_RE = /(透明|玻璃|水晶|薄膜|折射|水膜|流体|液体|肥皂泡|腔体|镜片)/

export const VISUAL_MECHANISMS = [
  { id: 'infinite_zoom', label: '一镜到底无限尺度缩放', composition: 'infinite_tunnel', motionNote: '一镜穿镜 · 纵深缩放', affinity: ['tech_launch', 'curious_science'] },
  { id: 'topo_morph', label: '单一主角连续拓扑变形', composition: 'origami_morph', motionNote: '拓扑变形 · 连续承接', affinity: ['curious_science', 'cozy_theater', 'tech_launch'] },
  { id: 'rube_goldberg', label: '物理弹性连锁反应', composition: 'domino_cascade', motionNote: '物理连锁 · 逐级触发', affinity: ['kinetic_contraption', 'rhythm_typo'] },
  { id: 'iso_bloom', label: '2.5D 等轴测微缩层叠生长', composition: 'isometric_bloom', motionNote: '微缩层叠 · 逐级生长', affinity: ['kinetic_contraption', 'tech_launch'] },
  { id: 'bauhaus_bounce', label: '高反差几何巨字撞击', composition: 'kinetic_poster', motionNote: '几何撞击 · 节拍卡点', affinity: ['rhythm_typo', 'kinetic_contraption'] },
  { id: 'fluid_bokeh', label: '流体涡旋与景深穿梭', composition: 'fluid_nebula', motionNote: '流体涡旋 · 柔和景深', affinity: ['curious_science', 'cozy_theater'] },
  { id: 'blueprint_ignite', label: '工程蓝图线稿充能立体化', composition: 'isometric_bloom', motionNote: '线稿充能 · 立体展开', affinity: ['tech_launch', 'curious_science'] },
  { id: 'kaleido_fft', label: '对称万花筒声波谐振', composition: 'wave_spectrum', motionNote: '声波谐振 · 对称律动', affinity: ['rhythm_typo', 'tech_launch'] },
  { id: 'orbital_pull', label: '多体引力轨道环绕聚焦', composition: 'orbital_rings', motionNote: '引力环绕 · 聚焦收束', affinity: ['tech_launch', 'curious_science'] },
  { id: 'domino_flip', label: '多米诺错峰波浪翻转', composition: 'domino_cascade', motionNote: '错峰翻转 · 波浪传递', affinity: ['kinetic_contraption', 'rhythm_typo'] },
  { id: 'lens_refract', label: '三棱镜光学色散折射', composition: 'wave_spectrum', motionNote: '棱镜折射 · 光束分离', affinity: ['curious_science', 'tech_launch'] },
  { id: 'origami_unfold', label: '折纸沿折痕展开重组', composition: 'origami_morph', motionNote: '折痕展开 · 立体重组', affinity: ['cozy_theater', 'kinetic_contraption'] },
  { id: 'macro_focus', label: '微距移轴焦点呼吸', composition: 'fluid_nebula', motionNote: '微距移轴 · 焦点切换', affinity: ['cozy_theater', 'curious_science'] },
  { id: 'tunnel_portal', label: '多层视差框景穿越', composition: 'infinite_tunnel', motionNote: '视差框景 · 穿景切换', affinity: ['tech_launch', 'cozy_theater'] },
  { id: 'poster_grid', label: '国际网格分裂重排', composition: 'kinetic_poster', motionNote: '网格分裂 · 秩序重排', affinity: ['rhythm_typo', 'tech_launch'] },
  { id: 'pendulum_wave', label: '多摆相位差同步回归', composition: 'orbital_rings', motionNote: '相位谐波 · 节奏归一', affinity: ['kinetic_contraption', 'curious_science'] },
  { id: 'capillary_spread', label: '毛细涟漪层次晕染', composition: 'fluid_nebula', motionNote: '涟漪渗透 · 层次晕染', affinity: ['cozy_theater', 'curious_science'] },
  { id: 'gear_mesh', label: '齿轮咬合传动落锁', composition: 'orbital_rings', motionNote: '齿轮咬合 · 传动落锁', affinity: ['kinetic_contraption', 'curious_science'] },
  { id: 'voxel_rise', label: '体素像素块重力堆叠', composition: 'isometric_bloom', motionNote: '重力堆叠 · 错落成景', affinity: ['kinetic_contraption', 'rhythm_typo'] },
  { id: 'ribbon_trace', label: '贝塞尔光迹一笔画贯穿', composition: 'origami_morph', motionNote: '光迹一笔 · 贯穿转场', affinity: ['cozy_theater', 'tech_launch'] },
  { id: 'split_shutter', label: '几何快门斜切接力', composition: 'kinetic_poster', motionNote: '斜切快门 · 色块接力', affinity: ['rhythm_typo', 'tech_launch'] },
  { id: 'echo_ripple', label: '声学同心波纹共振', composition: 'wave_spectrum', motionNote: '同心声纹 · 临界共振', affinity: ['curious_science', 'rhythm_typo'] },
]

export const AESTHETIC_PALETTES = [
  { id: 'bauhaus_paper', name: '奶油暖纸 × 包豪斯朱红克莱因蓝', styleId: 'kinetic_editorial', customTone: '奶油纸感、弹性撞色、复古海报', palette: ['#FBF6EC', '#1D2433', '#E64833', '#2359D1', '#F0B429'] },
  { id: 'apple_glacier', name: 'Apple 钛金暗场 × 冰川青流光', styleId: 'apple_spatial', customTone: '钛金暗场、冰川流光、磨砂景深', palette: ['#090D16', '#162033', '#38BDF8', '#E2E8F0', '#818CF8'] },
  { id: 'mint_ghibli', name: '薄荷晴空 × 琥珀暖阳', styleId: 'custom_dna', customTone: '清新薄荷、琥珀暖阳、治愈微风', palette: ['#EEF7F2', '#1F3B36', '#2E9D7C', '#F2A541', '#FFDF9E'] },
  { id: 'abyss_jelly', name: '深海幽蓝 × 水母生物荧光青粉', styleId: 'shader_cinema', customTone: '深海幽蓝、生物冷光、悬浮微尘', palette: ['#050A14', '#10213A', '#22D3EE', '#F472B6', '#E0F2FE'] },
  { id: 'swiss_lemon', name: '瑞士暖白 × 炭黑柠檬黄', styleId: 'kinetic_editorial', customTone: '瑞士网格、炭黑利落、柠檬黄跃动', palette: ['#F7F5EF', '#171717', '#EAB308', '#3F3F46', '#14B8A6'] },
  { id: 'kodak_film', name: '复古柯达胶片 × 暖橙青灰', styleId: 'custom_dna', customTone: '胶片颗粒、暖橙逆光、青灰暗角', palette: ['#1A1614', '#312A27', '#E8833A', '#6DA3A8', '#F5E6D3'] },
  { id: 'matcha_washi', name: '抹茶和纸 × 朱砂墨韵', styleId: 'concept_morph', customTone: '抹茶和纸、朱砂点睛、温润留白', palette: ['#F2F0E4', '#2F3E34', '#C84B31', '#6E8B6B', '#1C221E'] },
  { id: 'cyber_obsidian', name: '赛博黑曜石 × 极光青紫', styleId: 'precision_geek', customTone: '黑曜石精密、极光青紫、锐利线条', palette: ['#0B0F19', '#1B2236', '#22D3EE', '#A78BFA', '#F8FAFC'] },
  { id: 'sand_terracotta', name: '暖沙陶土 × 钴蓝日光', styleId: 'custom_dna', customTone: '地中海暖沙、陶土质感、钴蓝高光', palette: ['#F6EFE4', '#2B241E', '#D1603D', '#2B5B84', '#E8C594'] },
  { id: 'midnight_gold', name: '午夜墨蓝 × 机械黄铜金', styleId: 'apple_spatial', customTone: '午夜墨蓝、拉丝黄铜、精密光影', palette: ['#0A101B', '#1A2438', '#D4A853', '#F5E6C4', '#60A5FA'] },
  { id: 'cloud_lilac', name: '云雾淡紫 × 柔雾珊瑚', styleId: 'concept_morph', customTone: '柔雾淡紫、温暖珊瑚、轻盈呼吸', palette: ['#F4F1FA', '#2D2640', '#7C5CFC', '#FF7E6B', '#22C55E'] },
  { id: 'forest_ember', name: '暗夜松林 × 提灯琥珀橙', styleId: 'shader_cinema', customTone: '暗夜松林、提灯暖光、温柔纵深', palette: ['#0B1410', '#182C23', '#F59E0B', '#6EE7B7', '#FEF3C7'] },
  { id: 'blueprint_cyan', name: '工程蓝图 × 纯白描线赤橙标', styleId: 'precision_geek', customTone: '蓝图网格、精密描线、赤橙标注', palette: ['#0D2744', '#163D69', '#F8FAFC', '#F97316', '#7DD3FC'] },
  { id: 'vinyl_plum', name: '黑胶莓紫 × 暖米奶油白', styleId: 'kinetic_editorial', customTone: '爵士黑胶、莓紫丝绒、暖米节奏', palette: ['#1B1020', '#331F3D', '#F43F5E', '#FDE68A', '#C4B5FD'] },
  { id: 'glacier_paper', name: '雾白冰纸 × 群青薄荷绿', styleId: 'concept_morph', customTone: '通透冰纸、群青线条、清脆节奏', palette: ['#F3F7FB', '#18283B', '#2563EB', '#10B981', '#F97316'] },
  { id: 'sunset_dusk', name: '暮色靛蓝 × 落日余晖玫橙', styleId: 'shader_cinema', customTone: '暮色靛蓝、余晖渐明、浪漫光弧', palette: ['#121024', '#2A1D42', '#FB7185', '#FBBF24', '#38BDF8'] },
]

export function deriveMotifRisks(motif) {
  const m = motif && typeof motif === 'object' ? motif : {}
  const out = new Set()
  if (Array.isArray(m.risk)) {
    for (const r of m.risk) {
      if (typeof r === 'string' && r.trim()) out.add(r.trim())
    }
  }
  if (m.heroType === 'organic') out.add('organic_hero')
  const matText = `${m.feasibilityNote || ''} ${m.hero || ''} ${m.title || ''}`
  if (m.codeFeasibility === 'hard' && REALISTIC_MAT_RE.test(matText)) {
    out.add('realistic_material')
  }
  if (Number(m.minSeconds) >= 22 || m.denseBeats === true) {
    out.add('dense_beats')
  }
  return [...out]
}

const RAW_SPARK_MOTIFS = [
  // curious_science (8)
  {
    id: 'motif-espresso-milk', category: 'curious_science', tag: '流体冷知识', title: '浓缩坠入冰牛奶',
    hook: '一滴深褐咖啡坠入冰奶，流体涡旋演完密度与扩散的舞蹈。',
    hero: '一滴浓缩咖啡', heroType: 'abstract_field',
    turn: '深褐水滴撞入冰奶后分裂出翻滚涡环，缠绕成云朵纹路缓缓静止',
    beats: '水珠坠落撞击液面 → 分裂出对流羽流与涡环 → 缠绕成云朵纹路静止',
    aspectRatio: '16:9', durationFeel: '25', minSeconds: 18, codeFeasibility: 'medium',
    feasibilityNote: '流体涡环与咖啡分层需用清晰对比边模拟扩散，避免整块糊成褐灰雾团',
  },
  {
    id: 'motif-escapement-gear', category: 'curious_science', tag: '精密冷知识', title: '擒纵轮切分零点一秒',
    hook: '走进机械表心脏，看擒纵轮如何把发条狂奔驯服成均匀滴答。',
    hero: '一枚黄铜擒纵齿轮', heroType: 'geometric',
    turn: '发条弧光狂奔冲刺，被擒纵叉一推一锁切出等距稳健的时间节拍',
    beats: '发条弧光冲刺 → 擒纵叉一推一锁切出节拍 → 游丝呼吸驱动秒针落点',
    aspectRatio: '16:9', durationFeel: '25', minSeconds: 16, codeFeasibility: 'easy',
    feasibilityNote: '齿轮齿牙啮合相位需按确定性角速度预计算，避免转动穿插错位',
  },
  {
    id: 'motif-soap-rainbow', category: 'curious_science', tag: '光学冷知识', title: '肥皂泡的彩虹薄膜',
    hook: '没有一滴颜料，光波只在纳米级水膜内外反射便织出流动彩虹。',
    hero: '一枚透明肥皂泡', heroType: 'object',
    turn: '白光斜切水膜发生内外干涉，原本透明无色的泡泡涌现流动虹环',
    beats: '白光斜切水膜 → 内外反射波叠加干涉 → 膜顶渐薄现出静谧虹环',
    aspectRatio: '1:1', durationFeel: '25', minSeconds: 18, codeFeasibility: 'hard',
    feasibilityNote: '透明薄膜与折射材质需靠清晰边缘高光分层，避免糊成灰白雾团',
  },
  {
    id: 'motif-crystal-resonance', category: 'curious_science', tag: '声学冷知识', title: '共振震响水晶杯',
    hook: '声波频率精准咬合杯壁固有节拍，微颤放大成碎光瞬间。',
    hero: '一只薄壁水晶高脚杯', heroType: 'object',
    turn: '零散声浪纷纷散逸，唯独同频声环叠加蓄能震起金色驻波',
    beats: '零散声浪撞击散逸 → 同频声环反复蓄能 → 杯沿泛起驻波化作星屑',
    aspectRatio: '16:9', durationFeel: '25', minSeconds: 18, codeFeasibility: 'hard',
    feasibilityNote: '透明玻璃折射与高频杯壁驻波需靠边缘高光分层表现，避免碎裂成杂乱灰片',
  },
  {
    id: 'motif-cat-righting', category: 'curious_science', tag: '物理冷知识', title: '猫咪的空中翻身术',
    hook: '不借外力也能凌空反转，角动量守恒藏在一次收腹扭腰里。',
    hero: '一只凌空翻转的猫', heroType: 'organic',
    turn: '前半身急旋与后半身舒展反向抵消角动量，悬空合环轻柔落定',
    beats: '前半身收缩旋出弧线 → 后半身舒展反向平衡 → 四爪展开轻柔落地',
    aspectRatio: '9:16', durationFeel: '25', minSeconds: 22, codeFeasibility: 'hard',
    feasibilityNote: '猫的剪影需靠耳尖、弓背与长尾的极简特征轮廓一眼辨认，碎块几何拼接极易失真',
  },
  {
    id: 'motif-sky-scattering', category: 'curious_science', tag: '光学冷知识', title: '为什么天空偏爱蓝色',
    hook: '阳光撞进大气微尘，短波蓝光四处翩翩散射点亮整座穹顶。',
    hero: '一束纯白平行光束', heroType: 'abstract_field',
    turn: '红橙长波径直穿透微尘，唯独蓝紫短波向四面弹跳铺满画幅',
    beats: '白光闯入微粒矩阵 → 长波直行而短波散射 → 整片画布染上澄澈蔚蓝',
    aspectRatio: '16:9', durationFeel: '25', minSeconds: 16, codeFeasibility: 'easy',
    feasibilityNote: '散射光束数量需克制留白，确保长波直行与短波散射的路径一目了然',
  },
  {
    id: 'motif-wave-breaker', category: 'curious_science', tag: '流体冷知识', title: '海浪为何卷起白沫',
    hook: '深海长波靠近浅滩被海底绊住脚跟，峰顶前倾翻卷成雪浪。',
    hero: '一道推进的深蓝涌浪', heroType: 'abstract_field',
    turn: '浅滩摩擦令波底放慢而波峰加速，长波凌空前卷化作气泡白沫',
    beats: '水分子画圆轨前行 → 浅滩让波底放慢 → 浪头前卷砸出气泡涟漪',
    aspectRatio: '16:9', durationFeel: '25', minSeconds: 18, codeFeasibility: 'medium',
    feasibilityNote: '浪峰翻卷曲线需以鲜明层次剖面表达，避免气泡粒子过多淹没浪头轮廓',
  },
  {
    id: 'motif-paper-fold-moon', category: 'curious_science', tag: '力学冷知识', title: '纸张对折的惊人厚度',
    hook: '轻薄白纸每对折一次，尺度指数飞跃直抵月光云端。',
    hero: '一张方正折痕白纸', heroType: 'object',
    turn: '薄如蝉翼的纸片反复对折，镜头拉远跨越高楼云层直通月球',
    beats: '对折变成书本与阶梯 → 尺度拉远跨过高楼云层 → 化作通向月球的光柱',
    aspectRatio: '9:16', durationFeel: '25', minSeconds: 20, codeFeasibility: 'medium',
    feasibilityNote: '指数尺度跨越较大，需用明确参照物与平滑对数缩放保持空间连贯',
  },

  // kinetic_contraption (8)
  {
    id: 'motif-keycap-domino', category: 'kinetic_contraption', tag: '解压物理机关', title: '键帽多米诺微缩城',
    hook: '一次清脆敲击唤醒整座键盘城市，键帽掀起整齐波浪。',
    hero: '一枚机械键帽', heroType: 'object',
    turn: '首枚键帽触底回弹推倒光柱，整片街道连锁倾覆后点亮全城暖灯',
    beats: '键帽触底推倒首排光柱 → 波浪沿街道错峰倾覆 → 末枚按键点亮全城暖灯',
    aspectRatio: '16:9', durationFeel: '25', minSeconds: 16, codeFeasibility: 'easy',
    feasibilityNote: '等轴测键帽阵列遮挡顺序需严格按深度排序，保证倾覆波浪整齐利落',
  },
  {
    id: 'motif-marble-musicbox', category: 'kinetic_contraption', tag: '解压物理机关', title: '弹珠滑轨音乐盒',
    hook: '玻璃弹珠沿悬浮轨道滚落，每撞响一片音板便漾开涟漪。',
    hero: '一颗玻璃弹珠', heroType: 'object',
    turn: '弹珠接连击中阶梯音片奏响和弦，末段坠入圆盘漾开三重光环',
    beats: '自斜坡俯冲蓄力 → 弹过阶梯音片触发和弦 → 落入圆盘漾开光环',
    aspectRatio: '1:1', durationFeel: '25', minSeconds: 18, codeFeasibility: 'medium',
    feasibilityNote: '弹珠与音片碰撞时刻须由预计算轨迹统一驱动，确保画面撞击与声响对齐',
  },
  {
    id: 'motif-paper-crane-wind', category: 'kinetic_contraption', tag: '解压物理机关', title: '千纸鹤的风洞舞',
    hook: '折纸纸鹤迎着可见流线滑翔，在阻力与升力间展开重组。',
    hero: '一只折纸千纸鹤', heroType: 'object',
    turn: '平面方纸沿对角折痕立起迎风穿过漩涡，展翼冲出画框',
    beats: '平面方纸沿折痕立起 → 迎风穿梭流线漩涡 → 展翼化作轨迹冲出画框',
    aspectRatio: '16:9', durationFeel: '25', minSeconds: 18, codeFeasibility: 'medium',
    feasibilityNote: '折纸千纸鹤需靠三角翼面与头尾折角剪影辨识，避免旋转时失去立体层次',
  },
  {
    id: 'motif-voxel-tower', category: 'kinetic_contraption', tag: '解压物理机关', title: '像素积木重力大厦',
    hook: '下落的彩色方块咬合消融，反冲生长成呼吸的立体塔楼。',
    hero: '一枚几何方块', heroType: 'geometric',
    turn: '方块接连落位满行消融，释放的反冲能量瞬间顶起对称高塔',
    beats: '方块接连入位 → 满行闪光消融 → 底部反冲顶起玻璃塔楼',
    aspectRatio: '9:16', durationFeel: '25', minSeconds: 16, codeFeasibility: 'easy',
    feasibilityNote: '堆叠方块下落轨迹需按网格对齐并控制数量，防止底部元素重叠闪烁',
  },
  {
    id: 'motif-mobius-gear', category: 'kinetic_contraption', tag: '解压物理机关', title: '莫比乌斯无限齿轮',
    hook: '沿着只有一面的莫比乌斯环，两列齿轮无尽翻转咬合前行。',
    hero: '一条莫比乌斯光带', heroType: 'geometric',
    turn: '齿轮越过扭转拐角时正面丝滑翻作背面，整圈形成闭合共振环',
    beats: '齿轮扣入带面启动 → 过拐角正面翻作背面 → 整圈形成闭合谐波',
    aspectRatio: '1:1', durationFeel: '25', minSeconds: 16, codeFeasibility: 'medium',
    feasibilityNote: '莫比乌斯带扭转面正反遮挡需精确分段排序，防止穿模闪烁',
  },
  {
    id: 'motif-pendulum-wave', category: 'kinetic_contraption', tag: '解压物理机关', title: '单摆波浪相位诗',
    hook: '十二颗摆球散落成蛇形波纹，数拍后奇迹般重新排成直线。',
    hero: '一排发光单摆球', heroType: 'geometric',
    turn: '整齐横排先分裂为双螺旋与菱形网格，节拍收束瞬间重新归一',
    beats: '横排释放分裂出蛇形波 → 交叉成双螺旋与菱形 → 瞬间重排为笔直光阵',
    aspectRatio: '16:9', durationFeel: '25', minSeconds: 16, codeFeasibility: 'easy',
    feasibilityNote: '各摆球周期须按整数拍比值精确设定，才能自然回归整齐直线',
  },
  {
    id: 'motif-popup-bookshelf', category: 'kinetic_contraption', tag: '解压物理机关', title: '微缩书架折叠工坊',
    hook: '拉动一张立体折页书脊，书房与旋转楼梯像机关一样层层立起。',
    hero: '一枚折页书脊', heroType: 'object',
    turn: '平铺纸面沿折线弹出成墙体与拱窗，散落书本依次归位定格',
    beats: '纸面沿折线立起成拱窗 → 书本依次滑入木架 → 窗外透出暖阳长影',
    aspectRatio: '16:9', durationFeel: '25', minSeconds: 20, codeFeasibility: 'medium',
    feasibilityNote: '多层卡纸折页展开顺序与投影需清晰错开，避免翻起瞬间相互穿插',
  },
  {
    id: 'motif-magnetic-sunflower', category: 'kinetic_contraption', tag: '解压物理机关', title: '磁力铁屑向日葵',
    hook: '隐藏磁极缓缓旋转，散乱微粒被无形力线牵引开出几何花盘。',
    hero: '一枚双极磁核', heroType: 'abstract_field',
    turn: '无序悬浮的微粒聚拢成黄金螺旋花瓣，磁极反转又绽放二次花潮',
    beats: '散乱微粒随磁场列队 → 聚拢成黄金螺旋花瓣 → 反转磁极绽放二次花潮',
    aspectRatio: '1:1', durationFeel: '25', minSeconds: 16, codeFeasibility: 'easy',
    feasibilityNote: '粒子沿磁力线排布需预计算分布锚点，保持黄金螺旋图案清晰可读',
  },

  // cozy_theater (8)
  {
    id: 'motif-paper-boat-lamp', category: 'cozy_theater', tag: '治愈光影剧场', title: '台灯下的折纸航船',
    hook: '深夜书桌暖灯下，一只纸船乘着微风穿过文具山脉驶向晨光。',
    hero: '一只白色折纸小船', heroType: 'object',
    turn: '草稿纸折出船舷沿桌灯光河摇曳穿行，最终停泊在晨光窗台',
    beats: '草稿纸折出尖船舷 → 穿过铅笔山脉光河 → 停泊晨光窗台',
    aspectRatio: '16:9', durationFeel: '45', minSeconds: 24, codeFeasibility: 'medium',
    feasibilityNote: '书桌道具与暖灯影域需精简留白，突出白色纸船轮廓避免背景抢戏',
  },
  {
    id: 'motif-rain-staff', category: 'cozy_theater', tag: '治愈光影剧场', title: '窗玻璃的雨滴五线谱',
    hook: '雨滴滑落夜窗，每一道汇流轨迹都在横线间弹成轻柔乐章。',
    hero: '一颗透明雨珠', heroType: 'abstract_field',
    turn: '独立雨珠沿五条平行横线滑行并吞小水滴，化作音符融入散景',
    beats: '雨珠敲窗激起光圈 → 沿五线滑行汇流水滴 → 化作音符融入散景',
    aspectRatio: '9:16', durationFeel: '25', minSeconds: 18, codeFeasibility: 'medium',
    feasibilityNote: '雨珠汇流路径需与五线谱横线对齐，避免水痕过细在缩略图下看不清',
  },
  {
    id: 'motif-dandelion-seasons', category: 'cozy_theater', tag: '治愈光影剧场', title: '蒲公英的四季漂流',
    hook: '绒毛种子离开草坡，借风穿过四季风物落定成新的绿意。',
    hero: '一枚蒲公英种子', heroType: 'organic',
    turn: '种子自花球腾空掠过春夏秋冬光景，触地瞬间漾开嫩芽圆环',
    beats: '自花球腾空起飞 → 掠过春夏秋冬光景 → 轻触泥土漾开嫩芽',
    aspectRatio: '16:9', durationFeel: '45', minSeconds: 24, codeFeasibility: 'hard',
    feasibilityNote: '蒲公英绒毛需用简洁放射伞骨剪影突出辨识度，四季换景控制元素总量',
  },
  {
    id: 'motif-vinyl-canyon', category: 'cozy_theater', tag: '治愈光影剧场', title: '黑胶唱针的声波峡谷',
    hook: '老式唱针轻轻落上唱片纹路，在起伏的声波峡谷里漫步。',
    hero: '一枚黄铜黑胶唱针', heroType: 'object',
    turn: '唱针轻吻旋转沟槽将平面纹路化作跃动峡谷，末拍化作余音微尘',
    beats: '唱臂缓降落上沟槽 → 微距穿行声波峡谷 → 乐句落幕化作微尘',
    aspectRatio: '1:1', durationFeel: '25', minSeconds: 18, codeFeasibility: 'medium',
    feasibilityNote: '微距沟槽纵深与唱针高光需保持清晰焦点层次，避免纹理闪烁摩尔纹',
  },
  {
    id: 'motif-paper-lamp', category: 'cozy_theater', tag: '治愈光影剧场', title: '慢下来的一盏纸灯',
    hook: '急促城市流星穿过云海，放慢呼吸变成一盏温暖的纸灯。',
    hero: '一颗拖尾冷白流星', heroType: 'object',
    turn: '疾驰棱角穿过柔雾后渐渐圆润降速，化作静静照亮四周的暖纸灯',
    beats: '流星在高楼线条间疾驰 → 穿雾减速棱角化圆 → 化作暖纸灯照亮萤火',
    aspectRatio: '16:9', durationFeel: '25', minSeconds: 20, codeFeasibility: 'easy',
    feasibilityNote: '从流星到纸灯的变形轮廓需连续清晰，控制节拍密度留足放缓呼吸感',
  },
  {
    id: 'motif-tea-cloud-letter', category: 'cozy_theater', tag: '治愈光影剧场', title: '热茶升起的云朵书信',
    hook: '杯中白雾袅袅升腾，在晨光里舒卷成飞向远方的云朵飞鸟。',
    hero: '一缕乳白茶雾', heroType: 'abstract_field',
    turn: '螺旋上升的散乱茶雾在斜光中凝聚出折纸飞鸟轮廓掠向晴空',
    beats: '茶雾自杯口螺旋升起 → 晨光里织出飞鸟轮廓 → 掠过屋顶融入晴空',
    aspectRatio: '9:16', durationFeel: '25', minSeconds: 20, codeFeasibility: 'medium',
    feasibilityNote: '茶雾软边缘需避免大片灰白发闷，飞鸟成形时刻要保留明确轮廓边界',
  },
  {
    id: 'motif-lighthouse-stars', category: 'cozy_theater', tag: '治愈光影剧场', title: '灯塔与归航的纸星',
    hook: '旋转光柱一次次扫过暗海，替迷路小光点指引回家方向。',
    hero: '一束灯塔旋转光柱', heroType: 'object',
    turn: '暗海上零散微点被光柱逐一点亮回应，汇集成安宁的港湾倒影',
    beats: '光柱在暗海画出扇形 → 散落光点逐一亮起回应 → 汇集成港湾倒影',
    aspectRatio: '16:9', durationFeel: '45', minSeconds: 22, codeFeasibility: 'easy',
    feasibilityNote: '光柱扫掠与远方光点回应需保持明暗分层，防止海面整片死黑',
  },
  {
    id: 'motif-stamp-sunset', category: 'cozy_theater', tag: '治愈光影剧场', title: '邮票里的迷你日落',
    hook: '钻进一枚锯齿边缘的复古邮票，里面藏着正在呼吸的落日海湾。',
    hero: '一枚齿孔复古邮票', heroType: 'object',
    turn: '静止邮票被镜头推入后唤醒整片海浪日落，尾声又收束回邮戳印记',
    beats: '锯齿邮票边框浮起 → 推入唤醒落日海平面 → 尾声收束成邮戳印记',
    aspectRatio: '1:1', durationFeel: '25', minSeconds: 18, codeFeasibility: 'easy',
    feasibilityNote: '锯齿邮票框景切入海平线时需注意边缘裁切干净，避免嵌套层错位',
  },

  // tech_launch (8)
  {
    id: 'motif-acoustic-cavity', category: 'tech_launch', tag: '潮酷科技秀', title: '透明声学腔体显形',
    hook: '声波唤醒悬浮透明声学腔体，演完降噪与环绕的纯粹。',
    hero: '一枚透明声学腔体', heroType: 'object',
    turn: '嘈杂噪波撞击外环消融，内部振膜化作同心环绕声场收束定格',
    beats: '噪波撞击外环消融 → 内部振膜展开同心声场 → 光环收束定格轮廓',
    aspectRatio: '16:9', durationFeel: '25', minSeconds: 18, codeFeasibility: 'hard',
    feasibilityNote: '透明薄膜与折射材质需靠清晰边缘高光分层，避免糊成灰白雾团',
  },
  {
    id: 'motif-cloud-flythrough', category: 'tech_launch', tag: '潮酷科技秀', title: '零点零三秒云端穿镜',
    hook: '指尖轻点弹射出光点，高速穿越节点与缓存瞬间返回结果。',
    hero: '一颗请求光点', heroType: 'abstract_field',
    turn: '光点穿入光纤隧道跃过三道门闸与缓存层，刹那间铺开澄明结果',
    beats: '自指尖弹射入隧道 → 穿过门闸与缓存层 → 化作满屏澄明结果',
    aspectRatio: '16:9', durationFeel: '25', minSeconds: 16, codeFeasibility: 'easy',
    feasibilityNote: '高速穿镜隧道需控制门闸层级密度，让每道缓存与节点闪回都能看清',
  },
  {
    id: 'motif-teardrop-hinge', category: 'tech_launch', tag: '潮酷科技秀', title: '水滴铰链微米闭合',
    hook: '拆解中央精密铰链，看微型连杆如何把锐角弯折化成柔弧。',
    hero: '一道金属水滴铰链', heroType: 'object',
    turn: '平面屏幕受压弯折成水滴曲线，微型连杆咬合卸去应力无缝闭合',
    beats: '屏幕受压折成水滴弧 → 微型连杆逐一咬合 → 零缝隙严密闭合',
    aspectRatio: '16:9', durationFeel: '25', minSeconds: 16, codeFeasibility: 'medium',
    feasibilityNote: '多连杆联动轨迹需保持严密几何约束，避免闭合瞬间零件重叠穿插',
  },
  {
    id: 'motif-synapse-spark', category: 'tech_launch', tag: '潮酷科技秀', title: '突触星火点亮灵感',
    hook: '简短提示词落进点阵，微光突触连锁点亮并凝聚出创意结构。',
    hero: '一颗多面体思考光核', heroType: 'abstract_field',
    turn: '散落脉冲经层级闪烁与剪枝收拢，最终凝聚成清晰有序的立体光图',
    beats: '脉冲射入点阵 → 节点闪烁并剪枝收拢 → 凝聚成有序立体光图',
    aspectRatio: '16:9', durationFeel: '25', minSeconds: 16, codeFeasibility: 'easy',
    feasibilityNote: '神经网络节点需分组高亮与剪枝收拢，避免密集连线糊成光团',
  },
  {
    id: 'motif-floating-lens', category: 'tech_launch', tag: '潮酷科技秀', title: '悬浮镜头模组呼吸',
    hook: '多层玻璃镜片沿光轴悬浮展开，演完微光聚成锐利焦点的瞬间。',
    hero: '五枚悬浮弧面镜片', heroType: 'object',
    turn: '散射光线穿越镜组逐级收窄对焦，在传感器平面点亮纯净星芒',
    beats: '散射光穿入悬浮镜组 → 镜片微调逐级收窄 → 传感器点亮纯净星芒',
    aspectRatio: '16:9', durationFeel: '25', minSeconds: 16, codeFeasibility: 'hard',
    feasibilityNote: '多层透明弧面镜片与光线折射需靠锐利边缘高光分层，避免糊成灰白雾团',
  },
  {
    id: 'motif-chip-city', category: 'tech_launch', tag: '潮酷科技秀', title: '固态芯片里的城市',
    hook: '镜头俯冲穿过晶圆表面，平面电路像立体都市般拔地而起。',
    hero: '一枚硅晶圆方片', heroType: 'geometric',
    turn: '二维蓝图方格逐层立体拔起，高速光流穿梭完毕再拉回掌心芯片',
    beats: '平面方格拔地而起 → 光流沿总线穿梭奔流 → 拉升回到极简芯片',
    aspectRatio: '16:9', durationFeel: '25', minSeconds: 18, codeFeasibility: 'medium',
    feasibilityNote: '晶圆电路立体拉起时需合理分层透视，保证光流路径清晰不显杂乱',
  },
  {
    id: 'motif-spatial-dome', category: 'tech_launch', tag: '潮酷科技秀', title: '空间音频的透明球体',
    hook: '悬浮声源球体沿三维经纬游走，织出看得见的立体声场。',
    hero: '一座半透明声学穹顶', heroType: 'geometric',
    turn: '鼓点、弦乐与人声分轨绕行经纬轨道，和弦收束瞬间汇回中心',
    beats: '异色声源沿经纬游走 → 声场交错包裹视角 → 和弦收束汇回中心',
    aspectRatio: '1:1', durationFeel: '25', minSeconds: 16, codeFeasibility: 'easy',
    feasibilityNote: '经纬轨道与异色声源球体需保持前后遮挡关系清晰，凸显环绕立体感',
  },
  {
    id: 'motif-maglev-slider', category: 'tech_launch', tag: '潮酷科技秀', title: '超导磁浮的零摩擦',
    hook: '合金滑块微微抬离导轨，借着冷蓝力场滑出丝滑无阻弧线。',
    hero: '一枚几何合金滑块', heroType: 'object',
    turn: '排斥力场稳稳托起滑块掠过弯轨，减速刹那精准锁入终点泊位',
    beats: '底面激起排斥光垫抬起 → 沿弯轨高速滑掠 → 减速精准锁入泊位',
    aspectRatio: '16:9', durationFeel: '25', minSeconds: 15, codeFeasibility: 'easy',
    feasibilityNote: '悬浮滑块与冷蓝排斥光垫间需保持清晰间隙与阴影变化以体现离地感',
  },

  // rhythm_typo (8)
  {
    id: 'motif-bauhaus-beat', category: 'rhythm_typo', tag: '音律卡点', title: '包豪斯几何踩点秀',
    hook: '圆、方、三角踩着鼓点弹性撞击，重组出鲜活海报构图。',
    hero: '一枚朱红弹性圆球', heroType: 'geometric',
    turn: '圆球撞裂方块引发错峰翻转，末拍齐齐定格成平衡海报构图',
    beats: '圆球砸地撞裂方块 → 三原色错峰翻转排列 → 齐齐定格平衡构图',
    aspectRatio: '1:1', durationFeel: '10', minSeconds: 10, codeFeasibility: 'easy',
    feasibilityNote: '撞击重组节奏宜精简图形数量，每拍只保留一个清晰主撞击焦点',
  },
  {
    id: 'motif-year-domino', category: 'rhythm_typo', tag: '音律卡点', title: '年度数字多米诺',
    hook: '巨型撞色数字跟着节拍接力翻转，演完一年的高光瞬间。',
    hero: '一组巨型几何数字块', heroType: 'typographic',
    turn: '天数如骨牌般快速叠高切镜，末拍翻开停留在下一年的新起点',
    beats: '数字骨牌快速叠高 → 节拍切镜抛起高光数 → 翻开停留新起点',
    aspectRatio: '9:16', durationFeel: '10', minSeconds: 10, codeFeasibility: 'easy',
    feasibilityNote: '巨型数字切换需确保关键数字每幕至少有一帧完整无裁切可读',
  },
  {
    id: 'motif-arcade-waveform', category: 'rhythm_typo', tag: '音律卡点', title: '街机波形节拍器',
    hook: '坐标网格随低音鼓呼吸，几何棱镜分裂成对称频谱矩阵。',
    hero: '一枚旋转几何棱镜', heroType: 'geometric',
    turn: '棱镜蓄势分裂出对称波形阵列，末拍齐声收拢成闪亮中心线',
    beats: '网格随节拍呼吸蓄势 → 棱镜分裂成频谱矩阵 → 收拢成中心光线',
    aspectRatio: '1:1', durationFeel: '10', minSeconds: 10, codeFeasibility: 'easy',
    feasibilityNote: '频谱波形柱状数量宜适度控制，保持锐利边缘对比与干净留白',
  },
  {
    id: 'motif-swiss-poster-type', category: 'rhythm_typo', tag: '音律卡点', title: '瑞士海报弹性碰撞',
    hook: '规整的网格分栏突然觉醒，字块与色条彼此推挤重新排版。',
    hero: '一根柠檬黄竖向色条', heroType: 'typographic',
    turn: '竖向色条顶开规整栅格，字块斜切重排并干净卡在黄金比例上',
    beats: '色条顶开规整栅格 → 字块斜切飞入新位置 → 卡在黄金比例停驻',
    aspectRatio: '9:16', durationFeel: '10', minSeconds: 10, codeFeasibility: 'easy',
    feasibilityNote: '字块推挤重排时须做边界与互不重叠检查，避免标题被色条遮挡',
  },
  {
    id: 'motif-caffeine-beat', category: 'rhythm_typo', tag: '音律卡点', title: '咖啡因的晨间节拍',
    hook: '从闹钟震动到第一口浓香，把起床瞬间拍成明快色块快闪。',
    hero: '一颗焦糖咖啡豆', heroType: 'object',
    turn: '咖啡豆自震颤闹钟弹飞落入磨豆机，碎成颗粒雨推高满格能量条',
    beats: '闹钟震动弹飞咖啡豆 → 落入磨豆机化作颗粒 → 蒸汽推高能量条',
    aspectRatio: '9:16', durationFeel: '10', minSeconds: 10, codeFeasibility: 'easy',
    feasibilityNote: '快闪转场紧凑，每个晨间道具只需极简剪影即可一眼辨识',
  },
  {
    id: 'motif-type-dive', category: 'rhythm_typo', tag: '音律卡点', title: '黑胶鼓点的字块跳水',
    hook: '拟声词块踩着反拍自四周俯冲，撞击底线溅起几何水花。',
    hero: '一块撞色方块文字', heroType: 'typographic',
    turn: '高空俯冲的字块撞击底线炸开三角水花，反拍翻转为下一组词块',
    beats: '字块自高空俯冲 → 撞击底线炸开水花 → 反拍翻成下一组词',
    aspectRatio: '1:1', durationFeel: '10', minSeconds: 8, codeFeasibility: 'easy',
    feasibilityNote: '俯冲拟声词块落点需留出安全边距，避免撞击瞬间溢出画幅裁切',
  },
  {
    id: 'motif-hue-wheel', category: 'rhythm_typo', tag: '音律卡点', title: '色相轮盘的八拍变奏',
    hook: '八个扇形色块轮流点亮缩放，在斜切转场中完成色彩接力。',
    hero: '一座八格色相圆盘', heroType: 'geometric',
    turn: '首拍扇区弹开充满视口并逐拍斜切接力，末拍旋回圆盘稳稳呼吸',
    beats: '首拍扇区弹满视口 → 每拍斜切接力互补色 → 末拍旋回圆盘呼吸',
    aspectRatio: '16:9', durationFeel: '10', minSeconds: 8, codeFeasibility: 'easy',
    feasibilityNote: '扇形色块接力需保证前后景明暗反差鲜明，避免相邻色相糊成一片',
  },
  {
    id: 'motif-neon-keys', category: 'rhythm_typo', tag: '音律卡点', title: '指尖划过的霓虹琴键',
    hook: '虚拟琴键逐一按下，纵深空间弹起高低错落的光柱音浪。',
    hero: '一枚光点触控环', heroType: 'object',
    turn: '触控环横扫压下琴键升起音浪天际线，高潮和弦瞬间化作柔光扩散',
    beats: '光点快跑压下琴键 → 音浪升起成天际线 → 高潮和弦化作柔光',
    aspectRatio: '16:9', durationFeel: '10', minSeconds: 10, codeFeasibility: 'easy',
    feasibilityNote: '触控环与琴键高度变化须配清晰机位推进，避免全程机位静止不动',
  },
]

export const SPARK_MOTIFS = RAW_SPARK_MOTIFS.map((m) => ({
  ...m,
  risk: deriveMotifRisks(m),
}))

const SEED_LENSES = [
  { label: '器物微距视角', heroType: 'object', styleId: 'apple_spatial', durationFeel: '25', aspectRatio: '16:9', tonePrefix: '微距光影' },
  { label: '几何变形推演', heroType: 'geometric', styleId: 'concept_morph', durationFeel: '25', aspectRatio: '16:9', tonePrefix: '连续形变' },
  { label: '排印节奏快闪', heroType: 'typographic', styleId: 'kinetic_editorial', durationFeel: '10', aspectRatio: '9:16', tonePrefix: '节奏排印' },
]

function secureRandomInt(max) {
  const n = Math.max(1, Math.floor(Number(max) || 1))
  return randomInt(0, n)
}

export function pickDistinctRandom(list, count) {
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

function weightedPickDistinct(list, count, weightFn) {
  const pool = Array.isArray(list) ? list.slice() : []
  const target = Math.min(Math.max(0, count), pool.length)
  const out = []
  for (let i = 0; i < target; i += 1) {
    const weights = pool.map((item) => Math.max(1, Math.round((Number(weightFn(item)) || 1) * 1000)))
    const totalWeight = weights.reduce((acc, w) => acc + w, 0)
    let r = secureRandomInt(totalWeight)
    let chosenIdx = pool.length - 1
    for (let j = 0; j < pool.length; j += 1) {
      r -= weights[j]
      if (r < 0) {
        chosenIdx = j
        break
      }
    }
    out.push(pool[chosenIdx])
    pool.splice(chosenIdx, 1)
  }
  return out
}

function cleanStr(v, maxLen = 400) {
  if (typeof v !== 'string') return ''
  return v.replace(/\r?\n+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen)
}

function normalizeHeroKey(hero) {
  return cleanStr(hero, 40)
    .replace(/[一二三四五六七八九十两\d]+[枚颗只道束张片排组座缕滴个根条块]/g, '')
    .replace(/的/g, '')
    .toLowerCase()
    .trim()
}

function extractSeedCoreTopic(seedText) {
  return cleanStr(seedText, 80)
    .replace(/[《》“”"'。！？!?,，；;：:、（）()\[\]{}<>~`·@#$%^&*_+=|/\\\-—…\s]+/g, '')
    .trim()
    .slice(0, 14)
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

function defaultPaletteForStyle(styleId) {
  const found = AESTHETIC_PALETTES.find((p) => p.styleId === styleId)
  return found ? found.palette.slice() : AESTHETIC_PALETTES[1].palette.slice()
}

export function inferHeroType(raw) {
  const src = raw && typeof raw === 'object' ? raw : {}
  if (VALID_HERO_TYPES.includes(src.heroType)) return src.heroType
  const blob = `${src.hero || ''} ${src.title || ''} ${src.tag || ''} ${src.hook || ''} ${src.prompt || ''}`
  if (/(猫|犬|狗|鸟|鱼|鲸|蝶|虫|鹿|狐|蛙|蒲公英|花朵|树苗|人物|舞者|手掌|羽翼|生命|动物|蝴蝶)/.test(blob)) return 'organic'
  if (/(字块|数字|字母|标题|词块|海报字|文字|金句|符号|排印|标语)/.test(blob)) return 'typographic'
  if (/(光束|流光|咖啡|茶雾|雨珠|海浪|涌浪|声波|星火|突触|脉冲|微粒|流体|光点|云雾|涡旋|磁场|光场)/.test(blob)) return 'abstract_field'
  if (/(齿轮|棱镜|圆球|方块|莫比乌斯|单摆|晶圆|穹顶|色相|圆盘|多面体|几何|波形|网格|三角|矩阵|折面)/.test(blob)) return 'geometric'
  return 'object'
}

export function inferRisksForSpark(spark) {
  const src = spark && typeof spark === 'object' ? spark : {}
  const heroType = inferHeroType(src)
  const risk = new Set()
  if (Array.isArray(src.risk)) {
    for (const r of src.risk) {
      if (typeof r === 'string' && r.trim()) risk.add(r.trim())
    }
  }
  if (heroType === 'organic') risk.add('organic_hero')
  const matText = `${src.feasibilityNote || ''} ${src.hero || ''} ${src.title || ''}`
  if (src.codeFeasibility === 'hard' && REALISTIC_MAT_RE.test(matText)) risk.add('realistic_material')
  const minSec = Number(src.minSeconds) || 0
  if (minSec >= 22) risk.add('dense_beats')
  return [...risk]
}

export function normalizeSparkItem(raw, fallbackIndex = 0, usedIds = new Set()) {
  const src = raw && typeof raw === 'object' ? raw : {}
  const styleId = VALID_STYLE_IDS.includes(src.styleId) ? src.styleId : 'apple_spatial'
  const fallbackPalette = defaultPaletteForStyle(styleId)
  const vr = src.visualRef && typeof src.visualRef === 'object' ? src.visualRef : {}

  const composition = VISUAL_REF_COMPOSITIONS.includes(vr.composition)
    ? vr.composition
    : VISUAL_REF_COMPOSITIONS[fallbackIndex % VISUAL_REF_COMPOSITIONS.length]

  const rawPal = Array.isArray(vr.palette) ? vr.palette : []
  const palette = [0, 1, 2, 3, 4].map((i) => normalizeHex(rawPal[i], fallbackPalette[i]))

  const title = cleanStr(src.title, 20) || `灵感提案 ${fallbackIndex + 1}`
  const tag = cleanStr(src.tag, 10) || '创意灵感'
  const hook = cleanStr(src.hook, 60) || title
  const hero = cleanStr(src.hero, 28) || title
  const heroType = inferHeroType({ ...src, hero, title, tag, hook })
  const mechByComp = VISUAL_MECHANISMS.find((m) => m.composition === composition) || VISUAL_MECHANISMS[0]
  const mechanismId = cleanStr(src.mechanismId, 48) || mechByComp.id
  const mechanism = cleanStr(src.mechanism, 32) || mechByComp.label
  const turn = cleanStr(src.turn, 60) || hook
  const beats = cleanStr(src.beats, 100)
  const codeFeasibility = VALID_CODE_FEASIBILITIES.includes(src.codeFeasibility) ? src.codeFeasibility : 'easy'
  const feasibilityNote = cleanStr(src.feasibilityNote, 80)
  const minSecRaw = Number(src.minSeconds)
  const minSeconds = Number.isFinite(minSecRaw) && minSecRaw > 0
    ? Math.max(6, Math.min(60, Math.round(minSecRaw)))
    : (src.durationFeel === '10' ? 10 : 16)
  const motifId = cleanStr(src.motifId, 64)
  const paletteId = cleanStr(src.paletteId, 48)
  const prompt = cleanStr(src.prompt, 120) || `以${hero}为主角，用${mechanism}拍「${title}」：${turn}。`
  const customTone = cleanStr(src.customTone, 48) || '清晰分层、节奏呼吸'
  const aspectRatio = VALID_ASPECTS.includes(src.aspectRatio) ? src.aspectRatio : '16:9'
  const rawDur = src.durationFeel !== undefined ? String(src.durationFeel).trim() : 'natural'
  const durationFeel = VALID_DURATIONS.includes(rawDur) ? rawDur : 'natural'
  const motionNote = cleanStr(vr.motionNote, 24) || mechByComp.motionNote

  const risk = inferRisksForSpark({
    ...src,
    hero,
    title,
    heroType,
    codeFeasibility,
    feasibilityNote,
    minSeconds,
  })

  let id = cleanStr(src.id, 48).replace(/[^a-zA-Z0-9_-]/g, '')
  if (!id || usedIds.has(id)) {
    id = `spark-${Date.now().toString(36)}-${fallbackIndex}-${secureRandomInt(9999)}`
  }
  usedIds.add(id)

  const out = {
    id,
    title,
    tag,
    hook,
    prompt,
    hero,
    heroType,
    mechanism,
    mechanismId,
    turn,
    minSeconds,
    codeFeasibility,
    feasibilityNote,
    risk,
    motifId,
    paletteId,
    styleId,
    customTone,
    aspectRatio,
    durationFeel,
    visualRef: {
      composition,
      palette,
      motionNote,
    },
  }
  if (beats) out.beats = beats
  return out
}

export function extractSparksJson(rawText) {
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
      if (parsed && Array.isArray(parsed.sparks)) return parsed.sparks
      if (Array.isArray(parsed)) return parsed
    } catch {
      // try next candidate
    }
  }
  return null
}

function clampModifier(v) {
  const n = Number(v)
  if (!Number.isFinite(n) || n <= 0) return 1
  return Math.min(1, Math.max(0.1, n))
}

function buildSeedPrompt(motif, mechanism) {
  return `以${motif.hero}为主角，用${mechanism.label}拍「${motif.title}」：${motif.turn}。`
}

function buildCollisionSeeds({
  category = 'random',
  excludeTitles = [],
  excludeMotifIds = [],
  excludeMechanismIds = [],
  excludeHeroes = [],
  weightModifiers = null,
  count = 3,
} = {}) {
  const validCat = SPARK_CATEGORIES.some((c) => c.id === category) ? category : 'random'
  const exTitles = new Set((Array.isArray(excludeTitles) ? excludeTitles : []).map((t) => cleanStr(t, 40).toLowerCase()).filter(Boolean))
  const exMotifs = new Set((Array.isArray(excludeMotifIds) ? excludeMotifIds : []).map((x) => cleanStr(x, 64)).filter(Boolean))
  const exMechs = new Set((Array.isArray(excludeMechanismIds) ? excludeMechanismIds : []).map((x) => cleanStr(x, 64)).filter(Boolean))
  const exHeroes = new Set((Array.isArray(excludeHeroes) ? excludeHeroes : []).map((x) => normalizeHeroKey(x)).filter(Boolean))

  const motifMod = (weightModifiers && weightModifiers.motif) || {}
  const mechMod = (weightModifiers && weightModifiers.mechanism) || {}

  const catFiltered = validCat === 'random'
    ? SPARK_MOTIFS
    : SPARK_MOTIFS.filter((m) => m.category === validCat)
  const freshPool = catFiltered.filter((m) => (
    !exTitles.has(m.title.toLowerCase())
    && !exMotifs.has(m.id)
    && !exHeroes.has(normalizeHeroKey(m.hero))
  ))
  const motifPool = freshPool.length >= count
    ? freshPool
    : (catFiltered.length >= count ? catFiltered : SPARK_MOTIFS)

  // Pick motifs weighted by codeFeasibility * gentle evidence modifier (never > 1, never 0)
  const motifWeight = (m) => {
    const base = FEASIBILITY_WEIGHT[m.codeFeasibility] || 2
    return base * clampModifier(motifMod[m.id])
  }

  // Ensure initial picks already favor heroType diversity & distinct compositions
  const chosenMotifs = []
  const poolCopy = motifPool.slice()
  for (let i = 0; i < count && poolCopy.length > 0; i += 1) {
    let pickPool = poolCopy
    if (i === count - 1 && chosenMotifs.length >= 2 && new Set(chosenMotifs.map((m) => m.heroType)).size < 2) {
      const altTypes = poolCopy.filter((m) => m.heroType !== chosenMotifs[0].heroType)
      if (altTypes.length > 0) pickPool = altTypes
    }
    const [picked] = weightedPickDistinct(pickPool, 1, motifWeight)
    if (!picked) break
    chosenMotifs.push(picked)
    const rmIdx = poolCopy.findIndex((m) => m.id === picked.id)
    if (rmIdx >= 0) poolCopy.splice(rmIdx, 1)
  }

  const usedComps = new Set()
  const usedMechIds = new Set()
  const palettes = pickDistinctRandom(AESTHETIC_PALETTES, Math.max(count, chosenMotifs.length))

  return chosenMotifs.map((motif, idx) => {
    const freshMechs = VISUAL_MECHANISMS.filter((mc) => !usedComps.has(mc.composition) && !usedMechIds.has(mc.id) && !exMechs.has(mc.id))
    const compMechs = freshMechs.length > 0
      ? freshMechs
      : VISUAL_MECHANISMS.filter((mc) => !usedComps.has(mc.composition) && !usedMechIds.has(mc.id))
    const mechPool = compMechs.length > 0 ? compMechs : VISUAL_MECHANISMS
    const mechWeight = (mc) => {
      const hasAffinity = Array.isArray(mc.affinity) && mc.affinity.includes(motif.category)
      return (hasAffinity ? 2.5 : 1) * clampModifier(mechMod[mc.id])
    }
    const [mechanism] = weightedPickDistinct(mechPool, 1, mechWeight)
    usedComps.add(mechanism.composition)
    usedMechIds.add(mechanism.id)
    return {
      motif,
      mechanism,
      palette: palettes[idx % palettes.length],
    }
  })
}

function makeProceduralCardFromSeed(seed, idx, usedIds) {
  const { motif, mechanism, palette } = seed
  return normalizeSparkItem({
    title: motif.title,
    tag: motif.tag,
    hook: motif.hook,
    prompt: buildSeedPrompt(motif, mechanism),
    hero: motif.hero,
    heroType: motif.heroType,
    mechanism: mechanism.label,
    mechanismId: mechanism.id,
    turn: motif.turn,
    beats: motif.beats,
    minSeconds: motif.minSeconds,
    codeFeasibility: motif.codeFeasibility,
    feasibilityNote: motif.feasibilityNote,
    risk: motif.risk,
    motifId: motif.id,
    paletteId: palette.id,
    styleId: palette.styleId,
    customTone: palette.customTone,
    aspectRatio: motif.aspectRatio,
    durationFeel: motif.durationFeel,
    visualRef: {
      composition: mechanism.composition,
      palette: palette.palette,
      motionNote: mechanism.motionNote,
    },
  }, idx, usedIds)
}

function pickReplacementCard({
  category,
  usedIds,
  usedTitles,
  usedHeroes,
  usedComps,
  usedMotifIds,
  usedMechIds,
  requireDifferentHeroTypeFrom,
  excludeTitles = [],
  excludeMotifIds = [],
  excludeMechanismIds = [],
  excludeHeroes = [],
  weightModifiers = null,
  fallbackIndex = 0,
}) {
  const exTitles = new Set((Array.isArray(excludeTitles) ? excludeTitles : []).map((t) => cleanStr(t, 40).toLowerCase()).filter(Boolean))
  const exMotifs = new Set((Array.isArray(excludeMotifIds) ? excludeMotifIds : []).map((x) => cleanStr(x, 64)).filter(Boolean))
  const exHeroes = new Set((Array.isArray(excludeHeroes) ? excludeHeroes : []).map((x) => normalizeHeroKey(x)).filter(Boolean))
  const motifMod = (weightModifiers && weightModifiers.motif) || {}
  const mechMod = (weightModifiers && weightModifiers.mechanism) || {}

  const validCat = SPARK_CATEGORIES.some((c) => c.id === category) ? category : 'random'
  const basePool = validCat === 'random' ? SPARK_MOTIFS : SPARK_MOTIFS.filter((m) => m.category === validCat)

  const filterMotifs = (pool, strictExcludes) => pool.filter((m) => {
    if (usedTitles.has(m.title.toLowerCase())) return false
    if (usedHeroes.has(normalizeHeroKey(m.hero))) return false
    if (usedMotifIds.has(m.id)) return false
    if (requireDifferentHeroTypeFrom && m.heroType === requireDifferentHeroTypeFrom) return false
    if (strictExcludes) {
      if (exTitles.has(m.title.toLowerCase())) return false
      if (exMotifs.has(m.id)) return false
      if (exHeroes.has(normalizeHeroKey(m.hero))) return false
    }
    return true
  })

  let candidates = filterMotifs(basePool, true)
  if (candidates.length === 0) candidates = filterMotifs(SPARK_MOTIFS, true)
  if (candidates.length === 0) candidates = filterMotifs(basePool, false)
  if (candidates.length === 0) candidates = filterMotifs(SPARK_MOTIFS, false)
  if (candidates.length === 0) {
    candidates = SPARK_MOTIFS.filter((m) => !requireDifferentHeroTypeFrom || m.heroType !== requireDifferentHeroTypeFrom)
  }

  const [motif] = weightedPickDistinct(candidates, 1, (m) => (FEASIBILITY_WEIGHT[m.codeFeasibility] || 2) * clampModifier(motifMod[m.id]))
  const exMechs = new Set((Array.isArray(excludeMechanismIds) ? excludeMechanismIds : []).map((x) => cleanStr(x, 64)).filter(Boolean))
  let mechCandidates = VISUAL_MECHANISMS.filter((mc) => !usedComps.has(mc.composition) && !usedMechIds.has(mc.id) && !exMechs.has(mc.id))
  if (mechCandidates.length === 0) mechCandidates = VISUAL_MECHANISMS.filter((mc) => !usedComps.has(mc.composition))
  if (mechCandidates.length === 0) mechCandidates = VISUAL_MECHANISMS

  const [mechanism] = weightedPickDistinct(mechCandidates, 1, (mc) => {
    const aff = Array.isArray(mc.affinity) && mc.affinity.includes(motif.category)
    return (aff ? 2.5 : 1) * clampModifier(mechMod[mc.id])
  })
  const [palette] = pickDistinctRandom(AESTHETIC_PALETTES, 1)

  return makeProceduralCardFromSeed({ motif, mechanism, palette }, fallbackIndex, usedIds)
}

export function enforceSparkBatchDiversity(cards, opts = {}) {
  const targetCount = Math.max(1, Number(opts.count) || 3)
  const usedIds = new Set()
  const usedTitles = new Set()
  const usedHeroes = new Set()
  const usedComps = new Set()
  const usedMotifIds = new Set()
  const usedMechIds = new Set()
  const result = []

  const input = Array.isArray(cards) ? cards : []
  for (let i = 0; i < input.length && result.length < targetCount; i += 1) {
    const norm = normalizeSparkItem(input[i], i, usedIds)
    const tKey = norm.title.toLowerCase()
    const hKey = normalizeHeroKey(norm.hero)
    const isDupTitle = usedTitles.has(tKey)
    const isDupHero = Boolean(hKey && usedHeroes.has(hKey))
    const isDupComp = usedComps.has(norm.visualRef.composition)
    const violatesHeroVariety = (
      result.length === targetCount - 1
      && result.length >= 2
      && new Set(result.map((c) => c.heroType)).size === 1
      && norm.heroType === result[0].heroType
    )

    if (!isDupTitle && !isDupHero && !isDupComp && !violatesHeroVariety) {
      result.push(norm)
      usedTitles.add(tKey)
      if (hKey) usedHeroes.add(hKey)
      usedComps.add(norm.visualRef.composition)
      if (norm.motifId) usedMotifIds.add(norm.motifId)
      if (norm.mechanismId) usedMechIds.add(norm.mechanismId)
      continue
    }

    const needAltHeroType = (
      result.length >= 1
      && new Set(result.map((c) => c.heroType)).size === 1
      && (result.length === targetCount - 1 || violatesHeroVariety)
    ) ? result[0].heroType : ''

    const repl = pickReplacementCard({
      category: opts.category || 'random',
      usedIds,
      usedTitles,
      usedHeroes,
      usedComps,
      usedMotifIds,
      usedMechIds,
      requireDifferentHeroTypeFrom: needAltHeroType,
      excludeTitles: opts.excludeTitles,
      excludeMotifIds: opts.excludeMotifIds,
      excludeMechanismIds: opts.excludeMechanismIds,
      excludeHeroes: opts.excludeHeroes,
      weightModifiers: opts.weightModifiers,
      fallbackIndex: result.length,
    })
    result.push(repl)
    usedTitles.add(repl.title.toLowerCase())
    const rh = normalizeHeroKey(repl.hero)
    if (rh) usedHeroes.add(rh)
    usedComps.add(repl.visualRef.composition)
    if (repl.motifId) usedMotifIds.add(repl.motifId)
    if (repl.mechanismId) usedMechIds.add(repl.mechanismId)
  }

  while (result.length < targetCount) {
    const needAltHeroType = (
      result.length === targetCount - 1
      && result.length >= 2
      && new Set(result.map((c) => c.heroType)).size === 1
    ) ? result[0].heroType : ''
    const repl = pickReplacementCard({
      category: opts.category || 'random',
      usedIds,
      usedTitles,
      usedHeroes,
      usedComps,
      usedMotifIds,
      usedMechIds,
      requireDifferentHeroTypeFrom: needAltHeroType,
      excludeTitles: opts.excludeTitles,
      excludeMotifIds: opts.excludeMotifIds,
      excludeMechanismIds: opts.excludeMechanismIds,
      excludeHeroes: opts.excludeHeroes,
      weightModifiers: opts.weightModifiers,
      fallbackIndex: result.length,
    })
    result.push(repl)
    usedTitles.add(repl.title.toLowerCase())
    const rh = normalizeHeroKey(repl.hero)
    if (rh) usedHeroes.add(rh)
    usedComps.add(repl.visualRef.composition)
    if (repl.motifId) usedMotifIds.add(repl.motifId)
    if (repl.mechanismId) usedMechIds.add(repl.mechanismId)
  }

  return result.slice(0, targetCount)
}

export function generateProceduralSparks({
  category = 'random',
  seedText = '',
  excludeTitles = [],
  excludeMotifIds = [],
  excludeMechanismIds = [],
  excludeHeroes = [],
  weightModifiers = null,
  count = 3,
} = {}) {
  const cleanSeed = cleanStr(seedText, 120)
  const coreTopic = extractSeedCoreTopic(cleanSeed)
  const usedIds = new Set()

  if (coreTopic.length >= 2) {
    const mechPool = pickDistinctRandom(VISUAL_MECHANISMS, VISUAL_MECHANISMS.length)
    const usedComps = new Set()
    const pickedMechs = []
    for (const mc of mechPool) {
      if (usedComps.has(mc.composition)) continue
      usedComps.add(mc.composition)
      pickedMechs.push(mc)
      if (pickedMechs.length >= count) break
    }
    const palettes = pickDistinctRandom(AESTHETIC_PALETTES, count)
    const lensTemplates = [
      {
        titleSuffix: '微距剖面',
        hero: `具象化的「${coreTopic}」核心器物`,
        turn: `从静止的「${coreTopic}」表层切入内部结构，揭示意想不到的反差`,
        hook: `从「${coreTopic}」出发，剖开微观结构演完一处核心转折。`,
      },
      {
        titleSuffix: '连续变形',
        hero: `由「${coreTopic}」抽象出的几何主角`,
        turn: `「${coreTopic}」对应的几何轮廓一镜变形为全新意象再收束回归`,
        hook: `把「${coreTopic}」化作单一几何形态，借连续变形讲清核心概念。`,
      },
      {
        titleSuffix: '排印卡点',
        hero: `「${coreTopic}」主标字块`,
        turn: `围绕「${coreTopic}」的关键字块撞击拆分，重组成新结论定格`,
        hook: `用「${coreTopic}」做排印主角，踩着利落节奏完成字块碰撞反转。`,
      },
    ]

    const rawSeedCards = SEED_LENSES.slice(0, count).map((lens, idx) => {
      const tpl = lensTemplates[idx % lensTemplates.length]
      const mech = pickedMechs[idx % pickedMechs.length]
      const pal = palettes[idx % palettes.length]
      return normalizeSparkItem({
        title: `${coreTopic.slice(0, 6)}${tpl.titleSuffix}`,
        tag: lens.label,
        hook: tpl.hook,
        prompt: `以${tpl.hero}为主角，用${mech.label}拍「${coreTopic}」：${tpl.turn}。`,
        hero: tpl.hero,
        heroType: lens.heroType,
        mechanism: mech.label,
        mechanismId: mech.id,
        turn: tpl.turn,
        minSeconds: lens.durationFeel === '10' ? 10 : 16,
        codeFeasibility: 'easy',
        motifId: '',
        paletteId: pal.id,
        styleId: lens.styleId,
        customTone: `${lens.tonePrefix}、${pal.customTone}`,
        aspectRatio: lens.aspectRatio,
        durationFeel: lens.durationFeel,
        visualRef: {
          composition: mech.composition,
          palette: pal.palette,
          motionNote: mech.motionNote,
        },
      }, idx, usedIds)
    })

    return enforceSparkBatchDiversity(rawSeedCards, {
      category,
      count,
      excludeTitles,
      excludeMotifIds,
      excludeMechanismIds,
      excludeHeroes,
      weightModifiers,
    })
  }

  const seeds = buildCollisionSeeds({
    category,
    excludeTitles,
    excludeMotifIds,
    excludeMechanismIds,
    excludeHeroes,
    weightModifiers,
    count,
  })
  const rawCards = seeds.map((s, idx) => makeProceduralCardFromSeed(s, idx, usedIds))
  return enforceSparkBatchDiversity(rawCards, {
    category,
    count,
    excludeTitles,
    excludeMotifIds,
    excludeMechanismIds,
    excludeHeroes,
    weightModifiers,
  })
}

function buildRagSparkHint(packSnapshot) {
  if (!packSnapshot || typeof packSnapshot !== 'object') return ''
  const lines = []
  const patterns = Array.isArray(packSnapshot.patterns) ? packSnapshot.patterns : []
  if (patterns.length > 0) {
    const picks = pickDistinctRandom(patterns, Math.min(2, patterns.length))
    for (const p of picks) {
      const name = cleanStr(p?.name || p?.id, 24)
      const tip = cleanStr(p?.whenToUse, 48)
      if (name) lines.push(`- 技法参考「${name}」${tip ? `：${tip}` : ''}`)
    }
  }
  const films = Array.isArray(packSnapshot.films) ? packSnapshot.films : []
  if (films.length > 0 && Array.isArray(films[0]?.learnings) && films[0].learnings.length > 0) {
    const pick = pickDistinctRandom(films[0].learnings, 1)[0]
    if (typeof pick === 'string' && pick.trim()) {
      lines.push(`- 节奏灵感：${cleanStr(pick, 56)}`)
    }
  }
  return lines.join('\n')
}

function buildSparksPrompts({
  category,
  seedText,
  excludeTitles,
  excludeHeroes,
  excludeMechanismIds,
  seeds,
  packSnapshot,
}) {
  const cleanSeed = cleanStr(seedText, 180)
  const catObj = SPARK_CATEGORIES.find((c) => c.id === category) || SPARK_CATEGORIES[0]
  const excludeList = (Array.isArray(excludeTitles) ? excludeTitles : [])
    .map((t) => cleanStr(t, 30))
    .filter(Boolean)
    .slice(0, 18)
  const excludeHeroList = (Array.isArray(excludeHeroes) ? excludeHeroes : [])
    .map((h) => cleanStr(h, 24))
    .filter(Boolean)
    .slice(0, 18)
  const excludeMechList = (Array.isArray(excludeMechanismIds) ? excludeMechanismIds : [])
    .map((m) => cleanStr(m, 32))
    .filter(Boolean)
    .slice(0, 18)
  const ragHint = buildRagSparkHint(packSnapshot)

  const system = [
    '你是顶级代码动画创意总监，负责为「摇个脑洞」构思拍什么（题材、唯一主角、核心视觉机制与转折）。',
    '输出必须是纯 JSON 对象，格式为 {"sparks":[...恰好3项]}，不要输出解释文字或多余 Markdown。',
    '严禁使用 Emoji。严禁写出千篇一律的“霓虹星空粒子”或平庸 PPT 大纲腔。',
    '职责边界：脑洞卡只管「拍什么」，不要在 prompt 里硬塞色盘、配色方案或写死动效物理教条（例如不要写“强调蓄力预备与阻尼余波”或指定某种缓动曲线）；styleId/customTone/visualRef 仅作为「建议搭配」。',
    '集合要求：3 张卡的 visualRef.composition 必须互不相同，heroType 至少覆盖 2 种不同类型，主角与片名互不重复。',
    '每项字段规范：',
    '- title: 4~12字短片名称，有画面感与记忆点',
    '- tag: 4~6字趣味题材标签',
    '- hero: 唯一的视觉主角（一个清晰名词短语）',
    `- heroType: 只能是 ${VALID_HERO_TYPES.join(' | ')}`,
    '- mechanism: 一个核心视觉机制（短语）',
    '- turn: 一句话核心转折或反差',
    '- hook: 18~36字一句话看点摘要',
    '- prompt: 40~80字精炼种子描述，只写清「题材 + 唯一主角 + 核心视觉机制 + 关键转折」，留足大纲阶段的创作空间；严禁写色盘要求与死板动效教条',
    '- beats: 可选，一句参考节拍链（大纲阶段可推翻重构）',
    '- minSeconds: 讲完核心转折的最短合理秒数（整数，如 8~25）',
    `- codeFeasibility: 只能是 ${VALID_CODE_FEASIBILITIES.join(' | ')}`,
    '- feasibilityNote: 一句话写清代码兑现难点（easy 可简短或留空）',
    `- styleId: 建议搭配，只能是 ${VALID_STYLE_IDS.join(' | ')}`,
    '- customTone: 建议搭配的3~5个质感词，用顿号分隔',
    '- aspectRatio: 建议搭配，只能是 16:9 | 9:16 | 1:1',
    '- durationFeel: 建议搭配，只能是 natural | 10 | 25 | 45',
    `- visualRef: { composition: 只能是 ${VISUAL_REF_COMPOSITIONS.join(' | ')}, palette: 建议搭配的恰好5个 #RRGGBB 色值([背景底色,次级层,主视觉焦点色,高光对比色,文字/细节色]), motionNote: <=14字核心镜头与机制批注 }`,
  ].join('\n')

  const lines = []
  if (cleanSeed) {
    lines.push(`用户已写下的灵感词/半截想法：「${cleanSeed}」`)
    lines.push('请围绕用户的核心词发散推演 3 个截然不同主角类型、不同视觉机制与导演视角的代码动画种子。')
  } else {
    lines.push(`本次方向偏好：${catObj.label}（${catObj.id}）`)
    lines.push('请结合以下 3 组真随机碰撞配方，推演出 3 个让人眼前一亮、好玩又有辨识度的代码动画种子：')
    lines.push('提示：三个碰撞维度不必全部保留；某个机制或色彩建议与题材不相容时，可以大胆替换或舍弃，并在 hook 中自然体现你的取舍。')
    seeds.forEach((s, idx) => {
      lines.push(`${idx + 1}. 题材意象：${s.motif.tag} · ${s.motif.title}（主角参考：${s.motif.hero} [${s.motif.heroType}]）｜视觉机制：${s.mechanism.label}｜建议搭配色盘：${s.palette.name} ${s.palette.palette.join(',')}`)
    })
  }
  if (excludeList.length > 0) {
    lines.push(`请避开这些最近已经摇过的片名（绝不重复）：${excludeList.join('、')}`)
  }
  if (excludeHeroList.length > 0) {
    lines.push(`请尽量避开这些最近已用过的主角：${excludeHeroList.join('、')}`)
  }
  if (excludeMechList.length > 0) {
    lines.push(`请尽量换掉这些最近已用过的机制 ID：${excludeMechList.join('、')}`)
  }
  if (ragHint) {
    lines.push(`可选镜头灵感参考：\n${ragHint}`)
  }
  lines.push('请立即返回纯 JSON 对象 {"sparks":[...3项]}。')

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

function selectSparkReasoningEffort(modelInfo) {
  const reasoning = modelInfo && modelInfo.reasoning
  if (!reasoning || !Array.isArray(reasoning.efforts) || reasoning.efforts.length === 0) {
    return { hasReasoning: false, effort: undefined }
  }
  const ids = reasoning.efforts.map((e) => e?.id).filter(Boolean)
  if (ids.includes('low')) return { hasReasoning: true, effort: 'low' }
  if (ids.includes('minimal')) return { hasReasoning: true, effort: 'minimal' }
  return { hasReasoning: true, effort: reasoning.defaultEffort }
}

function extractTextFromChunk(chunk) {
  if (!chunk || typeof chunk !== 'object') return ''
  if (chunk.type === 'text-delta' && typeof chunk.text === 'string') return chunk.text
  return ''
}

export async function generateIdeaSparks({
  ctx = null,
  packSnapshot = null,
  category = 'random',
  seedText = '',
  provider = '',
  model = '',
  excludeTitles = [],
  excludeMotifIds = [],
  excludeMechanismIds = [],
  excludeHeroes = [],
  weightModifiers = null,
  timeoutMs = 18000,
} = {}) {
  const validCat = SPARK_CATEGORIES.some((c) => c.id === category) ? category : 'random'
  const cleanSeed = cleanStr(seedText, 180)
  const seeds = buildCollisionSeeds({
    category: validCat,
    excludeTitles,
    excludeMotifIds,
    excludeMechanismIds,
    excludeHeroes,
    weightModifiers,
    count: 3,
  })

  const fallbackSparks = () => generateProceduralSparks({
    category: validCat,
    seedText: cleanSeed,
    excludeTitles,
    excludeMotifIds,
    excludeMechanismIds,
    excludeHeroes,
    weightModifiers,
    count: 3,
  })

  const llm = ctx && typeof ctx.get === 'function' ? ctx.get('llm') : undefined
  const agentDefaultModel = ctx && typeof ctx.get === 'function' ? ctx.get('agentDefaultModel') : undefined

  if (!llm || typeof llm.prepareCall !== 'function') {
    return {
      ok: true,
      source: 'procedural',
      category: validCat,
      modelLabel: '',
      sparks: fallbackSparks(),
    }
  }

  const route = await resolveLlmRoute(llm, agentDefaultModel, provider, model)
  if (!route) {
    return {
      ok: true,
      source: 'procedural',
      category: validCat,
      modelLabel: '',
      sparks: fallbackSparks(),
    }
  }

  const ac = new AbortController()
  const timer = setTimeout(() => ac.abort(new Error('SPARKS_TIMEOUT')), Math.max(1000, Number(timeoutMs) || 18000))
  if (typeof timer.unref === 'function') timer.unref()

  let modelLabel = route.model
  try {
    const prompts = buildSparksPrompts({
      category: validCat,
      seedText: cleanSeed,
      excludeTitles,
      excludeHeroes,
      excludeMechanismIds,
      seeds,
      packSnapshot,
    })

    const prepared = await llm.prepareCall(
      { provider: route.provider, model: route.model, maxTokens: 1500 },
      ac.signal,
      (controls, modelInfo) => {
        if (modelInfo && typeof modelInfo.name === 'string' && modelInfo.name.trim()) {
          modelLabel = modelInfo.name.trim()
        }
        const reasoningInfo = selectSparkReasoningEffort(modelInfo)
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
      const delta = extractTextFromChunk(chunk)
      if (delta) rawText += delta
      if (chunk && chunk.type === 'block-end' && chunk.block && chunk.block.type === 'text' && typeof chunk.block.text === 'string') {
        fallbackBlockText += chunk.block.text
      }
    }

    const parsed = extractSparksJson(rawText || fallbackBlockText)
    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error('SPARKS_EMPTY_PARSE')
    }

    const excludedSet = new Set(
      (Array.isArray(excludeTitles) ? excludeTitles : [])
        .map((t) => cleanStr(t, 40).toLowerCase())
        .filter(Boolean),
    )
    const filteredParsed = parsed.length > 3
      ? parsed.filter((item) => !excludedSet.has(cleanStr(item?.title, 40).toLowerCase()))
      : parsed

    const sparks = enforceSparkBatchDiversity(filteredParsed.length > 0 ? filteredParsed : parsed, {
      category: validCat,
      count: 3,
      excludeTitles,
      excludeMotifIds,
      excludeMechanismIds,
      excludeHeroes,
      weightModifiers,
    })

    return {
      ok: true,
      source: 'llm',
      category: validCat,
      modelLabel,
      sparks,
    }
  } catch {
    return {
      ok: true,
      source: 'procedural',
      category: validCat,
      modelLabel: '',
      sparks: fallbackSparks(),
    }
  } finally {
    clearTimeout(timer)
  }
}
