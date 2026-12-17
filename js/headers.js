/* РАСПОЗНАВАНИЕ ФАЙЛОВ ПО НАЗВАНИЯМ СТОЛБЦОВ. Имя файла не важно: что это за файл (расписание групп, справочник преподавателей,
   список групп, список предметов, расписание преподавателей, выписка, штат), определяется по строке заголовков внутри Excel.
   Столбцы тоже ищутся по названию, а не по номеру — порядок столбцов и лишние столбцы не мешают.
   Подключается после common.js, до groups.js. Функции tplIs / staffIs вызываются уже во время работы (они объявлены в files.js / staff.js). */
function hdN(x){return String(x==null?"":x).replace(/\s+/g," ").trim().toLowerCase().replace(/ё/g,"е")}
function hdRows(wb,n){return XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:""})}
/* ищет в первых 15 строках строку заголовков, где есть ВСЕ столбцы из spec ({ключ: RegExp}); возвращает {i: номер строки, c: {ключ: номер столбца}} */
function findHdr(rows,spec){
  var lim=Math.min(rows.length,15);
  for(var i=0;i<lim;i++){
    var h=(rows[i]||[]).map(hdN),c={},ok=true;
    for(var k in spec){
      var j=-1;for(var q=0;q<h.length;q++)if(spec[k].test(h[q])){j=q;break}
      if(j<0){ok=false;break}c[k]=j;
    }
    if(ok)return{i:i,c:c};
  }
  return null;
}
/* необязательные столбцы: номер столбца по названию или -1 */
function hdCols(rows,h,opt){
  var hh=(rows[h.i]||[]).map(hdN),c=Object.assign({},h.c);
  for(var k in opt){if(c[k]!=null)continue;var j=-1;for(var q=0;q<hh.length;q++)if(opt[k].test(hh[q])&&!used(q)){j=q;break}c[k]=j}
  function used(q){for(var k in h.c)if(h.c[k]===q)return true;return false}
  return c;
}
function hdCell(r,j){return j==null||j<0||!r||r[j]==null?"":r[j]}
/* первый лист книги, в котором есть строка заголовков со столбцами spec: {rows,h,name} или null */
function hdSheet(wb,spec,ok){
  for(var k=0;k<wb.SheetNames.length;k++){
    var n=wb.SheetNames[k],rows=hdRows(wb,n),h=findHdr(rows,spec);
    if(h&&(!ok||ok(rows,h)))return{rows:rows,h:h,name:n};
  }
  return null;
}
/* ВСЕ листы книги, в которых есть строка заголовков со столбцами spec (в файле данные могут лежать на нескольких листах) */
function hdSheets(wb,spec,ok){
  var out=[];
  wb.SheetNames.forEach(function(n){var rows=hdRows(wb,n),h=findHdr(rows,spec);if(h&&(!ok||ok(rows,h)))out.push({rows:rows,h:h,name:n})});
  return out;
}
/* столбцы, по которым узнаётся каждый вид файла */
var HD={
  sched:{g:/^групп[аы]?$/,d:/^день/,p:/^пара/,t:/^тип/,s:/^предмет/,tc:/^преподават/},
  ref:{d:/^кафедр/,n:/^преподават/,s:/^предметы$/},
  deps:{id:/^кафедр/,sp:/^образовательные программы/},
  subj:{s:/^предмет$/,cr:/^кредит/},
  gr:{g:/^групп[аы]?$/},
  grs:{s:/^предмет/,n:/номера групп/}
};
function hdNon(r){return(r||[]).filter(function(x){return String(x==null?"":x).trim()}).length}
/* лист со списком групп: один-два столбца, «Группа» */
function hdIsGr(rows,h){return hdNon(rows[h.i])<=2}
/* расписание преподавателей: заголовок «дни недели | время | фамилии…» */
function hdIsTch(rows){
  var lim=Math.min(rows.length,8);
  for(var i=0;i<lim;i++){var h=(rows[i]||[]).map(hdN);if(h.length>2&&/^дни/.test(h[0])&&/^время/.test(h[1]))return true}
  return false;
}
/* вид книги: sched | ref | subj | gr | tch | tpl (выписка) | staff (штат) | "" (не распознан) */
function bookRole(wb){
  if(typeof staffIs==="function"&&staffIs(wb))return"staff";
  var hit={};
  wb.SheetNames.forEach(function(n){
    var rows=hdRows(wb,n),h;
    if(typeof tplIs==="function"&&tplIs(rows))hit.tpl=1;
    else if(findHdr(rows,HD.sched))hit.sched=1;
    else if(findHdr(rows,HD.ref))hit.ref=1;
    else if(findHdr(rows,HD.subj))hit.subj=1;
    else if(hdIsTch(rows))hit.tch=1;
    else if((h=findHdr(rows,HD.gr))&&hdIsGr(rows,h))hit.gr=1;
  });
  if(hit.tch&&!hit.sched&&typeof gridIsGroups==="function"&&wb.SheetNames.some(function(n){return gridIsGroups(hdRows(wb,n))}))hit.sched=1;/* сетка «дни | время | группы» — расписание групп */
  return hit.tpl?"tpl":hit.sched?"sched":hit.ref?"ref":hit.subj?"subj":hit.tch?"tch":hit.gr?"gr":"";
}
/* просмотр папки: для каждого вида файла берётся самый свежий подходящий файл */
var ROLE_RU={sched:"расписание групп",ref:"справочник преподавателей",subj:"предметы",gr:"группы",tch:"расписание преподавателей"};
async function scanDir(dir){
  var res={dups:[]};
  if(!window.XLSX)return res;
  for await(var en of dir.values()){
    if(en.kind!=="file"||!/\.xlsx?$/i.test(en.name)||en.name.charAt(0)==="~")continue;
    try{
      var f=await en.getFile();if(!f.size)continue;
      var buf=await f.arrayBuffer(),role=bookRole(XLSX.read(buf,{type:"array"}));
      if(!ROLE_RU[role])continue;
      var cur=res[role],x={h:en,f:f,buf:buf,name:en.name};
      if(!cur)res[role]=x;
      else if(f.lastModified>cur.f.lastModified){res.dups.push(cur.name);res[role]=x}
      else res.dups.push(en.name);
    }catch(e){}
  }
  return res;
}
