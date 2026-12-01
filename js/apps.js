
/* Uchi OS 0.5 — Apps + Files + Settings */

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
    if (!app) return false;

    if (typeof UchiDesktop !== "undefined") {
      UchiDesktop.openWindow(id);
    }

    if (id === "files") UchiFileManager.init();
    if (id === "settings") UchiSettings.init();

    console.log("Uchi OS: запущено", app.name);
    return true;
  }
};

/* FILE MANAGER */

const UchiFileManager = {
  items: [],
  currentFolder: null,

  init() {
    const win = document.getElementById("files");
    if (!win) return;

    if (!localStorage.getItem("uchi-files")) {
      this.items = [
        { id: "folder1", name: "Документы", type: "folder", parent: null },
        { id: "folder2", name: "Изображения", type: "folder", parent: null },
        {
          id: "file1",
          name: "Привет.txt",
          type: "file",
          parent: null,
          content: "Добро пожаловать в Uchi OS!"
        }
      ];
      this.save();
    } else {
      try {
        this.items = JSON.parse(localStorage.getItem("uchi-files")) || [];
      } catch {
        this.items = [];
      }
    }

    if (win.querySelector(".uchi-file-manager")) return;

    const manager = document.createElement("div");
    manager.className = "uchi-file-manager";
    manager.style.cssText = "padding:16px;color:inherit;";

    manager.innerHTML = `
      <h3>📁 Файловый менеджер</h3>

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:15px">
        <button data-action="folder">📁 Новая папка</button>
        <button data-action="file">📄 Новый файл</button>
        <button data-action="back">⬅ Назад</button>
      </div>

      <div class="uchi-breadcrumb">🏠 Главная</div>
      <div class="uchi-file-list"></div>

      <style>
        .uchi-file-manager button {
          border:0;border-radius:10px;padding:9px 13px;
          background:#d0bcff;color:#381e72;cursor:pointer;
        }
        .uchi-file-item {
          display:flex;align-items:center;gap:10px;
          padding:12px;margin:6px 0;border-radius:12px;
          background:#ffffff12;cursor:pointer;
        }
        .uchi-file-item:hover {background:#ffffff25}
        .uchi-file-delete {margin-left:auto}
      </style>
    `;

    win.appendChild(manager);

    manager.addEventListener("click", event => {
      const button = event.target.closest("[data-action]");

      if (button) {
        if (button.dataset.action === "folder") this.create("folder");
        if (button.dataset.action === "file") this.create("file");
        if (button.dataset.action === "back") this.goBack();
        return;
      }

      const deleteButton = event.target.closest("[data-delete]");
      if (deleteButton) {
        event.stopPropagation();
        this.remove(deleteButton.dataset.delete);
        return;
      }

      const element = event.target.closest(".uchi-file-item");
      if (!element) return;

      const item = this.items.find(x => x.id === element.dataset.id);
      if (!item) return;

      if (item.type === "folder") {
        this.currentFolder = item.id;
        this.render();
      } else {
        this.openFile(item);
      }
    });

    this.render();
  },

  save() {
    localStorage.setItem("uchi-files", JSON.stringify(this.items));
  },

  create(type) {
    const name = prompt(
      type === "folder" ? "Название папки:" : "Название файла:"
    );

    if (!name || !name.trim()) return;

    const clean = name.trim();

    if (this.items.some(x =>
      x.parent === this.currentFolder &&
      x.name.toLowerCase() === clean.toLowerCase()
    )) {
      alert("Такое имя уже существует!");
      return;
    }

    this.items.push({
      id: "item-" + Date.now(),
      name: clean,
      type,
      parent: this.currentFolder,
      content: type === "file" ? "" : undefined
    });

    this.save();
    this.render();
  },

  render() {
    const manager = document.querySelector(".uchi-file-manager");
    if (!manager) return;

    const list = manager.querySelector(".uchi-file-list");
    const breadcrumb = manager.querySelector(".uchi-breadcrumb");

    const folder = this.items.find(x => x.id === this.currentFolder);
    breadcrumb.textContent = folder ? "📁 " + folder.name : "🏠 Главная";

    const visible = this.items.filter(x => x.parent === this.currentFolder);

    if (!visible.length) {
      list.innerHTML = "<p>Здесь пока пусто</p>";
      return;
    }

    list.innerHTML = visible.map(item => `
      <div class="uchi-file-item" data-id="${item.id}">
        <span>${item.type === "folder" ? "📁" : "📄"}</span>
        <span>${this.escape(item.name)}</span>
        <button class="uchi-file-delete" data-delete="${item.id}">
          Удалить
        </button>
      </div>
    `).join("");
  },

  remove(id) {
    const item = this.items.find(x => x.id === id);
    if (!item || !confirm("Удалить «" + item.name + "»?")) return;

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
    const content = prompt("Редактировать " + file.name, file.content || "");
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

/* SETTINGS + WALLPAPER */

const UchiSettings = {
  initialized: false,

  init() {
    const win = document.getElementById("settings");
    if (!win) return;

    const content = win.querySelector(".window-content");
    if (!content) return;

    if (!this.initialized) {
      content.innerHTML = `
        <h2>⚙️ Настройки Uchi OS</h2>

        <h3>🖼️ Персонализация</h3>
        <p>Выбери фотографию для рабочего стола.</p>

        <input
          type="file"
          id="uchiWallpaperInput"
          accept="image/*"
          style="display:none"
        >

        <button id="uchiChooseWallpaper" class="start-app">
          📂 Выбрать фотографию
        </button>

        <button id="uchiResetWallpaper" class="start-app">
          ↩️ Вернуть стандартные обои
        </button>

        <p id="uchiWallpaperStatus">
          Поддерживаются JPG, PNG и WebP.
        </p>

        <hr>
        <h3>💻 О системе</h3>
        <p>Uchi OS 0.5 — Personalization</p>
      `;

      const input = content.querySelector("#uchiWallpaperInput");

      content.querySelector("#uchiChooseWallpaper")
        .addEventListener("click", () => input.click());

      input.addEventListener("change", event => {
        const file = event.target.files[0];
        if (file) this.setWallpaper(file);
        input.value = "";
      });

      content.querySelector("#uchiResetWallpaper")
        .addEventListener("click", () => this.resetWallpaper());

      this.initialized = true;
    }

    this.loadWallpaper();
  },

  setWallpaper(file) {
    if (!file.type.startsWith("image/")) {
      alert("Выбери изображение.");
      return;
    }

    const status = document.getElementById("uchiWallpaperStatus");
    status.textContent = "Загружаем фотографию...";

    const reader = new FileReader();

    reader.onload = () => {
      const image = new Image();

      image.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 1600 / Math.max(image.width, image.height));

        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);

        canvas.getContext("2d").drawImage(
          image, 0, 0, canvas.width, canvas.height
        );

        const data = canvas.toDataURL("image/jpeg", 0.8);

        try {
          localStorage.setItem("uchi-wallpaper", data);
          this.applyWallpaper(data);
          status.textContent = "Обои успешно установлены! 🎉";
        } catch {
          status.textContent = "Не удалось сохранить фото. Попробуй меньшее изображение.";
        }
      };

      image.onerror = () => {
        status.textContent = "Ошибка открытия изображения.";
      };

      image.src = reader.result;
    };

    reader.onerror = () => {
      status.textContent = "Ошибка чтения файла.";
    };

    reader.readAsDataURL(file);
  },

  applyWallpaper(data) {
    const desktop = document.getElementById("desktop");
    if (desktop) {
      desktop.style.backgroundImage = `url("${data}")`;
      desktop.style.backgroundSize = "cover";
      desktop.style.backgroundPosition = "center";
      desktop.style.backgroundRepeat = "no-repeat";
    }
  },

  loadWallpaper() {
    const saved = localStorage.getItem("uchi-wallpaper");
    if (saved) this.applyWallpaper(saved);
  },

  resetWallpaper() {
    localStorage.removeItem("uchi-wallpaper");

    const desktop = document.getElementById("desktop");
    if (desktop) {
      desktop.style.backgroundImage = "";
      desktop.style.backgroundSize = "";
      desktop.style.backgroundPosition = "";
      desktop.style.backgroundRepeat = "";
    }

    const status = document.getElementById("uchiWallpaperStatus");
    if (status) status.textContent = "Стандартные обои восстановлены.";
  }
};

console.log("Uchi OS 0.5 loaded!");

/* Uchi OS — Uchi Browser */

(() => {
  const HOME = "https://www.google.com/";

  document.addEventListener("DOMContentLoaded", () => {
    const desktop = document.getElementById("desktop");
    if (!desktop) return;

    const icons = document.querySelector(".icons");
    const startGrid = document.querySelector(".start-grid");

    function openBrowser() {
      if (typeof UchiDesktop !== "undefined") {
        UchiDesktop.openWindow("uchiBrowser");
      }
    }

    if (icons && !document.getElementById("browserDesktopIcon")) {
      const icon = document.createElement("div");
      icon.className = "app-icon";
      icon.id = "browserDesktopIcon";
      icon.innerHTML = "<div>🌐</div>Uchi Browser";
      icon.addEventListener("click", openBrowser);
      icons.appendChild(icon);
    }

    if (startGrid && !document.getElementById("browserStartButton")) {
      const button = document.createElement("button");
      button.className = "start-app";
      button.id = "browserStartButton";
      button.textContent = "🌐 Uchi Browser";
      button.addEventListener("click", openBrowser);
      startGrid.appendChild(button);
    }

    if (document.getElementById("uchiBrowser")) return;

    const win = document.createElement("div");
    win.className = "window";
    win.id = "uchiBrowser";
    win.style.width = "min(1100px, 95%)";
    win.style.height = "min(750px, 85vh)";
    win.style.minHeight = "450px";

    win.innerHTML = `
      <div class="window-head">🌐 Uchi Browser</div>
      <div class="window-content"
        style="padding:0;display:flex;flex-direction:column;height:calc(100% - 45px)">

        <div style="display:flex;gap:6px;padding:9px;background:#20232d;flex-wrap:wrap">
          <button id="browserBack">◀</button>
          <button id="browserForward">▶</button>
          <button id="browserReload">🔄</button>
          <button id="browserHome">🏠</button>
          <input id="browserAddress" type="text"
            placeholder="Введите адрес сайта..."
            style="flex:1;min-width:120px;padding:9px;border-radius:8px;border:1px solid #555;background:#111;color:white">
          <button id="browserGo">Перейти</button>
        </div>

        <div id="browserNotice"
          style="padding:6px 10px;background:#303746;color:#ddd;font-size:12px">
          Добро пожаловать в Uchi Browser!
        </div>

        <iframe id="browserFrame"
          title="Uchi Browser"
          style="flex:1;width:100%;border:0;background:white"
          referrerpolicy="no-referrer">
        </iframe>
      </div>
    `;

    desktop.appendChild(win);

    const frame = win.querySelector("#browserFrame");
    const address = win.querySelector("#browserAddress");
    const notice = win.querySelector("#browserNotice");
    
const externalButton = document.createElement("button");
externalButton.textContent = "↗ Открыть в браузере";
externalButton.style.margin = "6px";
externalButton.onclick = () => {
  const url = address.value.trim();
  if (url) {
    window.open(url, "_blank", "noopener,noreferrer");
  }
};

notice.after(externalButton);

    let history = [];
    let historyIndex = -1;

    function navigate(value, save = true) {
      let url = value.trim();
      if (!url) return;

      if (!/^https?:\/\//i.test(url)) {
        if (url.includes(".") && !url.includes(" ")) {
          url = "https://" + url;
        } else {
          url = "https://www.google.com/search?q=" + encodeURIComponent(url);
        }
      }

      try {
        new URL(url);
      } catch {
        notice.textContent = "Не удалось распознать адрес.";
        return;
      }

      if (save) {
        history = history.slice(0, historyIndex + 1);
        history.push(url);
        historyIndex++;
      }

      address.value = url;
      frame.src = url;
      notice.textContent = "Загружается: " + url;
    }

    win.querySelector("#browserGo").onclick = () => navigate(address.value);
    address.addEventListener("keydown", event => {
      if (event.key === "Enter") navigate(address.value);
    });

    win.querySelector("#browserHome").onclick = () => navigate(HOME);

    win.querySelector("#browserReload").onclick = () => {
      if (historyIndex >= 0) navigate(history[historyIndex], false);
    };

    win.querySelector("#browserBack").onclick = () => {
      if (historyIndex > 0) {
        historyIndex--;
        navigate(history[historyIndex], false);
      }
    };

    win.querySelector("#browserForward").onclick = () => {
      if (historyIndex < history.length - 1) {
        historyIndex++;
        navigate(history[historyIndex], false);
      }
    };

    frame.addEventListener("load", () => {
      notice.textContent = "Страница загружена. Некоторые сайты могут запрещать встроенный просмотр.";
    });
     // Домашняя страница Uchi Browser
    frame.removeAttribute("src");

    const home = document.createElement("div");
    home.style.cssText = `
      flex:1;
      display:flex;
      flex-direction:column;
      align-items:center;
      justify-content:center;
      background:#111827;
      color:white;
      padding:20px;
      text-align:center;
    `;

    home.innerHTML = `
      <div style="font-size:65px">🌐</div>
      <h1>Uchi Browser</h1>
      <p>Твой интернет — твои правила!</p>
      <form id="uchiSearch" style="width:min(500px,100%);display:flex;gap:8px">
        <input id="uchiSearchInput" placeholder="Поиск в Google..."
          style="flex:1;min-width:0;padding:13px;border-radius:12px;border:0">
        <button style="padding:12px;border:0;border-radius:12px">🔎</button>
      </form>
    `;

    frame.style.display = "none";
    frame.after(home);

    home.querySelector("#uchiSearch").addEventListener("submit", event => {
      event.preventDefault();
      const query = home.querySelector("#uchiSearchInput").value.trim();
      if (query) {
        window.open(
          "https://www.google.com/search?q=" + encodeURIComponent(query),
          "_blank",
          "noopener,noreferrer"
        );
      }
    });
  });
})();
