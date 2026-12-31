/* طرّز — الرسم الحر بالقلم (tools6.js v1): ترسم بإيدك على الشاشة ويطلع غرز */
(function(){
  'use strict';
  function el(i){return document.getElementById(i);}
  function T(){return window.TZ||null;}
  function toast(m){try{window.TZ&&window.TZ.toast(m);}catch(e){}}
  function int(n){return Math.round(n||0).toLocaleString('en-US');}
  function num(n){return (Math.round((n||0)*10)/10).toLocaleString('en-US',{maximumFractionDigits:1});}
  var strokes=[], drawing=null, cssDone=false;

  function css(){
    if(cssDone||el('tzT6Css'))return; cssDone=true;
    var st=document.createElement('style');st.id='tzT6Css';
    st.textContent=[
      '#tzT6{position:fixed;inset:0;z-index:90;background:rgba(6,10,18,.8);display:none;align-items:flex-end;justify-content:center}',
      '#tzT6.on{display:flex}',
      '#tzT6Card{background:#0f1a30;color:#eef3ef;width:100%;max-width:560px;max-height:93vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 14px 130px;font:14px/1.6 system-ui,"Segoe UI",Tahoma;direction:rtl}',
      '#tzT6Card h3{margin:2px 0 8px;font-size:16px;color:#e3c766}',
      '#tzT6Card .hint{font-size:12.5px;color:#b9c4cf;margin:4px 0 10px}',
      '#tzT6Card label{display:block;margin:9px 0 3px;font-size:12.5px;color:#b9c4cf}',
      '#tzT6Card input,#tzT6Card select{width:100%;box-sizing:border-box;background:#16233c;color:#eef3ef;border:1px solid #2a3a58;border-radius:10px;padding:9px 10px;font:inherit}',
      '#tzT6Card .row{display:flex;gap:8px}#tzT6Card .row>*{flex:1}',
      '#tzT6Card .btn{background:#175c54;color:#fff;border:0;border-radius:11px;padding:11px 13px;font:800 13px/1 inherit;cursor:pointer;margin-top:10px}',
      '#tzT6Card .btn.gold{background:#c9a227;color:#101820}',
      '#tzT6Card .btn.ghost{background:#22314e}',
      '#tzT6Card .btn.wide{width:100%}',
      '#tzT6Card .out{background:#16233c;border:1px solid #26375a;border-radius:12px;padding:10px;margin-top:10px;font-size:13px}',
      '#tzT6Card .ok{color:#7ee2b8}#tzT6Card .bad{color:#ffb4a2}',
      '#tzDrawWrap{position:relative;margin-top:8px;background:#fff;border:2px solid #c9a227;border-radius:12px;overflow:hidden;touch-action:none}',
      '#tzDraw{display:block;width:100%;touch-action:none;cursor:crosshair}',
      '#tzT6Close{float:left;background:#22314e;color:#dbe4ee;border:0;border-radius:10px;padding:8px 11px;font:800 13px/1 inherit;cursor:pointer}'
    ].join('');
    document.head.appendChild(st);
  }
  function open(){
    var t=T(); if(!t){toast('التطبيق لسه بيحمّل — جرّب بعد ثانية');return;}
    css();
    var w=el('tzT6');
    if(!w){w=document.createElement('div');w.id='tzT6';document.body.appendChild(w);
      w.addEventListener('click',function(e){if(e.target===w)w.classList.remove('on');});}
    var hp=t.hoop();
    var CW=Math.min(520,Math.max(260,Math.round((window.innerWidth||380)-60)));
    var CH=Math.round(CW*hp.h/hp.w);
    if(CH>Math.round(window.innerHeight*0.55)){CH=Math.round(window.innerHeight*0.55);CW=Math.round(CH*hp.w/hp.h);}
    w.innerHTML='<div id="tzT6Card"><button id="tzT6Close" type="button">إغلاق</button><h3>رسم حر بالقلم</h3>'+
      '<div class="hint">ارسم بإيدك أو بالماوس جوه الإطار — كل خط بيطلع غرز على طوله. تقدر ترسم أكتر من خط، وكل خط بلوك لوحده.</div>'+
      '<div id="tzDrawWrap" style="width:'+CW+'px;margin-inline:auto"><canvas id="tzDraw" width="'+CW+'" height="'+CH+'"></canvas></div>'+
      '<div class="row"><div><label>طول الغرزة (مم)</label><input id="tzLen" type="number" min="0.5" max="8" step="0.5" value="2.5"></div>'+
      '<div><label>سُمك القلم</label><select id="tzPen"><option value="2">رفيع</option><option value="4" selected>وسط</option><option value="7">عريض</option></select></div></div>'+
      '<div class="row"><button class="btn ghost" id="tzUndo" type="button">امسح آخر خط</button><button class="btn ghost" id="tzClear" type="button">امسح الكل</button></div>'+
      '<button class="btn gold wide" id="tzGo" type="button">حوّلها لغرز على التصميم</button>'+
      '<div id="tzOut"><div class="out">الإطار: '+Math.round(hp.w)+'×'+Math.round(hp.h)+' مم — الرسمة بتتحول بنفس المقاس.</div></div></div>';
    w.classList.add('on');
    el('tzT6Close').onclick=function(){w.classList.remove('on');};
    var cv=el('tzDraw'), ctx=cv.getContext('2d');
    function paint(){
      ctx.clearRect(0,0,cv.width,cv.height);
      ctx.strokeStyle='#111'; ctx.lineWidth=+el('tzPen').value||4; ctx.lineCap='round'; ctx.lineJoin='round';
      strokes.forEach(function(s){
        if(s.length<2)return;
        ctx.beginPath();
        s.forEach(function(p,i){ if(i===0)ctx.moveTo(p.x,p.y); else ctx.lineTo(p.x,p.y); });
        ctx.stroke();
      });
      if(drawing&&drawing.length>1){
        ctx.strokeStyle='#c9a227'; ctx.beginPath();
        drawing.forEach(function(p,i){ if(i===0)ctx.moveTo(p.x,p.y); else ctx.lineTo(p.x,p.y); });
        ctx.stroke();
      }
    }
    function pos(ev){
      var r=cv.getBoundingClientRect();
      var cx=(ev.touches?ev.touches[0].clientX:ev.clientX)-r.left;
      var cy=(ev.touches?ev.touches[0].clientY:ev.clientY)-r.top;
      return {x:cx*r.width/r.width*1, y:cy};   /* إحداثيات الكانفس بالبكسل */
    }
    function down(ev){ ev.preventDefault(); drawing=[pos(ev)]; paint(); }
    function move(ev){ if(!drawing)return; ev.preventDefault(); drawing.push(pos(ev)); paint(); }
    function up(ev){ if(!drawing)return; if(ev&&ev.preventDefault)ev.preventDefault(); if(drawing.length>1)strokes.push(drawing); drawing=null; paint(); upd(); }
    cv.addEventListener('pointerdown',down);
    cv.addEventListener('pointermove',move);
    window.addEventListener('pointerup',up);
    cv.addEventListener('pointerleave',function(){ if(drawing){ if(drawing.length>1)strokes.push(drawing); drawing=null; paint(); upd(); } });
    function upd(){
      var n=strokes.reduce(function(a,s){return a+s.length;},0);
      el('tzOut').innerHTML='<div class="out">خطوط: <b>'+strokes.length+'</b> · نقاط: <b>'+int(n)+'</b></div>';
    }
    el('tzUndo').onclick=function(){ strokes.pop(); paint(); upd(); };
    el('tzClear').onclick=function(){ strokes=[]; paint(); upd(); };
    el('tzPen').onchange=paint;
    el('tzGo').onclick=function(){
      if(!strokes.length){el('tzOut').innerHTML='<div class="out bad">ارسم خط الأول.</div>';return;}
      var t2=T(), hp2=t2.hoop();
      var sx=hp2.w/cv.width, sy=hp2.h/cv.height;
      var step=Math.max(0.5,+el('tzLen').value||2.5);
      var raw=[], total=0;
      strokes.forEach(function(s){
        var pts=s.map(function(p){return {x:p.x*sx,y:p.y*sy};});
        raw.push({x:pts[0].x,y:pts[0].y,jump:true});
        for(var i=1;i<pts.length;i++){
          var a=pts[i-1],b=pts[i];
          var d=Math.hypot(b.x-a.x,b.y-a.y);
          var n=Math.max(1,Math.round(d/step));
          for(var k=1;k<=n;k++){
            raw.push({x:a.x+(b.x-a.x)*k/n,y:a.y+(b.y-a.y)*k/n});
            total++;
          }
        }
        raw.push({x:pts[pts.length-1].x,y:pts[pts.length-1].y,jump:true});
      });
      if(!raw.length){el('tzOut').innerHTML='<div class="out bad">مفيش خطوط كفاية.</div>';return;}
      var b=[1e9,1e9,-1e9,-1e9];
      raw.forEach(function(p){if(p.x<b[0])b[0]=p.x;if(p.y<b[1])b[1]=p.y;if(p.x>b[2])b[2]=p.x;if(p.y>b[3])b[3]=p.y;});
      var wmm=Math.max(1,b[2]-b[0]), hmm=Math.max(1,b[3]-b[1]);
      t2.pushUndo();
      t2.O.push({type:'import',raw:raw,x:hp2.w/2,y:hp2.h/2,w:Math.round(wmm),h:Math.round(hmm),rot:0,color:t2.PAL[8],stitch:'import',name:'رسم حر'});
      t2.sel=t2.O.length-1;
      t2.refresh();
      el('tzOut').innerHTML='<div class="out ok">اتحوّلت لغرز: <b>'+int(total)+'</b> غرزة على '+strokes.length+' خط — المقاس '+Math.round(wmm)+'×'+Math.round(hmm)+' مم.</div>';
      toast('الرسمة اتحولت لغرز');
    };
    paint(); upd();
  }
  window.TZ6={open:open,strokes:function(){return strokes;}};
})();
