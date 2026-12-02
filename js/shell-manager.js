
// Uchi OS 1.5 — Shell Manager

const UchiShellManager = {
  current: localStorage.getItem("uchi-shell") || "windows",

  shells: {
    windows: "Windows 11",
    chromeos: "ChromeOS",
    macos: "macOS"
  },

  init() {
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

  apply(shell) {
    if (!this.shells[shell]) {
      shell = "windows";
    }

    this.current = shell;
    document.body.dataset.shell = shell;
    localStorage.setItem("uchi-shell", shell);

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

    if (!content || document.getElementById("uchiShellCard")) {
      return;
    }

    content.insertAdjacentHTML("beforeend", `
      <hr>

      <section id="uchiShellCard">
        <h3>🖥️ Оболочка системы</h3>
        <p>Выбери внешний вид рабочего стола Uchi OS.</p>

        <div style="
          display:flex;
          flex-wrap:wrap;
          gap:10px;
          margin:14px 0;
        ">
          <button data-shell-choice="windows">
            🪟 Windows 11
          </button>

          <button data-shell-choice="chromeos">
            🌐 ChromeOS
          </button>

          <button data-shell-choice="macos">
            🍎 macOS
          </button>
        </div>

        <p id="uchiShellStatus"></p>

        <small>
          Выбор сохраняется автоматически.
        </small>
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
