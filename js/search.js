(() => {
    "use strict";

    var searchIndex = null;
    var loadingPromise = null;
    const searchForm = document.getElementById("search-form");
    const searchBox = document.getElementById("searchbox");
    const searchResults = document.getElementById("search-results");

    if (!searchForm || !searchBox || !searchResults) return;

    function escapeHtml(str) {
        return String(str || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function stripHtmlToText(raw) {
        if (!raw) return "";
        return String(raw)
            .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, " ")
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    function normalizeEntries(items) {
        return (items || []).map((item) => {
            const title = String(item.title || "").trim();
            const url = String(item.url || "").trim();
            const date = String(item.date || "").trim();
            const categories = Array.isArray(item.categories) ? item.categories.filter(Boolean) : [];
            const tags = Array.isArray(item.tags) ? item.tags.filter(Boolean) : [];
            const content = stripHtmlToText(item.content || "");
            const metaHay = (title + " " + url + " " + categories.join(" ") + " " + tags.join(" ")).toLowerCase();
            return {
                title,
                url,
                date,
                categories,
                tags,
                content,
                titleLower: title.toLowerCase(),
                metaLower: metaHay,
                metaCompact: metaHay.replace(/\s+/g, ""),
                contentLower: content.toLowerCase()
            };
        });
    }

    function parseXmlIndex(xmlText) {
        const doc = new DOMParser().parseFromString(xmlText, "application/xml");
        const entries = Array.from(doc.querySelectorAll("entry"));
        return normalizeEntries(entries.map((en) => {
            const title = (en.querySelector("title")?.textContent || "").trim();
            const urlNode = en.querySelector("url") || en.querySelector("link");
            const url = urlNode ? (urlNode.textContent || urlNode.getAttribute("href") || "").trim() : "";
            const content = en.querySelector("content")?.textContent || "";
            const categories = Array.from(en.querySelectorAll("categories > category")).map((c) => (c.textContent || "").trim()).filter(Boolean);
            const tags = Array.from(en.querySelectorAll("tags > tag")).map((t) => (t.textContent || "").trim()).filter(Boolean);
            return { title, url, categories, tags, content };
        }));
    }

    function loadIndex() {
        if (searchIndex !== null) return Promise.resolve(searchIndex);
        if (loadingPromise) return loadingPromise;

        const root = document.body.getAttribute("data-config-root") || "/";
        const configuredPath = document.body.getAttribute("data-search-path") || "search.json";
        const primaryUrl = root + configuredPath.replace(/^\/+/, "");

        loadingPromise = fetch(primaryUrl)
            .then((res) => {
                if (!res.ok) throw new Error("HTTP " + res.status);
                const ct = (res.headers.get("content-type") || "").toLowerCase();
                if (configuredPath.endsWith(".xml") || ct.includes("xml")) {
                    return res.text().then(parseXmlIndex);
                }
                return res.json().then(normalizeEntries);
            })
            .catch(() => {
                return fetch(root + "search.xml")
                    .then((res) => (res.ok ? res.text() : ""))
                    .then((txt) => (txt ? parseXmlIndex(txt) : []));
            })
            .then((idx) => {
                searchIndex = idx;
                return searchIndex;
            });

        return loadingPromise;
    }

    function buildSnippet(content, contentLower, tokens) {
        if (!content) return "";
        let hitPos = -1;
        let hitLen = 0;
        for (let i = 0; i < tokens.length; i++) {
            const pos = contentLower.indexOf(tokens[i]);
            if (pos !== -1) {
                hitPos = pos;
                hitLen = tokens[i].length;
                break;
            }
        }
        if (hitPos === -1) {
            return escapeHtml(content.slice(0, 140)) + (content.length > 140 ? "..." : "");
        }
        const start = Math.max(0, hitPos - 56);
        const end = Math.min(content.length, hitPos + hitLen + 88);
        const prefix = (start > 0 ? "..." : "") + escapeHtml(content.slice(start, hitPos));
        const match = "<mark>" + escapeHtml(content.slice(hitPos, hitPos + hitLen)) + "</mark>";
        const suffix = escapeHtml(content.slice(hitPos + hitLen, end)) + (end < content.length ? "..." : "");
        return prefix + match + suffix;
    }

    function doSearch(rawQuery) {
        const query = String(rawQuery || "").trim();
        if (!query) {
            searchResults.innerHTML = "";
            return;
        }

        const qLower = query.toLowerCase();
        const qCompact = qLower.replace(/\s+/g, "");
        const tokens = qLower.split(/\s+/).filter(Boolean);
        const scored = [];

        for (let i = 0; i < (searchIndex || []).length; i++) {
            const item = searchIndex[i];
            let allMatch = true;
            let score = 0;

            for (let t = 0; t < tokens.length; t++) {
                const tok = tokens[t];
                const inTitle = item.titleLower.indexOf(tok) !== -1;
                const inMeta = item.metaLower.indexOf(tok) !== -1;
                const inContent = item.contentLower.indexOf(tok) !== -1;
                if (inTitle) score += 10;
                else if (inMeta) score += 6;
                else if (inContent) score += 2;
                else {
                    allMatch = false;
                    break;
                }
            }

            if (!allMatch && qCompact.length >= 2 && item.metaCompact.indexOf(qCompact) !== -1) {
                allMatch = true;
                score += 8;
            }

            if (allMatch) {
                if (item.titleLower.indexOf(qLower) !== -1) score += 5;
                scored.push({ item, score });
            }
        }

        scored.sort((a, b) => b.score - a.score || (b.item.date || "").localeCompare(a.item.date || ""));

        const uppercaseCats = document.body.getAttribute("data-uppercase-categories") === "true";
        searchResults.innerHTML = "";

        if (scored.length === 0) {
            const el = document.createElement("div");
            el.className = "no-results";
            el.textContent = (window.__klI18n && window.__klI18n.isZh()) ? "未找到匹配结果。" : "No results found.";
            searchResults.appendChild(el);
            return;
        }

        const frag = document.createDocumentFragment();
        for (let i = 0; i < scored.length; i++) {
            const currentResult = scored[i].item;
            const article = document.createElement("article");
            article.classList.add("post-list-item");

            const badges = (currentResult.categories.length ? currentResult.categories : currentResult.tags.slice(0, 3))
                .map((c) => "<span>" + escapeHtml(c) + "</span>")
                .join("");
            const catsHtml = badges
                ? `<div class="categories${uppercaseCats ? " text-uppercase" : ""}">${badges}</div>`
                : "";
            const snippetHtml = buildSnippet(currentResult.content, currentResult.contentLower, tokens);
            const timeHtml = currentResult.date ? `<div class="time">${escapeHtml(currentResult.date)}</div>` : "";

            article.innerHTML =
                `<a href="${escapeHtml(currentResult.url)}">`
                + `<div class="content">`
                + catsHtml
                + `<div class="title">${escapeHtml(currentResult.title)}</div>`
                + (snippetHtml ? `<div class="excerpt" style="margin-top:6px;font-size:13.5px">${snippetHtml}</div>` : "")
                + timeHtml
                + `</div></a>`;
            frag.appendChild(article);
        }
        searchResults.appendChild(frag);
    }

    function runQuery(val) {
        loadIndex().then(() => doSearch(val));
    }

    searchBox.select();

    searchForm.addEventListener("submit", (ev) => {
        ev.preventDefault();
        runQuery(searchBox.value);
    });

    let debounceTimer = 0;
    searchBox.addEventListener("input", () => {
        clearTimeout(debounceTimer);
        const val = searchBox.value;
        if (!val.trim()) {
            searchResults.innerHTML = "";
            return;
        }
        debounceTimer = setTimeout(() => runQuery(val), 90);
    });

    const params = new URLSearchParams(window.location.search || "");
    const initialQ = params.get("q");
    if (initialQ) {
        searchBox.value = initialQ;
        runQuery(initialQ);
    } else {
        /* Warm index asynchronously so first keystroke feels instant */
        loadIndex();
    }
})();
