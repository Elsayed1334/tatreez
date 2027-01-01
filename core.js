/* طرّز — محرك الغرز وتصدير DST (يعمل في المتصفح وفي node) */
var Emb=(function(){
var DUAL="بتثجحخسشصضطظعغفقكلمنهيئپچژگکیےںھ";
var RIGHT="ادذرزوؤإأآءةىۃ";
var NONJ="";
function isArabicLetter(cp){return (cp>=0x620&&cp<=0x64A)||(cp>=0x66E&&cp<=0x6D3);}
function joinsNext(cp){var c=String.fromCharCode(cp);return DUAL.indexOf(c)>=0;}
function joinsPrev(cp){var c=String.fromCharCode(cp);return DUAL.indexOf(c)>=0||RIGHT.indexOf(c)>=0;}
function isMark(cp){return cp>=0x64B&&cp<=0x65F;}
/* ---- تحليل مسار SVG من fontTools ---- */
function parsePath(d){
  var toks=d.match(/[A-Za-z]|-?\d*\.?\d+(?:[eE]-?\d+)?/g)||[];
  var i=0,x=0,y=0,sx=0,sy=0,polys=[],cur=null,cmd='';
  function n(){return parseFloat(toks[i++]);}
  function more(){return i<toks.length&&!/[A-Za-z]/.test(toks[i]);}
  function add(px,py){ if(!cur){cur=[[px,py]];polys.push(cur);} else cur.push([px,py]); }
  while(i<toks.length){
    if(/[A-Za-z]/.test(toks[i])){cmd=toks[i++];}
    if(cmd==='M'||cmd==='m'){
      var first=true;
      while(more()){
        var px=n(),py=n();
        if(cmd==='m'){px+=x;py+=y;}
        x=px;y=py;
        if(first){sx=x;sy=y;cur=[[x,y]];polys.push(cur);first=false;}
        else cur.push([x,y]);
      }
      cmd=(cmd==='M')?'L':'l';
    } else if(cmd==='L'||cmd==='l'){
      while(more()){var lx=n(),ly=n();if(cmd==='l'){lx+=x;ly+=y;}x=lx;y=ly;add(x,y);}
      cmd='';
    } else if(cmd==='H'||cmd==='h'){
      while(more()){var hx=n();if(cmd==='h')hx+=x;x=hx;add(x,y);}
      cmd='';
    } else if(cmd==='V'||cmd==='v'){
      while(more()){var vy=n();if(cmd==='v')vy+=y;y=vy;add(x,y);}
      cmd='';
    } else if(cmd==='Q'||cmd==='q'){
      while(more()){
        var qx=n(),qy=n(),ex=n(),ey=n();
        if(cmd==='q'){qx+=x;qy+=y;ex+=x;ey+=y;}
        for(var k=1;k<=6;k++){var t2=k/6,mt=1-t2;add(mt*mt*x+2*mt*t2*qx+t2*t2*ex, mt*mt*y+2*mt*t2*qy+t2*t2*ey);}
        x=ex;y=ey;
      }
      cmd='';
    } else if(cmd==='C'||cmd==='c'){
      while(more()){
        var c1x=n(),c1y=n(),c2x=n(),c2y=n(),c3x=n(),c3y=n();
        if(cmd==='c'){c1x+=x;c1y+=y;c2x+=x;c2y+=y;c3x+=x;c3y+=y;}
        for(var k2=1;k2<=8;k2++){var t3=k2/8,m3=1-t3;add(m3*m3*m3*x+3*m3*m3*t3*c1x+3*m3*t3*t3*c2x+t3*t3*t3*c3x, m3*m3*m3*y+3*m3*m3*t3*c1y+3*m3*t3*t3*c2y+t3*t3*t3*c3y);}
        x=c3x;y=c3y;
      }
      cmd='';
    } else if(cmd==='Z'||cmd==='z'){
      if(cur)cur.push([sx,sy]);
      /* بعد قفل المسار النقطة الحالية ترجع لبداية المسار — من غير كده أي مسار
         نسبي بعده (زي نقطة أو حلقة حرف) بيتزح مكانه */
      x=sx;y=sy;
      cmd='';
    } else { i++; }
  }
  return polys.filter(function(p){return p.length>2;});
}
/* ---- تشكيل النص العربي + تجميع أشكال الحروف ---- */
function shapeText(txt){
  var out=[],chars=[];
  for(var i=0;i<txt.length;i++){var cp=txt.charCodeAt(i);chars.push(cp);}
  for(var j=0;j<chars.length;j++){
    var cp=chars[j];
    if(cp===32){out.push({space:true,adv:0.28});continue;}
    if(isMark(cp)){out.push({mark:cp});continue;}
    if(!isArabicLetter(cp)){
      if(cp>=0x660&&cp<=0x669){out.push({key:null,digit:cp});continue;}
      out.push({latin:cp});continue;
    }
    var prev=null,next=null;
    for(var b=j-1;b>=0;b--){if(!isMark(chars[b])){prev=chars[b];break;}}
    for(var f=j+1;f<chars.length;f++){if(!isMark(chars[f])){next=chars[f];break;}}
    var pj=prev!==null&&joinsNext(prev);
    var nj=next!==null&&joinsPrev(next);
    // لام + ألف => وصلة
    if(cp===0x644&&next===0x627){
      var lk=FONT.g['uniFEDF+uniFE8E']||FONT.g['uniFEE0+uniFEDF'];
      if(lk){out.push({key:'uniFEDF+uniFE8E',g:lk,form:'fina',jn:false});j++;out.push({skip:true});continue;}
    }
    var form=pj&&nj?'medi':(pj?'fina':(nj?'init':'isol'));
    var g=FONT.g[('0000'+cp.toString(16).toUpperCase()).slice(-4)+'.'+form];
    if(!g){form='isol';g=FONT.g[('0000'+cp.toString(16).toUpperCase()).slice(-4)+'.isol'];}
    out.push({key:cp.toString(16),g:g,form:form,jn:joinsNext(cp)});
  }
  return out;
}
/* ---- تحويل النص لمضلعات بالمليمتر ---- */
function rtlOrder(arr){
  /* العربية بتتكتب من اليمين للشمال: نعكس ترتيب المجموعات مع إبقاء التشكيل ملتصق بحرفه */
  var groups=[],i=0;
  while(i<arr.length){
    var g=[arr[i]];i++;
    while(i<arr.length&&(arr[i].mark||arr[i].skip)){g.push(arr[i]);i++;}
    groups.push(g);
  }
  groups.reverse();
  var flat=[];
  for(var k=0;k<groups.length;k++)flat=flat.concat(groups[k]);
  return flat;
}
function fixBidi(shaped){
  var i=0;
  while(i<shaped.length){
    var isL=function(s){return !s.space&&!s.mark&&!s.skip&&(s.latin!==undefined||s.digit!==undefined||s.key===null);};
    if(!isL(shaped[i])){i++;continue;}
    var j=i;while(j<shaped.length&&isL(shaped[j]))j++;
    var run=shaped.slice(i,j).reverse();
    for(var k=0;k<run.length;k++)shaped[i+k]=run[k];
    i=j;
  }
  return shaped;
}
function textPolys(txt,sizeMM,gapMM,opts){return layoutText(txt,sizeMM,gapMM,opts).polys;}
function glyphList(txt,sizeMM,gapMM,opts){return layoutText(txt,sizeMM,gapMM,opts).glyphs;}
/* ---- تخطيط النص: تباعد حروف/كلمات + انحناء + تعديل حرف حرف ---- */
function layoutText(txt,sizeMM,gapMM,opts){
  opts=opts||{};
  var lgap=(opts.letterGap!==undefined&&!isNaN(opts.letterGap))?opts.letterGap:(isNaN(gapMM)?0.25:gapMM);
  var wgap=(opts.wordGap!==undefined&&!isNaN(opts.wordGap))?opts.wordGap:0.28;
  var arc=opts.arc||0, arcPct=opts.arcPct, lets=opts.letters||{};
  var shaped=fixBidi(shapeText(txt||' ')),scale=sizeMM/FONT.upem,polys=[],glyphs=[],clusters=[],curCl=null,joinNext=false;
  var total=0;
  shaped.forEach(function(s){
    if(s.space){total+=wgap*sizeMM;return;}
    if(s.skip)return;
    if(s.mark)return;
    if(s.latin!==undefined){var lg2=FONT.lat[('0'+s.latin.toString(16).toUpperCase()).slice(-2)];if(lg2){s.g=lg2;s.scale=FONT.lupem;}else{s.g=null;}}
    if(!s.g){total+=0.3*sizeMM;return;}
    s.w=(s.g.a||0)*(s.scale?sizeMM/s.scale:scale);
    s.ch=s.latin!==undefined?String.fromCharCode(s.latin)
        :(s.digit!==undefined?String.fromCharCode(s.digit)
        :(s.key==='uniFEDF+uniFE8E'?'لا':(s.key?String.fromCharCode(parseInt(s.key,16)):'?')));
    total+=s.w;
  });
  var W=Math.max(0.01,total);
  if(arcPct!==undefined&&!isNaN(arcPct)&&Math.abs(arcPct)>0.05)arc=arcPct*W/100;
  var R=0;
  if(Math.abs(arc)>0.01){
    R=(W*W/4+arc*arc)/(2*arc);
    if(Math.abs(R)<W*0.6)R=(R<0?-1:1)*W*0.6;
  }
  function bend(pt){
    if(!R)return pt;
    var d=R-pt[1], th=pt[0]/R;
    return [d*Math.sin(th), R-d*Math.cos(th)];
  }
  var x=total/2, lastX=null, lastY=0, gi=0, prevInk=null, prevInkCl=null;
  shaped.forEach(function(s){
    if(s.space){x-=wgap*sizeMM;curCl=null;joinNext=false;prevInk=null;return;}
    if(s.skip)return;
    if(s.mark){
      if(!curCl){curCl=[];clusters.push(curCl);}
      var m=FONT.g[('0000'+s.mark.toString(16).toUpperCase()).slice(-4)+'.isol'];
      if(m&&lastX!==null){
        var above=(s.mark===0x64E||s.mark===0x64F||s.mark===0x650||s.mark===0x651||s.mark===0x652||s.mark===0x64B||s.mark===0x64D);
        glyphPolys(m,lastX-((m.a||0)*scale)/2,lastY+(above?0.10*sizeMM:-0.02*sizeMM),scale);
      }
      return;
    }
    if(!s.g){x-=0.3*sizeMM;curCl=null;joinNext=false;return;}
    /* بلوك لكل كلمة: المجموعة بتتقفل عند المسافة بس */
    if(!curCl){curCl=[];clusters.push(curCl);}
    joinNext=(s.jn===true);
    var sc=s.scale?sizeMM/s.scale:scale, ox=x-s.w;
    var ov=lets[gi]||{}, gs=(ov.s>0?ov.s:1), gdy=ov.dy||0, grot=(ov.rot||0)*Math.PI/180;
    var raw=[];
    parsePath(s.g.d).forEach(function(p){raw.push(p.map(function(pt){return [pt[0]*sc+ox,pt[1]*sc];}));});
    var c=[1e9,1e9,-1e9,-1e9];
    raw.forEach(function(p){p.forEach(function(pt){if(pt[0]<c[0])c[0]=pt[0];if(pt[0]>c[2])c[2]=pt[0];if(pt[1]<c[1])c[1]=pt[1];if(pt[1]>c[3])c[3]=pt[1];});});
    var ccx=(c[0]+c[2])/2, ccy=(c[1]+c[3])/2;
    var ca=Math.cos(grot), sa=Math.sin(grot);
    var out=raw.map(function(p){return p.map(function(pt){
      var ux=(pt[0]-ccx)*gs, uy=(pt[1]-ccy)*gs;
      var X=ccx+ux*ca-uy*sa, Y=ccy+ux*sa+uy*ca-gdy;
      return bend([X,Y]);
    });});
    /* تصحيح التراكب: بين مجموعتين منفصلتين بس. الحروف المتصلة (نفس المجموعة)
       المفروض تتراكب وتوصل، فماينفعش نزحها — ده اللي كان بيقطّع الكلمة ويبعتر الحروف */
    if(prevInk&&prevInkCl!==curCl&&c[2]>prevInk[0]-0.02){
      var shift=(prevInk[0]-c[2])-0.06;
      out=out.map(function(p){return p.map(function(pt){return [pt[0]+shift,pt[1]];});});
      c[0]+=shift;c[2]+=shift;
    }
    prevInk=c.slice();prevInkCl=curCl;
    var from=polys.length;
    out.forEach(function(p){polys.push(p);});
    if(!curCl){curCl=[];clusters.push(curCl);}
    for(var pci=from;pci<polys.length;pci++)curCl.push(pci);
    glyphs.push({i:gi,ch:s.ch,x0:ox,x1:x,cx:ccx,cy:ccy,from:from,to:polys.length});
    lastX=x-s.w/2;lastY=gdy;
    gi++;
    /* الحروف المتصلة بتلزق في بعضها: مفيش مسافة بين حرفين موصولين */
    x-=s.w+(s.jn===true?0:lgap);
  });
  function glyphPolys(g,ox,oy,sc2){
    if(!curCl){curCl=[];clusters.push(curCl);}
    parsePath(g.d).forEach(function(p){
      var q=p.map(function(pt){return bend([pt[0]*sc2+ox,(pt[1]*sc2+oy)]);});
      curCl.push(polys.length);
      polys.push(q);
    });
  }
  return {polys:polys,glyphs:glyphs,clusters:clusters,width:total,radius:R};
}
/* ---- توليد الغرز ---- */
function polyBounds(polys){var b=[1e9,1e9,-1e9,-1e9];polys.forEach(function(p){p.forEach(function(pt){if(pt[0]<b[0])b[0]=pt[0];if(pt[1]<b[1])b[1]=pt[1];if(pt[0]>b[2])b[2]=pt[0];if(pt[1]>b[3])b[3]=pt[1];});});return b;}
function running(polys,stitchLen){
  var out=[],jump=true;
  polys.forEach(function(p){
    if(!p||p.length<2)return;
    out.push({x:p[0][0],y:p[0][1],jump:true});
    var acc=0;
    for(var i=1;i<p.length;i++){
      var ax=p[i-1][0],ay=p[i-1][1],bx=p[i][0],by=p[i][1];
      var dx=bx-ax,dy=by-ay,len=Math.sqrt(dx*dx+dy*dy);
      if(len<1e-6)continue;
      var steps=Math.max(1,Math.round(len/stitchLen));
      for(var k=1;k<=steps;k++){out.push({x:ax+dx*k/steps,y:ay+dy*k/steps});}
    }
  });
  return out;
}
function polyCentroid(p){
  var x=0,y=0;
  for(var i=0;i<p.length;i++){x+=p[i][0];y+=p[i][1];}
  return [x/p.length,y/p.length];
}
function pointInPoly(pt,poly){
  var x=pt[0],y=pt[1],inside=false;
  for(var i=0,j=poly.length-1;i<poly.length;j=i++){
    var xi=poly[i][0],yi=poly[i][1],xj=poly[j][0],yj=poly[j][1];
    if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))inside=!inside;
  }
  return inside;
}
function scanFill(polys,spacing,angle,stitchLen,satinMax,stagger){
  var rad=angle*Math.PI/180,ca=Math.cos(-rad),sa=Math.sin(-rad);
  var rot=polys.map(function(p){return p.map(function(pt){return [pt[0]*ca-pt[1]*sa, pt[0]*sa+pt[1]*ca];});});
  var b=polyBounds(rot),out=[],rowIdx=0;
  var holes=rot.map(function(p,idx){
    if(p.length<3)return false;
    var pt=p[0],c=0;
    for(var j=0;j<rot.length;j++){if(j!==idx&&rot[j].length>2&&pointInPoly(pt,rot[j]))c++;}
    return c%2===1;
  });
  function spansAt(p,y){
    var xs=[],i;
    for(i=1;i<p.length;i++){
      var y1=p[i-1][1],y2=p[i][1],x1=p[i-1][0],x2=p[i][0];
      if((y1<=y&&y2>y)||(y2<=y&&y1>y)){var t=(y-y1)/(y2-y1);xs.push(x1+t*(x2-x1));}
    }
    xs.sort(function(a,b2){return a-b2;});
    var sp=[];
    for(i=0;i+1<xs.length;i+=2)sp.push([xs[i],xs[i+1]]);
    return sp;
  }
  var y=b[1]+spacing/2;
  while(y<b[3]){
    /* even-odd على كل المسارات: نجمع كل تقاطعات الخط مع كل الحدود ونرتّبها ونزوّجها.
       الطريقة دي بتشيل الفراغات جوّه فراغات (نجمة جوّه حلقة) صح. */
    var xsAll=[];
    rot.forEach(function(p){
      if(!p||p.length<3)return;
      for(var i2=1;i2<p.length;i2++){
        var yy1=p[i2-1][1],yy2=p[i2][1],xx1=p[i2-1][0],xx2=p[i2][0];
        if((yy1<=y&&yy2>y)||(yy2<=y&&yy1>y)){var tt=(y-yy1)/(yy2-yy1);xsAll.push(xx1+tt*(xx2-xx1));}
      }
    });
    xsAll.sort(function(a2,b2){return a2-b2;});
    var spans=[];
    for(var ix=0;ix+1<xsAll.length;ix+=2){if(xsAll[ix+1]-xsAll[ix]>0.02)spans.push([xsAll[ix],xsAll[ix+1]]);}
    var rev=(rowIdx%2===1);
    var order=rev?spans.slice().reverse():spans;
    for(var k=0;k<order.length;k++){
      var x0=order[k][0],x1v=order[k][1],w=x1v-x0;
      if(w<=0.01)continue;
      var pts=[];
      if(stagger&&(rowIdx%2===1)){x0=x0+Math.min(w*0.5,stitchLen*0.5);x1v=x1v;if(x1v-x0<=0.01)continue;w=x1v-x0;}
      if(satinMax&&w<=satinMax){
        var n=Math.max(2,Math.round(w/Math.max(0.15,spacing*0.35)));
        for(var q=0;q<=n;q++){var t2=q/n;pts.push([x0+w*t2,y]);}
      }else{
        var m=Math.max(1,Math.round(w/stitchLen));
        for(var q2=0;q2<=m;q2++){pts.push([x0+w*q2/m,y]);}
      }
      if(rev)pts.reverse();
      pts.forEach(function(pt,i2){
        var X=pt[0]*ca+pt[1]*sa, Y=-pt[0]*sa+pt[1]*ca;
        out.push({x:X,y:Y,jump:false});
      });
    }
    rowIdx++;
    y+=spacing;
  }
  return out;
}
function satinRailsFill(polys,spacing,angle,maxW){
  /* ساتان بعمودين: كل صف بيمشي من حافة لحافة (rail → rail) والاتجاه بيتعكس كل صف
     = زجزاج حقيقي على العمود بدل ما الصف يتقسّم لغرز صغيرة على طول العرض */
  var rad=angle*Math.PI/180,ca=Math.cos(-rad),sa=Math.sin(-rad);
  var rot=polys.map(function(p){return p.map(function(pt){return [pt[0]*ca-pt[1]*sa, pt[0]*sa+pt[1]*ca];});});
  var b=polyBounds(rot),out=[],rowIdx=0;
  maxW=Math.max(2,maxW||8);
  var y=b[1]+spacing/2;
  while(y<b[3]){
    var xs=[];
    rot.forEach(function(p){
      if(!p||p.length<3)return;
      for(var i=1;i<p.length;i++){
        var y1=p[i-1][1],y2=p[i][1],x1=p[i-1][0],x2=p[i][0];
        if((y1<=y&&y2>y)||(y2<=y&&y1>y)){var t=(y-y1)/(y2-y1);xs.push(x1+t*(x2-x1));}
      }
    });
    xs.sort(function(a,c){return a-c;});
    var spans=[];
    for(var i2=0;i2+1<xs.length;i2+=2){if(xs[i2+1]-xs[i2]>0.02)spans.push([xs[i2],xs[i2+1]]);}
    var rev=(rowIdx%2===1);
    var order=rev?spans.slice().reverse():spans;
    for(var k=0;k<order.length;k++){
      var x0=order[k][0],x1v=order[k][1],w=x1v-x0;
      if(w<=0.01)continue;
      /* العمود العريض بيتقسّم لغرزات متوازية كل واحدة بعرض maxW كحد أقصى */
      var n=Math.max(1,Math.ceil(w/maxW));
      for(var c=0;c<n;c++){
        var a0=x0+w*c/n,a1=x0+w*(c+1)/n;
        var P=rev?[[a1,y],[a0,y]]:[[a0,y],[a1,y]];
        P.forEach(function(pt){
          var X=pt[0]*ca+pt[1]*sa, Y=-pt[0]*sa+pt[1]*ca;
          out.push({x:X,y:Y,jump:false});
        });
      }
    }
    rowIdx++;
    y+=spacing;
  }
  return out;
}
function groupContours(polys){
  var n=polys.length,hole=new Array(n),i,j;
  for(i=0;i<n;i++){
    if(polys[i].length<3){hole[i]=false;continue;}
    var pt=polys[i][0],c=0;
    for(j=0;j<n;j++){if(j!==i&&polys[j].length>2&&pointInPoly(pt,polys[j]))c++;}
    hole[i]=(c%2===1);
  }
  var groups=[];
  for(i=0;i<n;i++){
    if(hole[i])continue;
    var g=[polys[i]];
    for(j=0;j<n;j++){
      if(!hole[j]||polys[j].length<3)continue;
      /* الفراغ بيتعلّق بالشكل الخارجي لو مركزه أو أول نقطة منه جوّاه —
         بعض المسارات المتتبَّعة مركزها بيطلع بره فكانت الفراغات بتتملى */
      var cj=polyCentroid(polys[j]), pj=polys[j][0];
      if(pointInPoly(cj,polys[i])||pointInPoly(pj,polys[i]))g.push(polys[j]);
    }
    groups.push(g);
  }
  if(!groups.length)groups=[polys];
  groups.sort(function(a,b){
    var ax=1e9,bx=1e9;
    a.forEach(function(p){p.forEach(function(q){if(q[0]<ax)ax=q[0];});});
    b.forEach(function(p){p.forEach(function(q){if(q[0]<bx)bx=q[0];});});
    return ax-bx;
  });
  /* ترتيب المسارات بالجار الأقرب لتقليل القفزات (خيط أقل على الماكينة) */
  if(groups.length>2){
    var pool=groups.slice(),ord=[pool.shift()];
    while(pool.length){
      var lastG=ord[ord.length-1],lp=lastG[lastG.length-1][0],best=0,bd=1e18;
      for(var k=0;k<pool.length;k++){
        for(var m=0;m<pool[k].length;m++){
          var pts=pool[k][m];
          for(var n2=0;n2<pts.length;n2++){
            var dd=Math.pow(pts[n2][0]-lp[0],2)+Math.pow(pts[n2][1]-lp[1],2);
            if(dd<bd){bd=dd;best=k;}
          }
        }
      }
      ord.push(pool.splice(best,1)[0]);
    }
    groups=ord;
  }
  return groups;
}
function buildStitches(polys,mode,density,angle,stitchLen,colorCount,opts){
  opts=opts||{};
  function orderPolys(list){
    if(list.length<3)return list;
    var pool=list.slice(),ord=[pool.shift()];
    while(pool.length){
      var lg=ord[ord.length-1],lp=lg[lg.length-1],best=0,bd=1e18;
      for(var k=0;k<pool.length;k++){
        for(var m=0;m<pool[k].length;m++){
          var q=pool[k][m],dd=(q[0]-lp[0])*(q[0]-lp[0])+(q[1]-lp[1])*(q[1]-lp[1]);
          if(dd<bd){bd=dd;best=k;}
        }
      }
      ord.push(pool.splice(best,1)[0]);
    }
    return ord;
  }
  /* تعويض الشد: الحد الخارجي بيتوسّع والفتحات بتضيق (مش الاتنين بيتوسّعوا) */
  if(opts.pull&&opts.pull>0){
    function scalePoly(pl,dir){
      if(!pl||pl.length<3)return pl;
      var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
      pl.forEach(function(q){if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1];});
      var cx=(x0+x1)/2, cy=(y0+y1)/2, m=Math.max(0.01,Math.max(x1-x0,y1-y0));
      var k=1+(dir*2*opts.pull)/m;
      return pl.map(function(q){return [cx+(q[0]-cx)*k, cy+(q[1]-cy)*k];});
    }
    function fixSet(list){
      var src=list;
      return list.map(function(pl,idx){
        var dir=1;
        if(pl&&pl.length>2){
          var c=0,pt=pl[0];
          for(var j=0;j<src.length;j++){if(j!==idx&&src[j].length>2&&pointInPoly(pt,src[j]))c++;}
          if(c%2===1)dir=-1;
        }
        return scalePoly(pl,dir);
      });
    }
    polys=fixSet(polys);
    if(opts.clusters&&opts.clusters.length)opts.clusters=opts.clusters.map(fixSet);
  }
  var groups=(opts.clusters&&opts.clusters.length)?opts.clusters.map(function(cl){return orderPolys(cl);}):groupContours(polys),all=[],last=null;
  var len=opts.stitchLen||stitchLen||3;
  var isFill=(mode==='fill'||mode==='satin'||mode==='tatami');
  /* التعبئة: الفراغات بتتحسب على كل مسارات العنصر بقاعدة even-odd.
     التجميع بالاحتواء كان بيخلي فراغات تطلع مليانة لو المركز طلع بره الشكل. */
  if(isFill&&!(opts.clusters&&opts.clusters.length))groups=[orderPolys(polys)];
  function segInside(a,b,polys){
    /* هل القطعة بين النقطتين داخل الشكل نفسه؟ (تمنع غرز بره الحرف) */
    var n=5,i,t,px,py,c,j;
    for(i=1;i<n;i++){
      t=i/n;px=a.x+(b.x-a.x)*t;py=a.y+(b.y-a.y)*t;
      c=0;
      for(j=0;j<polys.length;j++){if(polys[j].length>2&&pointInPoly([px,py],polys[j]))c++;}
      if(c%2===0)return false;
    }
    return true;
  }
  function push(st,grp){
    st.forEach(function(p){
      var d=last?Math.sqrt(Math.pow(p.x-last.x,2)+Math.pow(p.y-last.y,2)):1e9;
      var jump=!last||d>6.0;
      /* أي انتقال جوه حدود الحرف نفسه يتحول غرزات متصلة، مفيش قفزة ولا خيط بره الحرف */
      if(jump&&last&&grp&&segInside(last,p,grp)){
        var steps=Math.max(1,Math.round(d/2.5)),q;
        for(q=1;q<steps;q++){
          var t=q/steps;
          all.push({x:last.x+(p.x-last.x)*t,y:last.y+(p.y-last.y)*t,jump:false});
        }
        jump=false;
      }
      all.push({x:p.x,y:p.y,jump:jump});
      last={x:p.x,y:p.y};
    });
  }
  function centerLine(g){
    /* خط تثبيت في نص الشكل باتجاه التعبئة */
    var b=[1e9,1e9,-1e9,-1e9];
    g.forEach(function(p){p.forEach(function(q){if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[0]>b[2])b[2]=q[0];if(q[1]>b[3])b[3]=q[1];});});
    var cx=(b[0]+b[2])/2, cy=(b[1]+b[3])/2;
    var rad=(angle||0)*Math.PI/180, dx=Math.cos(rad), dy=Math.sin(rad);
    var half=Math.min(b[2]-b[0],b[3]-b[1])*0.45;
    if(half<0.5)return [];
    /* الخط بيتقصّ عند حدود الحبر — مايعديش على فراغ ولا يطلع خط شارد في التصدير */
    var N=Math.max(6,Math.round(half*2/0.8)),runs=[],cur=null;
    for(var i3=0;i3<=N;i3++){
      var t3=-half+2*half*i3/N, X3=cx+dx*t3, Y3=cy+dy*t3, c3=0;
      for(var j3=0;j3<g.length;j3++){if(g[j3].length>2&&pointInPoly([X3,Y3],g[j3]))c3++;}
      if(c3%2===1){if(!cur){cur=[];runs.push(cur);}cur.push([X3,Y3]);}
      else cur=null;
    }
    return runs.filter(function(r){return r.length>1;});
  }
  function buildGroup(g){

    if(isFill){
      if(opts.underlay!==false&&opts.underlay!=null){
        var uu=opts.underlay===true?'edge+center':opts.underlay;
        /* edge: حدود الشكل | center: خط في النص | zigzag: زجزاج على الحدود | double: تمريرتين */
        if(uu.indexOf('edge')>=0||uu==='double')push(running(g,2.5),g);
        if(uu==='double')push(running(g,2.0),g);
        if(uu.indexOf('center')>=0){
          var cl=centerLine(g);
          if(cl.length)push(running(cl,2.5),g);
        }
        if(uu==='zigzag'){
          var zg=g.map(function(pl){
            if(!pl||pl.length<3)return null;
            var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
            pl.forEach(function(q){if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1];});
            var cx=(x0+x1)/2, cy=(y0+y1)/2, out=[];
            pl.forEach(function(q,i){
              if(i%2===0){out.push(q);}
              else{out.push([cx+(q[0]-cx)*0.955, cy+(q[1]-cy)*0.955]);}
            });
            return out;
          }).filter(function(x){return x&&x.length>2;});
          if(zg.length)push(running(zg,2.2),g);
        }
      }
      if(mode==='tatami'){
        push(scanFill(g,density,angle,Math.min(len,2.6),0,true),g);
      }else if(mode==='satin'){
        push(running([g[0]],2.5),g);
        if(opts.satinRails!==false)push(satinRailsFill(g,density,angle,opts.satinMaxW||8),g);
        else push(scanFill(g,density,angle,len,6,false),g);
      }else{
        push(running([g[0]],2.5),g);
        push(scanFill(g,density,angle,len,0,false),g);
      }
    }else{
      push(running(g,len),g);
    }
  }
  if(opts.split){
    var blocks=[],clList=(opts.clusters&&opts.clusters.length)?opts.clusters:null;
    if(clList){
      clList.forEach(function(cl){
        var gs=orderPolys(groupContours(cl));
        all=[];last=null;
        gs.forEach(function(g){ buildGroup(g); });
        if(all.length)blocks.push({color:0,stitches:all.slice()});
      });
    }else{
      groups.forEach(function(g){
        all=[];last=null;buildGroup(g);
        if(all.length)blocks.push({color:0,stitches:all.slice()});
      });
    }
    return blocks;
  }
  all=[];last=null;
  groups.forEach(function(g){ buildGroup(g); });
  return [{color:0,stitches:all}];
}
/* ---- تصدير DST ---- */
/* ---- استيراد صورة: عتبة + تتبع حدود (Moore) + تبسيط المسار ---- */

/* عتبة تلقائية: بتفصل الشكل عن الخلفية حتى لو الشكل فاتح قوي (زي النجمة الدهبي على أبيض) */
function imgAutoThreshold(data,w,h){
  var hist=new Array(256),i;
  for(i=0;i<256;i++)hist[i]=0;
  var n=0;
  for(i=0;i<data.length;i+=4){
    if(data[i+3]<40)continue;
    var v=Math.round(0.299*data[i]+0.587*data[i+1]+0.114*data[i+2]);
    hist[v]++;n++;
  }
  if(!n)return 128;
  function otsu(lo,hi){
    var tot=0,sum=0,k;
    for(k=lo;k<=hi;k++){tot+=hist[k];sum+=k*hist[k];}
    if(!tot)return -1;
    var sumB=0,wB=0,best=-1,bestVar=-1;
    for(k=lo;k<=hi;k++){
      wB+=hist[k];if(!wB)continue;
      var wF=tot-wB;if(!wF)break;
      sumB+=k*hist[k];
      var mB=sumB/wB,mF=(sum-sumB)/wF,d=mB-mF;
      var v=wB*wF*d*d;
      if(v>bestVar){bestVar=v;best=k;}
    }
    return best;
  }
  /* الخلفية = القيمة الأكثر تكرارًا؛ العتبة تبقى تحتها بهامش صغير */
  var mode=0,mc=-1;
  for(i=0;i<256;i++)if(hist[i]>mc){mc=hist[i];mode=i;}
  var o=otsu(0,255); if(o<=0)o=128;
  var bm=imgBorderMedian(data,w,h);
  /* الخلفية غامقة والشكل فاتح → نتبع الفاتح */
  if(bm<128){
    var tl=Math.min(255,mode+3),above=0,k2;
    for(k2=Math.max(0,tl);k2<256;k2++)above+=hist[k2];
    var ra=above/n;
    if(ra>=0.002&&ra<=0.8)return {thr:tl,inv:true};
    return {thr:o,inv:true};
  }
  function ratio(t){var ink=0;for(var k=0;k<=t;k++)ink+=hist[k];return ink/n;}
  if(mode>8){
    var t2=mode-3,r2=ratio(t2);
    if(r2>=0.002&&r2<=0.8)return {thr:t2,inv:false};
  }
  return {thr:o,inv:false};
}
function imgThreshold(data,w,h,thr,invert){
  var bin=new Uint8Array(w*h),i;
  for(i=0;i<w*h;i++){
    var o=i*4,r=data[o],g=data[o+1],b=data[o+2],a=data[o+3];
    var v=(a<40)?255:(0.299*r+0.587*g+0.114*b);
    bin[i]=invert?((v>thr)?1:0):((v<thr)?1:0);
  }
  return bin;
}
function imgBorderMedian(data,w,h){
  var vals=[],x,y;
  function push(xx,yy){var o=(yy*w+xx)*4;if(data[o+3]>40)vals.push(0.299*data[o]+0.587*data[o+1]+0.114*data[o+2]);}
  for(x=0;x<w;x++){push(x,0);push(x,h-1);}
  for(y=0;y<h;y++){push(0,y);push(w-1,y);}
  if(!vals.length)return 255;
  vals.sort(function(a,b){return a-b;});
  return vals[Math.floor(vals.length/2)];
}
function imgBBox(bin,w,h){
  var b=[1e9,1e9,-1e9,-1e9],any=false;
  for(var y=0;y<h;y++)for(var x=0;x<w;x++){if(bin[y*w+x]){any=true;if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y;}}
  return any?b:[0,0,w-1,h-1];
}
function imgTraceContours(bin,w,h,maxLoops){
  var seen=new Uint8Array(w*h),loops=[];
  var NX=[1,1,0,-1,-1,-1,0,1],NY=[0,1,1,1,0,-1,-1,-1];
  function at(x,y){return (x>=0&&y>=0&&x<w&&y<h)?bin[y*w+x]:0;}
  function isStart(x,y){
    if(!at(x,y))return false;
    return !at(x-1,y)||!at(x,y-1)||!at(x+1,y)||!at(x,y+1);
  }
  for(var y0=0;y0<h&&loops.length<(maxLoops||60);y0++){
    for(var x0=0;x0<w&&loops.length<(maxLoops||60);x0++){
      if(!isStart(x0,y0)||seen[y0*w+x0])continue;
      var pts=[],cx=x0,cy=y0,dir=7,guard=0,maxg=w*h*8;
      var startX=x0,startY=y0,startDir=dir;
      do{
        pts.push([cx,cy]);
        seen[cy*w+cx]=1;
        var found=false;
        for(var k=0;k<8;k++){
          var d=(dir+6+k)%8;
          var nx=cx+NX[d],ny=cy+NY[d];
          if(at(nx,ny)){dir=d;cx=nx;cy=ny;found=true;break;}
        }
        if(!found)break;
        guard++;
        if(guard>maxg)break;
      }while(!(cx===startX&&cy===startY&&guard>2));
      if(pts.length>8)loops.push(pts);
    }
  }
  return loops;
}
function imgSimplify(pts,eps){
  if(pts.length<4)return pts.slice();
  var keep=new Uint8Array(pts.length);
  keep[0]=1;keep[pts.length-1]=1;
  var stack=[[0,pts.length-1]];
  while(stack.length){
    var seg=stack.pop(),a=seg[0],b=seg[1];
    var ax=pts[a][0],ay=pts[a][1],bx=pts[b][0],by=pts[b][1];
    var dx=bx-ax,dy=by-ay,len=Math.sqrt(dx*dx+dy*dy)||1;
    var best=-1,bd=0;
    for(var i=a+1;i<b;i++){
      var px=pts[i][0]-ax,py=pts[i][1]-ay;
      var d=Math.abs(px*dy-py*dx)/len;
      if(d>bd){bd=d;best=i;}
    }
    if(bd>eps&&best>0){keep[best]=1;stack.push([a,best]);stack.push([best,b]);}
  }
  var out=[];
  for(var j=0;j<pts.length;j++)if(keep[j])out.push(pts[j]);
  if(out.length<2)out=pts.slice(0,2);
  return out;
}
/* ---------- تحويل صورة لألوان: تجميع الألوان (k-means) ---------- */
function quantize(data,w,h,k){
  var pts=[],i,c,it;
  for(i=0;i<data.length;i+=4){ if(data[i+3]<40) continue; pts.push([data[i],data[i+1],data[i+2]]); }
  if(!pts.length) return [];
  k=Math.max(1,Math.min(k||4,8));
  var cen=[];
  for(c=0;c<k;c++) cen.push(pts[Math.floor((c+0.5)*pts.length/k)].slice());
  for(it=0;it<12;it++){
    var sum=[],cnt=[];
    for(c=0;c<k;c++){sum.push([0,0,0]);cnt.push(0);}
    for(i=0;i<pts.length;i++){
      var best=0,bd=1e18;
      for(c=0;c<k;c++){
        var dr=pts[i][0]-cen[c][0],dg=pts[i][1]-cen[c][1],db=pts[i][2]-cen[c][2];
        var d=dr*dr+dg*dg+db*db;
        if(d<bd){bd=d;best=c;}
      }
      sum[best][0]+=pts[i][0];sum[best][1]+=pts[i][1];sum[best][2]+=pts[i][2];cnt[best]++;
    }
    for(c=0;c<k;c++){ if(cnt[c]) cen[c]=[sum[c][0]/cnt[c],sum[c][1]/cnt[c],sum[c][2]/cnt[c]]; }
  }
  /* ترتيب من الغامق للفاتح عشان الطبقات تترسم فوق بعض صح */
  cen.sort(function(a,b){ return (a[0]*0.299+a[1]*0.587+a[2]*0.114)-(b[0]*0.299+b[1]*0.587+b[2]*0.114); });
  return cen;
}
function labelPixels(data,w,h,cen){
  var lab=new Int16Array(w*h),i,p=0,c;
  for(i=0;i<data.length;i+=4){
    var best=0,bd=1e18;
    for(c=0;c<cen.length;c++){
      var dr=data[i]-cen[c][0],dg=data[i+1]-cen[c][1],db=data[i+2]-cen[c][2];
      var d=dr*dr+dg*dg+db*db;
      if(d<bd){bd=d;best=c;}
    }
    lab[p++]=best;
  }
  return lab;
}
function hexOf(c){ function h(v){var s=Math.max(0,Math.min(255,Math.round(v))).toString(16);return s.length<2?'0'+s:s;} return '#'+h(c[0])+h(c[1])+h(c[2]); }
/* كل لون: نفصل بقعه المتصلة، ونرسم حدود كل بقعة (مع الفتحات الداخلية) */
function photoToPolys(data,w,h,opts){
  opts=opts||{};
  var k=opts.colors||4, eps=opts.eps||1.2, minArea=opts.minArea||8, maxPaths=opts.maxPaths||60, targetMM=opts.targetMM||100;
  var cen=quantize(data,w,h,k);
  if(!cen.length) return [];
  var lab=labelPixels(data,w,h,cen), out=[];
  var total=0;
  for(var c=0;c<cen.length && total<maxPaths;c++){
    var mask=new Uint8Array(w*h),i;
    for(i=0;i<w*h;i++) mask[i]=(lab[i]===c)?1:0;
    var seen=new Uint8Array(w*h), polys=[];
    for(i=0;i<w*h && total<maxPaths;i++){
      if(!mask[i]||seen[i])continue;
      /* بقعة متصلة (4 اتجاهات) */
      var comp=new Uint8Array(w*h), st=[i], n=0, x,y,p2;
      seen[i]=1;
      while(st.length){
        p2=st.pop(); comp[p2]=1; n++;
        x=p2%w; y=(p2-x)/w;
        if(x>0&&mask[p2-1]&&!seen[p2-1]){seen[p2-1]=1;st.push(p2-1);}
        if(x<w-1&&mask[p2+1]&&!seen[p2+1]){seen[p2+1]=1;st.push(p2+1);}
        if(y>0&&mask[p2-w]&&!seen[p2-w]){seen[p2-w]=1;st.push(p2-w);}
        if(y<h-1&&mask[p2+w]&&!seen[p2+w]){seen[p2+w]=1;st.push(p2+w);}
      }
      if(n<minArea)continue;
      /* حدود البقعة: الخارجي والداخلي (الفتحات) — الراسم بيلف على كل الحدود */
      var loops=imgTraceContours(comp,w,h,12);
      loops.forEach(function(lp){
        if(lp.length<4)return;
        polys.push(imgSimplify(lp,eps));
        total++;
      });
    }
    if(polys.length){
      var bb=[1e9,1e9,-1e9,-1e9];
      polys.forEach(function(pp){pp.forEach(function(q){if(q[0]<bb[0])bb[0]=q[0];if(q[1]<bb[1])bb[1]=q[1];if(q[0]>bb[2])bb[2]=q[0];if(q[1]>bb[3])bb[3]=q[1];});});
      var sc=targetMM/Math.max(1,Math.max(bb[2]-bb[0],bb[3]-bb[1]));
      var cx=(bb[0]+bb[2])/2, cy=(bb[1]+bb[3])/2;
      out.push({color:hexOf(cen[c]),polys:polys.map(function(pp){return pp.map(function(q){return [(q[0]-cx)*sc,-(q[1]-cy)*sc];});})});
    }
  }
  return out;
}
function imgSmooth(pts,passes){
  /* تنعيم خفيف بيشيل درج البكسلات قبل التبسيط — حواف أنضف */
  var cur=pts;
  for(var p=0;p<(passes||1);p++){
    if(cur.length<5)return cur;
    var out=[];
    for(var i=0;i<cur.length;i++){
      var a=cur[(i-1+cur.length)%cur.length],b=cur[i],c=cur[(i+1)%cur.length];
      out.push([(a[0]+2*b[0]+c[0])/4,(a[1]+2*b[1]+c[1])/4]);
    }
    cur=out;
  }
  return cur;
}
function imgArea(pts){
  var a=0;
  for(var i=0,j=pts.length-1;i<pts.length;j=i++)a+=(pts[j][0]*pts[i][1]-pts[i][0]*pts[j][1]);
  return Math.abs(a/2);
}
function imageToPolys(data,w,h,opts){
  opts=opts||{};
  var inv=(opts.invert===true);
  var thr;
  if(opts.threshold==null||opts.threshold==='auto'){
    var at=imgAutoThreshold(data,w,h);
    thr=at.thr; if(opts.invert!==true&&at.inv)inv=true;
    if(opts.invert===false)inv=false;
  }else{thr=opts.threshold;}
  var bin=imgThreshold(data,w,h,thr,inv);
  var bb=imgBBox(bin,w,h);
  var bw=Math.max(1,bb[2]-bb[0]), bh=Math.max(1,bb[3]-bb[1]);
  var maxLoops=opts.maxLoops||160;
  var loops=imgTraceContours(bin,w,h,maxLoops);
  /* شيل النقط الصغيرة (ضجيج) — أي مسار مساحته أقل من 0.4% من الصورة */
  var minArea=Math.max(6,(bw*bh)*(opts.minAreaPct==null?0.004:opts.minAreaPct));
  var eps=(opts.eps==null)?Math.max(0.8,Math.min(bw,bh)/140):opts.eps;
  var scale=(opts.targetMM||100)/Math.max(bw,bh);
  var cx=(bb[0]+bb[2])/2, cy=(bb[1]+bb[3])/2;
  var polys=[],kept=0;
  function addLoop(lp){
    var sm=imgSmooth(lp,opts.smooth==null?1:opts.smooth);
    var sp=imgSimplify(sm,eps);
    if(sp.length<3)return false;
    var mnx=1e9,mny=1e9,mxx=-1e9,mxy=-1e9;
    sp.forEach(function(p){if(p[0]<mnx)mnx=p[0];if(p[0]>mxx)mxx=p[0];if(p[1]<mny)mny=p[1];if(p[1]>mxy)mxy=p[1];});
    mnx=(mnx-cx)*scale;mxx=(mxx-cx)*scale;mny=-(mny-cy)*scale;mxy=-(mxy-cy)*scale;
    /* نفس المسار متكرر (فتحة اتقريت مرتين) بيلغي نفسه في التعبئة الزوجية-الفردية */
    for(var k5=0;k5<polys.length;k5++){
      var q=polys[k5],qnx=1e9,qny=1e9,qxx=-1e9,qxy=-1e9;
      q.forEach(function(pt){if(pt[0]<qnx)qnx=pt[0];if(pt[0]>qxx)qxx=pt[0];if(pt[1]<qny)qny=pt[1];if(pt[1]>qxy)qxy=pt[1];});
      var tol=Math.max(1.2,scale*4);
      if(Math.abs(qnx-mnx)<tol&&Math.abs(qxx-mxx)<tol&&Math.abs(qny-mny)<tol&&Math.abs(qxy-mxy)<tol)return false;
    }
    polys.push(sp.map(function(p){return [(p[0]-cx)*scale,-(p[1]-cy)*scale];}));
    return true;
  }
  loops.forEach(function(lp){
    if(imgArea(lp)<minArea)return;
    var lx0=1e9,lx1=-1e9,ly0=1e9,ly1=-1e9;
    for(var q5=0;q5<lp.length;q5++){var pp=lp[q5];if(pp[0]<lx0)lx0=pp[0];if(pp[0]>lx1)lx1=pp[0];if(pp[1]<ly0)ly0=pp[1];if(pp[1]>ly1)ly1=pp[1];}
    var lw=lx1-lx0,lh=ly1-ly0;
    if((lw>w*0.95&&lh<h*0.03)||(lh>h*0.95&&lw<w*0.03))return; /* شريط سينما/حدود الصورة */
    if(addLoop(lp))kept++;
  });
  /* الفتحات: المتتبع بيلاقيها كمسارات لوحدها؛ التمريرة دي احتياطية لو مالقاهاش */
  if(polys.length<2){
  var seen2=new Uint8Array(w*h),i2;
  for(i2=0;i2<w*h;i2++){
    if(bin[i2]||seen2[i2])continue;
    var stack=[i2],pixels=[],border=false;
    seen2[i2]=1;
    while(stack.length){
      var q=stack.pop();pixels.push(q);
      var qx=q%w,qy=(q-qx)/w;
      if(qx===0||qy===0||qx===w-1||qy===h-1)border=true;
      var nb=[q-1,q+1,q-w,q+w],qi;
      for(qi=0;qi<4;qi++){
        var r=nb[qi];
        if(r<0||r>=w*h)continue;
        var rx=r%w;
        if(qi===0&&rx===w-1)continue;
        if(qi===1&&rx===0)continue;
        if(!bin[r]&&!seen2[r]){seen2[r]=1;stack.push(r);}
      }
    }
    if(border||pixels.length<minArea)continue;
    var mask=new Uint8Array(w*h),pi;
    for(pi=0;pi<pixels.length;pi++)mask[pixels[pi]]=1;
    var hl=imgTraceContours(mask,w,h,1);
    if(hl.length&&hl[0].length>6){ if(addLoop(hl[0]))kept++; }
  }
  }
  return {polys:polys,bin:bin,bbox:bb,loops:loops.length,kept:kept,thr:thr,inverted:inv};
}
function dstEncode(dx,dy,flags){
  /* جدول DST القياسي — اللي كل برامج التطريز والماكينات بتقراه:
     dx: ±1 (b0.0/b0.1) · ±9 (b0.2/b0.3) · ±27 (b1.2/b1.3) · ±81 (b2.2/b2.3)
     dy: ±1 (b0.7/b0.6) · ±9 (b0.5/b0.4) · ±27 (b1.7/b1.6) · ±81 (b2.5/b2.4)
     الصيغة مفيهاش ±3، وأي حركة أكبر من ١٢١ بتتقسم على أكتر من سجل.
     الإحداثيات بتيجي هنا في مساحة DST (+Y لفوق) — مفيش أي قلب هنا. */
  if(flags==='color')return [[0,0,0xC3]];
  if(flags==='end')return [[0xFF,0xFF,0xF3]];
  var recs=[];
  do{
    var b0=0,b1=0,b2=0x03;
    if(flags==='jump')b2|=0x80;
    if(dx>40){b2|=0x04;dx-=81;} if(dx<-40){b2|=0x08;dx+=81;}
    if(dx>13){b1|=0x04;dx-=27;} if(dx<-13){b1|=0x08;dx+=27;}
    if(dx>4){b0|=0x04;dx-=9;} if(dx<-4){b0|=0x08;dx+=9;}
    if(dx>0){b0|=0x01;dx-=1;} if(dx<0){b0|=0x02;dx+=1;}
    if(dy>40){b2|=0x20;dy-=81;} if(dy<-40){b2|=0x10;dy+=81;}
    if(dy>13){b1|=0x80;dy-=27;} if(dy<-13){b1|=0x40;dy+=27;}
    if(dy>4){b0|=0x20;dy-=9;} if(dy<-4){b0|=0x10;dy+=9;}
    if(dy>0){b0|=0x80;dy-=1;} if(dy<0){b0|=0x40;dy+=1;}
    recs.push([b0,b1,b2]);
  }while(dx!==0||dy!==0);
  return recs;
}
function toDST(blocks,name){
  /* كل عنصر = بلوك مستقل. الترتيب: تجميع بالألوان لتقليل وقفات تغيير الخيط.
     بين كل بلوكين TRIM، وعند تغيير اللون STOP، والملف ينتهي بـEND. */
  /* ماكينات SWF عندها ١٥ إبرة بالكتير — أي لون زيادة بيتحول لأقرب لون من الـ١٥ */
  var MAXCOL=15;
  var uniq=[];blocks.forEach(function(bl){var k=(bl.color||'#000000').toLowerCase();if(uniq.indexOf(k)<0)uniq.push(k);});
  var map={};uniq.forEach(function(k,i){map[k]=(i<MAXCOL)?k:uniq[i%MAXCOL];});
  var groups={},order=[];
  blocks.forEach(function(bl){
    var k=map[(bl.color||'#000000').toLowerCase()]||'#000000';
    if(!groups[k]){groups[k]=[];order.push(k);}
    groups[k].push(bl);
  });
  var seq=[];
  /* ترتيب البلوكات جوّه كل لون: أقرب بداية للبلوك اللي قبله — أقل مشاوير إبرة
     وأقل قصّات، من غير أي تغيير في ترتيب الألوان نفسه (الماكينة بتغيّر الخيط
     مرة واحدة لكل لون زي ما هي). */
  function _bs(bl){var st=bl.stitches&&bl.stitches[0];return st?[st.x,st.y]:[0,0];}
  function _be(bl){var st=bl.stitches&&bl.stitches[bl.stitches.length-1];return st?[st.x,st.y]:[0,0];}
  var _cx=0,_cy=0;
  order.forEach(function(k){
    var rest=groups[k].slice();
    while(rest.length){
      var bi=0,bd=1e18,i,d2,s0;
      for(i=0;i<rest.length;i++){s0=_bs(rest[i]);d2=(s0[0]-_cx)*(s0[0]-_cx)+(s0[1]-_cy)*(s0[1]-_cy);if(d2<bd){bd=d2;bi=i;}}
      var pick=rest.splice(bi,1)[0];
      seq.push(pick);
      var e0=_be(pick);_cx=e0[0];_cy=e0[1];
    }
  });
  var total=0;
  seq.forEach(function(bl){total+=bl.stitches.length;});
  var b=[1e9,1e9,-1e9,-1e9],has=false;
  /* الملف القياسي +Y لفوق: بنكتب -y عشان الماكينة تقرا التصميم صح */
  seq.forEach(function(bl){bl.stitches.forEach(function(st){has=true;var x=st.x*10,y=-st.y*10;
    if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y;});});
  if(!has){b=[0,0,0,0];}
  /* توسيط التصميم على نقطة الصفر: هيدر DST بيقيس من مركز التصميم (+X/-X/+Y/-Y) */
  var ccx=Math.round((b[0]+b[2])/2), ccy=Math.round((b[1]+b[3])/2);
  var colorChanges=0;
  for(var q=1;q<seq.length;q++){if((seq[q].color||'').toLowerCase()!==(seq[q-1].color||'').toLowerCase())colorChanges++;}
  var hdr='LA:'+(name||'TATREEZ').slice(0,16).padEnd(16,' ')+'\r'
    +'ST:'+String(0).padStart(7,' ')+'\r'
    +'CO:'+String(colorChanges).padStart(3,' ')+'\r'
    +'+X:'+String(Math.abs(Math.round(b[2]-ccx))).padStart(5,' ')+'\r'
    +'-X:'+String(Math.abs(Math.round(b[0]-ccx))).padStart(5,' ')+'\r'
    +'+Y:'+String(Math.abs(Math.round(b[3]-ccy))).padStart(5,' ')+'\r'
    +'-Y:'+String(Math.abs(Math.round(b[1]-ccy))).padStart(5,' ')+'\r'
    +'AX:+'+String(0).padStart(5,' ')+'\r'+'AY:+'+String(0).padStart(5,' ')+'\r'
    +'MX:+'+String(0).padStart(5,' ')+'\r'+'MY:+'+String(0).padStart(5,' ')+'\r'
    +'PD:'+'******'+'\r';
  /* الغرز بتتولّد الأول في مصفوفة لوحدها، عشان ترويسة ST تتحسب من عدد السجلات
     الحقيقي (غرز + jumps + trims + تغييرات اللون) مش من تقدير. بعض برامج
     الماكينات بتقرا ST وتقارنها بعدد السجلات اللي بتقراها. */
  var body=[];
  var px=0,py=0,trims=0,lastJump=false;
  /* مفتاح قياس: TZ_NOBRIDGE=1 يوقف التوصيل التلقائي للمقارنة قبل/بعد */
  var BRANCH_OFF=(typeof window!=='undefined')&&!!window.TZ_NOBRIDGE;
  /* أول سجل قفزة صفرية من نقطة الصفر — ملفات SWF الشغالة كلها بتبدأ كده */
  rec(0,0,'jump');
  function rec(dx,dy,kind){var rr=dstEncode(dx,dy,kind);for(var ri=0;ri<rr.length;ri++)body.push(rr[ri][0],rr[ri][1],rr[ri][2]);}
  function trim(){
    /* TRIM بالطريقة القياسية: ٣ قفزات صغيرة (٢ مم / -٤ مم / ٢ مم) صافيها صفر.
       سجل قفزة فارغ (0,0) بعض الماكينات بتتجاهله أو ترفضه. */
    /* الصيغة مفيهاش ±3، فالقصّة بتتكتب ٤ قفزات صغيرة صافيها صفر */
    rec(1,1,'jump');rec(-1,-1,'jump');rec(1,1,'jump');rec(-1,-1,'jump');
    trims++;lastJump=true;
  }
  function moveTo(x,y,isJump){
    /* لازم الإحداثيات تتحوّل لعدد صحيح قبل حساب الفرق، وإلا التقريب بيتراكم
       على آلاف الغرز ويطلع التصميم مزحوم عن المركز */
    x=Math.round(x);y=Math.round(y);
    var dx=x-px,dy=y-py;
    if(dx===0&&dy===0){px=x;py=y;return;}
    while(dx!==0||dy!==0){
      var sx=Math.max(-118,Math.min(118,dx)),sy=Math.max(-118,Math.min(118,dy));
      rec(sx,sy,isJump?'jump':'stitch');
      dx-=sx;dy-=sy;
    }
    px=x;py=y;
  }
  var bridged=0;
  seq.forEach(function(bl,bi){
    var sts=bl.stitches;
    if(!sts.length)return;
    var f=sts[0];
    var prev=bi>0?seq[bi-1]:null;
    var sameCol=prev&&(bl.color||'').toLowerCase()===(prev.color||'').toLowerCase();
    var tx=f.x*10-ccx, ty=-f.y*10-ccy;
    var dd=Math.sqrt(Math.pow(tx-px,2)+Math.pow(ty-py,2));
    /* توصيل مباشر (auto-branching): نفس اللون والمسافة قصيرة والاتنين مش مقفولين بقص
       → نمشي بغرزة عادية بدل قص+قفزة+قص. ده بيقلل القصّات والخيط المهدور. */
    var bridge=!!prev&&sameCol&&!bl.noTrim&&!prev.noTrim&&dd<=45&&!BRANCH_OFF;
    if(bi>0&&!bridge){
      trim();
      if(!sameCol)rec(0,0,'color');
    }
    /* أول حركة من نقطة الصفر لازم تكون JUMP مش غرزة، وإلا الماكينة تخيط خط قطرى */
    moveTo(tx,ty,!bridge);lastJump=!bridge;
    if(bridge)bridged++;
    /* قصّة واحدة عند بداية البلوك كفاية — القص بعد الوصول كان بيعمل قصّتين لكل انتقال */

    for(var k=1;k<sts.length;k++){
      var st=sts[k];
      if(st.jump){
        /* جوه الحرف نفسه: قفزة بدون قص — القص بس بين الحروف (بداية كل بلوك) */
        moveTo(st.x*10-ccx,-st.y*10-ccy,true);lastJump=true;
      }else{
        moveTo(st.x*10-ccx,-st.y*10-ccy,false);lastJump=false;
      }
    }
  });
  rec(0,0,'end');
  var bytes=[];
  /* ST = عدد السجلات الفيزيائية كلها (زي ملفات SWF بالظبط): الحجم = 512 + 3*ST + 1 */
  var hdr2=hdr.replace(/ST: *(\d+)/,'ST:'+String(Math.round(body.length/3)).padStart(7,' '));
  for(var hi=0;hi<hdr2.length;hi++)bytes.push(hdr2.charCodeAt(hi)&0xFF);
  bytes.push(0x1A);
  while(bytes.length<512)bytes.push(0x20);
  for(var bi2=0;bi2<body.length;bi2++)bytes.push(body[bi2]);
  bytes.push(0x1A); /* DOS EOF بعد سجل النهاية — ملفات SWF كلها كده */
  var out=new Uint8Array(bytes);
  out.trims=trims;out.bridges=bridged;out.colorChanges=colorChanges;out.blockCount=seq.length;out.stitchCount=total;out.colors=Math.min(order.length,MAXCOL);
  return out;
}
function toEXP(blocks){
  var bytes=[],px=0,py=0;
  blocks.forEach(function(bl,bi){
    bl.stitches.forEach(function(s,si){
      var x=Math.round(s.x*10),y=Math.round(s.y*10),dx=x-px,dy=y-py;
      if(s.jump&&si===0){bytes.push(0x80,0x04,(dx&0xFF),((-dy)&0xFF));px=x;py=y;return;}
      while(Math.abs(dx)>127||Math.abs(dy)>127){
        var jx=Math.max(-127,Math.min(127,dx)),jy=Math.max(-127,Math.min(127,dy));
        bytes.push(0x80,0x04,(jx&0xFF),((-jy)&0xFF));px+=jx;py+=jy;dx=x-px;dy=y-py;
      }
      bytes.push((dx&0xFF),((-dy)&0xFF));px=x;py=y;
    });
    if(bi<blocks.length-1)bytes.push(0x80,0x01,0x00,0x00);
  });
  return new Uint8Array(bytes);
}
return {imgAutoThreshold:imgAutoThreshold,shapeText:shapeText,textPolys:textPolys,layoutText:layoutText,glyphList:glyphList,running:running,scanFill:scanFill,buildStitches:buildStitches,imgThreshold:imgThreshold,imgTraceContours:imgTraceContours,imgSimplify:imgSimplify,imageToPolys:imageToPolys,
        toDST:toDST,toEXP:toEXP,parsePath:parsePath,polyBounds:polyBounds,photoToPolys:photoToPolys,quantize:quantize};
})();
if(typeof module!=='undefined')module.exports=Emb;
