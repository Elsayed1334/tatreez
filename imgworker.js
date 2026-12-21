/* طرّز — معالجة الصور في Web Worker عشان الصفحة ماتتعلقش */
importScripts('core.js');
self.onmessage=function(e){
  var d=e.data||{};
  if(d.ping){self.postMessage({id:d.id,pong:true});return;}
  try{
    self.postMessage({id:d.id,stage:'بحلّل الصورة…',pct:25});
    var res=Emb.imageToPolys(d.data,d.w,d.h,d.opts||{});
    self.postMessage({id:d.id,stage:'ببسّط الخط…',pct:55});
    var pts=0;(res.polys||[]).forEach(function(p){pts+=p.length;});
    self.postMessage({id:d.id,ok:true,polys:res.polys||[],loops:res.loops||0,pts:pts});
  }catch(err){
    self.postMessage({id:d.id,ok:false,error:(err&&err.message)||'فشل تحليل الصورة'});
  }
};
