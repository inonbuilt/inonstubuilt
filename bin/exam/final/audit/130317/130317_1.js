// ==========================================
// CA FINAL PAPER 3 (AUDIT) — 130317 MCQs ONLY EXAM ENGINE
// Up to 23 Questions | 30 Marks | 40 Minutes | Local paudmcq.js Bank
// ==========================================

const SESSION_130317_MCQ_KEY = "cn_audit_130317_seen_mcqs";
const EXAM_STORAGE_PREFIX = "calcium_exam_v1_";
const EXAM_LEFT_FLAG_PREFIX = "calcium_exam_left_v1_";
const TARGET_MCQ_COUNT = 23;
const EXAM_DURATION_SECONDS = 40 * 60;

function examKey(sid) { return `${EXAM_STORAGE_PREFIX}${sid}`; }
function examLeftFlagKey(sid) { return `${EXAM_LEFT_FLAG_PREFIX}${sid}`; }
function loadExamState(sid) { try { const r = localStorage.getItem(examKey(sid)); return r ? JSON.parse(r) : { answers: {}, elapsedSec: 0, submitted: false, score: null }; } catch (e) { return { answers: {}, elapsedSec: 0, submitted: false, score: null }; } }
function saveExamState(sid, patch) { const next = Object.assign({}, loadExamState(sid), patch, { updatedAt: Date.now() }); try { localStorage.setItem(examKey(sid), JSON.stringify(next)); } catch (e) {} return next; }
function clearExamState(sid) { try { localStorage.removeItem(examKey(sid)); } catch (e) {} }
function getExamScenarioStorageId(chaps) { const ids = (chaps || []).map(c => c.id).filter(Boolean).sort(); return ids.length > 0 ? `audit_130317_${ids.join("_")}` : "audit_130317_all"; }

function exportExamAttemptJson() {
    const sid = getExamScenarioStorageId(activeChapters), saved = loadExamState(sid);
    const payload = { schema: "calcium_exam_v1", subject: "AUDIT", examType: "130317_MCQS_ONLY", exportedAt: new Date().toISOString(), chapters: activeChapters.map(c => ({ id: c.id, num: c.num, name: c.name })), elapsedSec: saved.elapsedSec || 0, submitted: !!examState.examCompleted, score: examState.examCompleted ? calculateMcqScore() : null, answers: examState.userAnswersMap || {}, selectedMCQs: examState.selectedMCQs || [] };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = `calcium_audit_130317_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function triggerImportExamAttemptJson() {
    const input = document.createElement("input"); input.type = "file"; input.accept = "application/json,.json";
    input.onchange = (e) => {
        const file = e.target.files && e.target.files[0]; if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const parsed = JSON.parse(String(reader.result || "{}"));
                if (!Array.isArray(parsed.selectedMCQs) || parsed.selectedMCQs.length === 0) { alert("Invalid attempt JSON file: missing selectedMCQs."); return; }
                const sid = getExamScenarioStorageId(activeChapters);
                examState.selectedMCQs = assignMcqMarks(parsed.selectedMCQs);
                examState.userAnswersMap = parsed.answers && typeof parsed.answers === "object" ? parsed.answers : {};
                examState.examCompleted = !!parsed.submitted;
                saveExamState(sid, { selectedMCQs: examState.selectedMCQs, answers: examState.userAnswersMap, elapsedSec: Number(parsed.elapsedSec) || 0, submitted: examState.examCompleted, score: parsed.score || null });
                if (examState.examCompleted) finishExam(true); else { generateExamData(); renderAuditBookPages(examState); }
            } catch (err) { alert("Could not import attempt JSON: " + (err && err.message ? err.message : "Invalid file")); }
        };
        reader.readAsText(file);
    };
    input.click();
}

const examState = { rawExamElements: [], selectedOptions: new Set(), userAnswersMap: {}, examCompleted: false, selectedMCQs: [], selectedDescriptive: [], durationSeconds: EXAM_DURATION_SECONDS, onTimeout: () => finishExam(true) };
let activeChapters = [];
const mcqDataSourceLabel = "Local Audit Case Scenario Bank";

function getSelectedChaptersConfig() {
    const catalog = (typeof AUDIT_CHAPTER_CATALOG !== "undefined") ? AUDIT_CHAPTER_CATALOG : [];
    let chaps = [];
    try {
        const params = new URLSearchParams(window.location.search);
        if (params.has("chapters")) {
            const ids = params.get("chapters").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
            chaps = catalog.filter(c => ids.includes(c.id.toLowerCase()));
        } else {
            const saved = localStorage.getItem("audit_130317_chapters");
            if (saved) { const p = JSON.parse(saved); if (Array.isArray(p) && p.length > 0) chaps = catalog.filter(c => p.includes(c.id)); }
        }
    } catch (e) { chaps = catalog; }
    return (chaps && chaps.length > 0) ? chaps : catalog;
}

function selectAuditMcqsFromLocalBank(chaps, targetCount = TARGET_MCQ_COUNT) {
    const rawPool = (typeof mcqData !== "undefined" && Array.isArray(mcqData)) ? mcqData : [];
    const cleanBlocks = (typeof deduplicateAuditMcqBlocks === "function") ? deduplicateAuditMcqBlocks(rawPool) : rawPool;
    if (cleanBlocks.length === 0) throw new Error("Local Audit MCQ database (paudmcq.js) could not be loaded.");
    const selectedIds = new Set((chaps || []).map(c => c.id));
    const filteredBlocks = [];
    cleanBlocks.forEach(block => {
        const matchingQs = (block.questions || []).filter(q => (typeof questionMatchesSelectedAuditChapters === "function") ? questionMatchesSelectedAuditChapters(q, selectedIds, block) : true);
        if (matchingQs.length > 0) filteredBlocks.push(Object.assign({}, block, { questions: matchingQs }));
    });
    if (filteredBlocks.length === 0) throw new Error(`No MCQs found in the local Audit bank for the selected chapter(s): ${(chaps || []).map(c => `Ch ${c.num}: ${c.name}`).join(", ")}.`);

    const seenSet = getSessionSeenSet(SESSION_130317_MCQ_KEY);
    const orderedPool = shuffleArray(filteredBlocks.filter(b => !isItemSeen(b, seenSet))).concat(shuffleArray(filteredBlocks.filter(b => isItemSeen(b, seenSet))));
    const picked = [], usedIds = new Set(); let totalPicked = 0;
    for (let i = 0; i < orderedPool.length && totalPicked < targetCount; i++) {
        const b = orderedPool[i], k = b.case_id || getItemSignature(b);
        if (usedIds.has(k)) continue;
        const remaining = targetCount - totalPicked;
        const sliced = b.questions.length <= remaining ? b.questions.slice() : b.questions.slice(0, remaining);
        picked.push(Object.assign({}, b, { questions: sliced }));
        usedIds.add(k); markItemSeen(b, seenSet); totalPicked += sliced.length;
    }
    saveSessionSeenSet(SESSION_130317_MCQ_KEY, seenSet);
    return picked;
}

function assignMcqMarks(blocks) { let qIdx = 0; (blocks || []).forEach(b => (b.questions || []).forEach(q => { qIdx++; q.marks = qIdx <= 16 ? 1 : 2; })); return blocks; }
function getTotalSelectedMcqCount() { return examState.selectedMCQs.reduce((s, b) => s + (b.questions ? b.questions.length : 0), 0); }
function getTotalSelectedMcqMarks() { return examState.selectedMCQs.reduce((s, b) => s + (b.questions || []).reduce((qs, q) => qs + (Number(q.marks) || 1), 0), 0); }
function getMarksBreakdownText() {
    let one = 0, two = 0;
    examState.selectedMCQs.forEach(b => (b.questions || []).forEach(q => { if ((Number(q.marks) || 1) === 2) two++; else one++; }));
    return two === 0 ? `${one} &times; 1 Mark = ${one} ${one === 1 ? "Mark" : "Marks"}` : `${one} &times; 1 Mark = ${one} Marks; ${two} &times; 2 Marks = ${two * 2} Marks`;
}
function calculateMcqScore() {
    let totalPossible = 0, totalMarks = 0, correctCount = 0, scoreMarks = 0;
    examState.selectedMCQs.forEach(b => (b.questions || []).forEach(q => {
        const m = Number(q.marks) || 1; totalPossible++; totalMarks += m;
        if (examState.userAnswersMap[q.question_id] === q.answer) { correctCount++; scoreMarks += m; }
    }));
    return { score: scoreMarks, total: totalMarks, correctCount, totalQuestions: totalPossible, percent: totalMarks > 0 ? Math.round((scoreMarks / totalMarks) * 100) : 0 };
}

function generateExamData() {
    examState.rawExamElements = [];
    const examDate = getCurrentExamDate(), totalQs = getTotalSelectedMcqCount(), totalMarks = getTotalSelectedMcqMarks();
    const previewTags = activeChapters.slice(0, 8).map(c => `<span class="scope-tag">Ch ${c.num}</span>`).join(" ") + (activeChapters.length > 8 ? ` <span class="scope-tag">+${activeChapters.length - 8} more</span>` : "");
    examState.rawExamElements.push(`
        <div class="watermark">MCQ130317</div>
        <div class="header-center">FINAL EXAMINATION<br>PAPER - 3: ADVANCED AUDITING, ASSURANCE &amp; PROFESSIONAL ETHICS<br>${examDate}<br><div class="mcq-header-badge">MCQs ONLY EXAM &bull; ${totalMarks} MARKS &bull; ${totalQs} QUESTIONS (${activeChapters.length} ${activeChapters.length === 1 ? "CHAPTER" : "CHAPTERS"})</div></div>
        <div style="text-align:center; margin:10px 0 6px 0;"><div class="scope-tag-wrap">${previewTags}</div></div>
        <div style="text-align:right; font-weight:bold; margin:10px 0; font-size:14.5px;">Maximum Marks &ndash; ${totalMarks} &nbsp;|&nbsp; Total Questions &ndash; ${totalQs} &nbsp;|&nbsp; Time Allowed &ndash; 40 Minutes</div>
        <div class="header-center" style="margin-top:8px; text-decoration:underline; font-weight:bold;">GENERAL INSTRUCTIONS</div>
        <ul class="instructions">
            <li>This is an <strong>MCQs Only Exam</strong> with <strong>${totalQs} Multiple Choice ${totalQs === 1 ? "Question" : "Questions"}</strong> for <strong>${totalMarks} ${totalMarks === 1 ? "Mark" : "Marks"}</strong> (${getMarksBreakdownText()}).</li>
            <li>Duration of the examination is <strong>40 minutes</strong>.</li>
            <li><strong>Chapter Scope:</strong> Questions are drawn strictly from your ${activeChapters.length} selected Audit chapter(s).</li>
            <li>Select one option for each question. Click <strong>Submit &amp; Reveal Complete Solutions</strong> when finished.</li>
        </ul>
    `);
    let runningQNum = 0;
    examState.selectedMCQs.forEach((block, bIdx) => {
        examState.rawExamElements.push(`<h3 class="no-split" style="color:#0f172a; border-bottom:1.5px solid #0f172a; padding-bottom:4px; margin-top:18px; margin-bottom:10px; font-size:15px; font-weight:bold; display:block; letter-spacing:0.5px;">CASE SCENARIO ${bIdx + 1}</h3>`);
        examState.rawExamElements = examState.rawExamElements.concat(splitHtmlIntoElements(prepareCaseStudyHtml(block.caseText || "")));
        (block.questions || []).forEach((q, qIdx) => {
            runningQNum++;
            const qMarks = Number(q.marks) || 1;
            examState.rawExamElements.push(`<div class="mcq-item no-split" data-qid="${q.question_id}" style="height:14px; display:block;"></div>`);
            splitPlainTextForPagination(formatQuestionText(q.question)).forEach((chunk, ci) => {
                examState.rawExamElements.push(`<span class="mcq-question-text" data-qid="${q.question_id}" style="display:inline; line-height:1.5; font-size:calc(15px * var(--font-scale));">${ci === 0 ? `<strong>Q${runningQNum} [${qMarks === 1 ? "1 Mark" : `${qMarks} Marks`}]:</strong> ` : ""}${chunk} </span>`);
            });
            examState.rawExamElements.push(`<div style="display:block; height:8px; width:100%;"></div>`);
            (q.options || []).forEach((opt, i) => {
                const isCorrect = examState.examCompleted && i === q.answer ? "correct-ans" : "";
                const isUser = examState.userAnswersMap[q.question_id] === i ? "selected" : "";
                examState.rawExamElements.push(`<div class="mcq-option no-split ${isCorrect} ${isUser}" data-qid="${q.question_id}" data-optidx="${i}" onclick="selectOption(this)" id="q-${bIdx}-${qIdx}-${i}">${sanitizeInsertedMathHtml(opt)}</div>`);
            });
        });
    });
    if (!examState.examCompleted) examState.rawExamElements.push(`<div class="finish-btn-container no-split" style="text-align:center; margin:30px 0; display:block;"><button type="button" class="finish-exam-btn" onclick="finishExam()">Submit &amp; Reveal Complete Solutions</button></div>`);
}

function selectOption(el) {
    if (examState.examCompleted) return;
    const qid = el.getAttribute("data-qid");
    document.querySelectorAll(`.mcq-option[data-qid="${qid}"]`).forEach(o => { o.classList.remove("selected"); o.style.borderColor = "#cbd5e1"; });
    el.classList.add("selected"); el.style.borderColor = "#2563eb";
    const optIdx = parseInt(el.getAttribute("data-optidx") || el.id.split("-").pop(), 10);
    if (!isNaN(optIdx)) { examState.userAnswersMap[qid] = optIdx; saveExamState(getExamScenarioStorageId(activeChapters), { answers: examState.userAnswersMap }); }
}

let elapsedTrackerId = null;
function finishExam(skipConfirm = false) {
    if (examState.examCompleted && !skipConfirm) return;
    if (!skipConfirm && !confirm("Are you sure you want to conclude the MCQ exam? Once submitted, your answers will be locked and the complete answer key will be revealed.")) return;
    examState.examCompleted = true;
    if (elapsedTrackerId) { clearInterval(elapsedTrackerId); elapsedTrackerId = null; }
    stopAuditExamTimer();
    const sid = getExamScenarioStorageId(activeChapters);
    saveExamState(sid, { answers: examState.userAnswersMap, submitted: true, score: calculateMcqScore() });
    const totalQs = getTotalSelectedMcqCount(), totalMarks = getTotalSelectedMcqMarks();
    if (typeof renderAuditReviewMode === "function") {
        renderAuditReviewMode({
            examTitle: `MCQs Only Exam (${totalMarks} Marks | ${totalQs} Questions | ${activeChapters.length} ${activeChapters.length === 1 ? "Chapter" : "Chapters"})`,
            examSubtitle: `CA Final Paper 3: Advanced Auditing • ${getMarksBreakdownText().replace(/&times;/g, "×")} • Source: ${mcqDataSourceLabel}`,
            examDate: getCurrentExamDate(), totalPaperAttemptMarks: totalMarks, part1TotalMarks: totalMarks, selectedMCQs: examState.selectedMCQs, userAnswersMap: examState.userAnswersMap, activeChapters,
            actions: [
                { label: "Take Another MCQ Exam", variant: "primary", onClick: () => { clearExamState(sid); window.location.href = "./130317.html"; } },
                { label: "Export Attempt (.json)", variant: "secondary", onClick: exportExamAttemptJson },
                { label: "Import Attempt (.json)", variant: "secondary", onClick: triggerImportExamAttemptJson },
                { label: "Reset Saved Attempt", variant: "secondary", onClick: () => { clearExamState(sid); window.location.reload(); } },
                { label: "Return to Audit Home", variant: "secondary", href: "../eaud.html" }
            ]
        });
        return;
    }
    const homeBtn = document.getElementById("home-btn"); if (homeBtn) homeBtn.style.display = "block";
    generateExamData(); renderAuditBookPages(examState);
}

document.addEventListener("DOMContentLoaded", () => {
    activeChapters = getSelectedChaptersConfig();
    const sid = getExamScenarioStorageId(activeChapters), savedState = loadExamState(sid);
    const overlay = document.getElementById("cf-loading-overlay"), subEl = document.getElementById("cf-loading-sub");
    if (subEl) subEl.textContent = `Assembling Audit case scenarios (${activeChapters.length} ${activeChapters.length === 1 ? "chapter" : "chapters"})...`;
    const leftFlagKey = examLeftFlagKey(sid);
    let returned = false;
    try { returned = sessionStorage.getItem(leftFlagKey) === "1"; if (returned) sessionStorage.removeItem(leftFlagKey); } catch (e) {}
    const nav = (typeof performance !== "undefined" && performance.getEntriesByType) ? performance.getEntriesByType("navigation") : [];
    const isReload = nav.length > 0 && nav[0].type === "reload";
    const resume = Array.isArray(savedState.selectedMCQs) && savedState.selectedMCQs.length > 0 && !savedState.submitted && !isReload && !returned;
    if (resume) {
        examState.selectedMCQs = assignMcqMarks(savedState.selectedMCQs);
        examState.userAnswersMap = savedState.answers && typeof savedState.answers === "object" ? savedState.answers : {};
        examState.durationSeconds = Math.max(60, EXAM_DURATION_SECONDS - (Number(savedState.elapsedSec) || 0));
    } else {
        clearExamState(sid); examState.userAnswersMap = {}; examState.durationSeconds = EXAM_DURATION_SECONDS;
        try {
            examState.selectedMCQs = assignMcqMarks(selectAuditMcqsFromLocalBank(activeChapters, TARGET_MCQ_COUNT));
            saveExamState(sid, { selectedMCQs: examState.selectedMCQs, answers: {}, elapsedSec: 0, submitted: false, score: null });
        } catch (err) {
            if (overlay) overlay.innerHTML = `<div style="max-width:460px; text-align:center; padding:24px; background:#fff; border-radius:16px; border:1px solid #fecaca;"><h3 style="color:#dc2626; margin-bottom:8px;">Unable to Load MCQs</h3><p style="font-size:14px; color:#475569; margin-bottom:16px;">${err.message}</p><button type="button" onclick="window.location.href='./130317.html'" style="background:#2563eb; color:#fff; border:none; padding:10px 18px; border-radius:8px; cursor:pointer; font-weight:600;">Back to Chapter Selection</button></div>`;
            return;
        }
    }
    if (overlay) overlay.style.display = "none";
    let elapsed = resume ? (Number(savedState.elapsedSec) || 0) : 0;
    elapsedTrackerId = setInterval(() => { if (!examState.examCompleted) { elapsed++; if (elapsed % 5 === 0) saveExamState(sid, { elapsedSec: elapsed }); } }, 1000);
    const markLeft = () => { if (!examState.examCompleted) { saveExamState(sid, { elapsedSec: elapsed }); try { sessionStorage.setItem(leftFlagKey, "1"); } catch (e) {} } };
    window.addEventListener("pagehide", markLeft); window.addEventListener("beforeunload", markLeft);
    window.addEventListener("pageshow", e => { if (e.persisted && !examState.examCompleted) { clearExamState(sid); window.location.reload(); } });
    generateExamData(); renderAuditBookPages(examState);
    window.addEventListener("resize", debounce(() => { if (!examState.examCompleted) renderAuditBookPages(examState); }, 300));
});
