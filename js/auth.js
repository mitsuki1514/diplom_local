/* ЛОКАЛЬНЫЙ ВХОД: администраторы и профили преподавателей.
   Учётные записи хранятся только в localStorage этого браузера.
   Администратор видит все вкладки. Профиль преподавателя привязан к преподавателю из справочника
   и показывает только его расписание (без правок).
   Это скрывает административные вкладки в интерфейсе, но не является серверной защитой. */
(function(){
  "use strict";
  var USERS_KEY="sched_admin_users_v1",SESSION_KEY="sched_admin_session_v1",ITERATIONS=120000;
  var ROLE_ADMIN="admin",ROLE_TEACHER="teacher";
  var activeLogin="",activeRole="",activeTeacher="",baseTab=window.tab,dialog=document.getElementById("loginDialog");
  var $=function(id){return document.getElementById(id)};

  function normalizeLogin(s){return String(s||"").trim().toLocaleLowerCase("ru-RU")}
  function roleOf(u){return u&&u.role===ROLE_TEACHER?ROLE_TEACHER:ROLE_ADMIN}/* записи без роли — прежние администраторы */
  function getUsers(){
    var raw=localStorage.getItem(USERS_KEY);
    if(raw===null)return null;
    var users=JSON.parse(raw);
    if(!Array.isArray(users))throw new Error("Список учётных записей повреждён.");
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
  function newUser(login,password,role,teacher){
    var salt=randomSalt();
    return hashPassword(password,salt).then(function(hash){
      var u={login:login,salt:salt,hash:hash,role:role||ROLE_ADMIN};
      if(u.role===ROLE_TEACHER)u.teacher=teacher;
      return u;
    });
  }
  function status(id,message,kind){
    var e=$(id);if(!e)return;e.textContent=message||"";e.className="mu"+(kind?" auth-"+kind:"");
  }

  /* ===== список преподавателей для профиля ===== */
  function teacherNames(){
    var seen={},out=[];
    ((window.REF&&REF.t)||[]).forEach(function(t){if(t&&t.n&&!seen[t.n]){seen[t.n]=1;out.push(t.n)}});
    return out.sort(function(a,b){return String(a).localeCompare(String(b),"ru")});
  }
  function fillTeachers(){
    var sel=$("newAccTeacher");if(!sel)return;
    var cur=sel.value,names=teacherNames();
    sel.innerHTML='<option value="">— выбери преподавателя —</option>'+names.map(function(n){return'<option value="'+esc(n)+'">'+esc(n)+"</option>"}).join("");
    if(names.indexOf(cur)>=0)sel.value=cur;else sel.value="";
  }
  function syncRoleForm(){
    var w=$("newAccTeacherW"),r=$("newAccRole");if(!w||!r)return;
    var isT=r.value===ROLE_TEACHER;
    w.hidden=!isT;
    if(isT)fillTeachers();
  }
  try{combo($("newAccTeacher"))}catch(e){}

  /* ===== список учётных записей ===== */
  function listUsers(){
    var list=$("adminAccountList");if(!list)return;list.textContent="";
    var users=getUsers()||[],names=teacherNames();
    users.forEach(function(u){
      var li=document.createElement("li"),nm=document.createElement("span"),role=document.createElement("span"),isT=roleOf(u)===ROLE_TEACHER;
      nm.className="acc-name";nm.textContent=u.login+(u.login==="admin"?" (по умолчанию)":"");
      role.className="acc-role";role.textContent=isT?"Преподаватель: "+(u.teacher||"—"):"Администратор";
      nm.appendChild(document.createTextNode(" "));nm.appendChild(role);
      if(isT&&u.teacher&&names.indexOf(u.teacher)<0){
        var miss=document.createElement("span");miss.className="acc-miss";miss.textContent=" · нет в справочнике";nm.appendChild(miss);
      }
      li.appendChild(nm);
      if(u.login!==activeLogin){
        var del=document.createElement("button");del.type="button";del.className="g";del.textContent="Удалить";
        del.setAttribute("data-del",u.login);li.appendChild(del);
      }
      list.appendChild(li);
    });
  }
  function removeUser(login){
    if(activeRole!==ROLE_ADMIN)return;
    ready.then(function(){
      var users=getUsers()||[],u=users.filter(function(x){return x.login===login})[0];
      if(!u)return;
      if(login===activeLogin)throw new Error("Нельзя удалить свою учётную запись.");
      if(roleOf(u)===ROLE_ADMIN&&users.filter(function(x){return roleOf(x)===ROLE_ADMIN}).length<2)throw new Error("Нельзя удалить последнего администратора.");
      return askConfirm("Удалить учётную запись «"+login+"»?").then(function(ok){
        if(!ok)return;
        putUsers(users.filter(function(x){return x.login!==login}));
        listUsers();status("adminAccountStatus","Учётная запись удалена.","ok");
      });
    }).catch(function(err){status("adminAccountStatus",err.message||"Не удалось удалить учётную запись.","error")});
  }

  /* ===== режим «только просмотр своего расписания» у преподавателя ===== */
  function applyScheduleScope(){
    var teacher=activeRole===ROLE_TEACHER;
    window.SCHED_RO=teacher;
    document.body.classList.toggle("role-teacher",teacher);
    if(typeof SF==="undefined")return;
    if(teacher){
      SF.d="";SF.sp=[];SF.g=[];SF.s="";SF.t=activeTeacher;
      if(typeof SFTG!=="undefined")SFTG="";
    }else if(applyScheduleScope.wasTeacher){
      SF.d="";SF.sp=[];SF.g=[];SF.s="";SF.t="";
      if(typeof SFTG!=="undefined")SFTG="";
    }
    applyScheduleScope.wasTeacher=teacher;
  }
  /* у профиля преподавателя пара подходит, если он указан как РЕАЛ или как ПЛАТОН */
  if(typeof window.sfEntryOk==="function"){
    var baseEntryOk=window.sfEntryOk;
    window.sfEntryOk=function(e){
      if(activeRole===ROLE_TEACHER&&activeTeacher){
        var shown=typeof window.plShow==="function"?window.plShow(e):"";
        return e.tc===activeTeacher||shown===activeTeacher;
      }
      return baseEntryOk.apply(this,arguments);
    };
  }
  /* заголовок «полугодие / учебный год» можно править кликом — у преподавателя это закрыто */
  document.addEventListener("beforeinput",function(e){
    if(!window.SCHED_RO)return;
    var t=e.target;if(t&&t.closest&&t.closest(".hf,.yf"))e.preventDefault();
  },true);
  document.addEventListener("keydown",function(e){
    if(!window.SCHED_RO)return;
    var t=e.target;if(t&&t.closest&&t.closest(".hf,.yf")&&e.key!=="Tab")e.preventDefault();
  },true);

  function showAuth(){
    var logged=!!activeLogin,admin=logged&&activeRole===ROLE_ADMIN,teacher=logged&&activeRole===ROLE_TEACHER;
    applyScheduleScope();
    $("adminTabs").hidden=!admin;
    $("sfb").hidden=!admin;
    $("authWho").hidden=!logged;
    $("authWho").textContent=admin?"Администратор: "+activeLogin:teacher?"Преподаватель: "+(activeTeacher||activeLogin):"";
    $("authOpen").hidden=logged;
    $("authLogout").hidden=!logged;
    $("adminAccountCard").hidden=!admin;
    $("scheduleAdminActions").hidden=!admin;
    if(typeof sfFill==="function")sfFill();
    if(typeof sfApply==="function")sfApply();
    if(admin){syncRoleForm();listUsers()}
  }
  function openLogin(){
    if(dialog&&!dialog.open){status("authStatus","");dialog.showModal();$("authLogin").focus()}
  }
  function finishLogin(user){
    activeLogin=user.login;activeRole=roleOf(user);activeTeacher=activeRole===ROLE_TEACHER?(user.teacher||""):"";
    try{sessionStorage.setItem(SESSION_KEY,user.login)}catch(e){}
    showAuth();
    if(dialog&&dialog.open)dialog.close();
    $("authPassword").value="";
    if(typeof baseTab==="function")baseTab("s");
  }
  function init(){
    var users=getUsers();
    if(users===null){return Promise.resolve().then(function(){return newUser("admin","123",ROLE_ADMIN)}).then(function(admin){putUsers([admin]);return[admin]})}
    return Promise.resolve(users);
  }

  window.tab=function(x){
    if(!activeLogin&&x!=="s"){openLogin();return}
    if(activeRole===ROLE_TEACHER&&x!=="s")return;/* профиль преподавателя — только вкладка «Расписание» */
    return baseTab.apply(this,arguments);
  };
  $("authOpen").onclick=openLogin;
  $("authCancel").onclick=function(){dialog.close()};
  $("authLogout").onclick=function(){
    try{sessionStorage.removeItem(SESSION_KEY)}catch(e){}
    if(typeof baseTab==="function")baseTab("s");
    activeLogin="";activeRole="";activeTeacher="";showAuth();
  };
  $("adminLoginForm").onsubmit=function(e){
    e.preventDefault();status("authStatus","Проверяю логин…");
    ready.then(function(){
      if(!readyUsers)throw new Error("Не удалось открыть список учётных записей.");
      var login=normalizeLogin($("authLogin").value),password=$("authPassword").value,users=getUsers()||[];
      var user=users.filter(function(u){return u.login===login})[0];
      if(!user)return false;
      return hashPassword(password,user.salt).then(function(hash){return hash===user.hash?user:false});
    }).then(function(user){
      if(!user){status("authStatus","Неверный логин или пароль.","error");return}
      finishLogin(user);
    }).catch(function(err){status("authStatus",err.message||"Не удалось выполнить вход.","error")});
  };
  $("newAccRole").onchange=syncRoleForm;
  $("t5").addEventListener("click",function(){if(activeRole===ROLE_ADMIN){syncRoleForm();listUsers()}});
  $("adminAccountList").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-del]");
    if(b)removeUser(b.getAttribute("data-del"));
  });
  $("addAccount").onclick=function(){
    if(activeRole!==ROLE_ADMIN)return;
    status("adminAccountStatus","Сохраняю…");
    ready.then(function(){
      if(!readyUsers)throw new Error("Не удалось открыть список учётных записей.");
      var role=$("newAccRole").value===ROLE_TEACHER?ROLE_TEACHER:ROLE_ADMIN,teacher=role===ROLE_TEACHER?$("newAccTeacher").value:"";
      var login=normalizeLogin($("newAccLogin").value),password=$("newAccPassword").value,users=getUsers()||[];
      if(role===ROLE_TEACHER&&!teacher)throw new Error("Выбери преподавателя из справочника.");
      if(role===ROLE_TEACHER&&teacherNames().indexOf(teacher)<0)throw new Error("Такого преподавателя нет в справочнике.");
      if(!login||!password)throw new Error("Укажи логин и пароль.");
      if(/\s/.test(login))throw new Error("В логине не должно быть пробелов.");
      if(users.some(function(u){return u.login===login}))throw new Error("Такой логин уже существует.");
      return newUser(login,password,role,teacher).then(function(user){users.push(user);putUsers(users);return role});
    }).then(function(role){
      $("newAccLogin").value="";$("newAccPassword").value="";
      listUsers();status("adminAccountStatus",role===ROLE_TEACHER?"Профиль преподавателя добавлен.":"Администратор добавлен.","ok");
    }).catch(function(err){status("adminAccountStatus",err.message||"Не удалось добавить учётную запись.","error")});
  };

  var readyUsers=null;
  var ready=Promise.resolve().then(init).then(function(users){
    var saved="";
    try{saved=normalizeLogin(sessionStorage.getItem(SESSION_KEY)||"")}catch(e){}
    var user=saved?users.filter(function(u){return u.login===saved})[0]:null;
    if(user){activeLogin=user.login;activeRole=roleOf(user);activeTeacher=activeRole===ROLE_TEACHER?(user.teacher||""):""}
    else try{sessionStorage.removeItem(SESSION_KEY)}catch(e){}
    readyUsers=users;
    showAuth();
    return users;
  }).catch(function(err){
    status("authStatus",err.message||"Не удалось загрузить список учётных записей.","error");
    status("adminAccountStatus",err.message||"Не удалось загрузить список учётных записей.","error");
    return null;
  });
})();
