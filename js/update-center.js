
/* Uchi OS — Update Center */

const UchiUpdateCenter = {
  currentVersion: UchiOS.version,

  init() {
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
        <p id="uchiUpdateStatus">Проверяем обновления...</p>

        <div id="uchiUpdateNotes"></div>

        <button id="uchiCheckUpdate">
          🔎 Проверить обновления
        </button>
      </section>
    `);

    content.querySelector("#uchiCheckUpdate").addEventListener(
      "click",
      () => this.check()
    );

    this.check();
  },

  async check() {
    const status = document.getElementById("uchiUpdateStatus");
    const notes = document.getElementById("uchiUpdateNotes");

    status.textContent = "Проверяем доступные версии...";

    try {
      const response = await fetch("./version.json?time=" + Date.now(), {
        cache: "no-store"
      });

      if (!response.ok) throw new Error("Ошибка загрузки");

      const data = await response.json();

      if (this.compare(data.version, this.currentVersion) > 0) {
        status.textContent = "✨ Доступно обновление Uchi OS " + data.version;
        notes.textContent = data.notes || data.release || "";

        const installButton = document.createElement("button");
        installButton.textContent = "Установить обновление";
        installButton.onclick = () => this.install(data.version);

        notes.appendChild(installButton);
      } else {
        status.textContent = "✅ У тебя установлена последняя версия.";
        notes.textContent = "";
      }
    } catch (error) {
      status.textContent = "Не удалось проверить обновления. Попробуй позже.";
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

  install(version) {
    const target = new URL(window.location.href);
    target.searchParams.set("uchi-update", version);
    target.searchParams.set("refresh", Date.now());

    window.location.replace(target.toString());
  }
};

UchiUpdateCenter.init();
