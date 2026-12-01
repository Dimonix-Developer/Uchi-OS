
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
