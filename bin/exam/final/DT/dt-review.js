// ==========================================
// DT CHAPTER CATALOG, MATCHER & SHARED REVIEW ENGINE
// Covers all 28 ICAI CA Final Paper 4 (Direct Tax & Int. Taxation) Chapters
// Aligned with May & Nov 2027 Study Material (Modules 1–4)
// ==========================================

const DT_CHAPTER_CATALOG = [
    // Module 1 (Ch 1 - 8)
    { num: 1, id: "basic_concepts", name: "Basic Concepts", module: "Module 1 • Income Heads", part: "Direct Tax", weight: "2-4%", core: false },
    { num: 2, id: "exempt_incomes", name: "Incomes which do not form part of Total Income", module: "Module 1 • Income Heads", part: "Direct Tax", weight: "2-4%", core: false },
    { num: 3, id: "pgbp", name: "Profits and Gains of Business or Profession", module: "Module 1 • Income Heads", part: "Direct Tax", weight: "10-14%", core: true },
    { num: 4, id: "capital_gains", name: "Capital Gains", module: "Module 1 • Income Heads", part: "Direct Tax", weight: "8-12%", core: true },
    { num: 5, id: "ifos", name: "Income from Other Sources", module: "Module 1 • Income Heads", part: "Direct Tax", weight: "3-5%", core: false },
    { num: 6, id: "clubbing_of_income", name: "Income of Other Persons included in Assessee's Total Income", module: "Module 1 • Income Heads", part: "Direct Tax", weight: "1-3%", core: false },
    { num: 7, id: "set_off_carry_forward", name: "Aggregation of Income, Set Off or Carry Forward of Losses", module: "Module 1 • Income Heads", part: "Direct Tax", weight: "3-5%", core: false },
    { num: 8, id: "deductions_gti", name: "Deductions from Gross Total Income", module: "Module 1 • Income Heads", part: "Direct Tax", weight: "4-6%", core: false },

    // Module 2 (Ch 9 - 12)
    { num: 9, id: "assessment_of_entities", name: "Assessment of Various Entities", module: "Module 2 • Entities & Digital", part: "Direct Tax", weight: "10-14%", core: true },
    { num: 10, id: "trusts_special_entities", name: "Assessment of Trusts and Institutions, Political Parties and Other Special Entities", module: "Module 2 • Entities & Digital", part: "Direct Tax", weight: "6-10%", core: true },
    { num: 11, id: "tax_planning_gaar", name: "Tax Planning, Tax Avoidance and Tax Evasion", module: "Module 2 • Entities & Digital", part: "Direct Tax", weight: "3-5%", core: false },
    { num: 12, id: "digital_transactions", name: "Taxation of Digital Transactions", module: "Module 2 • Entities & Digital", part: "Direct Tax", weight: "4-6%", core: true },

    // Module 3 (Ch 13 - 20)
    { num: 13, id: "tds_tcs_recovery", name: "Deduction, Collection and Recovery of Tax", module: "Module 3 • Procedures", part: "Direct Tax", weight: "8-12%", core: true },
    { num: 14, id: "income_tax_authorities", name: "Income Tax Authorities", module: "Module 3 • Procedures", part: "Direct Tax", weight: "3-5%", core: false },
    { num: 15, id: "assessment_procedure", name: "Assessment Procedure", module: "Module 3 • Procedures", part: "Direct Tax", weight: "6-10%", core: true },
    { num: 16, id: "appeals_and_revision", name: "Appeals and Revision", module: "Module 3 • Procedures", part: "Direct Tax", weight: "5-8%", core: true },
    { num: 17, id: "dispute_resolution", name: "Dispute Resolution", module: "Module 3 • Procedures", part: "Direct Tax", weight: "2-4%", core: false },
    { num: 18, id: "miscellaneous_provisions", name: "Miscellaneous Provisions", module: "Module 3 • Procedures", part: "Direct Tax", weight: "2-4%", core: false },
    { num: 19, id: "penalties_unethical", name: "Provisions to Counteract Unethical Tax Practices", module: "Module 3 • Procedures", part: "Direct Tax", weight: "4-6%", core: false },
    { num: 20, id: "tax_audit_ethics", name: "Tax Audit and Ethical Compliances", module: "Module 3 • Procedures", part: "Direct Tax", weight: "2-4%", core: false },

    // Module 4 (Ch 21 - 28)
    { num: 21, id: "non_resident_taxation", name: "Non Resident Taxation", module: "Module 4 • Int. Tax", part: "Int. Tax", weight: "10-14%", core: true },
    { num: 22, id: "double_taxation_relief", name: "Double Taxation Relief", module: "Module 4 • Int. Tax", part: "Int. Tax", weight: "5-8%", core: true },
    { num: 23, id: "advance_rulings", name: "Advance Rulings", module: "Module 4 • Int. Tax", part: "Int. Tax", weight: "2-4%", core: false },
    { num: 24, id: "transfer_pricing", name: "Transfer Pricing", module: "Module 4 • Int. Tax", part: "Int. Tax", weight: "8-12%", core: true },
    { num: 25, id: "beps", name: "Fundamentals of Base Erosion and Profit Shifting (BEPS)", module: "Module 4 • Int. Tax", part: "Int. Tax", weight: "2-4%", core: false },
    { num: 26, id: "tax_treaties", name: "Application and Interpretation of Tax Treaties", module: "Module 4 • Int. Tax", part: "Int. Tax", weight: "3-5%", core: false },
    { num: 27, id: "model_tax_conventions", name: "Overview of Model Tax Conventions", module: "Module 4 • Int. Tax", part: "Int. Tax", weight: "2-4%", core: false },
    { num: 28, id: "latest_int_tax", name: "Latest Developments in International Taxation", module: "Module 4 • Int. Tax", part: "Int. Tax", weight: "2-4%", core: false }
];

function getDtBlockFingerprint(block) {
    if (!block) return "";
    const cleanCase = String(block.caseText || "").replace(/<[^>]+>/g, "").replace(/[^a-z0-9]/gi, "").toLowerCase();
    const firstQ = (block.questions && block.questions[0] && block.questions[0].question) || "";
    const cleanQ0 = String(firstQ).replace(/<[^>]+>/g, "").replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 80);
    return `${cleanCase.slice(0, 80)}|${cleanCase.slice(-80)}|${cleanQ0}`;
}

function deduplicateDtMcqBlocks(rawBlocks) {
    if (!Array.isArray(rawBlocks)) return [];
    const seenIds = new Set();
    const seenFp = new Set();
    const kept = [];
    rawBlocks.forEach(block => {
        if (!block || !Array.isArray(block.questions) || block.questions.length === 0) return;
        const fp = getDtBlockFingerprint(block);
        if ((block.case_id && seenIds.has(block.case_id)) || (fp && seenFp.has(fp))) return;
        if (block.case_id) seenIds.add(block.case_id);
        if (fp) seenFp.add(fp);
        kept.push(block);
    });
    return kept;
}

function matchDtChapterFromText(rawText) {
    if (!rawText) return null;
    const text = String(rawText).toLowerCase().trim();
    if (!text) return null;

    for (let i = 0; i < DT_CHAPTER_CATALOG.length; i++) {
        if (text === DT_CHAPTER_CATALOG[i].name.toLowerCase()) return DT_CHAPTER_CATALOG[i];
    }

    if (/transfer pricing|secondary adjustment|primary adjustment|arm'?s length|associated enterprise|section 92|section 94b|interest limitation|international transaction/i.test(text)) return DT_CHAPTER_CATALOG[23];
    if (/double taxation|\bdtaa\b/i.test(text)) return DT_CHAPTER_CATALOG[21];
    if (/advance ruling|\bbar\b/i.test(text)) return DT_CHAPTER_CATALOG[22];
    if (/\bbeps\b|base erosion/i.test(text)) return DT_CHAPTER_CATALOG[24];
    if (/model tax convention/i.test(text)) return DT_CHAPTER_CATALOG[26];
    if (/interpretation of tax treaties|tax treaty/i.test(text)) return DT_CHAPTER_CATALOG[25];
    if (/equalisation levy|virtual digital asset|\bvda\b|digital transaction/i.test(text)) return DT_CHAPTER_CATALOG[11];
    if (/penalty|penalties|under-reported|misreported|270a|270aa|271fa|immunity from penalty|unethical tax/i.test(text)) return DT_CHAPTER_CATALOG[18];
    if (/dispute resolution panel|\bdrp\b|section 144c|appeals?|revision/i.test(text)) return DT_CHAPTER_CATALOG[15];
    if (/survey|impounding of books|powers of income-tax authority|income tax authorities/i.test(text)) return DT_CHAPTER_CATALOG[13];
    if (/processing of return|section 143\(1\)|reassessment|section 147|section 148a|return of income|statement of financial transaction|\bsft\b|assessment procedure/i.test(text)) return DT_CHAPTER_CATALOG[14];
    if (/\btds\b|\btcs\b|tax deduction at source|section 194|recovery of tax/i.test(text)) return DT_CHAPTER_CATALOG[12];
    if (/business trust|\breit\b|pass through|115baa|mat\b|amt\b|various entities/i.test(text)) return DT_CHAPTER_CATALOG[8];
    if (/trusts? and institutions|political part|charitable/i.test(text)) return DT_CHAPTER_CATALOG[9];
    if (/tax evasion|tax avoidance|tax planning|\bgaar\b/i.test(text)) return DT_CHAPTER_CATALOG[10];
    if (/non[- ]resident|chapter xii-a|section 115a|royalty/i.test(text)) return DT_CHAPTER_CATALOG[20];
    if (/capital gains?|section 112a/i.test(text)) return DT_CHAPTER_CATALOG[3];
    if (/business reorganisation|depreciation|section 35dda|\bpgbp\b/i.test(text)) return DT_CHAPTER_CATALOG[2];
    if (/deductions?/i.test(text)) return DT_CHAPTER_CATALOG[7];
    if (/dividend|other sources|\bifos\b/i.test(text)) return DT_CHAPTER_CATALOG[4];
    if (/tax audit/i.test(text)) return DT_CHAPTER_CATALOG[19];
    if (/computation of total income|tax liability|basic concepts/i.test(text)) return DT_CHAPTER_CATALOG[0];

    return null;
}

function getAllMatchingDtChapters(item, blockFallback = null) {
    const found = [];
    const seen = new Set();
    const addCh = (ch) => { if (ch && !seen.has(ch.id)) { seen.add(ch.id); found.push(ch); } };

    const labels = []
        .concat(Array.isArray(item && item.chapter_name) ? item.chapter_name : (item && item.chapter_name ? [item.chapter_name] : []))
        .concat(Array.isArray(item && item.case_chapter) ? item.case_chapter : (item && item.case_chapter ? [item.case_chapter] : []));

    labels.forEach(lbl => {
        String(lbl || "").split(/[,/]/).forEach(part => addCh(matchDtChapterFromText(part)));
        addCh(matchDtChapterFromText(lbl));
    });

    if (found.length === 0 && blockFallback) return getAllMatchingDtChapters(blockFallback, null);
    return found;
}

function questionMatchesSelectedDtChapters(q, selectedIds, blockFallback = null) {
    if (!selectedIds || selectedIds.size === 0) return true;
    return getAllMatchingDtChapters(q, blockFallback).some(ch => selectedIds.has(ch.id));
}

function resolveDtChapterInfo(item, preferredIds = null) {
    if (!item) return DT_CHAPTER_CATALOG[0];
    const allHits = getAllMatchingDtChapters(item, null);
    if (preferredIds && preferredIds.size > 0) {
        const scoped = allHits.find(ch => preferredIds.has(ch.id));
        if (scoped) return scoped;
    }
    if (allHits.length > 0) return allHits[0];
    const bodySample = (item.caseText || item.question || "").replace(/<[^>]+>/g, " ").slice(0, 450);
    return matchDtChapterFromText(bodySample) || DT_CHAPTER_CATALOG[0];
}

function getDtChapterMcqStats(rawBlocks) {
    const cleanBlocks = deduplicateDtMcqBlocks(rawBlocks);
    const stats = {};
    DT_CHAPTER_CATALOG.forEach(ch => { stats[ch.id] = { mcqCount: 0, scenarioCount: 0 }; });
    cleanBlocks.forEach(block => {
        const touched = new Set();
        (block.questions || []).forEach(q => {
            getAllMatchingDtChapters(q, block).forEach(ch => { stats[ch.id].mcqCount++; touched.add(ch.id); });
        });
        touched.forEach(id => { stats[id].scenarioCount++; });
    });
    return { stats, uniqueScenarios: cleanBlocks.length, uniqueMcqs: cleanBlocks.reduce((s, b) => s + (b.questions || []).length, 0) };
}

function roundMarksValue(val) { const r = Math.round(val * 100) / 100; return Number.isInteger(r) ? r : Math.round(val * 10) / 10; }
function formatMarksLabel(val) { const c = roundMarksValue(val); return Number.isInteger(c) ? String(c) : c.toFixed(1); }

function computeDtPaperWeightage({ selectedMCQs, part1TotalMarks, activeChapters }) {
    const map = {};
    DT_CHAPTER_CATALOG.forEach(ch => { map[ch.num] = { num: ch.num, id: ch.id, name: ch.name, mcqMarks: 0, descMarks: 0, totalMarks: 0, refs: [] }; });
    const preferredIds = Array.isArray(activeChapters) && activeChapters.length > 0 ? new Set(activeChapters.map(c => c.id)) : null;
    let runningNum = 0;
    (selectedMCQs || []).forEach(block => {
        const caseCh = resolveDtChapterInfo(block, preferredIds);
        (block.questions || []).forEach(q => {
            runningNum++;
            const m = Number(q.marks) || 1;
            const qCh = (q.chapter_name || q.chapter) ? resolveDtChapterInfo(q, preferredIds) : caseCh;
            map[qCh.num].mcqMarks += m; map[qCh.num].refs.push(`Q${runningNum}`);
        });
    });
    let total = 0; const rows = [], zeroChapters = [];
    DT_CHAPTER_CATALOG.forEach(ch => {
        const e = map[ch.num]; e.mcqMarks = roundMarksValue(e.mcqMarks); e.totalMarks = e.mcqMarks;
        if (e.totalMarks > 0) { total += e.totalMarks; rows.push(e); } else zeroChapters.push(e);
    });
    total = roundMarksValue(total);
    rows.sort((a, b) => b.totalMarks !== a.totalMarks ? b.totalMarks - a.totalMarks : a.num - b.num);
    rows.forEach(r => { r.sharePct = total > 0 ? Math.round((r.totalMarks / total) * 1000) / 10 : 0; });
    return { rows, zeroChapters, totalMcqMarks: total, totalDescMarks: 0, totalPaperMarks: total || part1TotalMarks };
}

function formatDtRichHtml(html) {
    if (!html || typeof html !== "string") return "";
    const temp = document.createElement("div");
    temp.innerHTML = (typeof sanitizeInsertedMathHtml === "function") ? sanitizeInsertedMathHtml(html) : html;
    Array.from(temp.querySelectorAll("table")).forEach(table => {
        if (typeof formatTableForDisplay === "function") formatTableForDisplay(table);
        if (!table.parentElement || !table.parentElement.classList.contains("table-wrapper")) {
            const w = document.createElement("div"); w.className = "table-wrapper"; table.parentNode.insertBefore(w, table); w.appendChild(table);
        }
    });
    return temp.innerHTML;
}

function renderDtReviewMode(config) {
    const {
        examTitle = "CA Final DT — MCQs Only Review", examSubtitle = "", examDate = "",
        totalPaperAttemptMarks = 30, part1TotalMarks = 30, selectedMCQs = [], userAnswersMap = {}, activeChapters = null, actions = []
    } = config || {};

    document.body.classList.add("review-mode");
    const prevBtn = document.getElementById("prev-btn"), nextBtn = document.getElementById("next-btn"), bookWrapper = document.querySelector(".book-wrapper");
    if (prevBtn) prevBtn.style.display = "none"; if (nextBtn) nextBtn.style.display = "none"; if (bookWrapper) bookWrapper.style.display = "none";
    let reviewRoot = document.getElementById("solutions-review-root");
    if (!reviewRoot) { reviewRoot = document.createElement("div"); reviewRoot.id = "solutions-review-root"; reviewRoot.className = "solutions-review-root"; document.body.appendChild(reviewRoot); }

    const preferredIds = Array.isArray(activeChapters) && activeChapters.length > 0 ? new Set(activeChapters.map(c => c.id)) : null;
    let totalMcqQs = 0, attemptedMcqQs = 0, correctMcqQs = 0, scoredMcqMarks = 0;
    (selectedMCQs || []).forEach(block => (block.questions || []).forEach(q => {
        const m = Number(q.marks) || 1; totalMcqQs++;
        const userIdx = userAnswersMap[q.question_id];
        if (userIdx !== undefined && userIdx !== null) { attemptedMcqQs++; if (userIdx === q.answer) { correctMcqQs++; scoredMcqMarks += m; } }
    }));
    const mcqAccuracyPct = totalMcqQs > 0 ? Math.round((correctMcqQs / totalMcqQs) * 100) : 0;
    const weightage = computeDtPaperWeightage({ selectedMCQs, part1TotalMarks, activeChapters });

    const scopeTagsHtml = Array.isArray(activeChapters) && activeChapters.length > 0
        ? `<div class="review-scope-tags">${activeChapters.map(c => `<span class="chapter-pill">Ch ${c.num}: ${c.name}</span>`).join("")}</div>` : "";
    const actionBtnsHtml = actions.map((act, idx) => {
        const cls = act.variant === "secondary" ? "review-btn review-btn-secondary" : "review-btn review-btn-primary";
        return act.href ? `<button type="button" class="${cls}" onclick="window.location.href='${act.href}'">${act.label}</button>` : `<button type="button" class="${cls}" data-review-action="${idx}">${act.label}</button>`;
    }).join("");

    const weightageRowsHtml = weightage.rows.map(row => `
        <tr>
            <td class="col-chap"><div class="chap-name-cell"><span class="chap-num-badge">Ch ${row.num}</span><div><div class="chap-title-text">${row.name}</div>${row.refs.length ? `<div class="chap-refs-text">${row.refs.join(", ")}</div>` : ""}</div></div></td>
            <td class="col-num">${formatMarksLabel(row.mcqMarks)} M</td><td class="col-num">&ndash;</td>
            <td class="col-num"><strong>${formatMarksLabel(row.totalMarks)} M</strong></td>
            <td class="col-share"><div class="weightage-share-wrap"><div class="weightage-bar-track"><div class="weightage-bar-fill" style="width:${Math.min(100, row.sharePct)}%;"></div></div><span class="weightage-pct-text">${row.sharePct}%</span></div></td>
        </tr>
    `).join("");

    const filteredZeroChapters = preferredIds ? weightage.zeroChapters.filter(c => preferredIds.has(c.id)) : weightage.zeroChapters;
    const zeroChapHtml = filteredZeroChapters.length > 0 ? `<div class="zero-chap-note"><strong>Not asked in this paper (0 Marks):</strong> ${filteredZeroChapters.map(c => `Ch ${c.num} ${c.name}`).join(" &bull; ")}</div>` : "";

    let runningIdx = 0;
    const scenariosHtml = (selectedMCQs || []).map((block, bIdx) => {
        const caseCh = resolveDtChapterInfo(block, preferredIds);
        const qs = block.questions || [];
        const caseMarks = qs.reduce((s, q) => s + (Number(q.marks) || 1), 0);
        const caseLabelList = Array.isArray(block.case_chapter) ? block.case_chapter.join(" &bull; ") : (block.case_chapter || `Ch ${caseCh.num}: ${caseCh.name}`);
        const caseBodyHtml = formatDtRichHtml((typeof prepareCaseStudyHtml === "function") ? prepareCaseStudyHtml(block.caseText || "") : (block.caseText || ""));
        const questionsHtml = qs.map(q => {
            runningIdx++;
            const m = Number(q.marks) || 1;
            const qCh = (q.chapter_name || q.chapter) ? resolveDtChapterInfo(q, preferredIds) : caseCh;
            const qTag = Array.isArray(q.chapter_name) ? q.chapter_name.join(", ") : (q.chapter_name || "");
            const userIdx = userAnswersMap[q.question_id];
            const statusBadge = (userIdx === undefined || userIdx === null)
                ? `<span class="status-pill status-unattempted">Not Attempted</span>`
                : (userIdx === q.answer ? `<span class="status-pill status-correct">&#10003; Correct (+${formatMarksLabel(m)} M)</span>` : `<span class="status-pill status-wrong">&#10007; Incorrect</span>`);
            const optionsHtml = (q.options || []).map((opt, optIdx) => {
                const isCorrect = optIdx === q.answer, isSelected = userIdx === optIdx;
                let cls = "review-mcq-option", tag = "";
                if (isCorrect) { cls += " is-correct"; tag = isSelected ? `<span class="opt-tag opt-tag-correct">&#10003; Your Answer (Correct)</span>` : `<span class="opt-tag opt-tag-correct">&#10003; Correct Answer</span>`; }
                else if (isSelected) { cls += " is-wrong"; tag = `<span class="opt-tag opt-tag-wrong">&#10007; Your Selection</span>`; }
                return `<div class="${cls}"><span class="opt-letter">${String.fromCharCode(65 + optIdx)}.</span><span class="opt-body">${(typeof sanitizeInsertedMathHtml === "function") ? sanitizeInsertedMathHtml(opt) : opt}</span>${tag}</div>`;
            }).join("");
            const correctOptText = q.options && q.options[q.answer] ? ((typeof sanitizeInsertedMathHtml === "function") ? sanitizeInsertedMathHtml(q.options[q.answer]) : q.options[q.answer]) : "";
            const explHtml = q.explanation ? `<div class="mcq-explanation"><strong>Explanation:</strong> ${(typeof formatExplanationHtml === "function") ? formatExplanationHtml(q.explanation) : q.explanation}</div>` : "";
            return `<div class="review-mcq-item"><div class="review-mcq-top"><div class="review-mcq-meta"><span class="q-badge">Q${runningIdx}</span><span class="marks-pill">${formatMarksLabel(m)} ${m === 1 ? "Mark" : "Marks"}</span><span class="chapter-pill">Ch ${qCh.num}${qTag ? ` &bull; ${qTag}` : `: ${qCh.name}`}</span></div>${statusBadge}</div><div class="review-mcq-question">${(typeof formatQuestionText === "function") ? formatQuestionText(q.question) : q.question}</div><div class="review-mcq-options">${optionsHtml}</div><div class="review-answer-box"><div><strong>Correct Answer:</strong> Option ${String.fromCharCode(65 + q.answer)} &ndash; ${correctOptText}</div>${explHtml}</div></div>`;
        }).join("");
        return `<article class="review-card"><div class="review-card-header"><div class="review-card-title-group"><h3>Case Scenario ${bIdx + 1}</h3><span class="chapter-pill">${caseLabelList}</span></div><span class="marks-pill">${formatMarksLabel(caseMarks)} Marks</span></div><div class="review-case-body">${caseBodyHtml}</div><div class="review-mcq-list">${questionsHtml}</div></article>`;
    }).join("");

    reviewRoot.innerHTML = `
        <header class="review-header-card"><div class="review-header-top"><div><div class="review-eyebrow">SUBMITTED &bull; FULL QUESTION PAPER &amp; ANSWER KEY</div><h1>${examTitle}</h1>${examSubtitle ? `<div class="review-subtitle">${examSubtitle}</div>` : ""}${examDate ? `<div class="review-date">Paper Date: ${examDate} &bull; Maximum Marks: ${formatMarksLabel(totalPaperAttemptMarks)}</div>` : ""}${scopeTagsHtml}</div><div class="review-actions-bar">${actionBtnsHtml}</div></div><div class="review-jump-links"><a href="#review-weightage">Chapter Weightage</a><a href="#review-part1">MCQs (${totalMcqQs}Q &bull; ${formatMarksLabel(part1TotalMarks)}M)</a></div></header>
        <section class="review-score-grid"><div class="score-stat-card"><div class="score-stat-label">MCQ Score</div><div class="score-stat-value">${formatMarksLabel(scoredMcqMarks)} / ${formatMarksLabel(part1TotalMarks)} Marks</div><div class="score-stat-sub">${correctMcqQs} of ${totalMcqQs} correct (${mcqAccuracyPct}%) &bull; ${attemptedMcqQs} attempted</div></div><div class="score-stat-card"><div class="score-stat-label">Questions Attempted</div><div class="score-stat-value">${attemptedMcqQs} / ${totalMcqQs}</div><div class="score-stat-sub">${totalMcqQs - attemptedMcqQs} unattempted &bull; Case Scenario MCQ Exam</div></div><div class="score-stat-card"><div class="score-stat-label">Chapters Covered</div><div class="score-stat-value">${weightage.rows.length} ${weightage.rows.length === 1 ? "Chapter" : "Chapters"}</div><div class="score-stat-sub">Total paper pool: ${formatMarksLabel(weightage.totalPaperMarks)} Marks</div></div></section>
        <section id="review-weightage" class="weightage-card"><div class="weightage-header"><div><h2>Question Paper Chapter Weightage</h2><p>Marks allotted to each selected DT chapter across the generated MCQ paper.</p></div><span class="marks-pill">Total Paper: ${formatMarksLabel(weightage.totalPaperMarks)} Marks</span></div><div class="table-wrapper"><table class="weightage-table"><thead><tr><th style="text-align:left;">Chapter</th><th>Part I (MCQ)</th><th>Part II (Desc)</th><th>Total Marks</th><th>Paper Share</th></tr></thead><tbody>${weightageRowsHtml}</tbody><tfoot><tr><td style="text-align:left;"><strong>Total Question Paper Pool</strong></td><td class="col-num"><strong>${formatMarksLabel(weightage.totalMcqMarks)} M</strong></td><td class="col-num"><strong>0 M</strong></td><td class="col-num"><strong>${formatMarksLabel(weightage.totalPaperMarks)} M</strong></td><td class="col-num"><strong>100%</strong></td></tr></tfoot></table></div>${zeroChapHtml}</section>
        <section id="review-part1" class="review-section"><div class="review-section-header"><h2>Part I &ndash; Multiple Choice Questions (${formatMarksLabel(part1TotalMarks)} Marks)</h2><p>Direct Tax &amp; International Taxation case scenarios, questions, your selections, and verified answer key.</p></div>${scenariosHtml}</section>
        <footer class="review-footer-actions">${actionBtnsHtml}</footer>
    `;

    actions.forEach((act, idx) => { if (!act.href && typeof act.onClick === "function") reviewRoot.querySelectorAll(`[data-review-action="${idx}"]`).forEach(btn => btn.addEventListener("click", act.onClick)); });
    if (typeof renderMathInBook === "function") renderMathInBook(reviewRoot);
    window.scrollTo({ top: 0, behavior: "smooth" });
}
