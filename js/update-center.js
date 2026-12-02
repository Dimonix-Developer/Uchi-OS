/* Uchi OS 2.0.1 — universal update center */
const UchiUpdateCenter = {
  currentVersion: String(UchiOS.version),
  currentVersionLabel: String(UchiOS.versionLabel || UchiOS.version),
  basePath: "/Uchi-OS/",
  manifestUrl: "/Uchi-OS/version.json",
  checking: false,
  init() {
    if (typeof UchiSettings === "undefined" || typeof UchiSettings.init !== "function") return;
    const originalInit = UchiSettings.init.bind(UchiSettings);
    UchiSettings.init = () => { originalInit(); this.mount(); };
  },
  mount() {
    const content = document.querySelector("#settings .window-content");
    if (!content || document.getElementById("uchiUpdateCard")) return;
    content.insertAdjacentHTML("beforeend", `
      <hr><section id="uchiUpdateCard" class="uchi-update-card">
        <div class="uchi-update-heading"><span class="uchi-update-icon">⬆️</span><div><h3>Центр обновлений</h3><small>Проверка тестовых выпусков Uchi OS</small><span class="uchi-stable-badge">BETA</span></div></div>
        <p>Установленная версия: <strong id="uchiInstalledVersion">${this.currentVersionLabel}</strong></p>
        <p id="uchiUpdateStatus" role="status" aria-live="polite">Проведи ползунок, чтобы проверить обновления.</p>
        <div id="uchiUpdateNotes"></div>
        <div class="uchi-slider-block" id="uchiCheckBlock">
          <div class="uchi-slider-labels"><span>Проверить обновления</span><strong>Провести →</strong></div>
          <input id="uchiUpdateSlider" class="uchi-update-slider" type="range" min="0" max="100" value="0" aria-label="Провести для проверки обновлений">
          <div class="uchi-progress-track"><div id="uchiCheckProgress" class="uchi-progress-fill"></div></div>
        </div>
        <div class="uchi-slider-block" id="uchiConfirmBlock" hidden>
          <p>Новая версия готова. Проведи ползунок ещё раз, чтобы открыть её.</p>
          <div class="uchi-slider-labels"><span>Подтвердить обновление</span><strong>Обновить →</strong></div>
          <input id="uchiUpdateConfirmSlider" class="uchi-update-slider" type="range" min="0" max="100" value="0" aria-label="Провести для подтверждения обновления">
          <div class="uchi-progress-track"><div id="uchiConfirmProgress" class="uchi-progress-fill"></div></div>
        </div>
        <small class="uchi-update-footnote">BETA: тестовый выпуск. Сохраняй важные данные отдельно. Проведи ползунок до конца.</small>
      </section>`);
    this.addStyles();
    this.bindSlider("uchiUpdateSlider", "uchiCheckProgress", () => this.check());
    this.bindSlider("uchiUpdateConfirmSlider", "uchiConfirmProgress", () => this.install());
  },
  bindSlider(inputId, progressId, action) {
    const input = document.getElementById(inputId);
    if (!input) return;
    let fired = false;
    const reset = () => { input.value = 0; this.updateProgress(input, progressId); fired = false; };
    const run = () => {
      if (fired || Number(input.value) < 95 || input.disabled) return;
      fired = true;
      action();
      setTimeout(reset, 250);
    };
    input.addEventListener("input", () => { this.updateProgress(input, progressId); run(); });
    input.addEventListener("change", run);
    input.addEventListener("pointerup", run);
    input.addEventListener("keyup", run);
    input.addEventListener("touchend", () => setTimeout(run, 0), { passive: true });
  },
  addStyles() {
    if (document.getElementById("uchiUpdateStyles")) return;
    const style = document.createElement("style"); style.id = "uchiUpdateStyles";
    style.textContent = `
      .uchi-update-card{padding:18px;border:1px solid #ffffff24;border-radius:20px;background:var(--surface,#202127);margin:14px 0}
      .uchi-update-heading{display:flex;align-items:center;gap:12px}.uchi-update-heading h3{margin:0 0 4px}
      .uchi-update-heading small,.uchi-update-footnote{color:var(--muted,#aaa6b2)}.uchi-update-icon{font-size:30px}
      .uchi-stable-badge{display:inline-flex;margin:6px 0 0;padding:5px 9px;border-radius:999px;background:#f2b84b20;border:1px solid #f2b84b66;color:#ffd27a;font-size:11px;font-weight:800;letter-spacing:.7px}
      .uchi-update-footnote{display:block;line-height:1.5;margin-top:12px}#uchiUpdateStatus{line-height:1.5}
      .uchi-slider-block{margin:18px 0;padding:14px;border-radius:16px;background:#ffffff0b}
      .uchi-slider-block[hidden]{display:none}.uchi-slider-labels{display:flex;justify-content:space-between;gap:10px;margin-bottom:12px;color:var(--muted,#aaa6b2);font-size:13px}
      .uchi-slider-labels strong{color:var(--primary,#d0bcff)}
      .uchi-update-slider{display:block;width:100%;height:34px;margin:0;accent-color:#b9a2ff;cursor:grab;touch-action:pan-y}
      .uchi-update-slider:active{cursor:grabbing}.uchi-progress-track{height:7px;overflow:hidden;border-radius:9px;background:#ffffff20;margin-top:8px}
      .uchi-progress-fill{height:100%;width:0;border-radius:9px;background:linear-gradient(90deg,#8c72df,#d0bcff);transition:width .06s linear}
    `;
    document.head.appendChild(style);
  },
  updateProgress(input,id) { const bar=document.getElementById(id); if(bar) bar.style.width=input.value+"%"; },
  async getManifest() {
    const response=await fetch(this.manifestUrl+"?t="+Date.now(),{cache:"no-store"});
    if(!response.ok) throw new Error("Сервер обновлений ответил HTTP "+response.status);
    const data=await response.json();
    const parts=String(data.version||"").split(".");
    if(parts.length<2||parts.length>3||!parts.every(p=>/^\d+$/.test(p))) throw new Error("Некорректный номер версии");
    return data;
  },
  compare(a,b) {
    const x=String(a).split(".").map(Number), y=String(b).split(".").map(Number);
    for(let i=0;i<Math.max(x.length,y.length);i++){const p=x[i]||0,q=y[i]||0;if(p>q)return 1;if(p<q)return -1;}
    return 0;
  },
  async check() {
    if(this.checking)return; this.checking=true;
    const status=document.getElementById("uchiUpdateStatus"), notes=document.getElementById("uchiUpdateNotes");
    const first=document.getElementById("uchiUpdateSlider");
    status.textContent="Проверяем опубликованную версию…"; notes.textContent=""; first.disabled=true;
    document.getElementById("uchiConfirmBlock").hidden=true;
    try {
      const data=await this.getManifest(), release=data.release||("Uchi OS "+data.version);
      const cmp=this.compare(data.version,this.currentVersion);
      if(cmp>0){status.textContent="✨ Доступно обновление: "+release;notes.textContent=data.notes||"Новый выпуск готов.";document.getElementById("uchiConfirmBlock").hidden=false;}
      else if(cmp===0){status.textContent="✅ Установлена последняя версия — "+release+".";notes.textContent=data.notes||"";}
      else{status.textContent="ℹ️ Установленная сборка новее опубликованной ("+release+").";notes.textContent=data.notes||"";}
    } catch(error) { status.textContent="Ошибка проверки обновлений: "+(error && error.message ? error.message : "неизвестная ошибка")+". Интернет может работать — попробуй ещё раз."; console.error("Uchi Update Center:",error); }
    finally { this.checking=false; first.disabled=false; first.value=0; this.updateProgress(first,"uchiCheckProgress"); }
  },
  async install() {
    const status=document.getElementById("uchiUpdateStatus"), second=document.getElementById("uchiUpdateConfirmSlider");
    second.disabled=true; status.textContent="Подготавливаем переход на новую версию…";
    try {
      const data=await this.getManifest();
      if(this.compare(data.version,this.currentVersion)<=0) throw new Error("Нового выпуска для установки нет.");
      status.textContent="Открываем Uchi OS "+data.version+"…";
      const target=new URL(this.basePath,window.location.origin);
      target.searchParams.set("uchi-refresh",String(Date.now())); target.searchParams.set("v",String(data.version));
      window.location.assign(target.toString());
    } catch(error) { status.textContent="Не удалось запустить обновление: "+error.message; second.disabled=false; second.value=0; this.updateProgress(second,"uchiConfirmProgress"); }
  }
};
UchiUpdateCenter.init();
