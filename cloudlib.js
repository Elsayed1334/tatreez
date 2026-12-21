/* طرّز — مكتبة سحابية على Firestore (نفس مشروع itqan-ifrs، بدون أي خدمة مدفوعة) + كاش محلي */
(function(){
  var FB={k:'AIzaSyCWFxI-jWaO6XjdHCC8AAb780wjeWThg8U',p:'itqan-ifrs'};
  var AK='tz_auth';
  function el(i){return document.getElementById(i);}
  function say(m){var w=el('warn');if(w)w.textContent=m;}
  function A(){try{return JSON.parse(localStorage.getItem(AK)||'null')}catch(e){return null}}
  function asave(a){try{a?localStorage.setItem(AK,JSON.stringify(a)):localStorage.removeItem(AK)}catch(e){}}
  function idt(path,body){return fetch('https://identitytoolkit.googleapis.com/v1/accounts:'+path+'?key='+FB.k,
    {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error((j.error&&j.error.message)||'AUTH');return j})})}
  function setAuth(j){
    var a={uid:j.localId||j.user_id,email:j.email||(A()&&A().email)||'',idToken:j.idToken||j.id_token,refreshToken:j.refreshToken||j.refresh_token,
           exp:Date.now()+(+((j.expiresIn||j.expires_in)||3600))*1000-60000};
    asave(a);return a;
  }
  function tok(){
    var a=A();if(!a)return Promise.resolve(null);
    if(Date.now()<a.exp)return Promise.resolve(a.idToken);
    return fetch('https://securetoken.googleapis.com/v1/token?key='+FB.k,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
      body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(a.refreshToken)})
      .then(function(r){return r.json()}).then(function(j){if(!j.id_token)throw new Error('REFRESH');return setAuth(j).idToken});
  }
  function docBase(uid){return 'https://firestore.googleapis.com/v1/projects/'+FB.p+'/databases/(default)/documents/users/'+uid+'/designs';}

  function hash(s){var h=5381;for(var i=0;i<s.length;i++){h=((h<<5)+h+s.charCodeAt(i))|0;}return 'd'+(h>>>0).toString(36)+'_'+s.length.toString(36);}

  /* رفع تصميم واحد أو المكتبة كلها — بتقدّم وأخطاء ظاهرة */
  function prog(i,n,msg){
    var bar=el('cloudBar'), box=el('cloudProg');
    if(box)box.textContent=msg;
    if(bar){bar.style.display='';bar.value=n?Math.round(i*100/n):0;}
  }
  async function put(designs,onProgress){
    var a=A();if(!a)throw new Error('NOAUTH');
    var t=await tok(),base=docBase(a.uid),ok=0,fail=0,errs={},big=[];
    var n=designs.length,i=0;
    for(var d of designs){
      i++;
      var data=JSON.stringify({name:d.name,hoop:d.hoop,objects:d.objects});
      var size=data.length+(d.thumb?d.thumb.length:0);
      if(size>950000){big.push((d.name||'تصميم')+' ('+Math.round(size/1024)+' كيلو)');fail++;errs['أكبر من حد Firestore ١ ميجا']=1;
        if(onProgress)onProgress(i,n);continue;}
      var docId=hash(data);
      var body={fields:{
        name:{stringValue:String(d.name||'تصميم')},
        ts:{integerValue:String(d.ts||Date.now())},
        data:{stringValue:data},
        thumb:{stringValue:String(d.thumb||'')},
        h:{stringValue:docId}
      }};
      try{
        var r=await fetch(base+'/'+docId,{method:'PATCH',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify(body)});
        if(r.ok){ok++;}
        else{
          fail++;
          var txt='';try{txt=await r.text();}catch(e){}
          var reason='HTTP '+r.status;
          if(r.status===403)reason='صلاحيات مرفوضة (403) — راجع Firestore rules';
          else if(r.status===401)reason='الجلسة انتهت (401) — سجّل دخول تاني';
          else if(r.status===400)reason='طلب مرفوض (400)';
          errs[reason]=1;
        }
      }catch(e){fail++;errs['شبكة: '+((e&&e.message)||e)]=1;}
      if(onProgress)onProgress(i,n);
      if(i%5===0)await new Promise(function(r){setTimeout(r,60);});
    }
    return {ok:ok,fail:fail,errs:Object.keys(errs),big:big};
  }
  /* بديل: Firebase Storage — ملف JSON لكل تصميم */
  var BUCKETS=['itqan-ifrs.appspot.com','itqan-ifrs.firebasestorage.app'];
  async function storagePut(designs,onProgress){
    var a=A();if(!a)throw new Error('NOAUTH');
    var t=await tok(), ok=0, fail=0, errs={}, usedBucket=null, n=designs.length, i=0;
    for(var b of BUCKETS){
      try{
        var probe=await fetch('https://firebasestorage.googleapis.com/v0/b/'+b+'/o?maxResults=1',{headers:{Authorization:'Bearer '+t}});
        if(probe.status!==404){usedBucket=b;break;}
      }catch(e){}
    }
    if(!usedBucket)return {ok:0,fail:n,errs:['Storage مش مفعّل في المشروع (404 على الـbucket)'],bucket:null};
    for(var d of designs){
      i++;
      var data=JSON.stringify(d);
      var name='designs/'+a.uid+'/'+hash(data)+'.json';
      try{
        var r=await fetch('https://firebasestorage.googleapis.com/v0/b/'+usedBucket+'/o?uploadType=media&name='+encodeURIComponent(name),
          {method:'POST',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:data});
        if(r.ok)ok++;
        else{fail++;errs['Storage HTTP '+r.status]=1;}
      }catch(e){fail++;errs['شبكة: '+((e&&e.message)||e)]=1;}
      if(onProgress)onProgress(i,n);
      if(i%5===0)await new Promise(function(r){setTimeout(r,60);});
    }
    return {ok:ok,fail:fail,errs:Object.keys(errs),bucket:usedBucket};
  }
  async function list(){
    var a=A();if(!a)return null;
    var t=await tok(),out=[],pageToken='';
    try{
      do{
        var u=docBase(a.uid)+'?pageSize=300'+(pageToken?('&pageToken='+encodeURIComponent(pageToken)):'');
        var r=await fetch(u,{headers:{Authorization:'Bearer '+t}});
        if(r.status===404)break;
        var j=await r.json();
        if(!r.ok)throw new Error((j.error&&j.error.message)||('HTTP '+r.status));
        (j.documents||[]).forEach(function(d){
          var f=d.fields||{};
          try{
            var o=JSON.parse((f.data&&f.data.stringValue)||'{}');
            out.push({id:(f.h&&f.h.stringValue)||d.name.split('/').pop(),name:o.name||(f.name&&f.name.stringValue),hoop:o.hoop,objects:o.objects,
                      thumb:(f.thumb&&f.thumb.stringValue)||'',ts:+(f.ts&&f.ts.integerValue||0)});
          }catch(e){}
        });
        pageToken=j.nextPageToken||'';
      }while(pageToken);
      return out;
    }catch(e){return {error:e.message||String(e)};}
  }

  /* دمج السحابي مع المحلي بدون تكرار (بالاسم + هاش المحتوى) */
  function merge(cloud){
    var cur=[];
    try{cur=JSON.parse(localStorage.getItem('tz_library_v1')||'[]')||[];}catch(e){cur=[];}
    var byHash={},byName={},add=0;
    cur.forEach(function(x){
      var h=hash(JSON.stringify({name:x.name,hoop:x.hoop,objects:x.objects}));
      byHash[h]=1;byName[x.name]=1;
    });
    (cloud||[]).forEach(function(c){
      if(!c||!c.objects)return;
      var h=hash(JSON.stringify({name:c.name,hoop:c.hoop,objects:c.objects}));
      if(byHash[h]||byName[c.name])return;
      c.id=c.id||('c'+Date.now()+Math.random().toString(36).slice(2,6));
      cur.push(c);byHash[h]=1;byName[c.name]=1;add++;
    });
    if(add){try{localStorage.setItem('tz_library_v1',JSON.stringify(cur));}catch(e){}}
    return {added:add,total:cur.length};
  }

  function status(){
    var a=A();
    var s=el('cloudStat');
    if(!s)return;
    s.innerHTML=a?('مسجّل: <b dir="ltr">'+String(a.email||'').replace(/[<>&]/g,'')+'</b> — المكتبة بتتزامن مع حسابك')
                :('محلي بس — سجّل دخول عشان المكتبة تتزامن على كل أجهزتك');
    if(el('cloudIn'))el('cloudIn').style.display=a?'none':'';
    if(el('cloudOut'))el('cloudOut').style.display=a?'':'none';
    if(el('cloudPush'))el('cloudPush').style.display=a?'':'none';
    if(el('cloudPull'))el('cloudPull').style.display=a?'':'none';
  }

  async function signIn(){
    var e=(el('cloudEmail')||{}).value||'', p=(el('cloudPass')||{}).value||'';
    if(!e||!p){say('اكتب الإيميل وكلمة السر');return;}
    try{
      var j=await idt('signInWithPassword',{email:e.trim(),password:p,returnSecureToken:true});
      setAuth(j);status();
      var c=await list();
      if(c&&c.error){say('دخلت، لكن قراءة المكتبة السحابية فشلت: '+c.error);}
      else{var m=merge(c);say('دخلت ✓ — نزلت '+m.added+' تصميم من السحابة (الإجمالي '+m.total+')');if(window.TZ&&TZ.refresh)TZ.refresh();if(window.libRender)window.libRender();location.reload();}
    }catch(err){say('تسجيل الدخول فشل: '+(err.message||err));}
  }
  function signOut(){asave(null);status();say('خرجت — المكتبة بقت محلية على الجهاز ده');}

  async function pushAll(){
    var cur=[];
    try{cur=(window.libGet?window.libGet():JSON.parse(localStorage.getItem('tz_library_v1')||'[]'))||[];}catch(e){}
    if(!cur.length){say('المكتبة فاضية');return;}
    if(!A()){say('محتاج تسجيل دخول الأول');return;}
    var n=cur.length;
    prog(0,n,'بدأ الرفع… 0 من '+n);
    say('بدأ الرفع…');
    var last=Date.now(),done=false;
    var tick=setInterval(function(){
      if(done)return;
      if(Date.now()-last>10000){
        var cur2=el('cloudProg');
        if(cur2&&/بيحاول/.test(cur2.textContent)===false)cur2.textContent='بيحاول… ('+cur2.textContent.replace(/^.*?(\d+ من)/,'$1')+')';
      }
    },3000);
    try{
      var r=await put(cur,function(i,nn){last=Date.now();prog(i,nn,'بترفع '+i+' من '+nn+'…');});
      done=true;clearInterval(tick);
      prog(n,n,'خلص الرفع');
      var msg='خلص: '+r.ok+' نجح، '+r.fail+' فشل (من '+n+')';
      if(r.fail)msg+=' — فشل '+r.fail+(r.errs.length?(' ('+r.errs.slice(0,2).join(' · ')+')'):'');
      if(r.big&&r.big.length)msg+=' · أكبر من الحد: '+r.big.slice(0,3).join('، ');
      /* لو Firestore رفض (403) جرّب Storage تلقائيًا */
      var denied=(r.errs||[]).some(function(x){return /403|صلاحيات/.test(x);});
      if(denied&&r.ok===0){
        prog(0,n,'Firestore مرفوض — بجرّب Firebase Storage…');
        var sres=await storagePut(cur,function(i2,n2){prog(i2,n2,'Storage: بترفع '+i2+' من '+n2+'…');});
        if(sres.ok>0){msg='اترفع '+sres.ok+' تصميم على Firebase Storage ('+sres.bucket+')';if(sres.fail)msg+=' — فشل '+sres.fail;}
        else{msg='فشل الرفع: Firestore رفض (403) وStorage: '+(sres.errs[0]||'فشل');}
      }
      say(msg);
      if(window.libToast)libToast(msg);
      if(window.libDiag)libDiag('رفع للسحابة: '+msg);
    }catch(e){
      done=true;clearInterval(tick);
      var m=(e&&e.message==='NOAUTH')?'محتاج تسجيل دخول':'';
      say('الرفع فشل: '+(m||((e&&e.message)||e)));
      prog(0,n,'الرفع وقف');
      if(window.libDiag)libDiag('رفع للسحابة: فشل',e);
    }
  }
  async function pullAll(){
    say('بنزّل من السحابة…');
    var c=await list();
    if(!c||c.error){say('التحميل فشل: '+((c&&c.error)||'مفيش اتصال'));return;}
    var m=merge(c);
    say('نزلت '+m.added+' تصميم جديد (الإجمالي '+m.total+')');
    if(window.libRender)window.libRender();
    setTimeout(function(){location.reload();},800);
  }

  window.TZCLOUD={put:put,storagePut:storagePut,list:list,merge:merge,pushAll:pushAll,pullAll:pullAll,hash:hash,_prog:prog,
    signedIn:function(){return !!A();},
    autoPull:async function(){ if(!A())return; var c=await list(); if(c&&!c.error){var m=merge(c); if(m.added&&window.libRender)window.libRender();} }
  };

  function wire(){
    if(el('cloudIn'))el('cloudIn').onclick=signIn;
    if(el('cloudOut'))el('cloudOut').onclick=signOut;
    if(el('cloudPush'))el('cloudPush').onclick=pushAll;
    if(el('cloudPull'))el('cloudPull').onclick=pullAll;
    status();
    setTimeout(function(){try{window.TZCLOUD.autoPull();}catch(e){}},2500);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wire);else wire();
})();
