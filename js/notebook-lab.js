/* =========================================================================
   Visual-First Exhibition & Mathematical Cinema Engine (notebook-lab.js)
   - 12 distinct interactive visual worlds (Hero Voronoi + Figs. 1 to 11)
   - Unified warm archival vellum (Light) & mineral slate (Dark) surfaces
   - Strict >= 13px proportional & tabular canvas typography (zero ASCII art)
   - Autonomous narrative loops + tactile drag/scrub/click/hover controls
   ========================================================================= */
(function () {
  "use strict";

  /* -----------------------------------------------------------------------
     1. THEME DETECTION & HARMONIZED ARCHIVAL MINERAL PALETTE
     ----------------------------------------------------------------------- */
  function isDarkTheme() {
    var b = document.body;
    if (!b) return false;
    var cur = b.getAttribute("data-current-color-scheme") || b.getAttribute("data-color-scheme") || "auto";
    if (cur === "dark") return true;
    if (cur === "light") return false;
    return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  }

  function getPalette(dark) {
    return dark ? {
      dark: true,
      figBg: "#141a24",
      figInset: "#192230",
      cardBg: "#121720",
      fg: "#eceff4",
      fgSoft: "#b8c2d1",
      muted: "#8895a7",
      rule: "rgba(255, 255, 255, 0.09)",
      ruleMid: "rgba(255, 255, 255, 0.17)",
      ruleStrong: "rgba(236, 239, 244, 0.34)",
      ghost: "rgba(148, 163, 184, 0.14)",
      blue: "#7aa2f7",
      blueSoft: "rgba(122, 162, 247, 0.16)",
      teal: "#4fd1c5",
      tealSoft: "rgba(79, 209, 197, 0.16)",
      gold: "#e0af68",
      goldSoft: "rgba(224, 175, 104, 0.19)",
      ok: "#56d39a",
      okSoft: "rgba(86, 211, 154, 0.16)",
      rose: "#f4728c",
      roseSoft: "rgba(244, 114, 140, 0.17)"
    } : {
      dark: false,
      figBg: "#f4f3ee",
      figInset: "#eae8e0",
      cardBg: "#ffffff",
      fg: "#161920",
      fgSoft: "#3f4654",
      muted: "#68707e",
      rule: "rgba(22, 25, 32, 0.09)",
      ruleMid: "rgba(22, 25, 32, 0.16)",
      ruleStrong: "rgba(22, 25, 32, 0.30)",
      ghost: "rgba(104, 112, 126, 0.14)",
      blue: "#1e40af",
      blueSoft: "rgba(30, 64, 175, 0.10)",
      teal: "#0f6e66",
      tealSoft: "rgba(15, 110, 102, 0.12)",
      gold: "#9a5b13",
      goldSoft: "rgba(154, 91, 19, 0.14)",
      ok: "#166534",
      okSoft: "rgba(22, 101, 52, 0.12)",
      rose: "#9f1239",
      roseSoft: "rgba(159, 18, 57, 0.11)"
    };
  }

  /* -----------------------------------------------------------------------
     2. TYPOGRAPHIC, EASING & GEOMETRIC CANVAS HELPERS
     ----------------------------------------------------------------------- */
  var SANS = '"Inter", "KL Inter Local", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Noto Sans CJK SC", sans-serif';
  var SERIF = '"Newsreader", "KL Garamond Local", "STIX", Georgia, serif';
  var MONO = '"JetBrains Mono", "SF Mono", ui-monospace, Menlo, Consolas, monospace';

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(e0, e1, x) {
    var t = clamp((x - e0) / Math.max(1e-6, e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function easeInOutCubic(x) {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }
  function easeOutCubic(x) {
    return 1 - Math.pow(1 - x, 3);
  }

  /* Frame-rate-independent dt (120Hz ProMotion & 60Hz invariant) */
  var frameDt = 1 / 60;
  var lastTickNow = -1;

  function dampVal(cur, target, lambda) {
    return cur + (target - cur) * (1 - Math.exp(-(lambda || 8) * frameDt));
  }

  /* Exact analytical critically-damped spring: zero overshoot, dt-invariant */
  function critSpring(st, target, omega) {
    var w = omega || 9.2;
    var dt = frameDt;
    var e0 = st.x - target;
    var v0 = st.v || 0;
    var expTerm = Math.exp(-w * dt);
    var c1 = v0 + w * e0;
    st.x = target + (e0 + c1 * dt) * expTerm;
    st.v = (v0 - c1 * w * dt) * expTerm;
    return st.x;
  }

  function springStep(st, target, k) {
    var omega = 9.4 * Math.sqrt(clamp((k || 0.11) / 0.11, 0.25, 4.5));
    return critSpring(st, target, omega);
  }

  function angleSpringStep(st, target, k) {
    var diff = target - st.x;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    var adjTarget = st.x + diff;
    var omega = 8.8 * Math.sqrt(clamp((k || 0.09) / 0.09, 0.25, 4.5));
    return critSpring(st, adjTarget, omega);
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

  function drawArrow(ctx, x1, y1, x2, y2, color, lw) {
    var ang = Math.atan2(y2 - y1, x2 - x1);
    var head = 7;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 1.9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(ang - 0.44), y2 - head * Math.sin(ang - 0.44));
    ctx.lineTo(x2 - head * Math.cos(ang + 0.44), y2 - head * Math.sin(ang + 0.44));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* Draws clean typeset base^exp + suffix without <13px main glyph issues */
  function drawPowLabel(ctx, prefix, base, exp, suffix, x, y, color, align) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    var fMain = "560 13px " + SANS;
    var fSup = "600 10.5px " + SANS;
    ctx.font = fMain;
    var wPre = prefix ? ctx.measureText(prefix).width : 0;
    var wBase = ctx.measureText(base).width;
    var wSuf = suffix ? ctx.measureText(suffix).width : 0;
    ctx.font = fSup;
    var wExp = ctx.measureText(exp).width;
    var total = wPre + wBase + wExp + wSuf + 1;
    var sx = align === "right" ? x - total : (align === "center" ? x - total * 0.5 : x);
    ctx.font = fMain;
    if (prefix) ctx.fillText(prefix, sx, y);
    ctx.fillText(base, sx + wPre, y);
    ctx.font = fSup;
    ctx.fillText(exp, sx + wPre + wBase + 0.5, y - 4.8);
    if (suffix) {
      ctx.font = fMain;
      ctx.fillText(suffix, sx + wPre + wBase + wExp + 1.5, y);
    }
    ctx.restore();
  }

  /* -----------------------------------------------------------------------
     3. USER-CONTROLLED INTERACTIVE MODE REGISTRY & PINNING
     ----------------------------------------------------------------------- */
  var visModes = {
    p1: 1,
    p2: 1,
    p4: 1,
    p5: 1,
    p6: 1,
    p7: 1,
    p8: 0,
    a1: 1,
    a2: 1
  };
  var visPinnedUntil = {};
  var waferState = { pinnedIdx: 38, pinnedUntil: 0, hoveredIdx: -1, pulseStart: 0, routeByIdx: {} };

  /* Liquid sliding active pill indicator for .kl-seg-group and .kl-plate-tabs */
  function syncLiquidGroup(grp, immediate) {
    if (!grp) return;
    var thumb = grp.querySelector(":scope > .kl-liquid-thumb");
    if (!thumb) {
      thumb = document.createElement("span");
      thumb.className = "kl-liquid-thumb";
      thumb.setAttribute("aria-hidden", "true");
      grp.insertBefore(thumb, grp.firstChild);
    }
    var act = grp.querySelector(":scope > .kl-seg-btn.active, :scope > .kl-plate-tab.active");
    if (!act || act.offsetWidth <= 0 || act.offsetHeight <= 0) {
      thumb.style.opacity = "0";
      grp.classList.remove("kl-has-liquid");
      return;
    }
    if (immediate) {
      thumb.style.transition = "none";
    }
    grp.classList.add("kl-has-liquid");
    thumb.style.width = act.offsetWidth + "px";
    thumb.style.height = act.offsetHeight + "px";
    thumb.style.transform = "translate3d(" + act.offsetLeft + "px, " + act.offsetTop + "px, 0)";
    thumb.style.opacity = "1";
    if (immediate) {
      void thumb.offsetWidth;
      thumb.style.transition = "";
    }
  }

  function syncAllLiquidPills(immediate) {
    var grps = document.querySelectorAll(".kl-seg-group, .kl-plate-tabs");
    for (var i = 0; i < grps.length; i++) syncLiquidGroup(grps[i], immediate);
  }

  function syncSwitchUI(key, val) {
    var btns = document.querySelectorAll('[data-vis-target="' + key + '"]');
    for (var i = 0; i < btns.length; i++) {
      var bVal = parseInt(btns[i].getAttribute("data-vis-val"), 10);
      btns[i].classList.toggle("active", bVal === val);
      var pGrp = btns[i].closest(".kl-plate-tabs, .kl-seg-group");
      if (pGrp) syncLiquidGroup(pGrp, false);
    }
  }

  function syncWaferJumpPills(dIdx) {
    var all = document.querySelectorAll(".wafer-jump");
    for (var i = 0; i < all.length; i++) {
      var bIdx = parseInt(all[i].getAttribute("data-die"), 10);
      all[i].classList.toggle("active", bIdx === dIdx);
    }
  }

  function selectWaferDie(dIdx, forceRoute) {
    waferState.pinnedIdx = dIdx;
    waferState.pinnedUntil = performance.now() * 0.001 + 25;
    waferState.pulseStart = performance.now() * 0.001;
    syncWaferJumpPills(dIdx);
    if (forceRoute !== false) {
      var rt = waferState.routeByIdx[dIdx] || "A";
      var targetMode = rt === "B" ? 0 : 1;
      visModes.a1 = targetMode;
      visPinnedUntil.a1 = performance.now() * 0.001 + 25;
      syncSwitchUI("a1", targetMode);
    }
  }

  document.addEventListener("click", function (e) {
    var jb = e.target.closest(".wafer-jump");
    if (jb) {
      var dIdx = parseInt(jb.getAttribute("data-die"), 10);
      if (!isNaN(dIdx)) {
        selectWaferDie(dIdx, true);
      }
      return;
    }

    var rvec = e.target.closest("[data-rsa-vec]");
    if (rvec) {
      e.stopPropagation();
      var rv = parseInt(rvec.getAttribute("data-rsa-vec"), 10);
      if (!isNaN(rv)) {
        visModes.p8 = rv;
        visPinnedUntil.p8 = performance.now() * 0.001 + 20;
        syncSwitchUI("p8", rv);
        var allRsa = document.querySelectorAll("[data-rsa-vec]");
        for (var ri = 0; ri < allRsa.length; ri++) {
          allRsa[ri].classList.toggle("is-active", parseInt(allRsa[ri].getAttribute("data-rsa-vec"), 10) === rv);
        }
        if (typeof setPubAccOpen === "function") setPubAccOpen("pub-08", true);
      }
      return;
    }

    var tab = e.target.closest("[data-vis-target]");
    if (tab) {
      var k = tab.getAttribute("data-vis-target");
      var v = parseInt(tab.getAttribute("data-vis-val"), 10);
      if (visModes[k] !== undefined) {
        visModes[k] = v;
        visPinnedUntil[k] = performance.now() * 0.001 + 15;
        syncSwitchUI(k, v);
        if (k === "a1") {
          var curRt = waferState.routeByIdx[waferState.pinnedIdx] || "A";
          if (v === 0 && curRt !== "B") {
            selectWaferDie(36, false);
          } else if (v === 1 && curRt !== "A") {
            selectWaferDie(38, false);
          }
        }
      }
      return;
    }

    var cv = e.target.closest(".kl-vis-canvas");
    if (cv) {
      if (cv.getAttribute("data-suppress-click") === "1") {
        cv.setAttribute("data-suppress-click", "0");
        return;
      }
      if (cv.id === "vis-ai-01" && waferState.hoveredIdx !== -1) {
        selectWaferDie(waferState.hoveredIdx, true);
        return;
      }
      var plate = cv.closest(".kl-plate");
      var firstTab = plate && plate.querySelector("[data-vis-target]");
      if (firstTab) {
        var tk = firstTab.getAttribute("data-vis-target");
        if (visModes[tk] !== undefined) {
          var nv = tk === "p8" ? ((visModes.p8 + 1) % 3) : (visModes[tk] === 1 ? 0 : 1);
          visModes[tk] = nv;
          visPinnedUntil[tk] = performance.now() * 0.001 + 15;
          syncSwitchUI(tk, nv);
        }
      }
    }
  });

  /* -----------------------------------------------------------------------
     4. CANVAS TASK REGISTRY & VISIBILITY CULLING
     ----------------------------------------------------------------------- */
  var canvasTasks = [];

  function registerCanvas(id, drawFn, setupFn) {
    var el = document.getElementById(id);
    if (!el) return null;
    var ctx = el.getContext("2d");
    var task = {
      id: id,
      el: el,
      ctx: ctx,
      w: 0,
      h: 0,
      dpr: 1,
      visible: true,
      hover: false,
      mx: 0.5,
      my: 0.5,
      draw: drawFn
    };
    if (setupFn) setupFn(task);

    el.addEventListener("pointerenter", function () { task.hover = true; });
    el.addEventListener("pointerleave", function () { task.hover = false; });
    el.addEventListener("pointermove", function (ev) {
      var r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        task.mx = clamp((ev.clientX - r.left) / r.width, 0, 1);
        task.my = clamp((ev.clientY - r.top) / r.height, 0, 1);
      }
    });

    canvasTasks.push(task);
    return task;
  }

  /* Native cohesive Canvas math typography (matches SANS UI, no serif DOM clash) */
  function hasKaTeX() {
    return typeof window !== "undefined" && window.katex && typeof window.katex.render === "function";
  }

  function drawMathRuns(ctx, runs, x, y, opts) {
    opts = opts || {};
    var sz = opts.size || 13;
    var subSz = opts.subSize || Math.round(sz * 0.76 * 10) / 10;
    var sup2Sz = Math.round(sz * 0.64 * 10) / 10;
    var baseColor = opts.color || "#111";
    var wt = opts.weight || "600";
    var fam = opts.font || SANS;
    var align = opts.align || "left";
    var maxW = opts.maxWidth || 0;

    function fontFor(r) {
      var s = r.sup2 ? sup2Sz : ((r.sub || r.sup) ? subSz : sz);
      var style = r.i ? "italic " : "";
      var w = r.w || wt;
      return style + w + " " + s + "px " + (r.mono ? MONO : (r.fam || fam));
    }

    function measureSeq(seq) {
      var tot = 0;
      for (var i = 0; i < seq.length; i++) {
        var r = seq[i];
        if (r.sqrt) {
          tot += sz * 0.64 + measureSeq(r.sqrt) + 2.5;
        } else {
          ctx.font = fontFor(r);
          tot += ctx.measureText(r.t).width + (r.pad || 0);
        }
      }
      return tot;
    }

    var totalW = measureSeq(runs);
    if (opts.measureOnly) return totalW;
    if (maxW > 0 && totalW > maxW && opts.minSize && sz > opts.minSize) {
      var scaled = Math.max(opts.minSize, sz * (maxW / totalW) * 0.96);
      return drawMathRuns(ctx, runs, x, y, {
        size: scaled,
        color: baseColor,
        weight: wt,
        font: fam,
        align: align,
        maxWidth: 0
      });
    }

    var curX = align === "center" ? x - totalW * 0.5 : (align === "right" ? x - totalW : x);

    function paintSeq(seq) {
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      for (var i = 0; i < seq.length; i++) {
        var r = seq[i];
        if (r.sqrt) {
          var radW = sz * 0.64;
          var innerStart = curX + radW;
          var innerW = measureSeq(r.sqrt);
          var roofY = y - sz * (r.tall ? 1.04 : 0.94);
          ctx.save();
          ctx.strokeStyle = r.c || baseColor;
          ctx.lineWidth = Math.max(1.15, sz * 0.095);
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.beginPath();
          ctx.moveTo(curX + 0.6, y - sz * 0.34);
          ctx.lineTo(curX + radW * 0.25, y - sz * 0.40);
          ctx.lineTo(curX + radW * 0.52, y + sz * 0.14);
          ctx.lineTo(curX + radW * 0.88, roofY);
          ctx.lineTo(innerStart + innerW + 2, roofY);
          ctx.stroke();
          ctx.restore();
          curX = innerStart;
          paintSeq(r.sqrt);
          curX += 2.5;
        } else {
          ctx.font = fontFor(r);
          ctx.fillStyle = r.c || baseColor;
          var dy = r.sup2 ? -sz * 0.56 : (r.sup ? -sz * 0.34 : (r.sub ? sz * 0.20 : 0));
          ctx.fillText(r.t, curX, y + dy);
          curX += ctx.measureText(r.t).width + (r.pad || 0);
        }
      }
    }

    ctx.save();
    paintSeq(runs);
    ctx.restore();
    return totalW;
  }

  function renderAllMath() {
    if (!hasKaTeX()) return;
    var els = document.querySelectorAll("[data-tex]");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.getAttribute("data-tex-done") === "1") continue;
      var tex = el.getAttribute("data-tex");
      try {
        window.katex.render(tex, el, { throwOnError: false, displayMode: false });
        el.setAttribute("data-tex-done", "1");
      } catch (err) {}
    }
    if (typeof window.renderMathInElement === "function") {
      try {
        window.renderMathInElement(document.body, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false },
            { left: "\\(", right: "\\)", display: false },
            { left: "\\[", right: "\\]", display: true }
          ],
          ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"],
          ignoredClasses: ["kl-bib-pre"],
          throwOnError: false
        });
      } catch (err) {}
    }
  }
  window.__klRenderMath = renderAllMath;
  window.__klSyncLiquidPills = syncAllLiquidPills;

  function isZhLang() {
    return !!(window.__klI18n && window.__klI18n.isZh());
  }
  function tr(en, zh) {
    return isZhLang() ? zh : en;
  }

  function resizeTask(task) {
    var r = task.el.getBoundingClientRect();
    var w = Math.round(r.width);
    var h = Math.round(r.height);
    if (w <= 0 || h <= 0) return false;
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    if (task.w !== w || task.h !== h || task.dpr !== dpr) {
      task.w = w;
      task.h = h;
      task.dpr = dpr;
      task.el.width = Math.round(w * dpr);
      task.el.height = Math.round(h * dpr);
    }
    task.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }

  function wakeVisibleCanvases() {
    var vh = window.innerHeight || document.documentElement.clientHeight || 900;
    var now = performance.now() * 0.001;
    var pal = null;
    for (var i = 0; i < canvasTasks.length; i++) {
      var task = canvasTasks[i];
      if (task.drawerClosed) continue;
      var target = task.obsTarget || (task.el.closest && task.el.closest(".kl-pub-acc")) || task.el;
      var r = target.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.bottom >= -320 && r.top <= vh + 320) {
        if (!task.visible) {
          task.visible = true;
          if (!pal) pal = getPalette(isDarkTheme());
          if (resizeTask(task)) task.draw(task, now, pal);
        }
      }
    }
  }

  if ("IntersectionObserver" in window) {
    var visObs = new IntersectionObserver(function (entries) {
      var now = performance.now() * 0.001;
      var pal = null;
      for (var i = 0; i < entries.length; i++) {
        var ent = entries[i];
        for (var j = 0; j < canvasTasks.length; j++) {
          if (canvasTasks[j].obsTarget === ent.target) {
            var tkVis = canvasTasks[j];
            tkVis.visible = ent.isIntersecting;
            if (ent.isIntersecting && !tkVis.drawerClosed) {
              if (!pal) pal = getPalette(isDarkTheme());
              if (resizeTask(tkVis)) tkVis.draw(tkVis, now, pal);
            }
          }
        }
      }
    }, { rootMargin: "320px 0px" });

    function attachCanvasObservers() {
      for (var k = 0; k < canvasTasks.length; k++) {
        var tk = canvasTasks[k];
        if (tk._observed) continue;
        tk.obsTarget = (tk.el.closest && tk.el.closest(".kl-pub-acc")) || tk.el;
        visObs.observe(tk.obsTarget);
        tk._observed = true;
      }
      wakeVisibleCanvases();
    }

    if (document.readyState === "complete") {
      setTimeout(attachCanvasObservers, 0);
    } else {
      window.addEventListener("load", attachCanvasObservers);
    }
  }


  /* -----------------------------------------------------------------------
     5. HERO & LATTICE STAGE HELPERS (SCOPED TO MODULE 10)
     ----------------------------------------------------------------------- */
  (function initHeroAndLatticeStages() {
    var rgbCache = {};
    function hexRgba(hex, alpha) {
      if (!hex || hex.charAt(0) !== "#" || hex.length !== 7) return hex || "transparent";
      var rgb = rgbCache[hex];
      if (!rgb) {
        rgb = parseInt(hex.slice(1, 3), 16) + "," +
              parseInt(hex.slice(3, 5), 16) + "," +
              parseInt(hex.slice(5, 7), 16);
        rgbCache[hex] = rgb;
      }
      return "rgba(" + rgb + "," + clamp(alpha, 0, 1).toFixed(3) + ")";
    }

    function drawGlassPill(ctx, x, y, text, accent, pal, opts) {
      opts = opts || {};
      var align = opts.align || "left";
      var padX = opts.padX || 10;
      var dot = opts.dot !== false;
      var h = opts.h || 24;
      ctx.save();
      ctx.font = opts.font || ("580 13px " + SANS);
      var tw = ctx.measureText(text).width;
      var dotW = dot ? 12 : 0;
      var pw = Math.ceil(tw + padX * 2 + dotW);
      var px = align === "right" ? x - pw : (align === "center" ? x - pw * 0.5 : x);
      var py = y;

      rRect(ctx, px, py, pw, h, h * 0.5);
      ctx.fillStyle = hexRgba(pal.cardBg, pal.dark ? 0.72 : 0.84);
      ctx.fill();
      ctx.strokeStyle = hexRgba(accent, pal.dark ? 0.34 : 0.28);
      ctx.lineWidth = 1;
      ctx.stroke();

      if (dot) {
        var dx = px + padX + 3.5;
        var dy = py + h * 0.5;
        ctx.fillStyle = hexRgba(accent, 0.28);
        ctx.beginPath();
        ctx.arc(dx, dy, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(dx, dy, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = opts.textColor || accent;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(text, px + padX + dotW, py + h * 0.5 + 0.5);
      ctx.restore();
      return { x: px, y: py, w: pw, h: h };
    }

    function drawMathPill(ctx, x, y, runs, accent, pal, opts) {
      opts = opts || {};
      var align = opts.align || "left";
      var padX = opts.padX || 10;
      var dot = opts.dot !== false;
      var h = opts.h || 25;
      var sz = opts.size || 13;
      var wt = opts.weight || "580";
      ctx.save();
      var tw = drawMathRuns(ctx, runs, 0, 0, { size: sz, weight: wt, font: SANS, measureOnly: true });
      var dotW = dot ? 12 : 0;
      var pw = Math.ceil(tw + padX * 2 + dotW);
      var px = align === "right" ? x - pw : (align === "center" ? x - pw * 0.5 : x);
      var py = y;

      rRect(ctx, px, py, pw, h, h * 0.5);
      ctx.fillStyle = hexRgba(pal.cardBg, pal.dark ? 0.82 : 0.92);
      ctx.fill();
      ctx.strokeStyle = hexRgba(accent, pal.dark ? 0.36 : 0.30);
      ctx.lineWidth = 1;
      ctx.stroke();

      if (dot) {
        var dx = px + padX + 3.5;
        var dy = py + h * 0.5;
        ctx.fillStyle = hexRgba(accent, 0.28);
        ctx.beginPath();
        ctx.arc(dx, dy, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(dx, dy, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }

      drawMathRuns(ctx, runs, px + padX + dotW, py + h * 0.5 + sz * 0.34, {
        size: sz,
        weight: wt,
        color: opts.textColor || accent,
        font: SANS
      });
      ctx.restore();
      return { x: px, y: py, w: pw, h: h };
    }

    function drawBackdropText(ctx, text, x, y, color, pal, font, align) {
      ctx.save();
      ctx.font = font;
      ctx.textAlign = align || "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 4.2;
      ctx.lineJoin = "round";
      ctx.strokeStyle = hexRgba(pal.figBg, pal.dark ? 0.88 : 0.92);
      ctx.strokeText(text, x, y);
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
      ctx.restore();
    }

    /* ---------------------------------------------------------------------
       5A. HERO: 3D A3* VORONOI DUAL CRYSTAL HALO (288x288)
       --------------------------------------------------------------------- */
    (function initHeroVoronoi() {
      var heroEl = document.getElementById("hero");
      var V = [];
      var vLookup = {};
      var perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
      for (var pi = 0; pi < perms.length; pi++) {
        var p = perms[pi], signs = [-1, 1];
        for (var s1 = 0; s1 < 2; s1++) {
          for (var s2 = 0; s2 < 2; s2++) {
            var v = [0, 0, 0];
            v[p[1]] = signs[s1];
            v[p[2]] = 2 * signs[s2];
            vLookup[v[0] + "," + v[1] + "," + v[2]] = V.length;
            V.push(v);
          }
        }
      }

      function vIdx(x, y, z) {
        return vLookup[x + "," + y + "," + z];
      }

      var E = [];
      for (var i = 0; i < V.length; i++) {
        for (var j = i + 1; j < V.length; j++) {
          var dx = V[i][0] - V[j][0], dy = V[i][1] - V[j][1], dz = V[i][2] - V[j][2];
          if (dx * dx + dy * dy + dz * dz === 2) E.push([i, j]);
        }
      }

      /* Build exact 14 faces of the A3* Voronoi cell (truncated octahedron):
         6 square faces + 8 regular hexagonal faces with outward normals */
      var F = [];
      function ensureOutward(verts, nx, ny, nz) {
        var a = V[verts[0]], b = V[verts[1]], c = V[verts[2]];
        var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
        var wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
        var cx = uy * wz - uz * wy;
        var cy = uz * wx - ux * wz;
        var cz = ux * wy - uy * wx;
        if (cx * nx + cy * ny + cz * nz < 0) verts.reverse();
        return verts;
      }

      /* 6 Square faces at +/-2 along each coordinate axis */
      var sqDefs = [
        { n: [1, 0, 0], pts: [[2, 1, 0], [2, 0, 1], [2, -1, 0], [2, 0, -1]] },
        { n: [-1, 0, 0], pts: [[-2, 1, 0], [-2, 0, -1], [-2, -1, 0], [-2, 0, 1]] },
        { n: [0, 1, 0], pts: [[1, 2, 0], [0, 2, -1], [-1, 2, 0], [0, 2, 1]] },
        { n: [0, -1, 0], pts: [[1, -2, 0], [0, -2, 1], [-1, -2, 0], [0, -2, -1]] },
        { n: [0, 0, 1], pts: [[1, 0, 2], [0, 1, 2], [-1, 0, 2], [0, -1, 2]] },
        { n: [0, 0, -1], pts: [[1, 0, -2], [0, -1, -2], [-1, 0, -2], [0, 1, -2]] }
      ];
      for (var sqi = 0; sqi < sqDefs.length; sqi++) {
        var sd = sqDefs[sqi];
        var sv = [];
        for (var k = 0; k < 4; k++) sv.push(vIdx(sd.pts[k][0], sd.pts[k][1], sd.pts[k][2]));
        F.push({
          type: "sq",
          n: sd.n,
          v: ensureOutward(sv, sd.n[0], sd.n[1], sd.n[2]),
          c: [sd.n[0] * 2, sd.n[1] * 2, sd.n[2] * 2]
        });
      }

      /* 8 Regular hexagonal faces with sx*x + sy*y + sz*z = 3 */
      var invS3 = 1 / Math.sqrt(3);
      for (var sx = -1; sx <= 1; sx += 2) {
        for (var sy = -1; sy <= 1; sy += 2) {
          for (var sz = -1; sz <= 1; sz += 2) {
            var hv = [
              vIdx(2 * sx, sy, 0),
              vIdx(sx, 2 * sy, 0),
              vIdx(0, 2 * sy, sz),
              vIdx(0, sy, 2 * sz),
              vIdx(sx, 0, 2 * sz),
              vIdx(2 * sx, 0, sz)
            ];
            var nx = sx * invS3, ny = sy * invS3, nz = sz * invS3;
            F.push({
              type: "hex",
              n: [nx, ny, nz],
              v: ensureOutward(hv, nx, ny, nz),
              c: [sx, sy, sz]
            });
          }
        }
      }

      /* Precompute connected geodesic hexagonal rings for teleport-free pulses */
      var geoLoops = [];
      for (var gli = 6; gli < F.length; gli++) {
        if (F[gli].type === "hex") geoLoops.push(F[gli].v);
      }

      var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

      var state = {
        hover: false,
        hoverW: 0,
        hx: 0.5,
        hy: 0.5,
        shx: 0.5,
        shy: 0.5,
        pillarTone: -1,
        pillarW: 0,
        yawS: { x: 0.48, v: 0 },
        pitchS: { x: 0.34, v: 0 },
        rollS: { x: 0.0, v: 0 },
        scaleS: { x: reduceMotion ? 1.0 : 0.965, v: 0 },
        focusS: { x: reduceMotion ? 0.0 : 1.0, v: 0 },
        introHoldUntil: reduceMotion ? 0 : -1,
        lastAppliedF: -1,
        lastFilterNone: false,
        pHover: false,
        pHoverW: 0,
        pTargetRx: 0,
        pTargetRy: 0,
        pRx: 0,
        pRy: 0,
        dragging: false,
        dragMoved: false,
        downX: 0,
        downY: 0,
        crystalOnly: false,
        lastX: 0,
        lastY: 0,
        spinYaw: 0,
        spinPitch: 0,
        velYaw: reduceMotion ? 0 : 0.065,
        velPitch: 0
      };

      var stageWrap = document.getElementById("hero-voronoi-stage");
      var portraitFrame = stageWrap && stageWrap.querySelector(".kl-portrait-frame");
      var capBtn = document.querySelector("[data-voronoi-xray]");
      var frontEl = document.getElementById("hero-voronoi-front");
      var fctx = frontEl ? frontEl.getContext("2d") : null;
      var frontDims = { w: 0, h: 0, dpr: 1 };
      var lastClickToggleAt = 0;

      function applyPortraitOpticalFocus(f, force) {
        if (!portraitFrame) return;
        var tiltDiff = Math.abs(state.pRx - (state._apRx || 0)) + Math.abs(state.pRy - (state._apRy || 0)) + Math.abs(state.pHoverW - (state._apHw || 0));
        if (!force && Math.abs(f - state.lastAppliedF) <= 0.0008 && tiltDiff <= 0.0015) return;
        state.lastAppliedF = f;
        state._apRx = state.pRx;
        state._apRy = state.pRy;
        state._apHw = state.pHoverW;

        portraitFrame.style.opacity = (1 - f * 0.87).toFixed(3);
        var baseScale = 1 - f * 0.085;
        var hoverBoost = 1 + state.pHoverW * (1 - f) * 0.014;
        portraitFrame.style.setProperty("--crystal-scale", (baseScale * hoverBoost).toFixed(4));
        portraitFrame.style.setProperty("--rx", state.pRx.toFixed(2) + "deg");
        portraitFrame.style.setProperty("--ry", state.pRy.toFixed(2) + "deg");

        if (f < 0.006) {
          if (!state.lastFilterNone) {
            portraitFrame.style.filter = "none";
            state.lastFilterNone = true;
          }
        } else {
          portraitFrame.style.filter = "blur(" + (f * 13.5).toFixed(2) + "px) saturate(" + (1 + f * 0.28).toFixed(2) + ")";
          state.lastFilterNone = false;
        }
      }

      /* Apply initial entrance optical state immediately before first paint */
      applyPortraitOpticalFocus(clamp(state.focusS.x, 0, 1), true);

      function toggleCrystalXray(withImpulse) {
        state.introHoldUntil = 0;
        state.crystalOnly = !state.crystalOnly;
        if (stageWrap) stageWrap.classList.toggle("is-crystal-focus", state.crystalOnly);
        if (capBtn) capBtn.setAttribute("aria-pressed", state.crystalOnly ? "true" : "false");
        if (portraitFrame) {
          portraitFrame.style.pointerEvents = state.crystalOnly ? "none" : "";
          if (state.crystalOnly) {
            state.pHover = false;
            state.pTargetRx = 0;
            state.pTargetRy = 0;
          }
        }
        if (withImpulse !== false) {
          state.velYaw += 0.052;
          state.velPitch += 0.018;
        }
      }

      if (capBtn) {
        capBtn.addEventListener("click", function () {
          toggleCrystalXray(true);
        });
      }

      if (portraitFrame) {
        portraitFrame.addEventListener("click", function () {
          toggleCrystalXray(true);
        });
        portraitFrame.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            toggleCrystalXray(true);
          }
        });
        portraitFrame.addEventListener("pointerenter", function () {
          state.pHover = true;
        });
        portraitFrame.addEventListener("pointermove", function (ev) {
          var r = portraitFrame.getBoundingClientRect();
          if (r.width <= 0 || r.height <= 0) return;
          var nx = clamp((ev.clientX - r.left) / r.width, 0, 1);
          var ny = clamp((ev.clientY - r.top) / r.height, 0, 1);
          state.pHover = true;
          state.pTargetRx = (0.5 - ny) * 10.5;
          state.pTargetRy = (nx - 0.5) * 10.5;
          portraitFrame.style.setProperty("--sx", (nx * 100).toFixed(1) + "%");
          portraitFrame.style.setProperty("--sy", (ny * 100).toFixed(1) + "%");
        });
        portraitFrame.addEventListener("pointerleave", function () {
          state.pHover = false;
          state.pTargetRx = 0;
          state.pTargetRy = 0;
        });
      }

      var reelToneMap = { blue: 0, teal: 1, gold: 2, ok: 3 };
      var reelItems = document.querySelectorAll(".kl-reel-item, .kl-pillar-col");
      for (var pli = 0; pli < reelItems.length; pli++) {
        (function (idx, pel) {
          var toneName = pel.getAttribute("data-tone");
          var toneIdx = (toneName && reelToneMap[toneName] !== undefined) ? reelToneMap[toneName] : (idx % 4);
          pel.addEventListener("pointerenter", function () { state.pillarTone = toneIdx; });
          pel.addEventListener("pointerleave", function () { if (state.pillarTone === toneIdx) state.pillarTone = -1; });
        })(pli, reelItems[pli]);
      }

      var vorEl = document.getElementById("hero-voronoi-back");
      if (vorEl) {
        vorEl.addEventListener("click", function (ev) {
          if (state.dragMoved) return;
          if (ev && ev.detail >= 2) return;
          lastClickToggleAt = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
          toggleCrystalXray(true);
        });
        vorEl.addEventListener("dblclick", function () {
          if (state.dragMoved) return;
          state.spinYaw = 0;
          state.spinPitch = 0;
          state.velYaw = 0;
          state.velPitch = 0;
          var tNow = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
          if (tNow - lastClickToggleAt > 450) {
            toggleCrystalXray(false);
          }
        });
        vorEl.addEventListener("pointerdown", function (ev) {
          state.dragging = true;
          state.dragMoved = false;
          state.downX = ev.clientX;
          state.downY = ev.clientY;
          state.lastX = ev.clientX;
          state.lastY = ev.clientY;
          state.velYaw = 0;
          state.velPitch = 0;
          if (vorEl.setPointerCapture) {
            try { vorEl.setPointerCapture(ev.pointerId); } catch (_) {}
          }
        });
        window.addEventListener("pointermove", function (ev) {
          if (!state.dragging) return;
          if (!state.dragMoved && Math.hypot(ev.clientX - state.downX, ev.clientY - state.downY) > 4) {
            state.dragMoved = true;
          }
          var dx = ev.clientX - state.lastX;
          var dy = ev.clientY - state.lastY;
          state.lastX = ev.clientX;
          state.lastY = ev.clientY;
          if (!state.dragMoved) return;
          var invDt = 1 / Math.max(0.006, frameDt);
          state.velYaw = clamp(dx * 0.0085 * Math.min(2.2, invDt / 60), -4.5, 4.5);
          state.velPitch = clamp(dy * 0.0072 * Math.min(2.2, invDt / 60), -3.6, 3.6);
          state.spinYaw += dx * 0.0095;
          state.spinPitch = clamp(state.spinPitch + dy * 0.0082, -1.1, 1.1);
        });
        window.addEventListener("pointerup", function () {
          state.dragging = false;
        });
        window.addEventListener("pointercancel", function () {
          state.dragging = false;
        });
      }

      if (heroEl) {
        heroEl.addEventListener("pointerenter", function () { state.hover = true; });
        heroEl.addEventListener("pointerleave", function () { state.hover = false; });
        heroEl.addEventListener("pointermove", function (ev) {
          var r = heroEl.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) {
            state.hx = clamp((ev.clientX - r.left) / r.width, 0, 1);
            state.hy = clamp((ev.clientY - r.top) / r.height, 0, 1);
          }
        });
      }

      /* Directional key light & cool rim light for crystal facets */
      var L1 = [-0.46, -0.58, 0.672];
      var L2 = [0.64, 0.44, 0.63];
      var H1 = [-0.46, -0.58, 1.672];
      var h1Len = Math.hypot(H1[0], H1[1], H1[2]);
      H1 = [H1[0] / h1Len, H1[1] / h1Len, H1[2] / h1Len];

      registerCanvas("hero-voronoi-back", function (t, now, pal) {
        var ctx = t.ctx, w = t.w, h = t.h;
        ctx.clearRect(0, 0, w, h);

        /* Lockstep DPI sizing & clear for front crystal overlay canvas */
        if (frontEl && fctx) {
          var fdpr = t.dpr || Math.min(window.devicePixelRatio || 1, 2.5);
          if (frontDims.w !== w || frontDims.h !== h || frontDims.dpr !== fdpr) {
            frontDims.w = w;
            frontDims.h = h;
            frontDims.dpr = fdpr;
            frontEl.width = Math.round(w * fdpr);
            frontEl.height = Math.round(h * fdpr);
          }
          fctx.setTransform(fdpr, 0, 0, fdpr, 0, 0);
          fctx.globalCompositeOperation = "source-over";
          fctx.clearRect(0, 0, w, h);
        }
        var frontCtx = fctx || ctx;

        /* Optical rack-focus & page-load 1.05s crystalline materialization */
        if (state.introHoldUntil < 0) state.introHoldUntil = now + 0.16;
        var targetFocus = (now < state.introHoldUntil) ? 1.0 : (state.crystalOnly ? 1.0 : 0.0);
        var focusW = critSpring(state.focusS, targetFocus, 5.4);
        var f = clamp(focusW, 0, 1);

        state.pHoverW = dampVal(state.pHoverW, (state.pHover && !state.crystalOnly) ? 1 : 0, 10.5);
        state.pRx = dampVal(state.pRx, (state.pHover && !state.crystalOnly) ? state.pTargetRx : 0, 14.0);
        state.pRy = dampVal(state.pRy, (state.pHover && !state.crystalOnly) ? state.pTargetRy : 0, 14.0);
        applyPortraitOpticalFocus(f, false);

        /* Smoothly blend cursor engagement so entering/leaving hero NEVER kicks crystal */
        state.hoverW = dampVal(state.hoverW, (state.hover && !state.dragging) ? 1 : 0, 4.8);
        state.shx = dampVal(state.shx, state.hx, 7.2);
        state.shy = dampVal(state.shy, state.hy, 7.2);
        state.pillarW = dampVal(state.pillarW, state.pillarTone >= 0 ? 1 : 0, 6.5);

        if (!state.dragging) {
          var decayYaw = Math.exp(-3.2 * frameDt);
          var decayPitch = Math.exp(-4.0 * frameDt);
          state.spinYaw += state.velYaw * frameDt * 42;
          state.spinPitch = clamp(state.spinPitch + state.velPitch * frameDt * 42, -1.1, 1.1);
          state.velYaw *= decayYaw;
          state.velPitch *= decayPitch;
          state.spinPitch *= Math.exp(-0.85 * frameDt);
        }

        var targetYaw = now * 0.19 + state.spinYaw + state.hoverW * (state.shx - 0.5) * 1.18;
        var targetPitch = 0.30 + state.spinPitch + Math.sin(now * 0.34) * 0.075 + state.hoverW * (state.shy - 0.5) * 0.76;
        var targetRoll = Math.cos(now * 0.24) * 0.045 + state.hoverW * (state.shx - 0.5) * -0.18;
        var targetScale = (1.0 - targetFocus * 0.035) + Math.sin(now * 0.9) * 0.006;

        var yaw = critSpring(state.yawS, targetYaw, state.dragging ? 20 : 6.8);
        var pitch = critSpring(state.pitchS, targetPitch, state.dragging ? 20 : 6.8);
        var roll = critSpring(state.rollS, targetRoll, 6.0);
        var breatheScale = critSpring(state.scaleS, targetScale, 7.5);

        var pCx = w * 0.5, pCy = h * 0.5;
        var cx = pCx, cy = pCy + Math.sin(now * 0.9) * 1.4;
        var outerR = Math.min(w, h) * 0.478;
        var portraitR = Math.min(w, h) * (104 / 328);
        var scale = (outerR * 0.985 * breatheScale) / Math.sqrt(5);

        var cyw = Math.cos(yaw), syw = Math.sin(yaw);
        var cpt = Math.cos(pitch), spt = Math.sin(pitch);
        var crl = Math.cos(roll), srl = Math.sin(roll);

        function rot3(vx, vy, vz) {
          var x1 = vx * cyw - vz * syw;
          var z1 = vx * syw + vz * cyw;
          var y2 = vy * cpt - z1 * spt;
          var z2 = vy * spt + z1 * cpt;
          var x3 = x1 * crl - y2 * srl;
          var y3 = x1 * srl + y2 * crl;
          return [x3, y3, z2];
        }

        function proj(pt3) {
          var persp = 7.4 / (7.4 - pt3[2] * 0.38);
          return {
            x: cx + pt3[0] * scale * persp,
            y: cy + pt3[1] * scale * persp,
            z: pt3[2],
            p: persp
          };
        }

        /* 1. Luminous halo aura ring (back canvas, behind circular portrait) */
        var haloGrad = ctx.createRadialGradient(cx, cy, outerR * 0.56, cx, cy, outerR * 1.03);
        haloGrad.addColorStop(0.0, hexRgba(pal.teal, 0));
        haloGrad.addColorStop(0.35, hexRgba(pal.teal, pal.dark ? 0.14 : 0.095));
        haloGrad.addColorStop(0.70, hexRgba(pal.blue, pal.dark ? 0.10 : 0.065));
        haloGrad.addColorStop(0.88, hexRgba(pal.gold, pal.dark ? 0.08 : 0.05));
        haloGrad.addColorStop(1.0, hexRgba(pal.blue, 0));
        ctx.fillStyle = haloGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR * 1.04, 0, Math.PI * 2);
        ctx.fill();

        /* 2. Precision dual astrolabe rings & vernier ticks (back canvas) */
        ctx.save();
        ctx.strokeStyle = hexRgba(pal.teal, pal.dark ? 0.30 : 0.24);
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = hexRgba(pal.blue, pal.dark ? 0.20 : 0.16);
        ctx.lineWidth = 0.85;
        ctx.setLineDash([2.5, 5.5]);
        ctx.beginPath();
        ctx.arc(cx, cy, outerR - 6.5, -now * 0.10, -now * 0.10 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        for (var tk = 0; tk < 72; tk++) {
          var ta = (tk / 72) * Math.PI * 2;
          var isCard = (tk % 18 === 0);
          var isMaj = (tk % 6 === 0);
          var tLen = isCard ? 6.5 : (isMaj ? 3.8 : 1.7);
          ctx.strokeStyle = isCard
            ? hexRgba(pal.gold, pal.dark ? 0.85 : 0.72)
            : (isMaj ? hexRgba(pal.teal, pal.dark ? 0.45 : 0.36) : pal.rule);
          ctx.lineWidth = isCard ? 1.5 : (isMaj ? 1.0 : 0.75);
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ta) * outerR, cy + Math.sin(ta) * outerR);
          ctx.lineTo(cx + Math.cos(ta) * (outerR + tLen), cy + Math.sin(ta) * (outerR + tLen));
          ctx.stroke();
        }

        /* Orbiting dual-lattice tracer beads on outer astrolabe ring */
        for (var ob = 0; ob < 2; ob++) {
          var oa = now * (ob === 0 ? 0.36 : -0.24) + ob * Math.PI;
          var obCol = ob === 0 ? pal.gold : pal.teal;
          var trailDir = ob === 0 ? -1 : 1;
          ctx.strokeStyle = hexRgba(obCol, pal.dark ? 0.55 : 0.42);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(cx, cy, outerR, oa, oa + trailDir * 0.42, trailDir < 0);
          ctx.stroke();

          var bx = cx + Math.cos(oa) * outerR;
          var by = cy + Math.sin(oa) * outerR;
          ctx.fillStyle = hexRgba(obCol, 0.28);
          ctx.beginPath();
          ctx.arc(bx, by, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = obCol;
          ctx.beginPath();
          ctx.arc(bx, by, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        /* 3. Project all 24 vertices */
        var P = [];
        for (var vi = 0; vi < V.length; vi++) {
          P.push(proj(rot3(V[vi][0], V[vi][1], V[vi][2])));
        }

        /* 4. Split-depth Painter's Algorithm across Back Canvas & Front Canvas */
        var drawFaces = [];
        for (var fi = 0; fi < F.length; fi++) {
          var fc = F[fi];
          var rn = rot3(fc.n[0], fc.n[1], fc.n[2]);
          var avgZ = 0;
          for (var k = 0; k < fc.v.length; k++) avgZ += P[fc.v[k]].z;
          avgZ /= fc.v.length;
          drawFaces.push({ f: fc, rn: rn, avgZ: avgZ });
        }
        drawFaces.sort(function (a, b) { return a.avgZ - b.avgZ; });

        for (var dfi = 0; dfi < drawFaces.length; dfi++) {
          var item = drawFaces[dfi];
          var fc2 = item.f;
          var rn2 = item.rn;
          var front = rn2[2] >= -0.02;
          var pts = fc2.v;
          var dctx = front ? frontCtx : ctx;

          dctx.beginPath();
          dctx.moveTo(P[pts[0]].x, P[pts[0]].y);
          for (var pk = 1; pk < pts.length; pk++) {
            dctx.lineTo(P[pts[pk]].x, P[pts[pk]].y);
          }
          dctx.closePath();

          if (!front) {
            /* Back crystal facets on #hero-voronoi-back (behind portrait) */
            var backCol = fc2.type === "sq" ? pal.gold : pal.blue;
            dctx.fillStyle = hexRgba(backCol, pal.dark ? 0.05 : 0.036);
            dctx.fill();
            dctx.strokeStyle = hexRgba(pal.blue, pal.dark ? 0.21 : 0.16);
            dctx.lineWidth = 0.88;
            dctx.stroke();
          } else {
            /* Front crystal facets on #hero-voronoi-front (encapsulating portrait) */
            var diff = Math.max(0, rn2[0] * L1[0] + rn2[1] * L1[1] + rn2[2] * L1[2]);
            var rimDiff = Math.max(0, rn2[0] * L2[0] + rn2[1] * L2[1] + rn2[2] * L2[2]);
            var spec = Math.pow(Math.max(0, rn2[0] * H1[0] + rn2[1] * H1[1] + rn2[2] * H1[2]), 14);
            var fresnel = Math.pow(clamp(1 - Math.max(0, rn2[2]), 0, 1), 1.8);

            var pA = P[pts[0]], pMid = P[pts[Math.floor(pts.length * 0.5)]];
            var fGrad = dctx.createLinearGradient(pA.x, pA.y, pMid.x, pMid.y);

            if (fc2.type === "sq") {
              var aSq1 = (pal.dark ? 0.11 : 0.08) + diff * (pal.dark ? 0.14 : 0.11) + spec * 0.22;
              var aSq2 = (pal.dark ? 0.05 : 0.03) + rimDiff * 0.08;
              fGrad.addColorStop(0, hexRgba(pal.gold, aSq1));
              fGrad.addColorStop(1, hexRgba(pal.teal, aSq2));
            } else {
              var aHx1 = (pal.dark ? 0.09 : 0.06) + diff * (pal.dark ? 0.13 : 0.10) + spec * 0.18;
              var aHx2 = (pal.dark ? 0.04 : 0.03) + rimDiff * 0.08;
              fGrad.addColorStop(0, hexRgba(pal.teal, aHx1));
              fGrad.addColorStop(1, hexRgba(pal.blue, aHx2));
            }
            dctx.fillStyle = fGrad;
            dctx.fill();

            /* Subtle specular sheen flash when catching key light */
            if (spec > 0.18) {
              dctx.fillStyle = hexRgba(pal.dark ? pal.fg : pal.cardBg, spec * (pal.dark ? 0.24 : 0.34));
              dctx.fill();
            }

            /* Crisp rim-lit crystal facet edges */
            var edgeCol = (fc2.type === "sq" && (spec > 0.12 || fresnel > 0.45)) ? pal.gold : pal.teal;
            var edgeAlpha = (pal.dark ? 0.38 : 0.30) + fresnel * 0.34 + spec * 0.25;
            dctx.strokeStyle = hexRgba(edgeCol, clamp(edgeAlpha, 0.25, 0.88));
            dctx.lineWidth = 1.15 + fresnel * 0.55;
            dctx.stroke();

            /* Dual lattice center glint on forward-facing square facets */
            if (fc2.type === "sq" && rn2[2] > 0.32) {
              var pc = proj(rot3(fc2.c[0], fc2.c[1], fc2.c[2]));
              var glint = clamp((rn2[2] - 0.32) / 0.68, 0, 1);
              dctx.fillStyle = hexRgba(pal.gold, glint * (pal.dark ? 0.36 : 0.28));
              dctx.beginPath();
              dctx.arc(pc.x, pc.y, 4.8 * glint, 0, Math.PI * 2);
              dctx.fill();
              dctx.fillStyle = hexRgba(pal.gold, glint * 0.85);
              dctx.beginPath();
              dctx.arc(pc.x, pc.y, 1.8, 0, Math.PI * 2);
              dctx.fill();
            }
          }
        }

        /* 5. Back vertices on #hero-voronoi-back (pv.z < -0.02) */
        for (var vjb = 0; vjb < P.length; vjb++) {
          var pvb = P[vjb];
          if (pvb.z >= -0.02) continue;
          var bDepthA = clamp((pvb.z + 2.3) / 2.28, 0.10, 0.48);
          var bAccent = (vjb % 6 === 2);
          var bCol = bAccent ? pal.gold : pal.blue;
          ctx.fillStyle = hexRgba(bCol, bDepthA * (pal.dark ? 0.22 : 0.16));
          ctx.beginPath();
          ctx.arc(pvb.x, pvb.y, bAccent ? 3.8 : 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = hexRgba(bCol, bDepthA * (pal.dark ? 0.62 : 0.48));
          ctx.beginPath();
          ctx.arc(pvb.x, pvb.y, bAccent ? 1.65 : 1.35, 0, Math.PI * 2);
          ctx.fill();
        }

        /* 6. Connected front geodesic pulses on #hero-voronoi-front ((ea.z + eb.z) * 0.5 >= -0.02) */
        var pillarCols = [pal.blue, pal.teal, pal.gold, pal.ok];
        var resCol = state.pillarTone >= 0 ? pillarCols[state.pillarTone % 4] : null;
        for (var pi2 = 0; pi2 < 4 && pi2 < geoLoops.length; pi2++) {
          var loop = geoLoops[(pi2 * 2) % geoLoops.length];
          var loopProgress = (now * 0.44 + pi2 * 1.47) % loop.length;
          var segI = Math.floor(loopProgress);
          var frac = loopProgress - segI;
          var vA = loop[segI % loop.length];
          var vB = loop[(segI + 1) % loop.length];
          var vPrev = loop[(segI + loop.length - 1) % loop.length];
          var ea = P[vA], eb = P[vB], ep = P[vPrev];
          if ((ea.z + eb.z) * 0.5 < -0.02) continue;

          var px = lerp(ea.x, eb.x, frac);
          var py = lerp(ea.y, eb.y, frac);
          var tailSpan = 0.34;
          var pCol = resCol || ((pi2 % 2 === 0) ? pal.gold : pal.teal);
          var depthVis = clamp(((ea.z + eb.z) * 0.5 + 0.15) / 1.6, 0.25, 1.0);

          frontCtx.save();
          frontCtx.strokeStyle = hexRgba(pCol, (pal.dark ? 0.70 : 0.58) * depthVis);
          frontCtx.lineWidth = 1.85;
          frontCtx.lineCap = "round";
          frontCtx.lineJoin = "round";
          frontCtx.beginPath();
          if (frac >= tailSpan) {
            frontCtx.moveTo(lerp(ea.x, eb.x, frac - tailSpan), lerp(ea.y, eb.y, frac - tailSpan));
            frontCtx.lineTo(px, py);
          } else {
            var rem = tailSpan - frac;
            frontCtx.moveTo(lerp(ep.x, ea.x, 1 - rem), lerp(ep.y, ea.y, 1 - rem));
            frontCtx.lineTo(ea.x, ea.y);
            frontCtx.lineTo(px, py);
          }
          frontCtx.stroke();

          frontCtx.fillStyle = hexRgba(pCol, 0.88 * depthVis);
          frontCtx.beginPath();
          frontCtx.arc(px, py, 2.0, 0, Math.PI * 2);
          frontCtx.fill();
          frontCtx.restore();
        }

        /* 7. Glowing front lattice vertices on #hero-voronoi-front (pv.z >= -0.02) */
        for (var vj = 0; vj < P.length; vj++) {
          var pv = P[vj];
          if (pv.z < -0.02) continue;
          var depthA = clamp((pv.z + 0.15) / 2.35, 0.22, 1);
          var isAccent = (vj % 6 === 2);
          var vCol = isAccent ? pal.gold : pal.teal;
          var rGlow = (isAccent ? 7.2 : 5.2) * (0.65 + depthA * 0.45);
          frontCtx.fillStyle = hexRgba(vCol, depthA * (pal.dark ? 0.30 : 0.22));
          frontCtx.beginPath();
          frontCtx.arc(pv.x, pv.y, rGlow, 0, Math.PI * 2);
          frontCtx.fill();

          frontCtx.fillStyle = hexRgba(vCol, clamp(depthA * 0.95, 0.35, 0.96));
          frontCtx.beginPath();
          frontCtx.arc(pv.x, pv.y, isAccent ? 2.75 : 2.0, 0, Math.PI * 2);
          frontCtx.fill();

          if (depthA > 0.72) {
            frontCtx.fillStyle = hexRgba(pal.dark ? pal.fg : pal.cardBg, 0.82);
            frontCtx.beginPath();
            frontCtx.arc(pv.x - 0.5, pv.y - 0.5, 0.9, 0, Math.PI * 2);
            frontCtx.fill();
          }
        }

        /* 8. Radial Face-Clear Iris Mask on #hero-voronoi-front (destination-out) */
        if (fctx && f < 0.996) {
          var irisCy = cy - portraitR * 0.12;
          var innerR = Math.max(0, portraitR * 0.78 * (1 - f));
          var midR = Math.max(innerR + 0.5, portraitR * (0.90 - 0.50 * f));
          var outerRMask = Math.max(midR + 0.5, portraitR * (1.03 - 0.35 * f));
          var centerErase = clamp((1 - f) / 0.16, 0, 1);
          var midErase = (1 - f) * 0.62;
          var midStop = clamp((midR - innerR) / Math.max(1e-3, outerRMask - innerR), 0.05, 0.95);

          fctx.save();
          fctx.globalCompositeOperation = "destination-out";
          var irisGrad = fctx.createRadialGradient(pCx, irisCy, innerR, pCx, irisCy, outerRMask);
          irisGrad.addColorStop(0.0, "rgba(0,0,0," + centerErase.toFixed(3) + ")");
          irisGrad.addColorStop(midStop, "rgba(0,0,0," + midErase.toFixed(3) + ")");
          irisGrad.addColorStop(1.0, "rgba(0,0,0,0)");
          fctx.fillStyle = irisGrad;
          fctx.beginPath();
          fctx.arc(pCx, irisCy, outerRMask + 1, 0, Math.PI * 2);
          fctx.fill();
          fctx.restore();
        }

        /* 9. Delicate caustic optical iris ring during rack-focus transition */
        if (fctx && f > 0.015 && f < 0.985) {
          var irisRingR = portraitR * (0.22 + 0.78 * (1 - f));
          var irisAlpha = Math.sin(f * Math.PI) * 0.45;
          fctx.save();
          fctx.globalCompositeOperation = "source-over";
          var cGrad = fctx.createLinearGradient(pCx - irisRingR, pCy - irisRingR, pCx + irisRingR, pCy + irisRingR);
          cGrad.addColorStop(0.0, hexRgba(pal.teal, irisAlpha));
          cGrad.addColorStop(0.5, hexRgba(pal.gold, clamp(irisAlpha * 1.15, 0, 1)));
          cGrad.addColorStop(1.0, hexRgba(pal.teal, irisAlpha));

          fctx.strokeStyle = hexRgba(pal.teal, irisAlpha * 0.36);
          fctx.lineWidth = 5.0;
          fctx.beginPath();
          fctx.arc(pCx, pCy, irisRingR, 0, Math.PI * 2);
          fctx.stroke();

          fctx.strokeStyle = cGrad;
          fctx.lineWidth = 1.4;
          fctx.beginPath();
          fctx.arc(pCx, pCy, irisRingR, 0, Math.PI * 2);
          fctx.stroke();
          fctx.restore();
        }
      });
    })();

    /* ---------------------------------------------------------------------
       6. FIG. 1: LIVE IRS DECISION-FAULT CHAMBER & SPECTRAL KEY LOCK (#01)
       --------------------------------------------------------------------- */
    registerCanvas("vis-pub-01", function (t, now, pal) {
      var ctx = t.ctx, w = t.w, h = t.h;
      var faulted = visModes.p1 === 1;
      var m = springStep(t.mS, faulted ? 1 : 0, 0.11, 0.78);
      var wide = w >= 600;

      /* Open radial-lit mathematical field (zero stacked gray header bar) */
      ctx.fillStyle = pal.figBg;
      ctx.fillRect(0, 0, w, h);

      var footerTop = h - 42;
      var cx = wide ? Math.round(w * 0.315) : Math.round(w * 0.50);
      var cy = wide ? Math.round(h * 0.525) : Math.round(54 + (footerTop - 54) * 0.51);
      var R = wide
        ? Math.max(76, Math.min(w * 0.228, h * 0.365))
        : Math.max(54, Math.min(w * 0.30, (footerTop - 68) * 0.415));
      t.geom = { cx: cx, cy: cy, R: R };

      var fieldGlow = ctx.createRadialGradient(cx, cy, R * 0.12, cx, cy, R * 1.65);
      fieldGlow.addColorStop(0, hexRgba(faulted ? pal.gold : pal.blue, pal.dark ? 0.08 : 0.055));
      fieldGlow.addColorStop(0.55, hexRgba(pal.ok, pal.dark ? 0.045 : 0.03));
      fieldGlow.addColorStop(1, hexRgba(pal.figBg, 0));
      ctx.fillStyle = fieldGlow;
      ctx.fillRect(0, 0, w, h);

      /* Ultra-fine architectural coordinate grid behind the chamber */
      ctx.save();
      ctx.strokeStyle = hexRgba(pal.fg, pal.dark ? 0.032 : 0.035);
      ctx.lineWidth = 1;
      var gridStep = 28;
      var arenaRight = wide ? Math.round(w * 0.585) : w;
      var arenaBottom = wide ? h : footerTop;
      for (var gx = cx % gridStep; gx < arenaRight; gx += gridStep) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, arenaBottom);
        ctx.stroke();
      }
      for (var gy = cy % gridStep; gy < arenaBottom; gy += gridStep) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(arenaRight, gy);
        ctx.stroke();
      }
      ctx.restore();

      if (t.lastMode !== visModes.p1) {
        t.lastMode = visModes.p1;
        /* Gently decay existing sample weights instead of hard-teleporting cloud */
        for (var mi = 0; mi < t.pts.length; mi++) t.pts[mi].w *= 0.22;
        var seedN = 18;
        var ca0 = Math.cos(t.angS.x), sa0 = Math.sin(t.angS.x);
        for (var sdi = 0; sdi < seedN; sdi++) {
          var wk0 = t.makeWalker(faulted, ca0, sa0, 0);
          var fp0 = wk0.path[wk0.path.length - 1];
          t.pts.push({ x: fp0.x, y: fp0.y, w: 0.45 });
        }
        while (t.pts.length > 84) t.pts.shift();
        t.walker = null;
        t.nextSpawn = now;
      }

      if (!t.dragging && !t.userPinned) {
        t.targetAng = -0.44 + Math.sin(now * 0.22) * 0.055;
      }
      var prevAng = t.angS.x;
      var ang = angleSpringStep(t.angS, t.targetAng, 0.12, 0.80);
      var dAng = Math.abs(ang - prevAng);
      if (dAng > 0.006) {
        var decay = Math.exp(-dAng * 3.8);
        for (var di = 0; di < t.pts.length; di++) t.pts[di].w *= decay;
      }

      var ca = Math.cos(ang), sa = Math.sin(ang);

      /* Spawn poised 4-step iterative walk z = y + sum b_i v_i every 1.68s */
      var walkDur = 1.68;
      if (now >= t.nextSpawn || !t.walker) {
        if (t.walker && !t.walker.committed) {
          var lp = t.walker.path[t.walker.path.length - 1];
          t.pushSample(lp.x, lp.y);
          t.vasPulse = 1.0;
          t.walker.committed = true;
        }
        if (t.walker) {
          t.ghostWalks.push({ path: t.walker.path, faulted: t.walker.faulted, tEnd: now });
          if (t.ghostWalks.length > 3) t.ghostWalks.shift();
        }
        t.walker = t.makeWalker(faulted, ca, sa, now);
        t.nextSpawn = now + walkDur;
      }

      var wp = clamp((now - t.walker.t0) / walkDur, 0, 1);
      if (wp >= 0.78 && !t.walker.committed) {
        var fp = t.walker.path[t.walker.path.length - 1];
        t.pushSample(fp.x, fp.y);
        t.vasPulse = 1.0;
        t.walker.committed = true;
      }
      t.vasPulse = Math.max(0, t.vasPulse - frameDt * 1.45);

      /* Trigger glitch deflection sparks as walker hits glitched steps */
      var segsTotal = t.walker.path.length - 1;
      var moveProg = clamp(wp / 0.76, 0, 1) * segsTotal;
      var reachedStep = Math.min(segsTotal, Math.floor(moveProg));
      if (t.walker.faulted && reachedStep > t.walker.lastSparkStep && reachedStep >= 1 && reachedStep <= segsTotal) {
        t.walker.lastSparkStep = reachedStep;
        var defInfo = t.walker.deflects[reachedStep - 1];
        if (defInfo && defInfo.flipped) {
          t.sparks.push({
            x: t.walker.path[reachedStep - 1].x,
            y: t.walker.path[reachedStep - 1].y,
            rx: defInfo.rejX,
            ry: defInfo.rejY,
            t0: now
          });
          if (t.sparks.length > 8) t.sparks.shift();
        }
      }

      /* Real 2x2 second-moment matrix M_N = E[z z^T] and minor eigenvector u_hat */
      var sxx = 0.016, syy = 0.016, sxy = 0, wSum = 0.10;
      for (var pi = 0; pi < t.pts.length; pi++) {
        var pt = t.pts[pi];
        sxx += pt.w * pt.x * pt.x;
        syy += pt.w * pt.y * pt.y;
        sxy += pt.w * pt.x * pt.y;
        wSum += pt.w;
      }
      sxx /= wSum;
      syy /= wSum;
      sxy /= wSum;

      var tr = sxx + syy;
      var disc = Math.hypot(sxx - syy, 2 * sxy);
      var rawLamMax = Math.max(0.014, 0.5 * (tr + disc));
      var rawLamMin = Math.max(0.005, 0.5 * (tr - disc));
      var rawRidgeAng = 0.5 * Math.atan2(2 * sxy, sxx - syy);
      if (!t.lamMaxS) {
        t.lamMaxS = { x: rawLamMax, v: 0 };
        t.lamMinS = { x: rawLamMin, v: 0 };
        t.ridgeS = { x: rawRidgeAng, v: 0 };
      }
      var lamMax = critSpring(t.lamMaxS, rawLamMax, 7.5);
      var lamMin = critSpring(t.lamMinS, rawLamMin, 7.5);
      var rdDiff = rawRidgeAng - t.ridgeS.x;
      while (rdDiff > Math.PI * 0.5) rdDiff -= Math.PI;
      while (rdDiff < -Math.PI * 0.5) rdDiff += Math.PI;
      var ridgeAng = critSpring(t.ridgeS, t.ridgeS.x + rdDiff, 7.5);
      var candEst = ridgeAng + Math.PI * 0.5;
      if (Math.cos(candEst - ang) < 0) candEst += Math.PI;

      var aniso = clamp(1 - lamMin / lamMax, 0, 1);
      var targetEst = (faulted && aniso > 0.16) ? candEst : (now * 0.58 + 1.25);
      var estAng = angleSpringStep(t.estS, targetEst, faulted ? 0.095 : 0.04, 0.82);

      var rawCos = Math.abs(Math.cos(estAng - ang));
      var targetCos = faulted
        ? clamp(rawCos * clamp(aniso * 1.52, 0.32, 1.0), 0.14, 0.99)
        : clamp(aniso * 0.34, 0.03, 0.11);
      var liveCos = springStep(t.cosS, targetCos, 0.085, 0.90);
      var isLocked = faulted && liveCos > 0.86;

      /* Record scrolling convergence oscilloscope history */
      if (now - t.lastHistT >= 0.11) {
        t.lastHistT = now;
        t.hist.push(liveCos);
        if (t.hist.length > 60) t.hist.shift();
      }

      /* VaS acceptance interior disc + concentric calibration rings */
      ctx.save();
      var discGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, R);
      discGrad.addColorStop(0, hexRgba(pal.cardBg, pal.dark ? 0.62 : 0.88));
      discGrad.addColorStop(0.84, hexRgba(pal.cardBg, pal.dark ? 0.44 : 0.72));
      discGrad.addColorStop(1, hexRgba(pal.ok, pal.dark ? 0.10 : 0.07));
      ctx.fillStyle = discGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = pal.rule;
      ctx.lineWidth = 1;
      for (var cr = 1; cr <= 2; cr++) {
        ctx.beginPath();
        ctx.arc(cx, cy, R * (cr / 3), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      /* Outer vernier ticks around VaS ball */
      ctx.strokeStyle = pal.ruleMid;
      ctx.lineWidth = 1;
      for (var tk = 0; tk < 36; tk++) {
        var ta = (tk / 36) * Math.PI * 2;
        var tLen = (tk % 9 === 0) ? 7 : ((tk % 3 === 0) ? 4 : 2);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ta) * R, cy + Math.sin(ta) * R);
        ctx.lineTo(cx + Math.cos(ta) * (R + tLen), cy + Math.sin(ta) * (R + tLen));
        ctx.stroke();
      }

      /* Expanding emerald Verify-After-Sign confirmation wave */
      if (t.vasPulse > 0.02) {
        ctx.save();
        ctx.strokeStyle = pal.ok;
        ctx.globalAlpha = t.vasPulse * 0.56;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, R + (1 - t.vasPulse) * 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      /* Secret axis s and orthogonal hyperplane s^perp */
      ctx.save();
      ctx.strokeStyle = hexRgba(pal.gold, pal.dark ? 0.28 : 0.25);
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx - ca * (R + 6), cy - sa * (R + 6));
      ctx.lineTo(cx + ca * (R + 6), cy + sa * (R + 6));
      ctx.stroke();

      ctx.strokeStyle = hexRgba(pal.teal, pal.dark ? 0.24 : 0.22);
      ctx.beginPath();
      ctx.moveTo(cx + sa * (R + 6), cy - ca * (R + 6));
      ctx.lineTo(cx - sa * (R + 6), cy + ca * (R + 6));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      /* Clipped VaS interior: covariance ridge, sample cloud, ghost walks, active walker & sparks */
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R - 1, 0, Math.PI * 2);
      ctx.clip();

      /* Subtle luminous orthogonal ridge band when faulted */
      if (m > 0.08) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang + Math.PI * 0.5);
        var bandH = Math.max(12, Math.sqrt(lamMin) * R * 2.1);
        var bGrad = ctx.createLinearGradient(0, -bandH, 0, bandH);
        bGrad.addColorStop(0, hexRgba(pal.gold, 0));
        bGrad.addColorStop(0.5, hexRgba(pal.gold, m * (pal.dark ? 0.14 : 0.10)));
        bGrad.addColorStop(1, hexRgba(pal.gold, 0));
        ctx.fillStyle = bGrad;
        ctx.fillRect(-R, -bandH, R * 2, bandH * 2);
        ctx.restore();
      }

      /* 3 nested live covariance contours from empirical E[z z^T] */
      var rMajor = Math.sqrt(lamMax) * R;
      var rMinor = Math.sqrt(lamMin) * R;
      var scales = [2.15, 1.48, 0.92];
      for (var lv = 0; lv < 3; lv++) {
        var sc = scales[lv];
        var warmCore = (faulted && aniso > 0.22);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ridgeAng);
        var rxE = clamp(rMajor * sc, 7, R * 0.96);
        var ryE = clamp(rMinor * sc, 5, R * 0.96);
        ctx.beginPath();
        ctx.ellipse(0, 0, rxE, ryE, 0, 0, Math.PI * 2);
        if (warmCore) {
          ctx.fillStyle = hexRgba(pal.gold, lv === 2 ? (pal.dark ? 0.22 : 0.17) : (lv === 1 ? 0.11 : 0.055));
        } else {
          ctx.fillStyle = hexRgba(pal.blue, lv === 2 ? (pal.dark ? 0.18 : 0.13) : (lv === 1 ? 0.09 : 0.045));
        }
        ctx.fill();
        ctx.strokeStyle = warmCore ? pal.gold : pal.blue;
        ctx.globalAlpha = lv === 2 ? 0.90 : (lv === 1 ? 0.56 : 0.34);
        ctx.lineWidth = lv === 2 ? 1.65 : 1.05;
        ctx.stroke();
        ctx.restore();
      }

      /* Angular error sector between u_hat and s */
      if (m > 0.08) {
        var diffA = estAng - ang;
        while (diffA > Math.PI) diffA -= Math.PI * 2;
        while (diffA < -Math.PI) diffA += Math.PI * 2;
        if (Math.abs(diffA) > 0.025) {
          ctx.save();
          ctx.fillStyle = hexRgba(pal.teal, 0.22 * m);
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.arc(cx, cy, R * 0.78, ang, ang + diffA, diffA < 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      /* Signature sample cloud */
      for (var si = 0; si < t.pts.length; si++) {
        var sp = t.pts[si];
        var isRecent = si >= t.pts.length - 5;
        ctx.fillStyle = faulted ? (isRecent ? pal.gold : pal.fgSoft) : pal.blue;
        ctx.globalAlpha = clamp(sp.w * (isRecent ? 0.92 : 0.50), 0.14, 0.94);
        ctx.beginPath();
        ctx.arc(cx + sp.x * R, cy + sp.y * R, isRecent ? 2.7 : 1.85, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      /* Fading ghost trails of recent iterative walks */
      for (var gi = 0; gi < t.ghostWalks.length; gi++) {
        var gw = t.ghostWalks[gi];
        var age = now - gw.tEnd;
        var gAlpha = clamp(0.32 * (1 - age / 1.8), 0, 0.32);
        if (gAlpha <= 0.01) continue;
        ctx.strokeStyle = hexRgba(gw.faulted ? pal.gold : pal.blue, gAlpha);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(cx + gw.path[0].x * R, cy + gw.path[0].y * R);
        for (var gk = 1; gk < gw.path.length; gk++) {
          ctx.lineTo(cx + gw.path[gk].x * R, cy + gw.path[gk].y * R);
        }
        ctx.stroke();
      }

      /* Glitch deflection flashes (rejected outward step + golden lightning spark) */
      for (var spk = t.sparks.length - 1; spk >= 0; spk--) {
        var sk = t.sparks[spk];
        var sAge = (now - sk.t0) / 0.42;
        if (sAge >= 1) {
          t.sparks.splice(spk, 1);
          continue;
        }
        var sx0 = cx + sk.x * R, sy0 = cy + sk.y * R;
        var rjx = cx + sk.rx * R, rjy = cy + sk.ry * R;
        var fade = 1 - sAge;

        /* Ghosted rejected outward step */
        ctx.save();
        ctx.strokeStyle = hexRgba(pal.rose, fade * 0.65);
        ctx.lineWidth = 1.3;
        ctx.setLineDash([2.5, 2.5]);
        ctx.beginPath();
        ctx.moveTo(sx0, sy0);
        ctx.lineTo(rjx, rjy);
        ctx.stroke();
        ctx.setLineDash([]);

        /* Tiny crimson x on blocked step */
        ctx.strokeStyle = hexRgba(pal.rose, fade * 0.85);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(rjx - 3, rjy - 3);
        ctx.lineTo(rjx + 3, rjy + 3);
        ctx.moveTo(rjx + 3, rjy - 3);
        ctx.lineTo(rjx - 3, rjy + 3);
        ctx.stroke();

        /* Golden glitch pulse ring + crisp lightning chevron at deflection vertex */
        ctx.strokeStyle = hexRgba(pal.gold, fade * 0.90);
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(sx0, sy0, 3.5 + sAge * 12, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = hexRgba(pal.dark ? pal.fg : pal.gold, fade * 0.95);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sx0 - 4, sy0 - 5);
        ctx.lineTo(sx0 + 1, sy0 - 1);
        ctx.lineTo(sx0 - 1, sy0 + 1);
        ctx.lineTo(sx0 + 4, sy0 + 5);
        ctx.stroke();
        ctx.restore();
      }

      /* Active 4-step iterative rejection sampling walk */
      var walkYPos = null, walkZPos = null;
      if (t.walker) {
        var path = t.walker.path;
        var segs = path.length - 1;
        var moveT = clamp(wp / 0.76, 0, 1) * segs;
        var fullSegs = Math.min(segs - 1, Math.floor(moveT));
        var segFrac = moveT - fullSegs;
        if (moveT >= segs) { fullSegs = segs - 1; segFrac = 1; }

        var p0x = cx + path[0].x * R, p0y = cy + path[0].y * R;
        ctx.strokeStyle = pal.blue;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(p0x, p0y, 3.8, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = faulted ? pal.gold : pal.blue;
        ctx.lineWidth = 2.3;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(p0x, p0y);
        for (var sIdx = 1; sIdx <= fullSegs; sIdx++) {
          ctx.lineTo(cx + path[sIdx].x * R, cy + path[sIdx].y * R);
        }
        var cA = path[fullSegs], cB = path[fullSegs + 1];
        var easedFrac = easeInOutCubic(segFrac);
        var hx = cx + lerp(cA.x, cB.x, easedFrac) * R;
        var hy = cy + lerp(cA.y, cB.y, easedFrac) * R;
        ctx.lineTo(hx, hy);
        ctx.stroke();

        for (var jn = 1; jn <= fullSegs; jn++) {
          ctx.fillStyle = faulted ? pal.gold : pal.blue;
          ctx.beginPath();
          ctx.arc(cx + path[jn].x * R, cy + path[jn].y * R, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }

        if (wp >= 0.76) {
          var relT = (wp - 0.76) / 0.24;
          ctx.save();
          ctx.strokeStyle = pal.ok;
          ctx.globalAlpha = 1 - relT;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(hx, hy, 4 + relT * 11, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = hexRgba(wp >= 0.76 ? pal.ok : (faulted ? pal.gold : pal.blue), 0.28);
        ctx.beginPath();
        ctx.arc(hx, hy, 7.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = wp >= 0.76 ? pal.ok : (faulted ? pal.gold : pal.blue);
        ctx.beginPath();
        ctx.arc(hx, hy, 3.8, 0, Math.PI * 2);
        ctx.fill();

        walkYPos = { x: p0x, y: p0y };
        if (wp >= 0.52) walkZPos = { x: hx, y: hy, done: wp >= 0.76 };
      }
      ctx.restore();

      /* Outer glowing emerald Verify-After-Sign circle ||z|| <= B */
      ctx.save();
      ctx.strokeStyle = hexRgba(pal.ok, pal.dark ? 0.22 : 0.16);
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = pal.ok;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      /* Clean non-colliding y and z walk labels */
      if (walkYPos) {
        var yDx = walkYPos.x - cx, yDy = walkYPos.y - cy;
        var yDist = Math.hypot(yDx, yDy);
        var yClearOfOrigin = yDist > 16;
        var yClearOfZ = !walkZPos || Math.hypot(walkYPos.x - walkZPos.x, walkYPos.y - walkZPos.y) > 22;
        if (yClearOfOrigin && yClearOfZ) {
          var ylx = walkYPos.x + (yDx / yDist) * 13;
          var yly = walkYPos.y + (yDy / yDist) * 13;
          drawBackdropText(ctx, "y", ylx, yly, pal.blue, pal, "italic 600 14px " + SERIF, "center");
        }
      }
      if (walkZPos) {
        var zDx = walkZPos.x - cx, zDy = walkZPos.y - cy;
        var zDist = Math.hypot(zDx, zDy);
        var zOx = zDist > 6 ? (zDx / zDist) * 13 : 12;
        var zOy = zDist > 6 ? (zDy / zDist) * 13 : -10;
        if (zDist > 14) {
          drawBackdropText(
            ctx, "z",
            walkZPos.x + zOx, walkZPos.y + zOy,
            walkZPos.done ? pal.ok : pal.gold,
            pal, "italic 700 14px " + SERIF, "center"
          );
        }
      }

      /* Principal minor eigenvector ray u_hat & draggable secret vector s */
      var dUs = estAng - ang;
      while (dUs > Math.PI) dUs -= Math.PI * 2;
      while (dUs < -Math.PI) dUs += Math.PI * 2;
      var sep = clamp(1 - Math.abs(dUs) / 0.52, 0, 1);

      var ce = Math.cos(estAng), se = Math.sin(estAng);
      var uTipR = R + 2;
      ctx.save();
      ctx.strokeStyle = hexRgba(pal.teal, 0.24);
      ctx.lineWidth = 6.0;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + ce * uTipR, cy + se * uTipR);
      ctx.stroke();
      ctx.restore();
      drawArrow(ctx, cx, cy, cx + ce * uTipR, cy + se * uTipR, pal.teal, 2.3);

      var sTipX = cx + ca * (R + 14), sTipY = cy + sa * (R + 14);
      ctx.save();
      /* Interactive tactile drag knob around s tip */
      var knobR = (t.hover || t.dragging) ? 11.5 : 9.0;
      ctx.fillStyle = hexRgba(pal.gold, pal.dark ? 0.22 : 0.18);
      ctx.beginPath();
      ctx.arc(sTipX, sTipY, knobR, 0, Math.PI * 2);
      ctx.fill();
      if (isLocked) {
        ctx.strokeStyle = pal.ok;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(sTipX, sTipY, knobR + 2.5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (!t.userPinned) {
        /* Subtle curved drag-affordance arcs */
        ctx.strokeStyle = hexRgba(pal.gold, 0.65);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(sTipX, sTipY, knobR + 3.5, ang + 0.85, ang + 2.25);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(sTipX, sTipY, knobR + 3.5, ang - 2.25, ang - 0.85);
        ctx.stroke();
      }
      ctx.restore();

      drawArrow(ctx, cx, cy, sTipX, sTipY, pal.gold, 2.6);

      /* Origin anchor dot */
      ctx.fillStyle = pal.fg;
      ctx.beginPath();
      ctx.arc(cx, cy, 3.0, 0, Math.PI * 2);
      ctx.fill();

      /* Collision-proof polar label placement for u_hat and s */
      var maxLblX = wide ? (arenaRight - 14) : (w - 16);
      var minLblY = 44;
      var maxLblY = wide ? (h - 20) : (h - 54);
      function polarLbl(theta, rad, tanPx) {
        return {
          x: clamp(cx + Math.cos(theta) * rad - Math.sin(theta) * tanPx, 16, maxLblX),
          y: clamp(cy + Math.sin(theta) * rad + Math.cos(theta) * tanPx, minLblY, maxLblY)
        };
      }
      var tanSign = dUs >= 0 ? 1 : -1;
      var uLbl = polarLbl(estAng, R + 22, 16 * sep * tanSign);
      var sLbl = polarLbl(ang, R + 28, -17 * sep * tanSign);
      var pairDist = Math.hypot(sLbl.x - uLbl.x, sLbl.y - uLbl.y);
      if (pairDist < 28) {
        var push = (28 - pairDist) * 0.55;
        var txU = -Math.sin(ang) * tanSign, tyU = Math.cos(ang) * tanSign;
        uLbl.x = clamp(uLbl.x + txU * push, 16, maxLblX);
        uLbl.y = clamp(uLbl.y + tyU * push, minLblY, maxLblY);
        sLbl.x = clamp(sLbl.x - txU * push, 16, maxLblX);
        sLbl.y = clamp(sLbl.y - tyU * push, minLblY, maxLblY);
      }

      drawBackdropText(ctx, "û", uLbl.x, uLbl.y, pal.teal, pal, "italic 700 15.5px " + SERIF, "center");
      drawBackdropText(ctx, "s", sLbl.x, sLbl.y, pal.gold, pal, "italic 700 16.5px " + SERIF, "center");

      /* Floating corner HUD pills on Chamber side (native SANS math) */
      drawMathPill(ctx, 14, 12, [
        { t: "VaS: " },
        { t: "‖" }, { t: "z", i: true }, { t: "‖ ≤ " }, { t: "B", i: true },
        { t: " ✓" }
      ], pal.ok, pal, { align: "left", h: 25, size: 13 });
      if (!t.userPinned) {
        ctx.font = "520 13px " + SANS;
        ctx.fillStyle = pal.muted;
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        ctx.fillText("Drag secret s to rotate", wide ? 16 : 14, wide ? (h - 14) : 54);
      }

      var dispCos = clamp(liveCos, 0, 0.99);

      /* RIGHT TELEMETRY PANEL (Wide desktop layout: uses 600px+ cleanly!) */
      if (wide) {
        var px0 = Math.round(w * 0.60);
        var pw = w - px0 - 16;

        /* Subtle vertical hairline separating chamber and telemetry */
        ctx.strokeStyle = pal.rule;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px0 - 12, 16);
        ctx.lineTo(px0 - 12, h - 16);
        ctx.stroke();

        /* Top floating mode formula pill (native SANS math) */
        drawMathPill(
          ctx, px0, 12,
          faulted
            ? [
                { t: "Fault: " },
                { t: "b", i: true }, { t: "i", sub: true, i: true },
                { t: " = -sgn⟨" },
                { t: "z", i: true }, { t: ", " }, { t: "s", i: true },
                { t: "⟩" }
              ]
            : [
                { t: "Honest: balanced ±" },
                { t: "s", i: true }
              ],
          faulted ? pal.gold : pal.blue,
          pal, { align: "left", h: 25, size: 13 }
        );

        /* Card 1: Live Second-Moment Eigenvalue Split E[z z^T] */
        var c1Y = 48, c1H = 110;
        rRect(ctx, px0, c1Y, pw, c1H, 10);
        ctx.fillStyle = hexRgba(pal.cardBg, pal.dark ? 0.56 : 0.78);
        ctx.fill();
        ctx.strokeStyle = pal.rule;
        ctx.lineWidth = 1;
        ctx.stroke();

        var ratio = clamp(lamMin / Math.max(0.001, lamMax), 0.05, 1.0);
        var leftSpec = "E[zzᵀ] Spectrum";
        var rightSpec = "λmin/λmax " + ratio.toFixed(2);
        ctx.font = "600 13px " + SANS;
        var lwSpec = ctx.measureText(leftSpec).width;
        ctx.font = "600 13px " + MONO;
        var rwSpec = ctx.measureText(rightSpec).width;
        if (lwSpec + rwSpec + 36 > pw) {
          leftSpec = "E[zzᵀ]";
          ctx.font = "600 13px " + SANS;
          lwSpec = ctx.measureText(leftSpec).width;
        }
        if (lwSpec + rwSpec + 34 > pw) {
          rightSpec = "λ₁/λ₂ " + ratio.toFixed(2);
        }

        ctx.font = "600 13px " + SANS;
        ctx.textBaseline = "alphabetic";
        ctx.textAlign = "left";
        ctx.fillStyle = pal.fg;
        ctx.fillText(leftSpec, px0 + 12, c1Y + 21);

        ctx.font = "600 13px " + MONO;
        ctx.textAlign = "right";
        ctx.fillStyle = faulted ? pal.gold : pal.blue;
        ctx.fillText(rightSpec, px0 + pw - 12, c1Y + 21);

        /* Animated eigenvalue bars */
        var barX0 = px0 + 12, barMaxW = pw - 24;
        var normMax = Math.max(0.14, lamMax * 1.18);
        var wMax = clamp(lamMax / normMax, 0.22, 1.0);
        var wMin = clamp(lamMin / normMax, 0.08, 1.0);

        /* Bar 1: lambda_max (orthogonal ridge) */
        ctx.font = "540 13px " + SANS;
        ctx.textAlign = "left";
        ctx.fillStyle = pal.fgSoft;
        ctx.fillText("λmax  ridge (⊥ s)", barX0, c1Y + 44);
        rRect(ctx, barX0, c1Y + 50, barMaxW, 8, 4);
        ctx.fillStyle = pal.ghost;
        ctx.fill();
        rRect(ctx, barX0, c1Y + 50, Math.max(10, barMaxW * wMax), 8, 4);
        ctx.fillStyle = faulted ? pal.gold : pal.blue;
        ctx.fill();

        /* Bar 2: lambda_min (compressed along s) */
        var minLblL = "λmin  along s";
        var minLblR = faulted ? "compressed" : "isotropic";
        if (ctx.measureText(minLblL).width + ctx.measureText(minLblR).width + 12 > barMaxW) {
          minLblL = "λmin";
        }
        ctx.fillStyle = faulted ? pal.teal : pal.fgSoft;
        ctx.fillText(minLblL, barX0, c1Y + 80);
        ctx.textAlign = "right";
        ctx.fillStyle = faulted ? pal.teal : pal.muted;
        ctx.fillText(minLblR, barX0 + barMaxW, c1Y + 80);

        rRect(ctx, barX0, c1Y + 86, barMaxW, 8, 4);
        ctx.fillStyle = pal.ghost;
        ctx.fill();
        rRect(ctx, barX0, c1Y + 86, Math.max(10, barMaxW * wMin), 8, 4);
        ctx.fillStyle = faulted ? pal.teal : pal.blue;
        ctx.fill();

        /* Card 2: Live Spectral Lock-On Oscilloscope |cos(u_hat, s)| */
        var c2Y = c1Y + c1H + 12;
        var c2H = h - c2Y - 14;
        rRect(ctx, px0, c2Y, pw, c2H, 10);
        ctx.fillStyle = hexRgba(pal.cardBg, pal.dark ? 0.56 : 0.78);
        ctx.fill();
        ctx.strokeStyle = isLocked ? hexRgba(pal.ok, 0.42) : pal.rule;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.font = "600 13px " + SANS;
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = isLocked ? pal.teal : pal.fgSoft;
        ctx.fillText("|cos(û, s)|", px0 + 12, c2Y + 21);

        ctx.font = "700 15px " + MONO;
        ctx.textAlign = "right";
        ctx.fillStyle = isLocked ? pal.ok : (faulted ? pal.gold : pal.muted);
        ctx.fillText(dispCos.toFixed(2), px0 + pw - 12, c2Y + 22);

        /* Sparkline plot area */
        var spX = px0 + 12, spY = c2Y + 32;
        var spW = pw - 24, spH = Math.max(46, c2H - 64);

        /* Subtle plot frame + 0.86 threshold line */
        var thY = spY + (1 - 0.86) * spH;
        ctx.save();
        ctx.strokeStyle = hexRgba(pal.ok, 0.45);
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(spX, thY);
        ctx.lineTo(spX + spW, thY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = pal.rule;
        ctx.beginPath();
        ctx.moveTo(spX, spY + spH);
        ctx.lineTo(spX + spW, spY + spH);
        ctx.stroke();

        /* Area + glowing trace curve */
        var hLen = t.hist.length;
        if (hLen >= 2) {
          var traceCol = isLocked ? pal.ok : (faulted ? pal.teal : pal.blue);
          ctx.beginPath();
          for (var hi = 0; hi < hLen; hi++) {
            var hx2 = spX + (hi / Math.max(1, 59)) * spW;
            var hy2 = spY + (1 - clamp(t.hist[hi], 0, 1)) * spH;
            if (hi === 0) ctx.moveTo(hx2, hy2);
            else ctx.lineTo(hx2, hy2);
          }
          ctx.strokeStyle = traceCol;
          ctx.lineWidth = 2.0;
          ctx.lineJoin = "round";
          ctx.stroke();

          var lastX = spX + ((hLen - 1) / 59) * spW;
          var lastY = spY + (1 - clamp(t.hist[hLen - 1], 0, 1)) * spH;
          ctx.lineTo(lastX, spY + spH);
          ctx.lineTo(spX, spY + spH);
          ctx.closePath();
          var areaGrad = ctx.createLinearGradient(0, spY, 0, spY + spH);
          areaGrad.addColorStop(0, hexRgba(traceCol, pal.dark ? 0.30 : 0.20));
          areaGrad.addColorStop(1, hexRgba(traceCol, 0.01));
          ctx.fillStyle = areaGrad;
          ctx.fill();

          /* Glowing oscilloscope trace head */
          ctx.fillStyle = hexRgba(traceCol, 0.32);
          ctx.beginPath();
          ctx.arc(lastX, lastY, 6.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = traceCol;
          ctx.beginPath();
          ctx.arc(lastX, lastY, 3.0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        /* Bottom status readout inside Card 2 */
        ctx.font = "600 13px " + SANS;
        var stL = faulted ? (isLocked ? "84% to 97% keys ✓" : "Locking onto s...") : "0% key leakage";
        var stR = faulted ? "4k sigs" : "uniform";
        if (ctx.measureText(stL).width + ctx.measureText(stR).width + 36 > pw) {
          stL = faulted ? (isLocked ? "84% to 97% ✓" : "Locking...") : "0% leak";
        }
        ctx.textAlign = "left";
        ctx.fillStyle = faulted ? (isLocked ? pal.ok : pal.gold) : pal.muted;
        ctx.fillText(stL, px0 + 12, c2Y + c2H - 11);
        ctx.textAlign = "right";
        ctx.fillStyle = pal.muted;
        ctx.fillText(stR, px0 + pw - 12, c2Y + c2H - 11);
      } else {
        /* Compact narrow/mobile footer with clean backdrop separating grid from text */
        drawGlassPill(
          ctx, w - 12, 12,
          faulted ? "Glitch Fault" : "Honest",
          faulted ? pal.gold : pal.blue,
          pal, { align: "right", h: 24 }
        );

        ctx.fillStyle = hexRgba(pal.cardBg, pal.dark ? 0.86 : 0.94);
        ctx.fillRect(0, footerTop, w, h - footerTop);
        ctx.strokeStyle = pal.rule;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, footerTop + 0.5);
        ctx.lineTo(w, footerTop + 0.5);
        ctx.stroke();

        var barX = 14, barW = Math.max(80, w - 28), barY = footerTop + 9;
        rRect(ctx, barX, barY, barW, 6, 3);
        ctx.fillStyle = pal.ghost;
        ctx.fill();
        rRect(ctx, barX, barY, barW * clamp(dispCos, 0.04, 1), 6, 3);
        ctx.fillStyle = isLocked ? pal.ok : (faulted ? pal.teal : pal.muted);
        ctx.fill();

        var threshX = barX + barW * 0.86;
        ctx.strokeStyle = pal.ruleStrong;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(threshX, barY - 2.5);
        ctx.lineTo(threshX, barY + 8.5);
        ctx.stroke();

        ctx.font = "580 13px " + SANS;
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = isLocked ? pal.teal : pal.fgSoft;
        ctx.fillText("|cos(û, s)| = " + dispCos.toFixed(2), 14, h - 10);

        ctx.textAlign = "right";
        ctx.fillStyle = faulted ? (isLocked ? pal.ok : pal.gold) : pal.muted;
        ctx.fillText(faulted ? (isLocked ? "84% to 97% keys ✓" : "Locking...") : "0% key leak", w - 14, h - 10);
      }
    }, function (t) {
      t.mS = { x: 1, v: 0 };
      t.angS = { x: -0.44, v: 0 };
      t.estS = { x: -0.46, v: 0 };
      t.cosS = { x: 0.97, v: 0 };
      t.targetAng = -0.44;
      t.lastMode = 1;
      t.vasPulse = 0;
      t.nextSpawn = 0;
      t.dragging = false;
      t.userPinned = false;
      t.pts = [];
      t.ghostWalks = [];
      t.sparks = [];
      t.hist = [];
      for (var hi = 0; hi < 36; hi++) {
        t.hist.push(clamp(0.45 + 0.53 * (1 - Math.exp(-hi / 9)), 0.1, 0.98));
      }
      t.lastHistT = 0;
      t.geom = { cx: 210, cy: 170, R: 110 };

      var seed = 202601;
      function rand() {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      }
      function gauss() {
        var u1 = Math.max(1e-6, rand()), u2 = rand();
        return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      }

      t.pushSample = function (x, y) {
        for (var k = 0; k < t.pts.length; k++) t.pts[k].w *= 0.968;
        t.pts.push({ x: x, y: y, w: 1.0 });
        if (t.pts.length > 84) t.pts.shift();
      };

      t.makeWalker = function (faulted, ca, sa, t0) {
        var oa = -sa, ob = ca;
        var u = clamp(gauss() * 0.44, -0.76, 0.76);
        var v = clamp(gauss() * 0.44, -0.76, 0.76);
        var r0 = Math.hypot(u, v);
        if (r0 > 0.76) { u *= 0.76 / r0; v *= 0.76 / r0; }
        var path = [{ x: u * ca + v * oa, y: u * sa + v * ob }];
        var deflects = [];
        var dv = 0.22;
        for (var s = 0; s < 4; s++) {
          var sgn = u >= 0 ? 1 : -1;
          var flipped = false;
          var rejU = u + sgn * dv * 0.78;
          var rejV = v;
          if (faulted) {
            var b = -sgn;
            flipped = Math.abs(u) > 0.14;
            u = u + b * dv + gauss() * 0.025;
            v = v + gauss() * 0.044;
          } else {
            /* Honest IRS: symmetric 2D random-direction step with mild isotropic rejection */
            var stepAng = rand() * Math.PI * 2;
            var stepR = 0.14 + rand() * 0.07;
            u = u * 0.88 + Math.cos(stepAng) * stepR;
            v = v * 0.88 + Math.sin(stepAng) * stepR;
          }
          var rr = Math.hypot(rejU, rejV);
          if (rr > 0.92) { rejU *= 0.92 / rr; rejV *= 0.92 / rr; }
          deflects.push({
            flipped: flipped,
            rejX: rejU * ca + rejV * oa,
            rejY: rejU * sa + rejV * ob
          });
          var rn = Math.hypot(u, v);
          if (rn > 0.86) { u *= 0.86 / rn; v *= 0.86 / rn; }
          path.push({ x: u * ca + v * oa, y: u * sa + v * ob });
        }
        return {
          t0: t0,
          path: path,
          deflects: deflects,
          faulted: faulted,
          lastSparkStep: 0,
          committed: false
        };
      };

      t.reseed = function (faulted, ang, count) {
        t.pts = [];
        var ca = Math.cos(ang), sa = Math.sin(ang);
        for (var i = 0; i < count; i++) {
          var wk = t.makeWalker(faulted, ca, sa, 0);
          var fp = wk.path[wk.path.length - 1];
          t.pushSample(fp.x, fp.y);
        }
      };
      t.reseed(true, -0.44, 34);

      var downX = 0, downY = 0;
      function aimFromEvent(ev) {
        var r = t.el.getBoundingClientRect();
        var px = ev.clientX - r.left - t.geom.cx;
        var py = ev.clientY - r.top - t.geom.cy;
        if (px * px + py * py > 25) {
          t.targetAng = Math.atan2(py, px);
          t.userPinned = true;
        }
      }
      t.el.style.touchAction = "none";
      t.el.addEventListener("pointerdown", function (ev) {
        t.dragging = true;
        downX = ev.clientX;
        downY = ev.clientY;
        if (t.el.setPointerCapture) t.el.setPointerCapture(ev.pointerId);
        aimFromEvent(ev);
      });
      t.el.addEventListener("pointermove", function (ev) {
        if (!t.dragging) return;
        if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 4) {
          t.el.setAttribute("data-suppress-click", "1");
        }
        aimFromEvent(ev);
      });
      function endDrag(ev) {
        if (!t.dragging) return;
        t.dragging = false;
        if (t.el.releasePointerCapture && ev && ev.pointerId != null) {
          try { t.el.releasePointerCapture(ev.pointerId); } catch (err) {}
        }
      }
      t.el.addEventListener("pointerup", endDrag);
      t.el.addEventListener("pointercancel", endDrag);
    });

  })();

  /* -----------------------------------------------------------------------
     LOCAL FHE VISUALIZATION HELPERS (PALETTE-DERIVED, ZERO HARDCODED HUES)
     ----------------------------------------------------------------------- */
  function fheHexA(hex, alpha) {
    if (!hex || hex.charAt(0) !== "#") return hex;
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    return "rgba(" + r + "," + g + "," + b + "," + clamp(alpha, 0, 1).toFixed(3) + ")";
  }

  function fheBezierPt(x0, y0, x1, y1, x2, y2, x3, y3, u) {
    var iu = 1 - u;
    var b0 = iu * iu * iu;
    var b1 = 3 * iu * iu * u;
    var b2 = 3 * iu * u * u;
    var b3 = u * u * u;
    return {
      x: b0 * x0 + b1 * x1 + b2 * x2 + b3 * x3,
      y: b0 * y0 + b1 * y1 + b2 * y2 + b3 * y3
    };
  }

  function fheQuadPt(x0, y0, cx, cy, x1, y1, u) {
    var iu = 1 - u;
    return {
      x: iu * iu * x0 + 2 * iu * u * cx + u * u * x1,
      y: iu * iu * y0 + 2 * iu * u * cy + u * u * y1
    };
  }

  /* Precision rotating cyclotomic ring-polynomial glyph at tree branch junctions */
  function fheDrawRingGlyph(ctx, x, y, r, angle, strokeCol, fillCol, glowCol, energy) {
    ctx.save();
    if (energy > 0.05) {
      var gr = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * (2.2 + energy * 1.1));
      gr.addColorStop(0, fheHexA(glowCol, 0.36 * energy));
      gr.addColorStop(1, fheHexA(glowCol, 0));
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(x, y, r * (2.2 + energy * 1.1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.45 + energy * 0.65;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();

    /* Three rotating roots-of-unity spokes inside the ring polynomial */
    ctx.strokeStyle = fheHexA(strokeCol, 0.55 + energy * 0.42);
    ctx.lineWidth = 1.1;
    for (var k = 0; k < 3; k++) {
      var a = angle + k * (Math.PI * 2 / 3);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * (r * 0.72), y + Math.sin(a) * (r * 0.72));
      ctx.stroke();
    }

    /* Orbiting principal monomial phase bead */
    ctx.fillStyle = energy > 0.35 ? glowCol : strokeCol;
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * (r * 0.72), y + Math.sin(angle) * (r * 0.72), 1.65 + energy * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* -----------------------------------------------------------------------
     7. FIG. 2: MENTHE SHARED-PREFIX BOOTSTRAPPING RACE (ASIACRYPT 2026)
     ----------------------------------------------------------------------- */
  registerCanvas("vis-pub-02", function (t, now, pal) {
    var ctx = t.ctx, w = t.w, h = t.h;
    var prefixFocus = visModes.p2 === 1;
    var m = springStep(t.mS, prefixFocus ? 1 : 0, 0.11, 0.78);

    ctx.fillStyle = pal.figBg;
    ctx.fillRect(0, 0, w, h);

    var padX = 10;
    var barZoneH = 32;
    var availH = h - barZoneH - 18;
    var t1Y = 8;
    var t1H = Math.max(76, Math.floor(availH * 0.36));
    var t2Y = t1Y + t1H + 7;
    var t2H = availH - t1H - 3;

    /* Pointer coordinates and smart hover zones:
       - Hovering bottom timeline scrubs the 0..79 ms race clock with smooth damping
       - Auto-play holds briefly at 79.0 ms victory and softly dissolves before restarting */
    var px = t.mx * w;
    var py = t.my * h;
    var scrubClock = t.hover && (py >= h - barZoneH - 8);
    var rawAuto = (now / 6.4) % 1;
    var autoRace = rawAuto < 0.78 ? (rawAuto / 0.78) : 1.0;
    var resetFade = rawAuto > 0.91 ? (1 - smoothstep(0.91, 1.0, rawAuto)) : (rawAuto < 0.04 ? smoothstep(0, 0.04, rawAuto) : 1.0);
    var scrubVal = clamp((px - padX - 4) / Math.max(1, w - padX * 2 - 8), 0, 0.999);
    t.scrubW = dampVal(t.scrubW || 0, scrubClock ? 1 : 0, 10.0);
    t.scrubPos = dampVal(t.scrubPos === undefined ? autoRace : t.scrubPos, scrubVal, 14.0);
    var cyc = lerp(autoRace, t.scrubPos, t.scrubW);
    var cycleAlpha = lerp(resetFade, 1.0, t.scrubW);

    function fillRibbon(ax, ay, aw, bx, by, bw, color, alpha) {
      var mx = (ax + bx) * 0.5;
      ctx.save();
      ctx.fillStyle = fheHexA(color, alpha);
      ctx.beginPath();
      ctx.moveTo(ax, ay - aw * 0.5);
      ctx.bezierCurveTo(mx, ay - aw * 0.5, mx, by - bw * 0.5, bx, by - bw * 0.5);
      ctx.lineTo(bx, by + bw * 0.5);
      ctx.bezierCurveTo(mx, by + bw * 0.5, mx, ay + aw * 0.5, ax, ay + aw * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawCometBezier(ax, ay, bx, by, uHead, color, tailLen, radius) {
      if (uHead <= 0.01 || uHead >= 1.18) return;
      var mx = (ax + bx) * 0.5;
      var segs = 12;
      var uStart = clamp(uHead - tailLen, 0, 1);
      var uEnd = clamp(uHead, 0, 1);
      if (uEnd <= uStart) return;

      ctx.save();
      ctx.lineCap = "round";
      for (var s = 0; s < segs; s++) {
        var f0 = s / segs;
        var f1 = (s + 1) / segs;
        var pA = fheBezierPt(ax, ay, mx, ay, mx, by, bx, by, lerp(uStart, uEnd, f0));
        var pB = fheBezierPt(ax, ay, mx, ay, mx, by, bx, by, lerp(uStart, uEnd, f1));
        ctx.strokeStyle = fheHexA(color, (0.12 + 0.78 * f1 * f1));
        ctx.lineWidth = Math.max(1.2, radius * (0.35 + 0.95 * f1));
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.stroke();
      }
      if (uHead <= 1.02) {
        var hp = fheBezierPt(ax, ay, mx, ay, mx, by, bx, by, uEnd);
        var gr = ctx.createRadialGradient(hp.x, hp.y, 0.5, hp.x, hp.y, radius * 3.1);
        gr.addColorStop(0, fheHexA(color, 0.55));
        gr.addColorStop(1, fheHexA(color, 0));
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, radius * 3.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = pal.dark ? pal.fg : color;
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, radius * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    /* =====================================================================
       TOP LANE: TFHE-rs SEQUENTIAL O(n) BLIND ROTATIONS (4 QUEUED TRACKS)
       ===================================================================== */
    var hoverTop = t.hover && (py >= t1Y && py <= t1Y + t1H);
    var topEmph = lerp(1.0, 0.72, m);

    rRect(ctx, padX, t1Y, w - padX * 2, t1H, 7);
    ctx.fillStyle = pal.cardBg;
    ctx.fill();
    ctx.strokeStyle = (!prefixFocus || hoverTop) ? pal.rose : pal.rule;
    ctx.lineWidth = (!prefixFocus || hoverTop) ? 1.45 : 1;
    ctx.stroke();

    var tfheDone = cyc > 0.965 ? 1 : 0;
    ctx.font = "600 13px " + SANS;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.fillStyle = !prefixFocus ? pal.rose : pal.fgSoft;
    ctx.fillText(w >= 415 ? "TFHE-rs · O(n) Sequential Blind Rotations" : "TFHE-rs · O(n) Sequential", padX + 10, t1Y + 17);

    ctx.font = "600 13px " + MONO;
    ctx.textAlign = "right";
    ctx.fillStyle = pal.rose;
    ctx.fillText(hoverTop ? "1× Serial · " + tfheDone + "/1" : "79.0 ms · " + tfheDone + "/1", w - padX - 10, t1Y + 17);

    var lx0 = padX + 20;
    var lx1 = w - padX - 46;
    var lyTop = t1Y + 29;
    var lyBot = t1Y + t1H - 10;
    var activeTrack = Math.min(3, Math.floor(cyc * 4));
    var trackProg = (cyc * 4) - activeTrack;
    var numGates = w >= 420 ? 6 : 5;

    /* Vertical serial collector spine on right leading to the single 1/1 LUT slot */
    ctx.strokeStyle = tfheDone ? pal.rose : pal.ruleMid;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(lx1, lyTop);
    ctx.lineTo(lx1, lyBot);
    ctx.stroke();

    for (var r = 0; r < 4; r++) {
      var ry = lerp(lyTop, lyBot, r / 3);
      var isDone = (r < activeTrack) || tfheDone === 1;
      var isCur = (r === activeTrack) && tfheDone === 0;
      var isQueued = (r > activeTrack) && tfheDone === 0;

      /* Track rail */
      ctx.strokeStyle = isDone ? fheHexA(pal.rose, 0.34 * topEmph) : pal.ghost;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(lx0, ry);
      ctx.lineTo(lx1, ry);
      ctx.stroke();

      /* Completed or active progress laser */
      var curEnd = isDone ? lx1 : (isCur ? lerp(lx0, lx1, trackProg) : lx0);
      if (curEnd > lx0 + 1) {
        ctx.strokeStyle = fheHexA(pal.rose, (isCur ? 0.92 : 0.45) * topEmph * cycleAlpha);
        ctx.lineWidth = isCur ? 2.5 : 1.8;
        ctx.beginPath();
        ctx.moveTo(lx0, ry);
        ctx.lineTo(curEnd, ry);
        ctx.stroke();
      }

      /* Individual CMUX rotation gates along each sequential track */
      for (var gt = 1; gt <= numGates; gt++) {
        var gf = gt / (numGates + 1);
        var gx = lerp(lx0, lx1, gf);
        var gPassed = isDone || (isCur && trackProg >= gf);
        var gActive = isCur && Math.abs(trackProg - gf) < 0.11;
        var gPulse = gActive ? (1 - Math.abs(trackProg - gf) / 0.11) : 0;

        /* Diamond CMUX gate glyph */
        var grS = 4.2 + gPulse * 1.4;
        ctx.save();
        ctx.translate(gx, ry);
        ctx.fillStyle = gActive ? fheHexA(pal.rose, 0.28) : (gPassed ? fheHexA(pal.rose, 0.14) : pal.cardBg);
        ctx.strokeStyle = gActive ? pal.rose : (gPassed ? fheHexA(pal.rose, 0.65) : pal.ruleMid);
        ctx.lineWidth = gActive ? 1.5 : 1.0;
        ctx.beginPath();
        ctx.moveTo(0, -grS);
        ctx.lineTo(grS, 0);
        ctx.lineTo(0, grS);
        ctx.lineTo(-grS, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        /* Rotating internal blind-rotation phase needle */
        var rotA = gPassed ? (Math.PI * 0.5) : (gActive ? gPulse * Math.PI * 0.5 : 0);
        ctx.strokeStyle = gActive || gPassed ? pal.rose : pal.muted;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(-Math.cos(rotA) * 2.2, -Math.sin(rotA) * 2.2);
        ctx.lineTo(Math.cos(rotA) * 2.2, Math.sin(rotA) * 2.2);
        ctx.stroke();
        ctx.restore();
      }

      /* Active ciphertext head with glowing aura */
      if (isCur) {
        var hGrad = ctx.createRadialGradient(curEnd, ry, 0.8, curEnd, ry, 8.5);
        hGrad.addColorStop(0, fheHexA(pal.rose, 0.6));
        hGrad.addColorStop(1, fheHexA(pal.rose, 0));
        ctx.fillStyle = hGrad;
        ctx.beginPath();
        ctx.arc(curEnd, ry, 8.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = pal.rose;
        ctx.beginPath();
        ctx.arc(curEnd, ry, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      /* Left ciphertext queue badge */
      if (isQueued) {
        var qPulse = 0.5 + 0.5 * Math.sin(now * 4.2 - r * 1.1);
        ctx.strokeStyle = fheHexA(pal.rose, 0.25 + qPulse * 0.3);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(lx0 - 5, ry, 4.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = (isDone || isCur) ? pal.rose : fheHexA(pal.muted, 0.65);
      ctx.beginPath();
      ctx.arc(lx0 - 5, ry, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Single slow LUT completion slot at 79.0 ms */
    var pip1X = w - padX - 34;
    var pip1Y = (lyTop + lyBot) * 0.5 - 11;
    ctx.strokeStyle = tfheDone ? pal.rose : pal.ruleMid;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(lx1, (lyTop + lyBot) * 0.5);
    ctx.lineTo(pip1X, (lyTop + lyBot) * 0.5);
    ctx.stroke();

    rRect(ctx, pip1X, pip1Y, 24, 22, 5);
    ctx.fillStyle = tfheDone ? pal.roseSoft : pal.figInset;
    ctx.fill();
    ctx.strokeStyle = tfheDone ? pal.rose : pal.ruleMid;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.font = "600 13px " + MONO;
    ctx.textAlign = "center";
    ctx.fillStyle = tfheDone ? pal.rose : pal.muted;
    ctx.fillText(tfheDone ? "1" : "0", pip1X + 12, pip1Y + 15.5);

    /* =====================================================================
       MAIN ARENA: MentHE +/-w MONOMIAL FOLD + SHARED-AUTOMORPHISM PREFIX TREE
       ===================================================================== */
    var mRaw = cyc * 4.1017;
    var mDoneCount = Math.min(4, Math.floor(mRaw));
    var mPhase = mRaw >= 4 ? 1 : (mRaw - Math.floor(mRaw));
    var arenaEmph = lerp(0.68, 1.0, m);

    rRect(ctx, padX, t2Y, w - padX * 2, t2H, 7);
    ctx.fillStyle = pal.cardBg;
    ctx.fill();
    ctx.strokeStyle = m > 0.5 ? pal.teal : pal.rule;
    ctx.lineWidth = m > 0.5 ? 1.5 : 1;
    ctx.stroke();

    /* Subtle architectural dot grid inside MentHE arena */
    ctx.fillStyle = fheHexA(pal.muted, pal.dark ? 0.14 : 0.12);
    for (var gx0 = padX + 20; gx0 < w - padX - 58; gx0 += 26) {
      for (var gy0 = t2Y + 30; gy0 < t2Y + t2H - 10; gy0 += 22) {
        ctx.fillRect(gx0, gy0, 1.2, 1.2);
      }
    }

    var ty0 = t2Y + 31;
    var ty1 = t2Y + t2H - 12;
    var tcy = (ty0 + ty1) * 0.5;
    var spanH = ty1 - ty0;

    var slotW = w >= 450 ? 48 : 34;
    var mxIn = padX + 18;
    var mxFold = mxIn + Math.max(40, Math.floor(w * 0.11));
    var mxOut = w - padX - slotW - 18;
    var mx1 = lerp(mxFold, mxOut, 0.34);
    var mx2 = lerp(mxFold, mxOut, 0.68);

    /* Detect hovered tree depth level for interactive sharing-factor spotlight */
    var hoverArena = t.hover && (py >= t2Y && py <= t2Y + t2H);
    var hoverDepth = -1;
    if (hoverArena) {
      if (px < (mxFold + mx1) * 0.5) hoverDepth = 0;      /* +/-w Fold Hub */
      else if (px < (mx1 + mx2) * 0.5) hoverDepth = 1;    /* Depth 1: 8x shared */
      else if (px < (mx2 + mxOut) * 0.5) hoverDepth = 2;  /* Depth 2: 4x shared */
      else if (px <= mxOut + 12) hoverDepth = 3;          /* Depth 3: 2x shared */
      else hoverDepth = 4;                                /* 4 LUT Output Bank */
    }

    /* Soft vertical depth spotlight band when hovering a prefix level */
    if (hoverDepth >= 0 && hoverDepth <= 3) {
      var zBounds = [
        [mxIn - 6, (mxFold + mx1) * 0.5],
        [(mxFold + mx1) * 0.5, (mx1 + mx2) * 0.5],
        [(mx1 + mx2) * 0.5, (mx2 + mxOut) * 0.5],
        [(mx2 + mxOut) * 0.5, mxOut + 10]
      ];
      var zb = zBounds[hoverDepth];
      var zCol = hoverDepth === 0 ? pal.gold : (hoverDepth === 2 ? pal.blue : pal.teal);
      rRect(ctx, zb[0], ty0 - 6, zb[1] - zb[0], spanH + 12, 6);
      ctx.fillStyle = fheHexA(zCol, pal.dark ? 0.11 : 0.08);
      ctx.fill();
      ctx.strokeStyle = fheHexA(zCol, 0.35);
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    var banked = Math.min(4, mDoneCount + (mPhase > 0.87 ? 1 : 0));

    /* Clean single-line arena header with interactive depth-sharing readout */
    ctx.font = "600 13px " + SANS;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.fillStyle = m > 0.5 ? pal.teal : pal.fgSoft;
    var leftTitle = w >= 460
      ? "MentHE · ±w Monomial Fold + Prefix Tree"
      : (w >= 405 ? "MentHE · ±w Fold + Prefix Tree" : "MentHE · Prefix Tree");
    ctx.fillText(leftTitle, padX + 10, t2Y + 18);

    ctx.font = "600 13px " + MONO;
    ctx.textAlign = "right";
    if (hoverDepth === 0) {
      ctx.fillStyle = pal.gold;
      ctx.fillText("±w Fold · 2× Merge", w - padX - 10, t2Y + 18);
    } else if (hoverDepth === 1) {
      ctx.fillStyle = pal.teal;
      ctx.fillText("Depth 1 · 8× Shared", w - padX - 10, t2Y + 18);
    } else if (hoverDepth === 2) {
      ctx.fillStyle = pal.blue;
      ctx.fillText("Depth 2 · 4× Shared", w - padX - 10, t2Y + 18);
    } else if (hoverDepth === 3) {
      ctx.fillStyle = pal.ok;
      ctx.fillText("Depth 3 · 2× Shared", w - padX - 10, t2Y + 18);
    } else if (hoverDepth === 4) {
      ctx.fillStyle = pal.ok;
      ctx.fillText("4 LUTs · 4.1× Faster", w - padX - 10, t2Y + 18);
    } else {
      ctx.fillStyle = pal.ok;
      ctx.fillText("19.26 ms · " + banked + "/4", w - padX - 10, t2Y + 18);
    }

    var leaves = [];
    for (var li = 0; li < 8; li++) leaves.push(lerp(ty0, ty1, li / 7));
    var lv1 = [tcy - spanH * 0.25, tcy + spanH * 0.25];
    var lv2 = [tcy - spanH * 0.375, tcy - spanH * 0.125, tcy + spanH * 0.125, tcy + spanH * 0.375];

    /* Paired +/-w monomial inputs converging into the glowing Fold Hub */
    var d0A = (hoverDepth === 0 ? 0.85 : 0.44) * arenaEmph;
    for (var pr = 0; pr < 4; pr++) {
      var ya = leaves[pr * 2];
      var yb = leaves[pr * 2 + 1];
      ctx.strokeStyle = fheHexA(pal.muted, 0.32);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(mxIn - 5, ya);
      ctx.lineTo(mxIn - 8, ya);
      ctx.lineTo(mxIn - 8, yb);
      ctx.lineTo(mxIn - 5, yb);
      ctx.stroke();
    }
    for (var wi = 0; wi < 8; wi++) {
      var wy = leaves[wi];
      var wCol = (wi % 2 === 0) ? pal.gold : pal.blue;
      ctx.strokeStyle = fheHexA(wCol, d0A);
      ctx.lineWidth = hoverDepth === 0 ? 1.8 : 1.35;
      ctx.beginPath();
      ctx.moveTo(mxIn, wy);
      ctx.bezierCurveTo(mxIn + 18, wy, mxFold - 16, tcy, mxFold, tcy);
      ctx.stroke();

      ctx.fillStyle = fheHexA(wCol, 0.92 * arenaEmph);
      ctx.beginPath();
      ctx.arc(mxIn, wy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Branching 1 -> 2 -> 4 -> 8 shared-automorphism ribbons */
    var d1Alpha = (hoverDepth === 1 ? 0.48 : 0.24) * arenaEmph;
    var d2Alpha = (hoverDepth === 2 ? 0.48 : 0.23) * arenaEmph;
    var d3Alpha = (hoverDepth === 3 ? 0.52 : 0.27) * arenaEmph;

    fillRibbon(mxFold, tcy, 11.0, mx1, lv1[0], 6.4, pal.teal, d1Alpha);
    fillRibbon(mxFold, tcy, 11.0, mx1, lv1[1], 6.4, pal.teal, d1Alpha);

    for (var b1 = 0; b1 < 2; b1++) {
      fillRibbon(mx1, lv1[b1], 6.4, mx2, lv2[b1 * 2], 3.8, pal.blue, d2Alpha);
      fillRibbon(mx1, lv1[b1], 6.4, mx2, lv2[b1 * 2 + 1], 3.8, pal.blue, d2Alpha);
    }
    for (var b2 = 0; b2 < 4; b2++) {
      fillRibbon(mx2, lv2[b2], 3.8, mxOut, leaves[b2 * 2], 2.2, pal.teal, d3Alpha);
      fillRibbon(mx2, lv2[b2], 3.8, mxOut, leaves[b2 * 2 + 1], 2.2, pal.teal, d3Alpha);
    }

    /* Crisp center splines for architectural depth */
    function strokeSpline(ax, ay, bx, by, col, lw) {
      var mx = (ax + bx) * 0.5;
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.bezierCurveTo(mx, ay, mx, by, bx, by);
      ctx.stroke();
    }
    for (var s1 = 0; s1 < 2; s1++) {
      strokeSpline(mxFold, tcy, mx1, lv1[s1], fheHexA(pal.teal, hoverDepth === 1 ? 0.85 : 0.42), hoverDepth === 1 ? 1.6 : 1.0);
    }
    for (var s2 = 0; s2 < 4; s2++) {
      strokeSpline(mx1, lv1[s2 >> 1], mx2, lv2[s2], fheHexA(pal.blue, hoverDepth === 2 ? 0.85 : 0.38), hoverDepth === 2 ? 1.45 : 0.95);
    }
    for (var s3 = 0; s3 < 8; s3++) {
      strokeSpline(mx2, lv2[s3 >> 1], mxOut, leaves[s3], fheHexA(pal.teal, hoverDepth === 3 ? 0.88 : 0.42), hoverDepth === 3 ? 1.35 : 0.9);
    }

    /* Luminous synchronized Bezier wavefront pulses cascading down the prefix tree */
    var wT = clamp(mPhase / 0.88, 0, 1);
    if (mRaw < 4.02) {
      var seg0 = clamp(wT / 0.22, 0, 1.15);
      var seg1 = clamp((wT - 0.18) / 0.28, 0, 1.15);
      var seg2 = clamp((wT - 0.42) / 0.28, 0, 1.15);
      var seg3 = clamp((wT - 0.66) / 0.32, 0, 1.15);

      if (wT < 0.26) {
        for (var c0 = 0; c0 < 8; c0++) {
          drawCometBezier(mxIn, leaves[c0], mxFold, tcy, seg0, (c0 % 2 === 0) ? pal.gold : pal.blue, 0.45, 2.0);
        }
      }
      if (wT >= 0.18 && wT < 0.54) {
        for (var c1 = 0; c1 < 2; c1++) {
          drawCometBezier(mxFold, tcy, mx1, lv1[c1], seg1, pal.teal, 0.50, 3.2);
        }
      }
      if (wT >= 0.42 && wT < 0.78) {
        for (var c2 = 0; c2 < 4; c2++) {
          drawCometBezier(mx1, lv1[c2 >> 1], mx2, lv2[c2], seg2, pal.blue, 0.46, 2.6);
        }
      }
      if (wT >= 0.66) {
        for (var c3 = 0; c3 < 8; c3++) {
          drawCometBezier(mx2, lv2[c3 >> 1], mxOut, leaves[c3], seg3, pal.ok, 0.42, 2.2);
        }
      }
    }

    /* Monomial Fold Hub: multi-ring rotating harmonic core */
    var foldEnergy = clamp(1 - Math.abs(wT - 0.20) * 5.2, 0, 1);
    if (hoverDepth === 0) foldEnergy = Math.max(foldEnergy, 0.85);
    ctx.save();
    ctx.translate(mxFold, tcy);
    ctx.rotate(now * 1.4);
    ctx.strokeStyle = fheHexA(pal.gold, 0.45 + foldEnergy * 0.45);
    ctx.lineWidth = 1.25;
    ctx.setLineDash([3.2, 2.8]);
    ctx.beginPath();
    ctx.arc(0, 0, 10.2 + foldEnergy * 1.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    fheDrawRingGlyph(ctx, mxFold, tcy, 6.8, now * 2.4 + foldEnergy * 2.5, pal.gold, pal.cardBg, pal.gold, Math.max(0.28, foldEnergy));

    /* Clean +/-w label placed in open air above hub with subtle card halo */
    rRect(ctx, mxFold - 14, tcy - 29, 28, 15, 4);
    ctx.fillStyle = fheHexA(pal.cardBg, 0.9);
    ctx.fill();
    ctx.font = "600 13px " + SANS;
    ctx.fillStyle = pal.gold;
    ctx.textAlign = "center";
    ctx.fillText("±w", mxFold, tcy - 17);

    /* Active rotating ring-polynomial glyph nodes at Level 1 (2 nodes) & Level 2 (4 nodes) */
    var eLv1 = clamp(1 - Math.abs(wT - 0.46) * 5.2, 0, 1);
    if (hoverDepth === 1) eLv1 = Math.max(eLv1, 0.85);
    for (var n1 = 0; n1 < 2; n1++) {
      fheDrawRingGlyph(
        ctx, mx1, lv1[n1], 6.0,
        now * 2.1 + n1 * 1.7 + eLv1 * 3.0,
        eLv1 > 0.35 ? pal.ok : pal.teal,
        pal.cardBg, pal.teal, Math.max(0.18, eLv1)
      );
    }

    var eLv2 = clamp(1 - Math.abs(wT - 0.70) * 5.2, 0, 1);
    if (hoverDepth === 2) eLv2 = Math.max(eLv2, 0.85);
    for (var n2 = 0; n2 < 4; n2++) {
      fheDrawRingGlyph(
        ctx, mx2, lv2[n2], 4.8,
        -now * 2.5 + n2 * 1.2 - eLv2 * 3.0,
        eLv2 > 0.35 ? pal.ok : pal.blue,
        pal.cardBg, pal.blue, Math.max(0.15, eLv2)
      );
    }

    /* 8 Leaf Automorphism Outputs */
    var outPulse = clamp(1 - Math.abs(wT - 0.94) * 6.5, 0, 1);
    if (hoverDepth === 3) outPulse = Math.max(outPulse, 0.8);
    for (var oi = 0; oi < 8; oi++) {
      if (outPulse > 0.1) {
        ctx.fillStyle = fheHexA(pal.ok, 0.24 * outPulse);
        ctx.beginPath();
        ctx.arc(mxOut, leaves[oi], 5.6 + outPulse * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = (outPulse > 0.1 || banked > 0) ? pal.ok : pal.muted;
      ctx.beginPath();
      ctx.arc(mxOut, leaves[oi], 2.7, 0, Math.PI * 2);
      ctx.fill();
    }

    /* 4 Rapidly Banking LUT Output Slots: 19.26, 38.5, 57.8, 77.0 ms */
    var lutTimes = ["19.3", "38.5", "57.8", "77.0"];
    var sbX = w - padX - slotW - 6;
    var slotH = Math.min(22, Math.floor((spanH - 9) / 4));
    var slotPitch = (spanH - slotH) / 3;

    for (var bi = 0; bi < 4; bi++) {
      var by = ty0 + bi * slotPitch;
      var bOk = bi < banked;
      var isFilling = (bi === mDoneCount) && (mDoneCount < 4) && !bOk;
      var fillFrac = isFilling ? clamp(mPhase / 0.87, 0, 1) : (bOk ? 1 : 0);

      /* Subtle feeder trace from pair of leaves to each LUT slot */
      ctx.strokeStyle = bOk ? fheHexA(pal.ok, 0.45) : pal.rule;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(mxOut + 3, (leaves[bi * 2] + leaves[bi * 2 + 1]) * 0.5);
      ctx.lineTo(sbX, by + slotH * 0.5);
      ctx.stroke();

      /* Pop glow on freshly banked slot */
      var bankAge = mRaw - (bi + 0.87);
      if (bOk && bankAge >= 0 && bankAge < 0.45) {
        var pop = 1 - bankAge / 0.45;
        rRect(ctx, sbX - 2.5 * pop, by - 2.5 * pop, slotW + 5 * pop, slotH + 5 * pop, 6);
        ctx.strokeStyle = fheHexA(pal.ok, 0.55 * pop);
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      rRect(ctx, sbX, by, slotW, slotH, 4.5);
      ctx.fillStyle = bOk ? pal.okSoft : pal.figInset;
      ctx.fill();

      if (isFilling && fillFrac > 0.04) {
        ctx.save();
        rRect(ctx, sbX, by, slotW, slotH, 4.5);
        ctx.clip();
        ctx.fillStyle = fheHexA(pal.teal, pal.dark ? 0.24 : 0.16);
        ctx.fillRect(sbX, by, slotW * fillFrac, slotH);
        ctx.restore();
      }

      rRect(ctx, sbX, by, slotW, slotH, 4.5);
      ctx.strokeStyle = bOk ? pal.ok : (isFilling ? pal.teal : pal.ruleMid);
      ctx.lineWidth = bOk || isFilling ? 1.25 : 1.0;
      ctx.stroke();

      ctx.font = "600 13px " + MONO;
      ctx.textAlign = "center";
      ctx.fillStyle = bOk ? pal.ok : (isFilling ? pal.teal : pal.muted);
      var slotTxt = w >= 450 ? lutTimes[bi] : (bOk ? "✓" + (bi + 1) : "#" + (bi + 1));
      ctx.fillText(slotTxt, sbX + slotW * 0.5, by + slotH * 0.5 + 4.5);
    }

    /* =====================================================================
       SYNCHRONIZED WALL-CLOCK RACE BAR (0 ms -> 79.0 ms)
       ===================================================================== */
    var barY = h - 24;
    var bx0 = padX + 4, bx1 = w - padX - 4, bw = bx1 - bx0;
    rRect(ctx, bx0, barY - 3, bw, 6, 3);
    ctx.fillStyle = pal.ghost;
    ctx.fill();

    var pGrad = ctx.createLinearGradient(bx0, 0, bx0 + Math.max(8, bw * cyc), 0);
    pGrad.addColorStop(0, pal.teal);
    pGrad.addColorStop(1, pal.ok);
    ctx.save();
    ctx.globalAlpha = cycleAlpha;
    rRect(ctx, bx0, barY - 3, Math.max(4, bw * cyc), 6, 3);
    ctx.fillStyle = pGrad;
    ctx.fill();
    ctx.restore();

    /* Four MentHE milestone markers at 19.26, 38.5, 57.8, 77.0 ms */
    for (var mk = 1; mk <= 4; mk++) {
      var fracM = (mk * 19.26) / 79.0;
      var mxTick = bx0 + bw * fracM;
      var reached = cyc >= fracM - 0.005;
      ctx.save();
      ctx.translate(mxTick, barY);
      ctx.fillStyle = reached ? pal.ok : pal.cardBg;
      ctx.strokeStyle = reached ? pal.ok : pal.teal;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -4.5);
      ctx.lineTo(4.2, 0);
      ctx.lineTo(0, 4.5);
      ctx.lineTo(-4.2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    /* Live clock needle */
    var curX = bx0 + bw * cyc;
    ctx.fillStyle = pal.dark ? pal.fg : pal.teal;
    ctx.beginPath();
    ctx.arc(curX, barY, 3.8, 0, Math.PI * 2);
    ctx.fill();

    /* Bottom race metrics: strictly >= 13px, responsive to narrow widths */
    var lblY = h - 5;
    ctx.textBaseline = "alphabetic";
    if (w >= 470) {
      ctx.font = "560 13px " + MONO;
      ctx.textAlign = "left";
      ctx.fillStyle = pal.muted;
      ctx.fillText("0 ms", bx0, lblY);

      var tick1X = bx0 + bw * (19.26 / 79.0);
      ctx.textAlign = "center";
      ctx.fillStyle = pal.teal;
      ctx.fillText("19.26 ms", Math.max(bx0 + 86, tick1X), lblY);

      drawMathRuns(ctx, [
        { t: "4.1× Faster · " },
        { t: "O", i: true }, { t: "(" },
        { t: "ρ", i: true }, { t: "n", i: true },
        { t: "1/ρ", sup: true, i: true },
        { t: "L", i: true }, { t: "2", sup: true },
        { t: ")" }
      ], bx0 + bw * 0.61, lblY, {
        size: 13,
        color: pal.ok,
        weight: "600",
        align: "center",
        maxWidth: Math.max(120, bw * 0.56),
        minSize: 11.5
      });

      ctx.font = "600 13px " + MONO;
      ctx.textAlign = "right";
      ctx.fillStyle = pal.rose;
      ctx.fillText("79.0 ms", bx1, lblY);
    } else {
      ctx.font = "600 13px " + MONO;
      ctx.textAlign = "left";
      ctx.fillStyle = pal.teal;
      ctx.fillText("19.26 ms", bx0, lblY);

      ctx.font = "600 13px " + SANS;
      ctx.textAlign = "center";
      ctx.fillStyle = pal.ok;
      ctx.fillText(w >= 390 ? "4.1× Faster" : "4.1×", bx0 + bw * 0.52, lblY);

      ctx.font = "600 13px " + MONO;
      ctx.textAlign = "right";
      ctx.fillStyle = pal.rose;
      ctx.fillText("79.0 ms", bx1, lblY);
    }
  }, function (t) {
    t.mS = { x: 1, v: 0 };
  });

  /* -----------------------------------------------------------------------
     12. FIG. 7: COMPACT-KEY GPU FHEW ON-CHIP SRAM BSGS vs OFF-CHIP VRAM
     ----------------------------------------------------------------------- */
  registerCanvas("vis-pub-07", function (t, now, pal) {
    var ctx = t.ctx, w = t.w, h = t.h;
    var bsgs = visModes.p7 === 1;
    var m = springStep(t.mS, bsgs ? 1 : 0, 0.11, 0.78);

    ctx.fillStyle = pal.figBg;
    ctx.fillRect(0, 0, w, h);

    var leftW = Math.floor(w * 0.44);
    var bx0 = leftW + 10;
    var rw = w - bx0 - 10;
    var cx = Math.round(leftW * 0.50);
    var cy = 112;
    var sramHalf = clamp(Math.floor(Math.min(leftW * 0.305, 55)), 37, 55);
    var rRing = sramHalf * 0.73;
    var rOverflow = sramHalf + 16;

    /* =====================================================================
       LEFT SILICON DIE: ETCHED ON-CHIP SRAM & (Z/2NZ)* 24-SLOT BSGS RING
       ===================================================================== */
    ctx.font = "600 13px " + (leftW >= 195 ? SANS : MONO);
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "center";
    ctx.fillStyle = m > 0.5 ? pal.teal : pal.rose;
    var dieHeader = leftW >= 195
      ? (m > 0.5 ? "On-Chip SRAM · (Z/2NZ)*" : "Off-Chip VRAM · O(N)")
      : (m > 0.5 ? "2√N SRAM" : "O(N) VRAM");
    ctx.fillText(dieHeader, cx, 20);

    /* Subtle PCB/interposer micro-grid behind the silicon die */
    ctx.strokeStyle = fheHexA(pal.muted, pal.dark ? 0.08 : 0.07);
    ctx.lineWidth = 1;
    for (var pgx = cx - sramHalf - 20; pgx <= cx + sramHalf + 20; pgx += 16) {
      ctx.beginPath();
      ctx.moveTo(pgx, 30);
      ctx.lineTo(pgx, 192);
      ctx.stroke();
    }

    /* High-speed PCB memory-bus traces linking die right pads to RTX 5090 engine */
    var busLanes = 5;
    for (var bl = 0; bl < busLanes; bl++) {
      var bOff = lerp(-sramHalf * 0.64, sramHalf * 0.64, bl / (busLanes - 1));
      var byTrace = cy + bOff;
      ctx.strokeStyle = m > 0.5 ? fheHexA(pal.teal, 0.52) : fheHexA(pal.rose, 0.38);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + sramHalf + 5, byTrace);
      ctx.lineTo(bx0, byTrace);
      ctx.stroke();

      /* Animated memory-bus transfer bead */
      var busU = m > 0.5
        ? ((now * 2.5 + bl * 0.19) % 1)
        : ((now * 0.28 + bl * 0.21) % 0.55);
      var bpx = lerp(cx + sramHalf + 6, bx0 - 2, busU);
      ctx.fillStyle = fheHexA(m > 0.5 ? pal.ok : pal.rose, m > 0.5 ? 0.28 : 0.18);
      ctx.beginPath();
      ctx.arc(bpx, byTrace, m > 0.5 ? 4.8 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = m > 0.5 ? pal.ok : pal.rose;
      ctx.beginPath();
      ctx.arc(bpx, byTrace, m > 0.5 ? 2.1 : 1.7, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Off-Chip HBM/VRAM Overflow Perimeter (visible as m -> 0) */
    if (m < 0.92) {
      var spillA = 1 - m;
      ctx.save();
      ctx.strokeStyle = fheHexA(pal.rose, 0.55 * spillA);
      ctx.fillStyle = fheHexA(pal.rose, (pal.dark ? 0.08 : 0.06) * spillA);
      ctx.lineWidth = 1.3;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(cx, cy, rOverflow + 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    /* Breathing SRAM Die Aura (visible as m -> 1) */
    if (m > 0.15) {
      var sPulse = 0.5 + 0.5 * Math.sin(now * 2.6);
      var dieGlow = ctx.createRadialGradient(cx, cy, sramHalf * 0.5, cx, cy, sramHalf * 1.42);
      dieGlow.addColorStop(0, fheHexA(pal.teal, (pal.dark ? 0.20 : 0.12) * m * (0.8 + 0.2 * sPulse)));
      dieGlow.addColorStop(1, fheHexA(pal.teal, 0));
      ctx.fillStyle = dieGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, sramHalf * 1.42, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Silicon Package Metallic Contact Pins (5 per side) */
    for (var pin = -2; pin <= 2; pin++) {
      var pOff = pin * (sramHalf * 0.34);
      var pinCol = m > 0.5 ? ((pin % 2 === 0) ? pal.gold : pal.teal) : pal.rose;
      ctx.fillStyle = fheHexA(pinCol, m > 0.5 ? 0.85 : 0.55);
      ctx.fillRect(cx + pOff - 2, cy - sramHalf - 5, 4, 5);
      ctx.fillRect(cx + pOff - 2, cy + sramHalf, 4, 5);
      ctx.fillRect(cx - sramHalf - 5, cy + pOff - 2, 5, 4);
      ctx.fillRect(cx + sramHalf, cy + pOff - 2, 5, 4);
    }

    /* Etched Silicon Die Package Body & Recessed Cavity */
    rRect(ctx, cx - sramHalf, cy - sramHalf, sramHalf * 2, sramHalf * 2, 9);
    ctx.fillStyle = pal.cardBg;
    ctx.fill();
    ctx.strokeStyle = m > 0.5 ? pal.teal : pal.rose;
    ctx.lineWidth = 1.75;
    ctx.stroke();

    rRect(ctx, cx - sramHalf + 4, cy - sramHalf + 4, (sramHalf - 4) * 2, (sramHalf - 4) * 2, 6);
    ctx.fillStyle = fheHexA(pal.figInset, pal.dark ? 0.55 : 0.45);
    ctx.fill();
    ctx.strokeStyle = fheHexA(m > 0.5 ? pal.teal : pal.rose, 0.24);
    ctx.lineWidth = 1;
    ctx.stroke();

    /* Corner die orientation fiducial triangle */
    ctx.fillStyle = m > 0.5 ? pal.gold : pal.rose;
    ctx.beginPath();
    ctx.moveTo(cx - sramHalf + 7, cy - sramHalf + 7);
    ctx.lineTo(cx - sramHalf + 13, cy - sramHalf + 7);
    ctx.lineTo(cx - sramHalf + 7, cy - sramHalf + 13);
    ctx.closePath();
    ctx.fill();

    /* Automorphism Group Ring (Z/2NZ)* with 24 Visible Generator Slots
       Factorized as 4 Giant steps (stride 6: slots 0, 6, 12, 18) + 5 Baby steps (1..5) */
    var N_SLOTS = 24;
    var G_STRIDE = 6;
    function slotPt(idx, rad) {
      var a = -Math.PI * 0.5 + (idx / N_SLOTS) * Math.PI * 2;
      return { x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad, a: a };
    }

    /* Subtle etched ring dial & center reticle */
    ctx.strokeStyle = fheHexA(pal.blue, 0.36);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(cx, cy, rRing, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = fheHexA(pal.muted, 0.24);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy);
    ctx.lineTo(cx + 5, cy);
    ctx.moveTo(cx, cy - 5);
    ctx.lineTo(cx, cy + 5);
    ctx.stroke();

    /* Target exponent selection: pointer hover snaps directly to any of the 24 slots */
    var px = t.mx * w, py = t.my * h;
    var hoveringDie = t.hover && (px < bx0 - 4) && (py >= 24 && py <= 198);
    var autoSeq = [15, 20, 10, 22, 14, 17, 8, 23, 11, 19];
    var targetIdx;
    if (hoveringDie) {
      var ha = Math.atan2(py - cy, px - cx) + Math.PI * 0.5;
      if (ha < 0) ha += Math.PI * 2;
      targetIdx = Math.round((ha / (Math.PI * 2)) * N_SLOTS) % N_SLOTS;
      if (targetIdx === 0) targetIdx = 1;
    } else {
      targetIdx = autoSeq[Math.floor(now * 0.72) % autoSeq.length];
    }

    var babyStep = targetIdx % G_STRIDE;
    var giantCount = Math.floor(targetIdx / G_STRIDE);

    /* Mode-specific ring dynamics */
    if (m > 0.38) {
      var bsgsA = clamp((m - 0.38) / 0.62, 0, 1);
      var hopCycle = hoveringDie ? ((now * 1.65) % 1) : ((now * 0.72) % 1);
      var p0 = slotPt(0, rRing);
      var pb = slotPt(babyStep, rRing);
      var pt = slotPt(targetIdx, rRing);

      /* Hop 1: Baby-step arc (0 -> babyStep) along ring in glowing teal */
      if (babyStep > 0) {
        var bProg = clamp(hopCycle / 0.44, 0, 1);
        ctx.save();
        ctx.strokeStyle = fheHexA(pal.teal, 0.26 * bsgsA);
        ctx.lineWidth = 4.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(cx, cy, rRing, p0.a, pb.a);
        ctx.stroke();

        ctx.strokeStyle = fheHexA(pal.teal, 0.95 * bsgsA);
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(cx, cy, rRing, p0.a, lerp(p0.a, pb.a, easeOutCubic(bProg)));
        ctx.stroke();

        if (bProg < 0.99) {
          var ba = lerp(p0.a, pb.a, easeOutCubic(bProg));
          ctx.fillStyle = pal.dark ? pal.fg : pal.teal;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(ba) * rRing, cy + Math.sin(ba) * rRing, 3.0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      /* Hop 2: Giant-step geodesic chord (babyStep -> targetIdx) in radiant gold */
      if (giantCount > 0) {
        var gStart = babyStep > 0 ? 0.38 : 0.04;
        var gProg = clamp((hopCycle - gStart) / 0.46, 0, 1);
        var midX = (pb.x + pt.x) * 0.5;
        var midY = (pb.y + pt.y) * 0.5;
        /* Pull control point toward die center with graceful bow for diametric hops */
        var ctrlX = lerp(midX, cx, 0.58);
        var ctrlY = lerp(midY, cy, 0.58);
        var md = Math.hypot(midX - cx, midY - cy);
        if (md < rRing * 0.42) {
          var dxG = pt.x - pb.x, dyG = pt.y - pb.y;
          var dLen = Math.hypot(dxG, dyG) || 1;
          var bow = (1 - md / (rRing * 0.42)) * rRing * 0.34;
          ctrlX += (-dyG / dLen) * bow;
          ctrlY += (dxG / dLen) * bow;
        }

        ctx.save();
        ctx.strokeStyle = fheHexA(pal.gold, 0.24 * bsgsA);
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.moveTo(pb.x, pb.y);
        ctx.quadraticCurveTo(ctrlX, ctrlY, pt.x, pt.y);
        ctx.stroke();

        var gE = easeOutCubic(gProg);
        if (gE > 0.02) {
          ctx.strokeStyle = fheHexA(pal.gold, 0.95 * bsgsA);
          ctx.lineWidth = 2.2;
          ctx.lineCap = "round";
          ctx.beginPath();
          var gSegs = 18;
          for (var gs = 0; gs <= gSegs; gs++) {
            var qp = fheQuadPt(pb.x, pb.y, ctrlX, ctrlY, pt.x, pt.y, (gs / gSegs) * gE);
            if (gs === 0) ctx.moveTo(qp.x, qp.y);
            else ctx.lineTo(qp.x, qp.y);
          }
          ctx.stroke();

          /* Traveling geodesic photon & arrowhead upon arrival */
          var headQ = fheQuadPt(pb.x, pb.y, ctrlX, ctrlY, pt.x, pt.y, gE);
          var prevQ = fheQuadPt(pb.x, pb.y, ctrlX, ctrlY, pt.x, pt.y, Math.max(0, gE - 0.08));
          var qAng = Math.atan2(headQ.y - prevQ.y, headQ.x - prevQ.x);
          if (gE > 0.85) {
            ctx.fillStyle = pal.gold;
            ctx.beginPath();
            ctx.moveTo(headQ.x, headQ.y);
            ctx.lineTo(headQ.x - 6.5 * Math.cos(qAng - 0.44), headQ.y - 6.5 * Math.sin(qAng - 0.44));
            ctx.lineTo(headQ.x - 6.5 * Math.cos(qAng + 0.44), headQ.y - 6.5 * Math.sin(qAng + 0.44));
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.fillStyle = pal.dark ? pal.fg : pal.gold;
            ctx.beginPath();
            ctx.arc(headQ.x, headQ.y, 2.9, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      /* Expanding emerald resonance ripple at target exponent s_k */
      var rip = (hopCycle > 0.72) ? ((hopCycle - 0.72) / 0.28) : (hoveringDie ? ((now * 1.8) % 1) : 0);
      if (rip > 0) {
        ctx.strokeStyle = fheHexA(pal.ok, (1 - rip) * 0.75 * bsgsA);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.5 + rip * 8.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      /* O(N) VRAM Spill: congested crimson memory fetches piercing the SRAM boundary */
      var vramA = 1 - m / 0.38;
      for (var vs = 0; vs < N_SLOTS; vs++) {
        var vp = slotPt(vs, rOverflow);
        var stallPulse = 0.25 + 0.45 * Math.max(0, Math.sin(now * 3.2 - vs * 0.45));
        ctx.strokeStyle = fheHexA(pal.rose, stallPulse * vramA);
        ctx.lineWidth = (vs % 3 === 0) ? 1.35 : 0.85;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(vp.x, vp.y);
        ctx.stroke();
      }
    }

    /* Render all 24 generator slots, morphing physically between SRAM (rRing) and VRAM spill (rOverflow) */
    var morphRad = lerp(rOverflow, rRing, easeInOutCubic(m));
    for (var ni = 0; ni < N_SLOTS; ni++) {
      var isGiant = (ni % G_STRIDE === 0);
      var isBaby = (ni > 0 && ni < G_STRIDE);
      var isCompactPin = isGiant || isBaby;
      var isTarget = (ni === targetIdx);

      /* In SRAM mode only the 2*sqrt(N) pins stay lit; in VRAM mode all 24 spill outside */
      var slotRad = isCompactPin ? lerp(rOverflow, rRing, easeInOutCubic(m)) : morphRad;
      var np = slotPt(ni, slotRad);

      if (m > 0.45) {
        if (isTarget) {
          ctx.fillStyle = fheHexA(pal.ok, 0.28);
          ctx.beginPath();
          ctx.arc(np.x, np.y, 6.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = pal.ok;
          ctx.beginPath();
          ctx.arc(np.x, np.y, 3.6, 0, Math.PI * 2);
          ctx.fill();
        } else if (isGiant) {
          /* Diamond Giant-step pin g^(j*sqrt(N)) */
          ctx.save();
          ctx.translate(np.x, np.y);
          ctx.fillStyle = pal.gold;
          ctx.beginPath();
          ctx.moveTo(0, -4.0);
          ctx.lineTo(4.0, 0);
          ctx.lineTo(0, 4.0);
          ctx.lineTo(-4.0, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else if (isBaby) {
          /* Circular Baby-step pin g^i */
          ctx.fillStyle = pal.teal;
          ctx.beginPath();
          ctx.arc(np.x, np.y, 2.9, 0, Math.PI * 2);
          ctx.fill();
        } else {
          /* Non-stored synthesized group slot (subtle ring tick) */
          ctx.fillStyle = fheHexA(pal.muted, 0.45);
          ctx.beginPath();
          ctx.arc(np.x, np.y, 1.55, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        /* All 24 O(N) keys overflowing outside SRAM in stressed crimson */
        ctx.fillStyle = isTarget ? pal.gold : pal.rose;
        ctx.beginPath();
        ctx.arc(np.x, np.y, isTarget ? 3.4 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    /* Live BSGS 2-hop algebraic readout & compact key-size meter below silicon die */
    ctx.font = "600 13px " + MONO;
    ctx.textAlign = "center";
    if (m > 0.5) {
      ctx.fillStyle = pal.teal;
      var eqStr = leftW >= 200
        ? ("g^" + babyStep + " · g^" + (giantCount * G_STRIDE) + " → s_" + targetIdx)
        : ("2-hop → s_" + targetIdx);
      ctx.fillText(eqStr, cx, 206);
    } else {
      ctx.fillStyle = pal.rose;
      ctx.fillText(leftW >= 195 ? "(Z/2NZ)* · VRAM Spill" : "VRAM Spill", cx, 206);
    }

    var meterX = 12, meterW = leftW - 18;
    var my1 = h - 50, my2 = h - 25;

    ctx.font = "560 13px " + MONO;
    ctx.textAlign = "left";
    ctx.fillStyle = pal.muted;
    ctx.fillText("O(N)", meterX, my1 + 8);
    var barStartX = meterX + 40;
    var barMaxW = Math.max(40, meterW - 40);
    rRect(ctx, barStartX, my1, barMaxW, 8, 4);
    ctx.fillStyle = pal.roseSoft;
    ctx.fill();
    ctx.strokeStyle = pal.rose;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = "600 13px " + MONO;
    ctx.fillStyle = pal.teal;
    ctx.fillText("2√N", meterX, my2 + 8);
    var compactW = Math.max(14, barMaxW / 7.43);
    rRect(ctx, barStartX, my2, compactW, 8, 4);
    ctx.fillStyle = pal.teal;
    ctx.fill();

    ctx.font = "600 13px " + SANS;
    ctx.fillStyle = pal.teal;
    ctx.fillText(leftW >= 185 ? "7.43× smaller" : "7.43×", barStartX + compactW + 6, my2 + 8.5);

    /* =====================================================================
       RIGHT ENGINE: RTX 5090 62-BIT NTT WARP ENGINE + LIVE THROUGHPUT METER
       ===================================================================== */
    var smY = 10, smH = h - 94;

    rRect(ctx, bx0, smY, rw, smH, 7);
    ctx.fillStyle = pal.cardBg;
    ctx.fill();
    ctx.strokeStyle = m > 0.5 ? pal.teal : pal.rose;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.font = "600 13px " + SANS;
    ctx.textAlign = "left";
    ctx.fillStyle = pal.fg;
    ctx.fillText(rw >= 225 ? "RTX 5090 · 62-bit NTT" : "RTX 5090 NTT", bx0 + 10, smY + 20);

    ctx.font = "600 13px " + MONO;
    ctx.textAlign = "right";
    ctx.fillStyle = m > 0.5 ? pal.ok : pal.rose;
    var latTxt = m > 0.5 ? (rw >= 265 ? "0.177 ms/bit" : "0.177 ms") : "17.5 ms";
    ctx.fillText(latTxt, bx0 + rw - 10, smY + 20);

    var laneX0 = bx0 + 12, laneX1 = bx0 + rw - 12;
    var laneTop = smY + 42, laneBot = smY + smH - 38;
    var hoverWarp = (t.hover && px >= bx0 && px <= bx0 + rw && py >= laneTop - 10 && py <= laneBot + 10)
      ? clamp(Math.round(((py - laneTop) / Math.max(1, laneBot - laneTop)) * 4), 0, 4)
      : -1;

    /* Subtle NTT radix-butterfly stage grid & shimmering diagonal cross-links */
    var stageFracs = [0.22, 0.50, 0.78];
    for (var stg = 0; stg < stageFracs.length; stg++) {
      var sx = lerp(laneX0, laneX1, stageFracs[stg]);
      ctx.strokeStyle = fheHexA(pal.muted, pal.dark ? 0.14 : 0.12);
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(sx, laneTop - 6);
      ctx.lineTo(sx, laneBot + 6);
      ctx.stroke();
      ctx.setLineDash([]);

      /* Shimmering NTT butterfly cross-connections in SRAM mode */
      if (m > 0.45) {
        var bPulse = 0.5 + 0.5 * Math.sin(now * 6.5 - stg * 1.9);
        ctx.strokeStyle = fheHexA(pal.teal, (0.09 + 0.18 * bPulse) * m);
        ctx.lineWidth = 1.1;
        for (var bln = 0; bln < 4; bln++) {
          var yA = lerp(laneTop, laneBot, bln / 4);
          var yB = lerp(laneTop, laneBot, (bln + 1) / 4);
          ctx.beginPath();
          ctx.moveTo(sx - 8, yA);
          ctx.lineTo(sx + 8, yB);
          ctx.moveTo(sx - 8, yB);
          ctx.lineTo(sx + 8, yA);
          ctx.stroke();
        }
      }
    }

    /* 5 Dynamic Streaming SIMD/SM Warp Lanes */
    for (var ln = 0; ln < 5; ln++) {
      var ly = lerp(laneTop, laneBot, ln / 4);
      var isHovLane = (ln === hoverWarp);

      /* Warp lane channel */
      ctx.strokeStyle = m > 0.5
        ? fheHexA(isHovLane ? pal.teal : pal.blue, isHovLane ? 0.28 : 0.14)
        : fheHexA(pal.rose, 0.14);
      ctx.lineWidth = isHovLane ? 7.2 : 5.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(laneX0, ly);
      ctx.lineTo(laneX1, ly);
      ctx.stroke();

      if (m > 0.35) {
        /* Fast emerald & teal streaming SIMD warp packets with comet trails */
        var speed = isHovLane ? 2.65 : 2.15;
        for (var pk = 0; pk < 3; pk++) {
          var pu = (now * speed + ln * 0.19 + pk * 0.333) % 1;
          var pW = 18;
          var pHeadX = lerp(laneX0 + 4, laneX1 - pW, pu);
          var pCol = (pk === 0 || isHovLane) ? pal.ok : (pk === 1 ? pal.teal : pal.blue);

          /* Tapered comet trail */
          var tLen = Math.min(24, pHeadX - laneX0);
          if (tLen > 2) {
            var tg = ctx.createLinearGradient(pHeadX - tLen, 0, pHeadX, 0);
            tg.addColorStop(0, fheHexA(pCol, 0));
            tg.addColorStop(1, fheHexA(pCol, 0.45));
            ctx.fillStyle = tg;
            ctx.fillRect(pHeadX - tLen, ly - 2.2, tLen, 4.4);
          }

          /* Luminous SIMD packet capsule */
          rRect(ctx, pHeadX, ly - 2.9, pW, 5.8, 2.9);
          ctx.fillStyle = pCol;
          ctx.fill();
        }
      } else {
        /* Stuttering crimson memory-starved packets stalled behind VRAM wait barrier */
        var chokeLnX = lerp(laneX0, laneX1, 0.34);
        var jitter = Math.sin(now * 9.0 + ln * 1.7) * 1.6;
        ctx.fillStyle = pal.rose;
        rRect(ctx, chokeLnX - 18 + jitter, ly - 2.7, 12, 5.4, 2.6);
        ctx.fill();

        /* Occasional starved packet trickling past stall barrier */
        var trickleU = (now * 0.16 + ln * 0.23) % 1;
        ctx.fillStyle = fheHexA(pal.rose, 0.65);
        rRect(ctx, lerp(chokeLnX + 4, laneX1 - 12, trickleU), ly - 2.4, 9, 4.8, 2.4);
        ctx.fill();

        /* Memory stall barrier tick */
        ctx.strokeStyle = fheHexA(pal.rose, 0.72);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(chokeLnX, ly - 5);
        ctx.lineTo(chokeLnX, ly + 5);
        ctx.stroke();
      }
    }

    /* Live SM Throughput Counter & Speedup Badge */
    var curOps = Math.round(lerp(57, 5665, easeInOutCubic(m)));
    ctx.font = "700 15px " + MONO;
    ctx.textAlign = "left";
    ctx.fillStyle = m > 0.5 ? pal.ok : pal.rose;
    ctx.fillText(curOps.toLocaleString() + " OPS", bx0 + 10, smY + smH - 11);

    ctx.font = "600 13px " + SANS;
    ctx.textAlign = "right";
    ctx.fillStyle = m > 0.5 ? pal.teal : pal.rose;
    var spTxt = m > 0.5 ? (rw >= 210 ? "99.1× Speedup" : "99.1×") : (rw >= 210 ? "VRAM Starved" : "Stalled");
    ctx.fillText(spTxt, bx0 + rw - 10, smY + smH - 11);

    /* =====================================================================
       BOTTOM RIGHT: LIVE DUAL THROUGHPUT COMPARISON METER (SRAM vs VRAM)
       ===================================================================== */
    var vrY = smY + smH + 8;
    var vrH = h - vrY - 10;
    rRect(ctx, bx0, vrY, rw, vrH, 7);
    ctx.fillStyle = pal.figInset;
    ctx.fill();
    ctx.strokeStyle = pal.ruleMid;
    ctx.lineWidth = 1;
    ctx.stroke();

    var mBarX = bx0 + 10;
    var mBarW = rw - 20;

    /* Row 1: 2*sqrt(N) On-Chip SRAM (5,665 OPS) */
    var r1TextY = vrY + 18;
    var r1BarY = vrY + 23;
    ctx.font = "600 13px " + MONO;
    ctx.textAlign = "left";
    ctx.fillStyle = m > 0.5 ? pal.teal : pal.fgSoft;
    ctx.fillText("2√N SRAM", mBarX, r1TextY);

    ctx.font = "600 13px " + MONO;
    ctx.textAlign = "right";
    ctx.fillStyle = m > 0.5 ? pal.ok : pal.muted;
    ctx.fillText("5,665 OPS", mBarX + mBarW, r1TextY);

    rRect(ctx, mBarX, r1BarY, mBarW, 6, 3);
    ctx.fillStyle = pal.ghost;
    ctx.fill();
    var sramGrad = ctx.createLinearGradient(mBarX, 0, mBarX + mBarW, 0);
    sramGrad.addColorStop(0, pal.teal);
    sramGrad.addColorStop(1, pal.ok);
    rRect(ctx, mBarX, r1BarY, mBarW, 6, 3);
    ctx.fillStyle = sramGrad;
    ctx.globalAlpha = m > 0.5 ? 1 : 0.42;
    ctx.fill();
    if (m > 0.5) {
      var shimmerX = mBarX + ((now * 0.9) % 1) * (mBarW - 26);
      rRect(ctx, shimmerX, r1BarY, 26, 6, 3);
      ctx.fillStyle = fheHexA(pal.fg, pal.dark ? 0.35 : 0.25);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    /* Row 2: O(N) Off-Chip VRAM (~57 OPS, Memory-Bus Bottleneck) */
    var r2TextY = vrY + 46;
    var r2BarY = vrY + 51;
    ctx.font = "560 13px " + SANS;
    ctx.textAlign = "left";
    ctx.fillStyle = m <= 0.5 ? pal.rose : pal.muted;
    ctx.fillText(rw >= 225 ? "O(N) Off-Chip VRAM" : "O(N) VRAM", mBarX, r2TextY);

    ctx.font = "600 13px " + MONO;
    ctx.textAlign = "right";
    ctx.fillStyle = pal.rose;
    ctx.fillText("~57 OPS", mBarX + mBarW, r2TextY);

    rRect(ctx, mBarX, r2BarY, mBarW, 6, 3);
    ctx.fillStyle = pal.roseSoft;
    ctx.fill();

    var chokeX = mBarX + Math.max(24, mBarW * 0.18);
    rRect(ctx, mBarX, r2BarY, Math.max(8, mBarW * 0.045), 6, 3);
    ctx.fillStyle = pal.rose;
    ctx.fill();

    /* Queued stall pulses jostling at the VRAM choke point */
    for (var qk = 0; qk < 2; qk++) {
      var jg = Math.sin(now * 5.2 + qk * 1.4) * 1.2;
      ctx.fillStyle = fheHexA(pal.rose, 0.85);
      rRect(ctx, chokeX + 8 + qk * 14 + jg, r2BarY + 0.8, 9, 4.4, 2.2);
      ctx.fill();
    }
    ctx.strokeStyle = pal.rose;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([2.2, 2.2]);
    ctx.beginPath();
    ctx.moveTo(chokeX, r2BarY - 3);
    ctx.lineTo(chokeX, r2BarY + 9);
    ctx.stroke();
    ctx.setLineDash([]);
  }, function (t) {
    t.mS = { x: 1, v: 0 };
  });

  /* -----------------------------------------------------------------------
     12B. FIG. 8: INTERACTIVE 3-VECTOR RSA ATTACK SCHEMATIC (#08)
     ----------------------------------------------------------------------- */
  var rsaHoverVec = -1;
  var rsaChips = document.querySelectorAll("[data-rsa-vec]");
  for (var rc = 0; rc < rsaChips.length; rc++) {
    (function (chip) {
      var vIdx = parseInt(chip.getAttribute("data-rsa-vec"), 10);
      chip.addEventListener("pointerenter", function () { rsaHoverVec = vIdx; });
      chip.addEventListener("pointerleave", function () { rsaHoverVec = -1; });
      chip.addEventListener("click", function () {
        visModes.p8 = vIdx;
        visPinnedUntil.p8 = performance.now() * 0.001 + 15;
        syncSwitchUI("p8", vIdx);
      });
    })(rsaChips[rc]);
  }


  /* -----------------------------------------------------------------------
     9. FIG. 4: MOD-8 WALSH PARITY PROOF WITHOUT WORDS (#04)
     ----------------------------------------------------------------------- */
  registerCanvas("vis-pub-04", function (t, now, pal) {
    var ctx = t.ctx, w = t.w, h = t.h;
    var proofMode = visModes.p4 === 1;

    var padX = 14;
    var verdictH = 48;
    var stageTop = 28;
    var stageBot = h - verdictH - 12;
    var stageH = Math.max(120, stageBot - stageTop);

    var gridSz = clamp(Math.floor(Math.min(w * 0.275, stageH - 22)), 98, 134);
    var gx0 = padX + 4;
    var gy0 = Math.round(stageTop + (stageH - 22 - gridSz) * 0.5);
    var gPitch = gridSz / 8;
    var gCell = Math.max(9.5, gPitch - 2.2);

    var bx0 = gx0 + gridSz + clamp(Math.round(w * 0.052), 20, 32);
    var bAreaW = (w - padX) - bx0;
    var bGap = 8;
    var bW = (bAreaW - bGap * 3) / 4;
    var tGap = 3.2;
    var tile = clamp(Math.floor(Math.min((bW - 12 - tGap) / 2, (stageH - 34 - 3 * tGap) / 4)), 12, 18);
    var bInnerH = 4 * tile + 3 * tGap;
    var by0 = Math.round(gy0 + (gridSz - bInnerH) * 0.5 + 3);
    var by1 = by0 + bInnerH + 7;

    /* Pointer inspection: left grid inspects Boolean cells; right buckets scrub proof */
    var ptrX = t.mx * w;
    var ptrY = t.my * h;
    var hoverGrid = t.hover && ptrX >= gx0 - 4 && ptrX <= gx0 + gridSz + 4 && ptrY >= gy0 - 4 && ptrY <= gy0 + gridSz + 4;
    var hoverBuckets = proofMode && t.hover && ptrX >= bx0 - 8 && ptrX <= w - padX && ptrY >= stageTop && ptrY <= stageBot;
    var hoverCellIdx = -1;
    var hoverActiveIdx = -1;
    if (hoverGrid) {
      var hc = clamp(Math.floor((ptrX - gx0) / gPitch), 0, 7);
      var hr = clamp(Math.floor((ptrY - gy0) / gPitch), 0, 7);
      hoverCellIdx = hr * 8 + hc;
      hoverActiveIdx = t.cellToActive[hoverCellIdx];
    }

    var targetU;
    if (!proofMode) {
      targetU = 0;
    } else if (hoverBuckets) {
      targetU = clamp((ptrX - bx0) / Math.max(1, bAreaW), 0, 1);
    } else {
      var cyc = (now / 7.4) % 1;
      if (cyc < 0.11) targetU = 0;
      else if (cyc < 0.52) targetU = (cyc - 0.11) / 0.41;
      else if (cyc < 0.87) targetU = 1;
      else targetU = 1 - easeInOutCubic((cyc - 0.87) / 0.13);
    }
    var u = critSpring(t.mS, targetU, hoverBuckets ? 14.0 : 8.5);

    ctx.fillStyle = pal.figBg;
    ctx.fillRect(0, 0, w, h);

    /* Subtle floating headers (no gray top bar) */
    ctx.font = "600 13px " + SANS;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.fillStyle = pal.blue;
    ctx.fillText("f₈ Slice · F₂⁶ (deg 4)", padX, 20);

    ctx.textAlign = "right";
    ctx.fillStyle = proofMode ? pal.fgSoft : pal.muted;
    ctx.fillText(proofMode ? "Mod-8 Parity Buckets" : "Degree-4 Symmetry View", w - padX, 20);

    /* Subtle architectural coordinate frame behind 8x8 truth table */
    rRect(ctx, gx0 - 5, gy0 - 5, gridSz + 10, gridSz + 10, 7);
    ctx.fillStyle = pal.cardBg;
    ctx.fill();
    ctx.strokeStyle = hoverGrid ? pal.blue : pal.ruleMid;
    ctx.lineWidth = hoverGrid ? 1.3 : 1;
    ctx.stroke();

    /* 8x8 Boolean slice with Walsh wave shimmer & active home sockets */
    var wavePhase = now * 2.5;
    for (var gr = 0; gr < 8; gr++) {
      for (var gc = 0; gc < 8; gc++) {
        var idx = gr * 8 + gc;
        var cxCell = gx0 + gc * gPitch;
        var cyCell = gy0 + gr * gPitch;
        var isOne = t.gridMask[idx];
        var shimmer = 0.5 + 0.5 * Math.sin((gr + gc) * 0.62 - wavePhase);
        var isHov = (idx === hoverCellIdx);
        var inCross = hoverGrid && !isHov && (gr === (hoverCellIdx >> 3) || gc === (hoverCellIdx & 7));

        rRect(ctx, cxCell, cyCell, gCell, gCell, 2.2);
        if (isOne) {
          ctx.fillStyle = pal.blueSoft;
          ctx.fill();
          ctx.save();
          ctx.strokeStyle = isHov ? pal.gold : pal.blue;
          ctx.globalAlpha = isHov ? 0.95 : (0.28 + shimmer * 0.34);
          ctx.lineWidth = isHov ? 1.6 : 1;
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.fillStyle = inCross ? pal.blueSoft : pal.ghost;
          ctx.save();
          ctx.globalAlpha = isHov ? 0.85 : (inCross ? 0.55 : (0.68 + shimmer * 0.28));
          ctx.fill();
          ctx.restore();
          if (isHov) {
            ctx.strokeStyle = pal.gold;
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }
        }
      }
    }

    /* Degree-4 hypercube symmetry arcs when locked in Truth Table mode */
    if (!proofMode) {
      var symBeat = (now * 0.7) % 1;
      var pairFocus = Math.floor(now * 0.7) % 4;
      ctx.save();
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 1.25;
      for (var spIdx = 0; spIdx < 4; spIdx++) {
        var pA = t.slicePts[spIdx * 3 + 1];
        var pB = t.slicePts[27 - (spIdx * 3 + 1)];
        var ax = gx0 + (pA.c + 0.5) * gPitch;
        var ay = gy0 + (pA.r + 0.5) * gPitch;
        var bx = gx0 + (pB.c + 0.5) * gPitch;
        var by = gy0 + (pB.r + 0.5) * gPitch;
        ctx.globalAlpha = (spIdx === pairFocus) ? (0.45 + 0.35 * Math.sin(symBeat * Math.PI)) : 0.14;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(gx0 + gridSz * 0.5, gy0 + gridSz * 0.5 - 12, bx, by);
        ctx.stroke();
      }
      ctx.restore();
    }

    /* Sub-grid readout: weight or hovered Boolean input inspection */
    ctx.font = "600 13px " + MONO;
    ctx.textAlign = "center";
    if (hoverGrid && hoverCellIdx !== -1) {
      var bits6 = hoverCellIdx.toString(2);
      while (bits6.length < 6) bits6 = "0" + bits6;
      var fVal = t.gridMask[hoverCellIdx] ? "1" : "0";
      ctx.fillStyle = t.gridMask[hoverCellIdx] ? pal.blue : pal.muted;
      ctx.fillText("f(" + bits6 + ")=" + fVal, gx0 + gridSz * 0.5, gy0 + gridSz + 21);
    } else {
      ctx.fillStyle = pal.fg;
      ctx.fillText("wt(f₈) = 28", gx0 + gridSz * 0.5, gy0 + gridSz + 21);
    }

    /* Precompute tile parabolic trajectories & bucket landing counts */
    var landed = [0, 0, 0, 0];
    var tilePos = [];
    for (var i = 0; i < 28; i++) {
      var oct = Math.floor(i / 8);
      var inOct = i % 8;
      var slotRow = 3 - Math.floor(inOct / 2);
      var slotCol = inOct % 2;
      var bLeft = bx0 + oct * (bW + bGap);
      var pairW = 2 * tile + tGap;
      var tx = bLeft + (bW - pairW) * 0.5 + slotCol * (tile + tGap);
      var ty = by0 + 3 + slotRow * (tile + tGap);

      var sp = t.slicePts[i];
      var sx = gx0 + sp.c * gPitch;
      var sy = gy0 + sp.r * gPitch;

      var locT = clamp(u * 1.68 - (i / 27) * 0.68, 0, 1);
      var e = easeInOutCubic(locT);
      if (e > 0.94) landed[oct]++;

      var arcH = 18 + (oct * 5) + ((i % 3) * 4);
      var arc = -Math.sin(e * Math.PI) * arcH;
      tilePos.push({
        sx: sx,
        sy: sy,
        tx: tx,
        ty: ty,
        x: lerp(sx, tx, e),
        y: lerp(sy, ty, e) + arc,
        sz: lerp(gCell, tile, e),
        arcH: arcH,
        oct: oct,
        e: e,
        locT: locT
      });
    }

    /* Draw 4 Mod-8 parity buckets */
    for (var b = 0; b < 4; b++) {
      var bl = bx0 + b * (bW + bGap);
      var bcx = bl + bW * 0.5;
      var fullOk = (b < 3 && landed[b] === 8);
      var stalled = (b === 3 && landed[3] === 4 && u > 0.85);
      var pairWAll = 2 * tile + tGap;

      rRect(ctx, bl, by0 - 2, bW, bInnerH + 10, 6);
      ctx.fillStyle = fullOk ? pal.okSoft : (stalled ? pal.roseSoft : pal.cardBg);
      ctx.fill();

      /* Crisp U-shaped open-top parity bucket */
      ctx.strokeStyle = fullOk ? pal.ok : (stalled ? pal.rose : pal.ruleStrong);
      ctx.lineWidth = (fullOk || stalled) ? 1.7 : 1.15;
      ctx.beginPath();
      ctx.moveTo(bl, by0 + 2);
      ctx.lineTo(bl, by1);
      ctx.lineTo(bl + bW, by1);
      ctx.lineTo(bl + bW, by0 + 2);
      ctx.stroke();

      /* Ghost slot grid inside every bucket for crystal-clear 8-slot counting */
      ctx.save();
      for (var sl = 0; sl < 8; sl++) {
        var slRow = 3 - Math.floor(sl / 2);
        var slCol = sl % 2;
        var slX = bl + (bW - pairWAll) * 0.5 + slCol * (tile + tGap);
        var slY = by0 + 3 + slRow * (tile + tGap);
        if (b === 3 && sl >= 4) {
          var missPulse = stalled ? (0.45 + 0.50 * Math.sin(now * 6.0 - sl * 0.5)) : 0.25;
          ctx.strokeStyle = stalled ? pal.rose : pal.ruleMid;
          ctx.globalAlpha = missPulse;
          ctx.lineWidth = stalled ? 1.45 : 1;
          ctx.setLineDash([2.5, 2.5]);
          rRect(ctx, slX, slY, tile, tile, 2.2);
          ctx.stroke();
          ctx.setLineDash([]);
          if (stalled) {
            ctx.fillStyle = pal.roseSoft;
            ctx.globalAlpha = 0.28 + 0.28 * Math.sin(now * 6.0);
            ctx.fill();
          }
        } else {
          ctx.strokeStyle = pal.rule;
          ctx.globalAlpha = fullOk ? 0.12 : 0.55;
          ctx.lineWidth = 0.9;
          rRect(ctx, slX, slY, tile, tile, 2.2);
          ctx.stroke();
        }
      }
      ctx.restore();

      /* Completion badge above each bucket */
      var badgeY = by0 - 11;
      if (fullOk) {
        ctx.fillStyle = pal.ok;
        ctx.beginPath();
        ctx.arc(bcx, badgeY, 6.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.cardBg;
        ctx.lineWidth = 1.8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(bcx - 3.1, badgeY + 0.3);
        ctx.lineTo(bcx - 0.7, badgeY + 2.6);
        ctx.lineTo(bcx + 3.4, badgeY - 2.3);
        ctx.stroke();
      } else if (stalled) {
        var ringP = (now * 1.35) % 1;
        ctx.save();
        ctx.strokeStyle = pal.rose;
        ctx.globalAlpha = (1 - ringP) * 0.65;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(bcx, badgeY, 7 + ringP * 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = pal.rose;
        ctx.beginPath();
        ctx.arc(bcx, badgeY, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = "700 13px " + MONO;
        ctx.fillStyle = pal.cardBg;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("!", bcx, badgeY + 0.5);
        ctx.textBaseline = "alphabetic";
      }

      /* Bucket count readout */
      ctx.font = "600 13px " + MONO;
      ctx.textAlign = "center";
      ctx.fillStyle = fullOk ? pal.ok : (b === 3 && landed[3] > 0 ? pal.rose : pal.muted);
      ctx.fillText(landed[b] + "/8", bcx, by1 + 17);
    }

    /* Parabolic flight trails for active airborne tiles */
    ctx.save();
    for (var tr = 0; tr < 28; tr++) {
      var tpTr = tilePos[tr];
      if (tpTr.e <= 0.03 || tpTr.e >= 0.97) continue;
      var trailCol = tpTr.oct === 3 ? pal.rose : pal.blue;
      for (var step = 1; step <= 3; step++) {
        var prevE = Math.max(0, tpTr.e - step * 0.065);
        var px = lerp(tpTr.sx, tpTr.tx, prevE) + lerp(gCell, tile, prevE) * 0.5;
        var py = lerp(tpTr.sy, tpTr.ty, prevE) - Math.sin(prevE * Math.PI) * tpTr.arcH + lerp(gCell, tile, prevE) * 0.5;
        ctx.fillStyle = trailCol;
        ctx.globalAlpha = (0.30 - step * 0.08);
        ctx.beginPath();
        ctx.arc(px, py, Math.max(1.8, 3.6 - step * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    /* Draw the 28 tiles (locked on truth table, arcing in flight, or packed in buckets) */
    var crimsonGlow = 0.5 + 0.5 * Math.sin(now * 5.8);
    for (var ti = 0; ti < 28; ti++) {
      var tp = tilePos[ti];
      var lockedGreen = (tp.oct < 3 && landed[tp.oct] === 8);
      var isFinalFour = (tp.oct === 3 && tp.e > 0.30);
      var isHovTile = (ti === hoverActiveIdx);
      var shimmerTile = 0.84 + 0.16 * Math.sin((t.slicePts[ti].r + t.slicePts[ti].c) * 0.62 - wavePhase);

      if (isFinalFour && landed[3] === 4 && u > 0.85) {
        ctx.save();
        ctx.fillStyle = pal.rose;
        ctx.globalAlpha = 0.18 + 0.22 * crimsonGlow;
        rRect(ctx, tp.x - 2, tp.y - 2, tp.sz + 4, tp.sz + 4, 3.6);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha = tp.e < 0.05 ? shimmerTile : 1;
      ctx.fillStyle = isHovTile
        ? pal.gold
        : (isFinalFour ? pal.rose : (lockedGreen ? pal.ok : pal.blue));
      rRect(ctx, tp.x, tp.y, tp.sz, tp.sz, 2.6);
      ctx.fill();
      ctx.restore();
    }

    /* Hovered active cell link curve to its packed tile in Proof mode */
    if (hoverGrid && hoverActiveIdx !== -1 && tilePos[hoverActiveIdx].e > 0.08) {
      var hp = tilePos[hoverActiveIdx];
      ctx.save();
      ctx.strokeStyle = pal.gold;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(hp.sx + gCell * 0.5, hp.sy + gCell * 0.5);
      ctx.quadraticCurveTo(
        lerp(hp.sx, hp.x, 0.5),
        Math.min(hp.sy, hp.y) - 20,
        hp.x + hp.sz * 0.5,
        hp.y + hp.sz * 0.5
      );
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    /* Bottom mathematical verdict strip */
    var vy0 = h - verdictH - 7;
    var proofDone = proofMode && landed[3] === 4 && u > 0.85;
    rRect(ctx, padX, vy0, w - padX * 2, verdictH, 7);
    ctx.fillStyle = pal.cardBg;
    ctx.fill();
    ctx.strokeStyle = proofDone ? pal.rose : pal.ruleMid;
    ctx.lineWidth = proofDone ? 1.5 : 1;
    ctx.stroke();

    ctx.font = "600 13px " + MONO;
    ctx.textAlign = "left";
    ctx.fillStyle = pal.fg;
    ctx.fillText(w < 420 ? "28 = 3×8 + 4 (mod 8)" : "28 = 3×8 + 4 ≡ 4 (mod 8)", padX + 10, vy0 + 19);

    ctx.textAlign = "right";
    ctx.fillStyle = pal.rose;
    ctx.fillText(proofDone ? "8 ∤ 28 · Refuted" : "8 ∤ 28", w - padX - 10, vy0 + 19);

    ctx.font = "600 13px " + SANS;
    ctx.textAlign = "left";
    ctx.fillStyle = proofDone ? pal.rose : pal.fgSoft;
    ctx.fillText("Not Bent ⊕ Bent (n ≥ 8)", padX + 10, vy0 + 39);

    ctx.textAlign = "right";
    ctx.fillStyle = pal.ok;
    ctx.fillText("Lean 4 Q.E.D. ✓", w - padX - 10, vy0 + 39);
  }, function (t) {
    t.mS = { x: 0, v: 0 };
    t.slicePts = [];
    t.gridMask = [];
    t.cellToActive = [];
    for (var z = 0; z < 64; z++) {
      var b0 = z & 1, b1 = (z >> 1) & 1, b2 = (z >> 2) & 1,
          b3 = (z >> 3) & 1, b4 = (z >> 4) & 1, b5 = (z >> 5) & 1;
      var active = (((b0 & b1) ^ (b2 & b3) ^ (b4 & b5)) === 1);
      t.gridMask.push(active);
      if (active) {
        t.cellToActive.push(t.slicePts.length);
        t.slicePts.push({ r: z >> 3, c: z & 7 });
      } else {
        t.cellToActive.push(-1);
      }
    }
  });

  /* -----------------------------------------------------------------------
     10. FIG. 5: TERNARY K-TREE & 16-BIT COLLISION REGISTER CASCADE (#05)
     ----------------------------------------------------------------------- */
  registerCanvas("vis-pub-05", function (t, now, pal) {
    var ctx = t.ctx, w = t.w, h = t.h;
    var twoBit = visModes.p5 === 1;

    ctx.fillStyle = pal.figBg;
    ctx.fillRect(0, 0, w, h);

    /* Open airy stage: no gray top header bar */
    var stageY0 = 28;
    var botH = 31;
    var stageH = Math.max(150, h - stageY0 - botH - 8);
    var maxW = Math.min(w - 24, 760);
    var sx0 = Math.round((w - maxW) * 0.5);
    var treeW = Math.round(maxW * 0.34);
    var treeCx = sx0 + treeW * 0.50;
    var regX0 = sx0 + treeW + 14;
    var regW = sx0 + maxW - regX0;

    /* Subtle bottom hairline divider only */
    ctx.strokeStyle = pal.rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx0, h - botH);
    ctx.lineTo(sx0 + maxW, h - botH);
    ctx.stroke();

    var rawLt = (now / 9.6) % 1;
    var autoCont;
    if (rawLt < 0.76) {
      autoCont = (rawLt / 0.76) * 8.0;
    } else if (rawLt < 0.92) {
      autoCont = 8.0;
    } else {
      autoCont = 8.0 * (1 - easeInOutCubic((rawLt - 0.92) / 0.08));
    }
    var isHovStage = t.hover && t.my * h > stageY0 && t.my * h < h - botH;
    var targetCont = isHovStage
      ? clamp(((t.my * h - stageY0) / stageH) * 8.0, 0.4, 8.0)
      : autoCont;
    if (t.contLvl === undefined) t.contLvl = targetCont;
    /* Smoothly damp continuous level coordinate so highlight band glides instead of stair-stepping */
    if (!isHovStage && rawLt >= 0.92) {
      t.contLvl = dampVal(t.contLvl, targetCont, 16.0);
    } else {
      t.contLvl = dampVal(t.contLvl, targetCont, isHovStage ? 14.0 : 9.5);
    }
    var activeHop = clamp(Math.floor(t.contLvl) + 1, 1, 8);
    var hopFrac = t.contLvl >= 7.98 ? 1.0 : clamp(t.contLvl - Math.floor(t.contLvl), 0, 1);
    var activeIdx = activeHop - 1;
    var hitZero = twoBit && (t.contLvl >= 7.52);

    /* Crisp floating stage titles (13px) */
    ctx.font = "600 13px " + SANS;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.fillStyle = twoBit ? pal.teal : pal.rose;
    ctx.fillText(twoBit ? "Ternary {-1, 0, +1}" : "1-Bit Tree {0, 1}", sx0, 19);

    if (twoBit) {
      drawPowLabel(ctx, "Z mod ", "2", "16", " · −2 bits/lvl", sx0 + maxW, 19, pal.fgSoft, "right");
    } else {
      drawPowLabel(ctx, "Z mod ", "2", "16", " · −1 bit/lvl", sx0 + maxW, 19, pal.rose, "right");
    }

    var rowPitch = stageH / 8.35;
    var smoothBandIdx = clamp(t.contLvl - 0.5, 0, 7);
    var activeRy = stageY0 + (smoothBandIdx + 0.5) * rowPitch;

    /* Active cancellation wave highlight band */
    ctx.save();
    rRect(ctx, sx0 - 4, activeRy - rowPitch * 0.46, maxW + 8, rowPitch * 0.92, 6);
    ctx.fillStyle = twoBit ? (hopFrac >= 0.48 ? pal.okSoft : pal.tealSoft) : pal.roseSoft;
    ctx.globalAlpha = 0.52;
    ctx.fill();
    ctx.restore();

    /* Left stage: Binary k-Tree Cascade from 2^8 leaves to root */
    var maxSpan = treeW * 0.45;
    var leafY = stageY0 + 1;
    var leafCount = twoBit ? 17 : 17;
    for (var lf = 0; lf < leafCount; lf++) {
      var lx = treeCx + ((lf / (leafCount - 1)) - 0.5) * 2 * maxSpan;
      var lPulse = 0.4 + 0.4 * Math.sin(now * 3.5 + lf * 0.7);
      ctx.fillStyle = twoBit ? (lf % 2 === 0 ? pal.blue : pal.gold) : pal.rose;
      ctx.globalAlpha = lPulse;
      ctx.beginPath();
      ctx.arc(lx, leafY, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    /* Draw binary merge levels L1..L8 */
    for (var st = 0; st < 8; st++) {
      var yTop = stageY0 + st * rowPitch + 2;
      var yMid = stageY0 + (st + 0.5) * rowPitch;
      var yBot = stageY0 + (st + 1) * rowPitch;

      var isPast = st < activeIdx;
      var isCurr = st === activeIdx;
      var lvlAlpha = (isPast || isCurr) ? 0.94 : 0.25;

      if (twoBit) {
        /* Clean binary merge tree tapering across 8 levels to root at L8 */
        var spanTop = maxSpan * (1 - st / 8.0);
        var spanBot = maxSpan * (1 - (st + 1) / 8.0);
        var nodesTop = st < 2 ? 4 : (st < 5 ? 2 : 1);

        ctx.save();
        ctx.globalAlpha = lvlAlpha;
        for (var p = 0; p < nodesTop; p++) {
          var cxN = nodesTop === 1
            ? treeCx
            : treeCx + ((p / (nodesTop - 1)) - 0.5) * 2 * (spanTop * 0.68);
          var halfB = (spanTop / nodesTop) * (nodesTop === 1 ? 1.0 : 0.62);
          var lxB = clamp(cxN - halfB, treeCx - spanTop, treeCx);
          var rxB = clamp(cxN + halfB, treeCx, treeCx + spanTop);
          var dstX = nodesTop === 1
            ? treeCx
            : treeCx + ((p / (nodesTop - 1)) - 0.5) * 2 * (spanBot * 0.68);

          ctx.lineWidth = isCurr ? 1.9 : 1.25;
          ctx.strokeStyle = isPast ? pal.teal : (isCurr ? pal.blue : pal.muted);
          ctx.beginPath();
          ctx.moveTo(lxB, yTop);
          ctx.quadraticCurveTo(lerp(lxB, dstX, 0.45), yMid, dstX, yBot);
          ctx.stroke();

          ctx.strokeStyle = isPast ? pal.teal : (isCurr ? pal.gold : pal.muted);
          ctx.beginPath();
          ctx.moveTo(rxB, yTop);
          ctx.quadraticCurveTo(lerp(rxB, dstX, 0.45), yMid, dstX, yBot);
          ctx.stroke();

          ctx.fillStyle = isPast ? pal.ok : (isCurr ? pal.gold : pal.muted);
          ctx.beginPath();
          ctx.arc(dstX, yBot, isCurr ? 2.7 : 1.9, 0, Math.PI * 2);
          ctx.fill();
        }

        /* Central luminous trunk */
        ctx.strokeStyle = isPast ? pal.ok : (isCurr ? pal.teal : pal.ruleMid);
        ctx.lineWidth = isPast ? 1.6 : 1.1;
        ctx.beginPath();
        ctx.moveTo(treeCx, yTop);
        ctx.lineTo(treeCx, yBot);
        ctx.stroke();
        ctx.restore();

        /* Animated collision packets converging on active merge node */
        if (isCurr) {
          var pT = easeOutCubic(clamp(hopFrac / 0.48, 0, 1));
          var pxL = lerp(treeCx - spanTop, treeCx, pT);
          var pxR = lerp(treeCx + spanTop, treeCx, pT);
          var pyP = lerp(yTop, yMid + 2, pT);

          ctx.fillStyle = pal.blue;
          ctx.beginPath();
          ctx.arc(pxL, pyP, 3.3, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = pal.gold;
          ctx.beginPath();
          ctx.arc(pxR, pyP, 3.3, 0, Math.PI * 2);
          ctx.fill();

          if (hopFrac >= 0.45) {
            var flashP = clamp((hopFrac - 0.45) / 0.55, 0, 1);
            ctx.save();
            ctx.strokeStyle = pal.ok;
            ctx.globalAlpha = (1 - flashP) * 0.85;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(treeCx, yMid + 2, 3.5 + flashP * 11, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          if (treeW >= 122) {
            ctx.font = "600 13px " + MONO;
            ctx.textBaseline = "middle";
            ctx.textAlign = "left";
            ctx.fillStyle = pal.blue;
            ctx.fillText("+1", sx0 + 1, yMid);
            ctx.textAlign = "right";
            ctx.fillStyle = pal.gold;
            ctx.fillText("-1", sx0 + treeW - 9, yMid);
          }

          drawArrow(
            ctx,
            sx0 + treeW - 4, yMid,
            regX0 - 4, yMid,
            hopFrac >= 0.48 ? pal.ok : pal.gold,
            1.8
          );
        }
      } else {
        /* 1-Bit (16-level) deep cramped tree: only halfway converged at L8 */
        var span1Top = maxSpan * (1 - st / 16.0);
        var span1Bot = maxSpan * (1 - (st + 1) / 16.0);
        var yBotClamped = st === 7 ? (yBot - 5) : yBot;

        ctx.save();
        ctx.globalAlpha = lvlAlpha;
        ctx.lineWidth = isCurr ? 1.85 : 1.2;
        for (var col = -2; col <= 2; col++) {
          var fC = col / 2;
          var xA = treeCx + fC * span1Top;
          var xB = treeCx + fC * span1Bot;
          ctx.strokeStyle = (isPast || isCurr) ? pal.rose : pal.muted;
          ctx.beginPath();
          ctx.moveTo(xA, yTop);
          ctx.lineTo(xB, yBotClamped);
          ctx.stroke();
        }
        ctx.restore();

        if (isCurr) {
          var p1 = easeOutCubic(clamp(hopFrac / 0.5, 0, 1));
          var py1 = lerp(yTop, yBotClamped, p1);
          ctx.fillStyle = pal.rose;
          ctx.beginPath();
          ctx.arc(lerp(treeCx - span1Top, treeCx - span1Bot, p1), py1, 3.0, 0, Math.PI * 2);
          ctx.arc(lerp(treeCx + span1Top, treeCx + span1Bot, p1), py1, 3.0, 0, Math.PI * 2);
          ctx.fill();

          drawArrow(ctx, sx0 + treeW - 4, yMid, regX0 - 4, yMid, pal.rose, 1.7);
        }
      }
    }

    /* Root node or 1-Bit overflow cutoff at bottom of L8 */
    var rootY = stageY0 + 8 * rowPitch + 2;
    if (twoBit) {
      if (hitZero) {
        var pulseR = (now * 1.4) % 1;
        ctx.save();
        ctx.strokeStyle = pal.ok;
        ctx.globalAlpha = (1 - pulseR) * 0.7;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(treeCx, rootY, 5 + pulseR * 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = pal.okSoft;
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(treeCx, rootY, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = hitZero ? pal.ok : pal.teal;
      ctx.beginPath();
      ctx.arc(treeCx, rootY, hitZero ? 4.8 : 3.4, 0, Math.PI * 2);
      ctx.fill();
      if (hitZero && treeW >= 120) {
        ctx.font = "600 13px " + MONO;
        ctx.fillStyle = pal.ok;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText("Σ=0", treeCx + 11, rootY + 0.5);
      }
    } else {
      var cutY = rootY - 6;
      var remSpan = maxSpan * 0.56;
      ctx.save();
      ctx.strokeStyle = pal.rose;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(treeCx - remSpan, cutY);
      ctx.lineTo(treeCx + remSpan, cutY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.font = "600 13px " + SANS;
      ctx.fillStyle = pal.rose;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillText("+8 lvls (L9..L16)", treeCx, cutY + 14);
    }

    /* Right stage: 8 x 16 Coordinate Register Waterfall */
    var labelW = 25;
    var bitsW = clamp(regW - labelW, 132, 344);
    var pairGap = bitsW > 240 ? 4.2 : 2.8;
    var bitGap = bitsW > 240 ? 1.4 : 1.0;
    var cellW = (bitsW - 7 * pairGap - 8 * bitGap) / 16;
    var cellH = clamp(rowPitch - 4.2, 13.5, 19.5);
    var showDigits = cellW >= 11.2;

    for (var r = 0; r < 8; r++) {
      var ry = stageY0 + (r + 0.5) * rowPitch;
      var rPast = r < activeIdx;
      var rCurr = r === activeIdx;
      var rDone = rPast || (rCurr && hopFrac >= 0.48);
      var rFuture = r > activeIdx;

      ctx.font = (rCurr ? "650 " : "540 ") + "13px " + MONO;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = rCurr ? pal.fg : (rDone ? pal.teal : pal.muted);
      ctx.fillText("L" + (r + 1), regX0, ry + 0.5);

      /* Horizontal cancellation sweep beam + leading laser edge across active row */
      if (rCurr && hopFrac > 0.15 && hopFrac < 0.92) {
        var sweepX = regX0 + labelW + easeOutCubic(clamp((hopFrac - 0.15) / 0.55, 0, 1)) * bitsW;
        ctx.save();
        ctx.fillStyle = twoBit ? pal.okSoft : pal.roseSoft;
        ctx.globalAlpha = 0.68;
        rRect(ctx, regX0 + labelW, ry - cellH * 0.54, Math.max(4, sweepX - (regX0 + labelW)), cellH * 1.08, 3);
        ctx.fill();
        ctx.strokeStyle = twoBit ? pal.ok : pal.rose;
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(sweepX, ry - cellH * 0.62);
        ctx.lineTo(sweepX, ry + cellH * 0.62);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha = rFuture ? (pal.dark ? 0.38 : 0.50) : 1.0;

      for (var b = 0; b < 16; b++) {
        var pairIdx = Math.floor(b / 2), inPair = b % 2;
        var bx = regX0 + labelW + pairIdx * (2 * cellW + bitGap + pairGap) + inPair * (cellW + bitGap);
        var by = ry - cellH * 0.5;
        var fromRight = 15 - b;

        var wasZero = fromRight < r * (twoBit ? 2 : 1);
        var isTarget = twoBit
          ? (fromRight === 2 * r || fromRight === 2 * r + 1)
          : (fromRight === r);
        var isZero = wasZero || (isTarget && rDone);
        var bitVal = isZero ? 0 : t.initBits[b];

        var fillC, strokeC, textC, lw = 0.95;
        if (isTarget && rCurr) {
          var snapped = hopFrac >= 0.48;
          fillC = snapped ? pal.okSoft : pal.goldSoft;
          strokeC = snapped ? pal.ok : pal.gold;
          textC = snapped ? pal.ok : pal.gold;
          lw = 1.75;
        } else if (isZero) {
          var fullRowZero = (twoBit && r === 7 && rDone);
          fillC = fullRowZero ? pal.okSoft : pal.tealSoft;
          strokeC = fullRowZero ? pal.ok : pal.teal;
          textC = fullRowZero ? pal.ok : pal.teal;
          lw = fullRowZero ? 1.45 : 1.05;
        } else if (!twoBit && r === 7 && !rFuture) {
          fillC = pal.roseSoft;
          strokeC = pal.rose;
          textC = pal.rose;
          lw = 1.25;
        } else {
          fillC = pal.cardBg;
          strokeC = pal.ruleMid;
          textC = pal.fgSoft;
        }

        rRect(ctx, bx, by, cellW, cellH, 2.5);
        ctx.fillStyle = fillC;
        ctx.fill();
        ctx.strokeStyle = strokeC;
        ctx.lineWidth = lw;
        ctx.stroke();

        if (showDigits) {
          ctx.font = "600 13px " + MONO;
          ctx.fillStyle = textC;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(bitVal === 0 ? "0" : "1", bx + cellW * 0.5, ry + 0.5);
        } else {
          ctx.strokeStyle = textC;
          ctx.fillStyle = textC;
          if (bitVal === 0) {
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.arc(bx + cellW * 0.5, ry, Math.min(2.3, cellW * 0.28), 0, Math.PI * 2);
            ctx.stroke();
          } else {
            rRect(ctx, bx + cellW * 0.5 - 0.9, ry - 3.3, 1.8, 6.6, 0.9);
            ctx.fill();
          }
        }
      }
      ctx.restore();
    }

    /* Bottom status line (strict >= 13px) */
    ctx.font = "600 13px " + SANS;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.fillStyle = twoBit ? (hitZero ? pal.ok : pal.teal) : pal.rose;
    ctx.fillText(
      twoBit
        ? (hitZero ? "16/16 bits zeroed · COLLISION ✓" : "8 levels · 2 bits zeroed/lvl")
        : "16 levels · 8 bits uncancelled",
      sx0, h - 10
    );

    if (twoBit) {
      drawPowLabel(ctx, "≈ ", "2", "81", " poly-time ✓", sx0 + maxW, h - 10, pal.ok, "right");
    } else {
      drawPowLabel(ctx, "> ", "2", "200", " infeasible", sx0 + maxW, h - 10, pal.rose, "right");
    }
  }, function (t) {
    t.initBits = [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1];
  });

  /* -----------------------------------------------------------------------
     11. FIG. 6: LIVE COPPERSMITH BASIS PRUNING & FLATTER SWEEP (#06)
     ----------------------------------------------------------------------- */
  registerCanvas("vis-pub-06", function (t, now, pal) {
    var ctx = t.ctx, w = t.w, h = t.h;
    var prunedMode = visModes.p6 === 1;

    var rx0 = 20, rx1 = w - 20;
    var ruleY = h - 30;

    var targetU;
    if (t.dragging) {
      targetU = clamp((t.mx * w - rx0) / Math.max(1, rx1 - rx0), 0, 1);
    } else if (t.hover) {
      targetU = clamp((t.mx * w - rx0) / Math.max(1, rx1 - rx0), 0, 1);
    } else if (!prunedMode) {
      targetU = 0;
    } else {
      var cyc = (now / 7.2) % 1;
      if (cyc < 0.14) targetU = 0;
      else if (cyc < 0.44) targetU = ((cyc - 0.14) / 0.30) * 0.5;
      else if (cyc < 0.72) targetU = 0.5 + ((cyc - 0.44) / 0.28) * 0.5;
      else if (cyc < 0.90) targetU = 1;
      else targetU = 1 - easeInOutCubic((cyc - 0.90) / 0.10);
    }
    var u = critSpring(t.pS, targetU, (t.dragging || t.hover) ? 14.0 : 8.5);
    var pruneP = easeInOutCubic(clamp(u * 2, 0, 1));
    var sweepS = easeInOutCubic(clamp((u - 0.5) * 2, 0, 1));

    ctx.fillStyle = pal.figBg;
    ctx.fillRect(0, 0, w, h);

    /* Left: Triangular Coppersmith shift-polynomial matrix */
    var mx0 = 20, my0 = 32;
    var baseSz = clamp(Math.floor(Math.min(w * 0.315, h - 118)), 114, 144);
    var fullPitch = baseSz / 9;
    var compPitch = (baseSz * 0.90) / 6;
    var curPitch = lerp(fullPitch, compPitch, pruneP);
    var cellSz = Math.max(9.5, curPitch - 2.3);

    var badSet = { 2: true, 5: true, 7: true };
    var badBefore = [0, 0, 0, 1, 1, 1, 2, 2, 3];

    ctx.font = "600 13px " + MONO;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.fillStyle = pal.muted;
    ctx.fillText("1  x  y  xy  xⁱyʲNᵏ", mx0 + 2, 21);

    var tx0 = mx0 + baseSz + 30;
    var tw = Math.max(116, w - tx0 - 16);

    var curMatW = lerp(9 * fullPitch, 6 * compPitch, pruneP);
    var curMatH = curMatW;

    /* Clip matrix region safely left of tx0 - 10 so ejected rows never touch right bars */
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, tx0 - 8, h - 52);
    ctx.clip();

    /* Matrix brackets */
    ctx.strokeStyle = sweepS > 0.5 ? pal.ok : pal.ruleStrong;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(mx0 + 3, my0 - 4);
    ctx.lineTo(mx0 - 3, my0 - 4);
    ctx.lineTo(mx0 - 3, my0 + curMatH + 2);
    ctx.lineTo(mx0 + 3, my0 + curMatH + 2);
    ctx.moveTo(mx0 + curMatW - 3, my0 - 4);
    ctx.lineTo(mx0 + curMatW + 3, my0 - 4);
    ctx.lineTo(mx0 + curMatW + 3, my0 + curMatH + 2);
    ctx.lineTo(mx0 + curMatW - 3, my0 + curMatH + 2);
    ctx.stroke();

    for (var r = 0; r < 9; r++) {
      var isBadR = !!badSet[r];
      var rAlpha = isBadR ? Math.max(0, 1 - pruneP * 1.38) : 1;
      if (rAlpha <= 0.01) continue;

      var goodIdxR = r - badBefore[r];
      var ry = my0 + lerp(r * fullPitch, goodIdxR * compPitch, pruneP);
      var ejectX = isBadR ? (pruneP * 26 + (r === 2 ? 0 : (r === 5 ? 4 : 8)) * pruneP) : 0;

      if (isBadR && pruneP < 0.55) {
        ctx.save();
        ctx.globalAlpha = rAlpha * (0.16 + 0.10 * Math.sin(now * 5.2 + r));
        ctx.fillStyle = pal.rose;
        rRect(ctx, mx0 + r * fullPitch + ejectX - 2, ry - 1.5, (9 - r) * fullPitch + 2, cellSz + 3, 3);
        ctx.fill();
        ctx.restore();
      }

      for (var c = 0; c < 9; c++) {
        var isBadC = !!badSet[c];
        if (!isBadR && isBadC && pruneP > 0.70) continue;
        var cAlpha = (!isBadR && isBadC) ? Math.max(0, 1 - pruneP * 1.42) : rAlpha;
        if (cAlpha <= 0.01) continue;

        var goodIdxC = c - badBefore[c];
        var cx = mx0 + lerp(c * fullPitch, goodIdxC * compPitch, pruneP) + ejectX;

        if (c < r) {
          if (!isBadR && !isBadC) {
            ctx.save();
            ctx.globalAlpha = cAlpha * 0.34;
            ctx.fillStyle = pal.ruleStrong;
            ctx.beginPath();
            ctx.arc(cx + cellSz * 0.5, ry + cellSz * 0.5, 1.25, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          continue;
        }

        var isDiag = (c === r) || (!isBadR && !isBadC && goodIdxC === goodIdxR && pruneP > 0.8);
        var reduced = (!isBadR && sweepS > 0 && (goodIdxR / 5.2) <= sweepS);

        ctx.save();
        ctx.globalAlpha = cAlpha;
        rRect(ctx, cx, ry, cellSz, cellSz, 2.2);
        if (isBadR) {
          ctx.fillStyle = isDiag ? pal.rose : pal.roseSoft;
          ctx.fill();
          ctx.strokeStyle = pal.rose;
          ctx.lineWidth = 1;
          ctx.stroke();
        } else {
          ctx.fillStyle = reduced
            ? (isDiag ? pal.ok : pal.okSoft)
            : (isDiag ? pal.gold : pal.goldSoft);
          ctx.fill();
          ctx.strokeStyle = reduced ? pal.ok : pal.gold;
          ctx.lineWidth = isDiag ? 1.35 : 0.95;
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    /* Flatter lattice-reduction scanline + soft emerald wake */
    if (sweepS > 0.02 && sweepS < 0.98) {
      var beamY = my0 + sweepS * curMatH;
      var wakeH = Math.min(22, beamY - my0);
      ctx.save();
      if (wakeH > 2) {
        ctx.fillStyle = pal.okSoft;
        ctx.globalAlpha = 0.65;
        ctx.fillRect(mx0 - 4, beamY - wakeH, curMatW + 8, wakeH);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = pal.ok;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(mx0 - 6, beamY);
      ctx.lineTo(mx0 + curMatW + 7, beamY);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    /* Compact dimension tag below matrix */
    ctx.font = "600 13px " + MONO;
    ctx.textAlign = "left";
    ctx.fillStyle = sweepS > 0.5 ? pal.ok : (pruneP > 0.45 ? pal.gold : pal.rose);
    ctx.fillText(pruneP > 0.5 ? "dim 9 → 6 (pruned)" : "dim 9 · 3 bad y-rows", mx0, my0 + baseSz + 19);

    /* Right panel: Determinant vector norms vs N^{mδ} solvability threshold */
    ctx.font = "600 13.5px " + SANS;
    ctx.textAlign = "left";
    ctx.fillStyle = sweepS > 0.5 ? pal.ok : (pruneP > 0.45 ? pal.gold : pal.rose);
    var stageTitle = sweepS > 0.15
      ? "Flatter Reduced △"
      : (pruneP > 0.45 ? "Pruned Sublattice △" : "Bloated y-Shift Basis");
    ctx.fillText(stageTitle, tx0, 38);

    ctx.font = "500 13px " + SANS;
    ctx.fillStyle = pal.fgSoft;
    ctx.fillText(
      sweepS > 0.5
        ? "Short vectors solved"
        : (pruneP > 0.45 ? "Unhelpful y-shifts ejected" : "Crimson y-shifts bloat det"),
      tx0, 57
    );

    var normY0 = 72;
    var boundFrac = 0.56;
    var boundX = tx0 + tw * boundFrac;
    var initNorms = [0.86, 0.92, 0.97, 0.89];
    var prunedNorms = [0.63, 0.67, 0.72, 0.65];
    var flatNorms = [0.36, 0.42, 0.47, 0.44];

    /* Subtle emerald solvability zone to the left of boundX */
    ctx.save();
    rRect(ctx, tx0, normY0 - 4, tw * boundFrac, 64, 5);
    ctx.fillStyle = pal.okSoft;
    ctx.globalAlpha = sweepS > 0.4 ? 0.55 : 0.25;
    ctx.fill();
    ctx.restore();

    for (var nb = 0; nb < 4; nb++) {
      var ny = normY0 + nb * 15;
      var nFrac = lerp(lerp(initNorms[nb], prunedNorms[nb], pruneP), flatNorms[nb], sweepS);
      var underBound = nFrac <= boundFrac + 0.008;

      rRect(ctx, tx0, ny, tw, 9, 4.5);
      ctx.fillStyle = pal.ghost;
      ctx.fill();

      var barW = Math.max(8, tw * nFrac);
      rRect(ctx, tx0, ny, barW, 9, 4.5);
      ctx.fillStyle = underBound ? pal.ok : (pruneP > 0.5 ? pal.gold : pal.rose);
      ctx.fill();

      if (underBound) {
        ctx.fillStyle = pal.cardBg;
        ctx.beginPath();
        ctx.arc(tx0 + barW - 4.5, ny + 4.5, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.strokeStyle = pal.ok;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(boundX, normY0 - 6);
    ctx.lineTo(boundX, normY0 + 61);
    ctx.stroke();
    ctx.setLineDash([]);

    /* Solvability threshold formula using drawPowLabel (>= 13px main) */
    var solved = sweepS > 0.55;
    drawPowLabel(
      ctx,
      solved ? "‖v‖ < " : "Bound: ‖v‖ < ",
      "N",
      "mδ",
      solved ? " ✓ (~5m)" : "",
      tx0,
      normY0 + 79,
      solved ? pal.ok : pal.muted,
      "left"
    );

    /* Interactive bottom delta exponent scrubber track */
    function deltaToX(d) {
      var frac;
      if (d <= 0.283) {
        frac = ((d - 0.250) / (0.283 - 0.250)) * 0.62;
      } else {
        frac = 0.62 + ((d - 0.283) / (0.292 - 0.283)) * 0.38;
      }
      return lerp(rx0, rx1, clamp(frac, 0, 1));
    }

    var curDelta = (t.hover || t.dragging)
      ? (u <= 0.62
        ? lerp(0.250, 0.283, u / 0.62)
        : lerp(0.283, 0.292, (u - 0.62) / 0.38))
      : lerp(lerp(0.268, 0.283, pruneP), 0.292, sweepS);
    var cxPos = deltaToX(curDelta);
    var pColor = curDelta >= 0.289 ? pal.ok : (curDelta >= 0.280 ? pal.gold : pal.blue);

    rRect(ctx, rx0, ruleY - 3, rx1 - rx0, 6, 3);
    ctx.fillStyle = pal.ghost;
    ctx.fill();

    rRect(ctx, rx0, ruleY - 3, Math.max(6, cxPos - rx0), 6, 3);
    ctx.fillStyle = pColor;
    ctx.fill();

    var milestones = [0.250, 0.265, 0.275, 0.283, 0.288, 0.292];
    for (var mk = 0; mk < milestones.length; mk++) {
      var tx = deltaToX(milestones[mk]);
      var major = (mk === 0 || mk === 3 || mk === 5);
      ctx.strokeStyle = major ? pal.ruleStrong : pal.ruleMid;
      ctx.lineWidth = major ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(tx, ruleY + 3);
      ctx.lineTo(tx, ruleY + (major ? 9 : 5));
      ctx.stroke();
    }

    ctx.font = "560 13px " + SANS;
    ctx.fillStyle = pal.muted;
    ctx.textAlign = "left";
    ctx.fillText("0.250 Wiener", rx0, h - 7);

    ctx.textAlign = "center";
    ctx.fillStyle = curDelta >= 0.282 ? pal.fgSoft : pal.muted;
    ctx.fillText("0.283 (~10s)", deltaToX(0.283), h - 7);

    ctx.textAlign = "right";
    ctx.fillStyle = pal.ok;
    ctx.font = "600 13px " + SANS;
    ctx.fillText("0.292 (~5m)", rx1, h - 7);

    /* Floating delta indicator pill + tactile knob */
    var pillW = 94;
    var boxX = clamp(cxPos, rx0 + pillW * 0.5, rx1 - pillW * 0.5);

    rRect(ctx, boxX - pillW * 0.5, ruleY - 31, pillW, 22, 5.5);
    ctx.fillStyle = pal.cardBg;
    ctx.fill();
    ctx.strokeStyle = pColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = pal.cardBg;
    ctx.strokeStyle = pColor;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(cxPos, ruleY, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = "600 13.5px " + MONO;
    ctx.fillStyle = pColor;
    ctx.textAlign = "center";
    ctx.fillText("δ = " + curDelta.toFixed(3), boxX, ruleY - 15.5);
  }, function (t) {
    t.pS = { x: 1, v: 0 };
    t.dragging = false;
    t.dragMoved = false;
    t.el.addEventListener("pointerdown", function (ev) {
      var r = t.el.getBoundingClientRect();
      if (r.height > 0 && (ev.clientY - r.top) >= r.height - 56) {
        t.dragging = true;
        t.dragMoved = false;
        t.mx = clamp((ev.clientX - r.left) / r.width, 0, 1);
        t.el.setAttribute("data-suppress-click", "1");
        if (t.el.setPointerCapture) {
          try { t.el.setPointerCapture(ev.pointerId); } catch (err) {}
        }
      }
    });
    t.el.addEventListener("pointermove", function (ev) {
      if (!t.dragging) return;
      t.dragMoved = true;
      var r = t.el.getBoundingClientRect();
      if (r.width > 0) {
        t.mx = clamp((ev.clientX - r.left) / r.width, 0, 1);
      }
    });
    var endDrag = function () {
      if (t.dragging) {
        t.dragging = false;
        visPinnedUntil.p6 = performance.now() * 0.001 + 12;
      }
    };
    t.el.addEventListener("pointerup", endDrag);
    t.el.addEventListener("pointercancel", endDrag);
  });

  /* -----------------------------------------------------------------------
     12. FIG. 8: 3-VECTOR RSA ATTACK SURFACES SCHEMATIC (#08)
     ----------------------------------------------------------------------- */
  registerCanvas("vis-pub-08", function (t, now, pal) {
    var ctx = t.ctx, w = t.w, h = t.h;

    var padX = 11;
    var topY = 10;
    var footH = 32;
    var bodyH = h - topY - footH - 11;
    var rowGap = 12;
    var rowH = (bodyH - rowGap * 2) / 3;

    var lw = clamp(Math.floor(w * 0.355), 132, 162);
    var lx = padX;
    var gutterW = clamp(Math.floor(w * 0.068), 24, 34);
    var rx = lx + lw + gutterW;
    var rw = w - rx - padX;

    /* Safe chip/hover sync whether 20_fhe_engines.js defines rsaHoverVec/rsaChips or not */
    var extHoverVec = (typeof rsaHoverVec !== "undefined") ? rsaHoverVec : -1;
    var chips = (typeof rsaChips !== "undefined" && rsaChips) ? rsaChips : t.localChips;

    var hoverCard = -1;
    if (t.hover && t.mx * w >= lx && t.mx * w <= lx + lw && t.my * h >= topY && t.my * h <= topY + bodyH) {
      hoverCard = clamp(Math.floor(((t.my * h - topY) / bodyH) * 3), 0, 2);
    }
    t.el.style.cursor = hoverCard !== -1 ? "pointer" : "default";

    var activeVec;
    if (extHoverVec !== -1) {
      activeVec = extHoverVec;
    } else if (hoverCard !== -1) {
      activeVec = hoverCard;
    } else if (now < (visPinnedUntil.p8 || 0)) {
      activeVec = visModes.p8 % 3;
    } else {
      activeVec = Math.floor(now / 3.0) % 3;
    }

    if (t.lastSyncedVec !== activeVec) {
      t.lastSyncedVec = activeVec;
      syncSwitchUI("p8", activeVec);
      for (var ci = 0; ci < chips.length; ci++) {
        var cv = parseInt(chips[ci].getAttribute("data-rsa-vec"), 10);
        chips[ci].classList.toggle("is-active", cv === activeVec);
      }
      var stripEl = document.getElementById("kl-rsa-live-strip");
      var kickEl = document.getElementById("kl-rsa-live-kicker");
      var eqEl = document.getElementById("kl-rsa-live-eq");
      if (stripEl && kickEl && eqEl) {
        var stripData = [
          { tone: "gold", k: "I · Bellcore Fault Model", eq: "gcd(m̂ᵉ − c, N) = p" },
          { tone: "blue", k: "II · MEGA Encrypted KeyBlob", eq: "[p | q* | d*] → Factor p" },
          { tone: "teal", k: "III · Partial (dp, dq) Exposure", eq: "Coppersmith Lattice → p, q" }
        ][activeVec];
        stripEl.setAttribute("data-tone", stripData.tone);
        kickEl.textContent = stripData.k;
        eqEl.textContent = stripData.eq;
      }
    }

    ctx.fillStyle = pal.figBg;
    ctx.fillRect(0, 0, w, h);

    var vecColors = [pal.gold, pal.blue, pal.teal];
    var vecSofts = [pal.goldSoft, pal.blueSoft, pal.tealSoft];
    var actCol = vecColors[activeVec];

    var vecLabels = [
      { rom: "I", en: "Fault Glitch", cn: "故障注入" },
      { rom: "II", en: "Key Injection", cn: "MEGA 篡改" },
      { rom: "III", en: "CRT Dual Leaks", cn: "双私钥泄露" }
    ];

    /* Left column: 3 clickable launcher cards with generous lx + 34 title spacing */
    var launchPts = [];
    t.cardRects = [];
    for (var vi = 0; vi < 3; vi++) {
      var vy = topY + vi * (rowH + rowGap);
      var isAct = (vi === activeVec);
      launchPts.push({ x: lx + lw, y: vy + rowH * 0.5 });
      t.cardRects.push({ x: lx, y: vy, w: lw, h: rowH, vec: vi });

      rRect(ctx, lx, vy, lw, rowH, 6);
      ctx.fillStyle = isAct ? vecSofts[vi] : pal.cardBg;
      ctx.fill();
      ctx.strokeStyle = isAct ? vecColors[vi] : pal.ruleMid;
      ctx.lineWidth = isAct ? 1.65 : 1;
      ctx.stroke();

      /* Dedicated Roman numeral rail (centered at lx + 16, titles start at lx + 34) */
      ctx.font = "italic 600 13.5px " + SERIF;
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = "center";
      ctx.fillStyle = vecColors[vi];
      ctx.fillText(vecLabels[vi].rom, lx + 16, vy + rowH * 0.45);

      ctx.strokeStyle = isAct ? vecColors[vi] : pal.rule;
      ctx.save();
      ctx.globalAlpha = isAct ? 0.35 : 0.7;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lx + 28, vy + 8);
      ctx.lineTo(lx + 28, vy + rowH - 8);
      ctx.stroke();
      ctx.restore();

      ctx.font = "600 13px " + SANS;
      ctx.textAlign = "left";
      ctx.fillStyle = isAct ? pal.fg : pal.fgSoft;
      ctx.fillText(vecLabels[vi].en, lx + 34, vy + rowH * 0.44);

      ctx.font = "500 13px " + SANS;
      ctx.fillStyle = isAct ? vecColors[vi] : pal.muted;
      ctx.fillText(vecLabels[vi].cn, lx + 34, vy + rowH * 0.80);
    }

    /* Right column: 3-tier CRT-RSA target architecture */
    /* Tier A: KeyBlob */
    var modAY = topY, modAH = rowH;
    rRect(ctx, rx, modAY, rw, modAH, 6);
    ctx.fillStyle = activeVec === 1 ? pal.blueSoft : pal.cardBg;
    ctx.fill();
    ctx.strokeStyle = activeVec === 1 ? pal.blue : pal.ruleMid;
    ctx.lineWidth = activeVec === 1 ? 1.65 : 1;
    ctx.stroke();

    ctx.font = "600 13px " + MONO;
    ctx.textAlign = "left";
    ctx.fillStyle = activeVec === 1 ? pal.blue : pal.fgSoft;
    ctx.fillText(activeVec === 1 ? "KeyBlob [p | q* | d*]" : "KeyBlob (p, q, d, u)", rx + 10, modAY + modAH * 0.44);

    /* Animated MEGA bit-injection strip inside KeyBlob */
    var segCount = 6;
    var segGap = 4;
    var segW = Math.min(28, (rw - 20 - (segCount - 1) * segGap) / segCount);
    var segY = modAY + modAH * 0.62;
    for (var kb = 0; kb < segCount; kb++) {
      var sxKb = rx + 10 + kb * (segW + segGap);
      var isInjected = (activeVec === 1) && (kb >= 2);
      var flipWave = Math.sin(now * 7.2 - kb * 1.1) > -0.15;
      rRect(ctx, sxKb, segY, segW, 9, 2.2);
      if (isInjected) {
        ctx.fillStyle = flipWave ? pal.blue : pal.rose;
        ctx.fill();
      } else {
        ctx.fillStyle = activeVec === 1 ? pal.okSoft : pal.ghost;
        ctx.fill();
        if (activeVec === 1) {
          ctx.strokeStyle = pal.ok;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }

    /* Tier B: Dual CRT branches (c^dp mod p | c^dq mod q) */
    var modBY = topY + rowH + rowGap, modBH = rowH;
    var crtGap = 8;
    var halfW = (rw - crtGap) * 0.5;
    var rqX = rx + halfW + crtGap;

    /* Left CRT box: c^dp mod p */
    rRect(ctx, rx, modBY, halfW, modBH, 6);
    ctx.fillStyle = activeVec === 2 ? pal.tealSoft : (activeVec === 0 ? pal.okSoft : pal.cardBg);
    ctx.fill();
    ctx.strokeStyle = activeVec === 2 ? pal.teal : (activeVec === 0 ? pal.ok : pal.ruleMid);
    ctx.lineWidth = (activeVec === 2 || activeVec === 0) ? 1.55 : 1;
    ctx.stroke();

    ctx.font = "600 13px " + MONO;
    ctx.textAlign = "center";
    ctx.fillStyle = activeVec === 2 ? pal.teal : (activeVec === 0 ? pal.ok : pal.fg);
    ctx.fillText("c^dp mod p", rx + halfW * 0.5, modBY + modBH * 0.44);

    /* Right CRT box: c^dq mod q / m̂q fault */
    rRect(ctx, rqX, modBY, halfW, modBH, 6);
    ctx.fillStyle = activeVec === 0 ? pal.goldSoft : (activeVec === 2 ? pal.tealSoft : pal.cardBg);
    ctx.fill();
    ctx.strokeStyle = activeVec === 0 ? pal.gold : (activeVec === 2 ? pal.teal : pal.ruleMid);
    ctx.lineWidth = (activeVec === 0 || activeVec === 2) ? 1.65 : 1;
    ctx.stroke();

    ctx.fillStyle = activeVec === 0 ? pal.gold : (activeVec === 2 ? pal.teal : pal.fg);
    ctx.fillText(activeVec === 0 ? "m̂q ⚡ fault" : "c^dq mod q", rqX + halfW * 0.5, modBY + modBH * 0.44);

    if (activeVec === 2) {
      /* Partial (dp, dq) known-bit Coppersmith masks with live scan cursor */
      var maskPat = [1, 1, 0, 1, 1, 0];
      var scanBit = Math.floor(now * 4.2) % 6;
      var mGap = 3;
      var mW = Math.min(13, (halfW - 18 - 5 * mGap) / 6);
      var mTot = 6 * mW + 5 * mGap;
      for (var side = 0; side < 2; side++) {
        var boxStart = (side === 0 ? rx : rqX) + (halfW - mTot) * 0.5;
        for (var mb = 0; mb < 6; mb++) {
          var known = maskPat[(mb + side * 2) % 6] === 1;
          var isScan = (mb === scanBit);
          rRect(ctx, boxStart + mb * (mW + mGap), modBY + modBH * 0.62, mW, 8.5, 2);
          ctx.fillStyle = known ? (isScan ? pal.ok : pal.teal) : pal.ghost;
          ctx.fill();
          if (isScan && !known) {
            ctx.strokeStyle = pal.teal;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
    } else if (activeVec === 0) {
      /* Animated EM/voltage fault glitch waveform inside m̂q + intact mp check */
      var gy = modBY + modBH * 0.72;
      var gxA = rqX + 9, gxB = rqX + halfW - 9;
      var spikeX = lerp(gxA + 12, gxB - 12, (now * 1.15) % 1);
      ctx.save();
      ctx.strokeStyle = pal.gold;
      ctx.lineWidth = 1.85;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(gxA, gy);
      ctx.lineTo(spikeX - 8, gy);
      ctx.lineTo(spikeX - 4, gy - 8);
      ctx.lineTo(spikeX, gy + 7);
      ctx.lineTo(spikeX + 4, gy - 5.5);
      ctx.lineTo(spikeX + 8, gy);
      ctx.lineTo(gxB, gy);
      ctx.stroke();
      ctx.restore();

      ctx.font = "600 13px " + SANS;
      ctx.textAlign = "center";
      ctx.fillStyle = pal.ok;
      ctx.fillText("mp intact ✓", rx + halfW * 0.5, modBY + modBH * 0.79);
    } else {
      /* Idle subtle bit bars in CRT boxes when KeyBlob is targeted */
      var idleW = Math.min(46, halfW - 24);
      rRect(ctx, rx + (halfW - idleW) * 0.5, modBY + modBH * 0.67, idleW, 6, 3);
      ctx.fillStyle = pal.ghost;
      ctx.fill();
      rRect(ctx, rqX + (halfW - idleW) * 0.5, modBY + modBH * 0.67, idleW, 6, 3);
      ctx.fillStyle = pal.ghost;
      ctx.fill();
    }

    /* Tier C: CRT Recombination Output */
    var modCY = topY + 2 * (rowH + rowGap), modCH = rowH;

    /* Subtle CRT recombination flow lines from mod p / mod q into m */
    var crtX1 = rx + halfW * 0.5, crtX2 = rqX + halfW * 0.5;
    ctx.save();
    ctx.strokeStyle = activeVec === 0 ? pal.gold : (activeVec === 2 ? pal.teal : pal.ruleMid);
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([2.5, 3]);
    ctx.beginPath();
    ctx.moveTo(crtX1, modBY + modBH + 1);
    ctx.lineTo(crtX1, modCY - 1);
    ctx.moveTo(crtX2, modBY + modBH + 1);
    ctx.lineTo(crtX2, modCY - 1);
    ctx.stroke();
    ctx.setLineDash([]);
    var reU = (now * 1.15) % 1;
    var reY = lerp(modBY + modBH + 1, modCY - 1, reU);
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = activeVec === 0 ? pal.ok : (activeVec === 2 ? pal.teal : pal.muted);
    ctx.beginPath();
    ctx.arc(crtX1, reY, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = activeVec === 0 ? pal.gold : (activeVec === 2 ? pal.teal : pal.muted);
    ctx.beginPath();
    ctx.arc(crtX2, reY, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    rRect(ctx, rx, modCY, rw, modCH, 6);
    ctx.fillStyle = pal.cardBg;
    ctx.fill();
    ctx.strokeStyle = actCol;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    var tokens = [
      { txt: activeVec === 0 ? "m̂" : "m", hl: activeVec === 0 },
      { txt: "=", hl: false },
      { txt: "cᵈ", hl: activeVec === 1 || activeVec === 2 },
      { txt: "mod", hl: false },
      { txt: "(p · q)", hl: true }
    ];
    ctx.font = "600 13.5px " + MONO;
    var totalW = 0, tokW = [];
    for (var ti = 0; ti < tokens.length; ti++) {
      var twi = ctx.measureText(tokens[ti].txt).width + 9;
      tokW.push(twi);
      totalW += twi + (ti > 0 ? 4 : 0);
    }
    var curX = rx + (rw - totalW) * 0.5;
    var tokCY = modCY + modCH * 0.5;
    for (var tk = 0; tk < tokens.length; tk++) {
      var tkObj = tokens[tk], kw = tokW[tk];
      if (tkObj.hl) {
        rRect(ctx, curX, tokCY - 11, kw, 22, 4.5);
        ctx.fillStyle = vecSofts[activeVec];
        ctx.fill();
        ctx.strokeStyle = actCol;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
      ctx.fillStyle = tkObj.hl ? actCol : pal.fgSoft;
      ctx.textAlign = "center";
      ctx.fillText(tkObj.txt, curX + kw * 0.5, tokCY + 4.8);
      curX += kw + 4;
    }

    /* Clean channel-routed signal conduits (ZERO crossing over any text or box) */
    var src = launchPts[activeVec];
    var orbU = (now * 1.35) % 1;
    var orbs = [];

    function drawPortDot(px, py, col) {
      ctx.fillStyle = pal.cardBg;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.save();
    ctx.strokeStyle = actCol;
    ctx.lineWidth = 1.9;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (activeVec === 0) {
      /* Route strictly through empty gutter -> inter-row channel gapY -> top-center of m̂q */
      var gapY1 = modAY + modAH + rowGap * 0.5;
      var busX = rx - gutterW * 0.42;
      var dropX = rqX + halfW * 0.5;
      var rad = 5;

      ctx.beginPath();
      ctx.moveTo(src.x, src.y);
      ctx.lineTo(busX - rad, src.y);
      ctx.quadraticCurveTo(busX, src.y, busX, src.y + rad);
      ctx.lineTo(busX, gapY1 - rad);
      ctx.quadraticCurveTo(busX, gapY1, busX + rad, gapY1);
      ctx.lineTo(dropX - rad, gapY1);
      ctx.quadraticCurveTo(dropX, gapY1, dropX, modBY);
      ctx.stroke();

      drawPortDot(src.x, src.y, actCol);
      drawPortDot(dropX, modBY, actCol);

      /* Piecewise linear/smooth packet along the exact channel */
      var seg1 = (busX - src.x) + (gapY1 - src.y);
      var seg2 = (dropX - busX);
      var seg3 = (modBY - gapY1);
      var totL = seg1 + seg2 + seg3;
      var dist = orbU * totL;
      var ox0, oy0;
      if (dist < (busX - src.x)) {
        ox0 = src.x + dist;
        oy0 = src.y;
      } else if (dist < seg1) {
        ox0 = busX;
        oy0 = src.y + (dist - (busX - src.x));
      } else if (dist < seg1 + seg2) {
        ox0 = busX + (dist - seg1);
        oy0 = gapY1;
      } else {
        ox0 = dropX;
        oy0 = gapY1 + (dist - seg1 - seg2);
      }
      orbs.push({ x: ox0, y: oy0 });
    } else if (activeVec === 1) {
      /* Route strictly through vertical gutter up to left-center of KeyBlob */
      var dst1 = { x: rx, y: modAY + modAH * 0.5 };
      var cpx1 = lerp(src.x, dst1.x, 0.48), cpx2 = lerp(src.x, dst1.x, 0.52);
      ctx.beginPath();
      ctx.moveTo(src.x, src.y);
      ctx.bezierCurveTo(cpx1, src.y, cpx2, dst1.y, dst1.x, dst1.y);
      ctx.stroke();

      drawPortDot(src.x, src.y, actCol);
      drawPortDot(dst1.x, dst1.y, actCol);

      var iu1 = 1 - orbU;
      orbs.push({
        x: iu1 * iu1 * iu1 * src.x + 3 * iu1 * iu1 * orbU * cpx1 + 3 * iu1 * orbU * orbU * cpx2 + orbU * orbU * orbU * dst1.x,
        y: iu1 * iu1 * iu1 * src.y + 3 * iu1 * iu1 * orbU * src.y + 3 * iu1 * orbU * orbU * dst1.y + orbU * orbU * orbU * dst1.y
      });
    } else {
      /* Route strictly through gutter -> lower inter-row channel gapY2 -> dual taps into dp and dq! */
      var gapY2 = modBY + modBH + rowGap * 0.5;
      var busX2 = rx - gutterW * 0.42;
      var tap1X = rx + halfW * 0.5;
      var tap2X = rqX + halfW * 0.5;
      var rad2 = 5;

      /* Main spine to tap2X */
      ctx.beginPath();
      ctx.moveTo(src.x, src.y);
      ctx.lineTo(busX2 - rad2, src.y);
      ctx.quadraticCurveTo(busX2, src.y, busX2, src.y - rad2);
      ctx.lineTo(busX2, gapY2 + rad2);
      ctx.quadraticCurveTo(busX2, gapY2, busX2 + rad2, gapY2);
      ctx.lineTo(tap2X - rad2, gapY2);
      ctx.quadraticCurveTo(tap2X, gapY2, tap2X, modBY + modBH);
      ctx.stroke();

      /* Branch tap into dp (c^dp mod p) */
      ctx.beginPath();
      ctx.moveTo(tap1X - rad2, gapY2);
      ctx.quadraticCurveTo(tap1X, gapY2, tap1X, modBY + modBH);
      ctx.stroke();

      drawPortDot(src.x, src.y, actCol);
      drawPortDot(tap1X, modBY + modBH, actCol);
      drawPortDot(tap2X, modBY + modBH, actCol);

      /* Dual synchronized packets splitting to dp and dq */
      var sA = (busX2 - src.x) + (src.y - gapY2);
      var sB1 = (tap1X - busX2) + (gapY2 - (modBY + modBH));
      var sB2 = (tap2X - busX2) + (gapY2 - (modBY + modBH));
      var d1 = orbU * (sA + sB1);
      var d2 = orbU * (sA + sB2);

      function sampleDual(distVal, tapX) {
        if (distVal < (busX2 - src.x)) return { x: src.x + distVal, y: src.y };
        if (distVal < sA) return { x: busX2, y: src.y - (distVal - (busX2 - src.x)) };
        var rem = distVal - sA;
        if (rem < (tapX - busX2)) return { x: busX2 + rem, y: gapY2 };
        return { x: tapX, y: gapY2 - (rem - (tapX - busX2)) };
      }
      orbs.push(sampleDual(d1, tap1X));
      orbs.push(sampleDual(d2, tap2X));
    }
    ctx.restore();

    /* Draw glowing packets kept compact (radius <= 5.5) so they stay strictly inside channels */
    for (var oi = 0; oi < orbs.length; oi++) {
      ctx.fillStyle = vecSofts[activeVec];
      ctx.beginPath();
      ctx.arc(orbs[oi].x, orbs[oi].y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = actCol;
      ctx.beginPath();
      ctx.arc(orbs[oi].x, orbs[oi].y, 2.9, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Bottom mathematical outcome pill */
    var fy = h - footH - 4;
    rRect(ctx, padX, fy, w - padX * 2, footH, 6);
    ctx.fillStyle = pal.cardBg;
    ctx.fill();
    ctx.strokeStyle = actCol;
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();

    var outcomes = [
      "I · Fault m̂q ≠ mq  →  gcd(m̂ᵉ − c, N) = p",
      "II · Inject KeyBlob [p|q*|d*]  →  Leaks p",
      "III · Partial (dp, dq) Mask  →  Coppersmith"
    ];
    ctx.font = "600 13px " + MONO;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = actCol;
    ctx.fillText(outcomes[activeVec], w * 0.5, fy + 20.5);
  }, function (t) {
    t.cardRects = [];
    t.localChips = document.querySelectorAll("[data-rsa-vec]");
    t.el.addEventListener("pointerdown", function (ev) {
      var r = t.el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      var px = ev.clientX - r.left;
      var py = ev.clientY - r.top;
      for (var i = 0; i < t.cardRects.length; i++) {
        var cr = t.cardRects[i];
        if (px >= cr.x && px <= cr.x + cr.w && py >= cr.y && py <= cr.y + cr.h) {
          visModes.p8 = cr.vec;
          visPinnedUntil.p8 = performance.now() * 0.001 + 20;
          syncSwitchUI("p8", cr.vec);
          var chips = (typeof rsaChips !== "undefined" && rsaChips) ? rsaChips : t.localChips;
          for (var ci = 0; ci < chips.length; ci++) {
            var cv = parseInt(chips[ci].getAttribute("data-rsa-vec"), 10);
            chips[ci].classList.toggle("is-active", cv === cr.vec);
          }
          t.el.setAttribute("data-suppress-click", "1");
          break;
        }
      }
    });
  });

  /* -----------------------------------------------------------------------
     13. FIG. 9: DUAL-STAGE PRIMAL-SHORTENED ISD ENGINE & 94-DIE GOPPA WAFER
     ----------------------------------------------------------------------- */

  /* -----------------------------------------------------------------------
     13. FIG. 5: TII MCELIECE DUAL-ROUTE THEATER (ROUTE A 89 + ROUTE B 5)
     ----------------------------------------------------------------------- */
  registerCanvas("vis-ai-01", function (t, now, pal) {
    var ctx = t.ctx, w = t.w, h = t.h;
    var m = springStep(t.mS, visModes.a1, 0.12, 0.78);
    var mCl = clamp(m, 0, 1);
    var isRouteA = m >= 0.5;

    ctx.fillStyle = pal.figBg;
    ctx.fillRect(0, 0, w, h);

    var barH = 38;
    var stageH = h - barH;
    var stacked = w < 720;

    /* Subtle drafting backdrop grid */
    ctx.save();
    ctx.strokeStyle = pal.rule;
    ctx.globalAlpha = 0.40;
    ctx.lineWidth = 1;
    var gStep = 28;
    ctx.beginPath();
    for (var gx = gStep; gx < w; gx += gStep) {
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, stageH);
    }
    for (var gy = gStep; gy < stageH; gy += gStep) {
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
    }
    ctx.stroke();
    ctx.restore();

    /* 3-zone widescreen layout vs 2-tier mobile layout */
    var z1End = stacked ? Math.round(w * 0.50) : Math.round(w * 0.315);
    var z2End = stacked ? w : Math.round(w * 0.625);
    var topStageH = stacked ? Math.round(stageH * 0.48) : stageH;
    var z3W = w - z2End;
    var showHud = !stacked && z3W >= 340;
    var hudW = showHud ? clamp(Math.round(z3W * 0.33), 120, 144) : 0;

    var waferR = stacked
      ? Math.min(w * 0.33, (stageH - topStageH) * 0.415)
      : Math.min(showHud ? (z3W - hudW - 38) * 0.49 : z3W * 0.43, stageH * 0.41);
    var wCx = stacked
      ? w * 0.50
      : (showHud ? z2End + 16 + waferR : z2End + z3W * 0.50);
    var wCy = stacked
      ? topStageH + (stageH - topStageH) * 0.535
      : stageH * 0.54;

    var pitch = (waferR * 1.62) / 11.4;
    var dieSz = Math.max(6.0, pitch - 2.1);
    var gridX0 = wCx - 6 * pitch + (pitch - dieSz) * 0.5;
    var gridY0 = wCy - 6 * pitch + (pitch - dieSz) * 0.5;

    /* Pointer hit-testing on 94 wafer dies */
    var hoveredIdx = -1;
    if (t.hover && t.my * h < stageH) {
      var hc = Math.floor((t.mx * w - gridX0) / pitch);
      var hr = Math.floor((t.my * h - gridY0) / pitch);
      if (hc >= 0 && hc < 12 && hr >= 0 && hr < 12) {
        for (var di = 0; di < t.dies.length; di++) {
          if (t.dies[di].r === hr && t.dies[di].c === hc) {
            hoveredIdx = di;
            break;
          }
        }
      }
    }
    waferState.hoveredIdx = hoveredIdx;
    t.el.style.cursor = hoveredIdx !== -1 ? "pointer" : "";

    var cycleA = [38, 12, 93, 24, 31];
    var cycleB = [36, 66, 35, 67, 34];
    var cycList = isRouteA ? cycleA : cycleB;
    var activeIdx = hoveredIdx !== -1
      ? hoveredIdx
      : (now < waferState.pinnedUntil
          ? waferState.pinnedIdx
          : cycList[Math.floor(now * 0.30) % cycList.length]);
    var sel = t.dies[activeIdx] || t.dies[isRouteA ? 38 : 36];
    if (t.lastSyncedDie !== activeIdx) {
      t.lastSyncedDie = activeIdx;
      syncWaferJumpPills(activeIdx);
    }
    var accent = sel.route === "B" ? pal.blue : (sel.fb ? pal.gold : pal.teal);
    var accentSoft = sel.route === "B" ? pal.blueSoft : (sel.fb ? pal.goldSoft : pal.tealSoft);

    /* Helper: compact pill inside vis-ai-01 (avoids outer closure scope) */
    function drawBadge(x, y, bw, bh, fgC, bgC, brdC, rad) {
      ctx.fillStyle = bgC;
      rRect(ctx, x, y, bw, bh, rad);
      ctx.fill();
      if (brdC) {
        ctx.strokeStyle = brdC;
        ctx.lineWidth = 1.15;
        ctx.stroke();
      }
      ctx.fillStyle = fgC;
    }

    /* Zone divider hairlines */
    ctx.strokeStyle = pal.rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (stacked) {
      ctx.moveTo(z1End, 12);
      ctx.lineTo(z1End, topStageH - 12);
      ctx.moveTo(14, topStageH);
      ctx.lineTo(w - 14, topStageH);
    } else {
      ctx.moveTo(z1End, 14);
      ctx.lineTo(z1End, stageH - 14);
      ctx.moveTo(z2End, 14);
      ctx.lineTo(z2End, stageH - 14);
    }
    ctx.stroke();

    var z1Pad = stacked ? 12 : 18;
    var z1W = z1End - z1Pad * 2;
    var z1Cx = z1End * 0.5;
    var z2Pad = stacked ? 12 : 16;
    var z2X0 = z1End;
    var z2W = z2End - z2X0;
    var z2Cx = z2X0 + z2W * 0.5;

    var busStartX = z1End - 8;
    var busStartY = stacked ? topStageH * 0.48 : 104;
    var busEndX = z2X0 + 10;
    var busEndY = stacked ? topStageH * 0.48 : 152;
    var z2EmitX = z2End - 12;
    var z2EmitY = stacked ? topStageH - 8 : 164;

    /* =====================================================================
       ROUTE A LAYER (m -> 1): H_pub Shortening + sigma'_S = gbar^2 + [I_d | P]
       ===================================================================== */
    if (mCl > 0.02) {
      ctx.save();
      ctx.globalAlpha = mCl;

      /* --- Zone 1: H_pub = [H_A | H_Abar] Primal Shortening --- */
      drawMathRuns(
        ctx,
        [
          { t: stacked ? "1. " : "1. Shorten " },
          { t: "H", i: true }, { t: "pub", sub: true },
          { t: " → " },
          { t: "H", i: true }, { t: "A", sub: true, i: true }
        ],
        z1Pad, stacked ? 20 : 24,
        { size: stacked ? 12 : 13, color: pal.fg, weight: "620", maxWidth: z1W, minSize: 10.5 }
      );

      var mRows = stacked ? 6 : 8;
      var mCols = stacked ? 12 : 16;
      var aCols = stacked ? 7 : 9;
      var cellW = clamp(Math.floor((z1W - 14) / (mCols + 0.7)), 8, 17.5);
      var cellH = clamp(Math.floor((stacked ? 74 : 98) / mRows), 9, 13);
      var gapSplit = 8;
      var matTotalW = mCols * cellW + gapSplit;
      var matTotalH = mRows * cellH;
      var mx0 = Math.round(z1Cx - matTotalW * 0.5);
      var my0 = stacked ? 50 : 58;

      /* Bracket rails around [H_A | H_Abar] */
      ctx.strokeStyle = pal.ruleMid;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(mx0 - 1, my0 - 2); ctx.lineTo(mx0 - 5, my0 - 2);
      ctx.lineTo(mx0 - 5, my0 + matTotalH + 2); ctx.lineTo(mx0 - 1, my0 + matTotalH + 2);
      ctx.moveTo(mx0 + matTotalW + 1, my0 - 2); ctx.lineTo(mx0 + matTotalW + 5, my0 - 2);
      ctx.lineTo(mx0 + matTotalW + 5, my0 + matTotalH + 2); ctx.lineTo(mx0 + matTotalW + 1, my0 + matTotalH + 2);
      ctx.stroke();

      /* Clamp rail above H_Abar (c_Abar = 0) */
      var abarX0 = mx0 + aCols * cellW + gapSplit;
      var abarW = (mCols - aCols) * cellW;
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(abarX0 + 1, my0 - 4); ctx.lineTo(abarX0 + 1, my0 - 8);
      ctx.lineTo(abarX0 + abarW - 1, my0 - 8); ctx.lineTo(abarX0 + abarW - 1, my0 - 4);
      ctx.stroke();
      drawMathRuns(ctx, [{ t: "c", i: true }, { t: "Ā", sub: true }, { t: " = 0" }], abarX0 + abarW * 0.5, my0 - 11, {
        size: stacked ? 10.5 : 11.5, color: pal.blue, weight: "600", align: "center"
      });
      drawMathRuns(ctx, [{ t: "H", i: true }, { t: "A", sub: true, i: true }, { t: " (n′)" }], mx0 + aCols * cellW * 0.5, my0 - 11, {
        size: stacked ? 10.5 : 11.5, color: pal.teal, weight: "600", align: "center"
      });

      /* Active window H_A backing glow */
      var haW = aCols * cellW;
      drawBadge(mx0 - 2, my0 - 2, haW + 4, matTotalH + 4, pal.teal, pal.tealSoft, pal.teal, 4);

      /* Smooth continuous Gaussian scan wave over H_A (replaces 5.2Hz integer strobe) */
      var scanCyc = (now * 0.42) % 1.36;
      var scanCenter = (scanCyc - 0.18) * mRows;
      var beamEnv = smoothstep(0.0, 0.16, scanCyc) * (1 - smoothstep(1.12, 1.34, scanCyc));
      for (var r = 0; r < mRows; r++) {
        var rowEnergy = Math.exp(-Math.pow((r + 0.5 - scanCenter) / 1.15, 2)) * beamEnv;
        for (var c = 0; c < mCols; c++) {
          var inA = c < aCols;
          var cxC = mx0 + c * cellW + (inA ? 0 : gapSplit);
          var cyC = my0 + r * cellH;
          var bit = t.gBits[(r * 17 + c * 11 + sel.idx * 3) % t.gBits.length];
          if (inA) {
            ctx.fillStyle = rowEnergy > 0.55 ? pal.teal : (bit ? (c < 3 ? pal.blue : pal.teal) : pal.cardBg);
            ctx.globalAlpha = mCl * clamp((bit ? 0.72 : 0.56) + rowEnergy * 0.28, 0.4, 0.96);
            rRect(ctx, cxC + 1.1, cyC + 1.1, cellW - 2.2, cellH - 2.2, 1.5);
            ctx.fill();
          } else {
            ctx.fillStyle = pal.ghost;
            ctx.globalAlpha = mCl * 0.50;
            rRect(ctx, cxC + 1.1, cyC + 1.1, cellW - 2.2, cellH - 2.2, 1.5);
            ctx.fill();
            if (r % 2 === c % 2) {
              ctx.strokeStyle = pal.blue;
              ctx.globalAlpha = mCl * 0.24;
              ctx.lineWidth = 0.85;
              ctx.beginPath();
              ctx.moveTo(cxC + 2, cyC + 2);
              ctx.lineTo(cxC + cellW - 2, cyC + cellH - 2);
              ctx.stroke();
            }
          }
        }
      }
      ctx.globalAlpha = mCl;

      /* Smooth fading scanning beam inside H_A */
      var beamFrac = clamp(scanCenter / mRows, 0, 1);
      if (beamEnv > 0.02 && scanCenter >= -0.2 && scanCenter <= mRows + 0.2) {
        var beamY = my0 + beamFrac * matTotalH;
        ctx.strokeStyle = pal.teal;
        ctx.globalAlpha = mCl * 0.62 * beamEnv;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(mx0, beamY);
        ctx.lineTo(mx0 + haW, beamY);
        ctx.stroke();
        ctx.globalAlpha = mCl;
      }

      /* F(d) Monomial Compression Bar (spring-smoothed across die selections) */
      if (!stacked) {
        var cmpY = 178;
        var cmpW = Math.min(z1W, matTotalW + 24);
        var cmpX = z1Cx - cmpW * 0.5;
        var compVal = sel.route === "A" && sel.compRatio ? sel.compRatio : 6.59;
        var compBadge = sel.route === "A" && sel.compLabel ? sel.compLabel : "6.59×";
        var compDesc = sel.route === "A" && sel.compSub ? sel.compSub : "TII-250: 395.6k → 60.0k";

        drawMathRuns(ctx, [{ t: "F", i: true }, { t: "(d) = 1 + " }, { t: "d", i: true }, { t: " + C(" }, { t: "d", i: true }, { t: ",2)" }], cmpX, cmpY, {
          size: 12, color: pal.fgSoft, weight: "560"
        });
        ctx.font = "650 12.5px " + MONO;
        ctx.textAlign = "right";
        ctx.fillStyle = accent;
        ctx.fillText(compBadge, cmpX + cmpW, cmpY);

        /* Dashed full-length baseline bar + spring-smoothed shortened bar */
        var barY = cmpY + 8;
        ctx.fillStyle = pal.ghost;
        rRect(ctx, cmpX, barY, cmpW, 8.5, 4);
        ctx.fill();
        ctx.strokeStyle = pal.ruleMid;
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 2.5]);
        ctx.stroke();
        ctx.setLineDash([]);

        var targetFrac = clamp(1 / compVal, 0.14, 0.85);
        if (!t.compFracS) t.compFracS = { x: targetFrac, v: 0 };
        var smoothCompFrac = critSpring(t.compFracS, targetFrac, 8.5);
        var pulseS = 0.97 + 0.03 * Math.sin(now * 2.1);
        var fillW = Math.max(22, cmpW * smoothCompFrac * pulseS);
        ctx.fillStyle = accent;
        rRect(ctx, cmpX, barY, fillW, 8.5, 4);
        ctx.fill();

        ctx.font = "520 11.5px " + MONO;
        ctx.textAlign = "left";
        ctx.fillStyle = pal.muted;
        ctx.fillText(compDesc, cmpX, barY + 22);
      }

      /* Core Theorem 1 Identity Card: sigma'_S(X) = gbar(X)^2 => e_2 = gbar_{t-1}^2 */
      var idW = stacked ? z1W : Math.min(z1W, 298);
      var idH = stacked ? 44 : 68;
      var idX = z1Cx - idW * 0.5;
      var idY = stacked ? (topStageH - idH - 12) : 234;
      drawBadge(idX, idY, idW, idH, pal.fg, pal.cardBg, pal.teal, 8);

      /* Subtle top highlight strip inside identity card */
      ctx.fillStyle = pal.tealSoft;
      rRect(ctx, idX + 1, idY + 1, idW - 2, idH * 0.54, 7);
      ctx.fill();

      drawMathRuns(
        ctx,
        stacked
          ? [
              { t: "σ′", i: true }, { t: "S", sub: true, i: true },
              { t: " = ḡ", i: true }, { t: "2", sup: true },
              { t: " ⇒ e", i: true }, { t: "2", sub: true }, { t: " = ḡ", i: true }, { t: "2", sup: true }
            ]
          : [
              { t: "σ′", i: true }, { t: "S", sub: true, i: true }, { t: "(X) = ḡ(X)", i: true }, { t: "2", sup: true },
              { t: "  ⇒  " },
              { t: "e", i: true }, { t: "2", sub: true },
              { t: "(z", i: true }, { t: "S", sub: true, i: true }, { t: ") = ḡ", i: true },
              { t: "t−1", sub: true }, { t: "2", sup: true }
            ],
        z1Cx, stacked ? idY + 18 : idY + 25,
        { size: stacked ? 11.5 : 13, color: pal.fg, weight: "640", align: "center", maxWidth: idW - 14, minSize: 10.5 }
      );
      drawMathRuns(
        ctx,
        [
          { t: "mod T", i: true }, { t: "pub", sub: true },
          { t: stacked ? " → m-dim" : "  →  m-dim ⟨B₁,…,B" },
          { t: stacked ? "" : "m", sub: true, i: true },
          { t: stacked ? "" : "⟩" }
        ],
        z1Cx, stacked ? idY + 35 : idY + 51,
        { size: stacked ? 10.5 : 12, color: pal.teal, weight: "580", align: "center", maxWidth: idW - 14, minSize: 10 }
      );

      /* Signal bus Zone 1 -> Zone 2 (flush into alpha^T left edge) */
      if (!stacked) {
        busStartX = mx0 + matTotalW + 6;
        busStartY = my0 + matTotalH * 0.5;
        var tgtLX = Math.round(z2Cx - 74 + 2) - 26 - 2;
        var tgtLY = 86 + (148 / 8) * 1.5;
        ctx.strokeStyle = pal.teal;
        ctx.globalAlpha = mCl * 0.55;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(busStartX, busStartY);
        ctx.bezierCurveTo((busStartX + tgtLX) * 0.5, busStartY, (busStartX + tgtLX) * 0.5, tgtLY, tgtLX, tgtLY);
        ctx.stroke();
        ctx.setLineDash([]);
        var pt1 = (now * 0.9) % 1;
        var i1 = 1 - pt1;
        var mxB = (busStartX + tgtLX) * 0.5;
        var px1 = i1 * i1 * i1 * busStartX + 3 * i1 * i1 * pt1 * mxB + 3 * i1 * pt1 * pt1 * mxB + pt1 * pt1 * pt1 * tgtLX;
        var py1 = i1 * i1 * i1 * busStartY + 3 * i1 * i1 * pt1 * busStartY + 3 * i1 * pt1 * pt1 * tgtLY + pt1 * pt1 * pt1 * tgtLY;
        ctx.globalAlpha = mCl;
        ctx.fillStyle = pal.teal;
        ctx.beginPath();
        ctx.arc(px1, py1, 3.0, 0, Math.PI * 2);
        ctx.fill();
      }

      /* --- Zone 2: [I_d | P] Diagonal-Locked Linear Lift (Paper Fig. 2) --- */
      var z2PadX = stacked ? 10 : 18;
      drawMathRuns(
        ctx,
        [
          { t: stacked ? "2. [" : "2. [" },
          { t: "I", i: true }, { t: "d", sub: true, i: true },
          { t: " | " },
          { t: "P", i: true },
          { t: stacked ? "] Lift" : "] Linear Lift" }
        ],
        z2X0 + z2PadX, stacked ? 22 : 24,
        { size: stacked ? 12 : 13, color: pal.fg, weight: "620", maxWidth: z2W - z2PadX * 2, minSize: 10.5 }
      );

      /* Smooth raised-cosine 3-step phase: 0=alpha^T L_{R,J}=0 -> z, 1=diag(u), 2=L K^T=0 */
      var liftPhase = (now * 0.38) % 3;
      var stepIdx = Math.floor(liftPhase);
      var stepFrac = liftPhase - stepIdx;
      function phaseBell(center) {
        var dP = Math.abs(liftPhase - center);
        if (dP > 1.5) dP = 3 - dP;
        return dP >= 0.72 ? 0 : 0.5 * (1 + Math.cos((dP / 0.72) * Math.PI));
      }
      var wStep0 = phaseBell(0.5);
      var wStep1 = phaseBell(1.5);
      var wStep2 = phaseBell(2.5);

      /* Mini strip G_s = [I_d | P] */
      if (!stacked) {
        var gsW = 190;
        var gsX = z2Cx - gsW * 0.5;
        var gsY = 40;
        var idPart = 112;
        drawBadge(gsX, gsY, idPart - 2, 22, pal.gold, pal.goldSoft, pal.gold, 4);
        drawMathRuns(ctx, [{ t: "I", i: true }, { t: "d", sub: true, i: true }, { t: "  →  u", i: true }, { t: "(r)", sup: true }], gsX + (idPart - 2) * 0.5, gsY + 15.5, {
          size: 11.5, color: pal.gold, weight: "620", align: "center"
        });
        drawBadge(gsX + idPart + 2, gsY, gsW - idPart - 2, 22, pal.blue, pal.blueSoft, pal.blue, 4);
        drawMathRuns(ctx, [{ t: "P", i: true }, { t: " → z", i: true }, { t: "(r)", sup: true }], gsX + idPart + 2 + (gsW - idPart - 2) * 0.5, gsY + 15.5, {
          size: 11.5, color: pal.blue, weight: "620", align: "center"
        });
      }

      /* Square d x d matrix L^(r) = B_r + P diag(z) P^T + diag(u) */
      var lN = stacked ? 6 : 8;
      var lSz = stacked ? Math.min(z2W - 56, 94) : 148;
      var lCell = lSz / lN;
      var lX = Math.round(z2Cx - lSz * 0.5 + (stacked ? 0 : 2));
      var lY = stacked ? 44 : 86;

      drawBadge(lX, lY, lSz, lSz, pal.fg, pal.cardBg, pal.ruleStrong, 5);

      /* Internal hairline grid */
      ctx.strokeStyle = pal.rule;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      for (var gi = 1; gi < lN; gi++) {
        ctx.moveTo(lX + gi * lCell, lY); ctx.lineTo(lX + gi * lCell, lY + lSz);
        ctx.moveTo(lX, lY + gi * lCell); ctx.lineTo(lX + lSz, lY + gi * lCell);
      }
      ctx.stroke();

      /* Off-diagonal block L_{R,J}^(1) (rows 0..rCnt-1, cols rCnt..lN-1) */
      var rCnt = stacked ? 2 : 3;
      var blkX = lX + rCnt * lCell;
      var blkY = lY;
      var blkW = (lN - rCnt) * lCell;
      var blkH = rCnt * lCell;
      var blkGlow = 0.44 + 0.56 * wStep0;

      ctx.save();
      ctx.globalAlpha = mCl * blkGlow;
      drawBadge(blkX + 0.5, blkY + 0.5, blkW - 1, blkH - 1, pal.blue, pal.blueSoft, pal.blue, 3);
      if (wStep0 > 0.08) {
        var swY = blkY + easeInOutCubic(stepIdx === 0 ? stepFrac : (liftPhase > 2 ? 0 : 1)) * blkH;
        ctx.strokeStyle = pal.blue;
        ctx.globalAlpha = mCl * wStep0 * 0.9;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(blkX, swY);
        ctx.lineTo(blkX + blkW, swY);
        ctx.stroke();
      }
      ctx.restore();

      /* Label inside L_{R,J} */
      if (!stacked) {
        drawMathRuns(ctx, [{ t: "L", i: true }, { t: "R,J", sub: true }, { t: " (z)", i: true }], blkX + blkW * 0.5, blkY + blkH * 0.5 + 4.5, {
          size: 11.5, color: pal.blue, weight: "640", align: "center"
        });
      }

      /* Left multiplier alpha^T badge during Step 0 */
      var aX = lX - (stacked ? 17 : 26);
      var aW = stacked ? 14 : 21;
      ctx.save();
      ctx.globalAlpha = mCl * (0.44 + 0.56 * wStep0);
      drawBadge(aX, lY, aW, blkH, pal.blue, pal.blueSoft, pal.blue, 3.5);
      drawMathRuns(ctx, [{ t: "α", i: true }, { t: "T", sup: true }], aX + aW * 0.5, lY + blkH * 0.5 + 4.5, {
        size: stacked ? 10 : 11.5, color: pal.blue, weight: "640", align: "center"
      });
      ctx.restore();

      /* Right shared kernel K^T bar during Step 2 */
      var kX = lX + lSz + 5;
      var kW = stacked ? 14 : 21;
      ctx.save();
      ctx.globalAlpha = mCl * (0.44 + 0.56 * wStep2);
      drawBadge(kX, lY, kW, lSz, pal.teal, pal.tealSoft, pal.teal, 3.5);
      if (wStep2 > 0.08 && stepIdx === 2) {
        var kSwY = lY + easeInOutCubic(stepFrac) * lSz;
        ctx.fillStyle = pal.teal;
        ctx.globalAlpha = mCl * 0.48 * wStep2;
        ctx.fillRect(kX + 1, clamp(kSwY - 8, lY + 1, lY + lSz - 17), kW - 2, 16);
      }
      ctx.globalAlpha = mCl * (0.52 + 0.48 * wStep2);
      drawMathRuns(ctx, [{ t: "K", i: true }, { t: "T", sup: true }], kX + kW * 0.5, lY + lSz * 0.5 + 4.5, {
        size: stacked ? 10 : 11.5, color: pal.teal, weight: "640", align: "center"
      });
      ctx.restore();

      /* Locked main diagonal beads: diag(u^(r)) with smooth Gaussian wave */
      var diagWavePos = stepIdx === 1 ? (easeInOutCubic(stepFrac) * (lN - 1)) : -10;
      for (var dIdx = 0; dIdx < lN; dIdx++) {
        var dxB = lX + dIdx * lCell + 2.5;
        var dyB = lY + dIdx * lCell + 2.5;
        var bs = lCell - 5;
        var dGlow = wStep1 * Math.exp(-Math.pow((dIdx - diagWavePos) / 1.2, 2));
        ctx.fillStyle = dGlow > 0.45 ? pal.gold : pal.goldSoft;
        ctx.globalAlpha = mCl * (0.72 + 0.28 * dGlow);
        rRect(ctx, dxB, dyB, bs, bs, 2.2);
        ctx.fill();
        ctx.strokeStyle = dGlow > 0.55 ? pal.fg : pal.gold;
        ctx.lineWidth = 1.15 + 0.65 * dGlow;
        ctx.stroke();
      }
      ctx.globalAlpha = mCl;
      if (!stacked) {
        drawMathRuns(ctx, [{ t: "diag(" }, { t: "u", i: true }, { t: ")" }], lX + lCell * 2.1, lY + lSz - 12, {
          size: 11.5, color: pal.gold, weight: "620", align: "center"
        });
        /* Small matrix caption above L_{R,J} */
        drawMathRuns(ctx, [{ t: "rank(" }, { t: "L", i: true }, { t: "(r)", sup: true }, { t: ") = m" }], lX + lSz * 0.5, lY - 7, {
          size: 11.5, color: pal.fgSoft, weight: "580", align: "center"
        });
      }

      /* 3-Step linear solve legend pills under matrix */
      if (!stacked) {
        var pills = [
          { txt: "① z⁽¹⁾", col: pal.blue, soft: pal.blueSoft, w: wStep0 },
          { txt: "② diag u", col: pal.gold, soft: pal.goldSoft, w: wStep1 },
          { txt: "③ Kᵀ → α", col: pal.teal, soft: pal.tealSoft, w: wStep2 }
        ];
        var pGap = 6;
        var pTotW = 248;
        var pOneW = (pTotW - pGap * 2) / 3;
        var pX0 = z2Cx - pTotW * 0.5;
        var pY0 = 250;
        for (var pi = 0; pi < 3; pi++) {
          var pObj = pills[pi];
          var pxI = pX0 + pi * (pOneW + pGap);
          var isActP = pObj.w > 0.38;
          drawBadge(pxI, pY0, pOneW, 25, pObj.col, isActP ? pObj.soft : pal.cardBg, isActP ? pObj.col : pal.ruleMid, 12);
          ctx.font = (isActP ? "650" : "540") + " 12px " + SANS;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = isActP ? pObj.col : pal.muted;
          ctx.fillText(pObj.txt, pxI + pOneW * 0.5, pY0 + 13);
        }
        ctx.textBaseline = "alphabetic";
        drawMathRuns(ctx, [{ t: "No Gröbner  ·  " }, { t: "v", i: true }, { t: "1,j", sub: true }, { t: " / " }, { t: "v", i: true }, { t: "0,j", sub: true }, { t: " → all n" }], z2Cx, 297, {
          size: 12, color: pal.muted, weight: "560", align: "center"
        });
      } else {
        drawMathRuns(ctx, [{ t: "v", i: true }, { t: "1,j", sub: true }, { t: " / " }, { t: "v", i: true }, { t: "0,j", sub: true }, { t: " → L" }], z2Cx, topStageH - 12, {
          size: 11, color: pal.teal, weight: "600", align: "center"
        });
      }

      z2EmitX = stacked ? z2Cx : (kX + kW + 2);
      z2EmitY = stacked ? (topStageH - 1) : (lY + lSz * 0.5);
      ctx.restore();
    }

    /* =====================================================================
       ROUTE B LAYER (m -> 0): Shortened Dual D_short + Frobenius Orbit HOVER
       ===================================================================== */
    var bAlpha = 1 - mCl;
    if (bAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = bAlpha;

      /* --- Zone 1: Shortened Dual D_short (s* = 36, p_HOV = 3) --- */
      drawMathRuns(
        ctx,
        [
          { t: stacked ? "1. " : "1. Dual " },
          { t: "D", i: true }, { t: "short", sub: true },
          { t: " (s* = 36)" }
        ],
        z1Pad, stacked ? 20 : 24,
        { size: stacked ? 12 : 13, color: pal.fg, weight: "620", maxWidth: z1W, minSize: 10.5 }
      );

      var dRows = stacked ? 6 : 9;
      var dCols = stacked ? 11 : 15;
      var cutRows = stacked ? 2 : 3;
      var dcW = clamp(Math.floor((z1W - 14) / dCols), 9, 17);
      var dcH = clamp(Math.floor((stacked ? 72 : 102) / dRows), 9, 12);
      var dmW = dCols * dcW;
      var dmH = dRows * dcH;
      var dx0 = Math.round(z1Cx - dmW * 0.5);
      var dy0 = stacked ? 50 : 56;

      /* Active dual rows vs shortened rows */
      var actH = (dRows - cutRows) * dcH;
      drawBadge(dx0 - 2, dy0 - 2, dmW + 4, actH + 4, pal.blue, pal.blueSoft, pal.blue, 4);
      for (var dr = 0; dr < dRows; dr++) {
        for (var dc = 0; dc < dCols; dc++) {
          var isKept = dr < dRows - cutRows;
          var db = t.gBits[(dr * 23 + dc * 13 + 7) % t.gBits.length];
          ctx.fillStyle = isKept ? (db ? pal.blue : pal.cardBg) : pal.ghost;
          ctx.globalAlpha = bAlpha * (isKept ? (db ? 0.78 : 0.62) : 0.34);
          rRect(ctx, dx0 + dc * dcW + 1, dy0 + dr * dcH + 1, dcW - 2, dcH - 2, 1.4);
          ctx.fill();
        }
      }
      ctx.globalAlpha = bAlpha;
      drawMathRuns(ctx, [{ t: "κ = 74 active (mt = 110)" }], z1Cx, dy0 - 9, {
        size: stacked ? 10.5 : 11.5, color: pal.blue, weight: "600", align: "center"
      });
      drawMathRuns(ctx, [{ t: "s* = 36 shortened" }], z1Cx, dy0 + dmH + 14, {
        size: stacked ? 10 : 11.5, color: pal.muted, weight: "540", align: "center"
      });

      /* E_beta incremental stabilization bar */
      if (!stacked) {
        var ebY = 186;
        var ebW = Math.min(z1W, dmW + 24);
        var ebX = z1Cx - ebW * 0.5;
        ctx.font = "560 12px " + SANS;
        ctx.textAlign = "left";
        ctx.fillStyle = pal.fgSoft;
        ctx.fillText("Eβ kernel blocks", ebX, ebY);
        ctx.font = "650 12.5px " + MONO;
        ctx.textAlign = "right";
        ctx.fillStyle = pal.blue;
        ctx.fillText("650 → 1-2", ebX + ebW, ebY);

        ctx.fillStyle = pal.ghost;
        rRect(ctx, ebX, ebY + 8, ebW, 8.5, 4);
        ctx.fill();
        ctx.fillStyle = pal.blue;
        rRect(ctx, ebX, ebY + 8, 22, 8.5, 4);
        ctx.fill();
        ctx.font = "520 11.5px " + MONO;
        ctx.textAlign = "left";
        ctx.fillStyle = pal.muted;
        ctx.fillText("Incremental stabilize · 0.18 s", ebX, ebY + 30);
      }

      /* HOV identity card */
      var bvW = stacked ? z1W : Math.min(z1W, 294);
      var bvH = stacked ? 44 : 68;
      var bvX = z1Cx - bvW * 0.5;
      var bvY = stacked ? (topStageH - bvH - 12) : 234;
      drawBadge(bvX, bvY, bvW, bvH, pal.fg, pal.cardBg, pal.blue, 8);
      ctx.fillStyle = pal.blueSoft;
      rRect(ctx, bvX + 1, bvY + 1, bvW - 2, bvH * 0.54, 7);
      ctx.fill();
      drawMathRuns(ctx, [{ t: "V₃(" }, { t: "D", i: true }, { t: "short", sub: true }, { t: ") ⊂ Λ³(F₂" }, { t: "κ", sup: true, i: true }, { t: ")" }], z1Cx, stacked ? bvY + 18 : bvY + 25, {
        size: stacked ? 11.5 : 13, color: pal.fg, weight: "640", align: "center"
      });
      drawMathRuns(ctx, [{ t: "dim K", i: true }, { t: "HOV", sub: true }, { t: " = 10  ·  ρ = 90" }], z1Cx, stacked ? bvY + 35 : bvY + 51, {
        size: stacked ? 10.5 : 12, color: pal.blue, weight: "580", align: "center"
      });

      /* --- Zone 2: Frobenius Orbit Selector (10 nodes, ONLY h_0 checked!) --- */
      drawMathRuns(ctx, [{ t: "2. Frobenius HOVER" }], z2X0 + (stacked ? 10 : 18), stacked ? 22 : 24, {
        size: stacked ? 12 : 13, color: pal.blue, weight: "620"
      });

      var rotR = stacked ? Math.min(z2W * 0.34, topStageH * 0.295) : 78;
      var rotCx = z2Cx;
      var rotCy = stacked ? (topStageH * 0.52) : 148;

      /* Subtle halo around wheel */
      var rBloom = ctx.createRadialGradient(rotCx, rotCy, rotR * 0.3, rotCx, rotCy, rotR * 1.45);
      rBloom.addColorStop(0, pal.blueSoft);
      rBloom.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rBloom;
      ctx.beginPath();
      ctx.arc(rotCx, rotCy, rotR * 1.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.cardBg;
      ctx.beginPath();
      ctx.arc(rotCx, rotCy, rotR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      var orbR = rotR * (stacked ? 0.72 : 0.68);
      ctx.strokeStyle = pal.ruleMid;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([3.5, 3]);
      ctx.beginPath();
      ctx.arc(rotCx, rotCy, orbR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      var nOrb = 10;
      var rotAng = -Math.PI * 0.5 + now * 0.42;
      for (var oi = 0; oi < nOrb; oi++) {
        var oa = rotAng + oi * (Math.PI * 2 / nOrb);
        var ox = rotCx + Math.cos(oa) * orbR;
        var oy = rotCy + Math.sin(oa) * orbR;
        var isH0 = oi === 0;

        /* Arc arrow indicator behind h_0 */
        if (isH0) {
          ctx.strokeStyle = pal.gold;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(rotCx, rotCy, orbR, oa - 0.55, oa);
          ctx.stroke();
        }

        ctx.strokeStyle = isH0 ? pal.gold : pal.ruleMid;
        ctx.lineWidth = isH0 ? 1.5 : 0.85;
        ctx.beginPath();
        ctx.moveTo(rotCx, rotCy);
        ctx.lineTo(ox, oy);
        ctx.stroke();

        if (isH0) {
          var h0R = stacked ? 9.5 : 11.5;
          ctx.fillStyle = pal.goldSoft;
          ctx.beginPath();
          ctx.arc(ox, oy, h0R, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = pal.gold;
          ctx.lineWidth = 1.7;
          ctx.stroke();
          drawMathRuns(ctx, [{ t: "h", i: true }, { t: "0", sub: true }], ox, oy + 3.5, {
            size: stacked ? 10 : 11.5, color: pal.fg, weight: "700", align: "center"
          });
        } else {
          ctx.fillStyle = pal.cardBg;
          ctx.beginPath();
          ctx.arc(ox, oy, stacked ? 4.2 : 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = pal.blue;
          ctx.globalAlpha = bAlpha * 0.55;
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.globalAlpha = bAlpha;
        }
      }

      /* Hub: GF(2^10) (compact 2^10 on mobile) */
      var hubW = stacked ? 34 : 50;
      var hubH = stacked ? 20 : 24;
      drawBadge(rotCx - hubW * 0.5, rotCy - hubH * 0.5, hubW, hubH, pal.blue, pal.blueSoft, pal.blue, hubH * 0.5);
      drawMathRuns(
        ctx,
        stacked ? [{ t: "2" }, { t: "10", sup: true }] : [{ t: "GF(2" }, { t: "10", sup: true }, { t: ")" }],
        rotCx, rotCy + (stacked ? 3.5 : 4),
        { size: stacked ? 10.5 : 11, color: pal.blue, weight: "650", align: "center" }
      );

      if (!stacked) {
        drawBadge(z2Cx - 86, 246, 172, 26, pal.gold, pal.goldSoft, pal.gold, 13);
        drawMathRuns(ctx, [{ t: "rank Cat(" }, { t: "h", i: true }, { t: "0", sub: true }, { t: ") = 9" }], z2Cx, 263.5, {
          size: 12.5, color: pal.gold, weight: "650", align: "center"
        });
        ctx.font = "540 12px " + SANS;
        ctx.textAlign = "center";
        ctx.fillStyle = pal.muted;
        ctx.fillText("1 / 10 rank checks · 450-coord lift", z2Cx, 297);
      } else {
        drawMathRuns(ctx, [{ t: "rank Cat(h₀) = 9" }], z2Cx, topStageH - 12, {
          size: 11, color: pal.gold, weight: "620", align: "center"
        });
      }

      z2EmitX = stacked ? z2Cx : (rotCx + rotR + 4);
      z2EmitY = stacked ? (topStageH - 1) : rotCy;
      ctx.restore();
    }

    /* =====================================================================
       ZONE 3: 94-DIE TRACK-2 GOPPA WAFER (89 ROUTE A + 5 ROUTE B) + HUD
       ===================================================================== */
    if (!stacked) {
      ctx.font = "620 13px " + SANS;
      ctx.textAlign = "center";
      ctx.fillStyle = pal.fg;
      ctx.fillText("3. 94-Die Track-2 Wafer", wCx, 24);
    }

    ctx.save();
    ctx.fillStyle = pal.cardBg;
    ctx.beginPath();
    ctx.arc(wCx, wCy, waferR, 0, Math.PI * 2);
    ctx.fill();

    var wGrad = ctx.createRadialGradient(wCx - waferR * 0.25, wCy - waferR * 0.25, 4, wCx, wCy, waferR);
    wGrad.addColorStop(0, accentSoft);
    wGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = wGrad;
    ctx.beginPath();
    ctx.arc(wCx, wCy, waferR - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = pal.ruleStrong;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(wCx, wCy, waferR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = pal.rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(wCx, wCy, waferR - 5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = isRouteA ? pal.teal : pal.blue;
    ctx.globalAlpha = 0.30;
    ctx.lineWidth = 1.1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(wCx, wCy, waferR * 0.56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = pal.rule;
    ctx.globalAlpha = 0.50;
    ctx.beginPath();
    ctx.moveTo(wCx - waferR + 6, wCy); ctx.lineTo(wCx + waferR - 6, wCy);
    ctx.moveTo(wCx, wCy - waferR + 6); ctx.lineTo(wCx, wCy + waferR - 6);
    ctx.stroke();

    /* Wafer bottom notch */
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.figBg;
    ctx.beginPath();
    ctx.moveTo(wCx - 5.5, wCy + waferR + 1.8);
    ctx.lineTo(wCx, wCy + waferR - 4.8);
    ctx.lineTo(wCx + 5.5, wCy + waferR + 1.8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = pal.ruleMid;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(wCx - 5.5, wCy + waferR);
    ctx.lineTo(wCx, wCy + waferR - 4.8);
    ctx.lineTo(wCx + 5.5, wCy + waferR);
    ctx.stroke();
    ctx.restore();

    /* Render 94 dies (distinct blue diamonds for 5 Route B dies!) */
    var actDieX = wCx, actDieY = wCy;
    for (var i = 0; i < t.dies.length; i++) {
      var d = t.dies[i];
      var dx = gridX0 + d.c * pitch;
      var dy = gridY0 + d.r * pitch;
      var isAct = (i === activeIdx);
      if (isAct) {
        actDieX = dx + dieSz * 0.5;
        actDieY = dy + dieSz * 0.5;
      }
      var isB = d.route === "B";
      var matchRoute = isRouteA ? !isB : isB;
      var baseFill = isB ? pal.blueSoft : (d.fb ? pal.goldSoft : pal.tealSoft);
      var baseStrk = isB ? pal.blue : (d.fb ? pal.gold : pal.teal);
      var actFill = isB ? pal.blue : (d.fb ? pal.gold : pal.teal);

      ctx.save();
      if (!matchRoute && !isAct) {
        ctx.globalAlpha = isRouteA ? 0.88 : 0.22;
        ctx.fillStyle = isB ? pal.blueSoft : pal.ghost;
        rRect(ctx, dx, dy, dieSz, dieSz, 1.8);
        ctx.fill();
        ctx.strokeStyle = isB ? pal.blue : pal.muted;
        ctx.lineWidth = isB ? 1.3 : 0.8;
        ctx.stroke();
      } else {
        var shim = 0.88 + 0.12 * Math.sin(now * 2.3 + d.idx * 0.37);
        ctx.globalAlpha = isAct ? 1 : shim;
        ctx.fillStyle = isAct ? actFill : baseFill;
        rRect(ctx, dx, dy, dieSz, dieSz, 1.8);
        ctx.fill();
        ctx.strokeStyle = isAct ? pal.fg : baseStrk;
        ctx.lineWidth = isAct ? 1.9 : (isB ? 1.5 : 1.0);
        ctx.stroke();
      }

      if (isB && dieSz >= 7.5) {
        var dCx = dx + dieSz * 0.5, dCy = dy + dieSz * 0.5;
        var dmR = isAct ? 3.1 : 2.3;
        ctx.fillStyle = isAct ? pal.cardBg : pal.blue;
        ctx.beginPath();
        ctx.moveTo(dCx, dCy - dmR); ctx.lineTo(dCx + dmR, dCy);
        ctx.lineTo(dCx, dCy + dmR); ctx.lineTo(dCx - dmR, dCy);
        ctx.closePath();
        ctx.fill();
      } else if (d.hero && dieSz >= 8.5 && (matchRoute || isAct)) {
        ctx.fillStyle = isAct ? pal.cardBg : (d.fb ? pal.gold : pal.teal);
        ctx.beginPath();
        ctx.arc(dx + dieSz * 0.5, dy + dieSz * 0.5, isAct ? 2.2 : 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (isAct) {
        var br = 3.2;
        var rx0 = dx - 2.6, ry0 = dy - 2.6, rx1 = dx + dieSz + 2.6, ry1 = dy + dieSz + 2.6;
        ctx.save();
        ctx.strokeStyle = pal.fg;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(rx0, ry0 + br); ctx.lineTo(rx0, ry0); ctx.lineTo(rx0 + br, ry0);
        ctx.moveTo(rx1 - br, ry0); ctx.lineTo(rx1, ry0); ctx.lineTo(rx1, ry0 + br);
        ctx.moveTo(rx0, ry1 - br); ctx.lineTo(rx0, ry1); ctx.lineTo(rx0 + br, ry1);
        ctx.moveTo(rx1 - br, ry1); ctx.lineTo(rx1, ry1); ctx.lineTo(rx1, ry1 - br);
        ctx.stroke();
        ctx.restore();
      }
    }

    /* Spring-interpolated coupling comet beam: Zone 2 -> active wafer die */
    if (!t.beamXS) {
      t.beamXS = { x: actDieX, v: 0 };
      t.beamYS = { x: actDieY, v: 0 };
    }
    var smDieX = critSpring(t.beamXS, actDieX, 11.0);
    var smDieY = critSpring(t.beamYS, actDieY, 11.0);
    var cpx = (z2EmitX + smDieX) * 0.5;
    var cpy = stacked ? (z2EmitY + smDieY) * 0.5 : Math.min(z2EmitY, smDieY) - 24;
    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4.5, 3.5]);
    ctx.beginPath();
    ctx.moveTo(z2EmitX, z2EmitY);
    ctx.quadraticCurveTo(cpx, cpy, smDieX, smDieY);
    ctx.stroke();
    ctx.setLineDash([]);

    var pPh = ((now - waferState.pulseStart) * 0.62 + 100) % 1;
    for (var tr = 5; tr >= 0; tr--) {
      var tPh = clamp(pPh - tr * 0.024, 0, 1);
      var inv = 1 - tPh;
      var lx = inv * inv * z2EmitX + 2 * inv * tPh * cpx + tPh * tPh * smDieX;
      var ly = inv * inv * z2EmitY + 2 * inv * tPh * cpy + tPh * tPh * smDieY;
      ctx.globalAlpha = (1 - tr / 6) * (tr === 0 ? 1 : 0.45);
      ctx.fillStyle = tr === 0 ? pal.fg : accent;
      ctx.beginPath();
      ctx.arc(lx, ly, tr === 0 ? 3.8 : (3.2 - tr * 0.35), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    /* Right-side Die Telemetry HUD card */
    if (showHud) {
      var hudX = Math.round(wCx + waferR + 15);
      var hudWAct = w - hudX - 14;
      var hudY = 40;
      var hudH = stageH - 56;
      if (hudWAct >= 110 && hudH >= 165) {
        var hudCx = hudX + hudWAct * 0.5;
        ctx.save();
        drawBadge(hudX, hudY, hudWAct, hudH, pal.fg, pal.cardBg, accent, 8);
        ctx.fillStyle = accentSoft;
        rRect(ctx, hudX + 1, hudY + 1, hudWAct - 2, 46, 7);
        ctx.fill();

        ctx.font = "660 14px " + SANS;
        ctx.textAlign = "center";
        ctx.fillStyle = pal.fg;
        ctx.fillText(sel.dieTitle, hudCx, hudY + 21);

        ctx.font = "560 12px " + MONO;
        ctx.fillStyle = accent;
        ctx.fillText("λ=" + sel.lam + " · " + (sel.route === "B" ? "Route B" : "Route A"), hudCx, hudY + 39);

        ctx.font = "520 12px " + SANS;
        ctx.fillStyle = pal.muted;
        ctx.fillText("Prior", hudCx, hudY + 72);
        ctx.font = "600 12.5px " + MONO;
        ctx.fillStyle = sel.fb ? pal.rose : pal.fgSoft;
        ctx.fillText(sel.priorShort, hudCx, hudY + 91);

        ctx.font = "520 12px " + SANS;
        ctx.fillStyle = pal.muted;
        ctx.fillText("Ours", hudCx, hudY + 121);
        ctx.font = "630 12.5px " + MONO;
        ctx.fillStyle = accent;
        ctx.fillText(sel.hudOurs, hudCx, hudY + 140);

        if (sel.paramsShort) {
          ctx.font = "500 11px " + MONO;
          ctx.fillStyle = pal.muted;
          ctx.fillText(sel.paramsShort, hudCx, hudY + 170);
        }

        var gainY = hudY + hudH - 36;
        drawBadge(hudX + 10, gainY, hudWAct - 20, 24, accent, accentSoft, accent, 12);
        ctx.font = "640 12px " + SANS;
        ctx.fillStyle = accent;
        ctx.textAlign = "center";
        ctx.fillText(sel.hudBadge, hudCx, gainY + 16.5);
        ctx.restore();
      }
    }

    /* Bottom telemetry bar */
    ctx.fillStyle = pal.cardBg;
    ctx.fillRect(0, stageH, w, barH);
    ctx.strokeStyle = pal.rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, stageH);
    ctx.lineTo(w, stageH);
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(17, stageH + 19, 4.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "580 12.5px " + SANS;
    ctx.textAlign = "left";
    ctx.fillStyle = pal.fgSoft;
    ctx.fillText(w < 600 ? sel.compactLabel : sel.label, 28, stageH + 23.5);

    if (w >= 860) {
      ctx.font = "520 12px " + SANS;
      ctx.textAlign = "right";
      ctx.fillStyle = pal.muted;
      ctx.fillText(
        isRouteA
          ? "89 Route A (Teal/Gold) · 5 Route B (Blue ◆) · Click any die"
          : "5 / 94 Route B · (m,t) = (10,11) · Click any die",
        w - 16, stageH + 23.5
      );
    }
  }, function (t) {
    t.mS = { x: 1, v: 0 };
    t.gBits = [];
    for (var b = 0; b < 240; b++) {
      t.gBits.push(((b * 37 + (b >> 3) * 19 + 11) % 7) < 4 ? 1 : 0);
    }

    var candidates = [];
    for (var r = 0; r < 12; r++) {
      for (var c = 0; c < 12; c++) {
        var dr = r - 5.5, dc = c - 5.5;
        var d2 = dr * dr + dc * dc;
        var ang = (Math.atan2(dr, dc) + Math.PI * 2 + d2 * 1.91) % (Math.PI * 2);
        candidates.push({ r: r, c: c, d2: d2, ang: ang });
      }
    }
    candidates.sort(function (a, b) { return (a.d2 - b.d2) || (a.ang - b.ang); });
    var inner94 = candidates.slice(0, 94);

    /* Verified records from MiniMax-AI/Research Cryptography/TII-McEliece paper/main.pdf Tables 1, 2, 4, 5 */
    var specials = {
      12: {
        route: "A", lam: 166, hero: true, dieTitle: "TII-166", paramsShort: "(500,9,7)",
        priorShort: "9.20 h", hudOurs: "5.36 s", hudBadge: "6,180×",
        compRatio: 6.33, compLabel: "6.33×", compSub: "TII-166: 95.3k → 15.1k (n′=237)",
        label: "TII-166 (λ=166) · Route A · CRYPTO '26: 9.20 h → Ours: 5.36 s (6,180×)",
        compactLabel: "TII-166 · A · 9.20 h → 5.36 s"
      },
      18: {
        route: "A", lam: 125, hero: true, dieTitle: "TII-125", paramsShort: "(507,9,7)",
        priorShort: "9.47 h", hudOurs: "5.90 s", hudBadge: "5,778×",
        compRatio: 6.53, compLabel: "6.53×", compSub: "TII-125: 98.3k → 15.1k (n′=237)",
        label: "TII-125 (λ=125) · Route A · CRYPTO '26: 9.47 h → Ours: 5.90 s (5,778×)",
        compactLabel: "TII-125 · A · 9.47 h → 5.90 s"
      },
      24: {
        route: "A", lam: 223, hero: true, dieTitle: "TII-223", paramsShort: "(492,9,9)",
        priorShort: "47.75 h", hudOurs: "39.9 s", hudBadge: "4,308×",
        compRatio: 4.79, compLabel: "4.79×", compSub: "TII-223: 84.3k → 17.6k (n′=269)",
        label: "TII-223 (λ=223) · Route A · Prior: 47.75 h → Ours: 39.9 s (4,308×)",
        compactLabel: "TII-223 · A · 47.8 h → 39.9 s"
      },
      31: {
        route: "A", lam: 254, hero: true, dieTitle: "TII-254", paramsShort: "(223,8,12)",
        priorShort: "16.0 h*", hudOurs: "30.4 s", hudBadge: "1,896×",
        compRatio: 1.50, compLabel: "n′=223", compSub: "TII-254: 8×GH200* → 1 CPU (30.4 s)",
        label: "TII-254 (λ=254) · Route A · Prior: 16.0 h (8×GH200) → Ours: 30.4 s (1,896×)",
        compactLabel: "TII-254 · A · 16 h → 30.4 s"
      },
      34: {
        route: "B", lam: 240, hero: true, dieTitle: "TII-240", paramsShort: "(1010,10,11)",
        priorShort: "186 s", hudOurs: "89.1 s", hudBadge: "24.8× ch",
        label: "TII-240 (λ=240) · Route B (10,11) · Prior: 186 s (12c) → Ours: 89.1 s (1c)",
        compactLabel: "TII-240 · B · 186 s → 89.1 s"
      },
      35: {
        route: "B", lam: 246, hero: true, dieTitle: "TII-246", paramsShort: "(1009,10,11)",
        priorShort: "191 s", hudOurs: "89.1 s", hudBadge: "25.5× ch",
        label: "TII-246 (λ=246) · Route B (10,11) · Prior: 191 s (12c) → Ours: 89.1 s (1c)",
        compactLabel: "TII-246 · B · 191 s → 89.1 s"
      },
      36: {
        route: "B", lam: 252, hero: true, dieTitle: "TII-252", paramsShort: "(1008,10,11)",
        priorShort: "375 s", hudOurs: "90.0 s", hudBadge: "50× ch",
        label: "TII-252 (λ=252) · Route B (10,11) · Prior: 375 s (12c) → Ours: 90.0 s (1c)",
        compactLabel: "TII-252 · B · 375 s → 90.0 s"
      },
      38: {
        route: "A", lam: 253, hero: true, dieTitle: "TII-253", paramsShort: "(214,8,9)",
        priorShort: "21.7 h", hudOurs: "1.80 s", hudBadge: "43,400×",
        compRatio: 1.53, compLabel: "1.53×", compSub: "TII-253: 10.0k → 6.56k (n′=187)",
        label: "TII-253 (λ=253) · Route A · Hold-out: 21.7 h → Ours: 1.80 s (43,400×)",
        compactLabel: "TII-253 · A · 21.7 h → 1.80 s"
      },
      66: {
        route: "B", lam: 172, hero: true, dieTitle: "TII-172", paramsShort: "(1020,10,11)",
        priorShort: "Unsolved", hudOurs: "89.9 s", hudBadge: "1st Blood",
        label: "TII-172 (λ=172) · Route B (10,11) · First-Blood in 89.9 s (1 core, 0.025 ch)",
        compactLabel: "TII-172 · B · 89.9 s (1st)"
      },
      67: {
        route: "B", lam: 187, hero: true, dieTitle: "TII-187", paramsShort: "(1018,10,11)",
        priorShort: "Unsolved", hudOurs: "90.1 s", hudBadge: "1st Blood",
        label: "TII-187 (λ=187) · Route B (10,11) · First-Blood in 90.1 s (1 core, 0.025 ch)",
        compactLabel: "TII-187 · B · 90.1 s (1st)"
      },
      92: {
        route: "A", lam: 228, hero: true, dieTitle: "TII-228", paramsShort: "(500,9,14)",
        priorShort: "Unsolved", hudOurs: "57.1 min", hudBadge: "1st Blood",
        compRatio: 2.54, compLabel: "2.54×", compSub: "TII-228: 69.8k → 27.5k (n′=361)",
        label: "TII-228 (λ=228) · Route A · mt=126 First-Blood (57.1 min cluster)",
        compactLabel: "TII-228 · A · mt=126 (1st)"
      },
      93: {
        route: "A", lam: 250, hero: true, dieTitle: "TII-250", paramsShort: "(1010,10,12)",
        priorShort: "Unsolved", hudOurs: "9.20 h", hudBadge: "6.59× · 1st",
        compRatio: 6.59, compLabel: "6.59×", compSub: "TII-250: 395.6k → 60.0k (n′=467)",
        label: "TII-250 (λ=250) · Route A · mt=120, 6.59× compression, First-Blood",
        compactLabel: "TII-250 · A · 6.59× (1st)"
      }
    };

    t.dies = [];
    waferState.routeByIdx = {};
    for (var idx = 0; idx < inner94.length; idx++) {
      var cell = inner94[idx];
      var fb = idx >= 39;
      var sp = specials[idx];
      var route = sp ? sp.route : "A";
      waferState.routeByIdx[idx] = route;
      var lam = sp ? sp.lam : (fb
        ? Math.round(130 + ((idx - 39) / 54) * (253 - 130))
        : Math.round(83 + (idx / 38) * (127 - 83)));
      t.dies.push({
        r: cell.r,
        c: cell.c,
        idx: idx,
        fb: fb,
        route: route,
        lam: lam,
        hero: !!(sp && sp.hero),
        paramsShort: sp ? sp.paramsShort : "",
        compRatio: sp && sp.compRatio ? sp.compRatio : 6.59,
        compLabel: sp && sp.compLabel ? sp.compLabel : "≤6.59×",
        compSub: sp && sp.compSub ? sp.compSub : "Max F(d): 395.6k → 60.0k (TII-250)",
        dieTitle: sp ? sp.dieTitle : ("Key #" + (idx + 1)),
        priorShort: sp ? sp.priorShort : (fb ? "Unsolved" : "Hours"),
        hudOurs: sp ? sp.hudOurs : (fb ? "Cracked ✓" : "Seconds ✓"),
        hudBadge: sp ? sp.hudBadge : (fb ? "1st Blood" : "Speedup ✓"),
        label: sp ? sp.label : ("Track-2 Key #" + (idx + 1) + " (λ=" + lam + ") · Route A · " + (fb ? "First-Blood Witness ✓" : "Speedup Witness ✓")),
        compactLabel: sp ? sp.compactLabel : ("Key #" + (idx + 1) + " · A · " + (fb ? "1st Blood" : "Speedup"))
      });
    }
  });

  /* -----------------------------------------------------------------------
     14. FIG. 10: COLM-0 AEAD BLOCK-SPLICE FORGERY MACHINE
     ----------------------------------------------------------------------- */
  registerCanvas("vis-ai-02", function (t, now, pal) {
    var ctx = t.ctx, w = t.w, h = t.h;
    var m = springStep(t.mS, visModes.a2, 0.12, 0.78);
    var spliced = m > 0.5;

    ctx.fillStyle = pal.figBg;
    ctx.fillRect(0, 0, w, h);

    var barH = 36;
    var stageH = h - barH;

    /* Strict >= 16px left padding so blocks NEVER clip */
    var padX = w >= 760 ? 28 : 18;
    var bw = clamp(Math.round(w >= 760 ? w * 0.25 : w * 0.325), 132, 248);
    var bx = Math.round(w >= 760 ? (w - bw) * 0.50 : w * 0.355);
    var bxEnd = bx + bw;
    var by = 34;
    var bh = stageH - 46;
    var cx = bx + bw * 0.5;

    var yQ1 = Math.round(by + bh * 0.21);
    var yQ2 = Math.round(by + bh * 0.77);
    var yOut = Math.round(by + bh * 0.50);

    var hoverZone = 0;
    if (t.hover && t.my * h < stageH) {
      var pxH = t.mx * w;
      hoverZone = pxH < bx ? 1 : (pxH <= bxEnd ? 2 : 3);
    }

    function drawLabeledBlock(x, y, bwBlk, bhBlk, fill, stroke, txt, txtColor, glowAlpha) {
      ctx.save();
      if (glowAlpha && glowAlpha > 0.01) {
        ctx.globalAlpha = glowAlpha * 0.35;
        ctx.fillStyle = stroke;
        rRect(ctx, x - 3, y - 3, bwBlk + 6, bhBlk + 6, 5.5);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = fill;
      rRect(ctx, x, y, bwBlk, bhBlk, 4);
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.45;
      ctx.stroke();

      if (txt) {
        ctx.font = "600 13px " + MONO;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = txtColor || stroke;
        ctx.fillText(txt, x + bwBlk * 0.5, y + bhBlk * 0.5 + 0.5);
      } else {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(x + 3.5, y + bhBlk * 0.36);
        ctx.lineTo(x + bwBlk - 3.5, y + bhBlk * 0.36);
        ctx.moveTo(x + 3.5, y + bhBlk * 0.66);
        ctx.lineTo(x + bwBlk - 6, y + bhBlk * 0.66);
        ctx.stroke();
      }
      ctx.restore();
    }

    /* Smooth 4.6s causal cycle:
       0.00..0.32: Clones detach from Query 1 & Query 2 -> enter GF(2^128) bridge
       0.28..0.56: +ΔY/-ΔY and +ΔW/-ΔW swell smoothly & annihilate to 0 (zero 1-frame pop!)
       0.54..0.92: 4-block Forged Msg #3 + Valid Tag glides to SUPERCOP Verifier Gate ✓ */
    var cyc = (now / 4.6) % 1;
    var glideT = clamp(cyc / 0.32, 0, 1);
    var glideEase = easeInOutCubic(glideT);
    var cancelT = clamp((cyc - 0.28) / 0.28, 0, 1);
    var sparkT = clamp((cyc - 0.50) / 0.26, 0, 1);

    /* Left Query 1 & Query 2 tracks (fully inside [padX, bx - 16]) */
    var leftSpan = Math.max(82, bx - padX - 18);
    var blkGap = 8;
    var blkW = clamp(Math.floor((leftSpan - blkGap - 6) / 2), 34, 52);
    var blkH = 26;
    var blk1X = padX;
    var blk2X = padX + blkW + blkGap;
    var railStart = padX + blkW * 0.5;
    var portY1 = yOut - 26;
    var portY2 = yOut + 26;
    var cpX = (blk2X + blkW + bx) * 0.5;

    /* Guide rails from Query 1 & Query 2 into the Cross-IV Bridge */
    ctx.save();
    ctx.lineWidth = hoverZone === 1 ? 2.1 : 1.55;
    ctx.strokeStyle = pal.blue;
    ctx.beginPath();
    ctx.moveTo(blk1X + blkW, yQ1);
    ctx.lineTo(blk2X, yQ1);
    ctx.moveTo(blk2X + blkW, yQ1);
    ctx.bezierCurveTo(cpX + 4, yQ1, cpX - 2, portY1, bx, portY1);
    ctx.stroke();

    ctx.strokeStyle = pal.gold;
    ctx.beginPath();
    ctx.moveTo(blk1X + blkW, yQ2);
    ctx.lineTo(blk2X, yQ2);
    ctx.moveTo(blk2X + blkW, yQ2);
    ctx.bezierCurveTo(cpX + 4, yQ2, cpX - 2, portY2, bx, portY2);
    ctx.stroke();
    ctx.restore();

    /* Stationary source prefix & suffix blocks */
    var detachFlash = (cyc < 0.14) ? (1 - cyc / 0.14) : 0;
    drawLabeledBlock(blk1X, yQ1 - blkH * 0.5, blkW, blkH, pal.cardBg, pal.blue, blkW >= 42 ? "C₁,₁" : "C₁", pal.blue, 0);
    drawLabeledBlock(blk2X, yQ1 - blkH * 0.5, blkW, blkH, pal.blueSoft, pal.blue, blkW >= 42 ? "C₁,₂" : "C₂", pal.blue, detachFlash);

    drawLabeledBlock(blk1X, yQ2 - blkH * 0.5, blkW, blkH, pal.cardBg, pal.gold, blkW >= 42 ? "C₂,₃" : "C₃", pal.gold, 0);
    drawLabeledBlock(blk2X, yQ2 - blkH * 0.5, blkW, blkH, pal.goldSoft, pal.gold, blkW >= 42 ? "C₂,₄" : "C₄", pal.gold, detachFlash);

    /* Query labels & differential carry tags (>= 13px) */
    ctx.font = "600 13px " + SANS;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.fillStyle = pal.blue;
    ctx.fillText("Query 1 · IV₁", padX, 23);
    ctx.fillStyle = pal.gold;
    ctx.fillText("Query 2 · IV₂", padX, yQ2 - 21);

    ctx.font = "540 13px " + MONO;
    ctx.fillStyle = pal.fgSoft;
    ctx.fillText("+ΔY, +ΔW", padX, yQ1 + 29);
    ctx.fillText("-ΔY, -ΔW", padX, yQ2 + 29);

    /* Detaching physical block clones gliding into the Cross-IV Bridge */
    if (cyc < 0.37) {
      var uG = glideEase;
      var invG = 1 - uG;
      var sX = blk2X + blkW + 13;
      var eX = bx + 16;
      var clone1X = invG * invG * invG * sX + 3 * invG * invG * uG * (cpX + 4) + 3 * invG * uG * uG * (cpX - 2) + uG * uG * uG * eX;
      var clone1Y = invG * invG * invG * yQ1 + 3 * invG * invG * uG * yQ1 + 3 * invG * uG * uG * portY1 + uG * uG * uG * portY1;
      var clone2Y = invG * invG * invG * yQ2 + 3 * invG * invG * uG * yQ2 + 3 * invG * uG * uG * portY2 + uG * uG * uG * portY2;
      var cloneAlpha = smoothstep(0.0, 0.06, cyc) * (1 - smoothstep(0.28, 0.37, cyc));

      ctx.save();
      ctx.globalAlpha = cloneAlpha;
      drawLabeledBlock(clone1X - 13, clone1Y - 10, 26, 20, pal.blueSoft, pal.blue, null, pal.blue, 0.8);
      drawLabeledBlock(clone1X - 13, clone2Y - 10, 26, 20, pal.goldSoft, pal.gold, null, pal.gold, 0.8);
      ctx.restore();
    }

    /* =====================================================================
       CENTER: GF(2^128) CROSS-IV SPLICE BRIDGE
       ===================================================================== */
    if (bw >= 156) {
      drawMathRuns(ctx, [
        { t: "GF(2" },
        { t: "128", sup: true },
        { t: ") Splice Bridge" }
      ], cx, 23, {
        size: 13,
        color: pal.fg,
        weight: "600",
        align: "center",
        maxWidth: Math.max(140, bw + 20),
        minSize: 11.5
      });
    } else {
      ctx.font = "600 " + (w < 430 ? "12px " : "13px ") + SANS;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = pal.fg;
      ctx.fillText(w < 430 ? "Bridge" : "Cross-IV Bridge", cx, 23);
    }

    ctx.fillStyle = pal.cardBg;
    rRect(ctx, bx, by, bw, bh, 8);
    ctx.fill();
    ctx.strokeStyle = hoverZone === 2 ? pal.fg : (spliced ? pal.teal : pal.rose);
    ctx.lineWidth = hoverZone === 2 ? 2.1 : 1.6;
    ctx.stroke();

    /* Input & output port pins on bridge housing */
    ctx.fillStyle = pal.blue;
    ctx.beginPath(); ctx.arc(bx, portY1, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.gold;
    ctx.beginPath(); ctx.arc(bx, portY2, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = spliced ? pal.ok : pal.rose;
    ctx.beginPath(); ctx.arc(bxEnd, yOut, 3.4, 0, Math.PI * 2); ctx.fill();

    var gPad = 12;
    var gw = bw - gPad * 2;
    var resid = 1 - m;
    var converge = spliced ? easeInOutCubic(cancelT) : 0;
    /* Smooth continuous arrival swell -> cancellation envelope (eliminates 1-frame pop!) */
    var bridgeEnv = 0.08 + 0.92 * smoothstep(0.10, 0.28, cyc) * (1 - smoothstep(0.60, 0.78, cyc));

    /* Upper Chamber: ρ-state mix (+ΔY cancels -ΔY -> 0) */
    var gy1 = by + 35;
    ctx.font = "600 13px " + MONO;
    ctx.textAlign = "center";
    ctx.fillStyle = spliced ? pal.ok : pal.rose;
    ctx.fillText(spliced ? "ΔY → 0" : "ΔY ≠ 0", cx, by + 23);

    rRect(ctx, bx + gPad, gy1, gw, 10, 5);
    ctx.fillStyle = pal.ghost;
    ctx.fill();

    /* Opposing differential bars sliding smoothly toward center cancellation */
    var bar1L = spliced
      ? lerp(gw * 0.44, 0, converge) * bridgeEnv
      : gw * (0.28 + 0.10 * Math.sin(now * 3.1));
    var bar1R = spliced
      ? lerp(gw * 0.44, 0, converge) * bridgeEnv
      : gw * (0.31 + 0.09 * Math.cos(now * 2.7));

    if (bar1L > 1.5) {
      rRect(ctx, cx - bar1L, gy1 + 1, bar1L, 8, 3.5);
      ctx.fillStyle = pal.blue;
      ctx.fill();
    }
    if (bar1R > 1.5) {
      rRect(ctx, cx, gy1 + 1, bar1R, 8, 3.5);
      ctx.fillStyle = pal.gold;
      ctx.fill();
    }

    /* Center equilibrium lock node + radial spark ring on ΔY cancellation */
    if (spliced && sparkT > 0 && sparkT < 1) {
      ctx.save();
      ctx.strokeStyle = pal.teal;
      ctx.globalAlpha = (1 - sparkT) * 0.85;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, gy1 + 5, 4 + sparkT * 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = spliced ? pal.ok : pal.rose;
    ctx.beginPath();
    ctx.arc(cx, gy1 + 5, 4.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "520 13px " + SANS;
    ctx.fillStyle = pal.muted;
    ctx.fillText("ρ-state mix", cx, gy1 + 27);

    /* Chamber divider */
    var midDivY = by + bh * 0.51;
    ctx.strokeStyle = pal.rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx + 10, midDivY);
    ctx.lineTo(bxEnd - 10, midDivY);
    ctx.stroke();

    /* Lower Chamber: GF(2^128) Checksum Lock (+ΔW cancels -ΔW -> ΔW = 0) */
    var gy2 = Math.round(midDivY + 33);
    ctx.font = "600 13px " + MONO;
    ctx.fillStyle = spliced ? pal.ok : pal.rose;
    ctx.fillText(spliced ? "ΔW = 0 ✓" : "ΔW ≠ 0 ✕", cx, Math.round(midDivY + 21));

    rRect(ctx, bx + gPad, gy2, gw, 10, 5);
    ctx.fillStyle = pal.ghost;
    ctx.fill();

    if (spliced) {
      var wSpan = lerp(gw * 0.44, 0, converge) * bridgeEnv;
      if (wSpan > 1.5) {
        rRect(ctx, cx - wSpan, gy2 + 1, wSpan, 8, 3.5);
        ctx.fillStyle = pal.teal;
        ctx.fill();
        rRect(ctx, cx, gy2 + 1, wSpan, 8, 3.5);
        ctx.fillStyle = pal.ok;
        ctx.fill();
      }
      /* Emerald checksum lock sparks */
      if (sparkT > 0 && sparkT < 1) {
        ctx.save();
        ctx.strokeStyle = pal.ok;
        ctx.fillStyle = pal.ok;
        ctx.globalAlpha = (1 - sparkT) * 0.92;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(cx, gy2 + 5, 4 + sparkT * 15, 0, Math.PI * 2);
        ctx.stroke();
        for (var spk = 0; spk < 6; spk++) {
          var sa = spk * (Math.PI / 3) + 0.25;
          var sr = 5 + sparkT * 16;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(sa) * sr, gy2 + 5 + Math.sin(sa) * sr, 1.9 * (1 - sparkT * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    } else {
      var jitter = Math.sin(now * 16) * 2.5 * resid;
      var cW = gw * 0.58;
      rRect(ctx, cx - cW * 0.5 + jitter, gy2 + 1, cW, 8, 3.5);
      ctx.fillStyle = pal.rose;
      ctx.fill();
    }

    ctx.fillStyle = spliced ? pal.ok : pal.rose;
    ctx.beginPath();
    ctx.arc(cx, gy2 + 5, 4.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "520 13px " + SANS;
    ctx.fillStyle = pal.muted;
    ctx.fillText("GF checksum", cx, gy2 + 27);

    /* =====================================================================
       RIGHT: LOCKED 4-BLOCK FORGED CIPHERTEXT + VALID TAG #3
       ===================================================================== */
    var xGate = w - 26;
    ctx.font = "600 " + (w < 430 ? "12px " : "13px ") + SANS;
    ctx.textAlign = "right";
    ctx.fillStyle = spliced ? pal.ok : pal.rose;
    ctx.fillText(w < 430 ? (spliced ? "Forged #3" : "Verifier") : (spliced ? "Forged Msg #3" : "Tag Verifier"), w - 16, 23);

    ctx.strokeStyle = spliced ? pal.ok : pal.rose;
    ctx.lineWidth = hoverZone === 3 ? 2.2 : 1.65;
    ctx.beginPath();
    ctx.moveTo(bxEnd, yOut);
    ctx.lineTo(xGate - 12, yOut);
    ctx.stroke();

    /* 4-block Forged Ciphertext + Valid Tag packet ejecting right AFTER ΔY=ΔW=0 lock */
    var outSpan = Math.max(40, xGate - 16 - bxEnd);
    var outActive = cyc >= 0.50 && cyc <= 0.96;
    var outPh = outActive ? clamp((cyc - 0.50) / 0.44, 0, 1) : 0;
    var pSlide = easeInOutCubic(clamp(outPh / 0.72, 0, 1));
    var pktFade = outActive
      ? smoothstep(0.0, 0.10, outPh) * (1 - smoothstep(0.84, 1.0, outPh))
      : 0;
    var miniW = clamp(Math.floor((outSpan - 14) / 4.4), 8, 16);
    var miniGap = 2.5;
    var pktW = miniW * 4 + miniGap * 3;
    var travelMax = Math.max(4, outSpan - pktW - 4);
    var pPos = spliced
      ? bxEnd + 4 + pSlide * travelMax
      : bxEnd + 4 + Math.min(0.66, pSlide) * travelMax - (pSlide > 0.66 ? Math.sin((pSlide - 0.66) * 20) * 3.2 : 0);

    if (outSpan > 42 && pktFade > 0.02) {
      ctx.save();
      ctx.globalAlpha = pktFade;
      if (spliced) {
        drawLabeledBlock(pPos, yOut - 10, miniW, 20, pal.blueSoft, pal.blue, null, pal.blue, 0);
        drawLabeledBlock(pPos + miniW + miniGap, yOut - 10, miniW, 20, pal.tealSoft, pal.teal, null, pal.teal, 0);
        drawLabeledBlock(pPos + (miniW + miniGap) * 2, yOut - 10, miniW, 20, pal.goldSoft, pal.gold, null, pal.gold, 0);
        drawLabeledBlock(pPos + (miniW + miniGap) * 3, yOut - 10, miniW, 20, pal.okSoft, pal.ok, null, pal.ok, 0.7);
      } else {
        drawLabeledBlock(pPos, yOut - 10, miniW, 20, pal.blueSoft, pal.blue, null, pal.blue, 0);
        drawLabeledBlock(pPos + miniW + miniGap + 3, yOut - 10, miniW, 20, pal.goldSoft, pal.rose, null, pal.rose, 0);
        drawLabeledBlock(pPos + (miniW + miniGap) * 2 + 6, yOut - 10, miniW, 20, pal.roseSoft, pal.rose, null, pal.rose, 0.5);
      }
      ctx.restore();
    }

    /* Verifier Gate acceptance / rejection shock ring */
    if (outActive && outPh > 0.66) {
      var gRingT = (outPh - 0.66) / 0.34;
      ctx.save();
      ctx.strokeStyle = spliced ? pal.ok : pal.rose;
      ctx.globalAlpha = (1 - gRingT) * 0.78;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(xGate, yOut, 12 + easeOutCubic(gRingT) * 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = spliced ? pal.okSoft : pal.roseSoft;
    ctx.beginPath();
    ctx.arc(xGate, yOut, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hoverZone === 3 ? pal.fg : (spliced ? pal.ok : pal.rose);
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.font = "650 13.5px " + SANS;
    ctx.textAlign = "center";
    ctx.fillStyle = spliced ? pal.ok : pal.rose;
    ctx.fillText(spliced ? "✓" : "✕", xGate, yOut + 4.5);

    ctx.textAlign = "right";
    ctx.font = "600 13px " + SANS;
    ctx.fillStyle = spliced ? pal.ok : pal.rose;
    ctx.fillText(spliced ? "Tag Valid ✓" : "Tag Reject ✕", w - 16, yOut + 36);

    ctx.font = "540 13px " + MONO;
    ctx.fillStyle = pal.fgSoft;
    ctx.fillText(spliced ? "Prob = 1" : "MAC fail", w - 16, yOut + 55);

    /* Bottom telemetry bar */
    ctx.fillStyle = pal.cardBg;
    ctx.fillRect(0, stageH, w, barH);
    ctx.strokeStyle = pal.rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, stageH);
    ctx.lineTo(w, stageH);
    ctx.stroke();

    ctx.font = "560 13px " + SANS;
    ctx.textAlign = "left";
    if (hoverZone === 1) {
      ctx.fillStyle = pal.blue;
      ctx.fillText(w < 430 ? "2 Enc (IV₁ ≠ IV₂) · 0 Dec" : "2 Encryption queries (IV₁ ≠ IV₂) · 0 Decryption queries", 16, stageH + 22.5);
    } else if (hoverZone === 2) {
      ctx.fillStyle = pal.teal;
      ctx.fillText(w < 430 ? "260-blk bridge cancels ΔY, ΔW" : "260-blk Cross-IV bridge cancels ΔY & ΔW algebraically", 16, stageH + 22.5);
    } else if (hoverZone === 3) {
      ctx.fillStyle = spliced ? pal.ok : pal.rose;
      ctx.fillText(w < 430 ? (spliced ? "4-blk Msg #3 forged (Prob=1)" : "No bridge: ΔW ≠ 0 rejects") : (spliced ? "4-blk forged Msg #3 accepted with Prob = 1" : "Without bridge blocks, checksum ΔW ≠ 0 rejects"), 16, stageH + 22.5);
    } else {
      ctx.fillStyle = pal.fgSoft;
      ctx.fillText("2 Enc · 0 Dec · Nonce-Respecting", 16, stageH + 22.5);
      if (w >= 390) {
        ctx.textAlign = "right";
        ctx.fillStyle = spliced ? pal.ok : pal.rose;
        ctx.fillText(spliced ? "SUPERCOP Verified ✓" : "Checksum Mismatch", w - 16, stageH + 22.5);
      }
    }
  }, function (t) {
    t.mS = { x: 1, v: 0 };
  });

  /* Master ProMotion/60fps dt-Invariant Animation Loop */
  function tick(ts) {
    var now = ts * 0.001;
    if (lastTickNow < 0) lastTickNow = now - 1 / 60;
    frameDt = clamp(now - lastTickNow, 0.001, 0.05);
    lastTickNow = now;
    var pal = getPalette(isDarkTheme());
    for (var i = 0; i < canvasTasks.length; i++) {
      var task = canvasTasks[i];
      if (!task.visible || task.drawerClosed) continue;
      if (resizeTask(task)) task.draw(task, now, pal);
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  /* -----------------------------------------------------------------------
     16. FILTER REFLOW, LTHASH IMPACT, BIBTEX, LEDGERS & WRITEUPS
     ----------------------------------------------------------------------- */
  function syncDrawerCanvasSleep() {
    for (var i = 0; i < canvasTasks.length; i++) {
      var t = canvasTasks[i];
      var acc = t.el.closest && t.el.closest(".kl-pub-acc");
      var sec = t.el.closest && t.el.closest("section");
      var secClosed = !!(sec && sec.classList.contains("is-collapsed"));
      var accClosed = !!(acc && !acc.classList.contains("is-open"));
      if (!accClosed && !secClosed) {
        clearTimeout(t._sleepTimer);
        t.drawerClosed = false;
      } else if (!t.drawerClosed) {
        (function (tk) {
          clearTimeout(tk._sleepTimer);
          tk._sleepTimer = setTimeout(function () {
            var a2 = tk.el.closest && tk.el.closest(".kl-pub-acc");
            var s2 = tk.el.closest && tk.el.closest("section");
            if ((a2 && !a2.classList.contains("is-open")) || (s2 && s2.classList.contains("is-collapsed"))) {
              tk.drawerClosed = true;
            }
          }, 460);
        })(t);
      }
    }
  }

  /* Auto-wrap accordion drawers, section bodies & pub-list for 0fr -> 1fr CSS Grid transitions */
  (function initSmoothGridDrawers() {
    var drawers = document.querySelectorAll(".kl-pub-acc-drawer");
    for (var i = 0; i < drawers.length; i++) {
      var dr = drawers[i];
      if (!dr.querySelector(":scope > .kl-acc-drawer-inner")) {
        var inner = document.createElement("div");
        inner.className = "kl-acc-drawer-inner";
        var pad = document.createElement("div");
        pad.className = "kl-acc-drawer-pad";
        while (dr.firstChild) pad.appendChild(dr.firstChild);
        inner.appendChild(pad);
        dr.appendChild(inner);
      }
    }
    var pList = document.getElementById("pub-list");
    if (pList && !pList.querySelector(":scope > .kl-pub-list-drawer")) {
      var plDr = document.createElement("div");
      plDr.className = "kl-pub-list-drawer";
      var plIn = document.createElement("div");
      plIn.className = "kl-pub-list-inner";
      var rows = pList.querySelectorAll(":scope > .pub-item");
      for (var r = 0; r < rows.length; r++) plIn.appendChild(rows[r]);
      plDr.appendChild(plIn);
      pList.appendChild(plDr);
    }
    var secBodies = document.querySelectorAll(".kl-sec-body");
    for (var s = 0; s < secBodies.length; s++) {
      var sb = secBodies[s];
      if (!sb.querySelector(":scope > .kl-sec-body-inner")) {
        var sbIn = document.createElement("div");
        sbIn.className = "kl-sec-body-inner";
        while (sb.firstChild) sbIn.appendChild(sb.firstChild);
        sb.appendChild(sbIn);
      }
      sb.classList.add("kl-sec-grid");
    }
    /* Immediately sleep canvases inside initially-closed drawers */
    for (var k = 0; k < canvasTasks.length; k++) {
      var tk = canvasTasks[k];
      var ac = tk.el.closest && tk.el.closest(".kl-pub-acc");
      var sc = tk.el.closest && tk.el.closest("section");
      tk.drawerClosed = !!((ac && !ac.classList.contains("is-open")) || (sc && sc.classList.contains("is-collapsed")));
    }
  })();

  function paintOpenCanvasesNow() {
    var now = performance.now() * 0.001;
    var pal = getPalette(isDarkTheme());
    for (var i = 0; i < canvasTasks.length; i++) {
      var task = canvasTasks[i];
      if (task.drawerClosed) continue;
      if (resizeTask(task)) task.draw(task, now, pal);
    }
  }

  function kickCanvases() {
    syncDrawerCanvasSleep();
    paintOpenCanvasesNow();
    window.dispatchEvent(new Event("resize"));
    requestAnimationFrame(function () {
      syncAllLiquidPills(false);
      paintOpenCanvasesNow();
      window.dispatchEvent(new Event("resize"));
    });
    setTimeout(function () {
      syncAllLiquidPills(false);
      paintOpenCanvasesNow();
      window.dispatchEvent(new Event("resize"));
    }, 120);
  }

  paintOpenCanvasesNow();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", paintOpenCanvasesNow);
  }
  window.addEventListener("load", paintOpenCanvasesNow);
  if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === "function") {
    document.fonts.ready.then(paintOpenCanvasesNow);
  }

  var pubShowcase = document.getElementById("pub-showcase");
  var pubList = document.getElementById("pub-list");
  var pubListToggle = document.getElementById("pub-list-toggle");
  var pubListCount = document.getElementById("pub-list-count");
  var pubAccIds = ["pub-tii", "pub-01", "pub-02", "pub-05", "pub-colm"];
  var pubListIds = ["pub-09", "pub-10", "pub-07", "pub-06", "pub-04", "pub-03", "pub-08"];
  var pubTabs = document.querySelectorAll(".pub-tab");
  var pubItems = document.querySelectorAll(".pub-item");
  var pubListExpanded = false;
  var pubTrackState = "all";

  function setSectionCollapsed(id, collapsed) {
    var sec = document.getElementById(id);
    if (!sec) return;
    sec.classList.toggle("is-collapsed", !!collapsed);
    var btn = document.querySelector('[data-sec-toggle="' + id + '"]');
    if (btn) btn.setAttribute("aria-expanded", collapsed ? "false" : "true");
    syncDrawerCanvasSleep();
    if (!collapsed) {
      if (id === "publications" || id === "ai-crypto") kickCanvases();
      else requestAnimationFrame(function () { syncAllLiquidPills(false); });
    }
  }
  window.__klSetSecCollapsed = setSectionCollapsed;

  function setPubAccOpen(id, open, opts) {
    var card = document.getElementById(id);
    if (!card) return;
    var isOpen = !!open;
    if (isOpen && !(opts && opts.allowMultiple)) {
      for (var oi = 0; oi < pubAccIds.length; oi++) {
        var otherId = pubAccIds[oi];
        if (otherId === id) continue;
        var otherCard = document.getElementById(otherId);
        if (otherCard && otherCard.classList.contains("is-open")) {
          setPubAccOpen(otherId, false, { allowMultiple: true });
        }
      }
    }
    card.classList.toggle("is-open", isOpen);
    var row = card.querySelector('[data-acc-toggle="' + id + '"]');
    if (row) row.setAttribute("aria-expanded", isOpen ? "true" : "false");
    var btn = card.querySelector('[data-acc-btn="' + id + '"]');
    if (btn) {
      btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
      var lbl = btn.querySelector(".kl-acc-label");
      if (lbl) lbl.textContent = isOpen ? tr("Hide Demo", "收起演示") : tr("Live Demo", "交互演示");
    }
    syncDrawerCanvasSleep();
    if (isOpen) {
      for (var ci = 0; ci < canvasTasks.length; ci++) {
        if (card.contains(canvasTasks[ci].el)) {
          canvasTasks[ci].visible = true;
          canvasTasks[ci].drawerClosed = false;
        }
      }
      var tabs = card.querySelectorAll(".kl-plate-tabs, .kl-seg-group");
      for (var ti = 0; ti < tabs.length; ti++) syncLiquidGroup(tabs[ti], true);
      kickCanvases();
    }
  }

  function syncPubShowcaseBorders() {
    if (!pubShowcase) return;
    var cards = pubShowcase.querySelectorAll(".kl-pub-acc");
    for (var i = 0; i < cards.length; i++) {
      cards[i].style.borderTop = "";
    }
  }

  function setPubListExpanded(exp, persist) {
    if (!pubList) return;
    var isExp = !!exp;
    if (persist !== false) pubListExpanded = isExp;
    pubList.classList.toggle("is-collapsed", !isExp);
    if (pubListToggle) pubListToggle.setAttribute("aria-expanded", isExp ? "true" : "false");
    syncDrawerCanvasSleep();
    if (isExp) kickCanvases();
  }

  document.addEventListener("click", function (ev) {
    var accBtn = ev.target.closest && ev.target.closest("[data-acc-btn]");
    if (accBtn) {
      ev.stopPropagation();
      var bid = accBtn.getAttribute("data-acc-btn");
      var bcard = document.getElementById(bid);
      if (bcard) setPubAccOpen(bid, !bcard.classList.contains("is-open"));
      return;
    }
    var accRow = ev.target.closest && ev.target.closest("[data-acc-toggle]");
    if (accRow) {
      if (ev.target.closest("a, .kl-cite-btn, .kl-details, [data-rsa-vec]")) return;
      var rid = accRow.getAttribute("data-acc-toggle");
      var rcard = document.getElementById(rid);
      if (rcard) setPubAccOpen(rid, !rcard.classList.contains("is-open"));
    }
  });

  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Enter" && ev.key !== " ") return;
    var t = ev.target;
    if (!t || !t.getAttribute || !t.hasAttribute("data-acc-toggle")) return;
    if (t !== ev.target) return;
    ev.preventDefault();
    var tid = t.getAttribute("data-acc-toggle");
    var tcard = document.getElementById(tid);
    if (tcard) setPubAccOpen(tid, !tcard.classList.contains("is-open"));
  });

  if (pubListToggle) {
    pubListToggle.addEventListener("click", function () {
      setPubListExpanded(pubList && pubList.classList.contains("is-collapsed"), true);
    });
  }

  var secToggleBtns = document.querySelectorAll("[data-sec-toggle]");
  for (var sb = 0; sb < secToggleBtns.length; sb++) {
    secToggleBtns[sb].addEventListener("click", function () {
      var id = this.getAttribute("data-sec-toggle");
      var sec = document.getElementById(id);
      if (sec) setSectionCollapsed(id, !sec.classList.contains("is-collapsed"));
    });
  }
  var secOpenBtns = document.querySelectorAll("[data-sec-open]");
  for (var so = 0; so < secOpenBtns.length; so++) {
    secOpenBtns[so].addEventListener("click", function () {
      setSectionCollapsed(this.getAttribute("data-sec-open"), false);
    });
  }

  function measureClosingHeightAbove(targetEl) {
    if (!targetEl || !pubShowcase) return 0;
    var targetTop = targetEl.getBoundingClientRect().top;
    var accs = pubShowcase.querySelectorAll(".kl-pub-acc.is-open");
    var delta = 0;
    for (var i = 0; i < accs.length; i++) {
      if (accs[i] === targetEl || accs[i].contains(targetEl)) continue;
      if (accs[i].getBoundingClientRect().top < targetTop) {
        var dr = accs[i].querySelector(".kl-pub-acc-drawer");
        if (dr) delta += dr.getBoundingClientRect().height;
      }
    }
    return delta;
  }

  window.__klEnsureVisible = function (sel) {
    if (!sel) return;
    if (sel === "#publications" || sel.indexOf("#pub-") === 0 || sel === "#vis-ai-01" || sel === "#vis-ai-02" || sel.indexOf("#vis-pub-") === 0) {
      setSectionCollapsed("publications", false);
    }
    var bare = sel.charAt(0) === "#" ? sel.slice(1) : sel;
    var targetCard = document.getElementById(bare);
    if (targetCard && targetCard.classList.contains("kl-hidden") && pubTrackState !== "all") {
      var allTab = document.querySelector('.pub-tab[data-track="all"]');
      if (allTab) allTab.click();
    }
    if (pubListIds.indexOf(bare) !== -1) setPubListExpanded(true, true);
    if (pubAccIds.indexOf(bare) !== -1) setPubAccOpen(bare, true);
    if (sel === "#vis-ai-01") setPubAccOpen("pub-tii", true);
    if (sel === "#vis-pub-01") setPubAccOpen("pub-01", true);
    if (sel === "#vis-pub-02") setPubAccOpen("pub-02", true);
    if (sel === "#vis-pub-05") setPubAccOpen("pub-05", true);
    if (sel === "#vis-ai-02") setPubAccOpen("pub-colm", true);
    if (sel === "#ai-crypto" || sel.indexOf("#tech-report") === 0) setSectionCollapsed("ai-crypto", false);
    if (sel === "#competitions") setSectionCollapsed("competitions", false);
    if (sel === "#problem-setting") setSectionCollapsed("problem-setting", false);
    if (sel === "#posts") setSectionCollapsed("posts", false);
  };

  window.__klSetAllFold = function (expandAll) {
    var secs = ["ai-crypto", "competitions", "problem-setting", "publications", "posts"];
    for (var i = 0; i < secs.length; i++) setSectionCollapsed(secs[i], false);
    for (var a = 0; a < pubAccIds.length; a++) {
      setPubAccOpen(pubAccIds[a], expandAll ? true : (a === 0), { allowMultiple: true });
    }
    setPubListExpanded(expandAll, true);
    if (expandAll) {
      syncCompTabs("all");
      renderCompetitions("all", Infinity);
      syncRoleTabs("all");
      roleGrpOpen.lead = true;
      roleGrpOpen.author = true;
      renderAuthoring("all");
      syncPostTabs("all");
      renderPosts("all");
    } else {
      syncCompTabs("top");
      renderCompetitions("top", 5);
      syncRoleTabs("top");
      roleGrpOpen.lead = true;
      roleGrpOpen.author = true;
      renderAuthoring("top");
      syncPostTabs("featured");
      renderPosts("featured");
    }
    kickCanvases();
  };

  document.addEventListener("click", function (ev) {
    var openPub = ev.target.closest && ev.target.closest("[data-open-pub]");
    if (openPub) {
      ev.preventDefault();
      var pid = openPub.getAttribute("data-open-pub");
      var pEl = document.getElementById(pid);
      if (pEl) {
        if (pEl.classList.contains("kl-hidden") && pubTrackState !== "all") {
          var resetTab = document.querySelector('.pub-tab[data-track="all"]');
          if (resetTab) resetTab.click();
        }
        setSectionCollapsed("publications", false);
        var shrinkAbove = pubAccIds.indexOf(pid) !== -1 ? measureClosingHeightAbove(pEl) : 0;
        window.__klEnsureVisible("#" + pid);
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, "", "#" + pid);
        }
        requestAnimationFrame(function () {
          var destY = pEl.getBoundingClientRect().top + window.scrollY - shrinkAbove - 78;
          window.scrollTo({ top: Math.max(0, destY), behavior: "smooth" });
        });
      }
      return;
    }
    var pillar = ev.target.closest && ev.target.closest("[data-pillar-track]");
    if (pillar) {
      var pTrack = pillar.getAttribute("data-pillar-track");
      var matchTab = document.querySelector('.pub-tab[data-track="' + pTrack + '"]');
      if (matchTab) matchTab.click();
    }
    var a = ev.target.closest && ev.target.closest('a[href^="#"]');
    if (!a) return;
    var href = a.getAttribute("href");
    if (href && href.length > 1) {
      var bareHref = href.slice(1);
      var targetEl = document.getElementById(bareHref);
      if (targetEl && pubAccIds.indexOf(bareHref) !== -1) {
        ev.preventDefault();
        if (targetEl.classList.contains("kl-hidden") && pubTrackState !== "all") {
          var allT = document.querySelector('.pub-tab[data-track="all"]');
          if (allT) allT.click();
        }
        setSectionCollapsed("publications", false);
        var deltaH = measureClosingHeightAbove(targetEl);
        window.__klEnsureVisible(href);
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, "", href);
        }
        requestAnimationFrame(function () {
          var y = targetEl.getBoundingClientRect().top + window.scrollY - deltaH - 78;
          window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
        });
        return;
      }
      window.__klEnsureVisible(href);
    }
  });

  for (var pt = 0; pt < pubTabs.length; pt++) {
    pubTabs[pt].addEventListener("click", function () {
      var tr = this.getAttribute("data-track") || "all";
      pubTrackState = tr;
      setSectionCollapsed("publications", false);
      if (pubShowcase) pubShowcase.setAttribute("data-view", tr);
      for (var k = 0; k < pubTabs.length; k++) pubTabs[k].classList.toggle("active", pubTabs[k] === this);
      syncLiquidGroup(this.closest(".kl-seg-group"), false);
      var showVis = 0, listVis = 0, staggerIdx = 0;
      for (var m = 0; m < pubItems.length; m++) {
        var tracks = (pubItems[m].getAttribute("data-tracks") || "").split(/\s+/);
        var show = (tr === "all") || tracks.indexOf(tr) !== -1;
        pubItems[m].classList.toggle("kl-hidden", !show);
        if (show) {
          pubItems[m].classList.remove("kl-row-enter");
          void pubItems[m].offsetWidth;
          pubItems[m].style.setProperty("--row-d", Math.min(staggerIdx, 8) * 22 + "ms");
          pubItems[m].classList.add("kl-row-enter");
          staggerIdx++;
        }
        if (show && pubShowcase && pubShowcase.contains(pubItems[m])) showVis++;
        if (show && pubList && pubList.contains(pubItems[m])) listVis++;
      }
      /* Ensure filtered track always spotlights an active visible interactive demo */
      var firstVisAccId = "";
      var hasVisibleOpenAcc = false;
      for (var ai = 0; ai < pubAccIds.length; ai++) {
        var acEl = document.getElementById(pubAccIds[ai]);
        if (!acEl) continue;
        var acHidden = acEl.classList.contains("kl-hidden") || acEl.classList.contains("kl-folded");
        if (!acHidden && !firstVisAccId) firstVisAccId = pubAccIds[ai];
        if (acEl.classList.contains("is-open")) {
          if (acHidden) {
            setPubAccOpen(pubAccIds[ai], false, { allowMultiple: true });
          } else {
            hasVisibleOpenAcc = true;
          }
        }
      }
      if (!hasVisibleOpenAcc && firstVisAccId) {
        setPubAccOpen(firstVisAccId, true);
      }
      if (pubShowcase) pubShowcase.classList.toggle("kl-hidden", showVis === 0);
      syncPubShowcaseBorders();
      if (tr === "all") setPubListExpanded(pubListExpanded, false);
      else setPubListExpanded(listVis > 0, false);
      if (pubList) pubList.classList.toggle("kl-hidden", listVis === 0);
      if (pubListCount) pubListCount.textContent = isZhLang() ? (listVis + " 篇论文") : (listVis === 1 ? "1 paper" : (listVis + " papers"));
      kickCanvases();
    });
  }

  var ltNotes = [
    { en: "Solana revised Accounts Lattice Hash security considerations in SIMD-0215 (PR #669).", zh: "Solana 在 SIMD-0215（PR #669）中修订了 Accounts Lattice Hash 的安全性评估。" },
    { en: "Commonware updated storage lattice-hash parameterization following two-bit lifting.", zh: "Commonware 依据 2-bit 提升攻击更新了存储格哈希参数配置。" },
    { en: "Mysten Labs evaluated ternary SIS collision margins for authenticated state commitments.", zh: "Mysten Labs 针对认证状态承诺重新评估了三元 SIS 碰撞安全边界。" },
    { en: "Zcash ecosystem reviewed homomorphic lattice-hash parameters against k-tree lifting.", zh: "Zcash 生态针对 k-tree 提升攻击复核了同态格哈希参数。" },
    { en: "Kaspa consensus researchers referenced ternary SIS collision bounds.", zh: "Kaspa 共识研究团队引用了三元 SIS 碰撞复杂度边界。" },
    { en: "Sei Labs published a formal FlatKV security assessment evaluating LtHash16 collision bounds under two-bit lifting.", zh: "Sei Labs 发布了 FlatKV 正式安全评估报告，分析 2-bit 提升攻击下的 LtHash16 碰撞界。" }
  ];
  var ltPills = document.querySelectorAll(".lt-pill");
  var ltNoteEl = document.getElementById("lt-note");
  var ltActiveIdx = 0;
  function renderLtNote() {
    if (ltNoteEl && ltNotes[ltActiveIdx]) {
      ltNoteEl.textContent = isZhLang() ? ltNotes[ltActiveIdx].zh : ltNotes[ltActiveIdx].en;
    }
  }
  for (var lp = 0; lp < ltPills.length; lp++) {
    ltPills[lp].addEventListener("click", function () {
      ltActiveIdx = parseInt(this.getAttribute("data-i"), 10) || 0;
      for (var j = 0; j < ltPills.length; j++) ltPills[j].classList.toggle("active", ltPills[j] === this);
      renderLtNote();
    });
  }
  renderLtNote();

  var bibMap = {
    ptii: "@misc{minimax2026tiimceliece,\n  author = {{MiniMax Cyber Team}},\n  title = {TII McEliece: Primal-Shortened ISD Key Recovery},\n  howpublished = {MiniMax Research Technical Report},\n  year = {2026},\n  url = {https://github.com/MiniMax-AI/Research/tree/main/Cryptography/TII-McEliece}\n}",
    pcolm: "@misc{tang2026colm0,\n  author = {Lili Tang and Hao Jiang and Yansong Feng and Tianyi Li and Guancheng Li},\n  title = {Nonce-Respecting Forgeries on {$\\mathsf{COLM}_0$}},\n  howpublished = {Cryptology ePrint Archive, Paper 2026/3525},\n  year = {2026},\n  url = {https://eprint.iacr.org/2026/3525}\n}",
    p1: "@misc{jiang2026irsfaults,\n  author = {Hao Jiang and Songyu Wu and Jun Song and Jun Xu and Lei Hu},\n  title = {Fault Attacks on Lattice Signatures with Iterative Rejection Sampling},\n  note = {Manuscript, 2026},\n  year = {2026}\n}",
    p2: "@inproceedings{wu2026menthe,\n  author = {Songyu Wu and Binwu Xiang and Jiachen Zhao and Hao Jiang and Yi Deng and Kang Yang and Jiang Zhang and Yu Yu},\n  title = {MentHE: Fully Homomorphic Encryption with Fast Amortized Bootstrapping},\n  booktitle = {Advances in Cryptology -- ASIACRYPT 2026},\n  series = {Lecture Notes in Computer Science},\n  volume = {17326},\n  pages = {3--35},\n  publisher = {Springer},\n  doi = {10.1007/978-3-032-45169-9_1},\n  year = {2026}\n}",
    p4: "@misc{feng2026tokareva,\n  author = {Yansong Feng and Hao Jiang and Guancheng Li and Tianyi Li and Lili Tang},\n  title = {A Counterexample to Tokareva's Conjecture on Sums of Two Bent Functions},\n  eprint = {2610.32239},\n  archivePrefix = {arXiv},\n  primaryClass = {math.CO},\n  year = {2026},\n  url = {https://arxiv.org/abs/2610.32239}\n}",
    p5: "@misc{ding2026lthash,\n  author = {Rui Ding and Xiaorui Gong and Hao Jiang and Lili Tang},\n  title = {Two-Bit Lifting for Ternary SIS: Polynomial-Time Collision Attacks on LtHash},\n  howpublished = {Cryptology ePrint Archive, Paper 2026/2083},\n  year = {2026},\n  url = {https://eprint.iacr.org/2026/2083}\n}",
    p6: "@inproceedings{song2026rsa,\n  author = {Jun Song and Jun Xu and Hao Jiang and Haomeng Xu and Lei Hu},\n  title = {Improving Small Private Exponent Attack on RSA: Making It Faster and More Practical},\n  booktitle = {Information and Communications Security -- 28th International Conference, ICICS 2026},\n  series = {Lecture Notes in Computer Science},\n  volume = {17214},\n  pages = {178--197},\n  publisher = {Springer},\n  doi = {10.1007/978-981-92-6831-3_10},\n  year = {2026}\n}",
    p7: "@misc{wu2026compactfhew,\n  author = {Songyu Wu and Binwu Xiang and Hao Jiang and Yi Deng},\n  title = {High-Throughput Amortized FHEW Bootstrapping with Compact Keys},\n  howpublished = {Cryptology ePrint Archive, Paper 2026/3148},\n  year = {2026},\n  url = {https://eprint.iacr.org/2026/3148}\n}",
    p8: "@incollection{jiang2024rsasurvey,\n  author = {Hao Jiang and Jun Song and Jun Xu},\n  title = {Advances in RSA Cryptanalysis},\n  booktitle = {China Cryptography Development Report 2024},\n  year = {2024}\n}",
    p9: "@misc{wu2026dyadoche,\n  author = {Songyu Wu and Binwu Xiang and Jiachen Zhao and Hao Jiang and Yi Deng and Xiaofeng Chen and Kang Yang and Jiang Zhang},\n  title = {DyadocHE: Amortized FHEW Bootstrapping over Power-of-Two Cyclotomics},\n  howpublished = {Cryptology ePrint Archive, Paper 2026/3321},\n  year = {2026},\n  url = {https://eprint.iacr.org/2026/3321}\n}",
    p10: "@misc{wu2026cospar,\n  author = {Songyu Wu and Binwu Xiang and Hao Jiang and Yi Deng},\n  title = {CoSPAR: Convolutional Amortized FHEW Bootstrapping from Sparse Secrets},\n  howpublished = {Cryptology ePrint Archive, Paper 2026/3317},\n  year = {2026},\n  url = {https://eprint.iacr.org/2026/3317}\n}"
  };

  var toastEl = document.getElementById("kl-toast"), toastTimer = 0;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2200);
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-bib]");
    if (!btn) return;
    var key = btn.getAttribute("data-bib"), label = btn.getAttribute("data-bib-label") || "BibTeX";
    var entry = bibMap[key] || "";
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(entry).then(function () { showToast(tr("Copied BibTeX · ", "已复制 BibTeX · ") + label); }).catch(function () {});
    }
    if (typeof window.__klOpenBib === "function") window.__klOpenBib(label, entry);
    else showToast(tr("BibTeX ready · ", "BibTeX 已就绪 · ") + label);
  });

  /* 17. COMPETITIONS LEDGER (32 VERIFIED BILINGUAL RECORDS) */
  var competitions = [
    { y: "2026", r: "World #4", rZh: "全球第 4", tone: "gold", title: "GCC World 2026 Finals", titleZh: "GCC World 2026 全球总决赛", team: "China Team (Captain)", teamZh: "China Team（中国队队长）", loc: "Dubai, UAE", locZh: "阿联酋迪拜", cat: "ctf", feat: true, top: true, emph: true },
    { y: "2026", r: "Runner-up", rZh: "亚军", tone: "gold", title: "10th QiangWang Cup · Quantum & PQC Track", titleZh: "第十届“强网杯” · 量子与抗量子专项赛", team: "On-site Finals", teamZh: "线下总决赛", loc: "Zhengzhou, China", locZh: "中国郑州", cat: "crypto", feat: true },
    { y: "2026", r: "Runner-up", rZh: "亚军", tone: "teal", title: "2nd Bay Area Cup Cybersecurity Contest · Individual", titleZh: "第二届“湾区杯”网络安全大赛 · 个人组", team: "Individual Track", teamZh: "怕秀到其他人", loc: "Guangzhou, China", locZh: "中国广州", cat: "ctf", feat: true },
    { y: "2026", r: "Runner-up", rZh: "亚军", tone: "teal", title: "4th AliyunCTF 2026 Finals", titleZh: "第四届 AliyunCTF 2026 总决赛", team: "NeSE", teamZh: "NeSE", loc: "Hangzhou, China", locZh: "中国杭州", cat: "ctf", feat: true },
    { y: "2025", r: "World #1", rZh: "全球第 1", tone: "gold", title: "CTFtime 2025 Worldwide Ranking", titleZh: "CTFtime 2025 世界排名", team: "r3kapig", teamZh: "r3kapig", loc: "Global", locZh: "全球", cat: "ctf", feat: true, top: true, emph: true },
    { y: "2025", r: "Champion", rZh: "冠军", tone: "gold", title: "0CTF 2025", titleZh: "0CTF 2025", team: "r3kapig", teamZh: "r3kapig", loc: "Shanghai, China", locZh: "中国上海", cat: "ctf", feat: true, top: true },
    { y: "2025", r: "Champion", rZh: "冠军", tone: "gold", title: "ASIS CTF Finals 2025", titleZh: "ASIS CTF Finals 2025", team: "r3kapig", teamZh: "r3kapig", loc: "Global", locZh: "全球", cat: "ctf", feat: true },
    { y: "2025", r: "Champion", rZh: "冠军", tone: "gold", title: "N1CTF 2025", titleZh: "N1CTF 2025", team: "NeSE", teamZh: "NeSE", loc: "Global", locZh: "全球", cat: "ctf", feat: true },
    { y: "2025", r: "Champion", rZh: "冠军", tone: "gold", title: "3rd JingQi CTF International Finals", titleZh: "第三届“京麒CTF”国际安全挑战赛总决赛", team: "NeSE", teamZh: "NeSE", loc: "Beijing, China", locZh: "中国北京", cat: "ctf", feat: true },
    { y: "2025", r: "Runner-up", rZh: "亚军", tone: "teal", title: "Crypto CTF 2025", titleZh: "Crypto CTF 2025", team: "NeSE", teamZh: "NeSE", loc: "Global", locZh: "全球", cat: "crypto", feat: true },
    { y: "2024", r: "World #4", rZh: "全球第 4", tone: "gold", title: "DEF CON 32 CTF Finals", titleZh: "DEF CON 32 CTF 总决赛", team: "RepokemonedCollections", teamZh: "RepokemonedCollections", loc: "Las Vegas, USA", locZh: "美国拉斯维加斯", cat: "ctf", feat: true, top: true },
    { y: "2024", r: "Champion", rZh: "冠军", tone: "gold", title: "HKCERT CTF 2024 Finals", titleZh: "HKCERT CTF 2024 总决赛", team: "r3kapig", teamZh: "r3kapig", loc: "Hong Kong, China", locZh: "中国香港", cat: "ctf", feat: true },
    { y: "2024", r: "1st Prize", rZh: "一等奖", tone: "gold", title: "9th National Collegiate Crypto Math Challenge Finals", titleZh: "第九届全国高校密码数学挑战赛总决赛", team: "", teamZh: "", loc: "Qingdao, China", locZh: "中国青岛", cat: "crypto", feat: true },
    { y: "2024", r: "Champion", rZh: "冠军", tone: "gold", title: "N1CTF 2024", titleZh: "N1CTF 2024", team: "NeSE", teamZh: "NeSE", loc: "Global", locZh: "全球", cat: "ctf", feat: true },
    { y: "2024", r: "Champion", rZh: "冠军", tone: "gold", title: "RCTF 2024", titleZh: "RCTF 2024", team: "L-team", teamZh: "L-team", loc: "Global", locZh: "全球", cat: "ctf", feat: true },
    { y: "2024", r: "4th Place", rZh: "第 4 名", tone: "blue", title: "Crypto CTF 2024", titleZh: "Crypto CTF 2024", team: "YeYe5", teamZh: "YeYe5", loc: "Global", locZh: "全球", cat: "crypto", feat: false },
    { y: "2023", r: "World #7", rZh: "全球第 7", tone: "blue", title: "DEF CON 31 CTF Finals", titleZh: "DEF CON 31 CTF 总决赛", team: "P1G_BuT_S4D", teamZh: "P1G_BuT_S4D", loc: "Las Vegas, USA", locZh: "美国拉斯维加斯", cat: "ctf", feat: true },
    { y: "2023", r: "World #5", rZh: "全球第 5", tone: "blue", title: "CTFtime 2023 Worldwide Ranking", titleZh: "CTFtime 2023 世界排名", team: "r3kapig", teamZh: "r3kapig", loc: "Global", locZh: "全球", cat: "ctf", feat: false },
    { y: "2023", r: "Runner-up", rZh: "亚军", tone: "gold", title: "QiangWang Cup · Cryptographic Math Track", titleZh: "“强网杯”密码数学专项赛", team: "On-site Finals", teamZh: "线下决赛", loc: "Zhengzhou, China", locZh: "中国郑州", cat: "crypto", feat: true },
    { y: "2023", r: "Champion", rZh: "全国第一", tone: "gold", title: "16th CISCN Innovation & Practice Quals", titleZh: "第十六届全国大学生信息安全竞赛创新实践能力赛初赛", team: "L-team Captain · #1 Team & Individual Nationally", teamZh: "L-team 队长 · 团队与个人全国第一", loc: "Hefei, China", locZh: "中国合肥", cat: "ctf", feat: true, top: true, emph: true },
    { y: "2023", r: "Runner-up", rZh: "亚军", tone: "teal", title: "DiceCTF 2023", titleZh: "DiceCTF 2023", team: "r3kapig", teamZh: "r3kapig", loc: "Global", locZh: "全球", cat: "ctf", feat: true },
    { y: "2023", r: "Runner-up", rZh: "亚军", tone: "teal", title: "Balsn CTF 2023", titleZh: "Balsn CTF 2023", team: "r3kapig", teamZh: "r3kapig", loc: "Global", locZh: "全球", cat: "ctf", feat: false },
    { y: "2023", r: "3rd Place", rZh: "季军", tone: "teal", title: "N1CTF 2023", titleZh: "N1CTF 2023", team: "El3ctronic Alliance", teamZh: "El3ctronic 联队", loc: "Global", locZh: "全球", cat: "ctf", feat: false },
    { y: "2023", r: "Quals Runner-up", rZh: "初赛亚军", tone: "teal", title: "7th QiangWang Cup National Cybersecurity Challenge", titleZh: "第七届“强网杯”全国网络安全挑战赛", team: "L-team", teamZh: "L-team", loc: "Zhengzhou, China", locZh: "中国郑州", cat: "ctf", feat: false },
    { y: "2023", r: "2nd Prize", rZh: "二等奖", tone: "teal", title: "AliyunCTF 2023", titleZh: "AliyunCTF 2023", team: "El3ctronic Alliance", teamZh: "El3ctronic 联队", loc: "Hangzhou, China", locZh: "中国杭州", cat: "ctf", feat: false },
    { y: "2023", r: "Finals #4", rZh: "总决赛第 4", tone: "blue", title: "1st JingQi CTF On-site Finals", titleZh: "首届“京麒CTF”线下总决赛", team: "El3ctronic Alliance", teamZh: "El3ctronic 联队", loc: "Beijing, China", locZh: "中国北京", cat: "ctf", feat: false },
    { y: "2023", r: "4th Place", rZh: "第 4 名", tone: "blue", title: "*CTF (StarCTF) 2023", titleZh: "*CTF (StarCTF) 2023", team: "L-team", teamZh: "L-team", loc: "Global", locZh: "全球", cat: "ctf", feat: false },
    { y: "2023", r: "Finals #4", rZh: "总决赛第 4", tone: "blue", title: "0CTF / TCTF RisingStar CTF 2023", titleZh: "0CTF / TCTF RisingStar CTF 2023", team: "L-team", teamZh: "L-team", loc: "Shanghai, China", locZh: "中国上海", cat: "ctf", feat: false },
    { y: "2022", r: "1st Prize", rZh: "一等奖", tone: "gold", title: "National Cryptography Technology Competition Finals", titleZh: "全国密码技术竞赛总决赛", team: "On-site Finals", teamZh: "线下总决赛", loc: "Wuhan, China", locZh: "中国武汉", cat: "crypto", feat: true },
    { y: "2022", r: "Champion", rZh: "冠军", tone: "gold", title: "West Lake Cyber Security Contest Quals", titleZh: "西湖论剑 · 中国杭州网络安全技能大赛初赛", team: "L-team", teamZh: "L-team", loc: "Hangzhou, China", locZh: "中国杭州", cat: "ctf", feat: true },
    { y: "2022", r: "3rd Prize", rZh: "三等奖", tone: "blue", title: "XCTF Finals & 6th QiangWang Cup", titleZh: "XCTF Final & 第六届“强网杯”", team: "L-team", teamZh: "L-team", loc: "Nanjing & Zhengzhou, China", locZh: "中国南京 & 郑州", cat: "ctf", feat: false },
    { y: "2021", r: "Collegiate 3rd", rZh: "高校组季军", tone: "teal", title: "Tencent TCTF · RisingStar CTF", titleZh: "腾讯 TCTF · RisingStar CTF", team: "L-team", teamZh: "L-team", loc: "Shanghai, China", locZh: "中国上海", cat: "ctf", feat: false }
  ];

  var standingTone = { gold: "is-gold", teal: "is-teal", blue: "is-blue" };
  var compListEl = document.getElementById("comp-list");
  var compMoreWrap = document.getElementById("comp-more-wrap");
  var compLedgerEl = compListEl ? compListEl.closest(".kl-ledger") : null;
  var compLedgerHead = compLedgerEl ? compLedgerEl.querySelector(".kl-ledger-head") : null;
  if (compLedgerEl && compListEl && !compLedgerEl.querySelector(":scope > .kl-comp-drawer")) {
    var compDr = document.createElement("div");
    compDr.className = "kl-comp-drawer";
    var compDrIn = document.createElement("div");
    compDrIn.className = "kl-comp-drawer-inner";
    compLedgerEl.insertBefore(compDr, compMoreWrap || null);
    if (compLedgerHead) compDrIn.appendChild(compLedgerHead);
    compDrIn.appendChild(compListEl);
    compDr.appendChild(compDrIn);
  }
  var compCatState = "top";
  var compLimitState = 5;

  function renderCompetitions(cat, limit) {
    if (!compListEl) return;
    compCatState = cat;
    compLimitState = typeof limit === "number" ? limit : Infinity;
    var podiumOnly = (compLimitState === 0);
    if (compLedgerEl) compLedgerEl.classList.toggle("is-podium-only", podiumOnly);
    var zh = isZhLang();

    if (podiumOnly) {
      if (compMoreWrap) {
        compMoreWrap.innerHTML = '<div class="kl-more-actions">'
          + '<button type="button" class="kl-more-btn is-ghost" data-comp-act="browse">'
          + (zh ? ('展开全部 ' + competitions.length + ' 项竞赛记录 ▾') : ('Browse full ' + competitions.length + '-competition ledger ▾'))
          + '</button></div>';
        compMoreWrap.style.display = "block";
      }
      return;
    }

    var filtered = [];
    for (var i = 0; i < competitions.length; i++) {
      var c = competitions[i];
      if (cat === "top" && !c.top) continue;
      if (cat === "featured" && !c.feat) continue;
      if (cat === "crypto" && c.cat !== "crypto") continue;
      if (cat === "ctf" && c.cat !== "ctf") continue;
      filtered.push(c);
    }
    var visible = filtered.slice(0, compLimitState);
    var html = "", prevY = "";
    for (var k = 0; k < visible.length; k++) {
      var item = visible[k];
      var newYear = (item.y !== prevY);
      prevY = item.y;
      var iRank = zh ? (item.rZh || item.r) : item.r;
      var iTitle = zh ? (item.titleZh || item.title) : item.title;
      var iTeam = zh ? (item.teamZh !== undefined ? item.teamZh : item.team) : item.team;
      var iLoc = zh ? (item.locZh || item.loc) : item.loc;
      html += '<div class="kl-comp-row kl-row-enter' + (newYear ? ' is-year-start' : '') + (item.emph ? ' is-emph' : '') + '" style="--row-d:' + (Math.min(k, 10) * 18) + 'ms">'
        + '<span class="kl-mono kl-comp-year' + (newYear ? '' : ' is-repeat') + '">' + item.y + '</span>'
        + '<span class="kl-standing ' + (standingTone[item.tone] || "is-blue") + '">' + iRank + '</span>'
        + '<div class="kl-comp-main"><span class="kl-comp-title">' + iTitle + '</span>'
        + (iTeam ? '<span class="kl-comp-team">' + iTeam + '</span>' : '') + '</div>'
        + '<span class="kl-comp-loc">' + iLoc + '</span></div>';
    }
    compListEl.innerHTML = html;
    if (compMoreWrap) {
      var btns = "";
      if (cat === "top") {
        btns += '<button type="button" class="kl-more-btn" data-comp-act="featured">' + (zh ? '展开 21 项重点战绩 ▾' : 'Show 21 highlights ▾') + '</button>';
        btns += '<button type="button" class="kl-more-btn is-ghost" data-comp-act="all">' + (zh ? ('展开全部 ' + competitions.length + ' 项记录 ▾') : ('Show all ' + competitions.length + ' records ▾')) + '</button>';
      } else {
        if (cat !== "all") {
          btns += '<button type="button" class="kl-more-btn" data-comp-act="all">' + (zh ? ('展开全部 ' + competitions.length + ' 项记录 ▾') : ('Show all ' + competitions.length + ' records ▾')) + '</button>';
        }
        btns += '<button type="button" class="kl-more-btn is-ghost" data-comp-act="top">' + (zh ? '收起至精选 5 项 ▴' : 'Collapse to top 5 ▴') + '</button>';
      }
      compMoreWrap.innerHTML = '<div class="kl-more-actions">' + btns + '</div>';
      compMoreWrap.style.display = "block";
    }
  }

  var compTabs = document.querySelectorAll(".comp-tab");
  function syncCompTabs(cat) {
    for (var j = 0; j < compTabs.length; j++) compTabs[j].classList.toggle("active", !!cat && compTabs[j].getAttribute("data-cat") === cat);
    if (compTabs[0]) syncLiquidGroup(compTabs[0].closest(".kl-seg-group"), false);
  }
  for (var ct = 0; ct < compTabs.length; ct++) {
    compTabs[ct].addEventListener("click", function () {
      var cat = this.getAttribute("data-cat");
      syncCompTabs(cat);
      if (typeof window.__klSetSecCollapsed === "function") window.__klSetSecCollapsed("competitions", false);
      renderCompetitions(cat, cat === "top" ? 5 : Infinity);
    });
  }
  if (compMoreWrap) {
    compMoreWrap.addEventListener("click", function (ev) {
      var btn = ev.target.closest("[data-comp-act]");
      if (!btn) return;
      var act = btn.getAttribute("data-comp-act");
      if (act === "featured") {
        syncCompTabs("featured");
        renderCompetitions("featured", Infinity);
      } else if (act === "browse" || act === "all") {
        syncCompTabs("all");
        renderCompetitions("all", Infinity);
      } else if (act === "top" || act === "podium" || act === "compact") {
        syncCompTabs("top");
        renderCompetitions("top", 5);
      }
    });
  }
  syncCompTabs("top");
  renderCompetitions("top", 5);

  /* 18. LEADERSHIP, COMMUNITY, PROBLEM-SETTING & EXPERT ROLES LEDGER */
  function gccSvgHtml(sizeCls, px) {
    return '<svg class="kl-logo-img is-tile ' + sizeCls + '" width="' + px + '" height="' + px + '" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#402FFF"/><g fill="#E4FA48" transform="translate(8 17.81) scale(0.2628)"><path d="M86.5588 0H47.647C21.332 0 0 21.332 0 47.647C0 73.9621 21.332 95.2941 47.647 95.2941H86.5588V61.5441H47.647C39.9719 61.5441 33.75 55.3222 33.75 47.647C33.75 39.9719 39.9719 33.75 47.647 33.75H86.5588V0Z"/><path d="M96.0879 12.7061H135C161.315 12.7061 182.647 34.0381 182.647 60.3531C182.647 86.6682 161.315 108 135 108H96.0879V74.2502H135C142.675 74.2502 148.897 68.0282 148.897 60.3531C148.897 52.678 142.675 46.4561 135 46.4561H96.0879V12.7061Z"/></g></svg>';
  }
  function roleLogoHtml(key, size) {
    if (!key) return "";
    var szCls = size === "lg" ? "is-lg" : "is-md";
    var px = size === "lg" ? 26 : 20;
    if (key === "gcc") return gccSvgHtml(szCls, px);
    var ref = document.querySelector('img[data-kl-logo="' + key + '"]');
    var src = ref ? ref.getAttribute("src") : ("/img/logos/" + key + ".png");
    var roundCls = (key === "nese" || key === "xdsec") ? " is-round" : "";
    return '<span class="kl-logo-badge ' + szCls + roundCls + '"><img src="' + src + '" alt="" width="' + px + '" height="' + px + '" /></span>';
  }

  var authoringRoles = [
    { grp: "lead", y: "2026", yZh: "2026", r: "China Team Captain", rZh: "中国队队长", tone: "gold", logo: "gcc", title: "GCC World 2026 · China Team", titleZh: "GCC World 2026 · 中国代表队", note: "World #4", noteZh: "全球第 4", crestMeta: "World #4 · Dubai", crestMetaZh: "全球第 4 · 迪拜", loc: "Dubai, UAE", locZh: "阿联酋迪拜", top: true },
    { grp: "lead", y: "2022–Present", yZh: "2022–至今", r: "Captain", rZh: "现任队长", tone: "gold", logo: "r3kapig", title: "r3kapig", titleZh: "r3kapig", note: "CTFtime 2025 World #1", noteZh: "CTFtime 2025 世界第一", crestMeta: "2022–Present · CTFtime ’25 #1", crestMetaZh: "2022–至今 · CTFtime ’25 全球第 1", loc: "Global", locZh: "全球", top: true },
    { grp: "lead", y: "2024–Present", yZh: "2024–至今", r: "Rotating Captain", rZh: "轮值队长", tone: "teal", logo: "nese", title: "Never Stop Exploiting (NeSE)", titleZh: "Never Stop Exploiting (NeSE)", note: "", noteZh: "", crestMeta: "2024–Present · China", crestMetaZh: "2024–至今 · 中国", loc: "China", locZh: "中国", top: true },
    { grp: "lead", y: "2022–2023", yZh: "2022–2023", r: "Captain & Crypto Lead", rZh: "队长 & 密码负责人", tone: "blue", logo: "lteam", title: "L-team", titleZh: "L-team", note: "Team leadership & cryptography group", noteZh: "战队管理与密码组建设", loc: "Xi&#39;an, China", locZh: "中国西安" },
    { grp: "lead", y: "2022–2023", yZh: "2022–2023", r: "President", rZh: "协会会长", tone: "blue", logo: "xdsec", title: "XDSEC (Xidian InfoSec Association)", titleZh: "XDSEC 西电信息安全协会", note: "Student association leadership", noteZh: "协会管理与建设", loc: "Xi&#39;an, China", locZh: "中国西安" },
    { grp: "author", y: "2024", yZh: "2024", r: "Finals Problem Setter", rZh: "决赛命题专家", tone: "gold", title: "4th WangDing Cup Cybersecurity Competition", titleZh: "第四届“网鼎杯”网络安全大赛", note: "", noteZh: "", loc: "China", locZh: "中国", top: true },
    { grp: "author", y: "2024–2025", yZh: "2024–2025", r: "Problem Setter", rZh: "命题人", tone: "gold", title: "8th & 9th QiangWang Cup National Challenge", titleZh: "第八届、第九届“强网杯”全国网络安全挑战赛", note: "Quals / Finals", noteZh: "初赛 / 决赛", loc: "Zhengzhou, China", locZh: "中国郑州", top: true },
    { grp: "author", y: "2024", yZh: "2024", r: "Author & Judge", rZh: "命题 & 裁判", tone: "teal", title: "XCTF International League Finals", titleZh: "XCTF 国际网络攻防联赛总决赛", note: "", noteZh: "", loc: "Chengdu, China", locZh: "中国成都", top: true },
    { grp: "author", y: "2024–2026", yZh: "2024–2026", r: "Crypto Lead", rZh: "密码负责人", tone: "blue", title: "r3CTF 2024, 2025 & 2026", titleZh: "r3CTF 2024, 2025 & 2026", note: "", noteZh: "", loc: "Global", locZh: "全球", top: true },
    { grp: "author", y: "2023, 2025", yZh: "2023, 2025", r: "Problem Setter", rZh: "命题人", tone: "blue", title: "D^3CTF 2025 & AntCTF × D^3CTF 2023", titleZh: "D^3CTF 2025 & AntCTF × D^3CTF 2023", note: "", noteZh: "", loc: "China", locZh: "中国" },
    { grp: "author", y: "2022", yZh: "2022", r: "Invited Author", rZh: "特邀命题人", tone: "teal", title: "NYU CSAW CTF 2022", titleZh: "NYU CSAW CTF 2022", note: "", noteZh: "", loc: "New York, USA", locZh: "美国纽约" },
    { grp: "author", y: "2023–2025", yZh: "2023–2025", r: "Invited Author", rZh: "特邀命题人", tone: "blue", title: "VNCTF", titleZh: "VNCTF", note: "", noteZh: "", loc: "China", locZh: "中国" },
    { grp: "author", y: "2021–2023", yZh: "2021–2023", r: "Organizer & Lead Author", rZh: "组织 & 主命题", tone: "blue", title: "Xidian University Mini-L CTF", titleZh: "西安电子科技大学 Mini-L CTF", note: "", noteZh: "", loc: "Xi&#39;an, China", locZh: "中国西安" },
    { grp: "author", y: "2021", yZh: "2021", r: "Problem Setter", rZh: "命题人", tone: "blue", title: "National High School Cybersecurity Contest", titleZh: "全国中学生网络安全竞赛", note: "", noteZh: "", loc: "China", locZh: "中国" }
  ];

  var leadCrestsEl = document.getElementById("lead-crests");
  var authEl = document.getElementById("authoring-list");
  var roleMoreWrap = document.getElementById("role-more-wrap");
  var roleCatState = "top";
  var roleGrpOpen = { lead: true, author: true };
  var ROLE_CHEV = '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>';

  function renderAuthoring(rcat) {
    if (!authEl) return;
    roleCatState = rcat;
    var zh = isZhLang();
    var aHtml = "", prevGrp = "", rowK = 0;
    var counts = { lead: 5, author: 9 };

    if (leadCrestsEl) {
      if (rcat === "top") {
        var cHtml = "";
        for (var ci = 0; ci < authoringRoles.length; ci++) {
          var cr = authoringRoles[ci];
          if (!cr.top || cr.grp !== "lead") continue;
          cHtml += '<div class="kl-lead-crest kl-row-enter" data-tone="' + (cr.tone || "gold") + '" style="--row-d:' + (ci * 26) + 'ms">'
            + '<div class="kl-lead-crest-emblem">' + roleLogoHtml(cr.logo, "lg") + '</div>'
            + '<div class="kl-lead-crest-body">'
            + '<span class="kl-lead-crest-role">' + (zh ? (cr.rZh || cr.r) : cr.r) + '</span>'
            + '<h3 class="kl-lead-crest-title">' + (zh ? (cr.titleZh || cr.title) : cr.title) + '</h3>'
            + '<span class="kl-lead-crest-meta">' + (zh ? (cr.crestMetaZh || cr.crestMeta || cr.yZh || cr.y) : (cr.crestMeta || cr.y)) + '</span>'
            + '</div></div>';
        }
        leadCrestsEl.innerHTML = cHtml;
        leadCrestsEl.style.display = "";
      } else {
        leadCrestsEl.innerHTML = "";
        leadCrestsEl.style.display = "none";
      }
    }

    for (var ai = 0; ai < authoringRoles.length; ai++) {
      var a = authoringRoles[ai];
      if (rcat === "top") {
        if (!a.top || (leadCrestsEl && a.grp === "lead")) continue;
      } else if (rcat !== "all" && a.grp !== rcat) {
        continue;
      }
      if (rcat === "all" && a.grp !== prevGrp) {
        prevGrp = a.grp;
        var isOpen = !!roleGrpOpen[a.grp];
        var lbl = a.grp === "lead" ? tr("Leadership & Community", "团队管理与社区建设") : tr("Challenge Authoring & Judging", "赛事命题与裁判");
        aHtml += '<button type="button" class="kl-role-group-row is-toggle' + (isOpen ? '' : ' is-collapsed') + '" data-role-grp="' + a.grp + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '">'
          + '<span>' + lbl + '</span>'
          + '<span class="kl-role-group-meta"><span>' + (isOpen ? tr('Hide ', '收起 ') : tr('Show ', '展开 ')) + counts[a.grp] + '</span>' + ROLE_CHEV + '</span></button>';
      }
      if (rcat === "all" && !roleGrpOpen[a.grp]) continue;
      var lHtml = roleLogoHtml(a.logo, "md");
      var aYear = zh ? (a.yZh || a.y) : a.y;
      var aRole = zh ? (a.rZh || a.r) : a.r;
      var aTitle = zh ? (a.titleZh || a.title) : a.title;
      var aNote = zh ? (a.noteZh !== undefined ? a.noteZh : a.note) : a.note;
      var aLoc = zh ? (a.locZh || a.loc) : a.loc;
      aHtml += '<div class="kl-auth-row kl-row-enter" style="--row-d:' + (Math.min(rowK, 10) * 18) + 'ms">'
        + '<span class="kl-mono kl-comp-year">' + aYear + '</span>'
        + '<span class="kl-standing ' + (standingTone[a.tone] || "is-blue") + '">' + aRole + '</span>'
        + '<div class="kl-comp-main"><span class="kl-comp-title-wrap">' + lHtml + '<span class="kl-comp-title">' + aTitle + '</span></span>'
        + (aNote ? '<span class="kl-comp-team">' + aNote + '</span>' : '') + '</div>'
        + '<span class="kl-comp-loc">' + aLoc + '</span></div>';
      rowK++;
    }
    authEl.innerHTML = aHtml;
    if (roleMoreWrap) {
      var rBtns = "";
      if (rcat === "top") {
        rBtns = '<button type="button" class="kl-more-btn is-ghost" data-role-act="all">' + (zh ? ('展开全部 ' + authoringRoles.length + ' 项经历 ▾') : ('Show all ' + authoringRoles.length + ' roles ▾')) + '</button>';
      } else {
        if (rcat !== "all") {
          rBtns += '<button type="button" class="kl-more-btn" data-role-act="all">' + (zh ? ('展开全部 ' + authoringRoles.length + ' 项经历 ▾') : ('Show all ' + authoringRoles.length + ' roles ▾')) + '</button>';
        }
        rBtns += '<button type="button" class="kl-more-btn is-ghost" data-role-act="top">' + (zh ? '收起至核心职务 ▴' : 'Collapse to key roles ▴') + '</button>';
      }
      roleMoreWrap.innerHTML = '<div class="kl-more-actions">' + rBtns + '</div>';
      roleMoreWrap.style.display = "block";
    }
  }
  if (authEl) {
    authEl.addEventListener("click", function (ev) {
      var hdr = ev.target.closest("[data-role-grp]");
      if (!hdr) return;
      var g = hdr.getAttribute("data-role-grp");
      roleGrpOpen[g] = !roleGrpOpen[g];
      renderAuthoring(roleCatState);
    });
  }
  var roleTabs = document.querySelectorAll(".role-tab");
  function syncRoleTabs(rc) {
    for (var j = 0; j < roleTabs.length; j++) roleTabs[j].classList.toggle("active", !!rc && roleTabs[j].getAttribute("data-rcat") === rc);
    if (roleTabs[0]) syncLiquidGroup(roleTabs[0].closest(".kl-seg-group"), false);
  }
  for (var rt = 0; rt < roleTabs.length; rt++) {
    roleTabs[rt].addEventListener("click", function () {
      var rc = this.getAttribute("data-rcat");
      syncRoleTabs(rc);
      if (typeof window.__klSetSecCollapsed === "function") window.__klSetSecCollapsed("problem-setting", false);
      if (rc === "all") { roleGrpOpen.lead = true; roleGrpOpen.author = true; }
      renderAuthoring(rc);
    });
  }
  if (roleMoreWrap) {
    roleMoreWrap.addEventListener("click", function (ev) {
      var btn = ev.target.closest("[data-role-act]");
      if (!btn) return;
      var act = btn.getAttribute("data-role-act");
      if (act === "all") {
        syncRoleTabs("all");
        roleGrpOpen.lead = true;
        roleGrpOpen.author = true;
        renderAuthoring("all");
      } else {
        syncRoleTabs("top");
        renderAuthoring("top");
      }
    });
  }
  syncRoleTabs("top");
  renderAuthoring("top");

  /* 19. WRITEUPS & TECHNICAL ARCHIVE (BILINGUAL) */
  var posts = [
    { d: "2025-03-19", tag: "RLWE Gadget · 0 Solves", tagZh: "RLWE Gadget · 零解", title: "KalmarCTF 2025 · Laconic (0 solves)", titleZh: "KalmarCTF 2025 · Laconic（零解题解）", url: "/laconic/", cat: "pqc", art: "/img/art/post-pqc.png", feat: true },
    { d: "2025-01-14", tag: "SUCTF 1st Blood", tagZh: "SUCTF 一血", title: "Timing Attacks in CTF (CSIDH & AES)", titleZh: "CTF 中的计时攻击记录（CSIDH & AES）", url: "/Recording%20of%20Timing%20Attack%20in%20CTF/", cat: "pqc", art: "/img/art/post-timing.png", feat: true },
    { d: "2025-01-01", tag: "Annual Review", tagZh: "年度总结", title: "2024 Summary", titleZh: "2024 年度总结", url: "/2024Summary/", cat: "annual", feat: false },
    { d: "2024-11-24", tag: "Legendre PRF · BKZ HNP", tagZh: "Legendre PRF · BKZ HNP", title: "SECCON 2024 · seqr (5 solves)", titleZh: "SECCON 2024 · seqr（5 解题解）", url: "/SECCON2024_seqr_wp/", cat: "pqc", art: "/img/art/post-seqr.png", feat: true },
    { d: "2024-01-02", tag: "Annual Review", tagZh: "年度总结", title: "2023 Annual Summary", titleZh: "2023 年度总结", url: "/2023summary/", cat: "annual", feat: false },
    { d: "2023-09-25", tag: "Frobenius Automorphism", tagZh: "Frobenius 自同构", title: "vsCTF 2023 · FlagHash (4 solves)", titleZh: "vsCTF 2023 · FlagHash（4 解）", url: "/vsctf2023FlagHash/", cat: "pqc", feat: false },
    { d: "2023-09-11", tag: "Lattice & Algebraic", tagZh: "格与代数密码", title: "HITCON CTF 2023 · Crypto Writeups", titleZh: "HITCON CTF 2023 · 密码题解", url: "/HITCON2023Crypto/", cat: "pqc", feat: false },
    { d: "2022-05-09", tag: "Ring-LWE & Coppersmith", tagZh: "Ring-LWE & Coppersmith", title: "Mini-L CTF 2022 · Official Crypto Writeups", titleZh: "Mini-L CTF 2022 · 官方密码题解", url: "/Official_Writeups_of_Crypto_Chals_in_Mini_L_CTF_2022/", cat: "pqc", feat: false },
    { d: "2022-04-11", tag: "ECC & RSA", tagZh: "ECC & RSA", title: "Securinets Quals 2022 · Crypto Writeup", titleZh: "Securinets Quals 2022 · 密码题解", url: "/Securinets2022-wp/", cat: "all", feat: false },
    { d: "2022-03-10", tag: "Coppersmith & Lattice", tagZh: "Coppersmith & 格分析", title: "D^3CTF 2022 · d3equivalent", titleZh: "D^3CTF 2022 · d3equivalent", url: "/D3CTF2022equivalent/", cat: "pqc", feat: false },
    { d: "2022-02-14", tag: "Protocol", tagZh: "密码协议", title: "DefCamp CTF 21-22 · P2DPI", titleZh: "DefCamp CTF 21-22 · P2DPI", url: "/D-CTF2022P2DPI/", cat: "all", feat: false },
    { d: "2022-02-07", tag: "Public-Key", tagZh: "公钥密码", title: "DiceCTF 2022 · Crypto Writeups", titleZh: "DiceCTF 2022 · 密码题解", url: "/DiceCTF_writeups/", cat: "pqc", feat: false },
    { d: "2021-11-01", tag: "CTF Writeup", tagZh: "CTF 题解", title: "Donghua Cup 2021 · Crypto Writeups", titleZh: "东华杯 2021 · 密码题解", url: "/WriteUps_on_crypto_problems_in_%E4%B8%9C%E5%8D%8E%E6%9D%AF_2021/", cat: "all", feat: false },
    { d: "2021-09-01", tag: "Symmetric & Public-Key", tagZh: "对称与公钥密码", title: "WMCTF 2021 · Crypto Writeups", titleZh: "WMCTF 2021 · 密码题解", url: "/WMCTF2021/", cat: "all", feat: false },
    { d: "2021-06-01", tag: "CTF Writeup", tagZh: "CTF 题解", title: "MRCTF 2021 · Crypto Writeups", titleZh: "MRCTF 2021 · 密码题解", url: "/MRCTF2021WP/", cat: "all", feat: false },
    { d: "2021-05-20", tag: "CTF Writeup", tagZh: "CTF 题解", title: "Mini-L CTF 2021 · Crypto Writeups", titleZh: "Mini-L CTF 2021 · 密码题解", url: "/H4n53r-TEAM/", cat: "all", feat: false },
    { d: "2021-05-01", tag: "RSA & Lattice", tagZh: "RSA & 格分析", title: "HFCTF 2021 · Crypto Writeups", titleZh: "HFCTF 2021 · 密码题解", url: "/HFCTF2021Crypto/", cat: "all", feat: false },
    { d: "2021-04-30", tag: "Signature Forgery", tagZh: "签名伪造", title: "HMGCTF 2021 · babyForgery", titleZh: "HMGCTF 2021 · babyForgery", url: "/HMGCTF2021babyForgery/", cat: "all", feat: false }
  ];

  var postsGrid = document.getElementById("posts-grid");
  var postsMoreWrap = document.getElementById("posts-more-wrap");
  var postTabs = document.querySelectorAll(".post-tab");
  var postCatState = "featured";

  function syncPostTabs(pcat) {
    for (var y = 0; y < postTabs.length; y++) postTabs[y].classList.toggle("active", postTabs[y].getAttribute("data-pcat") === pcat);
    if (postTabs[0]) syncLiquidGroup(postTabs[0].closest(".kl-seg-group"), false);
  }

  function renderPosts(pcat) {
    if (!postsGrid) return;
    postCatState = pcat;
    var zh = isZhLang();
    var html = "", visK = 0;
    for (var i = 0; i < posts.length; i++) {
      var p = posts[i];
      if (pcat === "featured" && !p.feat) continue;
      if (pcat === "pqc" && p.cat !== "pqc") continue;
      if (pcat === "annual" && p.cat !== "annual") continue;
      var artSrc = p.art || (p.cat === "pqc" ? "/img/art/post-pqc.png" : (p.cat === "annual" ? "/img/art/post-annual.png" : "/img/art/post-ctf.png"));
      var tagCls = p.cat === "annual" ? "kl-tag-gold" : (p.cat === "pqc" ? "kl-tag-teal" : "kl-tag-blue");
      html += '<a href="' + p.url + '" class="kl-post-card kl-row-enter" data-pcat-tone="' + p.cat + '" style="--row-d:' + (Math.min(visK, 10) * 20) + 'ms">'
        + '<div class="kl-post-art" aria-hidden="true">'
        + '<img src="' + artSrc + '" alt="" width="640" height="400" loading="lazy" decoding="async" />'
        + '</div>'
        + '<div class="kl-post-main">'
        + '<div class="kl-post-meta"><span class="kl-mono kl-post-date">' + p.d + '</span>'
        + '<span class="kl-tag ' + tagCls + '">' + (zh ? (p.tagZh || p.tag) : p.tag) + '</span></div>'
        + '<div class="kl-post-title-row"><h3 class="kl-post-title">' + (zh ? (p.titleZh || p.title) : p.title) + '</h3>'
        + '<span class="kl-post-arrow" aria-hidden="true">→</span></div>'
        + '</div></a>';
      visK++;
    }
    postsGrid.innerHTML = html;
    if (postsMoreWrap) {
      if (pcat === "featured") {
        postsMoreWrap.innerHTML = '<button type="button" class="kl-more-btn is-ghost" data-post-act="all">' + (zh ? ('展开全部 ' + posts.length + ' 篇文章 ▾') : ('Show all ' + posts.length + ' writeups ▾')) + '</button>';
      } else {
        postsMoreWrap.innerHTML = '<button type="button" class="kl-more-btn is-ghost" data-post-act="featured">' + (zh ? '收起至 3 篇精选文章 ▴' : 'Collapse to 3 featured writeups ▴') + '</button>';
      }
    }
  }

  for (var x = 0; x < postTabs.length; x++) {
    postTabs[x].addEventListener("click", function () {
      var pc = this.getAttribute("data-pcat");
      syncPostTabs(pc);
      if (typeof window.__klSetSecCollapsed === "function") window.__klSetSecCollapsed("posts", false);
      renderPosts(pc);
    });
  }
  if (postsMoreWrap) {
    postsMoreWrap.addEventListener("click", function (ev) {
      var btn = ev.target.closest("[data-post-act]");
      if (!btn) return;
      var targetCat = btn.getAttribute("data-post-act") || "featured";
      syncPostTabs(targetCat);
      renderPosts(targetCat);
    });
  }
  renderPosts("featured");

  /* Sync liquid pills on load, resize, and clicks */
  syncAllLiquidPills(true);
  window.addEventListener("load", function () { syncAllLiquidPills(true); });
  window.addEventListener("resize", function () {
    syncAllLiquidPills(true);
    paintOpenCanvasesNow();
  });
  document.addEventListener("click", function (ev) {
    var seg = ev.target && ev.target.closest && ev.target.closest(".kl-seg-group, .kl-plate-tabs");
    if (seg) requestAnimationFrame(function () { syncLiquidGroup(seg, false); });
  });

  var scrollBeam = document.getElementById("kl-scroll-beam");
  window.addEventListener("scroll", function () {
    wakeVisibleCanvases();
    if (!scrollBeam) return;
    var doc = document.documentElement, max = doc.scrollHeight - doc.clientHeight;
    scrollBeam.style.width = clamp(max > 0 ? (window.scrollY / max) * 100 : 0, 0, 100).toFixed(1) + "%";
  }, { passive: true });

  /* -----------------------------------------------------------------------
     20. V9 SHOWPIECE: AMBIENT LATTICE, SPOTLIGHT, CMD+K, BIBTEX & SCROLL-SPY
     ----------------------------------------------------------------------- */
  (function initHeroAmbient() {
    var heroEl = document.getElementById("hero");
    var nodes = [];
    for (var i = 0; i < 36; i++) {
      nodes.push({
        x: ((i * 73 + 19) % 100) / 100,
        y: ((i * 41 + 11) % 100) / 100,
        vx: (((i * 29) % 11) - 5) * 0.00018,
        vy: (((i * 17) % 11) - 5) * 0.00016,
        tone: i % 3
      });
    }
    var ptr = { on: false, w: 0, x: 0.5, y: 0.5, sx: 0.5, sy: 0.5 };
    if (heroEl) {
      heroEl.addEventListener("pointerenter", function () { ptr.on = true; });
      heroEl.addEventListener("pointerleave", function () { ptr.on = false; });
      heroEl.addEventListener("pointermove", function (ev) {
        var r = heroEl.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          ptr.x = clamp((ev.clientX - r.left) / r.width, 0, 1);
          ptr.y = clamp((ev.clientY - r.top) / r.height, 0, 1);
        }
      });
    }

    registerCanvas("hero-ambient-field", function (t, now, pal) {
      var ctx = t.ctx, w = t.w, h = t.h;
      ctx.clearRect(0, 0, w, h);

      /* Smooth cursor engagement & position so background nodes NEVER snap on enter/leave */
      ptr.w = dampVal(ptr.w, ptr.on ? 1 : 0, 4.2);
      ptr.sx = dampVal(ptr.sx, ptr.x, 6.2);
      ptr.sy = dampVal(ptr.sy, ptr.y, 6.2);

      var maxDist = Math.min(138, Math.max(88, w * 0.13));
      var px = ptr.sx * w, py = ptr.sy * h;
      var pts = [];

      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        var ux = ((n.x + now * n.vx * 14) % 1 + 1) % 1;
        var uy = ((n.y + now * n.vy * 14) % 1 + 1) % 1;
        /* Soft boundary wrap fade so wrapping nodes never pop lines */
        var edgeFade = Math.pow(Math.sin(Math.PI * clamp(ux, 0.01, 0.99)) * Math.sin(Math.PI * clamp(uy, 0.01, 0.99)), 0.32);
        var x = ux + ptr.w * (ptr.sx - 0.5) * 0.018 * (n.tone === 0 ? 1 : -0.6);
        var y = uy + ptr.w * (ptr.sy - 0.5) * 0.018 * (n.tone === 1 ? 1 : -0.6);
        pts.push({ x: x * w, y: y * h, tone: n.tone, fade: edgeFade });
      }

      ctx.save();
      ctx.lineWidth = 0.85;
      for (var a = 0; a < pts.length; a++) {
        var pa = pts[a];
        for (var b = a + 1; b < pts.length; b++) {
          var pb = pts[b];
          var d = Math.hypot(pa.x - pb.x, pa.y - pb.y);
          if (d < maxDist) {
            var prox = 1 - d / maxDist;
            var pairFade = Math.min(pa.fade, pb.fade);
            var nearPtr = ptr.w * clamp(1 - Math.hypot((pa.x + pb.x) * 0.5 - px, (pa.y + pb.y) * 0.5 - py) / 210, 0, 1);
            ctx.strokeStyle = nearPtr > 0.25 ? pal.teal : pal.blue;
            ctx.globalAlpha = ((pal.dark ? 0.13 : 0.10) * prox + nearPtr * (pal.dark ? 0.18 : 0.13)) * pairFade;
            ctx.beginPath();
            ctx.moveTo(pa.x, pa.y);
            ctx.lineTo(pb.x, pb.y);
            ctx.stroke();
          }
        }
      }

      for (var k = 0; k < pts.length; k++) {
        var pk = pts[k];
        var near = ptr.w * clamp(1 - Math.hypot(pk.x - px, pk.y - py) / 180, 0, 1);
        var col = pk.tone === 0 ? pal.blue : (pk.tone === 1 ? pal.teal : pal.gold);
        ctx.fillStyle = col;
        ctx.globalAlpha = ((pal.dark ? 0.34 : 0.26) + near * 0.45) * pk.fade;
        ctx.beginPath();
        ctx.arc(pk.x, pk.y, 1.55 + near * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
  })();

  /* Seamless 60fps Damped Venue & Championship Prestige Reel (#hero-prestige-reel) */
  (function initPrestigeReel() {
    var reel = document.getElementById("hero-prestige-reel");
    if (!reel) return;
    var mover = reel.querySelector(".kl-reel-mover");
    var tracks = reel.querySelectorAll(".kl-reel-track");
    if (!mover || tracks.length < 2) return;
    var reduceMq = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduceMq && reduceMq.matches) return;

    var trackW = 0;
    var offset = 0;
    var baseSpeed = 34; /* px/sec calm museum glide */
    var curSpeed = baseSpeed;
    var paused = false;
    var focusPaused = false;
    var lastT = -1;

    function measureTrack() {
      var w = tracks[0].getBoundingClientRect().width;
      if (w > 0) {
        trackW = w;
        if (offset >= trackW) offset = offset % trackW;
      }
    }
    window.__klMeasureReel = measureTrack;
    measureTrack();
    window.addEventListener("load", measureTrack);
    window.addEventListener("resize", measureTrack);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measureTrack).catch(function () {});
    }
    if ("ResizeObserver" in window) {
      var ro = new ResizeObserver(measureTrack);
      ro.observe(tracks[0]);
    }

    reel.addEventListener("pointerenter", function () { paused = true; });
    reel.addEventListener("pointerleave", function () { paused = false; });
    reel.addEventListener("focusin", function () { focusPaused = true; });
    reel.addEventListener("focusout", function () { focusPaused = false; });

    function stepReel(ts) {
      if (reduceMq && reduceMq.matches) {
        mover.style.transform = "";
        return;
      }
      var tSec = ts * 0.001;
      if (lastT < 0) lastT = tSec - 1 / 60;
      var dt = clamp(tSec - lastT, 0.001, 0.05);
      lastT = tSec;

      var targetSpeed = (paused || focusPaused) ? 0 : baseSpeed;
      curSpeed += (targetSpeed - curSpeed) * (1 - Math.exp(-5.6 * dt));

      if (trackW <= 0) measureTrack();
      if (trackW > 0 && curSpeed > 0.05) {
        offset += curSpeed * dt;
        if (offset >= trackW) offset -= trackW;
        mover.style.transform = "translate3d(" + (-offset).toFixed(2) + "px, 0, 0)";
      }
      requestAnimationFrame(stepReel);
    }
    requestAnimationFrame(stepReel);
  })();

  /* Cursor-tracked museum glass sheen across exhibition cards */
  document.addEventListener("pointermove", function (ev) {
    var card = ev.target && ev.target.closest && ev.target.closest(".kl-ed-card, .kl-bento-hero, .kl-bento-half, .kl-post-card, .kl-curiosity-banner");
    if (!card) return;
    var r = card.getBoundingClientRect();
    card.style.setProperty("--mx", (ev.clientX - r.left).toFixed(1) + "px");
    card.style.setProperty("--my", (ev.clientY - r.top).toFixed(1) + "px");
  }, { passive: true });

  /* Click-to-copy email toast (keeps mailto: link intact) */
  var emailLink = document.querySelector(".kl-mast-email");
  if (emailLink) {
    emailLink.addEventListener("click", function () {
      var addr = "deebato511@gmail.com";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(addr).then(function () { showToast(tr("Copied email · ", "已复制邮箱 · ") + addr); }).catch(function () {});
      }
    });
  }

  /* Glassmorphic BibTeX Preview Modal */
  var bibBackdrop = document.createElement("div");
  bibBackdrop.id = "kl-bib-modal";
  bibBackdrop.className = "kl-modal-backdrop";
  bibBackdrop.setAttribute("aria-hidden", "true");
  bibBackdrop.innerHTML =
    '<div class="kl-modal-panel" role="dialog" aria-modal="true" aria-labelledby="kl-bib-title">'
    + '<div class="kl-bib-head"><span id="kl-bib-title" class="kl-bib-title">BibTeX</span>'
    + '<button type="button" class="kl-cmd-kbd" id="kl-bib-close" style="cursor:pointer">Esc</button></div>'
    + '<pre id="kl-bib-pre" class="kl-bib-pre"></pre>'
    + '<div class="kl-bib-foot"><span id="kl-bib-note">' + tr("Auto-copied to clipboard on open", "打开时已自动复制到剪贴板") + '</span>'
    + '<button type="button" id="kl-bib-copy" class="kl-bib-copy-btn">' + tr("Copy BibTeX", "复制 BibTeX") + '</button></div></div>';
  document.body.appendChild(bibBackdrop);

  var activeBibText = "";
  function closeBibModal() {
    bibBackdrop.classList.remove("is-open");
    bibBackdrop.setAttribute("aria-hidden", "true");
  }
  window.__klOpenBib = function (label, entry) {
    activeBibText = entry || "";
    var tEl = document.getElementById("kl-bib-title");
    var pEl = document.getElementById("kl-bib-pre");
    var nEl = document.getElementById("kl-bib-note");
    var cEl = document.getElementById("kl-bib-copy");
    if (tEl) tEl.textContent = "BibTeX · " + label;
    if (pEl) pEl.textContent = activeBibText;
    if (nEl) nEl.textContent = tr("Auto-copied to clipboard on open", "打开时已自动复制到剪贴板");
    if (cEl) cEl.textContent = tr("Copy BibTeX", "复制 BibTeX");
    bibBackdrop.classList.add("is-open");
    bibBackdrop.setAttribute("aria-hidden", "false");
  };
  bibBackdrop.addEventListener("click", function (ev) {
    if (ev.target === bibBackdrop) closeBibModal();
  });
  var bibCloseBtn = document.getElementById("kl-bib-close");
  if (bibCloseBtn) bibCloseBtn.addEventListener("click", closeBibModal);
  var bibCopyBtn = document.getElementById("kl-bib-copy");
  if (bibCopyBtn) {
    bibCopyBtn.addEventListener("click", function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(activeBibText).then(function () { showToast(tr("Copied BibTeX!", "已复制 BibTeX！")); }).catch(function () {});
      }
      closeBibModal();
    });
  }

  /* Glassmorphic Command Palette (Cmd+K / Ctrl+K) */
  var cmdBackdrop = document.createElement("div");
  cmdBackdrop.id = "kl-cmdk";
  cmdBackdrop.className = "kl-modal-backdrop";
  cmdBackdrop.setAttribute("aria-hidden", "true");
  cmdBackdrop.innerHTML =
    '<div class="kl-modal-panel" role="dialog" aria-modal="true" aria-label="Quick command palette">'
    + '<div class="kl-cmd-head">'
    + '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color:var(--kl-muted);flex-shrink:0"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>'
    + '<input type="text" id="kl-cmd-input" class="kl-cmd-input" placeholder="' + tr("Jump to figure, switch mode, toggle theme or language...", "跳转图表、切换演示模式、主题或中英文...") + '" autocomplete="off" />'
    + '<button type="button" class="kl-cmd-kbd" id="kl-cmd-close" style="cursor:pointer">Esc</button>'
    + '</div>'
    + '<div id="kl-cmd-list" class="kl-cmd-list"></div>'
    + '</div>';
  document.body.appendChild(cmdBackdrop);

  function jumpToSel(sel) {
    var el = document.querySelector(sel);
    var bare = sel && sel.charAt(0) === "#" ? sel.slice(1) : sel;
    var deltaH = (el && pubAccIds.indexOf(bare) !== -1) ? measureClosingHeightAbove(el) : 0;
    if (typeof window.__klEnsureVisible === "function") window.__klEnsureVisible(sel);
    if (!el) return;
    requestAnimationFrame(function () {
      var y = el.getBoundingClientRect().top + window.scrollY - deltaH - 76;
      window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
    });
  }

  function setAllSimModes(val) {
    var keys = ["a1", "p1", "p2", "p5", "a2"];
    for (var i = 0; i < keys.length; i++) {
      visModes[keys[i]] = val;
      visPinnedUntil[keys[i]] = performance.now() * 0.001 + 20;
      syncSwitchUI(keys[i], val);
    }
    showToast(val === 1 ? tr("All simulations → Optimized / Attack", "全部演示已切换 → 攻击 / 优化模式") : tr("All simulations → Baseline", "全部演示已切换 → 基准模式"));
  }

  var cmdItems = [
    { label: "Switch Language: English / 中文", labelZh: "切换界面语言：English / 中文", meta: "Language", metaZh: "语言", run: function () {
      if (window.__klI18n) window.__klI18n.toggle();
    } },
    { label: "Expand All Sections & Interactive Demos", labelZh: "展开全部板块与交互演示", meta: "Full View", metaZh: "完整视图", run: function () {
      if (typeof window.__klSetAllFold === "function") window.__klSetAllFold(true);
      showToast(tr("Expanded all sections & demos", "已展开全部板块与演示"));
    } },
    { label: "Collapse to Compact View", labelZh: "收起至精简视图", meta: "Overview", metaZh: "精简总览", run: function () {
      if (typeof window.__klSetAllFold === "function") window.__klSetAllFold(false);
      showToast(tr("Collapsed to compact view", "已收起至精简视图"));
    } },
    { label: "Switch All 5 Demos: Attack / Optimized", labelZh: "切换全部 5 组演示：攻击 / 优化态", meta: "5 Canvases", metaZh: "5 组动画", run: function () { setAllSimModes(1); } },
    { label: "Switch All 5 Demos: Baseline", labelZh: "切换全部 5 组演示：基准对照态", meta: "Compare", metaZh: "对照模式", run: function () { setAllSimModes(0); } },
    { label: "Open Interactive Crypto Playground (Something)", labelZh: "打开密码学直觉小实验室 (Something)", meta: "3 Toys", metaZh: "3 件装置", run: function () { window.location.href = "/something/"; } },
    { label: "Toggle Light / Dark Theme", labelZh: "切换浅色 / 深色主题", meta: "Theme", metaZh: "主题", run: function () {
      var tb = document.getElementById("kl-theme-toggle");
      if (tb) tb.click();
      else {
        var cur = document.body.getAttribute("data-current-color-scheme") === "dark" ? "light" : "dark";
        document.body.setAttribute("data-color-scheme", cur);
        document.body.setAttribute("data-current-color-scheme", cur);
      }
    } },
    { label: "AI × Crypto & Post-Training", labelZh: "AI × 密码学与模型后训练", meta: "Section 01", metaZh: "第 01 节", run: function () { jumpToSel("#ai-crypto"); } },
    { label: "Tech Report · Practical Cryptanalysis (MiniMax)", labelZh: "技术报告 · MiniMax 实战密码分析", meta: "Report", metaZh: "报告", run: function () { jumpToSel("#tech-report-colm"); } },
    { label: "Tech Report · MiniMax-M4", labelZh: "技术报告 · MiniMax-M4", meta: "arXiv:2612.11484", metaZh: "arXiv:2612.11484", run: function () { jumpToSel("#tech-report-m4"); } },
    { label: "Competitions (32 Records)", labelZh: "竞赛荣誉（32 项记录）", meta: "Section 02", metaZh: "第 02 节", run: function () { jumpToSel("#competitions"); } },
    { label: "Expert Roles", labelZh: "职务与命题", meta: "Section 03", metaZh: "第 03 节", run: function () { jumpToSel("#problem-setting"); } },
    { label: "Publications (12 Papers)", labelZh: "论文与成果（12 篇）", meta: "Section 04", metaZh: "第 04 节", run: function () { jumpToSel("#publications"); } },
    { label: "01 · Fig. 1 · TII McEliece Key Recovery", labelZh: "01 · Fig. 1 · TII McEliece 私钥恢复", meta: "43,400× · 94 Keys", metaZh: "43,400× · 94 私钥", run: function () { jumpToSel("#pub-tii"); } },
    { label: "01 · TII McEliece · Jump to TII-250 (Route A 1st)", labelZh: "01 · TII McEliece · 跳转 TII-250（Route A 首破）", meta: "6.59×", metaZh: "6.59×", run: function () {
      jumpToSel("#pub-tii");
      var jb = document.querySelector('.wafer-jump[data-die="93"]');
      if (jb) jb.click();
    } },
    { label: "01 · TII McEliece · Jump to TII-253 (Route A)", labelZh: "01 · TII McEliece · 跳转 TII-253（Route A）", meta: "43,400×", metaZh: "43,400×", run: function () {
      jumpToSel("#pub-tii");
      var jb = document.querySelector('.wafer-jump[data-die="38"]');
      if (jb) jb.click();
    } },
    { label: "01 · TII McEliece · Jump to TII-172 (Route B 1st)", labelZh: "01 · TII McEliece · 跳转 TII-172（Route B 首破）", meta: "HOVER", metaZh: "HOVER", run: function () {
      jumpToSel("#pub-tii");
      var jb = document.querySelector('.wafer-jump[data-die="66"]');
      if (jb) jb.click();
    } },
    { label: "02 · Fig. 2 · IRS Lattice Signature Fault Attacks", labelZh: "02 · Fig. 2 · 格签名迭代拒绝采样故障攻击", meta: "1st Author", metaZh: "第一作者", run: function () { jumpToSel("#pub-01"); } },
    { label: "03 · Fig. 3 · MentHE Amortized Bootstrapping", labelZh: "03 · Fig. 3 · MentHE 摊销自举加速", meta: "ASIACRYPT 26", metaZh: "ASIACRYPT 26", run: function () { jumpToSel("#pub-02"); } },
    { label: "04 · Fig. 4 · LtHash Two-Bit Lifting Attack", labelZh: "04 · Fig. 4 · LtHash 2-Bit 提升碰撞攻击", meta: "Solana SIMD-0215", metaZh: "Solana SIMD-0215", run: function () { jumpToSel("#pub-05"); } },
    { label: "05 · Fig. 5 · Nonce-Respecting Forgeries on COLM-0", labelZh: "05 · Fig. 5 · COLM₀ 跨 IV 密文块拼接伪造", meta: "ePrint 26/3525", metaZh: "ePrint 26/3525", run: function () { jumpToSel("#pub-colm"); } },
    { label: "06 · DyadocHE: Power-of-Two Amortized FHEW", labelZh: "06 · DyadocHE：2 次幂分圆环摊销自举", meta: "ePrint 26/3321", metaZh: "ePrint 26/3321", run: function () { jumpToSel("#pub-09"); } },
    { label: "07 · CoSPAR: Sparse-Secret Amortized FHEW", labelZh: "07 · CoSPAR：稀疏私钥卷积摊销自举", meta: "ePrint 26/3317", metaZh: "ePrint 26/3317", run: function () { jumpToSel("#pub-10"); } },
    { label: "08 · Compact-Key GPU FHEW (RTX 5090)", labelZh: "08 · 紧凑密钥高吞吐 GPU FHEW 自举", meta: "ePrint 26/3148", metaZh: "ePrint 26/3148", run: function () { jumpToSel("#pub-07"); } },
    { label: "09 · Small Private Exponent RSA", labelZh: "09 · 小私钥指数 RSA 格攻击改进", meta: "ICICS 2026", metaZh: "ICICS 2026", run: function () { jumpToSel("#pub-06"); } },
    { label: "10 · Tokareva Bent Sum Counterexample", labelZh: "10 · Tokareva Bent 函数猜想反例", meta: "Lean 4 · MathWorld", metaZh: "Lean 4 · MathWorld", run: function () { jumpToSel("#pub-04"); } },
    { label: "11 · Ongoing Work on Lattice Cryptanalysis (LWE)", labelZh: "11 · 带提示信息的 LWE 格密码分析", meta: "1st Author", metaZh: "第一作者", run: function () { jumpToSel("#pub-03"); } },
    { label: "12 · Advances in RSA Cryptanalysis (Survey)", labelZh: "12 · RSA 算法分析进展", meta: "1st Author · Survey", metaZh: "第一作者 · 综述", run: function () { jumpToSel("#pub-08"); } },
    { label: "Playground & Selected Writeups", labelZh: "实验场与精选文章", meta: "Section 05", metaZh: "第 05 节", run: function () { jumpToSel("#posts"); } },
    { label: "Copy Email: deebato511@gmail.com", labelZh: "复制邮箱：deebato511@gmail.com", meta: "Contact", metaZh: "联系", run: function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText("deebato511@gmail.com").then(function () { showToast(tr("Copied email · deebato511@gmail.com", "已复制邮箱 · deebato511@gmail.com")); }).catch(function () {});
      }
    } }
  ];

  var cmdInput = document.getElementById("kl-cmd-input");
  var cmdList = document.getElementById("kl-cmd-list");
  var cmdFiltered = [], cmdSelIdx = 0;

  function renderCmdList() {
    if (!cmdList) return;
    var q = (cmdInput && cmdInput.value || "").trim().toLowerCase();
    var zh = isZhLang();
    cmdFiltered = [];
    for (var i = 0; i < cmdItems.length; i++) {
      var it = cmdItems[i];
      var lbl = zh ? (it.labelZh || it.label) : it.label;
      var mt = zh ? (it.metaZh || it.meta) : it.meta;
      if (!q || lbl.toLowerCase().indexOf(q) !== -1 || mt.toLowerCase().indexOf(q) !== -1 || it.label.toLowerCase().indexOf(q) !== -1) {
        cmdFiltered.push({ lbl: lbl, mt: mt, run: it.run });
      }
    }
    if (cmdSelIdx >= cmdFiltered.length) cmdSelIdx = 0;
    var html = "";
    for (var j = 0; j < cmdFiltered.length; j++) {
      html += '<button type="button" class="kl-cmd-item' + (j === cmdSelIdx ? " is-selected" : "") + '" data-cmd-i="' + j + '">'
        + '<span>' + cmdFiltered[j].lbl + '</span>'
        + '<span class="kl-cmd-meta">' + cmdFiltered[j].mt + '</span></button>';
    }
    if (!cmdFiltered.length) html = '<div style="padding:14px 12px;color:var(--kl-muted);font-size:13.5px">' + tr("No matching commands", "未找到匹配命令") + '</div>';
    cmdList.innerHTML = html;
  }

  function syncDynamicLanguageUI() {
    renderCompetitions(compCatState, compLimitState);
    renderAuthoring(roleCatState);
    renderPosts(postCatState);
    renderLtNote();
    for (var ai = 0; ai < pubAccIds.length; ai++) {
      var ac = document.getElementById(pubAccIds[ai]);
      if (!ac) continue;
      var isOp = ac.classList.contains("is-open");
      var lbl = ac.querySelector('[data-acc-btn="' + pubAccIds[ai] + '"] .kl-acc-label');
      if (lbl) lbl.textContent = isOp ? tr("Hide Demo", "收起演示") : tr("Live Demo", "交互演示");
    }
    if (pubListCount) {
      var visN = 0;
      for (var pi = 0; pi < pubListIds.length; pi++) {
        var pel = document.getElementById(pubListIds[pi]);
        if (pel && !pel.classList.contains("kl-hidden")) visN++;
      }
      pubListCount.textContent = isZhLang() ? (visN + " 篇论文") : (visN === 1 ? "1 paper" : (visN + " papers"));
    }
    if (cmdInput) {
      cmdInput.setAttribute("placeholder", tr("Jump to figure, switch mode, toggle theme or language...", "跳转图表、切换演示模式、主题或中英文..."));
    }
    if (cmdBackdrop.classList.contains("is-open")) renderCmdList();
    requestAnimationFrame(function () {
      syncAllLiquidPills(false);
      if (typeof window.__klMeasureReel === "function") window.__klMeasureReel();
    });
  }
  syncDynamicLanguageUI();
  window.addEventListener("kl-lang-change", syncDynamicLanguageUI);

  function openCmdk() {
    cmdBackdrop.classList.add("is-open");
    cmdBackdrop.setAttribute("aria-hidden", "false");
    if (cmdInput) {
      cmdInput.value = "";
      cmdSelIdx = 0;
      renderCmdList();
      setTimeout(function () { cmdInput.focus(); }, 20);
    }
  }
  function closeCmdk() {
    cmdBackdrop.classList.remove("is-open");
    cmdBackdrop.setAttribute("aria-hidden", "true");
  }
  window.__klOpenCmdk = openCmdk;

  if (cmdInput) {
    cmdInput.addEventListener("input", function () { cmdSelIdx = 0; renderCmdList(); });
    cmdInput.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowDown") { ev.preventDefault(); cmdSelIdx = Math.min(cmdFiltered.length - 1, cmdSelIdx + 1); renderCmdList(); }
      else if (ev.key === "ArrowUp") { ev.preventDefault(); cmdSelIdx = Math.max(0, cmdSelIdx - 1); renderCmdList(); }
      else if (ev.key === "Enter" && cmdFiltered[cmdSelIdx]) {
        ev.preventDefault();
        var fn = cmdFiltered[cmdSelIdx].run;
        closeCmdk();
        fn();
      }
    });
  }
  if (cmdList) {
    cmdList.addEventListener("click", function (ev) {
      var btn = ev.target.closest("[data-cmd-i]");
      if (!btn) return;
      var idx = parseInt(btn.getAttribute("data-cmd-i"), 10);
      if (cmdFiltered[idx]) {
        var fn = cmdFiltered[idx].run;
        closeCmdk();
        fn();
      }
    });
  }
  cmdBackdrop.addEventListener("click", function (ev) {
    if (ev.target === cmdBackdrop) closeCmdk();
  });
  var cmdCloseBtn = document.getElementById("kl-cmd-close");
  if (cmdCloseBtn) cmdCloseBtn.addEventListener("click", closeCmdk);

  document.addEventListener("click", function (ev) {
    if (ev.target.closest && ev.target.closest("[data-open-cmdk]")) openCmdk();
  });
  document.addEventListener("keydown", function (ev) {
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "k") {
      ev.preventDefault();
      if (cmdBackdrop.classList.contains("is-open")) closeCmdk();
      else { closeBibModal(); openCmdk(); }
    } else if (ev.key === "Escape") {
      closeCmdk();
      closeBibModal();
    }
  });

  /* Scroll-spy active section link on .kl-top-nav */
  var spyLinks = document.querySelectorAll('.kl-top-nav a[href^="#"]');
  if (spyLinks.length > 0) {
    var spyIds = [];
    for (var sl = 0; sl < spyLinks.length; sl++) {
      var targetId = spyLinks[sl].getAttribute("href").slice(1);
      if (document.getElementById(targetId)) spyIds.push({ id: targetId, el: spyLinks[sl] });
    }
    var updateSpy = function () {
      var y = window.scrollY + 130;
      var active = "";
      for (var si = 0; si < spyIds.length; si++) {
        var sec = document.getElementById(spyIds[si].id);
        if (sec && sec.getBoundingClientRect().top + window.scrollY <= y) active = spyIds[si].id;
      }
      for (var sj = 0; sj < spyIds.length; sj++) {
        spyIds[sj].el.classList.toggle("is-active", spyIds[sj].id === active);
      }
    };
    window.addEventListener("scroll", updateSpy, { passive: true });
    updateSpy();
  }

  /* Gentle staggered IntersectionObserver reveal for cards & sections */
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var revTargets = document.querySelectorAll(".kl-ed-card, .kl-bento-hero, .kl-bento-half, .kl-podium-strip, .kl-ledger");
    var revObs = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          entries[i].target.classList.add("is-in");
          revObs.unobserve(entries[i].target);
        }
      }
    }, { threshold: 0.04, rootMargin: "40px 0px" });
    for (var ri = 0; ri < revTargets.length; ri++) {
      var rect = revTargets[ri].getBoundingClientRect();
      revTargets[ri].classList.add("kl-reveal");
      if (rect.top < Math.max(window.innerHeight * 1.35, 1300) || revTargets[ri].id === "pub-showcase") {
        revTargets[ri].classList.add("is-in");
      } else {
        revObs.observe(revTargets[ri]);
      }
    }
    /* Safety net so nothing remains hidden after fast scroll jumps */
    window.addEventListener("scroll", function () {
      for (var k = 0; k < revTargets.length; k++) {
        var rr = revTargets[k].getBoundingClientRect();
        if (rr.top < window.innerHeight + 60) revTargets[k].classList.add("is-in");
      }
    }, { passive: true });
  }

  /* KaTeX initialization (works for deferred CDN & future blog post $...$ formulas) */
  renderAllMath();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderAllMath);
  }
  window.addEventListener("load", renderAllMath);
  if (!hasKaTeX()) {
    var kxTries = 0;
    var kxTimer = window.setInterval(function () {
      kxTries++;
      if (hasKaTeX()) {
        renderAllMath();
        window.clearInterval(kxTimer);
      } else if (kxTries >= 40) {
        window.clearInterval(kxTimer);
      }
    }, 150);
  }
})();

