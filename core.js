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
  var toks=d.match(/[MLQCZmlqcz]|-?\d*\.?\d+/g)||[],i=0,cmd=null,polys=[],cur=null,x=0,y=0,sx=0,sy=0;
  function num(){return parseFloat(toks[i++]);}
  while(i<toks.length){
    var t=toks[i];
    if(/[MLQCZmlqcz]/.test(t)){cmd=t;i++;}
    if(cmd==='M'||cmd==='m'){var nx=num(),ny=num();if(cmd==='m'){nx+=x;ny+=y;}x=nx;y=ny;sx=x;sy=y;cur=[[x,y]];polys.push(cur);}
    else if(cmd==='L'||cmd==='l'){var lx=num(),ly=num();if(cmd==='l'){lx+=x;ly+=y;}x=lx;y=ly;cur.push([x,y]);}
    else if(cmd==='Q'||cmd==='q'){var qx=num(),qy=num(),ex=num(),ey=num();if(cmd==='q'){qx+=x;qy+=y;ex+=x;ey+=y;}
      for(var k=1;k<=6;k++){var t2=k/6,mt=1-t2;cur.push([mt*mt*x+2*mt*t2*qx+t2*t2*ex, mt*mt*y+2*mt*t2*qy+t2*t2*ey]);}x=ex;y=ey;}
    else if(cmd==='C'||cmd==='c'){var c1x=num(),c1y=num(),c2x=num(),c2y=num(),c3x=num(),c3y=num();if(cmd==='c'){c1x+=x;c1y+=y;c2x+=x;c2y+=y;c3x+=x;c3y+=y;}
      for(var k2=1;k2<=8;k2++){var t3=k2/8,m3=1-t3;cur.push([m3*m3*m3*x+3*m3*m3*t3*c1x+3*m3*t3*t3*c2x+t3*t3*t3*c3x, m3*m3*m3*y+3*m3*m3*t3*c1y+3*m3*t3*t3*c2y+t3*t3*t3*c3y]);}x=c3x;y=c3y;}
    else if(cmd==='Z'||cmd==='z'){if(cur&&cur.length){cur.push([sx,sy]);}cmd=null;}
    else {i++;}
    if(i>20000)break;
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
function textPolys(txt,sizeMM,gapMM){
  var shaped=shapeText(txt),scale=sizeMM/FONT.upem,polys=[],marks=[];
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
function scanFill(polys,spacing,angle,stitchLen,satinMax){
  var rad=angle*Math.PI/180,ca=Math.cos(-rad),sa=Math.sin(-rad);
  var rot=polys.map(function(p){return p.map(function(pt){return [pt[0]*ca-pt[1]*sa, pt[0]*sa+pt[1]*ca];});});
  var b=polyBounds(rot),out=[],flip=false;
  var y=b[1]+spacing/2;
  while(y<b[3]){
    var xs=[];
    rot.forEach(function(p){
      for(var i=1;i<p.length;i++){
        var y1=p[i-1][1],y2=p[i][1],x1=p[i-1][0],x2=p[i][0];
        if((y1<=y&&y2>y)||(y2<=y&&y1>y)){var t=(y-y1)/(y2-y1);xs.push(x1+t*(x2-x1));}
      }
    });
    xs.sort(function(a,b2){return a-b2;});
    for(var k=0;k+1<xs.length;k+=2){
      var x0=xs[k],x1v=xs[k+1],w=x1v-x0;
      if(w<=0.01)continue;
      var pts=[];
      if(satinMax&&w<=satinMax){
        var n=Math.max(2,Math.round(w/Math.max(0.15,spacing*0.35)));
        for(var q=0;q<=n;q++){var t2=q/n;pts.push([x0+w*t2,y]);}
      }else{
        var m=Math.max(1,Math.round(w/stitchLen));
        for(var q2=0;q2<=m;q2++){pts.push([x0+w*q2/m,y]);}
      }
      if(flip)pts.reverse();
      pts.forEach(function(pt,i2){
        var X=pt[0]*ca+pt[1]*sa, Y=-pt[0]*sa+pt[1]*ca;
        out.push({x:X,y:Y,jump:i2===0&&k===0});
      });
      flip=!flip;
    }
    y+=spacing;
  }
  return out;
}
function buildStitches(polys,mode,density,angle,stitchLen,colorCount){
  var one=(mode==='running')?running(polys,stitchLen):scanFill(polys,density,angle,stitchLen,mode==='satin'?6:0);
  return [{color:0,stitches:one}];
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
  var all=[],i;
  blocks.forEach(function(bl,bi){
    bl.stitches.forEach(function(s,si){all.push({x:s.x*10,y:s.y*10,jump:s.jump&&si===0,color:bi});});
    if(bi<blocks.length-1)all.push({x:blocks[bi+1].stitches[0].x*10,y:blocks[bi+1].stitches[0].y*10,colorChange:true});
  });
  var bytes=[],b=[1e9,1e9,-1e9,-1e9];
  all.forEach(function(s){if(s.x<b[0])b[0]=s.x;if(s.y<b[1])b[1]=s.y;if(s.x>b[2])b[2]=s.x;if(s.y>b[3])b[3]=s.y;});
  var hdr='LA:'+(name||'TATREEZ').slice(0,16).padEnd(16,' ')+'\r'
    +'ST:'+String(all.length).padStart(7,' ')+'\r'
    +'CO:'+String(Math.max(0,blocks.length-1)).padStart(3,' ')+'\r'
    +'+X:'+String(Math.abs(Math.round(b[2]))).padStart(5,' ')+'\r'
    +'-X:'+String(Math.abs(Math.round(b[0]))).padStart(5,' ')+'\r'
    +'+Y:'+String(Math.abs(Math.round(b[3]))).padStart(5,' ')+'\r'
    +'-Y:'+String(Math.abs(Math.round(b[1]))).padStart(5,' ')+'\r'
    +'AX:+'+String(0).padStart(5,' ')+'\r'+'AY:+'+String(0).padStart(5,' ')+'\r'
    +'MX:+'+String(0).padStart(5,' ')+'\r'+'MY:+'+String(0).padStart(5,' ')+'\r'
    +'PD:'+'******'+'\r';
  for(i=0;i<hdr.length;i++)bytes.push(hdr.charCodeAt(i)&0xFF);
  bytes.push(0x1A);
  while(bytes.length<512)bytes.push(0x20);
  var px=0,py=0;
  all.forEach(function(s){
    var dx=Math.round(s.x-px),dy=Math.round(s.y-py);
    px+=dx;py+=dy;
    var rec;
    if(s.colorChange)rec=dstEncode(0,0,'color');
    else rec=dstEncode(dx,dy,s.jump?'jump':'stitch');
    bytes.push(rec[0],rec[1],rec[2]);
  });
  var e=dstEncode(0,0,'end');bytes.push(e[0],e[1],e[2]);
  return new Uint8Array(bytes);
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
