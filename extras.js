/* طرّز — إضافات v1: QR على القسيمة، مخزون الخيوط، معاينة القماش، PNG بدقة عالية، مكتبة التصاميم، قوالب المناسبات */
(function () {
  'use strict';
  function el(id) { return document.getElementById(id); }
  function T() { return window.TZ || null; }
  function toast(m) { var w = el('warn'); if (w) w.textContent = m; }
  function ls(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  var SPM = 700;

  var css = '' +
    '#xdk{position:fixed;left:12px;bottom:86px;z-index:60}' +
    '#xdk button{background:#175c54;color:#fff;border:0;border-radius:14px;padding:11px 14px;font:800 14px/1 system-ui,"Segoe UI",Tahoma;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.35)}' +
    '#xw{position:fixed;inset:0;z-index:75;background:rgba(6,10,18,.74);display:none;align-items:flex-end;justify-content:center}' +
    '#xw.on{display:flex}' +
    '#xp{background:#0f1a30;color:#eef3ef;width:100%;max-width:560px;max-height:93vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 14px 24px;font:14px/1.6 system-ui,"Segoe UI",Tahoma;direction:rtl}' +
    '#xp h3{margin:2px 0 10px;font-size:16px;color:#e3c766}' +
    '#xp h4{margin:14px 0 6px;font-size:13.5px;color:#9fb2c9}' +
    '#xp label{display:block;margin:8px 0 3px;font-size:12.5px;color:#b9c4cf}' +
    '#xp input,#xp select{width:100%;box-sizing:border-box;background:#16233c;color:#eef3ef;border:1px solid #2a3a58;border-radius:10px;padding:9px 10px;font:inherit}' +
    '#xp .row{display:flex;gap:8px}#xp .row>*{flex:1}' +
    '#xp .btn{background:#175c54;color:#fff;border:0;border-radius:11px;padding:11px 12px;font:800 13.5px/1 inherit;margin-top:10px;cursor:pointer}' +
    '#xp .btn.gold{background:#c9a227;color:#101820}#xp .btn.ghost{background:#22314e}#xp .btn.wide{width:100%}' +
    '#xclose{position:sticky;top:0;float:left;background:#22314e;color:#dbe4ee;border:0;border-radius:10px;padding:8px 11px;font:800 13px/1 inherit;cursor:pointer}' +
    '.xi{background:#16233c;border:1px solid #26375a;border-radius:12px;padding:9px 10px;margin-top:8px}' +
    '.xi .t{font-weight:800;color:#e3c766;font-size:13.5px}.xi .m{font-size:12.5px;color:#b9c4cf}' +
    '.xi .acts{display:flex;gap:6px;margin-top:7px;flex-wrap:wrap}' +
    '.xi .acts button{background:#22314e;color:#dbe4ee;border:0;border-radius:9px;padding:7px 9px;font:700 12px/1 inherit;cursor:pointer}' +
    '.xi .acts button.del{background:#5a2230}' +
    '.sw2{display:inline-block;width:14px;height:14px;border-radius:4px;border:1px solid #3a4b6b;vertical-align:-2px;margin-inline-end:5px}' +
    '.lowq{color:#ff9f9f;font-weight:800}' +
    '#xp canvas.prev{width:100%;border-radius:12px;border:1px solid #26375a;background:#fff;display:block}' +
    '.cr.drophere{outline:2px dashed #c9a227;outline-offset:2px}' +
    '#xp .hint{font-size:12px;color:#8fa0b3;margin-top:6px}';
  var sEl = document.createElement('style'); sEl.textContent = css; document.head.appendChild(sEl);

  /* ---------- QR ---------- */
  function qrCanvas(text, px) {
    if (typeof qrcode !== 'function') return null;
    var q = qrcode(0, 'M');
    q.addData(String(text));
    q.make();
    var n = q.getModuleCount();
    var scale = Math.max(1, Math.floor((px || 240) / (n + 8)));
    var size = (n + 8) * scale;
    var c = document.createElement('canvas'); c.width = c.height = size;
    var x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, size, size);
    x.fillStyle = '#000000';
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + 4) * scale, (r + 4) * scale, scale, scale);
    return c;
  }
  window.TZQR = qrCanvas;

  /* ---------- نافذة عامة ---------- */
  function win(title) {
    var w = el('xw');
    if (!w) {
      w = document.createElement('div'); w.id = 'xw';
      w.innerHTML = '<div id="xp"><button id="xclose" type="button">إغلاق</button><h3 id="xtitle"></h3><div id="xbody"></div></div>';
      document.body.appendChild(w);
      w.addEventListener('click', function (e) { if (e.target === w) w.classList.remove('on'); });
      el('xclose').onclick = function () { w.classList.remove('on'); };
    }
    el('xtitle').textContent = title;
    el('xbody').innerHTML = '';
    w.classList.add('on');
    return el('xbody');
  }

  /* ---------- مخزون الخيوط ---------- */
  var IKEY = 'tz_threads';
  function threads() { return ls(IKEY, []); }
  function setThreads(a) { lsSet(IKEY, a); }
  function threadUse() {
    /* استهلاك الخيط التقديري لكل لون: طول الغرز + ٣٥٪ هوالك (بدايات ونهايات) */
    var out = [], t = T();
    if (!t) return out;
    var blocks;
    try { blocks = t.buildBlocks(t.exportObjs()); } catch (e) { return out; }
    var by = {};
    blocks.forEach(function (bl) {
      var k = (bl.color || '#000000').toLowerCase();
      var len = 0, prev = null;
      bl.stitches.forEach(function (s) {
        if (prev && !s.jump) len += Math.hypot(s.x - prev.x, s.y - prev.y);
        prev = s;
      });
      var rec = by[k] = by[k] || { color: k, stitches: 0, mm: 0 };
      rec.stitches += bl.stitches.length; rec.mm += len;
    });
    Object.keys(by).forEach(function (k) { out.push(by[k]); });
    out.sort(function (a, b) { return b.mm - a.mm; });
    return out;
  }
  function invRender() {
    var body = el('xbody'); if (!body) return;
    var a = threads(), use = threadUse();
    var h = '';
    if (use.length) {
      h += '<h4>الخيوط اللي التصميم الحالي محتاجها</h4>';
      use.forEach(function (u) {
        var m = Math.round(u.mm / 1000 * 1.35 * 10) / 10;
        h += '<div class="xi"><div class="t"><span class="sw2" style="background:' + u.color + '"></span>' + u.color + '</div>' +
          '<div class="m">' + u.stitches.toLocaleString('en-US') + ' غرزة — حوالي ' + m + ' متر خيط</div></div>';
      });
      h += '<button class="btn wide gold" id="invDeduct" type="button">اخصم استهلاك التصميم من المخزون</button>';
    } else {
      h += '<div class="hint">افتح تصميم فيه عناصر عشان تشوف استهلاك الخيوط.</div>';
    }
    h += '<h4>المخزون</h4>';
    if (!a.length) h += '<div class="hint">مفيش خيوط مسجلة. ضيف بكرة أو لون.</div>';
    a.forEach(function (t, i) {
      var low = t.qty <= (t.min || 0);
      h += '<div class="xi"><div class="t"><span class="sw2" style="background:' + (t.color || '#888') + '"></span>' + esc(t.name || 'خيط') +
        (t.code ? ' <span class="m">(' + esc(t.code) + ')</span>' : '') + '</div>' +
        '<div class="m">المتوفر: <b class="' + (low ? 'lowq' : '') + '">' + (Math.round(t.qty * 10) / 10) + ' متر</b>' +
        (t.min ? ' — الحد الأدنى ' + t.min + ' م' : '') + (low ? ' — خلص أو قرّب يخلص' : '') + '</div>' +
        '<div class="acts"><button data-adj="' + i + '" data-d="-50" type="button">-50م</button>' +
        '<button data-adj="' + i + '" data-d="50" type="button">+50م</button>' +
        '<button data-adj="' + i + '" data-d="-100" type="button">-100م</button>' +
        '<button data-adj="' + i + '" data-d="100" type="button">+100م</button>' +
        '<button class="del" data-del="' + i + '" type="button">حذف</button></div></div>';
    });
    h += '<h4>إضافة خيط</h4><div class="row"><input id="thName" placeholder="اسم اللون (أحمر)" /></div>' +
      '<div class="row"><input id="thCode" placeholder="كود الخيط (مثال 321)" /></div>' +
      '<div class="row"><input id="thQty" type="number" placeholder="المتوفر بالمتر" value="100" />' +
      '<input id="thMin" type="number" placeholder="الحد الأدنى" value="20" /></div>' +
      '<div class="row"><input id="thColor" type="color" value="#c62828" /></div>' +
      '<button class="btn wide" id="thAdd" type="button">ضيف للمخزون</button>';
    body.innerHTML = h;
    if (el('thAdd')) el('thAdd').onclick = function () {
      var nm = (el('thName').value || '').trim();
      if (!nm) { toast('اكتب اسم اللون الأول'); return; }
      var a2 = threads();
      a2.push({ name: nm, code: (el('thCode').value || '').trim(), color: el('thColor').value, qty: parseFloat(el('thQty').value) || 0, min: parseFloat(el('thMin').value) || 0 });
      setThreads(a2); invRender(); toast('الخيط اتضاف للمخزون');
    };
    body.querySelectorAll('[data-adj]').forEach(function (b) {
      b.onclick = function () {
        var a2 = threads(), i = +b.getAttribute('data-adj'), d = +b.getAttribute('data-d');
        if (!a2[i]) return; a2[i].qty = Math.max(0, Math.round((a2[i].qty + d) * 10) / 10); setThreads(a2); invRender();
      };
    });
    body.querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = function () { var a2 = threads(); a2.splice(+b.getAttribute('data-del'), 1); setThreads(a2); invRender(); };
    });
    if (el('invDeduct')) el('invDeduct').onclick = function () {
      var a2 = threads(), use2 = threadUse(), took = 0;
      use2.forEach(function (u) {
        var need = u.mm / 1000 * 1.35;
        for (var i = 0; i < a2.length; i++) {
          if ((a2[i].color || '').toLowerCase() === u.color) { a2[i].qty = Math.max(0, Math.round((a2[i].qty - need) * 10) / 10); took++; break; }
        }
      });
      setThreads(a2); invRender();
      toast(took ? ('تم الخصم من ' + took + ' لون في المخزون') : 'مفيش ألوان مطابقة في المخزون — ضيف الخيوط الأول');
    };
  }

  /* ---------- رسم التصميم على كانفس بدقة محددة ---------- */
  function paintDesign(ctx, opts) {
    var t = T(); if (!t) return { w: 0, h: 0, blocks: 0 };
    var pxmm = opts.pxmm, pad = opts.pad || 0;
    var hp = t.hoop(), blocks = t.buildBlocks(t.exportObjs());
    var bw = 0, bh = 0;
    blocks.forEach(function (bl) { bl.stitches.forEach(function (s) { if (s.x > bw) bw = s.x; if (s.y > bh) bh = s.y; }); });
    var W = Math.ceil((opts.fitW ? bw : Math.max(hp.w, bw)) * pxmm) + pad * 2;
    var H = Math.ceil((opts.fitH ? bh : Math.max(hp.h, bh)) * pxmm) + pad * 2;
    if (opts.canvas) { opts.canvas.width = W; opts.canvas.height = H; }
    if (opts.bg) { ctx.fillStyle = opts.bg; ctx.fillRect(0, 0, W, H); }
    blocks.forEach(function (bl) {
      if (bl.color === '#ffffff' && !opts.white) return;
      if (bl.role === 'frame' && opts.noFrame) return;
      ctx.strokeStyle = bl.color; ctx.lineWidth = Math.max(1, pxmm * 0.35);
      ctx.lineCap = 'round'; ctx.beginPath();
      var up = true;
      bl.stitches.forEach(function (s) {
        var x = s.x * pxmm + pad, y = s.y * pxmm + pad;
        if (s.jump || up) { ctx.moveTo(x, y); up = false; } else { ctx.lineTo(x, y); }
      });
      ctx.stroke();
    });
    return { w: W, h: H, blocks: blocks.length, bw: bw, bh: bh };
  }

  /* ---------- معاينة على القماش ---------- */
  var FABRICS = [
    { id: 'cotton', name: 'قطن أبيض', bg: '#f3f1ea', weave: '#e2ded2' },
    { id: 'linen', name: 'كتان بيج', bg: '#e8dcc4', weave: '#d6c8ac' },
    { id: 'black', name: 'قطن أسود', bg: '#1c1c1e', weave: '#2a2a2d' },
    { id: 'navy', name: 'كتان كحلي', bg: '#1d2740', weave: '#2a3757' },
    { id: 'green', name: 'جوخ أخضر', bg: '#1f3b2c', weave: '#2b4d3a' }
  ];
  function weave(ctx, W, H, col) {
    ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.globalAlpha = 0.55;
    for (var y = 0; y < H; y += 3) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    for (var x = 0; x < W; x += 3) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  function fabricPreview() {
    var body = win('معاينة على القماش');
    body.innerHTML =
      '<div class="row"><select id="fpFabric">' + FABRICS.map(function (f, i) { return '<option value="' + i + '">' + f.name + '</option>'; }).join('') + '</select></div>' +
      '<label>مقاس التصميم على القماش (نسبة الحقيقة)</label>' +
      '<div class="hint">الرسم بنفس مقاسات الماكينة الحقيقية — لو التصميم أكبر من الإطار مش هيبان كامل.</div>' +
      '<canvas class="prev" id="fpCv"></canvas>' +
      '<div class="hint" id="fpInfo"></div>' +
      '<button class="btn wide gold" id="fpSave" type="button">حمّل الصورة</button>';
    function paint() {
      var f = FABRICS[+el('fpFabric').value] || FABRICS[0];
      var t = T(); if (!t) return;
      var hp = t.hoop();
      var pxmm = Math.min(6, Math.max(2, Math.round(1400 / Math.max(hp.w, hp.h) * 10) / 10));
      var c = el('fpCv');
      var ctx = c.getContext('2d');
      var r = paintDesign(ctx, { canvas: c, pxmm: pxmm, pad: 26, bg: f.bg, white: true });
      weave(ctx, r.w, r.h, f.weave);
      /* إعادة رسم الغرز فوق نسيج القماش */
      paintDesign(ctx, { canvas: null, pxmm: pxmm, pad: 26, bg: null, white: true });
      el('fpInfo').textContent = 'التصميم: ' + Math.round(r.bw) + '×' + Math.round(r.bh) + ' مم على إطار ' + hp.w + '×' + hp.h + ' مم.';
      c._pxmm = pxmm;
    }
    el('fpFabric').onchange = paint;
    paint();
    el('fpSave').onclick = function () {
      var c = el('fpCv'), a = document.createElement('a');
      c.toBlob(function (b) { a.href = URL.createObjectURL(b); a.download = 'معاينة-القماش-' + today() + '.png'; a.click(); });
    };
  }

  /* ---------- تصدير PNG بدقة عالية ---------- */
  function hires() {
    var body = win('تصدير صورة PNG');
    body.innerHTML =
      '<label>الدقة</label>' +
      '<div class="row"><select id="hrDpi"><option value="150">150 نقطة/بوصة (سريع)</option><option value="300" selected>300 نقطة/بوصة (طباعة)</option><option value="600">600 نقطة/بوصة (كبير)</option></select></div>' +
      '<div class="row" style="margin-top:8px"><label style="flex:1"><input type="checkbox" id="hrWhite" checked style="width:auto"> خلفية بيضاء</label>' +
      '<label style="flex:1"><input type="checkbox" id="hrFrame" checked style="width:auto"> الإطار داخل الصورة</label></div>' +
      '<div class="hint" id="hrInfo"></div>' +
      '<canvas class="prev" id="hrCv" style="background:#fff"></canvas>' +
      '<button class="btn wide gold" id="hrSave" type="button">حمّل PNG</button>';
    function paint() {
      var dpi = +el('hrDpi').value, pxmm = dpi / 25.4;
      var t = T(); if (!t) return;
      var c = el('hrCv'), ctx = c.getContext('2d');
      var white = el('hrWhite').checked, frame = el('hrFrame').checked;
      /* الأول نحسب المقاس على كانفس مؤقت */
      var probe = document.createElement('canvas');
      var r = paintDesign(probe.getContext('2d'), { canvas: probe, pxmm: pxmm, pad: 12, bg: '#ffffff', white: white, noFrame: !frame });
      if (r.w > 6000 || r.h > 6000) {
        var k = 6000 / Math.max(r.w, r.h);
        pxmm = pxmm * k;
        r = paintDesign(probe.getContext('2d'), { canvas: probe, pxmm: pxmm, pad: 12, bg: '#ffffff', white: white, noFrame: !frame });
      }
      c.width = r.w; c.height = r.h;
      paintDesign(ctx, { canvas: null, pxmm: pxmm, pad: 12, bg: '#ffffff', white: white, noFrame: !frame });
      el('hrInfo').textContent = 'الصورة: ' + r.w + '×' + r.h + ' بكسل — التصميم ' + Math.round(r.bw) + '×' + Math.round(r.bh) + ' مم.';
    }
    el('hrDpi').onchange = paint; el('hrWhite').onchange = paint; el('hrFrame').onchange = paint;
    paint();
    el('hrSave').onclick = function () {
      var c = el('hrCv'), a = document.createElement('a');
      c.toBlob(function (b) { a.href = URL.createObjectURL(b); a.download = 'تصميم-' + today() + '.png'; a.click(); toast('الصورة اتحملت'); }, 'image/png');
    };
  }

  /* ---------- مكتبة التصاميم ---------- */
  var LKEY = 'tz_lib';
  function lib() { return ls(LKEY, []); }
  function libSet(a) { lsSet(LKEY, a); }
  function designJSON() {
    var t = T(); if (!t) return null;
    var hp = t.hoop();
    return { v: 1, hoop: { w: hp.w, h: hp.h }, objs: JSON.parse(JSON.stringify(t.O || [])) };
  }
  function libOpen() {
    var body = win('مكتبة التصاميم');
    function render() {
      var a = lib(), h = '';
      h += '<label>اسم التصميم</label><div class="row"><input id="libName" placeholder="مثال: اسم محمد — تخرج" /></div>' +
        '<button class="btn wide" id="libSave" type="button">احفظ التصميم الحالي</button>';
      h += '<h4>المحفوظات (' + a.length + ')</h4>';
      if (!a.length) h += '<div class="hint">مفيش تصاميم محفوظة بعد.</div>';
      a.forEach(function (d, i) {
        h += '<div class="xi"><div class="t">' + esc(d.name) + '</div><div class="m">' + esc(d.date) + ' — ' + (d.objs || []).length + ' عنصر — إطار ' + (d.hoop ? d.hoop.w + '×' + d.hoop.h : '?') + ' مم</div>' +
          '<div class="acts"><button data-load="' + i + '" type="button">افتح</button>' +
          '<button data-dup="' + i + '" type="button">نسخة</button>' +
          '<button class="del" data-ldel="' + i + '" type="button">حذف</button></div></div>';
      });
      h += '<h4>نقل التصاميم</h4>' +
        '<button class="btn wide ghost" id="libExp" type="button">نزّل كل المكتبة كملف</button>' +
        '<label>استيراد ملف مكتبة</label><input id="libImp" type="file" accept="application/json,.json" />';
      body.innerHTML = h;
      el('libSave').onclick = function () {
        var nm = (el('libName').value || '').trim();
        if (!nm) { toast('اكتب اسم للتصميم الأول'); return; }
        var d = designJSON(); if (!d) return;
        d.name = nm; d.date = today();
        var a2 = lib(); a2.unshift(d); libSet(a2); render(); toast('التصميم اتحفظ في المكتبة');
      };
      body.querySelectorAll('[data-load]').forEach(function (b) {
        b.onclick = function () {
          var d = lib()[+b.getAttribute('data-load')]; if (!d) return;
          var t = T(); if (!t) return;
          t.pushUndo();
          if (d.hoop && d.hoop.w && d.hoop.h) t.setHoop(d.hoop.w, d.hoop.h);
          t.O = JSON.parse(JSON.stringify(d.objs || []));
          t.sel = t.O.length ? 0 : -1;
          t.fitView(); t.refresh(); el('xw').classList.remove('on');
          toast('التصميم اتفتح: ' + d.name);
        };
      });
      body.querySelectorAll('[data-dup]').forEach(function (b) {
        b.onclick = function () {
          var a2 = lib(), d = a2[+b.getAttribute('data-dup')]; if (!d) return;
          var c = JSON.parse(JSON.stringify(d)); c.name = d.name + ' — نسخة'; c.date = today();
          a2.unshift(c); libSet(a2); render();
        };
      });
      body.querySelectorAll('[data-ldel]').forEach(function (b) {
        b.onclick = function () { var a2 = lib(); a2.splice(+b.getAttribute('data-ldel'), 1); libSet(a2); render(); };
      });
      el('libExp').onclick = function () {
        var blob = new Blob([JSON.stringify({ v: 1, designs: lib() }, null, 1)], { type: 'application/json' });
        var a3 = document.createElement('a'); a3.href = URL.createObjectURL(blob); a3.download = 'مكتبة-طرز-' + today() + '.json'; a3.click();
      };
      el('libImp').onchange = function (ev) {
        var f = ev.target.files && ev.target.files[0]; if (!f) return;
        var rd = new FileReader();
        rd.onload = function () {
          try {
            var j = JSON.parse(rd.result), inc = j.designs || j;
            if (!Array.isArray(inc)) throw new Error('bad');
            var a2 = lib();
            inc.forEach(function (d) { if (d && d.objs) { d.date = d.date || today(); a2.unshift(d); } });
            libSet(a2); render(); toast('اتضاف ' + inc.length + ' تصميم للمكتبة');
          } catch (e) { toast('الملف مش مفهوم — لازم يكون ملف مكتبة طرّز'); }
        };
        rd.readAsText(f);
      };
    }
    render();
  }

  /* ---------- قوالب المناسبات (تخرج) ---------- */
  function closed(ps) {
    /* لازم نقفل المسار: أول نقطة تتكرر في الآخر، وإلا التعبئة بتطلع نص الشكل */
    return ps.map(function (p) { var q = p.slice(); var a = q[0], b = q[q.length - 1]; if (a[0] !== b[0] || a[1] !== b[1]) q.push([a[0], a[1]]); return q; });
  }
  function capPolys() { return closed([[[0.5, 0.02], [0.99, 0.24], [0.5, 0.46], [0.01, 0.24]]]); }
  function capBasePolys() { return closed([[[0.29, 0.02], [0.71, 0.02], [0.67, 0.34], [0.33, 0.34]]]); }
  function tasselPolys() { return closed([[[0.9, 0.3], [0.94, 0.3], [0.96, 0.66], [0.92, 0.66]]]); }
  function scrollPolys() {
    return closed([
      [[0.06, 0.22], [0.94, 0.22], [0.94, 0.78], [0.06, 0.78]],
      [[0.06, 0.22], [0.0, 0.3], [0.0, 0.7], [0.06, 0.78]],
      [[0.94, 0.22], [1.0, 0.3], [1.0, 0.7], [0.94, 0.78]]
    ]);
  }
  function starsRow(n, cx, cy, w, h, color) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var x = cx + (i - (n - 1) / 2) * (w * 1.25);
      out.push({ gen: 'star5', x: x, y: cy, w: w, h: h, rot: 0, color: color, stitch: 'fill', density: 0.5, angle: 45 });
    }
    return out;
  }
  function tmpl(kind) {
    var t = T(); if (!t) return;
    var hp = t.hoop(), cx = hp.w / 2, cy = hp.h / 2;
    var base = Math.min(hp.w, hp.h);
    var PAL = t.PAL;
    var objs = [];
    if (kind === 'cap') {
      objs.push({ type: 'img', polys: capPolys(), x: cx, y: cy - base * 0.18, w: base * 0.60, h: base * 0.38, rot: 0, color: PAL[8], stitch: 'fill', density: 0.42, angle: 45 });
      objs.push({ type: 'img', polys: capBasePolys(), x: cx, y: cy - base * 0.09, w: base * 0.42, h: base * 0.16, rot: 0, color: PAL[8], stitch: 'fill', density: 0.42, angle: 45 });
      objs.push({ type: 'img', polys: tasselPolys(), x: cx + base * 0.27, y: cy - base * 0.16, w: base * 0.04, h: base * 0.20, rot: 0, color: PAL[3], stitch: 'fill', density: 0.5, angle: 0 });
      objs.push({ type: 'text', text: 'مبروك التخرج', x: cx, y: cy + base * 0.16, w: base * 0.56, h: base * 0.10, rot: 0, color: PAL[8], stitch: 'fill', density: 0.4, angle: 45 });
      objs.push({ type: 'text', text: 'اسمك', x: cx, y: cy + base * 0.30, w: base * 0.42, h: base * 0.13, rot: 0, color: PAL[0], stitch: 'fill', density: 0.4, angle: 45 });
      objs.push({ type: 'text', text: '2026', x: cx, y: cy + base * 0.42, w: base * 0.20, h: base * 0.07, rot: 0, color: PAL[3], stitch: 'fill', density: 0.45, angle: 45 });
    } else if (kind === 'scroll') {
      objs.push({ type: 'img', polys: scrollPolys(), x: cx, y: cy - base * 0.17, w: base * 0.70, h: base * 0.32, rot: 0, color: PAL[3], stitch: 'fill', density: 0.45, angle: 45 });
      objs.push({ type: 'text', text: 'شهادة تخرج', x: cx, y: cy - base * 0.18, w: base * 0.44, h: base * 0.08, rot: 0, color: PAL[8], stitch: 'fill', density: 0.4, angle: 45 });
      objs.push({ type: 'text', text: 'اسمك', x: cx, y: cy + base * 0.14, w: base * 0.44, h: base * 0.13, rot: 0, color: PAL[0], stitch: 'fill', density: 0.4, angle: 45 });
      objs.push({ type: 'text', text: '2026', x: cx, y: cy + base * 0.30, w: base * 0.20, h: base * 0.07, rot: 0, color: PAL[8], stitch: 'fill', density: 0.45, angle: 45 });
    } else {
      objs = objs.concat(starsRow(5, cx, cy - base * 0.30, base * 0.08, base * 0.08, PAL[3]));
      objs.push({ type: 'text', text: 'مبروك التخرج', x: cx, y: cy - base * 0.10, w: base * 0.54, h: base * 0.10, rot: 0, color: PAL[8], stitch: 'fill', density: 0.4, angle: 45 });
      objs.push({ type: 'text', text: 'اسمك', x: cx, y: cy + base * 0.06, w: base * 0.44, h: base * 0.14, rot: 0, color: PAL[1], stitch: 'fill', density: 0.4, angle: 45 });
      objs = objs.concat(starsRow(5, cx, cy + base * 0.30, base * 0.07, base * 0.07, PAL[3]));
    }
    t.pushUndo();
    t.O = objs;
    t.sel = objs.length - 1;
    t.refresh();
    if (el('xw')) el('xw').classList.remove('on');
    toast('قالب جاهز — غيّر «اسمك» من لوحة الاسم المطرّز');
  }
  function templates() {
    var body = win('قوالب المناسبات');
    body.innerHTML =
      '<div class="hint">قالب جاهز على مقاس الإطار الحالي — بيتحط كعناصر تقدر تعدّل أي جزء فيه.</div>' +
      '<div class="xi"><div class="t">كاب التخرج</div><div class="m">كاب + مبروك التخرج + الاسم + السنة</div><div class="acts"><button id="tmCap" type="button">استخدم القالب</button></div></div>' +
      '<div class="xi"><div class="t">شهادة تخرج</div><div class="m">شهادة ملفوفة + الاسم + السنة</div><div class="acts"><button id="tmScroll" type="button">استخدم القالب</button></div></div>' +
      '<div class="xi"><div class="t">نجوم التخرج</div><div class="m">نجوم فوق وتحت + الاسم</div><div class="acts"><button id="tmStars" type="button">استخدم القالب</button></div></div>';
    el('tmCap').onclick = function () { tmpl('cap'); };
    el('tmScroll').onclick = function () { tmpl('scroll'); };
    el('tmStars').onclick = function () { tmpl('stars'); };
  }

  /* ---------- الشريط ---------- */
  /* ---------- ١) القماش وتعويض الشد ---------- */
  var FAB = [
    { id: 'cotton',  n: 'قطن',           d: 0.40, u: 'edge+center', pull: 0.15, len: 3.0 },
    { id: 'knit',    n: 'تريكو (مطاطي)', d: 0.42, u: 'double',      pull: 0.55, len: 2.6 },
    { id: 'chiffon', n: 'شيفون',          d: 0.36, u: 'edge',        pull: 0.75, len: 2.4 },
    { id: 'cap',     n: 'كاب',            d: 0.45, u: 'center',      pull: 0.25, len: 2.8 },
    { id: 'denim',   n: 'جينز',           d: 0.42, u: 'edge',        pull: 0.10, len: 3.2 }
  ];
  var FKEY = 'tz_fabric';
  function fabricPick() { try { return localStorage.getItem(FKEY) || 'cotton'; } catch (e) { return 'cotton'; } }
  function fabById(id) { return FAB.filter(function (x) { return x.id === id; })[0] || FAB[0]; }
  function sizeLine(f) {
    if (!window.TZSheet || !window.TZSheet.bounds) return '';
    var now = window.TZSheet.bounds(0), after = window.TZSheet.bounds(f.pull);
    if (!now || !after) return '';
    var r2 = function (v) { return (Math.round(v * 100) / 100).toFixed(2); };
    var dx = (after.w - now.w) / 2, dy = (after.h - now.h) / 2;
    var per = (dx < 0.005 && dy < 0.005) ? 'الزيادة أقل من 0.01 مم' : ('+' + r2(dx) + ' مم عرض · +' + r2(dy) + ' مم طول في كل اتجاه');
    return 'المقاس ' + r2(now.w) + '×' + r2(now.h) + ' مم ← ' + r2(after.w) + '×' + r2(after.h) + ' مم (' + per + ')';
  }
  function applyFabric(id) {
    var f = fabById(id);
    var t = T(); if (!t) return;
    t.pushUndo();
    var n = 0;
    (t.O || []).forEach(function (o) {
      o.fabric = f.id; o.density = f.d; o.underlay = f.u; o.pull = f.pull; o.len = f.len;
      n++;
    });
    try { localStorage.setItem(FKEY, f.id); } catch (e) { }
    t.refresh();
    toast('القماش: ' + f.n + ' — كثافة ' + f.d + ' مم · تثبيت ' + f.u + ' · تعويض شد ' + f.pull + ' مم (' + n + ' عنصر)');
  }
  function fabricTool() {
    var body = win('القماش وتعويض الشد');
    var cur = fabricPick();
    body.innerHTML = '<div class="hint">اختار القماش، والإعدادات هتتظبط على كل عناصر التصميم مرة واحدة: الكثافة، ونوع التثبيت، وتعويض الشد. التعويض بيوسّع الشكل شويّة عشان القماش بيمطّ بعد التطريز — والمقاسين قبل وبعد ظاهرين تحت كل نوع.</div>' +
      FAB.map(function (f) {
        return '<div class="xi"><div class="t">' + f.n + (f.id === cur ? ' — المختار حاليًا' : '') + '</div>' +
          '<div class="m">كثافة ' + f.d + ' مم · تثبيت ' + f.u + ' · غرزة ' + f.len + ' مم · تعويض شد ' + f.pull + ' مم<br>' + sizeLine(f) + '</div>' +
          '<div class="acts"><button data-fab="' + f.id + '" type="button">طبّق ' + f.n + '</button></div></div>';
      }).join('');
    body.querySelectorAll('[data-fab]').forEach(function (b) {
      b.onclick = function () { applyFabric(b.getAttribute('data-fab')); if (el('xw')) el('xw').classList.remove('on'); };
    });
  }

  /* ---------- ٢) استيراد DST / PES ---------- */
  function dstRec(b0, b1, b2) {
    /* نفس جدول DST القياسي المستخدم في التصدير — مفيش ±3 ومفيش قلب إشارات */
    var dx = 0, dy = 0;
    if (b0 & 0x01) dx += 1; if (b0 & 0x02) dx -= 1;
    if (b0 & 0x04) dx += 9; if (b0 & 0x08) dx -= 9;
    if (b1 & 0x04) dx += 27; if (b1 & 0x08) dx -= 27;
    if (b2 & 0x04) dx += 81; if (b2 & 0x08) dx -= 81;
    if (b0 & 0x80) dy += 1; if (b0 & 0x40) dy -= 1;
    if (b0 & 0x20) dy += 9; if (b0 & 0x10) dy -= 9;
    if (b1 & 0x80) dy += 27; if (b1 & 0x40) dy -= 27;
    if (b2 & 0x20) dy += 81; if (b2 & 0x10) dy -= 81;
    return { dx: dx, dy: dy, jump: !!(b2 & 0x80) };
  }
  function parseStitchStream(u8, start, stopByte) {
    var x = 0, y = 0, out = [], jumps = 0, colors = 0, i = start;
    while (i + 2 < u8.length) {
      var b0 = u8[i], b1 = u8[i + 1], b2 = u8[i + 2];
      i += 3;
      if (b2 === 0xF3) break;
      if (b2 === 0xC3) { colors++; continue; }
      var r = dstRec(b0, b1, b2);
      x += r.dx; y += r.dy;
      /* DST القياسي: +Y لفوق، والشاشة +Y لتحت — لازم نقلب Y وإلا القالب المستورد يطلع مقلوب */
      if (r.jump) { jumps++; out.push({ x: x / 10, y: -y / 10, jump: true }); }
      else out.push({ x: x / 10, y: -y / 10, jump: false });
    }
    return { stitches: out, jumps: jumps, colors: colors };
  }
  function parseDST(buf) {
    var u8 = new Uint8Array(buf);
    if (u8.length < 515) throw new Error('الملف ده مش DST، جرّب ملف تاني');
    var head = String.fromCharCode.apply(null, u8.subarray(0, 3));
    if (head === 'LA:') return parseStitchStream(u8, 512);
    /* ملف من غير ترويسة LA: (زي ملفات Welcom) — بنقراه بالبنية:
       ترويسة ٥١٢ بايت + سجلات ٣ بايت + آخر سجلين F3 1A */
    var body = u8.length - 512;
    var recs = (body - 1) / 3;
    var endOk = u8[u8.length - 2] === 0xF3 && u8[u8.length - 1] === 0x1A;
    var recsOk = body > 0 && Math.abs(recs - Math.round(recs)) < 1e-9;
    if (recsOk && endOk && recs >= 10 && recs <= 500000) {
      var r = parseStitchStream(u8, 512);
      if (r.stitches.length) { r.headerless = true; return r; }
    }
    /* بنية مش DST خالص */
    var headTxt = String.fromCharCode.apply(null, u8.subarray(0, 4));
    if (headTxt === '\x89PNG' || (u8[0] === 0xFF && u8[1] === 0xD8) || headTxt === 'GIF8' || headTxt === 'RIFF') {
      throw new Error('الملف ده صورة مش DST — استوردها من زرار «استيراد صورة»');
    }
    throw new Error('الملف ده مش DST، جرّب ملف تاني');
  }
  function parsePES(buf) {
    /* بنقرا بلوك PEC اللي جوه PES: بنلاقي توقيع PEC وبعده ٥١٢ بايت ترويسة ثم الغرز */
    var u8 = new Uint8Array(buf), i, pec = -1;
    for (i = 8; i < Math.min(u8.length - 4, 400000); i++) {
      if (u8[i] === 0x50 && u8[i + 1] === 0x45 && u8[i + 2] === 0x43) { pec = i; break; }
    }
    if (pec < 0) throw new Error('مفيش بلوك PEC جوه الملف');
    var start = pec + 3 + 509;
    return parseStitchStream(u8, start);
  }
  function importStitch() {
    var body = win('استيراد ملف تطريز');
    body.innerHTML = '<div class="hint">يفتح ملف عميل جاهز (DST أو PES)، وبعدها تقدر تكبّره أو تصغّره أو تلفّه، والتصدير بيعيد حساب الغرز على المقاس الجديد.</div>' +
      '<input id="impFile" type="file" accept=".dst,.pes,application/octet-stream" />' +
      '<div class="hint" id="impInfo"></div>' +
      '<div class="row"><label style="flex:1">العرض (مم)<input id="impW" type="number" value="100" min="1" step="1" inputmode="numeric" /></label>' +
      '<label style="flex:1">الطول (مم)<input id="impH" type="number" value="100" min="1" step="1" inputmode="numeric" /></label></div>' +
      '<label class="hl-chk" style="margin-top:8px"><input type="checkbox" id="impLock" checked> حافظ على النسبة</label>' +
      '<button class="btn wide gold" id="impGo" type="button">حط الملف على التصميم</button>';
    var parsed = null;
    el('impFile').onchange = function (ev) {
      var f = ev.target.files && ev.target.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          parsed = /\.pes$/i.test(f.name) ? parsePES(rd.result) : parseDST(rd.result);
          if (!parsed.stitches.length) throw new Error('مفيش غرز في الملف');
          var b = [1e9, 1e9, -1e9, -1e9];
          parsed.stitches.forEach(function (p) { if (p.x < b[0]) b[0] = p.x; if (p.y < b[1]) b[1] = p.y; if (p.x > b[2]) b[2] = p.x; if (p.y > b[3]) b[3] = p.y; });
          parsed.w = Math.max(1, b[2] - b[0]); parsed.h = Math.max(1, b[3] - b[1]);
          parsed.name = f.name;
          el('impW').value = Math.round(parsed.w); el('impH').value = Math.round(parsed.h);
          el('impInfo').textContent = f.name + ': ' + parsed.stitches.length.toLocaleString('en-US') + ' غرزة، ' +
            parsed.jumps + ' قفزة، ' + parsed.colors + ' تغيير لون، المقاس ' + Math.round(parsed.w) + '×' + Math.round(parsed.h) + ' مم.';
        } catch (e) {
          parsed = null;
          el('impInfo').textContent = 'مش قادر أقرا الملف: ' + (e.message || e) + ' — جرّب ملف DST.';
        }
      };
      rd.readAsArrayBuffer(f);
    };
    el('impW').oninput = function () { if (parsed && el('impLock').checked) el('impH').value = Math.round(+el('impW').value * parsed.h / parsed.w); };
    el('impGo').onclick = function () {
      if (!parsed) { toast('اختار ملف الأول'); return; }
      var t = T(); if (!t) return;
      var hp = t.hoop();
      t.pushUndo();
      t.O.push({
        type: 'import', raw: parsed.stitches, x: hp.w / 2, y: hp.h / 2,
        w: +el('impW').value || parsed.w, h: +el('impH').value || parsed.h,
        rot: 0, color: t.PAL[8], stitch: 'import', name: parsed.name
      });
      t.sel = t.O.length - 1;
      t.refresh();
      if (el('xw')) el('xw').classList.remove('on');
      toast('الملف اتحط على التصميم — كبّره أو لفّه من المقابض، والتصدير بيعيد حساب الغرز');
    };
  }

  /* ---------- ٣) أسماء بالجملة + ملف ZIP ---------- */
  var CRC_T = (function () { var t = [], c, n, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xFFFFFFFF, i; for (i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zipStore(files) {
    var chunks = [], central = [], offset = 0;
    function u16(v) { return [v & 0xFF, (v >>> 8) & 0xFF]; }
    function u32(v) { return [v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF]; }
    files.forEach(function (f) {
      var nameB = new TextEncoder().encode(f.name);
      var crc = crc32(f.data);
      var local = [].concat([0x50, 0x4b, 0x03, 0x04], u16(20), u16(0), u16(0), u16(0), u16(0), u32(crc), u32(f.data.length), u32(f.data.length), u16(nameB.length), u16(0));
      chunks.push(new Uint8Array(local), nameB, f.data);
      central.push({ nameB: nameB, crc: crc, size: f.data.length, off: offset });
      offset += local.length + nameB.length + f.data.length;
    });
    var cdStart = offset, cd = [];
    central.forEach(function (c) {
      var h = [].concat([0x50, 0x4b, 0x01, 0x02], u16(20), u16(20), u16(0), u16(0), u16(0), u16(0), u32(c.crc), u32(c.size), u32(c.size), u16(c.nameB.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(c.off));
      cd.push(new Uint8Array(h), c.nameB);
      offset += h.length + c.nameB.length;
    });
    var end = new Uint8Array([].concat([0x50, 0x4b, 0x05, 0x06], u16(0), u16(0), u16(central.length), u16(central.length), u32(offset - cdStart), u32(cdStart), u16(0)));
    var all = chunks.concat(cd, [end]);
    var total = all.reduce(function (a, b) { return a + b.length; }, 0);
    var out = new Uint8Array(total), p = 0;
    all.forEach(function (a) { out.set(a, p); p += a.length; });
    return out;
  }

  /* اسم ملف الماكينة: 8 حروف لاتينية كبيرة بحد أقصى (8.3) */
  var AR2LAT={'ا':'A','أ':'A','إ':'E','آ':'A','ب':'B','ت':'T','ث':'TH','ج':'J','ح':'H','خ':'KH','د':'D','ذ':'DH','ر':'R','ز':'Z','س':'S','ش':'SH','ص':'S','ض':'D','ط':'T','ظ':'Z','ع':'A','غ':'GH','ف':'F','ق':'Q','ك':'K','ل':'L','م':'M','ن':'N','ه':'H','ة':'H','و':'W','ؤ':'O','ي':'Y','ئ':'E','ى':'A','ء':'','\u064B':'','\u064C':'','\u064D':'','\u064E':'','\u064F':'','\u0650':'','\u0651':'','\u0652':'','\u0640':''};
  var NAME8={'محمد':'MOHAMED','أحمد':'AHMED','احمد':'AHMED','محمود':'MAHMOUD','مصطفى':'MOSTAFA','مصطفي':'MOSTAFA','إبراهيم':'IBRAHIM','ابراهيم':'IBRAHIM','علي':'ALI','على':'ALI','عمر':'OMAR','خالد':'KHALED','حسن':'HASSAN','حسين':'HUSSEIN','يوسف':'YOUSEF','كريم':'KARIM','سارة':'SARA','ساره':'SARA','فاطمة':'FATMA','فاطمه':'FATMA','مريم':'MARIAM','نورة':'NOURA','نوره':'NOURA','نور':'NOUR','هدى':'HODA','آية':'AYA','اية':'AYA','دعاء':'DOAA','منى':'MONA','رنا':'RANA','سلمى':'SALMA','ليلى':'LAYLA','زينب':'ZEINAB','شيماء':'SHIMAA','إيمان':'EMAN','ايمان':'EMAN','عبدالله':'ABDULLAH','عبد الله':'ABDALLAH','أنس':'ANAS','انس':'ANAS','بلال':'BILAL','سامي':'SAMI','طارق':'TAREK','ياسين':'YASSIN','إسلام':'ESLAM','اسلام':'ESLAM','مروة':'MARWA','هبة':'HEBA','نهى':'NOHA','أمل':'AMAL','امل':'AMAL','ريم':'REEM','دينا':'DINA','ياسمين':'YASMIN','خديجة':'KHADIJA','عائشة':'AISHA','رقية':'ROQAYA','ملك':'MALAK','جنى':'JANA','حنين':'HANIN','شهد':'SHAHED','بسنت':'BASANT','مي':'MAI','سما':'SAMA'};
  function nameToDos(src){
    var raw=String(src==null?'':src).trim();
    var clean=raw.replace(/[\u064B-\u0652\u0640]/g,'');
    if(NAME8[clean])return NAME8[clean];
    var first=clean.split(/\s+/)[0]||clean;
    if(NAME8[first])return NAME8[first];
    var full=AR2LATs(clean), fw=AR2LATs(first);
    if(full.length<=8&&full.length>0)return full;
    if(fw.length>0)return fw.slice(0,8);
    return '';
  }
  function AR2LATs(s){
    var out='';
    for(var i=0;i<s.length;i++){var c=s.charAt(i);out+=(AR2LAT[c]!==undefined?AR2LAT[c]:c);}
    return out.toUpperCase().replace(/[^A-Z0-9]/g,'');
  }
  
  function tzLatin(src){ return nameToDos(src); }

  function bulkNames() {
    var body = win('دفعات الأسماء');
    body.innerHTML = '<div class="hint">كل اسم في سطر لوحده (أو مفصول بفاصلة). هياخد التصميم الحالي ويغيّر الاسم بس، ويطلع لكل اسم ملف DST + ورقة إنتاج فيها الغرز والمقاس والسعر + ورقة الخيوط — كلهم في ZIP واحد.</div>' +
      '<textarea id="bnList" rows="8" style="width:100%;box-sizing:border-box;background:#16233c;color:#eef3ef;border:1px solid #2a3a58;border-radius:10px;padding:10px;font:inherit" placeholder="محمد&#10;إبراهيم&#10;فاطمة"></textarea>' +
      '<div class="hint" id="bnInfo"></div>' +
      '<button class="btn wide gold" id="bnGo" type="button">اعمل الملفات</button>' +
      '<div id="bnPrev"></div>';
    function nameList() {
      return el('bnList').value.split(/[\n,،]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    }
    function rate() { var r = parseFloat(localStorage.getItem('tz_rate')); return isFinite(r) && r > 0 ? r : 10; }
    function money2(n) { return (Math.round(n * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
    function boundsOf(blocks) {
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n = 0;
      (blocks || []).forEach(function (bl) { (bl.stitches || []).forEach(function (s) {
        if (s.x < x0) x0 = s.x; if (s.x > x1) x1 = s.x;
        if (s.y < y0) y0 = s.y; if (s.y > y1) y1 = s.y; n++;
      }); });
      return n ? { w: x1 - x0, h: y1 - y0 } : null;
    }
    el('bnList').oninput = function () { el('bnInfo').textContent = nameList().length + ' اسم'; };
    el('bnGo').onclick = function () {
      var t = T(); if (!t) return;
      var names = nameList();
      if (!names.length) { toast('الصق الأسماء الأول'); return; }
      var txtObj = null;
      for (var i = 0; i < t.O.length; i++) { if (t.O[i].type === 'text' && !t.O[i].role) { txtObj = t.O[i]; break; } }
      if (!txtObj) {
        var hp = t.hoop ? t.hoop() : { w: 300, h: 300 };
        txtObj = { type: 'text', text: names[0], x: Math.round(hp.w / 2), y: Math.round(hp.h / 2), w: Math.round(hp.w * 0.5), h: Math.round(hp.h * 0.13), rot: 0, color: '#000000', stitch: 'fill', density: 0.45, angle: 45 };
        t.O.push(txtObj); t.refresh();
      }
      var oldText = txtObj.text, files = [], rows = [], done = 0, failed = [];
      var rt = rate();
      try {
        var used = {};
        names.forEach(function (nm, idx) {
          txtObj.text = nm; txtObj.letters = {};
          var r = t.draw();
          if (!r || !r.total) { failed.push(nm); return; }
          var base = (tzLatin(nm) || ('NAME' + (idx + 1))).slice(0, 8);
          var uniq = base, n2 = 1;
          while (used[uniq]) { uniq = base.slice(0, 6) + (n2++); }
          used[uniq] = 1;
          var bytes = Emb.toDST(r.blocks, uniq);
          files.push({ name: uniq + '.DST', data: new Uint8Array(bytes) });
          var bb = boundsOf(r.blocks) || { w: 0, h: 0 };
          rows.push({ name: nm, file: uniq + '.DST', stitches: r.total, w: bb.w, h: bb.h, price: r.total / 1000 * rt });
          done++;
        });
      } catch (e) { failed.push('خطأ: ' + e.message); }
      txtObj.text = oldText;
      t.refresh();
      if (!files.length) { toast('مفيش ملفات اتولدت'); return; }
      var totSt = rows.reduce(function (a, r) { return a + r.stitches; }, 0);
      var totPr = rows.reduce(function (a, r) { return a + r.price; }, 0);
      var csv = ['name,file,stitches,width_mm,height_mm,price_sar'];
      rows.forEach(function (r) {
        csv.push([r.name, r.file, r.stitches, Math.round(r.w * 10) / 10, Math.round(r.h * 10) / 10, Math.round(r.price * 100) / 100].join(','));
      });
      csv.push(['الإجمالي', rows.length + ' اسم', totSt, '', '', Math.round(totPr * 100) / 100].join(','));
      var enc = new TextEncoder();
      files.push({ name: 'production-sheet.csv', data: enc.encode(csv.join('\n')) });
      try {
        if (window.TZSheet) {
          var sh = window.TZSheet.collect();
          if (sh && sh.rows && sh.rows.length) files.push({ name: 'thread-sheet.txt', data: enc.encode(window.TZSheet.toText(sh)) });
        }
      } catch (e) { }
      var zip = zipStore(files);
      (window.TZ && window.TZ.download ? window.TZ.download : function () { })(zip, 'names-' + names.length + '-' + new Date().toISOString().slice(0, 10) + '.zip');
      el('bnPrev').innerHTML = '<div class="hint" style="margin-top:10px">الورقة اللي جوه الـZIP:</div>' +
        '<table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr>' +
        '<th style="text-align:right;border-bottom:1px solid #26375a;padding:5px">الاسم</th>' +
        '<th style="text-align:right;border-bottom:1px solid #26375a;padding:5px">غرز</th>' +
        '<th style="text-align:right;border-bottom:1px solid #26375a;padding:5px">مقاس مم</th>' +
        '<th style="text-align:right;border-bottom:1px solid #26375a;padding:5px">السعر</th></tr></thead><tbody>' +
        rows.map(function (r) {
          return '<tr><td style="padding:5px;border-bottom:1px solid #1c2942">' + esc(r.name) + '</td>' +
            '<td style="padding:5px;border-bottom:1px solid #1c2942">' + r.stitches.toLocaleString('en-US') + '</td>' +
            '<td style="padding:5px;border-bottom:1px solid #1c2942">' + (Math.round(r.w * 10) / 10) + '×' + (Math.round(r.h * 10) / 10) + '</td>' +
            '<td style="padding:5px;border-bottom:1px solid #1c2942">' + money2(r.price) + ' ر.س</td></tr>';
        }).join('') +
        '</tbody><tfoot><tr><td style="padding:6px;font-weight:800;color:#e3c766">الإجمالي</td>' +
        '<td style="padding:6px;font-weight:800;color:#e3c766">' + totSt.toLocaleString('en-US') + '</td><td></td>' +
        '<td style="padding:6px;font-weight:800;color:#e3c766">' + money2(totPr) + ' ر.س</td></tr></tfoot></table>' +
        '<div class="hint">سعر الألف غرزة المستخدم: ' + rt + ' ر.س — يتغيّر من سجل الطلبات.</div>';
      toast('اتعمل ' + done + ' ملف DST + ورقة إنتاج + ورقة خيوط في ZIP' + (failed.length ? ' — فشل: ' + failed.length : ''));
    };
  }

  function menu() {
    var body = win('أدوات التطريز');
    var items = [['دروس قصيرة (دقيقة لكل أداة)', function () { if (window.TZ8) window.TZ8.open(); }], ['الصلاحيات (مدير / عامل)', function () { if (window.TZ7) window.TZ7.open(); }], ['رسم حر بالقلم', function () { if (window.TZ6) window.TZ6.open(); }], ['استيراد ملف عميل (DST/PES/JEF/EXP/VP3)', function () { if (window.TZ5) window.TZ5.open(); }], ['تقسيم على أكتر من إطار', function () { if (window.TZ4) window.TZ4.open('split'); }], ['تقارير إنتاج (الشهر)', function () { if (window.TZ4) window.TZ4.open('reports'); }], ['أرشيف بالعميل', function () { if (window.TZ4) window.TZ4.open('clients'); }], ['إرسال للماكينة (فلاشة / مشاركة)', function () { if (window.TZ4) window.TZ4.open('send'); }], ['تقليل الألوان (عدد الإبر)', function () { if (window.TZ3) window.TZ3.open('colors'); }], ['إصلاح الملف (تنظيف الغرز)', function () { if (window.TZ3) window.TZ3.open('repair'); }], ['مونوجرام (إطار + حروف)', function () { if (window.TZ3) window.TZ3.open('mono'); }], ['الباترن والتكرار', function () { if (window.TZ3) window.TZ3.open('pattern'); }], ['مخزون الخيوط', invOpen], ['معاينة على القماش', fabricPreview], ['تصدير صورة PNG بدقة عالية', hires], ['مكتبة التصاميم', libOpen], ['قوالب المناسبات', templates], ['القماش وتعويض الشد', fabricTool], ['استيراد ملف DST/PES', importStitch], ['أسماء بالجملة', bulkNames], ['ورقة الخيوط (ألوان ← بكرة ← إبرة)', function () { if (window.TZSheet) window.TZSheet.open(); }], ['التكلفة والسعر', function () { if (window.TZW) window.TZW.open('cost'); }], ['التحجيم الذكي', function () { if (window.TZW) window.TZW.open('resize'); }], ['الصيغ (DST / EXP)', function () { if (window.TZW) window.TZW.open('formats'); }], ['الأبليك', function () { if (window.TZW) window.TZW.open('applique'); }], ['وضع الورشة (طابور + مؤقت)', function () { if (window.TZB) window.TZB.open('workshop'); }], ['متجر التصاميم', function () { if (window.TZB) window.TZB.open('shop'); }], ['كتالوج PDF', function () { if (window.TZB) window.TZB.open('catalog'); }], ['الاشتراك', function () { if (window.TZB) window.TZB.open('sub'); }], ['QR للتصميم', function () { if (window.TZB) window.TZB.open('qr'); }], ['إشعار العميل (واتساب)', function () { if (window.TZB) window.TZB.open('notify'); }], ['اللغة / Language', function () { if (window.TZB) window.TZB.open('lang'); }]];
    if (window.TZ7 && window.TZ7.isWorker()) {
      var blocked = ['تقارير إنتاج (الشهر)', 'أرشيف بالعميل', 'التكلفة والسعر', 'متجر التصاميم', 'الاشتراك', 'كتالوج PDF', 'الصيغ (DST / EXP)'];
      items = items.filter(function (p) { return blocked.indexOf(p[0]) < 0; });
    }
    body.innerHTML = '<div class="hint">كل أداة بتفتح لوحدها — اقفلها وارجع للتصميم.</div>' +
      items.map(function (p, i) { return '<div class="xi"><div class="t">' + p[0] + '</div><div class="acts"><button data-x="' + i + '" type="button">افتح</button></div></div>'; }).join('');
    body.querySelectorAll('[data-x]').forEach(function (b) {
      b.onclick = function () { var it = items[+b.getAttribute('data-x')]; if (el('xw')) el('xw').classList.remove('on'); setTimeout(it[1], 30); };
    });
  }
  window.TZMakeZip=zipStore;
  function dock() {
    if (el('xdk') || !window.TZ) return;
    var d = document.createElement('div'); d.id = 'xdk';
    var b = document.createElement('button'); b.type = 'button'; b.textContent = 'أدوات'; b.onclick = menu; d.appendChild(b);
    document.body.appendChild(d);
  }
  function invOpen() { win('مخزون الخيوط'); invRender(); }

  window.TZEXTRA = { parseDST: parseDST, parsePES: parsePES, importStitch: importStitch, fabric: fabricTool };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', dock); else setTimeout(dock, 400);
  setTimeout(dock, 1500);
})();
