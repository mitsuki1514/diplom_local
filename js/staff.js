/* ШТАТ ППС: единственный источник преподавателей, их должностей и кафедр — файл «штат.xlsx» (Штатное расписание ППС).
   Преподаватели из штата находятся в справочнике (REF.t) по фамилии и инициалам, им записываются должность (pos) и кафедра (d);
   тех, кого в справочнике нет, добавляет; всех, кого нет в штате, убирает. Список штата запоминается (staffroster1) и применяется заново
   при каждой загрузке справочника / сохранении (staffEnforce). Файл лежит в отдельной папке «штат». Подключается после files.js и перед app.js. */
var STAFF_SIG="staffsig1",STAFF_ROSTER="staffroster1";
/* ---------- разбор имён ---------- */
var _SF={"ё":"е","і":"и","ү":"у","ұ":"у","қ":"к","ғ":"г","ң":"н","ө":"о","һ":"х","ә":"а","a":"а","b":"в","c":"с","e":"е","h":"н","k":"к","m":"м","o":"о","p":"р","t":"т","x":"х","y":"у"};
function sfFold(s){return String(s==null?"":s).toLowerCase().replace(/[ёіүұқғңөһәabcehkmoptxy]/g,function(c){return _SF[c]||c})}
/* «Кабдрахманов Б.Б», «Кошерова К К», «Уркинбаева М. А.» → {s:"фамилия", i:"инициалы", sn:"Фамилия", ii:"ИНИЦИАЛЫ"} */
function sfName(raw){
  var v=String(raw==null?"":raw).replace(/\([^)]*\)/g,"").replace(/\s+/g," ").trim();
  var m=/^([^\s.,]+)\s*[.,]?\s*(.*)$/.exec(v);if(!m)return null;
  var ini="";m[2].split(/[\s.]+/).filter(Boolean).forEach(function(w){ini+=(w.length<=3&&w===w.toUpperCase())?w:w.charAt(0)});
  ini=ini.toUpperCase();
  return{s:sfFold(m[1]),i:sfFold(ini),sn:m[1].charAt(0).toUpperCase()+m[1].slice(1),ii:ini};
}
function sfShort(p){return p.sn+(p.ii?" "+p.ii.split("").join(".")+".":"")}
function sfLev(a,b){var d=[],i,j;for(i=0;i<=a.length;i++){d[i]=[i]}for(j=1;j<=b.length;j++)d[0][j]=j;
  for(i=1;i<=a.length;i++)for(j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a.charAt(i-1)===b.charAt(j-1)?0:1));
  return d[a.length][b.length]}
/* ---------- должность ---------- */
function sfPos(x){
  var v=String(x==null?"":x).replace(/\s+/g," ").trim();if(!v)return"";
  v=v.replace(/^ст\.?\s*преподаватель/i,"Ст.преподаватель");
  if(/^зав\.?\s*каф(едр\S*)?\.?$/i.test(v))v="Зав.каф.";
  return v.charAt(0).toUpperCase()+v.slice(1);
}
var _SDEG=/^(к|д)\.\s*[а-яёіңғүұқөһә.]+\.?$|phd|магистр|производств/i;
/* ---------- кафедра из штата → кафедра справочника (по первому слову) ---------- */
function sfStem(s){return sfFold(String(s||"").replace(/[«»"“”]/g," ").trim().split(/[\s\-]+/)[0]).slice(0,6)}
function sfDept(raw){
  var st=sfStem(raw);if(!st)return"";
  var l=REF.d.filter(function(d){return sfStem(d.id)===st});return l.length===1?l[0].id:"";
}
/* кафедры из штата: если подходящей кафедры в справочнике нет — она создаётся (название берётся из штата) */
function sfDeptClean(raw){return String(raw||"").replace(/[«»"“”]/g," ").replace(/\s+/g," ").trim()}
function sfDeptFind(raw){
  var id=sfDept(raw);if(id)return id;
  var nm=sfDeptClean(raw),l=REF.d.filter(function(d){return sfFold(d.id)===sfFold(nm)});return l.length?l[0].id:"";
}
function sfDeptEnsure(raw,dry){
  var id=sfDeptFind(raw);if(id)return id;
  var nm=sfDeptClean(raw);if(!nm)return"";
  if(!dry)REF.d.push({id:nm,specs:[],sj:[]});
  return nm;
}
/* ---------- чтение листа ---------- */
function staffIs(wb){
  return wb.SheetNames.some(function(n){
    var rows=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:""});
    return rows.slice(0,60).some(function(r){var t=r.map(function(x){return String(x).trim().toLowerCase()});return t.indexOf("штат ппс")>=0&&t.indexOf("должность")>=0});
  });
}
function staffParseRows(rows){
  var cB=1,cC=2,cD=3,cE=4,cF=5,out=[],dept="",st="";
  rows.forEach(function(r){
    var t=r.map(function(x){return String(x==null?"":x).replace(/\s+/g," ").trim()}),lo=t.map(function(x){return x.toLowerCase()});
    if(lo.indexOf("штат ппс")>=0){/* строка заголовка (повторяется на каждой странице) */
      cD=lo.indexOf("штат ппс");if(lo.indexOf("должность")>=0)cE=lo.indexOf("должность");cB=lo.indexOf("кафедра")>=0?lo.indexOf("кафедра"):cB;
      cF=cE+1;cC=cD-1;return}
    var b=t[cB]||"",c=t[cC]||"",d=t[cD]||"";
    if(b&&(/^[«"“]/.test(b)||/^штатн/i.test(d)))dept=b.replace(/[«»"“”]/g,"").trim();
    if(/^штатн/i.test(d)){st="штатный";return}
    if(/^совмест/i.test(d)){st="совместитель";return}
    if(!d||!/^\d+$/.test(c))return;/* строка преподавателя: есть номер и ФИО */
    var pn=sfName(d);if(!pn)return;
    var e=t[cE]||"",f=t[cF]||"";
    if(e&&f&&_SDEG.test(e)&&!_SDEG.test(f)){var x=e;e=f;f=x}/* в файле бывает наоборот: степень в «Должности», должность в «звании» */
    out.push({raw:d,p:pn,n:sfShort(pn),pos:sfPos(e),deg:f,dept:dept,deptId:sfDept(dept),st:st});
  });
  return out;
}
function staffParseBook(wb){
  var all=[];wb.SheetNames.forEach(function(n){
    var rows=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:""});
    var l=staffParseRows(rows);all=all.concat(l)});
  return all;
}
/* ---------- сопоставление со справочником ---------- */
function staffFind(it){
  var p=it.p,c=REF.t.map(function(t){return{t:t,q:sfName(t.n)}}).filter(function(x){return x.q});
  function pick(l){if(l.length<=1)return l;var s=l.filter(function(x){return x.t.d&&x.t.d===it.deptId});return s.length?s:l}
  var ex=pick(c.filter(function(x){return x.q.s===p.s&&x.q.i===p.i&&p.i}));
  if(ex.length===1)return{t:ex[0].t};
  if(ex.length>1)return{amb:ex.map(function(x){return x.t.n})};
  var i1=p.i.charAt(0),sec=function(q){return!p.i||!q.i||p.i.length<2||q.i.length<2||q.i.charAt(1)===p.i.charAt(1)};
  var sm=pick(c.filter(function(x){return p.i&&x.q.s===p.s&&(!x.q.i||x.q.i.charAt(0)===i1)&&sec(x.q)}));/* «Унайбаева Р.» ≈ «Унайбаева Р. Х.» */
  if(sm.length===1)return{t:sm[0].t,fz:true};
  if(sm.length>1)return{amb:sm.map(function(x){return x.t.n})};
  var gend=function(a,b){return a+"а"===b||b+"а"===a||a+"ва"===b||b+"ва"===a};
  var fz=pick(c.filter(function(x){return p.i&&p.s.length>=5&&x.q.i.charAt(0)===i1&&sec(x.q)&&sfLev(x.q.s,p.s)<=2&&!gend(x.q.s,p.s)}));/* «Сеитканов» ≈ «Сейтканов» */
  if(fz.length===1)return{t:fz[0].t,fz:true};
  if(fz.length>1)return{amb:fz.map(function(x){return x.t.n})};
  return{};
}
/* ---------- список штата: единственный источник преподавателей, их должностей и кафедр ---------- */
var _sRos;
function staffRoster(){
  if(_sRos!==undefined)return _sRos;
  try{_sRos=JSON.parse(localStorage.getItem(STAFF_ROSTER)||"null")}catch(e){_sRos=null}
  if(!Array.isArray(_sRos)||!_sRos.length)_sRos=null;
  return _sRos;
}
function staffRosterSave(R){_sRos=R;try{localStorage.setItem(STAFF_ROSTER,JSON.stringify(R))}catch(e){}}
function staffRosterOf(items){
  var seen={},R=[];
  items.forEach(function(it){
    var k=it.p.s+"|"+it.p.i;if(seen[k])return;seen[k]=1;
    R.push({p:it.p,n:it.n,pos:it.pos||"",dept:it.dept||"",st:it.st||""});
  });
  return R;
}
/* приводит справочник к штату: остаются только преподаватели из штата; должность и кафедра берутся только из штата.
   dry=true — ничего не меняет, только считает */
function staffSync(R,dry){
  var have={},used={},keep=[],st={upd:0,add:[],rm:[],fz:[],amb:[],newDept:[]};
  REF.t.forEach(function(t){have[t.n]=t});
  var dn={};REF.d.forEach(function(d){dn[d.id]=1});
  R.forEach(function(r){
    var did=sfDeptEnsure(r.dept,dry),it={p:r.p,n:r.n,pos:r.pos,deptId:did},t=null,h=r.tn&&have[r.tn];
    if(did&&!dn[did]){dn[did]=1;st.newDept.push(did)}
    if(h&&!used[h.n])t=h;
    else{
      var f=staffFind(it);
      if(f.t&&!used[f.t.n]){t=f.t;if(f.fz)st.fz.push(r.n+" → "+t.n)}
      else if(f.amb){
        var c=f.amb.filter(function(n){return have[n]&&!used[n]});
        st.amb.push(r.n+" ("+f.amb.join(", ")+")");
        if(c.length)t=have[c[0]];
      }
    }
    if(!t){
      st.add.push(r.n);
      if(!dry){t={n:r.n,f:"",d:did,sp:[],g:[],s:[]};if(r.pos)t.pos=r.pos}
      r.tn=r.n;if(t){used[t.n]=1;keep.push(t)}
      return;
    }
    used[t.n]=1;r.tn=t.n;
    if((t.pos||"")!==(r.pos||"")||(t.d||"")!==did)st.upd++;
    if(!dry){if(r.pos)t.pos=r.pos;else delete t.pos;t.d=did}
    keep.push(t);
  });
  REF.t.forEach(function(t){if(used[t.n])return;if(typeof tmHas==="function"&&tmHas(t.n)){keep.push(t);return}st.rm.push(t.n)});
  if(!dry){REF.t=keep;REF.t.sort(byn)}
  return st;
}
/* быстрая проверка: справочник уже совпадает со штатом (вызывается при каждом сохранении) */
function staffIsSynced(R){
  var nm=REF.t.filter(function(t){return!(typeof tmHas==="function"&&tmHas(t.n))});if(nm.length!==R.length)return false;
  var have={};REF.t.forEach(function(t){have[t.n]=t});
  for(var i=0;i<R.length;i++){
    var r=R[i],t=have[r.tn],di=sfDeptFind(r.dept);
    if(!t||!di||(t.pos||"")!==(r.pos||"")||(t.d||"")!==di)return false;
  }
  return true;
}
var _sEnf=false;
function staffEnforce(){
  var R=staffRoster();if(!R||_sEnf||!window.REF||!REF.t)return false;
  _sEnf=true;
  try{if(staffIsSynced(R))return false;staffSync(R,false);staffRosterSave(R);return true}
  catch(e){if(window.console)console.error(e);return false}
  finally{_sEnf=false}
}
function staffText(st,name,total,ent){
  var tx="Штат «"+name+"»: преподавателей в файле — "+total+".\n"
   +"• уже есть в справочнике: "+(total-st.add.length)+" (должность и кафедра будут взяты из штата; изменится у "+st.upd+")\n"
   +"• новых, будут добавлены: "+st.add.length;
  if(st.newDept.length)tx+="\n• новые кафедры: "+st.newDept.join("; ");
  if(st.fz.length)tx+="\n• сопоставлено по похожему написанию: "+st.fz.join("; ");
  if(st.amb.length)tx+="\n• неоднозначно (выбран первый вариант): "+st.amb.join("; ");
  tx+="\n• будут УДАЛЕНЫ из справочника (их нет в штате): "+st.rm.length+(st.rm.length?" — "+st.rm.join(", "):"");
  if(ent)tx+="\n  Занятий этих преподавателей в расписании: "+ent+" — в расписании групп они останутся, в разделе «Для преподавателей» показываться не будут.";
  return tx+"\n\nПрименить?";
}
function staffEntCount(st){var m={};st.rm.forEach(function(n){m[n]=1});return(S&&S.entries?S.entries:[]).filter(function(e){return m[e.tc]}).length}
function staffApply(R){
  staffRosterSave(R);
  var st=staffSync(R,false);staffRosterSave(R);
  rsave();renderR();refreshAll();rsync(true);
  if($("tabR")&&!$("tabR").hidden&&typeof renderTS==="function")renderTS();
  return st;
}
function sfStat(t){var e=$("sk");if(e)e.textContent=t}/* кнопку #sbtn не стираем: она постоянная */
/* ---------- ручной импорт: кнопка «Загрузить штат» ---------- */
async function staffImportFile(f){
  if(!f)return;
  if(!window.XLSX){askAlert("Библиотека Excel не загрузилась.");return}
  try{
    var wb=XLSX.read(await f.arrayBuffer(),{type:"array"});
    if(!staffIs(wb)){askAlert("«"+f.name+"» не похож на штатное расписание: нужны столбцы «Штат ППС» и «Должность».");return}
    var items=staffParseBook(wb);
    if(!items.length){askAlert("В файле «"+f.name+"» не найдено преподавателей.");return}
    var R=staffRosterOf(items),pv=staffSync(R.map(function(r){return Object.assign({},r)}),true);
    if(!(await askConfirm(staffText(pv,f.name,R.length,staffEntCount(pv)))))return;
    if(typeof ensureOutDir==="function"&&!(await ensureOutDir()))return;
    var P=staffApply(R);
    try{localStorage.setItem(STAFF_SIG,f.name+":"+f.size+":"+f.lastModified)}catch(e){}
    sfStat("Штат: «"+f.name+"», преподавателей: "+R.length+", обновлено: "+P.upd+", добавлено: "+P.add.length+", убрано: "+P.rm.length+", "+new Date().toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"}));
    askAlert("Готово. В справочнике теперь только преподаватели из штата: "+R.length+". Добавлено: "+P.add.length+", убрано: "+P.rm.length+".");
  }catch(e){askAlert("Не удалось прочитать штат: "+(e&&e.message||e))}
}
/* ---------- автоматический импорт: файл штата лежит в отдельной папке «штат» (рядом с «расписание» и «выписки») ---------- */
var STAFF_DIR="штат",_sbusy=false;
/* ищет папку «штат» без диалогов: внутри «расписание», в общей папке, либо запомненную раньше; need — папка, которой нужно разрешение */
async function staffDirSilent(){
  var d=null,need=null;
  try{
    if(typeof DIRH!=="undefined"&&DIRH){
      if(String(DIRH.name).toLowerCase()===STAFF_DIR)d=DIRH;
      else{try{d=await DIRH.getDirectoryHandle(STAFF_DIR)}catch(e){d=null}}
    }
    if(!d){
      var rt=(typeof ROOTH!=="undefined"&&ROOTH)||await hGetP("r");
      if(rt){var pr=await rt.queryPermission({mode:"read"});if(pr==="granted"){try{d=await rt.getDirectoryHandle(STAFF_DIR)}catch(e){d=null}}else need=rt}
    }
    if(!d){
      var sv=await hGetP("s");
      if(sv){var pm=await sv.queryPermission({mode:"read"});if(pm==="granted")d=sv;else if(!need)need=sv}
    }
  }catch(e){d=null}
  if(d){try{var it=d.values();await it.next()}catch(e){d=null}}
  return{d:d,need:need};
}
function sfButton(text,fn){
  var e=$("sbtn");if(!e)return;
  var b=e.querySelector("button");
  if(!b){b=document.createElement("button");b.className="g";b.type="button";e.appendChild(b)}
  b.textContent=text;b.onclick=fn;
}
function sfDef(){var e=$("sbtn");if(e)e.textContent=""}/* отдельной кнопки больше нет: штат грузится общей кнопкой «Импорт из папки проекта» */
async function autoImportStaff(force){
  if(_sbusy||!window.XLSX)return;_sbusy=true;sfDef();
  try{
    var r0=await staffDirSilent(),d=r0.d;
    if(!d){
      sfStat("Штат: нет доступа к папке проекта — нажми «Подключить папку «Проекта»» или «Импорт из папки проекта»");
      return;
    }
    var fh=null,wb=null,f=null;
    var hs=[];for await(var en of d.values()){if(en.kind==="file"&&/\.xlsx$/i.test(en.name)&&en.name.charAt(0)!=="~")hs.push(en)}
    hs.sort(function(a,b){return a.name.localeCompare(b.name)});/* какой файл — штат, определяется по столбцам «Штат ППС» и «Должность», а не по имени */
    for(var i=0;i<hs.length&&!fh;i++){
      try{var ff=await hs[i].getFile(),w=XLSX.read(await ff.arrayBuffer(),{type:"array"});if(staffIs(w)){fh=hs[i];f=ff;wb=w}}catch(e){}
    }
    if(!fh){sfStat("Штат: в папке «"+d.name+"» нет файла штатного расписания (нужны столбцы «Штат ППС» и «Должность»)");return}
    var sig=fh.name+":"+f.size+":"+f.lastModified,prev="";
    try{prev=localStorage.getItem(STAFF_SIG)||""}catch(e){}
    if(!force&&prev===sig&&staffRoster()){sfStat("Штат: «"+fh.name+"», изменений нет");return}
    var items=staffParseBook(wb);
    if(!items.length){sfStat("Штат: в файле «"+fh.name+"» не найдено преподавателей");return}
    var R=staffRosterOf(items),pv=staffSync(R.map(function(r){return Object.assign({},r)}),true);
    if((force||pv.rm.length)&&!(await askConfirm(staffText(pv,fh.name,R.length,staffEntCount(pv))))){sfStat("Штат: «"+fh.name+"» не применён (отменено)");return}
    var P=staffApply(R);
    try{localStorage.setItem(STAFF_SIG,sig)}catch(e){}
    sfStat("Штат загружен автоматически: папка «"+d.name+"», файл «"+fh.name+"», преподавателей: "+R.length+", обновлено: "+P.upd+", добавлено: "+P.add.length+", убрано: "+P.rm.length+", "+new Date().toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"})
      +(P.amb.length?". Неоднозначно: "+P.amb.join("; "):""));
  }catch(e){sfStat("Штат: не удалось прочитать папку"+(e&&e.message?" ("+e.message+")":""))}
  finally{_sbusy=false}
}
if($("stb"))$("stb").onclick=function(){$("stf").click()};
if($("stf"))$("stf").onchange=function(){var f=this.files&&this.files[0];this.value="";staffImportFile(f)};

/* кнопка «Импорт из папки «штат»» на вкладке «Файлы» видна сразу, не дожидаясь автоимпорта */
sfDef();
window.addEventListener("load",function(){setTimeout(function(){if(typeof autoImportStaff==="function")autoImportStaff()},800)});
