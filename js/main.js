(() => {
    "use strict";

    var bodyEl = document.body;
    var navEl = document.getElementById("theme-nav");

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
        navEl.addEventListener("click", (e) => {
            if (e.target.closest && e.target.closest(".kl-nav-tools")) return;
            if (window.innerWidth <= 600) {
                var itemsEl = navEl.querySelector(".nav-items");
                if (navEl.classList.contains("open")) {
                    navEl.style.height = "";
                } else if (itemsEl) {
                    navEl.style.height = (48 + itemsEl.clientHeight) + "px";
                }
                navEl.classList.toggle("open");
            } else if (navEl.classList.contains("open")) {
                navEl.style.height = "";
                navEl.classList.remove("open");
            }
        });

        window.addEventListener("resize", () => {
            var itemsEl = navEl.querySelector(".nav-items");
            if (navEl.classList.contains("open") && itemsEl) {
                navEl.style.height = (48 + itemsEl.clientHeight) + "px";
            }
            if (window.innerWidth > 600 && navEl.classList.contains("open")) {
                navEl.style.height = "";
                navEl.classList.remove("open");
            }
        });

        var curPath = (window.location.pathname || "/").replace(/\/index\.html$/, "/");
        var navLinks = navEl.querySelectorAll(".nav-items > a.nav-item:not(.nav-item-icon)");
        navLinks.forEach((a) => {
            var href = a.getAttribute("href") || "";
            if (!href || href === "/") return;
            var norm = href.replace(/\/+$/, "");
            if (norm && (curPath === norm || curPath.indexOf(norm + "/") === 0)) {
                a.classList.add("is-current");
            }
        });
    }

    /* ---------------------------------------------------------------------
       3. COOKIE-BACKED COLOR SCHEME & TOP-NAV THEME + CMD+K CONTROLS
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

    const SUN_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
    const MOON_SVG = '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';

    var navThemeBtn = null;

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
        navThemeBtn.innerHTML = isDark ? SUN_SVG : MOON_SVG;
        navThemeBtn.setAttribute("title", isDark ? "Switch to Light theme" : "Switch to Dark theme");
        navThemeBtn.setAttribute("aria-label", isDark ? "Switch to Light theme" : "Switch to Dark theme");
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

    /* Inject crisp top-navbar Cmd+K & Sun/Moon controls */
    if (navEl) {
        var navItems = navEl.querySelector(".nav-items");
        if (navItems && !document.getElementById("kl-theme-toggle")) {
            var toolsWrap = document.createElement("div");
            toolsWrap.className = "kl-nav-tools";

            var cmdBtn = document.createElement("button");
            cmdBtn.type = "button";
            cmdBtn.className = "kl-nav-cmdk";
            cmdBtn.setAttribute("title", "Quick Jump & Search (⌘K / Ctrl+K)");
            cmdBtn.setAttribute("aria-label", "Quick Jump and Search");
            var isMac = /Mac|iPhone|iPad/.test(navigator.platform || "");
            cmdBtn.textContent = isMac ? "⌘K" : "Ctrl K";
            cmdBtn.addEventListener("click", (e) => {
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

            toolsWrap.appendChild(cmdBtn);
            toolsWrap.appendChild(navThemeBtn);
            navItems.appendChild(toolsWrap);
            syncNavThemeIcon();
        }
    }

    /* ---------------------------------------------------------------------
       4. GLOBAL CMD+K FALLBACK MODAL (FOR BLOG POSTS, ARCHIVES & LAB)
       --------------------------------------------------------------------- */
    var gBackdrop = null, gInput = null, gList = null;
    var gItems = [], gFiltered = [], gSel = 0, searchXmlLoaded = false;

    var baseNavItems = [
        { title: "Home · Research Exhibition & 5 Interactive Demos", meta: "Home", url: "/" },
        { title: "Something · 密码学直觉小实验室 (3 Interactive Toys)", meta: "Playground", url: "/something/" },
        { title: "Archives · All Blog Posts & CTF Writeups", meta: "Archive", url: "/archives/" },
        { title: "Friends & Teams (r3kapig · NeSE · L-team · XDSEC)", meta: "Links", url: "/friends/" },
        { title: "Toggle Light / Dark Theme", meta: "Theme", action: () => {
            var next = bodyEl.getAttribute("data-current-color-scheme") === "dark" ? "light" : "dark";
            ColorScheme.set(next);
        } }
    ];

    function ensureGlobalCmdk() {
        if (gBackdrop) return;
        gItems = baseNavItems.slice();
        gBackdrop = document.createElement("div");
        gBackdrop.className = "kl-gcmd-backdrop";
        gBackdrop.setAttribute("aria-hidden", "true");
        gBackdrop.innerHTML =
            '<div class="kl-gcmd-panel" role="dialog" aria-modal="true" aria-label="Quick navigation and search">'
            + '<div class="kl-gcmd-head">'
            + '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color:var(--kl-muted);flex-shrink:0"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>'
            + '<input type="text" class="kl-gcmd-input" placeholder="Search writeups, jump to page, toggle theme..." autocomplete="off" />'
            + '<button type="button" class="kl-gcmd-esc">Esc</button>'
            + '</div>'
            + '<div class="kl-gcmd-list"></div>'
            + '</div>';
        document.body.appendChild(gBackdrop);
        gInput = gBackdrop.querySelector(".kl-gcmd-input");
        gList = gBackdrop.querySelector(".kl-gcmd-list");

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
                    gItems.push({ title: t, meta: "Post", url: u });
                }
            });
            if (gBackdrop && gBackdrop.classList.contains("is-open")) renderGlobalList();
        }).catch(() => {});
    }

    function renderGlobalList() {
        if (!gList) return;
        var q = (gInput && gInput.value || "").trim().toLowerCase();
        gFiltered = gItems.filter((it) => !q || it.title.toLowerCase().indexOf(q) !== -1 || it.meta.toLowerCase().indexOf(q) !== -1).slice(0, 18);
        if (gSel >= gFiltered.length) gSel = 0;
        if (!gFiltered.length) {
            gList.innerHTML = '<div style="padding:12px;color:var(--kl-muted);font-size:13px">No matching items</div>';
            return;
        }
        gList.innerHTML = gFiltered.map((it, idx) =>
            '<button type="button" class="kl-gcmd-item' + (idx === gSel ? " is-sel" : "") + '" data-gcmd-i="' + idx + '">'
            + '<span>' + it.title.replace(/</g, "&lt;") + '</span>'
            + '<span class="kl-gcmd-meta">' + it.meta + '</span></button>'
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
            window.scrollTo({ top: 0, behavior: "smooth" });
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
    if (!postEl || !content) return;

    /* 5A. Top Reading Progress Beam */
    if (!document.getElementById("kl-scroll-beam")) {
        var beam = document.createElement("div");
        beam.className = "kl-reading-beam";
        document.body.appendChild(beam);
        window.addEventListener("scroll", () => {
            var doc = document.documentElement;
            var max = doc.scrollHeight - doc.clientHeight;
            var pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
            beam.style.width = pct.toFixed(1) + "%";
        }, { passive: true });
    }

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
        stats.textContent = mins + " min read" + (formulas > 4 ? " · " + formulas + " formulas" : "");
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
            + '<button type="button" class="kl-code-copy">Copy</button>';
        fig.insertBefore(bar, fig.firstChild);

        var copyBtn = bar.querySelector(".kl-code-copy");
        copyBtn.addEventListener("click", () => {
            var codePre = fig.querySelector(".code pre") || fig.querySelector("pre");
            if (!codePre) return;
            var txt = codePre.innerText || codePre.textContent || "";
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(txt).then(() => {
                    copyBtn.textContent = "Copied ✓";
                    copyBtn.classList.add("is-copied");
                    setTimeout(() => {
                        copyBtn.textContent = "Copy";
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
                sideRail.innerHTML = '<div class="kl-side-toc-title">On This Page</div>';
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
