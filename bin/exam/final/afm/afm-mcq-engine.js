// ==========================================
// CA FINAL PAPER 2 (AFM) — SHARED MCQ CATALOG, BOOK & REVIEW ENGINE
// Covers all 15 ICAI CA Final AFM Chapters (New Scheme 2027)
// Supports both ICAI Question Bank (pfafmmcq.js) & AI Bank (pf1_21_130317.js)
// ==========================================

const AFM_MCQ_CHAPTER_CATALOG = [
    // Strategy & Risk (Ch 1 - 3)
    {
        num: 1,
        id: "financial_policy",
        name: "Financial Policy and Corporate Strategy",
        module: "Strategy & Risk",
        part: "Strategy & Risk",
        weight: "4-6%",
        core: false,
        keywords: ["financial policy", "corporate strategy", "strategic financial", "corporate finance", "return on equity", "financial markets"]
    },
    {
        num: 2,
        id: "risk_management",
        name: "Risk Management",
        module: "Strategy & Risk",
        part: "Strategy & Risk",
        weight: "4-6%",
        core: false,
        keywords: ["risk management", "value at risk", "var", "credit risk", "stress testing", "enterprise risk"]
    },
    {
        num: 3,
        id: "capital_budgeting",
        name: "Advanced Capital Budgeting Decisions",
        module: "Strategy & Risk",
        part: "Strategy & Risk",
        weight: "12-15%",
        core: true,
        keywords: ["capital budgeting", "real options", "certainty equivalent", "sensitivity analysis", "decision tree", "npv"]
    },

    // Securities & Funds (Ch 4 - 8)
    {
        num: 4,
        id: "security_analysis",
        name: "Security Analysis",
        module: "Securities & Funds",
        part: "Securities & Funds",
        weight: "8-10%",
        core: false,
        keywords: ["security analysis", "fundamental analysis", "technical analysis", "economic analysis", "industry analysis", "moving average", "ema", "dow theory", "elliott wave"]
    },
    {
        num: 5,
        id: "security_valuation",
        name: "Security Valuation",
        module: "Securities & Funds",
        part: "Securities & Funds",
        weight: "12-15%",
        core: true,
        keywords: ["security valuation", "bond valuation", "bond refunding", "dividend discount", "dividend valuation", "convertible", "fixed income", "sustainable growth", "duration"]
    },
    {
        num: 6,
        id: "portfolio_management",
        name: "Portfolio Management",
        module: "Securities & Funds",
        part: "Securities & Funds",
        weight: "15-20%",
        core: true,
        keywords: ["portfolio", "capm", "capital asset pricing", "beta", "sharpe", "treynor", "arbitrage pricing", "apt"]
    },
    {
        num: 7,
        id: "securitization",
        name: "Securitization",
        module: "Securities & Funds",
        part: "Securities & Funds",
        weight: "5-8%",
        core: false,
        keywords: ["securit", "tokenization", "cdo", "pass through", "pay through", "tranche"]
    },
    {
        num: 8,
        id: "mutual_funds",
        name: "Mutual Funds",
        module: "Securities & Funds",
        part: "Securities & Funds",
        weight: "8-10%",
        core: true,
        keywords: ["mutual fund", "side pocketing", "tracking error", "passive investing", "expense ratio", "nav", "etf"]
    },

    // Derivatives & International (Ch 9 - 12)
    {
        num: 9,
        id: "derivatives",
        name: "Derivatives Analysis and Valuation",
        module: "Derivatives & Forex",
        part: "Derivatives & Forex",
        weight: "12-15%",
        core: true,
        keywords: ["derivatives", "black-scholes", "black scholes", "greeks", "cds", "credit default swap", "options", "futures"]
    },
    {
        num: 10,
        id: "forex",
        name: "Foreign Exchange Exposure and Risk Management",
        module: "Derivatives & Forex",
        part: "Derivatives & Forex",
        weight: "15-20%",
        core: true,
        keywords: ["foreign exchange", "forex", "nostro", "vostro", "cross rate", "currency swap", "exchange rate", "money market hedge"]
    },
    {
        num: 11,
        id: "international_finance",
        name: "International Financial Management",
        module: "Derivatives & Forex",
        part: "Derivatives & Forex",
        weight: "6-10%",
        core: false,
        keywords: ["international financial", "international capital", "international finance", "adr", "gdr", "fccb", "eurobond"]
    },
    {
        num: 12,
        id: "interest_rate_risk",
        name: "Interest Rate Risk Management",
        module: "Derivatives & Forex",
        part: "Derivatives & Forex",
        weight: "8-10%",
        core: false,
        keywords: ["interest rate", "fra", "forward rate agreement", "interest rate swap", "swaption", "cap", "floor", "collar"]
    },

    // Valuation & Restructuring (Ch 13 - 15)
    {
        num: 13,
        id: "business_valuation",
        name: "Business Valuation",
        module: "Valuation & M&A",
        part: "Valuation & M&A",
        weight: "12-15%",
        core: true,
        keywords: ["business valuation", "corporate valuation", "fcff", "fcfe", "enterprise value", "economic value added", "eva"]
    },
    {
        num: 14,
        id: "mergers_acquisitions",
        name: "Mergers, Acquisitions and Corporate Restructuring",
        module: "Valuation & M&A",
        part: "Valuation & M&A",
        weight: "12-15%",
        core: true,
        keywords: ["merger", "acquisition", "corporate restructuring", "takeover", "swap ratio", "demerger"]
    },
    {
        num: 15,
        id: "startup_finance",
        name: "Startup Finance",
        module: "Valuation & M&A",
        part: "Valuation & M&A",
        weight: "4-6%",
        core: false,
        keywords: ["startup", "unicorn", "fintech", "venture capital", "angel investor", "pitch deck", "bootstrapping"]
    }
];

function matchAfmMcqChapterFromText(rawText) {
    if (!rawText) return null;
    const text = String(rawText).toLowerCase().trim();
    if (!text) return null;

    // 1. Exact canonical chapter name match
    for (let i = 0; i < AFM_MCQ_CHAPTER_CATALOG.length; i++) {
        if (text === AFM_MCQ_CHAPTER_CATALOG[i].name.toLowerCase()) {
            return AFM_MCQ_CHAPTER_CATALOG[i];
        }
    }

    // 2. Specific phrase matching (most specific first)
    if (/international\s+(?:financial|capital|finance)|\badr\b|\bgdr\b|\bfccb\b|eurobond/i.test(text)) return AFM_MCQ_CHAPTER_CATALOG[10];
    if (/interest\s+rate\s+(?:risk|swap)|\bfra\b|forward\s+rate\s+agreement|swaption|\bcollar\b/i.test(text)) return AFM_MCQ_CHAPTER_CATALOG[11];
    if (/foreign\s+exchange|\bforex\b|cross\s+rate|currency\s+swap|exchange\s+rate|nostro|vostro/i.test(text)) return AFM_MCQ_CHAPTER_CATALOG[9];
    if (/merger|acquisition|corporate\s+restructuring|takeover|swap\s+ratio|demerger/i.test(text)) return AFM_MCQ_CHAPTER_CATALOG[13];
    if (/business\s+valuation|corporate\s+valuation|\bfcff\b|\bfcfe\b|economic\s+value\s+added|\beva\b|enterprise\s+value/i.test(text)) return AFM_MCQ_CHAPTER_CATALOG[12];
    if (/startup|venture\s+capital|angel\s+investor|pitch\s+deck|unicorn|fintech|bootstrapping/i.test(text)) return AFM_MCQ_CHAPTER_CATALOG[14];
    if (/securiti|tokenization|\bcdo\b|pass.through|pay.through|tranche/i.test(text)) return AFM_MCQ_CHAPTER_CATALOG[6];
    if (/mutual\s+fund|\bnav\b|side\s+pocketing|tracking\s+error|passive\s+investing|expense\s+ratio/i.test(text)) return AFM_MCQ_CHAPTER_CATALOG[7];
    if (/derivatives|black.scholes|\bgreeks\b|\bcds\b|\boptions\b|\bfutures\b/i.test(text)) return AFM_MCQ_CHAPTER_CATALOG[8];
    if (/portfolio|\bcapm\b|capital\s+asset\s+pricing|\bbeta\b|arbitrage\s+pricing|\bapt\b|treynor|sharpe/i.test(text)) return AFM_MCQ_CHAPTER_CATALOG[5];
    if (/security\s+valuation|bond\s+valuation|bond\s+refunding|dividend\s+(?:discount|valuation)|convertible|fixed\s+income|sustainable\s+growth/i.test(text)) return AFM_MCQ_CHAPTER_CATALOG[4];
    if (/security\s+analysis|fundamental\s+analysis|technical\s+analysis|economic\s+analysis|industry\s+analysis|moving\s+average|\bema\b|dow\s+theory|elliott\s+wave/i.test(text)) return AFM_MCQ_CHAPTER_CATALOG[3];
    if (/capital\s+budgeting|real\s+options|certainty\s+equivalent|sensitivity\s+analysis/i.test(text)) return AFM_MCQ_CHAPTER_CATALOG[2];
    if (/risk\s+management|value\s+at\s+risk|\bvar\b|credit\s+risk/i.test(text)) return AFM_MCQ_CHAPTER_CATALOG[1];
    if (/financial\s+policy|corporate\s+strategy|strategic\s+financial|corporate\s+finance|return\s+on\s+equity/i.test(text)) return AFM_MCQ_CHAPTER_CATALOG[0];

    return null;
}

function getAllMatchingAfmChapters(item, blockFallback = null) {
    const found = [];
    const seen = new Set();
    const addCh = (ch) => {
        if (ch && !seen.has(ch.id)) {
            seen.add(ch.id);
            found.push(ch);
        }
    };

    const rawLabels = []
        .concat(Array.isArray(item && item.chapter_name) ? item.chapter_name : (item && item.chapter_name ? [item.chapter_name] : []))
        .concat(Array.isArray(item && item.case_chapter) ? item.case_chapter : (item && item.case_chapter ? [item.case_chapter] : []))
        .concat(item && item.chapter ? [item.chapter] : []);

    rawLabels.forEach(lbl => {
        String(lbl || "").split(/[,/]/).forEach(part => addCh(matchAfmMcqChapterFromText(part)));
        addCh(matchAfmMcqChapterFromText(lbl));
    });

    if (found.length === 0 && blockFallback) {
        return getAllMatchingAfmChapters(blockFallback, null);
    }
    return found;
}

function questionMatchesSelectedAfmChapters(q, selectedIds, blockFallback = null) {
    if (!selectedIds || selectedIds.size === 0) return true;
    const hits = getAllMatchingAfmChapters(q, blockFallback);
    return hits.some(ch => selectedIds.has(ch.id));
}

function resolveAfmMcqChapterInfo(item, preferredIds = null) {
    if (!item) return AFM_MCQ_CHAPTER_CATALOG[0];
    const allHits = getAllMatchingAfmChapters(item, null);
    if (preferredIds && preferredIds.size > 0) {
        const scoped = allHits.find(ch => preferredIds.has(ch.id));
        if (scoped) return scoped;
    }
    if (allHits.length > 0) return allHits[0];

    const bodySample = (item.caseText || item.question || "").replace(/<[^>]+>/g, " ").slice(0, 450);
    return matchAfmMcqChapterFromText(bodySample) || AFM_MCQ_CHAPTER_CATALOG[0];
}

function normalizeAfmMcqPool(rawBlocks, sourceTag) {
    if (!Array.isArray(rawBlocks)) return [];
    const seenFp = new Set();
    const out = [];

    rawBlocks.forEach((block, bIdx) => {
        if (!block || !Array.isArray(block.questions) || block.questions.length === 0) return;
        const caseId = block.case_id || `${sourceTag}_CS_${bIdx + 1}`;
        const cleanCase = String(block.caseText || "").replace(/<[^>]+>/g, "").replace(/[^a-z0-9]/gi, "").toLowerCase();
        const q0 = String((block.questions[0] && block.questions[0].question) || "").replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 80);
        const fp = `${cleanCase.slice(0, 80)}|${cleanCase.slice(-80)}|${q0}`;
        if (fp !== "||" && seenFp.has(fp)) return;
        if (fp !== "||") seenFp.add(fp);

        // Namespace question_id so duplicate raw IDs (e.g., afm_MAR25_I_cs1 vs afm_APR25_II_cs1) never collide
        const questions = block.questions.map((q, qIdx) => {
            const rawQid = q.question_id || `Q${qIdx + 1}`;
            const namespacedQid = String(rawQid).startsWith(`${caseId}__`) ? rawQid : `${caseId}__${rawQid}`;
            return Object.assign({}, q, {
                question_id: namespacedQid,
                _source: sourceTag,
                chapter_name: q.chapter_name || (Array.isArray(block.case_chapter) ? block.case_chapter.join(", ") : (block.case_chapter || ""))
            });
        });

        out.push(Object.assign({}, block, {
            case_id: caseId,
            _source: sourceTag,
            questions: questions
        }));
    });

    return out;
}

function getAfmChapterMcqStats(qbRaw, aiRaw) {
    const qbClean = normalizeAfmMcqPool(qbRaw, "QB");
    const aiClean = normalizeAfmMcqPool(aiRaw, "AI");
    const stats = {};
    AFM_MCQ_CHAPTER_CATALOG.forEach(ch => {
        stats[ch.id] = { qbMcqCount: 0, aiMcqCount: 0, mcqCount: 0, scenarioCount: 0 };
    });

    function tally(blocks, key) {
        blocks.forEach(block => {
            const touched = new Set();
            (block.questions || []).forEach(q => {
                const hits = getAllMatchingAfmChapters(q, block);
                hits.forEach(ch => {
                    stats[ch.id][key]++;
                    stats[ch.id].mcqCount++;
                    touched.add(ch.id);
                });
            });
            touched.forEach(id => { stats[id].scenarioCount++; });
        });
    }

    tally(qbClean, "qbMcqCount");
    tally(aiClean, "aiMcqCount");

    return {
        stats: stats,
        qbClean: qbClean,
        aiClean: aiClean,
        totalQbMcqs: qbClean.reduce((s, b) => s + b.questions.length, 0),
        totalAiMcqs: aiClean.reduce((s, b) => s + b.questions.length, 0)
    };
}

// ==========================================
// SHARED BOOK ENGINE, PAGINATION, MATH & REVIEW MODE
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
        if (typeof sessionStorage !== "undefined") {
            sessionStorage.setItem(key, JSON.stringify(Array.from(setObj)));
        }
    } catch (e) {}
}

function getItemSignature(item) {
    if (!item) return "";
    const cleanCase = String(item.caseText || "").replace(/<[^>]+>/g, "").replace(/[^a-z0-9]/gi, "").toLowerCase();
    const q0 = String((item.questions && item.questions[0] && item.questions[0].question) || item.question || "").replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 80);
    return `${cleanCase.slice(0, 80)}|${cleanCase.slice(-80)}|${q0}` || (item.question_id || item.case_id || "");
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

function roundMarksValue(val) {
    const rounded = Math.round(val * 100) / 100;
    return Number.isInteger(rounded) ? rounded : Math.round(val * 10) / 10;
}

function formatMarksLabel(val) {
    const clean = roundMarksValue(val);
    return Number.isInteger(clean) ? String(clean) : clean.toFixed(1);
}

function sanitizeInsertedMathHtml(html = "") {
    if (!html || typeof html !== "string") return html;

    let clean = html
        .replace(/\[cite\s*:\s*\d+\]/gi, "")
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
    const softParts = text.replace(/([,;:])\s+/g, "$1 [SOFT_SPLIT]").split("[SOFT_SPLIT]");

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
            if (/^[₹$€£\s\(\)\d,.\-%—–/]+$/.test(line) || /^nil$/i.test(line) || /^none$/i.test(line) || line === "-") numCount++;
        }
        return numCount > 0 && (numCount / lines.length >= 0.6);
    };

    const amountPattern = /(\b(amount|rs|inr|usd|value|price|cost|rate|tax|total|dr|cr|lakh|crore|million|pv|bal|yield)\b|[₹$€£%])/i;
    const particularsPattern = /\b(particulars?|descs?|details?|narrations?|nature|reasons?|transactions?|items?|security|stock)\b/i;
    const snoPattern = /\b(s\.?\s*no|sl\.?\s*no|sr\.?\s*no)\b/i;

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
        Array.from(row.children).forEach((cell, cIdx) => {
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
        Array.from(row.children).forEach((cell, cIdx) => {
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
            if (row.querySelectorAll("th").length > 0 && !headerDone) headerRows.push(row);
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
                    if (child.nodeType === 1) elements = elements.concat(splitHtmlIntoElements(child.outerHTML));
                    else if (child.nodeType === 3 && child.textContent.trim() !== "") {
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
                safeHtml.split("[SPLIT]").forEach((sentence) => {
                    splitPlainTextForPagination(sentence).forEach(chunk => {
                        if (chunk.trim() === "") return;
                        const clone = node.cloneNode(false);
                        clone.innerHTML = chunk.trim() + " ";
                        clone.style.display = "inline";
                        elements.push(clone.outerHTML);
                    });
                });
                if (isBlock) elements.push(`<div style="display:block; height:10px; width:100%;"></div>`);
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

function renderAfmMcqBookPages(state) {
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
        if (typeof el === "string") el = sanitizeInsertedMathHtml(el);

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
                tape.innerHTML = currentPageHtml + buildTableHtml(rows.slice(0, Math.min(2, rows.length)), false);
                if (tape.scrollHeight > SAFE_HEIGHT) {
                    finalizedPages.push(currentPageHtml);
                    currentPageHtml = "";
                }
            }

            for (let rIdx = 0; rIdx < rows.length; rIdx++) {
                const row = rows[rIdx];
                tape.innerHTML = currentPageHtml + buildTableHtml(currentTableRows.concat([row]), isContd);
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

            if (currentTableRows.length > 0) currentPageHtml += buildTableHtml(currentTableRows, isContd);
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
            <div class="back"><div class="page-num">(${pageCount + 1})</div><div class="watermark" style="left:20px; right:auto;">CAFM2</div>${backContent}</div>
        `;
        bookContainer.appendChild(pageDiv);
        pageCount += 2;
    }
    renderMathInBook(bookContainer);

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

    initAfmMcqBookPhysics(state);
}

let _afmPages = [], _afmIsDragging = false, _afmActivePage = null, _afmCurrentAngle = 0, _afmPhysicsBound = false, _afmTimerInterval = null;

function resetAfmZIndexes() {
    _afmPages.forEach((page, i) => {
        page.style.zIndex = page.classList.contains("flipped") ? i + 1 : _afmPages.length - i;
    });
}

function updateAfmBookPosition() {
    const book = document.getElementById("book");
    if (!book) return;
    const flippedCount = document.querySelectorAll(".page.flipped").length;
    const shift = getComputedStyle(document.documentElement).getPropertyValue("--book-shift").trim() || "225px";
    book.style.transform = (flippedCount === 0) ? "translateX(0px) rotateX(5deg)" : `translateX(${shift}) rotateX(5deg)`;
}

function isAfmScrollbarHit(e) {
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

function startAfmMcqTimer(durationSeconds, onTimeout) {
    if (document.getElementById("exam-timer")) return;
    let totalSeconds = durationSeconds;
    const timerDiv = document.createElement("div");
    timerDiv.id = "exam-timer";
    timerDiv.className = "timer-container";
    timerDiv.innerText = `${pad2(Math.floor(totalSeconds / 3600))}:${pad2(Math.floor((totalSeconds % 3600) / 60))}:${pad2(totalSeconds % 60)}`;
    document.body.appendChild(timerDiv);

    _afmTimerInterval = setInterval(() => {
        totalSeconds--;
        timerDiv.innerText = `${pad2(Math.floor(totalSeconds / 3600))}:${pad2(Math.floor((totalSeconds % 3600) / 60))}:${pad2(totalSeconds % 60)}`;
        if (totalSeconds <= 300) timerDiv.classList.add("timer-warning");
        if (totalSeconds <= 0) {
            clearInterval(_afmTimerInterval);
            timerDiv.innerText = "TIME UP";
            alert("Time is up! Automatically submitting your paper.");
            if (typeof onTimeout === "function") onTimeout();
        }
    }, 1000);
}

function stopAfmMcqTimer() {
    if (_afmTimerInterval) clearInterval(_afmTimerInterval);
    const timerDiv = document.getElementById("exam-timer");
    if (timerDiv) {
        timerDiv.innerText = "SUBMITTED";
        timerDiv.classList.remove("timer-warning");
    }
}

function initAfmMcqBookPhysics(state) {
    const book = document.getElementById("book");
    if (!book) return;
    _afmPages = Array.from(document.querySelectorAll(".page"));
    resetAfmZIndexes();
    if (_afmPhysicsBound) return;
    _afmPhysicsBound = true;

    startAfmMcqTimer(state.durationSeconds, state.onTimeout);

    let isPointerDown = false, startX = 0, startY = 0, dragCandidatePage = null;

    document.addEventListener("pointerdown", (e) => {
        if (!e.target.closest(".book")) return;
        if (e.target.closest("button, .mcq-option, a, input, select, .table-wrapper, .katex-display, .math-block, table")) return;
        if (isAfmScrollbarHit(e)) return;

        const spineX = book.getBoundingClientRect().left;
        if (e.clientX > spineX) {
            dragCandidatePage = _afmPages.find(p => !p.classList.contains("flipped"));
            _afmCurrentAngle = 0;
        } else {
            const flippedPages = _afmPages.filter(p => p.classList.contains("flipped"));
            dragCandidatePage = flippedPages[flippedPages.length - 1];
            _afmCurrentAngle = -180;
        }
        if (!dragCandidatePage) return;
        isPointerDown = true; _afmIsDragging = false; startX = e.clientX; startY = e.clientY;
    });

    document.addEventListener("pointermove", (e) => {
        if (!isPointerDown || !dragCandidatePage) return;
        const deltaX = e.clientX - startX, deltaY = e.clientY - startY;
        if (!_afmIsDragging) {
            if (Math.abs(deltaY) > 8 && Math.abs(deltaY) >= Math.abs(deltaX)) {
                isPointerDown = false; dragCandidatePage = null; return;
            }
            if (Math.abs(deltaX) > 12 && Math.abs(deltaX) > Math.abs(deltaY)) {
                _afmIsDragging = true;
                _afmActivePage = dragCandidatePage;
                _afmActivePage.style.transition = "none";
                _afmActivePage.style.zIndex = _afmPages.length + 5;
            } else return;
        }
        const pageWidth = book.getBoundingClientRect().width;
        const angle = Math.max(-180, Math.min(0, ((e.clientX - book.getBoundingClientRect().left) / pageWidth) * 90 - 90));
        _afmActivePage.style.transform = `rotateY(${angle}deg)`;
        _afmCurrentAngle = angle;
    });

    function finishDrag() {
        if (_afmIsDragging && _afmActivePage) {
            _afmIsDragging = false;
            _afmActivePage.style.transition = "transform 0.6s cubic-bezier(0.25, 0.1, 0.25, 1)";
            if (_afmCurrentAngle < -90) { _afmActivePage.style.transform = "rotateY(-180deg)"; _afmActivePage.classList.add("flipped"); }
            else { _afmActivePage.style.transform = "rotateY(0deg)"; _afmActivePage.classList.remove("flipped"); }
            updateAfmBookPosition();
            const target = _afmActivePage;
            setTimeout(() => { target.style.transform = ""; resetAfmZIndexes(); }, 600);
            _afmActivePage = null;
        }
    }

    document.addEventListener("pointerup", () => { if (!isPointerDown) return; isPointerDown = false; finishDrag(); dragCandidatePage = null; });
    document.addEventListener("pointercancel", () => { finishDrag(); isPointerDown = false; _afmIsDragging = false; _afmActivePage = null; dragCandidatePage = null; });

    const nextBtn = document.getElementById("next-btn");
    if (nextBtn) nextBtn.addEventListener("click", () => {
        const p = _afmPages.find(pg => !pg.classList.contains("flipped"));
        if (!p) return;
        p.style.transition = "transform 0.6s"; p.style.zIndex = _afmPages.length + 5;
        p.style.transform = "rotateY(-180deg)"; p.classList.add("flipped");
        updateAfmBookPosition(); setTimeout(() => { p.style.transform = ""; resetAfmZIndexes(); }, 600);
    });

    const prevBtn = document.getElementById("prev-btn");
    if (prevBtn) prevBtn.addEventListener("click", () => {
        const flipped = _afmPages.filter(pg => pg.classList.contains("flipped"));
        if (!flipped.length) return;
        const p = flipped[flipped.length - 1];
        p.style.transition = "transform 0.6s"; p.style.zIndex = _afmPages.length + 5;
        p.style.transform = "rotateY(0deg)"; p.classList.remove("flipped");
        updateAfmBookPosition(); setTimeout(() => { p.style.transform = ""; resetAfmZIndexes(); }, 600);
    });

    window.addEventListener("keydown", (e) => {
        if (state.examCompleted) return;
        if (e.target.closest("input, textarea, select")) return;
        if (e.key === "ArrowRight" || e.key === "PageDown") { if (nextBtn) nextBtn.click(); }
        else if (e.key === "ArrowLeft" || e.key === "PageUp") { if (prevBtn) prevBtn.click(); }
    });
}

function computeAfmMcqWeightage({ selectedMCQs, part1TotalMarks, activeChapters }) {
    const map = {};
    AFM_MCQ_CHAPTER_CATALOG.forEach(ch => {
        map[ch.num] = { num: ch.num, id: ch.id, name: ch.name, mcqMarks: 0, descMarks: 0, totalMarks: 0, refs: [] };
    });

    const preferredIds = Array.isArray(activeChapters) && activeChapters.length > 0
        ? new Set(activeChapters.map(c => c.id))
        : null;

    let runningNum = 0;
    (selectedMCQs || []).forEach(block => {
        const caseCh = resolveAfmMcqChapterInfo(block, preferredIds);
        (block.questions || []).forEach(q => {
            runningNum++;
            const m = Number(q.marks) || 1;
            const qCh = (q.chapter_name || q.chapter) ? resolveAfmMcqChapterInfo(q, preferredIds) : caseCh;
            map[qCh.num].mcqMarks += m;
            map[qCh.num].refs.push(`Q${runningNum}`);
        });
    });

    let total = 0;
    const rows = [];
    const zeroChapters = [];
    AFM_MCQ_CHAPTER_CATALOG.forEach(ch => {
        const e = map[ch.num];
        e.mcqMarks = roundMarksValue(e.mcqMarks);
        e.totalMarks = e.mcqMarks;
        if (e.totalMarks > 0) { total += e.totalMarks; rows.push(e); }
        else zeroChapters.push(e);
    });
    total = roundMarksValue(total);
    rows.sort((a, b) => b.totalMarks !== a.totalMarks ? b.totalMarks - a.totalMarks : a.num - b.num);
    rows.forEach(r => { r.sharePct = total > 0 ? Math.round((r.totalMarks / total) * 1000) / 10 : 0; });

    return { rows, zeroChapters, totalMcqMarks: total, totalDescMarks: 0, totalPaperMarks: total || part1TotalMarks };
}

function formatAfmRichHtml(html) {
    if (!html || typeof html !== "string") return "";
    const temp = document.createElement("div");
    temp.innerHTML = sanitizeInsertedMathHtml(html);
    Array.from(temp.querySelectorAll("table")).forEach(table => {
        formatTableForDisplay(table);
        if (!table.parentElement || !table.parentElement.classList.contains("table-wrapper")) {
            const w = document.createElement("div");
            w.className = "table-wrapper";
            table.parentNode.insertBefore(w, table);
            w.appendChild(table);
        }
    });
    return temp.innerHTML;
}

function renderAfmMcqReviewMode(config) {
    const {
        examTitle = "CA Final AFM — MCQs Only Review",
        examSubtitle = "",
        examDate = "",
        totalPaperAttemptMarks = 30,
        part1TotalMarks = 30,
        selectedMCQs = [],
        userAnswersMap = {},
        activeChapters = null,
        actions = []
    } = config || {};

    document.body.classList.add("review-mode");
    const prevBtn = document.getElementById("prev-btn");
    const nextBtn = document.getElementById("next-btn");
    const bookWrapper = document.querySelector(".book-wrapper");
    if (prevBtn) prevBtn.style.display = "none";
    if (nextBtn) nextBtn.style.display = "none";
    if (bookWrapper) bookWrapper.style.display = "none";

    let reviewRoot = document.getElementById("solutions-review-root");
    if (!reviewRoot) {
        reviewRoot = document.createElement("div");
        reviewRoot.id = "solutions-review-root";
        reviewRoot.className = "solutions-review-root";
        document.body.appendChild(reviewRoot);
    }

    const preferredIds = Array.isArray(activeChapters) && activeChapters.length > 0
        ? new Set(activeChapters.map(c => c.id))
        : null;

    let totalMcqQs = 0, attemptedMcqQs = 0, correctMcqQs = 0, scoredMcqMarks = 0;
    (selectedMCQs || []).forEach(block => {
        (block.questions || []).forEach(q => {
            const m = Number(q.marks) || 1;
            totalMcqQs++;
            const userIdx = userAnswersMap[q.question_id];
            if (userIdx !== undefined && userIdx !== null) {
                attemptedMcqQs++;
                if (userIdx === q.answer) { correctMcqQs++; scoredMcqMarks += m; }
            }
        });
    });
    const mcqAccuracyPct = totalMcqQs > 0 ? Math.round((correctMcqQs / totalMcqQs) * 100) : 0;
    const weightage = computeAfmMcqWeightage({ selectedMCQs, part1TotalMarks, activeChapters });

    const scopeTagsHtml = Array.isArray(activeChapters) && activeChapters.length > 0
        ? `<div class="review-scope-tags">${activeChapters.map(c => `<span class="chapter-pill">Ch ${c.num}: ${c.name}</span>`).join("")}</div>`
        : "";

    const actionBtnsHtml = actions.map((act, idx) => {
        const cls = act.variant === "secondary" ? "review-btn review-btn-secondary" : "review-btn review-btn-primary";
        if (act.href) return `<button type="button" class="${cls}" onclick="window.location.href='${act.href}'">${act.label}</button>`;
        return `<button type="button" class="${cls}" data-review-action="${idx}">${act.label}</button>`;
    }).join("");

    const weightageRowsHtml = weightage.rows.map(row => `
        <tr>
            <td class="col-chap">
                <div class="chap-name-cell">
                    <span class="chap-num-badge">Ch ${row.num}</span>
                    <div>
                        <div class="chap-title-text">${row.name}</div>
                        ${row.refs.length ? `<div class="chap-refs-text">${row.refs.join(", ")}</div>` : ""}
                    </div>
                </div>
            </td>
            <td class="col-num">${formatMarksLabel(row.mcqMarks)} M</td>
            <td class="col-num">&ndash;</td>
            <td class="col-num"><strong>${formatMarksLabel(row.totalMarks)} M</strong></td>
            <td class="col-share">
                <div class="weightage-share-wrap">
                    <div class="weightage-bar-track"><div class="weightage-bar-fill" style="width:${Math.min(100, row.sharePct)}%;"></div></div>
                    <span class="weightage-pct-text">${row.sharePct}%</span>
                </div>
            </td>
        </tr>
    `).join("");

    const filteredZeroChapters = preferredIds
        ? weightage.zeroChapters.filter(c => preferredIds.has(c.id))
        : weightage.zeroChapters;
    const zeroChapHtml = filteredZeroChapters.length > 0
        ? `<div class="zero-chap-note"><strong>Not asked in this paper (0 Marks):</strong> ${filteredZeroChapters.map(c => `Ch ${c.num} ${c.name}`).join(" &bull; ")}</div>`
        : "";

    let runningIdx = 0;
    const scenariosHtml = (selectedMCQs || []).map((block, bIdx) => {
        const caseCh = resolveAfmMcqChapterInfo(block, preferredIds);
        const srcBadge = block._source === "AI" ? `<span class="type-pill">AI Bank</span>` : `<span class="choice-pill">ICAI QB</span>`;
        const qs = block.questions || [];
        const caseMarks = qs.reduce((s, q) => s + (Number(q.marks) || 1), 0);
        const caseBodyHtml = formatAfmRichHtml(prepareCaseStudyHtml(block.caseText || ""));

        const questionsHtml = qs.map(q => {
            runningIdx++;
            const m = Number(q.marks) || 1;
            const qCh = (q.chapter_name || q.chapter) ? resolveAfmMcqChapterInfo(q, preferredIds) : caseCh;
            const userIdx = userAnswersMap[q.question_id];
            const statusBadge = (userIdx === undefined || userIdx === null)
                ? `<span class="status-pill status-unattempted">Not Attempted</span>`
                : (userIdx === q.answer
                    ? `<span class="status-pill status-correct">&#10003; Correct (+${formatMarksLabel(m)} M)</span>`
                    : `<span class="status-pill status-wrong">&#10007; Incorrect</span>`);

            const optionsHtml = (q.options || []).map((opt, optIdx) => {
                const isCorrect = optIdx === q.answer;
                const isSelected = userIdx === optIdx;
                let cls = "review-mcq-option", tag = "";
                if (isCorrect) {
                    cls += " is-correct";
                    tag = isSelected ? `<span class="opt-tag opt-tag-correct">&#10003; Your Answer (Correct)</span>` : `<span class="opt-tag opt-tag-correct">&#10003; Correct Answer</span>`;
                } else if (isSelected) {
                    cls += " is-wrong";
                    tag = `<span class="opt-tag opt-tag-wrong">&#10007; Your Selection</span>`;
                }
                return `<div class="${cls}"><span class="opt-letter">${String.fromCharCode(65 + optIdx)}.</span><span class="opt-body">${sanitizeInsertedMathHtml(opt)}</span>${tag}</div>`;
            }).join("");

            const correctLetter = String.fromCharCode(65 + q.answer);
            const correctOptText = q.options && q.options[q.answer] ? sanitizeInsertedMathHtml(q.options[q.answer]) : "";
            const explHtml = q.explanation ? `<div class="mcq-explanation"><strong>Explanation:</strong> ${formatExplanationHtml(q.explanation)}</div>` : "";

            return `
                <div class="review-mcq-item">
                    <div class="review-mcq-top">
                        <div class="review-mcq-meta">
                            <span class="q-badge">Q${runningIdx}</span>
                            <span class="marks-pill">${formatMarksLabel(m)} ${m === 1 ? "Mark" : "Marks"}</span>
                            <span class="chapter-pill">Ch ${qCh.num}: ${qCh.name}</span>
                        </div>
                        ${statusBadge}
                    </div>
                    <div class="review-mcq-question">${formatQuestionText(q.question)}</div>
                    <div class="review-mcq-options">${optionsHtml}</div>
                    <div class="review-answer-box">
                        <div><strong>Correct Answer:</strong> Option ${correctLetter} &ndash; ${correctOptText}</div>
                        ${explHtml}
                    </div>
                </div>
            `;
        }).join("");

        return `
            <article class="review-card">
                <div class="review-card-header">
                    <div class="review-card-title-group">
                        <h3>Case Scenario ${bIdx + 1}</h3>
                        <span class="chapter-pill">Ch ${caseCh.num}: ${caseCh.name}</span>
                        ${srcBadge}
                    </div>
                    <span class="marks-pill">${formatMarksLabel(caseMarks)} Marks</span>
                </div>
                <div class="review-case-body">${caseBodyHtml}</div>
                <div class="review-mcq-list">${questionsHtml}</div>
            </article>
        `;
    }).join("");

    reviewRoot.innerHTML = `
        <header class="review-header-card">
            <div class="review-header-top">
                <div>
                    <div class="review-eyebrow">SUBMITTED &bull; FULL QUESTION PAPER &amp; SOLUTIONS</div>
                    <h1>${examTitle}</h1>
                    ${examSubtitle ? `<div class="review-subtitle">${examSubtitle}</div>` : ""}
                    ${examDate ? `<div class="review-date">Paper Date: ${examDate} &bull; Maximum Marks: ${formatMarksLabel(totalPaperAttemptMarks)}</div>` : ""}
                    ${scopeTagsHtml}
                </div>
                <div class="review-actions-bar">${actionBtnsHtml}</div>
            </div>
            <div class="review-jump-links">
                <a href="#review-weightage">Chapter Weightage</a>
                <a href="#review-part1">MCQs (${totalMcqQs}Q &bull; ${formatMarksLabel(part1TotalMarks)}M)</a>
            </div>
        </header>

        <section class="review-score-grid">
            <div class="score-stat-card">
                <div class="score-stat-label">MCQ Score</div>
                <div class="score-stat-value">${formatMarksLabel(scoredMcqMarks)} / ${formatMarksLabel(part1TotalMarks)} Marks</div>
                <div class="score-stat-sub">${correctMcqQs} of ${totalMcqQs} correct (${mcqAccuracyPct}%) &bull; ${attemptedMcqQs} attempted</div>
            </div>
            <div class="score-stat-card">
                <div class="score-stat-label">Questions Attempted</div>
                <div class="score-stat-value">${attemptedMcqQs} / ${totalMcqQs}</div>
                <div class="score-stat-sub">${totalMcqQs - attemptedMcqQs} unattempted &bull; Case Scenario MCQ Exam</div>
            </div>
            <div class="score-stat-card">
                <div class="score-stat-label">Chapters Covered</div>
                <div class="score-stat-value">${weightage.rows.length} ${weightage.rows.length === 1 ? "Chapter" : "Chapters"}</div>
                <div class="score-stat-sub">Total paper pool: ${formatMarksLabel(weightage.totalPaperMarks)} Marks</div>
            </div>
        </section>

        <section id="review-weightage" class="weightage-card">
            <div class="weightage-header">
                <div>
                    <h2>Question Paper Chapter Weightage</h2>
                    <p>Marks allotted to each selected AFM chapter across the generated MCQ paper.</p>
                </div>
                <span class="marks-pill">Total Paper: ${formatMarksLabel(weightage.totalPaperMarks)} Marks</span>
            </div>
            <div class="table-wrapper">
                <table class="weightage-table">
                    <thead>
                        <tr>
                            <th style="text-align:left;">Chapter</th>
                            <th>Part I (MCQ)</th>
                            <th>Part II (Desc)</th>
                            <th>Total Marks</th>
                            <th>Paper Share</th>
                        </tr>
                    </thead>
                    <tbody>${weightageRowsHtml}</tbody>
                    <tfoot>
                        <tr>
                            <td style="text-align:left;"><strong>Total Question Paper Pool</strong></td>
                            <td class="col-num"><strong>${formatMarksLabel(weightage.totalMcqMarks)} M</strong></td>
                            <td class="col-num"><strong>0 M</strong></td>
                            <td class="col-num"><strong>${formatMarksLabel(weightage.totalPaperMarks)} M</strong></td>
                            <td class="col-num"><strong>100%</strong></td>
                        </tr>
                    </tfoot>
                </table>
            </div>
            ${zeroChapHtml}
        </section>

        <section id="review-part1" class="review-section">
            <div class="review-section-header">
                <h2>Part I &ndash; Multiple Choice Questions (${formatMarksLabel(part1TotalMarks)} Marks)</h2>
                <p>Case scenarios, questions, your selections, and step-by-step explanations.</p>
            </div>
            ${scenariosHtml}
        </section>

        <footer class="review-footer-actions">${actionBtnsHtml}</footer>
    `;

    actions.forEach((act, idx) => {
        if (!act.href && typeof act.onClick === "function") {
            reviewRoot.querySelectorAll(`[data-review-action="${idx}"]`).forEach(btn => {
                btn.addEventListener("click", act.onClick);
            });
        }
    });

    renderMathInBook(reviewRoot);
    window.scrollTo({ top: 0, behavior: "smooth" });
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
