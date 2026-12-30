/* طرّز — أدوات الإدارة (tools4.js v1): تقارير إنتاج · أرشيف بالعميل · إرسال للماكينة */
(function(){
  'use strict';
  function el(i){return document.getElementById(i);}
  function T(){return window.TZ||null;}
  function toast(m){try{window.TZ&&window.TZ.toast(m);}catch(e){}}
  function int(n){return Math.round(n||0).toLocaleString('en-US');}
  function num(n,d){return (Math.round((n||0)*(d||10))/(d||10)).toLocaleString('en-US',{maximumFractionDigits:2});}
  function money(n){return (Math.round((n||0)*100)/100).toLocaleString('en-US',{maximumFractionDigits:2});}
  function ls(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}}
  function orders(){var a=ls('tz_orders',[]);return Array.isArray(a)?a:[];}
  function jobs(){var a=ls('tz_jobs',[]);return Array.isArray(a)?a:[];}
  function today(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
  function ym(s){s=String(s||'');var m=s.match(/^(\d{4})-(\d{2})/);return m?m[1]+'-'+m[2]:'';}
  var SPM=700;                     /* سرعة الماكينة الافتراضية — نفس رقم أدوات التكلفة */
  function threadM(st){return (st||0)*0.005;}   /* تقدير: ٥ مم خيط للغرزة */

  /* ===== نافذة ===== */
  function css(){
    if(el('tzT4Css'))return;
    var s=document.createElement('style');s.id='tzT4Css';
    s.textContent=[
      '#tzT4{position:fixed;inset:0;z-index:88;background:rgba(6,10,18,.78);display:none;align-items:flex-end;justify-content:center}',
      '#tzT4.on{display:flex}',
      '#tzT4Card{background:#0f1a30;color:#eef3ef;width:100%;max-width:600px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 14px 130px;font:14px/1.6 system-ui,"Segoe UI",Tahoma;direction:rtl}',
      '#tzT4Card h3{margin:2px 0 8px;font-size:16px;color:#e3c766}',
      '#tzT4Card h4{margin:14px 0 6px;font-size:13.5px;color:#9fb2c9}',
      '#tzT4Card .hint{font-size:12.5px;color:#b9c4cf;margin:4px 0 10px}',
      '#tzT4Card label{display:block;margin:9px 0 3px;font-size:12.5px;color:#b9c4cf}',
      '#tzT4Card input,#tzT4Card select{width:100%;box-sizing:border-box;background:#16233c;color:#eef3ef;border:1px solid #2a3a58;border-radius:10px;padding:9px 10px;font:inherit}',
      '#tzT4Card .row{display:flex;gap:8px}#tzT4Card .row>*{flex:1}',
      '#tzT4Card .btn{background:#175c54;color:#fff;border:0;border-radius:11px;padding:11px 13px;font:800 13px/1 inherit;cursor:pointer;margin-top:10px}',
      '#tzT4Card .btn.gold{background:#c9a227;color:#101820}',
      '#tzT4Card .btn.ghost{background:#22314e}',
      '#tzT4Card .btn.wide{width:100%}',
      '#tzT4Card .out{background:#16233c;border:1px solid #26375a;border-radius:12px;padding:10px;margin-top:10px;font-size:13px}',
      '#tzT4Card .kpis{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}',
      '#tzT4Card .kpi{flex:1 1 46%;background:#16233c;border:1px solid #26375a;border-radius:12px;padding:9px 10px}',
      '#tzT4Card .kpi b{display:block;font-size:17px;color:#e3c766}',
      '#tzT4Card .kpi span{font-size:11.5px;color:#9fb2c9}',
      '#tzT4Card table{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:8px}',
      '#tzT4Card th,#tzT4Card td{border-bottom:1px solid #22314e;padding:5px 4px;text-align:right}',
      '#tzT4Card th{color:#9fb2c9;font-weight:600}',
      '#tzT4Card .cl{display:flex;justify-content:space-between;gap:8px;align-items:center;border:1px solid #26375a;border-radius:12px;padding:9px 10px;margin-top:8px;cursor:pointer;background:#16233c}',
      '#tzT4Card .cl .nm{font-weight:800}',
      '#tzT4Card .cl .sub{font-size:11.5px;color:#9fb2c9}',
      '#tzT4Close{float:left;background:#22314e;color:#dbe4ee;border:0;border-radius:10px;padding:8px 11px;font:800 13px/1 inherit;cursor:pointer}',
      '#tzT4Card .ok{color:#7ee2b8}#tzT4Card .bad{color:#ffb4a2}'
    ].join('');
    document.head.appendChild(s);
  }
  function shell(title){
    css();
    var w=el('tzT4');
    if(!w){w=document.createElement('div');w.id='tzT4';document.body.appendChild(w);
      w.addEventListener('click',function(e){if(e.target===w)w.classList.remove('on');});}
    w.innerHTML='<div id="tzT4Card"><button id="tzT4Close" type="button">إغلاق</button><h3>'+title+'</h3><div id="tzT4Body"></div></div>';
    w.classList.add('on');
    el('tzT4Close').onclick=function(){w.classList.remove('on');};
    return el('tzT4Body');
  }
  function close(){var w=el('tzT4');if(w)w.classList.remove('on');}
  function csv(rows,name){
    var s='\ufeff'+rows.map(function(r){return r.map(function(c){c=String(c==null?'':c);return /[",\n]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c;}).join(',');}).join('\r\n');
    var b=new Blob([s],{type:'text/csv;charset=utf-8'});
    var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},4000);
  }

  /* ================= ١) تقارير إنتاج ================= */
  function months(){
    var m={};
    orders().forEach(function(o){var k=ym(o.created);if(k)m[k]=1;});
    jobs().forEach(function(j){var k=ym(j.at);if(k)m[k]=1;});
    var ks=Object.keys(m).sort().reverse();
    var cur=ym(today());
    if(cur&&ks.indexOf(cur)<0)ks.unshift(cur);
    return ks.length?ks:[cur];
  }
  function reportTool(){
    var b=shell('تقارير إنتاج');
    var ms=months();
    b.innerHTML='<div class="hint">أرقام الشهر من سجل الطلبات وطابور الورشة — تعرف منه تكسب ولا لأ، وكام متر خيط وكام ساعة ماكينة اتصرفوا.</div>'+
      '<div class="row"><div><label>الشهر</label><select id="rpM">'+ms.map(function(k){return '<option value="'+k+'">'+k+'</option>';}).join('')+'</select></div>'+
      '<div><label>&nbsp;</label><button class="btn ghost wide" id="rpCsv" type="button">نزّل CSV</button></div></div>'+
      '<div id="rpOut"></div>';
    function calc(){
      var m=el('rpM').value;
      var os=orders().filter(function(o){return ym(o.created)===m;});
      var js=jobs().filter(function(j){return ym(j.at)===m;});
      var st=0,rev=0,got=0;
      os.forEach(function(o){st+=+o.st||0;rev+=+o.price||0;if(/اتسلّم|خلص/.test(String(o.status||'')))got+=+o.price||0;});
      js.forEach(function(j){st+=+j.stitches||0;});
      var mins=st/SPM, hours=mins/60;
      var byCust={};
      os.forEach(function(o){var k=(o.cust||'بدون اسم').trim();byCust[k]=byCust[k]||{n:0,st:0,pr:0};byCust[k].n++;byCust[k].st+=+o.st||0;byCust[k].pr+=+o.price||0;});
      var top=Object.keys(byCust).map(function(k){return {k:k,v:byCust[k]};}).sort(function(a,c){return c.v.pr-a.v.pr;}).slice(0,6);
      var byStatus={};
      os.forEach(function(o){var s=String(o.status||'جديد');byStatus[s]=(byStatus[s]||0)+1;});
      el('rpOut').innerHTML=
        '<div class="kpis">'+
          '<div class="kpi"><b>'+int(os.length)+'</b><span>طلب في الشهر</span></div>'+
          '<div class="kpi"><b>'+int(st)+'</b><span>غرزة (طلبات + ورشة)</span></div>'+
          '<div class="kpi"><b>'+num(threadM(st))+' م</b><span>خيط تقديري</span></div>'+
          '<div class="kpi"><b>'+(Math.round(hours*10)/10).toLocaleString('en-US',{maximumFractionDigits:1})+' ساعة</b><span>وقت ماكينة تقديري</span></div>'+
          '<div class="kpi"><b>'+money(rev)+' ر.س</b><span>إجمالي الطلبات</span></div>'+
          '<div class="kpi"><b>'+money(got)+' ر.س</b><span>اتسلّم / خلص</span></div>'+
        '</div>'+
        (top.length?'<h4>أكبر العملاء</h4><table><tr><th>العميل</th><th>طلبات</th><th>غرز</th><th>قيمة</th></tr>'+
          top.map(function(x){return '<tr><td>'+x.k+'</td><td>'+x.v.n+'</td><td>'+int(x.v.st)+'</td><td>'+money(x.v.pr)+'</td></tr>';}).join('')+'</table>':'')+
        (Object.keys(byStatus).length?'<h4>حالة الطلبات</h4><table><tr><th>الحالة</th><th>عدد</th></tr>'+
          Object.keys(byStatus).map(function(s){return '<tr><td>'+s+'</td><td>'+byStatus[s]+'</td></tr>';}).join('')+'</table>':'')+
        (!os.length&&!js.length?'<div class="out">مفيش شغل مسجّل في الشهر ده. سجّل طلب من «سجل الطلبات» أو ضيف شغل في «وضع الورشة» والأرقام هتظهر هنا.</div>':'')+
        '<div class="hint">الخيط والوقت تقديري: '+SPM+' غرزة/دقيقة و٥ مم خيط للغرزة. الإيراد من سعر الطلب وقت تسجيله.</div>';
    }
    el('rpM').onchange=calc;
    el('rpCsv').onclick=function(){
      var m=el('rpM').value;
      var rows=[['الشهر','العميل','التصميم','غرز','سعر','الحالة','تاريخ']];
      orders().filter(function(o){return ym(o.created)===m;}).forEach(function(o){
        rows.push([m,o.cust||'',o.design||'',+o.st||0,+o.price||0,o.status||'',o.created||'']);
      });
      csv(rows,'تقرير-إنتاج-'+m+'.csv');
      toast('نزل تقرير '+m);
    };
    calc();
  }

  /* ================= ٢) أرشيف بالعميل ================= */
  function clientTool(){
    var b=shell('أرشيف بالعميل');
    b.innerHTML='<div class="hint">كل عميل وتصميماته وفلوسه في مكان واحد. دوس على العميل تشوف طلباته.</div>'+
      '<input id="clQ" type="text" placeholder="ابحث باسم العميل أو التصميم…">'+
      '<div id="clOut"></div>';
    var open={};
    function render(){
      var q=(el('clQ').value||'').trim().toLowerCase();
      var os=orders();
      var lib=ls('tz_lib',[]);if(!Array.isArray(lib))lib=[];
      var map={};
      os.forEach(function(o){
        var k=(o.cust||'بدون اسم').trim();
        if(q&&String(k).toLowerCase().indexOf(q)<0&&String(o.design||'').toLowerCase().indexOf(q)<0)return;
        map[k]=map[k]||{n:0,st:0,pr:0,last:'',items:[]};
        map[k].n++;map[k].st+=+o.st||0;map[k].pr+=+o.price||0;
        if((o.created||'')>map[k].last)map[k].last=o.created||'';
        map[k].items.push(o);
      });
      var ks=Object.keys(map).sort(function(a,c){return (map[c].last||'').localeCompare(map[a].last||'');});
      if(!ks.length){
        el('clOut').innerHTML='<div class="out">'+(os.length?'مفيش نتايج للبحث.':'لسه مفيش طلبات مسجّلة. سجّل أول طلب من «سجل الطلبات».')+'</div>';
        return;
      }
      el('clOut').innerHTML=ks.map(function(k){
        var v=map[k],isOpen=!!open[k];
        var h='<div class="cl" data-c="'+encodeURIComponent(k)+'"><div><div class="nm">'+k+'</div>'+
          '<div class="sub">'+v.n+' طلب · '+int(v.st)+' غرزة · آخر شغل '+(v.last||'—')+'</div></div>'+
          '<div style="font-weight:800;color:#e3c766">'+money(v.pr)+' ر.س</div></div>';
        if(isOpen){
          h+='<table><tr><th>التصميم</th><th>غرز</th><th>سعر</th><th>الحالة</th><th>تاريخ</th></tr>'+
            v.items.sort(function(a,c){return (c.created||'').localeCompare(a.created||'');}).map(function(o){
              return '<tr><td>'+String(o.design||'—')+'</td><td>'+int(o.st)+'</td><td>'+money(o.price)+'</td><td>'+String(o.status||'')+'</td><td>'+String(o.created||'')+'</td></tr>';
            }).join('')+'</table>';
        }
        return h;
      }).join('');
      el('clOut').querySelectorAll('[data-c]').forEach(function(n){
        n.onclick=function(){var k=decodeURIComponent(n.getAttribute('data-c'));open[k]=!open[k];render();};
      });
    }
    el('clQ').oninput=render;
    render();
  }

  /* ================= ٣) إرسال للماكينة ================= */
  function dstBytes(){
    var t=T();if(!t)return null;
    var blocks=t.buildBlocks(t.exportObjs())||[];
    if(!blocks.length)return null;
    if(!window.Emb||!window.Emb.toDST)return null;
    return window.Emb.toDST(blocks,'TATREEZ');
  }
  function safeName(s){return String(s||'').replace(/[\\/:*?"<>|]+/g,'-').replace(/\s+/g,'_').slice(0,40);}
  function sendTool(){
    var b=shell('إرسال للماكينة');
    var pn=el('pname')?(el('pname').value||'').trim():'';
    var base=safeName((pn&&pn!=='تصميم جديد'?pn:'تصميم')+'-'+today());
    b.innerHTML='<div class="hint">بيجهّز ملف DST باسم واضح ويسلّمه للفلاشة أو للماكينة على طول — بدل ما تنقله بالإيد.</div>'+
      '<label>اسم الملف</label><input id="msName" type="text" value="'+base+'">'+
      '<div class="out" id="msInfo">—</div>'+
      '<button class="btn gold wide" id="msFlash" type="button">احفظ على فلاشة / مجلد</button>'+
      '<button class="btn wide" id="msDl" type="button">نزّل الملف</button>'+
      '<button class="btn ghost wide" id="msShare" type="button">شارك (واتساب / أي تطبيق)</button>'+
      '<div id="msOut"></div>';
    function info(){
      var bytes=dstBytes();
      if(!bytes){el('msInfo').innerHTML='<span class="bad">مفيش تصميم على اللوحة — اعمل تصميم الأول.</span>';return null;}
      var t=T(),h=t.hoop();
      var blocks=t.buildBlocks(t.exportObjs())||[];
      var st=0;blocks.forEach(function(x){st+=x.stitches.length;});
      el('msInfo').innerHTML='<div>ملف DST: <b>'+int(bytes.length)+'</b> بايت · <b>'+int(st)+'</b> غرزة · '+blocks.length+' بلوك لون</div>'+
        '<div>مقاس الإطار: '+Math.round(h.w)+'×'+Math.round(h.h)+' مم · الاسم: <b>'+safeName(el('msName').value||base)+'.DST</b></div>'+
        (window.showSaveFilePicker?'':'<div class="hint">الحفظ المباشر على الفلاشة بيشتغل على كمبيوتر كروم. على الموبايل استخدم «شارك» أو «نزّل».</div>');
      return bytes;
    }
    info();
    el('msName').oninput=info;
    el('msDl').onclick=function(){
      var bytes=info();if(!bytes)return;
      try{window.TZ.download(bytes,safeName(el('msName').value||base)+'.DST');el('msOut').innerHTML='<div class="out ok">نزل الملف في مجلد التنزيلات.</div>';}
      catch(e){el('msOut').innerHTML='<div class="out bad">التنزيل فشل: '+String(e&&e.message||e)+'</div>';}
    };
    el('msFlash').onclick=function(){
      var bytes=info();if(!bytes)return;
      var name=safeName(el('msName').value||base)+'.DST';
      if(!window.showSaveFilePicker){
        el('msOut').innerHTML='<div class="out bad">المتصفح ده مش بيسيب البرنامج يكتب على الفلاشة مباشرة. استخدم «نزّل الملف» وبعدين انقله، أو افتح الموقع على كمبيوتر كروم.</div>';
        return;
      }
      window.showSaveFilePicker({suggestedName:name,types:[{description:'DST',accept:{'application/octet-stream':['.DST','.dst']}}]})
        .then(function(h){return h.createWritable().then(function(w){return w.write(bytes).then(function(){return w.close();});});})
        .then(function(){el('msOut').innerHTML='<div class="out ok">اتحفظ على المكان اللي اخترته — اختار الفلاشة نفسها عشان تحطها في الماكينة على طول.</div>';toast('اتحفظ الملف على الفلاشة');})
        .catch(function(e){if(String(e&&e.name)!=='AbortError')el('msOut').innerHTML='<div class="out bad">الحفظ اتلغى أو فشل: '+String(e&&e.message||e)+'</div>';});
    };
    el('msShare').onclick=function(){
      var bytes=info();if(!bytes)return;
      var name=safeName(el('msName').value||base)+'.DST';
      try{
        var f=new File([bytes],name,{type:'application/octet-stream'});
        if(navigator.canShare&&navigator.canShare({files:[f]})){
          navigator.share({files:[f],title:name}).then(function(){el('msOut').innerHTML='<div class="out ok">اتفتحت المشاركة.</div>';})
            .catch(function(){});
        }else{
          el('msOut').innerHTML='<div class="out bad">المشاركة مش مدعومة هنا — استخدم «نزّل الملف».</div>';
        }
      }catch(e){el('msOut').innerHTML='<div class="out bad">المشاركة مش متاحة: '+String(e&&e.message||e)+'</div>';}
    };
  }

  window.TZ4={open:function(k){
    if(k==='reports')return reportTool();
    if(k==='clients')return clientTool();
    if(k==='send')return sendTool();
  },close:close,threadM:threadM};
})();
