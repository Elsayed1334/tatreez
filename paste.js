/* طرّز — لصق صورة أو ملف DST/PES (زرار + Ctrl+V + سحب وإفلات) */
(function(){
  function el(i){return document.getElementById(i);}
  function say(m){var w=el('warn');if(w)w.textContent=m;}
  var PICK='<input id="pastePick" type="file" accept=".dst,.pes,.exp,.jef,.bin,image/png,image/jpeg,image/webp,image/gif,image/bmp,image/*" multiple hidden>';
  function picker(){
    var i=el('pastePick');
    if(!i){var d=document.createElement('div');d.innerHTML=PICK;document.body.appendChild(d.firstChild);i=el('pastePick');
      i.onchange=function(){var f=[].slice.call(this.files||[]);this.value='';f.forEach(route);};}
    return i;
  }
  function unsupported(name){say('الصيغة دي مش مدعومة'+(name?(' ('+name+')'):'')+'، استخدم DST أو PES أو صورة');}

  function route(file){
    if(!file)return;
    var nm=(file.name||'').toLowerCase(), tp=(file.type||'').toLowerCase();
    if(/\.(exp|jef)$/.test(nm)){
      say('ملفات EXP/JEF لسه مش بتتقري — حوّلها DST من برنامج الماكينة واستوردها هنا');
      return;
    }
    var maybeStitch=/\.(dst|pes|bin)$/.test(nm) || tp==='application/octet-stream';
    if(maybeStitch){
      var rd=new FileReader();
      rd.onload=function(){
        try{
          var X=window.TZEXTRA, T=window.TZ;
          if(!X||!T){say('الاستيراد لسه بيحمّل — جرّب تاني');return;}
          /* الملفات من غير امتداد أو بـ.bin: نقرا الترويسة ونقرر */
          var buf=rd.result, u8=new Uint8Array(buf.slice(0,512));
          var head=String.fromCharCode.apply(null,u8.slice(0,3));
          var isPes=/^#PES/i.test(String.fromCharCode.apply(null,u8.slice(0,4)));
          var isDst=head==='LA:'||/\.dst$/.test(nm);
          if(!isPes&&!isDst){
            var asText=String.fromCharCode.apply(null,u8.slice(0,20));
            if(!/^\d{3}\s/.test(asText)){unsupported(file.name);return;}
            isDst=true; /* ملف DST من غير ترويسة LA: — بنقراه كـDST */
          }
          var parsed=(/\.pes$/.test(nm)||isPes)?X.parsePES(buf):X.parseDST(buf);
          if(!parsed.stitches.length)throw new Error('مفيش غرز في الملف');
          var b=[1e9,1e9,-1e9,-1e9];
          parsed.stitches.forEach(function(p){if(p.x<b[0])b[0]=p.x;if(p.y<b[1])b[1]=p.y;if(p.x>b[2])b[2]=p.x;if(p.y>b[3])b[3]=p.y;});
          var w=Math.max(1,b[2]-b[0]), h=Math.max(1,b[3]-b[1]), hp=T.hoop();
          T.pushUndo();
          T.O.push({type:'import',raw:parsed.stitches,x:hp.w/2,y:hp.h/2,w:Math.round(w),h:Math.round(h),rot:0,color:T.PAL[8],stitch:'import',name:file.name});
          T.sel=T.O.length-1;T.refresh();
          say('استوردت «'+file.name+'» — '+parsed.stitches.length.toLocaleString('en-US')+' غرزة، '+parsed.jumps+' قفزة، المقاس '+Math.round(w)+'×'+Math.round(h)+' مم');
        }catch(e){say('مش قادر أقرا الملف: '+(e.message||e)+' — استخدم DST أو PES أو صورة');}
      };
      rd.readAsArrayBuffer(file);
      return;
    }
    if(/^image\//.test(tp) || /\.(png|jpe?g|webp|gif|bmp)$/.test(nm)){
      var T=window.TZ;
      if(!T||!T.importImageFile){say('الاستيراد لسه بيحمّل — جرّب تاني');return;}
      T.importImageFile(file);
      return;
    }
    unsupported(file.name);
  }
  window.TZPASTE={route:route,pick:function(){picker().click();}};

  /* زرار اللصق في شريط الأدوات */
  function wire(){
    var b=el('pasteBtn');
    if(!b||b._w)return; b._w=1;
    b.onclick=async function(){
      b.classList.add('active');
      setTimeout(function(){b.classList.remove('active');},400);
      /* موبايل/لمس أو متصفح من غير قراءة كليبورد: نفتح اختيار الملف على طول */
      var touch=('ontouchstart' in window)||navigator.maxTouchPoints>0||window.innerWidth<=820;
      if(touch||!navigator.clipboard||!navigator.clipboard.read){picker().click();return;}
      try{
        if(!navigator.clipboard||!navigator.clipboard.read)throw new Error('nod');
        var items=await navigator.clipboard.read();
        var done=0;
        for(var it of items){
          for(var ty of it.types){
            if(/^image\//.test(ty)){
              var blob=await it.getType(ty);
              route(new File([blob],'clipboard.'+(ty.split('/')[1]||'png'),{type:ty}));
              done++;break;
            }
          }
          if(!done && it.types.indexOf('application/octet-stream')>=0){}
        }
        if(!done){
          say('مفيش صورة في الكليبورد — لو عندك ملف DST/PES ابعته بالسحب أو من «فتح ملف»');
        }
      }catch(e){
        picker().click();
      }
    };
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wire);else wire();
  setTimeout(wire,800);setTimeout(wire,2500);

  /* لصق من الكيبورد على مستوى الصفحة */
  document.addEventListener('paste',function(e){
    var cd=e.clipboardData; if(!cd)return;
    var files=[].slice.call(cd.files||[]);
    if(!files.length){
      for(var i=0;i<cd.items.length;i++){var it=cd.items[i];
        if(it.kind==='file'){var f=it.getAsFile();if(f)files.push(f);}}
    }
    if(files.length){e.preventDefault();files.forEach(route);}
  });

  /* سحب وإفلات */
  var ov=null;
  function overlay(){
    if(ov)return ov;
    ov=document.createElement('div');ov.id='dropOv';
    ov.innerHTML='<div>افلت الصورة أو ملف DST/PES هنا</div>';
    document.body.appendChild(ov);return ov;
  }
  var dragDepth=0;
  document.addEventListener('dragenter',function(e){
    if(!e.dataTransfer||[].indexOf.call(e.dataTransfer.types||[],'Files')<0)return;
    dragDepth++;overlay().classList.add('on');
  });
  document.addEventListener('dragover',function(e){if(e.dataTransfer&&[].indexOf.call(e.dataTransfer.types||[],'Files')>=0)e.preventDefault();});
  document.addEventListener('dragleave',function(e){dragDepth=Math.max(0,dragDepth-1);if(!dragDepth&&ov)ov.classList.remove('on');});
  document.addEventListener('drop',function(e){
    if(!e.dataTransfer)return;
    var f=[].slice.call(e.dataTransfer.files||[]);
    if(!f.length)return;
    e.preventDefault();dragDepth=0;if(ov)ov.classList.remove('on');
    f.forEach(route);
  });
})();
