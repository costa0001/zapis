// Мастер продаж · сервер (Cloudflare Worker + D1 «DB»)
const APP_URL = 'https://costa0001.github.io/zapis/mp/app.js';
const H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, X-Key', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...H, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const JS = (t) => new Response(t, { headers: { ...H, 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-store' } });
let ready = false;
async function init(db) {
  if (ready) return;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS members (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, key TEXT UNIQUE, admin INTEGER DEFAULT 0, active INTEGER DEFAULT 1, created INTEGER, last INTEGER)'),
    db.prepare('CREATE TABLE IF NOT EXISTS runs (id INTEGER PRIMARY KEY AUTOINCREMENT, mid INTEGER, sc TEXT, mode TEXT, pct INTEGER, trust INTEGER, eth INTEGER, outcome TEXT, ans TEXT, ts INTEGER)'),
    db.prepare('CREATE INDEX IF NOT EXISTS runs_mid ON runs(mid)')
  ]);
  ready = true;
}
const newKey = () => crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '').slice(0, 8);
async function who(db, key) {
  if (!key || key.length < 20) return null;
  return await db.prepare('SELECT * FROM members WHERE key = ? AND active = 1').bind(key).first();
}
async function progress(db, mid) {
  const { results } = await db.prepare('SELECT sc, mode, pct, ans FROM runs WHERE mid = ?').bind(mid).all();
  const P = { best: {}, st: {}, runs: results.length };
  for (const r of results) {
    if (r.mode === 'exam') P.best[r.sc] = Math.max(P.best[r.sc] || 0, r.pct);
    let a = []; try { a = JSON.parse(r.ans) || []; } catch (e) {}
    for (const x of a) { const k = x.st; P.st[k] = P.st[k] || [0, 0]; P.st[k][0] += x.q; P.st[k][1] += 2; }
  }
  return P;
}
const GATE_HEAD = "(function(){var r=document.getElementById('mpx-root');if(!r)return;var css='#mpg{font-family:TildaSans,-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:#101a1f;color:#eef7f6;border-radius:24px;max-width:640px;margin:20px auto;padding:34px 24px;text-align:center;line-height:1.5}#mpg h1{font-size:36px;margin:8px 0;color:#fff}#mpg p{font-size:18px;color:#c4d8d6}#mpg .k{display:inline-block;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#33d1b0;border:1px solid rgba(51,209,176,.45);border-radius:99px;padding:5px 12px}#mpg .au{color:#f6c453;font-size:15px}#mpg input{width:100%;max-width:340px;font-size:18px;padding:13px 15px;border-radius:12px;border:1px solid #2b4a52;background:#172a30;color:#fff;margin:10px 0}#mpg button{font-size:18px;font-weight:800;background:#33d1b0;color:#04241d;border:0;border-radius:14px;padding:14px 24px;cursor:pointer}#mpg .er{color:#ff6b5f}';var h='<style>'+css+'</style><div id=\"mpg\"><div class=\"k\">Тренажёр продаж</div><h1>МАСТЕР ПРОДАЖ</h1><div class=\"au\">Метод Константина Браво</div>';";
const GATE_CLOSED = "h+='<p>Как вас зовут? Имя нужно один раз, чтобы сохранять ваш прогресс.</p><input id=\"mpg-n\" placeholder=\"Ваше имя\"><br><button id=\"mpg-b\">Начать тренировку</button><p class=\"er\" id=\"mpg-e\"></p></div>';r.innerHTML=h;var go=function(){var n=document.getElementById('mpg-n').value.trim();if(!n){document.getElementById('mpg-n').focus();return}fetch(window.MPX_API+'/api/join',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:n})}).then(function(x){return x.json()}).then(function(d){if(d.key){try{localStorage.setItem('mp_key',d.key)}catch(e){}location.reload()}else{document.getElementById('mpg-e').textContent=d.error||'Ошибка'}})};document.getElementById('mpg-b').onclick=go;document.getElementById('mpg-n').onkeydown=function(e){if(e.key==='Enter')go()};})();";
const GATE_SETUP = "h+='<p>Первый вход. Создайте доступ владельца: вы станете администратором и сможете приглашать команду.</p><input id=\"mpg-n\" placeholder=\"Ваше имя\" value=\"Константин\"><br><button id=\"mpg-b\">Создать доступ владельца</button><p class=\"er\" id=\"mpg-e\"></p></div>';r.innerHTML=h;document.getElementById('mpg-b').onclick=function(){var n=document.getElementById('mpg-n').value.trim()||'Владелец';fetch(window.MPX_API+'/api/setup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:n})}).then(function(x){return x.json()}).then(function(d){if(d.key){try{localStorage.setItem('mp_key',d.key)}catch(e){}location.reload()}else{document.getElementById('mpg-e').textContent=d.error||'Ошибка'}})};})();";
const GATE = (hasMembers) => GATE_HEAD + (hasMembers ? GATE_CLOSED : GATE_SETUP);
export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname, db = env.DB;
    if (req.method === 'OPTIONS') return new Response(null, { headers: H });
    if (p === '/api/health') { let ok = false; try { await init(db); ok = true; } catch (e) {} return J({ ok: true, db: ok }); }
    await init(db);
    if (p === '/app.js') {
      const m = await who(db, url.searchParams.get('k'));
      if (!m) { const c = await db.prepare('SELECT COUNT(*) AS n FROM members').first(); return JS(GATE(c.n > 0)); }
      const r = await fetch((env.APP_URL || APP_URL) + '?v=' + Math.floor(Date.now() / 60000), { cf: { cacheTtl: 60 } });
      if (!r.ok) return JS("document.getElementById('mpx-root').innerHTML='<p style=\"text-align:center;padding:40px\">Тренажёр обновляется, обновите страницу через минуту.</p>'");
      return JS(await r.text());
    }
    if (p === '/api/setup' && req.method === 'POST') {
      const c = await db.prepare('SELECT COUNT(*) AS n FROM members').first();
      if (c.n > 0) return J({ error: 'Владелец уже создан' }, 403);
      const b = await req.json().catch(() => ({})), key = newKey(), now = Date.now();
      await db.prepare('INSERT INTO members (name, key, admin, active, created, last) VALUES (?, ?, 1, 1, ?, ?)').bind(String(b.name || 'Владелец').slice(0, 60), key, now, now).run();
      return J({ key });
    }
    if (p === '/api/join' && req.method === 'POST') {
      const b = await req.json().catch(() => ({})), name = String(b.name || '').trim().slice(0, 60);
      if (!name) return J({ error: 'Укажите имя' }, 400);
      const key = newKey(), now = Date.now();
      await db.prepare('INSERT INTO members (name, key, admin, active, created, last) VALUES (?, ?, 0, 1, ?, ?)').bind(name, key, now, now).run();
      return J({ key });
    }
    const me = await who(db, req.headers.get('X-Key'));
    if (!me) return J({ error: 'Нет доступа' }, 401);
    if (p === '/api/me') {
      await db.prepare('UPDATE members SET last = ? WHERE id = ?').bind(Date.now(), me.id).run();
      return J({ name: me.name, admin: !!me.admin, progress: await progress(db, me.id) });
    }
    if (p === '/api/run' && req.method === 'POST') {
      const b = await req.json().catch(() => null);
      if (!b || !b.sc) return J({ error: 'Нет данных' }, 400);
      const ans = Array.isArray(b.ans) ? b.ans.slice(0, 40).map(x => ({ i: +x.i || 0, st: +x.st || 0, q: Math.max(0, Math.min(2, +x.q || 0)), k: +x.k || 0 })) : [];
      await db.prepare('INSERT INTO runs (mid, sc, mode, pct, trust, eth, outcome, ans, ts) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(me.id, String(b.sc).slice(0, 20), String(b.mode || '').slice(0, 10), +b.pct || 0, +b.trust || 0, +b.eth || 0, String(b.outcome || '').slice(0, 80), JSON.stringify(ans), Date.now()).run();
      await db.prepare('UPDATE members SET last = ? WHERE id = ?').bind(Date.now(), me.id).run();
      return J({ ok: true, progress: await progress(db, me.id) });
    }
    if (p === '/api/reset' && req.method === 'POST') {
      await db.prepare('DELETE FROM runs WHERE mid = ?').bind(me.id).run();
      return J({ ok: true });
    }
    if (!me.admin) return J({ error: 'Только для администратора' }, 403);
    if (p === '/api/admin/stats') {
      const m = await db.prepare('SELECT id, name, key, admin, active, created, last FROM members ORDER BY id').all();
      const r = await db.prepare('SELECT mid, sc, mode, pct, trust, outcome, ans, ts FROM runs ORDER BY id DESC LIMIT 3000').all();
      return J({ members: m.results, runs: r.results });
    }
    if (p === '/api/admin/member' && req.method === 'POST') {
      const b = await req.json().catch(() => ({})), name = String(b.name || '').trim().slice(0, 60);
      if (!name) return J({ error: 'Укажите имя' }, 400);
      const key = newKey(), now = Date.now();
      await db.prepare('INSERT INTO members (name, key, admin, active, created, last) VALUES (?, ?, ?, 1, ?, NULL)').bind(name, key, b.admin ? 1 : 0, now).run();
      return J({ ok: true, key });
    }
    if (p === '/api/admin/toggle' && req.method === 'POST') {
      const b = await req.json().catch(() => ({}));
      if (+b.id === me.id) return J({ error: 'Нельзя отключить себя' }, 400);
      await db.prepare('UPDATE members SET active = 1 - active WHERE id = ?').bind(+b.id).run();
      return J({ ok: true });
    }
    return J({ error: 'Не найдено' }, 404);
  }
};
