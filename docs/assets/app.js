/* Docker CA — demo app runtime: auth, sample data, shared state, shell, helpers.
   Everything runs in the browser. Nothing is sent to any server. */
(function () {
  'use strict';
  var SRC = (document.currentScript && document.currentScript.src) || '';
  var BASE = SRC.replace(/assets\/app\.js.*$/, '');           // site root (…/practice-landing/)
  var TODAY = new Date(2026, 10, 28);                          // demo "today": Sat 28 Nov 2026

  /* ================= storage (never throws) ================= */
  function store(kind) {
    try { var s = window[kind]; var k = '__t'; s.setItem(k, k); s.removeItem(k); return s; } catch (e) { return null; }
  }
  var LS = store('localStorage'), SS = store('sessionStorage');
  var mem = {};
  function get(s, k) { try { return s ? s.getItem(k) : (mem[k] || null); } catch (e) { return null; } }
  function set(s, k, v) { try { s ? s.setItem(k, v) : (mem[k] = v); } catch (e) {} }
  function del(s, k) { try { s ? s.removeItem(k) : delete mem[k]; } catch (e) {} }

  /* ================= demo accounts (SHA-256 hashes only) ================= */
  var ACCOUNTS = [
    { id: 'ca-sk', role: 'ca', email: 'krishnan@skca.test',
      pw: '5af149573ca1ceb047b56573ea64ca1885f98305d3e8b87414ef6b9ee14ebcd9',
      name: 'CA S. Krishnan', first: 'Krishnan', initials: 'SK', title: 'Managing Partner', firm: 'S. Krishnan & Co.' },
    { id: 'cl-acme', role: 'client', email: 'ravi@acmetextiles.test', mobile: '9840000000',
      pw: '2b4ca077344591ea68510ca04ee224dcad4b80920db7dbd7a913a233b2d309db',
      otp: 'a8e5afd0bc66da73bc903abc7ef485ff132e5f90c15dc7d4898ba763821ab7e2',
      name: 'Ravi Mehta', first: 'Ravi', initials: 'RM', title: 'Director', client: 'acme', firm: 'S. Krishnan & Co.' }
  ];
  var SKEY = 'practice-session';

  function sha256(text) {
    if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error('Secure context required'));
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    });
  }
  function startSession(acc, remember) {
    var v = JSON.stringify({ id: acc.id, at: Date.now() });
    del(LS, SKEY); del(SS, SKEY);
    set(remember ? LS : SS, SKEY, v);
    // Each CA sign-in starts the demo with all AI Agent suggestions showing again.
    if (acc.role === 'ca' && st) st.clearAiDone();
    return acc;
  }
  var auth = {
    login: function (email, password, remember) {
      email = String(email || '').trim().toLowerCase();
      var acc = ACCOUNTS.filter(function (a) { return a.email === email; })[0];
      return sha256(password).then(function (h) { return acc && acc.pw === h ? startSession(acc, remember) : null; });
    },
    findMobile: function (mobile) {
      var m = String(mobile || '').replace(/\D/g, '').slice(-10);
      return ACCOUNTS.filter(function (a) { return a.mobile && a.mobile === m; })[0] || null;
    },
    loginOtp: function (mobile, code) {
      var acc = auth.findMobile(mobile);
      return sha256(String(code || '').trim()).then(function (h) { return acc && acc.otp === h ? startSession(acc, true) : null; });
    },
    user: function () {
      var raw = get(SS, SKEY) || get(LS, SKEY);
      if (!raw) return null;
      try { var id = JSON.parse(raw).id; } catch (e) { return null; }
      return ACCOUNTS.filter(function (a) { return a.id === id; })[0] || null;
    },
    logout: function () { del(LS, SKEY); del(SS, SKEY); },
    home: function (acc) { return BASE + (acc.role === 'ca' ? 'app/dashboard.html' : 'portal/index.html'); },
    loginUrl: function (role) { return BASE + (role === 'client' ? 'portal/login.html' : 'login.html'); }
  };

  /* ================= sample data ================= */
  var TEAM = [
    { id: 'sk', name: 'CA S. Krishnan', short: 'S. Krishnan', ini: 'SK', c: 'c5', role: 'Partner', email: 'krishnan@skca.test', note: 'ICAI 087211', clients: 'All 128', load: 42, active: 'Just now', mfa: true },
    { id: 'pr', name: 'CA Priya Ramanathan', short: 'Priya R.', ini: 'PR', c: 'c1', role: 'Senior', email: 'priya@skca.test', note: 'ICAI 189455', clients: '42', load: 78, active: '12m ago', mfa: true },
    { id: 'da', name: 'Deepa Anand', short: 'Deepa A.', ini: 'DA', c: 'c4', role: 'Senior', email: 'deepa@skca.test', note: 'CA Final — pending', clients: '36', load: 55, active: '1h ago', mfa: true },
    { id: 'rk', name: 'Rahul Kannan', short: 'Rahul K.', ini: 'RK', c: 'c6', role: 'Preparer', email: 'rahul@skca.test', note: 'Article (IPCC)', clients: '24', load: 88, active: '4h ago', mfa: false },
    { id: 'vm', name: 'Vinay Mohan', short: 'Vinay M.', ini: 'VM', c: 'c3', role: 'Preparer', email: 'vinay@skca.test', note: 'Article (IPCC)', clients: '26', load: 64, active: '22m ago', mfa: true },
    { id: 'as', name: 'Ashwin Srinivasan', short: 'Ashwin S.', ini: 'AS', c: 'c2', role: 'Intern', email: 'ashwin@skca.test', note: 'B.Com intern', clients: '6 (upload-only)', load: 20, active: '3d ago', mfa: true }
  ];

  var CLIENTS = [
    { id: 'acme', name: 'Acme Textiles Pvt Ltd', ini: 'AT', c: 'c2', type: 'Pvt Ltd', sector: 'Textiles', health: 45, state: 'attention', note: '2 docs pending · 1 overdue', owner: 'pr', gstin: '33AABCA1234L1Z5', pan: 'AABCA1234L', cin: 'U17110TN2018PTC012345', since: 'Apr 2022', contact: 'Ravi Mehta', city: 'Tiruppur', services: ['GST', 'TDS', 'ITR', 'ROC', 'Audit'], fee: 18500 },
    { id: 'vivid', name: 'Vivid Interiors LLP', ini: 'VI', c: 'c3', type: 'LLP', sector: 'Interiors', health: 96, state: 'ok', note: 'All up to date', owner: 'da', gstin: '33AAKFV5521M1Z2', pan: 'AAKFV5521M', since: 'Jun 2021', contact: 'Nisha Varghese', city: 'Chennai', services: ['GST', 'TDS', 'ITR'], fee: 12000 },
    { id: 'karthik', name: 'Karthik Mahadevan (HUF)', ini: 'KM', c: 'c4', type: 'HUF', sector: 'Investments', health: 22, state: 'risk', note: '4 docs pending · Reminders ignored', owner: 'rk', pan: 'AAHHK7781Q', since: 'Mar 2023', contact: 'Karthik Mahadevan', city: 'Coimbatore', services: ['ITR', 'Advance tax'], fee: 6500 },
    { id: 'shakti', name: 'Shakti Hotels & Resorts', ini: 'SH', c: 'c1', type: 'Pvt Ltd', sector: 'Hospitality', health: 72, state: 'progress', note: 'Audit in progress · Review pending', owner: 'sk', gstin: '33AAICS9087K1Z9', pan: 'AAICS9087K', since: 'Apr 2020', contact: 'Arvind Shetty', city: 'Ooty', services: ['GST', 'TDS', 'ITR', 'ROC', 'Audit'], fee: 42000 },
    { id: 'sundaram', name: 'Sundaram Auto Components Pvt Ltd', ini: 'SA', c: 'c5', type: 'Pvt Ltd', sector: 'Manufacturing', health: 88, state: 'ok', note: 'GSTR-1 Nov in progress', owner: 'pr', gstin: '33AAECS4410P1Z7', pan: 'AAECS4410P', since: 'Aug 2019', contact: 'R. Sundaram', city: 'Hosur', services: ['GST', 'TDS', 'ITR', 'ROC', 'Audit'], fee: 36000 },
    { id: 'lakshmi', name: 'Lakshmi Pharma Distributors', ini: 'LP', c: 'c6', type: 'Partnership', sector: 'Pharma trading', health: 81, state: 'ok', note: 'Docs received for Nov', owner: 'vm', gstin: '33AAFFL2290H1Z1', pan: 'AAFFL2290H', since: 'Jan 2024', contact: 'G. Lakshmi', city: 'Madurai', services: ['GST', 'TDS', 'ITR'], fee: 9500 },
    { id: 'nilgiri', name: 'Nilgiri Tea Exports LLP', ini: 'NT', c: 'c3', type: 'LLP', sector: 'Exports', health: 67, state: 'progress', note: 'LUT renewal due · 1 doc pending', owner: 'da', gstin: '33AAJFN6623C1Z4', pan: 'AAJFN6623C', since: 'Feb 2022', contact: 'Thomas Mathew', city: 'Coonoor', services: ['GST', 'ITR', 'ROC'], fee: 14000 },
    { id: 'meera', name: 'Dr. Meera Subramanian', ini: 'MS', c: 'c4', type: 'Individual', sector: 'Medical practice', health: 91, state: 'ok', note: 'Advance tax estimate shared', owner: 'vm', pan: 'BQEPS1187F', since: 'Jul 2021', contact: 'Dr. Meera Subramanian', city: 'Chennai', services: ['ITR', 'Advance tax'], fee: 4500 },
    { id: 'coastal', name: 'Coastal Logistics Pvt Ltd', ini: 'CL', c: 'c1', type: 'Pvt Ltd', sector: 'Logistics', health: 58, state: 'attention', note: 'GSTR-2B mismatch · ₹21,640', owner: 'rk', gstin: '33AAGCC3392N1Z8', pan: 'AAGCC3392N', since: 'Sep 2023', contact: 'Imran Basha', city: 'Chennai', services: ['GST', 'TDS', 'ITR', 'ROC'], fee: 16000 },
    { id: 'annapoorna', name: 'Annapoorna Foods', ini: 'AF', c: 'c2', type: 'Partnership', sector: 'Restaurants', health: 84, state: 'ok', note: 'All up to date', owner: 'pr', gstin: '33AAOFA1023B1Z6', pan: 'AAOFA1023B', since: 'May 2022', contact: 'Venkat Raman', city: 'Trichy', services: ['GST', 'TDS', 'ITR'], fee: 8000 },
    { id: 'brightpath', name: 'Brightpath Edtech Pvt Ltd', ini: 'BE', c: 'c5', type: 'Pvt Ltd', sector: 'Education', health: 76, state: 'progress', note: 'ROC MGT-7 due 29 Nov', owner: 'sk', gstin: '29AAKCB8812E1Z3', pan: 'AAKCB8812E', since: 'Dec 2024', contact: 'Ananya Iyer', city: 'Bengaluru', services: ['GST', 'TDS', 'ITR', 'ROC'], fee: 22000 },
    { id: 'rajan', name: 'Rajan & Sons Jewellers', ini: 'RS', c: 'c6', type: 'Proprietorship', sector: 'Retail', health: 63, state: 'attention', note: 'Stock statement pending', owner: 'vm', gstin: '33ABZPR4471K1Z0', pan: 'ABZPR4471K', since: 'Oct 2020', contact: 'M. Rajan', city: 'Salem', services: ['GST', 'ITR'], fee: 7500 }
  ];

  // Firm-wide statutory calendar (aggregated). type drives colour.
  var DEADLINES = [
    { d: '2026-11-07', type: 'TDS', t: 'TDS payment · Oct', who: '14 clients', done: true },
    { d: '2026-11-11', type: 'GST', t: 'GSTR-1 · Oct', who: '42 clients', done: true },
    { d: '2026-11-20', type: 'GST', t: 'GSTR-3B · Oct', who: '41 of 42 filed', done: true },
    { d: '2026-11-20', type: 'GST', t: 'GSTR-3B · Oct · Acme Textiles', who: 'Docs awaited · Priya', client: 'acme', overdue: true },
    { d: '2026-11-29', type: 'ROC', t: 'MGT-7 annual return', who: '6 companies · Brightpath pending' },
    { d: '2026-11-30', type: 'ITR', t: 'ITR · transfer-pricing cases', who: '3 clients · Form 3CEB filed' },
    { d: '2026-12-07', type: 'TDS', t: 'TDS payment · Nov', who: '14 clients · Challan 281' },
    { d: '2026-12-11', type: 'GST', t: 'GSTR-1 · Nov', who: '42 clients · Rahul (bulk)' },
    { d: '2026-12-13', type: 'GST', t: 'IFF · Nov (QRMP)', who: '9 clients' },
    { d: '2026-12-15', type: 'ADV', t: 'Advance tax · 3rd instalment', who: '22 clients · est. ₹4.1 Cr' },
    { d: '2026-12-20', type: 'GST', t: 'GSTR-3B · Nov', who: '42 clients' },
    { d: '2026-12-31', type: 'GST', t: 'GSTR-9 / 9C · FY 2025–26', who: '18 clients' },
    { d: '2026-12-31', type: 'ITR', t: 'Belated / revised ITR · FY 2025–26', who: '5 clients' },
    { d: '2027-01-07', type: 'TDS', t: 'TDS payment · Dec', who: '14 clients' },
    { d: '2027-01-11', type: 'GST', t: 'GSTR-1 · Dec', who: '42 clients' },
    { d: '2027-01-15', type: 'TDS', t: 'TCS return · Q3 (27EQ)', who: '4 clients' },
    { d: '2027-01-20', type: 'GST', t: 'GSTR-3B · Dec', who: '42 clients' },
    { d: '2027-01-31', type: 'TDS', t: 'TDS returns · Q3 (24Q / 26Q)', who: '14 clients' }
  ];

  // Engagement tasks (kanban). col: backlog | docs | progress | review | filed
  var TASKS = [
    { id: 't1', client: 'acme', type: 'ROC', t: 'AOC-4 · FY 2025–26', due: '2026-12-30', col: 'backlog', who: 'pr' },
    { id: 't2', client: 'acme', type: 'ROC', t: 'MGT-7 annual return', due: '2026-11-29', col: 'backlog', who: 'sk' },
    { id: 't3', client: 'acme', type: 'AUDIT', t: 'Tax audit (3CD) · FY 2026–27 planning', due: '2027-09-30', col: 'backlog', who: 'sk' },
    { id: 't4', client: 'acme', type: 'GST', t: 'GSTR-3B · Oct 2026', due: '2026-11-20', col: 'docs', who: 'pr', awaiting: 'Bank statement, purchase register', req: ['r1', 'r2'] },
    { id: 't5', client: 'acme', type: 'TDS', t: 'Form 26Q · Q3 FY 2026–27', due: '2027-01-31', col: 'docs', who: 'rk', awaiting: 'Payroll register' },
    { id: 't6', client: 'acme', type: 'GST', t: 'GSTR-1 · Nov 2026', due: '2026-12-11', col: 'progress', who: 'rk', pct: 60 },
    { id: 't7', client: 'acme', type: 'ITR', t: 'ITR-6 · FY 2025–26 (revised)', due: '2026-12-31', col: 'progress', who: 'pr', pct: 25 },
    { id: 't8', client: 'acme', type: 'GST', t: 'GSTR-2B reconciliation · Oct', due: '2026-11-30', col: 'review', who: 'sk', note: 'ITC ₹48,320 not in 2B · Shree Suppliers' },
    { id: 't9', client: 'acme', type: 'GST', t: 'GSTR-1 · Oct 2026', due: '2026-11-11', col: 'filed', who: 'rk', ref: 'ARN AA331126100011R' },
    { id: 't10', client: 'acme', type: 'TDS', t: 'TDS payment · Oct', due: '2026-11-07', col: 'filed', who: 'pr', ref: 'BSR 6390340 · ₹58,200' },
    { id: 't11', client: 'acme', type: 'GST', t: 'GSTR-3B · Sep 2026', due: '2026-10-20', col: 'filed', who: 'pr', ref: 'ARN AA331026100009Q' },
    { id: 't12', client: 'shakti', type: 'AUDIT', t: 'Statutory audit · FY 2025–26', due: '2026-12-15', col: 'review', who: 'sk', note: 'Partner review of draft report' },
    { id: 't13', client: 'shakti', type: 'TDS', t: 'TDS payment · Nov', due: '2026-12-07', col: 'progress', who: 'da', pct: 40 },
    { id: 't14', client: 'karthik', type: 'ADV', t: 'Advance tax estimate · Q3', due: '2026-12-15', col: 'docs', who: 'rk', awaiting: 'Capital gains statement, rent receipts' },
    { id: 't15', client: 'karthik', type: 'ITR', t: 'ITR-2 · FY 2025–26 (belated)', due: '2026-12-31', col: 'docs', who: 'rk', awaiting: 'AIS confirmation, bank interest certificates' },
    { id: 't16', client: 'brightpath', type: 'ROC', t: 'MGT-7 annual return', due: '2026-11-29', col: 'review', who: 'sk', note: 'Director DSC pending' },
    { id: 't17', client: 'sundaram', type: 'GST', t: 'GSTR-1 · Nov 2026', due: '2026-12-11', col: 'progress', who: 'pr', pct: 70 },
    { id: 't18', client: 'coastal', type: 'GST', t: 'GSTR-2B mismatch · Oct', due: '2026-12-05', col: 'progress', who: 'rk', pct: 30, note: '₹21,640 ITC gap · 3 vendors' },
    { id: 't19', client: 'nilgiri', type: 'GST', t: 'LUT renewal · FY 2027–28', due: '2027-03-31', col: 'backlog', who: 'da' },
    { id: 't20', client: 'vivid', type: 'GST', t: 'GSTR-3B · Oct 2026', due: '2026-11-20', col: 'filed', who: 'rk', ref: 'ARN AA331126100034T' },
    { id: 't21', client: 'meera', type: 'ADV', t: 'Advance tax · 3rd instalment', due: '2026-12-15', col: 'review', who: 'vm', note: 'Estimate ₹1.6L shared with client' },
    { id: 't22', client: 'lakshmi', type: 'GST', t: 'GSTR-1 · Nov 2026', due: '2026-12-11', col: 'progress', who: 'vm', pct: 50 },
    { id: 't23', client: 'rajan', type: 'GST', t: 'GSTR-3B · Nov 2026', due: '2026-12-20', col: 'docs', who: 'vm', awaiting: 'Closing stock statement' },
    { id: 't24', client: 'annapoorna', type: 'TDS', t: 'TDS payment · Nov', due: '2026-12-07', col: 'backlog', who: 'vm' }
  ];
  var COLS = [
    { id: 'backlog', n: 'Backlog' }, { id: 'docs', n: 'Docs awaited' }, { id: 'progress', n: 'In progress' },
    { id: 'review', n: 'Partner review' }, { id: 'filed', n: 'Filed' }
  ];

  // Document requests the CA has raised with clients
  var REQUESTS = [
    { id: 'r1', client: 'acme', t: 'Bank statement — October 2026', why: 'Needed for GSTR-3B · Oct', asked: '25 Nov', by: 'pr', urgent: true },
    { id: 'r2', client: 'acme', t: 'Purchase register — October 2026', why: 'For GSTR-3B and 2B reconciliation', asked: '25 Nov', by: 'pr' },
    { id: 'r3', client: 'karthik', t: 'Capital gains statement — FY 2026–27 YTD', why: 'Advance tax estimate', asked: '18 Nov', by: 'rk', urgent: true },
    { id: 'r4', client: 'karthik', t: 'Rent receipts — Apr to Nov 2026', why: 'Advance tax estimate', asked: '18 Nov', by: 'rk' },
    { id: 'r5', client: 'karthik', t: 'AIS confirmation', why: 'ITR-2 · FY 2025–26', asked: '12 Nov', by: 'rk' },
    { id: 'r6', client: 'karthik', t: 'Bank interest certificates', why: 'ITR-2 · FY 2025–26', asked: '12 Nov', by: 'rk' },
    { id: 'r7', client: 'nilgiri', t: 'Export invoices — November', why: 'GSTR-1 · Nov', asked: '26 Nov', by: 'da' },
    { id: 'r8', client: 'rajan', t: 'Closing stock statement — November', why: 'GSTR-3B · Nov', asked: '27 Nov', by: 'vm' }
  ];

  var DOCS = [
    { id: 'd1', client: 'acme', n: 'Purchase invoices — Oct 2026 (12 files)', tag: 'Purchase invoice', size: '4.2 MB', at: '28 Nov, 09:38', by: 'Client portal' },
    { id: 'd2', client: 'acme', n: 'Sales register — Oct 2026.xlsx', tag: 'Sales register', size: '310 KB', at: '08 Nov, 16:12', by: 'Tally sync' },
    { id: 'd3', client: 'acme', n: 'GSTR-2B — Oct 2026.json', tag: 'GSTR-2B', size: '88 KB', at: '14 Nov, 06:00', by: 'GSTN sync' },
    { id: 'd4', client: 'acme', n: 'Payroll register — Oct 2026.pdf', tag: 'Payroll', size: '540 KB', at: '03 Nov, 11:20', by: 'Ravi Mehta' },
    { id: 'd5', client: 'acme', n: 'Bank statement — Sep 2026 (HDFC).pdf', tag: 'Bank statement', size: '1.1 MB', at: '06 Oct, 10:05', by: 'Client portal' },
    { id: 'd6', client: 'acme', n: 'Form 26AS — FY 2025–26.pdf', tag: '26AS', size: '220 KB', at: '02 Aug, 14:40', by: 'IT portal sync' },
    { id: 'd7', client: 'acme', n: 'Audited financials — FY 2025–26.pdf', tag: 'Financials', size: '2.8 MB', at: '28 Sep, 18:30', by: 'S. Krishnan' },
    { id: 'd8', client: 'vivid', n: 'Sales invoices — Oct 2026 (34 files)', tag: 'Sales invoice', size: '6.0 MB', at: '05 Nov, 12:02', by: 'Email-to-vault' },
    { id: 'd9', client: 'shakti', n: 'Fixed asset register — FY 2025–26.xlsx', tag: 'Audit working', size: '760 KB', at: '21 Nov, 15:44', by: 'Deepa Anand' },
    { id: 'd10', client: 'meera', n: 'Form 16A — Q2 (hospital).pdf', tag: 'Form 16A', size: '180 KB', at: '19 Nov, 09:10', by: 'WhatsApp' },
    { id: 'd11', client: 'coastal', n: 'Vendor ledger — Oct 2026.xlsx', tag: 'Ledger', size: '420 KB', at: '24 Nov, 17:55', by: 'Rahul Kannan' },
    { id: 'd12', client: 'sundaram', n: 'E-way bills — Nov 1–25.csv', tag: 'E-way bill', size: '96 KB', at: '26 Nov, 08:31', by: 'Tally sync' }
  ];

  var INVOICES = [
    { id: 'INV-2611-014', client: 'acme', period: 'Nov 2026', desc: 'Compliance retainer + Oct filing adjustments', amt: 18500, issued: '2026-11-28', due: '2026-12-10', status: 'due' },
    { id: 'INV-2610-014', client: 'acme', period: 'Oct 2026', desc: 'Compliance retainer', amt: 16000, issued: '2026-10-28', due: '2026-11-10', status: 'paid', paidOn: '06 Nov' },
    { id: 'INV-2609-014', client: 'acme', period: 'Sep 2026', desc: 'Compliance retainer + tax audit fee', amt: 61000, issued: '2026-09-28', due: '2026-10-10', status: 'paid', paidOn: '09 Oct' },
    { id: 'INV-2611-003', client: 'shakti', period: 'Nov 2026', desc: 'Statutory audit — 2nd tranche', amt: 85000, issued: '2026-11-15', due: '2026-11-30', status: 'due' },
    { id: 'INV-2610-021', client: 'karthik', period: 'Oct 2026', desc: 'ITR + advance tax advisory', amt: 6500, issued: '2026-10-15', due: '2026-10-30', status: 'overdue' },
    { id: 'INV-2611-008', client: 'sundaram', period: 'Nov 2026', desc: 'Compliance retainer', amt: 36000, issued: '2026-11-01', due: '2026-11-15', status: 'paid', paidOn: '13 Nov' },
    { id: 'INV-2611-011', client: 'vivid', period: 'Nov 2026', desc: 'Compliance retainer', amt: 12000, issued: '2026-11-01', due: '2026-11-15', status: 'paid', paidOn: '14 Nov' },
    { id: 'INV-2611-019', client: 'coastal', period: 'Nov 2026', desc: 'Compliance retainer + 2B reconciliation', amt: 19500, issued: '2026-11-05', due: '2026-11-20', status: 'overdue' },
    { id: 'INV-2611-022', client: 'brightpath', period: 'Nov 2026', desc: 'ROC annual filings', amt: 22000, issued: '2026-11-20', due: '2026-12-05', status: 'due' },
    { id: 'INV-2611-025', client: 'lakshmi', period: 'Nov 2026', desc: 'Compliance retainer', amt: 9500, issued: '2026-11-01', due: '2026-11-15', status: 'paid', paidOn: '15 Nov' }
  ];

  var FILINGS = [
    { client: 'acme', t: 'GSTR-1 · Oct 2026', on: '11 Nov 2026', ref: 'ARN AA331126100011R', amt: null, by: 'rk' },
    { client: 'acme', t: 'TDS payment · Oct 2026', on: '07 Nov 2026', ref: 'BSR 6390340 · Challan 00142', amt: 58200, by: 'pr' },
    { client: 'acme', t: 'GSTR-3B · Sep 2026', on: '20 Oct 2026', ref: 'ARN AA331026100009Q', amt: 124500, by: 'pr' },
    { client: 'acme', t: 'TDS return · Q2 (26Q)', on: '29 Oct 2026', ref: 'Token 0241889017', amt: null, by: 'rk' },
    { client: 'acme', t: 'ITR-6 · FY 2025–26', on: '30 Oct 2026', ref: 'Ack 512848830291026', amt: 812000, by: 'sk' },
    { client: 'acme', t: 'Tax audit report (3CA-3CD)', on: '29 Sep 2026', ref: 'Ack 4413920029', amt: null, by: 'sk' },
    { client: 'acme', t: 'GSTR-1 · Sep 2026', on: '11 Oct 2026', ref: 'ARN AA331026100004F', amt: null, by: 'rk' }
  ];

  var PORTAL_UPCOMING = [
    { d: '2026-12-07', t: 'TDS payment — Nov salaries', s: 'Challan 281 · approx ₹68,400', st: ['SCHEDULED', 'b-gray'] },
    { d: '2026-12-11', t: 'GSTR-1 — November', s: 'Sales invoices synced from Tally ✓', st: ['ON TRACK', 'b-blue'] },
    { d: '2026-12-15', t: 'Advance tax — 3rd instalment', s: 'Estimated ₹2.4L · please confirm with Priya by 10 Dec', st: ['YOUR DECISION', 'b-amber'] },
    { d: '2026-12-20', t: 'GSTR-3B — November', s: "We'll request documents on 1 Dec", st: ['SCHEDULED', 'b-gray'] },
    { d: '2026-12-31', t: 'ITR-6 — revision for FY 2025–26', s: 'Revised depreciation schedule · we are preparing', st: ['IN PROGRESS', 'b-blue'] },
    { d: '2027-01-31', t: 'TDS return — Q3 (Form 26Q)', s: 'Payroll register for Dec needed by 10 Jan', st: ['UPCOMING', 'b-gray'] }
  ];

  var THREAD = {
    acme: [
      { from: 'pr', at: '25 Nov, 10:12', text: 'Hi Ravi, for the October GSTR-3B we still need the bank statement and the purchase register. Could you upload them in the portal today?' },
      { from: 'client', at: '25 Nov, 18:40', text: 'Hi Priya, our accountant is on leave. I will send them tomorrow.' },
      { from: 'pr', at: '27 Nov, 09:05', text: 'Gentle reminder — the October return is now past its 20 Nov due date, so late fee and interest are building up. The purchase register alone lets us start the reconciliation.' },
      { from: 'pr', at: '28 Nov, 08:50', text: 'Also: your Q3 advance tax estimate is about ₹2.4L. Please confirm by 10 Dec so we can prepare the challan.' }
    ]
  };

  var AUDIT = [
    { ts: '28 Nov · 09:42:11', ago: '2m ago', who: 'pr', act: 'FILING.SUBMIT', actD: 'GSTR-3B · Oct 2026', tgt: 'Vivid Interiors LLP', tgtD: 'ARN AA331126100034T', ip: '49.206.14.88', dev: 'Mac · Safari', h: '8f3a…c91d' },
    { ts: '28 Nov · 09:38:04', ago: '6m ago', who: 'client', act: 'DOC.UPLOAD', actD: '12 files · 4.2 MB', tgt: 'Acme Textiles Pvt Ltd', tgtD: 'Purchase invoices · Oct 2026', ip: '106.51.19.4', dev: 'iPhone · App', h: '2d7e…a4b2' },
    { ts: '28 Nov · 09:14:30', ago: '31m ago', who: 'rk', act: 'AUTH.DENIED', actD: 'Attempted: filing.submit', tgt: 'Shakti Hotels & Resorts', tgtD: 'Role lacks submit permission', ip: '49.206.1.112', dev: 'Win · Chrome', h: '7c4f…e8a3', flag: true },
    { ts: '28 Nov · 08:48:17', ago: '57m ago', who: 'ai', act: 'AI.DRAFT_EMAIL', actD: '3 follow-up emails', tgt: '3 clients — docs follow-up', tgtD: 'Pending partner review', ip: '—', dev: 'System', h: 'a1b9…4f06' },
    { ts: '28 Nov · 07:22:55', ago: '2h ago', who: 'sk', act: 'PAYMENT.APPROVE', actD: 'TDS Challan 281', tgt: 'Shakti Hotels · ₹1,24,500', tgtD: 'BSR 6390340 · Q2 FY27', ip: '49.206.14.88', dev: 'Mac · Chrome', h: 'c6e0…1d58' },
    { ts: '28 Nov · 06:50:11', ago: '3h ago', who: 'sk', act: 'ROLE.GRANT', actD: 'Role: Preparer', tgt: 'Granted to Rahul Kannan', tgtD: 'Scope: +4 clients (now 24)', ip: '49.206.14.88', dev: 'Mac · Chrome', h: '5b2d…9e40' },
    { ts: '28 Nov · 02:14:03', ago: '7h ago', who: 'rk', act: 'AUTH.LOGIN_FAIL', actD: 'Wrong password · 3 attempts', tgt: "Rahul's account", tgtD: 'New device · Hyderabad', ip: '157.33.4.19', dev: 'Unknown', h: 'f81a…07cb', flag: true },
    { ts: '27 Nov · 19:08:42', ago: 'Yesterday', who: 'da', act: 'FILING.REVIEW', actD: 'Signed off GSTR-3B', tgt: 'Vivid Interiors LLP', tgtD: 'Prepared by Rahul K.', ip: '49.206.10.44', dev: 'Mac · Safari', h: 'e32f…b706' },
    { ts: '27 Nov · 18:42:10', ago: 'Yesterday', who: 'sys', act: 'MFA.RESET', actD: 'New device enrolment', tgt: 'Vinay Mohan · Pixel', tgtD: 'Verified by email OTP', ip: '—', dev: 'System', h: '11ab…55e9' },
    { ts: '27 Nov · 15:30:28', ago: 'Yesterday', who: 'sk', act: 'DOC.DELETE', actD: 'Permanent removal', tgt: '"Draft_v1.pdf"', tgtD: 'Duplicate, replaced by v2', ip: '49.206.14.88', dev: 'Mac · Chrome', h: '76d4…c230', flag: true }
  ];

  var AI_SUGGESTIONS = [
    { id: 'ai1', text: "3 clients haven't sent their October bank statements. I've drafted follow-up emails — want to review?", btn: 'Review (3)', kind: 'drafts' },
    { id: 'ai2', text: 'GSTR-2B mismatch for Acme Textiles: ITC of ₹48,320 claimed but not reflecting in 2B (Shree Suppliers).', btn: 'Investigate', href: 'client.html?id=acme&tab=kanban' },
    { id: 'ai3', text: "Rahul's workload is 22% above target this week. Rebalance 4 GSTR-1 filings to Deepa?", btn: 'Suggest split', kind: 'rebalance' }
  ];

  var data = { TODAY: TODAY, TEAM: TEAM, CLIENTS: CLIENTS, DEADLINES: DEADLINES, TASKS: TASKS, COLS: COLS, REQUESTS: REQUESTS, DOCS: DOCS,
    INVOICES: INVOICES, FILINGS: FILINGS, PORTAL_UPCOMING: PORTAL_UPCOMING, THREAD: THREAD, AUDIT: AUDIT, AI_SUGGESTIONS: AI_SUGGESTIONS };

  /* ================= shared demo state (this browser only) ================= */
  var STKEY = 'practice-demo-v1';
  function blank() { return { uploads: [], fulfilled: {}, paid: {}, msgs: {}, moves: {}, aiDone: {}, events: [], read: {}, tasks: [], reminded: {} }; }
  var state = (function () { try { var s = JSON.parse(get(LS, STKEY) || 'null'); return s && s.uploads ? s : blank(); } catch (e) { return blank(); } })();
  function save() { set(LS, STKEY, JSON.stringify(state)); }
  function nowLabel() {
    var d = new Date();
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) + ', ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
  }
  var st = {
    raw: state, save: save,
    reset: function () { state = blank(); st.raw = state; save(); },
    event: function (e) { e.at = nowLabel(); e.ts = Date.now(); state.events.unshift(e); state.events = state.events.slice(0, 50); save(); setTimeout(function () { refreshNav(); }, 0); },
    addUpload: function (u) { u.id = 'u' + Date.now() + Math.floor(Math.random() * 1000); u.at = nowLabel(); state.uploads.unshift(u); if (u.req) state.fulfilled[u.req] = true; save(); return u; },
    isFulfilled: function (rid) { return !!state.fulfilled[rid]; },
    openRequests: function (cid) { return REQUESTS.filter(function (r) { return r.client === cid && !state.fulfilled[r.id]; }); },
    docsFor: function (cid) {
      var up = state.uploads.filter(function (u) { return !cid || u.client === cid; }).map(function (u) { return { id: u.id, client: u.client, n: u.name, tag: u.tag, size: u.size, at: u.at, by: u.byName, fresh: true }; });
      return up.concat(DOCS.filter(function (d) { return !cid || d.client === cid; }));
    },
    isPaid: function (inv) { return inv.status === 'paid' || !!state.paid[inv.id]; },
    pay: function (id, method) { state.paid[id] = { on: nowLabel(), method: method }; save(); },
    thread: function (cid) { return (THREAD[cid] || []).concat(state.msgs[cid] || []); },
    send: function (cid, from, text) { (state.msgs[cid] = state.msgs[cid] || []).push({ from: from, at: nowLabel(), text: text, fresh: true }); save(); },
    unread: function (cid, side) {
      var t = st.thread(cid), seen = state.read[cid + ':' + side] || 0, other = side === 'client' ? function (m) { return m.from !== 'client'; } : function (m) { return m.from === 'client'; };
      return t.slice(seen).filter(other).length;
    },
    markRead: function (cid, side) { state.read[cid + ':' + side] = st.thread(cid).length; save(); },
    tasks: function (cid) { return TASKS.concat(state.tasks || []).filter(function (t) { return !cid || t.client === cid; }); },
    addTask: function (t) { t.id = 'n' + Date.now(); (state.tasks = state.tasks || []).push(t); save(); return t; },
    col: function (task) { return state.moves[task.id] || task.col; },
    move: function (tid, col) { state.moves[tid] = col; save(); },
    aiDone: function (id) { return !!state.aiDone[id]; },
    setAiDone: function (id) { state.aiDone[id] = true; save(); },
    clearAiDone: function () { state.aiDone = {}; save(); }
  };
  // seed: the client has read the first 2 messages, the CA has read all seeded ones
  if (state.read['acme:client'] === undefined) { state.read['acme:client'] = 1; state.read['acme:ca'] = THREAD.acme.length; save(); }

  /* ================= helpers ================= */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function inr(n) { return '₹' + Number(n).toLocaleString('en-IN'); }
  function lakh(n) { return n >= 1e7 ? '₹' + (n / 1e7).toFixed(1) + ' Cr' : n >= 1e5 ? '₹' + (n / 1e5).toFixed(1) + 'L' : inr(n); }
  function parse(d) { var p = d.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function days(d) { return Math.round((parse(d) - TODAY) / 864e5); }
  var MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  function fmt(d, long) { var x = parse(d); return ('0' + x.getDate()).slice(-2) + ' ' + (long ? x.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : MON[x.getMonth()].charAt(0) + MON[x.getMonth()].slice(1).toLowerCase()); }
  function dateBox(d, cls) { var x = parse(d); return '<div class="datebox ' + (cls || '') + '"><div class="m">' + MON[x.getMonth()] + '</div><div class="dd">' + ('0' + x.getDate()).slice(-2) + '</div></div>'; }
  function dueBadge(d, done) {
    if (done) return '<span class="badge b-green">Done</span>';
    var n = days(d);
    if (n < 0) return '<span class="badge b-red">Overdue ' + -n + 'd</span>';
    if (n === 0) return '<span class="badge b-red">Today</span>';
    if (n <= 3) return '<span class="badge b-amber">' + n + ' day' + (n > 1 ? 's' : '') + '</span>';
    return '<span class="badge b-gray">' + n + ' days</span>';
  }
  function client(id) { return CLIENTS.filter(function (c) { return c.id === id; })[0]; }
  function member(id) { return TEAM.filter(function (m) { return m.id === id; })[0]; }
  function av(p, size) {
    if (p === 'ai') return '<span class="av ai ' + (size || '') + '">AI</span>';
    if (p === 'sys') return '<span class="av sys ' + (size || '') + '">SYS</span>';
    if (p === 'client') return '<span class="av c2 ' + (size || '') + '">RM</span>';
    var m = typeof p === 'string' ? (member(p) || client(p)) : p;
    return m ? '<span class="av ' + (m.c || '') + ' ' + (size || '') + '" title="' + esc(m.name) + '">' + esc(m.ini) + '</span>' : '';
  }
  function healthBar(h) {
    var col = h >= 80 ? '#16a34a' : h >= 60 ? '#ca8a04' : h >= 40 ? '#ea580c' : '#dc2626';
    return '<div class="health"><div class="bar"><i style="width:' + h + '%;background:' + col + '"></i></div><b style="color:' + col + '">' + h + '</b></div>';
  }
  var TAGCLS = { GST: 't-gst', TDS: 't-tds', ITR: 't-itr', ROC: 't-roc', AUDIT: 't-audit', ADV: 't-adv' };
  var TAGNAME = { ADV: 'ADV TAX' };
  function tag(t) { return '<span class="tag ' + (TAGCLS[t] || 't-gst') + '">' + (TAGNAME[t] || t) + '</span>'; }
  var EVCOL = { GST: ['#eef2ff', '#4338ca'], TDS: ['#fef3c7', '#92400e'], ITR: ['#dcfce7', '#166534'], ROC: ['#e0f2fe', '#0369a1'], ADV: ['#ffedd5', '#9a3412'], AUDIT: ['#fce7f3', '#9d174d'] };
  function fileSize(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
  function qs(name) { return new URLSearchParams(location.search).get(name); }

  var I = {
    dash: '<rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    kanban: '<rect x="3" y="3" width="5" height="18" rx="1"/><rect x="10" y="3" width="5" height="12" rx="1"/><rect x="17" y="3" width="4" height="8" rx="1"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    log: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    pulse: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    spark: '<path d="M12 3v3M12 18v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M3 12h3M18 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'
  };
  function icon(n, s, sw) { return '<svg width="' + (s || 16) + '" height="' + (s || 16) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[n] + '</svg>'; }

  /* ---- toast + modal ---- */
  function toast(msg, ok) {
    var box = document.querySelector('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    var t = document.createElement('div'); t.className = 'toast' + (ok === false ? '' : ' ok'); t.textContent = msg; box.appendChild(t);
    setTimeout(function () { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(function () { t.remove(); }, 300); }, 3400);
  }
  function modal(opts) {
    var bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(opts.title) + '"' + (opts.wide ? ' style="max-width:720px"' : '') + '>' +
      '<div class="modal-h"><h3>' + esc(opts.title) + '</h3><button class="icon-btn" data-close aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b">' + opts.body + '</div>' + (opts.foot ? '<div class="modal-f">' + opts.foot + '</div>' : '') + '</div>';
    var prev = document.activeElement;
    function close() { bg.remove(); document.removeEventListener('keydown', onKey); if (prev && prev.focus) prev.focus(); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    bg.addEventListener('click', function (e) { if (e.target === bg || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(bg);
    var f = bg.querySelector('.modal-b input, .modal-b textarea, .modal-b select, .modal-f .btn'); if (f) f.focus();
    if (opts.onOpen) opts.onOpen(bg, close);
    return { el: bg, close: close };
  }

  /* ================= shell ================= */
  var NAV = {
    ca: [
      { id: 'dashboard', n: 'Dashboard', i: 'dash', href: 'dashboard.html' },
      { id: 'clients', n: 'Clients', i: 'users', href: 'clients.html', cnt: '128' },
      { id: 'calendar', n: 'Compliance Calendar', i: 'cal', href: 'calendar.html' },
      { id: 'engagements', n: 'Engagements', i: 'kanban', href: 'engagements.html' },
      { id: 'documents', n: 'Document Vault', i: 'file', href: 'documents.html' },
      { id: 'billing', n: 'Billing', i: 'card', href: 'billing.html' },
      { label: 'Firm' },
      { id: 'team', n: 'Team & Roles', i: 'shield', href: 'team.html' },
      { id: 'audit', n: 'Audit Logs', i: 'log', href: 'audit.html' },
      { id: 'settings', n: 'Settings', i: 'gear', href: 'settings.html' }
    ],
    client: [
      { id: 'home', n: 'Dashboard', i: 'dash', href: 'index.html' },
      { id: 'documents', n: 'Documents', i: 'file', href: 'documents.html', cnt: function () { var n = st.openRequests('acme').length; return n ? [n, 'red'] : null; } },
      { id: 'deadlines', n: 'Deadlines', i: 'cal', href: 'deadlines.html' },
      { id: 'filings', n: 'Filings', i: 'pulse', href: 'filings.html' },
      { id: 'invoices', n: 'Invoices', i: 'card', href: 'invoices.html', cnt: function () { var n = INVOICES.filter(function (i) { return i.client === 'acme' && !st.isPaid(i); }).length; return n ? [n, ''] : null; } },
      { id: 'messages', n: 'Messages', i: 'chat', href: 'messages.html', cnt: function () { var n = st.unread('acme', 'client'); return n ? [n, 'blue'] : null; } }
    ]
  };

  function navHtml(area, page) {
    return NAV[area].map(function (n) {
      if (n.label) return '<div class="sb-label">' + n.label + '</div>';
      var c = typeof n.cnt === 'function' ? n.cnt() : (n.cnt ? [n.cnt, ''] : null);
      return '<a class="nav-a' + (n.id === page ? ' on' : '') + '" href="' + n.href + '"' + (n.id === page ? ' aria-current="page"' : '') + '>' + icon(n.i, 15) + '<span>' + n.n + '</span>' + (c ? '<span class="cnt ' + c[1] + '">' + c[0] + '</span>' : '') + '</a>';
    }).join('');
  }
  function refreshNav() {
    var a = document.body.getAttribute('data-area'), box = document.querySelector('.sb-nav');
    if (a && box) box.innerHTML = navHtml(a, document.body.getAttribute('data-page'));
  }

  function buildShell(area, page, user) {
    var main = document.querySelector('main.content');
    var nav = navHtml(area, page);

    var side = area === 'ca'
      ? '<aside class="sidebar sb-dark" id="sidebar"><a class="sb-brand" href="dashboard.html"><div class="mark">DC</div><div><div class="n">Docker CA</div><div class="s">' + esc(user.firm) + '</div></div></a>' +
        '<nav class="sb-nav" aria-label="Main">' + nav + '</nav>' +
        '<div class="sb-foot"><span class="av c5">' + user.initials + '</span><div style="min-width:0"><div class="n">' + esc(user.name) + '</div><div class="s">' + esc(user.title) + '</div></div></div></aside>'
      : '<aside class="sidebar sb-light" id="sidebar"><a class="sb-brand" href="index.html"><div class="mark">DC</div><div><div class="n">Your Portal</div><div class="s">by ' + esc(user.firm) + '</div></div></a>' +
        '<nav class="sb-nav" aria-label="Main">' + nav + '</nav>' +
        '<div class="sb-card"><div style="font-size:10.5px;color:#64748b;font-weight:700;letter-spacing:.05em">YOUR CA</div><div style="display:flex;align-items:center;gap:10px;margin-top:8px"><span class="av c1">PR</span><div><div style="font-size:12.5px;font-weight:600;color:#0f172a">CA Priya R.</div><div style="font-size:11px;color:#64748b">Replies in ~2 hrs</div></div></div><a href="messages.html" class="btn btn-indigo sm" style="width:100%;margin-top:10px">Send a message</a></div>' +
        '<div class="sb-foot"><span class="av c2">' + user.initials + '</span><div style="min-width:0"><div class="n">' + esc(user.name) + '</div><div class="s">Acme Textiles</div></div></div></aside>';

    var crumbs = document.body.getAttribute('data-crumbs') || document.title.replace(/ — .*$/, '');
    var unseen = area === 'ca' ? st.raw.events.filter(function (e) { return e.forCa && !e.seen; }).length : 0;
    var top = '<header class="topbar">' +
      '<button class="icon-btn menu-btn" id="menu-btn" aria-label="Open navigation" aria-controls="sidebar" aria-expanded="false">' + icon('menu', 18) + '</button>' +
      '<div class="crumbs">' + crumbs + '</div>' +
      '<div class="tb-right">' +
      (area === 'ca' ? '<button class="btn btn-ai sm" id="ask-ai">' + icon('spark', 14) + '<span class="tb-hide">Ask AI Agent</span></button>' +
        '<a class="icon-btn" href="dashboard.html#activity" aria-label="Notifications">' + icon('bell', 16) + (unseen ? '<span class="dot"></span>' : '') + '</a>'
        : '<a class="btn btn-indigo sm" href="documents.html#upload">' + icon('upload', 14) + '<span class="tb-hide">Upload</span></a>') +
      '<div class="av-menu" id="av-menu"><button aria-haspopup="menu" aria-expanded="false" aria-label="Account menu"><span class="av ' + (area === 'ca' ? 'c5' : 'c2') + '">' + user.initials + '</span></button>' +
      '<div class="dropdown-menu" role="menu"><div class="hd"><div style="font-weight:600;font-size:13px">' + esc(user.name) + '</div><div class="muted" style="font-size:12px">' + esc(user.email) + '</div></div>' +
      (area === 'ca' ? '<a href="settings.html" role="menuitem">' + icon('gear', 14) + ' Settings</a>' : '<a href="messages.html" role="menuitem">' + icon('chat', 14) + ' Message your CA</a>') +
      '<a href="' + BASE + 'index.html" role="menuitem">' + icon('home', 14) + ' Docker CA website</a>' +
      '<button class="mi" id="sign-out" role="menuitem">' + icon('out', 14) + ' Sign out</button></div></div>' +
      '</div></header>';

    var bar = get(SS, 'practice-demo-bar') ? '' : '<div class="demo-bar" id="demo-bar"><b>Demo workspace</b><span>Sample data only — actions are saved in this browser and nothing is sent anywhere.</span><button aria-label="Hide demo notice">' + icon('x', 13) + '</button></div>';

    var app = document.createElement('div'); app.className = 'app';
    app.innerHTML = side + '<div class="scrim" id="scrim"></div><div class="main">' + bar + top + '</div>';
    document.body.insertBefore(app, main);
    app.querySelector('.main').appendChild(main);

    var mb = app.querySelector('#menu-btn');
    function setNav(open) { app.classList.toggle('nav-open', open); mb.setAttribute('aria-expanded', open); }
    mb.addEventListener('click', function () { setNav(!app.classList.contains('nav-open')); });
    app.querySelector('#scrim').addEventListener('click', function () { setNav(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setNav(false); avm.classList.remove('open'); } });
    var avm = app.querySelector('#av-menu');
    avm.querySelector('button').addEventListener('click', function (e) { e.stopPropagation(); var o = avm.classList.toggle('open'); this.setAttribute('aria-expanded', o); });
    document.addEventListener('click', function (e) { if (!avm.contains(e.target)) avm.classList.remove('open'); });
    app.querySelector('#sign-out').addEventListener('click', function () { auth.logout(); location.href = auth.loginUrl(area); });
    var db = app.querySelector('#demo-bar');
    if (db) db.querySelector('button').addEventListener('click', function () { set(SS, 'practice-demo-bar', '1'); db.remove(); });
    var ask = app.querySelector('#ask-ai'); if (ask) ask.addEventListener('click', askAi);
  }

  /* ---- Ask AI (canned answers computed from the sample data) ---- */
  function askAi() {
    var Q = [
      ['Which clients have documents pending?', function () {
        var by = {}; REQUESTS.forEach(function (r) { if (!st.isFulfilled(r.id)) (by[r.client] = by[r.client] || []).push(r.t); });
        var keys = Object.keys(by);
        return keys.length ? keys.map(function (k) { return '<b>' + esc(client(k).name) + '</b> — ' + by[k].map(esc).join('; '); }).join('<br>') : 'No pending document requests. 🎉';
      }],
      ['What is due in the next 7 days?', function () {
        return DEADLINES.filter(function (d) { var n = days(d.d); return !d.done && n >= -30 && n <= 7; }).map(function (d) { return '<b>' + fmt(d.d) + '</b> · ' + esc(d.t) + ' <span class="muted">(' + esc(d.who) + ')</span>'; }).join('<br>');
      }],
      ['Show unpaid invoices', function () {
        var u = INVOICES.filter(function (i) { return !st.isPaid(i); });
        return u.map(function (i) { return '<b>' + esc(client(i.client).name) + '</b> · ' + inr(i.amt) + ' · due ' + fmt(i.due) + (days(i.due) < 0 ? ' <span class="badge b-red">overdue</span>' : ''); }).join('<br>') +
          '<br><br>Total outstanding: <b>' + inr(u.reduce(function (s, i) { return s + i.amt; }, 0)) + '</b>';
      }],
      ['Who on the team is over capacity?', function () {
        return TEAM.filter(function (m) { return m.load >= 75; }).map(function (m) { return '<b>' + esc(m.name) + '</b> — ' + m.load + '% of target (' + esc(m.clients) + ' clients)'; }).join('<br>') + '<br><br>Suggestion: move 4 GSTR-1 filings from Rahul to Deepa (55%).';
      }]
    ];
    modal({
      title: '✦ Ask AI Agent',
      body: '<div class="muted" style="font-size:12.5px;margin-bottom:12px">Ask about deadlines, clients, documents or billing. In this demo the agent answers from the sample data.</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px">' + Q.map(function (q, i) { return '<button class="chip" data-q="' + i + '">' + q[0] + '</button>'; }).join('') + '</div>' +
        '<form id="ai-form" style="display:flex;gap:8px;margin-top:14px"><input class="input" id="ai-in" placeholder="e.g. Which clients haven\'t filed GSTR-3B?" aria-label="Question"><button class="btn btn-ai">Ask</button></form>' +
        '<div id="ai-out" style="margin-top:14px"></div>',
      onOpen: function (el) {
        var out = el.querySelector('#ai-out');
        function show(q, html) { out.innerHTML = '<div class="note" style="margin-bottom:10px"><b>You:</b> ' + esc(q) + '</div><div style="font-size:13px;line-height:1.7">' + html + '</div>'; }
        el.querySelectorAll('[data-q]').forEach(function (b) { b.addEventListener('click', function () { var q = Q[+b.dataset.q]; show(q[0], q[1]()); }); });
        el.querySelector('#ai-form').addEventListener('submit', function (e) {
          e.preventDefault(); var v = el.querySelector('#ai-in').value.trim(); if (!v) return;
          var l = v.toLowerCase(), hit = /doc|pending|statement/.test(l) ? 0 : /due|deadline|week|file/.test(l) ? 1 : /invoice|unpaid|bill|owe/.test(l) ? 2 : /team|load|capacity|busy/.test(l) ? 3 : -1;
          show(v, hit >= 0 ? Q[hit][1]() : 'I can answer questions about pending documents, upcoming deadlines, unpaid invoices and team workload in this demo. Try one of the suggestions above.');
        });
      }
    });
  }

  /* ================= kanban board (drag on desktop, ‹ › buttons on touch) ================= */
  function kanban(box, tasks, opts) {
    opts = opts || {};
    function draw() {
      box.innerHTML = '<div class="kanban">' + COLS.map(function (c, ci) {
        var items = tasks.filter(function (t) { return st.col(t) === c.id; });
        return '<div class="kcol" data-col="' + c.id + '"><div class="kcol-h">' + c.n + ' <span class="n">' + items.length + '</span></div>' +
          items.map(function (t) {
            var late = c.id !== 'filed' && days(t.due) < 0, cl = client(t.client), m = member(t.who);
            var pend = t.req ? t.req.filter(function (r) { return !st.isFulfilled(r); }).length : 0;
            var awaiting = t.awaiting && c.id === 'docs' ? (t.req && !pend ? '<span style="color:#16a34a">✓ All requested docs received</span>' : 'Awaiting: ' + esc(t.awaiting)) : '';
            return '<div class="kcard' + (late ? ' late' : '') + '" draggable="true" data-id="' + t.id + '">' +
              '<div style="display:flex;gap:6px;align-items:center">' + tag(t.type) + (late ? '<span class="badge b-red">Overdue</span>' : '') + '</div>' +
              '<div class="tt">' + esc(t.t) + '</div>' +
              (opts.showClient ? '<div class="dd"><a class="link" href="client.html?id=' + t.client + '">' + esc(cl.name) + '</a></div>' : '') +
              (awaiting ? '<div class="dd">' + awaiting + '</div>' : '') +
              (t.note && c.id !== 'filed' ? '<div class="dd">' + esc(t.note) + '</div>' : '') +
              (t.pct && c.id === 'progress' ? '<div class="prog"><i style="width:' + t.pct + '%"></i></div>' : '') +
              '<div class="ft"><span>' + (c.id === 'filed' ? '✓ ' + esc(t.ref || 'Filed') : 'Due ' + fmt(t.due) + (late ? ' · ' + -days(t.due) + 'd late' : '')) + '</span>' +
              '<span style="display:flex;gap:6px;align-items:center"><span class="mv">' + (ci > 0 ? '<button data-mv="-1" aria-label="Move left">‹</button>' : '') + (ci < COLS.length - 1 ? '<button data-mv="1" aria-label="Move right">›</button>' : '') + '</span>' + (m ? av(m, 'sm') : '') + '</span></div></div>';
          }).join('') + '</div>';
      }).join('') + '</div>';
      wire();
    }
    function moveTo(id, col) {
      var t = tasks.filter(function (x) { return x.id === id; })[0]; if (!t || st.col(t) === col) return;
      var from = st.col(t); st.move(id, col);
      var cn = COLS.filter(function (c) { return c.id === col; })[0].n;
      if (col === 'filed' && from !== 'review') toast('Moved to Filed — in the real app this needs a partner/senior sign-off first (4-eye rule).', false);
      else toast(t.t + ' → ' + cn);
      st.event({ forCa: true, icon: 'kanban', text: t.t + ' moved to ' + cn, sub: client(t.client).name });
      draw(); if (opts.onChange) opts.onChange();
    }
    function wire() {
      var drag = null;
      box.querySelectorAll('.kcard').forEach(function (k) {
        k.addEventListener('dragstart', function (e) { drag = k.dataset.id; k.classList.add('dragging'); try { e.dataTransfer.setData('text/plain', drag); } catch (x) {} });
        k.addEventListener('dragend', function () { k.classList.remove('dragging'); });
        k.querySelectorAll('[data-mv]').forEach(function (b) {
          b.addEventListener('click', function () {
            var i = COLS.map(function (c) { return c.id; }).indexOf(k.closest('.kcol').dataset.col) + (+b.dataset.mv);
            moveTo(k.dataset.id, COLS[i].id);
          });
        });
      });
      box.querySelectorAll('.kcol').forEach(function (c) {
        c.addEventListener('dragover', function (e) { e.preventDefault(); c.classList.add('over'); });
        c.addEventListener('dragleave', function () { c.classList.remove('over'); });
        c.addEventListener('drop', function (e) { e.preventDefault(); c.classList.remove('over'); if (drag) moveTo(drag, c.dataset.col); drag = null; });
      });
    }
    draw();
    return { redraw: function (t) { if (t) tasks = t; draw(); } };
  }

  /* ================= guard + boot ================= */
  function guard(area) {
    var u = auth.user();
    var want = area === 'ca' ? 'ca' : 'client';
    if (!u || u.role !== want) {
      document.documentElement.classList.add('guarding');
      location.replace(auth.loginUrl(want) + '?next=' + encodeURIComponent(location.pathname.split('/').slice(-2).join('/')));
      return null;
    }
    return u;
  }

  // Demo logins, prefilled on the sign-in pages so the demo is one click.
  // Remove this (and the prefill in login.html / portal/login.html) before real use.
  var DEMO = {
    ca: { email: 'krishnan@skca.test', pw: 'Challan-3826-Mango' },
    client: { mobile: '98400 00000', otp: '766174', email: 'ravi@acmetextiles.test', pw: 'Balance-5519-Lotus' }
  };

  var Practice = { BASE: BASE, demo: DEMO, auth: auth, data: data, state: st, esc: esc, inr: inr, lakh: lakh, days: days, fmt: fmt, parse: parse, dateBox: dateBox, dueBadge: dueBadge,
    client: client, member: member, av: av, kanban: kanban, refreshNav: refreshNav, healthBar: healthBar, tag: tag, EVCOL: EVCOL, icon: icon, toast: toast, modal: modal, fileSize: fileSize, qs: qs, user: null };
  window.Practice = Practice;

  var area = document.body && document.body.getAttribute('data-area');
  if (area) {
    var u = guard(area);
    if (u) { Practice.user = u; buildShell(area, document.body.getAttribute('data-page'), u); }
    else Practice.blocked = true;
  }
})();
