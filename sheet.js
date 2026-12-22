/* طرّز — ورقة الخيوط وورقة الإنتاج (sheet.js v1) */
(function(){
  var TKEY='tz_threads';           /* {hex:{spool:'',brand:'madeira'}} */
  var RKEY='tz_rate';
  function el(i){return document.getElementById(i);}
  function toast(m){try{window.TZ&&window.TZ.toast(m);}catch(e){}}
  function num(n){return (Math.round(n*10)/10).toLocaleString('en-US',{maximumFractionDigits:1});}
  function int(n){return Math.round(n).toLocaleString('en-US');}
  function rate(){var r=parseFloat(localStorage.getItem(RKEY));return isFinite(r)&&r>0?r:10;}
  function tstore(){try{return JSON.parse(localStorage.getItem(TKEY)||'{}')||{};}catch(e){return {};}}
  function tsave(o){try{localStorage.setItem(TKEY,JSON.stringify(o));}catch(e){}}
  function hex2rgb(h){
    h=(h||'#000000').replace('#','');
    if(h.length===3)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
    return [parseInt(h.slice(0,2),16)||0,parseInt(h.slice(2,4),16)||0,parseInt(h.slice(4,6),16)||0];
  }
  function names(){return {'#000000':'أسود','#ffffff':'أبيض','#c0c0c0':'فضي','#808080':'رمادي','#c9a227':'ذهبي','#ffd700':'أصفر ذهبي','#b22222':'أحمر غامق','#e53935':'أحمر','#8b0000':'نبيتي','#2e7d32':'أخضر','#0b3a2c':'أخضر غامق','#1565c0':'أزرق','#0d47a1':'كحلي','#6a1b9a':'بنفسجي','#ff69b4':'وردي','#ffb6c1':'وردي فاتح','#8d6e63':'بني','#4e342e':'بني غامق','#ff8c00':'برتقالي','#00bcd4':'سماوي','#7cb342':'زيتي','#f5f5dc':'بيج','#f3ecd8':'كريمي','#00a86b':'أخضر زمردي'};}
  function colorName(hex){
    var n=names(),k=(hex||'').toLowerCase();
    if(n[k])return n[k];
    var r=hex2rgb(k),best='',bd=1e9;
    Object.keys(n).forEach(function(h){
      var q=hex2rgb(h),d=Math.pow(q[0]-r[0],2)+Math.pow(q[1]-r[1],2)+Math.pow(q[2]-r[2],2);
      if(d<bd){bd=d;best=n[h];}
    });
    return best||'لون';
  }
  /* ---------- قراءة ألوان التصميم من المحرك نفسه ---------- */
  function collect(){
    var t=window.TZ;
    if(!t||!t.buildBlocks)return {rows:[],total:0};
    var blocks=t.buildBlocks(t.exportObjs())||[];
    var rows=[],total=0;
    blocks.forEach(function(bl){
      var hex=(bl.color||'#000000').toLowerCase();
      var st=bl.stitches||[],len=0,segs=0;
      for(var i=1;i<st.length;i++){
        if(st[i].jump||st[i-1].jump)continue;
        len+=Math.hypot(st[i].x-st[i-1].x,st[i].y-st[i-1].y);segs++;
      }
      total+=st.length;
      var r=null;
      for(var j=0;j<rows.length;j++){if(rows[j].hex===hex){r=rows[j];break;}}
      if(!r){r={hex:hex,stitches:0,mm:0,blocks:0};rows.push(r);}
      r.stitches+=st.length;r.mm+=len;r.blocks++;
    });
    var store=tstore();
    rows.forEach(function(r,i){
      r.needle=i+1;
      r.name=colorName(r.hex);
      r.thread=Math.round(r.mm/1000*1.15*10)/10;   /* متر خيط + ١٥٪ هدر */
      var s=store[r.hex]||{};
      r.spool=s.spool||'';
      r.brand=s.brand||'madeira';
    });
    return {rows:rows,total:total};
  }
  /* ---------- المقاس قبل/بعد تعويض الشد ---------- */
  function bounds(pullOverride){
    var t=window.TZ;
    if(!t||!t.buildBlocks)return null;
    var objs=t.exportObjs().map(function(o){
      var c={};
      for(var k in o){ if(k.charAt(0)==='_')continue; c[k]=o[k]; }   /* من غير كاش الغرز */
      if(pullOverride!=null)c.pull=pullOverride;
      return c;
    });
    var blocks=t.buildBlocks(objs)||[];
    var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,n=0;
    blocks.forEach(function(bl){(bl.stitches||[]).forEach(function(s){
      if(s.x<x0)x0=s.x;if(s.x>x1)x1=s.x;if(s.y<y0)y0=s.y;if(s.y>y1)y1=s.y;n++;
    });});
    if(!n)return null;
    return {w:x1-x0,h:y1-y0,stitches:n};
  }
  function curPull(){
    var t=window.TZ; if(!t||!t.exportObjs)return 0;
    var m=0;
    t.exportObjs().forEach(function(o){var p=parseFloat(o.pull);if(isFinite(p)&&p>m)m=p;});
    return m;
  }
  function sizeText(){
    var pl=curPull(), after=bounds(pl), now=bounds(0);
    if(!after||!now)return '';
    var r2=function(v){return (Math.round(v*100)/100).toFixed(2);};
    var dx=(after.w-now.w)/2, dy=(after.h-now.h)/2;
    var per=(dx<0.005&&dy<0.005)?'الزيادة أقل من 0.01 مم':('+'+r2(dx)+' مم عرض · +'+r2(dy)+' مم طول في كل اتجاه');
    return 'المقاس '+r2(now.w)+'×'+r2(now.h)+' مم ← '+r2(after.w)+'×'+r2(after.h)+' مم · تعويض الشد '+pl+' مم ('+per+')';
  }
  /* ---------- النصوص ---------- */
  function toText(data,title){
    var L=[],d=new Date();
    L.push((title||'ورقة خيوط')+' — طرّز');
    L.push('التاريخ: '+d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'));
    L.push('إجمالي الغرز: '+int(data.total)+' · ألوان: '+data.rows.length);
    var b=bounds(curPull()),a=bounds(0);
    var st2=sizeText(); if(st2)L.push(st2);
    L.push('');
    L.push('إبرة\tاللون\tHEX\tالبكرة\tالغرز\tخيط (م)');
    data.rows.forEach(function(r){
      L.push(r.needle+'\t'+r.name+'\t'+r.hex+'\t'+(r.spool||'-')+'\t'+int(r.stitches)+'\t'+num(r.thread));
    });
    return L.join('\n');
  }
  function toCSV(data){
    var L=['needle,color,hex,spool,brand,stitches,thread_m'];
    data.rows.forEach(function(r){L.push([r.needle,r.name,r.hex,r.spool,r.brand,r.stitches,r.thread].join(','));});
    return L.join('\n');
  }
  function dl(text,name,mime){
    var bytes=new TextEncoder().encode(text);
    try{if(window.TZ&&window.TZ.download){window.TZ.download(bytes,name);return;}}catch(e){}
    var b=new Blob([bytes],{type:mime||'text/plain;charset=utf-8'});
    var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;
    document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},3000);
  }
  /* ---------- الواجهة ---------- */
  function css(){
    if(el('tzSheetCss'))return;
    var s=document.createElement('style');s.id='tzSheetCss';
    s.textContent=
    '#tzSheetWrap{position:fixed;inset:0;z-index:80;background:rgba(6,10,18,.74);display:none;align-items:flex-end;justify-content:center}'+
    '#tzSheetWrap.on{display:flex}'+
    '#tzSheetCard{background:#0f1a30;color:#eef3ef;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 14px 130px;font:14px/1.6 system-ui,"Segoe UI",Tahoma;direction:rtl}'+
    '#tzSheetCard h3{margin:2px 0 8px;font-size:16px;color:#e3c766}'+
    '#tzSheetCard .hint{font-size:12.5px;color:#b9c4cf;margin:4px 0 8px}'+
'#tzSheetCard table{width:100%;border-collapse:collapse;font-size:12px;table-layout:fixed}'+
    '#tzSheetCard .c-n{width:34px;text-align:center;font-weight:800;color:#e3c766}'+
    '#tzSheetCard .c-c{width:auto}'+
    '#tzSheetCard .c-s{width:118px}'+
    '#tzSheetCard .c-st{width:58px;text-align:left;direction:ltr}'+
    '#tzSheetCard .c-th{width:52px;text-align:left;direction:ltr}'+
    '#tzSheetCard .hex{font-size:10px;color:#8fa6c8;direction:ltr;text-align:right}'+
    '#tzSheetCard .c-s input{width:100%;margin-top:3px}'+
    '#tzSheetCard .c-s select{width:100%}'+
    '#tzSheetCard th,#tzSheetCard td{border-bottom:1px solid #26375a;padding:6px 4px;text-align:right;vertical-align:middle}'+
    '#tzSheetCard th{color:#e3c766;font-weight:800;font-size:11.5px}'+
    '#tzSheetCard .sw{display:inline-block;width:16px;height:16px;border-radius:4px;border:1px solid #557;vertical-align:-3px;margin-inline-end:4px}'+
    '#tzSheetCard input{width:64px;background:#16233c;color:#eef3ef;border:1px solid #2a3a58;border-radius:8px;padding:4px 6px;font:inherit;font-size:12px}'+
    '#tzSheetCard select{background:#16233c;color:#eef3ef;border:1px solid #2a3a58;border-radius:8px;padding:4px;font:inherit;font-size:11.5px}'+
    '#tzSheetCard .btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}'+
    '#tzSheetCard .btn{background:#175c54;color:#fff;border:0;border-radius:11px;padding:11px 13px;font:800 13px/1 inherit;cursor:pointer}'+
    '#tzSheetCard .btn.gold{background:#c9a227;color:#101820}'+
    '#tzSheetCard .btn.ghost{background:#22314e}'+
    '#tzSheetCard .tot{font-weight:800;color:#e3c766;margin-top:8px}'+
    '#tzSheetClose{float:left;background:#22314e;color:#dbe4ee;border:0;border-radius:10px;padding:8px 11px;font:800 13px/1 inherit;cursor:pointer}'+
    '@media print{body *{visibility:hidden}#tzSheetWrap,#tzSheetWrap *{visibility:visible}'+
    '#tzSheetWrap{position:absolute;inset:0;background:#fff;display:block}#tzSheetCard{background:#fff;color:#000;max-width:none;border-radius:0;box-shadow:none}'+
    '#tzSheetCard h3,#tzSheetCard th,#tzSheetCard .tot{color:#000}#tzSheetCard td,#tzSheetCard th{border-color:#999}'+
    '#tzSheetCard input,#tzSheetCard select{border:0;background:#fff;color:#000}#tzSheetCard .btns,#tzSheetClose{display:none}}';
    document.head.appendChild(s);
  }
  function open(){
    css();
    var data=collect();
    var w=el('tzSheetWrap');
    if(!w){
      w=document.createElement('div');w.id='tzSheetWrap';
      w.onclick=function(e){if(e.target===w)w.classList.remove('on');};
      document.body.appendChild(w);
    }
    if(!data.rows.length){
      w.innerHTML='<div id="tzSheetCard"><button id="tzSheetClose" type="button">إغلاق</button><h3>ورقة الخيوط</h3><div class="hint">مفيش عناصر على اللوحة — ضيف اسم أو شكل الأول.</div></div>';
      w.classList.add('on');
      el('tzSheetClose').onclick=function(){w.classList.remove('on');};
      return;
    }
    var b=bounds(curPull()),a=bounds(0);
    var rowsHtml=data.rows.map(function(r,i){
      return '<tr>'+
        '<td class="c-n">'+r.needle+'</td>'+
        '<td class="c-c"><span class="sw" style="background:'+r.hex+'"></span>'+r.name+'<div class="hex">'+r.hex+'</div></td>'+
        '<td class="c-s"><select data-hex="'+r.hex+'">'+['madeira','isacord','brother'].map(function(bn){
          return '<option value="'+bn+'"'+(r.brand===bn?' selected':'')+'>'+bn+'</option>';}).join('')+'</select>'+
        '<input data-spool="'+r.hex+'" value="'+(r.spool||'')+'" placeholder="رقم البكرة"></td>'+
        '<td class="c-st">'+int(r.stitches)+'</td>'+
        '<td class="c-th">'+num(r.thread)+'</td>'+
      '</tr>';
    }).join('');
    w.innerHTML='<div id="tzSheetCard">'+
      '<button id="tzSheetClose" type="button">إغلاق</button>'+
      '<h3>ورقة الخيوط</h3>'+
      '<div class="hint">ترتيب الألوان زي ترتيب الغرز في الملف. رقم البكرة تكتبه مرة واحدة ويتحفظ ويتطبع مع كل ملف.</div>'+
      '<table><thead><tr><th>إبرة</th><th>اللون</th><th>البكرة (ماركة + رقم)</th><th>غرز</th><th>خيط م</th></tr></thead><tbody>'+rowsHtml+'</tbody></table>'+
      '<div class="tot">إجمالي الغرز: '+int(data.total)+' · '+data.rows.length+' لون'+
      (sizeText()?' · '+sizeText():'')+'</div>'+
      '<div class="btns"><button class="btn gold" id="tzSheetPrint" type="button">طباعة</button>'+
      '<button class="btn" id="tzSheetTxt" type="button">نزّل TXT</button>'+
      '<button class="btn ghost" id="tzSheetCsv" type="button">نزّل CSV</button></div>'+
    '</div>';
    w.classList.add('on');
    el('tzSheetClose').onclick=function(){w.classList.remove('on');};
    w.querySelectorAll('[data-spool]').forEach(function(inp){
      inp.oninput=function(){
        var st=tstore(),h=inp.getAttribute('data-spool');
        st[h]=st[h]||{};st[h].spool=inp.value.trim();
        st[h].brand=(w.querySelector('[data-hex="'+h+'"]')||{}).value||'madeira';
        tsave(st);
      };
    });
    w.querySelectorAll('[data-hex]').forEach(function(sel){
      sel.onchange=function(){
        var st=tstore(),h=sel.getAttribute('data-hex');
        st[h]=st[h]||{};st[h].brand=sel.value;tsave(st);
      };
    });
    el('tzSheetPrint').onclick=function(){window.print();};
    el('tzSheetTxt').onclick=function(){dl(toText(collect()),'ورقة-خيوط.txt');};
    el('tzSheetCsv').onclick=function(){dl(toCSV(collect()),'thread-sheet.csv','text/csv;charset=utf-8');};
  }
  window.TZSheet={open:open,collect:collect,toText:toText,toCSV:toCSV,bounds:bounds,colorName:colorName,rate:rate,download:dl};
})();
