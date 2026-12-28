/* Interactive logic for the Prana Veda sample Patient Dashboard. */

(function () {
  const data = window.PRANAVEDA_DATA;
  const store = window.PranaVedaStore;

  let activeSection = "overview";
  let aptFilter = "all";
  let receiptFilter = "all";
  let receiptQuery = "";

  const params = new URLSearchParams(window.location.search);

  function resolveInitialSection() {
    const hash = (window.location.hash || "").replace("#", "").toLowerCase();
    if (hash === "book" || hash === "book-therapy") return "book";
    if (hash === "appointments") return "appointments";
    if (hash === "plans" || hash === "treatment-plans") return "plans";
    if (hash === "receipts") return "receipts";
    if (hash === "profile") return "profile";
    if (params.get("therapy") || params.get("doctor")) return "book";
    return "overview";
  }

  function showToast(type, message, actionHtml) {
    const el = document.getElementById("dash-toast");
    if (!el) return;
    el.hidden = false;
    el.className = "notice " + type;
    el.innerHTML = message + (actionHtml ? " " + actionHtml : "");
    el.querySelectorAll("[data-go]").forEach((btn) => {
      btn.addEventListener("click", () => navigate(btn.getAttribute("data-go")));
    });
  }

  function clearToast() {
    const el = document.getElementById("dash-toast");
    if (el) el.hidden = true;
  }

  function statusClass(status) {
    if (status === "Confirmed" || status === "Paid" || status === "Completed") return "ok";
    if (status === "Scheduled" || status === "Pending" || status === "In progress") return "warn";
    if (status === "Cancelled") return "bad";
    return "muted";
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function upcomingAppointments(state) {
    return state.appointments
      .filter((a) => a.status === "Confirmed" || a.status === "Scheduled")
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  function updateSidebarCounts(state) {
    const up = upcomingAppointments(state).length;
    document.getElementById("nav-upcoming-count").textContent = String(up);
    document.getElementById("nav-receipts-count").textContent = String(state.receipts.length);
  }

  function navigate(section, silentHash) {
    activeSection = section;
    document.querySelectorAll("[data-view]").forEach((el) => {
      el.hidden = el.getAttribute("data-view") !== section;
    });
    document.querySelectorAll("#dash-nav button").forEach((btn) => {
      if (btn.getAttribute("data-section") === section) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    });
    const shell = document.getElementById("dash-app-view");
    if (shell) shell.classList.remove("sidebar-open");
    const mToggle = document.getElementById("dash-mobile-toggle");
    if (mToggle) {
      mToggle.setAttribute("aria-expanded", "false");
      mToggle.textContent = "Menu";
    }
    if (!silentHash) {
      const targetHash = section === "plans" ? "#treatment-plans" : "#" + section;
      if (window.location.hash !== targetHash) {
        history.replaceState(null, "", targetHash + (window.location.search ? "" : ""));
      }
    }
    renderActive();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  /* ---- Render: Overview ---- */
  function renderOverview(state) {
    const up = upcomingAppointments(state);
    const next = up[0];
    const pct = Math.round((state.treatmentPlan.currentDay / state.treatmentPlan.totalDays) * 100);
    const paidTotal = state.receipts
      .filter((r) => r.status === "Paid")
      .reduce((sum, r) => sum + Number(r.amount || 0), 0);
    const pendingCount = state.receipts.filter((r) => r.status === "Pending").length;

    document.getElementById("overview-summary").innerHTML =
      '<div class="summary-cell">' +
      '<span class="summary-label">Upcoming Session</span>' +
      '<span class="summary-value">' +
      (next ? esc(store.formatDisplayDate(next.date).replace(", 2026", "").replace(", 2027", "")) : "None") +
      "</span>" +
      '<span class="summary-sub">' +
      (next ? esc(next.therapyName.split(" &")[0] + " · " + next.timeSlot) : "Book your next visit.") +
      "</span>" +
      "</div>" +
      '<div class="summary-cell">' +
      '<span class="summary-label">Plan Progress</span>' +
      '<span class="summary-value">' + pct + "%</span>" +
      '<span class="summary-sub">Day ' + state.treatmentPlan.currentDay + " of " + state.treatmentPlan.totalDays + "</span>" +
      '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
      "</div>" +
      '<div class="summary-cell">' +
      '<span class="summary-label">Active Doctor</span>' +
      '<span class="summary-value" style="font-size:1.55rem;">' + esc((store.getDoctor(state.patient.primaryDoctorId) || data.doctors[0]).name) + "</span>" +
      '<span class="summary-sub">' + esc((store.getDoctor(state.patient.primaryDoctorId) || data.doctors[0]).role) + "</span>" +
      "</div>" +
      '<div class="summary-cell">' +
      '<span class="summary-label">Total Paid</span>' +
      '<span class="summary-value">' + esc(store.formatMoney(paidTotal)) + "</span>" +
      '<span class="summary-sub">' + state.receipts.filter((r) => r.status === "Paid").length + " verified receipts" + (pendingCount ? " · " + pendingCount + " pending" : "") + "</span>" +
      "</div>";

    /* Update sidebar patient pill */
    const sName = document.getElementById("side-patient-name");
    const sUhid = document.getElementById("side-patient-uhid");
    const sInit = document.getElementById("side-patient-initials");
    if (sName) sName.textContent = state.patient.name;
    if (sUhid) sUhid.textContent = "ID: " + state.patient.uhid;
    if (sInit) sInit.textContent = state.patient.name.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join("") || "PT";

    /* Populate recent receipts on Overview */
    const recBody = document.getElementById("overview-receipts-body");
    if (recBody) {
      recBody.innerHTML = state.receipts
        .slice(0, 4)
        .map(
          (r) =>
            "<tr>" +
            '<td class="tabular"><strong>' + esc(r.id) + "</strong></td>" +
            '<td class="tabular">' + esc(store.formatDisplayDate(r.date)) + "</td>" +
            "<td>" + esc(r.item) + "</td>" +
            '<td class="num"><strong>' + esc(store.formatMoney(r.amount)) + "</strong></td>" +
            '<td><span class="status-tag ' + statusClass(r.status) + '">' + esc(r.status) + "</span></td>" +
            '<td><button type="button" class="pv-btn outline small" data-ov-rec="' + esc(r.id) + '">View / Print</button></td>' +
            "</tr>"
        )
        .join("");
      recBody.querySelectorAll("[data-ov-rec]").forEach((btn) => {
        btn.addEventListener("click", () => openReceiptDialog(btn.getAttribute("data-ov-rec")));
      });
    }

    initQuickBookForm();
    renderChecklistInto("overview-checklist", "overview-checklist-summary", state);
  }

  function renderChecklistInto(listId, labelId, state) {
    const tasks = state.treatmentPlan.dailyChecklist;
    const done = tasks.filter((t) => t.done).length;
    const labelEl = document.getElementById(labelId);
    if (labelEl) {
      labelEl.textContent = done + " of " + tasks.length + " tasks completed today. Saved automatically.";
    }
    const ul = document.getElementById(listId);
    if (!ul) return;
    ul.innerHTML = tasks
      .map(
        (t) =>
          '<li class="' + (t.done ? "done" : "") + '">' +
          '<input type="checkbox" id="' + listId + "-" + t.id + '" data-task-id="' + t.id + '"' + (t.done ? " checked" : "") + ">" +
          '<label for="' + listId + "-" + t.id + '">' +
          '<span class="time">' + esc(t.time) + "</span>" +
          '<span class="task-text">' + esc(t.text) + "</span>" +
          "</label>" +
          "</li>"
      )
      .join("");

    ul.querySelectorAll("input[data-task-id]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const updated = store.toggleChecklistItem(cb.getAttribute("data-task-id"));
        renderActive(updated);
      });
    });
  }

  let quickBookBound = false;
  function initQuickBookForm() {
    const form = document.getElementById("quick-book-form");
    if (!form) return;
    const tSel = document.getElementById("qb-therapy");
    const dSel = document.getElementById("qb-doctor");
    const dateEl = document.getElementById("qb-date");
    const sSel = document.getElementById("qb-slot");
    const feeEl = document.getElementById("qb-fee");
    const errEl = document.getElementById("qb-err");

    if (!quickBookBound) {
      quickBookBound = true;
      tSel.innerHTML = data.therapies.map((t) => '<option value="' + t.id + '">' + esc(t.shortName) + " (" + store.formatMoney(t.price) + ")</option>").join("");
      dSel.innerHTML = data.doctors.map((d) => '<option value="' + d.id + '">' + esc(d.name) + "</option>").join("");
      const tmr = new Date();
      tmr.setDate(tmr.getDate() + 1);
      dateEl.value = tmr.toISOString().split("T")[0];
      sSel.innerHTML = getTimeSlots().map((s) => '<option value="' + esc(s) + '">' + esc(s) + "</option>").join("");
      tSel.addEventListener("change", () => {
        const found = store.getTherapy(tSel.value);
        if (found) feeEl.textContent = store.formatMoney(found.price);
      });
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        errEl.hidden = true;
        try {
          const result = store.bookAppointment({
            therapyId: tSel.value,
            doctorId: dSel.value,
            date: dateEl.value,
            timeSlot: sSel.value,
            notes: "Booked from Overview Quick Book"
          });
          updateSidebarCounts(result.state);
          renderOverview(result.state);
          showToast(
            "ok",
            "Quick-booked " + esc(result.appointment.therapyName) + " on " + esc(store.formatDisplayDate(result.appointment.date)) + " at " + esc(result.appointment.timeSlot) + ". Receipt <strong>" + esc(result.receipt.id) + "</strong> created."
          );
        } catch (err) {
          errEl.hidden = false;
          errEl.textContent = err.message;
        }
      });
    }
    const found = store.getTherapy(tSel.value);
    if (found) feeEl.textContent = store.formatMoney(found.price);
  }

  /* ---- Render: Booking ---- */
  let bookingBound = false;
  function initBookingForm() {
    const therapySel = document.getElementById("bk-therapy");
    const doctorSel = document.getElementById("bk-doctor");
    const dateInput = document.getElementById("bk-date");
    const slotSel = document.getElementById("bk-slot");
    const form = document.getElementById("booking-form");
    const errBox = document.getElementById("bk-error");

    if (!bookingBound) {
      bookingBound = true;
      therapySel.innerHTML = data.therapies
        .map((t) => '<option value="' + t.id + '">' + esc(t.name) + " — " + store.formatMoney(t.price) + " (" + t.duration + ")</option>")
        .join("");

      doctorSel.innerHTML =
        data.doctors
          .map((d) => '<option value="' + d.id + '">' + esc(d.name) + " — " + esc(d.role) + "</option>")
          .join("") + '<option value="any">First available qualified physician</option>';

      /* Default date: tomorrow */
      const tmr = new Date();
      tmr.setDate(tmr.getDate() + 1);
      const isoTmr = tmr.toISOString().split("T")[0];
      dateInput.value = isoTmr;
      dateInput.min = new Date().toISOString().split("T")[0];

      /* Apply URL pre-selection */
      const qTherapy = params.get("therapy");
      if (qTherapy && store.getTherapy(qTherapy)) {
        therapySel.value = qTherapy;
        const found = store.getTherapy(qTherapy);
        if (found && !params.get("doctor")) {
          doctorSel.value = found.defaultDoctor;
        }
      }
      const qDoctor = params.get("doctor");
      if (qDoctor && store.getDoctor(qDoctor)) {
        doctorSel.value = qDoctor;
      }

      therapySel.addEventListener("change", updateBookingSummary);
      doctorSel.addEventListener("change", updateBookingSummary);
      dateInput.addEventListener("change", () => {
        populateSlots();
        updateBookingSummary();
      });
      slotSel.addEventListener("change", updateBookingSummary);

      form.addEventListener("submit", (e) => {
        e.preventDefault();
        errBox.hidden = true;
        try {
          const result = store.bookAppointment({
            therapyId: therapySel.value,
            doctorId: doctorSel.value,
            date: dateInput.value,
            timeSlot: slotSel.value,
            notes: document.getElementById("bk-notes").value
          });
          document.getElementById("bk-notes").value = "";
          updateSidebarCounts(result.state);
          navigate("appointments");
          showToast(
            "ok",
            "Booked " +
              esc(result.appointment.therapyName) +
              " on " +
              esc(store.formatDisplayDate(result.appointment.date)) +
              " at " +
              esc(result.appointment.timeSlot) +
              ". Created pending receipt <strong>" +
              esc(result.receipt.id) +
              "</strong>.",
            '<button type="button" class="text-link" data-go="receipts" style="background:none;border:0;padding:0;font:inherit;color:inherit;cursor:pointer;">View receipt</button>'
          );
        } catch (err) {
          errBox.hidden = false;
          errBox.textContent = err.message;
        }
      });
    }

    populateSlots();
    updateBookingSummary();
  }

  function getTimeSlots() {
    return data.timeSlots || (data.defaultState && data.defaultState.timeSlots) || [
      "08:00 – 09:00 AM",
      "09:30 – 10:30 AM",
      "11:00 AM – 12:00 PM",
      "03:00 – 04:00 PM",
      "05:00 – 06:00 PM"
    ];
  }

  function populateSlots() {
    const state = store.loadState();
    const slotSel = document.getElementById("bk-slot");
    const chosenDate = document.getElementById("bk-date").value;
    const prev = slotSel.value;

    slotSel.innerHTML = getTimeSlots()
      .map((slot) => {
        const taken = state.appointments.find(
          (a) => a.status !== "Cancelled" && a.status !== "Completed" && a.date === chosenDate && a.timeSlot === slot
        );
        return (
          '<option value="' +
          esc(slot) +
          '"' +
          (taken ? " disabled" : "") +
          ">" +
          esc(slot) +
          (taken ? " (already booked)" : "") +
          "</option>"
        );
      })
      .join("");

    if (prev && !slotSel.querySelector('option[value="' + prev + '"]:disabled')) {
      slotSel.value = prev;
    } else {
      const firstOpen = slotSel.querySelector("option:not(:disabled)");
      if (firstOpen) slotSel.value = firstOpen.value;
    }
  }

  function updateBookingSummary() {
    const therapy = store.getTherapy(document.getElementById("bk-therapy").value);
    const docId = document.getElementById("bk-doctor").value;
    const doc = docId === "any" ? (therapy ? store.getDoctor(therapy.defaultDoctor) : null) : store.getDoctor(docId);
    const dateVal = document.getElementById("bk-date").value;
    const slotVal = document.getElementById("bk-slot").value;

    if (therapy) {
      document.getElementById("sum-desc").textContent = therapy.summary;
      document.getElementById("sum-duration").textContent = therapy.duration;
      document.getElementById("sum-room").textContent = therapy.room;
      document.getElementById("sum-price").textContent = store.formatMoney(therapy.price);
    }
    document.getElementById("sum-doctor").textContent = docId === "any" ? "First available (" + (doc ? doc.name : "") + ")" : (doc ? doc.name : "—");
    document.getElementById("bk-doctor-hint").textContent = doc ? "Consultation days: " + doc.availability : "";
    document.getElementById("sum-date").textContent = dateVal ? store.formatDisplayDate(dateVal) : "—";
    document.getElementById("sum-slot").textContent = slotVal || "—";
  }

  /* ---- Render: Appointments ---- */
  function renderAppointments(state) {
    const filters = [
      { id: "all", label: "All" },
      { id: "upcoming", label: "Upcoming" },
      { id: "completed", label: "Completed" },
      { id: "cancelled", label: "Cancelled" }
    ];

    const filtersEl = document.getElementById("apt-filters");
    filtersEl.innerHTML = filters
      .map(
        (f) =>
          '<button type="button" class="filter-tab" data-af="' +
          f.id +
          '" aria-pressed="' +
          String(f.id === aptFilter) +
          '">' +
          f.label +
          "</button>"
      )
      .join("");
    filtersEl.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        aptFilter = btn.getAttribute("data-af");
        renderAppointments(store.loadState());
      });
    });

    const filtered = state.appointments.filter((a) => {
      if (aptFilter === "upcoming") return a.status === "Confirmed" || a.status === "Scheduled";
      if (aptFilter === "completed") return a.status === "Completed";
      if (aptFilter === "cancelled") return a.status === "Cancelled";
      return true;
    });

    document.getElementById("apt-count").textContent =
      "Showing " + filtered.length + " of " + state.appointments.length + " appointments";

    const tbody = document.getElementById("appointments-body");
    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="color:var(--muted);">No appointments match this filter.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered
      .map(
        (a) =>
          "<tr>" +
          "<td><strong>" + esc(a.therapyName) + "</strong><br><span style='color:var(--muted);font-size:0.84rem;'>" + esc(a.id) + "</span></td>" +
          '<td class="tabular">' + esc(store.formatDisplayDate(a.date)) + "<br><span style='color:var(--muted);font-size:0.86rem;'>" + esc(a.timeSlot) + "</span></td>" +
          "<td>" + esc(a.doctorName) + "</td>" +
          "<td>" + esc(a.room) + "</td>" +
          '<td class="num">' + esc(store.formatMoney(a.price)) + "</td>" +
          '<td><span class="status-tag ' + statusClass(a.status) + '">' + esc(a.status) + "</span></td>" +
          '<td><button type="button" class="pv-btn outline small" data-apt-detail="' + esc(a.id) + '">Details</button></td>' +
          "</tr>"
      )
      .join("");

    tbody.querySelectorAll("[data-apt-detail]").forEach((btn) => {
      btn.addEventListener("click", () => openAppointmentDialog(btn.getAttribute("data-apt-detail")));
    });
  }

  function openAppointmentDialog(id) {
    const state = store.loadState();
    const apt = state.appointments.find((a) => a.id === id);
    if (!apt) return;

    const dialog = document.getElementById("apt-dialog");
    const body = document.getElementById("apt-dialog-body");
    const actions = document.getElementById("apt-dialog-actions");
    const canModify = apt.status === "Confirmed" || apt.status === "Scheduled";

    document.getElementById("apt-dialog-title").textContent = apt.therapyName;
    body.innerHTML =
      '<dl class="summary-kv" style="border-top:0;padding-block-start:0;">' +
      "<div><dt>Reference</dt><dd>" + esc(apt.id) + "</dd></div>" +
      "<div><dt>Status</dt><dd><span class=\"status-tag " + statusClass(apt.status) + "\">" + esc(apt.status) + "</span></dd></div>" +
      "<div><dt>Date &amp; time</dt><dd>" + esc(store.formatDisplayDate(apt.date)) + " · " + esc(apt.timeSlot) + "</dd></div>" +
      "<div><dt>Physician</dt><dd>" + esc(apt.doctorName) + "</dd></div>" +
      "<div><dt>Suite</dt><dd>" + esc(apt.room) + "</dd></div>" +
      "<div><dt>Session fee</dt><dd>" + esc(store.formatMoney(apt.price)) + "</dd></div>" +
      "</dl>" +
      (apt.notes ? '<div class="notice" style="margin-block-start:0.85rem;"><strong>Notes:</strong> ' + esc(apt.notes) + "</div>" : "") +
      (canModify
        ? '<div class="field-grid" style="margin-block-start:1rem;padding-block-start:1rem;border-top:1px solid var(--line);">' +
          '<strong style="font-size:0.95rem;">Reschedule this visit</strong>' +
          '<div class="field-row-2">' +
          '<div class="field"><label for="rs-date">New date</label><input id="rs-date" type="date" value="' + esc(apt.date) + '"></div>' +
          '<div class="field"><label for="rs-slot">New time</label><select id="rs-slot">' +
          getTimeSlots().map((s) => '<option value="' + esc(s) + '"' + (s === apt.timeSlot ? " selected" : "") + ">" + esc(s) + "</option>").join("") +
          "</select></div></div>" +
          '<div id="rs-err" class="notice error" hidden></div>' +
          "</div>"
        : "");

    actions.innerHTML = canModify
      ? '<button type="button" class="pv-btn danger small" id="apt-cancel-btn">Cancel visit</button>' +
        '<button type="button" class="pv-btn small" id="apt-save-reschedule">Save new time</button>'
      : '<button type="button" class="pv-btn small" data-close-apt>Done</button>';

    dialog.querySelectorAll("[data-close-apt]").forEach((b) => {
      b.onclick = () => dialog.close();
    });

    if (canModify) {
      document.getElementById("apt-cancel-btn").onclick = () => {
        const updated = store.cancelAppointment(apt.id);
        dialog.close();
        updateSidebarCounts(updated);
        renderAppointments(updated);
        showToast("warn", "Cancelled " + esc(apt.therapyName) + " (" + esc(store.formatDisplayDate(apt.date)) + ").");
      };
      document.getElementById("apt-save-reschedule").onclick = () => {
        const newDate = document.getElementById("rs-date").value;
        const newSlot = document.getElementById("rs-slot").value;
        try {
          const updated = store.rescheduleAppointment(apt.id, newDate, newSlot);
          dialog.close();
          updateSidebarCounts(updated);
          renderAppointments(updated);
          showToast("ok", "Rescheduled " + esc(apt.therapyName) + " to " + esc(store.formatDisplayDate(newDate)) + " at " + esc(newSlot) + ".");
        } catch (err) {
          const errEl = document.getElementById("rs-err");
          errEl.hidden = false;
          errEl.textContent = err.message;
        }
      };
    }

    dialog.showModal();
  }

  /* ---- Render: Treatment Plan ---- */
  function renderPlans(state) {
    const p = state.treatmentPlan;
    const pct = Math.round((p.currentDay / p.totalDays) * 100);
    document.getElementById("plan-name").textContent = p.title;
    document.getElementById("plan-progress-label").textContent =
      "Day " + p.currentDay + " of " + p.totalDays + " (" + pct + "% complete)";
    document.getElementById("plan-progress-bar").style.width = pct + "%";

    document.getElementById("plan-phases").innerHTML = p.phases
      .map(
        (ph) =>
          '<div class="phase-item ' +
          (ph.status === "In progress" ? "active" : "") +
          '">' +
          '<div class="phase-top">' +
          "<strong>" + esc(ph.title) + " (" + esc(ph.days) + ")</strong>" +
          '<span class="status-tag ' + statusClass(ph.status) + '">' + esc(ph.status) + "</span>" +
          "</div>" +
          "<p>" + esc(ph.detail) + "</p>" +
          "</div>"
      )
      .join("");

    renderChecklistInto("plan-checklist", "plan-checklist-label", state);

    document.getElementById("plan-vitals-body").innerHTML = p.vitals
      .map(
        (v) =>
          "<tr>" +
          "<td><strong>" + esc(v.metric) + "</strong><br><span style='font-size:0.84rem;color:var(--muted);'>Ref: " + esc(v.range) + "</span></td>" +
          '<td class="num"><strong>' + esc(v.value) + "</strong><br><span style='font-size:0.82rem;color:var(--muted);'>" + esc(v.unit) + "</span></td>" +
          '<td><span class="status-tag ok">' + esc(v.note) + "</span></td>" +
          "</tr>"
      )
      .join("");
  }

  /* ---- Render: Receipts ---- */
  function renderReceipts(state) {
    const paid = state.receipts.filter((r) => r.status === "Paid");
    const pending = state.receipts.filter((r) => r.status === "Pending");
    const paidSum = paid.reduce((s, r) => s + Number(r.amount || 0), 0);
    const pendingSum = pending.reduce((s, r) => s + Number(r.amount || 0), 0);

    document.getElementById("receipts-summary").innerHTML =
      '<div class="summary-cell">' +
      '<span class="summary-label">Paid total</span>' +
      '<span class="summary-value">' + esc(store.formatMoney(paidSum)) + "</span>" +
      '<span class="summary-sub">' + paid.length + " settled invoice" + (paid.length === 1 ? "" : "s") + "</span>" +
      "</div>" +
      '<div class="summary-cell">' +
      '<span class="summary-label">Pending balance</span>' +
      '<span class="summary-value">' + esc(store.formatMoney(pendingSum)) + "</span>" +
      '<span class="summary-sub">' + pending.length + " invoice" + (pending.length === 1 ? "" : "s") + " payable at center</span>" +
      "</div>" +
      '<div class="summary-cell">' +
      '<span class="summary-label">Total billed</span>' +
      '<span class="summary-value">' + esc(store.formatMoney(paidSum + pendingSum)) + "</span>" +
      '<span class="summary-sub">' + state.receipts.length + " total receipt" + (state.receipts.length === 1 ? "" : "s") + "</span>" +
      "</div>";

    const filtersEl = document.getElementById("receipt-filters");
    const rFilters = [
      { id: "all", label: "All" },
      { id: "paid", label: "Paid" },
      { id: "pending", label: "Pending" }
    ];
    filtersEl.innerHTML = rFilters
      .map(
        (f) =>
          '<button type="button" class="filter-tab" data-rf="' +
          f.id +
          '" aria-pressed="' +
          String(f.id === receiptFilter) +
          '">' +
          f.label +
          "</button>"
      )
      .join("");
    filtersEl.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        receiptFilter = btn.getAttribute("data-rf");
        renderReceipts(store.loadState());
      });
    });

    const filtered = state.receipts.filter((r) => {
      if (receiptFilter === "paid" && r.status !== "Paid") return false;
      if (receiptFilter === "pending" && r.status !== "Pending") return false;
      if (receiptQuery) {
        const hay = (r.id + " " + r.item + " " + r.method).toLowerCase();
        if (!hay.includes(receiptQuery)) return false;
      }
      return true;
    });
    document.getElementById("receipt-count").textContent =
      "Showing " + filtered.length + " of " + state.receipts.length + " receipts";

    const tbody = document.getElementById("receipts-body");
    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="color:var(--muted);">No receipts match this filter.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered
      .map(
        (r) =>
          "<tr>" +
          '<td class="tabular"><strong>' + esc(r.id) + "</strong></td>" +
          '<td class="tabular">' + esc(store.formatDisplayDate(r.date)) + "</td>" +
          "<td>" + esc(r.item) + "</td>" +
          "<td>" + esc(r.method) + "</td>" +
          '<td class="num"><strong>' + esc(store.formatMoney(r.amount)) + "</strong></td>" +
          '<td><span class="status-tag ' + statusClass(r.status) + '">' + esc(r.status) + "</span></td>" +
          '<td><button type="button" class="pv-btn outline small" data-rec-view="' + esc(r.id) + '">View receipt</button></td>' +
          "</tr>"
      )
      .join("");

    tbody.querySelectorAll("[data-rec-view]").forEach((btn) => {
      btn.addEventListener("click", () => openReceiptDialog(btn.getAttribute("data-rec-view")));
    });
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function openReceiptDialog(id) {
    const state = store.loadState();
    const rec = state.receipts.find((r) => r.id === id);
    if (!rec) return;

    const dialog = document.getElementById("receipt-dialog");
    document.getElementById("receipt-dialog-title").textContent = "Receipt " + rec.id;
    document.getElementById("receipt-dialog-sub").textContent =
      data.center.fullName + " · " + data.center.address;

    document.getElementById("receipt-dialog-body").innerHTML =
      '<div style="display:grid;gap:1rem;">' +
      '<dl class="summary-kv" style="border-top:0;padding-block-start:0;">' +
      "<div><dt>Patient</dt><dd>" + esc(state.patient.name) + " (" + esc(state.patient.uhid) + ")</dd></div>" +
      "<div><dt>Issued date</dt><dd>" + esc(store.formatDisplayDate(rec.date)) + "</dd></div>" +
      "<div><dt>Payment method</dt><dd>" + esc(rec.method) + "</dd></div>" +
      "<div><dt>Status</dt><dd><span class=\"status-tag " + statusClass(rec.status) + "\">" + esc(rec.status) + "</span></dd></div>" +
      "</dl>" +
      '<table class="data-table">' +
      "<thead><tr><th>Description</th><th class='num'>Qty</th><th class='num'>Unit</th><th class='num'>Total</th></tr></thead>" +
      "<tbody><tr>" +
      "<td>" + esc(rec.item) + "</td>" +
      '<td class="num">' + esc(rec.quantity || 1) + "</td>" +
      '<td class="num">' + esc(store.formatMoney(rec.unitPrice || rec.amount)) + "</td>" +
      '<td class="num"><strong>' + esc(store.formatMoney(rec.amount)) + "</strong></td>" +
      "</tr></tbody></table>" +
      '<p style="margin:0;font-size:0.84rem;color:var(--muted);">' + esc(data.center.phone) + " · " + esc(data.center.email) + " · Sample receipt generated locally.</p>" +
      "</div>";

    document.getElementById("receipt-dialog-actions").innerHTML =
      (rec.status === "Pending"
        ? '<button type="button" class="pv-btn outline small" id="rec-mark-paid">Mark paid (demo)</button>'
        : "") +
      '<button type="button" class="pv-btn outline small" id="rec-download-txt">Download .txt</button>' +
      '<button type="button" class="pv-btn small" id="rec-print-btn">Print / Save PDF</button>';

    const markBtn = document.getElementById("rec-mark-paid");
    if (markBtn) {
      markBtn.onclick = () => {
        const updated = store.markReceiptPaid(rec.id);
        dialog.close();
        renderReceipts(updated);
        showToast("ok", "Marked receipt " + esc(rec.id) + " as paid (demo).");
      };
    }

    document.getElementById("rec-download-txt").onclick = () => {
      const txt = [
        data.center.fullName,
        data.center.address,
        data.center.phone + " | " + data.center.email,
        "----------------------------------------",
        "Receipt: " + rec.id,
        "Date: " + store.formatDisplayDate(rec.date),
        "Patient: " + state.patient.name + " (" + state.patient.uhid + ")",
        "Service: " + rec.item,
        "Quantity: " + (rec.quantity || 1),
        "Amount: " + store.formatMoney(rec.amount),
        "Payment Method: " + rec.method,
        "Status: " + rec.status,
        "----------------------------------------",
        "Sample receipt generated by local demo portal."
      ].join("\n");
      downloadFile(rec.id + ".txt", txt, "text/plain;charset=utf-8");
    };

    document.getElementById("rec-print-btn").onclick = () => window.print();

    dialog.querySelectorAll("[data-close-receipt]").forEach((b) => {
      b.onclick = () => dialog.close();
    });

    dialog.showModal();
  }

  /* ---- Render: Profile ---- */
  function renderProfile(state) {
    const p = state.patient;
    const doc = store.getDoctor(p.primaryDoctorId);
    document.getElementById("profile-display-name").textContent = p.name;
    const initials = p.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("");
    const av = document.getElementById("profile-avatar");
    if (av) av.textContent = initials || "PT";
    document.getElementById("profile-display-meta").textContent =
      "UHID: " + p.uhid + " · Registered " + p.registered + " · Primary physician: " + (doc ? doc.name : "Unassigned");

    document.getElementById("pf-name").value = p.name;
    document.getElementById("pf-dob").value = p.dob || "";
    document.getElementById("pf-email").value = p.email;
    document.getElementById("pf-phone").value = p.phone;
    document.getElementById("pf-emergency").value = p.emergencyContact || "";
    document.getElementById("pf-notes").value = p.notes || "";
  }

  function renderActive(givenState) {
    const state = givenState || store.loadState();
    updateSidebarCounts(state);
    /* Sync persistent top header bar title + subtitle */
    const headerTitle = document.getElementById("dash-page-title");
    const headerSub = document.getElementById("dash-page-subtitle");
    const firstName = (state.patient.name || "Patient").split(" ")[0];
    const titles = {
      overview: ["Welcome back, " + firstName, state.treatmentPlan.title + " · Attending: " + state.treatmentPlan.prescribedBy],
      book: ["Book a Therapy", "Select a therapy, physician, date, and open time slot with overlap protection."],
      appointments: ["Appointments", "Review upcoming visits, reschedule open slots, or inspect notes."],
      plans: ["Treatment Plan", "Prescribed by " + state.treatmentPlan.prescribedBy + " · Started " + state.treatmentPlan.startDate],
      receipts: ["Receipts & Invoices", "View, print as PDF, or download itemized INR clinic invoices."],
      profile: ["My Profile", "Contact details and health notes shared with your attending physician."]
    };
    if (headerTitle && titles[activeSection]) headerTitle.textContent = titles[activeSection][0];
    if (headerSub && titles[activeSection]) headerSub.textContent = titles[activeSection][1];

    /* Sync upper-right Instagram-style profile circle & menu */
    const initials = (state.patient.name || "PT").split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join("");
    const topInit = document.getElementById("top-patient-initials");
    const mName = document.getElementById("menu-patient-name");
    const mUhid = document.getElementById("menu-patient-uhid");
    if (topInit) topInit.textContent = initials || "PT";
    if (mName) mName.textContent = state.patient.name;
    if (mUhid) mUhid.textContent = "ID: " + state.patient.uhid;

    if (activeSection === "overview") renderOverview(state);
    if (activeSection === "book") initBookingForm();
    if (activeSection === "appointments") renderAppointments(state);
    if (activeSection === "plans") renderPlans(state);
    if (activeSection === "receipts") renderReceipts(state);
    if (activeSection === "profile") renderProfile(state);
  }

  function bootDashboard() {
    const state = store.loadState();
    const gateView = document.getElementById("dash-gate-view");
    const appView = document.getElementById("dash-app-view");

    if (!state.session.signedIn) {
      gateView.hidden = false;
      appView.hidden = true;
      const loginLink = document.getElementById("gate-login-link");
      loginLink.href = "login.html?next=" + encodeURIComponent("dashboard.html" + window.location.search + window.location.hash);
      document.getElementById("gate-demo-btn").onclick = () => {
        store.signInDemo();
        bootDashboard();
      };
      return;
    }

    gateView.hidden = true;
    appView.hidden = false;

    /* Sidebar nav buttons */
    document.querySelectorAll("#dash-nav button").forEach((btn) => {
      btn.onclick = () => {
        clearToast();
        navigate(btn.getAttribute("data-section"));
      };
    });

    /* Inline go buttons */
    document.querySelectorAll("[data-go]").forEach((btn) => {
      btn.onclick = () => {
        clearToast();
        navigate(btn.getAttribute("data-go"));
      };
    });

    /* Mobile sidebar toggle */
    const mToggle = document.getElementById("dash-mobile-toggle");
    const shell = document.getElementById("dash-app-view");
    mToggle.onclick = () => {
      const open = shell.classList.toggle("sidebar-open");
      mToggle.setAttribute("aria-expanded", String(open));
      mToggle.textContent = open ? "Close" : "Menu";
    };

    /* Upper-right Instagram-style Profile dropdown toggle */
    const pBtn = document.getElementById("profile-menu-btn");
    const pDrop = document.getElementById("profile-dropdown");
    const pWrap = document.getElementById("profile-menu-wrap");
    if (pBtn && pDrop) {
      pBtn.onclick = (e) => {
        e.stopPropagation();
        const open = pDrop.hidden;
        pDrop.hidden = !open;
        pBtn.setAttribute("aria-expanded", String(open));
      };
      pDrop.querySelectorAll("[data-go]").forEach((item) => {
        item.addEventListener("click", () => {
          pDrop.hidden = true;
          pBtn.setAttribute("aria-expanded", "false");
        });
      });
      document.addEventListener("click", (e) => {
        if (pWrap && !pWrap.contains(e.target)) {
          pDrop.hidden = true;
          pBtn.setAttribute("aria-expanded", "false");
        }
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !pDrop.hidden) {
          pDrop.hidden = true;
          pBtn.setAttribute("aria-expanded", "false");
        }
      });
    }

    /* Sign out */
    document.getElementById("dash-signout-btn").onclick = () => {
      store.signOut();
      window.location.href = "login.html";
    };

    /* Export all receipts CSV */
    document.getElementById("export-receipts-csv").onclick = () => {
      const current = store.loadState();
      const rows = [["Receipt ID", "Date", "Service", "Method", "Amount INR", "Status"]];
      current.receipts.forEach((r) => {
        rows.push([
          r.id,
          r.date,
          '"' + String(r.item).replace(/"/g, '""') + '"',
          '"' + String(r.method).replace(/"/g, '""') + '"',
          Number(r.amount).toFixed(2),
          r.status
        ]);
      });
      downloadFile("pranaveda-receipts.csv", rows.map((x) => x.join(",")).join("\n"), "text/csv;charset=utf-8");
    };

    /* Reminder bell on Overview */
    const remBtn = document.getElementById("dash-reminder-btn");
    if (remBtn) {
      remBtn.onclick = () => {
        const cur = store.loadState();
        const next = upcomingAppointments(cur)[0];
        if (next) {
          showToast("warn", "Reminder: <strong>" + esc(next.therapyName) + "</strong> on " + esc(store.formatDisplayDate(next.date)) + " at " + esc(next.timeSlot) + ". Please arrive 15 minutes early.");
        } else {
          showToast("ok", "No upcoming session reminders right now.");
        }
      };
    }

    /* Receipts search input */
    const rSearch = document.getElementById("receipt-search");
    if (rSearch) {
      rSearch.addEventListener("input", () => {
        receiptQuery = rSearch.value.trim().toLowerCase();
        renderReceipts(store.loadState());
      });
    }

    /* Profile save */
    document.getElementById("profile-form").onsubmit = (e) => {
      e.preventDefault();
      const name = document.getElementById("pf-name").value.trim();
      const email = document.getElementById("pf-email").value.trim();
      if (!name || !email.includes("@")) {
        showToast("error", "Enter a valid full name and email address before saving profile changes.");
        return;
      }
      const updated = store.updateProfile({
        name,
        dob: document.getElementById("pf-dob").value,
        email,
        phone: document.getElementById("pf-phone").value,
        emergencyContact: document.getElementById("pf-emergency").value,
        notes: document.getElementById("pf-notes").value
      });
      renderProfile(updated);
      showToast("ok", "Saved profile changes locally.");
    };

    /* Reset demo data */
    document.getElementById("reset-demo-btn").onclick = () => {
      const fresh = store.resetState();
      renderActive(fresh);
      showToast("ok", "Sample dashboard data has been reset to defaults.");
    };

    /* Close dialogs on backdrop click */
    ["apt-dialog", "receipt-dialog"].forEach((id) => {
      const d = document.getElementById(id);
      d.addEventListener("click", (e) => {
        if (e.target === d) d.close();
      });
    });

    navigate(resolveInitialSection(), true);
  }

  document.addEventListener("DOMContentLoaded", bootDashboard);
})();
