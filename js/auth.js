/* ЛОКАЛЬНЫЙ ВХОД АДМИНИСТРАТОРОВ.
   Учётные записи хранятся только в localStorage этого браузера.
   Это скрывает административные вкладки в интерфейсе, но не является серверной защитой. */
(function(){
  "use strict";
  var USERS_KEY="sched_admin_users_v1",SESSION_KEY="sched_admin_session_v1",ITERATIONS=120000;
  var activeLogin="",baseTab=window.tab,dialog=document.getElementById("loginDialog");
  var $=function(id){return document.getElementById(id)};

  function normalizeLogin(s){return String(s||"").trim().toLocaleLowerCase("ru-RU")}
  function getUsers(){
    var raw=localStorage.getItem(USERS_KEY);
    if(raw===null)return null;
    var users=JSON.parse(raw);
    if(!Array.isArray(users))throw new Error("Список администраторов повреждён.");
    return users;
  }
  function putUsers(users){localStorage.setItem(USERS_KEY,JSON.stringify(users))}
  function hex(bytes){return Array.prototype.map.call(bytes,function(x){return x.toString(16).padStart(2,"0")}).join("")}
  function unhex(s){var a=new Uint8Array(s.length/2);for(var i=0;i<a.length;i++)a[i]=parseInt(s.slice(i*2,i*2+2),16);return a}
  function randomSalt(){var a=new Uint8Array(16);window.crypto.getRandomValues(a);return hex(a)}
  function hashPassword(password,salt){
    if(!window.crypto||!window.crypto.subtle||!window.TextEncoder)throw new Error("Для входа нужен современный браузер с Web Crypto.");
    return window.crypto.subtle.importKey("raw",new TextEncoder().encode(String(password)),"PBKDF2",false,["deriveBits"])
      .then(function(key){return window.crypto.subtle.deriveBits({name:"PBKDF2",salt:unhex(salt),iterations:ITERATIONS,hash:"SHA-256"},key,256)})
      .then(function(bits){return hex(new Uint8Array(bits))});
  }
  function newUser(login,password){
    var salt=randomSalt();
    return hashPassword(password,salt).then(function(hash){return{login:login,salt:salt,hash:hash}});
  }
  function status(id,message,kind){
    var e=$(id);if(!e)return;e.textContent=message||"";e.className="mu"+(kind?" auth-"+kind:"");
  }
  function listUsers(){
    var list=$("adminAccountList");if(!list)return;list.textContent="";
    var users=getUsers()||[];
    users.forEach(function(u){
      var li=document.createElement("li");li.textContent=u.login+(u.login==="admin"?" (по умолчанию)":"");list.appendChild(li);
    });
  }
  function showAuth(){
    var logged=!!activeLogin;
    $("adminTabs").hidden=!logged;
    $("sfb").hidden=!logged;
    $("authWho").hidden=!logged;
    $("authWho").textContent=logged?"Администратор: "+activeLogin:"";
    $("authOpen").hidden=logged;
    $("authLogout").hidden=!logged;
    $("adminAccountCard").hidden=!logged;
    $("scheduleAdminActions").hidden=!logged;
    if(typeof sfFill==="function")sfFill();
    if(typeof sfApply==="function")sfApply();
    if(logged)listUsers();
  }
  function openLogin(){
    if(dialog&&!dialog.open){status("authStatus","");dialog.showModal();$("authLogin").focus()}
  }
  function finishLogin(login){
    activeLogin=login;
    try{sessionStorage.setItem(SESSION_KEY,login)}catch(e){}
    showAuth();
    if(dialog&&dialog.open)dialog.close();
    $("authPassword").value="";
    if(typeof baseTab==="function")baseTab("s");
  }
  function init(){
    var users=getUsers();
    if(users===null){return Promise.resolve().then(function(){return newUser("admin","123")}).then(function(admin){putUsers([admin]);return[admin]})}
    return Promise.resolve(users);
  }

  window.tab=function(x){
    if(!activeLogin&&x!=="s"){openLogin();return}
    return baseTab.apply(this,arguments);
  };
  $("authOpen").onclick=openLogin;
  $("authCancel").onclick=function(){dialog.close()};
  $("authLogout").onclick=function(){
    try{sessionStorage.removeItem(SESSION_KEY)}catch(e){}
    if(typeof baseTab==="function")baseTab("s");
    activeLogin="";showAuth();
  };
  $("adminLoginForm").onsubmit=function(e){
    e.preventDefault();status("authStatus","Проверяю логин…");
    ready.then(function(){
      if(!readyUsers)throw new Error("Не удалось открыть список администраторов.");
      var login=normalizeLogin($("authLogin").value),password=$("authPassword").value,users=getUsers()||[];
      var user=users.filter(function(u){return u.login===login})[0];
      if(!user)return false;
      return hashPassword(password,user.salt).then(function(hash){return hash===user.hash?user:false});
    }).then(function(user){
      if(!user){status("authStatus","Неверный логин или пароль.","error");return}
      finishLogin(user.login);
    }).catch(function(err){status("authStatus",err.message||"Не удалось выполнить вход.","error")});
  };
  $("addAdmin").onclick=function(){
    if(!activeLogin)return;
    status("adminAccountStatus","Сохраняю…");
    ready.then(function(){
      if(!readyUsers)throw new Error("Не удалось открыть список администраторов.");
      var login=normalizeLogin($("newAdminLogin").value),password=$("newAdminPassword").value,users=getUsers()||[];
      if(!login||!password)throw new Error("Укажи логин и пароль.");
      if(/\s/.test(login))throw new Error("В логине не должно быть пробелов.");
      if(users.some(function(u){return u.login===login}))throw new Error("Такой логин уже существует.");
      return newUser(login,password).then(function(user){users.push(user);putUsers(users)});
    }).then(function(){
      $("newAdminLogin").value="";$("newAdminPassword").value="";
      listUsers();status("adminAccountStatus","Администратор добавлен.","ok");
    }).catch(function(err){status("adminAccountStatus",err.message||"Не удалось добавить администратора.","error")});
  };

  var readyUsers=null;
  var ready=Promise.resolve().then(init).then(function(users){
    var saved="";
    try{saved=normalizeLogin(sessionStorage.getItem(SESSION_KEY)||"")}catch(e){}
    if(saved&&users.some(function(u){return u.login===saved}))activeLogin=saved;
    else try{sessionStorage.removeItem(SESSION_KEY)}catch(e){}
    readyUsers=users;
    showAuth();
    return users;
  }).catch(function(err){
    status("authStatus",err.message||"Не удалось загрузить список администраторов.","error");
    status("adminAccountStatus",err.message||"Не удалось загрузить список администраторов.","error");
    return null;
  });
})();
