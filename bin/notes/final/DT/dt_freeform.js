/* ==========================================================================
   Calcium Notes — CA Final Direct Tax Quick Notes: Apple Freeform Big-Chart Engine
   ========================================================================== */
(function () {
    'use strict';

    var DT_QUICK_CHAPTERS = [
        { file: 'basic_concepts_quick.html', title: 'Ch 01: Basic Concepts & Tax Rates' },
        { file: 'exempt_income_quick.html', title: 'Ch 02: Exempt Income & Agri' },
        { file: 'pgbp_quick.html', title: 'Ch 03: PGBP' },
        { file: 'capital_gains_quick.html', title: 'Ch 04: Capital Gains' },
        { file: 'other_sources_quick.html', title: 'Ch 05: Other Sources & Gifts' },
        { file: 'clubbing_quick.html', title: 'Ch 06: Clubbing of Income' },
        { file: 'losses_aggregation_quick.html', title: 'Ch 07: Set-Off & Carry Forward' },
        { file: 'deductions_via_quick.html', title: 'Ch 08: Chapter VI-A Deductions' },
        { file: 'assessment_entities_quick.html', title: 'Ch 09: MAT, AMT & Entities' },
        { file: 'trusts_special_entities_quick.html', title: 'Ch 10: Trusts & Special Entities' },
        { file: 'tax_planning_gaar_quick.html', title: 'Ch 11: Tax Planning & GAAR' },
        { file: 'digital_transactions_vda_quick.html', title: 'Ch 12: VDA & Digital Tax' },
        { file: 'tds_tcs_recovery_quick.html', title: 'Ch 13: TDS, TCS & Advance Tax' },
        { file: 'it_authorities_search_seizure_quick.html', title: 'Ch 14: Search, Seizure & Survey' },
        { file: 'assessment_procedure_quick.html', title: 'Ch 15: Return & Reassessment' },
        { file: 'appeals_revision_quick.html', title: 'Ch 16: Appeals & Revision' },
        { file: 'dispute_resolution_quick.html', title: 'Ch 17: Dispute Resolution (DRC)' },
        { file: 'miscellaneous_provisions_quick.html', title: 'Ch 18: Cash Rules & Misc' },
        { file: 'unethical_tax_practices_quick.html', title: 'Ch 19: Penalties & Prosecution' },
        { file: 'tax_audit_quick.html', title: 'Ch 20: Tax Audit (44AB & 3CD)' },
        { file: 'non_resident_taxation_quick.html', title: 'Ch 21: Non-Resident Taxation' },
        { file: 'double_taxation_relief_quick.html', title: 'Ch 22: Double Taxation & FTC' },
        { file: 'advance_rulings_quick.html', title: 'Ch 23: Board for Advance Rulings' },
        { file: 'transfer_pricing_quick.html', title: 'Ch 24: Transfer Pricing' },
        { file: 'beps_quick.html', title: 'Ch 25: BEPS & MLI' },
        { file: 'tax_treaties_interpretation_quick.html', title: 'Ch 26: Tax Treaty Interpretation' },
        { file: 'model_tax_conventions_quick.html', title: 'Ch 27: Model Tax Conventions' },
        { file: 'latest_developments_international_tax_quick.html', title: 'Ch 28: Pillar 1 & Pillar 2 GloBE' }
    ];

    function getCurrentFileName() {
        var p = (window.location.pathname || '').split('/').pop() || 'basic_concepts_quick.html';
        return p.split('?')[0].split('#')[0];
    }

    var CUR_FILE = getCurrentFileName();
    var SLUG = CUR_FILE.replace(/[^a-z0-9_]/gi, '_');
    var STORAGE_KEY = 'calcium_dt_ff_' + SLUG + '_v1';
    var SIG_KEY = 'calcium_dt_ff_signatures_v1';

    var state = {
        tool: 'pan',
        color: '#111111',
        stickyColor: '#fef08a',
        strokeWidth: 3,
        opacity: 1,
        zoom: 0.72,
        panX: 40,
        panY: 20,
        bgMode: 'dot',
        showConnectors: true,
        nodesUnlocked: true,
        snapGrid: false,
        showMinimap: true,
        sidebarOpen: false,
        sidebarTab: 'branches',
        ribbonTab: 'home',
        navPinned: true,
        navCollapsed: false,
        navFloating: false,
        navRect: null,
        items: [],
        widgets: [],
        nodePos: {},
        undoStack: [],
        redoStack: [],
        worldW: 4000,
        worldH: 3400
    };

    var isPanning = false;
    var spaceHeld = false;
    var panStart = { x: 0, y: 0, ox: 0, oy: 0 };
    var drawingStroke = null;
    var drawingEl = null;
    var drawStartedAt = 0;
    var selectedItemId = null;
    var isErasing = false;
    var eraserUndoPushed = false;
    var activePointers = new Map();
    var pinchState = null;
    var justPinchedUntil = 0;
    var activeNodeDragCancel = null;
    var lastTapInfo = null;
    var searchMatches = [];
    var searchIdx = 0;
    var sigPadDrawing = false;
    var sigPadEmpty = true;

    function uid() { return 'dtff_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7); }
    function snapVal(v) { return state.snapGrid ? Math.round(v / 20) * 20 : Math.round(v); }
    function escHtml(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

    function injectStudioShell(nodes) {
        var chIdx = -1;
        for (var i = 0; i < DT_QUICK_CHAPTERS.length; i++) {
            if (DT_QUICK_CHAPTERS[i].file === CUR_FILE) { chIdx = i; break; }
        }
        var prevChap = chIdx > 0 ? DT_QUICK_CHAPTERS[chIdx - 1] : null;
        var nextChap = (chIdx >= 0 && chIdx < DT_QUICK_CHAPTERS.length - 1) ? DT_QUICK_CHAPTERS[chIdx + 1] : null;

        var branchOpts = '<option value="root">Root Hub (Chapter Overview)</option>' +
            nodes.map(function (n, idx) {
                var t = (n.dataset.title || ('Branch ' + (idx + 1)));
                if (t.length > 44) t = t.slice(0, 41) + '...';
                return '<option value="' + escHtml(n.id) + '">' + (idx + 1) + '. ' + escHtml(t) + '</option>';
            }).join('');

        var shell = document.createElement('div');
        shell.id = 'ffStudioChrome';
        shell.innerHTML =
            '<div class="book-toolbar" id="pvToolbar">' +
                '<div class="pv-nav-grip-bar" id="pvNavDragHandle" title="Drag to move toolbar \u2022 Double-click to dock to top">' +
                    '<div style="display:flex; align-items:center; gap:6px; font-weight:600;">' +
                        '<span style="letter-spacing:1px; color:#64748b;">&#8942;&#8942;</span>' +
                        '<span>DT Freeform Quick Chart &amp; Flowchart Studio</span>' +
                    '</div>' +
                    '<div style="display:flex; align-items:center; gap:4px;" onpointerdown="event.stopPropagation()">' +
                        '<button type="button" class="pv-btn pill active" id="btnNavPin" style="height:22px; font-size:11px; padding:0 7px;" onclick="FreeformApp.toggleNavPin()">&#128204; Pinned</button>' +
                        '<button type="button" class="pv-btn pv-nav-preset-btn" style="height:22px; font-size:11px; padding:0 6px;" onclick="FreeformApp.setNavPreset(\'compact\')">Compact</button>' +
                        '<button type="button" class="pv-btn pv-nav-preset-btn" style="height:22px; font-size:11px; padding:0 6px;" onclick="FreeformApp.setNavPreset(\'wide\')">Wide</button>' +
                        '<button type="button" class="pv-btn" id="btnNavDock" style="height:22px; font-size:11px; padding:0 6px; display:none;" onclick="FreeformApp.resetNavPosition()">&#8679; Dock Top</button>' +
                        '<button type="button" class="pv-btn" id="btnNavCollapse" style="height:22px; min-width:22px; font-size:11px; padding:0 6px;" onclick="FreeformApp.toggleNavCollapse()">&#9652;</button>' +
                    '</div>' +
                '</div>' +

                '<div class="pv-ribbon-tabs-bar">' +
                    '<div class="pv-ribbon-tabs" role="tablist">' +
                        '<button type="button" class="pv-ribbon-tab active" data-ribbon-tab="home" onclick="FreeformApp.setRibbonTab(\'home\')">Home</button>' +
                        '<button type="button" class="pv-ribbon-tab" data-ribbon-tab="draw" onclick="FreeformApp.setRibbonTab(\'draw\')">Draw</button>' +
                        '<button type="button" class="pv-ribbon-tab" data-ribbon-tab="insert" onclick="FreeformApp.setRibbonTab(\'insert\')">Insert (Freeform)</button>' +
                        '<button type="button" class="pv-ribbon-tab" data-ribbon-tab="view" onclick="FreeformApp.setRibbonTab(\'view\')">View &amp; Board</button>' +
                    '</div>' +
                    '<div class="pv-ribbon-nav-links" style="display:flex; align-items:center; gap:7px; padding-bottom:4px; flex-wrap:wrap;">' +
                        (prevChap ? '<a href="' + prevChap.file + '" class="site-nav-link">&larr; ' + prevChap.title + '</a>' : '') +
                        (nextChap ? '<a href="' + nextChap.file + '" class="site-nav-link">' + nextChap.title + ' &rarr;</a>' : '') +
                        '<span id="pvSaveStatus" style="font-size:11px; font-weight:700; color:#15803d; background:#dcfce7; border:1px solid #bbf7d0; border-radius:999px; padding:2px 8px;">&#10003; Saved locally</span>' +
                    '</div>' +
                '</div>' +

                '<div class="pv-toolbar-body">' +
                    '<div class="pv-ribbon-panel active" data-ribbon-panel="home">' +
                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<button type="button" class="pv-btn pill" id="btnSidebarToggle" onclick="FreeformApp.toggleSidebar()">&#128506; Map</button>' +
                                '<button type="button" class="pv-btn pill" onclick="FreeformApp.fitChart()" title="Fit Entire Chapter Chart in Screen">&#9974; Fit Chart</button>' +
                                '<button type="button" class="pv-btn" onclick="FreeformApp.focusNode(\'root\')">Root</button>' +
                                '<select id="ffBranchSelect" onchange="FreeformApp.focusNode(this.value)" style="border:1px solid #cbd5e1; border-radius:6px; height:27px; font-size:12px; font-weight:600; max-width:190px; background:#fff; color:#0f172a; padding:0 6px;">' + branchOpts + '</select>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Chart Navigation</div>' +
                        '</div>' +

                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn active" data-tool="pan" onclick="FreeformApp.setTool(\'pan\')" title="Pan Board (Space+Drag)">&#9995; Pan</button>' +
                                    '<button type="button" class="pv-btn" data-tool="read" onclick="FreeformApp.setTool(\'read\')">Read</button>' +
                                    '<button type="button" class="pv-btn" data-tool="select" onclick="FreeformApp.setTool(\'select\')">Select</button>' +
                                    '<button type="button" class="pv-btn" data-tool="pencil" onclick="FreeformApp.setTool(\'pencil\')">Pencil</button>' +
                                    '<button type="button" class="pv-btn" data-tool="pen" onclick="FreeformApp.setTool(\'pen\')">Pen</button>' +
                                    '<button type="button" class="pv-btn" data-tool="highlighter" onclick="FreeformApp.setTool(\'highlighter\')">Marker</button>' +
                                    '<button type="button" class="pv-btn" data-tool="eraser" onclick="FreeformApp.setTool(\'eraser\')">Eraser</button>' +
                                '</div>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Board &amp; Ink Tools</div>' +
                        '</div>' +

                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<button type="button" class="pv-color-swatch active" data-color="#111111" style="background:#111111;"></button>' +
                                '<button type="button" class="pv-color-swatch" data-color="#1d4ed8" style="background:#1d4ed8;"></button>' +
                                '<button type="button" class="pv-color-swatch" data-color="#dc2626" style="background:#dc2626;"></button>' +
                                '<button type="button" class="pv-color-swatch" data-color="#059669" style="background:#059669;"></button>' +
                                '<button type="button" class="pv-color-swatch" data-color="#d97706" style="background:#d97706;"></button>' +
                                '<button type="button" class="pv-color-swatch" data-color="#7c3aed" style="background:#7c3aed;"></button>' +
                                '<button type="button" class="pv-color-swatch" data-color="#fde047" style="background:#fde047;"></button>' +
                                '<input type="color" class="pv-color-custom" id="ffColorPicker" value="#1d4ed8">' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn" id="btnUndo" onclick="FreeformApp.undo()" disabled>&#8630;</button>' +
                                    '<button type="button" class="pv-btn" id="btnRedo" onclick="FreeformApp.redo()" disabled>&#8631;</button>' +
                                '</div>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Color &amp; History</div>' +
                        '</div>' +

                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn" onclick="FreeformApp.stepZoom(-0.14)">&#8722;</button>' +
                                    '<span class="pv-zoom-label" id="ffZoomLabel" onclick="FreeformApp.setZoom(1)">72%</span>' +
                                    '<button type="button" class="pv-btn" onclick="FreeformApp.stepZoom(0.14)">+</button>' +
                                '</div>' +
                                '<button type="button" class="pv-btn pill" id="btnSearchToggle" onclick="FreeformApp.toggleSearch()">Find</button>' +
                                '<button type="button" class="pv-btn pill" id="btnLoupeToggle" onclick="FreeformApp.toggleMagnifier()">&#128269; Loupe</button>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Zoom &amp; Inspect</div>' +
                        '</div>' +
                    '</div>' +

                    '<div class="pv-ribbon-panel" data-ribbon-panel="draw">' +
                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn" data-tool="pencil" onclick="FreeformApp.setTool(\'pencil\')">Pencil</button>' +
                                    '<button type="button" class="pv-btn" data-tool="pen" onclick="FreeformApp.setTool(\'pen\')">Pen</button>' +
                                    '<button type="button" class="pv-btn" data-tool="highlighter" onclick="FreeformApp.setTool(\'highlighter\')">Marker HL</button>' +
                                    '<button type="button" class="pv-btn" data-tool="eraser" onclick="FreeformApp.setTool(\'eraser\')">Eraser</button>' +
                                    '<button type="button" class="pv-btn" data-tool="select" onclick="FreeformApp.setTool(\'select\')">Select Ink</button>' +
                                '</div>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Sketching Tools</div>' +
                        '</div>' +
                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<label style="font-size:11px; color:#475569; font-weight:700;">Size <input type="range" id="ffStrokeRange" min="1" max="24" value="3" style="width:72px;" oninput="FreeformApp.setStrokeWidth(this.value)"></label>' +
                                '<label style="font-size:11px; color:#475569; font-weight:700;">Opacity <input type="range" id="ffOpacityRange" min="20" max="100" value="100" style="width:65px;" oninput="FreeformApp.setOpacity(this.value)"></label>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Stroke Style</div>' +
                        '</div>' +
                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<button type="button" class="pv-btn pill" onclick="FreeformApp.clearInk()">&#128465; Clear Ink</button>' +
                                '<button type="button" class="pv-btn pill" style="color:#b91c1c;" onclick="FreeformApp.clearAllMarkup()">&#9888; Clear All Notes &amp; Ink</button>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Clean Board</div>' +
                        '</div>' +
                    '</div>' +

                    '<div class="pv-ribbon-panel" data-ribbon-panel="insert">' +
                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<button type="button" class="pv-btn pill" onclick="FreeformApp.addStickyHere()">&#128221; + Sticky Note</button>' +
                                '<button type="button" class="pv-sticky-swatch active" data-sc="#fef08a" style="background:#fef08a;"></button>' +
                                '<button type="button" class="pv-sticky-swatch" data-sc="#fbcfe8" style="background:#fbcfe8;"></button>' +
                                '<button type="button" class="pv-sticky-swatch" data-sc="#bbf7d0" style="background:#bbf7d0;"></button>' +
                                '<button type="button" class="pv-sticky-swatch" data-sc="#bae6fd" style="background:#bae6fd;"></button>' +
                                '<button type="button" class="pv-sticky-swatch" data-sc="#e9d5ff" style="background:#e9d5ff;"></button>' +
                                '<button type="button" class="pv-btn pill" onclick="FreeformApp.addTextboxHere()">T Text Box</button>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Sticky Notes &amp; Text</div>' +
                        '</div>' +
                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn" data-tool="rect" onclick="FreeformApp.setTool(\'rect\')">&#9645; Box</button>' +
                                    '<button type="button" class="pv-btn" data-tool="diamond" onclick="FreeformApp.setTool(\'diamond\')">&#9671; Decision</button>' +
                                    '<button type="button" class="pv-btn" data-tool="circle" onclick="FreeformApp.setTool(\'circle\')">&#9711; Circle</button>' +
                                    '<button type="button" class="pv-btn" data-tool="star" onclick="FreeformApp.setTool(\'star\')">&#9734; Star</button>' +
                                    '<button type="button" class="pv-btn" data-tool="callout" onclick="FreeformApp.setTool(\'callout\')">&#128172; Callout</button>' +
                                '</div>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Shapes &amp; Diagram Nodes</div>' +
                        '</div>' +
                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn" data-tool="arrow" onclick="FreeformApp.setTool(\'arrow\')">&#8599; Arrow</button>' +
                                    '<button type="button" class="pv-btn" data-tool="line" onclick="FreeformApp.setTool(\'line\')">&#9585; Line</button>' +
                                '</div>' +
                                '<button type="button" class="pv-btn pill" onclick="FreeformApp.addStampHere(\'IMP\')">IMP</button>' +
                                '<button type="button" class="pv-btn pill" onclick="FreeformApp.addStampHere(\'AMENDED\')">AMENDED</button>' +
                                '<button type="button" class="pv-btn pill" onclick="FreeformApp.addStampHere(\'SEC TRAP\')">TRAP</button>' +
                                '<button type="button" class="pv-btn pill" onclick="FreeformApp.openSignatureModal()">&#9997; Sign</button>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Connectors, Stamps &amp; Sign</div>' +
                        '</div>' +
                    '</div>' +

                    '<div class="pv-ribbon-panel" data-ribbon-panel="view">' +
                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn active" data-bg="dot" onclick="FreeformApp.setBgMode(\'dot\')">Dot Grid</button>' +
                                    '<button type="button" class="pv-btn" data-bg="grid" onclick="FreeformApp.setBgMode(\'grid\')">Square Grid</button>' +
                                    '<button type="button" class="pv-btn" data-bg="white" onclick="FreeformApp.setBgMode(\'white\')">Crisp White</button>' +
                                    '<button type="button" class="pv-btn" data-bg="sepia" onclick="FreeformApp.setBgMode(\'sepia\')">Warm Sepia</button>' +
                                    '<button type="button" class="pv-btn" data-bg="night" onclick="FreeformApp.setBgMode(\'night\')">Night Dark</button>' +
                                '</div>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Freeform Surface</div>' +
                        '</div>' +
                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<button type="button" class="pv-btn pill active" id="btnConnectors" onclick="FreeformApp.toggleConnectors()">Branch Lines</button>' +
                                '<button type="button" class="pv-btn pill active" id="btnUnlockNodes" onclick="FreeformApp.toggleUnlockNodes()">Drag Nodes: ON</button>' +
                                '<button type="button" class="pv-btn pill" id="btnSnapGrid" onclick="FreeformApp.toggleSnap()">Snap Grid</button>' +
                                '<button type="button" class="pv-btn pill active" id="btnMinimap" onclick="FreeformApp.toggleMinimap()">Minimap</button>' +
                                '<button type="button" class="pv-btn pill" onclick="FreeformApp.resetLayout()">Reset Chart Layout</button>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Chart Controls</div>' +
                        '</div>' +
                    '</div>' +
                '</div>' +

                '<div class="pv-search-box" id="pvSearchBox">' +
                    '<input type="text" id="pvSearchInput" placeholder="Find section, limit or formula..." oninput="FreeformApp.runSearch()">' +
                    '<span id="pvSearchCount" style="font-size:11px; color:#64748b; min-width:54px;">0 hits</span>' +
                    '<button type="button" class="pv-btn" onclick="FreeformApp.stepSearch(-1)">&#8593;</button>' +
                    '<button type="button" class="pv-btn" onclick="FreeformApp.stepSearch(1)">&#8595;</button>' +
                    '<button type="button" class="pv-btn" onclick="FreeformApp.toggleSearch(false)">&#10005;</button>' +
                '</div>' +
                '<div class="pv-nav-resize-handle pv-nav-resize-e" data-resize="e"></div>' +
                '<div class="pv-nav-resize-handle pv-nav-resize-s" data-resize="s"></div>' +
                '<div class="pv-nav-resize-handle pv-nav-resize-se" data-resize="se"></div>' +
            '</div>' +

            '<aside class="pv-sidebar" id="pvSidebar">' +
                '<div class="pv-sidebar-header">' +
                    '<div class="pv-sidebar-tabs">' +
                        '<button type="button" class="pv-sidebar-tab active" data-tab="branches" onclick="FreeformApp.setSidebarTab(\'branches\')">Chart Branches</button>' +
                        '<button type="button" class="pv-sidebar-tab" data-tab="notes" onclick="FreeformApp.setSidebarTab(\'notes\')">My Notes</button>' +
                    '</div>' +
                    '<button type="button" class="pv-btn" onclick="FreeformApp.toggleSidebar(false)">&#10005;</button>' +
                '</div>' +
                '<div class="pv-sidebar-body" id="pvSidebarBody"></div>' +
            '</aside>' +

            '<div class="ff-minimap" id="ffMinimap" title="Click anywhere to pan across the chart">' +
                '<div class="ff-minimap-title"><span>Chapter Chart Radar</span><span id="ffMiniPct">72%</span></div>' +
                '<div class="ff-minimap-stage" id="ffMiniStage"></div>' +
            '</div>' +

            '<div class="ff-bottom-hud">' +
                '<div class="ff-hud-zoom-group">' +
                    '<button type="button" onclick="FreeformApp.stepZoom(-0.15)" title="Zoom Out">&minus;</button>' +
                    '<span class="ff-hud-zoom-pct" id="ffHudZoomPct" onclick="FreeformApp.setZoom(1)" title="Reset 100%">72%</span>' +
                    '<button type="button" onclick="FreeformApp.stepZoom(0.15)" title="Zoom In">+</button>' +
                '</div>' +
                '<button type="button" onclick="FreeformApp.fitChart()" title="Fit Whole Chapter Chart">Fit</button>' +
                '<button type="button" id="ffHudModeBtn" onclick="FreeformApp.toggleTouchReadPan()" title="Toggle Pan / Read Mode">Read</button>' +
                '<button type="button" id="ffHudDeleteSel" class="ff-hud-danger" style="display:none;" onclick="FreeformApp.deleteSelectedInk()" title="Delete Selected Stroke/Shape">&#128465; Del</button>' +
                '<span class="ff-hud-hint" id="ffHudHint">&#9995; Drag to pan &bull; Pinch or Scroll to zoom</span>' +
            '</div>' +

            '<div class="pv-magnifier-lens" id="pvMagnifierLens"><div class="pv-magnifier-stage" id="pvMagnifierStage"></div><div class="pv-magnifier-badge">2.0x</div></div>' +

            '<div class="pv-modal-backdrop" id="pvSigModal">' +
                '<div class="pv-modal">' +
                    '<div class="pv-modal-header"><span>Insert Signature to Board</span><button type="button" class="pv-btn" onclick="FreeformApp.closeSignatureModal()">&#10005;</button></div>' +
                    '<div class="pv-modal-body">' +
                        '<canvas id="pvSigPad" class="pv-sig-pad" width="440" height="165"></canvas>' +
                        '<div style="display:flex; justify-content:space-between; margin-top:10px;">' +
                            '<button type="button" class="pv-btn pill" onclick="FreeformApp.clearSigPad()">Clear Pad</button>' +
                            '<button type="button" class="pv-btn pill active" onclick="FreeformApp.saveAndInsertSig()">Place Signature on Chart</button>' +
                        '</div>' +
                        '<div class="pv-sig-saved-list" id="pvSigSavedList"></div>' +
                    '</div>' +
                '</div>' +
            '</div>';

        document.body.insertBefore(shell, document.body.firstChild);
    }

    function layoutDefaultNodes(forceReset) {
        var root = document.getElementById('ffRootNode');
        var banner = document.getElementById('ffFlowBanner');
        var nodes = Array.prototype.slice.call(document.querySelectorAll('.ff-chart-node'));
        var world = document.getElementById('ffWorld');
        if (!root || !world) return;

        var cols = nodes.length <= 4 ? 2 : 3;
        var colW = nodes.length <= 4 ? 680 : 620;
        var gapX = 56;
        var gapY = 58;
        var startY = 470;
        var gridWidth = cols * colW + (cols - 1) * gapX;
        var marginX = 240;
        var worldCenterX = marginX + gridWidth / 2;

        if (forceReset || !state.nodePos.ffRootNode) {
            root.style.left = Math.round(worldCenterX - root.offsetWidth / 2) + 'px';
            root.style.top = '70px';
        } else {
            root.style.left = state.nodePos.ffRootNode.x + 'px';
            root.style.top = state.nodePos.ffRootNode.y + 'px';
        }

        if (banner) {
            var rootBottom = (parseFloat(root.style.top) || 70) + root.offsetHeight + 48;
            if (forceReset || !state.nodePos.ffFlowBanner) {
                banner.style.left = Math.round(worldCenterX - banner.offsetWidth / 2) + 'px';
                banner.style.top = Math.round(rootBottom) + 'px';
            } else {
                banner.style.left = state.nodePos.ffFlowBanner.x + 'px';
                banner.style.top = state.nodePos.ffFlowBanner.y + 'px';
            }
            startY = (parseFloat(banner.style.top) || 320) + banner.offsetHeight + 68;
        }

        var colY = [];
        for (var c = 0; c < cols; c++) colY.push(startY);

        nodes.forEach(function (n) {
            n.style.width = colW + 'px';
            var h = n.offsetHeight || 380;
            var bestCol = 0;
            for (var c2 = 1; c2 < cols; c2++) {
                if (colY[c2] < colY[bestCol]) bestCol = c2;
            }
            var x = marginX + bestCol * (colW + gapX);
            var y = colY[bestCol];
            colY[bestCol] += h + gapY;

            if (!forceReset && state.nodePos[n.id]) {
                n.style.left = state.nodePos[n.id].x + 'px';
                n.style.top = state.nodePos[n.id].y + 'px';
            } else {
                n.style.left = Math.round(x) + 'px';
                n.style.top = Math.round(y) + 'px';
            }
        });

        updateWorldBounds();
        drawConnectors();
    }

    function updateWorldBounds() {
        var world = document.getElementById('ffWorld');
        if (!world) return;
        var allBoxes = Array.prototype.slice.call(world.querySelectorAll('#ffRootNode, #ffFlowBanner, .ff-chart-node'));
        var maxX = 2500, maxY = 1900;
        allBoxes.forEach(function (el) {
            var r = (parseFloat(el.style.left) || 0) + el.offsetWidth;
            var b = (parseFloat(el.style.top) || 0) + el.offsetHeight;
            if (r + 360 > maxX) maxX = r + 360;
            if (b + 360 > maxY) maxY = b + 360;
        });
        state.worldW = Math.round(maxX);
        state.worldH = Math.round(maxY);
        world.style.width = state.worldW + 'px';
        world.style.height = state.worldH + 'px';
        var inkSvg = document.getElementById('ffSvgInkLayer');
        if (inkSvg) inkSvg.setAttribute('viewBox', '0 0 ' + state.worldW + ' ' + state.worldH);
        var connSvg = document.getElementById('ffConnectorsSvg');
        if (connSvg) connSvg.setAttribute('viewBox', '0 0 ' + state.worldW + ' ' + state.worldH);
    }

    function boxCenter(el) {
        var x = parseFloat(el.style.left) || 0;
        var y = parseFloat(el.style.top) || 0;
        return {
            cx: x + el.offsetWidth / 2, cy: y + el.offsetHeight / 2,
            topX: x + el.offsetWidth / 2, topY: y,
            botX: x + el.offsetWidth / 2, botY: y + el.offsetHeight
        };
    }

    function drawConnectors() {
        var svg = document.getElementById('ffConnectorsSvg');
        if (!svg) return;
        svg.classList.toggle('hidden', !state.showConnectors);
        if (!state.showConnectors) return;

        var root = document.getElementById('ffRootNode');
        var banner = document.getElementById('ffFlowBanner');
        var nodes = Array.prototype.slice.call(document.querySelectorAll('.ff-chart-node'));
        if (!root) return;

        var colors = ['#2563eb', '#059669', '#7c3aed', '#d97706', '#dc2626', '#0284c7'];
        var rb = boxCenter(root);
        var bb = banner ? boxCenter(banner) : rb;
        var parts = ['<defs><marker id="ffArrowHead" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto"><path d="M1,1 L8,4.5 L1,8 Z" fill="#3b82f6"/></marker></defs>'];
        if (banner) parts.push('<path d="M ' + rb.botX + ' ' + rb.botY + ' L ' + bb.topX + ' ' + bb.topY + '" stroke="#1d4ed8" stroke-width="3.5" fill="none" marker-end="url(#ffArrowHead)"/>');

        nodes.forEach(function (n, idx) {
            var nb = boxCenter(n);
            var col = colors[idx % colors.length];
            var srcX = bb.botX, srcY = bb.botY;
            var midY = srcY + (nb.topY - srcY) * 0.55;
            var d = 'M ' + srcX + ' ' + srcY + ' C ' + srcX + ' ' + midY + ', ' + nb.topX + ' ' + midY + ', ' + nb.topX + ' ' + (nb.topY - 4);
            parts.push('<path d="' + d + '" stroke="' + col + '" stroke-width="2.6" stroke-opacity="0.72" fill="none"/>');
            parts.push('<circle cx="' + nb.topX + '" cy="' + (nb.topY - 2) + '" r="5" fill="' + col + '"/>');
            parts.push('<circle cx="' + srcX + '" cy="' + srcY + '" r="4.5" fill="#1e3a8a"/>');
        });
        svg.innerHTML = parts.join('');
        renderMinimap();
    }

    function applyViewportTransform() {
        var world = document.getElementById('ffWorld');
        if (!world) return;
        world.style.transform = 'translate(' + state.panX.toFixed(1) + 'px, ' + state.panY.toFixed(1) + 'px) scale(' + state.zoom + ')';
        var pct = Math.round(state.zoom * 100) + '%';
        var zLbl = document.getElementById('ffZoomLabel');
        if (zLbl) zLbl.textContent = pct;
        var hLbl = document.getElementById('ffHudZoomPct');
        if (hLbl) hLbl.textContent = pct;
        var mLbl = document.getElementById('ffMiniPct');
        if (mLbl) mLbl.textContent = pct;
        updateMinimapViewbox();
    }

    function clientToWorld(clientX, clientY) {
        var vp = document.getElementById('ffViewport');
        var rect = vp.getBoundingClientRect();
        return {
            x: (clientX - rect.left - state.panX) / state.zoom,
            y: (clientY - rect.top - state.panY) / state.zoom
        };
    }

    function fitChart() {
        var vp = document.getElementById('ffViewport');
        if (!vp) return;
        var allBoxes = Array.prototype.slice.call(document.querySelectorAll('#ffRootNode, #ffFlowBanner, .ff-chart-node'));
        if (!allBoxes.length) return;
        var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        allBoxes.forEach(function (el) {
            var x = parseFloat(el.style.left) || 0, y = parseFloat(el.style.top) || 0;
            minX = Math.min(minX, x); minY = Math.min(minY, y);
            maxX = Math.max(maxX, x + el.offsetWidth); maxY = Math.max(maxY, y + el.offsetHeight);
        });
        var cw = Math.max(400, maxX - minX + 100), ch = Math.max(300, maxY - minY + 100);
        var vw = vp.clientWidth || window.innerWidth, vh = vp.clientHeight || (window.innerHeight - 120);
        var z = Math.max(0.12, Math.round(Math.min(vw / cw, vh / ch, 0.96) * 100) / 100);
        state.zoom = z;
        state.panX = Math.round((vw - (maxX - minX) * z) / 2 - minX * z);
        state.panY = Math.round(20 - minY * z);
        applyViewportTransform();
        scheduleSave();
    }

    function setZoom(z, pivotClientX, pivotClientY) {
        z = Math.max(0.12, Math.min(3.0, z));
        var vp = document.getElementById('ffViewport');
        if (!vp) return;
        var rect = vp.getBoundingClientRect();
        var cx = pivotClientX !== undefined ? pivotClientX : rect.left + rect.width / 2;
        var cy = pivotClientY !== undefined ? pivotClientY : rect.top + rect.height / 2;
        var wx = (cx - rect.left - state.panX) / state.zoom;
        var wy = (cy - rect.top - state.panY) / state.zoom;
        state.zoom = z;
        state.panX = (cx - rect.left) - wx * z;
        state.panY = (cy - rect.top) - wy * z;
        applyViewportTransform();
        scheduleSave();
    }
    function stepZoom(delta) { setZoom(Math.round((state.zoom + delta) * 100) / 100); }

    function focusNode(nodeId) {
        var el = nodeId === 'root' ? document.getElementById('ffRootNode') : document.getElementById(nodeId);
        var vp = document.getElementById('ffViewport');
        if (!el || !vp) return;
        var vw = vp.clientWidth || window.innerWidth;
        var vh = vp.clientHeight || (window.innerHeight - 100);
        var desired = nodeId === 'root' ? 0.90 : 1.0;
        var fitW = (vw - 24) / Math.max(200, el.offsetWidth || 620);
        var tz = Math.round(Math.max(0.18, Math.min(desired, fitW)) * 100) / 100;
        var x = parseFloat(el.style.left) || 0, y = parseFloat(el.style.top) || 0;
        state.zoom = tz;
        state.panX = Math.round((vw - el.offsetWidth * tz) / 2 - x * tz);
        var scaledH = el.offsetHeight * tz;
        state.panY = scaledH < vh - 40
            ? Math.round(Math.max(20, Math.min(36, (vh - scaledH) / 2)) - y * tz)
            : Math.round(20 - y * tz);
        applyViewportTransform();
        el.classList.add('ff-search-hit');
        setTimeout(function () { el.classList.remove('ff-search-hit'); }, 950);
        if (window.innerWidth <= 900 && state.sidebarOpen) toggleSidebar(false);
    }

    function syncViewportTop() {
        var tb = document.getElementById('pvToolbar'), vp = document.getElementById('ffViewport'), sb = document.getElementById('pvSidebar');
        if (!tb || !vp) return;
        var topOffset = (!state.navFloating && state.navPinned) ? tb.offsetHeight : 0;
        vp.style.top = topOffset + 'px';
        if (sb) sb.style.top = topOffset + 'px';
    }

    function wireNodeDragging() {
        document.querySelectorAll('#ffRootNode, #ffFlowBanner, .ff-chart-node').forEach(function (box) {
            var handle = box.querySelector('.ff-node-header') || box;
            var isWholeCard = (box.id === 'ffRootNode' || box.id === 'ffFlowBanner');
            handle.addEventListener('pointerdown', function (e) {
                if (!state.nodesUnlocked || isInkTool(state.tool) || state.tool === 'read' || state.tool === 'eraser' || e.target.closest('button, a, select, input')) return;
                if (isWholeCard && state.tool !== 'select' && !e.altKey) return;
                if (state.tool !== 'pan' && state.tool !== 'select') return;
                if (activePointers.size > 1 || pinchState || Date.now() < justPinchedUntil) return;
                e.stopPropagation();
                var dragPid = e.pointerId;
                var sx = e.clientX, sy = e.clientY, ox = parseFloat(box.style.left) || 0, oy = parseFloat(box.style.top) || 0, moved = false;
                function cleanup() {
                    window.removeEventListener('pointermove', onMove);
                    window.removeEventListener('pointerup', onUp);
                    window.removeEventListener('pointercancel', onUp);
                    if (activeNodeDragCancel === cancelDrag) activeNodeDragCancel = null;
                }
                function cancelDrag() {
                    cleanup();
                    if (moved) { box.style.left = ox + 'px'; box.style.top = oy + 'px'; drawConnectors(); }
                }
                activeNodeDragCancel = cancelDrag;
                function onMove(ev) {
                    if (ev.pointerId !== dragPid) return;
                    if (activePointers.size > 1 || pinchState) { cancelDrag(); return; }
                    var dx = (ev.clientX - sx) / state.zoom, dy = (ev.clientY - sy) / state.zoom;
                    if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
                    moved = true;
                    box.style.left = Math.max(20, snapVal(ox + dx)) + 'px';
                    box.style.top = Math.max(20, snapVal(oy + dy)) + 'px';
                    drawConnectors();
                }
                function onUp(ev) {
                    if (ev && ev.pointerId !== undefined && ev.pointerId !== dragPid) return;
                    cleanup();
                    if (moved) {
                        state.nodePos[box.id] = { x: parseFloat(box.style.left), y: parseFloat(box.style.top) };
                        updateWorldBounds(); drawConnectors(); scheduleSave();
                    }
                }
                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
                window.addEventListener('pointercancel', onUp);
            });
        });
    }

    function isInkTool(t) { return ['pencil', 'pen', 'highlighter', 'rect', 'diamond', 'circle', 'arrow', 'line', 'callout', 'star'].indexOf(t) !== -1; }
    function createSvgEl(tag, attrs) {
        var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
        for (var k in attrs) { if (Object.prototype.hasOwnProperty.call(attrs, k)) el.setAttribute(k, attrs[k]); }
        return el;
    }

    function renderAllInkItems() {
        var svg = document.getElementById('ffSvgInkLayer');
        if (!svg) return;
        svg.innerHTML = '<defs><marker id="ffUserArrow" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M1,1 L9,5 L1,9 Z" fill="context-stroke"/></marker></defs>';
        state.items.forEach(function (item) {
            var el = buildItemSvgElement(item);
            if (el) svg.appendChild(el);
        });
        updateUndoRedoBtns();
    }

    function buildItemSvgElement(item) {
        var el = null, op = item.opacity !== undefined ? item.opacity : 1;
        if (item.type === 'path') {
            el = createSvgEl('path', { d: item.d, stroke: item.color, 'stroke-width': item.width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none', 'stroke-opacity': op });
        } else if (item.type === 'rect') {
            el = createSvgEl('rect', { x: item.x, y: item.y, width: item.w, height: item.h, rx: 10, stroke: item.color, 'stroke-width': item.width, fill: item.color, 'fill-opacity': 0.10, 'stroke-opacity': op });
        } else if (item.type === 'circle') {
            el = createSvgEl('ellipse', { cx: item.x + item.w / 2, cy: item.y + item.h / 2, rx: Math.abs(item.w / 2), ry: Math.abs(item.h / 2), stroke: item.color, 'stroke-width': item.width, fill: item.color, 'fill-opacity': 0.10, 'stroke-opacity': op });
        } else if (item.type === 'diamond') {
            var cx = item.x + item.w / 2, cy = item.y + item.h / 2;
            el = createSvgEl('polygon', { points: cx + ',' + item.y + ' ' + (item.x + item.w) + ',' + cy + ' ' + cx + ',' + (item.y + item.h) + ' ' + item.x + ',' + cy, stroke: item.color, 'stroke-width': item.width, fill: item.color, 'fill-opacity': 0.12, 'stroke-opacity': op });
        } else if (item.type === 'star') {
            var scx = item.x + item.w / 2, scy = item.y + item.h / 2, rx = Math.max(12, item.w / 2), ry = Math.max(12, item.h / 2), spts = [];
            for (var i = 0; i < 10; i++) {
                var a = -Math.PI / 2 + (i * Math.PI) / 5, rS = (i % 2 === 0) ? 1 : 0.45;
                spts.push(Math.round(scx + Math.cos(a) * rx * rS) + ',' + Math.round(scy + Math.sin(a) * ry * rS));
            }
            el = createSvgEl('polygon', { points: spts.join(' '), stroke: item.color, 'stroke-width': item.width, fill: item.color, 'fill-opacity': 0.18, 'stroke-opacity': op });
        } else if (item.type === 'callout') {
            var bx = item.x, by = item.y, bw = Math.max(60, item.w), bh = Math.max(40, item.h);
            var cd = 'M ' + (bx + 12) + ' ' + by + ' H ' + (bx + bw - 12) + ' Q ' + (bx + bw) + ' ' + by + ' ' + (bx + bw) + ' ' + (by + 12) +
                ' V ' + (by + bh - 12) + ' Q ' + (bx + bw) + ' ' + (by + bh) + ' ' + (bx + bw - 12) + ' ' + (by + bh) +
                ' H ' + (bx + 42) + ' L ' + (bx + 18) + ' ' + (by + bh + 22) + ' L ' + (bx + 24) + ' ' + (by + bh) +
                ' H ' + (bx + 12) + ' Q ' + bx + ' ' + (by + bh) + ' ' + bx + ' ' + (by + bh - 12) + ' V ' + (by + 12) + ' Q ' + bx + ' ' + by + ' ' + (bx + 12) + ' ' + by + ' Z';
            el = createSvgEl('path', { d: cd, stroke: item.color, 'stroke-width': item.width, fill: item.color, 'fill-opacity': 0.12, 'stroke-opacity': op });
        } else if (item.type === 'line' || item.type === 'arrow') {
            el = createSvgEl('line', { x1: item.x1, y1: item.y1, x2: item.x2, y2: item.y2, stroke: item.color, 'stroke-width': Math.max(2.5, item.width), 'stroke-linecap': 'round', 'stroke-opacity': op });
            if (item.type === 'arrow') el.setAttribute('marker-end', 'url(#ffUserArrow)');
        }
        if (el) {
            el.setAttribute('data-item-id', item.id);
            el.style.cursor = state.tool === 'eraser' || state.tool === 'select' ? 'pointer' : 'inherit';
            if (selectedItemId === item.id) el.classList.add('ff-selected-ink');
            el.addEventListener('pointerdown', function (ev) {
                if (activePointers.size > 1 || pinchState) return;
                if (state.tool === 'eraser') {
                    ev.stopPropagation(); pushUndo(); eraserUndoPushed = true; isErasing = true;
                    state.items = state.items.filter(function (x) { return x.id !== item.id; });
                    renderAllInkItems(); scheduleSave();
                } else if (state.tool === 'select') {
                    ev.stopPropagation();
                    selectedItemId = (selectedItemId === item.id) ? null : item.id;
                    renderAllInkItems(); updateSelectionUI();
                }
            });
            el.addEventListener('dblclick', function (ev) {
                if (state.tool === 'select') {
                    ev.stopPropagation(); pushUndo();
                    state.items = state.items.filter(function (x) { return x.id !== item.id; });
                    if (selectedItemId === item.id) selectedItemId = null;
                    renderAllInkItems(); updateSelectionUI(); scheduleSave();
                }
            });
        }
        return el;
    }

    function updateSelectionUI() {
        var delBtn = document.getElementById('ffHudDeleteSel');
        if (delBtn) delBtn.style.display = (selectedItemId && state.tool === 'select') ? 'inline-flex' : 'none';
    }
    function deleteSelectedInk() {
        if (!selectedItemId) return;
        pushUndo();
        state.items = state.items.filter(function (x) { return x.id !== selectedItemId; });
        selectedItemId = null;
        renderAllInkItems(); updateSelectionUI(); scheduleSave();
    }
    function eraseAtPoint(clientX, clientY) {
        var svg = document.getElementById('ffSvgInkLayer');
        if (!svg) return false;
        var hitId = null;
        var el = document.elementFromPoint(clientX, clientY);
        if (el && el.getAttribute) hitId = el.getAttribute('data-item-id');
        if (!hitId) {
            var tol = 14, children = svg.querySelectorAll('[data-item-id]');
            for (var i = children.length - 1; i >= 0; i--) {
                var r = children[i].getBoundingClientRect();
                if (clientX >= r.left - tol && clientX <= r.right + tol && clientY >= r.top - tol && clientY <= r.bottom + tol) {
                    hitId = children[i].getAttribute('data-item-id'); break;
                }
            }
        }
        if (!hitId) return false;
        if (!eraserUndoPushed) { pushUndo(); eraserUndoPushed = true; }
        state.items = state.items.filter(function (x) { return x.id !== hitId; });
        if (selectedItemId === hitId) { selectedItemId = null; updateSelectionUI(); }
        renderAllInkItems(); scheduleSave();
        return true;
    }

    function renderWidgets() {
        var layer = document.getElementById('ffFloatLayer');
        if (!layer) return;
        layer.innerHTML = '';
        state.widgets.forEach(function (w) {
            var el;
            if (w.kind === 'sticky') {
                el = document.createElement('div');
                el.className = 'ff-sticky-item';
                el.style.left = w.x + 'px'; el.style.top = w.y + 'px';
                el.style.width = (w.w || 220) + 'px'; el.style.height = (w.h || 160) + 'px';
                el.style.background = w.color || '#fef08a';
                el.innerHTML = '<div class="ff-sticky-head"><span>&#128221; Note</span><button type="button" class="ff-sticky-del">&times;</button></div>' +
                    '<textarea class="ff-sticky-body" placeholder="Type reminder...">' + escHtml(w.text || '') + '</textarea>' +
                    '<div class="ff-sticky-resize" title="Drag corner to resize"></div>';
                var ta = el.querySelector('textarea');
                ta.addEventListener('input', function () { w.text = ta.value; scheduleSave(); refreshNotesSidebar(); });
                el.querySelector('.ff-sticky-del').addEventListener('click', function () { deleteWidget(w.id); });
                makeWidgetDraggable(el, el.querySelector('.ff-sticky-head'), w);
                makeStickyResizable(el, el.querySelector('.ff-sticky-resize'), w);
                el.addEventListener('mouseup', function () { w.w = el.offsetWidth; w.h = el.offsetHeight; scheduleSave(); });
            } else if (w.kind === 'textbox') {
                el = document.createElement('div');
                el.className = 'ff-textbox-item';
                el.style.left = w.x + 'px'; el.style.top = w.y + 'px';
                el.innerHTML = '<div class="ff-textbox-drag"><span>&#8942;&#8942; Text</span><button type="button" class="ff-sticky-del">&times;</button></div>' +
                    '<div class="ff-textbox-input" contenteditable="true">' + escHtml(w.text || 'Edit text...') + '</div>';
                var inp = el.querySelector('.ff-textbox-input');
                inp.addEventListener('input', function () { w.text = inp.innerText; scheduleSave(); });
                el.querySelector('.ff-sticky-del').addEventListener('click', function () { deleteWidget(w.id); });
                makeWidgetDraggable(el, el.querySelector('.ff-textbox-drag'), w);
            } else if (w.kind === 'stamp') {
                el = document.createElement('div');
                el.className = 'ff-stamp-item'; el.style.left = w.x + 'px'; el.style.top = w.y + 'px';
                el.textContent = w.text || 'IMP';
                el.addEventListener('dblclick', function () { deleteWidget(w.id); });
                makeWidgetDraggable(el, el, w);
            } else if (w.kind === 'signature') {
                el = document.createElement('div');
                el.style.position = 'absolute'; el.style.left = w.x + 'px'; el.style.top = w.y + 'px';
                el.style.pointerEvents = 'auto'; el.style.cursor = 'grab';
                el.innerHTML = '<img src="' + w.src + '" style="max-width:200px; height:auto; display:block;">';
                el.addEventListener('dblclick', function () { deleteWidget(w.id); });
                makeWidgetDraggable(el, el, w);
            }
            if (el) layer.appendChild(el);
        });
        refreshNotesSidebar();
    }

    function makeStickyResizable(el, grip, w) {
        if (!grip) return;
        grip.addEventListener('pointerdown', function (e) {
            if (activePointers.size > 1 || pinchState) return;
            e.stopPropagation(); e.preventDefault();
            var rPid = e.pointerId, sx = e.clientX, sy = e.clientY, sw = el.offsetWidth || w.w || 220, sh = el.offsetHeight || w.h || 165;
            try { grip.setPointerCapture(rPid); } catch (err) {}
            function onMove(ev) {
                if (ev.pointerId !== rPid) return;
                w.w = Math.max(170, Math.round(sw + (ev.clientX - sx) / state.zoom));
                w.h = Math.max(130, Math.round(sh + (ev.clientY - sy) / state.zoom));
                el.style.width = w.w + 'px'; el.style.height = w.h + 'px';
            }
            function onUp(ev) {
                if (ev && ev.pointerId !== rPid) return;
                grip.removeEventListener('pointermove', onMove); grip.removeEventListener('pointerup', onUp); grip.removeEventListener('pointercancel', onUp);
                scheduleSave();
            }
            grip.addEventListener('pointermove', onMove); grip.addEventListener('pointerup', onUp); grip.addEventListener('pointercancel', onUp);
        });
    }

    function makeWidgetDraggable(el, handle, w) {
        handle.addEventListener('pointerdown', function (e) {
            if (e.target.tagName === 'BUTTON' || e.target.tagName === 'TEXTAREA' || e.target.classList.contains('ff-sticky-resize')) return;
            if (activePointers.size > 1 || pinchState || Date.now() < justPinchedUntil) return;
            e.stopPropagation();
            var dPid = e.pointerId, sx = e.clientX, sy = e.clientY, ox = w.x, oy = w.y, moved = false, tapStartAt = Date.now();
            function onMove(ev) {
                if (ev.pointerId !== dPid) return;
                if (activePointers.size > 1 || pinchState) { onUp(ev); return; }
                if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return;
                moved = true;
                w.x = snapVal(ox + (ev.clientX - sx) / state.zoom);
                w.y = snapVal(oy + (ev.clientY - sy) / state.zoom);
                el.style.left = w.x + 'px'; el.style.top = w.y + 'px';
            }
            function onUp(ev) {
                if (ev && ev.pointerId !== dPid) return;
                window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
                if (moved) scheduleSave();
                else if ((w.kind === 'stamp' || w.kind === 'signature') && Date.now() - tapStartAt < 260) {
                    if (state.tool === 'eraser') deleteWidget(w.id);
                    else if (handle._lastTapAt && Date.now() - handle._lastTapAt < 320) { handle._lastTapAt = 0; deleteWidget(w.id); }
                    else handle._lastTapAt = Date.now();
                }
            }
            window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
        });
    }

    function deleteWidget(id) { pushUndo(); state.widgets = state.widgets.filter(function (w) { return w.id !== id; }); renderWidgets(); scheduleSave(); }
    function getViewportCenterWorld() {
        var vp = document.getElementById('ffViewport');
        return { x: Math.round(((vp.clientWidth / 2) - state.panX) / state.zoom - 90), y: Math.round(((vp.clientHeight / 2) - state.panY) / state.zoom - 60) };
    }
    function addStickyHere() { var pt = getViewportCenterWorld(); pushUndo(); state.widgets.push({ id: uid(), kind: 'sticky', x: pt.x, y: pt.y, w: 220, h: 165, color: state.stickyColor, text: '' }); renderWidgets(); scheduleSave(); }
    function addTextboxHere() { var pt = getViewportCenterWorld(); pushUndo(); state.widgets.push({ id: uid(), kind: 'textbox', x: pt.x, y: pt.y, text: 'Key Section Note' }); renderWidgets(); scheduleSave(); }
    function addStampHere(txt) { var pt = getViewportCenterWorld(); pushUndo(); state.widgets.push({ id: uid(), kind: 'stamp', x: pt.x, y: pt.y, text: txt || 'IMP' }); renderWidgets(); scheduleSave(); }

    function snapshot() { return JSON.stringify({ items: state.items, widgets: state.widgets }); }
    function pushUndo() { state.undoStack.push(snapshot()); if (state.undoStack.length > 40) state.undoStack.shift(); state.redoStack = []; updateUndoRedoBtns(); }
    function undo() { if (!state.undoStack.length) return; state.redoStack.push(snapshot()); var p = JSON.parse(state.undoStack.pop()); state.items = p.items || []; state.widgets = p.widgets || []; renderAllInkItems(); renderWidgets(); scheduleSave(); }
    function redo() { if (!state.redoStack.length) return; state.undoStack.push(snapshot()); var n = JSON.parse(state.redoStack.pop()); state.items = n.items || []; state.widgets = n.widgets || []; renderAllInkItems(); renderWidgets(); scheduleSave(); }
    function updateUndoRedoBtns() { var u = document.getElementById('btnUndo'), r = document.getElementById('btnRedo'); if (u) u.disabled = !state.undoStack.length; if (r) r.disabled = !state.redoStack.length; }

    function getPinchMetrics() {
        var pts = []; activePointers.forEach(function (v) { pts.push(v); });
        if (pts.length < 2) return null;
        var a = pts[0], b = pts[1];
        return { dist: Math.max(12, Math.hypot(b.x - a.x, b.y - a.y)), midX: (a.x + b.x) / 2, midY: (a.y + b.y) / 2 };
    }
    function cancelOngoingSingleInteractionsForPinch() {
        var vp = document.getElementById('ffViewport');
        isPanning = false; isErasing = false; eraserUndoPushed = false;
        if (vp) vp.classList.remove('is-panning');
        if (activeNodeDragCancel) activeNodeDragCancel();
        if (drawingStroke) {
            if (drawingEl && drawingEl.parentNode) drawingEl.parentNode.removeChild(drawingEl);
            if ((!drawingStroke.pts || drawingStroke.pts.length < 6 || Date.now() - drawStartedAt < 280) && state.undoStack.length) {
                state.undoStack.pop(); updateUndoRedoBtns();
            } else {
                delete drawingStroke.pts; delete drawingStroke.sx; delete drawingStroke.sy;
                state.items.push(drawingStroke); renderAllInkItems(); scheduleSave();
            }
            drawingStroke = null; drawingEl = null;
        }
    }

    function wireViewportEvents() {
        var vp = document.getElementById('ffViewport'), svg = document.getElementById('ffSvgInkLayer');
        if (!vp || !svg) return;
        vp.addEventListener('wheel', function (e) {
            e.preventDefault();
            if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) >= 2) setZoom(Math.round(state.zoom * (e.deltaY < 0 ? 1.09 : 0.92) * 100) / 100, e.clientX, e.clientY);
        }, { passive: false });

        ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (evtName) {
            vp.addEventListener(evtName, function (e) { e.preventDefault(); }, { passive: false });
        });

        vp.addEventListener('pointerdown', function (e) {
            if (e.button === 2) return;
            activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, startAt: Date.now(), type: e.pointerType });
            if (activePointers.size >= 2) {
                cancelOngoingSingleInteractionsForPinch();
                pinchState = getPinchMetrics();
            }
        }, true);

        window.addEventListener('pointermove', function (e) {
            if (!activePointers.has(e.pointerId)) return;
            var prev = activePointers.get(e.pointerId);
            prev.x = e.clientX; prev.y = e.clientY;
            if (activePointers.size >= 2 && pinchState) {
                var m = getPinchMetrics(); if (!m) return;
                var rect = vp.getBoundingClientRect(), oldZoom = state.zoom;
                var newZoom = Math.max(0.12, Math.min(3.0, oldZoom * (m.dist / pinchState.dist)));
                var wx = (pinchState.midX - rect.left - state.panX) / oldZoom;
                var wy = (pinchState.midY - rect.top - state.panY) / oldZoom;
                state.zoom = newZoom;
                state.panX = (m.midX - rect.left) - wx * newZoom;
                state.panY = (m.midY - rect.top) - wy * newZoom;
                pinchState = m; applyViewportTransform();
            }
        }, true);

        function onCapturePointerEnd(e) {
            var info = activePointers.get(e.pointerId);
            activePointers.delete(e.pointerId);
            if (pinchState && activePointers.size < 2) {
                pinchState = null; justPinchedUntil = Date.now() + 200;
                state.zoom = Math.round(state.zoom * 100) / 100;
                applyViewportTransform(); scheduleSave();
                if (activePointers.size === 1 && state.tool === 'pan') {
                    var rem = activePointers.values().next().value;
                    if (rem) { isPanning = true; vp.classList.add('is-panning'); panStart = { x: rem.x, y: rem.y, ox: state.panX, oy: state.panY }; }
                }
                return;
            }
            if (info && e.type === 'pointerup' && activePointers.size === 0 && Date.now() >= justPinchedUntil &&
                (state.tool === 'pan' || state.tool === 'read') && Date.now() - info.startAt < 280 &&
                Math.hypot(e.clientX - info.startX, e.clientY - info.startY) < 12 &&
                !e.target.closest('button, a, select, input, textarea, [contenteditable], .ff-sticky-item, .ff-textbox-item, .ff-stamp-item')) {
                var now = Date.now();
                if (lastTapInfo && (now - lastTapInfo.time) < 320 && Math.hypot(e.clientX - lastTapInfo.x, e.clientY - lastTapInfo.y) < 34) {
                    lastTapInfo = null;
                    var hitNode = e.target.closest('.ff-chart-node'), hitRoot = e.target.closest('#ffRootNode');
                    if (hitNode) {
                        var vw = vp.clientWidth || window.innerWidth;
                        var targetZ = Math.max(0.18, Math.min(1.0, (vw - 24) / Math.max(200, hitNode.offsetWidth || 620)));
                        if (Math.abs(state.zoom - targetZ) < 0.12 && state.zoom > 0.45) fitChart(); else focusNode(hitNode.id);
                    } else if (hitRoot) focusNode('root');
                    else { if (state.zoom < 0.72) setZoom(1.0, e.clientX, e.clientY); else fitChart(); }
                } else lastTapInfo = { time: now, x: e.clientX, y: e.clientY };
            }
        }
        window.addEventListener('pointerup', onCapturePointerEnd, true);
        window.addEventListener('pointercancel', onCapturePointerEnd, true);

        vp.addEventListener('pointerdown', function (e) {
            if (e.button === 2 || activePointers.size >= 2 || pinchState || Date.now() < justPinchedUntil) return;
            if (magActive && e.pointerType === 'touch') updateMagnifierAt(e.clientX, e.clientY);
            if (state.tool === 'eraser') {
                isErasing = true; eraserUndoPushed = false; eraseAtPoint(e.clientX, e.clientY);
                try { vp.setPointerCapture(e.pointerId); } catch (err) {} return;
            }
            var wantPan = (e.button === 1 || spaceHeld || (state.tool === 'pan' && !e.target.closest('.ff-sticky-item, .ff-textbox-item, .ff-stamp-item')));
            if (wantPan) {
                isPanning = true; vp.classList.add('is-panning');
                panStart = { x: e.clientX, y: e.clientY, ox: state.panX, oy: state.panY };
                try { vp.setPointerCapture(e.pointerId); } catch (err) {} return;
            }
            if (isInkTool(state.tool)) {
                var pt = clientToWorld(e.clientX, e.clientY); drawStartedAt = Date.now(); pushUndo();
                var w = state.tool === 'highlighter' ? 16 : (state.tool === 'pencil' ? 2 : Number(state.strokeWidth || 3));
                var op = state.tool === 'highlighter' ? 0.38 : Number(state.opacity || 1);
                var col = state.tool === 'highlighter' && state.color === '#111111' ? '#fde047' : state.color;
                if (state.tool === 'pencil' || state.tool === 'pen' || state.tool === 'highlighter') {
                    drawingStroke = { id: uid(), type: 'path', pts: [[pt.x, pt.y]], d: 'M ' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1), color: col, width: w, opacity: op };
                    drawingEl = createSvgEl('path', { d: drawingStroke.d, stroke: col, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none', 'stroke-opacity': op });
                } else if (state.tool === 'arrow' || state.tool === 'line') {
                    drawingStroke = { id: uid(), type: state.tool, x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y, color: col, width: Math.max(2.5, w), opacity: op };
                    drawingEl = createSvgEl('line', { x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y, stroke: col, 'stroke-width': drawingStroke.width, 'stroke-linecap': 'round' });
                    if (state.tool === 'arrow') drawingEl.setAttribute('marker-end', 'url(#ffUserArrow)');
                } else {
                    drawingStroke = { id: uid(), type: state.tool, sx: pt.x, sy: pt.y, x: pt.x, y: pt.y, w: 1, h: 1, color: col, width: Math.max(2, w), opacity: op };
                    drawingEl = createSvgEl('rect', { x: pt.x, y: pt.y, width: 1, height: 1, stroke: col, 'stroke-width': drawingStroke.width, fill: col, 'fill-opacity': 0.12 });
                }
                svg.appendChild(drawingEl); try { vp.setPointerCapture(e.pointerId); } catch (err) {}
            }
        });

        vp.addEventListener('pointermove', function (e) {
            if (activePointers.size >= 2 || pinchState) return;
            if (isErasing && state.tool === 'eraser') { eraseAtPoint(e.clientX, e.clientY); return; }
            if (isPanning) { state.panX = panStart.ox + (e.clientX - panStart.x); state.panY = panStart.oy + (e.clientY - panStart.y); applyViewportTransform(); return; }
            if (!drawingStroke || !drawingEl) return;
            var pt = clientToWorld(e.clientX, e.clientY);
            if (drawingStroke.type === 'path') { drawingStroke.pts.push([pt.x, pt.y]); drawingStroke.d += ' L ' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1); drawingEl.setAttribute('d', drawingStroke.d); }
            else if (drawingStroke.type === 'arrow' || drawingStroke.type === 'line') { drawingStroke.x2 = pt.x; drawingStroke.y2 = pt.y; drawingEl.setAttribute('x2', pt.x.toFixed(1)); drawingEl.setAttribute('y2', pt.y.toFixed(1)); }
            else {
                drawingStroke.x = Math.min(drawingStroke.sx, pt.x); drawingStroke.y = Math.min(drawingStroke.sy, pt.y);
                drawingStroke.w = Math.max(4, Math.abs(pt.x - drawingStroke.sx)); drawingStroke.h = Math.max(4, Math.abs(pt.y - drawingStroke.sy));
                drawingEl.setAttribute('x', drawingStroke.x.toFixed(1)); drawingEl.setAttribute('y', drawingStroke.y.toFixed(1));
                drawingEl.setAttribute('width', drawingStroke.w.toFixed(1)); drawingEl.setAttribute('height', drawingStroke.h.toFixed(1));
            }
        });

        function finishPointer() {
            if (isErasing) { isErasing = false; eraserUndoPushed = false; }
            if (isPanning) { isPanning = false; vp.classList.remove('is-panning'); scheduleSave(); }
            if (drawingStroke) {
                if (drawingEl && drawingEl.parentNode) drawingEl.parentNode.removeChild(drawingEl);
                delete drawingStroke.pts; delete drawingStroke.sx; delete drawingStroke.sy;
                state.items.push(drawingStroke); drawingStroke = null; drawingEl = null;
                renderAllInkItems(); scheduleSave();
            }
        }
        vp.addEventListener('pointerup', finishPointer); vp.addEventListener('pointercancel', finishPointer);

        window.addEventListener('keydown', function (e) {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;
            if (e.code === 'Space') { spaceHeld = true; vp.style.cursor = 'grab'; }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); toggleSearch(true); }
        });
        window.addEventListener('keyup', function (e) { if (e.code === 'Space') { spaceHeld = false; updateViewportModeClass(); } });
    }

    function renderMinimap() {
        var stage = document.getElementById('ffMiniStage'), mm = document.getElementById('ffMinimap');
        if (!stage || !mm) return;
        mm.classList.toggle('hidden', !state.showMinimap);
        if (!state.showMinimap) return;
        var sw = stage.clientWidth || 210, sh = stage.clientHeight || 145, sx = sw / state.worldW, sy = sh / state.worldH;
        var boxes = Array.prototype.slice.call(document.querySelectorAll('#ffRootNode, .ff-chart-node'));
        var html = boxes.map(function (b) {
            var x = (parseFloat(b.style.left) || 0) * sx, y = (parseFloat(b.style.top) || 0) * sy;
            return '<div class="ff-minimap-dot ' + (b.id === 'ffRootNode' ? 'root' : '') + '" style="left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;width:' + Math.max(4, b.offsetWidth * sx).toFixed(1) + 'px;height:' + Math.max(4, b.offsetHeight * sy).toFixed(1) + 'px;"></div>';
        }).join('');
        html += '<div class="ff-minimap-viewbox" id="ffMiniViewbox"></div>';
        stage.innerHTML = html;
        updateMinimapViewbox();
        if (!stage.dataset.wired) {
            stage.dataset.wired = '1';
            var scrubbing = false, scrubPid = null;
            function panFromMiniEvent(e) {
                var r = stage.getBoundingClientRect(), vp = document.getElementById('ffViewport'); if (!vp) return;
                var wx = Math.max(0, Math.min(state.worldW, ((e.clientX - r.left) / (stage.clientWidth || 210)) * state.worldW));
                var wy = Math.max(0, Math.min(state.worldH, ((e.clientY - r.top) / (stage.clientHeight || 145)) * state.worldH));
                state.panX = (vp.clientWidth / 2) - wx * state.zoom; state.panY = (vp.clientHeight / 2) - wy * state.zoom;
                applyViewportTransform();
            }
            stage.addEventListener('pointerdown', function (e) { e.stopPropagation(); scrubbing = true; scrubPid = e.pointerId; try { stage.setPointerCapture(e.pointerId); } catch (err) {} panFromMiniEvent(e); });
            stage.addEventListener('pointermove', function (e) { if (scrubbing && e.pointerId === scrubPid) panFromMiniEvent(e); });
            function endScrub(e) { if (!scrubbing || (e && e.pointerId !== scrubPid)) return; scrubbing = false; scrubPid = null; scheduleSave(); }
            stage.addEventListener('pointerup', endScrub); stage.addEventListener('pointercancel', endScrub);
        }
    }

    function updateMinimapViewbox() {
        var vb = document.getElementById('ffMiniViewbox'), stage = document.getElementById('ffMiniStage'), vp = document.getElementById('ffViewport');
        if (!vb || !stage || !vp) return;
        var sw = stage.clientWidth || 210, sh = stage.clientHeight || 145, sx = sw / state.worldW, sy = sh / state.worldH;
        vb.style.left = Math.max(0, Math.min(sw - 10, (-state.panX / state.zoom) * sx)).toFixed(1) + 'px';
        vb.style.top = Math.max(0, Math.min(sh - 10, (-state.panY / state.zoom) * sy)).toFixed(1) + 'px';
        vb.style.width = Math.max(10, Math.min(sw, (vp.clientWidth / state.zoom) * sx)).toFixed(1) + 'px';
        vb.style.height = Math.max(10, Math.min(sh, (vp.clientHeight / state.zoom) * sy)).toFixed(1) + 'px';
    }

    function updateViewportModeClass() {
        var vp = document.getElementById('ffViewport'); if (!vp) return;
        vp.classList.remove('mode-read', 'mode-select', 'mode-draw'); vp.style.cursor = '';
        if (state.tool === 'read') vp.classList.add('mode-read');
        else if (state.tool === 'select') vp.classList.add('mode-select');
        else if (isInkTool(state.tool) || state.tool === 'eraser') vp.classList.add('mode-draw');
    }

    function setTool(t) {
        state.tool = t;
        if (t !== 'select') selectedItemId = null;
        document.querySelectorAll('#pvToolbar [data-tool]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-tool') === t); });
        var modeBtn = document.getElementById('ffHudModeBtn'), hintEl = document.getElementById('ffHudHint');
        if (modeBtn) {
            if (t === 'read') { modeBtn.textContent = 'Pan Mode'; modeBtn.classList.add('ff-hud-active'); }
            else { modeBtn.textContent = 'Read'; modeBtn.classList.remove('ff-hud-active'); }
        }
        if (hintEl) {
            if (t === 'read') hintEl.innerHTML = 'Read Mode &bull; 2-finger Pinch/Pan &bull; Long-press text to copy';
            else if (isInkTool(t)) hintEl.innerHTML = 'Draw with 1 finger/stylus &bull; 2-finger Pinch/Pan';
            else if (t === 'eraser') hintEl.innerHTML = 'Swipe across ink to erase &bull; 2-finger Pinch/Pan';
            else hintEl.innerHTML = '&#9995; Drag to pan &bull; Pinch or Scroll to zoom';
        }
        updateViewportModeClass(); renderAllInkItems(); updateSelectionUI();
    }
    function toggleTouchReadPan() { setTool(state.tool === 'read' ? 'pan' : 'read'); }
    function setRibbonTab(tab) {
        state.ribbonTab = tab;
        document.querySelectorAll('.pv-ribbon-tab').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-ribbon-tab') === tab); });
        document.querySelectorAll('.pv-ribbon-panel').forEach(function (p) { p.classList.toggle('active', p.getAttribute('data-ribbon-panel') === tab); });
        syncViewportTop();
    }
    function setBgMode(mode) {
        state.bgMode = mode;
        document.body.classList.remove('ff-bg-dot', 'ff-bg-grid', 'ff-bg-white', 'ff-bg-sepia', 'ff-bg-night');
        document.body.classList.add('ff-bg-' + mode);
        document.querySelectorAll('[data-bg]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-bg') === mode); });
        scheduleSave();
    }

    function toggleConnectors() { state.showConnectors = !state.showConnectors; document.getElementById('btnConnectors').classList.toggle('active', state.showConnectors); drawConnectors(); scheduleSave(); }
    function toggleUnlockNodes() {
        state.nodesUnlocked = !state.nodesUnlocked;
        var b = document.getElementById('btnUnlockNodes');
        if (b) { b.classList.toggle('active', state.nodesUnlocked); b.textContent = state.nodesUnlocked ? 'Drag Nodes: ON' : 'Drag Nodes: OFF'; }
        document.querySelectorAll('.ff-node-header').forEach(function (h) { h.classList.toggle('ff-movable', state.nodesUnlocked); });
    }
    function toggleSnap() { state.snapGrid = !state.snapGrid; document.getElementById('btnSnapGrid').classList.toggle('active', state.snapGrid); }
    function toggleMinimap() { state.showMinimap = !state.showMinimap; document.getElementById('btnMinimap').classList.toggle('active', state.showMinimap); renderMinimap(); scheduleSave(); }
    function resetLayout() { state.nodePos = {}; layoutDefaultNodes(true); fitChart(); scheduleSave(); }
    function clearInk() { pushUndo(); state.items = []; renderAllInkItems(); scheduleSave(); }
    function clearAllMarkup() { pushUndo(); state.items = []; state.widgets = []; state.nodePos = {}; renderAllInkItems(); renderWidgets(); layoutDefaultNodes(true); scheduleSave(); }

    function refreshNotesSidebar() {
        var body = document.getElementById('pvSidebarBody'); if (!body) return;
        if (state.sidebarTab === 'branches') {
            var nodes = Array.prototype.slice.call(document.querySelectorAll('.ff-chart-node'));
            var html = '<div class="pv-toc-link" onclick="FreeformApp.focusNode(\'root\')"><strong>&#9733; Chapter Hub Root</strong></div>';
            nodes.forEach(function (n, idx) { html += '<div class="pv-toc-link" onclick="FreeformApp.focusNode(\'' + n.id + '\')">' + (idx + 1) + '. ' + escHtml(n.dataset.title || 'Section') + '</div>'; });
            body.innerHTML = html;
        } else {
            body.innerHTML = state.widgets.length
                ? state.widgets.map(function (w, i) { return '<div class="pv-toc-link" onclick="FreeformApp.panToPoint(' + w.x + ',' + w.y + ')"><strong>' + w.kind.toUpperCase() + ' #' + (i + 1) + '</strong><br><span style="color:#475569; font-weight:400;">' + escHtml((w.text || '').slice(0, 60)) + '</span></div>'; }).join('')
                : '<div style="font-size:12.5px; color:#64748b; padding:10px;">No Sticky Notes yet. Use <strong>Insert &rarr; + Sticky Note</strong>!</div>';
        }
    }
    function panToPoint(wx, wy) { var vp = document.getElementById('ffViewport'); state.zoom = Math.max(0.85, state.zoom); state.panX = Math.round(vp.clientWidth / 2 - wx * state.zoom - 80); state.panY = Math.round(vp.clientHeight / 2 - wy * state.zoom - 60); applyViewportTransform(); }
    function toggleSidebar(force) { state.sidebarOpen = force !== undefined ? force : !state.sidebarOpen; document.getElementById('pvSidebar').classList.toggle('open', state.sidebarOpen); document.getElementById('btnSidebarToggle').classList.toggle('active', state.sidebarOpen); refreshNotesSidebar(); }
    function setSidebarTab(tab) { state.sidebarTab = tab; document.querySelectorAll('.pv-sidebar-tab').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-tab') === tab); }); refreshNotesSidebar(); }

    function toggleSearch(force) { var box = document.getElementById('pvSearchBox'); var open = force !== undefined ? force : !box.classList.contains('open'); box.classList.toggle('open', open); syncViewportTop(); if (open) document.getElementById('pvSearchInput').focus(); }
    function runSearch() {
        var q = (document.getElementById('pvSearchInput').value || '').trim().toLowerCase();
        document.querySelectorAll('.ff-search-hit').forEach(function (e) { e.classList.remove('ff-search-hit'); });
        searchMatches = []; searchIdx = 0;
        if (!q) { document.getElementById('pvSearchCount').textContent = '0 hits'; return; }
        document.querySelectorAll('.ff-chart-node').forEach(function (n) { if (n.textContent.toLowerCase().indexOf(q) !== -1) searchMatches.push(n); });
        document.getElementById('pvSearchCount').textContent = searchMatches.length + ' branch' + (searchMatches.length === 1 ? '' : 'es');
        if (searchMatches.length) focusNode(searchMatches[0].id);
    }
    function stepSearch(dir) { if (!searchMatches.length) return; searchIdx = (searchIdx + dir + searchMatches.length) % searchMatches.length; focusNode(searchMatches[searchIdx].id); }

    function applyNavUI() {
        var tb = document.getElementById('pvToolbar'), btnPin = document.getElementById('btnNavPin'), btnDock = document.getElementById('btnNavDock'), btnCol = document.getElementById('btnNavCollapse');
        if (!tb) return;
        tb.classList.toggle('pv-nav-unpinned', !state.navPinned); tb.classList.toggle('pv-nav-floating', !!state.navFloating); tb.classList.toggle('pv-nav-collapsed', !!state.navCollapsed);
        if (btnPin) { btnPin.classList.toggle('active', !!state.navPinned); btnPin.innerHTML = state.navPinned ? '&#128204; Pinned' : '&#128204; Unpinned'; }
        if (btnDock) btnDock.style.display = state.navFloating ? 'inline-flex' : 'none';
        if (btnCol) btnCol.innerHTML = state.navCollapsed ? '&#9662;' : '&#9652;';
        if (state.navFloating && state.navRect) {
            tb.style.left = state.navRect.left + 'px'; tb.style.top = state.navRect.top + 'px'; tb.style.width = state.navRect.width + 'px'; tb.style.right = 'auto'; tb.style.transform = 'none';
        } else { tb.style.left = ''; tb.style.top = ''; tb.style.width = ''; tb.style.right = ''; tb.style.transform = ''; }
        syncViewportTop();
    }
    function wireNavDragAndResize() {
        var tb = document.getElementById('pvToolbar'), grip = document.getElementById('pvNavDragHandle');
        if (!tb || !grip) return;
        grip.addEventListener('pointerdown', function (e) {
            if (e.target.closest('button')) return;
            if (window.innerWidth <= 680 && !state.navFloating) return;
            var r = tb.getBoundingClientRect(), sx = e.clientX, sy = e.clientY, gPid = e.pointerId;
            state.navFloating = true; state.navRect = { left: r.left, top: r.top, width: r.width }; applyNavUI();
            function onMove(ev) { if (ev.pointerId !== gPid) return; state.navRect.left = Math.max(4, Math.min(window.innerWidth - 180, r.left + (ev.clientX - sx))); state.navRect.top = Math.max(4, Math.min(window.innerHeight - 60, r.top + (ev.clientY - sy))); applyNavUI(); }
            function onUp(ev) { if (ev && ev.pointerId !== gPid) return; window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); scheduleSave(); }
            window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
        });
        grip.addEventListener('dblclick', function () { resetNavPosition(); });
        tb.querySelectorAll('.pv-nav-resize-handle').forEach(function (h) {
            h.addEventListener('pointerdown', function (e) {
                e.stopPropagation();
                var r = tb.getBoundingClientRect(), dir = h.getAttribute('data-resize'), sx = e.clientX;
                state.navFloating = true; state.navRect = { left: r.left, top: r.top, width: r.width }; applyNavUI();
                function onMove(ev) { if (dir === 'e' || dir === 'se') { state.navRect.width = Math.max(480, Math.min(window.innerWidth - state.navRect.left - 8, r.width + (ev.clientX - sx))); applyNavUI(); } }
                function onUp() { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); scheduleSave(); }
                window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp);
            });
        });
    }
    function toggleNavPin() { state.navPinned = !state.navPinned; applyNavUI(); scheduleSave(); }
    function toggleNavCollapse() { state.navCollapsed = !state.navCollapsed; applyNavUI(); scheduleSave(); }
    function resetNavPosition() { state.navFloating = false; state.navPinned = true; state.navRect = null; applyNavUI(); scheduleSave(); }
    function setNavPreset(p) { if (p === 'wide') resetNavPosition(); else { state.navFloating = true; state.navRect = { left: 20, top: 14, width: Math.min(820, window.innerWidth - 40) }; applyNavUI(); } scheduleSave(); }

    var magActive = false;
    function toggleMagnifier() {
        magActive = !magActive;
        var lens = document.getElementById('pvMagnifierLens'), btn = document.getElementById('btnLoupeToggle');
        if (btn) btn.classList.toggle('active', magActive);
        if (lens) lens.classList.toggle('active', magActive);
        if (magActive) {
            var stage = document.getElementById('pvMagnifierStage'), world = document.getElementById('ffWorld');
            if (stage && world) { stage.innerHTML = ''; var clone = world.cloneNode(true); clone.id = 'ffWorldMag'; clone.style.transform = 'none'; stage.appendChild(clone); }
        }
    }
    function updateMagnifierAt(clientX, clientY) {
        var lens = document.getElementById('pvMagnifierLens'), stage = document.getElementById('pvMagnifierStage');
        if (!lens || !stage) return;
        var r = (lens.offsetWidth || 210) / 2; lens.style.left = (clientX - r) + 'px'; lens.style.top = (clientY - r) + 'px';
        var pt = clientToWorld(clientX, clientY);
        stage.style.transform = 'scale(2) translate(' + (r / 2 - pt.x) + 'px, ' + (r / 2 - pt.y) + 'px)';
    }
    window.addEventListener('pointermove', function (e) {
        if (!magActive) return;
        updateMagnifierAt(e.clientX, e.clientY);
    });

    function openSignatureModal() { document.getElementById('pvSigModal').classList.add('open'); wireSigPad(); renderSavedSigs(); }
    function closeSignatureModal() { document.getElementById('pvSigModal').classList.remove('open'); }
    function wireSigPad() {
        var pad = document.getElementById('pvSigPad'); if (!pad || pad.dataset.wired) return;
        pad.dataset.wired = '1'; var ctx = pad.getContext('2d');
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        function sigPt(e) {
            var r = pad.getBoundingClientRect();
            return { x: (e.clientX - r.left) * (pad.width / Math.max(1, r.width)), y: (e.clientY - r.top) * (pad.height / Math.max(1, r.height)) };
        }
        pad.addEventListener('pointerdown', function (e) { sigPadDrawing = true; sigPadEmpty = false; try { pad.setPointerCapture(e.pointerId); } catch (err) {} var p = sigPt(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); });
        pad.addEventListener('pointermove', function (e) { if (!sigPadDrawing) return; var p = sigPt(e); ctx.lineTo(p.x, p.y); ctx.stroke(); });
        function endSig() { sigPadDrawing = false; }
        pad.addEventListener('pointerup', endSig); pad.addEventListener('pointercancel', endSig);
    }
    function clearSigPad() { var pad = document.getElementById('pvSigPad'); pad.getContext('2d').clearRect(0, 0, pad.width, pad.height); sigPadEmpty = true; }
    function saveAndInsertSig() {
        var pad = document.getElementById('pvSigPad'); if (sigPadEmpty) return;
        var dataUrl = pad.toDataURL('image/png'), sigs = [];
        try { sigs = JSON.parse(localStorage.getItem(SIG_KEY) || '[]'); } catch (e) {}
        sigs.unshift(dataUrl); if (sigs.length > 5) sigs.length = 5;
        try { localStorage.setItem(SIG_KEY, JSON.stringify(sigs)); } catch (e) {}
        insertSigDataUrl(dataUrl); closeSignatureModal();
    }
    function insertSigDataUrl(src) { var pt = getViewportCenterWorld(); pushUndo(); state.widgets.push({ id: uid(), kind: 'signature', x: pt.x, y: pt.y, src: src }); renderWidgets(); scheduleSave(); }
    function renderSavedSigs() {
        var box = document.getElementById('pvSigSavedList'), sigs = [];
        try { sigs = JSON.parse(localStorage.getItem(SIG_KEY) || '[]'); } catch (e) {}
        box.innerHTML = sigs.map(function (s, i) { return '<div class="pv-sig-chip" data-sigidx="' + i + '"><img src="' + s + '"></div>'; }).join('');
        box.querySelectorAll('.pv-sig-chip').forEach(function (ch) { ch.addEventListener('click', function () { insertSigDataUrl(sigs[Number(ch.getAttribute('data-sigidx'))]); closeSignatureModal(); }); });
    }

    var saveTimer = null;
    function scheduleSave() {
        var st = document.getElementById('pvSaveStatus'); if (st) st.innerHTML = 'Saving...';
        clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 180);
    }
    function saveNow() {
        var payload = { bgMode: state.bgMode, showConnectors: state.showConnectors, showMinimap: state.showMinimap, zoom: state.zoom, panX: state.panX, panY: state.panY, navPinned: state.navPinned, navCollapsed: state.navCollapsed, items: state.items, widgets: state.widgets, nodePos: state.nodePos };
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(payload)); } catch (e) {}
        try {
            var req = indexedDB.open('CalciumDTFreeformDB', 1);
            req.onupgradeneeded = function (ev) { var db = ev.target.result; if (!db.objectStoreNames.contains('boards')) db.createObjectStore('boards', { keyPath: 'id' }); };
            req.onsuccess = function (ev) { var db = ev.target.result; var tx = db.transaction('boards', 'readwrite'); tx.objectStore('boards').put({ id: STORAGE_KEY, data: payload }); };
        } catch (e) {}
        var st = document.getElementById('pvSaveStatus'); if (st) st.innerHTML = '&#10003; Saved locally';
    }
    function loadSavedState(cb) {
        var loaded = null;
        try { var raw = localStorage.getItem(STORAGE_KEY); if (raw) loaded = JSON.parse(raw); } catch (e) {}
        if (loaded) {
            if (loaded.bgMode) state.bgMode = loaded.bgMode;
            if (typeof loaded.showConnectors === 'boolean') state.showConnectors = loaded.showConnectors;
            if (typeof loaded.showMinimap === 'boolean') state.showMinimap = loaded.showMinimap;
            if (typeof loaded.zoom === 'number') state.zoom = loaded.zoom;
            if (typeof loaded.panX === 'number') state.panX = loaded.panX;
            if (typeof loaded.panY === 'number') state.panY = loaded.panY;
            if (typeof loaded.navPinned === 'boolean') state.navPinned = loaded.navPinned;
            if (typeof loaded.navCollapsed === 'boolean') state.navCollapsed = loaded.navCollapsed;
            if (Array.isArray(loaded.items)) state.items = loaded.items;
            if (Array.isArray(loaded.widgets)) state.widgets = loaded.widgets;
            if (loaded.nodePos) state.nodePos = loaded.nodePos;
        }
        cb();
    }

    function init() {
        var nodes = Array.prototype.slice.call(document.querySelectorAll('.ff-chart-node'));
        injectStudioShell(nodes);
        wireNavDragAndResize();

        document.querySelectorAll('.pv-color-swatch').forEach(function (sw) {
            sw.addEventListener('click', function () {
                document.querySelectorAll('.pv-color-swatch').forEach(function (x) { x.classList.remove('active'); });
                sw.classList.add('active'); state.color = sw.getAttribute('data-color');
            });
        });
        var cp = document.getElementById('ffColorPicker'); if (cp) cp.addEventListener('input', function () { state.color = cp.value; });
        document.querySelectorAll('.pv-sticky-swatch').forEach(function (sw) {
            sw.addEventListener('click', function () {
                document.querySelectorAll('.pv-sticky-swatch').forEach(function (x) { x.classList.remove('active'); });
                sw.classList.add('active'); state.stickyColor = sw.getAttribute('data-sc');
            });
        });
        document.querySelectorAll('[data-jump-node]').forEach(function (btn) {
            btn.addEventListener('click', function () { focusNode(btn.getAttribute('data-jump-node')); });
        });

        loadSavedState(function () {
            var hadSaved = !!localStorage.getItem(STORAGE_KEY);
            applyNavUI(); setBgMode(state.bgMode); layoutDefaultNodes(false);
            wireNodeDragging(); wireViewportEvents(); renderAllInkItems(); renderWidgets();
            if (hadSaved) applyViewportTransform(); else fitChart();
            function onViewportChange() { syncViewportTop(); updateMinimapViewbox(); }
            window.addEventListener('resize', onViewportChange);
            window.addEventListener('orientationchange', function () { setTimeout(onViewportChange, 120); });
            if (window.visualViewport) window.visualViewport.addEventListener('resize', onViewportChange);
        });
    }

    window.FreeformApp = {
        setRibbonTab: setRibbonTab, setTool: setTool, toggleTouchReadPan: toggleTouchReadPan, deleteSelectedInk: deleteSelectedInk, setBgMode: setBgMode,
        setStrokeWidth: function (v) { state.strokeWidth = Number(v); },
        setOpacity: function (v) { state.opacity = Number(v) / 100; },
        stepZoom: stepZoom, setZoom: setZoom, fitChart: fitChart, focusNode: focusNode, panToPoint: panToPoint,
        toggleSidebar: toggleSidebar, setSidebarTab: setSidebarTab, toggleSearch: toggleSearch, runSearch: runSearch, stepSearch: stepSearch,
        toggleConnectors: toggleConnectors, toggleUnlockNodes: toggleUnlockNodes, toggleSnap: toggleSnap, toggleMinimap: toggleMinimap,
        resetLayout: resetLayout, clearInk: clearInk, clearAllMarkup: clearAllMarkup,
        addStickyHere: addStickyHere, addTextboxHere: addTextboxHere, addStampHere: addStampHere,
        openSignatureModal: openSignatureModal, closeSignatureModal: closeSignatureModal, clearSigPad: clearSigPad, saveAndInsertSig: saveAndInsertSig,
        toggleMagnifier: toggleMagnifier, toggleNavPin: toggleNavPin, toggleNavCollapse: toggleNavCollapse, resetNavPosition: resetNavPosition, setNavPreset: setNavPreset,
        undo: undo, redo: redo
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
