
/* Uchi OS — Minecraft Classic App */

(() => {
  const GAME_URL = "https://classic.minecraft.net/";

  function launchMinecraft() {
    if (typeof UchiDesktop !== "undefined") {
      UchiDesktop.openWindow("minecraft");
    } else {
      document.querySelectorAll(".window").forEach(w => {
        w.style.display = "none";
      });
      document.getElementById("minecraft").style.display = "block";
    }
  }

  window.openMinecraft = launchMinecraft;

  document.addEventListener("DOMContentLoaded", () => {
    const icons = document.querySelector(".icons");
    const startGrid = document.querySelector(".start-grid");

    if (!icons || !startGrid) return;

    const desktopIcon = document.createElement("div");
    desktopIcon.className = "app-icon";
    desktopIcon.innerHTML = "<div>🟩</div>Minecraft";
    desktopIcon.addEventListener("click", launchMinecraft);
    icons.appendChild(desktopIcon);

    const startButton = document.createElement("button");
    startButton.className = "start-app";
    startButton.innerHTML = "<div>🟩</div>Minecraft";
    startButton.addEventListener("click", launchMinecraft);
    startGrid.appendChild(startButton);

    const win = document.createElement("div");
    win.className = "window";
    win.id = "minecraft";

    win.style.width = "min(94%, 1000px)";
    win.style.height = "min(82vh, 760px)";
    win.style.minHeight = "480px";

    win.innerHTML = `
      <div class="window-head">
        🟩 Minecraft Classic
      </div>

      <div class="window-content"
        style="padding:0;height:calc(100% - 55px);display:flex;flex-direction:column">

        <div style="padding:10px;background:#25252d">
          <button id="minecraftNewTab" class="start-app">
            🌐 Открыть в браузере
          </button>
          <span style="font-size:12px;color:#aaa">
            Если игра не загрузилась в окне
          </span>
        </div>

        <iframe
          src="${GAME_URL}"
          title="Minecraft Classic"
          allow="fullscreen; gamepad; pointer-lock"
          style="width:100%;height:100%;border:0;background:#111">
        </iframe>
      </div>
    `;

    document.getElementById("desktop").appendChild(win);

    document.getElementById("minecraftNewTab")
      .addEventListener("click", () => {
        window.open(GAME_URL, "_blank", "noopener");
      });

    console.log("Uchi OS: Minecraft app loaded");
  });
})();
