// Testserver: liefert das Repo mit den Headern und Umleitungen aus vercel.json aus und spielt Supabase nach.
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };

module.exports = async function start() {
  const st = { db: {}, down: false, writes: [], logouts: [], missing: [] };
  const srv = http.createServer((q, s) => {
    const u = new URL(q.url, 'http://x');
    const json = (c, o) => { s.writeHead(c, { 'content-type': 'application/json' }); s.end(c === 204 ? undefined : JSON.stringify(o)); };
    if (u.pathname === '/api/config') {
      s.setHeader('content-type', 'application/javascript');
      return s.end('window.LW_CONFIG=' + JSON.stringify({ url: st.url, key: 'k' }) + ';');
    }
    if (/^\/(auth|rest)\//.test(u.pathname) && st.down) return json(503, { message: 'down' });
    if (u.pathname === '/auth/v1/token') {
      let b = ''; q.on('data', d => b += d);
      return q.on('end', () => {
        const name = (JSON.parse(b).email || 'nea@').split('@')[0], id = 'id-' + name;
        const jwt = [{ alg: 'HS256' }, { exp: 4e9, sub: id }].map(x => Buffer.from(JSON.stringify(x)).toString('base64url')).join('.') + '.c2ln';
        json(200, { access_token: jwt, refresh_token: 'r', expires_in: 3600, expires_at: 4e9, token_type: 'bearer', user: { id, email: name + '@lernwelt.local' } });
      });
    }
    if (u.pathname === '/auth/v1/logout') { st.logouts.push(u.searchParams.get('scope')); return json(204); }
    if (u.pathname === '/rest/v1/progress') {
      const p = u.searchParams, uid = JSON.parse(Buffer.from(q.headers.authorization.split('.')[1], 'base64url')).sub;
      const db = st.db[uid] = st.db[uid] || {};
      let b = ''; q.on('data', d => b += d);
      return q.on('end', () => {
        if (q.method === 'GET') {
          let rows = Object.values(db);
          const m = /^in\.\((.*)\)$/.exec(p.get('key') || '');
          if (m) { const ks = m[1].split(',').map(x => x.replace(/^"|"$/g, '')); rows = rows.filter(r => ks.includes(r.key)); }
          const cols = p.get('select').split(',');
          return json(200, rows.map(r => Object.fromEntries(cols.map(c => [c, r[c]]))));
        }
        const put = r => { db[r.key] = Object.assign({}, r, { updated_at: r.updated_at.replace('Z', '+00:00') }); st.writes.push(q.method + ' ' + r.key); };
        const body = JSON.parse(b);
        if (q.method === 'PATCH') {
          const r = db[p.get('key').slice(3)];
          if (r && Date.parse(r.updated_at) === Date.parse(p.get('updated_at').slice(3))) put(body);
          return json(204);
        }
        const ignore = /ignore-duplicates/.test(q.headers.prefer || '');
        [].concat(body).forEach(r => { if (!(ignore && db[r.key])) put(r); });
        json(201, null);
      });
    }
    const rw = vercel.rewrites.find(r => r.source === u.pathname);
    const name = rw ? rw.destination : u.pathname === '/' ? '/index.html' : decodeURIComponent(u.pathname);
    vercel.headers.forEach(h => { if (new RegExp('^' + h.source + '$').test(u.pathname)) h.headers.forEach(x =>
      s.setHeader(x.key, x.value.replace('connect-src \'self\'', 'connect-src \'self\' ' + st.url))); });
    const f = path.join(ROOT, path.normalize(name));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { st.missing.push(name); s.writeHead(404); return s.end(); }
    s.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream');
    s.end(fs.readFileSync(f));
  });
  await new Promise(r => srv.listen(0, r));
  st.url = 'http://localhost:' + srv.address().port;
  st.close = () => { srv.closeAllConnections(); srv.close(); };
  // Stand eines Kindes im Konto setzen und lesen
  st.seed = (values, name = 'nea', at = '2026-12-20T10:00:00.123456+00:00') => {
    const id = 'id-' + name, db = st.db[id] = st.db[id] || {};
    Object.entries(values).forEach(([k, v]) => { db[k] = { user_id: id, key: k, value: v === null || typeof v === 'string' ? v : JSON.stringify(v), updated_at: at }; });
  };
  st.get = (k, name = 'nea') => { const r = (st.db['id-' + name] || {})[k]; if (!r || r.value === null) return r ? null : undefined; try { return JSON.parse(r.value); } catch (e) { return r.value; } };
  return st;
};
