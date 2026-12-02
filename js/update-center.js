/* Uchi OS — Settings: version manager + universal update center */
const UchiUpdateCenter = {
  currentVersion: String(UchiOS.version),
  currentVersionLabel: String(UchiOS.versionLabel || UchiOS.version),
  basePath: "/Uchi-OS/",
  manifestUrl: "/Uchi-OS/version.json",
  versions: [
    { version: "1.5.5", title: "Uchi OS 1.5.5 Beta", note: "Актуальная Beta-сборка", path: "/" },
    { version: "1.5.4", title: "Uchi OS 1.5.4", note: "Предыдущая версия · Stable", path: "/versions/1.5.4/" },
    { version: "0.9.0", title: "Uchi OS 0.9.0", note: "Ранняя версия · Archive", path: "/versions/0.9.0/" }
  ],
  init() {
    if (typeof UchiSettings === "undefined" || typeof UchiSettings.init !== "function") return;
    const originalInit = UchiSettings.init.bind(UchiSettings);
    UchiSettings.init = () => { originalInit(); this.mount(); };
  },
  mount() {
    const content = document.querySelector("#settings .window-content");
    if (!content || document.getElementById("uchiVersionManager")) return;
    let currentPath = window.location.pathname;
    while (currentPath.length > 1 && currentPath.endsWith("/")) currentPath = currentPath.slice(0, -1);
    currentPath += "/";
    const current = this.versions.find(item => item.path !== "/" && currentPath.endsWith(item.path)) ||
      (currentPath === this.basePath ? this.versions[0] :
      this.versions.find(item => item.version === this.currentVersion) || this.versions[0]);
    const versionButtons = this.versions.map(item => {
      const active = item.version === this.currentVersion;
      const destination = this.basePath + (item.path === "/" ? "" : item.path.slice(1));
      return `<button type="button" class="uchi-version-option ${active ? "active" : ""}" data-version-url="${destination}">
        <span><strong>${item.title}</strong><small>${item.note}</small></span>
        <span class="uchi-version-state">${active ? "СЕЙЧАС" : "ОТКРЫТЬ"}</span>
      </button>`;
    }).join("");
    content.insertAdjacentHTML("beforeend", `
      <hr>
      <section id="uchiVersionManager" class="uchi-update-card">
        <div class="uchi-update-heading"><span class="uchi-update-icon">🔄</span><div><h3>Версии системы</h3><small>Выбери выпуск Uchi OS</small></div></div>
        <p>Сейчас запущена: <strong>${this.currentVersionLabel}</strong></p>
        <div class="uchi-version-list">${versionButtons}</div>
        <p class="uchi-version-help">Переключение откроет выбранную версию. Текущая сборка и её файлы не удаляются.</p>
      </section>
      <hr>
      <section id="uchiUpdateCard" class="uchi-update-card">
        <div class="uchi-update-heading"><span class="uchi-update-icon">⬆️</span><div><h3>Центр обновлений</h3><small>Проверка обновлений для всех версий</small><span class="uchi-beta-badge">BETA</span></div></div>
        <p>Установленная версия: <strong id="uchiInstalledVersion">${this.currentVersionLabel}</strong></p>
        <div class="uchi-beta-warning" role="note">⚠️ Новая версия может быть Beta. Возможны задержки, подтормаживания и ошибки.</div>
        <p id="uchiUpdateStatus" role="status" aria-live="polite">Проведи ползунок, чтобы проверить последнюю опубликованную версию.</p>
        <div id="uchiUpdateNotes"></div>
        <div class="uchi-slider-block" id="uchiCheckBlock">
          <div class="uchi-slider-labels"><span>Проверить</span><strong>Провести →</strong></div>
          <input id="uchiUpdateSlider" class="uchi-update-slider" type="range" min="0" max="100" value="0" aria-label="Провести для проверки обновлений">
          <div class="uchi-progress-track"><div id="uchiCheckProgress" class="uchi-progress-fill"></div></div>
        </div>
        <div class="uchi-slider-block" id="uchiConfirmBlock" hidden>
          <p>Проведи ещё раз, чтобы подтвердить переход на последнюю версию.</p>
          <div class="uchi-slider-labels"><span>Подтвердить</span><strong>Обновить →</strong></div>
          <input id="uchiUpdateConfirmSlider" class="uchi-update-slider" type="range" min="0" max="100" value="0" aria-label="Провести для подтверждения обновления">
          <div class="uchi-progress-track"><div id="uchiConfirmProgress" class="uchi-progress-fill"></div></div>
        </div>
        <small class="uchi-update-footnote">Проведи ползунок почти до конца и отпусти. Если отпустить раньше 95%, он вернётся в начало.</small>
      </section>`);
    this.addStyles();
    content.querySelectorAll("[data-version-url]").forEach(button => {
      button.addEventListener("click", () => {
        if (button.classList.contains("active")) return;
        window.location.href = button.dataset.versionUrl;
      });
    });
    const first = document.getElementById("uchiUpdateSlider");
    first.addEventListener("input", () => this.updateProgress(first, "uchiCheckProgress"));
    first.addEventListener("change", () => {
      if (Number(first.value) >= 95) this.check();
      else this.resetSlider(first, "uchiCheckProgress");
    });
    const second = document.getElementById("uchiUpdateConfirmSlider");
    second.addEventListener("input", () => this.updateProgress(second, "uchiConfirmProgress"));
    second.addEventListener("change", () => {
      if (Number(second.value) >= 95) this.install();
      else this.resetSlider(second, "uchiConfirmProgress");
    });
  },
  addStyles() {
    if (document.getElementById("uchiUpdateStyles")) return;
    const style = document.createElement("style");
    style.id = "uchiUpdateStyles";
    style.textContent = `
      .uchi-update-card{padding:18px;border:1px solid var(--border,#ffffff22);border-radius:18px;background:var(--surface,#202127);margin:14px 0}
      .uchi-update-heading{display:flex;align-items:center;gap:12px}.uchi-update-heading h3{margin:0 0 4px}
      .uchi-update-heading small,.uchi-update-footnote,.uchi-version-help{color:var(--muted,#aaa6b2)}.uchi-update-icon{font-size:30px}
      .uchi-beta-badge{display:inline-flex;margin:6px 0 0;padding:5px 9px;border-radius:999px;background:#d0bcff22;border:1px solid #d0bcff66;color:#d0bcff;font-size:11px;font-weight:800;letter-spacing:.7px}
      .uchi-beta-warning{margin:14px 0;padding:12px 14px;border:1px solid #e8b65b66;border-radius:14px;background:#e8b65b12;color:#f2d69d;font-size:13px;line-height:1.5}
      .uchi-version-list{display:grid;gap:8px;margin-top:14px}
      .uchi-version-option{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:13px;border:1px solid #ffffff20;border-radius:14px;background:#ffffff0b;color:inherit;text-align:left;cursor:pointer}
      .uchi-version-option.active{border-color:#b9a1ff99;background:#b9a1ff1c}
      .uchi-version-option strong,.uchi-version-option small{display:block}.uchi-version-option small{margin-top:5px;color:var(--muted,#aaa6b2);font-size:11px}
      .uchi-version-state{flex:none;color:var(--primary,#d0bcff);font-size:10px;font-weight:800;letter-spacing:.5px}
      .uchi-version-help{font-size:12px;line-height:1.5;margin-bottom:0}
      .uchi-update-footnote{display:block;line-height:1.5;margin-top:12px}#uchiUpdateStatus{line-height:1.5}
      .uchi-slider-block{margin:18px 0;padding:14px;border-radius:15px;background:#ffffff0b}
      .uchi-slider-block[hidden]{display:none}.uchi-slider-labels{display:flex;justify-content:space-between;gap:10px;margin-bottom:12px;color:var(--muted,#aaa6b2);font-size:13px}
      .uchi-slider-labels strong{color:var(--primary,#d0bcff)}
      .uchi-update-slider{display:block;width:100%;height:28px;margin:0;accent-color:#d0bcff;cursor:grab;touch-action:pan-y}
      .uchi-update-slider:active{cursor:grabbing}.uchi-progress-track{height:7px;overflow:hidden;border-radius:9px;background:#ffffff20;margin-top:8px}
      .uchi-progress-fill{height:100%;width:0;border-radius:9px;background:linear-gradient(90deg,#9b83e8,#d0bcff);transition:width .08s linear}
    `;
    document.head.appendChild(style);
  },
  updateProgress(input, id) {
    const bar = document.getElementById(id);
    if (bar) bar.style.width = input.value + "%";
  },
  resetSlider(input, id) {
    input.value = 0;
    this.updateProgress(input, id);
    const status = document.getElementById("uchiUpdateStatus");
    if (status) status.textContent = "Нужно провести ползунок минимум на 95%. Попробуй ещё раз.";
  },
  async getManifest() {
    const response = await fetch(this.manifestUrl + "?t=" + Date.now(), {cache:"no-store"});
    if (!response.ok) throw new Error("Не удалось загрузить центральный version.json");
    const data = await response.json();
    const parts = String(data.version || "").split(".");
    if (parts.length < 2 || parts.length > 3 || !parts.every(part => part !== "" && Number.isInteger(Number(part)))) {
      throw new Error("Некорректный номер версии");
    }
    return data;
  },
  async check() {
    const status = document.getElementById("uchiUpdateStatus");
    const notes = document.getElementById("uchiUpdateNotes");
    const first = document.getElementById("uchiUpdateSlider");
    status.textContent = "Проверяем центральный список обновлений...";
    notes.textContent = "";
    first.disabled = true;
    document.getElementById("uchiConfirmBlock").hidden = true;
    try {
      const data = await this.getManifest();
      const latest = String(data.release || ("Uchi OS " + data.version));
      document.getElementById("uchiInstalledVersion").textContent = this.currentVersionLabel;
      const comparison = this.compare(data.version, this.currentVersion);
      if (comparison > 0) {
        status.textContent = "✨ Доступно обновление: " + latest;
        notes.textContent = data.notes || "Доступна новая версия.";
        document.getElementById("uchiConfirmBlock").hidden = false;
      } else if (comparison === 0) {
        status.textContent = "✅ Установлена последняя опубликованная версия (" + latest + ").";
        notes.textContent = data.notes || "";
      } else {
        status.textContent = "ℹ️ В центральном канале опубликована версия " + latest + ". Текущая сборка новее по номеру.";
        notes.textContent = data.notes || "";
      }
    } catch (error) {
      status.textContent = "Не удалось проверить обновления. Проверь подключение и повтори попытку.";
      console.error("Uchi Update Center:", error);
    } finally {
      first.disabled = false;
      first.value = 0;
      this.updateProgress(first, "uchiCheckProgress");
    }
  },
  compare(a,b) {
    const first=String(a).split(".").map(Number), second=String(b).split(".").map(Number);
    for(let i=0;i<Math.max(first.length,second.length);i++){const x=first[i]||0,y=second[i]||0;if(x>y)return 1;if(x<y)return -1;}
    return 0;
  },
  async install() {
    const status=document.getElementById("uchiUpdateStatus");
    const second=document.getElementById("uchiUpdateConfirmSlider");
    second.disabled=true;
    try {
      const data=await this.getManifest();
      if(this.compare(data.version,this.currentVersion)<=0) throw new Error("Нового выпуска для установки нет.");
      status.textContent="Подтвержден переход на "+(data.release || ("Uchi OS "+data.version))+". Открываем актуальную сборку...";
      const target=new URL(this.basePath, window.location.origin);
      target.searchParams.set("uchi-refresh",String(Date.now()));
      target.searchParams.set("v",String(data.version));
      window.location.replace(target.toString());
    } catch(error) {
      status.textContent="Не удалось запустить обновление: "+error.message;
      second.disabled=false;second.value=0;this.updateProgress(second,"uchiConfirmProgress");
    }
  }
};
UchiUpdateCenter.init();
