
/* Uchi OS — Minecraft Classic Launcher */

(() => {
  const GAME_URL = "https://classic.minecraft.net/";

  function launchMinecraft() {
    if (typeof UchiDesktop !== "undefined") {
      UchiDesktop.openWindow("minecraft");
    }
  }

  window.openMinecraft = launchMinecraft;

  document.addEventListener("DOMContentLoaded", () => {
    const icons = document.querySelector(".icons");
    const startGrid = document.querySelector(".start-grid");
    const desktop = document.getElementById("desktop");

    if (!desktop) return;

    // Иконка рабочего стола
    if (icons && !document.getElementById("minecraftDesktopIcon")) {
      const icon = document.createElement("div");
      icon.className = "app-icon";
      icon.id = "minecraftDesktopIcon";
      icon.innerHTML = "<div>🟩</div>Minecraft";
      icon.addEventListener("click", launchMinecraft);
      icons.appendChild(icon);
    }

    // Кнопка в меню Пуск
    if (startGrid && !document.getElementById("minecraftStartButton")) {
      const button = document.createElement("button");
      button.className = "start-app";
      button.id = "minecraftStartButton";
      button.textContent = "🟩 Minecraft";
      button.addEventListener("click", launchMinecraft);
      startGrid.appendChild(button);
    }

    // Окно приложения
    if (document.getElementById("minecraft")) return;

    const win = document.createElement("div");
    win.className = "window";
    win.id = "minecraft";

    win.style.width = "min(500px, 90%)";
    win.style.height = "auto";

    win.innerHTML = `
      <div class="window-head">
        🟩 Minecraft Classic
      </div>

      <div class="window-content" style="padding:24px;text-align:center">
        <div style="font-size:65px">🟩</div>

        <h2>Minecraft Classic</h2>

        <p>Построй свой мир прямо в браузере!</p>

        <p style="opacity:.7;font-size:13px">
          Игра откроется в отдельной вкладке.
        </p>

        <button id="minecraftPlay"
          style="
            padding:14px 25px;
            border:0;
            border-radius:14px;
            background:#d0bcff;
            color:#381e72;
            font-weight:bold;
            cursor:pointer;
            font-size:16px;
          ">
          🎮 ИГРАТЬ
        </button>
      </div>
    `;

    desktop.appendChild(win);

    document.getElementById("minecraftPlay")
      .addEventListener("click", () => {
        window.open(GAME_URL, "_blank", "noopener");
      });

    console.log("Uchi OS: Minecraft Launcher ready");
  });
})();
