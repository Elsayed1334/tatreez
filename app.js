(function(){
var PAL=['#e53935','#1e88e5','#43a047','#ffb300','#8e24aa','#00acc1','#f06292','#6d4c41','#000000','#ffffff'];
var O=[],sel=-1,undoStack=[],redoStack=[],view={z:1,ox:0,oy:0},tool='select',drag=null,delBtn=null;
var EXPFRAME=true; /* هل الإطار داخل التصدير؟ الإطار طبقة اختيارية */
var eraseCursor=null;   /* دايرة مؤشر أداة الحذف */
var handles=[]; /* مقابض تحجيم العنصر المحدد */
var rotHandle=null; /* مقبض اللف الحر */
function isFrame(o){return !!(o&&o.role==='frame');}
function exportObjs(){return O.filter(function(o){return EXPFRAME||!isFrame(o);});}
/* ترتيب بلوكات الألوان في التصدير */
var CORDERKEY='tz_color_order';
function corderGet(){try{return JSON.parse(localStorage.getItem(CORDERKEY)||'[]')||[];}catch(e){return [];}}
function corderSet(v){try{localStorage.setItem(CORDERKEY,JSON.stringify(v));}catch(e){}}
function colorList(){
  var seen=[],out=[];
  O.forEach(function(o){var c=(o.color||'#000000').toLowerCase();if(seen.indexOf(c)<0){seen.push(c);out.push(c);}});
  var co=corderGet();
  out.sort(function(x,y){var ix=co.indexOf(x),iy=co.indexOf(y);if(ix<0)ix=999;if(iy<0)iy=999;return ix-iy;});
  return out;
}
function orderedForExport(list){
  var co=corderGet();
  if(!co.length)return list;
  return list.slice().sort(function(a,b){
    var ia=co.indexOf((a.color||'').toLowerCase()),ib=co.indexOf((b.color||'').toLowerCase());
    if(ia<0)ia=999;if(ib<0)ib=999;
    return ia-ib;
  });
}
function renderColorOrder(){
  var box=el('colorOrder');if(!box)return;
  var cs=colorList();box.innerHTML='';
  if(cs.length<2){box.innerHTML='<div class="empty" style="font-size:12px;opacity:.6">لون واحد بس — الترتيب يبان لما يبقى فيه أكتر من لون</div>';return;}
  cs.forEach(function(c,i){
    var n=O.filter(function(o){return (o.color||'').toLowerCase()===c;}).length;
    var d=document.createElement('div');d.className='cr';
    d.innerHTML='<span class="sw" style="background:'+c+'"></span><span class="nm">'+c+'</span><span class="n">'+n+' عنصر</span>';
    var up=document.createElement('button');up.textContent='▲';up.title='قدّم اللون';
    var dn=document.createElement('button');dn.textContent='▼';dn.title='أخّر اللون';
    up.onclick=function(){var arr=colorList();if(i<=0)return;var t=arr[i-1];arr[i-1]=arr[i];arr[i]=t;corderSet(arr);renderColorOrder();el('warn').textContent='ترتيب الألوان اتغيّر — بيتطبق على التصدير';};
    dn.onclick=function(){var arr=colorList();if(i>=arr.length-1)return;var t=arr[i+1];arr[i+1]=arr[i];arr[i]=t;corderSet(arr);renderColorOrder();el('warn').textContent='ترتيب الألوان اتغيّر — بيتطبق على التصدير';};
    d.appendChild(up);d.appendChild(dn);
    /* سحب الصف بإصبع أو بالماوس لترتيب اللون */
    d.style.touchAction='none';
    d.addEventListener('pointerdown',function(ev){
      if(ev.target.tagName==='BUTTON')return;
      var startY=ev.clientY, from=i, target=i, moved=false;
      function mv(e2){
        if(!moved&&Math.abs(e2.clientY-startY)<12)return;
        moved=true;
        var rows=Array.prototype.slice.call(box.children), idx=rows.length-1;
        for(var r=0;r<rows.length;r++){var bb=rows[r].getBoundingClientRect();if(e2.clientY<bb.top+bb.height/2){idx=r;break;}}
        target=idx;
        rows.forEach(function(rw,k){if(k===target&&k!==from){rw.classList.add('drophere');}else{rw.classList.remove('drophere');}});
      }
      function up2(){
        document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up2);document.removeEventListener('pointercancel',up2);
        if(!moved||target===from)return;
        var arr=colorList();var it=arr.splice(from,1)[0];arr.splice(target,0,it);corderSet(arr);renderColorOrder();
        el('warn').textContent='ترتيب الألوان اتغيّر — بيتطبق على التصدير';
      }
      document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up2);document.addEventListener('pointercancel',up2);
    });
    box.appendChild(d);
  });
}
/* ---------- ترتيب أنواع الغرز حسب الاستخدام ---------- */
var STITCH_DEF=['satin','fill','tatami','outline','running'];
var STITCH_LBL={satin:'ساتان (أعمدة)',fill:'تعبئة',tatami:'تاتامي',outline:'حدود (أوتلاين)',running:'عادية'};
function stitchCounts(){try{return JSON.parse(localStorage.getItem('tz_stitch_use')||'{}')||{};}catch(e){return {};}}
function stitchOrder(){
  var c=stitchCounts();
  return STITCH_DEF.slice().sort(function(a,b){var d=(c[b]||0)-(c[a]||0);return d!==0?d:STITCH_DEF.indexOf(a)-STITCH_DEF.indexOf(b);});
}
function topStitch(){var o=stitchOrder();return (o&&o[0])||'fill';}
function reorderStitch(){
  var s=el('p_stitch');if(!s)return;
  var cur=s.value,o=stitchOrder(),h='';
  for(var i=0;i<o.length;i++){h+='<option value="'+o[i]+'">'+STITCH_LBL[o[i]]+'</option>';}
  s.innerHTML=h;if(cur)s.value=cur;
}
function learnStitch(v){
  var c=stitchCounts();c[v]=(c[v]||0)+1;
  try{localStorage.setItem('tz_stitch_use',JSON.stringify(c));}catch(e){}
  reorderStitch();
}

var BASEFONT=(typeof FONT!=='undefined')?FONT:null,FONTDATA={},FONTVARS={naskh:'FONT_NASKH',kufi:'FONT_KUFI',cairo:'FONT_CAIRO',tajawal:'FONT_TAJAWAL',
  amiri:'FONT_AMIRI',almarai:'FONT_ALMARAI',messiri:'FONT_MESSIRI',amiri2:'FONT_AMIRI2',notonaskh:'FONT_NOTONASKH'};
/* خطوط اتشالت بعد فحص بصري: changa/cairo/rakkas/lalezar/messiri2/harmattan/mada/lateef/arefruqaa/notokufi/kufam/marhey/alkalami/qahiri/markazi —
   حروفها بتطلع مقطوعة أو متباعدة أو فيها حلقات ونقط مقلوبة. القائمة الحالية بس الخطوط اللي بتطلع سليمة. */
var CLEANFONTS=['naskh','kufi','tajawal','amiri','almarai','messiri','amiri2','notonaskh'];function ensureFont(name,cb){
  if(!name||name==='default'||FONTDATA[name]){if(cb)cb();return;}
  var v=FONTVARS[name];if(!v){if(cb)cb();return;}
  var sc=document.createElement('script');sc.src='fonts/'+name+'.js';
  sc.onload=function(){FONTDATA[name]=window[v];if(cb)cb();};
  sc.onerror=function(){if(cb)cb();};
  document.head.appendChild(sc);
}

var HOOP={w:250,h:450},UNIT='mm';   /* الافتراضي: عرض ٢٥٠ × طول ٤٥٠ مم */
var cv=document.getElementById('cv'),ctx=cv.getContext('2d');
function el(i){return document.getElementById(i)}
function num(v,d){v=parseFloat(v);return isNaN(v)?d:v}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
/* ---------- أشكال ---------- */
function unitShape(name){
  var P=[],i;
  function circle(cx,cy,r,n){var a=[];for(i=0;i<n;i++){var t=i/n*Math.PI*2;a.push([cx+r*Math.cos(t),cy+r*Math.sin(t)]);}return a;}
  if(name==='star'){var a=[];for(i=0;i<10;i++){var r=(i%2?0.22:0.5),t=-Math.PI/2+i*Math.PI/5;a.push([0.5+r*Math.cos(t),0.5+r*Math.sin(t)]);}P.push(a);}
  else if(name==='circle'){P.push(circle(0.5,0.5,0.5,64));}
  else if(name==='square'){P.push([[0,0],[1,0],[1,1],[0,1]]);}
  else if(name==='triangle'){P.push([[0.5,0],[1,1],[0,1]]);}
  else if(name==='heart'){var a2=[];for(i=0;i<80;i++){var t2=i/80*Math.PI*2;a2.push([0.5+0.45*Math.pow(Math.sin(t2),3),0.42-(0.34*Math.cos(t2)-0.13*Math.cos(2*t2)-0.05*Math.cos(3*t2)-0.02*Math.cos(4*t2))]);}P.push(a2);}
  else if(name==='flower'){var a3=[];for(i=0;i<140;i++){var t3=i/140*Math.PI*2,r3=0.5*(0.6+0.4*Math.cos(6*t3));a3.push([0.5+r3*Math.cos(t3),0.5+r3*Math.sin(t3)]);}P.push(a3);}
  else if(name==='crescent'){P.push(circle(0.5,0.5,0.48,64));P.push(circle(0.68,0.4,0.4,64));}
  else if(name==='hex'){var a4=[];for(i=0;i<6;i++){var t4=i/6*Math.PI*2;a4.push([0.5+0.47*Math.cos(t4),0.5+0.47*Math.sin(t4)]);}P.push(a4);}
  else if(name==='frame'){P.push([[0,0],[1,0],[1,1],[0,1]]);P.push([[0.12,0.12],[0.88,0.12],[0.88,0.88],[0.12,0.88]]);}
  return P;
}
function textLines(txt){
  return [String(txt||'').trim()||' '];
}
function textGlyphs(o){
  if(!o||o.type!=='text')return [];
  var fd=(o.font&&FONTDATA[o.font])?FONTDATA[o.font]:null, oldF=FONT;
  if(fd)FONT=fd;
  var em=Math.max(6,o.h||40), lg=(o.ls===undefined?0.25:o.ls);
  var g=Emb.glyphList(textLines(o.text||' ')[0],em,lg,{letterGap:lg,wordGap:(o.ws===undefined?0.45:o.ws),arc:(o.arc||0),letters:(o.letters||{})});
  FONT=oldF;
  return g;
}
/* ---------- هندسة العنصر ---------- */

/* ===== اختيار الخط: نقرأ ملف الخط من window لو مش متسجل في FONTDATA ===== */
function minClusterGap(lay){
  /* الفراغ بين المجموعات المتصلة (مش بين حروف الكلمة المتصلة نفسها) */
  var cls=lay.clusters||[],pls=lay.polys||[];
  if(cls.length<2)return 9;
  var boxes=[];
  for(var i=0;i<cls.length;i++){
    var b=[1e9,1e9,-1e9,-1e9],any=false;
    for(var k=0;k<cls[i].length;k++){
      var p=pls[cls[i][k]];if(!p)continue;any=true;
      for(var j=0;j<p.length;j++){var q=p[j];if(q[0]<b[0])b[0]=q[0];if(q[0]>b[2])b[2]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[1]>b[3])b[3]=q[1];}
    }
    if(any)boxes.push(b);
  }
  if(boxes.length<2)return 9;
  boxes.sort(function(a,c){return a[0]-c[0];});
  var min=9;
  for(var m=1;m<boxes.length;m++){var g=boxes[m][0]-boxes[m-1][2];if(g<min)min=g;}
  return min;
}
function minGlyphGap(lay){
  var gs=lay.glyphs||[],pls=lay.polys||[];
  if(gs.length<2)return 9;
  var boxes=[];
  for(var i=0;i<gs.length;i++){
    var g=gs[i],b=[1e9,1e9,-1e9,-1e9];
    for(var k=(g.from||0);k<(g.to||0);k++){
      var p=pls[k];if(!p)continue;
      for(var j=0;j<p.length;j++){var q=p[j];if(q[0]<b[0])b[0]=q[0];if(q[0]>b[2])b[2]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[1]>b[3])b[3]=q[1];}
    }
    if(b[0]<=b[2])boxes.push(b);
  }
  if(boxes.length<2)return 9;
  boxes.sort(function(a,c){return a[0]-c[0];});
  var min=9;
  for(var m=1;m<boxes.length;m++){var gap=boxes[m][0]-boxes[m-1][2];if(gap<min)min=gap;}
  return min;
}
function fontDataFor(name){
  if(!name||name==='default')return null;
  if(FONTDATA[name])return FONTDATA[name];
  var v=FONTVARS[name];
  if(v&&window[v]){FONTDATA[name]=window[v];return FONTDATA[name];}
  return null;
}
var _thinCache={};
function thinFontFor(o){
  /* أقل خط سُمكًا (قلم ≤ 0.09×الارتفاع) للنص الصغير — بيتقاس مرة واحدة وبيتخزن */
  var key='t';
  if(_thinCache[key]!==undefined)return _thinCache[key]||null;
  var best=null,bestW=1e9;
  var names=CLEANFONTS.slice();
  for(var i=0;i<names.length;i++){
    var fd=fontDataFor(names[i]); if(!fd)continue;
    var old=FONT; FONT=fd;
    try{
      var lay=Emb.layoutText('محمد',40,0.32,{letterGap:0.32});
      var w=textStrokeWidth(lay.polys);
      if(w<bestW){bestW=w;best=names[i];}
    }catch(e){}
    FONT=old;
  }
  _thinCache[key]=best; _thinCache['w']=bestW;
  return best;
}
function thinFontReady(){var n=thinFontFor();return n&&fontDataFor(n)?n:null;}
/* صندوق الحبر الفعلي للنص: مكان الحروف بالظبط، مش صندوق الخط النظري */
function inkBoxOf(o){
  if(!o||o.type!=='text')return null;
  var sig=[o.text,o.w,o.h,o.font,o.ls,o.ws,o.arc,o.rot,o.x,o.y,o.fx,o.fy,o.letters?1:0].join('|');
  if(o._inkSig===sig&&o._inkBox)return o._inkBox;
  try{
    var ps=objPolys(o),b=[1e9,1e9,-1e9,-1e9];
    ps.forEach(function(pp){pp.forEach(function(q){if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[0]>b[2])b[2]=q[0];if(q[1]>b[3])b[3]=q[1];});});
    if(b[0]>b[2])return null;
    o._inkBox=b;o._inkSig=sig;
    return b;
  }catch(e){return null;}
}
function objPolys(o){
  var polys,cids=[];
  if(o.raw&&o.raw.length){
    /* عنصر مستورد من DST/PES: بنرسم صندوقه بس — الغرز نفسها بتيجي من objStitches */
    var rb0=o._rb||(o._rb=rawBBox(o.raw));
    var rcx0=(rb0[0]+rb0[2])/2, rcy0=(rb0[1]+rb0[3])/2;
    var rrad0=(o.rot||0)*Math.PI/180, rca0=Math.cos(rrad0), rsa0=Math.sin(rrad0);
    return [[[-o.w/2,-o.h/2],[o.w/2,-o.h/2],[o.w/2,o.h/2],[-o.w/2,o.h/2],[-o.w/2,-o.h/2]]].map(function(pp){
      return pp.map(function(q){return [o.x+q[0]*rca0-q[1]*rsa0, o.y+q[0]*rsa0+q[1]*rca0];});
    });
  }
  if(o.type==='text'){
    var fname=o.font;
    if((!fname||fname==='default')&&(o.h||40)<30){var tf=thinFontReady();if(tf)fname=tf;}
    var fd=fontDataFor(fname), oldF=FONT;
    if(fd)FONT=fd;
    var lines=textLines(o.text||' ');
    var em=Math.max(6,o.h||40), lh=em*1.45;
    polys=[]; var gids=[]; cids=[];
    lines.forEach(function(L,i){
      var lg=(o.ls===undefined?0.32:o.ls);
      /* تعديل الحروف بيتطبق بعد ملاءمة الصندوق، عشان يبان فعلاً */
      var lay=Emb.layoutText(L,em,lg,{letterGap:lg,wordGap:(o.ws===undefined?0.45:o.ws),arcPct:(o.arc||0)});
      /* فراغ ≥ 0.3مم بين كل حرفين: نزوّد تباعد الحروف على مستوى التخطيط */
      for(var tryi=0;tryi<2;tryi++){
        var mg=minClusterGap(lay);
        if(mg>=0.3)break;
        var add=Math.min(0.3-mg+0.05,0.3);
        lg=lg+add;
        lay=Emb.layoutText(L,em,lg,{letterGap:lg,wordGap:(o.ws===undefined?0.45:o.ws),arcPct:(o.arc||0)});
      }
      var cix=new Array(lay.polys.length);
      (lay.clusters||[]).forEach(function(cl,ci){cl.forEach(function(pi){cix[pi]=ci;});});
      var lp=lay.polys, gidx=new Array(lp.length);
      for(var z=0;z<gidx.length;z++)gidx[z]=-1;
      (lay.glyphs||[]).forEach(function(g){for(var k=g.from;k<g.to;k++)gidx[k]=g.i;});
      var lb=[1e9,1e9,-1e9,-1e9];
      lp.forEach(function(p){p.forEach(function(q){if(q[0]<lb[0])lb[0]=q[0];if(q[0]>lb[2])lb[2]=q[0];});});
      var cw=(lb[0]+lb[2])/2;
      var dy=(i-(lines.length-1)/2)*lh;
      lp.forEach(function(p,k){polys.push(p.map(function(q){return [q[0]-cw,-q[1]+dy];}));gids.push(gidx[k]);cids.push(cix[k]||0);});
    });
    FONT=oldF;
  }
  else if(o.type==='img'&&o.polys&&o.polys.length){polys=o.polys.map(function(p){return p.map(function(q){return [q[0],q[1]];});});}
  else if(o.gen&&window.SHAPELIB&&window.SHAPELIB.G[o.gen]){polys=window.SHAPELIB.G[o.gen][1]().map(function(p){return p.map(function(q){return [q[0]*o.w,q[1]*o.h];});});}
  else if(o.gen){
    /* الشكل من المكتبة الموسّعة ولسه ما اتحمّلش (مثلاً تصميم محفوظ اترجع قبل تحميلها):
       بنحمّلها ونرسم مربع مؤقت بدل ما الصفحة تقع */
    if(typeof loadShapes2==='function'){try{loadShapes2(function(){try{refresh();}catch(e){}});}catch(e){}}
    polys=[[[0,0],[1,0],[1,1],[0,1],[0,0]]].map(function(p){return p.map(function(q){return [q[0]*o.w,q[1]*o.h];});});
  }
  else{polys=unitShape(o.shape).map(function(p){return p.map(function(q){return [q[0]*o.w,q[1]*o.h];});});}
  var b=[1e9,1e9,-1e9,-1e9];
  polys.forEach(function(p){p.forEach(function(q){if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[0]>b[2])b[2]=q[0];if(q[1]>b[3])b[3]=q[1];});});
  var pw=Math.max(0.01,b[2]-b[0]),ph=Math.max(0.01,b[3]-b[1]);
  var s=(o.type==='text'&&((Math.abs(Math.round((o.rot||0)/90))%2)===1))?Math.min(o.h/pw,o.w/ph):Math.min(o.w/pw,o.h/ph);
  /* تعديل حرف حرف: الحجم/الرفع/الدوران في ملّيمترات التصميم النهائية */
  if(o.type==='text'&&o.letters){
    var byG={};
    for(var gi2=0;gi2<polys.length;gi2++){var gk=gids[gi2];if(gk>=0&&o.letters[gk]){(byG[gk]=byG[gk]||[]).push(polys[gi2]);}}
    Object.keys(byG).forEach(function(gk){
      var ov=o.letters[gk]||{}, ps=byG[gk], c2=[1e9,1e9,-1e9,-1e9];
      ps.forEach(function(p){p.forEach(function(q){if(q[0]<c2[0])c2[0]=q[0];if(q[0]>c2[2])c2[2]=q[0];if(q[1]<c2[1])c2[1]=q[1];if(q[1]>c2[3])c2[3]=q[1];});});
      if(c2[0]>c2[2])return;
      var cx2=(c2[0]+c2[2])/2, cy2=(c2[1]+c2[3])/2;
      var sc2=(ov.s>0?ov.s:1), rr2=(ov.rot||0)*Math.PI/180, ca2=Math.cos(rr2), sa2=Math.sin(rr2), dy2=(ov.dy||0)/s;
      ps.forEach(function(p){for(var k=0;k<p.length;k++){
        var ux=(p[k][0]-cx2)*sc2, uy=(p[k][1]-cy2)*sc2;
        p[k][0]=cx2+ux*ca2-uy*sa2;
        p[k][1]=cy2+ux*sa2+uy*ca2+dy2;
      }});
    });
  }
  var rad=(o.rot||0)*rotSign(o)*Math.PI/180,ca=Math.cos(rad),sa=Math.sin(rad);
  var fx=o.fx?-1:1, fy=o.fy?-1:1;
  var finalP=polys.map(function(p){return p.map(function(q){
    var X=(q[0]-b[0]-pw/2)*s*fx, Y=(q[1]-b[1]-ph/2)*s*fy;
    return [o.x+X*ca-Y*sa, o.y+X*sa+Y*ca];
  });});
  /* مجموعات الحروف المتصلة (لكل مجموعة بلوك مستقل بقص بينهم) */
  if(o.type==='text'&&cids.length===finalP.length){
    var seenC={},cl=[];
    for(var k4=0;k4<finalP.length;k4++){var c4=cids[k4];if(seenC[c4]===undefined){seenC[c4]=cl.length;cl.push([]);}cl[seenC[c4]].push(finalP[k4]);}
    o._clusters=cl;
  }else{o._clusters=null;}
  return finalP;
}
function objStart(o){
  if(o.start&&o.start.length===2)return o.start;
  var b=[1e9,1e9,-1e9,-1e9];
  objPolys(o).forEach(function(p){p.forEach(function(q){if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[0]>b[2])b[2]=q[0];if(q[1]>b[3])b[3]=q[1];});});
  /* الافتراضي: نقطة البداية الأقرب لمركز التصميم — أقل مشوار للإبرة وأقل خيط ظاهر */
  return [(b[0]+b[2])/2,(b[1]+b[3])/2];
}
function rotSign(o){ return (o && o.type === 'text') ? -1 : 1; } /* العربي العمودي بيتلف عكس عقارب الساعة عشان أول حرف يطلع فوق */
function rawBBox(st){var b=[1e9,1e9,-1e9,-1e9];st.forEach(function(p){if(p.x<b[0])b[0]=p.x;if(p.y<b[1])b[1]=p.y;if(p.x>b[2])b[2]=p.x;if(p.y>b[3])b[3]=p.y;});return b;}

/* ===== هندسة الخياطة للنص الصغير: كثافة حسب عرض عمود الحرف + تعويض شد ===== */
function _sArea(p){var a=0;for(var i=0,j=p.length-1;i<p.length;j=i++){a+=(p[j][0]*p[i][1]-p[i][0]*p[j][1]);}return a/2;}
function _sPerim(p){var s=0;for(var i=0,j=p.length-1;i<p.length;j=i++){s+=Math.hypot(p[i][0]-p[j][0],p[i][1]-p[j][1]);}return s;}
function _cIn(q,p){var x=(function(z){var sx=0,sy=0;z.forEach(function(w){sx+=w[0];sy+=w[1];});return [sx/z.length,sy/z.length];})(q),ins=false;for(var i=0,j=p.length-1;i<p.length;j=i++){var xi=p[i][0],yi=p[i][1],xj=p[j][0],yj=p[j][1];if(((yi>x[1])!==(yj>x[1]))&&(x[0]<(xj-xi)*(x[1]-yi)/(yj-yi)+xi))ins=!ins;}return ins;}
function _runs(polys,axis,n){
  var b=[1e9,1e9,-1e9,-1e9];
  polys.forEach(function(p){p.forEach(function(q){if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[0]>b[2])b[2]=q[0];if(q[1]>b[3])b[3]=q[1];});});
  var runs=[];
  for(var s=1;s<n;s++){
    var t=axis?(b[0]+(b[2]-b[0])*s/n):(b[1]+(b[3]-b[1])*s/n),xs=[];
    polys.forEach(function(p){
      for(var i=0,j=p.length-1;i<p.length;j=i++){
        var yi=axis?p[i][1]:p[i][0], yj=axis?p[j][1]:p[j][0];
        var xi=axis?p[i][0]:p[i][1], xj=axis?p[j][0]:p[j][1];
        if((yi>t)!==(yj>t))xs.push(xi+(xj-xi)*(t-yi)/(yj-yi));
      }
    });
    xs.sort(function(a,c){return a-c;});
    for(var k=0;k+1<xs.length;k+=2)runs.push(xs[k+1]-xs[k]);
  }
  return runs;
}
function textStrokeWidth(pls){
  /* عرض عمود الحرف = الوسيط الأصغر لعروض القطع أفقيًا ورأسيًا (سُمك القلم الفعلي) */
  function med(a){if(!a.length)return 0;a.sort(function(x,y){return x-y;});return a[Math.floor(a.length/2)];}
  var mh=med(_runs(pls,0,48)), mv=med(_runs(pls,1,48));
  var s=Math.min(mh||9,mv||9);
  return Math.max(0.12,s);
}
function pullComp(pls,comp){
  /* تعويض الشد: توسيع الحد الخارجي للخارج وضغط الفتحات (العدّادات) للداخل */
  return pls.map(function(p,i){
    var isHole=false;
    for(var k=0;k<pls.length;k++){
      if(k===i)continue;
      if(Math.abs(_sArea(pls[k]))>Math.abs(_sArea(p))&&_cIn(p,pls[k])){isHole=true;break;}
    }
    var c=(function(q){var sx=0,sy=0;q.forEach(function(z){sx+=z[0];sy+=z[1];});return [sx/q.length,sy/q.length];})(p),b=[1e9,1e9,-1e9,-1e9];
    p.forEach(function(q){if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[0]>b[2])b[2]=q[0];if(q[1]>b[3])b[3]=q[1];});
    var w=Math.max(0.05,b[2]-b[0]),h=Math.max(0.05,b[3]-b[1]);
    var d=isHole?-comp:comp;
    var kx=Math.max(0.2,(w+2*d)/w), ky=Math.max(0.2,(h+2*d)/h);
    return p.map(function(q){return [c[0]+(q[0]-c[0])*kx, c[1]+(q[1]-c[1])*ky];});
  });
}
function objStitches(o){
  /* عنصر مستورد (DST/PES): غرزه جاهزة، بيتحوّل بمقاسه ودورانه */
  if(o.raw&&o.raw.length){
    var b=o._rb||(o._rb=rawBBox(o.raw));
    var bw=Math.max(0.01,b[2]-b[0]), bh=Math.max(0.01,b[3]-b[1]);
    var sx=o.w/bw, sy=o.h/bh, cx=(b[0]+b[2])/2, cy=(b[1]+b[3])/2;
    var rad=(o.rot||0)*Math.PI/180, ca=Math.cos(rad), sa=Math.sin(rad);
    return o.raw.map(function(p){
      var X=(p.x-cx)*sx, Y=(p.y-cy)*sy;
      return {x:o.x+X*ca-Y*sa, y:o.y+X*sa+Y*ca, jump:!!p.jump};
    });
  }
  var md=o.stitch||'fill';
  var pls=objPolys(o), dens=o.density||0.45, slen=o.len||3, opts={underlay:o.underlay!==false,satinRails:o.satinRails!==false,satinMaxW:o.satinMaxW||8,pull:(o.pull||0)};
  if(!o._legacy&&(o.word||o.kind==='text'||o.type==='text')){
    /* النص: طول الغرزة وكثافتها بيتحددوا بعرض عمود الحرف نفسه، مش بقيمة ثابتة */
    var sw=textStrokeWidth(pls);
    slen=Math.min(2.5,Math.max(0.4,sw*0.9));
    dens=Math.min(0.5,Math.max(0.28,sw*0.45));
    var comp=Math.min(0.18,Math.max(0.1,sw*0.08));   /* تعويض شد 0.1–0.2مم */
    pls=pullComp(pls,comp);
    opts.stitchLen=slen;
    o._sw=sw;o._comp=comp;
  }
  var ang=(o.angle===0?0:(o.angle||0));
  if(o._test){if(o._test.dens!=null)dens=o._test.dens;if(o._test.len!=null)slen=o._test.len;if(o._test.angle!=null)ang=o._test.angle;if(o._test.mode)md=o._test.mode;if(o._test.comp!=null){pls=pullComp(pls,o._test.comp);}}
  var st=Emb.buildStitches(pls,md,dens,ang,slen,1,opts)[0].stitches;
  if(!st.length)return st;
  var s=objStart(o),bi=0,bd=1e18;
  for(var i=0;i<st.length;i++){var dx=st[i].x-s[0],dy=st[i].y-s[1],d=dx*dx+dy*dy;if(d<bd){bd=d;bi=i;}}
  if(bi>0){st=st.slice(bi).concat(st.slice(0,bi));st[0]={x:st[0].x,y:st[0].y,jump:true};}
  return st;
}
function objSig(o){
  return [o.type,o.w,o.h,o.density,o.stitch,o.angle,o.len,o.underlay,o.pull||0,o.text||'',o.font||'',o.shape||'',o._pv||0,o.raw?(o.raw.length):0,o.satinRails?1:0,o.satinMaxW||8].join('|');
}
/* بروفايلات القماش: كثافة + نوع التثبيت + تعويض شد (مم) */
var FABRICS={
 cotton:{n:'قطن',d:0.40,u:'edge+center',pull:0.15,len:3},
 knit:{n:'تريكو (مطاطي)',d:0.42,u:'double',pull:0.55,len:2.6},
 chiffon:{n:'شيفون',d:0.36,u:'edge',pull:0.75,len:2.4},
 cap:{n:'كاب',d:0.45,u:'center',pull:0.25,len:2.8},
 denim:{n:'جينز',d:0.42,u:'edge',pull:0.10,len:3.2}
};
function applyFabric(o,key){
  var f=FABRICS[key]; if(!o||!f)return;
  o.fabric=key; o.density=f.d; o.underlay=f.u; o.pull=f.pull; o.len=f.len;
  o._pv=(o._pv||0)+1; o._p2=null; o._sbc=null;
}
function objStitchBlocks(o){
  var sig=objSig(o);
  if(o._sbc&&o._sbc.sig===sig)return o._sbc.v;
  var v=objStitchBlocks0(o);
  o._sbc={sig:sig,v:v};
  o._p2=null;   /* مسار الرسم بيتخزّن من جديد */
  return v;
}
function objStitchBlocks0(o){
  /* النص بيتقسم بلوك لكل حرف: قص الخيط بين كل حرف واللي بعده */
  if(o.raw&&o.raw.length)return [objStitches(o)];
  if(o.type!=='text')return [objStitches(o)];
  var md=o.stitch||'fill';
  var bs=Emb.buildStitches(objPolys(o),md,o.density||0.45,(o.angle===0?0:(o.angle||0)),o.len||3,1,{underlay:o.underlay!==false,split:true,clusters:o._clusters,pull:(o.pull||0),satinRails:o.satinRails!==false,satinMaxW:o.satinMaxW||8});
  var blocks=bs.map(function(b){return b.stitches;}).filter(function(st){return st&&st.length;});
  if(!blocks.length)return [];
  var s0=objStart(o),bi=0,bd=1e18,si=0;
  blocks.forEach(function(st,i2){st.forEach(function(p,i3){var dx=p.x-s0[0],dy=p.y-s0[1],d=dx*dx+dy*dy;if(d<bd){bd=d;bi=i2;si=i3;}});});
  var first=blocks[bi];
  if(si>0)first=first.slice(si).concat(first.slice(0,si));
  first[0]={x:first[0].x,y:first[0].y,jump:true};
  blocks[bi]=first;
  var ord=[blocks[bi]].concat(blocks.slice(0,bi),blocks.slice(bi+1));
  /* كل بلوك يبدأ من أقرب غرزة لآخر غرزة في البلوك اللي قبله — أقل مشوار وأقل خط ظاهر بين الكلمات */
  for(var k=1;k<ord.length;k++){
    var prev=ord[k-1][ord[k-1].length-1],st=ord[k],bj=0,bdd=1e18;
    st.forEach(function(p,i4){var dx=p.x-prev.x,dy=p.y-prev.y,d=dx*dx+dy*dy;if(d<bdd){bdd=d;bj=i4;}});
    if(bj>0)st=st.slice(bj).concat(st.slice(0,bj));
    st[0]={x:st[0].x,y:st[0].y,jump:true};
    ord[k]=st;
  }
  return ord;
}
function buildBlocks(list){
  var blocks=[];
  var src=(list||O);
  if(list&&list!==O)src=orderedForExport(src); /* مسار التصدير */
  src.forEach(function(o){
    objStitchBlocks(o).forEach(function(st,si){
      if(!st||!st.length)return;
      blocks.push({color:o.color,stitches:st,role:o.role||'',o:o,i:si,noTrim:!!o.noTrim});
    });
  });
  return blocks;
}
/* ---------- رسم ---------- */
function world(){ return {w:300,h:300}; }
function toScreen(x,y){ return [view.ox+x*view.z, view.oy+y*view.z]; }
function toWorld(px,py){ return [(px-view.ox)/view.z,(py-view.oy)/view.z]; }
function fitView(){
  var W=cv.width,H=cv.height,m=12;
  view.z=Math.min((W-m*2)/HOOP.w,(H-m*2)/HOOP.h);
  view.ox=(W-HOOP.w*view.z)/2; view.oy=(H-HOOP.h*view.z)/2;
}
function syncCanvasAspect(){
  var wrap=document.querySelector('.canvaswrap');
  if(!wrap)return;
  wrap.style.aspectRatio=HOOP.w+' / '+HOOP.h;
  var r=wrap.getBoundingClientRect();
  if(r.width>10&&r.height>10){
    cv.width=Math.round(r.width);cv.height=Math.round(r.height);
  }
  fitView();draw();
}
function draw(){
  O.forEach(function(o){if(o._w0===undefined){o._w0=o.w;o._h0=o.h;}});
  syncUnderlays();
  var W=cv.width,H=cv.height;
  var zl=document.getElementById('zoomlvl');if(zl)zl.textContent=Math.round(view.z*100)+'%';
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
  // grid 10mm
  ctx.strokeStyle='#e6ecf6';ctx.lineWidth=1;
  var w0=toWorld(0,0),w1=toWorld(W,H);
  var gx0=Math.floor(Math.min(w0[0],w1[0])/10)*10, gx1=Math.ceil(Math.max(w0[0],w1[0])/10)*10;
  var gy0=Math.floor(Math.min(w0[1],w1[1])/10)*10, gy1=Math.ceil(Math.max(w0[1],w1[1])/10)*10;
  for(var g=gx0;g<=gx1;g+=10){var a=toScreen(g,w0[1]),b=toScreen(g,w1[1]);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();}
  for(var g2=gy0;g2<=gy1;g2+=10){var c=toScreen(w0[0],g2),d=toScreen(w1[0],g2);ctx.beginPath();ctx.moveTo(c[0],c[1]);ctx.lineTo(d[0],d[1]);ctx.stroke();}
  ctx.strokeStyle='#8fa6c8';ctx.lineWidth=2;ctx.strokeRect(view.ox,view.oy,HOOP.w*view.z,HOOP.h*view.z);
  var visBlocks=buildBlocks(O), blocks=buildBlocks(exportObjs()), total=0;
  visBlocks.forEach(function(bl){
    var isW=bl.color==='#ffffff';
    var isFr=!EXPFRAME&&bl.role==='frame';
    /* المسار بيتحسب مرة واحدة في إحداثيات التصميم وبعدين بيترسم بالتحويل — أسرع بكتير في السحب والتكبير */
    function strokePath(lw){
      var P=(bl.o&&bl.o._p2&&bl.o._p2[bl.i])||null;
      if(P&&!(window.Path2D&&P instanceof Path2D))P=null;
      if(!P&&window.Path2D){
        try{
          P=new Path2D();var up2=true;
          var _bx=(bl.o?bl.o.x:0),_by=(bl.o?bl.o.y:0);
          bl.stitches.forEach(function(s){
            var sx=s.x-_bx, sy=s.y-_by;
            if(s.jump||up2){P.moveTo(sx,sy);up2=false;}else{P.lineTo(sx,sy);}
          });
          if(bl.o){bl.o._p2=bl.o._p2||[];bl.o._p2[bl.i]=P;bl.o._p2base=bl.o._p2base||[];bl.o._p2base[bl.i]={x:_bx,y:_by,r:(bl.o.rot||0)};}
        }catch(e){P=null;}
      }
      if(P){
        /* المسار متخزّن حوالين مركز العنصر وقت بناءه — بنحرّكه مع العنصر بدل ما نعيد بناءه */
        var _bo=bl.o,_bs=(_bo&&_bo._p2base&&_bo._p2base[bl.i])||null;
        ctx.save();ctx.setTransform(view.z,0,0,view.z,view.ox,view.oy);
        if(_bs){
          ctx.translate(_bo.x,_bo.y);
          var _dr=((_bo.rot||0)-(_bs.r||0))*rotSign(_bo)*Math.PI/180;
          if(_dr)ctx.rotate(_dr);
        }
        ctx.lineWidth=lw/view.z;ctx.stroke(P);ctx.restore();
        return;
      }
      ctx.lineWidth=lw;
      ctx.beginPath();var up=true;
      bl.stitches.forEach(function(s){
        var p=toScreen(s.x,s.y);
        if(s.jump||up){ctx.moveTo(p[0],p[1]);up=false;}else{ctx.lineTo(p[0],p[1]);}
      });
      ctx.stroke();
    }
    if(isFr){
      ctx.strokeStyle='#c9d4e6';strokePath(Math.max(0.8,view.z*0.14));
    }else if(isW){
      if(view.z>=2.5){ctx.strokeStyle='#dfe5ee';strokePath(Math.max(0.8,view.z*0.14));}
    }else{
      ctx.strokeStyle=bl.color;strokePath(Math.max(1.0,view.z*0.2));
    }
  });
  blocks.forEach(function(bl){total+=bl.stitches.length;});

  if((tool==='round'||tool==='erase')&&sel>=0&&O[sel]&&O[sel].type==='img'){
    var oV=O[sel], srcV=oV.basePolys||oV.polys||[];
    var tot=0; srcV.forEach(function(pp7){tot+=pp7.length;});
    if(tot<=900){
      ctx.save();ctx.globalAlpha=0.6;ctx.fillStyle='#2f6fed';
      var rr2=Math.max(1.6,Math.min(3.2,view.z*0.7));
      srcV.forEach(function(pp6){pp6.forEach(function(q6){
        var sp6=toScreen(oV.x+q6[0],oV.y+q6[1]);
        if(sp6[0]<-10||sp6[1]<-10||sp6[0]>W+10||sp6[1]>H+10)return;
        ctx.beginPath();ctx.arc(sp6[0],sp6[1],rr2,0,6.283);ctx.fill();
      });});
      ctx.restore();
    }
  }
  if(tool==='erase'&&eraseCursor&&sel>=0&&O[sel]&&O[sel].type==='img'){
    var rc=ERASE_R()*view.z;
    ctx.save();ctx.strokeStyle='#e53935';ctx.lineWidth=2;ctx.beginPath();
    ctx.arc(eraseCursor[0],eraseCursor[1],rc,0,6.283);ctx.stroke();
    ctx.fillStyle='#e5393522';ctx.fill();ctx.restore();
  }
  if(drag&&drag.mode==='eraseRect'){
    ctx.save();ctx.setLineDash([7,5]);ctx.strokeStyle='#e53935';ctx.lineWidth=2;
    ctx.strokeRect(Math.min(drag.x0,drag.x1),Math.min(drag.y0,drag.y1),Math.abs(drag.x1-drag.x0),Math.abs(drag.y1-drag.y0));
    ctx.fillStyle='#e5393522';ctx.fillRect(Math.min(drag.x0,drag.x1),Math.min(drag.y0,drag.y1),Math.abs(drag.x1-drag.x0),Math.abs(drag.y1-drag.y0));
    ctx.restore();
  }
  delBtn=null;
  if(sel>=0&&O[sel]){
    var o=O[sel],_ib=inkBoxOf(o);
    var _bw=(_ib?(_ib[2]-_ib[0]):o.w),_bh=(_ib?(_ib[3]-_ib[1]):o.h);
    var _cx=(_ib?(_ib[0]+_ib[2])/2:o.x),_cy=(_ib?(_ib[1]+_ib[3])/2:o.y);
    var cs=[[-_bw/2,-_bh/2],[_bw/2,-_bh/2],[_bw/2,_bh/2],[-_bw/2,_bh/2]];
    var rad=(o.rot||0)*rotSign(o)*Math.PI/180,ca=Math.cos(rad),sa=Math.sin(rad);
    ctx.strokeStyle='#2f6fed';ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.beginPath();
    cs.forEach(function(c,i){var X=_cx+c[0]*ca-c[1]*sa,Y=_cy+c[0]*sa+c[1]*ca,p=toScreen(X,Y);i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);});
    ctx.closePath();ctx.stroke();ctx.setLineDash([]);
    /* مقابض التحجيم على الأربع زوايا */
    handles=[];
    var hs=Math.max(7,view.z*1.9);
    cs.forEach(function(c,i){
      var X=_cx+c[0]*ca-c[1]*sa, Y=_cy+c[0]*sa+c[1]*ca, p2=toScreen(X,Y);
      handles.push({x:p2[0],y:p2[1],sx:(c[0]<0?-1:1),sy:(c[1]<0?-1:1)});
      ctx.beginPath();ctx.rect(p2[0]-hs,p2[1]-hs,hs*2,hs*2);
      ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#2f6fed';ctx.lineWidth=2;ctx.stroke();
    });
    var Xh=_cx+_bw/2*ca-(-_bh/2)*sa, Yh=_cy+_bw/2*sa+(-_bh/2)*ca, ph=toScreen(Xh,Yh);
    var rr=Math.max(15,view.z*3.2);
    var dp=[ph[0]+rr*1.15,ph[1]-rr*1.15];
    ctx.beginPath();ctx.arc(dp[0],dp[1],rr,0,Math.PI*2);ctx.fillStyle='#e53935';ctx.fill();
    ctx.strokeStyle='#fff';ctx.lineWidth=2.5;ctx.stroke();
    ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();
    ctx.moveTo(dp[0]-rr*0.36,dp[1]-rr*0.36);ctx.lineTo(dp[0]+rr*0.36,dp[1]+rr*0.36);
    ctx.moveTo(dp[0]+rr*0.36,dp[1]-rr*0.36);ctx.lineTo(dp[0]-rr*0.36,dp[1]+rr*0.36);ctx.stroke();
    delBtn={x:dp[0],y:dp[1],r:rr*1.45};
    /* مقبض اللف الحر أعلى الشمال */
    var Xr=_cx-_bw/2*ca-(-_bh/2)*sa, Yr=_cy-_bw/2*sa+(-_bh/2)*ca, pr=toScreen(Xr,Yr);
    var rw=Math.max(14,view.z*3);
    rotHandle={x:pr[0]-rw*1.2,y:pr[1]-rw*1.2,r:rw*1.5};
    ctx.beginPath();ctx.arc(rotHandle.x,rotHandle.y,rw,0,Math.PI*2);
    ctx.fillStyle='#2f6fed';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2.5;ctx.stroke();
    ctx.fillStyle='#fff';ctx.font='bold '+Math.max(11,rw*0.95)+'px Cairo,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('\u21BB',rotHandle.x,rotHandle.y+1);
  }else{rotHandle=null;}
  /* مقاس العنصر المحدد نفسه (عرض × ارتفاع) — بيتحدّث مع كل سحب أو تحجيم */
  if(sel>=0&&O[sel]){
    var eo=O[sel], ep=objPolys(eo);
    var eb=[1e9,1e9,-1e9,-1e9];
    ep.forEach(function(pp){pp.forEach(function(q){if(q[0]<eb[0])eb[0]=q[0];if(q[1]<eb[1])eb[1]=q[1];if(q[0]>eb[2])eb[2]=q[0];if(q[1]>eb[3])eb[3]=q[1];});});
    if(eb[0]<=eb[2]){
      var ew=eb[2]-eb[0], eh=eb[3]-eb[1];
      var ang=Math.round(((O[sel].rot||0)%360+360)%360);
      var lab='عرض '+fmt(ew)+' × طول '+fmt(eh)+' '+(UNIT==='cm'?'سم':UNIT==='in'?'بوصة':'مم')+(ang?'  —  '+ang+'°':'');
      var pa=toScreen(eb[0],eb[1]), pb2=toScreen(eb[2],eb[3]);
      ctx.font='800 13px Cairo,system-ui,Tahoma';
      var tw=ctx.measureText(lab).width, bw=tw+16, bh=22;
      var lx=pa[0], ly=pa[1]-bh-8;
      if(ly<4)ly=pb2[1]+8;
      if(lx+bw>W-4)lx=W-bw-4;
      if(lx<4)lx=4;
      ctx.fillStyle='rgba(15,26,48,.93)';
      if(ctx.roundRect){ctx.beginPath();ctx.roundRect(lx,ly,bw,bh,7);ctx.fill();}
      else{ctx.fillRect(lx,ly,bw,bh);}
      ctx.strokeStyle='#2f6fed';ctx.lineWidth=1.5;
      if(ctx.roundRect){ctx.stroke();}
      ctx.fillStyle='#ffffff';ctx.textAlign='left';ctx.textBaseline='middle';
      ctx.direction='ltr';
      ctx.fillText(lab,lx+8,ly+bh/2+1);
      ctx.direction='inherit';ctx.textAlign='center';
    }
  }
  if(window.__showNums)O.forEach(function(o,i){
    var sp=objStart(o),p=toScreen(sp[0],sp[1]);
    ctx.beginPath();ctx.arc(p[0],p[1],Math.max(7,view.z*2.2),0,Math.PI*2);
    ctx.fillStyle='#00c853';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle='#fff';ctx.font='bold '+Math.max(10,view.z*2.6)+'px Cairo,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(String(i+1),p[0],p[1]+1);
  });
  scheduleStats(blocks);
  var exo=exportObjs();
  var bx=[1e9,1e9,-1e9,-1e9];
  exo.forEach(function(o){objPolys(o).forEach(function(p){p.forEach(function(q){if(q[0]<bx[0])bx[0]=q[0];if(q[1]<bx[1])bx[1]=q[1];if(q[0]>bx[2])bx[2]=q[0];if(q[1]>bx[3])bx[3]=q[1];});});});
  el('stS').textContent=(exo.length?('عرض '+Math.round(bx[2]-bx[0])+' × طول '+Math.round(bx[3]-bx[1])):'0');
  if(el('dsz'))el('dsz').textContent=(exo.length?('عرض '+Math.round(bx[2]-bx[0])+' × طول '+Math.round(bx[3]-bx[1])):'0')+' مم';
  if(exo.length&&(bx[2]-bx[0]>HOOP.w||bx[3]-bx[1]>HOOP.h))el('warn').textContent='التصميم أكبر من الإطار';
  el('stZ').textContent=Math.round(view.z*100);
  var w='';
  if(total>20000)w='غرز كتير ('+total+')';
  if(total>60000)w='تعدّى الحد — قلّل المقاس أو زوّد الكثافة';
  el('warn').textContent=w;
  return {blocks:blocks,total:total};
}
/* ---------- لوحة الخصائص ---------- */
function fmt(mm){ if(UNIT==='cm')return (mm/10).toFixed(1); if(UNIT==='in')return (mm/25.4).toFixed(2); return Math.round(mm); }
function tom(v){ v=parseFloat(v)||0; if(UNIT==='cm')return v*10; if(UNIT==='in')return v*25.4; return v; }
function refreshProps(){
  if(typeof syncQuick==='function')syncQuick();
  var o=O[sel];
  var p=el('props');
  p.style.opacity=o?1:.45;
  if(!o){return;}
  el('p_text').value=isTxt?(o.text||''):'';
  var isTxt=(o.type==='text');
  el('p_text').disabled=!isTxt;
  el('p_text').placeholder=isTxt?'اكتب النص هنا':'ده شكل مش نص — غيّر المقاس أو اللون أو استبدله بصورة';
  if(el('p_font')){el('p_font').value=o.type==='text'?(o.font||'default'):'default';el('p_font').disabled=o.type!=='text';}
  /* منكتبش فوق الخانة اللي المستخدم بيكتب فيها (كان بيمنع المسح والكتابة على الآيفون) */
  if(document.activeElement!==el('p_w'))el('p_w').value=fmt(o.w);
  if(document.activeElement!==el('p_h'))el('p_h').value=fmt(o.h);
  if(window.__rotSync)window.__rotSync(o);
  el('p_x').value=fmt(o.x);el('p_y').value=fmt(o.y);
  if(el('p_rot'))el('p_rot').value=Math.round(o.rot||0);
  if(el('p_rotsl'))el('p_rotsl').value=((Math.round(o.rot||0)%360)+360)%360;
  if(el('rotv'))el('rotv').textContent=Math.round(o.rot||0)+'°';
  el('p_color').value=o.color;
  el('p_stitch').value=o.stitch||'fill';
  el('p_dens').value=Math.round((o.density||0.45)*100);
  el('p_ang').value=(o.angle===0?0:(o.angle||0));
  if(el('p_len'))el('p_len').value=o.len||3;
  if(el('p_underlay'))el('p_underlay').checked=o.underlay!==false;
  if(el('p_rails'))el('p_rails').checked=o.satinRails!==false;
  if(el('p_railsW'))el('p_railsW').value=o.satinMaxW||8;
  if(el('p_frame'))el('p_frame').checked=isFrame(o);
  if(el('p_noTrim'))el('p_noTrim').checked=!!o.noTrim;
  if(el('p_fabric'))el('p_fabric').value=o.fabric||'cotton';
  if(el('imgOpts'))el('imgOpts').hidden=!(o.type==='img'&&IMG.data);
  if(o.type==='img')IMG.obj=o;
  el('dv').textContent=(o.density||0.45).toFixed(2);el('av').textContent=o.angle||45;
  if(el('p_arc'))el('p_arc').value=o.arc||0;
  if(el('arcv'))el('arcv').textContent=(o.arc||0);
  if(el('p_ls'))el('p_ls').value=(o.ls===undefined?0.32:o.ls);
  if(el('lsv'))el('lsv').textContent=(o.ls===undefined?0.32:o.ls).toFixed(2);
  if(el('p_ws'))el('p_ws').value=(o.ws===undefined?0.45:o.ws);
  if(el('wsv'))el('wsv').textContent=(o.ws===undefined?0.45:o.ws).toFixed(2);
  renderChips(o);
  var lv=(o.letters&&o.letters[LSEL])||{};
  if(el('p_lsz'))el('p_lsz').value=Math.round((lv.s||1)*100);
  if(el('lszv'))el('lszv').textContent=Math.round((lv.s||1)*100)+'٪';
  if(el('p_ldy'))el('p_ldy').value=lv.dy||0;
  if(el('ldyv'))el('ldyv').textContent=(lv.dy||0);
  if(el('p_lrot'))el('p_lrot').value=lv.rot||0;
  if(el('lrotv'))el('lrotv').textContent=(lv.rot||0);
}
var LSEL=-1;
function renderChips(o){
  var box=el('chips'); if(!box)return;
  box.innerHTML='';
  if(!o||o.type!=='text'){LSEL=-1;box.innerHTML='<span class="ch-empty">اختار نص الأول</span>';return;}
  var gs=textGlyphs(o);
  if(LSEL>=gs.length)LSEL=-1;
  gs.forEach(function(g,i){
    var b=document.createElement('button');
    b.className='ch'+(i===LSEL?' on':'')+(g.ch===' '?' sp':'');
    b.textContent=g.ch===' '?'␣':g.ch;
    if(o.letters&&o.letters[i])b.className+=' ed';
    b.onclick=function(){LSEL=(LSEL===i?-1:i);refreshProps();};
    box.appendChild(b);
  });
}
function lset(key,val){
  var o=O[sel]; if(!o||o.type!=='text'||LSEL<0)return;
  o.letters=o.letters||{};
  var cur=o.letters[LSEL]||{};
  cur[key]=val;
  if(key==='s'&&Math.abs(val-1)<1e-9)delete cur.s;
  if((key==='dy'||key==='rot')&&Math.abs(val)<1e-9)delete cur[key];
  if(cur.s||cur.dy||cur.rot)o.letters[LSEL]=cur; else delete o.letters[LSEL];
  draw();refreshProps();
}
['p_arc','p_ls','p_ws'].forEach(function(id){
  var e=el(id); if(!e)return;
  e.addEventListener('input',function(){
    if(sel<0)return;
    var o=O[sel];
    if(id==='p_arc')o.arc=num(this.value,0);
    if(id==='p_ls')o.ls=num(this.value,0.32);
    if(id==='p_ws')o.ws=num(this.value,0.45);
    draw();refreshProps();
  });
});
if(el('p_lsz'))el('p_lsz').addEventListener('input',function(){lset('s',Math.max(0.3,num(this.value,100)/100));});
if(el('p_ldy'))el('p_ldy').addEventListener('input',function(){lset('dy',num(this.value,0));});
if(el('p_lrot'))el('p_lrot').addEventListener('input',function(){lset('rot',num(this.value,0));});
if(el('lreset'))el('lreset').onclick=function(){
  var o=O[sel]; if(!o||o.type!=='text'||LSEL<0)return;
  if(o.letters)delete o.letters[LSEL];
  draw();refreshProps();
};
function refreshLayers(){
  if(typeof renderColorOrder==='function')renderColorOrder();
  var L=el('layers');L.innerHTML='';
  O.forEach(function(o,i){
    var d=document.createElement('div');
    d.className='layer'+(i===sel?' active':'');
    var nmTxt=(o.name?o.name+' · ':'')+(o.type==='text'?(o.text||'نص'):(o.type==='img'?('صورة ('+(o.polys?o.polys.length:0)+' مسار)'):(o.type==='import'?('جزء مستورد '+(o.raw?o.raw.length:0)+' غرزة'):(o.gen&&window.SHAPELIB&&window.SHAPELIB.G[o.gen]?window.SHAPELIB.G[o.gen][0]:('شكل '+(o.shape||''))))));
    d.innerHTML='<span class="dot" style="background:'+o.color+'"></span><span class="nm">'+nmTxt+(isFrame(o)?' <b class="frb">إطار</b>':'')+(o.role==='underlay'?' <b class="frb ub">خلفية</b>':'')+'</span>';
    var up=document.createElement('button');up.className='x';up.textContent='▲';up.title='لتحت';
    up.onclick=function(e){e.stopPropagation();if(i>0){var t=O[i-1];O[i-1]=O[i];O[i]=t;sel=i-1;commit(false);}};
    var dn=document.createElement('button');dn.className='x';dn.textContent='▼';dn.title='لفوق';
    dn.onclick=function(e){e.stopPropagation();if(i<O.length-1){var t=O[i+1];O[i+1]=O[i];O[i]=t;sel=i+1;commit(false);}};
    var x=document.createElement('button');x.className='x';x.textContent='✕';
    x.onclick=function(e){e.stopPropagation();O.splice(i,1);sel=-1;commit();};
    d.appendChild(up);d.appendChild(dn);d.appendChild(x);
    if(multiSet.indexOf(i)>=0)d.classList.add('multi');
    d.onclick=function(){
      if(multiMode){
        var k=multiSet.indexOf(i);
        if(k>=0)multiSet.splice(k,1);else multiSet.push(i);
        refreshLayers();
        el('warn').textContent='محدد: '+multiSet.length+' عنصر'+(multiSet.length?' — «امسح المحدد» أو غيّر اللون من الخصائص':'');
        return;
      }
      sel=i;refresh();
    };
    L.appendChild(d);
  });
}
/* ===== تعديل أي حاجة: فكّ التصميم المستورد لأجزاء + تحديد متعدد ===== */
var multiSet=[], multiMode=false;
function clusterChunks(chunks,linkMM,minStitches){
  var n=chunks.length; if(n<=1)return chunks.slice();
  var parent=[],i,j;
  for(i=0;i<n;i++)parent[i]=i;
  function find(x){while(parent[x]!==x){parent[x]=parent[parent[x]];x=parent[x];}return x;}
  function uni(a,b){a=find(a);b=find(b);if(a!==b)parent[b]=a;}
  var bb=chunks.map(rawBBox);
  /* ١) ربط مكاني: أي جزئين قريبين (≤ linkMM) يبقوا جزء واحد */
  for(i=0;i<n;i++)for(j=i+1;j<n;j++){
    var A=bb[i],B=bb[j];
    var dx=Math.max(0,Math.max(A[0]-B[2],B[0]-A[2]));
    var dy=Math.max(0,Math.max(A[1]-B[3],B[1]-A[3]));
    if(Math.sqrt(dx*dx+dy*dy)<=linkMM)uni(i,j);
  }
  /* ٢) الأجزاء الصغيرة تتدمج مع أقرب جزء كبير */
  var sizes=chunks.map(function(c){return c.length;});
  for(i=0;i<n;i++){
    if(sizes[i]>=minStitches)continue;
    var best=-1,bd=1e18;
    for(j=0;j<n;j++){
      if(j===i||sizes[j]<minStitches)continue;
      var A2=bb[i],B2=bb[j];
      var dx2=Math.max(0,Math.max(A2[0]-B2[2],B2[0]-A2[2]));
      var dy2=Math.max(0,Math.max(A2[1]-B2[3],B2[1]-A2[3]));
      var d2=Math.sqrt(dx2*dx2+dy2*dy2);
      if(d2<bd){bd=d2;best=j;}
    }
    if(best>=0&&bd<60)uni(i,best);
  }
  var groups={},order=[];
  for(i=0;i<n;i++){var r=find(i);if(!groups[r]){groups[r]=[];order.push(r);}groups[r].push(i);}
  return order.map(function(r){
    var sub=[];
    groups[r].forEach(function(k){sub=sub.concat(chunks[k]);});
    return sub;
  });
}
function partColor(sub,o,idx){
  var cnt={},best=null,bn=0;
  for(var k=0;k<sub.length;k++){var c=sub[k].c;if(!c)continue;cnt[c]=(cnt[c]||0)+1;if(cnt[c]>bn){bn=cnt[c];best=c;}}
  if(best)return best;
  return (o&&o.color)||PAL[idx%PAL.length];
}
function densityGroups(raw){
  /* DBSCAN بشبكة مكانية: الكتلة الكثيفة = شكل، النويز والكتل الصغيرة تتضم لأقرب كتلة */
  var CELL=1.2, EPS=1.6, MINPTS=25;
  var n=raw.length; if(n<50)return null;
  var grid={},key=function(x,y){return Math.floor(x/CELL)+','+Math.floor(y/CELL);};
  for(var i=0;i<n;i++){var k=key(raw[i].x,raw[i].y);(grid[k]||(grid[k]=[])).push(i);}
  function nbOf(i){
    var cx=Math.floor(raw[i].x/CELL),cy=Math.floor(raw[i].y/CELL),out=[];
    for(var dx=-1;dx<=1;dx++)for(var dy=-1;dy<=1;dy++){
      var a=grid[(cx+dx)+','+(cy+dy)];if(!a)continue;
      for(var t=0;t<a.length;t++){var j=a[t];var ddx=raw[j].x-raw[i].x,ddy=raw[j].y-raw[i].y;
        if(ddx*ddx+ddy*ddy<=EPS*EPS)out.push(j);}
    }
    return out;
  }
  var lab=new Int8Array(n), seen=new Uint8Array(n), cl=[];
  for(var i2=0;i2<n;i2++){lab[i2]=-1;}
  for(var a2=0;a2<n;a2++){
    if(seen[a2])continue;
    var nb=nbOf(a2); seen[a2]=1;
    if(nb.length<MINPTS){lab[a2]=-2;continue;}
    var cid=cl.length, cur=[a2]; lab[a2]=cid;
    var stack=nb.slice();
    while(stack.length){
      var q=stack.pop();
      if(lab[q]===-2){lab[q]=cid;}
      if(seen[q]){continue;}
      seen[q]=1; lab[q]=cid;
      var nb2=nbOf(q);
      if(nb2.length>=MINPTS)for(var u=0;u<nb2.length;u++)if(!seen[nb2[u]])stack.push(nb2[u]);
    }
    cl.push(cid);
  }
  var groups=[];
  cl.forEach(function(){groups.push([]);});
  var noise=[];
  for(var i3=0;i3<n;i3++){
    var l=lab[i3];
    if(l>=0&&groups[l])groups[l].push(raw[i3]); else noise.push(raw[i3]);
  }
  groups=groups.filter(function(g){return g.length;});
  if(!groups.length)return null;
  /* الكتل الصغيرة والنويز: تتضم لأقرب كتلة كبيرة */
  var big=groups.filter(function(g){return g.length>=MINPTS*2;});
  if(!big.length)big=groups.slice();
  var small=groups.filter(function(g){return g.length<MINPTS*2;});
  small.forEach(function(g){noise=noise.concat(g);});
  if(noise.length){
    var bbBig=big.map(rawBBox);
    var buckets={};
    noise.forEach(function(pt){
      var bj=-1,bd=1e18;
      for(var u2=0;u2<big.length;u2++){
        var B=bbBig[u2];
        var dx2=Math.max(0,Math.max(B[0]-pt.x,pt.x-B[2]));
        var dy2=Math.max(0,Math.max(B[1]-pt.y,pt.y-B[3]));
        var d2=dx2*dx2+dy2*dy2;
        if(d2<bd){bd=d2;bj=u2;}
      }
      if(bj<0)bj=0;
      (buckets[bj]||(buckets[bj]=[])).push(pt);
    });
    Object.keys(buckets).forEach(function(k){big[+k]=big[+k].concat(buckets[k]);});
  }
  return big.length>1?big:null;
}
function baseName(n){
  if(!n)return '';
  var b=String(n).replace(/\.(dst|dsb|pes|jef)$/i,'');
  var m=b.match(/^(\d{4,})/);
  if(m)b=m[1];
  return b.length>14?b.slice(0,14):b;
}
function densityParts(o,raw,sx,sy,cx,cy,ca,sa){
  var dg2=densityGroups(raw);
  if(!dg2||dg2.length<2)return null;
  var TGT=5, guard=0;
  function bd(A,B){
    var dx=Math.max(0,Math.max(A[0]-B[2],B[0]-A[2]));
    var dy=Math.max(0,Math.max(A[1]-B[3],B[1]-A[3]));
    return dx*dx+dy*dy;
  }
  while(dg2.length>TGT&&guard<300){
    guard++;
    var boxes=dg2.map(rawBBox);
    var si=0;
    for(var q=1;q<dg2.length;q++)if(dg2[q].length<dg2[si].length)si=q;
    var nj=-1,nd=1e18;
    for(var u=0;u<dg2.length;u++){
      if(u===si)continue;
      var d=bd(boxes[si],boxes[u]);
      if(d<nd){nd=d;nj=u;}
    }
    if(nj<0)break;
    dg2[si]=dg2[si].concat(dg2[nj]);
    dg2.splice(nj,1);
  }
  var dp=[];
  dg2.forEach(function(g2,gi){
    var b2=rawBBox(g2);
    var mx2=(b2[0]+b2[2])/2,my2=(b2[1]+b2[3])/2;
    var X2=(mx2-cx)*sx,Y2=(my2-cy)*sy;
    dp.push({type:'import',raw:g2,
      x:Math.round((o.x+X2*ca-Y2*sa)*10)/10,
      y:Math.round((o.y+X2*sa+Y2*ca)*10)/10,
      w:Math.max(0.5,(b2[2]-b2[0])*sx),h:Math.max(0.5,(b2[3]-b2[1])*sy),
      rot:o.rot||0,color:partColor(g2,o,gi),stitch:'import',
      name:(baseName(o.name)||'شكل')+' · '+(gi+1)});
  });
  return dp;
}
function partsFromImportObj(o,maxParts){
  if(!o||!o.raw||!o.raw.length)return null;
  /* ١) الفصل بالألوان الأول: كل لون خيط = عنصر، بلونه الحقيقي */
  var _cols={},_ord=[];
  for(var _i=0;_i<o.raw.length;_i++){
    var _k=o.raw[_i].c||'';
    if(!_cols[_k]){_cols[_k]=[];_ord.push(_k);}
    _cols[_k].push(o.raw[_i]);
  }
  if(_ord.length>1){
    var _out=[];
    for(var _j=0;_j<_ord.length;_j++){
      var _sub=Object.assign({},o,{raw:_cols[_ord[_j]],color:_ord[_j]||o.color});
      var _ps=partsFromImportObj(_sub,maxParts);
      if(_ps&&_ps.length){_ps.forEach(function(pp){pp.color=_sub.color;});_out=_out.concat(_ps);}
      else{
        var _bb=rawBBox(_sub.raw);
        _out.push({type:'import',raw:_sub.raw,x:o.x,y:o.y,
          w:Math.max(0.5,o.w*((_bb[2]-_bb[0])/Math.max(0.01,(rawBBox(o.raw)[2]-rawBBox(o.raw)[0])))),
          h:Math.max(0.5,o.h*((_bb[3]-_bb[1])/Math.max(0.01,(rawBBox(o.raw)[3]-rawBBox(o.raw)[1])))),
          rot:o.rot||0,color:_sub.color,stitch:'import',name:'لون '+(o.raw.length&&_sub.raw.length?_ord[_j]:'')});
      }
    }
    if(_out.length>1)return _out;
  }
  var raw=o.raw, b=rawBBox(raw);
  var bw=Math.max(0.01,b[2]-b[0]), bh=Math.max(0.01,b[3]-b[1]);
  var sx=o.w/bw, sy=o.h/bh, cx=(b[0]+b[2])/2, cy=(b[1]+b[3])/2;
  var rad=(o.rot||0)*Math.PI/180, ca=Math.cos(rad), sa=Math.sin(rad);
  /* نقسم عند القفزات (تغيير لون/خيط) */
  var chunks=[], cur=[];
  for(var i=0;i<raw.length;i++){
    var pt=raw[i], prev=i?raw[i-1]:null;
    var far=prev?(Math.abs(pt.x-prev.x)>1.6||Math.abs(pt.y-prev.y)>1.6):false;
    if(i>0&&(pt.jump||far)&&cur.length){chunks.push(cur);cur=[];}
    cur.push(pt);
  }
  if(cur.length)chunks.push(cur);
  if(chunks.length<2){
    var _dp=densityParts(o,raw,sx,sy,cx,cy,ca,sa);
    if(_dp&&_dp.length>1)return _dp;
    return null;
  }
  /* خطوط الوصل: أي مقطع طويل ومستقيم تقريبًا (طول المسار ≈ قطر الإطار) ده ترحيل خيط
     مش شكل — بيتضم لأقرب مقطع حقيقي */
  var tflag=[];
  for(var ci=0;ci<chunks.length;ci++){
    var c=chunks[ci]; tflag[ci]=0;
    if(c.length<3)continue;
    var L=0;
    for(var ck=1;ck<c.length;ck++)L+=Math.hypot(c[ck].x-c[ck-1].x,c[ck].y-c[ck-1].y);
    var cb=rawBBox(c), dg=Math.hypot(cb[2]-cb[0],cb[3]-cb[1]);
    if(dg>12&&L/Math.max(0.01,dg)<1.7)tflag[ci]=1;
  }
  var anyT=tflag.indexOf(1)>=0;
  if(anyT){
    for(var ti=0;ti<chunks.length;ti++){
      if(!tflag[ti])continue;
      var tb=rawBBox(chunks[ti]),bj=-1,bdd=1e18;
      for(var tj=0;tj<chunks.length;tj++){
        if(tj===ti||tflag[tj])continue;
        var A3=rawBBox(chunks[tj]);
        var dx3=Math.max(0,Math.max(A3[0]-tb[2],tb[0]-A3[2]));
        var dy3=Math.max(0,Math.max(A3[1]-tb[3],tb[1]-A3[3]));
        var dd3=dx3*dx3+dy3*dy3;
        if(dd3<bdd){bdd=dd3;bj=tj;}
      }
      if(bj>=0)chunks[bj]=chunks[bj].concat(chunks[ti]);
      chunks[ti]=[];
    }
    chunks=chunks.filter(function(c){return c.length;});
  }
  var minSt=Math.max(20,Math.round(raw.length*0.004));
  var groups=clusterChunks(chunks,2.5,minSt);
  /* خطوط الوصل: أجزاء مساحتها الفعلية شبه فاضية (خط رفيع بيعدّي على التصميم)
     مش عناصر — غرزها تتوزع على أقرب عنصر حقيقي */
  function rawChunks(rr){
    var out=[],cur=[];
    for(var k=0;k<rr.length;k++){
      var q=rr[k],pv=k?rr[k-1]:null;
      var fr=pv?(Math.abs(q.x-pv.x)>1.6||Math.abs(q.y-pv.y)>1.6):false;
      if(k>0&&(q.jump||fr)&&cur.length){out.push(cur);cur=[];}
      cur.push(q);
    }
    if(cur.length)out.push(cur);
    return out;
  }
  function cover(sub){
    var cells={},bb=rawBBox(sub);
    for(var k=0;k<sub.length;k++)cells[Math.round(sub[k].x)+','+Math.round(sub[k].y)]=1;
    var ar=Math.max(0.01,(bb[2]-bb[0])*(bb[3]-bb[1]));
    return Object.keys(cells).length/ar;
  }
  var real=[],travel=[];
  groups.forEach(function(g){
    if(g.length>=40&&cover(g)<0.03)travel.push(g);else real.push(g);
  });
  if(travel.length&&real.length>=2){
    travel.forEach(function(tg){
      rawChunks(tg).forEach(function(sc){
        if(sc.length<3)return;
        var sb=rawBBox(sc),bj=-1,bd=1e18;
        for(var u=0;u<real.length;u++){
          var A2=real[u]?rawBBox(real[u]):null;if(!A2)continue;
          var dx=Math.max(0,Math.max(A2[0]-sb[2],sb[0]-A2[2]));
          var dy=Math.max(0,Math.max(A2[1]-sb[3],sb[1]-A2[3]));
          var dd=dx*dx+dy*dy;
          if(dd<bd){bd=dd;bj=u;}
        }
        if(bj>=0)real[bj]=real[bj].concat(sc);
      });
    });
    groups=real;
  }
  var TARGET=5, guard=0;
  /* ندمج دايمًا أصغر جزء في أقرب جزء ليه — كده مفيش أجزاء يتيمة بغرزة واحدة */
  function bdist(A,B){
    var dx=Math.max(0,Math.max(A[0]-B[2],B[0]-A[2]));
    var dy=Math.max(0,Math.max(A[1]-B[3],B[1]-A[3]));
    return Math.sqrt(dx*dx+dy*dy);
  }
  while(groups.length>TARGET&&guard<400){
    guard++;
    var boxes=groups.map(rawBBox), sizes=groups.map(function(g){return g.length;});
    var si=0; for(var q=1;q<sizes.length;q++)if(sizes[q]<sizes[si])si=q;
    var nj=-1,nd=1e18;
    for(var q2=0;q2<groups.length;q2++){
      if(q2===si)continue;
      var d=bdist(boxes[si],boxes[q2]);
      if(d<nd){nd=d;nj=q2;}
    }
    if(nj<0)break;
    groups[si]=groups[si].concat(groups[nj]);
    groups.splice(nj,1);
  }
  /* أي جزء صغير فاضل يتشفط في أقرب جزء كبير */
  var changed=true,pass=0;
  while(changed&&pass<6){
    changed=false;pass++;
    var bx=groups.map(rawBBox);
    for(var t=0;t<groups.length;t++){
      if(groups[t].length>=minSt)continue;
      var bj=-1,bdd=1e18;
      for(var u=0;u<groups.length;u++){
        if(u===t||groups[u].length<minSt)continue;
        var dd=bdist(bx[t],bx[u]);
        if(dd<bdd){bdd=dd;bj=u;}
      }
      if(bj>=0){groups[bj]=groups[bj].concat(groups[t]);groups.splice(t,1);changed=true;break;}
    }
  }
  var parts=[];
  groups.forEach(function(sub){
    if(!sub.length)return;
    var bb=rawBBox(sub);
    var mx=(bb[0]+bb[2])/2, my=(bb[1]+bb[3])/2;
    var X=(mx-cx)*sx, Y=(my-cy)*sy;
    parts.push({
      type:'import',raw:sub,
      x:Math.round((o.x+X*ca-Y*sa)*10)/10,
      y:Math.round((o.y+X*sa+Y*ca)*10)/10,
      w:Math.max(0.5,(bb[2]-bb[0])*sx), h:Math.max(0.5,(bb[3]-bb[1])*sy),
      rot:o.rot||0, color:partColor(sub,o,parts.length), stitch:'import',
      name:(baseName(o.name)||'شكل')+' · '+(parts.length+1)
    });
  });
  if(parts.length<2){
    var _dp2=densityParts(o,raw,sx,sy,cx,cy,ca,sa);
    if(_dp2&&_dp2.length>1)return _dp2;
    return null;
  }
  return parts;
}
function explodeImport(){
  if(sel<0||!O[sel]){el('warn').textContent='اختار التصميم المستورد الأول';return false;}
  var o=O[sel];
  if(!o.raw||!o.raw.length){el('warn').textContent='العنصر ده مش تصميم مستورد (مفيش غرز خام)';return false;}
  var parts=partsFromImportObj(o,30);
  if(!parts){el('warn').textContent='التصميم كتلة واحدة — مفيش أجزاء تتفك';return false;}
  pushUndo();
  O.splice(sel,1);
  parts.forEach(function(pp){O.push(pp);});
  sel=O.length-parts.length;
  multiSet=[];multiMode=false;
  commit();
  el('warn').textContent='اتفكّ لـ'+parts.length+' جزء — كل جزء بيتحدد ويتحرك ويتلوّن لوحده';
  if(window.libDiag)libDiag('فكّ تصميم: '+parts.length+' جزء');
  return true;
}
function multiToggle(){
  multiMode=!multiMode;
  if(!multiMode)multiSet=[];
  refreshLayers();
  el('warn').textContent=multiMode?'وضع التحديد المتعدد شغال — دوس على العناصر اللي عايزها':'التحديد المتعدد اتقفل';
}
function multiDelete(){
  if(!multiSet.length){el('warn').textContent='مفيش عناصر محددة';return;}
  pushUndo();
  var keep=O.filter(function(o,i){return multiSet.indexOf(i)<0;});
  var n=O.length-keep.length;
  O=keep;sel=-1;multiSet=[];multiMode=false;
  commit();
  el('warn').textContent='اتمسح '+n+' عنصر';
}
function multiColor(c){
  if(!multiSet.length)return;
  pushUndo();
  multiSet.forEach(function(i){if(O[i])O[i].color=c;});
  commit();
  el('warn').textContent='اللون اتغيّر في '+multiSet.length+' عنصر';
}
window.TZEDIT={explode:explodeImport,multiToggle:multiToggle,multiDelete:multiDelete};
['explodeBtn','multiBtn','multiDel'].forEach(function(id){var b=el(id);if(!b)return;
  b.onclick=function(e){e.preventDefault();e.stopPropagation();
    if(id==='explodeBtn')explodeImport();
    else if(id==='multiBtn')multiToggle();
    else multiDelete();
  };
});
/* تغيير اللون بيطبّق على المحدد المتعدد كمان */
setTimeout(function(){
  var pc=el('p_color');
  if(pc)pc.addEventListener('change',function(){ if(multiSet.length)multiColor(pc.value); },true);
},1500);
function refresh(){refreshProps();refreshLayers();draw();try{autoSave();}catch(e){}}
/* ---------- تراجع ---------- */
function snap(){return JSON.stringify({o:O,s:sel});}
/* ---------- حفظ تلقائي: يرجّع آخر تصميم لو الصفحة اتقفلت/اتعملها ريفريش (iOS) ---------- */
var _autoT=null;
function autoSave(){
  if(window.__noAuto)return;
  if(_autoT)clearTimeout(_autoT);
  _autoT=setTimeout(function(){
    try{
      var hasReal=O.some(function(o){return o.type!=='text'||(o.text&&o.text!=='محمد');});
      if(!hasReal)return;
      localStorage.setItem('tz_auto',JSON.stringify({o:O,hoop:{w:HOOP.w,h:HOOP.h},ts:Date.now()}));
    }catch(e){}
  },900);
}
/* أي سحب/تحجيم/تدوير بيعدّل التصميم من غير refresh — بنحفظ بعد ما الصباع يتشال */
document.addEventListener('pointerup',function(){try{autoSave();}catch(e){}});
function autoRestore(){
  try{
    var raw=localStorage.getItem('tz_auto');if(!raw)return false;
    var d=JSON.parse(raw);if(!d||!d.o||!d.o.length)return false;
    if(d.ts&&Date.now()-d.ts>7*24*3600*1000)return false;
    window.__noAuto=true;
    O=d.o; sel=O.length-1;
    if(d.hoop&&d.hoop.w){HOOP={w:d.hoop.w,h:d.hoop.h};}
    refresh();
    window.__noAuto=false;
    el('warn').textContent='اترجّع آخر تصميم تلقائي — لو مش عايزه امسح العناصر من 🗑 أو احفظ تصميم جديد.';
    return true;
  }catch(e){return false;}
}
function updateUndoBtns(){
  var u=el('undo'),r=el('redo');
  if(u){u.disabled=!undoStack.length;u.style.opacity=undoStack.length?'1':'.4';}
  if(r){r.disabled=!redoStack.length;r.style.opacity=redoStack.length?'1':'.4';}
}
window.updateUndoBtns=updateUndoBtns;
function pushUndo(){undoStack.push(snap());if(undoStack.length>60)undoStack.shift();redoStack=[];updateUndoBtns();}
function commit(record){ if(record!==false){} draw();refreshProps();refreshLayers(); }
function restore(s){var d=JSON.parse(s);O=d.o;sel=d.s;refresh();}
el('undo').onclick=function(){if(!undoStack.length)return;redoStack.push(snap());restore(undoStack.pop());updateUndoBtns();};
el('redo').onclick=function(){if(!redoStack.length)return;undoStack.push(snap());restore(redoStack.pop());updateUndoBtns();};
/* ---------- إضافة عناصر ---------- */
function normalizeTextObj(o){
  /* نخلي w/h للعنصر = أبعاد الغرز الحقيقية (مش الصندوق المحجوز) */
  if(!o||o.type!=='text')return o;
  try{
    var h=Math.max(6,o.h||40), w0=o.w, r0=o.rot;
    o.w=1e6; o.h=h; o.rot=0;
    var P=objPolys(o), b=[1e9,1e9,-1e9,-1e9];
    P.forEach(function(pp){pp.forEach(function(q){if(q[0]<b[0])b[0]=q[0];if(q[0]>b[2])b[2]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[1]>b[3])b[3]=q[1];});});
    if(b[0]<=b[2]&&(b[2]-b[0])>0.5){o.w=Math.round((b[2]-b[0])*10)/10;o.h=Math.round((b[3]-b[1])*10)/10;}
    else{o.w=w0;o.h=h;}
    o.rot=r0;
  }catch(e){}
  return o;
}
function addObj(o){pushUndo();O.push(o);sel=O.length-1;refresh();}
function freeSpot(w,h){
  var pad=6,step=8,o,i;
  for(var gy=pad;gy+h<=HOOP.h-pad;gy+=step){
    for(var gx=pad;gx+w<=HOOP.w-pad;gx+=step){
      var cx=gx+w/2,cy=gy+h/2,ok=true;
      for(i=0;i<O.length;i++){o=O[i];
        if(Math.abs(o.x-cx)<(o.w+w)/2+3&&Math.abs(o.y-cy)<(o.h+h)/2+3){ok=false;break;}
      }
      if(ok)return [Math.round(cx*10)/10,Math.round(cy*10)/10];
    }
  }
  return [Math.round(HOOP.w/2*10)/10,Math.round(HOOP.h/2*10)/10];
}
function textBBox(o){
  var b=[1e9,1e9,-1e9,-1e9];
  objPolys(o).forEach(function(p){p.forEach(function(q){if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[0]>b[2])b[2]=q[0];if(q[1]>b[3])b[3]=q[1];});});
  return b;
}
function syncUnderlays(){
  O.forEach(function(o){
    if(o.role!=='underlay'||!o._parent)return;
    var t=null;
    for(var i=0;i<O.length;i++){if(O[i]._id===o._parent){t=O[i];break;}}
    if(!t||t.type!=='text')return;
    var sig=(t.text||'')+'|'+Math.round(t.w)+'|'+Math.round(t.h)+'|'+Math.round(t.rot||0);
    if(o._sig===sig)return;
    o._sig=sig;
    var b=textBBox(t);
    o.x=(b[0]+b[2])/2;o.y=(b[1]+b[3])/2;
    o.w=Math.max(10,(b[2]-b[0])*1.25);o.h=Math.max(10,(b[3]-b[1])*1.9);o.rot=t.rot||0;
    o._w0=o.w;o._h0=o.h;
  });
}
function newUnderlay(){
  var t=activeTextObj();
  if(!t){el('warn').textContent='اختار الاسم الأول بعدين اضغط «خلفية للاسم»';return;}
  if(!t._id)t._id='t'+Math.random().toString(36).slice(2,8);
  pushUndo();
  var b=textBBox(t);
  var o={type:'shape',shape:'circle',x:(b[0]+b[2])/2,y:(b[1]+b[3])/2,
         w:Math.max(10,Math.round((b[2]-b[0])*1.25)),h:Math.max(10,Math.round((b[3]-b[1])*1.9)),
         rot:t.rot||0,color:PAL[5],stitch:'fill',density:0.6,angle:0,role:'underlay',_parent:t._id};
  var idx=O.indexOf(t);
  O.splice(idx<0?0:idx,0,o);
  sel=O.indexOf(o);
  refresh();
  el('warn').textContent='خلفية تحت الاسم — غيّر لونها من لوحة الألوان، ولو كبّرت الاسم هتكبر معاه';
}
function newText(t){
  var sp=freeSpot(100,36);
  addObj({type:'text',text:t||'اسمك',x:sp[0],y:sp[1],w:100,h:36,rot:0,color:PAL[1],stitch:'fill',density:0.45,angle:0});
}
var IMG={data:null,w:0,h:0,obj:null};

/* ===== استيراد الصور: معالجة في Worker + سبينر + سقف للغرز ===== */
var IMGWORKER=null, IMGJOB=0, IMGPENDING=null;
var MOBILE=/iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent||'');
var WORKMAX=MOBILE?170:200;          /* مقاس العمل: أصغر على الموبايل = تحليل أسرع */
var MAXPTS=MOBILE?3600:5200;         /* سقف النقاط قبل التبسيط */
var MAXSTITCH=MOBILE?20000:30000;    /* سقف الغرز */
var MAXLOOPS=MOBILE?24:40;           /* سقف المسارات */
function nowMs(){return (window.performance&&performance.now)?performance.now():Date.now();}
function imgProg(pct,txt){
  var w=document.getElementById('imgProgWrap');
  if(!w){
    w=document.createElement('div');w.id='imgProgWrap';
    w.style.cssText='position:fixed;left:50%;top:46%;transform:translate(-50%,-50%);z-index:9999;background:#0b1422f2;border:1px solid #24344f;border-radius:14px;padding:12px 14px;width:min(76vw,300px);display:none;box-shadow:0 8px 30px #0007';
    w.innerHTML='<div id="imgProgTxt" style="color:#fff;font:600 14px system-ui,sans-serif;margin-bottom:8px;text-align:center">بشتغل…</div><div style="height:9px;background:#1b2942;border-radius:99px;overflow:hidden"><div id="imgProgBar" style="height:100%;width:2%;background:linear-gradient(90deg,#ffd35c,#f0a020);border-radius:99px;transition:width .18s ease"></div></div>';
    document.body.appendChild(w);
  }
  var b=document.getElementById('imgProgBar'),t=document.getElementById('imgProgTxt');
  if(pct===false){w.style.display='none';if(window.__progT){clearTimeout(window.__progT);window.__progT=null;}return;}
  if(window.__progT)clearTimeout(window.__progT);
  window.__progT=setTimeout(function(){
    /* ممنوع شريط يفضل معلّق أكتر من ١٠ ثواني */
    imgProg(false);
    el('warn').textContent='العملية خدت وقت طويل ووقف عرض التقدم — لو مفيش نتيجة جرّب صورة أصغر أو أوضح.';
  },10000);
  w.style.display='block';
  if(b)b.style.width=Math.max(2,Math.min(100,pct||0))+'%';
  if(t)t.textContent=(txt||'بشتغل…')+'  '+Math.round(pct||0)+'%';
}
function imgSpin(on,txt){
  var s=document.getElementById('imgSpin');
  if(!s){
    s=document.createElement('div');s.id='imgSpin';
    s.style.cssText='position:fixed;left:50%;top:46%;transform:translate(-50%,-50%);z-index:9999;background:#0b1422ee;color:#fff;border:1px solid #24344f;border-radius:14px;padding:14px 18px;font:600 14px system-ui,sans-serif;display:none;box-shadow:0 8px 30px #0007';
    s.innerHTML='<span style="display:inline-block;width:14px;height:14px;border:2px solid #ffffff55;border-top-color:#ffd35c;border-radius:50%;vertical-align:-2px;margin-inline-end:8px" class="sp"></span><span id="imgSpinTxt">بشتغل…</span>';
    document.body.appendChild(s);
    var st=document.createElement('style');st.textContent='#imgSpin .sp{animation:imgspin .8s linear infinite}@keyframes imgspin{to{transform:rotate(360deg)}}';
    document.head.appendChild(st);
  }
  var t=document.getElementById('imgSpinTxt');
  if(t&&txt)t.textContent=txt;
  s.style.display=on?'block':'none';
}
function imgWorker(){
  if(IMGWORKER)return IMGWORKER;
  try{IMGWORKER=new Worker('imgworker.js?v=165');}catch(e){IMGWORKER=null;}
  return IMGWORKER;
}
function decimatePolys(res,maxPts){
  /* تبسيط سريع: نشيل نقط من المسارات الطويلة لحد ما العدد ينزل تحت السقف */
  var polys=(res.polys||[]).map(function(p){return p.slice();});
  var pts=0;polys.forEach(function(p){pts+=p.length;});
  var step=1;
  while(pts>maxPts&&step<16){
    step*=2;
    polys=polys.map(function(p){
      if(p.length<8)return p;
      var out=[];for(var i=0;i<p.length;i+=step)out.push(p[i]);
      if(out.length>2&&(out[out.length-1][0]!==p[p.length-1][0]||out[out.length-1][1]!==p[p.length-1][1]))out.push(p[p.length-1]);
      return out;
    });
    pts=0;polys.forEach(function(p){pts+=p.length;});
  }
  return {polys:polys,loops:res.loops,pts:pts,decimated:step};
}
function simplifyLoop(k,eps,opts,cb){
  if(k>=4){cb(null);return;}
  var next=eps*1.8;
  imgSpin(true,'ببسّط التفاصيل…');
  traceAsync(IMG.data,IMG.w,IMG.h,{threshold:opts.threshold,targetMM:opts.targetMM,eps:next,maxLoops:opts.maxLoops,invert:opts.invert},function(err,res){
    if(err||!res){cb(null);return;}
    if(res.pts&&res.pts>MAXPTS){simplifyLoop(k+1,next,opts,cb);return;}
    imgSpin(false);cb(res);
  });
}
function workerPing(wk){
  /* اختبار سريع: لو الـWorker مش بيرد (سفاري/iOS) منستخدمهوش من الأساس */
  return new Promise(function(res){
    var t=setTimeout(function(){res(false);},2500);
    try{
      var w2=new Worker(wk.url||'imgworker.js?v=164');
      w2.onmessage=function(e){if(e.data&&e.data.pong){clearTimeout(t);try{w2.terminate();}catch(_){}res(true);}};
      w2.onerror=function(){clearTimeout(t);try{w2.terminate();}catch(_){}res(false);};
      w2.postMessage({id:0,ping:true});
    }catch(e){clearTimeout(t);res(false);}
  });
}
function traceAsync(data,w,h,opts,cb,onStage){
  var wk=imgWorker();
  if(!wk){
    /* مفيش Worker خالص (متصفح قديم أو Safari رفض التحميل) — بنروح للمسار الاحتياطي المحدود */
    cb({code:'noworker',message:'الـWorker مش متاح على المتصفح ده'},null);return;
  }
  var id=++IMGJOB;
  IMGPENDING=id;
  var done=false,to=setTimeout(function(){
    if(done)return; done=true;
    try{wk.terminate();}catch(e){}
    IMGWORKER=null;   /* منستخدمهوش تاني في الجلسة دي */
    cb({code:'timeout',message:'التحليل في الخلفية مش بيرد'},null);
  },8000);
  wk.onerror=function(ev){
    if(done)return; done=true; clearTimeout(to);
    IMGWORKER=null;
    cb({code:'worker',message:(ev&&ev.message)||'خطأ في الـWorker'},null);
  };
  wk.onmessage=function(e){
    var d=e.data||{};
    if(d.id!==IMGPENDING)return;
    if(d.stage){if(onStage)onStage(d.pct||40,d.stage);return;}
    if(done)return;
    done=true; clearTimeout(to);
    if(!d.ok){cb({code:'worker',message:d.error||'فشل التحليل'},null);return;}
    cb(null,{polys:d.polys,loops:d.loops,pts:d.pts});
  };
  try{
    var copy=new Uint8ClampedArray(data);
    wk.postMessage({id:id,data:copy,w:w,h:h,opts:opts},[copy.buffer]);
  }catch(err){
    if(done)return; done=true; clearTimeout(to);
    IMGWORKER=null;
    cb({code:'post',message:(err&&err.message)||'postMessage فشل'},null);
  }
}
/* مسار احتياطي مضمون: تصغير جامد + تتبع بسيط جدًا — أحسن من التعليق */
function syncFallbackTrace(reason){
  var MAXS=MOBILE?130:150, cap=8000;
  imgProg(55,'مسار احتياطي — تصغير شديد…');
  try{
    var sc=Math.min(1,MAXS/Math.max(IMG.w,IMG.h));
    var w2=Math.max(8,Math.round(IMG.w*sc)), h2=Math.max(8,Math.round(IMG.h*sc));
    var c=document.createElement('canvas');c.width=w2;c.height=h2;
    var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w2,h2);
    try{g.filter='blur(2.2px)';}catch(e){}
    g.drawImage(IMG.src,0,0,w2,h2);
    var d=null;try{d=g.getImageData(0,0,w2,h2).data;}catch(e){}
    if(!d)throw new Error('مش قادر أقرا الصورة');
    var r=Emb.imageToPolys(d,w2,h2,{threshold:'auto',targetMM:80,eps:3.2,maxLoops:10});
    if(!r||!r.polys||!r.polys.length)throw new Error('مفيش خطوط');
    var pts=0;r.polys.forEach(function(pp){pts+=pp.length;});
    if(pts>1400)r=decimatePolys(r,1400);
    IMG.fbCap=cap;
    finishTrace(r);
    IMG.fbCap=0;
    el('warn').textContent='التحليل في الخلفية مش شغال على المتصفح ده ('+(reason||'سبب غير معروف')+') — استوردت نسخة مبسّطة بحوالي '+objStitches(IMG.obj).length+' غرزة. لو الشكل مش واضح جرّب صورة أصغر.';
  }catch(e){
    imgProg(false);
    el('warn').textContent='مش قادر أستورد الصورة على المتصفح ده — جرّب صورة أصغر أو استخدم كروم. ('+((e&&e.message)||'سبب غير معروف')+')';
  }
}
function retraceImg(){
  if(!IMG.data){el('warn').textContent='استورد صورة الأول';return;}
  var thrV=parseInt((el('imgThr')&&el('imgThr').value)||0,10);
  /* 0 أو 128 = تلقائي (بيعرف الشكل حتى لو فاتح قوي)، وأي قيمة تانية = يدوي */
  var thr=(!thrV||thrV===128)?'auto':thrV;
  if(thr!=='auto'&&el('imgInv')&&el('imgInv').checked)thr=255-thr;
  var eps=parseFloat((el('imgEps')&&el('imgEps').value)||2.2);
  var loops=parseInt((el('imgLoops')&&el('imgLoops').value)||MAXLOOPS,10);
  if(MOBILE)loops=Math.min(loops,MAXLOOPS);
  var invFlag=(el('imgInv')&&el('imgInv').checked)?true:((IMG.inv===true)?true:false);
  var opts={threshold:thr,targetMM:80,eps:eps,maxLoops:loops,invert:(thr==='auto'&&!invFlag)?undefined:invFlag};
  imgProg(12,'بحلّل الصورة…');
  el('warn').textContent='بحلّل الصورة…';
  var t0=nowMs();
  setTimeout(function(){
    traceAsync(IMG.data,IMG.w,IMG.h,opts,function(err,res){
      if(err||!res){
        imgSpin(false);
        syncFallbackTrace(err&&(err.message||err.code));
        return;
      }
      if(!res.polys||!res.polys.length){imgSpin(false);imgProg(false);el('warn').textContent='مفيش خطوط واضحة — جرّب تغيّر الحدّة أو تعكس الألوان';return;}
      imgProg(62,'ببسّط الخط…');
      /* سقف للنقاط قبل حساب الغرز */
      if(res.pts&&res.pts>MAXPTS)res=decimatePolys(res,MAXPTS);
      /* صورة بسيطة (شعار/اسم): مسارات قليلة — نعيد التحليل بمقاس أكبر عشان الحروف تبان نضيفة */
      function afterBig(r){
        window.__imgTraceMs=Math.round(nowMs()-t0);

        imgProg(78,'بحسب الغرز…');
        setTimeout(function(){imgSpin(false);finishTrace(r);},16);
      }
      if((res.polys||[]).length<=24&&IMG.w<(MOBILE?300:380)){
        var big=MOBILE?300:Math.min(420,Math.max(IMG.w,380));
        var sc2=big/Math.max(IMG.w,IMG.h), w2=Math.max(8,Math.round(IMG.w*sc2)), h2=Math.max(8,Math.round(IMG.h*sc2));
        var c2=document.createElement('canvas');c2.width=w2;c2.height=h2;
        var g2=c2.getContext('2d');g2.fillStyle='#fff';g2.fillRect(0,0,w2,h2);
        try{g2.filter='blur(0.8px)';}catch(e){}
        g2.drawImage(IMG.src,0,0,w2,h2);
        var d2=null;try{d2=g2.getImageData(0,0,w2,h2).data;}catch(e){}
        if(!d2){afterBig(res);return;}
        imgProg(70,'بدقة أعلى…');
        traceAsync(d2,w2,h2,{threshold:thr,targetMM:80,eps:Math.max(1.2,eps*0.8),maxLoops:loops,invert:opts.invert},function(e2,r2){
          var p2=0;((r2&&r2.polys)||[]).forEach(function(p){p2+=p.length;});
          if(!e2&&r2&&r2.polys&&r2.polys.length&&p2<=MAXPTS*1.6){r2.pts=p2;res=r2;}
          afterBig(res);
        },function(pct,txt){imgProg(pct,txt);});
      } else afterBig(res);
    },function(pct,txt){imgProg(pct,txt);});
  },20);
}

/* ---------- تنعيم الزوايا بالأداة (مش شريط) ---------- */
function roundCorner(prev,cur,next,r,segs){
  var v1=[prev[0]-cur[0],prev[1]-cur[1]], v2=[next[0]-cur[0],next[1]-cur[1]];
  var l1=Math.hypot(v1[0],v1[1])||1e-6, l2=Math.hypot(v2[0],v2[1])||1e-6;
  var d=Math.min(r,l1*0.45,l2*0.45);
  if(d<=0.01)return [cur];
  var p1=[cur[0]+v1[0]/l1*d,cur[1]+v1[1]/l1*d], p2=[cur[0]+v2[0]/l2*d,cur[1]+v2[1]/l2*d];
  var N=segs||6, out=[];
  for(var i=0;i<=N;i++){
    var t=i/N, mt=1-t;
    out.push([mt*mt*p1[0]+2*mt*t*cur[0]+t*t*p2[0], mt*mt*p1[1]+2*mt*t*cur[1]+t*t*p2[1]]);
  }
  return out;
}
function applyRounds(base,rounds){
  if(!base)return [];
  return base.map(function(p,pi){
    var rr=(rounds&&rounds[pi])||null;
    if(!rr||!p.length)return p.slice();
    var out=[], n=p.length;
    for(var i=0;i<n;i++){
      var r=rr[i]||0;
      if(r>0&&n>2){
        var prev=p[(i-1+n)%n], next=p[(i+1)%n];
        var arc=roundCorner(prev,p[i],next,r,6);
        for(var k=0;k<arc.length;k++)out.push(arc[k]);
      }else out.push(p[i]);
    }
    return out;
  });
}
function defaultRoundRadius(o,pi,vi){
  var p=o.basePolys[pi], n=p.length;
  var a=p[(vi-1+n)%n], b=p[(vi+1)%n], c=p[vi];
  var l1=Math.hypot(a[0]-c[0],a[1]-c[1]), l2=Math.hypot(b[0]-c[0],b[1]-c[1]);
  return Math.max(0.6,Math.min(l1,l2)*0.10);   /* ١٠٪ من الضلع */
}
function nearestVertexScreen(o,pp,maxPx){
  if(!o)return null;
  var src=o.basePolys||o.polys;
  if(!src)return null;
  var best=null,bd=maxPx*maxPx;
  src.forEach(function(p,pi){
    p.forEach(function(q,vi){
      var s=toScreen(o.x+q[0],o.y+q[1]);
      var d=(s[0]-pp[0])*(s[0]-pp[0])+(s[1]-pp[1])*(s[1]-pp[1]);
      if(d<bd){bd=d;best={pi:pi,vi:vi};}
    });
  });
  return best;
}
function vertexIndexMap(o,pi,vi){
  /* مؤشر الزاوية في المسار المبني بعد التنعيم (عشان السحب الحي) */
  var rr=(o.round&&o.round[pi])||{}, idx=0;
  for(var i=0;i<vi;i++){
    var r=rr[i]||0;
    idx+=(r>0&&o.basePolys[pi].length>2)?7:1;
  }
  return idx;
}
function reRound(o){
  o.polys=applyRounds(o.basePolys,o.round);
  o._pv=(o._pv||0)+1;
  o._p2=null;
}

/* ---------- حذف الزيادات من الرسمة ---------- */
function polyBBox(p){var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;p.forEach(function(q){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]);});return [x0,y0,x1,y1];}
function segDist2(px,py,ax,ay,bx,by){
  var dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy;
  var t=l2?Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/l2)):0;
  var qx=ax+t*dx,qy=ay+t*dy;
  return (px-qx)*(px-qx)+(py-qy)*(py-qy);
}

function ERASE_R(){return Math.max(1.2,Math.min(8,20/Math.max(0.2,view.z)));}
function eraseBrushAt(o,wx,wy,rmm){
  var src=o.basePolys||o.polys; if(!src)return 0;
  var r2=rmm*rmm, removed=0, out=[];
  src.forEach(function(p){
    var keep=[];
    p.forEach(function(q){
      var dx=q[0]-wx, dy=q[1]-wy;
      if(dx*dx+dy*dy<=r2){removed++;}else keep.push(q);
    });
    if(keep.length>=3)out.push(keep);
    else removed+=keep.length;   /* المسار كله اتمسح */
  });
  if(removed){ o.basePolys=out; if(o.round)o.round={}; }
  return removed;
}
function eraseAt(o,wx,wy,maxMM){
  var src=o.basePolys||o.polys; if(!src)return null;
  var max2=maxMM*maxMM, best=null, bd=max2;
  src.forEach(function(p,pi){
    for(var i=0;i<p.length-1;i++){
      var d=segDist2(wx,wy,p[i][0],p[i][1],p[i+1][0],p[i+1][1]);
      if(d<bd){bd=d;best={pi:pi,seg:i};}
    }
  });
  if(!best)return null;
  var p=src[best.pi];
  if(p.length<=10){ src.splice(best.pi,1); return {kind:'path',n:1}; }
  /* مسار طويل: نشيل حتة صغيرة حوالين اللمسة بس */
  var a=Math.max(1,best.seg-3), b=Math.min(p.length-1,best.seg+4);
  src[best.pi]=p.slice(0,a).concat(p.slice(b));
  return {kind:'part',n:b-a};
}
function eraseInRect(o,rx0,ry0,rx1,ry1){
  /* بنشيل النقط اللي جوه المستطيل من أي مسار — مش المسار كله */
  var src=o.basePolys||o.polys; if(!src)return 0;
  var x0=Math.min(rx0,rx1),x1=Math.max(rx0,rx1),y0=Math.min(ry0,ry1),y1=Math.max(ry0,ry1);
  var out=[],removed=0;
  src.forEach(function(p){
    var keep=[];
    p.forEach(function(q){
      if(q[0]>=x0&&q[0]<=x1&&q[1]>=y0&&q[1]<=y1){removed++;}else keep.push(q);
    });
    if(keep.length>=3)out.push(keep);
    else removed+=keep.length;
  });
  if(removed){ o.basePolys=out; if(o.round)o.round={}; }
  return removed;
}
function cleanTinyPaths(o,minPts,minMM){
  var src=o.basePolys||o.polys; if(!src)return 0;
  var keep=[],removed=0;
  src.forEach(function(p){
    var bb=polyBBox(p), w=bb[2]-bb[0], h=bb[3]-bb[1];
    if(p.length<minPts||(w<minMM&&h<minMM)){removed++;}else keep.push(p);
  });
  if(removed){ o.basePolys=keep; if(o.round)o.round={}; }
  return removed;
}

function pickImgAt(wx,wy){
  var best=-1,bd=1e18;
  O.forEach(function(o,i){
    if(o.type!=='img')return;
    var dx=wx-o.x, dy=wy-o.y;
    if(Math.abs(dx)<=o.w/2+4&&Math.abs(dy)<=o.h/2+4){
      var d=dx*dx+dy*dy; if(d<bd){bd=d;best=i;}
    }
  });
  if(best<0){ O.forEach(function(o,i){ if(o.type==='img'&&best<0)best=i; }); }
  return best;
}
function ensureImgSel(pp){
  if(sel>=0&&O[sel]&&O[sel].type==='img')return sel;
  var w=toWorld(pp[0],pp[1]);
  var i=pickImgAt(w[0],w[1]);
  if(i>=0){sel=i;refresh();}
  return i;
}

/* ---------- تصدير PDF بمقاس الإطار الحقيقي ---------- */
function exportPDF(){
  try{
    var dpi=8;                                  /* 8 بكسل لكل مم ≈ 203 dpi */
    var W=Math.max(50,Math.round(HOOP.w*dpi)), H=Math.max(50,Math.round(HOOP.h*dpi));
    var c=document.createElement('canvas');c.width=W;c.height=H;
    var g=c.getContext('2d');
    g.fillStyle='#fff';g.fillRect(0,0,W,H);
    var blocks=buildBlocks(O);
    blocks.forEach(function(bl){
      g.strokeStyle=bl.color;g.lineWidth=Math.max(1,dpi*0.2);g.lineCap='round';
      g.beginPath();var up=true;
      bl.stitches.forEach(function(st){
        var x=st.x*dpi,y=st.y*dpi;
        if(st.jump||up){g.moveTo(x,y);up=false;}else{g.lineTo(x,y);}
      });
      g.stroke();
    });
    var b64=c.toDataURL('image/jpeg',0.92).split(',')[1];
    var bin=atob(b64);
    var imgBytes=new Uint8Array(bin.length);
    for(var i=0;i<bin.length;i++)imgBytes[i]=bin.charCodeAt(i);
    var pw=(HOOP.w*72/25.4).toFixed(2), ph=(HOOP.h*72/25.4).toFixed(2);
    var chunks=[],len=0;
    function put(x){
      var b=(typeof x==='string')?new Uint8Array(Array.prototype.map.call(x,function(ch){return ch.charCodeAt(0)&0xff;})):x;
      chunks.push(b);len+=b.length;
    }
    var offs={};
    put('%PDF-1.4\n');
    function obj(n,head,stream){
      offs[n]=len;
      put(n+' 0 obj\n'+head+'\n');
      if(stream){put('stream\n');put(stream);put('\nendstream\n');}
      put('endobj\n');
    }
    obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
    obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pw+' '+ph+'] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
    offs[4]=len;
    put('4 0 obj\n<< /Type /XObject /Subtype /Image /Width '+W+' /Height '+H+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+imgBytes.length+' >>\nstream\n');
    put(imgBytes);
    put('\nendstream\nendobj\n');
    var content='q '+pw+' 0 0 '+ph+' 0 0 cm /Im0 Do Q';
    obj(5,'<< /Length '+content.length+' >>',content);
    var xref=len;
    put('xref\n0 6\n0000000000 65535 f \n');
    [1,2,3,4,5].forEach(function(n){
      put(String(offs[n]).padStart(10,'0')+' 00000 n \n');
    });
    put('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF');
    var out=new Uint8Array(len),pos=0;
    chunks.forEach(function(b){out.set(b,pos);pos+=b.length;});
    var blob=new Blob([out],{type:'application/pdf'});
    var a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download=latinName(designName())+'.PDF';
    a.click();
    el('warn').textContent='نزل ملف PDF بمقاس '+Math.round(HOOP.w)+'×'+Math.round(HOOP.h)+' مم — '+blocks.length+' بلوك لون.';
  }catch(e){
    el('warn').textContent='مش قادر أعمل PDF: '+((e&&e.message)||'خطأ');
  }
}
function flipPolysY(polys){
  /* مضلعات الصورة بتيجي بإحداثيات الشاشة (Y لتحت)، والرسم بيستخدم Y لفوق — نقلبها عشان الصورة تطلع معدولة */
  return (polys||[]).map(function(p){return p.map(function(q){return [q[0],-q[1]];});});
}
/* الشعارات والخطوط الرفيعة: الحبر فيها نسبة صغيرة من المساحة — دي بتتطرّز حواف مش تعبئة */
function isLineArt(polys){
  try{
    if(!polys||!polys.length)return false;
    if(polys.length>80)return false;
    var b=[1e9,1e9,-1e9,-1e9],area=0;
    polys.forEach(function(p){
      if(p.length<3)return;
      var a=0;
      for(var i=0;i<p.length;i++){var q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1];}
      area+=Math.abs(a)/2;
      p.forEach(function(t){if(t[0]<b[0])b[0]=t[0];if(t[1]<b[1])b[1]=t[1];if(t[0]>b[2])b[2]=t[0];if(t[1]>b[3])b[3]=t[1];});
    });
    if(b[0]>b[2])return false;
    var box=Math.max(0.01,(b[2]-b[0])*(b[3]-b[1]));
    return (area/box)<0.38;
  }catch(e){return false;}
}
function imgModeSel(){return (el('imgMode')&&el('imgMode').value)||'auto';}
/* التفرقة الحقيقية: سُمك أرفع خط في الصورة — شعار بخط رفيع = حواف، نص كبير أو صورة = تعبئة */
function autoModeFor(o,polys){
  try{
    if(!polys||!polys.length)return 'fill';
    /* نسبة الحبر جوه حدود الرسم نفسه: شعار بخطوط رفيعة ≈ ٠٫١–٠٫٢،
       نص كبير أو صورة ≈ ٠٫٣ وأكثر */
    var d=IMG.data;
    if(!d||!d.length)return 'fill';
    var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,w=IMG.w,h=IMG.h,x,y,i;
    for(y=0;y<h;y++)for(x=0;x<w;x++){
      i=(y*w+x)*4;
      if(0.299*d[i]+0.587*d[i+1]+0.114*d[i+2]<128){
        if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      }
    }
    if(x0>x1)return 'fill';
    var ink=0,tot=0;
    for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++){
      i=(y*w+x)*4;tot++;
      if(0.299*d[i]+0.587*d[i+1]+0.114*d[i+2]<128)ink++;
    }
    var r=ink/Math.max(1,tot);
    /* خطوط رفيعة كتير (زخرفة، إكليل ورد، رسومات خطية) = تتبع الحدود غرزة عادية،
       مش تعبئة — التعبئة هي اللي كانت بتطلع خربشة خطوط متقاطعة */
    if(r>0.015&&r<0.22&&(polys||[]).length>80)return 'outline';
    if(r>0.015&&r<0.22){
      /* خطوط لوجو ولا حروف؟ الحروف = مسارات كتير وصغيرة ومساحتها صغيرة */
      var small=0,area=0;
      (polys||[]).forEach(function(pl){
        if(!pl||pl.length<3)return;
        var ax=1e9,ay=1e9,bx=-1e9,by=-1e9;
        pl.forEach(function(q){if(q[0]<ax)ax=q[0];if(q[0]>bx)bx=q[0];if(q[1]<ay)ay=q[1];if(q[1]>by)by=q[1];});
        var w2=bx-ax,h2=by-ay,a2=Math.abs(w2*h2);
        area+=a2;
        if(Math.min(w2,h2)<=14&&Math.max(w2,h2)<=22)small++;
      });
      var box=Math.max(1,(x1-x0)*(y1-y0));
      if((polys||[]).length>=4&&small>=Math.max(3,Math.floor((polys||[]).length*0.5))&&area/box<0.45)return 'satin';
      return 'outline';
    }
    return 'fill';
  }catch(e){return 'fill';}
}
function applyImgMode(o,polys){
  var m=imgModeSel();
  if(m==='auto')m=autoModeFor(o,polys);
  o.stitch=(m==='outline')?'running':(m==='satin'?'satin':'fill');
  o.density=(m==='outline')?0.4:(m==='satin'?0.38:0.4);
  o._pv=(o._pv||0)+1;o._p2=null;o._sbc=null;
  return m;
}
function finishTrace(res){
  res={polys:flipPolysY(res.polys),loops:res.loops,pts:res.pts};
  if(el('imgFlipY'))el('imgFlipY').checked=false;
  imgProg(90,'برسم…');
  var o=IMG.obj&&O.indexOf(IMG.obj)>=0?IMG.obj:null;
  if(o){pushUndo();o.polys=res.polys;o.basePolys=res.polys.map(function(p){return p.slice();});o.round={};o._pv=(o._pv||0)+1;}
  else{
    /* نسبة أبعاد الصورة الأصلية بتتحفظ: أطول ضلع 110 مم والتاني بنسبته */
    var long=110, asp=(IMG.w&&IMG.h)?(IMG.h/IMG.w):1, W,H;
    if(asp>=1){H=long;W=Math.max(24,Math.round(long/asp));}
    else{W=long;H=Math.max(24,Math.round(long*asp));}
    var sp=(O.length===0)?[HOOP.w/2,HOOP.h/2]:freeSpot(W,H);
    o={type:'img',polys:res.polys,x:sp[0],y:sp[1],w:W,h:H,rot:0,color:PAL[8],stitch:'fill',density:0.4,angle:0};
    IMG.obj=o; addObj(o);
  }
  var _mode=applyImgMode(o,res.polys);
  fitView(); refresh();
  var n=objStitches(o).length;
  /* سقف الغرز: لو فوق ٣٠ ألف نزوّد المسافة بين الصفوف (كثافة أقل) بدل ما نسيب الصفحة تتقل */
  var bumped=0;
  while(n>(IMG.fbCap||MAXSTITCH)&&bumped<4&&(o.density||0.4)<0.62){
    o.density=Math.round(((o.density||0.4)+0.05)*100)/100;
    bumped++;
    n=objStitches(o).length;
  }
  if(bumped){refresh();n=objStitches(o).length;}
  el('warn').textContent='الصورة: '+res.polys.length+' مسار — حوالي '+n+' غرزة — نمط: '+(_mode==='outline'?'حواف (أوت لاين)':'تعبئة')+(bumped?' (قلّلت الكثافة لـ'+o.density+' عشان الغرز تحت السقف)':'');
  imgProg(100,'تم');
  setTimeout(function(){imgProg(false);},450);
}
function importImageFile(file){
  if(!file){el('warn').textContent='مفيش صورة';return;}
  var url=URL.createObjectURL(file), img=new Image();
  img.onload=function(){
    imgProg(8,'بقرا الصورة…');
    var MAX=WORKMAX, sc=Math.min(1,MAX/Math.max(img.width,img.height));
    var w=Math.max(8,Math.round(img.width*sc)), h=Math.max(8,Math.round(img.height*sc));
    var c=document.createElement('canvas'); c.width=w; c.height=h;
    var g=c.getContext('2d');
    g.fillStyle='#fff'; g.fillRect(0,0,w,h);
    /* تنعيم خفيف قبل التحليل: بيشيل ضوضاء الصورة اللي بتولّد آلاف المسارات وبتخلي التحليل بطيء */
    try{g.filter='blur(1.6px)';}catch(e){}
    g.drawImage(img,0,0,w,h);
    try{g.filter='none';}catch(e){}
    var data;
    try{data=g.getImageData(0,0,w,h).data;}catch(e){el('warn').textContent='مش قادر أقرأ الصورة';URL.revokeObjectURL(url);return;}
    URL.revokeObjectURL(url);
    IMG.data=data;IMG.w=w;IMG.h=h;IMG.src=img;IMG.obj=null;
    retraceImg();
  };
  img.onerror=function(){el('warn').textContent='الصورة مش مقروءة';URL.revokeObjectURL(url);};
  img.src=url;
}
function newShape(s){
  var sq=freeSpot(80,80);
  addObj({type:'shape',shape:s,x:sq[0],y:sq[1],w:80,h:80,rot:0,color:PAL[0],stitch:'fill',density:0.45,angle:0});
}
/* ---------- أدوات ---------- */
document.querySelectorAll('.tool[data-tool]').forEach(function(b){
  b.onclick=function(){
    document.querySelectorAll('.tool[data-tool]').forEach(function(x){x.classList.remove('active')});
    b.classList.add('active');tool=b.dataset.tool;
    if(tool==='select'){el('warn').textContent='وضع التحديد: اضغط على أي عنصر في اللوحة لتحريكه، وعلى المربعات الزرقا لتغيير المقاس، وعلى ↻ للف. مفيش عنصر؟ استخدم T للنص أو ★ للشكل أو استورد صورة.';}
    if(tool==='text'){newText();tool='select';document.querySelector('.tool[data-tool=select]').classList.add('active');b.classList.remove('active');el('warn').textContent='اتضاف نص جديد — اكتب الاسم في خانة «الاسم» فوق.';}
    if(tool==='shape'){newShape('star');tool='select';document.querySelector('.tool[data-tool=select]').classList.add('active');b.classList.remove('active');el('warn').textContent='اتضاف شكل نجمة — غيّر نوعه من «مكتبة الأشكال» أو من خصائصه.';}
    if(tool==='eraseRect'){
      var ai2=(sel<0||!O[sel]||O[sel].type!=='img')?pickImgAt(1e9,1e9):sel;
      if(ai2>=0&&O[ai2]&&O[ai2].type==='img'){
        sel=ai2;refresh();
        el('warn').textContent='اسحب مستطيل حوالين الزيادات وارفع صباعك — اللي جوه بيتشال، و↶ بيرجّع.';
      }else{
        tool='select';
        document.querySelectorAll('.tool[data-tool]').forEach(function(x){x.classList.remove('active')});
        document.querySelector('.tool[data-tool=select]').classList.add('active');
        el('warn').textContent='مفيش صورة مستوردة — استورد صورة الأول.';
      }
    }
    if(tool==='erase'){
      var ai0=(sel<0||!O[sel]||O[sel].type!=='img')?pickImgAt(1e9,1e9):sel;
      if(ai0>=0&&O[ai0]&&O[ai0].type==='img'){
        sel=ai0;refresh();
        el('warn').textContent='دوس على أي زيادة تشيلها، أو اسحب مستطيل حوالين الزيادات وارفع صباعك — وكله قابل للتراجع.';
      }else{
        tool='select';
        document.querySelectorAll('.tool[data-tool]').forEach(function(x){x.classList.remove('active')});
        document.querySelector('.tool[data-tool=select]').classList.add('active');
        el('warn').textContent='مفيش صورة مستوردة — استورد صورة الأول بعدين استخدم «حذف».';
      }
    }
    if(tool==='round'){
      var ai1=(sel<0||!O[sel]||O[sel].type!=='img')?pickImgAt(1e9,1e9):sel;
      if(ai1>=0&&O[ai1]&&O[ai1].type==='img'){
        sel=ai1;refresh();
        el('warn').textContent='دوس على أي زاوية (النقط الزرقا) تنحني على طول. ضغطة تانية ترجّعها حادة. اسحب من الزاوية تزوّد أو تقلّل الانحناء.';
      }else{
        tool='select';
        document.querySelectorAll('.tool[data-tool]').forEach(function(x){x.classList.remove('active')});
        document.querySelector('.tool[data-tool=select]').classList.add('active');
        el('warn').textContent='مفيش صورة مستوردة — استورد صورة الأول بعدين استخدم «تنعيم».';
      }
    }
    if(tool==='start'){
      if(sel<0){
        tool='select';
        document.querySelectorAll('.tool[data-tool]').forEach(function(x){x.classList.remove('active')});
        document.querySelector('.tool[data-tool=select]').classList.add('active');
        el('warn').textContent='اختار عنصر من القايمة الأول، بعدين دوس ◉';
      } else { el('warn').textContent='دوس على الكانفس تحدد نقطة البداية'; }
    }
  };
});
el('zin').onclick=function(){view.z=clamp(view.z*1.25,0.2,12);draw();};
el('zout').onclick=function(){view.z=clamp(view.z/1.25,0.2,12);draw();};
el('zfit').onclick=function(){el('warn').textContent='⤢ ملاءمة العرض للإطار';fitView();draw();};
/* ---------- ماوس/لمس ---------- */
function hit(wx,wy){
  for(var i=O.length-1;i>=0;i--){
    var o=O[i],rad=-(o.rot||0)*rotSign(o)*Math.PI/180,dx=wx-o.x,dy=wy-o.y;
    var lx=dx*Math.cos(rad)-dy*Math.sin(rad),ly=dx*Math.sin(rad)+dy*Math.cos(rad);
    if(Math.abs(lx)<=o.w/2&&Math.abs(ly)<=o.h/2)return i;
  }
  return -1;
}
function pos(e){var r=cv.getBoundingClientRect();return [(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height];}
function hitTol(w,pxTol){
  var i=hit(w[0],w[1]); if(i>=0)return i;
  var best=-1,bd=1e18, tol=(pxTol||18)/Math.max(0.05,view.z);
  for(var k=O.length-1;k>=0;k--){
    var o=O[k], rad=(o.rot||0)*Math.PI/180, ca=Math.cos(rad), sa=Math.sin(rad);
    var dx=w[0]-o.x, dy=w[1]-o.y;
    var lx=dx*ca+dy*sa, ly=-dx*sa+dy*ca;
    var ex=Math.max(0,Math.abs(lx)-o.w/2), ey=Math.max(0,Math.abs(ly)-o.h/2);
    var d=Math.sqrt(ex*ex+ey*ey);
    if(d<tol&&d<bd){bd=d;best=k;}
  }
  return best;
}
function openDockFor(){
  try{
    if(window.innerWidth<=820){
      var d=document.querySelector('.dock');
      if(d&&!d.classList.contains('open'))d.classList.add('open');
    }
  }catch(e){}
  refreshProps();
}
cv.addEventListener('pointerdown',function(e){
  var pp=pos(e);
  /* أدوات التنعيم والحذف بتشتغل فوق أي حاجة — المقابض ماتخطفش اللمسة */
  if(tool==='eraseRect'&&ensureImgSel(pp)>=0&&O[sel]&&O[sel].type==='img'){
    var oEr=O[sel];
    if(!oEr.basePolys)oEr.basePolys=oEr.polys.map(function(pp5){return pp5.slice();});
    drag={mode:'eraseRect',x0:pp[0],y0:pp[1],x1:pp[0],y1:pp[1]};
    try{cv.setPointerCapture(e.pointerId);}catch(err){}
    return;
  }
  if(tool==='erase'&&ensureImgSel(pp)>=0&&O[sel]&&O[sel].type==='img'){
    var oEt=O[sel];
    if(!oEt.basePolys)oEt.basePolys=oEt.polys.map(function(pp9){return pp9.slice();});
    pushUndo();
    var wE=toWorld(pp[0],pp[1]);
    var rem=eraseBrushAt(oEt,wE[0]-oEt.x,wE[1]-oEt.y,ERASE_R());
    reRound(oEt);refresh();
    drag={mode:'eraseBrush',lx:pp[0],ly:pp[1],n:rem};
    eraseCursor=pp.slice();
    try{cv.setPointerCapture(e.pointerId);}catch(err){}
    el('warn').textContent=rem?('اتمسح '+rem+' نقطة — كمّل سحب على الزيادات، و↶ بيرجّع كله'):'مفيش حاجة تحت صباعك — حرّك شوية أو كبّر';
    return;
  }
  if(tool==='round'&&ensureImgSel(pp)>=0&&O[sel]&&O[sel].type==='img'){
    var hv0=nearestVertexScreen(O[sel],pp,38);
    if(hv0){
      var oR0=O[sel];
      if(!oR0.basePolys)oR0.basePolys=oR0.polys.map(function(pp8){return pp8.slice();});
      if(!oR0.round)oR0.round={};
      if(!oR0.round[hv0.pi])oR0.round[hv0.pi]={};
      pushUndo();
      var cur0=oR0.round[hv0.pi][hv0.vi]||0;
      if(cur0>0){oR0.round[hv0.pi][hv0.vi]=0;}
      else {oR0.round[hv0.pi][hv0.vi]=defaultRoundRadius(oR0,hv0.pi,hv0.vi);}
      reRound(oR0);refresh();
      drag={mode:'round',pi:hv0.pi,vi:hv0.vi,r0:oR0.round[hv0.pi][hv0.vi],px:pp[0],py:pp[1]};
      el('warn').textContent=(oR0.round[hv0.pi][hv0.vi]>0)?'اتنعّمت الزاوية — اسحب لتغيير نصف القطر':'الزاوية رجعت حادة';
      try{cv.setPointerCapture(e.pointerId);}catch(err){}
      return;
    }
    el('warn').textContent='مفيش زاوية قريبة — قرّب على الزاوية أو زوّد التكبير';
    drag=null;return;
  }
  /* مقبض اللف الحر */
  if(sel>=0&&O[sel]&&rotHandle&&Math.sqrt(Math.pow(pp[0]-rotHandle.x,2)+Math.pow(pp[1]-rotHandle.y,2))<rotHandle.r){
    pushUndo();
    var oR=O[sel];
    drag={mode:'rotate',cx:oR.x,cy:oR.y,a0:Math.atan2(toWorld(pp[0],pp[1])[1]-oR.y,toWorld(pp[0],pp[1])[0]-oR.x)*180/Math.PI,rot0:oR.rot||0};
    try{cv.setPointerCapture(e.pointerId);}catch(err){}
    return;
  }
  /* مقابض التحجيم قبل أي حاجة */
  if(sel>=0&&O[sel]){
    var o0=O[sel],rad0=(o0.rot||0)*rotSign(o0)*Math.PI/180,ca0=Math.cos(rad0),sa0=Math.sin(rad0);
    for(var hi=0;hi<handles.length;hi++){
      var hd=handles[hi];
      if(Math.sqrt(Math.pow(pp[0]-hd.x,2)+Math.pow(pp[1]-hd.y,2))<Math.max(16,view.z*3.4)){
        pushUndo();
        var ax=-hd.sx*o0.w/2, ay=-hd.sy*o0.h/2;
        drag={mode:'resize',ca:ca0,sa:sa0,ax:o0.x+ax*ca0-ay*sa0,ay:o0.y+ax*sa0+ay*ca0};
        try{cv.setPointerCapture(e.pointerId);}catch(err){}
        return;
      }
    }
  }
  if(delBtn&&sel>=0&&Math.sqrt(Math.pow(pp[0]-delBtn.x,2)+Math.pow(pp[1]-delBtn.y,2))<delBtn.r){
    pushUndo();O.splice(sel,1);sel=O.length?0:-1;delBtn=null;refresh();return;
  }
  var p=pos(e),w=toWorld(p[0],p[1]),i=hitTol(w,18);   /* أولوية للأقرب + منطقة لمس أوسع للأجزاء الصغيرة */
  if(tool==='erase'&&sel>=0&&O[sel]&&O[sel].type==='img'){
    var oE=O[sel];
    if(!oE.basePolys)oE.basePolys=oE.polys.map(function(pp2){return pp2.slice();});
    drag={mode:'eraseStart',x0:pp[0],y0:pp[1],wx:toWorld(pp[0],pp[1])[0],wy:toWorld(pp[0],pp[1])[1]};
    try{cv.setPointerCapture(e.pointerId);}catch(err){}
    return;
  }
  if(tool==='round'&&sel>=0&&O[sel]&&O[sel].type==='img'){
    var hv=nearestVertexScreen(O[sel],pp,26);
    if(hv){
      var oR2=O[sel];
      if(!oR2.basePolys)oR2.basePolys=oR2.polys.map(function(p){return p.slice();});
      if(!oR2.round)oR2.round={};
      if(!oR2.round[hv.pi])oR2.round[hv.pi]={};
      pushUndo();
      var cur=oR2.round[hv.pi][hv.vi]||0;
      if(cur>0){oR2.round[hv.pi][hv.vi]=0;}
      else {oR2.round[hv.pi][hv.vi]=defaultRoundRadius(oR2,hv.pi,hv.vi);}
      reRound(oR2);refresh();
      drag={mode:'round',pi:hv.pi,vi:hv.vi,r0:oR2.round[hv.pi][hv.vi],px:pp[0],py:pp[1]};
      el('warn').textContent=(oR2.round[hv.pi][hv.vi]>0)?'اتنعّمت الزاوية — اسحب لتغيير نصف القطر':'الزاوية رجعت حادة';
      try{cv.setPointerCapture(e.pointerId);}catch(err){}
      return;
    }
  }
  if(tool==='start'&&sel>=0){pushUndo();O[sel].start=[Math.round(w[0]*10)/10,Math.round(w[1]*10)/10];tool='select';document.querySelectorAll('.tool[data-tool]').forEach(function(x){x.classList.remove('active')});document.querySelector('.tool[data-tool=select]').classList.add('active');el('warn').textContent='';refresh();return;}
  if(i>=0){
    sel=i;pushUndo();drag={dx:w[0]-O[i].x,dy:w[1]-O[i].y};
    /* لو اللي بمسكه الإطار: نشيل معاه كل اللي جوه حدوده */
    if(isFrame(O[i])){
      drag.kids=[];
      O.forEach(function(q,qi){
        if(q===O[i])return;
        if(Math.abs(q.x-O[i].x)<=O[i].w/2+2&&Math.abs(q.y-O[i].y)<=O[i].h/2+2)drag.kids.push(qi);
      });
    }
    refresh();
  }   /* الكانفس للمعاينة والتحريك بس */
  else{sel=-1;refresh();}
  try{cv.setPointerCapture(e.pointerId);}catch(err){}
});
cv.addEventListener('pointermove',function(e){
  if(!drag||sel<0)return;
  var p=pos(e),w=toWorld(p[0],p[1]);
  if(drag.mode==='rotate'){
    var ow=toWorld(p[0],p[1]);
    var a=Math.atan2(ow[1]-drag.cy,ow[0]-drag.cx)*180/Math.PI;
    var sg=(sel>=0&&O[sel]&&O[sel].type==='text')?-1:1;
    var nr=Math.round(drag.rot0+sg*(a-drag.a0));
    nr=((nr%360)+360)%360;
    if(Math.abs(nr-360)<3)nr=0;
    O[sel].rot=nr;
    draw();refreshProps();
    el('warn').textContent='الزاوية: '+nr+'°  —  الشكل ده هو اللي بيتصدّر في DST';
    return;
  }
  if(drag.mode==='eraseRect'){
    drag.x1=p[0];drag.y1=p[1];draw();return;
  }
  if(drag.mode==='eraseBrush'){
    var oB=O[sel];
    if(!oB)return;
    var dist=Math.hypot(p[0]-drag.lx,p[1]-drag.ly);
    if(dist<2){eraseCursor=p.slice();return;}
    var steps=Math.max(1,Math.ceil(dist/4)), added=0;
    for(var st=1;st<=steps;st++){
      var sx=drag.lx+(p[0]-drag.lx)*st/steps, sy=drag.ly+(p[1]-drag.ly)*st/steps;
      var ww=toWorld(sx,sy);
      added+=eraseBrushAt(oB,ww[0]-oB.x,ww[1]-oB.y,ERASE_R());
    }
    drag.lx=p[0];drag.ly=p[1];drag.n=(drag.n||0)+added;eraseCursor=p.slice();
    if(added){reRound(oB);refresh();el('warn').textContent='اتمسح '+(drag.n)+' نقطة — ↶ بيرجّع كله';}
    return;
  }
  if(drag.mode==='round'){
    var oR3=O[sel];
    if(!oR3||!oR3.round)return;
    var dxs=(p[0]-drag.px)/Math.max(0.2,view.z), dys=(p[1]-drag.py)/Math.max(0.2,view.z);
    var dd=Math.hypot(dxs,dys)*(dxs+dys>=0?1:-1);
    var nr=Math.max(0,Math.min(60,(drag.r0||0)+dd*0.6));
    oR3.round[drag.pi][drag.vi]=nr;
    reRound(oR3);draw();
    el('warn').textContent='نصف قطر الانحناء: '+Math.round(nr*10)/10+' مم';
    return;
  }
  if(drag.mode==='resize'){
    var o=O[sel];
    var dx=w[0]-drag.ax, dy=w[1]-drag.ay;
    var lx=dx*drag.ca+dy*drag.sa, ly=-dx*drag.sa+dy*drag.ca;
    var nw=clamp(Math.abs(lx),1,1000), nh=clamp(Math.abs(ly),1,1000);   /* مش بنسقّف على الإطار */
    var ux=(lx<0?-1:1)*nw/2, uy=(ly<0?-1:1)*nh/2;
    o.w=nw;o.h=nh;
    o.x=clamp(drag.ax+ux*drag.ca-uy*drag.sa,0,HOOP.w);
    o.y=clamp(drag.ay+ux*drag.sa+uy*drag.ca,0,HOOP.h);
    draw();refreshProps();
    return;
  }
  var ox0=O[sel].x, oy0=O[sel].y;
  O[sel].x=clamp(w[0]-drag.dx,0,HOOP.w);O[sel].y=clamp(w[1]-drag.dy,0,HOOP.h);
  if(drag.kids&&drag.kids.length){
    var ddx=O[sel].x-ox0, ddy=O[sel].y-oy0;
    if(ddx||ddy)drag.kids.forEach(function(k){
      var q=O[k];if(!q)return;
      q.x=clamp(q.x+ddx,0,HOOP.w);q.y=clamp(q.y+ddy,0,HOOP.h);
    });
  }
  draw();refreshProps();
});
cv.addEventListener('pointerup',function(){
  if(drag&&drag.mode==='eraseBrush'){eraseCursor=null;drag=null;refreshLayers();return;}
  if(drag&&(drag.mode==='eraseStart'||drag.mode==='eraseRect')&&sel>=0&&O[sel]&&O[sel].type==='img'){
    var oE2=O[sel];
    if(!oE2.basePolys)oE2.basePolys=oE2.polys.map(function(pp3){return pp3.slice();});
    pushUndo();
    var n=0, txt='';
    if(drag.mode==='eraseRect'){
      var a=toWorld(drag.x0,drag.y0),b=toWorld(drag.x1,drag.y1);
      n=eraseInRect(oE2,a[0]-oE2.x,a[1]-oE2.y,b[0]-oE2.x,b[1]-oE2.y);
      txt=n?('اتمسح '+n+' نقطة جوه المستطيل — ↶ بيرجّع كله'):'مفيش حاجة جوه المستطيل — جرّب تحيط الزيادة كلها';
    }else{
      var r2=eraseAt(oE2,drag.wx-oE2.x,drag.wy-oE2.y,Math.max(2,26/Math.max(0.2,view.z)));
      n=r2?1:0;
      txt=r2?(r2.kind==='path'?'اتمسح المسار كله — ↶ بيرجّع':'اتمسح جزء من المسار — ↶ بيرجّع'):'مفيش زيادة قريبة من اللمسة';
    }
    if(n){reRound(oE2);refresh();}
    el('warn').textContent=txt;
    drag=null;return;
  }
  if(drag){drag=null;refreshLayers();}
});
cv.addEventListener('pointercancel',function(){drag=null;});
cv.addEventListener('wheel',function(e){e.preventDefault();view.z=clamp(view.z*(e.deltaY<0?1.1:0.9),0.2,12);draw();},{passive:false});
/* زووم وتحريك بإصبعين */
var pinch=null;
function tpos(t){var r=cv.getBoundingClientRect();return [(t.clientX-r.left)*cv.width/r.width,(t.clientY-r.top)*cv.height/r.height];}
cv.addEventListener('touchstart',function(e){
  if(e.touches.length===2){
    drag=null;
    var a=tpos(e.touches[0]),b=tpos(e.touches[1]);
    pinch={d:Math.hypot(b[0]-a[0],b[1]-a[1]),z:view.z,ox:view.ox,oy:view.oy,cx:(a[0]+b[0])/2,cy:(a[1]+b[1])/2};
    e.preventDefault();
  }
},{passive:false});
cv.addEventListener('touchmove',function(e){
  if(pinch&&e.touches.length===2){
    var a=tpos(e.touches[0]),b=tpos(e.touches[1]);
    var d=Math.hypot(b[0]-a[0],b[1]-a[1]);
    var nz=clamp(pinch.z*(d/Math.max(1,pinch.d)),0.2,12);
    var k=nz/pinch.z;
    var cx=(a[0]+b[0])/2, cy=(a[1]+b[1])/2;
    view.z=nz;
    view.ox=cx-(pinch.cx-pinch.ox)*k;
    view.oy=cy-(pinch.cy-pinch.oy)*k;
    draw();
    e.preventDefault();
  }
},{passive:false});
cv.addEventListener('touchend',function(e){if(e.touches.length<2)pinch=null;},{passive:true});
/* ---------- ربط الخصائص ---------- */
function bind(id,fn){el(id).addEventListener('input',function(){if(sel<0)return;fn(O[sel],el(id).value);draw();refreshProps();refreshLayers();});}
bind('p_text',function(o,v){
  if(o.type==='text'||('text' in o)){if((o.text||'')!==v){o.letters={};LSEL=-1;}o.text=v;}
  if(window.syncQuick)try{syncQuick();}catch(e){}
});
function activeTextObj(){
  if(sel>=0&&O[sel]&&O[sel].type==='text')return O[sel];
  for(var i=O.length-1;i>=0;i--){if(O[i].type==='text')return O[i];}
  return null;
}
function syncQuick(){
  var o=activeTextObj();
  if(el('quick_name')){el('quick_name').value=o?(o.text||''):'';el('quick_name').disabled=!o;}
  if(el('quick_font')){el('quick_font').value=o?(o.font||'default'):'default';el('quick_font').disabled=!o;}
}
/* الإطار اللي جاي من قالب مربوط بالاسم: يفضل حواليه مهما كتب */
function refitLinkedFrame(){
  try{
    var t=null,f=null,cnt=0;
    O.forEach(function(o){if(o.type==='text'){cnt++;if(!t)t=o;}if(o.role==='frame'&&!f)f=o;});
    if(!t||!f||cnt!==1)return;
    nsFitAll(O,HOOP.w,HOOP.h,14);
  }catch(e){}
}
if(el('quick_name'))el('quick_name').oninput=function(){
  var o=activeTextObj();if(!o)return;
  o.text=this.value;
  delete o._inkBox;delete o._inkSig;
  refitLinkedFrame();
  draw();
  if(sel<0||O[sel]!==o){var idx=O.indexOf(o);if(idx>=0)sel=idx;}
  refreshLayers();refreshProps();
};
if(el('quick_font'))el('quick_font').onchange=function(){
  var v=this.value,o=activeTextObj();if(!o)return;
  pushUndo();o.font=v;ensureFont(v,function(){refresh();});
};
if(el('p_font'))el('p_font').onchange=function(){
  var v=this.value;if(sel<0||!O[sel]||O[sel].type!=='text')return;
  pushUndo();O[sel].font=v;ensureFont(v,function(){refresh();});
};
/* ===== قرص تدوير ٠–٣٦٠ + ثبّت + رجّع ٠° ===== */
(function(){
  var dial=el('dial'),k=el('dialK'),v=el('dialV'),num=el('p_rotnum');
  if(!dial||!k||!num)return;
  function cur(){if(sel>=0&&O[sel])return O[sel];if(typeof activeTextObj==='function'){var t=activeTextObj();if(t)return t;}return O.length===1?O[0]:null;}
  function norm(a){a=Math.round(a);return ((a%360)+360)%360;}
  function paint(a){k.style.transform='rotate('+a+'deg)';if(v)v.textContent=a+'°';}
  function setA(a,silent){
    var o=cur();if(!o)return;
    a=norm(a);o.rot=a;paint(a);
    if(!silent&&document.activeElement!==num)num.value=a;
    draw();
  }
  function angFrom(ev){
    var r=dial.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
    var a=Math.atan2(ev.clientX-cx,-(ev.clientY-cy))*180/Math.PI;
    return norm(a);
  }
  var dragging=false;
  dial.addEventListener('pointerdown',function(e){
    if(!cur()){el('warn').textContent='اختار الاسم أو العنصر الأول من الكانفس';return;}
    pushUndo();dragging=true;try{dial.setPointerCapture(e.pointerId);}catch(_){}
    setA(angFrom(e));e.preventDefault();
  });
  dial.addEventListener('pointermove',function(e){if(!dragging)return;setA(angFrom(e));e.preventDefault();});
  dial.addEventListener('pointerup',function(){if(dragging){dragging=false;refreshProps();}});
  dial.addEventListener('pointercancel',function(){dragging=false;});
  num.addEventListener('input',function(){
    var a=parseFloat(this.value);if(!isFinite(a))return;
    if(a<0)a=0;if(a>360)a=360;
    setA(a,true);
  });
  el('rotZero').onclick=function(){
    var o=cur();if(!o){el('warn').textContent='اختار عنصر الأول';return;}
    pushUndo();o.rot=0;paint(0);num.value=0;refresh();
    el('warn').textContent='الزاوية رجعت ٠° — باقي التعديلات زي ما هي';
  };
  el('rotFix').onclick=function(){
    var o=cur();if(!o){el('warn').textContent='اختار عنصر الأول';return;}
    pushUndo();
    var a=norm(o.rot||0);o.rot=a;
    o.x=Math.round(HOOP.w/2*10)/10;o.y=Math.round(HOOP.h/2*10)/10;   /* توسيط في الإطار */
    if(o.type==='text'){                                             /* مسافات منطقية */
      if(o.ls==null||o.ls<0||o.ls>3)o.ls=0.25;
      if(o.ws==null||o.ws<0.05||o.ws>1.2)o.ws=0.28;
    }
    var rad=a*Math.PI/180,ca=Math.abs(Math.cos(rad)),sa=Math.abs(Math.sin(rad));
    var bw=o.w*ca+o.h*sa,bh=o.w*sa+o.h*ca,scaled=false;
    if(bw>HOOP.w||bh>HOOP.h){
      var f=Math.min(HOOP.w/bw,HOOP.h/bh)*0.98;
      o.w=Math.round(o.w*f*10)/10;o.h=Math.round(o.h*f*10)/10;scaled=true;
    }
    paint(a);if(document.activeElement!==num)num.value=a;
    refresh();
    el('warn').textContent='اتثبّت على '+a+'° — اتوسّط في الإطار'+(scaled?' واتصغّر تلقائي عشان يدخل جوّه':'');
    if(window.libDiag)libDiag('تدوير: تثبيت على '+a+'°'+(scaled?' مع تصغير تلقائي':''));
  };
  window.__rotSync=function(o){
    if(!o)return;
    var a=norm(o.rot||0);paint(a);
    if(document.activeElement!==num)num.value=a;
  };
  paint(0);
})();
/* المقاس مفتوح لحد ١٠٠٠ مم — لو أكبر من الإطار ننبّه بس ومش نرفض */
function sizeWarn(o){
  var over=(o.w>HOOP.w+0.5||o.h>HOOP.h+0.5);
  var msg=over?('العنصر '+Math.round(o.w)+'×'+Math.round(o.h)+' مم أكبر من الإطار '+Math.round(HOOP.w)+'×'+Math.round(HOOP.h)+' مم — هيطلع بره الإطار، تقدر تكمّل أو تكبّر الإطار من ▣'):'';
  setTimeout(function(){if(el('warn'))el('warn').textContent=msg;},60);  /* بعد ما refresh يفضّي السطر */
}
function applyToSelected(fn){
  if(multiMode&&multiSet.length){pushUndo();multiSet.forEach(function(i){if(O[i])fn(O[i]);});commit();return true;}
  return false;
}
bind('p_w',function(o,v){
  var raw=parseFloat(v); if(!isFinite(raw))return;         /* الخانة فاضية: نسيبها زي ما هي */
  var nw=tom(v), r=o.h/Math.max(1,o.w);
  if(!(nw>0))return;                       /* خانة حرة: بناخد الرقم زي ما هو */
  if(applyToSelected(function(x){var rr=x.h/Math.max(1,x.w);x.w=nw;if(el('p_lock')&&el('p_lock').checked)x.h=nw*rr;}))return;
  o.w=nw;
  if(el('p_lock')&&el('p_lock').checked){o.h=nw*r;if(el('p_h'))el('p_h').value=Math.round(o.h);}
  sizeWarn(o);
});
bind('p_h',function(o,v){
  var raw=parseFloat(v); if(!isFinite(raw))return;
  var nh=tom(v), r=o.w/Math.max(1,o.h);
  if(!(nh>0))return;
  if(applyToSelected(function(x){var rr=x.w/Math.max(1,x.h);x.h=nh;if(el('p_lock')&&el('p_lock').checked)x.w=nh*rr;}))return;
  o.h=nh;
  if(el('p_lock')&&el('p_lock').checked){o.w=nh*r;if(el('p_w'))el('p_w').value=Math.round(o.w);}
  sizeWarn(o);
});
document.querySelectorAll('[data-sw]').forEach(function(b){
  b.onclick=function(){
    if(sel<0||!O[sel])return;
    var o=O[sel],nw=clamp(+b.dataset.sw,5,HOOP.w),r=o.h/Math.max(1,o.w);
    pushUndo();o.w=nw;
    if(el('p_lock')&&el('p_lock').checked)o.h=clamp(nw*r,5,HOOP.h);
    refresh();refreshProps();
    el('warn').textContent='عرض الاسم بقى '+Math.round(o.w)+' مم — الإطار زي ما هو ('+HOOP.w+'×'+HOOP.h+' مم)';
  };
});
if(el('p_fit'))el('p_fit').onclick=function(){
  if(sel<0||!O[sel])return;
  var o=O[sel],r=o.h/Math.max(1,o.w),lim=HOOP.w*0.94;
  pushUndo();
  if(o.w>lim){o.w=lim;if(el('p_lock')&&el('p_lock').checked)o.h=clamp(o.w*r,5,HOOP.h);}
  refresh();refreshProps();
  el('warn').textContent='الاسم اتظبط على عرض الإطار ('+Math.round(o.w)+' مم) — مقاس الإطار نفسه ما اتغيّرش';
};
bind('p_x',function(o,v){o.x=clamp(tom(v),0,HOOP.w);});
bind('p_y',function(o,v){o.y=clamp(tom(v),0,HOOP.h);});
if(el('p_rot'))bind('p_rot',function(o,v){o.rot=num(v,0);});
/* لف حر ٠–٣٦٠: سلايدر + أزرار ٩٠ درجة + إدخال رقمي */
function setRot(v){
  if(sel<0||!O[sel])return;
  var o=O[sel];
  v=((Math.round(v)%360)+360)%360;
  o.rot=v;
  if(el('p_rot'))el('p_rot').value=v;
  if(el('p_rotsl'))el('p_rotsl').value=v;
  if(el('rotv'))el('rotv').textContent=v+'°';
  draw();refreshProps();refreshLayers();
}
if(el('p_rotsl'))el('p_rotsl').addEventListener('input',function(){setRot(+this.value);});
if(el('rotR'))el('rotR').onclick=function(){if(sel>=0&&O[sel])setRot((O[sel].rot||0)+90);};
if(el('rotL'))el('rotL').onclick=function(){if(sel>=0&&O[sel])setRot((O[sel].rot||0)-90);};
if(el('rotZ'))el('rotZ').onclick=function(){if(sel>=0&&O[sel])setRot(0);};
if(el('p_fabric'))el('p_fabric').onchange=function(){if(sel<0)return;pushUndo();applyFabric(O[sel],this.value);refresh();var f=FABRICS[this.value];if(f)el('warn').textContent='قماش '+f.n+': كثافة '+f.d+' مم · تثبيت '+f.u+' · تعويض شد '+f.pull+' مم';};
if(el('p_fabAll'))el('p_fabAll').onclick=function(){if(sel<0)return;var k=el('p_fabric')?el('p_fabric').value:'cotton';pushUndo();O.forEach(function(o){applyFabric(o,k);});refresh();el('warn').textContent='اتطبّق بروفايل '+FABRICS[k].n+' على كل العناصر';};
if(el('p_noTrim'))el('p_noTrim').onchange=function(){if(sel<0)return;pushUndo();if(this.checked)O[sel].noTrim=true;else delete O[sel].noTrim;refresh();};
if(el('p_frame'))el('p_frame').onchange=function(){if(sel<0)return;pushUndo();if(this.checked)O[sel].role='frame';else delete O[sel].role;refresh();};
if(el('expframe'))el('expframe').onchange=function(){EXPFRAME=this.checked;refresh();};
if(el('ctr'))el('ctr').onclick=function(){if(sel<0||!O[sel]){el('warn').textContent='⊙ اختار عنصر الأول عشان يتوسّط في الإطار';return;}pushUndo();O[sel].x=HOOP.w/2;O[sel].y=HOOP.h/2;refresh();el('warn').textContent='⊙ العنصر اتوسّط في الإطار';};
if(el('rst'))/* ---------- أفقي / عمودي: دوران التصميم كله ٩٠° وتبديل مقاس الإطار ---------- */
function rotateAll(){
  if(!O.length){el('warn').textContent='ضيف عنصر الأول';return;}
  pushUndo();
  var W=HOOP.w,H=HOOP.h;
  O.forEach(function(o){
    var x=o.x,y=o.y;
    o.x=H-y; o.y=x;
    o.rot=((o.rot||0)+90)%360;
    if(o.start&&o.start.length===2){var sx=o.start[0],sy=o.start[1];o.start=[H-sy,sx];}
  });
  HOOP={w:H,h:W};
  if(el('hoop')){
    var map={'180x23':'23x180','23x180':'180x23','130x180':'180x130','180x130':'130x180','180x300':'300x180','300x180':'180x300'};
    var cur=el('hoop').value, nxt=map[cur];
    if(nxt){el('hoop').value=nxt;}
    else{el('hoop').value='custom';if(el('hw'))el('hw').value=Math.round(HOOP.w);if(el('hh'))el('hh').value=Math.round(HOOP.h);if(el('hunit'))el('hunit').value='mm';}
  }
  syncCanvasAspect();fitView();refresh();
  el('warn').textContent='التصميم بقى '+Math.round(HOOP.w)+'×'+Math.round(HOOP.h)+' مم ('+(HOOP.h>HOOP.w?'عمودي':'أفقي')+') — التصدير هيطلع بالدوران ده.';
}
/* زرار ⇄: تبديل الاسم بين أفقي وعمودي — على العنصر المحدد بس، وبيتطبق على الشاشة وعلى DST */
function isVertical(o){var r=Math.abs(((o.rot||0)%180+180)%180);return Math.abs(r-90)<1;}
function toggleHV(){
  var o=(sel>=0?O[sel]:null);
  if(!o)o=activeTextObj();
  if(!o){el('warn').textContent='اختار الاسم أو العنصر الأول بعدين اضغط ⇄';return;}
  pushUndo();
  var msg='';
  if(isVertical(o)){
    o.rot=0;
    msg='الاسم رجع أفقي — زي الطبيعي';
  }else{
    o.rot=90;
    /* لو الاسم أطول من ارتفاع الإطار في الوضع العمودي، صغّره عشان يبان كامل جوه الإطار */
    var lim=HOOP.h*0.94;
    if(o.w>lim){var k=lim/o.w;o.w=Math.round(o.w*k*10)/10;o.h=Math.round(o.h*k*10)/10;}
    if(o.w<=HOOP.w)o.x=clamp(o.x,o.w/2,HOOP.w-o.w/2);else o.x=HOOP.w/2;
    o.y=clamp(o.y,o.w/2,HOOP.h-o.w/2);
    msg='الاسم بقى عمودي — نفس الشكل ده هو اللي بيتصدّر في DST';
  }
  var b=el('rotbtn');
  if(b){if(isVertical(o))b.classList.add('active');else b.classList.remove('active');}
  draw();refreshProps();
  if(msg)el('warn').textContent=msg;
}
if(el('rotbtn')){el('rotbtn').onclick=toggleHV;}
el('rst').onclick=function(){
  if(sel<0||!O[sel]){el('warn').textContent='↺ اختار عنصر الأول (دوس عليه في الكانفس)، وبعدها الزرار ده بيرجّعه لمقاسه الأصلي ويلغي الدوران';return;}
  pushUndo();var o=O[sel];
  if(o._w0)o.w=o._w0;
  if(o._h0)o.h=o._h0;
  o.rot=0;o.fx=false;o.fy=false;
  refresh();
  el('warn').textContent='↺ العنصر رجع لمقاسه الأصلي ومن غير دوران';
};
bind('p_color',function(o,v){o.color=v;});
bind('p_stitch',function(o,v){o.stitch=v;});
el('p_stitch').addEventListener('change',function(){learnStitch(el('p_stitch').value);});
reorderStitch();
bind('p_dens',function(o,v){o.density=num(v,45)/100;});
bind('p_rails',function(o,v){o.satinRails=!!v;o._pv=(o._pv||0)+1;});
bind('p_railsW',function(o,v){o.satinMaxW=Math.max(2,num(v,8));o._pv=(o._pv||0)+1;});
/* إعدادات الكثافة الجاهزة: كثيفة / متوسطة / خفيفة — حسب نوع الغرزة */
var DENSET={fill:{dense:0.28,mid:0.40,light:0.58},satin:{dense:0.28,mid:0.38,light:0.55},tatami:{dense:0.30,mid:0.45,light:0.65},running:{dense:2,mid:3,light:4.5}};
function applyDensity(kind){
  if(sel<0||!O[sel]){el('warn').textContent='اختار عنصر الأول';return;}
  var o=O[sel],st=o.stitch||'fill',set=DENSET[st]||DENSET.fill,v=set[kind];
  pushUndo();
  if(st==='running'){o.len=v;el('warn').textContent='غرزة عادية — طول الغرزة بقى '+v+' مم';}
  else{o.density=v;el('warn').textContent='كثافة '+(kind==='dense'?'كثيفة':kind==='mid'?'متوسطة':'خفيفة')+': '+v+' مم بين الصفوف';}
  if(el('denHint'))el('denHint').textContent=(st==='running'?('طول الغرزة '+v+' مم'):(v+' مم'));
  draw();refreshProps();refreshLayers();
}
['dense','mid','light'].forEach(function(k){
  var id=k==='dense'?'denDense':k==='mid'?'denMid':'denLight';
  if(el(id))el(id).onclick=function(){applyDensity(k);};
});
bind('p_ang',function(o,v){o.angle=num(v,0);});
bind('p_len',function(o,v){o.len=Math.max(1,Math.min(10,num(v,3)));});
if(el('p_underlay'))el('p_underlay').onchange=function(){if(sel<0)return;pushUndo();O[sel].underlay=this.checked;refresh();};
/* ---------- لوحة الألوان ---------- */
function renderPalette(){
  var p=el('palette');p.innerHTML='';
  PAL.forEach(function(c){
    var b=document.createElement('button');b.className='sw';b.style.background=c;
    b.onclick=function(){if(sel<0){newText();return;}pushUndo();O[sel].color=c;refresh();};
    p.appendChild(b);
  });
  var sel2=el('p_color');sel2.innerHTML=PAL.map(function(c){return '<option value="'+c+'">'+c+'</option>';}).join('');
}
function tinyTexts(){
  var bad=0;
  O.forEach(function(o){
    if(o.type!=='text')return;
    var b=[1e9,-1e9];
    objPolys(o).forEach(function(p){p.forEach(function(q){if(q[1]<b[0])b[0]=q[1];if(q[1]>b[1])b[1]=q[1];});});
    if(b[1]-b[0]<8)bad++;
  });
  return bad;
}

/* ---------- مكتبة الأشكال + تصميم باسم ---------- */
function modal(title,body){
  var ov=document.createElement('div');ov.className='ov';
  var bx=document.createElement('div');bx.className='mbox';
  bx.innerHTML='<div class="mhead"><b>'+title+'</b><button class="ico" id="mclose">✕</button></div>';
  var bd=document.createElement('div');bd.className='mbody';bd.appendChild(body);bx.appendChild(bd);
  ov.appendChild(bx);document.body.appendChild(ov);
  bx.querySelector('#mclose').onclick=function(){document.body.removeChild(ov);};
  ov.onclick=function(e){if(e.target===ov)document.body.removeChild(ov);};
  return ov;
}
/* ---------- أشكالي: أشكال مستخرجة من صور ومحفوظة على الجهاز ---------- */
var MYSK='tz_my_shapes';
function myShapesGet(){try{return JSON.parse(localStorage.getItem(MYSK)||'[]')||[];}catch(e){return [];}}
function myShapesSet(v){try{localStorage.setItem(MYSK,JSON.stringify(v));}catch(e){alert('مساحة التخزين على الجهاز امتلت');}}
function saveImgShape(){
  var o=(IMG.obj&&O.indexOf(IMG.obj)>=0)?IMG.obj:null;
  if(!o||!o.polys||!o.polys.length){el('warn').textContent='استورد صورة الأول عشان أحفظ شكلها';return;}
  var nm=prompt('اسم الشكل في المكتبة:','شكل من صورة');
  if(nm===null)return;
  nm=(nm||'').trim()||('شكل '+new Date().toLocaleDateString('ar'));
  var arr=myShapesGet();
  arr.push({id:'my'+Date.now(),name:nm,polys:JSON.parse(JSON.stringify(o.polys)),ts:Date.now()});
  myShapesSet(arr);
  el('warn').textContent='اتحفظ «'+nm+'» في مكتبة الأشكال — هتلاقيه في أدوات ← مكتبة الأشكال ← شكلي';
}
if(el('imgSaveShape'))el('imgSaveShape').onclick=saveImgShape;
/* تحويل كلمة في الصورة لنص حقيقي بخط التطبيق — بديل عن تتبع الحروف */
if(el('imgWordGo'))el('imgWordGo').onclick=function(){
  var inp=el('imgWord'),w=(inp&&inp.value||'').trim();
  if(!w){el('warn').textContent='اكتب الكلمة الأول في الخانة';return;}
  pushUndo();
  var src=(IMG.obj&&O.indexOf(IMG.obj)>=0)?IMG.obj:null;
  var wid=src?Math.max(20,Math.round(src.w)):90;
  var hh=src?Math.max(8,Math.round(src.h*0.22)):22;
  var cx=src?Math.round(src.x+src.w/2):Math.round(HOOP.w/2);
  var cy=src?Math.round(src.y+src.h*0.86):Math.round(HOOP.h/2);
  var o={type:'text',text:w,x:cx,y:cy,w:wid,h:hh,rot:0,color:PAL[1],stitch:'fill',density:0.4,angle:0};
  addObj(o);
  sel=O.indexOf(o);
  o._pv=(o._pv||0)+1;
  refresh();fitView();
  el('warn').textContent='اتحطّت «'+w+'» كنص — ظبّط الخط والحجم من لوحة النص، وامسح جزء الصورة القديم لو مش عايزه';
};
/* عكس الشكل المستورد بضغطة */
if(el('imgFlip')){
  el('imgFlip').onclick=function(){
    if(!IMG.data){el('warn').textContent='استورد صورة الأول';return;}
    IMG.inv=!IMG.inv;
    retraceImg();
  };
}
if(el('shapesJson'))el('shapesJson').onchange=function(e){
  var f=e.target.files&&e.target.files[0];e.target.value='';
  if(!f)return;
  var r=new FileReader();
  r.onload=function(){
    try{
      var d=JSON.parse(r.result);
      var list=(d&&d.shapes)||(Array.isArray(d)?d:null);
      if(!list||!list.length){alert('الملف مش فيه أشكال');return;}
      var arr=myShapesGet(),added=0;
      list.forEach(function(s){
        if(!s||!s.polys||!s.polys.length)return;
        arr.push({id:'my'+Date.now()+'_'+added,name:(s.name||'شكل'),polys:s.polys,ts:Date.now()});
        added++;
      });
      myShapesSet(arr);
      alert('اتضاف '+added+' شكل للمكتبة');
      var ov=document.querySelector('.ov');if(ov)document.body.removeChild(ov);
    }catch(err){alert('الملف مش صالح');}
  };
  r.readAsText(f);
};
function addMyShape(s){
  pushUndo();
  var side=Math.min(HOOP.w,HOOP.h)*0.34;
  addObj({type:'img',polys:JSON.parse(JSON.stringify(s.polys)),x:HOOP.w/2,y:HOOP.h/2,w:Math.round(side),h:Math.round(side),rot:0,color:PAL[0],stitch:'fill',density:0.4,angle:0});
  var ov=document.querySelector('.ov');if(ov)document.body.removeChild(ov);
}
function insWord(){
  var w=el('insWord'), f=el('insFont'), sz=(el('insSize')||el('insSizeOnly'));
  var kw=((w&&w.value)||'').trim();
  if(!kw){el('warn').textContent='اكتب الكلمة الأول';return;}
  var fn=(f&&f.value)||'default', mm=Math.max(6,num(sz&&sz.value,60));
  pushUndo();
  var obj={type:'text',text:kw,x:HOOP.w/2,y:HOOP.h/2,w:Math.min(HOOP.w*0.85,Math.max(mm,kw.length*mm*0.5)),
           h:mm,rot:0,color:PAL[8],stitch:'fill',density:0.4,angle:0,font:fn,name:'كلمة: '+kw};
  normalizeTextObj(obj);
  addObj(obj);
  ensureFont(fn,function(){refresh();});
  var ov=document.querySelector('.ov');if(ov)document.body.removeChild(ov);
  el('warn').textContent='اتضافت كلمة «'+kw+'» بالخط '+fn+' — تقدر تحركها وتكبّرها';
}
function insShape(id){
  pushUndo();
  var side=Math.min(HOOP.w,HOOP.h)*0.34;
  addObj({type:'shape',gen:id,x:HOOP.w/2,y:HOOP.h/2,w:Math.round(side),h:Math.round(side),rot:0,
          color:PAL[0],stitch:'fill',density:0.4,angle:45,
          name:(window.SHAPELIB&&window.SHAPELIB.G[id]?window.SHAPELIB.G[id][0]:'شكل')});
  var ov=document.querySelector('.ov');if(ov)document.body.removeChild(ov);
  el('warn').textContent='اتضاف الشكل في وسط التصميم';
}
function drawFontTile(cv,word,fname){
  var c=cv.getContext('2d'),W=cv.width,H=cv.height;
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);
  c.fillStyle='#0b1422';c.fillRect(0,0,W,H);
  var fd=FONTDATA[fname];
  if(!fd){c.fillStyle='#7f8ea3';c.font='600 12px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(fname,W/2,H/2);return;}
  var oldF=FONT;FONT=fd;
  try{
    var polys=Emb.textPolys(word||'محمد',40,0.25,{});
    var b=[1e9,1e9,-1e9,-1e9];
    polys.forEach(function(pl){pl.forEach(function(q){if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[0]>b[2])b[2]=q[0];if(q[1]>b[3])b[3]=q[1];});});
    var w=Math.max(0.01,b[2]-b[0]),h=Math.max(0.01,b[3]-b[1]);
    var k=Math.min((W-14)/w,(H-10)/h);
    var ox=(W-w*k)/2-b[0]*k, oy=(H-h*k)/2-b[1]*k;
    c.fillStyle='#e8f0fb';
    polys.forEach(function(pl){
      c.beginPath();
      pl.forEach(function(q,i){var x=ox+q[0]*k,y=oy+q[1]*k;if(i)c.lineTo(x,y);else c.moveTo(x,y);});
      c.closePath();c.fill();
    });
  }catch(e){
    c.fillStyle='#ff9aa2';c.font='11px system-ui';c.textAlign='center';c.fillText('خطأ في الخط',W/2,H/2);
  }
  FONT=oldF;
}
function insFontGrid(){
  var host=el('insFonts');if(!host)return;
  var word=(el('insWord')&&el('insWord').value)||'محمد';
  host.innerHTML='';
  Object.keys(FONTVARS).forEach(function(fname){
    var cell=document.createElement('div');cell.className='fcell';
    var cv=document.createElement('canvas');cv.width=340;cv.height=150;cv.style.width='100%';cv.style.height='62px';
    cell.appendChild(cv);
    var lab=document.createElement('div');lab.className='flab';lab.textContent=fname;cell.appendChild(lab);
    cell.onclick=function(){
      var w=(el('insWord')&&el('insWord').value)||'';
      if(!w){el('warn').textContent='اكتب الكلمة الأول في الخانة فوق';return;}
      ensureFont(fname,function(){
        pushUndo();
        var mm=Math.max(6,num(el('insSize')&&el('insSize').value,60));
        addObj(normalizeTextObj({type:'text',text:w,x:HOOP.w/2,y:HOOP.h/2,w:Math.min(HOOP.w*0.85,Math.max(mm,w.length*mm*0.5)),h:mm,
                rot:0,color:PAL[8],stitch:'fill',density:0.45,angle:0,font:fname,name:'كلمة: '+w}));
        var ov=document.querySelector('.ov');if(ov)document.body.removeChild(ov);
        el('warn').textContent='اتضافت «'+w+'» بخط '+fname;
      });
    };
    host.appendChild(cell);
    drawFontTile(cv,word,fname);
    ensureFont(fname,function(){drawFontTile(cv,word,fname);});
  });
}
function loadShapes2(cb){
  if(window.SHAPELIB2){cb();return;}
  var sc=document.createElement('script');sc.src='shapes2.js?v=8';
  sc.onload=function(){
    try{
      Object.keys(window.SHAPELIB2.G).forEach(function(k){window.SHAPELIB.G[k]=window.SHAPELIB2.G[k];});
      Object.keys(window.SHAPELIB2.CATS).forEach(function(c){window.SHAPELIB.CATS[c]=window.SHAPELIB2.CATS[c];});
    }catch(e){}
    cb();
  };
  sc.onerror=function(){cb();};
  document.head.appendChild(sc);
}
function shapeThumb(cv,id){
  var c=cv.getContext('2d'),W=cv.width,H=cv.height;
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);c.fillStyle='#0b1422';c.fillRect(0,0,W,H);
  try{
    var polys=window.SHAPELIB.G[id][1]();
    var b=[1e9,1e9,-1e9,-1e9];
    polys.forEach(function(pl){pl.forEach(function(q){if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[0]>b[2])b[2]=q[0];if(q[1]>b[3])b[3]=q[1];});});
    var w=Math.max(0.01,b[2]-b[0]),h=Math.max(0.01,b[3]-b[1]);
    var k=Math.min((W-8)/w,(H-8)/h),ox=(W-w*k)/2-b[0]*k,oy=(H-h*k)/2-b[1]*k;
    c.beginPath();
    polys.forEach(function(pl){
      pl.forEach(function(q,i){var x=ox+q[0]*k,y=oy+q[1]*k;if(i)c.lineTo(x,y);else c.moveTo(x,y);});
      c.closePath();
    });
    c.fillStyle='#e8f0fb';c.fill('evenodd');
    c.strokeStyle='#7fa6cf';c.lineWidth=1;c.lineJoin='round';c.stroke();
  }catch(e){c.fillStyle='#ff9aa2';c.fillText('خطأ',6,14);}
}
function openIns(){
  var wrap=document.createElement('div');
  var fonts=Object.keys(FONTVARS);
  wrap.innerHTML='<div class="insbox">'
   +'<label class="lbl">إدخال كلمة</label>'
   +'<input id="insWord" class="inp" placeholder="اكتب الكلمة أو الاسم" value="محمد">'
   +'<div style="display:flex;gap:8px;margin-top:8px">'
   +'<input id="insSize" class="inp sm" type="number" value="60" min="6" step="1" style="flex:1" title="الارتفاع بالمم">'
   +'</div>'
   +'<button class="btn" id="insWordBtn" type="button" style="width:100%;margin-top:8px;min-height:46px">إدخال كلمة في التصميم</button>'
   +'</div>'
   +'<label class="lbl" style="margin-top:14px;display:block">إدخال كلمة — اختار الخط (المعاينة بكلمتك)</label>'
   +'<div id="insFonts" class="fontgrid"></div>'
   +'<label class="lbl" style="margin-top:14px;display:block">إدخال شكل</label>'
   +'<input id="insSearch" class="inp sm" placeholder="ابحث بالعربي… (وردة، نخلة، نجمة، قلب)" style="margin:4px 0 6px">'
   +'<div id="insTabs" class="instabs"></div>'
   +'<div id="insGrid" class="insgrid"></div>';
  modal('إدخال شكل أو كلمة',wrap);
  var wb=wrap.querySelector('#insWordBtn');if(wb)wb.onclick=function(e){e.preventDefault();insWord();};
  insFontGrid();
  var wi=wrap.querySelector('#insWord');
  if(wi){var tt=null;wi.addEventListener('input',function(){clearTimeout(tt);tt=setTimeout(function(){insFontGrid();},350);});}
  var grid=wrap.querySelector('#insGrid'), tabs=wrap.querySelector('#insTabs'), srch=wrap.querySelector('#insSearch');
  var cats=Object.keys(window.SHAPELIB.CATS||{});
  function paint(ids){
    grid.innerHTML='';
    ids.forEach(function(id){
      if(!window.SHAPELIB.G[id])return;
      var cell=document.createElement('div');cell.className='inscell2';
      var cv=document.createElement('canvas');cv.width=160;cv.height=110;cv.style.width='100%';cv.style.height='54px';
      cell.appendChild(cv);
      var lab=document.createElement('div');lab.className='inslab';lab.textContent=window.SHAPELIB.G[id][0];cell.appendChild(lab);
      cell.onclick=function(){insShape(id);};
      grid.appendChild(cell);
      shapeThumb(cv,id);
    });
    if(!ids.length){var em=document.createElement('div');em.className='hint';em.textContent='مفيش شكل بالاسم ده';grid.appendChild(em);}
  }
  function paintTabs(){
    tabs.innerHTML='';
    cats.forEach(function(c){
      var b=document.createElement('button');b.type='button';b.className='instab';b.textContent=c+' ('+(window.SHAPELIB.CATS[c]||[]).length+')';
      b.onclick=function(){[].slice.call(tabs.children).forEach(function(x){x.classList.remove('on');});b.classList.add('on');paint(window.SHAPELIB.CATS[c]);};
      tabs.appendChild(b);
    });
    if(tabs.firstChild)tabs.firstChild.classList.add('on');
  }
  function load(){
    paintTabs();
    paint(window.SHAPELIB.CATS[cats[0]]||[]);
  }
  if(srch)srch.addEventListener('input',function(){
    var q=(srch.value||'').trim();
    if(!q){load();return;}
    var ids=[];
    Object.keys(window.SHAPELIB.G).forEach(function(id){
      var lb=window.SHAPELIB.G[id][0]||'';
      if(lb.indexOf(q)>=0||id.indexOf(q)>=0)ids.push(id);
    });
    paint(ids);
  });
  load();
  loadShapes2(function(){
    cats=Object.keys(window.SHAPELIB.CATS||{});
    load();
    el('warn').textContent='مكتبة الأشكال بقت '+Object.keys(window.SHAPELIB.G).length+' شكل في '+cats.length+' قسم';
  });
}
function openInsOld(){
  var wrap=document.createElement('div');
  var fonts=Object.keys(FONTVARS);
  var opts=fonts.map(function(k){return '<option value="'+k+'">'+k+'</option>';}).join('');
  wrap.innerHTML='<div class="insbox">'
   +'<label class="lbl">إدخال كلمة</label>'
   +'<input id="insWord" class="inp" placeholder="اكتب الكلمة أو الاسم" value="محمد">'
   +'<div style="display:flex;gap:8px;margin-top:8px">'
   +'<input id="insSize" class="inp sm" type="number" value="60" min="6" step="1" style="flex:1" title="الارتفاع بالمم">'
   +'</div>'
   +'<button class="btn" id="insWordBtn" type="button" style="width:100%;margin-top:8px;min-height:46px">إدخال كلمة في التصميم</button>'
   +'</div>'
   +'<label class="lbl" style="margin-top:14px;display:block">إدخال كلمة — اختار الخط (المعاينة بكلمتك)</label>'
   +'<div id="insFonts" class="fontgrid"></div>'
   +'<label class="lbl" style="margin-top:14px;display:block">إدخال شكل</label>'
   +'<div id="insGrid" class="insgrid"></div>';
  var grid=wrap.querySelector('#insGrid');
  Object.keys(window.SHAPELIB.G).forEach(function(id){
    var b=document.createElement('button');b.type='button';b.className='inscell';
    b.textContent=window.SHAPELIB.G[id][0];
    b.onclick=function(){insShape(id);};
    grid.appendChild(b);
  });
  modal('إدخال شكل أو كلمة ('+Object.keys(window.SHAPELIB.G).length+' شكل + '+fonts.length+' خط)',wrap);
  var wb=wrap.querySelector('#insWordBtn');if(wb)wb.onclick=function(e){e.preventDefault();insWord();};
  insFontGrid();
  var wi=wrap.querySelector('#insWord');
  if(wi){var tt=null;wi.addEventListener('input',function(){clearTimeout(tt);tt=setTimeout(function(){insFontGrid();},350);});}
}
/* مصغّرة الشكل: بنرسم مساراته في مربع صغير — عشان المكتبة تبان بالصور مش أسماء بس */
function designThumb(id,px){
  try{
    var g=window.SHAPELIB&&window.SHAPELIB.G[id];if(!g)return null;
    var polys=g[1]();
    var c=document.createElement('canvas');c.width=c.height=px||64;
    var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
    x.fillStyle='#12233b';
    polys.forEach(function(p){if(!p||p.length<3)return;x.beginPath();p.forEach(function(q,i){var X=q[0]*c.width,Y=q[1]*c.height;i?x.lineTo(X,Y):x.moveTo(X,Y);});x.closePath();x.fill();});
    return c;
  }catch(e){return null;}
}
/* أطقم أسماء جاهزة: الاسم + إطار — بتتولد في المكتبة كتصاميم جاهزة */
var NSET_NAMES=['محمد','أحمد','محمود','مصطفى','عبدالله','خالد','يوسف','عمر','علي','حسن','حسين','إبراهيم','سارة','فاطمة','مريم','نور','غالية','ريم','هيا','لمى'];
var NSET_FRAMES=[['laurel','غار'],['wreath','إكليل'],['star8','نجمة'],['heart','قلب'],['frameO1','بيضاوي'],['frameRect','مستطيل'],['frameArch','قوس'],['none','بدون إطار']];
function insertNameSet(name,fid){
  pushUndo();
  var cx=HOOP.w/2, cy=HOOP.h/2, objs=[];
  if(fid&&fid!=='none'){
    objs.push({type:'shape',gen:fid,x:cx,y:cy,w:Math.round(HOOP.w*0.74),h:Math.round(HOOP.h*0.34),rot:0,color:PAL[3],stitch:'running',density:0.5,angle:0,role:'frame'});
  }
  objs.push({type:'text',text:name,x:cx,y:cy,w:Math.round(HOOP.w*0.5),h:Math.max(10,Math.round(HOOP.h*0.13)),rot:0,color:'#111111',stitch:'fill',density:0.4,angle:0});
  objs.forEach(function(o){O.push(o);});
  sel=O.length-1;
  refresh();fitView();
  el('warn').textContent='اتحط: '+name+(fid&&fid!=='none'?' + إطار':'');
}
function openLib(){
  if(!window.SHAPELIB2&&typeof loadShapes2==='function'){
    el('warn').textContent='بحمّل مكتبة التصميمات…';
    loadShapes2(function(){el('warn').textContent='';openLib();});
    return;
  }
  var wrap=document.createElement('div');
  var cats=Object.keys(window.SHAPELIB.CATS);
  var tabs=document.createElement('div');tabs.className='libtabs';
  var grid=document.createElement('div');grid.className='libgrid';
  function show(c){
    grid.innerHTML='';
    if(c==='شكلي'){
      var mine=myShapesGet();
      if(!mine.length){
        var em=document.createElement('div');em.className='hint';em.textContent='لسه مفيش أشكال محفوظة. استورد صورة ← «احفظ الشكل في مكتبة الأشكال».';
        grid.appendChild(em);return;
      }
      mine.forEach(function(s){
        var cell=document.createElement('div');cell.style.cssText='display:flex;align-items:center;gap:6px';
        var b=document.createElement('button');b.className='libbtn';b.textContent=s.name;b.style.flex='1';
        b.onclick=function(){addMyShape(s);};
        var ren=document.createElement('button');ren.textContent='✎';ren.title='تغيير الاسم';
        ren.style.cssText='background:#1f4f7a;color:#fff;border:0;border-radius:8px;width:34px;height:34px;font-size:16px;line-height:1';
        ren.onclick=function(ev){ev.stopPropagation();
          var nn=prompt('الاسم الجديد:',s.name);if(nn===null)return;nn=(nn||'').trim();if(!nn)return;
          var arr=myShapesGet();arr.forEach(function(x){if(x.id===s.id)x.name=nn;});myShapesSet(arr);show('شكلي');};
        var del=document.createElement('button');del.textContent='×';del.title='حذف الشكل';
        del.style.cssText='background:#7a1f2b;color:#fff;border:0;border-radius:8px;width:34px;height:34px;font-size:18px;line-height:1';
        del.onclick=function(ev){ev.stopPropagation();if(!confirm('تحذف «'+s.name+'» من المكتبة؟'))return;
          myShapesSet(myShapesGet().filter(function(x){return x.id!==s.id;}));show('شكلي');};
        cell.appendChild(b);cell.appendChild(ren);cell.appendChild(del);grid.appendChild(cell);
      });
      return;
    }
    var q=(el('libSearch')&&el('libSearch').value||'').trim().toLowerCase();
    var ids=window.SHAPELIB.CATS[c].filter(function(id){
      return !q||String(window.SHAPELIB.G[id][0]).toLowerCase().indexOf(q)>=0;
    });
    if(!ids.length){var e2=document.createElement('div');e2.className='hint';e2.textContent='مفيش تصميم بالاسم ده في التصنيف ده';grid.appendChild(e2);return;}
    ids.forEach(function(id){
      var card=document.createElement('button');card.className='libcard';
      var th=designThumb(id,64);
      if(th)card.appendChild(th);
      var nm=document.createElement('span');nm.textContent=window.SHAPELIB.G[id][0];card.appendChild(nm);
      card.onclick=function(){
        pushUndo();
        var side=Math.min(HOOP.w,HOOP.h)*0.34;
        addObj({type:'shape',gen:id,x:HOOP.w/2,y:HOOP.h/2,w:Math.round(side),h:Math.round(side),rot:0,color:PAL[0],stitch:'fill',density:0.4,angle:45});
        var ov=document.querySelector('.ov');if(ov)document.body.removeChild(ov);
        el('warn').textContent='اتحط في التصميم: '+window.SHAPELIB.G[id][0];
      };
      grid.appendChild(card);
    });
  }
  cats=['شكلي'].concat(cats);
  var tabsCount=cats.length;
  cats.forEach(function(c,i){
    var t=document.createElement('button');t.className='libtab'+(i===0?' active':'');t.textContent=c;
    t.onclick=function(){[].slice.call(tabs.children).forEach(function(x){x.classList.remove('active');});t.classList.add('active');show(c);};
    tabs.appendChild(t);
  });
  var io=document.createElement('div');io.style.cssText='display:flex;gap:8px;margin-top:10px';
  var ex=document.createElement('button');ex.className='btn sm';ex.textContent='تصدير المكتبة (JSON)';
  ex.onclick=function(){
    var data={v:1,ts:Date.now(),shapes:myShapesGet()};
    var blob=new Blob([JSON.stringify(data)],{type:'application/json'});
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='tatreez-shapes.json';
    document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},3000);
  };
  var im=document.createElement('button');im.className='btn sm';im.textContent='استيراد مكتبة';
  im.onclick=function(){var f=el('shapesJson');if(f)f.click();};
  io.appendChild(ex);io.appendChild(im);
  wrap.appendChild(io);
  var nset=document.createElement('button');nset.className='libtab';nset.textContent='أطقم أسماء';
  nset.onclick=function(){
    [].slice.call(tabs.children).forEach(function(x){x.classList.remove('active');});
    nset.classList.add('active');
    grid.innerHTML='';
    var q=(el('libSearch')&&el('libSearch').value||'').trim();
    var n=0;
    NSET_NAMES.forEach(function(nm){
      NSET_FRAMES.forEach(function(fr){
        var label=nm+' — '+fr[1];
        if(q&&label.indexOf(q)<0)return;
        n++;
        var card=document.createElement('button');card.className='libcard';
        var c=document.createElement('canvas');c.width=c.height=64;
        var g2=c.getContext('2d');g2.fillStyle='#fff';g2.fillRect(0,0,64,64);
        g2.strokeStyle='#c9a227';g2.lineWidth=2;g2.strokeRect(6,20,52,24);
        g2.fillStyle='#12233b';g2.font='bold 13px sans-serif';g2.textAlign='center';g2.textBaseline='middle';
        g2.fillText(nm.slice(0,7),32,32);
        card.appendChild(c);
        var sp=document.createElement('span');sp.textContent=label;card.appendChild(sp);
        card.onclick=function(){insertNameSet(nm,fr[0]);var ov=document.querySelector('.ov');if(ov)document.body.removeChild(ov);};
        grid.appendChild(card);
      });
    });
    if(!n){var e3=document.createElement('div');e3.className='hint';e3.textContent='مفيش طقم بالاسم ده';grid.appendChild(e3);}
  };
  var top=document.createElement('div');top.className='libtop';
  top.innerHTML='<input id="libSearch" class="inp" placeholder="دوّر على تصميم بالاسم…" autocomplete="off">'
   +'<div class="hint" style="margin:6px 0 2px">دوس على أي تصميم يتحط في نص التصميم على طول. تقدر بعدها تكبّره/تصغّره/تلوّنه من الأدوات، وتصدّره DST من زرار DST.</div>';
  tabs.appendChild(nset);
  wrap.appendChild(top);wrap.appendChild(tabs);wrap.appendChild(grid);
  var si=el('libSearch');
  if(si)si.oninput=function(){var a=tabs.querySelector('.libtab.active');show(a?a.textContent:cats[0]);};
  show(cats[0]);
  modal('مكتبة التصميمات — '+(Object.keys(window.SHAPELIB.G).length+myShapesGet().length)+' تصميم جاهز',wrap);
}
function openName(){
  var wrap=document.createElement('div');
  wrap.innerHTML='<label class="lbl">الاسم</label><input id="nd_name" class="inp" value="محمد" placeholder="اكتب الاسم">'
   +'<label class="lbl">السنة (اختياري)</label><input id="nd_year" class="inp" value="2026" placeholder="مثال 2026">'
   +'<label class="lbl">الإطار</label><select id="nd_frame" class="inp">'
   +'<option value="laurel">غار (إكليل)</option><option value="stars">نجوم</option><option value="hearts">قلوب</option>'
   +'<option value="roses">ورود</option><option value="geo">إطار هندسي</option><option value="none">بدون إطار</option></select>'
   +'<label class="lbl">الخط</label><select id="nd_font" class="inp"><option value="default">افتراضي</option><option value="naskh">نسخ تقليدي</option><option value="kufi">كوفي</option><option value="cairo">القاهرة</option><option value="tajawal">تجوال</option></select>'
   +'<button class="btn primary" id="nd_go" style="width:100%;margin-top:12px">اعمل التصميم</button>';
  modal('تصميم باسم',wrap);
  wrap.querySelector('#nd_go').onclick=function(){
    var nm=wrap.querySelector('#nd_name').value.trim()||'محمد';
    var yr=wrap.querySelector('#nd_year').value.trim();
    var fr=wrap.querySelector('#nd_frame').value;
    var fn=wrap.querySelector('#nd_font').value;
    ensureFont(fn,function(){ buildNameDesign(nm,yr,fr,fn); var ov=document.querySelector('.ov'); if(ov)document.body.removeChild(ov); });
  };
}
function buildNameDesign(nm,yr,fr,fn){
  pushUndo();
  var cx=HOOP.w/2, cy=HOOP.h/2;
  var base=Math.min(HOOP.w,HOOP.h);
  O=[];
  var nameObj={type:'text',text:nm,x:cx,y:cy-(yr?base*0.08:0),w:Math.round(base*0.6),h:Math.round(base*0.26),rot:0,color:'#000000',stitch:'fill',density:0.3,angle:0,font:fn};
  O.push(nameObj);
  var yrObj=null;
  if(yr){yrObj={type:'text',text:yr,x:cx,y:cy+base*0.17,w:Math.round(base*0.3),h:Math.round(base*0.15),rot:0,color:'#000000',stitch:'fill',density:0.3,angle:0,font:fn};O.push(yrObj);}
  var b=[1e9,1e9,-1e9,-1e9];
  O.forEach(function(o){objPolys(o).forEach(function(p){p.forEach(function(q){if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[0]>b[2])b[2]=q[0];if(q[1]>b[3])b[3]=q[1];});});});
  var nbw=b[2]-b[0], nbh=b[3]-b[1], ncx=(b[0]+b[2])/2, ncy=(b[1]+b[3])/2;
  var nb=objPolys(nameObj), nb2=[1e9,1e9,-1e9,-1e9];
  nb.forEach(function(p){p.forEach(function(q){if(q[0]<nb2[0])nb2[0]=q[0];if(q[1]<nb2[1])nb2[1]=q[1];if(q[0]>nb2[2])nb2[2]=q[0];if(q[1]>nb2[3])nb2[3]=q[1];});});
  var nnw=nb2[2]-nb2[0], nnh=nb2[3]-nb2[1];
  var fcx=(nb2[0]+nb2[2])/2, fcy=(nb2[1]+nb2[3])/2;
  var frameColor=PAL[2];
  var fs=Math.max(nnw*1.42, (yr?nnh*3.4:nnh*2.5));
  var frW=fs, frH=fs;
  var frames=[];
  if(fr==='laurel'){frames.push({gen:'laurel',x:fcx,y:fcy,w:Math.round(frW),h:Math.round(frH),color:frameColor,stitch:'fill'});}
  else if(fr==='geo'){frames.push({gen:'frameDiamond',x:fcx,y:fcy,w:Math.round(frW),h:Math.round(frH),color:PAL[3],stitch:'running'});}
  else if(fr==='stars'||fr==='hearts'||fr==='roses'){
    var gid=fr==='stars'?'star5':(fr==='hearts'?'heart':'rose');
    var col=fr==='hearts'?PAL[0]:(fr==='roses'?PAL[6]:PAL[3]);
    var n=fr==='roses'?10:8;
    for(var i=0;i<n;i++){
      var a2=i/n*Math.PI*2-Math.PI/2;
      var deco=Math.max(6,nnh*0.5);frames.push({gen:gid,x:fcx+Math.cos(a2)*(frW/2-deco*0.55),y:fcy+Math.sin(a2)*(frH/2-deco*0.55),w:Math.round(deco),h:Math.round(deco),color:col,stitch:'fill'});
    }
  }
  frames.forEach(function(f){
    f.type='shape';f.rot=0;f.density=0.4;f.angle=45;f.role='frame';O.unshift(f);
  });
  sel=O.length-1;
  fitView();refresh();
}
/* ---------- قوالب ---------- */
function fitText(txt,shape,ratio,dyRatio){
  var r=ratio||0.78;
  return {type:'text',text:txt,x:shape.x,y:shape.y+(shape.h*(dyRatio||0)),w:Math.round(shape.w*r),h:Math.round(shape.h*r),rot:0,color:'#000000',stitch:'fill',density:0.4,angle:0};
}
var TPL=[
 ['اسم في إطار',function(){var fr={type:'shape',shape:'frame',x:150,y:150,w:180,h:96,rot:0,color:PAL[3],stitch:'running',density:0.6,angle:0,role:'frame'};
   return [fr,fitText('محمد',fr,0.74,0)];}],
 ['وسام',function(){var fr={type:'shape',gen:'frameOval',x:150,y:150,w:190,h:170,rot:0,color:PAL[3],stitch:'fill',density:0.45,angle:45,role:'frame'};
   var st={type:'shape',gen:'star5',x:150,y:52,w:46,h:46,rot:0,color:PAL[3],stitch:'fill',density:0.5,angle:45};
   return [fr,st,fitText('محمد',fr,0.62,0.03)];}],
 ['قلب واسم',function(){var h={type:'shape',shape:'heart',x:150,y:150,w:160,h:140,rot:0,color:PAL[0],stitch:'fill',density:0.5,angle:0};
   var t=fitText('محمد',h,0.80,-0.02);t.density=0.3;t.angle=45;return [h,t];}],
 ['نجمة',function(){var s={type:'shape',shape:'star',x:150,y:150,w:170,h:170,rot:0,color:PAL[3],stitch:'fill',density:0.5,angle:30};
   return [s,fitText('محمد',s,0.5,0)];}],
 ['وردة',function(){var f={type:'shape',shape:'flower',x:150,y:150,w:180,h:180,rot:0,color:PAL[6],stitch:'satin',density:0.35,angle:0};
   return [f];}],
 ['دائرة بالاسم',function(){var c={type:'shape',shape:'circle',x:150,y:150,w:190,h:190,rot:0,color:PAL[1],stitch:'running',density:0.5,angle:0};
   return [c,fitText('محمد',c,0.66,0)];}],
 ['إنجليزي',function(){return [{type:'text',text:'SARA',x:150,y:150,w:150,h:60,rot:0,color:PAL[2],stitch:'satin',density:0.35,angle:0}];}]
];
function renderTpl(){
  var t=el('tplbar');t.innerHTML='';
  TPL.forEach(function(p){
    var b=document.createElement('button');b.className='tpl';b.textContent=p[0];
    b.onclick=function(){pushUndo();O=p[1]();sel=O.length-1;try{nsFitAll(O,HOOP.w,HOOP.h,14);}catch(e){}refresh();fitView();};
    t.appendChild(b);
  });
  var bc=document.createElement('button');bc.className='tpl';bc.textContent='لوّن التصميم كله';
  bc.onclick=function(){
    if(!O.length)return;
    var col=(sel>=0&&O[sel])?O[sel].color:(O[0].color||PAL[0]);
    pushUndo();O.forEach(function(o){o.color=col;});refresh();
  };
  t.appendChild(bc);
  var bl=document.createElement('button');bl.className='tpl';bl.textContent='مكتبة الأشكال';
  bl.onclick=openLib;t.appendChild(bl);
  var bi=document.createElement('button');bi.className='tpl';bi.textContent='استيراد صورة';
  bi.onclick=function(){el('imgin').click();};
  t.appendChild(bi);
  var bu=document.createElement('button');bu.className='tpl';bu.textContent='خلفية للاسم';
  bu.onclick=newUnderlay;t.appendChild(bu);
  var bn=document.createElement('button');bn.className='tpl';bn.textContent='تصميم باسم';
  bn.onclick=openName;t.appendChild(bn);
  var bs=document.createElement('button');bs.className='tpl';bs.id='nsBtn';bs.textContent='دوّر على الاسم';
  bs.onclick=nsOpen;t.appendChild(bs);
  var b2=document.createElement('button');b2.className='tpl';b2.textContent='＋ تصميم فاضي';
  b2.onclick=function(){
    if(O.length&&!confirm('تبدأ تصميم جديد؟ التصميم الحالي فيه '+O.length+' عنصر وهيتشال (تقدر ترجع بـ↶).'))return;
    pushUndo();O=[];sel=-1;refresh();
  };
  t.appendChild(b2);
}
/* ---------- حفظ/فتح ---------- */
el('dockBtn').onclick=function(){document.querySelector('.dock').classList.toggle('open');};
/* زرار عائم واضح لتصميم جديد */
if(el('newFab'))el('newFab').onclick=function(){
  if(O.length&&!confirm('تبدأ تصميم جديد؟ التصميم الحالي فيه '+O.length+' عنصر وهيتشال (تقدر ترجع بـ↶).'))return;
  pushUndo();O=[];sel=-1;document.getElementById('pname').value='تصميم جديد';refresh();
  el('warn').textContent='تصميم جديد فاضي — ابدأ باسم أو استورد صورة.';
};
/* «تصدير DST» بينزّل ملف DST على طول — مفيش قائمة في النص. الصيغ التانية من زرار «⋯» */
el('expToggle').onclick=function(e){
  e.stopPropagation();
  var m=el('expMenu'); if(m)m.classList.remove('open');
  var d=el('dst'); if(d)d.click();
};
if(el('expMore'))el('expMore').onclick=function(e){
  e.stopPropagation();
  var m=el('expMenu'); if(!m)return;
  m.classList.toggle('open');
};
if(el('expMenu'))el('expMenu').addEventListener('click',function(e){e.stopPropagation();});
document.addEventListener('click',function(){var m=el('expMenu');if(m)m.classList.remove('open');});
['dst','exp','png'].forEach(function(id){
  var b=el(id);
  if(b)b.addEventListener('click',function(){setTimeout(function(){var m=el('expMenu');if(m)m.classList.remove('open');},50);});
});

function applyHoop(){
  var v=el('hoop').value;
  if(v==='custom'){
    if(el('customsz'))el('customsz').hidden=false;
    var u=(el('hunit')&&el('hunit').value)||'mm';
    var f=u==='cm'?10:(u==='in'?25.4:1);
    var wRaw=parseFloat(el('hw').value), hRaw=parseFloat(el('hh').value);
    if(!isFinite(wRaw)||!isFinite(hRaw))return;   /* لسه بيكتب أو مسح الخانة — منغيّرش حاجة */
    var w=wRaw*f, hh=hRaw*f;
    if(!(w>0)||!(hh>0))return;               /* خانة حرة: مفيش تقييد */
    HOOP={w:w,h:hh};
    var msg='';
    if(w>300||hh>300)msg='الإطار '+Math.round(w)+'×'+Math.round(hh)+' مم — أكبر من ٣٠٠×٣٠٠، تأكد إن الماكينة بتستوعبه';
    else if(w<5||hh<5)msg='الإطار أصغر من ٥ مم — ده صغير جدًا';
    el('warn').textContent=msg;
  }else{
    if(el('customsz'))el('customsz').hidden=true;
    if(v==='180x23')HOOP={w:180,h:23};
    else if(v==='23x180')HOOP={w:23,h:180};
    else if(v==='180x130')HOOP={w:180,h:130};
    else if(v==='100')HOOP={w:100,h:100};
    else if(v==='130x180')HOOP={w:130,h:180};
    else if(v==='180x300')HOOP={w:180,h:300};
    else if(v==='250x450')HOOP={w:250,h:450};
    else if(v==='300')HOOP={w:300,h:300};
    else HOOP={w:250,h:450};
  }
  O.forEach(function(o){o.x=Math.min(o.x,HOOP.w);o.y=Math.min(o.y,HOOP.h);});
  syncCanvasAspect();refresh();
}
el('hoop').onchange=applyHoop;
if(el('hw'))el('hw').oninput=applyHoop;
if(el('hh'))el('hh').oninput=applyHoop;
if(el('hunit'))el('hunit').onchange=applyHoop;
el('unit').onchange=function(){UNIT=this.value;refreshProps();};
/* ---------- نسخ وحذف العنصر (كانت أزرار من غير وظيفة) ---------- */
if(el('dup'))el('dup').onclick=function(){
  if(sel<0||!O[sel]){el('warn').textContent='⧉ اختار عنصر الأول عشان يتنسخ';return;}
  pushUndo();
  var cp=JSON.parse(JSON.stringify(O[sel]));
  cp.x=Math.min(HOOP.w-1,(cp.x||0)+6);cp.y=Math.min(HOOP.h-1,(cp.y||0)+6);
  delete cp.role;delete cp._w0;delete cp._h0;
  O.splice(sel+1,0,cp);sel=sel+1;
  refresh();
  el('warn').textContent='⧉ اتنسخ عنصر جديد — حرّكه من مكانه';
};
if(el('del'))el('del').onclick=function(){
  if(sel<0||!O[sel]){el('warn').textContent='اختار عنصر الأول عشان يتحذف';return;}
  pushUndo();O.splice(sel,1);sel=-1;refresh();
  el('warn').textContent='العنصر اتحذف — تقدر ترجّعه بـ↶ تراجع';
};
el('savep').onclick=async function(){
  var data={name:el('pname').value,objects:O,v:2};
  try{localStorage.setItem('tatreez_project',JSON.stringify(data));}catch(e){}
  var fname=latinName(designName())+'.TJSON';
  var blob=new Blob([JSON.stringify(data,null,1)],{type:'application/json'});
  /* iOS Safari: التنزيل المباشر ساعات بيفتح معاينة — بنجرّب share sheet الأول لو متاح */
  try{
    var f=new File([blob],fname,{type:'application/json'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){
      await navigator.share({files:[f],title:fname});
      el('warn').textContent='اتحفظ مشروعك (.TJSON) عن طريق قائمة المشاركة — اختار «حفظ في الملفات».';
      return;
    }
  }catch(e){}
  var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fname;
  a.rel='noopener';document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},4000);
  el('warn').textContent='اتحفظ مشروعك (.TJSON) — ده ملف شغل تقدر تفتحه تاني، مش ملف تطريز. للماكينة اضغط «تصدير DST».';
};
el('openp').onclick=function(){el('warn').textContent='اختار ملف .tjson من جهازك';el('filein').click();};
function batchShapes(files){
  var arr=myShapesGet(),done=0,failed=0,i=0;
  el('warn').textContent='بستورد '+files.length+' صورة…';
  (function next(){
    if(i>=files.length){
      myShapesSet(arr);
      el('warn').textContent='اتحفظ '+done+' شكل في المكتبة'+(failed?(' — '+failed+' فشل'):'')+' (أدوات ← مكتبة الأشكال ← شكلي)';
      return;
    }
    var f=files[i++],url=URL.createObjectURL(f),img=new Image();
    img.onload=function(){
      var MAX=280,sc=Math.min(1,MAX/Math.max(img.width,img.height));
      var w=Math.max(8,Math.round(img.width*sc)),h=Math.max(8,Math.round(img.height*sc));
      var c=document.createElement('canvas');c.width=w;c.height=h;
      var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(img,0,0,w,h);
      try{
        var data=g.getImageData(0,0,w,h).data;
        var res=Emb.imageToPolys(data,w,h,{threshold:'auto',targetMM:80});
        if(res.polys&&res.polys.length){
          arr.push({id:'my'+Date.now()+'_'+done,name:(f.name||'شكل').replace(/\.[a-z0-9]+$/i,''),polys:res.polys,ts:Date.now()});
          done++;
        }else failed++;
      }catch(e){failed++;}
      URL.revokeObjectURL(url);next();
    };
    img.onerror=function(){failed++;URL.revokeObjectURL(url);next();};
    img.src=url;
  })();
}
/* استبدل العنصر المحدد بصورة → تتتبع غرز وتاخد نفس موضعه ومقاسه */
function replaceWithImage(file){
  if(sel<0||!O[sel]){el('warn').textContent='اختار العنصر الأول من لوحة «تعديل»';return;}
  var o=O[sel], url=URL.createObjectURL(file), img=new Image();
  img.onload=function(){
    var MAX=300,sc=Math.min(1,MAX/Math.max(img.width,img.height));
    var w=Math.max(8,Math.round(img.width*sc)),h=Math.max(8,Math.round(img.height*sc));
    var c=document.createElement('canvas');c.width=w;c.height=h;
    var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(img,0,0,w,h);
    try{
      var data=g.getImageData(0,0,w,h).data;
      var res=Emb.imageToPolys(data,w,h,{threshold:'auto',targetMM:80});
      if(!res.polys||!res.polys.length){el('warn').textContent='الصورة مفيهاش شكل واضح — جرّب صورة بخطوط أوضح';return;}
      pushUndo();
      var keep={x:o.x,y:o.y,w:o.w,h:o.h,rot:o.rot||0};
      O[sel]={type:'img',polys:res.polys,x:keep.x,y:keep.y,w:keep.w,h:keep.h,rot:keep.rot,
              color:o.color||PAL[0],stitch:o.stitch||'fill',density:o.density||0.4,angle:o.angle||0,
              name:(o.name||'شكل')+' (صورة)'};
      commit();
      el('warn').textContent='اتستبدل العنصر بصورة — نفس الموضع والمقاس';
      if(window.libDiag)libDiag('استبدال بصورة: نجح');
    }catch(e){el('warn').textContent='الاستبدال فشل: '+((e&&e.message)||e);}
    finally{URL.revokeObjectURL(url);}
  };
  img.onerror=function(){el('warn').textContent='الصورة مش مقروءة';URL.revokeObjectURL(url);};
  img.src=url;
}
window.replaceWithImage=replaceWithImage;
setTimeout(function(){
  var b=el('repImgBtn'),f=el('repImg');
  if(b&&f){
    b.onclick=function(e){e.preventDefault();f.click();};
    f.onchange=function(){var fl=this.files&&this.files[0];this.value='';if(fl)replaceWithImage(fl);};
  }
},1200);
el('imgin').onchange=function(e){
  var files=[].slice.call(e.target.files||[]);
  e.target.value='';
  if(!files.length)return;
  if(files.length>1){batchShapes(files);return;}
  importImageFile(files[0]);
};
if(el('imgRe'))el('imgRe').onclick=function(){retraceImg();};
if(el('imgMode'))el('imgMode').onchange=function(){
  var o=(sel>=0&&O[sel]&&O[sel].type==='img')?O[sel]:(IMG.obj||null);
  if(!o||!o.polys||!o.polys.length){el('warn').textContent='اختار صورة مستوردة الأول';return;}
  pushUndo();
  var m=applyImgMode(o,o.polys);
  refresh();
  el('warn').textContent='نمط الغرزة: '+(m==='outline'?'حواف (أوت لاين)':'تعبئة')+' — '+objStitches(o).length+' غرزة';
};
if(el('imgThr'))el('imgThr').addEventListener('input',function(){if(el('imgThrv'))el('imgThrv').textContent=this.value;});
if(el('imgThr'))el('imgThr').addEventListener('change',function(){retraceImg();});
if(el('imgInv'))el('imgInv').onchange=function(){retraceImg();};
if(el('imgEps'))el('imgEps').onchange=function(){retraceImg();};
if(el('imgLoops'))el('imgLoops').onchange=function(){retraceImg();};


/* ---------- طي أقسام اللوحة الجانبية: خصائص العنصر مفتوحة والباقي «خيارات متقدمة» ---------- */
function foldDock(){
  var hs=document.querySelectorAll('.dock .dh');
  if(!hs.length)return;
  var mobile=window.matchMedia&&window.matchMedia('(max-width:640px)').matches;
  Array.prototype.forEach.call(hs,function(h,i){
    if(i===0)return;
    if(h.dataset.folded)return;
    h.dataset.folded='1';
    h.classList.add('foldable');
    var wrap=document.createElement('div');
    wrap.className='dsec';
    var n=h.nextSibling;
    while(n&&!(n.nodeType===1&&n.classList.contains('dh'))){
      var nx=n.nextSibling; wrap.appendChild(n); n=nx;
    }
    h.parentNode.insertBefore(wrap,h.nextSibling);
    var open=!mobile;
    wrap.hidden=!open; h.dataset.open=open?'1':'0';
    h.addEventListener('click',function(){
      var o=wrap.hidden; wrap.hidden=!o; h.dataset.open=o?'1':'0';
    });
  });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',foldDock);else setTimeout(foldDock,0);

/* زر «المزيد» بيفتح/يقفل الأدوات الإضافية */
if(el('pdfBtn'))el('pdfBtn').onclick=exportPDF;
if(el('railMore'))el('railMore').onclick=function(){
  var x=el('railExtra'); if(!x)return;
  x.hidden=!x.hidden;
  this.classList.toggle('active',!x.hidden);
};
if(el('imgFlipY'))el('imgFlipY').onchange=function(){
  var o=IMG.obj;
  if(!o||o.type!=='img'||!o.polys||!o.polys.length)return;
  pushUndo();
  if(o.basePolys)o.basePolys=flipPolysY(o.basePolys);
  o.polys=flipPolysY(o.polys);
  o._pv=(o._pv||0)+1;
  commit();
};

/* ---------- مكتبة التصاميم ---------- */

/* ---------- ضغط غرز العناصر المستوردة عشان المكتبة تشيل تصميمات كتير ---------- */
function packRaw(raw){
  var n=raw.length, buf=new ArrayBuffer(4+n*4+Math.ceil(n/8)), dv=new DataView(buf), u8=new Uint8Array(buf);
  dv.setUint32(0,n,true);
  var px=0,py=0;
  for(var i=0;i<n;i++){
    var q=raw[i], dx=Math.round((q.x-px)*10), dy=Math.round((q.y-py)*10);
    px=q.x;py=q.y;
    dv.setInt16(4+i*4,Math.max(-32768,Math.min(32767,dx)),true);
    dv.setInt16(6+i*4,Math.max(-32768,Math.min(32767,dy)),true);
    if(q.jump)u8[4+n*4+(i>>3)]|=(1<<(i&7));
  }
  var s='';u8.forEach(function(b){s+=String.fromCharCode(b);});
  return {p:btoa(s),n:n};
}
function unpackRaw(pk){
  if(!pk||!pk.p)return null;
  var s=atob(pk.p), u8=new Uint8Array(s.length);
  for(var i=0;i<s.length;i++)u8[i]=s.charCodeAt(i);
  var dv=new DataView(u8.buffer), n=dv.getUint32(0,true), out=[], px=0,py=0;
  for(var j=0;j<n;j++){
    px+=dv.getInt16(4+j*4,true)/10; py+=dv.getInt16(6+j*4,true)/10;
    var jp=(u8[4+n*4+(j>>3)]>>(j&7))&1;
    out.push({x:px,y:py,jump:!!jp});
  }
  return out;
}
function packObjects(objs){
  return (objs||[]).map(function(o){
    var c=JSON.parse(JSON.stringify(o));
    if(c.type==='import'&&c.raw&&c.raw.length){c._pk=packRaw(c.raw);delete c.raw;}
    return c;
  });
}
function unpackObjects(objs){
  return (objs||[]).map(function(o){
    var c=JSON.parse(JSON.stringify(o));
    if(c._pk){c.raw=unpackRaw(c._pk);delete c._pk;}
    return c;
  });
}

var LIBKEY='tz_library_v1';
/* معرّف فريد لكل تصميم — كان Date.now() لوحده، وسريع ممكن يتكرر */
function uid(pfx){return (pfx||'d')+Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
var libCurId=null;   /* التصميم المفتوح من المكتبة: الحفظ بيعدّله بدل ما يعمل نسخة */
/* بصمة التصميم — كانت منادية في الاستيراد ومش موجودة، فكان أي ملف DST يفشل بصمت */
function hashDesign(d){
  try{
    var s=((d&&d.hoop&&d.hoop.w)||'')+'x'+((d&&d.hoop&&d.hoop.h)||'')+'|'+JSON.stringify((d&&d.objects)||[]);  /* من غير الاسم */
    var h=5381;for(var i=0;i<s.length;i++){h=((h<<5)+h+s.charCodeAt(i))|0;}
    return 'h'+(h>>>0).toString(36)+'_'+s.length.toString(36);
  }catch(e){return '';}
}
/* ===== تخزين المكتبة في IndexedDB (بدل localStorage المحدود) ===== */
var LIBCACHE=null, IDB=null, libBooted=false, persisted={};
function idbOpen(){
  return new Promise(function(res,rej){
    var r=indexedDB.open('tatreez',1);
    r.onupgradeneeded=function(){var db=r.result;
      if(!db.objectStoreNames.contains('designs'))db.createObjectStore('designs',{keyPath:'id'});
      if(!db.objectStoreNames.contains('meta'))db.createObjectStore('meta');};
    r.onsuccess=function(){res(r.result);};
    r.onerror=function(){rej(r.error||new Error('idb'));};
  });
}
function idbAll(db){
  return new Promise(function(res,rej){
    var t=db.transaction('designs','readonly'),q=t.objectStore('designs').getAll();
    q.onsuccess=function(){res(q.result||[]);};q.onerror=function(){rej(q.error);};
  });
}
function idbPutAll(db,arr){
  return new Promise(function(res,rej){
    if(!arr.length)return res(0);
    var t=db.transaction('designs','readwrite'),st=t.objectStore('designs');
    arr.forEach(function(d){try{st.put(d);}catch(e){}});
    t.oncomplete=function(){res(arr.length);};
    t.onerror=function(){rej(t.error||new Error('quota'));};
    t.onabort=function(){rej(t.error||new Error('quota'));};
  });
}
function idbDel(db,ids){
  return new Promise(function(res){
    if(!ids.length)return res();
    var t=db.transaction('designs','readwrite'),st=t.objectStore('designs');
    ids.forEach(function(id){try{st.delete(id);}catch(e){}});
    t.oncomplete=function(){res();};t.onerror=function(){res();};
  });
}
function libQuotaMsg(e){
  var m='مساحة المتصفح اتملّت — امسح أقدم تصميم من المكتبة أو ارفعهم للسحابة';
  if(e&&e.name)m+=' ('+e.name+')';
  try{el('warn').textContent=m;}catch(_){}
  try{if(window.libToast)libToast(m);}catch(_){}
  if(window.libDiag)libDiag('تخزين: فشل',e||new Error('quota'));
  libSpace();
}
function designSig(d){try{return hashDesign(d)+'|'+(d.ts||'')+'|'+designSize(d)+'|'+String(d.name||'');}catch(e){return 'x';}}
function libPersist(arr){
  if(!IDB)return;
  var ids={},changed=[];
  arr.forEach(function(d){if(!d||!d.id)return;ids[d.id]=1;if(persisted[d.id]!==designSig(d))changed.push(d);});
  var gone=Object.keys(persisted).filter(function(id){return !ids[id];});
  idbPutAll(IDB,changed).then(function(){
    changed.forEach(function(d){persisted[d.id]=designSig(d);});
    return idbDel(IDB,gone);
  }).then(function(){gone.forEach(function(id){delete persisted[id];});libSpace();})
    .catch(function(e){libQuotaMsg(e);});
}
function libGet(){
  if(LIBCACHE)return LIBCACHE;
  try{LIBCACHE=JSON.parse(localStorage.getItem(LIBKEY)||'[]')||[];}catch(e){LIBCACHE=[];}
  return LIBCACHE;
}
function libPut(arr){
  LIBCACHE=arr;
  if(!IDB){
    /* لسه IndexedDB مفتوحش: نسيب نسخة صغيرة في localStorage لحد ما يجهز */
    try{localStorage.setItem(LIBKEY,JSON.stringify(arr));}catch(e){libQuotaMsg(e);return false;}
    return true;
  }
  libPersist(arr);
  return true;
}
var LIB_CAP=1000*1048576;   /* سقف التطبيق: ١٠٠٠ ميجا */
function designSize(d){
  try{
    var s=JSON.stringify(d&&d.objects||[]);
    var b=(typeof Blob!=='undefined')?new Blob([s]).size:s.length;
    var t=(d&&d.thumb)?Math.round(d.thumb.length*0.75):0;
    return b+t;
  }catch(e){return 0;}
}
function libUsed(){var a=libGet(),t=0;for(var i=0;i<a.length;i++)t+=designSize(a[i]);return t;}
/* إظهار/إخفاء أرقام العناصر — مخفية افتراضيًا وتتحفظ في الإعدادات */
try{window.__showNums=(localStorage.getItem('tz_shownums')==='1');}catch(e){window.__showNums=false;}
function numsLabel(){
  var b=el('numsBtn');
  if(b)b.textContent=window.__showNums?'الأرقام ✓':'الأرقام';
}
function toggleNums(){
  window.__showNums=!window.__showNums;
  try{localStorage.setItem('tz_shownums',window.__showNums?'1':'0');}catch(e){}
  numsLabel();draw();
  el('warn').textContent=window.__showNums?'الأرقام ظاهرة على الكانفس':'الأرقام مخفية';
}
window.toggleNums=toggleNums;
setTimeout(function(){
  var b=el('numsBtn');
  if(b){b.onclick=function(e){e.preventDefault();e.stopPropagation();toggleNums();};numsLabel();}
},1200);
function libExportFile(){
  try{
    var arr=libGet();
    if(!arr.length){el('warn').textContent='المكتبة فاضية — مفيش حاجة تتصدّر';return false;}
    var payload={app:'tatreez',ver:(window.APPVER||''),exportedAt:new Date().toISOString(),count:arr.length,designs:arr};
    var json=JSON.stringify(payload);
    var name='tatreez-library-'+new Date().toISOString().slice(0,10)+'.json';
    var enc=new TextEncoder().encode(json);
    download(enc,name);
    var msg='اتصدّر ملف فيه '+arr.length+' تصميم ('+Math.round(json.length/1048576*10)/10+' ميجا)';
    el('warn').textContent=msg;
    if(window.libToast)libToast(msg);
    if(window.libDiag)libDiag('تصدير المكتبة: '+msg);
    return true;
  }catch(e){el('warn').textContent='التصدير فشل: '+((e&&e.message)||e);if(window.libDiag)libDiag('تصدير المكتبة: فشل',e);return false;}
}
window.libExportFile=libExportFile;
function libSpace(){
  var box=el('lsSpace');
  var used=libUsed(),n=libGet().length,mb=used/1048576;
  if(box){
    box.textContent='المساحة المستخدمة: '+mb.toFixed(1)+' ميجا من '+Math.round(LIB_CAP/1048576)+' ميجا · '+n+' تصميم';
    box.className='libstat'+(mb>=1000?' libfull':(mb>=800?' libwarn':''));
  }
  var top=el('lsTop5');
  if(top){
    if(mb>=800){
      var arr=libGet().slice().sort(function(a,b){return designSize(b)-designSize(a);}).slice(0,5);
      var h='<b>أكبر 5 تصميمات — امسح واحد لو المساحة ضاقت:</b>';
      top.innerHTML=h;
      arr.forEach(function(d){
        var row=document.createElement('div');row.className='top5row';
        var nm=document.createElement('span');nm.textContent=(d.name||'بدون اسم')+' — '+(designSize(d)/1048576).toFixed(1)+' ميجا';
        var b=document.createElement('button');b.type='button';b.textContent='امسح';
        b.setAttribute('data-action','lib-del');b.setAttribute('data-id',d.id);
        row.appendChild(nm);row.appendChild(b);top.appendChild(row);
      });
      if(mb>=1000&&window.TZCLOUD&&TZCLOUD.pushAll){
        var up=document.createElement('button');up.type='button';up.className='btn sm gold';up.textContent='ارفع المكتبة للسحابة';
        up.onclick=function(){TZCLOUD.pushAll();};
        top.appendChild(up);
      }
      top.style.display='';
    }else{top.innerHTML='';top.style.display='none';}
  }
}

function libBoot(){
  if(libBooted)return Promise.resolve();
  libBooted=true;
  return idbOpen().then(function(db){
    IDB=db;
    return idbAll(db).then(function(rows){
      var legacy=[];try{legacy=JSON.parse(localStorage.getItem(LIBKEY)||'[]')||[];}catch(e){}
      if(legacy.length){
        var have={};rows.forEach(function(r){have[r.id]=1;});
        var add=legacy.filter(function(d){return d&&d.id&&!have[d.id];});
        return idbPutAll(db,add).then(function(){
          try{localStorage.removeItem(LIBKEY);}catch(e){}
          if(window.libDiag)libDiag('هجرة المكتبة: '+add.length+' تصميم اتنقلوا لـIndexedDB');
          return rows.concat(add);
        });
      }
      return rows;
    });
  }).then(function(rows){
    rows.sort(function(a,b){return (a.ts||0)-(b.ts||0);});
    LIBCACHE=rows;
    rows.forEach(function(r){persisted[r.id]=designSig(r);});
    if(window.libRender)libRender();
    if(window.libStats)libStats();
    if(window.TZLIB&&TZLIB.render)TZLIB.render('');
    libSpace();
    setTimeout(queueThumbs,600);
  }).catch(function(e){
    if(window.libDiag)libDiag('IndexedDB مش متاح — بنكمل على localStorage',e);
  });
}
function libThumb(){
  var t=document.createElement('canvas');t.width=150;t.height=100;
  var g=t.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,150,100);
  var sc=Math.min(150/cv.width,100/cv.height);
  g.drawImage(cv,(150-cv.width*sc)/2,(100-cv.height*sc)/2,cv.width*sc,cv.height*sc);
  return t.toDataURL('image/jpeg',0.6);
}
function libRender(){
  var box=el('libList');if(!box)return;
  var arr=libGet();box.innerHTML='';
  if(!arr.length){box.innerHTML='<div class="empty">لسه مفيش تصاميم محفوظة</div>';return;}
  arr.slice().reverse().forEach(function(it){
    var d=document.createElement('div');d.className='it';
    d.innerHTML='<img src="'+(it.thumb||'')+'" alt=""><div class="nm">'+String(it.name||'بدون اسم').replace(/[<>&]/g,'')+'</div>'
      +'<div class="row"><button data-a="open">افتح</button><button class="dl" data-a="del">امسح</button></div>';
    d.querySelector('[data-a="open"]').onclick=function(){
      pushUndo();O=unpackObjects(it.objects||[]);sel=-1;
      if(it.hoop&&it.hoop.w){HOOP.w=it.hoop.w;HOOP.h=it.hoop.h;}
      el('pname').value=it.name||'تصميم';fitView();refresh();
      el('warn').textContent='فتحت: '+(it.name||'تصميم');
    };
    d.querySelector('[data-a="del"]').onclick=function(){
      if(!confirm('تمسح «'+(it.name||'تصميم')+'» من المكتبة؟'))return;
      libPut(libGet().filter(function(x){return x.id!==it.id;}));libRender();
    };
    box.appendChild(d);
  });
}
function libStats(){
  var box=el('libStat');
  if(!box)return;
  var n=0,bytes=0,ok='—';
  try{
    var arr=libGet();
    n=arr.length;
    try{bytes=Math.round(JSON.stringify(arr).length/1024);}catch(e){bytes=0;}
    var k='__tzt';localStorage.setItem(k,'1');ok=(localStorage.getItem(k)==='1')?'شغال':'مقفول';localStorage.removeItem(k);
  }catch(e){ok='مقفول ('+((e&&e.name)||'error')+')';}
  var mb=(libUsed()/1048576);
  box.textContent='المكتبة: '+n+' تصميم · '+mb.toFixed(1)+' من '+Math.round(LIB_CAP/1048576)+' ميجا · التخزين '+ok;
}
function saveToLibrary(src){
  try{
    el('warn').textContent='جاري الحفظ…';
    if(window.libToast)libToast('جاري الحفظ…');
    if(!O||!O.length){el('warn').textContent='مفيش حاجة على اللوحة تتحفظ — ضيف اسم أو شكل الأول';return false;}
    var thumb='';
    try{draw();thumb=libThumb();}catch(e){thumb='';}
    var arr=libGet();
    var nm=((el('pname')||{}).value||'').trim()||'تصميم';
    var rec={name:nm,ts:Date.now(),hoop:{w:HOOP.w,h:HOOP.h},objects:packObjects(O),thumb:thumb};
    /* المصغّرة بتترسم من الغرز نفسها ومقصوّصة على التصميم — مش صورة الكانفس كله */
    try{var _t2=thumbFromDesign(rec);if(_t2)rec.thumb=_t2;}catch(e){}
    rec.tv=2;
    var idx=-1;
    if(libCurId){for(var q=0;q<arr.length;q++){if(arr[q].id===libCurId){idx=q;break;}}}
    var updated=false;
    var used=libUsed(), oldSize=(idx>=0?designSize(arr[idx]):0);
    if(used-oldSize+designSize(rec)>LIB_CAP){
      var msg='المكتبة وصلت 1000 ميجا — امسح تصميم قديم أو ارفعه للسحابة';
      el('warn').textContent=msg;
      if(window.libToast)libToast(msg);
      if(window.libDiag)libDiag('حفظ: مرفوض — السقف 1000 ميجا');
      libSpace();
      if(window.TZLIB&&!libSheetEl.classList.contains('on'))libSheetOpen();
      return false;
    }
    if(idx>=0){ rec.id=libCurId; arr[idx]=rec; updated=true; }
    else { rec.id=uid(); arr.push(rec); libCurId=rec.id; }
    if(!libPut(arr)){
      el('warn').textContent='مساحة تخزين المتصفح اتملّت — امسح تصميم قديم من المكتبة وجرّب تاني';
      if(window.libToast)libToast('فشل الحفظ: التخزين اتملّى');
      libStats();return false;
    }
    libRender();libStats();
    if(window.TZLIB&&TZLIB.render)TZLIB.render(el('lsSearch')?el('lsSearch').value:'');
    el('warn').textContent=(updated?'اتحدّث التصميم في المكتبة':'اتحفظ في المكتبة')+' — هيفضل موجود على الجهاز ده';
    if(window.libToast)libToast((updated?'اتحدّث':'اتحفظ')+' «'+nm+'» في المكتبة');
    if(window.TZCLOUD&&TZCLOUD.signedIn){
      TZCLOUD.put([rec]).then(function(r){
        el('warn').textContent='اتحفظ محليًا'+(r&&r.ok?' واترفع للسحابة ✓':' — الرفع للسحابة فشل');
      }).catch(function(){});
    }
    return true;
  }catch(err){
    el('warn').textContent='الحفظ فشل: '+((err&&err.message)||err);
    if(window.libToast)libToast('الحفظ فشل: '+((err&&err.message)||err));
    libStats();
    return false;
  }
}
function bindSave(){
  /* الربط بقى تفويض عام على [data-action="lib-save"] — هنا بس مساحة اللمس */
  var b=el('libSave');
  if(!b)return;
  b.style.touchAction='manipulation';
  b.style.minHeight='44px';
  b.style.minWidth='44px';
}
bindSave();
setTimeout(bindSave,1200);setTimeout(bindSave,3000);
setTimeout(libStats,1500);setTimeout(libStats,4000);
window.saveToLibrary=saveToLibrary;window.libStats=libStats;
/* استيراد مكتبة كاملة من ملف واحد */
/* #libImport بقى عليه data-action="lib-import" — التفويض العام بيتولاه */
if(el('libFile'))el('libFile').onchange=function(e){
  var all=[].slice.call(this.files||[]);this.value='';
  if(!all.length)return;
  var okExt=/.(dst|dsb|json)$/i;
  var files=all.filter(function(f){return okExt.test(f.name||'');});
  var skipped=all.length-files.length;
  if(!files.length){el('warn').textContent='اتجاهل '+skipped+' ملف مش DST — اختار ملفات .dst أو .json';return;}
  var cur=libGet();
  var seenHash={},seenName={};
  cur.forEach(function(x){
    seenName[x.name]=1;
    try{seenHash[hashDesign(x)]=1;}catch(err){}
  });
  var added=0,dups=0,bad=[],pending=files.length;
  function done(){
    if(--pending>0)return;
    var saved=libPut(cur);            /* الاستيراد كان بيضيع: الأراي مكانت بتتحفظش */
    libRender();
    var msg='اتضاف '+added+' تصميم من الملف (الإجمالي '+cur.length+')';
    if(skipped)msg+=' · تجاهل '+skipped+' ملف مش DST';
    if(dups)msg+=' · اتخطى '+dups+' مكرر';
    if(bad.length)msg+=' · ملفات مش سليمة: '+bad.join('، ');
    if(!saved)msg+=' — التخزين اتملّى، الملفات مش اتحفظت';
    el('warn').textContent=msg;
    if(window.libToast&&added)libToast(msg);
    if(window.libDiag)libDiag('استيراد: '+(added?'نجح — ':'مفيش جديد — ')+msg);
    if(window.libStats)libStats();
    if(window.TZLIB&&TZLIB.render)TZLIB.render(el('lsSearch')?el('lsSearch').value:'');
  }
  files.forEach(function(f){
    var nm=(f.name||'').toLowerCase();
    if(/\.json$/.test(nm)){
      var rj=new FileReader();
      rj.onload=function(){
        try{
          var d=JSON.parse(rj.result),arr=Array.isArray(d)?d:(d.designs||[]);
          arr.forEach(function(it){
            if(!it||!it.objects)return;
            var h='';try{h=hashDesign(it);}catch(err){}
            if((h&&seenHash[h])||seenName[it.name]){dups++;return;}
            it.id=it.id||('d'+Date.now()+Math.random().toString(36).slice(2,7));
            cur.push(it);seenName[it.name]=1;if(h)seenHash[h]=1;added++;
          });
        }catch(err){bad.push(f.name+' ('+((err&&err.message)||err)+')');}
        done();
      };
      rj.readAsText(f);return;
    }
    /* ملف تطريز */
    var rb=new FileReader();
    rb.onload=function(){
      try{
        var X=window.TZEXTRA;if(!X)throw new Error('no parser');
        var p=X.parseDST(rb.result);
        if(!p.stitches.length)throw new Error('مفيش غرز');
        var b=[1e9,1e9,-1e9,-1e9];
        p.stitches.forEach(function(q){if(q.x<b[0])b[0]=q.x;if(q.y<b[1])b[1]=q.y;if(q.x>b[2])b[2]=q.x;if(q.y>b[3])b[3]=q.y;});
        var w=Math.max(1,b[2]-b[0]),h=Math.max(1,b[3]-b[1]);
        var obj={type:'import',raw:p.stitches,x:Math.round(w)/2+5,y:Math.round(h)/2+5,w:Math.round(w),h:Math.round(h),rot:0,color:PAL[8],stitch:'import',name:f.name};
        var _parts=partsFromImportObj(obj,30);   /* الفكّ التلقائي: أي DST مستورد يدخل مقسّم لعناصره */
        var entry={id:'d'+Date.now()+Math.random().toString(36).slice(2,7),
                   name:'DST '+(cur.length+1)+' — '+Math.round(w)+'×'+Math.round(h)+' مم — '+p.stitches.length+' غرزة',
                   ts:Date.now(),hoop:{w:Math.ceil(w*1.1),h:Math.ceil(h*1.1)},
                   objects:packObjects(_parts||[obj]),thumb:''};
        var hh=hashDesign({hoop:entry.hoop,objects:entry.objects});  /* من غير الاسم: نفس الملف = نفس البصمة */
        if(seenHash[hh]||seenName[entry.name]){dups++;done();return;}
        /* صورة مصغّرة من التصميم نفسه */
        try{entry.thumb=thumbFromDesign(entry);}catch(err){}
        entry.tv=2;
        cur.push(entry);seenName[entry.name]=1;seenHash[hh]=1;added++;
      }catch(err){bad.push(f.name+' ('+((err&&err.message)||err)+')');}
      done();
    };
    rb.readAsArrayBuffer(f);
  });
};
el('filein').onchange=function(e){
  var f=e.target.files[0];if(!f)return;
  var r=new FileReader();
  r.onload=function(){try{var d=JSON.parse(r.result);if(d.objects){pushUndo();O=d.objects;el('pname').value=d.name||'مشروع';sel=-1;refresh();}}catch(err){alert('الملف مش صالح');}};
  r.readAsText(f);
};
try{var sv=localStorage.getItem('tatreez_project');
  if(sv){var d=JSON.parse(sv);if(d.objects&&d.objects.length){O=d.objects;el('pname').value=d.name||'تصميم';}}
}catch(e){}
/* ---------- تصدير ---------- */
function bytesToB64(bytes){
  var CH=0x8000,s='',i;
  for(i=0;i<bytes.length;i+=CH){s+=String.fromCharCode.apply(null,bytes.subarray?bytes.subarray(i,i+CH):Array.prototype.slice.call(bytes,i,i+CH));}
  return btoa(s);
}
function download(bytes,name){
  /* جوه تطبيق الأندرويد: تحميل الـ blob مش بيشتغل في الـ WebView، فبنمرر الملف للجسر الأصلي */
  try{
    if(window.Android&&window.Android.saveFileB64){window.Android.saveFileB64(name,bytesToB64(bytes),'application/octet-stream');return;}
  }catch(e){}
  var b=new Blob([bytes],{type:'application/octet-stream'});
  var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;
  document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},4000);
}
function loadAllFonts(cb){
  var names={};O.forEach(function(o){if(o.type==='text'&&o.font&&o.font!=='default')names[o.font]=1;});
  var list=Object.keys(names),i=0;
  (function step(){if(i>=list.length){cb();return;}ensureFont(list[i++],step);})();
}
/* ---------- محاكاة الغرز خطوة بخطوة ---------- */
var SIM={on:false,i:0,raf:0,speed:8,list:[],bg:null};
function simList(){
  var out=[];
  buildBlocks(exportObjs()).forEach(function(bl){
    bl.stitches.forEach(function(s){out.push({x:s.x,y:s.y,c:bl.color,jump:!!s.jump});});
  });
  return out;
}
function simStop(){
  if(SIM.raf)cancelAnimationFrame(SIM.raf);
  SIM.raf=0;SIM.on=false;
  var b=el('simbtn');if(b){b.textContent='▶';b.classList.remove('on');}
  var st=el('simstat');if(st)st.textContent='';
  draw();
}
function simStart(){
  SIM.list=simList();
  if(!SIM.list.length){alert('ضيف عنصر الأول');return;}
  draw();
  SIM.bg=document.createElement('canvas');SIM.bg.width=cv.width;SIM.bg.height=cv.height;
  SIM.bg.getContext('2d').drawImage(cv,0,0);
  SIM.on=true;SIM.i=0;
  var b=el('simbtn');if(b){b.textContent='⏸';b.classList.add('on');}
  (function step(){
    if(!SIM.on)return;
    SIM.i+=SIM.speed;
    if(SIM.i>=SIM.list.length){SIM.i=SIM.list.length;simDraw();
      SIM.on=false;var b2=el('simbtn');if(b2){b2.textContent='▶';b2.classList.remove('on');}
      var st=el('simstat');if(st)st.textContent='خلصت المحاكاة: '+SIM.list.length+' غرزة';return;}
    simDraw();
    SIM.raf=requestAnimationFrame(step);
  })();
}
function simDraw(){
  if(SIM.bg)ctx.drawImage(SIM.bg,0,0);
  var list=SIM.list;
  ctx.save();
  ctx.fillStyle='rgba(255,255,255,.8)';ctx.fillRect(0,0,cv.width,cv.height);
  ctx.strokeStyle='#8fa6c8';ctx.lineWidth=2;ctx.strokeRect(view.ox,view.oy,HOOP.w*view.z,HOOP.h*view.z);
  ctx.lineWidth=Math.max(1,view.z*0.22);
  var prev=null;
  for(var k=0;k<SIM.i&&k<list.length;k++){
    var s=list[k];
    if(s.jump||!prev){prev=s;continue;}
    var p1=toScreen(prev.x,prev.y),p2=toScreen(s.x,s.y);
    ctx.strokeStyle=s.c;ctx.beginPath();ctx.moveTo(p1[0],p1[1]);ctx.lineTo(p2[0],p2[1]);ctx.stroke();
    prev=s;
  }
  if(SIM.i>0){
    var cur=list[Math.min(SIM.i,list.length)-1],p=toScreen(cur.x,cur.y);
    ctx.beginPath();ctx.arc(p[0],p[1],Math.max(4,view.z*0.9),0,Math.PI*2);
    ctx.fillStyle='#e53935';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
  }
  ctx.restore();
  var st=el('simstat');if(st)st.textContent='محاكاة: '+SIM.i+' / '+list.length+' غرزة';
}
if(el('simbtn'))el('simbtn').onclick=function(){if(SIM.on)simStop();else simStart();};

/* ---------- اسم الملف للماكينة: 8.3 بحروف لاتينية كبيرة ---------- */
var AR2LAT={'ا':'A','أ':'A','إ':'E','آ':'A','ب':'B','ت':'T','ث':'TH','ج':'J','ح':'H','خ':'KH','د':'D','ذ':'DH','ر':'R','ز':'Z','س':'S','ش':'SH','ص':'S','ض':'D','ط':'T','ظ':'Z','ع':'A','غ':'GH','ف':'F','ق':'Q','ك':'K','ل':'L','م':'M','ن':'N','ه':'H','ة':'H','و':'W','ؤ':'O','ي':'Y','ئ':'E','ى':'A','ء':'','\u064B':'','\u064C':'','\u064D':'','\u064E':'','\u064F':'','\u0650':'','\u0651':'','\u0652':'','\u0640':''};
var NAME8={'محمد':'MOHAMED','أحمد':'AHMED','احمد':'AHMED','محمود':'MAHMOUD','مصطفى':'MOSTAFA','مصطفي':'MOSTAFA','إبراهيم':'IBRAHIM','ابراهيم':'IBRAHIM','علي':'ALI','على':'ALI','عمر':'OMAR','خالد':'KHALED','حسن':'HASSAN','حسين':'HUSSEIN','يوسف':'YOUSEF','كريم':'KARIM','سارة':'SARA','ساره':'SARA','فاطمة':'FATMA','فاطمه':'FATMA','مريم':'MARIAM','نورة':'NOURA','نوره':'NOURA','نور':'NOUR','هدى':'HODA','آية':'AYA','اية':'AYA','دعاء':'DOAA','منى':'MONA','رنا':'RANA','سلمى':'SALMA','ليلى':'LAYLA','زينب':'ZEINAB','شيماء':'SHIMAA','إيمان':'EMAN','ايمان':'EMAN','عبدالله':'ABDULLAH','عبد الله':'ABDALLAH','أنس':'ANAS','انس':'ANAS','بلال':'BILAL','سامي':'SAMI','طارق':'TAREK','ياسين':'YASSIN','إسلام':'ESLAM','اسلام':'ESLAM','مروة':'MARWA','هبة':'HEBA','نهى':'NOHA','أمل':'AMAL','امل':'AMAL','ريم':'REEM','دينا':'DINA','ياسمين':'YASMIN','خديجة':'KHADIJA','عائشة':'AISHA','رقية':'ROQAYA','ملك':'MALAK','جنى':'JANA','حنين':'HANIN','شهد':'SHAHED','بسنت':'BASANT','مي':'MAI','سما':'SAMA'};
function nameToDos(src){
  var raw=String(src==null?'':src).trim();
  var clean=raw.replace(/[\u064B-\u0652\u0640]/g,'');
  if(NAME8[clean])return NAME8[clean];
  var first=clean.split(/\s+/)[0]||clean;
  if(NAME8[first])return NAME8[first];
  var full=AR2LATs(clean), fw=AR2LATs(first);
  if(full.length<=8&&full.length>0)return full;
  if(fw.length>0)return fw.slice(0,8);
  return '';
}
function AR2LATs(s){
  var out='';
  for(var i=0;i<s.length;i++){var c=s.charAt(i);out+=(AR2LAT[c]!==undefined?AR2LAT[c]:c);}
  return out.toUpperCase().replace(/[^A-Z0-9]/g,'');
}
function latinName(src){
  var out=nameToDos(src);
  if(!out)out='TATREEZ';
  return out.slice(0,8);
}
function primaryText(){
  if(sel>=0&&O[sel]&&O[sel].type==='text'&&(O[sel].text||'').trim())return O[sel].text.trim();
  for(var i=O.length-1;i>=0;i--){if(O[i].type==='text'&&(O[i].text||'').trim())return O[i].text.trim();}
  return '';
}
function safeFileName(s){
  var t=String(s||'').replace(/[\\/:*?"<>|\r\n\t]+/g,'-').replace(/\s+/g,'_').replace(/^[._-]+|[._-]+$/g,'');
  return t||'TATREEZ';
}
function designName(){
  var pn=(el('pname')&&el('pname').value||'').trim();
  if(pn&&pn!=='تصميم جديد')return pn;
  var t=primaryText(); if(t)return t;
  return 'TATREEZ';
}
function designMM(blocks){
  var b=[1e9,1e9,-1e9,-1e9];
  (blocks||[]).forEach(function(bl){(bl.stitches||[]).forEach(function(s){if(s.x<b[0])b[0]=s.x;if(s.y<b[1])b[1]=s.y;if(s.x>b[2])b[2]=s.x;if(s.y>b[3])b[3]=s.y;});});
  if(b[0]>b[2])return null;
  return {w:Math.round((b[2]-b[0])*10)/10,h:Math.round((b[3]-b[1])*10)/10};
}
function sizeWarn(r){
  var m=designMM(r.blocks); if(!m)return false;
  var limW=Math.min(HOOP.w,300), limH=Math.min(HOOP.h,300);
  if(m.w>limW+0.5||m.h>limH+0.5){
    return !confirm('تنبيه: التصميم أكبر من الطوق.\nالتصميم: '+m.w+'×'+m.h+' مم\nالطوق: '+limW+'×'+limH+' مم\nالماكينة ممكن ترفضه أو تقصّه. تحب تصدّر برضه؟');
  }
  return false;
}


/* ---------- نقطة بداية التطريز ---------- */
function startNearest(o,where){
  var st=objStitches(o); if(!st.length)return false;
  var b=[1e9,1e9,-1e9,-1e9];
  st.forEach(function(p){if(p.x<b[0])b[0]=p.x;if(p.y<b[1])b[1]=p.y;if(p.x>b[2])b[2]=p.x;if(p.y>b[3])b[3]=p.y;});
  var tx=(b[0]+b[2])/2, ty=(where==='top'?b[1]:(where==='bottom'?b[3]:(b[1]+b[3])/2));
  var best=null,bd=1e18;
  st.forEach(function(p){var d=(p.x-tx)*(p.x-tx)+(p.y-ty)*(p.y-ty);if(d<bd){bd=d;best=p;}});
  if(!best)return false;
  o.start=[Math.round(best.x*10)/10,Math.round(best.y*10)/10];
  return true;
}
function setStart(where){
  var o=(sel>=0?O[sel]:null); if(!o)o=activeTextObj();
  if(!o){el('warn').textContent='اختار العنصر الأول بعدين حدد نقطة البداية';return;}
  pushUndo();
  if(where==='auto'){delete o.start;el('warn').textContent='نقطة البداية رجعت تلقائي (أعلى يسار العنصر)';}
  else if(startNearest(o,where)){
    el('warn').textContent='نقطة البداية بقت '+(where==='top'?'أعلى':(where==='bottom'?'أسفل':'وسط'))+' العنصر — التصدير هيبدأ من هنا';
  }
  refresh();
}


/* ---------- معاينة التصدير (بند ٩): بنفكّ ملف DST اللي اتبنى فعلاً ونرسمه قبل أي تنزيل ---------- */
/* أرقام شريط الحالة = نفس أرقام ملف DST النهائي (بعد التثبيت والقصّات وتقسيم الحركات على سجلات) —
   عشان الرقم اللي تحت يطابق اللي في المعاينة واللي الماكينة هتشتغله بالظبط */
var _stTimer=null;
function dstStats(blocks){
  var dz=Emb.toDST(blocks,'x'), d=dstDecode(dz);
  var uq=[];blocks.forEach(function(bl){var k=(bl.color||'#000000').toLowerCase();if(uq.indexOf(k)<0)uq.push(k);});
  var st=d.pts.filter(function(p){return !p.j;});
  var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  st.forEach(function(p){if(p.x<x0)x0=p.x;if(p.x>x1)x1=p.x;if(p.y<y0)y0=p.y;if(p.y>y1)y1=p.y;});
  return {stitches:st.length,colors:uq.length,jumps:d.jumps,colorChanges:d.colorChanges,trims:dz.trims||0,
          w:(st.length?x1-x0:0),h:(st.length?y1-y0:0)};
}
function scheduleStats(blocks){
  if(!blocks||!blocks.length)return;
  clearTimeout(_stTimer);
  _stTimer=setTimeout(function(){
    try{
      var s=dstStats(blocks);
      if(el('stN'))el('stN').textContent=s.stitches.toLocaleString('en-US');
      if(el('stC'))el('stC').textContent=s.colors;
      if(el('stT'))el('stT').textContent=Math.max(s.stitches?1:0,Math.round(s.stitches/700));
    }catch(e){}
  },200);
}
function dstDecode(u8){
  var x=0,y=0,ci=0,pts=[{x:0,y:0,j:true,ci:0}],i=512,cc=0,jumps=0;
  while(i+2<u8.length){
    var b0=u8[i],b1=u8[i+1],b2=u8[i+2];i+=3;
    if(b2===0xF3)break;
    if(b2===0xC3){ci++;cc++;continue;}
    var dx=0,dy=0;
    if(b0&0x01)dx+=1; if(b0&0x02)dx-=1; if(b0&0x04)dx+=9; if(b0&0x08)dx-=9;
    if(b1&0x04)dx+=27; if(b1&0x08)dx-=27; if(b2&0x04)dx+=81; if(b2&0x08)dx-=81;
    if(b0&0x80)dy+=1; if(b0&0x40)dy-=1; if(b0&0x20)dy+=9; if(b0&0x10)dy-=9;
    if(b1&0x80)dy+=27; if(b1&0x40)dy-=27; if(b2&0x20)dy+=81; if(b2&0x10)dy-=81;
    x+=dx;y+=dy;
    var j=!!(b2&0x80); if(j)jumps++;
    pts.push({x:x/10,y:-y/10,j:j,ci:ci});
  }
  return {pts:pts,colorChanges:cc,jumps:jumps};
}
function dstPreview(dz,fn,blocks,onDownload){
  var dec=dstDecode(dz);
  var uniq=[];blocks.forEach(function(bl){var k=(bl.color||'#000000').toLowerCase();if(uniq.indexOf(k)<0)uniq.push(k);});
  var st=dec.pts.filter(function(p){return !p.j;});
  if(!st.length){alert('التصميم مفيهوش غرز — مفيش ملف يتنزّل');return;}
  var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  st.forEach(function(p){if(p.x<x0)x0=p.x;if(p.x>x1)x1=p.x;if(p.y<y0)y0=p.y;if(p.y>y1)y1=p.y;});
  var wMM=x1-x0,hMM=y1-y0;
  var ov=document.createElement('div');
  ov.id='dstPrevOv';
  ov.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(8,10,16,.86);display:flex;align-items:center;justify-content:center;padding:14px;direction:rtl';
  var box=document.createElement('div');
  box.style.cssText='background:#111725;color:#eef3fb;border:1px solid #2c3a52;border-radius:16px;width:min(560px,100%);max-height:94vh;overflow:auto;padding:14px;box-shadow:0 18px 50px rgba(0,0,0,.55)';
  box.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">'
    +'<b style="font-size:16px">معاينة الملف قبل التنزيل</b>'
    +'<span style="font-size:12px;opacity:.75;direction:ltr">'+fn+'.DST</span></div>'
    +'<div style="font-size:12.5px;opacity:.8;margin-bottom:8px">ده الملف اللي الماكينة هتقراه بالظبط — الغرز والقصّات والألوان زي ما هتتطرّز. الأرقام دي هي نفسها اللي في شريط الحالة تحت الكانفس (غرز الملف) — بعد التثبيت والقصّات.</div>'
    +'<canvas id="dstPrevCv" style="width:100%;height:300px;display:block;border-radius:12px;background:#f7f4ec;border:1px solid #33415c"></canvas>'
    +'<div id="dstPrevStats" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:10px 0 6px;font-size:12.5px"></div>'
    +'<div id="dstPrevLeg" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;font-size:12px"></div>'
    +'<div style="display:flex;gap:8px"><button class="btn primary" id="dstPrevGo" type="button" style="flex:1">⬇ تنزيل الملف</button>'
    +'<button class="btn ghost" id="dstPrevNo" type="button" style="flex:1">رجوع للتعديل</button></div>';
  ov.appendChild(box);document.body.appendChild(ov);
  var cv=box.querySelector('#dstPrevCv'),ctx=cv.getContext('2d');
  var dpr=Math.min(2,window.devicePixelRatio||1);
  function paint(){
    var rect=cv.getBoundingClientRect();
    cv.width=Math.max(300,Math.round(rect.width*dpr));cv.height=Math.max(200,Math.round(rect.height*dpr));
    ctx.setTransform(dpr,0,0,dpr,0,0);
    var W=rect.width,H=rect.height;
    ctx.clearRect(0,0,W,H);ctx.fillStyle='#f7f4ec';ctx.fillRect(0,0,W,H);
    var pad=16,sc=Math.min((W-pad*2)/Math.max(wMM,1),(H-pad*2)/Math.max(hMM,1));
    var ox=(W-wMM*sc)/2-x0*sc,oy=(H-hMM*sc)/2-y0*sc;
    /* شبكة خفيفة ١٠ مم */
    ctx.strokeStyle='rgba(120,120,120,.14)';ctx.lineWidth=1;
    for(var gx=Math.ceil(x0/10)*10;gx<=x1;gx+=10){ctx.beginPath();ctx.moveTo(ox+gx*sc,oy+y0*sc);ctx.lineTo(ox+gx*sc,oy+y1*sc);ctx.stroke();}
    for(var gy=Math.ceil(y0/10)*10;gy<=y1;gy+=10){ctx.beginPath();ctx.moveTo(ox+x0*sc,oy+gy*sc);ctx.lineTo(ox+x1*sc,oy+gy*sc);ctx.stroke();}
    /* القفزات: خط متقطّع رمادي فاتح */
    ctx.strokeStyle='rgba(150,150,150,.55)';ctx.lineWidth=1;ctx.setLineDash([3,4]);
    var prev=null;
    dec.pts.forEach(function(p){ if(prev&&p.j){ctx.beginPath();ctx.moveTo(ox+prev.x*sc,oy+prev.y*sc);ctx.lineTo(ox+p.x*sc,oy+p.y*sc);ctx.stroke();} prev=p; });
    ctx.setLineDash([]);
    /* الغرز بلون الخيط */
    ctx.lineWidth=Math.max(1.4,Math.min(3,sc*0.95));ctx.lineCap='round';
    prev=null;
    dec.pts.forEach(function(p){
      if(prev&&!p.j&&!prev.j){
        ctx.strokeStyle=uniq[Math.min(p.ci,uniq.length-1)]||'#1a1a1a';
        ctx.beginPath();ctx.moveTo(ox+prev.x*sc,oy+prev.y*sc);ctx.lineTo(ox+p.x*sc,oy+p.y*sc);ctx.stroke();
      }
      prev=p;
    });
    /* إطار التصميم */
    ctx.strokeStyle='rgba(40,40,40,.35)';ctx.lineWidth=1;ctx.strokeRect(ox+x0*sc,oy+y0*sc,wMM*sc,hMM*sc);
  }
  var cells=[['المقاس',Math.round(wMM)+' × '+Math.round(hMM)+' مم'],
             ['عدد الغرز',String(st.length)],
             ['الألوان',String(uniq.length)],
             ['تغيير لون',String(dec.colorChanges)],
             ['قصّات الخيط',String(dz.trims||0)],
             ['قفزات',String(dec.jumps)]];
  box.querySelector('#dstPrevStats').innerHTML=cells.map(function(c){
    return '<div style="background:#182136;border:1px solid #26334a;border-radius:10px;padding:7px 8px"><div style="font-size:11px;opacity:.7">'+c[0]+'</div><div style="font-weight:800;font-size:13px;direction:ltr;text-align:right">'+c[1]+'</div></div>';
  }).join('');
  box.querySelector('#dstPrevLeg').innerHTML=uniq.map(function(c,i){
    return '<span style="display:inline-flex;align-items:center;gap:5px;background:#182136;border:1px solid #26334a;border-radius:20px;padding:3px 9px"><i style="width:11px;height:11px;border-radius:50%;background:'+c+';display:inline-block"></i>'+(i+1)+'</span>';
  }).join('');
  paint();
  var done=false;
  function close(){if(!done&&ov.parentNode)ov.parentNode.removeChild(ov);}
  box.querySelector('#dstPrevNo').onclick=close;
  ov.onclick=function(e){if(e.target===ov)close();};
  box.querySelector('#dstPrevGo').onclick=function(){done=true;if(ov.parentNode)ov.parentNode.removeChild(ov);onDownload();};
  window.addEventListener('resize',function(){if(document.getElementById('dstPrevCv'))paint();});
}

el('dst').onclick=function(){loadAllFonts(function(){
  /* تنبيه قبل التصدير: مسارات صغيرة جدًا بتخرّب التطريز على الماكينة */
  var tiny=0;
  O.forEach(function(o){ if(o.type==='img'){ (o.basePolys||o.polys||[]).forEach(function(p){ var bb=polyBBox(p); if(p.length<8||((bb[2]-bb[0])<3&&(bb[3]-bb[1])<3))tiny++; }); } });
  if(tiny){
    var okc=confirm('فيه '+tiny+' جزء صغير جدًا (أقل من ٨ نقط أو أصغر من ٣ مم) — دي اللي بتخرّب التطريز على الماكينة.\n\nاضغط «موافق» لأمسحهم وأكمّل التصدير، أو «إلغاء» لأصدّر زي ما هو.');
    if(okc){ O.forEach(function(o){ if(o.type==='img'&&(o.basePolys||o.polys)){ cleanTinyPaths(o,8,3); reRound(o); } }); refresh(); }
  }
if(tinyTexts())return alert('الاسم طويل على الشكل ده فبقى صغير مش مقروء. كبّر الاسم أو استخدم شكل أوسع. الأسماء الطويلة بسطرين هتتضاف قريب.');var r=draw();if(!r.total)return alert('ضيف عنصر الأول');if(r.total>60000)return alert('عدد الغرز أكبر من الحد');if(sizeWarn(r))return;var fn=latinName(designName()),disp=safeFileName(designName());var dz=Emb.toDST(r.blocks,fn);dstPreview(dz,fn,r.blocks,function(){download(dz,disp+'.DST');el('warn').textContent='نزل ملف '+disp+'.DST — '+dz.blockCount+' عنصر، '+dz.trims+' قصّة خيط، '+(dz.colors||1)+' لون ('+dz.colorChanges+' تغيير لون)'+(EXPFRAME?'':' — من غير الإطار');});});};
['stTop','stMid','stBot','stClr'].forEach(function(id){
  var b=el(id); if(!b)return;
  b.onclick=function(){setStart(id==='stTop'?'top':(id==='stMid'?'mid':(id==='stBot'?'bottom':'auto')));};
});
el('exp').onclick=function(){loadAllFonts(function(){if(tinyTexts())return alert('الاسم طويل على الشكل ده فبقى صغير مش مقروء. كبّر الاسم أو استخدم شكل أوسع. الأسماء الطويلة بسطرين هتتضاف قريب.');var r=draw();if(!r.total)return;if(sizeWarn(r))return;var en=latinName(designName());download(Emb.toEXP(r.blocks),en+'.EXP');});};
el('png').onclick=function(){cv.toBlob(function(b){var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=latinName(designName())+'.PNG';a.click();});};
/* ---------- بدء ---------- */
fitView();renderPalette();renderTpl();
if(!O.length){O=[{type:'text',text:'محمد',x:150,y:150,w:150,h:150,rot:0,color:PAL[0],stitch:'fill',density:0.4,angle:0}];}
sel=0;refresh();fitView();
window.addEventListener('resize',function(){var r=cv.parentNode.getBoundingClientRect();cv.width=Math.max(320,Math.round(r.width));cv.height=Math.max(240,Math.round(r.height));fitView();draw();});
setTimeout(function(){syncCanvasAspect();},60);

/* ---------- 🔎 دوّر على الاسم: الاسم بكل الخطوط والقوالب، معاينة واختيار وتصدير ---------- */
var NFONT=[['default','نسخ سميك'],['naskh','نسخ'],['kufi','كوفي'],['cairo','القاهرة'],['tajawal','تجوال'],['amiri','أميري'],['almarai','المراعي'],['changa','تشانجا'],['messiri','المسيري'],
 ['rakkas','ركّاز (ديواني عريض)'],['lalezar','لاله زار (عريض)'],['markazi','مركزي'],['amiri2','أميري خفيف'],['notonaskh','نوتو نسخ'],['messiri2','المسيري عريض'],
 ['harmattan','هرمتان'],['mada','مدى'],['lateef','لطيف'],['arefruqaa','عارف رقعة'],['notokufi','نوتو كوفي'],['kufam','كوفام'],['marhey','مرحّي'],['alkalami','القلمي'],['qahiri','قاهري']];
var NSIZES=[['180x23','١٨٠×٢٣',180,23],['23x180','٢٣×١٨٠ (عمودي)',23,180],['180x96','١٨٠×٩٦',180,96],['200x200','٢٠٠×٢٠٠',200,200],['100x100','١٠٠×١٠٠',100,100]];
var NTPL=[['frame','اسم في إطار'],['medal','وسام'],['star','نجمة'],['circle','دائرة'],['heart','قلب']];
var nsState={tpl:'frame',size:0,name:'محمد'};
function nsFrameFit(objs,pad){
  var t=null,f=null;
  objs.forEach(function(o){if(!t&&o.type==='text')t=o;if(!f&&o.role==='frame')f=o;});
  if(!t||!f)return;
  var b=[1e9,1e9,-1e9,-1e9];
  try{objPolys(t).forEach(function(p){p.forEach(function(q){if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[0]>b[2])b[2]=q[0];if(q[1]>b[3])b[3]=q[1];});});}catch(e){return;}
  if(b[0]>b[2])return;
  var m=(pad===undefined?14:pad);
  f.w=Math.round((b[2]-b[0])+2*m);
  f.h=Math.round((b[3]-b[1])+2*m);
  f.x=Math.round((b[0]+b[2])/2);
  f.y=Math.round((b[1]+b[3])/2);
}
/* بعد ما القالب يتحط: نصغّر النص لو طلع برة الهوب، وبعدها الإطار يتقاس على الاسم ويتمركز */
/* حدود الاسم اللي بيتشال بالفعل (الغرز) — مش صندوق الخط النظري */
function nsInk(t){
  var b=[1e9,1e9,-1e9,-1e9];
  try{
    var st=objStitches(t);
    if(st&&st.length){st.forEach(function(q){if(q.x<b[0])b[0]=q.x;if(q.y<b[1])b[1]=q.y;if(q.x>b[2])b[2]=q.x;if(q.y>b[3])b[3]=q.y;});}
    if(b[0]<=b[2])return b;
  }catch(e){}
  try{
    var ps=objPolys(t);
    ps.forEach(function(p){p.forEach(function(q){if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[0]>b[2])b[2]=q[0];if(q[1]>b[3])b[3]=q[1];});});
  }catch(e){return null;}
  return b[0]<=b[2]?b:null;
}
function nsFitAll(objs,W,H,pad){
  var t=null,f=null;
  objs.forEach(function(o){if(!t&&o.type==='text')t=o;if(!f&&o.role==='frame')f=o;});
  if(!t)return;
  var m=(pad===undefined?14:pad);
  var b=nsInk(t);
  if(!b)return;
  var iw=b[2]-b[0], ih=b[3]-b[1];
  var limW=Math.max(10,W-2*m), limH=Math.max(6,H-2*m);
  if(iw>limW||ih>limH){
    var k=Math.min(limW/Math.max(0.01,iw),limH/Math.max(0.01,ih));
    t.w=Math.max(6,Math.round(t.w*k*10)/10);
    t.h=Math.max(6,Math.round(t.h*k*10)/10);
    delete t._inkBox;delete t._inkSig;
    b=nsInk(t);
    if(!b)return;
  }
  var tcx=(b[0]+b[2])/2, tcy=(b[1]+b[3])/2;
  var dx=W/2-tcx, dy=H/2-tcy;
  t.x=Math.round((t.x+dx)*10)/10; t.y=Math.round((t.y+dy)*10)/10;
  delete t._inkBox;delete t._inkSig;
  if(f&&(f.shape==='frame'||f.gen==='frameOval')&&f._nsFit!==false){
    /* الإطار المستطيل والبيضاوي بس هما اللي بيتقاسوا على الاسم — الوسام والنجمة سايبين زي ما هما */
    if(f.shape==='frame'){
      f.w=Math.round((b[2]-b[0])+2*m);
      f.h=Math.round((b[3]-b[1])+2*m);
      f.x=W/2; f.y=H/2;
    }
  }
  /* أي عنصر تاني في القالب يتحرك مع النص عشان مايفلتش */
  objs.forEach(function(o){ if(o!==t&&o!==f){ o.x=Math.round((o.x+dx)*10)/10; o.y=Math.round((o.y+dy)*10)/10; } });
}
function nsDesign(name,tpl,W,H,font){
  var cx=W/2, cy=H/2, objs=[], s=Math.min(W,H);
  function txt(w,h,dy,col,stitch,dens,ang){var t={type:'text',text:name,x:cx,y:cy+(dy||0),w:Math.max(6,Math.round(w)),h:Math.max(6,Math.round(h)),rot:0,color:col||'#000000',stitch:stitch||'fill',density:dens||0.4,angle:(ang===0?0:(ang||0))};if(font&&font!=='default')t.font=font;return t;}
  function shp(o){o.type='shape';o.rot=0;o.density=o.density||0.45;o.angle=o.angle||45;return o;}
  if(tpl==='frame'){
    objs.push(shp({shape:'frame',x:cx,y:cy,w:Math.round(W*0.96),h:Math.round(H*0.9),color:PAL[3],stitch:'running',density:0.6,angle:0,role:'frame'}));
    objs.push(txt(W*0.8,Math.max(9,H*0.55),0));
  }else if(tpl==='medal'){
    var r=Math.min(W,H);
    objs.push(shp({gen:'frameOval',x:cx,y:cy,w:Math.round(W*0.96),h:Math.round(H*0.88),color:PAL[3],stitch:'fill',density:0.45,role:'frame'}));
    objs.push(shp({gen:'star5',x:cx,y:cy-Math.round(H*0.3),w:Math.round(Math.max(6,r*0.2)),h:Math.round(Math.max(6,r*0.2)),color:PAL[3],stitch:'fill',density:0.5}));
    objs.push(txt(W*0.56,Math.max(9,H*0.5),r*0.06));
  }else if(tpl==='star'){
    objs.push(shp({shape:'star',x:cx,y:cy,w:Math.round(W*0.92),h:Math.round(H*0.92),color:PAL[3],stitch:'fill',density:0.5,angle:30}));
    objs.push(txt(W*0.44,Math.max(9,H*0.42),0));
  }else if(tpl==='circle'){
    objs.push(shp({shape:'circle',x:cx,y:cy,w:Math.round(W*0.92),h:Math.round(H*0.92),color:PAL[1],stitch:'running',density:0.5,angle:0}));
    objs.push(txt(W*0.6,Math.max(9,H*0.5),0));
  }else{
    var rh=Math.min(W,H);
    objs.push(shp({shape:'heart',x:cx,y:cy,w:Math.round(W*0.9),h:Math.round(H*0.88),color:PAL[0],stitch:'fill',density:0.5,angle:0}));
    objs.push(txt(W*0.46,Math.max(9,H*0.42),rh*0.04));
  }
  nsFrameFit(objs);
  return objs;
}
function nsPaint(canvas,objs,W,H){
  /* المعاينة بتترسم من كانفس التطبيق نفسه، فمهما اتغيّر الرسم تفضل مطابقة */
  var sO=O,sSel=sel,sHoop=HOOP,sView={z:view.z,ox:view.ox,oy:view.oy};
  try{
    O=objs;sel=-1;HOOP={w:W,h:H};
    fitView();draw();
    var p0=toScreen(0,0),p1=toScreen(W,H);
    var c=canvas.getContext('2d');
    c.setTransform(1,0,0,1,0,0);
    c.fillStyle='#ffffff';c.fillRect(0,0,canvas.width,canvas.height);
    var sw=Math.max(1,p1[0]-p0[0]),sh=Math.max(1,p1[1]-p0[1]);
    var k=Math.min((canvas.width-8)/sw,(canvas.height-8)/sh);
    var dw=sw*k,dh=sh*k;
    c.drawImage(cv,p0[0],p0[1],sw,sh,(canvas.width-dw)/2,(canvas.height-dh)/2,dw,dh);
  }catch(err){}
  O=sO;sel=sSel;HOOP=sHoop;view.z=sView.z;view.ox=sView.ox;view.oy=sView.oy;
  draw();
}
function nsBuild(){
  if(el('nsmodal'))return;
  var m=document.createElement('div');m.id='nsmodal';m.className='nsmodal';m.hidden=true;
  m.innerHTML='<div class="nsbox"><div class="nshead"><b>دوّر على الاسم</b><button class="nsx" id="nsclose" aria-label="إغلاق">✕</button></div>'
   +'<input id="nsname" class="inp nsname" placeholder="اكتب الاسم" autocomplete="off">'
   +'<div class="nslabel">الشكل</div><div class="nschips" id="nstpl"></div>'
   +'<div class="nslabel">المقاس</div><div class="nschips" id="nssize"></div>'
   +'<div class="nsgrid" id="nsgrid"></div>'
   +'<div class="nsfoot">دوس على أي شكل عشان تحطه على الكانفس، وبعدها «تصدير ← DST».</div></div>';
  document.body.appendChild(m);
  el('nsclose').onclick=function(){m.hidden=true;};
  m.addEventListener('click',function(e){if(e.target===m)m.hidden=true;});
  el('nsname').oninput=function(){nsState.name=this.value.trim()||'محمد';nsFill();};
}
function nsChips(){
  var t=el('nstpl'),s=el('nssize');
  t.innerHTML='';s.innerHTML='';
  NTPL.forEach(function(p){var b=document.createElement('button');b.className='nschip'+(nsState.tpl===p[0]?' on':'');b.textContent=p[1];
    b.onclick=function(){nsState.tpl=p[0];nsChips();nsFill();};t.appendChild(b);});
  NSIZES.forEach(function(p,i){var b=document.createElement('button');b.className='nschip'+(nsState.size===i?' on':'');b.textContent=p[1]+' مم';
    b.onclick=function(){nsState.size=i;nsChips();nsFill();};s.appendChild(b);});
}
function nsFill(){
  var g=el('nsgrid');if(!g)return;
  g.innerHTML='<div class="nslab">بنجهّز الخطوط…</div>';
  var sz=NSIZES[nsState.size],W=sz[2],H=sz[3],pending=NFONT.length;
  NFONT.forEach(function(f){
    ensureFont(f[0],function(){
      if(--pending>0)return;
      g.innerHTML='';
      NFONT.forEach(function(f2){
        var card=document.createElement('button');card.className='nscard';
        var c=document.createElement('canvas');
        c.width=300;c.height=Math.max(56,Math.min(210,Math.round(300*H/W)));
        var lab=document.createElement('span');lab.textContent=f2[1];
        card.appendChild(c);card.appendChild(lab);
        card.onclick=function(){nsApply(f2[0]);};
        g.appendChild(card);
        try{nsPaint(c,nsDesign(nsState.name,nsState.tpl,W,H,f2[0]),W,H);}catch(e){}
      });
    });
  });
}
function nsOpen(){
  nsBuild();
  var m=el('nsmodal');m.hidden=false;
  el('nsname').value=nsState.name;
  nsChips();nsFill();
}
function nsApply(font){
  var sz=NSIZES[nsState.size];
  pushUndo();
  if(el('hoop'))el('hoop').value=(sz[0]==='180x23'||sz[0]==='23x180')?sz[0]:'custom';
  if(el('hw'))el('hw').value=sz[2];
  if(el('hh'))el('hh').value=sz[3];
  if(el('hunit'))el('hunit').value='mm';
  O=nsDesign(nsState.name,nsState.tpl,sz[2],sz[3],font);
  sel=O.length-1;
  applyHoop();
  try{nsFitAll(O,sz[2],sz[3],14);}catch(e){}
  fitView();refresh();
  el('nsmodal').hidden=true;
  el('warn').textContent=''+nsState.tpl+' — '+font+' — '+sz[2]+'×'+sz[3]+' مم. اضغط «تصدير» ← DST.';
}


/* ---------- واجهة للوحدات الإضافية (extras.js) ---------- */
window.TZ={
  get O(){return O;}, set O(v){O=v;},
  get sel(){return sel;}, set sel(v){sel=v;},
  get view(){return view;},
  cv:cv, PAL:PAL, draw:draw, refresh:refresh, refreshProps:refreshProps, refreshLayers:refreshLayers,
  pushUndo:pushUndo, addObj:addObj, fitView:fitView, applyHoop:applyHoop, snap:snap,
  hoop:function(){return {w:HOOP.w,h:HOOP.h};},
  setHoop:function(w,h){HOOP={w:w,h:h};},
  toScreen:toScreen, toWorld:toWorld,
  objPolys:objPolys, buildBlocks:buildBlocks, exportObjs:exportObjs, objStitches:objStitches,
  colorList:colorList, corderSet:corderSet, renderColorOrder:renderColorOrder,
  toast:function(m){el('warn').textContent=m;},
  loadAllFonts:loadAllFonts, download:download, bytesToB64:bytesToB64,
  importImageFile:importImageFile, batchShapes:batchShapes
};
/* ===== المكتبة: تفويض عام لكل الأزرار + تشخيص على الشاشة ===== */
function libDiag(op,err){
  var line='';
  if(op)line='آخر عملية: '+op;
  if(err){var m=(err&&(err.name?err.name+': ':'')+(err.message||err))||String(err);line+=(line?' — ':'')+'آخر خطأ: '+m;}
  try{var a=el('libStat2');if(a)a.textContent=line||'آخر عملية: — / آخر خطأ: —';}catch(e){}
  try{var b=el('lsDiag');if(b)b.textContent=line||'آخر عملية: — / آخر خطأ: —';}catch(e){}
  window.__libLast={op:op||null,err:err?String((err&&(err.message||err))||err):null,ts:Date.now()};
  return line;
}
window.libDiag=libDiag;
window.addEventListener('error',function(ev){try{libDiag('استثناء في الصفحة',ev.error||ev.message);}catch(e){}});
window.addEventListener('unhandledrejection',function(ev){try{libDiag('وعد فشل',ev.reason);}catch(e){}});

var libSheetEl=el('libSheet');
var libMoved=false;
function libEnsureActions(){
  if(libMoved)return;libMoved=true;
  var acts=el('lsActions');if(!acts)return;
  var sv=document.createElement('button');
  sv.type='button';sv.className='btn gold';sv.id='lsSave';
  sv.setAttribute('data-action','lib-save');
  sv.style.minHeight='46px';
  sv.textContent='＋ احفظ التصميم اللي على اللوحة في المكتبة';
  acts.insertBefore(sv,acts.firstChild);
  var imp=document.createElement('button');
  imp.type='button';imp.className='btn';imp.id='lsImport2';
  imp.setAttribute('data-action','lib-import');
  imp.style.minHeight='46px';
  imp.textContent='⤒ استورد ملفات مكتبة (JSON أو DST)';
  acts.insertBefore(imp,acts.firstChild);
  var one=document.createElement('button');
  one.type='button';one.className='btn';one.id='lsAddOne';
  one.setAttribute('data-action','lib-import');
  one.style.minHeight='46px';
  one.textContent='＋ أضف ملف تاني (واحد ورا التاني)';
  acts.insertBefore(one,imp.nextSibling);
  var ex=document.createElement('button');
  ex.type='button';ex.className='btn';ex.id='lsExport';ex.style.minHeight='46px';
  ex.textContent='⤓ صدّر المكتبة كملف (نسخة احتياطية)';
  ex.onclick=function(e){if(e)e.stopPropagation();libExportFile();};
  acts.insertBefore(ex,acts.firstChild);
  var cb=document.querySelector('.cloudbox');
  if(cb)acts.appendChild(cb);
  libSaveLabel();
}
function libFmt(ts){try{var d=new Date(ts||Date.now());return d.getDate()+'/'+(d.getMonth()+1)+'/'+d.getFullYear();}catch(e){return '';}}
/* مصغّرة من غرز التصميم نفسه — للتصميمات اللي ملهاش صورة */
function thumbFromDesign(d){
  try{
    var objs=unpackObjects(d.objects||[]);
    if(!objs.length)return '';
    var W=160,H=120,c=document.createElement('canvas');c.width=W;c.height=H;
    var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);
    var b=[1e9,1e9,-1e9,-1e9],all=[];
    objs.forEach(function(o){
      var st=null;try{st=objStitches(o);}catch(e){}
      if(st&&st.length){all.push({o:o,st:st});st.forEach(function(p){if(p.x<b[0])b[0]=p.x;if(p.y<b[1])b[1]=p.y;if(p.x>b[2])b[2]=p.x;if(p.y>b[3])b[3]=p.y;});}
    });
    if(b[0]>b[2]||!all.length)return '';
    var bw=Math.max(1,b[2]-b[0]),bh=Math.max(1,b[3]-b[1]);
    var sc=Math.min((W-14)/bw,(H-14)/bh);
    var ox=(W-bw*sc)/2-b[0]*sc, oy=(H-bh*sc)/2-b[1]*sc;
    all.forEach(function(it){
      g.strokeStyle=it.o.color||'#333';g.lineWidth=1.1;g.beginPath();
      var st=it.st,step=Math.max(1,Math.floor(st.length/500));
      for(var i=0;i<st.length;i+=step){
        var p=st[i],x=p.x*sc+ox,y=p.y*sc+oy;
        if(i===0||p.jump)g.moveTo(x,y);else g.lineTo(x,y);
      }
      g.stroke();
    });
    return c.toDataURL('image/jpeg',0.55);
  }catch(e){return '';}
}
/* قلب التصميم رأسياً — للتصميمات المستوردة اللي اتخزنت مقلوبة قبل إصلاح v191 */
function libFlipY(it){
  try{
    var objs=unpackObjects(it.objects||[]),any=false,b=[1e9,1e9,-1e9,-1e9];
    /* بنقيس التصميم كله الأول — كل جزء مستورد له مكانه، فقلب كل جزء لوحده مش بيقلب التصميم */
    objs.forEach(function(o){
      if(!o||!o.raw||!o.raw.length)return;
      any=true;
      var st=[];try{st=objStitches(o);}catch(e){}
      st.forEach(function(p){if(p.x<b[0])b[0]=p.x;if(p.y<b[1])b[1]=p.y;if(p.x>b[2])b[2]=p.x;if(p.y>b[3])b[3]=p.y;});
    });
    if(!any||b[0]>b[2])return false;
    var cy=(b[1]+b[3])/2;
    objs.forEach(function(o){
      if(!o||!o.raw||!o.raw.length)return;
      o.raw=o.raw.map(function(p){var q={};for(var k in p)q[k]=p[k];q.y=-p.y;return q;});
      o.y=Math.round((2*cy-o.y)*100)/100;
      delete o._rb;
    });
    it.objects=packObjects(objs);
    var t=thumbFromDesign(it); if(t)it.thumb=t;
    it.tv=2;
    libPersist(libGet());
    return true;
  }catch(e){return false;}
}
/* لف التصميم المستورد ٩٠° حوالين مركزه — للملفات اللي بتيجي واقفة بالطول */
function libRot90(it){
  try{
    var objs=unpackObjects(it.objects||[]),any=false,b=[1e9,1e9,-1e9,-1e9];
    objs.forEach(function(o){
      if(!o||!o.raw||!o.raw.length)return;
      any=true;
      var st=[];try{st=objStitches(o);}catch(e){}
      st.forEach(function(q){if(q.x<b[0])b[0]=q.x;if(q.y<b[1])b[1]=q.y;if(q.x>b[2])b[2]=q.x;if(q.y>b[3])b[3]=q.y;});
    });
    if(!any||b[0]>b[2])return false;
    var cx=(b[0]+b[2])/2, cy=(b[1]+b[3])/2;
    objs.forEach(function(o){
      if(!o||!o.raw||!o.raw.length)return;
      /* نقط الجزء نفسه: لف ٩٠° حوالين مركز الجزء */
      var bb=[1e9,1e9,-1e9,-1e9];
      o.raw.forEach(function(q){if(q.x<bb[0])bb[0]=q.x;if(q.y<bb[1])bb[1]=q.y;if(q.x>bb[2])bb[2]=q.x;if(q.y>bb[3])bb[3]=q.y;});
      var ocx=(bb[0]+bb[2])/2, ocy=(bb[1]+bb[3])/2;
      o.raw=o.raw.map(function(q){var r={};for(var k in q)r[k]=q[k];r.x=ocx+(q.y-ocy);r.y=ocy-(q.x-ocx);return r;});
      /* مكان الجزء في التصميم: نفس اللف حوالين مركز التصميم */
      var nx=cx+(o.y-cy), ny=cy-(o.x-cx);
      o.x=Math.round(nx*100)/100; o.y=Math.round(ny*100)/100;
      var tw=o.w; o.w=o.h; o.h=tw;
      delete o._rb;
    });
    it.objects=packObjects(objs);
    if(it.hoop&&it.hoop.w){var hw=it.hoop.w;it.hoop.w=it.hoop.h;it.hoop.h=hw;}
    var t=thumbFromDesign(it); if(t)it.thumb=t;
    it.tv=2;
    libPersist(libGet());
    return true;
  }catch(e){return false;}
}
var thumbQueue=[],thumbBusy=false;
function thumbPump(){
  if(thumbBusy)return;
  var d=thumbQueue.shift();
  if(!d)return;
  thumbBusy=true;
  setTimeout(function(){
    var t=thumbFromDesign(d);
    if(t){
      d.thumb=t;d.tv=2;
      var im=document.querySelector('.lscard img[data-id="'+d.id+'"]');
      if(im){im.src=t;im.style.display='';var ph=document.querySelector('.lscard .ph[data-id="'+d.id+'"]');if(ph)ph.remove();}
      libPersist(libGet());
    }
    thumbBusy=false;
    thumbPump();
  },30);
}
function queueThumbs(){
  var arr=libGet(),n=0;
  arr.forEach(function(d){if((!d.thumb||d.tv!==2)&&n<60){thumbQueue.push(d);n++;}});
  thumbPump();
}
function libCardRender(q){
  var grid=el('lsGrid');if(!grid)return;
  var all=libGet();
  var cnt=el('lsCount');if(cnt)cnt.textContent=all.length+' تصميم';
  var arr=all;
  if(q){var s=String(q).toLowerCase();arr=all.filter(function(x){return String(x.name||'').toLowerCase().indexOf(s)>=0;});}
  grid.innerHTML='';
  if(!arr.length){
    var e=document.createElement('div');e.className='lsempty';
    e.textContent=all.length?'مفيش تصميم بالاسم ده':'المكتبة فاضية — احفظ تصميم أو استورد ملفات DST';
    grid.appendChild(e);return;
  }
  arr.slice().reverse().forEach(function(it){
    var d=document.createElement('div');d.className='lscard';
    if(it.thumb){
      var im=document.createElement('img');im.alt='';im.src=it.thumb;im.loading='lazy';im.setAttribute('data-id',it.id);d.appendChild(im);
    }else{
      var ph=document.createElement('div');ph.className='ph';ph.setAttribute('data-id',it.id);
      ph.textContent='معاينة…';d.appendChild(ph);
      thumbQueue.push(it);
    }
    var nm=document.createElement('div');nm.className='nm';nm.textContent=(it.name||'بدون اسم')+' · '+libFmt(it.ts);d.appendChild(nm);
    var acts=document.createElement('div');acts.className='acts';
    var b1=document.createElement('button');b1.type='button';b1.textContent='افتح';
    b1.setAttribute('data-action','lib-open');b1.setAttribute('data-id',it.id);
    var b2=document.createElement('button');b2.type='button';b2.className='dl';b2.textContent='امسح';
    b2.setAttribute('data-action','lib-del');b2.setAttribute('data-id',it.id);
    var flip=false;
    try{flip=unpackObjects(it.objects||[]).some(function(o){return o&&o.raw&&o.raw.length;});}catch(e){}
    if(flip){
      var b3=document.createElement('button');b3.type='button';b3.className='fl';b3.textContent='اقلب ↕';
      b3.setAttribute('data-action','lib-flip');b3.setAttribute('data-id',it.id);
      acts.insertBefore(b3,acts.firstChild);
      var b4=document.createElement('button');b4.type='button';b4.className='fl';b4.textContent='لف ٩٠°';
      b4.setAttribute('data-action','lib-rot');b4.setAttribute('data-id',it.id);
      acts.insertBefore(b4,acts.firstChild);
    }
    acts.appendChild(b1);acts.appendChild(b2);d.appendChild(acts);
    grid.appendChild(d);
  });
  thumbPump();
}
function elTypeName(o){
  if(!o)return '';
  if(o.type==='text')return 'نص';
  if(o.type==='import')return 'جزء مستورد';
  if(o.type==='img')return 'صورة';
  if(isFrame(o))return 'إطار';
  return 'شكل';
}
function elSheetOpen(){
  var sh=el('elSheet'); if(!sh)return;
  elRender();
  sh.classList.add('on');sh.setAttribute('aria-hidden','false');
  document.documentElement.classList.add('libopen');
}
function elSheetClose(){
  var sh=el('elSheet'); if(!sh)return;
  sh.classList.remove('on');sh.setAttribute('aria-hidden','true');
  document.documentElement.classList.remove('libopen');
}
function elPick(i){
  if(!(i>=0&&i<O.length))return;
  sel=i;multiSet=[];multiMode=false;
  elSheetClose();refresh();openDockFor();
  var o=O[i];
  el('warn').textContent='العنصر '+(i+1)+' — '+elTypeName(o)+' '+Math.round(o.w)+'×'+Math.round(o.h)+' مم';
}
function elThumb(o){
  try{
    var st=objStitches(o); if(!st||!st.length)return '';
    var W=150,H=110,c=document.createElement('canvas');c.width=W;c.height=H;
    var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);
    var b=[1e9,1e9,-1e9,-1e9];
    st.forEach(function(p){if(p.x<b[0])b[0]=p.x;if(p.y<b[1])b[1]=p.y;if(p.x>b[2])b[2]=p.x;if(p.y>b[3])b[3]=p.y;});
    var bw=Math.max(1,b[2]-b[0]),bh=Math.max(1,b[3]-b[1]);
    var sc=Math.min((W-12)/bw,(H-12)/bh);
    var ox=(W-bw*sc)/2-b[0]*sc, oy=(H-bh*sc)/2-b[1]*sc;
    g.strokeStyle=(o.color&&o.color!=='#ffffff')?o.color:'#1a1a1a';g.lineWidth=2.2;g.lineJoin='round';g.beginPath();
    var step=Math.max(1,Math.floor(st.length/600));
    for(var i=0;i<st.length;i+=step){
      var p=st[i],x=p.x*sc+ox,y=p.y*sc+oy;
      if(i===0||p.jump)g.moveTo(x,y);else g.lineTo(x,y);
    }
    g.stroke();
    if(st.length<14){var p0=st[0];g.beginPath();g.arc(p0.x*sc+ox,p0.y*sc+oy,2.6,0,Math.PI*2);g.fillStyle=g.strokeStyle;g.fill();}
    return c.toDataURL('image/jpeg',0.6);
  }catch(e){return '';}
}
function rawChunksOf(rr){
  var out=[],cur=[];
  for(var k=0;k<rr.length;k++){
    var q=rr[k],pv=k?rr[k-1]:null;
    var fr=pv?(Math.abs(q.x-pv.x)>1.6||Math.abs(q.y-pv.y)>1.6):false;
    if(k>0&&(q.jump||fr)&&cur.length){out.push(cur);cur=[];}
    cur.push(q);
  }
  if(cur.length)out.push(cur);
  return out;
}
function isThinChunk(c){
  if(!c||c.length<4)return false;
  var L=0;
  for(var k=1;k<c.length;k++)L+=Math.hypot(c[k].x-c[k-1].x,c[k].y-c[k-1].y);
  var bb=rawBBox(c), dg=Math.hypot(bb[2]-bb[0],bb[3]-bb[1]);
  var meanSeg=L/Math.max(1,(c.length-1));
  /* غرزة التطريز قصيرة (أقل من ١.٤ مم). الخط الطويل بين غرزتين = ترحيل خيط */
  if(meanSeg>1.4)return true;
  if(dg<15)return false;
  return L/Math.max(0.01,dg)<2.5;
}
function chunkCover(c){
  var bb=rawBBox(c), cells={};
  for(var k=0;k<c.length;k++)cells[Math.round(c[k].x)+','+Math.round(c[k].y)]=1;
  var ar=Math.max(0.01,(bb[2]-bb[0])*(bb[3]-bb[1]));
  return Object.keys(cells).length/ar;
}
function stripThin(i,allThin){
  var o=O[i];
  if(!o||!o.raw||o.raw.length<20){el('warn').textContent='العنصر ده مش مستورد، مفيش خطوط تتشال';return;}
  var before=o.raw.length;
  var msg=allThin?'هشيل كل المقاطع الرفيعة (تغطية قليلة) وأسيب الأشكال.\nعدد الغرز قبل: '+before+'\nأكمل؟'
                 :'هشيل خطوط الترحيل الطويلة.\nعدد الغرز قبل: '+before+'\nأكمل؟';
  if(!confirm(msg))return;
  var keep=[];
  rawChunksOf(o.raw).forEach(function(c){
    if(allThin){ if(chunkCover(c)>=0.06) keep=keep.concat(c); }
    else if(!isThinChunk(c)) keep=keep.concat(c);
  });
  var after=keep.length;
  pushUndo();
  if(after<10){
    O.splice(i,1); sel=-1; commit(); elRender();
    el('warn').textContent='العنصر كله كان خطوط رفيعة، اتشال من التصميم';
    return;
  }
  o.raw=keep; commit(); elRender();
  el('warn').textContent=(allThin?'اتشال الرفيع: ':'اتشالت الخطوط: ')+'الغرز '+before+' → '+after;
}
function stripThin2(i){stripThin(i,true);}
function _oldStripThin(i){
  var o=O[i];
  if(!o||!o.raw||o.raw.length<20){el('warn').textContent='العنصر ده مش مستورد، مفيش خطوط تتشال';return;}
  var before=o.raw.length;
  if(!confirm('هشيل الخطوط الرفيعة من العنصر ده.\nعدد الغرز قبل: '+before+'\nأكمل؟'))return;
  var keep=[];
  rawChunksOf(o.raw).forEach(function(c){ if(!isThinChunk(c)) keep=keep.concat(c); });
  var after=keep.length;
  pushUndo();
  if(after<10){
    O.splice(i,1); sel=-1; commit(); elRender();
    el('warn').textContent='العنصر كله كان خطوط رفيعة، اتشال من التصميم';
    return;
  }
  o.raw=keep; commit(); elRender();
  el('warn').textContent='اتشالت الخطوط: الغرز '+before+' → '+after;
}
function lastFontGet(){try{return localStorage.getItem('tz_lastfont')||'default';}catch(e){return 'default';}}
function lastFontSet(f){try{localStorage.setItem('tz_lastfont',f||'default');}catch(e){}}
function replaceWordSheet(i){
  var o=O[i];if(!o)return;
  var cur=(o.type==='text'?(o.text||''):'');
  var wrap=document.createElement('div');
  wrap.innerHTML='<div class="hint" style="font-size:11.5px;line-height:1.6;opacity:.85;margin-bottom:8px">'
   +'الكلمة المستوردة خطها مرسوم جوه ملف DST، فمفيش خط جاهز مطابق ليها — الاقتراحات دي أقرب شكل متاح.</div>'
   +'<input id="rwWord" class="inp" placeholder="الكلمة الجديدة" value="'+cur.replace(/"/g,'&quot;')+'">'
   +'<div style="display:flex;gap:8px;margin-top:8px">'
   +'<select id="rwStitch" class="inp sm" style="flex:1"><option value="fill">غرة مالّية (fill)</option><option value="satin">ساتان</option><option value="running">خط واحد (running)</option></select>'
   +'<button class="btn sm" id="rwAll" type="button" style="flex:1">كل الخطوط</button></div>'
   +'<div id="rwGrid" class="fontgrid"></div>';
  modal('استبدل بكلمة — نفس المكان والمقاس',wrap);
  var grid=wrap.querySelector('#rwGrid');
  var word=(wrap.querySelector('#rwWord').value||'').trim()||'كلمة';
  var sug=suggestFonts(o);
  function paint(list){
    grid.innerHTML='';
    list.forEach(function(fname){
      var cell=document.createElement('div');cell.className='fcell'+(fname===lastFontGet()?' on':'');
      var cv=document.createElement('canvas');cv.width=340;cv.height=150;cv.style.width='100%';cv.style.height='62px';
      cell.appendChild(cv);
      var lab=document.createElement('div');lab.className='flab';lab.textContent=fname;cell.appendChild(lab);
      drawFontTile(cv,word,fname);
      ensureFont(fname,function(){drawFontTile(cv,word,fname);});
      cell.onclick=function(){
        var w=(wrap.querySelector('#rwWord').value||'').trim();
        if(!w){el('warn').textContent='اكتب الكلمة';return;}
        applyWordReplace(i,w,fname,(wrap.querySelector('#rwStitch')||{}).value||'fill');
        var ov=document.querySelector('.ov');if(ov)document.body.removeChild(ov);
      };
      grid.appendChild(cell);
    });
  }
  paint(sug);
  wrap.querySelector('#rwAll').onclick=function(e){e.preventDefault();paint(Object.keys(FONTVARS));};
}
function suggestFonts(o){
  /* تقدير سُمك الحرف من نسبة الغرز للمساحة → يرشّح ٣ خطوط قريبة */
  var n=(o.raw&&o.raw.length)||0, area=Math.max(1,(o.w||1)*(o.h||1));
  var dens=n/area;
  var heavy=['lalezar','rakkas','messiri2','changa','cairo','kufam'];
  var mid=['amiri','messiri','almarai','naskh','notonaskh','markazi'];
  var light=['amiri2','lateef','harmattan','mada','arefruqaa','notokufi'];
  var pick=(dens>0.55?heavy:(dens>0.28?mid:light)).slice();
  var out=[];
  var lf=lastFontGet();
  if(lf&&lf!=='default')out.push(lf);
  pick.forEach(function(f){if(out.indexOf(f)<0)out.push(f);});
  return out.slice(0,3);
}
function applyWordReplace(i,w,fname,style){
  var o=O[i];if(!o)return;
  pushUndo();
  var h=Math.max(8,Math.min(o.h,o.w*0.6));
  O[i]={type:'text',text:w,x:o.x,y:o.y,w:o.w,h:h,rot:o.rot||0,color:o.color||'#000000',
        stitch:style||'fill',density:o.density||0.45,angle:0,font:fname,name:'كلمة: '+w};
  sel=i;lastFontSet(fname);
  ensureFont(fname,function(){commit();elRender();refresh&&refresh();});
  commit();if(elRender)elRender();
  el('warn').textContent='اتستبدل بكلمة «'+w+'» بخط '+fname+' — نفس المكان والمقاس';
}
function replaceWithWord(i){
  var o=O[i]; if(!o)return;
  var kw=prompt('الكلمة الجديدة مكان «'+elTypeName(o)+'»:','');
  if(kw===null)return; kw=(kw||'').trim(); if(!kw)return;
  pushUndo();
  var h=Math.max(8,Math.min(o.h,o.w*0.6));
  O[i]={type:'text',text:kw,x:o.x,y:o.y,w:o.w,h:h,rot:o.rot||0,color:o.color||'#000000',
        stitch:'fill',density:o.density||0.4,angle:0,font:o.font||'default'};
  sel=i;commit();elRender();
  el('warn').textContent='اتستبدل بكلمة «'+kw+'» في نفس الموضع';
  if(window.libDiag)libDiag('استبدال بكلمة: '+kw);
}
function addWordQuick(){
  var kw=prompt('اكتب الكلمة اللي تضيفها:','');
  if(kw===null)return; kw=(kw||'').trim(); if(!kw)return;
  pushUndo();
  addObj(normalizeTextObj({type:'text',text:kw,x:HOOP.w/2,y:HOOP.h/2,w:Math.min(HOOP.w*0.7,120),h:36,rot:0,
          color:PAL[8],stitch:'fill',density:0.45,angle:0,font:'default',name:'كلمة: '+kw}));
  if(elRender)elRender();
  el('warn').textContent='اتضافت كلمة «'+kw+'» في وسط التصميم';
}
function addShapeQuick(){
  pushUndo();
  addObj({type:'shape',shape:'frame',x:HOOP.w/2,y:HOOP.h/2,w:Math.min(HOOP.w*0.6,120),h:Math.min(HOOP.h*0.4,80),
          rot:0,color:PAL[0],stitch:'fill',density:0.4,angle:0,name:'شكل جديد'});
  if(elRender)elRender();
  el('warn').textContent='اتضاف شكل جديد في وسط التصميم';
}
function mergeWithNext(i){
  var a=O[i],b=O[i+1];
  if(!a||!b){el('warn').textContent='مفيش عنصر بعد ده';return;}
  if(a.type==='text'&&b.type==='text'){
    pushUndo();
    a.text=(a.text||'')+' '+(b.text||'');
    a.name='كلمة: '+a.text;
    O.splice(i+1,1);sel=i;commit();elRender();
    el('warn').textContent='اتدمجت الكلمتين في عنصر واحد';
    return;
  }
  if(!a.raw||!b.raw){el('warn').textContent='الدمج بين شكلين مستوردين أو كلمتين بس';return;}
  pushUndo();
  var raw=a.raw.concat(b.raw), bb=rawBBox(raw);
  var nw=Math.max(a.w,b.w), nh=Math.max(a.h,b.h);
  O[i]={type:'import',raw:raw,x:a.x,y:a.y,w:nw,h:nh,rot:a.rot||0,color:a.color,stitch:'import',name:a.name||('شكل '+(i+1))};
  O.splice(i+1,1); sel=i; commit(); elRender();
  el('warn').textContent='اتدمج العنصرين';
}
function splitPart(i){
  var o=O[i];
  if(!o||!o.raw||o.raw.length<8){el('warn').textContent='مش ممكن يتفصل';return;}
  pushUndo();
  var half=Math.floor(o.raw.length/2);
  var a1=o.raw.slice(0,half), a2=o.raw.slice(half);
  var b1=rawBBox(a1),b2=rawBBox(a2);
  var sx=o.w/Math.max(0.01,(rawBBox(o.raw)[2]-rawBBox(o.raw)[0])), sy=o.h/Math.max(0.01,(rawBBox(o.raw)[3]-rawBBox(o.raw)[1]));
  O[i]=Object.assign({},o,{raw:a1,w:Math.max(1,(b1[2]-b1[0])*sx),h:Math.max(1,(b1[3]-b1[1])*sy)});
  O.splice(i+1,0,Object.assign({},o,{raw:a2,w:Math.max(1,(b2[2]-b2[0])*sx),h:Math.max(1,(b2[3]-b2[1])*sy),
    x:o.x+((b2[0]+b2[2])/2-(b1[0]+b1[2])/2)*sx, y:o.y+((b2[1]+b2[3])/2-(b1[1]+b1[3])/2)*sy, name:'شكل '+(i+2)}));
  sel=i;commit();elRender();
  el('warn').textContent='اتفصل لعنصرين';
}
window.TZINS={openIns:openIns,insWord:insWord,insShape:insShape};
window.TZDIAG={densityParts:densityParts,partsFromImportObj:partsFromImportObj,densityGroups:densityGroups,clusterChunks:clusterChunks,rawChunksOf:rawChunksOf,rawBBox:rawBBox};
window.TZELS={stripThin:stripThin,stripThin2:stripThin2,replaceWord:replaceWithWord,addWord:addWordQuick,addShape:addShapeQuick,merge:mergeWithNext,split:splitPart};
document.addEventListener('keydown',function(e){
  var k=(e.key||'').toLowerCase();
  if(!(e.ctrlKey||e.metaKey))return;
  if(k==='z'&&!e.shiftKey){e.preventDefault();if(el('undo'))el('undo').click();}
  else if((k==='z'&&e.shiftKey)||k==='y'){e.preventDefault();if(el('redo'))el('redo').click();}
});
setTimeout(function(){
  ['pname','insWord','insSearch','rwWord','nd_name'].forEach(function(id){var n=el(id);if(n){n.setAttribute('dir','auto');}});
  updateUndoBtns();
  var vb=el('verBadge');if(vb)vb.textContent='v'+(window.V||'127');
  var ib=el('insFab');
  if(ib)ib.onclick=function(e){e.preventDefault();openIns();};
  var sp=el('splitBtn');
  if(sp)sp.onclick=function(e){e.preventDefault();if(sel>=0)splitPart(sel);};
  var a=el('addWordBtn'),b=el('addShapeBtn');
  if(a)a.onclick=function(e){e.preventDefault();addWordQuick();};
  if(b)b.onclick=function(e){e.preventDefault();addShapeQuick();};
},1500);
function elRender(){
  var box=el('elList'); if(!box)return;
  var cnt=el('elCount'); if(cnt)cnt.textContent=O.length+' عنصر';
  box.innerHTML='';
  if(!O.length){var e=document.createElement('div');e.className='lsempty';e.textContent='مفيش عناصر — ضيف نص أو شكل أو استورد DST';box.appendChild(e);return;}
  O.forEach(function(o,i){
    var card=document.createElement('div');card.className='elcard'+(i===sel?' on':'');
    var th=document.createElement('div');th.className='elthumb';
    var img=elThumb(o);
    if(img){var im=document.createElement('img');im.src=img;im.alt='';th.appendChild(im);}
    var num=document.createElement('span');num.className='elnumbadge';num.textContent=(i+1);
    th.appendChild(num);
    card.appendChild(th);
    var info=document.createElement('div');info.className='elinfo';
    var t1=document.createElement('b');t1.textContent=elTypeName(o)+(o.name?' · '+o.name:'');
    var t2=document.createElement('span');
    var n=0;try{n=objStitches(o).length;}catch(e){}
    t2.textContent=Math.round(o.w)+'×'+Math.round(o.h)+' مم · '+n+' غرزة';
    info.appendChild(t1);info.appendChild(t2);
    card.appendChild(info);
    var acts=document.createElement('div');acts.className='elacts';
    var ed=document.createElement('button');ed.type='button';ed.className='eledit';ed.textContent='عدّل';
    ed.onclick=function(e){e.stopPropagation();elPick(i);};
    var rw=document.createElement('button');rw.type='button';rw.className='elword';rw.textContent='استبدل بكلمة';
    rw.onclick=function(e){e.stopPropagation();replaceWordSheet(i);};
    var mg=document.createElement('button');mg.type='button';mg.className='elmerge';mg.textContent='دمج ⤵';
    var isImp=!!(o.raw&&o.raw.length);
    var nb=O[i+1];
    var canMerge=!!nb&&((isImp&&nb.raw&&nb.raw.length)||(o.type==='text'&&nb.type==='text'));
    var stp=document.createElement('button');stp.type='button';stp.className='elstrip';stp.textContent='شيل الخطوط';
    stp.onclick=function(e){e.stopPropagation();stripThin(i);};
    var stp2=document.createElement('button');stp2.type='button';stp2.className='elstrip';stp2.textContent='شيل كل الرفيع';
    stp2.onclick=function(e){e.stopPropagation();stripThin2(i);};
    var spl=document.createElement('button');spl.type='button';spl.className='elsplit';spl.textContent='فصل ✂';
    spl.onclick=function(e){e.stopPropagation();splitPart(i);};
    mg.onclick=function(e){e.stopPropagation();mergeWithNext(i);};
    var rm=document.createElement('button');rm.type='button';rm.className='elrm';rm.textContent='امسح';
    rm.onclick=function(e){
      e.stopPropagation();
      if(!confirm('تمسح العنصر رقم '+(i+1)+' ('+elTypeName(o)+')؟'))return;
      pushUndo();O.splice(i,1);if(sel>=i)sel=-1;commit();elRender();
      el('warn').textContent='اتمسح العنصر '+(i+1);
      if(window.libDiag)libDiag('مسح عنصر: '+(i+1));
    };
    acts.appendChild(ed);acts.appendChild(rm);acts.appendChild(rw);
    if(canMerge)acts.appendChild(mg);
    if(isImp){acts.appendChild(spl);acts.appendChild(stp);acts.appendChild(stp2);}
    card.appendChild(acts);
    card.onclick=function(){ sel=i; refresh(); elRender(); };
    box.appendChild(card);
  });
}
function libSheetOpen(){
  libEnsureActions();
  if(!libSheetEl)return;
  libSheetEl.classList.add('on');libSheetEl.setAttribute('aria-hidden','false');
  document.documentElement.classList.add('libopen');
  var s=el('lsSearch');if(s)s.value='';
  libCardRender('');
  libStats();
  setTimeout(queueThumbs,300);
  libDiag('المكتبة: اتفتحت ('+libGet().length+' تصميم)');
}
function libSheetClose(){
  if(!libSheetEl)return;
  libSheetEl.classList.remove('on');libSheetEl.setAttribute('aria-hidden','true');
  document.documentElement.classList.remove('libopen');
  libDiag('المكتبة: اتقفلت');
}
function libSaveLabel(){
  var b=el('libSave'), s2=el('lsSave');
  var t=libCurId?('✓ احفظ التعديل على «'+((libFindItem(libCurId)||{}).name||'التصميم')+'»'):'＋ احفظ التصميم في المكتبة';
  if(b)b.textContent=t;
  if(s2)s2.textContent=t;
}
function libNewDesignReset(){ libCurId=null; setTimeout(libSaveLabel,60); }
function libFindItem(id){var a=libGet();for(var k=0;k<a.length;k++){if(a[k].id===id)return a[k];}return null;}
function libOpenItem(id){
  var it=libFindItem(id);if(!it)throw new Error('التصميم مش موجود في المكتبة');
  pushUndo();
  O=unpackObjects(it.objects||[]);sel=O.length?0:-1;libCurId=it.id;   /* نحدد أول عنصر عشان لوحة الخصائص والقرص يشتغلوا فورًا */
  if(it.hoop&&it.hoop.w){HOOP.w=it.hoop.w;HOOP.h=it.hoop.h;}
  if(el('pname'))el('pname').value=it.name||'تصميم';
  fitView();refresh();
  el('warn').textContent='فتحت: '+(it.name||'تصميم');
  libSheetClose();
  libDiag('فتح تصميم: نجح — '+(it.name||'بدون اسم'));
  libSaveLabel();
  if(window.libToast)libToast('اتفتح «'+(it.name||'تصميم')+'»');
}
function libDeleteItem(id){
  var it=libFindItem(id);if(!it)throw new Error('التصميم مش موجود في المكتبة');
  if(!confirm('تمسح «'+(it.name||'تصميم')+'» من المكتبة؟'))return;
  libPut(libGet().filter(function(x){return x.id!==id;}));
  if(libCurId===id)libCurId=null;
  libCardRender(el('lsSearch')?el('lsSearch').value:'');
  libStats();libRender();
  libDiag('مسح تصميم: نجح — '+(it.name||'بدون اسم'));
}
/* تفويض عام: أي زرار عليه data-action يشتغل مهما اتنقل أو اتعاد رسمه */
document.addEventListener('click',function(e){
  var b=(e.target&&e.target.closest)?e.target.closest('[data-action]'):null;
  if(!b)return;
  var act=b.getAttribute('data-action'),id=b.getAttribute('data-id');
  try{
    if(act==='open-library'){if(e)e.preventDefault();libSheetOpen();}
    else if(act==='lib-close'){if(e)e.preventDefault();libSheetClose();}
    else if(act==='lib-save'){
      if(e)e.preventDefault();
      var ok=saveToLibrary();
      libDiag('حفظ: '+(ok?'نجح':'فشل')+' — '+((el('warn')||{}).textContent||''));
    }
    else if(act==='lib-import'){
      if(e)e.preventDefault();
      var f=el('libFile');
      if(!f)throw new Error('حقل اختيار الملف مش موجود');
      f.value='';
      f.setAttribute('multiple','multiple');
      libDiag('استيراد: فتحت اختيار الملف — تقدر تختار أكتر من ملف');
      f.click();
    }
    else if(act==='lib-open'){if(e)e.preventDefault();libOpenItem(id);}
    else if(act==='open-elements'){if(e)e.preventDefault();elSheetOpen();}
    else if(act==='el-close'){if(e)e.preventDefault();elSheetClose();}
    else if(act==='el-pick'){if(e)e.preventDefault();elPick(+id);}
    else if(act==='lib-del'){if(e)e.preventDefault();libDeleteItem(id);}
    else if(act==='lib-rot'){if(e)e.preventDefault();
      var _ir=libGet().filter(function(x){return x.id===id;})[0];
      if(_ir&&libRot90(_ir)){
        var _imr=document.querySelector('.lscard img[data-id="'+id+'"]');
        if(_imr&&_ir.thumb)_imr.src=_ir.thumb;
        if(window.libToast)libToast('اتلف ٩٠° — شوف المعاينة');
        if(window.libDiag)libDiag('لف ٩٠°: '+(_ir.name||''));
      }else if(window.libToast)libToast('اللف للملفات المستوردة بس');
    }
    else if(act==='lib-flip'){if(e)e.preventDefault();
      var _it=libGet().filter(function(x){return x.id===id;})[0];
      if(_it&&libFlipY(_it)){
        var _im=document.querySelector('.lscard img[data-id="'+id+'"]');
        if(_im&&_it.thumb)_im.src=_it.thumb;
        if(window.libToast)libToast('اتقلب رأسياً — شوف المعاينة');
        if(window.libDiag)libDiag('قلب رأسياً: '+(_it.name||''));
      }else if(window.libToast)libToast('التصميم ده مش مستورد — القلب للملفات المستوردة بس');
    }
  }catch(err){
    libDiag(null,err);
    try{el('warn').textContent='خطأ: '+((err&&err.message)||err);}catch(_){}
    try{if(window.libToast)libToast('خطأ: '+((err&&err.message)||err));}catch(_){}
  }
},true);
var libSearchEl=el('lsSearch');
if(libSearchEl)libSearchEl.oninput=function(){libCardRender(this.value);};
document.addEventListener('keydown',function(e){if(e.key==='Escape')libSheetClose();});
window.TZLIB={open:libSheetOpen,close:libSheetClose,render:libCardRender,diag:libDiag};
setTimeout(function(){
  try{autoRestore();}catch(e){}
  var v=el('verNum'); if(v)v.textContent=(window.APPVER||'93');
  var rb=el('reloadBtn');
  if(rb)rb.onclick=function(){try{sessionStorage.clear();}catch(e){}location.replace(location.pathname+'?v='+Date.now());};
},800);
window.libBoot=libBoot;window.libSpace=libSpace;
window.libSetCap=function(mb){LIB_CAP=mb*1048576;libSpace();};window.libUsedMB=function(){return libUsed()/1048576;};
setTimeout(function(){libBoot();},400);
setTimeout(function(){libSpace();},2500);
['newFab','openp','filein'].forEach(function(id){
  var n=el(id);
  if(n)n.addEventListener('click',libNewDesignReset,true);
});
document.addEventListener('click',function(e){
  var t=e.target&&e.target.closest?e.target.closest('#newFab,#ordBtn'):null;
  if(t)libNewDesignReset();
},true);
setTimeout(function(){libDiag('نسخة 159 — المكتبة '+libGet().length+' تصميم');},1500);
})();
