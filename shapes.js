/* مكتبة أشكال طرّز — مسارات حقيقية في مربع 0..1 */
(function(){
function poly(n,f){var a=[];for(var i=0;i<n;i++){var t=i/n*Math.PI*2;a.push(f(t,i));}return a;}
function circle(cx,cy,r,n){return poly(n||48,function(t){return [cx+r*Math.cos(t),cy+r*Math.sin(t)];});}
function ellipse(cx,cy,rx,ry,n){return poly(n||48,function(t){return [cx+rx*Math.cos(t),cy+ry*Math.sin(t)];});}
function star(cx,cy,r1,r2,k){var a=[];for(var i=0;i<k*2;i++){var t=-Math.PI/2+i*Math.PI/k,r=i%2?r2:r1;a.push([cx+r*Math.cos(t),cy+r*Math.sin(t)]);}return a;}
function sparkle(cx,cy,r){var a=[];for(var i=0;i<8;i++){var t=-Math.PI/2+i*Math.PI/4,r2=i%2?r*0.16:r;a.push([cx+r2*Math.cos(t),cy+r2*Math.sin(t)]);}return a;}
function heart(cx,cy,s){var a=[];for(var i=0;i<72;i++){var t=i/72*Math.PI*2;
  a.push([cx+s*0.9*Math.pow(Math.sin(t),3), cy-s*(0.34*Math.cos(t)-0.13*Math.cos(2*t)-0.05*Math.cos(3*t)-0.02*Math.cos(4*t))]);}return a;}
function flower(cx,cy,petals,r1,r2){var a=[];var n=petals*12;
  for(var i=0;i<n;i++){var t=i/n*Math.PI*2;var rr=r2+(r1-r2)*Math.pow(Math.abs(Math.cos(petals*t/2)),0.7);a.push([cx+rr*Math.cos(t),cy+rr*Math.sin(t)]);}
  return a;}
function leaf(){var a=[],i;for(i=0;i<=24;i++){var t=i/24*Math.PI;a.push([0.5+0.45*Math.sin(t),0.5-0.45*Math.cos(t)]);}
  for(i=24;i>=0;i--){var t2=i/24*Math.PI;a.push([0.5-0.45*Math.sin(t2),0.5-0.45*Math.cos(t2)]);}return a;}
function crescent(){return [circle(0.5,0.5,0.46,64),circle(0.66,0.4,0.38,64)];}
function cloud(){var a=[],cs=[[0.3,0.58,0.2],[0.5,0.46,0.24],[0.7,0.58,0.19]];
  var pts=[];cs.forEach(function(c){for(var i=0;i<32;i++){var t=Math.PI+i/32*Math.PI;pts.push([c[0]+c[2]*Math.cos(t),c[1]+c[2]*Math.sin(t)]);}});
  var base=[[0.72,0.7],[0.3,0.7]];return [pts.concat(base)];}
function fish(){return [ellipse(0.52,0.5,0.3,0.2,48),[[0.22,0.5],[0.05,0.32],[0.07,0.68]]];}
function bear(){return [circle(0.5,0.55,0.3,56),circle(0.28,0.28,0.14,40),circle(0.72,0.28,0.14,40)];}
function cat(){return [circle(0.5,0.56,0.29,56),[[0.26,0.36],[0.2,0.1],[0.44,0.26]],[[0.74,0.36],[0.8,0.1],[0.56,0.26]]];}
function penguin(){return [ellipse(0.5,0.56,0.26,0.34,56),circle(0.5,0.24,0.18,48)];}
function butterfly(){return [ellipse(0.32,0.36,0.22,0.17,40),ellipse(0.68,0.36,0.22,0.17,40),ellipse(0.34,0.68,0.16,0.13,36),ellipse(0.66,0.68,0.16,0.13,36),ellipse(0.5,0.52,0.05,0.26,24)];}
function moonface(){return [crescent()[0],crescent()[1]];}
function sun(){var a=[circle(0.5,0.5,0.22,48)];for(var i=0;i<12;i++){var t=i/12*Math.PI*2,a1=t-0.09,a2=t+0.09;
  a.push([[0.5+0.28*Math.cos(a1),0.5+0.28*Math.sin(a1)],[0.5+0.48*Math.cos(t),0.5+0.48*Math.sin(t)],[0.5+0.28*Math.cos(a2),0.5+0.28*Math.sin(a2)]]);}
  return a;}
function tree(){return [[[0.5,0.04],[0.82,0.5],[0.66,0.5],[0.9,0.78],[0.1,0.78],[0.34,0.5],[0.18,0.5]],[[0.44,0.78],[0.56,0.78],[0.56,0.96],[0.44,0.96]]];}
function balloon(){return [ellipse(0.5,0.36,0.24,0.3,48),[[0.5,0.66],[0.46,0.74],[0.54,0.74]]];}
function cupcake(){return [[[0.22,0.5],[0.78,0.5],[0.68,0.94],[0.32,0.94]],[[0.22,0.5],[0.3,0.28],[0.42,0.36],[0.5,0.2],[0.58,0.36],[0.7,0.28],[0.78,0.5]]];}
function arrow(){return [[[0.05,0.42],[0.62,0.42],[0.62,0.24],[0.95,0.5],[0.62,0.76],[0.62,0.58],[0.05,0.58]]];}
function crown(){return [[[0.1,0.78],[0.1,0.3],[0.3,0.52],[0.5,0.22],[0.7,0.52],[0.9,0.3],[0.9,0.78]]];}
function diamond(){return [[[0.5,0.04],[0.96,0.5],[0.5,0.96],[0.04,0.5]]];}
function frameDiamond(){return [[[0.5,0.02],[0.98,0.5],[0.5,0.98],[0.02,0.5]],[[0.5,0.1],[0.9,0.5],[0.5,0.9],[0.1,0.5]]];}
function frameScallop(){var a=[],b=[],i;for(i=0;i<96;i++){var t=i/96*Math.PI*2;var r=0.48+0.03*Math.cos(12*t);a.push([0.5+r*Math.cos(t),0.5+r*Math.sin(t)]);}
  for(i=0;i<96;i++){var t2=i/96*Math.PI*2;var r2=0.40+0.03*Math.cos(12*t2);b.push([0.5+r2*Math.cos(t2),0.5+r2*Math.sin(t2)]);}return [a,b];}
function hexagon(){return [poly(6,function(t){return [0.5+0.46*Math.cos(t-Math.PI/2),0.5+0.46*Math.sin(t-Math.PI/2)];})];}
function note(){return [ellipse(0.32,0.78,0.16,0.12,36),[[0.44,0.78],[0.44,0.14],[0.72,0.24],[0.72,0.34],[0.52,0.27],[0.52,0.78]]];}
function bow(){return [[[0.5,0.5],[0.06,0.24],[0.1,0.76]],[[0.5,0.5],[0.94,0.24],[0.9,0.76]],ellipse(0.5,0.5,0.07,0.08,24)];}
function drop(){var a=[],i;for(i=0;i<=40;i++){var t=-Math.PI/2+i/40*Math.PI*2;var r=0.44*(1-Math.sin(t)*0.25);
  a.push([0.5+r*Math.sin(t)*0.85,0.52-r*Math.cos(t)*1.05]);}return [a];}

function laurel(){
  function leaf(cx,cy,len,wid,ang){
    var a=[],i,n=14;
    for(i=0;i<=n;i++){var u=i/n;var w=wid*Math.pow(Math.sin(Math.PI*u),0.65);
      a.push([-len/2+u*len,-w]);}
    for(i=n;i>=0;i--){var u2=i/n;var w2=wid*Math.pow(Math.sin(Math.PI*u2),0.65);
      a.push([-len/2+u2*len,w2]);}
    var ca=Math.cos(ang),sa=Math.sin(ang);
    return a.map(function(p){return [cx+p[0]*ca-p[1]*sa, cy+p[0]*sa+p[1]*ca];});
  }
  function stemArc(side){ // side -1 left, +1 right ; returns points from bottom to top
    var pts=[],i,n=40;
    for(i=0;i<=n;i++){var t=i/n;
      var ang=Math.PI*(0.5+0.46*t);
      var rx=0.40, ry=0.44;
      var x=0.5+side*rx*Math.cos(Math.PI/2-ang*0-0)-0; // placeholder
      pts.push([0,0]);
    }
    return pts;
  }
  var out=[];
  [-1,1].forEach(function(side){
    var pts=[],i,n=52;
    for(i=0;i<=n;i++){
      var t=i/n;
      var ang=-Math.PI/2+Math.PI*0.92*t;
      var x=0.5+side*0.45*Math.cos(ang);
      var y=0.5-0.45*Math.sin(ang);
      pts.push([x,y]);
    }
    var thick=0.011;
    var st=[];
    pts.forEach(function(p,i2){
      var q=pts[Math.min(pts.length-1,i2+1)],pr=pts[Math.max(0,i2-1)];
      var dx=q[0]-pr[0],dy=q[1]-pr[1],L=Math.sqrt(dx*dx+dy*dy)||1;
      var nx=-dy/L*thick,ny=dx/L*thick;
      st.push([p[0]+nx,p[1]+ny]);
    });
    for(var j=pts.length-1;j>=0;j--){
      var p2=pts[j],q2=pts[Math.min(pts.length-1,j+1)],pr2=pts[Math.max(0,j-1)];
      var dx2=q2[0]-pr2[0],dy2=q2[1]-pr2[1],L2=Math.sqrt(dx2*dx2+dy2*dy2)||1;
      var nx2=-dy2/L2*thick,ny2=dx2/L2*thick;
      st.push([p2[0]-nx2,p2[1]-ny2]);
    }
    out.push(st);
    var N=8;
    for(var k=0;k<N;k++){
      var u=(k+0.55)/N;
      var idx=Math.round(u*(pts.length-1));
      var p=pts[idx];
      var q3=pts[Math.min(pts.length-1,idx+1)],pr3=pts[Math.max(0,idx-1)];
      var tang=Math.atan2(q3[1]-pr3[1],q3[0]-pr3[0]);
      var sideSign=(k%2===0)?1:-1;
      var inward=side>0?Math.PI:0;
      var ang2=tang+sideSign*0.85;
      var len=0.19-0.05*u, wid=0.040-0.011*u;
      var cx=p[0]+Math.cos(ang2)*len*0.40, cy=p[1]+Math.sin(ang2)*len*0.40;
      out.push(leaf(cx,cy,len,wid,ang2));
    }
  });
  return out;
}
function car(){return [[[0.08,0.62],[0.2,0.62],[0.28,0.42],[0.66,0.42],[0.76,0.62],[0.92,0.62],[0.92,0.78],[0.08,0.78]],
 circle(0.28,0.8,0.09,24),circle(0.7,0.8,0.09,24)];}
function plane(){return [[[0.06,0.56],[0.44,0.44],[0.58,0.1],[0.68,0.12],[0.64,0.44],[0.9,0.46],[0.96,0.56],[0.62,0.6],[0.56,0.88],[0.46,0.88],[0.46,0.62],[0.12,0.66]]];}
function balloonBunch(){return [ellipse(0.5,0.3,0.2,0.24,40),ellipse(0.26,0.42,0.15,0.18,36),ellipse(0.74,0.42,0.15,0.18,36),
 [[0.5,0.54],[0.48,0.72],[0.52,0.72]],[[0.26,0.6],[0.3,0.76],[0.34,0.75]],[[0.74,0.6],[0.7,0.76],[0.66,0.75]]];}
function rose(){return [flower(0.5,0.5,5,0.46,0.26),flower(0.5,0.5,5,0.3,0.12),circle(0.5,0.5,0.07,20)];}

var G={
 bear:['دبدوب',bear], car:['عربية',car], plane:['طيارة',plane], balloonBunch:['بالونات',balloonBunch], rose:['وردة صغيرة',rose], laurel:['غار (إكليل)',laurel], cat:['قطة',cat], penguin:['بطريق',penguin], fish:['سمكة',fish], butterfly:['فراشة',butterfly],
 flower5:['وردة ٥ ورقات',function(){return [flower(0.5,0.5,5,0.46,0.22),circle(0.5,0.5,0.1,32)];}],
 flower8:['وردة ٨ ورقات',function(){return [flower(0.5,0.5,8,0.47,0.3),circle(0.5,0.5,0.12,32)];}],
 flower6:['وردة ٦ ورقات',function(){return [flower(0.5,0.5,6,0.45,0.24),circle(0.5,0.5,0.1,32)];}],
 leaf:['ورقة',leaf], tree:['شجرة',tree],
 heart:['قلب',function(){return [heart(0.5,0.46,0.5)];}],
 heartDouble:['قلبين',function(){return [heart(0.36,0.4,0.34),heart(0.66,0.58,0.3)];}],
 star5:['نجمة',function(){return [star(0.5,0.5,0.48,0.2,5)];}],
 star6:['نجمة ٦',function(){return [star(0.5,0.5,0.48,0.24,6)];}],
 sparkle:['لمعة',function(){return [sparkle(0.5,0.5,0.48)];}],
 moon:['هلال',crescent], sun:['شمس',sun], cloud:['سحابة',cloud],
 drop:['قطرة',drop], bow:['فيونكة',bow], balloon:['بالونة',balloon], cupcake:['كب كيك',cupcake],
 diamond:['معيّن',diamond], hexagon:['سداسي',hexagon], arrow:['سهم',arrow], crown:['تاج',crown], note:['نوتة',note],
 frameDiamond:['إطار معيّن',frameDiamond], frameScallop:['إطار مزخرف',frameScallop],
 frameCircle:['إطار دائري',function(){return [circle(0.5,0.5,0.48,72),circle(0.5,0.5,0.4,72)];}],
 frameOval:['إطار بيضاوي',function(){return [ellipse(0.5,0.5,0.48,0.36,72),ellipse(0.5,0.5,0.4,0.28,72)];}]
};
var CATS={
 'حيوانات':['bear','cat','penguin','fish','butterfly'],
 'مواصلات':['car','plane','balloonBunch'],
 'ورود وطبيعة':['rose','flower5','flower6','flower8','leaf','tree','drop','laurel'],
 'قلوب ونجوم':['heart','heartDouble','star5','star6','sparkle','moon','sun','cloud'],
 'إطارات':['frameDiamond','frameScallop','frameCircle','frameOval','diamond','hexagon'],
 'متنوع':['bow','balloon','cupcake','arrow','crown','note']
};
window.SHAPELIB={G:G,CATS:CATS};
})();
