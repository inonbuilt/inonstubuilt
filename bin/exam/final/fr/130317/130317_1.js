// ==========================================
// CA FINAL PAPER 1 (FR) — 130317 MCQs ONLY EXAM ENGINE
// Up to 23 Questions | 30 Marks | 40 Minutes | Local pffrmcq.js Bank
// ==========================================

const SESSION_130317_MCQ_KEY = "cn_fr_130317_seen_mcqs";
const EXAM_STORAGE_PREFIX = "calcium_exam_v1_";
const EXAM_LEFT_FLAG_PREFIX = "calcium_exam_left_v1_";
const TARGET_MCQ_COUNT = 23;
const EXAM_DURATION_SECONDS = 40 * 60; // 40 Minutes

function examKey(scenarioId) {
    return `${EXAM_STORAGE_PREFIX}${scenarioId}`;
}

function examLeftFlagKey(sid) {
    return `${EXAM_LEFT_FLAG_PREFIX}${sid}`;
}

function loadExamState(scenarioId) {
    try {
        const raw = localStorage.getItem(examKey(scenarioId));
        return raw ? JSON.parse(raw) : { answers: {}, elapsedSec: 0, filter: "all", submitted: false, score: null };
    } catch (e) {
        return { answers: {}, elapsedSec: 0, filter: "all", submitted: false, score: null };
    }
}

function saveExamState(scenarioId, patch) {
    const current = loadExamState(scenarioId);
    const next = Object.assign({}, current, patch, { updatedAt: Date.now() });
    try {
        localStorage.setItem(examKey(scenarioId), JSON.stringify(next));
    } catch (e) {
        // Ignore quota errors on private/full storage
    }
    return next;
}

function clearExamState(scenarioId) {
    try {
        localStorage.removeItem(examKey(scenarioId));
    } catch (e) {}
}

function getExamScenarioStorageId(chaps) {
    const ids = (chaps || []).map(c => c.id).filter(Boolean).sort();
    return ids.length > 0 ? `fr_130317_${ids.join("_")}` : "fr_130317_all";
}

function exportExamAttemptJson() {
    const sid = getExamScenarioStorageId(activeChapters);
    const saved = loadExamState(sid);
    const result = calculateMcqScore();
    const payload = {
        schema: "calcium_exam_v1",
        subject: "FR",
        examType: "130317_MCQS_ONLY",
        exportedAt: new Date().toISOString(),
        chapters: activeChapters.map(c => ({ id: c.id, num: c.num, name: c.name })),
        elapsedSec: saved.elapsedSec || 0,
        submitted: !!examState.examCompleted,
        score: examState.examCompleted ? result : null,
        answers: examState.userAnswersMap || {},
        selectedMCQs: examState.selectedMCQs || []
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `calcium_fr_130317_${new Date().toISOString().slice(0, 10)}.json`;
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
                const sid = getExamScenarioStorageId(activeChapters);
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
                if (examState.examCompleted) {
                    finishExam(true);
                } else {
                    generateExamData();
                    renderFrBookPages(examState);
                }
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
const mcqDataSourceLabel = "Local FR Case Scenario Bank";

function getSelectedChaptersConfig() {
    const catalog = (typeof FR_CHAPTER_CATALOG !== "undefined") ? FR_CHAPTER_CATALOG : [];
    let chaps = [];

    try {
        let chapsParam = null;
        if (typeof URLSearchParams !== "undefined") {
            const urlParams = new URLSearchParams(window.location.search);
            if (urlParams.has("chapters")) chapsParam = urlParams.get("chapters");
        }

        if (chapsParam) {
            const ids = chapsParam.split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
            chaps = catalog.filter(c => ids.includes(c.id.toLowerCase()));
        } else {
            const saved = localStorage.getItem("fr_130317_chapters");
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    chaps = catalog.filter(c => parsed.includes(c.id));
                }
            }
        }
    } catch (e) {
        chaps = catalog;
    }

    if (!chaps || chaps.length === 0) chaps = catalog;
    return chaps;
}

/**
 * Selects up to targetCount (23) unique MCQs strictly from the user's selected FR chapters,
 * keeping each case scenario paired with its matching questions.
 */
function selectFrMcqsFromLocalBank(chaps, targetCount = TARGET_MCQ_COUNT) {
    const rawPool = (typeof mcqData !== "undefined" && Array.isArray(mcqData)) ? mcqData : [];
    const cleanBlocks = (typeof deduplicateFrMcqBlocks === "function")
        ? deduplicateFrMcqBlocks(rawPool)
        : rawPool;

    if (cleanBlocks.length === 0) {
        throw new Error("Local FR MCQ database (pffrmcq.js) could not be loaded.");
    }

    const selectedIds = new Set((chaps || []).map(c => c.id));
    const filteredBlocks = [];

    cleanBlocks.forEach(block => {
        const matchingQs = (block.questions || []).filter(q =>
            (typeof questionMatchesSelectedFrChapters === "function")
                ? questionMatchesSelectedFrChapters(q, selectedIds, block)
                : true
        );
        if (matchingQs.length > 0) {
            filteredBlocks.push(Object.assign({}, block, { questions: matchingQs }));
        }
    });

    if (filteredBlocks.length === 0) {
        const names = (chaps || []).map(c => `Ch ${c.num}: ${c.name}`).join(", ");
        throw new Error(`No MCQs found in the local FR bank for the selected chapter(s): ${names || "None"}.`);
    }

    const seenSet = getSessionSeenSet(SESSION_130317_MCQ_KEY);
    const unseenBlocks = shuffleArray(filteredBlocks.filter(b => !isItemSeen(b, seenSet)));
    const seenBlocks = shuffleArray(filteredBlocks.filter(b => isItemSeen(b, seenSet)));
    const orderedPool = unseenBlocks.concat(seenBlocks);

    const pickedBlocks = [];
    const usedIds = new Set();
    let totalPickedQs = 0;

    for (let i = 0; i < orderedPool.length; i++) {
        if (totalPickedQs >= targetCount) break;
        const block = orderedPool[i];
        const blockKey = block.case_id || getItemSignature(block);
        if (usedIds.has(blockKey)) continue;

        const qs = Array.isArray(block.questions) ? block.questions : [];
        if (qs.length === 0) continue;

        const remaining = targetCount - totalPickedQs;
        const slicedQs = qs.length <= remaining ? qs.slice() : qs.slice(0, remaining);

        pickedBlocks.push(Object.assign({}, block, { questions: slicedQs }));
        usedIds.add(blockKey);
        markItemSeen(block, seenSet);
        totalPickedQs += slicedQs.length;
    }

    saveSessionSeenSet(SESSION_130317_MCQ_KEY, seenSet);
    return pickedBlocks;
}

function assignMcqMarks(blocks) {
    let qIdx = 0;
    (blocks || []).forEach(block => {
        (block.questions || []).forEach(q => {
            qIdx++;
            // Same ICAI split as IDT: Q1-Q16 = 1 mark each (16M); Q17-Q23 = 2 marks each (14M) => 30M total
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
    let oneMark = 0;
    let twoMark = 0;
    examState.selectedMCQs.forEach(block => {
        (block.questions || []).forEach(q => {
            if ((Number(q.marks) || 1) === 2) twoMark++;
            else oneMark++;
        });
    });
    if (twoMark === 0) {
        return `${oneMark} &times; 1 Mark = ${oneMark} ${oneMark === 1 ? "Mark" : "Marks"}`;
    }
    return `${oneMark} &times; 1 Mark = ${oneMark} Marks; ${twoMark} &times; 2 Marks = ${twoMark * 2} Marks`;
}

function calculateMcqScore() {
    let totalPossible = 0;
    let totalMarks = 0;
    let correctCount = 0;
    let scoreMarks = 0;
    examState.selectedMCQs.forEach(block => {
        (block.questions || []).forEach(q => {
            const m = Number(q.marks) || 1;
            totalPossible++;
            totalMarks += m;
            if (examState.userAnswersMap[q.question_id] === q.answer) {
                correctCount++;
                scoreMarks += m;
            }
        });
    });
    return {
        score: scoreMarks,
        total: totalMarks,
        correctCount: correctCount,
        totalQuestions: totalPossible,
        percent: totalMarks > 0 ? Math.round((scoreMarks / totalMarks) * 100) : 0
    };
}

function generateExamData() {
    examState.rawExamElements = [];
    const examDate = getCurrentExamDate();
    const totalQs = getTotalSelectedMcqCount();
    const totalMarks = getTotalSelectedMcqMarks();
    const breakdownText = getMarksBreakdownText();
    const previewTags = activeChapters.slice(0, 8).map(c => `<span class="scope-tag">Ch ${c.num}</span>`).join(" ")
        + (activeChapters.length > 8 ? ` <span class="scope-tag">+${activeChapters.length - 8} more</span>` : "");

    examState.rawExamElements.push(`
        <div class="watermark">MCQ130317</div>
        <div class="header-center">
            FINAL EXAMINATION<br>
            PAPER - 1: FINANCIAL REPORTING<br>
            ${examDate}<br>
            <div class="mcq-header-badge">
                MCQs ONLY EXAM &bull; ${totalMarks} MARKS &bull; ${totalQs} QUESTIONS (${activeChapters.length} ${activeChapters.length === 1 ? "CHAPTER" : "CHAPTERS"})
            </div>
        </div>

        <div style="text-align: center; margin: 10px 0 6px 0;">
            <div class="scope-tag-wrap">${previewTags}</div>
        </div>

        <div style="text-align: right; font-weight: bold; margin: 10px 0; font-size: 14.5px;">
            Maximum Marks &ndash; ${totalMarks} &nbsp;|&nbsp; Total Questions &ndash; ${totalQs} &nbsp;|&nbsp; Time Allowed &ndash; 40 Minutes
        </div>

        <div class="header-center" style="margin-top: 8px; text-decoration: underline; font-weight: bold;">
            GENERAL INSTRUCTIONS
        </div>

        <ul class="instructions">
            <li>This is an <strong>MCQs Only Exam</strong> with <strong>${totalQs} Multiple Choice ${totalQs === 1 ? "Question" : "Questions"}</strong> for <strong>${totalMarks} ${totalMarks === 1 ? "Mark" : "Marks"}</strong> (${breakdownText}).</li>
            <li>Duration of the examination is <strong>40 minutes</strong>.</li>
            <li><strong>Chapter Scope:</strong> Questions are drawn strictly from your ${activeChapters.length} selected FR chapter(s).</li>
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
    let scenarioCounter = 0;

    examState.selectedMCQs.forEach((block, bIdx) => {
        const hasCaseText = !block.isStandalone && block.caseText && String(block.caseText).trim() !== "";
        if (hasCaseText) {
            scenarioCounter++;
            examState.rawExamElements.push(`<h3 class="no-split" style="color:#0f172a; border-bottom:1.5px solid #0f172a; padding-bottom:4px; margin-top:18px; margin-bottom:10px; font-size:15px; font-weight:bold; display:block; letter-spacing:0.5px;">CASE SCENARIO ${scenarioCounter}</h3>`);
            examState.rawExamElements = examState.rawExamElements.concat(splitHtmlIntoElements(prepareCaseStudyHtml(block.caseText)));
        }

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
    const allOpts = document.querySelectorAll(`.mcq-option[data-qid="${qid}"]`);
    allOpts.forEach(opt => {
        opt.classList.remove("selected");
        opt.style.borderColor = "#cbd5e1";
    });
    el.classList.add("selected");
    el.style.borderColor = "#2563eb";
    const optIdx = parseInt(el.getAttribute("data-optidx") || el.id.split("-").pop(), 10);
    if (!isNaN(optIdx)) {
        examState.userAnswersMap[qid] = optIdx;
        saveExamState(getExamScenarioStorageId(activeChapters), {
            answers: examState.userAnswersMap
        });
    }
}

let elapsedTrackerId = null;

function finishExam(skipConfirm = false) {
    if (examState.examCompleted && !skipConfirm) return;
    if (!skipConfirm && !confirm("Are you sure you want to conclude the MCQ exam? Once submitted, your answers will be locked and the complete answer key will be revealed.")) {
        return;
    }
    examState.examCompleted = true;
    if (elapsedTrackerId) {
        clearInterval(elapsedTrackerId);
        elapsedTrackerId = null;
    }
    stopFrExamTimer();

    const result = calculateMcqScore();
    const sid = getExamScenarioStorageId(activeChapters);
    saveExamState(sid, {
        answers: examState.userAnswersMap,
        submitted: true,
        score: result
    });

    const totalQs = getTotalSelectedMcqCount();
    const totalMarks = getTotalSelectedMcqMarks();
    const splitSummary = getMarksBreakdownText().replace(/&times;/g, "×");

    if (typeof renderFrReviewMode === "function") {
        renderFrReviewMode({
            examTitle: `MCQs Only Exam (${totalMarks} Marks | ${totalQs} Questions | ${activeChapters.length} ${activeChapters.length === 1 ? "Chapter" : "Chapters"})`,
            examSubtitle: `CA Final Paper 1: Financial Reporting • ${splitSummary} • Source: ${mcqDataSourceLabel}`,
            examDate: getCurrentExamDate(),
            totalPaperAttemptMarks: totalMarks,
            part1TotalMarks: totalMarks,
            part2AttemptMarks: 0,
            part2PoolMarks: 0,
            isMcqOnly: true,
            selectedMCQs: examState.selectedMCQs,
            selectedDescriptive: [],
            userAnswersMap: examState.userAnswersMap,
            activeChapters: activeChapters,
            actions: [
                { label: "Take Another MCQ Exam", variant: "primary", onClick: () => { clearExamState(sid); window.location.href = "./130317.html"; } },
                { label: "Export Attempt (.json)", variant: "secondary", onClick: exportExamAttemptJson },
                { label: "Import Attempt (.json)", variant: "secondary", onClick: triggerImportExamAttemptJson },
                { label: "Reset Saved Attempt", variant: "secondary", onClick: () => { clearExamState(sid); window.location.reload(); } },
                { label: "Return to FR Home", variant: "secondary", href: "../efr.html" }
            ]
        });
        return;
    }

    const homeBtn = document.getElementById("home-btn");
    if (homeBtn) homeBtn.style.display = "block";
    generateExamData();
    renderFrBookPages(examState);
}

document.addEventListener("DOMContentLoaded", () => {
    activeChapters = getSelectedChaptersConfig();
    const sid = getExamScenarioStorageId(activeChapters);
    const savedState = loadExamState(sid);
    const overlay = document.getElementById("cf-loading-overlay");
    const subEl = document.getElementById("cf-loading-sub");
    if (subEl) {
        const chapLabel = activeChapters.length === 1 ? "chapter" : "chapters";
        subEl.textContent = `Assembling Ind AS case scenarios (${activeChapters.length} ${chapLabel})...`;
    }

    const leftFlagKey = examLeftFlagKey(sid);
    let returnedAfterLeaving = false;
    try {
        returnedAfterLeaving = sessionStorage.getItem(leftFlagKey) === "1";
        if (returnedAfterLeaving) {
            sessionStorage.removeItem(leftFlagKey);
        }
    } catch (e) {}

    const navEntries = (typeof performance !== "undefined" && performance.getEntriesByType)
        ? performance.getEntriesByType("navigation")
        : [];
    const isPageReload = navEntries.length > 0 && navEntries[0].type === "reload";

    const hasUnfinishedSavedExam =
        Array.isArray(savedState.selectedMCQs) &&
        savedState.selectedMCQs.length > 0 &&
        !savedState.submitted &&
        !isPageReload &&
        !returnedAfterLeaving;

    if (hasUnfinishedSavedExam) {
        examState.selectedMCQs = assignMcqMarks(savedState.selectedMCQs);
        examState.userAnswersMap = savedState.answers && typeof savedState.answers === "object" ? savedState.answers : {};
        examState.examCompleted = false;
        const remainingSec = Math.max(60, EXAM_DURATION_SECONDS - (Number(savedState.elapsedSec) || 0));
        examState.durationSeconds = remainingSec;
    } else {
        clearExamState(sid);
        examState.userAnswersMap = {};
        examState.examCompleted = false;
        examState.durationSeconds = EXAM_DURATION_SECONDS;

        try {
            examState.selectedMCQs = assignMcqMarks(selectFrMcqsFromLocalBank(activeChapters, TARGET_MCQ_COUNT));
            saveExamState(sid, {
                selectedMCQs: examState.selectedMCQs,
                answers: {},
                elapsedSec: 0,
                filter: "all",
                submitted: false,
                score: null
            });
        } catch (err) {
            if (overlay) {
                overlay.innerHTML = `
                    <div style="max-width:460px; text-align:center; padding:24px; background:#fff; border-radius:16px; border:1px solid #fecaca;">
                        <h3 style="color:#dc2626; margin-bottom:8px;">Unable to Load MCQs</h3>
                        <p style="font-size:14px; color:#475569; margin-bottom:16px; line-height:1.5;">${err.message || "Please choose at least one chapter with available MCQs."}</p>
                        <button type="button" onclick="window.location.href='./130317.html'" style="background:#2563eb; color:#fff; border:none; padding:10px 18px; border-radius:8px; cursor:pointer; font-weight:600;">Back to Chapter Selection</button>
                    </div>
                `;
            }
            return;
        }
    }

    if (overlay) overlay.style.display = "none";

    let elapsed = hasUnfinishedSavedExam ? (Number(savedState.elapsedSec) || 0) : 0;
    elapsedTrackerId = setInterval(() => {
        if (examState.examCompleted) return;
        elapsed++;
        if (elapsed % 5 === 0) {
            saveExamState(sid, { elapsedSec: elapsed });
        }
    }, 1000);

    const markExamLeft = () => {
        if (!examState.examCompleted) {
            saveExamState(sid, { elapsedSec: elapsed });
            try {
                sessionStorage.setItem(leftFlagKey, "1");
            } catch (e) {}
        }
    };
    window.addEventListener("pagehide", markExamLeft);
    window.addEventListener("beforeunload", markExamLeft);
    window.addEventListener("pageshow", (event) => {
        if (event.persisted && !examState.examCompleted) {
            clearExamState(sid);
            window.location.reload();
        }
    });

    generateExamData();
    renderFrBookPages(examState);
    window.addEventListener("resize", debounce(() => { if (!examState.examCompleted) renderFrBookPages(examState); }, 300));
});
