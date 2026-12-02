
// Uchi OS 1.5 — Shell Manager

const UchiShellManager = {
  current: localStorage.getItem("uchi-shell") || "windows",

  shells: {
    windows: "Windows 11",
    chromeos: "ChromeOS",
    macos: "macOS"
  },

  originalLayout: null,

  init() {
    this.saveOriginalLayout();
    this.apply(this.current);

    if (typeof UchiSettings !== "undefined" &&
        typeof UchiSettings.init === "function") {
      const originalInit = UchiSettings.init.bind(UchiSettings);

      UchiSettings.init = () => {
        originalInit();
        this.mount();
      };
    }
  },

  saveOriginalLayout() {
    const taskbar = document.querySelector(".taskbar");
    const desktop = document.querySelector(".desktop");

    if (!taskbar || !desktop || this.originalLayout) return;

    this.originalLayout = {
      taskbar: [...taskbar.childNodes],
      clockParent: desktop.querySelector(".clock")?.parentNode,
      clockNext: desktop.querySelector(".clock")?.nextSibling
    };
  },

  restoreOriginalLayout() {
    const taskbar = document.querySelector(".taskbar");
    const desktop = document.querySelector(".desktop");

    if (!taskbar || !desktop || !this.originalLayout) return;

    taskbar.querySelectorAll(
      ".shelf-left, .shelf-center, .shelf-right"
    ).forEach(zone => {
      while (zone.firstChild) {
        taskbar.insertBefore(zone.firstChild, zone);
      }
      zone.remove();
    });

    taskbar.replaceChildren(...this.originalLayout.taskbar);

    const clock = desktop.querySelector(".clock");
    if (clock && this.originalLayout.clockParent) {
      this.originalLayout.clockParent.insertBefore(
        clock,
        this.originalLayout.clockNext
      );
    }

    delete taskbar.dataset.shelfBuilt;
  },

  buildChromeShelf() {
    const taskbar = document.querySelector(".taskbar");
    const desktop = document.querySelector(".desktop");

    if (!taskbar || !desktop || taskbar.dataset.shelfBuilt) return;

    const start = taskbar.querySelector(".start");
    const buttons = [...taskbar.querySelectorAll(".task:not(.start)")];
    const clock = desktop.querySelector(".clock");

    if (!start || buttons.length < 4 || !clock) return;

    const left = document.createElement("div");
    left.className = "shelf-left";

    const center = document.createElement("div");
    center.className = "shelf-center";

    const right = document.createElement("div");
    right.className = "shelf-right";

    left.appendChild(start);

    buttons.slice(0, 3).forEach(button => {
      center.appendChild(button);
    });

    right.appendChild(clock);
    right.appendChild(buttons[3]);

    taskbar.append(left, center, right);
    taskbar.dataset.shelfBuilt = "true";
  },

  apply(shell) {
    if (!this.shells[shell]) shell = "windows";

    if (this.current === "chromeos" && shell !== "chromeos") {
      this.restoreOriginalLayout();
    }

    this.current = shell;
    document.body.dataset.shell = shell;
    localStorage.setItem("uchi-shell", shell);

    if (shell === "chromeos") {
      this.buildChromeShelf();
    }

    const status = document.getElementById("uchiShellStatus");

    if (status) {
      status.textContent =
        "Активная оболочка: " + this.shells[shell];
    }

    document.querySelectorAll("[data-shell-choice]").forEach(button => {
      button.setAttribute(
        "aria-pressed",
        button.dataset.shellChoice === shell ? "true" : "false"
      );
    });
  },

  mount() {
    const content = document.querySelector(
      "#settings .window-content"
    );

    if (!content || document.getElementById("uchiShellCard")) return;

    content.insertAdjacentHTML("beforeend", `
      <hr>
      <section id="uchiShellCard">
        <h3>🖥️ Оболочка системы</h3>
        <p>Выбери внешний вид рабочего стола Uchi OS.</p>

        <div style="display:flex;flex-wrap:wrap;gap:10px;margin:14px 0">
          <button data-shell-choice="windows">🪟 Windows 11</button>
          <button data-shell-choice="chromeos">🌐 ChromeOS</button>
          <button data-shell-choice="macos">🍎 macOS</button>
        </div>

        <p id="uchiShellStatus"></p>
        <small>Выбор сохраняется автоматически.</small>
      </section>
    `);

    content.querySelectorAll("[data-shell-choice]").forEach(button => {
      button.addEventListener("click", () => {
        this.apply(button.dataset.shellChoice);
      });
    });

    this.apply(this.current);
  }
};

UchiShellManager.init();
