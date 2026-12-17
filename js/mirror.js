/* КОПИЯ ФАЙЛОВ В ДРУГУЮ ПАПКУ. На вкладке «Файлы» можно выбрать вторую папку (флешка, сетевой диск, облако, другая папка на диске):
   в неё копируется вся «Папка программы…» из блока обновления (html, css, js, расписание и т. д., без _backup).
   Копирование — вместе с кнопкой «Заменить файлы» (после замены) или автоматически (раз в 15 с копируются только изменившиеся файлы).
   Подключается после live.js. */
(function(){
  var MH=null,AUTO=false,busy=false,seen={},lastErr="";
  try{AUTO=localStorage.getItem("mirauto1")==="1"}catch(e){}
  var upd=document.getElementById("updCard");
  if(!upd||document.getElementById("mirB"))return;
  var rowB=function(i){var e=document.getElementById(i);return e&&e.parentNode};
  var rDst=upd&&rowB("updDstB"),rChk=upd&&rowB("updBk"),rGo=upd&&rowB("updGo"),log=upd&&document.getElementById("updLog");
  if(!rDst||!rChk||!rGo||!log)return;/* блок «Обновление файлов программы» не найден */
  var h2=upd.querySelector("h2");if(h2)h2.textContent="Обновление и копия файлов";
  /* папка для копии — третья кнопка выбора папки в этом же блоке */
  var r1=document.createElement("div");r1.className="row";
  r1.innerHTML='<button class="g" id="mirB" type="button">Папка для копии…</button><span class="mu" id="mirN">не выбрана</span>';
  rDst.parentNode.insertBefore(r1,rDst.nextSibling);
  var lb=document.createElement("label");lb.className="mu";
  lb.innerHTML='<input type="checkbox" id="mirA"> автоматически копировать папку программы в папку для копии';
  rChk.appendChild(lb);
  var pre=document.createElement("pre");pre.className="mu";pre.id="mirSt";pre.style.cssText="white-space:pre-wrap;margin:6px 0 0";
  log.parentNode.insertBefore(pre,log.nextSibling);
  var $m=function(i){return document.getElementById(i)};
  $m("mirA").checked=AUTO;
  function st(t){$m("mirSt").textContent=t||""}
  function nm(){$m("mirN").textContent=MH?"«"+MH.name+"»":"не выбрана";var g=$m("updGo");if(g)g.textContent=MH?"Заменить файлы и скопировать":"Заменить файлы"}
  function tm(){return new Date().toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}
  function canRW(h){return h.queryPermission({mode:"readwrite"}).then(function(p){return p==="granted"},function(){return false})}
  /* восстановить выбранную раньше папку */
  hGet(function(h){if(h){MH=h;nm()}},"mir");
  $m("mirB").onclick=async function(){
    if(!window.showDirectoryPicker){st("Браузер не умеет выбирать папку — нужен Chrome или Edge.");return}
    try{
      var h=await showDirectoryPicker({mode:"readwrite",id:"mirror"});
      var P=await getSrc();
      if(P&&P.isSameEntry&&await P.isSameEntry(h)){st("Это сама папка программы. Выбери другую.");return}
      if(P&&P.resolve&&await P.resolve(h)){st("Эта папка лежит внутри папки программы. Выбери другую.");return}
      MH=h;hSet(h,"mir");seen={};nm();st("Папка для копии: «"+h.name+"».")
    }catch(e){if(!e||e.name!=="AbortError")st("Не удалось выбрать папку"+(e&&e.message?": "+e.message:"")+". Системные папки (Рабочий стол, Документы) браузер выбрать не даёт — выбери вложенную.")}
  };
  $m("mirA").onchange=function(){AUTO=this.checked;try{localStorage.setItem("mirauto1",AUTO?"1":"0")}catch(e){}if(AUTO)run(true)};
  /* одна кнопка: «Заменить файлы» заодно копирует папку программы в папку для копии (если она выбрана) */
  $m("updGo").addEventListener("click",function(){
    if(!MH)return;
    rwOk(MH);/* запрос доступа к папке для копии — пока действует нажатие */
    var g=$m("updGo"),t0=Date.now(),started=false;
    /* ждём, пока замена файлов закончится (кнопка снова станет доступной), и копируем уже новые версии */
    var iv=setInterval(function(){
      if(g.disabled)started=true;
      if((started&&!g.disabled)||(!started&&Date.now()-t0>2500)||Date.now()-t0>300000){clearInterval(iv);run(false)}
    },300);
  });
  nm();
  /* копирование папки программы целиком: все файлы и подпапки (html, css, js, расписание, выписки, штат…), кроме _backup и временных файлов */
  /* «Папка программы…» хранится блоком обновления в его собственной базе (updFilesDB, ключ dst) — читаем оттуда */
  function getSrc(){
    return new Promise(function(res){
      try{
        var r=indexedDB.open("updFilesDB",1);
        r.onupgradeneeded=function(){r.result.createObjectStore("h")};
        r.onerror=function(){res(null)};
        r.onsuccess=function(){
          try{var q=r.result.transaction("h").objectStore("h").get("dst");q.onsuccess=function(){try{r.result.close()}catch(e){}res(q.result||null)};q.onerror=function(){res(null)}}
          catch(e){res(null)}
        };
      }catch(e){res(null)}
    });
  }
  async function copyDir(src,dst,path,r){
    for await(var en of src.values()){
      var nmn=en.name;
      if(nmn.charAt(0)==="~"||nmn.charAt(0)==="."&&en.kind==="directory")continue;
      if(en.kind==="file"){
        var f=await en.getFile(),key=path+nmn,sig=f.lastModified+"|"+f.size;
        if(seen[key]===sig){r.skip++;continue}
        try{
          var fh=await dst.getFileHandle(nmn,{create:true}),w=await fh.createWritable();
          await w.write(await f.arrayBuffer());await w.close();seen[key]=sig;r.n++;
        }catch(e){r.err.push(key+(e&&e.message?" ("+e.message+")":""))}
      }else if(en.kind==="directory"&&nmn.toLowerCase()!=="_backup"&&nmn.toLowerCase()!=="node_modules"){
        try{var sub=await dst.getDirectoryHandle(nmn,{create:true});await copyDir(en,sub,path+nmn+"/",r)}
        catch(e){r.err.push(path+nmn+"/"+(e&&e.message?" ("+e.message+")":""))}
      }
    }
  }
  async function run(auto){
    if(busy)return;
    var SRC=await getSrc();/* «Папка программы…» из блока обновления */
    if(!SRC){if(!auto)st("Сначала выбери «Папку программы…».");return}
    if(!MH){if(!auto)st("Сначала выбери папку для копии.");return}
    busy=true;
    try{
      var ok;
      if(auto)ok=(await canRW(MH))&&(await canRW(SRC));
      else ok=(await rwOk(MH))&&(await rwOk(SRC));
      if(!ok){
        var msg="Нет доступа к папке — нажми «Заменить файлы и скопировать», чтобы подтвердить.";
        if(auto){if(lastErr!==msg)st(msg);lastErr=msg}else st("Доступ к папке не подтверждён — ничего не скопировано.");
        return;
      }
      lastErr="";
      if(SRC.isSameEntry&&await SRC.isSameEntry(MH)){st("Папка для копии совпадает с папкой программы. Выбери другую.");return}
      if(SRC.resolve&&await SRC.resolve(MH)){st("Папка для копии лежит внутри папки программы — так копировать нельзя. Выбери другую.");return}
      try{flushSaves()}catch(e){}
      var r={n:0,skip:0,err:[]};
      await copyDir(SRC,MH,"",r);
      if(r.err.length)st("Скопировано файлов: "+r.n+". Не удалось: "+r.err.join("; ")+" ("+tm()+")");
      else if(r.n||!auto)st((r.n?"Скопировано файлов: "+r.n:"Все файлы уже актуальны")+": «"+SRC.name+"» → «"+MH.name+"», "+tm());
    }catch(e){st("Не удалось скопировать"+(e&&e.message?": "+e.message:"")+".")}
    finally{busy=false}
  }
  setInterval(function(){if(AUTO&&!document.hidden)run(true)},15000);
  window.mirrorRun=run;
})();
