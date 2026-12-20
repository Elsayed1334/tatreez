/* طرّز — سجل الطلبات والقسيمة والسعر (orders.js v1) */
(function () {
  var KEY = 'tz_orders', RKEY = 'tz_rate';
  function el(id) { return document.getElementById(id); }
  function download(bytes, name) {
    function b64(b) { var CH = 0x8000, s = '', i; for (i = 0; i < b.length; i += CH) { s += String.fromCharCode.apply(null, b.subarray ? b.subarray(i, i + CH) : Array.prototype.slice.call(b, i, i + CH)); } return btoa(s); }
    try { if (window.Android && window.Android.saveFileB64) { window.Android.saveFileB64(name, b64(bytes), 'application/octet-stream'); return; } } catch (e) { }
    var blob = new Blob([bytes], { type: 'application/octet-stream' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  function orders() { try { return JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { return []; } }
  function saveOrders(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { } }
  function rate() { var r = parseFloat(localStorage.getItem(RKEY)); return isFinite(r) && r > 0 ? r : 10; }
  function money(n) { return (Math.round(n * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function stitchesNow() {
    try { var r = window.draw ? window.draw() : null; return r && r.total ? r.total : 0; } catch (e) { return 0; }
  }
  function minutes(st) { var spm = 700; return Math.max(1, Math.round(st / spm)); }

  var css = '' +
    '#ordBtn{position:fixed;inset-inline-start:12px;bottom:86px;z-index:60;background:#c9a227;color:#101820;border:0;border-radius:14px;padding:11px 14px;font:800 14px/1 system-ui,"Segoe UI",Tahoma;box-shadow:0 6px 18px rgba(0,0,0,.35);cursor:pointer}' +
    '#ordWrap{position:fixed;inset:0;z-index:70;background:rgba(6,10,18,.72);display:none;align-items:flex-end;justify-content:center}' +
    '#ordWrap.on{display:flex}' +
    '#ordPanel{background:#0f1a30;color:#eef3ef;width:100%;max-width:520px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 14px 22px;font:14px/1.6 system-ui,"Segoe UI",Tahoma;direction:rtl}' +
    '#ordPanel h3{margin:2px 0 10px;font-size:16px;color:#e3c766}' +
    '#ordPanel label{display:block;margin:8px 0 3px;font-size:12.5px;color:#b9c4cf}' +
    '#ordPanel input,#ordPanel select{width:100%;box-sizing:border-box;background:#16233c;color:#eef3ef;border:1px solid #2a3a58;border-radius:10px;padding:9px 10px;font:inherit}' +
    '#ordPanel .row{display:flex;gap:8px}#ordPanel .row>*{flex:1}' +
    '#ordPanel .btn{background:#175c54;color:#fff;border:0;border-radius:11px;padding:11px 12px;font:800 13.5px/1 inherit;margin-top:10px;cursor:pointer}' +
    '#ordPanel .btn.gold{background:#c9a227;color:#101820}' +
    '#ordPanel .btn.ghost{background:#22314e}' +
    '#ordPanel .btn.wide{width:100%}' +
    '.ordItem{background:#16233c;border:1px solid #26375a;border-radius:12px;padding:10px;margin-top:9px}' +
    '.ordItem .t{font-weight:800;color:#e3c766}' +
    '.ordItem .m{font-size:12.5px;color:#b9c4cf}' +
    '.ordItem .acts{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}' +
    '.ordItem .acts button{background:#22314e;color:#dbe4ee;border:0;border-radius:9px;padding:7px 9px;font:700 12px/1 inherit;cursor:pointer}' +
    '.ordItem .acts button.del{background:#5a2230}' +
    '#ordClose{position:sticky;top:0;float:left;background:#22314e;color:#dbe4ee;border:0;border-radius:10px;padding:8px 11px;font:800 13px/1 inherit;cursor:pointer}';

  function inject() {
    if (el('ordBtn')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var b = document.createElement('button'); b.id = 'ordBtn'; b.type = 'button'; b.textContent = 'الطلبات';
    b.onclick = open; document.body.appendChild(b);
    var w = document.createElement('div'); w.id = 'ordWrap';
    w.onclick = function (e) { if (e.target === w) close(); };
    w.innerHTML = '<div id="ordPanel">' +
      '<button id="ordClose" type="button">إغلاق</button>' +
      '<h3>سجل الطلبات والقسيمة</h3>' +
      '<label>اسم العميل</label><input id="ordCust" placeholder="مثال: أم خالد">' +
      '<label>اسم التصميم</label><input id="ordDesign" placeholder="اسم التصميم">' +
      '<div class="row"><div><label>عدد الغرز</label><input id="ordSt" type="number" min="0" step="1"></div>' +
      '<div><label>سعر الألف غرزة</label><input id="ordRate" type="number" min="0" step="0.5"></div></div>' +
      '<div class="row"><div><label>السعر</label><input id="ordPrice" readonly></div>' +
      '<div><label>وقت الماكينة (دقيقة)</label><input id="ordMin" readonly></div></div>' +
      '<div class="row"><div><label>تاريخ التسليم</label><input id="ordDue" type="date"></div>' +
      '<div><label>الحالة</label><select id="ordStatus"><option>جديد</option><option>شغّال</option><option>خلص</option><option>اتسلّم</option></select></div></div>' +
      '<button class="btn wide" id="ordRefresh" type="button">اقرأ عدد الغرز من التصميم الحالي</button>' +
      '<button class="btn gold wide" id="ordSave" type="button">حفظ الطلب</button>' +
      '<button class="btn wide" id="ordDst" type="button">تنزيل DST باسم العميل والتاريخ</button>' +
      '<button class="btn ghost wide" id="ordSlip" type="button">قسيمة PNG للعميل</button>' +
      '<h3 style="margin-top:16px">الطلبات المحفوظة</h3><div id="ordList"></div>' +
      '</div>';
    document.body.appendChild(w);
    el('ordRate').value = rate();
    el('ordDue').value = today();
    el('ordRate').oninput = recalc; el('ordSt').oninput = recalc;
    el('ordRefresh').onclick = function () { el('ordSt').value = stitchesNow() || ''; recalc(); };
    el('ordSave').onclick = save;
    el('ordDst').onclick = dlDst;
    el('ordSlip').onclick = slip;
  }

  function recalc() {
    var st = parseFloat(el('ordSt').value) || 0, r = parseFloat(el('ordRate').value) || 0;
    el('ordPrice').value = money(st / 1000 * r) + ' ر.س';
    el('ordMin').value = minutes(st);
    try { localStorage.setItem(RKEY, String(r)); } catch (e) { }
  }

  function open() {
    inject();
    el('ordWrap').classList.add('on');
    var pn = el('pname') ? (el('pname').value || '').trim() : '';
    if (pn && pn !== 'تصميم جديد') el('ordDesign').value = pn;
    if (!el('ordSt').value) el('ordSt').value = stitchesNow() || '';
    recalc(); renderList();
  }
  function close() { var w = el('ordWrap'); if (w) w.classList.remove('on'); }

  function save() {
    var o = {
      id: 'o' + Date.now(),
      cust: (el('ordCust').value || '').trim(),
      design: (el('ordDesign').value || '').trim(),
      st: parseFloat(el('ordSt').value) || 0,
      rate: parseFloat(el('ordRate').value) || 0,
      due: el('ordDue').value || '',
      status: el('ordStatus').value,
      created: today()
    };
    if (!o.cust) { alert('اكتب اسم العميل الأول'); return; }
    o.price = o.st / 1000 * o.rate;
    var a = orders(); a.unshift(o); saveOrders(a);
    renderList();
    el('warn') && (el('warn').textContent = 'تم حفظ طلب ' + o.cust + ' — ' + money(o.price) + ' ر.س');
  }

  function fileBase(o) {
    var name = (o.cust + '-' + (o.design || 'تصميم') + '-' + (o.due || o.created || today()));
    return name.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '_');
  }

  function dlDst() {
    var cust = (el('ordCust').value || '').trim() || 'عميل';
    var design = (el('ordDesign').value || '').trim() || 'تصميم';
    var due = el('ordDue').value || today();
    try {
      var TZ = window.TZ;
      if (!TZ || !TZ.draw || !TZ.loadAllFonts || !window.Emb) { alert('افتح التصميم الأول'); return; }
      TZ.loadAllFonts(function () {
        var r = TZ.draw();
        if (!r || !r.total) { alert('مفيش عناصر في التصميم'); return; }
        var bytes = Emb.toDST(r.blocks, design);
        var base = (cust + '-' + design + '-' + due).replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '_');
        download(bytes, base + '.dst');
        el('warn') && (el('warn').textContent = 'نزل الملف: ' + base + '.dst');
      });
    } catch (e) { alert('مش قادر ينزّل DST: ' + e.message); }
  }

  function slip() {
    var cust = (el('ordCust').value || '').trim() || 'عميل';
    var design = (el('ordDesign').value || '').trim() || 'تصميم';
    var st = parseFloat(el('ordSt').value) || 0, r = parseFloat(el('ordRate').value) || 0;
    var price = st / 1000 * r;
    var W = 900, H = 1400, c = document.createElement('canvas');
    c.width = W; c.height = H;
    var x = c.getContext('2d');
    x.fillStyle = '#0f1a30'; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#c9a227'; x.lineWidth = 10; x.strokeRect(28, 28, W - 56, H - 56);
    x.fillStyle = '#e3c766'; x.textAlign = 'center';
    x.font = '800 64px system-ui,Tahoma'; x.fillText('طرّز', W / 2, 150);
    x.font = '600 30px system-ui,Tahoma'; x.fillStyle = '#b9c4cf'; x.fillText('قسيمة طلب تطريز', W / 2, 205);
    x.textAlign = 'right'; x.fillStyle = '#eef3ef'; x.font = '600 34px system-ui,Tahoma';
    var rows = [
      ['العميل', cust],
      ['التصميم', design],
      ['عدد الغرز', st.toLocaleString('en-US')],
      ['وقت الماكينة', minutes(st) + ' دقيقة'],
      ['سعر الألف غرزة', money(r) + ' ر.س'],
      ['الإجمالي', money(price) + ' ر.س'],
      ['تاريخ التسليم', el('ordDue').value || '-'],
      ['الحالة', el('ordStatus').value]
    ];
    var y = 300;
    rows.forEach(function (rw) {
      x.fillStyle = '#b9c4cf'; x.font = '500 28px system-ui,Tahoma'; x.fillText(rw[0], W - 80, y);
      x.fillStyle = '#eef3ef'; x.font = '800 34px system-ui,Tahoma'; x.fillText(String(rw[1]), W - 340, y);
      y += 78;
    });
    /* كود QR على القسيمة: بيانات الطلب كاملة */
    var ref = 'TZ-' + today().replace(/-/g, '') + '-' + String(Math.round(st)).slice(0, 5);
    /* نص الكود بالإنجليزي والأرقام بس — عشان يتقرا على أي موبايل من غير مشاكل ترميز */
    var qrText = ref + ' | stitches ' + Math.round(st) + ' | ' + money(price) + ' SAR | due ' + (el('ordDue').value || '-');
    var qr = (window.TZQR ? window.TZQR(qrText, 280) : null);
    if (qr) {
      x.fillStyle = '#ffffff'; x.fillRect(58, 1010, 284, 284);
      x.drawImage(qr, 60, 1012, 280, 280);
      x.textAlign = 'right'; x.fillStyle = '#b9c4cf'; x.font = '600 26px system-ui,Tahoma';
      x.fillText('كود المتابعة', W - 90, 1060);
      x.fillStyle = '#e3c766'; x.font = '800 34px system-ui,Tahoma';
      x.fillText(ref, W - 90, 1110);
      x.fillStyle = '#8fa0b3'; x.font = '500 22px system-ui,Tahoma';
      x.fillText('امسح الكود بيطلع لك بيانات الطلب', W - 90, 1160);
    }
    x.fillStyle = '#8fa0b3'; x.font = '500 24px system-ui,Tahoma'; x.textAlign = 'center';
    x.fillText('تاريخ الإصدار: ' + today(), W / 2, H - 60);
    c.toBlob(function (b) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = 'قسيمة-' + cust.replace(/\s+/g, '_') + '.png';
      a.click();
    });
  }

  function renderList() {
    var box = el('ordList'); if (!box) return;
    var a = orders();
    if (!a.length) { box.innerHTML = '<div class="m" style="color:#8fa0b3">مفيش طلبات محفوظة بعد.</div>'; return; }
    box.innerHTML = a.map(function (o) {
      return '<div class="ordItem"><div class="t">' + esc(o.cust) + ' — ' + esc(o.design || '') + '</div>' +
        '<div class="m">' + (o.st || 0).toLocaleString('en-US') + ' غرزة · ' + money(o.price || 0) + ' ر.س · تسليم ' + esc(o.due || '-') + ' · ' + esc(o.status) + '</div>' +
        '<div class="acts"><button data-act="st" data-id="' + o.id + '">تغيير الحالة</button>' +
        '<button data-act="dst" data-id="' + o.id + '">DST</button>' +
        '<button data-act="del" data-id="' + o.id + '" class="del">حذف</button></div></div>';
    }).join('');
    box.onclick = function (e) {
      var b = e.target.closest ? e.target.closest('button[data-act]') : null; if (!b) return;
      var id = b.getAttribute('data-id'), act = b.getAttribute('data-act');
      var arr = orders(), i = arr.findIndex(function (o) { return o.id === id; });
      if (i < 0) return;
      if (act === 'del') { if (!confirm('تحذف طلب ' + arr[i].cust + '؟')) return; arr.splice(i, 1); saveOrders(arr); renderList(); return; }
      if (act === 'st') {
        var order = ['جديد', 'شغّال', 'خلص', 'اتسلّم'];
        arr[i].status = order[(order.indexOf(arr[i].status) + 1) % order.length];
        saveOrders(arr); renderList(); return;
      }
      if (act === 'dst') {
        el('ordCust').value = arr[i].cust; el('ordDesign').value = arr[i].design || '';
        el('ordSt').value = arr[i].st || ''; el('ordRate').value = arr[i].rate || rate();
        el('ordDue').value = arr[i].due || today(); recalc(); dlDst();
      }
    };
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inject); else inject();
  window.TZOrders = { open: open, orders: orders };
})();
