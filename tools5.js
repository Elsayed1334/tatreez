/* طرّز — استيراد صيغ ملفات التطريز (tools5.js v1): JEF · EXP · VP3
   المصدر الفني: صيغ pyembroidery المفتوحة (MIT) + مواصفات edutechwiki — والاختبار بملفات حقيقية مكتوبة بـpyembroidery. */
(function(){
  'use strict';
  function el(i){return document.getElementById(i);}
  function T(){return window.TZ||null;}
  function toast(m){try{window.TZ&&window.TZ.toast(m);}catch(e){}}
  function int(n){return Math.round(n||0).toLocaleString('en-US');}
  function s8(b){return b>127?b-256:b;}
  function s16(b0,b1){var v=((b0&0xFF)<<8)|(b1&0xFF);return v>0x7FFF?v-0x10000:v;}
  function s32(v){return v>0x7FFFFFFF?v-0x100000000:v;}
  var JEF_THREADS=['#000000','#000000','#ffffff','#ffff17','#ff6600','#2f5933','#237336','#65c2c8','#ab5a96','#f669a0','#ff0000','#b1704e','#0b2f84','#e4c35d','#481a05','#ac9cc7','#fcf294','#f999b7','#fab381','#c9a480','#970533','#a0b8cc','#7fc21c','#e5e5e5','#889b9b','#98d6bd','#b2e1e3','#368ba0','#4f83ab','#386a91','#071650','#f999a2','#f9676b','#e3311f','#e2a188','#b59474','#e4cf99','#ffcb00','#e1add4','#c3007e','#80004b','#540571','#b10525','#cae0c0','#899856','#5c941a','#003114','#5dae94','#4cbf8f','#007772','#595b61','#fffff2','#b15818','#cb8a07','#986c80','#98692d','#4d3419','#4c330b','#33200a','#523a97','#0d217e','#1e77ac','#b2dd53','#f33689','#de649e','#984161','#4c5612','#4c881f','#e4de79','#cb8a1a','#cba21c','#ff9805','#fcb257','#ffe505','#f0331f','#1a842d','#386cae','#e3c4b4','#e3ac81'];
  function jefColor(idx){
    if(idx==null)return '#111111';
    var c=JEF_THREADS[Math.abs(idx)%JEF_THREADS.length];
    return c||'#111111';
  }
  function clean(blocks){
    return blocks.filter(function(b){return b&&b.length;});
  }
  /* ---------- JEF (Janome) ---------- */
  function parseJEF(u8){
    var dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
    var off=dv.getInt32(0,true);
    if(off<4||off>=u8.length) throw new Error('ترويسة JEF مش مفهومة');
    var nColors=dv.getInt32(24,true)||0;
    if(nColors<0||nColors>200) nColors=0;
    var p=116,threads=[];
    for(var i=0;i<nColors&&p+4<=u8.length;i++){threads.push(jefColor(dv.getInt32(p,true)));p+=4;}
    var x=0,y=0,blocks=[[]],jumps=0,i2=off;
    while(i2+1<u8.length){
      var b0=u8[i2],b1=u8[i2+1];
      if(b0!==0x80){x+=s8(b0);y-=s8(b1);blocks[blocks.length-1].push({x:x/10,y:y/10});i2+=2;continue;}
      var ctrl=b1,b2=u8[i2+2],b3=u8[i2+3];
      if(ctrl===0x02){x+=s8(b2);y-=s8(b3);blocks[blocks.length-1].push({x:x/10,y:y/10,jump:true});jumps++;i2+=4;continue;}
      if(ctrl===0x01){blocks.push([]);i2+=4;continue;}
      if(ctrl===0x10)break;
      i2+=4;
    }
    blocks=clean(blocks);
    return {blocks:blocks,threads:threads,jumps:jumps,format:'JEF'};
  }
  /* ---------- EXP (Melco) ---------- */
  function parseEXP(u8){
    var x=0,y=0,blocks=[[]],jumps=0,i=0;
    while(i+1<u8.length){
      var b0=u8[i],b1=u8[i+1];
      if(b0!==0x80){x+=s8(b0);y-=s8(b1);blocks[blocks.length-1].push({x:x/10,y:y/10});i+=2;continue;}
      var ctrl=b1,b2=u8[i+2],b3=u8[i+3];
      if(ctrl===0x80){jumps++;i+=4;continue;}
      if(ctrl===0x02){x+=s8(b2);y-=s8(b3);blocks[blocks.length-1].push({x:x/10,y:y/10});i+=4;continue;}
      if(ctrl===0x04){x+=s8(b2);y-=s8(b3);blocks[blocks.length-1].push({x:x/10,y:y/10,jump:true});jumps++;i+=4;continue;}
      if(ctrl===0x01){blocks.push([]);if(s8(b2)||s8(b3)){x+=s8(b2);y-=s8(b3);}i+=4;continue;}
      break;
    }
    blocks=clean(blocks);
    return {blocks:blocks,threads:[],jumps:jumps,format:'EXP'};
  }
  /* ---------- VP3 (Pfaff) ---------- */
  function parseVP3(u8){
    var dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
    var p=6;
    function skipS16(){var n=dv.getUint16(p,false);p+=2+n;}
    function readS8(){var n=dv.getUint16(p,false);var v='';for(var k=0;k<n;k++)v+=String.fromCharCode(dv.getUint8(p+2+k));p+=2+n;return v;}
    try{skipS16();p+=7;skipS16();p+=32;}catch(e){throw new Error('ترويسة VP3 مش مفهومة');}
    var cx=s32(dv.getInt32(p,false))/100;p+=4;
    var cy=-s32(dv.getInt32(p,false))/100;p+=4;
    p+=27;skipS16();p+=24;skipS16();
    var nColors=dv.getUint16(p,false);p+=2;
    var blocks=[],threads=[],x=0,y=0,jumps=0;
    for(var c=0;c<nColors;c++){
      p+=3;
      var dist=dv.getUint32(p,false);p+=4;
      var blockEnd=p+dist;
      if(blockEnd>u8.length||blockEnd<=p)break;
      var sx=s32(dv.getInt32(p,false))/100;p+=4;
      var sy=-s32(dv.getInt32(p,false))/100;p+=4;
      x=(sx+cx)*10;y=(sy+cy)*10;   /* الوحدات الداخلية 0.1 مم */
      var ncol=dv.getUint8(p),trans=dv.getUint8(p+1);p+=2;
      var color='#111111';
      for(var m=0;m<ncol;m++){
        color='#'+[dv.getUint8(p),dv.getUint8(p+1),dv.getUint8(p+2)].map(function(v){return ('0'+v.toString(16)).slice(-2);}).join('');
        p+=3;
        var parts=dv.getUint8(p);p+=1;
        var clen=dv.getUint16(p,false);p+=2+clen;
      }
      var ttype=dv.getUint8(p);p+=1;
      var weight=dv.getUint8(p);p+=1;
      try{readS8();readS8();readS8();}catch(e){}
      p+=15;
      p+=3;
      var cur=[{x:x/10,y:y/10,jump:true}];
      while(p+1<blockEnd){
        var b0=dv.getUint8(p),b1=dv.getUint8(p+1);
        if(b0!==0x80){x+=s8(b0);y+=s8(b1);cur.push({x:x/10,y:y/10});p+=2;continue;}
        if(b1===0x01){
          var lx=s16(dv.getUint8(p+2),dv.getUint8(p+3));
          var ly=s16(dv.getUint8(p+4),dv.getUint8(p+5));
          x+=lx;y+=ly;cur.push({x:x/10,y:y/10});
          p+=8; /* 80 01 + 4 بايت + 80 02 */
          continue;
        }
        if(b1===0x02){p+=2;continue;}
        if(b1===0x03){p+=2;break;}
        p+=2;
      }
      blocks.push(cur);threads.push(color);
      p=blockEnd;
    }
    blocks=clean(blocks);
    return {blocks:blocks,threads:threads,jumps:jumps,format:'VP3'};
  }
  /* ---------- كشف الصيغة + تحويل لشكل الاستيراد ---------- */
  function detect(u8,name){
    var n=(name||'').toLowerCase();
    if(u8.length>6&&String.fromCharCode(u8[0],u8[1],u8[2],u8[3],u8[4])==='%vsm%')return 'vp3';
    if(u8.length>4){
      var dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
      var off=dv.getInt32(0,true);
      if(u8[4]===0x14&&u8[5]===0&&u8[6]===0&&u8[7]===0&&off>=116&&off<u8.length)return 'jef';
    }
    if(n.indexOf('.jef')>=0)return 'jef';
    if(n.indexOf('.exp')>=0)return 'exp';
    if(n.indexOf('.vp3')>=0)return 'vp3';
    return 'exp';
  }
  function toStitches(parsed){
    var out=[],colors=[];
    parsed.blocks.forEach(function(b,i){
      colors.push((parsed.threads&&parsed.threads[i])||null);
      b.forEach(function(pt,j){out.push({x:pt.x,y:pt.y,jump:!!(pt.jump&&j===0)});});
      out.push({x:b[b.length-1].x,y:b[b.length-1].y,jump:true});
    });
    return {stitches:out,colors:colors};
  }
  function parseFile(u8,name){
    var fmt=detect(u8,name);
    var parsed=fmt==='jef'?parseJEF(u8):fmt==='vp3'?parseVP3(u8):parseEXP(u8);
    if(!parsed.blocks.length)throw new Error('مفيش غرز في الملف ('+parsed.format+')');
    var r=toStitches(parsed);
    var b=[1e9,1e9,-1e9,-1e9];
    r.stitches.forEach(function(p){if(p.x<b[0])b[0]=p.x;if(p.y<b[1])b[1]=p.y;if(p.x>b[2])b[2]=p.x;if(p.y>b[3])b[3]=p.y;});
    return {format:parsed.format,stitches:r.stitches,colors:r.colors,jumps:parsed.jumps,
      w:Math.max(1,b[2]-b[0]),h:Math.max(1,b[3]-b[1]),bbox:b};
  }

  /* ================= الواجهة ================= */
  function css(){
    if(el('tzT5Css'))return;
    var st=document.createElement('style');st.id='tzT5Css';
    st.textContent=[
      '#tzT5{position:fixed;inset:0;z-index:89;background:rgba(6,10,18,.78);display:none;align-items:flex-end;justify-content:center}',
      '#tzT5.on{display:flex}',
      '#tzT5Card{background:#0f1a30;color:#eef3ef;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 14px 130px;font:14px/1.6 system-ui,"Segoe UI",Tahoma;direction:rtl}',
      '#tzT5Card h3{margin:2px 0 8px;font-size:16px;color:#e3c766}',
      '#tzT5Card .hint{font-size:12.5px;color:#b9c4cf;margin:4px 0 10px}',
      '#tzT5Card label{display:block;margin:9px 0 3px;font-size:12.5px;color:#b9c4cf}',
      '#tzT5Card input{width:100%;box-sizing:border-box;background:#16233c;color:#eef3ef;border:1px solid #2a3a58;border-radius:10px;padding:9px 10px;font:inherit}',
      '#tzT5Card .row{display:flex;gap:8px}#tzT5Card .row>*{flex:1}',
      '#tzT5Card .btn{background:#175c54;color:#fff;border:0;border-radius:11px;padding:11px 13px;font:800 13px/1 inherit;cursor:pointer;margin-top:10px}',
      '#tzT5Card .btn.gold{background:#c9a227;color:#101820}',
      '#tzT5Card .btn.wide{width:100%}',
      '#tzT5Card .out{background:#16233c;border:1px solid #26375a;border-radius:12px;padding:10px;margin-top:10px;font-size:13px}',
      '#tzT5Card .out b{color:#e3c766}',
      '#tzT5Card .ok{color:#7ee2b8}#tzT5Card .bad{color:#ffb4a2}',
      '#tzT5Close{float:left;background:#22314e;color:#dbe4ee;border:0;border-radius:10px;padding:8px 11px;font:800 13px/1 inherit;cursor:pointer}'
    ].join('');
    document.head.appendChild(st);
  }
  function open(){
    var t=T(); if(!t){toast('التطبيق لسه بيحمّل — جرّب بعد ثانية');return;}
    css();
    var w=el('tzT5');
    if(!w){w=document.createElement('div');w.id='tzT5';document.body.appendChild(w);
      w.addEventListener('click',function(e){if(e.target===w)w.classList.remove('on');});}
    w.innerHTML='<div id="tzT5Card"><button id="tzT5Close" type="button">إغلاق</button><h3>استيراد ملف عميل — أي صيغة</h3><div id="tzT5Body"></div></div>';
    w.classList.add('on');
    el('tzT5Close').onclick=function(){w.classList.remove('on');};
    var b=el('tzT5Body');
    b.innerHTML='<div class="hint">يفتح ملف العميل زي ما هو: DST · PES · JEF · EXP · VP3 — والصيغة بتتعرف من الملف نفسه مش من امتداده. بعدها تكبّره أو تصغّره أو تلفّه، والتصدير بيعيد حساب الغرز.</div>'+
      '<label>الملف</label><input id="i5File" type="file" accept=".dst,.pes,.jef,.exp,.vp3,.jef+,application/octet-stream">'+
      '<div class="out" id="i5Info">اختار ملف الأول.</div>'+
      '<div class="row"><div><label>العرض (مم)</label><input id="i5W" type="number" min="1" step="1" value="100" inputmode="numeric"></div>'+
      '<div><label>الطول (مم)</label><input id="i5H" type="number" min="1" step="1" value="100" inputmode="numeric"></div></div>'+
      '<label style="display:flex;gap:8px;align-items:center;margin-top:10px"><input id="i5Lock" type="checkbox" checked style="width:auto"> حافظ على النسبة</label>'+
      '<button class="btn gold wide" id="i5Go" type="button">حط الملف على التصميم</button>'+
      '<div id="i5Out"></div>';
    var parsed=null;
    el('i5File').onchange=function(ev){
      var f=ev.target.files&&ev.target.files[0]; if(!f)return;
      var rd=new FileReader();
      rd.onload=function(){
        try{
          var u8=new Uint8Array(rd.result), name=f.name;
          var low=name.toLowerCase();
          if(/\.(dst|pes)$/.test(low)){
            var ex=window.TZEXTRA;
            if(!ex){throw new Error('قارئ DST/PES مش محمّل — حدّث الصفحة');}
            var r=/\.pes$/.test(low)?ex.parsePES(rd.result):ex.parseDST(rd.result);
            parsed={format:low.indexOf('.pes')>0?'PES':'DST',stitches:r.stitches,jumps:r.jumps||0,w:0,h:0};
            var bb=[1e9,1e9,-1e9,-1e9];
            r.stitches.forEach(function(p){if(p.x<bb[0])bb[0]=p.x;if(p.y<bb[1])bb[1]=p.y;if(p.x>bb[2])bb[2]=p.x;if(p.y>bb[3])bb[3]=p.y;});
            parsed.w=Math.max(1,bb[2]-bb[0]);parsed.h=Math.max(1,bb[3]-bb[1]);
          }else{
            parsed=parseFile(u8,name);
          }
          parsed.name=name;
          el('i5W').value=Math.round(parsed.w); el('i5H').value=Math.round(parsed.h);
          el('i5Info').innerHTML='<div><b>'+parsed.format+'</b> · '+int(parsed.stitches.length)+' غرزة · '+int(parsed.jumps||0)+' قفزة'+
            (parsed.colors&&parsed.colors.length?(' · '+parsed.colors.length+' لون'):'')+'</div>'+
            '<div>المقاس: '+Math.round(parsed.w)+'×'+Math.round(parsed.h)+' مم</div>';
        }catch(e){
          parsed=null;
          el('i5Info').innerHTML='<span class="bad">مش قادر أقرا الملف: '+String(e&&e.message||e)+'</span>';
        }
      };
      rd.readAsArrayBuffer(f);
    };
    el('i5W').oninput=function(){ if(parsed&&el('i5Lock').checked) el('i5H').value=Math.round(+el('i5W').value*parsed.h/parsed.w); };
    el('i5Go').onclick=function(){
      if(!parsed){el('i5Out').innerHTML='<div class="out bad">اختار ملف الأول.</div>';return;}
      var t2=T(),hp=t2.hoop();
      t2.pushUndo();
      t2.O.push({type:'import',raw:parsed.stitches,x:hp.w/2,y:hp.h/2,
        w:+el('i5W').value||parsed.w,h:+el('i5H').value||parsed.h,
        rot:0,color:t2.PAL[8],stitch:'import',name:parsed.name});
      t2.sel=t2.O.length-1;
      t2.refresh();
      w.classList.remove('on');
      toast('الملف ('+parsed.format+') اتحط على التصميم');
    };
  }

  window.TZ5={open:open,parseFile:parseFile,parseJEF:parseJEF,parseEXP:parseEXP,parseVP3:parseVP3,detect:detect};
})();
