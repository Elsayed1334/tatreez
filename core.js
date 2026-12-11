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
      if(lk){out.push({key:'uniFEDF+uniFE8E',g:lk});j++;out.push({skip:true});continue;}
    }
    var form=pj&&nj?'medi':(pj?'fina':(nj?'init':'isol'));
    var g=FONT.g[('0000'+cp.toString(16).toUpperCase()).slice(-4)+'.'+form];
    if(!g){form='isol';g=FONT.g[('0000'+cp.toString(16).toUpperCase()).slice(-4)+'.isol'];}
    out.push({key:cp.toString(16),g:g});
  }
  return out;
}
/* ---- تحويل النص لمضلعات بالمليمتر ---- */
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
function textPolys(txt,sizeMM,gapMM){
  var shaped=fixBidi(shapeText(txt)),scale=sizeMM/FONT.upem,polys=[],marks=[];
  var total=0;
  shaped.forEach(function(s){
    if(s.space){total+=0.28*sizeMM;return;}
    if(s.skip)return;
    if(s.mark){marks.push(s);return;}
    if(s.latin!==undefined){var lg=FONT.lat[('0'+s.latin.toString(16).toUpperCase()).slice(-2)];if(lg){s.g=lg;s.scale=FONT.lupem;}else{s.g=null;}}
    if(!s.g){total+=0.3*sizeMM;return;}
    s.w=(s.g.a||0)*(s.scale?sizeMM/s.scale:scale);
    total+=s.w;
  });
  var x=total/2; // توسيط
  var lastX=null,lastY=null;
  shaped.forEach(function(s){
    if(s.space){x-=0.28*sizeMM;return;}
    if(s.skip)return;
    if(s.mark){
      var m=FONT.g[('0000'+s.mark.toString(16).toUpperCase()).slice(-4)+'.isol'];
      if(m&&lastX!==null){var above=(s.mark===0x64E||s.mark===0x64F||s.mark===0x650||s.mark===0x651||s.mark===0x652||s.mark===0x64B||s.mark===0x64D);
        push(m,lastX-((m.a||0)*scale)/2,lastY+(above?0.10*sizeMM:-0.02*sizeMM),scale);}
      return;
    }
    if(!s.g){x-=0.3*sizeMM;return;}
    var sc=s.scale?sizeMM/s.scale:scale;
    push(s.g,x-s.w,s.baseY===undefined?0:s.baseY,sc);
    lastX=x-s.w/2;lastY=0;
    x-=s.w+gapMM;
  });
  function push(g,ox,oy,sc){
    var ps=parsePath(g.d);
    ps.forEach(function(p){
      var out=p.map(function(pt){return [pt[0]*sc+ox,(pt[1]*sc+oy)*-1];});
      polys.push(out);
    });
  }
  return polys;
}
/* ---- توليد الغرز ---- */
function polyBounds(polys){var b=[1e9,1e9,-1e9,-1e9];polys.forEach(function(p){p.forEach(function(pt){if(pt[0]<b[0])b[0]=pt[0];if(pt[1]<b[1])b[1]=pt[1];if(pt[0]>b[2])b[2]=pt[0];if(pt[1]>b[3])b[3]=pt[1];});});return b;}
function running(polys,stitchLen){
  var out=[],jump=true;
  polys.forEach(function(p){
    if(p.length<2)return;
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
function pointInPoly(pt,poly){
  var x=pt[0],y=pt[1],inside=false;
  for(var i=0,j=poly.length-1;i<poly.length;j=i++){
    var xi=poly[i][0],yi=poly[i][1],xj=poly[j][0],yj=poly[j][1];
    if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))inside=!inside;
  }
  return inside;
}
function scanFill(polys,spacing,angle,stitchLen,satinMax){
  var rad=angle*Math.PI/180,ca=Math.cos(-rad),sa=Math.sin(-rad);
  var rot=polys.map(function(p){return p.map(function(pt){return [pt[0]*ca-pt[1]*sa, pt[0]*sa+pt[1]*ca];});});
  var b=polyBounds(rot),out=[];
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
  /* كل الصفوف الأول، بعدين تجميع الأجزاء المتصلة في مناطق ونطري كل منطقة لوحدها */
  var rows=[],y=b[1]+spacing/2;
  while(y<b[3]){
    var spans=[];
    rot.forEach(function(p,idx){
      if(holes[idx]||p.length<3)return;
      spans=spans.concat(spansAt(p,y));
    });
    rot.forEach(function(p,idx){
      if(!holes[idx]||p.length<3)return;
      spansAt(p,y).forEach(function(h){
        var ns=[];
        spans.forEach(function(sp){
          if(sp[1]<=h[0]||sp[0]>=h[1]){ns.push(sp);}
          else{if(sp[0]<h[0])ns.push([sp[0],h[0]]);if(sp[1]>h[1])ns.push([h[1],sp[1]]);}
        });
        spans=ns;
      });
    });
    spans.sort(function(a2,b2){return a2[0]-b2[0];});
    var keep=[];
    spans.forEach(function(sp){if(sp[1]-sp[0]>0.01)keep.push(sp);});
    if(keep.length)rows.push({y:y,spans:keep});
    y+=spacing;
  }
  if(!rows.length)return out;
  var all=[];
  rows.forEach(function(rw,ri){rw.spans.forEach(function(sp){all.push({x0:sp[0],x1:sp[1],y:rw.y,row:ri});});});
  var par=all.map(function(_,k){return k;});
  function find(a){while(par[a]!==a){par[a]=par[par[a]];a=par[a];}return a;}
  function uni(a,b2){a=find(a);b2=find(b2);if(a!==b2)par[b2]=a;}
  var byRow={};
  all.forEach(function(sp,k){(byRow[sp.row]=byRow[sp.row]||[]).push(k);});
  Object.keys(byRow).forEach(function(rk){
    var cur=byRow[rk],nxt=byRow[Number(rk)+1];
    if(!nxt)return;
    cur.forEach(function(a){nxt.forEach(function(b2){
      if(all[a].x0<all[b2].x1-0.01&&all[b2].x0<all[a].x1-0.01)uni(a,b2);
    });});
  });
  var groups={},gOrder=[];
  all.forEach(function(sp,k){var rt=find(k);if(!groups[rt]){groups[rt]=[];gOrder.push(rt);}groups[rt].push(sp);});
  gOrder.sort(function(a,b2){
    var A=groups[a][0],B=groups[b2][0];
    return (A.y-B.y)||(A.x0-B.x0);
  });
  gOrder.forEach(function(rt){
    var g=groups[rt],rowMap={},order=[];
    g.forEach(function(sp){(rowMap[sp.row]=rowMap[sp.row]||[]).push(sp);if(order.indexOf(sp.row)<0)order.push(sp.row);});
    order.sort(function(a,b2){return a-b2;});
    var dir=false;
    order.forEach(function(ri){
      var list=rowMap[ri].slice().sort(function(a,b2){return a.x0-b2.x0;});
      if(dir)list.reverse();
      list.forEach(function(sp){
        var x0=sp.x0,x1v=sp.x1,y2=sp.y,w=x1v-x0,pts=[];
        if(satinMax&&w<=satinMax){
          var n=Math.max(2,Math.round(w/Math.max(0.15,spacing*0.35)));
          for(var q=0;q<=n;q++){pts.push([x0+w*(q/n),y2]);}
        }else{
          var m=Math.max(1,Math.round(w/stitchLen));
          for(var q2=0;q2<=m;q2++){pts.push([x0+w*(q2/m),y2]);}
        }
        if(dir)pts.reverse();
        pts.forEach(function(pt){
          var X=pt[0]*ca+pt[1]*sa, Y=-pt[0]*sa+pt[1]*ca;
          out.push({x:X,y:Y,jump:false});
        });
      });
      dir=!dir;
    });
  });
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
    for(j=0;j<n;j++){if(hole[j]&&polys[j].length>2&&pointInPoly(polys[j][0],polys[i]))g.push(polys[j]);}
    groups.push(g);
  }
  if(!groups.length)groups=[polys];
  groups.sort(function(a,b){
    var ax=1e9,bx=1e9;
    a.forEach(function(p){p.forEach(function(q){if(q[0]<ax)ax=q[0];});});
    b.forEach(function(p){p.forEach(function(q){if(q[0]<bx)bx=q[0];});});
    return ax-bx;
  });
  return groups;
}
function buildStitches(polys,mode,density,angle,stitchLen,colorCount){
  var groups=groupContours(polys),all=[],last=null;
  groups.forEach(function(g){
    var st;
    if(mode==='running'){st=running(g,stitchLen);}
    else{
      st=running([g[0]],2.5);
      st=st.concat(scanFill(g,density,angle,stitchLen,mode==='satin'?6:0));
    }
    st.forEach(function(p){
      var jump=!last||Math.sqrt(Math.pow(p.x-last.x,2)+Math.pow(p.y-last.y,2))>6.0;
      all.push({x:p.x,y:p.y,jump:jump});
      last={x:p.x,y:p.y};
    });
  });
  return [{color:0,stitches:all}];
}
/* ---- تصدير DST ---- */
function dstEncode(dx,dy,flags){
  dy=-dy;
  var b0=0,b1=0,b2=0,bit=function(n){return 1<<n;};
  if(flags==='jump')b2+=bit(7);
  if(flags==='stitch'||flags==='jump'){
    b2+=bit(0)+bit(1);
    if(dx>40){b2+=bit(2);dx-=81;} if(dx<-40){b2+=bit(3);dx+=81;}
    if(dx>13){b1+=bit(2);dx-=27;} if(dx<-13){b1+=bit(3);dx+=27;}
    if(dx>4){b0+=bit(2);dx-=9;} if(dx<-4){b0+=bit(3);dx+=9;}
    if(dx>1){b1+=bit(0);dx-=3;} if(dx<-1){b1+=bit(1);dx+=3;}
    if(dx>0){b0+=bit(0);dx-=1;} if(dx<0){b0+=bit(1);dx+=1;}
    if(dy>40){b2+=bit(5);dy-=81;} if(dy<-40){b2+=bit(4);dy+=81;}
    if(dy>13){b1+=bit(5);dy-=27;} if(dy<-13){b1+=bit(4);dy+=27;}
    if(dy>4){b0+=bit(5);dy-=9;} if(dy<-4){b0+=bit(4);dy+=9;}
    if(dy>1){b1+=bit(7);dy-=3;} if(dy<-1){b1+=bit(6);dy+=3;}
    if(dy>0){b0+=bit(7);dy-=1;} if(dy<0){b0+=bit(6);dy+=1;}
  } else if(flags==='color'){b2=0xC3;}
  else if(flags==='end'){b2=0xF3;}
  return [b0,b1,b2];
}
function toDST(blocks,name){
  /* كل عنصر = بلوك مستقل. الترتيب: تجميع بالألوان لتقليل وقفات تغيير الخيط.
     بين كل بلوكين TRIM، وعند تغيير اللون STOP، والملف ينتهي بـEND. */
  var groups={},order=[];
  blocks.forEach(function(bl){
    var k=(bl.color||'#000000').toLowerCase();
    if(!groups[k]){groups[k]=[];order.push(k);}
    groups[k].push(bl);
  });
  var seq=[];
  order.forEach(function(k){groups[k].forEach(function(bl){seq.push(bl);});});
  var total=0;
  seq.forEach(function(bl){total+=bl.stitches.length;});
  var b=[1e9,1e9,-1e9,-1e9],has=false;
  seq.forEach(function(bl){bl.stitches.forEach(function(st){has=true;var x=st.x*10,y=st.y*10;
    if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y;});});
  if(!has){b=[0,0,0,0];}
  var colorChanges=0;
  for(var q=1;q<seq.length;q++){if((seq[q].color||'').toLowerCase()!==(seq[q-1].color||'').toLowerCase())colorChanges++;}
  var hdr='LA:'+(name||'TATREEZ').slice(0,16).padEnd(16,' ')+'\r'
    +'ST:'+String(total+colorChanges+seq.length).padStart(7,' ')+'\r'
    +'CO:'+String(colorChanges).padStart(3,' ')+'\r'
    +'+X:'+String(Math.abs(Math.round(b[2]))).padStart(5,' ')+'\r'
    +'-X:'+String(Math.abs(Math.round(b[0]))).padStart(5,' ')+'\r'
    +'+Y:'+String(Math.abs(Math.round(b[3]))).padStart(5,' ')+'\r'
    +'-Y:'+String(Math.abs(Math.round(b[1]))).padStart(5,' ')+'\r'
    +'AX:+'+String(0).padStart(5,' ')+'\r'+'AY:+'+String(0).padStart(5,' ')+'\r'
    +'MX:+'+String(0).padStart(5,' ')+'\r'+'MY:+'+String(0).padStart(5,' ')+'\r'
    +'PD:'+'******'+'\r';
  var bytes=[];
  for(var i=0;i<hdr.length;i++)bytes.push(hdr.charCodeAt(i)&0xFF);
  bytes.push(0x1A);
  while(bytes.length<512)bytes.push(0x20);
  var px=0,py=0,trims=0,lastJump=false;
  function rec(dx,dy,kind){var r=dstEncode(dx,dy,kind);bytes.push(r[0],r[1],r[2]);}
  function trim(){rec(0,0,'jump');trims++;lastJump=true;}
  function moveTo(x,y,isJump){
    var dx=Math.round(x-px),dy=Math.round(y-py);
    if(dx===0&&dy===0){px=x;py=y;return;}
    while(dx!==0||dy!==0){
      var sx=Math.max(-121,Math.min(121,dx)),sy=Math.max(-121,Math.min(121,dy));
      rec(sx,sy,isJump?'jump':'stitch');
      dx-=sx;dy-=sy;
    }
    px=x;py=y;
  }
  seq.forEach(function(bl,bi){
    if(bi>0){
      trim();
      if((bl.color||'').toLowerCase()!==(seq[bi-1].color||'').toLowerCase())rec(0,0,'color');
    }
    var sts=bl.stitches;
    if(!sts.length)return;
    var f=sts[0];
    if(bi>0||f.jump){moveTo(f.x*10,f.y*10,true);lastJump=true;}
    else{moveTo(f.x*10,f.y*10,false);lastJump=false;}
    for(var k=1;k<sts.length;k++){
      var st=sts[k];
      if(st.jump){
        if(!lastJump)trim();
        moveTo(st.x*10,st.y*10,true);lastJump=true;
      }else{
        moveTo(st.x*10,st.y*10,false);lastJump=false;
      }
    }
  });
  rec(0,0,'end');
  var out=new Uint8Array(bytes);
  out.trims=trims;out.colorChanges=colorChanges;out.blockCount=seq.length;out.stitchCount=total;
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
return {shapeText:shapeText,textPolys:textPolys,running:running,scanFill:scanFill,buildStitches:buildStitches,
        toDST:toDST,toEXP:toEXP,parsePath:parsePath,polyBounds:polyBounds};
})();
if(typeof module!=='undefined')module.exports=Emb;
