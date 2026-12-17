/* Два списка преподавателей: ПЛАТОН (кто числится) и РЕАЛ (кто ведёт). Список ПЛАТОН повторяет список РЕАЛ. */
(function(){
  var KEY="platon1",M={},pend="",hp="",ht="",ls="",keepHp=false,sp=$("tselp"),ts=$("tsel");
  try{M=JSON.parse(localStorage.getItem(KEY)||"{}")||{}}catch(e){}
  function k(t,s){return t+"\u0001"+s}
  function store(){IX=null;try{localStorage.setItem(KEY,JSON.stringify(M))}catch(e){}}
  function mine(t){return Object.keys(M).filter(function(x){return x.indexOf(k(t,""))===0})}
  var IX=null;
  function nn(x){return String(x==null?"":x).toLowerCase().replace(/ё/g,"е").replace(/\s+/g,"")}
  function idx(){
    if(IX)return IX;IX={};
    Object.keys(M).forEach(function(x){var i=x.indexOf("\u0001"),q=nn(x.slice(0,i))+"\u0001"+nn(x.slice(i+1));if(!IX[q])IX[q]=M[x]});
    return IX;
  }
  window.plGet=function(t,s){
    var v=M[k(t,s)]||M[k(t,"")];if(v)return v;
    var x=idx();return x[nn(t)+"\u0001"+nn(s)]||x[nn(t)+"\u0001"]||"";/* то же имя, но записанное иначе: «Михайлиди И. И.» = «Михайлиди И.И.» */
  };
  window.plSet=function(t,s,p){
    if(p&&(p!==t||M[k(t,"")]))M[k(t,s)]=p;else delete M[k(t,s)];
    store();
  };
  /* выбор в списке действует на все предметы преподавателя */
  function pick(t,p){mine(t).forEach(function(x){delete M[x]});if(p)M[k(t,"")]=p;store();render()}
  function shown(t){
    var v=mine(t).map(function(x){return M[x]});
    return M[k(t,"")]||(v.length&&v.every(function(x){return x===v[0]})?v[0]:"");
  }
  /* предмет, выбранный у текущего РЕАЛ (тот же, что в блоке «Предмет» и подсвеченный среди предметов преподавателя) */
  function curSubj(){
    var t=SELN?REF.t.filter(function(x){return x.n===SELN})[0]:null;
    return t&&t.s&&t.s.length&&typeof tgCur==="function"?tgCur(t):"";
  }
  function fill(){
    if(SELN&&pend){pick(SELN,pend);pend=""}
    /* предмет сменился (выбран в списке «Предмет» или нажат среди предметов преподавателя) — ПЛАТОН берётся из связи «РЕАЛ + предмет» */
    var cs=curSubj();
    if(cs!==ls){ls=cs;if(!keepHp)hp=ht=""}
    keepHp=false;
    var cur=hp&&SELN===ht?hp:SELN?((cs?plGet(SELN,cs):shown(SELN))||SELN):pend;/* связи нет — ПЛАТОН = тот же преподаватель, как в расписании */
    var names=[].map.call($("tsel").options,function(o){return o.value}).filter(Boolean);
    if(cur&&names.indexOf(cur)<0)names.push(cur);
    sp.innerHTML='<option value="">ПЛАТОН</option>'+names.map(function(n){return'<option value="'+esc(n)+'">'+esc(n)+"</option>"}).join("");
    sp.value=cur;
  }
  combo(sp);
  /* РЕАЛ для выбранного ПЛАТОН: тот, кто уже связан с ним (из выписки или выбора), иначе он же */
  function realFor(p){
    var l=Object.keys(M).filter(function(x){return M[x]===p}).map(function(x){return x.split("\u0001")[0]});
    var has=function(n){return[].some.call(ts.options,function(o){return o.value===n})};
    return l.filter(function(n){return n!==p&&has(n)})[0]||p;
  }
  var pickReal=ts.onchange;
  sp.onchange=function(){
    var p=this.value;
    if(SELN&&!(hp&&SELN===ht)){pick(SELN,p);return}/* РЕАЛ выбран вручную — только связываем */
    hp=p;ht=p?realFor(p):"";pend="";keepHp=true;/* РЕАЛ подставляется автоматически — выбранный ПЛАТОН не сбрасывать */
    ts.value=ht;pickReal.call(ts);
  };
  /* РЕАЛ заменили после автоподстановки — выбранный ПЛАТОН остаётся за новым преподавателем */
  ts.onchange=function(){if(hp&&SELN===ht&&this.value)pend=hp;hp=ht="";return pickReal.apply(this,arguments)};
  var _r=renderT;renderT=function(){var x=_r.apply(this,arguments);fill();return x};
  fill();render();
})();
