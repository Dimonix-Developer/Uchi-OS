/* Uchi OS 1.5.3 — Chatly App */

const UchiChatly = {
  url: "https://dimonix-developer.github.io/Chatly---call-your-friends-and-chat/",

  init() {
    const win = UchiWindow.create(
      "chatly",
      "Chatly",
      "💬",
      "1600px"
    );

    if (!win) return;

    win.style.width = "96vw";
    win.style.height = "90vh";
    win.style.left = "50%";
win.style.top = "50%";
win.style.transform = "translate(-50%, -50%)";

    const content = win.querySelector(".window-content");

    if (!content || content.dataset.loaded === "true") return;

    content.dataset.loaded = "true";

    content.style.padding = "0";
    content.style.height = "calc(90vh - 45px)";
    content.style.overflow = "hidden";

    content.innerHTML = `
      <div style="
        display:flex;
        flex-direction:column;
        height:100%;
        width:100%;
        background:#101522;
        color:white;
      ">
        <div style="
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:10px;
          padding:10px;
          background:#1a2233;
          flex-wrap:wrap;
        ">
          <strong>💬 Chatly Messenger</strong>

          <button id="chatlyExternalOpen" style="
            padding:9px 14px;
            border:0;
            border-radius:9px;
            background:#7588ff;
            color:white;
            font-weight:bold;
            cursor:pointer;
          ">
            Открыть в браузере ↗
          </button>
        </div>

        <iframe
          src="${this.url}"
          title="Chatly Messenger"
          allow="camera; microphone; fullscreen"
          style="
            width:100%;
            flex:1;
            min-height:0;
            border:0;
            background:white;
          "
        ></iframe>
      </div>
    `;

    content.querySelector("#chatlyExternalOpen")
      .addEventListener("click", () => {
        window.open(this.url, "_blank", "noopener,noreferrer");
      });

    UchiWindow.addIcon(
      "chatly",
      "Chatly",
      "💬",
      () => UchiApps.launch("chatly")
    );

    UchiWindow.addStartButton(
      "chatly",
      "Chatly",
      "💬",
      () => UchiApps.launch("chatly")
    );
  }
};
