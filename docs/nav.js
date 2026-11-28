// Docker CA — mobile menu: hamburger toggle + accordion dropdowns.
(function () {
  var nav = document.querySelector('nav.site');
  if (!nav) return;
  var btn = nav.querySelector('.nav-toggle');
  var mq = window.matchMedia('(max-width: 860px)');

  function close() {
    nav.classList.remove('open');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    nav.querySelectorAll('.nav-item.open').forEach(function (i) { i.classList.remove('open'); });
  }

  if (btn) btn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  nav.querySelectorAll('.nav-item > .nav-trigger').forEach(function (t) {
    t.addEventListener('click', function () {
      if (!mq.matches) return;
      t.parentElement.classList.toggle('open');
    });
  });


  // Sign-in chooser: one button, two doors (CA firm workspace / client portal).
  var si = nav.querySelector('.nav-right a[href$="login.html"]');
  if (si) {
    var root = si.getAttribute('href').replace(/login\.html$/, '');
    var ca = root + 'login.html', cl = root + 'portal/login.html';
    var chev = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
    var item = function (href, t, d, ic) {
      return '<a href="' + href + '" role="menuitem" class="si-item"><span class="si-ic">' + ic + '</span><span><span class="si-t">' + t + '</span><span class="si-d">' + d + '</span></span></a>';
    };
    var icCa = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/></svg>';
    var icCl = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>';
    var menuHtml = item(ca, 'CA firm', 'Partners &amp; staff — your practice workspace', icCa) +
                   item(cl, 'Client', 'Upload documents, track filings, pay invoices', icCl);

    var wrap = document.createElement('div');
    wrap.className = 'si-wrap';
    wrap.innerHTML = '<button type="button" class="btn btn-ghost si-btn" aria-haspopup="menu" aria-expanded="false">Sign in ' + chev + '</button>' +
      '<div class="si-menu" role="menu">' + menuHtml + '</div>';
    si.parentNode.replaceChild(wrap, si);
    var sb = wrap.querySelector('.si-btn');
    var setOpen = function (o) { wrap.classList.toggle('open', o); sb.setAttribute('aria-expanded', o ? 'true' : 'false'); };
    sb.addEventListener('click', function (e) { e.stopPropagation(); setOpen(!wrap.classList.contains('open')); });
    document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });

    // Phone menu: both sign-ins at the bottom of the hamburger menu.
    var links = nav.querySelector('.nav-links');
    if (links) {
      var m = document.createElement('div');
      m.className = 'm-signin';
      m.innerHTML = '<div class="m-signin-label">Sign in</div>' + menuHtml;
      links.appendChild(m);
    }
  }

  // Close the menu after following any link inside it (incl. same-page #anchors).
  nav.querySelectorAll('.nav-links a').forEach(function (a) {
    a.addEventListener('click', close);
  });

  mq.addEventListener ? mq.addEventListener('change', close) : mq.addListener(close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
})();
