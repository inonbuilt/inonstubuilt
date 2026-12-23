/* ==========================================================================
   Calcium Notes — CA Final Audit Quick Notes: Apple Freeform Big-Chart Engine
   ========================================================================== */
(function () {
    'use strict';

    var AUDIT_QUICK_CHAPTERS = [
        { file: 'quality_control_quick.html', title: 'Ch 01: Quality Control' },
        { file: 'general_principles_quick.html', title: 'Ch 02: General Principles' },
        { file: 'audit_planning_quick.html', title: 'Ch 03: Audit Planning' },
        { file: 'risk_materiality_quick.html', title: 'Ch 04: Risk & Materiality' },
        { file: 'audit_evidence_quick.html', title: 'Ch 05: Audit Evidence' },
        { file: 'completion_review_quick.html', title: 'Ch 06: Completion & Review' },
        { file: 'caro_quick.html', title: 'Ch 07: CARO & Reporting' },
        { file: 'specialised_areas_quick.html', title: 'Ch 08: Specialised Areas' },
        { file: 'related_services_quick.html', title: 'Ch 09: Related Services' },
        { file: 'review_engagements_quick.html', title: 'Ch 10: Review Engagements' },
        { file: 'prospective_assurance_quick.html', title: 'Ch 11: Prospective Info' },
        { file: 'digital_auditing_quick.html', title: 'Ch 12: Digital Auditing' },
        { file: 'group_audits_quick.html', title: 'Ch 13: Group Audits' },
        { file: 'bank_audit_quick.html', title: 'Ch 14(U1): Bank Audit' },
        { file: 'nbfc_audit_quick.html', title: 'Ch 14(U2): NBFC Audit' },
        { file: 'psu_audit_quick.html', title: 'Ch 15: PSU Audit' },
        { file: 'internal_audit_quick.html', title: 'Ch 16: Internal Audit' },
        { file: 'due_diligence_forensic_quick.html', title: 'Ch 17: Forensic & DD' },
        { file: 'esg_sdg_assurance_quick.html', title: 'Ch 18: SDG & ESG Assurance' },
        { file: 'professional_ethics_quick.html', title: 'Ch 19: Professional Ethics' }
    ];

    function getCurrentFileName() {
        var p = (window.location.pathname || '').split('/').pop() || 'quality_control_quick.html';
        return p.split('?')[0].split('#')[0];
    }

    var CUR_FILE = getCurrentFileName();
    var SLUG = CUR_FILE.replace(/[^a-z0-9_]/gi, '_');
    var STORAGE_KEY = 'calcium_audit_ff_' + SLUG + '_v1';
    var SIG_KEY = 'calcium_audit_ff_signatures_v1';

    var state = {
        tool: 'pan',       // pan | read | select | pencil | pen | highlighter | texthl | eraser | rect | diamond | circle | arrow | line | callout | star | sticky | textbox | stamp
        color: '#111111',
        stickyColor: '#fef08a',
        strokeWidth: 3,
        opacity: 1,
        zoom: 0.72,
        panX: 40,
        panY: 20,
        bgMode: 'dot',     // dot | grid | white | sepia | night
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
        items: [],         // SVG vectors (ink/shape)
        widgets: [],       // HTML floating objects (sticky, textbox, stamp, sigimg)
        nodePos: {},       // custom dragged positions by node id
        undoStack: [],
        redoStack: [],
        bookmarks: [],
        activeStampText: 'IMP',
        worldW: 3600,
        worldH: 2600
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

    function uid() {
        return 'ff_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
    }

    function snapVal(v) {
        return state.snapGrid ? Math.round(v / 20) * 20 : Math.round(v);
    }

    function escHtml(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    // ==================== SHELL INJECTION ====================
    function injectStudioShell(nodes) {
        var chIdx = -1;
        for (var i = 0; i < AUDIT_QUICK_CHAPTERS.length; i++) {
            if (AUDIT_QUICK_CHAPTERS[i].file === CUR_FILE) { chIdx = i; break; }
        }
        var prevChap = chIdx > 0 ? AUDIT_QUICK_CHAPTERS[chIdx - 1] : null;
        var nextChap = (chIdx >= 0 && chIdx < AUDIT_QUICK_CHAPTERS.length - 1) ? AUDIT_QUICK_CHAPTERS[chIdx + 1] : null;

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
                        '<span>Audit Freeform Quick Chart Studio</span>' +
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
                    '<!-- HOME TAB -->' +
                    '<div class="pv-ribbon-panel active" data-ribbon-panel="home">' +
                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<button type="button" class="pv-btn pill" id="btnSidebarToggle" onclick="FreeformApp.toggleSidebar()">&#128506; Map</button>' +
                                '<button type="button" class="pv-btn pill" onclick="FreeformApp.fitChart()" title="Fit Entire Chapter Chart in Screen">&#9974; Fit Chart</button>' +
                                '<button type="button" class="pv-btn" onclick="FreeformApp.focusNode(\'root\')" title="Center Chapter Root">Root</button>' +
                                '<select id="ffBranchSelect" onchange="FreeformApp.focusNode(this.value)" style="border:1px solid #cbd5e1; border-radius:6px; height:27px; font-size:12px; font-weight:600; max-width:190px; background:#fff; color:#0f172a; padding:0 6px;">' + branchOpts + '</select>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Chart Navigation</div>' +
                        '</div>' +

                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn active" data-tool="pan" onclick="FreeformApp.setTool(\'pan\')" title="Pan Board (Space+Drag)">&#9995; Pan</button>' +
                                    '<button type="button" class="pv-btn" data-tool="read" onclick="FreeformApp.setTool(\'read\')" title="Read &amp; Select Text (R)">Read</button>' +
                                    '<button type="button" class="pv-btn" data-tool="select" onclick="FreeformApp.setTool(\'select\')" title="Select Ink/Shapes or Delete (S)">Select</button>' +
                                    '<button type="button" class="pv-btn" data-tool="pencil" onclick="FreeformApp.setTool(\'pencil\')" title="Pencil (P)">Pencil</button>' +
                                    '<button type="button" class="pv-btn" data-tool="pen" onclick="FreeformApp.setTool(\'pen\')" title="Pen (D)">Pen</button>' +
                                    '<button type="button" class="pv-btn" data-tool="highlighter" onclick="FreeformApp.setTool(\'highlighter\')" title="Marker Highlighter (M)">Marker</button>' +
                                    '<button type="button" class="pv-btn" data-tool="eraser" onclick="FreeformApp.setTool(\'eraser\')" title="Eraser (E)">Eraser</button>' +
                                '</div>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Board &amp; Ink Tools</div>' +
                        '</div>' +

                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<button type="button" class="pv-color-swatch active" data-color="#111111" style="background:#111111;" title="Black Ink"></button>' +
                                '<button type="button" class="pv-color-swatch" data-color="#1d4ed8" style="background:#1d4ed8;" title="Royal Blue"></button>' +
                                '<button type="button" class="pv-color-swatch" data-color="#dc2626" style="background:#dc2626;" title="Crimson Red"></button>' +
                                '<button type="button" class="pv-color-swatch" data-color="#059669" style="background:#059669;" title="Emerald Green"></button>' +
                                '<button type="button" class="pv-color-swatch" data-color="#d97706" style="background:#d97706;" title="Amber"></button>' +
                                '<button type="button" class="pv-color-swatch" data-color="#7c3aed" style="background:#7c3aed;" title="Purple"></button>' +
                                '<button type="button" class="pv-color-swatch" data-color="#fde047" style="background:#fde047;" title="Yellow HL"></button>' +
                                '<input type="color" class="pv-color-custom" id="ffColorPicker" value="#1d4ed8" title="Custom Color">' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn" id="btnUndo" onclick="FreeformApp.undo()" disabled title="Undo (Ctrl+Z)">&#8630;</button>' +
                                    '<button type="button" class="pv-btn" id="btnRedo" onclick="FreeformApp.redo()" disabled title="Redo (Ctrl+Y)">&#8631;</button>' +
                                '</div>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Color &amp; History</div>' +
                        '</div>' +

                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn" onclick="FreeformApp.stepZoom(-0.14)" title="Zoom Out">&#8722;</button>' +
                                    '<span class="pv-zoom-label" id="ffZoomLabel" onclick="FreeformApp.setZoom(1)" title="Reset 100%">72%</span>' +
                                    '<button type="button" class="pv-btn" onclick="FreeformApp.stepZoom(0.14)" title="Zoom In">+</button>' +
                                '</div>' +
                                '<button type="button" class="pv-btn pill" id="btnSearchToggle" onclick="FreeformApp.toggleSearch()">Find</button>' +
                                '<button type="button" class="pv-btn pill" id="btnLoupeToggle" onclick="FreeformApp.toggleMagnifier()">&#128269; Loupe</button>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Zoom &amp; Inspect</div>' +
                        '</div>' +
                    '</div>' +

                    '<!-- DRAW TAB -->' +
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

                    '<!-- INSERT (FREEFORM) TAB -->' +
                    '<div class="pv-ribbon-panel" data-ribbon-panel="insert">' +
                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<button type="button" class="pv-btn pill" onclick="FreeformApp.addStickyHere()">&#128221; + Sticky Note</button>' +
                                '<button type="button" class="pv-sticky-swatch active" data-sc="#fef08a" style="background:#fef08a;" title="Yellow"></button>' +
                                '<button type="button" class="pv-sticky-swatch" data-sc="#fbcfe8" style="background:#fbcfe8;" title="Pink"></button>' +
                                '<button type="button" class="pv-sticky-swatch" data-sc="#bbf7d0" style="background:#bbf7d0;" title="Mint"></button>' +
                                '<button type="button" class="pv-sticky-swatch" data-sc="#bae6fd" style="background:#bae6fd;" title="Sky"></button>' +
                                '<button type="button" class="pv-sticky-swatch" data-sc="#e9d5ff" style="background:#e9d5ff;" title="Lavender"></button>' +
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
                                    '<button type="button" class="pv-btn" data-tool="arrow" onclick="FreeformApp.setTool(\'arrow\')">&#8599; Arrow Connector</button>' +
                                    '<button type="button" class="pv-btn" data-tool="line" onclick="FreeformApp.setTool(\'line\')">&#9585; Line</button>' +
                                '</div>' +
                                '<button type="button" class="pv-btn pill" onclick="FreeformApp.addStampHere(\'IMP\')">IMP</button>' +
                                '<button type="button" class="pv-btn pill" onclick="FreeformApp.addStampHere(\'EXAM TRAP\')">TRAP</button>' +
                                '<button type="button" class="pv-btn pill" onclick="FreeformApp.addStampHere(\'REVISED\')">&#10003;</button>' +
                                '<button type="button" class="pv-btn pill" onclick="FreeformApp.openSignatureModal()">&#9997; Sign</button>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Connectors, Stamps &amp; Sign</div>' +
                        '</div>' +
                    '</div>' +

                    '<!-- VIEW & BOARD TAB -->' +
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
                    '<input type="text" id="pvSearchInput" placeholder="Find inside chapter chart..." oninput="FreeformApp.runSearch()">' +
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

    // ==================== CHART LAYOUT & CONNECTORS ====================
    function layoutDefaultNodes(forceReset) {
        var root = document.getElementById('ffRootNode');
        var banner = document.getElementById('ffFlowBanner');
        var nodes = Array.prototype.slice.call(document.querySelectorAll('.ff-chart-node'));
        var world = document.getElementById('ffWorld');
        if (!root || !world) return;

        var cols = nodes.length <= 4 ? 2 : 3;
        var colW = nodes.length <= 4 ? 660 : 600;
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

        var isSeqFlow = document.body && document.body.getAttribute('data-sequential-flow') === '1';

        if (isSeqFlow) {
            // Strict number-wise row-by-row grid (01 -> 02 -> 03, then next row)
            var rowY = startY;
            for (var r = 0; r < nodes.length; r += cols) {
                var rowMaxH = 0;
                for (var c = 0; c < cols && (r + c) < nodes.length; c++) {
                    var n = nodes[r + c];
                    n.style.width = colW + 'px';
                    var h = n.offsetHeight || 360;
                    if (h > rowMaxH) rowMaxH = h;
                    var x = marginX + c * (colW + gapX);
                    var y = rowY;
                    if (!forceReset && state.nodePos[n.id]) {
                        n.style.left = state.nodePos[n.id].x + 'px';
                        n.style.top = state.nodePos[n.id].y + 'px';
                    } else {
                        n.style.left = Math.round(x) + 'px';
                        n.style.top = Math.round(y) + 'px';
                    }
                }
                rowY += rowMaxH + gapY + 14;
            }
        } else {
            // Balance columns using shortest-column-first placement so tall tables (like CARO 21 clauses) never overlap!
            var colY = [];
            for (var c = 0; c < cols; c++) colY.push(startY);

            nodes.forEach(function (n) {
                n.style.width = colW + 'px';
                var h = n.offsetHeight || 360;
                // pick shortest column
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
        }

        updateWorldBounds();
        drawConnectors();
    }

    function updateWorldBounds() {
        var world = document.getElementById('ffWorld');
        if (!world) return;
        var allBoxes = Array.prototype.slice.call(world.querySelectorAll('#ffRootNode, #ffFlowBanner, .ff-chart-node'));
        var maxX = 2400, maxY = 1800;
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
            cx: x + el.offsetWidth / 2,
            cy: y + el.offsetHeight / 2,
            topX: x + el.offsetWidth / 2,
            topY: y,
            botX: x + el.offsetWidth / 2,
            botY: y + el.offsetHeight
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

        var isSeqFlow = document.body && document.body.getAttribute('data-sequential-flow') === '1';

        if (isSeqFlow) {
            if (banner) {
                parts.push('<path d="M ' + rb.botX + ' ' + rb.botY + ' L ' + bb.topX + ' ' + bb.topY + '" stroke="#1d4ed8" stroke-width="3" fill="none" marker-end="url(#ffArrowHead)"/>');
            }
            if (nodes.length > 0) {
                var n0 = boxCenter(nodes[0]);
                var startEl = banner ? bb : rb;
                var midY0 = startEl.botY + (n0.topY - startEl.botY) * 0.5;
                parts.push('<path d="M ' + startEl.botX + ' ' + startEl.botY + ' L ' + startEl.botX + ' ' + midY0 + ' L ' + n0.topX + ' ' + midY0 + ' L ' + n0.topX + ' ' + (n0.topY - 6) + '" stroke="#2563eb" stroke-width="2.6" fill="none" marker-end="url(#ffArrowHead)"/>');
            }
            for (var i = 0; i < nodes.length - 1; i++) {
                var aEl = nodes[i], bEl = nodes[i + 1];
                var ax = parseFloat(aEl.style.left) || 0, ay = parseFloat(aEl.style.top) || 0;
                var aw = aEl.offsetWidth, ah = aEl.offsetHeight;
                var bx = parseFloat(bEl.style.left) || 0, by = parseFloat(bEl.style.top) || 0;
                var bw = bEl.offsetWidth, bh = bEl.offsetHeight;
                var col = colors[i % colors.length];
                // Same row (next card is to the right)
                if (bx > ax + aw * 0.5 && Math.abs(by - ay) < 120) {
                    var yMid = Math.round(ay + Math.min(ah, bh) * 0.35);
                    parts.push('<path d="M ' + (ax + aw) + ' ' + yMid + ' L ' + (bx - 6) + ' ' + yMid + '" stroke="' + col + '" stroke-width="2.6" fill="none" marker-end="url(#ffArrowHead)"/>');
                } else {
                    // Row wrap: route cleanly through the gap between rows
                    var startX = Math.round(ax + aw / 2);
                    var startY = Math.round(ay + ah);
                    var endX = Math.round(bx + bw / 2);
                    var endY = Math.round(by - 6);
                    var channelY = Math.round(startY + Math.max(24, (by - startY) * 0.5));
                    parts.push('<path d="M ' + startX + ' ' + startY + ' L ' + startX + ' ' + channelY + ' L ' + endX + ' ' + channelY + ' L ' + endX + ' ' + endY + '" stroke="' + col + '" stroke-width="2.6" fill="none" marker-end="url(#ffArrowHead)"/>');
                }
            }
        } else {
            if (banner) {
                parts.push('<path d="M ' + rb.botX + ' ' + rb.botY + ' L ' + bb.topX + ' ' + bb.topY + '" stroke="#1d4ed8" stroke-width="3.5" fill="none" marker-end="url(#ffArrowHead)"/>');
            }

            nodes.forEach(function (n, idx) {
                var nb = boxCenter(n);
                var col = colors[idx % colors.length];
                var srcX = bb.botX;
                var srcY = bb.botY;
                var midY = srcY + (nb.topY - srcY) * 0.55;
                var d = 'M ' + srcX + ' ' + srcY + ' C ' + srcX + ' ' + midY + ', ' + nb.topX + ' ' + midY + ', ' + nb.topX + ' ' + (nb.topY - 4);
                parts.push('<path d="' + d + '" stroke="' + col + '" stroke-width="2.6" stroke-opacity="0.72" fill="none"/>');
                parts.push('<circle cx="' + nb.topX + '" cy="' + (nb.topY - 2) + '" r="5" fill="' + col + '"/>');
                parts.push('<circle cx="' + srcX + '" cy="' + srcY + '" r="4.5" fill="#1e3a8a"/>');
            });
        }

        svg.innerHTML = parts.join('');
        renderMinimap();
    }

    // ==================== PAN & ZOOM ====================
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
            var x = parseFloat(el.style.left) || 0;
            var y = parseFloat(el.style.top) || 0;
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x + el.offsetWidth);
            maxY = Math.max(maxY, y + el.offsetHeight);
        });
        var cw = Math.max(400, maxX - minX + 100);
        var ch = Math.max(300, maxY - minY + 100);
        var vw = vp.clientWidth || window.innerWidth;
        var vh = vp.clientHeight || (window.innerHeight - 120);
        var z = Math.min(vw / cw, vh / ch, 0.96);
        z = Math.max(0.12, Math.round(z * 100) / 100);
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

    function stepZoom(delta) {
        setZoom(Math.round((state.zoom + delta) * 100) / 100);
    }

    function focusNode(nodeId) {
        var el = nodeId === 'root' ? document.getElementById('ffRootNode') : document.getElementById(nodeId);
        var vp = document.getElementById('ffViewport');
        if (!el || !vp) return;
        var vw = vp.clientWidth || window.innerWidth;
        var vh = vp.clientHeight || (window.innerHeight - 100);
        var desired = nodeId === 'root' ? 0.92 : 1.0;
        var fitW = (vw - 24) / Math.max(200, el.offsetWidth || 600);
        var targetZoom = Math.round(Math.max(0.18, Math.min(desired, fitW)) * 100) / 100;
        var x = parseFloat(el.style.left) || 0;
        var y = parseFloat(el.style.top) || 0;
        state.zoom = targetZoom;
        state.panX = Math.round((vw - el.offsetWidth * targetZoom) / 2 - x * targetZoom);
        var scaledH = el.offsetHeight * targetZoom;
        state.panY = scaledH < vh - 40
            ? Math.round(Math.max(20, Math.min(36, (vh - scaledH) / 2)) - y * targetZoom)
            : Math.round(20 - y * targetZoom);
        applyViewportTransform();
        el.classList.add('ff-search-hit');
        setTimeout(function () { el.classList.remove('ff-search-hit'); }, 950);
        if (window.innerWidth <= 900 && state.sidebarOpen) toggleSidebar(false);
    }

    function syncViewportTop() {
        var tb = document.getElementById('pvToolbar');
        var vp = document.getElementById('ffViewport');
        var sb = document.getElementById('pvSidebar');
        if (!tb || !vp) return;
        var topOffset = (!state.navFloating && state.navPinned) ? tb.offsetHeight : 0;
        vp.style.top = topOffset + 'px';
        if (sb) sb.style.top = topOffset + 'px';
    }

    // ==================== NODE DRAGGING (FREEFORM ARRANGE) ====================
    function wireNodeDragging() {
        var allBoxes = Array.prototype.slice.call(document.querySelectorAll('#ffRootNode, #ffFlowBanner, .ff-chart-node'));
        allBoxes.forEach(function (box) {
            var handle = box.querySelector('.ff-node-header') || box;
            var isWholeCard = (box.id === 'ffRootNode' || box.id === 'ffFlowBanner');
            handle.addEventListener('pointerdown', function (e) {
                if (!state.nodesUnlocked || isInkTool(state.tool) || state.tool === 'read' || state.tool === 'eraser') return;
                if (e.target.closest('button, a, select, input')) return;
                if (isWholeCard && state.tool !== 'select' && !e.altKey) return;
                if (state.tool !== 'pan' && state.tool !== 'select') return;
                if (activePointers.size > 1 || pinchState || Date.now() < justPinchedUntil) return;
                e.stopPropagation();
                var dragPid = e.pointerId;
                var startClientX = e.clientX, startClientY = e.clientY;
                var origX = parseFloat(box.style.left) || 0;
                var origY = parseFloat(box.style.top) || 0;
                var moved = false;

                function cleanup() {
                    window.removeEventListener('pointermove', onMove);
                    window.removeEventListener('pointerup', onUp);
                    window.removeEventListener('pointercancel', onUp);
                    if (activeNodeDragCancel === cancelDrag) activeNodeDragCancel = null;
                }
                function cancelDrag() {
                    cleanup();
                    if (moved) { box.style.left = origX + 'px'; box.style.top = origY + 'px'; drawConnectors(); }
                }
                activeNodeDragCancel = cancelDrag;

                function onMove(ev) {
                    if (ev.pointerId !== dragPid) return;
                    if (activePointers.size > 1 || pinchState) { cancelDrag(); return; }
                    var dx = (ev.clientX - startClientX) / state.zoom;
                    var dy = (ev.clientY - startClientY) / state.zoom;
                    if (!moved && Math.hypot(ev.clientX - startClientX, ev.clientY - startClientY) < 6) return;
                    moved = true;
                    box.style.left = Math.max(20, snapVal(origX + dx)) + 'px';
                    box.style.top = Math.max(20, snapVal(origY + dy)) + 'px';
                    drawConnectors();
                }

                function onUp(ev) {
                    if (ev && ev.pointerId !== undefined && ev.pointerId !== dragPid) return;
                    cleanup();
                    if (moved) {
                        state.nodePos[box.id] = { x: parseFloat(box.style.left), y: parseFloat(box.style.top) };
                        updateWorldBounds();
                        drawConnectors();
                        scheduleSave();
                    }
                }
                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
                window.addEventListener('pointercancel', onUp);
            });
        });
    }

    // ==================== INK, SHAPES & FREEFORM WIDGETS ====================
    function isInkTool(t) {
        return ['pencil', 'pen', 'highlighter', 'rect', 'diamond', 'circle', 'arrow', 'line', 'callout', 'star'].indexOf(t) !== -1;
    }

    function createSvgEl(tag, attrs) {
        var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
        for (var k in attrs) {
            if (Object.prototype.hasOwnProperty.call(attrs, k)) el.setAttribute(k, attrs[k]);
        }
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
        var el = null;
        var op = item.opacity !== undefined ? item.opacity : 1;
        if (item.type === 'path') {
            el = createSvgEl('path', {
                d: item.d,
                stroke: item.color,
                'stroke-width': item.width,
                'stroke-linecap': 'round',
                'stroke-linejoin': 'round',
                fill: 'none',
                'stroke-opacity': op
            });
        } else if (item.type === 'rect') {
            el = createSvgEl('rect', {
                x: item.x, y: item.y, width: item.w, height: item.h, rx: 10,
                stroke: item.color, 'stroke-width': item.width,
                fill: item.color, 'fill-opacity': 0.10, 'stroke-opacity': op
            });
        } else if (item.type === 'circle') {
            el = createSvgEl('ellipse', {
                cx: item.x + item.w / 2, cy: item.y + item.h / 2,
                rx: Math.abs(item.w / 2), ry: Math.abs(item.h / 2),
                stroke: item.color, 'stroke-width': item.width,
                fill: item.color, 'fill-opacity': 0.10, 'stroke-opacity': op
            });
        } else if (item.type === 'diamond') {
            var cx = item.x + item.w / 2, cy = item.y + item.h / 2;
            var pts = cx + ',' + item.y + ' ' + (item.x + item.w) + ',' + cy + ' ' + cx + ',' + (item.y + item.h) + ' ' + item.x + ',' + cy;
            el = createSvgEl('polygon', {
                points: pts, stroke: item.color, 'stroke-width': item.width,
                fill: item.color, 'fill-opacity': 0.12, 'stroke-opacity': op
            });
        } else if (item.type === 'star') {
            var scx = item.x + item.w / 2, scy = item.y + item.h / 2;
            var rx = Math.max(12, item.w / 2), ry = Math.max(12, item.h / 2);
            var spts = [];
            for (var i = 0; i < 10; i++) {
                var a = -Math.PI / 2 + (i * Math.PI) / 5;
                var rScale = (i % 2 === 0) ? 1 : 0.45;
                spts.push(Math.round(scx + Math.cos(a) * rx * rScale) + ',' + Math.round(scy + Math.sin(a) * ry * rScale));
            }
            el = createSvgEl('polygon', {
                points: spts.join(' '), stroke: item.color, 'stroke-width': item.width,
                fill: item.color, 'fill-opacity': 0.18, 'stroke-opacity': op
            });
        } else if (item.type === 'callout') {
            var bx = item.x, by = item.y, bw = Math.max(60, item.w), bh = Math.max(40, item.h);
            var cd = 'M ' + (bx + 12) + ' ' + by + ' H ' + (bx + bw - 12) + ' Q ' + (bx + bw) + ' ' + by + ' ' + (bx + bw) + ' ' + (by + 12) +
                ' V ' + (by + bh - 12) + ' Q ' + (bx + bw) + ' ' + (by + bh) + ' ' + (bx + bw - 12) + ' ' + (by + bh) +
                ' H ' + (bx + 42) + ' L ' + (bx + 18) + ' ' + (by + bh + 22) + ' L ' + (bx + 24) + ' ' + (by + bh) +
                ' H ' + (bx + 12) + ' Q ' + bx + ' ' + (by + bh) + ' ' + bx + ' ' + (by + bh - 12) +
                ' V ' + (by + 12) + ' Q ' + bx + ' ' + by + ' ' + (bx + 12) + ' ' + by + ' Z';
            el = createSvgEl('path', {
                d: cd, stroke: item.color, 'stroke-width': item.width,
                fill: item.color, 'fill-opacity': 0.12, 'stroke-opacity': op
            });
        } else if (item.type === 'line' || item.type === 'arrow') {
            el = createSvgEl('line', {
                x1: item.x1, y1: item.y1, x2: item.x2, y2: item.y2,
                stroke: item.color, 'stroke-width': Math.max(2.5, item.width),
                'stroke-linecap': 'round', 'stroke-opacity': op
            });
            if (item.type === 'arrow') el.setAttribute('marker-end', 'url(#ffUserArrow)');
        }
        if (el) {
            el.setAttribute('data-item-id', item.id);
            el.style.cursor = state.tool === 'eraser' || state.tool === 'select' ? 'pointer' : 'inherit';
            if (selectedItemId === item.id) el.classList.add('ff-selected-ink');
            el.addEventListener('pointerdown', function (ev) {
                if (activePointers.size > 1 || pinchState) return;
                if (state.tool === 'eraser') {
                    ev.stopPropagation();
                    pushUndo();
                    eraserUndoPushed = true;
                    isErasing = true;
                    state.items = state.items.filter(function (x) { return x.id !== item.id; });
                    renderAllInkItems();
                    scheduleSave();
                } else if (state.tool === 'select') {
                    ev.stopPropagation();
                    selectedItemId = (selectedItemId === item.id) ? null : item.id;
                    renderAllInkItems();
                    updateSelectionUI();
                }
            });
            el.addEventListener('dblclick', function (ev) {
                if (state.tool === 'select') {
                    ev.stopPropagation();
                    pushUndo();
                    state.items = state.items.filter(function (x) { return x.id !== item.id; });
                    if (selectedItemId === item.id) selectedItemId = null;
                    renderAllInkItems();
                    updateSelectionUI();
                    scheduleSave();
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
        renderAllInkItems();
        updateSelectionUI();
        scheduleSave();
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
        renderAllInkItems();
        scheduleSave();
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
                el.style.left = w.x + 'px';
                el.style.top = w.y + 'px';
                el.style.width = (w.w || 220) + 'px';
                el.style.height = (w.h || 160) + 'px';
                el.style.background = w.color || '#fef08a';
                el.innerHTML = '<div class="ff-sticky-head"><span>&#128221; Note</span><button type="button" class="ff-sticky-del" title="Delete">&times;</button></div>' +
                    '<textarea class="ff-sticky-body" placeholder="Type quick reminder...">' + escHtml(w.text || '') + '</textarea>' +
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
                el.style.left = w.x + 'px';
                el.style.top = w.y + 'px';
                el.innerHTML = '<div class="ff-textbox-drag"><span>&#8942;&#8942; Text</span><button type="button" class="ff-sticky-del">&times;</button></div>' +
                    '<div class="ff-textbox-input" contenteditable="true">' + escHtml(w.text || 'Double-click to type...') + '</div>';
                var inp = el.querySelector('.ff-textbox-input');
                inp.addEventListener('input', function () { w.text = inp.innerText; scheduleSave(); });
                el.querySelector('.ff-sticky-del').addEventListener('click', function () { deleteWidget(w.id); });
                makeWidgetDraggable(el, el.querySelector('.ff-textbox-drag'), w);
            } else if (w.kind === 'stamp') {
                el = document.createElement('div');
                el.className = 'ff-stamp-item';
                el.style.left = w.x + 'px';
                el.style.top = w.y + 'px';
                el.textContent = w.text || 'IMP';
                el.title = 'Drag to move \u2022 Double-click to remove';
                el.addEventListener('dblclick', function () { deleteWidget(w.id); });
                makeWidgetDraggable(el, el, w);
            } else if (w.kind === 'signature') {
                el = document.createElement('div');
                el.style.position = 'absolute';
                el.style.left = w.x + 'px';
                el.style.top = w.y + 'px';
                el.style.pointerEvents = 'auto';
                el.style.cursor = 'grab';
                el.innerHTML = '<img src="' + w.src + '" style="max-width:200px; height:auto; display:block;" title="Drag to move \u2022 Double-click to delete">';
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
                el.style.left = w.x + 'px';
                el.style.top = w.y + 'px';
            }
            function onUp(ev) {
                if (ev && ev.pointerId !== dPid) return;
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                window.removeEventListener('pointercancel', onUp);
                if (moved) scheduleSave();
                else if ((w.kind === 'stamp' || w.kind === 'signature') && Date.now() - tapStartAt < 260) {
                    if (state.tool === 'eraser') deleteWidget(w.id);
                    else if (handle._lastTapAt && Date.now() - handle._lastTapAt < 320) { handle._lastTapAt = 0; deleteWidget(w.id); }
                    else handle._lastTapAt = Date.now();
                }
            }
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
            window.addEventListener('pointercancel', onUp);
        });
    }

    function deleteWidget(id) {
        pushUndo();
        state.widgets = state.widgets.filter(function (w) { return w.id !== id; });
        renderWidgets();
        scheduleSave();
    }

    function getViewportCenterWorld() {
        var vp = document.getElementById('ffViewport');
        return {
            x: Math.round(((vp.clientWidth / 2) - state.panX) / state.zoom - 90),
            y: Math.round(((vp.clientHeight / 2) - state.panY) / state.zoom - 60)
        };
    }

    function addStickyHere() {
        var pt = getViewportCenterWorld();
        pushUndo();
        state.widgets.push({ id: uid(), kind: 'sticky', x: pt.x, y: pt.y, w: 220, h: 165, color: state.stickyColor, text: '' });
        renderWidgets();
        scheduleSave();
    }

    function addTextboxHere() {
        var pt = getViewportCenterWorld();
        pushUndo();
        state.widgets.push({ id: uid(), kind: 'textbox', x: pt.x, y: pt.y, text: 'Key Revision Point' });
        renderWidgets();
        scheduleSave();
    }

    function addStampHere(txt) {
        var pt = getViewportCenterWorld();
        pushUndo();
        state.widgets.push({ id: uid(), kind: 'stamp', x: pt.x, y: pt.y, text: txt || 'IMP' });
        renderWidgets();
        scheduleSave();
    }

    // ==================== UNDO / REDO ====================
    function snapshot() {
        return JSON.stringify({ items: state.items, widgets: state.widgets });
    }
    function pushUndo() {
        state.undoStack.push(snapshot());
        if (state.undoStack.length > 40) state.undoStack.shift();
        state.redoStack = [];
        updateUndoRedoBtns();
    }
    function undo() {
        if (!state.undoStack.length) return;
        state.redoStack.push(snapshot());
        var prev = JSON.parse(state.undoStack.pop());
        state.items = prev.items || [];
        state.widgets = prev.widgets || [];
        renderAllInkItems();
        renderWidgets();
        scheduleSave();
    }
    function redo() {
        if (!state.redoStack.length) return;
        state.undoStack.push(snapshot());
        var next = JSON.parse(state.redoStack.pop());
        state.items = next.items || [];
        state.widgets = next.widgets || [];
        renderAllInkItems();
        renderWidgets();
        scheduleSave();
    }
    function updateUndoRedoBtns() {
        var u = document.getElementById('btnUndo'), r = document.getElementById('btnRedo');
        if (u) u.disabled = !state.undoStack.length;
        if (r) r.disabled = !state.redoStack.length;
    }

    // ==================== CANVAS INTERACTION (PAN / PINCH / WHEEL / DRAW / TAP) ====================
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
        var vp = document.getElementById('ffViewport');
        var svg = document.getElementById('ffSvgInkLayer');
        if (!vp || !svg) return;

        vp.addEventListener('wheel', function (e) {
            e.preventDefault();
            if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) >= 2) {
                var factor = e.deltaY < 0 ? 1.09 : 0.92;
                setZoom(Math.round(state.zoom * factor * 100) / 100, e.clientX, e.clientY);
            }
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
                        var targetZ = Math.max(0.18, Math.min(1.0, (vw - 24) / Math.max(200, hitNode.offsetWidth || 600)));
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
                isPanning = true;
                vp.classList.add('is-panning');
                panStart = { x: e.clientX, y: e.clientY, ox: state.panX, oy: state.panY };
                try { vp.setPointerCapture(e.pointerId); } catch (err) {}
                return;
            }

            if (isInkTool(state.tool)) {
                var pt = clientToWorld(e.clientX, e.clientY);
                drawStartedAt = Date.now();
                pushUndo();
                var w = state.tool === 'highlighter' ? 16 : (state.tool === 'pencil' ? 2 : Number(state.strokeWidth || 3));
                var op = state.tool === 'highlighter' ? 0.38 : Number(state.opacity || 1);
                var col = state.tool === 'highlighter' && state.color === '#111111' ? '#fde047' : state.color;

                if (state.tool === 'pencil' || state.tool === 'pen' || state.tool === 'highlighter') {
                    drawingStroke = {
                        id: uid(), type: 'path',
                        pts: [[pt.x, pt.y]],
                        d: 'M ' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1),
                        color: col, width: w, opacity: op
                    };
                    drawingEl = createSvgEl('path', {
                        d: drawingStroke.d, stroke: col, 'stroke-width': w,
                        'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none', 'stroke-opacity': op
                    });
                } else if (state.tool === 'arrow' || state.tool === 'line') {
                    drawingStroke = {
                        id: uid(), type: state.tool,
                        x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y,
                        color: col, width: Math.max(2.5, w), opacity: op
                    };
                    drawingEl = createSvgEl('line', {
                        x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y,
                        stroke: col, 'stroke-width': drawingStroke.width, 'stroke-linecap': 'round'
                    });
                    if (state.tool === 'arrow') drawingEl.setAttribute('marker-end', 'url(#ffUserArrow)');
                } else {
                    drawingStroke = {
                        id: uid(), type: state.tool,
                        sx: pt.x, sy: pt.y, x: pt.x, y: pt.y, w: 1, h: 1,
                        color: col, width: Math.max(2, w), opacity: op
                    };
                    drawingEl = createSvgEl('rect', {
                        x: pt.x, y: pt.y, width: 1, height: 1,
                        stroke: col, 'stroke-width': drawingStroke.width, fill: col, 'fill-opacity': 0.12
                    });
                }
                svg.appendChild(drawingEl);
                try { vp.setPointerCapture(e.pointerId); } catch (err) {}
            }
        });

        vp.addEventListener('pointermove', function (e) {
            if (activePointers.size >= 2 || pinchState) return;
            if (isErasing && state.tool === 'eraser') { eraseAtPoint(e.clientX, e.clientY); return; }
            if (isPanning) {
                state.panX = panStart.ox + (e.clientX - panStart.x);
                state.panY = panStart.oy + (e.clientY - panStart.y);
                applyViewportTransform();
                return;
            }
            if (!drawingStroke || !drawingEl) return;
            var pt = clientToWorld(e.clientX, e.clientY);
            if (drawingStroke.type === 'path') {
                drawingStroke.pts.push([pt.x, pt.y]);
                drawingStroke.d += ' L ' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1);
                drawingEl.setAttribute('d', drawingStroke.d);
            } else if (drawingStroke.type === 'arrow' || drawingStroke.type === 'line') {
                drawingStroke.x2 = pt.x; drawingStroke.y2 = pt.y;
                drawingEl.setAttribute('x2', pt.x.toFixed(1));
                drawingEl.setAttribute('y2', pt.y.toFixed(1));
            } else {
                drawingStroke.x = Math.min(drawingStroke.sx, pt.x);
                drawingStroke.y = Math.min(drawingStroke.sy, pt.y);
                drawingStroke.w = Math.max(4, Math.abs(pt.x - drawingStroke.sx));
                drawingStroke.h = Math.max(4, Math.abs(pt.y - drawingStroke.sy));
                drawingEl.setAttribute('x', drawingStroke.x.toFixed(1));
                drawingEl.setAttribute('y', drawingStroke.y.toFixed(1));
                drawingEl.setAttribute('width', drawingStroke.w.toFixed(1));
                drawingEl.setAttribute('height', drawingStroke.h.toFixed(1));
            }
        });

        function finishPointer(e) {
            if (isErasing) { isErasing = false; eraserUndoPushed = false; }
            if (isPanning) {
                isPanning = false;
                vp.classList.remove('is-panning');
                scheduleSave();
            }
            if (drawingStroke) {
                if (drawingEl && drawingEl.parentNode) drawingEl.parentNode.removeChild(drawingEl);
                delete drawingStroke.pts;
                delete drawingStroke.sx;
                delete drawingStroke.sy;
                state.items.push(drawingStroke);
                drawingStroke = null;
                drawingEl = null;
                renderAllInkItems();
                scheduleSave();
            }
        }
        vp.addEventListener('pointerup', finishPointer);
        vp.addEventListener('pointercancel', finishPointer);

        window.addEventListener('keydown', function (e) {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;
            if (e.code === 'Space') { spaceHeld = true; vp.style.cursor = 'grab'; }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); toggleSearch(true); }
        });
        window.addEventListener('keyup', function (e) {
            if (e.code === 'Space') { spaceHeld = false; updateViewportModeClass(); }
        });
    }

    // ==================== MINIMAP ====================
    function renderMinimap() {
        var stage = document.getElementById('ffMiniStage');
        var mm = document.getElementById('ffMinimap');
        if (!stage || !mm) return;
        mm.classList.toggle('hidden', !state.showMinimap);
        if (!state.showMinimap) return;

        var sw = stage.clientWidth || 210;
        var sh = stage.clientHeight || 145;
        var sx = sw / state.worldW;
        var sy = sh / state.worldH;
        var boxes = Array.prototype.slice.call(document.querySelectorAll('#ffRootNode, .ff-chart-node'));
        var html = boxes.map(function (b) {
            var x = (parseFloat(b.style.left) || 0) * sx;
            var y = (parseFloat(b.style.top) || 0) * sy;
            var w = Math.max(4, b.offsetWidth * sx);
            var h = Math.max(4, b.offsetHeight * sy);
            return '<div class="ff-minimap-dot ' + (b.id === 'ffRootNode' ? 'root' : '') + '" style="left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;width:' + w.toFixed(1) + 'px;height:' + h.toFixed(1) + 'px;"></div>';
        }).join('');
        html += '<div class="ff-minimap-viewbox" id="ffMiniViewbox"></div>';
        stage.innerHTML = html;
        updateMinimapViewbox();

        if (!stage.dataset.wired) {
            stage.dataset.wired = '1';
            var scrubbing = false, scrubPid = null;
            function panFromMiniEvent(e) {
                var r = stage.getBoundingClientRect();
                var vp = document.getElementById('ffViewport');
                if (!vp) return;
                var wx = Math.max(0, Math.min(state.worldW, ((e.clientX - r.left) / (stage.clientWidth || 210)) * state.worldW));
                var wy = Math.max(0, Math.min(state.worldH, ((e.clientY - r.top) / (stage.clientHeight || 145)) * state.worldH));
                state.panX = (vp.clientWidth / 2) - wx * state.zoom;
                state.panY = (vp.clientHeight / 2) - wy * state.zoom;
                applyViewportTransform();
            }
            stage.addEventListener('pointerdown', function (e) { e.stopPropagation(); scrubbing = true; scrubPid = e.pointerId; try { stage.setPointerCapture(e.pointerId); } catch (err) {} panFromMiniEvent(e); });
            stage.addEventListener('pointermove', function (e) { if (scrubbing && e.pointerId === scrubPid) panFromMiniEvent(e); });
            function endScrub(e) { if (!scrubbing || (e && e.pointerId !== scrubPid)) return; scrubbing = false; scrubPid = null; scheduleSave(); }
            stage.addEventListener('pointerup', endScrub);
            stage.addEventListener('pointercancel', endScrub);
        }
    }

    function updateMinimapViewbox() {
        var vb = document.getElementById('ffMiniViewbox');
        var stage = document.getElementById('ffMiniStage');
        var vp = document.getElementById('ffViewport');
        if (!vb || !stage || !vp) return;
        var sw = stage.clientWidth || 210;
        var sh = stage.clientHeight || 145;
        var sx = sw / state.worldW;
        var sy = sh / state.worldH;
        var x = (-state.panX / state.zoom) * sx;
        var y = (-state.panY / state.zoom) * sy;
        var w = (vp.clientWidth / state.zoom) * sx;
        var h = (vp.clientHeight / state.zoom) * sy;
        vb.style.left = Math.max(0, Math.min(sw - 10, x)).toFixed(1) + 'px';
        vb.style.top = Math.max(0, Math.min(sh - 10, y)).toFixed(1) + 'px';
        vb.style.width = Math.max(10, Math.min(sw, w)).toFixed(1) + 'px';
        vb.style.height = Math.max(10, Math.min(sh, h)).toFixed(1) + 'px';
    }

    // ==================== CONTROLS & SIDEBAR & MAGNIFIER ====================
    function updateViewportModeClass() {
        var vp = document.getElementById('ffViewport');
        if (!vp) return;
        vp.classList.remove('mode-read', 'mode-select', 'mode-draw');
        vp.style.cursor = '';
        if (state.tool === 'read') vp.classList.add('mode-read');
        else if (state.tool === 'select') vp.classList.add('mode-select');
        else if (isInkTool(state.tool) || state.tool === 'eraser') vp.classList.add('mode-draw');
    }

    function setTool(t) {
        state.tool = t;
        if (t !== 'select') selectedItemId = null;
        document.querySelectorAll('#pvToolbar [data-tool]').forEach(function (btn) {
            btn.classList.toggle('active', btn.getAttribute('data-tool') === t);
        });
        var modeBtn = document.getElementById('ffHudModeBtn');
        var hintEl = document.getElementById('ffHudHint');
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
        updateViewportModeClass();
        renderAllInkItems();
        updateSelectionUI();
    }

    function toggleTouchReadPan() { setTool(state.tool === 'read' ? 'pan' : 'read'); }

    function setRibbonTab(tab) {
        state.ribbonTab = tab;
        document.querySelectorAll('.pv-ribbon-tab').forEach(function (b) {
            b.classList.toggle('active', b.getAttribute('data-ribbon-tab') === tab);
        });
        document.querySelectorAll('.pv-ribbon-panel').forEach(function (p) {
            p.classList.toggle('active', p.getAttribute('data-ribbon-panel') === tab);
        });
        syncViewportTop();
    }

    function setBgMode(mode) {
        state.bgMode = mode;
        document.body.classList.remove('ff-bg-dot', 'ff-bg-grid', 'ff-bg-white', 'ff-bg-sepia', 'ff-bg-night');
        document.body.classList.add('ff-bg-' + mode);
        document.querySelectorAll('[data-bg]').forEach(function (b) {
            b.classList.toggle('active', b.getAttribute('data-bg') === mode);
        });
        scheduleSave();
    }

    function toggleConnectors() {
        state.showConnectors = !state.showConnectors;
        var b = document.getElementById('btnConnectors');
        if (b) b.classList.toggle('active', state.showConnectors);
        drawConnectors();
        scheduleSave();
    }

    function toggleUnlockNodes() {
        state.nodesUnlocked = !state.nodesUnlocked;
        var b = document.getElementById('btnUnlockNodes');
        if (b) {
            b.classList.toggle('active', state.nodesUnlocked);
            b.textContent = state.nodesUnlocked ? 'Drag Nodes: ON' : 'Drag Nodes: OFF';
        }
        document.querySelectorAll('.ff-node-header').forEach(function (h) {
            h.classList.toggle('ff-movable', state.nodesUnlocked);
        });
    }

    function toggleSnap() {
        state.snapGrid = !state.snapGrid;
        var b = document.getElementById('btnSnapGrid');
        if (b) b.classList.toggle('active', state.snapGrid);
    }

    function toggleMinimap() {
        state.showMinimap = !state.showMinimap;
        var b = document.getElementById('btnMinimap');
        if (b) b.classList.toggle('active', state.showMinimap);
        renderMinimap();
        scheduleSave();
    }

    function resetLayout() {
        state.nodePos = {};
        layoutDefaultNodes(true);
        fitChart();
        scheduleSave();
    }

    function clearInk() {
        pushUndo();
        state.items = [];
        renderAllInkItems();
        scheduleSave();
    }

    function clearAllMarkup() {
        pushUndo();
        state.items = [];
        state.widgets = [];
        state.nodePos = {};
        renderAllInkItems();
        renderWidgets();
        layoutDefaultNodes(true);
        scheduleSave();
    }

    function refreshNotesSidebar() {
        var body = document.getElementById('pvSidebarBody');
        if (!body) return;
        if (state.sidebarTab === 'branches') {
            var nodes = Array.prototype.slice.call(document.querySelectorAll('.ff-chart-node'));
            var html = '<div class="pv-toc-link" onclick="FreeformApp.focusNode(\'root\')"><strong>&#9733; Chapter Hub Root</strong></div>';
            nodes.forEach(function (n, idx) {
                html += '<div class="pv-toc-link" onclick="FreeformApp.focusNode(\'' + n.id + '\')">' + (idx + 1) + '. ' + escHtml(n.dataset.title || 'Section') + '</div>';
            });
            body.innerHTML = html;
        } else {
            if (!state.widgets.length) {
                body.innerHTML = '<div style="font-size:12.5px; color:#64748b; padding:10px;">No Sticky Notes or Text Boxes yet. Use <strong>Insert &rarr; + Sticky Note</strong>!</div>';
                return;
            }
            body.innerHTML = state.widgets.map(function (w, i) {
                return '<div class="pv-toc-link" onclick="FreeformApp.panToPoint(' + w.x + ',' + w.y + ')"><strong>' + (w.kind.toUpperCase()) + ' #' + (i + 1) + '</strong><br><span style="color:#475569; font-weight:400;">' + escHtml((w.text || '').slice(0, 60)) + '</span></div>';
            }).join('');
        }
    }

    function panToPoint(wx, wy) {
        var vp = document.getElementById('ffViewport');
        state.zoom = Math.max(0.85, state.zoom);
        state.panX = Math.round(vp.clientWidth / 2 - wx * state.zoom - 80);
        state.panY = Math.round(vp.clientHeight / 2 - wy * state.zoom - 60);
        applyViewportTransform();
    }

    function toggleSidebar(force) {
        state.sidebarOpen = force !== undefined ? force : !state.sidebarOpen;
        var sb = document.getElementById('pvSidebar');
        if (sb) sb.classList.toggle('open', state.sidebarOpen);
        var btn = document.getElementById('btnSidebarToggle');
        if (btn) btn.classList.toggle('active', state.sidebarOpen);
        refreshNotesSidebar();
    }

    function setSidebarTab(tab) {
        state.sidebarTab = tab;
        document.querySelectorAll('.pv-sidebar-tab').forEach(function (b) {
            b.classList.toggle('active', b.getAttribute('data-tab') === tab);
        });
        refreshNotesSidebar();
    }

    // Search in Chart
    function toggleSearch(force) {
        var box = document.getElementById('pvSearchBox');
        var open = force !== undefined ? force : !box.classList.contains('open');
        box.classList.toggle('open', open);
        syncViewportTop();
        if (open) document.getElementById('pvSearchInput').focus();
    }
    function runSearch() {
        var q = (document.getElementById('pvSearchInput').value || '').trim().toLowerCase();
        document.querySelectorAll('.ff-search-hit').forEach(function (e) { e.classList.remove('ff-search-hit'); });
        searchMatches = [];
        searchIdx = 0;
        if (!q) { document.getElementById('pvSearchCount').textContent = '0 hits'; return; }
        document.querySelectorAll('.ff-chart-node').forEach(function (n) {
            if (n.textContent.toLowerCase().indexOf(q) !== -1) searchMatches.push(n);
        });
        document.getElementById('pvSearchCount').textContent = searchMatches.length + ' branch' + (searchMatches.length === 1 ? '' : 'es');
        if (searchMatches.length) focusNode(searchMatches[0].id);
    }
    function stepSearch(dir) {
        if (!searchMatches.length) return;
        searchIdx = (searchIdx + dir + searchMatches.length) % searchMatches.length;
        focusNode(searchMatches[searchIdx].id);
    }

    // ==================== PINNED / MOVABLE / RESIZABLE RIBBON ====================
    function applyNavUI() {
        var tb = document.getElementById('pvToolbar');
        var btnPin = document.getElementById('btnNavPin');
        var btnDock = document.getElementById('btnNavDock');
        var btnCol = document.getElementById('btnNavCollapse');
        if (!tb) return;

        tb.classList.toggle('pv-nav-unpinned', !state.navPinned);
        tb.classList.toggle('pv-nav-floating', !!state.navFloating);
        tb.classList.toggle('pv-nav-collapsed', !!state.navCollapsed);
        if (btnPin) {
            btnPin.classList.toggle('active', !!state.navPinned);
            btnPin.innerHTML = state.navPinned ? '&#128204; Pinned' : '&#128204; Unpinned';
        }
        if (btnDock) btnDock.style.display = state.navFloating ? 'inline-flex' : 'none';
        if (btnCol) btnCol.innerHTML = state.navCollapsed ? '&#9662;' : '&#9652;';

        if (state.navFloating && state.navRect) {
            tb.style.left = state.navRect.left + 'px';
            tb.style.top = state.navRect.top + 'px';
            tb.style.width = state.navRect.width + 'px';
            tb.style.right = 'auto';
            tb.style.transform = 'none';
        } else {
            tb.style.left = '';
            tb.style.top = '';
            tb.style.width = '';
            tb.style.right = '';
            tb.style.transform = '';
        }
        syncViewportTop();
    }

    function wireNavDragAndResize() {
        var tb = document.getElementById('pvToolbar');
        var grip = document.getElementById('pvNavDragHandle');
        if (!tb || !grip) return;

        grip.addEventListener('pointerdown', function (e) {
            if (e.target.closest('button')) return;
            if (window.innerWidth <= 680 && !state.navFloating) return;
            var r = tb.getBoundingClientRect();
            var sx = e.clientX, sy = e.clientY, gPid = e.pointerId;
            state.navFloating = true;
            state.navRect = { left: r.left, top: r.top, width: r.width };
            applyNavUI();
            function onMove(ev) {
                if (ev.pointerId !== gPid) return;
                state.navRect.left = Math.max(4, Math.min(window.innerWidth - 180, r.left + (ev.clientX - sx)));
                state.navRect.top = Math.max(4, Math.min(window.innerHeight - 60, r.top + (ev.clientY - sy)));
                applyNavUI();
            }
            function onUp(ev) {
                if (ev && ev.pointerId !== gPid) return;
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                window.removeEventListener('pointercancel', onUp);
                scheduleSave();
            }
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
            window.addEventListener('pointercancel', onUp);
        });
        grip.addEventListener('dblclick', function () { resetNavPosition(); });

        tb.querySelectorAll('.pv-nav-resize-handle').forEach(function (h) {
            h.addEventListener('pointerdown', function (e) {
                e.stopPropagation();
                var r = tb.getBoundingClientRect();
                var dir = h.getAttribute('data-resize');
                state.navFloating = true;
                state.navRect = { left: r.left, top: r.top, width: r.width };
                applyNavUI();
                var sx = e.clientX;
                function onMove(ev) {
                    if (dir === 'e' || dir === 'se') {
                        state.navRect.width = Math.max(480, Math.min(window.innerWidth - state.navRect.left - 8, r.width + (ev.clientX - sx)));
                        applyNavUI();
                    }
                }
                function onUp() {
                    window.removeEventListener('pointermove', onMove);
                    window.removeEventListener('pointerup', onUp);
                    scheduleSave();
                }
                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
            });
        });
    }

    function toggleNavPin() { state.navPinned = !state.navPinned; applyNavUI(); scheduleSave(); }
    function toggleNavCollapse() { state.navCollapsed = !state.navCollapsed; applyNavUI(); scheduleSave(); }
    function resetNavPosition() { state.navFloating = false; state.navPinned = true; state.navRect = null; applyNavUI(); scheduleSave(); }
    function setNavPreset(p) {
        if (p === 'wide') resetNavPosition();
        else {
            state.navFloating = true;
            state.navRect = { left: 20, top: 14, width: Math.min(820, window.innerWidth - 40) };
            applyNavUI();
        }
        scheduleSave();
    }

    // ==================== SIGNATURE MODAL & LOUPE ====================
    var magActive = false;
    function toggleMagnifier() {
        magActive = !magActive;
        var lens = document.getElementById('pvMagnifierLens');
        var btn = document.getElementById('btnLoupeToggle');
        if (btn) btn.classList.toggle('active', magActive);
        if (lens) lens.classList.toggle('active', magActive);
        if (magActive) {
            var stage = document.getElementById('pvMagnifierStage');
            var world = document.getElementById('ffWorld');
            if (stage && world) {
                stage.innerHTML = '';
                var clone = world.cloneNode(true);
                clone.id = 'ffWorldMag';
                clone.style.transform = 'none';
                stage.appendChild(clone);
            }
        }
    }
    function updateMagnifierAt(clientX, clientY) {
        var lens = document.getElementById('pvMagnifierLens');
        var stage = document.getElementById('pvMagnifierStage');
        if (!lens || !stage) return;
        var r = (lens.offsetWidth || 210) / 2;
        lens.style.left = (clientX - r) + 'px';
        lens.style.top = (clientY - r) + 'px';
        var pt = clientToWorld(clientX, clientY);
        var magZoom = 2.0;
        stage.style.transform = 'scale(' + magZoom + ') translate(' + (r / magZoom - pt.x) + 'px, ' + (r / magZoom - pt.y) + 'px)';
    }
    window.addEventListener('pointermove', function (e) {
        if (!magActive) return;
        updateMagnifierAt(e.clientX, e.clientY);
    });

    function openSignatureModal() {
        document.getElementById('pvSigModal').classList.add('open');
        wireSigPad();
        renderSavedSigs();
    }
    function closeSignatureModal() { document.getElementById('pvSigModal').classList.remove('open'); }
    function wireSigPad() {
        var pad = document.getElementById('pvSigPad');
        if (!pad || pad.dataset.wired) return;
        pad.dataset.wired = '1';
        var ctx = pad.getContext('2d');
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        function sigPt(e) {
            var r = pad.getBoundingClientRect();
            return { x: (e.clientX - r.left) * (pad.width / Math.max(1, r.width)), y: (e.clientY - r.top) * (pad.height / Math.max(1, r.height)) };
        }
        pad.addEventListener('pointerdown', function (e) {
            sigPadDrawing = true; sigPadEmpty = false;
            try { pad.setPointerCapture(e.pointerId); } catch (err) {}
            var p = sigPt(e); ctx.beginPath(); ctx.moveTo(p.x, p.y);
        });
        pad.addEventListener('pointermove', function (e) {
            if (!sigPadDrawing) return;
            var p = sigPt(e); ctx.lineTo(p.x, p.y); ctx.stroke();
        });
        function endSig() { sigPadDrawing = false; }
        pad.addEventListener('pointerup', endSig);
        pad.addEventListener('pointercancel', endSig);
    }
    function clearSigPad() {
        var pad = document.getElementById('pvSigPad');
        pad.getContext('2d').clearRect(0, 0, pad.width, pad.height);
        sigPadEmpty = true;
    }
    function saveAndInsertSig() {
        var pad = document.getElementById('pvSigPad');
        if (sigPadEmpty) return;
        var dataUrl = pad.toDataURL('image/png');
        var sigs = [];
        try { sigs = JSON.parse(localStorage.getItem(SIG_KEY) || '[]'); } catch (e) {}
        sigs.unshift(dataUrl);
        if (sigs.length > 5) sigs.length = 5;
        try { localStorage.setItem(SIG_KEY, JSON.stringify(sigs)); } catch (e) {}
        insertSigDataUrl(dataUrl);
        closeSignatureModal();
    }
    function insertSigDataUrl(src) {
        var pt = getViewportCenterWorld();
        pushUndo();
        state.widgets.push({ id: uid(), kind: 'signature', x: pt.x, y: pt.y, src: src });
        renderWidgets();
        scheduleSave();
    }
    function renderSavedSigs() {
        var box = document.getElementById('pvSigSavedList');
        var sigs = [];
        try { sigs = JSON.parse(localStorage.getItem(SIG_KEY) || '[]'); } catch (e) {}
        box.innerHTML = sigs.map(function (s, i) {
            return '<div class="pv-sig-chip" data-sigidx="' + i + '"><img src="' + s + '"></div>';
        }).join('');
        box.querySelectorAll('.pv-sig-chip').forEach(function (ch) {
            ch.addEventListener('click', function () {
                insertSigDataUrl(sigs[Number(ch.getAttribute('data-sigidx'))]);
                closeSignatureModal();
            });
        });
    }

    // ==================== PERSISTENCE (LOCALSTORAGE + INDEXEDDB) ====================
    var saveTimer = null;
    function scheduleSave() {
        var st = document.getElementById('pvSaveStatus');
        if (st) st.innerHTML = 'Saving...';
        clearTimeout(saveTimer);
        saveTimer = setTimeout(saveNow, 180);
    }

    function saveNow() {
        var payload = {
            bgMode: state.bgMode,
            showConnectors: state.showConnectors,
            showMinimap: state.showMinimap,
            zoom: state.zoom,
            panX: state.panX,
            panY: state.panY,
            navPinned: state.navPinned,
            navCollapsed: state.navCollapsed,
            items: state.items,
            widgets: state.widgets,
            nodePos: state.nodePos
        };
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(payload)); } catch (e) {}
        try {
            var req = indexedDB.open('CalciumAuditFreeformDB', 1);
            req.onupgradeneeded = function (ev) {
                var db = ev.target.result;
                if (!db.objectStoreNames.contains('boards')) db.createObjectStore('boards', { keyPath: 'id' });
            };
            req.onsuccess = function (ev) {
                var db = ev.target.result;
                var tx = db.transaction('boards', 'readwrite');
                tx.objectStore('boards').put({ id: STORAGE_KEY, data: payload });
            };
        } catch (e) {}
        var st = document.getElementById('pvSaveStatus');
        if (st) st.innerHTML = '&#10003; Saved locally';
    }

    function loadSavedState(cb) {
        var loaded = null;
        try {
            var raw = localStorage.getItem(STORAGE_KEY);
            if (raw) loaded = JSON.parse(raw);
        } catch (e) {}
        if (loaded) applySavedPayload(loaded);
        cb();
    }

    function applySavedPayload(p) {
        if (!p) return false;
        if (p.bgMode) state.bgMode = p.bgMode;
        if (typeof p.showConnectors === 'boolean') state.showConnectors = p.showConnectors;
        if (typeof p.showMinimap === 'boolean') state.showMinimap = p.showMinimap;
        if (typeof p.zoom === 'number') state.zoom = p.zoom;
        if (typeof p.panX === 'number') state.panX = p.panX;
        if (typeof p.panY === 'number') state.panY = p.panY;
        if (typeof p.navPinned === 'boolean') state.navPinned = p.navPinned;
        if (typeof p.navCollapsed === 'boolean') state.navCollapsed = p.navCollapsed;
        if (Array.isArray(p.items)) state.items = p.items;
        if (Array.isArray(p.widgets)) state.widgets = p.widgets;
        if (p.nodePos) state.nodePos = p.nodePos;
        return true;
    }

    // ==================== BOOTSTRAP ====================
    function init() {
        var nodes = Array.prototype.slice.call(document.querySelectorAll('.ff-chart-node'));
        injectStudioShell(nodes);
        wireNavDragAndResize();

        document.querySelectorAll('.pv-color-swatch').forEach(function (sw) {
            sw.addEventListener('click', function () {
                document.querySelectorAll('.pv-color-swatch').forEach(function (x) { x.classList.remove('active'); });
                sw.classList.add('active');
                state.color = sw.getAttribute('data-color');
            });
        });
        var cp = document.getElementById('ffColorPicker');
        if (cp) cp.addEventListener('input', function () { state.color = cp.value; });

        document.querySelectorAll('.pv-sticky-swatch').forEach(function (sw) {
            sw.addEventListener('click', function () {
                document.querySelectorAll('.pv-sticky-swatch').forEach(function (x) { x.classList.remove('active'); });
                sw.classList.add('active');
                state.stickyColor = sw.getAttribute('data-sc');
            });
        });

        // Root chip jump listeners
        document.querySelectorAll('[data-jump-node]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                focusNode(btn.getAttribute('data-jump-node'));
            });
        });

        var hadSaved = false;
        loadSavedState(function () {
            hadSaved = !!localStorage.getItem(STORAGE_KEY);
            applyNavUI();
            setBgMode(state.bgMode);
            layoutDefaultNodes(false);
            wireNodeDragging();
            wireViewportEvents();
            renderAllInkItems();
            renderWidgets();
            toggleUnlockNodes(); // sync button state once -> keep unlocked true by flipping twice cleanly
            state.nodesUnlocked = true;
            document.getElementById('btnUnlockNodes').textContent = 'Drag Nodes: ON';
            document.getElementById('btnUnlockNodes').classList.add('active');
            document.querySelectorAll('.ff-node-header').forEach(function (h) { h.classList.add('ff-movable'); });

            if (hadSaved) {
                applyViewportTransform();
            } else {
                fitChart();
            }
            function onViewportChange() { syncViewportTop(); updateMinimapViewbox(); }
            window.addEventListener('resize', onViewportChange);
            window.addEventListener('orientationchange', function () { setTimeout(onViewportChange, 120); });
            if (window.visualViewport) window.visualViewport.addEventListener('resize', onViewportChange);
        });
    }

    window.FreeformApp = {
        setRibbonTab: setRibbonTab,
        setTool: setTool,
        toggleTouchReadPan: toggleTouchReadPan,
        deleteSelectedInk: deleteSelectedInk,
        setBgMode: setBgMode,
        setStrokeWidth: function (v) { state.strokeWidth = Number(v); },
        setOpacity: function (v) { state.opacity = Number(v) / 100; },
        stepZoom: stepZoom,
        setZoom: setZoom,
        fitChart: fitChart,
        focusNode: focusNode,
        panToPoint: panToPoint,
        toggleSidebar: toggleSidebar,
        setSidebarTab: setSidebarTab,
        toggleSearch: toggleSearch,
        runSearch: runSearch,
        stepSearch: stepSearch,
        toggleConnectors: toggleConnectors,
        toggleUnlockNodes: toggleUnlockNodes,
        toggleSnap: toggleSnap,
        toggleMinimap: toggleMinimap,
        resetLayout: resetLayout,
        clearInk: clearInk,
        clearAllMarkup: clearAllMarkup,
        addStickyHere: addStickyHere,
        addTextboxHere: addTextboxHere,
        addStampHere: addStampHere,
        openSignatureModal: openSignatureModal,
        closeSignatureModal: closeSignatureModal,
        clearSigPad: clearSigPad,
        saveAndInsertSig: saveAndInsertSig,
        toggleMagnifier: toggleMagnifier,
        toggleNavPin: toggleNavPin,
        toggleNavCollapse: toggleNavCollapse,
        resetNavPosition: resetNavPosition,
        setNavPreset: setNavPreset,
        undo: undo,
        redo: redo
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();


/* ==================== UNIVERSAL LIVE CONTENT EDITOR (FULL & QUICK NOTES) ==================== */
(function () {
    if (window.__caLiveEditorLoaded) return;
    window.__caLiveEditorLoaded = true;

    var STORAGE_KEY = 'calcium_live_edit_v1::' + (window.location.pathname || 'page');
    var editActive = false;
    var saveTimer = null;

    function isQuickMode() {
        return !!document.getElementById('ffWorld');
    }

    function getEditableTargets() {
        if (isQuickMode()) {
            return Array.prototype.slice.call(document.querySelectorAll('.ff-chart-node .ff-node-body'));
        }
        return Array.prototype.slice.call(document.querySelectorAll('.book-page'));
    }

    function saveEdits() {
        try {
            var data = {};
            if (isQuickMode()) {
                var nodes = Array.prototype.slice.call(document.querySelectorAll('.ff-chart-node'));
                nodes.forEach(function (n, idx) {
                    var key = n.id || ('node-' + idx);
                    var body = n.querySelector('.ff-node-body');
                    if (body) data[key] = body.innerHTML;
                });
            } else {
                var pages = Array.prototype.slice.call(document.querySelectorAll('.book-page'));
                pages.forEach(function (p, idx) {
                    var key = p.id || ('page-' + idx);
                    data[key] = p.innerHTML;
                });
            }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
            var status = document.getElementById('caEditSaveBadge');
            if (status) {
                status.textContent = 'Saved';
                setTimeout(function () { if (status) status.textContent = 'Editing ON'; }, 1200);
            }
        } catch (e) {}
    }

    function scheduleSave() {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(saveEdits, 400);
    }

    function restoreEdits() {
        try {
            var raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            var data = JSON.parse(raw);
            if (!data || typeof data !== 'object') return;
            if (isQuickMode()) {
                var nodes = Array.prototype.slice.call(document.querySelectorAll('.ff-chart-node'));
                nodes.forEach(function (n, idx) {
                    var key = n.id || ('node-' + idx);
                    var body = n.querySelector('.ff-node-body');
                    if (body && typeof data[key] === 'string') body.innerHTML = data[key];
                });
            } else {
                var pages = Array.prototype.slice.call(document.querySelectorAll('.book-page'));
                pages.forEach(function (p, idx) {
                    var key = p.id || ('page-' + idx);
                    if (typeof data[key] === 'string') p.innerHTML = data[key];
                });
            }
        } catch (e) {}
    }

    function injectEditorStyles() {
        if (document.getElementById('caLiveEditStyles')) return;
        var st = document.createElement('style');
        st.id = 'caLiveEditStyles';
        st.textContent = [
            '#caLiveEditToggleBtn{position:fixed;right:20px;bottom:20px;z-index:9999;background:#1e3a8a;color:#fff;border:none;border-radius:999px;padding:10px 18px;font:700 13px/1.2 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;box-shadow:0 6px 20px rgba(30,58,138,0.35);cursor:pointer;display:flex;align-items:center;gap:6px;}',
            '#caLiveEditToggleBtn.active{background:#047857;}',
            '#caLiveEditBar{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:10000;background:#0f172a;color:#f8fafc;border:1px solid #334155;border-radius:12px;padding:7px 10px;display:none;flex-wrap:wrap;align-items:center;gap:5px;box-shadow:0 10px 30px rgba(0,0,0,0.35);max-width:95vw;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;}',
            '#caLiveEditBar.open{display:flex;}',
            '#caLiveEditBar button{background:#1e293b;color:#f8fafc;border:1px solid #475569;border-radius:6px;padding:5px 9px;font-size:12px;font-weight:600;cursor:pointer;}',
            '#caLiveEditBar button:hover{background:#334155;}',
            '#caLiveEditBar .ca-ed-sep{width:1px;height:20px;background:#475569;margin:0 2px;}',
            '#caLiveEditBar .ca-ed-danger{background:#7f1d1d;border-color:#b91c1c;}',
            '#caLiveEditBar .ca-ed-done{background:#059669;border-color:#10b981;}',
            '#caEditSaveBadge{font-size:11px;font-weight:700;color:#6ee7b7;padding:0 6px;}',
            '[data-ca-editing="1"]{outline:2px dashed #3b82f6 !important;outline-offset:4px;cursor:text !important;}',
            '.ca-custom-chart{margin:14px 0;padding:12px;background:#f8fafc;border:1.5px solid #cbd5e1;border-radius:10px;}.ca-chart-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;}.ca-chart-box{min-width:130px;flex:1 1 130px;max-width:220px;background:#eff6ff;border:1.5px solid #2563eb;border-radius:8px;padding:8px 10px;text-align:center;}.ca-chart-box-title{font-weight:700;color:#1e3a8a;font-size:13px;margin-bottom:4px;}.ca-chart-box-sub{font-size:12px;color:#334155;}.ca-chart-arrow{font-size:20px;font-weight:700;color:#2563eb;}.ca-chart-root{max-width:280px;margin:0 auto 10px auto;background:#1e3a8a;color:#fff;border-radius:8px;padding:8px 14px;text-align:center;font-weight:700;font-size:13.5px;}.ca-chart-stem{width:2px;height:16px;background:#2563eb;margin:0 auto 6px auto;}'
        ].join('\n');
        document.head.appendChild(st);
    }

    function findParentTag(node, tagNames) {
        var cur = node && node.nodeType === 3 ? node.parentElement : node;
        while (cur && cur !== document.body) {
            if (tagNames.indexOf(cur.tagName) !== -1) return cur;
            cur = cur.parentElement;
        }
        return null;
    }

    function insertHtmlAtCursor(html) {
        var sel = window.getSelection();
        if (!sel || !sel.rangeCount) return;
        var range = sel.getRangeAt(0);
        var host = findParentTag(range.startContainer, ['DIV', 'SECTION', 'ARTICLE']);
        if (!host) return;
        range.deleteContents();
        var temp = document.createElement('div');
        temp.innerHTML = html;
        var frag = document.createDocumentFragment();
        var lastNode = null;
        while (temp.firstChild) {
            lastNode = frag.appendChild(temp.firstChild);
        }
        range.insertNode(frag);
        if (lastNode) {
            range.setStartAfter(lastNode);
            range.collapse(true);
            sel.removeAllRanges();
            sel.addRange(range);
        }
        scheduleSave();
    }

    function insertCustomChart() {
        var tStr = window.prompt('Chart style:\n1 = Step-by-Step Flowchart (A -> B -> C)\n2 = Top-Down Tree (Root -> Branches)\n3 = Two-Side Comparison (Left <-> Right)', '1');
        if (!tStr) return;
        var kind = parseInt(tStr, 10) || 1;
        var html = '';
        if (kind === 2) {
            var nStr = window.prompt('How many branch boxes? (2 to 5)', '3');
            var n = Math.max(2, Math.min(5, parseInt(nStr, 10) || 3));
            html = '<div class="ca-custom-chart"><div class="ca-chart-root">Main Topic / Section</div><div class="ca-chart-stem"></div><div class="ca-chart-row">';
            for (var i = 1; i <= n; i++) {
                html += '<div class="ca-chart-box"><div class="ca-chart-box-title">Branch ' + i + '</div><div class="ca-chart-box-sub">Click to edit details</div></div>';
            }
            html += '</div></div><p><br></p>';
        } else if (kind === 3) {
            html = '<div class="ca-custom-chart"><div class="ca-chart-row">' +
                '<div class="ca-chart-box" style="max-width:300px;"><div class="ca-chart-box-title">Concept / Rule A</div><div class="ca-chart-box-sub">Click to edit points</div></div>' +
                '<span class="ca-chart-arrow">&harr;</span>' +
                '<div class="ca-chart-box" style="max-width:300px;background:#ecfdf5;border-color:#059669;"><div class="ca-chart-box-title" style="color:#065f46;">Concept / Rule B</div><div class="ca-chart-box-sub">Click to edit points</div></div>' +
                '</div></div><p><br></p>';
        } else {
            var sStr = window.prompt('How many steps in flowchart? (2 to 6)', '3');
            var s = Math.max(2, Math.min(6, parseInt(sStr, 10) || 3));
            html = '<div class="ca-custom-chart"><div class="ca-chart-row">';
            for (var j = 1; j <= s; j++) {
                if (j > 1) html += '<span class="ca-chart-arrow">&rarr;</span>';
                html += '<div class="ca-chart-box"><div class="ca-chart-box-title">Step ' + j + '</div><div class="ca-chart-box-sub">Click to edit step</div></div>';
            }
            html += '</div></div><p><br></p>';
        }
        insertHtmlAtCursor(html);
    }
    function insertCustomTable() {
        var rStr = window.prompt('Number of rows (including header):', '3');
        if (!rStr) return;
        var cStr = window.prompt('Number of columns:', '2');
        if (!cStr) return;
        var rows = Math.max(1, Math.min(20, parseInt(rStr, 10) || 3));
        var cols = Math.max(1, Math.min(10, parseInt(cStr, 10) || 2));
        var cls = isQuickMode() ? 'styled-table' : 'book-table';
        var html = '<table class="' + cls + '"><thead><tr>';
        for (var c = 0; c < cols; c++) html += '<th>Heading ' + (c + 1) + '</th>';
        html += '</tr></thead><tbody>';
        for (var r = 1; r < rows; r++) {
            html += '<tr>';
            for (var c2 = 0; c2 < cols; c2++) html += '<td>Enter text</td>';
            html += '</tr>';
        }
        html += '</tbody></table><p><br></p>';
        insertHtmlAtCursor(html);
    }

    function addTableRow() {
        var sel = window.getSelection();
        if (!sel || !sel.rangeCount) return;
        var tr = findParentTag(sel.getRangeAt(0).startContainer, ['TR']);
        var tbl = findParentTag(sel.getRangeAt(0).startContainer, ['TABLE']);
        if (!tbl) { window.alert('Place your cursor inside a table first.'); return; }
        var colCount = (tr ? tr.children.length : (tbl.rows[0] ? tbl.rows[0].cells.length : 2));
        var newTr = document.createElement('tr');
        for (var i = 0; i < colCount; i++) {
            var td = document.createElement('td');
            td.textContent = 'New cell';
            newTr.appendChild(td);
        }
        if (tr && tr.parentElement) tr.parentElement.insertBefore(newTr, tr.nextSibling);
        else (tbl.tBodies[0] || tbl).appendChild(newTr);
        scheduleSave();
    }

    function addTableCol() {
        var sel = window.getSelection();
        if (!sel || !sel.rangeCount) return;
        var tbl = findParentTag(sel.getRangeAt(0).startContainer, ['TABLE']);
        if (!tbl) { window.alert('Place your cursor inside a table first.'); return; }
        Array.prototype.slice.call(tbl.rows).forEach(function (row, idx) {
            var cell = document.createElement(idx === 0 && row.parentElement.tagName === 'THEAD' ? 'th' : 'td');
            cell.textContent = idx === 0 ? 'Column' : 'Cell';
            row.appendChild(cell);
        });
        scheduleSave();
    }

    function deleteTableRow() {
        var sel = window.getSelection();
        if (!sel || !sel.rangeCount) return;
        var tr = findParentTag(sel.getRangeAt(0).startContainer, ['TR']);
        if (!tr) { window.alert('Place your cursor inside a table row to delete.'); return; }
        tr.remove();
        scheduleSave();
    }

    function colorSelection(cls) {
        var sel = window.getSelection();
        if (!sel || sel.isCollapsed) { window.alert('Select some text first.'); return; }
        var range = sel.getRangeAt(0);
        var span = document.createElement('span');
        span.className = cls;
        try {
            range.surroundContents(span);
        } catch (e) {
            span.textContent = sel.toString();
            range.deleteContents();
            range.insertNode(span);
        }
        scheduleSave();
    }

    function deleteCurrentBlock() {
        var sel = window.getSelection();
        if (!sel || !sel.rangeCount) return;
        var blk = findParentTag(sel.getRangeAt(0).startContainer, ['TABLE', 'P', 'UL', 'OL', 'H2', 'H3', 'H4', 'DIV']);
        if (!blk || blk.classList.contains('book-page') || blk.classList.contains('ff-node-body')) {
            window.alert('Place your cursor inside a paragraph, list, heading, or table to delete it.');
            return;
        }
        if (blk.tagName === 'TABLE' && !window.confirm('Delete this entire table?')) return;
        blk.remove();
        scheduleSave();
    }

    function toggleEditMode(forceState) {
        editActive = (typeof forceState === 'boolean') ? forceState : !editActive;
        var targets = getEditableTargets();
        targets.forEach(function (el) {
            el.contentEditable = editActive ? 'true' : 'false';
            el.setAttribute('data-ca-editing', editActive ? '1' : '0');
        });
        var btn = document.getElementById('caLiveEditToggleBtn');
        var bar = document.getElementById('caLiveEditBar');
        if (btn) {
            btn.classList.toggle('active', editActive);
            btn.innerHTML = editActive ? '&#10003; Editing ON' : '&#9998; Edit Content';
        }
        if (bar) bar.classList.toggle('open', editActive);
        if (!editActive) saveEdits();
    }

    function buildUI() {
        injectEditorStyles();
        if (document.getElementById('caLiveEditToggleBtn')) return;

        var btn = document.createElement('button');
        btn.id = 'caLiveEditToggleBtn';
        btn.type = 'button';
        btn.innerHTML = '&#9998; Edit Content';
        btn.title = 'Edit text, delete sections, add tables or color words (auto-saved in browser)';
        btn.onclick = function () { toggleEditMode(); };
        document.body.appendChild(btn);

        var bar = document.createElement('div');
        bar.id = 'caLiveEditBar';
        bar.innerHTML = [
            '<span id="caEditSaveBadge">Editing ON</span>',
            '<span class="ca-ed-sep"></span>',
            '<button type="button" data-cmd="bold" title="Bold"><b>B</b></button>',
            '<button type="button" data-cmd="italic" title="Italic"><i>I</i></button>',
            '<button type="button" data-cmd="insertUnorderedList" title="Bullet List">&bull; List</button>',
            '<button type="button" data-act="h3" title="Add Subheading">+ Heading</button>',
            '<span class="ca-ed-sep"></span>',
            '<button type="button" data-act="table" title="Insert Table">+ Table</button>',
            '<button type="button" data-act="chart" title="Insert Editable Flowchart / Diagram">+ Chart</button>',
            '<button type="button" data-act="row" title="Add Row to Table">+ Row</button>',
            '<button type="button" data-act="col" title="Add Column to Table">+ Col</button>',
            '<button type="button" data-act="delrow" title="Delete Current Row">- Row</button>',
            '<span class="ca-ed-sep"></span>',
            '<button type="button" data-kw="kw-red" style="color:#fca5a5;">Red</button>',
            '<button type="button" data-kw="kw-blue" style="color:#93c5fd;">Blue</button>',
            '<button type="button" data-kw="kw-green" style="color:#6ee7b7;">Green</button>',
            '<button type="button" data-kw="kw-purple" style="color:#c4b5fd;">Purple</button>',
            '<span class="ca-ed-sep"></span>',
            '<button type="button" data-act="delblock" class="ca-ed-danger" title="Delete current paragraph/list/table">Del Block</button>',
            '<button type="button" data-act="reset" class="ca-ed-danger" title="Restore original notes">Reset</button>',
            '<button type="button" data-act="done" class="ca-ed-done">Done</button>'
        ].join('');
        document.body.appendChild(bar);

        bar.addEventListener('mousedown', function (e) { e.preventDefault(); });
        bar.addEventListener('click', function (e) {
            var b = e.target.closest('button');
            if (!b) return;
            var cmd = b.getAttribute('data-cmd');
            var act = b.getAttribute('data-act');
            var kw = b.getAttribute('data-kw');
            if (cmd) { document.execCommand(cmd, false, null); scheduleSave(); return; }
            if (kw) { colorSelection(isQuickMode() ? kw.replace('kw-', 'k-') : kw); return; }
            if (act === 'h3') insertHtmlAtCursor('<h3>New Heading</h3>');
            else if (act === 'table') insertCustomTable();
            else if (act === 'chart') insertCustomChart();
            else if (act === 'row') addTableRow();
            else if (act === 'col') addTableCol();
            else if (act === 'delrow') deleteTableRow();
            else if (act === 'delblock') deleteCurrentBlock();
            else if (act === 'reset') {
                if (window.confirm('Reset all custom edits on this chapter back to original?')) {
                    localStorage.removeItem(STORAGE_KEY);
                    window.location.reload();
                }
            } else if (act === 'done') toggleEditMode(false);
        });

        document.addEventListener('input', function (e) {
            if (editActive && e.target && e.target.getAttribute && e.target.getAttribute('data-ca-editing') === '1') {
                scheduleSave();
            }
        });

        // Prevent canvas pan/drag in Quick Mode while typing/selecting inside an editable card
        ['pointerdown', 'mousedown'].forEach(function (evt) {
            document.addEventListener(evt, function (e) {
                if (editActive && e.target && e.target.closest && e.target.closest('[data-ca-editing="1"]')) {
                    e.stopPropagation();
                }
            }, true);
        });
    }

    window.addEventListener('load', function () {
        setTimeout(function () {
            restoreEdits();
            buildUI();
        }, 120);
    });
})();