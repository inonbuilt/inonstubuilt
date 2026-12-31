// ==========================================
// DT SHARED 3D FLIPBOOK, PAGINATION & EXAM UTILITIES
// ==========================================

const TEXT_CHUNK_LIMIT = 90;

function getSessionSeenSet(key) { try { if (typeof sessionStorage !== "undefined") { const r = sessionStorage.getItem(key); return r ? new Set(JSON.parse(r)) : new Set(); } } catch (e) {} return new Set(); }
function saveSessionSeenSet(key, setObj) { try { if (typeof sessionStorage !== "undefined") sessionStorage.setItem(key, JSON.stringify(Array.from(setObj))); } catch (e) {} }
function getItemSignature(item) {
    if (!item) return "";
    if (typeof getDtBlockFingerprint === "function" && item.caseText) return getDtBlockFingerprint(item);
    return String(item.question_html || item.caseText || item.question || "").replace(/<[^>]+>/g, "").replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 140) || (item.question_id || item.case_id || "");
}
function isItemSeen(item, seenSet) { const id = item.question_id || item.case_id, sig = getItemSignature(item); return (id && seenSet.has(id)) || (sig && seenSet.has(sig)); }
function markItemSeen(item, seenSet) { const id = item.question_id || item.case_id, sig = getItemSignature(item); if (id) seenSet.add(id); if (sig) seenSet.add(sig); }
function shuffleArray(array) { const s = array.slice(); for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; } return s; }
function debounce(func, wait) { let t; return function(...args) { clearTimeout(t); t = setTimeout(() => func.apply(this, args), wait); }; }
function pad2(num) { return Number(num) < 10 ? "0" + Number(num) : String(num); }
function getCurrentExamDate() { const d = new Date(); return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()}`; }
function readCssPx(styles, prop, fb) { const v = parseFloat(styles.getPropertyValue(prop)); return Number.isFinite(v) ? v : fb; }

function sanitizeInsertedMathHtml(html = "") {
    if (!html || typeof html !== "string") return html;
    return html.replace(/\[cite\s*:\s*\d+\]/gi, "").replace(/`(\s*\d)/g, "₹$1").replace(/`+/g, "").replace(/<p><strong>Case\s*(?:Scenario|Study|Sinario):[^<]*<\/strong><\/p>\s*/gi, "").replace(/\\r\\n|\\n/g, "\n").trim();
}
function prepareCaseStudyHtml(caseText) {
    if (!caseText || typeof caseText !== "string") return "";
    const text = sanitizeInsertedMathHtml(caseText).replace(/^(?:<p>)?(?:<strong>|<b>)?\s*Case\s*(?:Scenario|Study|Sinario)\s*:[^<\n]*(?:<\/strong>|<\/b>)?(?:<\/p>)?\s*/i, "");
    if (/<(?:p|div|table|ul|ol|h[1-6]|blockquote)\b/i.test(text)) return text;
    return text.split(/\n\s*\n+/).map(p => `<p class="case-p" style="margin-bottom:8px; line-height:1.55;">${p.trim().replace(/\n+/g, "<br>")}</p>`).join("");
}
function formatQuestionText(qText) { return !qText || typeof qText !== "string" ? "" : sanitizeInsertedMathHtml(qText).replace(/\n\s*\n+/g, "<br><br>").replace(/\n+/g, "<br>"); }
function formatExplanationHtml(expl) { return !expl || typeof expl !== "string" ? "" : sanitizeInsertedMathHtml(expl).replace(/\n\s*\n+/g, "<br><br>").replace(/\n+/g, "<br>"); }

function splitPlainTextForPagination(text) {
    if (/<[^>]+>/.test(text)) return [text];
    const chunks = [];
    text.replace(/([,;:])\s+/g, "$1 [SOFT_SPLIT]").split("[SOFT_SPLIT]").forEach(part => {
        const trimmed = part.trim(); if (!trimmed) return;
        if (trimmed.length <= TEXT_CHUNK_LIMIT) { chunks.push(trimmed); return; }
        let cur = "";
        trimmed.split(/\s+/).forEach(w => { const n = cur ? `${cur} ${w}` : w; if (n.length > TEXT_CHUNK_LIMIT && cur) { chunks.push(cur); cur = w; } else cur = n; });
        if (cur) chunks.push(cur);
    });
    return chunks.length ? chunks : [text];
}

function formatTableForDisplay(tableNode) {
    if (!tableNode || !tableNode.querySelectorAll) return;
    const allRows = Array.from(tableNode.querySelectorAll("tr")); if (!allRows.length) return;
    const isAmt = t => { const c = t.replace(/<[^>]+>/g, "").trim(); return !c || c === "-" || c === "–" || /^nil$/i.test(c) || /^[₹$€£\s\(\)\d,.\-%—–/]+$/.test(c); };
    const roles = {};
    Array.from(allRows[0].children).forEach((cell, i) => {
        const t = cell.textContent.trim();
        if (/\b(particulars?|details?|description|nature|transaction)\b/i.test(t)) roles[i] = "particulars";
        else if (/(\b(amount|rs|inr|value|total|tax|tds|tcs|lakh|crore)\b|[₹$%])/i.test(t)) roles[i] = "amount";
        else if (/\b(s\.?\s*no|sl\.?\s*no|sr\.?\s*no)\b/i.test(t)) roles[i] = "sno";
    });
    allRows.forEach(row => Array.from(row.children).forEach((cell, i) => {
        if (cell.getAttribute("colspan") && parseInt(cell.getAttribute("colspan"), 10) > 1) return;
        if (roles[i] === "amount") cell.classList.add("col-amount");
        else if (roles[i] === "particulars") cell.classList.add("col-particulars");
        else if (roles[i] === "sno") cell.classList.add("col-sno");
        if (isAmt(cell.textContent.trim()) && cell.textContent.trim().length > 0) cell.classList.add("cell-amount");
    }));
}

function splitTableIntoElements(tableNode) {
    formatTableForDisplay(tableNode);
    const allRows = Array.from(tableNode.querySelectorAll("tr"));
    if (allRows.length <= 4) return [`<div class="table-wrapper">${tableNode.outerHTML}</div>`];
    let headerRows = [], dataRows = [];
    const thead = tableNode.querySelector("thead");
    if (thead) { headerRows = Array.from(thead.querySelectorAll("tr")); dataRows = Array.from((tableNode.querySelector("tbody") || tableNode).querySelectorAll("tr")).filter(r => !headerRows.includes(r)); }
    else { let done = false; allRows.forEach(r => { if (r.querySelectorAll("th").length > 0 && !done) headerRows.push(r); else { done = true; dataRows.push(r); } }); if (!headerRows.length && allRows.length) { headerRows.push(allRows[0]); dataRows = allRows.slice(1); } }
    if (dataRows.length <= 4) return [`<div class="table-wrapper">${tableNode.outerHTML}</div>`];
    let attrs = ""; for (let i = 0; i < tableNode.attributes.length; i++) attrs += ` ${tableNode.attributes[i].name}="${tableNode.attributes[i].value}"`;
    return [{ type: "splittable-table", attrs, headerHtml: headerRows.map(r => r.outerHTML).join(""), rows: dataRows.map(r => r.outerHTML) }];
}

function splitListIntoElements(listNode) {
    const items = Array.from(listNode.children).filter(el => el.tagName === "LI");
    if (items.length <= 2) return [listNode.outerHTML];
    return items.map((item, idx) => { const l = listNode.cloneNode(false); l.style.margin = "4px 0"; l.style.paddingLeft = "22px"; if (l.tagName === "OL") l.setAttribute("start", String((parseInt(listNode.getAttribute("start") || "1", 10)) + idx)); l.appendChild(item.cloneNode(true)); return l.outerHTML; });
}

function splitHtmlIntoElements(htmlString) {
    if (!htmlString) return [];
    const temp = document.createElement("div"); temp.innerHTML = htmlString;
    let elements = [];
    const blockTags = ["P", "DIV", "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE", "PRE", "HR", "LI"];
    Array.from(temp.childNodes || []).forEach(node => {
        if (node.nodeType === 1) {
            const isBlock = blockTags.includes(node.tagName);
            if (node.classList && node.classList.contains("no-split")) { elements.push(node.outerHTML); if (isBlock) elements.push(`<div style="display:block; height:8px; width:100%;"></div>`); }
            else if (node.tagName === "TABLE") { elements = elements.concat(splitTableIntoElements(node)); elements.push(`<div style="display:block; height:10px; width:100%;"></div>`); }
            else if (node.tagName === "UL" || node.tagName === "OL") { elements = elements.concat(splitListIntoElements(node)); elements.push(`<div style="display:block; height:10px; width:100%;"></div>`); }
            else if (node.querySelector("table, ul, ol")) Array.from(node.childNodes || []).forEach(ch => { if (ch.nodeType === 1) elements = elements.concat(splitHtmlIntoElements(ch.outerHTML)); else if (ch.nodeType === 3 && ch.textContent.trim()) splitPlainTextForPagination(ch.textContent).forEach(c => elements.push(`<span style="display:inline;">${c.trim()} </span>`)); });
            else { node.innerHTML.replace(/<br\s*\/?>/gi, "<br>[SPLIT]").replace(/(\.|\?|!)\s+/g, "$1[SPLIT]").split("[SPLIT]").forEach(s => splitPlainTextForPagination(s).forEach(c => { if (!c.trim()) return; const cl = node.cloneNode(false); cl.innerHTML = c.trim() + " "; cl.style.display = "inline"; elements.push(cl.outerHTML); })); if (isBlock) elements.push(`<div style="display:block; height:10px; width:100%;"></div>`); }
        } else if (node.nodeType === 3 && node.textContent.trim()) splitPlainTextForPagination(node.textContent).forEach(c => elements.push(`<span style="display:inline;">${c.trim()} </span>`));
    });
    return elements;
}

function renderMathInBook(targetElement) {
    const container = targetElement || document.getElementById("book");
    if (!container || typeof window.renderMathInElement !== "function") return;
    try { window.renderMathInElement(container, { delimiters: [{ left: "$$", right: "$$", display: true }, { left: "\\[", right: "\\]", display: true }, { left: "\\(", right: "\\)", display: false }], ignoredClasses: ["no-math", "mcq-option-code", "katex-ignore"], throwOnError: false, strict: "ignore", trust: true }); } catch (e) {}
}

function renderDtBookPages(state) {
    const bookContainer = document.getElementById("book"); if (!bookContainer) return;
    bookContainer.innerHTML = ""; bookContainer.style.transform = "translateX(0px) rotateX(5deg)";
    const rs = getComputedStyle(document.documentElement), tapeW = rs.getPropertyValue("--page-width").trim() || "450px", pageH = readCssPx(rs, "--page-height", 636), pad = readCssPx(rs, "--page-padding", 35), SAFE = pageH - (pad * 2) - 15;
    const tape = document.createElement("div"); tape.className = "front"; tape.style.visibility = "hidden"; tape.style.position = "absolute"; tape.style.top = "0"; tape.style.left = "0"; tape.style.width = tapeW; tape.style.height = "auto"; tape.style.padding = `${pad}px`;
    document.body.appendChild(tape);
    const pages = []; let cur = "";
    for (let i = 0; i < state.rawExamElements.length; i++) {
        let el = state.rawExamElements[i]; if (typeof el === "string") el = sanitizeInsertedMathHtml(el);
        if (typeof el === "object" && el && el.type === "splittable-table") {
            const build = (rows, c) => `<div class="table-wrapper">${c ? `<div class="table-continued-badge">(Table continued from previous page)</div>` : ""}<table ${el.attrs || ""}>${el.headerHtml ? `<thead>${el.headerHtml}</thead>` : ""}<tbody>${rows.join("")}</tbody></table></div>`;
            let contd = false, curRows = [];
            if (cur.trim()) { tape.innerHTML = cur + build(el.rows.slice(0, Math.min(2, el.rows.length)), false); if (tape.scrollHeight > SAFE) { pages.push(cur); cur = ""; } }
            el.rows.forEach(row => { tape.innerHTML = cur + build(curRows.concat([row]), contd); if (tape.scrollHeight > SAFE && curRows.length) { cur += build(curRows, contd); pages.push(cur); cur = ""; contd = true; curRows = [row]; } else curRows.push(row); });
            if (curRows.length) cur += build(curRows, contd);
            continue;
        }
        tape.innerHTML = cur + el;
        if (tape.scrollHeight > SAFE && cur) { pages.push(cur); cur = el; } else cur += el;
    }
    if (cur) pages.push(cur);
    document.body.removeChild(tape);
    let pageCount = 1;
    for (let i = 0; i < pages.length; i += 2) {
        const div = document.createElement("div"); div.className = "page";
        div.innerHTML = `<div class="front"><div class="page-num">(${pageCount})</div>${pages[i]}</div><div class="back"><div class="page-num">(${pageCount + 1})</div><div class="watermark" style="left:20px; right:auto;">CDT4</div>${pages[i + 1] || `<div class="header-center" style="margin-top:50%; color:#999;">[Blank Page]</div>`}</div>`;
        bookContainer.appendChild(div); pageCount += 2;
    }
    renderMathInBook(bookContainer);
    Object.keys(state.userAnswersMap).forEach(qid => {
        const opts = document.querySelectorAll(`.mcq-option[data-qid="${qid}"]`), sel = state.userAnswersMap[qid];
        if (opts && opts[sel]) { opts[sel].classList.add("selected"); opts[sel].style.borderColor = "#2563eb"; if (state.examCompleted && !opts[sel].classList.contains("correct-ans")) { opts[sel].style.backgroundColor = "#fee2e2"; opts[sel].style.borderColor = "#ef4444"; } }
    });
    initDtBookPhysics(state);
}

let _dtPages = [], _dtDrag = false, _dtActive = null, _dtAngle = 0, _dtBound = false, _dtTimer = null;
function resetDtZIndexes() { _dtPages.forEach((p, i) => { p.style.zIndex = p.classList.contains("flipped") ? i + 1 : _dtPages.length - i; }); }
function updateDtBookPosition() { const b = document.getElementById("book"); if (!b) return; const sh = getComputedStyle(document.documentElement).getPropertyValue("--book-shift").trim() || "225px"; b.style.transform = document.querySelectorAll(".page.flipped").length === 0 ? "translateX(0px) rotateX(5deg)" : `translateX(${sh}) rotateX(5deg)`; }
function isDtScrollHit(e) { let el = e.target; while (el && el !== document.body && el !== document.documentElement) { const r = el.getBoundingClientRect(), s = window.getComputedStyle(el); if (el.scrollHeight > el.clientHeight + 1 && (s.overflowY === "auto" || s.overflowY === "scroll") && e.clientX >= r.right - 24 && e.clientX <= r.right + 4) return true; if (el.scrollWidth > el.clientWidth + 1 && (s.overflowX === "auto" || s.overflowX === "scroll") && e.clientY >= r.bottom - 22 && e.clientY <= r.bottom + 4) return true; el = el.parentElement; } return false; }
function startDtExamTimer(sec, onTimeout) {
    if (document.getElementById("exam-timer")) return;
    let total = sec; const d = document.createElement("div"); d.id = "exam-timer"; d.className = "timer-container";
    d.innerText = `${pad2(Math.floor(total / 3600))}:${pad2(Math.floor((total % 3600) / 60))}:${pad2(total % 60)}`; document.body.appendChild(d);
    _dtTimer = setInterval(() => { total--; d.innerText = `${pad2(Math.floor(total / 3600))}:${pad2(Math.floor((total % 3600) / 60))}:${pad2(total % 60)}`; if (total <= 300) d.classList.add("timer-warning"); if (total <= 0) { clearInterval(_dtTimer); d.innerText = "TIME UP"; alert("Time is up! Automatically submitting your paper."); if (typeof onTimeout === "function") onTimeout(); } }, 1000);
}
function stopDtExamTimer() { if (_dtTimer) clearInterval(_dtTimer); const d = document.getElementById("exam-timer"); if (d) { d.innerText = "SUBMITTED"; d.classList.remove("timer-warning"); } }
function initDtBookPhysics(state) {
    const book = document.getElementById("book"); if (!book) return;
    _dtPages = Array.from(document.querySelectorAll(".page")); resetDtZIndexes();
    if (_dtBound) return; _dtBound = true;
    startDtExamTimer(state.durationSeconds, state.onTimeout);
    let isDown = false, sx = 0, sy = 0, cand = null;
    document.addEventListener("pointerdown", e => {
        if (!e.target.closest(".book") || e.target.closest("button, .mcq-option, a, input, select, .table-wrapper, table") || isDtScrollHit(e)) return;
        if (e.clientX > book.getBoundingClientRect().left) { cand = _dtPages.find(p => !p.classList.contains("flipped")); _dtAngle = 0; }
        else { const fl = _dtPages.filter(p => p.classList.contains("flipped")); cand = fl[fl.length - 1]; _dtAngle = -180; }
        if (!cand) return; isDown = true; _dtDrag = false; sx = e.clientX; sy = e.clientY;
    });
    document.addEventListener("pointermove", e => {
        if (!isDown || !cand) return; const dx = e.clientX - sx, dy = e.clientY - sy;
        if (!_dtDrag) { if (Math.abs(dy) > 8 && Math.abs(dy) >= Math.abs(dx)) { isDown = false; cand = null; return; } if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) { _dtDrag = true; _dtActive = cand; _dtActive.style.transition = "none"; _dtActive.style.zIndex = _dtPages.length + 5; } else return; }
        const a = Math.max(-180, Math.min(0, ((e.clientX - book.getBoundingClientRect().left) / book.getBoundingClientRect().width) * 90 - 90)); _dtActive.style.transform = `rotateY(${a}deg)`; _dtAngle = a;
    });
    function finish() { if (_dtDrag && _dtActive) { _dtDrag = false; _dtActive.style.transition = "transform 0.6s cubic-bezier(0.25, 0.1, 0.25, 1)"; if (_dtAngle < -90) { _dtActive.style.transform = "rotateY(-180deg)"; _dtActive.classList.add("flipped"); } else { _dtActive.style.transform = "rotateY(0deg)"; _dtActive.classList.remove("flipped"); } updateDtBookPosition(); const t = _dtActive; setTimeout(() => { t.style.transform = ""; resetDtZIndexes(); }, 600); _dtActive = null; } }
    document.addEventListener("pointerup", () => { if (!isDown) return; isDown = false; finish(); cand = null; });
    document.addEventListener("pointercancel", () => { finish(); isDown = false; _dtDrag = false; _dtActive = null; cand = null; });
    const nextBtn = document.getElementById("next-btn"), prevBtn = document.getElementById("prev-btn");
    if (nextBtn) nextBtn.addEventListener("click", () => { const p = _dtPages.find(pg => !pg.classList.contains("flipped")); if (!p) return; p.style.transition = "transform 0.6s"; p.style.zIndex = _dtPages.length + 5; p.style.transform = "rotateY(-180deg)"; p.classList.add("flipped"); updateDtBookPosition(); setTimeout(() => { p.style.transform = ""; resetDtZIndexes(); }, 600); });
    if (prevBtn) prevBtn.addEventListener("click", () => { const fl = _dtPages.filter(pg => pg.classList.contains("flipped")); if (!fl.length) return; const p = fl[fl.length - 1]; p.style.transition = "transform 0.6s"; p.style.zIndex = _dtPages.length + 5; p.style.transform = "rotateY(0deg)"; p.classList.remove("flipped"); updateDtBookPosition(); setTimeout(() => { p.style.transform = ""; resetDtZIndexes(); }, 600); });
    window.addEventListener("keydown", e => { if (state.examCompleted || e.target.closest("input, textarea, select")) return; if (e.key === "ArrowRight" || e.key === "PageDown") { if (nextBtn) nextBtn.click(); } else if (e.key === "ArrowLeft" || e.key === "PageUp") { if (prevBtn) prevBtn.click(); } });
}
