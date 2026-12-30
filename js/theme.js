/* Theme & direction persistence (Dark/Light + LTR/RTL left ↔ right toggle). */
(function () {
  const THEME_KEY = "pranaveda_theme_v1";
  const DIR_KEY = "pranaveda_dir_v1";
  const root = document.documentElement;

  function applyTheme(theme) {
    const valid = theme === "light" ? "light" : "dark";
    root.setAttribute("data-theme", valid);
    try {
      localStorage.setItem(THEME_KEY, valid);
    } catch {}
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      const next = valid === "dark" ? "light" : "dark";
      btn.setAttribute("aria-label", "Switch to " + next + " mode");
      btn.setAttribute("title", "Switch to " + next + " mode");
      btn.setAttribute("data-mode", valid);
      const sun = btn.querySelector(".icon-sun");
      const moon = btn.querySelector(".icon-moon");
      if (sun) {
        if (valid === "light") sun.setAttribute("hidden", "");
        else sun.removeAttribute("hidden");
      }
      if (moon) {
        if (valid === "dark") moon.setAttribute("hidden", "");
        else moon.removeAttribute("hidden");
      }
    });
  }

  function applyDir(dir) {
    const valid = dir === "rtl" ? "rtl" : "ltr";
    root.setAttribute("dir", valid);
    try {
      localStorage.setItem(DIR_KEY, valid);
    } catch {}
    document.querySelectorAll("[data-dir-toggle]").forEach((btn) => {
      btn.textContent = valid === "rtl" ? "LTR" : "RTL";
      btn.setAttribute("aria-pressed", String(valid === "rtl"));
      btn.setAttribute("title", valid === "rtl" ? "Switch layout left to right" : "Switch layout right to left");
      btn.setAttribute("aria-label", valid === "rtl" ? "Switch layout to left-to-right" : "Switch layout to right-to-left");
    });
  }

  let savedTheme = "dark";
  let savedDir = "ltr";
  let savedSignedIn = false;
  try {
    savedTheme = localStorage.getItem(THEME_KEY) || "dark";
    savedDir = localStorage.getItem(DIR_KEY) || "ltr";
    const portalRaw = localStorage.getItem("pranaveda_portal_state_v1");
    if (portalRaw) {
      const portalParsed = JSON.parse(portalRaw);
      savedSignedIn = Boolean(portalParsed && portalParsed.session && portalParsed.session.signedIn);
    }
  } catch {}
  root.setAttribute("data-theme", savedTheme === "light" ? "light" : "dark");
  root.setAttribute("dir", savedDir === "rtl" ? "rtl" : "ltr");
  root.setAttribute("data-signed-in", savedSignedIn ? "true" : "false");

  document.addEventListener("DOMContentLoaded", () => {
    applyTheme(root.getAttribute("data-theme"));
    applyDir(root.getAttribute("dir"));

    /* Enable smooth color transitions only after initial paint to stop navigation flicker */
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        root.classList.add("theme-ready");
      });
    });

    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark");
      });
    });

    document.querySelectorAll("[data-dir-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyDir(root.getAttribute("dir") === "rtl" ? "ltr" : "rtl");
      });
    });
  });

  window.PranaVedaTheme = { applyTheme, applyDir };
})();
