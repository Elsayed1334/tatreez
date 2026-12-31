/* طرّز — دروس قصيرة جوه البرنامج (tools8.js v1): درس في دقيقة لكل أداة */
(function(){
  'use strict';
  function el(i){return document.getElementById(i);}
  function T(){return window.TZ||null;}
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c];});}
  var LESSONS=[
    {t:'أول تصميم في دقيقة',k:'design',
     s:['اكتب الاسم في خانة «اكتب الاسم» فوق الكانفس، واختار الخط والحجم.',
        'اسحب الاسم من نصه تحرّكه، ومن المقابض تكبّره أو تصغّره.',
        'اختار مقاس الإطار من «الإطار/الكانفس» — ده اللي بيتصدّر.',
        'اضغط «تصدير DST» وهتلاقي الملف في التنزيلات.'],
     open:null},
    {t:'الاسم العربي يطلع نضيف',k:'arabic',
     s:['كل حرف بيتعمل بلوك لوحده، وفيه قص بين الحروف — ده اللي بيمنع الخط الواصل.',
        'لو الحروف متلزقة، زوّد «تباعد الحروف» شوية من خصائص العنصر.',
        '«ساتان» بيطلع أنعم للحروف الصغيرة، و«تعبئة» أوضح للأحرف العريضة.'],
     open:null},
    {t:'استيراد صورة وشعار',k:'image',
     s:['من «استيراد صورة» ارفع الصورة، واختار «حواف — أوت لاين» للشعارات و«تعبئة» للصور الملوّنة.',
        'الفراغات جوّه الشعار (زي حلقة) بتفضل فراغات — مش بتتطبق.',
        'لو الكلمة مكتوبة بخط عادي، بدل تتبعها: اكتبها كنص بخط من خطوط التطبيق.'],
     open:null},
    {t:'القصّات — أقل قص، خيط أقل',k:'trims',
     s:['البرنامج بيرتّب البلوكات جوّه كل لون بأقرب بداية عشان المشاوير تقل.',
        'من لوحة «الألوان» رتّب الألوان اللي بتتطرّز ورا بعض — الترتيب هو اللي بيحدد القصّات.',
        'شوف عدد القصّات في شريط الحالة قبل ما تصدّر.'],
     open:null},
    {t:'القماش — الكثافة والشد',k:'fabric',
     s:['من «القماش وتعويض الشد» اختار نوع القماش (قطن، تريكو، شيفون، كاب، جينز).',
        'التريكو والشيفون محتاجين تعويض شد أكبر وإلا القماش بيتجعّد.',
        'الكثافة الغلط = تطريز خشن أو قماش متشقّق — جرّب على قطعة من نفس القماش.'],
     open:function(){if(window.TZEXTRA&&window.TZEXTRA.fabric)window.TZEXTRA.fabric();}},
    {t:'ورقة الخيوط — لون ← بكرة ← إبرة',k:'threads',
     s:['افتح «ورقة الخيوط» بعد ما تخلص التصميم.',
        'كل لون بيطلع بلونه واسمه والبكرة اللي مسجّلة عليه والإبرة.',
        'نزّل CSV أو TXT وحطها جنب الماكينة — ماكينة ١٥ إبرة بتحتاج الربط ده.'],
     open:function(){if(window.TZSheet)window.TZSheet.open();}},
    {t:'ملف العميل — أي صيغة',k:'import',
     s:['«استيراد ملف عميل» بيفتح DST وPES وJEF وEXP وVP3.',
        'الصيغة بتتعرف من الملف نفسه، مش من امتداده.',
        'بعد الاستيراد تكبّر أو تصغّر أو تلف، والتصدير بيعيد حساب الغرز على المقاس الجديد.'],
     open:function(){if(window.TZ5)window.TZ5.open();}},
    {t:'إصلاح ملف جاي من برنامج تاني',k:'repair',
     s:['افتح «إصلاح الملف» بعد ما تستورد ملف العميل.',
        'بيمسح الغرز المكررة والقصيرة جدًا والقفزات الصغيرة اللي بتثقب القماش.',
        'بيقولك كمان الغرز الطويلة اللي ممكن تتقص — شوف الجدول قبل ما تطبّق.'],
     open:function(){if(window.TZ3)window.TZ3.open('repair');}},
    {t:'تقليل الألوان للماكينة',k:'colors',
     s:['«تقليل الألوان» بيجمع الألوان القريبة من بعض.',
        'شوف خطة الدمج الأول (لون ← يتحوّل لإيه) وبعدين طبّق.',
        'ماكينة ١٥ إبرة: خلّي الألوان ١٥ أو أقل، ورتّبهم من لوحة الألوان.'],
     open:function(){if(window.TZ3)window.TZ3.open('colors');}},
    {t:'مونوجرام للفوط والهدايا',k:'mono',
     s:['افتح «مونوجرام»، اكتب حرفين أو تلاتة، واختار الخط والإطار.',
        'الحروف بتتطرّز ساتان، والإطار اختياري في التصدير.',
        'لو عايز الإطار يطلع في الملف، سيب علامة «الإطار مع التصدير» مفعّلة.'],
     open:function(){if(window.TZ3)window.TZ3.open('mono');}},
    {t:'شريط زخرفة أو حدود',k:'pattern',
     s:['اختار العنصر اللي عايز تكرره، وافتح «الباترن والتكرار».',
        'صف أفقي + «املأ عرض الإطار» = شريط على طول القماش.',
        'كل نسخة عنصر مستقل: تقدر تحذفها أو تغيّر لونها لوحدها.'],
     open:function(){if(window.TZ3)window.TZ3.open('pattern');}},
    {t:'تصميم أكبر من الإطار',k:'split',
     s:['افتح «تقسيم على أكتر من إطار» — البرنامج بيقسّم العناصر على أجزاء.',
        'كل جزء بينزل DST لوحده + ورقة ترتيب بالتراكب.',
        'زوّد التراكب لو القماش بيتزحلق.'],
     open:function(){if(window.TZ4)window.TZ4.open('split');}},
    {t:'شغلك وفلوسك',k:'money',
     s:['«سجل الطلبات» بيحفظ العميل والتصميم والمقاس والسعر وتاريخ التسليم.',
        '«تقارير إنتاج» بيجمع الشهر: غرز، خيط، ساعات ماكينة، وإيراد.',
        '«أرشيف بالعميل» بتلاقي كل شغل عميل واحد في مكان واحد.'],
     open:function(){if(window.TZ4)window.TZ4.open('reports');}},
    {t:'تسليم الملف للماكينة',k:'send',
     s:['«إرسال للماكينة» بيسمّي الملف باسم التصميم والتاريخ.',
        'على الكمبيوتر: «احفظ على فلاشة» بيحفظ على المكان اللي تختاره.',
        'على الموبايل: «شارك» يبعت الملف لأي تطبيق، أو «نزّل» عادي.'],
     open:function(){if(window.TZ4)window.TZ4.open('send');}}
  ];
  var doneKey='tz_lessons_done';
  function doneMap(){try{return JSON.parse(localStorage.getItem(doneKey)||'{}')||{};}catch(e){return {};}}
  function setDone(k,v){var m=doneMap();m[k]=!!v;try{localStorage.setItem(doneKey,JSON.stringify(m));}catch(e){}}
  function css(){
    if(el('tzT8Css'))return;
    var st=document.createElement('style');st.id='tzT8Css';
    st.textContent=[
      '#tzT8{position:fixed;inset:0;z-index:92;background:rgba(6,10,18,.8);display:none;align-items:flex-end;justify-content:center}',
      '#tzT8.on{display:flex}',
      '#tzT8Card{background:#0f1a30;color:#eef3ef;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 14px 130px;font:14px/1.6 system-ui,"Segoe UI",Tahoma;direction:rtl}',
      '#tzT8Card h3{margin:2px 0 8px;font-size:16px;color:#e3c766}',
      '#tzT8Card .hint{font-size:12.5px;color:#b9c4cf;margin:4px 0 10px}',
      '#tzT8Card .ls{border:1px solid #26375a;border-radius:12px;padding:10px 12px;margin-top:9px;background:#16233c}',
      '#tzT8Card .ls .h{font-weight:800;display:flex;justify-content:space-between;gap:8px;align-items:center}',
      '#tzT8Card .ls ol{margin:8px 0 0;padding-inline-start:20px;font-size:13px;line-height:1.9}',
      '#tzT8Card .btn{background:#175c54;color:#fff;border:0;border-radius:11px;padding:8px 11px;font:800 12.5px/1 inherit;cursor:pointer}',
      '#tzT8Card .btn.gold{background:#c9a227;color:#101820}',
      '#tzT8Card .btn.ghost{background:#22314e}',
      '#tzT8Card .ok{color:#7ee2b8}',
      '#tzT8Close{float:left;background:#22314e;color:#dbe4ee;border:0;border-radius:10px;padding:8px 11px;font:800 13px/1 inherit;cursor:pointer}'
    ].join('');
    document.head.appendChild(st);
  }
  function open(){
    css();
    var w=el('tzT8');
    if(!w){w=document.createElement('div');w.id='tzT8';document.body.appendChild(w);
      w.addEventListener('click',function(e){if(e.target===w)w.classList.remove('on');});}
    w.classList.add('on');
    render();
    el('tzT8Close').onclick=function(){w.classList.remove('on');};
  }
  function render(){
    var w=el('tzT8'); if(!w)return;
    var m=doneMap(), n=0; LESSONS.forEach(function(l){if(m[l.k])n++;});
    w.innerHTML='<div id="tzT8Card"><button id="tzT8Close" type="button">إغلاق</button><h3>دروس قصيرة</h3>'+
      '<div class="hint">'+LESSONS.length+' درس قصير — كل واحد في دقيقة، وبيوديك على الأداة على طول. خلّصت '+n+' من '+LESSONS.length+'.</div>'+
      LESSONS.map(function(l,i){
        var isDone=!!m[l.k];
        return '<div class="ls"><div class="h"><span>'+(i+1)+'. '+esc(l.t)+'</span>'+
          '<span>'+(isDone?'<span class="ok">✓ خلصته</span>':'')+'</span></div>'+
          '<ol>'+l.s.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ol>'+
          '<div style="display:flex;gap:8px;margin-top:9px;flex-wrap:wrap">'+
            (l.open?'<button class="btn gold" data-o="'+i+'" type="button">افتح الأداة</button>':'')+
            '<button class="btn ghost" data-d="'+i+'" type="button">'+(isDone?'شيل علامة الخلاص':'علّمه كخلصته')+'</button>'+
          '</div></div>';
      }).join('')+'</div>';
    el('tzT8Close').onclick=function(){w.classList.remove('on');};
    w.querySelectorAll('[data-o]').forEach(function(b){
      b.onclick=function(){
        var l=LESSONS[+b.getAttribute('data-o')];
        setDone(l.k,true);
        try{ w.classList.remove('on'); if(l.open)l.open(); }catch(e){}
        render();
      };
    });
    w.querySelectorAll('[data-d]').forEach(function(b){
      b.onclick=function(){
        var l=LESSONS[+b.getAttribute('data-d')];
        setDone(l.k,!doneMap()[l.k]);
        render();
      };
    });
  }
  window.TZ8={open:open,lessons:LESSONS};
})();
