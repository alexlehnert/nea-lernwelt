// Fortschritt darf nicht verloren gehen: echte Seiten im Browser gegen ein nachgespieltes Supabase.
const { test, before, after, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const start = require('./server');
let browser, st, ctxs;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser.close(); });
beforeEach(async () => { st = await start(); ctxs = []; });
afterEach(async () => { for (const c of ctxs) await c.close(); st.close(); });

const wait = ms => new Promise(r => setTimeout(r, ms));
async function until(f, what, ms = 15000) {
  const end = Date.now() + ms; let v;
  while (Date.now() < end) { v = await f(); if (v) return v; await wait(60); }
  assert.fail('Zeit abgelaufen: ' + what);
}
async function device() { const c = await browser.newContext({ viewport: { width: 390, height: 844 } }); ctxs.push(c); return c.newPage(); }
async function login(p, name = 'nea') {
  await p.goto(st.url + '/'); await p.fill('#lname', name); await p.fill('#lpw', 'x'); await p.click('#lbtn');
  await p.waitForSelector('#app:not([hidden])');
}
const set = (p, k, v) => p.evaluate(([k, v]) => { localStorage.getItem(k); localStorage.setItem(k, v); }, [k, typeof v === 'string' ? v : JSON.stringify(v)]);
const local = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k)), k);
const idle = p => p.evaluate(() => LW.ready).then(() => wait(500));

test('Änderung landet im Konto und auf einem zweiten Gerät', async () => {
  const a = await device(); await login(a);
  await set(a, 'heft-x', { best: { k1: 2 } });
  await until(() => st.get('heft-x'), 'gespeichert');
  const b = await device(); await login(b);
  assert.deepEqual(await local(b, 'heft-x'), { best: { k1: 2 } });
});

test('Fehlgeschlagenes Laden überschreibt das Konto nicht', async () => {
  st.seed({ 'lernwelt-profil': { spitz: 'Mia', motto: '', farbe: '#e04f7a' }, 'lernwelt-zeit': { '2026-12-20': 3000 } });
  const p = await device();
  await p.route('**/rest/v1/progress*', r => r.abort());
  await login(p);
  assert.match(await p.textContent('#lw-status'), /lädt noch/);
  await p.evaluate(() => { location.hash = '#profil'; }); await p.waitForSelector('#pMotto');
  await p.fill('#pMotto', 'neu'); await p.click('#about button[type=submit]');
  await set(p, 'lernwelt-zeit', { '2026-12-24': 60 });
  await wait(2000); assert.equal(st.writes.length, 0, 'vor dem ersten Laden wird nichts hochgeladen');
  await p.unroute('**/rest/v1/progress*');
  await until(() => (st.get('lernwelt-zeit') || {})['2026-12-24'], 'nachgeholt', 20000);
  assert.deepEqual(st.get('lernwelt-zeit'), { '2026-12-20': 3000, '2026-12-24': 60 });
  const prof = st.get('lernwelt-profil');
  assert.equal(prof.spitz, 'Mia'); assert.equal(prof.farbe, '#e04f7a');
  assert.equal(await p.$('#lw-status'), null);
});

test('Zwei Geräte im Wechsel: Lernzeit wird addiert, Sterne bleiben', async () => {
  st.seed({ 'lernwelt-zeit': { '2026-12-24': 600 }, 'heft-x': { best: { a: 1 }, box: { cat: 2, dog: 3 } } });
  const a = await device(), b = await device(); await login(a); await login(b);
  await set(a, 'lernwelt-zeit', { '2026-12-24': 2400 });
  await set(a, 'heft-x', { best: { a: 1, b: 3 }, box: { cat: 3, dog: 1 } });
  await until(() => st.get('lernwelt-zeit')['2026-12-24'] === 2400 && st.get('heft-x').best.b, 'A gespeichert');
  await b.evaluate(() => { const z = JSON.parse(localStorage.getItem('lernwelt-zeit')); z['2026-12-24'] += 60; localStorage.setItem('lernwelt-zeit', JSON.stringify(z)); });
  await set(b, 'heft-x', { best: { a: 2 }, box: { cat: 2, dog: 3 } });
  await until(() => st.get('lernwelt-zeit')['2026-12-24'] !== 2400, 'B gespeichert');
  assert.equal(st.get('lernwelt-zeit')['2026-12-24'], 2460);
  await until(() => st.get('heft-x').best.a === 2, 'B Heft');
  assert.deepEqual(st.get('heft-x'), { best: { a: 2, b: 3 }, box: { cat: 3, dog: 1 } }, 'auch ein Rückschritt im Karteikasten bleibt');
});

test('Alter Stand im Speicher der App überschreibt einen nachgeladenen nicht', async () => {
  st.seed({ 'heft-x': { best: { a: 1 } } });
  const p = await device(); await login(p);
  await p.evaluate(() => { window.STAND = JSON.parse(localStorage.getItem('heft-x')); });
  st.seed({ 'heft-x': { best: { a: 1, b: 3 } } }, 'nea', '2026-12-24T10:00:00+00:00');
  await p.evaluate(() => window.dispatchEvent(new Event('online')));
  await until(() => p.evaluate(() => JSON.parse(Object.getOwnPropertyDescriptor(localStorage, 'heft-x').value).best.b), 'nachgeladen');
  await p.evaluate(() => { STAND.best.c = 2; localStorage.setItem("heft-x", JSON.stringify(STAND)); });
  await until(() => st.get('heft-x').best.c, 'gespeichert');
  assert.deepEqual(st.get('heft-x').best, { a: 1, b: 3, c: 2 });
});

test('Falsch gestellte Uhr auf einem Gerät gewinnt nicht', async () => {
  st.seed({ 'heft-x': { best: { a: 1 } } }, 'nea', '2030-01-01T00:00:00+00:00');
  const a = await device(), b = await device(); await login(a); await login(b);
  await set(a, 'heft-x', { best: { a: 3 } });
  await until(() => st.get('heft-x').best.a === 3, 'A gespeichert');
  await b.reload(); await idle(b);
  assert.equal((await local(b, 'heft-x')).best.a, 3);
});

test('Beim Verlassen wird gespeichert, aber nie über einen neueren Stand', async () => {
  st.seed({ 'heft-x': { best: { a: 1 } }, 'heft-y': { best: { a: 1 } } });
  const p = await device(); await login(p); await idle(p);
  st.seed({ 'heft-y': { best: { a: 1, neu: 3 } } }, 'nea', '2026-12-24T11:00:00+00:00');
  await set(p, 'heft-x', { best: { a: 2 } }); await set(p, 'heft-y', { best: { a: 2 } });
  await p.goto('about:blank');
  await until(() => st.get('heft-x').best.a === 2, 'x gespeichert');
  await wait(300); assert.deepEqual(st.get('heft-y').best, { a: 1, neu: 3 });
  await p.goto(st.url + '/'); await until(() => st.get('heft-y').best.a === 2, 'y zusammengeführt');
  assert.deepEqual(st.get('heft-y').best, { a: 2, neu: 3 });
});

test('Löschen kommt auf dem anderen Gerät an', async () => {
  st.seed({ 'heft-x': { best: { a: 3 } } });
  const a = await device(), b = await device(); await login(a); await login(b);
  await a.evaluate(() => localStorage.removeItem('heft-x'));
  await until(() => st.get('heft-x') === null, 'gelöscht');
  await b.reload(); await idle(b);
  assert.equal(await local(b, 'heft-x'), null);
});

test('Umstieg vom alten Skript: neuerer lokaler Stand bleibt, älterer wird ersetzt', async () => {
  st.seed({ neu: { a: 1 }, alt: { a: 5 } });
  const p = await device(); await login(p);
  const t = Date.parse('2026-12-20T10:00:00.123Z');
  await p.evaluate(t => {
    Object.keys(localStorage).filter(k => /^sb-lw-/.test(k)).forEach(k => localStorage.removeItem(k));
    localStorage.setItem('neu', '{"a":2}'); localStorage.setItem('alt', '{"a":4}');
    Object.keys(localStorage).filter(k => /^sb-lw-/.test(k)).forEach(k => localStorage.removeItem(k));
    localStorage.setItem('lernwelt-sync-meta', JSON.stringify({ neu: t + 5000, alt: t - 5000 }));
  }, t);
  await p.reload(); await until(() => st.get('neu').a === 2, 'neuer Stand hochgeladen'); await idle(p);
  assert.deepEqual(st.get('alt'), { a: 5 }); assert.deepEqual(await local(p, 'alt'), { a: 5 });
});

test('Abmelden ohne Verbindung warnt, behält den Stand und meldet erst auf Wunsch ab', async () => {
  const p = await device(); await login(p); await idle(p);
  await p.evaluate(() => sessionStorage.setItem('lernwelt-eltern-ok', '1'));
  st.down = true; await set(p, 'heft-x', { best: { a: 3 } });
  await p.evaluate(() => { location.hash = '#profil'; }); await p.click('#logout');
  await p.waitForSelector('#logoutForce');
  assert.deepEqual(await local(p, 'heft-x'), { best: { a: 3 } });
  await p.click('#logoutForce'); await p.waitForSelector('#login', { state: 'visible' });
  st.down = false; await p.reload(); await p.waitForSelector('#login', { state: 'visible' });
  assert.equal(await p.evaluate(() => localStorage.getItem('sb-lernwelt-auth')), null);
  assert.equal(await p.evaluate(() => sessionStorage.getItem('lernwelt-eltern-ok')), null, 'Eltern-Freigabe ist weg');
});

test('Abmelden mit Verbindung speichert zuerst und lässt andere Geräte angemeldet', async () => {
  const p = await device(); await login(p); await idle(p);
  await set(p, 'heft-x', { best: { a: 3 } });
  await p.evaluate(() => { location.hash = '#profil'; }); await p.click('#logout');
  await p.waitForSelector('#login', { state: 'visible' });
  assert.deepEqual(st.get('heft-x'), { best: { a: 3 } }); assert.deepEqual(st.logouts, ['local']);
});

test('Anderes Kind am selben Gerät sieht nur den eigenen Stand', async () => {
  st.seed({ 'heft-x': { best: { a: 3 } } }); st.seed({ 'heft-r': { best: { b: 1 } } }, 'rubie');
  const p = await device(); await login(p); await idle(p);
  await p.evaluate(() => { location.hash = '#profil'; }); await p.click('#logout'); await p.waitForSelector('#login', { state: 'visible' });
  await login(p, 'rubie'); await idle(p);
  assert.equal(await local(p, 'heft-x'), null); assert.deepEqual(await local(p, 'heft-r'), { best: { b: 1 } });
  assert.equal(st.get('heft-x', 'rubie'), undefined);
});

test('Manipulierte Profilfarbe wird nicht als HTML ausgeführt', async () => {
  st.seed({ 'lernwelt-profil': { farbe: '"/><image href=x onerror="window.__x=1"/>', bg: '"><script>' } });
  const p = await device(); await login(p); await idle(p);
  await p.evaluate(() => { location.hash = '#avatar'; }); await wait(300);
  assert.equal(await p.evaluate(() => window.__x), undefined);
  assert.equal(await p.$('#view image'), null);
});

test('merge: Regeln', async () => {
  const p = await device(); await p.goto(st.url + '/');
  const m = (k, b, l, r, pref = true) => p.evaluate(([k, b, l, r, pref]) => {
    const j = x => x === null || x === undefined ? x : JSON.stringify(x);
    return JSON.parse(LW.merge(k, b === '?' ? undefined : j(b), j(l), j(r), pref));
  }, [k, b, l, r, pref]);
  assert.deepEqual(await m('x', { s: ['a'] }, { s: ['a', 'b'] }, { s: ['a', 'c'] }), { s: ['a', 'c', 'b'] });
  assert.deepEqual(await m('x', { t: [{ i: 1 }] }, { t: [{ i: 1 }, { i: 2 }] }, { t: [{ i: 1 }, { i: 3 }] }), { t: [{ i: 1 }, { i: 3 }, { i: 2 }] });
  assert.deepEqual(await m('x', { m: [0, 0, 1] }, { m: [2, 0, 1] }, { m: [0, 3, 1] }), { m: [2, 3, 1] });
  assert.deepEqual(await m('lernwelt-zeit', { d: 100 }, { d: 160, e: 20 }, { d: 400, e: 30 }), { d: 460, e: 50 });
  assert.deepEqual(await m('lernwelt-zeit', '?', { d: 160 }, { d: 400 }), { d: 400 });
  assert.deepEqual(await m('lernwelt-einstellungen', { ziel: 15 }, { ziel: 10 }, { ziel: 30 }), { ziel: 10 });
  assert.deepEqual(await m('lernwelt-fortschritt-x', { k: [{ t: 'A', p: 0 }, { t: 'B', p: 0 }], ts: 1 },
    { k: [{ t: 'A', p: 1 }, { t: 'B', p: 0 }], ts: 3 }, { k: [{ t: 'A', p: 0 }, { t: 'B', p: .67 }], ts: 2 }),
  { k: [{ t: 'A', p: 1 }, { t: 'B', p: .67 }], ts: 3 });
});
