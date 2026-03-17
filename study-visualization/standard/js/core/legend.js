/**
 * LEGEND - Farben-Legende
 */

window.StudienplanLegend = {
  activeModulgruppe: null,

  // Erstelle Legende basierend auf Kategorien
  renderLegend(categories) {
    const legendContainer = document.getElementById("legende");
    const legendTitle = document.getElementById("legende-titel");
    if (!legendContainer) return;

    if (legendTitle) {
      legendTitle.textContent = "Modulgruppen-Legende";
    }

    const modulgruppen = this.getModulgruppenFromDOM();

    const allItemHtml = `
      <button type="button" class="legende-item legende-filter-item legende-filter-all" data-modulgruppe="__all__">
        <div class="legende-text">Alle</div>
      </button>
    `;

    const groupsHtml = modulgruppen
      .map((modulgruppe) => {
        const groupClass = this.getModulgruppeClass(modulgruppe);
        return `
          <button type="button" class="legende-item legende-filter-item ${groupClass}" data-modulgruppe="${modulgruppe}">
            <div class="legende-text">${modulgruppe}</div>
          </button>
        `;
      })
      .join("");

    legendContainer.innerHTML = allItemHtml + groupsHtml;
    this.bindLegendFilterEvents();
    this.applyModulgruppenFilter();
  },

  bindLegendFilterEvents() {
    const legendContainer = document.getElementById("legende");
    if (!legendContainer || this._filterEventsBound) return;

    this._filterEventsBound = true;
    legendContainer.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const item = target.closest(".legende-filter-item");
      if (!item) return;

      const selectedGroup = item.getAttribute("data-modulgruppe") || "__all__";
      this.activeModulgruppe =
        selectedGroup === "__all__" ? null : selectedGroup;
      this.applyModulgruppenFilter();
    });
  },

  getModulgruppenFromDOM() {
    const modules = document.querySelectorAll(".modul[data-modulgruppe]");
    const groups = new Set();

    modules.forEach((moduleElement) => {
      const group = String(moduleElement.dataset.modulgruppe || "").trim();
      if (group) groups.add(group);
    });

    return Array.from(groups).sort((a, b) => a.localeCompare(b, "de"));
  },

  getModulgruppeClass(modulgruppe) {
    const categories =
      window.StudiengangColorManagerModes?.modulgruppe?.getCategories?.() || [];
    const match = categories.find((entry) => entry.name === modulgruppe);
    return match ? match.klasse : "";
  },

  applyModulgruppenFilter() {
    const active = this.activeModulgruppe;

    const modules = document.querySelectorAll(".modul[data-modulgruppe]");
    modules.forEach((moduleElement) => {
      const moduleGroup = moduleElement.dataset.modulgruppe || "";
      const isVisible = !active || moduleGroup === active;
      moduleElement.style.display = isVisible ? "" : "none";
    });

    const semesters = document.querySelectorAll(".semester");
    semesters.forEach((semesterElement) => {
      const visibleModules = semesterElement.querySelectorAll(
        ".modul[data-modulgruppe]:not([style*='display: none'])",
      );
      semesterElement.style.display = visibleModules.length > 0 ? "" : "none";
    });

    const years = document.querySelectorAll(".jahr");
    years.forEach((yearElement) => {
      const visibleSemesters = yearElement.querySelectorAll(
        ".semester:not([style*='display: none'])",
      );
      yearElement.style.display = visibleSemesters.length > 0 ? "" : "none";
    });

    this.updateLegendActiveState();

    if (
      window.StudienplanGradeCalculator &&
      typeof window.StudienplanGradeCalculator.updateCalculations === "function"
    ) {
      window.StudienplanGradeCalculator.updateCalculations();
    }
  },

  updateLegendActiveState() {
    const items = document.querySelectorAll(".legende-filter-item");
    items.forEach((item) => {
      const group = item.getAttribute("data-modulgruppe") || "__all__";
      const isActive =
        (group === "__all__" && !this.activeModulgruppe) ||
        group === this.activeModulgruppe;
      item.classList.toggle("is-active", isActive);
    });
  },

  // Übersetze Kategorie-Namen
  getCategoryName(category) {
    if (
      window.StudiengangCategoriesConfig &&
      window.StudiengangCategoriesConfig.kategorien
    ) {
      const cat = window.StudiengangCategoriesConfig.kategorien.find(
        (c) => c.klasse === category,
      );
      if (cat) return cat.name;
    }

    // Fallback für CSE themenbereiche
    if (
      window.CSEColorConfig &&
      window.CSEColorConfig.colors &&
      window.CSEColorConfig.colors.themenbereiche[category]
    ) {
      return window.CSEColorConfig.colors.themenbereiche[category].label;
    }

    return category;
  },
};

// Markiere als geladen
window.subModulesReady.legend = Promise.resolve();
