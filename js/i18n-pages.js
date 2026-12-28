/* =========================================================================
   Page-Level Bilingual Dictionary (EN default in HTML -> ZH overlay)
   - Zero English duplication: snapshots EN text/HTML from DOM on first pass
   - Covers Home (/), About (/about/), Something (/something/),
     Friends (/friends/), Archives (/archives/), and Search (/search/)
   ========================================================================= */
(function () {
  "use strict";

  var ZH_TEXT = {
    /* Hero */
    "profile.topic.analysis": "密码分析",
    "profile.topic.lattice": "格密码",
    "profile.topic.ai": "AI × 密码学",
    "profile.topic.author": "赛事命题",
    "profile.papers": "学术论文",
    "profile.posts": "精选文章",
    "profile.crystal.name": "A₃* · Voronoi 胞腔",
    "profile.photo": "查看照片",
    "profile.pause": "暂停动画",
    "profile.play": "播放动画",
    "hero.edu.phd.role": "博士在读",
    "hero.edu.beng.role": "工学学士",
    "hero.edu.beng.school": "西安电子科技大学",
    "hero.link.challenges": "自命赛题库",
    "hero.portrait.loc": "迪拜 · 2026",
    "hero.portrait.xray": "查看晶体",

    /* Hero Prestige Reel */
    "reel.ctftime.rank": "世界第一",
    "reel.dc32.rank": "全球第四",
    "reel.champ": "冠军",
    "reel.dc31.rank": "全球第七",
    "reel.jingqi.name": "京麒CTF 2025",
    "reel.ccdr.name": "《中国密码学发展报告》",
    "reel.ciscn.rank": "全国第一",
    "reel.qwbpqc.name": "强网杯抗量子赛",
    "reel.qwbpqc.rank": "亚军",
    "reel.cryptomath.name": "全国高校密码数学挑战赛",
    "reel.cryptomath.rank": "一等奖",

    /* Section 01: AI x Crypto */
    "s1.idx": "01 · MiniMax Cyber Team · 实习经历",
    "s1.title": "AI × 密码学与模型后训练",
    "s1.summary": "实习 · 强化学习后训练、验证器构建与密码分析能力提升 · 2 篇技术报告",
    "s1.cta": "展开报告",
    "s1.tr.head": "技术报告",
    "s1.tr1.venue": "MiniMax 技术报告",
    "s1.tr2.blog": "英文博客 ↗",

    /* Section 02: Competitions */
    "s2.idx": "02 · 竞赛战绩",
    "s2.title": "竞赛荣誉",
    "s2.tab.top": "精选 (5)",
    "s2.tab.feat": "重点 (21)",
    "s2.tab.all": "全部 (32)",
    "s2.tab.crypto": "密码与数学 (6)",
    "s2.tab.ctf": "CTF (26)",
    "s2.summary": "CTFtime 2025 年度世界第一 · 中国战队首次登顶",
    "s2.cta": "展开战绩",
    "s2.col.year": "年份",
    "s2.col.standing": "名次",
    "s2.col.comp": "赛事与战队",
    "s2.col.loc": "地点",

    /* Section 03: Expert Roles */
    "s3.idx": "03 · CTF 社区",
    "s3.title": "职务与命题",
    "s3.tab.top": "核心 (7)",
    "s3.tab.all": "全部 (14)",
    "s3.tab.lead": "领队职务 (5)",
    "s3.tab.author": "命题与裁判 (9)",
    "s3.chals": "自命赛题库",
    "s3.cta": "展开全部 14 项",
    "s3.col.period": "时间",
    "s3.col.role": "角色",
    "s3.col.org": "组织与职责",
    "s3.col.loc": "地点",

    /* Section 04: Publications */
    "s4.idx": "04 · 学术研究",
    "s4.title": "论文与成果",
    "s4.tab.all": "全部 (12)",
    "s4.tab.first": "一作 / 共一 (4)",
    "s4.tab.crypt": "密码分析 (8)",
    "s4.tab.lattice": "格密码 (7)",
    "s4.tab.fhe": "全同态加密 (4)",
    "s4.summary": "12 篇论文 · 4 篇一作/共一 · 5 组交互演示",
    "s4.cta": "展开论文",
    "s4.kicker.overview": "概览",
    "s4.kicker.try": "试一试",
    "s4.mode.p1.0": "正常",
    "s4.mode.p1.1": "故障",
    "s4.mode.p2.0": "顺序",
    "s4.mode.p2.1": "前缀树",
    "s4.mode.p5.0": "1 位（16 层）",
    "s4.mode.p5.1": "2 位（8 层）",
    "s4.mode.a2.0": "未拼接",
    "s4.mode.a2.1": "拼接",
    "s4.fig1": "图 1",
    "s4.p1.try": "点选圆盘中的方格，或从下方选择一个编号。",
    "s4.fig2": "图 2",
    "s4.fig2.name": "格签名",
    "s4.p2.try": "在圆盘内拖动，即可旋转视角。",
    "s4.fig3": "图 3",
    "s4.p3.try": "沿底部时间轴滑动，对比同一时刻两条轨道的进度。",
    "s4.fig4": "图 4",
    "s4.p4.try": "把指针停在哪一行，就能细看那一行的变化。",
    "s4.fig5": "图 5",
    "s4.p5.try": "点上方的标签或直接轻触画面，都能切换视图。",
    "s4.badge.first": "第一作者",
    "s4.badge.cofirst": "共同一作",
    "s4.badge.survey": "第一作者 · 综述",
    "s4.venue.ms": "手稿 · 2026",
    "s4.venue.wp": "在研工作 · 2026",
    "s4.venue.ccdr": "《中国密码学发展报告 2024》",
    "s4.p1.witnesses": "恢复私钥见证 ↗",
    "s4.p4.disclosures": "行业生态评估与修复 (6)",
    "s4.p5.note": "共同第一作者 (*) · CAESAR 竞赛胜出方案",
    "s4.p5.report": "技术报告 ↗",
    "s4.more.head": "更多论文",
    "s4.p6.desc": "2 次幂分圆环上支持一般私钥的摊销 FHEW/TFHE 自举构造。",
    "s4.p8.desc": "保序 BSGS 密钥大幅压缩体积，可直接驻留 GPU 片上 SRAM。",
    "s4.p9.desc": "基于剪枝移位子格，在单台个人电脑上逼近 Boneh-Durfee 界。",
    "s4.p10.desc": "多智能体搜索发现模 8 Walsh 奇偶阻碍，给出 Tokareva 猜想反例。",
    "s4.p11.title": "带提示信息的 LWE 格密码分析（在研工作）",
    "s4.p12.title": "RSA 算法分析进展",
    "s4.p12.desc": "系统梳理故障注入、MEGA 密钥篡改与 CRT-RSA 旁路泄露分析进展。",

    /* Section 05: Playground & Writeups */
    "s5.idx": "05 · 交互实验与文章归档",
    "s5.title": "精选文章与实验室",
    "s5.tab.feat": "精选 (3)",
    "s5.tab.pqc": "格与后量子",
    "s5.tab.annual": "年度总结",
    "s5.tab.all": "全部 (18)",
    "s5.cta": "展开实验与归档",
    "s5.lab.kicker": "交互实验室",
    "s5.lab.title": "Something · 密码学直觉小实验室",

    /* Something (/something/) */
    "sc.kicker": "交互实验室 · 密码学直觉小实验室",
    "sc.title": "Something · 密码学直觉小实验室",
    "sc.sub": "三件 10 秒上手的密码学交互小装置——不用啃证明，亲手拖拽拆解现代密码的代数骨架。",
    "sc.pill.1": "LLL 格基规约",
    "sc.pill.2": "FHE Gadget 控噪",
    "sc.pill.3": "UOV 油醋陷门",
    "sc.e1.idx": "展品 01 · 格几何",
    "sc.e1.title": "为什么「坏基」无法解码，而 LLL 规约不改变格点？",
    "sc.e1.link": "关联研究：Coppersmith & Flatter ↗",
    "sc.e1.cap": "幺模剪切",
    "sc.e1.btn.bad": "生成倾斜坏基",
    "sc.e1.btn.step": "单步 Gauss / LLL",
    "sc.e1.btn.auto": "自动 LLL 规约",
    "sc.e1.m.defect": "正交缺陷 Δ = ",
    "sc.e1.m.angle": "基夹角 θ = ",
    "sc.e1.m.det": "格行列式 det(ℒ) = ",
    "sc.e1.m.detval": "严格不变 (det U = ±1)",
    "sc.e2.idx": "展品 02 · 同态噪声工程",
    "sc.e2.link": "关联文章：KalmarCTF Laconic (0 解) ↗",
    "sc.e2.cap": "Gadget 分解棱镜",
    "sc.e2.bar": "模数 q = 4096 · 正确解密阈值 q/4 = 1024",
    "sc.e2.lbl.c": "乘数标量 c",
    "sc.e2.lbl.b": "Gadget 基数 B",
    "sc.e2.lbl.e": "初始密文误差 |e|",
    "sc.e2.m.ell": "Gadget 维度：",
    "sc.e2.m.naive": "朴素乘法误差 c·|e|：",
    "sc.e2.m.out": "Gadget 误差 Σ|cᵢ||e|：",
    "sc.e3.idx": "展品 03 · 多变量二次签名",
    "sc.e3.title": "多变量公钥密码 UOV 的「油醋分离」极形式透视镜",
    "sc.e3.link": "返回学术论文展厅 ↗",
    "sc.e3.cap": "油醋分离",
    "sc.e3.btn.pub": "公钥矩阵 P = F ∘ T",
    "sc.e3.btn.trap": "还原陷门 (T⁻¹ · M_P · T⁻ᵀ)",
    "sc.e3.btn.seed": "重采样 GF(31) 密钥",
    "sc.e3.m.field": "有限域：",
    "sc.e3.m.fieldval": "𝔽₃₁（v = 6 醋变量，o = 4 油变量）",
    "sc.e3.m.struct": "结构状态：",

    /* Friends (/friends/) */
    "fr.title": "友情链接",
    "fr.h.org": "组织与战队",
    "fr.h.friends": "朋友们",
    "fr.h.other": "更多伙伴",
    "fr.about": "关于本页",
    "fr.visit": "访问",
    "fr.org.lteam": "L-team 是由西安电子科技大学信安协会 XDSEC 领衔的安全战队，创立于 2014 年，成员由协会核心人员组成，以在校本科生为主。",
    "fr.org.xdsec": "西电信息安全协会（XDSEC）是由 08、09 级学长自发组建的学生技术组织，面向全校各年级同学，长期保持自主管理与发展。",
    "fr.org.r3kapig": "r3kapig 是 2018 年由 Eur3kA 与 FlappyPig 联合组建的国际 CTF 战队（CTFtime 2025 世界第一）。",
    "fr.bio.eeee": "男同 V&N Pwn",
    "fr.bio.scr1pt": "HZNU/V&N Misc&病毒分析",
    "fr.bio.ye": "渣男 W&M Web",
    "fr.bio.korey": "想撅e宝的屑korey;V&N Pwn",
    "fr.bio.b3f0re": "dbt的小迷弟;b3f0re Web",
    "fr.bio.w4ter": "web水货;r3kapig/w4terdrop web",
    "fr.bio.winwin": "不能输给winwin子;W&M reverse",

    /* Archives (/archives/) */
    "ar.type": "时间轴归档",
    "ar.title": "文章归档",
    "ar.post.2023": "2023 年度总结",
    "ar.post.2024": "2024 年度总结",

    /* Search (/search/) */
    "sr.type": "全文检索",
    "sr.title": "站内搜索"
  };

  var ZH_HTML = {
    "hero.edu.phd.text": "<strong>中科院信工所</strong> 与 <strong>中国科学院大学</strong> <span class=\"kl-cred-note\">（国科大三好学生）</span>",
    "profile.bio": "我主要做<strong>公钥密码分析</strong>和<strong>格密码</strong>研究。平时碰到有意思的点子，我喜欢拿来出 CTF 题。反过来，有些研究灵感也来自以前打比赛时做过的题。",
    "profile.notes": "2025 年，我担任队长的 <a href=\"https://r3kapig.com/\" target=\"_blank\" rel=\"noopener\">r3kapig</a> 拿下了 <a href=\"https://ctftime.org/stats/2025\" target=\"_blank\" rel=\"noopener\">CTFtime 年度世界第一</a>，这是中国战队<span>第一次登顶</span>。现在很少打比赛了，倒是没少<span>给 AI 出题</span>。",
    "profile.work": "在 MiniMax，我负责用强化学习提升 <strong>MIM 和 MiniMax-M4</strong> 的密码分析能力。这份工作和给 CTF 出题有点像。我既要设计训练任务，也要写验证器，判断模型给出的答案对不对。",
    "s1.echo": "<strong>Henry Yuen</strong> 在<a href=\"https://www.ias.edu/video/quantum-cryptography-ai-age\" target=\"_blank\" rel=\"noopener\">普林斯顿高等研究院（IAS）的讲座</a>中提到了我们的工作<a href=\"https://www.youtube.com/watch?v=tpTp2WVhgJU&amp;t=558s\" target=\"_blank\" rel=\"noopener\">（9:18）↗</a>。<strong>Steve Weis</strong>（Anthropic）、<strong>Matthew Green</strong> 和 <strong>Anthony Leverrier</strong> 也讨论过这项工作。",
    "s3.summary": "<strong>r3kapig 队长</strong> · 为网鼎杯、强网杯、XCTF、r3CTF 和 NYU CSAW 等赛事命题",

    /* Publication summaries & interactive drawer intros */
    "s4.p1.sum": "线性提升直解 <strong class=\"kl-hl-gold\">94 个 Track-2 Goppa 私钥</strong>（55 个首破），最高提速 <strong class=\"kl-hl-teal\">43,400×</strong>。",
    "s4.p1.ov": "由 <span class=\"kl-math\" data-tex=\"\\sigma'_S = \\bar{g}^2\"><i>σ′</i><sub><i>S</i></sub> = <span style=\"text-decoration:overline\"><i>g</i></span><sup>2</sup></span> <strong>原码截短 + 线性消元</strong>直解私钥；高阶实例经 Frobenius 轨道约简 10×。",

    "s4.p2.sum": "判定故障 <strong class=\"kl-hl-gold\">100% 绕过 Verify-After-Sign</strong>，仅约 4k 条签名即可恢复私钥 <span class=\"kl-math\" data-tex=\"s\"><i>s</i></span>。",
    "s4.p2.ov": "故障令采样符号偏向 <span class=\"kl-math\" data-tex=\"-\\operatorname{sgn}\\langle z, s\\rangle\">−sgn⟨<i>z</i>, <i>s</i>⟩</span>，静默过验签的同时由协方差极小特征向量锁定私钥 <span class=\"kl-math\" data-tex=\"s\"><i>s</i></span>。",

    "s4.p3.sum": "前缀树盲旋转实现 <strong class=\"kl-hl-teal\">19.26 ms</strong> 摊销刷新——较 TFHE-rs <strong>提速 4.1×</strong>。",
    "s4.p3.ov": "以 <strong>±<i>w</i> 权重折叠 + 递归前缀树</strong>共享环自同构，单棵树批量完成盲旋转自举。",

    "s4.p4.sum": "2-bit 合并将 <span class=\"kl-math\" data-tex=\"k\"><i>k</i></span>-tree 深度减半（<strong>16 → 8</strong>）至 <strong class=\"kl-hl-gold\"><span class=\"kl-math\" data-tex=\"\\sim 2^{81}\">~2<sup>81</sup></span></strong>，推动 Solana SIMD-0215 安全修订。",
    "s4.p4.ov": "在不相交列块上<strong>每层同消 2 bit</strong> 且保持三元短系数，打破单层 1-bit 最优性猜想。",

    "s4.p5.sum": "跨 IV 密文块拼接仅需 <strong class=\"kl-hl-teal\">2 次查询</strong>即可伪造 CAESAR 胜出方案 <span class=\"kl-math\" data-tex=\"\\mathrm{COLM}_0\">COLM<sub>0</sub></span>（100% 成功，SUPERCOP 验证）。",
    "s4.p5.ov": "跨 IV 拼接两次加密报文块，令中间态 Δ<i>Y</i> = 0 与校验和 Δ<i>W</i> = 0 同时对消。",

    "s4.p7.desc": "卷积稀疏私钥自举构造，将开销从 <span class=\"kl-math\" data-tex=\"O(\\log n)\"><i>O</i>(log <i>n</i>)</span> 逼近至 <span class=\"kl-math\" data-tex=\"O(h)\"><i>O</i>(<i>h</i>)</span>。",
    "s4.p11.authors": "<strong>蒋昊 (Hao Jiang)</strong> · 论文撰写中",
    "s4.p12.authors": "<strong>蒋昊 (Hao Jiang)</strong>, 宋俊 (Jun Song), 许军 (Jun Xu)",

    "s5.summary": "<strong>Something · 密码学直觉小实验室</strong> + 3 篇插画精选文章 · 共 18 篇历史归档",
    "s5.lab.desc": "10 秒动手玩懂 <strong>LLL 格基规约</strong>、<strong>FHE Gadget 控噪</strong>与 <strong>UOV 油醋陷门</strong>。",

    /* Something (/something/) HTML blocks */
    "sc.e1.ov": "倾斜「坏基」会导致四舍五入解码偏离；LLL 通过整数剪切 <span class=\"kl-math\" data-tex=\"\\mathbf{b}_2 \\leftarrow \\mathbf{b}_2 - \\lfloor\\mu\\rceil\\mathbf{b}_1\"><b>b</b><sub>2</sub> ← <b>b</b><sub>2</sub> − ⌊<i>μ</i>⌉<b>b</b><sub>1</sub></span> 在<strong>格点不变</strong>下还原近正交短基。",
    "sc.e1.try": "<strong>拖拽金色目标点 <i>t</i></strong>，点击<strong>单步</strong>或<strong>自动 LLL 规约</strong>观察短基归位。",
    "sc.e2.title": "FHE 里的 Gadget 分解 <span class=\"kl-math\" data-tex=\"\\mathbf{g}^{-1}(c)\"><b>g</b><sup>−1</sup>(<i>c</i>)</span> 是怎么驯服噪声爆炸的？",
    "sc.e2.ov": "密文直乘大数 <i>c</i> 会放大误差冲破 <i>q</i>/4；Gadget 将 <i>c</i> 拆为 <i>B</i> 进制短向量 <span class=\"kl-math\" data-tex=\"\\mathbf{g}^{-1}(c)\"><b>g</b><sup>−1</sup>(<i>c</i>)</span> 做内积，使噪声仅按小数字之和增长。",
    "sc.e2.try": "拖动 <strong><i>c</i> / <i>B</i> / |<i>e</i>|</strong> 观察噪声余量，或点击右上角复现 <strong>Laconic</strong> 溢出漏洞。",
    "sc.e3.ov": "UOV 私钥令<strong>油×油二次项恒为 0</strong>（定醋即变线性方程），经仿射变换 <i>𝒯</i> 混淆为公钥；极形式 <span class=\"kl-math\" data-tex=\"Q+Q^\\top\"><i>Q</i> + <i>Q</i><sup>⊤</sup></span> 可直接透视该零块陷门。",
    "sc.e3.try": "切换<strong>公钥矩阵</strong>与<strong>还原陷门</strong>（或点击矩阵），显露右下角 <strong>4×4 全零陷门块</strong>。"
  };

  var ZH_ATTR = {
    "sr.placeholder": "输入关键词搜索文章、标签或正文...",
    "hero.education": "教育经历",
    "hero.education.title": "中国科学院信息工程研究所与中国科学院大学网络空间安全学院",
    "hero.reel": "代表性论文与竞赛成绩",
    "hero.challenges.title": "我出的 CTF 题",
    "s2.filter": "筛选竞赛成绩",
    "s3.filter": "筛选职务与命题经历",
    "s4.filter": "筛选论文",
    "s5.filter": "筛选文章",
    "hero.portrait.xray.title": "点击切换照片和晶体，拖动可旋转晶体"
  };

  var PAGE_TITLES = {
    "/": { en: "Hao Jiang", zh: "蒋昊 · Hao Jiang" },
    "/about/": { en: "About - Hao Jiang", zh: "关于 - 蒋昊" },
    "/something/": { en: "Something · Cryptographic Curiosities - Hao Jiang", zh: "密码学直觉小实验室 - 蒋昊" },
    "/friends/": { en: "Links - Hao Jiang", zh: "友情链接 - 蒋昊" },
    "/archives/": { en: "Archives - Hao Jiang", zh: "文章归档 - 蒋昊" },
    "/search/": { en: "Search - Hao Jiang", zh: "站内搜索 - 蒋昊" }
  };

  function applyPageTranslations() {
    if (!window.__klI18n) return;
    window.__klI18n.applyDom(ZH_TEXT, ZH_HTML, ZH_ATTR);
    /* Keep auto-generated TOC links (e.g. /friends/) synced with translated headings */
    document.querySelectorAll(".toc a[data-toc-href^=\"#\"]").forEach(function (a) {
      var id = a.getAttribute("data-toc-href").slice(1);
      var h = document.getElementById(id);
      if (!h) return;
      var clone = h.cloneNode(true);
      var hl = clone.querySelector(".headerlink");
      if (hl) hl.remove();
      var txt = (clone.textContent || "").trim();
      if (txt) a.textContent = txt;
    });
    var p = (window.location.pathname || "/").replace(/\/index\.html$/, "/");
    if (p !== "/" && p.slice(-1) !== "/") p += "/";
    var tInfo = PAGE_TITLES[p];
    if (tInfo) {
      document.title = window.__klI18n.isZh() ? tInfo.zh : tInfo.en;
    }
  }

  applyPageTranslations();
  window.addEventListener("kl-lang-change", applyPageTranslations);
})();
