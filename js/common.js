/* ОБЩЕЕ: данные (справочник REF, группы GR, предметы групп GS), состояние расписания S, утилиты, поле с поиском combo.
   Подключается первым. */
/* ПОЛУГОДИЯ: расписание (S) и справочник с предметами и нагрузкой (REF) хранятся отдельно для 1 и 2 полугодия.
   Здесь, до чтения данных, в рабочие ключи подставляются данные нужного полугодия (номер — из заголовка листа «Расписание»).
   Список групп, кафедры, специальности и преподаватели общие: новое полугодие начинается с пустого расписания и пустых предметов / нагрузки. */
(function(){try{
  var ls=localStorage,sh=(ls.getItem("semhalf1")||"").trim(),m=new Date().getMonth();
  var h=sh||((m>=7||m===0)?"I":"II"),hw=/^(II|2)$/i.test(h)?"2":"1",sy=(ls.getItem("semyear1")||"").trim(),yd=(m>=7?new Date().getFullYear():new Date().getFullYear()-1),want=hw+(/^\d{4}-\d{4}$/.test(sy)&&sy!==yd+"-"+(yd+1)?"_"+sy:""),have=ls.getItem("datahalf1"),fix=ls.getItem("halffix2");
  if(!have)have=want==="2"?"1":want;/* ключ данных: "1", "2" или "1_2027-2028" — у другого учебного года свои расписание и нагрузка *//* данные без метки считаются данными 1 полугодия */
  var force=want==="2"&&!fix&&have==="2";/* разовое исправление: в браузере остались данные 1 полугодия под меткой 2 */
  ls.setItem("halffix2","1");
  if(have===want&&!force){ls.setItem("datahalf1",want);return}
  if(force)have="1";
  ["sched4b","schedref1"].forEach(function(k){var v=ls.getItem(k);if(v!=null&&(!force||ls.getItem("half"+have+"_"+k)==null))ls.setItem("half"+have+"_"+k,v)});
  var s2=force?null:ls.getItem("half"+want+"_sched4b"),r2=force?null:ls.getItem("half"+want+"_schedref1");
  if(s2!=null)ls.setItem("sched4b",s2);
  else{var o={entries:[],view:"",days:6,pairs:8},cs=null;try{cs=JSON.parse(ls.getItem("sched4b")||"null")}catch(e){}
    if(cs&&cs.deletedGroups)o.deletedGroups=cs.deletedGroups;ls.setItem("sched4b",JSON.stringify(o))}
  if(r2!=null)ls.setItem("schedref1",r2);
  else{var R=null;try{R=JSON.parse(ls.getItem("schedref1")||"null")}catch(e){}
    if(R){R.sbj=[];R.cr={};R.mx={};R.sg={};R.cg={};(R.d||[]).forEach(function(d){if(d.sj)d.sj=[]});
      (R.t||[]).forEach(function(t){t.s=[];delete t.ty;delete t.tg;delete t.tyg});ls.setItem("schedref1",JSON.stringify(R))}}
  ls.setItem("datahalf1",want);
  ls.removeItem("staffsig1");ls.removeItem("vypsig1");ls.removeItem("vypsig2");/* штат и выписки загрузятся заново для нового полугодия */
}catch(e){}})();
/* ===== СПРАВОЧНИК (по умолчанию; дальше живёт в файле prepodavateli.xlsx) ===== */
var DEF={"d":[{"id":"Автоматизация и Информационные системы","specs":["БАУ","БИС"]},{"id":"Горное дело","specs":["БГД","БТМ"]},{"id":"Энергетика","specs":["БЭЭ","БТЭ"]},{"id":"Металлургия и естественно-научные дисциплины","specs":["БМТ","БМШ"]},{"id":"Строительство","specs":["БСТ"]},{"id":"Бизнес и управление имени профессора З.А. Галимова","specs":["БЭ","БМ","БФ"]},{"id":"Транспорт","specs":["БТТ","БОП"]}],"t":[{"n":"Акишев Т.Б.","f":"Акишев Толеутай Бодешович","d":"Автоматизация и Информационные системы","sp":["БАУ","БИС"],"g":["БАУ-21ВВ","БАУ-21ВВ(Калым)","БАУ-21ВВ(Мукушев)","БАУ-21С","БАУ-31ВВ","БАУ-31С","БАУ-31С(Абеков)","БАУ-31С(Фарин)","БАУ-31СК","БАУ-41","БАУ-41К","БИС-21С","БИС-21С(Леньш)","БИС-21СК","БИС-31","БИС-31С"],"s":["АИУС","Автом. ақпар.-басқару жүйелері","Ақпар. теор. және дер. беру","Еңбекті қорғау және өнд. экол.","Комп. модельдеу негіздері","Основы комп. моделир.","Охрана труда и ПЭ","Теория информ. и ПД"]},{"n":"Асылова К.Б.","f":"Асылова Карлыгаш Баймухановна","d":"Автоматизация и Информационные системы","sp":["БАУ"],"g":["БАУ-21ВВ","БАУ-21ВВ(Мукушев)","БАУ-31","БАУ-31(Аминов)","БАУ-31К"],"s":["Архитектура и СУБД","Дер. қорын басқару ЖА","ИКТ"]},{"n":"Бексултанов","f":"","d":"Автоматизация и Информационные системы","sp":["БАУ"],"g":["БАУ-11С","БАУ-21","БАУ-21(6)","БАУ-21(Мусаилов)","БАУ-21К"],"s":["Пром. электроника","Физика","Өнд. электроника"]},{"n":"Быстрова С.В.","f":"Быстрова Светлана Владимировна","d":"Автоматизация и Информационные системы","sp":["БАУ"],"g":["БАУ-21ВВ","БАУ-21ВВ(Ботабек+Серік)","БАУ-21ВВ(Джарликаганов)","БАУ-21ВВ(Калым)","БАУ-21ВВ(Мукушев)","БАУ-21С","БАУ-21С(Жачин)","БАУ-31","БАУ-31(Аминов)","БАУ-31ВВ","БАУ-31К","БАУ-31С","БАУ-31С(Абеков)","БАУ-31С(Зверев)","БАУ-31С(Фарин)","БАУ-31СК","БАУ-41","БАУ-41К"],"s":["АЖО және БӘ","Авт. рет. сыз. жүйе","Автом. басқару жүйел. жобалау","Басқару жүйел. сенімд. негізд.","Линейные САР","Методы оптим. и упр. в АС","Основы надежн. систем упр.","Проектир. АСУ"]},{"n":"Ералимова Г.С.","f":"Ералимова Галина Сергеевна","d":"Автоматизация и Информационные системы","sp":["БИС"],"g":["БИС-21С","БИС-21С(Леньш)","БИС-31","БИС-41К","БИС-41К(Бексултанов+Раздыков)"],"s":["БД в ИС","Микроконтролл. бағдарламалау","ОС"]},{"n":"Жалмагамбетова Д.К.","f":"Жалмагамбетова Динара Кайруллаевна","d":"Автоматизация и Информационные системы","sp":["БАУ"],"g":["БАУ-11","БАУ-11ВВ","БАУ-11ВВ(Матен)","БАУ-11ВВ(Шәмкен)","БАУ-11К","БАУ-11С","БАУ-11С(Зверев+Сагидадчный)","БАУ-11СК","БАУ-21","БАУ-21(6)","БАУ-21(Мусаилов)","БАУ-21ВВ","БАУ-21ВВ(Ботабек+Серік)","БАУ-21ВВ(Джарликаганов)","БАУ-21ВВ(Калым)","БАУ-21ВВ(Мукушев)","БАУ-21К","БАУ-21С","БАУ-31","БАУ-31К","БАУ-31С","БАУ-31С(Зверев)","БАУ-31С(Фарин)","БАУ-41","БАУ-41К"],"s":["Авт. комп. бағд.","Автом. басқару жүйел. ақпар. қорғау","Басқ. жүйе микропр. кеш.","Бағдарл. техн.","Вычисл. системы и сети","Защита информ. в АСУ","Комп. пр. в авт.","МК в СУ","Проектир. систем автом. технол. проц. и произв.","СУБД","Санд. микропр. тех.","Технол. прогр.","Цифр. и микропр. техника"]},{"n":"Зозуля Е.С.","f":"Зозуля Елена Сергеевна","d":"Автоматизация и Информационные системы","sp":["БИС"],"g":["БИС-11","БИС-11ВВ","БИС-11С","БИС-21","БИС-21(Жасасын+Пивниченко+Сембытаев+Жумалилда)","БИС-21(Нысанбеков)","БИС-21(Шакаров)","БИС-21ВВ","БИС-21С","БИС-31","БИС-31С","БИС-41","БИС-41К"],"s":["Алгоритмы, СД и прогр.","Бағдарл. қамтамасыз етуді әзірлеу технол.","Иностр. язык","Прогр. микроконтроллеров","Программирование на C++","Разр. и тестир. Web прил.","Разраб. моб. прил. для Android","Техн. виртуальн. и доп. реал.","Техн. разр. пр. обесп."]},{"n":"Кожамжарова М.К.","f":"Кожамжарова Мейзгуль Кабшбековна","d":"Автоматизация и Информационные системы","sp":["БАУ","БИС"],"g":["БАУ-21К","БИС-21ВВ","БИС-21К","БИС-21С","БИС-21СК","БИС-31","БИС-31С","БИС-41","БИС-41К","БИС-41К(Бексултанов+Раздыков)"],"s":["IT инфраструктура","IT-инфрақұрылым","Архитектура комп. систем","Ақпар.-коммун. технол.","ЖИ негіздері","Жобаларды басқарудағы ақпар. жүйелер","ИИ и интеллект. системы","ИС в упр. проектами","Основы искусств. интеллекта"]},{"n":"Кыдырбаева А.Б.","f":"Кыдырбаева Айгуль Бектурсыновна","d":"Автоматизация и Информационные системы","sp":["БАУ","БИС"],"g":["БАУ-21","БАУ-21(Мусаилов)","БАУ-21ВВ","БАУ-21ВВ(Мукушев)","БАУ-21С","БАУ-21С(Жачин)","БИС-11","БИС-11ВВ","БИС-11К","БИС-11С","БИС-21","БИС-21(Жасасын+Пивниченко+Сембытаев+Жумалилда)","БИС-21(Нысанбеков)","БИС-21(Шакаров)","БИС-21К","БИС-21К(Қадыр)","БИС-21К(Қастаева)","БИС-21С","БИС-21С(Леньш)","БИС-21С(Чехлов)"],"s":["Алгебра және геометрия","Алгебра и геометрия","Ақпар.-коммун. технол.","Дискр. математика","Дискретті математика","ИКТ","Теор. вер. и мат. стат.","Физика","Ықтималд. теор. және матем. статистика"]},{"n":"Медетова","f":"","d":"Автоматизация и Информационные системы","sp":["БАУ","БИС"],"g":["БАУ-11","БАУ-11ВВ","БАУ-11ВВ(Матен)","БАУ-11ВВ(Шәмкен)","БАУ-11К","БАУ-11С","БАУ-11С(Зверев+Сагидадчный)","БАУ-11СК","БИС-11К","БИС-21К","БИС-21К(Қастаева)"],"s":["Дискретті математика","Математика"]},{"n":"Сейтканов С.С.","f":"Сейтканов Сабриден","d":"Автоматизация и Информационные системы","sp":["БАУ"],"g":["БАУ-21ВВ","БАУ-21ВВ(Калым)","БАУ-21ВВ(Мукушев)","БАУ-31","БАУ-31(Аминов)","БАУ-31ВВ","БАУ-31К","БАУ-31С","БАУ-31С(Абеков)","БАУ-31С(Зверев)","БАУ-31С(Фарин)","БАУ-31СК","БАУ-41","БАУ-41К"],"s":["А и У об. ТЭС","АТП и произв.","ЖЭС об. автом. және басқару","Пром. контр., микроконт. и яз. пр.","Техн. проц. авт."]},{"n":"Сериклаева А.К.","f":"","d":"Автоматизация и Информационные системы","sp":["БИС"],"g":["БИС-11ВВ","БИС-11К","БИС-11С","БИС-21","БИС-21(Жасасын+Пивниченко+Сембытаев+Жумалилда)","БИС-21(Нысанбеков)","БИС-21(Шакаров)","БИС-21ВВ","БИС-21К","БИС-21К(Қадыр)","БИС-21К(Қастаева)","БИС-21С","БИС-21С(Леньш)","БИС-21СК","БИС-31С","БИС-41","БИС-41К","БИС-41К(Бексултанов+Раздыков)"],"s":["Алгоритм, дер. құр. бағд","Виртуалды және кеңейтілген шындық технол.","Еңбекті қорғау","ЖИ сандық әдістер","Иссл. операции","Охрана труда","Охрана труда в IT-сфере","С++ тілінде бағдарл.","Численные методы в ИИ"]},{"n":"Серьянова","f":"","d":"Автоматизация и Информационные системы","sp":["БАУ"],"g":["БАУ-21","БАУ-21(6)","БАУ-21(Мусаилов)","БАУ-21ВВ","БАУ-21ВВ(Ботабек+Серік)","БАУ-21ВВ(Джарликаганов)","БАУ-21К","БАУ-21С","БАУ-21С(Жачин)"],"s":["Жылутехникасы","Теплотехника"]},{"n":"Токенова А.А.","f":"","d":"Автоматизация и Информационные системы","sp":["БИС"],"g":["БИС-21","БИС-21(Жасасын+Пивниченко+Сембытаев+Жумалилда)","БИС-21(Нысанбеков)","БИС-21(Шакаров)","БИС-21К","БИС-21К(Қадыр)","БИС-21К(Қастаева)","БИС-21С","БИС-21С(Чехлов)","БИС-21СК","БИС-41К","БИС-41К(Бексултанов+Раздыков)"],"s":["Android үшін мобильді қосымшаларды әзірлеу","Схемотехника","Сұлбатехника"]}],"sbj":["Android үшін мобильді қосымшаларды әзірлеу","IT инфраструктура","IT-инфрақұрылым","А и У об. ТЭС","АЖО және БӘ","АИУС","АТП и произв.","Авт. комп. бағд.","Авт. рет. сыз. жүйе","Автом. ақпар.-басқару жүйелері","Автом. басқару жүйел. ақпар. қорғау","Автом. басқару жүйел. жобалау","Алгебра және геометрия","Алгебра и геометрия","Алгоритм, дер. құр. бағд","Алгоритмы, СД и прогр.","Архитектура и СУБД","Архитектура комп. систем","Ақпар. теор. және дер. беру","Ақпар.-коммун. технол.","БД в ИС","Басқ. жүйе микропр. кеш.","Басқару жүйел. сенімд. негізд.","Бағдарл. техн.","Бағдарл. қамтамасыз етуді әзірлеу технол.","Виртуалды және кеңейтілген шындық технол.","Вычисл. системы и сети","Дене шынықтыру","Дер. қорын басқару ЖА","Дереккорларды басқару жүйелері","Дискр. математика","Дискретті математика","Еңбекті қорғау","Еңбекті қорғау және өнд. экол.","ЖИ негіздері","ЖИ сандық әдістер","ЖЭС об. автом. және басқару","Жобаларды басқарудағы ақпар. жүйелер","Жылутехникасы","Защита информ. в АСУ","ИИ и интеллект. системы","ИКТ","ИС в упр. проектами","Иностр. язык","Иссл. операции","История Казахстана","Казахский язык","Комп. модельдеу негіздері","Комп. пр. в авт.","Культурология","Линейные САР","МК в СУ","Математика","Методы оптим. и упр. в АС","Микроконтролл. бағдарламалау","Мәдениеттану","ОС","Орыс тілі","Основы автоматизации и управления","Основы искусств. интеллекта","Основы комп. моделир.","Основы надежн. систем упр.","Основы экономики и предпринимательства","Охрана труда","Охрана труда в IT-сфере","Охрана труда и ПЭ","Прогр. микроконтроллеров","Программирование на C++","Проектир. АСУ","Проектир. систем автом. технол. проц. и произв.","Пром. контр., микроконт. и яз. пр.","Пром. электроника","Разр. и тестир. Web прил.","Разраб. моб. прил. для Android","С++ тілінде бағдарл.","СУБД","Санд. микропр. тех.","Социология","Схемотехника","Сұлбатехника","Теор. вер. и мат. стат.","Теория информ. и ПД","Теплотехника","Техн. виртуальн. и доп. реал.","Техн. проц. авт.","Техн. разр. пр. обесп.","Технол. прогр.","Физика","Физкультура","Цифр. и микропр. техника","Численные методы в ИИ","Шет тілі","Ықтималд. теор. және матем. статистика","Экономика және кәсіпкерлік негіздері","Элементы и устройства автоматики","Қаз. тарихы","Әлеуметтану","Өнд. электроника"],"cr":{"Android үшін мобильді қосымшаларды әзірлеу":6,"С++ тілінде бағдарл.":5,"IT инфраструктура":4,"IT-инфрақұрылым":4,"А и У об. ТЭС":6,"АТП и произв.":7,"АИУС":6,"Авт. комп. бағд.":5,"Автом. ақпар.-басқару жүйелері":6,"Автом. басқару жүйел. жобалау":7,"Автом. басқару жүйел. ақпар. қорғау":5,"АЖО және БӘ":6,"Авт. рет. сыз. жүйе":6,"Алгебра және геометрия":4,"Алгебра и геометрия":4,"Алгоритм, дер. құр. бағд":5,"Алгоритмы, СД и прогр.":5,"Ақпар.-коммун. технол.":5,"Архитектура комп. систем":5,"Архитектура и СУБД":6,"Ақпар. теор. және дер. беру":5,"БД в ИС":5,"Басқ. жүйе микропр. кеш.":5,"Басқару жүйел. сенімд. негізд.":6,"Бағдарл. техн.":5,"Бағдарл. қамтамасыз етуді әзірлеу технол.":5,"Виртуалды және кеңейтілген шындық технол.":6,"Вычисл. системы и сети":5,"Дене шынықтыру":2,"Дереккорларды басқару жүйелері":5,"Дер. қорын басқару ЖА":6,"Дискр. математика":4,"Дискретті математика":4,"Еңбекті қорғау":5,"Еңбекті қорғау және өнд. экол.":5,"ЖИ негіздері":6,"ЖИ сандық әдістер":5,"Жобаларды басқарудағы ақпар. жүйелер":6,"Жылутехникасы":5,"ЖЭС об. автом. және басқару":6,"Защита информ. в АСУ":5,"Иностр. язык":5,"ИКТ":5,"ИС в упр. проектами":6,"ИИ и интеллект. системы":5,"Иссл. операции":4,"История Казахстана":5,"Казахский язык":5,"Комп. модельдеу негіздері":5,"Комп. пр. в авт.":5,"Культурология":2,"Линейные САР":6,"Математика":8,"Методы оптим. и упр. в АС":6,"Микроконтролл. бағдарламалау":6,"МК в СУ":6,"Мәдениеттану":2,"ОС":5,"Основы автоматизации и управления":3,"Основы искусств. интеллекта":6,"Основы комп. моделир.":5,"Основы надежн. систем упр.":6,"Основы экономики и предпринимательства":4,"Охрана труда":5,"Охрана труда в IT-сфере":3,"Охрана труда и ПЭ":5,"Прогр. микроконтроллеров":6,"Программирование на C++":5,"Проектир. АСУ":7,"Проектир. систем автом. технол. проц. и произв.":6,"Пром. электроника":4,"Пром. контр., микроконт. и яз. пр.":8,"Разр. и тестир. Web прил.":5,"Разраб. моб. прил. для Android":6,"Санд. микропр. тех.":5,"СУБД":5,"Социология":2,"Схемотехника":4,"Сұлбатехника":4,"Теор. вер. и мат. стат.":5,"Теория информ. и ПД":5,"Теплотехника":5,"Техн. виртуальн. и доп. реал.":6,"Техн. разр. пр. обесп.":5,"Технол. прогр.":5,"Техн. проц. авт.":7,"Физика":7,"Физкультура":2,"Цифр. и микропр. техника":5,"Численные методы в ИИ":5,"Шет тілі":5,"Ықтималд. теор. және матем. статистика":5,"Экономика және кәсіпкерлік негіздері":4,"Элементы и устройства автоматики":6,"Орыс тілі":5,"Қаз. тарихы":5,"Әлеуметтану":2,"Өнд. электроника":4},"gr":["БАУ-11","БАУ-11ВВ","БАУ-11ВВ(Матен)","БАУ-11ВВ(Шәмкен)","БАУ-11К","БАУ-11С","БАУ-11С(Зверев+Сагидадчный)","БАУ-11СК","БАУ-21","БАУ-21(6)","БАУ-21(Мусаилов)","БАУ-21ВВ","БАУ-21ВВ(Ботабек+Серік)","БАУ-21ВВ(Джарликаганов)","БАУ-21ВВ(Калым)","БАУ-21ВВ(Мукушев)","БАУ-21К","БАУ-21С","БАУ-21С(Жачин)","БАУ-31","БАУ-31(Аминов)","БАУ-31ВВ","БАУ-31К","БАУ-31С","БАУ-31С(Абеков)","БАУ-31С(Зверев)","БАУ-31С(Фарин)","БАУ-31СК","БАУ-41","БАУ-41К","БГД-11","БГД-21","БГД-31","БГД-41","БИС-11","БИС-11ВВ","БИС-11К","БИС-11С","БИС-21","БИС-21(Жасасын+Пивниченко+Сембытаев+Жумалилда)","БИС-21(Нысанбеков)","БИС-21(Шакаров)","БИС-21ВВ","БИС-21К","БИС-21К(Қадыр)","БИС-21К(Қастаева)","БИС-21С","БИС-21С(Леньш)","БИС-21С(Чехлов)","БИС-21СК","БИС-31","БИС-31С","БИС-41","БИС-41К","БИС-41К(Бексултанов+Раздыков)","БМ-11","БМ-21","БМ-31","БМ-41","БМТ-11","БМТ-21","БМТ-31","БМТ-41","БМШ-11","БОП-11","БОП-21","БОП-31","БОП-41","БСТ-11","БСТ-21","БСТ-31","БСТ-41","БТМ-11","БТМ-21","БТМ-31","БТМ-41","БТТ-11","БТТ-21","БТТ-31","БТТ-41","БТЭ-11","БТЭ-21","БТЭ-31","БТЭ-41","БФ-11","БФ-31","БЭ-11","БЭ-21","БЭ-31","БЭ-41","БЭЭ-11","БЭЭ-21","БЭЭ-31","БЭЭ-41"]};
var REF=DEF;
try{var _q=localStorage.getItem("schedref1");if(_q)REF=JSON.parse(_q)}catch(e){}
REF=fixRef(REF);
/* ===== СПИСОК ГРУПП: отдельное хранилище (localStorage «schedgr1» и файл gruppy.xlsx), не зависит от справочника преподавателей ===== */
var GR=[];
try{var _g=localStorage.getItem("schedgr1");if(_g)GR=JSON.parse(_g);else if(Array.isArray(REF.gr))GR=REF.gr.slice()}catch(e){}
if(!Array.isArray(GR))GR=[];
delete REF.gr;
/* предметы, общие для групп с определёнными номерами (хранятся вместе со списком групп, в gruppy.xlsx, лист «Общие предметы») */
/* ключ аудитории для сравнения: без пробелов, регистра, дефисов и точек; латинские буквы-двойники (A, B, C, E, H, K, M, O, P, T, X, Y) = русские.
   «А-101», «A-101», «а 101» и «А101» — одна и та же аудитория */
var RKMAP={a:"\u0430",b:"\u0432",c:"\u0441",e:"\u0435",h:"\u043d",k:"\u043a",m:"\u043c",o:"\u043e",p:"\u0440",t:"\u0442",x:"\u0445",y:"\u0443"};
function rkeyRaw(r){return String(r==null?"":r).toLowerCase().replace(/[\s\u00a0\-\u2010-\u2015\u2212._]+/g,"").replace(/[abcehkmoptxy]/g,function(c){return RKMAP[c]})}
/* rkey вызывается в расстановке тысячи раз с одними и теми же аудиториями — результат запоминается */
var _rkc=Object.create(null),_rkn=0;
function rkey(r){
  if(r==null||r==="")return"";
  var k=typeof r==="string"?r:String(r),v=_rkc[k];
  if(v!==undefined)return v;
  if(_rkn>5000){_rkc=Object.create(null);_rkn=0}
  _rkn++;return(_rkc[k]=rkeyRaw(k));
}
function nrm(x){return String(x).trim().toUpperCase().replace(/C/g,"\u0421")}
var GS_DEF=[];
function fixGS(a){a.forEach(function(r){if(r.s==="История Казахстана"&&r.n.length===2&&r.n.map(nrm).sort().join()===["11С","21"].map(nrm).sort().join())r.n=["11"]});return a}
var GS=null;
try{var _s=localStorage.getItem("schedgs1");if(_s)GS=fixGS(JSON.parse(_s))}catch(e){}
if(!Array.isArray(GS)){GS=JSON.parse(JSON.stringify(GS_DEF));try{localStorage.setItem("schedgs1",JSON.stringify(GS))}catch(e){}}
/* ===== КОНЕЦ СПРАВОЧНИКОВ ===== */

var TY=[["Лек","Лекция"],["Пр","Практика"],["Лаб","Лабораторная"]];
var FN={"Лек":"лекция","Пр":"практика","Лаб":"лабораторная"};
var DN=["Пн","Вт","Ср","Чт","Пт","Сб"];
var PT=["8:15","9:15","10:20","11:20","12:30","13:40","14:40","15:40"];
var XM="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
var S={entries:[],view:"",days:6,pairs:8},MAXD=2;
try{var r=localStorage.getItem("sched4b");if(r)S=JSON.parse(r)}catch(e){}
S.days=6;
S.pairs=8;
/* В каждый день доступно 8 пар. В субботу занятия группы идут подряд с первой пары: 6–8-я используются только после заполнения предыдущих. */
function dayPairLimit(d){return S.pairs}
function satSequenceOk(g,d,extra,pool){
  if(DN[d]!=="Сб")return true;
  var have=Object.create(null),src=pool||S.entries,add=[];
  src.forEach(function(e){if(e.g!==g||e.day!==d)return;slots(e).forEach(function(x){have[x.p]=1})});
  (extra||[]).forEach(function(p){p=Number(p);if(p>0&&add.indexOf(p)<0)add.push(p)});
  if(!add.length)return true;
  var next=1;while(have[next])next++;
  add.sort(function(a,b){return a-b});
  /* Разрешаем постепенно закрывать старые пропуски перед поздними парами,
     но новые пары можно добавлять только начиная с первого свободного номера. */
  if(add[0]!==next)return false;
  for(var i=0;i<add.length;i++)if(add[i]!==next+i)return false;
  return true;
}
/* запись в localStorage откладывается (несколько правок подряд = одна запись); при закрытии вкладки сбрасывается сразу */
var _svT=0,_rst=0;
function saveNow(){clearTimeout(_svT);_svT=0;try{localStorage.setItem("sched4b",JSON.stringify(S))}catch(e){}}
function save(){if(!_svT)_svT=setTimeout(saveNow,250);sync()}
var $=function(i){return document.getElementById(i)};
var _ESC={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return _ESC[c]})}
function askConfirm(msg){
  return new Promise(function(res){
    var ov=document.createElement("div");ov.className="modal-ov";
    var bx=document.createElement("div");bx.className="modal-bx";
    bx.innerHTML='<div class="msg"></div><div class="btns"><button class="g" type="button" data-x="0">Отмена</button><button type="button" data-x="1">ОК</button></div>';
    bx.querySelector(".msg").textContent=msg;
    ov.appendChild(bx);document.body.appendChild(ov);
    function done(v){ov.remove();res(v)}
    bx.querySelector('[data-x="1"]').onclick=function(){done(true)};
    bx.querySelector('[data-x="0"]').onclick=function(){done(false)};
    ov.onclick=function(e){if(e.target===ov)done(false)};
  });
}
function askAlert(msg,style){
  var ov=document.createElement("div");ov.className="modal-ov";
  var bx=document.createElement("div");bx.className="modal-bx"+(style?" "+style:"");
  bx.innerHTML='<div class="msg"></div><div class="btns"><button type="button" data-x="1">ОК</button></div>';
  bx.querySelector(".msg").textContent=msg;
  ov.appendChild(bx);document.body.appendChild(ov);
  function done(){ov.remove()}
  bx.querySelector('[data-x="1"]').onclick=done;
  ov.onclick=function(e){if(e.target===ov)done()};
}
function label(n){return n}
function fill(id,items){var el=$(id),cur=el.value;el.innerHTML=items.map(function(x){return'<option value="'+esc(x[0])+'">'+esc(x[1])+"</option>"}).join("");if(items.some(function(x){return x[0]===cur}))el.value=cur;if(el.selectedIndex<0&&el.options.length)el.selectedIndex=0}
/* ЕДИНЫЙ источник: этот список используют «Расписание», «Кафедры и группы» и «Для преподавателей» */
var AISD="Автоматизация и Информационные системы";
/* предметы и преподаватели есть только у этой кафедры; у остальных программ списки пустые */
function aisSpec(sp){var d=(REF.d||[]).filter(function(x){return x.id===AISD})[0];return!!d&&d.specs.indexOf(sp)>=0}
/* один общий Collator вместо localeCompare: сортировки в разы быстрее, порядок тот же */
var COL_RU=new Intl.Collator("ru"),COL_NUM=new Intl.Collator("ru",{numeric:true});
var byn=function(a,b){return COL_RU.compare(a.n,b.n)},byr=function(a,b){return COL_RU.compare(a,b)};
/* PSRC / GSRC — данные уже загружены из подключённых файлов предметов / групп: тогда в программе есть ТОЛЬКО то, что записано в этих файлах, и ничего не подмешивается из других источников */
var PSRC=true,GSRC=false;
/* ===== Поиск по первым буквам в полях «Кафедра», «Предмет», «Преподаватель» =====
   Обычный <select> остаётся внутри (скрыт), поэтому вся остальная логика работает как раньше. */
function combo(sel,w,addFn){
  if(sel._cb)return;sel._cb=1;
  var lab=document.createElement("div"),inp=document.createElement("input"),box=document.createElement("div"),items=[],hi=-1,dirty=false,isOpen=false;
  lab.className="cbw";sel.parentNode.insertBefore(lab,sel);lab.appendChild(sel);if(w)inp.style.cssText="min-width:0;width:"+w+"px";
  inp.type="text";inp.className="cbi";inp.autocomplete="off";inp.spellcheck=false;inp.placeholder="начни вводить…";
  inp.setAttribute("role","combobox");box.className="cbl";box.hidden=true;
  sel.style.display="none";lab.insertBefore(inp,sel);lab.appendChild(box);
  var vd=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value");
  Object.defineProperty(sel,"value",{get:function(){return vd.get.call(sel)},set:function(v){vd.set.call(sel,v);sync()},configurable:true});
  function norm(x){return String(x).toLowerCase().replace(/ё/g,"е")}
  function reEsc(x){return x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}
  function txt(){var o=sel.options[sel.selectedIndex];return o?o.textContent:""}
  function sync(){if(document.activeElement!==inp)inp.value=txt()}
  function find(q){
    q=norm(q.trim());var all=[].slice.call(sel.options);if(!q)return all;
    var pre=[],wp=[],ct=[],rw=new RegExp("[\\s.\\-(«\"]"+reEsc(q));
    all.forEach(function(o){var t=norm(o.textContent);if(t.indexOf(q)===0)pre.push(o);else if(rw.test(t))wp.push(o);else if(t.indexOf(q)>0)ct.push(o)});
    return pre.length?pre:wp.concat(ct);
  }
  function show(q){
    items=find(q);hi=items.length?0:-1;var qq=q.trim(),n=qq.length,cur=sel.value,h="",lastG=null;
    items.forEach(function(o,i){
      var g=o.parentNode.tagName==="OPTGROUP"?o.parentNode.label:null;
      if(g!==lastG){if(g)h+='<div class="gh">'+esc(g)+"</div>";lastG=g}
      var t=o.textContent,pre=n&&norm(t).indexOf(norm(qq))===0;
      h+='<div class="o'+(o.value===cur?" cur":"")+'" data-i="'+i+'">'+(pre?"<b>"+esc(t.slice(0,n))+"</b>"+esc(t.slice(n)):esc(t))+"</div>";
    });
    if(!h)h=(addFn&&qq)?'<div class="o add" data-add="1">+ Добавить предмет «'+esc(qq)+'»</div>':'<div class="no">Ничего не найдено</div>';
    box.innerHTML=h;box.hidden=false;isOpen=true;mark(!q);
  }
  function mark(scroll){
    [].forEach.call(box.querySelectorAll(".o"),function(d){d.classList.toggle("on",+d.dataset.i===hi)});
    var el=scroll&&hi<0?null:box.querySelector(".o.on");
    if(scroll){var c=box.querySelector(".o.cur");if(c){box.scrollTop=Math.max(0,c.offsetTop-box.clientHeight/2);return}}
    if(el){if(el.offsetTop<box.scrollTop)box.scrollTop=el.offsetTop;else if(el.offsetTop+el.offsetHeight>box.scrollTop+box.clientHeight)box.scrollTop=el.offsetTop+el.offsetHeight-box.clientHeight}
  }
  function close(){box.hidden=true;isOpen=false;dirty=false}
  function pick(o){
    var changed=sel.value!==o.value;sel.value=o.value;inp.value=o.textContent;close();
    /* списки с data-allreset: выбор пункта «Все …» (пустое значение) сбрасывает выбор, даже если в списке и так стояло «Все …» */
    if(changed||(o.value===""&&sel.hasAttribute("data-allreset")))sel.dispatchEvent(new Event("change",{bubbles:true}));
    inp.blur();
  }
  inp.addEventListener("focus",function(){inp.select();dirty=false;show("")});
  inp.addEventListener("input",function(){dirty=true;show(inp.value)});
  inp.addEventListener("keydown",function(e){
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){
      e.preventDefault();if(!isOpen)show(dirty?inp.value:"");
      if(items.length){hi=(hi+(e.key==="ArrowDown"?1:-1)+items.length)%items.length;mark(false)}
    }else if(e.key==="Enter"){e.preventDefault();if(isOpen&&items[hi])pick(items[hi]);else if(isOpen&&addFn&&!items.length&&inp.value.trim()){var q0=inp.value;close();inp.blur();addFn(q0)}}
    else if(e.key==="Escape"){close();inp.value=txt();inp.blur()}
    else if(e.key==="Tab"&&isOpen&&dirty&&items[hi])pick(items[hi]);
  });
  inp.addEventListener("blur",function(){close();inp.value=txt()});
  box.addEventListener("mousedown",function(e){e.preventDefault();var d=e.target.closest(".o");if(!d)return;if(d.dataset.add){var q0=inp.value;close();inp.blur();addFn&&addFn(q0);return}pick(items[+d.dataset.i])});
  new MutationObserver(function(){sync();if(isOpen)show(dirty?inp.value:"")}).observe(sel,{childList:true,subtree:true});
  sync();
}
["gd","sb","tc","ed","ed2","ed3","tsel","td"].forEach(function(id){combo($(id))});
combo($("ps"),0,function(v){addSubj(v)});
["gn"].forEach(function(id){combo($(id),110)});
["rsp","rg"].forEach(function(id){combo($(id),150)});
/* объединение кафедр в одну: «Автоматизация и Информационные системы» */
function fixRef(o){
  var A="Автоматизация",I="Информационные системы",N="Автоматизация и Информационные системы",X=["Кыдырбаева А.Б.","Сиваракша Д.М.","Акишев Т.Б."];
  if(!o.d.some(function(d){return d.id===A||d.id===I}))return o;
  var sp=[];o.d=o.d.filter(function(d){if(d.id===A||d.id===I){d.specs.forEach(function(x){if(sp.indexOf(x)<0)sp.push(x)});return false}return true});
  o.d.unshift({id:N,specs:sp});
  o.t.forEach(function(t){if(t.d===A||t.d===I||(!t.d&&X.indexOf(t.n)>=0))t.d=N});
  return o;
}
/* академические кредиты предмета за семестр (REF.cr: предмет → число) */
function crOf(x){var c=REF.cr&&REF.cr[x];return c?String(c):""}
function crTxt(x){var c=crOf(x);return c?", "+c+" кр.":""}
function keep(el,v){for(var i=0;i<el.options.length;i++)if(el.options[i].value===v){el.value=v;return}}
function refreshAll(){applyKnownMerges();cGroup()}
function rsaveNow(){clearTimeout(_rst);_rst=0;try{localStorage.setItem("schedref1",JSON.stringify(REF))}catch(e){}}
function rsave(){if(typeof staffEnforce==="function")staffEnforce();if(!_rst)_rst=setTimeout(rsaveNow,300);rsync();psync()}
function flushSaves(){if(_svT)saveNow();if(_rst)rsaveNow()}
window.addEventListener("pagehide",flushSaves);
window.addEventListener("beforeunload",flushSaves);
document.addEventListener("visibilitychange",function(){if(document.visibilityState==="hidden")flushSaves()});
/* ExcelJS (≈1 МБ) нужен только для оформленного Excel — подгружается при первой необходимости */
var _xjP=null;
function ensureExcelJS(){
  if(window.ExcelJS)return Promise.resolve(true);
  if(_xjP)return _xjP;
  _xjP=new Promise(function(res){
    var sc=document.createElement("script");sc.setAttribute("data-lazy","1");
    sc.src="https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js";
    sc.onload=function(){res(!!window.ExcelJS)};
    sc.onerror=function(){_xjP=null;sc.remove();res(false)};
    document.head.appendChild(sc);
  });
  return _xjP;
}
var L=function(v,sep){return String(v||"").split(sep).map(function(x){return x.trim()}).filter(Boolean)};