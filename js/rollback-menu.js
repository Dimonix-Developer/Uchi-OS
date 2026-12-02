/* Uchi OS — hidden version rollback menu
   Open by tapping the version label five times in Settings or About. */
(() => {
  const versions = [
    { version: "2.0.1", title: "Uchi OS 2.0.1 Beta", path: "/Uchi-OS/" },
    { version: "1.5.4", title: "Uchi OS 1.5.4", path: "/Uchi-OS/versions/1.5.4/" },
    { version: "0.9.0", title: "Uchi OS 0.9.0", path: "/Uchi-OS/versions/0.9.0/" }
  ];
  const path = window.location.pathname;
  const currentVersion = path.includes("/versions/0.9.0") ? "0.9.0" : path.includes("/versions/1.5.4") ? "1.5.4" : "2.0.1";
  let taps = 0;
  let resetTimer = null;

  const style = document.createElement("style");
  style.textContent = `
    .uchi-hidden-version-trigger{cursor:pointer;user-select:none;-webkit-tap-highlight-color:transparent}
    #uchiRollbackOverlay{position:fixed;inset:0;z-index:100000;display:none;align-items:center;justify-content:center;padding:18px;background:#080910b8;backdrop-filter:blur(9px);font-family:Arial,sans-serif}
    #uchiRollbackOverlay.open{display:flex}
    #uchiRollbackDialog{width:min(100%,390px);padding:22px;border:1px solid #ffffff2b;border-radius:25px;background:#20212bf5;color:#f4f1fa;box-shadow:0 24px 80px #0009}
    #uchiRollbackDialog h2{margin:0 0 7px;font-size:21px}
    #uchiRollbackDialog p{margin:0 0 16px;color:#b8b4c2;font-size:13px;line-height:1.5}
    #uchiRollbackDialog .uchi-rollback-option{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;margin:8px 0;padding:14px;border:1px solid #ffffff20;border-radius:15px;background:#ffffff0d;color:#fff;text-align:left;cursor:pointer}
    #uchiRollbackDialog .uchi-rollback-option:active{transform:scale(.985)}
    #uchiRollbackDialog .uchi-rollback-option strong{font-size:14px}
    #uchiRollbackDialog .uchi-rollback-option small{display:block;margin-top:4px;color:#aaa6b5;font-size:11px}
    #uchiRollbackDialog .uchi-rollback-current{color:#d0bcff;font-size:10px;font-weight:bold}
    #uchiRollbackDialog .uchi-rollback-cancel{width:100%;margin-top:9px;padding:12px;border:0;border-radius:13px;background:#d0bcff;color:#2d1c4d;font-weight:bold;cursor:pointer}
  `;
  document.head.appendChild(style);

  const overlay = document.createElement("div");
  overlay.id = "uchiRollbackOverlay";
  overlay.innerHTML = '<div id="uchiRollbackDialog" role="dialog" aria-modal="true" aria-labelledby="uchiRollbackTitle"><h2 id="uchiRollbackTitle">Версии Uchi OS</h2><p>Выбери выпуск системы. Откроется отдельная версия — текущая не удаляется и останется доступна.</p><div class="uchi-rollback-list"></div><button class="uchi-rollback-cancel" type="button">Отмена</button></div>';
  document.body.appendChild(overlay);

  const list = overlay.querySelector(".uchi-rollback-list");
  versions.forEach(item => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "uchi-rollback-option";
    const label = document.createElement("span");
    const title = document.createElement("strong");
    title.textContent = item.title;
    const note = document.createElement("small");
    note.textContent = item.version === currentVersion ? "Текущая версия" : "Открыть эту версию";
    label.append(title, note);
    button.appendChild(label);
    if (item.version === currentVersion) {
      const current = document.createElement("span");
      current.className = "uchi-rollback-current";
      current.textContent = "СЕЙЧАС";
      button.appendChild(current);
    }
    button.addEventListener("click", () => {
      if (item.version !== currentVersion && !window.confirm("Открыть " + item.title + "? Текущая версия останется доступна.")) return;
      window.location.href = item.path;
    });
    list.appendChild(button);
  });

  function closeMenu() { overlay.classList.remove("open"); }
  overlay.querySelector(".uchi-rollback-cancel").addEventListener("click", closeMenu);
  overlay.addEventListener("click", event => { if (event.target === overlay) closeMenu(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape") closeMenu(); });

  function handleVersionTap(event) {
    event.preventDefault();
    taps += 1;
    clearTimeout(resetTimer);
    if (taps >= 5) {
      taps = 0;
      overlay.classList.add("open");
    } else {
      resetTimer = setTimeout(() => { taps = 0; }, 2500);
    }
  }

  function attachTriggers() {
    ["systemVersion", "aboutSystemVersion"].forEach(id => {
      const element = document.getElementById(id);
      if (element && !element.dataset.rollbackTapReady) {
        element.dataset.rollbackTapReady = "1";
        element.classList.add("uchi-hidden-version-trigger");
        element.title = "Нажми 5 раз, чтобы открыть выбор версии";
      }
    });
  }

  document.addEventListener("click", event => {
    const trigger = event.target.closest && event.target.closest("#systemVersion, #aboutSystemVersion");
    if (trigger) handleVersionTap(event);
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", attachTriggers, { once: true });
  else attachTriggers();

  const observer = new MutationObserver(attachTriggers);
  observer.observe(document.body, { childList: true, subtree: true });
})();
