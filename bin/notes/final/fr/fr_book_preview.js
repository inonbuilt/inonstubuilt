    const _slug = (document.body.dataset.chapterSlug || (window.location.pathname || '').split('/').pop().replace(/\.html?$/i, '') || 'audit_chapter').replace(/[^a-z0-9_]/gi, '_');
            const _pageEls = Array.from(document.querySelectorAll('.book-page'));
            const _pageOrder = _pageEls.map((el) => el.id.replace('page-', ''));
            const totalPages = _pageOrder.filter((k) => k !== 'index').length;

            function setCurrentPageUI(pageId) {
                const label = pageId === 'index' ? 'Index' : `Page ${pageId} of ${totalPages}`;
                const topEl = document.getElementById('pageIndicatorTop');
                const selEl = document.getElementById('pageSelect');
                const singleEl = document.getElementById('pvSinglePageLabel');
                if (topEl) topEl.textContent = label;
                if (selEl) selEl.value = pageId;
                if (singleEl) singleEl.textContent = label;
                if (window.PreviewApp && PreviewApp.onActivePageChanged) {
                    PreviewApp.onActivePageChanged(pageId);
                }
            }

            function goToPage(pageVal) {
                if (window.PreviewApp && PreviewApp.navigateToPage) {
                    PreviewApp.navigateToPage(pageVal);
                    return;
                }
                const id = pageVal === 'index' ? 'page-index' : `page-${parseInt(pageVal, 10)}`;
                const target = document.getElementById(id);
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    setCurrentPageUI(String(pageVal));
                }
            }

            window.PreviewApp = (() => {
                const STORAGE_KEY = 'calcium_fr_' + _slug + '_preview_v1';
                const IDB_NAME = 'CalciumFRPreviewDB';
                const IDB_STORE = 'bookState';
                const IDB_KEY = _slug + '_v1';
                const PAGE_ORDER = _pageOrder;
                const SVG_NS = 'http://www.w3.org/2000/svg';

                let state = {
                    pages: {},       // pageKey -> { strokes: [], textBoxes: [], notes: [], textHighlights: [] }
                    bookmarks: [],   // ['index', '1', ...]
                    signatures: [],  // [dataUrl, ...]
                    theme: 'white',
                    prefs: {
                        tool: 'cursor',
                        shape: 'arrow',
                        fillMode: 'none',
                        zoom: 1,
                        viewMode: 'continuous',
                        activePageKey: 'index',
                        sidebarOpen: false,
                        sidebarTab: 'thumbs',
                        markupBarOpen: true,
                        magPower: 2.2,
                        magSize: 220,
                        toolSettings: null
                    },
                    updatedAt: 0
                };

                let currentTool = 'cursor';
                let currentShape = 'arrow';
                let fillMode = 'none';
                let currentZoom = 1;
                let viewMode = 'continuous'; // 'continuous' | 'single' | 'two-up'
                let activePageKey = 'index';
                let sidebarOpen = false;
                let sidebarTab = 'thumbs';
                let ribbonTab = 'home';

                let navState = {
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

                const toolSettings = {
                    pencil:      { color: '#111111', width: 2 },
                    pen:         { color: '#0d47a1', width: 3.5 },
                    highlighter: { color: '#fff176', width: 18 },
                    texthl:      { color: '#fff176', width: 18 },
                    shape:       { color: '#c62828', width: 3 },
                    text:        { color: '#0d47a1', width: 14 },
                    note:        { color: '#fef08a', width: 14 }
                };

                let undoStack = [];
                let redoStack = [];
                let selectedItem = null; // { pageKey, kind: 'stroke'|'textbox', id }
                let pendingSigDataUrl = null;
                let activeNoteRef = null; // { pageKey, id }
                let savedSelectionRange = null;
                let activeTextBoxDrag = null; // { pageKey, tb, div, domEl, startX, startY, origX, origY, moved }

                // Magnifier state
                let magActive = false;
                let magPower = 2.2;
                let magSize = 220;
                let magClonedPageKey = null;
                let magDirty = true;
                let lastPointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

                // Search state
                let searchHits = [];
                let searchIdx = -1;

                const pageMap = new Map(); // pageKey -> { pageEl, slotEl, svgEl, domEl }

                function uid() {
                    return 'a_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
                }

                function ensurePageData(pageKey) {
                    if (!state.pages[pageKey]) {
                        state.pages[pageKey] = { strokes: [], textBoxes: [], notes: [], textHighlights: [] };
                    }
                    const p = state.pages[pageKey];
                    if (!p.strokes) p.strokes = [];
                    if (!p.textBoxes) p.textBoxes = [];
                    if (!p.notes) p.notes = [];
                    if (!p.textHighlights) p.textHighlights = [];
                    return p;
                }

                function openIdb() {
                    return new Promise((resolve, reject) => {
                        if (!window.indexedDB) return reject(new Error('IndexedDB unavailable'));
                        const req = indexedDB.open(IDB_NAME, 1);
                        req.onupgradeneeded = () => {
                            const db = req.result;
                            if (!db.objectStoreNames.contains(IDB_STORE)) {
                                db.createObjectStore(IDB_STORE);
                            }
                        };
                        req.onsuccess = () => resolve(req.result);
                        req.onerror = () => reject(req.error);
                    });
                }

                function saveToIdb(payload) {
                    openIdb().then((db) => {
                        const tx = db.transaction(IDB_STORE, 'readwrite');
                        tx.objectStore(IDB_STORE).put(payload, IDB_KEY);
                    }).catch(() => {});
                }

                function loadFromIdb() {
                    return openIdb().then((db) => new Promise((resolve) => {
                        const tx = db.transaction(IDB_STORE, 'readonly');
                        const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
                        req.onsuccess = () => resolve(req.result || null);
                        req.onerror = () => resolve(null);
                    })).catch(() => null);
                }

                function applyParsedState(parsed) {
                    if (!parsed || typeof parsed !== 'object') return;
                    state.pages = parsed.pages || {};
                    state.bookmarks = Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [];
                    state.signatures = Array.isArray(parsed.signatures) ? parsed.signatures : [];
                    state.theme = parsed.theme || 'white';
                    state.updatedAt = parsed.updatedAt || 0;

                    const pr = parsed.prefs || {};
                    if (pr.toolSettings && typeof pr.toolSettings === 'object') {
                        Object.keys(toolSettings).forEach((k) => {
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
                    if (pr.activePageKey && PAGE_ORDER.includes(pr.activePageKey)) activePageKey = pr.activePageKey;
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
                    state.prefs = {
                        tool: currentTool,
                        shape: currentShape,
                        fillMode,
                        zoom: currentZoom,
                        viewMode,
                        activePageKey,
                        sidebarOpen,
                        sidebarTab,
                        ribbonTab,
                        magPower,
                        magSize,
                        nav: { ...navState },
                        toolSettings: JSON.parse(JSON.stringify(toolSettings))
                    };
                }

                function syncPrefsIntoState() {
                    state.prefs = {
                        tool: currentTool,
                        shape: currentShape,
                        fillMode,
                        zoom: currentZoom,
                        viewMode,
                        activePageKey,
                        sidebarOpen,
                        sidebarTab,
                        ribbonTab,
                        magPower,
                        magSize,
                        nav: { ...navState },
                        toolSettings: JSON.parse(JSON.stringify(toolSettings))
                    };
                }

                function setSaveStatusUI(text, saved = true) {
                    const el = document.getElementById('pvSaveStatus');
                    if (!el) return;
                    el.innerHTML = (saved ? '&#10003; ' : '') + text;
                    el.style.color = saved ? '#15803d' : '#b45309';
                    el.style.background = saved ? '#dcfce7' : '#fef3c7';
                    el.style.borderColor = saved ? '#bbf7d0' : '#fde68a';
                }

                function loadState() {
                    let best = null;
                    try {
                        const embedded = document.getElementById('pv-embedded-state');
                        if (embedded && embedded.textContent.trim()) {
                            best = JSON.parse(embedded.textContent);
                        }
                    } catch (e) {}
                    try {
                        const raw = localStorage.getItem(STORAGE_KEY);
                        if (raw) {
                            const ls = JSON.parse(raw);
                            if (!best || (ls.updatedAt || 0) >= (best.updatedAt || 0)) {
                                best = ls;
                            }
                        }
                    } catch (e) {
                        console.warn('Could not load saved Preview state from localStorage:', e);
                    }
                    if (best) applyParsedState(best);
                }

                let prefSaveTimer = null;
                function schedulePrefSave() {
                    clearTimeout(prefSaveTimer);
                    prefSaveTimer = setTimeout(() => saveState(true), 220);
                }

                function saveState(skipUiRefresh = false) {
                    syncPrefsIntoState();
                    state.updatedAt = Date.now();
                    const snapshot = JSON.parse(JSON.stringify(state));
                    const jsonStr = JSON.stringify(snapshot);
                    let lsOk = true;
                    try {
                        localStorage.setItem(STORAGE_KEY, jsonStr);
                    } catch (e) {
                        lsOk = false;
                        console.warn('localStorage quota reached; persisting via IndexedDB:', e);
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
                    document.querySelectorAll('.pv-undo-btn').forEach((u) => { u.disabled = undoStack.length === 0; });
                    document.querySelectorAll('.pv-redo-btn').forEach((r) => { r.disabled = redoStack.length === 0; });
                }

                function undo() {
                    if (!undoStack.length) return;
                    redoStack.push(JSON.stringify({ pages: state.pages, bookmarks: state.bookmarks }));
                    const prev = JSON.parse(undoStack.pop());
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
                    const next = JSON.parse(redoStack.pop());
                    state.pages = next.pages || {};
                    state.bookmarks = next.bookmarks || [];
                    selectedItem = null;
                    renderAllPages();
                    saveState();
                    updateUndoRedoUI();
                }

                /* ================= STAGE & OVERLAY SETUP ================= */
                function initStage() {
                    const stage = document.getElementById('pvBookStage');
                    const pages = Array.from(document.querySelectorAll('.book-page'));
                    pages.forEach((pageEl) => {
                        const pageKey = pageEl.id.replace('page-', '');
                        const slotEl = document.createElement('div');
                        slotEl.className = 'pv-page-slot';
                        slotEl.dataset.pageKey = pageKey;

                        pageEl.parentNode.insertBefore(slotEl, pageEl);
                        slotEl.appendChild(pageEl);
                        stage.appendChild(slotEl);

                        // Bookmark ribbon
                        const ribbon = document.createElement('div');
                        ribbon.className = 'pv-bookmark-ribbon';
                        ribbon.title = 'Bookmarked Page (click to toggle)';
                        ribbon.addEventListener('click', (e) => {
                            e.stopPropagation();
                            toggleBookmark(pageKey);
                        });
                        pageEl.appendChild(ribbon);

                        // Overlay root
                        const overlayRoot = document.createElement('div');
                        overlayRoot.className = 'pv-overlay-root';
                        overlayRoot.setAttribute('data-pv-skip', '1');

                        const svgEl = document.createElementNS(SVG_NS, 'svg');
                        svgEl.setAttribute('class', 'pv-svg-layer');
                        svgEl.setAttribute('preserveAspectRatio', 'none');

                        const domEl = document.createElement('div');
                        domEl.className = 'pv-dom-layer';

                        overlayRoot.appendChild(svgEl);
                        overlayRoot.appendChild(domEl);
                        pageEl.appendChild(overlayRoot);

                        pageMap.set(pageKey, { pageEl, slotEl, svgEl, domEl });
                        attachPageDrawingEvents(pageKey, pageEl, svgEl);
                    });

                    // Move single pager and chapter nav nicely after stage
                    const singlePager = document.getElementById('pvSinglePager');
                    if (singlePager && stage.nextSibling !== singlePager) {
                        stage.parentNode.insertBefore(singlePager, stage.nextSibling);
                    }

                    // Intersection observer for continuous scroll indicator
                    const observer = new IntersectionObserver((entries) => {
                        if (viewMode === 'single') return;
                        entries.forEach((entry) => {
                            if (entry.isIntersecting) {
                                const k = entry.target.id.replace('page-', '');
                                setCurrentPageUI(k);
                            }
                        });
                    }, { rootMargin: '-22% 0px -68% 0px', threshold: 0 });
                    pages.forEach((p) => observer.observe(p));

                    window.addEventListener('resize', () => {
                        syncAllZoomSlots();
                        renderAllSvgLayers();
                    });

                    if (window.ResizeObserver) {
                        const ro = new ResizeObserver(() => {
                            syncAllZoomSlots();
                        });
                        pages.forEach((p) => ro.observe(p));
                    }
                }

                /* ================= ZOOM & VIEW MODES ================= */
                function syncAllZoomSlots() {
                    pageMap.forEach(({ pageEl, slotEl, svgEl }) => {
                        const baseW = pageEl.offsetWidth || 760;
                        const baseH = pageEl.offsetHeight || 1000;
                        svgEl.setAttribute('viewBox', `0 0 ${baseW} ${baseH}`);

                        if (Math.abs(currentZoom - 1) < 0.001) {
                            pageEl.style.transform = '';
                            pageEl.style.transformOrigin = '';
                            slotEl.style.width = '';
                            slotEl.style.height = '';
                        } else {
                            pageEl.style.transformOrigin = 'top left';
                            pageEl.style.transform = `scale(${currentZoom})`;
                            slotEl.style.width = Math.round(baseW * currentZoom) + 'px';
                            slotEl.style.height = Math.round(baseH * currentZoom) + 'px';
                        }
                    });
                }

                function setZoom(z) {
                    currentZoom = Math.min(2.5, Math.max(0.5, Math.round(z * 100) / 100));
                    document.querySelectorAll('.pv-zoom-label').forEach((lbl) => {
                        lbl.textContent = Math.round(currentZoom * 100) + '%';
                    });
                    syncAllZoomSlots();
                    renderAllSvgLayers();
                    schedulePrefSave();
                }

                function stepZoom(delta) {
                    setZoom(currentZoom + delta);
                }

                function fitWidth() {
                    const sideW = (sidebarOpen && window.innerWidth > 1120) ? 284 : 24;
                    const avail = Math.max(320, window.innerWidth - sideW - 36);
                    const firstPage = pageMap.get('index')?.pageEl;
                    const baseW = firstPage ? firstPage.offsetWidth : 760;
                    const factor = viewMode === 'two-up' ? (avail - 32) / (baseW * 2) : avail / baseW;
                    setZoom(Math.min(1.8, Math.max(0.5, factor)));
                }

                function setViewMode(mode) {
                    viewMode = mode;
                    const stage = document.getElementById('pvBookStage');
                    const pager = document.getElementById('pvSinglePager');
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
                    pageMap.forEach(({ slotEl }, key) => {
                        if (viewMode === 'single') {
                            slotEl.classList.toggle('pv-hidden-page', key !== activePageKey);
                        } else {
                            slotEl.classList.remove('pv-hidden-page');
                        }
                    });
                }

                function navigateToPage(pageVal) {
                    const key = String(pageVal);
                    if (!pageMap.has(key)) return;
                    activePageKey = key;
                    if (viewMode === 'single') {
                        updateVisiblePagesForViewMode();
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    } else {
                        const entry = pageMap.get(key);
                        entry.slotEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                    setCurrentPageUI(key);
                }

                function prevPage() {
                    const idx = PAGE_ORDER.indexOf(activePageKey);
                    if (idx > 0) navigateToPage(PAGE_ORDER[idx - 1]);
                }

                function nextPage() {
                    const idx = PAGE_ORDER.indexOf(activePageKey);
                    if (idx >= 0 && idx < PAGE_ORDER.length - 1) navigateToPage(PAGE_ORDER[idx + 1]);
                }

                function onActivePageChanged(key) {
                    activePageKey = key;
                    updateBookmarkButtonUI();
                    if (sidebarOpen && sidebarTab === 'thumbs') {
                        document.querySelectorAll('.pv-thumb-card').forEach((c) => {
                            c.classList.toggle('active', c.dataset.pageKey === key);
                        });
                    }
                    if (!isBooting) schedulePrefSave();
                }

                /* ================= THEME & BOOKMARKS ================= */
                function applyThemeUI(theme) {
                    document.body.classList.remove('pv-theme-sepia', 'pv-theme-night');
                    if (theme === 'sepia') document.body.classList.add('pv-theme-sepia');
                    if (theme === 'night') document.body.classList.add('pv-theme-night');
                    document.querySelectorAll('[data-theme-btn]').forEach((b) => {
                        b.classList.toggle('active', b.dataset.themeBtn === theme);
                    });
                }

                function setTheme(theme) {
                    state.theme = theme;
                    applyThemeUI(theme);
                    closeAllDropdowns();
                    saveState();
                }

                function toggleBookmark(pageKey) {
                    pushUndo();
                    const i = state.bookmarks.indexOf(pageKey);
                    if (i >= 0) state.bookmarks.splice(i, 1);
                    else state.bookmarks.push(pageKey);
                    renderBookmarks();
                    saveState();
                }

                function toggleCurrentBookmark() {
                    toggleBookmark(activePageKey);
                }

                function renderBookmarks() {
                    pageMap.forEach(({ pageEl }, key) => {
                        pageEl.classList.toggle('bookmarked', state.bookmarks.includes(key));
                    });
                    updateBookmarkButtonUI();
                }

                function updateBookmarkButtonUI() {
                    const isBm = state.bookmarks.includes(activePageKey);
                    document.querySelectorAll('.pv-bookmark-btn').forEach((btn) => {
                        btn.classList.toggle('active', isBm);
                    });
                }

                /* ================= TOOL & STYLE CONTROLS ================= */
                function activeToolSettingKey() {
                    if (currentTool === 'pencil' || currentTool === 'pen' || currentTool === 'highlighter' || currentTool === 'texthl' || currentTool === 'shape' || currentTool === 'text') {
                        return currentTool;
                    }
                    return 'pen';
                }

                function syncStyleControlsToTool() {
                    const k = activeToolSettingKey();
                    const cfg = toolSettings[k] || toolSettings.pen;
                    document.querySelectorAll('.pv-stroke-slider').forEach((slider) => { slider.value = cfg.width; });
                    document.querySelectorAll('.pv-stroke-val').forEach((valLbl) => { valLbl.textContent = cfg.width + 'px'; });
                    document.querySelectorAll('.pv-color-custom').forEach((customCol) => { customCol.value = cfg.color; });

                    document.querySelectorAll('.pv-palette .pv-color-swatch').forEach((sw) => {
                        sw.classList.toggle('active', sw.dataset.color.toLowerCase() === cfg.color.toLowerCase());
                    });
                }

                function setRibbonTab(tab, persist = true) {
                    ribbonTab = tab || 'home';
                    if ((ribbonTab === 'draw' || ribbonTab === 'insert') && typeof window.__caExitEditMode === 'function') {
                        window.__caExitEditMode();
                    }
                    document.querySelectorAll('[data-ribbon-tab]').forEach((t) => {
                        t.classList.toggle('active', t.dataset.ribbonTab === ribbonTab);
                    });
                    document.querySelectorAll('[data-ribbon-panel]').forEach((p) => {
                        p.classList.toggle('active', p.dataset.ribbonPanel === ribbonTab);
                    });
                    if (navState.collapsed) {
                        navState.collapsed = false;
                        applyNavLayoutUI();
                    }
                    if (persist) schedulePrefSave();
                }

                function setTool(tool, persist = true) {
                    currentTool = tool;
                    if (tool !== 'cursor' && typeof window.__caExitEditMode === 'function') {
                        window.__caExitEditMode();
                    }
                    if (tool !== 'select') selectedItem = null;
                    document.body.className = document.body.className.replace(/\bpv-tool-\S+/g, '').trim();
                    document.body.classList.add(`pv-tool-${tool}`);

                    document.querySelectorAll('[data-tool]').forEach((b) => {
                        b.classList.toggle('active', b.dataset.tool === tool);
                    });
                    document.querySelectorAll('[data-shape]').forEach((b) => {
                        b.classList.toggle('active', tool === 'shape' && b.dataset.shape === currentShape);
                    });

                    const interactive = tool !== 'cursor' && tool !== 'texthl';
                    pageMap.forEach(({ svgEl }) => {
                        svgEl.classList.toggle('drawing-active', interactive);
                    });

                    if (tool !== 'cursor') hideSelectionPopover();
                    syncStyleControlsToTool();
                    renderAllSvgLayers();
                    if (persist) schedulePrefSave();
                }

                function setShape(shapeName) {
                    currentShape = shapeName;
                    closeAllDropdowns();
                    setTool('shape');
                }

                function setFillMode(mode) {
                    fillMode = mode;
                    document.querySelectorAll('.pv-fill-select').forEach((el) => { el.value = mode; });
                    if (selectedItem && selectedItem.kind === 'stroke') {
                        const st = findStroke(selectedItem.pageKey, selectedItem.id);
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
                    const k = activeToolSettingKey();
                    if (toolSettings[k]) toolSettings[k].color = hex;
                    syncStyleControlsToTool();

                    if (selectedItem) {
                        pushUndo();
                        if (selectedItem.kind === 'stroke') {
                            const st = findStroke(selectedItem.pageKey, selectedItem.id);
                            if (st) {
                                st.color = hex;
                                renderPageSvg(selectedItem.pageKey);
                            }
                        } else if (selectedItem.kind === 'textbox') {
                            const p = ensurePageData(selectedItem.pageKey);
                            const tb = p.textBoxes.find((t) => t.id === selectedItem.id);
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
                    const k = activeToolSettingKey();
                    if (toolSettings[k]) toolSettings[k].width = w;
                    document.querySelectorAll('.pv-stroke-slider').forEach((s) => { s.value = w; });
                    document.querySelectorAll('.pv-stroke-val').forEach((valLbl) => { valLbl.textContent = w + 'px'; });

                    if (selectedItem) {
                        pushUndo();
                        if (selectedItem.kind === 'stroke') {
                            const st = findStroke(selectedItem.pageKey, selectedItem.id);
                            if (st) {
                                st.width = w;
                                renderPageSvg(selectedItem.pageKey);
                            }
                        } else if (selectedItem.kind === 'textbox') {
                            const p = ensurePageData(selectedItem.pageKey);
                            const tb = p.textBoxes.find((t) => t.id === selectedItem.id);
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

                function toggleMarkupBar() {
                    setRibbonTab('draw');
                }

                function toggleDropdown(id) {
                    const el = document.getElementById(id);
                    const wasOpen = el.classList.contains('open');
                    closeAllDropdowns();
                    if (!wasOpen) el.classList.add('open');
                }

                function closeAllDropdowns() {
                    document.querySelectorAll('.pv-dropdown-menu.open').forEach((m) => m.classList.remove('open'));
                }

                /* ================= VECTOR GEOMETRY & SVG RENDERING ================= */
                function findStroke(pageKey, id) {
                    const p = state.pages[pageKey];
                    return p && p.strokes ? p.strokes.find((s) => s.id === id) : null;
                }

                function getSvgPoint(svgEl, e) {
                    const rect = svgEl.getBoundingClientRect();
                    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / (rect.width || 1)));
                    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / (rect.height || 1)));
                    return { x: nx, y: ny };
                }

                function buildSmoothPath(points, W, H) {
                    if (!points || !points.length) return '';
                    if (points.length === 1) {
                        const x = points[0].x * W;
                        const y = points[0].y * H;
                        return `M ${x.toFixed(1)} ${y.toFixed(1)} L ${(x + 0.1).toFixed(1)} ${(y + 0.1).toFixed(1)}`;
                    }
                    let d = `M ${(points[0].x * W).toFixed(1)} ${(points[0].y * H).toFixed(1)}`;
                    for (let i = 1; i < points.length - 1; i++) {
                        const mx = ((points[i].x + points[i + 1].x) / 2) * W;
                        const my = ((points[i].y + points[i + 1].y) / 2) * H;
                        d += ` Q ${(points[i].x * W).toFixed(1)} ${(points[i].y * H).toFixed(1)}, ${mx.toFixed(1)} ${my.toFixed(1)}`;
                    }
                    const last = points[points.length - 1];
                    d += ` L ${(last.x * W).toFixed(1)} ${(last.y * H).toFixed(1)}`;
                    return d;
                }

                function getStrokeBounds(st) {
                    if (st.type === 'pencil' || st.type === 'pen' || st.type === 'highlighter') {
                        let minX = 1, minY = 1, maxX = 0, maxY = 0;
                        st.points.forEach((pt) => {
                            if (pt.x < minX) minX = pt.x;
                            if (pt.y < minY) minY = pt.y;
                            if (pt.x > maxX) maxX = pt.x;
                            if (pt.y > maxY) maxY = pt.y;
                        });
                        return { minX, minY, maxX, maxY };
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

                function createSvgElementForStroke(st, W, H) {
                    if (st.type === 'pencil' || st.type === 'pen' || st.type === 'highlighter') {
                        const path = document.createElementNS(SVG_NS, 'path');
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
                        const img = document.createElementNS(SVG_NS, 'image');
                        img.setAttribute('href', st.dataUrl);
                        img.setAttribute('x', (st.x * W).toFixed(1));
                        img.setAttribute('y', (st.y * H).toFixed(1));
                        img.setAttribute('width', (st.w * W).toFixed(1));
                        img.setAttribute('height', (st.h * H).toFixed(1));
                        img.setAttribute('preserveAspectRatio', 'none');
                        img.dataset.id = st.id;
                        return img;
                    }

                    const x1 = st.x1 * W, y1 = st.y1 * H;
                    const x2 = st.x2 * W, y2 = st.y2 * H;
                    const rx = Math.min(x1, x2), ry = Math.min(y1, y2);
                    const rw = Math.abs(x2 - x1), rh = Math.abs(y2 - y1);

                    let fillAttr = 'none';
                    if (st.fillMode === 'white') fillAttr = 'rgba(255,255,255,0.9)';
                    else if (st.fillMode === 'tint') fillAttr = hexToRgba(st.color, 0.16);

                    if (st.type === 'rect' || st.type === 'roundrect') {
                        const el = document.createElementNS(SVG_NS, 'rect');
                        el.setAttribute('x', rx.toFixed(1));
                        el.setAttribute('y', ry.toFixed(1));
                        el.setAttribute('width', rw.toFixed(1));
                        el.setAttribute('height', rh.toFixed(1));
                        if (st.type === 'roundrect') {
                            el.setAttribute('rx', '10');
                            el.setAttribute('ry', '10');
                        }
                        el.setAttribute('fill', fillAttr);
                        el.setAttribute('stroke', st.color);
                        el.setAttribute('stroke-width', st.width);
                        el.dataset.id = st.id;
                        return el;
                    }

                    if (st.type === 'ellipse') {
                        const el = document.createElementNS(SVG_NS, 'ellipse');
                        el.setAttribute('cx', (rx + rw / 2).toFixed(1));
                        el.setAttribute('cy', (ry + rh / 2).toFixed(1));
                        el.setAttribute('rx', (rw / 2).toFixed(1));
                        el.setAttribute('ry', (rh / 2).toFixed(1));
                        el.setAttribute('fill', fillAttr);
                        el.setAttribute('stroke', st.color);
                        el.setAttribute('stroke-width', st.width);
                        el.dataset.id = st.id;
                        return el;
                    }

                    if (st.type === 'line') {
                        const el = document.createElementNS(SVG_NS, 'line');
                        el.setAttribute('x1', x1.toFixed(1));
                        el.setAttribute('y1', y1.toFixed(1));
                        el.setAttribute('x2', x2.toFixed(1));
                        el.setAttribute('y2', y2.toFixed(1));
                        el.setAttribute('stroke', st.color);
                        el.setAttribute('stroke-width', st.width);
                        el.setAttribute('stroke-linecap', 'round');
                        el.dataset.id = st.id;
                        return el;
                    }

                    if (st.type === 'arrow') {
                        const g = document.createElementNS(SVG_NS, 'g');
                        g.dataset.id = st.id;
                        const line = document.createElementNS(SVG_NS, 'line');
                        line.setAttribute('x1', x1.toFixed(1));
                        line.setAttribute('y1', y1.toFixed(1));
                        line.setAttribute('x2', x2.toFixed(1));
                        line.setAttribute('y2', y2.toFixed(1));
                        line.setAttribute('stroke', st.color);
                        line.setAttribute('stroke-width', st.width);
                        line.setAttribute('stroke-linecap', 'round');

                        const angle = Math.atan2(y2 - y1, x2 - x1);
                        const headLen = Math.max(10, st.width * 3.6);
                        const hx1 = x2 - headLen * Math.cos(angle - Math.PI / 6);
                        const hy1 = y2 - headLen * Math.sin(angle - Math.PI / 6);
                        const hx2 = x2 - headLen * Math.cos(angle + Math.PI / 6);
                        const hy2 = y2 - headLen * Math.sin(angle + Math.PI / 6);

                        const head = document.createElementNS(SVG_NS, 'polyline');
                        head.setAttribute('points', `${hx1.toFixed(1)},${hy1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${hx2.toFixed(1)},${hy2.toFixed(1)}`);
                        head.setAttribute('fill', 'none');
                        head.setAttribute('stroke', st.color);
                        head.setAttribute('stroke-width', st.width);
                        head.setAttribute('stroke-linecap', 'round');
                        head.setAttribute('stroke-linejoin', 'round');

                        g.appendChild(line);
                        g.appendChild(head);
                        return g;
                    }

                    if (st.type === 'callout') {
                        const tailW = Math.min(18, rw * 0.25);
                        const tailH = Math.min(16, rh * 0.28);
                        const bodyH = Math.max(10, rh - tailH);
                        const r = Math.min(10, rw * 0.2, bodyH * 0.25);
                        const d = [
                            `M ${(rx + r).toFixed(1)} ${ry.toFixed(1)}`,
                            `H ${(rx + rw - r).toFixed(1)}`,
                            `Q ${(rx + rw).toFixed(1)} ${ry.toFixed(1)} ${(rx + rw).toFixed(1)} ${(ry + r).toFixed(1)}`,
                            `V ${(ry + bodyH - r).toFixed(1)}`,
                            `Q ${(rx + rw).toFixed(1)} ${(ry + bodyH).toFixed(1)} ${(rx + rw - r).toFixed(1)} ${(ry + bodyH).toFixed(1)}`,
                            `H ${(rx + rw * 0.35 + tailW).toFixed(1)}`,
                            `L ${(rx + rw * 0.2).toFixed(1)} ${(ry + rh).toFixed(1)}`,
                            `L ${(rx + rw * 0.25).toFixed(1)} ${(ry + bodyH).toFixed(1)}`,
                            `H ${(rx + r).toFixed(1)}`,
                            `Q ${rx.toFixed(1)} ${(ry + bodyH).toFixed(1)} ${rx.toFixed(1)} ${(ry + bodyH - r).toFixed(1)}`,
                            `V ${(ry + r).toFixed(1)}`,
                            `Q ${rx.toFixed(1)} ${ry.toFixed(1)} ${(rx + r).toFixed(1)} ${ry.toFixed(1)} Z`
                        ].join(' ');
                        const el = document.createElementNS(SVG_NS, 'path');
                        el.setAttribute('d', d);
                        el.setAttribute('fill', fillAttr === 'none' ? 'rgba(255,255,255,0.88)' : fillAttr);
                        el.setAttribute('stroke', st.color);
                        el.setAttribute('stroke-width', st.width);
                        el.setAttribute('stroke-linejoin', 'round');
                        el.dataset.id = st.id;
                        return el;
                    }

                    return document.createElementNS(SVG_NS, 'g');
                }

                function renderPageSvg(pageKey) {
                    const entry = pageMap.get(pageKey);
                    if (!entry) return;
                    const { pageEl, svgEl } = entry;
                    const W = pageEl.clientWidth || 760;
                    const H = pageEl.clientHeight || 1000;
                    svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
                    svgEl.innerHTML = '';

                    const p = state.pages[pageKey];
                    if (p && p.strokes) {
                        p.strokes.forEach((st) => {
                            svgEl.appendChild(createSvgElementForStroke(st, W, H));
                        });
                    }

                    // Draw selection UI if selected on this page
                    if (selectedItem && selectedItem.pageKey === pageKey && selectedItem.kind === 'stroke') {
                        const st = findStroke(pageKey, selectedItem.id);
                        if (st) {
                            const b = getStrokeBounds(st);
                            const pad = 6;
                            const bx = b.minX * W - pad;
                            const by = b.minY * H - pad;
                            const bw = Math.max(12, (b.maxX - b.minX) * W + pad * 2);
                            const bh = Math.max(12, (b.maxY - b.minY) * H + pad * 2);

                            const uiG = document.createElementNS(SVG_NS, 'g');
                            uiG.setAttribute('class', 'pv-selection-ui');

                            const box = document.createElementNS(SVG_NS, 'rect');
                            box.setAttribute('x', bx);
                            box.setAttribute('y', by);
                            box.setAttribute('width', bw);
                            box.setAttribute('height', bh);
                            box.setAttribute('fill', 'rgba(37, 99, 235, 0.05)');
                            box.setAttribute('stroke', '#2563eb');
                            box.setAttribute('stroke-width', '1.5');
                            box.setAttribute('stroke-dasharray', '5 3');
                            uiG.appendChild(box);

                            const handles = [
                                { name: 'nw', cx: bx, cy: by },
                                { name: 'ne', cx: bx + bw, cy: by },
                                { name: 'sw', cx: bx, cy: by + bh },
                                { name: 'se', cx: bx + bw, cy: by + bh }
                            ];
                            handles.forEach((h) => {
                                const c = document.createElementNS(SVG_NS, 'circle');
                                c.setAttribute('cx', h.cx);
                                c.setAttribute('cy', h.cy);
                                c.setAttribute('r', '5');
                                c.setAttribute('fill', '#ffffff');
                                c.setAttribute('stroke', '#2563eb');
                                c.setAttribute('stroke-width', '2');
                                c.dataset.handle = h.name;
                                c.style.cursor = (h.name === 'nw' || h.name === 'se') ? 'nwse-resize' : 'nesw-resize';
                                uiG.appendChild(c);
                            });

                            // Delete badge on top-right
                            const delG = document.createElementNS(SVG_NS, 'g');
                            delG.dataset.action = 'delete-selected';
                            delG.style.cursor = 'pointer';
                            const delBg = document.createElementNS(SVG_NS, 'circle');
                            delBg.setAttribute('cx', bx + bw + 12);
                            delBg.setAttribute('cy', by);
                            delBg.setAttribute('r', '9');
                            delBg.setAttribute('fill', '#dc2626');
                            const delTxt = document.createElementNS(SVG_NS, 'text');
                            delTxt.setAttribute('x', bx + bw + 12);
                            delTxt.setAttribute('y', by + 3.5);
                            delTxt.setAttribute('text-anchor', 'middle');
                            delTxt.setAttribute('fill', '#ffffff');
                            delTxt.setAttribute('font-size', '12');
                            delTxt.setAttribute('font-family', 'Arial, sans-serif');
                            delTxt.textContent = '×';
                            delG.appendChild(delBg);
                            delG.appendChild(delTxt);
                            uiG.appendChild(delG);

                            svgEl.appendChild(uiG);
                        }
                    }
                }

                function renderAllSvgLayers() {
                    pageMap.forEach((_, key) => renderPageSvg(key));
                }

                /* ================= HIT TESTING & ERASER ================= */
                function hitTestStroke(pageKey, pt) {
                    const p = state.pages[pageKey];
                    if (!p || !p.strokes) return null;
                    const tol = 0.015;
                    for (let i = p.strokes.length - 1; i >= 0; i--) {
                        const st = p.strokes[i];
                        const b = getStrokeBounds(st);
                        if (pt.x < b.minX - tol || pt.x > b.maxX + tol || pt.y < b.minY - tol || pt.y > b.maxY + tol) {
                            continue;
                        }
                        if (st.type === 'pencil' || st.type === 'pen' || st.type === 'highlighter') {
                            const hitR = st.type === 'highlighter' ? 0.025 : 0.016;
                            for (let j = 0; j < st.points.length; j++) {
                                const dx = st.points[j].x - pt.x;
                                const dy = st.points[j].y - pt.y;
                                if (dx * dx + dy * dy <= hitR * hitR) return st;
                            }
                        } else {
                            return st;
                        }
                    }
                    return null;
                }

                function eraseAtPoint(pageKey, pageEl, pt, e) {
                    let changed = false;
                    const st = hitTestStroke(pageKey, pt);
                    if (st) {
                        const p = ensurePageData(pageKey);
                        p.strokes = p.strokes.filter((s) => s.id !== st.id);
                        changed = true;
                    }
                    // Also check text highlights underneath pointer!
                    const els = document.elementsFromPoint(e.clientX, e.clientY);
                    const hlEl = els.find((el) => el.classList && el.classList.contains('pv-text-hl'));
                    if (hlEl && hlEl.dataset.hlId) {
                        const p = ensurePageData(pageKey);
                        const before = p.textHighlights.length;
                        p.textHighlights = p.textHighlights.filter((h) => h.id !== hlEl.dataset.hlId);
                        if (p.textHighlights.length !== before) {
                            renderPageTextHighlights(pageKey);
                            changed = true;
                        }
                    }
                    if (changed) {
                        renderPageSvg(pageKey);
                    }
                    return changed;
                }

                /* ================= POINTER DRAWING EVENTS ================= */
                function attachPageDrawingEvents(pageKey, pageEl, svgEl) {
                    let mode = null; // 'draw' | 'shape' | 'erase' | 'move' | 'resize'
                    let activeStroke = null;
                    let previewEl = null;
                    let dragStart = null;
                    let origBounds = null;
                    let origStrokeSnapshot = null;
                    let resizeHandle = null;
                    let eraseHadChanges = false;

                    function safeCap(id) {
                        try { svgEl.setPointerCapture(id); } catch (_) {}
                    }
                    function safeRel(id) {
                        try { if (svgEl.hasPointerCapture(id)) svgEl.releasePointerCapture(id); } catch (_) {}
                    }

                    svgEl.addEventListener('pointerdown', (e) => {
                        if (currentTool === 'cursor' || e.button !== 0) return;

                        // Text box creation
                        if (currentTool === 'text') {
                            e.preventDefault();
                            const pt = getSvgPoint(svgEl, e);
                            createTextBoxAt(pageKey, pt.x, pt.y);
                            return;
                        }

                        // Sticky note creation
                        if (currentTool === 'note') {
                            e.preventDefault();
                            const pt = getSvgPoint(svgEl, e);
                            createStickyNoteAt(pageKey, pt.x, pt.y, e.clientX, e.clientY);
                            return;
                        }

                        // Signature stamp
                        if (currentTool === 'signature') {
                            e.preventDefault();
                            if (!pendingSigDataUrl) {
                                openSignatureModal();
                                return;
                            }
                            const pt = getSvgPoint(svgEl, e);
                            stampSignatureAt(pageKey, pt.x, pt.y, pendingSigDataUrl);
                            return;
                        }

                        // Select / Move / Resize
                        if (currentTool === 'select') {
                            e.preventDefault();
                            const target = e.target;
                            if (target.closest && target.closest('[data-action="delete-selected"]')) {
                                deleteSelected();
                                return;
                            }
                            if (target.dataset && target.dataset.handle && selectedItem && selectedItem.pageKey === pageKey) {
                                const st = findStroke(pageKey, selectedItem.id);
                                if (st) {
                                    mode = 'resize';
                                    resizeHandle = target.dataset.handle;
                                    dragStart = getSvgPoint(svgEl, e);
                                    origBounds = getStrokeBounds(st);
                                    origStrokeSnapshot = JSON.parse(JSON.stringify(st));
                                    pushUndo();
                                    safeCap(e.pointerId);
                                    return;
                                }
                            }

                            const pt = getSvgPoint(svgEl, e);
                            const hit = hitTestStroke(pageKey, pt);
                            if (hit) {
                                selectedItem = { pageKey, kind: 'stroke', id: hit.id };
                                renderAllSvgLayers();
                                mode = 'move';
                                dragStart = pt;
                                origStrokeSnapshot = JSON.parse(JSON.stringify(hit));
                                pushUndo();
                                safeCap(e.pointerId);
                            } else {
                                selectedItem = null;
                                renderAllSvgLayers();
                            }
                            return;
                        }

                        // Eraser
                        if (currentTool === 'eraser') {
                            e.preventDefault();
                            mode = 'erase';
                            eraseHadChanges = false;
                            pushUndo();
                            const pt = getSvgPoint(svgEl, e);
                            if (eraseAtPoint(pageKey, pageEl, pt, e)) eraseHadChanges = true;
                            safeCap(e.pointerId);
                            return;
                        }

                        // Freehand Pencil / Pen / Highlighter
                        if (currentTool === 'pencil' || currentTool === 'pen' || currentTool === 'highlighter') {
                            e.preventDefault();
                            mode = 'draw';
                            const pt = getSvgPoint(svgEl, e);
                            const cfg = toolSettings[currentTool];
                            activeStroke = {
                                id: uid(),
                                type: currentTool,
                                color: cfg.color,
                                width: cfg.width,
                                points: [pt]
                            };
                            const W = pageEl.clientWidth || 760;
                            const H = pageEl.clientHeight || 1000;
                            previewEl = createSvgElementForStroke(activeStroke, W, H);
                            svgEl.appendChild(previewEl);
                            safeCap(e.pointerId);
                            return;
                        }

                        // Shapes
                        if (currentTool === 'shape') {
                            e.preventDefault();
                            mode = 'shape';
                            const pt = getSvgPoint(svgEl, e);
                            const cfg = toolSettings.shape;
                            activeStroke = {
                                id: uid(),
                                type: currentShape,
                                color: cfg.color,
                                fillMode,
                                width: cfg.width,
                                x1: pt.x, y1: pt.y,
                                x2: pt.x, y2: pt.y
                            };
                            safeCap(e.pointerId);
                        }
                    });

                    svgEl.addEventListener('pointermove', (e) => {
                        if (!mode) return;
                        const pt = getSvgPoint(svgEl, e);
                        const W = pageEl.clientWidth || 760;
                        const H = pageEl.clientHeight || 1000;

                        if (mode === 'draw' && activeStroke && previewEl) {
                            const prevPt = activeStroke.points[activeStroke.points.length - 1];
                            const dist = Math.hypot((pt.x - prevPt.x) * W, (pt.y - prevPt.y) * H);
                            if (dist >= 1.5) {
                                activeStroke.points.push(pt);
                                previewEl.setAttribute('d', buildSmoothPath(activeStroke.points, W, H));
                            }
                        } else if (mode === 'shape' && activeStroke) {
                            let nx = pt.x, ny = pt.y;
                            if (e.shiftKey) {
                                const dx = (nx - activeStroke.x1) * W;
                                const dy = (ny - activeStroke.y1) * H;
                                if (activeStroke.type === 'line' || activeStroke.type === 'arrow') {
                                    const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
                                    const len = Math.hypot(dx, dy);
                                    nx = activeStroke.x1 + (Math.cos(ang) * len) / W;
                                    ny = activeStroke.y1 + (Math.sin(ang) * len) / H;
                                } else {
                                    const side = Math.max(Math.abs(dx), Math.abs(dy));
                                    nx = activeStroke.x1 + (Math.sign(dx || 1) * side) / W;
                                    ny = activeStroke.y1 + (Math.sign(dy || 1) * side) / H;
                                }
                            }
                            activeStroke.x2 = nx;
                            activeStroke.y2 = ny;
                            if (previewEl) previewEl.remove();
                            previewEl = createSvgElementForStroke(activeStroke, W, H);
                            svgEl.appendChild(previewEl);
                        } else if (mode === 'erase') {
                            if (eraseAtPoint(pageKey, pageEl, pt, e)) eraseHadChanges = true;
                        } else if (mode === 'move' && selectedItem && origStrokeSnapshot) {
                            const st = findStroke(pageKey, selectedItem.id);
                            if (!st) return;
                            const dx = pt.x - dragStart.x;
                            const dy = pt.y - dragStart.y;
                            if (st.points) {
                                st.points = origStrokeSnapshot.points.map((p0) => ({ x: p0.x + dx, y: p0.y + dy }));
                            } else if (st.type === 'signature') {
                                st.x = origStrokeSnapshot.x + dx;
                                st.y = origStrokeSnapshot.y + dy;
                            } else {
                                st.x1 = origStrokeSnapshot.x1 + dx;
                                st.y1 = origStrokeSnapshot.y1 + dy;
                                st.x2 = origStrokeSnapshot.x2 + dx;
                                st.y2 = origStrokeSnapshot.y2 + dy;
                            }
                            renderPageSvg(pageKey);
                        } else if (mode === 'resize' && selectedItem && origStrokeSnapshot && origBounds) {
                            const st = findStroke(pageKey, selectedItem.id);
                            if (!st) return;
                            const nb = { ...origBounds };
                            if (resizeHandle.includes('w')) nb.minX = Math.min(origBounds.maxX - 0.02, pt.x);
                            if (resizeHandle.includes('e')) nb.maxX = Math.max(origBounds.minX + 0.02, pt.x);
                            if (resizeHandle.includes('n')) nb.minY = Math.min(origBounds.maxY - 0.015, pt.y);
                            if (resizeHandle.includes('s')) nb.maxY = Math.max(origBounds.minY + 0.015, pt.y);

                            const ow = Math.max(0.01, origBounds.maxX - origBounds.minX);
                            const oh = Math.max(0.01, origBounds.maxY - origBounds.minY);
                            const nw = nb.maxX - nb.minX;
                            const nh = nb.maxY - nb.minY;

                            if (st.points) {
                                st.points = origStrokeSnapshot.points.map((p0) => ({
                                    x: nb.minX + ((p0.x - origBounds.minX) / ow) * nw,
                                    y: nb.minY + ((p0.y - origBounds.minY) / oh) * nh
                                }));
                            } else if (st.type === 'signature') {
                                st.x = nb.minX;
                                st.y = nb.minY;
                                st.w = nw;
                                st.h = nh;
                            } else {
                                st.x1 = nb.minX + ((origStrokeSnapshot.x1 - origBounds.minX) / ow) * nw;
                                st.y1 = nb.minY + ((origStrokeSnapshot.y1 - origBounds.minY) / oh) * nh;
                                st.x2 = nb.minX + ((origStrokeSnapshot.x2 - origBounds.minX) / ow) * nw;
                                st.y2 = nb.minY + ((origStrokeSnapshot.y2 - origBounds.minY) / oh) * nh;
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
                            const dist = Math.hypot(activeStroke.x2 - activeStroke.x1, activeStroke.y2 - activeStroke.y1);
                            if (dist > 0.008) {
                                pushUndo();
                                ensurePageData(pageKey).strokes.push(activeStroke);
                                saveState();
                            }
                            renderPageSvg(pageKey);
                        } else if (mode === 'erase') {
                            if (!eraseHadChanges) {
                                undoStack.pop();
                                updateUndoRedoUI();
                            } else {
                                saveState();
                            }
                        } else if (mode === 'move' || mode === 'resize') {
                            saveState();
                        }

                        mode = null;
                        activeStroke = null;
                        previewEl = null;
                        dragStart = null;
                        origBounds = null;
                        origStrokeSnapshot = null;
                        resizeHandle = null;
                    }

                    svgEl.addEventListener('pointerup', finishPointer);
                    svgEl.addEventListener('pointercancel', finishPointer);
                }

                /* ================= TEXT BOXES & STICKY NOTES ================= */
                function createTextBoxAt(pageKey, nx, ny) {
                    pushUndo();
                    const cfg = toolSettings.text;
                    const tb = {
                        id: uid(),
                        x: Math.min(0.85, nx),
                        y: Math.min(0.92, ny),
                        text: 'Type note...',
                        color: cfg.color,
                        fontSize: 14,
                        bg: 'rgba(255,255,255,0.88)'
                    };
                    ensurePageData(pageKey).textBoxes.push(tb);
                    renderPageDomItems(pageKey);
                    saveState();

                    const el = pageMap.get(pageKey)?.domEl.querySelector(`[data-tb-id="${tb.id}"]`);
                    if (el) {
                        el.classList.add('editing');
                        el.focus();
                        document.execCommand('selectAll', false, null);
                    }
                }

                function createStickyNoteAt(pageKey, nx, ny, clientX, clientY, initialText = '') {
                    pushUndo();
                    const note = {
                        id: uid(),
                        x: Math.max(0.03, Math.min(0.97, nx)),
                        y: Math.max(0.03, Math.min(0.97, ny)),
                        text: initialText,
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
                    const entry = pageMap.get(pageKey);
                    if (!entry) return;
                    const { domEl } = entry;
                    domEl.innerHTML = '';
                    const p = state.pages[pageKey];
                    if (!p) return;

                    // Text boxes
                    (p.textBoxes || []).forEach((tb) => {
                        const div = document.createElement('div');
                        div.className = 'pv-textbox';
                        if (selectedItem && selectedItem.kind === 'textbox' && selectedItem.id === tb.id) {
                            div.classList.add('selected');
                        }
                        div.dataset.tbId = tb.id;
                        div.contentEditable = 'true';
                        div.textContent = tb.text;
                        div.style.left = (tb.x * 100) + '%';
                        div.style.top = (tb.y * 100) + '%';
                        div.style.color = tb.color || '#0d47a1';
                        div.style.fontSize = (tb.fontSize || 14) + 'px';
                        div.style.background = tb.bg || 'rgba(255,255,255,0.88)';
                        div.style.border = '1px solid rgba(13, 71, 161, 0.28)';

                        div.addEventListener('pointerdown', (e) => {
                            e.stopPropagation();
                            if (currentTool === 'eraser') {
                                e.preventDefault();
                                pushUndo();
                                p.textBoxes = p.textBoxes.filter((t) => t.id !== tb.id);
                                renderPageDomItems(pageKey);
                                saveState();
                                return;
                            }
                            selectedItem = { pageKey, kind: 'textbox', id: tb.id };
                            if (document.activeElement === div && div.classList.contains('editing')) return;
                            activeTextBoxDrag = {
                                pageKey,
                                tb,
                                div,
                                domEl,
                                startX: e.clientX,
                                startY: e.clientY,
                                origX: tb.x,
                                origY: tb.y,
                                moved: false
                            };
                        });

                        div.addEventListener('dblclick', (e) => {
                            e.stopPropagation();
                            div.classList.add('editing');
                            div.focus();
                        });

                        div.addEventListener('blur', () => {
                            div.classList.remove('editing');
                            const newText = div.textContent.trim();
                            if (!newText) {
                                p.textBoxes = p.textBoxes.filter((t) => t.id !== tb.id);
                                renderPageDomItems(pageKey);
                            } else if (newText !== tb.text) {
                                pushUndo();
                                tb.text = newText;
                            }
                            saveState();
                        });

                        domEl.appendChild(div);
                    });

                    // Sticky Note Pins
                    (p.notes || []).forEach((note) => {
                        const pin = document.createElement('div');
                        pin.className = 'pv-note-pin';
                        pin.style.left = (note.x * 100) + '%';
                        pin.style.top = (note.y * 100) + '%';
                        pin.style.background = note.color || '#fef08a';
                        pin.style.borderColor = note.borderColor || '#eab308';
                        pin.title = note.text ? note.text.slice(0, 80) : 'Sticky Note (click to edit)';
                        pin.innerHTML = '&#128221;';
                        pin.addEventListener('click', (e) => {
                            e.stopPropagation();
                            if (currentTool === 'eraser') {
                                pushUndo();
                                p.notes = p.notes.filter((n) => n.id !== note.id);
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
                    const p = ensurePageData(pageKey);
                    const note = p.notes.find((n) => n.id === id);
                    if (!note) return;
                    activeNoteRef = { pageKey, id };
                    const editor = document.getElementById('pvNoteEditor');
                    const ta = document.getElementById('pvNoteTextarea');
                    document.getElementById('pvNoteTitle').textContent = `Sticky Note (${pageKey === 'index' ? 'Index' : 'Page ' + pageKey})`;
                    editor.style.background = note.color || '#fef08a';
                    editor.style.borderColor = note.borderColor || '#eab308';
                    ta.value = note.text || '';

                    const left = Math.min(window.innerWidth - 280, Math.max(12, (cx || 200) - 40));
                    const top = Math.min(window.innerHeight - 210, Math.max(60, (cy || 200) + 12));
                    editor.style.left = left + 'px';
                    editor.style.top = top + 'px';
                    editor.classList.add('open');
                    setTimeout(() => ta.focus(), 20);
                }

                function closeNoteEditor() {
                    document.getElementById('pvNoteEditor').classList.remove('open');
                    activeNoteRef = null;
                }

                function recolorActiveNote(bg, border) {
                    if (!activeNoteRef) return;
                    const note = ensurePageData(activeNoteRef.pageKey).notes.find((n) => n.id === activeNoteRef.id);
                    if (!note) return;
                    note.color = bg;
                    note.borderColor = border;
                    const editor = document.getElementById('pvNoteEditor');
                    editor.style.background = bg;
                    editor.style.borderColor = border;
                    renderPageDomItems(activeNoteRef.pageKey);
                    saveState();
                }

                function deleteActiveNote() {
                    if (!activeNoteRef) return;
                    pushUndo();
                    const p = ensurePageData(activeNoteRef.pageKey);
                    p.notes = p.notes.filter((n) => n.id !== activeNoteRef.id);
                    renderPageDomItems(activeNoteRef.pageKey);
                    closeNoteEditor();
                    saveState();
                }

                /* ================= TEXT SELECTION HIGHLIGHTING ================= */
                function getBookTextNodes(pageEl) {
                    const nodes = [];
                    const walker = document.createTreeWalker(pageEl, NodeFilter.SHOW_TEXT, {
                        acceptNode(node) {
                            if (!node.nodeValue) return NodeFilter.FILTER_REJECT;
                            const parent = node.parentElement;
                            if (!parent) return NodeFilter.FILTER_REJECT;
                            if (parent.closest('[data-pv-skip="1"]') || parent.closest('.pv-bookmark-ribbon')) {
                                return NodeFilter.FILTER_REJECT;
                            }
                            return NodeFilter.FILTER_ACCEPT;
                        }
                    });
                    let n;
                    while ((n = walker.nextNode())) nodes.push(n);
                    return nodes;
                }

                function rangeToPageOffsets(pageEl, range) {
                    const nodes = getBookTextNodes(pageEl);
                    let total = 0, start = -1, end = -1;
                    for (const node of nodes) {
                        const len = node.nodeValue.length;
                        if (node === range.startContainer) start = total + range.startOffset;
                        if (node === range.endContainer) end = total + range.endOffset;
                        total += len;
                    }
                    if (start < 0 || end < 0 || end <= start) return null;
                    return { start, end };
                }

                function unwrapAllTextHighlights(pageEl) {
                    pageEl.querySelectorAll('span.pv-text-hl').forEach((sp) => {
                        const parent = sp.parentNode;
                        while (sp.firstChild) parent.insertBefore(sp.firstChild, sp);
                        parent.removeChild(sp);
                        parent.normalize();
                    });
                }

                function applyTextHighlightSpan(pageEl, hl) {
                    const nodes = getBookTextNodes(pageEl);
                    let cursor = 0;
                    const targets = [];
                    for (const node of nodes) {
                        const len = node.nodeValue.length;
                        const nodeStart = cursor;
                        const nodeEnd = cursor + len;
                        cursor = nodeEnd;
                        if (nodeEnd <= hl.start || nodeStart >= hl.end) continue;
                        targets.push({
                            node,
                            localStart: Math.max(0, hl.start - nodeStart),
                            localEnd: Math.min(len, hl.end - nodeStart)
                        });
                    }
                    for (const t of targets) {
                        let targetNode = t.node;
                        if (t.localEnd < targetNode.nodeValue.length) {
                            targetNode.splitText(t.localEnd);
                        }
                        if (t.localStart > 0) {
                            targetNode = targetNode.splitText(t.localStart);
                        }
                        const span = document.createElement('span');
                        span.className = 'pv-text-hl';
                        if (hl.mode === 'underline') {
                            span.classList.add('hl-underline');
                            span.style.borderBottomColor = hl.color;
                        } else if (hl.mode === 'strike') {
                            span.classList.add('hl-strike');
                            span.style.textDecorationColor = hl.color;
                        } else {
                            span.style.backgroundColor = hl.color;
                        }
                        span.dataset.hlId = hl.id;
                        span.title = 'Right-click or use Eraser to remove highlight';
                        span.addEventListener('contextmenu', (ev) => {
                            ev.preventDefault();
                            const pageKey = pageEl.id.replace('page-', '');
                            pushUndo();
                            const p = ensurePageData(pageKey);
                            p.textHighlights = p.textHighlights.filter((x) => x.id !== hl.id);
                            renderPageTextHighlights(pageKey);
                            saveState();
                        });
                        targetNode.parentNode.insertBefore(span, targetNode);
                        span.appendChild(targetNode);
                    }
                }

                function renderPageTextHighlights(pageKey) {
                    const entry = pageMap.get(pageKey);
                    if (!entry) return;
                    unwrapAllTextHighlights(entry.pageEl);
                    const p = state.pages[pageKey];
                    if (!p || !p.textHighlights) return;
                    // Apply sequentially
                    p.textHighlights.forEach((hl) => applyTextHighlightSpan(entry.pageEl, hl));
                }

                function showSelectionPopover(range) {
                    const rect = range.getBoundingClientRect();
                    if (!rect || (rect.width === 0 && rect.height === 0)) return;
                    savedSelectionRange = range.cloneRange();
                    const pop = document.getElementById('pvSelPopover');
                    pop.classList.add('open');
                    const popW = pop.offsetWidth || 320;
                    const left = Math.min(window.innerWidth - popW - 10, Math.max(10, rect.left + rect.width / 2 - popW / 2));
                    const top = Math.max(64, rect.top - 44);
                    pop.style.left = left + 'px';
                    pop.style.top = top + 'px';
                }

                function hideSelectionPopover() {
                    document.getElementById('pvSelPopover').classList.remove('open');
                    savedSelectionRange = null;
                }

                function highlightSelection(color, mode) {
                    if (!savedSelectionRange) return;
                    const ancestor = savedSelectionRange.commonAncestorContainer;
                    const el = ancestor.nodeType === 1 ? ancestor : ancestor.parentElement;
                    const pageEl = el && el.closest ? el.closest('.book-page') : null;
                    if (!pageEl) return;

                    const pageKey = pageEl.id.replace('page-', '');
                    const offsets = rangeToPageOffsets(pageEl, savedSelectionRange);
                    if (!offsets) return;

                    pushUndo();
                    const snippet = savedSelectionRange.toString().trim().slice(0, 140);
                    ensurePageData(pageKey).textHighlights.push({
                        id: uid(),
                        start: offsets.start,
                        end: offsets.end,
                        color,
                        mode,
                        snippet
                    });
                    renderPageTextHighlights(pageKey);
                    window.getSelection().removeAllRanges();
                    hideSelectionPopover();
                    saveState();
                }

                function addNoteForSelection() {
                    if (!savedSelectionRange) return;
                    const rect = savedSelectionRange.getBoundingClientRect();
                    const ancestor = savedSelectionRange.commonAncestorContainer;
                    const el = ancestor.nodeType === 1 ? ancestor : ancestor.parentElement;
                    const pageEl = el && el.closest ? el.closest('.book-page') : null;
                    if (!pageEl) return;

                    const pageKey = pageEl.id.replace('page-', '');
                    const entry = pageMap.get(pageKey);
                    const svgRect = entry.svgEl.getBoundingClientRect();
                    const nx = (rect.right - svgRect.left) / (svgRect.width || 1);
                    const ny = (rect.top - svgRect.top) / (svgRect.height || 1);
                    const quote = savedSelectionRange.toString().trim().slice(0, 120);
                    window.getSelection().removeAllRanges();
                    hideSelectionPopover();
                    createStickyNoteAt(pageKey, nx, ny, rect.right, rect.top, quote ? `"${quote}"\n\n` : '');
                }

                function copySelection() {
                    if (!savedSelectionRange) return;
                    const text = savedSelectionRange.toString();
                    if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
                    hideSelectionPopover();
                }

                /* ================= MAGNIFIER GLASS (LOUPE) ================= */
                function toggleMagnifier(force) {
                    magActive = typeof force === 'boolean' ? force : !magActive;
                    const lens = document.getElementById('pvMagnifierLens');
                    const hud = document.getElementById('pvMagHud');
                    lens.classList.toggle('active', magActive);
                    hud.classList.toggle('open', magActive);
                    document.querySelectorAll('.pv-magnifier-btn').forEach((b) => b.classList.toggle('active', magActive));
                    if (magActive) {
                        magDirty = true;
                        updateMagnifierPosition(lastPointer.x, lastPointer.y);
                    }
                }

                function setMagPower(p) {
                    magPower = p;
                    document.getElementById('pvMagnifierBadge').textContent = p.toFixed(1) + 'x';
                    document.querySelectorAll('#pvMagHud button').forEach((b) => {
                        if (b.textContent.endsWith('x')) {
                            b.classList.toggle('active', parseFloat(b.textContent) === p);
                        }
                    });
                    updateMagnifierPosition(lastPointer.x, lastPointer.y);
                    schedulePrefSave();
                }

                function setMagSize(sz) {
                    magSize = sz;
                    const lens = document.getElementById('pvMagnifierLens');
                    lens.style.width = sz + 'px';
                    lens.style.height = sz + 'px';
                    updateMagnifierPosition(lastPointer.x, lastPointer.y);
                    schedulePrefSave();
                }

                function updateMagnifierPosition(clientX, clientY) {
                    lastPointer = { x: clientX, y: clientY };
                    if (!magActive) return;

                    const lens = document.getElementById('pvMagnifierLens');
                    const stage = document.getElementById('pvMagnifierStage');
                    lens.style.left = (clientX - magSize / 2) + 'px';
                    lens.style.top = (clientY - magSize / 2) + 'px';

                    // Find which page is under cursor
                    let targetKey = activePageKey;
                    let targetPage = null;
                    pageMap.forEach(({ pageEl, slotEl }, key) => {
                        if (slotEl.classList.contains('pv-hidden-page')) return;
                        const r = pageEl.getBoundingClientRect();
                        if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
                            targetKey = key;
                            targetPage = pageEl;
                        }
                    });

                    if (!targetPage) {
                        targetPage = pageMap.get(targetKey)?.pageEl;
                    }
                    if (!targetPage) return;

                    if (magDirty || magClonedPageKey !== targetKey) {
                        const clone = targetPage.cloneNode(true);
                        clone.removeAttribute('id');
                        clone.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
                        clone.style.transform = 'none';
                        clone.style.margin = '0';
                        clone.style.width = targetPage.offsetWidth + 'px';
                        clone.style.boxShadow = 'none';
                        stage.innerHTML = '';
                        stage.appendChild(clone);
                        magClonedPageKey = targetKey;
                        magDirty = false;
                    }

                    const pageRect = targetPage.getBoundingClientRect();
                    const px = (clientX - pageRect.left) / currentZoom;
                    const py = (clientY - pageRect.top) / currentZoom;
                    const totalZoom = currentZoom * magPower;
                    const tx = magSize / 2 - px * totalZoom;
                    const ty = magSize / 2 - py * totalZoom;
                    stage.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${totalZoom})`;
                }

                /* ================= SIGNATURE STUDIO ================= */
                let sigInkColor = '#111111';
                let sigTab = 'draw';
                let sigPadReady = false;

                function initSigPad() {
                    if (sigPadReady) return;
                    sigPadReady = true;
                    const canvas = document.getElementById('pvSigCanvas');
                    const ctx = canvas.getContext('2d');
                    let drawing = false;
                    let lx = 0, ly = 0;

                    function pos(e) {
                        const r = canvas.getBoundingClientRect();
                        return {
                            x: ((e.clientX - r.left) / r.width) * canvas.width,
                            y: ((e.clientY - r.top) / r.height) * canvas.height
                        };
                    }

                    canvas.addEventListener('pointerdown', (e) => {
                        drawing = true;
                        const p = pos(e);
                        lx = p.x; ly = p.y;
                        ctx.beginPath();
                        ctx.arc(lx, ly, 1.5, 0, Math.PI * 2);
                        ctx.fillStyle = sigInkColor;
                        ctx.fill();
                        canvas.setPointerCapture(e.pointerId);
                    });

                    canvas.addEventListener('pointermove', (e) => {
                        if (!drawing) return;
                        const p = pos(e);
                        ctx.beginPath();
                        ctx.moveTo(lx, ly);
                        ctx.lineTo(p.x, p.y);
                        ctx.strokeStyle = sigInkColor;
                        ctx.lineWidth = 3;
                        ctx.lineCap = 'round';
                        ctx.lineJoin = 'round';
                        ctx.stroke();
                        lx = p.x; ly = p.y;
                    });

                    canvas.addEventListener('pointerup', (e) => {
                        drawing = false;
                        if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
                    });

                    document.getElementById('pvSigTypeInput').addEventListener('input', (e) => {
                        const prev = document.getElementById('pvSigTypePreview');
                        prev.textContent = e.target.value.trim() || 'Your Signature';
                    });
                }

                function openSignatureModal() {
                    initSigPad();
                    renderSavedSignatures();
                    document.getElementById('pvSigModal').classList.add('open');
                }

                function closeSignatureModal() {
                    document.getElementById('pvSigModal').classList.remove('open');
                }

                function setSigTab(tab) {
                    sigTab = tab;
                    document.getElementById('sigTabDraw').classList.toggle('active', tab === 'draw');
                    document.getElementById('sigTabType').classList.toggle('active', tab === 'type');
                    document.getElementById('sigDrawWrap').style.display = tab === 'draw' ? 'block' : 'none';
                    document.getElementById('sigTypeWrap').style.display = tab === 'type' ? 'block' : 'none';
                }

                function setSigColor(col, btn) {
                    sigInkColor = col;
                    btn.parentElement.querySelectorAll('.pv-color-swatch').forEach((s) => s.classList.remove('active'));
                    btn.classList.add('active');
                    document.getElementById('pvSigTypePreview').style.color = col;
                }

                function clearSigPad() {
                    const canvas = document.getElementById('pvSigCanvas');
                    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
                }

                function saveAndPlaceSignature() {
                    let dataUrl = '';
                    if (sigTab === 'draw') {
                        dataUrl = document.getElementById('pvSigCanvas').toDataURL('image/png');
                    } else {
                        const txt = document.getElementById('pvSigTypeInput').value.trim() || 'Signature';
                        const c = document.createElement('canvas');
                        c.width = 440; c.height = 140;
                        const ctx = c.getContext('2d');
                        ctx.fillStyle = sigInkColor;
                        ctx.font = '56px "Brush Script MT", "Segoe Script", cursive';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillText(txt, c.width / 2, c.height / 2);
                        dataUrl = c.toDataURL('image/png');
                    }
                    if (!state.signatures.includes(dataUrl)) {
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
                    const st = {
                        id: uid(),
                        type: 'signature',
                        dataUrl,
                        x: Math.max(0.02, Math.min(0.75, nx - 0.11)),
                        y: Math.max(0.02, Math.min(0.90, ny - 0.04)),
                        w: 0.22,
                        h: 0.08
                    };
                    ensurePageData(pageKey).strokes.push(st);
                    selectedItem = { pageKey, kind: 'stroke', id: st.id };
                    setTool('select');
                    saveState();
                }

                function renderSavedSignatures() {
                    const list = document.getElementById('pvSigSavedList');
                    list.innerHTML = '';
                    if (!state.signatures.length) {
                        list.innerHTML = '<span style="font-size:12px; color:#64748b;">No saved signatures yet. Draw or type one above!</span>';
                        return;
                    }
                    state.signatures.forEach((url, idx) => {
                        const chip = document.createElement('div');
                        chip.className = 'pv-sig-chip';
                        const img = document.createElement('img');
                        img.src = url;
                        const del = document.createElement('button');
                        del.type = 'button';
                        del.className = 'pv-btn';
                        del.style.height = '20px';
                        del.style.minWidth = '20px';
                        del.style.padding = '0 4px';
                        del.textContent = '×';
                        del.title = 'Remove Signature';
                        del.addEventListener('click', (e) => {
                            e.stopPropagation();
                            state.signatures.splice(idx, 1);
                            saveState();
                            renderSavedSignatures();
                        });
                        chip.appendChild(img);
                        chip.appendChild(del);
                        chip.addEventListener('click', () => {
                            pendingSigDataUrl = url;
                            closeSignatureModal();
                            setTool('signature');
                        });
                        list.appendChild(chip);
                    });
                }

                /* ================= SIDEBAR (THUMBNAILS, TOC, NOTES) ================= */
                function toggleSidebar(force) {
                    sidebarOpen = typeof force === 'boolean' ? force : !sidebarOpen;
                    document.getElementById('pvSidebar').classList.toggle('open', sidebarOpen);
                    document.querySelectorAll('.pv-sidebar-btn').forEach((b) => b.classList.toggle('active', sidebarOpen));
                    document.body.classList.toggle('pv-sidebar-open', sidebarOpen);
                    if (sidebarOpen) renderSidebarContent();
                    schedulePrefSave();
                }

                function setSidebarTab(tab) {
                    sidebarTab = tab;
                    document.querySelectorAll('.pv-sidebar-tab').forEach((t) => {
                        t.classList.toggle('active', t.dataset.tab === tab);
                    });
                    renderSidebarContent();
                    schedulePrefSave();
                }

                function countPageAnnotations(pageKey) {
                    const p = state.pages[pageKey];
                    if (!p) return 0;
                    return (p.strokes?.length || 0) + (p.textBoxes?.length || 0) + (p.notes?.length || 0) + (p.textHighlights?.length || 0);
                }

                function updateThumbBadges() {
                    document.querySelectorAll('.pv-thumb-card').forEach((card) => {
                        const k = card.dataset.pageKey;
                        const badge = card.querySelector('.pv-thumb-badge');
                        const count = countPageAnnotations(k);
                        if (badge) {
                            badge.style.display = count ? 'inline-block' : 'none';
                            badge.textContent = count;
                        }
                        const bm = card.querySelector('.pv-thumb-bm');
                        if (bm) bm.style.display = state.bookmarks.includes(k) ? 'inline' : 'none';
                    });
                }

                function renderSidebarContent() {
                    const body = document.getElementById('pvSidebarBody');
                    if (!body) return;
                    body.innerHTML = '';

                    if (sidebarTab === 'thumbs') {
                        PAGE_ORDER.forEach((key) => {
                            const entry = pageMap.get(key);
                            if (!entry) return;
                            const card = document.createElement('div');
                            card.className = 'pv-thumb-card' + (key === activePageKey ? ' active' : '');
                            card.dataset.pageKey = key;

                            const frame = document.createElement('div');
                            frame.className = 'pv-thumb-frame';
                            const clone = entry.pageEl.cloneNode(true);
                            clone.removeAttribute('id');
                            clone.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
                            clone.classList.add('pv-thumb-clone');
                            const baseW = entry.pageEl.offsetWidth || 760;
                            const scale = 148 / baseW;
                            clone.style.width = baseW + 'px';
                            clone.style.transform = `scale(${scale})`;
                            clone.style.boxShadow = 'none';
                            clone.style.margin = '0';
                            frame.appendChild(clone);

                            const meta = document.createElement('div');
                            meta.className = 'pv-thumb-meta';
                            const count = countPageAnnotations(key);
                            const isBm = state.bookmarks.includes(key);
                            meta.innerHTML = `<span>${key === 'index' ? 'Index' : 'Page ' + key}</span>
                                <span class="pv-thumb-bm" style="display:${isBm ? 'inline' : 'none'}; color:#dc2626;">&#128278;</span>
                                <span class="pv-thumb-badge" style="display:${count ? 'inline-block' : 'none'};">${count}</span>`;

                            card.appendChild(frame);
                            card.appendChild(meta);
                            card.addEventListener('click', () => navigateToPage(key));
                            body.appendChild(card);
                        });
                    } else if (sidebarTab === 'toc') {
                        const tocItems = document.querySelectorAll('#page-index .index-link');
                        tocItems.forEach((a) => {
                            const isSub = a.closest('.index-item')?.classList.contains('sub') || a.closest('.index-item')?.classList.contains('sub-2');
                            const link = document.createElement('a');
                            link.className = 'pv-toc-link' + (isSub ? ' sub' : '');
                            const title = a.querySelector('span:first-child')?.textContent || a.textContent;
                            const pg = a.querySelector('.index-page-num')?.textContent || '';
                            link.innerHTML = `<span>${title}</span><span style="font-size:10.5px; color:#0d47a1; white-space:nowrap;">${pg}</span>`;
                            link.addEventListener('click', (e) => {
                                e.preventDefault();
                                const href = a.getAttribute('href');
                                const target = (href && href.startsWith('#')) ? document.getElementById(decodeURIComponent(href.slice(1))) : null;
                                if (target) {
                                    const pageEl = target.closest('.book-page');
                                    if (pageEl) {
                                        const k = pageEl.id.replace('page-', '');
                                        if (viewMode === 'single') navigateToPage(k);
                                    }
                                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                }
                            });
                            body.appendChild(link);
                        });
                    } else if (sidebarTab === 'notes') {
                        let any = false;

                        if (state.bookmarks.length) {
                            any = true;
                            const h = document.createElement('div');
                            h.style.cssText = 'font-size:11px; font-weight:700; color:#64748b; text-transform:uppercase; margin-bottom:6px;';
                            h.textContent = 'Bookmarks';
                            body.appendChild(h);
                            state.bookmarks.forEach((key) => {
                                const item = document.createElement('div');
                                item.className = 'pv-inspector-item';
                                item.style.borderLeftColor = '#dc2626';
                                item.innerHTML = `<div class="pv-inspector-head"><span>&#128278; ${key === 'index' ? 'Index Page' : 'Page ' + key}</span></div>`;
                                item.addEventListener('click', () => navigateToPage(key));
                                body.appendChild(item);
                            });
                        }

                        PAGE_ORDER.forEach((key) => {
                            const p = state.pages[key];
                            if (!p) return;
                            (p.notes || []).forEach((n) => {
                                any = true;
                                const item = document.createElement('div');
                                item.className = 'pv-inspector-item';
                                item.style.borderLeftColor = n.borderColor || '#eab308';
                                item.innerHTML = `<div class="pv-inspector-head"><span>&#128221; Sticky Note • ${key === 'index' ? 'Index' : 'Page ' + key}</span></div>
                                    <div class="pv-inspector-snippet">${escapeHtml(n.text || '(Empty note)')}</div>`;
                                item.addEventListener('click', () => {
                                    navigateToPage(key);
                                    setTimeout(() => openNoteEditor(key, n.id, 300, 180), 250);
                                });
                                body.appendChild(item);
                            });
                            (p.textHighlights || []).forEach((hl) => {
                                any = true;
                                const item = document.createElement('div');
                                item.className = 'pv-inspector-item';
                                item.style.borderLeftColor = hl.color;
                                item.innerHTML = `<div class="pv-inspector-head"><span>${hl.mode === 'underline' ? 'Underline' : hl.mode === 'strike' ? 'Strikethrough' : 'Highlight'} • ${key === 'index' ? 'Index' : 'Page ' + key}</span></div>
                                    <div class="pv-inspector-snippet">${escapeHtml(hl.snippet || 'Marked passage')}</div>`;
                                item.addEventListener('click', () => navigateToPage(key));
                                body.appendChild(item);
                            });
                            (p.textBoxes || []).forEach((tb) => {
                                any = true;
                                const item = document.createElement('div');
                                item.className = 'pv-inspector-item';
                                item.style.borderLeftColor = tb.color || '#0d47a1';
                                item.innerHTML = `<div class="pv-inspector-head"><span>Text Box • ${key === 'index' ? 'Index' : 'Page ' + key}</span></div>
                                    <div class="pv-inspector-snippet">${escapeHtml(tb.text)}</div>`;
                                item.addEventListener('click', () => navigateToPage(key));
                                body.appendChild(item);
                            });
                        });

                        if (!any) {
                            body.innerHTML = '<div style="font-size:12.5px; color:#64748b; line-height:1.5; padding:8px;">No bookmarks, highlights, or sticky notes yet.<br><br>Select any text to highlight it, or click <strong>Note</strong> / <strong>Bookmark</strong> in the toolbar!</div>';
                        }
                    }
                }

                /* ================= SEARCH / FIND ================= */
                function toggleSearch(force) {
                    const bar = document.getElementById('pvSearchBar');
                    const open = typeof force === 'boolean' ? force : !bar.classList.contains('open');
                    bar.classList.toggle('open', open);
                    document.querySelectorAll('.pv-search-btn').forEach((b) => b.classList.toggle('active', open));
                    if (open) {
                        if (navState.collapsed) {
                            navState.collapsed = false;
                            applyNavLayoutUI();
                        }
                        const inp = document.getElementById('pvSearchInput');
                        inp.focus();
                        inp.select();
                    } else {
                        clearSearchHits();
                    }
                }

                function clearSearchHits() {
                    document.querySelectorAll('mark.pv-search-hit').forEach((m) => {
                        const p = m.parentNode;
                        while (m.firstChild) p.insertBefore(m.firstChild, m);
                        p.removeChild(m);
                        p.normalize();
                    });
                    searchHits = [];
                    searchIdx = -1;
                    const cnt = document.getElementById('pvSearchCount');
                    if (cnt) cnt.textContent = '0 / 0';
                }

                function runSearch(query) {
                    clearSearchHits();
                    const q = (query || '').trim();
                    if (q.length < 2) return;
                    const qLower = q.toLowerCase();

                    PAGE_ORDER.forEach((key) => {
                        const entry = pageMap.get(key);
                        if (!entry) return;
                        const nodes = getBookTextNodes(entry.pageEl);
                        nodes.forEach((node) => {
                            let idx;
                            let cur = node;
                            while (cur && (idx = cur.nodeValue.toLowerCase().indexOf(qLower)) !== -1) {
                                const matchNode = idx > 0 ? cur.splitText(idx) : cur;
                                const afterNode = q.length < matchNode.nodeValue.length ? matchNode.splitText(q.length) : null;
                                const mark = document.createElement('mark');
                                mark.className = 'pv-search-hit';
                                matchNode.parentNode.insertBefore(mark, matchNode);
                                mark.appendChild(matchNode);
                                searchHits.push({ mark, pageKey: key });
                                cur = afterNode;
                            }
                        });
                    });

                    if (searchHits.length) {
                        searchIdx = 0;
                        focusSearchHit();
                    }
                    updateSearchCount();
                }

                function stepSearch(dir) {
                    if (!searchHits.length) return;
                    searchIdx = (searchIdx + dir + searchHits.length) % searchHits.length;
                    focusSearchHit();
                    updateSearchCount();
                }

                function focusSearchHit() {
                    searchHits.forEach((h, i) => h.mark.classList.toggle('current', i === searchIdx));
                    const hit = searchHits[searchIdx];
                    if (!hit) return;
                    if (viewMode === 'single') {
                        activePageKey = hit.pageKey;
                        updateVisiblePagesForViewMode();
                        setCurrentPageUI(hit.pageKey);
                    }
                    hit.mark.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }

                function updateSearchCount() {
                    const cnt = document.getElementById('pvSearchCount');
                    if (cnt) cnt.textContent = searchHits.length ? `${searchIdx + 1} / ${searchHits.length}` : '0 / 0';
                }

                /* ================= CLEAR & DELETE ================= */
                function clearCurrentPage() {
                    closeAllDropdowns();
                    if (!confirm(`Clear all drawings, highlights, text boxes, and notes on ${activePageKey === 'index' ? 'Index' : 'Page ' + activePageKey}?`)) return;
                    pushUndo();
                    state.pages[activePageKey] = { strokes: [], textBoxes: [], notes: [], textHighlights: [] };
                    selectedItem = null;
                    renderPageAll(activePageKey);
                    saveState();
                }

                function clearAllAnnotations() {
                    closeAllDropdowns();
                    if (!confirm('Clear ALL annotations, highlights, notes, and bookmarks across this entire chapter book?')) return;
                    pushUndo();
                    state.pages = {};
                    state.bookmarks = [];
                    selectedItem = null;
                    renderAllPages();
                    saveState();
                }

                function deleteSelected() {
                    if (!selectedItem) return;
                    pushUndo();
                    const p = ensurePageData(selectedItem.pageKey);
                    if (selectedItem.kind === 'stroke') {
                        p.strokes = p.strokes.filter((s) => s.id !== selectedItem.id);
                        renderPageSvg(selectedItem.pageKey);
                    } else if (selectedItem.kind === 'textbox') {
                        p.textBoxes = p.textBoxes.filter((t) => t.id !== selectedItem.id);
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
                    PAGE_ORDER.forEach((k) => renderPageAll(k));
                    applyThemeUI(state.theme || 'white');
                }

                function hexToRgba(hex, alpha) {
                    const c = hex.replace('#', '');
                    if (c.length !== 6) return hex;
                    const r = parseInt(c.slice(0, 2), 16);
                    const g = parseInt(c.slice(2, 4), 16);
                    const b = parseInt(c.slice(4, 6), 16);
                    return `rgba(${r},${g},${b},${alpha})`;
                }

                function escapeHtml(str) {
                    return String(str).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
                }

                /* ================= GLOBAL EVENTS & INIT ================= */
                function bindGlobalEvents() {
                    // Intercept #page-index links and internal #anchors so single-page mode switches pages cleanly
                    document.addEventListener('click', (e) => {
                        const a = e.target.closest('a[href^="#"]');
                        if (!a) return;
                        const href = a.getAttribute('href');
                        if (!href || href.length < 2) return;
                        const target = document.getElementById(decodeURIComponent(href.slice(1)));
                        if (!target) return;
                        const pageEl = target.closest('.book-page');
                        if (pageEl) {
                            e.preventDefault();
                            const k = pageEl.id.replace('page-', '');
                            if (viewMode === 'single') {
                                activePageKey = k;
                                updateVisiblePagesForViewMode();
                                setCurrentPageUI(k);
                            }
                            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            try { history.replaceState(null, '', href); } catch (err) {}
                        }
                    });

                    // Palette swatches across Ribbon tabs
                    document.querySelectorAll('.pv-palette .pv-color-swatch').forEach((sw) => {
                        sw.addEventListener('click', () => setCurrentColor(sw.dataset.color));
                    });
                    document.querySelectorAll('.pv-color-custom').forEach((cc) => {
                        cc.addEventListener('input', (e) => setCurrentColor(e.target.value));
                    });
                    document.querySelectorAll('.pv-stroke-slider').forEach((sl) => {
                        sl.addEventListener('input', (e) => setCurrentWidth(parseInt(e.target.value, 10)));
                    });

                    // Sticky note live save
                    document.getElementById('pvNoteTextarea').addEventListener('input', (e) => {
                        if (!activeNoteRef) return;
                        const note = ensurePageData(activeNoteRef.pageKey).notes.find((n) => n.id === activeNoteRef.id);
                        if (note) {
                            note.text = e.target.value;
                            note.updatedAt = new Date().toLocaleDateString();
                            renderPageDomItems(activeNoteRef.pageKey);
                            saveState();
                        }
                    });

                    // Delegated text-box dragging (no listener leak)
                    window.addEventListener('pointermove', (e) => {
                        if (!activeTextBoxDrag) return;
                        const { tb, div, domEl, startX, startY, origX, origY } = activeTextBoxDrag;
                        const rect = domEl.getBoundingClientRect();
                        const dx = (e.clientX - startX) / (rect.width || 1);
                        const dy = (e.clientY - startY) / (rect.height || 1);
                        if (Math.abs(dx) > 0.004 || Math.abs(dy) > 0.004) activeTextBoxDrag.moved = true;
                        if (activeTextBoxDrag.moved) {
                            tb.x = Math.max(0, Math.min(0.92, origX + dx));
                            tb.y = Math.max(0, Math.min(0.95, origY + dy));
                            div.style.left = (tb.x * 100) + '%';
                            div.style.top = (tb.y * 100) + '%';
                        }
                    });
                    window.addEventListener('pointerup', () => {
                        if (!activeTextBoxDrag) return;
                        const wasMoved = activeTextBoxDrag.moved;
                        activeTextBoxDrag = null;
                        if (wasMoved) saveState();
                    });

                    // Text selection popover in Read mode & instant highlight in Text HL mode
                    document.addEventListener('mouseup', (e) => {
                        if (e.target.closest('#pvSelPopover') || e.target.closest('.book-toolbar') || e.target.closest('.pv-sidebar') || e.target.closest('#caLiveEditBar') || e.target.closest('#caLiveEditToggleBtn')) return;
                        if (document.querySelector('.pv-editable-zone[data-ca-editing="1"]')) return;
                        if (currentTool !== 'cursor' && currentTool !== 'texthl') return;
                        setTimeout(() => {
                            const sel = window.getSelection();
                            if (!sel || sel.isCollapsed || !sel.toString().trim()) {
                                hideSelectionPopover();
                                return;
                            }
                            const range = sel.getRangeAt(0);
                            const node = range.commonAncestorContainer;
                            const el = node.nodeType === 1 ? node : node.parentElement;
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

                    // Close dropdowns / popover on outside click
                    document.addEventListener('mousedown', (e) => {
                        if (!e.target.closest('.pv-dropdown')) closeAllDropdowns();
                        if (!e.target.closest('#pvSelPopover') && currentTool === 'cursor') {
                            const sel = window.getSelection();
                            if (!sel || sel.isCollapsed) hideSelectionPopover();
                        }
                    });

                    // Magnifier tracking (including scroll)
                    document.addEventListener('mousemove', (e) => updateMagnifierPosition(e.clientX, e.clientY));
                    window.addEventListener('scroll', () => {
                        if (magActive) updateMagnifierPosition(lastPointer.x, lastPointer.y);
                    }, { passive: true });
                    document.addEventListener('touchmove', (e) => {
                        if (!magActive || !e.touches.length) return;
                        updateMagnifierPosition(e.touches[0].clientX, e.touches[0].clientY);
                    }, { passive: true });

                    // Keyboard shortcuts (macOS Preview style)
                    document.addEventListener('keydown', (e) => {
                        const tag = (e.target.tagName || '').toLowerCase();
                        const typing = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;

                        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
                            e.preventDefault();
                            toggleSearch(true);
                            return;
                        }
                        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) {
                            e.preventDefault();
                            if (e.shiftKey) redo(); else undo();
                            return;
                        }
                        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !typing) {
                            e.preventDefault();
                            redo();
                            return;
                        }
                        if (e.key === 'Escape') {
                            if (magActive) toggleMagnifier(false);
                            closeNoteEditor();
                            closeSignatureModal();
                            closeAllDropdowns();
                            hideSelectionPopover();
                            selectedItem = null;
                            renderAllSvgLayers();
                            if (currentTool !== 'cursor') setTool('cursor');
                            return;
                        }
                        if (typing) return;

                        if (e.key === 'Delete' || e.key === 'Backspace') {
                            if (selectedItem) {
                                e.preventDefault();
                                deleteSelected();
                            }
                            return;
                        }
                        const k = e.key.toLowerCase();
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
                    // Flush state safely on page close only if dirty or already initialized
                    window.addEventListener('pagehide', () => { if (state.updatedAt > 0) saveState(true); });
                    window.addEventListener('beforeunload', () => { if (state.updatedAt > 0) saveState(true); });
                    window.addEventListener('storage', (e) => {
                        if (e.key === STORAGE_KEY && e.newValue) {
                            try {
                                const incoming = JSON.parse(e.newValue);
                                if (incoming && (incoming.updatedAt || 0) > (state.updatedAt || 0)) {
                                    applyParsedState(incoming);
                                    renderAllPages();
                                    applySavedPrefsUI(false);
                                }
                            } catch (err) {}
                        }
                    });
                }

                function applySavedPrefsUI(scrollToSavedPage = true) {
                    setRibbonTab(ribbonTab || 'home', false);

                    document.querySelectorAll('.pv-fill-select').forEach((fillEl) => {
                        fillEl.value = fillMode;
                    });

                    document.getElementById('pvSidebar').classList.toggle('open', sidebarOpen);
                    document.querySelectorAll('.pv-sidebar-btn').forEach((b) => b.classList.toggle('active', sidebarOpen));
                    document.body.classList.toggle('pv-sidebar-open', sidebarOpen);
                    document.querySelectorAll('.pv-sidebar-tab').forEach((t) => {
                        t.classList.toggle('active', t.dataset.tab === sidebarTab);
                    });
                    if (sidebarOpen) renderSidebarContent();

                    document.querySelectorAll('.pv-zoom-label').forEach((lbl) => {
                        lbl.textContent = Math.round(currentZoom * 100) + '%';
                    });
                    syncAllZoomSlots();

                    const stage = document.getElementById('pvBookStage');
                    const pager = document.getElementById('pvSinglePager');
                    document.getElementById('viewContinuousBtn').classList.toggle('active', viewMode === 'continuous');
                    document.getElementById('viewSingleBtn').classList.toggle('active', viewMode === 'single');
                    document.getElementById('viewTwoUpBtn').classList.toggle('active', viewMode === 'two-up');
                    stage.classList.toggle('view-two-up', viewMode === 'two-up');
                    pager.classList.toggle('open', viewMode === 'single');
                    updateVisiblePagesForViewMode();

                    const badge = document.getElementById('pvMagnifierBadge');
                    if (badge) badge.textContent = magPower.toFixed(1) + 'x';
                    document.querySelectorAll('#pvMagHud button').forEach((b) => {
                        if (b.textContent.endsWith('x')) {
                            b.classList.toggle('active', parseFloat(b.textContent) === magPower);
                        }
                    });
                    const lens = document.getElementById('pvMagnifierLens');
                    if (lens) {
                        lens.style.width = magSize + 'px';
                        lens.style.height = magSize + 'px';
                    }

                    setTool(currentTool || 'cursor', false);
                    if (scrollToSavedPage && activePageKey && activePageKey !== 'index' && viewMode === 'single') {
                        setCurrentPageUI(activePageKey);
                    } else if (scrollToSavedPage) {
                        activePageKey = 'index';
                        setCurrentPageUI('index');
                        window.scrollTo(0, 0);
                    }
                }

                /* ================= MOVABLE & ADJUSTABLE NAV ================= */
                function clampNavBounds() {
                    const tb = document.getElementById('pvToolbar');
                    if (!tb) return;
                    const vw = window.innerWidth;
                    const vh = window.innerHeight;
                    if (navState.width) {
                        navState.width = Math.max(310, Math.min(vw - 16, navState.width));
                    }
                    if (navState.floating) {
                        const estW = navState.width || tb.offsetWidth || 680;
                        navState.left = Math.max(8, Math.min(Math.max(8, vw - Math.min(estW, vw - 16)), navState.left));
                        navState.top = Math.max(8, Math.min(Math.max(8, vh - 56), navState.top));
                    }
                }

                function applyNavLayoutUI() {
                    const tb = document.getElementById('pvToolbar');
                    const body = document.getElementById('pvToolbarBody');
                    const dockBtn = document.getElementById('btnNavDock');
                    const colBtn = document.getElementById('btnNavCollapse');
                    const pinBtn = document.getElementById('btnNavPin');
                    if (!tb) return;

                    clampNavBounds();
                    tb.classList.toggle('pv-nav-floating', !!navState.floating);
                    tb.classList.toggle('pv-nav-unpinned', !navState.pinned);
                    tb.classList.toggle('pv-nav-collapsed', !!navState.collapsed);

                    if (navState.floating) {
                        tb.style.left = navState.left + 'px';
                        if (navState.pinned) {
                            tb.style.top = navState.top + 'px';
                        } else {
                            const dt = typeof navState.docTop === 'number' ? navState.docTop : (navState.top + window.scrollY);
                            tb.style.top = dt + 'px';
                        }
                    } else {
                        tb.style.left = '';
                        tb.style.top = '';
                    }

                    if (navState.width) {
                        tb.style.width = navState.width + 'px';
                        tb.style.maxWidth = 'calc(100vw - 16px)';
                    } else {
                        tb.style.width = '';
                        tb.style.maxWidth = '';
                    }

                    if (body) {
                        body.style.maxHeight = navState.maxHeight ? navState.maxHeight + 'px' : '';
                    }
                    if (dockBtn) dockBtn.style.display = navState.floating ? 'inline-flex' : 'none';
                    if (colBtn) colBtn.innerHTML = navState.collapsed ? '&#9662;' : '&#9652;';
                    if (pinBtn) {
                        pinBtn.classList.toggle('active', !!navState.pinned);
                        pinBtn.innerHTML = navState.pinned ? '&#128204; Pinned' : '&#128204; Unpinned';
                        pinBtn.title = navState.pinned ? 'Nav is pinned (click to unpin)' : 'Nav is unpinned (click to pin)';
                    }
                }

                function toggleNavPin() {
                    if (!navState.pinned) {
                        // Pinning makes it act as full-width top navbar of the page
                        navState.pinned = true;
                        navState.floating = false;
                        navState.width = null;
                        navState.maxHeight = null;
                        navState.docTop = null;
                        navState.collapsed = false;
                    } else {
                        const tb = document.getElementById('pvToolbar');
                        if (navState.floating && tb) {
                            const r = tb.getBoundingClientRect();
                            navState.docTop = r.top + window.scrollY;
                        }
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
                    const vw = window.innerWidth;
                    if (preset === 'compact') {
                        navState.floating = true;
                        navState.width = Math.min(440, vw - 24);
                        navState.left = Math.max(12, vw - navState.width - 20);
                        navState.top = 14;
                        navState.collapsed = false;
                    } else {
                        navState.pinned = true;
                        navState.floating = false;
                        navState.width = null;
                        navState.maxHeight = null;
                        navState.docTop = null;
                        navState.collapsed = false;
                    }
                    applyNavLayoutUI();
                    schedulePrefSave();
                }

                function initMovableNav() {
                    const tb = document.getElementById('pvToolbar');
                    const body = document.getElementById('pvToolbarBody');
                    const grip = document.getElementById('pvNavDragHandle');
                    const resR = document.getElementById('pvNavResizeR');
                    const resL = document.getElementById('pvNavResizeL');
                    const resBR = document.getElementById('pvNavResizeBR');
                    if (!tb || !grip) return;

                    let navAction = null; // { type: 'drag'|'resizeR'|'resizeL'|'resizeBR', startX, startY, origLeft, origTop, origW, origH }

                    grip.addEventListener('pointerdown', (e) => {
                        if (e.button !== 0 || e.target.closest('button')) return;
                        e.preventDefault();
                        const r = tb.getBoundingClientRect();
                        if (!navState.floating) {
                            navState.floating = true;
                            navState.left = r.left;
                            navState.top = r.top;
                            navState.width = r.width;
                            applyNavLayoutUI();
                        }
                        navAction = {
                            type: 'drag',
                            startX: e.clientX,
                            startY: e.clientY,
                            origLeft: navState.left,
                            origTop: navState.pinned ? navState.top : (typeof navState.docTop === 'number' ? navState.docTop : r.top + window.scrollY)
                        };
                        grip.setPointerCapture(e.pointerId);
                    });

                    grip.addEventListener('dblclick', (e) => {
                        if (e.target.closest('button')) return;
                        resetNavPosition();
                    });

                    function startResize(type, handleEl, e) {
                        if (e.button !== 0) return;
                        e.preventDefault();
                        e.stopPropagation();
                        const r = tb.getBoundingClientRect();
                        const br = body ? body.getBoundingClientRect() : { height: r.height };
                        navAction = {
                            type,
                            startX: e.clientX,
                            startY: e.clientY,
                            origLeft: r.left,
                            origTop: r.top,
                            origW: r.width,
                            origH: br.height
                        };
                        handleEl.setPointerCapture(e.pointerId);
                    }

                    if (resR) resR.addEventListener('pointerdown', (e) => startResize('resizeR', resR, e));
                    if (resL) resL.addEventListener('pointerdown', (e) => startResize('resizeL', resL, e));
                    if (resBR) resBR.addEventListener('pointerdown', (e) => startResize('resizeBR', resBR, e));

                    window.addEventListener('pointermove', (e) => {
                        if (!navAction) return;
                        const dx = e.clientX - navAction.startX;
                        const dy = e.clientY - navAction.startY;
                        if (navAction.type === 'drag') {
                            navState.left = navAction.origLeft + dx;
                            if (navState.pinned) {
                                navState.top = navAction.origTop + dy;
                            } else {
                                navState.docTop = Math.max(8, navAction.origTop + dy);
                                navState.top = Math.max(8, navState.docTop - window.scrollY);
                            }
                            applyNavLayoutUI();
                        } else if (navAction.type === 'resizeR') {
                            navState.width = Math.max(310, Math.min(window.innerWidth - 16, navAction.origW + (navState.floating ? dx : dx * 2)));
                            applyNavLayoutUI();
                        } else if (navAction.type === 'resizeL') {
                            const newW = Math.max(310, Math.min(window.innerWidth - 16, navAction.origW - (navState.floating ? dx : dx * 2)));
                            if (navState.floating) {
                                navState.left = navAction.origLeft + (navAction.origW - newW);
                            }
                            navState.width = newW;
                            applyNavLayoutUI();
                        } else if (navAction.type === 'resizeBR') {
                            navState.width = Math.max(310, Math.min(window.innerWidth - 16, navAction.origW + (navState.floating ? dx : dx * 2)));
                            navState.maxHeight = Math.max(90, Math.min(window.innerHeight - 60, navAction.origH + dy));
                            applyNavLayoutUI();
                        }
                    });

                    window.addEventListener('pointerup', () => {
                        if (!navAction) return;
                        navAction = null;
                        schedulePrefSave();
                    });

                    window.addEventListener('resize', () => applyNavLayoutUI());
                }

                let isBooting = true;

                function init() {
                    loadState();
                    initStage();
                    initMovableNav();
                    bindGlobalEvents();
                    renderAllPages();
                    const hasHash = window.location.hash && window.location.hash.length > 1;
                    applySavedPrefsUI(!hasHash);
                    if (hasHash) {
                        const hashId = decodeURIComponent(window.location.hash.slice(1));
                        const hashTarget = document.getElementById(hashId);
                        if (hashTarget) {
                            const pageEl = hashTarget.closest('.book-page');
                            if (pageEl) {
                                const k = pageEl.id.replace('page-', '');
                                if (viewMode === 'single') {
                                    activePageKey = k;
                                    updateVisiblePagesForViewMode();
                                }
                                setCurrentPageUI(k);
                            }
                            setTimeout(() => hashTarget.scrollIntoView({ behavior: 'auto', block: 'start' }), 60);
                        }
                    }
                    applyNavLayoutUI();
                    updateUndoRedoUI();
                    setTimeout(() => { isBooting = false; }, 350);

                    // Also hydrate from IndexedDB if it holds a newer/larger local snapshot
                    loadFromIdb().then((idbState) => {
                        if (idbState && (idbState.updatedAt || 0) > (state.updatedAt || 0)) {
                            applyParsedState(idbState);
                            renderAllPages();
                            applySavedPrefsUI(false);
                            applyNavLayoutUI();
                            setSaveStatusUI('Saved locally', true);
                        }
                    });
                }

                if (document.readyState === 'loading') {
                    document.addEventListener('DOMContentLoaded', init);
                } else {
                    init();
                }

                return {
                    navigateToPage,
                    prevPage,
                    nextPage,
                    onActivePageChanged,
                    setZoom,
                    stepZoom,
                    fitWidth,
                    setViewMode,
                    toggleSidebar,
                    setSidebarTab,
                    setRibbonTab,
                    toggleMarkupBar,
                    toggleDropdown,
                    setTool,
                    setShape,
                    setFillMode,
                    setTheme,
                    toggleCurrentBookmark,
                    undo,
                    redo,
                    toggleSearch,
                    runSearch,
                    stepSearch,
                    toggleMagnifier,
                    setMagPower,
                    setMagSize,
                    highlightSelection,
                    addNoteForSelection,
                    copySelection,
                    recolorActiveNote,
                    deleteActiveNote,
                    closeNoteEditor,
                    openSignatureModal,
                    closeSignatureModal,
                    setSigTab,
                    setSigColor,
                    clearSigPad,
                    saveAndPlaceSignature,
                    clearCurrentPage,
                    clearAllAnnotations,
                    setNavPreset,
                    resetNavPosition,
                    toggleNavCollapse,
                    toggleNavPin
                };
            })();
        
            function toggleAccordion(el) { if (!el) return; el.classList.toggle('active'); }

    /* ==================== CLEAN NON-DESTRUCTIVE LIVE CONTENT EDITOR (FULL NOTES) ==================== */
    (function () {
        if (window.__caFullNotesEditorLoaded) return;
        window.__caFullNotesEditorLoaded = true;

        var STORAGE_KEY = 'calcium_live_edit_v2::' + (window.location.pathname || 'page');
        var editActive = false;
        var saveTimer = null;

        function ensureEditableZones() {
            var pages = Array.prototype.slice.call(document.querySelectorAll('.book-page'));
            pages.forEach(function (page) {
                var existingZone = page.querySelector(':scope > .pv-editable-zone');
                if (existingZone) {
                    // Ensure pv-overlay-root and bookmark ribbon are never trapped inside pv-editable-zone
                    Array.prototype.slice.call(existingZone.querySelectorAll(':scope > .pv-overlay-root, :scope > .pv-bookmark-ribbon')).forEach(function (ov) {
                        page.appendChild(ov);
                    });
                    return;
                }
                var zone = document.createElement('div');
                zone.className = 'pv-editable-zone';
                var toMove = [];
                Array.prototype.slice.call(page.childNodes).forEach(function (child) {
                    if (child.nodeType === 1) {
                        var cls = child.className || '';
                        if (typeof cls === 'string' && (
                            cls.indexOf('pv-overlay-root') !== -1 ||
                            cls.indexOf('pv-ink-layer') !== -1 ||
                            cls.indexOf('pv-objects-layer') !== -1 ||
                            cls.indexOf('pv-bookmark-ribbon') !== -1 ||
                            cls.indexOf('pv-page-badge') !== -1 ||
                            child.tagName === 'SVG'
                        )) {
                            return;
                        }
                    }
                    toMove.push(child);
                });
                toMove.forEach(function (n) { zone.appendChild(n); });
                page.insertBefore(zone, page.firstChild);
            });
        }

        function getEditableZones() {
            ensureEditableZones();
            return Array.prototype.slice.call(document.querySelectorAll('.book-page > .pv-editable-zone'));
        }

        function saveEdits() {
            try {
                var data = {};
                var pages = Array.prototype.slice.call(document.querySelectorAll('.book-page'));
                pages.forEach(function (p, idx) {
                    var key = p.id || ('page-' + idx);
                    var zone = p.querySelector(':scope > .pv-editable-zone');
                    if (zone) data[key] = zone.innerHTML;
                });
                localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
                var badge = document.getElementById('caEditSaveBadge');
                if (badge) {
                    badge.textContent = 'Saved';
                    setTimeout(function () { if (badge) badge.textContent = 'Editing ON'; }, 1200);
                }
            } catch (e) {}
        }

        function scheduleSave() {
            clearTimeout(saveTimer);
            saveTimer = setTimeout(saveEdits, 400);
        }

        function restoreEdits() {
            try {
                ensureEditableZones();
                var raw = localStorage.getItem(STORAGE_KEY);
                if (!raw) return;
                var data = JSON.parse(raw);
                if (!data || typeof data !== 'object') return;
                var pages = Array.prototype.slice.call(document.querySelectorAll('.book-page'));
                pages.forEach(function (p, idx) {
                    var key = p.id || ('page-' + idx);
                    var zone = p.querySelector(':scope > .pv-editable-zone');
                    if (zone && typeof data[key] === 'string') {
                        zone.innerHTML = data[key];
                        // Remove any overlay/ribbon elements accidentally saved in older localStorage snapshots
                        Array.prototype.slice.call(zone.querySelectorAll('.pv-overlay-root, .pv-bookmark-ribbon')).forEach(function (el) {
                            el.remove();
                        });
                    }
                });
            } catch (e) {}
        }

        function injectStyles() {
            if (document.getElementById('caLiveEditStyles')) return;
            var st = document.createElement('style');
            st.id = 'caLiveEditStyles';
            st.textContent = [
                '#caLiveEditToggleBtn{position:fixed;right:20px;bottom:20px;z-index:9999;background:#1e3a8a;color:#fff;border:none;border-radius:999px;padding:10px 18px;font:700 13px/1.2 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;box-shadow:0 6px 20px rgba(30,58,138,0.35);cursor:pointer;display:flex;align-items:center;gap:6px;}',
                '#caLiveEditToggleBtn.active{background:#047857;}',
                '#caLiveEditBar{position:fixed;bottom:70px;left:50%;transform:translateX(-50%);z-index:10000;background:#0f172a;color:#f8fafc;border:1px solid #334155;border-radius:12px;padding:7px 10px;display:none;flex-wrap:wrap;align-items:center;gap:5px;box-shadow:0 10px 30px rgba(0,0,0,0.35);max-width:95vw;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;}',
                '#caLiveEditBar.open{display:flex;}',
                '#caLiveEditBar button{background:#1e293b;color:#f8fafc;border:1px solid #475569;border-radius:6px;padding:5px 9px;font-size:12px;font-weight:600;cursor:pointer;}',
                '#caLiveEditBar button:hover{background:#334155;}',
                '#caLiveEditBar .ca-ed-sep{width:1px;height:20px;background:#475569;margin:0 2px;}',
                '#caLiveEditBar .ca-ed-danger{background:#7f1d1d;border-color:#b91c1c;}',
                '#caLiveEditBar .ca-ed-done{background:#059669;border-color:#10b981;}',
                '#caEditSaveBadge{font-size:11px;font-weight:700;color:#6ee7b7;padding:0 6px;}',
                '.pv-editable-zone[data-ca-editing="1"]{outline:2px dashed #3b82f6;outline-offset:4px;border-radius:4px;cursor:text;}',
                '.ca-custom-chart{margin:14px 0;padding:12px;background:#f8fafc;border:1.5px solid #cbd5e1;border-radius:10px;}',
                '.ca-chart-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;}',
                '.ca-chart-box{min-width:130px;flex:1 1 130px;max-width:220px;background:#eff6ff;border:1.5px solid #2563eb;border-radius:8px;padding:8px 10px;text-align:center;}',
                '.ca-chart-box-title{font-weight:700;color:#1e3a8a;font-size:13px;margin-bottom:4px;}',
                '.ca-chart-box-sub{font-size:12px;color:#334155;}',
                '.ca-chart-arrow{font-size:20px;font-weight:700;color:#2563eb;}',
                '.ca-chart-root{max-width:280px;margin:0 auto 10px auto;background:#1e3a8a;color:#fff;border-radius:8px;padding:8px 14px;text-align:center;font-weight:700;font-size:13.5px;}',
                '.ca-chart-stem{width:2px;height:16px;background:#2563eb;margin:0 auto 6px auto;}'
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
            if (!sel || !sel.rangeCount) {
                window.alert('Click inside any page text first so the cursor is placed where you want to insert.');
                return;
            }
            var range = sel.getRangeAt(0);
            if (!findParentTag(range.startContainer, ['DIV', 'SECTION', 'ARTICLE', 'TD', 'TH', 'LI', 'P'])) return;
            range.deleteContents();
            var temp = document.createElement('div');
            temp.innerHTML = html;
            var frag = document.createDocumentFragment();
            var lastNode = null;
            while (temp.firstChild) lastNode = frag.appendChild(temp.firstChild);
            range.insertNode(frag);
            if (lastNode) {
                range.setStartAfter(lastNode);
                range.collapse(true);
                sel.removeAllRanges();
                sel.addRange(range);
            }
            scheduleSave();
        }

        function insertCustomTable() {
            var rStr = window.prompt('Number of rows (including header):', '3');
            if (!rStr) return;
            var cStr = window.prompt('Number of columns:', '2');
            if (!cStr) return;
            var rows = Math.max(1, Math.min(20, parseInt(rStr, 10) || 3));
            var cols = Math.max(1, Math.min(10, parseInt(cStr, 10) || 2));
            var html = '<table class="book-table"><thead><tr>';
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
            try { range.surroundContents(span); }
            catch (e) {
                span.textContent = sel.toString();
                range.deleteContents();
                range.insertNode(span);
            }
            scheduleSave();
        }

        function deleteCurrentBlock() {
            var sel = window.getSelection();
            if (!sel || !sel.rangeCount) return;
            var blk = findParentTag(sel.getRangeAt(0).startContainer, ['TABLE', 'P', 'UL', 'OL', 'H2', 'H3', 'H4']);
            if (!blk) {
                var chart = sel.getRangeAt(0).startContainer.parentElement && sel.getRangeAt(0).startContainer.parentElement.closest('.ca-custom-chart');
                if (chart) { chart.remove(); scheduleSave(); return; }
                window.alert('Place your cursor inside a paragraph, list, heading, table, or chart to delete it.');
                return;
            }
            if (blk.tagName === 'TABLE' && !window.confirm('Delete this entire table?')) return;
            blk.remove();
            scheduleSave();
        }

        function setZonesEditable(on) {
            getEditableZones().forEach(function (z) {
                z.contentEditable = on ? 'true' : 'false';
                z.setAttribute('data-ca-editing', on ? '1' : '0');
            });
        }

        function toggleEditMode(forceState) {
            var nextState = (typeof forceState === 'boolean') ? forceState : !editActive;
            if (nextState === editActive && typeof forceState === 'boolean') return;
            editActive = nextState;
            if (editActive && window.PreviewApp) {
                if (typeof window.PreviewApp.setTool === 'function') window.PreviewApp.setTool('cursor', false);
                if (typeof window.PreviewApp.setRibbonTab === 'function') window.PreviewApp.setRibbonTab('home', false);
            }
            var pop = document.getElementById('pvSelPopover');
            if (pop) pop.classList.remove('open');
            setZonesEditable(editActive);
            var btn = document.getElementById('caLiveEditToggleBtn');
            var bar = document.getElementById('caLiveEditBar');
            var tb = document.getElementById('pvToolbar');
            if (btn) {
                btn.classList.toggle('active', editActive);
                btn.innerHTML = editActive ? '&#10003; Editing ON' : '&#9998; Edit Content';
            }
            if (bar) bar.classList.toggle('open', editActive);
            if (tb) tb.style.display = editActive ? 'none' : '';
            if (!editActive) saveEdits();
        }

        window.__caExitEditMode = function () {
            if (editActive) toggleEditMode(false);
        };

        function buildUI() {
            injectStyles();
            if (document.getElementById('caLiveEditToggleBtn')) return;

            var btn = document.createElement('button');
            btn.id = 'caLiveEditToggleBtn';
            btn.type = 'button';
            btn.innerHTML = '&#9998; Edit Content';
            btn.title = 'Edit text, delete sections, add tables or charts (auto-saved in browser)';
            btn.onclick = function () { toggleEditMode(); };
            document.body.appendChild(btn);

            var bar = document.createElement('div');
            bar.id = 'caLiveEditBar';
            bar.innerHTML = [
                '<span id="caEditSaveBadge">Editing ON</span>',
                '<span class="ca-ed-sep"></span>',
                '<button type="button" data-cmd="bold"><b>B</b></button>',
                '<button type="button" data-cmd="italic"><i>I</i></button>',
                '<button type="button" data-cmd="insertUnorderedList">&bull; List</button>',
                '<button type="button" data-act="h3">+ Heading</button>',
                '<span class="ca-ed-sep"></span>',
                '<button type="button" data-act="table">+ Table</button>',
                '<button type="button" data-act="chart">+ Chart</button>',
                '<button type="button" data-act="row">+ Row</button>',
                '<button type="button" data-act="col">+ Col</button>',
                '<button type="button" data-act="delrow">- Row</button>',
                '<span class="ca-ed-sep"></span>',
                '<button type="button" data-kw="kw-red" style="color:#fca5a5;">Red</button>',
                '<button type="button" data-kw="kw-blue" style="color:#93c5fd;">Blue</button>',
                '<button type="button" data-kw="kw-green" style="color:#6ee7b7;">Green</button>',
                '<button type="button" data-kw="kw-purple" style="color:#c4b5fd;">Purple</button>',
                '<span class="ca-ed-sep"></span>',
                '<button type="button" data-act="delblock" class="ca-ed-danger">Del Block</button>',
                '<button type="button" data-act="reset" class="ca-ed-danger">Reset</button>',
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
                if (kw) { colorSelection(kw); return; }
                if (act === 'h3') insertHtmlAtCursor('<h3>New Heading</h3>');
                else if (act === 'table') insertCustomTable();
                else if (act === 'chart') insertCustomChart();
                else if (act === 'row') addTableRow();
                else if (act === 'col') addTableCol();
                else if (act === 'delrow') deleteTableRow();
                else if (act === 'delblock') deleteCurrentBlock();
                else if (act === 'reset') {
                    if (window.confirm('Reset all custom text edits on this chapter back to original?')) {
                        localStorage.removeItem(STORAGE_KEY);
                        window.location.reload();
                    }
                } else if (act === 'done') toggleEditMode(false);
            });

            document.addEventListener('input', function (e) {
                if (editActive && e.target && e.target.closest && e.target.closest('.pv-editable-zone')) {
                    scheduleSave();
                }
            });

            // Cleanly coordinate with PreviewApp Ribbon tabs & Draw/Insert tools without blocking any button!
            document.addEventListener('click', function (e) {
                var tabBtn = e.target && e.target.closest ? e.target.closest('[data-ribbon-tab]') : null;
                if (tabBtn) {
                    var tabName = tabBtn.getAttribute('data-ribbon-tab');
                    if ((tabName === 'draw' || tabName === 'insert') && editActive) {
                        toggleEditMode(false);
                    }
                    return;
                }
                var overlayTool = e.target && e.target.closest ? e.target.closest('[data-shape], [data-tool]:not([data-tool="cursor"])') : null;
                if (overlayTool && editActive) {
                    toggleEditMode(false);
                }
            });
        }

        window.addEventListener('load', function () {
            setTimeout(function () {
                restoreEdits();
                buildUI();
            }, 160);
        });
    })();