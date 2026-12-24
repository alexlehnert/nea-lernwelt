/*
 * Lernwelt-Sync: hält den localStorage der Lern-Apps mit Supabase abgeglichen.
 *
 * Die Apps speichern ihren Fortschritt unverändert in localStorage. Dieses Skript
 * - lädt nach dem Login den Stand aus Supabase in localStorage (pull),
 * - schickt jede Änderung an localStorage an Supabase (flush, gebündelt),
 * - leitet App-Seiten ohne Login zur Startseite um.
 *
 * Damit nichts verloren geht, wenn zwei Geräte (oder Tabs) abwechselnd speichern:
 * - Pro Schlüssel merkt sich das Gerät den letzten gemeinsamen Stand (Basis) und dessen updated_at (rev).
 *   „Geändert“ heißt: lokaler Wert ≠ Basis. Das gilt auch nach einem Neustart des Browsers.
 * - Vor jedem Speichern wird rev verglichen. Hat ein anderes Gerät inzwischen gespeichert, werden beide
 *   Stände zusammengeführt (merge, siehe dort) statt überschrieben.
 * - Solange der Stand aus Supabase noch nie geladen wurde, wird nichts hochgeladen.
 * - Klappt Laden oder Speichern nicht, zeigt eine kleine Leiste das an, und es wird in wachsenden Abständen
 *   (und sobald das Gerät wieder online ist) neu versucht.
 *
 * Außerdem auf App-Seiten:
 * - Kapitel-Fortschritt: Eine App meldet mit LW.kapitel(fn) eine Funktion, die [{t, p}] liefert
 *   (Kapitelname, Anteil 0–1). Nach jeder Änderung der App wird sie neu berechnet und unter
 *   lernwelt-fortschritt-<heft> gespeichert.
 * - Lernzeit: Sekunden, in denen eine App sichtbar offen ist, pro Tag unter lernwelt-zeit
 *   und insgesamt pro Heft unter lernwelt-zeit-heft.
 *
 * Tests: tests/sync.test.js
 */
(function () {
  'use strict';
  var C = window.LW_CONFIG || {};
  var IS_HUB = !!(document.currentScript && document.currentScript.dataset.hub);
  var USER = 'lernwelt-user';
  var OLD_META = 'lernwelt-sync-meta';     // Vorgänger dieses Skripts (nur Zeitstempel)
  var AUTH = 'sb-lernwelt-auth';           // Anmeldung, verwaltet von supabase-js
  var STORE = 'sb-lw-sync';                // {rev, t, sent, alt}, siehe readStore()
  var BASE = 'sb-lw-base:';                // + Schlüssel: letzter gemeinsamer Stand
  var RELOADED = 'lernwelt-reloaded';
  var DOMAIN = '@lernwelt.local';
  var HEFT = location.pathname.replace(/^.*\//, '').replace(/\.html$/, '');
  var FORT = 'lernwelt-fortschritt-' + HEFT;
  var ZEIT = 'lernwelt-zeit';
  var ZEIT_HEFT = 'lernwelt-zeit-heft';

  /* ---------- Zusammenführen ----------
     base = letzter gemeinsamer Stand (null: gab es nicht, undefined: unbekannt), local/remote = die beiden neuen
     Stände als Text. Was nur eine Seite geändert hat, gilt. Haben beide dasselbe geändert:
     Lernzeit wird addiert, bei anderen Zahlen (Sterne, Bestwerte, Fächer im Karteikasten) zählt die höhere,
     Listen werden vereinigt, bei Texten und Einstellungen gewinnt die Seite aus preferLocal. */
  function same(a, b) { return a === b || JSON.stringify(a) === JSON.stringify(b); }
  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function allNum(a) { return a.every(function (x) { return typeof x === 'number'; }); }
  function mergeList(b, l, r, o) {
    var known = Array.isArray(b) ? b : [];
    if (l.length === r.length && l.length && allNum(l) && allNum(r) && (!Array.isArray(b) || b.length === l.length)) {
      return l.map(function (x, i) { return mergeVal(Array.isArray(b) ? b[i] : b, x, r[i], o); });
    }
    var js = function (a) { return a.map(function (x) { return JSON.stringify(x); }); };
    var B = js(known), L = js(l), R = js(r);
    var uniq = function (a) { return new Set(a).size === a.length; };
    if (!uniq(L) || !uniq(R)) return o.local ? l : r;
    var out = R.filter(function (x) { return B.indexOf(x) < 0 || L.indexOf(x) >= 0; });
    L.forEach(function (x) { if (out.indexOf(x) < 0 && B.indexOf(x) < 0) out.push(x); });
    return out.map(function (x) { return JSON.parse(x); });
  }
  function mergeVal(b, l, r, o) {
    if (same(l, r)) return l;
    if (b !== undefined && b !== null) {
      if (same(b, l)) return r;
      if (same(b, r)) return l;
    }
    if (l === undefined || l === null) return r;
    if (r === undefined || r === null) return l;
    if (typeof l === 'number' && typeof r === 'number') {
      if (o.add) return b === undefined ? Math.max(l, r) : Math.max(0, l + r - (+b || 0));
      return o.prefer ? (o.local ? l : r) : Math.max(l, r);
    }
    if (isObj(l) && isObj(r)) {
      var bo = isObj(b) ? b : null, out = {};
      Object.keys(r).concat(Object.keys(l)).forEach(function (k) {
        if (Object.prototype.hasOwnProperty.call(out, k)) return;
        var inB = bo && k in bo;
        if (inB && !(k in l) && same(bo[k], r[k])) return;   // nur hier gelöscht
        if (inB && !(k in r) && same(bo[k], l[k])) return;   // nur dort gelöscht
        out[k] = mergeVal(bo ? (inB ? bo[k] : null) : (b === undefined ? undefined : null), l[k], r[k], o);
      });
      return out;
    }
    if (Array.isArray(l) && Array.isArray(r)) return mergeList(b, l, r, o);
    return o.local ? l : r;
  }
  function parse(s) {
    if (s === null || s === undefined) return s;
    try { return JSON.parse(s); } catch (e) { return undefined; }
  }
  function merge(key, base, local, remote, preferLocal) {
    if (local === remote) return local;
    if (base !== undefined) {
      if (enc(local) === enc(base)) return remote;
      if (enc(remote) === enc(base)) return local;
    }
    if (local === null || remote === null) return preferLocal ? local : remote;
    var l = parse(local), r = parse(remote), b = parse(base);
    if (!l || !r || typeof l !== 'object' || typeof r !== 'object') return preferLocal ? local : remote;
    var o = { local: preferLocal, add: key === ZEIT || key === ZEIT_HEFT,
      prefer: /^lernwelt-(profil|einstellungen|fragen)$/.test(key) };
    if (/^lernwelt-fortschritt-/.test(key) && Array.isArray(l.k) && Array.isArray(r.k)) {
      // Kapitel-Liste {k: [{t, p}]}: pro Kapitelname zusammenführen, Reihenfolge des neueren Stands
      var map = function (x) { var m = {}; (x && Array.isArray(x.k) ? x.k : []).forEach(function (e) { m[e.t] = e.p; }); return m; };
      var bm = b && b.k ? map(b) : b, lm = map(l), rm = map(r);
      var top = (l.ts || 0) >= (r.ts || 0) ? l : r;
      return JSON.stringify(Object.assign({}, top, { k: top.k.map(function (e) {
        return { t: e.t, p: mergeVal(isObj(bm) ? (e.t in bm ? bm[e.t] : null) : bm, lm[e.t], rm[e.t], o) };
      }) }));
    }
    var m = mergeVal(b, l, r, o);
    return same(m, l) ? local : same(m, r) ? remote : JSON.stringify(m);
  }
  // Basis-Eintrag: JSON im Ganzen, anderes (z. B. das Profilbild) nur als kurze Prüfsumme.
  function enc(v) {
    if (v === null || v === undefined) return '0';
    if (v.charAt(0) === '#' && /^#\d+:-?\d+$/.test(v)) return v;
    if (/^[{[]/.test(v)) return v;
    var h = 0;
    for (var i = 0; i < v.length; i++) h = (h * 31 + v.charCodeAt(i)) | 0;
    return '#' + v.length + ':' + h;
  }

  if (!C.url || !C.key || !window.supabase) {
    window.LW = { configured: false, ready: Promise.resolve(null) };
    return;
  }

  var sb = window.supabase.createClient(C.url, C.key, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: AUTH }
  });
  var LS = window.localStorage;
  var getRaw = Storage.prototype.getItem;
  var setRaw = Storage.prototype.setItem;
  var removeRaw = Storage.prototype.removeItem;
  var session = null;
  var synced = false;          // Stand aus Supabase in dieser Seite mindestens einmal geladen
  var busy = null;             // laufender Abgleich
  var timer = null, fails = 0, leaving = false;
  var seen = {};               // Schlüssel → Wert, den die App dieser Seite zuletzt gelesen oder geschrieben hat

  function tracked(k) {
    return typeof k === 'string' && k.indexOf('sb-') !== 0 && k !== OLD_META && k !== USER;
  }
  function raw(k) { return getRaw.call(LS, k); }
  function write(k, v) { if (v === null) removeRaw.call(LS, k); else setRaw.call(LS, k, v); }
  /* rev: Schlüssel → updated_at des gemeinsamen Stands · t: Schlüssel → Zeit der letzten lokalen Änderung
     sent: Schlüssel → {ts, b}: abgeschickt, Antwort unbekannt · alt: Zeitstempel des Vorgänger-Skripts */
  function readStore() {
    var s = null;
    try { s = JSON.parse(raw(STORE) || 'null'); } catch (e) {}
    if (!s || !s.rev) {
      s = { rev: {}, t: {}, sent: {} };
      try { s.alt = JSON.parse(raw(OLD_META) || 'null') || undefined; } catch (e) {}
    }
    s.t = s.t || {}; s.sent = s.sent || {};
    return s;
  }
  function writeStore(s) { try { setRaw.call(LS, STORE, JSON.stringify(s)); } catch (e) {} }
  function setBase(k, encoded) {
    try { setRaw.call(LS, BASE + k, encoded); } catch (e) { removeRaw.call(LS, BASE + k); }
  }
  // null = gab es noch nie, undefined = unbekannt
  function baseOf(s, k) {
    var b = raw(BASE + k);
    if (b !== null) return b === '0' ? null : b;
    return k in s.rev || s.alt ? undefined : null;
  }
  function isDirty(k) {
    var b = raw(BASE + k), v = raw(k);
    return b === null ? v !== null : enc(v) !== b;
  }
  function localKeys() {
    var out = [];
    for (var i = 0; i < LS.length; i++) { var k = LS.key(i); if (tracked(k)) out.push(k); }
    return out;
  }
  function dirtyKeys() {
    var all = new Set(localKeys());
    for (var i = 0; i < LS.length; i++) { var k = LS.key(i); if (k.indexOf(BASE) === 0) all.add(k.slice(BASE.length)); }
    return Array.from(all).filter(isDirty);
  }
  function clearLocal() {
    var del = [];
    for (var i = 0; i < LS.length; i++) { var k = LS.key(i); if (tracked(k) || k.indexOf(BASE) === 0) del.push(k); }
    del.concat([STORE, OLD_META]).forEach(function (k) { removeRaw.call(LS, k); });
    seen = {};
  }

  function touched(k) {
    var s = readStore(); s.t[k] = Date.now(); writeStore(s);
    if (synced && isDirty(k)) schedule(1200);
    if (k.indexOf('lernwelt-') !== 0) scheduleReport();
  }
  Storage.prototype.getItem = function (k) {
    var v = getRaw.call(this, k);
    if (this === LS && tracked(k)) seen[k] = v;
    return v;
  };
  Storage.prototype.setItem = function (k, v) {
    if (this !== LS || !tracked(k)) { setRaw.call(this, k, v); return; }
    v = String(v);
    var cur = getRaw.call(LS, k), out = v;
    // Inzwischen kam über den Abgleich oder einen anderen Tab ein neuerer Stand: zusammenführen statt überschreiben
    if (k in seen && seen[k] !== cur && cur !== null) out = merge(k, seen[k], v, cur, true);
    setRaw.call(LS, k, out);
    seen[k] = v;
    touched(k);
  };
  Storage.prototype.removeItem = function (k) {
    removeRaw.call(this, k);
    if (this === LS && tracked(k)) { seen[k] = null; touched(k); }
  };

  /* ---------- Hinweis, wenn etwas nicht klappt ---------- */
  var pill = null;
  function status(kind) {
    if (!kind) { if (pill) { pill.remove(); pill = null; } return; }
    if (!document.body) { document.addEventListener('DOMContentLoaded', function () { status(kind); }, { once: true }); return; }
    if (pill && pill.dataset.kind !== kind) { pill.remove(); pill = null; }
    if (!pill) {
      pill = document.createElement(kind === 'auth' ? 'a' : 'div');
      pill.id = 'lw-status';
      pill.setAttribute('role', 'status');
      pill.style.cssText = 'position:fixed;z-index:2147483000;left:50%;transform:translateX(-50%);max-width:calc(100vw - 32px);' +
        'top:calc(8px + env(safe-area-inset-top,0px));padding:8px 14px;border-radius:99px;background:#FFF3CC;color:#6B4400;' +
        'border:2px solid #E8C65A;font:700 14px/1.3 "Atkinson Hyperlegible",system-ui,sans-serif;text-align:center;' +
        'text-decoration:none;box-shadow:0 3px 10px rgba(0,0,0,.18);box-sizing:border-box;width:max-content;pointer-events:' + (kind === 'auth' ? 'auto' : 'none');
      if (kind === 'auth') pill.href = '/index.html#anmelden';
      document.body.appendChild(pill);
    }
    pill.dataset.kind = kind;
    pill.textContent = kind === 'auth' ? 'Bitte neu anmelden, damit alles gespeichert wird'
      : kind === 'load' ? 'Dein Stand lädt noch. Ich versuche es weiter.'
      : 'Noch nicht gespeichert. Ich versuche es weiter.';
  }

  /* ---------- Abgleich ---------- */
  function schedule(ms) {
    clearTimeout(timer);
    timer = setTimeout(function () { sync(!synced); }, ms);
  }
  function ms(t) { return Date.parse(t) || 0; }

  // Eine Zeile aus Supabase einarbeiten. Gibt true zurück, wenn sich der lokale Wert geändert hat.
  function reconcile(s, row) {
    var k = row.key, remote = row.value, local = raw(k), base = baseOf(s, k), rt = ms(row.updated_at);
    if (s.sent[k] && s.sent[k].ts === rt) base = s.sent[k].b === '0' ? null : s.sent[k].b;   // das waren wir selbst
    delete s.sent[k];
    var out;
    if (s.alt && !(k in s.rev)) {
      // Umstieg vom Vorgänger: dort gewann der neuere Zeitstempel
      out = local === null && !(k in s.alt) ? remote
        : (s.alt[k] || 0) > rt ? merge(k, undefined, local, remote, true) : remote;
    } else if (base !== undefined && enc(local) === enc(base)) out = remote;
    else out = merge(k, base, local, remote, base !== null && (s.t[k] || 0) >= rt);
    s.rev[k] = row.updated_at;
    setBase(k, enc(remote));
    if (out === local) return false;
    try { write(k, out); } catch (e) { return false; }
    return true;
  }
  function check(res) { if (res.error) throw res.error; return res.data; }

  // Neue Stände holen: erst nur die Zeitstempel, dann die Werte, die sich geändert haben.
  function pull(keys) {
    var q = sb.from('progress').select('key,updated_at');
    if (keys) q = q.in('key', keys);
    return q.then(check).then(function (rows) {
      var s = readStore();
      var need = rows.filter(function (r) { return !(r.key in s.rev) || ms(s.rev[r.key]) !== ms(r.updated_at); });
      if (!need.length) return [];
      var v = sb.from('progress').select('key,value,updated_at');
      if (need.length < rows.length || keys) v = v.in('key', need.map(function (r) { return r.key; }));
      return v.then(check);
    }).then(function (rows) {
      var s = readStore(), changed = [];
      rows.forEach(function (r) { if (tracked(r.key) && reconcile(s, r)) changed.push(r.key); });
      if (!keys) delete s.alt;
      writeStore(s);
      if (!keys) removeRaw.call(LS, OLD_META);
      return changed;
    });
  }
  function push() {
    var keys = dirtyKeys();
    if (!keys.length) return [];
    return pull(keys).then(function (changed) {
      var s = readStore(), now = Date.now(), sentAt = {};
      var rows = keys.filter(isDirty).map(function (k) {
        var ts = Math.max(now, ms(s.rev[k]) + 1), v = raw(k);
        s.sent[k] = { ts: ts, b: enc(v) }; sentAt[k] = ts;
        return { user_id: session.user.id, key: k, value: v, updated_at: new Date(ts).toISOString() };
      });
      writeStore(s);
      if (!rows.length) return changed;
      return sb.from('progress').upsert(rows).then(check).then(function () {
        var s2 = readStore();
        rows.forEach(function (r) {
          setBase(r.key, enc(r.value)); s2.rev[r.key] = r.updated_at;
          if (s2.sent[r.key] && s2.sent[r.key].ts === sentAt[r.key]) delete s2.sent[r.key];
        });
        writeStore(s2);
        return changed;
      });
    });
  }
  // Anmeldung auffrischen, falls nötig. Wirft bei Netzfehlern; ohne Anmeldung: {auth: true}.
  function freshSession() {
    return sb.auth.getSession().then(function (res) {
      var s = res.data && res.data.session;
      if (s) {
        if (session && s.user.id !== session.user.id) { wrongUser(); throw new Error('user'); }
        session = s; return s;
      }
      if (raw(AUTH)) throw res.error || new Error('offline');
      throw { auth: true };
    });
  }
  // Ein Abgleich: optional alles holen, dann Geändertes speichern. Läuft nie doppelt.
  function sync(all) {
    if (busy) return busy.then(function () { return all || dirtyKeys().length ? sync(all) : true; });
    if (!session || wrongUser()) return Promise.resolve(false);
    clearTimeout(timer);
    var changed = [];
    busy = freshSession().then(function () { return all ? pull() : []; }).then(function (c) {
      changed = c; if (all) synced = true;
      return push();
    }).then(function (c) {
      changed = changed.concat(c); fails = 0; status(null);
      if (dirtyKeys().length) schedule(1200);
      return true;
    }).catch(function (e) {
      fails++;
      var auth = e && (e.auth || e.status === 401 || e.code === 'PGRST301' || e.code === 'PGRST303');
      status(auth ? 'auth' : synced ? 'save' : 'load');
      if (!e || !e.auth) schedule(Math.min(120000, 3000 * Math.pow(2, fails - 1)));
      return false;
    }).then(function (ok) {
      busy = null;
      if (changed.length) announce(changed);
      return ok;
    });
    return busy;
  }
  var started = false;
  function announce(changed) {
    if (!started) return;
    window.dispatchEvent(new CustomEvent('lw-sync', { detail: changed }));
  }

  // Beim Verlassen der Seite: letzter Stand per keepalive. Nur wenn seitdem kein anderes Gerät gespeichert hat
  // (Bedingung updated_at = rev); sonst bleibt der Wert lokal „geändert“ und wird beim nächsten Öffnen zusammengeführt.
  function flushOnLeave() {
    if (!session || !synced || leaving) return;
    var keys = dirtyKeys(); if (!keys.length) return;
    var s = readStore(), now = Date.now(), room = 60000;
    keys.forEach(function (k) {
      var v = raw(k), ts = Math.max(now, ms(s.rev[k]) + 1);
      if (s.sent[k]) return;                       // läuft gerade schon
      var row = { user_id: session.user.id, key: k, value: v, updated_at: new Date(ts).toISOString() };
      var known = k in s.rev, body = JSON.stringify(row), size = body.length * 1.1 + 200;
      if (size > room) return;                     // Browser erlauben zusammen höchstens 64 KB
      room -= size;
      var url = C.url + '/rest/v1/progress';
      if (known) url += '?user_id=eq.' + session.user.id + '&key=eq.' + encodeURIComponent(k) +
        '&updated_at=eq.' + encodeURIComponent(s.rev[k]);
      s.sent[k] = { ts: ts, b: enc(v) };
      try {
        fetch(url, {
          method: known ? 'PATCH' : 'POST', keepalive: true,
          headers: { apikey: C.key, Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json',
            Prefer: known ? 'return=minimal' : 'resolution=ignore-duplicates,return=minimal' },
          body: body
        }).catch(function () {});
      } catch (e) {}
    });
    writeStore(s);
  }

  // Kapitel-Fortschritt der App neu berechnen und speichern, wenn er sich geändert hat.
  var kapFn = null, kapTimer = null;
  function scheduleReport() {
    if (!kapFn) return;
    clearTimeout(kapTimer);
    kapTimer = setTimeout(report, 600);
  }
  function report() {
    if (!kapFn || !synced || IS_HUB) return;
    var list;
    try { list = kapFn(); } catch (e) { return; }
    if (!list || !list.length) return;
    var k = list.map(function (x) {
      var p = Math.max(0, Math.min(1, +x.p || 0));
      return { t: String(x.t), p: Math.round(p * 100) / 100 };
    });
    var old = null;
    try { old = JSON.parse(LS.getItem(FORT) || 'null'); } catch (e) {}
    if (old && JSON.stringify(old.k) === JSON.stringify(k)) return;
    LS.setItem(FORT, JSON.stringify({ k: k, ts: Date.now() }));
  }

  // Lernzeit: alle 20 s zählen, solange die App sichtbar ist; jede Minute und beim Verlassen speichern.
  var secs = 0;
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function saveTime() {
    if (!secs || !session || leaving) return;
    var z = {};
    try { z = JSON.parse(LS.getItem(ZEIT) || '{}') || {}; } catch (e) {}
    var d = dayKey();
    var add = secs;
    z[d] = (z[d] || 0) + add;
    secs = 0;
    var keys = Object.keys(z).sort();
    while (keys.length > 120) delete z[keys.shift()];
    LS.setItem(ZEIT, JSON.stringify(z));
    // Gesamtzeit pro Heft, für den Eltern-Bereich
    var h = {};
    try { h = JSON.parse(LS.getItem(ZEIT_HEFT) || '{}') || {}; } catch (e) {}
    h[HEFT] = (h[HEFT] || 0) + add;
    LS.setItem(ZEIT_HEFT, JSON.stringify(h));
  }
  if (!IS_HUB) {
    setInterval(function () {
      if (document.visibilityState !== 'visible' || !session) return;
      secs += 20;
      if (secs >= 60) saveTime();
    }, 20000);
    window.addEventListener('pagehide', saveTime);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') saveTime();
    });
  }

  window.addEventListener('pagehide', flushOnLeave);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') flushOnLeave();
    else if (session) schedule2();
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted && session) schedule2(); });
  window.addEventListener('online', function () { if (session) sync(true); });
  // Zurück in der Seite: nachsehen, ob ein anderes Gerät inzwischen gespeichert hat.
  var t2 = null;
  function schedule2() { clearTimeout(t2); t2 = setTimeout(function () { sync(true); }, 150); }

  // Anderes Kind (oder Abmelden) in einem anderen Tab: diese Seite gehört nicht mehr zum gespeicherten Stand.
  function wrongUser() {
    if (!session || leaving || raw(USER) === session.user.id) return false;
    leaving = true; clearTimeout(timer);
    location.replace('/index.html');
    return true;
  }
  window.addEventListener('storage', function (e) { if (e.key === USER || e.key === null) wrongUser(); });

  function adoptUser(uid) {
    if (raw(USER) !== uid) clearLocal();   // anderes Kind am selben Gerät: lokalen Stand leeren
    setRaw.call(LS, USER, uid);
  }
  // Gespeicherte Anmeldung, wenn sie gerade nicht aufgefrischt werden kann (offline)
  function storedSession() {
    try { var s = JSON.parse(raw(AUTH) || 'null'); return s && s.user && s.user.id ? s : null; } catch (e) { return null; }
  }

  function start(s) {
    session = s;
    if (!s) return Promise.resolve(null);
    adoptUser(s.user.id);
    var changed = false, note = function (e) { if (forApp(e.detail)) changed = true; };
    started = true;
    window.addEventListener('lw-sync', note);
    // Hängt die Verbindung, nicht endlos warten: die Seite geht mit dem Stand vom Gerät auf, geladen wird weiter.
    var slow = new Promise(function (ok) { setTimeout(function () { ok(null); }, 6000); });
    return Promise.race([sync(true), slow]).then(function (ok) {
      window.removeEventListener('lw-sync', note);
      if (ok === null) status('load');
      if (!IS_HUB) {
        window.addEventListener('lw-sync', lateChange);
        if (changed && reloadOnce()) return new Promise(function () {});
        if (ok) sessionStorage.removeItem(RELOADED);
        scheduleReport();
      }
      return session;
    });
  }
  // Nur diese Schlüssel liest eine App beim Start ein; Lernzeit, Abzeichen usw. brauchen kein Neuladen.
  function forApp(keys) { return keys.some(function (k) { return k.indexOf('lernwelt-') !== 0 || k === 'lernwelt-profil' || k === 'lernwelt-fragen'; }); }
  // App-Seite: War der Stand aus Supabase anders, einmal neu laden, damit die App ihn einliest.
  function reloadOnce() {
    if (sessionStorage.getItem(RELOADED)) return false;
    sessionStorage.setItem(RELOADED, '1');
    location.reload();
    return true;
  }
  // Kommt später ein neuerer Stand, nur zwischen den Runden neu laden. Mitten in der Runde führt setItem zusammen.
  function lateChange(e) {
    var a = document.activeElement;
    if (forApp(e.detail) && !document.getElementById('quit') && !(a && /^(INPUT|TEXTAREA)$/.test(a.tagName))) reloadOnce();
  }

  sb.auth.onAuthStateChange(function (ev, s) {
    if (s) session = s;
    else if (ev === 'SIGNED_OUT' && session && !leaving) status('auth');
  });

  var ready = sb.auth.getSession().then(function (res) {
    return (res.data && res.data.session) || storedSession();
  }, storedSession).then(function (s) {
    if (!s && !IS_HUB) { location.replace('/index.html'); return new Promise(function () {}); }
    return start(s);
  });

  window.LW = {
    configured: true,
    ready: ready,
    user: function () { return session && session.user; },
    kapitel: function (fn) { kapFn = fn; scheduleReport(); },
    day: dayKey,
    merge: merge,
    signIn: function (name, password) {
      name = String(name || '').trim().toLowerCase();
      var email = name.indexOf('@') >= 0 ? name : name + DOMAIN;
      return sb.auth.signInWithPassword({ email: email, password: password }).then(function (res) {
        if (res.error) throw res.error;
        status(null); synced = false;
        return start(res.data.session);
      });
    },
    /* Meldet nur dieses Gerät ab. Ist noch etwas nicht gespeichert, passiert nichts und es kommt {offen: true} zurück;
       mit force = true wird trotzdem abgemeldet. */
    signOut: function (force) {
      return (force ? Promise.resolve(true) : sync(!synced)).then(function (ok) {
        if (!force && (!ok || dirtyKeys().length)) return { offen: true };
        leaving = true;
        clearTimeout(timer); clearTimeout(t2);
        return Promise.race([sb.auth.signOut({ scope: 'local' }).catch(function () {}),
          new Promise(function (r) { setTimeout(r, 4000); })]).then(function () {
          // Ohne Verbindung lässt supabase-js die Anmeldung stehen, deshalb hier immer selbst löschen
          session = null; synced = false; clearLocal();
          removeRaw.call(LS, USER); removeRaw.call(LS, AUTH);
          try { sessionStorage.clear(); } catch (e) {}
          return { offen: false };
        });
      });
    }
  };
})();
