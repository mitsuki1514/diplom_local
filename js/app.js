/* ЗАПУСК: переключение вкладок и начальная инициализация. Подключается последним. */
function tab(x){document.body.dataset.tab=x==="p"?"r":x;if(DNEW){DNEW=false;$("ed").value=DPREV}if(x==="s"){var ac=$("addCard"),ah=$("addS");if(ac&&ah&&ac.parentNode!==ah)ah.appendChild(ac)}var m=x==="r"||x==="p";if(m)renderTS();$("tabS").hidden=x!=="s";$("tabK").hidden=x!=="k";$("tabR").hidden=!m;$("tabP").hidden=!m;$("tabF").hidden=x!=="f";$("tabAI").hidden=x!=="ai";if(m||x==="k")renderR();if(m)renderP();if(m&&typeof tchSyncSubj==="function"&&!(typeof SF!=="undefined"&&SF.s))tchSyncSubj();if(x==="s")sfFill();if(x==="s"&&formOn()&&QA<0&&(_fromT||!parts().length))fromTeacherCfg()}
$("t1").onclick=function(){tab("s")};
$("t2").onclick=function(){tab("r")};
$("t3").onclick=function(){tab("k")};
$("t5").onclick=function(){tab("f")};
$("tAI").onclick=function(){tab("ai")};
/* список предметов — только по predmety.xlsx: при первом запуске берём его содержимое, затем убираем всё лишнее у преподавателей */
try{applyKnownMerges();if(localStorage.getItem("psrc1")!=="1"){REF.sbj=(DEF.sbj||[]).slice();REF.cr=Object.assign({},DEF.cr||{});REF.mx={};REF.sg={};localStorage.setItem("psrc1","1")}ensureSocial();if(typeof staffEnforce==="function")staffEnforce();pruneAll()}catch(e){if(window.console)console.error(e)}
/* чистка мусора от старых импортов: строки заголовков таблицы («ПЛАТОН», «ДИСЦИПЛИНА КАЗ/РУС») не должны быть преподавателем и предметом */
(function(){try{
  var bs=/^дисциплина\s*(каз|рус)$/i,bt=/^(платон|реал)$/i,ch=false;
  var n0=REF.t.length;REF.t=REF.t.filter(function(t){return!bt.test(String(t.n||"").trim())});if(REF.t.length!==n0)ch=true;
  REF.t.forEach(function(t){var n=(t.s||[]).length;t.s=(t.s||[]).filter(function(x){return!bs.test(String(x).trim())});if(t.s.length!==n)ch=true;
    [t.ty,t.tg].forEach(function(o){if(o)Object.keys(o).forEach(function(k){if(bs.test(String(k).trim())){delete o[k];ch=true}})})});
  if(REF.sbj){var m0=REF.sbj.length;REF.sbj=REF.sbj.filter(function(x){return!bs.test(String(x).trim())});if(REF.sbj.length!==m0)ch=true}
  if(ch&&typeof rsave==="function")rsave();
}catch(e){if(window.console)console.error(e)}})();
applyKnownMerges();
buildForm();
sfFill();
render();
renderR();
autoOpenAll();
/* дополнительный ползунок горизонтальной прокрутки сверху таблицы расписания (группы и преподаватели) */
(function(){
  function addTop(id){try{
    var xl=document.getElementById(id),wrap=xl.parentNode;
    var top=document.createElement("div"),inner=document.createElement("div"),busy=false;
    top.className="noprint xtop";top.appendChild(inner);wrap.parentNode.insertBefore(top,wrap);
    function upd(){if(id==="txw")tFit();inner.style.width=wrap.scrollWidth+"px";top.style.visibility=wrap.scrollWidth<=wrap.clientWidth+1?"hidden":"visible"}
    top.addEventListener("scroll",function(){if(busy){busy=false;return}if(wrap.scrollLeft!==top.scrollLeft){busy=true;wrap.scrollLeft=top.scrollLeft}});
    wrap.addEventListener("scroll",function(){if(busy){busy=false;return}if(top.scrollLeft!==wrap.scrollLeft){busy=true;top.scrollLeft=wrap.scrollLeft}});
    if(window.ResizeObserver){var rq=0,ro=new ResizeObserver(function(){if(rq)return;rq=requestAnimationFrame(function(){rq=0;upd()})});ro.observe(wrap);ro.observe(xl)}
    window.addEventListener("resize",upd);upd();
  }catch(e){}}
  addTop("xw");addTop("txw");
})();
/* выравнивание высоты строк таблицы расписания (ширина шапки при прокрутке — в CSS: .wrap.xs + 100cqw) */
(function(){try{
  function eqAll(){var x=document.getElementById("tb");if(x)eqRows(x,ROWH)}
  var busy=false;function eqSoon(){if(busy)return;busy=true;setTimeout(function(){busy=false;try{eqAll()}catch(e){}},0)}
  if(window.MutationObserver)["tb"].forEach(function(id){var x=document.getElementById(id);if(x)new MutationObserver(eqSoon).observe(x,{childList:true})});
  window.addEventListener("resize",eqSoon);
  eqSoon();
}catch(e){}})();
/* ExcelJS нужен только для оформленного Excel: подгружаем в фоне после старта, чтобы не задерживать открытие страницы */
setTimeout(function(){ensureExcelJS()},1500);

/* правка номера полугодия в заголовке листа: Enter / выход из поля — сохранить, пусто — вернуть значение по дате */
(function(){
  function norm(v){v=String(v||"").replace(/\s+/g,"").toUpperCase().replace(/[^A-Z0-9А-Я]/g,"").slice(0,4);return v==="1"?"I":v==="2"?"II":v}
  document.addEventListener("keydown",function(e){if(e.target&&e.target.classList&&(e.target.classList.contains("hf")||e.target.classList.contains("yf"))){if(e.key==="Enter"){e.preventDefault();e.target.blur()}else if(e.key==="Escape"){e.target.textContent=e.target.classList.contains("yf")?xjPeriod().yr:xjPeriod().half;e.target.blur()}}});
  function setHalf(v){try{if(v)localStorage.setItem("semhalf1",v);else localStorage.removeItem("semhalf1")}catch(x){}}
  function halfOf(v){var m=new Date().getMonth(),h=v||((m>=7||m===0)?"I":"II");return/^(II|2)$/i.test(h)?"2":"1"}
  var switching=false;
  document.addEventListener("focusout",function(e){
    var el=e.target;if(!el||!el.classList||!el.classList.contains("hf"))return;
    var v=norm(el.textContent);
    if(v===(xjHalfGet()||""))return;
    if(vypHalfNum()!==halfOf(v)){
      /* 1 ↔ 2 полугодие: расписание, предметы и нагрузка у каждого свои. Пока в браузере прежний номер, текущие данные дописываются
         в файлы своего полугодия (sync включает и расписание преподавателей); как только все записи закончены (не дольше 5 с),
         номер меняется и страница открывается с данными нового полугодия */
      if(switching)return;switching=true;document.body.classList.add("busy");
      var jobs=[];try{jobs=[sync(true),rsync(true),psync(true)];flushSaves()}catch(x){}
      Promise.race([Promise.all(jobs),new Promise(function(r){setTimeout(r,5000)})]).catch(function(){}).then(function(){setHalf(v);location.reload()});
      return;
    }
    setHalf(v);
    try{render()}catch(x){}
    try{if(typeof autoImportExtracts==="function")autoImportExtracts()}catch(x){}
    try{if(!document.getElementById("tabR").hidden)renderTS()}catch(x){}
  });
})();

/* правка учебного года в заголовке листа (2026-2027 → 2027-2028): Enter / выход из поля — сохранить, пусто — вернуть год по дате.
   У каждого учебного года свои расписание, предметы и нагрузка: текущие данные дописываются в файлы, затем страница открывается с данными нового года */
(function(){
  function normY(v){v=String(v||"").trim();if(!v)return"";var m=v.match(/^(\d{4})\s*[-–—\/\\]?\s*(\d{4})?$/);if(!m)return null;var a=+m[1];return a+"-"+(a+1)}
  var sw=false;
  document.addEventListener("focusout",function(e){
    var el=e.target;if(!el||!el.classList||!el.classList.contains("yf"))return;
    var v=normY(el.textContent),cur=xjPeriod().yr;
    if(v===null){el.textContent=cur;askAlert("Впиши учебный год в виде 2027-2028 (или просто 2027).");return}
    if(v==="")v=xjYearDef();
    if(v===cur){el.textContent=cur;return}
    if(sw)return;sw=true;document.body.classList.add("busy");
    var jobs=[];try{jobs=[sync(true),rsync(true),psync(true)];flushSaves()}catch(x){}
    Promise.race([Promise.all(jobs),new Promise(function(r){setTimeout(r,5000)})]).catch(function(){}).then(function(){
      try{if(v===xjYearDef())localStorage.removeItem("semyear1");else localStorage.setItem("semyear1",v)}catch(x){}
      location.reload();
    });
  });
})();

/* ДОБАВЛЕНИЕ НОВОГО В СПРАВОЧНИК: кафедра, специальность, группа, предмет, преподаватель — только здесь, на вкладке «Расписание».
   На вкладках «Кафедры и группы», «Предметы», «Для преподавателей» этих кнопок и пунктов «＋ Новый…» больше нет.
   Подключается после pin.js. */
var AN_TOUCH=false,AN_T=0;
function anMsg(t,bad){
  var el=$("anMsg");if(!el)return;el.textContent=t||"";el.className=bad?"warn":"mu";clearTimeout(AN_T);
  if(t&&!bad)AN_T=setTimeout(function(){el.textContent=""},7000);
}
function anDept(){var v=$("and").value;return REF.d.filter(function(x){return x.id===v})[0]||null}
function anOpts(a){return a.map(function(x){return'<option value="'+esc(x)+'">'+esc(x)+"</option>"}).join("")}
/* списки в блоке: кафедра по умолчанию берётся из фильтра «Расписания» */
function anFill(setD,setSp){
  var d=$("and"),s=$("ans"),g=$("ang");if(!d||!s||!g)return;
  var cd=setD!==undefined?setD:(AN_TOUCH?d.value:(SF.d||""));
  d.innerHTML='<option value="">—</option>'+anOpts(REF.d.map(function(x){return x.id}));keep(d,cd);
  var dep=anDept(),sp=[];
  if(dep)deptSpecs(dep).forEach(function(x){if(sp.indexOf(x)<0)sp.push(x)});
  else REF.d.forEach(function(x){deptSpecs(x).forEach(function(q){if(sp.indexOf(q)<0)sp.push(q)})});
  if(sp.indexOf(COM)<0)sp.push(COM);
  var cs=setSp!==undefined?setSp:s.value;
  s.innerHTML=anOpts(sp);keep(s,cs);
  var cg=g.value;
  g.innerHTML='<option value="">— нет —</option>'+(s.value?groupsOf(s.value):[]).map(function(x){return'<option value="'+esc(x)+'">'+esc(s.value===COM?x:x.slice(s.value.length+1))+"</option>"}).join("");keep(g,cg);
  try{anMvFill()}catch(e){}
  try{gdFill()}catch(e){}
  try{anRenameFill()}catch(e){}
}
/* после добавления: обновить все вкладки и фильтр «Расписания» */
function anRefresh(setD,setSp){
  try{renderR();renderG();renderP()}catch(e){if(window.console)console.error(e)}
  try{sfFill();anFill(setD,setSp);anRenameFill();render()}catch(e){if(window.console)console.error(e)}
}
/* ПЕРЕИМЕНОВАНИЕ / ОБЪЕДИНЕНИЕ. Для групп: специальность берётся из поля «Специальность группы» выше (там же, где «Кафедра»),
   группа выбирается как на вкладке «Расписание» — значки (клик — выбрать) и список номеров; новое название вводится без специальности (11вв → БАУ-11ВВ) */
function anGNum(g,sp){return(sp&&sp!==COM&&g.indexOf(sp+"-")===0)?g.slice(sp.length+1):g}
function anSpecKnown(x){x=nrm(x);return REF.d.some(function(d){return(d.specs||[]).indexOf(x)>=0})}
/* «11вв» → «БАУ-11ВВ»; если вписано полное название («БИС-11вв»), специальность берётся из него */
function anGName(v){
  v=String(v||"").replace(/\s+/g," ").trim();if(!v)return"";
  var sp=$("ans")?$("ans").value:"",pre=sp,m=/^([А-ЯЁA-Za-zа-яё]{1,8})(?:\s*-\s*|\s+)(\d.*)$/.exec(v);
  if(m&&anSpecKnown(m[1])){pre=nrm(m[1]);v=m[2]}
  var k=v.indexOf("("),head=k<0?v:v.slice(0,k),tail=k<0?"":v.slice(k);
  head=nrm(head.replace(/\s+/g,"")).replace(/K/g,"\u041a");/* заглавные; латинские C и K → русские С и К */
  return(pre&&pre!==COM)?pre+"-"+head+tail:head+tail;
}
function anRenamePrev(){
  var el=$("anrp");if(!el)return;
  if($("anrt").value!=="group"){el.textContent="";return}
  var v=$("anrn").value.trim();if(!v){el.textContent="";return}
  var to=anGName(v),ex=GR.filter(function(g){return!isDeleted(g)&&unN(g)===unN(to)})[0];
  el.textContent="→ "+(ex||to)+(ex?" (такая группа уже есть — можно «Объединить»)":"");
}
function anRenameFill(){
  var typ=$("anrt").value,sel=$("anro"),old=sel.value,a=[],isG=typ==="group",sp=$("ans")?$("ans").value:"";
  /* как на вкладке «Расписание»: преподаватели и предметы — выбранной выше кафедры, группы — выбранной специальности */
  var dep=anDept();
  if(typ==="subject"){
    if(dep){var sm={};(dep.sj||[]).forEach(function(x){sm[x]=1});REF.t.forEach(function(t){if((t.d||"")===dep.id)(t.s||[]).forEach(function(x){sm[x]=1})});a=Object.keys(sm).sort(byr)}
    else a=subjAll().slice();
  }
  else if(typ==="teacher")a=REF.t.filter(function(t){return!dep||(t.d||"")===dep.id}).map(function(t){return t.n}).sort(byr);
  else a=(sp?groupsOf(sp):GR.filter(function(g){return!isDeleted(g)})).slice().sort(gcmp);
  sel.innerHTML='<option value="">— '+(isG?"выбери группу":"выбери запись")+' —</option>'+(isG?a.map(function(x){return'<option value="'+esc(x)+'">'+esc(anGNum(x,sp))+"</option>"}).join(""):anOpts(a));keep(sel,old);
  $("anrn").placeholder=typ==="teacher"?"Фамилия И.О. или полное ФИО":isG?"Например 11вв"+(sp&&sp!==COM?" ("+sp+"- подставится само)":""):"Новое название предмета";
  var bm=$("anrm");if(bm)bm.hidden=!isG;
  anRenamePrev();
}
function anAliasRename(kind,from,to){
  if(typeof unMap!=="function")return;
  var m=unMap(),prefix=kind+"|";
  Object.keys(m).forEach(function(k){if(k===prefix+unN(from)||m[k]===from)m[k]=to});
  m[prefix+unN(from)]=to;
  try{localStorage.setItem(UN_KEY,JSON.stringify(m))}catch(e){}
}
function anRenameSubject(from,to){
  if(typeof mergeSubjects!=="function"||!mergeSubjects([from],to))return false;
  anAliasRename("s",from,to);gsave();pSave();return true;
}
function anRenameTeacher(from,entered){
  var t=REF.t.filter(function(x){return x.n===from})[0];if(!t)return false;
  var oldFull=t.f||"",to=abbr(entered),full=to!==entered?entered:"";
  if(!to||to===from||REF.t.some(function(x){return x!==t&&unN(x.n)===unN(to)}))return false;
  S.entries.forEach(function(e){if(e.tc===from)e.tc=to});
  Object.keys(TGCUR||{}).forEach(function(k){if(k===from){TGCUR[to]=TGCUR[k];delete TGCUR[k]}});
  if(SF&&SF.t===from)SF.t=to;
  if(typeof SELN!=="undefined"&&SELN===from)SELN=to;
  t.n=to;t.f=full;
  REF.t.sort(byn);
  anAliasRename("t",from,to);if(oldFull)anAliasRename("t",oldFull,to);
  var pm={};try{pm=JSON.parse(localStorage.getItem("platon1")||"{}")||{}}catch(e){}
  var pn={};Object.keys(pm).forEach(function(k){var z=k.split("\u0001"),nk=z[0]===from?to+k.slice(z[0].length):k;pn[nk]=pm[k]===from?to:pm[k]});
  try{localStorage.setItem("platon1",JSON.stringify(pn))}catch(e){}
  try{var tm=JSON.parse(localStorage.getItem("tmanual1")||"[]");if(Array.isArray(tm)&&tm.indexOf(from)>=0){tm=tm.filter(function(x){return x!==from});if(tm.indexOf(to)<0)tm.push(to);localStorage.setItem("tmanual1",JSON.stringify(tm))}}catch(e){}
  try{if(typeof staffRoster==="function"&&typeof staffRosterSave==="function"){var sr=staffRoster();if(sr){sr.forEach(function(x){if(x.tn===from)x.tn=to;if(x.n===from)x.n=full||to});staffRosterSave(sr)}}}catch(e){}
  save();rsave();renderT();renderTS();refreshAll();anRefresh();return true;
}
function anRenameGroup(from,to){
  if(!from||!to||from===to||GR.indexOf(from)<0||GR.some(function(g){return unN(g)===unN(to)}))return false;
  var fs=specOf(from),ts=specOf(to);
  GR=GR.map(function(g){return g===from?to:g});GR.sort(gcmp);
  if(S.deletedGroups){S.deletedGroups=S.deletedGroups.filter(function(g){return g!==to});if(S.deletedGroups.indexOf(from)>=0)S.deletedGroups=S.deletedGroups.map(function(g){return g===from?to:g})}
  if(S.customGroups)S.customGroups=S.customGroups.map(function(g){return g===from?to:g});
  (S.entries||[]).forEach(function(e){if(e.g===from)e.g=to});
  if(SF&&SF.g)SF.g=SF.g.map(function(g){return g===from?to:g});
  if(typeof SFTG!=="undefined"&&SFTG===from)SFTG=to;
  if(typeof PTG!=="undefined"&&PTG===from)PTG=to;
  if(S.view==="g:"+from)S.view="g:"+to;
  if(typeof RLAST!=="undefined"&&RLAST===from)RLAST=to;
  REF.t.forEach(function(t){
    t.g=(t.g||[]).map(function(g){return g===from?to:g}).filter(function(g,i,a){return a.indexOf(g)===i});gSort(t.g);
    if(t.tg)Object.keys(t.tg).forEach(function(s){t.tg[s]=(t.tg[s]||[]).map(function(g){return g===from?to:g}).filter(function(g,i,a){return a.indexOf(g)===i});if(!t.tg[s].length)delete t.tg[s]});
    if(t.tyg)Object.keys(t.tyg).forEach(function(s){var o=t.tyg[s];if(o&&o[from]!=null){if(o[to]==null)o[to]=o[from];delete o[from]}});
    if(fs!==ts){t.sp=t.sp||[];if(!t.g.some(function(g){return specOf(g)===fs}))t.sp=t.sp.filter(function(x){return x!==fs});if(t.g.some(function(g){return specOf(g)===ts})&&t.sp.indexOf(ts)<0)t.sp.push(ts)}
  });
  if(REF.sg)Object.keys(REF.sg).forEach(function(s){REF.sg[s]=(REF.sg[s]||[]).map(function(g){return g===from?to:g}).filter(function(g,i,a){return a.indexOf(g)===i})});
  if(REF.cg)Object.keys(REF.cg).forEach(function(s){var o=REF.cg[s];if(o&&o[from]!=null){if(o[to]==null)o[to]=o[from];delete o[from]}});
  if(REF.gnd&&REF.gnd[from]){if(!REF.gnd[to])REF.gnd[to]=REF.gnd[from];delete REF.gnd[from]}
  GDSEL=GDSEL.map(function(g){return g===from?to:g});
  if(GS&&from.indexOf("-")<0)GS.forEach(function(r){r.n=(r.n||[]).map(function(g){return g===from?to:g}).filter(function(g,i,a){return a.indexOf(g)===i})});
  try{var ga=JSON.parse(localStorage.getItem("groupnamealias1")||"{}")||{};Object.keys(ga).forEach(function(k){if(ga[k]===from)ga[k]=to});ga[from]=to;localStorage.setItem("groupnamealias1",JSON.stringify(ga))}catch(e){}
  anAliasRename("g",from,to);
  try{$("rg").value=to}catch(e){}
  save();gsave();rsave();renderT();renderTS();renderG();refreshAll();anRefresh();return true;
}
/* ОБЪЕДИНЕНИЕ: группа from вливается в существующую группу to. Пары переносятся только по тем предметам, которых у to ещё нет (и без наложений);
   преподаватели, закрепления, нагрузка, выходные дни и название (для будущих импортов выписок) переходят на to, группа from убирается */
function anMergeGroups(from,to){
  if(!from||!to||from===to||GR.indexOf(from)<0||GR.indexOf(to)<0)return null;
  var haveS={},moved=0,skipped=0;
  S.entries.forEach(function(e){if(e.g===to)haveS[e.s]=1});
  S.entries.filter(function(e){return e.g===from}).forEach(function(e){
    if(haveS[e.s]){skipped++;return}
    var ne=Object.assign({},e,{g:to,parts:e.parts.map(function(x){return{t:x.t,n:x.n,r:x.r}})}),ns=slots(ne);
    var clash=S.entries.some(function(x){return x.g===to&&x.day===ne.day&&slots(x).some(function(p){return ns.some(function(q){return q.p===p.p})})});
    if(clash){skipped++;return}
    S.entries.push(ne);moved++;
  });
  function mp(l){return(l||[]).map(function(g){return g===from?to:g}).filter(function(g,i,x){return x.indexOf(g)===i})}
  REF.t.forEach(function(t){
    var had=(t.g||[]).indexOf(from)>=0;
    if(had&&t.g.indexOf(to)<0){t.g.push(to);gSort(t.g);try{spFromGroups(t)}catch(e){}}
    if(t.tg)Object.keys(t.tg).forEach(function(s){if((t.tg[s]||[]).indexOf(from)>=0){t.tg[s]=mp(t.tg[s]);gSort(t.tg[s])}});
    if(t.tyg)Object.keys(t.tyg).forEach(function(s){var o=t.tyg[s];if(o&&o[from]!=null){if(o[to]==null)o[to]=o[from];delete o[from]}});
  });
  if(REF.sg)Object.keys(REF.sg).forEach(function(s){REF.sg[s]=mp(REF.sg[s])});
  if(REF.cg)Object.keys(REF.cg).forEach(function(s){var o=REF.cg[s];if(o&&o[from]!=null){if(o[to]==null)o[to]=o[from];delete o[from]}});
  if(REF.gnd&&REF.gnd[from]&&!REF.gnd[to])REF.gnd[to]=REF.gnd[from];
  if(GS&&from.indexOf("-")<0)GS.forEach(function(r){r.n=mp(r.n)});
  if(SF&&SF.g)SF.g=mp(SF.g);
  if(typeof SFTG!=="undefined"&&SFTG===from)SFTG=to;
  if(typeof PTG!=="undefined"&&PTG===from)PTG=to;
  if(S.view==="g:"+from)S.view="g:"+to;
  if(typeof RLAST!=="undefined"&&RLAST===from)RLAST=to;
  GDSEL=mp(GDSEL);
  try{var ga=JSON.parse(localStorage.getItem("groupnamealias1")||"{}")||{};Object.keys(ga).forEach(function(k){if(ga[k]===from)ga[k]=to});ga[from]=to;localStorage.setItem("groupnamealias1",JSON.stringify(ga))}catch(e){}
  anAliasRename("g",from,to);
  removeGroup(from);
  try{syncTeacherGroups(to)}catch(e){}
  try{$("rg").value=to}catch(e){}
  save();gsave();rsave();renderT();renderTS();renderG();refreshAll();anRefresh();
  return{moved:moved,skipped:skipped};
}
$("anrm").onclick=async function(){
  var from=$("anro").value,entered=$("anrn").value.replace(/\s+/g," ").trim();
  if(!from){anMsg("Выбери группу, которую нужно объединить.",1);return}
  if(!entered){anMsg("Впиши название группы, с которой объединить (например 11вв) — она уже должна быть в списке.",1);return}
  var to=anGName(entered),tg=GR.filter(function(g){return!isDeleted(g)&&unN(g)===unN(to)})[0];
  if(!tg){anMsg("Группы «"+to+"» нет в списке. Объединять можно только с существующей группой; для нового названия нажми «Переименовать».",1);return}
  if(tg===from){anMsg("Это та же самая группа.",1);return}
  if(!(await askConfirm("Объединить «"+from+"» с «"+tg+"»?\n\nПреподаватели, закрепления и нагрузка «"+from+"» перейдут к «"+tg+"». Пары перенесутся только по предметам, которых у «"+tg+"» ещё нет. Группа «"+from+"» будет убрана из списка.")))return;
  var r=anMergeGroups(from,tg);
  if(!r){anMsg("Не удалось объединить группы.",1);return}
  $("anrn").value="";anRenameFill();
  anMsg("«"+from+"» объединена с «"+tg+"»: пар перенесено — "+r.moved+(r.skipped?", пропущено (предмет уже есть или наложение) — "+r.skipped:"")+".");
};
try{combo($("anro"))}catch(e){if(window.console)console.error(e)}/* выбор записи с поиском — как «Преподаватель», «Предмет», «Группы» на вкладке «Расписание» */
$("anrn").addEventListener("input",anRenamePrev);
$("anrt").onchange=anRenameFill;
$("anra").onclick=function(){
  var typ=$("anrt").value,from=$("anro").value,input=$("anrn"),entered=input.value.replace(/\s+/g," ").trim(),to=typ==="teacher"?abbr(entered):typ==="group"?anGName(entered):entered;
  if(!from){anMsg("Выбери запись, которую нужно переименовать.",1);return}
  if(!entered){anMsg("Впиши новое название.",1);return}
  if(typ==="subject"&&subjAll().some(function(x){return x!==from&&x.toLowerCase()===to.toLowerCase()})){anMsg("Предмет с таким названием уже есть.",1);return}
  if(typ==="teacher"&&REF.t.some(function(t){return t.n!==from&&unN(t.n)===unN(to)})){anMsg("Преподаватель с таким именем уже есть.",1);return}
  if(typ==="group"&&GR.some(function(g){return unN(g)===unN(to)})){anMsg("Группа с таким названием уже есть.",1);return}
  var ok=typ==="subject"?anRenameSubject(from,to):typ==="teacher"?anRenameTeacher(from,entered):anRenameGroup(from,to);
  if(!ok){anMsg("Не удалось переименовать запись. Проверь новое название и связанные данные.",1);return}
  input.value="";anRenameFill();anMsg("«"+from+"» переименовано в «"+(typ==="subject"?entered:to)+"».");
};
/* ПЕРЕНОС НА СЛЕДУЮЩИЙ КУРС: БАУ-11ВВ(Шәмкен) → БАУ-21ВВ(Шәмкен); новая группа наследует расписание, преподавателей и закрепления от основной группы нового курса (БАУ-21ВВ, иначе БАУ-21) */
function anSrc(){return $("ang").value||""}/* значения списка — полные названия групп (БАУ-11ВВ(Шәмкен)) */
function anMv(src){
  if(!src)return null;
  var k=src.indexOf("-"),pre=k<0?"":src.slice(0,k+1),n=src.slice(pre.length);
  var m=n.match(/^(\d)(\d*)([^()]*)(\([^)]*\))?$/);if(!m)return null;
  var c=+m[1]+1;if(c>4)return null;/* 11→21, 21→31, 31→41; 41 — выпускной курс */
  var t=pre+c+m[2]+m[3]+(m[4]||""),cand=[];
  if(m[4])cand.push(pre+c+m[2]+m[3]);
  if(m[3])cand.push(pre+c+m[2]);
  return{t:t,c:cand};
}
function anBase(r){for(var i=0;i<r.c.length;i++)if(GR.indexOf(r.c[i])>=0&&!isDeleted(r.c[i]))return r.c[i];return""}
function anMvFill(){
  var t=$("anmt");if(!t)return;
  var r=anMv(anSrc());
  if(!r){t.textContent="";return}
  var b=anBase(r);t.textContent="→ "+r.t+(b?" (наследует от "+b+")":" (основной группы нового курса нет)");
}
function anMove(){
  var src=anSrc(),r=anMv(src);
  if(!src){anMsg("Выбери специальность и исходную группу.",1);return}
  if(!r){anMsg("Для группы «"+src+"» следующего курса нет (11→21, 21→31, 31→41).",1);return}
  var sp=src.indexOf("-")<0?COM:specOf(src);
  if(GR.indexOf(r.t)>=0&&!isDeleted(r.t)){anMsg("Группа «"+r.t+"» уже есть.",1);return}
  var base=anBase(r);
  if(!base){anMsg("Нет основной группы нового курса ("+(r.c.join(" или ")||r.t)+"), от которой наследовать. Сначала создай её.",1);return}
  var ng=r.t;
  addGroup(ng);
  if(REF.gnd&&REF.gnd[base]&&!REF.gnd[ng])REF.gnd[ng]=REF.gnd[base].slice();/* выходные дни — как у основной группы нового курса */
  /* расписание: копия занятий основной группы нового курса */
  if(!S.entries.some(function(e){return e.g===ng}))
    S.entries.filter(function(e){return e.g===base}).forEach(function(e){
      S.entries.push({g:ng,s:e.s,tc:e.tc,day:e.day,start:e.start,parts:e.parts.map(function(x){return{t:x.t,n:x.n,r:x.r}})});
    });
  /* преподаватели и закрепление групп за предметами — как у основной группы */
  REF.t.forEach(function(t){
    if(t.g.indexOf(base)>=0&&t.g.indexOf(ng)<0){t.g.push(ng);gSort(t.g);spFromGroups(t)}
    if(t.tg)Object.keys(t.tg).forEach(function(k){var l=t.tg[k];if(l.indexOf(base)>=0&&l.indexOf(ng)<0)l.push(ng)});
  });
  syncTeacherGroups(ng);
  var rm=$("anmx").checked&&src!==ng;
  if(rm)removeGroup(src);
  save();rsave();
  try{renderT();cGroup();grChanged()}catch(e){if(window.console)console.error(e)}
  refreshAll();anRefresh(undefined,sp);
  anMsg("Группа «"+src+"» перенесена: создана «"+ng+"», унаследовано от «"+base+"»"+(rm?", исходная группа убрана.":"."));
}
$("ang").addEventListener("change",anMvFill);$("anma").onclick=anMove;
function anKey(id,btn){$(id).addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();$(btn).click()}})}
$("and").onchange=function(){AN_TOUCH=true;anFill()};
$("ans").onchange=function(){anFill()};
$("anda").onclick=function(){
  var v=$("andn").value.replace(/\s+/g," ").trim();if(!v){anMsg("Впиши название кафедры.",1);return}
  if(REF.d.some(function(x){return x.id===v})){anMsg("Такая кафедра уже есть.",1);return}
  REF.d.push({id:v,specs:[]});$("andn").value="";AN_TOUCH=true;rsave();refreshAll();
  anRefresh(v,"");anMsg("Кафедра «"+v+"» добавлена.");
};
$("ansa").onclick=function(){
  var d=anDept(),v=$("ansn").value.replace(/\s+/g,"").trim();
  if(!d){anMsg("Сначала выбери кафедру.",1);return}
  if(!v){anMsg("Впиши название специальности (например БИС).",1);return}
  if((d.specs||[]).indexOf(v)>=0){anMsg("У кафедры такая специальность уже есть.",1);return}
  if(!d.specs)d.specs=[];d.specs.push(v);$("ansn").value="";rsave();refreshAll();
  anRefresh(d.id,v);anMsg("Специальность «"+v+"» добавлена к кафедре «"+d.id+"».");
};
$("anga").onclick=function(){
  var sp=$("ans").value,v=$("angn").value.trim();
  if(!sp){anMsg("Сначала выбери специальность.",1);return}
  if(!v){anMsg("Впиши номер новой группы (например 51 или 21К), суффикс для дубля (к, вв, с, ск) или имя студента для подгруппы.",1);return}
  var ng=mkGroup(v,sp,$("ang").value);
  if(!ng)return;
  $("angn").value="";
  try{renderT();cGroup();grChanged()}catch(e){if(window.console)console.error(e)}
  anRefresh(undefined,sp);anMsg("Группа «"+ng+"» добавлена.");
};
$("anpa").onclick=function(){
  var v=$("anpn").value.replace(/\s+/g," ").trim(),cr=$("anpc").value;
  if(!v){anMsg("Впиши название предмета.",1);return}
  if(!REF.sbj)REF.sbj=[];
  var ex=subjAll().filter(function(x){return x.toLowerCase()===v.toLowerCase()})[0];
  if(ex)v=ex;else{REF.sbj.push(v);REF.sbj.sort(byr)}
  var dp=anDept();if(dp&&dp.sj&&dp.sj.indexOf(v)<0)dp.sj.push(v);
  if(cr!==undefined&&cr!=="")setCr(v,cr);
  $("anpn").value="";$("anpc").value="";rsave();refreshAll();
  anRefresh();anMsg(ex?"Предмет «"+v+"» уже был в списке"+(cr!==""?" — кредиты обновлены.":"."):"Предмет «"+v+"» добавлен.");
};
$("anta").onclick=function(){
  var d=anDept(),v=$("antn").value.trim();
  if(!v){anMsg("Впиши фамилию и инициалы преподавателя.",1);return}
  if(!d){anMsg("Сначала выбери кафедру преподавателя.",1);return}
  var fl=abbr(v)!==v?v:"";v=abbr(v);
  if(REF.t.some(function(t){return t.n===v})){anMsg("Такой преподаватель уже есть.",1);return}
  var nt={n:v,f:fl,d:d.id,sp:(SF.d===d.id?SF.sp.slice():[]),g:[],s:[]},np=$("antp").value.replace(/\s+/g," ").trim();if(np)nt.pos=np;
  REF.t.push(nt);REF.t.sort(byn);tmAdd(v);/* добавлен вручную: синхронизация со штатом его не удаляет */
  $("antn").value="";$("antp").value="";rsave();refreshAll();
  anRefresh();anMsg("Преподаватель «"+v+"» добавлен на кафедру «"+d.id+"».");
};
anKey("andn","anda");anKey("ansn","ansa");anKey("angn","anga");anKey("anpn","anpa");anKey("antn","anta");anKey("antp","anta");
/* ВЫХОДНЫЕ ДНИ ГРУПП. Группы выбираются как на вкладке «Преподаватели и предметы» («Выбрать группу…», «Убрать группу…», значки групп),
   дни — тем же списком «Дни» (✓ — рабочий день, без галочки — выходной); клик — выбрать или снять день, двойной клик — оставить только этот день.
   Выходные хранятся в REF.gnd = {группа: [номера дней]} (в prepodavateli.xlsx — лист «Выходные групп») и учитываются при расстановке,
   переносе пар, автопересчёте и проверке расписания (см. gOff в groups.js). */
var GDSEL=[];
function gdSpecs(){
  var d=anDept(),sp=[];
  if(d)deptSpecs(d).forEach(function(x){if(sp.indexOf(x)<0)sp.push(x)});
  else REF.d.forEach(function(x){deptSpecs(x).forEach(function(q){if(sp.indexOf(q)<0)sp.push(q)})});
  return sp.filter(function(x){return x!==COM});
}
function gdInScope(g,sp){return g.indexOf("-")<0||sp.indexOf(specOf(g))>=0}
function gdOpt(x){return'<option value="'+esc(x)+'">'+esc(x)+"</option>"}
function gdFill(){
  var n=$("gdn"),x=$("gdx");if(!n||!x)return;
  var sp=gdSpecs(),nu={},full=[];
  sp.forEach(function(s){numbersOf(s).forEach(function(k){nu[k]=1});groupsOf(s).forEach(function(g){full.push(g)})});
  commonGroups().forEach(function(k){nu[k]=1});
  n.innerHTML='<option value="">Выбрать группу…</option>'+Object.keys(nu).sort(gcmp).map(gdOpt).join("")+(full.length?'<optgroup label="Группа целиком">'+full.map(gdOpt).join("")+"</optgroup>":"");
  n.value="";
  GDSEL=GDSEL.filter(function(g){return GR.indexOf(g)>=0&&!isDeleted(g)});
  var m={};GDSEL.forEach(function(g){var k=tgNumOf(g);m[k]=1;var b=k.split("(")[0];if(b)m[b]=1});
  x.innerHTML='<option value="">Убрать группу…</option>'+Object.keys(m).sort(gcmp).map(gdOpt).join("");
  x.value="";
  gdRender();
}
/* выбранный номер добавляет группы с этим номером у специальностей кафедры (кафедра не выбрана — у всех); набранный текст — все подходящие по названию */
function gdAdd(n,exact,q){
  var sp=gdSpecs(),ex={},gl=[],qn=exact?"":gNorm(q||"");
  GR.forEach(function(g){if(!isDeleted(g))ex[g]=1});
  if(ex[n]&&n.indexOf("-")>=0){/* выбрана группа целиком (БАУ-11) */
    if(qn&&gNorm(n).indexOf(qn)===0)Object.keys(ex).forEach(function(g){if(gNorm(g).indexOf(qn)===0&&gdInScope(g,sp))gl.push(g)});
    else gl.push(n);
  }else{
    var ok=function(rest){
      if(!qn)return rest===n;
      var r=gNorm(rest);if(r.indexOf(qn)!==0)return false;
      return!(/[0-9]$/.test(qn)&&/[a-zа-я]/.test(r.charAt(qn.length)));/* набрано число (11) — не берём 11ВВ, 11К…, только 11 и 11(…) */
    };
    Object.keys(ex).forEach(function(g){
      if(g.indexOf("-")<0){if(n.indexOf("-")<0&&ok(g))gl.push(g);return}
      sp.forEach(function(x){var pf=x+"-";if(g.indexOf(pf)===0&&ok(g.slice(pf.length)))gl.push(g)});
    });
  }
  if(!gl.length){anMsg("Такой группы нет. Выбери другую кафедру или создай группу выше.",1);return}
  gl.forEach(function(g){if(GDSEL.indexOf(g)<0)GDSEL.push(g)});gSort(GDSEL);
  anMsg("");gdFill();
}
/* «Убрать группу…»: из выбора уходят все группы, номер которых начинается с выбранного */
function gdDel(v,exact,q){
  var qx=gNorm(exact?v:(q||v));if(!qx)return;
  GDSEL=GDSEL.filter(function(g){return gNorm(tgNumOf(g)).indexOf(qx)!==0});
  gdFill();
}
function gdDayBuild(){
  var sw=$("gdsw");if(!sw)return;
  var mk='<span style="display:inline-block;width:18px;color:var(--ac)"></span>';
  sw.innerHTML='<div class="cbw dsw" style="min-width:150px"><button type="button" class="g dbtn" style="text-align:left" title="Выбери дни: клик — выбрать или снять день, двойной клик — оставить только этот день">Все дни \u25be</button><div class="cbl dlist" hidden>'
   +'<div class="o dall" style="user-select:none" title="Выбрать все дни">'+mk+'Все дни</div>'
   +DN.slice(0,S.days).map(function(x,j){return'<div class="o dopt" data-d="'+j+'" style="user-select:none">'+mk+x+"</div>"}).join("")
   +"</div></div>";
}
/* галочки и подпись кнопки: ✓ у дня, если он рабочий у ВСЕХ выбранных групп */
function gdDayMarks(){
  var sw=$("gdsw");if(!sw)return;
  var has=GDSEL.length>0,cw=[],j;
  for(j=0;j<S.days;j++)if(has&&GDSEL.every(function(g){return!gOff(g,j)}))cw.push(j);
  var all=!has||cw.length===S.days;
  Array.prototype.forEach.call(sw.querySelectorAll(".dopt"),function(o){var on=!has||cw.indexOf(+o.dataset.d)>=0;o.classList.toggle("cur",on);o.firstChild.textContent=on?"\u2713":""});
  var da=sw.querySelector(".dall");if(da){da.classList.toggle("cur",all);da.firstChild.textContent=all?"\u2713":""}
  var b=sw.querySelector(".dbtn");
  if(b){
    b.textContent=(all?"Все дни":(cw.length?cw.map(function(k){return DN[k]}).join(", "):"Нет дней"))+" \u25be";
    b.disabled=!has;b.style.opacity=has?"":".55";
    b.title=has?"Выбери дни: клик — выбрать или снять день, двойной клик — оставить только этот день":"Сначала выбери группы";
  }
  if(!has){var l=sw.querySelector(".dlist");if(l)l.hidden=true}
}
function gdRender(){
  var ch=$("gdch"),as=$("gdas");if(!ch||!as)return;
  ch.innerHTML=GDSEL.length?GDSEL.map(function(g){
    var l=gOffList(g);
    return'<span class="chip" data-g="'+esc(g)+'">'+esc(g)+(l.length?" <em>вых.: "+esc(l.map(function(j){return DN[j]}).join(", "))+"</em>":"")+' <b data-x="'+esc(g)+'" title="Убрать группу из выбора">\u00d7</b></span>';
  }).join(""):'<span class="mu">Выбери группу — затем отметь дни: у выбранных групп в снятые дни занятий не будет</span>';
  var set=Object.keys(REF.gnd||{}).filter(function(g){return gOffList(g).length&&GR.indexOf(g)>=0&&!isDeleted(g)}).sort(gcmp);
  as.innerHTML=set.length?'<span class="mu" style="margin-right:6px">Выходные заданы:</span>'+set.map(function(g){
    return'<span class="chip" data-gs="'+esc(g)+'" title="Нажми, чтобы выбрать группу и изменить её дни">'+esc(g)+" <em>"+esc(gOffList(g).map(function(j){return DN[j]}).join(", "))+'</em> <b data-gc="'+esc(g)+'" title="Снять выходные у группы">\u00d7</b></span>';
  }).join(""):"";
  gdDayMarks();
}
function gdChanged(){rsave();gdRender()}
/* день d: если он рабочий у всех выбранных групп — делаем выходным у всех, иначе — рабочим у всех (остальные дни не трогаем) */
function gdToggle(d){
  if(!GDSEL.length)return;
  var allWork=GDSEL.every(function(g){return!gOff(g,d)});
  GDSEL.forEach(function(g){var l=gOffList(g).filter(function(x){return x!==d});if(allWork)l.push(d);gOffSet(g,l)});
  gdChanged();
}
function gdOnly(d){
  if(!GDSEL.length)return;
  GDSEL.forEach(function(g){var l=[];for(var j=0;j<S.days;j++)if(j!==d)l.push(j);gOffSet(g,l)});
  gdChanged();
}
function gdAllDays(){if(!GDSEL.length)return;GDSEL.forEach(function(g){gOffSet(g,[])});gdChanged()}
(function(){
  if(!$("gdn")||!$("gdsw"))return;
  try{combo($("gdn"),240);combo($("gdx"),240);tgWire($("gdn"));tgWire($("gdx"))}catch(e){if(window.console)console.error(e)}
  gdDayBuild();
  $("gdn").onchange=function(){var v=this.value,ex=!!this._exact,q=this._q||"";this._exact=false;this._q="";this.value="";if(v)gdAdd(v,ex,q)};
  $("gdx").onchange=function(){var v=this.value,ex=!!this._exact,q=this._q||"";this._exact=false;this._q="";this.value="";if(v)gdDel(v,ex,q)};
  $("gdall").onclick=function(){var sp=gdSpecs();GR.forEach(function(g){if(!isDeleted(g)&&gdInScope(g,sp)&&GDSEL.indexOf(g)<0)GDSEL.push(g)});gSort(GDSEL);gdFill()};
  $("gdnone").onclick=function(){GDSEL=[];gdFill()};
  $("gdsw").addEventListener("click",function(e){
    var btn=e.target.closest&&e.target.closest(".dbtn");
    if(btn){
      if(btn.disabled)return;
      var l=btn.parentNode.querySelector(".dlist"),was=l.hidden;
      Array.prototype.forEach.call(document.querySelectorAll(".dlist"),function(x){x.hidden=true});l.hidden=!was;return;
    }
    if(e.target.closest&&e.target.closest(".dall")){gdAllDays();return}
    var o=e.target.closest&&e.target.closest(".dopt");if(o)gdToggle(+o.dataset.d);
  });
  $("gdsw").addEventListener("dblclick",function(e){var o=e.target.closest&&e.target.closest(".dopt");if(!o)return;e.preventDefault();gdOnly(+o.dataset.d)});
  $("gdch").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-x]");if(!b)return;
    var g=b.getAttribute("data-x");GDSEL=GDSEL.filter(function(x){return x!==g});gdFill();
  });
  $("gdas").addEventListener("click",function(e){
    var c=e.target.closest&&e.target.closest("[data-gc]");
    if(c){var g=c.getAttribute("data-gc");gOffSet(g,[]);gdChanged();return}
    var s=e.target.closest&&e.target.closest("[data-gs]");
    if(s){var g2=s.getAttribute("data-gs");if(GDSEL.indexOf(g2)<0){GDSEL.push(g2);gSort(GDSEL)}gdFill()}
  });
})();
(function(){
  if(typeof sfFill==="function"){var _sf=sfFill;sfFill=function(){var r=_sf.apply(this,arguments);try{anFill()}catch(e){}return r}}
  try{combo($("ang"),270)}catch(e){if(window.console)console.error(e)}/* выбор группы с поиском — как в «Преподаватели и предметы» */
  anFill();anRenameFill();
})();
