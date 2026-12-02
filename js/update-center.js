/* Uchi OS 1.5.5 Beta — Update Center
   Two-stage swipe control restored: check, then confirm installation.
*/
const UchiUpdateCenter = {
  currentVersion: UchiOS.version,
  currentVersionLabel: UchiOS.versionLabel,
  manifestUrl: "./version.json",
  init() {
    if (typeof UchiSettings === "undefined" || typeof UchiSettings.init !== "function") return;
    const originalInit = UchiSettings.init.bind(UchiSettings);
    UchiSettings.init = () => { originalInit(); this.mount(); };
  },
  mount() {
    const content = document.querySelector("#settings .window-content");
    if (!content || document.getElementById("uchiUpdateCard")) return;
    content.insertAdjacentHTML("beforeend", `
      <hr>
      <section id="uchiUpdateCard" class="uchi-update-card">
        <div class="uchi-update-heading"><span class="uchi-update-icon">⬆️</span><div><h3>Центр обновлений</h3><small>Uchi OS • Системные обновления</small><span class="uchi-beta-badge">BETA</span></div></div>
        <p>Установленная версия: <strong id="uchiInstalledVersion">${this.currentVersionLabel}</strong></p>
        <div class="uchi-beta-warning" role="note">⚠️ <strong>Бета-версия.</strong> Возможны задержки, подтормаживания и ошибки. Некоторые функции могут работать нестабильно.</div>
        <p id="uchiUpdateStatus" role="status" aria-live="polite">Проведи ползунок, чтобы проверить обновления.</p>
        <div id="uchiUpdateNotes"></div>
        <div class="uchi-slider-block" id="uchiCheckBlock">
          <div class="uchi-slider-labels"><span>Проверить</span><strong>Провести →</strong></div>
          <input id="uchiUpdateSlider" class="uchi-update-slider" type="range" min="0" max="100" value="0" aria-label="Провести для проверки обновлений">
          <div class="uchi-progress-track"><div id="uchiCheckProgress" class="uchi-progress-fill"></div></div>
        </div>
        <div class="uchi-slider-block" id="uchiConfirmBlock" hidden>
          <p>Проведи ещё раз, чтобы подтвердить установку.</p>
          <div class="uchi-slider-labels"><span>Подтвердить</span><strong>Установить →</strong></div>
          <input id="uchiUpdateConfirmSlider" class="uchi-update-slider" type="range" min="0" max="100" value="0" aria-label="Провести для подтверждения установки">
          <div class="uchi-progress-track"><div id="uchiConfirmProgress" class="uchi-progress-fill"></div></div>
        </div>
        <small class="uchi-update-footnote">Проведи ползунок почти до конца и отпусти. Если отпустить раньше 95%, он вернётся в начало.</small>
      </section>`);
    this.addStyles();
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
      .uchi-update-card{padding:18px;border:1px solid var(--border,#ffffff22);border-radius:18px;background:var(--surface,#202127)}
      .uchi-update-heading{display:flex;align-items:center;gap:12px}.uchi-update-heading h3{margin:0 0 4px}
      .uchi-update-heading small,.uchi-update-footnote{color:var(--muted,#aaa6b2)}.uchi-update-icon{font-size:30px}
      .uchi-beta-badge{display:inline-flex;margin-left:auto;padding:5px 9px;border-radius:999px;background:#d0bcff22;border:1px solid #d0bcff66;color:#d0bcff;font-size:11px;font-weight:800;letter-spacing:.7px;align-self:center}
      .uchi-beta-warning{margin:14px 0;padding:12px 14px;border:1px solid #e8b65b66;border-radius:14px;background:#e8b65b12;color:#f2d69d;font-size:13px;line-height:1.5}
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
    document.getElementById(id).style.width = input.value + "%";
  },
  resetSlider(input, id) {
    input.value = 0;
    this.updateProgress(input, id);
    const status = document.getElementById("uchiUpdateStatus");
    if (status) status.textContent = "Нужно провести ползунок минимум на 95%. Попробуй ещё раз.";
  },
  async getManifest() {
    const response = await fetch(this.manifestUrl + "?t=" + Date.now(), {cache:"no-store"});
    if (!response.ok) throw new Error("Не удалось загрузить version.json");
    const data = await response.json();
    if (!data || !/^\d+(\.\d+){1,2}$/.test(String(data.version || ""))) throw new Error("Некорректный номер версии");
    return data;
  },
  async check() {
    const status = document.getElementById("uchiUpdateStatus");
    const notes = document.getElementById("uchiUpdateNotes");
    const first = document.getElementById("uchiUpdateSlider");
    status.textContent = "Проверяем опубликованную версию...";
    notes.textContent = "";
    first.disabled = true;
    try {
      const data = await this.getManifest();
      document.getElementById("uchiInstalledVersion").textContent = this.currentVersionLabel;
      const comparison = this.compare(data.version, this.currentVersion);
      if (comparison > 0) {
        status.textContent = "✨ Доступно обновление " + (data.release || ("Uchi OS " + data.version));
        notes.textContent = data.notes || data.release || "Доступна новая версия.";
        document.getElementById("uchiConfirmBlock").hidden = false;
      } else if (comparison === 0) {
        status.textContent = "✅ Установлена последняя опубликованная версия Beta.";
        notes.textContent = data.notes || "";
      } else {
        status.textContent = "⚠️ Опубликованная версия " + data.version + " старее этой сборки (" + this.currentVersionLabel + ").";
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
    const status=document.getElementById("uchiUpdateStatus"), second=document.getElementById("uchiUpdateConfirmSlider");
    second.disabled=true;
    try {
      const data=await this.getManifest();
      if(this.compare(data.version,this.currentVersion)<=0) throw new Error("Нового обновления пока нет.");
      status.textContent="Обновление подтверждено. Запускаем "+(data.release || ("Uchi OS "+data.version))+"...";
      const target=new URL(window.location.href);
      target.searchParams.set("uchi-refresh",String(Date.now()));
      target.searchParams.set("v",data.version);
      window.location.replace(target.toString());
    } catch(error) {
      status.textContent="Не удалось запустить обновление: "+error.message;
      second.disabled=false;second.value=0;this.updateProgress(second,"uchiConfirmProgress");
    }
  }
};
UchiUpdateCenter.init();
