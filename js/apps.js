/* Uchi OS 0.7 — Apps + Files + Settings + Browser + Store + Games */

/* APPS */
const UchiApps = {
  installed: [
    { id: "files", name: "Файлы", icon: "📁" },
    { id: "settings", name: "Настройки", icon: "⚙️" },
    { id: "about", name: "О системе", icon: "💻" }
  ],
  list() { return this.installed; },
  find(id) { return this.installed.find(app => app.id === id) || null; },
  launch(id) {
    const app = this.find(id);
    if (!app) return false;
    if (typeof UchiDesktop !== "undefined") UchiDesktop.openWindow(id);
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
        { id: "file1", name: "Привет.txt", type: "file", parent: null,
          content: "Добро пожаловать в Uchi OS!" }
      ];
      this.save();
    } else {
      try { this.items = JSON.parse(localStorage.getItem("uchi-files")) || []; }
      catch { this.items = []; }
    }

    if (win.querySelector(".uchi-file-manager")) {
      this.render();
      return;
    }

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
        .uchi-file-manager button{border:0;border-radius:10px;padding:9px 13px;background:#d0bcff;color:#381e72;cursor:pointer}
        .uchi-file-item{display:flex;align-items:center;gap:10px;padding:12px;margin:6px 0;border-radius:12px;background:#ffffff12;cursor:pointer}
        .uchi-file-item:hover{background:#ffffff25}
        .uchi-file-delete{margin-left:auto}
      </style>`;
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
      } else this.openFile(item);
    });
    this.render();
  },

  save() { localStorage.setItem("uchi-files", JSON.stringify(this.items)); },

  create(type) {
    const name = prompt(type === "folder" ? "Название папки:" : "Название файла:");
    if (!name || !name.trim()) return;
    const clean = name.trim();
    if (this.items.some(x => x.parent === this.currentFolder &&
      x.name.toLowerCase() === clean.toLowerCase())) {
      alert("Такое имя уже существует!");
      return;
    }
    this.items.push({
      id: "item-" + Date.now(), name: clean, type,
      parent: this.currentFolder, content: type === "file" ? "" : undefined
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
      <div class="uchi-file-item" data-id="${this.escape(item.id)}">
        <span>${item.type === "folder" ? "📁" : "📄"}</span>
        <span>${this.escape(item.name)}</span>
        <button class="uchi-file-delete" data-delete="${this.escape(item.id)}">Удалить</button>
      </div>`).join("");
  },

  remove(id) {
    const item = this.items.find(x => x.id === id);
    if (!item || !confirm("Удалить «" + item.name + "»?")) return;
    const removeTree = parentId => {
      this.items.filter(x => x.parent === parentId).forEach(child => removeTree(child.id));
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
      "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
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
        <input type="file" id="uchiWallpaperInput" accept="image/*" style="display:none">
        <button id="uchiChooseWallpaper" class="start-app">📂 Выбрать фотографию</button>
        <button id="uchiResetWallpaper" class="start-app">↩️ Вернуть стандартные обои</button>
        <p id="uchiWallpaperStatus">Поддерживаются JPG, PNG и WebP.</p>
        <hr><h3>💻 О системе</h3><p>Uchi OS 0.7</p>`;
      const input = content.querySelector("#uchiWallpaperInput");
      content.querySelector("#uchiChooseWallpaper").addEventListener("click", () => input.click());
      input.addEventListener("change", event => {
        const file = event.target.files[0];
        if (file) this.setWallpaper(file);
        input.value = "";
      });
      content.querySelector("#uchiResetWallpaper").addEventListener("click", () => this.resetWallpaper());
      this.initialized = true;
    }
    this.loadWallpaper();
  },

  setWallpaper(file) {
    if (!file.type.startsWith("image/")) { alert("Выбери изображение."); return; }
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
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
        const data = canvas.toDataURL("image/jpeg", 0.8);
        try {
          localStorage.setItem("uchi-wallpaper", data);
          this.applyWallpaper(data);
          status.textContent = "Обои успешно установлены! 🎉";
        } catch {
          status.textContent = "Не удалось сохранить фото. Попробуй меньшее изображение.";
        }
      };
      image.onerror = () => { status.textContent = "Ошибка открытия изображения."; };
      image.src = reader.result;
    };
    reader.onerror = () => { status.textContent = "Ошибка чтения файла."; };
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

console.log("Uchi OS 0.7 loaded!");
/* UCHI BROWSER */
const UchiBrowser = {
  initialized: false,
  history: [],
  historyIndex: -1,

  init() {
    const win = document.getElementById("uchiBrowser");
    if (!win) return;

    if (!this.initialized) {
      win.innerHTML = `
        <div class="uchi-browser">
          <div class="uchi-browser-toolbar">
            <button id="ubBack">⬅</button>
            <button id="ubForward">➡</button>
            <button id="ubReload">🔄</button>
            <button id="ubHome">🏠</button>
            <input id="ubAddress" placeholder="Поиск или адрес сайта">
            <button id="ubGo">Перейти</button>
          </div>
          <div id="ubContent" class="uchi-browser-content">
            <div class="uchi-browser-home">
              <h1>🌐 Uchi Browser</h1>
              <p>Интернет в Uchi OS</p>
              <input id="ubSearch" placeholder="Что будем искать?">
              <button id="ubSearchButton">🔎 Найти</button>
              <p class="ub-hint">Поиск работает через Wikipedia. Другие сайты могут запрещать открытие внутри окна.</p>
            </div>
          </div>
        </div>
        <style>
          .uchi-browser{height:100%;display:flex;flex-direction:column;min-height:300px;color:inherit}
          .uchi-browser-toolbar{display:flex;gap:5px;padding:8px;flex-wrap:wrap;background:#222633}
          .uchi-browser-toolbar button,.uchi-browser-home button{border:0;border-radius:8px;padding:8px 11px;background:#d0bcff;color:#381e72;cursor:pointer}
          .uchi-browser-toolbar input,.uchi-browser-home input{min-width:100px;flex:1;padding:9px;border-radius:8px;border:1px solid #888;background:#ffffff;color:#222}
          .uchi-browser-content{flex:1;overflow:auto;padding:14px}
          .uchi-browser-home{text-align:center;max-width:650px;margin:50px auto}
          .uchi-browser-home h1{font-size:34px}
          .ub-hint{opacity:.7;font-size:13px;margin-top:20px}
          .ub-result{padding:14px;margin:10px 0;border-radius:12px;background:#ffffff12}
          .ub-result a{color:#b9a1ff;font-weight:bold}
          .ub-result p{line-height:1.5}
          .ub-frame{width:100%;height:100%;min-height:500px;border:0;background:white}
        </style>`;

      const $ = id => win.querySelector("#" + id);
      $("ubBack").onclick = () => this.go(-1);
      $("ubForward").onclick = () => this.go(1);
      $("ubReload").onclick = () => this.reload();
      $("ubHome").onclick = () => this.home();
      $("ubGo").onclick = () => this.navigate($("ubAddress").value);
      $("ubAddress").addEventListener("keydown", e => {
        if (e.key === "Enter") this.navigate($("ubAddress").value);
      });
      $("ubSearchButton").onclick = () => this.search($("ubSearch").value);
      $("ubSearch").addEventListener("keydown", e => {
        if (e.key === "Enter") this.search($("ubSearch").value);
      });
      this.initialized = true;
    }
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
        <p>Добро пожаловать!</p>
        <input id="ubSearch" placeholder="Что будем искать?">
        <button id="ubSearchButton">🔎 Найти</button>
        <p class="ub-hint">Введи запрос для поиска информации.</p>
      </div>`;
    const input = content.querySelector("#ubSearch");
    content.querySelector("#ubSearchButton").onclick = () => this.search(input.value);
    input.addEventListener("keydown", e => {
      if (e.key === "Enter") this.search(input.value);
    });
    if (this.getAddress()) this.getAddress().value = "";
  },

  navigate(value) {
    let address = String(value || "").trim();
    if (!address) return;
    if (!/^https?:\/\//i.test(address)) {
      if (address.includes(".") && !address.includes(" ")) address = "https://" + address;
      else {
        this.search(address);
        return;
      }
    }
    this.addHistory(address);
    const content = this.getContent();
    if (!content) return;
    content.innerHTML = `
      <div style="padding:12px">
        <p>Если сайт не отображается, возможно, он запрещает открытие во встроенном окне.</p>
        <button id="ubExternal">Открыть в новой вкладке ↗</button>
      </div>
      <iframe class="ub-frame" src="${this.escape(address)}" referrerpolicy="no-referrer"></iframe>`;
    content.querySelector("#ubExternal").onclick = () => window.open(address, "_blank", "noopener");
    if (this.getAddress()) this.getAddress().value = address;
  },

  async search(query) {
    query = String(query || "").trim();
    if (!query) return;
    this.addHistory("search:" + query);
    const content = this.getContent();
    if (!content) return;
    content.innerHTML = "<p>🔎 Ищем информацию...</p>";
    if (this.getAddress()) this.getAddress().value = query;

    try {
      const url = "https://ru.wikipedia.org/w/api.php?action=query&list=search&srsearch=" +
        encodeURIComponent(query) + "&format=json&origin=*&utf8=1&srlimit=10";
      const response = await fetch(url);
      if (!response.ok) throw new Error("Ошибка поиска");
      const data = await response.json();
      const results = data.query.search || [];

      if (!results.length) {
        content.innerHTML = "<h3>Ничего не найдено</h3><p>Попробуй другой запрос.</p>";
        return;
      }

      content.innerHTML = `
        <h2>Результаты поиска: ${this.escape(query)}</h2>
        <div class="ub-results">
          ${results.map(item => `
            <div class="ub-result">
              <a href="https://ru.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, "_"))}"
                 target="_blank" rel="noopener">${this.escape(item.title)}</a>
              <p>${this.cleanSnippet(item.snippet)}</p>
              <button data-title="${this.escape(item.title)}">Открыть статью</button>
            </div>`).join("")}
        </div>`;
      content.querySelectorAll("button[data-title]").forEach(button => {
        button.onclick = () => this.openArticle(button.dataset.title);
      });
    } catch (error) {
      content.innerHTML = "<h3>Не удалось выполнить поиск</h3><p>Проверь подключение к интернету и попробуй снова.</p>";
    }
  },

  openArticle(title) {
    const url = "https://ru.wikipedia.org/wiki/" + encodeURIComponent(title.replace(/ /g, "_"));
    this.navigate(url);
  },

  cleanSnippet(value) {
    const div = document.createElement("div");
    div.innerHTML = value || "";
    return this.escape(div.textContent || "");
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
    if (value.startsWith("search:")) this.searchWithoutHistory(value.slice(7));
    else this.navigateWithoutHistory(value);
  },

  async searchWithoutHistory(query) {
    this.historyIndex--;
    await this.search(query);
    this.historyIndex++;
  },

  navigateWithoutHistory(url) {
    this.historyIndex--;
    this.navigate(url);
    this.historyIndex++;
  },

  reload() {
    const frame = this.getContent()?.querySelector("iframe");
    if (frame) frame.src = frame.src;
    else this.home();
  },

  escape(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
    })[char]);
  }
};

/* UCHI STORE */
const UchiStore = {
  games: [
    { id: "pixel-runner", name: "Pixel Runner", icon: "🏃", type: "2D", description: "Прыгай через препятствия." },
    { id: "cube-explorer", name: "Cube Explorer", icon: "🧊", type: "3D", description: "Исследуй мир кубов." },
    { id: "space-adventure", name: "Space Adventure", icon: "🚀", type: "2D", description: "Лети сквозь космос." },
    { id: "speed-racer", name: "Speed Racer", icon: "🏎️", type: "3D", description: "Гонки на высокой скорости." }
  ],

  library: [],

  init() {
    try {
      this.library = JSON.parse(localStorage.getItem("uchi-store-library")) || [];
    } catch {
      this.library = [];
    }
    this.createWindow();
    this.createDesktopIcon();
    this.createStartButton();
    this.render();
  },

  save() {
    localStorage.setItem("uchi-store-library", JSON.stringify(this.library));
  },

  createWindow() {
    if (document.getElementById("uchiStore")) return;
    const desktop = document.getElementById("desktop");
    if (!desktop) return;

    const win = document.createElement("div");
    win.id = "uchiStore";
    win.className = "window";
    win.style.cssText = "width:min(850px,90vw);height:min(600px,85vh);";
    win.innerHTML = `
      <div class="window-header">
        <span>🛍️ Uchi Store</span>
        <button class="window-close" data-close>✕</button>
      </div>
      <div class="window-content" id="uchiStoreContent">
        <h2>Uchi Store</h2>
        <p>Игры для Uchi OS</p>
        <div id="uchiStoreGames" class="uchi-store-games"></div>
      </div>
      <style>
        #uchiStore .window-content{padding:18px;overflow:auto}
        .uchi-store-games{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px}
        .uchi-store-card{padding:16px;border-radius:16px;background:#ffffff12}
        .uchi-store-card .game-icon{font-size:42px}
        .uchi-store-card button{border:0;border-radius:10px;padding:10px 14px;background:#d0bcff;color:#381e72;cursor:pointer}
      </style>`;
    desktop.appendChild(win);
    win.querySelector("[data-close]").onclick = () => win.classList.remove("active");
  },

  createDesktopIcon() {
    const desktop = document.getElementById("desktop");
    if (!desktop || desktop.querySelector('[data-app="uchiStore"]')) return;
    const icon = document.createElement("div");
    icon.className = "desktop-icon";
    icon.dataset.app = "uchiStore";
    icon.innerHTML = `<span>🛍️</span><p>Uchi Store</p>`;
    icon.addEventListener("dblclick", () => this.open());
    desktop.appendChild(icon);
  },

  createStartButton() {
    const menu = document.querySelector(".start-menu") ||
      document.getElementById("startMenu");
    if (!menu || menu.querySelector('[data-app="uchiStore"]')) return;
    const button = document.createElement("button");
    button.dataset.app = "uchiStore";
    button.className = "start-app";
    button.textContent = "🛍️ Uchi Store";
    button.onclick = () => this.open();
    menu.appendChild(button);
  },

  open() {
    const win = document.getElementById("uchiStore");
    if (!win) return;
    if (typeof UchiDesktop !== "undefined" && UchiDesktop.openWindow) {
      UchiDesktop.openWindow("uchiStore");
    } else {
      win.classList.add("active");
    }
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
        </div>`;
    }).join("");

    container.querySelectorAll("button[data-game]").forEach(button => {
      button.onclick = () => {
        const id = button.dataset.game;
        if (!this.library.includes(id)) {
          this.library.push(id);
          this.save();
          this.render();
        } else {
          if (typeof UchiStoreGames !== "undefined") UchiStoreGames.launch(id);
        }
      };
    });
  }
};
/* UCHI GAMES 2.0 — GAME ENGINE */

const UchiStoreGames = {
  frame: null,
  cleanup: null,

  launch(id) {
    if (this.cleanup) {
      this.cleanup();
      this.cleanup = null;
    }
    if (this.frame) {
      cancelAnimationFrame(this.frame);
      this.frame = null;
    }

    let win = document.getElementById("uchiGameWindow");

    if (!win) {
      const desktop = document.getElementById("desktop");
      if (!desktop) return;

      win = document.createElement("div");
      win.id = "uchiGameWindow";
      win.className = "window";
      win.style.cssText = "width:min(850px,90vw);height:min(600px,85vh);";
      desktop.appendChild(win);
    }

    const games = {
      "pixel-runner": {
        title: "🏃 Pixel Runner",
        start: () => this.pixelRunner(win)
      },
      "cube-explorer": {
        title: "🧊 Cube Explorer",
        start: () => this.cubeExplorer(win)
      },
      "space-adventure": {
        title: "🚀 Space Adventure",
        start: () => this.spaceAdventure(win)
      },
      "speed-racer": {
        title: "🏎️ Speed Racer",
        start: () => this.speedRacer(win)
      }
    };

    const game = games[id];
    if (!game) return;

    win.innerHTML = `
      <div class="window-header">
        <span>${game.title}</span>
        <button id="ugBack">← В магазин</button>
        <button id="ugClose">✕</button>
      </div>
      <div class="window-content" id="ugContent"
        style="padding:10px;overflow:auto;background:#111522;color:white">
      </div>`;

    win.classList.add("active");

    win.querySelector("#ugBack").onclick = () => {
      if (this.cleanup) this.cleanup();
      this.cleanup = null;
      if (this.frame) cancelAnimationFrame(this.frame);
      this.frame = null;
      if (typeof UchiDesktop !== "undefined" && UchiDesktop.openWindow) {
        UchiDesktop.openWindow("uchiStore");
      }
    };

    win.querySelector("#ugClose").onclick = () => {
      if (this.cleanup) this.cleanup();
      this.cleanup = null;
      if (this.frame) cancelAnimationFrame(this.frame);
      this.frame = null;
      win.classList.remove("active");
    };

    game.start();
  },

  pixelRunner(win) {
    const area = win.querySelector("#ugContent");
    area.innerHTML = `
      <h3>Pixel Runner</h3>
      <p>Пробел или кнопка — прыжок. Избегай препятствий!</p>
      <canvas id="ugCanvas" width="700" height="300"
        style="width:100%;max-width:700px;background:#17223c;border-radius:12px"></canvas>
      <p>Счёт: <b id="ugScore">0</b></p>
      <button id="ugRestart">🔄 Начать заново</button>
      <button id="ugJump">⬆ Прыжок</button>`;

    const canvas = area.querySelector("#ugCanvas");
    const ctx = canvas.getContext("2d");
    const scoreText = area.querySelector("#ugScore");
    const player = { x: 65, y: 220, vy: 0, size: 28 };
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
      player.y = 220;
      player.vy = 0;
      obstacles = [];
      score = 0;
      running = true;
      last = 0;
      scoreText.textContent = "0";
    };

    area.querySelector("#ugRestart").onclick = () => {
      cancelAnimationFrame(UchiStoreGames.frame);
      reset();
      UchiStoreGames.frame = requestAnimationFrame(loop);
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
        obstacles.push({ x: 700, w: 22, h: 30 + Math.random() * 35 });
      }

      obstacles.forEach(o => {
        o.x -= 5 * dt;
        ctx.fillStyle = "#ff7979";
        ctx.fillRect(o.x, 250 - o.h, o.w, o.h);

        if (player.x + player.size > o.x &&
            player.x < o.x + o.w &&
            player.y + player.size > 250 - o.h) {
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

      UchiStoreGames.frame = requestAnimationFrame(loop);
    };

    UchiStoreGames.cleanup = () => {
      running = false;
      document.removeEventListener("keydown", key);
    };

    UchiStoreGames.frame = requestAnimationFrame(loop);
  },

  cubeExplorer(win) {
    const area = win.querySelector("#ugContent");
    area.innerHTML = `
      <h3>Cube Explorer — 3D мир</h3>
      <p>Перемещай камеру кнопками WASD или стрелками.</p>
      <canvas id="ugCanvas" width="700" height="380"
        style="width:100%;max-width:700px;background:#101827;border-radius:12px"></canvas>
      <p id="ugPosition">Позиция: 0, 0</p>
      <p>WASD — движение · Стрелки — обзор</p>`;

    const canvas = area.querySelector("#ugCanvas");
    const ctx = canvas.getContext("2d");
    const keys = {};
    let x = 0, z = 0, angle = 0;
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
        drawCube(bx, by, 35, ["#8b7cff", "#4cc9a5", "#e7b85c"][i % 3]);
      }

      drawCube(350 + Math.sin(angle) * 30, 190, 65, "#d0bcff");

      area.querySelector("#ugPosition").textContent =
        "Позиция: " + x.toFixed(1) + ", " + z.toFixed(1);

      UchiStoreGames.frame = requestAnimationFrame(loop);
    };

    UchiStoreGames.cleanup = () => {
      running = false;
      document.removeEventListener("keydown", keydown);
      document.removeEventListener("keyup", keyup);
    };

    UchiStoreGames.frame = requestAnimationFrame(loop);
  },

  spaceAdventure(win) {
    const area = win.querySelector("#ugContent");
    area.innerHTML = `
      <h3>Space Adventure</h3>
      <p>Управляй кораблём стрелками или кнопками ниже.</p>
      <canvas id="ugCanvas" width="700" height="350"
        style="width:100%;max-width:700px;background:#070b20;border-radius:12px"></canvas>
      <p>Очки: <b id="ugScore">0</b></p>
      <button id="ugLeft">⬅</button>
      <button id="ugRight">➡</button>
      <button id="ugRestart">🔄 Заново</button>`;

    const canvas = area.querySelector("#ugCanvas");
    const ctx = canvas.getContext("2d");
    const scoreText = area.querySelector("#ugScore");
    let ship = 350;
    let stars = [];
    let score = 0;
    let running = true;
    let left = false, right = false;

    for (let i = 0; i < 70; i++) {
      stars.push({ x: Math.random() * 700, y: Math.random() * 350, speed: 1 + Math.random() * 3 });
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
    leftButton.onpointerup = leftButton.onpointerleave = () => left = false;
    rightButton.onpointerdown = () => right = true;
    rightButton.onpointerup = rightButton.onpointerleave = () => right = false;

    const reset = () => {
      ship = 350;
      score = 0;
      running = true;
      stars.forEach(s => { s.y = Math.random() * 350; });
      scoreText.textContent = "0";
    };

    area.querySelector("#ugRestart").onclick = () => {
      cancelAnimationFrame(UchiStoreGames.frame);
      reset();
      UchiStoreGames.frame = requestAnimationFrame(loop);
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
      UchiStoreGames.frame = requestAnimationFrame(loop);
    };

    UchiStoreGames.cleanup = () => {
      running = false;
      left = false;
      right = false;
      document.removeEventListener("keydown", keydown);
      document.removeEventListener("keyup", keyup);
    };

    UchiStoreGames.frame = requestAnimationFrame(loop);
  },

  speedRacer(win) {
    const area = win.querySelector("#ugContent");
    area.innerHTML = `
      <h3>Speed Racer</h3>
      <p>Управляй машиной стрелками или кнопками.</p>
      <canvas id="ugCanvas" width="700" height="380"
        style="width:100%;max-width:700px;background:#233b32;border-radius:12px"></canvas>
      <p>Очки: <b id="ugScore">0</b></p>
      <button id="ugLeft">⬅ Влево</button>
      <button id="ugRight">Вправо ➡</button>
      <button id="ugRestart">🔄 Заново</button>`;

    const canvas = area.querySelector("#ugCanvas");
    const ctx = canvas.getContext("2d");
    const scoreText = area.querySelector("#ugScore");
    let car = 350;
    let lines = [];
    let score = 0;
    let running = true;
    let left = false, right = false;
    let speed = 4;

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
    leftButton.onpointerup = leftButton.onpointerleave = () => left = false;
    rightButton.onpointerdown = () => right = true;
    rightButton.onpointerup = rightButton.onpointerleave = () => right = false;

    const reset = () => {
      car = 350;
      lines = [];
      score = 0;
      speed = 4;
      running = true;
      scoreText.textContent = "0";
    };

    area.querySelector("#ugRestart").onclick = () => {
      cancelAnimationFrame(UchiStoreGames.frame);
      reset();
      UchiStoreGames.frame = requestAnimationFrame(loop);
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

      score++;
      if (score % 500 === 0) speed += 0.5;
      scoreText.textContent = score;

      UchiStoreGames.frame = requestAnimationFrame(loop);
    };

    UchiStoreGames.cleanup = () => {
      running = false;
      left = false;
      right = false;
      document.removeEventListener("keydown", keydown);
      document.removeEventListener("keyup", keyup);
    };

    UchiStoreGames.frame = requestAnimationFrame(loop);
  }
};

/* STARTUP */
document.addEventListener("DOMContentLoaded", () => {
  UchiStore.init();
  UchiSettings.loadWallpaper();
});