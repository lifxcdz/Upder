const crypto = require('crypto'), tls = require('tls');
const { GITHUB_CLIENT_ID: CID, GITHUB_CLIENT_SECRET: CS, SESSION_SECRET: SS, APP_URL, GOOGLE_CLIENT_ID: GID, GOOGLE_CLIENT_SECRET: GS } = process.env;
const { RECAPTCHA_SITE_KEY: RSK, RECAPTCHA_SECRET: RSS } = process.env, SMTP_USER = (process.env.SMTP_USER || '').trim(), SMTP_PASS = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
const TDAYS = Math.max(1, +process.env.TRUST_DAYS || 7), VMIN = Math.max(5, +process.env.VERIFY_MINUTES || 30), VON = !!(SMTP_USER && SMTP_PASS);
const key = () => crypto.createHash('sha256').update(SS || '').digest();
const enc = o => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key(), iv); const d = Buffer.concat([c.update(JSON.stringify(o), 'utf8'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), d]).toString('base64url'); };
const dec = s => { try { const b = Buffer.from(s, 'base64url'), d = crypto.createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString()); } catch { return null; } };
const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(c => c.trim().split(/=(.*)/s).slice(0, 2)).filter(a => a[0]));
const setCookie = (res, n, v, age) => res.setHeader('Set-Cookie', [].concat(res.getHeader('Set-Cookie') || [], `${n}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`));
const gh = (t, p, o = {}) => fetch('https://api.github.com' + p, { ...o, headers: { Authorization: 'Bearer ' + t, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'github-upload-manager', ...(o.headers || {}) } });
const hm = (...a) => crypto.createHmac('sha256', key()).update(a.join('|')).digest('hex');
const mask = e => String(e).replace(/^(.).*(@.*)$/, '$1***$2');
const smtp = (to, subject, text, html) => new Promise((resolve, reject) => {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com', port = +process.env.SMTP_PORT || 465;
  if (/[\r\n<>]/.test(to)) return reject(Object.assign(new Error('bad recipient'), { code: 'EENVELOPE' }));
  const sock = tls.connect({ host, port, servername: host }), b64 = x => Buffer.from(x).toString('base64'), wrap = x => b64(x).match(/.{1,76}/g).join('\r\n'), bd = 'b' + crypto.randomBytes(8).toString('hex');
  let buf = '', step = 0, done = false;
  const fail = (m, code) => { if (done) return; done = true; sock.destroy(); reject(Object.assign(new Error(m), { code })); };
  const msg = [`From: =?UTF-8?B?${Buffer.from('PushFiles').toString('base64')}?= <${SMTP_USER}>`, `To: ${to}`, `Subject: =?UTF-8?B?${Buffer.from(subject).toString('base64')}?=`, 'MIME-Version: 1.0', 'Date: ' + new Date().toUTCString(), `Message-ID: <${crypto.randomBytes(12).toString('hex')}@${SMTP_USER.split('@')[1] || 'gmail.com'}>`, 'Auto-Submitted: auto-generated', 'X-Auto-Response-Suppress: All', `Reply-To: ${SMTP_USER}`, `Content-Type: multipart/alternative; boundary="${bd}"`, '',
    `--${bd}`, 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '', wrap(text), `--${bd}`, 'Content-Type: text/html; charset=utf-8', 'Content-Transfer-Encoding: base64', '', wrap(html), `--${bd}--`].join('\r\n');
  const plan = [[220, 'EHLO pushfiles'], [250, 'AUTH LOGIN'], [334, b64(SMTP_USER)], [334, b64(SMTP_PASS)], [235, `MAIL FROM:<${SMTP_USER}>`], [250, `RCPT TO:<${to}>`], [250, 'DATA'], [354, msg + '\r\n.'], [250, 'QUIT']];
  sock.setTimeout(15000, () => fail('timeout', 'ETIMEDOUT'));
  sock.on('error', e => fail(e.message, 'ECONNECTION'));
  sock.on('data', d => {
    buf += d; let m;
    while ((m = /^(?:\d{3}-[^\n]*\r?\n)*(\d{3}) [^\n]*\r?\n/.exec(buf))) {
      buf = buf.slice(m[0].length); const code = +m[1];
      if (step >= plan.length) return;
      if (code !== plan[step][0]) return fail(m[0].trim().slice(0, 120), step === 4 || code === 535 ? 'EAUTH' : step === 5 ? 'EENVELOPE' : 'ESMTP');
      sock.write(plan[step][1] + '\r\n'); step++;
      if (step === plan.length) { done = true; sock.end(); return resolve(); }
    }
  });
});
const eh = x => String(x || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mail = (to, code, who, base) => {
  const name = eh((who && who.name) || 'kamu'), pic = who && /^https:\/\/[\w.-]+\.googleusercontent\.com\//.test(who.pic || '') ? eh(who.pic) : '', ini = eh((((who && who.name) || to)[0] || '?').toUpperCase());
  const av = pic ? `<img src="${pic}" width="52" height="52" alt="" style="display:block;width:52px;height:52px;border-radius:50%;border:2px solid #bfdbfe">` : `<div style="width:52px;height:52px;border-radius:50%;background:#2563eb;color:#ffffff;font-size:22px;font-weight:700;line-height:52px;text-align:center">${ini}</div>`;
  return smtp(to, `Kode verifikasi PushFiles: ${code}`,
  `Halo, ${(who && who.name) || 'kamu'}!\n\nKode verifikasi kamu: ${code}\n\nMasukkan kode ini di website PushFiles untuk melanjutkan. Kode berlaku 10 menit.\nJangan bagikan kode ini ke siapa pun. Kalau kamu tidak merasa memintanya, abaikan saja email ini.`,
  `<!doctype html><html lang="id"><body style="margin:0;padding:0;background:#eef2f7">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f7;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:460px;background:#ffffff;border-radius:18px;overflow:hidden;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;box-shadow:0 6px 24px rgba(15,23,42,.08)">
<tr><td style="padding:0;background:#1e3a8a"><img src="${eh(base)}/email-banner.png" width="460" alt="PushFiles" style="display:block;width:100%;max-width:460px;height:auto;border:0"></td></tr>
<tr><td style="padding:24px 28px 0"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="padding-right:14px">${av}</td><td><div style="font-size:17px;font-weight:700;color:#0f172a">Halo, ${name}!</div><div style="font-size:13px;color:#64748b;margin-top:2px">${eh(to)}</div></td></tr></table></td></tr>
<tr><td style="padding:18px 28px 0"><div style="font-size:15px;line-height:1.6;color:#475569">Masukkan kode di bawah ini di website untuk melanjutkan aksimu.</div></td></tr>
<tr><td align="center" style="padding:18px 28px"><div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:14px;padding:18px 10px;font-family:Consolas,Menlo,monospace;font-size:38px;font-weight:800;letter-spacing:12px;color:#1d4ed8;text-indent:12px">${code}</div>
<div style="margin-top:12px;font-size:13px;color:#64748b">Berlaku selama <b>10 menit</b></div></td></tr>
<tr><td style="padding:6px 28px 28px"><div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;padding:12px 14px;font-size:13px;line-height:1.55;color:#9a3412"><b>Jaga kerahasiaan kode ini.</b> Jangan bagikan ke siapa pun. Kalau kamu tidak merasa memintanya, abaikan saja email ini.</div></td></tr>
<tr><td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 28px;font-size:12px;color:#94a3b8;text-align:center">Email ini dikirim otomatis oleh PushFiles. Mohon tidak membalas.</td></tr>
</table></td></tr></table></body></html>`);
};
const okRepo = r => /^[\w.-]+\/[\w.-]+$/.test(r || '');
const RU = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL, RT = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
let devC = { t: 0, v: null }, stC = { t: 0, v: null };
const safe = p => typeof p === 'string' && p && !p.split('/').some(x => !x || x === '..');
const ep = p => p.split('/').map(encodeURIComponent).join('/');
const rd = async (...c) => { if (!RU) return null; try { const r = await fetch(RU, { method: 'POST', headers: { Authorization: 'Bearer ' + RT }, body: JSON.stringify(c) }); return (await r.json()).result; } catch { return null; } };
const reg = async (id, o) => {
  if (!RU) return;
  let f = Date.now(); try { f = JSON.parse(await rd('HGET', 'ghum:users', id)).f || f; } catch {}
  await rd('HSET', 'ghum:users', id, JSON.stringify({ ...o, f, t: Date.now() }));
  if ((await rd('SISMEMBER', 'ghum:hidden', id)) === 1) return;
  await rd('HSET', 'ghum:profiles', id, JSON.stringify({ ...o, t: Date.now() }));
};
const dayKey = () => 'ghum:d:' + new Date().toISOString().slice(0, 10);
const bump = async (...k) => { for (const x of k) await rd('INCR', 'ghum:c:' + x); if (RU) { const d = dayKey(); for (const x of k) await rd('HINCRBY', d, x, 1); await rd('EXPIRE', d, 34560000); } };
const bumpN = async (x, n) => { await rd('INCRBY', 'ghum:c:' + x, n); if (RU) { const d = dayKey(); await rd('HINCRBY', d, x, n); await rd('EXPIRE', d, 34560000); } };
const logAct = async (who, a, d) => { if (!RU) return; await rd('LPUSH', 'ghum:log', JSON.stringify({ t: Date.now(), u: who, a, d: d || '' })); await rd('LTRIM', 'ghum:log', 0, 999); };
let cfgC = { t: 0, cfg: {}, ban: new Set() };
const getCfg = async () => {
  if (!RU) return cfgC; if (Date.now() - cfgC.t < 15000) return cfgC;
  const [c, b] = await Promise.all([rd('GET', 'ghum:cfg'), rd('SMEMBERS', 'ghum:banned')]); let cfg = {}; try { cfg = JSON.parse(c) || {}; } catch {}
  cfgC = { t: Date.now(), cfg, ban: new Set(Array.isArray(b) ? b : []) }; return cfgC;
};

module.exports = async (req, res) => {
  const route = [].concat(req.query.route || new URL(req.url, 'http://x').pathname.replace(/^\/api\//, '')).join('/').replace(/\/+$/, ''), q = req.query, body = req.body || {}, ck = cookies(req);
  const base = APP_URL || ((req.headers['x-forwarded-proto'] || 'https') + '://' + req.headers.host);
  const send = (c, o) => { res.statusCode = c; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(o)); };
  const go = u => { res.statusCode = 302; res.setHeader('Location', u); res.end(); };
  const C = await getCfg(), cfg = C.cfg, LIM = cfg.limits || {};
  if (route === 'config') { const a = cfg.ann; return send(200, { maint: !!cfg.maint, msg: String(cfg.maintMsg || '').slice(0, 300), ann: a && a.on && a.text ? { text: String(a.text).slice(0, 300), kind: ['info', 'warn', 'ok'].includes(a.kind) ? a.kind : 'info', id: String(a.id || '').slice(0, 20) } : null }); }
  if (cfg.maint && !['stats', 'profiles', 'rating', 'dev', 'auth/logout'].includes(route)) return send(503, { error: cfg.maintMsg || 'The site is under maintenance. Please come back soon.', maint: true });
  const start = async (t, cb) => {
    const r = await gh(t, '/user'); if (!r.ok) return cb(false);
    const u = await r.json(); if (C.ban.has('gh:' + u.login)) return cb(false); setCookie(res, 'sid', enc({ t, login: u.login, avatar: u.avatar_url }), 2592000); await reg('gh:' + u.login, { n: u.login, a: u.avatar_url, p: 'github', u: u.html_url }); await bump('logins', 'usage'); await logAct(u.login, 'login', 'github'); cb(true);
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
    if (route === 'auth/google') {
      if (!GID || !GS) return send(400, { error: 'Google login not configured' });
      const st = crypto.randomBytes(16).toString('hex'); setCookie(res, 'st', st, 600);
      return go(`https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(GID)}&redirect_uri=${encodeURIComponent(base + '/api/auth/google/callback')}&response_type=code&scope=${encodeURIComponent('openid profile email')}&state=${st}&prompt=select_account`);
    }
    if (route === 'auth/google/callback') {
      if (!q.code || q.state !== ck.st) return go('/connect?err=1');
      const tr = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code: q.code, client_id: GID, client_secret: GS, redirect_uri: base + '/api/auth/google/callback', grant_type: 'authorization_code' }) });
      const tj = await tr.json(); if (!tj.access_token) return go('/connect?err=1');
      const u = await (await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: 'Bearer ' + tj.access_token } })).json();
      if (!u.sub) return go('/connect?err=1');
      const g = { id: u.sub, name: u.name || 'google user', pic: u.picture || '', email: u.email && u.email_verified ? u.email : '' };
      if (C.ban.has('g:' + g.id)) return go('/?banned=1'); setCookie(res, 'gid', enc(g), 2592000); await reg('g:' + g.id, { n: g.name, a: g.pic, p: 'google' }); await bump('logins', 'usage'); await logAct(g.name, 'login', 'google');
      return go(ck.sid ? '/overview' : '/');
    }
    if (route === 'auth/logout') { setCookie(res, 'vf', '', 0); setCookie(res, 'otp', '', 0); if (body.all || !body.google) setCookie(res, 'sid', '', 0); if (body.all || body.google) setCookie(res, 'gid', '', 0); return send(200, { ok: true }); }
    if (route === 'dev') {
      const u = process.env.DEV_GITHUB_LOGIN; if (!u || !/^[\w-]+$/.test(u)) return send(200, { on: false });
      if (Date.now() - devC.t > 3600000) {
        devC = { t: Date.now(), v: null };
        try { const r = await fetch('https://api.github.com/users/' + u, { headers: { 'User-Agent': 'github-upload-manager', Accept: 'application/vnd.github+json' } }); const j = await r.json(); if (r.ok && j.type === 'User') devC.v = { on: true, login: j.login, name: j.name || j.login, avatar: j.avatar_url, url: j.html_url, email: j.email || null }; } catch {}
        if (!devC.v) devC.t = Date.now() - 3300000;
      }
      return send(200, devC.v || { on: false });
    }
    if (route === 'stats') {
      if (Date.now() - stC.t < 5000 && stC.v) return send(200, stC.v);
      const v = await rd('MGET', 'ghum:c:uploads', 'ghum:c:logins', 'ghum:c:usage'); if (!Array.isArray(v)) return send(200, { on: false });
      const n = v.map(x => +x || 0); stC = { t: Date.now(), v: { on: true, uploads: n[0], logins: n[1], usage: n[2] } }; return send(200, stC.v);
    }
    if (route === 'profiles') {
      const v = await rd('HVALS', 'ghum:profiles'); if (!Array.isArray(v)) return send(200, { items: [] });
      const items = v.map(x => { try { return JSON.parse(x); } catch { return null; } }).filter(Boolean).sort((a, b) => b.t - a.t).slice(0, 60).map(x => ({ n: x.n, a: x.a, p: x.p, u: x.u || '' }));
      return send(200, { items });
    }
    if (route === 'rating') {
      const v = await rd('HVALS', 'ghum:ratings'); if (!Array.isArray(v)) return send(200, { on: !!RU, avg: 0, count: 0 });
      const n = v.map(Number); return send(200, { on: true, avg: n.length ? n.reduce((a, b) => a + b, 0) / n.length : 0, count: n.length });
    }
    const s = ck.sid && dec(ck.sid);
    { const gB = ck.gid && dec(ck.gid); if ((s && C.ban.has('gh:' + s.login)) || (gB && C.ban.has('g:' + gB.id))) return send(403, { error: 'Your account has been suspended. Contact the site admin.', banned: true }); }
    if (route === 'me') {
      let used = false, mine = 0, hidden = false; const gs = ck.gid && dec(ck.gid), pid = s ? 'gh:' + s.login : gs ? 'g:' + gs.id : null; if (pid && RU) hidden = (await rd('SISMEMBER', 'ghum:hidden', pid)) === 1;
      if (s && RU) { used = (await rd('SISMEMBER', 'ghum:used', s.login)) === 1; mine = +(await rd('HGET', 'ghum:ratings', s.login)) || 0; }
      return send(200, { connected: !!s, login: s && s.login, avatar: s && s.avatar, oauth: !!(CID && CS), rate: !!RU, used, mine, google: !!(GID && GS), guser: gs ? { name: gs.name, pic: gs.pic } : null, hidden, rck: RSK || '' });
    }
    if (route === 'profile/visibility') {
      const gs = ck.gid && dec(ck.gid), id = s ? 'gh:' + s.login : gs ? 'g:' + gs.id : null; if (!id || !RU) return send(401, { error: 'Not signed in' });
      if (body.show) { await rd('SREM', 'ghum:hidden', id); await reg(id, s ? { n: s.login, a: s.avatar, p: 'github', u: 'https://github.com/' + s.login } : { n: gs.name, a: gs.pic, p: 'google' }); }
      else { await rd('SADD', 'ghum:hidden', id); await rd('HDEL', 'ghum:profiles', id); }
      return send(200, { ok: true });
    }
    if (!s) return send(401, { error: 'Not connected' });
    const t = s.t, gs2 = ck.gid && dec(ck.gid), vf = ck.vf && dec(ck.vf);
    const vOk = !VON || !!(vf && vf.exp > Date.now() && gs2 && vf.g === gs2.id && vf.l === s.login);
    if (route === 'verify/status') return send(200, { on: VON, ok: vOk, needGoogle: !(gs2 && gs2.email), canGoogle: !!(GID && GS), email: gs2 && gs2.email ? mask(gs2.email) : '' });
    if (route === 'verify/send') {
      if (!VON) return send(400, { error: 'Verification is not configured' });
      if (!gs2 || !gs2.email) return send(403, { error: 'Sign in with Google first', needGoogle: true });
      const o = ck.otp && dec(ck.otp); if (o && Date.now() - o.iat < 60000) return send(429, { error: 'Wait a minute before requesting another code' });
      if (RU) { const n = await rd('INCR', 'ghum:vs:' + gs2.id); if (n === 1) await rd('EXPIRE', 'ghum:vs:' + gs2.id, 3600); if (n > (+LIM.codesPerHour || 5)) return send(429, { error: 'Too many codes requested. Try again later.' }); await rd('DEL', 'ghum:vt:' + gs2.id); }
      const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0'), exp = Date.now() + 600000;
      try { await mail(gs2.email, code, gs2, base); } catch (e) {
        console.error('verify/send mail error:', e && e.code, e && e.responseCode, e && e.message);
        const c = e && e.code, m = String((e && e.message) || ''), why = c === 'EAUTH' || /535|Username and Password|Invalid login/i.test(m) ? 'Gmail rejected the login. Check SMTP_USER and use an App Password (2-step verification must be on)' : c === 'ETIMEDOUT' || c === 'ESOCKET' || c === 'ECONNECTION' ? 'could not reach Gmail, try again' : c === 'EENVELOPE' ? 'the recipient address was rejected' : m.slice(0, 120);
        return send(502, { error: 'Could not send the email: ' + why });
      }
      setCookie(res, 'otp', enc({ g: gs2.id, h: hm(code, gs2.id, exp), exp, iat: Date.now() }), 600);
      return send(200, { ok: true, email: mask(gs2.email) });
    }
    if (route === 'verify/check') {
      const o = ck.otp && dec(ck.otp), code = String(body.code || '').replace(/\D/g, '');
      if (!o || o.exp < Date.now() || !gs2 || o.g !== gs2.id) return send(400, { error: 'Code expired. Request a new one.' });
      if (RU) { const n = await rd('INCR', 'ghum:vt:' + gs2.id); if (n === 1) await rd('EXPIRE', 'ghum:vt:' + gs2.id, 600); if (n > 5) return send(429, { error: 'Too many attempts. Request a new code.' }); }
      const a = Buffer.from(hm(code, gs2.id, o.exp)), b = Buffer.from(o.h);
      if (code.length !== 6 || a.length !== b.length || !crypto.timingSafeEqual(a, b)) return send(400, { error: 'Wrong code' });
      if (RU) await rd('DEL', 'ghum:vt:' + gs2.id);
      setCookie(res, 'otp', '', 0); const mins = body.trust === true ? TDAYS * 1440 : VMIN; setCookie(res, 'vf', enc({ g: gs2.id, l: s.login, exp: Date.now() + mins * 60000 }), mins * 60);
      return send(200, { ok: true });
    }
    if (['upload', 'batch/blob', 'batch/commit', 'file/delete', 'repo/delete', 'repo/create'].includes(route) && !vOk) return send(403, { error: 'Verification required', verify: true });
    const hit = async n => { const per = +LIM.filesPerHour || 0; if (!per || !RU || !s) return null; const k = 'ghum:rl:f:' + s.login, v = await rd('INCRBY', k, n); if (v === n) await rd('EXPIRE', k, 3600); return v > per ? per : null; };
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
      if (r.status === 409) return send(200, { dirs: {}, files: [], truncated: false });
      if (!r.ok) return send(r.status, { error: j.message });
      const d = {};
      for (const x of j.tree) { if (x.type === 'tree') d[x.path] = d[x.path] || 0; else { const i = x.path.lastIndexOf('/'); if (i > 0) { const k = x.path.slice(0, i); d[k] = (d[k] || 0) + 1; } } }
      return send(200, { dirs: d, files: j.tree.filter(x => x.type === 'blob').map(x => x.path).slice(0, 10000), truncated: !!j.truncated });
    }
    if (route === 'batch/check') {
      const { repo, branch, paths } = body;
      if (!okRepo(repo) || !branch || !Array.isArray(paths) || paths.length > 1000) return send(400, { error: 'Invalid request' });
      const r = await gh(t, `/repos/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`), j = await r.json();
      if (r.status === 409) return send(200, { empty: true, exists: [] });
      if (!r.ok) return send(r.status, { error: j.message });
      if (j.truncated) return send(200, { truncated: true, exists: [] });
      const have = new Set(j.tree.filter(x => x.type === 'blob').map(x => x.path));
      return send(200, { exists: paths.filter(p => have.has(p)) });
    }
    if (route === 'batch/blob') {
      const { repo, content } = body;
      if (!okRepo(repo) || typeof content !== 'string') return send(400, { error: 'Invalid request' });
      const r = await gh(t, `/repos/${repo}/git/blobs`, { method: 'POST', body: JSON.stringify({ content, encoding: 'base64' }) }), j = await r.json();
      return r.ok ? send(200, { sha: j.sha }) : send(r.status, { error: j.message });
    }
    if (route === 'batch/commit') {
      const { repo, branch, message, files } = body;
      if (!okRepo(repo) || !branch || !Array.isArray(files) || !files.length || files.length > 1000 || files.some(f => !safe(f.path) || !/^[0-9a-f]{40}$/.test(f.sha || ''))) return send(400, { error: 'Invalid request' });
      { const per = await hit(files.length); if (per) return send(429, { error: `Hourly limit reached (${per} files per hour). Try again later.` }); }
      const rf = await gh(t, `/repos/${repo}/git/ref/heads/${ep(branch)}`), jf = await rf.json();
      if (!rf.ok) return send(rf.status, { error: jf.message });
      const cm = await gh(t, `/repos/${repo}/git/commits/${jf.object.sha}`), jc = await cm.json();
      if (!cm.ok) return send(cm.status, { error: jc.message });
      const tr = await gh(t, `/repos/${repo}/git/trees`, { method: 'POST', body: JSON.stringify({ base_tree: jc.tree.sha, tree: files.map(f => ({ path: f.path, mode: '100644', type: 'blob', sha: f.sha })) }) }), jt = await tr.json();
      if (!tr.ok) return send(tr.status, { error: jt.message });
      const nc = await gh(t, `/repos/${repo}/git/commits`, { method: 'POST', body: JSON.stringify({ message: String(message || 'Upload files').slice(0, 2000), tree: jt.sha, parents: [jf.object.sha] }) }), jn = await nc.json();
      if (!nc.ok) return send(nc.status, { error: jn.message });
      const up = await gh(t, `/repos/${repo}/git/refs/heads/${ep(branch)}`, { method: 'PATCH', body: JSON.stringify({ sha: jn.sha }) }), ju = await up.json();
      if (!up.ok) return send(up.status, { error: ju.message });
      await rd('SADD', 'ghum:used', s.login); await bump('uploads', 'usage'); await bumpN('files', files.length); await logAct(s.login, 'upload', files.length + ' files');
      return send(200, { ok: true, url: jn.html_url, sha: jn.sha, count: files.length });
    }
    if (route === 'deploy') {
      if (!okRepo(q.repo) || !/^[0-9a-f]{7,40}$/.test(q.sha || '')) return send(400, { error: 'Invalid request' });
      const [a, b, c] = await Promise.all([gh(t, `/repos/${q.repo}/commits/${q.sha}/status`), gh(t, `/repos/${q.repo}/commits/${q.sha}/check-runs`), gh(t, `/repos/${q.repo}/pages`)]);
      const sj = a.ok ? await a.json() : {}, cj = b.ok ? await b.json() : {}, pj = c.ok ? await c.json() : null;
      const items = [];
      for (const x of sj.statuses || []) items.push({ n: x.context, s: x.state === 'success' ? 'ok' : x.state === 'pending' ? 'run' : 'fail', u: x.target_url });
      for (const x of cj.check_runs || []) items.push({ n: x.name, s: x.status !== 'completed' ? 'run' : ['success', 'neutral', 'skipped'].includes(x.conclusion) ? 'ok' : 'fail', u: x.html_url });
      let st = 'none'; if (items.length) st = items.some(i => i.s === 'run') ? 'run' : items.some(i => i.s === 'fail') ? 'fail' : 'ok';
      return send(200, { state: st, items: items.slice(0, 6), pages: pj && pj.html_url ? pj.html_url : null });
    }
    if (route === 'upload') {
      const { repo, branch, path, content, message, replace } = body;
      if (!okRepo(repo) || !branch || typeof content !== 'string' || !path || path.split('/').some(x => !x || x === '..')) return send(400, { error: 'Invalid request' });
      const u = `/repos/${repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}`;
      const g = await gh(t, `${u}?ref=${encodeURIComponent(branch)}`); let sha;
      if (g.ok) { const j = await g.json(); if (Array.isArray(j)) return send(400, { error: 'Path is a folder' }); if (!replace) return send(200, { exists: true }); sha = j.sha; }
      else if (g.status !== 404) return send(g.status, { error: (await g.json()).message });
      { const per = await hit(1); if (per) return send(429, { error: `Hourly limit reached (${per} files per hour). Try again later.` }); }
      let p = await gh(t, u, { method: 'PUT', body: JSON.stringify({ message: message || 'Upload ' + path, content, branch, sha }) }), j = await p.json();
      if (p.status === 404 || p.status === 409) {
        // Empty repository: the branch does not exist yet, so GitHub only accepts the first file when `branch` is omitted.
        const bl = await gh(t, `/repos/${repo}/branches?per_page=1`), bj = bl.ok ? await bl.json() : null;
        if (Array.isArray(bj) && !bj.length) { p = await gh(t, u, { method: 'PUT', body: JSON.stringify({ message: message || 'Upload ' + path, content }) }); j = await p.json(); }
        else if (p.status === 404) j = { message: 'Not found: check that the repository and branch exist and that you have write access' };
      }
      if (p.ok) { await rd('SADD', 'ghum:used', s.login); await bump('uploads', 'usage'); await bumpN('files', 1); await logAct(s.login, 'upload', '1 file'); }
      return p.ok ? send(200, { ok: true, url: j.commit.html_url, sha: j.commit.sha }) : send(p.status, { error: j.message });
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
      if (d.ok) await bump('usage'); await logAct(s.login, 'file-delete');
      return d.ok ? send(200, { ok: true, url: dj.commit.html_url }) : send(d.status, { error: dj.message });
    }
    if (route === 'repo/delete') {
      const rp = String(body.repo || ''); if (!okRepo(rp) || body.confirm !== rp) return send(400, { error: 'Confirmation does not match' });
      if (RSS) { const cj = await (await fetch('https://www.google.com/recaptcha/api/siteverify', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ secret: RSS, response: String(body.captcha || '') }) })).json().catch(() => ({})); if (!cj.success) return send(400, { error: 'reCAPTCHA failed. Try again.', captcha: true }); }
      const r = await gh(t, '/repos/' + rp, { method: 'DELETE' });
      if (r.status === 204) { await bump('usage'); await logAct(s.login, 'repo-delete'); return send(200, { ok: true }); }
      const j = await r.json().catch(() => ({})); return send(r.status, { error: (j.message || 'Delete failed') + (r.status === 403 || r.status === 404 ? ' (token scopes: ' + (r.headers.get('x-oauth-scopes') || 'none') + '; needs delete_repo)' : '') });
    }
    if (route === 'repo/create') {
      const n = String(body.name || '').trim(); if (!/^[\w.-]{1,100}$/.test(n)) return send(400, { error: 'Invalid repository name' });
      const r = await gh(t, '/user/repos', { method: 'POST', body: JSON.stringify({ name: n, description: String(body.desc || '').slice(0, 300), private: !!body.priv, auto_init: !!body.readme }) }), j = await r.json();
      if (r.ok) await bump('usage'); await logAct(s.login, 'repo-create');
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
