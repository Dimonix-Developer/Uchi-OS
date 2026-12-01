/* Uchi OS — Desktop Manager */

const UchiDesktop = {
  initialized: false,

  init() {
    if (this.initialized) return;

    console.log("Uchi OS Desktop initialized");
    this.initialized = true;
  },

  openWindow(id) {
    const windowElement = document.getElementById(id);

    if (!windowElement) {
      console.warn("Application not found:", id);
      return;
    }

    windowElement.style.display = "block";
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
