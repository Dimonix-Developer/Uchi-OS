/* Uchi OS — Application Manager */

const UchiApps = {
  installed: [
    {
      id: "files",
      name: "Файлы",
      icon: "📁"
    },
    {
      id: "settings",
      name: "Настройки",
      icon: "⚙️"
    },
    {
      id: "about",
      name: "О системе",
      icon: "💻"
    }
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
      console.warn("Uchi OS: приложение не найдено:", id);
      return false;
    }

    console.log("Запуск приложения:", app.name);

    if (window.UchiDesktop) {
      UchiDesktop.openWindow(id);
    }

    return true;
  }
};

console.log("Uchi OS Application Manager loaded");
