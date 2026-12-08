// ==========================================
// AFM SHARED REVIEW MODE & WEIGHTAGE ENGINE
// Renders non-booklet scrollable solutions with questions + chapter weightage
// ==========================================

const AFM_CHAPTER_CATALOG = [
    { num: 1, id: "financial_policy", name: "Financial Policy and Corporate Strategy" },
    { num: 2, id: "risk_management", name: "Risk Management" },
    { num: 3, id: "capital_budgeting", name: "Advanced Capital Budgeting Decisions" },
    { num: 4, id: "security_analysis", name: "Security Analysis" },
    { num: 5, id: "security_valuation", name: "Security Valuation" },
    { num: 6, id: "portfolio_management", name: "Portfolio Management" },
    { num: 7, id: "securitization", name: "Securitization" },
    { num: 8, id: "mutual_funds", name: "Mutual Funds" },
    { num: 9, id: "derivatives", name: "Derivatives Analysis and Valuation" },
    { num: 10, id: "forex", name: "Foreign Exchange Exposure and Risk Management" },
    { num: 11, id: "international_finance", name: "International Financial Management" },
    { num: 12, id: "interest_rate_risk", name: "Interest Rate Risk Management" },
    { num: 13, id: "business_valuation", name: "Business Valuation" },
    { num: 14, id: "mergers_acquisitions", name: "Mergers, Acquisitions and Corporate Restructuring" },
    { num: 15, id: "startup_finance", name: "Startup Finance" }
];

function matchAfmChapterFromText(rawText) {
    if (!rawText) return null;
    const text = String(rawText).toLowerCase().trim();
    if (!text) return null;

    // 1. Exact canonical chapter name match
    for (let i = 0; i < AFM_CHAPTER_CATALOG.length; i++) {
        if (text === AFM_CHAPTER_CATALOG[i].name.toLowerCase()) {
            return AFM_CHAPTER_CATALOG[i];
        }
    }

    // 2. Specific phrase matching (ordered from most specific to general)
    if (/international\s+(?:financial|capital|finance)|\badr\b|\bgdr\b|eurobond/i.test(text)) return AFM_CHAPTER_CATALOG[10];
    if (/interest\s+rate\s+(?:risk|swap)|\bfra\b|forward\s+rate\s+agreement|\bcap\b|\bfloor\b|\bcollar\b/i.test(text)) return AFM_CHAPTER_CATALOG[11];
    if (/foreign\s+exchange|\bforex\b|cross\s+rate|currency\s+swap|exchange\s+rate|nostro|vostro/i.test(text)) return AFM_CHAPTER_CATALOG[9];
    if (/merger|acquisition|corporate\s+restructuring|takeover|swap\s+ratio|demerger/i.test(text)) return AFM_CHAPTER_CATALOG[13];
    if (/business\s+valuation|corporate\s+valuation|\bfcff\b|\bfcfe\b|economic\s+value\s+added|\beva\b|enterprise\s+value/i.test(text)) return AFM_CHAPTER_CATALOG[12];
    if (/startup|venture\s+capital|angel\s+investor|pitch\s+deck|unicorn|fintech/i.test(text)) return AFM_CHAPTER_CATALOG[14];
    if (/securiti|tokenization|\bcdo\b|pass.through|tranche/i.test(text)) return AFM_CHAPTER_CATALOG[6];
    if (/mutual\s+fund|\bnav\b|side\s+pocketing|expense\s+ratio/i.test(text)) return AFM_CHAPTER_CATALOG[7];
    if (/derivatives|black.scholes|\bgreeks\b|\bcds\b|\boptions\b|\bfutures\b/i.test(text)) return AFM_CHAPTER_CATALOG[8];
    if (/portfolio|\bcapm\b|capital\s+asset\s+pricing|tracking\s+error|\bbeta\b|arbitrage\s+pricing|\bapt\b|treynor|sharpe/i.test(text)) return AFM_CHAPTER_CATALOG[5];
    if (/security\s+valuation|bond\s+valuation|bond\s+refunding|dividend\s+(?:discount|valuation)|convertible|fixed\s+income|sustainable\s+growth/i.test(text)) return AFM_CHAPTER_CATALOG[4];
    if (/security\s+analysis|fundamental\s+analysis|technical\s+analysis|economic\s+analysis|moving\s+average|\bema\b|dow\s+theory|elliott\s+wave/i.test(text)) return AFM_CHAPTER_CATALOG[3];
    if (/capital\s+budgeting|real\s+options|certainty\s+equivalent|sensitivity\s+analysis/i.test(text)) return AFM_CHAPTER_CATALOG[2];
    if (/risk\s+management|value\s+at\s+risk|\bvar\b|credit\s+risk|enterprise\s+risk/i.test(text)) return AFM_CHAPTER_CATALOG[1];
    if (/financial\s+policy|corporate\s+strategy|strategic\s+financial/i.test(text)) return AFM_CHAPTER_CATALOG[0];

    return null;
}

function resolveAfmChapterInfo(item, fixedChapterDef) {
    if (!item) {
        if (fixedChapterDef) {
            return AFM_CHAPTER_CATALOG.find(c => c.id === fixedChapterDef.id || c.name === fixedChapterDef.name) || AFM_CHAPTER_CATALOG[0];
        }
        return AFM_CHAPTER_CATALOG[0];
    }

    // Check explicit chapter label(s) first (split composite labels so primary topic wins)
    const explicitLabels = [];
    if (Array.isArray(item.case_chapter) && item.case_chapter.length > 0) {
        explicitLabels.push(String(item.case_chapter[0]));
        explicitLabels.push(item.case_chapter.join(" "));
    }
    if (item.chapter_name) {
        const chStr = Array.isArray(item.chapter_name) ? item.chapter_name.join(", ") : String(item.chapter_name);
        const primary = chStr.split(/[,/]/)[0].trim();
        if (primary) explicitLabels.push(primary);
        explicitLabels.push(chStr);
    }
    if (item.chapter) {
        explicitLabels.push(String(item.chapter));
    }

    for (let i = 0; i < explicitLabels.length; i++) {
        const hit = matchAfmChapterFromText(explicitLabels[i]);
        if (hit) return hit;
    }

    // Fallback to pre-tagged metadata or content text
    if (item._cDef && item._cDef.id) {
        const found = AFM_CHAPTER_CATALOG.find(c => c.id === item._cDef.id);
        if (found) return found;
    }
    if (item._meta && item._meta.num) {
        const found = AFM_CHAPTER_CATALOG.find(c => c.num === item._meta.num);
        if (found) return found;
    }

    const bodySample = ((item.question_html || item.caseText || item.question || "")).replace(/<[^>]+>/g, " ").slice(0, 400);
    const bodyHit = matchAfmChapterFromText(bodySample);
    if (bodyHit) return bodyHit;

    if (fixedChapterDef) {
        const fixedHit = AFM_CHAPTER_CATALOG.find(c => c.id === fixedChapterDef.id || c.name === fixedChapterDef.name);
        if (fixedHit) return fixedHit;
    }

    return AFM_CHAPTER_CATALOG[0];
}

function roundMarksValue(val) {
    const rounded = Math.round(val * 100) / 100;
    return Number.isInteger(rounded) ? rounded : Math.round(val * 10) / 10;
}

function formatMarksLabel(val) {
    const clean = roundMarksValue(val);
    return Number.isInteger(clean) ? String(clean) : clean.toFixed(1);
}

function computeAfmPaperWeightage({ selectedMCQs, selectedDescriptive, part1TotalMarks, fixedChapterDef }) {
    const map = {};
    AFM_CHAPTER_CATALOG.forEach(ch => {
        map[ch.num] = {
            num: ch.num,
            id: ch.id,
            name: ch.name,
            mcqMarks: 0,
            descMarks: 0,
            totalMarks: 0,
            refs: []
        };
    });

    // 1. Attribute Part I (MCQs) marks per chapter
    const cases = Array.isArray(selectedMCQs) ? selectedMCQs : [];
    const caseCount = cases.length;
    const perCaseMarks = caseCount > 0 ? (part1TotalMarks / caseCount) : 0;

    cases.forEach((block, bIdx) => {
        const qs = Array.isArray(block.questions) ? block.questions : [];
        const caseFallbackCh = resolveAfmChapterInfo(block, fixedChapterDef);

        if (qs.length === 0) {
            const entry = map[caseFallbackCh.num];
            entry.mcqMarks += perCaseMarks;
            entry.refs.push(`CS ${bIdx + 1}`);
            return;
        }

        const perQMarks = perCaseMarks / qs.length;
        const caseChaptersUsed = new Set();

        qs.forEach(q => {
            const qCh = (q.chapter_name || q.chapter)
                ? resolveAfmChapterInfo(q, fixedChapterDef)
                : caseFallbackCh;
            map[qCh.num].mcqMarks += perQMarks;
            caseChaptersUsed.add(qCh.num);
        });

        caseChaptersUsed.forEach(chNum => {
            map[chNum].refs.push(`CS ${bIdx + 1}`);
        });
    });

    // 2. Attribute Part II (Descriptive) marks per chapter
    const groups = Array.isArray(selectedDescriptive) ? selectedDescriptive : [];
    groups.forEach((group, gIdx) => {
        const qNum = group.placement || (gIdx + 1);
        const parts = Array.isArray(group.parts) ? group.parts : [];
        parts.forEach((part, pIdx) => {
            const marks = Number(part.assignedMarks || part.marks || 0);
            const ch = resolveAfmChapterInfo(part, fixedChapterDef);
            const partLabel = parts.length > 1 ? `Q${qNum}(${String.fromCharCode(97 + pIdx)})` : `Q${qNum}`;
            map[ch.num].descMarks += marks;
            map[ch.num].refs.push(partLabel);
        });
    });

    let totalMcqMarks = 0;
    let totalDescMarks = 0;
    const coveredRows = [];
    const zeroChapters = [];

    AFM_CHAPTER_CATALOG.forEach(ch => {
        const entry = map[ch.num];
        entry.mcqMarks = roundMarksValue(entry.mcqMarks);
        entry.descMarks = roundMarksValue(entry.descMarks);
        entry.totalMarks = roundMarksValue(entry.mcqMarks + entry.descMarks);
        if (entry.totalMarks > 0) {
            totalMcqMarks += entry.mcqMarks;
            totalDescMarks += entry.descMarks;
            coveredRows.push(entry);
        } else {
            zeroChapters.push(entry);
        }
    });

    totalMcqMarks = roundMarksValue(totalMcqMarks);
    totalDescMarks = roundMarksValue(totalDescMarks);
    const totalPaperMarks = roundMarksValue(totalMcqMarks + totalDescMarks);

    coveredRows.sort((a, b) => {
        if (b.totalMarks !== a.totalMarks) return b.totalMarks - a.totalMarks;
        return a.num - b.num;
    });

    coveredRows.forEach(row => {
        row.sharePct = totalPaperMarks > 0 ? Math.round((row.totalMarks / totalPaperMarks) * 1000) / 10 : 0;
    });

    return {
        rows: coveredRows,
        zeroChapters: zeroChapters,
        totalMcqMarks: totalMcqMarks,
        totalDescMarks: totalDescMarks,
        totalPaperMarks: totalPaperMarks
    };
}

function formatRichExamHtml(html) {
    if (!html || typeof html !== 'string') return '';
    const sanitized = (typeof sanitizeInsertedMathHtml === 'function')
        ? sanitizeInsertedMathHtml(html)
        : html;

    const temp = document.createElement('div');
    temp.innerHTML = sanitized;

    const tables = Array.from(temp.querySelectorAll('table'));
    tables.forEach(table => {
        if (typeof formatTableForDisplay === 'function') {
            formatTableForDisplay(table);
        }
        if (!table.parentElement || !table.parentElement.classList.contains('table-wrapper')) {
            const wrapper = document.createElement('div');
            wrapper.className = 'table-wrapper';
            table.parentNode.insertBefore(wrapper, table);
            wrapper.appendChild(table);
        }
    });

    return temp.innerHTML;
}

function buildReviewActionButtonsHtml(actions) {
    if (!Array.isArray(actions) || actions.length === 0) return '';
    return actions.map((act, idx) => {
        const cls = act.variant === 'secondary' ? 'review-btn review-btn-secondary'
            : act.variant === 'outline' ? 'review-btn review-btn-outline'
            : 'review-btn review-btn-primary';
        if (act.href) {
            return `<button type="button" class="${cls}" onclick="window.location.href='${act.href}'">${act.label}</button>`;
        }
        return `<button type="button" class="${cls}" data-review-action="${idx}">${act.label}</button>`;
    }).join('');
}

function renderAfmReviewMode(config) {
    const {
        examTitle = "CA Final AFM — Question Paper & Solutions",
        examSubtitle = "",
        examDate = "",
        totalPaperAttemptMarks = 100,
        part1TotalMarks = 30,
        part2AttemptMarks = 70,
        part2PoolMarks = 84,
        selectedMCQs = [],
        selectedDescriptive = [],
        userAnswersMap = {},
        fixedChapterDef = null,
        activeChapters = null,
        actions = []
    } = config || {};

    // 1. Remove the 3D booklet UI from view
    document.body.classList.add('review-mode');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const bookWrapper = document.querySelector('.book-wrapper');
    if (prevBtn) prevBtn.style.display = 'none';
    if (nextBtn) nextBtn.style.display = 'none';
    if (bookWrapper) bookWrapper.style.display = 'none';

    let reviewRoot = document.getElementById('solutions-review-root');
    if (!reviewRoot) {
        reviewRoot = document.createElement('div');
        reviewRoot.id = 'solutions-review-root';
        reviewRoot.className = 'solutions-review-root';
        document.body.appendChild(reviewRoot);
    }

    // 2. Compute MCQ Score
    let totalMcqQs = 0;
    let attemptedMcqQs = 0;
    let correctMcqQs = 0;
    let scoredMcqMarks = 0;
    const cases = Array.isArray(selectedMCQs) ? selectedMCQs : [];
    const perCaseMarks = cases.length > 0 ? (part1TotalMarks / cases.length) : 0;

    cases.forEach(block => {
        const qs = Array.isArray(block.questions) ? block.questions : [];
        const perQMarks = qs.length > 0 ? (perCaseMarks / qs.length) : 0;
        qs.forEach(q => {
            totalMcqQs++;
            const userIdx = userAnswersMap[q.question_id];
            if (userIdx !== undefined && userIdx !== null) {
                attemptedMcqQs++;
                if (userIdx === q.answer) {
                    correctMcqQs++;
                    scoredMcqMarks += perQMarks;
                }
            }
        });
    });
    const mcqAccuracyPct = totalMcqQs > 0 ? Math.round((correctMcqQs / totalMcqQs) * 100) : 0;

    // 3. Compute Chapter-wise Weightage of the Question Paper
    const weightage = computeAfmPaperWeightage({
        selectedMCQs,
        selectedDescriptive,
        part1TotalMarks,
        fixedChapterDef
    });

    const scopeTagsHtml = Array.isArray(activeChapters) && activeChapters.length > 0
        ? `<div class="review-scope-tags">${activeChapters.map(c => `<span class="chapter-pill">${c.name}</span>`).join('')}</div>`
        : '';

    const weightageRowsHtml = weightage.rows.map(row => {
        const mcqText = row.mcqMarks > 0 ? `${formatMarksLabel(row.mcqMarks)} M` : '&ndash;';
        const descText = row.descMarks > 0 ? `${formatMarksLabel(row.descMarks)} M` : '&ndash;';
        const refsText = row.refs.length > 0 ? row.refs.join(', ') : '';
        return `
            <tr>
                <td class="col-chap">
                    <div class="chap-name-cell">
                        <span class="chap-num-badge">Ch ${row.num}</span>
                        <div>
                            <div class="chap-title-text">${row.name}</div>
                            ${refsText ? `<div class="chap-refs-text">${refsText}</div>` : ''}
                        </div>
                    </div>
                </td>
                <td class="col-num">${mcqText}</td>
                <td class="col-num">${descText}</td>
                <td class="col-num"><strong>${formatMarksLabel(row.totalMarks)} M</strong></td>
                <td class="col-share">
                    <div class="weightage-share-wrap">
                        <div class="weightage-bar-track">
                            <div class="weightage-bar-fill" style="width: ${Math.min(100, row.sharePct)}%;"></div>
                        </div>
                        <span class="weightage-pct-text">${row.sharePct}%</span>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    const activeChapterNames = Array.isArray(activeChapters) && activeChapters.length > 0
        ? new Set(activeChapters.map(c => c.name.toLowerCase()))
        : null;
    const filteredZeroChapters = activeChapterNames
        ? weightage.zeroChapters.filter(c => activeChapterNames.has(c.name.toLowerCase()))
        : weightage.zeroChapters;

    const zeroChapHtml = (!fixedChapterDef && filteredZeroChapters.length > 0)
        ? `<div class="zero-chap-note"><strong>Not asked in this paper (0 Marks):</strong> ${filteredZeroChapters.map(c => `Ch ${c.num} ${c.name}`).join(' &bull; ')}</div>`
        : '';

    // 4. Build Part I (MCQs with Case Scenarios + Questions + Options + Answers)
    let part1Html = '';
    if (cases.length > 0) {
        const scenariosHtml = cases.map((block, bIdx) => {
            const caseCh = resolveAfmChapterInfo(block, fixedChapterDef);
            const qs = Array.isArray(block.questions) ? block.questions : [];
            const perQMarks = qs.length > 0 ? (perCaseMarks / qs.length) : 0;

            const caseBodyHtml = formatRichExamHtml(
                (typeof prepareCaseStudyHtml === 'function') ? prepareCaseStudyHtml(block.caseText) : block.caseText
            );

            const questionsHtml = qs.map((q, qIdx) => {
                const qCh = (q.chapter_name || q.chapter) ? resolveAfmChapterInfo(q, fixedChapterDef) : caseCh;
                const userIdx = userAnswersMap[q.question_id];
                let statusBadge = `<span class="status-pill status-unattempted">Not Attempted</span>`;
                if (userIdx !== undefined && userIdx !== null) {
                    statusBadge = (userIdx === q.answer)
                        ? `<span class="status-pill status-correct">&#10003; Correct (+${formatMarksLabel(perQMarks)} M)</span>`
                        : `<span class="status-pill status-wrong">&#10007; Incorrect</span>`;
                }

                const qTextHtml = (typeof formatQuestionText === 'function')
                    ? formatQuestionText(q.question)
                    : q.question;

                const optionsHtml = (q.options || []).map((opt, optIdx) => {
                    const isCorrect = optIdx === q.answer;
                    const isSelected = userIdx === optIdx;
                    let cls = 'review-mcq-option';
                    let tag = '';

                    if (isCorrect) {
                        cls += ' is-correct';
                        tag = isSelected
                            ? `<span class="opt-tag opt-tag-correct">&#10003; Your Answer (Correct)</span>`
                            : `<span class="opt-tag opt-tag-correct">&#10003; Correct Answer</span>`;
                    } else if (isSelected) {
                        cls += ' is-wrong';
                        tag = `<span class="opt-tag opt-tag-wrong">&#10007; Your Selection</span>`;
                    }

                    const optContent = (typeof sanitizeInsertedMathHtml === 'function') ? sanitizeInsertedMathHtml(opt) : opt;
                    const letter = String.fromCharCode(65 + optIdx);
                    return `
                        <div class="${cls}">
                            <span class="opt-letter">${letter}.</span>
                            <span class="opt-body">${optContent}</span>
                            ${tag}
                        </div>
                    `;
                }).join('');

                const correctLetter = String.fromCharCode(65 + q.answer);
                const correctOptText = q.options && q.options[q.answer]
                    ? ((typeof sanitizeInsertedMathHtml === 'function') ? sanitizeInsertedMathHtml(q.options[q.answer]) : q.options[q.answer])
                    : '';
                const explHtml = q.explanation
                    ? `<div class="mcq-explanation"><strong>Explanation:</strong> ${(typeof formatExplanationHtml === 'function') ? formatExplanationHtml(q.explanation) : q.explanation}</div>`
                    : '';

                return `
                    <div class="review-mcq-item">
                        <div class="review-mcq-top">
                            <div class="review-mcq-meta">
                                <span class="q-badge">Q${qIdx + 1}</span>
                                <span class="marks-pill">${formatMarksLabel(perQMarks)} Marks</span>
                                ${qCh.num !== caseCh.num ? `<span class="chapter-pill">Ch ${qCh.num}: ${qCh.name}</span>` : ''}
                            </div>
                            ${statusBadge}
                        </div>
                        <div class="review-mcq-question">${qTextHtml}</div>
                        <div class="review-mcq-options">${optionsHtml}</div>
                        <div class="review-answer-box">
                            <div><strong>Correct Answer:</strong> Option ${correctLetter} &ndash; ${correctOptText}</div>
                            ${explHtml}
                        </div>
                    </div>
                `;
            }).join('');

            return `
                <article class="review-card">
                    <div class="review-card-header">
                        <div class="review-card-title-group">
                            <h3>Case Scenario ${bIdx + 1}</h3>
                            <span class="chapter-pill">Ch ${caseCh.num}: ${caseCh.name}</span>
                        </div>
                        <span class="marks-pill">${formatMarksLabel(perCaseMarks)} Marks</span>
                    </div>
                    <div class="review-case-body">${caseBodyHtml}</div>
                    <div class="review-mcq-list">${questionsHtml}</div>
                </article>
            `;
        }).join('');

        part1Html = `
            <section id="review-part1" class="review-section">
                <div class="review-section-header">
                    <h2>Part I &ndash; Multiple Choice Questions (${part1TotalMarks} Marks)</h2>
                    <p>Case scenarios, questions, your selections, and detailed explanations.</p>
                </div>
                ${scenariosHtml}
            </section>
        `;
    }

    // 5. Build Part II (Descriptive Questions WITH Answers Together)
    let part2Html = '';
    const descGroups = Array.isArray(selectedDescriptive) ? selectedDescriptive : [];
    if (descGroups.length > 0) {
        const groupsHtml = descGroups.map((group, gIdx) => {
            const qNum = group.placement || (gIdx + 1);
            const isCompulsory = (qNum === 1) || group.isCompulsory;
            const parts = Array.isArray(group.parts) ? group.parts : [];
            const groupTotalMarks = parts.reduce((sum, p) => sum + Number(p.assignedMarks || p.marks || 0), 0);

            const partsHtml = parts.map((part, pIdx) => {
                const subChar = String.fromCharCode(97 + pIdx);
                const partLabel = parts.length > 1 ? `Question ${qNum}(${subChar})` : `Question ${qNum}`;
                const partMarks = Number(part.assignedMarks || part.marks || 0);
                const ch = resolveAfmChapterInfo(part, fixedChapterDef);
                const qType = part.question_type
                    ? (String(part.question_type).toLowerCase() === 'theory' ? 'Theory' : 'Practical')
                    : '';

                const questionBody = formatRichExamHtml(part.question_html || '');
                const solutionBody = formatRichExamHtml(part.solution_html || '<p><em>Solution not available.</em></p>');

                return `
                    <div class="review-part-card">
                        <div class="review-part-meta">
                            <div class="review-part-meta-left">
                                <span class="part-title-badge">${partLabel}</span>
                                <span class="marks-pill">${partMarks} Marks</span>
                                <span class="chapter-pill">Ch ${ch.num}: ${ch.name}</span>
                                ${qType ? `<span class="type-pill">${qType}</span>` : ''}
                            </div>
                        </div>

                        <div class="review-question-block">
                            <div class="block-label block-label-question">Question</div>
                            <div class="block-content">${questionBody}</div>
                        </div>

                        <div class="review-solution-block">
                            <div class="block-label block-label-solution">Model Solution &ndash; ${partLabel} (${partMarks} Marks)</div>
                            <div class="block-content">${solutionBody}</div>
                        </div>
                    </div>
                `;
            }).join('');

            return `
                <article class="review-card">
                    <div class="review-card-header">
                        <div class="review-card-title-group">
                            <h3>Question ${qNum}</h3>
                            ${isCompulsory
                                ? `<span class="compulsory-pill">Compulsory</span>`
                                : `<span class="choice-pill">Choice</span>`}
                        </div>
                        <span class="marks-pill">${groupTotalMarks} Marks</span>
                    </div>
                    <div class="review-parts-list">${partsHtml}</div>
                </article>
            `;
        }).join('');

        part2Html = `
            <section id="review-part2" class="review-section">
                <div class="review-section-header">
                    <h2>Part II &ndash; Descriptive Questions &amp; Solutions (${part2AttemptMarks} Marks to Attempt &bull; ${part2PoolMarks} Marks Total Paper)</h2>
                    <p>Each sub-question is followed directly by its step-by-step ICAI model solution.</p>
                </div>
                ${groupsHtml}
            </section>
        `;
    }

    // 6. Assemble Full Page
    reviewRoot.innerHTML = `
        <header class="review-header-card">
            <div class="review-header-top">
                <div>
                    <div class="review-eyebrow">SUBMITTED &bull; FULL QUESTION PAPER &amp; SOLUTIONS</div>
                    <h1>${examTitle}</h1>
                    ${examSubtitle ? `<div class="review-subtitle">${examSubtitle}</div>` : ''}
                    ${examDate ? `<div class="review-date">Paper Date: ${examDate} &bull; Maximum Marks: ${totalPaperAttemptMarks}</div>` : ''}
                    ${scopeTagsHtml}
                </div>
                <div class="review-actions-bar">
                    ${buildReviewActionButtonsHtml(actions)}
                </div>
            </div>

            <div class="review-jump-links">
                <a href="#review-weightage">Chapter Weightage</a>
                ${cases.length > 0 ? `<a href="#review-part1">Part I: MCQs (${part1TotalMarks}M)</a>` : ''}
                ${descGroups.length > 0 ? `<a href="#review-part2">Part II: Descriptive (${part2PoolMarks}M)</a>` : ''}
            </div>
        </header>

        <section class="review-score-grid">
            <div class="score-stat-card">
                <div class="score-stat-label">Part I (MCQ) Score</div>
                <div class="score-stat-value">${formatMarksLabel(scoredMcqMarks)} / ${part1TotalMarks} Marks</div>
                <div class="score-stat-sub">${correctMcqQs} of ${totalMcqQs} correct (${mcqAccuracyPct}%) &bull; ${attemptedMcqQs} attempted</div>
            </div>
            <div class="score-stat-card">
                <div class="score-stat-label">Part II (Descriptive)</div>
                <div class="score-stat-value">${part2AttemptMarks} Marks Required</div>
                <div class="score-stat-sub">${part2PoolMarks} Marks offered across ${descGroups.length} questions &bull; Self-evaluate below</div>
            </div>
            <div class="score-stat-card">
                <div class="score-stat-label">Chapters Covered</div>
                <div class="score-stat-value">${weightage.rows.length} ${weightage.rows.length === 1 ? 'Chapter' : 'Chapters'}</div>
                <div class="score-stat-sub">Total paper pool: ${formatMarksLabel(weightage.totalPaperMarks)} Marks (with choice)</div>
            </div>
        </section>

        <section id="review-weightage" class="weightage-card">
            <div class="weightage-header">
                <div>
                    <h2>Question Paper Chapter Weightage</h2>
                    <p>Marks allotted to each chapter across Part I (MCQs) and Part II (Descriptive, including choice questions).</p>
                </div>
                <span class="marks-pill">Total Paper: ${formatMarksLabel(weightage.totalPaperMarks)} Marks</span>
            </div>
            <div class="table-wrapper">
                <table class="weightage-table">
                    <thead>
                        <tr>
                            <th style="text-align:left;">Chapter</th>
                            <th>Part I (MCQ)</th>
                            <th>Part II (Desc)</th>
                            <th>Total Marks</th>
                            <th>Paper Share</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${weightageRowsHtml}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td style="text-align:left;"><strong>Total Question Paper Pool</strong></td>
                            <td class="col-num"><strong>${formatMarksLabel(weightage.totalMcqMarks)} M</strong></td>
                            <td class="col-num"><strong>${formatMarksLabel(weightage.totalDescMarks)} M</strong></td>
                            <td class="col-num"><strong>${formatMarksLabel(weightage.totalPaperMarks)} M</strong></td>
                            <td class="col-num"><strong>100%</strong></td>
                        </tr>
                    </tfoot>
                </table>
            </div>
            ${zeroChapHtml}
        </section>

        ${part1Html}
        ${part2Html}

        <footer class="review-footer-actions">
            ${buildReviewActionButtonsHtml(actions)}
        </footer>
    `;

    // Bind non-href button actions
    actions.forEach((act, idx) => {
        if (!act.href && typeof act.onClick === 'function') {
            reviewRoot.querySelectorAll(`[data-review-action="${idx}"]`).forEach(btn => {
                btn.addEventListener('click', act.onClick);
            });
        }
    });

    if (typeof renderMathInBook === 'function') {
        renderMathInBook(reviewRoot);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
}
