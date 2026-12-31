// ==========================================
// AUDIT CHAPTER CATALOG, MATCHER & SHARED REVIEW ENGINE
// Covers all 19 ICAI CA Final Paper 3 (Advanced Auditing) Chapters
// Aligned with May 2027 Study Material (Modules 1–3)
// ==========================================

const AUDIT_CHAPTER_CATALOG = [
    // Module 1 (Ch 1 - 7)
    { num: 1, id: "quality_control", name: "Quality Control", module: "Module 1 • Standards", part: "Standards", weight: "4-6%", core: true, desc: "SQC 1 & SA 220 quality control for firms and audits." },
    { num: 2, id: "general_principles", name: "General Auditing Principles and Auditors Responsibilities", module: "Module 1 • Standards", part: "Standards", weight: "6-10%", core: true, desc: "SA 200, 210, 230, 240, 250, 260, 299 (Joint Audit), and SA 402." },
    { num: 3, id: "audit_planning", name: "Audit Planning, Strategy and Execution", module: "Module 1 • Standards", part: "Standards", weight: "5-8%", core: false, desc: "SA 300, 450, 520, 540, 610, and SA 620." },
    { num: 4, id: "risk_materiality_ic", name: "Materiality, Risk Assessment and Internal Control", module: "Module 1 • Standards", part: "Standards", weight: "6-10%", core: true, desc: "SA 265, 315, 320, 330, and Internal Financial Controls (IFC)." },
    { num: 5, id: "audit_evidence", name: "Audit Evidence", module: "Module 1 • Standards", part: "Standards", weight: "8-12%", core: true, desc: "SA 500, 501, 505, 510, 530 (Sampling), 550, and Audit of FS items." },
    { num: 6, id: "completion_review", name: "Completion and Review", module: "Module 1 • Standards", part: "Standards", weight: "5-8%", core: false, desc: "SA 560 (Subsequent Events), SA 570 (Going Concern), and SA 580." },
    { num: 7, id: "reporting", name: "Reporting", module: "Module 1 • Standards", part: "Standards", weight: "8-12%", core: true, desc: "SA 700, 701, 705, 706, 710, 720, CARO 2020, and Company Audit." },

    // Module 2 (Ch 8 - 14)
    { num: 8, id: "specialised_areas", name: "Specialised Areas", module: "Module 2 • Special Areas", part: "Special Areas", weight: "2-4%", core: false, desc: "SA 800, SA 805, and SA 810." },
    { num: 9, id: "related_services", name: "Related Services", module: "Module 2 • Special Areas", part: "Special Areas", weight: "2-4%", core: false, desc: "SRS 4400 (Agreed-upon Procedures) and SRS 4410 (Compilation)." },
    { num: 10, id: "review_financial_info", name: "Review of Financial Information", module: "Module 2 • Special Areas", part: "Special Areas", weight: "2-4%", core: false, desc: "SRE 2400 and SRE 2410." },
    { num: 11, id: "prospective_assurance", name: "Prospective Financial Information and Other Assurance Services", module: "Module 2 • Special Areas", part: "Special Areas", weight: "2-4%", core: false, desc: "SAE 3400, SAE 3402, and SAE 3420." },
    { num: 12, id: "digital_auditing", name: "Digital Auditing & Assurance", module: "Module 2 • Special Areas", part: "Special Areas", weight: "4-6%", core: false, desc: "Automated environments, cyber risks, data analytics, and IT controls." },
    { num: 13, id: "group_audits", name: "Group Audits", module: "Module 2 • Special Areas", part: "Special Areas", weight: "4-6%", core: false, desc: "SA 600 and Audit of Consolidated Financial Statements." },
    { num: 14, id: "banks_nbfc_audit", name: "Special Features of Audit of Banks & NBFCs", module: "Module 2 • Special Areas", part: "Special Areas", weight: "8-12%", core: true, desc: "Bank audit, concurrent audit, NBFC audit, and RBI Prudential Norms." },

    // Module 3 (Ch 15 - 19)
    { num: 15, id: "psu_audit", name: "Overview of Audit of Public Sector Undertakings", module: "Module 3 • Governance & Ethics", part: "Ethics & Others", weight: "3-5%", core: false, desc: "C&AG role, compliance, performance, and propriety audits." },
    { num: 16, id: "internal_audit", name: "Internal Audit", module: "Module 3 • Governance & Ethics", part: "Ethics & Others", weight: "3-5%", core: false, desc: "Sec 138 Companies Act, SIAs, and internal audit reporting." },
    { num: 17, id: "due_diligence_forensic", name: "Due Diligence, Investigation & Forensic Accounting", module: "Module 3 • Governance & Ethics", part: "Ethics & Others", weight: "5-8%", core: true, desc: "Due diligence, investigation types, and forensic accounting." },
    { num: 18, id: "sdg_esg_assurance", name: "SDG & ESG Assurance", module: "Module 3 • Governance & Ethics", part: "Ethics & Others", weight: "4-6%", core: false, desc: "BRSR, NGRBC principles, and sustainability assurance." },
    { num: 19, id: "professional_ethics", name: "Professional Ethics & Liabilities of Auditors", module: "Module 3 • Governance & Ethics", part: "Ethics & Others", weight: "12-16%", core: true, desc: "CA Act 1949, Schedules I & II, Code of Ethics, independence, and UDIN." }
];

function getAuditBlockFingerprint(block) {
    if (!block) return "";
    const cleanCase = String(block.caseText || "").replace(/<[^>]+>/g, "").replace(/[^a-z0-9]/gi, "").toLowerCase();
    const firstQ = (block.questions && block.questions[0] && block.questions[0].question) || "";
    const cleanQ0 = String(firstQ).replace(/<[^>]+>/g, "").replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 80);
    return `${cleanCase.slice(0, 80)}|${cleanCase.slice(-80)}|${cleanQ0}`;
}

function deduplicateAuditMcqBlocks(rawBlocks) {
    if (!Array.isArray(rawBlocks)) return [];
    const seen = new Set();
    const kept = [];
    rawBlocks.forEach(block => {
        if (!block || !Array.isArray(block.questions) || block.questions.length === 0) return;
        const fp = getAuditBlockFingerprint(block);
        if (fp && seen.has(fp)) return;
        if (fp) seen.add(fp);
        kept.push(block);
    });
    return kept;
}

function matchAuditChapterFromText(rawText) {
    if (!rawText) return null;
    const text = String(rawText).toLowerCase().trim();
    if (!text) return null;

    for (let i = 0; i < AUDIT_CHAPTER_CATALOG.length; i++) {
        if (text === AUDIT_CHAPTER_CATALOG[i].name.toLowerCase()) return AUDIT_CHAPTER_CATALOG[i];
    }

    if (/professional ethics|chartered accountants act|code of ethics|\budin\b|permitted activities|communication with previous auditor|independence/i.test(text)) return AUDIT_CHAPTER_CATALOG[18];
    if (/\bbrsr\b|\bngrbc\b|\besg\b|\bsdg\b|sustainability|responsible business/i.test(text)) return AUDIT_CHAPTER_CATALOG[17];
    if (/due diligence|investigation|forensic/i.test(text)) return AUDIT_CHAPTER_CATALOG[16];
    if (/internal audit|\bsia\b|section 138/i.test(text)) return AUDIT_CHAPTER_CATALOG[15];
    if (/public sector|\bpsu\b|c&ag|cag\b|propriety audit/i.test(text)) return AUDIT_CHAPTER_CATALOG[14];
    if (/consolidated financial statements|group audit|\bsa\s*600\b/i.test(text)) return AUDIT_CHAPTER_CATALOG[12];
    if (/digital audit|automated environment|cyber|data analytics/i.test(text)) return AUDIT_CHAPTER_CATALOG[11];
    if (/prospective financial|\bsae\s*34\d\d\b/i.test(text)) return AUDIT_CHAPTER_CATALOG[10];
    if (/\bsre\s*24\d\d\b|review of financial info/i.test(text)) return AUDIT_CHAPTER_CATALOG[9];
    if (/\bsrs\s*44\d\d\b|related services|compilation engagement/i.test(text)) return AUDIT_CHAPTER_CATALOG[8];
    if (/\bsa\s*8\d\d\b|specialised area|specialized area/i.test(text)) return AUDIT_CHAPTER_CATALOG[7];
    if (/quality control|\bsqc\s*1\b|\bsa\s*220\b/i.test(text)) return AUDIT_CHAPTER_CATALOG[0];
    if (/\bcaro\b|\bsa\s*7(?:00|01|05|06|10|20)\b|modifications to the opinion|emphasis of matter|company audit|audit of limited companies|section 143\(1\)|rule 11\(g\)/i.test(text)) return AUDIT_CHAPTER_CATALOG[6];
    if (/bank audit|audit of banks|concurrent audit|nbfc|rbi prudential|\bnpa\b/i.test(text)) return AUDIT_CHAPTER_CATALOG[13];
    if (/\bsa\s*5(?:60|70|80)\b|going concern|written representation|subsequent event|completion and review/i.test(text)) return AUDIT_CHAPTER_CATALOG[5];
    if (/\bsa\s*5(?:00|01|05|10|30|50)\b|audit evidence|external confirmation|initial audit engagement|opening balances|audit sampling|audit of items of financial statements/i.test(text)) return AUDIT_CHAPTER_CATALOG[4];
    if (/\bsa\s*(?:265|315|320|330)\b|materiality|risk assessment|internal (?:financial )?control|\bifc\b/i.test(text)) return AUDIT_CHAPTER_CATALOG[3];
    if (/\bsa\s*(?:300|450|520|540|610|620)\b|audit planning|audit strategy|accounting estimates|auditor'?s expert/i.test(text)) return AUDIT_CHAPTER_CATALOG[2];
    if (/\bsa\s*(?:200|210|230|240|250|260|299|402)\b|joint audit|service organization|general auditing principles/i.test(text)) return AUDIT_CHAPTER_CATALOG[1];
    if (/standards on auditing/i.test(text)) return AUDIT_CHAPTER_CATALOG[1];

    return null;
}

function getAllMatchingAuditChapters(item, blockFallback = null) {
    const found = [];
    const seen = new Set();
    const addCh = (ch) => {
        if (ch && !seen.has(ch.id)) { seen.add(ch.id); found.push(ch); }
    };

    const labels = []
        .concat(Array.isArray(item && item.chapter_name) ? item.chapter_name : (item && item.chapter_name ? [item.chapter_name] : []))
        .concat(Array.isArray(item && item.case_chapter) ? item.case_chapter : (item && item.case_chapter ? [item.case_chapter] : []));

    labels.forEach(lbl => {
        String(lbl || "").split(/[,/]/).forEach(part => addCh(matchAuditChapterFromText(part)));
        addCh(matchAuditChapterFromText(lbl));
    });

    if (found.length === 0 && blockFallback) {
        return getAllMatchingAuditChapters(blockFallback, null);
    }
    return found;
}

function questionMatchesSelectedAuditChapters(q, selectedIds, blockFallback = null) {
    if (!selectedIds || selectedIds.size === 0) return true;
    return getAllMatchingAuditChapters(q, blockFallback).some(ch => selectedIds.has(ch.id));
}

function resolveAuditChapterInfo(item, preferredIds = null) {
    if (!item) return AUDIT_CHAPTER_CATALOG[0];
    const allHits = getAllMatchingAuditChapters(item, null);
    if (preferredIds && preferredIds.size > 0) {
        const scoped = allHits.find(ch => preferredIds.has(ch.id));
        if (scoped) return scoped;
    }
    if (allHits.length > 0) return allHits[0];
    const bodySample = (item.caseText || item.question || "").replace(/<[^>]+>/g, " ").slice(0, 450);
    return matchAuditChapterFromText(bodySample) || AUDIT_CHAPTER_CATALOG[1];
}

function getAuditChapterMcqStats(rawBlocks) {
    const cleanBlocks = deduplicateAuditMcqBlocks(rawBlocks);
    const stats = {};
    AUDIT_CHAPTER_CATALOG.forEach(ch => { stats[ch.id] = { mcqCount: 0, scenarioCount: 0 }; });

    cleanBlocks.forEach(block => {
        const touched = new Set();
        (block.questions || []).forEach(q => {
            getAllMatchingAuditChapters(q, block).forEach(ch => {
                stats[ch.id].mcqCount++;
                touched.add(ch.id);
            });
        });
        touched.forEach(id => { stats[id].scenarioCount++; });
    });

    return {
        stats,
        uniqueScenarios: cleanBlocks.length,
        uniqueMcqs: cleanBlocks.reduce((s, b) => s + (b.questions || []).length, 0)
    };
}

function roundMarksValue(val) {
    const rounded = Math.round(val * 100) / 100;
    return Number.isInteger(rounded) ? rounded : Math.round(val * 10) / 10;
}

function formatMarksLabel(val) {
    const clean = roundMarksValue(val);
    return Number.isInteger(clean) ? String(clean) : clean.toFixed(1);
}

function computeAuditPaperWeightage({ selectedMCQs, part1TotalMarks, activeChapters }) {
    const map = {};
    AUDIT_CHAPTER_CATALOG.forEach(ch => {
        map[ch.num] = { num: ch.num, id: ch.id, name: ch.name, mcqMarks: 0, descMarks: 0, totalMarks: 0, refs: [] };
    });
    const preferredIds = Array.isArray(activeChapters) && activeChapters.length > 0 ? new Set(activeChapters.map(c => c.id)) : null;
    let runningNum = 0;
    (selectedMCQs || []).forEach(block => {
        const caseCh = resolveAuditChapterInfo(block, preferredIds);
        (block.questions || []).forEach(q => {
            runningNum++;
            const m = Number(q.marks) || 1;
            const qCh = (q.chapter_name || q.chapter) ? resolveAuditChapterInfo(q, preferredIds) : caseCh;
            map[qCh.num].mcqMarks += m;
            map[qCh.num].refs.push(`Q${runningNum}`);
        });
    });

    let total = 0;
    const rows = [], zeroChapters = [];
    AUDIT_CHAPTER_CATALOG.forEach(ch => {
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

function formatAuditRichHtml(html) {
    if (!html || typeof html !== "string") return "";
    const temp = document.createElement("div");
    temp.innerHTML = (typeof sanitizeInsertedMathHtml === "function") ? sanitizeInsertedMathHtml(html) : html;
    Array.from(temp.querySelectorAll("table")).forEach(table => {
        if (typeof formatTableForDisplay === "function") formatTableForDisplay(table);
        if (!table.parentElement || !table.parentElement.classList.contains("table-wrapper")) {
            const w = document.createElement("div");
            w.className = "table-wrapper";
            table.parentNode.insertBefore(w, table);
            w.appendChild(table);
        }
    });
    return temp.innerHTML;
}

function renderAuditReviewMode(config) {
    const {
        examTitle = "CA Final Audit — MCQs Only Review",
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

    const preferredIds = Array.isArray(activeChapters) && activeChapters.length > 0 ? new Set(activeChapters.map(c => c.id)) : null;
    let totalMcqQs = 0, attemptedMcqQs = 0, correctMcqQs = 0, scoredMcqMarks = 0;
    (selectedMCQs || []).forEach(block => (block.questions || []).forEach(q => {
        const m = Number(q.marks) || 1;
        totalMcqQs++;
        const userIdx = userAnswersMap[q.question_id];
        if (userIdx !== undefined && userIdx !== null) {
            attemptedMcqQs++;
            if (userIdx === q.answer) { correctMcqQs++; scoredMcqMarks += m; }
        }
    }));
    const mcqAccuracyPct = totalMcqQs > 0 ? Math.round((correctMcqQs / totalMcqQs) * 100) : 0;
    const weightage = computeAuditPaperWeightage({ selectedMCQs, part1TotalMarks, activeChapters });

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
            <td class="col-chap"><div class="chap-name-cell"><span class="chap-num-badge">Ch ${row.num}</span><div><div class="chap-title-text">${row.name}</div>${row.refs.length ? `<div class="chap-refs-text">${row.refs.join(", ")}</div>` : ""}</div></div></td>
            <td class="col-num">${formatMarksLabel(row.mcqMarks)} M</td>
            <td class="col-num">&ndash;</td>
            <td class="col-num"><strong>${formatMarksLabel(row.totalMarks)} M</strong></td>
            <td class="col-share"><div class="weightage-share-wrap"><div class="weightage-bar-track"><div class="weightage-bar-fill" style="width:${Math.min(100, row.sharePct)}%;"></div></div><span class="weightage-pct-text">${row.sharePct}%</span></div></td>
        </tr>
    `).join("");

    const filteredZeroChapters = preferredIds ? weightage.zeroChapters.filter(c => preferredIds.has(c.id)) : weightage.zeroChapters;
    const zeroChapHtml = filteredZeroChapters.length > 0
        ? `<div class="zero-chap-note"><strong>Not asked in this paper (0 Marks):</strong> ${filteredZeroChapters.map(c => `Ch ${c.num} ${c.name}`).join(" &bull; ")}</div>`
        : "";

    let runningIdx = 0;
    const scenariosHtml = (selectedMCQs || []).map((block, bIdx) => {
        const caseCh = resolveAuditChapterInfo(block, preferredIds);
        const qs = block.questions || [];
        const caseMarks = qs.reduce((s, q) => s + (Number(q.marks) || 1), 0);
        const caseLabelList = Array.isArray(block.case_chapter) ? block.case_chapter.join(" &bull; ") : (block.case_chapter || `Ch ${caseCh.num}: ${caseCh.name}`);
        const caseBodyHtml = formatAuditRichHtml((typeof prepareCaseStudyHtml === "function") ? prepareCaseStudyHtml(block.caseText || "") : (block.caseText || ""));

        const questionsHtml = qs.map(q => {
            runningIdx++;
            const m = Number(q.marks) || 1;
            const qCh = (q.chapter_name || q.chapter) ? resolveAuditChapterInfo(q, preferredIds) : caseCh;
            const qTag = Array.isArray(q.chapter_name) ? q.chapter_name.join(", ") : (q.chapter_name || "");
            const userIdx = userAnswersMap[q.question_id];
            const statusBadge = (userIdx === undefined || userIdx === null)
                ? `<span class="status-pill status-unattempted">Not Attempted</span>`
                : (userIdx === q.answer
                    ? `<span class="status-pill status-correct">&#10003; Correct (+${formatMarksLabel(m)} M)</span>`
                    : `<span class="status-pill status-wrong">&#10007; Incorrect</span>`);

            const optionsHtml = (q.options || []).map((opt, optIdx) => {
                const isCorrect = optIdx === q.answer, isSelected = userIdx === optIdx;
                let cls = "review-mcq-option", tag = "";
                if (isCorrect) {
                    cls += " is-correct";
                    tag = isSelected ? `<span class="opt-tag opt-tag-correct">&#10003; Your Answer (Correct)</span>` : `<span class="opt-tag opt-tag-correct">&#10003; Correct Answer</span>`;
                } else if (isSelected) {
                    cls += " is-wrong";
                    tag = `<span class="opt-tag opt-tag-wrong">&#10007; Your Selection</span>`;
                }
                const optContent = (typeof sanitizeInsertedMathHtml === "function") ? sanitizeInsertedMathHtml(opt) : opt;
                return `<div class="${cls}"><span class="opt-letter">${String.fromCharCode(65 + optIdx)}.</span><span class="opt-body">${optContent}</span>${tag}</div>`;
            }).join("");

            const correctLetter = String.fromCharCode(65 + q.answer);
            const correctOptText = q.options && q.options[q.answer] ? ((typeof sanitizeInsertedMathHtml === "function") ? sanitizeInsertedMathHtml(q.options[q.answer]) : q.options[q.answer]) : "";
            const explHtml = q.explanation ? `<div class="mcq-explanation"><strong>Explanation:</strong> ${(typeof formatExplanationHtml === "function") ? formatExplanationHtml(q.explanation) : q.explanation}</div>` : "";

            return `
                <div class="review-mcq-item">
                    <div class="review-mcq-top">
                        <div class="review-mcq-meta">
                            <span class="q-badge">Q${runningIdx}</span>
                            <span class="marks-pill">${formatMarksLabel(m)} ${m === 1 ? "Mark" : "Marks"}</span>
                            <span class="chapter-pill">Ch ${qCh.num}${qTag ? ` &bull; ${qTag}` : `: ${qCh.name}`}</span>
                        </div>
                        ${statusBadge}
                    </div>
                    <div class="review-mcq-question">${(typeof formatQuestionText === "function") ? formatQuestionText(q.question) : q.question}</div>
                    <div class="review-mcq-options">${optionsHtml}</div>
                    <div class="review-answer-box"><div><strong>Correct Answer:</strong> Option ${correctLetter} &ndash; ${correctOptText}</div>${explHtml}</div>
                </div>
            `;
        }).join("");

        return `
            <article class="review-card">
                <div class="review-card-header">
                    <div class="review-card-title-group"><h3>Case Scenario ${bIdx + 1}</h3><span class="chapter-pill">${caseLabelList}</span></div>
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
                    <div class="review-eyebrow">SUBMITTED &bull; FULL QUESTION PAPER &amp; ANSWER KEY</div>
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
            <div class="score-stat-card"><div class="score-stat-label">MCQ Score</div><div class="score-stat-value">${formatMarksLabel(scoredMcqMarks)} / ${formatMarksLabel(part1TotalMarks)} Marks</div><div class="score-stat-sub">${correctMcqQs} of ${totalMcqQs} correct (${mcqAccuracyPct}%) &bull; ${attemptedMcqQs} attempted</div></div>
            <div class="score-stat-card"><div class="score-stat-label">Questions Attempted</div><div class="score-stat-value">${attemptedMcqQs} / ${totalMcqQs}</div><div class="score-stat-sub">${totalMcqQs - attemptedMcqQs} unattempted &bull; Case Scenario MCQ Exam</div></div>
            <div class="score-stat-card"><div class="score-stat-label">Chapters Covered</div><div class="score-stat-value">${weightage.rows.length} ${weightage.rows.length === 1 ? "Chapter" : "Chapters"}</div><div class="score-stat-sub">Total paper pool: ${formatMarksLabel(weightage.totalPaperMarks)} Marks</div></div>
        </section>
        <section id="review-weightage" class="weightage-card">
            <div class="weightage-header"><div><h2>Question Paper Chapter Weightage</h2><p>Marks allotted to each selected Audit chapter across the generated MCQ paper.</p></div><span class="marks-pill">Total Paper: ${formatMarksLabel(weightage.totalPaperMarks)} Marks</span></div>
            <div class="table-wrapper"><table class="weightage-table"><thead><tr><th style="text-align:left;">Chapter</th><th>Part I (MCQ)</th><th>Part II (Desc)</th><th>Total Marks</th><th>Paper Share</th></tr></thead><tbody>${weightageRowsHtml}</tbody><tfoot><tr><td style="text-align:left;"><strong>Total Question Paper Pool</strong></td><td class="col-num"><strong>${formatMarksLabel(weightage.totalMcqMarks)} M</strong></td><td class="col-num"><strong>0 M</strong></td><td class="col-num"><strong>${formatMarksLabel(weightage.totalPaperMarks)} M</strong></td><td class="col-num"><strong>100%</strong></td></tr></tfoot></table></div>
            ${zeroChapHtml}
        </section>
        <section id="review-part1" class="review-section">
            <div class="review-section-header"><h2>Part I &ndash; Multiple Choice Questions (${formatMarksLabel(part1TotalMarks)} Marks)</h2><p>Auditing case scenarios, questions, your selections, and verified answer key.</p></div>
            ${scenariosHtml}
        </section>
        <footer class="review-footer-actions">${actionBtnsHtml}</footer>
    `;

    actions.forEach((act, idx) => {
        if (!act.href && typeof act.onClick === "function") {
            reviewRoot.querySelectorAll(`[data-review-action="${idx}"]`).forEach(btn => btn.addEventListener("click", act.onClick));
        }
    });
    if (typeof renderMathInBook === "function") renderMathInBook(reviewRoot);
    window.scrollTo({ top: 0, behavior: "smooth" });
}
