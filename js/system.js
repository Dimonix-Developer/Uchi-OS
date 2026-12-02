/* Uchi OS 1.5.3 — Core System */

const UchiOS = {
  name: "Uchi OS",
  version: "1.5.3",
  codename: "Unified Shell",
  status: "running",

  start() {
    console.log("Uchi OS Core started");
    console.log("Version:", this.version);
    this.updateVersionLabels();
  },

  updateVersionLabels() {
    const update = () => {
      const boot = document.querySelector(".boot-version");
      const system = document.getElementById("systemVersion");
      const about = document.getElementById("aboutSystemVersion");

      if (boot) boot.textContent = this.name + " • Version " + this.version;
      if (system) system.textContent = this.version;
      if (about) about.textContent = this.version;
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", update, { once: true });
    } else {
      update();
    }
  },

  getInfo() {
    return {
      name: this.name,
      version: this.version,
      codename: this.codename,
      status: this.status
    };
  }
};

UchiOS.start();
