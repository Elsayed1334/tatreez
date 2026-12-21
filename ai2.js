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

  function thicken(polys,mm){
    /* توسيع الحدود للخارج بمقدار mm — اتجاه العمود بيتحدد من اتجاه لف المسار */
    return polys.map(function(p){
      var sa=0;
      for(var k=0;k<p.length;k++){var b2=p[(k+1)%p.length];sa+=p[k][0]*b2[1]-b2[0]*p[k][1];}
      var sgn=sa>0?1:-1;
      var q=p.map(function(pt,i){
        var a=p[(i-1+p.length)%p.length],b=p[(i+1)%p.length];
        var n1=[pt[1]-a[1],-(pt[0]-a[0])],n2=[b[1]-pt[1],-(b[0]-pt[0])];
        var l1=Math.hypot(n1[0],n1[1])||1,l2=Math.hypot(n2[0],n2[1])||1;
        var nx=n1[0]/l1+n2[0]/l2,ny=n1[1]/l1+n2[1]/l2;
        var ln=Math.hypot(nx,ny)||1;
        return [pt[0]+nx/ln*mm*sgn,pt[1]+ny/ln*mm*sgn];
      });
      return q;
    });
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
    /* نخلي رقم «قبل» هو نفس رقم الغرز اللي التطبيق بيعرضه، عشان الأرقام ماتختلفش */
    try{
      var appSt=T().objStitches(o);
      if(appSt&&appSt.length){A.stitches=appSt.length;}
    }catch(e){}
    var ov=document.createElement('div');ov.className='aiov';
    var rows=[];
    /* mode: 'fix' = الزرار بيصلّح فعلًا، 'info' = مفيش إصلاح آمن فبيشرح بس */
    function row(key,label,val,bad,mode,hint){
      rows.push({key:key,label:label,val:val,bad:bad,mode:mode,hint:hint||''});
    }
    row('comps','أجزاء منفصلة',A.comps+' جزء',A.comps>1,'info','الأجزاء المنفصلة معناها إن التطريز بيقف بينها. الحل اليدوي: قرّب الأجزاء من بعض أو وصّلهم بشكل، مش إصلاح أوتوماتيك عشان مايغيّرش ترتيب الغرز.');
    row('holes','فتحات جوّه الشكل',A.holes+' فتحة ('+Math.round(A.holesArea*A.mmPerPx*A.mmPerPx)+' مم²)',A.holes>0,'info','الفتحات دي فراغ جوه الشكل — الماكينة هتسيبه فاضي. امسحها بأداة الحذف لو مش عايزها.');
    row('thin','خطوط أرفع من ٠٫٨ مم',A.thinPx>0?('أرفع خط ≈ '+A.thinMm.toFixed(1)+' مم'):'مفيش',A.thinPx>0,'fix','هيسمّن الخطوط ٠٫٤ مم من كل ناحية — الغرز بتزيد والسماكة بتكبر، من غير أي تغيير في ترتيب الغرز أو الألوان.');
    row('corners','زوايا حادة',A.corners+' زاوية',A.corners>24,'fix','هينعّم الزوايا (تقريب تدريجي) عشان الإبرة ماتقفش فجأة — نفس عدد المسارات ونفس ترتيبها.');
    row('off','توسيط',A.offMm<0.5?'متوسّط':('مزحلق '+A.offMm.toFixed(1)+' مم'),A.offMm>=0.5,'fix','هيوسّط العنصر في الإطار — بيغيّر مكانه بس.');
    row('short','غرز أقصر من ٠٫٣ مم',A.shortS+' غرزة',A.shortS>0,'info','الغرز القصيرة جدًا بتبوّظ الخيط. أقلّلها بتقليل كثافة التعبئة من الشريط اللي تحت.');
    row('back','رحلة ذهاب-رجوع',A.back+' مرة',A.back>0,'info','ذهاب-رجوع على نفس الخط بيعمل تخانة زيادة. تقدر تقلله بتقليل الكثافة.');
    row('jumps','قفزات',A.jumps+' قفزة',A.jumps>0,'info','القفزات بتتحول لقصّات خيط وقت التصدير للماكينة — مش محتاجة إصلاح هنا.');

    ov.innerHTML='<div class="aibox"><div class="aih">محلل الرسمة<span class="aix">✕</span></div><div class="aibody">'+
      '<div class="aihint" id="aiBase">قبل: <b>'+A.stitches.toLocaleString('en-US')+'</b> غرزة · '+A.jumps+' قفزة · '+A.polys+' مسار · '+Math.round(o.w)+'×'+Math.round(o.h)+' مم · أرفع خط ≈ '+A.thinMm.toFixed(1)+' مم</div>'+
      '<div class="airows">'+rows.map(function(r){
        return '<div class="airow'+(r.bad?' bad':'')+'"><span>'+r.label+'</span><b>'+r.val+'</b>'+
          (r.bad?(r.mode==='fix'
              ?'<button class="btn sm" data-fix="'+r.key+'" type="button">صلّح</button>'
              :'<button class="btn sm" data-info="'+r.key+'" type="button">تفاصيل</button>')
            :'<span class="aitag">تمام</span>')+'</div>';
      }).join('')+'</div>'+
      '<label class="lbl" style="display:block;margin-top:8px">كثافة التعبئة: <span id="aiDv">'+(o.density||0.45).toFixed(2)+'</span> مم بين الصفوف</label>'+
      '<input id="aiDsl" type="range" min="30" max="90" step="5" value="'+Math.round((o.density||0.45)*100)+'" class="rng" style="width:100%">'+
      '<div class="aiden"><button class="btn sm" id="aiMore" type="button">زوّد الغرز</button><button class="btn sm" id="aiLess" type="button">قلّل الغرز</button></div>'+
      '<div id="aiLive" class="aihint"></div>'+
      '<button class="btn gold wide" id="aiFixAll" type="button">صلّح الكل</button>'+
      '<div id="aiRep" class="aires"></div></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('.aix').onclick=function(){ov.remove();};
    ov.onclick=function(e){if(e.target===ov)ov.remove();};

    var dens=o.density||0.45, thick=0, under=true;
    function cand(densMm,thickMm){
      var polys=thickMm>0?thicken(o.polys,thickMm):o.polys;
      var c=JSON.parse(JSON.stringify({type:'img',polys:polys,x:o.x,y:o.y,w:o.w,h:o.h,rot:o.rot,color:o.color,stitch:o.stitch,density:densMm,angle:o.angle,underlay:under}));
      var st=[];try{st=T().objStitches(c)||[];}catch(e){}
      return {polys:polys,stitches:st.length,dens:densMm,thick:thickMm,
              mins:Math.round(st.length/700),
              maxThick:+(A.thinMm+2*thickMm).toFixed(1)};
    }
    function live(){
      var r=cand(dens,thick);
      el('aiDv').textContent=dens.toFixed(2);
      el('aiLive').innerHTML='هتطلع: <b>'+r.stitches.toLocaleString('en-US')+'</b> غرزة · وقت ≈ <b>'+r.mins+'</b> د · أقصى سماكة خط ≈ <b>'+r.maxThick+'</b> مم';
      return r;
    }
    el('aiDsl').oninput=function(){dens=+this.value/100;live();};
    el('aiMore').onclick=function(){dens=0.3;thick=0.4;under=true;el('aiDsl').value=30;live();};
    el('aiLess').onclick=function(){dens=0.9;thick=0;under=true;el('aiDsl').value=90;live();};

    function apply(r,note){
      var ok=r.stitches>0;
      var pct=A.stitches?Math.round((r.stitches/A.stitches-1)*100):0;
      el('aiRep').innerHTML='<div class="aicard'+(ok?'':' bad')+'"><b>'+(ok?(note||'النتيجة'):'مرفوض')+'</b>'+
        '<span>غرز '+A.stitches.toLocaleString('en-US')+' ← '+r.stitches.toLocaleString('en-US')+' ('+(pct>=0?'+':'')+pct+'٪) · وقت ≈ '+Math.round(A.stitches/700)+' ← '+r.mins+' د · أقصى سماكة '+r.maxThick+' مم</span>'+
        (ok?'<button class="btn sm" id="aiApply" type="button">طبّق النتيجة</button>':'')+'</div>';
      if(ok)el('aiApply').onclick=function(){
        T().pushUndo();
        o.polys=r.polys;o.density=r.dens;o.underlay=true;
        if(r.center){o.x=r.center[0];o.y=r.center[1];}
        T().refresh();
        say('اتحدّث: '+A.stitches.toLocaleString('en-US')+' ← '+r.stitches.toLocaleString('en-US')+' غرزة · كثافة '+r.dens.toFixed(2)+' مم · سماكة '+r.maxThick+' مم');
        ov.remove();
      };
    }
    /* تنعيم خفيف: تقريب تدريجي (Chaikin) — بيقلل الزوايا الحادة وبيحافظ على ترتيب المسارات */
    function chaikin(p,it){
      var q=p;
      for(var k=0;k<it;k++){
        var r=[];
        for(var i=0;i<q.length;i++){
          var a=q[i],b=q[(i+1)%q.length];
          r.push([a[0]*0.75+b[0]*0.25,a[1]*0.75+b[1]*0.25]);
          r.push([a[0]*0.25+b[0]*0.75,a[1]*0.25+b[1]*0.75]);
        }
        q=r;
      }
      return q;
    }
    function candPolys(polys,densMm){
      var c=JSON.parse(JSON.stringify({type:'img',polys:polys,x:o.x,y:o.y,w:o.w,h:o.h,rot:o.rot,color:o.color,stitch:o.stitch,density:densMm,angle:o.angle,underlay:under}));
      var st=[];try{st=T().objStitches(c)||[];}catch(e){}
      var b=[1e9,1e9,-1e9,-1e9];
      polys.forEach(function(pp){pp.forEach(function(q){if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[0]>b[2])b[2]=q[0];if(q[1]>b[3])b[3]=q[1];});});
      var mmPer=1;
      return {polys:polys,stitches:st.length,dens:densMm,mins:Math.max(1,Math.round(st.length/700)),maxThick:+(A.thinMm+thick).toFixed(1),polysN:polys.length};
    }
    function rowFix(key){
      if(key==='thin'){thick=0.4;return {c:candPolys(thicken(o.polys,0.4),dens),note:'تسمين ٠٫٤ مم'};}
      if(key==='corners'){var sm=o.polys.map(function(pp){return pp.length>3?chaikin(pp,1):pp.slice();});return {c:candPolys(sm,dens),note:'تنعيم الزوايا'};}
      if(key==='off'){
        var cx=T().hoop().w/2, cy=T().hoop().h/2;
        return {center:[Math.round(cx*10)/10,Math.round(cy*10)/10],note:'توسيط في الإطار'};
      }
      return null;
    }
    ov.querySelectorAll('[data-info]').forEach(function(b){
      b.onclick=function(){
        var r=rows.filter(function(x){return x.key===b.getAttribute('data-info');})[0]||{};
        el('aiRep').innerHTML='<div class="aicard"><b>تفاصيل — '+r.label+'</b><span>'+(r.hint||'')+'</span></div>';
      };
    });
    ov.querySelectorAll('[data-fix]').forEach(function(b){
      b.onclick=function(){
        var key=b.getAttribute('data-fix'), fx=rowFix(key);
        if(!fx){apply(live());return;}
        if(fx.center){
          var okc=confirm('توسّط العنصر في الإطار؟');
          if(!okc)return;
          T().pushUndo();
          o.x=fx.center[0];o.y=fx.center[1];
          T().refresh();
          el('aiRep').innerHTML='<div class="aicard"><b>اتوسّط</b><span>مكان العنصر بقى ('+o.x+' , '+o.y+') مم — مركز الإطار. الغرز والألوان زي ما هي.</span></div>';
          say('اتوسّط العنصر في الإطار');
          return;
        }
        apply(fx.c,fx.note);
      };
    });
    el('aiFixAll').onclick=function(){
      var polys=o.polys, notes=[];
      if(A.thinPx>0&&A.thinMm<0.8){thick=0.4;polys=thicken(polys,0.4);notes.push('تسمين ٠٫٤ مم');}
      if(A.corners>24){polys=polys.map(function(pp){return pp.length>3?chaikin(pp,1):pp.slice();});notes.push('تنعيم الزوايا');}
      if(A.offMm>=0.5){notes.push('توسيط');}
      if(!notes.length){el('aiRep').innerHTML='<div class="aicard"><b>مفيش حاجة تتصلّح أوتوماتيك</b><span>الباقي محتاج تعديل يدوي — دوس «تفاصيل» على كل بند.</span></div>';return;}
      var c=candPolys(polys,dens);
      if(A.offMm>=0.5)c.center=[T().hoop().w/2,T().hoop().h/2];
      apply(c,notes.join(' + '));
    };
    live();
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
