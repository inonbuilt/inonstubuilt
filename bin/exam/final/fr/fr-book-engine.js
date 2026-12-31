// ==========================================
// FR SHARED 3D FLIPBOOK, PAGINATION & EXAM UTILITIES
// ==========================================

const TEXT_CHUNK_LIMIT = 90;

// --- Session Storage Helpers ---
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
        if (typeof sessionStorage !== "undefined") {
            sessionStorage.setItem(key, JSON.stringify(Array.from(setObj)));
        }
    } catch (e) {}
}

function getItemSignature(item) {
    if (!item) return "";
    if (typeof getFrBlockFingerprint === "function" && item.caseText) {
        return getFrBlockFingerprint(item);
    }
    const raw = item.question_html || item.caseText || item.question || "";
    const clean = String(raw).replace(/<[^>]+>/g, "").replace(/[^a-z0-9]/gi, "").toLowerCase();
    return clean.slice(0, 140) || (item.question_id || item.case_id || "");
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

// --- General Utilities ---
function shuffleArray(array) {
    const shuffled = array.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = shuffled[i];
        shuffled[i] = shuffled[j];
        shuffled[j] = temp;
    }
    return shuffled;
}

function debounce(func, wait) {
    let timeout;
    return function(...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}

function pad2(num) {
    return Number(num) < 10 ? "0" + Number(num) : String(num);
}

function getCurrentExamDate() {
    const today = new Date();
    return `${pad2(today.getDate())}-${pad2(today.getMonth() + 1)}-${today.getFullYear()}`;
}

function readCssPx(styles, propertyName, fallbackValue) {
    const value = parseFloat(styles.getPropertyValue(propertyName));
    return Number.isFinite(value) ? value : fallbackValue;
}

// --- Math, HTML & Table Formatting ---
function sanitizeInsertedMathHtml(html = "") {
    if (!html || typeof html !== "string") return html;

    let clean = html
        .replace(/\[cite\s*:\s*\d+\]/gi, "")
        // Convert legacy ICAI PDF-extracted backtick Rupee markers (e.g., "` 2 crores") to ₹
        .replace(/`(\s*\d)/g, "₹$1")
        .replace(/`+/g, "")
        .trim();

    clean = clean.replace(/<div style="margin-bottom:\s*8px;">\s*<span[^>]*>[^<]*?(?:DIFFICULTY|Difficulty)[^<]*?<\/span>[\s\S]*?<\/div>\s*/gi, "");
    clean = clean.replace(/<p><strong>Case\s*(?:Scenario|Study|Sinario):[^<]*<\/strong><\/p>\s*/gi, "");
    clean = clean.replace(/\\r\\n|\\n/g, "\n");

    const mathTokens = [];
    function pushToken(m) {
        mathTokens.push(m);
        return `___MATH_TOKEN_${mathTokens.length - 1}___`;
    }

    clean = clean.replace(/(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\))/g, pushToken);

    clean = clean.replace(/\\\$([^\$\n\r]+?)\\\$/g, (match, expr) => {
        const trimmed = expr.trim();
        if (/^\d[\d,]*(?:\.\d+)?(?:\s*(?:Billion|Million|Trillion|Crore|Lakh|lakhs|Lakhs|Cr))?$/i.test(trimmed)) {
            return `<span class="no-math">$</span>${trimmed}`;
        }
        return pushToken(`\\(${trimmed}\\)`);
    });

    clean = clean.replace(/\$([^\$\n\r]+?)\$/g, (match, expr) => {
        const trimmed = expr.trim();
        if (/^\d[\d,]*(?:\.\d+)?(?:\s*(?:Billion|Million|Trillion|Crore|Lakh|lakhs|Lakhs|Cr))?$/i.test(trimmed)) {
            return `<span class="no-math">$</span>${trimmed}`;
        }
        if (/^\d[\d,]*(?:\.\d+)?\s*\/\s*\$?\s*\d[\d,]*(?:\.\d+)?$/.test(trimmed)) {
            return `<span class="no-math">$</span>${trimmed}`;
        }
        return pushToken(`\\(${trimmed}\\)`);
    });

    clean = clean.replace(/\\?\$\s*(\d[\d,]*(?:\.\d+)?)\s*\/\s*\\?\$\s*(\d[\d,]*(?:\.\d+)?)/g, '<span class="no-math">$$</span>$1 / <span class="no-math">$$</span>$2');
    clean = clean.replace(/\b(US|HK|AU|CAD|SGD|NZ)\s*\\?\$(?!\$)/gi, '<span class="no-math">$1$</span>');
    clean = clean.replace(/\bS\s*\\?\$(?=\s*[\d,])/g, '<span class="no-math">S$</span>');
    clean = clean.replace(/(\/|\bper\s*)\\?\$(?!\$)/gi, '$1<span class="no-math">$</span>');
    clean = clean.replace(/(?:^|[^\$a-zA-Z0-9_\\])\\?\$\s*(\/)/g, '$1<span class="no-math">$</span>');
    clean = clean.replace(/\\?\$\s*(\d[\d,]*(?:\.\d+)?(?:\s*(?:Billion|Million|Trillion|Crore|Lakh|lakhs|Lakhs|Cr|per\s+[a-zA-Z]+|cents|ton|bushel|shares|par|spot))?)/gi, (match, p1) => {
        return `<span class="no-math">$</span>${p1}`;
    });
    clean = clean.replace(/\\?\$/g, '<span class="no-math">$</span>');
    clean = clean.replace(/___MATH_TOKEN_(\d+)___/g, (match, idx) => mathTokens[idx]);

    return clean;
}

function prepareCaseStudyHtml(caseText) {
    if (!caseText || typeof caseText !== "string") return "";
    let text = sanitizeInsertedMathHtml(caseText);
    text = text.replace(/^(?:<p>)?(?:<strong>|<b>)?\s*Case\s*(?:Scenario|Study|Sinario)\s*:[^<\n]*(?:<\/strong>|<\/b>)?(?:<\/p>)?\s*/i, "");

    if (/<(?:p|div|table|ul|ol|h[1-6]|blockquote)\b/i.test(text)) {
        return text;
    }

    const paragraphs = text.split(/\n\s*\n+/);
    const htmlBlocks = [];

    paragraphs.forEach(para => {
        const trimmed = para.trim();
        if (!trimmed) return;
        const lines = trimmed.split(/\n+/);
        if (lines.length > 1 && lines.some(l => /^(\s*[•\-\*]|\s*\d+[\.\)])\s+/.test(l))) {
            lines.forEach(line => {
                const lTrim = line.trim();
                if (!lTrim) return;
                if (/^([•\-\*]|\d+[\.\)])\s+/.test(lTrim)) {
                    htmlBlocks.push(`<div class="case-bullet no-split" style="margin: 3px 0 3px 14px; text-indent: -14px; line-height: 1.5; font-size: calc(14px * var(--font-scale));">${lTrim}</div>`);
                } else {
                    htmlBlocks.push(`<div class="case-heading no-split" style="font-weight: 700; margin-top: 10px; margin-bottom: 4px; font-size: calc(14.5px * var(--font-scale)); color: #1e293b;">${lTrim}</div>`);
                }
            });
        } else {
            const pContent = lines.map(l => l.trim()).join("<br>");
            htmlBlocks.push(`<p class="case-p" style="margin-bottom: 8px; line-height: 1.55; font-size: calc(14.5px * var(--font-scale));">${pContent}</p>`);
        }
    });

    return htmlBlocks.join("");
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
    if (/\$|\\\(|\\\[|\\frac|\\times|\\text|\\sigma|\\Delta/.test(text)) return [text];

    const chunks = [];
    const softParts = text
        .replace(/([,;:])\s+/g, "$1 [SOFT_SPLIT]")
        .split("[SOFT_SPLIT]");

    softParts.forEach(part => {
        const trimmed = part.trim();
        if (!trimmed) return;
        if (trimmed.length <= TEXT_CHUNK_LIMIT) {
            chunks.push(trimmed);
            return;
        }
        let current = "";
        trimmed.split(/\s+/).forEach(word => {
            const next = current ? `${current} ${word}` : word;
            if (next.length > TEXT_CHUNK_LIMIT && current) {
                chunks.push(current);
                current = word;
            } else {
                current = next;
            }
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
        if (!clean || clean === "-" || clean === "–" || clean === "—" || /^nil$/i.test(clean) || /^none$/i.test(clean)) return true;
        const lines = clean.split("\n").map(l => l.trim()).filter(Boolean);
        if (lines.length === 0) return true;
        let numCount = 0;
        for (const line of lines) {
            if (/^[₹$€£\s\(\)\d,.\-%—–/]+$/.test(line) || /^nil$/i.test(line) || /^none$/i.test(line) || line === "-") {
                numCount++;
            }
        }
        return numCount > 0 && (numCount / lines.length >= 0.6);
    };

    const amountPattern = /(\b(amount|rs|inr|usd|value|price|cost|rate|tax|total|dr|cr|lakh|crore|million|bal)\b|[₹$€£%])/i;
    const particularsPattern = /\b(particulars?|descs?|details?|narrations?|nature|reasons?|transactions?|events?|payments?|receipts?)\b/i;
    const snoPattern = /\b(s\.?\s*no|sl\.?\s*no|sr\.?\s*no|item)\b/i;

    const colRoles = {};
    const firstRowCells = Array.from(allRows[0].children);
    firstRowCells.forEach((cell, cIdx) => {
        const cleanText = cell.textContent.trim();
        if (particularsPattern.test(cleanText)) colRoles[cIdx] = "particulars";
        else if (amountPattern.test(cleanText)) colRoles[cIdx] = "amount";
        else if (snoPattern.test(cleanText)) colRoles[cIdx] = "sno";
    });

    const dataCounts = {};
    allRows.slice(1).forEach(row => {
        const cells = Array.from(row.children);
        cells.forEach((cell, cIdx) => {
            if (cell.getAttribute("colspan") && parseInt(cell.getAttribute("colspan"), 10) > 1) return;
            if (!dataCounts[cIdx]) dataCounts[cIdx] = { total: 0, numeric: 0 };
            const text = cell.textContent.trim();
            if (text) {
                dataCounts[cIdx].total++;
                if (isAmountContent(text)) dataCounts[cIdx].numeric++;
            }
        });
    });

    Object.keys(dataCounts).forEach(cIdx => {
        if (!colRoles[cIdx]) {
            const counts = dataCounts[cIdx];
            if (counts.total > 0 && (counts.numeric / counts.total >= 0.5)) colRoles[cIdx] = "amount";
        }
    });

    if (firstRowCells.length === 2) {
        if (!colRoles[0] && !colRoles[1]) { colRoles[0] = "particulars"; colRoles[1] = "amount"; }
        else if (colRoles[0] === "particulars" && !colRoles[1]) { colRoles[1] = "amount"; }
    }

    allRows.forEach(row => {
        const cells = Array.from(row.children);
        cells.forEach((cell, cIdx) => {
            if (cell.getAttribute("colspan") && parseInt(cell.getAttribute("colspan"), 10) > 1) return;
            const role = colRoles[cIdx];
            if (role === "amount") cell.classList.add("col-amount");
            else if (role === "particulars") cell.classList.add("col-particulars");
            else if (role === "sno") cell.classList.add("col-sno");
            if (isAmountContent(cell.textContent.trim()) && cell.textContent.trim().length > 0) cell.classList.add("cell-amount");
        });
    });
}

function splitTableIntoElements(tableNode) {
    formatTableForDisplay(tableNode);
    const allRows = Array.from(tableNode.querySelectorAll("tr"));
    if (allRows.length <= 4) return [`<div class="table-wrapper">${tableNode.outerHTML}</div>`];

    let headerRows = [];
    let dataRows = [];
    const thead = tableNode.querySelector("thead");
    if (thead) {
        headerRows = Array.from(thead.querySelectorAll("tr"));
        const tbody = tableNode.querySelector("tbody") || tableNode;
        dataRows = Array.from(tbody.querySelectorAll("tr")).filter(r => headerRows.indexOf(r) === -1);
    } else {
        let headerDone = false;
        for (let i = 0; i < allRows.length; i++) {
            const row = allRows[i];
            if (row.querySelectorAll("th").length > 0 && !headerDone) { headerRows.push(row); }
            else { headerDone = true; dataRows.push(row); }
        }
        if (headerRows.length === 0 && allRows.length > 0) { headerRows.push(allRows[0]); dataRows = allRows.slice(1); }
    }

    if (dataRows.length <= 4) return [`<div class="table-wrapper">${tableNode.outerHTML}</div>`];
    const headerHtml = headerRows.map(r => r.outerHTML).join("");
    const rowHtmls = dataRows.map(r => r.outerHTML);
    let attrs = "";
    if (tableNode.attributes) {
        for (let i = 0; i < tableNode.attributes.length; i++) attrs += ` ${tableNode.attributes[i].name}="${tableNode.attributes[i].value}"`;
    }
    return [{ type: "splittable-table", attrs: attrs, headerHtml: headerHtml, rows: rowHtmls }];
}

function splitListIntoElements(listNode) {
    const items = Array.from(listNode.children).filter(item => item.tagName === "LI");
    if (items.length <= 2) return [listNode.outerHTML];
    return items.map((item, index) => {
        const list = listNode.cloneNode(false);
        list.style.margin = "4px 0";
        list.style.paddingLeft = "22px";
        if (list.tagName === "OL") {
            const startVal = parseInt(listNode.getAttribute("start") || "1", 10);
            list.setAttribute("start", String(startVal + index));
        }
        list.appendChild(item.cloneNode(true));
        return list.outerHTML;
    });
}

function splitHtmlIntoElements(htmlString) {
    if (!htmlString) return [];
    const temp = document.createElement("div");
    temp.innerHTML = htmlString;
    let elements = [];
    const blockTags = ["P", "DIV", "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE", "PRE", "HR", "LI"];

    Array.from(temp.childNodes || []).forEach(node => {
        if (node.nodeType === 1) {
            const isBlock = blockTags.includes(node.tagName);
            if (node.classList && node.classList.contains("no-split")) {
                elements.push(node.outerHTML);
                if (isBlock) {
                    const spacerHeight = node.classList.contains("case-bullet") ? "4px" : "10px";
                    elements.push(`<div style="display:block; height:${spacerHeight}; width:100%;"></div>`);
                }
            } else if (node.tagName === "TABLE") {
                elements = elements.concat(splitTableIntoElements(node));
                elements.push(`<div style="display:block; height:10px; width:100%;"></div>`);
            } else if (node.tagName === "UL" || node.tagName === "OL") {
                elements = elements.concat(splitListIntoElements(node));
                elements.push(`<div style="display:block; height:10px; width:100%;"></div>`);
            } else if (node.querySelector("table, ul, ol")) {
                Array.from(node.childNodes || []).forEach(child => {
                    if (child.nodeType === 1) {
                        elements = elements.concat(splitHtmlIntoElements(child.outerHTML));
                    } else if (child.nodeType === 3 && child.textContent.trim() !== "") {
                        splitPlainTextForPagination(child.textContent).forEach(chunk => {
                            elements.push(`<span style="display:inline;">${chunk.trim()} </span>`);
                        });
                    }
                });
            } else {
                const innerText = node.innerHTML || "";
                if (innerText.includes("$$") || innerText.includes("\\[") || (node.classList && node.classList.contains("math-block"))) {
                    if (node.classList) node.classList.add("no-split");
                    elements.push(node.outerHTML);
                    if (isBlock) elements.push(`<div style="display:block; height:10px; width:100%;"></div>`);
                    return;
                }
                const safeHtml = node.innerHTML.replace(/<br\s*\/?>/gi, "<br>[SPLIT]").replace(/(\.|\?|!)\s+/g, "$1[SPLIT]");
                const sentences = safeHtml.split("[SPLIT]");
                sentences.forEach((sentence) => {
                    splitPlainTextForPagination(sentence).forEach(chunk => {
                        if (chunk.trim() === "") return;
                        const clone = node.cloneNode(false);
                        clone.innerHTML = chunk.trim() + " ";
                        clone.style.display = "inline";
                        elements.push(clone.outerHTML);
                    });
                });
                if (isBlock) {
                    elements.push(`<div style="display:block; height:10px; width:100%;"></div>`);
                }
            }
        } else if (node.nodeType === 3 && node.textContent.trim() !== "") {
            splitPlainTextForPagination(node.textContent).forEach(chunk => {
                elements.push(`<span style="display:inline;">${chunk.trim()} </span>`);
            });
        }
    });
    return elements;
}

function renderMathInBook(targetElement) {
    const container = targetElement || document.getElementById("book");
    if (!container || typeof window.renderMathInElement !== "function") return;
    try {
        window.renderMathInElement(container, {
            delimiters: [
                { left: "$$", right: "$$", display: true },
                { left: "\\[", right: "\\]", display: true },
                { left: "\\(", right: "\\)", display: false },
                { left: "$", right: "$", display: false }
            ],
            ignoredClasses: ["no-math", "mcq-option-code", "katex-ignore"],
            throwOnError: false,
            strict: "ignore",
            trust: true
        });
    } catch (error) {
        console.warn("KaTeX render failed:", error);
    }
}

// --- 3D Book Pagination & Physics ---
function renderFrBookPages(state) {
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
    tape.className = "front";
    tape.style.visibility = "hidden";
    tape.style.position = "absolute";
    tape.style.top = "0"; tape.style.left = "0";
    tape.style.width = tapeWidth; tape.style.height = "auto";
    tape.style.padding = `${pagePadding}px`;
    document.body.appendChild(tape);

    const finalizedPages = [];
    let currentPageHtml = "";

    for (let i = 0; i < state.rawExamElements.length; i++) {
        let el = state.rawExamElements[i];
        if (typeof el === "string") {
            el = sanitizeInsertedMathHtml(el);
        }

        if (typeof el === "object" && el !== null && el.type === "splittable-table") {
            const tableAttrs = el.attrs || "";
            const headerHtml = el.headerHtml || "";
            const rows = el.rows || [];
            if (rows.length === 0) continue;

            const buildTableHtml = (rowList, isContd) => {
                const contdBadge = isContd ? `<div class="table-continued-badge">(Table continued from previous page)</div>` : "";
                const thead = headerHtml ? `<thead>${headerHtml}</thead>` : "";
                return `<div class="table-wrapper">${contdBadge}<table ${tableAttrs}>${thead}<tbody>${rowList.join("")}</tbody></table></div>`;
            };

            let isContd = false;
            let currentTableRows = [];

            if (currentPageHtml.trim() !== "") {
                const minTestRows = rows.slice(0, Math.min(2, rows.length));
                tape.innerHTML = currentPageHtml + buildTableHtml(minTestRows, false);
                if (tape.scrollHeight > SAFE_HEIGHT) {
                    finalizedPages.push(currentPageHtml);
                    currentPageHtml = "";
                }
            }

            for (let rIdx = 0; rIdx < rows.length; rIdx++) {
                const row = rows[rIdx];
                const testRows = currentTableRows.concat([row]);
                tape.innerHTML = currentPageHtml + buildTableHtml(testRows, isContd);
                if (tape.scrollHeight > SAFE_HEIGHT && currentTableRows.length > 0) {
                    currentPageHtml += buildTableHtml(currentTableRows, isContd);
                    finalizedPages.push(currentPageHtml);
                    currentPageHtml = "";
                    isContd = true;
                    currentTableRows = [row];
                } else {
                    currentTableRows.push(row);
                }
            }

            if (currentTableRows.length > 0) {
                currentPageHtml += buildTableHtml(currentTableRows, isContd);
            }
            continue;
        }

        tape.innerHTML = currentPageHtml + el;
        if (typeof window.renderMathInElement === "function" && typeof el === "string" && (el.indexOf("$$") !== -1 || el.indexOf("$") !== -1 || el.indexOf("\\(") !== -1)) {
            renderMathInBook(tape);
        }

        if (tape.scrollHeight > SAFE_HEIGHT && currentPageHtml !== "") {
            finalizedPages.push(currentPageHtml);
            currentPageHtml = el;
            tape.innerHTML = el;
            if (typeof window.renderMathInElement === "function" && typeof el === "string" && (el.indexOf("$$") !== -1 || el.indexOf("$") !== -1 || el.indexOf("\\(") !== -1)) {
                renderMathInBook(tape);
            }
        } else {
            currentPageHtml += el;
        }
    }
    if (currentPageHtml !== "") finalizedPages.push(currentPageHtml);
    document.body.removeChild(tape);

    let pageCount = 1;
    for (let i = 0; i < finalizedPages.length; i += 2) {
        const frontContent = finalizedPages[i];
        const backContent = finalizedPages[i + 1] || `<div class="header-center" style="margin-top: 50%; color: #999;">[Blank Page]</div>`;
        const pageDiv = document.createElement("div");
        pageDiv.className = "page";
        pageDiv.innerHTML = `
            <div class="front"><div class="page-num">(${pageCount})</div>${frontContent}</div>
            <div class="back"><div class="page-num">(${pageCount + 1})</div><div class="watermark" style="left:20px; right:auto;">CFR1</div>${backContent}</div>
        `;
        bookContainer.appendChild(pageDiv);
        pageCount += 2;
    }
    renderMathInBook(bookContainer);

    // Reapply user MCQ selections
    Object.keys(state.userAnswersMap).forEach(qid => {
        const selectedIdx = state.userAnswersMap[qid];
        const opts = document.querySelectorAll(`.mcq-option[data-qid="${qid}"]`);
        if (opts && opts[selectedIdx]) {
            opts[selectedIdx].classList.add("selected");
            opts[selectedIdx].style.borderColor = "#2563eb";
            if (state.examCompleted && !opts[selectedIdx].classList.contains("correct-ans")) {
                opts[selectedIdx].style.backgroundColor = "#fee2e2";
                opts[selectedIdx].style.borderColor = "#ef4444";
            }
        }
    });

    initFrBookPhysics(state);
}

let _frPages = [];
let _frIsDragging = false;
let _frActivePage = null;
let _frCurrentAngle = 0;
let _frPhysicsBound = false;
let _frTimerInterval = null;

function resetFrZIndexes() {
    _frPages.forEach((page, i) => {
        if (page.classList.contains("flipped")) { page.style.zIndex = i + 1; }
        else { page.style.zIndex = _frPages.length - i; }
    });
}

function updateFrBookPosition() {
    const book = document.getElementById("book");
    if (!book) return;
    const flippedCount = document.querySelectorAll(".page.flipped").length;
    const shift = getComputedStyle(document.documentElement).getPropertyValue("--book-shift").trim() || "225px";
    book.style.transform = (flippedCount === 0) ? "translateX(0px) rotateX(5deg)" : `translateX(${shift}) rotateX(5deg)`;
}

function isFrScrollbarHit(e) {
    let el = e.target;
    while (el && el !== document.body && el !== document.documentElement) {
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        if (el.scrollHeight > el.clientHeight + 1 && (style.overflowY === "auto" || style.overflowY === "scroll")) {
            if (e.clientX >= rect.right - 24 && e.clientX <= rect.right + 4) return true;
        }
        if (el.scrollWidth > el.clientWidth + 1 && (style.overflowX === "auto" || style.overflowX === "scroll")) {
            if (e.clientY >= rect.bottom - 22 && e.clientY <= rect.bottom + 4) return true;
        }
        el = el.parentElement;
    }
    return false;
}

function startFrExamTimer(durationSeconds, onTimeout) {
    if (document.getElementById("exam-timer")) return;

    let totalSeconds = durationSeconds;
    const h0 = Math.floor(totalSeconds / 3600);
    const m0 = Math.floor((totalSeconds % 3600) / 60);
    const s0 = totalSeconds % 60;

    const timerDiv = document.createElement("div");
    timerDiv.id = "exam-timer";
    timerDiv.className = "timer-container";
    timerDiv.innerText = `${pad2(h0)}:${pad2(m0)}:${pad2(s0)}`;
    document.body.appendChild(timerDiv);

    _frTimerInterval = setInterval(() => {
        totalSeconds--;
        const h = Math.floor(totalSeconds / 3600);
        const m = Math.floor((totalSeconds % 3600) / 60);
        const s = totalSeconds % 60;

        timerDiv.innerText = `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
        if (totalSeconds <= 300) timerDiv.classList.add("timer-warning");

        if (totalSeconds <= 0) {
            clearInterval(_frTimerInterval);
            timerDiv.innerText = "TIME UP";
            alert("Time is up! Automatically submitting your paper.");
            if (typeof onTimeout === "function") onTimeout();
        }
    }, 1000);
}

function stopFrExamTimer() {
    if (_frTimerInterval) clearInterval(_frTimerInterval);
    const timerDiv = document.getElementById("exam-timer");
    if (timerDiv) {
        timerDiv.innerText = "SUBMITTED";
        timerDiv.classList.remove("timer-warning");
    }
}

function initFrBookPhysics(state) {
    const book = document.getElementById("book");
    if (!book) return;
    _frPages = Array.from(document.querySelectorAll(".page"));
    resetFrZIndexes();

    if (_frPhysicsBound) return;
    _frPhysicsBound = true;

    startFrExamTimer(state.durationSeconds, state.onTimeout);

    let isPointerDown = false;
    let startX = 0, startY = 0;
    let dragCandidatePage = null;

    document.addEventListener("pointerdown", (e) => {
        if (!e.target.closest(".book")) return;
        if (e.target.closest("button, .mcq-option, a, input, select, .table-wrapper, .katex-display, .math-block, table")) return;
        if (isFrScrollbarHit(e)) return;

        const spineX = book.getBoundingClientRect().left;
        if (e.clientX > spineX) {
            dragCandidatePage = _frPages.find(p => !p.classList.contains("flipped"));
            _frCurrentAngle = 0;
        } else {
            const flippedPages = _frPages.filter(p => p.classList.contains("flipped"));
            dragCandidatePage = flippedPages[flippedPages.length - 1];
            _frCurrentAngle = -180;
        }
        if (!dragCandidatePage) return;
        isPointerDown = true;
        _frIsDragging = false;
        startX = e.clientX;
        startY = e.clientY;
    });

    document.addEventListener("pointermove", (e) => {
        if (!isPointerDown || !dragCandidatePage) return;
        const deltaX = e.clientX - startX;
        const deltaY = e.clientY - startY;

        if (!_frIsDragging) {
            if (Math.abs(deltaY) > 8 && Math.abs(deltaY) >= Math.abs(deltaX)) {
                isPointerDown = false;
                dragCandidatePage = null;
                return;
            }
            if (Math.abs(deltaX) > 12 && Math.abs(deltaX) > Math.abs(deltaY)) {
                _frIsDragging = true;
                _frActivePage = dragCandidatePage;
                _frActivePage.style.transition = "none";
                _frActivePage.style.zIndex = _frPages.length + 5;
            } else {
                return;
            }
        }

        const pageWidth = book.getBoundingClientRect().width;
        let angle = ((e.clientX - book.getBoundingClientRect().left) / pageWidth) * 90 - 90;
        angle = Math.max(-180, Math.min(0, angle));
        _frActivePage.style.transform = `rotateY(${angle}deg)`;
        _frCurrentAngle = angle;
    });

    function finishDrag() {
        if (_frIsDragging && _frActivePage) {
            _frIsDragging = false;
            _frActivePage.style.transition = "transform 0.6s cubic-bezier(0.25, 0.1, 0.25, 1)";
            if (_frCurrentAngle < -90) {
                _frActivePage.style.transform = "rotateY(-180deg)";
                _frActivePage.classList.add("flipped");
            } else {
                _frActivePage.style.transform = "rotateY(0deg)";
                _frActivePage.classList.remove("flipped");
            }
            updateFrBookPosition();
            const targetPage = _frActivePage;
            setTimeout(() => { targetPage.style.transform = ""; resetFrZIndexes(); }, 600);
            _frActivePage = null;
        }
    }

    document.addEventListener("pointerup", () => {
        if (!isPointerDown) return;
        isPointerDown = false;
        finishDrag();
        dragCandidatePage = null;
    });

    document.addEventListener("pointercancel", () => {
        finishDrag();
        isPointerDown = false;
        _frIsDragging = false;
        _frActivePage = null;
        dragCandidatePage = null;
    });

    const nextBtn = document.getElementById("next-btn");
    if (nextBtn) {
        nextBtn.addEventListener("click", () => {
            const unflippedPages = _frPages.filter(p => !p.classList.contains("flipped"));
            if (unflippedPages.length === 0) return;
            const p = unflippedPages[0];
            p.style.transition = "transform 0.6s";
            p.style.zIndex = _frPages.length + 5;
            p.style.transform = "rotateY(-180deg)";
            p.classList.add("flipped");
            updateFrBookPosition();
            setTimeout(() => { p.style.transform = ""; resetFrZIndexes(); }, 600);
        });
    }

    const prevBtn = document.getElementById("prev-btn");
    if (prevBtn) {
        prevBtn.addEventListener("click", () => {
            const flippedPages = _frPages.filter(p => p.classList.contains("flipped"));
            if (flippedPages.length === 0) return;
            const p = flippedPages[flippedPages.length - 1];
            p.style.transition = "transform 0.6s";
            p.style.zIndex = _frPages.length + 5;
            p.style.transform = "rotateY(0deg)";
            p.classList.remove("flipped");
            updateFrBookPosition();
            setTimeout(() => { p.style.transform = ""; resetFrZIndexes(); }, 600);
        });
    }

    window.addEventListener("keydown", (e) => {
        if (state.examCompleted) return;
        if (e.target.closest("input, textarea, select")) return;
        if (e.key === "ArrowRight" || e.key === "PageDown") {
            if (nextBtn) nextBtn.click();
        } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
            if (prevBtn) prevBtn.click();
        }
    });
}

window.addEventListener("load", () => renderMathInBook());
if (typeof window.renderMathInElement !== "function") {
    const katexReadyTimer = setInterval(() => {
        if (typeof window.renderMathInElement === "function") {
            clearInterval(katexReadyTimer);
            renderMathInBook();
        }
    }, 150);
    setTimeout(() => clearInterval(katexReadyTimer), 6000);
}
