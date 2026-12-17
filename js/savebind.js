/* СОХРАНЕНИЕ В ПОДКЛЮЧЁННЫЕ ФАЙЛЫ. Кнопки «Сохранить» (расписание, «Добавить новое», группы, предметы, справочник) больше не открывают
   системное окно «Сохранить как»: данные записываются в файлы, подключённые на вкладке «Файлы» (папка «расписание»: raspisanie2.xlsx,
   prepodavateli.xlsx, gruppy.xlsx, predmety.xlsx). Если папка не подключена или нет доступа — вопрос задаётся окном на самом сайте.
   Системное окно остаётся только у браузеров без доступа к папкам (там работает прежнее скачивание). Подключается после saveall.js. */
(function(){
  var K={
    sched:{t:"Расписание групп",h:function(){return FH},b:async function(){var x=await buildXlsx();return x&&x.buf?x.buf:null}},
    ref:{t:"Справочник преподавателей",h:function(){return RH},b:async function(){return refXlsx()}},
    gr:{t:"Группы",h:function(){return GH},b:async function(){return gXlsx()}},
    subj:{t:"Предметы",h:function(){return PH},b:async function(){return pXlsx()}}
  };
  /* возвращает false, если сохранять через папку нельзя (браузер без доступа к папкам) — тогда работает прежний обработчик кнопки */
  async function run(kinds){
    if(!window.XLSX){askAlert("Библиотека Excel не загрузилась.");return true}
    var bad=[],i,k,h;
    /* подтверждение перед записью (когда файлы уже подключены) */
    if(kinds.every(function(x){return K[x].h()})){
      var lst=kinds.map(function(x){return"• "+K[x].t+" — «"+K[x].h().name+"»"}).join("\n");
      if(!(await askConfirm("Сохранить изменения в подключённые файлы?\n"+lst)))return true;
    }
    for(i=0;i<kinds.length;i++){h=K[kinds[i]].h();if(!h||!(await rwOk(h)))bad.push(kinds[i])}
    if(bad.length){
      if(!window.showDirectoryPicker)return false;
      var names=bad.map(function(x){return"«"+K[x].t+"»"}).join(", ");
      var q=DIRH
        ?"Нет доступа к файлам в папке «"+DIRH.name+"»: "+names+".\nОК — подтвердить доступ и сохранить.\nОтмена — ничего не сохранять."
        :"Файлы не подключены: "+names+".\nОК — выбрать папку проекта «расписание» (как на вкладке «Файлы») и сохранить в неё.\nОтмена — ничего не сохранять.";
      if(!(await askConfirm(q)))return true;
      if(!(await ensureOutDir())){askAlert("Папка не подключена — ничего не сохранено.");return true}
      var miss=kinds.filter(function(x){return!K[x].h()});
      if(miss.length){askAlert("В папке «"+(DIRH?DIRH.name:"расписание")+"» не нашёлся файл для: "+miss.map(function(x){return"«"+K[x].t+"»"}).join(", ")+".\nПроверь вкладку «Файлы».");return true}
    }
    var ok=[],err=[];
    for(i=0;i<kinds.length;i++){
      k=K[kinds[i]];
      try{
        var buf=await k.b();
        if(!buf){err.push(k.t+": нечего сохранять (пусто)");continue}
        h=k.h();var w=await h.createWritable();await w.write(buf);await w.close();
        ok.push(k.t+" — «"+h.name+"»");
      }catch(e){err.push(k.t+": "+(e&&e.message?e.message:"не удалось записать"))}
    }
    if(kinds.indexOf("sched")>=0&&typeof TH!=="undefined"&&TH&&typeof tsync==="function"){
      try{await tsync(true);ok.push("Расписание преподавателей — «"+TH.name+"»")}catch(e){}
    }
    try{flushSaves()}catch(e){}
    if(err.length)askAlert("Не удалось сохранить:\n• "+err.join("\n• ")+(ok.length?"\n\nСохранено:\n• "+ok.join("\n• "):""));
    return true;
  }
  function wire(id,kinds){
    var b=document.getElementById(id);if(!b)return;
    var orig=b.onclick;
    b.onclick=async function(ev){
      var self=this;
      try{if((await run(kinds))===false&&orig)return orig.call(self,ev)}
      catch(e){if(window.console)console.error(e);askAlert("Не удалось сохранить: "+(e&&e.message?e.message:e))}
    };
  }
  wire("sv",["sched"]);          /* вкладка «Расписание» */
  wire("ksv",["ref","gr"]);      /* вкладка «Добавить новое»: справочник + группы */
  wire("gsv",["gr"]);
  wire("rsv",["ref"]);
  wire("psv",["subj"]);
  wire("psv2",["subj"]);
  window.sbRun=run;
})();
