/* Добавляется поверх зеркала agents.balibaza.com: только контакты Валерии и статистика визитов. */
(function () {
  'use strict';

  var SB_URL = 'https://vdbpawmmynbtebzinxuu.supabase.co/rest/v1/';
  var SB_KEY = 'sb_publishable_f6fL-A3TuCbWJjdmsMrOnQ_0B6S6_lF';

  // Белый список: любой другой телефон или Telegram со страницы убирается, даже если на сайте появится новый менеджер.
  var ALLOWED = /^(https:\/\/wa\.me\/6281139908903|https:\/\/t\.me\/(agent_bali_baza|\+6281139908903|balibazapartners|balibazaagents)|tel:\+6281139908903)\/?(\?.*)?$/i;
  var CONTACT = /^(tel:|https?:\/\/(wa\.me|t\.me|api\.whatsapp\.com)\/)/i;

  var PROJECTS = { kedungu: 'Kedungu', origins: 'Origins', heights: 'The Heights', gate11: 'Gate 11', sunset: 'Sunset Village', gemini: 'Gemini' };
  var SECTIONS = { projects: 'Все проекты', 'new-year': 'Новогодние офферы', about: 'О компании', resources: 'Материалы', partnership: 'Условия партнёрства', team: 'Контакты' };

  function isForeignContact(url) {
    return CONTACT.test(url) && !ALLOWED.test(url);
  }

  function findResource(url, project, materials) {
    var list = (materials && materials.projects) || [];
    var own = list.filter(function (p) { return p.id === project; });
    var pools = own.concat(list);
    for (var i = 0; i < pools.length; i++) {
      var p = pools[i];
      if (p.folder_url === url) return { project: p.id, label: 'Папка проекта' };
      var hit = (p.resources || []).filter(function (r) { return r.url === url; })[0];
      if (hit) return { project: p.id, label: hit.label_ru || hit.label_en };
    }
    var general = ((materials && materials.general) || []).filter(function (r) { return r.url === url; })[0];
    return general ? { project: 'general', label: general.label_ru || general.label_en } : null;
  }

  function withProject(project, label) {
    return PROJECTS[project] ? PROJECTS[project] + ' · ' + label : label;
  }

  function linkLabel(url, project, text, materials) {
    if (/wa\.me|whatsapp/i.test(url)) return 'Написал(а) в WhatsApp';
    if (/t\.me\/(agent_bali_baza|\+)/i.test(url)) return 'Написал(а) в Telegram';
    if (/t\.me\/balibaza(partners|agents)/i.test(url)) return 'Открыл(а) Telegram-канал';
    if (/\/\/drive\.google\.com\//.test(url) && text === 'Google Drive ↗') return 'Открыл(а) все материалы на Google Drive';
    var found = findResource(url, project, materials);
    if (found) return withProject(found.project === 'general' ? project : found.project, found.label);
    return withProject(project, text || url);
  }

  function viewOf(hash) {
    var raw = String(hash || '').replace(/^#/, '');
    var m = raw.match(/^projects?\/([a-z0-9-]+)$/);
    if (m) return { label: 'Открыл(а) проект: ' + (PROJECTS[m[1]] || m[1]), project: m[1] };
    return SECTIONS[raw] ? { label: 'Раздел: ' + SECTIONS[raw], project: 'general' } : null;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { isForeignContact: isForeignContact, linkLabel: linkLabel, viewOf: viewOf };
    return;
  }

  /* ---------- Только свои контакты ---------- */
  function keepOwnContacts() {
    document.querySelectorAll('a[href]').forEach(function (a) {
      if (!isForeignContact(a.getAttribute('href'))) return;
      var card = a.closest('.person-card');
      (card || a).remove();
    });
  }
  new MutationObserver(keepOwnContacts).observe(document.documentElement, { childList: true, subtree: true });
  keepOwnContacts();

  /* ---------- Статистика ---------- */
  var ref = new URLSearchParams(location.search).get('ref') || 'direct';

  function send(table, row) {
    try {
      fetch(SB_URL + table, {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Prefer: 'return=minimal' },
        body: JSON.stringify(row)
      }).catch(function () {});
    } catch (e) { /* Статистика не должна ломать страницу. */ }
  }

  function track(label, project, url) {
    send('partner_clicks', { ref: ref, link_label: String(label).slice(0, 120), project: project || 'general', link_url: String(url || location.href).slice(0, 300) });
  }

  var lang = 'en';
  try { if (localStorage.getItem('bali-baza-partners-language') === 'ru') lang = 'ru'; } catch (e) { /* без хранилища */ }
  send('partner_visits', { ref: ref, lang: lang, user_agent: navigator.userAgent.slice(0, 200) });

  function trackView() {
    var view = viewOf(location.hash);
    if (view) track(view.label, view.project);
  }
  window.addEventListener('hashchange', trackView);
  trackView();

  function currentProject(node) {
    var holder = node.closest('[data-project]');
    if (holder) return holder.dataset.project;
    var view = viewOf(location.hash);
    return view ? view.project : 'general';
  }

  function visibleText(node) {
    var copy = node.cloneNode(true);
    copy.querySelectorAll('.sr-only, .arrow, .language-badge, [aria-hidden="true"]').forEach(function (n) { n.remove(); });
    return copy.textContent.trim().replace(/\s+/g, ' ').slice(0, 80);
  }

  function onClick(event) {
    if (event.type === 'auxclick' && event.button !== 1) return;
    var node = event.target.closest && event.target.closest('a[href], button');
    if (!node) return;
    var project = currentProject(node);

    if (node.tagName === 'A') {
      var href = node.getAttribute('href');
      if (href.charAt(0) === '#') return; // переходы внутри сайта считает hashchange
      var label = node.classList.contains('ny-client-button')
        ? withProject(project, 'Новогодний оффер для клиента (' + visibleText(node) + ')')
        : linkLabel(node.href, project, visibleText(node), window.PARTNER_MATERIALS);
      track(label, project, node.href);
      return;
    }

    if (node.classList.contains('bb-theme')) track('Тема: ' + (document.documentElement.dataset.theme === 'dark' ? 'светлая' : 'тёмная'), 'general');
    else if (node.dataset.language) track('Переключил(а) язык: ' + node.dataset.language.toUpperCase(), 'general');
    else if (node.classList.contains('gallery-tile')) track(withProject(project, 'Смотрел(а) фото'), project);
    else if (node.dataset.test === 'copy-registration') track('Скопировал(а) условия фиксации клиента', 'general');
    else if (node.classList.contains('ny-jump')) track('Новогодние офферы: ' + visibleText(node), 'general');
  }
  document.addEventListener('click', onClick, true);
  document.addEventListener('auxclick', onClick, true);

  var searchTimer;
  document.addEventListener('input', function (event) {
    if (event.target.id !== 'project-search') return;
    var value = event.target.value.trim();
    clearTimeout(searchTimer);
    if (value.length > 1) searchTimer = setTimeout(function () { track('Искал(а): ' + value, 'general'); }, 1500);
  }, true);
})();
