/* =========================================
   CALCIUM NOTES — LANDING & OVERLAY CONTROLLER
   Lazy-loads heavy iframes, 3D model-viewer, and timers
========================================= */

/* =========================================
   LAZY IFRAME & MODEL-VIEWER LOADER
========================================= */
const iframeLoadState = new WeakMap();
const iframeReadyCallbacks = new WeakMap();

function getIframeState(iframeEl) {
  return iframeEl ? iframeLoadState.get(iframeEl) : null;
}

function isIframeLoaded(iframeEl) {
  const st = getIframeState(iframeEl);
  return !!(st && st.loaded);
}

function isIframeLoadingOrLoaded(iframeEl) {
  const st = getIframeState(iframeEl);
  return !!(st && (st.loaded || st.loading));
}

function hideIframeLoader(iframeEl) {
  if (!iframeEl || !iframeEl.parentElement) return;
  const loader = iframeEl.parentElement.querySelector(".rm-lazy-loader");
  if (loader) loader.classList.add("hidden");
}

function ensureIframeLoaded(iframeEl, onReady) {
  if (!iframeEl) {
    if (typeof onReady === "function") onReady(null);
    return Promise.resolve(null);
  }

  const targetSrc = iframeEl.dataset.src || iframeEl.getAttribute("src") || "";
  if (!targetSrc) {
    if (typeof onReady === "function") onReady(iframeEl);
    return Promise.resolve(iframeEl);
  }

  let state = iframeLoadState.get(iframeEl);
  if (!state) {
    state = { loaded: false, loading: false, promise: null };
    iframeLoadState.set(iframeEl, state);
  }

  if (state.loaded) {
    hideIframeLoader(iframeEl);
    if (typeof onReady === "function") onReady(iframeEl);
    return Promise.resolve(iframeEl);
  }

  if (typeof onReady === "function") {
    const list = iframeReadyCallbacks.get(iframeEl) || [];
    list.push(onReady);
    iframeReadyCallbacks.set(iframeEl, list);
  }

  if (!state.promise) {
    state.loading = true;
    state.promise = new Promise((resolve) => {
      const handleLoad = () => {
        state.loaded = true;
        state.loading = false;
        hideIframeLoader(iframeEl);
        const cbs = iframeReadyCallbacks.get(iframeEl) || [];
        iframeReadyCallbacks.delete(iframeEl);
        cbs.forEach((cb) => {
          try { cb(iframeEl); } catch (e) { }
        });
        resolve(iframeEl);
      };

      iframeEl.addEventListener("load", handleLoad, { once: true });
      const currentSrc = iframeEl.getAttribute("src");
      if (!currentSrc || currentSrc === "about:blank") {
        iframeEl.setAttribute("src", targetSrc);
      }
    });
  }

  return state.promise;
}

let modelViewerScriptRequested = false;
function loadModelViewerRuntime() {
  const mv = document.getElementById("heroModelViewer");
  if (!mv) return;
  if (mv.dataset.src && !mv.getAttribute("src")) {
    mv.setAttribute("src", mv.dataset.src);
  }
  if (modelViewerScriptRequested || customElements.get("model-viewer")) return;
  modelViewerScriptRequested = true;

  const script = document.createElement("script");
  script.type = "module";
  script.src = "https://unpkg.com/@google/model-viewer/dist/model-viewer.min.js";
  document.head.appendChild(script);
}

/* =========================================
   STATE & INITIALIZATION
========================================= */
const banner = document.getElementById("updateBanner");
const message = document.getElementById("updateMessage");
const link = document.getElementById("updateLink");

const updates = [
  {
    text: "SPOM Set C & B - AI Integrated Prefinal Exams Are Now Available!",
    url: "./bin/exam/spom/espom.html",
  },
  {
    text: "🔥 CA Final 100-Mark Prefinal Mock Exams (New Scheme) Are Now Available!",
    url: "./bin/exam/examcover.html",
  },
];
let currentIndex = 0;
let updateBannerTimer = null;
let updateBannerClosed = false;

function startUpdateBannerRotation() {
  if (updateBannerClosed || updates.length <= 1 || updateBannerTimer) return;
  updateBannerTimer = setInterval(() => {
    if (!document.hidden && !updateBannerClosed) {
      showUpdate();
    }
  }, 3500);
}

function stopUpdateBannerRotation() {
  if (updateBannerTimer) {
    clearInterval(updateBannerTimer);
    updateBannerTimer = null;
  }
}

document.addEventListener("visibilitychange", () => {
  document.body.classList.toggle("tab-hidden", document.hidden);
  if (document.hidden) {
    stopUpdateBannerRotation();
  } else {
    startUpdateBannerRotation();
  }
});

window.addEventListener("load", () => {
  showUpdate();
  startUpdateBannerRotation();

  showRandomQuote();
  initSquadEngine();

  const logoContainer = document.getElementById("heroLogoContainer");
  if (logoContainer) {
    ["pointerdown", "mouseenter", "touchstart"].forEach((evt) => {
      logoContainer.addEventListener(evt, loadModelViewerRuntime, { once: true, passive: true });
    });
  }

  if ("requestIdleCallback" in window) {
    requestIdleCallback(() => loadModelViewerRuntime(), { timeout: 1500 });
  } else {
    setTimeout(loadModelViewerRuntime, 500);
  }
});

function showUpdate() {
  if (!updates || updates.length === 0 || !message || !link) return;
  const cur = updates[currentIndex];
  message.style.opacity = "0";
  setTimeout(() => {
    message.textContent = cur.text;
    link.href = cur.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    message.style.opacity = "1";
  }, 160);
  currentIndex = (currentIndex + 1) % updates.length;
}

window.closeUpdate = function () {
  updateBannerClosed = true;
  stopUpdateBannerRotation();
  if (!banner) return;
  banner.style.transition = "opacity 0.25s ease, transform 0.25s ease, margin 0.25s ease";
  banner.style.opacity = "0";
  banner.style.transform = "scale(0.96)";
  setTimeout(() => {
    banner.style.display = "none";
  }, 250);
};

/* =========================================
   MOTIVATION LOGIC
========================================= */
const quotes = [
  {
    text: "Success doesn't come from what you do occasionally, it comes from consistency.",
    author: "Marie Forleo",
  },
  {
    text: "Discipline is choosing between what you want now and what you want most.",
    author: "Abraham Lincoln",
  },
  { text: "You can sleep When you are Dead.", author: "Max Verstappen" },
  { text: "How you do anything is how you do everything.", author: "T. Harv Eker" },
  { text: "veni, vidi, vici", author: "Julius Caesar" },
  { text: "when going through hell - keep going", author: "Winston Churchill" },
  { text: "Action in the mode of passion brings misery; action in the mode of ignorance yields only foolishness.", author: "Bhagavad Gita 14.16" },
  { text: "Nothing is easy when your lazy and everything is easy when you are crazy", author: "Swami Vivekananda" },
  { text: "The power of a sacrifice is in the cost to the person making it.", author: "Odysseus" },
];

function showRandomQuote() {
  const quoteEl = document.getElementById("quote");
  const authorEl = document.getElementById("motivationAuthor");
  if (!quoteEl || !authorEl) return;
  const randomIndex = Math.floor(Math.random() * quotes.length);
  quoteEl.textContent = quotes[randomIndex].text;
  authorEl.textContent = " — " + quotes[randomIndex].author;
}

/* =========================================
   OVERLAY CONTROLS (LAZY-LOADED ON OPEN)
========================================= */
const readOverlay = document.getElementById("readModeOverlay");
const planOverlay = document.getElementById("planningModeOverlay");
const friendsOverlay = document.getElementById("friendsModeOverlay");

function ensureGlobalUniqueUserId() {
  let uid = localStorage.getItem("calcium_unique_user_id") || "";
  let prof = {};
  try { prof = JSON.parse(localStorage.getItem("calcium_user_profile_v1") || "{}"); } catch (e) { }
  if (!uid && prof.uniqueId) uid = prof.uniqueId;
  if (!uid) {
    uid = "CN-" + Math.floor(100000 + Math.random() * 900000);
  }
  try {
    localStorage.setItem("calcium_unique_user_id", uid);
    prof.uniqueId = uid;
    localStorage.setItem("calcium_user_profile_v1", JSON.stringify(prof));
  } catch (e) { }
  const uidEl = document.getElementById("topBarUniqueId");
  if (uidEl) uidEl.textContent = uid;
  return uid;
}

function hydrateBadgesFromStorage() {
  const uid = ensureGlobalUniqueUserId();
  try {
    const friendsRaw = JSON.parse(localStorage.getItem(`calcium_friends_list_${uid}`) || "{}");
    const friendsCount = friendsRaw && typeof friendsRaw === "object" ? Object.keys(friendsRaw).length : 0;
    window.syncFriendsCountBadge(friendsCount, 0);
  } catch (e) { }

  try {
    const roster = JSON.parse(localStorage.getItem("calcium_squad_roster") || "[]");
    if (Array.isArray(roster) && roster.length > 0) {
      window.syncSquadCountBadges(roster.length);
    }
  } catch (e) { }
}

window.openFriendsModal = function () {
  ensureGlobalUniqueUserId();
  const frIframe = document.getElementById("friendsModeIframe");
  ensureIframeLoaded(frIframe, (el) => {
    if (el && el.contentWindow && typeof el.contentWindow.refreshFriendsHubFromParent === "function") {
      el.contentWindow.refreshFriendsHubFromParent();
    }
  });
  if (friendsOverlay) {
    friendsOverlay.classList.add("rm-active");
    setTimeout(() => friendsOverlay.classList.add("rm-visible"), 10);
    document.body.style.overflow = "hidden";
  }
  ensureCallMonitorRunning();
};

window.closeFriendsModal = function () {
  if (!friendsOverlay) return;
  window.exitFullscreenIfNeeded && window.exitFullscreenIfNeeded();
  friendsOverlay.classList.remove("rm-visible");
  setTimeout(() => {
    friendsOverlay.classList.remove("rm-active");
    document.body.style.overflow = "";
    syncTabCallAlertState();
  }, 350);
};

window.syncFriendsCountBadge = function (friendsCount, pendingReqCount) {
  const label = pendingReqCount > 0 ? `${friendsCount} • ${pendingReqCount}📩` : `${friendsCount}`;
  ["topFriendsCount", "rmHeaderFriendsCount", "planHeaderFriendsCount"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.textContent = label;
  });
};

function syncReadIframeTracker() {
  const readIframe = document.getElementById("readModeIframe");
  if (isIframeLoaded(readIframe) && readIframe.contentWindow && typeof readIframe.contentWindow.renderVarianceTrackerInReadMode === "function") {
    readIframe.contentWindow.renderVarianceTrackerInReadMode();
  }
}

window.syncPlanIframeFromReadRoom = function () {
  const planIframe = document.getElementById("planModeIframe");
  if (isIframeLoaded(planIframe) && planIframe.contentWindow && typeof planIframe.contentWindow.refreshPlannerFromStorage === "function") {
    planIframe.contentWindow.refreshPlannerFromStorage();
  }
};

window.openReadMode = function () {
  const readIframe = document.getElementById("readModeIframe");
  ensureIframeLoaded(readIframe, (el) => {
    if (el && el.contentWindow && typeof el.contentWindow.renderVarianceTrackerInReadMode === "function") {
      el.contentWindow.renderVarianceTrackerInReadMode();
    }
  });
  if (typeof window.hideSturmOverlay === "function") window.hideSturmOverlay();
  if (readOverlay) {
    readOverlay.classList.add("rm-active");
    setTimeout(() => readOverlay.classList.add("rm-visible"), 10);
    document.body.style.overflow = "hidden";
  }
};

window.closeReadMode = function () {
  if (!readOverlay) return;
  window.exitFullscreenIfNeeded && window.exitFullscreenIfNeeded();
  readOverlay.classList.remove("rm-visible");
  setTimeout(() => {
    readOverlay.classList.remove("rm-active");
    document.body.style.overflow = "";
  }, 350);
};

window.openPlanningMode = function () {
  const planIframe = document.getElementById("planModeIframe");
  ensureIframeLoaded(planIframe, (el) => {
    if (el && el.contentWindow && typeof el.contentWindow.refreshPlannerFromStorage === "function") {
      el.contentWindow.refreshPlannerFromStorage();
    }
  });
  if (typeof window.hideSturmOverlay === "function") window.hideSturmOverlay();
  if (planOverlay) {
    planOverlay.classList.add("rm-active");
    setTimeout(() => planOverlay.classList.add("rm-visible"), 10);
    document.body.style.overflow = "hidden";
  }
};

window.closePlanningMode = function () {
  if (!planOverlay) return;
  window.exitFullscreenIfNeeded && window.exitFullscreenIfNeeded();
  planOverlay.classList.remove("rm-visible");
  setTimeout(() => {
    planOverlay.classList.remove("rm-active");
    document.body.style.overflow = "";
  }, 350);
};

window.switchToReadMode = function () {
  const readIframe = document.getElementById("readModeIframe");
  ensureIframeLoaded(readIframe, (el) => {
    if (el && el.contentWindow && typeof el.contentWindow.renderVarianceTrackerInReadMode === "function") {
      el.contentWindow.renderVarianceTrackerInReadMode();
    }
  });
  if (planOverlay) planOverlay.classList.remove("rm-visible");

  setTimeout(() => {
    if (planOverlay) planOverlay.classList.remove("rm-active");
    if (typeof window.hideSturmOverlay === "function") window.hideSturmOverlay();
    if (readOverlay) {
      readOverlay.classList.add("rm-active");
      setTimeout(() => {
        readOverlay.classList.add("rm-visible");
      }, 20);
    }
  }, 350);
};

window.openReadRoomTracker = function () {
  window.switchToReadMode();
  const readIframe = document.getElementById("readModeIframe");
  setTimeout(() => {
    ensureIframeLoaded(readIframe, (el) => {
      if (el && el.contentWindow && typeof el.contentWindow.highlightVarianceTracker === "function") {
        el.contentWindow.highlightVarianceTracker();
      }
    });
  }, 420);
};

window.switchToPlanMode = function () {
  const planIframe = document.getElementById("planModeIframe");
  ensureIframeLoaded(planIframe, (el) => {
    if (el && el.contentWindow && typeof el.contentWindow.refreshPlannerFromStorage === "function") {
      el.contentWindow.refreshPlannerFromStorage();
    }
  });
  if (readOverlay) readOverlay.classList.remove("rm-visible");

  setTimeout(() => {
    if (readOverlay) readOverlay.classList.remove("rm-active");
    if (typeof window.hideSturmOverlay === "function") window.hideSturmOverlay();
    if (planOverlay) {
      planOverlay.classList.add("rm-active");
      setTimeout(() => {
        planOverlay.classList.add("rm-visible");
      }, 20);
    }
  }, 350);
};

/* =========================================
   LIGHTWEIGHT BRIDGE TO sturm.html (STUDY SQUAD)
========================================= */
const sturmOverlay = document.getElementById("sturmOverlay");
const sturmIframe = document.getElementById("sturmIframe");

function callSturm(fnName, ...args) {
  if (!sturmIframe) return Promise.resolve(null);
  return ensureIframeLoaded(sturmIframe, () => {
    const win = sturmIframe.contentWindow;
    if (!win) return;
    try {
      if (typeof win[fnName] === "function") {
        win[fnName](...args);
        return;
      }
    } catch (err) {
      // Fallback to postMessage when running over local file:// protocol
    }
    try {
      win.postMessage({ __calciumSturmCall: true, fn: fnName, args: args }, "*");
    } catch (err2) { }
  });
}

window.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || !data.__calciumParentCall) return;
  const fn = window[data.fn];
  if (typeof fn === "function") {
    fn(...(data.args || []));
  }
});

window.showSturmOverlay = function () {
  if (!sturmOverlay) return;
  ensureIframeLoaded(sturmIframe);
  sturmOverlay.style.opacity = "1";
  sturmOverlay.style.pointerEvents = "auto";
  if (sturmIframe) sturmIframe.style.pointerEvents = "auto";
};

window.hideSturmOverlay = function () {
  if (!sturmOverlay) return;
  sturmOverlay.style.opacity = "0";
  sturmOverlay.style.pointerEvents = "none";
  if (sturmIframe) sturmIframe.style.pointerEvents = "none";
};

window.hideSturmOverlay();

window.toggleBrowserFullscreen = function () {
  try {
    if (!document.fullscreenElement) {
      const p = document.documentElement.requestFullscreen();
      if (p && typeof p.catch === "function") p.catch(() => { });
    } else if (document.exitFullscreen) {
      const p = document.exitFullscreen();
      if (p && typeof p.catch === "function") p.catch(() => { });
    }
  } catch (e) { }
};

window.exitFullscreenIfNeeded = function () {
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      const p = document.exitFullscreen();
      if (p && typeof p.catch === "function") p.catch(() => { });
    }
  } catch (e) { }
};

window._calciumCurrentRoomCode = (localStorage.getItem("calcium_active_room") || "").trim();

window.clearRoomUrlParams = function () {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has("room") || url.searchParams.has("pwd")) {
      url.searchParams.delete("room");
      url.searchParams.delete("pwd");
      window.history.replaceState({}, document.title, url.pathname + (url.search || "") + url.hash);
    }
  } catch (e) { }
};

window.notifyActiveRoomState = function (roomCode) {
  window._calciumCurrentRoomCode = (roomCode || "").trim();
  const floatingWidget = document.getElementById("floatingCallWidget");
  const floatingLabel = document.getElementById("floatingRoomLabel");
  try {
    localStorage.setItem("calcium_active_room", window._calciumCurrentRoomCode);
  } catch (e) { }
  if (!window._calciumCurrentRoomCode) {
    window.clearRoomUrlParams();
    if (floatingWidget) floatingWidget.style.display = "none";
    syncTabCallAlertState();
  } else {
    if (floatingLabel) floatingLabel.textContent = `Room ${window._calciumCurrentRoomCode}`;
    ensureCallMonitorRunning();
  }
};

window.isUserAlreadyInRoom = function () {
  if (window._calciumCurrentRoomCode && typeof window._calciumCurrentRoomCode === "string" && window._calciumCurrentRoomCode.trim()) {
    return true;
  }
  try {
    const stored = localStorage.getItem("calcium_active_room");
    if (stored && typeof stored === "string" && stored.trim() && stored.trim().startsWith("CA-")) {
      window._calciumCurrentRoomCode = stored.trim();
      return true;
    }
  } catch (e) { }
  try {
    if (isIframeLoaded(sturmIframe) && sturmIframe.contentWindow) {
      const w = sturmIframe.contentWindow;
      if (w && w.activeRoomCode && typeof w.activeRoomCode === "string" && w.activeRoomCode.trim()) {
        window._calciumCurrentRoomCode = w.activeRoomCode.trim();
        return true;
      }
    }
  } catch (e) { }
  return false;
};

window.isCallOrChatActive = function () {
  if (typeof window.isUserAlreadyInRoom === "function" && window.isUserAlreadyInRoom()) {
    return true;
  }
  if (window._calciumCurrentRoomCode && String(window._calciumCurrentRoomCode).trim()) {
    return true;
  }
  try {
    const storedRoom = localStorage.getItem("calcium_active_room");
    if (storedRoom && storedRoom.trim() && storedRoom.trim().startsWith("CA-")) {
      return true;
    }
  } catch (e) { }

  try {
    if (isIframeLoaded(sturmIframe) && sturmIframe.contentWindow) {
      const sw = sturmIframe.contentWindow;
      if (sw.activeRoomCode || sw.localStream || (sw.authenticatedPeers && sw.authenticatedPeers.size > 0)) {
        return true;
      }
    }
  } catch (e) { }

  try {
    const frIframe = document.getElementById("friendsModeIframe");
    if (isIframeLoaded(frIframe) && frIframe.contentWindow) {
      const fw = frIframe.contentWindow;
      if (fw.selectedFriendUid || (fw.peerConnections && Object.keys(fw.peerConnections).length > 0)) {
        return true;
      }
    }
    if (friendsOverlay && (friendsOverlay.classList.contains("rm-active") || friendsOverlay.classList.contains("rm-visible"))) {
      return true;
    }
  } catch (e) { }

  return false;
};

window.addEventListener("beforeunload", function (event) {
  if (typeof window.isCallOrChatActive === "function" && window.isCallOrChatActive()) {
    event.preventDefault();
    event.returnValue = "You have an active study call or chat session open. Are you sure you want to close this tab?";
    return event.returnValue;
  }
});

const ORIGINAL_PAGE_TITLE = document.title;
let titleFlashTimer = null;
let isTitleFlashing = false;
let callMonitorTimer = null;

function startTabCallAlertTitle() {
  if (isTitleFlashing) return;
  isTitleFlashing = true;
  let toggle = false;
  titleFlashTimer = setInterval(() => {
    if (!window.isCallOrChatActive()) {
      stopTabCallAlertTitle();
      return;
    }
    document.title = toggle
      ? "🔴 CALL IN PROGRESS - DO NOT CLOSE!"
      : "⚠️ CALL WILL END IF TAB CLOSES | Calcium Notes";
    toggle = !toggle;
  }, 1400);
}

function stopTabCallAlertTitle() {
  if (titleFlashTimer) {
    clearInterval(titleFlashTimer);
    titleFlashTimer = null;
  }
  isTitleFlashing = false;
  document.title = ORIGINAL_PAGE_TITLE;
}

function syncTabCallAlertState() {
  if (window.isCallOrChatActive()) {
    startTabCallAlertTitle();
    return true;
  }
  if (isTitleFlashing) {
    stopTabCallAlertTitle();
  }
  return false;
}

function ensureCallMonitorRunning() {
  syncTabCallAlertState();
  if (callMonitorTimer) return;
  callMonitorTimer = setInterval(() => {
    const active = syncTabCallAlertState();
    const frLoaded = isIframeLoaded(document.getElementById("friendsModeIframe"));
    const stLoaded = isIframeLoaded(sturmIframe);
    if (!active && !frLoaded && !stLoaded) {
      clearInterval(callMonitorTimer);
      callMonitorTimer = null;
    }
  }, 2000);
}

window.joinStudyRoomWithFriend = function (roomCode) {
  if (!roomCode) return;
  window.closeFriendsModal();
  window.quickJoinPublicRoom(roomCode);
};

window.openSquadModal = function (fromUserGesture = true, targetRoomCode = "") {
  if (targetRoomCode && typeof targetRoomCode === "string" && targetRoomCode.trim()) {
    window.quickJoinPublicRoom(targetRoomCode.trim());
    return;
  }
  if (window.isUserAlreadyInRoom()) {
    hideLobby();
    window.showSturmOverlay();
    callSturm("openSquadModal", false);
    const floatingWidget = document.getElementById("floatingCallWidget");
    if (floatingWidget) floatingWidget.style.display = "none";
  } else {
    showLobby();
  }
};

window.onRoomMinimized = function (info) {
  window.hideSturmOverlay();
  const floatingWidget = document.getElementById("floatingCallWidget");
  const floatingLabel = document.getElementById("floatingRoomLabel");
  const statusEl = document.getElementById("floatingSpeakingStatus");
  if (info && info.activeRoomCode) {
    window._calciumCurrentRoomCode = info.activeRoomCode.trim();
    try { localStorage.setItem("calcium_active_room", window._calciumCurrentRoomCode); } catch (e) { }
    if (floatingLabel) floatingLabel.textContent = `Room ${window._calciumCurrentRoomCode}`;
    ensureCallMonitorRunning();
  }
  if (statusEl && info) {
    statusEl.textContent = info.count ? `👥 ${info.count} studying` : "Live Study Room";
  }
  if (floatingWidget) {
    floatingWidget.style.display = "flex";
  }
};

window.closeSquadModal = function () {
  window.exitFullscreenIfNeeded && window.exitFullscreenIfNeeded();
  if (isIframeLoadingOrLoaded(sturmIframe)) {
    callSturm("closeSquadModal");
  }
  window.hideSturmOverlay();
  hideLobby();
};

window.openShareModal = function () {
  window.showSturmOverlay();
  callSturm("openShareModal");
};

window.closeShareModal = function () {
  window.exitFullscreenIfNeeded && window.exitFullscreenIfNeeded();
  if (isIframeLoadingOrLoaded(sturmIframe)) {
    callSturm("closeShareModal");
  }
  window.hideSturmOverlay();
};

window.openProfileModal = function () {
  window.showSturmOverlay();
  callSturm("openProfileModal");
};

window.closeProfileModal = function () {
  window.exitFullscreenIfNeeded && window.exitFullscreenIfNeeded();
  if (isIframeLoadingOrLoaded(sturmIframe)) {
    callSturm("closeProfileModal");
  }
  window.hideSturmOverlay();
};

function updateTopBarExamStatsBadge() {
  const badge = document.getElementById("topBarExamStatsBadge");
  if (!badge) return;
  let results = [];
  try {
    results = JSON.parse(localStorage.getItem("calcium_spom_results") || "[]");
  } catch (e) { }
  if (results.length > 0) {
    const total = results.length;
    const passed = results.filter((r) => r.status === "PASS" || (Number(r.percentage) || 0) >= 50).length;
    const passRate = Math.round((passed / total) * 100);
    badge.style.display = "inline-block";
    badge.innerText = `📊 ${total} Exams • ${passRate}% Pass`;
  } else {
    badge.style.display = "none";
  }
}

window.syncTopBarProfileFromSturm = function (profile) {
  const p = profile || {};
  if (p.name) localStorage.setItem("calcium_user_name", p.name);
  if (p.level) localStorage.setItem("calcium_ca_level", p.level);
  if (Object.keys(p).length > 0) {
    localStorage.setItem("calcium_user_profile_v1", JSON.stringify(p));
  }

  const name = (p.name || localStorage.getItem("calcium_user_name") || "CA Aspirant").trim() || "CA Aspirant";
  const level = (p.level || localStorage.getItem("calcium_ca_level") || "final").toUpperCase();
  const mood = p.moodEmoji || "🔥";
  const avatar = p.avatar || "";

  const topInput = document.getElementById("topBarUserName");
  if (topInput) topInput.value = name;
  const nameEl = document.getElementById("topBarProfileName");
  if (nameEl) nameEl.textContent = name;
  const lvlEl = document.getElementById("topBarProfileLevel");
  if (lvlEl) lvlEl.textContent = `CA ${level}`;
  updateTopBarExamStatsBadge();
  const moodEl = document.getElementById("topBarProfileMood");
  if (moodEl) moodEl.textContent = mood;

  const imgEl = document.getElementById("topBarAvatarImg");
  const initEl = document.getElementById("topBarAvatarInitials");
  if (imgEl && initEl) {
    if (avatar) {
      imgEl.src = avatar;
      imgEl.style.display = "block";
      initEl.style.display = "none";
    } else {
      imgEl.style.display = "none";
      initEl.style.display = "block";
      initEl.textContent = name.split(" ").map((w) => w[0]).join("").substring(0, 2).toUpperCase() || "👤";
    }
  }

  syncReadIframeTracker();
  window.syncPlanIframeFromReadRoom();
};

window.refreshAllIframesAfterImport = function (importedStorage) {
  try {
    if (importedStorage && typeof importedStorage === "object") {
      Object.entries(importedStorage).forEach(([k, v]) => {
        if (v !== null && v !== undefined) {
          localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
        }
      });
    }
    let storedProf = {};
    try { storedProf = JSON.parse(localStorage.getItem("calcium_user_profile_v1") || "{}"); } catch (e) { }
    window.syncTopBarProfileFromSturm(storedProf);
    hydrateBadgesFromStorage();

    const readIframe = document.getElementById("readModeIframe");
    if (isIframeLoaded(readIframe) && readIframe.contentWindow) readIframe.contentWindow.location.reload();

    const planIframe = document.getElementById("planModeIframe");
    if (isIframeLoaded(planIframe) && planIframe.contentWindow) planIframe.contentWindow.location.reload();

    const friendsIframe = document.getElementById("friendsModeIframe");
    if (isIframeLoaded(friendsIframe) && friendsIframe.contentWindow) friendsIframe.contentWindow.location.reload();
  } catch (e) { }
};

window.saveDisplayName = function (val) {
  const clean = (val || "").trim() || "CA Aspirant";
  localStorage.setItem("calcium_user_name", clean);
  const topInput = document.getElementById("topBarUserName");
  if (topInput && document.activeElement !== topInput) topInput.value = clean;
  const nameEl = document.getElementById("topBarProfileName");
  if (nameEl) nameEl.textContent = clean;
  if (isIframeLoadingOrLoaded(sturmIframe)) {
    callSturm("saveDisplayName", clean);
  }
};

window.syncTopBarNameFromSturm = function (val) {
  const clean = (val || "").trim() || "CA Aspirant";
  const topInput = document.getElementById("topBarUserName");
  if (topInput && document.activeElement !== topInput) topInput.value = clean;
  const nameEl = document.getElementById("topBarProfileName");
  if (nameEl) nameEl.textContent = clean;
};

window.syncSquadCountBadges = function (count) {
  ["topSquadCount", "rmHeaderSquadCount", "planHeaderSquadCount"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.textContent = count;
  });
};

window.updateAndBroadcastMyState = function () {
  if (isIframeLoadingOrLoaded(sturmIframe)) {
    callSturm("updateAndBroadcastMyState");
  }
};

window.pushPlanToSquad = function (plan, level) {
  callSturm("pushPlanToSquad", plan, level);
};

window.handleSharedFocusFromSturm = function (estimatedTime) {
  window.hideSturmOverlay();
  window.switchToReadMode();
  const readIframe = document.getElementById("readModeIframe");
  setTimeout(() => {
    ensureIframeLoaded(readIframe, (el) => {
      if (el && el.contentWindow && typeof el.contentWindow.syncAndStartTimer === "function") {
        el.contentWindow.syncAndStartTimer(estimatedTime);
      }
    });
  }, 400);
};

window.toggleAudio = function () { callSturm("toggleAudio"); };
window.toggleVideo = function () { callSturm("toggleVideo"); };
window.cycleVideoFilter = function () { callSturm("cycleVideoFilter"); };
window.leaveCall = function () {
  if (isIframeLoadingOrLoaded(sturmIframe)) {
    callSturm("leavePeerRoom");
  }
  window._calciumCurrentRoomCode = "";
  try { localStorage.setItem("calcium_active_room", ""); } catch (e) { }
  window.clearRoomUrlParams();
  const floatingWidget = document.getElementById("floatingCallWidget");
  if (floatingWidget) floatingWidget.style.display = "none";
  syncTabCallAlertState();
};

window.syncFloatingCallWidget = function (state) {
  const floatingWidget = document.getElementById("floatingCallWidget");
  const floatingMic = document.getElementById("floatingMicBtn");
  const floatingCam = document.getElementById("floatingCamBtn");
  const floatingLabel = document.getElementById("floatingRoomLabel");
  const statusEl = document.getElementById("floatingSpeakingStatus");
  if (!floatingWidget) return;

  if (state && typeof state.activeRoomCode === "string") {
    window._calciumCurrentRoomCode = state.activeRoomCode.trim();
    try { localStorage.setItem("calcium_active_room", window._calciumCurrentRoomCode); } catch (e) { }
    if (!window._calciumCurrentRoomCode) {
      window.clearRoomUrlParams();
      floatingWidget.style.display = "none";
      syncTabCallAlertState();
      return;
    }
  }

  const activeCode = (state && state.activeRoomCode) || window._calciumCurrentRoomCode;
  if (activeCode && activeCode.startsWith("CA-")) {
    floatingWidget.style.display = "flex";
    ensureCallMonitorRunning();
    if (floatingMic && state) {
      floatingMic.textContent = state.isAudioOn ? "🎤" : "🔇";
      floatingMic.className = `floating-btn ${state.isAudioOn ? "active" : "muted"}`;
    }
    if (floatingCam && state) {
      floatingCam.textContent = state.isVideoOn ? "📹" : "📷";
      floatingCam.className = `floating-btn ${state.isVideoOn ? "active" : "off"}`;
    }
    if (floatingLabel) {
      floatingLabel.textContent = `Room ${activeCode}`;
    }
    if (statusEl && state) {
      statusEl.textContent = state.speakingText || (state.count ? `👥 ${state.count} online` : "");
      statusEl.style.color = "#4ade80";
    }
  } else {
    floatingWidget.style.display = "none";
    syncTabCallAlertState();
  }
};

/* ═══════════════════════════════════════════════════════════════
   STUDY SQUAD LOBBY — Index.html parent-side logic
═══════════════════════════════════════════════════════════════════ */
let sqRoomPrivacyMode = "public";
let sqLivePublicRooms = {};
let sqPublicRoomsChannel = null;
let sqPublicRoomsMqtt = null;
window.activeKnockingRoom = null;

window.switchSqLobbyTab = function (tab) {
  const tabHost = document.getElementById("sqTabHost");
  const tabJoin = document.getElementById("sqTabJoin");
  const paneHost = document.getElementById("sqPaneHost");
  const paneJoin = document.getElementById("sqPaneJoin");
  if (!tabHost || !tabJoin || !paneHost || !paneJoin) return;

  if (tab === "join") {
    tabJoin.classList.add("active");
    tabHost.classList.remove("active");
    paneJoin.classList.add("active");
    paneHost.classList.remove("active");
    const codeEl = document.getElementById("sqLobbyCode");
    if (codeEl) setTimeout(() => codeEl.focus(), 60);
  } else {
    tabHost.classList.add("active");
    tabJoin.classList.remove("active");
    paneHost.classList.add("active");
    paneJoin.classList.remove("active");
  }
};

window.setSqRoomPrivacy = function (mode) {
  sqRoomPrivacyMode = mode === "private" ? "private" : "public";
  const btnPub = document.getElementById("sqPrivacyBtnPublic");
  const btnPriv = document.getElementById("sqPrivacyBtnPrivate");
  const hintEl = document.getElementById("sqPrivacyHint");
  if (btnPub && btnPriv) {
    if (sqRoomPrivacyMode === "public") {
      btnPub.classList.add("active");
      btnPriv.classList.remove("active");
      if (hintEl) hintEl.innerHTML = "🌐 Listed in public rooms above for any CA student to discover.";
    } else {
      btnPriv.classList.add("active");
      btnPub.classList.remove("active");
      if (hintEl) hintEl.innerHTML = "🔒 Hidden from public directory. Only friends with direct code/link can join.";
    }
  }
};

function showLobby(focusCode = false) {
  const overlay = document.getElementById("squadLobbyOverlay");
  if (!overlay) return;
  const savedName = localStorage.getItem("calcium_user_name") || "";
  const nameEl = document.getElementById("sqLobbyName");
  if (nameEl && savedName) nameEl.value = savedName;
  const codeEl = document.getElementById("sqLobbyCode");
  if (codeEl) {
    codeEl.value = "";
    codeEl.classList.remove("sq-error");
  }
  const pwdJoinEl = document.getElementById("sqLobbyJoinPassword");
  if (pwdJoinEl) pwdJoinEl.value = "";
  const pwdCreateEl = document.getElementById("sqLobbyCreatePassword");
  if (pwdCreateEl) pwdCreateEl.value = "";

  window.setSqRoomPrivacy("public");
  window.activeKnockingRoom = null;

  if (focusCode) {
    window.switchSqLobbyTab("join");
  } else {
    window.switchSqLobbyTab("host");
  }

  overlay.classList.add("lobby-visible");
  initSqPublicRoomsDiscovery();
  refreshPublicRoomsUI();

  setTimeout(() => {
    if (focusCode && codeEl) {
      codeEl.focus();
    } else if (nameEl && !nameEl.value) {
      nameEl.focus();
    }
  }, 80);
}

window.hideLobby = function () {
  const overlay = document.getElementById("squadLobbyOverlay");
  if (overlay) overlay.classList.remove("lobby-visible");
  if (window.activePublicCardPwds) window.activePublicCardPwds.clear();
  clearTimeout(window._pendingLobbyRefreshTimer);
  if (window._sqPublicPruneTimer) {
    clearInterval(window._sqPublicPruneTimer);
    window._sqPublicPruneTimer = null;
  }
};

window.sqLobbyNameChange = function (val) {
  const clean = (val || "").trim() || "CA Aspirant";
  localStorage.setItem("calcium_user_name", clean);
  if (isIframeLoadingOrLoaded(sturmIframe)) {
    callSturm("saveDisplayName", val);
  }
};

window.sqLobbyStart = function () {
  const nameEl = document.getElementById("sqLobbyName");
  if (nameEl && nameEl.value.trim()) {
    sqLobbyNameChange(nameEl.value.trim());
  }
  const pwdEl = document.getElementById("sqLobbyCreatePassword");
  const pwd = pwdEl ? pwdEl.value.trim() : "";

  hideLobby();
  window.showSturmOverlay();
  callSturm("openSquadModal", false);
  callSturm("setLobbyRoomPassword", pwd);
  callSturm("setLobbyRoomPrivacy", sqRoomPrivacyMode);
  callSturm("startOrCreateMeetRoom");
  ensureCallMonitorRunning();
};

window.sqLobbyJoin = function () {
  const nameEl = document.getElementById("sqLobbyName");
  if (nameEl && nameEl.value.trim()) sqLobbyNameChange(nameEl.value.trim());

  const codeEl = document.getElementById("sqLobbyCode");
  const raw = codeEl ? codeEl.value.trim() : "";
  const pwdEl = document.getElementById("sqLobbyJoinPassword");
  let pwd = pwdEl ? pwdEl.value.trim() : "";

  if (!raw) {
    if (codeEl) {
      codeEl.classList.add("sq-error");
      codeEl.focus();
      setTimeout(() => codeEl.classList.remove("sq-error"), 1600);
    }
    return;
  }

  let code = raw;
  if (raw.includes("room=")) {
    try {
      const u = new URL(raw);
      code = u.searchParams.get("room") || raw;
      if (!pwd && u.searchParams.get("pwd")) {
        pwd = u.searchParams.get("pwd");
      }
    } catch (e) {
      code = raw.split("room=")[1].split("&")[0];
    }
  }
  code = code.trim().toUpperCase();
  if (/^\d{3,6}$/.test(code)) {
    code = "CA-" + code;
  }

  window._calciumCurrentRoomCode = code;
  try { localStorage.setItem("calcium_active_room", code); } catch (e) { }

  hideLobby();
  window.showSturmOverlay();
  callSturm("openSquadModal", false);
  callSturm("joinPeerRoomDirect", code, pwd);
  ensureCallMonitorRunning();
};

function connectMqttDiscoveryIfReady() {
  if (sqPublicRoomsMqtt || typeof mqtt === "undefined") return false;
  try {
    const brokerUrl = "wss://broker.emqx.io:8084/mqtt";
    sqPublicRoomsMqtt = mqtt.connect(brokerUrl, {
      clientId: "calcium_lobby_" + Math.random().toString(36).substring(2, 9),
      clean: true,
      connectTimeout: 6000,
      reconnectPeriod: 5000,
    });
    sqPublicRoomsMqtt.on("connect", () => {
      sqPublicRoomsMqtt.subscribe("calcium_notes/study_squad/v1/public_rooms", { qos: 0 });
    });
    sqPublicRoomsMqtt.on("message", (topic, message) => {
      try {
        const payload = JSON.parse(message.toString());
        handlePublicRoomBroadcast(payload);
      } catch (err) { }
    });
    return true;
  } catch (e) {
    console.warn("MQTT init notice:", e);
    return false;
  }
}

function initSqPublicRoomsDiscovery() {
  try {
    const cached = JSON.parse(localStorage.getItem("calcium_public_rooms_v1") || "{}");
    const now = Date.now();
    Object.keys(cached).forEach((k) => {
      if (cached[k] && now - (cached[k].updatedAt || 0) < 12000) {
        sqLivePublicRooms[k] = cached[k];
      }
    });
  } catch (e) { }

  if (!sqPublicRoomsChannel && typeof BroadcastChannel !== "undefined") {
    try {
      sqPublicRoomsChannel = new BroadcastChannel("calcium_public_study_rooms");
      sqPublicRoomsChannel.onmessage = (evt) => {
        handlePublicRoomBroadcast(evt.data);
      };
    } catch (e) { }
  }

  if (!window._sqPublicStorageAttached) {
    window._sqPublicStorageAttached = true;
    window.addEventListener("storage", (e) => {
      if (e.key === "calcium_public_rooms_v1") {
        try {
          const fresh = JSON.parse(e.newValue || "{}");
          sqLivePublicRooms = Object.assign({}, fresh);
          refreshPublicRoomsUI();
        } catch (err) { }
      }
    });
  }

  if (!connectMqttDiscoveryIfReady() && !window._sqMqttRetryTimer) {
    let attempts = 0;
    window._sqMqttRetryTimer = setInterval(() => {
      attempts++;
      if (connectMqttDiscoveryIfReady() || attempts >= 15) {
        clearInterval(window._sqMqttRetryTimer);
        window._sqMqttRetryTimer = null;
      }
    }, 400);
  }

  if (!window._sqPublicPruneTimer) {
    window._sqPublicPruneTimer = setInterval(() => {
      pruneStalePublicRooms();
    }, 3000);
  }
}

function handlePublicRoomBroadcast(payload) {
  if (!payload || !payload.roomCode) return;
  if (payload.type === "PUBLIC_ROOM_PULSE") {
    sqLivePublicRooms[payload.roomCode] = {
      roomCode: payload.roomCode,
      hostName: payload.hostName || "CA Aspirant",
      hasPassword: !!payload.hasPassword,
      memberCount: payload.memberCount || 1,
      updatedAt: Date.now(),
    };
    refreshPublicRoomsUI();
  } else if (payload.type === "PUBLIC_ROOM_REMOVE") {
    delete sqLivePublicRooms[payload.roomCode];
    refreshPublicRoomsUI();
  }
}

function pruneStalePublicRooms(autoRefresh = true) {
  const now = Date.now();
  let changed = false;
  Object.keys(sqLivePublicRooms).forEach((code) => {
    if (now - (sqLivePublicRooms[code].updatedAt || 0) > 11000) {
      delete sqLivePublicRooms[code];
      if (window.activePublicCardPwds) window.activePublicCardPwds.delete(code);
      changed = true;
    }
  });
  if (changed && autoRefresh) refreshPublicRoomsUI();
  return changed;
}

window.copyPublicRoomCode = function (code, btn) {
  try {
    navigator.clipboard.writeText(code);
    if (btn) {
      const orig = btn.innerHTML;
      btn.innerHTML = "✓";
      setTimeout(() => { btn.innerHTML = orig; }, 1200);
    }
  } catch (e) { }
};

window.refreshPublicRoomsUI = function (force = false) {
  const listEl = document.getElementById("sqPublicRoomsList");
  const countEl = document.getElementById("sqPublicRoomsCount");
  if (!listEl) return;

  window.activePublicCardPwds = window.activePublicCardPwds || new Set();

  const activeEl = document.activeElement;
  const isInputActive = activeEl && (
    (activeEl.id && activeEl.id.startsWith("sqCardPwdInput_")) ||
    (listEl.contains(activeEl) && activeEl.tagName === "INPUT")
  );

  if (!force && isInputActive) {
    clearTimeout(window._pendingLobbyRefreshTimer);
    window._pendingLobbyRefreshTimer = setTimeout(() => {
      refreshPublicRoomsUI(false);
    }, 3000);
    return;
  }

  pruneStalePublicRooms(false);

  const currentInputValues = {};
  listEl.querySelectorAll('input[id^="sqCardPwdInput_"]').forEach((inp) => {
    const c = inp.id.replace("sqCardPwdInput_", "");
    if (inp.value) {
      currentInputValues[c] = inp.value;
    }
  });

  let focusedId = null;
  let selStart = null;
  let selEnd = null;
  if (isInputActive && activeEl && activeEl.id) {
    focusedId = activeEl.id;
    try {
      selStart = activeEl.selectionStart;
      selEnd = activeEl.selectionEnd;
    } catch (e) { }
  }

  const roomCodes = Object.keys(sqLivePublicRooms);
  if (countEl) countEl.textContent = roomCodes.length;

  if (roomCodes.length === 0) {
    listEl.innerHTML = `
      <div class="sq-no-rooms-card">
        <div class="sq-no-rooms-icon">📡</div>
        <div class="sq-no-rooms-txt">No public study rooms live right now.<br>Host one below to study with peers!</div>
      </div>
    `;
    return;
  }

  let html = "";
  roomCodes.forEach((code) => {
    const room = sqLivePublicRooms[code];
    const isKnocking = window.activeKnockingRoom === code;
    const hostNameSafe = escapeHtml(room.hostName || "Host");
    const badgeHtml = room.hasPassword
      ? `<span class="sq-room-badge-locked">🔒 Protected</span>`
      : `<span class="sq-room-badge-free">🔓 Open</span>`;

    let actionHtml = "";
    if (!room.hasPassword) {
      actionHtml = `
        <div class="sq-room-card-actions">
          <button type="button" class="sq-btn-direct-join" onclick="quickJoinPublicRoom('${code}')">
            🚀 Join Room
          </button>
        </div>
      `;
    } else if (isKnocking) {
      actionHtml = `
        <div class="sq-knock-waiting-box">
          <span>⏳ Request sent... Waiting for host</span>
          <button type="button" class="sq-knock-cancel-btn" onclick="cancelKnockFromLobby()">Cancel</button>
        </div>
      `;
    } else {
      const isPwdOpen = !!(window.activePublicCardPwds && window.activePublicCardPwds.has(code));
      const savedVal = currentInputValues[code] || "";
      const savedValSafe = escapeHtml(savedVal);
      actionHtml = `
        <div class="sq-room-card-actions">
          <button type="button" class="sq-btn-pwd-join" onclick="togglePublicCardPwd('${code}')">
            🔑 Password
          </button>
          <button type="button" class="sq-btn-ask-join" onclick="quickKnockPublicRoom('${code}', '${hostNameSafe}')">
            🙋 Ask to Join
          </button>
        </div>
        <div id="sqCardPwd_${code}" class="sq-card-pwd-inline" style="display:${isPwdOpen ? "flex" : "none"};">
          <input type="password" id="sqCardPwdInput_${code}" placeholder="Enter room password..."
            value="${savedValSafe}"
            onkeydown="if(event.key==='Enter') submitPublicCardPwd('${code}')" />
          <button type="button" onclick="submitPublicCardPwd('${code}')">Enter</button>
        </div>
      `;
    }

    html += `
      <div class="sq-room-card" id="sqCard_${code}">
        <div class="sq-room-card-top">
          <div class="sq-room-card-host">
            <span>👤</span>
            <span>${hostNameSafe}</span>
          </div>
          <div class="sq-room-card-code-wrap">
            <span class="sq-room-card-code">${code}</span>
            <button type="button" class="sq-room-card-copy-btn" onclick="copyPublicRoomCode('${code}', this)" title="Copy Room Code">📋</button>
          </div>
        </div>
        <div class="sq-room-card-meta">
          <span>👥 ${room.memberCount || 1} online</span>
          <span>•</span>
          ${badgeHtml}
        </div>
        ${actionHtml}
      </div>
    `;
  });

  listEl.innerHTML = html;

  Object.keys(currentInputValues).forEach((c) => {
    const inp = document.getElementById("sqCardPwdInput_" + c);
    if (inp && currentInputValues[c]) {
      inp.value = currentInputValues[c];
    }
  });

  if (focusedId) {
    const toFocus = document.getElementById(focusedId);
    if (toFocus) {
      toFocus.focus();
      if (selStart !== null && selEnd !== null) {
        try { toFocus.setSelectionRange(selStart, selEnd); } catch (e) { }
      }
    }
  }
};

function escapeHtml(str) {
  return (str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

window.quickJoinPublicRoom = function (code) {
  const nameEl = document.getElementById("sqLobbyName");
  if (nameEl && nameEl.value.trim()) sqLobbyNameChange(nameEl.value.trim());

  window._calciumCurrentRoomCode = code;
  try { localStorage.setItem("calcium_active_room", code); } catch (e) { }

  hideLobby();
  window.showSturmOverlay();
  callSturm("openSquadModal", false);
  callSturm("joinPeerRoomDirect", code, "");
  ensureCallMonitorRunning();
};

window.togglePublicCardPwd = function (code) {
  window.activePublicCardPwds = window.activePublicCardPwds || new Set();
  const box = document.getElementById("sqCardPwd_" + code);
  if (!box) return;
  const isOpen = box.style.display !== "none";
  if (isOpen) {
    box.style.display = "none";
    window.activePublicCardPwds.delete(code);
  } else {
    box.style.display = "flex";
    window.activePublicCardPwds.add(code);
    const inp = document.getElementById("sqCardPwdInput_" + code);
    if (inp) {
      setTimeout(() => {
        inp.focus();
        try { inp.select(); } catch (e) { }
      }, 30);
    }
  }
};

window.submitPublicCardPwd = function (code) {
  const inp = document.getElementById("sqCardPwdInput_" + code);
  const pwd = inp ? inp.value.trim() : "";
  if (!pwd) {
    if (inp) {
      inp.classList.add("sq-error");
      inp.focus();
      setTimeout(() => inp.classList.remove("sq-error"), 1200);
    }
    return;
  }
  if (window.activePublicCardPwds) {
    window.activePublicCardPwds.delete(code);
  }
  const nameEl = document.getElementById("sqLobbyName");
  if (nameEl && nameEl.value.trim()) sqLobbyNameChange(nameEl.value.trim());

  window._calciumCurrentRoomCode = code;
  try { localStorage.setItem("calcium_active_room", code); } catch (e) { }

  hideLobby();
  window.showSturmOverlay();
  callSturm("openSquadModal", false);
  callSturm("joinPeerRoomDirect", code, pwd);
  ensureCallMonitorRunning();
};

window.quickKnockPublicRoom = function (code) {
  const nameEl = document.getElementById("sqLobbyName");
  const myName = nameEl && nameEl.value.trim() ? nameEl.value.trim() : localStorage.getItem("calcium_user_name") || "CA Aspirant";
  sqLobbyNameChange(myName);

  window.activeKnockingRoom = code;
  refreshPublicRoomsUI(true);

  callSturm("requestKnockRoom", code, myName);
};

window.cancelKnockFromLobby = function () {
  window.activeKnockingRoom = null;
  if (isIframeLoadingOrLoaded(sturmIframe)) {
    callSturm("cancelKnockRequest");
  }
  refreshPublicRoomsUI(true);
};

window.onKnockAccepted = function () {
  window.activeKnockingRoom = null;
  hideLobby();
  window.showSturmOverlay();
  callSturm("openSquadModal", false);
  ensureCallMonitorRunning();
};

window.onKnockDeclined = function (roomCode) {
  if (!window.activeKnockingRoom) return;
  window.activeKnockingRoom = null;
  refreshPublicRoomsUI(true);
  alert(`The host of room ${roomCode} declined your join request.`);
};

window.onKnockRequestReceived = function () {
  window.showSturmOverlay();
  callSturm("openSquadModal", false);
};

window.showSquadLobby = function () { showLobby(true); };

function initSquadEngine() {
  let savedProf = {};
  try {
    savedProf = JSON.parse(localStorage.getItem("calcium_user_profile_v1") || "{}");
  } catch (e) { }
  window.syncTopBarProfileFromSturm(savedProf);
  hydrateBadgesFromStorage();

  const params = new URLSearchParams(window.location.search);
  const rParam = params.get("room");
  const pParam = params.get("pwd");
  if (rParam) {
    window.showSturmOverlay();
    callSturm("openSquadModal", false);
    if (pParam) {
      callSturm("setLobbyJoinPassword", pParam);
    }
    ensureCallMonitorRunning();
  } else {
    try { localStorage.setItem("calcium_active_room", ""); } catch (e) { }
    window._calciumCurrentRoomCode = "";
  }
}

window.addEventListener("storage", (e) => {
  if (!e.key) return;
  if (e.key === "calcium_user_profile_v1" || e.key === "calcium_spom_results") {
    try {
      const savedProf = JSON.parse(localStorage.getItem("calcium_user_profile_v1") || "{}");
      window.syncTopBarProfileFromSturm(savedProf);
    } catch (err) { }
  }
  if (e.key.startsWith("calcium_friends_list_") || e.key === "calcium_squad_roster") {
    hydrateBadgesFromStorage();
  }
});

/* ==========================================================
   KOYEB-STYLE RESPONSIVE NAVBAR & TODESKTOP NAV CONTROLLER
========================================================== */
window.toggleProductsDropdown = function (e) {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  const wrap = document.getElementById("tdProductsDropdownWrap");
  const trigger = document.getElementById("tdProductsTrigger");
  if (!wrap) return;
  const isOpen = wrap.classList.toggle("open");
  if (trigger) trigger.setAttribute("aria-expanded", isOpen ? "true" : "false");
};

window.closeProductsDropdown = function () {
  const wrap = document.getElementById("tdProductsDropdownWrap");
  const trigger = document.getElementById("tdProductsTrigger");
  if (wrap) wrap.classList.remove("open");
  if (trigger) trigger.setAttribute("aria-expanded", "false");
};

window.closeMobileMenu = function () {
  const nav = document.getElementById("mainModeToggles");
  const icon = document.getElementById("menuToggleIcon");
  const btn = document.getElementById("menuToggleBtn");
  window.closeProductsDropdown();
  if (!nav) return;
  nav.classList.remove("nav-open");
  if (icon) icon.textContent = "☰";
  if (btn) btn.setAttribute("aria-expanded", "false");
};

window.toggleTopMenu = function () {
  const nav = document.getElementById("mainModeToggles");
  const icon = document.getElementById("menuToggleIcon");
  const btn = document.getElementById("menuToggleBtn");
  if (!nav) return;
  const isOpen = nav.classList.toggle("nav-open");
  if (icon) icon.textContent = isOpen ? "✕" : "☰";
  if (btn) btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
};

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    window.closeMobileMenu();
    window.closeProductsDropdown();
  }
});

document.addEventListener("click", (e) => {
  const nav = document.getElementById("mainModeToggles");
  const wrap = document.getElementById("tdProductsDropdownWrap");
  if (nav && nav.classList.contains("nav-open") && !nav.contains(e.target)) {
    window.closeMobileMenu();
  }
  if (wrap && !wrap.contains(e.target)) {
    window.closeProductsDropdown();
  }
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 980) {
    window.closeMobileMenu();
  } else {
    const pill = document.getElementById("tdNavHoverPill");
    if (pill) pill.style.opacity = "0";
  }
});

(function initTdSlidingPill() {
  function setup() {
    const container = document.getElementById("tdNavContainer");
    const pill = document.getElementById("tdNavHoverPill");
    if (!container || !pill) return;

    const items = container.querySelectorAll(".td-nav-item");

    function updatePillPosition(el) {
      if (!el || window.innerWidth <= 980) {
        pill.style.opacity = "0";
        return;
      }
      const cRect = container.getBoundingClientRect();
      const iRect = el.getBoundingClientRect();
      const left = iRect.left - cRect.left;
      const width = iRect.width;
      const height = iRect.height;
      const top = iRect.top - cRect.top;

      pill.style.width = width + "px";
      pill.style.height = height + "px";
      pill.style.transform = "translate(" + left + "px, " + top + "px)";
      pill.style.opacity = "1";
    }

    items.forEach((item) => {
      item.addEventListener("mouseenter", () => updatePillPosition(item));
      item.addEventListener("focus", () => updatePillPosition(item));
    });

    container.addEventListener("mouseleave", () => {
      pill.style.opacity = "0";
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setup);
  } else {
    setup();
  }
})();
