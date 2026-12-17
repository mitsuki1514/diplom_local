/* ОБЩЕЕ СОХРАНЕНИЕ: одна кнопка «Сохранить всё» вместо «Сохранить расписание преподавателей» и «Сохранить предметы».
   Преподаватели, предметы, группы, кредиты и часы (ЛК / ПР / ЛБ) записываются в ОДИН файл в шаблоне выписки:
   ПЛАТОН | РЕАЛ | ДИСЦИПЛИНА КАЗ | ДИСЦИПЛИНА РУС | Семестр | ГРУППЫ | КР | ЛК | ПР | ЛБ, блоками по группам.
   Цифра в столбце «Семестр» = номер текущего полугодия (1 или 2). Файл кладётся в папку «расписание/N Полугодие»
   («Нагрузка <кафедра>.xlsx»); если папка не подключена — открывается окно «Сохранить как». Подключается после addnew.js. */
(function(){
  var tsv=document.getElementById("tsv"),psv=document.getElementById("psv2");
  if(!tsv||!psv||document.getElementById("saveAll"))return;
  var b=document.createElement("button");b.id="saveAll";b.type="button";b.textContent="Сохранить всё";
  b.title="Сохранить преподавателей, группы и предметы в подключённые файлы (prepodavateli.xlsx, gruppy.xlsx, predmety.xlsx)";
  tsv.parentNode.insertBefore(b,tsv);
  tsv.hidden=true;psv.hidden=true;
  var HDR=["ПЛАТОН","РЕАЛ","ДИСЦИПЛИНА КАЗ","ДИСЦИПЛИНА РУС","Семестр","ГРУППЫ","КР","ЛК","ПР","ЛБ"];
  function msg(t){var m=document.getElementById("pmsg");if(m)m.textContent=t||""}
  function scope(){var all=!!PALL,dn=all?"":($("ed").value||"");return{all:all,dn:dn,dep:REF.d.filter(function(x){return x.id===dn})[0]||null}}
  /* строки файла: {k:"h"} заголовок, {k:"t",v} название группы, {k:"d",a:[...]} занятие */
  function build(){
    var sc=scope(),half=+vypHalfNum(),by={},used={},oldSF=SFON;SFON=false;
    function add(g,r){(by[g]=by[g]||[]).push(r)}
    function crAt(s,g){return crGv(s,g)||parseFloat(crOf(s))||""}
    try{
      REF.t.filter(function(t){return sc.all||(t.d||"")===sc.dn}).forEach(function(t){
        tchPlan(t).items.forEach(function(it){
          var h={},gl=gSort(it.gs.slice());it.p.forEach(function(q){h[q.t]=(h[q.t]||0)+q.n*TPL_H});
          it.gs.forEach(function(g){used[it.s+"\u0001"+g]=1;add(g,{t:t.n,s:it.s,gl:gl.join(", "),cr:crAt(it.s,g),lk:h["Лек"]||0,pr:h["Пр"]||0,lb:h["Лаб"]||0})});
        });
      });
    }finally{SFON=oldSF}
    /* предметы без преподавателя, но закреплённые за группами */
    (REF.sbj||[]).forEach(function(s){
      var gs=(REF.sg&&REF.sg[s])||[];if(!gs.length)return;
      gs=gs.filter(function(g){return!isDeleted(g)&&(sc.all||!sc.dep||sc.dep.specs.indexOf(specOf(g))>=0)});if(!gs.length)return;
      var gl=gSort(gs.slice());
      gs.forEach(function(g){if(used[s+"\u0001"+g])return;add(g,{t:"",s:s,gl:gl.join(", "),cr:crAt(s,g),lk:"",pr:"",lb:""})});
    });
    var rows=[];
    gSort(Object.keys(by)).forEach(function(g){
      rows.push({k:"h"});rows.push({k:"t",v:g});
      by[g].sort(function(x,y){return byr(x.s,y.s)||byr(x.t,y.t)}).forEach(function(r){
        var kz=isKzSubj(r.s),any=r.lk||r.pr||r.lb;
        rows.push({k:"d",a:[(r.t&&window.plGet&&plGet(r.t,r.s))||r.t,r.t,kz?r.s:"",kz?"":r.s,half,r.gl,r.cr,any?r.lk:"",any?r.pr:"",any?r.lb:""]});
      });
    });
    return{rows:rows,name:"Нагрузка "+(sc.all?"все кафедры":sc.dn)+".xlsx",half:half};
  }
  async function toBuf(o){
    var P=xjPeriod(),title=o.half+" сем "+P.yr;
    if(await ensureExcelJS()){
      var wb=new ExcelJS.Workbook(),ws=wb.addWorksheet(title),W=[18,18,30,44,9,36,7,7,7,7],bd={style:"thin"},B={top:bd,left:bd,bottom:bd,right:bd};
      ws.columns=W.map(function(w){return{width:w}});
      o.rows.forEach(function(r){
        var row;
        if(r.k==="h"){row=ws.addRow(HDR);row.eachCell(function(c){c.font={name:"Arial Narrow",size:11,bold:true};c.alignment={horizontal:"center",vertical:"middle"};c.border=B})}
        else if(r.k==="t"){row=ws.addRow([r.v]);ws.mergeCells(row.number,1,row.number,10);var c=row.getCell(1);c.font={name:"Arial Narrow",size:12,bold:true};c.border=B}
        else{row=ws.addRow(r.a);row.eachCell({includeEmpty:true},function(c,i){c.font={name:"Arial Narrow",size:11};c.border=B;c.alignment={vertical:"middle",horizontal:i>=5&&i!==6?"center":"left",wrapText:true}})}
      });
      return await wb.xlsx.writeBuffer();
    }
    var aoa=o.rows.map(function(r){return r.k==="h"?HDR:r.k==="t"?[r.v]:r.a}),w=XLSX.utils.aoa_to_sheet(aoa),bk=XLSX.utils.book_new();
    w["!cols"]=[18,18,30,44,9,36,7,7,7,7].map(function(x){return{wch:x}});XLSX.utils.book_append_sheet(bk,w,title);
    return XLSX.write(bk,{bookType:"xlsx",type:"array"});
  }
  async function put(buf,name){
    try{
      if(typeof DIRH!=="undefined"&&DIRH){
        var wd=DIRH;try{wd=await halfDirOf(DIRH)}catch(e){wd=DIRH}
        var h=await wd.getFileHandle(name,{create:true}),w=await h.createWritable();await w.write(buf);await w.close();
        return"«"+wd.name+"/"+name+"»";
      }
    }catch(e){if(window.console)console.error(e)}
    /* папка не подключена или нет доступа: вопрос — окном на самом сайте, без системного «Сохранить как» */
    if(window.showDirectoryPicker&&typeof ensureOutDir==="function"){
      try{
        if(await askConfirm("Папка проекта «расписание» не подключена или нет доступа к ней.\nОК — подключить папку и сохранить в неё.\nОтмена — скачать файл.")&&await ensureOutDir()&&DIRH){
          var wd2=DIRH;try{wd2=await halfDirOf(DIRH)}catch(e){wd2=DIRH}
          var h2=await wd2.getFileHandle(name,{create:true}),w3=await h2.createWritable();await w3.write(buf);await w3.close();
          return"«"+wd2.name+"/"+name+"»";
        }
      }catch(e){if(window.console)console.error(e)}
    }
    var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([buf],{type:XM}));a.download=name;document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1500);return"«"+name+"» (скачан)";
  }
  b.onclick=async function(){
    msg("");
    /* «Сохранить всё» пишет в уже подключённые файлы: справочник преподавателей (prepodavateli.xlsx), группы (gruppy.xlsx), предметы (predmety.xlsx) — отдельный файл «Нагрузка…» не создаётся */
    try{
      if(typeof window.sbRun==="function"){
        var rr=await window.sbRun(["ref","gr","subj"]);
        if(rr!==false){try{flushSaves()}catch(e){}msg("Сохранено в подключённые файлы · "+new Date().toLocaleTimeString().slice(0,5));return}
      }
    }catch(e){if(window.console)console.error(e);msg("Не удалось сохранить: "+(e&&e.message?e.message:e));return}
    try{
      if(!window.XLSX){askAlert("Библиотека Excel не загрузилась.");return}
      var o=build();
      if(!o.rows.length){askAlert("Нет данных для сохранения: ни у одного преподавателя нет предметов и групп.");return}
      if(!(await askConfirm("Сохранить нагрузку в файл «"+o.name+"»"+((typeof DIRH!=="undefined"&&DIRH)?" (папка «"+DIRH.name+"», подпапка полугодия)":"")+"?")))return;
      var r=await put(await toBuf(o),o.name);
      try{flushSaves()}catch(e){}
      if(r)msg("Сохранено: "+r+" · "+new Date().toLocaleTimeString().slice(0,5));
    }catch(e){if(window.console)console.error(e);msg("Не удалось сохранить: "+(e&&e.message?e.message:e))}
  };
})();
