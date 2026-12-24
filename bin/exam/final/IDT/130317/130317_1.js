// ==========================================
// CA FINAL PAPER 5 (IDT) — 130317 MCQs ONLY EXAM ENGINE
// 23 Questions | 40 Minutes | Chapter-Selectable | Cloudflare-Ready
// ==========================================

const SESSION_130317_MCQ_KEY = "cn_idt_130317_seen_mcqs";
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
    return ids.length > 0 ? `idt_130317_${ids.join("_")}` : "idt_130317_all";
}

function exportExamAttemptJson() {
    const sid = getExamScenarioStorageId(activeChapters);
    const saved = loadExamState(sid);
    const result = calculateMcqScore();
    const payload = {
        schema: "calcium_exam_v1",
        subject: "IDT",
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
    a.download = `calcium_idt_130317_${new Date().toISOString().slice(0, 10)}.json`;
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
                    renderIdtBookPages(examState);
                }
            } catch (err) {
                alert("Could not import attempt JSON: " + (err && err.message ? err.message : "Invalid file"));
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

// ------------------------------------------
// CLOUDFLARE MCQ CONFIGURATION
// Paste your Cloudflare Worker / R2 / API endpoint URL below when ready.
// ------------------------------------------
const CLOUDFLARE_MCQ_CONFIG = {
    endpoint: "https://calcium-api.calciumnotes.workers.dev/api/idt-scenario?subject=IDT",
    method: "GET",
    timeoutMs: 12000,
    maxBatchRequests: 12
};

const READY_CHAPTER_IDS = new Set(["supply_under_gst"]); // Only Chapter 1 is ready; Chapters 2-32 Coming Soon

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
let mcqDataSourceLabel = "Cloudflare";

function getCloudflareEndpoint() {
    try {
        if (typeof URLSearchParams !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const override = params.get('cf_url');
            if (override) return override.trim();
        }
        const stored = localStorage.getItem('idt_130317_cf_url');
        if (stored) return stored.trim();
    } catch (e) {}
    return (CLOUDFLARE_MCQ_CONFIG.endpoint || "").trim();
}

function getSelectedChaptersConfig() {
    const catalog = (typeof IDT_CHAPTER_CATALOG !== 'undefined') ? IDT_CHAPTER_CATALOG : [];
    let chaps = [];

    try {
        let chapsParam = null;
        if (typeof URLSearchParams !== 'undefined') {
            const urlParams = new URLSearchParams(window.location.search);
            if (urlParams.has('chapters')) chapsParam = urlParams.get('chapters');
        }

        if (chapsParam) {
            const ids = chapsParam.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
            chaps = catalog.filter(c => ids.includes(c.id.toLowerCase()));
        } else {
            const saved = localStorage.getItem('idt_130317_chapters');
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

function resolveAnswerIndex(ans, options) {
    if (typeof ans === 'number' && !isNaN(ans)) return ans;
    if (typeof ans === 'string') {
        const trimmed = ans.trim();
        if (Array.isArray(options)) {
            const exactIdx = options.findIndex(o => String(o).trim() === trimmed);
            if (exactIdx !== -1) return exactIdx;
        }
        if (/^[0-9]+$/.test(trimmed)) return parseInt(trimmed, 10);
        if (/^[A-Da-d]$/.test(trimmed)) return trimmed.toUpperCase().charCodeAt(0) - 65;
    }
    return 0;
}

/**
 * Normalizes any Cloudflare MCQ payload into an array of blocks:
 * - { scenario: { chapter, title, body }, questions: [...] } (Cloudflare /api/idt-scenario format)
 * - Array of case scenario blocks: { case_id, case_chapter, caseText, questions: [...] }
 * - Array of standalone text-only MCQs: { question_id, chapter_name, question, options, answer, explanation }
 */
function normalizeMcqPayload(rawPayload) {
    if (rawPayload && typeof rawPayload === 'object' && !Array.isArray(rawPayload) && rawPayload.scenario && Array.isArray(rawPayload.questions)) {
        const sc = rawPayload.scenario;
        const scChap = sc.chapter || "";
        const scTitle = sc.title || "";
        const scBody = sc.body || "";
        const scSig = getItemSignature({ caseText: scBody || scTitle });
        const scId = sc.id || sc.case_id || `CF_SC_${scSig.slice(0, 24)}`;

        return [{
            case_id: scId,
            case_chapter: Array.isArray(scChap) ? scChap : [scChap].filter(Boolean),
            topic: scTitle,
            difficulty: sc.difficulty || "",
            caseText: scBody,
            isStandalone: !scBody,
            questions: rawPayload.questions.map((q, qIdx) => {
                const opts = Array.isArray(q.options) ? q.options : [];
                return {
                    question_id: q.question_id || q.id || `${scId}_Q${qIdx + 1}`,
                    chapter_name: q.chapter_name || q.chapter || (Array.isArray(scChap) ? scChap[0] : scChap) || "",
                    question: q.question || "",
                    options: opts,
                    answer: resolveAnswerIndex(q.answer, opts),
                    explanation: q.explanation || ""
                };
            })
        }];
    }

    if (rawPayload && typeof rawPayload === 'object' && !Array.isArray(rawPayload) && Array.isArray(rawPayload.questions) && !rawPayload.scenario) {
        return normalizeMcqPayload([rawPayload]);
    }

    let items = [];
    if (Array.isArray(rawPayload)) {
        items = rawPayload;
    } else if (rawPayload && typeof rawPayload === 'object') {
        if (Array.isArray(rawPayload.mcqs)) items = rawPayload.mcqs;
        else if (Array.isArray(rawPayload.questions)) items = rawPayload.questions;
        else if (Array.isArray(rawPayload.data)) items = rawPayload.data;
        else if (Array.isArray(rawPayload.items)) items = rawPayload.items;
    }

    const blocks = [];
    items.forEach((item, idx) => {
        if (!item || typeof item !== 'object') return;

        // Case scenario block with nested questions
        if (Array.isArray(item.questions) && item.questions.length > 0) {
            blocks.push({
                case_id: item.case_id || `CF_CASE_${idx + 1}`,
                case_chapter: item.case_chapter || item.chapter_name || item.chapter || [],
                topic: item.topic || "",
                difficulty: item.difficulty || "",
                caseText: item.caseText || item.case_text || "",
                isStandalone: !item.caseText && !item.case_text,
                questions: item.questions.map((q, qIdx) => {
                    const opts = Array.isArray(q.options) ? q.options : [];
                    return {
                        question_id: q.question_id || `${item.case_id || 'CF'}_Q${qIdx + 1}`,
                        chapter_name: q.chapter_name || q.chapter || (Array.isArray(item.case_chapter) ? item.case_chapter[0] : item.case_chapter) || "",
                        question: q.question || "",
                        options: opts,
                        answer: resolveAnswerIndex(q.answer, opts),
                        explanation: q.explanation || ""
                    };
                })
            });
            return;
        }

        // Flat standalone MCQ object
        if (item.question && Array.isArray(item.options)) {
            const qId = item.question_id || item.id || `CF_MCQ_${idx + 1}`;
            const chap = item.chapter_name || item.chapter || item.case_chapter || "";
            blocks.push({
                case_id: `STANDALONE_${qId}`,
                case_chapter: Array.isArray(chap) ? chap : [chap].filter(Boolean),
                topic: item.topic || "",
                difficulty: item.difficulty || "",
                caseText: "",
                isStandalone: true,
                questions: [{
                    question_id: qId,
                    chapter_name: Array.isArray(chap) ? chap[0] : chap,
                    question: item.question,
                    options: item.options,
                    answer: resolveAnswerIndex(item.answer, item.options),
                    explanation: item.explanation || ""
                }]
            });
        }
    });

    return blocks;
}

function getExplicitChapterLabels(obj) {
    if (!obj || typeof obj !== 'object') return [];
    const labels = [];
    if (Array.isArray(obj.case_chapter)) labels.push(...obj.case_chapter);
    else if (obj.case_chapter) labels.push(obj.case_chapter);
    if (Array.isArray(obj.chapter_name)) labels.push(...obj.chapter_name);
    else if (obj.chapter_name) labels.push(obj.chapter_name);
    if (obj.chapter) labels.push(obj.chapter);
    return labels.map(s => String(s || '').trim()).filter(Boolean);
}

function blockMatchesSelectedChapters(block, chaps, allowFallback = false) {
    if (!chaps || chaps.length === 0) return true;
    const selectedIds = new Set(chaps.map(c => c.id));

    const explicitLabels = []
        .concat(getExplicitChapterLabels(block))
        .concat((block.questions || []).flatMap(q => getExplicitChapterLabels(q)));

    if (explicitLabels.length > 0 && typeof matchIdtChapterFromText === 'function') {
        const resolvedIds = explicitLabels
            .map(lbl => matchIdtChapterFromText(lbl))
            .filter(Boolean)
            .map(hit => hit.id);

        if (resolvedIds.length > 0) {
            return resolvedIds.some(id => selectedIds.has(id));
        }

        // Direct case-insensitive name/id match if catalog helper didn't resolve
        const lowerLabels = explicitLabels.map(l => l.toLowerCase());
        return chaps.some(c =>
            lowerLabels.includes((c.name || '').toLowerCase()) ||
            lowerLabels.includes((c.id || '').toLowerCase())
        );
    }

    if (typeof itemMatchesIdtChapter !== 'function') return true;
    if (chaps.some(cDef => itemMatchesIdtChapter(block, cDef, allowFallback))) return true;
    return (block.questions || []).some(q => chaps.some(cDef => itemMatchesIdtChapter(q, cDef, allowFallback)));
}

/**
 * Picks blocks/questions strictly from selected chapters so total MCQ count is up to targetCount (23).
 * Never mixes in MCQs from unselected chapters.
 */
function selectExactMcqCount(poolBlocks, chaps, targetCount = TARGET_MCQ_COUNT) {
    const seenSet = getSessionSeenSet(SESSION_130317_MCQ_KEY);

    let directBlocks = poolBlocks.filter(b => blockMatchesSelectedChapters(b, chaps, false));
    if (directBlocks.length === 0) {
        directBlocks = poolBlocks.filter(b => blockMatchesSelectedChapters(b, chaps, true));
    }
    if (directBlocks.length === 0) {
        return [];
    }

    // Prefer unseen blocks first, then seen blocks if needed to reach 23 questions
    const unseenBlocks = shuffleArray(directBlocks.filter(b => !isItemSeen(b, seenSet)));
    const seenBlocks = shuffleArray(directBlocks.filter(b => isItemSeen(b, seenSet)));
    const orderedPool = unseenBlocks.concat(seenBlocks);

    const pickedBlocks = [];
    const usedSigs = new Set();
    let totalPickedQs = 0;

    function addFromPool(candidates) {
        for (let i = 0; i < candidates.length; i++) {
            if (totalPickedQs >= targetCount) break;
            const block = candidates[i];
            const sig = getItemSignature(block);
            if (usedSigs.has(sig)) continue;

            const qs = Array.isArray(block.questions) ? block.questions : [];
            if (qs.length === 0) continue;

            const remaining = targetCount - totalPickedQs;
            const slicedQs = qs.length <= remaining ? qs : qs.slice(0, remaining);

            pickedBlocks.push(Object.assign({}, block, { questions: slicedQs }));
            usedSigs.add(sig);
            markItemSeen(block, seenSet);
            totalPickedQs += slicedQs.length;
        }
    }

    addFromPool(orderedPool);

    saveSessionSeenSet(SESSION_130317_MCQ_KEY, seenSet);
    return pickedBlocks;
}

async function fetchSingleCloudflareCall(endpoint) {
    const controller = new AbortController();
    const timerId = setTimeout(() => controller.abort(), CLOUDFLARE_MCQ_CONFIG.timeoutMs || 12000);

    try {
        const response = await fetch(endpoint, {
            method: (CLOUDFLARE_MCQ_CONFIG.method || "GET").toUpperCase(),
            signal: controller.signal
        });

        const rawText = await response.text();
        let data = {};
        try {
            data = rawText ? JSON.parse(rawText) : {};
        } catch (parseErr) {
            throw new Error(`Invalid JSON from Cloudflare (HTTP ${response.status}): ${rawText.slice(0, 120)}`);
        }

        if (!response.ok) {
            throw new Error(data.error || `Cloudflare HTTP ${response.status}`);
        }
        return normalizeMcqPayload(data);
    } finally {
        clearTimeout(timerId);
    }
}

function buildChapterEndpoint(baseEndpoint, chap) {
    if (!chap) return baseEndpoint;
    try {
        const u = new URL(baseEndpoint, window.location.href);
        if (chap.name) u.searchParams.set("chapter", chap.name);
        if (chap.id) u.searchParams.set("chapter_id", chap.id);
        return u.toString();
    } catch (e) {
        const sep = baseEndpoint.includes("?") ? "&" : "?";
        return `${baseEndpoint}${sep}chapter=${encodeURIComponent(chap.name || "")}&chapter_id=${encodeURIComponent(chap.id || "")}`;
    }
}

async function fetchMcqsFromCloudflare(chaps, targetCount = TARGET_MCQ_COUNT) {
    const endpoint = getCloudflareEndpoint();
    if (!endpoint) {
        throw new Error("Cloudflare MCQ endpoint is not configured yet. Please add your Cloudflare Worker URL in 130317_1.js.");
    }

    const chapterList = Array.isArray(chaps) && chaps.length > 0 ? chaps : [];
    const collectedBlocks = [];
    const seenBlockSigs = new Set();
    let matchedQuestions = 0;
    let chapCursor = 0;

    function nextEndpoint() {
        if (chapterList.length === 0) return endpoint;
        const targetChap = chapterList[chapCursor % chapterList.length];
        chapCursor++;
        return buildChapterEndpoint(endpoint, targetChap);
    }

    function addBlocks(blocks) {
        blocks.forEach((b, idx) => {
            const sig = getItemSignature(b) || b.case_id || `BLOCK_${collectedBlocks.length}_${idx}`;
            if (!seenBlockSigs.has(sig) && b.questions && b.questions.length > 0) {
                seenBlockSigs.add(sig);
                if (blockMatchesSelectedChapters(b, chapterList, false)) {
                    collectedBlocks.push(b);
                    matchedQuestions += b.questions.length;
                }
            }
        });
    }

    const firstBatch = await fetchSingleCloudflareCall(nextEndpoint());
    addBlocks(firstBatch);

    // If the Worker returns one scenario per call (e.g. 5 questions), fetch additional scenarios until we have >= 23 matching questions
    const maxExtra = CLOUDFLARE_MCQ_CONFIG.maxBatchRequests || 12;
    let attempts = 0;
    while (matchedQuestions < targetCount && attempts < maxExtra) {
        const needed = targetCount - matchedQuestions;
        const parallelCalls = Math.min(3, Math.max(1, Math.ceil(needed / 4)));
        const promises = [];
        for (let i = 0; i < parallelCalls; i++) {
            attempts++;
            promises.push(fetchSingleCloudflareCall(nextEndpoint()).catch(() => []));
        }
        const results = await Promise.all(promises);
        let addedThisRound = 0;
        results.forEach(batch => {
            const before = matchedQuestions;
            addBlocks(batch);
            addedThisRound += (matchedQuestions - before);
        });
        if (addedThisRound === 0 && collectedBlocks.length > 0) break;
    }

    if (collectedBlocks.length === 0) {
        const names = chapterList.map(c => c.name).join(", ");
        throw new Error(`No MCQs returned by Cloudflare for the selected chapter(s): ${names || "All"}.`);
    }

    mcqDataSourceLabel = "Cloudflare";
    return selectExactMcqCount(collectedBlocks, chapterList, targetCount);
}

function assignMcqMarks(blocks) {
    let qIdx = 0;
    (blocks || []).forEach(block => {
        (block.questions || []).forEach(q => {
            qIdx++;
            // New MCQ split: Q1-Q16 = 1 mark each (16 marks); Q17-Q23 = 2 marks each (14 marks) => 30 marks total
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
    const totalMarks = getTotalSelectedMcqMarks() || 30;
    const previewTags = activeChapters.slice(0, 10).map(c => `<span class="scope-tag">${c.name}</span>`).join(' ')
        + (activeChapters.length > 10 ? ` <span class="scope-tag">+${activeChapters.length - 10} more</span>` : '');

    examState.rawExamElements.push(`
        <div class="watermark">MCQ130317</div>
        <div class="header-center">
            FINAL EXAMINATION<br>
            PAPER - 5: INDIRECT TAX LAWS<br>
            ${examDate}<br>
            <div class="mcq-header-badge">
                MCQs ONLY EXAM &bull; ${totalMarks} MARKS &bull; ${totalQs} QUESTIONS (${activeChapters.length} CHAPTERS)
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
            <li>This is an <strong>MCQs Only Exam</strong> with <strong>${totalQs} Multiple Choice Questions</strong> for <strong>${totalMarks} Marks</strong> (16 &times; 1 Mark = 16 Marks; 7 &times; 2 Marks = 14 Marks).</li>
            <li>Duration of the examination is <strong>40 minutes</strong>.</li>
            <li><strong>Chapter Scope:</strong> Questions are drawn from your ${activeChapters.length} selected chapter(s).</li>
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
    const qid = el.getAttribute('data-qid');
    const allOpts = document.querySelectorAll(`.mcq-option[data-qid="${qid}"]`);
    allOpts.forEach(opt => {
        opt.classList.remove('selected');
        opt.style.borderColor = '#cbd5e1';
    });
    el.classList.add('selected');
    el.style.borderColor = '#2563eb';
    const optIdx = parseInt(el.getAttribute('data-optidx') || el.id.split('-').pop(), 10);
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
    if (!skipConfirm && !confirm("Are you sure you want to conclude the MCQ exam? Once submitted, your answers will be locked and complete solutions will be revealed.")) {
        return;
    }
    examState.examCompleted = true;
    if (elapsedTrackerId) {
        clearInterval(elapsedTrackerId);
        elapsedTrackerId = null;
    }
    stopIdtExamTimer();

    const result = calculateMcqScore();
    const sid = getExamScenarioStorageId(activeChapters);
    saveExamState(sid, {
        answers: examState.userAnswersMap,
        submitted: true,
        score: result
    });

    const totalQs = getTotalSelectedMcqCount() || TARGET_MCQ_COUNT;
    const totalMarks = getTotalSelectedMcqMarks() || 30;

    if (typeof renderIdtReviewMode === 'function') {
        renderIdtReviewMode({
            examTitle: `MCQs Only Exam (${totalMarks} Marks | ${totalQs} Questions | ${activeChapters.length} Chapters)`,
            examSubtitle: `CA Final Paper 5: Indirect Tax Laws • 16 × 1M + 7 × 2M • Source: ${mcqDataSourceLabel}`,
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
                { label: "Return to IDT Home", variant: "secondary", href: "../eidt.html" }
            ]
        });
        return;
    }

    const homeBtn = document.getElementById("home-btn");
    if (homeBtn) homeBtn.style.display = "block";
    generateExamData();
    renderIdtBookPages(examState);
}

document.addEventListener("DOMContentLoaded", async () => {
    activeChapters = getSelectedChaptersConfig();
    const sid = getExamScenarioStorageId(activeChapters);
    const savedState = loadExamState(sid);
    const overlay = document.getElementById('cf-loading-overlay');
    const subEl = document.getElementById('cf-loading-sub');
    if (subEl) {
        const chapLabel = activeChapters.length === 1 ? "chapter" : "chapters";
        subEl.textContent = `Making MCQ case scenarios, please wait (${activeChapters.length} ${chapLabel})...`;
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
        // Clear old finished/stale attempt so a fresh random paper is fetched
        clearExamState(sid);
        examState.userAnswersMap = {};
        examState.examCompleted = false;
        examState.durationSeconds = EXAM_DURATION_SECONDS;

        try {
            examState.selectedMCQs = assignMcqMarks(await fetchMcqsFromCloudflare(activeChapters, TARGET_MCQ_COUNT));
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
                const isCorsOrNet = !err.message || /failed to fetch|networkerror/i.test(err.message);
                const detailMsg = isCorsOrNet
                    ? `Network / CORS blocked: your Cloudflare Worker only allows <code>https://calciumnotes.com</code> (current origin: <code>${window.location.origin}</code>). Deploy to <code>calciumnotes.com</code> or allow this origin in your Worker.`
                    : err.message;
                overlay.innerHTML = `
                    <div style="max-width:460px; text-align:center; padding:24px; background:#fff; border-radius:16px; border:1px solid #fecaca;">
                        <h3 style="color:#dc2626; margin-bottom:8px;">Unable to Load MCQs</h3>
                        <p style="font-size:14px; color:#475569; margin-bottom:16px; line-height:1.5;">${detailMsg}</p>
                        <button type="button" onclick="window.location.href='./130317.html'" style="background:#2563eb; color:#fff; border:none; padding:10px 18px; border-radius:8px; cursor:pointer; font-weight:600;">Back to Chapter Selection</button>
                    </div>
                `;
            }
            return;
        }
    }

    if (overlay) overlay.style.display = 'none';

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
    renderIdtBookPages(examState);
    window.addEventListener('resize', debounce(() => { if (!examState.examCompleted) renderIdtBookPages(examState); }, 300));
});
