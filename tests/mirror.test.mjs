import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const bb = require('../bb.js');
const page = require('../api/page.js');

const materials = {
  general: [{ label_ru: 'Презентация компании', url: 'https://drive.google.com/general' }],
  projects: [{ id: 'kedungu', folder_url: 'https://drive.google.com/folder-k', resources: [{ label_ru: 'Цены и шахматка', url: 'https://docs.google.com/k' }] }],
};

test('only Valeriia contacts and company channels are allowed', () => {
  for (const url of ['https://wa.me/6281139908903', 'https://t.me/agent_bali_baza', 'https://t.me/balibazapartners', 'https://drive.google.com/x', '#team']) {
    assert.equal(bb.isForeignContact(url), false, url);
  }
  for (const url of ['https://wa.me/6281139909104', 'https://t.me/denis_bali_baza', 'tel:+6281139909104', 'https://api.whatsapp.com/send?phone=6281139909104', 'https://wa.me/62811399089030']) {
    assert.equal(bb.isForeignContact(url), true, url);
  }
});

test('click labels are Russian and name the project', () => {
  assert.equal(bb.linkLabel('https://docs.google.com/k', 'kedungu', 'Prices & availability', materials), 'Kedungu · Цены и шахматка');
  assert.equal(bb.linkLabel('https://drive.google.com/folder-k', 'kedungu', 'Open project folder', materials), 'Kedungu · Папка проекта');
  assert.equal(bb.linkLabel('https://drive.google.com/general', 'general', 'Company presentation', materials), 'Презентация компании');
  assert.equal(bb.linkLabel('https://wa.me/6281139908903', 'general', 'WhatsApp', materials), 'Написал(а) в WhatsApp');
  assert.equal(bb.linkLabel('https://t.me/agent_bali_baza', 'general', 'Telegram', materials), 'Написал(а) в Telegram');
  assert.equal(bb.linkLabel('https://t.me/balibazaagents', 'general', 'Join', materials), 'Открыл(а) Telegram-канал');
  assert.equal(bb.linkLabel('https://example.com/a', 'origins', 'Something new', materials), 'Origins · Something new');
});

test('page views are described from the address', () => {
  assert.deepEqual(bb.viewOf('#project/heights'), { label: 'Открыл(а) проект: The Heights', project: 'heights' });
  assert.deepEqual(bb.viewOf('#new-year'), { label: 'Раздел: Новогодние офферы', project: 'general' });
  assert.equal(bb.viewOf('#main'), null);
  assert.equal(bb.viewOf(''), null);
});

test('own styles, dark default and scripts are injected once', () => {
  const html = page.inject('<head><title>x</title></head><body><p></p></body>');
  assert.match(html, /bb\.css[\s\S]*dataset\.theme[\s\S]*<\/head>/);
  assert.match(html, /<p><\/p><script src="\/bb\.js"><\/script>\n<script src="\/bb-ui\.js"><\/script>\n<\/body>/);
  assert.equal(html.match(/bb-ui\.js/g).length, 1);
  assert.match(page.inject('<p>no body tag</p>'), /bb\.js/);
});

function fakeResponse() {
  return { statusCode: 200, headers: {}, body: '', setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, end(b = '') { this.body = b; } };
}

test('page serves the upstream site, or the old hub when upstream is down, keeping ref', async () => {
  const realFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response('<body></body>', { status: 200 });
    const ok = fakeResponse();
    await page({ url: '/?ref=anna' }, ok);
    assert.equal(ok.statusCode, 200);
    assert.match(ok.body, /bb\.js/);

    for (const broken of [async () => new Response('x', { status: 500 }), async () => { throw new Error('down'); }]) {
      globalThis.fetch = broken;
      const res = fakeResponse();
      await page({ url: '/?ref=anna' }, res);
      assert.equal(res.statusCode, 302);
      assert.equal(res.headers.location, '/old/?ref=anna');
    }
  } finally { globalThis.fetch = realFetch; }
});

test('leasehold is shown rounded for Kedungu and The Heights only', () => {
  const { roundLease } = require('../bb-ui.js');
  assert.equal(roundLease('26 лет 2–5 мес.'), '26 лет');
  assert.equal(roundLease('26 years 2–5 months'), '26 years');
  assert.equal(roundLease('28 лет 7–10 мес.'), '29 лет');
  assert.equal(roundLease('28 years 7–10 months'), '29 years');
  assert.equal(roundLease('26 лет 2–5 месяцев на ключах во II квартале 2027, до 1 сентября 2053.'), '26 лет на ключах во II квартале 2027, до 1 сентября 2053.');
  assert.equal(roundLease('28 years 7–10 months at Q2 2027 handover, until 15 February 2056.'), '29 years at Q2 2027 handover, until 15 February 2056.');
  assert.equal(roundLease('35 лет после сдачи'), '35 лет после сдачи');
});
