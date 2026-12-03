// WSI Learning: Google sign-in through Netlify Identity.
// On the Netlify site with Identity turned on, everyone signs in with their WSI Google account.
// Anywhere else (the design preview, a downloaded copy) Identity isn't there, so the prototype runs as before.
(function () {
  if (window.WSIAuth) return;
  var KEY = 'wsi-auth', LEARNER = 'wsi-training-v2';
  var OK_DOMAIN = /@(wsitalent\.com|cjsearchgroup\.com)$/i;
  var ls = window.localStorage, base = '/.netlify/identity';
  var read = function () { try { return JSON.parse(ls.getItem(KEY) || 'null'); } catch (e) { return null; } };
  var write = function (t) { try { if (t) ls.setItem(KEY, JSON.stringify(t)); else ls.removeItem(KEY); } catch (e) {} };
  // The server functions read this cookie, so images, audio and every request are signed in automatically.
  var cookie = function (tok, secs) { document.cookie = 'nf_jwt=' + (tok || '') + '; path=/; SameSite=Lax; ' + (location.protocol === 'https:' ? 'Secure; ' : '') + 'max-age=' + (tok ? secs : 0); };
  var withTimeout = function (p, ms) { return Promise.race([p, new Promise(function (_, rej) { setTimeout(function () { rej(new Error('timeout')); }, ms); })]); };
  var timer = null;

  var A = window.WSIAuth = { enabled: false, user: null, error: '', blocked: false };

  function saveTokens(j) {
    var t = { access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (Number(j.expires_in) || 3600) * 1000 };
    write(t); cookie(t.access, Number(j.expires_in) || 3600); schedule(t); return t;
  }
  function schedule(t) {
    clearTimeout(timer);
    var wait = Math.max(30000, t.exp - Date.now() - 5 * 60000);
    timer = setTimeout(function () { refresh(t).catch(function () {}); }, wait);
  }
  function refresh(t) {
    return fetch(base + '/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(t.refresh) })
      .then(function (r) { if (!r.ok) throw new Error('refresh failed'); return r.json(); })
      .then(saveTokens);
  }
  function fromHash() {
    var h = location.hash.replace(/^#\/?/, ''); if (!h) return null;
    var q = {}; h.split('&').forEach(function (kv) { var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); });
    if (q.access_token || q.error) history.replaceState(null, '', location.pathname + location.search);
    if (q.error) { A.error = q.error_description || q.error; if (/signups? not allowed/i.test(A.error)) A.error = 'Sign-up is turned off for this site. In Netlify, set Identity → Registration to Open.'; return null; }
    return q.access_token ? q : null;
  }

  A.login = function () { location.href = base + '/authorize?provider=google'; };
  A.logout = function () {
    var t = read();
    if (t && t.access) fetch(base + '/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + t.access } }).catch(function () {});
    write(null); cookie('', 0); clearTimeout(timer);
    try { ls.removeItem(LEARNER); ls.removeItem('wsi-demo-view'); } catch (e) {}
    location.href = location.pathname;
  };
  A.token = function () { var t = read(); return t && t.access; };
  // Save the person's full name to their account (used when Google doesn't share it).
  A.setName = function (n) {
    n = String(n || '').replace(/\s+/g, ' ').trim();
    if (!n) return Promise.reject(new Error('Please enter your name'));
    return fetch(base + '/user', { method: 'PUT', headers: { Authorization: 'Bearer ' + A.token(), 'Content-Type': 'application/json' }, body: JSON.stringify({ data: { full_name: n } }) })
      .then(function (r) { if (!r.ok) throw new Error('Could not save your name (' + r.status + ')'); try { ls.setItem(LEARNER, JSON.stringify({ name: n, email: (A.user && A.user.email) || '', prog: {}, screen: 'dashboard' })); } catch (e) {} location.reload(); });
  };

  A.ready = withTimeout(fetch(base + '/settings', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('no identity'); return r.json(); }), 4000)
    .then(function () {
      A.enabled = true;
      var h = fromHash(), t = h ? saveTokens(h) : read();
      if (!t) return;
      var go = t.exp - Date.now() < 2 * 60000 ? refresh(t) : Promise.resolve(t);
      return go.then(function (t2) {
        schedule(t2); cookie(t2.access, Math.round((t2.exp - Date.now()) / 1000));
        return Promise.all([
          fetch(base + '/user', { headers: { Authorization: 'Bearer ' + t2.access } }).then(function (r) { if (!r.ok) throw new Error('session expired'); return r.json(); }),
          fetch('/api/me', { headers: { Authorization: 'Bearer ' + t2.access } }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }),
        ]);
      }).then(function (res) {
        var u = res[0], me = res[1] || {}, md = u.user_metadata || {};
        var email = String(u.email || '').toLowerCase();
        // If Katelyn already added this person (by work email), use the name from her records.
        var known = String(me.knownName || '').trim();
        var given = known || String(md.full_name || md.name || '').trim(), name = given || email.split('@')[0];
        A.user = { email: email, name: name, needsName: !/\s/.test(given), avatar: md.avatar_url || '', isAdmin: !!me.isAdmin, isStaff: !!(me.isAdmin || me.isStaff), branches: me.branches || [] };
        if (!OK_DOMAIN.test(email)) { A.blocked = true; return; }
        // Learners are known by their Google name; progress follows them to any computer.
        if (A.user.needsName) return;
        try {
          var cur = JSON.parse(ls.getItem(LEARNER) || '{}');
          if ((cur.email || '').toLowerCase() !== email && (cur.name || '').toLowerCase() !== name.toLowerCase()) cur = { name: name, prog: {}, screen: 'dashboard' };
          cur.name = name; cur.email = email; if (!cur.screen || cur.screen === 'welcome') cur.screen = 'dashboard';
          ls.setItem(LEARNER, JSON.stringify(cur));
        } catch (e) {}
      }, function () { write(null); cookie('', 0); A.error = A.error || 'Your sign-in expired. Please sign in again.'; });
    }, function () { A.enabled = false; });
})();
