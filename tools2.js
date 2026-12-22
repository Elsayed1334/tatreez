/* طرّز — أدوات الورشة (tools2.js v1): التكلفة · التحجيم الذكي · الصيغ · الأبليك */
(function(){
  var CKEY='tz_cost';
  function el(i){return document.getElementById(i);}
  function toast(m){try{window.TZ&&window.TZ.toast(m);}catch(e){}}
  function num(n,d){return (Math.round(n*(d||10))/(d||10)).toLocaleString('en-US',{maximumFractionDigits:2});}
  function int(n){return Math.round(n).toLocaleString('en-US');}
  function cost(){var c={};try{c=JSON.parse(localStorage.getItem(CKEY)||'{}')||{};}catch(e){}
    return {rate:(c.rate>0?c.rate:10),thread:(c.thread>0?c.thread:0.35),stab:(c.stab>=0?c.stab:2),labor:(c.labor>0?c.labor:25),margin:(c.margin>0?c.margin:30),spm:(c.spm>0?c.spm:700)};}
  function saveCost(o){try{localStorage.setItem(CKEY,JSON.stringify(o));}catch(e){}}
  function design(){
    var t=window.TZ; if(!t||!t.buildBlocks)return null;
    var blocks=t.buildBlocks(t.exportObjs())||[];
    var total=0,mm=0,colors=[],segs=0;
    blocks.forEach(function(b){
      var st=b.stitches||[];
      total+=st.length;
      for(var i=1;i<st.length;i++){if(st[i].jump||st[i-1].jump)continue;mm+=Math.hypot(st[i].x-st[i-1].x,st[i].y-st[i-1].y);segs++;}
      var h=(b.color||'').toLowerCase(); if(colors.indexOf(h)<0)colors.push(h);
    });
    return {total:total,threadM:mm/1000,colors:colors.length};
  }
  function css(){
    if(el('tzT2Css'))return;
    var s=document.createElement('style');s.id='tzT2Css';
    s.textContent=[
      '#tzT2{position:fixed;inset:0;z-index:85;background:rgba(6,10,18,.76);display:none;align-items:flex-end;justify-content:center}',
      '#tzT2.on{display:flex}',
      '#tzT2Card{background:#0f1a30;color:#eef3ef;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 14px 130px;font:14px/1.6 system-ui,"Segoe UI",Tahoma;direction:rtl}',
      '#tzT2Card h3{margin:2px 0 8px;font-size:16px;color:#e3c766}',
      '#tzT2Card .hint{font-size:12.5px;color:#b9c4cf;margin:4px 0 10px}',
      '#tzT2Card label{display:block;margin:9px 0 3px;font-size:12.5px;color:#b9c4cf}',
      '#tzT2Card input,#tzT2Card select{width:100%;box-sizing:border-box;background:#16233c;color:#eef3ef;border:1px solid #2a3a58;border-radius:10px;padding:9px 10px;font:inherit}',
      '#tzT2Card .row{display:flex;gap:8px}#tzT2Card .row>*{flex:1}',
      '#tzT2Card .btn{background:#175c54;color:#fff;border:0;border-radius:11px;padding:11px 13px;font:800 13px/1 inherit;cursor:pointer;margin-top:10px}',
      '#tzT2Card .btn.gold{background:#c9a227;color:#101820}',
      '#tzT2Card .btn.ghost{background:#22314e}',
      '#tzT2Card .btn.wide{width:100%}',
      '#tzT2Card .out{background:#16233c;border:1px solid #26375a;border-radius:12px;padding:10px;margin-top:10px;font-size:13px}',
      '#tzT2Card .out b{color:#e3c766}',
      '#tzT2Close{float:left;background:#22314e;color:#dbe4ee;border:0;border-radius:10px;padding:8px 11px;font:800 13px/1 inherit;cursor:pointer}',
      '#tzT2Card .ok{color:#7ee2b8}#tzT2Card .bad{color:#ffb4a2}'
    ].join('');
    document.head.appendChild(s);
  }
  function shell(title){
    css();
    var w=el('tzT2');
    if(!w){w=document.createElement('div');w.id='tzT2';document.body.appendChild(w);
      w.addEventListener('click',function(e){if(e.target===w)w.classList.remove('on');});}
    w.innerHTML='<div id="tzT2Card"><button id="tzT2Close" type="button">إغلاق</button><h3>'+title+'</h3><div id="tzT2Body"></div></div>';
    w.classList.add('on');
    el('tzT2Close').onclick=function(){w.classList.remove('on');};
    return el('tzT2Body');
  }
  function close(){var w=el('tzT2');if(w)w.classList.remove('on');}

  /* ---------- ١) التكلفة ---------- */
  function costTool(){
    var c=cost(),d=design()||{total:0,threadM:0,colors:0};
    var b=shell('التكلفة والسعر');
    b.innerHTML='<div class="hint">بيحسب تكلفة التصميم من الغرز نفسها: خيط + تثبيت + وقت ماكينة + أجرة، وبعدين يقترح سعر بيع.</div>'+
      '<div class="row"><div><label>سعر الألف غرزة (ر.س)</label><input id="cRate" type="number" min="0" step="0.5" value="'+c.rate+'"></div>'+
      '<div><label>سعر متر الخيط (ر.س)</label><input id="cThread" type="number" min="0" step="0.05" value="'+c.thread+'"></div></div>'+
      '<div class="row"><div><label>ورق/تثبيت للتصميم (ر.س)</label><input id="cStab" type="number" min="0" step="0.5" value="'+c.stab+'"></div>'+
      '<div><label>أجرة الساعة (ر.س)</label><input id="cLabor" type="number" min="0" step="1" value="'+c.labor+'"></div></div>'+
      '<div class="row"><div><label>سرعة الماكينة (غرزة/دقيقة)</label><input id="cSpm" type="number" min="100" step="50" value="'+c.spm+'"></div>'+
      '<div><label>هامش الربح %</label><input id="cMargin" type="number" min="0" step="5" value="'+c.margin+'"></div></div>'+
      '<button class="btn gold wide" id="cGo" type="button">احسب</button><div id="cOut"></div>';
    function calc(){
      var o={rate:+el('cRate').value||0,thread:+el('cThread').value||0,stab:+el('cStab').value||0,
             labor:+el('cLabor').value||0,spm:+el('cSpm').value||200,margin:+el('cMargin').value||0};
      saveCost(o);
      var dd=design()||{total:0,threadM:0,colors:0};
      var th=dd.threadM*1.15;                       /* +١٥٪ هدر */
      var min=dd.total/o.spm;
      var cThread=th*o.thread, cLabor=min/60*o.labor;
      var total=cThread+cLabor+o.stab;
      var sell=total*(1+o.margin/100);
      el('cOut').innerHTML='<div class="out">'+
        '<div>غرز: <b>'+int(dd.total)+'</b> · ألوان: <b>'+dd.colors+'</b></div>'+
        '<div>خيط: <b>'+num(th)+' م</b> = <b>'+num(cThread)+'</b> ر.س</div>'+
        '<div>وقت الماكينة: <b>'+num(min)+' دقيقة</b> = <b>'+num(cLabor)+'</b> ر.س</div>'+
        '<div>تثبيت/ورق: <b>'+num(o.stab)+'</b> ر.س</div>'+
        '<div style="margin-top:6px">التكلفة: <b>'+num(total)+'</b> ر.س</div>'+
        '<div>السعر المقترح بهامش '+o.margin+'%: <b style="color:#ffd76a">'+num(sell)+'</b> ر.س</div>'+
        '<div class="hint" style="margin-top:6px">لو حسبتها بسعر السوق (ألف غرزة = '+num(o.rate)+' ر.س) يبقى السعر '+num(dd.total/1000*o.rate)+' ر.س — قارنه بالتكلفة '+num(total)+' ر.س.</div>'+
        '</div>';
    }
    el('cGo').onclick=calc; calc();
  }

  /* ---------- ٢) التحجيم الذكي ---------- */
  function resizeTool(){
    var b=shell('التحجيم الذكي');
    b.innerHTML='<div class="hint">التكبير/التصغير مع إعادة حساب الغرز: الكثافة بتتظبط على المقاس الجديد وطول الغرزة بيتحدّد تلقائيًا عشان الشكل ما يطلعش خشن ولا متلزق.</div>'+
      '<div class="row"><div><label>النسبة %</label><input id="rPct" type="number" min="10" max="400" step="5" value="120"></div>'+
      '<div><label>أو عرض مستهدف (مم)</label><input id="rW" type="number" min="5" step="5" placeholder="مثال: 200"></div></div>'+
      '<label>يطبّق على</label><select id="rScope"><option value="sel">العنصر المحدد</option><option value="all">كل العناصر</option></select>'+
      '<button class="btn gold wide" id="rGo" type="button">حجّم</button><div id="rOut"></div>';
    function bbox(objs){
      var t=window.TZ,blocks=t.buildBlocks(objs)||[],x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,n=0;
      blocks.forEach(function(bl){(bl.stitches||[]).forEach(function(s){if(s.x<x0)x0=s.x;if(s.x>x1)x1=s.x;if(s.y<y0)y0=s.y;if(s.y>y1)y1=s.y;n++;});});
      return n?{w:x1-x0,h:y1-y0,n:n}:null;
    }
    el('rGo').onclick=function(){
      var t=window.TZ; if(!t)return;
      var scope=el('rScope').value;
      var objs=scope==='all'?t.exportObjs():[t.O[t.sel]].filter(Boolean);
      if(!objs.length){toast('مفيش عنصر محدد');return;}
      var before=bbox(objs);
      if(!before){toast('التصميم فاضي');return;}
      var k=(+el('rPct').value||100)/100;
      var wTarget=+el('rW').value;
      if(wTarget>0)k=wTarget/before.w;
      if(!(k>0.05&&k<20)){toast('نسبة غير معقولة');return;}
      t.pushUndo();
      objs.forEach(function(o){
        o.w=Math.round(o.w*k*10)/10; o.h=Math.round(o.h*k*10)/10;
        if(o.type==='text'){o.len=Math.min(2.5,Math.max(0.6,(o.len||2)*Math.min(k,1.4)));}
        else{o.len=Math.min(4.5,Math.max(1.2,(o.len||3)*Math.min(k,1.5)));o.density=Math.min(0.6,Math.max(0.3,(o.density||0.4)*Math.min(k,1.35)));}
        o._pv=(o._pv||0)+1;
      });
      t.refresh(); var r=t.draw();
      var after=bbox(objs);
      var warn=k>1.6?'<div class="bad">تكبير كبير: راجع الشكل على اللوحة قبل التصدير.</div>':(k<0.6?'<div class="bad">تصغير كبير: الحروف الرفيعة ممكن تبان متلزقة.</div>':'');
      el('rOut').innerHTML='<div class="out">'+
        '<div>قبل: <b>'+num(before.w)+'×'+num(before.h)+' مم</b> · '+int(before.n)+' غرزة</div>'+
        '<div>بعد: <b>'+num(after.w)+'×'+num(after.h)+' مم</b> · '+int(after.n)+' غرزة</div>'+
        '<div>النسبة المطبقة: <b>'+Math.round(k*100)+'%</b> · إجمالي التصميم: <b>'+int(r.total)+'</b> غرزة</div>'+warn+'</div>';
    };
  }

  /* ---------- ٣) الصيغ ---------- */
  function formatsTool(){
    var b=shell('الصيغ والتصدير');
    b.innerHTML='<div class="hint">نفس التصميم بأكتر من صيغة. DST و EXP بيطلعوا من المحرك مباشرة؛ PES/JEF/VP3 صيغ مغلقة ومش بنكتبها — بس بنستوردها.</div>'+
      '<button class="btn gold wide" id="fDst" type="button">نزّل DST</button>'+
      '<button class="btn wide" id="fExp" type="button">نزّل EXP</button>'+
      '<button class="btn ghost wide" id="fBoth" type="button">نزّل الاتنين في ZIP</button>'+
      '<div id="fOut"></div>';
    function blocks(){
      var t=window.TZ; if(!t)return [];
      return t.buildBlocks(t.exportObjs()).map(function(b){return {color:b.color,stitches:b.stitches};});
    }
    function name(ext){return 'design-'+new Date().toISOString().slice(0,10)+'.'+ext;}
    function dl(bytes,n){try{window.TZ.download(bytes,n);}catch(e){}}
    el('fDst').onclick=function(){var bl=blocks();if(!bl.length){toast('مفيش تصميم');return;}
      var d=Emb.toDST(bl,'DESIGN');dl(d,name('DST'));
      el('fOut').innerHTML='<div class="out">DST: <b>'+int(d.length)+'</b> بايت · '+bl.length+' بلوك</div>';};
    el('fExp').onclick=function(){var bl=blocks();if(!bl.length){toast('مفيش تصميم');return;}
      var d=Emb.toEXP(bl);dl(d,name('EXP'));
      el('fOut').innerHTML='<div class="out">EXP: <b>'+int(d.length)+'</b> بايت · '+bl.length+' بلوك</div>';};
    el('fBoth').onclick=function(){var bl=blocks();if(!bl.length){toast('مفيش تصميم');return;}
      var a=new Uint8Array(Emb.toDST(bl,'DESIGN')),c=new Uint8Array(Emb.toEXP(bl));
      var zip=(window.TZMakeZip?window.TZMakeZip([{name:'design.DST',data:a},{name:'design.EXP',data:c}]):null);
      if(!zip){toast('الضغط مش متاح — نزّلهم واحد واحد');return;}
      dl(zip,'design-dst-exp.zip');
      el('fOut').innerHTML='<div class="out">ZIP: <b>'+int(zip.length)+'</b> بايت (DST + EXP)</div>';};
  }

  /* ---------- ٤) الأبليك ---------- */
  function appliqueTool(){
    var b=shell('الأبليك');
    b.innerHTML='<div class="hint">بيطلع ٤ بلوكات بالترتيب اللي الماكينة بتحتاجه: خط تحديد (Placement) ← وقفة قص ← خط تثبيت (Tack) ← تغطية نهائية. اختار العنصر الأول من اللوحة.</div>'+
      '<div class="row"><div><label>عرض خط التثبيت (مم)</label><input id="aTack" type="number" min="1" max="4" step="0.5" value="2"></div>'+
      '<div><label>كثافة التغطية (مم)</label><input id="aDen" type="number" min="0.3" max="0.6" step="0.02" value="0.4"></div></div>'+
      '<button class="btn gold wide" id="aGo" type="button">اعمل بلوكات الأبليك</button><div id="aOut"></div>';
    el('aGo').onclick=function(){
      var t=window.TZ; if(!t)return;
      var o=t.O[t.sel];
      if(!o){toast('اختار عنصر الأول');return;}
      var pls=t.objPolys(o);
      if(!pls||!pls.length){toast('العنصر مش فيه مسارات');return;}
      var tackW=+el('aTack').value||2, den=+el('aDen').value||0.4;
      var placement=Emb.running(pls,2.5);
      var tack=Emb.buildStitches(pls,'satin',1.6,(o.angle||0),2,1,{underlay:false,satinRails:true,satinMaxW:tackW,split:true});
      var tackSt=[];tack.forEach(function(bl){tackSt=tackSt.concat(bl.stitches);});
      var cover=Emb.buildStitches(pls,o.stitch==='running'?'fill':(o.stitch||'fill'),den,(o.angle||0),o.len||3,1,{underlay:false,pull:(o.pull||0.15),satinRails:true,satinMaxW:o.satinMaxW||8,split:true});
      var coverSt=[];cover.forEach(function(bl){coverSt=coverSt.concat(bl.stitches);});
      /* ألوان مختلفة لكل مرحلة عشان ملف DST يحمل وقفتين (color stops) الماكينة تستنى فيهم
         للمشغّل يلزّق القماش ويقص — كلهم على نفس الإبرة في الشغل الحقيقي */
      var blocks=[{color:'#111111',stitches:placement},{color:'#222222',stitches:tackSt},{color:'#333333',stitches:coverSt}];
      var bytes=Emb.toDST(blocks,'APPLIQUE');
      try{window.TZ.download(bytes,'applique-'+new Date().toISOString().slice(0,10)+'.DST');}catch(e){}
      el('aOut').innerHTML='<div class="out">'+
        '<div>خط التحديد: <b>'+int(placement.length)+'</b> غرزة</div>'+
        '<div>خط التثبيت: <b>'+int(tackSt.length)+'</b> غرزة (عرض '+tackW+' مم)</div>'+
        '<div>التغطية: <b>'+int(coverSt.length)+'</b> غرزة</div>'+
        '<div>الإجمالي: <b>'+int(placement.length+tackSt.length+coverSt.length)+'</b> غرزة · ملف DST: <b>'+int(bytes.length)+'</b> بايت</div>'+
        '<div class="hint">الملف فيه وقفتين (بعد خط التحديد وبعد التثبيت) عشان تلزّق القماش وتقص — اربط الثلاث بلوكات على نفس الإبرة في الماكينة.</div></div>';
    };
  }

  window.TZW={open:function(k){
    if(k==='cost')return costTool();
    if(k==='resize')return resizeTool();
    if(k==='formats')return formatsTool();
    if(k==='applique')return appliqueTool();
  },cost:cost,design:design};
})();
