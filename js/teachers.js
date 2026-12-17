/* ВКЛАДКА «Для преподавателей»: справочник преподавателей (нагрузка, группы, дни), таблица и печать расписания преподавателей,
   файлы prepodavateli.xlsx и raspisanie_prepodavatelei.xlsx. */
/* занятия преподавателя по предметам: t.ty = {предмет: {Лек:{n:пар в неделю,r:аудитория}, Пр:{...}, Лаб:{...}}}; как набор предметов на вкладке «Расписание» */
/* максимум пар в день у одной группы (по умолчанию) */
/* свой максимум пар в день для предмета (вкладка «Предметы»): REF.mx[предмет] */
/* преподаватель отмечен только в один день недели (вкладка «Преподаватели и предметы» → «Дни») — пары его предмета в этот день не ограничены двумя */
function teacherOneDay(tc){
  var t=REF&&REF.t&&REF.t.filter(function(x){return x.n===tc})[0];if(!t)return false;
  var nd=(t.nd||[]).filter(function(d,i,a){return d>=0&&d<S.days&&a.indexOf(d)===i});
  return S.days-nd.length===1;
}
/* группа, в которой преподаватель ведёт занятия, записывается ему в справочник */
function syncTeacherGroups(g){
  var ch=false;
  S.entries.forEach(function(e){
    if(e.g!==g)return;
    var T=REF.t.filter(function(t){return t.n===e.tc})[0];
    if(T&&T.g.indexOf(g)<0){T.g.push(g);gSort(T.g);spFromGroups(T);ch=true}
  });
  if(ch)rsave();
}
/* закрепление предмета за группами: если у предмета в t.tg есть список групп — предмет ведётся только у них; нет списка — у всех групп преподавателя */
function tgOk(t,x,g){var a=t.tg&&t.tg[x];if(!a||!a.length)return true;var gb=isKzGroup(g)?baseGroup(g).replace(/[\u041aK]$/i,""):g;return a.indexOf(g)>=0||a.indexOf(gb)>=0||a.indexOf(baseGroup(g))>=0}
/* ===== Расписание преподавателей: считается из S.entries, поэтому всегда совпадает с общим расписанием ===== */
function tchData(){
  var cell={},have={},okT=null;
  if(typeof staffRoster==="function"&&staffRoster()){okT={};REF.t.forEach(function(t){okT[t.n]=1})}/* штат загружен: в расписании преподавателей только преподаватели из штата */
  S.entries.forEach(function(e){
    if(!e.tc||(okT&&!okT[e.tc]))return;have[e.tc]=1;
    slots(e).forEach(function(x){
      var k=e.tc+"|"+x.d+"|"+(x.p-1),arr=cell[k]||(cell[k]=[]),key=e.s+"|"+x.t+"|"+(x.r||""),f=arr.filter(function(a){return a.key===key})[0];
      if(f){if(f.g.indexOf(e.g)<0)f.g.push(e.g)}else arr.push({key:key,s:e.s,t:x.t,r:x.r||"",g:[e.g]});
    });
  });
  return{cell:cell,have:have};
}
function tchBlocks(have){
  var l=Object.keys(have).sort(byr);
  return l.length?[{dept:"",name:"Все преподаватели",teachers:l}]:[];
}
function tchCell(list,tn,d,p){
  return list.map(function(a){return'<div class="c"'+(tn!==undefined?' draggable="true" data-t="'+esc(tn)+'" data-d="'+d+'" data-p="'+(p+1)+'" data-s="'+esc(a.s)+'"':"")+'>'+(tn!==undefined?'<span class="rm noprint" data-tr="1" data-t="'+esc(tn)+'" data-d="'+d+'" data-p="'+(p+1)+'" data-s="'+esc(a.s)+'" title="Убрать эту пару">×</span>':"")+esc(a.g.join(", "))+(a.r?" <b>"+esc(a.r)+"</b>":"")+"</div>"}).join("");
}
function tchHead(P,dept){
  return'<div class="xu">"Утверждаю"<br>Проректор по УМР ____________ Имангазинова Д.К.</div><div class="xt">Р А С П И С А Н И Е занятий на '+hfSpan(P.half)+' полугодие '+yrSpan(P.yr)+' уч. год'+(dept?'<br>Кафедра "'+esc(dept)+'"':"")+'</div>';
}
var TSEL="",TMODE="",TDEPT="";
/* режим таблицы: "" — все преподаватели; "dept" — преподаватели кафедры после «Для всей кафедры»; "one" — только выбранный преподаватель */
function tchFilter(l){
  if(TMODE==="dept")return l.filter(function(n){var t=REF.t.filter(function(x){return x.n===n})[0];return t&&(t.d||"")===TDEPT});
  if(TMODE==="one")return l.filter(function(n){return n===SELN});
  return l;
}
function updTB(){var b=$("tbla");if(!b)return;b.textContent=TMODE==="dept"?("Для преподавателя"+(SELN?" «"+SELN+"»":"")):"Для всей кафедры"}
function renderTS(){
  var D=tchData(),bl=tchBlocks(D.have),sel=$("td"),box=$("txw");
  sel.innerHTML=bl.map(function(b){return"<option>"+esc(b.name)+"</option>"}).join("");
  if(!bl.length){box.innerHTML='<p class="mu" style="color:#555;padding:8px">Пока нет занятий: расписание преподавателей появится здесь после того, как занятия будут поставлены в расписание.</p>';return}
  if(!bl.some(function(b){return b.name===TSEL}))TSEL=bl[0].name;
  sel.value=TSEL;
  var b=bl.filter(function(x){return x.name===TSEL})[0],tl=tchFilter(b.teachers),P=xjPeriod();
  if(!tl.length){box.innerHTML='<p class="mu" style="color:#555;padding:8px">У выбранного преподавателя (кафедры) пока нет занятий в расписании.</p>';updTB();return}
  var dm=gDims("txw"),tw=80+dm.rem+dm.cw*tl.length;
  var h='<div class="xh">'+tchHead(P,b.dept)+'</div><table style="table-layout:fixed;width:'+tw+'px;min-width:'+tw+'px"><colgroup><col style="width:34px"><col style="width:'+(46+dm.rem)+'px">'+tl.map(function(){return'<col style="width:'+dm.cw+'px">'}).join("")+'</colgroup><thead><tr><th class="hd">дни неде-ли</th><th class="hd">время</th>'+tl.map(function(t){return'<th class="tpick" data-tn="'+esc(t)+'" style="cursor:pointer" title="Нажми, чтобы открыть этого преподавателя в поле «Преподаватель»">'+esc(t)+"</th>"}).join("")+"</tr></thead><tbody>";
  for(var d=0;d<S.days;d++){
    var lim=dayPairLimit(d);
    for(var p=0;p<lim;p++){
      var tm=String(PT[p]||"").split(":");
      h+='<tr'+(p===0?' class="ds"':"")+">"+(p===0?'<td class="dn" rowspan="'+lim+'"><div>'+DK[d][0]+" - "+DK[d][1]+"</div></td>":"")+'<td class="tm">'+(tm.length>1?tm[0]+" <sup>"+tm[1]+"</sup>":esc(PT[p]||String(p+1)))+"</td>";
      tl.forEach(function(t){var c=D.cell[t+"|"+d+"|"+p];h+='<td data-t="'+esc(t)+'" data-d="'+d+'" data-p="'+(p+1)+'">'+(c?tchCell(c,t,d,p):"")+"</td>"});
      h+="</tr>";
    }
    h+='<tr class="sep"><td colspan="'+(2+tl.length)+'"></td></tr>';
  }
  box.innerHTML=h+"</tbody></table>";
}
/* ===== расписание строится из нагрузки преподавателей: предметы t.s, занятия t.ty, группы из списка групп преподавателя t.g ===== */
/* поток: группы, связанные столбцом «ГРУППЫ» выписки (подгруппы одного кода — вместе) */
function lnkIds(tn,s,gs){
  var L=(REF.pl||{})[tn+"\u0001"+s];if(!L)return null;
  var p={};function bc(g){return g.replace(/\(.*$/,"").trim().toLowerCase()}
  function f(x){if(!p[x])p[x]=x;return p[x]===x?x:(p[x]=f(p[x]))}
  gs.forEach(function(g){(L[g]||[]).forEach(function(c){if(gs.some(function(h){return bc(h)===c}))p[f(bc(g))]=f(c)})});
  return function(g){return L[g]?f(bc(g)):""};
}
function tchPlan(t){
  var items=[],skipped=[];
  t.s.forEach(function(s){
    var cf=t.ty&&t.ty[s],p=cf?tyParts(cf):[],ov=t.tyg&&t.tyg[s];
    if(!p.length&&!ov){skipped.push(s);return}
    var ex=t.tg&&t.tg[s]&&t.tg[s].length;/* группы, закреплённые за предметом вручную или из выписки, берутся как есть: язык по названию предмета не проверяется */
    var gs=t.g.filter(function(g){return!isDeleted(g)&&(ex||isKzSubj(s)===isKzGroup(g))&&tgOk(t,s,g)});
    if(!gs.length&&!t.g.length)gs=subjGroups(s).slice();
    if(SFON){var sc=sfGroupScope();if(sc)gs=gs.filter(function(g){return sc.indexOf(g)>=0});if(!gs.length)return}
    if(!gs.length){skipped.push(s+" (нет групп)");return}
    /* у группы могут быть свои занятия (t.tyg[предмет][группа]): группы с одинаковыми занятиями ставятся вместе */
    var by={},ord=[],lid=lnkIds(t.n,s,gs);

    gs.forEach(function(g){var c=ov&&ov[g]?ov[g]:cf,q=c?tyParts(c):[];if(!q.length)return;var k=JSON.stringify(q)+(lid?lid(g):"");if(!by[k]){by[k]={s:s,gs:[],p:q};ord.push(k)}by[k].gs.push(g)});
    if(!ord.length){skipped.push(s);return}
    ord.forEach(function(k){items.push(by[k])});
  });
  return{items:items,skipped:skipped};
}
/* то же, что кнопка «Добавить в расписание» на вкладке «Расписание»: каждый предмет ставится через placeCfg сразу всем его группам;
   если общего времени у всех групп нет — сначала по образовательным программам, затем по одной группе. Что удалось — остаётся, остальное в отчёте */
/* причина, почему занятие группы не встало: разбор по дням недели (те же проверки, что в pickTime) */
function whyFail(g,sb,tc,p){
  var bl=makeBlocks(p,sb,tc),npairs=0;bl.forEach(function(b){npairs+=b.length});
  if(!npairs)return "нет занятий для расстановки";
  var tr=REF.t.filter(function(x){return x.n===tc})[0],nd=(tr&&tr.nd)||[];
  var rooms=p.map(function(x){return rkey(x.r)}).filter(Boolean);
  var off=0,total=0,grpBusy=0,capOut=0,tchBusy=0,roomBusy=0,okSl=0,cap=maxDay(sb,tc),tl={},tN=0;
  S.entries.forEach(function(e){if(e.tc===tc)slots(e).forEach(function(x){if(!tl[x.d+"|"+x.p]){tl[x.d+"|"+x.p]=1;tN++}})});
  var freeTxt=[],capacity=0;
  for(var d=0;d<S.days;d++){
    if(nd.indexOf(d)>=0||gOff(g,d)){off++;continue}
    var occ=dayOcc(g,d),capFull=subjDayN(g,sb,d)+1>cap,fr=[];
    for(var pp=1;pp<=dayPairLimit(d);pp++){
      total++;
      if(occ[pp]){grpBusy++;continue}
      if(capFull){capOut++;continue}
      var tb=S.entries.some(function(e){return e.day===d&&e.tc===tc&&e.s!==sb&&slots(e).some(function(x){return x.p===pp})});
      if(tb){tchBusy++;continue}
      var rb=rooms.length&&S.entries.some(function(e){return e.day===d&&!(e.s===sb&&e.tc===tc)&&slots(e).some(function(x){return x.p===pp&&x.r&&rooms.indexOf(rkey(x.r))>=0})});
      if(rb){roomBusy++;continue}
      okSl++;fr.push(pp);
    }
    if(fr.length){freeTxt.push(DN[d]+": "+fr.join(","));capacity+=Math.min(fr.length,cap)}
  }
  if(!total)return "нет ни одного рабочего дня: все дни недели отмечены выходными у преподавателя или у группы";
  var r=["нужно пар в неделю: "+npairs];
  r.push("у преподавателя занято клеток: "+tN+" из "+total);
  r.push("занято у самой группы: "+grpBusy);
  if(capOut)r.push("лимит пар предмета в день ("+cap+"): "+capOut);
  r.push("занято у преподавателя другими предметами: "+tchBusy);
  if(roomBusy)r.push("занята аудитория: "+roomBusy);
  r.push("свободно для постановки: "+okSl+(freeTxt.length?" ("+freeTxt.join("; ")+")":""));
  if(okSl>=npairs&&capacity<npairs)r.push("из-за лимита «Макс. пар в день» ("+cap+") в свободные дни помещается только "+capacity);
  else if(okSl>=npairs)r.push("клеток хватает, но их не удалось разложить по дням");
  else r.push("свободных клеток меньше, чем нужно пар: у преподавателя не хватает времени");
  return r.join("; ");
}
/* диалог со списком нерасставленных занятий и причиной по каждому */
function showUnplaced(list,redo){
  if(!list||!list.length)return;
  var ov=document.createElement("div");ov.className="modal-ov";
  var bx=document.createElement("div");bx.className="modal-bx";bx.style.maxWidth="860px";
  var rows=list.map(function(x){return'<tr><td style="padding:6px 8px;border-top:1px solid var(--bd);vertical-align:top">'+esc(x.t)+'</td><td style="padding:6px 8px;border-top:1px solid var(--bd);vertical-align:top">'+esc(x.s)+'</td><td style="padding:6px 8px;border-top:1px solid var(--bd);vertical-align:top;white-space:nowrap">'+esc(x.g)+'</td><td style="padding:6px 8px;border-top:1px solid var(--bd);vertical-align:top;color:#d9480f">'+esc(x.why)+"</td></tr>"}).join("");
  bx.innerHTML='<div style="font-weight:700;margin-bottom:8px">Не поместилось: '+list.length+'</div><div style="max-height:60vh;overflow:auto;margin-bottom:14px"><table style="border-collapse:collapse;width:100%;font-size:13px"><thead><tr style="text-align:left;color:var(--mu)"><th style="padding:6px 8px">Преподаватель</th><th style="padding:6px 8px">Предмет</th><th style="padding:6px 8px">Группа</th><th style="padding:6px 8px">Причина</th></tr></thead><tbody>'+rows+'</tbody></table></div><div class="btns">'+(redo?'<button type="button" data-x="2">Расставить заново</button>':'')+'<button type="button" class="g" data-x="1">Закрыть</button></div>';
  ov.appendChild(bx);document.body.appendChild(ov);
  function done(){ov.remove()}
  bx.querySelector('[data-x="1"]').onclick=done;
  var rb=bx.querySelector('[data-x="2"]');
  if(rb)rb.onclick=function(){done();redo()};
  ov.onclick=function(e){if(e.target===ov)done()};
}
/* «Расставить заново»: убираем из расписания занятия этих преподавателей по предметам, которые расставляет tchBuild, и расставляем снова (время подбирается с долей случайности) */
function tchRebuild(list,only){
  var pairs=[];
  list.forEach(function(t){tchPlan(t).items.forEach(function(it){if(only&&it.s!==only)return;pairs.push(t.n+"\u0001"+it.s)})});
  S.entries=S.entries.filter(function(e){return pairs.indexOf(e.tc+"\u0001"+e.s)<0});
  tchBuild(list,only);
  if(!$("tabR").hidden)renderTS();
}
/* only — название предмета: тогда расставляются только пары этого предмета (у выбранных преподавателей) */
/* расстановка с автоповтором: если после перестановки остались нарушения, результат этого запуска откатывается и расстановка делается заново
   (время подбирается с долей случайности) — до 10 попыток, пока не получится без нарушений; в итоге остаётся лучший вариант */
function tchSatSlotCount(){
  var sat=DN.indexOf("Сб"),seen=Object.create(null);if(sat<0)return 0;
  S.entries.forEach(function(e){if(e.day!==sat)return;slots(e).forEach(function(x){if(x.p<=5)seen[e.g+"\\u0001"+x.p]=1})});
  return Object.keys(seen).length
}
function tchBuild(list,only,silent){
  var snap=JSON.stringify(S.entries),t0=Date.now(),best=null,bestS=null,n=0,prio={};
  for(var a=0;a<10;a++){
    if(a)S.entries=JSON.parse(snap);
    /* преподаватели, у которых в прошлых попытках остались нарушения (любые), ставятся раньше остальных — пока в расписании больше всего свободных клеток */
    var ord=a?list.slice().sort(function(x,y){return(prio[y.n]||0)-(prio[x.n]||0)}):list;
    var runs=[],r;
    try{
      for(var phase=0;phase<=3;phase++){
        PLACEMENT_PHASE=phase;
        runs.push(tchBuild0(ord,only,true));
      }
    }finally{PLACEMENT_PHASE=-1}
    var last=runs[3];
    r={lines:[],miss:last.miss,cnt:0,had:runs[0].had,bad:last.bad,badList:last.badList,forced:[],fixed:0,missList:last.missList,jfail:last.jfail};
    runs.forEach(function(q){r.lines=r.lines.concat(q.lines);r.cnt+=q.cnt;r.forced=r.forced.concat(q.forced);r.fixed+=q.fixed});
    n++;
    r.forced.forEach(function(f){prio[f.t]=(prio[f.t]||0)+1});
    var sc=r.forced.length*1000+r.bad.length,sat=tchSatSlotCount();
    if(!best||sc<best.sc||(sc===best.sc&&sat>best.sat)){best={r:r,sc:sc,sat:sat};bestS=JSON.stringify(S.entries)}
    if(!r.forced.length||Date.now()-t0>25000)break;
  }
  S.entries=JSON.parse(bestS);
  compactUp();save();render();
  var res=best.r;res.tries=n;
  if(res.badList.length&&!silent)showUnplaced(res.badList,function(){tchRebuild(list,only)});
  return res;
}
/* присоединение групп к уже стоящему занятию преподавателя: берутся места, где у него уже стоит этот предмет (чем больше групп, тем раньше пробуем),
   и для каждой новой группы копируется то же занятие (день, пара, аудитория). Возвращает список присоединённых групп */
function tchJoin(t,it,need){
  var want={};it.p.forEach(function(q){want[q.t]=(want[q.t]||0)+q.n});
  var wk=cntKey(want),by={},order=[];
  S.entries.forEach(function(e){if(e.tc!==t.n||e.s!==it.s)return;(by[e.g]=by[e.g]||[]).push(e)});
  /* группы с полным набором занятий, сгруппированные по одинаковому расположению */
  var cl={};
  Object.keys(by).forEach(function(g){
    var ge=by[g];if(cntKey(partsCnt(ge))!==wk)return;
    if(!ge.every(function(e){return placementAvailable(e.day,e.start,slots(e).length)}))return;
    var sig=ge.map(function(e){return e.day+":"+e.start+":"+e.parts.map(function(x){return x.t+x.n+(x.r||"")}).join("+")}).sort().join("|");
    if(!cl[sig]){cl[sig]={g:[],ge:ge};order.push(sig)}cl[sig].g.push(g);
  });
  order.sort(function(a,b){return cl[b].g.length-cl[a].g.length});
  var joined=[];joined.why={};
  need.forEach(function(g){
    for(var i=0;i<order.length;i++){
      if(!cl[order[i]].g.some(function(h){return it.gs.indexOf(h)>=0}))continue;/* только свой поток */
      var src=cl[order[i]].ge,days=[],add=[],ok=true;
      src.forEach(function(e){if(days.indexOf(e.day)<0)days.push(e.day)});
      src.forEach(function(e){add.push({g:g,s:e.s,tc:e.tc,day:e.day,start:e.start,parts:e.parts.map(function(x){return{t:x.t,n:x.n,r:x.r}})})});
      var before=S.entries.length;
      var cj="";
      for(var k=0;k<add.length;k++){cj=conflict(add[k]);if(cj){ok=false;break}S.entries.push(add[k])}
      var why=ok?dayLimitErr(S.entries,[g],days):cj;
      if(ok&&why)ok=false;
      if(ok){joined.push(g);return}
      S.entries.length=before;/* не встала — откат */
      if(i===0)joined.why[g]="общая пара ("+DN[src[0].day]+", "+src[0].start+" пара, "+cl[order[0]].g.length+" гр.) не подошла: "+why
    }
  });
  return joined;
}
function tchRemaining(tn,g,s,p){
  var order=[],want={},have={},rooms={};
  (p||[]).forEach(function(x){if(!want[x.t]){want[x.t]=0;order.push(x.t)}want[x.t]+=x.n||0;if(x.r)rooms[x.t]=x.r});
  S.entries.forEach(function(e){if(e.tc!==tn||e.g!==g||e.s!==s)return;(e.parts||[]).forEach(function(x){have[x.t]=(have[x.t]||0)+(x.n||0)})});
  return order.map(function(t){return{t:t,n:Math.max(0,want[t]-(have[t]||0)),r:rooms[t]||""}}).filter(function(x){return x.n>0})
}
function tchPlanSig(p){return JSON.stringify((p||[]).map(function(x){return[x.t,x.n,x.r||""]}))}
/* Расставляет доступную часть нагрузки в текущей фазе; успешно поставленные блоки остаются,
   а недостающие пары повторно считаются в следующей фазе. */
function tchPlacePartial(gs,s,tc,p,maxRelax,teacher,forced,used){
  var blocks=makeBlocks(p,s,tc),placed=0,lines=[];
  function put(gl,b){
    var bp=buildParts(b);
    for(var lv=0;lv<=maxRelax;lv++){
      var m=lv?placeCfgL(gl,s,tc,bp,lv):placeCfg(gl,s,tc,bp);
      if(!m)continue;
      placed+=b.length*gl.length;
      gl.forEach(function(g){used[g]=1});
      if(lv>0)gl.forEach(function(g){
        var f=forced.filter(function(x){return x.t===tc&&x.s===s&&x.g===g})[0];
        if(f)f.lv=Math.max(f.lv,lv);else forced.push({t:tc,s:s,g:g,lv:lv})
      });
      lines.push(teacher+" — "+s+" ["+gl.join(", ")+"]"+(lv?" (с нарушением, ур."+lv+")":"")+": "+m.join("; "));
      return true
    }
    return false
  }
  blocks.forEach(function(b){
    if(put(gs,b))return;
    var by={},ord=[],done=Object.create(null);
    gs.forEach(function(g){var k=specOf(g);if(!by[k]){by[k]=[];ord.push(k)}by[k].push(g)});
    if(ord.length>1)ord.forEach(function(k){if(put(by[k],b))by[k].forEach(function(g){done[g]=1})});
    gs.forEach(function(g){
      if(done[g])return;
      if(put([g],b)){done[g]=1;return}
      if(b.length>1)b.forEach(function(x){put([g],[x])})
    })
  });
  return{placed:placed,lines:lines}
}
function tchBuild0(list,only,quiet){
  var lines=[],miss=[],bad=[],badList=[],forced=[],missList=[],jfail=[],cnt=0,had=0,used={};
  /* порядок расстановки: сначала предметы с наибольшим числом закреплённых за ними групп (у этого преподавателя), в самую последнюю очередь — с наименьшим.
     Если группы предмета разбились на несколько занятий (разные пары, не связаны столбцом «ГРУППЫ»), все части предмета идут подряд: сначала самая большая.
     При равном числе групп раньше предметы с лекциями, затем сохраняется порядок преподавателей из списка. */
  var tasks=[],tot={},first={},lec={};
  list.forEach(function(t){
    var pl=tchPlan(t);
    if(only){pl.items=pl.items.filter(function(it){return it.s===only});pl.skipped=pl.skipped.filter(function(x){return x===only||x.indexOf(only+" (")===0})}
    if(pl.skipped.length){miss.push(t.n+": "+pl.skipped.join(", "));
      pl.skipped.forEach(function(x){var ng=/ \(нет групп\)$/.test(x);missList.push({t:t.n,s:ng?x.replace(/ \(нет групп\)$/,""):x,why:ng?"не указаны группы":"не заданы пары (лекции / практики / лабораторные)"})})}
    pl.items.forEach(function(it){var k=t.n+"\u0001"+it.s;var lk=it.p.some(function(q){return q.t==="Лек"})?1:0;tot[k]=(tot[k]||0)+it.gs.length;if(first[k]==null)first[k]=tasks.length;if(lk)lec[k]=1;tasks.push({t:t,it:it,k:k,n:it.gs.length,lk:lk,i:tasks.length})});
  });
  tasks.forEach(function(x){x.tot=tot[x.k];x.f=first[x.k];x.sl=lec[x.k]?1:0});/* sl — у предмета есть лекции (хотя бы в одной части) */
  tasks.sort(function(a,b){return b.tot-a.tot||b.sl-a.sl||a.f-b.f||b.n-a.n||b.lk-a.lk||a.i-b.i});
  tasks.forEach(function(job){
    var t=job.t,it=job.it;
    var fullNeed=it.gs.filter(function(g){
      var has=S.entries.some(function(e){return e.tc===t.n&&e.s===it.s&&e.g===g});
      return!has&&tchPlanSig(tchRemaining(t.n,g,it.s,it.p))===tchPlanSig(it.p)
    });
    if(fullNeed.length){
      var jn=tchJoin(t,it,fullNeed);
      fullNeed.forEach(function(g){if(jn.indexOf(g)<0&&jn.why&&jn.why[g])jfail.push(g+" («"+it.s+"», "+t.n+"): "+jn.why[g])});
      if(jn.length){jn.forEach(function(g){used[g]=1});cnt++;lines.push(t.n+" — "+it.s+" ["+jn.join(", ")+"]: добавлено к общей паре")}
    }
    var by={},ord=[];
    it.gs.forEach(function(g){
      var rem=tchRemaining(t.n,g,it.s,it.p);if(!rem.length)return;
      var k=tchPlanSig(rem);if(!by[k]){by[k]={p:rem,gs:[]};ord.push(k)}by[k].gs.push(g)
    });
    if(!ord.length){had++;return}
    ord.forEach(function(k){
      var q=tchPlacePartial(by[k].gs,it.s,t.n,by[k].p,0,t.n,forced,used);
      if(q.placed){cnt++;lines=lines.concat(q.lines)}
    });
    if(PLACEMENT_PHASE>=3){
      it.gs.forEach(function(g){
        var rem=tchRemaining(t.n,g,it.s,it.p);if(!rem.length)return;
        var q=tchPlacePartial([g],it.s,t.n,rem,3,t.n,forced,used);
        if(q.placed){cnt++;lines=lines.concat(q.lines)}
      });
      var fail=[];
      it.gs.forEach(function(g){
        var rem=tchRemaining(t.n,g,it.s,it.p);if(!rem.length)return;
        fail.push(g);badList.push({t:t.n,s:it.s,g:g,why:whyFail(g,it.s,t.n,rem)})
      });
      if(fail.length)bad.push(t.n+" — «"+it.s+"»: "+fail.join(", "))
    }
  });
  /* пары, поставленные с нарушением, переставляем в места без нарушений */
  var fixed=0;
  if(forced.length){try{var rr=repairForced(forced,quiet?2500:8000);fixed=rr.fixed;forced=rr.left}catch(e){if(window.console)console.error(e)}}
  Object.keys(used).forEach(function(g){syncTeacherGroups(g)});
  /* при повторных попытках tchBuild сохранение и перерисовка делаются один раз в конце */
  if(!quiet){if(cnt)save();render()}
  if(badList.length&&!quiet)showUnplaced(badList,function(){tchRebuild(list,only)});
  return{lines:lines,miss:miss,cnt:cnt,had:had,bad:bad,badList:badList,forced:forced,fixed:fixed,missList:missList,jfail:jfail};
}
/* предметы, которые не поставлены из-за незаполненной нагрузки: список со ссылками на заполнение на вкладке «Предметы» */
function missAppend(el,list){
  if(!el||!list||!list.length)return;
  var by={},ord=[];list.forEach(function(x){if(!by[x.t]){by[x.t]=[];ord.push(x.t)}by[x.t].push(x)});
  var h='<div style="margin-top:8px"><b>Не поставлено — нужно заполнить ('+list.length+'):</b> нажми на предмет, откроется вкладка «Предметы».</div>'
    +ord.map(function(n){return'<div style="margin-top:4px">'+esc(n)+': '+by[n].map(function(x){return'<a href="#" class="ml" data-s="'+esc(x.s)+'" data-t="'+esc(x.t)+'" style="color:var(--ac);text-decoration:underline" title="'+esc(x.why)+'">'+esc(x.s)+'</a> <span class="mu">('+esc(x.why)+')</span>'}).join("; ")+'</div>'}).join("");
  var d=document.createElement("div");d.style.whiteSpace="normal";d.innerHTML=h;el.appendChild(d);
}
function openSubjFill(s,tn){
  /* кроме предмета нужно выбрать и самого преподавателя: блок занятий показывается только у выбранного преподавателя, иначе будет «Пока никто не закреплён» */
  PALL=true;PNEW=false;TNEW=false;PTG="";
  if(tn){SELN=tn;var _t0=REF.t.filter(function(x){return x.n===tn})[0];if(_t0&&_t0.s.indexOf(s)>=0)TGCUR[tn]=s}
  PKEEP=s;tab("p");
  setTimeout(function(){
    var rows=document.querySelectorAll("#pl .ptr"),el=null;
    Array.prototype.forEach.call(rows,function(r){if(r.getAttribute("data-tn")===tn)el=r});
    el=el||document.getElementById("pl");if(!el)return;
    el.scrollIntoView({behavior:"smooth",block:"center"});
    el.style.outline="2px solid var(--ac)";el.style.outlineOffset="4px";setTimeout(function(){el.style.outline=""},2500);
  },50);
}
document.addEventListener("click",function(e){
  var a=e.target.closest&&e.target.closest("a.ml");if(!a)return;
  e.preventDefault();openSubjFill(a.getAttribute("data-s"),a.getAttribute("data-t"));
});
function tmsg(t,err){var el=$("tmsg");el.style.whiteSpace="pre-line";el.style.color=err?"#d9480f":"";el.textContent=t}
$("tbla").onclick=function(){
  /* только переключает вид таблицы (вся кафедра / выбранный преподаватель); расписание не создаёт */
  if(TMODE==="dept"){TMODE="one"}
  else{TMODE="dept";TDEPT=$("ed").value}
  renderTS();updTB();
};
/* «Стереть данные»: у выбранного преподавателя убираются все предметы и закреплённые за ними группы;
   число лекций / практик / лабораторных (t.ty) остаётся и вернётся, если предмет добавить снова */
$("tera").onclick=async function(){
  var t=REF.t.filter(function(x){return x.n===SELN})[0];
  if(!t){tmsg("Выбери преподавателя.",true);return}
  if(!t.s.length&&!(t.tg&&Object.keys(t.tg).length)){tmsg("У преподавателя «"+t.n+"» нет заполненных предметов.");return}
  if(!(await askConfirm("Стереть у преподавателя «"+t.n+"» все предметы?\nКоличество лекций, практик и лабораторных сохранится.")))return;
  var bs=tsSnap();t.s=[];delete t.tg;
  rsave();renderR();refreshAll();tsFire(bs);
  tmsg("Предметы и группы преподавателя «"+t.n+"» стёрты. Количество лекций, практик и лабораторных сохранено.");
};
/* «Добавить в расписание» у преподавателя: расставляются пары выбранного предмета (отмечен жирным среди предметов) или всех предметов этого преподавателя; уже стоящие пары не трогаются */
$("tadd").onclick=async function(){
  var t=REF.t.filter(function(x){return x.n===SELN})[0];
  if(!t){tmsg("Выбери преподавателя.",true);return}
  if(!t.s.length){tmsg("У преподавателя «"+t.n+"» нет предметов.",true);return}
  var cs=tgCur(t),opts=[];
  if(cs)opts.push({v:"one",l:"Предмет «"+cs+"»"});
  if(t.s.length>1)opts.push({v:"all",l:"Все предметы преподавателя"});
  var v=await askChoice("Добавить в расписание пары преподавателя «"+t.n+"».\nУже стоящие пары не трогаются.",opts);
  if(v===null)return;
  var r;try{r=tchBuild([t],v==="one"?cs:undefined)}catch(e){tmsg("Не удалось расставить расписание: "+(e&&e.message||"ошибка"),true);return}
  var out=[];
  if(r.cnt)out.push("Поставлено: "+r.cnt+".");
  if(r.had)out.push("Уже стояло в расписании: "+r.had+".");
  if(r.tries>1)out.push("Расстановка повторена с другим подбором времени: попыток "+r.tries+".");
  if(r.fixed)out.push("Исправлено перестановкой пар (были с нарушением): "+r.fixed+".");
  if(r.forced&&r.forced.length)out.push("Поставлено с нарушением ограничений: "+r.forced.length+" (лимит пар в день или наложение у преподавателя, аудитории не накладываются; наложения подсвечены красным).");
  if(r.forced&&r.forced.length)out.push(forcedInfo(r.forced));
  if(r.bad.length)out.push("Не поместилось: "+r.bad.length+" (подробности в окне).");
  if(!out.length&&!r.missList.length)out.push("Нечего ставить: нет занятий по выбранному предмету.");
  tmsg(out.join("\n"));missAppend($("tmsg"),r.missList);renderTS();
};
$("tclr2").onclick=async function(){
  var t=REF.t.filter(function(x){return x.n===SELN})[0];if(!t)return;
  if(!S.entries.some(function(e){return e.tc===t.n})){tmsg("У преподавателя «"+t.n+"» в расписании нет занятий.");return}
  if(!(await askConfirm("Убрать из расписания все занятия преподавателя «"+t.n+"»?")))return;
  S.entries=S.entries.filter(function(e){return e.tc!==t.n});save();render();tmsg("Занятия преподавателя «"+t.n+"» убраны из расписания.");
};
$("txw").addEventListener("click",function(e){
  var r=e.target.closest(".rm");if(!r||!r.dataset.tr)return;
  var tn=r.dataset.t,d=+r.dataset.d,p=+r.dataset.p,sb=r.dataset.s;
  for(var i=S.entries.length-1;i>=0;i--){var en=S.entries[i];if(en.tc===tn&&en.s===sb&&en.day===d&&slots(en).some(function(x){return x.p===p}))removeSlot(i,d,p)}
  save();render();
});
/* перенос и обмен пар в таблице преподавателей: двигаются пары у всех групп, которые ведёт преподаватель в этой клетке */
function tchTake(W,tn,d,p,sb){
  var out=[];
  W.slice().forEach(function(e){
    if(e.tc!==tn||e.day!==d||(sb&&e.s!==sb)||!slots(e).some(function(x){return x.p===p}))return;
    var a=takeSlot(W,e.g,d,p);if(a)out.push(a);
  });
  return out;
}
function moveTSlot(tn,sd,sp,dd,dp,sb){
  if(sd===dd&&sp===dp)return;
  var W=JSON.parse(JSON.stringify(S.entries)),a=tchTake(W,tn,sd,sp,sb),b=tchTake(W,tn,dd,dp,null);
  if(!a.length)return;
  var placed=[],gl=[],err="";
  a.forEach(function(x){placed.push(mkSlotEntry(x,dd,dp));if(gl.indexOf(x.g)<0)gl.push(x.g)});
  b.forEach(function(x){placed.push(mkSlotEntry(x,sd,sp));if(gl.indexOf(x.g)<0)gl.push(x.g)});
  /* ручной перенос может выходить за выбранные дни преподавателя */
  if(!err){err=dayLimitErr(W.concat(placed),gl,[sd,dd])}
  placed.sort(function(x,y){return x.day-y.day||x.start-y.start});/* раньше стоящие пары проверяются первыми: иначе обмен в субботу отклонялся */
  var bak=S.entries;
  if(!err){S.entries=W;
    for(var i=0;i<placed.length;i++){var m=conflict(placed[i]);if(m){err=m;break}S.entries.push(placed[i])}
  }
  if(err){S.entries=bak;tmsg("Не получилось переместить: "+err,true);askAlert("Не получилось переместить: "+err);return}
  if(sd!==dd)compactUp([sd]);
  mergeAdj(S.entries,gl);
  save();render();
  tmsg(b.length?"Пары поменялись местами.":"Пара перенесена.");
}
(function(){
  var box=$("txw"),DR=null,last=null;
  function clr(){if(last){last.classList.remove("dov");last=null}}
  box.addEventListener("dragstart",function(e){
    var c=e.target.closest&&e.target.closest(".c");if(!c||c.dataset.t===undefined)return;
    DR={t:c.dataset.t,d:+c.dataset.d,p:+c.dataset.p,s:c.dataset.s};
    e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain","slot")}catch(x){}
    c.classList.add("drg");
  });
  box.addEventListener("dragend",function(){DR=null;clr();Array.prototype.forEach.call(box.querySelectorAll(".drg"),function(x){x.classList.remove("drg")})});
  box.addEventListener("dragover",function(e){
    if(!DR)return;var td=e.target.closest("td");if(!td||td.dataset.d===undefined||td.dataset.t!==DR.t)return;
    e.preventDefault();e.dataTransfer.dropEffect="move";
    if(last!==td){clr();td.classList.add("dov");last=td}
  });
  box.addEventListener("dragleave",function(e){if(!box.contains(e.relatedTarget))clr()});
  box.addEventListener("drop",function(e){
    if(!DR)return;var td=e.target.closest("td");if(!td||td.dataset.d===undefined||td.dataset.t!==DR.t)return;
    e.preventDefault();var s0=DR;DR=null;clr();
    moveTSlot(s0.t,s0.d,s0.p,+td.dataset.d,+td.dataset.p,s0.s);
  });
})();
$("td").onchange=function(){TSEL=this.value;renderTS()};
$("tpr").onclick=function(){printTeachers()};
$("tdl").onclick=async function(){
  if(!Object.keys(tchData().have).length){askAlert("Расписание пусто — скачивать нечего.");return}
  if(!(await ensureExcelJS())){askAlert("Не удалось сделать оформленный Excel: библиотека ExcelJS не загрузилась (нет интернета?).");return}
  try{var buf=await makeXlsxFancy("teach");saveFile("raspisanie_prepodavatelei.xlsx",buf,XM)}
  catch(e){console.error(e);askAlert("Не удалось сделать файл: "+(e&&e.message?e.message:"ошибка"))}
};
/* печать расписания преподавателей: те же листы, что и для групп (до 8 преподавателей в таблице, по 2 дня на странице) */
function printTeachers(){
  var D=tchData(),bl=tchBlocks(D.have),P=xjPeriod(),AV=1065,MAXG=8,h="",firstPage=true;
  bl.forEach(function(b){
    var tl=b.teachers,hdr=false;
    for(var i=0;i<tl.length;i+=MAXG){
      var ch=tl.slice(i,i+MAXG),n=ch.length,cw=(80+200*n>AV)?Math.floor((AV-86)/n):200,pageOpen=false;
      for(var d0=0;d0<S.days;d0+=2){
        var dp=[d0,d0+1].filter(function(x){return x<S.days});
        var any=dp.some(function(d){return ch.some(function(t){for(var p=0;p<dayPairLimit(d);p++)if(D.cell[t+"|"+d+"|"+p])return true;return false})});
        if(!any)continue;
        if(!pageOpen){
          h+='<div'+(firstPage?"":' class="brk"')+'>';firstPage=false;pageOpen=true;
          if(!hdr){hdr=true;h+='<div class="xh">'+tchHead(P,b.dept)+"</div>"}
        }
        h+='<div class="ps"><table><colgroup><col style="width:34px"><col style="width:46px">'+ch.map(function(){return'<col style="width:'+cw+'px">'}).join("")+'</colgroup><thead><tr><th class="hd">дни неде-ли</th><th class="hd">время</th>'+ch.map(function(t){return"<th>"+esc(t)+"</th>"}).join("")+"</tr></thead><tbody>";
        dp.forEach(function(d){
          var lim=dayPairLimit(d);
          for(var p=0;p<lim;p++){
            var tm=String(PT[p]||"").split(":");
            h+='<tr'+(p===0?' class="ds"':"")+">"+(p===0?'<td class="dn" rowspan="'+lim+'"><div>'+DK[d][0]+" - "+DK[d][1]+"</div></td>":"")+'<td class="tm">'+(tm.length>1?tm[0]+" <sup>"+tm[1]+"</sup>":esc(PT[p]||String(p+1)))+"</td>";
            ch.forEach(function(t){var c=D.cell[t+"|"+d+"|"+p];h+="<td>"+(c?tchCell(c):"")+"</td>"});
            h+="</tr>";
          }
        });
        h+="</tbody></table></div>";
      }
      if(pageOpen)h+="</div>";
    }
  });
  if(!h){askAlert("Расписание пусто — печатать нечего.");return}
  var pp=$("pp");pp.innerHTML='<div class="xl">'+h+"</div>";pp.className="land";/* расписание преподавателей печатается на альбомном листе */
  var done=function(){pp.innerHTML="";pp.className="";window.removeEventListener("afterprint",done)};
  window.addEventListener("afterprint",done);
  window.print();
}
/* ===== вкладка «Справочник» ===== */
var RH=null,rt=null;
function rst(t){$("rk").textContent=t}
function applyRef(o){o=fixRef(o);
  if(PSRC||!o.sbj){o.sbj=REF.sbj||[];o.cr=REF.cr||{};o.mx=REF.mx||{};o.sg=REF.sg||{};o.cg=REF.cg||{}}
  else{o.mx=Object.assign({},REF&&REF.mx||{},o.mx||{});o.sg=Object.assign({},REF&&REF.sg||{},o.sg||{}) ;o.cg=Object.assign({},REF&&REF.cg||{},o.cg||{})}
  if(o.gnd===undefined&&REF&&REF.gnd)o.gnd=REF.gnd;/* в файле нет листа «Выходные групп» — выходные групп остаются как были */
  if(Array.isArray(o.gr)&&!GR.length){GR=o.gr.slice();gsave()}delete o.gr;
  o.d.forEach(function(d){}); o.t.forEach(function(t){if(t.d&&!o.d.some(function(d){return d.id===t.d}))o.d.push({id:t.d,specs:[]})});
  REF=o;ensureSocial();if(typeof staffEnforce==="function")staffEnforce();pruneAll();renderR();refreshAll();
}
function refXlsx(){
  var a=[["Кафедра","Образовательная программа","Преподаватель","Полное ФИО","Группы","Предметы","Не может быть в дни","Занятия по предметам","Группы по предметам","Должность","Занятия отдельных групп"]],b=[["Кафедра","Образовательные программы","Предметы кафедры"]];
  REF.t.forEach(function(t){a.push([t.d||"",t.sp.join(", "),t.n,t.f||"",t.g.join(", "),t.s.join("; "),(t.nd||[]).map(function(j){return DN[j]}).join(", "),tyStr(t),tgsStr(t),t.pos||"",tygStr(t)])});
  REF.d.forEach(function(d){b.push([d.id,d.specs.join(", "),(d.sj||[]).join("; ")])});
  var w1=XLSX.utils.aoa_to_sheet(a),w2=XLSX.utils.aoa_to_sheet(b),wb=XLSX.utils.book_new();
  w1["!cols"]=[{wch:24},{wch:14},{wch:24},{wch:34},{wch:40},{wch:70},{wch:22},{wch:60},{wch:60},{wch:30},{wch:60}];w2["!cols"]=[{wch:26},{wch:26},{wch:60}];
  XLSX.utils.book_append_sheet(wb,w1,"Преподаватели");XLSX.utils.book_append_sheet(wb,w2,"Кафедры");
  var sl=(REF.sbj||[]).slice();Object.keys(REF.cr||{}).forEach(function(x){if(sl.indexOf(x)<0)sl.push(x)});
  var w4=XLSX.utils.aoa_to_sheet([["Предмет","Кредиты за семестр","Макс. пар в день","Группы","Кредиты отдельных групп"]].concat(sl.map(function(x){return[x,crOf(x)?+crOf(x):"",mxOf(x),((REF.sg&&REF.sg[x])||[]).join(", "),cgStr(x)]})));w4["!cols"]=[{wch:40},{wch:20},{wch:18},{wch:50},{wch:40}];if(!(PSRC||PH))XLSX.utils.book_append_sheet(wb,w4,"Предметы");
  /* выходные дни групп (вкладка «Добавить новое») */
  var gn=[["Название группы","Выходные дни"]];
  Object.keys(REF.gnd||{}).filter(function(g){return(REF.gnd[g]||[]).length&&!isDeleted(g)}).sort(gcmp).forEach(function(g){gn.push([g,REF.gnd[g].map(function(j){return DN[j]}).join(", ")])});
  var w5=XLSX.utils.aoa_to_sheet(gn);w5["!cols"]=[{wch:30},{wch:24}];XLSX.utils.book_append_sheet(wb,w5,"Выходные групп");
  return XLSX.write(wb,{bookType:"xlsx",type:"array"});
}
function parseRef(buf){
  /* справочник: листы со столбцами «Кафедра», «Преподаватель», «Предметы»; кафедры, группы и предметы — листы со своими столбцами; читаются ВСЕ подходящие листы, всё по названиям */
  var wb=XLSX.read(buf,{type:"array"}),shs=hdSheets(wb,HD.ref);if(!shs.length)throw 0;
  var t=[],seen={};
  shs.forEach(function(sh){
    var cc=hdCols(sh.rows,sh.h,{sp:/^образовательн/,f:/^полное/,g:/^групп[аы]?$/,nd:/^не может/,ty:/^занятия по предмет/,tg:/^групп[аы]? по предмет/,pos:/^должность/,tyg:/^занятия отдельных групп/});
    sh.rows.slice(sh.h.i+1).filter(function(r){return String(hdCell(r,cc.n)).trim()}).forEach(function(r){
      var x={d:String(hdCell(r,cc.d)).trim(),sp:L(hdCell(r,cc.sp),","),n:String(hdCell(r,cc.n)).trim(),f:String(hdCell(r,cc.f)).trim(),g:L(hdCell(r,cc.g),","),s:L(hdCell(r,cc.s),";"),nd:L(hdCell(r,cc.nd),",").map(function(x){return DN.indexOf(x)}).filter(function(j){return j>=0}),ty:tyParse(hdCell(r,cc.ty)),tg:tgsParse(hdCell(r,cc.tg)),pos:String(hdCell(r,cc.pos)).trim(),tyg:tygParse(hdCell(r,cc.tyg))};
      if(!x.tyg||!Object.keys(x.tyg).length)delete x.tyg;
      var k=x.d+"\u0001"+x.n;if(seen[k])return;seen[k]=1;t.push(x);
    });
  });
  var d=[],dseen={};
  hdSheets(wb,HD.deps,function(rows,h){return(rows[h.i]||[]).every(function(x){return!/^преподават/.test(hdN(x))})}).forEach(function(s2){
    var c2=hdCols(s2.rows,s2.h,{sj:/^предметы кафедры/});
    s2.rows.slice(s2.h.i+1).filter(function(r){return String(hdCell(r,s2.h.c.id)).trim()}).forEach(function(r){var id=String(hdCell(r,s2.h.c.id)).trim();if(dseen[id])return;dseen[id]=1;d.push({id:id,specs:L(hdCell(r,s2.h.c.sp),","),sj:L(hdCell(r,c2.sj),";")})});
  });
  var o={d:d,t:t};
  var s5=hdSheets(wb,{g:/^название группы$/,nd:/^выходные дни/});
  if(s5.length){o.gnd={};s5.forEach(function(s){s.rows.slice(s.h.i+1).forEach(function(r){var g=String(hdCell(r,s.h.c.g)).trim(),l=L(hdCell(r,s.h.c.nd),",").map(function(x){return DN.indexOf(x)}).filter(function(j){return j>=0});if(g&&l.length)o.gnd[g]=l})})}
  var s3=hdSheets(wb,HD.gr,hdIsGr);
  if(s3.length){o.gr=[];s3.forEach(function(s){s.rows.slice(s.h.i+1).forEach(function(r){var g=String(hdCell(r,s.h.c.g)).trim();if(g&&o.gr.indexOf(g)<0)o.gr.push(g)})})}
  var s4=hdSheets(wb,HD.subj);
  if(s4.length){o.sbj=[];o.cr={};o.mx={};o.sg={};o.cg={};
    s4.forEach(function(s){var c4=hdCols(s.rows,s.h,{mx:/^макс/,g:/^групп/,cg:/отдельных групп/});
      s.rows.slice(s.h.i+1).forEach(function(r){var n=String(hdCell(r,c4.s)).trim();if(!n)return;if(o.sbj.indexOf(n)<0)o.sbj.push(n);var c=parseFloat(String(hdCell(r,c4.cr)).replace(",",".")),m=parseInt(hdCell(r,c4.mx),10),g=L(hdCell(r,c4.g),",");if(c>0)o.cr[n]=c;if(m>0)o.mx[n]=m;if(g.length)o.sg[n]=g;var q=cgParse(hdCell(r,c4.cg));if(Object.keys(q).length)o.cg[n]=q})})}
  return o;
}
function rsync(now){
  if(!RH||!window.XLSX)return Promise.resolve();clearTimeout(rt);
  return new Promise(function(done){rt=setTimeout(async function(){try{var w=await RH.createWritable();await w.write(refXlsx());await w.close();rst("Преподаватели: файл: «"+RH.name+"» обновлён "+new Date().toLocaleTimeString().slice(0,5))}catch(e){rst("Не удалось записать файл «"+RH.name+"»")}finally{done()}},now?0:400)});
}
function rDownload(){if(window.XLSX)saveFile("prepodavateli.xlsx",refXlsx(),XM);else askAlert("Библиотека Excel не загрузилась.")}
async function rLink(sa){
  if(!window.showSaveFilePicker||!window.XLSX){rDownload();return}
  try{
    var h=await showSaveFilePicker({id:"schedlast",suggestedName:"prepodavateli.xlsx",types:[{description:"Excel",accept:{[XM]:[".xlsx"]}}]});
    if(await sameAs(h,[FH,GH,PH,TH])){askAlert(SAME_MSG);return}
    var f=await h.getFile();
    if(f.size>0&&!sa){try{var o=parseRef(await f.arrayBuffer());if(await askConfirm("В файле уже есть справочник.\nОК — загрузить его из файла.\nОтмена — перезаписать файл текущим справочником."))applyRef(o)}catch(e){}}
    RH=h;hSet(h,"r");rst("Преподаватели: связаны с файлом «"+h.name+"», правки сохраняются автоматически");rsync(true);
  }catch(e){if(!e||e.name!=="AbortError")rDownload()}
}
async function openR(h){
  try{if(!window.XLSX)throw 0;var f=await h.getFile();if(f.size>0)applyRef(parseRef(await f.arrayBuffer()));RH=h;rst("Преподаватели: связаны с файлом «"+h.name+"», правки сохраняются автоматически");rsync(true)}
  catch(e){rst("Не удалось открыть файл преподавателей «"+h.name+"»")}
}
function autoOpenR0(){
  if(!window.showSaveFilePicker)return;
  hGet(async function(h){
    if(!h)return;
    try{
      if(await h.queryPermission({mode:"readwrite"})==="granted")openR(h);
      else{var b=document.createElement("button");b.className="g";b.textContent="Подключить справочник «"+h.name+"»";
        b.onclick=async function(){try{if(await h.requestPermission({mode:"readwrite"})==="granted"){b.remove();openR(h)}}catch(e){}};
        $("rk").textContent="";$("rk").appendChild(b)}
    }catch(e){}
  },"r");
}
$("rsv").onclick=function(){if(window.showSaveFilePicker)rLink(!!RH);else rDownload()};
$("rdl").onclick=rDownload;
$("rld").onclick=function(){$("rfi").click()};
$("rfi").onchange=function(){var f=this.files[0];this.value="";if(!f||!window.XLSX)return;var rd=new FileReader();rd.onload=function(){try{applyRef(parseRef(rd.result));rsave()}catch(e){askAlert("Не удалось прочитать файл справочника.")}};rd.readAsArrayBuffer(f)};
var FULLN={"Кыдырбаева А.Б.": "Кыдырбаева Айгуль Бектурсыновна", "Акишев Т.Б.": "Акишев Толеутай Бодешович", "Джузбаева Б.Г.": "Джузбаева Бахыт Габидуллаевна", "Сиваракша Д.М.": "Сиваракша Далида Маратовна", "Семеньков М.Ю.": "Семеньков Михаил Юрьевич", "Асылова К.Б.": "Асылова Карлыгаш Баймухановна", "Быстрова С.В.": "Быстрова Светлана Владимировна", "Зозуля Е.С.": "Зозуля Елена Сергеевна", "Кожамжарова М.К.": "Кожамжарова Мейзгуль Кабшбековна", "Курманова Б.Т.": "Курманова Баян Тургалиевна", "Жалмагамбетова Д.К.": "Жалмагамбетова Динара Кайруллаевна", "Сейтканов С.С.": "Сейтканов Сабриден", "Абенов К.Б.": "Абенов Канат Бейсенбекович", "Ботаева Р.К.": "Ботаева Роза Кизатовна", "Ералимова Г.С.": "Ералимова Галина Сергеевна", "Жаназаров М.Ю.": "Жаназаров Марат Юсупович", "Идрисов Б.С.": "Идрисов Берикбай Серикбаевич", "Попова А.В.": "Попова Александра Викторовна", "Чердаков В.И.": "Чердаков Владимир Игоревич"};
/* «Семеньков Михаил Юрьевич» -> «Семеньков М.Ю.»; уже сокращённое оставляем как есть */
function abbr(v){var w=v.trim().split(/\s+/);if(w.length<2)return v.trim();var r=w.slice(1);
  if(r.every(function(x){return/^([^\s.]\.)+$/.test(x)||/^[^\s.]$/.test(x)}))return v.trim();
  return w[0]+" "+r.map(function(x){return x.charAt(0).toUpperCase()+"."}).join("")}
/* ===== кафедра «Социально-гуманитарных дисциплин»: добавляется, если её ещё нет; преподаватели с предметами не связаны ===== */
var SOC_DEPT="Социально-гуманитарных дисциплин";
var SOC_SUBJ=["История Казахстана (государственный экзамен)","Философия","Казахский (русский) язык","Иностранный язык","Политология","Социология","Психология","Культурология","Физическая культура","Основы права","Основы антикоррупционной культуры","Предпринимательское право","Банковское право","Антикоррупционное законодательство","Транспортное законодательство и право"];
var SOC_TCH=["Кошерова Куралай Кырымбаевна","Кебина Наталья Анатольевна","Муритова Асет Борибаевна","Тезекбаева Гульжан Амангельдиновна","Айтымова Айман Каирхановна","Бекіш Раухан Мухамедьяровна","Капаров Марат Егламбекович","Ташмуханбетов Серикбай Баженович","Кабдрахманов Болат Баянович","Магзумова Гульнар Калиевна","Мұсабекова Алдан Алтайқызы"];
function ensureSocial(){
  try{
    if(!REF||!Array.isArray(REF.d)||!Array.isArray(REF.t))return false;
    if(REF.d.some(function(d){return d.id===SOC_DEPT}))return false;
    if(!REF.sbj)REF.sbj=[];
    var dp={id:SOC_DEPT,specs:[],sj:[]};
    SOC_SUBJ.forEach(function(x){if(REF.sbj.indexOf(x)<0)REF.sbj.push(x);dp.sj.push(x)});
    REF.sbj.sort(byr);
    REF.d.push(dp);
    SOC_TCH.forEach(function(f){
      var n=abbr(f),t=REF.t.filter(function(x){return x.n===n})[0];
      if(t){if(!t.d)t.d=SOC_DEPT;return}
      REF.t.push({n:n,f:f,d:SOC_DEPT,sp:[],g:[],s:[]});
    });
    REF.t.sort(byn);
    return true;
  }catch(e){if(window.console)console.error(e);return false}
}
/* полные ФИО хранятся в справочнике (поле f); на экране показывается короткое имя */
function fillFull(){var ch=false;REF.t.forEach(function(t){if(!t.f&&FULLN[t.n]){t.f=FULLN[t.n];ch=true}});if(ch)rsave()}
var SELN="",TNEW=false,TPREV="";
/* преподаватели, добавленные вручную (их нет в штате, но справочник их не трогает) */
function tmSet(){try{var a=JSON.parse(localStorage.getItem("tmanual1")||"[]");return Array.isArray(a)?a:[]}catch(e){return[]}}
function tmHas(n){return tmSet().indexOf(n)>=0}
function tmAdd(n){var a=tmSet();if(a.indexOf(n)<0){a.push(n);try{localStorage.setItem("tmanual1",JSON.stringify(a))}catch(e){}}}
function tmDel(n){var a=tmSet().filter(function(x){return x!==n});try{localStorage.setItem("tmanual1",JSON.stringify(a))}catch(e){}}
function spOpts(t){var a=[];REF.d.forEach(function(d){if(t.d&&d.id!==t.d)return;deptSpecs(d).forEach(function(x){if(a.indexOf(x)<0)a.push(x)})});t.sp.forEach(function(x){if(a.indexOf(x)<0)a.push(x)});
  return a.map(function(x){return'<label style="display:flex;gap:4px;align-items:center;color:var(--tx);font-size:14px"><input type="checkbox" data-k="spc" value="'+esc(x)+'"'+(t.sp.indexOf(x)>=0?" checked":"")+"> "+esc(x)+"</label>"}).join("")||'<span class="mu">нет</span>'}
function spFromGroups(t){var all=[].concat.apply([],REF.d.map(function(d){return d.specs}));t.g.forEach(function(g){var x=g.split("-")[0];if(all.indexOf(x)>=0&&t.sp.indexOf(x)<0)t.sp.push(x)})}
/* какие специальности отмечены у преподавателя: по ним показываются группы */
function gVis(t,g){if(PALL)return true;var sps=esSelX();return!sps.length||g.indexOf("-")<0||sps.some(function(x){return g.indexOf(x+"-")===0})}
function gSort(a){a.sort(gcmp);return a}
/* сохранённые группы (справочник, созданные и стоящие в расписании) по отмеченным специальностям */
function gSaved(t){
  ensureGroups();
  var sps=esSel();if(!sps.length)sps=[].concat.apply([],REF.d.map(function(d){return d.specs}));var h="";
  sps.forEach(function(sp){
    var l=groupsOf(sp);
    if(l.length)h+='<optgroup label="'+esc(sp)+'">'+l.map(function(g){return'<option value="'+esc(g)+'">'+esc(g)+"</option>"}).join("")+"</optgroup>";
  });
  var cg=commonGroups();if(cg.length)h+='<optgroup label="'+esc(COM)+'">'+cg.map(function(g){return'<option value="'+esc(g)+'">'+esc(g)+"</option>"}).join("")+"</optgroup>";
  return h;
}
/* группы преподавателя: выбор «кафедра → образовательная программа → номер группы → + Добавить группу», как на вкладке «Расписание» */
var TGSEL={};
function tgSpecs(){
  if(PALL){var all=[];REF.d.forEach(function(x){(x.specs||[]).forEach(function(s){if(all.indexOf(s)<0)all.push(s)})});return all}
  var sp=esSelX();
  if(!sp.length){var d=REF.d.filter(function(x){return x.id===$("ed").value})[0];sp=d?d.specs.slice():[]}
  return sp;
}
function tgNums(sp){
  var m={};sp.forEach(function(x){numbersOf(x).forEach(function(n){m[n]=1})});
  commonGroups().forEach(function(n){m[n]=1});
  return Object.keys(m).sort(gcmp);
}
function tgState(t){
  var st=TGSEL[t.n]||(TGSEL[t.n]={}),sp=tgSpecs(),nu=tgNums(sp);
  if(nu.indexOf(st.n)<0)st.n="";
  return{st:st,sp:sp,nu:nu};
}
/* номер группы без префикса специальности: БАУ-11ВВ(Матен) → 11ВВ(Матен) */
function tgNumOf(g){var i=g.indexOf("-");return i>=0?g.slice(i+1):g}
/* «Убрать группу…»: номера групп преподавателя и их основы (11ВВ(Матен) → 11ВВ); выбор убирает все группы с этим названием */
function tgDel(t){
  if(!t.g.length)return"";
  var m={};t.g.forEach(function(g){var n=tgNumOf(g);m[n]=1;var b=n.split("(")[0];if(b)m[b]=1});
  var l=Object.keys(m).sort(gcmp);
  return'<label class="f"><select data-k="tgx" title="Выбери или набери название — у преподавателя уберутся все группы, название которых начинается с него (21 — и 21, и 21К, и 21С(…))"><option value="" selected>Убрать группу…</option>'+l.map(function(x){return'<option value="'+esc(x)+'">'+esc(x)+"</option>"}).join("")+"</select></label>";
}
/* убирает у преподавателя все группы, номер которых начинается с q (у любых специальностей): 21 → 21, 21К, 21С, 21(…) и т. д. */
function tgDelNum(t,q){
  q=gNorm(q||"");if(!q)return;
  tClean(t,function(g){return gNorm(tgNumOf(g)).indexOf(q)!==0});
  rsave();renderT();refreshAll();
}
function tgSel(t){
  var o=tgState(t);
  return'<label class="f"><select data-k="tgn" title="Выбери номер группы — она сразу добавится преподавателю у отмеченных образовательных программ (если ни одна не отмечена — у всех программ кафедры)"><option value=""'+(o.st.n?"":" selected")+'>Выбрать группу…</option>'+o.nu.map(function(x){return'<option value="'+esc(x)+'"'+(x===o.st.n?" selected":"")+">"+esc(x)+"</option>"}).join("")+'</select></label>';
}
/* добавляет преподавателю группы с выбранным номером (у отмеченных программ, иначе у всех программ кафедры) */
function gNorm(x){return String(x).toLowerCase().replace(/ё/g,"е").replace(/\s+/g,"")}
/* способ выбора в поле «Выбрать группу…»: клик по пункту или стрелки — точный выбор; набранный текст — все подходящие по названию */
function tgWire(sel){
  var w=sel.parentNode,inp=w&&w.querySelector(".cbi"),box=w&&w.querySelector(".cbl");if(!inp)return;
  sel._exact=false;sel._q="";
  inp.addEventListener("input",function(){sel._exact=false;sel._q=inp.value});
  inp.addEventListener("focus",function(){sel._exact=false;sel._q=""});
  inp.addEventListener("keydown",function(e){if(e.key==="ArrowDown"||e.key==="ArrowUp")sel._exact=true},true);
  if(box)box.addEventListener("mousedown",function(){sel._exact=true},true);
}
function tgAddNum(t){
  var o=tgState(t),n=o.st.n,ex={};GR.forEach(function(g){if(!isDeleted(g))ex[g]=1});
  /* выбрано в списке (клик или стрелки) — только эта группа: 11ВВ → 11ВВ;
     просто набран текст — все группы, номер которых начинается с набранного: 11вв → 11ВВ, 11ВВ(1кр-1ч), 11ВВ(Матен)… */
  var gl=[],q=o.st.exact?"":gNorm(o.st.q||""),ok=function(rest){
    if(!q)return rest===n;
    var r=gNorm(rest);if(r.indexOf(q)!==0)return false;
    /* набрано число (11) — не берём группы с буквами сразу после него (11ВВ, 11К, 11С…), только 11 и 11(…) */
    return!(/[0-9]$/.test(q)&&/[a-zа-я]/.test(r.charAt(q.length)))};
  Object.keys(ex).forEach(function(g){
    if(g.indexOf("-")<0){if(n.indexOf("-")<0&&ok(g))gl.push(g);return}
    o.sp.forEach(function(x){var pf=x+"-";if(g.indexOf(pf)===0&&ok(g.slice(pf.length)))gl.push(g)});
  });
  o.st.n="";
  if(!n||!gl.length){renderT();askAlert("Такой группы нет. Поставь галочки образовательных программ вверху или создай группу на вкладке «Добавить новое».");return}
  var cs=tgCur(t),pre=cs?tgAssigned(t,cs).slice():[];
  gl.forEach(function(g){if(t.g.indexOf(g)<0)t.g.push(g);addGroup(g)});gSort(t.g);spFromGroups(t);
  if(cs){gl.forEach(function(g){if(pre.indexOf(g)<0)pre.push(g)});tgSet(t,cs,pre)}/* у предмета уже есть закреплённые группы — новые закрепляем тоже, иначе их не будет видно */
  rsave();renderT();refreshAll();
}
/* закрепление предметов за группами преподавателя: t.tg = {предмет: [группы]}; если у предмета группы не выбраны — он у всех групп преподавателя */
function tgAssigned(t,s){return((t.tg&&t.tg[s])||[]).filter(function(g){return t.g.indexOf(g)>=0})}
/* предмет преподавателя, выбранный сейчас: группы, отмеченные галочкой, закрепляются за ним */
var TGCUR={};
function tgCur(t){var s=TGCUR[t.n];if(!s||t.s.indexOf(s)<0)s=t.s[0]||"";TGCUR[t.n]=s;return s}
function tgSet(t,sub,list){
  list=gSort(list.slice());
  if(!t.tg)t.tg={};
  if(list.length)t.tg[sub]=list;else delete t.tg[sub];
  if(!Object.keys(t.tg).length)delete t.tg;
}
function tgsStr(t){var o=t.tg||{};return Object.keys(o).filter(function(s){return o[s]&&o[s].length}).map(function(s){return s+"|"+o[s].join(",")}).join("; ")}
function tgsParse(v){var o={};String(v||"").split(";").forEach(function(p){var a=p.split("|"),s=a[0].trim(),g=(a[1]||"").split(",").map(function(x){return x.trim()}).filter(Boolean);if(s&&g.length)o[s]=g});return o}
function daySum(t){
  var all=DN.slice(0,S.days),sel=all.filter(function(x,j){return(t.nd||[]).indexOf(j)<0});
  return sel.length===all.length?"Все дни":(sel.length?sel.join(", "):"Нет дней");
}
function daySel(t){
  return'<div class="f"><span>Дни</span><div class="cbw dsw" style="min-width:150px"><button type="button" class="g dbtn" style="text-align:left" title="Выбери дни: клик — выбрать или снять день, двойной клик — оставить только этот день">'+esc(daySum(t))+' \u25be</button><div class="cbl dlist" hidden>'
   +'<div class="o dall'+(daySum(t)==="Все дни"?" cur":"")+'" style="user-select:none" title="Выбрать все дни"><span style="display:inline-block;width:18px;color:var(--ac)">'+(daySum(t)==="Все дни"?"\u2713":"")+"</span>Все дни</div>"
   +DN.slice(0,S.days).map(function(x,j){var on=(t.nd||[]).indexOf(j)<0;return'<div class="o dopt'+(on?" cur":"")+'" data-d="'+j+'" style="user-select:none"><span style="display:inline-block;width:18px;color:var(--ac)">'+(on?"\u2713":"")+"</span>"+x+"</div>"}).join("")
   +'</div></div></div>';
}
/* группы, показываемые у преподавателя: его собственные + все группы отмеченных специальностей (как на вкладке «Предметы») */
function tgShown(t){
  var l=t.g.filter(function(g){return gVis(t,g)});
  return gSort(l);/* только группы преподавателя; новые добавляются через «Выбрать группу…» */
}
function tgChips(t){
  var cs=tgCur(t),as=tgAssigned(t,cs),all=tgShown(t),l=all;
  if(cs)l=all.filter(function(g){return as.indexOf(g)>=0});/* по умолчанию — только группы, закреплённые за выбранным предметом *//* по умолчанию — только группы, закреплённые за выбранным предметом; остальные группы преподавателя — через «Выбрать все» */
  return'<div class="row" style="margin:0 0 6px"><div class="f" style="max-width:100%;flex-basis:100%"><span style="font-size:13px;color:var(--mu)">Группы</span>'
   +'<div class="row" style="margin:6px 0 0;align-items:flex-end">'+tgSel(t)+(all.length&&cs?'<button type="button" data-tg="all" title="Закрепить за предметом все группы преподавателя">Выбрать все</button><button class="g" type="button" data-tg="none" title="Снять закрепление со всех групп">Снять все</button>':"")+tgDel(t)+"</div>"
   +'<div style="display:flex;flex-wrap:wrap;align-items:center;margin-top:6px">'
   +(l.length?l.map(function(g){var own=t.g.indexOf(g)>=0;return'<span class="chip'+(as.indexOf(g)>=0?" ok":"")+(g===PTG?" on":"")+'"'+' data-tg="tog" data-g="'+esc(g)+'" title="'+(own?(cs?"Клик — выбрать группу для редактирования (ещё раз — все группы). Ctrl+клик — открепить от предмета «"+esc(cs)+"»":"Сначала добавь предмет"):"Группа ещё не добавлена преподавателю — нажми, чтобы добавить")+'">'+esc(g)+(own?' <b data-tg="x" data-g="'+esc(g)+'" title="Убрать группу у преподавателя">\u00d7</b>':"")+"</span>"}).join(""):'<span class="mu">'+(cs&&all.length?'За предметом группы не закреплены — выбери группу в списке или нажми «Выбрать все»':'Выбери группу в списке — она добавится сама')+'</span>')
   +"</div></div></div>";
}
function tgEdit(el,r){
  var t=REF.t[+r.dataset.i];if(!t)return;
  if(el.dataset.k==="tgn"){var st0=TGSEL[t.n]||(TGSEL[t.n]={});st0.n=el.value;st0.exact=!!el._exact;st0.q=el._q||"";el._exact=false;if(el.value)tgAddNum(t);return}
  if(el.dataset.k==="tgx"){var qx=el._exact?el.value:(el._q||el.value);el._exact=false;if(el.value)tgDelNum(t,qx);return}
}
function tgTog(t,gg){
    var cs0=tgCur(t);
    if(t.g.indexOf(gg)<0){
      /* группа специальности, которой у преподавателя ещё нет: добавляем; если за предметом уже закреплены группы — закрепляем и её */
      var pre=cs0?tgAssigned(t,cs0).slice():[];
      t.g.push(gg);addGroup(gg);gSort(t.g);spFromGroups(t);
      if(pre.length){pre.push(gg);tgSet(t,cs0,pre)}
      rsave();renderT();refreshAll();return;
    }
    if(!cs0){askAlert("Сначала добавь преподавателю предмет и выбери его.");return}
    var ls=tgAssigned(t,cs0).slice(),ix=ls.indexOf(gg);
    if(ix>=0)ls.splice(ix,1);else ls.push(gg);
    tgSet(t,cs0,ls);rsave();renderT();refreshAll();return;
  }
function tgClick(e){
  var b=e.target.closest("[data-tg]");if(!b)return;
  var r=b.closest(".tr");if(!r)return;var t=REF.t[+r.dataset.i];if(!t)return;
  var a=b.dataset.tg;
  if(a==="sel"){if(e.target.closest("[data-a]"))return;TGCUR[t.n]=b.dataset.s;PTG="";PNEW=false;PKEEP=b.dataset.s;renderT();return}
  if(a==="all"||a==="none"){
    e.preventDefault();var cs1=tgCur(t);if(!cs1)return;
    if(a==="all"){var sh=tgShown(t);sh.forEach(function(g){if(t.g.indexOf(g)<0){t.g.push(g);addGroup(g)}});gSort(t.g);spFromGroups(t);tgSet(t,cs1,sh)}else tgSet(t,cs1,[]);
    rsave();renderT();refreshAll();return;
  }
  if(a==="tog"){
    var ggt=b.dataset.g,cst=tgCur(t);if(e.detail>1)return;
    if(e.ctrlKey||e.metaKey||t.g.indexOf(ggt)<0||!cst){tgTog(t,ggt);return}
    PNEW=false;PKEEP=cst;PTG=(PTG===ggt?"":ggt);renderT();return;
  }
  if(a==="x"){var g=b.dataset.g;tClean(t,function(x){return x!==g});rsave();renderT();refreshAll();return}
  if(a==="add"){tgAddNum(t)}
}
function renderT(){
  renderG();
  /* копии кафедры и специальностей на вкладке «Справочник» (главные — на вкладке «Кафедры и группы») */
  $("ed2").innerHTML='<option value="__all">Все кафедры</option>'+$("ed").innerHTML.replace(/<option value="__new__">[^<]*<\/option>/,"");$("ed2").value=PALL?"__all":$("ed").value;
  $("es2").innerHTML=PALL?'<span class="mu">—</span>':$("es").innerHTML;
  Array.prototype.forEach.call($("es2").querySelectorAll("input"),function(c,i){c.checked=$("es").querySelectorAll("input")[i]?$("es").querySelectorAll("input")[i].checked:false});
  var d=$("ed").value,sps=PALL?[]:esSel(),h="";
  var spOk=function(t){return PALL||PALLSBJ||!sps.length||sps.some(function(x){return t.sp.indexOf(x)>=0})};
  var lst=REF.t.filter(function(t){
    if(!PALL&&!PALLSBJ&&(t.d||"")!==d)return false;
    return spOk(t)||t.n===SELN;
  });
  if(!TNEW&&!lst.some(function(t){return t.n===SELN}))SELN="";
  $("tsel").innerHTML='<option value="">РЕАЛ</option>'+lst.map(function(t){return'<option value="'+esc(t.n)+'">'+esc(t.n)+"</option>"}).join("");$("tsel").value=TNEW?"__new__":SELN;
  $("tnw").style.display=TNEW?"":"none";$("tdel").style.display="";$("tdel").hidden=true;
  (function(){var ct=REF.t.filter(function(t){return t.n===SELN&&(t.d||"")===d})[0]||REF.t.filter(function(t){return t.n===SELN})[0],ps={};
    REF.t.forEach(function(t){if(t.pos)ps[t.pos]=1});$("tposl").innerHTML=Object.keys(ps).sort().map(function(x){return'<option value="'+esc(x)+'">'}).join("");
    $("dsw0").innerHTML=(ct&&!TNEW)?daySel(ct):TNEW?"":'<div class="f"><span>Дни</span><div class="cbw" style="min-width:150px"><button type="button" class="g" style="text-align:left;opacity:.6;cursor:default" disabled title="Сначала выбери преподавателя в списке «РЕАЛ»">Все дни \u25be</button></div></div>';
    $("tdel").hidden=!(ct&&!TNEW&&tmHas(ct.n));$("tposw").style.display=TNEW?"none":"";$("tpos").disabled=!ct;if(document.activeElement!==$("tpos"))$("tpos").value=ct&&ct.pos?ct.pos:""})();["tclr2","tera","tadd"].forEach(function(id){$(id).disabled=TNEW});
  var dopt=function(v){return REF.d.map(function(x){return'<option value="'+esc(x.id)+'"'+(x.id===v?" selected":"")+">"+esc(x.id)+"</option>"}).join("")};
  REF.t.forEach(function(t,i){
    if((!PALL&&!PALLSBJ&&(t.d||"")!==d)||t.n!==SELN){return}
    h+='<div class="tr" data-i="'+i+'" data-n="'+esc(t.n)+'">'+tgChips(t)
     +''
     +'<div class="row" style="margin:0 0 6px"><div class="f" style="max-width:100%;flex-basis:100%"><span style="font-size:13px;color:var(--mu)">Предметы</span></div></div>'+"<div>"+t.s.map(function(x,j){var ag=tgAssigned(t,x);return'<span class="chip'+(x===tgCur(t)?" on":"")+((t.ty&&t.ty[x])?" ok":"")+'" data-tg="sel" data-s="'+esc(x)+'" title="Нажми, чтобы выбрать предмет и закрепить за ним группы. Лекции / практики / лабораторные — ниже, в блоке «Предмет». Двойной клик по группе — занятия только для неё">'+esc(x)+(ag.length?' <em title="Закреплён за группами: '+esc(ag.join(", "))+'">· гр.: '+ag.length+'</em>':"")+'<b data-a="rs" data-j="'+j+'" title="Убрать">×</b></span>'}).join("")+"</div>"+'</div>';
  });
  $("tl").innerHTML=TNEW?"":(h||'<p class="mu">'+(lst.length?"Выбери преподавателя в списке «РЕАЛ».":"Здесь пока нет преподавателей.")+'</p>');[].forEach.call($("tl").querySelectorAll("select"),function(x){combo(x)});[].forEach.call($("tl").querySelectorAll('select[data-k="tgn"],select[data-k="tgx"]'),tgWire);
  /* блок «Предмет» ниже живёт вместе с преподавателем: любое изменение его групп и предметов сразу видно в занятиях */
  if(!$("tabR").hidden&&typeof renderP==="function"){try{renderP()}catch(e){if(window.console)console.error(e)}}
}
/* предмет в блоке «Предмет» = выбранный предмет преподавателя (PTG — группа с отдельными занятиями — сбрасывается) */
function tchSyncSubj(){
  var t=curT();PTG="";
  if(t&&t.s.length){var s=tgCur(t);if(s){PNEW=false;PKEEP=s}}
  if(!$("tabR").hidden){try{renderP()}catch(e){if(window.console)console.error(e)}}
}
$("ed2").onchange=function(){var v=this.value;if(v==="__all")PALL=true;else{PALL=false;$("ed").value=v}renderR();tchSyncSubj()};
$("es2").addEventListener("change",function(){
  var a=this.querySelectorAll("input"),b=$("es").querySelectorAll("input");
  /* смена специальности не должна сбрасывать выбранный предмет, даже если у этой специальности его нет в списке (как на вкладке «Предметы») */
  var keep=(!PNEW&&PSEL)?PSEL:"";
  Array.prototype.forEach.call(a,function(c,i){if(b[i])b[i].checked=c.checked});renderT();tchSyncSubj();
  if(keep&&PSEL!==keep&&subjAll().indexOf(keep)>=0){PKEEP=keep;renderP()}
});
$("tsel").onchange=function(){
  if(this.value==="__new__"){TPREV=SELN;TNEW=true;SELN="";renderT();$("tnn").focus();return}
  TNEW=false;SELN=this.value;renderT();tchSyncSubj();if(TMODE==="one")renderTS();updTB()};
$("tpos").readOnly=true;$("tpos").title="Должность берётся из файла «штат»";
$("tpos").oninput=function(){return;
  var d=$("ed").value,ct=REF.t.filter(function(t){return t.n===SELN&&(t.d||"")===d})[0]||REF.t.filter(function(t){return t.n===SELN})[0];
  if(!ct)return;var v=this.value.replace(/\s+/g," ").trim();if(v)ct.pos=v;else delete ct.pos;rsave();
};
$("tnx").onclick=function(){TNEW=false;SELN=TPREV;$("tnn").value="";$("tnp").value="";renderT()};
/* клик по фамилии преподавателя в таблице расписания -> он выбирается в поле «Преподаватель» */
$("txw").addEventListener("click",function(e){
  var th=e.target.closest("th.tpick");if(!th)return;
  var n=th.dataset.tn,t=REF.t.filter(function(x){return x.n===n})[0];
  if(!t){askAlert("Преподавателя «"+n+"» нет в справочнике.");return}
  TNEW=false;SELN=n;
  var ed=$("ed"),d=t.d||"";
  if(ed.value!==d&&[].some.call(ed.options,function(o){return o.value===d})){ed.value=d;PALL=false;renderR()}else renderT();
  tchSyncSubj();var ts=$("tsel");if(ts){ts.value=n;ts.scrollIntoView({behavior:"smooth",block:"center"})}
});
$("tdel").onclick=async function(){
  var i=REF.t.findIndex(function(t){return t.n===SELN});if(i<0)return;
  var t=REF.t[i];
  var ne=S.entries.filter(function(e){return e.tc===t.n}).length;
  if(!(await askConfirm('Удалить преподавателя "'+(t.f||t.n)+'"?'+(ne?"\nЕго занятия в расписании ("+ne+") тоже будут убраны.":""))))return;
  if(ne){S.entries=S.entries.filter(function(e){return e.tc!==t.n});save();render()}
  REF.t.splice(i,1);tmDel(t.n);SELN="";rsave();renderT();refreshAll();
};
$("es").addEventListener("change",renderT);
$("tna").onclick=function(){
  var v=$("tnn").value.trim();if(!v)return;
  var fl=abbr(v)!==v?v:"";v=abbr(v);
  if(REF.t.some(function(t){return t.n===v})){askAlert("Такой преподаватель уже есть.");return}
  var nt={n:v,f:fl,d:$("ed").value,sp:esSel(),g:[],s:[]},np=$("tnp").value.replace(/\s+/g," ").trim();if(np)nt.pos=np;
  REF.t.push(nt);REF.t.sort(byn);tmAdd(v);/* добавлен вручную: синхронизация со штатом его не удаляет */
  TNEW=false;SELN=v;$("tnn").value="";$("tnp").value="";rsave();renderT();refreshAll();
  Array.prototype.forEach.call($("tl").querySelectorAll(".tr"),function(r){if(r.dataset.n===v){r.scrollIntoView({block:"center"});var f=r.querySelector('[data-k="nm"]');if(f)f.focus()}});
};
$("tl").addEventListener("keydown",function(e){if(e.key==="Enter"&&e.target.classList.contains("gt")){e.preventDefault();e.target.blur()}});
$("tnn").addEventListener("keydown",function(e){if(e.key==="Enter")$("tna").click()});
$("tnp").addEventListener("keydown",function(e){if(e.key==="Enter")$("tna").click()});
$("tl").addEventListener("change",function(e){
  var el=e.target,r=el.closest(".tr"),k=el.dataset.k;if(!r||!k||k==="ns"||k==="ns2")return;if(k.charAt(0)==="t"&&k.charAt(1)==="g"){tgEdit(el,r);return}
  var t=REF.t[+r.dataset.i],v=el.value.trim();
  if(k==="day"){t.nd=Array.prototype.map.call(r.querySelectorAll('[data-k="day"]'),function(c,j){return c.checked?-1:j}).filter(function(x){return x>=0});Array.prototype.forEach.call(r.querySelectorAll('[data-k="day"]'),function(c){c.parentNode.classList.toggle("ok",c.checked)});rsave();var dh=r.querySelector(".dnh");if(dh)dh.hidden=r.querySelectorAll('[data-k="day"]:checked').length!==1;return}
  if(k==="nm"&&t.f){if(!v){el.value=t.f;return}t.f=v}else if(k==="nm"){
    var sh=abbr(v);
    if(!v||REF.t.some(function(x){return x!==t&&x.n===sh})){el.value=t.f||t.n;return}
    S.entries.forEach(function(x){if(x.tc===t.n)x.tc=sh});if(SELN===t.n)SELN=sh;t.n=sh;if(sh!==v)t.f=v;save();REF.t.sort(byn);
  }else if(k==="spc")t.sp=Array.prototype.map.call(r.querySelectorAll('[data-k="spc"]:checked'),function(x){return x.value});else if(k==="g"){
    var typed=L(v,",");
    if(GSRC){var mp={},bad=[];GR.forEach(function(x){if(!isDeleted(x))mp[gKey(x)]=x});typed=typed.map(function(x){var m=mp[gKey(x)];if(!m)bad.push(x);return m}).filter(Boolean);
      if(bad.length)askAlert("Этих групп нет в файле групп: "+bad.join(", ")+". Сначала создай их на вкладке «Добавить новое».")}
    t.g=gSort(t.g.filter(function(g){return!gVis(t,g)}).concat(typed));if(!GSRC)t.g.forEach(addGroup);spFromGroups(t)}else if(k==="gs"){if(v&&t.g.indexOf(v)<0)t.g.push(v);if(v)addGroup(v);gSort(t.g);spFromGroups(t)}else t[k]=v;
  rsave();renderT();refreshAll();
});
$("tl").addEventListener("click",tgClick);
$("pas").onclick=function(){
  var t=curT(),v=$("ps").value;if(!t||!v||v==="__new__")return;
  if(t.s.indexOf(v)<0){t.s.push(v);t.s.sort(byr)}
  TGCUR[t.n]=v;PTG="";PNEW=false;PKEEP=v;rsave();renderR();refreshAll();
};
/* выбор дней преподавателя: клик — выбрать/снять день, двойной клик — оставить только этот день */
function curT(){var d=$("ed").value;return REF.t.filter(function(t){return t.n===SELN&&(t.d||"")===d})[0]||REF.t.filter(function(t){return t.n===SELN})[0]}
function daySet(r,t,sel){
  t.nd=[];for(var j=0;j<S.days;j++)if(sel.indexOf(j)<0)t.nd.push(j);
  rsave();
  Array.prototype.forEach.call(r.querySelectorAll(".dopt"),function(o){var on=sel.indexOf(+o.dataset.d)>=0;o.classList.toggle("cur",on);o.firstChild.textContent=on?"\u2713":""});
  var da=r.querySelector(".dall");if(da){var all=sel.length===S.days;da.classList.toggle("cur",all);da.firstChild.textContent=all?"\u2713":""}
  var b=r.querySelector(".dbtn");if(b)b.textContent=daySum(t)+" \u25be";
  var dh=r.querySelector(".dnh");if(dh)dh.hidden=!teacherOneDay(t.n);
}
$("dsw0").addEventListener("click",function(e){
  var btn=e.target.closest&&e.target.closest(".dbtn");
  if(btn){var l=btn.parentNode.querySelector(".dlist");var was=l.hidden;
    Array.prototype.forEach.call(document.querySelectorAll(".dlist"),function(x){x.hidden=true});l.hidden=!was;return}
  var al=e.target.closest&&e.target.closest(".dall");
  if(al){var r0=$("dsw0"),t0=curT();if(!t0)return;var all=[];for(var k=0;k<S.days;k++)all.push(k);daySet(r0,t0,all);return}
  var o=e.target.closest&&e.target.closest(".dopt");if(!o)return;
  var r=$("dsw0"),t=curT();if(!t)return;
  var sel=[];for(var j=0;j<S.days;j++)if((t.nd||[]).indexOf(j)<0)sel.push(j);
  var d=+o.dataset.d,ix=sel.indexOf(d);if(ix>=0)sel.splice(ix,1);else sel.push(d);
  daySet(r,t,sel);
});
$("dsw0").addEventListener("dblclick",function(e){
  var o=e.target.closest&&e.target.closest(".dopt");if(!o)return;
  var r=$("dsw0"),t=curT();if(!t)return;
  e.preventDefault();daySet(r,t,[+o.dataset.d]);
});
document.addEventListener("click",function(e){if(e.target.closest&&e.target.closest(".dsw"))return;Array.prototype.forEach.call(document.querySelectorAll(".dlist"),function(x){x.hidden=true})});
$("tl").addEventListener("click",async function(e){
  var b=e.target.closest("[data-a]");if(!b)return;
  var r=b.closest(".tr"),i=+r.dataset.i,t=REF.t[i],a=b.dataset.a;
  if(a==="rs"){var _rx=t.s.splice(+b.dataset.j,1)[0];if(t.ty){delete t.ty[_rx];if(!Object.keys(t.ty).length)delete t.ty}if(t.tg){delete t.tg[_rx];if(!Object.keys(t.tg).length)delete t.tg}if(_rx===PSEL){PTG="";PKEEP=t.s[0]||""}}
  else if(a==="as"){var v=r.querySelector('[data-k="ns"]').value.trim();if(!v)return;if(PSRC&&!sbjSet()[v]){askAlert("Предмета «"+v+"» нет в файле предметов. Сначала добавь его на вкладке «Расписание» (блок «Добавить в справочник»).");return}if(t.s.indexOf(v)<0){t.s.push(v);t.s.sort(byr)}TGCUR[t.n]=v;PTG="";PNEW=false;PKEEP=v}
  else if(a==="dt"){if(!(await askConfirm('Удалить преподавателя "'+t.n+'"?')))return;var bs=tsSnap();REF.t.splice(i,1);SELN="";tsFire(bs)}
  rsave();renderR();refreshAll();
});
$("tl").addEventListener("keydown",function(e){if(e.key==="Enter"&&e.target.dataset.k==="ns"){e.preventDefault();e.target.closest(".tr").querySelector('[data-a="as"]').click()}});
/* ===== отдельный файл расписания преподавателей (raspisanie_prepodavatelei.xlsx) ===== */
var TH=null,tht=null,TCH_FILE="raspisanie_prepodavatelei.xlsx";
function tkst(t){var e=$("tk");if(e)e.textContent=t}
function tsync(now){
  if(!TH)return Promise.resolve();clearTimeout(tht);
  return new Promise(function(done){tht=setTimeout(async function(){
    try{
      if(!Object.keys(tchData().have).length){tkst("Расписание преподавателей пока пусто: файл «"+TH.name+"» не менялся");return}
      if(!(await ensureExcelJS()))throw new Error("библиотека ExcelJS не загрузилась (нет интернета?)");
      var buf=await makeXlsxFancy("teach");
      var w=await TH.createWritable();await w.write(buf);await w.close();
      tkst("Расписание преподавателей: файл: «"+TH.name+"» обновлён "+new Date().toLocaleTimeString().slice(0,5));
    }catch(e){tkst("Не удалось записать файл «"+TH.name+"»"+(e&&e.message?": "+e.message:""))}
    finally{done()}
  },now?0:600)});
}
async function tLink(){
  if(!window.showSaveFilePicker){$("tdl").onclick();return}
  try{
    var h=await showSaveFilePicker({id:"schedlast",suggestedName:TCH_FILE,types:[{description:"Excel",accept:{[XM]:[".xlsx"]}}]});
    if(await sameAs(h,[FH,RH,GH,PH])){askAlert(SAME_MSG);return}
    TH=h;hSet(h,"t");tkst("Расписание преподавателей сохраняется в файл «"+h.name+"» автоматически");tsync(true);
  }catch(e){if(!e||e.name!=="AbortError")$("tdl").onclick()}
}
$("tsv").onclick=tLink;
function autoOpenT0(){
  if(!window.showSaveFilePicker)return;
  hGet(async function(h){
    if(!h)return;
    try{
      if(await h.queryPermission({mode:"readwrite"})==="granted"){TH=h;tkst("Расписание преподавателей сохраняется в файл «"+h.name+"» автоматически");tsync(true)}
      else{var b=document.createElement("button");b.className="g";b.textContent="Подключить файл преподавателей «"+h.name+"»";
        b.onclick=async function(){try{if(await h.requestPermission({mode:"readwrite"})==="granted"){b.remove();TH=h;tkst("Расписание преподавателей сохраняется в файл «"+h.name+"» автоматически");tsync(true)}}catch(e){}};
        $("tk").textContent="";$("tk").appendChild(b)}
    }catch(e){}
  },"t");
}

/* ===== правки на вкладке «Для преподавателей» (предметы, группы, закрепление групп за предметом) переносятся в уже составленное расписание =====
   перед любым кликом / изменением в списке запоминаем, какие группы у каких преподавателей ведут какие предметы; после — сравниваем с новым состоянием
   и для каждого изменившегося предмета, который уже стоит в расписании, вызываем schedSync (см. subjects.js): убранные группы → пары убираются, добавленные → достраиваются */
function tsSnap(){var m={};REF.t.forEach(function(t){tchPlan(t).items.forEach(function(it){(m[it.s]=m[it.s]||{})[t.n]=it.gs.slice()})});return m}
function tsFire(bf){
  if(!bf||!S.entries.length)return;
  var af=tsSnap(),ks={};Object.keys(bf).concat(Object.keys(af)).forEach(function(k){ks[k]=1});
  Object.keys(ks).forEach(function(s){
    if(JSON.stringify(bf[s]||{})===JSON.stringify(af[s]||{}))return;
    if(!S.entries.some(function(e){return e.s===s}))return;
    schedSyncUI(s,bf[s]||{});
  });
}
["click","change"].forEach(function(ev){$("tl").addEventListener(ev,function(){var b=tsSnap();setTimeout(function(){tsFire(b)},60)},true)});
