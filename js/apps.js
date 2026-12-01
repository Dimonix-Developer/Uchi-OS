
/* Uchi OS 0.4 — Application Manager + File Manager */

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
      console.warn("Uchi OS: приложение не найдено:", id);
      return false;
    }

    if (typeof UchiDesktop !== "undefined") {
      UchiDesktop.openWindow(id);
    }

    if (id === "files") {
      UchiFileManager.init();
    }

    console.log("Uchi OS: запущено", app.name);
    return true;
  }
};

/* FILE MANAGER */

const UchiFileManager = {
  items: [],
  currentFolder: null,

  init() {
    const windowElement = document.getElementById("files");
    if (!windowElement) return;

    if (!localStorage.getItem("uchi-files")) {
      this.items = [
        { id: "folder1", name: "Документы", type: "folder", parent: null },
        { id: "folder2", name: "Изображения", type: "folder", parent: null },
        { id: "file1", name: "Привет.txt", type: "file", parent: null, content: "Добро пожаловать в Uchi OS!" }
      ];
      this.save();
    } else {
      try {
        this.items = JSON.parse(localStorage.getItem("uchi-files")) || [];
      } catch {
        this.items = [];
      }
    }

    if (windowElement.querySelector(".uchi-file-manager")) return;

    const manager = document.createElement("div");
    manager.className = "uchi-file-manager";
    manager.style.cssText =
      "padding:16px;color:inherit;font-family:inherit;";

    manager.innerHTML = `
      <h3 style="margin-top:0">📁 Файловый менеджер</h3>

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:15px">
        <button data-action="folder">📁 Новая папка</button>
        <button data-action="file">📄 Новый файл</button>
        <button data-action="back">⬅ Назад</button>
      </div>

      <div class="uchi-breadcrumb" style="margin-bottom:12px;opacity:.7">
        Главная
      </div>

      <div class="uchi-file-list"></div>

      <style>
        .uchi-file-manager button {
          border:0;
          border-radius:10px;
          padding:9px 13px;
          background:#d0bcff;
          color:#381e72;
          cursor:pointer;
        }
        .uchi-file-item {
          display:flex;
          align-items:center;
          gap:10px;
          padding:12px;
          margin:6px 0;
          border-radius:12px;
          background:#ffffff12;
          cursor:pointer;
        }
        .uchi-file-item:hover {
          background:#ffffff25;
        }
        .uchi-file-delete {
          margin-left:auto;
          background:#ffb4ab !important;
          color:#690005 !important;
        }
      </style>
    `;

    windowElement.appendChild(manager);

    manager.addEventListener("click", event => {
      const button = event.target.closest("button[data-action]");
      if (button) {
        const action = button.dataset.action;

        if (action === "folder") this.create("folder");
        if (action === "file") this.create("file");
        if (action === "back") this.goBack();

        return;
      }

      const item = event.target.closest(".uchi-file-item");
      if (!item) return;

      const file = this.items.find(x => x.id === item.dataset.id);
      if (!file) return;

      if (file.type === "folder") {
        this.currentFolder = file.id;
        this.render();
      } else {
        this.openFile(file);
      }
    });

    this.render();
  },

  save() {
    localStorage.setItem("uchi-files", JSON.stringify(this.items));
  },

  create(type) {
    const name = prompt(
      type === "folder" ? "Название новой папки:" : "Название нового файла:"
    );

    if (!name || !name.trim()) return;

    const cleanName = name.trim();

    if (this.items.some(item =>
      item.parent === this.currentFolder &&
      item.name.toLowerCase() === cleanName.toLowerCase()
    )) {
      alert("Объект с таким названием уже существует!");
      return;
    }

    const item = {
      id: "item-" + Date.now(),
      name: cleanName,
      type,
      parent: this.currentFolder,
      content: type === "file" ? "" : undefined
    };

    this.items.push(item);
    this.save();
    this.render();
  },

  render() {
    const manager = document.querySelector(".uchi-file-manager");
    if (!manager) return;

    const list = manager.querySelector(".uchi-file-list");
    const breadcrumb = manager.querySelector(".uchi-breadcrumb");

    breadcrumb.textContent = this.currentFolder
      ? "📁 " + (this.items.find(x => x.id === this.currentFolder)?.name || "Папка")
      : "🏠 Главная";

    const visible = this.items.filter(
      item => item.parent === this.currentFolder
    );

    if (!visible.length) {
      list.innerHTML = "<p style='opacity:.6'>Здесь пока пусто</p>";
      return;
    }

    list.innerHTML = visible.map(item => `
      <div class="uchi-file-item" data-id="${item.id}">
        <span>${item.type === "folder" ? "📁" : "📄"}</span>
        <span>${this.escape(item.name)}</span>
        <button class="uchi-file-delete" data-delete="${item.id}">Удалить</button>
      </div>
    `).join("");

    list.querySelectorAll("[data-delete]").forEach(button => {
      button.addEventListener("click", event => {
        event.stopPropagation();
        this.remove(button.dataset.delete);
      });
    });
  },

  remove(id) {
    const item = this.items.find(x => x.id === id);
    if (!item) return;

    if (!confirm("Удалить «" + item.name + "»?")) return;

    const removeTree = parentId => {
      this.items
        .filter(x => x.parent === parentId)
        .forEach(child => removeTree(child.id));

      this.items = this.items.filter(x => x.id !== parentId);
    };

    removeTree(id);
    this.save();
    this.render();
  },

  openFile(file) {
    const content = prompt(
      "Содержимое файла: " + file.name +
      "\nИзмени текст и нажми ОК для сохранения:",
      file.content || ""
    );

    if (content === null) return;

    file.content = content;
    this.save();
    alert("Файл сохранён!");
  },

  goBack() {
    if (!this.currentFolder) return;

    const folder = this.items.find(x => x.id === this.currentFolder);
    this.currentFolder = folder ? folder.parent : null;
    this.render();
  },

  escape(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }
};

console.log("Uchi OS 0.4: Application Manager loaded");
