/* Client-portal helpers: uploads and the compliance report download. */
window.Portal = (function (P) {
  if (!P || !P.user) return {};
  var S = P.state, esc = P.esc;
  var CID = 'acme';

  function save(files, reqId, tag) {
    var r = reqId && P.data.REQUESTS.filter(function (x) { return x.id === reqId; })[0];
    Array.prototype.forEach.call(files, function (f) {
      S.addUpload({ client: CID, name: f.name, size: P.fileSize(f.size), tag: r ? r.t.split(' — ')[0] : (tag || 'Other'), byName: 'Client portal', req: r ? r.id : null });
    });
    var label = r ? r.t : files.length + ' file' + (files.length > 1 ? 's' : '');
    S.event({ forCa: true, byClient: true, icon: 'upload', text: 'Client (Acme) uploaded ' + (r ? r.t : files.length + ' document' + (files.length > 1 ? 's' : '')), sub: 'via client portal' });
    P.toast('Uploaded: ' + label + ' — your CA has been notified');
  }

  // Ask which request a file is for, then save.
  function classify(files, done) {
    var open = S.openRequests(CID);
    P.modal({
      title: 'What are you uploading?',
      body: '<div class="muted" style="font-size:12.5px;margin-bottom:12px">' + files.length + ' file' + (files.length > 1 ? 's' : '') + ': ' + Array.prototype.map.call(files, function (f) { return '<b>' + esc(f.name) + '</b>'; }).join(', ') + '</div>' +
        open.map(function (r, i) { return '<label class="row" style="padding:10px 0;cursor:pointer"><input type="radio" name="what" value="' + r.id + '"' + (i === 0 ? ' checked' : '') + '><div class="grow"><div class="t">' + esc(r.t) + '</div><div class="d">Requested by your CA</div></div></label>'; }).join('') +
        '<label class="row" style="padding:10px 0;cursor:pointer"><input type="radio" name="what" value=""' + (open.length ? '' : ' checked') + '><div class="grow"><div class="t">Something else</div><div class="d">Invoices, notices, letters…</div></div></label>' +
        '<p class="subtle" style="font-size:11.5px;margin:10px 0 0">Demo: only the file name and size are kept, in this browser. The file itself is not uploaded anywhere.</p>',
      foot: '<button class="btn btn-white" data-close>Cancel</button><button class="btn btn-indigo" id="ok">Upload</button>',
      onOpen: function (m, close) { m.querySelector('#ok').onclick = function () { var v = (m.querySelector('[name=what]:checked') || {}).value; save(files, v || null); close(); if (done) done(); }; }
    });
  }

  function pick(reqId, done) {
    var i = document.createElement('input'); i.type = 'file'; i.multiple = true;
    i.onchange = function () { if (i.files.length) { save(i.files, reqId); if (done) done(); } };
    i.click();
  }

  function dropzone(zone, input, done) {
    if (!zone) return;
    input.onchange = function () { if (input.files.length) classify(input.files, done); };
    zone.addEventListener('dragover', function (e) { e.preventDefault(); zone.classList.add('over'); });
    zone.addEventListener('dragleave', function () { zone.classList.remove('over'); });
    zone.addEventListener('drop', function (e) { e.preventDefault(); zone.classList.remove('over'); if (e.dataTransfer.files.length) classify(e.dataTransfer.files, done); });
  }

  function report() {
    var D = P.data, rows = [['Type', 'Item', 'Date', 'Status / reference', 'Amount (INR)']];
    D.FILINGS.forEach(function (f) { rows.push(['Filed', f.t, f.on, f.ref, f.amt || '']); });
    D.PORTAL_UPCOMING.forEach(function (u) { rows.push(['Upcoming', u.t, P.fmt(u.d, true), u.st[0], '']); });
    S.openRequests(CID).forEach(function (r) { rows.push(['Pending from you', r.t, 'asked ' + r.asked, r.why, '']); });
    var csv = rows.map(function (r) { return r.map(function (c) { c = String(c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
    a.download = 'Acme-Textiles-compliance-report-Nov-2026.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    P.toast('Compliance report downloaded (CSV)');
  }

  return { pick: pick, dropzone: dropzone, classify: classify, report: report };
})(window.Practice);
