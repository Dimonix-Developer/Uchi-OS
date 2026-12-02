/* Uchi OS 2.0.1 — Core System */
const UchiOS = {
  name: "Uchi OS",
  version: "2.0.1",
  versionLabel: "2.0.1 Beta",
  channel: "beta",
  codename: "Next Horizon",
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
      if (boot) boot.textContent = this.name + " • Version " + this.versionLabel;
      if (system) system.textContent = this.versionLabel;
      if (about) about.textContent = this.versionLabel;
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", update, { once: true });
    else update();
  },
  getInfo() {
    return { name:this.name, version:this.version, versionLabel:this.versionLabel, channel:this.channel, codename:this.codename, status:this.status };
  }
};
UchiOS.start();
