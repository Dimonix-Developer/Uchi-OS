/* Uchi OS 2.0.1 — built-in PC applications */
const UchiSystemApps = {
  definitions:[
    {id:"calculator",name:"Калькулятор",icon:"🧮"},
    {id:"notes",name:"Заметки",icon:"📝"},
    {id:"calendar",name:"Календарь",icon:"📅"},
    {id:"taskManager",name:"Диспетчер задач",icon:"📊"},
    {id:"terminal",name:"Терминал",icon:"⌨️"},
    {id:"paint",name:"Рисование",icon:"🎨"}
  ],
  ready:{},
  init(){
    this.definitions.forEach(app=>{
      if(!UchiApps.installed.some(item=>item.id===app.id))UchiApps.installed.push(app);
      UchiWindow.addIcon(app.id,app.name,app.icon,()=>this.launch(app.id));
      UchiWindow.addStartButton(app.id,app.name,app.icon,()=>this.launch(app.id));
    });
    const original=UchiApps.launch.bind(UchiApps);
    UchiApps.launch=(id)=>{
      if(this.definitions.some(app=>app.id===id))return this.launch(id);
      return original(id);
    };
  },
  launch(id){
    const app=this.definitions.find(item=>item.id===id);
    if(!app)return false;
    const win=UchiWindow.create(id,app.name,app.icon,"850px");
    if(!win)return false;
    if(!this.ready[id]){this.build(id,win);this.ready[id]=true;}
    UchiWindow.open(id);
    if(id==="taskManager")this.renderTasks();
    if(id==="calendar")this.renderCalendar();
    return true;
  },
  build(id,win){
    const body=win.querySelector(".window-content");
    body.style.minHeight="320px";
    if(id==="calculator"){
      body.innerHTML=`<div class="uchi-calc"><div class="uchi-calc-display" id="calcDisplay">0</div><div class="uchi-calc-grid">${["C","⌫","%","÷","7","8","9","×","4","5","6","−","1","2","3","+","±","0",".","="].map(k=>`<button type="button" data-calc="${k}">${k}</button>`).join("")}</div></div>`;
      this.bindCalculator(body);
    }
    if(id==="notes"){
      body.innerHTML=`<div class="uchi-notes"><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><button id="noteNew">＋ Новая заметка</button><button id="noteSave">Сохранить</button><span id="noteStatus" aria-live="polite"></span></div><input id="noteTitle" placeholder="Название заметки" style="width:100%;padding:12px;border-radius:12px;margin-bottom:10px"><textarea id="noteText" placeholder="Начни писать…" style="width:100%;min-height:260px;padding:14px;border-radius:14px;resize:vertical"></textarea></div>`;
      const title=body.querySelector("#noteTitle"),text=body.querySelector("#noteText"),status=body.querySelector("#noteStatus");
      try{const saved=JSON.parse(localStorage.getItem("uchi-notes-v2")||"null");if(saved){title.value=saved.title||"";text.value=saved.text||"";}}catch(_){}
      const save=()=>{localStorage.setItem("uchi-notes-v2",JSON.stringify({title:title.value,text:text.value,updatedAt:Date.now()}));status.textContent="Сохранено";};
      body.querySelector("#noteSave").onclick=save;
      body.querySelector("#noteNew").onclick=()=>{if((title.value||text.value)&&!confirm("Создать новую заметку? Текущий текст будет заменён."))return;title.value="";text.value="";save();};
      text.addEventListener("input",()=>{status.textContent="Есть несохранённые изменения";});
    }
    if(id==="calendar"){
      body.innerHTML=`<div class="uchi-calendar"><div class="uchi-calendar-head"><button id="calPrev">‹</button><h2 id="calTitle"></h2><button id="calNext">›</button><button id="calToday">Сегодня</button></div><div class="uchi-calendar-grid" id="calGrid"></div></div>`;
      this.calendarDate=new Date();
      body.querySelector("#calPrev").onclick=()=>{this.calendarDate.setMonth(this.calendarDate.getMonth()-1);this.renderCalendar();};
      body.querySelector("#calNext").onclick=()=>{this.calendarDate.setMonth(this.calendarDate.getMonth()+1);this.renderCalendar();};
      body.querySelector("#calToday").onclick=()=>{this.calendarDate=new Date();this.renderCalendar();};
      this.renderCalendar();
    }
    if(id==="taskManager"){
      body.innerHTML=`<div class="uchi-task-manager"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h3>Запущенные приложения</h3><button id="taskRefresh">↻ Обновить</button></div><p id="taskSummary"></p><div id="taskRows"></div><small>Диспетчер показывает окна, открытые внутри Uchi OS.</small></div>`;
      body.querySelector("#taskRefresh").onclick=()=>this.renderTasks();
    }
    if(id==="terminal"){
      body.innerHTML=`<div class="uchi-terminal"><div id="terminalOutput" class="uchi-terminal-output">Uchi OS Terminal 2.0.1<br>Введите <b>help</b>, чтобы увидеть команды.</div><form id="terminalForm"><span>uchi@desktop:~$</span><input id="terminalInput" autocomplete="off" spellcheck="false" aria-label="Команда"><button>Выполнить</button></form></div>`;
      const form=body.querySelector("#terminalForm"),input=body.querySelector("#terminalInput"),output=body.querySelector("#terminalOutput");
      form.onsubmit=e=>{e.preventDefault();const cmd=input.value.trim();if(!cmd)return;const result=this.runCommand(cmd);output.insertAdjacentHTML("beforeend",`<div><span class="term-prompt">uchi@desktop:~$</span> ${this.escape(cmd)}</div><div class="term-result">${result}</div>`);input.value="";output.scrollTop=output.scrollHeight;};
    }
    if(id==="paint"){
      body.innerHTML=`<div class="uchi-paint"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><label>Цвет <input id="paintColor" type="color" value="#7c68d8"></label><label>Размер <input id="paintSize" type="range" min="1" max="30" value="5"></label><button id="paintClear">Очистить</button></div><canvas id="paintCanvas" width="900" height="500" style="display:block;width:100%;height:auto;max-height:55vh;border-radius:12px;background:white;touch-action:none;cursor:crosshair"></canvas></div>`;
      this.bindPaint(body);
    }
    this.addAppStyles();
  },
  addAppStyles(){
    if(document.getElementById("uchiSystemAppsStyles"))return;
    const style=document.createElement("style");style.id="uchiSystemAppsStyles";
    style.textContent=`
      .uchi-calc{max-width:380px;margin:auto}.uchi-calc-display{padding:22px 15px;text-align:right;font-size:38px;min-height:85px;overflow:hidden;background:#ffffff10;border-radius:16px;margin-bottom:10px;font-variant-numeric:tabular-nums}
      .uchi-calc-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.uchi-calc-grid button{min-height:58px;border:0;border-radius:14px;background:#ffffff14;color:inherit;font-size:20px;cursor:pointer}.uchi-calc-grid button[data-calc="="]{background:#cbb8ff;color:#241744}.uchi-calc-grid button:hover{filter:brightness(1.18)}
      .uchi-notes input,.uchi-notes textarea,.uchi-terminal input{border:1px solid #ffffff25;background:#ffffff0d;color:inherit}
      .uchi-calendar-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.uchi-calendar-head h2{flex:1;text-align:center}.uchi-calendar-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}.uchi-calendar-grid>div{min-height:54px;padding:8px 4px;border-radius:10px;background:#ffffff0d;text-align:center}.uchi-calendar-grid .cal-name{min-height:auto;background:transparent;color:var(--muted,#aaa)}.uchi-calendar-grid .cal-today{background:#cbb8ff;color:#241744;font-weight:bold}
      .uchi-terminal{background:#101116;color:#b9f5c5;border-radius:14px;padding:14px;font-family:monospace}.uchi-terminal-output{height:260px;overflow:auto;line-height:1.6;overflow-wrap:anywhere}.uchi-terminal form{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:12px}.uchi-terminal input{flex:1;min-width:120px;padding:9px;font-family:monospace}.term-prompt{color:#cbb8ff}.term-result{color:#e1e1e8;margin:3px 0 10px;white-space:pre-wrap}
      .uchi-task-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px;margin:8px 0;border-radius:12px;background:#ffffff0e}.uchi-task-row button,.uchi-calendar button,.uchi-notes button,.uchi-task-manager button,.uchi-paint button{border:0;border-radius:10px;padding:9px 12px;background:#cbb8ff;color:#241744;cursor:pointer}
      @media(max-width:600px){.uchi-calendar-grid{gap:3px}.uchi-calendar-grid>div{min-height:42px;padding:5px 2px;font-size:12px}}
    `;
    document.head.appendChild(style);
  },
  bindCalculator(body){
    let current="0",stored=null,operator=null,replace=false;
    const display=body.querySelector("#calcDisplay");
    const render=()=>display.textContent=current.length>14?Number(current).toPrecision(9):current;
    const calculate=()=>{
      if(stored===null||!operator)return;
      const a=Number(stored),b=Number(current);let value=b;
      if(operator==="+")value=a+b;else if(operator==="−")value=a-b;else if(operator==="×")value=a*b;else if(operator==="÷")value=b===0?"Ошибка":a/b;
      current=String(value);stored=null;operator=null;replace=true;
    };
    body.querySelector(".uchi-calc-grid").addEventListener("click",e=>{
      const key=e.target.closest("[data-calc]")?.dataset.calc;if(!key)return;
      if(key==="C"){current="0";stored=null;operator=null;replace=false;}
      else if(key==="⌫"){current=current.length>1?current.slice(0,-1):"0";}
      else if(key==="%"){current=String(Number(current)/100);}
      else if(key==="±"){current=String(-Number(current));}
      else if(["+","−","×","÷"].includes(key)){if(stored!==null)calculate();stored=current;operator=key;replace=true;}
      else if(key==="="){calculate();}
      else if(key==="."){if(replace){current="0.";replace=false;}else if(!current.includes("."))current+=".";}
      else if(/^[0-9]$/.test(key)){if(replace||current==="0"){current=key;replace=false;}else if(current.length<16)current+=key;}
      render();
    });
  },
  renderCalendar(){
    const grid=document.getElementById("calGrid"),title=document.getElementById("calTitle");if(!grid||!title)return;
    const date=this.calendarDate||new Date(),year=date.getFullYear(),month=date.getMonth();
    title.textContent=date.toLocaleDateString("ru-RU",{month:"long",year:"numeric"});
    const names=["Пн","Вт","Ср","Чт","Пт","Сб","Вс"];
    const first=(new Date(year,month,1).getDay()+6)%7,days=new Date(year,month+1,0).getDate(),today=new Date();
    grid.innerHTML=names.map(n=>`<div class="cal-name">${n}</div>`).join("")+
      Array.from({length:first},()=>"<div></div>").join("")+
      Array.from({length:days},(_,i)=>{const day=i+1,isToday=year===today.getFullYear()&&month===today.getMonth()&&day===today.getDate();return `<div class="${isToday?"cal-today":""}">${day}</div>`;}).join("");
  },
  renderTasks(){
    const rows=document.getElementById("taskRows"),summary=document.getElementById("taskSummary");if(!rows)return;
    const open=[...document.querySelectorAll(".window")].filter(w=>getComputedStyle(w).display!=="none");
    summary.textContent="Открыто окон: "+open.length;
    rows.innerHTML=open.length?open.map(win=>{const title=win.querySelector(".window-head")?.childNodes[0]?.textContent?.trim()||win.id;return `<div class="uchi-task-row"><span>${this.escape(title)}</span><div><button data-focus="${this.escape(win.id)}">Перейти</button> <button data-close="${this.escape(win.id)}">Закрыть</button></div></div>`;}).join(""):"<p>Нет открытых окон.</p>";
    rows.querySelectorAll("[data-focus]").forEach(b=>b.onclick=()=>UchiDesktop.openWindow(b.dataset.focus));
    rows.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>UchiDesktop.close(document.getElementById(b.dataset.close)));
  },
  runCommand(command){
    const parts=command.toLowerCase().split(/\s+/),cmd=parts[0];
    if(cmd==="help")return "help — список команд<br>clear — очистить экран<br>date — текущая дата<br>time — текущее время<br>version — версия Uchi OS<br>apps — список приложений<br>echo текст — вывести текст";
    if(cmd==="clear"){document.getElementById("terminalOutput").innerHTML="";return "";}
    if(cmd==="date")return new Date().toLocaleDateString("ru-RU");
    if(cmd==="time")return new Date().toLocaleTimeString("ru-RU");
    if(cmd==="version")return "Uchi OS "+UchiOS.versionLabel;
    if(cmd==="apps")return this.definitions.map(a=>a.name).join("<br>");
    if(cmd==="echo")return this.escape(command.slice(5));
    return "Команда не найдена. Введи help.";
  },
  bindPaint(body){
    const canvas=body.querySelector("#paintCanvas"),ctx=canvas.getContext("2d");
    let drawing=false;
    const point=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};};
    canvas.addEventListener("pointerdown",e=>{drawing=true;canvas.setPointerCapture(e.pointerId);const p=point(e);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.strokeStyle=body.querySelector("#paintColor").value;ctx.lineWidth=Number(body.querySelector("#paintSize").value);ctx.lineCap="round";ctx.lineJoin="round";ctx.lineTo(p.x+.1,p.y+.1);ctx.stroke();});
    canvas.addEventListener("pointermove",e=>{if(!drawing)return;const p=point(e);ctx.strokeStyle=body.querySelector("#paintColor").value;ctx.lineWidth=Number(body.querySelector("#paintSize").value);ctx.lineCap="round";ctx.lineJoin="round";ctx.lineTo(p.x,p.y);ctx.stroke();});
    const stop=()=>{drawing=false;ctx.beginPath();};canvas.addEventListener("pointerup",stop);canvas.addEventListener("pointercancel",stop);
    body.querySelector("#paintClear").onclick=()=>{if(confirm("Очистить холст?"))ctx.clearRect(0,0,canvas.width,canvas.height);};
  },
  escape(value){return String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
};
document.addEventListener("DOMContentLoaded",()=>UchiSystemApps.init());
