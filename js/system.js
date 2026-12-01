/* Uchi OS — Core System */

const UchiOS = {
  name: "Uchi OS",
  version: "0.3.0",
  codename: "First Foundation",
  status: "running",

  start() {
    console.log("Uchi OS Core started");
    console.log("Version:", this.version);
  },

  getInfo() {
    return {
      name: this.name,
      version: this.version,
      status: this.status
    };
  }
};

UchiOS.start();
