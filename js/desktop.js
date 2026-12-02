
/* Uchi OS 0.3 — Desktop Window Manager */

const UchiDesktop = {
  initialized: false,
  activeWindow: null,
  zIndex: 100,

  init() {
    if (this.initialized) return;

    document.querySelectorAll(".window").forEach(win => {
      this.prepareWindow(win);
    });

    this.initialized = true;
    console.log("Uchi OS 0.3: Desktop Manager ready");
  },

  prepareWindow(win) {
    if (win.dataset.prepared) return;
    win.dataset.prepared = "true";

    const head = win.querySelector(".window-head");
    if (!head) return;

    const oldClose = head.querySelector(".close");
    if (oldClose) oldClose.remove();

    const controls = document.createElement("div");
    controls.style.cssText =
      "display:flex;gap:6px;align-items:center;margin-left:auto";

    const makeButton = (symbol, title, action) => {
      const btn = document.createElement("button");
      btn.textContent = symbol;
      btn.title = title;
      btn.style.cssText =
        "border:0;border-radius:8px;padding:7px 11px;" +
        "background:#ffffff18;color:white;cursor:pointer";
      btn.addEventListener("click", action);
      controls.appendChild(btn);
    };

    makeButton("—", "Свернуть", () => this.minimize(win));
    makeButton("□", "Развернуть", () => this.maximize(win));
    makeButton("✕", "Закрыть", () => this.close(win));

    head.appendChild(controls);

    head.style.cursor = "grab";
    head.addEventListener("pointerdown", event => {
      if (event.target.closest("button")) return;
      this.startDrag(event, win, head);
    });
  },

  openWindow(id) {
    const win = document.getElementById(id);

    if (!win || !win.classList.contains("window")) {
      console.warn("Uchi OS: окно не найдено:", id);
      return false;
    }

    document.querySelectorAll(".window").forEach(item => {
      item.style.display = "none";
    });

    this.prepareWindow(win);

    win.style.display = "block";
    win.style.zIndex = ++this.zIndex;

    const menu = document.getElementById("startMenu");
    if (menu) menu.style.display = "none";

    this.activeWindow = win;
    return true;
  },

  close(win) {
    win.style.display = "none";
    if (this.activeWindow === win) this.activeWindow = null;
  },

  closeWindows() {
    document.querySelectorAll(".window").forEach(win => {
      win.style.display = "none";
    });
    this.activeWindow = null;
  },

  minimize(win) {
    win.style.display = "none";
  },

  maximize(win) {
    if (win.dataset.maximized === "true") {
      const old = JSON.parse(win.dataset.previousSize);
      Object.assign(win.style, old);
      win.dataset.maximized = "false";
      return;
    }

    win.dataset.previousSize = JSON.stringify({
      top: win.style.top,
      left: win.style.left,
      width: win.style.width,
      height: win.style.height,
      transform: win.style.transform
    });

    Object.assign(win.style, {
      top: "15px",
      left: "15px",
      width: "calc(100% - 30px)",
      height: "calc(100% - 100px)",
      transform: "none"
    });

    win.dataset.maximized = "true";
  },

  startDrag(event, win, head) {
    if (win.dataset.maximized === "true") return;
    if (event.button !== 0) return;

    event.preventDefault();

    const rect = win.getBoundingClientRect();

    win.style.transform = "none";
    win.style.left = rect.left + "px";
    win.style.top = rect.top + "px";
    win.style.zIndex = ++this.zIndex;

    const startX = event.clientX;
    const startY = event.clientY;
    const startLeft = rect.left;
    const startTop = rect.top;

    const move = e => {
      const width = win.offsetWidth;
      const height = win.offsetHeight;
      const margin = 8;
      const nextLeft = startLeft + e.clientX - startX;
      const nextTop = startTop + e.clientY - startY;

      win.style.left = Math.max(
        margin,
        Math.min(nextLeft, window.innerWidth - width - margin)
      ) + "px";

      win.style.top = Math.max(
        margin,
        Math.min(nextTop, window.innerHeight - height - margin)
      ) + "px";
    };

    const stop = () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", stop);
      head.style.cursor = "grab";
    };

    head.style.cursor = "grabbing";
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", stop);
  }
};

document.addEventListener("DOMContentLoaded", () => {
  UchiDesktop.init();
});
