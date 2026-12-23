/* Energy and Environmental Geomechanics Group — site script */

var LAST_UPDATED = '2026-12-23'; // YYYY-MM-DD, shown in every page footer

(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var lang = root.lang === 'fr' ? 'fr' : 'en';
  var MOBILE_MAX = 860;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasObserver = 'IntersectionObserver' in window;

  var TEXT = {
    en: {
      updated: 'Last updated: ', locale: 'en-GB', shown: 'publications shown', top: 'Back to top',
      exported: 'BibTeX file downloaded.', exportError: 'Some citations could not be exported.'
    },
    fr: {
      updated: 'Dernière mise à jour : ', locale: 'fr-CA', shown: 'publications affichées', top: 'Retour en haut de la page',
      exported: 'Fichier BibTeX téléchargé.', exportError: 'Certaines citations n’ont pas pu être exportées.'
    }
  }[lang];

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function isMobile() { return window.innerWidth <= MOBILE_MAX; }
  function scrollY() { return window.pageYOffset || root.scrollTop; }
  function normalize(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

  var scrollHandlers = [];
  function onScroll(fn) { scrollHandlers.push(fn); }
  function initScroll() {
    var ticking = false;
    function run() { scrollHandlers.forEach(function (fn) { fn(); }); ticking = false; }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(run); }
    }, { passive: true });
    run();
  }

  function lastUpdated() {
    var date = new Date(LAST_UPDATED + 'T12:00:00');
    var text = isNaN(date) ? LAST_UPDATED : date.toLocaleDateString(TEXT.locale, { day: 'numeric', month: 'long', year: 'numeric' });
    $$('[data-last-updated]').forEach(function (el) { el.textContent = TEXT.updated + text; });
  }

  function navHeight() {
    var nav = $('.nav');
    if (!nav) return;
    var bar = $('.nav__bar', nav);
    function set() {
      var h = isMobile() && bar ? bar.offsetHeight : nav.offsetHeight;
      root.style.setProperty('--nav-h', h + 'px');
    }
    set();
    if ('ResizeObserver' in window) new ResizeObserver(set).observe(nav);
    else window.addEventListener('resize', set);
  }

  function mobileMenu() {
    var toggle = $('.nav__toggle');
    var menu = doc.getElementById('nav-menu');
    if (!toggle || !menu) return;
    function isOpen() { return toggle.getAttribute('aria-expanded') === 'true'; }
    function setOpen(open) {
      toggle.setAttribute('aria-expanded', String(open));
      menu.classList.toggle('is-open', open);
    }
    toggle.addEventListener('click', function () { setOpen(!isOpen()); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    doc.addEventListener('click', function (e) { if (isOpen() && !e.target.closest('.nav')) setOpen(false); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) { setOpen(false); toggle.focus(); }
    });
    window.addEventListener('resize', function () { if (!isMobile()) setOpen(false); });
  }

  function profileCard() {
    var card = $('.profile');
    var toggle = card && $('.profile__toggle', card);
    if (!toggle) return;
    function setOpen(open) {
      toggle.setAttribute('aria-expanded', String(open));
      card.classList.toggle('is-open', open);
    }
    toggle.addEventListener('click', function () { setOpen(toggle.getAttribute('aria-expanded') !== 'true'); });
    window.addEventListener('resize', function () { if (!isMobile()) setOpen(false); });
  }

  function photoFallback() {
    function swap(img) {
      if (!img.parentNode || img.dataset.swapped) return;
      img.dataset.swapped = '1';
      var box = doc.createElement('div');
      box.className = (img.className ? img.className + ' ' : '') + 'avatar';
      box.setAttribute('aria-hidden', 'true');
      box.textContent = img.getAttribute('data-initials') || '';
      img.parentNode.replaceChild(box, img);
    }
    $$('img[data-initials]').forEach(function (img) {
      img.addEventListener('error', function () { swap(img); });
      if (img.complete && img.naturalWidth === 0) swap(img);
    });
  }

  function reveal() {
    var items = $$('[data-reveal],[data-stagger],[data-pop]');
    if (!items.length) return;
    if (!hasObserver || reduceMotion) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    $$('[data-stagger]').forEach(function (list) {
      Array.prototype.forEach.call(list.children, function (child, i) {
        child.style.transitionDelay = Math.min(i, 8) * 70 + 'ms';
      });
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  }

  function timelines() {
    var lists = $$('.timeline');
    if (!lists.length) return;
    function showAll(list) {
      list.style.setProperty('--fill', '100%');
      $$('.timeline__item', list).forEach(function (i) { i.classList.add('is-on'); });
    }
    if (!hasObserver || reduceMotion) { lists.forEach(showAll); return; }
    var visible = [];
    function update(list) {
      var rect = list.getBoundingClientRect();
      var height = rect.height || 1;
      var seen = Math.min(Math.max(window.innerHeight - rect.top, 0), height);
      list.style.setProperty('--fill', (seen / height * 100) + '%');
      $$('.timeline__item', list).forEach(function (item) {
        if (item.getBoundingClientRect().top < window.innerHeight * 0.9) item.classList.add('is-on');
      });
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var i = visible.indexOf(e.target);
        if (e.isIntersecting && i === -1) { visible.push(e.target); update(e.target); }
        else if (!e.isIntersecting && i !== -1) visible.splice(i, 1);
      });
    }, { threshold: 0.15 });
    lists.forEach(function (l) { io.observe(l); });
    onScroll(function () { visible.forEach(update); });
  }

  function publicationFilter() {
    var input = doc.getElementById('pub-filter');
    if (!input) return;
    var items = $$('.refs li');
    var groups = $$('.pub-year').map(function (g) { return { el: g, items: $$('.refs li', g) }; });
    var yearSelect = doc.getElementById('pub-year');
    var topicSelect = doc.getElementById('pub-topic');
    var reset = doc.getElementById('pub-reset');
    var download = doc.getElementById('pub-download');
    var none = doc.getElementById('pub-none');
    var count = doc.getElementById('pub-count');
    var exportStatus = doc.getElementById('pub-export-status');
    var index = items.map(function (li) { return normalize(li.textContent); });
    var itemYears = items.map(function (li) {
      var group = li.closest('.pub-year');
      return group ? group.id.slice(1) : '';
    });
    var topics = {
      energy: /geothermal|geo.?energy|energy storage|thermal|heat pump|sagd|heat exchanger/,
      frozen: /frozen|freezing|freeze|thaw|permafrost|cryosuction|ice/,
      poromechanics: /poro|finite element|coupled|computational|homogenization|numerical model|modeling|modelling/,
      geomechanics: /rock|soil|mudrock|shale|clay|stress|geomechanical|geotechnical/
    };

    function filter() {
      var q = normalize(input.value.trim());
      var year = yearSelect ? yearSelect.value : '';
      var topic = topicSelect ? topicSelect.value : '';
      var topicPattern = topics[topic];
      var shown = 0;
      if (exportStatus) exportStatus.textContent = '';
      items.forEach(function (li, i) {
        var match = (!q || index[i].indexOf(q) !== -1) &&
          (!year || itemYears[i] === year) &&
          (!topicPattern || topicPattern.test(index[i]));
        li.hidden = !match;
        if (match) shown++;
      });
      groups.forEach(function (g) {
        g.el.hidden = !g.items.some(function (li) { return !li.hidden; });
      });
      if (none) none.hidden = shown !== 0;
      if (count) {
        var active = q || year || topic;
        count.textContent = active ? shown + ' / ' + items.length + ' ' + TEXT.shown : '';
        count.hidden = !active;
      }
      if (download) download.disabled = shown === 0;
    }

    function bibtexEscape(value) {
      return value.replace(/[\\{}]/g, '\\$&').replace(/([%&#_$])/g, '\\$1');
    }

    function citationToBibTeX(li, index) {
      var journal = $('em', li);
      var doiLink = $('.doi[href^="https://doi.org/"]', li);
      var beforeJournal = '';
      Array.prototype.some.call(li.childNodes, function (node) {
        if (node === journal) return true;
        if (node.nodeType === 1 && node.matches('.doi')) return false;
        beforeJournal += node.textContent;
        return false;
      });
      var citation = beforeJournal.trim();
      var match = citation.match(/^(.*?)\s+\((\d{4})\)\.\s+([\s\S]+)$/);
      if (!match) return null;
      var authors = match[1].replace(/,\s*et al\.?$/i, '').split(',')
        .map(function (author) { return author.trim(); }).filter(Boolean);
      if (/,\s*et al\.?$/i.test(match[1])) authors.push('others');
      if (!authors.length) return null;
      var title = match[3].trim().replace(/\.\s*$/, '');
      var year = match[2];
      var journalTitle = journal ? journal.textContent.trim() : '';
      var journalType = normalize(journalTitle);
      var type = /conference|symposium|proceedings/.test(journalType) ? 'inproceedings' :
        /preprint|research square/.test(journalType) ? 'misc' : journal ? 'article' : 'misc';
      var fields = [
        '  author = {' + bibtexEscape(authors.join(' and ')) + '}',
        '  title = {' + bibtexEscape(title) + '}',
        '  year = {' + year + '}'
      ];
      if (journalTitle) {
        var publicationField = type === 'article' ? 'journal' : type === 'inproceedings' ? 'booktitle' : 'howpublished';
        fields.push('  ' + publicationField + ' = {' + bibtexEscape(journalTitle) + '}');
      }
      if (doiLink) fields.push('  doi = {' + doiLink.href.replace('https://doi.org/', '') + '}');
      return '@' + type + '{publication' + year + (index + 1) + ',\n' + fields.join(',\n') + '\n}';
    }

    function downloadBibTeX() {
      var selected = items.filter(function (li) { return !li.hidden; });
      var entries = selected.map(function (li) { return citationToBibTeX(li, items.indexOf(li)); });
      var valid = entries.filter(Boolean);
      if (!valid.length) {
        if (exportStatus) exportStatus.textContent = TEXT.exportError;
        return;
      }
      var blob = new Blob([valid.join('\n\n') + '\n'], { type: 'application/x-bibtex;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var link = doc.createElement('a');
      link.href = url;
      link.download = 'geo-mechanics-publications.bib';
      doc.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      if (exportStatus) exportStatus.textContent = valid.length === selected.length ? TEXT.exported : TEXT.exportError;
    }

    input.addEventListener('input', filter);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && input.value) { input.value = ''; filter(); }
    });
    if (yearSelect) yearSelect.addEventListener('change', filter);
    if (topicSelect) topicSelect.addEventListener('change', filter);
    if (reset) reset.addEventListener('click', function () {
      input.value = '';
      if (yearSelect) yearSelect.value = '';
      if (topicSelect) topicSelect.value = '';
      if (exportStatus) exportStatus.textContent = '';
      filter();
      input.focus();
    });
    if (download) download.addEventListener('click', downloadBibTeX);
    $$('.chips a').forEach(function (link) {
      link.addEventListener('click', function () {
        if (yearSelect) yearSelect.value = link.hash.slice(2);
        filter();
      });
    });
  }

  function scrollEffects() {
    if (reduceMotion) return;
    var nav = $('.nav');
    var bar = doc.createElement('div');
    bar.className = 'progress';
    bar.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(bar);
    onScroll(function () {
      var y = scrollY();
      var max = root.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
      if (nav) nav.classList.toggle('is-scrolled', y > 10);
    });
  }

  function backToTop() {
    var btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = 'to-top';
    btn.setAttribute('aria-label', TEXT.top);
    btn.title = TEXT.top;
    doc.body.appendChild(btn);
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    onScroll(function () { btn.classList.toggle('is-visible', scrollY() > 600); });
  }

  lastUpdated();
  navHeight();
  mobileMenu();
  profileCard();
  photoFallback();
  reveal();
  timelines();
  publicationFilter();
  scrollEffects();
  backToTop();
  initScroll();
})();
