/* طرّز — الطبقة التجارية (biz.js v1): الورشة والمؤقت · QR · إشعار العميل · الكتالوج · المتجر · الاشتراك · إنجليزي */
(function(){
  var JKEY='tz_jobs', CKEY='tz_catalog', SKEY='tz_sub', LKEY='tz_lib', RKEY='tz_rate', LANGKEY='tz_lang';
  function el(i){return document.getElementById(i);}
  function ls(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}}
  function lss(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
  function toast(m){try{window.TZ&&window.TZ.toast(m);}catch(e){}}
  function int(n){return Math.round(n).toLocaleString('en-US');}
  function num(n){return (Math.round(n*10)/10).toLocaleString('en-US',{maximumFractionDigits:1});}
  function rate(){var r=parseFloat(localStorage.getItem(RKEY));return isFinite(r)&&r>0?r:10;}
  function money(n){return (Math.round(n*100)/100).toLocaleString('en-US',{maximumFractionDigits:2});}
  function today(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
  function lib(){return ls(LKEY,[])||[];}
  function jobs(){return ls(JKEY,[])||[];}
  function saveJobs(a){lss(JKEY,a);}
  function designStitches(){
    try{var t=window.TZ;if(!t)return 0;var b=t.buildBlocks(t.exportObjs())||[],n=0;b.forEach(function(x){n+=(x.stitches||[]).length;});return n;}catch(e){return 0;}
  }
  var L={ar:{shop:'متجر التصاميم',workshop:'وضع الورشة',catalog:'كتالوج PDF',sub:'الاشتراك',qr:'QR للتصميم',notify:'إشعار العميل'},
         en:{shop:'Design store',workshop:'Workshop mode',catalog:'PDF catalog',sub:'Subscription',qr:'Design QR',notify:'Notify customer'}};
  function lang(){try{return localStorage.getItem(LANGKEY)||'ar';}catch(e){return 'ar';}}
  function setLang(v){try{localStorage.setItem(LANGKEY,v);}catch(e){}}
  function T(k){return (L[lang()]||L.ar)[k]||k;}

  function css(){
    if(el('tzBzCss'))return;
    var s=document.createElement('style');s.id='tzBzCss';
    s.textContent=[
      '#tzBz{position:fixed;inset:0;z-index:86;background:rgba(6,10,18,.78);display:none;align-items:flex-end;justify-content:center}',
      '#tzBz.on{display:flex}',
      '#tzBzCard{background:#0f1a30;color:#eef3ef;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 14px 130px;font:14px/1.6 system-ui,"Segoe UI",Tahoma;direction:rtl}',
      '#tzBzCard h3{margin:2px 0 8px;font-size:16px;color:#e3c766}',
      '#tzBzCard .hint{font-size:12.5px;color:#b9c4cf;margin:4px 0 10px}',
      '#tzBzCard label{display:block;margin:9px 0 3px;font-size:12.5px;color:#b9c4cf}',
      '#tzBzCard input,#tzBzCard select,#tzBzCard textarea{width:100%;box-sizing:border-box;background:#16233c;color:#eef3ef;border:1px solid #2a3a58;border-radius:10px;padding:9px 10px;font:inherit}',
      '#tzBzCard .row{display:flex;gap:8px}#tzBzCard .row>*{flex:1}',
      '#tzBzCard .btn{background:#175c54;color:#fff;border:0;border-radius:11px;padding:11px 13px;font:800 13px/1 inherit;cursor:pointer;margin-top:10px}',
      '#tzBzCard .btn.gold{background:#c9a227;color:#101820}',
      '#tzBzCard .btn.ghost{background:#22314e}',
      '#tzBzCard .btn.wide{width:100%}',
      '#tzBzCard .item{background:#16233c;border:1px solid #26375a;border-radius:12px;padding:10px;margin-top:9px}',
      '#tzBzCard .item .t{font-weight:800;color:#e3c766}',
      '#tzBzCard .item .m{font-size:12.5px;color:#b9c4cf}',
      '#tzBzCard .acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}',
      '#tzBzCard .acts button{background:#22314e;color:#dbe4ee;border:0;border-radius:9px;padding:7px 9px;font:700 12px/1 inherit;cursor:pointer}',
      '#tzBzCard .acts button.g{background:#c9a227;color:#101820}',
      '#tzBzCard .acts button.r{background:#5a2230}',
      '#tzBzClose{float:left;background:#22314e;color:#dbe4ee;border:0;border-radius:10px;padding:8px 11px;font:800 13px/1 inherit;cursor:pointer}',
      '#tzBzCard .qr{background:#fff;padding:8px;border-radius:10px;display:inline-block;margin-top:8px}',
      '#tzBzCard .qr svg{display:block;width:150px;height:150px}'
    ].join('');
    document.head.appendChild(s);
  }
  function shell(title){
    css();
    var w=el('tzBz');
    if(!w){w=document.createElement('div');w.id='tzBz';document.body.appendChild(w);
      w.addEventListener('click',function(e){if(e.target===w)w.classList.remove('on');});}
    w.innerHTML='<div id="tzBzCard"><button id="tzBzClose" type="button">إغلاق</button><h3>'+title+'</h3><div id="tzBzBody"></div></div>';
    w.classList.add('on');
    el('tzBzClose').onclick=function(){w.classList.remove('on');};
    return el('tzBzBody');
  }
  function close(){var w=el('tzBz');if(w)w.classList.remove('on');}

  /* ---------- ١) وضع الورشة + المؤقت ---------- */
  function workshop(){
    var b=shell(T('workshop'));
    function render(){
      var a=jobs();
      var h='<div class="hint">طابور الشغل: كل تصميم بيدخل الطابور، تدوس «ابدأ» لما تحمّله على الماكينة، والبرنامج يحسب الوقت الفعلي والتكلفة الحقيقية.</div>';
      h+='<label>اسم العميل</label><input id="jwCust" placeholder="مثال: أم خالد">';
      h+='<label>اسم التصميم / البيان</label><input id="jwName" placeholder="اسم محمد — توجراد">';
      h+='<div class="row"><div><label>الغرز</label><input id="jwSt" type="number" min="0" step="1" value="'+(designStitches()||0)+'"></div>'+
         '<div><label>الماكينة</label><input id="jwMach" placeholder="١ / ٢ / ٣"></div></div>';
      h+='<button class="btn gold wide" id="jwAdd" type="button">ضيف للطابور</button>';
      h+='<h4 style="margin:14px 0 4px;color:#e3c766">الطابور ('+a.length+')</h4>';
      if(!a.length)h+='<div class="hint">الطابور فاضي.</div>';
      a.forEach(function(j,i){
        var mins=j.elapsed||0;
        if(j.running&&j.startedAt)mins+= (Date.now()-j.startedAt)/60000;
        var cost=j.stitches/1000*rate();
        var st=j.done?'خلص':(j.running?'شغال':'مستني');
        h+='<div class="item"><div class="t">'+(j.customer?'<b>'+esc(j.customer)+'</b> — ':'')+esc(j.name||'بدون اسم')+'</div>'+
          '<div class="m">'+int(j.stitches)+' غرزة · ماكينة '+esc(j.machine||'-')+' · <b>'+st+'</b> · وقت '+num(mins)+' دقيقة · سعر '+money(cost)+' ر.س</div>'+
          '<div class="acts">'+
          (j.done?'':'<button class="g" data-start="'+i+'" type="button">'+(j.running?'وقّف':'ابدأ')+'</button>')+
          (j.done?'':'<button data-done="'+i+'" type="button">خلص</button>')+
          '<button data-qr="'+i+'" type="button">QR</button>'+
          '<button data-notify="'+i+'" type="button">إشعار العميل</button>'+
          '<button class="r" data-del="'+i+'" type="button">حذف</button></div></div>';
      });
      b.innerHTML=h;
      el('jwAdd').onclick=function(){
        var a2=jobs();
        a2.push({customer:el('jwCust').value.trim(),name:el('jwName').value.trim(),stitches:+el('jwSt').value||0,machine:el('jwMach').value.trim(),elapsed:0,running:false,done:false,at:today()});
        saveJobs(a2);render();
      };
      b.querySelectorAll('[data-start]').forEach(function(x){x.onclick=function(){
        var a2=jobs(),i=+x.getAttribute('data-start'),j=a2[i];
        if(j.running){j.elapsed=(j.elapsed||0)+(Date.now()-j.startedAt)/60000;j.running=false;j.startedAt=0;}
        else{j.running=true;j.startedAt=Date.now();}
        saveJobs(a2);render();
      };});
      b.querySelectorAll('[data-done]').forEach(function(x){x.onclick=function(){
        var a2=jobs(),i=+x.getAttribute('data-done'),j=a2[i];
        if(j.running){j.elapsed=(j.elapsed||0)+(Date.now()-j.startedAt)/60000;j.running=false;j.startedAt=0;}
        j.done=true;j.finishedAt=today();saveJobs(a2);render();
      };});
      b.querySelectorAll('[data-del]').forEach(function(x){x.onclick=function(){
        var a2=jobs();a2.splice(+x.getAttribute('data-del'),1);saveJobs(a2);render();
      };});
      b.querySelectorAll('[data-qr]').forEach(function(x){x.onclick=function(){qrTool(+x.getAttribute('data-qr'));};});
      b.querySelectorAll('[data-notify]').forEach(function(x){x.onclick=function(){notifyTool(+x.getAttribute('data-notify'));};});
    }
    render();
  }
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}

  /* ---------- ٢) QR ---------- */
  function qrTool(idx){
    var a=jobs(),j=(idx!=null&&a[idx])?a[idx]:{name:'تصميم',stitches:designStitches()};
    var b=shell(T('qr'));
    var payload='طرّز | '+(j.name||'تصميم')+' | '+int(j.stitches||0)+' غرزة'+(j.customer?' | '+j.customer:'')+' | https://tatreez.itqan-ifrs.com/';
    var svg='';
    try{var q=qrcode(0,'M');q.addData(payload);q.make();svg=q.createSvgTag(4,0);}catch(e){svg='';}
    b.innerHTML='<div class="hint">الكود فيه اسم التصميم والغرز واسم العميل ورابط البرنامج — يتطبع على ورقة الشغل وتفتحه بالموبايل.</div>'+
      (svg?'<div class="qr">'+svg+'</div>':'<div class="hint">تعذّر توليد الكود.</div>')+
      '<div class="hint" style="margin-top:8px">'+esc(payload)+'</div>'+
      '<button class="btn wide" id="qrPrint" type="button">طباعة الورقة</button>';
    el('qrPrint').onclick=function(){
      var w=window.open('','_blank');
      if(!w){toast('المتصفح منع النافذة — اسمح بالنوافذ المنبثقة');return;}
      w.document.write('<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>QR</title>'+
        '<style>body{font:14px system-ui,Tahoma;padding:18px;text-align:center}svg{width:240px;height:240px}h3{margin:0 0 8px}</style></head><body>'+
        '<h3>'+esc(j.name||'تصميم')+'</h3><div>'+svg+'</div><div>'+esc(payload)+'</div></body></html>');
      w.document.close();w.print();
    };
  }

  /* ---------- ٣) إشعار العميل ---------- */
  function notifyTool(idx){
    var a=jobs(),j=a[idx]||{};
    var b=shell(T('notify'));
    b.innerHTML='<div class="hint">رسالة واتساب جاهزة للعميل إن الشغل خلص. اكتب رقمه بالصيغة الدولية (٩٦٦٥xxxxxxxx).</div>'+
      '<label>رقم العميل</label><input id="ntPhone" inputmode="tel" placeholder="9665xxxxxxxx">'+
      '<label>نص الرسالة</label><textarea id="ntMsg" rows="4">السلام عليكم '+(j.customer||'')+'، شغلك «'+(j.name||'')+'» خلص وجاهز للاستلام. شكرًا لتعاملك معنا.</textarea>'+
      '<button class="btn gold wide" id="ntGo" type="button">افتح واتساب</button>'+
      '<div class="hint" style="margin-top:8px">مفيش إرسال تلقائي من غير موافقتك — بيفتح واتساب بالرسالة وانت تدوس إرسال.</div>';
    el('ntGo').onclick=function(){
      var ph=(el('ntPhone').value||'').replace(/[^\d]/g,'');
      if(ph.length<10){toast('رقم غير صحيح');return;}
      var url='https://wa.me/'+ph+'?text='+encodeURIComponent(el('ntMsg').value||'');
      window.open(url,'_blank');
    };
  }

  /* ---------- ٤) الكتالوج ---------- */
  function catalog(){
    var b=shell(T('catalog'));
    var a=lib();
    var r=rate();
    b.innerHTML='<div class="hint">كتالوج بكل التصاميم المحفوظة في المكتبة، بمقاساتها وعدد غرزها وسعرها — يطبع أو يتحفظ PDF من نافذة الطباعة.</div>'+
      '<div class="hint">عدد التصاميم: <b>'+a.length+'</b> · سعر الألف غرزة: <b>'+r+'</b> ر.س</div>'+
      '<button class="btn gold wide" id="ctGo" type="button">افتح الكتالوج للطباعة / PDF</button>';
    el('ctGo').onclick=function(){
      var rows=a.map(function(d,i){
        var st=0;try{(d.objs||[]).forEach(function(o){st+=0;});}catch(e){}
        return '<tr><td>'+(i+1)+'</td><td>'+esc(d.name||'')+'</td><td>'+esc(d.date||'')+'</td>'+
          '<td>'+((d.objs||[]).length)+'</td><td>'+(d.hoop?(d.hoop.w+'×'+d.hoop.h):'-')+'</td></tr>';
      }).join('');
      var w=window.open('','_blank');
      if(!w){toast('المتصفح منع النافذة');return;}
      w.document.write('<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>كتالوج طرّز</title>'+
        '<style>body{font:13px system-ui,Tahoma;padding:16px;color:#111}h1{font-size:18px;margin:0 0 4px}'+
        'table{width:100%;border-collapse:collapse;margin-top:10px}th,td{border:1px solid #bbb;padding:6px;text-align:right}'+
        'th{background:#f3ecd8}.f{margin-top:10px;font-size:11px;color:#555}</style></head><body>'+
        '<h1>كتالوج تصاميم طرّز</h1><div>التاريخ: '+today()+' · عدد التصاميم: '+a.length+' · سعر الألف غرزة: '+r+' ر.س</div>'+
        '<table><thead><tr><th>#</th><th>اسم التصميم</th><th>التاريخ</th><th>عناصر</th><th>الإطار (مم)</th></tr></thead><tbody>'+rows+'</tbody></table>'+
        '<div class="f">طرّز — tatreez.itqan-ifrs.com</div></body></html>');
      w.document.close();w.print();
    };
  }

  /* ---------- ٥) المتجر ---------- */
  function shop(){
    var b=shell(T('shop'));
    var a=lib(),r=rate();
    function render(){
      var cat=ls(CKEY,[])||[];
      var h='<div class="hint">تصاميمك المعروضة للبيع. تحدد سعر كل تصميم، والعميل يطلب على واتساب. (التحصيل الأونلاين محتاج بيانات حسابك — مأجّل.)</div>';
      h+='<div class="row"><div><label>اسم التصميم من المكتبة</label><select id="shPick">'+a.map(function(d,i){return '<option value="'+i+'">'+esc(d.name||('تصميم '+(i+1)))+'</option>';}).join('')+'</select></div>'+
         '<div><label>السعر (ر.س)</label><input id="shPrice" type="number" min="0" step="5" value="50"></div></div>';
      h+='<button class="btn gold wide" id="shAdd" type="button">ضيف للمتجر</button>';
      h+='<h4 style="margin:14px 0 4px;color:#e3c766">المعروض ('+cat.length+')</h4>';
      if(!cat.length)h+='<div class="hint">مفيش تصاميم معروضة.</div>';
      cat.forEach(function(c,i){
        h+='<div class="item"><div class="t">'+esc(c.name)+'</div><div class="m">'+money(c.price)+' ر.س · أُضيف '+esc(c.at||'')+'</div>'+
          '<div class="acts"><button class="g" data-order="'+i+'" type="button">طلب واتساب</button>'+
          '<button data-edit="'+i+'" type="button">تعديل السعر</button>'+
          '<button class="r" data-rm="'+i+'" type="button">شيل</button></div></div>';
      });
      b.innerHTML=h;
      el('shAdd').onclick=function(){
        var i=+el('shPick').value,cat2=ls(CKEY,[])||[],d=a[i];
        if(!d)return;
        cat2.push({name:d.name||('تصميم '+(i+1)),price:+el('shPrice').value||0,at:today(),ref:i});
        lss(CKEY,cat2);render();
      };
      b.querySelectorAll('[data-rm]').forEach(function(x){x.onclick=function(){var c=ls(CKEY,[])||[];c.splice(+x.getAttribute('data-rm'),1);lss(CKEY,c);render();};});
      b.querySelectorAll('[data-edit]').forEach(function(x){x.onclick=function(){
        var i=+x.getAttribute('data-edit'),c=ls(CKEY,[])||[];
        var v=prompt('السعر الجديد (ر.س)',c[i].price);if(v==null)return;c[i].price=+v||0;lss(CKEY,c);render();};});
      b.querySelectorAll('[data-order]').forEach(function(x){x.onclick=function(){
        var i=+x.getAttribute('data-order'),c=ls(CKEY,[])||[],it=c[i];
        var ph=prompt('رقم واتساب العميل (بالصيغة الدولية)','9665');
        if(!ph)return;
        var msg='السلام عليكم، عايز تصميم «'+it.name+'» بسعر '+money(it.price)+' ر.س.';
        window.open('https://wa.me/'+ph.replace(/[^\d]/g,'')+'?text='+encodeURIComponent(msg),'_blank');};});
    }
    render();
  }

  /* ---------- ٦) الاشتراك ---------- */
  /* ===== بيانات التحصيل — مكان واحد بس: املا iban / stc هنا وهتظهر في صفحة الاشتراك ===== */
  var PAY={
    wa:'966509384995',            // رقم الواتساب للاشتراك
    waShow:'0509384995',          // شكل الرقم المعروض
    iban:'',                      // ← الآيبان هنا
    stc:'0509384995',             // STC Pay
    bank:'مصرف الراجحي',
    holder:''
  };
  function payData(){
    var rows='';
    if(PAY.iban)rows+='<div class="item"><div class="t">الآيبان (IBAN)</div><div style="display:flex;align-items:center;gap:10px;justify-content:space-between"><b dir="ltr" style="font-size:16px;font-variant-numeric:tabular-nums;letter-spacing:.5px">'+esc(PAY.iban)+'</b><button type="button" style="background:#1b2c48;color:#e3c766;border:1px solid #2a3f66;border-radius:10px;padding:8px 16px;font:inherit;font-weight:800;cursor:pointer" data-cp="'+esc(PAY.iban)+'">نسخ</button></div></div>';
    if(PAY.stc)rows+='<div class="item"><div class="t">STC Pay</div><div style="display:flex;align-items:center;gap:10px;justify-content:space-between"><b dir="ltr" style="font-size:18px;font-variant-numeric:tabular-nums;letter-spacing:1px">'+esc(PAY.stc)+'</b><button type="button" style="background:#1b2c48;color:#e3c766;border:1px solid #2a3f66;border-radius:10px;padding:8px 16px;font:inherit;font-weight:800;cursor:pointer" data-cp="'+esc(PAY.stc)+'">نسخ</button></div></div>';
    if(PAY.iban&&PAY.bank)rows='<div class="hint">البنك: <b>'+esc(PAY.bank)+'</b>'+(PAY.holder?' — المستفيد: <b>'+esc(PAY.holder)+'</b>':'')+'</div>'+rows;
    if(!rows)rows='<div class="hint" style="border-style:dashed">لسه ما اتبعتتش. أول ما بيانات التحصيل (آيبان / STC Pay) توصل، هتظهر هنا في نفس المكان ده — تقدر من دلوقتي تختار خطتك وتتواصل واتساب.</div>';
    return '<div style="margin:4px 0 6px;font-weight:800;color:#e3c766">بيانات التحصيل</div>'+rows;
  }
  function payBox(){
    var msg=encodeURIComponent('السلام عليكم، عايز أشترك في طرّز — الخطة: ');
    return '<div style="border:1px solid #2a3f66;border-radius:14px;padding:10px 12px;margin:2px 0 12px;background:#0d1728">'+
      '<a class="btn gold wide" href="https://wa.me/'+PAY.wa+'?text='+msg+'" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none;margin-bottom:8px">للاشتراك تواصل واتساب — '+esc(PAY.waShow)+'</a>'+
      '<div class="hint" style="margin:0 0 10px">'+(PAY.stc?'للاشتراك حوّل على STC Pay: <b dir="ltr">'+esc(PAY.stc)+'</b>، وابعت الإيصال على واتساب، ونفعّل حسابك بكود التفعيل.':'بعد التحويل ابعت الإيصال على واتساب ونفعّل حسابك بكود التفعيل.')+'</div>'+
      payData()+
      '</div>';
  }

  function sub(){
    var b=shell(T('sub'));
    var s=ls(SKEY,{plan:'',key:'',until:''});
    b.innerHTML='<div class="hint">خطط اشتراك المحلات. التنشيط بكود بيتحفظ على الجهاز.</div>'+payBox()+
      '<div class="item"><div class="t">شهري</div><div class="m">كل أدوات الورشة + طابور غير محدود + كتالوج PDF</div><div class="acts"><button class="g" data-plan="month" type="button">اختر الشهري</button></div></div>'+
      '<div class="item"><div class="t">سنوي</div><div class="m">نفس المزايا + شهرين مجانًا</div><div class="acts"><button data-plan="year" type="button">اختر السنوي</button></div></div>'+
      '<label>كود التنشيط</label><input id="sbKey" value="'+esc(s.key||'')+'" placeholder="TZ-XXXX-XXXX">'+
      '<button class="btn gold wide" id="sbGo" type="button">نشّط</button><div id="sbOut"></div>';
    b.querySelectorAll('[data-plan]').forEach(function(x){x.onclick=function(){
      s.plan=x.getAttribute('data-plan');lss(SKEY,s);
      el('sbOut').innerHTML='<div class="hint">الخطة المختارة: <b>'+(s.plan==='month'?'شهري':'سنوي')+'</b> — اكتب الكود وفعّلها.</div>';};});
    el('sbGo').onclick=function(){
      var k=(el('sbKey').value||'').trim().toUpperCase();
      if(!/^TZ-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(k)){el('sbOut').innerHTML='<div class="hint" style="color:#ffb4a2">الكود شكله غلط — الصيغة TZ-XXXX-XXXX</div>';return;}
      s.key=k;s.until=today();lss(SKEY,s);
      el('sbOut').innerHTML='<div class="hint" style="color:#7ee2b8">اتفعّل الكود '+esc(k)+' على الجهاز ده.</div>';
    };
    b.querySelectorAll('[data-cp]').forEach(function(x){x.onclick=function(){try{navigator.clipboard.writeText(x.getAttribute('data-cp'));toast('اتنسخ');}catch(e){}};});
  }

  /* ---------- ٧) إنجليزي (الطبقة دي + عنوان القائمة) ---------- */
  function langTool(){
    var b=shell('اللغة / Language');
    b.innerHTML='<div class="hint">تبديل لغة الطبقة التجارية والقوائم. (الترجمة الكاملة لكل واجهة الرسم لسه — دي الدفعة الأولى.)</div>'+
      '<button class="btn gold wide" id="lgAr" type="button">العربية</button>'+
      '<button class="btn wide" id="lgEn" type="button">English</button>'+
      '<div class="hint" style="margin-top:10px">الحالي: <b>'+(lang()==='en'?'English':'العربية')+'</b></div>';
    el('lgAr').onclick=function(){setLang('ar');toast('اللغة: العربية');close();};
    el('lgEn').onclick=function(){setLang('en');toast('Language: English');close();};
  }

  window.TZB={
    open:function(k){
      if(k==='workshop')return workshop();
      if(k==='shop')return shop();
      if(k==='catalog')return catalog();
      if(k==='sub')return sub();
      if(k==='qr')return qrTool(null);
      if(k==='notify')return notifyTool(jobs().length?jobs().length-1:0);
      if(k==='lang')return langTool();
    },
    jobs:jobs,lib:lib,lang:lang,setLang:setLang,T:T
  };
})();
