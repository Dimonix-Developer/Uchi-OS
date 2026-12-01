/* Uchi OS 0.8 — Complete Apps System */

/* APP REGISTRY */
const UchiApps = {
  installed: [
    { id: "files", name: "Файлы", icon: "📁" },
    { id: "settings", name: "Настройки", icon: "⚙️" },
    { id: "about", name: "О системе", icon: "💻" },
    { id: "uchiBrowser", name: "Uchi Browser", icon: "🌐" },
    { id: "uchiStore", name: "Uchi Store", icon: "🛍️" }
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

    if (id === "uchiBrowser") {
      UchiBrowser.init();
    }

    if (id === "uchiStore") {
      UchiStore.init();
    }

    if (id === "files") UchiFileManager.init();
    if (id === "settings") UchiSettings.init();

    if (typeof UchiDesktop !== "undefined") {
      UchiDesktop.openWindow(id);
    }

    return true;
  }
};

/* WINDOW HELPER */
const UchiAppWindow = {
  create(id, title, icon) {
    let win = document.getElementById(id);
    if (win) return win;

    const desktop = document.getElementById("desktop");
    if (!desktop) return null;

    win = document.createElement("div");
    win.id = id;
    win.className = "window";
    win.style.cssText =
      "width:min(850px,90vw);height:min(600px,85vh);";

    win.innerHTML = `
      <div class="window-header">
        <span>${icon || "📦"} ${title}</span>
        <button class="window-close" data-close>✕</button>
      </div>
      <div class="window-content"></div>
    `;

    desktop.appendChild(win);

    win.querySelector("[data-close]").addEventListener("click", () => {
      win.classList.remove("active");
    });

    return win;
  },

  open(id) {
    if (typeof UchiDesktop !== "undefined" &&
        typeof UchiDesktop.openWindow === "function") {
      UchiDesktop.openWindow(id);
    } else {
      const win = document.getElementById(id);
      if (win) win.classList.add("active");
    }
  }
};

/* FILE MANAGER */
const UchiFileManager = {
  items: [],
  currentFolder: null,
  initialized: false,

  init() {
    const win = document.getElementById("files");
    if (!win) return;

    this.load();

    let manager = win.querySelector(".uchi-file-manager");

    if (!manager) {
      const content = win.querySelector(".window-content") || win;

      manager = document.createElement("div");
      manager.className = "uchi-file-manager";

      manager.innerHTML = `
        <h3>📁 Файловый менеджер</h3>

        <div class="uchi-file-toolbar">
          <button data-action="folder">📁 Новая папка</button>
          <button data-action="file">📄 Новый файл</button>
          <button data-action="back">⬅ Назад</button>
        </div>

        <div class="uchi-breadcrumb">🏠 Главная</div>
        <div class="uchi-file-list"></div>

        <style>
          .uchi-file-manager {
            padding: 16px;
            color: inherit;
          }

          .uchi-file-toolbar {
            display: flex;
            gap: 8px;
            flex-wrap: wrap;
            margin-bottom: 15px;
          }

          .uchi-file-manager button {
            border: 0;
            border-radius: 10px;
            padding: 9px 13px;
            background: #d0bcff;
            color: #381e72;
            cursor: pointer;
          }

          .uchi-file-item {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 12px;
            margin: 6px 0;
            border-radius: 12px;
            background: #ffffff12;
          }

          .uchi-file-delete {
            margin-left: auto;
          }

          .uchi-file-item:hover {
            background: #ffffff25;
          }
        </style>
      `;

      content.appendChild(manager);

      manager.addEventListener("click", event => {
        const action = event.target.closest("[data-action]");

        if (action) {
          if (action.dataset.action === "folder") {
            this.create("folder");
          }

          if (action.dataset.action === "file") {
            this.create("file");
          }

          if (action.dataset.action === "back") {
            this.goBack();
          }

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
    }

    this.render();
  },

  load() {
    try {
      const saved = localStorage.getItem("uchi-files");

      if (saved) {
        this.items = JSON.parse(saved);
      } else {
        this.items = [
          {
            id: "folder1",
            name: "Документы",
            type: "folder",
            parent: null
          },
          {
            id: "folder2",
            name: "Изображения",
            type: "folder",
            parent: null
          },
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
    } catch {
      this.items = [];
    }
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

    const exists = this.items.some(item =>
      item.parent === this.currentFolder &&
      item.name.toLowerCase() === clean.toLowerCase()
    );

    if (exists) {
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

    const folder = this.items.find(
      item => item.id === this.currentFolder
    );

    breadcrumb.textContent = folder
      ? "📁 " + folder.name
      : "🏠 Главная";

    const visible = this.items.filter(
      item => item.parent === this.currentFolder
    );

    if (!visible.length) {
      list.innerHTML = "<p>Здесь пока пусто.</p>";
      return;
    }

    list.innerHTML = visible.map(item => `
      <div class="uchi-file-item" data-id="${this.escape(item.id)}">
        <span>${item.type === "folder" ? "📁" : "📄"}</span>
        <span>${this.escape(item.name)}</span>
        <button class="uchi-file-delete"
          data-delete="${this.escape(item.id)}">
          Удалить
        </button>
      </div>
    `).join("");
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

    if (this.currentFolder === id) {
      this.currentFolder = null;
    }

    this.save();
    this.render();
  },

  openFile(file) {
    const content = prompt(
      "Редактировать " + file.name,
      file.content || ""
    );

    if (content === null) return;

    file.content = content;
    this.save();

    alert("Файл сохранён!");
  },

  goBack() {
    if (!this.currentFolder) return;

    const folder = this.items.find(
      x => x.id === this.currentFolder
    );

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

/* SETTINGS */
const UchiSettings = {
  initialized: false,

  init() {
    const win = document.getElementById("settings");
    if (!win) return;

    const content = win.querySelector(".window-content");
    if (!content) return;

    if (!this.initialized) {
      content.innerHTML = `
        <div class="uchi-settings">
          <h2>⚙️ Настройки Uchi OS</h2>

          <h3>🖼️ Персонализация</h3>
          <p>Выбери фотографию для рабочего стола.</p>

          <input
            type="file"
            id="uchiWallpaperInput"
            accept="image/*"
            hidden
          >

          <button id="uchiChooseWallpaper">
            📂 Выбрать фотографию
          </button>

          <button id="uchiResetWallpaper">
            ↩️ Стандартные обои
          </button>

          <p id="uchiWallpaperStatus">
            Поддерживаются JPG, PNG и WebP.
          </p>

          <hr>

          <h3>💻 О системе</h3>
          <p>Uchi OS 0.8</p>
        </div>

        <style>
          .uchi-settings {
            padding: 16px;
          }

          .uchi-settings button {
            border: 0;
            border-radius: 10px;
            padding: 10px 14px;
            margin: 4px;
            background: #d0bcff;
            color: #381e72;
            cursor: pointer;
          }
        </style>
      `;

      const input = content.querySelector("#uchiWallpaperInput");

      content.querySelector("#uchiChooseWallpaper")
        .onclick = () => input.click();

      input.addEventListener("change", event => {
        const file = event.target.files[0];
        if (file) this.setWallpaper(file);
        input.value = "";
      });

      content.querySelector("#uchiResetWallpaper")
        .onclick = () => this.resetWallpaper();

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
    if (status) status.textContent = "Загружаем фотографию...";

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
          image,
          0,
          0,
          canvas.width,
          canvas.height
        );

        const data = canvas.toDataURL("image/jpeg", 0.8);

        try {
          localStorage.setItem("uchi-wallpaper", data);
          this.applyWallpaper(data);

          if (status) {
            status.textContent = "Обои успешно установлены! 🎉";
          }
        } catch {
          if (status) {
            status.textContent =
              "Не удалось сохранить фото. Попробуй изображение поменьше.";
          }
        }
      };

      image.onerror = () => {
        if (status) status.textContent = "Ошибка открытия изображения.";
      };

      image.src = reader.result;
    };

    reader.onerror = () => {
      if (status) status.textContent = "Ошибка чтения файла.";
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

    if (status) {
      status.textContent = "Стандартные обои восстановлены.";
    }
  }
};
/* UCHI BROWSER 2.0 */

const UchiBrowser = {
  initialized: false,
  history: [],
  historyIndex: -1,

  init() {
    const win = UchiAppWindow.create(
      "uchiBrowser",
      "Uchi Browser",
      "🌐"
    );

    if (!win) return;

    const content = win.querySelector(".window-content");

    if (!this.initialized) {
      content.innerHTML = `
        <div class="uchi-browser">
          <div class="uchi-browser-toolbar">
            <button id="ubBack">⬅</button>
            <button id="ubForward">➡</button>
            <button id="ubReload">🔄</button>
            <button id="ubHome">🏠</button>
            <input id="ubAddress" placeholder="Поиск или адрес сайта">
            <button id="ubGo">Перейти</button>
          </div>

          <div id="ubContent" class="uchi-browser-content"></div>
        </div>

        <style>
          .uchi-browser {
            height: 100%;
            min-height: 350px;
            display: flex;
            flex-direction: column;
          }

          .uchi-browser-toolbar {
            display: flex;
            flex-wrap: wrap;
            gap: 5px;
            padding: 8px;
            background: #222633;
          }

          .uchi-browser-toolbar button,
          .uchi-browser-home button,
          .ub-result button {
            border: 0;
            border-radius: 8px;
            padding: 8px 11px;
            background: #d0bcff;
            color: #381e72;
            cursor: pointer;
          }

          .uchi-browser-toolbar input,
          .uchi-browser-home input {
            flex: 1;
            min-width: 100px;
            padding: 9px;
            border-radius: 8px;
            border: 1px solid #888;
            background: white;
            color: #222;
          }

          .uchi-browser-content {
            flex: 1;
            min-height: 300px;
            overflow: auto;
            padding: 14px;
          }

          .uchi-browser-home {
            text-align: center;
            max-width: 650px;
            margin: 45px auto;
          }

          .uchi-browser-home h1 {
            font-size: 34px;
          }

          .ub-hint {
            opacity: .7;
            font-size: 13px;
            margin-top: 20px;
          }

          .ub-result {
            padding: 14px;
            margin: 10px 0;
            border-radius: 12px;
            background: #ffffff12;
          }

          .ub-result a {
            color: #b9a1ff;
            font-weight: bold;
          }

          .ub-frame {
            width: 100%;
            height: 100%;
            min-height: 500px;
            border: 0;
            background: white;
          }
        </style>
      `;

      const $ = id => win.querySelector("#" + id);

      $("ubBack").onclick = () => this.go(-1);
      $("ubForward").onclick = () => this.go(1);
      $("ubReload").onclick = () => this.reload();
      $("ubHome").onclick = () => this.home();
      $("ubGo").onclick = () => this.navigate($("ubAddress").value);

      $("ubAddress").addEventListener("keydown", event => {
        if (event.key === "Enter") {
          this.navigate($("ubAddress").value);
        }
      });

      this.initialized = true;
    }

    this.home();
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
      <div class="uchi-browser-home">
        <h1>🌐 Uchi Browser</h1>
        <p>Добро пожаловать в интернет!</p>

        <input id="ubSearch" placeholder="Что будем искать?">
        <button id="ubSearchButton">🔎 Найти</button>

        <p class="ub-hint">
          Поиск информации работает через Wikipedia.
        </p>
      </div>
    `;

    const input = content.querySelector("#ubSearch");

    content.querySelector("#ubSearchButton").onclick =
      () => this.search(input.value);

    input.addEventListener("keydown", event => {
      if (event.key === "Enter") this.search(input.value);
    });

    const address = this.getAddress();
    if (address) address.value = "";
  },

  addHistory(value) {
    this.history = this.history.slice(0, this.historyIndex + 1);
    this.history.push(value);
    this.historyIndex = this.history.length - 1;
  },

  navigate(value, saveHistory = true) {
    let address = String(value || "").trim();
    if (!address) return;

    if (!/^https?:\/\//i.test(address)) {
      if (address.includes(".") && !address.includes(" ")) {
        address = "https://" + address;
      } else {
        this.search(address);
        return;
      }
    }

    if (saveHistory) this.addHistory(address);

    const content = this.getContent();
    if (!content) return;

    content.innerHTML = `
      <div style="padding:10px">
        <p>
          Некоторые сайты запрещают открытие во встроенном окне.
        </p>
        <button id="ubExternal">
          Открыть в новой вкладке ↗
        </button>
      </div>

      <iframe
        class="ub-frame"
        src="${this.escape(address)}"
        referrerpolicy="no-referrer">
      </iframe>
    `;

    content.querySelector("#ubExternal").onclick = () => {
      window.open(address, "_blank", "noopener");
    };

    const input = this.getAddress();
    if (input) input.value = address;
  },

  async search(query, saveHistory = true) {
    query = String(query || "").trim();
    if (!query) return;

    if (saveHistory) this.addHistory("search:" + query);

    const content = this.getContent();
    if (!content) return;

    content.innerHTML = "<h3>🔎 Ищем информацию...</h3>";

    const address = this.getAddress();
    if (address) address.value = query;

    try {
      const url =
        "https://ru.wikipedia.org/w/api.php?action=query" +
        "&list=search&srsearch=" + encodeURIComponent(query) +
        "&format=json&origin=*&utf8=1&srlimit=10";

      const response = await fetch(url);

      if (!response.ok) throw new Error("Search error");

      const data = await response.json();
      const results = data.query.search || [];

      if (!results.length) {
        content.innerHTML = `
          <h3>Ничего не найдено</h3>
          <p>Попробуй другой запрос.</p>
        `;
        return;
      }

      content.innerHTML = `
        <h2>Результаты: ${this.escape(query)}</h2>

        ${results.map((item, index) => `
          <div class="ub-result">
            <a
              href="https://ru.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, "_"))}"
              target="_blank"
              rel="noopener">
              ${this.escape(item.title)}
            </a>

            <p>${this.cleanSnippet(item.snippet)}</p>

            <button data-index="${index}">
              Открыть статью
            </button>
          </div>
        `).join("")}
      `;

      content.querySelectorAll("[data-index]").forEach(button => {
        button.onclick = () => {
          this.openArticle(results[Number(button.dataset.index)].title);
        };
      });

    } catch {
      content.innerHTML = `
        <h3>Не удалось выполнить поиск</h3>
        <p>Проверь подключение к интернету и попробуй снова.</p>
      `;
    }
  },

  cleanSnippet(value) {
    const div = document.createElement("div");
    div.innerHTML = value || "";
    return this.escape(div.textContent || "");
  },

  openArticle(title) {
    const url = "https://ru.wikipedia.org/wiki/" +
      encodeURIComponent(title.replace(/ /g, "_"));

    this.navigate(url);
  },

  go(direction) {
    const next = this.historyIndex + direction;

    if (next < 0 || next >= this.history.length) return;

    this.historyIndex = next;
    const value = this.history[this.historyIndex];

    if (value.startsWith("search:")) {
      this.search(value.slice(7), false);
    } else {
      this.navigate(value, false);
    }
  },

  reload() {
    const frame = this.getContent()?.querySelector("iframe");

    if (frame) {
      frame.src = frame.src;
    } else {
      this.home();
    }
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


/* UCHI STORE 2.0 */

const UchiStore = {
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
      description: "Исследуй кубический мир."
    },
    {
      id: "space-adventure",
      name: "Space Adventure",
      icon: "🚀",
      type: "2D",
      description: "Отправляйся в космическое путешествие."
    },
    {
      id: "speed-racer",
      name: "Speed Racer",
      icon: "🏎️",
      type: "3D",
      description: "Проверь себя в гонках."
    }
  ],

  library: [],

  init() {
    try {
      this.library =
        JSON.parse(localStorage.getItem("uchi-store-library")) || [];
    } catch {
      this.library = [];
    }

    this.createWindow();
    this.createDesktopIcon();
    this.createStartButton();
    this.render();
  },

  save() {
    localStorage.setItem(
      "uchi-store-library",
      JSON.stringify(this.library)
    );
  },

  createWindow() {
    const win = UchiAppWindow.create(
      "uchiStore",
      "Uchi Store",
      "🛍️"
    );

    if (!win) return;

    const content = win.querySelector(".window-content");

    if (!content.querySelector("#uchiStoreGames")) {
      content.innerHTML = `
        <div class="uchi-store">
          <h2>🛍️ Uchi Store</h2>
          <p>Игры для Uchi OS</p>
          <div id="uchiStoreGames" class="uchi-store-games"></div>
        </div>

        <style>
          .uchi-store {
            padding: 16px;
          }

          .uchi-store-games {
            display: grid;
            grid-template-columns:
              repeat(auto-fit, minmax(200px, 1fr));
            gap: 14px;
          }

          .uchi-store-card {
            padding: 16px;
            border-radius: 16px;
            background: #ffffff12;
          }

          .uchi-store-card .game-icon {
            font-size: 42px;
          }

          .uchi-store-card button {
            border: 0;
            border-radius: 10px;
            padding: 10px 14px;
            background: #d0bcff;
            color: #381e72;
            cursor: pointer;
          }
        </style>
      `;
    }
  },

  createDesktopIcon() {
    const desktop = document.getElementById("desktop");
    if (!desktop) return;

    if (desktop.querySelector('[data-app="uchiStore"]')) return;

    const icon = document.createElement("div");
    icon.className = "desktop-icon";
    icon.dataset.app = "uchiStore";
    icon.innerHTML = "<span>🛍️</span><p>Uchi Store</p>";

    icon.addEventListener("dblclick", () => this.open());

    desktop.appendChild(icon);
  },

  createStartButton() {
    const menu =
      document.querySelector(".start-grid") ||
      document.querySelector(".start-menu") ||
      document.getElementById("startMenu");

    if (!menu) return;

    if (menu.querySelector('[data-app="uchiStore"]')) return;

    const button = document.createElement("button");
    button.className = "start-app";
    button.dataset.app = "uchiStore";
    button.textContent = "🛍️ Uchi Store";
    button.onclick = () => this.open();

    menu.appendChild(button);
  },

  open() {
    this.init();

    UchiAppWindow.open("uchiStore");
    this.render();
  },

  render() {
    const container = document.getElementById("uchiStoreGames");
    if (!container) return;

    container.innerHTML = this.games.map(game => {
      const installed = this.library.includes(game.id);

      return `
        <div class="uchi-store-card">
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
          return;
        }

        UchiStoreGames.launch(id);
      };
    });
  }
};
/* UCHI GAMES 2.0 */

const UchiStoreGames = {
  frame: null,
  cleanup: null,

  launch(id) {
    this.stop();

    const win = UchiAppWindow.create(
      "uchiGameWindow",
      "Uchi Games",
      "🎮"
    );

    if (!win) return;

    const games = {
      "pixel-runner": ["🏃 Pixel Runner", () => this.pixelRunner(win)],
      "cube-explorer": ["🧊 Cube Explorer", () => this.cubeExplorer(win)],
      "space-adventure": ["🚀 Space Adventure", () => this.spaceAdventure(win)],
      "speed-racer": ["🏎️ Speed Racer", () => this.speedRacer(win)]
    };

    const game = games[id];
    if (!game) return;

    const content = win.querySelector(".window-content");

    content.innerHTML = `
      <div style="padding:10px;color:white;background:#111522;min-height:100%">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <h3>${game[0]}</h3>
          <button id="ugBack">← В магазин</button>
        </div>
        <div id="ugGameArea"></div>
      </div>
    `;

    win.classList.add("active");

    content.querySelector("#ugBack").onclick = () => {
      this.stop();
      UchiAppWindow.open("uchiStore");
    };

    game[1]();
  },

  stop() {
    if (this.frame !== null) {
      cancelAnimationFrame(this.frame);
      this.frame = null;
    }

    if (this.cleanup) {
      this.cleanup();
      this.cleanup = null;
    }
  },

  pixelRunner(win) {
    const area = win.querySelector("#ugGameArea");

    area.innerHTML = `
      <p>Пробел, стрелка вверх или кнопка — прыжок.</p>
      <canvas id="ugCanvas" width="700" height="300"
        style="width:100%;max-width:700px;background:#17223c;border-radius:12px"></canvas>
      <p>Счёт: <b id="ugScore">0</b></p>
      <button id="ugJump">⬆ Прыжок</button>
      <button id="ugRestart">🔄 Заново</button>
    `;

    const canvas = area.querySelector("#ugCanvas");
    const ctx = canvas.getContext("2d");
    const scoreText = area.querySelector("#ugScore");

    let player = { x: 65, y: 220, vy: 0, size: 28 };
    let obstacles = [];
    let score = 0;
    let running = true;
    let last = 0;

    const jump = () => {
      if (player.y >= 220) player.vy = -11;
    };

    const key = e => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        jump();
      }
    };

    document.addEventListener("keydown", key);
    area.querySelector("#ugJump").onclick = jump;

    const reset = () => {
      player = { x: 65, y: 220, vy: 0, size: 28 };
      obstacles = [];
      score = 0;
      running = true;
      last = 0;
      scoreText.textContent = "0";
    };

    area.querySelector("#ugRestart").onclick = () => {
      cancelAnimationFrame(this.frame);
      reset();
      this.frame = requestAnimationFrame(loop);
    };

    const loop = time => {
      if (!running) return;

      const dt = Math.min((time - (last || time)) / 16.67, 2);
      last = time;

      ctx.clearRect(0, 0, 700, 300);

      ctx.fillStyle = "#263b60";
      ctx.fillRect(0, 250, 700, 50);

      player.vy += 0.6 * dt;
      player.y += player.vy * dt;

      if (player.y > 220) {
        player.y = 220;
        player.vy = 0;
      }

      ctx.fillStyle = "#d0bcff";
      ctx.fillRect(player.x, player.y, player.size, player.size);

      if (Math.random() < 0.025 * dt) {
        obstacles.push({
          x: 700,
          w: 22,
          h: 30 + Math.random() * 35
        });
      }

      obstacles.forEach(o => {
        o.x -= 5 * dt;

        ctx.fillStyle = "#ff7979";
        ctx.fillRect(o.x, 250 - o.h, o.w, o.h);

        if (
          player.x + player.size > o.x &&
          player.x < o.x + o.w &&
          player.y + player.size > 250 - o.h
        ) {
          running = false;
        }
      });

      obstacles = obstacles.filter(o => o.x > -40);

      score += dt;
      scoreText.textContent = Math.floor(score / 5);

      if (!running) {
        ctx.fillStyle = "white";
        ctx.font = "30px Arial";
        ctx.fillText("ИГРА ОКОНЧЕНА", 220, 130);
        return;
      }

      this.frame = requestAnimationFrame(loop);
    };

    this.cleanup = () => {
      running = false;
      document.removeEventListener("keydown", key);
    };

    this.frame = requestAnimationFrame(loop);
  },

  cubeExplorer(win) {
    const area = win.querySelector("#ugGameArea");

    area.innerHTML = `
      <p>WASD — движение. Стрелки — обзор.</p>
      <canvas id="ugCanvas" width="700" height="380"
        style="width:100%;max-width:700px;background:#101827;border-radius:12px"></canvas>
      <p id="ugPosition">Позиция: 0, 0</p>
    `;

    const canvas = area.querySelector("#ugCanvas");
    const ctx = canvas.getContext("2d");
    const position = area.querySelector("#ugPosition");

    const keys = {};
    let x = 0;
    let z = 0;
    let angle = 0;
    let running = true;

    const keydown = e => { keys[e.key.toLowerCase()] = true; };
    const keyup = e => { keys[e.key.toLowerCase()] = false; };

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

    const loop = () => {
      if (!running) return;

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

      position.textContent =
        "Позиция: " + x.toFixed(1) + ", " + z.toFixed(1);

      this.frame = requestAnimationFrame(loop);
    };

    this.cleanup = () => {
      running = false;
      document.removeEventListener("keydown", keydown);
      document.removeEventListener("keyup", keyup);
    };

    this.frame = requestAnimationFrame(loop);
  },

  spaceAdventure(win) {
    const area = win.querySelector("#ugGameArea");

    area.innerHTML = `
      <p>Управляй кораблём стрелками или кнопками.</p>
      <canvas id="ugCanvas" width="700" height="350"
        style="width:100%;max-width:700px;background:#070b20;border-radius:12px"></canvas>
      <p>Очки: <b id="ugScore">0</b></p>
      <button id="ugLeft">⬅</button>
      <button id="ugRight">➡</button>
      <button id="ugRestart">🔄 Заново</button>
    `;

    const canvas = area.querySelector("#ugCanvas");
    const ctx = canvas.getContext("2d");
    const scoreText = area.querySelector("#ugScore");

    let ship = 350;
    let stars = [];
    let score = 0;
    let running = true;
    let left = false;
    let right = false;

    for (let i = 0; i < 70; i++) {
      stars.push({
        x: Math.random() * 700,
        y: Math.random() * 350,
        speed: 1 + Math.random() * 3
      });
    }

    const keydown = e => {
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") left = true;
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") right = true;
    };

    const keyup = e => {
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") left = false;
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") right = false;
    };

    document.addEventListener("keydown", keydown);
    document.addEventListener("keyup", keyup);

    const leftButton = area.querySelector("#ugLeft");
    const rightButton = area.querySelector("#ugRight");

    leftButton.onpointerdown = () => left = true;
    leftButton.onpointerup = leftButton.onpointerleave =
      () => left = false;

    rightButton.onpointerdown = () => right = true;
    rightButton.onpointerup = rightButton.onpointerleave =
      () => right = false;

    const reset = () => {
      ship = 350;
      score = 0;
      running = true;
      stars.forEach(s => {
        s.y = Math.random() * 350;
      });
      scoreText.textContent = "0";
    };

    area.querySelector("#ugRestart").onclick = () => {
      cancelAnimationFrame(this.frame);
      reset();
      this.frame = requestAnimationFrame(loop);
    };

    const loop = () => {
      if (!running) return;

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
      scoreText.textContent = score;

      this.frame = requestAnimationFrame(loop);
    };

    this.cleanup = () => {
      running = false;
      left = false;
      right = false;
      document.removeEventListener("keydown", keydown);
      document.removeEventListener("keyup", keyup);
    };

    this.frame = requestAnimationFrame(loop);
  },

  speedRacer(win) {
    const area = win.querySelector("#ugGameArea");

    area.innerHTML = `
      <p>Управляй машиной стрелками или кнопками.</p>
      <canvas id="ugCanvas" width="700" height="380"
        style="width:100%;max-width:700px;background:#233b32;border-radius:12px"></canvas>
      <p>Очки: <b id="ugScore">0</b></p>
      <button id="ugLeft">⬅ Влево</button>
      <button id="ugRight">Вправо ➡</button>
      <button id="ugRestart">🔄 Заново</button>
    `;

    const canvas = area.querySelector("#ugCanvas");
    const ctx = canvas.getContext("2d");
    const scoreText = area.querySelector("#ugScore");

    let car = 350;
    let score = 0;
    let running = true;
    let left = false;
    let right = false;
    let roadOffset = 0;

    const keydown = e => {
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") left = true;
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") right = true;
    };

    const keyup = e => {
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") left = false;
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") right = false;
    };

    document.addEventListener("keydown", keydown);
    document.addEventListener("keyup", keyup);

    const leftButton = area.querySelector("#ugLeft");
    const rightButton = area.querySelector("#ugRight");

    leftButton.onpointerdown = () => left = true;
    leftButton.onpointerup = leftButton.onpointerleave =
      () => left = false;

    rightButton.onpointerdown = () => right = true;
    rightButton.onpointerup = rightButton.onpointerleave =
      () => right = false;

    const reset = () => {
      car = 350;
      score = 0;
      roadOffset = 0;
      running = true;
      scoreText.textContent = "0";
    };

    area.querySelector("#ugRestart").onclick = () => {
      cancelAnimationFrame(this.frame);
      reset();
      this.frame = requestAnimationFrame(loop);
    };

    const loop = () => {
      if (!running) return;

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
      ctx.lineDashOffset = -roadOffset;
      ctx.beginPath();
      ctx.moveTo(350, 0);
      ctx.lineTo(350, 380);
      ctx.stroke();
      ctx.setLineDash([]);

      roadOffset += 4;

      ctx.fillStyle = "#ffcc66";
      ctx.fillRect(car - 18, 290, 36, 60);

      ctx.fillStyle = "#222";
      ctx.fillRect(car - 13, 300, 8, 15);
      ctx.fillRect(car + 5, 300, 8, 15);

      score++;
      scoreText.textContent = score;

      this.frame = requestAnimationFrame(loop);
    };

    this.cleanup = () => {
      running = false;
      left = false;
      right = false;
      document.removeEventListener("keydown", keydown);
      document.removeEventListener("keyup", keyup);
    };

    this.frame = requestAnimationFrame(loop);
  }
};


/* SYSTEM STARTUP */

document.addEventListener("DOMContentLoaded", () => {
  UchiStore.init();
  UchiSettings.loadWallpaper();
});

console.log("Uchi OS 0.8 — Apps loaded!");