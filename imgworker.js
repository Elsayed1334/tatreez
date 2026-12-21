/* طرّز — معالجة الصور في Web Worker عشان الصفحة ماتتعلقش */
importScripts('core.js');
self.onmessage=function(e){
  var d=e.data||{};
  try{
    var res=Emb.imageToPolys(d.data,d.w,d.h,d.opts||{});
    var pts=0;(res.polys||[]).forEach(function(p){pts+=p.length;});
    self.postMessage({id:d.id,ok:true,polys:res.polys||[],loops:res.loops||0,pts:pts});
  }catch(err){
    self.postMessage({id:d.id,ok:false,error:(err&&err.message)||'فشل تحليل الصورة'});
  }
};
