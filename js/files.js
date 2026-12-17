/* ВКЛАДКА «Файлы»: выбор папки, общие функции работы с файлами (сохранение, хранилище дескрипторов),
   импорт нагрузки и «выписок» кафедр, автозагрузка. */
/* ===== Excel ===== */
function saveFile(name,data,type){
  function legacy(){var b=new Blob([data],{type:type}),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},1000)}
  function viaClaude(){
    if(window.claude&&claude.use){
      claude.use("downloads").then(function(d){
        if(!d){legacy();return}
        d.save({filename:name,data:data}).catch(function(e){if(!e||e.code!=="declined")askAlert("Не удалось сохранить файл"+(e&&e.message?": "+e.message:""))});
      }).catch(legacy);
    }else legacy();
  }
  if(window.showSaveFilePicker){
    (async function(){
      try{
        var ext=name.split(".").pop(),acc={};acc[String(type).split(";")[0]]=["."+ext];
        var h=await showSaveFilePicker({id:"schedlast",suggestedName:name,types:[{description:ext.toUpperCase()+" файл",accept:acc}]});
        var w=await h.createWritable();await w.write(data);await w.close();
      }catch(e){if(e&&e.name==="AbortError")return;viaClaude()}
    })();
    return;
  }
  viaClaude();
}
/* три файла (расписание, преподаватели, группы) должны быть разными */
async function sameAs(h,list){for(var i=0;i<list.length;i++){var o=list[i];if(o&&o!==h&&o.isSameEntry){try{if(await o.isSameEntry(h))return true}catch(e){}}}return false}
var SAME_MSG="Этот файл уже занят другим разделом. Расписание групп, расписание преподавателей, справочник преподавателей, список групп и список предметов хранятся в пяти разных файлах — выбери другое имя.";
/* автосвязь с файлом: чтение при открытии, запись при каждом изменении */
var _idb=null;
function idb(cb){
  if(_idb)return cb(_idb);/* соединение открывается один раз */
  try{var r=indexedDB.open("schedb",1);r.onupgradeneeded=function(){r.result.createObjectStore("h")};
    r.onsuccess=function(){_idb=r.result;_idb.onclose=function(){_idb=null};_idb.onversionchange=function(){try{_idb.close()}catch(e){}_idb=null};cb(_idb)};
    r.onerror=function(){cb(null)}}catch(e){cb(null)}
}
function hGet(cb,k){idb(function(db){if(!db)return cb(null);try{var q=db.transaction("h").objectStore("h").get(k||"f");q.onsuccess=function(){cb(q.result||null)};q.onerror=function(){cb(null)}}catch(e){cb(null)}})}
function hSet(v,k){idb(function(db){if(db)try{db.transaction("h","readwrite").objectStore("h").put(v,k||"f")}catch(e){}})}
/* ===== загрузка нагрузки кафедры из Excel (колонки: Группа, ПЛАТОН, РЕАЛ, ДИСЦИПЛИНА КАЗ, ДИСЦИПЛИНА РУС, ГРУППЫ, КР, … ) ===== */
/* ===== «НЕ ПОПАЛО В ИМПОРТ»: ячейки, не похожие на «Фамилия И.О.» (столбцы ПЛАТОН / РЕАЛ), и названия групп, которые не распознались.
   После импорта они показываются в окне; там их можно поправить и добавить в список преподавателей или групп. Добавленное запоминается
   (текст из выписки → имя в справочнике), поэтому следующие импорты узнают такие ячейки сами. ===== */
var UN_KEY="unmalias1",_unM=null,UN_SHOW=false;
/* окно «Не попало в импорт» после «Импорт из папки проекта» / «Переподключить папку»: ждём, пока закончатся загрузки выписок и штата, затем показываем */
var UN_LAST_KEY="unlast1";
/* результат последнего импорта запоминается (в браузере) — кнопка «Не попало в импорт» на вкладке «Файлы» показывает его снова */
function unRemember(list){try{localStorage.setItem(UN_LAST_KEY,JSON.stringify({t:Date.now(),list:list||[]}))}catch(e){}unBtn()}
function unPending(){
  var o=null;try{o=JSON.parse(localStorage.getItem(UN_LAST_KEY)||"null")}catch(e){}
  if(!o||!o.list)return{has:false,t:0,list:[]};
  var seen={},out=[];
  o.list.forEach(function(x){
    var k=x.kind+"|"+unN(x.text);if(seen[k])return;seen[k]=1;
    if(unAlias(x.kind,x.text))return;/* уже добавлено через окно */
    if(x.kind==="g"&&GR.indexOf(x.text)>=0&&!isDeleted(x.text))return;
    if(x.kind==="t"&&REF.t.some(function(t){return t.n===x.text}))return;
    out.push(x);
  });
  return{has:true,t:o.t,list:out};
}
function unBtn(){
  var b=document.getElementById("unb");if(!b)return;
  var p=unPending();b.textContent="Не попало в импорт"+(p.list.length?" ("+p.list.length+")":"");
}
function unReshow(){
  var p=unPending();
  if(!p.has){askAlert("Импорта выписок в этом браузере ещё не было — показывать нечего.");return}
  var when=new Date(p.t).toLocaleString("ru-RU",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"});
  if(!p.list.length){askAlert("В последнем импорте ("+when+") всё распознано или уже добавлено.");return}
  unmatchedDialog(p.list).then(unBtn);
}
function unShowLater(list){
  if(!list||!list.length)return;
  var t0=Date.now(),calm=0,iv=setInterval(function(){
    var busy=_vbusy||(typeof _sbusy!=="undefined"&&_sbusy)||document.querySelector(".modal-ov");
    if(Date.now()-t0<1500)return;
    calm=busy?0:calm+1;
    if(calm>=2||Date.now()-t0>45000){clearInterval(iv);if(!document.querySelector(".modal-ov"))unmatchedDialog(list);else setTimeout(function(){unmatchedDialog(list)},3000)}
  },300);
}
function unMap(){if(!_unM){try{_unM=JSON.parse(localStorage.getItem(UN_KEY)||"{}")||{}}catch(e){_unM={}}}return _unM}
function unN(s){return String(s==null?"":s).replace(/\s+/g," ").trim().toLowerCase()}
function unAlias(k,s){var t=unN(s);return t?(unMap()[k+"|"+t]||""):""}
function unSetAlias(k,s,v){var t=unN(s);if(!t||!v||unN(v)===t)return;unMap()[k+"|"+t]=v;try{localStorage.setItem(UN_KEY,JSON.stringify(unMap()))}catch(e){}}
var GROUP_ALIAS_KEY="groupnamealias1";
function groupAliasText(s){
  var a={};try{a=JSON.parse(localStorage.getItem(GROUP_ALIAS_KEY)||"{}")||{}}catch(e){}
  var keys=Object.keys(a).sort(function(x,y){return y.length-x.length}),v=String(s||"");
  keys.forEach(function(k){var to=a[k],re=new RegExp(k.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"(?![а-яёa-z0-9])","gi");if(to)v=v.replace(re,to)});
  return v;
}
function unGroupName(txt,sp){
  txt=String(txt||"").replace(/_+/g," ").replace(/\s+/g," ").trim();
  var m=/^([А-ЯЁA-Z]{1,5})\s*-\s*(\d{2})(ск|вв|к|с)?(?![а-яёa-z])\s*(.*)$/i.exec(txt);
  if(m){var rest=m[4].replace(/^[\s(]+|[\s)]+$/g,"").replace(/\s+/g," ");return nrm(m[1]+"-"+m[2]+(m[3]||""))+(rest?"("+rest+")":"")}
  return mkGroup(txt,sp,"");/* без кода группы: как поле «Новая группа» на вкладке «Расписание» */
}
function unmatchedDialog(list){
  return new Promise(function(res){
    var map={},items=[];
    (list||[]).forEach(function(x){if(!Array.isArray(x.cols))x.cols=String(x.col||"").split(", ").filter(Boolean)});
    (list||[]).forEach(function(x){var k=x.kind+"|"+unN(x.text);if(map[k]){x.cols.forEach(function(c){if(map[k].cols.indexOf(c)<0)map[k].cols.push(c)});return}
      var o={kind:x.kind,cols:x.cols.slice(),text:x.text,why:x.why,N:x.N,s:x.s||[],g:x.g||[],h:x.h||{},sg:x.sg||{},na:x.na,file:x.file};map[k]=o;items.push(o)});
    if(!items.length){res();return}
    var depts=REF.d.map(function(d){return d.id}),specs=[];REF.d.forEach(function(d){(d.specs||[]).forEach(function(q){if(specs.indexOf(q)<0)specs.push(q)})});specs.push(COM);
    function opts(a,cur){return a.map(function(x){return'<option value="'+esc(x)+'"'+(x===cur?" selected":"")+">"+esc(x)+"</option>"}).join("")}
    var ov=document.createElement("div");ov.className="modal-ov";
    var bx=document.createElement("div");bx.className="modal-bx unm";
    bx.innerHTML='<div class="msg"></div><div class="unl"></div><div class="mu unr"></div><div class="btns"><button class="g" type="button" data-x="a">Отметить все</button><button class="g" type="button" data-x="0">Закрыть</button><button type="button" data-x="1">Добавить отмеченные</button></div>';
    bx.querySelector(".msg").textContent="Не попало в импорт: "+items.length+". Здесь значения из столбца «РЕАЛ», которые не распознаны как имя преподавателя, и названия групп, которые не распознаны. Проверь текст, отметь нужное и добавь в список преподавателей или групп. Остальное будет пропущено.";
    var box=bx.querySelector(".unl"),rowsEl=[];
    function draw(){
      box.textContent="";rowsEl=[];
      [["t","Преподаватели (столбец «РЕАЛ») → список преподавателей"],["g","Группы (столбцы «Группа» / ГРУППЫ) → список групп"]].forEach(function(sec){
        var ls=items.filter(function(x){return x.kind===sec[0]});if(!ls.length)return;
        var h=document.createElement("div");h.className="uh";h.textContent=sec[1];box.appendChild(h);
        ls.forEach(function(it){
          var r=document.createElement("div");r.className="ur";
          var tgt=sec[0]==="t"?'<select class="ut">'+opts(depts,it.N)+"</select>":(it.na?"":'<select class="ut">'+opts(specs,(function(){var p=String(it.text).split("-")[0];return specs.indexOf(p)>=0?p:((REF.d.filter(function(d){return d.id===it.N})[0]||{specs:[]}).specs[0]||COM)})())+"</select>");
          r.innerHTML=(it.na?'<span class="uc"></span>':'<input type="checkbox" class="uk">')+'<input type="text" class="ux"'+(it.na?" disabled":"")+'><span class="mu uc2"></span>'+tgt+'<div class="mu uw"></div>';
          r.querySelector(".ux").value=it.text;
          r.querySelector(".uc2").textContent="["+it.cols.join(", ")+"]";
          var sub=it.s.slice(0,2).join("; ")+(it.s.length>2?" и ещё "+(it.s.length-2):"");
          r.querySelector(".uw").textContent=it.why+(sub?" · предметы: "+sub:"")+(it.g.length?" · группы: "+it.g.slice(0,3).join(", ")+(it.g.length>3?"…":""):"")+(it.file?" · "+it.file:"");
          box.appendChild(r);rowsEl.push({it:it,el:r});
        });
      });
    }
    draw();
    function info(t){bx.querySelector(".unr").textContent=t}
    function close(){ov.remove();try{unBtn()}catch(e){}res()}
    bx.querySelector('[data-x="0"]').onclick=close;
    bx.querySelector('[data-x="a"]').onclick=function(){rowsEl.forEach(function(r){var c=r.el.querySelector(".uk");if(c)c.checked=true})};
    bx.querySelector('[data-x="1"]').onclick=function(){
      var nT=0,nG=0,bad=[],addedG=false;
      rowsEl.slice().forEach(function(r){
        var c=r.el.querySelector(".uk");if(!c||!c.checked)return;
        var it=r.it,txt=r.el.querySelector(".ux").value.replace(/\s+/g," ").trim(),sel=r.el.querySelector(".ut");
        if(!txt){bad.push("пустой текст");return}
        try{
          if(it.kind==="t"){
            var nm=typeof abbr==="function"?abbr(txt):txt,dp=sel?sel.value:it.N;
            var ex=REF.t.filter(function(t){return t.n===nm})[0];
            applyPlan({N:dp,rows:0,addGroups:[],usedGroups:[],skipGroups:[],subjects:[],kzSubjects:[],ruSubjects:[],cr:{},keepAll:true,
              T:[{t:ex||null,n:nm,mode:ex?"merge":"new",s:it.s.slice(),g:it.g.slice(),h:it.h,sg:it.sg}]});
            unSetAlias("t",it.text,nm);unSetAlias("t",txt,nm);nT++;
          }else{
            var g=unGroupName(txt,sel?sel.value:COM);if(!g){bad.push(txt);return}
            addGroup(g);unSetAlias("g",it.text,g);unSetAlias("g",txt,g);nG++;addedG=true;
          }
          items.splice(items.indexOf(it),1);
        }catch(e){if(window.console)console.error(e);bad.push(txt)}
      });
      if(addedG){try{gsave();refreshAll();gsync(true)}catch(e){if(window.console)console.error(e)}}
      info((nT||nG?"Добавлено: преподавателей — "+nT+", групп — "+nG+". ":"")+(bad.length?"Не удалось: "+bad.join(", ")+".":""));
      if(!items.length){setTimeout(close,900);return}
      draw();
    };
    ov.appendChild(bx);document.body.appendChild(ov);
  });
}
function loadPlan(rows,N){
  if(!rows||rows.length<2)return null;
  var hd=rows[0].map(function(x){return String(x==null?"":x).trim().toUpperCase()});
  function ix(n,d){var i=hd.indexOf(n);return i<0?d:i}
  var cG=ix("ГРУППА",0),cP=ix("ПЛАТОН",-1),cR=ix("РЕАЛ",-1),cK=ix("ДИСЦИПЛИНА КАЗ",3),cU=ix("ДИСЦИПЛИНА РУС",4),cL=(function(){for(var q=0;q<hd.length;q++)if(/^ГРУППЫ(\s|\(|$)/.test(hd[q]))return q;return 5})(),cC=ix("КР",6),cN=ix("ПРИМЕЧАНИЕ",10),cLK=ix("ЛК",-1),cPR=ix("ПР",-1),cLB=ix("ЛБ",-1),cS=ix("СЕМЕСТР",-1);
  var dept=REF.d.filter(function(d){return d.id===N})[0];if(!dept)return null;
  var progs={},own={},grSet={};
  REF.d.forEach(function(d){d.specs.forEach(function(x){progs[x]=1})});
  dept.specs.forEach(function(x){own[x]=1});
  GR.forEach(function(g){if(!isDeleted(g))grSet[g]=1});
  var CAN={};Object.keys(grSet).forEach(function(g){CAN[g.toLowerCase()]=g});/* «БМТ-21вв(ловдарь)» и «БМТ-21вв(Ловдарь)» — одна группа */
  function canon(g){var k=g.toLowerCase();return CAN[k]||(CAN[k]=g)}
  /* Название группы распознаётся строго: код «БИС-11» (буквы-две цифры) плюс приписка, написанная слитно (к, с, вв, ск).
     Всё, что стоит после этого — пробел, скобки, номер подгруппы, фамилия («БМТ-31 1 подгруппа», «БМТ-21вв (Антаев, Медет)») —
     это отдельная группа-подгруппа: «БМТ-31(1 подгруппа)», «БМТ-21вв(Антаев)», «БМТ-21вв(Медет)».
     Одиночная приписка через пробел («БМТ-31 к») — та же приписка, что и слитная: «БМТ-31к». */
  function cyr(z){return String(z||"").replace(/c/gi,"\u0441").replace(/k/gi,"\u043a")}/* латинские c / k в приписке группы → кириллические с / к */
  function toks(str){
    str=String(str||"").replace(/_+/g," ").replace(/\s+/g," ").trim();
    var al1=unAlias("g",str);if(al1)return[al1];
    str=groupAliasText(str);al1=unAlias("g",str);if(al1)return[al1];
    var out=[],str=String(str||"").replace(/([А-ЯЁA-Z]{1,5})\s*-\s*(?=\d{2})/gi,"$1-"),ms=[],m;/* «БЭ-11_с___» → «БЭ-11 с», «БМШ - 11с» → «БМШ-11с» */
    function put(g){g=canon(g);if(out.indexOf(g)<0)out.push(g)}
    function note(z){return /^\d+\s*ч$/i.test(z)||/^\d+\s*кр(\s*[-,]\s*\d+\s*ч?)?$/i.test(z)}/* «(1ч)», «(5кр-23ч)» — часы/кредиты, а не подгруппа */
    /* код группы: буквы, дефис (или пробел, если это известная специальность), две цифры; перед буквами не должно быть буквы/цифры («5кр-23ч» — не группа) */
    var re=/(?<![А-ЯЁA-Zа-яёa-z0-9])([А-ЯЁA-Z]{1,5})([-\s])(\d{2})(?!\d)/gi;
    while((m=re.exec(str))){
      if(m[2]!=="-"&&!progs[nrm(m[1])])continue;
      ms.push({i:m.index,e:re.lastIndex,a:m[1],b:m[3]});
    }
    ms.forEach(function(x,k){
      var lim=k+1<ms.length?ms[k+1].i:str.length,tail=str.slice(x.e,lim),cut=tail.search(/[;\n]/);
      if(cut>=0)tail=tail.slice(0,cut);
      var sf="",sm=/^\s*([cс][kк]|вв|[kк]|[cс])(?![а-яёa-z])/i.exec(tail);
      if(sm){sf=cyr(sm[1]);tail=tail.slice(sm[0].length)}
      var km=sf.toLowerCase()==="с"&&/^\s*[kк](?![а-яёa-z])/i.exec(tail);if(km){sf="ск";tail=tail.slice(km[0].length)}/* «БМТ-11с к» = «БМТ-11ск» */
      var g0=nrm(x.a+"-"+x.b+sf);
      if(!progs[g0.split("-")[0]])return;
      /* сокращённый список «БИС-21, 21с, 11вв»; после номера может стоять подгруппа: «БТТ-11, 11с Абдыш, 21» = БТТ-11, БТТ-11с(Абдыш), БТТ-21 */
      var shg=[],m2;
      while((m2=/^\s*,\s*(\d{1,3})([cс][kк]|вв|[kк]|[cс])?(?![а-яёa-z0-9])/i.exec(tail))){
        tail=tail.slice(m2[0].length);
        var gg=m2[1].length===2?nrm(x.a+"-"+m2[1]+cyr(m2[2])):"",sn=[],pq=/^\s*\(([^()]*)\)/.exec(tail);
        if(pq){tail=tail.slice(pq[0].length);pq[1].split(",").forEach(function(z){z=z.replace(/[_\s]+/g," ").trim();if(z&&!note(z))sn.push(z)})}
        var nm=/^([^,;()]*)/.exec(tail)[1];
        if(nm.trim()&&!/^\s*\d/.test(nm)){tail=tail.slice(nm.length);sn.push(nm.replace(/[()_,.\s]+/g," ").trim())}
        if(gg){if(sn.length)sn.forEach(function(c){shg.push(gg+"("+c+")")});else shg.push(gg)}
      }
      /* подгруппа: скобки и любой другой текст после кода */
      var subs=[],pm=tail.match(/\(([^()]*)\)/g),rest=tail.replace(/\([^()]*\)/g," ").replace(/[()_,.\s]+/g," ").trim();
      if(pm)pm.forEach(function(p){p.slice(1,-1).split(",").forEach(function(z){var c=z.replace(/[_\s]+/g," ").trim();if(c&&!note(c))subs.push(rest?rest+" "+c:c)})});
      else if(rest)subs.push(rest);
      if(pm&&!subs.length&&rest)subs.push(rest);
      if(!subs.length)put(g0);else subs.forEach(function(c){put(g0+"("+c+")")});
      shg.forEach(put);
    });
    return out;
  }
  function nkey(x){return String(x).toLowerCase().replace(/ё/g,"е").replace(/[\s.]/g,"")}
  function fullTeacherName(s){
    var L="А-ЯЁӘІҢҒҮҰҚӨҺA-Z",l="а-яёәіңғүұқөһa-z",m=new RegExp("(["+L+"]["+l+"\\-]+)\\s+(["+L+"]["+l+"\\-]+)(?:\\s+(["+L+"]["+l+"\\-]+))?").exec(String(s||""));
    return m?m[1]+" "+m[2]+(m[3]?" "+m[3]:""):"";
  }
  /* Из «РЕАЛ» автоматически принимаются распознанные ФИО; произвольный текст попадёт в «Не попало в импорт». */
  function tnames(str){
    var al0=unAlias("t",str);if(al0)return[al0];
    var raw=String(str==null?"":str).replace(/\s+/g," ").trim(),s=raw.replace(/\([^)]*\)/g," ").replace(/\s+/g," ").trim();
    if(!raw)return[];
    var L="А-ЯЁӘІҢҒҮҰҚӨҺA-Z",l="а-яёәіңғүұқөһa-z",re=new RegExp("(["+L+"]["+l+"\\-]+)\\s+(["+L+"])\\.?\\s*(["+L+"])?\\.?(?!["+l+"])","gi"),out=[],m;
    while((m=re.exec(s))){var nm=m[1]+" "+m[2]+"."+(m[3]?m[3]+".":"");if(out.indexOf(nm)<0)out.push(nm)}
    if(out.length)return out;
    /* Полное ФИО из двух или трёх слов тоже распознаётся автоматически. */
    var fullRe=/^([А-ЯЁӘІҢҒҮҰҚӨҺA-Z][а-яёәіңғүұқөһa-z-]+)\s+([А-ЯЁӘІҢҒҮҰҚӨҺA-Z][а-яёәіңғүұқөһa-z-]+)(?:\s+([А-ЯЁӘІҢҒҮҰҚӨҺA-Z][а-яёәіңғүұқөһa-z-]+))?$/
    var parts=s.split(/[;,\/\n]+/).map(function(x){return x.replace(/\s+/g," ").trim()}).filter(Boolean),full=[];
    parts.forEach(function(x){var q=fullRe.exec(x);if(q)full.push(q[1]+" "+q[2]+(q[3]?" "+q[3]:""))});
    if(parts.length&&full.length===parts.length)return full.filter(function(x,i,z){return z.indexOf(x)===i});
    /* Одна фамилия без инициалов — только если такой преподаватель уже есть в справочнике. */
    var sur={};REF.t.forEach(function(t){sur[String(t.n).split(/[\s.]/)[0].toLowerCase()]=1});
    var known=s.split(/[;\/,]/).map(function(x){return x.replace(/\s+/g," ").trim()}).filter(function(x){return new RegExp("^["+L+"]["+l+"\\-]+$").test(x)&&sur[x.toLowerCase()]});
    return known;
  }
  function findT(nm){
    var k=nkey(nm),ex=REF.t.filter(function(t){return nkey(t.n)===k});if(ex.length)return ex[0];
    if(nm.indexOf(".")>=0){/* «Мусин М.» ↔ «Мусин М.Р.»: фамилия и начало инициалов совпадают */
      var pp=String(nm).trim().split(/[\s.]+/).filter(Boolean),sn=pp[0].toLowerCase().replace(/ё/g,"е"),ini=pp.slice(1).join("").toLowerCase();
      var pc=REF.t.filter(function(t){var q=String(t.n).trim().split(/[\s.]+/).filter(Boolean);return q[0].toLowerCase().replace(/ё/g,"е")===sn&&q.slice(1).join("").toLowerCase().indexOf(ini)===0});
      if(pc.length===1)return pc[0];
      var pd=pc.filter(function(t){return t.d===N});return pd.length===1?pd[0]:null;
    }
    var low=nm.toLowerCase(),c=REF.t.filter(function(t){return t.n.toLowerCase().split(/[\s.]/)[0]===low.split(/[\s.]/)[0]});
    if(c.length===1)return c[0];
    var cd=c.filter(function(t){return t.d===N});return cd.length===1?cd[0]:null;
  }
  var T={},subj={},subjGr={},freeGr={},addG={},skipG={},usedG={},noteRows=0,used=0,UN=[],unK={},PL={};
  /* «ГРУППЫ»: параллельные группы потока; записи с часами «(1ч)», «(4 кр-2ч)» не учитываются */
  function parList(v){
    var spec="",out=[];
    String(v==null?"":v).split(/[,;\n]+(?![^()]*\))/).forEach(function(p){
      p=p.trim().replace(/c/g,"с").replace(/C/g,"С");
      var m=/^([А-ЯЁA-Zт]{1,5})\s*-?\s*(\d{2})/i.exec(p),n;
      if(m){spec=m[1];n=m[2]}else{m=/^(\d{2})(?!\d)/.exec(p);if(!m||!spec)return;n=m[1]}
      var tail=p.slice(m[0].length);if(/\d\s*(ч|кр)/i.test(tail))return;
      var sf=/^\s*(ск|вв|жд|ат|вг|лк|к|с)(?![а-яё])/i.exec(tail),kz=/^\s*(\(к\)|каз)/i.test(sf?tail.slice(sf[0].length):tail);
      out.push((spec+"-"+n+(sf?sf[1]:"")+(kz?"к":"")).toLowerCase());
    });
    return out;
  }
  /* закрепление: группы из столбца «ГРУППЫ» (поток). Записи с часами «(1ч)», «(4 кр-2ч)» не берутся; названия распознаются так же, как группа блока */
  function colGroups(v){
    var t=String(v==null?"":v).trim();if(!t)return[];
    var keep=t.split(/[,;\n]+(?![^()]*\))/).filter(function(p){var m=/^\s*(?:[А-ЯЁA-Z]{1,5}\s*-?\s*)?\d{2}/i.exec(p),tl=m?p.slice(m[0].length):p;return!/\d\s*(ч|кр)/i.test(tl)});
    return toks(keep.join(", "));
  }
  /* то, что в строке не удалось разобрать: kind t — преподаватель, g — группа */
  function addUn(kind,col,text,why,vr,good,r){
    var k=kind+"|"+unN(text),o=unK[k];
    if(!o){o=unK[k]={kind:kind,col:col,text:text,why:why,N:N,s:[],g:[],h:{},sg:{}};UN.push(o)}
    else if(o.col!==col&&String(o.col).indexOf(col)<0)o.col+=", "+col;
    (vr||[]).forEach(function(v){
      if(!v.nm)return;if(o.s.indexOf(v.nm)<0)o.s.push(v.nm);
      var hh=o.h[v.nm]||(o.h[v.nm]={}),sgo=o.sg[v.nm]||(o.sg[v.nm]=[]);
      [["lk",cLK],["pr",cPR],["lb",cLB]].forEach(function(p){if(p[1]<0)return;var x=parseFloat(String(r[p[1]]==null?"":r[p[1]]).replace(",","."));if(x>0)hh[p[0]]=Math.max(hh[p[0]]||0,x)});
      v.g.forEach(function(g){if(sgo.indexOf(g)<0)sgo.push(g)});
    });
    (good||[]).forEach(function(g){if(o.g.indexOf(g)<0)o.g.push(g)});
  }
  /* группы-заголовки блоков своей кафедры: они будут добавлены в список «Группы», значит на них тоже можно закреплять */
  var baseOwn={};for(var i0=1;i0<rows.length;i0++){var rr=rows[i0];if(!rr)continue;var b0=toks(rr[cG])[0];if(b0&&own[b0.split("-")[0]])baseOwn[b0]=1}
  for(var i=1;i<rows.length;i++){
    var r=rows[i];if(!r||!r.some(function(v){return String(v==null?"":v).trim()}))continue;
    if(cP>=0&&String(r[cP]==null?"":r[cP]).trim().toUpperCase()==="ПЛАТОН")continue;/* повторная строка заголовков */
    used++;
    if(cN<r.length&&String(r[cN]==null?"":r[cN]).trim())noteRows++;
    /* каждый столбец проверяется по содержимому: семестр — целое число, названия дисциплин — текст с буквами */
    if(cS>=0){var sv=String(r[cS]==null?"":r[cS]).trim().replace(/\.0+$/,"");if(sv&&!/^\d{1,2}$/.test(sv))continue}
    var base=toks(r[cG])[0]||"",kz=base&&isKzGroup(base);
    /* группа блока («Группа БЭ-11» под ПЛАТОН / РЕАЛ) + закрепление: группы потока из столбца «ГРУППЫ», но только те, что есть в списке «Группы» (gruppy.xlsx) или являются заголовками блоков своей кафедры; остальные в этом столбце игнорируются */
    var gl=base?[base]:[];
    var good=[];gl.forEach(function(g){
      if(own[g.split("-")[0]]){if(!grSet[g])addG[g]=1;good.push(g)}
      else if(grSet[g])good.push(g);else skipG[g]=1;
    });
    if(base&&good.length)colGroups(r[cL]).forEach(function(g){if(good.indexOf(g)<0&&(grSet[g]||baseOwn[g]))good.push(g)});
    /* дисциплина — из «ДИСЦИПЛИНА РУС»; для групп с припиской «к» — из «ДИСЦИПЛИНА КАЗ» (если КАЗ пуст — РУС): выбирается для каждой группы отдельно */
    good.forEach(function(g){usedG[g]=1});
    var gk=good.filter(function(g){return isKzGroup(g)}),gu=good.filter(function(g){return!isKzGroup(g)}),vr=[];
    if(gu.length)vr.push({kz:false,g:gu});if(gk.length)vr.push({kz:true,g:gk});if(!vr.length)vr.push({kz:!!kz,g:[]});
    function okName(x){return/[a-zа-яёәіңғүұқөһ]{2}/i.test(x)&&!/^[\d\s.,]+$/.test(x)?x:""}
    var sK=okName(String(r[cK]==null?"":r[cK]).trim()),sU=okName(String(r[cU]==null?"":r[cU]).trim());
    vr.forEach(function(v){v.nm=tplSubj(((v.kz?(sK||sU):sU)).replace(/\s+/g," ").trim())});
    vr.forEach(function(v){
      if(!v.nm)return;
      var o=subj[v.nm]||(subj[v.nm]={cr:{}});if(v.kz&&sK&&sK!==sU)o.kz=1;if(!v.kz)o.ru=1;var cr=parseFloat(String(r[cC]==null?"":r[cC]).replace(",","."));
      if(cr>0)o.cr[cr]=(o.cr[cr]||0)+1;
    });
    /* Имя преподавателя берётся только из «РЕАЛ». «ПЛАТОН» — отдельная внешняя связь. */
    var names=tnames(r[cR]);
    /* Группы предмета сохраняются отдельно от преподавателя: в выписке предмет может иметь группы,
       даже если ячейка «РЕАЛ» пустая. Это нужно и для последующего назначения преподавателя. */
    vr.forEach(function(v){
      if(!v.nm||!v.g.length)return;
      var sg=subjGr[v.nm]||(subjGr[v.nm]={});v.g.forEach(function(g){sg[g]=1});
      if(!names.length){var fg=freeGr[v.nm]||(freeGr[v.nm]={});v.g.forEach(function(g){fg[g]=1})}
    });
    /* Нераспознанные непустые значения «РЕАЛ» доступны для ручного решения, даже если у строки нет предмета. */
    var rTx=String(r[cR]==null?"":r[cR]).replace(/\s+/g," ").trim();
    if(rTx&&!names.length)addUn("t","РЕАЛ",rTx,"не распознано как имя преподавателя",vr,good,r);
    /* группа не распознана: пропуск строки */
    if(!good.length){var gTx=String(r[cG]==null?"":r[cG]).replace(/\s+/g," ").trim();if(gTx&&vr.some(function(v){return v.nm}))addUn("g","Группа",gTx.replace(/^группа[\s_]*/i,"").replace(/_+/g," ").trim()||gTx,"не распознано как группа",vr,good,r)}
    names.forEach(function(n0){
      var tl=findT(n0),tn=tl?tl.n:n0,par=parList(r[cL]);
      vr.forEach(function(v){if(!v.nm)return;var m=PL[tn+"\u0001"+v.nm]||(PL[tn+"\u0001"+v.nm]={});v.g.forEach(function(g){m[g]=(m[g]||[]).concat(par)})});
      var t=findT(n0),key=t?"t:"+t.n:"n:"+n0,e=T[key]||(T[key]={t:t,n:t?t.n:n0,f:"",s:{},g:{},h:{},sg:{}}),full=names.length===1?fullTeacherName(r[cR]):"";if(full&&!e.f)e.f=full;
      vr.forEach(function(v){
        if(!v.nm)return;
        e.s[v.nm]=1;if(window.plSet&&cP>=0&&cP!==cR){var pn=tnames(r[cP])[0];if(pn){var pt=findT(pn);plSet(e.n,v.nm,pt?pt.n:pn)}}var hh=e.h[v.nm]||(e.h[v.nm]={}),sgo=e.sg[v.nm]||(e.sg[v.nm]={});
        [["lk",cLK],["pr",cPR],["lb",cLB]].forEach(function(p){if(p[1]<0)return;var x=parseFloat(String(r[p[1]]==null?"":r[p[1]]).replace(",","."));if(x>0)hh[p[0]]=Math.max(hh[p[0]]||0,x)});
        v.g.forEach(function(g){sgo[g]=1});
      });
      good.forEach(function(g){e.g[g]=1});
    });
  }
  Object.keys(skipG).forEach(function(g){var pg=g.split("-")[0],ko=!!progs[pg];UN.push({kind:"g",col:"ГРУППЫ",text:g,why:ko?"группы нет в списке, программа другой кафедры — пропущена":"специальности «"+pg+"» нет ни у одной кафедры — сначала добавь её",N:N,s:[],g:[],h:{},sg:{},na:!ko})});
  var P={pl:PL,unmatched:UN,N:N,rows:used,noteRows:noteRows,addGroups:Object.keys(addG),usedGroups:Object.keys(usedG),skipGroups:Object.keys(skipG),subjects:Object.keys(subj),sg:Object.keys(subjGr).reduce(function(o,n){o[n]=Object.keys(subjGr[n]);return o},{}),freeSg:Object.keys(freeGr).reduce(function(o,n){o[n]=Object.keys(freeGr[n]);return o},{}),kzSubjects:Object.keys(subj).filter(function(n){return subj[n].kz&&!subj[n].ru}),ruSubjects:Object.keys(subj).filter(function(n){return subj[n].ru}),cr:{},crConflict:0,T:[]};
  Object.keys(subj).forEach(function(n){
    var ks=Object.keys(subj[n].cr);if(!ks.length)return;
    ks.sort(function(a,b){return subj[n].cr[b]-subj[n].cr[a]});P.cr[n]=+ks[0];if(ks.length>1)P.crConflict++;
  });
  Object.keys(T).forEach(function(k){
    var e=T[k],mode=!e.t?"new":((e.t.d===N||!e.t.d)?"replace":"merge");
    P.T.push({t:e.t,n:e.n,mode:mode,s:Object.keys(e.s),g:Object.keys(e.g),h:e.h,sg:Object.keys(e.sg).reduce(function(o,k){o[k]=Object.keys(e.sg[k]);return o},{})});
  });
  return P;
}
/* ===== выписка (шаблон): блоки «группа → строки дисциплин»; столбцы ПЛАТОН, РЕАЛ, ДИСЦИПЛИНА КАЗ/РУС, Семестр, ГРУППЫ, КР, ЛК, ПР, ЛБ ===== */
var TPL_H=15;
/* часов за семестр на одну пару в неделю: ЛК 45 / ПР 30 / ЛБ 15 = 3 / 2 / 1 пар в неделю (максимум); не кратное 15 округляется вверх */
/* выписка узнаётся по столбцам «ПЛАТОН» и «Семестр» (строка заголовков может стоять где угодно в первых строках); столбца «Группа» нет — группа стоит отдельной строкой-заголовком блока */
function tplIs(rows){
  var h=findHdr(rows,{p:/^платон$/,sem:/^семестр/});if(!h)return false;
  return!(rows[h.i]||[]).some(function(x){return hdN(x)==="группа"});
}
var TPL_COLS={p:/^платон$/,r:/^реал$/,k:/^дисциплина.*каз|^пән.*каз/,u:/^дисциплина.*рус/,gl:/^группы(\s|\(|$)/,cr:/^кр(едит\S*)?$/,lk:/^лк$|^лекц/,pr:/^пр$|^практ/,lb:/^лб$|^лаб/};
function tplFlat(rows){
  var out=[["Группа","ПЛАТОН","РЕАЛ","ДИСЦИПЛИНА КАЗ","ДИСЦИПЛИНА РУС","ГРУППЫ","КР","ЛК","ПР","ЛБ","СЕМЕСТР"]],base="";
  var h=findHdr(rows,{p:/^платон$/,sem:/^семестр/});if(!h)return out;
  var c=hdCols(rows,h,{r:TPL_COLS.r,k:TPL_COLS.k,u:TPL_COLS.u,gl:TPL_COLS.gl,cr:TPL_COLS.cr,lk:TPL_COLS.lk,pr:TPL_COLS.pr,lb:TPL_COLS.lb});
  for(var i=h.i+1;i<rows.length;i++){
    var r=rows[i]||[];function v(k){return String(hdCell(r,c[k])).trim()}
    var first=String(hdCell(r,c.p)).trim();
    if(first.toUpperCase()==="ПЛАТОН")continue;/* повторная строка заголовков таблицы между блоками групп */
    if(/^группа(\s|_|$)/i.test(first)){base=first;continue}/* «Группа БЭ-11», справа может стоять фамилия студента/куратора */
    if(/^[А-ЯЁA-Z]{1,5}[-\s_]*\d{2}[а-яёa-z]{0,3}$/i.test(first)&&!v("cr")){base=first;continue}/* заголовок блока без слова «Группа» («БМ-21с») */
    var disc=v("k")||v("u");
    if(!disc){/* строка без дисциплины: заголовок блока («Группа БЭ-11», рядом могут стоять фамилия куратора и пр.) или мусор */
      var ht="";for(var j=0;j<r.length;j++){var tx=String(r[j]==null?"":r[j]).trim();if(tx){ht=tx;break}}
      if(ht&&(/^группа(\s|_|$)/i.test(ht)||/[А-ЯЁA-Z]{1,5}[-\s_]*\d{2}/i.test(ht)))base=ht;
      continue;
    }
    out.push([base,first,v("r"),v("k"),v("u"),v("gl"),v("cr"),v("lk"),v("pr"),v("lb"),v("sem")]);
  }
  return out;
}
/* «Алгоритмы, структуры данных и программирование» ↔ «Алгоритмы, СД и прогр.»: каждое слово сокращения — начало слова полного названия (заглавные 2–3 буквы — первые буквы слов) */
function abMatch(ab,full){
  var STOP={"и":1,"және":1,"в":1,"на":1,"для":1,"русский":1,"орыс":1};
  function tk(x){return String(x).replace(/\./g," ").split(/[\s,]+/).filter(Boolean)}
  var a=tk(ab),f=tk(full).map(function(w){return w.replace(/[()]/g,"").toLowerCase()}),fi=0;
  for(var i=0;i<a.length;i++){
    var o=a[i],t=o.toLowerCase();
    if(o.length>=2&&o.length<=3&&o===o.toUpperCase()&&/[А-ЯЁA-Z]/.test(o)){
      var L=o.length;if(fi+L<=f.length&&f.slice(fi,fi+L).map(function(w){return w.charAt(0)}).join("")===t){fi+=L;continue}
    }
    while(fi<f.length&&STOP[f[fi]]&&f[fi]!==t)fi++;
    if(fi<f.length&&f[fi].indexOf(t)===0)fi++;else return false;
  }
  for(;fi<f.length;fi++)if(!STOP[f[fi]])return false;
  return true;
}
var TPL_ALIAS={"Физическая культура":"Физкультура"};
/* полное название из выписки → принятое сокращение (KNOWN_MERGES), чтобы импорт и очистка списка работали с одним и тем же названием */
function canonSubj(nm){for(var i=0;i<KNOWN_MERGES.length;i++)if(KNOWN_MERGES[i].from.indexOf(nm)>=0)return KNOWN_MERGES[i].to;return nm}
function tplSubj(nm){
  if(!nm)return nm;
  var al=typeof unAlias==="function"?unAlias("s",nm):"";if(al)return canonSubj(al);
  nm=canonSubj(nm);
  var all=subjAll();if(all.indexOf(nm)>=0)return nm;
  if(TPL_ALIAS[nm]&&all.indexOf(TPL_ALIAS[nm])>=0)return TPL_ALIAS[nm];
  var kz=isKzSubj(nm),c=all.filter(function(x){return isKzSubj(x)===kz&&abMatch(x,nm)});
  return c.length===1?c[0]:nm;
}
function tplExtra(t,e,full,mergeGroups){
  Object.keys(e.h||{}).forEach(function(sub){
    var h=e.h[sub],o=(t.ty&&t.ty[sub])||{},ch=false;
    [["Лек","lk"],["Пр","pr"],["Лаб","lb"]].forEach(function(p){
      var v=h[p[1]];if(!(v>0))return;
      o[p[0]]={n:Math.max(1,Math.min(10,Math.ceil(v/TPL_H-1e-9))),r:(o[p[0]]&&o[p[0]].r)||""};ch=true;
    });
    if(ch){if(!t.ty)t.ty={};t.ty[sub]=o}
  });
  if(full)Object.keys(e.sg||{}).forEach(function(sub){
    var l=e.sg[sub];if(!l||!l.length||t.s.indexOf(sub)<0)return;
    if(!t.tg)t.tg={};
    if(mergeGroups)l=(t.tg[sub]||[]).concat(l).filter(function(g,i,a){return a.indexOf(g)===i&&t.g.indexOf(g)>=0});
    /* закрепление хранится всегда, даже если предмет ведётся во всех группах преподавателя (как после кнопки «Выбрать все»): иначе «нет закрепления» означало бы «все группы преподавателя», в том числе добавленные позже из других файлов */
    if(l.length&&l.every(function(g){return t.g.indexOf(g)>=0}))t.tg[sub]=gSort(l.slice());else delete t.tg[sub];
  });
}
function tplDept(rows){/* кафедра, к программам которой относится больше всего блоков файла */
  var cnt={};
  rows.slice(1).forEach(function(r){var m=/(?<![А-ЯЁA-Za-яё0-9])([А-ЯЁA-Z]{1,5})-\d{2}/i.exec(String(r[0]||""));if(!m)return;var p=nrm(m[1]);REF.d.forEach(function(d){if(d.specs.indexOf(p)>=0)cnt[d.id]=(cnt[d.id]||0)+1})});
  var best="",bn=0;Object.keys(cnt).forEach(function(k){if(cnt[k]>bn){bn=cnt[k];best=k}});return best;
}
function applyPlan(P){
  var N=P.N;
  P.addGroups.forEach(addGroup);
  var dept=REF.d.filter(function(d){return d.id===N})[0];
  var have={};subjAll().forEach(function(x){have[x]=1});
  if(!REF.sbj)REF.sbj=[];
  if(dept&&!Array.isArray(dept.sj))dept.sj=[];
  P.subjects.forEach(function(x){if(!have[x]){REF.sbj.push(x);have[x]=1}if(dept&&dept.sj.indexOf(x)<0)dept.sj.push(x)});
  REF.sbj.sort(byr);
  if(!REF.pl)REF.pl={};
  Object.keys(P.pl||{}).forEach(function(k){var m=REF.pl[k]||(REF.pl[k]={});Object.keys(P.pl[k]).forEach(function(g){m[g]=(m[g]||[]).concat(P.pl[k][g]).filter(function(x,i,a){return a.indexOf(x)===i})})});
  if(!REF.sg)REF.sg={};
  Object.keys(P.sg||{}).forEach(function(n){
    var l=P.keepAll?(REF.sg[n]||[]).slice():[];
    (P.sg[n]||[]).forEach(function(g){if(l.indexOf(g)<0)l.push(g)});
    if(l.length)REF.sg[n]=gSort(l);else delete REF.sg[n];
  });
  if(!REF.kzs)REF.kzs={};(P.kzSubjects||[]).forEach(function(n){REF.kzs[n]=1});(P.ruSubjects||[]).forEach(function(n){delete REF.kzs[n]});/* казахские названия, взятые из столбца «ДИСЦИПЛИНА (КАЗ)» */
  if(!REF.cr)REF.cr={};
  Object.keys(P.cr).forEach(function(n){if(P.strict||!REF.cr[n])REF.cr[n]=P.cr[n]});
  var staffNames={};if(typeof staffRoster==="function"){var sr=staffRoster()||[];sr.forEach(function(x){if(x.tn)staffNames[x.tn]=1;if(x.n)staffNames[x.n]=1})}
  function progsOf(gl,extra){var o=(extra||[]).slice();gl.forEach(function(g){var p=g.split("-")[0];if(o.indexOf(p)<0)o.push(p)});return o}
  P.T.forEach(function(e){
    var gl=gSort(e.g.slice()),sl=e.s.slice().sort(byr),t=e.t;
    var teacherName=t?t.n:e.n;if(typeof tmAdd==="function"&&!staffNames[teacherName])tmAdd(teacherName);
    if(e.mode==="new"){var nt={n:e.n,f:e.f||"",d:N,sp:progsOf(gl),g:gl,s:sl};REF.t.push(nt);tplExtra(nt,e,true,!!P.keepAll);return}
    if(e.mode==="replace"&&!P.keepAll){
      if(!t.d)t.d=N;
      if(e.f&&!t.f)t.f=e.f;
      if(sl.length)t.s=sl;
      if(gl.length){t.g=gl;t.sp=progsOf(gl)}
      tplExtra(t,e,true,!!P.keepAll);
      return;
    }
    sl.forEach(function(x){if(t.s.indexOf(x)<0)t.s.push(x)});t.s.sort(byr);
    gl.forEach(function(x){if(t.g.indexOf(x)<0)t.g.push(x)});t.g=gSort(t.g.slice());t.sp=progsOf(gl,t.sp||[]);
    if(!t.d)t.d=N;if(e.f&&!t.f)t.f=e.f;tplExtra(t,e,true,!!(P.keepAll||e.mode==="merge"));
  });
  REF.t.sort(byn);
  pruneAll();
  rsave();renderR();refreshAll();
  rsync(true);psync(true);gsync(true);
  return {RH:!!RH,PH:!!PH,GH:!!GH};
}
function loadPlanText(P){
  var c={replace:0,new:0,merge:0};P.T.forEach(function(e){c[e.mode]++});
  var newSub=0,have={};subjAll().forEach(function(x){have[x]=1});P.subjects.forEach(function(x){if(!have[x])newSub++});
  return "Кафедра «"+P.N+"». Строк в файле: "+P.rows+".\n\n"
    +(P.keepAll?"Преподавателей кафедры дополнить по файлу (предметы и группы добавляются, ничего не удаляется): ":"Преподавателей кафедры обновить по файлу (предметы и группы заменяются): ")+c.replace+"\n"
    +"Добавить новых преподавателей: "+c.new+"\n"
    +"Дополнить преподавателей других кафедр (ничего не удаляется): "+c.merge+"\n"
    +"Новых предметов (названия как в файле): "+newSub+"\n"
    +(Object.keys(P.freeSg||{}).length?"Предметов с группами, но без преподавателя: "+Object.keys(P.freeSg).length+"\n":"")
    +"Новых групп: "+P.addGroups.length+(P.skipGroups.length?"\nГрупп других программ, которых нет в списке, пропущено: "+P.skipGroups.length:"")+"\n"
    +(P.crConflict?"Предметов с разными кредитами в разных строках (взято чаще встречающееся): "+P.crConflict+"\n":"")
    +(P.noteRows?"Строк с пометками «плохо читается / сверить с оригиналом»: "+P.noteRows+"\n":"")
    +"\nПреподаватели кафедры, которых нет в файле, не меняются. Применить?";
}
$("rnl").onclick=function(){$("nlf").click()};
/* ===== папка «расписание» (рядом с Конструктор_расписания.html и папкой «выписки»): сюда после импорта сохраняются gruppy.xlsx, predmety.xlsx, prepodavateli.xlsx, raspisanie2.xlsx (и расписание преподавателей) ===== */
/* ===== выбор папок «расписание» и «выписки»: для обеих папок один и тот же код ===== */
var OUT_DIR="расписание",VYP_DIR="выписки",ROOTH=null;
function hGetP(k){return new Promise(function(r){hGet(r,k)})}
/* окно с кнопкой: showDirectoryPicker можно вызвать только сразу после клика, поэтому, если «свежего» клика уже нет, выбор папки открывается из этого окна */
function pickDirModal(msg){
  return new Promise(function(res){
    var ov=document.createElement("div");ov.className="modal-ov";
    var bx=document.createElement("div");bx.className="modal-bx";
    bx.innerHTML='<div class="msg"></div><div class="btns"><button class="g" type="button" data-x="0">Отмена</button><button type="button" data-x="1">Выбрать папку</button></div>';
    bx.querySelector(".msg").textContent=msg;
    ov.appendChild(bx);document.body.appendChild(ov);
    bx.querySelector('[data-x="0"]').onclick=function(){ov.remove();res({h:null})};
    bx.querySelector('[data-x="1"]').onclick=function(){
      var pr;try{pr=showDirectoryPicker({mode:"readwrite",id:"sched"})}catch(e){ov.remove();res({err:e});return}
      pr.then(function(h){ov.remove();res({h:h})},function(e){ov.remove();res(e&&e.name==="AbortError"?{h:null}:{err:e})});
    };
  });
}
/* выбор папки: сразу по клику (как в «полном» варианте), а если браузер не принимает вызов без свежего клика — через окно с кнопкой */
async function askDir(msg){
  if(!window.showDirectoryPicker)return{err:{name:"",message:"браузер не умеет выбирать папку, нужен Edge или Chrome"}};
  var ua=navigator.userActivation;
  if(!ua||ua.isActive){
    try{return{h:await showDirectoryPicker({mode:"readwrite",id:"sched"})}}
    catch(e){if(e&&e.name==="AbortError")return{h:null};if(!e||e.name!=="SecurityError")return{err:e}}
  }
  return pickDirModal(msg);
}
/* в выбранной папке ищем нужную: сама папка (если так называется), её подпапка с таким именем, иначе выбранная папка как есть */
async function folderIn(h,name){
  if(String(h.name).toLowerCase()===name)return h;
  try{return await h.getDirectoryHandle(name)}catch(e){}
  return h;
}
/* общий выбор для «расписание» и «выписки»: возвращает {root: выбранная папка, dir: найденная папка} или null */
async function chooseFolder(name,msg){
  var r=await askDir(msg);
  if(r.err){askAlert("Не удалось открыть выбор папки"+(r.err.name?" ("+r.err.name+(r.err.message?": "+r.err.message:"")+")":"")+".\nБраузер не разрешает выбирать системные папки целиком (Рабочий стол, Документы, Загрузки) — выбери вложенную папку: саму «"+name+"» или ту, внутри которой она лежит.");return null}
  if(!r.h)return null;
  var d=await folderIn(r.h,name);
  if(d!==r.h){ROOTH=r.h;hSet(r.h,"r")}/* общая папка, где лежат и «расписание», и «выписки» */
  return{root:r.h,dir:d};
}
async function rwOk(h){try{var o={mode:"readwrite"};if(await h.queryPermission(o)==="granted")return true;return (await h.requestPermission(o))==="granted"}catch(e){return false}}
/* подключение папки «расписание»: файлы gruppy / predmety / prepodavateli / raspisanie2 читаются и сохраняются в ней */
async function connectSched(msg){
  var c=await chooseFolder(OUT_DIR,msg||("Выбери папку «"+OUT_DIR+"» (или папку, внутри которой она лежит). В ней хранятся файлы расписания групп, преподавателей, групп и предметов (какой файл чем является, определяется по названиям столбцов)."));
  if(!c)return false;
  if(!(await bindDir(c.dir,true)))return false;
  hSet(c.dir,"d");
  try{hSet(await c.root.getDirectoryHandle(VYP_DIR),"v")}catch(e){}/* если рядом есть «выписки» — запоминаем и её */
  try{hSet(await c.root.getDirectoryHandle("штат"),"s")}catch(e){}/* и «штат» */
  return true;
}
async function ensureOutDir(){
  if(!window.showDirectoryPicker)return true;/* браузер без доступа к папкам: остаётся скачивание файлов */
  if(DIRH&&await rwOk(DIRH))return true;
  /* сначала пробуем уже известную общую папку, потом просим выбрать */
  var cands=[];if(ROOTH)cands.push(ROOTH);
  try{var sr=await hGetP("r");if(sr&&cands.indexOf(sr)<0)cands.push(sr)}catch(e){}
  for(var i=0;i<cands.length;i++){
    try{if(!(await rwOk(cands[i])))continue;var sub=await folderIn(cands[i],OUT_DIR);if(await bindDir(sub,true)){hSet(sub,"d");return true}}catch(e){}
  }
  return await connectSched("Данные сохраняются в папку «"+OUT_DIR+"». Выбери её (или папку, внутри которой она лежит): в ней файлы определяются по названиям столбцов, а недостающие создаются.");
}
/* файл нагрузки (колонки: Группа, ПЛАТОН, …): строки со ВСЕХ листов, где есть такая строка заголовков (повторные заголовки пропускаются) */
function planRowsOfBook(wb){
  var out=null,first=null;
  wb.SheetNames.forEach(function(n){
    var rows=hdRows(wb,n);if(!rows.length)return;
    if(!first)first=rows;
    var h=findHdr(rows,{g:/^группа$/,p:/^платон$/});if(!h)return;
    out=out?out.concat(rows.slice(h.i+1)):rows.slice(h.i);
  });
  return out||first||[];
}
async function importPlanFile(f){
  if(!f)return;
  if(!window.XLSX){askAlert("Библиотека Excel не загрузилась.");return}
  try{
    var wb=XLSX.read(await f.arrayBuffer(),{type:"array"}),rows=planRowsOfBook(wb),tpl=false,N=$("ed2").value;
    var fl=tplRowsOfBook(wb);if(fl){tpl=true;rows=fl;N=tplDept(rows)||N}/* выписка по шаблону — все её листы */
    var P=loadPlan(rows,N);
    if(!P){askAlert("В файле нет данных или кафедра не выбрана.");return}
    if(tpl)P.keepAll=true;/* выписка только дополняет данные */
    if(await askConfirm((tpl?"Шаблон выписки «"+f.name+"».\n":"")+loadPlanText(P))){
      if(!(await ensureOutDir()))return;
      P=loadPlan(rows,N);if(tpl)P.keepAll=true;
      var st=applyPlan(P),miss=[];
      unRemember(P.unmatched||[]);
      if(P.unmatched&&P.unmatched.length)await unmatchedDialog(P.unmatched);
      if(!st.RH)miss.push("справочник преподавателей");if(!st.PH)miss.push("предметы");if(!st.GH)miss.push("группы");
      if(!miss.length)askAlert("Готово. Данные сохранены в папку «"+(DIRH?DIRH.name:OUT_DIR)+"».");
      else if(await askConfirm("Изменения применены, но не подключены файлы: "+miss.join(", ")+".\nСейчас они сохранены только в браузере. Скачать эти файлы как Excel?")){
        if(!st.RH)rDownload();if(!st.PH)pDownload();if(!st.GH)gDownload();
      }
    }
  }catch(e){askAlert("Не удалось прочитать файл нагрузки: "+e.message)}
}
$("nlf").onchange=function(){var f=this.files&&this.files[0];this.value="";importPlanFile(f)};
/* ===== выписки кафедр: все файлы Excel в папке «выписки» (шаблон как «шаблокн выписки.xlsx») ===== */
function vstat(t){var e=$("vk");if(e)e.textContent=t}
function tplRowsOfBook(wb){/* все листы книги, оформленные по шаблону выписки, одним списком */
  var out=null;
  wb.SheetNames.forEach(function(n){
    var rows=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:""});
    if(!tplIs(rows))return;
    var fl=tplFlat(rows);out=out?out.concat(fl.slice(1)):fl;
  });
  return out;
}
function planBrief(P,name){
  var c={replace:0,"new":0,merge:0};P.T.forEach(function(e){c[e.mode]++});
  var have={};subjAll().forEach(function(x){have[x]=1});
  var ns=P.subjects.filter(function(x){return !have[x]}).length;
  var un=Object.keys(P.freeSg||{}).length;
  return "• "+name+" — кафедра «"+P.N+"», строк: "+P.rows+"; преподавателей дополнить: "+(c.replace+c.merge)+", новых: "+c["new"]+"; новых предметов: "+ns+(un?"; предметов с группами без преподавателя: "+un:"")+"; новых групп: "+P.addGroups.length;
}
/* выписки лежат по полугодиям: «выписки/1 Полугодие» и «выписки/2 Полугодие»; номер берётся из заголовка листа на вкладке «Расписание» (I → 1, II → 2) */
function vypHalfNum(){var h="I";try{h=String(xjPeriod().half||"I")}catch(e){}return/^(II|2)$/i.test(h.trim())?"2":"1"}
async function vypSub(d){
  var n=vypHalfNum(),any=false,hit=null;
  try{for await(var en of d.values()){
    if(en.kind!=="directory")continue;
    var m=String(en.name).match(/^\s*(II|I|\d)\D{0,4}полугод/i);if(!m)continue;
    var v=m[1].toUpperCase();v=v==="I"?"1":v==="II"?"2":v;any=true;if(v===n&&!hit)hit=en;
  }}catch(e){}
  return{h:hit,any:any,n:n};
}
async function importExtractsRun(){
  if(!window.XLSX){askAlert("Библиотека Excel не загрузилась.");return}
  var items=[],bad=[],sigs=[],dn="",d=null,hs=null;
  /* читаем список файлов; если папка недоступна (например, сохранённая ссылка устарела) — пробуем следующий вариант */
  async function tryDir(h){if(!h)return false;try{var l=[];for await(var en of h.values()){if(en.kind==="file"&&/\.xlsx$/i.test(en.name)&&en.name.charAt(0)!=="~")l.push(en)}d=h;hs=l;return true}catch(e){return false}}
  async function perm(h){try{var pr=await h.queryPermission({mode:"read"});if(pr!=="granted")pr=await h.requestPermission({mode:"read"});return pr==="granted"}catch(e){return false}}
  async function child(h){try{return await h.getDirectoryHandle(VYP_DIR)}catch(e){return null}}
  /* по кнопке всегда открывается окно выбора папки «выписки» (или папки, где она лежит) */
  /* по кнопке — тот же выбор папки, что и для «расписание» */
  var c=await chooseFolder(VYP_DIR,"Выбери папку «"+VYP_DIR+"» с файлами выписок (или папку, внутри которой она лежит).");
  if(!c)return;
  if(!(await tryDir(c.dir))){askAlert("Не удалось прочитать папку «"+c.dir.name+"».");return}
  hSet(d,"v");
  var dn=d.name,sb=await vypSub(d);
  if(sb.any){
    if(!sb.h){askAlert("В папке «"+d.name+"» нет подпапки «"+sb.n+" Полугодие». Номер полугодия берётся из заголовка расписания на вкладке «Расписание».");return}
    if(!(await tryDir(sb.h))){askAlert("Не удалось прочитать папку «"+sb.h.name+"».");return}
    dn=dn+"/"+sb.h.name;
  }
  hs.sort(function(a,b){return COL_RU.compare(a.name,b.name)});
  if(!hs.length){askAlert("В папке «"+dn+"» нет файлов Excel (.xlsx).");return}
  var items=[],bad=[],sigs=[];
  for(var i=0;i<hs.length;i++){
    try{
      var f=await hs[i].getFile(),wb=XLSX.read(await f.arrayBuffer(),{type:"array"}),fl=tplRowsOfBook(wb);
      if(!fl){bad.push(hs[i].name);continue}
      items.push({name:hs[i].name,rows:fl,N:tplDept(fl)||$("ed2").value});sigs.push(hs[i].name+":"+f.size+":"+f.lastModified);
    }catch(e){bad.push(hs[i].name)}
  }
  if(!items.length){askAlert("В папке «"+dn+"» нет файлов по шаблону выписки (нужны столбцы «ПЛАТОН» и «Семестр»)."+(bad.length?"\nПропущены: "+bad.join(", "):""));return}
  var lines=[];
  items.forEach(function(it){var P=loadPlan(it.rows,it.N);if(P){P.keepAll=true;lines.push(planBrief(P,it.name))}else lines.push("• "+it.name+" — пропущен (нет данных или кафедра не найдена)")});
  if(!(await askConfirm("Папка «"+dn+"»: файлов по шаблону — "+items.length+(bad.length?" (не по шаблону, пропущены: "+bad.join(", ")+")":"")+".\n\n"+lines.join("\n")+"\n\nДанные только добавляются, ничего не удаляется. Применить?")))return;
  if(!(await ensureOutDir()))return;
  var done=0,st=null,unm=[];
  items.forEach(function(it){var P=loadPlan(it.rows,it.N);if(!P)return;P.keepAll=true;st=applyPlan(P);done++;(P.unmatched||[]).forEach(function(x){x.file=it.name;unm.push(x)})});
  unRemember(unm);
  if(unm.length)await unmatchedDialog(unm);
  try{localStorage.setItem(VSIG_KEY,"h"+vypHalfNum()+"|"+sigs.join("|"))}catch(e){}
  vstat("Выписки: папка «"+dn+"», загружено файлов: "+done+", "+new Date().toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"}));
  if(st){var miss=[];if(!st.RH)miss.push("справочник преподавателей");if(!st.PH)miss.push("предметы");if(!st.GH)miss.push("группы");
    if(!miss.length)askAlert("Готово. Загружено файлов: "+done+". Данные сохранены в папку «"+(DIRH?DIRH.name:OUT_DIR)+"».");
    else if(await askConfirm("Загружено файлов: "+done+", но не подключены файлы: "+miss.join(", ")+".\nСейчас они сохранены только в браузере. Скачать эти файлы как Excel?")){
      if(!st.RH)rDownload();if(!st.PH)pDownload();if(!st.GH)gDownload();
    }}
}
/* после загрузки выписок в списке остаются только предметы из выписок (и предметы «социальной» кафедры) */
function vypPrune(keep){
  if(!keep||!Object.keys(keep).length)return;
  var sc=(REF.d||[]).filter(function(x){return x.id===SOC_DEPT})[0],soc={};
  if(sc&&sc.sj)sc.sj.forEach(function(x){soc[x]=1});
  var X={};subjAll().forEach(function(x){if(!keep[x]&&!soc[x])X[x]=1});
  if(!Object.keys(X).length)return;
  REF.sbj=(REF.sbj||[]).filter(function(x){return!X[x]});
  REF.t.forEach(function(t){
    t.s=(t.s||[]).filter(function(x){return!X[x]});
    [t.ty,t.tg].forEach(function(o){if(o)Object.keys(o).forEach(function(k){if(X[k])delete o[k]})});
  });
  REF.d.forEach(function(x){if(x.sj)x.sj=x.sj.filter(function(y){return!X[y]})});
  ["cr","mx","sg","cg"].forEach(function(k){var o=REF[k];if(o)Object.keys(o).forEach(function(n){if(X[n])delete o[n]})});
  try{pruneAll()}catch(e){}
  try{rsave();psync(true);rsync(true);renderR();cGroup();if(!document.getElementById("tabP").hidden)renderP();render()}catch(e){if(window.console)console.error(e)}
}
var _vbusy=false;
async function importExtracts(){if(_vbusy)return;_vbusy=true;try{await importExtractsRun()}finally{_vbusy=false}}
$("vyb").onclick=importExtracts;
/* ===== автозагрузка выписок: при подключении папки (и при каждом открытии страницы) читаем подпапку «выписки», если файлы изменились ===== */
var VSIG_KEY="vypsig8";
/* импорт выписок только загружает данные; пары расставляются кнопкой «Добавить в расписание» */
/* расставляет расписание по нагрузке только что загруженных преподавателей (уже стоящие пары не трогаются) */
async function vypDirSilent(){
  var d=null,need=null;
  try{
    if(DIRH){
      if(String(DIRH.name).toLowerCase()===VYP_DIR)d=DIRH;
      else{try{d=await DIRH.getDirectoryHandle(VYP_DIR)}catch(e){d=null}}
    }
    if(!d){/* общая папка (где страница, «выписки» и «расписание») */
      var rt=ROOTH||await hGetP("r");
      if(rt){var pr=await rt.queryPermission({mode:"read"});if(pr==="granted"){try{d=await rt.getDirectoryHandle(VYP_DIR)}catch(e){d=null}}else need=rt}
    }
    if(!d){
      var sv=await hGetP("v");
      if(sv){var pm=await sv.queryPermission({mode:"read"});if(pm==="granted")d=sv;else if(!need)need=sv}
    }
  }catch(e){d=null}
  if(d){try{var it=d.values();await it.next()}catch(e){d=null}}/* устаревшая ссылка на папку не годится */
  return{d:d,need:need};
}
async function autoImportExtracts(){
  if(_vbusy||!window.XLSX)return;_vbusy=true;
  var showUn=UN_SHOW,unA=[];UN_SHOW=false;/* окно с «не попавшим» — только после кнопок «Импорт из папки проекта» / «Переподключить папку» */
  try{
    var dn="",items=[],sigs=[],notTpl=[],source="";
      var r0=await vypDirSilent(),d=r0.d;
      if(!d){
        var e=$("vk");if(e)e.textContent="Выписки: нет доступа к папке проекта — нажми «Подключить папку «Проекта»» или «Импорт из папки проекта»";
        return;
      }
      var dnm=d.name,sb=await vypSub(d);
      if(sb.any){
        if(!sb.h){vstat("Выписки: в папке «"+d.name+"» нет подпапки «"+sb.n+" Полугодие» (номер берётся из заголовка расписания)");return}
        d=sb.h;dnm=dnm+"/"+d.name;
      }
      dn=dnm;
      var hs=[];
      for await(var en of d.values()){if(en.kind==="file"&&/\.xlsx$/i.test(en.name)&&en.name.charAt(0)!=="~")hs.push(en)}
      hs.sort(function(a,b){return COL_RU.compare(a.name,b.name)});
      for(var i=0;i<hs.length;i++){
        try{
          var f=await hs[i].getFile(),wb=XLSX.read(await f.arrayBuffer(),{type:"array"}),fl=tplRowsOfBook(wb);
          if(!fl){notTpl.push(hs[i].name);continue}
          items.push({name:hs[i].name,rows:fl,N:tplDept(fl)});
          sigs.push(hs[i].name+":"+f.size+":"+f.lastModified);
        }catch(x){notTpl.push(hs[i].name+" (не открылся)")}
      }
      source="local:"+dn;
    if(!items.length){vstat("Выписки: в папке «"+dn+"» нет файлов по шаблону выписки");return}
    if(notTpl.length){vstat("Выписки: данные не обновлены — не все Excel-файлы соответствуют шаблону выписки. Пропущены: "+notTpl.join(", "));return}
    var sig="v11|"+source+"|h"+vypHalfNum()+"|"+sigs.join("|"),prev="";
    try{prev=localStorage.getItem(VSIG_KEY)||""}catch(x){}
    if(prev===sig){var kp={};items.forEach(function(it){var P=loadPlan(it.rows,it.N);if(P)P.subjects.forEach(function(x){kp[x]=1})});vypPrune(kp);vstat("Выписки: папка «"+dn+"», изменений нет (файлов: "+items.length+")");return}
    var ready=[],noDeptN=[];
    items.forEach(function(it){
      var P=loadPlan(it.rows,it.N);
      if(!P||!P.rows||!P.subjects.length){noDeptN.push(it.name+(P?" (не удалось извлечь предметы или группы)":" (кафедра по кодам групп не определена)"));return}
      ready.push({it:it,P:P});
    });
    if(notTpl.length||noDeptN.length){
      vstat("Выписки: данные не обновлены — не все файлы удалось разобрать. Исправь файлы и повтори импорт. Пропущены: "+notTpl.concat(noDeptN).join(", "));
      return;
    }
    if(!ready.length){vstat("Выписки: не найдено выписок с данными для импорта");return}
    var done=0,s0=subjAll().length,sourceSubjects={},freeSubjects={};
    ready.forEach(function(x){
      x.P.subjects.forEach(function(s){sourceSubjects[s]=1});
      Object.keys(x.P.freeSg||{}).forEach(function(s){freeSubjects[s]=1});
    });
    var keep={},keepG={},soc0=(REF.d||[]).filter(function(x){return x.id===SOC_DEPT})[0];
    /* предметы, группы и нагрузка преподавателей берутся ТОЛЬКО из выписок: прежние закрепления сбрасываются (кроме общих предметов кафедры «Социально-гуманитарных дисциплин») */
    if(!REF.sg)REF.sg={};Object.keys(sourceSubjects).forEach(function(s){delete REF.sg[s]});
    REF.t.forEach(function(t){if(soc0&&t.d===SOC_DEPT)return;t.s=[];t.g=[];t.ty={};t.tg={}});
    REF.pl={};
    ready.forEach(function(x){var P=x.P;P.keepAll=true;P.strict=true;P.subjects.forEach(function(s){keep[s]=1});(P.usedGroups||[]).forEach(function(g){keepG[g]=1});(P.addGroups||[]).forEach(function(g){keepG[g]=1});applyPlan(P);done++;(P.unmatched||[]).forEach(function(u){u.file=x.it.name;unA.push(u)})});
    /* группы, которых нет в выписках, убираются (только если загружены все файлы) */
    var gDrop=0;
    if(!notTpl.length&&!noDeptN.length&&Object.keys(keepG).length){
      var gl=GR.filter(function(g){return!isDeleted(g)&&!keepG[g]});
      if(gl.length){
        var gm={};gl.forEach(function(g){gm[g]=1});
        if(!S.deletedGroups)S.deletedGroups=[];
        gl.forEach(function(g){if(S.deletedGroups.indexOf(g)<0)S.deletedGroups.push(g)});
        GR=GR.filter(function(x){return!gm[x]});
        REF.t.forEach(function(t){tClean(t,function(x){return!gm[x]})});
        S.entries=S.entries.filter(function(e){return!gm[e.g]});
        gDrop=gl.length;try{gsave();rsave();save();gsync(true)}catch(e){}
      }
    }
    var sNew=Math.max(0,subjAll().length-s0),bad=notTpl.concat(noDeptN),badTxt=bad.length?"; не загружено: "+bad.join(", "):"";
    vypPrune(keep);
    if(!done){vstat("Выписки: в папке «"+dn+"» найдено файлов: "+items.length+", но ни один не загружен — не определена кафедра (проверь, что специальности групп из файла есть у кафедры)"+badTxt);return}
    try{localStorage.setItem(VSIG_KEY,sig)}catch(x){}
    vstat("Выписки загружены автоматически: папка «"+dn+"», файлов: "+done+(sNew?", новых предметов: "+sNew:"")+(Object.keys(freeSubjects).length?", предметов с группами без преподавателя: "+Object.keys(freeSubjects).length:"")+(gDrop?", убрано групп, которых нет в выписках: "+gDrop:"")+", "+new Date().toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"})+badTxt);
    unRemember(unA);
    if(showUn&&unA.length)unShowLater(unA);
  }catch(e){vstat("Выписки: не удалось прочитать папку"+(e&&e.message?" ("+e.message+")":""))}
  finally{_vbusy=false}
}
/* режим «папка»: один раз выбираем папку «расписание» — какой файл чем является, определяется по названиям столбцов внутри Excel (имя файла не важно).
   Если файла какого-то вида в папке нет, он создаётся под стандартным именем. */
var SCHED_OLD="raspisanie2.xlsx",REF_FILE="prepodavateli.xlsx";
var DIRH=null;
/* файлы расписания групп, справочника преподавателей, предметов и расписания преподавателей — отдельно для каждого полугодия: «расписание/1 Полугодие», «расписание/2 Полугодие»; список групп общий (в самой папке) */
/* имя файла расписания групп: «1 полугодие Расписание 2026-2027 у.г.xlsx» */
function schedName(){var n="1";try{n=vypHalfNum()}catch(e){}var y="";try{y=xjPeriod().yr}catch(e){}return n+" полугодие Расписание "+y+" у.г.xlsx"}
async function halfDirOf(dir){
  var sb=await vypSub(dir);if(sb.h)return sb.h;
  return await dir.getDirectoryHandle(sb.n+" Полугодие",{create:true});
}
async function bindDir(dir,first){
  DIRH=dir;var cur="папка";
  try{
    var wd=dir;try{wd=await halfDirOf(dir)}catch(e){wd=dir}
    var sc=await scanDir(wd),scg=wd===dir?sc:await scanDir(dir),blocked=[],hn=vypHalfNum();
    /* файл нужного вида: найденный по столбцам; если такого нет — стандартное имя (создаётся, если свободно; чужой непустой файл не трогаем) */
    async function pick(role,def){
      var td=role==="gr"?dir:wd,x=(role==="gr"?scg:sc)[role];if(x)return x;
      var h=null;
      /* первое полугодие: файлы, лежавшие раньше прямо в папке «расписание», переносятся в «1 Полугодие» */
      if(role!=="gr"&&wd!==dir&&hn==="1"&&scg[role]){
        try{
          var nh=await wd.getFileHandle(def,{create:true}),w=await nh.createWritable();
          await w.write(scg[role].buf||await scg[role].f.arrayBuffer());await w.close();
          return{h:nh,f:await nh.getFile(),buf:null,name:def};
        }catch(e){}
      }
      try{h=await td.getFileHandle(def)}catch(e){h=null}
      if(h){var f0=await h.getFile();if(f0.size>0){blocked.push(def);return null}return{h:h,f:f0,buf:null,name:def}}
      h=await td.getFileHandle(def,{create:true});
      return{h:h,f:await h.getFile(),buf:null,name:def};
    }
    cur=ROLE_RU.sched;
    var a=await pick("sched",schedName());
    if(a){
      var load=a.f.size>0&&!!window.XLSX;
      if(load&&first&&S.entries.length)load=await askConfirm("В папке уже есть файл расписания групп «"+a.name+"».\nОК — загрузить расписание из него.\nОтмена — перезаписать файл текущим расписанием.");
      if(load){try{apply(parseXlsx(a.buf||await a.f.arrayBuffer()))}catch(e){}}
      /* редактируется найденный файл расписания как есть (в том числе .xls и прежний raspisanie2.xlsx) — новый файл не создаётся */
      FH=a.h;status("Папка «"+dir.name+"»: расписание сохраняется в «"+a.name+"» автоматически");sync(true);
    }
    cur=ROLE_RU.ref;
    var b=await pick("ref",REF_FILE);
    if(b){
      var rl=b.f.size>0&&!!window.XLSX;
      /* названия из predmety.xlsx добавляются до загрузки преподавателей, иначе pruneAll стирает у них предметы */
      var sp=sc.subj;if(rl&&sp&&sp.f.size>0){try{if(!REF.sbj)REF.sbj=[];pParse(sp.buf||await sp.f.arrayBuffer()).sbj.forEach(function(x){if(REF.sbj.indexOf(x)<0)REF.sbj.push(x)})}catch(e){}}
      if(rl&&first)rl=await askConfirm("В папке уже есть справочник преподавателей «"+b.name+"».\nОК — загрузить справочник из него.\nОтмена — перезаписать файл текущим справочником.");
      if(rl){try{applyRef(parseRef(b.buf||await b.f.arrayBuffer()))}catch(e){}}
      RH=b.h;rst("Преподаватели: папка «"+dir.name+"», файл «"+b.name+"» сохраняется автоматически");rsync(true);
    }
    cur=ROLE_RU.gr;
    var c=await pick("gr",GR_FILE);
    if(c){
      var gl=c.f.size>0&&!!window.XLSX;
      if(gl&&first&&GR.length)gl=await askConfirm("В папке уже есть список групп «"+c.name+"».\nОК — загрузить список групп из него.\nОтмена — перезаписать файл текущим списком.");
      var gok=true;
      if(gl){try{gApply(gParse(c.buf||await c.f.arrayBuffer()))}catch(e){gok=false;gstat("Не удалось прочитать «"+c.name+"» в папке: "+(e&&e.message?e.message:"неверный формат")+". Файл не изменён и не подключён.")}}
      if(gok){GH=c.h;gstat("Папка «"+dir.name+"»: группы сохраняются в «"+c.name+"» автоматически");gsync(true)}
    }
    cur=ROLE_RU.subj;
    var d=await pick("subj",PR_FILE);
    if(d){
      var pl=d.f.size>0&&!!window.XLSX,pok=true;
      if(pl){try{pApply(pParse(d.buf||await d.f.arrayBuffer()))}catch(e){pok=false;pstat("Не удалось прочитать «"+d.name+"» в папке: "+(e&&e.message?e.message:"неверный формат")+". Файл не изменён и не подключён.")}}
      if(pok){PH=d.h;pstat("Папка «"+dir.name+"»: предметы сохраняются в «"+d.name+"» автоматически");psync(true)}
    }
    cur=ROLE_RU.tch;
    var e2=await pick("tch",TCH_FILE);
    if(e2){TH=e2.h;tkst("Папка «"+dir.name+"»: расписание преподавателей сохраняется в «"+e2.name+"» автоматически");tsync(true)}
    if(blocked.length||sc.dups.length){
      var m=[];
      if(blocked.length)m.push("файлы с этими именами заняты чем-то другим (по столбцам не похожи на нужные) и не тронуты: "+blocked.join(", "));
      if(sc.dups.length)m.push("есть несколько файлов одного вида — взят самый свежий, остальные не используются: "+sc.dups.join(", "));
      status("Папка «"+dir.name+"»: "+m.join("; "));
    }
    setTimeout(autoImportExtracts,0);
    setTimeout(function(){if(typeof autoImportStaff==="function")autoImportStaff()},200);
    return true;
  }catch(e){
    var nm=e&&e.name||"",locked=/NotReadable|NoModification|InvalidState|Security/i.test(nm);
    status("Не удалось открыть файл («"+cur+"») в папке «"+(dir&&dir.name)+"»"+(nm?" ("+nm+(e.message?": "+e.message:"")+")":"")+"."+(locked?" Возможно, файл открыт в Excel или другой программе — закрой его и подключи папку снова.":""));
    return false;
  }
}
async function pickDir(){
  /* один импорт: папка проекта → «расписание» (подключение), «выписки» и «штат» (загрузка заново) */
  try{localStorage.removeItem(VSIG_KEY);if(typeof STAFF_SIG!=="undefined")localStorage.removeItem(STAFF_SIG)}catch(e){}
  _vbusy=false;if(typeof _sbusy!=="undefined")_sbusy=false;
  UN_SHOW=true;
  var ok=await connectSched("Выбери папку проекта — ту, где лежат index.html и папки «"+OUT_DIR+"», «"+VYP_DIR+"», «штат».");
  if(!ok)UN_SHOW=false;
  if(ok&&typeof autoImportStaff==="function")setTimeout(function(){try{localStorage.removeItem("staffsig1")}catch(e){}_sbusy=false;autoImportStaff()},700);
}
/* отдельной кнопки импорта штата нет: убираем её, если она появилась (остаются только кнопки «Подключить…», когда нужно разрешение) */
(function(){
  var e=document.getElementById("sbtn");if(!e)return;
  function clean(){Array.prototype.forEach.call(e.querySelectorAll("button"),function(b){if(/^Импорт из папки/.test(b.textContent))b.remove()})}
  clean();if(window.MutationObserver)new MutationObserver(clean).observe(e,{childList:true,subtree:true,characterData:true});
})();
$("dirb").onclick=pickDir;
(function(){var r=document.getElementById("dirr");if(!r||document.getElementById("unb"))return;var b=document.createElement("button");b.id="unb";b.type="button";b.className="g";b.title="Показать снова: что не попало в последний импорт выписок";r.parentNode.insertBefore(b,r.nextSibling);b.onclick=unReshow;unBtn()})();
/* переподключение той же папки без окна выбора: берётся запомненная папка, браузеру отправляется только запрос разрешения */
$("dirr").onclick=async function(){
  try{
    var d=await hGetP("d"),root=null;try{root=await hGetP("r")}catch(e){}
    if(!d){askAlert("Папка ещё не подключалась — нажми «Импорт из папки проекта» и выбери её.");return}
    var tg=root||d;
    if(await tg.queryPermission({mode:"readwrite"})!=="granted"&&await tg.requestPermission({mode:"readwrite"})!=="granted")return;
    if(await d.queryPermission({mode:"readwrite"})!=="granted"&&await d.requestPermission({mode:"readwrite"})!=="granted")return;
    try{localStorage.removeItem(VSIG_KEY);if(typeof STAFF_SIG!=="undefined")localStorage.removeItem(STAFF_SIG);localStorage.removeItem("staffsig1")}catch(e){}
    _vbusy=false;if(typeof _sbusy!=="undefined")_sbusy=false;
    if(root)ROOTH=root;
    UN_SHOW=true;
    var ok=await bindDir(d,false);
    if(!ok)UN_SHOW=false;
    if(ok&&typeof autoImportStaff==="function")setTimeout(function(){try{autoImportStaff()}catch(e){}},700);
  }catch(e){if(window.console)console.error(e);askAlert("Не удалось переподключить папку"+(e&&e.message?": "+e.message:"")+". Нажми «Импорт из папки проекта» и выбери её.")}
};
function autoOpenAll(){
  if(!window.showDirectoryPicker){autoOpen0();autoOpenR0();autoOpenG0();autoOpenP0();autoOpenT0();return}
  hGet(async function(d){
    if(!d){autoOpen0();autoOpenR0();autoOpenG0();autoOpenP0();autoOpenT0();return}
    try{
      /* одна кнопка «Подключить папку «Проекта»»: разрешение на папку проекта (где «Расписание», «Выписки», «Штат») покрывает все подпапки */
      var root=null;try{root=await hGetP("r")}catch(e){}
      var okD=await d.queryPermission({mode:"readwrite"})==="granted",okR=!root||await root.queryPermission({mode:"read"})==="granted";
      if(okD&&okR){bindDir(d,false)}
      else{
        var b=document.createElement("button");b.className="g";b.textContent="Подключить папку «Проекта»";
        b.onclick=async function(){try{
          var tg=root||d;
          if(await tg.requestPermission({mode:"readwrite"})!=="granted")return;
          if(await d.queryPermission({mode:"readwrite"})!=="granted"&&await d.requestPermission({mode:"readwrite"})!=="granted")return;
          b.remove();_vbusy=false;if(typeof _sbusy!=="undefined")_sbusy=false;bindDir(d,false);
        }catch(e){}};
        $("lk").textContent="";$("lk").appendChild(b);
      }
    }catch(e){autoOpen0();autoOpenR0();autoOpenG0();autoOpenP0();autoOpenT0()}
  },"d");
}
