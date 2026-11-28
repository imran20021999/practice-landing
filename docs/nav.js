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

  // Close the menu after following any link inside it (incl. same-page #anchors).
  nav.querySelectorAll('.nav-links a').forEach(function (a) {
    a.addEventListener('click', close);
  });

  mq.addEventListener ? mq.addEventListener('change', close) : mq.addListener(close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
})();
