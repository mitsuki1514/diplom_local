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
}
/* после добавления: обновить все вкладки и фильтр «Расписания» */
function anRefresh(setD,setSp){
  try{renderR();renderG();renderP()}catch(e){if(window.console)console.error(e)}
  try{sfFill();anFill(setD,setSp);render()}catch(e){if(window.console)console.error(e)}
}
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
(function(){
  if(typeof sfFill==="function"){var _sf=sfFill;sfFill=function(){var r=_sf.apply(this,arguments);try{anFill()}catch(e){}return r}}
  try{combo($("ang"),270)}catch(e){if(window.console)console.error(e)}/* выбор группы с поиском — как в «Преподаватели и предметы» */
  anFill();
})();
