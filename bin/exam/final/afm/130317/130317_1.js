// ==========================================
// CA FINAL PAPER 2 (AFM) — 130317 MCQs ONLY EXAM ENGINE
// 23 Questions | 30 Marks | 40 Minutes | ICAI QB + AI Bank
// ==========================================

const SESSION_130317_MCQ_KEY = "cn_afm_130317_seen_mcqs";
const EXAM_STORAGE_PREFIX = "calcium_exam_v1_";
const EXAM_LEFT_FLAG_PREFIX = "calcium_exam_left_v1_";
const TARGET_MCQ_COUNT = 23;
const EXAM_DURATION_SECONDS = 40 * 60;

function examKey(sid) { return `${EXAM_STORAGE_PREFIX}${sid}`; }
function examLeftFlagKey(sid) { return `${EXAM_LEFT_FLAG_PREFIX}${sid}`; }

function loadExamState(sid) {
    try {
        const raw = localStorage.getItem(examKey(sid));
        return raw ? JSON.parse(raw) : { answers: {}, elapsedSec: 0, submitted: false, score: null };
    } catch (e) {
        return { answers: {}, elapsedSec: 0, submitted: false, score: null };
    }
}

function saveExamState(sid, patch) {
    const next = Object.assign({}, loadExamState(sid), patch, { updatedAt: Date.now() });
    try { localStorage.setItem(examKey(sid), JSON.stringify(next)); } catch (e) {}
    return next;
}

function clearExamState(sid) {
    try { localStorage.removeItem(examKey(sid)); } catch (e) {}
}

function getExamScenarioStorageId(chaps, aiPct) {
    const ids = (chaps || []).map(c => c.id).filter(Boolean).sort();
    return ids.length > 0 ? `afm_130317_${aiPct}_${ids.join("_")}` : `afm_130317_${aiPct}_all`;
}

function exportExamAttemptJson() {
    const sid = getExamScenarioStorageId(activeChapters, activeAiPct);
    const saved = loadExamState(sid);
    const payload = {
        schema: "calcium_exam_v1",
        subject: "AFM",
        examType: "130317_MCQS_ONLY",
        aiPct: activeAiPct,
        exportedAt: new Date().toISOString(),
        chapters: activeChapters.map(c => ({ id: c.id, num: c.num, name: c.name })),
        elapsedSec: saved.elapsedSec || 0,
        submitted: !!examState.examCompleted,
        score: examState.examCompleted ? calculateMcqScore() : null,
        answers: examState.userAnswersMap || {},
        selectedMCQs: examState.selectedMCQs || []
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `calcium_afm_130317_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function triggerImportExamAttemptJson() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json,.json";
    input.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const parsed = JSON.parse(String(reader.result || "{}"));
                if (!Array.isArray(parsed.selectedMCQs) || parsed.selectedMCQs.length === 0) {
                    alert("Invalid attempt JSON file: missing selectedMCQs.");
                    return;
                }
                const sid = getExamScenarioStorageId(activeChapters, activeAiPct);
                examState.selectedMCQs = assignMcqMarks(parsed.selectedMCQs);
                examState.userAnswersMap = parsed.answers && typeof parsed.answers === "object" ? parsed.answers : {};
                examState.examCompleted = !!parsed.submitted;
                saveExamState(sid, {
                    selectedMCQs: examState.selectedMCQs,
                    answers: examState.userAnswersMap,
                    elapsedSec: Number(parsed.elapsedSec) || 0,
                    submitted: examState.examCompleted,
                    score: parsed.score || null
                });
                if (examState.examCompleted) finishExam(true);
                else { generateExamData(); renderAfmMcqBookPages(examState); }
            } catch (err) {
                alert("Could not import attempt JSON: " + (err && err.message ? err.message : "Invalid file"));
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

const examState = {
    rawExamElements: [],
    selectedOptions: new Set(),
    userAnswersMap: {},
    examCompleted: false,
    selectedMCQs: [],
    selectedDescriptive: [],
    durationSeconds: EXAM_DURATION_SECONDS,
    onTimeout: () => finishExam(true)
};

let activeChapters = [];
let activeAiPct = 50;
let mcqDataSourceLabel = "ICAI QB + AI Bank";

function readAiPct() {
    let pct = 50;
    try {
        const params = new URLSearchParams(window.location.search);
        if (params.has("ai_pct")) pct = parseInt(params.get("ai_pct"), 10);
        else {
            const saved = localStorage.getItem("afm_130317_ai_pct");
            if (saved !== null) pct = parseInt(saved, 10);
        }
    } catch (e) {}
    if (isNaN(pct)) pct = 50;
    return Math.max(0, Math.min(100, pct));
}

function getSelectedChaptersConfig() {
    const catalog = (typeof AFM_MCQ_CHAPTER_CATALOG !== "undefined") ? AFM_MCQ_CHAPTER_CATALOG : [];
    let chaps = [];
    try {
        const params = new URLSearchParams(window.location.search);
        if (params.has("chapters")) {
            const ids = params.get("chapters").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
            chaps = catalog.filter(c => ids.includes(c.id.toLowerCase()));
        } else {
            const saved = localStorage.getItem("afm_130317_chapters");
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    chaps = catalog.filter(c => parsed.includes(c.id));
                }
            }
        }
    } catch (e) { chaps = catalog; }
    return (chaps && chaps.length > 0) ? chaps : catalog;
}

function filterBlocksByChapters(rawBlocks, sourceTag, selectedIds) {
    const clean = normalizeAfmMcqPool(rawBlocks, sourceTag);
    const out = [];
    clean.forEach(block => {
        const matchingQs = (block.questions || []).filter(q => questionMatchesSelectedAfmChapters(q, selectedIds, block));
        if (matchingQs.length > 0) out.push(Object.assign({}, block, { questions: matchingQs }));
    });
    return out;
}

function orderUnseenFirst(blocks, seenSet) {
    return shuffleArray(blocks.filter(b => !isItemSeen(b, seenSet)))
        .concat(shuffleArray(blocks.filter(b => isItemSeen(b, seenSet))));
}

function selectAfmMcqsFromBanks(chaps, aiPct, targetCount = TARGET_MCQ_COUNT) {
    const qbRaw = (typeof mcqData !== "undefined" && Array.isArray(mcqData)) ? mcqData : [];
    const aiRaw = [
        ...((typeof pf1_21_130317 !== "undefined" && Array.isArray(pf1_21_130317)) ? pf1_21_130317 : []),
        ...((typeof aiAfmMcqData !== "undefined" && Array.isArray(aiAfmMcqData)) ? aiAfmMcqData : [])
    ];
    const selectedIds = new Set((chaps || []).map(c => c.id));

    const qbBlocks = filterBlocksByChapters(qbRaw, "QB", selectedIds);
    const aiBlocks = filterBlocksByChapters(aiRaw, "AI", selectedIds);

    if (qbBlocks.length === 0 && aiBlocks.length === 0) {
        throw new Error("No MCQs found for the selected AFM chapter(s).");
    }

    const seenSet = getSessionSeenSet(SESSION_130317_MCQ_KEY);
    const qbOrdered = orderUnseenFirst(qbBlocks, seenSet);
    const aiOrdered = orderUnseenFirst(aiBlocks, seenSet);

    const targetAiQs = Math.round((targetCount * aiPct) / 100);
    const targetQbQs = targetCount - targetAiQs;

    const picked = [];
    const usedIds = new Set();
    let totalPicked = 0, aiPicked = 0, qbPicked = 0;

    function pullFrom(pool, maxQs) {
        let pulled = 0;
        for (let i = 0; i < pool.length && pulled < maxQs && totalPicked < targetCount; i++) {
            const block = pool[i];
            const key = `${block._source}__${block.case_id}`;
            if (usedIds.has(key)) continue;
            const remaining = Math.min(maxQs - pulled, targetCount - totalPicked);
            const sliced = block.questions.length <= remaining ? block.questions.slice() : block.questions.slice(0, remaining);
            if (sliced.length === 0) continue;
            picked.push(Object.assign({}, block, { questions: sliced }));
            usedIds.add(key);
            markItemSeen(block, seenSet);
            pulled += sliced.length;
            totalPicked += sliced.length;
            if (block._source === "AI") aiPicked += sliced.length;
            else qbPicked += sliced.length;
        }
    }

    if (targetAiQs > 0) pullFrom(aiOrdered, targetAiQs);
    if (targetQbQs > 0) pullFrom(qbOrdered, targetQbQs);
    // Top-up cleanly if either source ran short for the selected chapters
    if (totalPicked < targetCount) pullFrom(aiOrdered, targetCount - totalPicked);
    if (totalPicked < targetCount) pullFrom(qbOrdered, targetCount - totalPicked);

    saveSessionSeenSet(SESSION_130317_MCQ_KEY, seenSet);

    if (aiPicked > 0 && qbPicked > 0) mcqDataSourceLabel = `ICAI QB (${qbPicked}Q) + AI Bank (${aiPicked}Q)`;
    else if (aiPicked > 0) mcqDataSourceLabel = `AI Bank (${aiPicked}Q)`;
    else mcqDataSourceLabel = `ICAI Question Bank (${qbPicked}Q)`;

    return shuffleArray(picked);
}

function assignMcqMarks(blocks) {
    let qIdx = 0;
    (blocks || []).forEach(block => {
        (block.questions || []).forEach(q => {
            qIdx++;
            q.marks = qIdx <= 16 ? 1 : 2;
        });
    });
    return blocks;
}

function getTotalSelectedMcqCount() {
    return examState.selectedMCQs.reduce((sum, b) => sum + (b.questions ? b.questions.length : 0), 0);
}

function getTotalSelectedMcqMarks() {
    return examState.selectedMCQs.reduce(
        (sum, b) => sum + (b.questions || []).reduce((qs, q) => qs + (Number(q.marks) || 1), 0),
        0
    );
}

function getMarksBreakdownText() {
    let oneMark = 0, twoMark = 0;
    examState.selectedMCQs.forEach(block => (block.questions || []).forEach(q => {
        if ((Number(q.marks) || 1) === 2) twoMark++; else oneMark++;
    }));
    if (twoMark === 0) return `${oneMark} &times; 1 Mark = ${oneMark} ${oneMark === 1 ? "Mark" : "Marks"}`;
    return `${oneMark} &times; 1 Mark = ${oneMark} Marks; ${twoMark} &times; 2 Marks = ${twoMark * 2} Marks`;
}

function calculateMcqScore() {
    let totalPossible = 0, totalMarks = 0, correctCount = 0, scoreMarks = 0;
    examState.selectedMCQs.forEach(block => (block.questions || []).forEach(q => {
        const m = Number(q.marks) || 1;
        totalPossible++; totalMarks += m;
        if (examState.userAnswersMap[q.question_id] === q.answer) { correctCount++; scoreMarks += m; }
    }));
    return {
        score: scoreMarks, total: totalMarks, correctCount, totalQuestions: totalPossible,
        percent: totalMarks > 0 ? Math.round((scoreMarks / totalMarks) * 100) : 0
    };
}

function generateExamData() {
    examState.rawExamElements = [];
    const examDate = getCurrentExamDate();
    const totalQs = getTotalSelectedMcqCount();
    const totalMarks = getTotalSelectedMcqMarks();
    const previewTags = activeChapters.slice(0, 8).map(c => `<span class="scope-tag">Ch ${c.num}</span>`).join(" ")
        + (activeChapters.length > 8 ? ` <span class="scope-tag">+${activeChapters.length - 8} more</span>` : "");

    examState.rawExamElements.push(`
        <div class="watermark">MCQ130317</div>
        <div class="header-center">
            FINAL EXAMINATION<br>
            PAPER - 2: ADVANCED FINANCIAL MANAGEMENT<br>
            ${examDate}<br>
            <div class="mcq-header-badge">
                MCQs ONLY EXAM &bull; ${totalMarks} MARKS &bull; ${totalQs} QUESTIONS (${activeChapters.length} ${activeChapters.length === 1 ? "CHAPTER" : "CHAPTERS"})
            </div>
        </div>
        <div style="text-align: center; margin: 10px 0 6px 0;"><div class="scope-tag-wrap">${previewTags}</div></div>
        <div style="text-align: right; font-weight: bold; margin: 10px 0; font-size: 14.5px;">
            Maximum Marks &ndash; ${totalMarks} &nbsp;|&nbsp; Total Questions &ndash; ${totalQs} &nbsp;|&nbsp; Time Allowed &ndash; 40 Minutes
        </div>
        <div class="header-center" style="margin-top: 8px; text-decoration: underline; font-weight: bold;">GENERAL INSTRUCTIONS</div>
        <ul class="instructions">
            <li>This is an <strong>MCQs Only Exam</strong> with <strong>${totalQs} Multiple Choice Questions</strong> for <strong>${totalMarks} Marks</strong> (${getMarksBreakdownText()}).</li>
            <li>Duration of the examination is <strong>40 minutes</strong>.</li>
            <li><strong>Source Mix:</strong> ${mcqDataSourceLabel}.</li>
            <li>Select one option for each question. Click <strong>Submit &amp; Reveal Complete Solutions</strong> when finished.</li>
        </ul>
    `);

    if (examState.examCompleted) {
        const result = calculateMcqScore();
        examState.rawExamElements.push(`
            <div class="score-banner no-split">
                <h4>MCQ Exam Scorecard</h4>
                <p>Scored <strong>${result.score}</strong> / <strong>${result.total}</strong> Marks (${result.correctCount} of ${result.totalQuestions} correct &bull; ${result.percent}%).</p>
            </div>
        `);
    }

    let runningQNum = 0;
    examState.selectedMCQs.forEach((block, bIdx) => {
        examState.rawExamElements.push(`<h3 class="no-split" style="color:#0f172a; border-bottom:1.5px solid #0f172a; padding-bottom:4px; margin-top:18px; margin-bottom:10px; font-size:15px; font-weight:bold; display:block; letter-spacing:0.5px;">CASE SCENARIO ${bIdx + 1}</h3>`);
        examState.rawExamElements = examState.rawExamElements.concat(splitHtmlIntoElements(prepareCaseStudyHtml(block.caseText || "")));

        (block.questions || []).forEach((q, qIdx) => {
            runningQNum++;
            const qMarks = Number(q.marks) || 1;
            const marksLabel = qMarks === 1 ? "1 Mark" : `${qMarks} Marks`;
            examState.rawExamElements.push(`<div class="mcq-item no-split" data-qid="${q.question_id}" style="height:14px; display:block;"></div>`);
            splitPlainTextForPagination(formatQuestionText(q.question)).forEach((chunk, chunkIdx) => {
                const label = chunkIdx === 0 ? `<strong>Q${runningQNum} [${marksLabel}]:</strong> ` : "";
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
    const qid = el.getAttribute("data-qid");
    document.querySelectorAll(`.mcq-option[data-qid="${qid}"]`).forEach(opt => {
        opt.classList.remove("selected");
        opt.style.borderColor = "#cbd5e1";
    });
    el.classList.add("selected");
    el.style.borderColor = "#2563eb";
    const optIdx = parseInt(el.getAttribute("data-optidx") || el.id.split("-").pop(), 10);
    if (!isNaN(optIdx)) {
        examState.userAnswersMap[qid] = optIdx;
        saveExamState(getExamScenarioStorageId(activeChapters, activeAiPct), { answers: examState.userAnswersMap });
    }
}

let elapsedTrackerId = null;

function finishExam(skipConfirm = false) {
    if (examState.examCompleted && !skipConfirm) return;
    if (!skipConfirm && !confirm("Are you sure you want to conclude the MCQ exam? Once submitted, your answers will be locked and complete solutions will be revealed.")) return;
    examState.examCompleted = true;
    if (elapsedTrackerId) { clearInterval(elapsedTrackerId); elapsedTrackerId = null; }
    stopAfmMcqTimer();

    const result = calculateMcqScore();
    const sid = getExamScenarioStorageId(activeChapters, activeAiPct);
    saveExamState(sid, { answers: examState.userAnswersMap, submitted: true, score: result });

    const totalQs = getTotalSelectedMcqCount();
    const totalMarks = getTotalSelectedMcqMarks();
    const splitSummary = getMarksBreakdownText().replace(/&times;/g, "×");

    if (typeof renderAfmMcqReviewMode === "function") {
        renderAfmMcqReviewMode({
            examTitle: `MCQs Only Exam (${totalMarks} Marks | ${totalQs} Questions | ${activeChapters.length} ${activeChapters.length === 1 ? "Chapter" : "Chapters"})`,
            examSubtitle: `CA Final Paper 2: Advanced Financial Management • ${splitSummary} • ${mcqDataSourceLabel}`,
            examDate: getCurrentExamDate(),
            totalPaperAttemptMarks: totalMarks,
            part1TotalMarks: totalMarks,
            selectedMCQs: examState.selectedMCQs,
            userAnswersMap: examState.userAnswersMap,
            activeChapters: activeChapters,
            actions: [
                { label: "Take Another MCQ Exam", variant: "primary", onClick: () => { clearExamState(sid); window.location.href = "./130317.html"; } },
                { label: "Export Attempt (.json)", variant: "secondary", onClick: exportExamAttemptJson },
                { label: "Import Attempt (.json)", variant: "secondary", onClick: triggerImportExamAttemptJson },
                { label: "Reset Saved Attempt", variant: "secondary", onClick: () => { clearExamState(sid); window.location.reload(); } },
                { label: "Return to AFM Home", variant: "secondary", href: "../eafm.html" }
            ]
        });
        return;
    }

    const homeBtn = document.getElementById("home-btn");
    if (homeBtn) homeBtn.style.display = "block";
    generateExamData();
    renderAfmMcqBookPages(examState);
}

document.addEventListener("DOMContentLoaded", () => {
    activeChapters = getSelectedChaptersConfig();
    activeAiPct = readAiPct();
    const sid = getExamScenarioStorageId(activeChapters, activeAiPct);
    const savedState = loadExamState(sid);
    const overlay = document.getElementById("cf-loading-overlay");
    const subEl = document.getElementById("cf-loading-sub");
    if (subEl) subEl.textContent = `Assembling case scenarios (${activeChapters.length} ${activeChapters.length === 1 ? "chapter" : "chapters"})...`;

    const leftFlagKey = examLeftFlagKey(sid);
    let returnedAfterLeaving = false;
    try {
        returnedAfterLeaving = sessionStorage.getItem(leftFlagKey) === "1";
        if (returnedAfterLeaving) sessionStorage.removeItem(leftFlagKey);
    } catch (e) {}

    const navEntries = (typeof performance !== "undefined" && performance.getEntriesByType) ? performance.getEntriesByType("navigation") : [];
    const isPageReload = navEntries.length > 0 && navEntries[0].type === "reload";

    const hasUnfinishedSavedExam = Array.isArray(savedState.selectedMCQs) && savedState.selectedMCQs.length > 0 && !savedState.submitted && !isPageReload && !returnedAfterLeaving;

    if (hasUnfinishedSavedExam) {
        examState.selectedMCQs = assignMcqMarks(savedState.selectedMCQs);
        examState.userAnswersMap = savedState.answers && typeof savedState.answers === "object" ? savedState.answers : {};
        examState.durationSeconds = Math.max(60, EXAM_DURATION_SECONDS - (Number(savedState.elapsedSec) || 0));
    } else {
        clearExamState(sid);
        examState.userAnswersMap = {};
        examState.durationSeconds = EXAM_DURATION_SECONDS;
        try {
            examState.selectedMCQs = assignMcqMarks(selectAfmMcqsFromBanks(activeChapters, activeAiPct, TARGET_MCQ_COUNT));
            saveExamState(sid, { selectedMCQs: examState.selectedMCQs, answers: {}, elapsedSec: 0, submitted: false, score: null });
        } catch (err) {
            if (overlay) {
                overlay.innerHTML = `<div style="max-width:460px; text-align:center; padding:24px; background:#fff; border-radius:16px; border:1px solid #fecaca;"><h3 style="color:#dc2626; margin-bottom:8px;">Unable to Load MCQs</h3><p style="font-size:14px; color:#475569; margin-bottom:16px;">${err.message}</p><button type="button" onclick="window.location.href='./130317.html'" style="background:#2563eb; color:#fff; border:none; padding:10px 18px; border-radius:8px; cursor:pointer; font-weight:600;">Back to Chapter Selection</button></div>`;
            }
            return;
        }
    }

    if (overlay) overlay.style.display = "none";

    let elapsed = hasUnfinishedSavedExam ? (Number(savedState.elapsedSec) || 0) : 0;
    elapsedTrackerId = setInterval(() => {
        if (examState.examCompleted) return;
        elapsed++;
        if (elapsed % 5 === 0) saveExamState(sid, { elapsedSec: elapsed });
    }, 1000);

    const markExamLeft = () => {
        if (!examState.examCompleted) {
            saveExamState(sid, { elapsedSec: elapsed });
            try { sessionStorage.setItem(leftFlagKey, "1"); } catch (e) {}
        }
    };
    window.addEventListener("pagehide", markExamLeft);
    window.addEventListener("beforeunload", markExamLeft);
    window.addEventListener("pageshow", (event) => {
        if (event.persisted && !examState.examCompleted) { clearExamState(sid); window.location.reload(); }
    });

    generateExamData();
    renderAfmMcqBookPages(examState);
    window.addEventListener("resize", debounce(() => { if (!examState.examCompleted) renderAfmMcqBookPages(examState); }, 300));
});
