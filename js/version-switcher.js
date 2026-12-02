/* Uchi OS — version switcher */
(() => {
  const base = "/Uchi-OS/";
  const versions = [
    { version: "1.5.5", title: "Uchi OS 1.5.5 Beta", note: "Новая версия · Beta", path: base },
    { version: "1.5.4", title: "Uchi OS 1.5.4", note: "Классический интерфейс · Stable", path: base + "versions/1.5.4/" },
    { version: "0.9.0", title: "Uchi OS 0.9.0", note: "Ранняя версия · Archive", path: base + "versions/0.9.0/" }
  ];
  const pathname = window.location.pathname.replace(/\/+$/, "") + "/";
  const current = versions.find(item => pathname === item.path || pathname.endsWith(item.path.replace(base, ""))) || versions[0];

  const style = document.createElement("style");
  style.textContent = `
    #uchiVersionSwitch{position:fixed;right:16px;top:16px;z-index:99999;font-family:Arial,sans-serif}
    #uchiVersionSwitch button{border:1px solid #ffffff35;border-radius:14px;padding:10px 14px;background:rgba(31,35,52,.88);color:#fff;font-size:13px;font-weight:700;box-shadow:0 6px 24px #0004;backdrop-filter:blur(18px);cursor:pointer}
    #uchiVersionSwitch button:active{transform:scale(.97)}
    #uchiVersionPanel{display:none;position:absolute;right:0;top:50px;width:min(310px,calc(100vw - 28px));padding:14px;border:1px solid #ffffff28;border-radius:19px;background:rgba(25,29,44,.97);color:#fff;box-shadow:0 18px 55px #0008;backdrop-filter:blur(24px)}
    #uchiVersionPanel.open{display:block}
    #uchiVersionPanel h3{margin:2px 4px 10px;font-size:16px}
    #uchiVersionPanel .uchi-version-link{display:block;margin:7px 0;padding:12px;border:1px solid #ffffff18;border-radius:13px;color:#fff;text-decoration:none;background:#ffffff0b}
    #uchiVersionPanel .uchi-version-link:hover{background:#ffffff18}
    #uchiVersionPanel .uchi-version-link strong{display:block;font-size:14px}
    #uchiVersionPanel .uchi-version-link small{display:block;margin-top:5px;color:#b9c1d5;font-size:11px}
    #uchiVersionPanel .uchi-version-link.current{border-color:#9cafff88;background:#7588ff22}
    #uchiVersionPanel .uchi-version-current{float:right;color:#b9c5ff;font-size:10px}
    #uchiVersionPanel p{margin:10px 4px 2px;color:#aab3c8;font-size:11px;line-height:1.45}
    @media(max-width:600px){#uchiVersionSwitch{right:10px;top:10px}#uchiVersionSwitch>button{padding:9px 11px;font-size:12px}}
  `;
  document.head.appendChild(style);

  const root = document.createElement("div");
  root.id = "uchiVersionSwitch";
  root.innerHTML = '<button type="button" aria-expanded="false">↔ Версии</button><div id="uchiVersionPanel" aria-label="Переключение версий"><h3>Переключение версий</h3><div class="uchi-version-list"></div><p>Выбери выпуск, чтобы открыть его. Возврат на 1.5.5 Beta доступен из любой версии.</p></div>';
  document.body.appendChild(root);

  const toggle = root.querySelector("button");
  const panel = root.querySelector("#uchiVersionPanel");
  const list = root.querySelector(".uchi-version-list");
  versions.forEach(item => {
    const link = document.createElement("a");
    link.className = "uchi-version-link" + (item.version === current.version ? " current" : "");
    link.href = item.path;
    const strong = document.createElement("strong");
    strong.textContent = item.title;
    if (item.version === current.version) {
      const mark = document.createElement("span");
      mark.className = "uchi-version-current";
      mark.textContent = "СЕЙЧАС";
      strong.appendChild(mark);
    }
    const small = document.createElement("small");
    small.textContent = item.note;
    link.append(strong, small);
    list.appendChild(link);
  });

  toggle.addEventListener("click", () => {
    const opened = panel.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(opened));
  });
  document.addEventListener("click", event => {
    if (!root.contains(event.target)) {
      panel.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    }
  });
})();
