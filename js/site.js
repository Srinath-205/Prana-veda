/* Shared UI helpers for Prana Veda public pages (mobile nav, legal dialog, footer links). */

(function () {
  function initHeader() {
    const header = document.querySelector(".site-header");
    const toggle = document.querySelector(".nav-toggle");
    if (!header || !toggle) return;
    toggle.addEventListener("click", () => {
      const open = header.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "Close" : "Menu";
    });
  }

  function initLegalDialog() {
    const links = document.querySelectorAll("[data-legal]");
    if (!links.length) return;

    let dialog = document.getElementById("legal-dialog");
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.id = "legal-dialog";
      dialog.className = "pv-dialog";
      dialog.innerHTML =
        '<div class="dialog-inner">' +
        '<div class="dialog-head"><h2 id="legal-title"></h2><button type="button" class="dialog-close" data-close-dialog>Close</button></div>' +
        '<div id="legal-body" style="color:var(--muted);font-size:0.95rem;display:grid;gap:0.75rem;"></div>' +
        '<div class="dialog-actions"><button type="button" class="pv-btn small" data-close-dialog>Done</button></div>' +
        "</div>";
      document.body.appendChild(dialog);
      dialog.querySelectorAll("[data-close-dialog]").forEach((btn) => {
        btn.addEventListener("click", () => dialog.close());
      });
      dialog.addEventListener("click", (e) => {
        if (e.target === dialog) dialog.close();
      });
    }

    const content = {
      privacy: {
        title: "Privacy notice",
        paragraphs: [
          "This sample website runs completely in your browser. Any appointments, daily checklist ticks, profile edits, or inquiry entries are stored locally in your device storage and are not transmitted to an external server.",
          "In a live clinic deployment, patient health records and intake notes would be handled under applicable medical privacy regulations with encrypted storage."
        ]
      },
      terms: {
        title: "Terms of care",
        paragraphs: [
          "Therapy durations and fees listed on the Therapies page are per single session unless a multi-session pack is shown on a receipt. No referral is required for an initial evaluation.",
          "Appointments may be rescheduled or cancelled from the Patient Portal without charge before the day of the session."
        ]
      },
      disclaimer: {
        title: "Medical disclaimer",
        paragraphs: [
          "Naturopathy and yoga therapy at Prana Veda provide complementary, non-invasive support for digestion, mobility, rest, and lifestyle balance.",
          "They do not replace emergency, surgical, or urgent hospital medicine. Seek immediate medical care for acute chest pain, sudden weakness, high fever, or severe injury."
        ]
      }
    };

    links.forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const key = link.getAttribute("data-legal");
        const entry = content[key];
        if (!entry) return;
        dialog.querySelector("#legal-title").textContent = entry.title;
        dialog.querySelector("#legal-body").innerHTML = entry.paragraphs.map((p) => "<p style='margin:0'>" + p + "</p>").join("");
        dialog.showModal();
      });
    });
  }

  function updatePortalLinks() {
    if (!window.PranaVedaStore) return;
    const state = window.PranaVedaStore.loadState();
    const signedIn = Boolean(state.session && state.session.signedIn);

    const portalLinks = document.querySelectorAll("[data-portal-label]");
    portalLinks.forEach((link) => {
      if (signedIn) {
        link.textContent = "Patient dashboard";
        link.setAttribute("href", "dashboard.html");
      } else {
        link.textContent = "Patient portal";
        link.setAttribute("href", "login.html");
      }
    });

    /* Keep root attribute synced for flicker-free header visibility */
    document.documentElement.setAttribute("data-signed-in", signedIn ? "true" : "false");

    /* Hide header Login button once signed in; restore when signed out */
    document.querySelectorAll('.pv-header-actions a[href="login.html"]').forEach((btn) => {
      btn.hidden = signedIn;
    });
  }

  function initDropdowns() {
    document.querySelectorAll(".pv-dropdown").forEach((dd) => {
      const btn = dd.querySelector(".pv-dropdown-trigger");
      if (!btn) return;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const open = dd.classList.toggle("open");
        btn.setAttribute("aria-expanded", String(open));
      });
    });
    /* Close any open dropdown when clicking outside, and stop click inside dropdown menu from bubbling */
    document.querySelectorAll(".pv-dropdown").forEach((dd) => {
      const btn = dd.querySelector(".pv-dropdown-trigger");
      if (!btn) return;
      dd.addEventListener("click", (e) => e.stopPropagation());
    });
    document.addEventListener("click", () => {
      document.querySelectorAll(".pv-dropdown.open").forEach((dd) => {
        dd.classList.remove("open");
        const btn = dd.querySelector(".pv-dropdown-trigger");
        if (btn) btn.setAttribute("aria-expanded", "false");
      });
    });

    /* Collapse Home dropdown whenever mobile menu closes */
    const mBtn = document.getElementById("mobile-nav-btn");
    const header = document.getElementById("top-header");
    if (mBtn && header) {
      mBtn.addEventListener("click", () => {
        if (!header.classList.contains("nav-open")) {
          header.querySelectorAll(".pv-dropdown.open").forEach((dd) => {
            dd.classList.remove("open");
            const b = dd.querySelector(".pv-dropdown-trigger");
            if (b) b.setAttribute("aria-expanded", "false");
          });
        }
      });
    }
  }

  function initHeaderUtils() {
    const headerInner = document.querySelector(".pv-header-inner");
    const actions = headerInner && headerInner.querySelector(".pv-header-actions");
    if (!headerInner || !actions || headerInner.querySelector(".pv-header-utils")) return;

    const dirBtn = actions.querySelector("[data-dir-toggle]");
    const themeBtn = actions.querySelector("[data-theme-toggle]");
    if (!dirBtn && !themeBtn) return;

    const utils = document.createElement("div");
    utils.className = "pv-header-utils";
    if (dirBtn) utils.appendChild(dirBtn);
    if (themeBtn) utils.appendChild(themeBtn);
    headerInner.insertBefore(utils, actions);
  }

  function initScrollProgress() {
    if (document.querySelector(".scroll-progress")) return;
    const bar = document.createElement("div");
    bar.className = "scroll-progress";
    bar.setAttribute("aria-hidden", "true");
    bar.innerHTML = '<div class="scroll-progress-fill"></div>';
    document.body.prepend(bar);
    const fill = bar.querySelector(".scroll-progress-fill");
    const update = () => {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - doc.clientHeight);
      fill.style.width = Math.min(100, (window.scrollY / max) * 100).toFixed(1) + "%";
    };
    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  function initCareDock() {
    if (!window.PranaVedaStore) return;
    const path = (window.location.pathname || "").toLowerCase();
    if (path.endsWith("login.html") || path.endsWith("dashboard.html")) return;

    const existing = document.getElementById("care-dock");
    if (existing) existing.remove();

    const headerInner = document.querySelector(".pv-header-inner");
    if (!headerInner) return;

    const store = window.PranaVedaStore;
    const state = store.loadState();
    if (!state.session || !state.session.signedIn) return;

    const patient = state.patient || {};
    const name = patient.name || "Patient";
    const initials = name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "PV";

    const esc = (str) =>
      String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const plan = state.treatmentPlan || { currentDay: 0, totalDays: 1, title: "Care Plan", dailyChecklist: [] };
    const planPct = Math.max(0, Math.min(100, Math.round(((plan.currentDay || 0) / Math.max(1, plan.totalDays || 1)) * 100)));

    const tasks = Array.isArray(plan.dailyChecklist) ? plan.dailyChecklist : [];
    const doneTasks = tasks.filter((t) => t.done).length;
    const taskPct = tasks.length ? Math.round((doneTasks / tasks.length) * 100) : 0;

    const upcoming = (state.appointments || [])
      .filter((a) => a.status === "Confirmed" || a.status === "Scheduled")
      .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
    const next = upcoming[0];

    const r = 18;
    const circ = 2 * Math.PI * r;
    const offset = circ * (1 - planPct / 100);

    const dock = document.createElement("div");
    dock.id = "care-dock";
    dock.className = "pv-header-profile";
    dock.setAttribute("aria-label", "Account quick menu");

    dock.innerHTML =
      '<button type="button" class="care-dock-pill" id="care-dock-toggle" aria-expanded="false" aria-controls="care-dock-card" aria-label="' + esc(name) + ' account menu" title="' + esc(name) + " · " + planPct + '% plan progress">' +
      '<span class="care-dock-avatar" aria-hidden="true">' +
      '<svg class="care-dock-ring" viewBox="0 0 42 42"><circle class="ring-bg" cx="21" cy="21" r="' + r + '"/><circle class="ring-fg" cx="21" cy="21" r="' + r + '" stroke-dasharray="' + circ.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '"/></svg>' +
      '<span class="care-dock-initials">' + esc(initials) + "</span>" +
      (next ? '<span class="care-dock-dot"></span>' : "") +
      "</span>" +
      "</button>" +
      '<div class="care-dock-card" id="care-dock-card" role="dialog" aria-label="Quick care status" hidden>' +
      '<div class="care-dock-head">' +
      '<div><strong>' + esc(name) + '</strong><span class="tabular">ID: ' + esc(patient.uhid || "PV-8841") + "</span></div>" +
      '<button type="button" class="care-dock-close" id="care-dock-close" aria-label="Close account menu">×</button>' +
      "</div>" +
      '<div class="care-dock-block">' +
      '<span class="care-dock-label">Next appointment</span>' +
      (next
        ? "<strong>" + esc(next.therapyName) + "</strong>" +
          '<p class="tabular">' + esc(store.formatDisplayDate(next.date)) + " · " + esc(next.timeSlot) + "</p>" +
          "<p>" + esc(next.doctorName) + " · " + esc(next.room) + "</p>"
        : "<strong>No upcoming session</strong><p>Book your next therapy whenever you are ready.</p>") +
      "</div>" +
      '<div class="care-dock-block">' +
      '<div class="care-dock-row"><span class="care-dock-label">Today\'s checklist</span><strong class="tabular">' + doneTasks + " / " + tasks.length + " done</strong></div>" +
      '<div class="progress-track"><div class="progress-fill" style="width:' + taskPct + '%"></div></div>' +
      '<div class="care-dock-row" style="margin-block-start:0.55rem;"><span class="care-dock-label">Plan progress</span><strong class="tabular">Day ' + esc(plan.currentDay) + " / " + esc(plan.totalDays) + " (" + planPct + "%)</strong></div>" +
      '<div class="progress-track"><div class="progress-fill" style="width:' + planPct + '%"></div></div>' +
      "</div>" +
      '<div class="care-dock-actions">' +
      '<a class="pv-btn small" href="dashboard.html">Open Dashboard</a>' +
      '<a class="pv-btn outline small" href="dashboard.html#book">Book Therapy</a>' +
      "</div>" +
      '<div class="care-dock-foot">' +
      '<a href="dashboard.html#receipts">Receipts</a>' +
      '<a href="dashboard.html#treatment-plans">Full Plan</a>' +
      '<button type="button" class="care-dock-signout" id="care-dock-signout">Sign out</button>' +
      "</div>" +
      "</div>";

    headerInner.appendChild(dock);

    const toggle = dock.querySelector("#care-dock-toggle");
    const card = dock.querySelector("#care-dock-card");
    const closeBtn = dock.querySelector("#care-dock-close");
    const signOutBtn = dock.querySelector("#care-dock-signout");

    const setOpen = (open) => {
      card.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
      dock.classList.toggle("is-open", open);
    };

    toggle.addEventListener("click", (e) => {
      e.stopPropagation();
      setOpen(card.hidden);
    });
    closeBtn.addEventListener("click", () => {
      setOpen(false);
      toggle.focus();
    });
    document.addEventListener("click", (e) => {
      if (!card.hidden && !dock.contains(e.target)) setOpen(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !card.hidden) {
        setOpen(false);
        toggle.focus();
      }
    });
    signOutBtn.addEventListener("click", () => {
      store.signOut();
      document.documentElement.setAttribute("data-signed-in", "false");
      dock.remove();
      updatePortalLinks();
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initHeader();
    initHeaderUtils();
    initLegalDialog();
    updatePortalLinks();
    initDropdowns();
    initScrollProgress();
    initCareDock();
  });
})();
