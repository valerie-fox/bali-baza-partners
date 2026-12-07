/* Свои дополнения поверх зеркала: тема, раздел «Контакты», канал и ссылки. */
(function () {
  'use strict';

  // Общая папка Google Drive со всеми материалами — кнопка в шапке.
  var DRIVE_URL = 'https://drive.google.com/drive/folders/1Zu4VXWBRVyunOrrdM6W4xNSCn4OuGpn_';

  var VALERIIA = { telegram: 'https://t.me/agent_bali_baza', whatsapp: 'https://wa.me/6281139908903' };

  var TEXT = {
    ru: {
      contacts: 'Контакты', drive: 'Google Drive', eyebrow: '04 / Контакты', title: 'Напишите мне\nнапрямую.',
      intro: 'Вопрос по проекту, нужные материалы или следующий шаг с клиентом — я на связи.',
      note: 'Помогу уточнить детали проекта и подобрать материалы для вашего клиента.', role: 'Работа с партнёрами',
      getInTouch: 'Связаться со мной', confirm: 'Уточнить условия',
      channelEyebrow: 'Партнёрский канал', channelTitle: 'Будьте в курсе', channelBody: 'Актуальные условия, акции и апдейты по проектам в Telegram.',
      channelButton: 'Подписаться на канал', channel: 'balibazapartners', otherChannel: 'English channel', other: 'balibazaagents',
      footerChannel: 'Telegram-канал', toLight: 'Включить светлую тему', toDark: 'Включить тёмную тему'
    },
    en: {
      contacts: 'Contacts', drive: 'Google Drive', eyebrow: '04 / Contacts', title: 'Message me\ndirectly.',
      intro: 'A project question, materials or the next step with a client — I am here to help.',
      note: 'I can confirm project details and put together the right materials for your client.', role: 'Partner relations',
      getInTouch: 'Get in touch', confirm: 'Confirm the terms',
      channelEyebrow: 'Partner channel', channelTitle: 'Stay updated', channelBody: 'Current terms, offers and project updates on Telegram.',
      channelButton: 'Join the channel', channel: 'balibazaagents', otherChannel: 'Канал на русском', other: 'balibazapartners',
      footerChannel: 'Telegram channel', toLight: 'Switch to light theme', toDark: 'Switch to dark theme'
    }
  };

  // Единственное отличие в данных от agents.balibaza.com (просьба Валерии): срок лизхолда округлён.
  // Если на сайте компании цифры изменятся, замена перестанет срабатывать и покажутся их новые значения.
  var LEASE = [
    [/26 лет 2–5 (месяцев|мес\.)/g, '26 лет'], [/26 years 2–5 months/g, '26 years'],
    [/28 лет 7–10 (месяцев|мес\.)/g, '29 лет'], [/28 years 7–10 months/g, '29 years']
  ];
  function roundLease(text) {
    return LEASE.reduce(function (result, rule) { return result.replace(rule[0], rule[1]); }, text);
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { roundLease: roundLease };
    return;
  }

  var root = document.documentElement;
  var lang = function () { return root.lang === 'ru' ? 'ru' : 'en'; };
  var t = function () { return TEXT[lang()]; };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function external(text, url, className) {
    var a = el('a', className, text);
    a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    return a;
  }
  // Пишем только при отличии: иначе наблюдатель за страницей будет вызывать сам себя.
  function setText(node, text) {
    if (node && node.textContent !== text) node.textContent = text;
  }
  // Меняет только подпись, сохраняя стрелку внутри ссылки.
  function setLabel(node, text) {
    var first = node && node.firstChild;
    if (first && first.nodeType === 3 && first.nodeValue !== text) first.nodeValue = text;
  }

  var ICONS = {
    sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>',
    moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.500 4 8.5 8.5 0 1 0 20 14.5Z"/></svg>'
  };

  function themeButton() {
    var button = document.querySelector('.bb-theme');
    if (!button) {
      var switcher = document.querySelector('.language-switch');
      if (!switcher) return;
      button = el('button', 'bb-theme');
      button.type = 'button';
      button.addEventListener('click', function () {
        var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
        root.dataset.theme = next;
        try { localStorage.setItem('bb-theme', next); } catch (e) { /* без хранилища */ }
        themeButton();
      });
      switcher.after(button);
    }
    var dark = root.dataset.theme === 'dark';
    var icon = dark ? 'sun' : 'moon';
    if (button.dataset.icon !== icon) { button.dataset.icon = icon; button.innerHTML = ICONS[icon]; }
    var label = dark ? t().toLight : t().toDark;
    if (button.getAttribute('aria-label') !== label) { button.setAttribute('aria-label', label); button.title = label; }
  }

  function header() {
    var nav = document.getElementById('main-nav');
    if (!nav) return;
    setText(nav.querySelector('[data-nav="team"]'), t().contacts);
    if (DRIVE_URL && !nav.querySelector('.bb-drive')) nav.append(external(t().drive + ' ↗', DRIVE_URL, 'bb-drive'));
  }

  function footer() {
    var foot = document.querySelector('.site-footer');
    if (!foot) return;
    var own = foot.querySelector('.footer-link:not(.bb-foot-link)');
    setText(own, t().contacts);
    var box = foot.querySelector('.bb-foot');
    if (!box) {
      box = el('div', 'bb-foot');
      box.append(external('WhatsApp', VALERIIA.whatsapp, 'footer-link bb-foot-link'), external('Telegram', VALERIIA.telegram, 'footer-link bb-foot-link'), external('', '#', 'footer-link bb-foot-link bb-foot-channel'));
      foot.insertBefore(box, own);
    }
    var channel = box.querySelector('.bb-foot-channel');
    var url = 'https://t.me/' + t().channel;
    if (channel.getAttribute('href') !== url) channel.href = url;
    setText(channel, t().footerChannel);
  }

  function channelPanel() {
    var panel = el('aside', 'bb-channel');
    panel.append(
      el('p', 'eyebrow', t().channelEyebrow),
      el('h2', '', t().channelTitle),
      el('p', 'bb-channel-body', t().channelBody),
      el('p', 'bb-channel-handle', '@' + t().channel),
      external(t().channelButton + ' ↗', 'https://t.me/' + t().channel, 'button button-paper'),
      external(t().otherChannel + ' · @' + t().other, 'https://t.me/' + t().other, 'bb-channel-other')
    );
    return panel;
  }

  function contactsPage() {
    var page = document.querySelector('.team-page');
    if (!page) return;
    var title = t().contacts + ' · Bali Baza Partners';
    if (document.title !== title) document.title = title;
    setText(page.querySelector('.page-heading .eyebrow'), t().eyebrow);
    setText(page.querySelector('.page-heading h1'), t().title);
    setText(page.querySelector('.heading-intro'), t().intro);
    setText(page.querySelector('.team-note'), t().note);
    setText(page.querySelector('.person-body .eyebrow'), t().role);
    var grid = page.querySelector('.team-grid');
    if (grid && !grid.querySelector('.bb-channel')) { grid.classList.add('bb-solo'); grid.append(channelPanel()); }
  }

  // Раньше можно было выбрать менеджера из двух, теперь он один.
  function managerLinks() {
    document.querySelectorAll('.partnership-page a[href="#team"]').forEach(function (a) {
      setLabel(a, a.classList.contains('button') ? t().getInTouch : t().confirm);
    });
  }

  function leaseTerms() {
    var app = document.getElementById('app');
    if (!app) return;
    var walker = document.createTreeWalker(app, NodeFilter.SHOW_TEXT);
    for (var node = walker.nextNode(); node; node = walker.nextNode()) {
      var rounded = roundLease(node.nodeValue);
      if (rounded !== node.nodeValue) node.nodeValue = rounded;
    }
  }

  function apply() {
    leaseTerms();
    themeButton();
    header();
    footer();
    contactsPage();
    managerLinks();
  }

  new MutationObserver(apply).observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['lang'] });
  document.addEventListener('DOMContentLoaded', apply);
  apply();
})();
