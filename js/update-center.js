/* Uchi OS 1.5.4 — Update Center
   GitHub Pages release checker.
   The published root site is the install target: GitHub Pages serves
   the files committed to the configured publishing branch/folder.
*/

const UchiUpdateCenter = {
  currentVersion: UchiOS.version,
  manifestUrl: "./version.json",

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
      <section id="uchiUpdateCard" class="uchi-update-card">
        <div class="uchi-update-heading">
          <span class="uchi-update-icon">⬆️</span>
          <div>
            <h3>Центр обновлений</h3>
            <small>Uchi OS • Системные обновления</small>
          </div>
        </div>

        <p>Установленная версия: <strong id="uchiInstalledVersion">${this.currentVersion}</strong></p>
        <p id="uchiUpdateStatus" role="status" aria-live="polite">
          Проверяем опубликованную версию...
        </p>
        <div id="uchiUpdateNotes"></div>

        <div class="uchi-update-actions">
          <button type="button" id="uchiCheckUpdate">🔎 Проверить обновления</button>
          <button type="button" id="uchiInstallUpdate">🔄 Проверить и перезапустить</button>
        </div>
        <small class="uchi-update-footnote">
          Новые файлы загружаются автоматически при запуске и обновлении страницы. Перезапуск вручную обычно не требуется.
        </small>
      </section>
    `);

    document.getElementById("uchiCheckUpdate")
      .addEventListener("click", () => this.check());

    document.getElementById("uchiInstallUpdate")
      .addEventListener("click", () => this.install());

    this.addStyles();
    this.check();
  },

  addStyles() {
    if (document.getElementById("uchiUpdateStyles")) return;

    const style = document.createElement("style");
    style.id = "uchiUpdateStyles";
    style.textContent = `
      .uchi-update-card{padding:18px;border:1px solid var(--border, #ffffff22);border-radius:18px;background:var(--surface, #202127)}
      .uchi-update-heading{display:flex;align-items:center;gap:12px}
      .uchi-update-heading h3{margin:0 0 4px}
      .uchi-update-heading small,.uchi-update-footnote{color:var(--muted, #aaa6b2)}
      .uchi-update-icon{font-size:30px}
      .uchi-update-actions{display:flex;flex-wrap:wrap;gap:9px;margin:14px 0}
      .uchi-update-actions button{padding:11px 14px;border:1px solid var(--border, #ffffff22);border-radius:12px;background:var(--primary, #d0bcff);color:#21153f;cursor:pointer;font-weight:600}
      .uchi-update-actions button:disabled{opacity:.55;cursor:wait}
      .uchi-update-footnote{display:block;line-height:1.5}
      #uchiUpdateStatus{line-height:1.5}
    `;
    document.head.appendChild(style);
  },

  async getManifest() {
    const response = await fetch(this.manifestUrl + "?t=" + Date.now(), {
      cache: "no-store"
    });
    if (!response.ok) throw new Error("Не удалось загрузить version.json");

    const data = await response.json();
    if (!data || !/^\d+(\.\d+){1,2}$/.test(String(data.version || ""))) {
      throw new Error("Некорректный номер версии");
    }
    return data;
  },

  async check() {
    const status = document.getElementById("uchiUpdateStatus");
    const notes = document.getElementById("uchiUpdateNotes");
    const installed = document.getElementById("uchiInstalledVersion");
    const button = document.getElementById("uchiCheckUpdate");

    if (!status || !notes) return;

    status.textContent = "Проверяем опубликованную версию...";
    notes.textContent = "";
    if (button) button.disabled = true;

    try {
      const data = await this.getManifest();
      if (installed) installed.textContent = this.currentVersion;

      const comparison = this.compare(data.version, this.currentVersion);

      if (comparison > 0) {
        status.textContent = "✨ Доступно обновление Uchi OS " + data.version;
        notes.textContent = data.notes || data.release || "Доступна новая версия.";
      } else if (comparison === 0) {
        status.textContent = "✅ Установлена последняя опубликованная версия.";
        notes.textContent = data.notes || "";
      } else {
        status.textContent = "⚠️ На сайте опубликована версия " + data.version +
          ", а эта сборка новее (" + this.currentVersion + ").";
      }
    } catch (error) {
      status.textContent = "Не удалось проверить обновления. Проверь подключение и повтори попытку.";
      console.error("Uchi Update Center:", error);
    } finally {
      if (button) button.disabled = false;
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

  async install() {
    const status = document.getElementById("uchiUpdateStatus");
    const button = document.getElementById("uchiInstallUpdate");
    if (button) button.disabled = true;

    try {
      const data = await this.getManifest();
      if (this.compare(data.version, this.currentVersion) < 0) {
        throw new Error("Опубликованная версия старее установленной.");
      }

      if (status) {
        status.textContent = this.compare(data.version, this.currentVersion) > 0
          ? "Обновление опубликовано. Загружаем свежую сборку Uchi OS..."
          : "Обновление не требуется. Перезапускаем текущую сборку...";
      }

      const target = new URL(window.location.href);
      target.searchParams.set("uchi-refresh", String(Date.now()));
      target.searchParams.set("v", data.version);
      window.location.replace(target.toString());
    } catch (error) {
      if (status) status.textContent =
        "Не удалось запустить обновление: " + error.message;
      if (button) button.disabled = false;
    }
  }
};

UchiUpdateCenter.init();
