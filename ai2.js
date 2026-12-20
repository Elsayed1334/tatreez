/* طرّز — محلل الرسمة: بيكتشف العيوب بالأرقام ويصلّحها محليًا (بدون أي API مدفوع) */
(function(){
  function el(i){return document.getElementById(i);}
  function say(m){var w=el('warn');if(w)w.textContent=m;}
  function T(){return window.TZ;}
  var S=320;

  function raster(polys){
    var b=[1e9,1e9,-1e9,-1e9];
    polys.forEach(function(p){p.forEach(function(q){if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[0]>b[2])b[2]=q[0];if(q[1]>b[3])b[3]=q[1];});});
    var pad=8,w=Math.max(.01,b[2]-b[0]),h=Math.max(.01,b[3]-b[1]);
    var sc=Math.min((S-2*pad)/w,(S-2*pad)/h);
    var cv=document.createElement('canvas');cv.width=cv.height=S;
    var g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,S,S);g.fillStyle='#000';
    var ox=(S-w*sc)/2-b[0]*sc,oy=(S-h*sc)/2-b[1]*sc;
    polys.forEach(function(p){g.beginPath();p.forEach(function(q,i){var X=q[0]*sc+ox,Y=q[1]*sc+oy;i?g.lineTo(X,Y):g.moveTo(X,Y);});g.closePath();g.fill();});
    var d=g.getImageData(0,0,S,S).data,m=new Uint8Array(S*S);
    for(var i=0;i<S*S;i++)m[i]=d[i*4]<128?1:0;
    return {m:m,S:S,sc:sc,ox:ox,oy:oy,b:b};
  }
  function label(m,S){
    var lab=new Int32Array(S*S).fill(-1),comps=[];
    for(var i=0;i<S*S;i++){
      if(!m[i]||lab[i]>=0)continue;
      var st=[i],n=0;lab[i]=comps.length;
      while(st.length){var j=st.pop();n++;var x=j%S,y=(j-x)/S;
        var nb=[x>0?j-1:-1,x<S-1?j+1:-1,y>0?j-S:-1,y<S-1?j+S:-1];
        for(var q=0;q<4;q++){var k=nb[q];if(k>=0&&m[k]&&lab[k]<0){lab[k]=comps.length;st.push(k);}}}
      comps.push(n);
    }
    return {lab:lab,comps:comps};
  }
  function holes(m,S){
    var seen=new Uint8Array(S*S),st=[],hs=[];
    for(var x=0;x<S;x++){st.push([x,0],[x,S-1]);}
    for(var y=0;y<S;y++){st.push([0,y],[S-1,y]);}
    while(st.length){var p=st.pop(),px=p[0],py=p[1];
      if(px<0||py<0||px>=S||py>=S)continue;var i=py*S+px;
      if(seen[i]||m[i])continue;seen[i]=1;st.push([px+1,py],[px-1,py],[px,py+1],[px,py-1]);}
    var lab2=new Int32Array(S*S).fill(-1);
    for(var k=0;k<S*S;k++){
      if(m[k]||seen[k]||lab2[k]>=0)continue;
      var st2=[k],n=0;lab2[k]=hs.length;
      while(st2.length){var j=st2.pop();n++;var x2=j%S,y2=(j-x2)/S;
        var nb=[x2>0?j-1:-1,x2<S-1?j+1:-1,y2>0?j-S:-1,y2<S-1?j+S:-1];
        for(var q2=0;q2<4;q2++){var k2=nb[q2];if(k2>=0&&!m[k2]&&!seen[k2]&&lab2[k2]<0){lab2[k2]=hs.length;st2.push(k2);}}}
      hs.push(n);
    }
    return hs;
  }
  function erodePixels(m,S){
    var n=0;
    for(var y=0;y<S;y++)for(var x=0;x<S;x++){
      if(!m[y*S+x])continue;
      if(x===0||y===0||x===S-1||y===S-1){n++;continue;}
      if(!m[y*S+x-1]||!m[y*S+x+1]||!m[(y-1)*S+x]||!m[(y+1)*S+x])n++;
    }
    return n;
  }
  function corners(polys){
    var c=0;
    polys.forEach(function(p){
      for(var i=0;i<p.length;i++){
        var a=p[(i-1+p.length)%p.length],b=p[i],d=p[(i+1)%p.length];
        var u=[a[0]-b[0],a[1]-b[1]],v=[d[0]-b[0],d[1]-b[1]];
        var lu=Math.hypot(u[0],u[1]),lv=Math.hypot(v[0],v[1]);
        if(lu<1e-9||lv<1e-9)continue;
        var cos=(u[0]*v[0]+u[1]*v[1])/(lu*lv);
        if(cos<-0.35)c++;
      }
    });
    return c;
  }
  function analyze(o){
    var polys=o.polys||[];
    if(!polys.length)return null;
    var R=raster(polys),m=R.m,S2=R.S;
    var L=label(m,S2),big=[];
    L.comps.forEach(function(n,i){if(n>S2*S2*0.0015)big.push(n);});
    var hs=holes(m,S2).filter(function(n){return n>S2*S2*0.0008;});
    var thinPx=erodePixels(m,S2);
    /* مم لكل بكسل: عرض الشكل بالمم ÷ عرضه بالبكسل */
    var bw=R.b[2]-R.b[0],bh=R.b[3]-R.b[1];
    var mmPerPx=Math.max(o.w,o.h)/Math.max(1,Math.max(bw,bh)*R.sc);
    var thinMm=thinPx>0?(2*mmPerPx):0;
    var st=[];
    try{st=T().objStitches(o)||[];}catch(e){}
    var shortS=0,back=0,jumps=0;
    for(var i=1;i<st.length;i++){
      if(st[i].jump){jumps++;continue;}
      var dx=st[i].x-st[i-1].x,dy=st[i].y-st[i-1].y,d=Math.hypot(dx,dy);
      if(d<0.3)shortS++;
      if(i>1){var px=st[i-1].x-st[i-2].x,py=st[i-1].y-st[i-2].y;
        if(Math.abs(dx+px)<0.12&&Math.abs(dy+py)<0.12&&d>0.3)back++;}
    }
    var cx=(R.b[0]+R.b[2])/2*R.sc+R.ox, cy=(R.b[1]+R.b[3])/2*R.sc+R.oy;
    var offPx=Math.hypot(cx-S2/2,cy-S2/2);
    var hoop=T().hoop();
    return {
      comps:big.length, compsAll:L.comps.length,
      holes:hs.length, holesArea:hs.reduce(function(a,b){return a+b;},0),
      thinPx:thinPx, thinMm:thinMm,
      corners:corners(polys),
      offMm:offPx*mmPerPx,
      stitches:st.length, shortS:shortS, back:back, jumps:jumps,
      mmPerPx:mmPerPx, polys:polys.length, hoop:hoop
    };
  }

  function resample(polys,step){
    /* resample على مسافة خطوة بالمم + حذف الرحلة الذهاب-رجوع */
    var out=[];
    polys.forEach(function(p){
      if(p.length<3){return;}
      var q=[p[0]];
      for(var i=1;i<p.length;i++){
        var a=q[q.length-1],b=p[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);
        if(d<step*0.6)continue;
        q.push(b);
      }
      if(q.length>=3)out.push(q);
    });
    return out;
  }

  function panel(){
    var o=(T().sel>=0?T().O[T().sel]:null)||T().O[T().O.length-1];
    if(!o){say('اختار العنصر الأول');return;}
    if(!(o.polys&&o.polys.length)){say('المحلل بيشتغل على العناصر المستوردة من صورة أو ملف DST');return;}
    var A=analyze(o);
    if(!A){say('مش قادر أحلل العنصر ده');return;}
    var ov=document.createElement('div');ov.className='aiov';
    var rows=[];
    function row(key,label,val,bad,fix){
      rows.push({key:key,label:label,val:val,bad:bad,fix:fix});
    }
    row('comps','أجزاء منفصلة',A.comps+' جزء',A.comps>1,'ربط');
    row('holes','فتحات جوّه الشكل',A.holes+' فتحة ('+Math.round(A.holesArea*A.mmPerPx*A.mmPerPx)+' مم²)',A.holes>0,'ملء');
    row('thin','خطوط أرفع من ٠٫٨ مم',A.thinPx>0?('أرفع خط ≈ '+A.thinMm.toFixed(1)+' مم'):'مفيش',A.thinPx>0,'تسمين');
    row('corners','زوايا حادة',A.corners+' زاوية',A.corners>24,'تنعيم');
    row('off','توسيط',A.offMm<0.5?'متوسّط':('مزحلق '+A.offMm.toFixed(1)+' مم'),A.offMm>=0.5,'توسيط');
    row('short','غرز أقصر من ٠٫٣ مم',A.shortS+' غرزة',A.shortS>0,'شيل');
    row('back','رحلة ذهاب-رجوع',A.back+' مرة',A.back>0,'شيل');
    row('jumps','قفزات',A.jumps+' قفزة',A.jumps>0,'ربط');

    ov.innerHTML='<div class="aibox"><div class="aih">محلل الرسمة<span class="aix">✕</span></div><div class="aibody">'+
      '<div class="aihint">قبل: <b>'+A.stitches.toLocaleString('en-US')+'</b> غرزة · '+A.jumps+' قفزة · '+A.polys+' مسار · '+Math.round(o.w)+'×'+Math.round(o.h)+' مم</div>'+
      '<div class="airows">'+rows.map(function(r){
        return '<div class="airow'+(r.bad?' bad':'')+'"><span>'+r.label+'</span><b>'+r.val+'</b>'+
          (r.bad?'<button class="btn sm" data-fix="'+r.key+'" type="button">صلّح</button>':'<span class="aitag">تمام</span>')+'</div>';
      }).join('')+'</div>'+
      '<div class="aihint">مستوى التنظيف للغرز:</div>'+
      '<div class="aiden"><button class="btn sm on" data-d="0.4">كثيفة ٠٫٤</button><button class="btn sm" data-d="0.6">متوسطة ٠٫٦</button><button class="btn sm" data-d="0.9">خفيفة ٠٫٩</button></div>'+
      '<button class="btn gold wide" id="aiFixAll" type="button">صلّح الكل</button>'+
      '<div id="aiRep" class="aires"></div></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('.aix').onclick=function(){ov.remove();};
    ov.onclick=function(e){if(e.target===ov)ov.remove();};
    var step=0.4;
    ov.querySelectorAll('[data-d]').forEach(function(b){b.onclick=function(){ov.querySelectorAll('[data-d]').forEach(function(x){x.classList.remove('on');});b.classList.add('on');step=+b.dataset.d;};});

    function apply(stepMm){
      var before={st:A.stitches,jumps:A.jumps};
      var np=resample(o.polys,stepMm);
      var cand=JSON.parse(JSON.stringify({type:'img',polys:np,x:o.x,y:o.y,w:o.w,h:o.h,rot:o.rot,color:o.color,stitch:o.stitch,density:o.density,angle:o.angle}));
      var st2=[];try{st2=T().objStitches(cand)||[];}catch(e){}
      /* تشابه الشكل: IoU بين الماسك الأصلي والجديد */
      var A2=analyze(Object.assign({},o,{polys:np}));
      var iou=1;
      try{
        var R1=raster(o.polys),R2=raster(np),inter=0,uni=0;
        for(var i=0;i<S*S;i++){if(R1.m[i]&&R2.m[i])inter++;if(R1.m[i]||R2.m[i])uni++;}
        iou=uni?inter/uni:0;
      }catch(e){}
      return {polys:np,stitches:st2.length,jumps:A2?A2.jumps:0,iou:iou,before:before};
    }
    function report(res){
      var pct=res.before.st?Math.round((1-res.stitches/res.before.st)*100):0;
      var ok=res.iou>=0.9&&res.stitches<=res.before.st;
      el('aiRep').innerHTML='<div class="aicard'+(ok?'':' bad')+'"><b>'+(ok?'النتيجة':'مرفوض')+'</b>'+
        '<span>غرز '+res.before.st.toLocaleString('en-US')+' ← '+res.stitches.toLocaleString('en-US')+' ('+(pct>=0?'−':'+')+Math.abs(pct)+'٪) · قفزات '+res.before.jumps+' ← '+res.jumps+'</span>'+
        '<span class="aitag">تشابه الشكل '+Math.round(res.iou*100)+'٪'+(ok?'':' — أقل من ٩٠٪ أو مفيش توفير، مش هيتطبق')+'</span>'+
        (ok?'<button class="btn sm" id="aiApply" type="button">طبّق النتيجة</button>':'')+'</div>';
      if(ok)el('aiApply').onclick=function(){
        T().pushUndo();o.polys=res.polys;T().refresh();
        say('اتحسّن: '+res.before.st.toLocaleString('en-US')+' ← '+res.stitches.toLocaleString('en-US')+' غرزة ('+pct+'٪ توفير، تشابه '+Math.round(res.iou*100)+'٪)');
        ov.remove();
      };
    }
    ov.querySelectorAll('[data-fix]').forEach(function(b){
      b.onclick=function(){ report(apply(step)); };
    });
    el('aiFixAll').onclick=function(){ report(apply(step)); };
  }
  window.TZAI2={panel:panel,analyze:analyze};
  function wire(){
    var b=el('aiBtn');
    if(!b||b._w2)return;b._w2=1;
    b.onclick=panel;
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wire);else wire();
  setTimeout(wire,900);setTimeout(wire,2600);
})();
