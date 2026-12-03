// WSI Learning: shared storage layer.
// On the Netlify site (functions deployed) everything syncs to Netlify Blobs.
// Anywhere else (preview, downloaded demo file) it falls back to this browser only.
(function () {
  if (window.WSIStore) return;
  // Set to false before real use to start with no sample people or assignments.
  var SAMPLE_DATA = false;

  var SYNC = { 'wsi-admin-v5': 'admin-v5', 'wsi-schedule': 'schedule', 'wsi-custom-modules': 'custom-modules', 'wsi-module-overrides': 'module-overrides', 'wsi-hidden-modules': 'hidden-modules', 'wsi-kb': 'kb' };
  var LOCAL_ONLY_ADMIN = ['role', 'tab', 'filter', 'asgFilter'];
  var LEARNER = 'wsi-training-v2';
  var ls = window.localStorage;
  var origSet = Storage.prototype.setItem;
  var timers = {};
  var slug = function (n) { return 'progress-' + String(n || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80); };
  var rawSet = function (k, v) { try { origSet.call(ls, k, v); } catch (e) {} };
  var parse = function (s, d) { try { return JSON.parse(s); } catch (e) { return d; } };
  var myEmail = function () { var a = window.WSIAuth; return (a && a.user && !a.blocked && a.user.email) || ''; };

  var S = window.WSIStore = {
    server: false, sampleData: SAMPLE_DATA, allProgress: [], status: 'local', problem: '',
    api: function (path, opts) { return fetch(path, opts).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); },
    put: function (doc, value) { return S.api('/api/data/' + doc, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: typeof value === 'string' ? value : JSON.stringify(value) }); },
    putFile: function (key, blob) {
      if (blob.size > 5.5e6) return Promise.reject(new Error('File is larger than 5.5 MB'));
      return fetch('/api/files/' + encodeURIComponent(key), { method: 'PUT', headers: { 'Content-Type': blob.type || 'application/octet-stream', 'X-Filename': encodeURIComponent(blob.name || key) }, body: blob })
        .then(function (r) { if (!r.ok) throw new Error('Upload failed (' + r.status + ')'); return r.json(); });
    },
    delFile: function (key) { return fetch('/api/files/' + encodeURIComponent(key), { method: 'DELETE' }).catch(function () {}); },
    fileUrl: function (key) { return '/api/files/' + encodeURIComponent(key); },
    // Progress is kept under the person's work email; older copies saved under their name are picked up and moved over.
    loadProgress: function (name, email) {
      if (!S.server) return Promise.resolve(null);
      var byName = function () { return name ? S.api('/api/data/' + slug(name)).catch(function () { return null; }) : Promise.resolve(null); };
      if (!email) return byName();
      return S.api('/api/data/' + slug(email)).catch(function () { return null; }).then(function (doc) {
        if (doc) return doc;
        return byName().then(function (old) { if (old) { old.email = email; S.put(slug(email), old).catch(function () {}); } return old; });
      });
    },
    _push: function (k, v) {
      if (!S.server) return;
      var doc, body;
      if (SYNC[k]) {
        doc = SYNC[k];
        if (k === 'wsi-admin-v5') { var o = parse(v, {}); LOCAL_ONLY_ADMIN.forEach(function (x) { delete o[x]; }); body = JSON.stringify(o); } else body = v;
      } else if (k === LEARNER) {
        var t = parse(v, {});
        if (!t.name) return;
        var em = String(t.email || myEmail() || '').toLowerCase();
        doc = em ? slug(em) : slug(t.name);
        var rec = { name: t.name, email: em, prog: t.prog || {}, updatedAt: Date.now(), firstSeen: t.firstSeen || Date.now() };
        body = JSON.stringify(rec);
        var i = S.allProgress.findIndex(function (p) { return em && p.email ? p.email === em : p.name.toLowerCase() === t.name.toLowerCase(); });
        if (i >= 0) S.allProgress[i] = rec; else S.allProgress.push(rec);
      } else return;
      clearTimeout(timers[doc]);
      S.status = 'saving';
      timers[doc] = setTimeout(function () {
        S.put(doc, body).then(function () { S.status = 'saved'; }).catch(function () { S.status = 'error'; console.warn('WSI: could not save ' + doc); });
      }, 600);
    }
  };

  Storage.prototype.setItem = function (k, v) {
    origSet.call(this, k, v);
    if (this === ls) S._push(k, v);
  };

  var withTimeout = function (p, ms) { return Promise.race([p, new Promise(function (res) { setTimeout(function () { res('__timeout'); }, ms); })]); };
  var isFile = location.protocol === 'file:';
  // With Google sign-in on, wait until we know who is signed in; signed-out visitors load nothing.
  var authReady = window.WSIAuth ? window.WSIAuth.ready.catch(function () {}) : Promise.resolve();
  var signedOut = function () { var a = window.WSIAuth; return !!(a && a.enabled && (!a.user || a.blocked)); };
  var health = isFile ? Promise.resolve(null) : authReady.then(function () { if (signedOut()) return null; return withTimeout(fetch('/api/data/__health', { cache: 'no-store' })
    .then(function (r) {
      if (r.ok) return r.json().catch(function () { S.problem = 'The storage function answered, but not with data. Check Site → Logs → Functions in Netlify.'; return null; });
      S.problem = r.status === 404 ? 'The storage functions are not deployed (404 at /api/data/__health). Deploy from GitHub, not drag-and-drop.' : 'The storage function returned an error (' + r.status + '). Check Site → Logs → Functions in Netlify.';
      return null;
    })
    .catch(function () { return null; }), 4000).then(function (h) { if (h === '__timeout') { S.problem = 'The storage function took too long to answer.'; return null; } return h; }); });
  S.ready = withTimeout(health.then(function (h) {
      if (h) console.info('WSI storage: connected'); else if (S.problem) console.warn('WSI storage: ' + S.problem);
      if (!h || !h.ok) return;
      S.server = true; S.status = 'saved';
      var docs = Object.keys(SYNC);
      return Promise.all([
        Promise.all(docs.map(function (k) {
          return S.api('/api/data/' + SYNC[k]).then(function (v) {
            if (v == null) { var loc = ls.getItem(k); if (loc) S._push(k, loc); return; }
            if (k === 'wsi-admin-v5') { var cur = parse(ls.getItem(k), {}); LOCAL_ONLY_ADMIN.forEach(function (x) { if (cur[x] != null) v[x] = cur[x]; }); }
            rawSet(k, JSON.stringify(v));
          }).catch(function () {});
        })),
        S.api('/api/data?prefix=progress-').then(function (list) {
          var all = (list || []).map(function (x) { return x.value; }).filter(Boolean);
          // Drop older name-only copies when the same person now has an email copy.
          var withEmail = {}; all.forEach(function (p) { if (p.email) withEmail[String(p.name || '').toLowerCase()] = 1; });
          S.allProgress = all.filter(function (p) { return p.email || !withEmail[String(p.name || '').toLowerCase()]; });
        }).catch(function () {}),
        (function () {
          var t = parse(ls.getItem(LEARNER), {});
          if (!t.name) return null;
          return S.loadProgress(t.name, t.email || myEmail()).then(function (doc) {
            if (doc && doc.prog) { t.prog = doc.prog; rawSet(LEARNER, JSON.stringify(t)); }
            // First sign-in: save a record so admins can see who has signed in.
            else if (myEmail()) { t.email = myEmail(); S._push(LEARNER, JSON.stringify(t)); }
          });
        })()
      ]);
    }), 12000).then(function () { return S; });
})();
