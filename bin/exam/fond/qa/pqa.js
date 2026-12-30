// CA Foundation Paper 3 (Quantitative Aptitude) Interactive Exam Engine
(function () {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get("mode") || "full";
    const negEnabled = params.get("neg") !== "0";
    const aiPct = Math.max(0, Math.min(100, params.has("aiPct") ? Number(params.get("aiPct")) : 30));

    function pickByRatio(pool, targetCount) {
        const aiPool = shuffle(pool.filter(q => (q.source || "").includes("AI Bank")));
        const qbPool = shuffle(pool.filter(q => !(q.source || "").includes("AI Bank")));
        const wantAi = Math.min(aiPool.length, Math.round(targetCount * aiPct / 100));
        const wantQb = Math.min(qbPool.length, targetCount - wantAi);
        let picked = aiPool.slice(0, wantAi).concat(qbPool.slice(0, wantQb));
        if (picked.length < targetCount) {
            const used = new Set(picked.map(q => q.id));
            const rem = shuffle(pool.filter(q => !used.has(q.id)));
            picked = picked.concat(rem.slice(0, targetCount - picked.length));
        }
        return shuffle(picked);
    }
    const mainMcq = (typeof mcqData !== "undefined" && Array.isArray(mcqData))
        ? mcqData
        : (window.QA_QUESTIONS || []);
    const aiMcq = (typeof qaAiBank !== "undefined" && Array.isArray(qaAiBank)) ? qaAiBank : [];
    const rawMcq = mainMcq.concat(aiMcq);
    const allQs = rawMcq.map(item => ({
        id: item.id || item.question_id,
        chapter: item.chapter,
        chapterNum: item.chapterNum !== undefined ? item.chapterNum : item.chapter_num,
        chapterName: item.chapterName || item.chapter_name,
        section: item.section,
        source: item.source,
        q: item.q || item.question,
        options: item.options || [],
        ans: item.ans !== undefined ? item.ans : item.answer,
        explanation: item.explanation || "",
        difficulty: item.difficulty || "medium"
    }));
    const chapters = window.QA_CHAPTERS || Array.from(
        allQs.reduce((map, q) => {
            if (q.chapter && q.chapter !== "rtp" && !map.has(q.chapter)) {
                map.set(q.chapter, { id: q.chapter, num: q.chapterNum, name: q.chapterName, section: q.section });
            }
            return map;
        }, new Map()).values()
    );

    const storageKey = "calcium_qa_exam_v1_" + window.location.search;
    let questions = [];
    let answers = {};   // index -> 0..3
    let flags = {};     // index -> true
    let currentIdx = 0;
    let remainingSec = 0;
    let submitted = false;
    let reviewFilter = "all";
    let timerHandle = null;

    function shuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    function buildQuestionSet() {
        if (mode === "chapter") {
            const cid = params.get("chapter");
            const ch = chapters.find(c => c.id === cid);
            const pool = allQs.filter(q => q.chapter === cid);
            questions = pickByRatio(pool, Math.min(40, pool.length));
            remainingSec = Math.max(10, questions.length) * 72; // 1.2 min per Q
            document.getElementById("exam-title").textContent = ch ? `Ch ${ch.num}: ${ch.name}` : "Chapter Test";
            document.getElementById("exam-subtitle").textContent = `${questions.length} MCQs • +1 / -0.25 • ${100 - aiPct}% QB / ${aiPct}% AI`;
        } else if (mode === "rtp") {
            const pool = shuffle(allQs.filter(q => q.chapter === "rtp"));
            questions = pool.slice(0, Math.min(60, pool.length));
            remainingSec = questions.length * 72;
            document.getElementById("exam-title").textContent = "ICAI RTP Practice Bank (2024–2027)";
            document.getElementById("exam-subtitle").textContent = `${questions.length} Official RTP MCQs • +1 / -0.25 Marking`;
        } else if (mode === "custom") {
            const chIds = (params.get("chapters") || "").split(",").filter(Boolean);
            const count = Math.max(10, Math.min(100, Number(params.get("count")) || 50));
            const includeRtp = params.get("rtp") !== "0";
            const pool = allQs.filter(q => chIds.includes(q.chapter) || (includeRtp && q.chapter === "rtp"));
            questions = pickByRatio(pool, Math.min(count, pool.length));
            remainingSec = questions.length * 72;
            document.getElementById("exam-title").textContent = "Custom QA Mock Exam";
            document.getElementById("exam-subtitle").textContent = `${questions.length} MCQs • ${negEnabled ? "+1 / -0.25" : "+1 / 0 (Practice)"} • ${100 - aiPct}% QB / ${aiPct}% AI`;
        } else {
            // Full 100-Mark Paper 3 distribution based on previous question papers (not guaranteed for future exams):
            // Maths (40): Sec I (ch1-3)=10, Sec II (ch6)=14, Sec III (ch4,5,7,8)=16
            // LR (20): ch9=5, ch10=5, ch11=5, ch12=5
            // Stats (40): ch13+14=19, ch15+16=11, ch17=5, ch18=5
            const used = new Set();
            function pickQuota(quotas, fallbackPool, targetTotal) {
                let secPicked = [];
                quotas.forEach(group => {
                    const candidates = allQs.filter(q => group.chs.includes(q.chapter) && !used.has(q.id));
                    const chosen = pickByRatio(candidates, Math.min(group.count, candidates.length));
                    chosen.forEach(q => used.add(q.id));
                    secPicked = secPicked.concat(chosen);
                });
                if (secPicked.length < targetTotal) {
                    const extraPool = fallbackPool.filter(q => !used.has(q.id));
                    const extra = pickByRatio(extraPool, Math.min(targetTotal - secPicked.length, extraPool.length));
                    extra.forEach(q => used.add(q.id));
                    secPicked = secPicked.concat(extra);
                }
                return shuffle(secPicked);
            }
            const maths = pickQuota([
                { chs: ["ch1", "ch2", "ch3"], count: 10 },
                { chs: ["ch6"], count: 14 },
                { chs: ["ch4", "ch5", "ch7", "ch8"], count: 16 }
            ], allQs.filter(q => q.section === "Business Mathematics"), 40);
            const lr = pickQuota([
                { chs: ["ch9"], count: 5 },
                { chs: ["ch10"], count: 5 },
                { chs: ["ch11"], count: 5 },
                { chs: ["ch12"], count: 5 }
            ], allQs.filter(q => q.section === "Logical Reasoning"), 20);
            const stats = pickQuota([
                { chs: ["ch13u1", "ch13u2", "ch14u1", "ch14u2"], count: 19 },
                { chs: ["ch15", "ch16"], count: 11 },
                { chs: ["ch17"], count: 5 },
                { chs: ["ch18"], count: 5 }
            ], allQs.filter(q => q.section === "Statistics"), 40);
            questions = [...maths, ...lr, ...stats];
            if (questions.length < 100) {
                const extra = shuffle(allQs.filter(q => !used.has(q.id))).slice(0, 100 - questions.length);
                questions = questions.concat(extra);
            }
            remainingSec = 120 * 60; // 2 hours
            document.getElementById("exam-title").textContent = "Paper 3: Quantitative Aptitude (100-Mark Full Mock)";
            document.getElementById("exam-subtitle").textContent = `100 MCQs (40 Maths + 20 LR + 40 Stats) • ${100 - aiPct}% QB / ${aiPct}% AI • Mix based on previous question papers (not guaranteed)`;
        }
    }

    function saveState() {
        try {
            localStorage.setItem(storageKey, JSON.stringify({
                qIds: questions.map(q => q.id),
                answers,
                flags,
                currentIdx,
                remainingSec,
                submitted
            }));
        } catch (e) {}
    }

    function loadStateIfValid() {
        try {
            const raw = localStorage.getItem(storageKey);
            if (!raw) return false;
            const data = JSON.parse(raw);
            if (!Array.isArray(data.qIds) || data.qIds.length === 0) return false;
            const byId = new Map(allQs.map(q => [q.id, q]));
            const restored = data.qIds.map(id => byId.get(id)).filter(Boolean);
            if (restored.length !== data.qIds.length) return false;
            questions = restored;
            answers = data.answers || {};
            flags = data.flags || {};
            currentIdx = Math.min(data.currentIdx || 0, questions.length - 1);
            remainingSec = typeof data.remainingSec === "number" ? data.remainingSec : questions.length * 72;
            submitted = !!data.submitted;
            return true;
        } catch (e) {
            return false;
        }
    }

    function formatTime(sec) {
        const s = Math.max(0, Math.floor(sec));
        const h = String(Math.floor(s / 3600)).padStart(2, "0");
        const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
        const r = String(s % 60).padStart(2, "0");
        return `${h}:${m}:${r}`;
    }

    function startTimer() {
        const box = document.getElementById("timer-box");
        box.textContent = formatTime(remainingSec);
        if (submitted) return;
        timerHandle = setInterval(() => {
            remainingSec--;
            box.textContent = formatTime(remainingSec);
            if (remainingSec <= 300) box.classList.add("low");
            if (remainingSec % 5 === 0) saveState();
            if (remainingSec <= 0) {
                clearInterval(timerHandle);
                window.submitExam(true);
            }
        }, 1000);
    }

    function getFilteredIndices() {
        if (!submitted || reviewFilter === "all") {
            return questions.map((_, i) => i);
        }
        return questions.map((q, i) => {
            const u = answers[i];
            if (reviewFilter === "correct" && u === q.ans) return i;
            if (reviewFilter === "wrong" && u !== undefined && u !== q.ans) return i;
            if (reviewFilter === "unattempted" && u === undefined) return i;
            return -1;
        }).filter(i => i !== -1);
    }

    function renderQuestion() {
        const card = document.getElementById("question-card");
        if (!questions.length) {
            card.innerHTML = `<p>No questions found for this selection.</p>`;
            return;
        }

        const q = questions[currentIdx];
        const userAns = answers[currentIdx];
        const letters = ["A", "B", "C", "D"];

        let optsHtml = q.options.map((opt, idx) => {
            let cls = "option-btn";
            if (!submitted) {
                if (userAns === idx) cls += " selected";
            } else {
                if (idx === q.ans) cls += " correct";
                else if (userAns === idx && userAns !== q.ans) cls += " wrong";
            }
            return `
                <button class="${cls}" ${submitted ? "disabled" : ""} onclick="selectOption(${idx})">
                    <span class="opt-letter">(${letters[idx]})</span>
                    <span>${escapeHtml(opt)}</span>
                </button>
            `;
        }).join("");

        let reviewNote = "";
        if (submitted) {
            const isCorrect = userAns === q.ans;
            const statusText = userAns === undefined
                ? `Unattempted • Correct Answer: (${letters[q.ans]})`
                : (isCorrect ? `Correct (+1 mark)` : `Incorrect (${negEnabled ? "-0.25 mark" : "0 marks"}) • Correct Answer: (${letters[q.ans]})`);
            reviewNote = `<div class="review-note">${statusText}</div>`;
        }

        card.innerHTML = `
            <div class="q-header">
                <span class="q-badge">Question ${currentIdx + 1} of ${questions.length} &bull; ${escapeHtml(q.section)}</span>
                <span class="q-source">${escapeHtml(q.chapterName)} (${escapeHtml(q.source)})</span>
            </div>
            <div class="q-text">${escapeHtml(q.q)}</div>
            <div class="options-list">${optsHtml}</div>
            ${reviewNote}
        `;

        document.getElementById("prev-q-btn").disabled = currentIdx === 0;
        document.getElementById("next-q-btn").disabled = currentIdx === questions.length - 1;
        document.getElementById("flag-btn").textContent = flags[currentIdx] ? "Unflag" : "\u2691 Flag";
        document.getElementById("flag-btn").style.display = submitted ? "none" : "inline-block";
        document.getElementById("clear-btn").style.display = submitted ? "none" : "inline-block";
        renderPalette();
    }

    function renderPalette() {
        const grid = document.getElementById("palette-grid");
        const answeredCount = Object.keys(answers).length;
        document.getElementById("stats-line").textContent = `${answeredCount} / ${questions.length} Answered`;

        grid.innerHTML = questions.map((q, i) => {
            let cls = "pal-btn";
            if (submitted) {
                const u = answers[i];
                if (u === q.ans) cls += " rev-correct";
                else if (u !== undefined) cls += " rev-wrong";
            } else {
                if (flags[i]) cls += " flagged";
                else if (answers[i] !== undefined) cls += " answered";
            }
            if (i === currentIdx) cls += " current";
            return `<button class="${cls}" onclick="jumpTo(${i})">${i + 1}</button>`;
        }).join("");
    }

    function renderResultBanner() {
        let correct = 0, wrong = 0, unattempted = 0;
        questions.forEach((q, i) => {
            const u = answers[i];
            if (u === undefined) unattempted++;
            else if (u === q.ans) correct++;
            else wrong++;
        });
        const penalty = negEnabled ? wrong * 0.25 : 0;
        const score = Math.round((correct - penalty) * 100) / 100;
        const pctNum = questions.length ? (score / questions.length) * 100 : 0;
        const pct = pctNum.toFixed(1);
        const passed = pctNum >= 50;

        const banner = document.getElementById("result-banner");
        banner.style.display = "block";
        banner.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
                <div>
                    <h2 style="font-size:20px; color:var(--text);">Exam Submitted</h2>
                    <p style="font-size:13px; color:var(--muted); margin-top:4px;">Percentage: <strong style="color:${passed ? "var(--c-ok)" : "var(--c-bad)"};">${pct}% (${passed ? "Pass" : "Below 50%"})</strong></p>
                </div>
                <button class="submit-btn" onclick="retakeExam()">New Attempt</button>
            </div>
            <div class="result-grid">
                <div class="stat-pill"><div class="val" style="color:${passed ? "var(--c-ok)" : "var(--c-bad)"};">${score} / ${questions.length}</div><div class="lbl">Net Score</div></div>
                <div class="stat-pill"><div class="val" style="color:var(--c-ok);">${correct}</div><div class="lbl">Correct (+1)</div></div>
                <div class="stat-pill"><div class="val" style="color:var(--c-bad);">${wrong}</div><div class="lbl">Wrong (${negEnabled ? "-0.25" : "0"})</div></div>
                <div class="stat-pill"><div class="val" style="color:var(--muted);">${unattempted}</div><div class="lbl">Unattempted</div></div>
            </div>
        `;
        document.getElementById("filter-bar").style.display = "flex";
        document.getElementById("submit-btn").style.display = "none";
    }

    function escapeHtml(str) {
        return String(str || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    window.selectOption = function (idx) {
        if (submitted) return;
        answers[currentIdx] = idx;
        saveState();
        renderQuestion();
    };

    window.clearAnswer = function () {
        if (submitted) return;
        delete answers[currentIdx];
        saveState();
        renderQuestion();
    };

    window.toggleFlag = function () {
        if (submitted) return;
        if (flags[currentIdx]) delete flags[currentIdx];
        else flags[currentIdx] = true;
        saveState();
        renderQuestion();
    };

    window.jumpTo = function (idx) {
        currentIdx = idx;
        saveState();
        renderQuestion();
    };

    window.moveQuestion = function (delta) {
        const list = getFilteredIndices();
        if (!list.length) return;
        const pos = list.indexOf(currentIdx);
        if (pos === -1) {
            currentIdx = list[0];
        } else {
            const nextPos = Math.max(0, Math.min(list.length - 1, pos + delta));
            currentIdx = list[nextPos];
        }
        saveState();
        renderQuestion();
    };

    window.setReviewFilter = function (f, btn) {
        reviewFilter = f;
        document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
        if (btn) btn.classList.add("active");
        const list = getFilteredIndices();
        if (list.length) currentIdx = list[0];
        renderQuestion();
    };

    window.submitExam = function (auto) {
        if (submitted) return;
        if (!auto && !confirm("Submit your exam and view results?")) return;
        submitted = true;
        if (timerHandle) clearInterval(timerHandle);
        saveState();
        renderResultBanner();
        renderQuestion();
    };

    window.retakeExam = function () {
        localStorage.removeItem(storageKey);
        window.location.reload();
    };

    document.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft") window.moveQuestion(-1);
        else if (e.key === "ArrowRight") window.moveQuestion(1);
    });

    if (!loadStateIfValid()) {
        buildQuestionSet();
        saveState();
    } else {
        // Restore header text for restored session
        document.getElementById("exam-subtitle").textContent = `${questions.length} MCQs • ${negEnabled ? "+1 / -0.25" : "+1 / 0"}`;
    }

    if (submitted) {
        renderResultBanner();
    }
    renderQuestion();
    startTimer();
})();
