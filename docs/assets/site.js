// Petits comportements du site, sans dépendance.
(function () {
  // 1. Le bouton FR/EN mène à la même page dans l'autre langue.
  var alt = document.querySelector('meta[name="alt-lang-href"]');
  var lang = (document.querySelector('meta[name="site-lang"]') || {}).content || 'en';
  if (alt) {
    document.querySelectorAll('.navbar a.nav-link').forEach(function (a) {
      var t = a.textContent.trim();
      if ((lang === 'en' && t === 'FR') || (lang === 'fr' && t === 'EN')) {
        a.setAttribute('href', alt.content);
        a.setAttribute('hreflang', lang === 'en' ? 'fr' : 'en');
        a.addEventListener('click', function () { try { localStorage.setItem('site-lang', lang === 'en' ? 'fr' : 'en'); } catch (e) {} });
      }
    });
  }

  // 2. Suggestion discrète de la version française (jamais de redirection forcée).
  try {
    var chosen = localStorage.getItem('site-lang');
    var nav = (navigator.language || '').toLowerCase();
    if (alt && lang === 'en' && !chosen && nav.indexOf('fr') === 0) {
      var box = document.createElement('div');
      box.className = 'lang-hint';
      box.innerHTML = '<span>Ce site existe en français.</span> <a href="' + alt.content + '">Version française →</a><button type="button" aria-label="Fermer">×</button>';
      box.querySelector('a').addEventListener('click', function () { localStorage.setItem('site-lang', 'fr'); });
      box.querySelector('button').addEventListener('click', function () { localStorage.setItem('site-lang', 'en'); box.remove(); });
      document.body.appendChild(box);
    }
  } catch (e) {}
  (function () {
    var now = new Date();
    document.querySelectorAll('.srow[data-cat="current"]').forEach(function (el) {
      var e = el.getAttribute('data-end');
      if (!e) return;
      var fin = /^\d{4}$/.test(e) ? new Date(+e, 11, 31, 23, 59) : new Date(e + 'T23:59:59');
      if (fin < now) {
        el.setAttribute('data-cat', 'alumni');
        var dot = el.querySelector('.srow__dot');
        if (dot) dot.className = 'srow__dot srow__dot--alumni';
      }
    });
    document.querySelectorAll('.students .filters .chip').forEach(function (c) {
      var f = c.getAttribute('data-filter'), n = c.querySelector('.count');
      if (!n || f === 'all') return;
      n.textContent = document.querySelectorAll('.students .srow[data-cat="' + f + '"]').length;
    });
  })();

  // 3. Filtres (publications, communications).
  document.querySelectorAll('.filters').forEach(function (bar) {
    var scope = bar.parentElement;
    bar.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.chip');
      if (!btn) return;
      var f = btn.getAttribute('data-filter');
      bar.querySelectorAll('.chip').forEach(function (c) {
        var on = c === btn; c.classList.toggle('is-active', on); c.setAttribute('aria-pressed', on);
      });
      scope.querySelectorAll('[data-cat]').forEach(function (el) {
        if (el.classList.contains('group') && !bar.closest('.teaching')) return;
        el.hidden = !(f === 'all' || el.getAttribute('data-cat') === f);
      });
      scope.querySelectorAll('.group').forEach(function (g) {
        var items = g.querySelectorAll('.card-x, .talk, .srow');
        var any = Array.prototype.some.call(items, function (i) { return !i.hidden; });
        g.hidden = !any;
      });
    });
  });

  // 4. Boutons « copier » (BibTeX, bio).
  document.addEventListener('click', function (ev) {
    var btn = ev.target.closest('.copy-btn');
    if (!btn) return;
    var box = btn.parentElement;
    var src = box.querySelector('pre code') || box.querySelector('.bio-text:not([hidden])');
    if (!src || !navigator.clipboard) return;
    navigator.clipboard.writeText(src.innerText.trim());
    var label = btn.textContent;
    btn.textContent = btn.getAttribute('data-copied') || 'copied';
    btn.classList.add('is-done');
    setTimeout(function () { btn.textContent = label; btn.classList.remove('is-done'); }, 1400);
  });

  // 5. Bio prête à copier : bascule EN/FR.
  document.querySelectorAll('.seg').forEach(function (seg) {
    seg.addEventListener('click', function (ev) {
      var b = ev.target.closest('.seg__btn');
      if (!b) return;
      var want = b.getAttribute('data-lang');
      seg.querySelectorAll('.seg__btn').forEach(function (x) { x.classList.toggle('is-active', x === b); });
      seg.parentElement.querySelectorAll('.bio-text').forEach(function (p) { p.hidden = p.getAttribute('data-lang') !== want; });
    });
  });

  // 6. Ouvrir automatiquement le repliable de la carte ciblée par un lien (#id).
  if (location.hash) {
    var el = document.getElementById(location.hash.slice(1));
    if (el && el.tagName === 'DETAILS') el.open = true;
    if (el) el.querySelectorAll('details.fold--talks').forEach(function (d) { d.open = true; });
  }

  // 6. « À venir » calculé à l'ouverture de la page, sans reconstruire le site.
  var d0 = new Date();
  var today = d0.getFullYear() + '-' + String(d0.getMonth() + 1).padStart(2, '0') + '-' + String(d0.getDate()).padStart(2, '0');
  document.querySelectorAll('.talk[data-date]').forEach(function (el) {
    var up = el.getAttribute('data-date') > today;
    el.classList.toggle('talk--upcoming', up);
    var tag = el.querySelector('.tag--upcoming');
    if (tag) tag.hidden = !up;
  });
  document.querySelectorAll('.news__item[data-date]').forEach(function (el) {
    el.classList.toggle('news__item--up', el.getAttribute('data-date') > today);
  });

  // 7. Enseignement : cours de la session en cours en doré, sessions à venir signalées.
  var banner = document.querySelector('.now-teaching');
  var nowCourses = [];
  document.querySelectorAll('.inst--university .term[data-start]').forEach(function (t) {
    var card = t.closest('.crow');
    var b = t.querySelector('.term__badge');
    if (t.dataset.start <= today && today <= t.dataset.end) {
      t.classList.add('term--now');
      if (b && banner) { b.textContent = banner.getAttribute('data-now'); b.hidden = false; }
      if (card && nowCourses.indexOf(card) < 0) { card.classList.add('crow--now'); nowCourses.push(card); }
    } else if (t.dataset.start > today) {
      t.classList.add('term--next');
      if (b && banner) { b.textContent = banner.getAttribute('data-upcoming'); b.hidden = false; }
    }
  });
  if (banner && nowCourses.length) {
    banner.querySelector('.now-teaching__label').textContent = banner.getAttribute('data-now');
    var box = banner.querySelector('.now-teaching__courses');
    nowCourses.forEach(function (card) {
      var a = document.createElement('a');
      a.href = '#' + card.id; a.className = 'chip chip--link';
      a.textContent = card.querySelector('.course__code').textContent + ' · ' + card.querySelector('.course__title').textContent.trim();
      a.addEventListener('click', function () { card.open = true; });
      box.appendChild(a);
    });
    banner.hidden = false;
  }
})();

// Liens externes, PDF et zip : ouverture dans un nouvel onglet
document.addEventListener("click", function (e) {
  var a = e.target.closest && e.target.closest("a[href]");
  if (!a || !/^(https?|file):$/.test(a.protocol)) return;
  var externe = a.host !== location.host;
  var fichier = /\.(pdf|zip)$/i.test(a.pathname);
  if (externe || fichier) {
    a.target = "_blank";
    a.rel = "noopener";
  }
}, true);