/* طرّز — أدوات الجودة (tools3.js v1): تقليل الألوان · إصلاح الملف · مونوجرام · الباترن والتكرار */
(function(){
  'use strict';
  function el(i){return document.getElementById(i);}
  function T(){return window.TZ||null;}
  function toast(m){try{window.TZ&&window.TZ.toast(m);}catch(e){}}
  function int(n){return Math.round(n).toLocaleString('en-US');}
  function num(n,d){return (Math.round(n*(d||10))/(d||10)).toLocaleString('en-US',{maximumFractionDigits:2});}
  function hex2rgb(h){h=(h||'#000000').replace('#','');if(h.length===3)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
    return [parseInt(h.slice(0,2),16)||0,parseInt(h.slice(2,4),16)||0,parseInt(h.slice(4,6),16)||0];}
  function cdist(a,b){var A=hex2rgb(a),B=hex2rgb(b),dr=A[0]-B[0],dg=A[1]-B[1],db=A[2]-B[2];
    return Math.sqrt(0.3*dr*dr+0.59*dg*dg+0.11*db*db);}
  function cname(hex){return (hex||'').toUpperCase();}
  function sw(h){return '<span style="display:inline-block;width:14px;height:14px;border-radius:4px;border:1px solid #33445f;background:'+h+';vertical-align:-2px"></span>';}
  function chip(h,n){return '<span dir="ltr" style="display:inline-flex;gap:5px;align-items:center;white-space:nowrap">'+sw(h)+'<span style="font-size:11.5px;opacity:.9">'+cname(h)+(n!=null?' ('+int(n)+')':'')+'</span></span>';}
  function isFrame(o){return !!(o&&o.role==='frame');}
  function clean(o){var c=JSON.parse(JSON.stringify(o));['_rb','_p2','_sbc','_clusters','_sw','_comp'].forEach(function(k){delete c[k];});return c;}

  /* ===== نافذة موحّدة ===== */
  function css(){
    if(el('tzT3Css'))return;
    var s=document.createElement('style');s.id='tzT3Css';
    s.textContent=[
      '#tzT3{position:fixed;inset:0;z-index:87;background:rgba(6,10,18,.76);display:none;align-items:flex-end;justify-content:center}',
      '#tzT3.on{display:flex}',
      '#tzT3Card{background:#0f1a30;color:#eef3ef;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 14px 130px;font:14px/1.6 system-ui,"Segoe UI",Tahoma;direction:rtl}',
      '#tzT3Card h3{margin:2px 0 8px;font-size:16px;color:#e3c766}',
      '#tzT3Card .hint{font-size:12.5px;color:#b9c4cf;margin:4px 0 10px}',
      '#tzT3Card label{display:block;margin:9px 0 3px;font-size:12.5px;color:#b9c4cf}',
      '#tzT3Card input,#tzT3Card select{width:100%;box-sizing:border-box;background:#16233c;color:#eef3ef;border:1px solid #2a3a58;border-radius:10px;padding:9px 10px;font:inherit}',
      '#tzT3Card .row{display:flex;gap:8px}#tzT3Card .row>*{flex:1}',
      '#tzT3Card .btn{background:#175c54;color:#fff;border:0;border-radius:11px;padding:11px 13px;font:800 13px/1 inherit;cursor:pointer;margin-top:10px}',
      '#tzT3Card .btn.gold{background:#c9a227;color:#101820}',
      '#tzT3Card .btn.ghost{background:#22314e}',
      '#tzT3Card .btn.wide{width:100%}',
      '#tzT3Card .out{background:#16233c;border:1px solid #26375a;border-radius:12px;padding:10px;margin-top:10px;font-size:13px}',
      '#tzT3Card .out b{color:#e3c766}',
      '#tzT3Card table{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:8px}',
      '#tzT3Card th,#tzT3Card td{border-bottom:1px solid #22314e;padding:5px 4px;text-align:right}',
      '#tzT3Card th{color:#9fb2c9;font-weight:600}',
      '#tzT3Close{float:left;background:#22314e;color:#dbe4ee;border:0;border-radius:10px;padding:8px 11px;font:800 13px/1 inherit;cursor:pointer}',
      '#tzT3Card .ok{color:#7ee2b8}#tzT3Card .bad{color:#ffb4a2}',
      '#tzT3Card .pick{display:flex;gap:8px;align-items:center;margin:6px 0;font-size:13px}',
      '#tzT3Card .pick input{width:auto;flex:0 0 auto}'
    ].join('');
    document.head.appendChild(s);
  }
  function shell(title){
    css();
    var w=el('tzT3');
    if(!w){w=document.createElement('div');w.id='tzT3';document.body.appendChild(w);
      w.addEventListener('click',function(e){if(e.target===w)w.classList.remove('on');});}
    w.innerHTML='<div id="tzT3Card"><button id="tzT3Close" type="button">إغلاق</button><h3>'+title+'</h3><div id="tzT3Body"></div></div>';
    w.classList.add('on');
    el('tzT3Close').onclick=function(){w.classList.remove('on');};
    return el('tzT3Body');
  }
  function close(){var w=el('tzT3');if(w)w.classList.remove('on');}

  /* ================= ١) تقليل الألوان ================= */
  function colorMap(){
    var t=T();if(!t)return {};
    var list=(t.exportObjs?t.exportObjs():t.O)||[],m={};
    list.forEach(function(o){var c=(o.color||'#000000').toLowerCase();m[c]=(m[c]||0)+1;});
    return m;
  }
  function reducePlan(map,target){
    var list=Object.keys(map).map(function(h){return {h:h,n:map[h]};});
    var merges=[];
    while(list.length>target&&list.length>1){
      var bi=0,bj=1,bd=1e18;
      for(var i=0;i<list.length;i++)for(var j=i+1;j<list.length;j++){
        var d=cdist(list[i].h,list[j].h);
        if(d<bd){bd=d;bi=i;bj=j;}
      }
      var keep=(list[bi].n>=list[bj].n)?bi:bj, drop=(keep===bi)?bj:bi;
      merges.push({from:list[drop].h,to:list[keep].h,d:bd,n:list[drop].n});
      list[keep].n+=list[drop].n;
      list.splice(drop,1);
    }
    return {kept:list,merges:merges};
  }
  function colorTool(){
    var t=T();if(!t){toast('التطبيق لسه بيحمّل — جرّب تاني بعد ثانية');return;}
    var map=colorMap(),cur=Object.keys(map).length;
    var b=shell('تقليل الألوان — عدد الإبر');
    var target=Math.min(cur,8);
    b.innerHTML='<div class="hint">الماكينة ١٥ إبرة — لو التصميم فيه ألوان أكتر من كده، أو ألوان قريبة من بعض، الأداة بتدمج الأقرب لبعض وتقولك إيه اللي اتغيّر قبل ما تطبّق.</div>'+
      '<div class="out" id="cNow"></div>'+
      '<div class="row"><div><label>خلّي الألوان</label><input id="cTarget" type="number" min="1" max="15" step="1" value="'+target+'"></div>'+
      '<div><label>&nbsp;</label><button class="btn ghost wide" id="cCalc" type="button">احسب الدمج</button></div></div>'+
      '<div id="cPlan"></div><div id="cOut"></div>';
    function nowLine(){
      var m=colorMap(),ks=Object.keys(m);
      el('cNow').innerHTML='<div>ألوان التصميم دلوقتي: <b>'+ks.length+'</b>'+(ks.length>15?' <span class="bad">(أكتر من ١٥ إبرة)</span>':'')+'</div>'+
        '<div style="margin-top:6px">'+ks.map(function(h){return chip(h);}).join(' &nbsp; ')+'</div>';
    }
    nowLine();
    el('cCalc').onclick=function(){
      var m=colorMap(),n=+el('cTarget').value||0;
      if(n<1||n>=Object.keys(m).length){el('cPlan').innerHTML='<div class="out">مفيش دمج مطلوب — الألوان '+Object.keys(m).length+'.</div>';el('cOut').innerHTML='';return;}
      var plan=reducePlan(m,n);
      var rows=plan.merges.map(function(x){return '<tr><td>'+chip(x.from)+'</td><td>'+chip(x.to)+'</td><td>'+int(x.n)+'</td></tr>';}).join('');
      el('cPlan').innerHTML='<div class="out"><div>هيتبقى <b>'+plan.kept.length+'</b> لون:</div>'+
        '<div style="margin:6px 0">'+plan.kept.map(function(k){return chip(k.h,k.n);}).join(' &nbsp; ')+'</div>'+
        (rows?'<table><tr><th>اللون الحالي</th><th>يتحوّل لـ</th><th>عناصر</th></tr>'+rows+'</table>':'')+
        '<button class="btn gold wide" id="cApply" type="button">طبّق التقليل</button>'+
        '<div class="hint">بعد التطبيق رتّب الألوان من لوحة «الألوان» في القايمة الجانبية — الترتيب هو اللي بيحدد القصّات في الملف.</div></div>';
      el('cApply').onclick=function(){
        var t2=T(),O=t2.O,mapAll={};
        plan.merges.forEach(function(x){mapAll[x.from]=x.to;});
        function resolve(h){var g=0;while(mapAll[h]&&g<40){h=mapAll[h];g++;}return h;}
        t2.pushUndo();
        var changed=0;
        O.forEach(function(o){
          var c=(o.color||'#000000').toLowerCase(),r=resolve(c);
          if(r!==c){o.color=r;o._p2=null;changed++;}
        });
        try{
          var co=JSON.parse(localStorage.getItem('tz_color_order')||'[]')||[];
          var kept=plan.kept.map(function(k){return k.h;});
          co=co.map(function(h){return resolve(String(h).toLowerCase());}).filter(function(h,i,a){return a.indexOf(h)===i&&kept.indexOf(h)>=0;});
          kept.forEach(function(h){if(co.indexOf(h)<0)co.push(h);});
          t2.corderSet(co);
        }catch(e){}
        t2.refresh();
        el('cOut').innerHTML='<div class="out"><div class="ok">اتطبّق — <b>'+int(changed)+'</b> عنصر اتغيّر لونه، والألوان بقت <b>'+Object.keys(colorMap()).length+'</b>.</div>'+
          '<div class="hint">لو التصميم فيه ألوان لسه كتير، زوّد التثبيت (underlay) قبل التصدير عشان التغطية تبقى أنضف.</div></div>';
        nowLine();
        toast('تقليل الألوان اتطبّق — '+changed+' عنصر');
      };
    };
  }

  /* ================= ٢) إصلاح الملف ================= */
  function rawObjs(){
    var t=T();if(!t)return [];
    var out=[];
    (t.O||[]).forEach(function(o,i){if(o&&o.raw&&o.raw.length)out.push({o:o,i:i});});
    return out;
  }
  function scanRaw(raw,opt){
    var res={dup:0,short:0,jump:0,long:0,kept:0};
    var last=null;
    for(var i=0;i<raw.length;i++){
      var p=raw[i];
      if(!last){last=p;res.kept++;continue;}
      var d=Math.sqrt((p.x-last.x)*(p.x-last.x)+(p.y-last.y)*(p.y-last.y));
      var pj=!!p.jump,lj=!!last.jump;
      if(pj&&lj&&d<opt.jump){res.jump++;continue;}
      if(!pj&&!lj&&d<opt.dup){res.dup++;continue;}
      if(!pj&&!lj&&d<opt.short){res.short++;continue;}
      if(!pj&&!lj&&d>opt.longMax)res.long++;
      last=p;res.kept++;
    }
    return res;
  }
  function cleanRaw(raw,opt){
    var out=[],last=null;
    for(var i=0;i<raw.length;i++){
      var p=raw[i];
      if(!last){out.push({x:p.x,y:p.y,jump:!!p.jump});last=out[out.length-1];continue;}
      var d=Math.sqrt((p.x-last.x)*(p.x-last.x)+(p.y-last.y)*(p.y-last.y));
      var pj=!!p.jump,lj=!!last.jump;
      if(pj&&lj&&d<opt.jump)continue;
      if(!pj&&!lj&&d<opt.dup)continue;
      if(!pj&&!lj&&d<opt.short)continue;
      var q={x:p.x,y:p.y,jump:pj};
      out.push(q);last=q;
    }
    return out;
  }
  function repairTool(){
    var t=T();if(!t){toast('التطبيق لسه بيحمّل — جرّب تاني بعد ثانية');return;}
    var items=rawObjs();
    var b=shell('إصلاح الملف — تنظيف الغرز');
    if(!items.length){
      b.innerHTML='<div class="hint">مفيش ملف مستورد على اللوحة. الأداة دي بتصلّح الملفات الجاهزة (DST/PES) اللي جاية من مصادر تانية — استورد الملف الأول من «استيراد ملف DST/PES».</div>'+
        '<div class="out">الأشكال والنصوص اللي بتتولد جوه طرّز بتطلع نظيفة أصلًا: كل حرف بلوك لوحده، وفيه قص وتثبيت.</div>';
      return;
    }
    var opt={dup:0.15,short:0.40,jump:0.60,longMax:12.7};
    b.innerHTML='<div class="hint">بيشيل الغرز المكررة والقصيرة جدًا (اللي بتعمل ثقوب في القماش وتقطيع للخيط) والقفزات الصغيرة، ويقولك الغرز الطويلة اللي ممكن تتقص.</div>'+
      '<div class="row"><div><label>غرزة مكررة أقل من (مم)</label><input id="rDup" type="number" min="0" max="1" step="0.05" value="'+opt.dup+'"></div>'+
      '<div><label>غرزة قصيرة أقل من (مم)</label><input id="rShort" type="number" min="0" max="1.5" step="0.05" value="'+opt.short+'"></div></div>'+
      '<div class="row"><div><label>قفزة أقل من (مم)</label><input id="rJump" type="number" min="0" max="3" step="0.1" value="'+opt.jump+'"></div>'+
      '<div><label>أقصى غرزة مسموحة (مم)</label><input id="rLong" type="number" min="5" max="20" step="0.1" value="'+opt.longMax+'"></div></div>'+
      '<div id="rTable"></div><button class="btn gold wide" id="rGo" type="button">نظّف الغرز</button><div id="rOut"></div>';
    function readOpt(){
      opt.dup=+el('rDup').value||0;opt.short=+el('rShort').value||0;opt.jump=+el('rJump').value||0;opt.longMax=+el('rLong').value||12.7;
    }
    function table(){
      readOpt();
      var rows=items.map(function(it,k){
        var s=scanRaw(it.o.raw,opt);
        var mmw=Math.round(it.o.w||0),mmh=Math.round(it.o.h||0);
        return '<tr><td>ملف '+(k+1)+'<div style="font-size:11px;opacity:.7">'+mmw+'×'+mmh+' مم</div></td><td>'+int(it.o.raw.length)+'</td>'+
          '<td>'+int(s.dup)+'</td><td>'+int(s.short)+'</td><td>'+int(s.jump)+'</td>'+
          '<td class="'+(s.long?'bad':'ok')+'">'+int(s.long)+'</td><td>'+int(s.kept)+'</td></tr>';
      }).join('');
      el('rTable').innerHTML='<table><tr><th>العنصر</th><th>غرز</th><th>مكررة</th><th>قصيرة</th><th>قفزات</th><th>طويلة</th><th>هيفضل</th></tr>'+rows+'</table>';
    }
    table();
    ['rDup','rShort','rJump','rLong'].forEach(function(id){el(id).oninput=table;});
    el('rGo').onclick=function(){
      readOpt();
      var t2=T(),totBefore=0,totAfter=0,removed=0;
      t2.pushUndo();
      items.forEach(function(it){
        var before=it.o.raw.length;
        var out=cleanRaw(it.o.raw,opt);
        if(out.length<2)return;
        it.o.raw=out;
        it.o._rb=null;it.o._p2=null;it.o._sbc=null;
        totBefore+=before;totAfter+=out.length;removed+=(before-out.length);
      });
      t2.refresh();
      table();
      el('rOut').innerHTML='<div class="out"><div class="ok">التنظيف خلص — اتشال <b>'+int(removed)+'</b> غرزة من <b>'+int(totBefore)+'</b> (الباقي '+int(totAfter)+').</div>'+
        '<div class="hint">الملف بقى أنضف على القماش. صدّر DST وجرّب على قطعة قماش قبل الشغل الحقيقي — والتغيير ده بيترجع بـ«تراجع».</div></div>';
      toast('تنظيف الغرز: اتشال '+removed+' غرزة');
    };
  }

  /* ================= ٣) مونوجرام ================= */
  var MONO_FONTS=[['','افتراضي'],['أميري','أميري'],['القاهرة','القاهرة'],['المسيري','المسيري'],['ركّاز (ديواني عريض)','ركّاز'],['عارف رقعة','عارف رقعة'],['مدى','مدى'],['كوفي','كوفي'],['جينز','جينز']];
  var MONO_FRAMES=[['','بدون إطار'],['frameCircle','إطار دائري'],['frameOval','إطار بيضاوي'],['frameDiamond','إطار معيّن'],['frameScallop','إطار مزخرف'],['diamond','معيّن مليان']];
  function monoTool(){
    var t=T();if(!t){toast('التطبيق لسه بيحمّل — جرّب تاني بعد ثانية');return;}
    var b=shell('مونوجرام — إطار + حروف');
    b.innerHTML='<div class="hint">حرفين أو تلاتة في إطار — للفوط والهدايا والكابات. الحروف بتتطرّز ساتان والإطار اختياري (مش داخل التصدير لو شيلت علامة «الإطار مع التصدير»).</div>'+
      '<div class="row"><div><label>الحروف</label><input id="mLet" type="text" value="س م" maxlength="6"></div>'+
      '<div><label>المقاس (مم)</label><input id="mSize" type="number" min="20" max="300" step="5" value="80"></div></div>'+
      '<div class="row"><div><label>الخط</label><select id="mFont">'+MONO_FONTS.map(function(f){return '<option value="'+f[0]+'">'+f[1]+'</option>';}).join('')+'</select></div>'+
      '<div><label>الإطار</label><select id="mFrame">'+MONO_FRAMES.map(function(f){return '<option value="'+f[0]+'">'+f[1]+'</option>';}).join('')+'</select></div></div>'+
      '<div class="row"><div><label>لون الحروف</label><input id="mC1" type="color" value="#111111"></div>'+
      '<div><label>لون الإطار</label><input id="mC2" type="color" value="#c9a227"></div></div>'+
      '<label class="pick"><input id="mCenter" type="checkbox" checked> وسّطه في وسط الإطار</label>'+
      '<button class="btn gold wide" id="mGo" type="button">حط المونوجرام في التصميم</button><div id="mOut"></div>';
    el('mGo').onclick=function(){
      var t2=T(),let_=(el('mLet').value||'').trim();
      if(!let_){el('mOut').innerHTML='<div class="out bad">اكتب الحروف الأول.</div>';return;}
      var side=Math.max(20,+el('mSize').value||80);
      var fr=el('mFrame').value,fn=el('mFont').value,c1=el('mC1').value,c2=el('mC2').value;
      var h=t2.hoop(),cx=h.w/2,cy=h.h/2;
      var made=[];
      if(fr){
        made.push({type:'shape',gen:fr,x:cx,y:cy,w:Math.round(side),h:Math.round(side),rot:0,color:c2,
          stitch:(fr==='diamond'?'fill':'running'),density:(fr==='diamond'?0.45:0.6),angle:0,role:'frame'});
      }
      var txt={type:'text',text:let_,x:cx,y:cy,w:Math.round(side*(fr?0.62:0.9)),h:Math.round(side*(fr?0.34:0.5)),
        rot:0,color:c1,stitch:'satin',density:0.35,angle:0};
      if(fn)txt.font=fn;
      made.push(txt);
      if(!el('mCenter').checked){made.forEach(function(o){o.y=Math.max(10,h.h-o.h/2-10);});}
      t2.pushUndo();
      made.forEach(function(o){t2.O.push(o);});
      t2.sel=t2.O.length-1;
      t2.refresh();
      el('mOut').innerHTML='<div class="out"><div class="ok">اتحط في التصميم: <b>'+let_+'</b>'+(fr?' + إطار':'')+' — مقاس '+side+' مم.</div>'+
        '<div class="hint">لو الحروف عايزة تبقى أكبر أو أصغر، اسحب مقابض التحديد — الغرز بتتعاد لوحدها.</div></div>';
      toast('المونوجرام اتحط في التصميم');
    };
  }

  /* ================= ٤) الباترن والتكرار ================= */
  function patTool(){
    var t=T();if(!t){toast('التطبيق لسه بيحمّل — جرّب تاني بعد ثانية');return;}
    var b=shell('الباترن والتكرار');
    b.innerHTML='<div class="hint">كرّر العنصر المحدد صف أو عمود أو شبكة — شريط زخرفة على طول القماش، أو حدود (borders) جاهزة.</div>'+
      '<div class="row"><div><label>النمط</label><select id="pMode"><option value="row">صف أفقي</option><option value="col">عمود رأسي</option><option value="grid">شبكة</option></select></div>'+
      '<div><label>العدد</label><input id="pCount" type="number" min="2" max="60" step="1" value="5"></div></div>'+
      '<div class="row"><div><label>المسافة بين النسخ (مم)</label><input id="pGap" type="number" min="0" max="100" step="1" value="6"></div>'+
      '<div><label>الصفوف (للشبكة)</label><input id="pRows" type="number" min="1" max="20" step="1" value="2"></div></div>'+
      '<label class="pick"><input id="pFill" type="checkbox"> املأ عرض الإطار بالكامل (صف)</label>'+
      '<label class="pick"><input id="pCenter" type="checkbox" checked> وسّط النمط في الإطار</label>'+
      '<label>النسخ من</label><select id="pScope"><option value="sel">العنصر المحدد</option><option value="all">كل العناصر (بدون الإطار)</option></select>'+
      '<button class="btn gold wide" id="pGo" type="button">كرّر</button><div id="pOut"></div>';
    el('pGo').onclick=function(){
      var t2=T(),O=t2.O;
      var scope=el('pScope').value,mode=el('pMode').value;
      var srcs=[];
      if(scope==='sel'){
        if(t2.sel<0||t2.sel>=O.length){el('pOut').innerHTML='<div class="out bad">اختار عنصر من اللوحة الأول (دوس عليه).</div>';return;}
        srcs=[O[t2.sel]];
      }else{
        srcs=O.filter(function(o){return !isFrame(o);});
      }
      if(!srcs.length){el('pOut').innerHTML='<div class="out bad">مفيش عناصر تتكرر.</div>';return;}
      var gap=Math.max(0,+el('pGap').value||0);
      var count=Math.max(2,Math.min(60,+el('pCount').value||2));
      var rows=Math.max(1,Math.min(20,+el('pRows').value||1));
      var hoop=t2.hoop();
      /* أعرض عنصر */
      var bw=0,bh=0;
      srcs.forEach(function(o){bw=Math.max(bw,o.w||0);bh=Math.max(bh,o.h||0);});
      var cols=count;
      if(mode==='row'&&el('pFill').checked){
        cols=Math.max(1,Math.floor((hoop.w+gap)/(bw+gap)));
        count=Math.max(2,cols);
      }
      if(mode==='col'){cols=1;rows=count;}
      if(mode==='grid'){rows=Math.max(1,rows);}
      if(mode==='row'){rows=1;}
      var totalW=cols*bw+(cols-1)*gap, totalH=rows*bh+(rows-1)*gap;
      if(totalW>hoop.w+0.5||totalH>hoop.h+0.5){
        el('pOut').innerHTML='<div class="out bad">النمط أكبر من الإطار: '+Math.round(totalW)+'×'+Math.round(totalH)+' مم والإطار '+Math.round(hoop.w)+'×'+Math.round(hoop.h)+' مم. قلّل العدد أو المسافة.</div>';
        return;
      }
      t2.pushUndo();
      var made=0,stepX=bw+gap,stepY=bh+gap;
      var ox=(el('pCenter').checked?-(totalW-bw)/2:0), oy=(el('pCenter').checked?-(totalH-bh)/2:0);
      srcs.forEach(function(src){
        for(var r=0;r<rows;r++)for(var c=0;c<cols;c++){
          if(r===0&&c===0)continue;
          var cl=clean(src);
          cl.x=(src.x||0)+c*stepX+ox;
          cl.y=(src.y||0)+r*stepY+oy;
          O.push(cl);made++;
        }
        if(ox||oy){src.x=(src.x||0)+ox;src.y=(src.y||0)+oy;}
      });
      t2.refresh();
      el('pOut').innerHTML='<div class="out"><div class="ok">اتعمل <b>'+int(made)+'</b> نسخة — إجمالي النمط '+Math.round(totalW)+'×'+Math.round(totalH)+' مم.</div>'+
        '<div class="hint">كل نسخة عنصر مستقل: تقدر تحذفها أو تغيّر لونها لوحدها. «تراجع» بيرجّع كله مرة واحدة.</div></div>';
      toast('الباترن: '+made+' نسخة');
    };
  }

  window.TZ3={open:function(k){
    if(k==='colors')return colorTool();
    if(k==='repair')return repairTool();
    if(k==='mono')return monoTool();
    if(k==='pattern')return patTool();
  },colors:colorMap,reducePlan:reducePlan,scanRaw:scanRaw,cleanRaw:cleanRaw,close:close};
})();
