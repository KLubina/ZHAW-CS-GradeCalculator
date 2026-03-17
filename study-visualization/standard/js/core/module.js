/**
 * MODULE RENDERING - Modul-Darstellung
 */

window.StudienplanModule = {
  hasMaterialClickListener: false,

  initialize() {
    if (this.hasMaterialClickListener) return;

    // Kein spezieller Material-Klick-Handler erforderlich
    this.hasMaterialClickListener = true;
  },

  escapeAttribute(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  },

  createModuleKey(module) {
    const safeName = String(module.name || "")
      .toLowerCase()
      .trim()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9\-]/g, "");

    return [
      module.year || 0,
      module.semester || 0,
      module.modulgruppe || "no-group",
      safeName || "unknown-module",
    ].join("__");
  },

  getModulgruppeColorClass(modulgruppe) {
    const categories =
      window.StudiengangColorManagerModes?.modulgruppe?.getCategories?.() || [];
    const match = categories.find((entry) => entry.name === modulgruppe);
    return match ? match.klasse : "";
  },

  // Erstelle HTML für ein einzelnes Modul
  renderModule(module) {
    const baseEcts = module.ects || 0;
    const isWahlmodulPlaceholder = !!(
      module.isPlaceholder && module.wahlmodulSource
    );
    const ects = isWahlmodulPlaceholder ? 0 : baseEcts;
    const category = module.standardcategory || "unknown";
    const name = module.name || "Unbekanntes Modul";
    const modulgruppe = module.modulgruppe || "Ohne Gruppe";
    const modulgruppeClass = this.getModulgruppeColorClass(modulgruppe);
    const moduleKey = this.createModuleKey(module);

    // Berechne Größe basierend auf ECTS (4 ECTS = 100px)
    const baseSize = 100;
    const sizeEcts = baseEcts > 0 ? baseEcts : 4;
    const scale = Math.sqrt(sizeEcts / 4);
    const size = baseSize * scale;
    const style = `width: ${size}px; height: ${size}px;`;

    // Platzhalter-Module speziell markieren
    let placeholderClass = "";
    let wahlmodulSourceAttr = "";
    if (isWahlmodulPlaceholder) {
      placeholderClass = "modul-platzhalter";
      wahlmodulSourceAttr = `data-wahlmodul-source="${module.wahlmodulSource}"`;
    }

    const escapedModuleKey = this.escapeAttribute(moduleKey);
    const escapedModulgruppe = this.escapeAttribute(modulgruppe);

    return `
        <div class="modul ${category} ${modulgruppeClass} ${placeholderClass}" data-ects="${ects}" data-modulgruppe="${escapedModulgruppe}" data-module-key="${escapedModuleKey}" style="${style}" ${wahlmodulSourceAttr}>
                <div class="modul-titel">${name}</div>
                <div class="modul-kp">${ects} KP</div>
          <div class="modul-note-wrapper">
            <input
              type="number"
              class="modul-note-input"
              min="1"
              max="6"
              step="0.01"
              inputmode="decimal"
              lang="de"
              aria-label="Note fur ${name}"
              data-module-key="${escapedModuleKey}"
              placeholder="Note"
            >
          </div>
            </div>
        `;
  },

  // Erstelle HTML für eine Semester-Liste von Modulen
  renderSemesterModules(modules) {
    return modules.map((module) => this.renderModule(module)).join("");
  },
};

window.StudienplanModule.initialize();

// Markiere als geladen
window.subModulesReady.module = Promise.resolve();
