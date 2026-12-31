// ==========================================
// AUDIT SHARED 3D FLIPBOOK, PAGINATION & EXAM UTILITIES
// ==========================================

const TEXT_CHUNK_LIMIT = 90;

function getSessionSeenSet(key) {
    try {
        if (typeof sessionStorage !== "undefined") {
            const raw = sessionStorage.getItem(key);
            return raw ? new Set(JSON.parse(raw)) : new Set();
        }
    } catch (e) {}
    return new Set();
}

function saveSessionSeenSet(key, setObj) {
    try {
        if (typeof sessionStorage !== "undefined") sessionStorage.setItem(key, JSON.stringify(Array.from(setObj)));
    } catch (e) {}
}

function getItemSignature(item) {
    if (!item) return "";
    if (typeof getAuditBlockFingerprint === "function" && item.caseText) return getAuditBlockFingerprint(item);
    const raw = item.question_html || item.caseText || item.question || "";
    return String(raw).replace(/<[^>]+>/g, "").replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 140) || (item.question_id || item.case_id || "");
}

function isItemSeen(item, seenSet) {
    const id = item.question_id || item.case_id;
    const sig = getItemSignature(item);
    return (id && seenSet.has(id)) || (sig && seenSet.has(sig));
}

function markItemSeen(item, seenSet) {
    const id = item.question_id || item.case_id;
    const sig = getItemSignature(item);
    if (id) seenSet.add(id);
    if (sig) seenSet.add(sig);
}

function shuffleArray(array) {
    const shuffled = array.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = temp;
    }
    return shuffled;
}

function debounce(func, wait) {
    let timeout;
    return function(...args) { clearTimeout(timeout); timeout = setTimeout(() => func.apply(this, args), wait); };
}

function pad2(num) { return Number(num) < 10 ? "0" + Number(num) : String(num); }

function getCurrentExamDate() {
    const today = new Date();
    return `${pad2(today.getDate())}-${pad2(today.getMonth() + 1)}-${today.getFullYear()}`;
}

function readCssPx(styles, propertyName, fallbackValue) {
    const value = parseFloat(styles.getPropertyValue(propertyName));
    return Number.isFinite(value) ? value : fallbackValue;
}

function sanitizeInsertedMathHtml(html = "") {
    if (!html || typeof html !== "string") return html;
    let clean = html.replace(/\[cite\s*:\s*\d+\]/gi, "").replace(/`(\s*\d)/g, "₹$1").replace(/`+/g, "").trim();
    clean = clean.replace(/<p><strong>Case\s*(?:Scenario|Study|Sinario):[^<]*<\/strong><\/p>\s*/gi, "");
    clean = clean.replace(/\\r\\n|\\n/g, "\n");
    return clean;
}

function prepareCaseStudyHtml(caseText) {
    if (!caseText || typeof caseText !== "string") return "";
    let text = sanitizeInsertedMathHtml(caseText);
    text = text.replace(/^(?:<p>)?(?:<strong>|<b>)?\s*Case\s*(?:Scenario|Study|Sinario)\s*:[^<\n]*(?:<\/strong>|<\/b>)?(?:<\/p>)?\s*/i, "");
    if (/<(?:p|div|table|ul|ol|h[1-6]|blockquote)\b/i.test(text)) return text;
    return text.split(/\n\s*\n+/).map(p => `<p class="case-p" style="margin-bottom:8px; line-height:1.55;">${p.trim().replace(/\n+/g, "<br>")}</p>`).join("");
}

function formatQuestionText(qText) {
    if (!qText || typeof qText !== "string") return "";
    return sanitizeInsertedMathHtml(qText).replace(/\n\s*\n+/g, "<br><br>").replace(/\n+/g, "<br>");
}

function formatExplanationHtml(expl) {
    if (!expl || typeof expl !== "string") return "";
    return sanitizeInsertedMathHtml(expl).replace(/\n\s*\n+/g, "<br><br>").replace(/\n+/g, "<br>");
}

function splitPlainTextForPagination(text) {
    if (/<[^>]+>/.test(text)) return [text];
    const chunks = [];
    text.replace(/([,;:])\s+/g, "$1 [SOFT_SPLIT]").split("[SOFT_SPLIT]").forEach(part => {
        const trimmed = part.trim();
        if (!trimmed) return;
        if (trimmed.length <= TEXT_CHUNK_LIMIT) { chunks.push(trimmed); return; }
        let current = "";
        trimmed.split(/\s+/).forEach(word => {
            const next = current ? `${current} ${word}` : word;
            if (next.length > TEXT_CHUNK_LIMIT && current) { chunks.push(current); current = word; }
            else current = next;
        });
        if (current) chunks.push(current);
    });
    return chunks.length ? chunks : [text];
}

function formatTableForDisplay(tableNode) {
    if (!tableNode || !tableNode.querySelectorAll) return;
    const allRows = Array.from(tableNode.querySelectorAll("tr"));
    if (allRows.length === 0) return;
    const isAmountContent = (text) => {
        const clean = text.replace(/<[^>]+>/g, "").trim();
        if (!clean || clean === "-" || clean === "–" || /^nil$/i.test(clean)) return true;
        return /^[₹$€£\s\(\)\d,.\-%—–/]+$/.test(clean);
    };
    const firstRowCells = Array.from(allRows[0].children);
    const colRoles = {};
    firstRowCells.forEach((cell, cIdx) => {
        const t = cell.textContent.trim();
        if (/\b(particulars?|details?|description|nature|transaction)\b/i.test(t)) colRoles[cIdx] = "particulars";
        else if (/(\b(amount|rs|inr|value|total|lakh|crore)\b|[₹$%])/i.test(t)) colRoles[cIdx] = "amount";
        else if (/\b(s\.?\s*no|sl\.?\s*no|sr\.?\s*no)\b/i.test(t)) colRoles[cIdx] = "sno";
    });
    allRows.forEach(row => Array.from(row.children).forEach((cell, cIdx) => {
        if (cell.getAttribute("colspan") && parseInt(cell.getAttribute("colspan"), 10) > 1) return;
        if (colRoles[cIdx] === "amount") cell.classList.add("col-amount");
        else if (colRoles[cIdx] === "particulars") cell.classList.add("col-particulars");
        else if (colRoles[cIdx] === "sno") cell.classList.add("col-sno");
        if (isAmountContent(cell.textContent.trim()) && cell.textContent.trim().length > 0) cell.classList.add("cell-amount");
    }));
}

function splitTableIntoElements(tableNode) {
    formatTableForDisplay(tableNode);
    const allRows = Array.from(tableNode.querySelectorAll("tr"));
    if (allRows.length <= 4) return [`<div class="table-wrapper">${tableNode.outerHTML}</div>`];
    let headerRows = [], dataRows = [];
    const thead = tableNode.querySelector("thead");
    if (thead) {
        headerRows = Array.from(thead.querySelectorAll("tr"));
        dataRows = Array.from((tableNode.querySelector("tbody") || tableNode).querySelectorAll("tr")).filter(r => headerRows.indexOf(r) === -1);
    } else {
        let done = false;
        allRows.forEach(row => { if (row.querySelectorAll("th").length > 0 && !done) headerRows.push(row); else { done = true; dataRows.push(row); } });
        if (!headerRows.length && allRows.length) { headerRows.push(allRows[0]); dataRows = allRows.slice(1); }
    }
    if (dataRows.length <= 4) return [`<div class="table-wrapper">${tableNode.outerHTML}</div>`];
    let attrs = "";
    for (let i = 0; i < tableNode.attributes.length; i++) attrs += ` ${tableNode.attributes[i].name}="${tableNode.attributes[i].value}"`;
    return [{ type: "splittable-table", attrs, headerHtml: headerRows.map(r => r.outerHTML).join(""), rows: dataRows.map(r => r.outerHTML) }];
}

function splitListIntoElements(listNode) {
    const items = Array.from(listNode.children).filter(item => item.tagName === "LI");
    if (items.length <= 2) return [listNode.outerHTML];
    return items.map((item, idx) => {
        const list = listNode.cloneNode(false);
        list.style.margin = "4px 0"; list.style.paddingLeft = "22px";
        if (list.tagName === "OL") list.setAttribute("start", String((parseInt(listNode.getAttribute("start") || "1", 10)) + idx));
        list.appendChild(item.cloneNode(true));
        return list.outerHTML;
    });
}

function splitHtmlIntoElements(htmlString) {
    if (!htmlString) return [];
    const temp = document.createElement("div"); temp.innerHTML = htmlString;
    let elements = [];
    const blockTags = ["P", "DIV", "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE", "PRE", "HR", "LI"];
    Array.from(temp.childNodes || []).forEach(node => {
        if (node.nodeType === 1) {
            const isBlock = blockTags.includes(node.tagName);
            if (node.classList && node.classList.contains("no-split")) {
                elements.push(node.outerHTML);
                if (isBlock) elements.push(`<div style="display:block; height:8px; width:100%;"></div>`);
            } else if (node.tagName === "TABLE") {
                elements = elements.concat(splitTableIntoElements(node));
                elements.push(`<div style="display:block; height:10px; width:100%;"></div>`);
            } else if (node.tagName === "UL" || node.tagName === "OL") {
                elements = elements.concat(splitListIntoElements(node));
                elements.push(`<div style="display:block; height:10px; width:100%;"></div>`);
            } else if (node.querySelector("table, ul, ol")) {
                Array.from(node.childNodes || []).forEach(child => {
                    if (child.nodeType === 1) elements = elements.concat(splitHtmlIntoElements(child.outerHTML));
                    else if (child.nodeType === 3 && child.textContent.trim() !== "") splitPlainTextForPagination(child.textContent).forEach(chunk => elements.push(`<span style="display:inline;">${chunk.trim()} </span>`));
                });
            } else {
                const safeHtml = node.innerHTML.replace(/<br\s*\/?>/gi, "<br>[SPLIT]").replace(/(\.|\?|!)\s+/g, "$1[SPLIT]");
                safeHtml.split("[SPLIT]").forEach(sentence => splitPlainTextForPagination(sentence).forEach(chunk => {
                    if (!chunk.trim()) return;
                    const clone = node.cloneNode(false); clone.innerHTML = chunk.trim() + " "; clone.style.display = "inline";
                    elements.push(clone.outerHTML);
                }));
                if (isBlock) elements.push(`<div style="display:block; height:10px; width:100%;"></div>`);
            }
        } else if (node.nodeType === 3 && node.textContent.trim() !== "") {
            splitPlainTextForPagination(node.textContent).forEach(chunk => elements.push(`<span style="display:inline;">${chunk.trim()} </span>`));
        }
    });
    return elements;
}

function renderMathInBook(targetElement) {
    const container = targetElement || document.getElementById("book");
    if (!container || typeof window.renderMathInElement !== "function") return;
    try {
        window.renderMathInElement(container, {
            delimiters: [{ left: "$$", right: "$$", display: true }, { left: "\\[", right: "\\]", display: true }, { left: "\\(", right: "\\)", display: false }],
            ignoredClasses: ["no-math", "mcq-option-code", "katex-ignore"],
            throwOnError: false, strict: "ignore", trust: true
        });
    } catch (e) {}
}

function renderAuditBookPages(state) {
    const bookContainer = document.getElementById("book");
    if (!bookContainer) return;
    bookContainer.innerHTML = "";
    bookContainer.style.transform = "translateX(0px) rotateX(5deg)";

    const rootStyles = getComputedStyle(document.documentElement);
    const tapeWidth = rootStyles.getPropertyValue("--page-width").trim() || "450px";
    const pageHeight = readCssPx(rootStyles, "--page-height", 636);
    const pagePadding = readCssPx(rootStyles, "--page-padding", 35);
    const SAFE_HEIGHT = pageHeight - (pagePadding * 2) - 15;

    const tape = document.createElement("div");
    tape.className = "front"; tape.style.visibility = "hidden"; tape.style.position = "absolute";
    tape.style.top = "0"; tape.style.left = "0"; tape.style.width = tapeWidth; tape.style.height = "auto";
    tape.style.padding = `${pagePadding}px`;
    document.body.appendChild(tape);

    const finalizedPages = [];
    let currentPageHtml = "";

    for (let i = 0; i < state.rawExamElements.length; i++) {
        let el = state.rawExamElements[i];
        if (typeof el === "string") el = sanitizeInsertedMathHtml(el);
        if (typeof el === "object" && el !== null && el.type === "splittable-table") {
            const build = (rows, contd) => `<div class="table-wrapper">${contd ? `<div class="table-continued-badge">(Table continued from previous page)</div>` : ""}<table ${el.attrs || ""}>${el.headerHtml ? `<thead>${el.headerHtml}</thead>` : ""}<tbody>${rows.join("")}</tbody></table></div>`;
            let contd = false, curRows = [];
            if (currentPageHtml.trim() !== "") {
                tape.innerHTML = currentPageHtml + build(el.rows.slice(0, Math.min(2, el.rows.length)), false);
                if (tape.scrollHeight > SAFE_HEIGHT) { finalizedPages.push(currentPageHtml); currentPageHtml = ""; }
            }
            el.rows.forEach(row => {
                tape.innerHTML = currentPageHtml + build(curRows.concat([row]), contd);
                if (tape.scrollHeight > SAFE_HEIGHT && curRows.length > 0) {
                    currentPageHtml += build(curRows, contd); finalizedPages.push(currentPageHtml);
                    currentPageHtml = ""; contd = true; curRows = [row];
                } else curRows.push(row);
            });
            if (curRows.length) currentPageHtml += build(curRows, contd);
            continue;
        }
        tape.innerHTML = currentPageHtml + el;
        if (tape.scrollHeight > SAFE_HEIGHT && currentPageHtml !== "") { finalizedPages.push(currentPageHtml); currentPageHtml = el; }
        else currentPageHtml += el;
    }
    if (currentPageHtml !== "") finalizedPages.push(currentPageHtml);
    document.body.removeChild(tape);

    let pageCount = 1;
    for (let i = 0; i < finalizedPages.length; i += 2) {
        const pageDiv = document.createElement("div");
        pageDiv.className = "page";
        pageDiv.innerHTML = `
            <div class="front"><div class="page-num">(${pageCount})</div>${finalizedPages[i]}</div>
            <div class="back"><div class="page-num">(${pageCount + 1})</div><div class="watermark" style="left:20px; right:auto;">CAUD3</div>${finalizedPages[i + 1] || `<div class="header-center" style="margin-top:50%; color:#999;">[Blank Page]</div>`}</div>
        `;
        bookContainer.appendChild(pageDiv);
        pageCount += 2;
    }
    renderMathInBook(bookContainer);

    Object.keys(state.userAnswersMap).forEach(qid => {
        const opts = document.querySelectorAll(`.mcq-option[data-qid="${qid}"]`);
        const sel = state.userAnswersMap[qid];
        if (opts && opts[sel]) {
            opts[sel].classList.add("selected"); opts[sel].style.borderColor = "#2563eb";
            if (state.examCompleted && !opts[sel].classList.contains("correct-ans")) { opts[sel].style.backgroundColor = "#fee2e2"; opts[sel].style.borderColor = "#ef4444"; }
        }
    });

    initAuditBookPhysics(state);
}

let _audPages = [], _audIsDragging = false, _audActivePage = null, _audCurrentAngle = 0, _audPhysicsBound = false, _audTimerInterval = null;

function resetAuditZIndexes() {
    _audPages.forEach((p, i) => { p.style.zIndex = p.classList.contains("flipped") ? i + 1 : _audPages.length - i; });
}

function updateAuditBookPosition() {
    const book = document.getElementById("book"); if (!book) return;
    const shift = getComputedStyle(document.documentElement).getPropertyValue("--book-shift").trim() || "225px";
    book.style.transform = document.querySelectorAll(".page.flipped").length === 0 ? "translateX(0px) rotateX(5deg)" : `translateX(${shift}) rotateX(5deg)`;
}

function isAuditScrollbarHit(e) {
    let el = e.target;
    while (el && el !== document.body && el !== document.documentElement) {
        const rect = el.getBoundingClientRect(), style = window.getComputedStyle(el);
        if (el.scrollHeight > el.clientHeight + 1 && (style.overflowY === "auto" || style.overflowY === "scroll") && e.clientX >= rect.right - 24 && e.clientX <= rect.right + 4) return true;
        if (el.scrollWidth > el.clientWidth + 1 && (style.overflowX === "auto" || style.overflowX === "scroll") && e.clientY >= rect.bottom - 22 && e.clientY <= rect.bottom + 4) return true;
        el = el.parentElement;
    }
    return false;
}

function startAuditExamTimer(durationSeconds, onTimeout) {
    if (document.getElementById("exam-timer")) return;
    let totalSeconds = durationSeconds;
    const timerDiv = document.createElement("div"); timerDiv.id = "exam-timer"; timerDiv.className = "timer-container";
    timerDiv.innerText = `${pad2(Math.floor(totalSeconds / 3600))}:${pad2(Math.floor((totalSeconds % 3600) / 60))}:${pad2(totalSeconds % 60)}`;
    document.body.appendChild(timerDiv);
    _audTimerInterval = setInterval(() => {
        totalSeconds--;
        timerDiv.innerText = `${pad2(Math.floor(totalSeconds / 3600))}:${pad2(Math.floor((totalSeconds % 3600) / 60))}:${pad2(totalSeconds % 60)}`;
        if (totalSeconds <= 300) timerDiv.classList.add("timer-warning");
        if (totalSeconds <= 0) { clearInterval(_audTimerInterval); timerDiv.innerText = "TIME UP"; alert("Time is up! Automatically submitting your paper."); if (typeof onTimeout === "function") onTimeout(); }
    }, 1000);
}

function stopAuditExamTimer() {
    if (_audTimerInterval) clearInterval(_audTimerInterval);
    const t = document.getElementById("exam-timer");
    if (t) { t.innerText = "SUBMITTED"; t.classList.remove("timer-warning"); }
}

function initAuditBookPhysics(state) {
    const book = document.getElementById("book"); if (!book) return;
    _audPages = Array.from(document.querySelectorAll(".page"));
    resetAuditZIndexes();
    if (_audPhysicsBound) return;
    _audPhysicsBound = true;

    startAuditExamTimer(state.durationSeconds, state.onTimeout);
    let isDown = false, startX = 0, startY = 0, candidate = null;
    document.addEventListener("pointerdown", e => {
        if (!e.target.closest(".book") || e.target.closest("button, .mcq-option, a, input, select, .table-wrapper, table") || isAuditScrollbarHit(e)) return;
        if (e.clientX > book.getBoundingClientRect().left) { candidate = _audPages.find(p => !p.classList.contains("flipped")); _audCurrentAngle = 0; }
        else { const fl = _audPages.filter(p => p.classList.contains("flipped")); candidate = fl[fl.length - 1]; _audCurrentAngle = -180; }
        if (!candidate) return; isDown = true; _audIsDragging = false; startX = e.clientX; startY = e.clientY;
    });
    document.addEventListener("pointermove", e => {
        if (!isDown || !candidate) return;
        const dx = e.clientX - startX, dy = e.clientY - startY;
        if (!_audIsDragging) {
            if (Math.abs(dy) > 8 && Math.abs(dy) >= Math.abs(dx)) { isDown = false; candidate = null; return; }
            if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) { _audIsDragging = true; _audActivePage = candidate; _audActivePage.style.transition = "none"; _audActivePage.style.zIndex = _audPages.length + 5; }
            else return;
        }
        const angle = Math.max(-180, Math.min(0, ((e.clientX - book.getBoundingClientRect().left) / book.getBoundingClientRect().width) * 90 - 90));
        _audActivePage.style.transform = `rotateY(${angle}deg)`; _audCurrentAngle = angle;
    });
    function finishDrag() {
        if (_audIsDragging && _audActivePage) {
            _audIsDragging = false; _audActivePage.style.transition = "transform 0.6s cubic-bezier(0.25, 0.1, 0.25, 1)";
            if (_audCurrentAngle < -90) { _audActivePage.style.transform = "rotateY(-180deg)"; _audActivePage.classList.add("flipped"); }
            else { _audActivePage.style.transform = "rotateY(0deg)"; _audActivePage.classList.remove("flipped"); }
            updateAuditBookPosition(); const t = _audActivePage; setTimeout(() => { t.style.transform = ""; resetAuditZIndexes(); }, 600); _audActivePage = null;
        }
    }
    document.addEventListener("pointerup", () => { if (!isDown) return; isDown = false; finishDrag(); candidate = null; });
    document.addEventListener("pointercancel", () => { finishDrag(); isDown = false; _audIsDragging = false; _audActivePage = null; candidate = null; });

    const nextBtn = document.getElementById("next-btn"), prevBtn = document.getElementById("prev-btn");
    if (nextBtn) nextBtn.addEventListener("click", () => {
        const p = _audPages.find(pg => !pg.classList.contains("flipped")); if (!p) return;
        p.style.transition = "transform 0.6s"; p.style.zIndex = _audPages.length + 5; p.style.transform = "rotateY(-180deg)"; p.classList.add("flipped");
        updateAuditBookPosition(); setTimeout(() => { p.style.transform = ""; resetAuditZIndexes(); }, 600);
    });
    if (prevBtn) prevBtn.addEventListener("click", () => {
        const fl = _audPages.filter(pg => pg.classList.contains("flipped")); if (!fl.length) return;
        const p = fl[fl.length - 1]; p.style.transition = "transform 0.6s"; p.style.zIndex = _audPages.length + 5; p.style.transform = "rotateY(0deg)"; p.classList.remove("flipped");
        updateAuditBookPosition(); setTimeout(() => { p.style.transform = ""; resetAuditZIndexes(); }, 600);
    });
    window.addEventListener("keydown", e => {
        if (state.examCompleted || e.target.closest("input, textarea, select")) return;
        if (e.key === "ArrowRight" || e.key === "PageDown") { if (nextBtn) nextBtn.click(); }
        else if (e.key === "ArrowLeft" || e.key === "PageUp") { if (prevBtn) prevBtn.click(); }
    });
}
