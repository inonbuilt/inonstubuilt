/* ==========================================================================
   Calcium Notes — CA Final DT Book & macOS Preview Excel-Ribbon Studio JS
   ========================================================================== */
(function () {
    'use strict';

        var DT_CHAPTERS = [
        { file: 'basic_concepts.html', title: 'Ch 1: Basic Concepts & Tax Rates' },
        { file: 'exempt_income.html', title: 'Ch 2: Exempt Income & Agri' },
        { file: 'pgbp.html', title: 'Ch 3: PGBP' },
        { file: 'capital_gains.html', title: 'Ch 4: Capital Gains' },
        { file: 'other_sources.html', title: 'Ch 5: Other Sources & Gifts' },
        { file: 'clubbing.html', title: 'Ch 6: Clubbing of Income' },
        { file: 'losses_aggregation.html', title: 'Ch 7: Set-Off & Carry Forward' },
        { file: 'deductions_via.html', title: 'Ch 8: Chapter VI-A Deductions' },
        { file: 'assessment_entities.html', title: 'Ch 9: Assessment of Entities' },
        { file: 'trusts_special_entities.html', title: 'Ch 10: Trusts & Special Entities' },
        { file: 'tax_planning_gaar.html', title: 'Ch 11: Tax Planning & GAAR' },
        { file: 'digital_transactions_vda.html', title: 'Ch 12: Digital Tax & VDA' },
        { file: 'tds_tcs_recovery.html', title: 'Ch 13: TDS, TCS & Recovery' },
        { file: 'it_authorities_search_seizure.html', title: 'Ch 14: Search, Seizure & Survey' },
        { file: 'assessment_procedure.html', title: 'Ch 15: Assessment Procedure' },
        { file: 'appeals_revision.html', title: 'Ch 16: Appeals & Revision' },
        { file: 'dispute_resolution.html', title: 'Ch 17: Dispute Resolution (DRC)' },
        { file: 'miscellaneous_provisions.html', title: 'Ch 18: Miscellaneous Provisions' },
        { file: 'unethical_tax_practices.html', title: 'Ch 19: Penalties & Prosecution' },
        { file: 'tax_audit.html', title: 'Ch 20: Tax Audit (44AB & 3CD)' },
        { file: 'non_resident_taxation.html', title: 'Ch 21: Non-Resident Taxation' },
        { file: 'double_taxation_relief.html', title: 'Ch 22: Double Taxation Relief' },
        { file: 'advance_rulings.html', title: 'Ch 23: Board for Advance Rulings' },
        { file: 'transfer_pricing.html', title: 'Ch 24: Transfer Pricing' },
        { file: 'beps.html', title: 'Ch 25: BEPS & MLI' },
        { file: 'tax_treaties_interpretation.html', title: 'Ch 26: Tax Treaty Interpretation' },
        { file: 'model_tax_conventions.html', title: 'Ch 27: Model Tax Conventions' },
        { file: 'latest_developments_international_tax.html', title: 'Ch 28: Pillar 1 & Pillar 2 GloBE' }
    ];

    function getCurrentFileName() {
        var p = (window.location.pathname || '').split('/').pop() || 'basic_concepts.html';
        return p.split('?')[0].split('#')[0];
    }

    function buildShellHTML(pages) {
        var curFile = getCurrentFileName();
        var chIdx = DT_CHAPTERS.findIndex(function (c) { return c.file === curFile; });
        var prevChap = chIdx > 0 ? DT_CHAPTERS[chIdx - 1] : null;
        var nextChap = (chIdx >= 0 && chIdx < DT_CHAPTERS.length - 1) ? DT_CHAPTERS[chIdx + 1] : null;
        var prevNavHtml = prevChap
            ? ('<a href="' + prevChap.file + '" class="site-nav-link" style="font-size:11.5px;">\u2190 Prev: ' + prevChap.title + '</a>')
            : '';
        var nextNavHtml = nextChap
            ? ('<a href="' + nextChap.file + '" class="site-nav-link" style="font-size:11.5px;">Next: ' + nextChap.title + ' \u2192</a>')
            : '';

        var pageOptionsHtml = pages.map(function (pageEl) {
            var key = pageEl.id.replace('page-', '');
            var hdrSpan = pageEl.querySelector('.book-header span');
            var hdrText = hdrSpan ? hdrSpan.textContent.trim() : '';
            var label = key === 'index'
                ? 'Index: Chapter Table of Contents'
                : ('Page ' + key + (hdrText ? ': ' + hdrText : ''));
            return '<option value="' + key + '">' + label.replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</option>';
        }).join('');

        return (
            '<aside class="pv-sidebar" id="pvSidebar" aria-label="Preview Sidebar">' +
                '<div class="pv-sidebar-header">' +
                    '<div class="pv-sidebar-tabs">' +
                        '<button type="button" class="pv-sidebar-tab active" data-tab="thumbs" onclick="PreviewApp.setSidebarTab(\'thumbs\')">Thumbnails</button>' +
                        '<button type="button" class="pv-sidebar-tab" data-tab="toc" onclick="PreviewApp.setSidebarTab(\'toc\')">Contents</button>' +
                        '<button type="button" class="pv-sidebar-tab" data-tab="notes" onclick="PreviewApp.setSidebarTab(\'notes\')">Notes</button>' +
                    '</div>' +
                    '<button type="button" class="pv-btn" onclick="PreviewApp.toggleSidebar(false)" title="Close Sidebar">&#10005;</button>' +
                '</div>' +
                '<div class="pv-sidebar-body" id="pvSidebarBody"></div>' +
            '</aside>' +

            '<div class="book-toolbar" id="pvToolbar">' +
                '<div class="pv-nav-grip-bar" id="pvNavDragHandle" title="Drag anywhere to move navigation bar \u2022 Double-click to dock to top">' +
                    '<div style="display:flex; align-items:center; gap:6px; font-weight:600;">' +
                        '<span style="letter-spacing:1px; color:#64748b;">&#8942;&#8942;</span>' +
                        '<span>Preview Book Nav (Drag to Move &bull; Drag Edges to Resize)</span>' +
                    '</div>' +
                    '<div style="display:flex; align-items:center; gap:4px;" onpointerdown="event.stopPropagation()">' +
                        '<button type="button" class="pv-btn pill active" id="btnNavPin" style="height:22px; font-size:11px; padding:0 7px;" onclick="PreviewApp.toggleNavPin()" title="Pin / Unpin Navigation Bar">&#128204; Pinned</button>' +
                        '<button type="button" class="pv-btn" style="height:22px; font-size:11px; padding:0 6px;" onclick="PreviewApp.setNavPreset(\'compact\')" title="Narrow Floating Bar">Compact</button>' +
                        '<button type="button" class="pv-btn" style="height:22px; font-size:11px; padding:0 6px;" onclick="PreviewApp.setNavPreset(\'wide\')" title="Full Width Bar">Wide</button>' +
                        '<button type="button" class="pv-btn" id="btnNavDock" style="height:22px; font-size:11px; padding:0 6px; display:none;" onclick="PreviewApp.resetNavPosition()" title="Dock back to top">&#8679; Dock Top</button>' +
                        '<button type="button" class="pv-btn" id="btnNavCollapse" style="height:22px; min-width:22px; font-size:11px; padding:0 6px;" onclick="PreviewApp.toggleNavCollapse()" title="Collapse / Expand Nav">&#9652;</button>' +
                    '</div>' +
                '</div>' +

                '<div class="pv-ribbon-tabs-bar" id="pvRibbonTabsBar">' +
                    '<div class="pv-ribbon-tabs" role="tablist" aria-label="Preview Nav Tabs">' +
                        '<button type="button" class="pv-ribbon-tab active" data-ribbon-tab="home" onclick="PreviewApp.setRibbonTab(\'home\')">Home</button>' +
                        '<button type="button" class="pv-ribbon-tab" data-ribbon-tab="draw" onclick="PreviewApp.setRibbonTab(\'draw\')">Draw</button>' +
                        '<button type="button" class="pv-ribbon-tab" data-ribbon-tab="insert" onclick="PreviewApp.setRibbonTab(\'insert\')">Insert</button>' +
                        '<button type="button" class="pv-ribbon-tab" data-ribbon-tab="view" onclick="PreviewApp.setRibbonTab(\'view\')">View</button>' +
                    '</div>' +
                    '<div style="display:flex; align-items:center; gap:8px; padding-bottom:4px; flex-wrap:wrap;">' +
                        prevNavHtml +
                        nextNavHtml +
                        '<span id="pvSaveStatus" title="All markup, notes, bookmarks, signatures & settings are saved locally in your browser" style="font-size:11px; font-weight:600; color:#15803d; background:#dcfce7; border:1px solid #bbf7d0; border-radius:999px; padding:2px 8px; white-space:nowrap;">&#10003; Saved locally</span>' +
                    '</div>' +
                '</div>' +

                '<div class="pv-toolbar-body" id="pvToolbarBody">' +
                    '<!-- HOME TAB -->' +
                    '<div class="pv-ribbon-panel active" data-ribbon-panel="home">' +
                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<button type="button" class="pv-btn pv-sidebar-btn" onclick="PreviewApp.toggleSidebar()" title="Thumbnails & Notes Sidebar">' +
                                    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/></svg>' +
                                    '<span>Sidebar</span>' +
                                '</button>' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn" onclick="PreviewApp.prevPage()" title="Previous Page">&#8249;</button>' +
                                    '<select id="pageSelect" onchange="goToPage(this.value)" style="border:none; background:transparent; font-size:12px; font-weight:600; color:#0f172a; padding:2px 4px; max-width:190px; cursor:pointer;">' +
                                        pageOptionsHtml +
                                    '</select>' +
                                    '<button type="button" class="pv-btn" onclick="PreviewApp.nextPage()" title="Next Page">&#8250;</button>' +
                                '</div>' +
                                '<span id="pageIndicatorTop" style="color: var(--heading-color); font-weight: bold; font-size: 11.5px;">Index</span>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Pages</div>' +
                        '</div>' +

                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn active" data-tool="cursor" onclick="PreviewApp.setTool(\'cursor\')" title="Read & Select Text (V)">Read</button>' +
                                    '<button type="button" class="pv-btn" data-tool="select" onclick="PreviewApp.setTool(\'select\')" title="Select & Move Objects (S)">Select</button>' +
                                    '<button type="button" class="pv-btn" data-tool="pencil" onclick="PreviewApp.setTool(\'pencil\')" title="Pencil (P)">Pencil</button>' +
                                    '<button type="button" class="pv-btn" data-tool="pen" onclick="PreviewApp.setTool(\'pen\')" title="Pen (D)">Pen</button>' +
                                    '<button type="button" class="pv-btn" data-tool="highlighter" onclick="PreviewApp.setTool(\'highlighter\')" title="Freehand Highlighter (H)">Highlight</button>' +
                                    '<button type="button" class="pv-btn" data-tool="texthl" onclick="PreviewApp.setTool(\'texthl\')" title="Text Highlighter (A)">Text HL</button>' +
                                    '<button type="button" class="pv-btn" data-tool="eraser" onclick="PreviewApp.setTool(\'eraser\')" title="Eraser (E)">Eraser</button>' +
                                '</div>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Quick Markup</div>' +
                        '</div>' +

                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<div class="pv-palette" style="display:inline-flex; align-items:center; gap:4px;">' +
                                    '<button type="button" class="pv-color-swatch active" data-color="#111111" style="background:#111111;" title="Black"></button>' +
                                    '<button type="button" class="pv-color-swatch" data-color="#0d47a1" style="background:#0d47a1;" title="Blue"></button>' +
                                    '<button type="button" class="pv-color-swatch" data-color="#c62828" style="background:#c62828;" title="Red"></button>' +
                                    '<button type="button" class="pv-color-swatch" data-color="#2e7d32" style="background:#2e7d32;" title="Green"></button>' +
                                    '<button type="button" class="pv-color-swatch" data-color="#fff176" style="background:#fff176;" title="Yellow Highlighter"></button>' +
                                    '<button type="button" class="pv-color-swatch" data-color="#f48fb1" style="background:#f48fb1;" title="Pink Highlighter"></button>' +
                                    '<button type="button" class="pv-color-swatch" data-color="#81d4fa" style="background:#81d4fa;" title="Blue Highlighter"></button>' +
                                    '<input type="color" class="pv-color-custom" value="#0d47a1" title="Custom Color">' +
                                '</div>' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn pv-undo-btn" onclick="PreviewApp.undo()" title="Undo (Ctrl/Cmd + Z)" disabled>&#8630;</button>' +
                                    '<button type="button" class="pv-btn pv-redo-btn" onclick="PreviewApp.redo()" title="Redo (Ctrl/Cmd + Shift + Z)" disabled>&#8631;</button>' +
                                '</div>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Color &amp; Undo</div>' +
                        '</div>' +

                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn" onclick="PreviewApp.stepZoom(-0.15)" title="Zoom Out (-)">&#8722;</button>' +
                                    '<span class="pv-zoom-label" onclick="PreviewApp.setZoom(1)" title="Reset Zoom">100%</span>' +
                                    '<button type="button" class="pv-btn" onclick="PreviewApp.stepZoom(0.15)" title="Zoom In (+)">+</button>' +
                                '</div>' +
                                '<button type="button" class="pv-btn pill pv-magnifier-btn" onclick="PreviewApp.toggleMagnifier()" title="Magnifier Glass (M)">&#128269; Loupe</button>' +
                                '<button type="button" class="pv-btn pv-search-btn" onclick="PreviewApp.toggleSearch()" title="Find in Book (Ctrl/Cmd + F)">Find</button>' +
                                '<button type="button" class="pv-btn pv-bookmark-btn" onclick="PreviewApp.toggleCurrentBookmark()" title="Bookmark Page (B)">&#128278;</button>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Reader Tools</div>' +
                        '</div>' +
                    '</div>' +

                    '<!-- DRAW TAB -->' +
                    '<div class="pv-ribbon-panel" data-ribbon-panel="draw">' +
                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn active" data-tool="cursor" onclick="PreviewApp.setTool(\'cursor\')" title="Read & Text Select (V)">Read</button>' +
                                    '<button type="button" class="pv-btn" data-tool="select" onclick="PreviewApp.setTool(\'select\')" title="Select, Move & Resize (S)">Select</button>' +
                                    '<button type="button" class="pv-btn" data-tool="pencil" onclick="PreviewApp.setTool(\'pencil\')" title="Pencil - Fine Sketching (P)">Pencil</button>' +
                                    '<button type="button" class="pv-btn" data-tool="pen" onclick="PreviewApp.setTool(\'pen\')" title="Pen - Smooth Ink Writing (D)">Pen</button>' +
                                    '<button type="button" class="pv-btn" data-tool="highlighter" onclick="PreviewApp.setTool(\'highlighter\')" title="Freehand Highlighter (H)">Highlight</button>' +
                                    '<button type="button" class="pv-btn" data-tool="texthl" onclick="PreviewApp.setTool(\'texthl\')" title="Text Highlighter - Drag over words (A)">Text HL</button>' +
                                    '<button type="button" class="pv-btn" data-tool="eraser" onclick="PreviewApp.setTool(\'eraser\')" title="Eraser (E)">Eraser</button>' +
                                '</div>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Pens &amp; Highlighters</div>' +
                        '</div>' +

                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<div class="pv-palette" style="display:inline-flex; align-items:center; gap:5px;">' +
                                    '<button type="button" class="pv-color-swatch active" data-color="#111111" style="background:#111111;" title="Ink Black"></button>' +
                                    '<button type="button" class="pv-color-swatch" data-color="#0d47a1" style="background:#0d47a1;" title="Blue Ink"></button>' +
                                    '<button type="button" class="pv-color-swatch" data-color="#c62828" style="background:#c62828;" title="Red Ink"></button>' +
                                    '<button type="button" class="pv-color-swatch" data-color="#2e7d32" style="background:#2e7d32;" title="Green Ink"></button>' +
                                    '<button type="button" class="pv-color-swatch" data-color="#fff176" style="background:#fff176;" title="Yellow Highlighter"></button>' +
                                    '<button type="button" class="pv-color-swatch" data-color="#a5d6a7" style="background:#a5d6a7;" title="Mint Highlighter"></button>' +
                                    '<button type="button" class="pv-color-swatch" data-color="#f48fb1" style="background:#f48fb1;" title="Pink Highlighter"></button>' +
                                    '<button type="button" class="pv-color-swatch" data-color="#81d4fa" style="background:#81d4fa;" title="Sky Blue Highlighter"></button>' +
                                    '<button type="button" class="pv-color-swatch" data-color="#ce93d8" style="background:#ce93d8;" title="Purple Highlighter"></button>' +
                                    '<input type="color" class="pv-color-custom" value="#0d47a1" title="Custom Color Picker">' +
                                '</div>' +
                                '<div class="pv-prop-group" title="Stroke Thickness / Tip Size">' +
                                    '<span>Size</span>' +
                                    '<input type="range" class="pv-stroke-slider" min="1" max="32" value="3">' +
                                    '<span class="pv-stroke-val" style="min-width:24px; font-weight:700;">3px</span>' +
                                '</div>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Ink Colors &amp; Size</div>' +
                        '</div>' +

                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn pv-undo-btn" onclick="PreviewApp.undo()" title="Undo" disabled>&#8630; Undo</button>' +
                                    '<button type="button" class="pv-btn pv-redo-btn" onclick="PreviewApp.redo()" title="Redo" disabled>Redo &#8631;</button>' +
                                '</div>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">History</div>' +
                        '</div>' +

                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<button type="button" class="pv-btn danger" onclick="PreviewApp.clearCurrentPage()">&#128465;&#65039; Clear Page</button>' +
                                '<button type="button" class="pv-btn danger" onclick="PreviewApp.clearAllAnnotations()">&#9888;&#65039; Clear All</button>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Reset</div>' +
                        '</div>' +
                    '</div>' +

                    '<!-- INSERT TAB -->' +
                    '<div class="pv-ribbon-panel" data-ribbon-panel="insert">' +
                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn" data-shape="rect" onclick="PreviewApp.setShape(\'rect\')">&#9645; Rect</button>' +
                                    '<button type="button" class="pv-btn" data-shape="roundrect" onclick="PreviewApp.setShape(\'roundrect\')">&#9634; Box</button>' +
                                    '<button type="button" class="pv-btn" data-shape="ellipse" onclick="PreviewApp.setShape(\'ellipse\')">&#9711; Circle</button>' +
                                    '<button type="button" class="pv-btn" data-shape="line" onclick="PreviewApp.setShape(\'line\')">&#9585; Line</button>' +
                                    '<button type="button" class="pv-btn" data-shape="arrow" onclick="PreviewApp.setShape(\'arrow\')">&#8599; Arrow</button>' +
                                    '<button type="button" class="pv-btn" data-shape="callout" onclick="PreviewApp.setShape(\'callout\')">&#128172; Callout</button>' +
                                '</div>' +
                                '<div class="pv-prop-group">' +
                                    '<span>Fill</span>' +
                                    '<select class="pv-fill-select" onchange="PreviewApp.setFillMode(this.value)">' +
                                        '<option value="none">None</option>' +
                                        '<option value="tint">Tint</option>' +
                                        '<option value="white">White</option>' +
                                    '</select>' +
                                '</div>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Shapes &amp; Callouts (R)</div>' +
                        '</div>' +

                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn" data-tool="text" onclick="PreviewApp.setTool(\'text\')" title="Add Text Box (T)">Text Box</button>' +
                                    '<button type="button" class="pv-btn" data-tool="note" onclick="PreviewApp.setTool(\'note\')" title="Add Sticky Note (N)">Sticky Note</button>' +
                                    '<button type="button" class="pv-btn" data-tool="signature" onclick="PreviewApp.openSignatureModal()" title="Signatures (G)">Signature</button>' +
                                '</div>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Text, Notes &amp; Sign</div>' +
                        '</div>' +

                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<button type="button" class="pv-btn pv-bookmark-btn" onclick="PreviewApp.toggleCurrentBookmark()" title="Bookmark Current Page (B)">&#128278; Bookmark</button>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Page Mark</div>' +
                        '</div>' +

                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<div class="pv-palette" style="display:inline-flex; align-items:center; gap:4px;">' +
                                    '<button type="button" class="pv-color-swatch active" data-color="#111111" style="background:#111111;" title="Black"></button>' +
                                    '<button type="button" class="pv-color-swatch" data-color="#0d47a1" style="background:#0d47a1;" title="Blue"></button>' +
                                    '<button type="button" class="pv-color-swatch" data-color="#c62828" style="background:#c62828;" title="Red"></button>' +
                                    '<button type="button" class="pv-color-swatch" data-color="#2e7d32" style="background:#2e7d32;" title="Green"></button>' +
                                    '<input type="color" class="pv-color-custom" value="#c62828" title="Custom Color">' +
                                '</div>' +
                                '<div class="pv-prop-group">' +
                                    '<span>Size</span>' +
                                    '<input type="range" class="pv-stroke-slider" min="1" max="32" value="3">' +
                                    '<span class="pv-stroke-val" style="min-width:24px; font-weight:700;">3px</span>' +
                                '</div>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Shape Style</div>' +
                        '</div>' +
                    '</div>' +

                    '<!-- VIEW TAB -->' +
                    '<div class="pv-ribbon-panel" data-ribbon-panel="view">' +
                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn active" id="viewContinuousBtn" onclick="PreviewApp.setViewMode(\'continuous\')">Scroll</button>' +
                                    '<button type="button" class="pv-btn" id="viewSingleBtn" onclick="PreviewApp.setViewMode(\'single\')">1-Page</button>' +
                                    '<button type="button" class="pv-btn" id="viewTwoUpBtn" onclick="PreviewApp.setViewMode(\'two-up\')">2-Page</button>' +
                                '</div>' +
                                '<button type="button" class="pv-btn pv-sidebar-btn" onclick="PreviewApp.toggleSidebar()">Sidebar</button>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Book Views</div>' +
                        '</div>' +

                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn" onclick="PreviewApp.stepZoom(-0.15)">&#8722;</button>' +
                                    '<span class="pv-zoom-label" onclick="PreviewApp.setZoom(1)">100%</span>' +
                                    '<button type="button" class="pv-btn" onclick="PreviewApp.stepZoom(0.15)">+</button>' +
                                    '<button type="button" class="pv-btn" onclick="PreviewApp.fitWidth()">Fit</button>' +
                                '</div>' +
                                '<button type="button" class="pv-btn pill pv-magnifier-btn" onclick="PreviewApp.toggleMagnifier()">&#128269; Magnifier Glass</button>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Zoom &amp; Loupe</div>' +
                        '</div>' +

                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<div class="pv-btn-group">' +
                                    '<button type="button" class="pv-btn active" data-theme-btn="white" onclick="PreviewApp.setTheme(\'white\')">&#9728;&#65039; Crisp White</button>' +
                                    '<button type="button" class="pv-btn" data-theme-btn="sepia" onclick="PreviewApp.setTheme(\'sepia\')">&#128220; Warm Sepia</button>' +
                                    '<button type="button" class="pv-btn" data-theme-btn="night" onclick="PreviewApp.setTheme(\'night\')">&#127769; Night Reader</button>' +
                                '</div>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Paper Theme</div>' +
                        '</div>' +

                        '<div class="pv-ribbon-group">' +
                            '<div class="pv-ribbon-group-items">' +
                                '<button type="button" class="pv-btn pv-search-btn" onclick="PreviewApp.toggleSearch()">&#128270; Find in Book</button>' +
                            '</div>' +
                            '<div class="pv-ribbon-group-label">Search</div>' +
                        '</div>' +
                    '</div>' +

                    '<div class="pv-search-bar" id="pvSearchBar">' +
                        '<input type="text" class="pv-search-input" id="pvSearchInput" placeholder="Find in chapter (e.g. Section, Circular, RCM, ITC)..." oninput="PreviewApp.runSearch(this.value)">' +
                        '<span class="pv-search-count" id="pvSearchCount">0 / 0</span>' +
                        '<button type="button" class="pv-btn" onclick="PreviewApp.stepSearch(-1)" title="Previous">&#9650;</button>' +
                        '<button type="button" class="pv-btn" onclick="PreviewApp.stepSearch(1)" title="Next">&#9660;</button>' +
                        '<button type="button" class="pv-btn" onclick="PreviewApp.toggleSearch(false)" title="Close">&#10005;</button>' +
                    '</div>' +
                '</div>' +

                '<div class="pv-nav-resizer pv-nav-resizer-l" id="pvNavResizeL" title="Drag to adjust nav width"></div>' +
                '<div class="pv-nav-resizer pv-nav-resizer-r" id="pvNavResizeR" title="Drag to adjust nav width"></div>' +
                '<div class="pv-nav-resizer pv-nav-resizer-br" id="pvNavResizeBR" title="Drag to adjust nav width & height">&#9698;</div>' +
            '</div>' +

            '<main id="pvBookStage"></main>' +

            '<div class="pv-single-pager" id="pvSinglePager">' +
                '<button type="button" class="pv-btn pill" onclick="PreviewApp.prevPage()">&larr; Prev Page</button>' +
                '<span id="pvSinglePageLabel" style="font-weight:700; color:#0f172a;">Index</span>' +
                '<button type="button" class="pv-btn pill" onclick="PreviewApp.nextPage()">Next Page &rarr;</button>' +
            '</div>' +

            '<div class="pv-sel-popover" id="pvSelPopover">' +
                '<span style="font-size:11px; color:#cbd5e1; margin-right:2px;">Mark:</span>' +
                '<button type="button" class="pv-sel-dot" style="background:#fff176;" onclick="PreviewApp.highlightSelection(\'#fff176\',\'highlight\')" title="Yellow"></button>' +
                '<button type="button" class="pv-sel-dot" style="background:#a5d6a7;" onclick="PreviewApp.highlightSelection(\'#a5d6a7\',\'highlight\')" title="Green"></button>' +
                '<button type="button" class="pv-sel-dot" style="background:#f48fb1;" onclick="PreviewApp.highlightSelection(\'#f48fb1\',\'highlight\')" title="Pink"></button>' +
                '<button type="button" class="pv-sel-dot" style="background:#81d4fa;" onclick="PreviewApp.highlightSelection(\'#81d4fa\',\'highlight\')" title="Blue"></button>' +
                '<button type="button" class="pv-sel-dot" style="background:#ce93d8;" onclick="PreviewApp.highlightSelection(\'#ce93d8\',\'highlight\')" title="Purple"></button>' +
                '<button type="button" class="pv-sel-btn" onclick="PreviewApp.highlightSelection(\'#c62828\',\'underline\')" title="Underline"><u>U</u></button>' +
                '<button type="button" class="pv-sel-btn" onclick="PreviewApp.highlightSelection(\'#c62828\',\'strike\')" title="Strike"><s>S</s></button>' +
                '<button type="button" class="pv-sel-btn" onclick="PreviewApp.addNoteForSelection()" title="Attach Sticky Note">Note</button>' +
                '<button type="button" class="pv-sel-btn" onclick="PreviewApp.copySelection()" title="Copy">Copy</button>' +
            '</div>' +

            '<div class="pv-note-editor" id="pvNoteEditor">' +
                '<div class="pv-note-editor-head">' +
                    '<span id="pvNoteTitle">Sticky Note</span>' +
                    '<div style="display:flex; align-items:center; gap:5px;">' +
                        '<button type="button" class="pv-sel-dot" style="background:#fef08a; border-color:#ca8a04; width:14px; height:14px;" onclick="PreviewApp.recolorActiveNote(\'#fef08a\',\'#eab308\')"></button>' +
                        '<button type="button" class="pv-sel-dot" style="background:#bfdbfe; border-color:#2563eb; width:14px; height:14px;" onclick="PreviewApp.recolorActiveNote(\'#bfdbfe\',\'#3b82f6\')"></button>' +
                        '<button type="button" class="pv-sel-dot" style="background:#bbf7d0; border-color:#16a34a; width:14px; height:14px;" onclick="PreviewApp.recolorActiveNote(\'#bbf7d0\',\'#22c55e\')"></button>' +
                        '<button type="button" class="pv-sel-dot" style="background:#fbcfe8; border-color:#db2777; width:14px; height:14px;" onclick="PreviewApp.recolorActiveNote(\'#fbcfe8\',\'#ec4899\')"></button>' +
                        '<button type="button" class="pv-btn" style="height:20px; min-width:20px; padding:0 4px; color:#b91c1c;" onclick="PreviewApp.deleteActiveNote()">&#128465;</button>' +
                        '<button type="button" class="pv-btn" style="height:20px; min-width:20px; padding:0 4px;" onclick="PreviewApp.closeNoteEditor()">&#10005;</button>' +
                    '</div>' +
                '</div>' +
                '<textarea id="pvNoteTextarea" placeholder="Write your CA Final DT section reference, circular note, or mnemonic..."></textarea>' +
            '</div>' +

            '<div class="pv-magnifier-lens" id="pvMagnifierLens">' +
                '<div class="pv-magnifier-stage" id="pvMagnifierStage"></div>' +
                '<div class="pv-magnifier-glass-glare"></div>' +
                '<div class="pv-magnifier-crosshair"></div>' +
                '<div class="pv-magnifier-badge" id="pvMagnifierBadge">2.2x</div>' +
            '</div>' +

            '<div class="pv-mag-hud" id="pvMagHud">' +
                '<span>&#128269; Magnifier</span>' +
                '<button type="button" onclick="PreviewApp.setMagPower(1.6)">1.6x</button>' +
                '<button type="button" class="active" onclick="PreviewApp.setMagPower(2.2)">2.2x</button>' +
                '<button type="button" onclick="PreviewApp.setMagPower(3.0)">3.0x</button>' +
                '<button type="button" onclick="PreviewApp.setMagPower(4.0)">4.0x</button>' +
                '<span style="opacity:0.4;">|</span>' +
                '<button type="button" onclick="PreviewApp.setMagSize(160)">S</button>' +
                '<button type="button" onclick="PreviewApp.setMagSize(220)">M</button>' +
                '<button type="button" onclick="PreviewApp.setMagSize(300)">L</button>' +
                '<button type="button" onclick="PreviewApp.toggleMagnifier(false)" style="background:#dc2626;">Close (Esc)</button>' +
            '</div>' +

            '<div class="pv-modal-backdrop" id="pvSigModal">' +
                '<div class="pv-modal">' +
                    '<div class="pv-modal-header">' +
                        '<span>&#9997;&#65039; Preview Signature Studio</span>' +
                        '<button type="button" class="pv-btn" onclick="PreviewApp.closeSignatureModal()">&#10005;</button>' +
                    '</div>' +
                    '<div class="pv-modal-body">' +
                        '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; gap:8px; flex-wrap:wrap;">' +
                            '<div class="pv-btn-group">' +
                                '<button type="button" class="pv-btn active" id="sigTabDraw" onclick="PreviewApp.setSigTab(\'draw\')">Trackpad / Draw</button>' +
                                '<button type="button" class="pv-btn" id="sigTabType" onclick="PreviewApp.setSigTab(\'type\')">Type Name</button>' +
                            '</div>' +
                            '<div style="display:flex; align-items:center; gap:6px;">' +
                                '<button type="button" class="pv-color-swatch active" style="background:#111111;" onclick="PreviewApp.setSigColor(\'#111111\', this)"></button>' +
                                '<button type="button" class="pv-color-swatch" style="background:#0d47a1;" onclick="PreviewApp.setSigColor(\'#0d47a1\', this)"></button>' +
                                '<button type="button" class="pv-color-swatch" style="background:#c62828;" onclick="PreviewApp.setSigColor(\'#c62828\', this)"></button>' +
                                '<button type="button" class="pv-btn" onclick="PreviewApp.clearSigPad()">Clear</button>' +
                            '</div>' +
                        '</div>' +
                        '<div id="sigDrawWrap"><canvas id="pvSigCanvas" class="pv-sig-pad" width="440" height="170"></canvas></div>' +
                        '<div id="sigTypeWrap" style="display:none;">' +
                            '<input type="text" id="pvSigTypeInput" placeholder="Type your signature name..." style="width:100%; padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:15px; margin-bottom:10px;">' +
                            '<div id="pvSigTypePreview" style="height:110px; border:1.5px dashed #94a3b8; border-radius:10px; background:#f8fafc; display:flex; align-items:center; justify-content:center; font-family:\'Brush Script MT\',\'Segoe Script\',cursive; font-size:42px; color:#111111;">Your Signature</div>' +
                        '</div>' +
                        '<div style="display:flex; justify-content:space-between; align-items:center; margin-top:12px;">' +
                            '<span style="font-size:11.5px; color:#64748b;">Saved signatures can be stamped anywhere in the book.</span>' +
                            '<button type="button" class="pv-btn pill active" onclick="PreviewApp.saveAndPlaceSignature()">Save &amp; Stamp</button>' +
                        '</div>' +
                        '<div id="pvSigSavedSection" style="margin-top:14px; border-top:1px solid #e2e8f0; padding-top:10px;">' +
                            '<div style="font-size:12px; font-weight:700; color:#334155;">Saved Signatures (click to place):</div>' +
                            '<div class="pv-sig-saved-list" id="pvSigSavedList"></div>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
            '</div>'
        );
    }

    function bootIdtBook() {
        var pages = Array.from(document.querySelectorAll('.book-page'));
        if (!pages.length) return;

        var slug = getCurrentFileName().replace(/\.html$/i, '');
        var STORAGE_KEY = 'calcium_dt_preview_' + slug + '_v1';
        var IDB_NAME = 'CalciumDTPreviewDB';
        var IDB_STORE = 'bookState';
        var IDB_KEY = 'idt_' + slug + '_v1';
        var PAGE_ORDER = pages.map(function (p) { return p.id.replace('page-', ''); });
        var totalNumbered = PAGE_ORDER.filter(function (k) { return k !== 'index'; }).length;
        var SVG_NS = 'http://www.w3.org/2000/svg';

        // Inject Excel Preview Ribbon UI shell at top of body before first book-page
        var shellWrap = document.createElement('div');
        shellWrap.innerHTML = buildShellHTML(pages);
        var firstNode = document.body.firstChild;
        while (shellWrap.firstChild) {
            document.body.insertBefore(shellWrap.firstChild, firstNode);
        }

        // Keep bottom chapter nav row outside stage, right after single pager
        var bottomNav = document.querySelector('.chapter-nav-row');
        var singlePager = document.getElementById('pvSinglePager');
        if (bottomNav && singlePager && singlePager.parentNode) {
            singlePager.parentNode.insertBefore(bottomNav, singlePager.nextSibling);
        }

        var state = {
            pages: {},
            bookmarks: [],
            signatures: [],
            theme: 'white',
            prefs: {},
            updatedAt: 0
        };

        var currentTool = 'cursor';
        var currentShape = 'arrow';
        var fillMode = 'none';
        var currentZoom = 1;
        var viewMode = 'continuous';
        var activePageKey = PAGE_ORDER[0] || 'index';
        var sidebarOpen = false;
        var sidebarTab = 'thumbs';
        var ribbonTab = 'home';
        var isBooting = true;

        var navState = {
            v: 2,
            pinned: true,
            floating: false,
            left: 20,
            top: 10,
            docTop: null,
            width: null,
            maxHeight: null,
            collapsed: false
        };

        var toolSettings = {
            pencil:      { color: '#111111', width: 2 },
            pen:         { color: '#0d47a1', width: 3.5 },
            highlighter: { color: '#fff176', width: 18 },
            texthl:      { color: '#fff176', width: 18 },
            shape:       { color: '#c62828', width: 3 },
            text:        { color: '#0d47a1', width: 14 },
            note:        { color: '#fef08a', width: 14 }
        };

        var undoStack = [];
        var redoStack = [];
        var selectedItem = null;
        var pendingSigDataUrl = null;
        var activeNoteRef = null;
        var savedSelectionRange = null;
        var activeTextBoxDrag = null;

        var magActive = false;
        var magPower = 2.2;
        var magSize = 220;
        var magClonedPageKey = null;
        var magDirty = true;
        var lastPointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

        var searchHits = [];
        var searchIdx = -1;
        var pageMap = new Map();

        function uid() {
            return 'a_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
        }

        function setCurrentPageUI(pageId) {
            var label = pageId === 'index' ? 'Index' : ('Page ' + pageId + ' of ' + totalNumbered);
            var topEl = document.getElementById('pageIndicatorTop');
            var selEl = document.getElementById('pageSelect');
            var singleEl = document.getElementById('pvSinglePageLabel');
            if (topEl) topEl.textContent = label;
            if (selEl) selEl.value = pageId;
            if (singleEl) singleEl.textContent = label;
            onActivePageChanged(pageId);
        }

        window.setCurrentPageUI = setCurrentPageUI;
        window.goToPage = function (pageVal) { navigateToPage(pageVal); };

        function ensurePageData(pageKey) {
            if (!state.pages[pageKey]) {
                state.pages[pageKey] = { strokes: [], textBoxes: [], notes: [], textHighlights: [] };
            }
            var p = state.pages[pageKey];
            if (!p.strokes) p.strokes = [];
            if (!p.textBoxes) p.textBoxes = [];
            if (!p.notes) p.notes = [];
            if (!p.textHighlights) p.textHighlights = [];
            return p;
        }

        function openIdb() {
            return new Promise(function (resolve, reject) {
                if (!window.indexedDB) return reject(new Error('IndexedDB unavailable'));
                var req = indexedDB.open(IDB_NAME, 1);
                req.onupgradeneeded = function () {
                    var db = req.result;
                    if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
                };
                req.onsuccess = function () { resolve(req.result); };
                req.onerror = function () { reject(req.error); };
            });
        }

        function saveToIdb(payload) {
            openIdb().then(function (db) {
                var tx = db.transaction(IDB_STORE, 'readwrite');
                tx.objectStore(IDB_STORE).put(payload, IDB_KEY);
            }).catch(function () {});
        }

        function loadFromIdb() {
            return openIdb().then(function (db) {
                return new Promise(function (resolve) {
                    var tx = db.transaction(IDB_STORE, 'readonly');
                    var req = tx.objectStore(IDB_STORE).get(IDB_KEY);
                    req.onsuccess = function () { resolve(req.result || null); };
                    req.onerror = function () { resolve(null); };
                });
            }).catch(function () { return null; });
        }

        function applyParsedState(parsed) {
            if (!parsed || typeof parsed !== 'object') return;
            state.pages = parsed.pages || {};
            state.bookmarks = Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [];
            state.signatures = Array.isArray(parsed.signatures) ? parsed.signatures : [];
            state.theme = parsed.theme || 'white';
            state.updatedAt = parsed.updatedAt || 0;

            var pr = parsed.prefs || {};
            if (pr.toolSettings && typeof pr.toolSettings === 'object') {
                Object.keys(toolSettings).forEach(function (k) {
                    if (pr.toolSettings[k]) {
                        toolSettings[k].color = pr.toolSettings[k].color || toolSettings[k].color;
                        toolSettings[k].width = pr.toolSettings[k].width || toolSettings[k].width;
                    }
                });
            }
            if (pr.shape) currentShape = pr.shape;
            if (pr.fillMode) fillMode = pr.fillMode;
            if (typeof pr.zoom === 'number') currentZoom = Math.min(2.5, Math.max(0.5, pr.zoom));
            if (pr.viewMode) viewMode = pr.viewMode;
            if (pr.activePageKey && PAGE_ORDER.indexOf(pr.activePageKey) !== -1) activePageKey = pr.activePageKey;
            if (typeof pr.sidebarOpen === 'boolean') sidebarOpen = pr.sidebarOpen;
            if (pr.sidebarTab) sidebarTab = pr.sidebarTab;
            if (pr.ribbonTab) ribbonTab = pr.ribbonTab;
            if (typeof pr.magPower === 'number') magPower = pr.magPower;
            if (typeof pr.magSize === 'number') magSize = pr.magSize;
            if (pr.tool) currentTool = pr.tool;
            if (pr.nav && typeof pr.nav === 'object' && pr.nav.v === 2) {
                navState = {
                    v: 2,
                    pinned: typeof pr.nav.pinned === 'boolean' ? pr.nav.pinned : true,
                    floating: !!pr.nav.floating,
                    left: typeof pr.nav.left === 'number' ? pr.nav.left : 20,
                    top: typeof pr.nav.top === 'number' ? pr.nav.top : 10,
                    docTop: typeof pr.nav.docTop === 'number' ? pr.nav.docTop : null,
                    width: typeof pr.nav.width === 'number' ? pr.nav.width : null,
                    maxHeight: typeof pr.nav.maxHeight === 'number' ? pr.nav.maxHeight : null,
                    collapsed: !!pr.nav.collapsed
                };
            }
            syncPrefsIntoState();
        }

        function syncPrefsIntoState() {
            state.prefs = {
                tool: currentTool,
                shape: currentShape,
                fillMode: fillMode,
                zoom: currentZoom,
                viewMode: viewMode,
                activePageKey: activePageKey,
                sidebarOpen: sidebarOpen,
                sidebarTab: sidebarTab,
                ribbonTab: ribbonTab,
                magPower: magPower,
                magSize: magSize,
                nav: Object.assign({}, navState),
                toolSettings: JSON.parse(JSON.stringify(toolSettings))
            };
        }

        function setSaveStatusUI(text, saved) {
            var el = document.getElementById('pvSaveStatus');
            if (!el) return;
            el.innerHTML = (saved ? '&#10003; ' : '') + text;
            el.style.color = saved ? '#15803d' : '#b45309';
            el.style.background = saved ? '#dcfce7' : '#fef3c7';
            el.style.borderColor = saved ? '#bbf7d0' : '#fde68a';
        }

        function loadState() {
            try {
                var raw = localStorage.getItem(STORAGE_KEY);
                if (raw) applyParsedState(JSON.parse(raw));
            } catch (e) {}
        }

        var prefSaveTimer = null;
        function schedulePrefSave() {
            clearTimeout(prefSaveTimer);
            prefSaveTimer = setTimeout(function () { saveState(true); }, 220);
        }

        function saveState(skipUiRefresh) {
            syncPrefsIntoState();
            state.updatedAt = Date.now();
            var snapshot = JSON.parse(JSON.stringify(state));
            var jsonStr = JSON.stringify(snapshot);
            var lsOk = true;
            try {
                localStorage.setItem(STORAGE_KEY, jsonStr);
            } catch (e) {
                lsOk = false;
            }
            saveToIdb(snapshot);
            setSaveStatusUI(lsOk ? 'Saved locally' : 'Saved in IDB', true);
            if (!skipUiRefresh) {
                magDirty = true;
                if (sidebarOpen) renderSidebarContent();
                updateThumbBadges();
            }
        }

        function pushUndo() {
            undoStack.push(JSON.stringify({ pages: state.pages, bookmarks: state.bookmarks }));
            if (undoStack.length > 50) undoStack.shift();
            redoStack = [];
            updateUndoRedoUI();
        }

        function updateUndoRedoUI() {
            document.querySelectorAll('.pv-undo-btn').forEach(function (u) { u.disabled = undoStack.length === 0; });
            document.querySelectorAll('.pv-redo-btn').forEach(function (r) { r.disabled = redoStack.length === 0; });
        }

        function undo() {
            if (!undoStack.length) return;
            redoStack.push(JSON.stringify({ pages: state.pages, bookmarks: state.bookmarks }));
            var prev = JSON.parse(undoStack.pop());
            state.pages = prev.pages || {};
            state.bookmarks = prev.bookmarks || [];
            selectedItem = null;
            renderAllPages();
            saveState();
            updateUndoRedoUI();
        }

        function redo() {
            if (!redoStack.length) return;
            undoStack.push(JSON.stringify({ pages: state.pages, bookmarks: state.bookmarks }));
            var next = JSON.parse(redoStack.pop());
            state.pages = next.pages || {};
            state.bookmarks = next.bookmarks || [];
            selectedItem = null;
            renderAllPages();
            saveState();
            updateUndoRedoUI();
        }

        function initStage() {
            var stage = document.getElementById('pvBookStage');
            pages.forEach(function (pageEl) {
                var pageKey = pageEl.id.replace('page-', '');
                var slotEl = document.createElement('div');
                slotEl.className = 'pv-page-slot';
                slotEl.dataset.pageKey = pageKey;

                pageEl.parentNode.insertBefore(slotEl, pageEl);
                slotEl.appendChild(pageEl);
                stage.appendChild(slotEl);

                var ribbon = document.createElement('div');
                ribbon.className = 'pv-bookmark-ribbon';
                ribbon.title = 'Bookmarked Page (click to toggle)';
                ribbon.addEventListener('click', function (e) {
                    e.stopPropagation();
                    toggleBookmark(pageKey);
                });
                pageEl.appendChild(ribbon);

                var overlayRoot = document.createElement('div');
                overlayRoot.className = 'pv-overlay-root';
                overlayRoot.setAttribute('data-pv-skip', '1');

                var svgEl = document.createElementNS(SVG_NS, 'svg');
                svgEl.setAttribute('class', 'pv-svg-layer');
                svgEl.setAttribute('preserveAspectRatio', 'none');

                var domEl = document.createElement('div');
                domEl.className = 'pv-dom-layer';

                overlayRoot.appendChild(svgEl);
                overlayRoot.appendChild(domEl);
                pageEl.appendChild(overlayRoot);

                pageMap.set(pageKey, { pageEl: pageEl, slotEl: slotEl, svgEl: svgEl, domEl: domEl });
                attachPageDrawingEvents(pageKey, pageEl, svgEl);
            });

            var observer = new IntersectionObserver(function (entries) {
                if (viewMode === 'single') return;
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        var k = entry.target.id.replace('page-', '');
                        setCurrentPageUI(k);
                    }
                });
            }, { rootMargin: '-22% 0px -68% 0px', threshold: 0 });
            pages.forEach(function (p) { observer.observe(p); });

            window.addEventListener('resize', function () {
                syncAllZoomSlots();
                renderAllSvgLayers();
            });
            if (window.ResizeObserver) {
                var ro = new ResizeObserver(function () { syncAllZoomSlots(); });
                pages.forEach(function (p) { ro.observe(p); });
            }
        }

        function syncAllZoomSlots() {
            pageMap.forEach(function (entry) {
                var pageEl = entry.pageEl, slotEl = entry.slotEl, svgEl = entry.svgEl;
                var baseW = pageEl.offsetWidth || 780;
                var baseH = pageEl.offsetHeight || 1000;
                svgEl.setAttribute('viewBox', '0 0 ' + baseW + ' ' + baseH);
                if (Math.abs(currentZoom - 1) < 0.001) {
                    pageEl.style.transform = '';
                    pageEl.style.transformOrigin = '';
                    slotEl.style.width = '';
                    slotEl.style.height = '';
                } else {
                    pageEl.style.transformOrigin = 'top left';
                    pageEl.style.transform = 'scale(' + currentZoom + ')';
                    slotEl.style.width = Math.round(baseW * currentZoom) + 'px';
                    slotEl.style.height = Math.round(baseH * currentZoom) + 'px';
                }
            });
        }

        function setZoom(z) {
            currentZoom = Math.min(2.5, Math.max(0.5, Math.round(z * 100) / 100));
            document.querySelectorAll('.pv-zoom-label').forEach(function (lbl) {
                lbl.textContent = Math.round(currentZoom * 100) + '%';
            });
            syncAllZoomSlots();
            renderAllSvgLayers();
            schedulePrefSave();
        }

        function stepZoom(delta) { setZoom(currentZoom + delta); }

        function fitWidth() {
            var sideW = (sidebarOpen && window.innerWidth > 1120) ? 284 : 24;
            var avail = Math.max(320, window.innerWidth - sideW - 36);
            var firstPage = pageMap.get(PAGE_ORDER[0]);
            var baseW = (firstPage && firstPage.pageEl) ? firstPage.pageEl.offsetWidth : 780;
            var factor = viewMode === 'two-up' ? (avail - 32) / (baseW * 2) : avail / baseW;
            setZoom(Math.min(1.8, Math.max(0.5, factor)));
        }

        function setViewMode(mode) {
            viewMode = mode;
            var stage = document.getElementById('pvBookStage');
            var pager = document.getElementById('pvSinglePager');
            document.getElementById('viewContinuousBtn').classList.toggle('active', mode === 'continuous');
            document.getElementById('viewSingleBtn').classList.toggle('active', mode === 'single');
            document.getElementById('viewTwoUpBtn').classList.toggle('active', mode === 'two-up');
            stage.classList.toggle('view-two-up', mode === 'two-up');
            pager.classList.toggle('open', mode === 'single');
            updateVisiblePagesForViewMode();
            syncAllZoomSlots();
            renderAllSvgLayers();
            schedulePrefSave();
        }

        function updateVisiblePagesForViewMode() {
            pageMap.forEach(function (entry, key) {
                if (viewMode === 'single') {
                    entry.slotEl.classList.toggle('pv-hidden-page', key !== activePageKey);
                } else {
                    entry.slotEl.classList.remove('pv-hidden-page');
                }
            });
        }

        function navigateToPage(pageVal) {
            var key = String(pageVal);
            if (!pageMap.has(key)) return;
            activePageKey = key;
            if (viewMode === 'single') {
                updateVisiblePagesForViewMode();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
                pageMap.get(key).slotEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            setCurrentPageUI(key);
        }

        function prevPage() {
            var idx = PAGE_ORDER.indexOf(activePageKey);
            if (idx > 0) navigateToPage(PAGE_ORDER[idx - 1]);
        }

        function nextPage() {
            var idx = PAGE_ORDER.indexOf(activePageKey);
            if (idx >= 0 && idx < PAGE_ORDER.length - 1) navigateToPage(PAGE_ORDER[idx + 1]);
        }

        function onActivePageChanged(key) {
            activePageKey = key;
            updateBookmarkButtonUI();
            if (sidebarOpen && sidebarTab === 'thumbs') {
                document.querySelectorAll('.pv-thumb-card').forEach(function (c) {
                    c.classList.toggle('active', c.dataset.pageKey === key);
                });
            }
            if (!isBooting) schedulePrefSave();
        }

        function applyThemeUI(theme) {
            document.body.classList.remove('pv-theme-sepia', 'pv-theme-night');
            if (theme === 'sepia') document.body.classList.add('pv-theme-sepia');
            if (theme === 'night') document.body.classList.add('pv-theme-night');
            document.querySelectorAll('[data-theme-btn]').forEach(function (b) {
                b.classList.toggle('active', b.dataset.themeBtn === theme);
            });
        }

        function setTheme(theme) {
            state.theme = theme;
            applyThemeUI(theme);
            saveState();
        }

        function toggleBookmark(pageKey) {
            pushUndo();
            var i = state.bookmarks.indexOf(pageKey);
            if (i >= 0) state.bookmarks.splice(i, 1);
            else state.bookmarks.push(pageKey);
            renderBookmarks();
            saveState();
        }

        function toggleCurrentBookmark() { toggleBookmark(activePageKey); }

        function renderBookmarks() {
            pageMap.forEach(function (entry, key) {
                entry.pageEl.classList.toggle('bookmarked', state.bookmarks.indexOf(key) !== -1);
            });
            updateBookmarkButtonUI();
        }

        function updateBookmarkButtonUI() {
            var isBm = state.bookmarks.indexOf(activePageKey) !== -1;
            document.querySelectorAll('.pv-bookmark-btn').forEach(function (btn) {
                btn.classList.toggle('active', isBm);
            });
        }

        function activeToolSettingKey() {
            if (currentTool === 'pencil' || currentTool === 'pen' || currentTool === 'highlighter' || currentTool === 'texthl' || currentTool === 'shape' || currentTool === 'text') {
                return currentTool;
            }
            return 'pen';
        }

        function syncStyleControlsToTool() {
            var k = activeToolSettingKey();
            var cfg = toolSettings[k] || toolSettings.pen;
            document.querySelectorAll('.pv-stroke-slider').forEach(function (s) { s.value = cfg.width; });
            document.querySelectorAll('.pv-stroke-val').forEach(function (v) { v.textContent = cfg.width + 'px'; });
            document.querySelectorAll('.pv-color-custom').forEach(function (cc) { cc.value = cfg.color; });
            document.querySelectorAll('.pv-palette .pv-color-swatch').forEach(function (sw) {
                sw.classList.toggle('active', sw.dataset.color.toLowerCase() === cfg.color.toLowerCase());
            });
        }

        function setRibbonTab(tab, persist) {
            if (persist === undefined) persist = true;
            ribbonTab = tab || 'home';
            document.querySelectorAll('[data-ribbon-tab]').forEach(function (t) {
                t.classList.toggle('active', t.dataset.ribbonTab === ribbonTab);
            });
            document.querySelectorAll('[data-ribbon-panel]').forEach(function (p) {
                p.classList.toggle('active', p.dataset.ribbonPanel === ribbonTab);
            });
            if (navState.collapsed) {
                navState.collapsed = false;
                applyNavLayoutUI();
            }
            if (persist) schedulePrefSave();
        }

        function setTool(tool, persist) {
            if (persist === undefined) persist = true;
            currentTool = tool;
            if (tool !== 'select') selectedItem = null;
            document.body.className = document.body.className.replace(/\bpv-tool-\S+/g, '').trim();
            document.body.classList.add('pv-tool-' + tool);

            document.querySelectorAll('[data-tool]').forEach(function (b) {
                b.classList.toggle('active', b.dataset.tool === tool);
            });
            document.querySelectorAll('[data-shape]').forEach(function (b) {
                b.classList.toggle('active', tool === 'shape' && b.dataset.shape === currentShape);
            });

            var interactive = tool !== 'cursor' && tool !== 'texthl';
            pageMap.forEach(function (entry) {
                entry.svgEl.classList.toggle('drawing-active', interactive);
            });

            if (tool !== 'cursor') hideSelectionPopover();
            syncStyleControlsToTool();
            renderAllSvgLayers();
            if (persist) schedulePrefSave();
        }

        function setShape(shapeName) {
            currentShape = shapeName;
            setTool('shape');
        }

        function setFillMode(mode) {
            fillMode = mode;
            document.querySelectorAll('.pv-fill-select').forEach(function (el) { el.value = mode; });
            if (selectedItem && selectedItem.kind === 'stroke') {
                var st = findStroke(selectedItem.pageKey, selectedItem.id);
                if (st) {
                    pushUndo();
                    st.fillMode = mode;
                    renderPageSvg(selectedItem.pageKey);
                    saveState();
                }
            } else {
                schedulePrefSave();
            }
        }

        function setCurrentColor(hex) {
            var k = activeToolSettingKey();
            if (toolSettings[k]) toolSettings[k].color = hex;
            syncStyleControlsToTool();

            if (selectedItem) {
                pushUndo();
                if (selectedItem.kind === 'stroke') {
                    var st = findStroke(selectedItem.pageKey, selectedItem.id);
                    if (st) {
                        st.color = hex;
                        renderPageSvg(selectedItem.pageKey);
                    }
                } else if (selectedItem.kind === 'textbox') {
                    var p = ensurePageData(selectedItem.pageKey);
                    var tb = p.textBoxes.find(function (t) { return t.id === selectedItem.id; });
                    if (tb) {
                        tb.color = hex;
                        renderPageDomItems(selectedItem.pageKey);
                    }
                }
                saveState();
            } else {
                schedulePrefSave();
            }
        }

        function setCurrentWidth(w) {
            var k = activeToolSettingKey();
            if (toolSettings[k]) toolSettings[k].width = w;
            document.querySelectorAll('.pv-stroke-slider').forEach(function (s) { s.value = w; });
            document.querySelectorAll('.pv-stroke-val').forEach(function (v) { v.textContent = w + 'px'; });

            if (selectedItem) {
                pushUndo();
                if (selectedItem.kind === 'stroke') {
                    var st = findStroke(selectedItem.pageKey, selectedItem.id);
                    if (st) {
                        st.width = w;
                        renderPageSvg(selectedItem.pageKey);
                    }
                } else if (selectedItem.kind === 'textbox') {
                    var p = ensurePageData(selectedItem.pageKey);
                    var tb = p.textBoxes.find(function (t) { return t.id === selectedItem.id; });
                    if (tb) {
                        tb.fontSize = Math.max(10, Math.min(36, w + 10));
                        renderPageDomItems(selectedItem.pageKey);
                    }
                }
                saveState();
            } else {
                schedulePrefSave();
            }
        }

        function findStroke(pageKey, id) {
            var p = state.pages[pageKey];
            return p && p.strokes ? p.strokes.find(function (s) { return s.id === id; }) : null;
        }

        function getSvgPoint(svgEl, e) {
            var rect = svgEl.getBoundingClientRect();
            return {
                x: Math.max(0, Math.min(1, (e.clientX - rect.left) / (rect.width || 1))),
                y: Math.max(0, Math.min(1, (e.clientY - rect.top) / (rect.height || 1)))
            };
        }

        function buildSmoothPath(points, W, H) {
            if (!points || !points.length) return '';
            if (points.length === 1) {
                var x = points[0].x * W;
                var y = points[0].y * H;
                return 'M ' + x.toFixed(1) + ' ' + y.toFixed(1) + ' L ' + (x + 0.1).toFixed(1) + ' ' + (y + 0.1).toFixed(1);
            }
            var d = 'M ' + (points[0].x * W).toFixed(1) + ' ' + (points[0].y * H).toFixed(1);
            for (var i = 1; i < points.length - 1; i++) {
                var mx = ((points[i].x + points[i + 1].x) / 2) * W;
                var my = ((points[i].y + points[i + 1].y) / 2) * H;
                d += ' Q ' + (points[i].x * W).toFixed(1) + ' ' + (points[i].y * H).toFixed(1) + ', ' + mx.toFixed(1) + ' ' + my.toFixed(1);
            }
            var last = points[points.length - 1];
            d += ' L ' + (last.x * W).toFixed(1) + ' ' + (last.y * H).toFixed(1);
            return d;
        }

        function getStrokeBounds(st) {
            if (st.type === 'pencil' || st.type === 'pen' || st.type === 'highlighter') {
                var minX = 1, minY = 1, maxX = 0, maxY = 0;
                st.points.forEach(function (pt) {
                    if (pt.x < minX) minX = pt.x;
                    if (pt.y < minY) minY = pt.y;
                    if (pt.x > maxX) maxX = pt.x;
                    if (pt.y > maxY) maxY = pt.y;
                });
                return { minX: minX, minY: minY, maxX: maxX, maxY: maxY };
            }
            if (st.type === 'signature') {
                return { minX: st.x, minY: st.y, maxX: st.x + st.w, maxY: st.y + st.h };
            }
            return {
                minX: Math.min(st.x1, st.x2),
                minY: Math.min(st.y1, st.y2),
                maxX: Math.max(st.x1, st.x2),
                maxY: Math.max(st.y1, st.y2)
            };
        }

        function hexToRgba(hex, alpha) {
            var c = hex.replace('#', '');
            if (c.length !== 6) return hex;
            var r = parseInt(c.slice(0, 2), 16);
            var g = parseInt(c.slice(2, 4), 16);
            var b = parseInt(c.slice(4, 6), 16);
            return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
        }

        function escapeHtml(str) {
            return String(str).replace(/[&<>"']/g, function (m) {
                return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m];
            });
        }

        function createSvgElementForStroke(st, W, H) {
            if (st.type === 'pencil' || st.type === 'pen' || st.type === 'highlighter') {
                var path = document.createElementNS(SVG_NS, 'path');
                path.setAttribute('d', buildSmoothPath(st.points, W, H));
                path.setAttribute('fill', 'none');
                path.setAttribute('stroke', st.color);
                path.setAttribute('stroke-width', st.width);
                if (st.type === 'highlighter') {
                    path.setAttribute('stroke-linecap', 'square');
                    path.setAttribute('stroke-linejoin', 'round');
                    path.setAttribute('stroke-opacity', '0.38');
                    path.style.mixBlendMode = 'multiply';
                } else if (st.type === 'pencil') {
                    path.setAttribute('stroke-linecap', 'round');
                    path.setAttribute('stroke-linejoin', 'round');
                    path.setAttribute('stroke-opacity', '0.82');
                    path.setAttribute('stroke-dasharray', '0.5 0.35');
                } else {
                    path.setAttribute('stroke-linecap', 'round');
                    path.setAttribute('stroke-linejoin', 'round');
                    path.setAttribute('stroke-opacity', '0.96');
                }
                path.dataset.id = st.id;
                return path;
            }
            if (st.type === 'signature') {
                var img = document.createElementNS(SVG_NS, 'image');
                img.setAttribute('href', st.dataUrl);
                img.setAttribute('x', (st.x * W).toFixed(1));
                img.setAttribute('y', (st.y * H).toFixed(1));
                img.setAttribute('width', (st.w * W).toFixed(1));
                img.setAttribute('height', (st.h * H).toFixed(1));
                img.setAttribute('preserveAspectRatio', 'none');
                img.dataset.id = st.id;
                return img;
            }

            var x1 = st.x1 * W, y1 = st.y1 * H;
            var x2 = st.x2 * W, y2 = st.y2 * H;
            var rx = Math.min(x1, x2), ry = Math.min(y1, y2);
            var rw = Math.abs(x2 - x1), rh = Math.abs(y2 - y1);
            var fillAttr = 'none';
            if (st.fillMode === 'white') fillAttr = 'rgba(255,255,255,0.9)';
            else if (st.fillMode === 'tint') fillAttr = hexToRgba(st.color, 0.16);

            if (st.type === 'rect' || st.type === 'roundrect') {
                var rEl = document.createElementNS(SVG_NS, 'rect');
                rEl.setAttribute('x', rx.toFixed(1));
                rEl.setAttribute('y', ry.toFixed(1));
                rEl.setAttribute('width', rw.toFixed(1));
                rEl.setAttribute('height', rh.toFixed(1));
                if (st.type === 'roundrect') { rEl.setAttribute('rx', '10'); rEl.setAttribute('ry', '10'); }
                rEl.setAttribute('fill', fillAttr);
                rEl.setAttribute('stroke', st.color);
                rEl.setAttribute('stroke-width', st.width);
                rEl.dataset.id = st.id;
                return rEl;
            }
            if (st.type === 'ellipse') {
                var eEl = document.createElementNS(SVG_NS, 'ellipse');
                eEl.setAttribute('cx', (rx + rw / 2).toFixed(1));
                eEl.setAttribute('cy', (ry + rh / 2).toFixed(1));
                eEl.setAttribute('rx', (rw / 2).toFixed(1));
                eEl.setAttribute('ry', (rh / 2).toFixed(1));
                eEl.setAttribute('fill', fillAttr);
                eEl.setAttribute('stroke', st.color);
                eEl.setAttribute('stroke-width', st.width);
                eEl.dataset.id = st.id;
                return eEl;
            }
            if (st.type === 'line') {
                var lEl = document.createElementNS(SVG_NS, 'line');
                lEl.setAttribute('x1', x1.toFixed(1)); lEl.setAttribute('y1', y1.toFixed(1));
                lEl.setAttribute('x2', x2.toFixed(1)); lEl.setAttribute('y2', y2.toFixed(1));
                lEl.setAttribute('stroke', st.color);
                lEl.setAttribute('stroke-width', st.width);
                lEl.setAttribute('stroke-linecap', 'round');
                lEl.dataset.id = st.id;
                return lEl;
            }
            if (st.type === 'arrow') {
                var g = document.createElementNS(SVG_NS, 'g');
                g.dataset.id = st.id;
                var line = document.createElementNS(SVG_NS, 'line');
                line.setAttribute('x1', x1.toFixed(1)); line.setAttribute('y1', y1.toFixed(1));
                line.setAttribute('x2', x2.toFixed(1)); line.setAttribute('y2', y2.toFixed(1));
                line.setAttribute('stroke', st.color); line.setAttribute('stroke-width', st.width);
                line.setAttribute('stroke-linecap', 'round');
                var angle = Math.atan2(y2 - y1, x2 - x1);
                var headLen = Math.max(10, st.width * 3.6);
                var hx1 = x2 - headLen * Math.cos(angle - Math.PI / 6);
                var hy1 = y2 - headLen * Math.sin(angle - Math.PI / 6);
                var hx2 = x2 - headLen * Math.cos(angle + Math.PI / 6);
                var hy2 = y2 - headLen * Math.sin(angle + Math.PI / 6);
                var head = document.createElementNS(SVG_NS, 'polyline');
                head.setAttribute('points', hx1.toFixed(1) + ',' + hy1.toFixed(1) + ' ' + x2.toFixed(1) + ',' + y2.toFixed(1) + ' ' + hx2.toFixed(1) + ',' + hy2.toFixed(1));
                head.setAttribute('fill', 'none'); head.setAttribute('stroke', st.color);
                head.setAttribute('stroke-width', st.width); head.setAttribute('stroke-linecap', 'round');
                head.setAttribute('stroke-linejoin', 'round');
                g.appendChild(line); g.appendChild(head);
                return g;
            }
            if (st.type === 'callout') {
                var tailW = Math.min(18, rw * 0.25);
                var tailH = Math.min(16, rh * 0.28);
                var bodyH = Math.max(10, rh - tailH);
                var r = Math.min(10, rw * 0.2, bodyH * 0.25);
                var cd = [
                    'M ' + (rx + r).toFixed(1) + ' ' + ry.toFixed(1),
                    'H ' + (rx + rw - r).toFixed(1),
                    'Q ' + (rx + rw).toFixed(1) + ' ' + ry.toFixed(1) + ' ' + (rx + rw).toFixed(1) + ' ' + (ry + r).toFixed(1),
                    'V ' + (ry + bodyH - r).toFixed(1),
                    'Q ' + (rx + rw).toFixed(1) + ' ' + (ry + bodyH).toFixed(1) + ' ' + (rx + rw - r).toFixed(1) + ' ' + (ry + bodyH).toFixed(1),
                    'H ' + (rx + rw * 0.35 + tailW).toFixed(1),
                    'L ' + (rx + rw * 0.2).toFixed(1) + ' ' + (ry + rh).toFixed(1),
                    'L ' + (rx + rw * 0.25).toFixed(1) + ' ' + (ry + bodyH).toFixed(1),
                    'H ' + (rx + r).toFixed(1),
                    'Q ' + rx.toFixed(1) + ' ' + (ry + bodyH).toFixed(1) + ' ' + rx.toFixed(1) + ' ' + (ry + bodyH - r).toFixed(1),
                    'V ' + (ry + r).toFixed(1),
                    'Q ' + rx.toFixed(1) + ' ' + ry.toFixed(1) + ' ' + (rx + r).toFixed(1) + ' ' + ry.toFixed(1) + ' Z'
                ].join(' ');
                var cEl = document.createElementNS(SVG_NS, 'path');
                cEl.setAttribute('d', cd);
                cEl.setAttribute('fill', fillAttr === 'none' ? 'rgba(255,255,255,0.88)' : fillAttr);
                cEl.setAttribute('stroke', st.color);
                cEl.setAttribute('stroke-width', st.width);
                cEl.setAttribute('stroke-linejoin', 'round');
                cEl.dataset.id = st.id;
                return cEl;
            }
            return document.createElementNS(SVG_NS, 'g');
        }

        function renderPageSvg(pageKey) {
            var entry = pageMap.get(pageKey);
            if (!entry) return;
            var pageEl = entry.pageEl, svgEl = entry.svgEl;
            var W = pageEl.clientWidth || 780;
            var H = pageEl.clientHeight || 1000;
            svgEl.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
            svgEl.innerHTML = '';

            var p = state.pages[pageKey];
            if (p && p.strokes) {
                p.strokes.forEach(function (st) {
                    svgEl.appendChild(createSvgElementForStroke(st, W, H));
                });
            }

            if (selectedItem && selectedItem.pageKey === pageKey && selectedItem.kind === 'stroke') {
                var st = findStroke(pageKey, selectedItem.id);
                if (st) {
                    var b = getStrokeBounds(st);
                    var pad = 6;
                    var bx = b.minX * W - pad;
                    var by = b.minY * H - pad;
                    var bw = Math.max(12, (b.maxX - b.minX) * W + pad * 2);
                    var bh = Math.max(12, (b.maxY - b.minY) * H + pad * 2);

                    var uiG = document.createElementNS(SVG_NS, 'g');
                    uiG.setAttribute('class', 'pv-selection-ui');

                    var box = document.createElementNS(SVG_NS, 'rect');
                    box.setAttribute('x', bx); box.setAttribute('y', by);
                    box.setAttribute('width', bw); box.setAttribute('height', bh);
                    box.setAttribute('fill', 'rgba(37, 99, 235, 0.05)');
                    box.setAttribute('stroke', '#2563eb');
                    box.setAttribute('stroke-width', '1.5');
                    box.setAttribute('stroke-dasharray', '5 3');
                    uiG.appendChild(box);

                    [
                        { name: 'nw', cx: bx, cy: by },
                        { name: 'ne', cx: bx + bw, cy: by },
                        { name: 'sw', cx: bx, cy: by + bh },
                        { name: 'se', cx: bx + bw, cy: by + bh }
                    ].forEach(function (h) {
                        var c = document.createElementNS(SVG_NS, 'circle');
                        c.setAttribute('cx', h.cx); c.setAttribute('cy', h.cy); c.setAttribute('r', '5');
                        c.setAttribute('fill', '#ffffff'); c.setAttribute('stroke', '#2563eb'); c.setAttribute('stroke-width', '2');
                        c.dataset.handle = h.name;
                        c.style.cursor = (h.name === 'nw' || h.name === 'se') ? 'nwse-resize' : 'nesw-resize';
                        uiG.appendChild(c);
                    });

                    var delG = document.createElementNS(SVG_NS, 'g');
                    delG.dataset.action = 'delete-selected';
                    delG.style.cursor = 'pointer';
                    var delBg = document.createElementNS(SVG_NS, 'circle');
                    delBg.setAttribute('cx', bx + bw + 12); delBg.setAttribute('cy', by);
                    delBg.setAttribute('r', '9'); delBg.setAttribute('fill', '#dc2626');
                    var delTxt = document.createElementNS(SVG_NS, 'text');
                    delTxt.setAttribute('x', bx + bw + 12); delTxt.setAttribute('y', by + 3.5);
                    delTxt.setAttribute('text-anchor', 'middle'); delTxt.setAttribute('fill', '#ffffff');
                    delTxt.setAttribute('font-size', '12'); delTxt.setAttribute('font-family', 'Arial, sans-serif');
                    delTxt.textContent = '\u00d7';
                    delG.appendChild(delBg); delG.appendChild(delTxt);
                    uiG.appendChild(delG);
                    svgEl.appendChild(uiG);
                }
            }
        }

        function renderAllSvgLayers() { pageMap.forEach(function (_, key) { renderPageSvg(key); }); }

        function hitTestStroke(pageKey, pt) {
            var p = state.pages[pageKey];
            if (!p || !p.strokes) return null;
            var tol = 0.015;
            for (var i = p.strokes.length - 1; i >= 0; i--) {
                var st = p.strokes[i];
                var b = getStrokeBounds(st);
                if (pt.x < b.minX - tol || pt.x > b.maxX + tol || pt.y < b.minY - tol || pt.y > b.maxY + tol) continue;
                if (st.type === 'pencil' || st.type === 'pen' || st.type === 'highlighter') {
                    var hitR = st.type === 'highlighter' ? 0.025 : 0.016;
                    for (var j = 0; j < st.points.length; j++) {
                        var dx = st.points[j].x - pt.x;
                        var dy = st.points[j].y - pt.y;
                        if (dx * dx + dy * dy <= hitR * hitR) return st;
                    }
                } else {
                    return st;
                }
            }
            return null;
        }

        function eraseAtPoint(pageKey, pageEl, pt, e) {
            var changed = false;
            var st = hitTestStroke(pageKey, pt);
            if (st) {
                var p = ensurePageData(pageKey);
                p.strokes = p.strokes.filter(function (s) { return s.id !== st.id; });
                changed = true;
            }
            var els = document.elementsFromPoint(e.clientX, e.clientY);
            var hlEl = els.find(function (el) { return el.classList && el.classList.contains('pv-text-hl'); });
            if (hlEl && hlEl.dataset.hlId) {
                var p2 = ensurePageData(pageKey);
                var before = p2.textHighlights.length;
                p2.textHighlights = p2.textHighlights.filter(function (h) { return h.id !== hlEl.dataset.hlId; });
                if (p2.textHighlights.length !== before) {
                    renderPageTextHighlights(pageKey);
                    changed = true;
                }
            }
            if (changed) renderPageSvg(pageKey);
            return changed;
        }

        function attachPageDrawingEvents(pageKey, pageEl, svgEl) {
            var mode = null, activeStroke = null, previewEl = null, dragStart = null;
            var origBounds = null, origStrokeSnapshot = null, resizeHandle = null, eraseHadChanges = false;

            function safeCap(id) { try { svgEl.setPointerCapture(id); } catch (_) {} }
            function safeRel(id) { try { if (svgEl.hasPointerCapture(id)) svgEl.releasePointerCapture(id); } catch (_) {} }

            svgEl.addEventListener('pointerdown', function (e) {
                if (currentTool === 'cursor' || currentTool === 'texthl' || e.button !== 0) return;

                if (currentTool === 'text') {
                    e.preventDefault();
                    var ptT = getSvgPoint(svgEl, e);
                    createTextBoxAt(pageKey, ptT.x, ptT.y);
                    return;
                }
                if (currentTool === 'note') {
                    e.preventDefault();
                    var ptN = getSvgPoint(svgEl, e);
                    createStickyNoteAt(pageKey, ptN.x, ptN.y, e.clientX, e.clientY);
                    return;
                }
                if (currentTool === 'signature') {
                    e.preventDefault();
                    if (!pendingSigDataUrl) { openSignatureModal(); return; }
                    var ptS = getSvgPoint(svgEl, e);
                    stampSignatureAt(pageKey, ptS.x, ptS.y, pendingSigDataUrl);
                    return;
                }
                if (currentTool === 'select') {
                    e.preventDefault();
                    var target = e.target;
                    if (target.closest && target.closest('[data-action="delete-selected"]')) { deleteSelected(); return; }
                    if (target.dataset && target.dataset.handle && selectedItem && selectedItem.pageKey === pageKey) {
                        var stR = findStroke(pageKey, selectedItem.id);
                        if (stR) {
                            mode = 'resize';
                            resizeHandle = target.dataset.handle;
                            dragStart = getSvgPoint(svgEl, e);
                            origBounds = getStrokeBounds(stR);
                            origStrokeSnapshot = JSON.parse(JSON.stringify(stR));
                            pushUndo();
                            safeCap(e.pointerId);
                            return;
                        }
                    }
                    var ptSel = getSvgPoint(svgEl, e);
                    var hit = hitTestStroke(pageKey, ptSel);
                    if (hit) {
                        selectedItem = { pageKey: pageKey, kind: 'stroke', id: hit.id };
                        renderAllSvgLayers();
                        mode = 'move';
                        dragStart = ptSel;
                        origStrokeSnapshot = JSON.parse(JSON.stringify(hit));
                        pushUndo();
                        safeCap(e.pointerId);
                    } else {
                        selectedItem = null;
                        renderAllSvgLayers();
                    }
                    return;
                }
                if (currentTool === 'eraser') {
                    e.preventDefault();
                    mode = 'erase';
                    eraseHadChanges = false;
                    pushUndo();
                    var ptE = getSvgPoint(svgEl, e);
                    if (eraseAtPoint(pageKey, pageEl, ptE, e)) eraseHadChanges = true;
                    safeCap(e.pointerId);
                    return;
                }
                if (currentTool === 'pencil' || currentTool === 'pen' || currentTool === 'highlighter') {
                    e.preventDefault();
                    mode = 'draw';
                    var ptD = getSvgPoint(svgEl, e);
                    var cfg = toolSettings[currentTool];
                    activeStroke = { id: uid(), type: currentTool, color: cfg.color, width: cfg.width, points: [ptD] };
                    var W = pageEl.clientWidth || 780;
                    var H = pageEl.clientHeight || 1000;
                    previewEl = createSvgElementForStroke(activeStroke, W, H);
                    svgEl.appendChild(previewEl);
                    safeCap(e.pointerId);
                    return;
                }
                if (currentTool === 'shape') {
                    e.preventDefault();
                    mode = 'shape';
                    var ptSh = getSvgPoint(svgEl, e);
                    var cfgSh = toolSettings.shape;
                    activeStroke = {
                        id: uid(), type: currentShape, color: cfgSh.color, fillMode: fillMode,
                        width: cfgSh.width, x1: ptSh.x, y1: ptSh.y, x2: ptSh.x, y2: ptSh.y
                    };
                    safeCap(e.pointerId);
                }
            });

            svgEl.addEventListener('pointermove', function (e) {
                if (!mode) return;
                var pt = getSvgPoint(svgEl, e);
                var W = pageEl.clientWidth || 780;
                var H = pageEl.clientHeight || 1000;

                if (mode === 'draw' && activeStroke && previewEl) {
                    var prevPt = activeStroke.points[activeStroke.points.length - 1];
                    var dist = Math.hypot((pt.x - prevPt.x) * W, (pt.y - prevPt.y) * H);
                    if (dist >= 1.5) {
                        activeStroke.points.push(pt);
                        previewEl.setAttribute('d', buildSmoothPath(activeStroke.points, W, H));
                    }
                } else if (mode === 'shape' && activeStroke) {
                    var nx = pt.x, ny = pt.y;
                    if (e.shiftKey) {
                        var dx = (nx - activeStroke.x1) * W, dy = (ny - activeStroke.y1) * H;
                        if (activeStroke.type === 'line' || activeStroke.type === 'arrow') {
                            var ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
                            var len = Math.hypot(dx, dy);
                            nx = activeStroke.x1 + (Math.cos(ang) * len) / W;
                            ny = activeStroke.y1 + (Math.sin(ang) * len) / H;
                        } else {
                            var side = Math.max(Math.abs(dx), Math.abs(dy));
                            nx = activeStroke.x1 + (Math.sign(dx || 1) * side) / W;
                            ny = activeStroke.y1 + (Math.sign(dy || 1) * side) / H;
                        }
                    }
                    activeStroke.x2 = nx; activeStroke.y2 = ny;
                    if (previewEl) previewEl.remove();
                    previewEl = createSvgElementForStroke(activeStroke, W, H);
                    svgEl.appendChild(previewEl);
                } else if (mode === 'erase') {
                    if (eraseAtPoint(pageKey, pageEl, pt, e)) eraseHadChanges = true;
                } else if (mode === 'move' && selectedItem && origStrokeSnapshot) {
                    var stM = findStroke(pageKey, selectedItem.id);
                    if (!stM) return;
                    var dxM = pt.x - dragStart.x, dyM = pt.y - dragStart.y;
                    if (stM.points) {
                        stM.points = origStrokeSnapshot.points.map(function (p0) { return { x: p0.x + dxM, y: p0.y + dyM }; });
                    } else if (stM.type === 'signature') {
                        stM.x = origStrokeSnapshot.x + dxM; stM.y = origStrokeSnapshot.y + dyM;
                    } else {
                        stM.x1 = origStrokeSnapshot.x1 + dxM; stM.y1 = origStrokeSnapshot.y1 + dyM;
                        stM.x2 = origStrokeSnapshot.x2 + dxM; stM.y2 = origStrokeSnapshot.y2 + dyM;
                    }
                    renderPageSvg(pageKey);
                } else if (mode === 'resize' && selectedItem && origStrokeSnapshot && origBounds) {
                    var stZ = findStroke(pageKey, selectedItem.id);
                    if (!stZ) return;
                    var nb = Object.assign({}, origBounds);
                    if (resizeHandle.indexOf('w') !== -1) nb.minX = Math.min(origBounds.maxX - 0.02, pt.x);
                    if (resizeHandle.indexOf('e') !== -1) nb.maxX = Math.max(origBounds.minX + 0.02, pt.x);
                    if (resizeHandle.indexOf('n') !== -1) nb.minY = Math.min(origBounds.maxY - 0.015, pt.y);
                    if (resizeHandle.indexOf('s') !== -1) nb.maxY = Math.max(origBounds.minY + 0.015, pt.y);

                    var ow = Math.max(0.01, origBounds.maxX - origBounds.minX);
                    var oh = Math.max(0.01, origBounds.maxY - origBounds.minY);
                    var nw = nb.maxX - nb.minX, nh = nb.maxY - nb.minY;

                    if (stZ.points) {
                        stZ.points = origStrokeSnapshot.points.map(function (p0) {
                            return { x: nb.minX + ((p0.x - origBounds.minX) / ow) * nw, y: nb.minY + ((p0.y - origBounds.minY) / oh) * nh };
                        });
                    } else if (stZ.type === 'signature') {
                        stZ.x = nb.minX; stZ.y = nb.minY; stZ.w = nw; stZ.h = nh;
                    } else {
                        stZ.x1 = nb.minX + ((origStrokeSnapshot.x1 - origBounds.minX) / ow) * nw;
                        stZ.y1 = nb.minY + ((origStrokeSnapshot.y1 - origBounds.minY) / oh) * nh;
                        stZ.x2 = nb.minX + ((origStrokeSnapshot.x2 - origBounds.minX) / ow) * nw;
                        stZ.y2 = nb.minY + ((origStrokeSnapshot.y2 - origBounds.minY) / oh) * nh;
                    }
                    renderPageSvg(pageKey);
                }
            });

            function finishPointer(e) {
                if (!mode) return;
                safeRel(e.pointerId);
                if (mode === 'draw' && activeStroke) {
                    pushUndo();
                    ensurePageData(pageKey).strokes.push(activeStroke);
                    renderPageSvg(pageKey);
                    saveState();
                } else if (mode === 'shape' && activeStroke) {
                    var dist = Math.hypot(activeStroke.x2 - activeStroke.x1, activeStroke.y2 - activeStroke.y1);
                    if (dist > 0.008) {
                        pushUndo();
                        ensurePageData(pageKey).strokes.push(activeStroke);
                        saveState();
                    }
                    renderPageSvg(pageKey);
                } else if (mode === 'erase') {
                    if (!eraseHadChanges) { undoStack.pop(); updateUndoRedoUI(); }
                    else saveState();
                } else if (mode === 'move' || mode === 'resize') {
                    saveState();
                }
                mode = null; activeStroke = null; previewEl = null; dragStart = null;
                origBounds = null; origStrokeSnapshot = null; resizeHandle = null;
            }

            svgEl.addEventListener('pointerup', finishPointer);
            svgEl.addEventListener('pointercancel', finishPointer);
        }

        function createTextBoxAt(pageKey, nx, ny) {
            pushUndo();
            var cfg = toolSettings.text;
            var tb = { id: uid(), x: Math.min(0.85, nx), y: Math.min(0.92, ny), text: 'Type note...', color: cfg.color, fontSize: 14, bg: 'rgba(255,255,255,0.88)' };
            ensurePageData(pageKey).textBoxes.push(tb);
            renderPageDomItems(pageKey);
            saveState();
            var el = pageMap.get(pageKey).domEl.querySelector('[data-tb-id="' + tb.id + '"]');
            if (el) {
                el.classList.add('editing');
                el.focus();
                document.execCommand('selectAll', false, null);
            }
        }

        function createStickyNoteAt(pageKey, nx, ny, clientX, clientY, initialText) {
            pushUndo();
            var note = {
                id: uid(),
                x: Math.max(0.03, Math.min(0.97, nx)),
                y: Math.max(0.03, Math.min(0.97, ny)),
                text: initialText || '',
                color: '#fef08a',
                borderColor: '#eab308',
                updatedAt: new Date().toLocaleDateString()
            };
            ensurePageData(pageKey).notes.push(note);
            renderPageDomItems(pageKey);
            saveState();
            openNoteEditor(pageKey, note.id, clientX, clientY);
        }

        function renderPageDomItems(pageKey) {
            var entry = pageMap.get(pageKey);
            if (!entry) return;
            var domEl = entry.domEl;
            domEl.innerHTML = '';
            var p = state.pages[pageKey];
            if (!p) return;

            (p.textBoxes || []).forEach(function (tb) {
                var div = document.createElement('div');
                div.className = 'pv-textbox';
                if (selectedItem && selectedItem.kind === 'textbox' && selectedItem.id === tb.id) div.classList.add('selected');
                div.dataset.tbId = tb.id;
                div.contentEditable = 'true';
                div.textContent = tb.text;
                div.style.left = (tb.x * 100) + '%';
                div.style.top = (tb.y * 100) + '%';
                div.style.color = tb.color || '#0d47a1';
                div.style.fontSize = (tb.fontSize || 14) + 'px';
                div.style.background = tb.bg || 'rgba(255,255,255,0.88)';
                div.style.border = '1px solid rgba(13, 71, 161, 0.28)';

                div.addEventListener('pointerdown', function (e) {
                    e.stopPropagation();
                    if (currentTool === 'eraser') {
                        e.preventDefault();
                        pushUndo();
                        p.textBoxes = p.textBoxes.filter(function (t) { return t.id !== tb.id; });
                        renderPageDomItems(pageKey);
                        saveState();
                        return;
                    }
                    selectedItem = { pageKey: pageKey, kind: 'textbox', id: tb.id };
                    if (document.activeElement === div && div.classList.contains('editing')) return;
                    activeTextBoxDrag = { pageKey: pageKey, tb: tb, div: div, domEl: domEl, startX: e.clientX, startY: e.clientY, origX: tb.x, origY: tb.y, moved: false };
                });

                div.addEventListener('dblclick', function (e) {
                    e.stopPropagation();
                    div.classList.add('editing');
                    div.focus();
                });

                div.addEventListener('blur', function () {
                    div.classList.remove('editing');
                    var newText = div.textContent.trim();
                    if (!newText) {
                        p.textBoxes = p.textBoxes.filter(function (t) { return t.id !== tb.id; });
                        renderPageDomItems(pageKey);
                    } else if (newText !== tb.text) {
                        pushUndo();
                        tb.text = newText;
                    }
                    saveState();
                });

                domEl.appendChild(div);
            });

            (p.notes || []).forEach(function (note) {
                var pin = document.createElement('div');
                pin.className = 'pv-note-pin';
                pin.style.left = (note.x * 100) + '%';
                pin.style.top = (note.y * 100) + '%';
                pin.style.background = note.color || '#fef08a';
                pin.style.borderColor = note.borderColor || '#eab308';
                pin.title = note.text ? note.text.slice(0, 80) : 'Sticky Note (click to edit)';
                pin.innerHTML = '&#128221;';
                pin.addEventListener('click', function (e) {
                    e.stopPropagation();
                    if (currentTool === 'eraser') {
                        pushUndo();
                        p.notes = p.notes.filter(function (n) { return n.id !== note.id; });
                        renderPageDomItems(pageKey);
                        saveState();
                        return;
                    }
                    openNoteEditor(pageKey, note.id, e.clientX, e.clientY);
                });
                domEl.appendChild(pin);
            });
        }

        function openNoteEditor(pageKey, id, cx, cy) {
            var p = ensurePageData(pageKey);
            var note = p.notes.find(function (n) { return n.id === id; });
            if (!note) return;
            activeNoteRef = { pageKey: pageKey, id: id };
            var editor = document.getElementById('pvNoteEditor');
            var ta = document.getElementById('pvNoteTextarea');
            document.getElementById('pvNoteTitle').textContent = 'Sticky Note (' + (pageKey === 'index' ? 'Index' : 'Page ' + pageKey) + ')';
            editor.style.background = note.color || '#fef08a';
            editor.style.borderColor = note.borderColor || '#eab308';
            ta.value = note.text || '';
            editor.style.left = Math.min(window.innerWidth - 280, Math.max(12, (cx || 200) - 40)) + 'px';
            editor.style.top = Math.min(window.innerHeight - 210, Math.max(60, (cy || 200) + 12)) + 'px';
            editor.classList.add('open');
            setTimeout(function () { ta.focus(); }, 20);
        }

        function closeNoteEditor() {
            document.getElementById('pvNoteEditor').classList.remove('open');
            activeNoteRef = null;
        }

        function recolorActiveNote(bg, border) {
            if (!activeNoteRef) return;
            var note = ensurePageData(activeNoteRef.pageKey).notes.find(function (n) { return n.id === activeNoteRef.id; });
            if (!note) return;
            note.color = bg; note.borderColor = border;
            var editor = document.getElementById('pvNoteEditor');
            editor.style.background = bg; editor.style.borderColor = border;
            renderPageDomItems(activeNoteRef.pageKey);
            saveState();
        }

        function deleteActiveNote() {
            if (!activeNoteRef) return;
            pushUndo();
            var p = ensurePageData(activeNoteRef.pageKey);
            p.notes = p.notes.filter(function (n) { return n.id !== activeNoteRef.id; });
            renderPageDomItems(activeNoteRef.pageKey);
            closeNoteEditor();
            saveState();
        }

        function getBookTextNodes(pageEl) {
            var nodes = [];
            var walker = document.createTreeWalker(pageEl, NodeFilter.SHOW_TEXT, {
                acceptNode: function (node) {
                    if (!node.nodeValue) return NodeFilter.FILTER_REJECT;
                    var parent = node.parentElement;
                    if (!parent) return NodeFilter.FILTER_REJECT;
                    if (parent.closest('[data-pv-skip="1"]') || parent.closest('.pv-bookmark-ribbon')) return NodeFilter.FILTER_REJECT;
                    return NodeFilter.FILTER_ACCEPT;
                }
            });
            var n;
            while ((n = walker.nextNode())) nodes.push(n);
            return nodes;
        }

        function rangeToPageOffsets(pageEl, range) {
            var nodes = getBookTextNodes(pageEl);
            var total = 0, start = -1, end = -1;
            for (var i = 0; i < nodes.length; i++) {
                var node = nodes[i];
                var len = node.nodeValue.length;
                if (node === range.startContainer) start = total + range.startOffset;
                if (node === range.endContainer) end = total + range.endOffset;
                total += len;
            }
            if (start < 0 || end < 0 || end <= start) return null;
            return { start: start, end: end };
        }

        function unwrapAllTextHighlights(pageEl) {
            pageEl.querySelectorAll('span.pv-text-hl').forEach(function (sp) {
                var parent = sp.parentNode;
                while (sp.firstChild) parent.insertBefore(sp.firstChild, sp);
                parent.removeChild(sp);
                parent.normalize();
            });
        }

        function applyTextHighlightSpan(pageEl, hl) {
            var nodes = getBookTextNodes(pageEl);
            var cursor = 0;
            var targets = [];
            for (var i = 0; i < nodes.length; i++) {
                var node = nodes[i];
                var len = node.nodeValue.length;
                var nodeStart = cursor, nodeEnd = cursor + len;
                cursor = nodeEnd;
                if (nodeEnd <= hl.start || nodeStart >= hl.end) continue;
                targets.push({ node: node, localStart: Math.max(0, hl.start - nodeStart), localEnd: Math.min(len, hl.end - nodeStart) });
            }
            targets.forEach(function (t) {
                var targetNode = t.node;
                if (t.localEnd < targetNode.nodeValue.length) targetNode.splitText(t.localEnd);
                if (t.localStart > 0) targetNode = targetNode.splitText(t.localStart);
                var span = document.createElement('span');
                span.className = 'pv-text-hl';
                if (hl.mode === 'underline') { span.classList.add('hl-underline'); span.style.borderBottomColor = hl.color; }
                else if (hl.mode === 'strike') { span.classList.add('hl-strike'); span.style.textDecorationColor = hl.color; }
                else span.style.backgroundColor = hl.color;
                span.dataset.hlId = hl.id;
                span.title = 'Right-click or use Eraser to remove highlight';
                span.addEventListener('contextmenu', function (ev) {
                    ev.preventDefault();
                    var pageKey = pageEl.id.replace('page-', '');
                    pushUndo();
                    var p = ensurePageData(pageKey);
                    p.textHighlights = p.textHighlights.filter(function (x) { return x.id !== hl.id; });
                    renderPageTextHighlights(pageKey);
                    saveState();
                });
                targetNode.parentNode.insertBefore(span, targetNode);
                span.appendChild(targetNode);
            });
        }

        function renderPageTextHighlights(pageKey) {
            var entry = pageMap.get(pageKey);
            if (!entry) return;
            unwrapAllTextHighlights(entry.pageEl);
            var p = state.pages[pageKey];
            if (!p || !p.textHighlights) return;
            p.textHighlights.forEach(function (hl) { applyTextHighlightSpan(entry.pageEl, hl); });
        }

        function showSelectionPopover(range) {
            var rect = range.getBoundingClientRect();
            if (!rect || (rect.width === 0 && rect.height === 0)) return;
            savedSelectionRange = range.cloneRange();
            var pop = document.getElementById('pvSelPopover');
            pop.classList.add('open');
            var popW = pop.offsetWidth || 320;
            pop.style.left = Math.min(window.innerWidth - popW - 10, Math.max(10, rect.left + rect.width / 2 - popW / 2)) + 'px';
            pop.style.top = Math.max(64, rect.top - 44) + 'px';
        }

        function hideSelectionPopover() {
            document.getElementById('pvSelPopover').classList.remove('open');
            savedSelectionRange = null;
        }

        function highlightSelection(color, mode) {
            if (!savedSelectionRange) return;
            var ancestor = savedSelectionRange.commonAncestorContainer;
            var el = ancestor.nodeType === 1 ? ancestor : ancestor.parentElement;
            var pageEl = el && el.closest ? el.closest('.book-page') : null;
            if (!pageEl) return;
            var pageKey = pageEl.id.replace('page-', '');
            var offsets = rangeToPageOffsets(pageEl, savedSelectionRange);
            if (!offsets) return;
            pushUndo();
            var snippet = savedSelectionRange.toString().trim().slice(0, 140);
            ensurePageData(pageKey).textHighlights.push({ id: uid(), start: offsets.start, end: offsets.end, color: color, mode: mode, snippet: snippet });
            renderPageTextHighlights(pageKey);
            window.getSelection().removeAllRanges();
            hideSelectionPopover();
            saveState();
        }

        function addNoteForSelection() {
            if (!savedSelectionRange) return;
            var rect = savedSelectionRange.getBoundingClientRect();
            var ancestor = savedSelectionRange.commonAncestorContainer;
            var el = ancestor.nodeType === 1 ? ancestor : ancestor.parentElement;
            var pageEl = el && el.closest ? el.closest('.book-page') : null;
            if (!pageEl) return;
            var pageKey = pageEl.id.replace('page-', '');
            var svgRect = pageMap.get(pageKey).svgEl.getBoundingClientRect();
            var nx = (rect.right - svgRect.left) / (svgRect.width || 1);
            var ny = (rect.top - svgRect.top) / (svgRect.height || 1);
            var quote = savedSelectionRange.toString().trim().slice(0, 120);
            window.getSelection().removeAllRanges();
            hideSelectionPopover();
            createStickyNoteAt(pageKey, nx, ny, rect.right, rect.top, quote ? ('"' + quote + '"\n\n') : '');
        }

        function copySelection() {
            if (!savedSelectionRange) return;
            if (navigator.clipboard) navigator.clipboard.writeText(savedSelectionRange.toString()).catch(function () {});
            hideSelectionPopover();
        }

        function toggleMagnifier(force) {
            magActive = typeof force === 'boolean' ? force : !magActive;
            document.getElementById('pvMagnifierLens').classList.toggle('active', magActive);
            document.getElementById('pvMagHud').classList.toggle('open', magActive);
            document.querySelectorAll('.pv-magnifier-btn').forEach(function (b) { b.classList.toggle('active', magActive); });
            if (magActive) {
                magDirty = true;
                updateMagnifierPosition(lastPointer.x, lastPointer.y);
            }
        }

        function setMagPower(p) {
            magPower = p;
            document.getElementById('pvMagnifierBadge').textContent = p.toFixed(1) + 'x';
            document.querySelectorAll('#pvMagHud button').forEach(function (b) {
                if (b.textContent.slice(-1) === 'x') b.classList.toggle('active', parseFloat(b.textContent) === p);
            });
            updateMagnifierPosition(lastPointer.x, lastPointer.y);
            schedulePrefSave();
        }

        function setMagSize(sz) {
            magSize = sz;
            var lens = document.getElementById('pvMagnifierLens');
            lens.style.width = sz + 'px'; lens.style.height = sz + 'px';
            updateMagnifierPosition(lastPointer.x, lastPointer.y);
            schedulePrefSave();
        }

        function updateMagnifierPosition(clientX, clientY) {
            lastPointer = { x: clientX, y: clientY };
            if (!magActive) return;
            var lens = document.getElementById('pvMagnifierLens');
            var stage = document.getElementById('pvMagnifierStage');
            lens.style.left = (clientX - magSize / 2) + 'px';
            lens.style.top = (clientY - magSize / 2) + 'px';

            var targetKey = activePageKey;
            var targetPage = null;
            pageMap.forEach(function (entry, key) {
                if (entry.slotEl.classList.contains('pv-hidden-page')) return;
                var r = entry.pageEl.getBoundingClientRect();
                if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
                    targetKey = key; targetPage = entry.pageEl;
                }
            });
            if (!targetPage && pageMap.has(targetKey)) targetPage = pageMap.get(targetKey).pageEl;
            if (!targetPage) return;

            if (magDirty || magClonedPageKey !== targetKey) {
                var clone = targetPage.cloneNode(true);
                clone.removeAttribute('id');
                clone.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); });
                clone.style.transform = 'none';
                clone.style.margin = '0';
                clone.style.width = targetPage.offsetWidth + 'px';
                clone.style.boxShadow = 'none';
                stage.innerHTML = '';
                stage.appendChild(clone);
                magClonedPageKey = targetKey;
                magDirty = false;
            }

            var pageRect = targetPage.getBoundingClientRect();
            var px = (clientX - pageRect.left) / currentZoom;
            var py = (clientY - pageRect.top) / currentZoom;
            var totalZoom = currentZoom * magPower;
            stage.style.transform = 'translate(' + (magSize / 2 - px * totalZoom).toFixed(1) + 'px, ' + (magSize / 2 - py * totalZoom).toFixed(1) + 'px) scale(' + totalZoom + ')';
        }

        var sigInkColor = '#111111', sigTab = 'draw', sigPadReady = false;
        function initSigPad() {
            if (sigPadReady) return;
            sigPadReady = true;
            var canvas = document.getElementById('pvSigCanvas');
            var ctx = canvas.getContext('2d');
            var drawing = false, lx = 0, ly = 0;
            function pos(e) {
                var r = canvas.getBoundingClientRect();
                return { x: ((e.clientX - r.left) / r.width) * canvas.width, y: ((e.clientY - r.top) / r.height) * canvas.height };
            }
            canvas.addEventListener('pointerdown', function (e) {
                drawing = true;
                var p = pos(e); lx = p.x; ly = p.y;
                ctx.beginPath(); ctx.arc(lx, ly, 1.5, 0, Math.PI * 2); ctx.fillStyle = sigInkColor; ctx.fill();
                try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
            });
            canvas.addEventListener('pointermove', function (e) {
                if (!drawing) return;
                var p = pos(e);
                ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(p.x, p.y);
                ctx.strokeStyle = sigInkColor; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
                ctx.stroke(); lx = p.x; ly = p.y;
            });
            canvas.addEventListener('pointerup', function (e) {
                drawing = false;
                try { if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); } catch (_) {}
            });
            document.getElementById('pvSigTypeInput').addEventListener('input', function (e) {
                document.getElementById('pvSigTypePreview').textContent = e.target.value.trim() || 'Your Signature';
            });
        }

        function openSignatureModal() {
            initSigPad();
            renderSavedSignatures();
            document.getElementById('pvSigModal').classList.add('open');
        }
        function closeSignatureModal() { document.getElementById('pvSigModal').classList.remove('open'); }
        function setSigTab(tab) {
            sigTab = tab;
            document.getElementById('sigTabDraw').classList.toggle('active', tab === 'draw');
            document.getElementById('sigTabType').classList.toggle('active', tab === 'type');
            document.getElementById('sigDrawWrap').style.display = tab === 'draw' ? 'block' : 'none';
            document.getElementById('sigTypeWrap').style.display = tab === 'type' ? 'block' : 'none';
        }
        function setSigColor(col, btn) {
            sigInkColor = col;
            btn.parentElement.querySelectorAll('.pv-color-swatch').forEach(function (s) { s.classList.remove('active'); });
            btn.classList.add('active');
            document.getElementById('pvSigTypePreview').style.color = col;
        }
        function clearSigPad() {
            var canvas = document.getElementById('pvSigCanvas');
            canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
        }
        function saveAndPlaceSignature() {
            var dataUrl = '';
            if (sigTab === 'draw') {
                dataUrl = document.getElementById('pvSigCanvas').toDataURL('image/png');
            } else {
                var txt = document.getElementById('pvSigTypeInput').value.trim() || 'Signature';
                var c = document.createElement('canvas'); c.width = 440; c.height = 140;
                var ctx = c.getContext('2d');
                ctx.fillStyle = sigInkColor; ctx.font = '56px "Brush Script MT", "Segoe Script", cursive';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(txt, c.width / 2, c.height / 2);
                dataUrl = c.toDataURL('image/png');
            }
            if (state.signatures.indexOf(dataUrl) === -1) {
                state.signatures.unshift(dataUrl);
                if (state.signatures.length > 8) state.signatures.pop();
                saveState();
            }
            pendingSigDataUrl = dataUrl;
            closeSignatureModal();
            setTool('signature');
        }
        function stampSignatureAt(pageKey, nx, ny, dataUrl) {
            pushUndo();
            var st = { id: uid(), type: 'signature', dataUrl: dataUrl, x: Math.max(0.02, Math.min(0.75, nx - 0.11)), y: Math.max(0.02, Math.min(0.90, ny - 0.04)), w: 0.22, h: 0.08 };
            ensurePageData(pageKey).strokes.push(st);
            selectedItem = { pageKey: pageKey, kind: 'stroke', id: st.id };
            setTool('select');
            saveState();
        }
        function renderSavedSignatures() {
            var list = document.getElementById('pvSigSavedList');
            list.innerHTML = '';
            if (!state.signatures.length) {
                list.innerHTML = '<span style="font-size:12px; color:#64748b;">No saved signatures yet. Draw or type one above!</span>';
                return;
            }
            state.signatures.forEach(function (url, idx) {
                var chip = document.createElement('div'); chip.className = 'pv-sig-chip';
                var img = document.createElement('img'); img.src = url;
                var del = document.createElement('button'); del.type = 'button'; del.className = 'pv-btn';
                del.style.height = '20px'; del.style.minWidth = '20px'; del.style.padding = '0 4px'; del.textContent = '\u00d7';
                del.addEventListener('click', function (e) {
                    e.stopPropagation(); state.signatures.splice(idx, 1); saveState(); renderSavedSignatures();
                });
                chip.appendChild(img); chip.appendChild(del);
                chip.addEventListener('click', function () { pendingSigDataUrl = url; closeSignatureModal(); setTool('signature'); });
                list.appendChild(chip);
            });
        }

        function toggleSidebar(force) {
            sidebarOpen = typeof force === 'boolean' ? force : !sidebarOpen;
            document.getElementById('pvSidebar').classList.toggle('open', sidebarOpen);
            document.querySelectorAll('.pv-sidebar-btn').forEach(function (b) { b.classList.toggle('active', sidebarOpen); });
            document.body.classList.toggle('pv-sidebar-open', sidebarOpen);
            if (sidebarOpen) renderSidebarContent();
            schedulePrefSave();
        }

        function setSidebarTab(tab) {
            sidebarTab = tab;
            document.querySelectorAll('.pv-sidebar-tab').forEach(function (t) { t.classList.toggle('active', t.dataset.tab === tab); });
            renderSidebarContent();
            schedulePrefSave();
        }

        function countPageAnnotations(pageKey) {
            var p = state.pages[pageKey];
            if (!p) return 0;
            return (p.strokes ? p.strokes.length : 0) + (p.textBoxes ? p.textBoxes.length : 0) + (p.notes ? p.notes.length : 0) + (p.textHighlights ? p.textHighlights.length : 0);
        }

        function updateThumbBadges() {
            document.querySelectorAll('.pv-thumb-card').forEach(function (card) {
                var k = card.dataset.pageKey;
                var badge = card.querySelector('.pv-thumb-badge');
                var count = countPageAnnotations(k);
                if (badge) { badge.style.display = count ? 'inline-block' : 'none'; badge.textContent = count; }
                var bm = card.querySelector('.pv-thumb-bm');
                if (bm) bm.style.display = state.bookmarks.indexOf(k) !== -1 ? 'inline' : 'none';
            });
        }

        function renderSidebarContent() {
            var body = document.getElementById('pvSidebarBody');
            if (!body) return;
            body.innerHTML = '';

            if (sidebarTab === 'thumbs') {
                PAGE_ORDER.forEach(function (key) {
                    var entry = pageMap.get(key);
                    if (!entry) return;
                    var card = document.createElement('div');
                    card.className = 'pv-thumb-card' + (key === activePageKey ? ' active' : '');
                    card.dataset.pageKey = key;

                    var frame = document.createElement('div');
                    frame.className = 'pv-thumb-frame';
                    var clone = entry.pageEl.cloneNode(true);
                    clone.removeAttribute('id');
                    clone.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); });
                    clone.classList.add('pv-thumb-clone');
                    var baseW = entry.pageEl.offsetWidth || 780;
                    clone.style.width = baseW + 'px';
                    clone.style.transform = 'scale(' + (148 / baseW) + ')';
                    clone.style.boxShadow = 'none';
                    clone.style.margin = '0';
                    frame.appendChild(clone);

                    var meta = document.createElement('div');
                    meta.className = 'pv-thumb-meta';
                    var count = countPageAnnotations(key);
                    var isBm = state.bookmarks.indexOf(key) !== -1;
                    meta.innerHTML = '<span>' + (key === 'index' ? 'Index' : 'Page ' + key) + '</span>' +
                        '<span class="pv-thumb-bm" style="display:' + (isBm ? 'inline' : 'none') + '; color:#dc2626;">&#128278;</span>' +
                        '<span class="pv-thumb-badge" style="display:' + (count ? 'inline-block' : 'none') + ';">' + count + '</span>';
                    card.appendChild(frame); card.appendChild(meta);
                    card.addEventListener('click', function () { navigateToPage(key); });
                    body.appendChild(card);
                });
            } else if (sidebarTab === 'toc') {
                document.querySelectorAll('#page-index .index-link').forEach(function (a) {
                    var link = document.createElement('a');
                    link.className = 'pv-toc-link';
                    var s1 = a.querySelector('span:first-child');
                    var s2 = a.querySelector('.index-page-num');
                    link.innerHTML = '<span>' + (s1 ? s1.textContent : a.textContent) + '</span><span style="font-size:10.5px; color:#0d47a1; white-space:nowrap;">' + (s2 ? s2.textContent : '') + '</span>';
                    link.addEventListener('click', function (e) {
                        e.preventDefault();
                        var href = a.getAttribute('href');
                        var target = href ? document.querySelector(href) : null;
                        if (target) {
                            var pg = target.closest('.book-page');
                            if (pg && viewMode === 'single') navigateToPage(pg.id.replace('page-', ''));
                            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                    });
                    body.appendChild(link);
                });
            } else if (sidebarTab === 'notes') {
                var any = false;
                if (state.bookmarks.length) {
                    any = true;
                    state.bookmarks.forEach(function (key) {
                        var item = document.createElement('div');
                        item.className = 'pv-inspector-item'; item.style.borderLeftColor = '#dc2626';
                        item.innerHTML = '<div class="pv-inspector-head"><span>&#128278; ' + (key === 'index' ? 'Index Page' : 'Page ' + key) + '</span></div>';
                        item.addEventListener('click', function () { navigateToPage(key); });
                        body.appendChild(item);
                    });
                }
                PAGE_ORDER.forEach(function (key) {
                    var p = state.pages[key];
                    if (!p) return;
                    (p.notes || []).forEach(function (n) {
                        any = true;
                        var item = document.createElement('div');
                        item.className = 'pv-inspector-item'; item.style.borderLeftColor = n.borderColor || '#eab308';
                        item.innerHTML = '<div class="pv-inspector-head"><span>&#128221; Note &bull; ' + (key === 'index' ? 'Index' : 'Page ' + key) + '</span></div><div class="pv-inspector-snippet">' + escapeHtml(n.text || '(Empty note)') + '</div>';
                        item.addEventListener('click', function () { navigateToPage(key); setTimeout(function () { openNoteEditor(key, n.id, 300, 180); }, 250); });
                        body.appendChild(item);
                    });
                    (p.textHighlights || []).forEach(function (hl) {
                        any = true;
                        var item = document.createElement('div');
                        item.className = 'pv-inspector-item'; item.style.borderLeftColor = hl.color;
                        item.innerHTML = '<div class="pv-inspector-head"><span>' + (hl.mode === 'underline' ? 'Underline' : hl.mode === 'strike' ? 'Strike' : 'Highlight') + ' &bull; ' + (key === 'index' ? 'Index' : 'Page ' + key) + '</span></div><div class="pv-inspector-snippet">' + escapeHtml(hl.snippet || 'Marked passage') + '</div>';
                        item.addEventListener('click', function () { navigateToPage(key); });
                        body.appendChild(item);
                    });
                    (p.textBoxes || []).forEach(function (tb) {
                        any = true;
                        var item = document.createElement('div');
                        item.className = 'pv-inspector-item'; item.style.borderLeftColor = tb.color || '#0d47a1';
                        item.innerHTML = '<div class="pv-inspector-head"><span>Text Box &bull; ' + (key === 'index' ? 'Index' : 'Page ' + key) + '</span></div><div class="pv-inspector-snippet">' + escapeHtml(tb.text) + '</div>';
                        item.addEventListener('click', function () { navigateToPage(key); });
                        body.appendChild(item);
                    });
                });
                if (!any) {
                    body.innerHTML = '<div style="font-size:12.5px; color:#64748b; line-height:1.5; padding:8px;">No bookmarks, highlights, or sticky notes yet.</div>';
                }
            }
        }

        function toggleSearch(force) {
            var bar = document.getElementById('pvSearchBar');
            var open = typeof force === 'boolean' ? force : !bar.classList.contains('open');
            bar.classList.toggle('open', open);
            document.querySelectorAll('.pv-search-btn').forEach(function (b) { b.classList.toggle('active', open); });
            if (open) {
                if (navState.collapsed) { navState.collapsed = false; applyNavLayoutUI(); }
                var inp = document.getElementById('pvSearchInput');
                inp.focus(); inp.select();
            } else {
                clearSearchHits();
            }
        }

        function clearSearchHits() {
            document.querySelectorAll('mark.pv-search-hit').forEach(function (m) {
                var p = m.parentNode;
                while (m.firstChild) p.insertBefore(m.firstChild, m);
                p.removeChild(m);
                p.normalize();
            });
            searchHits = []; searchIdx = -1;
            var cnt = document.getElementById('pvSearchCount');
            if (cnt) cnt.textContent = '0 / 0';
        }

        function runSearch(query) {
            clearSearchHits();
            var q = (query || '').trim();
            if (q.length < 2) return;
            var qLower = q.toLowerCase();
            PAGE_ORDER.forEach(function (key) {
                var entry = pageMap.get(key);
                if (!entry) return;
                getBookTextNodes(entry.pageEl).forEach(function (node) {
                    var idx, cur = node;
                    while (cur && (idx = cur.nodeValue.toLowerCase().indexOf(qLower)) !== -1) {
                        var matchNode = idx > 0 ? cur.splitText(idx) : cur;
                        var afterNode = q.length < matchNode.nodeValue.length ? matchNode.splitText(q.length) : null;
                        var mark = document.createElement('mark');
                        mark.className = 'pv-search-hit';
                        matchNode.parentNode.insertBefore(mark, matchNode);
                        mark.appendChild(matchNode);
                        searchHits.push({ mark: mark, pageKey: key });
                        cur = afterNode;
                    }
                });
            });
            if (searchHits.length) { searchIdx = 0; focusSearchHit(); }
            updateSearchCount();
        }

        function stepSearch(dir) {
            if (!searchHits.length) return;
            searchIdx = (searchIdx + dir + searchHits.length) % searchHits.length;
            focusSearchHit(); updateSearchCount();
        }

        function focusSearchHit() {
            searchHits.forEach(function (h, i) { h.mark.classList.toggle('current', i === searchIdx); });
            var hit = searchHits[searchIdx];
            if (!hit) return;
            if (viewMode === 'single') {
                activePageKey = hit.pageKey;
                updateVisiblePagesForViewMode();
                setCurrentPageUI(hit.pageKey);
            }
            hit.mark.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        function updateSearchCount() {
            var cnt = document.getElementById('pvSearchCount');
            if (cnt) cnt.textContent = searchHits.length ? ((searchIdx + 1) + ' / ' + searchHits.length) : '0 / 0';
        }

        function clearCurrentPage() {
            if (!confirm('Clear all drawings, highlights, text boxes, and notes on ' + (activePageKey === 'index' ? 'Index' : 'Page ' + activePageKey) + '?')) return;
            pushUndo();
            state.pages[activePageKey] = { strokes: [], textBoxes: [], notes: [], textHighlights: [] };
            selectedItem = null;
            renderPageAll(activePageKey);
            saveState();
        }

        function clearAllAnnotations() {
            if (!confirm('Clear ALL annotations, highlights, notes, and bookmarks in this chapter?')) return;
            pushUndo();
            state.pages = {}; state.bookmarks = []; selectedItem = null;
            renderAllPages();
            saveState();
        }

        function deleteSelected() {
            if (!selectedItem) return;
            pushUndo();
            var p = ensurePageData(selectedItem.pageKey);
            if (selectedItem.kind === 'stroke') {
                p.strokes = p.strokes.filter(function (s) { return s.id !== selectedItem.id; });
                renderPageSvg(selectedItem.pageKey);
            } else if (selectedItem.kind === 'textbox') {
                p.textBoxes = p.textBoxes.filter(function (t) { return t.id !== selectedItem.id; });
                renderPageDomItems(selectedItem.pageKey);
            }
            selectedItem = null;
            saveState();
        }

        function renderPageAll(pageKey) {
            renderPageTextHighlights(pageKey);
            renderPageSvg(pageKey);
            renderPageDomItems(pageKey);
            renderBookmarks();
        }

        function renderAllPages() {
            PAGE_ORDER.forEach(function (k) { renderPageAll(k); });
            applyThemeUI(state.theme || 'white');
        }

        function clampNavBounds() {
            var tb = document.getElementById('pvToolbar');
            if (!tb) return;
            var vw = window.innerWidth, vh = window.innerHeight;
            if (navState.width) navState.width = Math.max(310, Math.min(vw - 16, navState.width));
            if (navState.floating) {
                var estW = navState.width || tb.offsetWidth || 680;
                navState.left = Math.max(8, Math.min(Math.max(8, vw - Math.min(estW, vw - 16)), navState.left));
                navState.top = Math.max(8, Math.min(Math.max(8, vh - 56), navState.top));
            }
        }

        function applyNavLayoutUI() {
            var tb = document.getElementById('pvToolbar');
            var body = document.getElementById('pvToolbarBody');
            var dockBtn = document.getElementById('btnNavDock');
            var colBtn = document.getElementById('btnNavCollapse');
            var pinBtn = document.getElementById('btnNavPin');
            if (!tb) return;

            clampNavBounds();
            tb.classList.toggle('pv-nav-floating', !!navState.floating);
            tb.classList.toggle('pv-nav-unpinned', !navState.pinned);
            tb.classList.toggle('pv-nav-collapsed', !!navState.collapsed);

            if (navState.floating) {
                tb.style.left = navState.left + 'px';
                if (navState.pinned) tb.style.top = navState.top + 'px';
                else tb.style.top = (typeof navState.docTop === 'number' ? navState.docTop : (navState.top + window.scrollY)) + 'px';
            } else {
                tb.style.left = ''; tb.style.top = '';
            }

            if (navState.width) {
                tb.style.width = navState.width + 'px';
                tb.style.maxWidth = 'calc(100vw - 16px)';
            } else {
                tb.style.width = ''; tb.style.maxWidth = '';
            }

            if (body) body.style.maxHeight = navState.maxHeight ? (navState.maxHeight + 'px') : '';
            if (dockBtn) dockBtn.style.display = navState.floating ? 'inline-flex' : 'none';
            if (colBtn) colBtn.innerHTML = navState.collapsed ? '&#9662;' : '&#9652;';
            if (pinBtn) {
                pinBtn.classList.toggle('active', !!navState.pinned);
                pinBtn.innerHTML = navState.pinned ? '&#128204; Pinned' : '&#128204; Unpinned';
            }
        }

        function toggleNavPin() {
            if (!navState.pinned) {
                navState.pinned = true; navState.floating = false; navState.width = null;
                navState.maxHeight = null; navState.docTop = null; navState.collapsed = false;
            } else {
                var tb = document.getElementById('pvToolbar');
                if (navState.floating && tb) navState.docTop = tb.getBoundingClientRect().top + window.scrollY;
                navState.pinned = false;
            }
            applyNavLayoutUI();
            schedulePrefSave();
        }

        function toggleNavCollapse() {
            navState.collapsed = !navState.collapsed;
            applyNavLayoutUI();
            schedulePrefSave();
        }

        function resetNavPosition() {
            navState = { v: 2, pinned: true, floating: false, left: 20, top: 10, docTop: null, width: null, maxHeight: null, collapsed: false };
            applyNavLayoutUI();
            schedulePrefSave();
        }

        function setNavPreset(preset) {
            var vw = window.innerWidth;
            if (preset === 'compact') {
                navState.floating = true;
                navState.width = Math.min(440, vw - 24);
                navState.left = Math.max(12, vw - navState.width - 20);
                navState.top = 14; navState.collapsed = false;
            } else {
                navState.pinned = true; navState.floating = false; navState.width = null;
                navState.maxHeight = null; navState.docTop = null; navState.collapsed = false;
            }
            applyNavLayoutUI();
            schedulePrefSave();
        }

        function initMovableNav() {
            var tb = document.getElementById('pvToolbar');
            var body = document.getElementById('pvToolbarBody');
            var grip = document.getElementById('pvNavDragHandle');
            var resR = document.getElementById('pvNavResizeR');
            var resL = document.getElementById('pvNavResizeL');
            var resBR = document.getElementById('pvNavResizeBR');
            if (!tb || !grip) return;

            var navAction = null;
            grip.addEventListener('pointerdown', function (e) {
                if (e.button !== 0 || e.target.closest('button')) return;
                e.preventDefault();
                var r = tb.getBoundingClientRect();
                if (!navState.floating) {
                    navState.floating = true;
                    navState.left = r.left; navState.top = r.top; navState.width = r.width;
                    applyNavLayoutUI();
                }
                navAction = {
                    type: 'drag', startX: e.clientX, startY: e.clientY, origLeft: navState.left,
                    origTop: navState.pinned ? navState.top : (typeof navState.docTop === 'number' ? navState.docTop : r.top + window.scrollY)
                };
                try { grip.setPointerCapture(e.pointerId); } catch (_) {}
            });
            grip.addEventListener('dblclick', function (e) { if (!e.target.closest('button')) resetNavPosition(); });

            function startResize(type, handleEl, e) {
                if (e.button !== 0) return;
                e.preventDefault(); e.stopPropagation();
                var r = tb.getBoundingClientRect();
                var br = body ? body.getBoundingClientRect() : { height: r.height };
                navAction = { type: type, startX: e.clientX, startY: e.clientY, origLeft: r.left, origTop: r.top, origW: r.width, origH: br.height };
                try { handleEl.setPointerCapture(e.pointerId); } catch (_) {}
            }
            if (resR) resR.addEventListener('pointerdown', function (e) { startResize('resizeR', resR, e); });
            if (resL) resL.addEventListener('pointerdown', function (e) { startResize('resizeL', resL, e); });
            if (resBR) resBR.addEventListener('pointerdown', function (e) { startResize('resizeBR', resBR, e); });

            window.addEventListener('pointermove', function (e) {
                if (!navAction) return;
                var dx = e.clientX - navAction.startX, dy = e.clientY - navAction.startY;
                if (navAction.type === 'drag') {
                    navState.left = navAction.origLeft + dx;
                    if (navState.pinned) navState.top = navAction.origTop + dy;
                    else { navState.docTop = Math.max(8, navAction.origTop + dy); navState.top = Math.max(8, navState.docTop - window.scrollY); }
                    applyNavLayoutUI();
                } else if (navAction.type === 'resizeR') {
                    navState.width = Math.max(310, Math.min(window.innerWidth - 16, navAction.origW + (navState.floating ? dx : dx * 2)));
                    applyNavLayoutUI();
                } else if (navAction.type === 'resizeL') {
                    var newW = Math.max(310, Math.min(window.innerWidth - 16, navAction.origW - (navState.floating ? dx : dx * 2)));
                    if (navState.floating) navState.left = navAction.origLeft + (navAction.origW - newW);
                    navState.width = newW;
                    applyNavLayoutUI();
                } else if (navAction.type === 'resizeBR') {
                    navState.width = Math.max(310, Math.min(window.innerWidth - 16, navAction.origW + (navState.floating ? dx : dx * 2)));
                    navState.maxHeight = Math.max(90, Math.min(window.innerHeight - 60, navAction.origH + dy));
                    applyNavLayoutUI();
                }
            });
            window.addEventListener('pointerup', function () { if (navAction) { navAction = null; schedulePrefSave(); } });
            window.addEventListener('resize', function () { applyNavLayoutUI(); });
        }

        function bindGlobalEvents() {
            document.querySelectorAll('.pv-palette .pv-color-swatch').forEach(function (sw) {
                sw.addEventListener('click', function () { setCurrentColor(sw.dataset.color); });
            });
            document.querySelectorAll('.pv-color-custom').forEach(function (cc) {
                cc.addEventListener('input', function (e) { setCurrentColor(e.target.value); });
            });
            document.querySelectorAll('.pv-stroke-slider').forEach(function (sl) {
                sl.addEventListener('input', function (e) { setCurrentWidth(parseInt(e.target.value, 10)); });
            });

            document.getElementById('pvNoteTextarea').addEventListener('input', function (e) {
                if (!activeNoteRef) return;
                var note = ensurePageData(activeNoteRef.pageKey).notes.find(function (n) { return n.id === activeNoteRef.id; });
                if (note) {
                    note.text = e.target.value;
                    note.updatedAt = new Date().toLocaleDateString();
                    renderPageDomItems(activeNoteRef.pageKey);
                    saveState();
                }
            });

            window.addEventListener('pointermove', function (e) {
                if (!activeTextBoxDrag) return;
                var tb = activeTextBoxDrag.tb, div = activeTextBoxDrag.div, domEl = activeTextBoxDrag.domEl;
                var rect = domEl.getBoundingClientRect();
                var dx = (e.clientX - activeTextBoxDrag.startX) / (rect.width || 1);
                var dy = (e.clientY - activeTextBoxDrag.startY) / (rect.height || 1);
                if (Math.abs(dx) > 0.004 || Math.abs(dy) > 0.004) activeTextBoxDrag.moved = true;
                if (activeTextBoxDrag.moved) {
                    tb.x = Math.max(0, Math.min(0.92, activeTextBoxDrag.origX + dx));
                    tb.y = Math.max(0, Math.min(0.95, activeTextBoxDrag.origY + dy));
                    div.style.left = (tb.x * 100) + '%';
                    div.style.top = (tb.y * 100) + '%';
                }
            });
            window.addEventListener('pointerup', function () {
                if (!activeTextBoxDrag) return;
                var wasMoved = activeTextBoxDrag.moved;
                activeTextBoxDrag = null;
                if (wasMoved) saveState();
            });

            document.addEventListener('mouseup', function (e) {
                if (e.target.closest('#pvSelPopover') || e.target.closest('.book-toolbar') || e.target.closest('.pv-sidebar')) return;
                if (currentTool !== 'cursor' && currentTool !== 'texthl') return;
                setTimeout(function () {
                    var sel = window.getSelection();
                    if (!sel || sel.isCollapsed || !sel.toString().trim()) { hideSelectionPopover(); return; }
                    var range = sel.getRangeAt(0);
                    var node = range.commonAncestorContainer;
                    var el = node.nodeType === 1 ? node : node.parentElement;
                    if (el && el.closest && el.closest('.book-page') && !el.closest('[data-pv-skip="1"]')) {
                        if (currentTool === 'texthl') {
                            savedSelectionRange = range.cloneRange();
                            highlightSelection(toolSettings.texthl.color, 'highlight');
                        } else {
                            showSelectionPopover(range);
                        }
                    } else {
                        hideSelectionPopover();
                    }
                }, 10);
            });

            document.addEventListener('mousedown', function (e) {
                if (!e.target.closest('#pvSelPopover') && currentTool === 'cursor') {
                    var sel = window.getSelection();
                    if (!sel || sel.isCollapsed) hideSelectionPopover();
                }
            });

            document.addEventListener('mousemove', function (e) { updateMagnifierPosition(e.clientX, e.clientY); });
            window.addEventListener('scroll', function () { if (magActive) updateMagnifierPosition(lastPointer.x, lastPointer.y); }, { passive: true });
            document.addEventListener('touchmove', function (e) {
                if (magActive && e.touches.length) updateMagnifierPosition(e.touches[0].clientX, e.touches[0].clientY);
            }, { passive: true });

            document.addEventListener('keydown', function (e) {
                var tag = (e.target.tagName || '').toLowerCase();
                var typing = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;
                if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); toggleSearch(true); return; }
                if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
                if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !typing) { e.preventDefault(); redo(); return; }
                if (e.key === 'Escape') {
                    if (magActive) toggleMagnifier(false);
                    closeNoteEditor(); closeSignatureModal(); hideSelectionPopover();
                    selectedItem = null; renderAllSvgLayers();
                    if (currentTool !== 'cursor') setTool('cursor');
                    return;
                }
                if (typing) return;
                if (e.key === 'Delete' || e.key === 'Backspace') {
                    if (selectedItem) { e.preventDefault(); deleteSelected(); }
                    return;
                }
                var k = e.key.toLowerCase();
                if (k === 'v') setTool('cursor');
                else if (k === 's') setTool('select');
                else if (k === 'p') setTool('pencil');
                else if (k === 'd') setTool('pen');
                else if (k === 'h') setTool('highlighter');
                else if (k === 'a') setTool('texthl');
                else if (k === 'e') setTool('eraser');
                else if (k === 'r') setTool('shape');
                else if (k === 't') setTool('text');
                else if (k === 'n') setTool('note');
                else if (k === 'g') openSignatureModal();
                else if (k === 'm') toggleMagnifier();
                else if (k === 'b') toggleCurrentBookmark();
                else if (e.key === '=' || e.key === '+') stepZoom(0.15);
                else if (e.key === '-') stepZoom(-0.15);
                else if (e.key === '0' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); setZoom(1); }
            });

            window.addEventListener('pagehide', function () { if (state.updatedAt > 0) saveState(true); });
            window.addEventListener('beforeunload', function () { if (state.updatedAt > 0) saveState(true); });
            window.addEventListener('storage', function (e) {
                if (e.key === STORAGE_KEY && e.newValue) {
                    try {
                        var incoming = JSON.parse(e.newValue);
                        if (incoming && (incoming.updatedAt || 0) > (state.updatedAt || 0)) {
                            applyParsedState(incoming); renderAllPages(); applySavedPrefsUI(false); applyNavLayoutUI();
                        }
                    } catch (_) {}
                }
            });
        }

        function applySavedPrefsUI(scrollToSavedPage) {
            setRibbonTab(ribbonTab || 'home', false);
            document.querySelectorAll('.pv-fill-select').forEach(function (el) { el.value = fillMode; });
            document.getElementById('pvSidebar').classList.toggle('open', sidebarOpen);
            document.querySelectorAll('.pv-sidebar-btn').forEach(function (b) { b.classList.toggle('active', sidebarOpen); });
            document.body.classList.toggle('pv-sidebar-open', sidebarOpen);
            document.querySelectorAll('.pv-sidebar-tab').forEach(function (t) { t.classList.toggle('active', t.dataset.tab === sidebarTab); });
            if (sidebarOpen) renderSidebarContent();

            document.querySelectorAll('.pv-zoom-label').forEach(function (lbl) { lbl.textContent = Math.round(currentZoom * 100) + '%'; });
            syncAllZoomSlots();

            var stage = document.getElementById('pvBookStage');
            var pager = document.getElementById('pvSinglePager');
            document.getElementById('viewContinuousBtn').classList.toggle('active', viewMode === 'continuous');
            document.getElementById('viewSingleBtn').classList.toggle('active', viewMode === 'single');
            document.getElementById('viewTwoUpBtn').classList.toggle('active', viewMode === 'two-up');
            stage.classList.toggle('view-two-up', viewMode === 'two-up');
            pager.classList.toggle('open', viewMode === 'single');
            updateVisiblePagesForViewMode();

            var badge = document.getElementById('pvMagnifierBadge');
            if (badge) badge.textContent = magPower.toFixed(1) + 'x';
            document.querySelectorAll('#pvMagHud button').forEach(function (b) {
                if (b.textContent.slice(-1) === 'x') b.classList.toggle('active', parseFloat(b.textContent) === magPower);
            });
            var lens = document.getElementById('pvMagnifierLens');
            if (lens) { lens.style.width = magSize + 'px'; lens.style.height = magSize + 'px'; }

            setTool(currentTool || 'cursor', false);
            if (scrollToSavedPage && activePageKey && activePageKey !== 'index') {
                setCurrentPageUI(activePageKey);
                if (viewMode !== 'single') {
                    var entry = pageMap.get(activePageKey);
                    if (entry && entry.slotEl) setTimeout(function () { entry.slotEl.scrollIntoView({ behavior: 'auto', block: 'start' }); }, 40);
                }
            }
        }

        loadState();
        initStage();
        initMovableNav();
        bindGlobalEvents();
        renderAllPages();
        applySavedPrefsUI(true);
        applyNavLayoutUI();
        updateUndoRedoUI();
        setTimeout(function () { isBooting = false; }, 350);

        loadFromIdb().then(function (idbState) {
            if (idbState && (idbState.updatedAt || 0) > (state.updatedAt || 0)) {
                applyParsedState(idbState);
                renderAllPages();
                applySavedPrefsUI(false);
                applyNavLayoutUI();
                setSaveStatusUI('Saved locally', true);
            }
        });

        window.PreviewApp = {
            navigateToPage: navigateToPage,
            prevPage: prevPage,
            nextPage: nextPage,
            onActivePageChanged: onActivePageChanged,
            setZoom: setZoom,
            stepZoom: stepZoom,
            fitWidth: fitWidth,
            setViewMode: setViewMode,
            toggleSidebar: toggleSidebar,
            setSidebarTab: setSidebarTab,
            setRibbonTab: setRibbonTab,
            setTool: setTool,
            setShape: setShape,
            setFillMode: setFillMode,
            setTheme: setTheme,
            toggleCurrentBookmark: toggleCurrentBookmark,
            undo: undo,
            redo: redo,
            toggleSearch: toggleSearch,
            runSearch: runSearch,
            stepSearch: stepSearch,
            toggleMagnifier: toggleMagnifier,
            setMagPower: setMagPower,
            setMagSize: setMagSize,
            highlightSelection: highlightSelection,
            addNoteForSelection: addNoteForSelection,
            copySelection: copySelection,
            recolorActiveNote: recolorActiveNote,
            deleteActiveNote: deleteActiveNote,
            closeNoteEditor: closeNoteEditor,
            openSignatureModal: openSignatureModal,
            closeSignatureModal: closeSignatureModal,
            setSigTab: setSigTab,
            setSigColor: setSigColor,
            clearSigPad: clearSigPad,
            saveAndPlaceSignature: saveAndPlaceSignature,
            clearCurrentPage: clearCurrentPage,
            clearAllAnnotations: clearAllAnnotations,
            setNavPreset: setNavPreset,
            resetNavPosition: resetNavPosition,
            toggleNavCollapse: toggleNavCollapse,
            toggleNavPin: toggleNavPin
        };
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootIdtBook);
    } else {
        bootIdtBook();
    }

    window.toggleSolution = function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        var btn = el.previousElementSibling;
        var isOpen = el.classList.contains("show") || el.style.display === "block";
        if (isOpen) {
            el.classList.remove("show");
            el.style.display = "none";
            if (btn) btn.innerHTML = "<i class=\"fa-solid fa-eye\"></i> Show Solution";
        } else {
            el.classList.add("show");
            el.style.display = "block";
            if (btn) btn.innerHTML = "<i class=\"fa-solid fa-eye-slash\"></i> Hide Solution";
        }
        setTimeout(function () { if (window.PreviewApp && PreviewApp.refreshLayout) PreviewApp.refreshLayout(); }, 30);
    };
})();
