/* Uchi OS 2.0.3 — sign-in/startup update notice */
(() => {
  const MANIFEST = "/Uchi-OS/version.json";
  const CURRENT = String(typeof UchiOS !== "undefined" ? UchiOS.version : (document.getElementById("systemVersion")?.textContent || "0.0.0"));
  const compare = (a,b) => {
    const x=String(a).split(".").map(Number), y=String(b).split(".").map(Number);
    for(let i=0;i<Math.max(x.length,y.length);i++){const p=x[i]||0,q=y[i]||0;if(p>q)return 1;if(p<q)return -1;}
    return 0;
  };
  function show(data) {
    if(document.getElementById("uchiStartupUpdate"))return;
    const overlay=document.createElement("div");
    overlay.id="uchiStartupUpdate";
    overlay.style.cssText="position:fixed;inset:0;z-index:2500;display:flex;align-items:center;justify-content:center;padding:20px;background:#080912b8;backdrop-filter:blur(12px)";
    overlay.innerHTML=`
      <section role="dialog" aria-modal="true" aria-labelledby="uchiStartupTitle" style="width:min(440px,100%);padding:26px;border:1px solid #ffffff30;border-radius:26px;background:#20212df5;color:#f5f2ff;box-shadow:0 25px 90px #0009;font-family:Arial,sans-serif">
        <div style="font-size:36px">🚀</div><h2 id="uchiStartupTitle" style="margin:12px 0 8px">Доступно обновление 2.0.3 Beta</h2>
        <p style="color:#c6c1d2;line-height:1.55">Для Uchi OS доступна тестовая Beta-версия. Возможны ошибки и нестабильная работа. Обновляйся только если хочешь участвовать в тестировании.</p>
        <div style="padding:12px;border-radius:14px;background:#ffffff0d;color:#d7d0e7;font-size:13px;line-height:1.5">${String(data.notes||"Новый выпуск Uchi OS.").replace(/[<>]/g,"")}</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:20px">
          <button id="uchiStartupInstall" style="flex:1;padding:13px;border:0;border-radius:13px;background:#cbb8ff;color:#241744;font-weight:bold;cursor:pointer">Установить Beta</button>
          <button id="uchiStartupLater" style="padding:13px 16px;border:1px solid #ffffff25;border-radius:13px;background:#ffffff12;color:white;cursor:pointer">Позже</button>
        </div>
      </section>`;
    document.body.appendChild(overlay);
    overlay.querySelector("#uchiStartupInstall").addEventListener("click",()=>{const url=new URL("/Uchi-OS/",location.origin);url.searchParams.set("uchi-refresh",Date.now());url.searchParams.set("v",data.version);location.assign(url.toString());});
    overlay.querySelector("#uchiStartupLater").addEventListener("click",()=>overlay.remove());
  }
  window.addEventListener("load",()=>{
    setTimeout(async()=>{
      try{
        const response=await fetch(MANIFEST+"?startup="+Date.now(),{cache:"no-store"});
        if(!response.ok)return;
        const data=await response.json();
        if(data.version&&compare(data.version,CURRENT)>0)show(data);
      }catch(error){console.info("Uchi OS: startup update check skipped",error);}
    },2800);
  },{once:true});
})();
