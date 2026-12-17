/* СВЯЗЬ ГРУППЫ МЕЖДУ ВКЛАДКАМИ. Кафедра, специальности, преподаватель и предмет на каждой вкладке («Расписание», «Добавить новое»,
   «Преподаватели и предметы») выбираются отдельно и друг на друга не влияют. Общей остаётся только выбранная группа:
   что выбрано в «Расписании», то выбрано и на вкладке «Добавить новое», и наоборот.
   Подключается после app.js. */
var PIN_DIRTY=false,PIN_UP=false,PIN_BUSY=false;
/* группа из «Расписания» → вкладки (при открытии вкладки) */
function pinDown(){
  PIN_BUSY=true;
  try{
    if(SF.g.length){
      var g=SF.g[SF.g.length-1],sp=specOf(g)||COM;RNEW=false;
      var rsp=$("rsp");if(rsp)keep(rsp,sp);
      renderG();
      var rg=$("rg");if(rg)keep(rg,g);
    }
    PIN_DIRTY=false;
  }catch(e){if(window.console)console.error(e)}
  finally{PIN_BUSY=false}
}
/* группа на вкладке → фильтр «Расписания» */
function pinUp(){
  if(PIN_BUSY||DNEW)return;
  try{
    var gv=$("rg").value;SF.g=gv?[gv]:[];
    PIN_UP=true;sfFill();sfApply();
  }catch(e){if(window.console)console.error(e)}
  finally{PIN_UP=false}
}
(function(){
  if(typeof sfApply==="function"){var _sa=sfApply;sfApply=function(){var r=_sa.apply(this,arguments);if(!PIN_UP)PIN_DIRTY=true;return r}}
  if(typeof tab==="function"){var _tab=tab;tab=function(x){if(PIN_DIRTY&&x==="k")pinDown();return _tab.apply(this,arguments)}}
  var rg=$("rg");if(rg){var o=rg.onchange;rg.onchange=function(){var r=o?o.apply(this,arguments):undefined;pinUp();return r}}
})();
