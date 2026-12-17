/* ПОСЛЕДНИЙ ИМПОРТ: для каждой вкладки (расписание групп, справочник преподавателей, группы, предметы, нагрузка кафедры, штат) запоминается
   последний выбранный файл — имя, время и сам файл (в браузере, IndexedDB). На вкладке «Файлы» показан список с кнопкой «Загрузить снова».
   Подключается после staff.js, до app.js. */
var LI_KEY="lastimp1";
var LI_KINDS=[
  {k:"sched",t:"Расписание групп",inp:null},
  {k:"ref",t:"Справочник преподавателей",inp:"rfi"},
  {k:"gr",t:"Группы",inp:"gfi"},
  {k:"subj",t:"Предметы",inp:"pfi"},
  {k:"plan",t:"Нагрузка кафедры",inp:"nlf"},
  {k:"staff",t:"Штат",inp:"stf"}
];
function liMeta(){try{return JSON.parse(localStorage.getItem(LI_KEY)||"{}")||{}}catch(e){return{}}}
function liSet(kind,f){
  if(!f||!f.name)return;
  var m=liMeta();m[kind]={name:f.name,size:f.size||0,t:Date.now()};
  try{localStorage.setItem(LI_KEY,JSON.stringify(m))}catch(e){}
  try{hSet(f,"li_"+kind)}catch(e){}/* сам файл — чтобы его можно было загрузить снова без выбора */
  liRender();
}
function liFmt(t){try{return new Date(t).toLocaleString("ru-RU",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})}catch(e){return""}}
function liAgain(kind){
  hGet(function(f){
    var d=LI_KINDS.filter(function(x){return x.k===kind})[0];
    if(!f){askAlert("Файл не сохранился в браузере — выбери его заново.");return}
    if(kind==="sched"){loadFile(f);return}
    var el=document.getElementById(d.inp);if(!el)return;
    try{var dt=new DataTransfer();dt.items.add(f);el.files=dt.files;el.dispatchEvent(new Event("change"))}
    catch(e){askAlert("Не удалось открыть сохранённый файл — выбери его заново.")}
  },"li_"+kind);
}
function liRender(){
  var box=document.getElementById("lastimp");
  if(!box)return;
  var m=liMeta();box.textContent="";
  var any=LI_KINDS.filter(function(d){return m[d.k]});
  if(!any.length)return;
  var h=document.createElement("div");h.className="u4";h.textContent="Последний импорт из файла:";box.appendChild(h);
  any.forEach(function(d){
    var r=document.createElement("div");r.className="u4";
    r.appendChild(document.createTextNode(d.t+": «"+m[d.k].name+"», "+liFmt(m[d.k].t)+" "));
    var b=document.createElement("button");b.type="button";b.className="g";b.textContent="Загрузить снова";
    b.onclick=function(){liAgain(d.k)};r.appendChild(b);box.appendChild(r);
  });
}
/* запоминаем файл в момент выбора */
(function(){
  function wrapIn(id,kind){var e=document.getElementById(id);if(!e||!e.onchange)return;var o=e.onchange;e.onchange=function(){var f=this.files&&this.files[0];if(f)liSet(kind,f);return o.apply(this,arguments)}}
  wrapIn("rfi","ref");wrapIn("gfi","gr");wrapIn("pfi","subj");wrapIn("nlf","plan");wrapIn("stf","staff");
  if(typeof loadFile==="function"){var _lf=loadFile;loadFile=function(f){if(f)liSet("sched",f);return _lf.apply(this,arguments)}}
  liRender();
})();
