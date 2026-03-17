/**
 * GRADE CALCULATOR - Optionaler Notenrechner
 * - Eingabe je Modul (1.00 bis 6.00)
 * - Modulgruppen-Schnitt gewichtet nach ECTS
 * - Gesamt-Schnitt als Durchschnitt aller Modulgruppen-Schnitte
 */

window.StudienplanGradeCalculator = {
  storageKey: "studienplan-grades-v1",

  initialize() {
    if (this._initialized) return;
    this._initialized = true;

    this.createCalculatorBox();
    this.restoreInputs();
    this.bindInputEvents();
    this.updateCalculations();
  },

  createCalculatorBox() {
    if (document.getElementById("grade-calculator")) return;

    const calculatorBox = document.createElement("div");
    calculatorBox.id = "grade-calculator";
    calculatorBox.className = "grade-calculator-box";

    const legendContainer = document.querySelector(".farben-legende");
    if (legendContainer) {
      legendContainer.appendChild(calculatorBox);
    }
  },

  bindInputEvents() {
    if (this._eventsBound) return;
    this._eventsBound = true;

    document.addEventListener("input", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement)) return;
      if (!target.classList.contains("modul-note-input")) return;

      this.validateInput(target);
      this.persistInputs();
      this.updateCalculations();
    });

    document.addEventListener(
      "blur",
      (event) => {
        const target = event.target;
        if (!(target instanceof HTMLInputElement)) return;
        if (!target.classList.contains("modul-note-input")) return;

        this.normalizeInput(target);
        this.persistInputs();
        this.updateCalculations();
      },
      true,
    );
  },

  validateInput(input) {
    const raw = String(input.value || "").trim();
    if (!raw) {
      input.setCustomValidity("");
      return;
    }

    const normalized = raw.replace(",", ".");
    const decimalPattern = /^\d(?:[.]\d{0,2})?$/;
    if (!decimalPattern.test(normalized)) {
      input.setCustomValidity(
        "Bitte eine gueltige Note mit max. 2 Nachkommastellen eingeben.",
      );
      return;
    }

    const value = Number(normalized);
    if (!Number.isFinite(value) || value < 1 || value > 6) {
      input.setCustomValidity(
        "Bitte eine Note zwischen 1.00 und 6.00 eingeben.",
      );
      return;
    }

    input.setCustomValidity("");
  },

  normalizeInput(input) {
    this.validateInput(input);
    if (input.validationMessage) return;

    const raw = String(input.value || "").trim();
    if (!raw) {
      input.setCustomValidity("");
      return;
    }

    const normalized = raw.replace(",", ".");
    const value = Number(normalized);

    if (!Number.isFinite(value) || value < 1 || value > 6) {
      input.setCustomValidity(
        "Bitte eine Note zwischen 1.00 und 6.00 eingeben.",
      );
      return;
    }

    input.value = value.toFixed(2);
    input.setCustomValidity("");
  },

  getGradeFromInputValue(value) {
    const normalized = String(value || "")
      .trim()
      .replace(",", ".");
    if (!normalized) return null;

    const decimalPattern = /^\d(?:[.]\d{1,2})?$/;
    if (!decimalPattern.test(normalized)) return null;

    const grade = Number(normalized);
    if (!Number.isFinite(grade) || grade < 1 || grade > 6) return null;

    return grade;
  },

  persistInputs() {
    const payload = {};
    const inputs = document.querySelectorAll(
      ".modul-note-input[data-module-key]",
    );

    inputs.forEach((input) => {
      const key = input.dataset.moduleKey;
      const grade = this.getGradeFromInputValue(input.value);
      if (!key || grade === null) return;
      payload[key] = grade;
    });

    try {
      localStorage.setItem(this.storageKey, JSON.stringify(payload));
    } catch (error) {
      console.warn("Noten konnten nicht gespeichert werden:", error);
    }
  },

  restoreInputs() {
    let saved = {};

    try {
      const raw = localStorage.getItem(this.storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          saved = parsed;
        }
      }
    } catch (error) {
      console.warn("Gespeicherte Noten konnten nicht geladen werden:", error);
    }

    const inputs = document.querySelectorAll(
      ".modul-note-input[data-module-key]",
    );
    inputs.forEach((input) => {
      const key = input.dataset.moduleKey;
      if (!key || typeof saved[key] !== "number") return;
      input.value = Number(saved[key]).toFixed(2);
    });
  },

  updateCalculations() {
    const groupMap = new Map();

    const modules = document.querySelectorAll(".modul");
    modules.forEach((moduleElement) => {
      if (moduleElement.style.display === "none") return;

      const groupName = moduleElement.dataset.modulgruppe || "Ohne Gruppe";
      const ects = Number(moduleElement.dataset.ects || 0);

      if (!groupMap.has(groupName)) {
        groupMap.set(groupName, {
          weightedSum: 0,
          gradedEcts: 0,
          gradedModules: 0,
          allModulesWithEcts: 0,
        });
      }

      const groupStats = groupMap.get(groupName);

      if (ects > 0) {
        groupStats.allModulesWithEcts += 1;
      }

      const input = moduleElement.querySelector(".modul-note-input");
      if (!input || ects <= 0) return;

      const grade = this.getGradeFromInputValue(input.value);
      if (grade === null) return;

      groupStats.weightedSum += grade * ects;
      groupStats.gradedEcts += ects;
      groupStats.gradedModules += 1;
    });

    const rows = [];
    const groupAverages = [];

    Array.from(groupMap.keys())
      .sort((a, b) => a.localeCompare(b, "de"))
      .forEach((groupName) => {
        const stats = groupMap.get(groupName);
        const hasAverage = stats.gradedEcts > 0;
        const groupAverage = hasAverage
          ? stats.weightedSum / stats.gradedEcts
          : null;

        if (hasAverage) {
          groupAverages.push(groupAverage);
        }

        rows.push(`
          <div class="grade-group-row">
            <span class="grade-group-name">${groupName}</span>
            <span class="grade-group-value">${hasAverage ? groupAverage.toFixed(2) : "-"}</span>
            <span class="grade-group-progress">${stats.gradedModules}/${stats.allModulesWithEcts} benotet</span>
          </div>
        `);
      });

    const overallAverage =
      groupAverages.length > 0
        ? groupAverages.reduce((sum, value) => sum + value, 0) /
          groupAverages.length
        : null;

    const calculatorBox = document.getElementById("grade-calculator");
    if (!calculatorBox) return;

    calculatorBox.innerHTML = `
      <div class="grade-calculator-title">Notenrechner</div>
      <div class="grade-overall">
        Gesamt (Durchschnitt der Modulgruppen):
        <strong>${overallAverage === null ? "-" : overallAverage.toFixed(2)}</strong>
      </div>
      <div class="grade-groups-list">
        ${rows.length ? rows.join("") : '<div class="grade-empty">Keine Modulgruppen gefunden.</div>'}
      </div>
    `;
  },
};

document.addEventListener("DOMContentLoaded", () => {
  window.StudienplanGradeCalculator.initialize();
});

if (
  document.readyState === "interactive" ||
  document.readyState === "complete"
) {
  setTimeout(() => window.StudienplanGradeCalculator.initialize(), 0);
}

window.subModulesReady["grade-calculator"] = Promise.resolve();
