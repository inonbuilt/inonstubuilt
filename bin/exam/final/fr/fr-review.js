// ==========================================
// FR CHAPTER CATALOG, MATCHER & SHARED REVIEW ENGINE
// Covers all 17 ICAI CA Final Paper 1 (Financial Reporting) Chapters
// Aligned with May 2027 Study Material (Modules 1–5)
// ==========================================

const FR_CHAPTER_CATALOG = [
    // Module 1 (Ch 1 - 4)
    {
        num: 1,
        id: "introduction_to_ind_as",
        name: "Introduction to Indian Accounting Standards",
        module: "Module 1 • Basics",
        part: "Basics",
        indAs: [],
        weight: "2-4%",
        core: false,
        icaiWeight: 3,
        desc: "Ind AS roadmap, applicability thresholds, carve-ins/carve-outs vs IFRS, and Division II framework.",
        keywords: ["introduction to indian accounting standards", "ind as applicability", "roadmap", "carve-out", "carve-in", "convergence with ifrs"]
    },
    {
        num: 2,
        id: "conceptual_framework",
        name: "Conceptual Framework for Financial Reporting under Ind AS",
        module: "Module 1 • Basics",
        part: "Basics",
        indAs: [],
        weight: "2-4%",
        core: false,
        icaiWeight: 3,
        desc: "Qualitative characteristics, elements of financial statements, recognition, derecognition, and measurement bases.",
        keywords: ["conceptual framework", "qualitative characteristics", "faithful representation", "capital maintenance"]
    },
    {
        num: 3,
        id: "presentation_of_fs",
        name: "Ind AS on Presentation of Items in the Financial Statements",
        module: "Module 1 • Presentation",
        part: "Presentation",
        indAs: ["1", "34", "7"],
        weight: "6-10%",
        core: true,
        icaiWeight: 8,
        desc: "Ind AS 1 (Presentation of FS), Ind AS 34 (Interim Financial Reporting), and Ind AS 7 (Cash Flow Statement).",
        keywords: ["ind as 1", "ind as 34", "ind as 7", "presentation of financial statements", "interim financial reporting", "cash flow statement", "operating cycle", "classification of liabilities"]
    },
    {
        num: 4,
        id: "measurement_accounting_policies",
        name: "Ind AS on Measurement based on Accounting Policies",
        module: "Module 1 • Measurement",
        part: "Measurement",
        indAs: ["8", "10", "113"],
        weight: "5-8%",
        core: false,
        icaiWeight: 6,
        desc: "Ind AS 8 (Accounting Policies & Errors), Ind AS 10 (Events after Reporting Period), and Ind AS 113 (Fair Value Measurement).",
        keywords: ["ind as 8", "ind as 10", "ind as 113", "accounting policies", "events after the reporting period", "fair value measurement", "prior period error"]
    },

    // Module 2 (Ch 5)
    {
        num: 5,
        id: "assets_ind_as",
        name: "Ind AS on Assets of the Financial Statements",
        module: "Module 2 • Assets",
        part: "Assets",
        indAs: ["2", "16", "23", "36", "38", "40", "105", "116"],
        weight: "14-18%",
        core: true,
        icaiWeight: 16,
        desc: "Ind AS 2 (Inventories), 16 (PPE), 23 (Borrowing Costs), 36 (Impairment), 38 (Intangibles), 40 (Investment Property), 105 (Held for Sale), and 116 (Leases).",
        keywords: ["ind as 2", "ind as 16", "ind as 23", "ind as 36", "ind as 38", "ind as 40", "ind as 105", "ind as 116", "inventories", "property, plant and equipment", "borrowing costs", "impairment of assets", "intangible assets", "investment property", "held for sale", "leases", "right-of-use"]
    },

    // Module 3 (Ch 6 - 8)
    {
        num: 6,
        id: "liabilities_ind_as",
        name: "Ind AS on Liabilities of the Financial Statements",
        module: "Module 3 • Liabilities & Taxes",
        part: "Liabilities",
        indAs: ["19", "37"],
        weight: "6-10%",
        core: true,
        icaiWeight: 8,
        desc: "Ind AS 19 (Employee Benefits) and Ind AS 37 (Provisions, Contingent Liabilities and Contingent Assets).",
        keywords: ["ind as 19", "ind as 37", "employee benefits", "provisions", "contingent liabilities", "contingent assets", "defined benefit"]
    },
    {
        num: 7,
        id: "items_impacting_fs",
        name: "Ind AS on Items impacting the Financial Statements",
        module: "Module 3 • Liabilities & Taxes",
        part: "Taxes & Forex",
        indAs: ["12", "21"],
        weight: "6-10%",
        core: true,
        icaiWeight: 8,
        desc: "Ind AS 12 (Income Taxes & Deferred Tax) and Ind AS 21 (Effects of Changes in Foreign Exchange Rates).",
        keywords: ["ind as 12", "ind as 21", "income taxes", "deferred tax", "foreign exchange rates", "functional currency"]
    },
    {
        num: 8,
        id: "disclosures_ind_as",
        name: "Ind AS on Disclosures in the Financial Statements",
        module: "Module 3 • Liabilities & Taxes",
        part: "Disclosures",
        indAs: ["24", "33", "108"],
        weight: "5-8%",
        core: false,
        icaiWeight: 6,
        desc: "Ind AS 24 (Related Party Disclosures), Ind AS 33 (Earnings Per Share), and Ind AS 108 (Operating Segments).",
        keywords: ["ind as 24", "ind as 33", "ind as 108", "related party", "earnings per share", "diluted eps", "operating segments"]
    },

    // Module 4 (Ch 9 - 11)
    {
        num: 9,
        id: "ind_as_115",
        name: "Ind AS 115: Revenue from Contracts with Customers",
        module: "Module 4 • Revenue & FI",
        part: "Revenue",
        indAs: ["115"],
        weight: "10-14%",
        core: true,
        icaiWeight: 12,
        desc: "Five-step revenue model, contract modifications, variable consideration, principal vs agent, licences, and warranties.",
        keywords: ["ind as 115", "revenue from contracts", "performance obligation", "transaction price", "variable consideration", "contract asset", "contract liability"]
    },
    {
        num: 10,
        id: "other_ind_as",
        name: "Other Indian Accounting Standards",
        module: "Module 4 • Revenue & FI",
        part: "Other Ind AS",
        indAs: ["41", "20", "102"],
        weight: "5-8%",
        core: false,
        icaiWeight: 6,
        desc: "Ind AS 41 (Agriculture), Ind AS 20 (Government Grants), and Ind AS 102 (Share-based Payment).",
        keywords: ["ind as 41", "ind as 20", "ind as 102", "agriculture", "biological asset", "government grants", "share-based payment", "share based payment", "esop"]
    },
    {
        num: 11,
        id: "financial_instruments",
        name: "Accounting and Reporting of Financial Instruments",
        module: "Module 4 • Revenue & FI",
        part: "Financial Instruments",
        indAs: ["32", "107", "109"],
        weight: "12-16%",
        core: true,
        icaiWeight: 14,
        desc: "Ind AS 32 (Liability vs Equity), Ind AS 107 (Disclosures), and Ind AS 109 (Classification, ECL, Derivatives, Hedge Accounting).",
        keywords: ["ind as 32", "ind as 107", "ind as 109", "financial instruments", "compound financial instrument", "embedded derivative", "expected credit loss", "amortised cost", "fvtoci", "fvtpl", "hedge accounting"]
    },

    // Module 5 (Ch 12 - 17)
    {
        num: 12,
        id: "ind_as_103",
        name: "Ind AS 103: Business Combinations",
        module: "Module 5 • Group & Others",
        part: "Business Combinations",
        indAs: ["103"],
        weight: "8-12%",
        core: true,
        icaiWeight: 10,
        desc: "Acquisition method, goodwill/bargain purchase, NCI, contingent consideration, indemnification assets, and reverse acquisitions.",
        keywords: ["ind as 103", "business combination", "indemnification asset", "bargain purchase", "reverse acquisition", "common control"]
    },
    {
        num: 13,
        id: "consolidation_group_entities",
        name: "Consolidated and Separate Financial Statements of Group Entities",
        module: "Module 5 • Group & Others",
        part: "Consolidation",
        indAs: ["110", "111", "28", "27"],
        weight: "10-14%",
        core: true,
        icaiWeight: 12,
        desc: "Ind AS 110 (CFS), Ind AS 111 (Joint Arrangements), Ind AS 28 (Associates & JVs), and Ind AS 27 (Separate FS).",
        keywords: ["ind as 110", "ind as 111", "ind as 28", "ind as 27", "consolidated financial statements", "joint arrangement", "joint operation", "joint venture", "associate", "equity method", "separate financial statements"]
    },
    {
        num: 14,
        id: "ind_as_101",
        name: "Ind AS 101: First-time Adoption of Indian Accounting Standards",
        module: "Module 5 • Group & Others",
        part: "First-time Adoption",
        indAs: ["101"],
        weight: "4-6%",
        core: false,
        icaiWeight: 5,
        desc: "Opening Ind AS Balance Sheet, mandatory exceptions, optional exemptions, deemed cost, and transition reconciliations.",
        keywords: ["ind as 101", "first-time adoption", "first time adoption", "opening ind as balance sheet", "deemed cost"]
    },
    {
        num: 15,
        id: "analysis_of_fs",
        name: "Analysis of Financial Statements",
        module: "Module 5 • Group & Others",
        part: "Analysis & Ethics",
        indAs: [],
        weight: "3-5%",
        core: false,
        icaiWeight: 4,
        desc: "Financial statement analysis, ratio interpretation, Schedule III (Div II) presentation, and earnings quality.",
        keywords: ["analysis of financial statements", "financial analysis", "ratio analysis"]
    },
    {
        num: 16,
        id: "professional_ethical_duty",
        name: "Professional and Ethical Duty of a Chartered Accountant",
        module: "Module 5 • Group & Others",
        part: "Analysis & Ethics",
        indAs: [],
        weight: "4-6%",
        core: false,
        icaiWeight: 5,
        desc: "ICAI Code of Ethics principles, conflict of interest, pressure to breach accounting standards, and ethical dilemmas.",
        keywords: ["professional and ethical duty", "ethics in financial reporting", "code of ethics", "ethical"]
    },
    {
        num: 17,
        id: "accounting_and_technology",
        name: "Accounting and Technology",
        module: "Module 5 • Group & Others",
        part: "Analysis & Ethics",
        indAs: [],
        weight: "2-4%",
        core: false,
        icaiWeight: 3,
        desc: "ERP automation, cloud accounting, AI/analytics in financial reporting, XBRL, and digital reporting controls.",
        keywords: ["accounting and technology", "xbrl", "erp", "automation in accounting", "digital reporting"]
    }
];

// Known overlapping duplicates in local pffrmcq.js where FR_MTP* versions carry cleaner ₹ symbols
// and finer per-question chapter_name tags than ind_bs_3..ind_bs_8.
const KNOWN_FR_DUPLICATE_CASES = {
    "ind_bs_3": "FR_MTP25_I_CS1",
    "ind_bs_4": "FR_MTP25_I_CS2",
    "ind_bs_5": "FR_MTP25_I_CS3",
    "ind_bs_6": "FR_MTPAPR25_II_CS1",
    "ind_bs_7": "FR_MTPAPR25_II_CS2",
    "ind_bs_8": "FR_MTPAPR25_II_CS3"
};

function getFrBlockFingerprint(block) {
    if (!block) return "";
    const cleanCase = String(block.caseText || "")
        .replace(/<[^>]+>/g, "")
        .replace(/[^a-z0-9]/gi, "")
        .toLowerCase();
    const firstQ = (block.questions && block.questions[0] && block.questions[0].question) || "";
    const cleanQ0 = String(firstQ)
        .replace(/<[^>]+>/g, "")
        .replace(/[^a-z0-9]/gi, "")
        .toLowerCase()
        .slice(0, 80);
    // Include head + tail of caseText + first question so different cases with boilerplate intros never collide
    return `${cleanCase.slice(0, 80)}|${cleanCase.slice(-80)}|${cleanQ0}`;
}

function deduplicateFrMcqBlocks(rawBlocks) {
    if (!Array.isArray(rawBlocks) || rawBlocks.length === 0) return [];
    const presentIds = new Set(rawBlocks.map(b => b && b.case_id).filter(Boolean));

    // Prefer FR_MTP* entries first since they carry cleaner ₹ formatting and finer per-question tags
    const ordered = rawBlocks.slice().sort((a, b) => {
        const aPref = (a && String(a.case_id || "").startsWith("FR_MTP")) ? 0 : 1;
        const bPref = (b && String(b.case_id || "").startsWith("FR_MTP")) ? 0 : 1;
        return aPref - bPref;
    });

    const kept = [];
    const seenFingerprints = new Set();

    ordered.forEach(block => {
        if (!block || !Array.isArray(block.questions) || block.questions.length === 0) return;
        const replacementId = KNOWN_FR_DUPLICATE_CASES[block.case_id];
        if (replacementId && presentIds.has(replacementId)) {
            return;
        }
        const fp = getFrBlockFingerprint(block);
        if (fp && seenFingerprints.has(fp)) {
            return;
        }
        if (fp) seenFingerprints.add(fp);
        kept.push(block);
    });

    return kept;
}

function extractIndAsNumbers(rawVal) {
    const arr = Array.isArray(rawVal) ? rawVal : [rawVal];
    const nums = [];
    const seen = new Set();
    arr.forEach(entry => {
        const matches = String(entry || "").match(/\bInd\s*AS\s*(\d+)\b/gi) || [];
        matches.forEach(m => {
            const digits = m.match(/\d+/);
            if (digits && !seen.has(digits[0])) {
                seen.add(digits[0]);
                nums.push(digits[0]);
            }
        });
    });
    return nums;
}

const IND_AS_TO_CHAPTER = (() => {
    const lookup = {};
    FR_CHAPTER_CATALOG.forEach(ch => {
        (ch.indAs || []).forEach(num => {
            lookup[String(num)] = ch;
        });
    });
    return lookup;
})();

function matchFrChapterFromText(rawText) {
    if (!rawText) return null;
    const text = String(rawText).toLowerCase().trim();
    if (!text) return null;

    // 1. Exact canonical chapter name match
    for (let i = 0; i < FR_CHAPTER_CATALOG.length; i++) {
        if (text === FR_CHAPTER_CATALOG[i].name.toLowerCase()) {
            return FR_CHAPTER_CATALOG[i];
        }
    }

    // 2. Explicit Ind AS number extraction (first match wins as primary standard)
    const indAsNums = extractIndAsNumbers(text);
    for (let i = 0; i < indAsNums.length; i++) {
        if (IND_AS_TO_CHAPTER[indAsNums[i]]) {
            return IND_AS_TO_CHAPTER[indAsNums[i]];
        }
    }

    // 3. Keyword array fallback
    for (let i = 0; i < FR_CHAPTER_CATALOG.length; i++) {
        const ch = FR_CHAPTER_CATALOG[i];
        if (ch.keywords.some(k => text.indexOf(k) !== -1)) {
            return ch;
        }
    }

    return null;
}

function getAllMatchingFrChapters(item) {
    if (!item) return [];
    const found = [];
    const seen = new Set();

    const addCh = (ch) => {
        if (ch && !seen.has(ch.id)) {
            seen.add(ch.id);
            found.push(ch);
        }
    };

    const labels = []
        .concat(Array.isArray(item.chapter_name) ? item.chapter_name : (item.chapter_name ? [item.chapter_name] : []))
        .concat(Array.isArray(item.case_chapter) ? item.case_chapter : (item.case_chapter ? [item.case_chapter] : []))
        .concat(item.chapter ? [item.chapter] : []);

    labels.forEach(lbl => {
        const nums = extractIndAsNumbers(lbl);
        if (nums.length > 0) {
            nums.forEach(n => addCh(IND_AS_TO_CHAPTER[n]));
        } else {
            addCh(matchFrChapterFromText(lbl));
        }
    });

    return found;
}

function questionMatchesSelectedFrChapters(q, selectedIds, blockFallback = null) {
    if (!selectedIds || selectedIds.size === 0) return true;
    const qMatches = getAllMatchingFrChapters(q);
    if (qMatches.length > 0) {
        return qMatches.some(ch => selectedIds.has(ch.id));
    }
    if (blockFallback) {
        const bMatches = getAllMatchingFrChapters(blockFallback);
        if (bMatches.length > 0) {
            return bMatches.some(ch => selectedIds.has(ch.id));
        }
    }
    return false;
}

function itemMatchesFrChapter(item, chapDef) {
    if (!item || !chapDef) return false;
    const matches = getAllMatchingFrChapters(item);
    return matches.some(ch => ch.id === chapDef.id);
}

function resolveFrChapterInfo(item, fixedChapterDef, preferredIds = null) {
    if (!item) {
        if (fixedChapterDef) {
            return FR_CHAPTER_CATALOG.find(c => c.id === fixedChapterDef.id || c.name === fixedChapterDef.name) || FR_CHAPTER_CATALOG[0];
        }
        return FR_CHAPTER_CATALOG[0];
    }

    // If a question maps to multiple Ind AS chapters and the user selected a subset,
    // credit the first chapter that is actually inside the user's selected scope.
    if (preferredIds && preferredIds.size > 0) {
        const allHits = getAllMatchingFrChapters(item);
        const scopedHit = allHits.find(ch => preferredIds.has(ch.id));
        if (scopedHit) return scopedHit;
    }

    const explicitLabels = [];
    if (item.chapter_name) {
        if (Array.isArray(item.chapter_name)) {
            item.chapter_name.forEach(cn => explicitLabels.push(String(cn)));
        } else {
            const chStr = String(item.chapter_name);
            const primary = chStr.split(/[,/]/)[0].trim();
            if (primary) explicitLabels.push(primary);
            explicitLabels.push(chStr);
        }
    }
    if (Array.isArray(item.case_chapter) && item.case_chapter.length > 0) {
        explicitLabels.push(String(item.case_chapter[0]));
        explicitLabels.push(item.case_chapter.join(" "));
    } else if (item.case_chapter) {
        explicitLabels.push(String(item.case_chapter));
    }
    if (item.chapter) {
        explicitLabels.push(String(item.chapter));
    }

    for (let i = 0; i < explicitLabels.length; i++) {
        const hit = matchFrChapterFromText(explicitLabels[i]);
        if (hit) return hit;
    }

    const bodySample = (item.question_html || item.caseText || item.question || "").replace(/<[^>]+>/g, " ").slice(0, 450);
    const bodyHit = matchFrChapterFromText(bodySample);
    if (bodyHit) return bodyHit;

    if (fixedChapterDef) {
        const fixedHit = FR_CHAPTER_CATALOG.find(c => c.id === fixedChapterDef.id || c.name === fixedChapterDef.name);
        if (fixedHit) return fixedHit;
    }

    return FR_CHAPTER_CATALOG[0];
}

function getFrChapterMcqStats(rawBlocks) {
    const cleanBlocks = deduplicateFrMcqBlocks(rawBlocks);
    const stats = {};
    FR_CHAPTER_CATALOG.forEach(ch => {
        stats[ch.id] = { mcqCount: 0, scenarioCount: 0 };
    });

    cleanBlocks.forEach(block => {
        const matchedThisBlock = new Set();
        (block.questions || []).forEach(q => {
            const qMatches = getAllMatchingFrChapters(q);
            const hits = qMatches.length > 0 ? qMatches : getAllMatchingFrChapters(block);
            hits.forEach(ch => {
                stats[ch.id].mcqCount++;
                matchedThisBlock.add(ch.id);
            });
        });
        matchedThisBlock.forEach(chId => {
            stats[chId].scenarioCount++;
        });
    });

    return {
        stats: stats,
        uniqueScenarios: cleanBlocks.length,
        uniqueMcqs: cleanBlocks.reduce((sum, b) => sum + (b.questions || []).length, 0)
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

function computeFrPaperWeightage({ selectedMCQs, selectedDescriptive, part1TotalMarks, fixedChapterDef, activeChapters = null, isMcqOnly = false }) {
    const map = {};
    FR_CHAPTER_CATALOG.forEach(ch => {
        map[ch.num] = {
            num: ch.num,
            id: ch.id,
            name: ch.name,
            part: ch.part,
            mcqMarks: 0,
            descMarks: 0,
            totalMarks: 0,
            refs: []
        };
    });

    const preferredIds = Array.isArray(activeChapters) && activeChapters.length > 0
        ? new Set(activeChapters.map(c => c.id))
        : null;

    const cases = Array.isArray(selectedMCQs) ? selectedMCQs : [];
    const caseCount = cases.length;
    const totalMcqQs = cases.reduce((sum, b) => sum + (Array.isArray(b.questions) ? b.questions.length : 0), 0);
    const perCaseMarks = caseCount > 0 ? (part1TotalMarks / caseCount) : 0;
    const uniformPerQMarks = totalMcqQs > 0 ? (part1TotalMarks / totalMcqQs) : 1;

    let runningMcqNum = 0;
    let scenarioNum = 0;
    cases.forEach((block, bIdx) => {
        const qs = Array.isArray(block.questions) ? block.questions : [];
        const caseFallbackCh = resolveFrChapterInfo(block, fixedChapterDef, preferredIds);
        const hasCaseText = !block.isStandalone && block.caseText && String(block.caseText).trim() !== "";
        if (hasCaseText) scenarioNum++;

        if (qs.length === 0) {
            const entry = map[caseFallbackCh.num];
            entry.mcqMarks += perCaseMarks;
            entry.refs.push(`CS ${bIdx + 1}`);
            return;
        }

        const defaultPerQMarks = isMcqOnly ? uniformPerQMarks : (perCaseMarks / qs.length);
        const refTagsByCh = {};

        qs.forEach(q => {
            runningMcqNum++;
            const perQMarks = (isMcqOnly && q.marks != null) ? Number(q.marks) : defaultPerQMarks;
            const qCh = (q.chapter_name || q.chapter)
                ? resolveFrChapterInfo(q, fixedChapterDef, preferredIds)
                : caseFallbackCh;
            map[qCh.num].mcqMarks += perQMarks;
            if (!refTagsByCh[qCh.num]) refTagsByCh[qCh.num] = [];
            refTagsByCh[qCh.num].push(isMcqOnly ? `Q${runningMcqNum}` : `CS ${hasCaseText ? scenarioNum : (bIdx + 1)}`);
        });

        Object.keys(refTagsByCh).forEach(chNum => {
            const uniq = Array.from(new Set(refTagsByCh[chNum]));
            map[chNum].refs.push(...uniq);
        });
    });

    const groups = Array.isArray(selectedDescriptive) ? selectedDescriptive : [];
    groups.forEach((group, gIdx) => {
        const qNum = group.placement || (gIdx + 1);
        const parts = Array.isArray(group.parts) ? group.parts : [];
        parts.forEach((part, pIdx) => {
            const marks = Number(part.assignedMarks || part.marks || 0);
            const ch = resolveFrChapterInfo(part, fixedChapterDef, preferredIds);
            const partLabel = parts.length > 1 ? `Q${qNum}(${String.fromCharCode(97 + pIdx)})` : `Q${qNum}`;
            map[ch.num].descMarks += marks;
            map[ch.num].refs.push(partLabel);
        });
    });

    let totalMcqMarks = 0;
    let totalDescMarks = 0;
    const coveredRows = [];
    const zeroChapters = [];

    FR_CHAPTER_CATALOG.forEach(ch => {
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

function formatFrRichExamHtml(html) {
    if (!html || typeof html !== "string") return "";
    const sanitized = (typeof sanitizeInsertedMathHtml === "function")
        ? sanitizeInsertedMathHtml(html)
        : html;

    const temp = document.createElement("div");
    temp.innerHTML = sanitized;

    const tables = Array.from(temp.querySelectorAll("table"));
    tables.forEach(table => {
        if (typeof formatTableForDisplay === "function") {
            formatTableForDisplay(table);
        }
        if (!table.parentElement || !table.parentElement.classList.contains("table-wrapper")) {
            const wrapper = document.createElement("div");
            wrapper.className = "table-wrapper";
            table.parentNode.insertBefore(wrapper, table);
            wrapper.appendChild(table);
        }
    });

    return temp.innerHTML;
}

function buildFrReviewActionButtonsHtml(actions) {
    if (!Array.isArray(actions) || actions.length === 0) return "";
    return actions.map((act, idx) => {
        const cls = act.variant === "secondary" ? "review-btn review-btn-secondary"
            : act.variant === "outline" ? "review-btn review-btn-outline"
            : "review-btn review-btn-primary";
        if (act.href) {
            return `<button type="button" class="${cls}" onclick="window.location.href='${act.href}'">${act.label}</button>`;
        }
        return `<button type="button" class="${cls}" data-review-action="${idx}">${act.label}</button>`;
    }).join("");
}

function renderFrReviewMode(config) {
    const {
        examTitle = "CA Final FR — Question Paper & Solutions",
        examSubtitle = "",
        examDate = "",
        totalPaperAttemptMarks = 30,
        part1TotalMarks = 30,
        part2AttemptMarks = 0,
        part2PoolMarks = 0,
        selectedMCQs = [],
        selectedDescriptive = [],
        userAnswersMap = {},
        fixedChapterDef = null,
        activeChapters = null,
        isMcqOnly = true,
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

    const preferredIds = Array.isArray(activeChapters) && activeChapters.length > 0
        ? new Set(activeChapters.map(c => c.id))
        : null;

    let totalMcqQs = 0;
    let attemptedMcqQs = 0;
    let correctMcqQs = 0;
    let scoredMcqMarks = 0;
    const cases = Array.isArray(selectedMCQs) ? selectedMCQs : [];
    const perCaseMarks = cases.length > 0 ? (part1TotalMarks / cases.length) : 0;
    const allMcqCount = cases.reduce((sum, b) => sum + (Array.isArray(b.questions) ? b.questions.length : 0), 0);
    const uniformMcqMarks = allMcqCount > 0 ? (part1TotalMarks / allMcqCount) : 1;

    cases.forEach(block => {
        const qs = Array.isArray(block.questions) ? block.questions : [];
        const defaultPerQMarks = isMcqOnly ? uniformMcqMarks : (qs.length > 0 ? (perCaseMarks / qs.length) : 0);
        qs.forEach(q => {
            const perQMarks = (isMcqOnly && q.marks != null) ? Number(q.marks) : defaultPerQMarks;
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

    const weightage = computeFrPaperWeightage({
        selectedMCQs,
        selectedDescriptive,
        part1TotalMarks,
        fixedChapterDef,
        activeChapters,
        isMcqOnly
    });

    const scopeTagsHtml = Array.isArray(activeChapters) && activeChapters.length > 0
        ? `<div class="review-scope-tags">${activeChapters.map(c => `<span class="chapter-pill">Ch ${c.num}: ${c.name}</span>`).join("")}</div>`
        : "";

    const weightageRowsHtml = weightage.rows.map(row => {
        const mcqText = row.mcqMarks > 0 ? `${formatMarksLabel(row.mcqMarks)} M` : "&ndash;";
        const descText = row.descMarks > 0 ? `${formatMarksLabel(row.descMarks)} M` : "&ndash;";
        const refsText = row.refs.length > 0 ? row.refs.join(", ") : "";
        return `
            <tr>
                <td class="col-chap">
                    <div class="chap-name-cell">
                        <span class="chap-num-badge">Ch ${row.num}</span>
                        <div>
                            <div class="chap-title-text">${row.name}</div>
                            ${refsText ? `<div class="chap-refs-text">${refsText}</div>` : ""}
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
    }).join("");

    const activeChapterIds = preferredIds;
    const filteredZeroChapters = activeChapterIds
        ? weightage.zeroChapters.filter(c => activeChapterIds.has(c.id))
        : weightage.zeroChapters;

    const zeroChapHtml = (!fixedChapterDef && filteredZeroChapters.length > 0)
        ? `<div class="zero-chap-note"><strong>Not asked in this paper (0 Marks):</strong> ${filteredZeroChapters.map(c => `Ch ${c.num} ${c.name}`).join(" &bull; ")}</div>`
        : "";

    let part1Html = "";
    if (cases.length > 0) {
        let runningMcqIdx = 0;
        let scenarioCounter = 0;
        const scenariosHtml = cases.map((block, bIdx) => {
            const caseCh = resolveFrChapterInfo(block, fixedChapterDef, preferredIds);
            const qs = Array.isArray(block.questions) ? block.questions : [];
            const defaultPerQMarks = isMcqOnly ? uniformMcqMarks : (qs.length > 0 ? (perCaseMarks / qs.length) : 0);
            const caseTotalMarks = isMcqOnly
                ? qs.reduce((sum, q) => sum + (q.marks != null ? Number(q.marks) : defaultPerQMarks), 0)
                : perCaseMarks;
            const hasCaseText = !block.isStandalone && block.caseText && String(block.caseText).trim() !== "";
            if (hasCaseText) scenarioCounter++;

            const caseBodyHtml = hasCaseText
                ? formatFrRichExamHtml((typeof prepareCaseStudyHtml === "function") ? prepareCaseStudyHtml(block.caseText) : block.caseText)
                : "";

            const caseLabelList = Array.isArray(block.case_chapter)
                ? block.case_chapter.join(" &bull; ")
                : (block.case_chapter || `Ch ${caseCh.num}: ${caseCh.name}`);

            const questionsHtml = qs.map((q, qIdx) => {
                runningMcqIdx++;
                const perQMarks = (isMcqOnly && q.marks != null) ? Number(q.marks) : defaultPerQMarks;
                const displayQNum = isMcqOnly ? runningMcqIdx : (qIdx + 1);
                const qCh = (q.chapter_name || q.chapter) ? resolveFrChapterInfo(q, fixedChapterDef, preferredIds) : caseCh;
                const qRawStd = Array.isArray(q.chapter_name) ? q.chapter_name.join(", ") : (q.chapter_name || "");
                const userIdx = userAnswersMap[q.question_id];

                let statusBadge = `<span class="status-pill status-unattempted">Not Attempted</span>`;
                if (userIdx !== undefined && userIdx !== null) {
                    statusBadge = (userIdx === q.answer)
                        ? `<span class="status-pill status-correct">&#10003; Correct (+${formatMarksLabel(perQMarks)} M)</span>`
                        : `<span class="status-pill status-wrong">&#10007; Incorrect</span>`;
                }

                const qTextHtml = (typeof formatQuestionText === "function")
                    ? formatQuestionText(q.question)
                    : q.question;

                const optionsHtml = (q.options || []).map((opt, optIdx) => {
                    const isCorrect = optIdx === q.answer;
                    const isSelected = userIdx === optIdx;
                    let cls = "review-mcq-option";
                    let tag = "";

                    if (isCorrect) {
                        cls += " is-correct";
                        tag = isSelected
                            ? `<span class="opt-tag opt-tag-correct">&#10003; Your Answer (Correct)</span>`
                            : `<span class="opt-tag opt-tag-correct">&#10003; Correct Answer</span>`;
                    } else if (isSelected) {
                        cls += " is-wrong";
                        tag = `<span class="opt-tag opt-tag-wrong">&#10007; Your Selection</span>`;
                    }

                    const optContent = (typeof sanitizeInsertedMathHtml === "function") ? sanitizeInsertedMathHtml(opt) : opt;
                    const letter = String.fromCharCode(65 + optIdx);
                    return `
                        <div class="${cls}">
                            <span class="opt-letter">${letter}.</span>
                            <span class="opt-body">${optContent}</span>
                            ${tag}
                        </div>
                    `;
                }).join("");

                const correctLetter = String.fromCharCode(65 + q.answer);
                const correctOptText = q.options && q.options[q.answer]
                    ? ((typeof sanitizeInsertedMathHtml === "function") ? sanitizeInsertedMathHtml(q.options[q.answer]) : q.options[q.answer])
                    : "";
                const explHtml = q.explanation
                    ? `<div class="mcq-explanation"><strong>Explanation:</strong> ${(typeof formatExplanationHtml === "function") ? formatExplanationHtml(q.explanation) : q.explanation}</div>`
                    : "";

                return `
                    <div class="review-mcq-item">
                        <div class="review-mcq-top">
                            <div class="review-mcq-meta">
                                <span class="q-badge">Q${displayQNum}</span>
                                <span class="marks-pill">${formatMarksLabel(perQMarks)} ${perQMarks === 1 ? "Mark" : "Marks"}</span>
                                <span class="chapter-pill">Ch ${qCh.num}${qRawStd ? ` &bull; ${qRawStd}` : `: ${qCh.name}`}</span>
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
            }).join("");

            if (!hasCaseText) {
                return `
                    <article class="review-card">
                        <div class="review-mcq-list">${questionsHtml}</div>
                    </article>
                `;
            }

            return `
                <article class="review-card">
                    <div class="review-card-header">
                        <div class="review-card-title-group">
                            <h3>Case Scenario ${scenarioCounter || (bIdx + 1)}</h3>
                            <span class="chapter-pill">${caseLabelList}</span>
                        </div>
                        <span class="marks-pill">${formatMarksLabel(caseTotalMarks)} Marks</span>
                    </div>
                    <div class="review-case-body">${caseBodyHtml}</div>
                    <div class="review-mcq-list">${questionsHtml}</div>
                </article>
            `;
        }).join("");

        part1Html = `
            <section id="review-part1" class="review-section">
                <div class="review-section-header">
                    <h2>Part I &ndash; Multiple Choice Questions (${formatMarksLabel(part1TotalMarks)} Marks)</h2>
                    <p>Ind AS case scenarios, questions, your selections, and verified answer key.</p>
                </div>
                ${scenariosHtml}
            </section>
        `;
    }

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
                <div class="review-actions-bar">
                    ${buildFrReviewActionButtonsHtml(actions)}
                </div>
            </div>

            <div class="review-jump-links">
                <a href="#review-weightage">Chapter Weightage</a>
                ${cases.length > 0 ? `<a href="#review-part1">MCQs (${totalMcqQs}Q &bull; ${formatMarksLabel(part1TotalMarks)}M)</a>` : ""}
            </div>
        </header>

        <section class="review-score-grid">
            <div class="score-stat-card">
                <div class="score-stat-label">MCQ Score</div>
                <div class="score-stat-value">${formatMarksLabel(scoredMcqMarks)} / ${formatMarksLabel(part1TotalMarks)} Marks</div>
                <div class="score-stat-sub">${correctMcqQs} of ${totalMcqQs} correct (${mcqAccuracyPct}%) &bull; ${attemptedMcqQs} attempted</div>
            </div>
            <div class="score-stat-card">
                <div class="score-stat-label">Questions Attempted</div>
                <div class="score-stat-value">${attemptedMcqQs} / ${totalMcqQs}</div>
                <div class="score-stat-sub">${totalMcqQs - attemptedMcqQs} unattempted &bull; Case Scenario MCQ Exam</div>
            </div>
            <div class="score-stat-card">
                <div class="score-stat-label">Chapters Covered</div>
                <div class="score-stat-value">${weightage.rows.length} ${weightage.rows.length === 1 ? "Chapter" : "Chapters"}</div>
                <div class="score-stat-sub">Total paper pool: ${formatMarksLabel(weightage.totalPaperMarks)} Marks</div>
            </div>
        </section>

        <section id="review-weightage" class="weightage-card">
            <div class="weightage-header">
                <div>
                    <h2>Question Paper Chapter Weightage</h2>
                    <p>Marks allotted to each selected FR chapter across the generated MCQ paper.</p>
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

        <footer class="review-footer-actions">
            ${buildFrReviewActionButtonsHtml(actions)}
        </footer>
    `;

    actions.forEach((act, idx) => {
        if (!act.href && typeof act.onClick === "function") {
            reviewRoot.querySelectorAll(`[data-review-action="${idx}"]`).forEach(btn => {
                btn.addEventListener("click", act.onClick);
            });
        }
    });

    if (typeof renderMathInBook === "function") {
        renderMathInBook(reviewRoot);
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
}
