
/* Uchi OS — Application Manager */

const UchiApps = {
  installed: [
    { id: "files", name: "Файлы", icon: "📁" },
    { id: "settings", name: "Настройки", icon: "⚙️" },
    { id: "about", name: "О системе", icon: "💻" }
  ],

  list() {
    return this.installed;
  },

  find(id) {
    return this.installed.find(app => app.id === id) || null;
  },

  launch(id) {
    const app = this.find(id);

    if (!app) {
      console.warn("Приложение не найдено:", id);
      return false;
    }

    if (typeof UchiDesktop !== "undefined") {
      UchiDesktop.openWindow(id);
    }

    console.log("Uchi OS: запущено", app.name);
    return true;
  }
};

console.log("Uchi OS Application Manager loaded");
