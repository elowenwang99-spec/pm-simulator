// 心脏跳动 · 产品经理模拟器 - 统一 10 关与 SMTI 配置文件
// 第 1~3 关已完整实装；第 4~10 关预留标准数据结构，便于团队增量开发

export const STAGES_CONFIG = [
  {
    id: 1,
    month: 1,
    title: '热身小任务',
    ruleName: '速度锚点',
    status: 'playable',
    feishuVerb: '时段打磨 + AI进度同步',
    trapSummary: '任务一提前交被狂夸 → 任务二提前交只回👍 → 任务三准点交被批状态下滑',
    breakthroughSummary: '找林琳取经 + 云文档引用《心跳火花一期复盘》升级至90分 + 周一AI进度同步 + 周二准点交付'
  },
  {
    id: 2,
    month: 1,
    title: '老板的“你觉得呢”',
    ruleName: '签字的句号 & 怪谈#3',
    status: 'playable',
    feishuVerb: '日历查老板定稿会 + 纪要留痕',
    trapSummary: '大群直接反驳+2早已定稿进开发的21:00强提醒需求',
    breakthroughSummary: '查Alex日历发现已定稿 → AI先肯定留存价值再提“打盹卖萌文案+免打扰开关” → 纪要写为“用户调研结论”'
  },
  {
    id: 3,
    month: 1,
    title: '提前散会的逃生警报',
    ruleName: '别回头（怪谈#1）',
    status: 'playable',
    feishuVerb: '5秒退会逃生 + 改状态躲追杀',
    trapSummary: '回应运营“再简单对一下”，被拖入3小时需求蔓延时间黑洞',
    breakthroughSummary: '5秒内果断离开视频会议 + 第一时间切换飞书状态为【会议中】或【外出/休假中】'
  },
  {
    id: 4,
    month: 2,
    title: '一句“顺便加个功能”',
    ruleName: '不要删除需求（怪谈#5）',
    status: 'planned',
    feishuVerb: '需求池合并/延期代替删除 + 核对工期',
    trapSummary: '直球拒绝跨部门需求或在需求池点“删除”触发需求午夜复活与投诉',
    breakthroughSummary: '私聊研发核工期，将需求移入P2/合并至二期规划池，用ROI与排期挡回加塞'
  },
  {
    id: 5,
    month: 2,
    title: '全员“我没意见”',
    ruleName: '纪要陷阱（怪谈#11）',
    status: 'planned',
    feishuVerb: '云文档划掉强塞@自己 + 群内逐一@签收',
    trapSummary: '轻信满屏“没意见”直接进开发，遭安全治理与研发甩锅，且被纪要暗塞额外活',
    breakthroughSummary: '逐行检查会后纪要划掉非职责项，并在群里逐一@研发、设计、安全治理文字确认留痕'
  },
  {
    id: 6,
    month: 2,
    title: '周末塞来的急活',
    ruleName: '拒绝的价格（含怪谈#10双头骗陷阱）',
    status: 'planned',
    feishuVerb: '查考勤规范 + AI把优先级选择题抛回给+1',
    trapSummary: '直接说“不做”被批缺乏大局观；硬接或两头骗导致主线崩盘与对质社死',
    breakthroughSummary: '绝口不提“我不做”，核对倒排表后用AI把“保主线还是保隔壁PPT”的选择题抛回给+1'
  },
  {
    id: 7,
    month: 2,
    title: '研发进度亮红灯',
    ruleName: '暗戳戳催DDL（怪谈#6）',
    status: 'planned',
    feishuVerb: 'AI委婉施压同步风险 / 2分钟撤回大法',
    trapSummary: '大群直接催研发提测引发产研对立',
    breakthroughSummary: '用AI假装同步上下游依赖风险暗戳戳给DDL，或触发撤回彩蛋让研发主动报进度'
  },
  {
    id: 8,
    month: 3,
    title: '原型验收测出离谱Bug',
    ruleName: '暴露风险的艺术',
    status: 'planned',
    feishuVerb: '迷你聊天模拟器捉虫 + 先私聊再大群同步',
    trapSummary: '在有+2的大群公开@研发吹哨，演变成协作事故',
    breakthroughSummary: '先私聊研发设计对齐反讽词黑名单与气泡避让方案，再在大群发带解法温和同步'
  },
  {
    id: 9,
    month: 3,
    title: '上线零Bug零投诉',
    ruleName: '完美的恐怖真相（怪谈#4）+ 摆脱工具人',
    status: 'planned',
    feishuVerb: '反常自查数据看板 + 沉淀SOP交接杂活',
    trapSummary: '以为零客诉稳了，实际灰度开关没开/埋点全挂，同时被杂活淹没缺席二期规划',
    breakthroughSummary: '主动自查揪出流量/埋点问题，沉淀自助配置SOP交接运营并发送价值复盘周报'
  },
  {
    id: 10,
    month: 3,
    title: '全量上线与转正答辩',
    ruleName: '复盘里的名字 + Cursor彩蛋（怪谈#9）',
    status: 'planned',
    feishuVerb: '综合调用：分功定责与转正答辩',
    trapSummary: '过度谦让功劳+大包大揽背盲锅，或情绪化甩锅研发',
    breakthroughSummary: '用数据链锚定核心贡献，专业归因低端机GPU兼容问题并切降级止损，成功转正'
  }
];

export const SMTI_TYPES = {
  SBI: { code: 'CTRL', full: 'Calm Taiji Risk Leader', title: '太极拿捏大师', verdict: '先看风向再开口，从不说“我不做”，但锅永远丝滑地飘不到你头上。' },
  SBA: { code: 'BOSS', full: 'Bing Output Super Star', title: '向上管理大师', verdict: '反应极快、话术极稳，任何需求到了你手里都能包装成高光产出。' },
  SPI: { code: 'SAFE', full: 'Silent And Friendly Expert', title: '端水防雷专家', verdict: '情报做足、礼貌拉满，靠极致的稳妥与高情商平稳度过试用期。' },
  SPA: { code: 'IMSB', full: 'Intern Manager Super Beiguo', title: '纯爱大冤种', verdict: '秒回消息、客气满分，你的友善值几乎撑起了整个项目组的氛围。' },
  DBI: { code: 'IMNB', full: 'Intel Master No Bullshit', title: '理性破局硬核派', verdict: '不玩虚的，靠日历、数据和留痕说话，用硬逻辑守住每一条底线。' },
  DBA: { code: 'GANG', full: 'Gutsy Argument No Give-in', title: '整顿职场直球王', verdict: '别人心里想的你真敢说出口，凭一股不内耗的硬气硬生生杀出重围。' },
  DPI: { code: 'NERD', full: 'Neat Evidence Real Data', title: '实诚细节控', verdict: '零职场套路，全靠老老实实查资料、抠细节把项目一步步推上线。' },
  DPA: { code: 'RUSH', full: 'Rapid Unstoppable Super Hustler', title: '蒙眼狂奔行动派', verdict: '遇事不犹豫、干活不绕弯，主打一个先冲再说的高速执行力。' }
};

export function computeSMTI(metrics) {
  const c1 = metrics.S >= metrics.D ? 'S' : 'D';
  const c2 = metrics.B >= metrics.P ? 'B' : 'P';
  const c3 = metrics.I >= metrics.A ? 'I' : 'A';
  return SMTI_TYPES[c1 + c2 + c3] || SMTI_TYPES.SBI;
}
