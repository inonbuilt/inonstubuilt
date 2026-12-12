// ==========================================
// CA FINAL PAPER 5 (IDT) — PREFINAL 100-MARK EXAM ENGINE
// ==========================================

const SESSION_MCQ_KEY = "cn_idt_seen_mcqs";
const SESSION_DESC_KEY = "cn_idt_seen_desc";

const examState = {
    rawExamElements: [],
    selectedOptions: new Set(),
    userAnswersMap: {},
    examCompleted: false,
    selectedMCQs: [],
    selectedDescriptive: [],
    durationSeconds: (3 * 60 * 60) + (15 * 60),
    onTimeout: () => revealAnswers()
};

let currentExamDistribution = { aiPct: 50, qbPct: 50, diffEasy: 34, diffMed: 33, diffHard: 33 };

function getMtpPlacement(q) {
    const match = q.question_id && q.question_id.match(/_(\d)[a-c]?(?:_OR)?$/i);
    if (match) {
        return parseInt(match[1], 10);
    }
    return Number(q.placement) || 1;
}

function getQuestionWeight(q) {
    const ch = (typeof resolveIdtChapterInfo === 'function') ? resolveIdtChapterInfo(q) : null;
    return ch ? (ch.icaiWeight || 5) : 5;
}

function pickSessionMCQs(qbPool, aiPool, count = 3, aiPct = 50, diffDist = { diffEasy: 34, diffMed: 33, diffHard: 33 }) {
    if (!Array.isArray(qbPool)) qbPool = [];
    if (!Array.isArray(aiPool)) aiPool = [];

    let seenMcqs = getSessionSeenSet(SESSION_MCQ_KEY);
    const currentPaperSigs = new Set();
    const chosenChapterIds = new Set();

    let targetAiCases = 0;
    if (aiPool.length === 0) {
        targetAiCases = 0;
    } else if (qbPool.length === 0 || aiPct === 100) {
        targetAiCases = count;
    } else if (aiPct === 0) {
        targetAiCases = 0;
    } else if (aiPct >= 67) {
        targetAiCases = 2;
    } else if (aiPct <= 33) {
        targetAiCases = 1;
    } else {
        targetAiCases = (Math.random() * 100 < aiPct) ? 2 : 1;
    }
    const targetQbCases = count - targetAiCases;

    function pickFromPool(sourcePool, n, sourceLabel, dist) {
        if (!Array.isArray(sourcePool) || sourcePool.length === 0 || n <= 0) return [];
        const taggedPool = sourcePool.map(cs => Object.assign({}, cs, {
            _sourceBank: sourceLabel,
            _meta: (typeof resolveIdtChapterInfo === 'function') ? resolveIdtChapterInfo(cs) : null
        }));
        let unseen = shuffleArray(taggedPool.filter(cs => !isItemSeen(cs, seenMcqs)));
        const picked = [];

        for (let k = 0; k < n; k++) {
            const targetDiff = (sourceLabel === 'AI Bank' && dist)
                ? sampleDifficulty(dist.diffEasy, dist.diffMed, dist.diffHard)
                : null;

            let candidate = null;
            if (targetDiff) {
                candidate = unseen.find(cs => {
                    const d = (cs.difficulty || cs.diffuculty || '').toLowerCase();
                    const chId = cs._meta ? cs._meta.id : '';
                    return d === targetDiff && !currentPaperSigs.has(getItemSignature(cs)) && !chosenChapterIds.has(chId);
                });
                if (!candidate) {
                    candidate = unseen.find(cs => {
                        const d = (cs.difficulty || cs.diffuculty || '').toLowerCase();
                        return d === targetDiff && !currentPaperSigs.has(getItemSignature(cs));
                    });
                }
            }
            if (!candidate) {
                candidate = unseen.find(cs => {
                    const chId = cs._meta ? cs._meta.id : '';
                    return !currentPaperSigs.has(getItemSignature(cs)) && !chosenChapterIds.has(chId);
                });
            }
            if (!candidate) {
                candidate = unseen.find(cs => !currentPaperSigs.has(getItemSignature(cs)));
            }
            if (candidate) {
                picked.push(candidate);
                currentPaperSigs.add(getItemSignature(candidate));
                if (candidate._meta) chosenChapterIds.add(candidate._meta.id);
                unseen = unseen.filter(cs => cs !== candidate);
            }
        }

        if (picked.length < n) {
            const fallback = shuffleArray(taggedPool);
            for (let i = 0; i < fallback.length; i++) {
                const cs = fallback[i];
                if (picked.length >= n) break;
                const sig = getItemSignature(cs);
                if (!currentPaperSigs.has(sig)) {
                    picked.push(cs);
                    currentPaperSigs.add(sig);
                    if (cs._meta) chosenChapterIds.add(cs._meta.id);
                }
            }
        }
        return picked;
    }

    const pickedAi = pickFromPool(aiPool, targetAiCases, 'AI Bank', diffDist);
    const pickedQb = pickFromPool(qbPool, targetQbCases, 'Question Bank', null);
    const chosen = shuffleArray(pickedAi.concat(pickedQb));

    if (chosen.length < count) {
        const combined = qbPool.map(cs => Object.assign({}, cs, { _sourceBank: 'Question Bank' }))
            .concat(aiPool.map(cs => Object.assign({}, cs, { _sourceBank: 'AI Bank' })));
        const fallback = shuffleArray(combined);
        for (let i = 0; i < fallback.length; i++) {
            const cs = fallback[i];
            if (chosen.length >= count) break;
            const sig = getItemSignature(cs);
            if (!currentPaperSigs.has(sig)) {
                chosen.push(cs);
                currentPaperSigs.add(sig);
            }
        }
    }

    if (seenMcqs.size + chosen.length >= qbPool.length + aiPool.length) {
        seenMcqs.clear();
    }
    chosen.forEach(cs => markItemSeen(cs, seenMcqs));
    saveSessionSeenSet(SESSION_MCQ_KEY, seenMcqs);
    return chosen;
}

function generateRandomPaper(aiPct = 50, diffDist = { diffEasy: 34, diffMed: 33, diffHard: 33 }) {
    const TOTAL_DESCRIPTIVE_MARKS = 84;
    const MARK_PATTERNS = {
        1: [[14], [10, 4]],
        2: [[10, 4]],
        3: [[5, 5, 4], [6, 4, 4]],
        4: [[5, 5, 4], [6, 4, 4]],
        5: [[5, 5, 4], [6, 4, 4]],
        6: [[6, 4, 4], [5, 5, 4]]
    };

    const seenDesc = getSessionSeenSet(SESSION_DESC_KEY);
    const mtpPool = (typeof descriptiveQuestions !== 'undefined' && Array.isArray(descriptiveQuestions) ? descriptiveQuestions : [])
        .map(q => Object.assign({}, q, {
            _sourceBank: 'Question Bank',
            _subSource: 'MTP',
            _meta: (typeof resolveIdtChapterInfo === 'function') ? resolveIdtChapterInfo(q) : null
        }));
    const icaiPool = getOptionalIdtIcaiSmPool().map(q => Object.assign({}, q, {
        _sourceBank: 'Question Bank',
        _subSource: 'ICAI',
        _meta: (typeof resolveIdtChapterInfo === 'function') ? resolveIdtChapterInfo(q) : null
    }));
    const aiPool = getOptionalIdtAiDescPool().map(q => Object.assign({}, q, {
        _sourceBank: 'AI Bank',
        _meta: (typeof resolveIdtChapterInfo === 'function') ? resolveIdtChapterInfo(q) : null
    }));

    const effectiveAiPct = aiPool.length > 0 ? aiPct : 0;
    const targetAiMarks = Math.round(TOTAL_DESCRIPTIVE_MARKS * (effectiveAiPct / 100));
    const allPool = aiPool.concat(mtpPool).concat(icaiPool);

    for (let attempt = 0; attempt < 300; attempt++) {
        const strictUnseenOnly = attempt < 180;
        const usedBaseIds = new Set();
        const usedSigs = new Set();
        let remainingAiMarks = targetAiMarks;
        let remainingTotalMarks = TOTAL_DESCRIPTIVE_MARKS;
        let customsMarks = 0; // Target ~16-24 marks from Customs & FTP out of 84M
        const questions = [];
        let success = true;

        for (let qNum = 1; qNum <= 6; qNum++) {
            const patterns = MARK_PATTERNS[qNum] || [[5, 5, 4]];
            const pattern = patterns[Math.floor(Math.random() * patterns.length)];
            const chosenParts = [];

            for (let i = 0; i < pattern.length; i++) {
                const mark = pattern[i];
                const pAi = remainingTotalMarks > 0 ? Math.max(0, Math.min(1, remainingAiMarks / remainingTotalMarks)) : 0;
                const preferAi = (effectiveAiPct === 100) ? true : (effectiveAiPct === 0) ? false : (Math.random() < pAi);
                const isLastSubPartOfCustomsSlot = (qNum >= 2 && qNum <= 6 && i === pattern.length - 1);

                function filterPool(pool, enforcePlacement, enforceUnseen) {
                    return pool.filter(q => {
                        if (Number(q.marks) !== mark) return false;
                        const baseId = getBaseQuestionId(q.question_id);
                        if (usedBaseIds.has(baseId) || usedSigs.has(getItemSignature(q))) return false;
                        if (enforceUnseen && isItemSeen(q, seenDesc)) return false;
                        if (enforcePlacement && q._subSource === 'MTP' && getMtpPlacement(q) !== qNum) return false;

                        const partType = q._meta ? q._meta.part : 'GST';
                        const isCustomsOrFtp = (partType === 'Customs' || partType === 'FTP');
                        if (qNum === 1 && isCustomsOrFtp) return false;
                        if (isLastSubPartOfCustomsSlot && customsMarks < 20 && !isCustomsOrFtp) return false;
                        if (!isLastSubPartOfCustomsSlot && isCustomsOrFtp) return false;
                        return true;
                    });
                }

                let candidates = filterPool(allPool, true, strictUnseenOnly);
                if (candidates.length === 0) candidates = filterPool(allPool, false, strictUnseenOnly);
                if (candidates.length === 0) candidates = filterPool(allPool, true, false);
                if (candidates.length === 0) candidates = filterPool(allPool, false, false);
                if (candidates.length === 0) {
                    candidates = allPool.filter(q => {
                        if (Number(q.marks) !== mark) return false;
                        const baseId = getBaseQuestionId(q.question_id);
                        return !usedBaseIds.has(baseId) && !usedSigs.has(getItemSignature(q));
                    });
                }

                if (candidates.length === 0) { success = false; break; }

                const aiMatches = candidates.filter(q => q._sourceBank === 'AI Bank');
                const qbMatches = candidates.filter(q => q._sourceBank !== 'AI Bank');
                let candidate = null;

                if (preferAi && aiMatches.length > 0) {
                    const targetDiff = sampleDifficulty(diffDist.diffEasy, diffDist.diffMed, diffDist.diffHard);
                    const matchedDiff = aiMatches.filter(q => (q.difficulty || q.diffuculty || '').toLowerCase() === targetDiff);
                    const pool = matchedDiff.length > 0 ? matchedDiff : aiMatches;
                    candidate = pool[Math.floor(Math.random() * pool.length)];
                } else {
                    const pool = qbMatches.length > 0 ? qbMatches : candidates;
                    candidate = pool[Math.floor(Math.random() * pool.length)];
                }

                if (!candidate) { success = false; break; }

                usedBaseIds.add(getBaseQuestionId(candidate.question_id));
                usedSigs.add(getItemSignature(candidate));
                const partType = candidate._meta ? candidate._meta.part : 'GST';
                if (partType === 'Customs' || partType === 'FTP') customsMarks += mark;
                if (candidate._sourceBank === 'AI Bank') remainingAiMarks -= mark;
                remainingTotalMarks -= mark;
                chosenParts.push(candidate);
            }

            if (!success) break;
            questions.push({ placement: qNum, parts: chosenParts });
        }

        if (success && (customsMarks >= 12 || attempt > 200)) {
            if (!strictUnseenOnly) seenDesc.clear();
            questions.forEach(group => group.parts.forEach(part => markItemSeen(part, seenDesc)));
            saveSessionSeenSet(SESSION_DESC_KEY, seenDesc);
            return questions;
        }
    }

    // Fallback by MTP placement
    seenDesc.clear();
    const fallbackQuestions = [];
    const fallbackUsedBaseIds = new Set();
    const fallbackUsedSigs = new Set();
    for (let qNum = 1; qNum <= 6; qNum++) {
        const availableParts = allPool.filter(q => {
            const baseId = getBaseQuestionId(q.question_id);
            return getMtpPlacement(q) === qNum && !fallbackUsedBaseIds.has(baseId) && !fallbackUsedSigs.has(getItemSignature(q));
        });
        const shuffled = shuffleArray(availableParts);
        const parts = [];
        let sum = 0;
        for (let i = 0; i < shuffled.length; i++) {
            const q = shuffled[i];
            const m = Number(q.marks) || 0;
            const baseId = getBaseQuestionId(q.question_id);
            if (!fallbackUsedBaseIds.has(baseId) && sum + m <= 14) {
                parts.push(q);
                fallbackUsedBaseIds.add(baseId);
                fallbackUsedSigs.add(getItemSignature(q));
                sum += m;
                if (sum === 14) break;
            }
        }
        fallbackQuestions.push({ placement: qNum, parts: parts });
    }
    fallbackQuestions.forEach(group => group.parts.forEach(part => markItemSeen(part, seenDesc)));
    saveSessionSeenSet(SESSION_DESC_KEY, seenDesc);
    return fallbackQuestions;
}

// ==========================================
// INITIALIZATION & DATA RENDERING
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
    currentExamDistribution = readDistributionParams('idt_exam');

    const qbMcqPool = (typeof mcqData !== 'undefined' && Array.isArray(mcqData)) ? mcqData : [];
    const aiMcqPool = getOptionalIdtAiMcqPool();
    if (qbMcqPool.length > 0 || aiMcqPool.length > 0) {
        examState.selectedMCQs = pickSessionMCQs(qbMcqPool, aiMcqPool, 3, currentExamDistribution.aiPct, currentExamDistribution);
    }

    const qbDescPool = (typeof descriptiveQuestions !== 'undefined' && Array.isArray(descriptiveQuestions)) ? descriptiveQuestions : [];
    if (qbDescPool.length > 0 || getOptionalIdtIcaiSmPool().length > 0 || getOptionalIdtAiDescPool().length > 0) {
        examState.selectedDescriptive = generateRandomPaper(currentExamDistribution.aiPct, currentExamDistribution);
    }

    generateExamData();
    renderIdtBookPages(examState);
    window.addEventListener('resize', debounce(() => { if (!examState.examCompleted) renderIdtBookPages(examState); }, 300));
});

function generateExamData() {
    examState.rawExamElements = [];
    const examDate = getCurrentExamDate();

    examState.rawExamElements.push(`
        <div class="watermark">CIDT5</div>
        <div class="header-center">FINAL EXAM<br>PAPER - 5<br>${examDate}<br>INDIRECT TAX LAWS</div>
        <div style="text-align: right; font-weight: bold; margin: 10px 0;">Maximum Marks - 100</div>
        <div class="header-center" style="margin-top: 10px; text-decoration: underline;">GENERAL INSTRUCTIONS</div>
        <ul class="instructions">
            <li>Part I: Objective Type Questions (30 Marks). All Case Scenarios are compulsory.</li>
            <li>Part II: Descriptive Answers (70 Marks). Question 1 is compulsory (14 Marks). Answer any four out of Questions 2 to 6.</li>
            <li>Duration of the examination is 3 hours (180 Minutes).</li>
            <li>Working notes should form part of the respective answers.</li>
            <li>Appropriate statutory provisions and assumptions should be stated clearly.</li>
        </ul>
    `);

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
                    examState.rawExamElements.push(`<div class="mcq-option no-split ${isCorrect}" data-qid="${q.question_id}" data-optidx="${i}" onclick="selectOption(this)" id="q-${bIdx}-${qIdx}-${i}">${sanitizeInsertedMathHtml(opt)}</div>`);
                });
                if (examState.examCompleted) {
                    const explHtml = q.explanation ? `<br><span style="font-size:13px; color:#475569; margin-top:6px; display:block; line-height:1.45;"><strong>Explanation:</strong> ${formatExplanationHtml(q.explanation)}</span>` : "";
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
        examState.selectedDescriptive.forEach(group => {
            const compLabel = group.placement === 1 ? " (Compulsory)" : "";
            examState.rawExamElements.push(`<h3 class="no-split" style="color:#0f172a; border-bottom:1.5px solid #0f172a; padding-bottom:4px; margin-top:22px; margin-bottom:8px; font-size:15px; font-weight:bold; display:block;">Question ${group.placement}${compLabel}</h3>`);
            group.parts.forEach((part, index) => {
                const label = group.parts.length > 1 ? `<strong>(${String.fromCharCode(97 + index)})</strong> ` : "";
                if (!examState.examCompleted) {
                    const marksBadge = `<div class="no-split" style="background-color: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; padding: 4px 8px; border-radius: 4px; font-weight: bold; font-size: 13px; display: inline-block; margin-bottom: 8px;">[ ${part.marks} Marks ]</div>`;
                    const wrappedHtml = `${marksBadge}<br>${label}${part.question_html}`;
                    examState.rawExamElements = examState.rawExamElements.concat(splitHtmlIntoElements(sanitizeInsertedMathHtml(wrappedHtml)));
                } else {
                    const solBadge = `<div class="no-split" style="background-color: #dcfce7; color: #166534; border: 1px solid #4ade80; padding: 4px 8px; border-radius: 4px; font-weight: bold; font-size: 13px; display: inline-block; margin-bottom: 8px; margin-top: 15px;">Solution Q${group.placement} ${label}</div>`;
                    examState.rawExamElements.push(solBadge);
                    examState.rawExamElements = examState.rawExamElements.concat(splitHtmlIntoElements(sanitizeInsertedMathHtml(part.solution_html)));
                }
            });
        });
    }

    examState.rawExamElements.push(`<div class="header-center no-split" style="margin-top: 30%; color: #999; display:block;">[End of Booklet]</div>`);

    if (!examState.examCompleted) {
        examState.rawExamElements.push(`<button id="finish-btn" class="finish-exam-btn no-split" style="display:block;" onclick="revealAnswers()">Finish &amp; Show Solutions</button>`);
    } else {
        examState.rawExamElements.push(`<button id="home-btn" class="finish-exam-btn no-split" style="display:block; background:#0f172a; color:white; margin-top:15px;" onclick="window.location.href='./eidt.html'">Return to Home</button>`);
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
        renderIdtReviewMode({
            examTitle: "CA Final Paper 5: Indirect Tax Laws",
            examSubtitle: "100-Mark Prefinal Mock Examination (GST, Customs & FTP)",
            examDate: getCurrentExamDate(),
            totalPaperAttemptMarks: 100,
            part1TotalMarks: 30,
            part2AttemptMarks: 70,
            part2PoolMarks: totalPoolMarks || 84,
            selectedMCQs: examState.selectedMCQs,
            selectedDescriptive: examState.selectedDescriptive,
            userAnswersMap: examState.userAnswersMap,
            actions: [
                { label: "Print / Save PDF", variant: "outline", onClick: () => window.print() },
                { label: "New Paper", variant: "primary", onClick: () => window.location.reload() },
                { label: "Return to Home", variant: "secondary", href: "./eidt.html" }
            ]
        });
        return;
    }

    const homeBtn = document.getElementById("home-btn");
    if (homeBtn) homeBtn.style.display = "block";
    generateExamData();
    renderIdtBookPages(examState);
}
