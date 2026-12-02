
/* Uchi OS 0.9 — Update Center */

const UchiUpdateCenter = {
  currentVersion: UchiOS.version,

  init() {
    const originalInit = UchiSettings.init.bind(UchiSettings);

    UchiSettings.init = () => {
      originalInit();
      this.mount();
    };
  },

  mount() {
    const content = document.querySelector(
      "#settings .window-content"
    );

    if (!content || content.querySelector("#uchiUpdateCard")) {
      return;
    }

    content.insertAdjacentHTML("beforeend", `
      <hr style="border:0;border-top:1px solid #ffffff20;margin:24px 0">

      <section id="uchiUpdateCard" style="
        padding:20px;
        border:1px solid #ffffff20;
        border-radius:20px;
        background:linear-gradient(145deg,#ffffff12,#ffffff04);
      ">
        <div style="display:flex;align-items:center;gap:14px">
          <div style="font-size:32px">⬆️</div>
          <div>
            <h3 style="margin:0 0 6px">Обновление системы</h3>
            <small style="color:#aaa6b2">
              Uchi OS ${this.currentVersion}
            </small>
          </div>
        </div>

        <p id="uchiUpdateStatus" style="color:#aaa6b2;line-height:1.5">
          Проведи ползунок вправо, чтобы проверить обновления.
        </p>

        <input id="uchiUpdateSlider"
          type="range" min="0" max="100" value="0"
          aria-label="Провести для проверки обновлений"
          style="width:100%;accent-color:#d0bcff;cursor:grab">

        <div style="
          display:flex;
          justify-content:space-between;
          color:#aaa6b2;
          font-size:12px;
        ">
          <span>Проверить</span>
          <span>Провести →</span>
        </div>

        <div style="
          height:7px;
          border-radius:20px;
          background:#ffffff18;
          overflow:hidden;
          margin-top:15px;
        ">
          <div id="uchiUpdateProgress" style="
            height:100%;
            width:0;
            background:#d0bcff;
            border-radius:20px;
            transition:width .2s;
          "></div>
        </div>

        <div id="uchiUpdateConfirm" style="display:none;margin-top:20px">
          <p style="color:#d0bcff">
            Проведи ещё раз, чтобы подтвердить установку.
          </p>

          <input id="uchiUpdateConfirmSlider"
            type="range" min="0" max="100" value="0"
            aria-label="Подтвердить установку обновления"
            style="width:100%;accent-color:#d0bcff;cursor:grab">

          <div style="
            display:flex;
            justify-content:space-between;
            color:#aaa6b2;
            font-size:12px;
          ">
            <span>Подтвердить</span>
            <span>Установить →</span>
          </div>
        </div>
      </section>
    `);

    const slider = content.querySelector("#uchiUpdateSlider");
    const status = content.querySelector("#uchiUpdateStatus");
    const progress = content.querySelector("#uchiUpdateProgress");
    const confirmBox = content.querySelector("#uchiUpdateConfirm");
    const confirmSlider = content.querySelector("#uchiUpdateConfirmSlider");
    this.checkAvailable(status);

    slider.addEventListener("input", () => {
      progress.style.width = slider.value + "%";

      if (Number(slider.value) >= 95) {
        status.textContent = "Отпусти ползунок для проверки.";
      }
    });

    slider.addEventListener("change", () => {
      if (Number(slider.value) < 95) {
        this.resetSlider(slider, progress);
        status.textContent = "Проведи ползунок до конца.";
        return;
      }

      this.check(status, progress, slider, confirmBox, confirmSlider);
    });

    confirmSlider.addEventListener("input", () => {
      if (Number(confirmSlider.value) >= 95) {
        status.textContent = "Отпусти ползунок для подтверждения.";
      }
    });

    confirmSlider.addEventListener("change", () => {
      if (Number(confirmSlider.value) < 95) {
        confirmSlider.value = 0;
        status.textContent = "Проведи второй ползунок до конца.";
        return;
      }

      confirmSlider.disabled = true;
      status.textContent = "✅ Установка подтверждена. Перезапускаем Uchi OS...";

      setTimeout(() => {
        window.location.reload();
      }, 1200);
    });
  },
async checkAvailable(status) {
  try {
    const response = await fetch("./version.json?check=" + Date.now(), {
      cache: "no-store"
    });

    if (!response.ok) throw new Error("Version check failed");

    const data = await response.json();
    const latestVersion = String(data.version);

    if (this.compareVersions(latestVersion, this.currentVersion) > 0) {
      status.textContent =
        "✨ Доступно обновление " + latestVersion +
        ". Проведи ползунок, чтобы начать проверку и подготовку.";
    } else {
      status.textContent =
        "✅ Установлена последняя версия " + this.currentVersion;
    }
  } catch (error) {
    status.textContent =
      "Не удалось автоматически проверить обновления. Можно проверить вручную.";
  }
},
  resetSlider(slider, progress) {
    slider.value = 0;
    progress.style.width = "0";
  },

  compareVersions(a, b) {
    const first = a.split(".").map(Number);
    const second = b.split(".").map(Number);

    for (let i = 0; i < Math.max(first.length, second.length); i++) {
      const x = first[i] || 0;
      const y = second[i] || 0;

      if (x > y) return 1;
      if (x < y) return -1;
    }

    return 0;
  },

  async check(status, progress, slider, confirmBox, confirmSlider) {
    slider.disabled = true;
    status.textContent = "🔎 Проверяем наличие обновлений...";
    progress.style.width = "15%";

    try {
      const response = await fetch("./version.json?check=" + Date.now(), {
        cache: "no-store"
      });

      if (!response.ok) {
        throw new Error("Version file not found");
      }

      const data = await response.json();
      const latestVersion = String(data.version);

      if (this.compareVersions(latestVersion, this.currentVersion) <= 0) {
        progress.style.width = "100%";
        status.textContent =
          "✅ Установлена последняя версия " + this.currentVersion;

        setTimeout(() => {
          this.resetSlider(slider, progress);
          slider.disabled = false;
        }, 1500);

        return;
      }

      status.textContent = "✨ Найдено обновление " + latestVersion;
      progress.style.width = "20%";

      for (let value = 30; value <= 100; value += 10) {
        await new Promise(resolve => setTimeout(resolve, 180));
        progress.style.width = value + "%";
        status.textContent = "Подготовка обновления — " + value + "%";
      }

      status.textContent =
        "Обновление подготовлено! Проведи второй ползунок для подтверждения.";

      confirmBox.style.display = "block";
      confirmSlider.disabled = false;

    } catch (error) {
      this.resetSlider(slider, progress);
      slider.disabled = false;

      status.textContent =
        "Не удалось проверить обновления. Проверь интернет и попробуй снова.";
    }
  }
};

UchiUpdateCenter.init();
