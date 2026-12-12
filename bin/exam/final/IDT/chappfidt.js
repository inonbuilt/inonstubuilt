// ==========================================
// CA FINAL PAPER 5 (IDT) — CHAPTER-WISE 60-MARK EXAM ENGINE
// ==========================================

const SESSION_MCQ_KEY = "cn_idt_chap_seen_mcqs";
const SESSION_DESC_KEY = "cn_idt_chap_seen_desc";

const examState = {
    rawExamElements: [],
    selectedOptions: new Set(),
    userAnswersMap: {},
    examCompleted: false,
    selectedMCQs: [],
    selectedDescriptive: [],
    durationSeconds: 90 * 60,
    onTimeout: () => revealAnswers()
};

let activeChapterDef = null;
let currentChapDistribution = { aiPct: 50, qbPct: 50, diffEasy: 34, diffMed: 33, diffHard: 33 };

const CHAP_MARK_PATTERNS = [
    [10, 5],
    [5, 5, 5],
    [6, 5, 4],
    [5, 6, 4],
    [4, 6, 5],
    [10, 4],
    [5, 5, 4],
    [6, 4, 4]
];

function getSelectedChapterDef() {
    const catalog = (typeof IDT_CHAPTER_CATALOG !== 'undefined') ? IDT_CHAPTER_CATALOG : [];
    let rawParam = '';
    try {
        if (typeof URLSearchParams !== 'undefined') {
            rawParam = (new URLSearchParams(window.location.search)).get('chapter') || '';
        }
    } catch (e) {}

    if (!rawParam && window.location && window.location.search) {
        const match = window.location.search.match(/[?&]chapter=([^&]+)/i);
        if (match) {
            try { rawParam = decodeURIComponent(match[1]); } catch (e) { rawParam = match[1]; }
        }
    }
    if (!rawParam) rawParam = 'supply_under_gst';
    const cleanParam = rawParam.toLowerCase().trim();

    let found = catalog.find(ch => ch.id === cleanParam);
    if (!found) {
        found = catalog.find(ch => ch.name.toLowerCase().indexOf(cleanParam) !== -1);
    }
    return found || catalog[0];
}

function pickChapterMCQs(chapDef, aiPct = 50, diffDist = { diffEasy: 34, diffMed: 33, diffHard: 33 }) {
    const seenMcqs = getSessionSeenSet(SESSION_MCQ_KEY);
    const currentPaperSigs = new Set();

    const rawAiPool = getOptionalIdtAiMcqPool();
    const directAiCases = rawAiPool.filter(cs => itemMatchesIdtChapter(cs, chapDef, false))
        .map(cs => Object.assign({}, cs, { _sourceBank: 'AI Bank' }));

    const rawQbPool = (typeof mcqData !== 'undefined' && Array.isArray(mcqData)) ? mcqData : [];
    const directQbCases = rawQbPool.filter(cs => itemMatchesIdtChapter(cs, chapDef, false))
        .map(cs => Object.assign({}, cs, { _sourceBank: 'Question Bank' }));

    const fallbackQbCases = rawQbPool.filter(cs => itemMatchesIdtChapter(cs, chapDef, true))
        .map(cs => Object.assign({}, cs, { _sourceBank: 'Question Bank' }));

    const samePartQbCases = rawQbPool.filter(cs => {
        const resolved = (typeof resolveIdtChapterInfo === 'function') ? resolveIdtChapterInfo(cs) : null;
        return resolved && resolved.part === chapDef.part;
    }).map(cs => Object.assign({}, cs, { _sourceBank: 'Question Bank' }));

    const targetCases = 2; // ~10-12 MCQs scaled to 15 Marks for 60-mark chapter mock
    let targetAiCases = 0;
    if (directAiCases.length > 0) {
        if (aiPct === 100 || (directQbCases.length === 0 && aiPct > 0)) targetAiCases = targetCases;
        else if (aiPct === 0) targetAiCases = 0;
        else targetAiCases = 1;
    }
    const targetQbCases = targetCases - targetAiCases;

    function pickFromPool(pool, count, isAi = false) {
        if (!pool || pool.length === 0 || count <= 0) return [];
        let unseen = shuffleArray(pool.filter(cs => !isItemSeen(cs, seenMcqs)));
        const picked = [];

        for (let k = 0; k < count; k++) {
            const targetDiff = (isAi && diffDist)
                ? sampleDifficulty(diffDist.diffEasy, diffDist.diffMed, diffDist.diffHard)
                : null;

            let candidate = null;
            if (targetDiff) {
                candidate = unseen.find(cs => {
                    const d = (cs.difficulty || cs.diffuculty || '').toLowerCase();
                    return d === targetDiff && !currentPaperSigs.has(getItemSignature(cs));
                });
            }
            if (!candidate) {
                candidate = unseen.find(cs => !currentPaperSigs.has(getItemSignature(cs)));
            }
            if (candidate) {
                picked.push(candidate);
                currentPaperSigs.add(getItemSignature(candidate));
                unseen = unseen.filter(cs => cs !== candidate);
            }
        }

        if (picked.length < count) {
            const fallback = shuffleArray(pool);
            for (let i = 0; i < fallback.length; i++) {
                if (picked.length >= count) break;
                const cs = fallback[i];
                const sig = getItemSignature(cs);
                if (!currentPaperSigs.has(sig)) {
                    picked.push(cs);
                    currentPaperSigs.add(sig);
                }
            }
        }
        return picked;
    }

    let pickedAi = pickFromPool(directAiCases, targetAiCases, true);
    let pickedQb = pickFromPool(directQbCases, targetQbCases, false);

    if (pickedQb.length < targetQbCases) {
        pickedQb = pickedQb.concat(pickFromPool(fallbackQbCases, targetQbCases - pickedQb.length, false));
    }
    if (pickedQb.length < targetQbCases && directAiCases.length > 0) {
        pickedAi = pickedAi.concat(pickFromPool(directAiCases, targetQbCases - pickedQb.length, true));
    }
    if (pickedAi.length + pickedQb.length < targetCases) {
        const needed = targetCases - (pickedAi.length + pickedQb.length);
        pickedQb = pickedQb.concat(pickFromPool(samePartQbCases.length > 0 ? samePartQbCases : rawQbPool, needed, false));
    }

    let chosen = shuffleArray(pickedAi.concat(pickedQb));
    if (chosen.length === 0 && rawQbPool.length > 0) {
        chosen = shuffleArray(rawQbPool).slice(0, targetCases);
    }

    chosen.forEach(cs => markItemSeen(cs, seenMcqs));
    saveSessionSeenSet(SESSION_MCQ_KEY, seenMcqs);
    return chosen;
}

function generateChapterDescriptivePaper(chapDef, aiPct = 50, diffDist = { diffEasy: 34, diffMed: 33, diffHard: 33 }) {
    const seenDesc = getSessionSeenSet(SESSION_DESC_KEY);
    const TOTAL_MARKS = 60;

    const rawAiDescs = getOptionalIdtAiDescPool();
    const aiPool = rawAiDescs.filter(q => itemMatchesIdtChapter(q, chapDef, false))
        .map(q => Object.assign({}, q, { _sourceBank: 'AI Bank' }));

    const rawMtps = (typeof descriptiveQuestions !== 'undefined' && Array.isArray(descriptiveQuestions)) ? descriptiveQuestions : [];
    const rawIcaibook = getOptionalIdtIcaiSmPool();
    const fullQb = rawMtps.concat(rawIcaibook);

    const qbPool = fullQb.filter(q => itemMatchesIdtChapter(q, chapDef, false))
        .map(q => Object.assign({}, q, { _sourceBank: 'Question Bank' }));

    const fallbackQbPool = fullQb.filter(q => itemMatchesIdtChapter(q, chapDef, true))
        .map(q => Object.assign({}, q, { _sourceBank: 'Question Bank' }));

    const samePartQbPool = fullQb.filter(q => {
        const resolved = (typeof resolveIdtChapterInfo === 'function') ? resolveIdtChapterInfo(q) : null;
        return resolved && resolved.part === chapDef.part;
    }).map(q => Object.assign({}, q, { _sourceBank: 'Question Bank' }));

    const effectiveAiPct = aiPool.length > 0 ? aiPct : 0;
    const targetAiMarks = Math.round(TOTAL_MARKS * (effectiveAiPct / 100));

    let remainingAiMarks = targetAiMarks;
    let remainingTotalMarks = TOTAL_MARKS;
    const usedBaseIds = new Set();
    const usedSigs = new Set();
    const questionsList = [];

    for (let qNum = 1; qNum <= 4; qNum++) {
        const pattern = CHAP_MARK_PATTERNS[Math.floor(Math.random() * CHAP_MARK_PATTERNS.length)];
        const chosenParts = [];

        for (let pIdx = 0; pIdx < pattern.length; pIdx++) {
            const targetMark = pattern[pIdx];
            const pAi = remainingTotalMarks > 0 ? Math.max(0, Math.min(1, remainingAiMarks / remainingTotalMarks)) : 0;
            const preferAi = (effectiveAiPct === 100) ? true : (effectiveAiPct === 0) ? false : (Math.random() < pAi);

            const filterAvail = (pool) => pool.filter(q => {
                const baseId = getBaseQuestionId(q.question_id);
                return !usedBaseIds.has(baseId) && !usedSigs.has(getItemSignature(q));
            });

            function pickFrom(pool, isAi = false) {
                if (!pool || pool.length === 0) return null;
                const unseen = pool.filter(q => !isItemSeen(q, seenDesc));
                let cands = unseen.length > 0 ? unseen : pool;
                if (isAi && diffDist) {
                    const targetDiff = sampleDifficulty(diffDist.diffEasy, diffDist.diffMed, diffDist.diffHard);
                    const diffMatched = cands.filter(q => (q.difficulty || q.diffuculty || '').toLowerCase() === targetDiff);
                    if (diffMatched.length > 0) cands = diffMatched;
                }
                const exact = cands.filter(q => Number(q.marks) === targetMark);
                if (exact.length > 0) return exact[Math.floor(Math.random() * exact.length)];
                const close = cands.filter(q => Math.abs((Number(q.marks) || 5) - targetMark) <= 2);
                if (close.length > 0) return close[Math.floor(Math.random() * close.length)];
                return cands[Math.floor(Math.random() * cands.length)];
            }

            let candidate = null;
            const aiAvail = filterAvail(aiPool);
            const qbAvail = filterAvail(qbPool);

            if (preferAi && aiAvail.length > 0) candidate = pickFrom(aiAvail, true);
            else if (!preferAi && qbAvail.length > 0) candidate = pickFrom(qbAvail, false);

            if (!candidate) candidate = preferAi ? pickFrom(qbAvail, false) : pickFrom(aiAvail, true);
            if (!candidate) candidate = pickFrom(filterAvail(fallbackQbPool), false);
            if (!candidate) candidate = pickFrom(filterAvail(samePartQbPool), false);
            if (!candidate) candidate = pickFrom(filterAvail(fullQb), false);
            if (!candidate && fullQb.length > 0) candidate = fullQb[Math.floor(Math.random() * fullQb.length)];

            if (candidate) {
                usedBaseIds.add(getBaseQuestionId(candidate.question_id));
                usedSigs.add(getItemSignature(candidate));
                markItemSeen(candidate, seenDesc);
                if (candidate._sourceBank === 'AI Bank') remainingAiMarks -= targetMark;
                remainingTotalMarks -= targetMark;
                chosenParts.push(Object.assign({}, candidate, { assignedMarks: Number(candidate.marks) || targetMark }));
            }
        }

        const totalQMarks = chosenParts.reduce((sum, p) => sum + Number(p.assignedMarks || p.marks || 0), 0);
        questionsList.push({
            placement: qNum,
            isCompulsory: qNum === 1,
            totalMarks: totalQMarks || 15,
            parts: chosenParts
        });
    }

    saveSessionSeenSet(SESSION_DESC_KEY, seenDesc);
    return questionsList;
}

document.addEventListener("DOMContentLoaded", () => {
    activeChapterDef = getSelectedChapterDef();
    currentChapDistribution = readDistributionParams('idt_chap');

    const qbMcqPool = (typeof mcqData !== 'undefined' && Array.isArray(mcqData)) ? mcqData : [];
    const aiMcqPool = getOptionalIdtAiMcqPool();
    if (qbMcqPool.length > 0 || aiMcqPool.length > 0) {
        examState.selectedMCQs = pickChapterMCQs(activeChapterDef, currentChapDistribution.aiPct, currentChapDistribution);
    }

    const qbDescPool = (typeof descriptiveQuestions !== 'undefined' && Array.isArray(descriptiveQuestions)) ? descriptiveQuestions : [];
    if (qbDescPool.length > 0 || getOptionalIdtIcaiSmPool().length > 0 || getOptionalIdtAiDescPool().length > 0) {
        examState.selectedDescriptive = generateChapterDescriptivePaper(activeChapterDef, currentChapDistribution.aiPct, currentChapDistribution);
    }

    generateExamData();
    renderIdtBookPages(examState);
    window.addEventListener('resize', debounce(() => { if (!examState.examCompleted) renderIdtBookPages(examState); }, 300));
});

function calculateMcqScore() {
    let totalPossible = 0;
    let score = 0;
    examState.selectedMCQs.forEach(block => {
        (block.questions || []).forEach(q => {
            totalPossible++;
            if (examState.userAnswersMap[q.question_id] === q.answer) score++;
        });
    });
    return {
        score: score,
        total: totalPossible,
        percent: totalPossible > 0 ? Math.round((score / totalPossible) * 100) : 0
    };
}

function generateExamData() {
    examState.rawExamElements = [];
    const examDate = getCurrentExamDate();
    const chapNameUpper = activeChapterDef ? activeChapterDef.name.toUpperCase() : "INDIRECT TAX LAWS";

    examState.rawExamElements.push(`
        <div class="watermark">CIDT5</div>
        <div class="header-center">
            FINAL EXAMINATION<br>
            PAPER - 5: INDIRECT TAX LAWS<br>
            ${examDate}<br>
            <div class="chap-header-badge" style="margin-top: 10px; font-size: 14px;">
                CHAPTER TEST: ${chapNameUpper}
            </div>
        </div>

        <div style="text-align: right; font-weight: bold; margin: 12px 0 8px 0; font-size: 14.5px;">
            Maximum Marks &ndash; 60 &nbsp;|&nbsp; Time Allowed &ndash; 1.5 Hours
        </div>

        <div class="header-center" style="margin-top: 8px; text-decoration: underline; font-weight: bold;">
            GENERAL INSTRUCTIONS
        </div>

        <ul class="instructions">
            <li><strong>Total Marks:</strong> 60 Marks. Duration: 1.5 Hours (90 Minutes).</li>
            <li><strong>Part I:</strong> Case Scenario MCQs (15 Marks). All questions in Part I are compulsory.</li>
            <li><strong>Part II:</strong> Descriptive Questions (45 Marks). <strong>Question No. 1 is compulsory</strong>. Answer any <strong>two</strong> questions from Question Nos. 2 to 4.</li>
            <li>Working notes and statutory sections must form part of your respective answers.</li>
            <li>Solutions and chapter weightage are revealed on submitting or when time expires.</li>
        </ul>
    `);

    if (examState.examCompleted) {
        const result = calculateMcqScore();
        examState.rawExamElements.push(`
            <div class="score-banner no-split">
                <h4>🎯 Exam Submission &amp; Scorecard</h4>
                <p><strong>Part I (MCQs):</strong> Scored <strong>${result.score}</strong> / <strong>${result.total}</strong> correct (${result.percent}%).</p>
                <p style="margin-top: 6px; font-size: 13.5px; color: #475569;"><strong>Part II (Descriptive):</strong> Compare your written answers with the ICAI model solutions below.</p>
            </div>
        `);
    }

    if (examState.selectedMCQs.length > 0) {
        examState.rawExamElements.push(`
            <div class="no-split" style="margin-top: 24px; margin-bottom: 12px; border-top: 2px solid #2563eb; padding-top: 10px;">
                <div style="font-weight: 800; font-size: 16px; color: #1e3a8a; text-align: center;">
                    PART I &ndash; CASE SCENARIOS &amp; OBJECTIVE QUESTIONS (15 Marks)
                </div>
                <div style="text-align: center; font-size: 13px; color: #64748b; margin-top: 3px;">
                    All questions are compulsory. Select the single most appropriate option.
                </div>
            </div>
        `);

        examState.selectedMCQs.forEach((block, bIdx) => {
            examState.rawExamElements.push(`<h3 class="no-split" style="color:#2563eb; border-bottom:1px solid #cbd5e1; padding-bottom:5px; margin-top:16px; display:block;">Case Scenario ${bIdx + 1}</h3>`);
            examState.rawExamElements = examState.rawExamElements.concat(splitHtmlIntoElements(prepareCaseStudyHtml(block.caseText)));

            (block.questions || []).forEach((q, qIdx) => {
                examState.rawExamElements.push(`<div class="mcq-item no-split" data-qid="${q.question_id}" style="height:12px; display:block;"></div>`);
                splitPlainTextForPagination(formatQuestionText(q.question)).forEach((chunk, chunkIdx) => {
                    const label = chunkIdx === 0 ? `<strong>Q${qIdx + 1}:</strong> ` : "";
                    examState.rawExamElements.push(`<span class="mcq-question-text" data-qid="${q.question_id}" style="display:inline; line-height:1.5; font-size:calc(15px * var(--font-scale));">${label}${chunk} </span>`);
                });
                examState.rawExamElements.push(`<div style="display:block; height:8px; width:100%;"></div>`);

                (q.options || []).forEach((opt, i) => {
                    const optionClasses = ["mcq-option", "no-split"];
                    if (examState.examCompleted && i === q.answer) optionClasses.push("correct-ans");
                    examState.rawExamElements.push(`<div class="${optionClasses.join(' ')}" data-qid="${q.question_id}" data-optidx="${i}" onclick="selectOption(this)" id="q-${bIdx}-${qIdx}-${i}">${sanitizeInsertedMathHtml(opt)}</div>`);
                });

                if (examState.examCompleted) {
                    const correctText = sanitizeInsertedMathHtml(q.options[q.answer]);
                    const userSelectedIdx = examState.userAnswersMap[q.question_id];
                    const userStatus = userSelectedIdx === undefined
                        ? `<span style="color:#64748b;">(Not Answered)</span>`
                        : (userSelectedIdx === q.answer
                            ? `<span style="color:#16a34a; font-weight:bold;">(Correct +1)</span>`
                            : `<span style="color:#dc2626; font-weight:bold;">(Incorrect)</span>`);
                    const explHtml = q.explanation ? `<br><span style="font-size:13px; color:#475569; margin-top:6px; display:block; line-height:1.45;"><strong>Explanation:</strong> ${formatExplanationHtml(q.explanation)}</span>` : "";
                    examState.rawExamElements.push(`<div class="solution-box no-split" style="margin-bottom:14px; display:block;"><strong>Correct Answer:</strong> Option ${String.fromCharCode(65 + q.answer)} &ndash; ${correctText} ${userStatus}${explHtml}</div>`);
                }
            });
        });
    }

    if (examState.selectedDescriptive.length > 0) {
        examState.rawExamElements.push(`
            <div class="no-split" style="margin-top: 35px; margin-bottom: 15px; border-top: 2px solid #2563eb; padding-top: 14px;">
                <div style="font-weight: 800; font-size: 16px; color: #1e3a8a; text-align: center;">
                    PART II &ndash; DESCRIPTIVE QUESTIONS (45 Marks)
                </div>
                <div style="background: #f8fafc; border-left: 4px solid #2563eb; padding: 10px 14px; margin-top: 10px; font-size: 13.5px; color: #334155; line-height: 1.5;">
                    <strong>Instructions:</strong> Question No. 1 is <strong>compulsory</strong>. Answer any <strong>two</strong> questions from Question Nos. 2 to 4.
                </div>
            </div>
        `);

        examState.selectedDescriptive.forEach(group => {
            const badgeType = group.isCompulsory
                ? `<span class="compulsory-badge">COMPULSORY &bull; ${group.totalMarks} MARKS</span>`
                : `<span class="choice-badge">${group.totalMarks} MARKS (CHOICE)</span>`;

            examState.rawExamElements.push(`
                <h3 class="no-split" style="color:#2563eb; border-bottom:1px solid #cbd5e1; padding-bottom:6px; margin-top:26px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap;">
                    <span>Question ${group.placement}</span>
                    ${badgeType}
                </h3>
            `);

            group.parts.forEach((part, index) => {
                const subChar = String.fromCharCode(97 + index);
                const subQuestionLabel = `<strong>${group.placement}(${subChar})</strong>`;
                const mVal = part.assignedMarks || part.marks || 5;

                if (!examState.examCompleted) {
                    const marksBadge = `<div class="no-split" style="background-color: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; padding: 3px 8px; border-radius: 4px; font-weight: bold; font-size: 13px; display: inline-block; margin-bottom: 8px;">[ ${mVal} Marks ]</div>`;
                    examState.rawExamElements = examState.rawExamElements.concat(splitHtmlIntoElements(sanitizeInsertedMathHtml(`${marksBadge}<br>${subQuestionLabel} ${part.question_html}`)));
                } else {
                    examState.rawExamElements.push(`<div class="no-split" style="background-color: #dcfce7; color: #166534; border: 1px solid #4ade80; padding: 4px 10px; border-radius: 4px; font-weight: bold; font-size: 13px; display: inline-block; margin-bottom: 8px; margin-top: 15px;">Solution Q${group.placement}(${subChar}) [${mVal} Marks]</div>`);
                    examState.rawExamElements = examState.rawExamElements.concat(splitHtmlIntoElements(sanitizeInsertedMathHtml(part.solution_html)));
                }
            });
        });
    }

    examState.rawExamElements.push(`<div class="header-center no-split" style="margin-top: 25%; color: #999; display:block;">[End of Question Paper Booklet]</div>`);

    if (!examState.examCompleted) {
        examState.rawExamElements.push(`<button id="finish-btn" class="finish-exam-btn no-split" style="display:block;" onclick="revealAnswers()">Finish &amp; Show Solutions</button>`);
    } else {
        examState.rawExamElements.push(`
            <div class="no-split" style="display:flex; flex-direction:column; gap:10px; margin-top:20px;">
                <button id="booklet-chap-btn" class="finish-exam-btn" style="background:#0f172a; color:white;" onclick="window.location.href='./chapgate.html'">Select Another Chapter</button>
                <button id="booklet-home-btn" class="finish-exam-btn" style="background:#2563eb; color:white;" onclick="window.location.href='./eidt.html'">Return to IDT Home</button>
            </div>
        `);
    }
}

function selectOption(el) {
    if (examState.examCompleted) return;
    const qid = el.dataset.qid;
    const optIdx = parseInt(el.dataset.optidx, 10);
    const options = qid
        ? Array.from(document.querySelectorAll('.mcq-option')).filter(opt => opt.dataset.qid === qid)
        : Array.from(el.parentElement.querySelectorAll('.mcq-option'));

    options.forEach(opt => {
        opt.style.borderColor = '#cbd5e1';
        examState.selectedOptions.delete(opt.id);
    });
    el.style.borderColor = '#2563eb';
    examState.selectedOptions.add(el.id);

    if (qid && !isNaN(optIdx)) {
        examState.userAnswersMap[qid] = optIdx;
    }
}

function revealAnswers() {
    examState.examCompleted = true;
    stopIdtExamTimer();

    const totalPoolMarks = examState.selectedDescriptive.reduce(
        (sum, group) => sum + (group.parts || []).reduce((s, p) => s + Number(p.assignedMarks || p.marks || 0), 0),
        0
    );

    if (typeof renderIdtReviewMode === 'function') {
        const chapLabel = activeChapterDef ? activeChapterDef.name : "Indirect Tax Laws";
        renderIdtReviewMode({
            examTitle: `Chapter Test: ${chapLabel}`,
            examSubtitle: "CA Final Paper 5: Indirect Tax Laws (60-Mark Chapter Mock)",
            examDate: getCurrentExamDate(),
            totalPaperAttemptMarks: 60,
            part1TotalMarks: 15,
            part2AttemptMarks: 45,
            part2PoolMarks: totalPoolMarks || 60,
            selectedMCQs: examState.selectedMCQs,
            selectedDescriptive: examState.selectedDescriptive,
            userAnswersMap: examState.userAnswersMap,
            fixedChapterDef: activeChapterDef,
            actions: [
                { label: "Print / Save PDF", variant: "outline", onClick: () => window.print() },
                { label: "Select Another Chapter", variant: "primary", href: "./chapgate.html" },
                { label: "Return to IDT Home", variant: "secondary", href: "./eidt.html" }
            ]
        });
        return;
    }

    const homeBtn = document.getElementById("home-btn");
    if (homeBtn) homeBtn.style.display = "block";
    const idtHomeBtn = document.getElementById("idt-home-btn");
    if (idtHomeBtn) idtHomeBtn.style.display = "block";
    generateExamData();
    renderIdtBookPages(examState);
}
