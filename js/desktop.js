/* Uchi OS 2.0.1 — Desktop Window Manager */
const UchiDesktop = {
  initialized:false,
  activeWindow:null,
  zIndex:100,
  tabHost:null,
  init(){
    if(this.initialized)return;
    document.querySelectorAll(".window").forEach(win=>this.prepareWindow(win));
    this.createWindowTabs();
    this.initPinnedApps();
    this.bindDesktopAppOptions();
    this.bindTaskbarApps();
    this.bindKeyboardShortcuts();
    this.initialized=true;
    console.log("Uchi OS 2.0.1: Desktop Manager ready");
  },
  isVisible(win){ return !!win && getComputedStyle(win).display !== "none"; },
  createWindowTabs(){
    const taskbar=document.querySelector(".taskbar");
    if(!taskbar||document.getElementById("uchiWindowTabs"))return;
    const host=document.createElement("div");
    host.id="uchiWindowTabs";
    host.style.cssText="display:flex;align-items:center;gap:5px;min-width:0;max-width:42%;overflow-x:auto";
    taskbar.appendChild(host);
    this.tabHost=host;
  },
  prepareWindow(win){
    if(win.dataset.prepared)return;
    win.dataset.prepared="true";
    const head=win.querySelector(".window-head");
    if(!head)return;
    const oldClose=head.querySelector(".close");
    if(oldClose)oldClose.remove();
    const controls=document.createElement("div");
    controls.style.cssText="display:flex;gap:6px;align-items:center;margin-left:auto;flex:0 0 auto";
    const makeButton=(symbol,title,action)=>{
      const btn=document.createElement("button");
      btn.type="button";btn.textContent=symbol;btn.title=title;
      btn.style.cssText="border:0;border-radius:9px;padding:7px 11px;background:#ffffff18;color:inherit;cursor:pointer";
      btn.addEventListener("click",event=>{event.stopPropagation();action();});
      controls.appendChild(btn);
    };
    makeButton("—","Свернуть",()=>this.minimize(win));
    makeButton("□","Развернуть",()=>this.maximize(win));
    makeButton("✕","Закрыть",()=>this.close(win));
    head.appendChild(controls);
    head.style.cursor="grab";
    head.addEventListener("pointerdown",event=>{
      if(event.target.closest("button"))return;
      this.startDrag(event,win,head);
    });
    win.addEventListener("pointerdown",()=>this.focus(win));
  },
  openWindow(id){
    const win=document.getElementById(id);
    if(!win||!win.classList.contains("window")){console.warn("Uchi OS: окно не найдено:",id);return false;}
    this.prepareWindow(win);
    win.style.display="block";
    if(win.dataset.minimized==="true")delete win.dataset.minimized;
    this.focus(win);
    const menu=document.getElementById("startMenu");
    if(menu)menu.style.display="none";
    const panel=document.getElementById("notificationCenter");
    if(panel)panel.style.display="none";
    this.addWindowTab(win);
    return true;
  },
  focus(win){
    if(!win)return;
    this.activeWindow=win;
    win.style.zIndex=++this.zIndex;
    document.querySelectorAll(".window").forEach(item=>item.classList.toggle("uchi-window-active",item===win));
    this.updateWindowTabs();
  },
  addWindowTab(win){
    if(this.getTaskbarAppButton(win.id)){this.updateWindowTabs();return;}
    if(!this.tabHost)this.createWindowTabs();
    if(!this.tabHost)return;
    let button=this.tabHost.querySelector('[data-window-tab="'+win.id+'"]');
    if(!button){
      const title=win.querySelector(".window-head")?.textContent?.trim()||win.id;
      const registered=(typeof UchiApps!=="undefined"&&UchiApps.find(win.id))||(typeof UchiSystemApps!=="undefined"&&UchiSystemApps.definitions.find(app=>app.id===win.id));
      const icon=registered?.icon||win.querySelector(".window-head span")?.textContent?.trim().split(/\s+/)[0]||"🪟";
      button=document.createElement("button");
      button.type="button";button.dataset.windowTab=win.id;button.textContent=icon;
      button.title=title;
      button.setAttribute("aria-label",title);
      button.style.cssText="flex:0 0 42px;width:42px;height:42px;display:grid;place-items:center;border:1px solid #ffffff25;border-radius:12px;padding:0;background:#ffffff12;color:inherit;font-size:21px;cursor:pointer";
      button.addEventListener("click",()=>{
        if(win.style.display==="none")this.openWindow(win.id);
        else if(this.activeWindow===win)this.minimize(win);
        else this.focus(win);
      });
      this.tabHost.appendChild(button);
    }
    this.updateWindowTabs();
  },
  updateWindowTabs(){
    document.querySelectorAll(".taskbar [data-app]").forEach(button=>{
      const win=document.getElementById(button.dataset.app);
      const active=this.isVisible(win)&&win===this.activeWindow;
      const running=this.isVisible(win);
      button.classList.toggle("task-running",running);
      button.classList.toggle("task-active",active);
      button.style.background=active?"#cbb8ff":(running?"#ffffff25":"");
      button.style.color=active?"#28164f":"";
    });
    if(!this.tabHost)return;
    this.tabHost.querySelectorAll("[data-window-tab]").forEach(button=>{
      const win=document.getElementById(button.dataset.windowTab);
      const active=this.isVisible(win)&&win===this.activeWindow;
      button.style.background=active?"#cbb8ff":"#ffffff12";
      button.style.color=active?"#28164f":"inherit";
      button.style.opacity=this.isVisible(win)?"1":".55";
    });
  },
  close(win){
    win.style.display="none";
    this.tabHost?.querySelector('[data-window-tab="'+win.id+'"]')?.remove();
    if(this.activeWindow===win)this.activeWindow=this.findTopWindow();
    this.updateWindowTabs();
  },
  minimize(win){
    win.style.display="none";
    win.dataset.minimized="true";
    if(this.activeWindow===win)this.activeWindow=this.findTopWindow();
    this.updateWindowTabs();
  },
  closeWindows(){
    document.querySelectorAll(".window").forEach(win=>win.style.display="none");
    if(this.tabHost)this.tabHost.replaceChildren();
    this.activeWindow=null;this.updateWindowTabs();
  },
  findTopWindow(){
    return [...document.querySelectorAll(".window")].filter(w=>this.isVisible(w)).sort((a,b)=>(Number(b.style.zIndex)||0)-(Number(a.style.zIndex)||0))[0]||null;
  },
  getAppInfo(id){
    const registered=(typeof UchiApps!=="undefined"&&UchiApps.find(id))||
      (typeof UchiSystemApps!=="undefined"&&UchiSystemApps.definitions?.find(app=>app.id===id));
    const win=document.getElementById(id);
    if(!registered&&!win)return null;
    return {id,name:registered?.name||win?.querySelector(".window-head")?.textContent?.trim()||id,icon:registered?.icon||"🪟"};
  },
  getTaskbarAppButton(id){return document.querySelector('.taskbar [data-app="'+id+'"]');},
  initPinnedApps(){
    const taskbar=document.querySelector(".taskbar");if(!taskbar)return;
    const stored=localStorage.getItem("uchi-pinned-apps");
    let pinned=[];
    try{pinned=stored===null?[...taskbar.querySelectorAll("[data-app]")].map(button=>button.dataset.app):JSON.parse(stored||"[]");}catch(_){}
    taskbar.querySelectorAll("[data-app]").forEach(button=>{if(!pinned.includes(button.dataset.app))button.remove();});
    pinned=[...new Set(pinned)].filter(id=>!!this.getAppInfo(id));
    try{localStorage.setItem("uchi-pinned-apps",JSON.stringify(pinned));}catch(_){}
    pinned.forEach(id=>this.ensureTaskbarApp(id));
  },
  ensureTaskbarApp(id){
    const info=this.getAppInfo(id),taskbar=document.querySelector(".taskbar");if(!info||!taskbar)return null;
    let button=this.getTaskbarAppButton(id);if(button)return button;
    button=document.createElement("button");button.type="button";button.className="task";button.dataset.app=id;
    button.dataset.appName=info.name;button.textContent=info.icon;button.title=info.name;button.setAttribute("aria-label",info.name);
    const notification=taskbar.querySelector('[title="Уведомления"]');taskbar.insertBefore(button,notification||this.tabHost||null);return button;
  },
  bindTaskbarApps(){
    const taskbar=document.querySelector(".taskbar");if(!taskbar||taskbar.dataset.appClicksBound==="true")return;
    taskbar.dataset.appClicksBound="true";
    taskbar.addEventListener("click",event=>{
      const button=event.target.closest("[data-app]");if(!button||!taskbar.contains(button))return;
      event.preventDefault();event.stopPropagation();
      const id=button.dataset.app,win=document.getElementById(id);
      if(win&&this.isVisible(win)){if(this.activeWindow===win)this.minimize(win);else this.focus(win);}
      else if(typeof openApp==="function")openApp(id);
      else if(typeof UchiApps!=="undefined")UchiApps.launch(id);
    });
  },
  pinApp(id){
    if(!this.getAppInfo(id))return false;
    let pinned=[];try{pinned=JSON.parse(localStorage.getItem("uchi-pinned-apps")||"[]");}catch(_){}
    if(!pinned.includes(id))pinned.push(id);
    try{localStorage.setItem("uchi-pinned-apps",JSON.stringify(pinned));}catch(_){}
    this.ensureTaskbarApp(id);
    this.tabHost?.querySelector('[data-window-tab="'+id+'"]')?.remove();
    this.updateWindowTabs();return true;
  },
  unpinApp(id){
    let pinned=[];try{pinned=JSON.parse(localStorage.getItem("uchi-pinned-apps")||"[]");}catch(_){}
    pinned=pinned.filter(item=>item!==id);
    try{localStorage.setItem("uchi-pinned-apps",JSON.stringify(pinned));}catch(_){}
    this.getTaskbarAppButton(id)?.remove();
    const win=document.getElementById(id);
    if(win&&this.isVisible(win))this.addWindowTab(win);
    this.updateWindowTabs();return true;
  },
  bindDesktopAppOptions(){
    const area=document.querySelector(".icons");if(!area||area.dataset.optionsBound==="true")return;
    area.dataset.optionsBound="true";
    area.addEventListener("click",event=>{
      const icon=event.target.closest(".app-icon[data-app]");if(!icon||icon.hasAttribute("onclick"))return;
      const id=icon.dataset.app;
      if(typeof UchiApps!=="undefined"&&UchiApps.find(id))UchiApps.launch(id);
      else if(typeof UchiSystemApps!=="undefined"&&typeof UchiSystemApps.launch==="function")UchiSystemApps.launch(id);
    });
    area.addEventListener("dblclick",event=>{
      const icon=event.target.closest(".app-icon[data-app]");if(!icon)return;
      event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
      this.showAppOptions(icon.dataset.app);
    },true);
  },
  showAppOptions(id){
    const info=this.getAppInfo(id);if(!info)return;
    let modal=document.getElementById("uchiAppOptions");
    if(!modal){
      modal=document.createElement("div");modal.id="uchiAppOptions";
      modal.style.cssText="position:fixed;inset:0;z-index:3000;display:flex;align-items:center;justify-content:center;padding:20px;background:#05061099;backdrop-filter:blur(8px)";
      modal.innerHTML='<section style="width:min(360px,100%);padding:22px;border:1px solid #ffffff30;border-radius:22px;background:#222433;color:#fff;box-shadow:0 20px 70px #0008"><div style="display:flex;align-items:center;gap:12px"><div id="uchiAppOptionsIcon" style="font-size:38px"></div><div><h2 id="uchiAppOptionsName" style="margin:0"></h2><small id="uchiAppOptionsId" style="opacity:.65"></small></div></div><p style="opacity:.8;margin:18px 0 12px">Параметры приложения</p><button id="uchiAppPin" type="button" style="width:100%;padding:12px;border:0;border-radius:12px;background:#cbb8ff;color:#28164f;font-weight:700;cursor:pointer"></button><button id="uchiAppLaunch" type="button" style="width:100%;margin-top:9px;padding:12px;border:1px solid #ffffff30;border-radius:12px;background:#ffffff12;color:#fff;cursor:pointer">Открыть приложение</button><button id="uchiAppOptionsClose" type="button" style="width:100%;margin-top:9px;padding:10px;border:0;border-radius:12px;background:transparent;color:#ddd;cursor:pointer">Закрыть</button></section>';
      document.body.appendChild(modal);
      modal.addEventListener("click",event=>{if(event.target===modal)modal.style.display="none";});
      modal.querySelector("#uchiAppOptionsClose").onclick=()=>modal.style.display="none";
    }
    modal.querySelector("#uchiAppOptionsIcon").textContent=info.icon;
    modal.querySelector("#uchiAppOptionsName").textContent=info.name;
    modal.querySelector("#uchiAppOptionsId").textContent="Uchi OS · "+info.id;
    const pin=modal.querySelector("#uchiAppPin"),isPinned=!!this.getTaskbarAppButton(id);
    pin.textContent=isPinned?"📌 Открепить от панели задач":"📌 Закрепить на панели задач";
    pin.onclick=()=>{if(this.getTaskbarAppButton(id))this.unpinApp(id);else this.pinApp(id);modal.style.display="none";};
    modal.querySelector("#uchiAppLaunch").onclick=()=>{modal.style.display="none";if(typeof openApp==="function")openApp(id);else if(typeof UchiApps!=="undefined")UchiApps.launch(id);};
    modal.style.display="flex";
  },
  maximize(win){
    if(win.dataset.maximized==="true"){
      try{Object.assign(win.style,JSON.parse(win.dataset.previousSize||"{}"));}catch(_){}
      win.dataset.maximized="false";
      return;
    }
    win.dataset.previousSize=JSON.stringify({top:win.style.top,left:win.style.left,width:win.style.width,height:win.style.height,transform:win.style.transform});
    Object.assign(win.style,{top:"15px",left:"15px",width:"calc(100% - 30px)",height:"calc(100% - 100px)",transform:"none"});
    win.dataset.maximized="true";
    this.focus(win);
  },
  startDrag(event,win,head){
    if(win.dataset.maximized==="true"||event.button!==0)return;
    event.preventDefault();
    const rect=win.getBoundingClientRect();
    win.style.transform="none";win.style.left=rect.left+"px";win.style.top=rect.top+"px";
    this.focus(win);
    const startX=event.clientX,startY=event.clientY,startLeft=rect.left,startTop=rect.top;
    const move=e=>{
      const width=win.offsetWidth,height=win.offsetHeight;
      win.style.left=Math.max(0,Math.min(startLeft+e.clientX-startX,innerWidth-width))+"px";
      win.style.top=Math.max(0,Math.min(startTop+e.clientY-startY,innerHeight-height-70))+"px";
    };
    const stop=e=>{
      document.removeEventListener("pointermove",move);
      document.removeEventListener("pointerup",stop);
      head.style.cursor="grab";
      if(e.clientX<18)this.snap(win,"left");
      else if(e.clientX>innerWidth-18)this.snap(win,"right");
      else if(e.clientY<12)this.maximize(win);
    };
    head.style.cursor="grabbing";
    document.addEventListener("pointermove",move);
    document.addEventListener("pointerup",stop);
  },
  snap(win,side){
    win.dataset.previousSize=JSON.stringify({top:win.style.top,left:win.style.left,width:win.style.width,height:win.style.height,transform:win.style.transform});
    Object.assign(win.style,{top:"12px",left:side==="left"?"12px":"50%",width:"calc(50% - 18px)",height:"calc(100% - 100px)",transform:side==="left"?"none":"none"});
    if(side==="right")win.style.left="calc(50% + 6px)";
    win.dataset.maximized="true";win.dataset.snapped=side;
    this.focus(win);
  },
  bindKeyboardShortcuts(){
    document.addEventListener("keydown",event=>{
      const target=event.target;
      if(target&&(target.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(target.tagName)))return;
      if(event.altKey&&event.key==="Tab"){
        event.preventDefault();
        const open=[...document.querySelectorAll(".window")].filter(w=>this.isVisible(w));
        if(!open.length)return;
        const index=open.indexOf(this.activeWindow);
        this.focus(open[(index+1)%open.length]);
      }else if(event.altKey&&event.key==="F4"&&this.activeWindow){
        event.preventDefault();this.close(this.activeWindow);
      }
    });
  }
};
document.addEventListener("DOMContentLoaded",()=>UchiDesktop.init());
