(function(){
var cv=document.getElementById('cv'),ctx=cv.getContext('2d');
var S={shape:null,colors:1};
var COLORS=['#e53935','#1e88e5','#43a047'];
function el(i){return document.getElementById(i)}
function shapePolys(name){
  var P=[],i;
  function circle(cx,cy,r,n){var a=[];for(i=0;i<n;i++){var t=i/n*Math.PI*2;a.push([cx+r*Math.cos(t),cy+r*Math.sin(t)]);}return a;}
  if(name==='star'){var a=[];for(i=0;i<10;i++){var r=(i%2?0.22:0.5),t=-Math.PI/2+i*Math.PI/5;a.push([0.5+r*Math.cos(t),0.5+r*Math.sin(t)]);}P.push(a);}
  else if(name==='circle'){P.push(circle(0.5,0.5,0.5,64));}
  else if(name==='square'){P.push([[0.05,0.05],[0.95,0.05],[0.95,0.95],[0.05,0.95]]);}
  else if(name==='triangle'){P.push([[0.5,0.06],[0.95,0.94],[0.05,0.94]]);}
  else if(name==='heart'){var a2=[];for(i=0;i<80;i++){var t2=i/80*Math.PI*2;a2.push([0.5+0.42*Math.pow(Math.sin(t2),3),0.42-(0.32*Math.cos(t2)-0.12*Math.cos(2*t2)-0.05*Math.cos(3*t2)-0.02*Math.cos(4*t2))]);}P.push(a2);}
  else if(name==='flower'){var a3=[];for(i=0;i<120;i++){var t3=i/120*Math.PI*2,r3=0.5*(0.62+0.38*Math.cos(6*t3));a3.push([0.5+r3*Math.cos(t3),0.5+r3*Math.sin(t3)]);}P.push(a3);}
  else if(name==='crescent'){P.push(circle(0.5,0.5,0.46,64));P.push(circle(0.66,0.42,0.38,64));}
  else if(name==='hex'){var a4=[];for(i=0;i<6;i++){var t4=i/6*Math.PI*2;a4.push([0.5+0.45*Math.cos(t4),0.5+0.45*Math.sin(t4)]);}P.push(a4);}
  return P;
}
function fit(polys,wmm,hmm){
  var b=[1e9,1e9,-1e9,-1e9];
  polys.forEach(function(p){p.forEach(function(q){if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[0]>b[2])b[2]=q[0];if(q[1]>b[3])b[3]=q[1];});});
  var pw=Math.max(0.01,b[2]-b[0]),ph=Math.max(0.01,b[3]-b[1]);
  var s=Math.min(wmm/pw,hmm/ph);
  return polys.map(function(p){return p.map(function(q){return [(q[0]-b[0]-pw/2)*s,(q[1]-b[1]-ph/2)*s];});});
}
function current(){
  var wmm=+el('wmm').value,hmm=+el('hmm').value;
  wmm=Math.min(300,Math.max(10,wmm||80));hmm=Math.min(300,Math.max(10,hmm||40));
  var polys;
  if(S.shape){polys=shapePolys(S.shape).map(function(p){return p.map(function(q){return [q[0]*100,q[1]*100];});});}
  else{var t=(el('txt').value||'').trim();if(!t)return {polys:[],wmm:wmm,hmm:hmm};
    polys=Emb.textPolys(t,hmm,0.25);}
  return {polys:fit(polys,wmm,hmm),wmm:wmm,hmm:hmm};
}
function rebuild(){
  var c=current(),mode=el('mode').value,dens=+el('dens').value/100,ang=+el('ang').value,slen=+el('slen').value;
  el('dv').textContent=dens.toFixed(2);el('av').textContent=ang;el('sv').textContent=slen;
  if(!c.polys.length){ctx.clearRect(0,0,cv.width,cv.height);return null;}
  var n=+el('cols').value;
  var groups=[];for(var i=0;i<c.polys.length;i++)groups.push(c.polys[i]);
  var blocks=[];
  var per=Math.ceil(c.polys.length/n)||1;
  for(var k=0;k<n;k++){
    var sub=c.polys.slice(k*per,(k+1)*per);
    if(!sub.length)continue;
    blocks.push({color:k,stitches:Emb.buildStitches(sub,mode,dens,ang,slen,n)[0].stitches});
  }
  var total=blocks.reduce(function(a,b){return a+b.stitches.length;},0);
  el('stN').textContent=total.toLocaleString('en-US');
  el('stC').textContent=blocks.length;
  el('stT').textContent=Math.max(1,Math.round(total/700));
  el('stS').textContent=c.wmm+'×'+c.hmm;
  var warn='';
  if(total>20000)warn='⚠️ عدد الغرز كبير ('+total+') — الماكينة هتاخد وقت طويل.';
  if(total>60000)warn='⛔ عدد الغرز أكبر من الحد المسموح للنسخة الأولى — قلّل المقاس أو زوّد الكثافة.';
  el('warn').textContent=warn;
  draw(blocks,c);
  return {blocks:blocks,total:total,ok:total<=60000};
}
function draw(blocks,c){
  var pad=30,scale=Math.min((cv.width-pad*2)/(c.wmm||1),(cv.height-pad*2)/(c.hmm||1));
  var ox=cv.width/2,oy=cv.height/2;
  ctx.clearRect(0,0,cv.width,cv.height);
  ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);
  ctx.strokeStyle='#dfe6f2';ctx.lineWidth=1;
  for(var g=0;g<=c.wmm;g+=10){ctx.beginPath();ctx.moveTo(ox-c.wmm*scale/2+g*scale,oy-c.hmm*scale/2);ctx.lineTo(ox-c.wmm*scale/2+g*scale,oy+c.hmm*scale/2);ctx.stroke();}
  for(var g2=0;g2<=c.hmm;g2+=10){ctx.beginPath();ctx.moveTo(ox-c.wmm*scale/2,oy-c.hmm*scale/2+g2*scale);ctx.lineTo(ox+c.wmm*scale/2,oy-c.hmm*scale/2+g2*scale);ctx.stroke();}
  blocks.forEach(function(b){
    ctx.strokeStyle=COLORS[b.color%COLORS.length];ctx.lineWidth=1.1;
    ctx.beginPath();var up=false;
    b.stitches.forEach(function(s){
      var X=ox+s.x*scale,Y=oy+s.y*scale;
      if(s.jump||up){ctx.moveTo(X,Y);up=false;}else{ctx.lineTo(X,Y);}
    });
    ctx.stroke();
  });
}
function download(bytes,name,mime){
  var blob=new Blob([bytes],{type:mime||'application/octet-stream'});
  var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
  document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},1500);
}
var last=null;
function upd(){last=rebuild();}
['txt','wmm','hmm','mode','dens','ang','slen','cols'].forEach(function(id){
  el(id).addEventListener('input',upd);el(id).addEventListener('change',upd);
});
document.querySelectorAll('.sh').forEach(function(b){
  b.onclick=function(){
    document.querySelectorAll('.sh').forEach(function(x){x.classList.remove('active')});
    if(S.shape===b.dataset.s){S.shape=null;}else{S.shape=b.dataset.s;b.classList.add('active');}
    upd();
  };
});
el('dst').onclick=function(){if(!last||!last.ok)return alert('فيه مشكلة في التصميم');download(Emb.toDST(last.blocks,'TATREEZ'),'tatreez.dst','application/octet-stream');};
el('exp').onclick=function(){if(!last||!last.ok)return;download(Emb.toEXP(last.blocks),'tatreez.exp');};
el('png').onclick=function(){cv.toBlob(function(b){var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='tatreez.png';a.click();});};
// shapes list
var SH=[['star','نجمة'],['heart','قلب'],['circle','دايرة'],['square','مربع'],['triangle','مثلث'],['flower','وردة'],['crescent','هلال'],['hex','سداسي']];
SH.forEach(function(s){var b=document.createElement('button');b.className='sh';b.dataset.s=s[0];b.textContent=s[1];el('shapes').appendChild(b);
  b.onclick=function(){document.querySelectorAll('.sh').forEach(function(x){x.classList.remove('active')});if(S.shape===s[0]){S.shape=null;}else{S.shape=s[0];b.classList.add('active');}upd();};});
upd();
})();
