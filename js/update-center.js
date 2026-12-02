
/* Uchi OS 1.5 — Update Center */

const UchiUpdateCenter = {
  currentVersion: UchiOS.version,

  init() {
    if (typeof UchiSettings === "undefined" ||
        typeof UchiSettings.init !== "function") return;

    const originalInit = UchiSettings.init.bind(UchiSettings);

    UchiSettings.init = () => {
      originalInit();
      this.mount();
    };
  },

  mount() {
    const content = document.querySelector("#settings .window-content");

    if (!content || document.getElementById("uchiUpdateCard")) return;

    content.insertAdjacentHTML("beforeend", `
      <hr>
      <section id="uchiUpdateCard">
        <h3>⬆️ Центр обновлений</h3>

        <p>Текущая версия: <strong>${this.currentVersion}</strong></p>

        <p id="uchiUpdateStatus">
          Готов к проверке обновлений.
        </p>

        <div id="uchiUpdateNotes"></div>

        <button id="uchiCheckUpdate">
          🔎 Проверить обновления
        </button>

        <button id="uchiInstallUpdate">
          ⬇️ Установить обновление
        </button>
      </section>
    `);

    document.getElementById("uchiCheckUpdate")
      .addEventListener("click", () => this.check());

    document.getElementById("uchiInstallUpdate")
      .addEventListener("click", () => this.install());

    this.check();
  },

  async check() {
    const status = document.getElementById("uchiUpdateStatus");
    const notes = document.getElementById("uchiUpdateNotes");

    if (!status || !notes) return;

    status.textContent = "Проверяем доступные версии...";
    notes.textContent = "";

    try {
      const response = await fetch("./version.json?t=" + Date.now(), {
        cache: "no-store"
      });

      if (!response.ok) throw new Error("Ошибка загрузки");

      const data = await response.json();

      if (this.compare(data.version, this.currentVersion) > 0) {
        status.textContent =
          "✨ Доступна версия Uchi OS " + data.version;

        notes.textContent = data.notes || data.release || "";
      } else {
        status.textContent =
          "✅ У тебя установлена последняя опубликованная версия.";
      }
    } catch (error) {
      status.textContent =
        "Не удалось проверить обновления. Попробуй позже.";
    }
  },

  compare(a, b) {
    const first = String(a).split(".").map(Number);
    const second = String(b).split(".").map(Number);

    for (let i = 0; i < Math.max(first.length, second.length); i++) {
      const x = first[i] || 0;
      const y = second[i] || 0;

      if (x > y) return 1;
      if (x < y) return -1;
    }

    return 0;
  },

  install() {
    const status = document.getElementById("uchiUpdateStatus");

    if (status) {
      status.textContent =
        "Перезапускаем Uchi OS и загружаем свежую страницу...";
    }

    const target = new URL(window.location.href);
    target.searchParams.set("uchi-refresh", Date.now());

    window.location.replace(target.toString());
  }
};

UchiUpdateCenter.init();
