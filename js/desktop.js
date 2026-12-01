
/* Uchi OS — Desktop Manager */

const UchiDesktop = {
  initialized: false,

  init() {
    if (this.initialized) return;

    console.log("Uchi OS Desktop initialized");
    this.initialized = true;
  },

  openWindow(id) {
    const element = document.getElementById(id);

    if (!element || !element.classList.contains("window")) {
      console.warn("Uchi OS: окно не найдено:", id);
      return false;
    }

    this.closeWindows();

    element.style.display = "block";

    const menu = document.getElementById("startMenu");
    if (menu) menu.style.display = "none";

    return true;
  },

  closeWindows() {
    document.querySelectorAll(".window").forEach(element => {
      element.style.display = "none";
    });
  }
};

document.addEventListener("DOMContentLoaded", () => {
  UchiDesktop.init();
});
