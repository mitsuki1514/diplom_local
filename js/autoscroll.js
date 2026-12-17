/* АВТОПРОКРУТКА ПРИ ПЕРЕТАСКИВАНИИ ПАР: пока пара тянется, у верхнего и нижнего края окна страница сама прокручивается вверх / вниз
   (у левого и правого края блока с таблицей — влево / вправо). Чем ближе к краю, тем быстрее, но спокойно: узкая зона у края
   и плавный разгон (первые ~0,8 с после входа в зону прокрутка медленная), чтобы можно было остановиться на нужном дне.
   Прокрутить можно и колёсиком мыши — во время перетаскивания (см. dragmove.js).
   Таймер (а не requestAnimationFrame): во время перетаскивания браузер может не вызывать кадры анимации, а таймеры работают.
   Подключается после schedule.js. */
(function(){
  var EDGE=70,MAXV=10,RAMP=800,drag=false,x=0,y=0,iv=0,zv=0,zh=0;
  document.documentElement.setAttribute("data-autoscroll","1");/* признак того, что файл загружен */
  function speed(d){/* d — расстояние до края; ближе к краю — быстрее */
    if(d>=EDGE)return 0;
    var k=(EDGE-Math.max(d,0))/EDGE;return Math.ceil(MAXV*k*k)+2;
  }
  function wrapOf(el){while(el&&el!==document.body){if(el.classList&&el.classList.contains("wrap"))return el;el=el.parentNode}return null}
  function scroller(){return document.scrollingElement||document.documentElement}
  function ramp(z,on){/* плавный разгон: 20% скорости при входе в зону, 100% через RAMP мс */
    if(!on)return[0,0];
    var t=z||Date.now();return[t,Math.min(1,0.2+0.8*(Date.now()-t)/RAMP)];
  }
  function tick(){
    if(!drag)return;
    var H=window.innerHeight,v=0,sc=scroller();
    if(y<EDGE)v=-speed(y);else if(H-y<EDGE)v=speed(H-y);
    var rv=ramp(zv,!!v);zv=rv[0];
    if(v){v=(v<0?-1:1)*Math.max(1,Math.round(Math.abs(v)*rv[1]));var b=sc.scrollTop;sc.scrollTop=b+v;if(sc.scrollTop===b)window.scrollBy(0,v)}
    var w=null;try{w=wrapOf(document.elementFromPoint(x,Math.min(Math.max(y,1),H-1)))}catch(e){}
    var hv=0;
    if(w){
      var r=w.getBoundingClientRect();
      if(x-r.left<EDGE/2)hv=-speed((x-r.left)*2);else if(r.right-x<EDGE/2)hv=speed((r.right-x)*2);
    }
    var rh=ramp(zh,!!hv);zh=rh[0];
    if(hv&&w){hv=(hv<0?-1:1)*Math.max(1,Math.round(Math.abs(hv)*rh[1]));w.scrollLeft+=hv}
  }
  function pos(e){/* в конце перетаскивания браузер отдаёт 0,0 — такие значения пропускаем */
    if(e.clientX===0&&e.clientY===0&&e.screenX===0&&e.screenY===0)return;
    x=e.clientX;y=e.clientY;
  }
  function start(e){drag=true;zv=zh=0;pos(e);if(!iv)iv=setInterval(tick,16)}
  function stop(){drag=false;if(iv){clearInterval(iv);iv=0}}
  document.addEventListener("dragstart",start,true);
  document.addEventListener("dragover",function(e){if(!drag)start(e);else pos(e)},true);
  document.addEventListener("drag",function(e){if(drag)pos(e)},true);
  document.addEventListener("dragend",stop,true);
  document.addEventListener("drop",stop,true);
  window.addEventListener("blur",stop);
  document.addEventListener("keydown",function(e){if(e.key==="Escape")stop()},true);
})();
