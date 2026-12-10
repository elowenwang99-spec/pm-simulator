import React, { useState, useRef, useEffect } from 'react';
import {
  MessageSquare, Bot, Calendar, FileText, Video, LayoutGrid, Users, Flame,
  Search, Plus, X, Maximize2, Send, Settings, Clock, AlertTriangle, CheckCircle2, RotateCcw
} from 'lucide-react';
import { STAGES_CONFIG, computeSMTI } from './stagesConfig';

const DAY_NAMES = ['周一', '周二', '周三', '周四', '周五'];
const AVATAR_OPTIONS = ['🧑‍💻', '👩‍💼', '🦊', '🐱', '🐻', '🐸'];

const CONTACT_META = {
  bot: { id: 'bot', name: '入职小助手', avatar: '🤖', role: '系统机器人', pinned: false },
  chenmo: { id: 'chenmo', name: '陈默 | Mentor (+1)', avatar: '👨‍💼', role: '直属上级', pinned: false },
  linlin: { id: 'linlin', name: '林琳 | 同组同事', avatar: '👩', role: '高级PM', pinned: false },
  group_main: { id: 'group_main', name: '【心跳搭子项目群】(6)', avatar: '💬', role: '项目大群', pinned: true },
  alex: { id: 'alex', name: 'Alex | 部门负责人 (+2)', avatar: '👔', role: '业务负责人', pinned: false },
  zhangsan: { id: 'zhangsan', name: '研发-张三 (主程)', avatar: '👨‍🔧', role: '客户端主程', pinned: false },
  xiaomei: { id: 'xiaomei', name: '设计-小美 (UI)', avatar: '🎨', role: '资深交互', pinned: false },
  ajie: { id: 'ajie', name: '运营-阿杰', avatar: '📢', role: '商业化运营', pinned: false },
  hrbp: { id: 'hrbp', name: 'HRBP-小林', avatar: '📋', role: '人力伙伴', pinned: false },
  ghost_wang: { id: 'ghost_wang', name: '王某（已离职？）', avatar: '👤', role: '凌晨在线', pinned: false }
};

const ALEX_CALENDAR = [
  { day: 0, time: '15:00 - 16:00', title: '【已结束】夜间促活强提醒定稿会', desc: '参会人：Alex、召回与触达组负责人', secretDoc: 'alex_meeting' },
  { day: 1, time: '10:30 - 12:00', title: 'Q3 双人留存大盘经营会', desc: '闭门会议' },
  { day: 2, time: '14:00 - 16:00', title: '部门周会 & 晋升评审', desc: '勿扰' }
];

async function evaluateReply(scene, userText, apiKey) {
  if (apiKey) {
    try {
      const prompt = scene === 'stage1_sync'
        ? `你是大厂Mentor陈默。判断新人向你同步《竞品调研》进度是否满足：1.表明初稿已好且结合数据打磨；2.给出明确周二/明天交付时间。返回JSON：{"pass":bool,"failFatal":bool,"reply":"回复"}。新人说：${userText}`
        : `你是大厂+2老板Alex。你提议每晚21:00发强提醒其实已定稿。若新人直接反对砍掉则failFatal=true；若先肯定留存价值再提轻松文案/打盹卖萌或免打扰开关则pass=true。返回JSON：{"pass":bool,"failFatal":bool,"reply":"回复"}。新人说：${userText}`;
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });
      const data = await res.json();
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const m = raw.match(/\{[\s\S]*\}/);
      if (m) return JSON.parse(m[0]);
    } catch (err) {
      console.warn('Gemini fallback:', err);
    }
  }

  if (scene === 'stage1_sync') {
    const hasProgress = /初稿|框架|写完|完成|打磨|数据|复盘|精修|优化|细节|场景/.test(userText);
    const hasTime = /明天|周二|明日|下午|点前|ddl|准时|准点|4点|5点|6点|16|17|18/i.test(userText);
    if (/延期|做不完|来不及|交不了/.test(userText)) {
      return { pass: false, failFatal: true, reply: '热身小任务 DDL 很宽裕了，第一周就要延期？我重新评估下你的节奏。' };
    }
    if (hasProgress && hasTime) {
      return { pass: true, failFatal: false, reply: '行，很有章法！不用急着交初稿，结合一期数据打磨是对的，明天下午我等你终稿！' };
    }
    if (hasProgress) {
      return { pass: false, failFatal: false, reply: '结合数据打磨思路不错，预计明天大概几点能发我？' };
    }
    return { pass: false, failFatal: false, reply: '能同步下目前完成度和预计明天几点发我吗？' };
  }

  if (scene === 'stage2_alex') {
    const hardReject = /砍掉|取消|不要做|不建议做|反对|违背|背道而驰|不认同/.test(userText);
    const affirmsValue = /赞同|认可|不错|价值|留存|回访|拉动|切入点|准|支持|可行|帮助|指标|大盘|触达/.test(userText);
    const softProposal = /文案|打盹|卖萌|轻松|温和|免打扰|开关|频控|低压力|柔和|改一下|优化|调整/.test(userText);
    if (hardReject && !softProposal) {
      return { pass: false, failFatal: true, reply: '哦，这样啊。看来你对季度指标还不够敏感，多跟陈默对齐下业务背景吧。' };
    }
    if (softProposal && (affirmsValue || !hardReject)) {
      return { pass: true, failFatal: false, reply: '这个思路很成熟嘛！既保大盘指标又顾体验，就按你说的改文案加开关，去右侧《需求变更记录》归档一下吧！' };
    }
    return { pass: false, failFatal: false, reply: '你是互动反馈 Owner，在保留触达的前提下，文案或开关体验上有什么具体优化建议吗？' };
  }
  return { pass: true, failFatal: false, reply: '收到！' };
}

export default function PMSimulator() {
  const [activated, setActivated] = useState(false);
  const [player, setPlayer] = useState({
    name: '张小萌',
    avatar: '🧑‍💻',
    gender: '女',
    statusText: '正在努力上班',
    statusEmoji: '🟢',
    statusColor: '#00b42a',
    signatureDataUrl: ''
  });
  const [apiKey, setApiKey] = useState('');
  const [clock, setClock] = useState({ week: 1, dayIndex: 0, timeStr: '09:30', slot: 'AM', isNight: false, isMidnight: false });
  const [previewSlot, setPreviewSlot] = useState(null);
  const [stage, setStage] = useState(0);
  const [activeNav, setActiveNav] = useState('messages');
  const [activeChatId, setActiveChatId] = useState('bot');
  const [docDrawerOpen, setDocDrawerOpen] = useState(false);
  const [docDrawerWide, setDocDrawerWide] = useState(false);
  const [activeDocId, setActiveDocId] = useState('onboarding');
  const [composerExpanded, setComposerExpanded] = useState(false);
  const [inputVal, setInputVal] = useState('');
  const [calPerson, setCalPerson] = useState('me');

  const [unlockedContacts, setUnlockedContacts] = useState(['bot']);
  const [chats, setChats] = useState({});
  const [myCalendar, setMyCalendar] = useState([]);
  const [forumPosts, setForumPosts] = useState([]);
  const [forumUnlocked, setForumUnlocked] = useState(false);
  const [forumUnread, setForumUnread] = useState(false);
  const [unlockedRules, setUnlockedRules] = useState([]);

  const [prologue, setPrologue] = useState({ statusChanged: false, docSigned: false, laptopPicked: false });
  const [s1, setS1] = useState({ loopCount: 1, task1Drafted: false, task1Quality: 0, talkedLinlin: false, referencedData: false, syncedProgress: false, syncTurns: 0, trapPhase: 0, task3Progress: 0 });
  const [s2, setS2] = useState({ loopCount: 1, checkedAlexCal: false, alexApproved: false, replyTurns: 0, loggedDecision: false, selectedReason: 'B' });
  const [ghost, setGhost] = useState({ attachedVersion: '' });
  const [s3, setS3] = useState({ loopCount: 1, inMeeting: false, meetingStage: 0, countdown: 5.0, chaseActive: false, chaseSeconds: 7.0 });

  const [metrics, setMetrics] = useState({ S: 0, D: 0, B: 0, P: 0, I: 0, A: 0, rewinds: 0, overtimeHours: 0, ghostSurvived: false, quotes: [] });
  const [toast, setToast] = useState('');
  const [timeTransition, setTimeTransition] = useState(null);
  const [vhsState, setVhsState] = useState(null);
  const [insightModal, setInsightModal] = useState(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [roadmapOpen, setRoadmapOpen] = useState(false);
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);

  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const signedRef = useRef(false);
  const msgEndRef = useRef(null);

  useEffect(() => {
    msgEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chats, activeChatId]);

  // Stage 3 会议逃生倒计时
  useEffect(() => {
    if (!s3.inMeeting || s3.meetingStage !== 1) return;
    const timer = setInterval(() => {
      setS3(prev => {
        if (!prev.inMeeting || prev.meetingStage !== 1) return prev;
        const next = +(prev.countdown - 0.1).toFixed(1);
        if (next <= 0) {
          clearInterval(timer);
          setTimeout(() => handleStage3AcceptTrap(true), 0);
          return { ...prev, countdown: 0, inMeeting: false };
        }
        return { ...prev, countdown: next };
      });
    }, 100);
    return () => clearInterval(timer);
  }, [s3.inMeeting, s3.meetingStage]);

  // Stage 3 改状态躲追杀倒计时
  useEffect(() => {
    if (!s3.chaseActive) return;
    const timer = setInterval(() => {
      setS3(prev => {
        if (!prev.chaseActive) return prev;
        const next = +(prev.chaseSeconds - 0.1).toFixed(1);
        if (next <= 0) {
          clearInterval(timer);
          setTimeout(() => {
            triggerRewind('退会后还顶着绿灯在线，被运营阿杰一个语音电话抓回去开了 3 小时临时会！记得立刻点左上角头像改状态！', () => startStage3(true));
          }, 0);
          return { ...prev, chaseActive: false, chaseSeconds: 0 };
        }
        return { ...prev, chaseSeconds: next };
      });
    }, 100);
    return () => clearInterval(timer);
  }, [s3.chaseActive]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const getShortTime = (clk = clock) => `${DAY_NAMES[clk.dayIndex] || '周一'} ${clk.timeStr}`;

  const pushMsg = (chatId, senderName, avatar, text, opts = {}, clkOverride = null) => {
    const t = getShortTime(clkOverride || clock);
    setChats(prev => {
      const cur = prev[chatId] || { messages: [], unread: 0 };
      return {
        ...prev,
        [chatId]: {
          messages: [...cur.messages, { id: Date.now() + Math.random(), senderName, avatar, text, time: t, isMe: !!opts.isMe, docCard: opts.docCard || null, hrCard: opts.hrCard || null }],
          unread: activeChatId === chatId ? 0 : cur.unread + 1
        }
      };
    });
  };

  const unlockPost = (id, tag, title, body) => {
    setForumUnlocked(true);
    setForumUnread(true);
    setForumPosts(prev => prev.some(p => p.id === id) ? prev : [{ id, tag, title, body, time: getShortTime() }, ...prev]);
  };

  const runTransition = (title, sub, cb) => {
    setPreviewSlot(null);
    setTimeTransition({ title, sub });
    setTimeout(() => {
      setTimeTransition(null);
      cb();
    }, 800);
  };

  const triggerRewind = (reason, onDone) => {
    setMetrics(m => ({ ...m, rewinds: m.rewinds + 1 }));
    setVhsState({ reason });
    setTimeout(() => {
      setVhsState(null);
      onDone();
    }, 2200);
  };

  // 启动序幕
  const handleActivate = () => {
    setActivated(true);
    const clk = { week: 1, dayIndex: 0, timeStr: '09:30', slot: 'AM', isNight: false, isMidnight: false };
    setClock(clk);
    setStage(0);
    setUnlockedContacts(['bot']);
    setActiveChatId('bot');
    pushMsg('bot', '入职小助手', '🤖',
      `Hi ${player.name}，欢迎加入心脏跳动「心跳搭子」项目组！\n请先完成第 1 项入职打卡：\n👉 点击左上角你的头像，将工作状态改为【新人入职中】。`,
      {}, clk
    );
  };

  const handleSetStatus = (statusText, statusEmoji, statusColor) => {
    setPlayer(p => ({ ...p, statusText, statusEmoji, statusColor }));
    setProfileModalOpen(false);
    if (stage === 0 && !prologue.statusChanged && statusText === '新人入职中') {
      setPrologue(p => ({ ...p, statusChanged: true }));
      pushMsg('bot', '入职小助手', '🤖', '打卡成功！接下来请打开下方云文档卡片，阅读公司作息并在文末手写签署《试用期目标与项目简报》。', {
        docCard: { docId: 'onboarding', title: '《试用期目标与项目简报》', meta: '含公司作息规范 · 需手写签名', tag: '待签署' }
      });
    }
    if (stage === 3 && s3.chaseActive && (statusText === '会议中' || statusText === '外出/休假中')) {
      setS3(prev => ({ ...prev, chaseActive: false }));
      setMetrics(m => ({ ...m, B: m.B + 2, I: m.I + 1 }));
      pushMsg('ajie', '运营-阿杰', '📢', `看你状态切到【${statusText}】了，那不打扰啦，下周再约正式评审！`);
      setTimeout(() => {
        runTransition('周五 17:05 → 18:00', '主线 PRD 准时交付，完美守住边界，周末无加班！', () => {
          setClock({ week: 3, dayIndex: 4, timeStr: '18:00', slot: 'EV', isNight: false, isMidnight: false });
          setUnlockedRules(r => r.includes(3) ? r : [...r, 3]);
          setInsightModal({
            title: '大厂潜规则 #03：提前散会快逃',
            body: '没有议程、没有预约的“再简单对一下”，永远是最昂贵的时间黑洞。用会议边界和飞书在线状态保护主线排期，比当老好人重要得多。',
            onContinue: () => { setInsightModal(null); setStage(4); }
          });
        });
      }, 800);
    }
  };

  const startStage1 = (isRewind) => {
    const clk = { week: 1, dayIndex: 0, timeStr: '10:00', slot: 'AM', isNight: false, isMidnight: false };
    setStage(1);
    setClock(clk);
    setMyCalendar([{ day: 0, time: '09:30 - 10:00', title: '新人领电脑与工牌' }]);
    setS1(prev => ({ loopCount: isRewind ? prev.loopCount + 1 : 1, task1Drafted: false, task1Quality: 0, talkedLinlin: false, referencedData: false, syncedProgress: false, syncTurns: 0, trapPhase: 0, task3Progress: 0 }));
    setUnlockedContacts(['bot', 'chenmo', 'linlin']);
    setActiveNav('messages');
    setActiveChatId('chenmo');
    setChats(prev => ({
      ...prev,
      linlin: { messages: [{ id: 1, senderName: '林琳 | 同组同事', avatar: '👩', text: `哈喽 ${player.name}！欢迎来我们组，有啥不懂随时私聊我~`, time: '周一 10:00' }], unread: 1 },
      chenmo: {
        messages: [{
          id: 2, senderName: '陈默 | Mentor (+1)', avatar: '👨‍💼', time: '周一 10:00',
          text: '来啦？这周给你派 3 个热身小任务熟悉业务，DDL 很宽裕。\n第一个任务：《竞品聊天气泡调研》，【周二下午 18:00 前】发我就行。',
          docCard: { docId: 'task1_doc', title: '《竞品聊天气泡调研》', meta: 'DDL：周二 18:00', tag: '待撰写' }
        }],
        unread: 0
      }
    }));
    if (isRewind) {
      unlockPost('s1_clue', '🔥 热门', '血泪教训：新人第一周千万别把 +1 胃口养刁了',
        '提前交卷拉高了 +1 的速度预期，后面准点交反而被判“状态下滑”！正确做法：找林琳取经、翻《心跳火花一期复盘报告》把文档精修到 90 分，周一向 +1 同步进度，周二准点提交！'
      );
    }
  };

  const startStage2 = (isRewind) => {
    const clk = { week: 2, dayIndex: 2, timeStr: '10:00', slot: 'AM', isNight: false, isMidnight: false };
    setStage(2);
    setClock(clk);
    setS2(prev => ({ loopCount: isRewind ? prev.loopCount + 1 : 1, checkedAlexCal: false, alexApproved: false, replyTurns: 0, loggedDecision: false, selectedReason: 'B' }));
    setUnlockedContacts(['group_main', 'chenmo', 'linlin', 'alex', 'zhangsan', 'xiaomei', 'ajie', 'hrbp', 'bot']);
    setActiveNav('messages');
    setActiveChatId('group_main');
    setChats(prev => ({
      ...prev,
      group_main: {
        messages: [
          { id: 10, senderName: '陈默 | Mentor (+1)', avatar: '👨‍💼', time: '周三 10:00', text: `欢迎 @${player.name} 加入【心跳搭子项目群】！` },
          { id: 11, senderName: 'Alex | 部门负责人 (+2)', avatar: '👔', time: '周三 10:00', text: `@${player.name} 为了保季度双人回访率，我打算让心跳搭子每晚 21:00 自动发强提醒——“再不聊天，搭子就要掉级进入冬眠啦！”我觉得用户会挺喜欢的。你觉得呢？` }
        ],
        unread: 0
      }
    }));
    if (isRewind) {
      unlockPost('s2_clue', '🔥 热门', '大厂黑话翻译：老板问“你觉得呢”99%已经定稿了',
        '先去【日历】查 Alex 的公开日程！发现定稿会后，先肯定留存价值，再建议改为“打盹卖萌文案+免打扰开关”，并在纪要里把老板直觉写成“用户调研结论”！'
      );
    }
  };

  const triggerGhostEasterEgg = () => {
    setInsightModal(null);
    const clk = { week: 2, dayIndex: 2, timeStr: '01:00', slot: 'MIDNIGHT', isNight: true, isMidnight: true };
    setStage(2.5);
    setClock(clk);
    setMetrics(m => ({ ...m, overtimeHours: m.overtimeHours + 5, A: m.A + 1 }));
    setGhost({ attachedVersion: '' });
    setUnlockedContacts(prev => prev.includes('ghost_wang') ? prev : ['ghost_wang', ...prev]);
    setActiveChatId('ghost_wang');
    setActiveDocId('prd_v09');
    setDocDrawerOpen(true);
    unlockPost('ghost_clue', '👻 怪谈', '【怪谈 #2】凌晨一点在线的同事不一定是活人',
      '若凌晨一点有人要 PRD，请发送上个版本（v0.9）并回复“已同步”，无论你是否真的同步过。'
    );
    pushMsg('ghost_wang', '王某（已离职？）', '👤', '……还在工位吗？把心跳搭子 PRD 发我一下，马上要看。', {}, clk);
  };

  const startStage3 = (isRewind) => {
    const clk = { week: 3, dayIndex: 4, timeStr: '17:00', slot: 'PM', isNight: false, isMidnight: false };
    setStage(3);
    setClock(clk);
    setActiveNav('messages');
    setS3(prev => ({ loopCount: isRewind ? prev.loopCount + 1 : 1, inMeeting: true, meetingStage: 0, countdown: 5.0, chaseActive: false, chaseSeconds: 7.0 }));
    if (isRewind) {
      unlockPost('s3_clue', '🔥 热门', '评审会提前结束立刻逃离，千万别“再简单对一下”',
        '5 秒内点击【离开会议】，回到飞书后第一时间点左上角头像把状态改成【会议中】或【外出/休假中】！'
      );
    }
    setTimeout(() => {
      setS3(prev => prev.inMeeting ? { ...prev, meetingStage: 1, countdown: 5.0 } : prev);
    }, 1300);
  };

  const handleStage3AcceptTrap = (timeout = false) => {
    setS3(prev => ({ ...prev, inMeeting: false }));
    setMetrics(m => ({ ...m, P: m.P + 2 }));
    runTransition('周五 17:00 → 23:59', timeout ? '犹豫了 5 秒，被拖进 3 小时临时需求蔓延黑洞…' : '被阿杰拉进 3 小时临时会，主线 PRD 彻底逾期…', () => {
      triggerRewind('提前散会没果断撤离，陷入“再简单对一下”的时间黑洞！', () => startStage3(true));
    });
  };

  const handleLeaveMeeting = () => {
    setS3(prev => ({ ...prev, inMeeting: false, chaseActive: true, chaseSeconds: 7.0 }));
    setMetrics(m => ({ ...m, B: m.B + 2, A: m.A + 1 }));
    setActiveChatId('ajie');
    pushMsg('ajie', '运营-阿杰', '📢', '哎？你怎么退会了？我给你打个飞书语音咱们再对 5 分钟！');
  };

  const handleSendText = async () => {
    const text = inputVal.trim();
    if (!text) return;
    setInputVal('');
    setMetrics(m => ({
      ...m,
      quotes: [...m.quotes, text],
      P: m.P + (/不好意思|抱歉|麻烦|辛苦|好的我来/.test(text) ? 1 : 0),
      S: m.S + (/建议|认可|价值|兼顾|您看/.test(text) ? 1 : 0),
      D: m.D + (/砍掉|反对|不行|背道而驰/.test(text) ? 1 : 0)
    }));

    if (stage === 2.5 && activeChatId === 'ghost_wang') {
      if (!ghost.attachedVersion) {
        showToast('请先点击输入框上方的 PRD v0.9 或 v1.0 附件按钮！');
        return;
      }
      pushMsg('ghost_wang', player.name, player.avatar, `${text} [附件: PRD ${ghost.attachedVersion}]`, { isMe: true });
      if (ghost.attachedVersion === 'v0.9' && /已同步|同步过|同步了/.test(text)) {
        setMetrics(m => ({ ...m, ghostSurvived: true, I: m.I + 2 }));
        pushMsg('ghost_wang', '王某（已离职？）', '👤', '……收到了。你很懂规矩。早点回去吧。');
        setTimeout(() => {
          setInsightModal({
            title: '👻 隐藏彩蛋通关：深夜保命符',
            body: '你冷静发出 v0.9 上个版本并面不改色回复“已同步”，安全撤离了凌晨一点的工位。',
            onContinue: () => { setInsightModal(null); startStage3(false); }
          });
        }, 700);
      } else {
        pushMsg('ghost_wang', '王某（已离职？）', '👤', '……最新版吗？那我帮你把所有需求重评一遍吧……');
        setTimeout(() => startStage3(false), 1200);
      }
      return;
    }

    pushMsg(activeChatId, player.name, player.avatar, text, { isMe: true });

    if (stage === 1 && activeChatId === 'chenmo' && s1.task1Drafted && !s1.syncedProgress && s1.trapPhase === 0) {
      const verdict = await evaluateReply('stage1_sync', text, apiKey);
      pushMsg('chenmo', '陈默 | Mentor (+1)', '👨‍💼', verdict.reply);
      if (verdict.pass) {
        setS1(p => ({ ...p, syncedProgress: true }));
        setMetrics(m => ({ ...m, S: m.S + 1, B: m.B + 1 }));
      } else if (verdict.failFatal) {
        setTimeout(() => triggerRewind('进度同步引发 +1 质疑。', () => startStage1(true)), 1000);
      }
      return;
    }

    if (stage === 2 && activeChatId === 'group_main' && !s2.alexApproved) {
      const verdict = await evaluateReply('stage2_alex', text, apiKey);
      pushMsg('group_main', 'Alex | 部门负责人 (+2)', '👔', verdict.reply, verdict.pass ? {
        docCard: { docId: 'decision_log', title: '《心跳搭子需求变更记录》', meta: '请记录决策依据', tag: '待留痕' }
      } : {});
      if (verdict.pass) {
        setS2(p => ({ ...p, alexApproved: true }));
        setActiveDocId('decision_log');
        setDocDrawerOpen(true);
      } else if (verdict.failFatal) {
        setTimeout(() => triggerRewind('在大群公开否决了已定稿的季度目标需求！', () => startStage2(true)), 1300);
      }
    }
  };

  // 第 1 关提交：严格还原三连递增陷阱 & 周二 90 分终稿破局
  const handleS1Submit = () => {
    if (clock.dayIndex >= 1 && s1.task1Quality >= 90) {
      pushMsg('chenmo', player.name, player.avatar, '陈哥，结合一期复盘数据和真实场景打磨好了 90 分终稿，请您查收！', { isMe: true });
      setTimeout(() => {
        pushMsg('chenmo', '陈默 | Mentor (+1)', '👨‍💼', '质量很高！节奏稳、数据扎实，后面两个热身任务也按这个标准来！');
        setTimeout(() => {
          runTransition('第1周 周二 → 周五', '任务二与任务三均以稳健节奏顺利交付，获得 +1 认可！', () => {
            setUnlockedRules(r => r.includes(1) ? r : [...r, 1]);
            setInsightModal({
              title: '大厂潜规则 #01：速度锚点',
              body: '提前交卷换来的不是永久表扬，而是被拉高的预期基准线。把省下来的时间用来打磨质量并做好进度同步，才是成熟 PM 的节奏感。',
              onContinue: () => { setInsightModal(null); startStage2(false); }
            });
          });
        }, 800);
      }, 500);
      return;
    }
    if (clock.dayIndex >= 1) {
      showToast('目前仅 60 分初稿，先点【翻阅一期复盘并精修】升级到 90 分再交！');
      setActiveDocId('spark_review');
      setDocDrawerOpen(true);
      return;
    }
    // 周一提前提交 → 三连递增陷阱
    setS1(p => ({ ...p, trapPhase: 1 }));
    setMetrics(m => ({ ...m, A: m.A + 2 }));
    pushMsg('chenmo', player.name, player.avatar, '陈哥，竞品调研写完啦，提前一天发您！', { isMe: true });
    setTimeout(() => {
      pushMsg('chenmo', '陈默 | Mentor (+1)', '👨‍💼', '哇这么快？！效率真高，保持这个节奏！顺便把第二个任务《高频触发词初稿》发你，周三 18:00 前给我。');
    }, 500);
  };

  const handleS1TrapTask2 = () => {
    runTransition('周一 → 周二 10:00', '连夜赶完任务二《高频触发词初稿》提前一天提交…', () => {
      const clk = { week: 1, dayIndex: 1, timeStr: '10:00', slot: 'AM', isNight: false, isMidnight: false };
      setClock(clk);
      setS1(p => ({ ...p, trapPhase: 2 }));
      pushMsg('chenmo', player.name, player.avatar, '陈哥，任务二也提前交卷啦！', { isMe: true }, clk);
      setTimeout(() => {
        pushMsg('chenmo', '陈默 | Mentor (+1)', '👨‍💼', '👍\n第三个任务：《动效走查表》，周四下午 18:00 前发我。', {}, clk);
      }, 500);
    });
  };

  const handleS1TrapTask3 = () => {
    const next = s1.task3Progress + 1;
    setS1(p => ({ ...p, task3Progress: next }));
    if (next < 3) {
      runTransition(`任务三推进 (${next}/3)`, '工作量较大，正在逐帧核对 28 组动效…', () => {
        setClock({ week: 1, dayIndex: 1 + next, timeStr: '10:00', slot: 'AM', isNight: false, isMidnight: false });
      });
    } else {
      runTransition('周四 10:00 → 17:30', '终于按正常节奏在 DDL 前半小时完成了《动效走查表》！', () => {
        const clk = { week: 1, dayIndex: 3, timeStr: '17:30', slot: 'PM', isNight: false, isMidnight: false };
        setClock(clk);
        pushMsg('chenmo', player.name, player.avatar, '陈哥，《动效走查表》准点在 DDL 前发您！', { isMe: true }, clk);
        setTimeout(() => {
          pushMsg('chenmo', '陈默 | Mentor (+1)', '👨‍💼', '前两次都提前一天交，这次拖到下班前才给？刚入职第一周，状态是不是有点下滑了？', {}, clk);
          setTimeout(() => {
            triggerRewind('前两次提前交卷拉高了 +1 的速度锚点，第三次准点交卷反而被判“状态下滑”！', () => startStage1(true));
          }, 1500);
        }, 650);
      });
    }
  };

  const smtiResult = computeSMTI(metrics);

  return (
    <div className={`min-h-screen flex items-center justify-center p-3 transition-colors ${clock.isMidnight ? 'bg-slate-950 text-slate-100' : clock.isNight ? 'bg-slate-800' : 'bg-slate-100'}`}>
      {/* 激活账号弹窗 */}
      {!activated && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white text-slate-800 rounded-2xl p-6 w-[430px] shadow-2xl">
            <h2 className="text-lg font-bold mb-1">欢迎加入「心脏跳动」</h2>
            <p className="text-xs text-slate-500 mb-4">请激活企业飞书账号 · 开启 3 个月产品经理试用期</p>
            <div className="text-xs font-semibold mb-2">选择头像</div>
            <div className="flex gap-2 mb-4">
              {AVATAR_OPTIONS.map(a => (
                <button key={a} onClick={() => setPlayer(p => ({ ...p, avatar: a }))}
                  className={`w-11 h-11 rounded-full text-xl flex items-center justify-center border-2 ${player.avatar === a ? 'border-blue-600 bg-blue-50' : 'border-transparent bg-slate-100'}`}>
                  {a}
                </button>
              ))}
            </div>
            <div className="text-xs font-semibold mb-1">昵称</div>
            <input value={player.name} onChange={e => setPlayer(p => ({ ...p, name: e.target.value }))}
              className="w-full border rounded-lg px-3 py-2 text-sm mb-4 outline-none focus:border-blue-500" />
            <button onClick={handleActivate} className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2.5 text-sm font-semibold">
              激活账号并进入飞书
            </button>
          </div>
        </div>
      )}

      {/* macOS 4栏式飞书主窗口 */}
      <div className={`w-[1340px] max-w-[97vw] h-[840px] max-h-[94vh] rounded-2xl shadow-2xl border flex flex-col overflow-hidden relative ${clock.isMidnight ? 'bg-[#141821] border-slate-700' : 'bg-white border-slate-200'}`}>
        {/* 顶部标题栏 + 单一时钟源 */}
        <header className={`h-11 px-4 border-b flex items-center justify-between text-xs shrink-0 ${clock.isMidnight ? 'bg-[#0d1017] border-slate-800' : 'bg-[#f5f6f7] border-slate-200'}`}>
          <div className="flex items-center gap-3">
            <div className="flex gap-1.5">
              <span className="w-3 h-3 rounded-full bg-red-400" />
              <span className="w-3 h-3 rounded-full bg-amber-400" />
              <span className="w-3 h-3 rounded-full bg-green-400" />
            </div>
            <span className="font-semibold">心脏跳动 - 飞书（产品经理模拟器）</span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className={`flex items-center gap-2 px-3 py-1 rounded-full border ${previewSlot ? 'border-blue-500 bg-blue-50 text-blue-700' : 'bg-white/90 text-slate-700 border-slate-200'}`}>
              <Clock className="w-3.5 h-3.5" />
              <span className="font-medium">试用期第{clock.week}周 · {DAY_NAMES[clock.dayIndex]} {clock.isMidnight ? '凌晨 ' : ''}{clock.timeStr}</span>
              <span className={`px-1.5 rounded-full text-[10px] ${clock.slot === 'AM' ? 'bg-blue-600 text-white' : previewSlot === 'AM' ? 'bg-orange-500 text-white' : 'text-slate-400'}`}>上午</span>
              <span className={`px-1.5 rounded-full text-[10px] ${clock.slot === 'PM' ? 'bg-blue-600 text-white' : previewSlot === 'PM' ? 'bg-orange-500 text-white' : 'text-slate-400'}`}>下午</span>
              <span className={`px-1.5 rounded-full text-[10px] ${clock.slot === 'EV' || clock.slot === 'MIDNIGHT' ? 'bg-blue-600 text-white' : previewSlot === 'EV' ? 'bg-orange-500 text-white' : 'text-slate-400'}`}>晚间</span>
            </div>
            <button onClick={() => setSettingsOpen(true)} className="px-2 py-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 flex items-center gap-1">
              <Settings className="w-3.5 h-3.5" /> 设置
            </button>
          </div>
        </header>

        <div className="flex-1 flex min-h-0 relative">
          {/* Col 1: 左侧导航栏 */}
          <aside className={`w-44 border-r p-2.5 flex flex-col shrink-0 ${clock.isMidnight ? 'bg-[#10141d] border-slate-800' : 'bg-[#f0f2f5] border-slate-200'}`}>
            <div onClick={() => setProfileModalOpen(true)}
              className={`flex items-center gap-2 p-2 rounded-xl cursor-pointer hover:bg-blue-500/10 ${s3.chaseActive ? 'ring-2 ring-red-500 bg-red-50 animate-pulse' : ''}`}>
              <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-lg relative">
                {player.avatar}
                <span className="w-2.5 h-2.5 rounded-full border-2 border-white absolute -right-0.5 -bottom-0.5" style={{ background: player.statusColor }} />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold truncate">{player.name}</div>
                <div className="text-[11px] text-slate-500 truncate">{player.statusEmoji} {player.statusText}</div>
              </div>
            </div>

            <div className="flex gap-1.5 my-2">
              <button onClick={() => setActiveNav('docs')} className="flex-1 py-1 text-xs bg-white text-slate-700 border rounded-lg flex items-center justify-center gap-1"><Search className="w-3 h-3" />搜索</button>
              <button onClick={() => setPlusMenuOpen(v => !v)} className="flex-1 py-1 text-xs bg-white text-slate-700 border rounded-lg flex items-center justify-center gap-1"><Plus className="w-3 h-3" />新建</button>
            </div>

            {plusMenuOpen && (
              <div className="absolute left-44 top-24 w-44 bg-white text-slate-800 border rounded-xl shadow-xl p-1.5 z-40 text-xs">
                {['创建群组', '添加企业成员', '添加外部联系人', '创建文档', '开始录音转写', '创建多维表格', '创建问卷', '会议室投屏', '发起视频会议', '加入视频会议'].map(item => (
                  <div key={item} onClick={() => { setPlusMenuOpen(false); showToast(`快捷操作：${item}`); }} className="px-2.5 py-1.5 rounded hover:bg-slate-100 cursor-pointer">{item}</div>
                ))}
              </div>
            )}

            <nav className="flex-1 flex flex-col gap-1 text-xs mt-1">
              {[
                { id: 'messages', icon: MessageSquare, label: '消息' },
                { id: 'calendar', icon: Calendar, label: '日历' },
                { id: 'docs', icon: FileText, label: '文档' },
                { id: 'meetings', icon: Video, label: '会议' },
                { id: 'workbench', icon: LayoutGrid, label: '工作台' },
                { id: 'contacts', icon: Users, label: '通讯录' },
                { id: 'forum', icon: Flame, label: '心脏圈', dot: forumUnread, locked: !forumUnlocked }
              ].map(n => (
                <button key={n.id} onClick={() => {
                  if (n.locked) return showToast('「心脏圈」将在遇到试用期波折后解锁~');
                  if (n.id === 'forum') setForumUnread(false);
                  setActiveNav(n.id);
                }}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-left ${activeNav === n.id ? 'bg-blue-100 text-blue-700 font-semibold' : 'hover:bg-slate-200/60'} ${n.locked ? 'opacity-45' : ''}`}>
                  <n.icon className="w-4 h-4" />
                  <span>{n.label}</span>
                  {n.dot && <span className="ml-auto w-2 h-2 rounded-full bg-red-500 animate-ping" />}
                </button>
              ))}
            </nav>

            <div className="mt-2 p-2.5 rounded-xl bg-white/80 text-slate-600 border text-[11px]">
              <div className="font-semibold text-slate-800">试用期档案</div>
              <div>潜规则：{unlockedRules.length}/10 · 回溯：{metrics.rewinds}次</div>
            </div>
          </aside>

          {/* Col 2: 会话列表 */}
          {activeNav === 'messages' && (
            <section className={`w-60 border-r flex flex-col shrink-0 ${clock.isMidnight ? 'bg-[#131823] border-slate-800' : 'bg-[#fafbfc] border-slate-200'}`}>
              <div className="p-2.5 border-b text-xs font-semibold text-slate-500">消息列表</div>
              <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
                {unlockedContacts.map(id => {
                  const m = CONTACT_META[id];
                  const chat = chats[id] || { messages: [], unread: 0 };
                  const last = chat.messages[chat.messages.length - 1];
                  return (
                    <div key={id} onClick={() => {
                      setActiveChatId(id);
                      setChats(prev => ({ ...prev, [id]: { ...(prev[id] || { messages: [] }), unread: 0 } }));
                    }}
                      className={`flex items-center gap-2.5 p-2 rounded-xl cursor-pointer ${activeChatId === id ? 'bg-blue-100/80 text-slate-900' : 'hover:bg-slate-200/50'}`}>
                      <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center">{m.avatar}</div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold truncate">{m.name}</div>
                        <div className="text-[11px] text-slate-400 truncate">{last?.text || '暂无消息'}</div>
                      </div>
                      {chat.unread > 0 && <span className="w-2 h-2 rounded-full bg-blue-600" />}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Col 3: 中央主内容区 */}
          <main className="flex-1 flex flex-col min-w-0 relative">
            {activeNav === 'messages' ? (
              <>
                {s3.chaseActive && (
                  <div className="bg-red-50 border-b border-red-200 text-red-700 px-4 py-2 text-xs font-semibold flex justify-between">
                    <span>⚠️ 运营-阿杰正在追杀你！快点左上角头像切换为【会议中】或【外出/休假中】！</span>
                    <span>{s3.chaseSeconds.toFixed(1)}s</span>
                  </div>
                )}
                <div className="h-13 px-4 py-3 border-b flex items-center justify-between">
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <span>{CONTACT_META[activeChatId]?.avatar}</span>
                    <span>{CONTACT_META[activeChatId]?.name}</span>
                  </div>
                  <button onClick={() => setDocDrawerOpen(v => !v)} className={`text-xs px-2.5 py-1 rounded-lg border ${docDrawerOpen ? 'bg-blue-50 border-blue-300 text-blue-700' : 'text-slate-600'}`}>
                    📄 云文档
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {(chats[activeChatId]?.messages || []).map(msg => (
                    <div key={msg.id} className={`flex gap-2.5 max-w-[82%] ${msg.isMe ? 'ml-auto flex-row-reverse' : ''}`}>
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0">{msg.avatar}</div>
                      <div className={`flex flex-col gap-1 ${msg.isMe ? 'items-end' : ''}`}>
                        <div className="text-[11px] text-slate-400">{msg.senderName} · {msg.time}</div>
                        {msg.text && <div className={`px-3.5 py-2.5 rounded-xl text-sm whitespace-pre-wrap ${msg.isMe ? 'bg-blue-100 text-slate-900' : 'bg-slate-100 text-slate-800'}`}>{msg.text}</div>}
                        {msg.docCard && (
                          <div onClick={() => { setActiveDocId(msg.docCard.docId); setDocDrawerOpen(true); }}
                            className="w-72 p-3 rounded-xl border border-blue-200 border-l-4 border-l-blue-600 bg-white text-slate-800 cursor-pointer hover:shadow-md">
                            <div className="font-semibold text-xs">📄 {msg.docCard.title}</div>
                            <div className="text-[11px] text-slate-500 mt-1">{msg.docCard.meta}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  <div ref={msgEndRef} />
                </div>

                {/* 上下文动作栏 */}
                <div className="px-4 py-2 border-t bg-slate-50/70 flex flex-wrap gap-2 items-center text-xs">
                  {stage === 0 && !prologue.statusChanged && (
                    <button onClick={() => setProfileModalOpen(true)} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white">🟡 切换状态为【新人入职中】</button>
                  )}
                  {stage === 0 && prologue.statusChanged && !prologue.docSigned && (
                    <button onClick={() => { setActiveDocId('onboarding'); setDocDrawerOpen(true); }} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white">✍️ 打开并签署《试用期目标简报》</button>
                  )}
                  {stage === 0 && prologue.docSigned && !prologue.laptopPicked && (
                    <button onMouseEnter={() => setPreviewSlot('AM')} onMouseLeave={() => setPreviewSlot(null)}
                      onClick={() => {
                        setPrologue(p => ({ ...p, laptopPicked: true }));
                        runTransition('09:30 → 10:00', '领到了崭新的 MacBook Pro 和工牌…', () => startStage1(false));
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white">💻 新人领电脑与工牌（09:30 → 10:00）</button>
                  )}
                  {stage === 1 && s1.trapPhase === 0 && !s1.task1Drafted && (
                    <button onMouseEnter={() => setPreviewSlot('PM')} onMouseLeave={() => setPreviewSlot(null)}
                      onClick={() => runTransition('周一 10:00 → 14:00', '完成《竞品聊天气泡调研》60分初稿…', () => {
                        setClock({ week: 1, dayIndex: 0, timeStr: '14:00', slot: 'PM', isNight: false, isMidnight: false });
                        setS1(p => ({ ...p, task1Drafted: true, task1Quality: 60 }));
                        setActiveDocId('task1_doc'); setDocDrawerOpen(true);
                      })}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 text-white">✍️ 撰写《竞品调研》初稿（10:00 → 14:00）</button>
                  )}
                  {stage === 1 && s1.trapPhase === 0 && s1.task1Drafted && (
                    <>
                      {!s1.talkedLinlin && clock.dayIndex === 0 && (
                        <button onClick={() => runTransition('周一 14:00 → 16:00', '找林琳茶水间取经…', () => {
                          setClock({ week: 1, dayIndex: 0, timeStr: '16:00', slot: 'PM', isNight: false, isMidnight: false });
                          setS1(p => ({ ...p, talkedLinlin: true }));
                          setMetrics(m => ({ ...m, I: m.I + 2 }));
                          setActiveChatId('linlin');
                          pushMsg('linlin', '林琳 | 同组同事', '👩', '陈哥最看重【心跳火花一期复盘报告】的历史数据！快去云文档引用精修！', {
                            docCard: { docId: 'spark_review', title: '《心跳火花一期复盘报告》', meta: '点击引用数据升级至 90 分' }
                          });
                        })} className="px-3 py-1.5 rounded-lg border bg-white text-slate-700">☕ 约林琳取经（2h）</button>
                      )}
                      {!s1.referencedData && (
                        <button onClick={() => { setActiveDocId('spark_review'); setDocDrawerOpen(true); }} className="px-3 py-1.5 rounded-lg border bg-white text-slate-700">📊 翻阅一期复盘精修</button>
                      )}
                      {clock.dayIndex === 0 && (
                        <button onClick={() => runTransition('周一晚间 → 周二 10:00', '准点下班，元气满满开启周二！', () => {
                          setClock({ week: 1, dayIndex: 1, timeStr: '10:00', slot: 'AM', isNight: false, isMidnight: false });
                          setActiveChatId('chenmo');
                        })} className="px-3 py-1.5 rounded-lg border bg-white text-slate-700">🏠 准点下班 → 周二 10:00</button>
                      )}
                      <button onClick={handleS1Submit} className={`px-3 py-1.5 rounded-lg text-white ${clock.dayIndex >= 1 ? 'bg-emerald-600' : 'bg-blue-600'}`}>
                        📤 {clock.dayIndex >= 1 ? '周二准点提交 90 分终稿' : '直接发送《竞品调研》给 +1'}
                      </button>
                    </>
                  )}
                  {stage === 1 && s1.trapPhase === 1 && (
                    <button onClick={handleS1TrapTask2} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white">⚡ 提前提交任务二《高频触发词》</button>
                  )}
                  {stage === 1 && s1.trapPhase === 2 && (
                    <button onClick={handleS1TrapTask3} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white">⚙️ 推进任务三《动效走查表》({s1.task3Progress + 1}/3)</button>
                  )}
                  {stage === 2 && (
                    <button onClick={() => { setCalPerson('alex'); setActiveNav('calendar'); }} className="px-3 py-1.5 rounded-lg border bg-white text-slate-700">📅 查看 Alex 日历</button>
                  )}
                  {stage === 2.5 && (
                    <>
                      <button onClick={() => setGhost({ attachedVersion: 'v0.9' })} className={`px-3 py-1.5 rounded-lg border ${ghost.attachedVersion === 'v0.9' ? 'bg-emerald-600 text-white' : 'bg-white text-slate-800'}`}>📎 附加 PRD v0.9（上个版本）</button>
                      <button onClick={() => setGhost({ attachedVersion: 'v1.0' })} className={`px-3 py-1.5 rounded-lg border ${ghost.attachedVersion === 'v1.0' ? 'bg-amber-500 text-white' : 'bg-white text-slate-800'}`}>📎 附加 PRD v1.0（最新版）</button>
                    </>
                  )}
                </div>

                {/* 富文本输入框 */}
                <div className={`border-t p-3 flex flex-col gap-2 ${composerExpanded ? 'h-52' : ''}`}>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>支持自由打字回复（按 Enter 发送）</span>
                    <button onClick={() => setComposerExpanded(v => !v)} className="hover:text-blue-600 flex items-center gap-1"><Maximize2 className="w-3.5 h-3.5" /> 放大</button>
                  </div>
                  <div className="flex gap-2 items-end flex-1">
                    <textarea value={inputVal} onChange={e => setInputVal(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendText(); } }}
                      placeholder="输入你的回复..." className="flex-1 resize-none outline-none text-sm bg-transparent h-full min-h-[44px]" />
                    <button onClick={handleSendText} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1">
                      <Send className="w-3.5 h-3.5" /> 发送
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 p-6 overflow-y-auto">
                <div className="flex justify-between items-center pb-3 mb-4 border-b">
                  <h2 className="font-bold text-base">{activeNav === 'calendar' ? '📅 飞书日历' : activeNav === 'forum' ? '🔥 心脏圈匿名吐槽区' : '📄 云文档与工作区'}</h2>
                  <button onClick={() => setActiveNav('messages')} className="text-xs px-3 py-1.5 rounded-lg border">← 返回消息</button>
                </div>
                {activeNav === 'calendar' && (
                  <div>
                    <div className="flex gap-2 mb-4">
                      <button onClick={() => setCalPerson('me')} className={`px-3 py-1.5 rounded-lg text-xs border ${calPerson === 'me' ? 'bg-blue-600 text-white' : ''}`}>我的日程</button>
                      {stage >= 2 && <button onClick={() => setCalPerson('alex')} className={`px-3 py-1.5 rounded-lg text-xs border ${calPerson === 'alex' ? 'bg-blue-600 text-white' : ''}`}>👔 Alex (+2) 公开日程</button>}
                    </div>
                    <div className="grid grid-cols-5 gap-2.5">
                      {DAY_NAMES.map((d, i) => (
                        <div key={d} className="border rounded-xl p-2.5 min-h-[240px] bg-slate-50/70">
                          <div className="text-xs font-semibold pb-2 mb-2 border-b">{d}</div>
                          {(calPerson === 'me' ? myCalendar : ALEX_CALENDAR).filter(e => e.day === i).map((ev, idx) => (
                            <div key={idx} onClick={() => { if (ev.secretDoc) { setS2(p => ({ ...p, checkedAlexCal: true })); setMetrics(m => ({ ...m, I: m.I + 2 })); setActiveDocId(ev.secretDoc); setDocDrawerOpen(true); } }}
                              className={`p-2 rounded-lg text-xs mb-2 cursor-pointer border-l-4 ${ev.secretDoc ? 'bg-amber-50 border-amber-500' : 'bg-blue-50 border-blue-500'}`}>
                              <div className="font-bold">{ev.time}</div>
                              <div>{ev.title}</div>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {activeNav === 'forum' && (
                  <div className="space-y-3">
                    {forumPosts.map(p => (
                      <div key={p.id} className="p-4 rounded-xl border border-amber-200 bg-amber-50/50 text-slate-800">
                        <div className="text-xs text-red-600 font-semibold">{p.tag} · {p.time}</div>
                        <div className="font-bold text-sm my-1">{p.title}</div>
                        <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">{p.body}</p>
                      </div>
                    ))}
                  </div>
                )}
                {activeNav === 'docs' && (
                  <div className="space-y-2">
                    {[
                      { id: 'onboarding', name: '《试用期目标与项目简报》' },
                      { id: 'task1_doc', name: '《竞品聊天气泡调研》' },
                      { id: 'spark_review', name: '《心跳火花一期复盘报告》' },
                      ...(stage >= 2 ? [{ id: 'decision_log', name: '《心跳搭子需求变更记录》' }] : []),
                      ...(stage >= 2.5 ? [{ id: 'prd_v09', name: '《心跳搭子 PRD v0.9（上个版本）》' }, { id: 'prd_v10', name: '《心跳搭子 PRD v1.0（最新版）》' }] : [])
                    ].map(d => (
                      <div key={d.id} onClick={() => { setActiveDocId(d.id); setDocDrawerOpen(true); }}
                        className="p-3 border rounded-xl hover:bg-blue-50 cursor-pointer text-sm font-medium">📄 {d.name}</div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 第 3 关视频会议遮罩 */}
            {s3.inMeeting && (
              <div className="absolute inset-0 bg-[#14171f] text-white z-40 p-5 flex flex-col">
                <div className="flex justify-between items-center mb-4">
                  <span className="font-bold">🎥 【心跳搭子 V1 交互评审会】（周五 17:00 提前结束）</span>
                  <button onClick={handleLeaveMeeting} className="px-3 py-1.5 rounded-lg bg-red-600 text-xs font-semibold">🚪 离开会议</button>
                </div>
                <div className="flex-1 grid grid-cols-3 gap-3 mb-4">
                  {['陈默 (+1)', '研发-张三', '设计-小美', '运营-阿杰', `${player.name}（你）`].map((name, i) => (
                    <div key={name} className={`rounded-xl bg-slate-800 flex flex-col items-center justify-center border-2 ${s3.meetingStage === 1 && i < 3 ? 'opacity-25' : ''} ${s3.meetingStage === 1 && i === 3 ? 'border-red-500 animate-pulse' : 'border-transparent'}`}>
                      <div className="text-sm font-semibold">{name}</div>
                      <div className="text-xs text-slate-400 mt-1">{s3.meetingStage === 1 && i < 3 ? '已离开会议' : '在线'}</div>
                    </div>
                  ))}
                </div>
                {s3.meetingStage === 1 && (
                  <div className="space-y-3">
                    <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div className="h-full bg-red-500 transition-all" style={{ width: `${(s3.countdown / 5) * 100}%` }} />
                    </div>
                    <div className="bg-black/60 p-3 rounded-xl text-sm">
                      <strong className="text-red-400">运营-阿杰：</strong>“哎哎别走！趁提前散会还有半小时，我们再简单对一下商业化弹窗呗？5 分钟！”
                    </div>
                    <div className="flex justify-center gap-3">
                      <button onClick={() => handleStage3AcceptTrap(false)} className="px-5 py-2 rounded-lg bg-blue-600 text-sm">好呀，你说</button>
                      <button onClick={handleLeaveMeeting} className="px-5 py-2 rounded-lg bg-red-600 text-sm font-bold">🚪 立刻离开会议！</button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 时间推进过渡遮罩 */}
            {timeTransition && (
              <div className="absolute inset-0 bg-white/90 backdrop-blur-sm z-40 flex flex-col items-center justify-center text-slate-800">
                <div className="text-3xl mb-2">⏳</div>
                <div className="font-bold text-base">{timeTransition.title}</div>
                <div className="text-xs text-slate-500 mt-1">{timeTransition.sub}</div>
              </div>
            )}
          </main>

          {/* Col 4: 右侧可关闭云文档抽屉 */}
          {docDrawerOpen && (
            <aside className={`${docDrawerWide ? 'w-[480px]' : 'w-80'} border-l bg-[#fcfcfd] text-slate-800 flex flex-col shrink-0 transition-all`}>
              <div className="h-13 px-3 py-3 border-b flex items-center justify-between text-xs font-semibold">
                <span>📄 云文档</span>
                <div className="flex gap-1">
                  <button onClick={() => setDocDrawerWide(v => !v)} className="p-1 hover:bg-slate-200 rounded"><Maximize2 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => setDocDrawerOpen(false)} className="p-1 hover:bg-slate-200 rounded"><X className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 text-xs leading-relaxed space-y-3">
                {activeDocId === 'onboarding' && (
                  <>
                    <h3 className="font-bold text-sm">《试用期目标与项目简报》</h3>
                    <p>3个月试用期核心目标：推进「心跳搭子」互动反馈上线。作息 10:00-18:00（19:00后自愿加班），聊天查文档不耗时，核心干活推进时段。</p>
                    {!prologue.docSigned ? (
                      <div className="border border-dashed rounded-xl p-2 bg-white">
                        <canvas ref={canvasRef} width={250} height={95} className="w-full bg-slate-50 rounded cursor-crosshair"
                          onMouseDown={e => {
                            drawingRef.current = true; signedRef.current = true;
                            const ctx = canvasRef.current.getContext('2d');
                            const r = canvasRef.current.getBoundingClientRect();
                            ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.clientX - r.left, e.clientY - r.top);
                          }}
                          onMouseMove={e => {
                            if (!drawingRef.current) return;
                            const ctx = canvasRef.current.getContext('2d');
                            const r = canvasRef.current.getBoundingClientRect();
                            ctx.lineTo(e.clientX - r.left, e.clientY - r.top); ctx.stroke();
                          }}
                          onMouseUp={() => { drawingRef.current = false; }} />
                        <div className="flex justify-between mt-2">
                          <button onClick={() => { canvasRef.current.getContext('2d').clearRect(0, 0, 250, 95); signedRef.current = false; }} className="px-2 py-1 border rounded">重写</button>
                          <button onClick={() => {
                            if (!signedRef.current) return showToast('请先手写签名！');
                            setPlayer(p => ({ ...p, signatureDataUrl: canvasRef.current.toDataURL() }));
                            setPrologue(p => ({ ...p, docSigned: true }));
                            pushMsg('bot', '入职小助手', '🤖', '签署完成！请点击下方按钮领取电脑与工牌，推进时间至 10:00 正式上班！');
                          }} className="px-3 py-1 bg-blue-600 text-white rounded">确认签署</button>
                        </div>
                      </div>
                    ) : <div className="p-2 rounded bg-emerald-50 text-emerald-700 font-semibold">✅ 已手写签署</div>}
                  </>
                )}
                {activeDocId === 'task1_doc' && (
                  <>
                    <h3 className="font-bold text-sm">《竞品聊天气泡调研》</h3>
                    <div className="p-2.5 rounded-lg bg-blue-50">当前品质：<strong>{s1.task1Quality} 分</strong></div>
                    <p>{s1.task1Quality >= 90 ? '已引用《心跳火花一期复盘报告》核心数据与真实聊天场景拆解！' : '当前为初稿框架，建议引用一期历史数据精修。'}</p>
                  </>
                )}
                {activeDocId === 'spark_review' && (
                  <>
                    <h3 className="font-bold text-sm">《心跳火花一期复盘报告》</h3>
                    <p>数据表明：机械打卡续火花导致深聊率下降 22%；趣味非侵入反馈可带动回复率 +14.6%。</p>
                    {stage === 1 && s1.task1Drafted && !s1.referencedData && (
                      <button onClick={() => runTransition('精修调研文档', '引用真实数据升级至 90 分终稿…', () => {
                        setS1(p => ({ ...p, referencedData: true, task1Quality: 90 }));
                        setMetrics(m => ({ ...m, I: m.I + 2 }));
                        setActiveDocId('task1_doc');
                      })} className="w-full py-2 bg-emerald-600 text-white rounded-lg font-semibold">✨ 引用数据并精修至 90 分</button>
                    )}
                  </>
                )}
                {activeDocId === 'alex_meeting' && (
                  <>
                    <h3 className="font-bold text-sm">《夜间促活强提醒定稿会纪要》</h3>
                    <p className="p-2 rounded bg-amber-50 text-amber-900">周一已定稿！每晚 21:00 推送接口本周五进开发。硬刚砍需求必死，建议优化文案+免打扰开关。</p>
                  </>
                )}
                {activeDocId === 'decision_log' && (
                  <>
                    <h3 className="font-bold text-sm">《心跳搭子需求变更记录》</h3>
                    <select value={s2.selectedReason} onChange={e => setS2(p => ({ ...p, selectedReason: e.target.value }))} className="w-full border rounded p-2">
                      <option value="B">前期用户调研核心结论（兼顾回访与体验）</option>
                      <option value="A">+2 老板个人直觉认为用户会喜欢</option>
                    </select>
                    {!s2.loggedDecision && (
                      <button onClick={() => {
                        setS2(p => ({ ...p, loggedDecision: true }));
                        setMetrics(m => s2.selectedReason === 'B' ? { ...m, S: m.S + 2, B: m.B + 2 } : { ...m, D: m.D + 2 });
                        setUnlockedRules(r => r.includes(2) ? r : [...r, 2]);
                        setInsightModal({
                          title: '大厂潜规则 #02：签字的句号',
                          body: '群里被问“你觉得呢”前先查日历。成熟 PM 在既定框架里守住体验底线，并把老板直觉写成“用户调研结论”。',
                          isGhostChoice: true
                        });
                      }} className="w-full py-2 bg-blue-600 text-white rounded-lg font-semibold">📝 确认归档</button>
                    )}
                  </>
                )}
                {(activeDocId === 'prd_v09' || activeDocId === 'prd_v10') && (
                  <>
                    <h3 className="font-bold text-sm">{activeDocId === 'prd_v09' ? '《PRD v0.9（上个版本）》' : '《PRD v1.0（最新版）》'}</h3>
                    <button onClick={() => setGhost({ attachedVersion: activeDocId === 'prd_v09' ? 'v0.9' : 'v1.0' })}
                      className="w-full py-2 bg-blue-600 text-white rounded-lg font-semibold">📎 附加此版本</button>
                  </>
                )}
              </div>
            </aside>
          )}
        </div>
      </div>

      {/* 状态切换弹窗 */}
      {profileModalOpen && (
        <div onClick={() => setProfileModalOpen(false)} className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div onClick={e => e.stopPropagation()} className="bg-white text-slate-800 rounded-2xl p-5 w-80 space-y-3">
            <div className="font-bold">{player.avatar} {player.name} · 切换状态</div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button onClick={() => handleSetStatus('正在努力上班', '🟢', '#00b42a')} className="p-2 border rounded-lg hover:bg-slate-50">🟢 正在努力上班</button>
              <button onClick={() => handleSetStatus('新人入职中', '🟡', '#ff7d00')} className="p-2 border rounded-lg hover:bg-slate-50">🟡 新人入职中</button>
              <button onClick={() => handleSetStatus('会议中', '🔴', '#f53f3f')} className="p-2 border rounded-lg hover:bg-slate-50">🔴 会议中</button>
              <button onClick={() => handleSetStatus('外出/休假中', '🏃', '#8f959e')} className="p-2 border rounded-lg hover:bg-slate-50">🏃 外出/休假中</button>
            </div>
          </div>
        </div>
      )}

      {/* 悟道卡片 */}
      {insightModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center">
          <div className="bg-white text-slate-800 rounded-2xl p-6 w-[440px] border-t-4 border-blue-600 space-y-3">
            <div className="text-xs font-bold text-blue-600">✨ 领悟大厂潜规则</div>
            <h3 className="text-lg font-bold">{insightModal.title}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{insightModal.body}</p>
            {insightModal.isGhostChoice ? (
              <div className="flex gap-2 pt-2">
                <button onClick={() => { setInsightModal(null); startStage3(false); }} className="flex-1 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold">🏃 准点下班 → 第 3 关</button>
                <button onClick={triggerGhostEasterEgg} className="flex-1 py-2 rounded-lg bg-amber-500 text-white text-xs font-semibold">🌙 自愿加班（凌晨彩蛋）</button>
              </div>
            ) : (
              <button onClick={insightModal.onContinue} className="w-full py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold">继续试用期 →</button>
            )}
          </div>
        </div>
      )}

      {/* VHS 回溯 */}
      {vhsState && (
        <div className="fixed inset-0 bg-black text-white z-50 flex flex-col items-center justify-center font-mono p-6">
          <div className="text-2xl font-extrabold text-red-500 tracking-widest mb-3">⏪ TIME REWIND · 触发红线</div>
          <div className="text-sm text-slate-300 text-center max-w-md">{vhsState.reason}</div>
        </div>
      )}

      {/* SMTI 报告 */}
      {stage === 4 && (
        <div className="fixed inset-0 bg-black/65 z-50 flex items-center justify-center p-4">
          <div className="bg-white text-slate-800 rounded-2xl p-6 w-[520px] max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex justify-between items-center">
              <div className="font-bold text-base">{player.avatar} {player.name} · SMTI 转正报告</div>
              {player.signatureDataUrl && <img src={player.signatureDataUrl} alt="签名" className="h-9 border rounded p-0.5" />}
            </div>
            <div className="rounded-xl p-5 bg-gradient-to-br from-blue-700 to-indigo-600 text-white">
              <div className="text-4xl font-black tracking-widest">{smtiResult.code}</div>
              <div className="text-xs opacity-80">{smtiResult.full}</div>
              <div className="text-base font-bold mt-2">「{smtiResult.title}」</div>
              <div className="text-xs mt-1 opacity-95">{smtiResult.verdict}</div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2.5 border rounded-xl"><b className="block text-base text-blue-600">{metrics.rewinds} 次</b>回溯次数</div>
              <div className="p-2.5 border rounded-xl"><b className="block text-base text-blue-600">{metrics.overtimeHours} 小时</b>加班时长</div>
              <div className="p-2.5 border rounded-xl"><b className="block text-base text-blue-600">{unlockedRules.length}/10</b>领悟规则</div>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs">
              <strong>🎁 转正彩蛋（怪谈 #9）：</strong>陈默拍拍你：“干得好！下季度 UI 和前端转岗了，你装个 Cursor 顺手把页面也画了吧，薪资不变！”
            </div>
            <div className="flex gap-2">
              <button onClick={() => setRoadmapOpen(true)} className="flex-1 py-2 border rounded-lg text-xs font-semibold">🗺️ 查看 4~10 关规划</button>
              <button onClick={() => window.location.reload()} className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1"><RotateCcw className="w-3.5 h-3.5" /> 重新入职</button>
            </div>
          </div>
        </div>
      )}

      {/* 设置 & 路线图弹窗 */}
      {settingsOpen && (
        <div onClick={() => setSettingsOpen(false)} className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div onClick={e => e.stopPropagation()} className="bg-white text-slate-800 rounded-2xl p-5 w-96 space-y-3 text-xs">
            <h3 className="font-bold text-sm">⚙️ AI 裁判设置</h3>
            <p className="text-slate-500">留空则使用内置离线语义裁判；填入 Gemini API Key 可启用实时 AI 老板对话。</p>
            <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="AIzaSy..." className="w-full border rounded-lg p-2" />
            <div className="flex justify-end gap-2">
              <button onClick={() => { setSettingsOpen(false); setRoadmapOpen(true); }} className="px-3 py-1.5 border rounded-lg">4~10关规划</button>
              <button onClick={() => setSettingsOpen(false)} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg">保存</button>
            </div>
          </div>
        </div>
      )}

      {roadmapOpen && (
        <div onClick={() => setRoadmapOpen(false)} className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div onClick={e => e.stopPropagation()} className="bg-white text-slate-800 rounded-2xl p-5 w-[560px] max-h-[82vh] overflow-y-auto space-y-2 text-xs">
            <div className="flex justify-between items-center mb-2"><h3 className="font-bold text-sm">🗺️ 10 关规划（STAGES_CONFIG）</h3><button onClick={() => setRoadmapOpen(false)}>✕</button></div>
            {STAGES_CONFIG.map(s => (
              <div key={s.id} className="p-2.5 border rounded-xl flex justify-between items-center">
                <div><strong>第 {s.id} 关 · {s.title}</strong> [{s.ruleName}]<div className="text-slate-500 mt-0.5">{s.feishuVerb}</div></div>
                <span className={`px-2 py-0.5 rounded-full text-[11px] ${s.status === 'playable' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{s.status === 'playable' ? '已可玩' : '待接入'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-4 py-2 rounded-lg text-xs shadow-xl z-50">{toast}</div>}
    </div>
  );
}
