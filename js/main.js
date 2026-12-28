(() => {
    "use strict";

    var bodyEl = document.body;
    var navEl = document.getElementById("theme-nav");

    /* ---------------------------------------------------------------------
       0. GLOBAL BILINGUAL (EN / ZH) ENGINE — PERSISTED + URL PARAM OVERRIDE
       --------------------------------------------------------------------- */
    const Cookies = new class {
        get(key, fallback) {
            const temp = document.cookie.split("; ").find((row) => row.startsWith(key + "="));
            return temp ? temp.split("=")[1] : fallback;
        }
        set(key, value) {
            var root = (bodyEl && bodyEl.getAttribute("data-config-root")) || "/";
            document.cookie = key + "=" + value + "; path=" + root + "; max-age=31536000";
        }
    };

    function normalizeLang(v) {
        if (!v) return "";
        var s = String(v).trim().toLowerCase();
        if (s === "zh" || s === "zh-cn" || s === "zh-hans" || s === "cn") return "zh";
        if (s === "en" || s === "en-us" || s === "en-gb") return "en";
        return "";
    }

    function detectInitialLang() {
        try {
            var params = new URLSearchParams(window.location.search || "");
            var fromUrl = normalizeLang(params.get("lang"));
            if (fromUrl) {
                try { localStorage.setItem("kl-site-lang", fromUrl); } catch (_) {}
                Cookies.set("site-lang", fromUrl);
                return fromUrl;
            }
        } catch (_) {}
        try {
            var fromLs = normalizeLang(localStorage.getItem("kl-site-lang"));
            if (fromLs) return fromLs;
        } catch (_) {}
        var fromCookie = normalizeLang(Cookies.get("site-lang", ""));
        if (fromCookie) return fromCookie;
        var fromAttr = normalizeLang(document.documentElement.getAttribute("data-lang"));
        if (fromAttr) return fromAttr;
        return "en";
    }

    var currentLang = detectInitialLang();
    var navLangBtn = null;
    var navCmdBtn = null;
    var navThemeBtn = null;
    var postStatsData = null;

    var NAV_ZH = {
        "/": "首页",
        "/archives": "归档",
        "/friends": "友链",
        "/about": "关于",
        "/tags": "标签",
        "/categories": "分类",
        "/something": "实验室",
        "/search": "搜索"
    };

    var FOOTER_LINK_ZH = {
        "/": "首页",
        "/archives": "归档",
        "/tags": "标签",
        "/categories": "分类",
        "/search": "搜索",
        "/friends": "友链",
        "/something": "实验室",
        "/about": "关于",
        "mailto:deebato511@gmail.com": "邮箱"
    };

    function normHrefPath(href) {
        if (!href) return "";
        if (href.indexOf("mailto:") === 0) return href;
        var clean = href.replace(/\/+$/, "");
        return clean || "/";
    }

    function syncLangToggleBtn() {
        if (!navLangBtn) return;
        var isZh = currentLang === "zh";
        var enSpan = navLangBtn.querySelector(".kl-lang-opt.is-en");
        var zhSpan = navLangBtn.querySelector(".kl-lang-opt.is-zh");
        if (enSpan) enSpan.classList.toggle("is-active", !isZh);
        if (zhSpan) zhSpan.classList.toggle("is-active", isZh);
        navLangBtn.setAttribute("aria-checked", isZh ? "true" : "false");
        navLangBtn.setAttribute("title", isZh ? "Switch to English" : "切换为中文界面");
        navLangBtn.setAttribute("aria-label", isZh ? "Switch to English" : "切换为中文界面");
    }

    function translateGlobalChrome(lang) {
        var isZh = lang === "zh";
        document.documentElement.lang = isZh ? "zh-CN" : "en";
        document.documentElement.setAttribute("data-lang", lang);
        if (bodyEl) bodyEl.setAttribute("data-lang", lang);

        /* Navbar links */
        if (navEl) {
            var nLinks = navEl.querySelectorAll(".nav-items > a.nav-item:not(.nav-item-icon)");
            nLinks.forEach((a) => {
                if (typeof a.__klEnText !== "string") a.__klEnText = a.textContent.trim();
                var key = normHrefPath(a.getAttribute("href"));
                a.textContent = (isZh && NAV_ZH[key]) ? NAV_ZH[key] : a.__klEnText;
            });
            var menuBtn = navEl.querySelector(".kl-nav-menu");
            if (menuBtn) menuBtn.setAttribute("aria-label", isZh ? "菜单" : "Menu");
            var searchIcon = navEl.querySelector(".nav-item-search");
            if (searchIcon) searchIcon.setAttribute("aria-label", isZh ? "搜索" : "Search");
        }
        if (navCmdBtn) {
            navCmdBtn.setAttribute("title", isZh ? "快捷跳转与搜索 (⌘K / Ctrl+K)" : "Quick Jump & Search (⌘K / Ctrl+K)");
            navCmdBtn.setAttribute("aria-label", isZh ? "快捷跳转与搜索" : "Quick Jump and Search");
        }
        syncLangToggleBtn();
        syncNavThemeIcon();

        /* Modern kl-footer + legacy footer */
        var klFoot = document.querySelector("footer.kl-footer");
        if (klFoot) {
            var labels = klFoot.querySelectorAll(".footer-label");
            labels.forEach((lb) => {
                if (typeof lb.__klEnText !== "string") lb.__klEnText = lb.textContent.trim();
                if (isZh) {
                    if (lb.__klEnText === "Index") lb.textContent = "站点导航";
                    else if (lb.__klEnText === "Elsewhere") lb.textContent = "外部链接";
                } else {
                    lb.textContent = lb.__klEnText;
                }
            });
            var fLinks = klFoot.querySelectorAll(".footer-link");
            fLinks.forEach((a) => {
                if (typeof a.__klEnText !== "string") a.__klEnText = a.textContent.trim();
                var k = normHrefPath(a.getAttribute("href"));
                a.textContent = (isZh && FOOTER_LINK_ZH[k]) ? FOOTER_LINK_ZH[k] : a.__klEnText;
            });
            var copyEl = klFoot.querySelector(".footer-copy");
            if (copyEl) {
                if (typeof copyEl.__klEnText !== "string") copyEl.__klEnText = copyEl.textContent;
                copyEl.textContent = isZh ? "© 2026 蒋昊 · Hao Jiang" : copyEl.__klEnText;
            }
        } else {
            var legacyFoot = document.querySelector("footer");
            if (legacyFoot) {
                var grpTitles = legacyFoot.querySelectorAll(".group .title");
                grpTitles.forEach((gt) => {
                    if (typeof gt.__klEnText !== "string") gt.__klEnText = gt.textContent.trim();
                    if (isZh) {
                        if (gt.__klEnText === "Blog") gt.textContent = "站点";
                        else if (gt.__klEnText === "Me") gt.textContent = "链接";
                    } else {
                        gt.textContent = gt.__klEnText;
                    }
                });
                var lItems = legacyFoot.querySelectorAll(".group a.item");
                lItems.forEach((a) => {
                    if (typeof a.__klEnText !== "string") a.__klEnText = a.textContent.trim();
                    var k = normHrefPath(a.getAttribute("href"));
                    a.textContent = (isZh && FOOTER_LINK_ZH[k]) ? FOOTER_LINK_ZH[k] : a.__klEnText;
                });
            }
        }

        /* Footer Light / Dark / Auto radios */
        var schemeWrap = document.getElementById("theme-color-scheme-toggle");
        if (schemeWrap) {
            var schemeMap = { light: "浅色", dark: "深色", auto: "自动" };
            var schemeEn = { light: "Light", dark: "Dark", auto: "Auto" };
            schemeWrap.querySelectorAll("label").forEach((lb) => {
                var inp = lb.querySelector("input");
                var sp = lb.querySelector("span");
                if (inp && sp) {
                    var v = inp.value;
                    sp.textContent = isZh ? (schemeMap[v] || sp.textContent) : (schemeEn[v] || sp.textContent);
                }
            });
        }

        /* Colophon seal */
        var sealBtn = document.querySelector(".kl-colophon-btn");
        if (sealBtn) sealBtn.setAttribute("title", isZh ? "返回顶部" : "Scroll back to top");
        var sealCap = document.querySelector(".kl-colophon-caption");
        if (sealCap) {
            if (typeof sealCap.__klEnText !== "string") sealCap.__klEnText = sealCap.textContent;
            sealCap.textContent = isZh ? "A₃* · 藏书印 · 蒋昊" : sealCap.__klEnText;
        }

        /* Generic simple subpages without i18n-pages.js (Tags / Categories / Tag detail / Category detail) */
        var curP = (window.location.pathname || "/").replace(/\/index\.html$/, "/");
        if (curP === "/tags/" || curP === "/tags") {
            var tagH = document.querySelector(".container .meta .title");
            if (tagH) tagH.textContent = isZh ? "标签" : "Tags";
            document.title = isZh ? "标签 - 蒋昊" : "Tags - Hao Jiang";
        } else if (curP === "/categories/" || curP === "/categories") {
            var catH = document.querySelector(".container .meta .title");
            if (catH) catH.textContent = isZh ? "分类" : "Categories";
            document.title = isZh ? "分类 - 蒋昊" : "Categories - Hao Jiang";
        } else if (curP.indexOf("/tags/") === 0 || curP.indexOf("/categories/") === 0) {
            var typeEl = document.querySelector(".container .meta .type");
            if (typeEl) {
                if (typeof typeEl.__klEnText !== "string") typeEl.__klEnText = typeEl.textContent.trim();
                if (isZh) {
                    if (typeEl.__klEnText.toLowerCase() === "tag") typeEl.textContent = "标签";
                    else if (typeEl.__klEnText.toLowerCase() === "category") typeEl.textContent = "分类";
                } else {
                    typeEl.textContent = typeEl.__klEnText;
                }
            }
        }

        /* Post reading stats, side TOC & code copy buttons */
        if (postStatsData && postStatsData.el) {
            var m = postStatsData.mins, f = postStatsData.formulas;
            postStatsData.el.textContent = isZh
                ? ("约 " + m + " 分钟阅读" + (f > 4 ? " · " + f + " 处公式" : ""))
                : (m + " min read" + (f > 4 ? " · " + f + " formulas" : ""));
        }
        var sideTocTitle = document.querySelector(".kl-side-toc-title");
        if (sideTocTitle) sideTocTitle.textContent = isZh ? "本页目录" : "On This Page";
        document.querySelectorAll(".kl-code-copy:not(.is-copied)").forEach((btn) => {
            btn.textContent = isZh ? "复制" : "Copy";
        });

        /* Global Cmd+K fallback modal placeholder & base items */
        if (gInput) {
            gInput.setAttribute("placeholder", isZh ? "搜索文章、跳转页面、切换主题或语言..." : "Search writeups, jump to page, toggle theme or language...");
        }
        if (gBackdrop && gBackdrop.classList.contains("is-open")) {
            refreshGlobalBaseItems();
            renderGlobalList();
        }
    }

    function applyDomDict(zhTextMap, zhHtmlMap, zhAttrMap) {
        var isZh = currentLang === "zh";
        if (zhTextMap) {
            document.querySelectorAll("[data-i18n]").forEach((el) => {
                var key = el.getAttribute("data-i18n");
                if (typeof el.__klEnText !== "string") el.__klEnText = el.textContent;
                if (isZh && Object.prototype.hasOwnProperty.call(zhTextMap, key)) {
                    el.textContent = zhTextMap[key];
                } else {
                    el.textContent = el.__klEnText;
                }
            });
        }
        if (zhHtmlMap) {
            document.querySelectorAll("[data-i18n-html]").forEach((el) => {
                var key = el.getAttribute("data-i18n-html");
                if (typeof el.__klEnHtml !== "string") el.__klEnHtml = el.innerHTML;
                if (isZh && Object.prototype.hasOwnProperty.call(zhHtmlMap, key)) {
                    el.innerHTML = zhHtmlMap[key];
                } else {
                    el.innerHTML = el.__klEnHtml;
                }
            });
        }
        if (zhAttrMap) {
            document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
                var key = el.getAttribute("data-i18n-placeholder");
                if (typeof el.__klEnPlaceholder !== "string") el.__klEnPlaceholder = el.getAttribute("placeholder") || "";
                el.setAttribute("placeholder", (isZh && zhAttrMap[key]) ? zhAttrMap[key] : el.__klEnPlaceholder);
            });
            document.querySelectorAll("[data-i18n-title]").forEach((el) => {
                var key = el.getAttribute("data-i18n-title");
                if (typeof el.__klEnTitle !== "string") el.__klEnTitle = el.getAttribute("title") || "";
                el.setAttribute("title", (isZh && zhAttrMap[key]) ? zhAttrMap[key] : el.__klEnTitle);
            });
        }
        if (typeof window.__klRenderMath === "function") window.__klRenderMath();
    }

    const I18n = {
        get() { return currentLang; },
        isZh() { return currentLang === "zh"; },
        t(en, zh) { return currentLang === "zh" ? zh : en; },
        applyDom: applyDomDict,
        set(nextLang) {
            var norm = normalizeLang(nextLang) || "en";
            currentLang = norm;
            try { localStorage.setItem("kl-site-lang", norm); } catch (_) {}
            Cookies.set("site-lang", norm);
            try {
                var u = new URL(window.location.href);
                if (u.searchParams.has("lang")) {
                    u.searchParams.set("lang", norm);
                    window.history.replaceState(null, "", u.pathname + u.search + u.hash);
                }
            } catch (_) {}
            translateGlobalChrome(norm);
            window.dispatchEvent(new CustomEvent("kl-lang-change", { detail: { lang: norm } }));
            if (typeof window.__klSyncLiquidPills === "function") {
                requestAnimationFrame(() => window.__klSyncLiquidPills(false));
            }
            return norm;
        },
        toggle() {
            return this.set(currentLang === "zh" ? "en" : "zh");
        }
    };
    window.__klI18n = I18n;

    /* ---------------------------------------------------------------------
       1. TAME JARRING SCROLLREVEAL BEFORE INLINE WINDOW.LOAD HANDLERS RUN
       --------------------------------------------------------------------- */
    window.addEventListener("load", () => {
        var origSR = window.ScrollReveal;
        var hasNotebook = !!document.querySelector(".kl-wrap, .sc-wrap");
        var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
        if (typeof origSR !== "function" || hasNotebook || reduceMotion) {
            window.ScrollReveal = function () {
                return { reveal: function () {}, clean: function () {}, destroy: function () {} };
            };
            return;
        }
        window.ScrollReveal = function (opts) {
            var safeBase = Object.assign({}, opts || {}, {
                delay: 0,
                reset: false,
                distance: "10px",
                duration: 360,
                easing: "cubic-bezier(0.22, 1, 0.36, 1)"
            });
            var inst = origSR(safeBase);
            return {
                reveal: function (target, rOpts) {
                    var safeReveal = Object.assign({}, rOpts || {}, {
                        delay: 0,
                        reset: false,
                        distance: "10px",
                        duration: 360,
                        easing: "cubic-bezier(0.22, 1, 0.36, 1)"
                    });
                    return inst.reveal(target, safeReveal);
                },
                clean: function (target) { if (inst && inst.clean) inst.clean(target); },
                destroy: function () { if (inst && inst.destroy) inst.destroy(); }
            };
        };
    });

    /* ---------------------------------------------------------------------
       2. MOBILE NAVIGATION & ACTIVE ROUTE HIGHLIGHTING
       --------------------------------------------------------------------- */
    if (navEl) {
        const links = navEl.querySelector(".nav-items");
        const menu = document.createElement("button");
        menu.type = "button";
        menu.className = "kl-nav-menu";
        links.id = "site-links";
        menu.setAttribute("aria-controls", links.id);
        navEl.querySelector(".nav-arrow").replaceWith(menu);

        function setMenu(open) {
            navEl.classList.toggle("open", open);
            menu.setAttribute("aria-expanded", String(open));
        }
        setMenu(false);
        menu.addEventListener("click", () => {
            const open = !navEl.classList.contains("open");
            setMenu(open);
            if (open) links.querySelector("a").focus({ preventScroll: true });
        });
        navEl.addEventListener("keydown", event => {
            if (event.key === "Escape" && navEl.classList.contains("open")) {
                setMenu(false);
                menu.focus();
            }
        });
        document.addEventListener("click", event => {
            if (!navEl.contains(event.target) || event.target.closest("a")) setMenu(false);
        });
        navEl.addEventListener("focusout", event => {
            if (event.relatedTarget && !navEl.contains(event.relatedTarget)) setMenu(false);
        });
        matchMedia("(max-width: 940px)").addEventListener("change", () => setMenu(false));

        var curPath = (window.location.pathname || "/").replace(/\/index\.html$/, "/");
        var navLinks = navEl.querySelectorAll(".nav-items > a.nav-item:not(.nav-item-icon)");
        navLinks.forEach((a) => {
            var href = a.getAttribute("href") || "";
            if (!href || href === "/") return;
            var norm = href.replace(/\/+$/, "");
            if (norm && (curPath === norm || curPath.indexOf(norm + "/") === 0)) {
                a.classList.add("is-current");
                a.setAttribute("aria-current", "page");
            }
        });
    }

    /* ---------------------------------------------------------------------
       3. COOKIE-BACKED COLOR SCHEME & TOP-NAV LANG + CMD+K + THEME CONTROLS
       --------------------------------------------------------------------- */
    const SUN_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
    const MOON_SVG = '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';

    function syncFooterRadios(schemeVal) {
        var toggleEl = document.getElementById("theme-color-scheme-toggle");
        if (!toggleEl) return;
        var inputs = toggleEl.getElementsByTagName("input");
        for (const inp of inputs) {
            inp.checked = (inp.value === schemeVal);
        }
    }

    function syncNavThemeIcon() {
        if (!navThemeBtn || !bodyEl) return;
        var isDark = bodyEl.getAttribute("data-current-color-scheme") === "dark";
        var isZh = currentLang === "zh";
        navThemeBtn.innerHTML = isDark ? SUN_SVG : MOON_SVG;
        var tip = isDark
            ? (isZh ? "切换为浅色主题" : "Switch to Light theme")
            : (isZh ? "切换为深色主题" : "Switch to Dark theme");
        navThemeBtn.setAttribute("title", tip);
        navThemeBtn.setAttribute("aria-label", tip);
    }

    const ColorScheme = new class {
        constructor() {
            window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
                this.updateCurrent(Cookies.get("color-scheme", "auto"));
            });
        }
        get() {
            const stored = Cookies.get("color-scheme", "auto");
            this.updateCurrent(stored);
            return stored;
        }
        set(value) {
            bodyEl.setAttribute("data-color-scheme", value);
            Cookies.set("color-scheme", value);
            this.updateCurrent(value);
            syncFooterRadios(value);
            return value;
        }
        updateCurrent(value) {
            var current = "light";
            if (value === "auto") {
                if (window.matchMedia("(prefers-color-scheme: dark)").matches) current = "dark";
            } else {
                current = value;
            }
            bodyEl.setAttribute("data-current-color-scheme", current);
            syncNavThemeIcon();
        }
    };

    /* Initialize color scheme immediately */
    var initialScheme = ColorScheme.get();
    if (initialScheme) {
        bodyEl.setAttribute("data-color-scheme", initialScheme);
    }

    var footerToggle = document.getElementById("theme-color-scheme-toggle");
    if (footerToggle) {
        var options = footerToggle.getElementsByTagName("input");
        for (const option of options) {
            option.checked = (option.value === bodyEl.getAttribute("data-color-scheme"));
            option.addEventListener("change", (ev) => {
                ColorScheme.set(ev.target.value);
            });
        }
    }

    /* Inject crisp top-navbar EN/中 + Cmd+K + Sun/Moon controls */
    if (navEl) {
        var navItems = navEl.querySelector(".nav-items");
        if (navItems && !document.getElementById("kl-theme-toggle")) {
            var toolsWrap = document.createElement("div");
            toolsWrap.className = "kl-nav-tools";

            navLangBtn = document.createElement("button");
            navLangBtn.type = "button";
            navLangBtn.id = "kl-lang-toggle";
            navLangBtn.className = "kl-nav-lang-btn";
            navLangBtn.setAttribute("role", "switch");
            navLangBtn.innerHTML = '<span class="kl-lang-opt is-en">EN</span><span class="kl-lang-sep" aria-hidden="true">/</span><span class="kl-lang-opt is-zh">中</span>';
            navLangBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                I18n.toggle();
            });

            navCmdBtn = document.createElement("button");
            navCmdBtn.type = "button";
            navCmdBtn.className = "kl-nav-cmdk";
            var isMac = /Mac|iPhone|iPad/.test(navigator.platform || "");
            navCmdBtn.textContent = isMac ? "⌘K" : "Ctrl K";
            navCmdBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                openAnyCmdk();
            });

            navThemeBtn = document.createElement("button");
            navThemeBtn.type = "button";
            navThemeBtn.id = "kl-theme-toggle";
            navThemeBtn.className = "kl-nav-theme-btn";
            navThemeBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                var cur = bodyEl.getAttribute("data-current-color-scheme") === "dark" ? "light" : "dark";
                ColorScheme.set(cur);
            });

            toolsWrap.appendChild(navLangBtn);
            toolsWrap.appendChild(navCmdBtn);
            toolsWrap.appendChild(navThemeBtn);
            navItems.after(toolsWrap);
            syncNavThemeIcon();
        }
    }

    /* Apply initial language to global site chrome immediately */
    translateGlobalChrome(currentLang);

    /* ---------------------------------------------------------------------
       4. GLOBAL CMD+K FALLBACK MODAL (FOR BLOG POSTS, ARCHIVES & LAB)
       --------------------------------------------------------------------- */
    var gBackdrop = null, gInput = null, gList = null;
    var gItems = [], gPostItems = [], gFiltered = [], gSel = 0, searchXmlLoaded = false;

    function buildGlobalBaseItems() {
        var isZh = currentLang === "zh";
        return [
            { title: isZh ? "首页 · 研究展示与 5 组交互演示" : "Home · Research Exhibition & 5 Interactive Demos", meta: isZh ? "首页" : "Home", url: "/" },
            { title: isZh ? "实验室 · 密码学直觉小实验室（3 件交互装置）" : "Something · Cryptographic Curiosities (3 Interactive Labs)", meta: isZh ? "实验室" : "Playground", url: "/something/" },
            { title: isZh ? "归档 · 全部博客文章与 CTF 题解" : "Archives · All Blog Posts & CTF Writeups", meta: isZh ? "归档" : "Archive", url: "/archives/" },
            { title: isZh ? "友链与战队（r3kapig · NeSE · L-team · XDSEC）" : "Friends & Teams (r3kapig · NeSE · L-team · XDSEC)", meta: isZh ? "友链" : "Links", url: "/friends/" },
            { title: isZh ? "切换界面语言：English / 中文" : "Switch Language: English / 中文", meta: isZh ? "语言" : "Language", action: () => { I18n.toggle(); } },
            { title: isZh ? "切换浅色 / 深色主题" : "Toggle Light / Dark Theme", meta: isZh ? "主题" : "Theme", action: () => {
                var next = bodyEl.getAttribute("data-current-color-scheme") === "dark" ? "light" : "dark";
                ColorScheme.set(next);
            } }
        ];
    }

    function refreshGlobalBaseItems() {
        gItems = buildGlobalBaseItems().concat(gPostItems);
    }

    function ensureGlobalCmdk() {
        if (gBackdrop) return;
        refreshGlobalBaseItems();
        gBackdrop = document.createElement("div");
        gBackdrop.className = "kl-gcmd-backdrop";
        gBackdrop.setAttribute("aria-hidden", "true");
        gBackdrop.innerHTML =
            '<div class="kl-gcmd-panel" role="dialog" aria-modal="true" aria-label="Quick navigation and search">'
            + '<div class="kl-gcmd-head">'
            + '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color:var(--kl-muted);flex-shrink:0"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>'
            + '<input type="text" class="kl-gcmd-input" placeholder="" autocomplete="off" />'
            + '<button type="button" class="kl-gcmd-esc">Esc</button>'
            + '</div>'
            + '<div class="kl-gcmd-list"></div>'
            + '</div>';
        document.body.appendChild(gBackdrop);
        gInput = gBackdrop.querySelector(".kl-gcmd-input");
        gList = gBackdrop.querySelector(".kl-gcmd-list");
        gInput.setAttribute("placeholder", currentLang === "zh" ? "搜索文章、跳转页面、切换主题或语言..." : "Search writeups, jump to page, toggle theme or language...");

        gBackdrop.addEventListener("click", (e) => {
            if (e.target === gBackdrop) closeGlobalCmdk();
        });
        gBackdrop.querySelector(".kl-gcmd-esc").addEventListener("click", closeGlobalCmdk);

        gInput.addEventListener("input", () => { gSel = 0; renderGlobalList(); });
        gInput.addEventListener("keydown", (ev) => {
            if (ev.key === "ArrowDown") {
                ev.preventDefault();
                gSel = Math.min(gFiltered.length - 1, gSel + 1);
                renderGlobalList();
            } else if (ev.key === "ArrowUp") {
                ev.preventDefault();
                gSel = Math.max(0, gSel - 1);
                renderGlobalList();
            } else if (ev.key === "Enter" && gFiltered[gSel]) {
                ev.preventDefault();
                runGlobalItem(gFiltered[gSel]);
            } else if (ev.key === "Escape") {
                closeGlobalCmdk();
            }
        });

        gList.addEventListener("click", (ev) => {
            var btn = ev.target.closest("[data-gcmd-i]");
            if (!btn) return;
            var idx = parseInt(btn.getAttribute("data-gcmd-i"), 10);
            if (gFiltered[idx]) runGlobalItem(gFiltered[idx]);
        });
    }

    function runGlobalItem(it) {
        closeGlobalCmdk();
        if (typeof it.action === "function") it.action();
        else if (it.url) window.location.href = it.url;
    }

    function loadSearchXmlOnce() {
        if (searchXmlLoaded) return;
        searchXmlLoaded = true;
        fetch("/search.xml").then((r) => r.ok ? r.text() : "").then((xmlTxt) => {
            if (!xmlTxt) return;
            var doc = new DOMParser().parseFromString(xmlTxt, "application/xml");
            var entries = doc.querySelectorAll("entry");
            entries.forEach((en) => {
                var t = (en.querySelector("title") && en.querySelector("title").textContent || "").trim();
                var uNode = en.querySelector("url") || en.querySelector("link");
                var u = uNode ? (uNode.textContent || uNode.getAttribute("href") || "").trim() : "";
                if (t && u) {
                    gPostItems.push({ title: t, meta: "Post", url: u });
                }
            });
            refreshGlobalBaseItems();
            if (gBackdrop && gBackdrop.classList.contains("is-open")) renderGlobalList();
        }).catch(() => {});
    }

    function renderGlobalList() {
        if (!gList) return;
        var q = (gInput && gInput.value || "").trim().toLowerCase();
        var isZh = currentLang === "zh";
        gFiltered = gItems.filter((it) => !q || it.title.toLowerCase().indexOf(q) !== -1 || it.meta.toLowerCase().indexOf(q) !== -1).slice(0, 18);
        if (gSel >= gFiltered.length) gSel = 0;
        if (!gFiltered.length) {
            gList.innerHTML = '<div style="padding:12px;color:var(--kl-muted);font-size:13px">' + (isZh ? "未找到匹配项" : "No matching items") + '</div>';
            return;
        }
        gList.innerHTML = gFiltered.map((it, idx) =>
            '<button type="button" class="kl-gcmd-item' + (idx === gSel ? " is-sel" : "") + '" data-gcmd-i="' + idx + '">'
            + '<span>' + it.title.replace(/</g, "&lt;") + '</span>'
            + '<span class="kl-gcmd-meta">' + (isZh && it.meta === "Post" ? "文章" : it.meta) + '</span></button>'
        ).join("");
    }

    function closeGlobalCmdk() {
        if (!gBackdrop) return;
        gBackdrop.classList.remove("is-open");
        gBackdrop.setAttribute("aria-hidden", "true");
    }

    function openAnyCmdk() {
        if (typeof window.__klOpenCmdk === "function") {
            window.__klOpenCmdk();
            return;
        }
        ensureGlobalCmdk();
        refreshGlobalBaseItems();
        loadSearchXmlOnce();
        gBackdrop.classList.add("is-open");
        gBackdrop.setAttribute("aria-hidden", "false");
        gInput.value = "";
        gSel = 0;
        renderGlobalList();
        setTimeout(() => { gInput.focus(); }, 20);
    }

    document.addEventListener("click", (ev) => {
        var topBtn = ev.target && ev.target.closest && ev.target.closest("[data-scroll-top]");
        if (topBtn) {
            ev.preventDefault();
            window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
        }
    });

    document.addEventListener("keydown", (ev) => {
        if (typeof window.__klOpenCmdk === "function") return; /* handled by notebook-lab.js */
        if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "k") {
            ev.preventDefault();
            if (gBackdrop && gBackdrop.classList.contains("is-open")) closeGlobalCmdk();
            else openAnyCmdk();
        } else if (ev.key === "Escape" && gBackdrop && gBackdrop.classList.contains("is-open")) {
            closeGlobalCmdk();
        }
    });

    /* ---------------------------------------------------------------------
       5. BLOG POST READING UX: PROGRESS BEAM, STATS, CODE COPY & STICKY TOC
       --------------------------------------------------------------------- */
    const postEl = document.querySelector("article.post");
    const content = postEl ? postEl.querySelector(".content") : null;
    // Keep the progress bar aligned with the shared header, including after
    // a reader expands or filters a section without scrolling.
    if (content || bodyEl.classList.contains("profile")) {
        const beam = document.createElement("div");
        beam.className = "kl-reading-beam";
        beam.setAttribute("aria-hidden", "true");
        bodyEl.appendChild(beam);
        function updateProgress() {
            const doc = document.documentElement;
            const range = doc.scrollHeight - doc.clientHeight;
            const progress = range > 0 ? Math.max(0, Math.min(1, window.scrollY / range)) : 0;
            beam.style.transform = "scaleX(" + progress + ")";
        }
        window.addEventListener("scroll", updateProgress, { passive: true });
        window.addEventListener("resize", updateProgress);
        new ResizeObserver(updateProgress).observe(bodyEl);
    }
    if (!postEl || !content) return;

    /* 5B. Reading Time & Math Formula Count Badge (skip link-directory pages) */
    var isDirectoryPage = !!content.querySelector(".card-grid");
    var dateEl = postEl.querySelector(".meta .date");
    if (!isDirectoryPage && dateEl) {
        var rawText = (content.innerText || content.textContent || "").trim();
        var cjkCount = (rawText.match(/[\u4e00-\u9fff]/g) || []).length;
        var wordCount = (rawText.replace(/[\u4e00-\u9fff]/g, " ").match(/\S+/g) || []).length;
        var mins = Math.max(1, Math.round((cjkCount / 360) + (wordCount / 210)));
        var formulas = content.querySelectorAll("mjx-container, .katex").length;

        var row = document.createElement("div");
        row.className = "kl-post-meta-row";
        dateEl.parentNode.insertBefore(row, dateEl);
        row.appendChild(dateEl);

        var stats = document.createElement("span");
        stats.className = "kl-post-stats";
        postStatsData = { el: stats, mins: mins, formulas: formulas };
        stats.textContent = currentLang === "zh"
            ? ("约 " + mins + " 分钟阅读" + (formulas > 4 ? " · " + formulas + " 处公式" : ""))
            : (mins + " min read" + (formulas > 4 ? " · " + formulas + " formulas" : ""));
        row.appendChild(stats);
    }

    /* 5C. 1-Click Code Block Copy Bar */
    var codeBlocks = content.querySelectorAll("figure.highlight");
    codeBlocks.forEach((fig) => {
        if (fig.querySelector(".kl-code-bar")) return;
        var lang = "code";
        fig.classList.forEach((cls) => {
            if (cls !== "highlight") lang = cls;
        });
        var bar = document.createElement("div");
        bar.className = "kl-code-bar";
        bar.innerHTML = '<span class="kl-code-lang">' + lang.replace(/</g, "&lt;") + '</span>'
            + '<button type="button" class="kl-code-copy">' + (currentLang === "zh" ? "复制" : "Copy") + '</button>';
        fig.insertBefore(bar, fig.firstChild);

        var copyBtn = bar.querySelector(".kl-code-copy");
        copyBtn.addEventListener("click", () => {
            var codePre = fig.querySelector(".code pre") || fig.querySelector("pre");
            if (!codePre) return;
            var txt = codePre.innerText || codePre.textContent || "";
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(txt).then(() => {
                    copyBtn.textContent = currentLang === "zh" ? "已复制 ✓" : "Copied ✓";
                    copyBtn.classList.add("is-copied");
                    setTimeout(() => {
                        copyBtn.textContent = currentLang === "zh" ? "复制" : "Copy";
                        copyBtn.classList.remove("is-copied");
                    }, 1800);
                }).catch(() => {});
            }
        });
    });

    /* 5D. Inline + Desktop Sticky Marginalia TOC with Scroll-Spy */
    if (bodyEl.getAttribute("data-toc") === "true") {
        var maxDepthAttr = parseInt(bodyEl.getAttribute("data-toc-max-depth") || "2", 10);
        var maxDepth = Math.max(maxDepthAttr, 3);
        var selectors = [];
        for (var d = 1; d <= maxDepth; d++) selectors.push("h" + d);
        const headings = Array.from(content.querySelectorAll(selectors.join(",")));

        var source = [];
        headings.forEach((heading) => {
            var hl = heading.querySelector(".headerlink");
            var href = hl ? hl.getAttribute("href") : (heading.id ? "#" + heading.id : "");
            if (!href) return;
            var clone = heading.cloneNode(true);
            var cloneHl = clone.querySelector(".headerlink");
            if (cloneHl) cloneHl.remove();
            var label = (clone.textContent || "").trim();
            if (!label) return;
            var level = parseInt(heading.tagName.slice(1), 10) || 2;
            source.push({ text: label, href: href, level: level, el: heading });
        });

        if (source.length > 0) {
            var minLevel = Math.min(...source.map((s) => s.level));
            const buildTocEl = () => {
                const toc = document.createElement("div");
                toc.classList.add("toc");
                source.forEach((itemData) => {
                    const item = document.createElement("p");
                    if (itemData.level > minLevel) item.classList.add("is-sub");
                    const link = document.createElement("a");
                    link.href = itemData.href;
                    link.textContent = itemData.text;
                    link.setAttribute("data-toc-href", itemData.href);
                    item.appendChild(link);
                    toc.appendChild(item);
                });
                return toc;
            };

            const firstDivider = postEl.querySelector(".divider");
            if (firstDivider) {
                const inlineToc = buildTocEl();
                firstDivider.after(inlineToc);
                const divider = document.createElement("div");
                divider.classList.add("divider");
                inlineToc.after(divider);
            }

            if (source.length >= 2 && !isDirectoryPage) {
                const sideRail = document.createElement("aside");
                sideRail.className = "kl-side-toc";
                sideRail.setAttribute("aria-label", "Table of contents");
                sideRail.innerHTML = '<div class="kl-side-toc-title">' + (currentLang === "zh" ? "本页目录" : "On This Page") + '</div>';
                sideRail.appendChild(buildTocEl());
                document.body.appendChild(sideRail);

                const allTocLinks = document.querySelectorAll(".toc a[data-toc-href]");
                const updateSpy = () => {
                    var activeHref = source[0].href;
                    var offset = 110;
                    for (var i = 0; i < source.length; i++) {
                        if (source[i].el.getBoundingClientRect().top <= offset) {
                            activeHref = source[i].href;
                        } else {
                            break;
                        }
                    }
                    allTocLinks.forEach((a) => {
                        a.classList.toggle("is-active", a.getAttribute("data-toc-href") === activeHref);
                    });
                };
                window.addEventListener("scroll", updateSpy, { passive: true });
                updateSpy();
            }
        }
    }
})();
