/* ПЕРЕТАСКИВАНИЕ ПАР СВОИМ МЕХАНИЗМОМ. Встроенный drag-and-drop браузера (Chrome / Edge) на время перетаскивания забирает управление у окна:
   колёсико мыши не прокручивает страницу. Поэтому пара тянется не браузерным drag-and-drop, а мышью (mousedown → mousemove → mouseup),
   а для остального кода программы (расписание групп, расписание преподавателя, вкладка преподавателей) посылаются те же события
   dragstart / dragover / dragleave / drop / dragend — их обработчики и автопрокрутка (autoscroll.js) работают без изменений.
   Во время перетаскивания страница прокручивается колёсиком мыши; после прокрутки клетка под курсором подсвечивается заново.
   Esc — отменить. Если браузер не умеет создавать такие события, остаётся обычное перетаскивание.
   Подключается после autoscroll.js. */
(function(){
  if(!window.DragEvent||!window.DataTransfer)return;
  try{new DragEvent("dragover",{dataTransfer:new DataTransfer()})}catch(e){return}
  var TH=5,st=null,on=false,ghost=null,dt=null,cont=null,src=null,tgt=null,mx=0,my=0,just=false;
  var css=document.createElement("style");
  css.textContent='body.pdrag,body.pdrag *{cursor:grabbing!important;user-select:none!important;-webkit-user-select:none!important}'
    +'body.pdrag.pno,body.pdrag.pno *{cursor:not-allowed!important}'
    +'.pghost{position:fixed;z-index:10001;pointer-events:none;margin:0;padding:4px 8px;background:#fff;color:#000;border:1px solid #4f46e5;border-radius:6px;'
    +'box-shadow:0 6px 18px rgba(0,0,0,.3);opacity:.85;font:12px/1.25 "Times New Roman",Times,serif;text-align:center;overflow:hidden;max-height:120px;box-sizing:border-box}'
    +'.pghost .rm{display:none}.pghost i{display:block}';
  document.head.appendChild(css);
  document.documentElement.setAttribute("data-dragmove","1");/* признак того, что файл загружен */
  function ev(type,target,rel){
    var e=new DragEvent(type,{bubbles:true,cancelable:true,composed:true,view:window,clientX:mx,clientY:my,
      screenX:mx+(window.screenX||0),screenY:my+(window.screenY||0),dataTransfer:dt,relatedTarget:rel||null});
    target.dispatchEvent(e);return e;
  }
  function under(){return document.elementFromPoint(Math.round(mx),Math.round(my))}
  /* клетка под курсором: сообщаем обработчикам таблицы (подсветка клетки) и автопрокрутке положение курсора */
  function over(){
    if(!on)return;
    var t=under();
    if(t!==tgt){if(tgt&&tgt.isConnected)ev("dragleave",tgt,t);tgt=t}
    ev("dragover",t||document.documentElement);
    var ok=!!(t&&t.closest&&t.closest("td.dov"));
    document.body.classList.toggle("pno",!ok);
  }
  function begin(){
    dt=new DataTransfer();src=st.c;cont=src.closest("#tb,#txw")||document.body;
    ev("dragstart",src);/* обработчики таблицы запоминают, какую пару тянут */
    on=true;
    ghost=src.cloneNode(true);ghost.removeAttribute("draggable");ghost.className="pghost";
    ghost.style.width=Math.min(src.offsetWidth||200,320)+"px";
    document.body.appendChild(ghost);
    document.body.classList.add("pdrag");
  }
  function reset(){
    if(ghost&&ghost.parentNode)ghost.parentNode.removeChild(ghost);
    ghost=null;document.body.classList.remove("pdrag","pno");
    st=null;on=false;dt=null;tgt=null;src=null;cont=null;
  }
  function finish(drop){
    if(!on){reset();return}
    var t=drop?under():null,s=src,c=cont;
    try{if(t)ev("drop",t)}catch(e){if(window.console)console.error(e)}
    /* после переноса таблица перерисована — исходной клетки уже может не быть: тогда dragend идёт на саму таблицу */
    try{ev("dragend",(s&&s.isConnected)?s:c)}catch(e){if(window.console)console.error(e)}
    reset();
    just=true;setTimeout(function(){just=false},80);/* клик после отпускания кнопки не нужен */
  }
  document.addEventListener("mousedown",function(e){
    if(e.button!==0||st)return;
    var t=e.target;if(!t||!t.closest||t.closest(".rm"))return;
    var c=t.closest('.c[draggable="true"]');if(!c)return;
    e.preventDefault();/* иначе браузер начнёт свой drag-and-drop, при котором колёсико не работает */
    var a=document.activeElement;if(a&&a!==document.body&&a.blur){try{a.blur()}catch(x){}}
    var r=c.getBoundingClientRect();
    st={c:c,x:e.clientX,y:e.clientY,ox:Math.min(e.clientX-r.left,300),oy:Math.min(e.clientY-r.top,60)};
  },true);
  document.addEventListener("mousemove",function(e){
    if(!st)return;
    if(e.buttons===0){finish(false);return}/* кнопку отпустили где-то, где mouseup не дошёл */
    mx=e.clientX;my=e.clientY;
    if(!on){if(Math.abs(mx-st.x)<TH&&Math.abs(my-st.y)<TH)return;begin()}
    if(ghost){ghost.style.left=(mx-st.ox)+"px";ghost.style.top=(my-st.oy)+"px"}
    over();e.preventDefault();
  },true);
  document.addEventListener("mouseup",function(e){
    if(!st)return;
    if(on){mx=e.clientX;my=e.clientY;e.preventDefault();finish(true)}else reset();
  },true);
  document.addEventListener("click",function(e){if(just){just=false;e.stopPropagation();e.preventDefault()}},true);
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&st){if(on)e.stopPropagation();finish(false)}},true);
  window.addEventListener("blur",function(){if(st)finish(false)});
  /* прокрутка (колёсико, автопрокрутка, полоса прокрутки): под курсором другая клетка — подсветить заново */
  window.addEventListener("scroll",function(){if(on)over()},true);
})();
