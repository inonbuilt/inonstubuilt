// "View update" opens and scrolls to the notice. Handled on click because
// app.js resets this link's href and target every time the banner rotates.
(() => {
  const link = document.getElementById("updateLink");
  const notice = document.getElementById("noticeSection");
  if (!link || !notice) return;

  link.addEventListener("click", (e) => {
    e.preventDefault();
    notice.open = true;
    notice.scrollIntoView({ behavior: "smooth", block: "start" });
  });
})();

// Opens the Study Squad panel from the navbar link, the card, or a #study-squad-panel URL.
(() => {
  const panel = document.getElementById("study-squad-panel");
  if (!panel) return;

  const openPanel = () => {
    panel.open = true;
    panel.scrollIntoView({ block: "start" });
    panel.querySelector("summary")?.focus({ preventScroll: true });
  };

  document.querySelectorAll('a[href="#study-squad-panel"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      if (typeof window.closeMobileMenu === "function") window.closeMobileMenu();
      // replaceState keeps any ?room= invite parameters in the URL
      history.replaceState(history.state, "", "#study-squad-panel");
      openPanel();
    });
  });

  if (location.hash === "#study-squad-panel") openPanel();
})();