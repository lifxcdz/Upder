const crypto = require('crypto');
const { GITHUB_CLIENT_ID: CID, GITHUB_CLIENT_SECRET: CS, SESSION_SECRET: SS, APP_URL } = process.env;
const key = () => crypto.createHash('sha256').update(SS || '').digest();
const enc = o => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key(), iv); const d = Buffer.concat([c.update(JSON.stringify(o), 'utf8'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), d]).toString('base64url'); };
const dec = s => { try { const b = Buffer.from(s, 'base64url'), d = crypto.createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString()); } catch { return null; } };
const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(c => c.trim().split(/=(.*)/s).slice(0, 2)).filter(a => a[0]));
const setCookie = (res, n, v, age) => res.setHeader('Set-Cookie', [].concat(res.getHeader('Set-Cookie') || [], `${n}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`));
const gh = (t, p, o = {}) => fetch('https://api.github.com' + p, { ...o, headers: { Authorization: 'Bearer ' + t, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'github-upload-manager', ...(o.headers || {}) } });
const okRepo = r => /^[\w.-]+\/[\w.-]+$/.test(r || '');
const RU = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL, RT = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
let devC = { t: 0, v: null };
const safe = p => typeof p === 'string' && p && !p.split('/').some(x => !x || x === '..');
const ep = p => p.split('/').map(encodeURIComponent).join('/');
const rd = async (...c) => { if (!RU) return null; try { const r = await fetch(RU, { method: 'POST', headers: { Authorization: 'Bearer ' + RT }, body: JSON.stringify(c) }); return (await r.json()).result; } catch { return null; } };

module.exports = async (req, res) => {
  const route = [].concat(req.query.route || new URL(req.url, 'http://x').pathname.replace(/^\/api\//, '')).join('/').replace(/\/+$/, ''), q = req.query, body = req.body || {}, ck = cookies(req);
  const base = APP_URL || ((req.headers['x-forwarded-proto'] || 'https') + '://' + req.headers.host);
  const send = (c, o) => { res.statusCode = c; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(o)); };
  const go = u => { res.statusCode = 302; res.setHeader('Location', u); res.end(); };
  const start = async (t, cb) => {
    const r = await gh(t, '/user'); if (!r.ok) return cb(false);
    const u = await r.json(); setCookie(res, 'sid', enc({ t, login: u.login, avatar: u.avatar_url }), 2592000); cb(true);
  };
  try {
    if (route === 'auth/login') {
      if (!CID || !CS) return send(400, { error: 'OAuth not configured' });
      const st = crypto.randomBytes(16).toString('hex'); setCookie(res, 'st', st, 600);
      return go(`https://github.com/login/oauth/authorize?client_id=${CID}&scope=repo%20delete_repo&state=${st}&redirect_uri=${encodeURIComponent(base + '/api/auth/callback')}`);
    }
    if (route === 'auth/callback') {
      if (!q.code || q.state !== ck.st) return go('/connect?err=1');
      const r = await fetch('https://github.com/login/oauth/access_token', { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify({ client_id: CID, client_secret: CS, code: q.code }) });
      const j = await r.json(); if (!j.access_token) return go('/connect?err=1');
      return start(j.access_token, ok => go(ok ? '/overview' : '/connect?err=1'));
    }
    if (route === 'auth/pat') {
      const t = String(body.token || '').trim(); if (!t) return send(400, { error: 'Token required' });
      return start(t, ok => ok ? send(200, { ok: true }) : send(401, { error: 'Invalid token' }));
    }
    if (route === 'auth/logout') { setCookie(res, 'sid', '', 0); return send(200, { ok: true }); }
    if (route === 'dev') {
      const u = process.env.DEV_GITHUB_LOGIN; if (!u || !/^[\w-]+$/.test(u)) return send(200, { on: false });
      if (Date.now() - devC.t > 3600000) {
        devC = { t: Date.now(), v: null };
        try { const r = await fetch('https://api.github.com/users/' + u, { headers: { 'User-Agent': 'github-upload-manager', Accept: 'application/vnd.github+json' } }); const j = await r.json(); if (r.ok && j.type === 'User') devC.v = { on: true, login: j.login, name: j.name || j.login, avatar: j.avatar_url, url: j.html_url }; } catch {}
        if (!devC.v) devC.t = Date.now() - 3300000;
      }
      return send(200, devC.v || { on: false });
    }
    if (route === 'rating') {
      const v = await rd('HVALS', 'ghum:ratings'); if (!Array.isArray(v)) return send(200, { on: !!RU, avg: 0, count: 0 });
      const n = v.map(Number); return send(200, { on: true, avg: n.length ? n.reduce((a, b) => a + b, 0) / n.length : 0, count: n.length });
    }
    const s = ck.sid && dec(ck.sid);
    if (route === 'me') {
      let used = false, mine = 0;
      if (s && RU) { used = (await rd('SISMEMBER', 'ghum:used', s.login)) === 1; mine = +(await rd('HGET', 'ghum:ratings', s.login)) || 0; }
      return send(200, { connected: !!s, login: s && s.login, avatar: s && s.avatar, oauth: !!(CID && CS), rate: !!RU, used, mine });
    }
    if (!s) return send(401, { error: 'Not connected' });
    const t = s.t;
    if (route === 'rate') {
      const n = Math.round(+body.stars); if (!(n >= 1 && n <= 5)) return send(400, { error: 'invalid rating' });
      if (!RU) return send(400, { error: 'rating not configured' });
      if ((await rd('SISMEMBER', 'ghum:used', s.login)) !== 1) return send(403, { error: 'use the app first' });
      await rd('HSET', 'ghum:ratings', s.login, n); return send(200, { ok: true });
    }
    if (route === 'repos') {
      const all = [];
      for (let p = 1; p <= 5; p++) {
        const r = await gh(t, `/user/repos?per_page=100&page=${p}&sort=pushed&affiliation=owner,collaborator,organization_member`), a = await r.json();
        if (!r.ok) return send(r.status, { error: a.message }); all.push(...a); if (a.length < 100) break;
      }
      return send(200, { repos: all.map(x => ({ n: x.full_name, b: x.default_branch, p: x.private })) });
    }
    if (route === 'branches') {
      if (!okRepo(q.repo)) return send(400, { error: 'Bad repo' });
      const r = await gh(t, `/repos/${q.repo}/branches?per_page=100`), j = await r.json();
      return r.ok ? send(200, { branches: j.map(b => b.name) }) : send(r.status, { error: j.message });
    }
    if (route === 'tree') {
      if (!okRepo(q.repo)) return send(400, { error: 'Bad repo' });
      const r = await gh(t, `/repos/${q.repo}/git/trees/${encodeURIComponent(q.branch || '')}?recursive=1`), j = await r.json();
      if (r.status === 409) return send(200, { dirs: {}, truncated: false });
      if (!r.ok) return send(r.status, { error: j.message });
      const d = {};
      for (const x of j.tree) { if (x.type === 'tree') d[x.path] = d[x.path] || 0; else { const i = x.path.lastIndexOf('/'); if (i > 0) { const k = x.path.slice(0, i); d[k] = (d[k] || 0) + 1; } } }
      return send(200, { dirs: d, truncated: !!j.truncated });
    }
    if (route === 'upload') {
      const { repo, branch, path, content, message, replace } = body;
      if (!okRepo(repo) || !branch || typeof content !== 'string' || !path || path.split('/').some(x => !x || x === '..')) return send(400, { error: 'Invalid request' });
      const u = `/repos/${repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}`;
      const g = await gh(t, `${u}?ref=${encodeURIComponent(branch)}`); let sha;
      if (g.ok) { const j = await g.json(); if (Array.isArray(j)) return send(400, { error: 'Path is a folder' }); if (!replace) return send(200, { exists: true }); sha = j.sha; }
      else if (g.status !== 404) return send(g.status, { error: (await g.json()).message });
      const p = await gh(t, u, { method: 'PUT', body: JSON.stringify({ message: message || 'Upload ' + path, content, branch, sha }) }), j = await p.json();
      if (p.ok) await rd('SADD', 'ghum:used', s.login);
      return p.ok ? send(200, { ok: true, url: j.commit.html_url }) : send(p.status, { error: j.message });
    }
    if (route === 'file/get') {
      if (!okRepo(q.repo) || !safe(q.path)) return send(400, { error: 'Invalid request' });
      const r = await gh(t, `/repos/${q.repo}/contents/${ep(q.path)}?ref=${encodeURIComponent(q.branch || '')}`), j = await r.json();
      if (!r.ok) return send(r.status, { error: j.message });
      if (Array.isArray(j) || j.type !== 'file') return send(400, { error: 'Not a file' });
      if (!j.content || j.size > 1048576) return send(400, { error: 'File too large to edit (max 1 MB)' });
      const buf = Buffer.from(j.content, 'base64'); if (buf.includes(0)) return send(400, { error: 'Binary file cannot be edited' });
      return send(200, { text: buf.toString('utf8') });
    }
    if (route === 'file/delete') {
      const { repo, branch, path, message } = body; if (!okRepo(repo) || !branch || !safe(path)) return send(400, { error: 'Invalid request' });
      const u = `/repos/${repo}/contents/${ep(path)}`, g = await gh(t, `${u}?ref=${encodeURIComponent(branch)}`), gj = await g.json();
      if (!g.ok) return send(g.status, { error: gj.message }); if (Array.isArray(gj)) return send(400, { error: 'Folders cannot be deleted here' });
      const d = await gh(t, u, { method: 'DELETE', body: JSON.stringify({ message: message || 'Delete ' + path, sha: gj.sha, branch }) }), dj = await d.json();
      return d.ok ? send(200, { ok: true, url: dj.commit.html_url }) : send(d.status, { error: dj.message });
    }
    if (route === 'repo/delete') {
      const rp = String(body.repo || ''); if (!okRepo(rp) || body.confirm !== rp) return send(400, { error: 'Confirmation does not match' });
      const r = await gh(t, '/repos/' + rp, { method: 'DELETE' });
      if (r.status === 204) return send(200, { ok: true });
      const j = await r.json().catch(() => ({})); return send(r.status, { error: (j.message || 'Delete failed') + (r.status === 403 || r.status === 404 ? ' (token needs delete_repo permission and admin access)' : '') });
    }
    if (route === 'repo/create') {
      const n = String(body.name || '').trim(); if (!/^[\w.-]{1,100}$/.test(n)) return send(400, { error: 'Invalid repository name' });
      const r = await gh(t, '/user/repos', { method: 'POST', body: JSON.stringify({ name: n, description: String(body.desc || '').slice(0, 300), private: !!body.priv, auto_init: !!body.readme }) }), j = await r.json();
      return r.ok ? send(200, { n: j.full_name, b: j.default_branch, p: j.private }) : send(r.status, { error: (j.errors && j.errors[0] && j.errors[0].message) || j.message });
    }
    if (route === 'contents') {
      const p = String(q.path || '').replace(/^\/+|\/+$/g, '');
      if (!okRepo(q.repo) || p.split('/').some(x => x === '..')) return send(400, { error: 'Invalid request' });
      const r = await gh(t, `/repos/${q.repo}/contents/${p.split('/').filter(Boolean).map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(q.branch || '')}`), j = await r.json();
      if (!r.ok) return send(r.status, { error: j.message });
      if (!Array.isArray(j)) return send(400, { error: 'Not a folder' });
      return send(200, { items: j.map(x => ({ name: x.name, path: x.path, type: x.type === 'dir' ? 'dir' : 'file', size: x.size, url: x.html_url })).sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1)) });
    }
    send(404, { error: 'Not found' });
  } catch (e) { send(500, { error: e.message }); }
};
