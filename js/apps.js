
/* Uchi OS 0.6 — Apps + Files + Settings + Uchi Browser */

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
        <p>Uchi OS 0.6</p>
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

console.log("Uchi OS 0.6 loaded!");

/* UCHI BROWSER */

(() => {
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
            placeholder="Введите адрес или поисковый запрос..."
            style="flex:1;min-width:120px;padding:9px;border-radius:8px;border:1px solid #555;background:#111;color:white">

          <button id="browserGo">Перейти</button>
        </div>

        <div id="browserNotice"
          style="padding:7px 10px;background:#303746;color:#ddd;font-size:12px">
          Добро пожаловать в Uchi Browser!
        </div>

        <div id="browserPage"
          style="flex:1;overflow:auto;background:#111827;color:white">
        </div>
      </div>
    `;

    desktop.appendChild(win);

    const address = win.querySelector("#browserAddress");
    const notice = win.querySelector("#browserNotice");
    const page = win.querySelector("#browserPage");

    let history = [];
    let historyIndex = -1;
    let searchRequest = 0;

    function addHistory(entry) {
      history = history.slice(0, historyIndex + 1);
      history.push(entry);
      historyIndex = history.length - 1;
    }

    function showHome(save = true) {
      if (save) addHistory({ type: "home" });

      address.value = "";
      notice.textContent = "Домашняя страница";

      page.innerHTML = `
        <div style="
          min-height:100%;
          display:flex;
          flex-direction:column;
          align-items:center;
          justify-content:center;
          padding:25px;
          box-sizing:border-box;
          text-align:center;
        ">
          <div style="font-size:75px">🌐</div>
          <h1 style="font-size:34px;margin:12px 0">Uchi Browser</h1>
          <p style="color:#aab4ca">Твой интернет — твои правила!</p>

          <form id="uchiSearch" style="
            width:min(520px,100%);
            display:flex;
            gap:8px;
            margin-top:20px;
          ">
            <input id="uchiSearchInput"
              placeholder="Что будем искать?"
              style="
                flex:1;
                min-width:0;
                padding:14px;
                border-radius:12px;
                border:1px solid #555;
                background:#202b40;
                color:white;
              ">

            <button style="
              padding:12px 16px;
              border:0;
              border-radius:12px;
              background:#d0bcff;
              color:#381e72;
              cursor:pointer;
            ">🔎</button>
          </form>

          <p style="font-size:12px;color:#8995aa;margin-top:14px">
            Внутренний поиск работает через Википедию
          </p>
        </div>
      `;

      page.querySelector("#uchiSearch").addEventListener("submit", event => {
        event.preventDefault();

        const query = page.querySelector("#uchiSearchInput").value.trim();
        if (query) search(query);
      });
    }

    async function search(query, save = true) {
      query = query.trim();
      if (!query) return;

      if (save) addHistory({ type: "search", query });

      const requestId = ++searchRequest;

      address.value = query;
      notice.textContent = "Ищем: " + query;

      page.innerHTML = `
        <div style="padding:25px">
          <h2>🔎 Результаты поиска</h2>
          <p>Ищем информацию...</p>
        </div>
      `;

      try {
        const url =
          "https://ru.wikipedia.org/w/api.php" +
          "?action=query" +
          "&list=search" +
          "&srsearch=" + encodeURIComponent(query) +
          "&format=json" +
          "&origin=*" +
          "&utf8=1" +
          "&srlimit=10";

        const response = await fetch(url);

        if (!response.ok) {
          throw new Error("Ошибка поиска");
        }

        const data = await response.json();

        if (requestId !== searchRequest) return;

        const results = data.query?.search || [];

        page.innerHTML = `
          <div style="padding:20px;max-width:850px;margin:auto">
            <h2>🔎 Результаты поиска</h2>
            <p style="color:#aab4ca">
              Запрос: ${UchiBrowserEscape(query)}
            </p>
            <div id="uchiResults"></div>
            <button id="uchiGoogleSearch" style="
              margin-top:20px;
              padding:12px 16px;
              border:0;
              border-radius:10px;
              background:#d0bcff;
              color:#381e72;
              cursor:pointer;
            ">🌐 Искать этот запрос в Google</button>
          </div>
        `;

        const resultsContainer = page.querySelector("#uchiResults");

        if (!results.length) {
          resultsContainer.innerHTML =
            "<p>Ничего не найдено. Попробуй другой запрос.</p>";
        } else {
          results.forEach(result => {
            const card = document.createElement("div");

            card.style.cssText = `
              padding:15px;
              margin:12px 0;
              border-radius:12px;
              background:#202b40;
              border:1px solid #35435c;
            `;

            const title = document.createElement("h3");
            title.textContent = result.title;
            title.style.margin = "0 0 8px";

            const snippet = document.createElement("p");
            snippet.textContent = result.snippet
              .replace(/<[^>]*>/g, "")
              .replace(/&quot;/g, '"')
              .replace(/&amp;/g, "&")
              .replace(/&lt;/g, "<")
              .replace(/&gt;/g, ">");
            snippet.style.cssText = "color:#c3ccdc;margin:0 0 10px";

            const link = document.createElement("a");
            link.href =
              "https://ru.wikipedia.org/wiki/" +
              encodeURIComponent(result.title.replace(/ /g, "_"));
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "Открыть статью ↗";
            link.style.color = "#cbb5ff";

            card.append(title, snippet, link);
            resultsContainer.appendChild(card);
          });
        }

        page.querySelector("#uchiGoogleSearch").addEventListener("click", () => {
          window.open(
            "https://www.google.com/search?q=" + encodeURIComponent(query),
            "_blank",
            "noopener,noreferrer"
          );
        });

        notice.textContent = "Найдено результатов: " + results.length;

      } catch (error) {
        if (requestId !== searchRequest) return;

        notice.textContent = "Не удалось выполнить поиск";

        page.innerHTML = `
          <div style="padding:25px">
            <h2>⚠️ Ошибка поиска</h2>
            <p>Проверь подключение к интернету и попробуй ещё раз.</p>
            <button id="uchiRetry">Повторить</button>
          </div>
        `;

        page.querySelector("#uchiRetry").onclick = () => search(query, false);
      }
    }

    function navigate(value, save = true) {
      let input = value.trim();
      if (!input) return;

      // Если это похоже на адрес сайта — открываем сайт.
      if (
        /^https?:\/\//i.test(input) ||
        (input.includes(".") && !input.includes(" "))
      ) {
        let url = input;

        if (!/^https?:\/\//i.test(url)) {
          url = "https://" + url;
        }

        try {
          new URL(url);
        } catch {
          notice.textContent = "Не удалось распознать адрес.";
          return;
        }

        if (save) addHistory({ type: "url", url });

        address.value = url;
        notice.textContent = "Загружается: " + url;

        page.innerHTML = `
          <iframe
            src="${url}"
            title="Uchi Browser"
            style="width:100%;height:100%;min-height:400px;border:0;background:white"
            referrerpolicy="no-referrer"
          ></iframe>
          <p style="padding:10px;color:#c3ccdc">
            Если сайт не отображается, он может запрещать встроенный просмотр.
          </p>
        `;

        return;
      }

      // Обычный текст отправляем во внутренний поиск.
      search(input, save);
    }

    function goHistory(direction) {
      const next = historyIndex + direction;

      if (next < 0 || next >= history.length) return;

      historyIndex = next;
      const entry = history[historyIndex];

      if (entry.type === "home") {
        showHome(false);
      } else if (entry.type === "search") {
        search(entry.query, false);
      } else if (entry.type === "url") {
        navigate(entry.url, false);
      }
    }

    win.querySelector("#browserGo").onclick = () => {
      navigate(address.value);
    };

    address.addEventListener("keydown", event => {
      if (event.key === "Enter") navigate(address.value);
    });

    win.querySelector("#browserHome").onclick = () => showHome();

    win.querySelector("#browserBack").onclick = () => goHistory(-1);

    win.querySelector("#browserForward").onclick = () => goHistory(1);

    win.querySelector("#browserReload").onclick = () => {
      if (historyIndex < 0) {
        showHome();
        return;
      }

      const entry = history[historyIndex];

      if (entry.type === "search") {
        search(entry.query, false);
      } else if (entry.type === "url") {
        navigate(entry.url, false);
      } else {
        showHome(false);
      }
    };

    showHome();
  });

  function UchiBrowserEscape(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }
})();

/* UCHI STORE 1.0 */

(() => {
  document.addEventListener("DOMContentLoaded", () => {
    const desktop = document.getElementById("desktop");
    if (!desktop) return;

    const icons = document.querySelector(".icons");
    const startGrid = document.querySelector(".start-grid");

    function openStore() {
      if (typeof UchiDesktop !== "undefined") {
        UchiDesktop.openWindow("uchiStore");
      }
    }

    if (icons && !document.getElementById("storeDesktopIcon")) {
      const icon = document.createElement("div");
      icon.className = "app-icon";
      icon.id = "storeDesktopIcon";
      icon.innerHTML = "<div>🛍️</div>Uchi Store";
      icon.addEventListener("click", openStore);
      icons.appendChild(icon);
    }

    if (startGrid && !document.getElementById("storeStartButton")) {
      const button = document.createElement("button");
      button.className = "start-app";
      button.id = "storeStartButton";
      button.textContent = "🛍️ Uchi Store";
      button.addEventListener("click", openStore);
      startGrid.appendChild(button);
    }

    if (document.getElementById("uchiStore")) return;

    const win = document.createElement("div");
    win.className = "window";
    win.id = "uchiStore";
    win.style.width = "min(1100px, 95%)";
    win.style.height = "min(750px, 85vh)";
    win.style.minHeight = "450px";

    win.innerHTML = `
      <div class="window-head">🛍️ Uchi Store</div>

      <div class="window-content" style="
        padding:0;
        height:calc(100% - 45px);
        overflow:auto;
        background:#111827;
        color:white;
      ">
        <div style="
          padding:25px;
          background:linear-gradient(120deg,#453078,#176c91);
        ">
          <h1 style="margin:0">🛍️ Uchi Store</h1>
          <p>Открывай новые миры и играй прямо в Uchi OS!</p>
          <input id="storeSearch"
            placeholder="🔎 Найти игру..."
            style="
              box-sizing:border-box;
              width:100%;
              max-width:500px;
              padding:13px;
              border:0;
              border-radius:12px;
              background:#fff;
              color:#111;
            ">
        </div>

        <div style="padding:18px">
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:20px">
            <button data-category="all">🎮 Все игры</button>
            <button data-category="2d">🟦 2D</button>
            <button data-category="3d">🧊 3D</button>
            <button data-category="library">📚 Моя библиотека</button>
          </div>

          <div id="storeGames" style="
            display:grid;
            grid-template-columns:repeat(auto-fit,minmax(210px,1fr));
            gap:15px;
          "></div>
        </div>

        <style>
          #uchiStore button {
            cursor:pointer;
            border:0;
            border-radius:10px;
            padding:10px 14px;
            background:#d0bcff;
            color:#381e72;
          }
          .store-card {
            background:#202b40;
            border:1px solid #35435c;
            border-radius:16px;
            overflow:hidden;
          }
          .store-cover {
            height:125px;
            display:flex;
            align-items:center;
            justify-content:center;
            font-size:65px;
            background:linear-gradient(135deg,#344d72,#633c86);
          }
          .store-info {padding:14px}
          .store-info p {color:#b8c3d6;font-size:13px}
        </style>
      </div>
    `;

    desktop.appendChild(win);

    const gamesContainer = win.querySelector("#storeGames");
    const searchInput = win.querySelector("#storeSearch");

    const games = [
      {
        id:"pixel-runner",
        name:"Pixel Runner",
        category:"2d",
        icon:"🏃",
        description:"Пиксельный платформер. Собирай очки и преодолевай препятствия!",
        version:"1.0"
      },
      {
        id:"cube-explorer",
        name:"Cube Explorer",
        category:"3d",
        icon:"🧊",
        description:"Исследуй небольшой трёхмерный мир из кубов!",
        version:"1.0"
      },
      {
        id:"space-adventure",
        name:"Space Adventure",
        category:"2d",
        icon:"🚀",
        description:"Космическое приключение среди звёзд.",
        version:"1.0"
      },
      {
        id:"speed-racer",
        name:"Speed Racer",
        category:"3d",
        icon:"🏎️",
        description:"Попробуй себя в роли гонщика!",
        version:"1.0"
      }
    ];

    let currentCategory = "all";

    function getLibrary() {
      try {
        return JSON.parse(localStorage.getItem("uchi-store-library")) || [];
      } catch {
        return [];
      }
    }

    function saveLibrary(library) {
      localStorage.setItem("uchi-store-library", JSON.stringify(library));
    }

    function renderGames() {
      const query = searchInput.value.trim().toLowerCase();
      const library = getLibrary();

      const filtered = games.filter(game => {
        const matchesSearch =
          game.name.toLowerCase().includes(query) ||
          game.description.toLowerCase().includes(query);

        const matchesCategory =
          currentCategory === "all" ||
          (currentCategory === "library"
            ? library.includes(game.id)
            : game.category === currentCategory);

        return matchesSearch && matchesCategory;
      });

      gamesContainer.innerHTML = "";

      if (!filtered.length) {
        gamesContainer.innerHTML =
          "<p>Игры не найдены. Попробуй изменить поиск.</p>";
        return;
      }

      filtered.forEach(game => {
        const installed = library.includes(game.id);

        const card = document.createElement("div");
        card.className = "store-card";

        const cover = document.createElement("div");
        cover.className = "store-cover";
        cover.textContent = game.icon;

        const info = document.createElement("div");
        info.className = "store-info";

        const title = document.createElement("h3");
        title.textContent = game.name;

        const description = document.createElement("p");
        description.textContent = game.description;

        const category = document.createElement("p");
        category.textContent =
          (game.category === "2d" ? "🟦 2D" : "🧊 3D") +
          " • Версия " + game.version;

        const button = document.createElement("button");
        button.textContent = installed ? "▶ Играть" : "⬇ Добавить в библиотеку";

        button.addEventListener("click", () => {
          if (!installed) {
            const updated = getLibrary();
            if (!updated.includes(game.id)) updated.push(game.id);
            saveLibrary(updated);
            renderGames();
            return;
          }

          UchiStoreGames.launch(game.id);
        });

        info.append(title, description, category, button);
        card.append(cover, info);
        gamesContainer.appendChild(card);
      });
    }

    win.querySelectorAll("[data-category]").forEach(button => {
      button.addEventListener("click", () => {
        currentCategory = button.dataset.category;
        renderGames();
      });
    });

    searchInput.addEventListener("input", renderGames);

    renderGames();
  });
})();

/* UCHI STORE — GAME LAUNCHER */

const UchiStoreGames = {
  launch(id) {
    if (typeof UchiDesktop === "undefined") return;

    let gameWindow = document.getElementById("uchiGameWindow");

    if (!gameWindow) {
      gameWindow = document.createElement("div");
      gameWindow.id = "uchiGameWindow";
      gameWindow.className = "window";
      gameWindow.style.width = "min(900px,95%)";
      gameWindow.style.height = "min(650px,85vh)";
      gameWindow.innerHTML = `
        <div class="window-head">🎮 Uchi Games</div>
        <div class="window-content" id="uchiGameContent"
          style="padding:20px;background:#111827;color:white;height:calc(100% - 45px);overflow:auto">
        </div>
      `;
      document.getElementById("desktop").appendChild(gameWindow);
    }

    const content = gameWindow.querySelector("#uchiGameContent");

    if (id === "pixel-runner") {
      content.innerHTML = `
        <h2>🏃 Pixel Runner</h2>
        <p>Мини-игра: нажимай кнопку, чтобы прыгать через препятствия.</p>
        <div id="runnerScore">Очки: 0</div>
        <div style="height:180px;background:#26344a;border-radius:12px;display:flex;align-items:end;justify-content:center;overflow:hidden">
          <div id="runnerPlayer" style="font-size:45px">🏃</div>
        </div>
        <button id="runnerJump">⬆ Прыгать</button>
        <button id="runnerReset">↻ Заново</button>
      `;

      let score = 0;
      const scoreLabel = content.querySelector("#runnerScore");
      const player = content.querySelector("#runnerPlayer");

      content.querySelector("#runnerJump").onclick = () => {
        score++;
        scoreLabel.textContent = "Очки: " + score;
        player.style.transform = "translateY(-35px)";
        setTimeout(() => player.style.transform = "", 180);
      };

      content.querySelector("#runnerReset").onclick = () => {
        score = 0;
        scoreLabel.textContent = "Очки: 0";
      };
    }

    if (id === "cube-explorer") {
      content.innerHTML = `
        <h2>🧊 Cube Explorer</h2>
        <p>Исследуй трёхмерный мир. Используй кнопки, чтобы вращать куб.</p>
        <div style="height:300px;display:flex;align-items:center;justify-content:center;perspective:700px;background:#18263c;border-radius:15px">
          <div id="explorerCube" style="
            width:110px;height:110px;
            background:linear-gradient(135deg,#9b8cff,#327bd2);
            transform-style:preserve-3d;
            box-shadow:0 0 35px #7588ff;
          "></div>
        </div>
        <button id="cubeLeft">↶ Влево</button>
        <button id="cubeRight">↷ Вправо</button>
        <button id="cubeUp">⬆ Вверх</button>
      `;

      let x = 25;
      let y = 35;
      const cube = content.querySelector("#explorerCube");

      const update = () => {
        cube.style.transform = `rotateX(${x}deg) rotateY(${y}deg)`;
      };

      content.querySelector("#cubeLeft").onclick = () => {
        y -= 20;
        update();
      };
      content.querySelector("#cubeRight").onclick = () => {
        y += 20;
        update();
      };
      content.querySelector("#cubeUp").onclick = () => {
        x -= 20;
        update();
      };
    }

    if (id === "space-adventure") {
      content.innerHTML = `
        <h2>🚀 Space Adventure</h2>
        <p>Исследуй космос! Нажимай кнопки, чтобы собирать звёзды.</p>
        <div id="spaceScore">⭐ Звёзды: 0</div>
        <div style="padding:35px;text-align:center;background:#18263c;border-radius:15px;font-size:65px">
          🚀
        </div>
        <button id="spaceCollect">⭐ Собрать звезду</button>
      `;

      let stars = 0;
      content.querySelector("#spaceCollect").onclick = () => {
        stars++;

/* UCHI GAMES 2.0 — GAME ENGINE */

const UchiStoreGames = {
  frame: null,
  keys: {},
  cleanup: null,

  launch(id) {
    if (typeof UchiDesktop === "undefined") return;

    // Останавливаем предыдущую игру
    if (this.frame) cancelAnimationFrame(this.frame);
    if (this.cleanup) this.cleanup();

    this.frame = null;
    this.cleanup = null;
    this.keys = {};

    let win = document.getElementById("uchiGameWindow");

    if (!win) {
      win = document.createElement("div");
      win.id = "uchiGameWindow";
      win.className = "window";
      win.style.width = "min(950px,95%)";
      win.style.height = "min(720px,90vh)";
      win.innerHTML = `
        <div class="window-head">🎮 Uchi Games</div>
        <div class="window-content" id="uchiGameContent"
          style="padding:15px;background:#111827;color:white;height:calc(100% - 45px);overflow:auto">
        </div>
      `;
      document.getElementById("desktop").appendChild(win);
    }

    const content = win.querySelector("#uchiGameContent");

    const style = `
      <style>
        .ug-title {font-size:25px;margin:5px 0 8px}
        .ug-info {color:#c5d0e3;margin:8px 0 15px}
        .ug-canvas {
          width:100%;height:auto;display:block;
          background:#17243a;border-radius:14px;
          border:1px solid #40516e;touch-action:none;
        }
        .ug-controls {
          display:flex;gap:8px;flex-wrap:wrap;
          justify-content:center;margin-top:13px;
        }
        .ug-btn {
          border:0;border-radius:11px;padding:12px 17px;
          background:#d0bcff;color:#381e72;
          font-weight:bold;cursor:pointer;font-size:15px;
        }
        .ug-btn:active {transform:scale(.96)}
        .ug-stat {
          display:flex;gap:18px;flex-wrap:wrap;
          padding:12px;background:#202d43;border-radius:12px;
          margin:12px 0;font-weight:bold;
        }
        .ug-back {
          background:#35435c;color:white;
          margin-top:12px;
        }
        .ug-over {
          text-align:center;padding:12px;
          color:#ffcf80;font-weight:bold;
        }
        .ug-cube-scene {
          height:330px;display:flex;align-items:center;
          justify-content:center;perspective:800px;
          background:radial-gradient(circle,#30496d,#101827);
          border-radius:15px;overflow:hidden;
          touch-action:none;
        }
        .ug-cube {
          width:130px;height:130px;position:relative;
          transform-style:preserve-3d;
          transition:transform .08s linear;
        }
        .ug-face {
          position:absolute;width:130px;height:130px;
          border:2px solid #ffffff99;
          display:flex;align-items:center;justify-content:center;
          font-size:42px;font-weight:bold;
          backface-visibility:visible;
          box-sizing:border-box;
        }
        .ug-front {background:#745bda;transform:translateZ(65px)}
        .ug-back-face {background:#267cba;transform:rotateY(180deg) translateZ(65px)}
        .ug-right {background:#269e9a;transform:rotateY(90deg) translateZ(65px)}
        .ug-left {background:#b36bce;transform:rotateY(-90deg) translateZ(65px)}
        .ug-top {background:#d59a43;transform:rotateX(90deg) translateZ(65px)}
        .ug-bottom {background:#4b9b61;transform:rotateX(-90deg) translateZ(65px)}
      </style>
    `;

    const header = (name, description) => `
      ${style}
      <h2 class="ug-title">${name}</h2>
      <p class="ug-info">${description}</p>
    `;

    const backButton = `
      <button class="ug-btn ug-back" id="ugBack">← В магазин</button>
    `;

    const best = key => Number(localStorage.getItem(key) || 0);

    const saveBest = (key, value) => {
      if (value > best(key)) localStorage.setItem(key, value);
    };

    // PIXEL RUNNER
    if (id === "pixel-runner") {
      content.innerHTML = header(
        "🏃 Pixel Runner",
        "Прыгай через препятствия и набирай очки! Управление: пробел или кнопка."
      ) + `
        <div class="ug-stat">
          <span id="runnerScore">⭐ 0</span>
          <span id="runnerBest">🏆 Рекорд: ${best("ug-runner-best")}</span>
          <span id="runnerStatus">Готов?</span>
        </div>
        <canvas id="ugCanvas" class="ug-canvas" width="800" height="360"></canvas>
        <div class="ug-controls">
          <button class="ug-btn" id="runnerJump">⬆ ПРЫЖОК</button>
          <button class="ug-btn" id="runnerRestart">↻ ЗАНОВО</button>
        </div>
        ${backButton}
      `;

      const canvas = content.querySelector("#ugCanvas");
      const ctx = canvas.getContext("2d");
      const scoreLabel = content.querySelector("#runnerScore");
      const bestLabel = content.querySelector("#runnerBest");
      const status = content.querySelector("#runnerStatus");

      let player, obstacles, score, speed, running, gameOver, lastTime;

      function reset() {
        player = {x:100,y:260,w:38,h:48,vy:0,ground:true};
        obstacles = [];
        score = 0;
        speed = 5;
        running = true;
        gameOver = false;
        lastTime = 0;
        status.textContent = "Беги!";
        scoreLabel.textContent = "⭐ 0";
      }

      function jump() {
        if (gameOver) return;
        if (player.ground) {
          player.vy = -13;
          player.ground = false;
        }
      }

      function draw() {
        ctx.clearRect(0,0,800,360);
        ctx.fillStyle = "#182b45";
        ctx.fillRect(0,0,800,360);

        // Небо
        ctx.fillStyle = "#ffffff";
        for (let i=0;i<35;i++) {
          const x=(i*127+score*0.2)%800;
          const y=(i*53)%210;
          ctx.fillRect(x,y,3,3);
        }

        // Земля
        ctx.fillStyle="#315b45";
        ctx.fillRect(0,310,800,50);
        ctx.fillStyle="#73c77c";
        ctx.fillRect(0,310,800,5);

        // Игрок
        ctx.font="43px sans-serif";
        ctx.fillText("🏃",player.x,player.y+42);

        // Препятствия
        obstacles.forEach(o=>{
          ctx.font="38px sans-serif";
          ctx.fillText("🌵",o.x,310);
        });

        ctx.fillStyle="white";
        ctx.font="18px sans-serif";
        ctx.fillText("UCHI RUNNER",20,30);

        if (gameOver) {
          ctx.fillStyle="#00000099";
          ctx.fillRect(0,0,800,360);
          ctx.fillStyle="#ffffff";
          ctx.font="bold 38px sans-serif";
          ctx.textAlign="center";
          ctx.fillText("ИГРА ОКОНЧЕНА",400,165);
          ctx.font="21px sans-serif";
          ctx.fillText("Нажми «Заново», чтобы попробовать ещё!",400,205);
          ctx.textAlign="left";
        }
      }

      function loop(time) {
        if (!running) return;

        const delta = Math.min((time-lastTime)/16.67 || 1, 2);
        lastTime = time;

        if (!gameOver) {
          player.vy += 0.65*delta;
          player.y += player.vy*delta;

          if (player.y >= 260) {
            player.y=260;
            player.vy=0;
            player.ground=true;
          }

          if (Math.random()<0.018*delta) {
            obstacles.push({x:820});
          }

          obstacles.forEach(o=>o.x-=speed*delta);
          obstacles=obstacles.filter(o=>o.x>-60);

          score += delta*0.12;
          speed = Math.min(10,5+score/100);

          for (const o of obstacles) {
            if (
              player.x+30 > o.x+8 &&
              player.x+5 < o.x+35 &&
              player.y+40 > 270
            ) {
              gameOver=true;
              saveBest("ug-runner-best",Math.floor(score));
              bestLabel.textContent="🏆 Рекорд: "+best("ug-runner-best");
              status.textContent="Столкновение!";
            }
          }

          scoreLabel.textContent="⭐ "+Math.floor(score);
        }

        draw();
        this.frame=requestAnimationFrame(loop);
      }

      const jumpButton=content.querySelector("#runnerJump");
      jumpButton.onclick=jump;
      content.querySelector("#runnerRestart").onclick=()=>{
        reset();
        cancelAnimationFrame(this.frame);
        this.frame=requestAnimationFrame(t=>loop(t));
      };

      this.cleanup=()=>{
        running=false;
        cancelAnimationFrame(this.frame);
        window.removeEventListener("keydown",keyHandler);
        window.removeEventListener("keyup",keyUp);
      };

      const keyHandler=e=>{
        if(e.code==="Space" || e.code==="ArrowUp") {
          e.preventDefault();
          jump();
        }
      };
      const keyUp=()=>{};

      window.addEventListener("keydown",keyHandler);
      window.addEventListener("keyup",keyUp);

      reset();
      this.frame=requestAnimationFrame(t=>loop(t));
    }

    // CUBE EXPLORER
    else if (id === "cube-explorer") {
      content.innerHTML=header(
        "🧊 Cube Explorer",
        "Настоящий CSS 3D-куб. Вращай его кнопками или перетаскивай мышкой."
      )+`
        <div class="ug-cube-scene" id="cubeScene">
          <div class="ug-cube" id="explorerCube">
            <div class="ug-face ug-front">🌍</div>
            <div class="ug-face ug-back-face">⭐</div>
            <div class="ug-face ug-right">💎</div>
            <div class="ug-face ug-left">🌙</div>
            <div class="ug-face ug-top">☀️</div>
            <div class="ug-face ug-bottom">🌌</div>
          </div>
        </div>
        <div class="ug-controls">
          <button class="ug-btn" id="cubeLeft">↶ Влево</button>
          <button class="ug-btn" id="cubeRight">↷ Вправо</button>
          <button class="ug-btn" id="cubeUp">⬆ Вверх</button>
          <button class="ug-btn" id="cubeDown">⬇ Вниз</button>
          <button class="ug-btn" id="cubeReset">↻ Сброс</button>
        </div>
        <p id="cubeCoordinates" style="text-align:center;color:#c5d0e3">
          X: 25° • Y: 35°
        </p>
        ${backButton}
      `;

      const cube=content.querySelector("#explorerCube");
      const scene=content.querySelector("#cubeScene");
      const coordinates=content.querySelector("#cubeCoordinates");
      let x=25,y=35,dragging=false,lastX=0,lastY=0;

      const update=()=>{
        cube.style.transform=`rotateX(${x}deg) rotateY(${y}deg)`;
        coordinates.textContent=`X: ${Math.round(x)}° • Y: ${Math.round(y)}°`;
      };

      content.querySelector("#cubeLeft").onclick=()=>{y-=20;update()};
      content.querySelector("#cubeRight").onclick=()=>{y+=20;update()};
      content.querySelector("#cubeUp").onclick=()=>{x-=20;update()};
      content.querySelector("#cubeDown").onclick=()=>{x+=20;update()};
      content.querySelector("#cubeReset").onclick=()=>{x=25;y=35;update()};

      scene.addEventListener("pointerdown",e=>{
        dragging=true;
        lastX=e.clientX;
        lastY=e.clientY;
        scene.setPointerCapture(e.pointerId);
      });

      scene.addEventListener("pointermove",e=>{
        if(!dragging)return;
        y+=(e.clientX-lastX)*0.7;
        x-=(e.clientY-lastY)*0.7;
        lastX=e.clientX;
        lastY=e.clientY;
        update();
      });

      scene.addEventListener("pointerup",()=>dragging=false);
      scene.addEventListener("pointercancel",()=>dragging=false);
      update();
    }

    // SPACE ADVENTURE
    else if (id === "space-adventure") {
      content.innerHTML=header(
        "🚀 Space Adventure",
        "Управляй кораблём, собирай звёзды и уворачивайся от астероидов!"
      )+`
        <div class="ug-stat">
          <span id="spaceScore">⭐ 0</span>
          <span id="spaceLives">❤️ 3</span>
          <span id="spaceBest">🏆 Рекорд: ${best("ug-space-best")}</span>
        </div>
        <canvas id="ugCanvas" class="ug-canvas" width="800" height="420"></canvas>
        <div class="ug-controls">
          <button class="ug-btn" id="spaceLeft">⬅ Влево</button>
          <button class="ug-btn" id="spaceUp">⬆ Вверх</button>
          <button class="ug-btn" id="spaceDown">⬇ Вниз</button>
          <button class="ug-btn" id="spaceRight">➡ Вправо</button>
          <button class="ug-btn" id="spaceRestart">↻ ЗАНОВО</button>
        </div>
        <p style="color:#aab8cf;text-align:center">Можно также использовать стрелки на клавиатуре.</p>
        ${backButton}
      `;

      const canvas=content.querySelector("#ugCanvas");
      const ctx=canvas.getContext("2d");
      let ship,objects,score,lives,over,lastTime,stars;

      function reset(){
        ship={x:390,y:330};
        objects=[];
        score=0;
        lives=3;
        over=false;
        stars=0;
        lastTime=0;
        content.querySelector("#spaceScore").textContent="⭐ 0";
        content.querySelector("#spaceLives").textContent="❤️ 3";
      }

      function move(dx,dy){
        if(over)return;
        ship.x=Math.max(25,Math.min(775,ship.x+dx));
        ship.y=Math.max(30,Math.min(395,ship.y+dy));
      }

      function draw(){
        ctx.fillStyle="#090f27";
        ctx.fillRect(0,0,800,420);

        for(let i=0;i<90;i++){
          const x=(i*97)%800;
          const y=(i*53+stars*2)%420;
          ctx.fillStyle="#ffffff";
          ctx.fillRect(x,y,2,2);
        }

        ctx.font="42px sans-serif";
        ctx.fillText("🚀",ship.x-20,ship.y+15);

        objects.forEach(o=>{
          ctx.font="30px sans-serif";
          ctx.fillText(o.type==="star"?"⭐":"☄️",o.x,o.y);
        });

        if(over){
          ctx.fillStyle="#000000aa";
          ctx.fillRect(0,0,800,420);
          ctx.fillStyle="white";
          ctx.textAlign="center";
          ctx.font="bold 36px sans-serif";
          ctx.fillText("ПОЛЁТ ЗАВЕРШЁН",400,190);
          ctx.font="20px sans-serif";
          ctx.fillText("Нажми «Заново» для нового полёта",400,230);
          ctx.textAlign="left";
        }
      }

      function loop(time){
        const delta=Math.min((time-lastTime)/16.67||1,2);
        lastTime=time;

        if(!over){
          if(Math.random()<0.025*delta){
            objects.push({
              x:30+Math.random()*740,
              y:-20,
              type:Math.random()<0.65?"asteroid":"star",
              speed:2+Math.random()*3
            });
          }

          objects.forEach(o=>o.y+=o.speed*delta);

          objects=objects.filter(o=>{
            if(o.y>450)return false;

            const hit=Math.abs(o.x-ship.x)<32 &&
                      Math.abs(o.y-ship.y)<32;

            if(hit){
              if(o.type==="star"){
                score+=10;
                stars++;
              }else{
                lives--;
                if(lives<=0){
                  over=true;
                  saveBest("ug-space-best",score);
                  content.querySelector("#spaceBest").textContent=
                    "🏆 Рекорд: "+best("ug-space-best");
                }
              }
              return false;
            }
            return true;
          });

          content.querySelector("#spaceScore").textContent="⭐ "+score;
          content.querySelector("#spaceLives").textContent="❤️ "+lives;
        }

        draw();
        this.frame=requestAnimationFrame(loop);
      }

      const bind=(id,dx,dy)=>{
        content.querySelector(id).onclick=()=>move(dx,dy);
      };
      bind("#spaceLeft",-28,0);
      bind("#spaceRight",28,0);
      bind("#spaceUp",0,-28);
      bind("#spaceDown",0,28);

      const keyHandler=e=>{
        const map={
          ArrowLeft:[-20,0],ArrowRight:[20,0],
          ArrowUp:[0,-20],ArrowDown:[0,20]
        };
        if(map[e.key]){
          e.preventDefault();
          move(...map[e.key]);
        }
      };

      window.addEventListener("keydown",keyHandler);

      content.querySelector("#spaceRestart").onclick=()=>{
        reset();
        cancelAnimationFrame(this.frame);
        this.frame=requestAnimationFrame(t=>loop(t));
      };

      this.cleanup=()=>{
        cancelAnimationFrame(this.frame);
        window.removeEventListener("keydown",keyHandler);
      };

      reset();
      this.frame=requestAnimationFrame(t=>loop(t));
    }

    // SPEED RACER
    else if (id === "speed-racer") {
      content.innerHTML=header(
        "🏎️ Speed Racer",
        "Гоняй по трассе, обходи другие машины и набирай очки!"
      )+`
        <div class="ug-stat">
          <span id="raceScore">⭐ 0</span>
          <span id="raceSpeed">🏎️ 0 км/ч</span>
          <span id="raceBest">🏆 Рекорд: ${best("ug-race-best")}</span>
        </div>
        <canvas id="ugCanvas" class="ug-canvas" width="800" height="420"></canvas>
        <div class="ug-controls">
          <button class="ug-btn" id="raceLeft">⬅ Влево</button>
          <button class="ug-btn" id="raceRight">Вправо ➡</button>
          <button class="ug-btn" id="raceRestart">↻ ЗАНОВО</button>
        </div>
        <p style="text-align:center;color:#aab8cf">Управление: стрелки ← → на клавиатуре.</p>
        ${backButton}
      `;

      const canvas=content.querySelector("#ugCanvas");
      const ctx=canvas.getContext("2d");
      let lane,obstacles,score,speed,over,lastTime,roadOffset;

      function reset(){
        lane=1;
        obstacles=[];
        score=0;
        speed=4;
        over=false;
        lastTime=0;
        roadOffset=0;
      }

      function draw(){
        ctx.fillStyle="#28563b";
        ctx.fillRect(0,0,800,420);

        ctx.fillStyle="#343a45";
        ctx.fillRect(190,0,420,420);

        ctx.fillStyle="#eeeeee";
        for(let y=-30;y<450;y+=90){
          ctx.fillRect(325,y+roadOffset,8,45);
          ctx.fillRect(465,y+roadOffset,8,45);
        }

        ctx.fillStyle="#f5d477";
        ctx.fillRect(190,0,5,420);
        ctx.fillRect(605,0,5,420);

        // Соперники
        obstacles.forEach(o=>{
          ctx.font="38px sans-serif";
          ctx.fillText("🚙",260+o.lane*140,o.y+35);
        });

        // Машина игрока
        ctx.font="48px sans-serif";
        ctx.fillText("🏎️",260+lane*140,355);

        if(over){
          ctx.fillStyle="#000000aa";
          ctx.fillRect(0,0,800,420);
          ctx.fillStyle="white";
          ctx.textAlign="center";
          ctx.font="bold 38px sans-serif";
          ctx.fillText("ГОНКА ОКОНЧЕНА",400,190);
          ctx.font="20px sans-serif";
          ctx.fillText("Попробуй ещё раз!",400,230);
          ctx.textAlign="left";
        }
      }

      function move(direction){
        if(over)return;
        lane=Math.max(0,Math.min(2,lane+direction));
      }

      function loop(time){
        const delta=Math.min((time-lastTime)/16.67||1,2);
        lastTime=time;

        if(!over){
          roadOffset=(roadOffset+speed*delta)%90;
          speed=Math.min(11,4+score/180);
          score+=delta*0.15;

          if(Math.random()<0.022*delta){
            obstacles.push({
              lane:Math.floor(Math.random()*3),
              y:-60
            });
          }

          obstacles.forEach(o=>o.y+=speed*delta);

          obstacles=obstacles.filter(o=>{
            if(o.y>470)return false;

            if(o.lane===lane && o.y>305 && o.y<390){
              over=true;
              saveBest("ug-race-best",Math.floor(score));
              content.querySelector("#raceBest").textContent=
                "🏆 Рекорд: "+best("ug-race-best");
            }
            return true;
          });

          content.querySelector("#raceScore").textContent=
            "⭐ "+Math.floor(score);
          content.querySelector("#raceSpeed").textContent=
            "🏎️ "+Math.floor(speed*25)+" км/ч";
        }

        draw();
        this.frame=requestAnimationFrame(loop);
      }

      const keyHandler=e=>{
        if(e.key==="ArrowLeft"){
          e.preventDefault();
          move(-1);
        }
        if(e.key==="ArrowRight"){
          e.preventDefault();
          move(1);
        }
      };

      window.addEventListener("keydown",keyHandler);

      content.querySelector("#raceLeft").onclick=()=>move(-1);
      content.querySelector("#raceRight").onclick=()=>move(1);
      content.querySelector("#raceRestart").onclick=()=>{
        reset();
        cancelAnimationFrame(this.frame);
        this.frame=requestAnimationFrame(t=>loop(t));
      };

      this.cleanup=()=>{
        cancelAnimationFrame(this.frame);
        window.removeEventListener("keydown",keyHandler);
      };

      reset();
      this.frame=requestAnimationFrame(t=>loop(t));
    }

    // Назад в магазин
    const back=content.querySelector("#ugBack");
    if(back){
      back.onclick=()=>{
        if(this.frame)cancelAnimationFrame(this.frame);
        if(this.cleanup)this.cleanup();
        this.frame=null;
        this.cleanup=null;
        UchiDesktop.openWindow("uchiStore");
      };
    }

    UchiDesktop.openWindow("uchiGameWindow");
  }
};

console.log("Uchi Games 2.0 loaded!");

    UchiDesktop.openWindow("uchiGameWindow");
  }
};
