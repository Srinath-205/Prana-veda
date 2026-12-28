/* Local-storage backed store for the sample Prana Veda patient portal. */

(function () {
  const STORAGE_KEY = "pranaveda_portal_state_v1";

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return clone(window.PRANAVEDA_DATA.defaultState);
      const parsed = JSON.parse(raw);
      return {
        ...clone(window.PRANAVEDA_DATA.defaultState),
        ...parsed,
        session: {
          ...window.PRANAVEDA_DATA.defaultState.session,
          ...(parsed.session || {})
        },
        patient: {
          ...window.PRANAVEDA_DATA.defaultState.patient,
          ...(parsed.patient || {})
        },
        treatmentPlan: {
          ...window.PRANAVEDA_DATA.defaultState.treatmentPlan,
          ...(parsed.treatmentPlan || {})
        }
      };
    } catch {
      return clone(window.PRANAVEDA_DATA.defaultState);
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* Ignore storage quota errors in restricted browsing contexts. */
    }
    return state;
  }

  function resetState() {
    const fresh = clone(window.PRANAVEDA_DATA.defaultState);
    fresh.session.signedIn = true;
    return saveState(fresh);
  }

  function formatMoney(num) {
    return "₹" + Number(num || 0).toLocaleString("en-IN");
  }

  function formatDisplayDate(iso) {
    if (!iso) return "";
    const parts = iso.split("-");
    if (parts.length !== 3) return iso;
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  function getTherapy(id) {
    return window.PRANAVEDA_DATA.therapies.find((t) => t.id === id) || null;
  }

  function getDoctor(id) {
    return window.PRANAVEDA_DATA.doctors.find((d) => d.id === id) || null;
  }

  function signInDemo() {
    const state = loadState();
    state.session.signedIn = true;
    state.session.userEmail = state.patient.email;
    return saveState(state);
  }

  function signInEmail(email) {
    const state = loadState();
    state.session.signedIn = true;
    state.session.userEmail = email || state.patient.email;
    return saveState(state);
  }

  function registerPatient(payload) {
    const state = loadState();
    state.session.signedIn = true;
    state.session.userEmail = payload.email;
    state.patient = {
      ...state.patient,
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      uhid: "PV-" + String(Math.floor(1000 + Math.random() * 8999)),
      registered: "Dec 2026"
    };
    return saveState(state);
  }

  function signOut() {
    const state = loadState();
    state.session.signedIn = false;
    return saveState(state);
  }

  function bookAppointment({ therapyId, doctorId, date, timeSlot, notes }) {
    const state = loadState();
    const therapy = getTherapy(therapyId);
    if (!therapy) throw new Error("Choose a therapy before confirming.");
    const doctor = doctorId === "any" ? getDoctor(therapy.defaultDoctor) : getDoctor(doctorId);
    if (!doctor) throw new Error("Choose an attending physician.");
    if (!date) throw new Error("Choose an appointment date.");
    if (!timeSlot) throw new Error("Choose an available time slot.");

    const conflict = state.appointments.find(
      (a) => a.status !== "Cancelled" && a.status !== "Completed" && a.date === date && a.timeSlot === timeSlot
    );
    if (conflict) {
      throw new Error(
        "You already have " + conflict.therapyName + " on " + formatDisplayDate(date) + " at " + timeSlot + ". Choose another time slot."
      );
    }

    const nextAptId = "APT-" + String(304 + state.appointments.length);
    const appointment = {
      id: nextAptId,
      therapyId: therapy.id,
      therapyName: therapy.name,
      doctorId: doctor.id,
      doctorName: doctor.name,
      date,
      timeSlot,
      room: therapy.room,
      price: therapy.price,
      status: "Confirmed",
      notes: (notes || "").trim()
    };
    state.appointments.unshift(appointment);

    const nextRecId = "REC-2026-" + String(1111 + state.receipts.length);
    const receipt = {
      id: nextRecId,
      date,
      item: therapy.name + " (1 session)",
      quantity: 1,
      unitPrice: therapy.price,
      amount: therapy.price,
      method: "Pay at center (reserved online)",
      status: "Pending"
    };
    state.receipts.unshift(receipt);

    saveState(state);
    return { appointment, receipt, state };
  }

  function cancelAppointment(appointmentId) {
    const state = loadState();
    const apt = state.appointments.find((a) => a.id === appointmentId);
    if (apt && apt.status !== "Completed") {
      apt.status = "Cancelled";
      saveState(state);
    }
    return state;
  }

  function rescheduleAppointment(appointmentId, newDate, newSlot) {
    const state = loadState();
    const apt = state.appointments.find((a) => a.id === appointmentId);
    if (!apt) throw new Error("Appointment not found.");
    const conflict = state.appointments.find(
      (a) =>
        a.id !== appointmentId &&
        a.status !== "Cancelled" &&
        a.status !== "Completed" &&
        a.date === newDate &&
        a.timeSlot === newSlot
    );
    if (conflict) {
      throw new Error("That slot overlaps with " + conflict.therapyName + ". Pick another time.");
    }
    apt.date = newDate;
    apt.timeSlot = newSlot;
    apt.status = "Confirmed";
    saveState(state);
    return state;
  }

  function toggleChecklistItem(taskId) {
    const state = loadState();
    const task = state.treatmentPlan.dailyChecklist.find((t) => t.id === taskId);
    if (task) {
      task.done = !task.done;
      saveState(state);
    }
    return state;
  }

  function markReceiptPaid(receiptId) {
    const state = loadState();
    const rec = state.receipts.find((r) => r.id === receiptId);
    if (rec) {
      rec.status = "Paid";
      rec.method = "Visa ending 4012 (demo)";
      saveState(state);
    }
    return state;
  }

  function updateProfile(patch) {
    const state = loadState();
    state.patient = {
      ...state.patient,
      name: patch.name.trim(),
      dob: patch.dob,
      email: patch.email.trim(),
      phone: patch.phone.trim(),
      emergencyContact: patch.emergencyContact.trim(),
      notes: patch.notes.trim()
    };
    state.session.userEmail = state.patient.email;
    return saveState(state);
  }

  window.PranaVedaStore = {
    loadState,
    saveState,
    resetState,
    formatMoney,
    formatDisplayDate,
    getTherapy,
    getDoctor,
    signInDemo,
    signInEmail,
    registerPatient,
    signOut,
    bookAppointment,
    cancelAppointment,
    rescheduleAppointment,
    toggleChecklistItem,
    markReceiptPaid,
    updateProfile
  };
})();
