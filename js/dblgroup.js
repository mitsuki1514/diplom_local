/* ДВОЙНОЙ КЛИК ПО ГРУППЕ В РАСПИСАНИИ: группа выбирается (попадает в фильтр) и в таблице остаётся только она; ещё один двойной клик возвращает все группы. Подключается после pin.js. */
document.addEventListener("click",function(e){
  if(e.detail<2)return;
  var th=e.target&&e.target.closest?e.target.closest("#xw th[data-g]"):null;if(!th)return;
  e.stopImmediatePropagation();e.preventDefault();
  var g=th.getAttribute("data-g");
  if(SFTG===g)SFTG="";else{SFTG=g;if(SF.g.indexOf(g)<0)SF.g.push(g)}
  sfFill();sfApply();
},true);
