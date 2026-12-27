/* ==========================================================================
   SOMETHING · CRYPTOGRAPHIC CURIOSITIES LAB
   3 Tactile Interactive Exhibits with dt-Invariant Critical Springs
   ========================================================================== */
(function () {
  "use strict";

  var SANS = '"Inter", -apple-system, BlinkMacSystemFont, "Noto Sans SC", sans-serif';
  var MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
  var SERIF = '"Newsreader", "Noto Serif SC", Georgia, serif';

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  var frameDt = 1 / 60;
  var lastTs = -1;

  function critSpring(st, target, omega) {
    var dt = frameDt;
    var w = omega || 10.5;
    var x0 = st.x - target;
    var v0 = st.v || 0;
    var exp = Math.exp(-w * dt);
    var x1 = (x0 + (v0 + w * x0) * dt) * exp;
    var v1 = (v0 - w * (v0 + w * x0) * dt) * exp;
    st.x = target + x1;
    st.v = v1;
    if (Math.abs(x1) < 1e-4 && Math.abs(v1) < 1e-4) {
      st.x = target;
      st.v = 0;
    }
    return st.x;
  }

  function dampVal(cur, target, lambda) {
    return cur + (target - cur) * (1 - Math.exp(-(lambda || 9) * frameDt));
  }

  function isDark() {
    var b = document.body;
    if (!b) return false;
    var cur = b.getAttribute("data-current-color-scheme") || b.getAttribute("data-color-scheme");
    if (cur === "dark") return true;
    if (cur === "light") return false;
    return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  }

  function getPal() {
    var d = isDark();
    return d ? {
      dark: true,
      bg: "#0e1218",
      card: "#141922",
      inset: "#10151d",
      fg: "#e9edf5",
      fgSoft: "#b4bfd0",
      muted: "#7d889b",
      rule: "rgba(226, 234, 248, 0.09)",
      ruleMid: "rgba(226, 234, 248, 0.18)",
      blue: "#6ea8fe",
      blueSoft: "rgba(110, 168, 254, 0.16)",
      teal: "#3ecfb2",
      tealSoft: "rgba(62, 207, 178, 0.16)",
      gold: "#eab354",
      goldSoft: "rgba(234, 179, 84, 0.16)",
      ok: "#46d18f",
      okSoft: "rgba(70, 209, 143, 0.16)",
      rose: "#f27781",
      roseSoft: "rgba(242, 119, 129, 0.16)"
    } : {
      dark: false,
      bg: "#f3f1ec",
      card: "#ffffff",
      inset: "#ece9e1",
      fg: "#171a21",
      fgSoft: "#3d4452",
      muted: "#6e7687",
      rule: "rgba(23, 26, 33, 0.08)",
      ruleMid: "rgba(23, 26, 33, 0.16)",
      blue: "#1d4ed8",
      blueSoft: "rgba(29, 78, 216, 0.11)",
      teal: "#0d7a6f",
      tealSoft: "rgba(13, 122, 111, 0.11)",
      gold: "#a96810",
      goldSoft: "rgba(169, 104, 16, 0.12)",
      ok: "#13794e",
      okSoft: "rgba(19, 121, 78, 0.12)",
      rose: "#be2e3e",
      roseSoft: "rgba(190, 46, 62, 0.11)"
    };
  }

  function rRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r, Math.max(0, w * 0.5), Math.max(0, h * 0.5));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawArrow(ctx, x1, y1, x2, y2, col, lw) {
    var dx = x2 - x1, dy = y2 - y1;
    var len = Math.hypot(dx, dy);
    if (len < 2) return;
    var ang = Math.atan2(dy, dx);
    var head = Math.min(9.5, len * 0.35);
    ctx.save();
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = lw || 2.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(ang - 0.42), y2 - head * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - head * Math.cos(ang + 0.42), y2 - head * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  var tasks = [];
  function regCanvas(id, drawFn, initFn) {
    var el = document.getElementById(id);
    if (!el) return null;
    var t = { el: el, ctx: el.getContext("2d"), w: 0, h: 0, dpr: 1, draw: drawFn };
    if (initFn) initFn(t);
    tasks.push(t);
    return t;
  }

  function syncCanvasSize(t) {
    var r = t.el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var pw = Math.round(r.width * dpr);
    var ph = Math.round(r.height * dpr);
    if (t.el.width !== pw || t.el.height !== ph) {
      t.el.width = pw;
      t.el.height = ph;
    }
    t.w = r.width;
    t.h = r.height;
    t.dpr = dpr;
    t.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }

  /* =========================================================================
     EXHIBIT 01: 2D LATTICE BASIS REDUCTION (GAUSS / LLL UNIMODULAR SHEAR)
     ========================================================================= */
  (function initLLL() {
    /* Canonical short basis e1=(2, 0.5), e2=(-0.4, 1.9) in grid units;
       Bad basis is formed by unimodular integer combination U * [e1; e2] with det(U) = +/-1,
       so the underlying point lattice L(B) NEVER CHANGES during reduction! */
    var baseE1 = [1.85, 0.35];
    var baseE2 = [-0.30, 1.75];

    var state = {
      /* Unimodular integer rows u1=(a,b), u2=(c,d) representing b1 = a*e1 + b*e2, b2 = c*e1 + d*e2 */
      u1: [3, 2],
      u2: [4, 3],
      /* Animated spring coordinates in R^2 */
      b1x: { x: 0, v: 0 },
      b1y: { x: 0, v: 0 },
      b2x: { x: 0, v: 0 },
      b2y: { x: 0, v: 0 },
      /* Draggable CVP target point t in R^2 */
      tx: 2.35,
      ty: 1.55,
      txS: { x: 2.35, v: 0 },
      tyS: { x: 1.55, v: 0 },
      dragging: null,
      autoTimer: 0,
      stepKind: "init",
      stepQ: 0,
      stepMu: 0
    };

    function isZhCur() {
      return !!(window.__klI18n && window.__klI18n.isZh());
    }
    function formatStepNote() {
      var zh = isZhCur();
      if (state.stepKind === "swap1") return zh ? "Lovász 交换：b₁ ↔ b₂（将较短基向量前置）" : "Lovász swap: b₁ ↔ b₂ (put shorter vector first)";
      if (state.stepKind === "swap2") return zh ? "Lovász 交换：b₁ ↔ b₂" : "Lovász swap: b₁ ↔ b₂";
      if (state.stepKind === "shear") return zh
        ? ("长度规约剪切：b₂ ← b₂ − (" + state.stepQ + ")·b₁  (μ = " + state.stepMu.toFixed(2) + ")")
        : ("Size-reduce shear: b₂ ← b₂ − (" + state.stepQ + ")·b₁  (μ = " + state.stepMu.toFixed(2) + ")");
      if (state.stepKind === "done") return zh ? "✓ Lagrange / LLL 规约完成！（|μ| ≤ 1/2，‖b₂‖ ≥ ‖b₁‖）" : "✓ Lagrange / LLL Reduced! (|μ| ≤ 1/2, ‖b₂‖ ≥ ‖b₁‖)";
      if (state.stepKind === "bad") return zh ? "已生成新的幺模倾斜坏基（det ℒ 不变）— 点击单步或自动 LLL！" : "Generated unimodular bad basis (det L invariant) — click Step or Auto LLL!";
      return zh ? "初始倾斜坏基（det U = 1）— Babai 舍入偏离真实最近格点！" : "Bad skewed basis (det U = 1) — Babai rounding misses true CVP!";
    }

    function getVec(u) {
      return [
        u[0] * baseE1[0] + u[1] * baseE2[0],
        u[0] * baseE1[1] + u[1] * baseE2[1]
      ];
    }

    function syncTargetSprings(snap) {
      var v1 = getVec(state.u1), v2 = getVec(state.u2);
      if (snap) {
        state.b1x.x = v1[0]; state.b1x.v = 0;
        state.b1y.x = v1[1]; state.b1y.v = 0;
        state.b2x.x = v2[0]; state.b2x.v = 0;
        state.b2y.x = v2[1]; state.b2y.v = 0;
      }
      updateLLLMetrics();
    }

    function norm2(v) { return v[0] * v[0] + v[1] * v[1]; }
    function dot(a, b) { return a[0] * b[0] + a[1] * b[1]; }

    function stepGaussLLL() {
      var v1 = getVec(state.u1), v2 = getVec(state.u2);
      /* 1. Size reduction along shorter vector */
      if (norm2(v2) < norm2(v1) - 1e-6) {
        var tmp = state.u1;
        state.u1 = state.u2;
        state.u2 = tmp;
        state.stepKind = "swap1";
        updateLLLMetrics();
        return true;
      }
      var mu = dot(v1, v2) / Math.max(1e-9, norm2(v1));
      var q = Math.round(mu);
      if (q !== 0) {
        state.u2 = [state.u2[0] - q * state.u1[0], state.u2[1] - q * state.u1[1]];
        state.stepKind = "shear";
        state.stepQ = q;
        state.stepMu = mu;
        updateLLLMetrics();
        return true;
      }
      /* Re-check swap after size reduction */
      v1 = getVec(state.u1); v2 = getVec(state.u2);
      if (norm2(v2) < norm2(v1) - 1e-6) {
        var tmp2 = state.u1;
        state.u1 = state.u2;
        state.u2 = tmp2;
        state.stepKind = "swap2";
        updateLLLMetrics();
        return true;
      }
      state.stepKind = "done";
      updateLLLMetrics();
      return false;
    }

    var presetIdx = 0;
    var badPresets = [
      { u1: [3, 2], u2: [4, 3] },
      { u1: [5, -3], u2: [-3, 2] },
      { u1: [-4, 3], u2: [3, -2] },
      { u1: [5, 4], u2: [4, 3] }
    ];

    function scrambleBadBasis() {
      clearInterval(state.autoTimer);
      state.autoTimer = 0;
      presetIdx = (presetIdx + 1) % badPresets.length;
      var p = badPresets[presetIdx];
      state.u1 = [p.u1[0], p.u1[1]];
      state.u2 = [p.u2[0], p.u2[1]];
      state.stepKind = "bad";
      updateLLLMetrics();
    }

    function autoReduce() {
      clearInterval(state.autoTimer);
      if (!stepGaussLLL()) return;
      state.autoTimer = setInterval(function () {
        if (!stepGaussLLL()) {
          clearInterval(state.autoTimer);
          state.autoTimer = 0;
        }
      }, 480);
    }

    function updateLLLMetrics() {
      var v1 = getVec(state.u1), v2 = getVec(state.u2);
      var n1 = Math.hypot(v1[0], v1[1]), n2 = Math.hypot(v2[0], v2[1]);
      var det = Math.abs(v1[0] * v2[1] - v1[1] * v2[0]);
      var defect = (n1 * n2) / Math.max(1e-6, det);
      var cosA = clamp(dot(v1, v2) / Math.max(1e-6, n1 * n2), -1, 1);
      var angDeg = Math.acos(Math.abs(cosA)) * 180 / Math.PI;

      var mDef = document.getElementById("sc-lll-defect");
      var mAng = document.getElementById("sc-lll-angle");
      var mNote = document.getElementById("sc-lll-note");
      if (mDef) {
        mDef.textContent = defect.toFixed(2) + "×";
        mDef.parentElement.className = "sc-metric-pill " + (defect < 1.15 ? "is-ok" : "is-warn");
      }
      if (mAng) mAng.textContent = angDeg.toFixed(1) + "°";
      if (mNote) mNote.textContent = formatStepNote();
    }
    window.addEventListener("kl-lang-change", updateLLLMetrics);

    var btnBad = document.getElementById("sc-btn-lll-bad");
    var btnStep = document.getElementById("sc-btn-lll-step");
    var btnAuto = document.getElementById("sc-btn-lll-auto");
    if (btnBad) btnBad.addEventListener("click", scrambleBadBasis);
    if (btnStep) btnStep.addEventListener("click", function () {
      clearInterval(state.autoTimer);
      stepGaussLLL();
    });
    if (btnAuto) btnAuto.addEventListener("click", autoReduce);

    syncTargetSprings(true);

    regCanvas("sc-canvas-lll", function (t, now, pal) {
      var ctx = t.ctx, w = t.w, h = t.h;
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      var tv1 = getVec(state.u1), tv2 = getVec(state.u2);
      var b1x = critSpring(state.b1x, tv1[0], 9.2);
      var b1y = critSpring(state.b1y, tv1[1], 9.2);
      var b2x = critSpring(state.b2x, tv2[0], 9.2);
      var b2y = critSpring(state.b2y, tv2[1], 9.2);
      var tx = critSpring(state.txS, state.tx, 14.0);
      var ty = critSpring(state.tyS, state.ty, 14.0);

      var cx = w * 0.48, cy = h * 0.54;
      var scale = Math.min(w, h) * 0.088;
      t.geom = { cx: cx, cy: cy, scale: scale };

      function toS(vx, vy) { return [cx + vx * scale, cy - vy * scale]; }

      /* Subtle coordinate axes */
      ctx.strokeStyle = pal.rule;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, cy); ctx.lineTo(w, cy);
      ctx.moveTo(cx, 0); ctx.lineTo(cx, h);
      ctx.stroke();

      /* Fundamental parallelogram spanned by current animated (b1, b2) */
      var p0 = toS(0, 0);
      var p1 = toS(b1x, b1y);
      var p2 = toS(b2x, b2y);
      var p12 = toS(b1x + b2x, b1y + b2y);

      var defectNow = (Math.hypot(b1x, b1y) * Math.hypot(b2x, b2y)) / Math.max(0.1, Math.abs(b1x * b2y - b1y * b2x));
      var isGood = defectNow < 1.18;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.lineTo(p12[0], p12[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.closePath();
      ctx.fillStyle = isGood ? pal.okSoft : pal.goldSoft;
      ctx.fill();
      ctx.strokeStyle = isGood ? pal.ok : pal.gold;
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();

      /* Draw invariant lattice points L(e1, e2) & find true CVP to (tx, ty) */
      var bestCvp = [0, 0], bestDist = Infinity;
      for (var i = -6; i <= 6; i++) {
        for (var j = -6; j <= 6; j++) {
          var lx = i * baseE1[0] + j * baseE2[0];
          var ly = i * baseE1[1] + j * baseE2[1];
          var sp = toS(lx, ly);
          if (sp[0] < -12 || sp[0] > w + 12 || sp[1] < -12 || sp[1] > h + 12) continue;
          var d = Math.hypot(lx - tx, ly - ty);
          if (d < bestDist) {
            bestDist = d;
            bestCvp = [lx, ly];
          }
          var isOrigin = (i === 0 && j === 0);
          ctx.fillStyle = isOrigin ? pal.fg : pal.muted;
          ctx.globalAlpha = isOrigin ? 0.9 : 0.42;
          ctx.beginPath();
          ctx.arc(sp[0], sp[1], isOrigin ? 3.4 : 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      /* Babai rounding with current basis (b1, b2): solve [b1 b2] [c1; c2] = t */
      var detB = b1x * b2y - b1y * b2x;
      var babaiPt = [0, 0];
      if (Math.abs(detB) > 1e-5) {
        var c1 = Math.round((tx * b2y - ty * b2x) / detB);
        var c2 = Math.round((b1x * ty - b1y * tx) / detB);
        babaiPt = [c1 * b1x + c2 * b2x, c1 * b1y + c2 * b2y];
      }

      var sTarget = toS(tx, ty);
      var sBabai = toS(babaiPt[0], babaiPt[1]);
      var sCvp = toS(bestCvp[0], bestCvp[1]);
      var babaiExact = Math.hypot(babaiPt[0] - bestCvp[0], babaiPt[1] - bestCvp[1]) < 0.08;

      /* Line from target t to Babai rounding vs true CVP */
      if (!babaiExact) {
        ctx.save();
        ctx.strokeStyle = pal.rose;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(sTarget[0], sTarget[1]);
        ctx.lineTo(sBabai[0], sBabai[1]);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = pal.roseSoft;
        ctx.beginPath();
        ctx.arc(sBabai[0], sBabai[1], 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.rose;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      /* True CVP lock halo */
      ctx.save();
      ctx.strokeStyle = pal.ok;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(sTarget[0], sTarget[1]);
      ctx.lineTo(sCvp[0], sCvp[1]);
      ctx.stroke();
      ctx.fillStyle = pal.okSoft;
      ctx.beginPath();
      ctx.arc(sCvp[0], sCvp[1], 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      /* Basis vectors b1 and b2 */
      drawArrow(ctx, p0[0], p0[1], p1[0], p1[1], pal.blue, 2.5);
      drawArrow(ctx, p0[0], p0[1], p2[0], p2[1], pal.teal, 2.5);

      ctx.font = "600 13px " + MONO;
      ctx.fillStyle = pal.blue;
      ctx.fillText("b₁", p1[0] + 7, p1[1] - 5);
      ctx.fillStyle = pal.teal;
      ctx.fillText("b₂", p2[0] + 7, p2[1] - 5);

      /* Draggable CVP target t */
      var pulse = 1 + 0.14 * Math.sin(now * 3.2);
      ctx.fillStyle = pal.goldSoft;
      ctx.beginPath();
      ctx.arc(sTarget[0], sTarget[1], 9.5 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.gold;
      ctx.beginPath();
      ctx.arc(sTarget[0], sTarget[1], 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = "600 12.5px " + SANS;
      ctx.fillStyle = pal.gold;
      ctx.fillText("Target t (drag me)", sTarget[0] + 10, sTarget[1] + 4);

      /* Top-left HUD legend card */
      rRect(ctx, 12, 12, Math.min(w - 24, 312), 52, 8);
      ctx.fillStyle = pal.card;
      ctx.fill();
      ctx.strokeStyle = pal.ruleMid;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = "600 12.5px " + SANS;
      ctx.fillStyle = pal.fg;
      ctx.fillText("Babai Rounding on Current Basis:", 22, 31);
      ctx.font = "600 12.5px " + MONO;
      ctx.fillStyle = babaiExact ? pal.ok : pal.rose;
      ctx.fillText(
        babaiExact ? "✓ Hits Exact Closest Vector (CVP)!" : "✗ Rounding Error (Skewed Basis)",
        22, 50
      );
    }, function (t) {
      function updateTargetFromEvent(ev) {
        if (!t.geom) return;
        var r = t.el.getBoundingClientRect();
        var px = ev.clientX - r.left, py = ev.clientY - r.top;
        state.tx = clamp((px - t.geom.cx) / t.geom.scale, -5.2, 5.2);
        state.ty = clamp((t.geom.cy - py) / t.geom.scale, -3.2, 3.2);
      }
      t.el.style.cursor = "grab";
      t.el.addEventListener("pointerdown", function (ev) {
        state.dragging = true;
        t.el.style.cursor = "grabbing";
        updateTargetFromEvent(ev);
        if (t.el.setPointerCapture) {
          try { t.el.setPointerCapture(ev.pointerId); } catch (_) {}
        }
      });
      t.el.addEventListener("pointermove", function (ev) {
        if (!state.dragging) return;
        updateTargetFromEvent(ev);
      });
      window.addEventListener("pointerup", function () {
        if (state.dragging) {
          state.dragging = false;
          t.el.style.cursor = "grab";
        }
      });
    });
  })();

  /* =========================================================================
     EXHIBIT 02: FHE GADGET DECOMPOSITION (g^-1(c) NOISE TAMER · LACONIC / FHEW)
     ========================================================================= */
  (function initGadget() {
    var Q = 4096;
    var Q_SAFE = 1024; /* q/4 decryption threshold */
    var st = {
      c: 1739,
      B: 8,
      err: 9,
      malicious: false,
      naiveS: { x: 0, v: 0 },
      gadS: { x: 0, v: 0 }
    };

    function decomposeSigned(val, base, ell, malicious) {
      var digits = [];
      var rem = ((val % Q) + Q) % Q;
      var half = Math.floor(base / 2);
      for (var i = 0; i < ell; i++) {
        var d = rem % base;
        rem = Math.floor(rem / base);
        if (base > 2 && d > half) {
          d -= base;
          rem += 1;
        }
        digits.push(d);
      }
      if (malicious && digits.length >= 2) {
        /* Malicious prover (as in KalmarCTF Laconic) injects non-short digits that still sum to c mod q! */
        digits[0] += base * 28;
        digits[1] -= 28;
      }
      return digits;
    }

    var slC = document.getElementById("sc-gad-c");
    var slB = document.getElementById("sc-gad-b");
    var slE = document.getElementById("sc-gad-e");
    var btnMal = document.getElementById("sc-btn-gad-mal");
    var bases = [2, 4, 8, 16, 64];

    function syncGadgetControls() {
      if (slC) st.c = parseInt(slC.value, 10) || 1739;
      if (slB) st.B = bases[clamp(parseInt(slB.value, 10) || 2, 0, bases.length - 1)];
      if (slE) st.err = parseInt(slE.value, 10) || 9;

      var vc = document.getElementById("sc-val-c");
      var vb = document.getElementById("sc-val-b");
      var ve = document.getElementById("sc-val-e");
      if (vc) vc.textContent = "c = " + st.c;
      if (vb) vb.textContent = "B = " + st.B;
      if (ve) ve.textContent = "|e| = " + st.err;

      var ell = Math.ceil(Math.log(Q) / Math.log(st.B));
      var digits = decomposeSigned(st.c, st.B, ell, st.malicious);
      var naiveNoise = st.c * st.err;
      var l1 = 0;
      for (var i = 0; i < digits.length; i++) l1 += Math.abs(digits[i]);
      var gadNoise = l1 * st.err;

      var mEll = document.getElementById("sc-gad-ell");
      var mNaive = document.getElementById("sc-gad-naive");
      var mOut = document.getElementById("sc-gad-out");
      var zh = !!(window.__klI18n && window.__klI18n.isZh());
      if (mEll) mEll.textContent = zh ? ("ℓ = " + ell + " 分量") : ("ℓ = " + ell + " limbs");
      if (mNaive) mNaive.textContent = naiveNoise + (naiveNoise >= Q_SAFE ? (zh ? " ≥ q/4（解密失败）" : " ≥ q/4 (FAIL)") : " < q/4");
      if (mOut) {
        mOut.textContent = gadNoise + (gadNoise < Q_SAFE ? (zh ? " < q/4（✓ 安全）" : " < q/4 (✓ SAFE)") : (zh ? " ≥ q/4（溢出！）" : " ≥ q/4 (OVERFLOW!)"));
        mOut.parentElement.className = "sc-metric-pill " + (gadNoise < Q_SAFE ? "is-ok" : "is-warn");
      }
      if (btnMal) {
        btnMal.textContent = st.malicious
          ? (zh ? "⚠ 恶意高位分量已开启（Laconic）" : "⚠ Malicious Digits ON (Laconic)")
          : (zh ? "测试 Laconic 分量溢出漏洞" : "Test Laconic Digit Overflow");
      }
    }

    if (slC) slC.addEventListener("input", syncGadgetControls);
    if (slB) slB.addEventListener("input", syncGadgetControls);
    if (slE) slE.addEventListener("input", syncGadgetControls);
    if (btnMal) {
      btnMal.addEventListener("click", function () {
        st.malicious = !st.malicious;
        btnMal.classList.toggle("is-active", st.malicious);
        syncGadgetControls();
      });
    }
    syncGadgetControls();
    window.addEventListener("kl-lang-change", syncGadgetControls);

    regCanvas("sc-canvas-gadget", function (t, now, pal) {
      var ctx = t.ctx, w = t.w, h = t.h;
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      var ell = Math.ceil(Math.log(Q) / Math.log(st.B));
      var digits = decomposeSigned(st.c, st.B, ell, st.malicious);
      var naiveNoise = st.c * st.err;
      var l1 = 0;
      for (var i = 0; i < digits.length; i++) l1 += Math.abs(digits[i]);
      var gadNoise = l1 * st.err;

      var maxAxis = 2200;
      var nFrac = critSpring(st.naiveS, clamp(naiveNoise / maxAxis, 0, 1.08), 10.0);
      var gFrac = critSpring(st.gadS, clamp(gadNoise / maxAxis, 0, 1.08), 10.0);

      var padX = 20;
      var barX = padX;
      var barW = w - padX * 2;
      var wallX = barX + barW * (Q_SAFE / maxAxis);

      /* Section 1: Digit Decomposition Blocks <g, g^-1(c)> = c mod 4096 */
      ctx.font = "600 12.5px " + MONO;
      ctx.fillStyle = pal.fgSoft;
      ctx.textAlign = "left";
      ctx.fillText("1. Signed Base-" + st.B + " Gadget Limbs  g⁻¹(" + st.c + ")  →  ⟨g, c'⟩ ≡ " + st.c + " (mod 4096)", padX, 26);

      var limbGap = 8;
      var maxVis = Math.min(digits.length, 12);
      var limbW = Math.min(82, (barW - limbGap * (maxVis - 1)) / maxVis);
      var limbY = 38, limbH = 52;

      for (var k = 0; k < maxVis; k++) {
        var lx = padX + k * (limbW + limbGap);
        var dg = digits[k];
        var over = Math.abs(dg) > st.B;
        rRect(ctx, lx, limbY, limbW, limbH, 7);
        ctx.fillStyle = over ? pal.roseSoft : pal.card;
        ctx.fill();
        ctx.strokeStyle = over ? pal.rose : pal.teal;
        ctx.lineWidth = over ? 1.6 : 1.15;
        ctx.stroke();

        ctx.font = "600 14px " + MONO;
        ctx.textAlign = "center";
        ctx.fillStyle = over ? pal.rose : pal.fg;
        ctx.fillText((dg >= 0 ? "+" : "") + dg, lx + limbW * 0.5, limbY + 23);

        ctx.font = "500 11px " + MONO;
        ctx.fillStyle = pal.muted;
        ctx.fillText("×" + st.B + "^" + k, lx + limbW * 0.5, limbY + 42);
      }

      /* Section 2: Noise Budget Arena (Naive c*e vs Gadget <e, g^-1(c)>) */
      var track1Y = 140;
      var track2Y = 228;
      var trackH = 34;

      rRect(ctx, wallX - 58, 98, 116, 20, 999);
      ctx.fillStyle = pal.roseSoft;
      ctx.fill();
      ctx.font = "600 11.5px " + MONO;
      ctx.fillStyle = pal.rose;
      ctx.textAlign = "center";
      ctx.fillText("q/4 = 1024 Wall", wallX, 112);

      function drawNoiseTrack(y, leftTitle, rightEq, val, frac, okFlag) {
        ctx.font = "600 13px " + SANS;
        ctx.textAlign = "left";
        ctx.fillStyle = pal.fg;
        ctx.fillText(leftTitle, barX, y - 8);

        if (w >= 520) {
          ctx.font = "540 12px " + MONO;
          ctx.textAlign = "right";
          ctx.fillStyle = pal.muted;
          ctx.fillText(rightEq, barX + barW, y - 8);
        }

        rRect(ctx, barX, y, barW, trackH, 8);
        ctx.fillStyle = pal.inset;
        ctx.fill();
        ctx.strokeStyle = pal.ruleMid;
        ctx.lineWidth = 1;
        ctx.stroke();

        var fillW = Math.max(8, Math.min(barW, barW * frac));
        rRect(ctx, barX, y, fillW, trackH, 8);
        ctx.fillStyle = okFlag ? pal.okSoft : pal.roseSoft;
        ctx.fill();
        ctx.strokeStyle = okFlag ? pal.ok : pal.rose;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        /* Threshold marker strictly spanning the bar height (never crossing header text) */
        ctx.save();
        ctx.strokeStyle = pal.rose;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(wallX, y - 3);
        ctx.lineTo(wallX, y + trackH + 3);
        ctx.stroke();
        ctx.restore();

        /* Opaque pill halo behind badge text so the wall marker never collides with glyphs */
        var badge = okFlag ? ("Noise = " + val + "  ✓ Plaintext Intact") : ("Noise = " + val + "  ✗ Decryption Corrupted!");
        ctx.font = "600 12.5px " + MONO;
        var bw = ctx.measureText(badge).width + 16;
        rRect(ctx, barX + 8, y + 5, bw, trackH - 10, 5);
        ctx.fillStyle = pal.card;
        ctx.fill();
        ctx.textAlign = "left";
        ctx.fillStyle = okFlag ? pal.ok : pal.rose;
        ctx.fillText(badge, barX + 16, y + 21.5);
      }

      drawNoiseTrack(track1Y, "Naive Direct Multiply:  c · (a, b)", "Error = c · |e|", naiveNoise, nFrac, naiveNoise < Q_SAFE);
      drawNoiseTrack(track2Y, "Gadget Inner Product:  ⟨g⁻¹(c), C_G⟩", "Error = Σ |cᵢ| · |e|", gadNoise, gFrac, gadNoise < Q_SAFE);

      /* Bottom insight caption */
      ctx.font = "500 12.5px " + MONO;
      ctx.textAlign = "left";
      ctx.fillStyle = pal.muted;
      var ratioTxt = gadNoise > 0 ? (naiveNoise / gadNoise).toFixed(1) + "× less noise growth" : "0 noise";
      ctx.fillText(
        st.malicious
          ? "⚠ Laconic Insight: Without a zero-knowledge norm check ‖c'‖∞ < B, large limbs overflow q/4!"
          : ("✓ Noise damped by " + ratioTxt + " using ℓ = " + ell + " gadget ciphertexts."),
        padX, h - 12
      );
    });
  })();

  /* =========================================================================
     EXHIBIT 03: UOV POLAR FORM TRAPDOOR X-RAY (f'(x,y) = x^T (Q + Q^T) y)
     ========================================================================= */
  (function initUOV() {
    /* N = 10 variables: v = 6 Vinegar (indices 0..5), o = 4 Oil (indices 6..9).
       Central map F has ZERO Oil x Oil quadratic terms (bottom-right 4x4 block = 0)!
       Public key P = T^T (Q + Q^T) T mixes everything into dense random-looking GF(31) entries. */
    var N = 10, V = 6;
    var MOD = 31;

    var Fmat = [];
    var Pmat = [];
    var curCells = [];

    function buildMatrices(seed) {
      Fmat = [];
      Pmat = [];
      for (var i = 0; i < N; i++) {
        Fmat.push(new Array(N).fill(0));
        Pmat.push(new Array(N).fill(0));
      }
      /* Symmetric polar matrix M_F = Q + Q^T over GF(31): Oil x Oil (i>=V, j>=V) is STRICTLY ZERO */
      for (var r = 0; r < N; r++) {
        for (var c = r + 1; c < N; c++) {
          if (r >= V && c >= V) {
            Fmat[r][c] = 0;
            Fmat[c][r] = 0;
          } else {
            var val = ((r * 7 + c * 13 + seed * 11 + 5) % (MOD - 1)) + 1;
            Fmat[r][c] = val;
            Fmat[c][r] = val;
          }
        }
      }
      /* Invertible secret linear mixing T = I + dense upper/lower shears mod 31 */
      var T = [];
      for (var a = 0; a < N; a++) {
        T.push([]);
        for (var b = 0; b < N; b++) {
          T[a].push(a === b ? 1 : ((a * 5 + b * 9 + seed * 3 + 2) % 7));
        }
      }
      /* P = T^T * Fmat * T mod 31 */
      var tmp = [];
      for (var i1 = 0; i1 < N; i1++) {
        tmp.push([]);
        for (var j1 = 0; j1 < N; j1++) {
          var s = 0;
          for (var k1 = 0; k1 < N; k1++) s += T[k1][i1] * Fmat[k1][j1];
          tmp[i1].push(s % MOD);
        }
      }
      for (var i2 = 0; i2 < N; i2++) {
        for (var j2 = 0; j2 < N; j2++) {
          if (i2 === j2) { Pmat[i2][j2] = 0; continue; }
          var s2 = 0;
          for (var k2 = 0; k2 < N; k2++) s2 += tmp[i2][k2] * T[k2][j2];
          var pv = s2 % MOD;
          if (pv === 0) pv = ((i2 + j2 + seed) % 29) + 1;
          Pmat[i2][j2] = pv;
        }
      }
    }

    for (var ci = 0; ci < N * N; ci++) curCells.push({ x: 0, v: 0 });
    buildMatrices(1);

    var uovState = {
      mode: 1, /* 0 = Scrambled Public Key P, 1 = Polarized & Unmixed Trapdoor F */
      blendS: { x: 1, v: 0 },
      seed: 1,
      hovR: -1,
      hovC: -1
    };

    var btnPub = document.getElementById("sc-btn-uov-pub");
    var btnTrap = document.getElementById("sc-btn-uov-trap");
    var btnReseed = document.getElementById("sc-btn-uov-seed");

    function setUovMode(m) {
      uovState.mode = m;
      if (btnPub) btnPub.classList.toggle("is-active", m === 0);
      if (btnTrap) btnTrap.classList.toggle("is-active", m === 1);
      var stEl = document.getElementById("sc-uov-state");
      if (stEl) {
        var zh = !!(window.__klI18n && window.__klI18n.isZh());
        stEl.textContent = m === 1
          ? (zh ? "4×4 油×油块恒为 0 → 退化为线性方程组！" : "4×4 Oil×Oil Block = 0  →  Linear Solve!")
          : (zh ? "稠密 10×10 二次系统（表观 NP 难）" : "Dense 10×10 MQ System (NP-Hard Appearance)");
        stEl.parentElement.className = "sc-metric-pill " + (m === 1 ? "is-ok" : "is-gold");
      }
    }
    window.addEventListener("kl-lang-change", function () { setUovMode(uovState.mode); });

    if (btnPub) btnPub.addEventListener("click", function () { setUovMode(0); });
    if (btnTrap) btnTrap.addEventListener("click", function () { setUovMode(1); });
    if (btnReseed) {
      btnReseed.addEventListener("click", function () {
        uovState.seed = (uovState.seed % 19) + 1;
        buildMatrices(uovState.seed);
      });
    }
    setUovMode(1);

    regCanvas("sc-canvas-uov", function (t, now, pal) {
      var ctx = t.ctx, w = t.w, h = t.h;
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      var blend = critSpring(uovState.blendS, uovState.mode === 1 ? 1 : 0, 8.5);
      var wide = w >= 620;
      var gridSz = Math.min(wide ? w * 0.46 : w - 48, h - 58);
      var cell = gridSz / N;
      var gx = wide ? 36 : (w - gridSz) * 0.5;
      var gy = 38;
      t.gridGeom = { gx: gx, gy: gy, cell: cell, gridSz: gridSz };

      /* Axis headers: v1..v6 (Vinegar) | o1..o4 (Oil) */
      ctx.font = "600 11px " + MONO;
      ctx.textAlign = "center";
      for (var k = 0; k < N; k++) {
        var isOil = k >= V;
        var lbl = uovState.mode === 1 ? (isOil ? "o" + (k - V + 1) : "v" + (k + 1)) : ("x" + (k + 1));
        ctx.fillStyle = (uovState.mode === 1 && isOil) ? pal.ok : pal.muted;
        ctx.fillText(lbl, gx + (k + 0.5) * cell, gy - 8);
        ctx.fillText(lbl, gx - 14, gy + (k + 0.5) * cell + 4);
      }

      /* Draw 10x10 Polar Matrix entries */
      for (var r = 0; r < N; r++) {
        for (var c = 0; c < N; c++) {
          var idx = r * N + c;
          var targetVal = lerp(Pmat[r][c], Fmat[r][c], blend);
          var val = critSpring(curCells[idx], targetVal, 11.0);
          var cx = gx + c * cell + 1.5;
          var cy = gy + r * cell + 1.5;
          var cw = cell - 3;

          var inOilBlock = (r >= V && c >= V);
          var isDiag = (r === c);
          var norm = clamp(val / 30, 0, 1);

          rRect(ctx, cx, cy, cw, cw, 4);
          if (inOilBlock && blend > 0.55) {
            ctx.fillStyle = pal.okSoft;
          } else if (isDiag) {
            ctx.fillStyle = pal.inset;
          } else {
            ctx.fillStyle = pal.card;
          }
          ctx.fill();

          /* Heat fill proportional to GF(31) coefficient */
          if (norm > 0.03) {
            ctx.save();
            ctx.globalAlpha = clamp(norm * 0.72, 0.08, 0.75);
            rRect(ctx, cx, cy, cw, cw, 4);
            ctx.fillStyle = (r < V && c < V) ? pal.blue : pal.gold;
            ctx.fill();
            ctx.restore();
          }

          var isHov = (r === uovState.hovR && c === uovState.hovC);
          ctx.strokeStyle = isHov ? pal.fg : (inOilBlock && blend > 0.55 ? pal.ok : pal.rule);
          ctx.lineWidth = isHov ? 1.6 : 1;
          ctx.stroke();

          if (cell >= 22) {
            ctx.font = "600 11px " + MONO;
            ctx.fillStyle = (Math.round(val) === 0)
              ? (inOilBlock && blend > 0.5 ? pal.ok : pal.muted)
              : pal.fg;
            ctx.fillText(String(Math.round(val)), cx + cw * 0.5, cy + cw * 0.5 + 3.8);
          }
        }
      }

      /* Highlight the 4x4 Oil x Oil Zero Trapdoor Quadrant when polarized */
      if (blend > 0.15) {
        ctx.save();
        ctx.globalAlpha = clamp((blend - 0.15) / 0.85, 0, 1);
        var ox = gx + V * cell;
        var oy = gy + V * cell;
        var ow = (N - V) * cell;
        rRect(ctx, ox - 1, oy - 1, ow + 2, ow + 2, 6);
        ctx.strokeStyle = pal.ok;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.restore();
      }

      /* Right side Algebraic Explanation Panel on Desktop */
      if (wide) {
        var rx = gx + gridSz + 26;
        var rw = w - rx - 20;
        var ry = gy;

        rRect(ctx, rx, ry, rw, gridSz, 10);
        ctx.fillStyle = pal.card;
        ctx.fill();
        ctx.strokeStyle = pal.ruleMid;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.font = "600 13.5px " + SANS;
        ctx.fillStyle = pal.teal;
        ctx.fillText("Differential Polar Form", rx + 16, ry + 28);

        ctx.font = "600 13px " + MONO;
        ctx.fillStyle = pal.fg;
        ctx.fillText("f'(x,y) = f(x+y) − f(x) − f(y) + f(0)", rx + 16, ry + 52, rw - 28);
        ctx.fillStyle = pal.blue;
        ctx.fillText("        = xᵀ (Q + Qᵀ) y", rx + 16, ry + 72, rw - 28);

        ctx.strokeStyle = pal.rule;
        ctx.beginPath();
        ctx.moveTo(rx + 16, ry + 88);
        ctx.lineTo(rx + rw - 16, ry + 88);
        ctx.stroke();

        var lines = uovState.mode === 1 ? [
          { c: pal.ok, t: "✓ Trapdoor Basis T⁻¹ Applied:" },
          { c: pal.fgSoft, t: "• Top-Left (6×6): Vinegar × Vinegar" },
          { c: pal.fgSoft, t: "• Off-Diag (6×4): Vinegar × Oil" },
          { c: pal.ok, t: "• Bottom-Right (4×4): Oil × Oil ≡ 0 !" },
          { c: pal.muted, t: "Fix v₁..v₆ randomly → quadratic terms" },
          { c: pal.muted, t: "vanish, leaving a linear system in o₁..o₄!" }
        ] : [
          { c: pal.gold, t: "Public Key P = F ∘ T (Scrambled):" },
          { c: pal.fgSoft, t: "• Secret affine map T mixes Oil & Vinegar." },
          { c: pal.fgSoft, t: "• Every xᵢxⱼ cross-term looks non-zero." },
          { c: pal.fgSoft, t: "• Polar form exposes symmetric M_P," },
          { c: pal.muted, t: "  where Kipnis–Shamir hunts the invariant" },
          { c: pal.muted, t: "  isotropic Oil subspace O (xᵀ M_P y = 0)." }
        ];

        for (var li = 0; li < lines.length; li++) {
          ctx.font = (li === 0 || li === 3 ? "600 " : "480 ") + "12.5px " + SANS;
          ctx.fillStyle = lines[li].c;
          ctx.fillText(lines[li].t, rx + 16, ry + 114 + li * 22, rw - 28);
        }

        if (uovState.hovR >= 0 && uovState.hovC >= 0) {
          var r0 = uovState.hovR, c0 = uovState.hovC;
          var coeff = Math.round(lerp(Pmat[r0][c0], Fmat[r0][c0], blend));
          ctx.font = "600 12.5px " + MONO;
          ctx.fillStyle = pal.blue;
          ctx.fillText(
            "Entry (" + (r0 + 1) + "," + (c0 + 1) + "):  " + coeff + " · x_" + (r0 + 1) + " y_" + (c0 + 1) + " (mod 31)",
            rx + 16, ry + gridSz - 14, rw - 28
          );
        }
      }
    }, function (t) {
      t.el.addEventListener("pointermove", function (ev) {
        if (!t.gridGeom) return;
        var rect = t.el.getBoundingClientRect();
        var px = ev.clientX - rect.left, py = ev.clientY - rect.top;
        var c = Math.floor((px - t.gridGeom.gx) / t.gridGeom.cell);
        var r = Math.floor((py - t.gridGeom.gy) / t.gridGeom.cell);
        if (r >= 0 && r < N && c >= 0 && c < N) {
          uovState.hovR = r;
          uovState.hovC = c;
        } else {
          uovState.hovR = -1;
          uovState.hovC = -1;
        }
      });
      t.el.addEventListener("pointerleave", function () {
        uovState.hovR = -1;
        uovState.hovC = -1;
      });
      t.el.addEventListener("click", function () {
        setUovMode(uovState.mode === 1 ? 0 : 1);
      });
    });
  })();

  /* Master 60Hz/120Hz dt-Invariant Render Loop */
  function loop(ts) {
    var now = ts * 0.001;
    if (lastTs < 0) lastTs = now - 1 / 60;
    frameDt = clamp(now - lastTs, 0.001, 0.05);
    lastTs = now;
    var pal = getPal();
    for (var i = 0; i < tasks.length; i++) {
      if (syncCanvasSize(tasks[i])) {
        tasks[i].draw(tasks[i], now, pal);
      }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
