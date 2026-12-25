// Jede Seite startet in Handybreite ohne Fehler, ohne fremde Server und mit der Content-Security-Policy aus vercel.json.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const start = require('./server');
const ROOT = path.join(__dirname, '..');

test('alle Seiten und Kapitel-Links', async t => {
  const st = await start(), browser = await chromium.launch();
  const c = await browser.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage();
  let err = [];
  p.on('pageerror', e => err.push('Fehler: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') err.push('Konsole: ' + m.text()); });
  p.on('request', r => { if (/^http/.test(r.url()) && !r.url().startsWith(st.url)) err.push('Fremder Server: ' + r.url()); });
  await p.goto(st.url + '/'); await p.fill('#lname', 'nea'); await p.fill('#lpw', 'x'); await p.click('#lbtn');
  await p.waitForSelector('#app:not([hidden])');
  const hefte = await p.evaluate(() => LW_HEFTE.filter(h => !h.bald).map(h => ({ id: h.id, a: (h.anker || []).concat(h.entdecken ? h.entdecken.a : [], h.test ? h.test.a : []) })));
  const urls = fs.readdirSync(ROOT).filter(f => f.endsWith('.html')).concat(
    ['mikroskop.html', 'skelett.html'], hefte.flatMap(h => h.a.map(a => h.id + '.html#' + a)));
  for (const u of urls) {
    await t.test(u, async () => {
      err = [];
      await p.goto('about:blank'); await p.goto(st.url + '/' + u);
      await p.evaluate(() => window.LW && LW.ready); await p.waitForTimeout(120);
      const r = await p.evaluate(() => ({ text: document.body.innerText.trim().length, over: document.documentElement.scrollWidth - innerWidth }));
      assert.deepEqual(err, []); assert.ok(r.text > 5, 'Seite ist leer'); assert.ok(r.over <= 1, 'läuft seitlich über: ' + r.over);
    });
  }
  assert.deepEqual(st.missing, []);
  await browser.close(); st.close();
});
