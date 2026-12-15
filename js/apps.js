/* Uchi OS 0.8 — Complete Apps System */

/* ========================================
   WINDOW HELPER
======================================== */

const UchiWindow = {
  create(id, title, icon, width = "850px") {
    let win = document.getElementById(id);
    if (win) return win;

    const desktop = document.getElementById("desktop");
    if (!desktop) return null;

    win = document.createElement("div");
    win.id = id;
    win.className = "window";
    win.style.width = `min(${width}, 92vw)`;
    win.style.height = "min(650px, 85vh)";

    win.innerHTML = `
      <div class="window-head">
        <span>${icon} ${title}</span>
      </div>
      <div class="window-content" id="${id}Content"></div>
    `;

    desktop.appendChild(win);

    return win;
  },

  open(id) {
    const win = document.getElementById(id);
    if (!win) return false;

    if (typeof UchiDesktop !== "undefined") {
      UchiDesktop.openWindow(id);
    } else {
      win.style.display = "block";
    }

    return true;
  },

  addIcon(id, name, icon, callback) {
    const container = document.querySelector(".icons");
    if (!container || container.querySelector(`[data-app="${id}"]`)) return;

    const element = document.createElement("div");
    element.className = "app-icon";
    element.dataset.app = id;
    element.innerHTML = `<div>${icon}</div><span>${name}</span>`;
    element.title = name;
    element.addEventListener("dblclick", event => {
      if (element.dataset.dragged === "true") {
        element.dataset.dragged = "false";
        return;
      }
      callback?.(event);
    });

    container.appendChild(element);
    container.querySelectorAll(".app-icon").forEach(item => this.placeDesktopIcon(item, container));
    this.enableDesktopIconDragging(element, container);
  },

  placeDesktopIcon(element, container) {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem("uchi-desktop-icon-positions") || "{}"); } catch (_) {}
    const area = container.getBoundingClientRect();
    const id = element.dataset.app;
    const maxX = Math.max(0, area.width - element.offsetWidth);
    const maxY = Math.max(0, area.height - element.offsetHeight);
    if (saved[id] && Number.isFinite(saved[id].x) && Number.isFinite(saved[id].y)) {
      element.style.left = Math.max(0, Math.min(saved[id].x, maxX)) + "px";
      element.style.top = Math.max(0, Math.min(saved[id].y, maxY)) + "px";
      return;
    }
    const items = [...container.querySelectorAll(".app-icon")];
    const index = items.indexOf(element);
    const columns = Math.max(1, Math.floor((area.width + 12) / 108));
    const rows = Math.max(1, Math.ceil(items.length / columns));
    const col = index % columns;
    const row = Math.floor(index / columns);
    const x = columns === 1 ? 0 : col * Math.max(0, maxX) / (columns - 1);
    const y = rows === 1 ? 0 : row * Math.max(0, maxY) / (rows - 1);
    element.style.left = Math.round(x) + "px";
    element.style.top = Math.round(y) + "px";
  },

  layoutDesktopIcons() {
    const container = document.querySelector(".icons");
    if (!container) return false;
    const area = container.getBoundingClientRect();
    if (area.width < 100 || area.height < 100) return false;

    let saved = {};
    try { saved = JSON.parse(localStorage.getItem("uchi-desktop-icon-positions") || "{}"); } catch (_) {}
    const used = [];
    const items = [...container.querySelectorAll(".app-icon")];

    items.forEach(element => {
      const id = element.dataset.app;
      const pos = saved[id];
      const width = element.offsetWidth || 86;
      const height = element.offsetHeight || 82;
      const maxX = Math.max(0, area.width - width);
      const maxY = Math.max(0, area.height - height);
      const valid = pos && Number.isFinite(pos.x) && Number.isFinite(pos.y);
      const x = valid ? Math.max(0, Math.min(pos.x, maxX)) : 0;
      const y = valid ? Math.max(0, Math.min(pos.y, maxY)) : 0;
      const overlaps = used.some(p => Math.abs(p.x - x) < width - 8 && Math.abs(p.y - y) < height - 8);

      if (!valid || overlaps) delete saved[id];
      if (saved[id]) {
        element.style.left = x + "px";
        element.style.top = y + "px";
      } else {
        this.placeDesktopIcon(element, container);
      }
      const finalX = parseFloat(element.style.left) || 0;
      const finalY = parseFloat(element.style.top) || 0;
      used.push({ x: finalX, y: finalY });
      if (element.dataset.dragReady !== "true") {
        this.enableDesktopIconDragging(element, container);
        element.dataset.dragReady = "true";
      }
    });

    try { localStorage.setItem("uchi-desktop-icon-positions", JSON.stringify(saved)); } catch (_) {}
    return true;
  },

  enableDesktopIconDragging(element, container) {
    let startX = 0, startY = 0, originX = 0, originY = 0;
    let moved = false;
    let suppressClickUntil = 0;

    // A drag must never be interpreted as the click that launches an app.
    element.addEventListener("click", event => {
      if (Date.now() <= suppressClickUntil) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
      }
    }, true);

    element.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      startX = event.clientX;
      startY = event.clientY;
      originX = parseFloat(element.style.left) || 0;
      originY = parseFloat(element.style.top) || 0;
      moved = false;
      element.setPointerCapture?.(event.pointerId);
    });

    element.addEventListener("pointermove", event => {
      if (!element.hasPointerCapture?.(event.pointerId)) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;

      // Ignore tiny hand movement; start dragging only after a clear gesture.
      if (!moved && Math.hypot(dx, dy) < 8) return;
      moved = true;

      const area = container.getBoundingClientRect();
      const maxX = Math.max(0, area.width - element.offsetWidth);
      const maxY = Math.max(0, area.height - element.offsetHeight);
      element.style.left = Math.max(0, Math.min(originX + dx, maxX)) + "px";
      element.style.top = Math.max(0, Math.min(originY + dy, maxY)) + "px";
      element.dataset.dragged = "true";
    });

    const finish = event => {
      if (!element.hasPointerCapture?.(event.pointerId)) return;
      element.releasePointerCapture(event.pointerId);
      if (!moved) return;

      // Suppress the synthetic click generated when the pointer is released.
      suppressClickUntil = Date.now() + 700;
      const positions = {};
      try {
        Object.assign(positions, JSON.parse(
          localStorage.getItem("uchi-desktop-icon-positions") || "{}"
        ));
      } catch (_) {}

      positions[element.dataset.app] = {
        x: parseFloat(element.style.left) || 0,
        y: parseFloat(element.style.top) || 0
      };
      try {
        localStorage.setItem("uchi-desktop-icon-positions", JSON.stringify(positions));
      } catch (_) {}

      setTimeout(() => { element.dataset.dragged = "false"; }, 700);
    };

    element.addEventListener("pointerup", finish);
    element.addEventListener("pointercancel", finish);
  },

  addStartButton(id, name, icon, callback) {
    const container = document.querySelector(".start-grid");
    if (!container || container.querySelector(`[data-app="${id}"]`)) return;

    const button = document.createElement("button");
    button.className = "start-app";
    button.dataset.app = id;
    button.innerHTML = `<div>${icon}</div>${name}`;
    button.addEventListener("click", callback);

    container.appendChild(button);
  }
};


/* ========================================
   APPS REGISTRY
======================================== */

const UchiApps = {
    installed: [
    { id: "files", name: "Файлы", icon: "📁" },
    { id: "settings", name: "Настройки", icon: "⚙️" },
    { id: "about", name: "О системе", icon: "💻" },
    { id: "uchiBrowser", name: "Uchi Browser", icon: "🌐" },
    { id: "uchiStore", name: "Uchi Store", icon: "🛍️" },
    { id: "chatly", name: "Chatly", icon: "💬" }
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

    if (id === "files") {
      UchiFileManager.init();
      UchiWindow.open("files");
    }

    if (id === "settings") {
      UchiSettings.init();
      UchiWindow.open("settings");
    }

    if (id === "about") {
      UchiWindow.open("about");
    }

    if (id === "uchiBrowser") {
      UchiBrowser.init();
      UchiWindow.open("uchiBrowser");
    }

    if (id === "uchiStore") {
      UchiStore.init();
      UchiWindow.open("uchiStore");
    }
         if (id === "chatly") {
      UchiChatly.init();
      UchiWindow.open("chatly");
    }

    return true;
  }
};


/* ========================================
   FILE MANAGER
======================================== */

const UchiFileManager = {
  items: [],
  currentFolder: null,

  init() {
    const win = document.getElementById("files");
    if (!win) return;

    try {
      this.items = JSON.parse(localStorage.getItem("uchi-files")) || [];
    } catch {
      this.items = [];
    }

    if (!this.items.length) {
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
    }

    const content = win.querySelector(".window-content");
    if (!content) return;

    if (!content.querySelector(".uchi-file-manager")) {
      content.innerHTML = `
        <div class="uchi-file-manager">
          <h2>📁 Файловый менеджер</h2>

          <div class="file-toolbar">
            <button data-action="folder">📁 Новая папка</button>
            <button data-action="file">📄 Новый файл</button>
            <button data-action="back">⬅ Назад</button>
          </div>

          <p class="file-breadcrumb">🏠 Главная</p>
          <div class="file-list"></div>
        </div>

        <style>
          .uchi-file-manager button {
            border:0;
            border-radius:9px;
            padding:9px 13px;
            margin:3px;
            background:#d0bcff;
            color:#381e72;
            cursor:pointer;
          }

          .file-toolbar {
            display:flex;
            flex-wrap:wrap;
            gap:5px;
          }

          .file-item {
            display:flex;
            align-items:center;
            gap:10px;
            padding:12px;
            margin:7px 0;
            border-radius:12px;
            background:#ffffff12;
            cursor:pointer;
          }

          .file-item:hover {
            background:#ffffff25;
          }

          .file-delete {
            margin-left:auto;
          }
        </style>
      `;

      content.addEventListener("click", event => {
        const action = event.target.closest("[data-action]");

        if (action) {
          const type = action.dataset.action;

          if (type === "folder") this.create("folder");
          if (type === "file") this.create("file");
          if (type === "back") this.goBack();

          return;
        }

        const deleteButton = event.target.closest("[data-delete]");

        if (deleteButton) {
          event.stopPropagation();
          this.remove(deleteButton.dataset.delete);
          return;
        }

        const element = event.target.closest(".file-item");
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
    }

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

    if (this.items.some(item =>
      item.parent === this.currentFolder &&
      item.name.toLowerCase() === clean.toLowerCase()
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
    const manager = document.querySelector("#files .uchi-file-manager");
    if (!manager) return;

    const list = manager.querySelector(".file-list");
    const breadcrumb = manager.querySelector(".file-breadcrumb");

    const folder = this.items.find(x => x.id === this.currentFolder);
    breadcrumb.textContent = folder ? "📁 " + folder.name : "🏠 Главная";

    const visible = this.items.filter(
      item => item.parent === this.currentFolder
    );

    if (!visible.length) {
      list.innerHTML = "<p>Здесь пока пусто.</p>";
      return;
    }

    list.innerHTML = visible.map(item => `
      <div class="file-item" data-id="${this.escape(item.id)}">
        <span>${item.type === "folder" ? "📁" : "📄"}</span>
        <span>${this.escape(item.name)}</span>
        <button class="file-delete" data-delete="${this.escape(item.id)}">
          Удалить
        </button>
      </div>
    `).join("");
  },

  remove(id) {
    const item = this.items.find(x => x.id === id);
    if (!item || !confirm(`Удалить «${item.name}»?`)) return;

    const removeTree = parentId => {
      this.items
        .filter(x => x.parent === parentId)
        .forEach(child => removeTree(child.id));

      this.items = this.items.filter(x => x.id !== parentId);
    };

    removeTree(id);

    if (this.currentFolder === id) this.currentFolder = null;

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


/* ========================================
   SETTINGS
======================================== */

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
          hidden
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
        <p>Версия системы: <strong><span id="systemVersion">${UchiOS.versionLabel || UchiOS.version}</span></strong></p><p style="color:#d9ad55;font-size:12px">BETA · Тестовая сборка</p>
      `;

      const input = content.querySelector("#uchiWallpaperInput");

      content.querySelector("#uchiChooseWallpaper").onclick = () => {
        input.click();
      };

      input.addEventListener("change", event => {
        const file = event.target.files[0];
        if (file) this.setWallpaper(file);
        input.value = "";
      });

      content.querySelector("#uchiResetWallpaper").onclick = () => {
        this.resetWallpaper();
      };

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
        const scale = Math.min(
          1,
          1600 / Math.max(image.width, image.height)
        );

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
          status.textContent =
            "Не удалось сохранить фото. Попробуй меньшее изображение.";
        }
      };

      image.onerror = () => {
        status.textContent = "Ошибка открытия изображения.";
      };

      image.src = reader.result;
    };

    reader.onerror = () => {
      status.textContent = "Ошибка чтения изображения.";
    };

    reader.readAsDataURL(file);
  },

  applyWallpaper(data) {
    const desktop = document.getElementById("desktop");
    if (!desktop) return;

    desktop.style.backgroundImage = `url("${data}")`;
    desktop.style.backgroundSize = "cover";
    desktop.style.backgroundPosition = "center";
    desktop.style.backgroundRepeat = "no-repeat";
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


/* ========================================
   UCHI BROWSER
======================================== */

const UchiBrowser = {
  initialized: false,
  history: [],
  historyIndex: -1,

  init() {
    const win = UchiWindow.create(
      "uchiBrowser",
      "Uchi Browser",
      "🌐",
      "900px"
    );

    if (!win) return;

    const content = win.querySelector(".window-content");

    if (this.initialized) return;

    content.innerHTML = `
      <div class="uchi-browser">
        <div class="browser-toolbar">
          <button id="ubBack">⬅</button>
          <button id="ubForward">➡</button>
          <button id="ubReload">🔄</button>
          <button id="ubHome">🏠</button>
          <input id="ubAddress" placeholder="Поиск или адрес сайта">
          <button id="ubGo">Перейти</button>
        </div>

        <div id="ubContent" class="browser-content">
          <div class="browser-home">
            <h1>🌐 Uchi Browser</h1>
            <p>Интернет в Uchi OS</p>
            <input id="ubSearch" placeholder="Что будем искать?">
            <button id="ubSearchButton">🔎 Найти</button>
            <p>Поиск работает через Wikipedia.</p>
          </div>
        </div>
      </div>

      <style>
        .uchi-browser {
          height:100%;
          display:flex;
          flex-direction:column;
          min-height:350px;
        }

        .browser-toolbar {
          display:flex;
          flex-wrap:wrap;
          gap:5px;
          padding:8px;
          background:#222633;
        }

        .browser-toolbar button,
        .browser-home button {
          border:0;
          border-radius:8px;
          padding:8px 11px;
          background:#d0bcff;
          color:#381e72;
          cursor:pointer;
        }

        .browser-toolbar input,
        .browser-home input {
          min-width:100px;
          flex:1;
          padding:9px;
          border-radius:8px;
          border:1px solid #888;
          background:white;
          color:#222;
        }

        .browser-content {
          flex:1;
          min-height:300px;
          overflow:auto;
          padding:14px;
        }

        .browser-home {
          text-align:center;
          max-width:650px;
          margin:45px auto;
        }

        .browser-result {
          padding:14px;
          margin:10px 0;
          border-radius:12px;
          background:#ffffff12;
        }

        .browser-result a {
          color:#b9a1ff;
          font-weight:bold;
        }

        .browser-frame {
          width:100%;
          height:100%;
          min-height:450px;
          border:0;
          background:white;
        }
      </style>
    `;

    const $ = id => content.querySelector("#" + id);

    $("ubBack").onclick = () => this.go(-1);
    $("ubForward").onclick = () => this.go(1);
    $("ubReload").onclick = () => this.reload();
    $("ubHome").onclick = () => this.home();
    $("ubGo").onclick = () => this.navigate($("ubAddress").value);

    $("ubAddress").addEventListener("keydown", event => {
      if (event.key === "Enter") this.navigate($("ubAddress").value);
    });

    $("ubSearchButton").onclick = () => this.search($("ubSearch").value);

    $("ubSearch").addEventListener("keydown", event => {
      if (event.key === "Enter") this.search($("ubSearch").value);
    });

    this.initialized = true;

    UchiWindow.addIcon("uchiBrowser", "Uchi Browser", "🌐", () => {
      UchiWindow.open("uchiBrowser");
    });

    UchiWindow.addStartButton("uchiBrowser", "Uchi Browser", "🌐", () => {
      UchiWindow.open("uchiBrowser");
    });
  },

  getContent() {
    return document.querySelector("#uchiBrowser #ubContent");
  },

  getAddress() {
    return document.querySelector("#uchiBrowser #ubAddress");
  },

  home() {
    const content = this.getContent();
    if (!content) return;

    content.innerHTML = `
      <div class="browser-home">
        <h1>🌐 Uchi Browser</h1>
        <p>Добро пожаловать!</p>
        <input id="ubSearch" placeholder="Что будем искать?">
        <button id="ubSearchButton">🔎 Найти</button>
      </div>
    `;

    const input = content.querySelector("#ubSearch");

    content.querySelector("#ubSearchButton").onclick = () => {
      this.search(input.value);
    };

    input.addEventListener("keydown", event => {
      if (event.key === "Enter") this.search(input.value);
    });

    if (this.getAddress()) this.getAddress().value = "";
  },

  navigate(value, saveHistory = true) {
    let address = String(value || "").trim();
    if (!address) return;

    if (!/^https?:\/\//i.test(address)) {
      if (address.includes(".") && !address.includes(" ")) {
        address = "https://" + address;
      } else {
        this.search(address, saveHistory);
        return;
      }
    }

    if (saveHistory) this.addHistory(address);

    const content = this.getContent();
    if (!content) return;

    content.innerHTML = `
      <p>Некоторые сайты запрещают открытие внутри окна.</p>
      <button id="ubExternal">Открыть в новой вкладке ↗</button>
      <iframe class="browser-frame"
        src="${this.escape(address)}"
        referrerpolicy="no-referrer">
      </iframe>
    `;

    content.querySelector("#ubExternal").onclick = () => {
      window.open(address, "_blank", "noopener");
    };

    if (this.getAddress()) this.getAddress().value = address;
  },

  async search(query, saveHistory = true) {
    query = String(query || "").trim();
    if (!query) return;

    if (saveHistory) this.addHistory("search:" + query);

    const content = this.getContent();
    if (!content) return;

    content.innerHTML = "<p>🔎 Ищем информацию...</p>";

    if (this.getAddress()) this.getAddress().value = query;

    try {
      const url =
        "https://ru.wikipedia.org/w/api.php?action=query&list=search" +
        "&srsearch=" + encodeURIComponent(query) +
        "&format=json&origin=*&utf8=1&srlimit=10";

      const response = await fetch(url);
      if (!response.ok) throw new Error("Ошибка поиска");

      const data = await response.json();
      const results = data.query.search || [];

      if (!results.length) {
        content.innerHTML = "<h3>Ничего не найдено</h3>";
        return;
      }

      content.innerHTML = `
        <h2>Результаты поиска: ${this.escape(query)}</h2>

        ${results.map(item => `
          <div class="browser-result">
            <a href="https://ru.wikipedia.org/wiki/${encodeURIComponent(
              item.title.replace(/ /g, "_")
            )}" target="_blank" rel="noopener">
              ${this.escape(item.title)}
            </a>

            <p>${this.cleanSnippet(item.snippet)}</p>

            <button data-title="${this.escape(item.title)}">
              Открыть статью
            </button>
          </div>
        `).join("")}
      `;

      content.querySelectorAll("[data-title]").forEach(button => {
        button.onclick = () => this.openArticle(button.dataset.title);
      });

    } catch {
      content.innerHTML = `
        <h3>Не удалось выполнить поиск</h3>
        <p>Проверь подключение к интернету.</p>
      `;
    }
  },

  openArticle(title) {
    this.navigate(
      "https://ru.wikipedia.org/wiki/" + encodeURIComponent(
        title.replace(/ /g, "_")
      )
    );
  },

  addHistory(value) {
    this.history = this.history.slice(0, this.historyIndex + 1);
    this.history.push(value);
    this.historyIndex = this.history.length - 1;
  },

  go(direction) {
    const index = this.historyIndex + direction;

    if (index < 0 || index >= this.history.length) return;

    this.historyIndex = index;

    const value = this.history[index];

    if (value.startsWith("search:")) {
      this.search(value.slice(7), false);
    } else {
      this.navigate(value, false);
    }
  },

  reload() {
    const frame = this.getContent()?.querySelector("iframe");

    if (frame) frame.src = frame.src;
    else this.home();
  },

  cleanSnippet(value) {
    const div = document.createElement("div");
    div.innerHTML = value || "";
    return this.escape(div.textContent || "");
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
/* ========================================
   UCHI STORE
======================================== */

const UchiStore = {
  initialized: false,

  games: [
    {
      id: "pixel-runner",
      name: "Pixel Runner",
      icon: "🏃",
      type: "2D",
      description: "Прыгай через препятствия."
    },
    {
      id: "cube-explorer",
      name: "Cube Explorer",
      icon: "🧊",
      type: "3D",
      description: "Исследуй мир кубов."
    },
    {
      id: "space-adventure",
      name: "Space Adventure",
      icon: "🚀",
      type: "2D",
      description: "Лети сквозь космос."
    },
    {
      id: "speed-racer",
      name: "Speed Racer",
      icon: "🏎️",
      type: "3D",
      description: "Гонки на высокой скорости."
    }
  ],

  library: [],

  init() {
    try {
      this.library = JSON.parse(
        localStorage.getItem("uchi-store-library")
      ) || [];
    } catch {
      this.library = [];
    }

    UchiWindow.create("uchiStore", "Uchi Store", "🛍️", "900px");

    if (!this.initialized) {
      const content = document.querySelector("#uchiStore .window-content");

      content.innerHTML = `
        <h2>🛍️ Uchi Store</h2>
        <p>Игры для Uchi OS</p>
        <div id="uchiStoreGames" class="store-games"></div>

        <style>
          .store-games {
            display:grid;
            grid-template-columns:repeat(auto-fit,minmax(190px,1fr));
            gap:14px;
          }

          .store-card {
            padding:16px;
            border-radius:16px;
            background:#ffffff12;
          }

          .store-card .game-icon {
            font-size:42px;
          }

          .store-card button {
            border:0;
            border-radius:10px;
            padding:10px 14px;
            background:#d0bcff;
            color:#381e72;
            cursor:pointer;
          }
        </style>
      `;

      UchiWindow.addIcon("uchiStore", "Uchi Store", "🛍️", () => this.open());
      UchiWindow.addStartButton("uchiStore", "Uchi Store", "🛍️", () => this.open());

      this.initialized = true;
    }

    this.render();
  },

  save() {
    localStorage.setItem(
      "uchi-store-library",
      JSON.stringify(this.library)
    );
  },

  open() {
    this.init();
    UchiWindow.open("uchiStore");
  },

  render() {
    const container = document.getElementById("uchiStoreGames");
    if (!container) return;

    container.innerHTML = this.games.map(game => {
      const installed = this.library.includes(game.id);

      return `
        <div class="store-card">
          <div class="game-icon">${game.icon}</div>
          <h3>${game.name}</h3>
          <small>${game.type}</small>
          <p>${game.description}</p>
          <button data-game="${game.id}">
            ${installed ? "▶ Играть" : "⬇ Установить"}
          </button>
        </div>
      `;
    }).join("");

    container.querySelectorAll("[data-game]").forEach(button => {
      button.onclick = () => {
        const id = button.dataset.game;

        if (!this.library.includes(id)) {
          this.library.push(id);
          this.save();
          this.render();
        } else {
          UchiStoreGames.launch(id);
        }
      };
    });
  }
};


/* ========================================
   UCHI GAMES ENGINE
======================================== */

const UchiStoreGames = {
  frame: null,
  cleanup: null,
  splashTimer: null,
  running: false,

  stop() {
    this.running = false;
    if (this.splashTimer) {
      clearTimeout(this.splashTimer);
      this.splashTimer = null;
    }

    if (this.frame) {
      cancelAnimationFrame(this.frame);
      this.frame = null;
    }

    if (this.cleanup) {
      this.cleanup();
      this.cleanup = null;
    }
  },

  launch(id) {
    this.stop();

    const game = UchiStore.games.find(item => item.id === id);
    if (!game) return;

    const win = UchiWindow.create(
      "uchiGameWindow",
      game.name,
      game.icon,
      "900px"
    );

    if (!win) return;

    const head = win.querySelector(".window-head");
    const content = win.querySelector(".window-content");

    head.querySelector(".game-back")?.remove();

    const back = document.createElement("button");
    back.className = "game-back";
    back.textContent = "← В магазин";
    back.style.cssText =
      "border:0;border-radius:8px;padding:7px 12px;" +
      "background:#d0bcff;color:#381e72;cursor:pointer";

    head.appendChild(back);

    back.onclick = () => {
      this.stop();
      UchiWindow.open("uchiStore");
    };

    content.style.cssText =
      "padding:0;overflow:hidden;background:#080d1b;color:white";

    UchiWindow.open("uchiGameWindow");

    // Shared animated intro shown before every Uchi Store game.
    content.innerHTML = `
      <section class="uchi-game-splash" aria-label="Заставка игры">
        <div class="uchi-splash-orbit uchi-orbit-one"></div>
        <div class="uchi-splash-orbit uchi-orbit-two"></div>
        <div class="uchi-splash-stars"></div>
        <div class="uchi-splash-content">
          <div class="uchi-splash-brand">UCHI <span>GAMES</span></div>
          <div class="uchi-splash-icon">${game.icon}</div>
          <h1>${game.name}</h1>
          <p>ПРИГОТОВЬСЯ К ИГРЕ</p>
          <div class="uchi-splash-progress"><i></i></div>
          <small>Загрузка игры…</small>
        </div>
      </section>
      <style>
        .uchi-game-splash {
          position:relative; isolation:isolate; display:grid; place-items:center;
          min-height:390px; height:100%; overflow:hidden; border-radius:14px;
          background:radial-gradient(ellipse at 50% 45%,#27376b 0%,#111b39 42%,#070b18 100%);
          font-family:Arial,sans-serif; text-align:center;
        }
        .uchi-splash-content { position:relative; z-index:2; padding:32px 16px; animation:uchiSplashEnter .8s cubic-bezier(.2,.8,.2,1) both; }
        .uchi-splash-brand { font-size:13px; font-weight:900; letter-spacing:7px; color:#e7eaff; opacity:.9; }
        .uchi-splash-brand span { color:#b9a2ff; }
        .uchi-splash-icon { font-size:76px; line-height:1.2; margin:22px 0 8px; filter:drop-shadow(0 0 22px #a88affaa); animation:uchiIconFloat 2s ease-in-out infinite; }
        .uchi-splash-content h1 { margin:8px 0; color:white; font-size:clamp(25px,5vw,42px); letter-spacing:1px; text-shadow:0 4px 24px #a78bfa66; }
        .uchi-splash-content p { color:#b9c5ed; font-size:11px; font-weight:700; letter-spacing:4px; margin:14px 0 25px; }
        .uchi-splash-progress { width:min(230px,65vw); height:5px; margin:0 auto 12px; overflow:hidden; border-radius:9px; background:#ffffff20; }
        .uchi-splash-progress i { display:block; width:35%; height:100%; border-radius:9px; background:linear-gradient(90deg,#8b7cff,#62e5db); animation:uchiSplashLoad 2.25s ease-in-out forwards; box-shadow:0 0 14px #9b8cff; }
        .uchi-splash-content small { color:#aab5d7; font-size:11px; letter-spacing:1px; }
        .uchi-splash-orbit { position:absolute; z-index:1; width:280px; height:280px; border:1px solid #a99aff25; border-radius:50%; animation:uchiOrbit 12s linear infinite; }
        .uchi-orbit-one { width:330px; height:330px; }
        .uchi-orbit-two { width:450px; height:450px; animation-direction:reverse; border-style:dashed; }
        .uchi-splash-stars { position:absolute; inset:0; opacity:.45; background-image:radial-gradient(#fff 1px,transparent 1.5px); background-size:37px 37px; animation:uchiStars 18s linear infinite; }
        @keyframes uchiSplashEnter { from { opacity:0; transform:translateY(18px) scale(.96); } to { opacity:1; transform:translateY(0) scale(1); } }
        @keyframes uchiIconFloat { 0%,100% { transform:translateY(0) rotate(-4deg); } 50% { transform:translateY(-10px) rotate(4deg); } }
        @keyframes uchiSplashLoad { from { width:0; } to { width:100%; } }
        @keyframes uchiOrbit { to { transform:rotate(360deg); } }
        @keyframes uchiStars { to { background-position:37px 37px; } }
        @media (prefers-reduced-motion:reduce) { .uchi-splash-content,.uchi-splash-icon,.uchi-splash-progress i,.uchi-splash-orbit,.uchi-splash-stars { animation:none!important; } .uchi-splash-progress i { width:100%; } }
      </style>
    `;

    this.splashTimer = setTimeout(() => {
      this.splashTimer = null;
      if (!this.running && document.getElementById("uchiGameWindow") === win) {
        content.style.cssText =
          "padding:12px;overflow:auto;background:#111522;color:white";
        if (id === "pixel-runner") this.pixelRunner(content);
        if (id === "cube-explorer") this.cubeExplorer(content);
        if (id === "space-adventure") this.spaceAdventure(content);
        if (id === "speed-racer") this.speedRacer(content);
      }
    }, 2500);
  },

  makeCanvas(content, title, description, width = 700, height = 350) {
    content.innerHTML = `
      <h2>${title}</h2>
      <p>${description}</p>
      <canvas id="uchiGameCanvas"
        width="${width}"
        height="${height}"
        style="display:block;width:100%;max-width:${width}px;
        background:#101827;border-radius:12px">
      </canvas>
      <p id="uchiGameScore">Очки: 0</p>
      <button id="uchiGameRestart">🔄 Заново</button>

      <style>
        #uchiGameRestart {
          border:0;
          border-radius:9px;
          padding:10px 15px;
          background:#d0bcff;
          color:#381e72;
          cursor:pointer;
        }
      </style>
    `;

    return {
      canvas: content.querySelector("#uchiGameCanvas"),
      ctx: content.querySelector("#uchiGameCanvas").getContext("2d"),
      score: content.querySelector("#uchiGameScore"),
      restart: content.querySelector("#uchiGameRestart")
    };
  },


  /* PIXEL RUNNER */

  pixelRunner(content) {
    const ui = this.makeCanvas(
      content,
      "🏃 Pixel Runner",
      "Пробел, стрелка вверх или кнопка — прыжок!",
      700,
      300
    );

    const ctx = ui.ctx;
    const player = { x: 65, y: 220, vy: 0, size: 28 };

    let obstacles = [];
    let score = 0;
    let last = 0;
    let gameOver = false;

    const jump = () => {
      if (!gameOver && player.y >= 220) {
        player.vy = -11;
      }
    };

    const key = event => {
      if (event.code === "Space" || event.code === "ArrowUp") {
        event.preventDefault();
        jump();
      }
    };

    document.addEventListener("keydown", key);

    const button = document.createElement("button");
    button.textContent = "⬆ Прыжок";
    button.style.cssText =
      "margin:8px;padding:10px;border:0;border-radius:9px;" +
      "background:#d0bcff;color:#381e72";
    content.appendChild(button);
    button.onclick = jump;

    const reset = () => {
      player.y = 220;
      player.vy = 0;
      obstacles = [];
      score = 0;
      last = 0;
      gameOver = false;
      ui.score.textContent = "Очки: 0";
    };

    ui.restart.onclick = () => {
      this.stop();
      reset();
      this.running = true;
      this.frame = requestAnimationFrame(loop);
    };

    const loop = time => {
      if (!this.running) return;

      const dt = Math.min((time - (last || time)) / 16.67, 2);
      last = time;

      ctx.clearRect(0, 0, 700, 300);

      ctx.fillStyle = "#263b60";
      ctx.fillRect(0, 250, 700, 50);

      if (!gameOver) {
        player.vy += 0.6 * dt;
        player.y += player.vy * dt;

        if (player.y > 220) {
          player.y = 220;
          player.vy = 0;
        }

        if (Math.random() < 0.025 * dt) {
          obstacles.push({
            x: 700,
            w: 22,
            h: 30 + Math.random() * 35
          });
        }

        obstacles.forEach(o => {
          o.x -= 5 * dt;

          if (
            player.x + player.size > o.x &&
            player.x < o.x + o.w &&
            player.y + player.size > 250 - o.h
          ) {
            gameOver = true;
          }
        });

        obstacles = obstacles.filter(o => o.x > -40);
        score += dt;
        ui.score.textContent = "Очки: " + Math.floor(score / 5);
      }

      ctx.fillStyle = "#d0bcff";
      ctx.fillRect(player.x, player.y, player.size, player.size);

      ctx.fillStyle = "#ff7979";
      obstacles.forEach(o => {
        ctx.fillRect(o.x, 250 - o.h, o.w, o.h);
      });

      if (gameOver) {
        ctx.fillStyle = "white";
        ctx.font = "30px Arial";
        ctx.fillText("ИГРА ОКОНЧЕНА", 220, 130);
      }

      if (!gameOver) {
        this.frame = requestAnimationFrame(loop);
      }
    };

    this.running = true;
    this.cleanup = () => {
      document.removeEventListener("keydown", key);
    };

    this.frame = requestAnimationFrame(loop);
  },


  /* CUBE EXPLORER */

  cubeExplorer(content) {
    const ui = this.makeCanvas(
      content,
      "🧊 Cube Explorer",
      "WASD — движение. Стрелки — обзор.",
      700,
      380
    );

    const ctx = ui.ctx;
    const keys = {};

    let x = 0;
    let z = 0;
    let angle = 0;

    const keydown = event => {
      keys[event.key.toLowerCase()] = true;
    };

    const keyup = event => {
      keys[event.key.toLowerCase()] = false;
    };

    document.addEventListener("keydown", keydown);
    document.addEventListener("keyup", keyup);

    const drawCube = (cx, cy, size, color) => {
      const h = size * 0.55;

      ctx.fillStyle = color;
      ctx.fillRect(cx - size / 2, cy - h / 2, size, h);

      ctx.fillStyle = "#ffffff30";
      ctx.beginPath();
      ctx.moveTo(cx - size / 2, cy - h / 2);
      ctx.lineTo(cx, cy - h);
      ctx.lineTo(cx + size / 2, cy - h / 2);
      ctx.lineTo(cx, cy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#00000030";
      ctx.beginPath();
      ctx.moveTo(cx + size / 2, cy - h / 2);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + h / 2);
      ctx.lineTo(cx + size / 2, cy);
      ctx.closePath();
      ctx.fill();
    };

    const reset = () => {
      x = 0;
      z = 0;
      angle = 0;
    };

    ui.restart.onclick = reset;

    const loop = () => {
      if (!this.running) return;

      if (keys.w || keys.arrowup) z += 0.12;
      if (keys.s || keys.arrowdown) z -= 0.12;
      if (keys.a) x -= 0.12;
      if (keys.d) x += 0.12;
      if (keys.arrowleft) angle -= 0.04;
      if (keys.arrowright) angle += 0.04;

      ctx.clearRect(0, 0, 700, 380);

      ctx.fillStyle = "#192d45";
      ctx.fillRect(0, 0, 700, 190);

      ctx.fillStyle = "#253b32";
      ctx.fillRect(0, 190, 700, 190);

      for (let i = 0; i < 12; i++) {
        const bx = 80 + i * 55;
        const by = 240 + Math.sin(i + x) * 10;

        drawCube(
          bx,
          by,
          35,
          ["#8b7cff", "#4cc9a5", "#e7b85c"][i % 3]
        );
      }

      drawCube(350 + Math.sin(angle) * 30, 190, 65, "#d0bcff");

      ui.score.textContent =
        "Позиция: " + x.toFixed(1) + ", " + z.toFixed(1);

      this.frame = requestAnimationFrame(loop);
    };

    this.running = true;

    this.cleanup = () => {
      document.removeEventListener("keydown", keydown);
      document.removeEventListener("keyup", keyup);
    };

    this.frame = requestAnimationFrame(loop);
  },


  /* SPACE ADVENTURE */

  spaceAdventure(content) {
    const ui = this.makeCanvas(
      content,
      "🚀 Space Adventure",
      "Управляй кораблём стрелками или кнопками.",
      700,
      350
    );

    const ctx = ui.ctx;

    let ship = 350;
    let stars = [];
    let score = 0;
    let left = false;
    let right = false;

    for (let i = 0; i < 70; i++) {
      stars.push({
        x: Math.random() * 700,
        y: Math.random() * 350,
        speed: 1 + Math.random() * 3
      });
    }

    const keydown = event => {
      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
        left = true;
      }

      if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
        right = true;
      }
    };

    const keyup = event => {
      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
        left = false;
      }

      if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
        right = false;
      }
    };

    document.addEventListener("keydown", keydown);
    document.addEventListener("keyup", keyup);

    const controls = document.createElement("div");

    controls.innerHTML = `
      <button id="spaceLeft">⬅</button>
      <button id="spaceRight">➡</button>
    `;

    content.appendChild(controls);

    const leftButton = controls.querySelector("#spaceLeft");
    const rightButton = controls.querySelector("#spaceRight");

    leftButton.onpointerdown = () => left = true;
    leftButton.onpointerup = leftButton.onpointerleave =
      () => left = false;

    rightButton.onpointerdown = () => right = true;
    rightButton.onpointerup = rightButton.onpointerleave =
      () => right = false;

    const reset = () => {
      ship = 350;
      score = 0;
      stars.forEach(s => {
        s.y = Math.random() * 350;
      });
      ui.score.textContent = "Очки: 0";
    };

    ui.restart.onclick = reset;

    const loop = () => {
      if (!this.running) return;

      if (left) ship -= 5;
      if (right) ship += 5;

      ship = Math.max(20, Math.min(680, ship));

      ctx.clearRect(0, 0, 700, 350);

      ctx.fillStyle = "white";

      stars.forEach(s => {
        s.y += s.speed;

        if (s.y > 350) {
          s.y = 0;
          s.x = Math.random() * 700;
        }

        ctx.fillRect(s.x, s.y, 2, 2);
      });

      ctx.fillStyle = "#d0bcff";
      ctx.beginPath();
      ctx.moveTo(ship, 260);
      ctx.lineTo(ship - 20, 300);
      ctx.lineTo(ship + 20, 300);
      ctx.closePath();
      ctx.fill();

      score++;
      ui.score.textContent = "Очки: " + score;

      this.frame = requestAnimationFrame(loop);
    };

    this.running = true;

    this.cleanup = () => {
      left = false;
      right = false;

      document.removeEventListener("keydown", keydown);
      document.removeEventListener("keyup", keyup);
    };

    this.frame = requestAnimationFrame(loop);
  },


  /* SPEED RACER */

  speedRacer(content) {
    const ui = this.makeCanvas(
      content,
      "🏎️ Speed Racer",
      "Управляй машиной стрелками или кнопками.",
      700,
      380
    );

    const ctx = ui.ctx;

    let car = 350;
    let score = 0;
    let left = false;
    let right = false;
    let speed = 4;
    let offset = 0;

    const keydown = event => {
      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
        left = true;
      }

      if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
        right = true;
      }
    };

    const keyup = event => {
      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
        left = false;
      }

      if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
        right = false;
      }
    };

    document.addEventListener("keydown", keydown);
    document.addEventListener("keyup", keyup);

    const controls = document.createElement("div");

    controls.innerHTML = `
      <button id="raceLeft">⬅ Влево</button>
      <button id="raceRight">Вправо ➡</button>
    `;

    content.appendChild(controls);

    const leftButton = controls.querySelector("#raceLeft");
    const rightButton = controls.querySelector("#raceRight");

    leftButton.onpointerdown = () => left = true;
    leftButton.onpointerup = leftButton.onpointerleave =
      () => left = false;

    rightButton.onpointerdown = () => right = true;
    rightButton.onpointerup = rightButton.onpointerleave =
      () => right = false;

    const reset = () => {
      car = 350;
      score = 0;
      speed = 4;
      offset = 0;
      ui.score.textContent = "Очки: 0";
    };

    ui.restart.onclick = reset;

    const loop = () => {
      if (!this.running) return;

      if (left) car -= 5;
      if (right) car += 5;

      car = Math.max(180, Math.min(520, car));

      ctx.clearRect(0, 0, 700, 380);

      ctx.fillStyle = "#263c31";
      ctx.fillRect(0, 0, 700, 380);

      ctx.fillStyle = "#555";
      ctx.fillRect(150, 0, 400, 380);

      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 5;
      ctx.setLineDash([25, 25]);
      ctx.lineDashOffset = -offset;

      ctx.beginPath();
      ctx.moveTo(350, 0);
      ctx.lineTo(350, 380);
      ctx.stroke();

      ctx.setLineDash([]);

      ctx.fillStyle = "#ffcc66";
      ctx.fillRect(car - 18, 290, 36, 60);

      ctx.fillStyle = "#222";
      ctx.fillRect(car - 13, 300, 8, 15);
      ctx.fillRect(car + 5, 300, 8, 15);

      offset += speed;

      score++;

      if (score % 500 === 0) speed += 0.5;

      ui.score.textContent = "Очки: " + score;

      this.frame = requestAnimationFrame(loop);
    };

    this.running = true;

    this.cleanup = () => {
      left = false;
      right = false;

      document.removeEventListener("keydown", keydown);
      document.removeEventListener("keyup", keyup);
    };

    this.frame = requestAnimationFrame(loop);
  }
};


/* ========================================
   STOP GAME WHEN ITS WINDOW CLOSES
======================================== */

if (
  typeof UchiDesktop !== "undefined" &&
  !UchiDesktop.uchiGameClosePatched
) {
  const originalClose = UchiDesktop.close.bind(UchiDesktop);

  UchiDesktop.close = function(win) {
    if (win && win.id === "uchiGameWindow") {
      UchiStoreGames.stop();
    }

    originalClose(win);
  };

  UchiDesktop.uchiGameClosePatched = true;
}


/* ========================================
   STARTUP
======================================== */

document.addEventListener("DOMContentLoaded", () => {
  UchiSettings.loadWallpaper();

  // Arrange the icons already present in index.html and enable dragging.
  const desktopIcons = document.querySelector(".icons");
  if (desktopIcons) {
    desktopIcons.querySelectorAll(".app-icon").forEach(icon => {
      if (!icon.dataset.app) return;
      UchiWindow.placeDesktopIcon(icon, desktopIcons);
      if (icon.dataset.dragReady !== "true") {
        UchiWindow.enableDesktopIconDragging(icon, desktopIcons);
        icon.dataset.dragReady = "true";
      }
    });
  }

  UchiStore.init();
  console.log("Uchi OS 2.0.1 — Apps loaded!");
});
