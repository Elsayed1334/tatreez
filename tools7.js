/* طرّز — الصلاحيات (tools7.js v1): وضع المدير ووضع العامل على نفس الجهاز */
(function(){
  'use strict';
  var RKEY='tz_role', PKEY='tz_pin';
  function el(i){return document.getElementById(i);}
  function toast(m){try{window.TZ&&window.TZ.toast(m);}catch(e){}}
  function role(){try{return localStorage.getItem(RKEY)||'manager';}catch(e){return 'manager';}}
  function isWorker(){return role()==='worker';}
  function setRole(r){try{localStorage.setItem(RKEY,r);}catch(e){}apply();}
  function hash(s){var h=5381;for(var i=0;i<s.length;i++){h=((h<<5)+h+s.charCodeAt(i))|0;}return String(h);}
  function hasPin(){try{return !!localStorage.getItem(PKEY);}catch(e){return false;}}
  function setPin(p){try{localStorage.setItem(PKEY,hash(String(p)));}catch(e){}}
  function checkPin(p){try{return localStorage.getItem(PKEY)===hash(String(p));}catch(e){return false;}}
  function clearPin(){try{localStorage.removeItem(PKEY);}catch(e){}}
  var BLOCKED={TZW:['cost'],TZB:['shop','sub','catalog'],TZ4:['reports','clients']};
  function css(){
    if(el('tz7Css'))return;
    var st=document.createElement('style');st.id='tz7Css';
    st.textContent=[
      '#tzT7{position:fixed;inset:0;z-index:91;background:rgba(6,10,18,.8);display:none;align-items:flex-end;justify-content:center}',
      '#tzT7.on{display:flex}',
      '#tzT7Card{background:#0f1a30;color:#eef3ef;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 14px 130px;font:14px/1.6 system-ui,"Segoe UI",Tahoma;direction:rtl}',
      '#tzT7Card h3{margin:2px 0 8px;font-size:16px;color:#e3c766}',
      '#tzT7Card .hint{font-size:12.5px;color:#b9c4cf;margin:4px 0 10px}',
      '#tzT7Card label{display:block;margin:9px 0 3px;font-size:12.5px;color:#b9c4cf}',
      '#tzT7Card input{width:100%;box-sizing:border-box;background:#16233c;color:#eef3ef;border:1px solid #2a3a58;border-radius:10px;padding:9px 10px;font:inherit}',
      '#tzT7Card .btn{background:#175c54;color:#fff;border:0;border-radius:11px;padding:11px 13px;font:800 13px/1 inherit;cursor:pointer;margin-top:10px}',
      '#tzT7Card .btn.gold{background:#c9a227;color:#101820}',
      '#tzT7Card .btn.ghost{background:#22314e}',
      '#tzT7Card .btn.wide{width:100%}',
      '#tzT7Card .out{background:#16233c;border:1px solid #26375a;border-radius:12px;padding:10px;margin-top:10px;font-size:13px}',
      '#tzT7Card .ok{color:#7ee2b8}#tzT7Card .bad{color:#ffb4a2}',
      '#tzT7Close{float:left;background:#22314e;color:#dbe4ee;border:0;border-radius:10px;padding:8px 11px;font:800 13px/1 inherit;cursor:pointer}',
      'body.tz-worker #ordBtn{display:none!important}'
    ].join('');
    document.head.appendChild(st);
  }
  function apply(){
    css();
    try{document.body.classList.toggle('tz-worker',isWorker());}catch(e){}
  }
  function guard(){
    ['TZW','TZB','TZ4'].forEach(function(mod){
      var o=window[mod];
      if(!o||o.__tz7)return;
      var orig=o.open;
      o.open=function(k){
        if(isWorker()&&(BLOCKED[mod]||[]).indexOf(k)>=0){
          toast('الأداة دي للمدير بس — افتح «الصلاحيات» واكتب رقم المدير');
          open();
          return;
        }
        return orig.apply(o,arguments);
      };
      o.__tz7=true;
    });
    apply();
  }
  function open(){
    css();
    var w=el('tzT7');
    if(!w){w=document.createElement('div');w.id='tzT7';document.body.appendChild(w);
      w.addEventListener('click',function(e){if(e.target===w)w.classList.remove('on');});}
    w.innerHTML='<div id="tzT7Card"><button id="tzT7Close" type="button">إغلاق</button><h3>الصلاحيات — مدير / عامل</h3><div id="tzT7Body"></div></div>';
    w.classList.add('on');
    el('tzT7Close').onclick=function(){w.classList.remove('on');};
    render();
  }
  function render(){
    var b=el('tzT7Body'); if(!b)return;
    var worker=isWorker(), pin=hasPin();
    if(!worker){
      b.innerHTML='<div class="hint">وضع العامل بيخفي الأسعار والتقارير والاشتراك من الجهاز ده — العامل يشتغل ويصدّر عادي من غير ما يشوف فلوس الشغل.</div>'+
        '<div class="out"><b>الوضع الحالي:</b> مدير — كل حاجة ظاهرة.'+(pin?' فيه رقم للمدير.':' مفيش رقم مدير متسجل.')+'</div>'+
        (pin?'':'<label>رقم المدير (٤ أرقام على الأقل)</label><input id="tz7Pin" type="password" inputmode="numeric" placeholder="••••">'+
              '<label>تأكيد الرقم</label><input id="tz7Pin2" type="password" inputmode="numeric" placeholder="••••">')+
        '<button class="btn gold wide" id="tz7Worker" type="button">حوّل الجهاز لوضع العامل</button>'+
        (pin?'<button class="btn ghost wide" id="tz7PinCh" type="button">تغيير رقم المدير</button>':'')+
        '<div class="hint" style="margin-top:12px">القفل ده على الجهاز ده بس (متصفح/تطبيق). مش حماية حساب ولا سيرفر — حد يعرف يمسح بيانات المتصفح يقدر يرجّع الوضع، بس العامل العادي مش هيشوف الأسعار.</div>'+
        '<div id="tz7Out"></div>';
      el('tz7Worker').onclick=function(){
        if(pin){ setRole('worker'); toast('الجهاز بقى في وضع العامل'); render(); return; }
        var p1=(el('tz7Pin').value||'').trim(), p2=(el('tz7Pin2').value||'').trim();
        if(p1.length<4){el('tz7Out').innerHTML='<div class="out bad">الرقم لازم ٤ أرقام على الأقل.</div>';return;}
        if(p1!==p2){el('tz7Out').innerHTML='<div class="out bad">الرقمين مش زي بعض.</div>';return;}
        setPin(p1); setRole('worker'); toast('الجهاز بقى في وضع العامل'); render();
      };
      var ch=el('tz7PinCh');
      if(ch)ch.onclick=function(){
        clearPin(); toast('اكتب رقم جديد'); render();
      };
    }else{
      b.innerHTML='<div class="hint">الجهاز في وضع العامل: الأسعار والتقارير والاشتراك مخفيين. عشان ترجّع وضع المدير اكتب رقم المدير.</div>'+
        '<div class="out"><b>مخفي دلوقتي:</b> سجل الطلبات والأسعار · التكلفة والسعر · تقارير إنتاج · أرشيف بالعميل · المتجر · الاشتراك · كتالوج PDF.</div>'+
        (pin?'<label>رقم المدير</label><input id="tz7Unlock" type="password" inputmode="numeric" placeholder="••••">'+
              '<button class="btn gold wide" id="tz7Go" type="button">رجّع وضع المدير</button>'
            :'<div class="out bad">مفيش رقم متسجل — اكتب رقم جديد دلوقتي.</div>'+
              '<label>رقم المدير الجديد</label><input id="tz7NewPin" type="password" inputmode="numeric">'+
              '<button class="btn gold wide" id="tz7Set" type="button">سجّل الرقم وارجع مدير</button>')+
        '<div id="tz7Out"></div>';
      if(pin){
        el('tz7Go').onclick=function(){
          if(checkPin((el('tz7Unlock').value||'').trim())){ setRole('manager'); toast('رجعت وضع المدير'); render(); }
          else el('tz7Out').innerHTML='<div class="out bad">الرقم غلط.</div>';
        };
      }else{
        el('tz7Set').onclick=function(){
          var p=(el('tz7NewPin').value||'').trim();
          if(p.length<4){el('tz7Out').innerHTML='<div class="out bad">٤ أرقام على الأقل.</div>';return;}
          setPin(p); setRole('manager'); render();
        };
      }
    }
  }
  window.TZ7={open:open,isWorker:isWorker,role:role,setRole:setRole,apply:apply,guard:guard};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(guard,1200);});
  else setTimeout(guard,1200);
  setTimeout(guard,2500);
})();
