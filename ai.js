/* طرّز — تحسين الشكل بAI (كله في المتصفح، بدون شبكة وبدون أي مفتاح/تكلفة) */
(function(){
  function el(i){return document.getElementById(i);}
  function say(m){var w=el('warn');if(w)w.textContent=m;}
  function T(){return window.TZ;}

  /* ---------- ١) تحويل العنصر لماسك ثنائي ---------- */
  function raster(polys,S){
    var b=[1e9,1e9,-1e9,-1e9];
    polys.forEach(function(p){p.forEach(function(q){if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[0]>b[2])b[2]=q[0];if(q[1]>b[3])b[3]=q[1];});});
    var pad=8, w=Math.max(.01,b[2]-b[0]), h=Math.max(.01,b[3]-b[1]);
    var sc=Math.min((S-2*pad)/w,(S-2*pad)/h);
    var cv=document.createElement('canvas');cv.width=cv.height=S;
    var g=cv.getContext('2d');
    g.fillStyle='#fff';g.fillRect(0,0,S,S);g.fillStyle='#000';
    var ox=(S-w*sc)/2-b[0]*sc, oy=(S-h*sc)/2-b[1]*sc;
    polys.forEach(function(p){
      g.beginPath();
      p.forEach(function(q,i){var X=q[0]*sc+ox,Y=q[1]*sc+oy;if(i)g.lineTo(X,Y);else g.moveTo(X,Y);});
      g.closePath();g.fill();
    });
    var d=g.getImageData(0,0,S,S).data,m=new Uint8Array(S*S);
    for(var i=0;i<S*S;i++)m[i]=d[i*4]<128?1:0;
    return {m:m,S:S,sc:sc,ox:ox,oy:oy,b:b};
  }
  function back(R,x,y){return [(x-R.ox)/R.sc,(y-R.oy)/R.sc];}

  /* ---------- ٢) تنظيف الماسك: median + ملء الثقوب + أكبر مكوّن ---------- */
  function median(m,S){
    var o=new Uint8Array(S*S);
    for(var y=0;y<S;y++)for(var x=0;x<S;x++){
      var s=0,n=0;
      for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++){
        var yy=y+dy,xx=x+dx;if(yy<0||yy>=S||xx<0||xx>=S)continue;s+=m[yy*S+xx];n++;
      }
      o[y*S+x]=(s*2>=n)?1:0;
    }
    return o;
  }
  function fillHoles(m,S){
    var seen=new Uint8Array(S*S),st=[],o=Uint8Array.from(m);
    for(var x=0;x<S;x++){st.push([x,0],[x,S-1]);}
    for(var y=0;y<S;y++){st.push([0,y],[S-1,y]);}
    while(st.length){
      var p=st.pop(),px=p[0],py=p[1];
      if(px<0||py<0||px>=S||py>=S)continue;
      var i=py*S+px;if(seen[i]||m[i])continue;seen[i]=1;
      st.push([px+1,py],[px-1,py],[px,py+1],[px,py-1]);
    }
    for(var k=0;k<S*S;k++)if(!m[k]&&!seen[k])o[k]=1;
    return o;
  }
  function largest(m,S){
    var lab=new Int32Array(S*S).fill(-1),best=-1,bestN=0,n=0;
    for(var i=0;i<S*S;i++){
      if(!m[i]||lab[i]>=0)continue;
      n++;var st=[i],cnt=0;lab[i]=n;
      while(st.length){
        var j=st.pop();cnt++;
        var x=j%S,y=(j-x)/S;
        var nb=[x>0?j-1:-1,x<S-1?j+1:-1,y>0?j-S:-1,y<S-1?j+S:-1];
        for(var q=0;q<4;q++){var k=nb[q];if(k>=0&&m[k]&&lab[k]<0){lab[k]=n;st.push(k);}}
      }
      if(cnt>bestN){bestN=cnt;best=n;}
    }
    var o=new Uint8Array(S*S);
    if(best<0)return o;
    for(var i2=0;i2<S*S;i2++)if(lab[i2]===best)o[i2]=1;
    return o;
  }

  /* ---------- ٣) تتبع الحدود (Moore) ---------- */
  function trace(m,S){
    var start=-1;
    for(var i=0;i<S*S;i++)if(m[i]){start=i;break;}
    if(start<0)return [];
    var x0=start%S,y0=(start-x0)/S;
    var dirs=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
    var pts=[[x0,y0]],cx=x0,cy=y0,cd=6,guard=0;
    function on(x,y){return x>=0&&y>=0&&x<S&&y<S&&m[y*S+x];}
    do{
      var found=false;
      for(var k=0;k<8;k++){
        var d=(cd+6+k)%8,nx=cx+dirs[d][0],ny=cy+dirs[d][1];
        if(on(nx,ny)){cx=nx;cy=ny;cd=d;pts.push([cx,cy]);found=true;break;}
      }
      if(!found)break;
      if(++guard>S*S*4)break;
    }while(!(cx===x0&&cy===y0)&&pts.length<S*S*2);
    return pts;
  }

  /* ---------- ٤) RDP + تنعيم ---------- */
  function rdp(pts,eps){
    if(pts.length<4)return pts.slice();
    function perp(p,a,b){
      var dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);
      if(L<1e-9)return Math.hypot(p[0]-a[0],p[1]-a[1]);
      return Math.abs(dy*p[0]-dx*p[1]+b[0]*a[1]-b[1]*a[0])/L;
    }
    function rec(a,b,out){
      var mx=-1,md=-1;
      for(var i=a+1;i<b;i++){var d=perp(pts[i],pts[a],pts[b]);if(d>md){md=d;mx=i;}}
      if(md>eps&&mx>0){rec(a,mx,out);rec(mx,b,out);}
      else out.push(pts[a]);
    }
    var out=[];rec(0,pts.length-1,out);out.push(pts[pts.length-1]);
    return out;
  }
  function chaikin(pts,it){
    var p=pts.slice();
    for(var n=0;n<it;n++){
      if(p.length<4)break;
      var q=[];
      for(var i=0;i<p.length;i++){
        var a=p[i],b=p[(i+1)%p.length];
        q.push([a[0]*0.75+b[0]*0.25,a[1]*0.75+b[1]*0.25]);
        q.push([a[0]*0.25+b[0]*0.75,a[1]*0.25+b[1]*0.75]);
      }
      p=q;
    }
    return p;
  }
  function area(pts){var a=0;for(var i=0;i<pts.length;i++){var b=pts[(i+1)%pts.length];a+=pts[i][0]*b[1]-b[0]*pts[i][1];}return Math.abs(a/2);}

  /* ---------- ٥) خط الأنابيب ---------- */
  var S=320;
  function build(o,mode){
    var base=o.polys&&o.polys.length?o.polys:[];
    if(!base.length)return null;
    var R=raster(base,S);
    var m=mode==='stitch'?R.m:median(R.m,S);
    m=fillHoles(m,S);m=largest(m,S);
    var eps=mode==='clean'?2.0:(mode==='redraw'?3.6:2.6);
    var smooth=mode==='clean'?1:(mode==='redraw'?3:2);
    var pts=trace(m,S);
    if(pts.length<8)return null;
    var simp=rdp(pts,eps);
    var sm=chaikin(simp,smooth);
    /* للغرز: نقاط أقل على نفس المسافة */
    if(mode==='stitch'){
      var step=Math.max(1,Math.round(sm.length/220)),th=[];
      for(var i=0;i<sm.length;i+=step)th.push(sm[i]);
      sm=th;
    }
    var poly=sm.map(function(p){return back(R,p[0],p[1]);});
    return {polys:[poly],mask:m,S:S,dens:(mode==='stitch'?Math.min(1,(o.density||0.4)*1.45):null)};
  }
  function iou(a,b,S){
    var inter=0,uni=0;
    for(var i=0;i<S*S;i++){if(a[i]&&b[i])inter++;if(a[i]||b[i])uni++;}
    return uni?inter/uni:0;
  }
  function stats(o,polys){
    var cand=JSON.parse(JSON.stringify({type:'img',polys:polys,x:o.x,y:o.y,w:o.w,h:o.h,rot:o.rot,color:o.color,stitch:o.stitch,density:o.density,angle:o.angle}));
    var st=[];
    try{st=T().objStitches(cand)||[];}catch(e){}
    var b=[1e9,1e9,-1e9,-1e9];
    st.forEach(function(p){if(p.x<b[0])b[0]=p.x;if(p.y<b[1])b[1]=p.y;if(p.x>b[2])b[2]=p.x;if(p.y>b[3])b[3]=p.y;});
    return {stitches:st.length,paths:polys.length,w:Math.round(b[2]-b[0]),h:Math.round(b[3]-b[1])};
  }

  /* ---------- ٦) البانل ---------- */
  var MODES=[['clean','تنظيف','شيل الضوضاء وملء الثقوب وتنعيم خفيف — الشكل زي ما هو'],['redraw','إعادة رسم','حدود ناعمة من أول وجديد وتدوير الزوايا الحادة'],['stitch','تبسيط الغرز','نفس الشكل بنقاط أقل وغرز أقصر — أسرع على الماكينة']];
  function panel(){
    var o=(T().sel>=0?T().O[T().sel]:null)||T().O[T().O.length-1];
    if(!o){say('اختار العنصر الأول');return;}
    if(!(o.polys&&o.polys.length)){say('التحسين بيشتغل على العناصر المستوردة من صورة — استورد صورة الأول');return;}
    var ov=document.createElement('div');ov.className='aiov';
    ov.innerHTML='<div class="aibox"><div class="aih">تحسين الشكل بAI<span class="aix">✕</span></div><div class="aibody"></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('.aix').onclick=function(){ov.remove();};
    ov.onclick=function(e){if(e.target===ov)ov.remove();};
    var body=ov.querySelector('.aibody');
    var before=stats(o,o.polys);
    body.innerHTML='<div class="aihint">قبل: <b>'+before.stitches.toLocaleString('en-US')+'</b> غرزة · '+before.paths+' مسار · '+before.w+'×'+before.h+' مم</div>'+
      '<div class="aimodes">'+MODES.map(function(m,i){return '<button class="aimode'+(i===0?' on':'')+'" data-m="'+m[0]+'"><b>'+m[1]+'</b><span>'+m[2]+'</span></button>';}).join('')+'</div>'+
      '<button class="btn gold wide" id="aiGo" type="button">ولّد ٣ نسخ للمقارنة</button>'+
      '<div id="aiRes" class="aires"></div>';
    var mode='clean';
    body.querySelectorAll('.aimode').forEach(function(b){b.onclick=function(){body.querySelectorAll('.aimode').forEach(function(x){x.classList.remove('on');});b.classList.add('on');mode=b.dataset.m;};});
    el('aiGo').onclick=function(){
      var res=el('aiRes');res.innerHTML='<div class="aihint">بيحسب…</div>';
      setTimeout(function(){
        var out=[];
        ['clean','redraw','stitch'].forEach(function(md){
          var r=build(o,md);
          if(!r){out.push({mode:md,err:'مش قادر أطلّع حدود من الشكل ده'});return;}
          var R=raster(o.polys,S);
          var sc=iou(R.m,r.mask,S);
          var st=stats(o,r.polys);
          out.push({mode:md,polys:r.polys,stats:st,iou:sc,dens:r.dens});
        });
        window.__aiOut=out;
        res.innerHTML=out.map(function(x,i){
          if(x.err)return '<div class="aicard bad"><b>'+x.mode+'</b><span>'+x.err+'</span></div>';
          var good=x.iou>=0.75, less=x.stats.stitches<=before.stitches;
          var tag=good?(less?'أحسن':'غرز أكتر'):'الشكل اتغيّر';
          return '<div class="aicard'+(good?'':' bad')+'"><b>'+({clean:'تنظيف',redraw:'إعادة رسم',stitch:'تبسيط الغرز'}[x.mode])+'</b>'+
            '<span>غرز '+x.stats.stitches.toLocaleString('en-US')+' (قبل '+before.stitches.toLocaleString('en-US')+') · '+x.stats.paths+' مسار · '+x.stats.w+'×'+x.stats.h+' مم</span>'+
            '<span class="aitag">'+tag+' · تشابه الشكل '+Math.round(x.iou*100)+'٪</span>'+
            (good?'<button class="btn sm" data-use="'+i+'" type="button">استخدم النسخة دي</button>':'<span class="aihint">مرفوضة — مش هتحل محل العنصر</span>')+
            '</div>';
        }).join('');
        res.querySelectorAll('[data-use]').forEach(function(b){
          b.onclick=function(){
            var v=out[+b.dataset.use];if(!v||!v.polys)return;
            T().pushUndo();
            var cur=(T().sel>=0?T().O[T().sel]:null)||o;
            cur.polys=v.polys;cur.improved=true;
            if(v.dens)cur.density=v.dens;
            T().refresh();
            say('اتحسّن الشكل: '+before.stitches.toLocaleString('en-US')+' ← '+v.stats.stitches.toLocaleString('en-US')+' غرزة (تشابه '+Math.round(v.iou*100)+'٪)');
            ov.remove();
          };
        });
      },40);
    };
  }
  window.TZAI={panel:panel};

  function wire(){
    var b=el('aiBtn');
    if(!b||b._w)return;b._w=1;
    b.onclick=panel;
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wire);else wire();
  setTimeout(wire,800);setTimeout(wire,2500);
})();
