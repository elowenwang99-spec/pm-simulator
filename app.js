(function () {
  // Optional external LLM hook if the team later connects an API for Dev Battle replies
  window.HEARTBEAT_DEV_BATTLE_API = null;
  const TOTAL_ACH = 7;

  const IMG = {
    mentor: "./assets/mentor.jpg",
    dev: "./assets/dev.jpg"
  };

  // Custom Expressive Animated SVG Mascot for 心跳搭子 (NOT a plain box!)
  const HEART_MASCOT_SVG = `
    <svg viewBox="0 0 80 80" width="64" height="64" aria-label="心跳搭子">
      <defs>
        <linearGradient id="petGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ff7a90"/>
          <stop offset="55%" stop-color="#ff536e"/>
          <stop offset="100%" stop-color="#ff934f"/>
        </linearGradient>
      </defs>
      <path d="M40 8 C48 20, 64 26, 64 46 C64 61, 53 71, 40 71 C27 71, 16 61, 16 46 C16 28, 28 22, 34 14 C35 20, 38 14, 40 8 Z" fill="url(#petGrad)" stroke="#fff" stroke-width="3"/>
      <circle cx="31" cy="45" r="3.6" fill="#1e293b"/>
      <circle cx="49" cy="45" r="3.6" fill="#1e293b"/>
      <circle cx="32.2" cy="43.8" r="1.2" fill="#fff"/>
      <circle cx="50.2" cy="43.8" r="1.2" fill="#fff"/>
      <ellipse cx="25" cy="50" rx="4" ry="2.2" fill="#ffd1dc" opacity="0.85"/>
      <ellipse cx="55" cy="50" rx="4" ry="2.2" fill="#ffd1dc" opacity="0.85"/>
      <path d="M35 53 Q40 58 45 53" fill="none" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M16 44 Q8 38 11 32" fill="none" stroke="#ff6b81" stroke-width="4" stroke-linecap="round"/>
      <path d="M64 44 Q72 38 69 32" fill="none" stroke="#ff7c5c" stroke-width="4" stroke-linecap="round"/>
    </svg>
  `;

  let audioCtx = null, soundOn = true;
  function beep(f, d) {
    if (!soundOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.frequency.setValueAtTime(f || 560, audioCtx.currentTime);
      g.gain.setValueAtTime(0.04, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + (d || 0.09));
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + (d || 0.09));
    } catch (e) {}
  }

  const RANDOM_NAMES = ["林小满", "陈星河", "周明朗", "苏晚晴", "陆知行", "许清禾", "沈念安", "江屿"];

  const STAT_HELP = {
    energy: "身体电量：<30 预警，<15 强制请病假并扣全勤奖 ¥500",
    mood: "心理状态：太低容易内耗崩溃",
    product: "功能口碑与留存：决定转正和晋升",
    skill: "调研、拆需求与写方案的硬实力",
    trust: "研发和同事愿不愿意帮你兜底",
    influence: "老板与跨部门有多买你的账"
  };

  const SIGNATURES = {
    "产品导师 · 陈总": { role: "抖乐社交留存组 · 带教 Mentor", sig: "签名：先搞清用户为什么不用，再谈我们要做什么。" },
    "研发 · 老周": { role: "客户端高级研发", sig: "签名：需求边界写清楚，不中途乱加活就是好兄弟。" },
    "+2 张总监": { role: "社交与增长部负责人", sig: "签名：结果导向，少说过程多看数据。" },
    "运营 · 小王": { role: "用户运营", sig: "签名：客诉群每天都在炸，求别上线打扰用户的功能🙏" }
  };

  const FEATURES = [
    { id: "dress", name: "换装与外观升级", hours: 2, desc: "多套新衣服，看着更有新鲜感" },
    { id: "states", name: "聊天多状态反应", hours: 3, desc: "没聊睡觉、热聊开心、可提醒回复" },
    { id: "chat", name: "主动参与聊天接梗", hours: 3, desc: "根据聊天内容自动吐泡泡互动" },
    { id: "album", name: "双人回忆小相册", hours: 2, desc: "把两人合拍和金句存进纪念册" }
  ];

  const P1_SCENES = [
    {
      id: "group", name: "把「心跳搭子」搬进群聊",
      q: "群聊试点刚放出去，大家召唤搭子接梗很热闹，但不少人嫌它刷屏太吵。你怎么定？",
      opts: [
        { l: "限制每小时出现次数，并加上群免打扰开关", d: { product: 6, influence: -3, energy: -8 }, fb: "口碑稳住了，留存慢慢往上涨，虽然没冲出爆发式日活。" },
        { l: "先不限制频率，把群聊日活数据拉上去再说", d: { influence: 6, product: -5, energy: -10 }, fb: "短期日活大涨，老板在周会上表扬了你，但小红书冒出不少吐槽太吵的帖子。" }
      ]
    },
    {
      id: "video", name: "让「心跳搭子」陪好友刷视频",
      q: "两个好友刷到同一条视频时搭子会出来互动，但容易遮挡画面，还可能暴露对方看了什么。你选哪版？",
      opts: [
        { l: "默认保护隐私，只有两人都点了赞才在角落冒头", d: { product: 7, influence: -2, energy: -10 }, fb: "大家夸“懂分寸不社死”，次日回访稳步走高。" },
        { l: "默认直接提示“好友也看过”，强推互动", d: { influence: 7, product: -8, energy: -8 }, fb: "互动量瞬间翻倍，但当晚冲上热搜被骂“暴露隐私”，连夜紧急回滚！" }
      ]
    },
    {
      id: "shop", name: "让「心跳搭子」帮好友挑商品",
      q: "好友分享商品时搭子可以帮忙记心愿单，但电商团队要求顺便塞推广返佣链接，你选：",
      opts: [
        { l: "顶住压力，只做干干净净的心愿单", d: { product: 6, influence: -5, energy: -9 }, fb: "保住了用户的信任，但电商合作方脸色不太好看。" },
        { l: "折中一下，在角落接入低打扰软推荐拿分成", d: { money: 25000, influence: 4, product: -4, energy: -12 }, fb: "季度营收和奖金都拉满了，小部分老用户吐槽有点变味。" }
      ]
    }
  ];

  function initState() {
    return {
      layout: 1,
      step: "landing",
      name: "林小满",
      jdTranslated: false,
      showStatHelp: false,
      dateLabel: "2026年6月",
      dayPeriod: "morning", // morning | lunch | afternoon | overtime
      role: "暑期实习生",
      tenure: "刚入职",
      tier: "p0",
      projectName: "心跳搭子 · 暑期迭代",
      progSteps: ["用户外呼", "需求调研", "排期定稿", "验收上线", "转正答辩"],
      progIdx: 0,
      freePoint: 1,
      money: 3000,
      ledger: [{ title: "大四开学手头生活费", delta: 3000, note: "初始余额" }],
      stats: { energy: 80, mood: 74, product: 50, skill: 46, trust: 50, influence: 46 },
      tags: ["校招新人"],
      flags: [],
      achievements: [],
      ivFails: 0,
      callStep: 0,
      pendingFb: null,
      selFeats: [],
      reminderChoice: null,
      bugsFound: { mascot: false, copy: false },
      devChatReply: "",
      devBattleDone: false,
      battleChoice: null,
      p1Done: [],
      curP1: null,
      ending: null,
      commTab: "feishu",
      wechatUnread: false,
      feishu: [
        { sender: "产品导师 · 陈总", time: "09:55", txt: "准备好了吗？点我名字可以看签名哦。" }
      ],
      wechat: [
        { id: "w0", sender: "对象", time: "09:50", txt: "面试加油！！面完晚上请你吃火锅🍲", replied: false, replies: ["稳的，等我好消息！", "有点紧张，先抱抱"] }
      ]
    };
  }

  let S = initState();
  const clamp = (v) => Math.max(0, Math.min(100, v));

  function unlockAch(title) {
    if (S.achievements.includes(title)) return;
    S.achievements.push(title);
    document.getElementById("achCount").textContent = `${S.achievements.length}/${TOTAL_ACH}`;
    toast(`🏆 成就解锁：${title}`);
  }
  function fallbackCopy(txt) { const ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); toast("已复制战绩文案！"); } catch(e) { toast("请手动截图保存结业卡"); } document.body.removeChild(ta); }
  function fmtMoney(n) { return "¥ " + Math.max(0, Math.round(n)).toLocaleString("zh-CN"); }
  function recordMoney(title, delta, note) {
    S.money = Math.max(0, S.money + delta);
    S.ledger.unshift({ title, delta, note: note || "" });
  }
  function settlePeriodIncome(stageName, income, livingCost, note) {
    const net = income - livingCost;
    S.money = Math.max(0, S.money + net);
    const detail = `收入 +¥${income.toLocaleString()} − 日常与房租/房贷 ¥${livingCost.toLocaleString()} = 净结余 +¥${net.toLocaleString()}`;
    S.ledger.unshift({ title: stageName, delta: net, note: detail });
    pushFeishu("💳 银行账单通知", `${stageName}：${detail}${note ? "（" + note + "）" : ""}`, "账单");
  }
  let tbTimer = null;
  function setPeriod(p, customMsg) {
    S.dayPeriod = p;
    const defaults = {
      morning: "☀️ 10:00 上班时间到 · 新的一天开始了",
      lunch: "🍱 12:00 午休时间到！左侧已开放「休息区午睡」",
      afternoon: "💼 14:00 下午上班时间到 · 继续推进项目",
      overtime: "🌙 19:30 下班/晚间时间到！左侧已开放「回家睡满 6 小时」或「熬夜肝方案」"
    };
    const el = document.getElementById("timeBanner");
    if (el) {
      el.textContent = customMsg || defaults[p] || "";
      el.classList.add("show");
      clearTimeout(tbTimer);
      tbTimer = setTimeout(() => el.classList.remove("show"), 3400);
    }
  }
  function toast(msg) {
    const el = document.getElementById("achToast");
    el.textContent = msg;
    el.classList.add("show");
    beep(700, 0.12);
    setTimeout(() => el.classList.remove("show"), 2600);
  }
  function addFlag(f) { if (!S.flags.includes(f)) S.flags.push(f); }
  function addTag(t) { if (!S.tags.includes(t)) S.tags.push(t); }
  let cpTimer = null, cpTargetTab = "feishu";
  function showCommPopup(kind, sender, txt) {
    const el = document.getElementById("commPopup");
    if (!el) return;
    cpTargetTab = kind;
    el.className = "comm-popup show" + (kind === "wechat" ? " wechat" : "");
    document.getElementById("cpSender").textContent = sender;
    const tag = document.getElementById("cpTag");
    tag.textContent = kind === "wechat" ? "微聊 · 新私聊" : "飞鼠 · 新消息";
    tag.style.background = kind === "wechat" ? "#ecfdf5" : "#eff6ff";
    tag.style.color = kind === "wechat" ? "#059669" : "#2563eb";
    document.getElementById("cpText").textContent = txt;
    beep(kind === "wechat" ? 760 : 640, 0.1);
    clearTimeout(cpTimer);
    cpTimer = setTimeout(() => el.classList.remove("show"), 3600);
  }
  function pushFeishu(sender, txt, time) {
    S.feishu.unshift({ sender, time: time || "刚刚", txt });
    if (S.layout >= 2) showCommPopup("feishu", sender, txt);
  }
  function pushWechat(id, sender, txt, replies, time) {
    S.wechat.unshift({ id, sender, time: time || "刚刚", txt, replied: false, replies: replies || [] });
    if (S.commTab !== "wechat") S.wechatUnread = true;
    if (S.layout >= 2) showCommPopup("wechat", sender, txt);
  }

  function applyAndFeedback(deltas, fbText, nextFn) {
    const names = { energy: "精力", mood: "心态", product: "产品表现", skill: "专业能力", trust: "团队信任", influence: "话语权" };
    const pills = [];
    Object.keys(deltas || {}).forEach((k) => {
      if (!deltas[k]) return;
      if (k === "money") {
        recordMoney("项目/绩效变动", deltas[k], "阶段事件结算");
        pills.push({ label: `余额 ${deltas[k] > 0 ? "+¥" + deltas[k].toLocaleString() : "-¥" + Math.abs(deltas[k]).toLocaleString()}`, pos: deltas[k] > 0 });
        return;
      }
      S.stats[k] = clamp(S.stats[k] + deltas[k]);
      pills.push({ label: `${names[k]} ${deltas[k] > 0 ? "+" + deltas[k] : deltas[k]}`, pos: deltas[k] > 0 });
    });
    S.pendingFb = { text: fbText, pills, nextFn };
    beep(580, 0.08);
    render();
  }

  function checkEnergyCrisis() {
    if (S.layout !== 3 || S.step === "ending") return;
    if (S.stats.energy < 15) {
      document.getElementById("restModal").classList.add("open");
    } else if (S.stats.energy < 30 && !S.lowEnergyWarned) {
      S.lowEnergyWarned = true;
      toast("⚠️ 精力已低于 30！建议尽快午休或晚上回家睡满 6 小时");
    } else if (S.stats.energy >= 30) {
      S.lowEnergyWarned = false;
    }
  }

  function render() {
    document.body.classList.toggle("night-mode", S.layout === 3 && S.step !== "ending" && S.dayPeriod === "overtime");
    document.getElementById("datePill").textContent = S.dateLabel;
    document.getElementById("achCount").textContent = `${S.achievements.length}/${TOTAL_ACH}`;

    // Show & highlight explicit daily time strip once working
    const strip = document.getElementById("dayStrip");
    strip.style.display = S.layout === 3 ? "inline-flex" : "none";
    strip.querySelectorAll(".ds-seg").forEach((seg) => {
      const p = seg.getAttribute("data-p");
      seg.className = "ds-seg" + (p === S.dayPeriod ? (p === "lunch" ? " lunch-now" : p === "overtime" ? " ot-now" : " now") : "");
    });

    const app = document.getElementById("app");
    if (S.layout === 1) {
      app.innerHTML = `<div class="layout-1" id="centerSlot"></div>`;
      renderCenter(document.getElementById("centerSlot"));
      return;
    }
    if (S.layout === 2) {
      app.innerHTML = `<div class="layout-2"><div id="centerSlot"></div><div id="rightSlot"></div></div>`;
      renderCenter(document.getElementById("centerSlot"));
      renderComm(document.getElementById("rightSlot"));
      return;
    }
    app.innerHTML = `<div class="layout-3"><div id="leftSlot"></div><div id="centerSlot"></div><div id="rightSlot"></div></div>`;
    renderLeft(document.getElementById("leftSlot"));
    renderCenter(document.getElementById("centerSlot"));
    renderComm(document.getElementById("rightSlot"));
    checkEnergyCrisis();
  }

  function renderLeft(el) {
    const statDefs = [
      ["energy", "精力", "#10b981"],
      ["mood", "心态", "#ff5b7f"],
      ["product", "产品表现", "#f59e0b"],
      ["skill", "专业能力", "#3b82f6"],
      ["trust", "团队信任", "#6366f1"],
      ["influence", "话语权", "#8b5cf6"]
    ];
    const isLunchReady = S.dayPeriod === "lunch" && S.freePoint > 0;
    const isNightReady = S.dayPeriod === "overtime" && S.freePoint > 0;
    const pantryText = isLunchReady
      ? "🛏️ 午休时间到 · 去午睡回血"
      : isNightReady
      ? "🌙 下班了 · 回家睡满6h/熬夜"
      : "☕ 去茶水间 / 请喝奶茶";
    el.innerHTML = `
      <div class="passport-card">
        <div class="passport-head ${S.tier}">
          <div class="pp-kicker">HEARTBEAT PASSPORT</div>
          <div class="pp-name-row">
            <span class="pp-name">${S.name}</span>
            <span class="pp-tenure">${S.tenure}</span>
          </div>
          <div class="pp-role">${S.role} · 社交留存组</div>
          <div class="pp-tags">${S.tags.map((t) => `<span class="pp-tag">✓ ${t}</span>`).join("")}</div>
        </div>
        <div id="btnWallet" class="wallet-card" style="cursor:pointer;" title="点击查看余额用途与收支账单">
          <div>
            <div class="wallet-lbl">💰 银行卡余额</div>
            <div style="font-size:10.5px;color:#b45309;opacity:0.85;margin-top:2px;">点我看用途与房租账单 ›</div>
          </div>
          <span class="wallet-amt">${fmtMoney(S.money)}</span>
        </div>
        <div class="stats-body">
          <div class="stats-head-row">
            <span style="font-size:11.5px;font-weight:700;color:var(--ink-3);">个人状态（0–100）</span>
            <button id="btnStatHelp" class="stat-help-btn">${S.showStatHelp ? "隐藏说明" : "? 指标说明"}</button>
          </div>
          ${statDefs.map(([k, n, c]) => {
            const v = S.stats[k];
            return `
              <div class="stat-row">
                <div class="stat-top"><span>${n}</span><strong>${v}</strong></div>
                ${S.showStatHelp ? `<div class="stat-desc">${STAT_HELP[k]}</div>` : ""}
                <div class="stat-bar"><div class="stat-fill" style="width:${v}%;background:${v < 30 && (k === "energy" || k === "mood") ? "#ef4444" : c};"></div></div>
              </div>
            `;
          }).join("")}
          <button id="btnPantry" class="pantry-cta ${isLunchReady ? "lunch-pulse" : isNightReady ? "night-pulse" : ""} ${S.freePoint <= 0 ? "used" : ""}">
            <span>${pantryText}</span>
            <span>${S.freePoint}/1</span>
          </button>
        </div>
      </div>
    `;
    document.getElementById("btnWallet").addEventListener("click", openWalletModal);
    document.getElementById("btnStatHelp").addEventListener("click", () => { S.showStatHelp = !S.showStatHelp; render(); });
    document.getElementById("btnPantry").addEventListener("click", openPantry);
  }

  function renderComm(el) {
    el.innerHTML = `
      <div class="comm-card">
        <div class="comm-tabs">
          <button id="tabFeishu" class="comm-tab ${S.commTab === "feishu" ? "active-feishu" : ""}">飞鼠 · 工作</button>
          <button id="tabWechat" class="comm-tab ${S.commTab === "wechat" ? "active-wechat" : ""}">微聊 · 生活 ${S.wechatUnread ? `<span class="red-dot"></span>` : ""}</button>
        </div>
        <div class="comm-body" id="commBody"></div>
      </div>
    `;
    document.getElementById("tabFeishu").addEventListener("click", () => { S.commTab = "feishu"; render(); });
    document.getElementById("tabWechat").addEventListener("click", () => { S.commTab = "wechat"; S.wechatUnread = false; render(); });

    const body = document.getElementById("commBody");
    if (S.commTab === "feishu") {
      body.innerHTML = S.feishu.map((m) => `
        <div class="msg-bubble feishu">
          <div class="msg-head">
            <span class="msg-sender ${SIGNATURES[m.sender] ? "clickable" : ""}" data-sig="${m.sender}">${m.sender}</span>
            <span class="msg-time">${m.time}</span>
          </div>
          <div>${m.txt}</div>
        </div>
      `).join("");
      body.querySelectorAll("[data-sig]").forEach((s) => {
        const key = s.getAttribute("data-sig");
        if (!SIGNATURES[key]) return;
        s.addEventListener("click", () => {
          document.getElementById("sigName").textContent = key;
          document.getElementById("sigRole").textContent = SIGNATURES[key].role;
          document.getElementById("sigQuote").textContent = SIGNATURES[key].sig;
          document.getElementById("sigModal").classList.add("open");
        });
      });
    } else {
      body.innerHTML = S.wechat.map((m) => `
        <div class="msg-bubble wechat">
          <div class="msg-head"><span class="msg-sender">${m.sender}</span><span class="msg-time">${m.time}</span></div>
          <div>${m.txt}</div>
          ${!m.replied && m.replies.length ? `
            <div class="quick-replies">
              ${m.replies.map((r) => `<button class="qr-btn" data-wid="${m.id}" data-r="${r}">${r}</button>`).join("")}
            </div>
          ` : m.replied ? `<div style="font-size:11px;color:#059669;margin-top:6px;">已回复：${m.replied}（心态 +2）</div>` : ""}
        </div>
      `).join("");
      body.querySelectorAll("[data-wid]").forEach((b) => {
        b.addEventListener("click", () => {
          const item = S.wechat.find((x) => x.id === b.getAttribute("data-wid"));
          if (item && !item.replied) { item.replied = b.getAttribute("data-r"); S.stats.mood = clamp(S.stats.mood + 2); beep(640, 0.08); render(); }
        });
      });
    }
  }

  function renderCenter(el) {
    /* 1. LANDING: IMMERSIVE WORLDVIEW + RANDOM NAME + PROFESSIONAL JD */
    if (S.step === "landing") {
      el.innerHTML = `
        <div class="card jd-wrap ${S.jdTranslated ? "translated" : ""}">
          <div style="padding:24px 28px;background:var(--brand-grad);color:#fff;">
            <div style="font-size:11.5px;font-weight:700;letter-spacing:0.12em;opacity:0.9;margin-bottom:6px;">心脏跳动 · 2026 暑期校招官网</div>
            <h1 style="font-size:23px;font-weight:800;line-height:1.3;">抖乐用户增长产品经理实习生（社交留存方向）</h1>
            <p style="font-size:13px;opacity:0.92;margin-top:8px;line-height:1.6;">大四下学期的深夜，你刷新着招聘页面。心脏跳动旗下的国民级短视频平台「抖乐」正在招社交留存实习生，你决定把改了七版的简历投出去。</p>
          </div>
          <div class="card-pad">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap;">
              <div style="display:flex;align-items:center;gap:8px;">
                <span style="font-size:13px;font-weight:700;color:var(--ink-2);">简历姓名</span>
                <input id="inpName" value="${S.name}" maxlength="8" style="width:116px;padding:6px 11px;border-radius:10px;border:1.5px solid #cbd5e1;font-size:14px;font-weight:700;outline:none;" />
                <button id="btnRandName" class="btn-ghost" style="padding:6px 10px;">🎲 随机</button>
              </div>
              <button id="btnJDTrans" class="btn-ghost" style="border-color:#fda4af;color:#e11d48;background:#fff1f2;">
                ${S.jdTranslated ? "✓ 已开启 · 学长划重点" : "🔍 看不懂黑话？点我翻译"}
              </button>
            </div>

            <div style="display:flex;flex-direction:column;gap:9px;margin-bottom:20px;">
              <div style="padding:12px 14px;border-radius:12px;background:#f8fafc;border:1px solid var(--border);font-size:13.5px;line-height:1.55;">
                <strong>岗位职责 1：</strong>协助推进「抖乐」好友互动项目「心跳搭子」的日常体验优化，通过用户访谈与行为数据分析定位活跃瓶颈。
                <div class="jd-plain-box">学长翻译：大家现在只发表情包续火花、不点进小宠物玩，你要打电话问清楚为什么。</div>
              </div>
              <div style="padding:12px 14px;border-radius:12px;background:#f8fafc;border:1px solid var(--border);font-size:13.5px;line-height:1.55;">
                <strong>岗位职责 2：</strong>独立撰写清晰的功能需求文档，与设计、研发团队紧密配合推进版本上线，并跟进上线后的用户反馈与留存变化。
                <div class="jd-plain-box">学长翻译：研发时间永远不够，你要决定先做什么、砍掉什么，盯紧上线别出奇葩 Bug。</div>
              </div>
              <div style="padding:12px 14px;border-radius:12px;background:#f8fafc;border:1px solid var(--border);font-size:13.5px;line-height:1.55;">
                <strong>岗位要求：</strong>本科及以上在读，对短视频与社交产品有强烈好奇心，逻辑清晰、乐于沟通，能承受快节奏迭代。
                <div class="jd-plain-box">学长翻译：不用会写代码，但要懂人性、抗压、会和程序员好好商量。</div>
              </div>
            </div>

            <button id="btnApply" class="btn-primary">投递这份简历 →</button>
          </div>
        </div>
      `;
      document.getElementById("btnRandName").addEventListener("click", () => {
        S.name = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
        document.getElementById("inpName").value = S.name;
        beep(600, 0.07);
      });
      document.getElementById("btnJDTrans").addEventListener("click", () => {
        S.name = document.getElementById("inpName").value.trim() || "林小满";
        S.jdTranslated = !S.jdTranslated; beep(540, 0.07); render();
      });
      document.getElementById("btnApply").addEventListener("click", () => {
        S.name = document.getElementById("inpName").value.trim() || "林小满";
        S.layout = 1; S.step = "mail_invite"; S.dateLabel = "2026年6月18日";
        beep(620, 0.1); render();
      });
      return;
    }

    /* 2. MAIL INVITE */
    if (S.step === "mail_invite") {
      el.innerHTML = `
        <div class="card card-pad">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <span class="scene-badge">三天后 · 手机弹出新邮件</span>
            <span style="font-size:12px;color:var(--ink-3);">campus@heartbeat.com</span>
          </div>
          <h2 class="scene-title">【面试邀约】抖乐用户增长产品经理实习生</h2>
          <p class="scene-narration">你好 ${S.name}，你的简历已通过初筛。抖乐社交留存组诚邀你参加线上视频一面，请点击下方飞鼠会议链接进入面试间。</p>
          <button id="btnJoinIv" class="btn-primary">🔗 点击加入飞鼠视频面试 →</button>
        </div>
      `;
      document.getElementById("btnJoinIv").addEventListener("click", () => {
        S.layout = 2; S.step = "iv1"; S.dateLabel = "2026年6月20日 10:30"; S.ivFails = 0;
        beep(640, 0.1); render();
      });
      return;
    }

    /* 3. INTERVIEW REJECTION BRANCH */
    if (S.step === "iv_fail") {
      el.innerHTML = `
        <div class="card card-pad">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <span class="scene-badge" style="background:#fef2f2;color:#b91c1c;border-color:#fecaca;">两天后 · 收到感谢信</span>
            <span style="font-size:12px;color:var(--ink-3);">campus@heartbeat.com</span>
          </div>
          <h2 class="scene-title">遗憾止步一面 · 感谢你的投递</h2>
          <p class="scene-narration">你好 ${S.name}，非常感谢你参加抖乐社交留存组的面试。面试官觉得你在面对追问和用户问题时缺少具体思考与诚意，本次暂未能进入下一轮。整理好心态，我们随时欢迎你再次投递！</p>
          <button id="btnRetryIv" class="btn-primary">复盘一下，重新投递面试 →</button>
        </div>
      `;
      document.getElementById("btnRetryIv").addEventListener("click", () => {
        S = initState(); S.name = document.querySelector(".pp-name")?.textContent || "林小满";
        render();
      });
      return;
    }

    /* 4. 3-STEP ONBOARDING THEATER */
    if (S.step === "onboard_1") {
      el.innerHTML = `
        <div class="card card-pad">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <span class="scene-badge">报到 · 1 / 3</span>
            <span style="font-size:12px;color:#059669;font-weight:700;">✓ 已接受 Offer</span>
          </div>
          <h2 class="scene-title">你终于来到了小时候梦寐以求的写字楼</h2>
          <p class="scene-narration">周一早上 9:50，你站进心脏跳动大厦一楼大厅。人来人往、咖啡香气飘过玻璃幕墙，前台微笑着递给你一张专属电子工牌。</p>
          <div style="max-width:280px;margin:0 auto 18px;padding:18px;border-radius:18px;background:var(--brand-grad);color:#fff;text-align:center;box-shadow:var(--shadow-brand);">
            <div style="font-size:10px;letter-spacing:0.16em;opacity:0.85;">HEARTBEAT PASSPORT</div>
            <div style="font-size:22px;font-weight:800;margin:8px 0 4px;">${S.name}</div>
            <div style="font-size:12px;opacity:0.9;">抖乐事业群 · 社交留存组 · 暑期实习生</div>
          </div>
          <button id="btnOb1" class="btn-primary">刷工牌过闸机 →</button>
        </div>
      `;
      document.getElementById("btnOb1").addEventListener("click", () => { S.step = "onboard_2"; S.dateLabel = "2026年7月1日 10:15"; beep(760, 0.1); render(); });
      return;
    }

    if (S.step === "onboard_2") {
      el.innerHTML = `
        <div class="card card-pad">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <span class="scene-badge">报到 · 2 / 3 · HR 新人培训</span>
            <span style="font-size:12px;color:var(--ink-3);">18F 培训室</span>
          </div>
          <h2 class="scene-title">签合同、加飞鼠、领入职大礼包</h2>
          <p class="scene-narration">HR 带你签完实习协议，介绍了上班安排：<strong>10:00–19:00（12:00–14:00 午休，可去休息区午睡）</strong>，食堂免费刷卡、茶水间零食咖啡管够。随后递给你一个沉甸甸的入职大礼包——你忍不住心想：不愧是大厂！</p>
          <button id="btnOb2" class="btn-primary">抱着大礼包去工位，见 Mentor →</button>
        </div>
      `;
      document.getElementById("btnOb2").addEventListener("click", () => { S.step = "onboard_3"; S.dateLabel = "2026年7月1日 11:00"; beep(640, 0.1); render(); });
      return;
    }

    if (S.step === "onboard_3") {
      el.innerHTML = `
        <div class="card card-pad">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <span class="scene-badge">报到 · 3 / 3 · 见到带教 Mentor</span>
            <span style="font-size:12px;color:var(--ink-3);">社交留存组工位</span>
          </div>
          <h2 class="scene-title">坐上工位，翻开「心跳搭子」Landing 文档</h2>
          <div style="padding:12px 14px;border-radius:12px;background:#eef2ff;border:1px solid #c7d2fe;font-size:13.5px;line-height:1.6;margin-bottom:14px;">
            <strong>项目简介：</strong>「心跳搭子」是抖乐双人聊天续火花后会出现的好友合养小宠物，随互动成长、陪伴聊天。目前合养人数在涨，但持续点进去互动的人很少。
          </div>
          <div class="speaker-block">
            <div class="speaker-avatar"><img src="${IMG.mentor}" alt="产品导师 · 陈总" /></div>
            <div class="quote-box">
              <div class="quote-name">产品导师 · 陈总</div>
              <div class="quote-line">欢迎来组里！这周正好有一批版本改动通知和用户摸底外呼，最适合新人快速熟悉业务和听一线声音，就先交给你练练手吧。</div>
            </div>
          </div>
          <p class="scene-narration">旁边打印机刚卡完纸、快递还堆在脚边，会议室又被别组正职占了……你深吸一口气，拿着组里的调研名单走进了限待 1 小时的电话间。</p>
          <button id="btnOb3" class="btn-primary">走进电话间，开始外呼任务 →</button>
        </div>
      `;
      document.getElementById("btnOb3").addEventListener("click", () => {
        S.layout = 3; S.step = "w1_calls"; S.dateLabel = "2026年7月3日 · 实习第1周";
        S.tenure = "实习第 1 周"; S.progIdx = 0; S.freePoint = 1; S.callStep = 0;
        setPeriod("afternoon", "💼 14:00 下午 · 进入限待 1 小时的电话间开始外呼");
        pushFeishu("产品导师 · 陈总", "电话间最多连续待 1 小时，打完把用户反馈记下来。", "14:05");
        pushWechat("w1", "室友", "入职第一周感觉咋样？大厂食堂是不是巨好吃？", ["免费食堂真香！", "刚入职就被派去打 100 通电话😂"], "14:20");
        beep(680, 0.1); render();
      });
      return;
    }

    /* Progress Bar in 3-Column Workspace */
    let progHTML = "";
    if (S.layout === 3 && S.step !== "ending") {
      progHTML = `
        <div class="progress-card">
          <div class="prog-head">
            <span class="prog-pill">${S.projectName}</span>
            <span style="font-size:12px;color:var(--ink-2);font-weight:600;">当前阶段：${S.progSteps[S.progIdx]}</span>
          </div>
          <div class="prog-steps">
            ${S.progSteps.map((st, i) => `<div class="prog-step ${i < S.progIdx ? "done" : i === S.progIdx ? "now" : ""}">${st}</div>`).join("")}
          </div>
        </div>
      `;
    }

    let periodAlertHTML = "";
    if (S.layout === 3 && S.step !== "ending" && S.freePoint > 0) {
      if (S.dayPeriod === "lunch") {
        periodAlertHTML = `
          <div class="period-alert lunch">
            <span>🍱 12:00–14:00 午休时间到！现在可以去休息区午睡回血（精力 +20 · 心态 +8）</span>
            <button id="btnQuickNap" class="pa-btn">🛌 立刻去午睡</button>
          </div>
        `;
      } else if (S.dayPeriod === "overtime") {
        periodAlertHTML = `
          <div class="period-alert night">
            <span>🌙 19:30 下班/晚间时间到！你可以选择回家睡满 6 小时（精力回满 100）或熬夜肝方案</span>
            <button id="btnQuickSleep" class="pa-btn">🌙 回家睡满 6 小时</button>
          </div>
        `;
      }
    }
    el.innerHTML = progHTML + periodAlertHTML + `<div class="card card-pad" id="storyCard"></div>`;
    if (document.getElementById("btnQuickNap")) {
      document.getElementById("btnQuickNap").addEventListener("click", () => {
        if (S.freePoint <= 0) return;
        S.freePoint -= 1;
        S.stats.energy = clamp(S.stats.energy + 20);
        S.stats.mood = clamp(S.stats.mood + 8);
        toast("午睡 40 分钟，精力 +20 · 心态 +8！");
        render();
      });
    }
    if (document.getElementById("btnQuickSleep")) {
      document.getElementById("btnQuickSleep").addEventListener("click", () => {
        if (S.freePoint <= 0) return;
        S.freePoint -= 1;
        S.stats.energy = 100;
        S.stats.mood = clamp(S.stats.mood + 10);
        toast("回家踏实睡满 6 小时，精力已恢复至 100！");
        render();
      });
    }
    const card = document.getElementById("storyCard");

    /* Helper: Two-Beat Story Card (NO outer quotes around dialogue!) */
    const drawScene = ({ badge, title, avatar, speaker, quote, narration, customHTML, choices }) => {
      card.innerHTML = `
        <div class="scene-meta"><span class="scene-badge">${badge}</span></div>
        <h2 class="scene-title">${title}</h2>
        ${quote ? `
          <div class="speaker-block">
            ${avatar ? `<div class="speaker-avatar"><img src="${avatar}" alt="${speaker}" /></div>` : ""}
            <div class="quote-box">
              <div class="quote-name">${speaker}</div>
              <div class="quote-line">${quote}</div>
            </div>
          </div>
        ` : ""}
        ${narration ? `<p class="scene-narration">${narration}</p>` : ""}
        ${customHTML || ""}
        <div id="actionZone"></div>
      `;

      const zone = document.getElementById("actionZone");
      if (S.pendingFb) {
        zone.innerHTML = `
          <div class="feedback-panel">
            <div class="fb-story">${S.pendingFb.text}</div>
            <div class="delta-pills">
              ${S.pendingFb.pills.map((p) => `<span class="delta-pill ${p.pos ? "pos" : "neg"}">${p.label}</span>`).join("")}
            </div>
          </div>
          <button id="btnNextBeat" class="btn-primary">继续下一步 →</button>
        `;
        document.getElementById("btnNextBeat").addEventListener("click", () => {
          const fn = S.pendingFb.nextFn;
          S.pendingFb = null;
          beep(600, 0.08);
          fn();
          render();
        });
        return;
      }

      if (choices && choices.length) {
        zone.innerHTML = `<div class="choices" id="chBox"></div>`;
        const box = document.getElementById("chBox");
        const letters = ["A", "B", "C", "D"];
        choices.forEach((c, i) => {
          const b = document.createElement("button");
          b.className = "choice-item";
          b.innerHTML = `<span class="choice-letter">${letters[i]}</span><span>${c.l}</span>`;
          b.addEventListener("click", () => c.fn());
          box.appendChild(b);
        });
      }
    };

    /* INTERVIEW 1 & 2 (Natural Human Speech + Real Failure Possibility) */
    if (S.step === "iv1") {
      drawScene({
        badge: "线上视频一面 · 1 / 2",
        title: "镜头对面，面试官翻完你的简历抬起头",
        avatar: IMG.mentor,
        speaker: "面试官 · 陈总",
        quote: `${S.name}你好，简历我刚过了一遍。聊项目前随便问一句——你觉得自己算个聪明人吗？`,
        choices: [
          { l: "算吧，不过得看做什么事，不擅长的我也常踩坑", fn: () => applyAndFeedback({ mood: 5, energy: -6 }, "他笑了笑，顺势让你举个自己判断错了的例子。你冷静复盘完，他点点头记了笔记。", () => { S.step = "iv2"; }) },
          { l: "不算最聪明的，但我愿意花功夫把问题弄明白", fn: () => applyAndFeedback({ skill: 3, mood: -4 }, "他让你讲一次靠反复尝试解决问题的经历，语气挺认可你的踏实。", () => { S.step = "iv2"; }) },
          { l: "挺聪明的，一般问题看一眼就知道答案", fn: () => { S.ivFails += 1; applyAndFeedback({ influence: -4, trust: -4 }, "他挑了挑眉，追问了几个细节，你答得有点飘，气氛略微冷了下来。", () => { S.step = "iv2"; }); } }
        ]
      });
      return;
    }

    if (S.step === "iv2") {
      drawScene({
        badge: "线上视频一面 · 2 / 2",
        title: "聊聊抖乐的真实问题",
        avatar: IMG.mentor,
        speaker: "面试官 · 陈总",
        quote: "我们最近做了个好友合养宠物叫「心跳搭子」，大家每天续火花，但几乎不点进去玩。换作你，第一步先干嘛？",
        choices: [
          { l: "先查入口曝光和点击数据，看是不是藏太深了", fn: () => applyAndFeedback({ skill: 4 }, "他挺满意你先看数据的思路。两天后，你的邮箱收到了暑期实习 Offer！", () => goAfterInterview()) },
          { l: "直接找几个只续火花不玩搭子的用户聊聊原因", fn: () => applyAndFeedback({ skill: 3, trust: 2 }, "他笑了：“挺接地气，我们正缺愿意听用户说话的人。”两天后，Offer 邮件来了！", () => goAfterInterview()) },
          { l: "直接照着市面上最火的电子宠物抄一套皮肤和弹窗催他们点", fn: () => { S.ivFails += 1; applyAndFeedback({ skill: -5 }, "他皱了皱眉：“不看原因直接弹窗催用户，很容易把人吓跑。”面试很快结束了。", () => goAfterInterview()); } }
        ]
      });
      return;
    }

    /* INTERACTIVE MINI-TASK: PHONE BOOTH CALLS */
    if (S.step === "w1_calls") {
      const callLogs = [
        { num: "第 1 通", txt: "“喂？推销的吧？别打了！”——对方秒挂。你憋着一肚子火，深吸一口气拨下一通。", gold: false },
        { num: "第 38 通", txt: "“什么心跳搭子啊？我每天就和对象发表情包续个火，那小东西点进去也没啥可玩的，懒得点。”——你飞快记下这条关键线索！", gold: false },
        { num: "第 73 通", txt: "千辛万苦加上微信的老用户发来一句：「谢谢你这么耐心解释，<strong>" + S.name + "经理</strong>！」——鼻子一酸，这一下午值了。", gold: true }
      ];
      const shown = callLogs.slice(0, S.callStep);
      const customHTML = `
        <div class="phone-booth-box">
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:700;color:#4f46e5;">
            <span>📞 18F 隔音电话间（限待 1 小时）</span>
            <span>已完成外呼：${S.callStep === 0 ? 0 : S.callStep === 1 ? 1 : S.callStep === 2 ? 38 : 73} / 100 通</span>
          </div>
          <div class="call-log">
            ${shown.length ? shown.map((c) => `<div class="call-entry ${c.gold ? "gold" : ""}"><strong>${c.num}：</strong>${c.txt}</div>`).join("") : `<div style="font-size:13px;color:var(--ink-3);padding:8px 0;">桌上是 100 位待通知老用户的名单，点下面开始拨号。</div>`}
          </div>
          ${S.callStep < 3
            ? `<button id="btnDial" class="btn-primary">📞 拨打下一批用户电话（${S.callStep + 1} / 3）</button>`
            : `<button id="btnCallDone" class="btn-primary">整理外呼笔记，走出电话间 →</button>`
          }
        </div>
      `;
      drawScene({
        badge: "2026年7月 · 实习第 1 周 · 下午 14:30",
        title: "在电话间打完 100 通用户外呼",
        narration: "新版本改动需要通知一批老用户，顺便打听他们为什么不爱点「心跳搭子」。",
        customHTML
      });
      if (document.getElementById("btnDial")) {
        document.getElementById("btnDial").addEventListener("click", () => {
          S.callStep += 1;
          if (S.callStep === 1) { S.stats.energy = clamp(S.stats.energy - 4); S.stats.mood = clamp(S.stats.mood - 2); beep(420, 0.08); }
          if (S.callStep === 2) { S.stats.energy = clamp(S.stats.energy - 5); S.stats.skill = clamp(S.stats.skill + 3); beep(560, 0.09); }
          if (S.callStep === 3) { S.stats.mood = clamp(S.stats.mood + 6); unlockAch("人生第一声“经理”"); }
          render();
        });
      }
      if (document.getElementById("btnCallDone")) {
        document.getElementById("btnCallDone").addEventListener("click", () => {
          S.step = "w1_research"; S.progIdx = 1; S.dateLabel = "2026年7月10日 · 实习第2周"; S.freePoint = 1;
          setPeriod("morning", "☀️ 10:00 上班时间到 · 进入第 2 周正式调研");
          beep(640, 0.1); render();
        });
      }
      return;
    }

    /* W2: RESEARCH & CLUE */
    if (S.step === "w1_research") {
      drawScene({
        badge: "实习第 2 周 · 上午 10:30",
        title: "明天例会就要汇报，时间紧先找谁聊？",
        avatar: IMG.mentor,
        speaker: "产品导师 · 陈总",
        quote: "明天例会要给 +1 和 +2 讲清楚用户为什么不点心跳搭子，时间不够全做，你打算先从哪块下手？",
        choices: [
          { l: "找一直在用的老用户聊聊，看他们喜欢什么", fn: () => applyAndFeedback({ skill: 4, energy: -6 }, "老用户聊得很开心，但你心里清楚：还没听到那些不用的人怎么想。", () => { S.step = "w1_clue"; setPeriod("afternoon"); }) },
          { l: "继续打电话找已经不玩了的用户问原因", fn: () => applyAndFeedback({ skill: 7, energy: -14, mood: -3 }, "打了一晚上手都酸了，但真的问出了两个关键槽点！", () => { S.step = "w1_clue"; setPeriod("afternoon"); }) },
          { l: "找运营帮忙发个投票，先看大家选什么", fn: () => applyAndFeedback({ trust: 4, energy: -4, influence: -2 }, "速度很快，但后台只有投票比例，看不出大家背后的真实想法。", () => { S.step = "w1_clue"; setPeriod("afternoon"); }) }
        ]
      });
      return;
    }

    if (S.step === "w1_clue") {
      drawScene({
        badge: "实习第 2 周 · 下午 15:00",
        title: "三条线索摆在桌上，哪个才是真问题？",
        avatar: IMG.mentor,
        speaker: "产品导师 · 陈总",
        quote: "刚整理的调研笔记都在这了。明天汇报只能先解决一个核心卡点，你觉得真正卡住用户的是哪条？",
        choices: [
          { l: "有人在问卷里写“希望搭子皮肤更好看”", fn: () => applyAndFeedback({ product: 2 }, "例会上 +2 反问你：“换了皮肤大家就会天天点进去吗？”场面有点尴尬。", () => toW3Prd()) },
          { l: "后台显示 78% 发完视频直接关聊天，搭子全程没反应", fn: () => { unlockAch("真痛点猎手"); applyAndFeedback({ product: 7, skill: 3 }, "一针见血！不是不好看，而是搭子和发视频聊天完全脱节了。", () => toW3Prd()); } },
          { l: "有 2 个人吐槽入口图标颜色太素了", fn: () => applyAndFeedback({ energy: -3 }, "样本太小，汇报时被追问得有点招架不住。", () => toW3Prd()) }
        ]
      });
      return;
    }

    /* W3: 5 HOURS LEFT BEFORE RELEASE (Plain Language!) */
    if (S.step === "w3_prd") {
      const used = S.selFeats.reduce((s, id) => s + FEATURES.find((f) => f.id === id).hours, 0);
      const over = used > 5;
      let slots = "";
      for (let i = 0; i < 5; i++) slots += `<div class="slot-cell ${i < used ? (over ? "over" : "filled") : ""}">${i + 1}h</div>`;
      const customHTML = !S.pendingFb ? `
        <div style="font-size:13px;font-weight:700;color:${over ? "#dc2626" : "#4f46e5"};">老周离封版只剩 5 小时开发时间（当前已排：${used} / 5 小时）</div>
        <div class="slot-bar">${slots}</div>
        <div class="feat-grid">
          ${FEATURES.map((f) => {
            const sel = S.selFeats.includes(f.id);
            return `<button class="feat-card ${sel ? "sel" : ""}" data-feat="${f.id}">
              <div style="font-size:13.5px;font-weight:700;">${f.name}</div>
              <div style="font-size:11.5px;color:#4f46e5;font-weight:700;margin:2px 0;">需 ${f.hours} 小时 ${sel ? "· 本期上线" : ""}</div>
              <div style="font-size:12px;color:var(--ink-2);">${f.desc}</div>
            </button>`;
          }).join("")}
        </div>
        <button id="btnPrdSubmit" class="btn-primary" ${(over || used === 0) ? "disabled" : ""}>${over ? "超出 5 小时了！老周拒绝接单，请砍掉一项" : "确认本期开发清单 →"}</button>
      ` : "";

      drawScene({
        badge: "实习第 4 周 · 12:30 午休（左侧休息区已开放午睡！）",
        title: "离封版只剩 5 小时，必须亲手砍需求",
        avatar: IMG.dev,
        speaker: "研发 · 老周",
        quote: "我手头还有别的活，这期留给心跳搭子最多就 5 小时开发时间，你把最想先上的勾出来，超了我真做不完。",
        customHTML
      });

      if (!S.pendingFb) {
        card.querySelectorAll("[data-feat]").forEach((b) => b.addEventListener("click", () => {
          beep(520, 0.06);
          const id = b.getAttribute("data-feat");
          S.selFeats = S.selFeats.includes(id) ? S.selFeats.filter((x) => x !== id) : [...S.selFeats, id];
          render();
        }));
        document.getElementById("btnPrdSubmit").addEventListener("click", () => {
          applyAndFeedback({ skill: 4, product: 4, energy: -6 }, "你干脆地砍掉了塞不下的需求，老周满意地接下了这版文档。", () => {
            S.step = "w3_reminder"; setPeriod("afternoon");
          });
        });
      }
      return;
    }

    if (S.step === "w3_reminder") {
      drawScene({
        badge: "实习第 4 周 · 下午 15:00",
        title: "「提醒对方回复」怎么才不讨人嫌？",
        avatar: IMG.mentor,
        speaker: "产品导师 · 陈总",
        quote: "有人说“终于有人帮我催他了”，也有人烦“我上个班没回消息，连宠物都来催我”。这个功能你怎么定？",
        choices: [
          { l: "两个人都自己打开这个开关后，才发提醒", fn: () => { S.reminderChoice = "both"; applyAndFeedback({ product: 4, skill: 3, energy: -10, influence: -2 }, "虽然多做了一套设置，但守住了不打扰用户的底线。", () => toW6Battle()); } },
          { l: "不发消息，只让搭子在聊天框里表现得有点无聊", fn: () => { S.reminderChoice = "bored"; applyAndFeedback({ trust: 4, energy: -3, influence: -3 }, "研发省事了，但你隐约觉得它翻白眼的样子可能有点阴阳怪气。", () => toW6Battle()); } },
          { l: "让发消息的人手动戳一下，每天最多戳一次", fn: () => { S.reminderChoice = "poke"; applyAndFeedback({ influence: 4, energy: -6, product: -3 }, "克制又有玩梗空间，+1 在群里给这个点子点了个赞。", () => toW6Battle()); } }
        ]
      });
      return;
    }

    /* W6: ENHANCED DEV BATTLE (2 BUGS + ANIMATED HEART MASCOT + TYPING COMMUNICATION) */
    if (S.step === "w6_battle") {
      const foundCount = (S.bugsFound.mascot ? 1 : 0) + (S.bugsFound.copy ? 1 : 0);
      const customHTML = !S.pendingFb ? `
        <div style="font-size:12.5px;font-weight:700;color:#4f46e5;margin-bottom:6px;">
          验收挑刺（已找出 ${foundCount} / 2 处问题）：在下方手机演示里点出不合理的地方
        </div>
        <div class="battle-phone">
          <div style="display:flex;flex-direction:column;gap:7px;">
            <div id="bugCopy" class="bug-hotspot ${S.bugsFound.copy ? "found" : ""}" style="position:relative;font-size:12px;background:#fff;border:1px solid #e2e8f0;padding:8px 10px;border-radius:10px;align-self:flex-start;max-width:86%;overflow:hidden;">
              ${S.bugsFound.copy
                ? `<span style="color:#b91c1c;font-weight:700;">✓ 已标出：搭子挂件图层错位盖住了聊天内容</span>`
                : `<span style="position:absolute;left:22px;top:4px;background:#6366f1;color:#fff;font-size:11px;font-weight:800;padding:4px 10px;border-radius:8px;box-shadow:0 3px 8px rgba(99,102,241,0.35);z-index:2;">心跳搭子 Lv.2</span><span>好友：哈哈哈哈这条视频笑死我了，你也快看</span>`
              }
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <div style="flex:1;height:30px;border-radius:99px;background:#fff;border:1px solid #cbd5e1;font-size:11.5px;color:#94a3b8;display:flex;align-items:center;padding:0 12px;">发消息给好友...</div>
            <div style="padding:6px 13px;border-radius:99px;background:#3b82f6;color:#fff;font-size:11.5px;font-weight:700;">发送</div>
          </div>
          <div id="bugMascot" class="mascot-wrap ${S.bugsFound.mascot ? "found" : ""}" title="点击指出挡住按钮的心跳搭子">
            ${HEART_MASCOT_SVG}
          </div>
        </div>
        ${foundCount === 2 && !S.devBattleDone ? `
          <div style="font-size:12.5px;font-weight:700;color:var(--ink);margin-bottom:6px;">两处问题都找到了！直接打字跟老周提修改意见（注意语气哦）：</div>
          <div class="battle-reply-box">
            <input id="devMsgInp" class="battle-input" placeholder="输入你想对老周说的话…" />
            <button id="btnSendDev" class="btn-primary" style="width:auto;padding:10px 18px;">发送给老周</button>
          </div>
        ` : ""}
        ${S.devChatReply ? `<div class="msg-bubble feishu" style="margin-bottom:12px;"><strong>研发 · 老周回复：</strong>${S.devChatReply}</div>` : ""}
      ` : "";

      drawScene({
        badge: "实习第 6 周 · 下午 15:30 · 研发验收",
        title: "“确实很活，活得我消息都发不出去了”",
        avatar: IMG.dev,
        speaker: "研发 · 老周",
        quote: S.devBattleDone ? "图层错位和按钮位置我今晚能修，但三种状态全重做后天绝对上不了线，你拍个板吧。" : "你要让搭子“活一点”，我照着做完了，你在下面手机里点点看？",
        customHTML,
        choices: S.devBattleDone ? [
          { l: "这次先只上一种状态按时发版，不临时加活", fn: () => { S.battleChoice = "single"; addFlag("研发信用"); addTag("研发信赖"); unlockAch("研发好兄弟"); applyAndFeedback({ trust: 5, mood: -4, influence: -3 }, "老周松了口气，说下次排期一定提前帮你看。", () => toW9Release()); } },
          { l: "去找运营商量延期几天，把三种状态一起做好", fn: () => { S.battleChoice = "delay"; applyAndFeedback({ skill: 4, energy: -12, trust: -3, product: 4 }, "磨了一晚上终于争取到延期，完整版顺利提测。", () => toW9Release()); } },
          { l: "先找一小部分用户试用，同时继续修状态", fn: () => { S.battleChoice = "gray"; applyAndFeedback({ skill: 6, energy: -10, trust: -4, product: 3 }, "边灰度边修很耗精力，但第一时间拿到了真实反馈。", () => toW9Release()); } }
        ] : []
      });

      if (!S.pendingFb) {
        if (document.getElementById("bugMascot")) {
          document.getElementById("bugMascot").addEventListener("click", () => {
            if (S.bugsFound.mascot) return;
            S.bugsFound.mascot = true; beep(700, 0.1); toast("标出问题 1：心跳搭子乱蹦挡住了发送按钮！"); render();
          });
        }
        if (document.getElementById("bugCopy")) {
          document.getElementById("bugCopy").addEventListener("click", () => {
            if (S.bugsFound.copy) return;
            S.bugsFound.copy = true; beep(700, 0.1); toast("标出问题 2：搭子挂件图层错位，把好友聊天内容盖住了！"); render();
          });
        }
        if (document.getElementById("btnSendDev")) {
          document.getElementById("btnSendDev").addEventListener("click", () => {
            const raw = (document.getElementById("devMsgInp").value || "").trim();
            if (!raw) { toast("先打一句给老周的话再发吧！"); return; }
            if (/垃圾|什么鬼|丑|滚|不会做|傻/.test(raw)) {
              S.stats.trust = clamp(S.stats.trust - 6);
              S.devChatReply = "“我加班给你赶出来的，你张口就喷？行，排期自己找老板要吧。”（团队信任 -6）";
            } else if (/丑萌|直接上|有梗/.test(raw)) {
              S.stats.trust = clamp(S.stats.trust + 4);
              S.devChatReply = "“哈哈哈哈你眼光真毒！那我把挡按钮的位置微调一下，文案改柔和，直接准备发？”（团队信任 +4）";
            } else if (/按钮|挡|位置|错位|盖住|图层|辛苦|谢谢/.test(raw)) {
              S.stats.trust = clamp(S.stats.trust + 3);
              S.devChatReply = "“懂了，说得挺清楚！图层错位和按钮位置我今晚就能修，不过三种状态重做后天真来不及。”（团队信任 +3）";
            } else {
              S.devChatReply = "“你这说得太笼统了，到底改位置还是改文案？不过不管怎么改，三种状态后天肯定来不及。”";
            }
            S.devBattleDone = true; beep(620, 0.1); render();
          });
        }
      }
      return;
    }

    /* W9: 1% GRAYSCALE RELEASE */
    if (S.step === "w9_release") {
      const comp = S.reminderChoice === "bored" ? "搭子不回消息时翻白眼好阴阳怪气，在哪里关？" : S.reminderChoice === "poke" ? "每天限戳一次太少了哈哈哈，不过对象确实秒回了。" : "双方都开了提醒才弹，挺克制不烦人。";
      const xhs = S.battleChoice === "single" ? "小红书素人帖（14 赞）：新出的心跳搭子怎么只有一种表情哈哈，但戳一戳还挺好玩。" : "小红书素人帖（28 赞）：救命，和闺蜜狂发视频时角落小搭子手舞足蹈，好可爱！";
      drawScene({
        badge: "实习第 9 周 · 19:30 加班复盘（已切入夜间模式）",
        title: "1% 小流量灰度数据出来了",
        customHTML: `
          <div style="display:flex;flex-direction:column;gap:11px;margin-bottom:18px;">
            <div style="padding:16px 18px;border-radius:15px;background:linear-gradient(135deg, rgba(59,130,246,0.16), rgba(99,102,241,0.12));border:1px solid rgba(99,102,241,0.35);">
              <div style="display:flex;align-items:baseline;justify-content:space-between;margin-bottom:6px;">
                <span style="font-size:24px;font-weight:900;color:#60a5fa;">次日留存 ${S.battleChoice === "single" ? "+0.3%" : "+0.6%"}</span>
                <span style="font-size:11px;color:var(--ink-3);">1% 灰度实验 · 张总监批注</span>
              </div>
              <div style="font-size:14.5px;font-weight:600;line-height:1.55;">方向对了，数据稳步正向，下个月好好准备转正答辩。</div>
            </div>
            <div style="padding:15px 18px;border-radius:15px;background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.32);">
              <div style="font-size:15.5px;font-weight:700;line-height:1.55;margin-bottom:5px;">${comp}</div>
              <div style="font-size:11px;color:var(--ink-3);">来自运营转发的真实用户反馈</div>
            </div>
            <div style="padding:15px 18px;border-radius:15px;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.32);">
              <div style="font-size:15.5px;font-weight:700;line-height:1.55;margin-bottom:5px;">${xhs}</div>
              <div style="font-size:11px;color:var(--ink-3);">深夜刷小红书搜到的素人帖</div>
            </div>
          </div>
          <button id="btnGoDefDirect" class="btn-primary">整理复盘材料，迎接转正答辩 →</button>
        `
      });
      document.getElementById("btnGoDefDirect").addEventListener("click", () => {
        S.step = "w12_def"; S.progIdx = 4; S.dateLabel = "2026年9月 · 实习第12周"; S.dayPeriod = "overtime";
        pushFeishu("产品导师 · 陈总", "季度汇总我先发给张总监了，明天答辩加油。", "20:15");
        beep(620, 0.1); render();
      });
      return;
    }

    /* W12: DEFENSE */
    if (S.step === "w12_def") {
      drawScene({
        badge: "实习第 12 周 · 转正答辩前夜",
        title: "你的名字只在汇报文档的附件里",
        avatar: IMG.mentor,
        speaker: "飞鼠文档冲突",
        quote: "你点开导师发给总监的季度汇总，发现你做的心跳搭子迭代全写成了“在其带领下完成”，明天就要答辩了。",
        narration: S.flags.includes("缩HC传闻") ? "你突然想起茶水间听到的今年缩 HC 风声，明天答辩容不得半点闪失。" : "明天上午就要站上答辩台，你打算怎么处理？",
        choices: [
          { l: "提前找导师聊聊，希望他明天帮忙补充你的具体贡献", fn: () => applyAndFeedback({ trust: 4, energy: -5, mood: -3 }, "导师说“没注意排版”，答辩现场主动替你补了一句关键肯定。", () => finishInternDefense()) },
          { l: "述职里自己讲清楚负责的部分，把 PRD 和记录准备好", fn: () => applyAndFeedback({ influence: 5, energy: -9, trust: -3 }, "现场你用详实数据讲得滴水不漏，评委频频点头。", () => finishInternDefense()) },
          { l: "请研发老周和设计同学写几句协作评价贴进答辩稿", fn: () => applyAndFeedback({ product: 4, energy: -7, trust: -2 }, "老周二话不说写了段硬核好评，分量十足。", () => finishInternDefense()) }
        ]
      });
      return;
    }

    /* P1 → 20 YEARS */
    if (S.step === "p1_salary") {
      drawScene({
        badge: "2027年7月 · 正式入职第 1 年",
        title: "签三方协议与谈薪",
        narration: "毕业季结束，你正式回到心脏跳动报到。HR 给出了标准校招薪资，你打算：",
        choices: [
          { l: "直接接受标准薪资，稳稳入职", fn: () => { settlePeriodIncome("P1 第 1–2 年收支结算", 480000, 260000, "标准薪资 · 扣一线租房与日常"); applyAndFeedback({ mood: 3 }, "顺利签下三方！扣除两年租房和日常开销后净攒下 ¥220,000，点击左栏银行卡可查明账。", () => { S.step = "p1_pick"; S.progIdx = 1; }); } },
          { l: "拿着转正答辩成绩尝试谈薪", fn: () => {
            if (S.stats.influence >= 50) { settlePeriodIncome("P1 第 1–2 年收支结算", 540000, 260000, "谈薪成功 · 扣一线租房与日常"); applyAndFeedback({ mood: 4 }, "谈薪成功！扣除两年租房和日常开销后净攒下 ¥280,000，点击左栏银行卡可查明账。", () => { S.step = "p1_pick"; S.progIdx = 1; }); }
            else { settlePeriodIncome("P1 第 1–2 年收支结算", 480000, 260000, "标准薪资 · 扣一线租房与日常"); applyAndFeedback({ influence: -4 }, "HR 说今年预算紧，维持标准薪资。扣除两年租房和日常开销后净攒下 ¥220,000。", () => { S.step = "p1_pick"; S.progIdx = 1; }); }
          }}
        ]
      });
      return;
    }

    if (S.step === "p1_pick") {
      const remain = P1_SCENES.filter((p) => !S.p1Done.includes(p.id));
      drawScene({
        badge: `${S.dateLabel} · 独立项目 ${S.p1Done.length + 1} / 2`,
        title: "让「心跳搭子」走出双人私信",
        narration: "你现在是独当一面的正式 PM 了，选一个新场景先推进：",
        choices: remain.map((p) => ({ l: p.name, fn: () => { S.curP1 = p; S.step = "p1_run"; render(); } }))
      });
      return;
    }

    if (S.step === "p1_run") {
      const p = S.curP1;
      drawScene({
        badge: `${S.dateLabel} · ${p.name}`,
        title: p.name,
        avatar: IMG.dev,
        speaker: "项目评审现场",
        quote: p.q,
        narration: S.flags.includes("研发信用") ? "老周记得你实习时不乱加需求，这次主动帮你多挤出了开发时间！" : "",
        choices: p.opts.map((o) => ({
          l: o.l,
          fn: () => applyAndFeedback(o.d, o.fb, () => {
            S.p1Done.push(p.id);
            if (S.p1Done.length === 1) {
              S.step = "p1_date"; S.progIdx = 2; S.dateLabel = "2028年3月 · 第2年"; S.freePoint = 1; setPeriod("overtime");
              pushWechat("w_date", "对象", "已经因为加班改了两次约会了，今晚七点你到底来不来？", ["马上交接完就赶过去！", "对不起临时评审，改天补偿"], "18:55");
            } else { toP2Intern(); }
          })
        }))
      });
      return;
    }

    if (S.step === "p1_date") {
      drawScene({
        badge: "2028年3月 · 18:55 临下班",
        title: "改期两次的约会 vs 突发评审会",
        narration: "今晚答应对象一定到，但临下班突然被拉进评审，明天必须定方案：",
        choices: [
          { l: "先参加前半场交接好问题，到点走", fn: () => applyAndFeedback({ mood: 6, energy: -5, trust: -3 }, "准时赶上了晚餐，后半场托同事帮忙顶了一下。", () => toSecondP1()) },
          { l: "找熟悉项目的同事替你讲，自己留空接电话", fn: () => applyAndFeedback({ mood: 8, trust: -5, influence: -3 }, "欠了同事一次人情，这次没能在领导面前露脸。", () => toSecondP1()) },
          { l: "留下来开完会，跟对象商量一个真能做到的补偿", fn: () => { addFlag("约会爽约"); applyAndFeedback({ product: 5, energy: -12, mood: -8 }, "方案顺利拍板，但电话那头沉默了很久。", () => toSecondP1()); } }
        ]
      });
      return;
    }

    if (S.step === "p2_intern") {
      drawScene({
        badge: "2030年4月 · 第 4 年（P2 资深 PM）",
        title: "你带的实习生，转正名额突然取消了",
        avatar: IMG.dev,
        speaker: "带教抉择",
        quote: "之前答应过他有转正名额，今天突然被通知取消。他手里还有别家 Offer 三天后截止，你怎么办？",
        choices: [
          { l: "现在就坦诚告诉他，并花两天帮他问其他组", fn: () => { addFlag("实习生情谊"); unlockAch("良师益友"); applyAndFeedback({ trust: 7, mood: 3, energy: -14, influence: -3 }, "他非常感激你的坦诚，临走说以后有需要随时叫他。", () => toP3Lead()); } },
          { l: "告诉他情况，商量先做完这段项目边找工作", fn: () => applyAndFeedback({ product: 3, energy: -6, trust: -3 }, "项目进度保住了，但你们之间少了几分热络。", () => toP3Lead()) }
        ]
      });
      return;
    }

    if (S.step === "p3_lead") {
      drawScene({
        badge: "2034年8月 · 第 8 年（P3 组长）",
        title: "选核心负责人 & 评审会旧敌发难",
        avatar: IMG.mentor,
        speaker: "跨组评审现场",
        quote: "核心项目只能选一个负责人，同时当年和你竞聘的对手公开质疑你项目收益虚高。",
        choices: [
          { l: "让做得快的人负责，自己当场甩详实数据硬刚对手", fn: () => applyAndFeedback({ product: 5, influence: 5, energy: -12, trust: -4 }, "你在评审会镇住了全场，但组里有人觉得快手太难配合。", () => { S.step = "p3_kpi"; S.progIdx = 2; S.dateLabel = "2036年3月 · 第10年"; }) },
          { l: "让一直兜底的老同事试试，会前提前找大老板对齐口径", fn: () => applyAndFeedback({ trust: 6, influence: 4, energy: -10, product: -3 }, "老同事第一次带大项目略慢，但团队凝聚力空前高涨。", () => { S.step = "p3_kpi"; S.progIdx = 2; S.dateLabel = "2036年3月 · 第10年"; }) }
        ]
      });
      return;
    }

    if (S.step === "p3_kpi") {
      drawScene({
        badge: "2036年3月 · 司龄 10 周年",
        title: "上级要求强行加变现弹窗",
        avatar: IMG.dev,
        speaker: "架构师 · 老周",
        quote: "老板要求心跳搭子强行加广告弹窗冲季度营收，全组研发都在骂娘，你扛还是推？",
        choices: [
          { l: "硬推上线保季度绩效和年终奖", fn: () => applyAndFeedback({ influence: 6, money: 80000, trust: -8, product: -6 }, "季度营收达标了，但研发群安静了好几天。", () => toP4Sunset()) },
          { l: "先小流量测试，拿差数据去劝退老板", fn: () => applyAndFeedback({ skill: 6, trust: 5, energy: -12, influence: -4 }, "用实打实的留存跌幅说服了老板撤回弹窗，全组对你服气。", () => toP4Sunset()) },
          { l: "自己熬夜拆出一个低打扰的折中方案", fn: () => applyAndFeedback({ product: 3, trust: 3, energy: -16, mood: -5 }, "两边都勉强交代过去，代价是你又多了一圈黑眼圈。", () => toP4Sunset()) }
        ]
      });
      return;
    }

    if (S.step === "p4_sunset") {
      drawScene({
        badge: "2040年10月 · 第 14 年（P4 部门负责人）",
        title: "要不要关掉当年亲手做的功能？",
        avatar: IMG.dev,
        speaker: "技术专家 · 老周",
        quote: "当年你争了两周才上线的心跳搭子老相册，还有一批老用户在用，但维护太耗人。现在真关啊？",
        choices: [
          { l: "先留着能用就行，后面不再加新东西", fn: () => applyAndFeedback({ mood: 4, influence: -6, energy: -5 }, "保住了老用户的一块自留地，但新项目排期又紧了一点。", () => toY20Winter()) },
          { l: "给老用户充足时间导出回忆，再体面下线", fn: () => applyAndFeedback({ influence: 6, product: 3, energy: -14, mood: -4 }, "评论区满是不舍，但大家感谢你给了导出相册的体面。", () => toY20Winter()) },
          { l: "把用得最多的部分留下，重做轻量版", fn: () => applyAndFeedback({ skill: 6, energy: -16, influence: -3 }, "花了一番力气重构，既留住了初心也省下了维护成本。", () => toY20Winter()) }
        ]
      });
      return;
    }

    if (S.step === "y20_winter") {
      drawScene({
        badge: "2045年11月 · 第 19 年（事业群负责人）",
        title: "大厂寒冬与战略收缩",
        avatar: IMG.mentor,
        speaker: "集团战略会",
        quote: "行业周期下行，集团要求交出 10% 团队优化名额，或砍掉脉冲实验室的 AI 创新线。",
        choices: [
          { l: "保核心老部下，砍短期不赚钱的创新线", fn: () => applyAndFeedback({ trust: 6, product: -4, influence: -3 }, "保住了跟你打拼多年的班底，但放弃了下一代新船票。", () => { S.step = "y20_final"; S.dateLabel = "2046年7月 · 第20年"; }) },
          { l: "按绩效末位优化保大盘，顶住所有骂名", fn: () => applyAndFeedback({ influence: 7, money: 150000, trust: -8, mood: -6 }, "保住了集团财报和创新线，但签字那一晚你彻夜未眠。", () => { S.step = "y20_final"; S.dateLabel = "2046年7月 · 第20年"; }) }
        ]
      });
      return;
    }

    if (S.step === "y20_final") {
      drawScene({
        badge: "2046年7月 · 司龄 20 周年",
        title: "20 年大厂生涯，你的下一站是？",
        narration: "二十年弹指一挥间。桌上摆着初代「心跳搭子」手办与 20 周年司龄徽章，接下来你怎么选？",
        choices: [
          { l: "继续赚钱，再拼 20 年", fn: () => finish20Years("grind") },
          { l: "财富自由，躺平过 WLB 生活", fn: () => finish20Years("retire") },
          { l: "带着人脉与资源，自己出来创业", fn: () => finish20Years("startup") }
        ]
      });
      return;
    }

    if (S.step === "ending") {
      const pCode = (S.stats.product >= 60 ? "P" : "O") + (S.stats.trust >= 60 ? "R" : "C") + (S.stats.skill >= 60 ? "A" : "E") + (S.stats.influence >= 60 ? "L" : "S");
      const endStats = [
        ["精力", S.stats.energy, "#10b981"],
        ["心态", S.stats.mood, "#ff5b7f"],
        ["产品表现", S.stats.product, "#f59e0b"],
        ["专业能力", S.stats.skill, "#3b82f6"],
        ["团队信任", S.stats.trust, "#6366f1"],
        ["话语权", S.stats.influence, "#8b5cf6"]
      ];
      const memories = [...S.achievements.map((a) => "🏆 " + a), ...S.flags.map((f) => "🔖 " + f)];
      card.innerHTML = `
        <div class="persona-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-size:11px;font-weight:700;letter-spacing:0.14em;opacity:0.88;">HEARTBEAT · 产品经理生涯结业卡</span>
            <span style="font-size:11.5px;font-weight:700;padding:3px 10px;border-radius:999px;background:rgba(255,255,255,0.22);">${S.name} · ${S.role} · ${S.tenure}</span>
          </div>
          <div style="font-size:28px;font-weight:900;margin:10px 0 6px;letter-spacing:-0.01em;">${pCode} · ${S.ending.title}</div>
          <div style="font-size:14px;opacity:0.96;line-height:1.65;">${S.ending.body}</div>
        </div>

        <div class="end-kpi-grid">
          <div class="end-kpi">
            <div class="end-kpi-lbl">💰 最终银行卡余额</div>
            <div class="end-kpi-val" style="color:#b45309;">${fmtMoney(S.money)}</div>
          </div>
          <div class="end-kpi">
            <div class="end-kpi-lbl">🚀 独立负责场景</div>
            <div class="end-kpi-val" style="color:#4f46e5;">${S.p1Done.length} 个核心业务</div>
          </div>
          <div class="end-kpi">
            <div class="end-kpi-lbl">🏆 解锁职场成就</div>
            <div class="end-kpi-val" style="color:#059669;">${S.achievements.length} / ${TOTAL_ACH}</div>
          </div>
        </div>

        <div class="end-stat-grid">
          ${endStats.map(([n, v, c]) => `
            <div class="end-stat-item">
              <div class="stat-top" style="margin-bottom:5px;"><span>${n}</span><strong>${v} / 100</strong></div>
              <div class="stat-bar"><div class="stat-fill" style="width:${v}%;background:${c};"></div></div>
            </div>
          `).join("")}
        </div>

        <div class="end-tags-box">
          <div style="font-size:12px;font-weight:700;color:var(--ink-2);margin-bottom:8px;">你的专属大厂记忆印记</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            ${memories.length
              ? memories.map((m) => `<span style="font-size:12px;font-weight:600;padding:4px 10px;border-radius:999px;background:#fff;border:1px solid var(--border);color:var(--ink);">${m}</span>`).join("")
              : `<span style="font-size:12.5px;color:var(--ink-3);">平平淡淡才是真，下局试试多逛茶水间或解锁隐藏伏笔！</span>`
            }
          </div>
        </div>

        <div class="end-actions">
          <button id="btnShareRes" class="btn-ghost" style="padding:12px 16px;font-size:14px;">📋 复制战绩发给朋友</button>
          <button id="btnReplay" class="btn-primary">🔄 再开一局体验不同人生</button>
        </div>
      `;
      document.getElementById("btnShareRes").addEventListener("click", () => {
        const shareTxt = `我在《心脏跳动·产品经理模拟器》里达成结局【${pCode} · ${S.ending.title}】！最终职级：${S.role}（${S.tenure}），银行卡余额 ${fmtMoney(S.money)}，解锁 ${S.achievements.length}/${TOTAL_ACH} 项成就。`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(shareTxt).then(() => toast("已复制战绩文案，快去发给朋友晒一晒！")).catch(() => fallbackCopy(shareTxt));
        } else {
          fallbackCopy(shareTxt);
        }
      });
      document.getElementById("btnReplay").addEventListener("click", () => { S = initState(); render(); });
    }
  }

  function goAfterInterview() {
    if (S.ivFails >= 2) {
      S.layout = 1; S.step = "iv_fail"; S.dateLabel = "2026年6月22日";
      return;
    }
    S.layout = 1; S.step = "onboard_1"; S.dateLabel = "2026年7月1日 09:50";
  }

  function toW3Prd() {
    S.step = "w3_prd"; S.progIdx = 2; S.dateLabel = "2026年7月24日 · 实习第4周"; S.freePoint = 1; setPeriod("lunch");
    pushFeishu("研发 · 老周", "离封版只剩 5 小时开发时间，把本期要上的功能定好发我。", "12:18");
    toast("⏰ 12:00 午休时间到了，左侧休息区已开放午睡！");
  }
  function toW6Battle() {
    S.step = "w6_battle"; S.progIdx = 3; S.dateLabel = "2026年8月12日 · 实习第6周"; setPeriod("afternoon");
    S.bugsFound = { mascot: false, copy: false }; S.devChatReply = ""; S.devBattleDone = false;
    pushFeishu("研发 · 老周", "提测包好了！你要的“活一点”我做出来了，快验收。", "15:10");
  }
  function toW9Release() {
    S.step = "w9_release"; S.progIdx = 3; S.dateLabel = "2026年8月28日 · 实习第9周"; S.freePoint = 1; setPeriod("overtime");
    pushFeishu("运营 · 小王", "1% 灰度刚放出去，客诉群已经来了真实用户截图！", "19:20");
    pushFeishu("+2 张总监", "周报我看了，下个月转正答辩好好准备。", "19:28");
  }
  function finishInternDefense() {
    const ok = S.stats.product >= 55 && S.stats.skill >= 50;
    if (!ok) {
      S.ending = { title: "奔赴秋招的潜力股", body: `本轮产品表现(${S.stats.product})或专业能力(${S.stats.skill})未达转正线(55/50)。但带着真实大厂项目复盘，你体面奔赴秋招，换个赛道照样发光！` };
      S.layout = 1; S.step = "ending";
      return;
    }
    settlePeriodIncome("暑期实习 3 个月结算", 18000, 10500, "含合租房租与日常吃喝");
    unlockAch("顺利转正 P1"); addTag("正式员工");
    S.step = "p1_salary"; S.role = "P1 产品经理"; S.tenure = "司龄 1 年"; S.tier = "p2";
    S.dateLabel = "2027年7月 · 第1年"; S.dayPeriod = "morning"; S.freePoint = 1;
    S.projectName = "P1 独立负责（连续 2 个场景）";
    S.progSteps = ["签三方谈薪", "独立项目 1", "生活冲突", "独立项目 2", "晋升 P2"];
    S.progIdx = 0;
    pushFeishu("产品导师 · 陈总", "恭喜转正！以后咱们就是平级同事啦。", "10:00");
  }
  function toSecondP1() {
    S.step = "p1_pick"; S.progIdx = 3; S.dateLabel = "2028年6月 · 第2年"; S.freePoint = 1; setPeriod("lunch");
  }
  function toP2Intern() {
    unlockAch("独立 Owner");
    S.step = "p2_intern"; S.role = "P2 资深 PM"; S.tenure = "司龄 4 年"; S.tier = "p2";
    S.dateLabel = "2030年4月 · 第4年"; S.dayPeriod = "morning"; S.freePoint = 1;
    settlePeriodIncome("P2 第 3–4 年收支结算", 750000, 420000, "换整租与社交恋爱开销");
    S.projectName = "管理跃迁 · P2 → 20 年终局";
    S.progSteps = ["带实习生", "P3 组长", "扛商业化", "下线旧功能", "20年终局"];
    S.progIdx = 0;
  }
  function toP3Lead() {
    const manage = S.stats.trust >= 55 && S.stats.influence >= 50;
    S.step = "p3_lead"; S.role = manage ? "P3 社交留存组长" : "P3 资深产品专家(IC)";
    S.tenure = "司龄 8 年"; S.tier = "p3"; S.dateLabel = "2034年8月 · 第8年"; S.progIdx = 1; S.freePoint = 1; setPeriod("lunch");
    settlePeriodIncome("P3 第 5–10 年收支结算", 3200000, 2100000, "含房贷与家庭日常开支");
    pushFeishu("研发 · 老周", "我也升架构师啦！今天评审会隔壁老对手来势汹汹，稳住。", "14:10");
  }
  function toP4Sunset() {
    S.step = "p4_sunset"; S.role = "P4 部门负责人"; S.tenure = "司龄 14 年"; S.tier = "p4";
    S.dateLabel = "2040年10月 · 第14年"; S.dayPeriod = "morning"; S.progIdx = 3; S.freePoint = 1;
    settlePeriodIncome("P4 第 11–19 年收支结算", 6500000, 4200000, "含改善生活与家庭医疗育儿");
  }
  function toY20Winter() {
    unlockAch("20年常青树");
    S.step = "y20_winter"; S.role = "事业群负责人"; S.tenure = "司龄 19 年"; S.tier = "p4";
    S.dateLabel = "2045年11月 · 第19年"; S.dayPeriod = "overtime"; S.progIdx = 4; S.freePoint = 1;
    if (S.flags.includes("实习生情谊")) {
      pushWechat("w_intern", "当年带过的实习生", "师父，我也带团队啦！你要是出来创业随时叫我入伙！", ["哈哈，说不定真有那天！"], "20:30");
    }
  }
  function finish20Years(kind) {
    if (kind === "grind") {
      S.money += 800000; S.stats.influence = clamp(S.stats.influence + 8);
      S.stats.energy = clamp(S.stats.energy - 15); S.stats.mood = clamp(S.stats.mood - 8);
      S.ending = { title: "互联网常青树", body: "你选择继续留在牌桌上，亲手把一代代产品送进亿万人的日常。" };
    } else if (kind === "retire") {
      const ok = S.money >= 3500000;
      S.stats.energy = clamp(S.stats.energy + 15); S.stats.mood = clamp(S.stats.mood + 12);
      S.stats.influence = clamp(S.stats.influence - 10); S.money = Math.max(0, S.money - 150000);
      S.ending = ok
        ? { title: "环球看海的自由人", body: "积蓄充裕，你彻底告别飞鼠红点与周报，开启了松弛浪漫的新人生。" }
        : { title: "半退休独立顾问", body: "虽然离开了大厂，但存款离彻底躺平还差一口气，你偶尔接点产品咨询补贴家用，倒也清闲自在。" };
    } else {
      const ally = S.flags.includes("实习生情谊");
      const ok = S.money >= 2500000 && (S.stats.trust >= 65 || ally);
      S.stats.influence = clamp(S.stats.influence + 10); S.stats.skill = clamp(S.stats.skill + 6);
      S.money = Math.max(0, S.money - 600000); S.stats.energy = clamp(S.stats.energy - 12);
      S.ending = ok
        ? { title: "新一代明星创始人", body: ally ? "当年你坦诚相待的实习生带着成熟团队回来合伙！你们的新产品迅速破圈！" : "凭 20 年攒下的班底与资金，你做出了真正属于自己的爆款。" }
        : { title: "硬核孤勇创业者", body: "启动资金或核心班底略显吃紧，创业初期踩了不少坑，但你无比享受自己拍板的自由。" };
    }
    S.layout = 1; S.step = "ending"; render();
  }

  function openPantry() {
    const pNames = { morning: "10:00 上午（上班）", lunch: "12:00–14:00 午休", afternoon: "14:00 下午（上班）", overtime: "19:30 晚间（下班/加班）" };
    document.getElementById("pantrySub").textContent = `当前：${pNames[S.dayPeriod]} · 本阶段行动点：${S.freePoint} / 1（不同时段开放不同去处）`;
    const list = document.getElementById("pantryList");
    const isLunch = S.dayPeriod === "lunch";
    const isNight = S.dayPeriod === "overtime";
    const acts = [
      {
        avail: isLunch,
        t: "🛌 去休息区午睡（仅 12:00–14:00 午休开放）",
        d: isLunch ? "精力 +20 · 心态 +8（当前已开放）" : "当前非午休时段，暂不可午睡",
        fn: () => {
          S.stats.energy = clamp(S.stats.energy + 20); S.stats.mood = clamp(S.stats.mood + 8);
          toast("午睡 40 分钟，精力 +20 · 心态 +8"); return true;
        }
      },
      {
        avail: true,
        t: "☕ 去茶水间听八卦",
        d: "全天开放 · 精力 -4 · 偶遇同事打听内部风声",
        fn: () => {
          S.stats.energy = clamp(S.stats.energy - 4); addFlag("缩HC传闻");
          pushFeishu("茶水间偶遇", "隔壁组同事压低声音说：听说今年转正 HC 要缩……");
          return true;
        }
      },
      {
        avail: !isNight,
        t: "🧋 去食堂请研发和设计喝奶茶",
        d: !isNight ? "白天开放 · 花费 ¥120 · 团队信任 +8 · 精力 -3" : "食堂和奶茶店已打烊（白天开放）",
        fn: () => {
          recordMoney("请研发和设计喝奶茶", -120, "日常社交"); S.stats.trust = clamp(S.stats.trust + 8); S.stats.energy = clamp(S.stats.energy - 3);
          pushFeishu("研发 · 老周", "谢啦！这杯冰美式救我狗命！");
          return true;
        }
      },
      {
        avail: isNight,
        t: "🌙 下班回家睡满 6 小时（仅 19:30 晚间开放）",
        d: isNight ? "精力直接回满至 100！心态 +10" : "还没到下班时间，晚上 19:30 后可选择回家睡觉",
        fn: () => {
          S.stats.energy = 100; S.stats.mood = clamp(S.stats.mood + 10);
          toast("回家踏实睡满 6 小时，精力已恢复至 100！"); return true;
        }
      },
      {
        avail: isNight,
        t: "💻 今晚熬夜肝复盘方案（仅 19:30 晚间开放）",
        d: isNight ? "专业能力 +5 · 产品表现 +4 · 精力 -15 · 心态 -6" : "仅晚间加班时段可选",
        fn: () => {
          S.stats.skill = clamp(S.stats.skill + 5); S.stats.product = clamp(S.stats.product + 4);
          S.stats.energy = clamp(S.stats.energy - 15); S.stats.mood = clamp(S.stats.mood - 6);
          toast("熬夜肝完方案：专业能力 +5 · 产品表现 +4"); return true;
        }
      },
      {
        avail: isNight,
        t: "🏃 下班去健身房 / 陪对象吃饭（仅晚间开放）",
        d: isNight ? "花费 ¥180 · 精力 +12 · 心态 +12" : "还没下班，晚上 19:30 后开放",
        fn: () => {
          S.stats.energy = clamp(S.stats.energy + 12); S.stats.mood = clamp(S.stats.mood + 12); recordMoney("下班健身 / 陪对象吃饭", -180, "日常放松");
          toast("下班彻底放松了一把，精力 +12 · 心态 +12"); return true;
        }
      }
    ];
    list.innerHTML = acts.map((a, i) => {
      const disabled = S.freePoint <= 0 || !a.avail;
      return `
        <button class="choice-item" data-act="${i}" style="padding:11px 14px;${disabled ? "opacity:0.45;cursor:not-allowed;" : ""}" ${disabled ? "disabled" : ""}>
          <div><div style="font-size:13.5px;font-weight:700;">${a.t}</div><div style="font-size:12px;color:var(--ink-2);margin-top:2px;">${a.d}</div></div>
        </button>
      `;
    }).join("");
    list.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", () => {
      if (S.freePoint <= 0) return;
      const a = acts[Number(b.getAttribute("data-act"))];
      if (!a.avail) return;
      if (a.fn()) { S.freePoint -= 1; document.getElementById("pantryModal").classList.remove("open"); render(); }
    }));
    document.getElementById("pantryModal").classList.add("open");
  }

  document.getElementById("commPopup").addEventListener("click", () => {
    document.getElementById("commPopup").classList.remove("show");
    S.commTab = cpTargetTab;
    if (cpTargetTab === "wechat") S.wechatUnread = false;
    render();
  });
  document.getElementById("btnForceRest").addEventListener("click", () => {
    S.stats.energy = 65;
    S.stats.mood = clamp(S.stats.mood + 8);
    S.stats.influence = clamp(S.stats.influence - 3);
    recordMoney("精力透支强制请病假", -500, "扣除本月全勤奖");
    S.lowEnergyWarned = false;
    document.getElementById("restModal").classList.remove("open");
    toast("已请病假休整：精力回至 65 · 扣全勤奖 ¥500 · 话语权 -3");
    render();
  });
  function openWalletModal() {
    const box = document.getElementById("walletLedger");
    box.innerHTML = S.ledger.map((it) => `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:9px 11px;border-radius:11px;background:var(--surface-soft);border:1px solid var(--border);font-size:12.5px;">
        <div>
          <div style="font-weight:700;">${it.title}</div>
          ${it.note ? `<div style="font-size:11.5px;color:var(--ink-2);margin-top:2px;">${it.note}</div>` : ""}
        </div>
        <strong style="white-space:nowrap;color:${it.delta >= 0 ? "#059669" : "#dc2626"};font-variant-numeric:tabular-nums;">
          ${it.delta >= 0 ? "+¥" + it.delta.toLocaleString() : "-¥" + Math.abs(it.delta).toLocaleString()}
        </strong>
      </div>
    `).join("");
    document.getElementById("walletModal").classList.add("open");
  }
  document.getElementById("closeWallet").addEventListener("click", () => document.getElementById("walletModal").classList.remove("open"));
  document.getElementById("walletModal").addEventListener("click", (e) => { if (e.target.id === "walletModal") e.target.classList.remove("open"); });
  document.getElementById("closePantry").addEventListener("click", () => document.getElementById("pantryModal").classList.remove("open"));
  document.getElementById("closeSig").addEventListener("click", () => document.getElementById("sigModal").classList.remove("open"));
  document.getElementById("closeAch").addEventListener("click", () => document.getElementById("achModal").classList.remove("open"));
  document.getElementById("btnAch").addEventListener("click", () => {
    const b = document.getElementById("achModalBody");
    b.innerHTML = S.achievements.length
      ? S.achievements.map((a) => `<div class="msg-bubble wechat">🏆 ${a}</div>`).join("")
      : `<div style="font-size:13px;color:var(--ink-2);">暂未解锁成就，推进剧情即可点亮！</div>`;
    document.getElementById("achModal").classList.add("open");
  });
  document.getElementById("btnSound").addEventListener("click", (e) => { soundOn = !soundOn; e.target.textContent = soundOn ? "音效：开" : "音效：关"; });
  ["pantryModal", "sigModal", "achModal"].forEach((id) => {
    document.getElementById(id).addEventListener("click", (e) => { if (e.target.id === id) e.target.classList.remove("open"); });
  });

  render();
})();
