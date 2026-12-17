/* АВТОПЕРЕСЧЁТ РАСПИСАНИЯ. После первого нажатия «Добавить в расписание» расписание следит за правками на всех вкладках
   (преподаватели, группы, предметы, кредиты, лекции / практики / лабораторные, аудитории, выходные дни): через секунду после правки
   лишние пары убираются, изменившиеся ставятся заново, недостающие добавляются с учётом всех наложений (та же расстановка, что у кнопки).
   Отключается кнопкой «Очистить» до следующего «Добавить в расписание». */
var LIVE=false,_lvT=null,_lvBusy=false,_lvBad=[];
LIVE=true;/* включён всегда; «Очистить» отключает до следующего «Добавить в расписание» */
function liveSet(v){LIVE=!!v;if(!LIVE)liveMsg("")}
function liveLater(){if(!LIVE||_lvBusy)return;clearTimeout(_lvT);_lvT=setTimeout(liveSync,1000)}
function liveMsg(txt,bad){
  var el=document.getElementById("liveMsg");
  if(!el)return;
  el.textContent=txt||"";
  if(bad&&bad.length){var a=document.createElement("a");a.href="#";a.textContent=" Подробности";a.onclick=function(e){e.preventDefault();showUnplaced(bad)};el.appendChild(a)}
}
function liveSync(){
  if(!LIVE||_lvBusy||!S.entries.length)return;_lvBusy=true;/* пока расписание пусто, ничего не ставится — сначала «Добавить в расписание» */
  var oldSF=SFON;SFON=false;
  try{
    var want={},tset={};
    REF.t.forEach(function(t){tset[t.n]=t;tchPlan(t).items.forEach(function(it){it.gs.forEach(function(g){want[t.n+"\u0001"+it.s+"\u0001"+g]=it})})});
    /* стоящие пары по ключу преподаватель + предмет + группа */
    var by={},order=[];
    S.entries.forEach(function(e){var k=e.tc+"\u0001"+e.s+"\u0001"+e.g;if(!by[k]){by[k]=[];order.push(k)}by[k].push(e)});
    var drop={},saved=[],need={},removed=0,rooms=0,changed=0;
    order.forEach(function(k){
      var ge=by[k],f=ge[0],t=tset[f.tc];
      if(!t)return;/* преподавателя нет в справочнике — пары не трогаем */
      var it=want[k];
      if(!it){ge.forEach(function(e){drop[S.entries.indexOf(e)]=1});removed+=ge.length;return}
      var bad=ge.some(function(e){return(t.nd&&t.nd.indexOf(e.day)>=0)||gOff(e.g,e.day)||!(e.day>=0&&e.day<S.days)||slots(e).some(function(x){return x.p<1||x.p>dayPairLimit(x.d)})});
      var want0={};it.p.forEach(function(q){want0[q.t]=(want0[q.t]||0)+q.n});
      if(bad||cntKey(partsCnt(ge))!==cntKey(want0)){
        saved.push({tc:f.tc,s:f.s,g:f.g,list:ge});ge.forEach(function(e){drop[S.entries.indexOf(e)]=1});need[t.n]=1;changed++;return}
      ge.forEach(function(e){(e.parts||[]).forEach(function(x){var q=it.p.filter(function(z){return z.t===x.t})[0],r=q?(q.r||""):"";if((x.r||"")!==r){x.r=r;rooms++}})});
    });
    /* чего не хватает */
    Object.keys(want).forEach(function(k){if(!by[k]){var tn=k.split("\u0001")[0];need[tn]=1}});
    if(removed||changed)S.entries=S.entries.filter(function(e,i){return!drop[i]});
    var list=REF.t.filter(function(t){return need[t.n]}),r=null,built=0,badList=[];
    if(list.length){r=tchBuild(list,undefined,true);built=r.cnt||0;badList=r.badList||[]}
    var kept=0;
    saved.forEach(function(x){
      if(S.entries.some(function(e){return e.tc===x.tc&&e.s===x.s&&e.g===x.g}))return;
      x.list.forEach(function(e){if(!conflict(e)){S.entries.push(e);kept++}})});
    if(removed||changed||rooms||built||kept||list.length){
      save();render();
      try{if(document.getElementById("tabR")&&!document.getElementById("tabR").hidden&&typeof renderTS==="function")renderTS()}catch(e){}
      var out=[];if(removed)out.push("убрано пар: "+removed);if(changed)out.push("пересчитано занятий: "+changed);if(built)out.push("поставлено: "+built);
      if(badList.length)out.push("не поместилось: "+badList.length);
      if(r&&r.forced&&r.forced.length)out.push("с наложением: "+r.forced.length);
      if(r&&r.jfail&&r.jfail.length)out.push("отдельно от общей пары: "+r.jfail.length+" — "+r.jfail[0]);
      liveMsg("Расписание обновлено автоматически"+(out.length?" ("+out.join(", ")+")":"")+".",badList);
    }
  }catch(e){if(window.console)console.error(e)}
  finally{SFON=oldSF;_lvBusy=false}
}
/* правки справочника и групп запускают пересчёт */
(function(){
  if(typeof rsave==="function"){var _r=rsave;rsave=function(){var x=_r.apply(this,arguments);liveLater();return x}}
  if(typeof gsave==="function"){var _g=gsave;gsave=function(){var x=_g.apply(this,arguments);liveLater();return x}}
  var add=document.getElementById("add"),clr=document.getElementById("clr"),prn=document.getElementById("prn");
  if(add)add.addEventListener("click",function(){liveSet(true)});
  /* «Очистить» убирает пары — автопересчёт выключается, иначе после следующей правки они вернулись бы */
  if(clr)clr.addEventListener("click",function(){var n=S.entries.length,t0=Date.now(),iv=setInterval(function(){if(document.querySelector(".modal-ov")&&Date.now()-t0<60000)return;clearInterval(iv);if(S.entries.length<n)liveSet(false)},200)});
})();
