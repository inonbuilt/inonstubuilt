// ==========================================
// CA FINAL PAPER 5 (IDT) — CUSTOM MULTI-CHAPTER 100-MARK EXAM ENGINE
// ==========================================

const SESSION_MCQ_KEY = "cn_idt_custom_seen_mcqs";
const SESSION_DESC_KEY = "cn_idt_custom_seen_desc";

const examState = {
    rawExamElements: [],
    selectedOptions: new Set(),
    userAnswersMap: {},
    examCompleted: false,
    selectedMCQs: [],
    selectedDescriptive: [],
    durationSeconds: 3 * 60 * 60,
    onTimeout: () => finishExam(true)
};

let activeChapters = [];
let currentExamDistribution = { aiPct: 50, qbPct: 50 };

const CUSTOM_MARK_PATTERNS = [
    [14],
    [10, 4],
    [4, 10],
    [5, 5, 4],
    [5, 4, 5],
    [4, 5, 5],
    [6, 4, 4],
    [4, 6, 4]
];

function getCustomExamConfig() {
    const catalog = (typeof IDT_CHAPTER_CATALOG !== 'undefined') ? IDT_CHAPTER_CATALOG : [];
    let chaps = [];
    let aiPct = 50;

    try {
        let chapsParam = null;
        let aiParam = null;

        if (typeof URLSearchParams !== 'undefined') {
            const urlParams = new URLSearchParams(window.location.search);
            if (urlParams.has('chapters')) chapsParam = urlParams.get('chapters');
            if (urlParams.has('ai_pct')) aiParam = urlParams.get('ai_pct');
        }

        if (chapsParam) {
            const ids = chapsParam.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
            chaps = catalog.filter(c => ids.includes(c.id.toLowerCase()));
        } else {
            const saved = localStorage.getItem('idt_custom_chapters');
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    chaps = catalog.filter(c => parsed.includes(c.id));
                }
            }
        }

        if (aiParam !== null) {
            aiPct = parseInt(aiParam, 10);
        } else {
            const savedAi = localStorage.getItem('idt_custom_ai_pct');
            if (savedAi !== null) aiPct = parseInt(savedAi, 10);
        }
    } catch (e) {
        chaps = catalog;
        aiPct = 50;
    }

    if (!chaps || chaps.length === 0) chaps = catalog;
    if (isNaN(aiPct) || aiPct < 0) aiPct = 0;
    if (aiPct > 100) aiPct = 100;

    return {
        activeChapters: chaps,
        aiPct: aiPct,
        qbPct: 100 - aiPct
    };
}

function pickCustomMCQs(chaps, aiPct = 50, count = 3) {
    const seenMcqs = getSessionSeenSet(SESSION_MCQ_KEY);
    const currentPaperSigs = new Set();
    const chosenChapterIds = new Set();

    const rawAiPool = getOptionalIdtAiMcqPool();
    const directAiCases = rawAiPool.filter(cs => chaps.some(cDef => itemMatchesIdtChapter(cs, cDef, false)))
        .map(cs => Object.assign({}, cs, { _sourceBank: 'AI Bank', _cDef: resolveIdtChapterInfo(cs) }));

    const rawQbPool = (typeof mcqData !== 'undefined' && Array.isArray(mcqData)) ? mcqData : [];
    const directQbCases = rawQbPool.filter(cs => chaps.some(cDef => itemMatchesIdtChapter(cs, cDef, false)))
        .map(cs => Object.assign({}, cs, { _sourceBank: 'Question Bank', _cDef: resolveIdtChapterInfo(cs) }));

    const fallbackQbCases = rawQbPool.filter(cs => chaps.some(cDef => itemMatchesIdtChapter(cs, cDef, true)))
        .map(cs => Object.assign({}, cs, { _sourceBank: 'Question Bank', _cDef: resolveIdtChapterInfo(cs) }));

    let targetAiCases = 0;
    if (directAiCases.length > 0) {
        if (directQbCases.length === 0 && aiPct > 0) targetAiCases = count;
        else if (aiPct === 100) targetAiCases = count;
        else if (aiPct === 0) targetAiCases = 0;
        else if (aiPct >= 67) targetAiCases = 2;
        else if (aiPct <= 33) targetAiCases = 1;
        else targetAiCases = (Math.random() * 100 < aiPct) ? 2 : 1;
    }
    const targetQbCases = count - targetAiCases;

    function pickFromPool(pool, n) {
        if (!pool || pool.length === 0 || n <= 0) return [];
        const unseen = shuffleArray(pool.filter(cs => !isItemSeen(cs, seenMcqs)));
        const picked = [];

        for (let i = 0; i < unseen.length; i++) {
            if (picked.length >= n) break;
            const cs = unseen[i];
            const sig = getItemSignature(cs);
            const chId = cs._cDef ? cs._cDef.id : '';
            if (!currentPaperSigs.has(sig) && !chosenChapterIds.has(chId)) {
                picked.push(cs);
                currentPaperSigs.add(sig);
                chosenChapterIds.add(chId);
            }
        }
        for (let i = 0; i < unseen.length; i++) {
            if (picked.length >= n) break;
            const cs = unseen[i];
            const sig = getItemSignature(cs);
            if (!currentPaperSigs.has(sig)) {
                picked.push(cs);
                currentPaperSigs.add(sig);
            }
        }
        if (picked.length < n) {
            const fallback = shuffleArray(pool);
            for (let i = 0; i < fallback.length; i++) {
                if (picked.length >= n) break;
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

    let pickedAi = pickFromPool(directAiCases, targetAiCases);
    let pickedQb = pickFromPool(directQbCases, targetQbCases);

    if (pickedQb.length < targetQbCases) {
        pickedQb = pickedQb.concat(pickFromPool(fallbackQbCases, targetQbCases - pickedQb.length));
    }
    if (pickedQb.length < targetQbCases && directAiCases.length > 0) {
        pickedAi = pickedAi.concat(pickFromPool(directAiCases, targetQbCases - pickedQb.length));
    }

    const chosen = shuffleArray(pickedAi.concat(pickedQb));

    if (chosen.length < count) {
        const allCombined = directAiCases.concat(directQbCases).concat(rawQbPool.map(cs => Object.assign({}, cs, { _sourceBank: 'Question Bank' })));
        const fallback = shuffleArray(allCombined);
        for (let i = 0; i < fallback.length; i++) {
            if (chosen.length >= count) break;
            const cs = fallback[i];
            const sig = getItemSignature(cs);
            if (!currentPaperSigs.has(sig)) {
                chosen.push(cs);
                currentPaperSigs.add(sig);
            }
        }
    }

    chosen.forEach(cs => markItemSeen(cs, seenMcqs));
    saveSessionSeenSet(SESSION_MCQ_KEY, seenMcqs);
    return chosen;
}

function generateCustomDescriptivePaper(chaps, aiPct = 50) {
    const seenDesc = getSessionSeenSet(SESSION_DESC_KEY);
    const TOTAL_MARKS = 84;

    const rawAiDescs = getOptionalIdtAiDescPool();
    const aiPool = rawAiDescs.filter(q => chaps.some(cDef => itemMatchesIdtChapter(q, cDef, false)))
        .map(q => Object.assign({}, q, { _sourceBank: 'AI Bank', _cDef: resolveIdtChapterInfo(q) }));

    const rawMtps = (typeof descriptiveQuestions !== 'undefined' && Array.isArray(descriptiveQuestions)) ? descriptiveQuestions : [];
    const rawIcaibook = getOptionalIdtIcaiSmPool();
    const fullQb = rawMtps.concat(rawIcaibook);

    const qbPool = fullQb.filter(q => chaps.some(cDef => itemMatchesIdtChapter(q, cDef, false)))
        .map(q => Object.assign({}, q, { _sourceBank: 'Question Bank', _cDef: resolveIdtChapterInfo(q) }));

    const fallbackQbPool = fullQb.filter(q => chaps.some(cDef => itemMatchesIdtChapter(q, cDef, true)))
        .map(q => Object.assign({}, q, { _sourceBank: 'Question Bank', _cDef: resolveIdtChapterInfo(q) }));

    const selectedPartsSet = new Set(chaps.map(c => c.part));
    const samePartQbPool = fullQb.filter(q => {
        const resolved = resolveIdtChapterInfo(q);
        return resolved && selectedPartsSet.has(resolved.part);
    }).map(q => Object.assign({}, q, { _sourceBank: 'Question Bank', _cDef: resolveIdtChapterInfo(q) }));

    const effectiveAiPct = aiPool.length > 0 ? aiPct : 0;
    const targetAiMarks = Math.round(TOTAL_MARKS * (effectiveAiPct / 100));

    let remainingAiMarks = targetAiMarks;
    let remainingTotalMarks = TOTAL_MARKS;
    const usedBaseIds = new Set();
    const usedSigs = new Set();
    const questionsList = [];

    for (let qNum = 1; qNum <= 6; qNum++) {
        const pattern = CUSTOM_MARK_PATTERNS[Math.floor(Math.random() * CUSTOM_MARK_PATTERNS.length)];
        const chosenParts = [];

        for (let pIdx = 0; pIdx < pattern.length; pIdx++) {
            const targetMark = pattern[pIdx];
            const pAi = remainingTotalMarks > 0 ? Math.max(0, Math.min(1, remainingAiMarks / remainingTotalMarks)) : 0;
            const preferAi = (effectiveAiPct === 100) ? true : (effectiveAiPct === 0) ? false : (Math.random() < pAi);

            const filterAvail = (pool) => pool.filter(q => {
                const baseId = getBaseQuestionId(q.question_id);
                return !usedBaseIds.has(baseId) && !usedSigs.has(getItemSignature(q));
            });

            function pickFrom(pool) {
                if (!pool || pool.length === 0) return null;
                const unseen = pool.filter(q => !isItemSeen(q, seenDesc));
                const cands = unseen.length > 0 ? unseen : pool;
                const exact = cands.filter(q => Number(q.marks) === targetMark);
                if (exact.length > 0) return exact[Math.floor(Math.random() * exact.length)];
                const close = cands.filter(q => Math.abs((Number(q.marks) || 5) - targetMark) <= 2);
                if (close.length > 0) return close[Math.floor(Math.random() * close.length)];
                return cands[Math.floor(Math.random() * cands.length)];
            }

            let candidate = null;
            const aiAvail = filterAvail(aiPool);
            const qbAvail = filterAvail(qbPool);

            if (preferAi && aiAvail.length > 0) candidate = pickFrom(aiAvail);
            else if (!preferAi && qbAvail.length > 0) candidate = pickFrom(qbAvail);

            if (!candidate) candidate = preferAi ? pickFrom(qbAvail) : pickFrom(aiAvail);
            if (!candidate) candidate = pickFrom(filterAvail(fallbackQbPool));
            if (!candidate) candidate = pickFrom(filterAvail(samePartQbPool));
            if (!candidate) candidate = pickFrom(filterAvail(fullQb));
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
            totalMarks: totalQMarks || 14,
            parts: chosenParts
        });
    }

    saveSessionSeenSet(SESSION_DESC_KEY, seenDesc);
    return questionsList;
}

document.addEventListener("DOMContentLoaded", () => {
    const config = getCustomExamConfig();
    activeChapters = config.activeChapters;
    currentExamDistribution = { aiPct: config.aiPct, qbPct: config.qbPct };

    const qbMcqPool = (typeof mcqData !== 'undefined' && Array.isArray(mcqData)) ? mcqData : [];
    const aiMcqPool = getOptionalIdtAiMcqPool();
    if (qbMcqPool.length > 0 || aiMcqPool.length > 0) {
        examState.selectedMCQs = pickCustomMCQs(activeChapters, currentExamDistribution.aiPct, 3);
    }

    const qbDescPool = (typeof descriptiveQuestions !== 'undefined' && Array.isArray(descriptiveQuestions)) ? descriptiveQuestions : [];
    if (qbDescPool.length > 0 || getOptionalIdtIcaiSmPool().length > 0 || getOptionalIdtAiDescPool().length > 0) {
        examState.selectedDescriptive = generateCustomDescriptivePaper(activeChapters, currentExamDistribution.aiPct);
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
    const previewTags = activeChapters.slice(0, 12).map(c => `<span class="scope-tag">${c.name}</span>`).join(' ')
        + (activeChapters.length > 12 ? ` <span class="scope-tag">+${activeChapters.length - 12} more</span>` : '');

    examState.rawExamElements.push(`
        <div class="watermark">CIDT5</div>
        <div class="header-center">
            FINAL EXAMINATION<br>
            PAPER - 5: INDIRECT TAX LAWS<br>
            ${examDate}<br>
            <div class="custom-header-badge">
                CUSTOM MOCK EXAMINATION (${activeChapters.length} CHAPTERS)
            </div>
        </div>

        <div style="text-align: center; margin: 10px 0 6px 0;">
            <div class="scope-tag-wrap">${previewTags}</div>
        </div>

        <div style="text-align: right; font-weight: bold; margin: 10px 0; font-size: 14.5px;">
            Maximum Marks &ndash; 100 &nbsp;|&nbsp; Time Allowed &ndash; 3 Hours
        </div>

        <div class="header-center" style="margin-top: 8px; text-decoration: underline; font-weight: bold;">
            GENERAL INSTRUCTIONS
        </div>

        <ul class="instructions">
            <li>Part I: Objective Type Questions (30 Marks). All 3 Case Scenarios are compulsory.</li>
            <li>Part II: Descriptive Answers (70 Marks). Question No. 1 is compulsory. Answer any <strong>four</strong> questions from Question Nos. 2 to 6.</li>
            <li>Duration of the examination is 3 hours (180 Minutes).</li>
            <li><strong>Syllabus Scope:</strong> Questions prioritize your ${activeChapters.length} chosen chapter(s).</li>
            <li>Working notes and statutory references must form part of your respective answers.</li>
        </ul>
    `);

    if (examState.examCompleted) {
        const result = calculateMcqScore();
        examState.rawExamElements.push(`
            <div class="score-banner no-split">
                <h4>🎯 Custom Exam Scorecard</h4>
                <p><strong>Part I (MCQs):</strong> Scored <strong>${result.score}</strong> / <strong>${result.total}</strong> correct (${result.percent}%).</p>
                <p style="margin-top: 6px; font-size: 13.5px; color: #475569;"><strong>Part II (Descriptive):</strong> Review model answers and marking breakdown below.</p>
            </div>
        `);
    }

    if (examState.selectedMCQs.length > 0) {
        examState.rawExamElements.push(`
            <div class="header-center section-divider no-split" style="margin: 25px 0 15px 0; font-size: 15px; font-weight: bold; border-top: 2px solid #0f172a; padding-top: 12px; text-transform: uppercase;">
                PART I &ndash; MULTIPLE CHOICE QUESTIONS (30 MARKS)
            </div>
        `);

        examState.selectedMCQs.forEach((block, bIdx) => {
            examState.rawExamElements.push(`<h3 class="no-split" style="color:#0f172a; border-bottom:1.5px solid #0f172a; padding-bottom:4px; margin-top:18px; margin-bottom:10px; font-size:15px; font-weight:bold; display:block; letter-spacing:0.5px;">CASE SCENARIO ${bIdx + 1}</h3>`);
            examState.rawExamElements = examState.rawExamElements.concat(splitHtmlIntoElements(prepareCaseStudyHtml(block.caseText)));

            (block.questions || []).forEach((q, qIdx) => {
                examState.rawExamElements.push(`<div class="mcq-item no-split" data-qid="${q.question_id}" style="height:14px; display:block;"></div>`);
                splitPlainTextForPagination(formatQuestionText(q.question)).forEach((chunk, chunkIdx) => {
                    const label = chunkIdx === 0 ? `<strong>Q${qIdx + 1}:</strong> ` : "";
                    examState.rawExamElements.push(`<span class="mcq-question-text" data-qid="${q.question_id}" style="display:inline; line-height:1.5; font-size:calc(15px * var(--font-scale));">${label}${chunk} </span>`);
                });
                examState.rawExamElements.push(`<div style="display:block; height:8px; width:100%;"></div>`);

                (q.options || []).forEach((opt, i) => {
                    const isCorrect = examState.examCompleted && (i === q.answer) ? "correct-ans" : "";
                    const isUserChoice = (examState.userAnswersMap[q.question_id] === i) ? "selected" : "";
                    examState.rawExamElements.push(`<div class="mcq-option no-split ${isCorrect} ${isUserChoice}" data-qid="${q.question_id}" data-optidx="${i}" onclick="selectOption(this)" id="q-${bIdx}-${qIdx}-${i}">${sanitizeInsertedMathHtml(opt)}</div>`);
                });

                if (examState.examCompleted) {
                    const explHtml = q.explanation ? `<br><span style="font-size:13px; color:#475569; margin-top:4px; display:block; line-height:1.45;"><strong>Explanation:</strong> ${formatExplanationHtml(q.explanation)}</span>` : "";
                    examState.rawExamElements.push(`<div class="solution-box no-split" style="margin-bottom:15px; display:block;"><strong>Correct Answer:</strong> Option ${String.fromCharCode(65 + q.answer)} &ndash; ${sanitizeInsertedMathHtml(q.options[q.answer])}${explHtml}</div>`);
                }
            });
        });
    }

    if (examState.selectedDescriptive.length > 0) {
        examState.rawExamElements.push(`
            <div class="header-center section-divider no-split" style="margin: 30px 0 15px 0; font-size: 15px; font-weight: bold; border-top: 2px solid #0f172a; padding-top: 14px; text-transform: uppercase;">
                PART II &ndash; DESCRIPTIVE QUESTIONS (70 MARKS)<br>
                <span style="font-size: 13px; font-weight: normal; color: #475569;">Question 1 is compulsory. Answer any four from Questions 2 to 6.</span>
            </div>
        `);

        examState.selectedDescriptive.forEach((group, gIdx) => {
            const qNum = group.placement || (gIdx + 1);
            const compLabel = (qNum === 1) ? " (Compulsory)" : "";
            examState.rawExamElements.push(`<h3 class="no-split" style="color:#0f172a; border-bottom:1.5px solid #0f172a; padding-bottom:4px; margin-top:22px; margin-bottom:8px; font-size:15px; font-weight:bold; display:block;">Question ${qNum}${compLabel}</h3>`);

            group.parts.forEach((q, pIdx) => {
                const partLabel = String.fromCharCode(97 + pIdx);
                const marksVal = q.assignedMarks || q.marks || 5;
                if (!examState.examCompleted) {
                    examState.rawExamElements.push(`<div class="no-split" style="background-color: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; padding: 4px 8px; border-radius: 4px; font-weight: bold; font-size: 13px; display: inline-block; margin-bottom: 8px;">[ ${marksVal} Marks ]</div>`);
                }
                examState.rawExamElements = examState.rawExamElements.concat(splitHtmlIntoElements(sanitizeInsertedMathHtml(q.question_html)));

                if (examState.examCompleted && q.solution_html) {
                    examState.rawExamElements.push(`
                        <div class="solution-box no-split" style="margin-top: 12px; margin-bottom: 18px; display: block;">
                            <div style="font-weight: 700; color: #1e40af; margin-bottom: 6px; border-bottom: 1px solid #bfdbfe; padding-bottom: 3px;">
                                Model Solution &bull; Question ${qNum}(${partLabel}) &ndash; ${marksVal} Marks
                            </div>
                            ${sanitizeInsertedMathHtml(q.solution_html)}
                        </div>
                    `);
                }
            });
        });
    }

    if (!examState.examCompleted) {
        examState.rawExamElements.push(`
            <div class="finish-btn-container no-split" style="text-align: center; margin: 30px 0; display: block;">
                <button type="button" class="finish-exam-btn" onclick="finishExam()">Submit &amp; Reveal Complete Solutions</button>
            </div>
        `);
    }
}

function selectOption(el) {
    if (examState.examCompleted) return;
    const qid = el.getAttribute('data-qid');
    const allOpts = document.querySelectorAll(`.mcq-option[data-qid="${qid}"]`);
    allOpts.forEach(opt => {
        opt.classList.remove('selected');
        opt.style.borderColor = '#cbd5e1';
    });
    el.classList.add('selected');
    el.style.borderColor = '#2563eb';
    const optIdx = parseInt(el.getAttribute('data-optidx') || el.id.split('-').pop(), 10);
    if (!isNaN(optIdx)) examState.userAnswersMap[qid] = optIdx;
}

function finishExam(skipConfirm = false) {
    if (examState.examCompleted) return;
    if (!skipConfirm && !confirm("Are you sure you want to conclude the exam? Once submitted, your answers will be locked and complete solutions will be revealed.")) {
        return;
    }
    examState.examCompleted = true;
    stopIdtExamTimer();

    const totalPoolMarks = examState.selectedDescriptive.reduce(
        (sum, group) => sum + (group.parts || []).reduce((s, p) => s + Number(p.assignedMarks || p.marks || 0), 0),
        0
    );

    if (typeof renderIdtReviewMode === 'function') {
        renderIdtReviewMode({
            examTitle: `Custom Mock Examination (${activeChapters.length} Chapters)`,
            examSubtitle: "CA Final Paper 5: Indirect Tax Laws",
            examDate: getCurrentExamDate(),
            totalPaperAttemptMarks: 100,
            part1TotalMarks: 30,
            part2AttemptMarks: 70,
            part2PoolMarks: totalPoolMarks || 84,
            selectedMCQs: examState.selectedMCQs,
            selectedDescriptive: examState.selectedDescriptive,
            userAnswersMap: examState.userAnswersMap,
            activeChapters: activeChapters,
            actions: [
                { label: "Print / Save PDF", variant: "outline", onClick: () => window.print() },
                { label: "Configure Another Custom Exam", variant: "primary", href: "./customexam.html" },
                { label: "Return to IDT Home", variant: "secondary", href: "./eidt.html" }
            ]
        });
        return;
    }

    const homeBtn = document.getElementById("home-btn");
    if (homeBtn) homeBtn.style.display = "block";
    generateExamData();
    renderIdtBookPages(examState);
}
