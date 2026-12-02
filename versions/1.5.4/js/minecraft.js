
/* Uchi OS 0.6 — Minecraft Launcher */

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

    if (icons && !document.getElementById("minecraftDesktopIcon")) {
      const icon = document.createElement("div");
      icon.className = "app-icon";
      icon.id = "minecraftDesktopIcon";
      icon.innerHTML = "<div>🟩</div>Minecraft";
      icon.addEventListener("click", launchMinecraft);
      icons.appendChild(icon);
    }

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
      <div class="window-head">🟩 Minecraft Classic</div>

      <div class="window-content"
        style="padding:0;height:calc(100% - 45px);display:flex;flex-direction:column">

        <div id="minecraftMenu"
          style="flex:1;display:flex;flex-direction:column;
          justify-content:center;align-items:center;text-align:center;
          padding:25px;background:linear-gradient(135deg,#263d29,#18251c)">

          <div style="font-size:75px">🟩</div>
          <h1 style="color:white">MINECRAFT CLASSIC</h1>
          <p style="color:#ddd">Создай собственный мир!</p>

          <button id="minecraftPlay"
            style="padding:15px 40px;border:0;border-radius:12px;
            background:#83c95b;color:#14250d;font-size:19px;
            font-weight:bold;cursor:pointer">
            🎮 ИГРАТЬ
          </button>

          <p style="color:#aaa;font-size:12px">
            Minecraft Classic — браузерная версия
          </p>
        </div>

        <div id="minecraftGame" style="display:none;flex:1;min-height:0;flex-direction:column">
          <div style="display:flex;gap:8px;padding:8px;background:#20232d">
            <button id="minecraftReload">🔄 Перезагрузить</button>
            <button id="minecraftFullscreen">⛶ Полный экран</button>
          </div>

          <iframe id="minecraftGameFrame"
            title="Minecraft Classic"
            allow="fullscreen; gamepad; pointer-lock"
            style="flex:1;width:100%;min-height:0;border:0;background:#111">
          </iframe>
        </div>

      </div>
    `;

    desktop.appendChild(win);

    const menu = win.querySelector("#minecraftMenu");
    const game = win.querySelector("#minecraftGame");
    const frame = win.querySelector("#minecraftGameFrame");

    win.querySelector("#minecraftPlay").addEventListener("click", () => {
      menu.style.display = "none";
      game.style.display = "flex";

      if (!frame.src) frame.src = GAME_URL;
    });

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

    console.log("Uchi OS: Minecraft Launcher ready");
  });
})();
