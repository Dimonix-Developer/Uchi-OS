
/* Uchi OS 0.6 — Minecraft Embedded */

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

    // Кнопка меню Пуск
    if (startGrid && !document.getElementById("minecraftStartButton")) {
      const button = document.createElement("button");
      button.className = "start-app";
      button.id = "minecraftStartButton";
      button.textContent = "🟩 Minecraft";
      button.addEventListener("click", launchMinecraft);
      startGrid.appendChild(button);
    }

    if (document.getElementById("minecraft")) return;

    const win = document.createElement("div");
    win.className = "window";
    win.id = "minecraft";

    win.style.width = "min(1000px, 94%)";
    win.style.height = "min(750px, 85vh)";
    win.style.minHeight = "450px";

    win.innerHTML = `
      <div class="window-head">
        🟩 Minecraft Classic
      </div>

      <div class="window-content"
        style="padding:0;height:calc(100% - 45px);display:flex;flex-direction:column">

        <div style="
          display:flex;
          gap:8px;
          padding:9px;
          background:#20232d;
          flex-wrap:wrap;
        ">
          <button id="minecraftReload">🔄 Перезагрузить</button>
          <button id="minecraftFullscreen">⛶ Полный экран</button>
          <style>
            #minecraft button {
              border:0;
              border-radius:9px;
              padding:9px 13px;
              background:#d0bcff;
              color:#381e72;
              cursor:pointer;
              font-weight:bold;
            }
          </style>
        </div>

        <iframe
          id="minecraftGameFrame"
          src="${GAME_URL}"
          title="Minecraft Classic"
          allow="fullscreen; gamepad; pointer-lock"
          style="
            flex:1;
            width:100%;
            min-height:0;
            border:0;
            background:#111;
          ">
        </iframe>
      </div>
    `;

    desktop.appendChild(win);

    const frame = win.querySelector("#minecraftGameFrame");

    win.querySelector("#minecraftReload").addEventListener("click", () => {
      frame.src = GAME_URL;
    });

    win.querySelector("#minecraftFullscreen").addEventListener("click", () => {
      if (frame.requestFullscreen) {
        frame.requestFullscreen().catch(() => {
          alert("Полный экран сейчас недоступен.");
        });
      }
    });

    console.log("Uchi OS 0.6: Minecraft loaded");
  });
})();
