// WSI Learning: video lesson player.
// A "video" lesson is a list of scenes played with a voiceover (the browser's built-in voices),
// either narrated by Scout the WSI pup or as animated text and graphics.
// Pages put <div data-wsi-video="KEY"></div> in the markup and set window.WSIVideoData[KEY] = { lesson, start };
// this file finds those elements and turns them into players by itself.
(function () {
  if (window.WSIVideo) return;
  window.WSIVideoData = window.WSIVideoData || {};
  var RED = '#EE3826', DEEP = '#C62B1C', INK = '#262626';

  var CSS = '' +
    '.wv{position:relative;font-family:"Open Sans",Arial,sans-serif;color:' + INK + ';user-select:none}' +
    '.wv-stage{position:relative;width:100%;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#FFFFFF;border:1px solid #E3E3E1;container-type:inline-size}' +
    '.wv-s-motion .wv-stage{background:linear-gradient(135deg,#FFFFFF 0%,#F5F5F4 100%)}' +
    '.wv-bg{position:absolute;inset:0;pointer-events:none;overflow:hidden}' +
    '.wv-bg i{position:absolute;border-radius:50%;opacity:.10;background:' + RED + ';animation:wvFloat 14s ease-in-out infinite alternate}' +
    '.wv-scene{position:absolute;inset:0;padding:6cqw 7cqw;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;gap:2.2cqw}' +
    '.wv-scout-on .wv-scene{padding-right:27cqw}' +
    '.wv-h{margin:0;font-weight:800;font-size:4.4cqw;line-height:1.12;letter-spacing:-.02em}' +
    '.wv-title .wv-h{font-size:6cqw}' +
    '.wv-sub{font-size:2.3cqw;line-height:1.45;color:#3F4040;margin:0}' +
    '.wv-bar{width:9cqw;height:.8cqw;border-radius:9px;background:' + RED + '}' +
    '.wv-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:1.4cqw}' +
    '.wv-li{display:flex;gap:1.6cqw;align-items:flex-start;font-size:2.4cqw;line-height:1.4;font-weight:600}' +
    '.wv-dot{flex:none;width:1.4cqw;height:1.4cqw;margin-top:.9cqw;border-radius:4px;background:' + RED + '}' +
    '.wv-num{flex:none;width:3.6cqw;height:3.6cqw;border-radius:50%;background:' + INK + ';color:#fff;display:flex;align-items:center;justify-content:center;font-size:1.8cqw;font-weight:800}' +
    '.wv-imgwrap{display:flex;gap:3cqw;align-items:center;height:100%}' +
    '.wv-img{flex:1 1 55%;height:72%;border-radius:1.4cqw;overflow:hidden;background:#F5F5F4;border:1px solid #E3E3E1;display:flex;align-items:center;justify-content:center}' +
    '.wv-img img{width:100%;height:100%;object-fit:contain;animation:wvZoom 12s ease-out forwards}' +
    '.wv-imgtxt{flex:1 1 45%;display:flex;flex-direction:column;gap:1.6cqw}' +
    '.wv-call{align-self:flex-start;padding:2.4cqw 3.2cqw;border-radius:1.6cqw;background:#FDECE9;border-left:1cqw solid ' + RED + '}' +
    '.wv-big{font-size:5.4cqw;font-weight:800;line-height:1.1;color:' + DEEP + '}' +
    '.wv-label{font-size:2.1cqw;font-weight:700;color:#3F4040;margin-top:.8cqw}' +
    '.wv-in{opacity:0}' +
    '.wv-in.wv-show{opacity:1;transition:opacity .5s ease,transform .6s cubic-bezier(.2,.8,.2,1)}' +
    '.wv-a-slide .wv-in{transform:translateX(-4cqw)} .wv-a-slide .wv-in.wv-show{transform:none}' +
    '.wv-a-pop .wv-in{transform:scale(.85)} .wv-a-pop .wv-in.wv-show{transform:none}' +
    '.wv-a-rise .wv-in{transform:translateY(3cqw)} .wv-a-rise .wv-in.wv-show{transform:none}' +
    '.wv-type-caret::after{content:"";display:inline-block;width:.35cqw;height:1em;margin-left:.3cqw;vertical-align:-.1em;background:' + RED + ';animation:wvBlink .8s steps(1) infinite}' +
    '.wv-scout{position:absolute;right:1.5cqw;bottom:0;width:24cqw;display:none;flex-direction:column;align-items:center}' +
    '.wv-scout-on .wv-scout{display:flex}' +
    '.wv-bubble{position:relative;width:100%;box-sizing:border-box;margin-bottom:1cqw;padding:1.2cqw 1.6cqw;border-radius:1.6cqw;background:' + INK + ';color:#fff;font-size:1.6cqw;line-height:1.4;font-weight:600;min-height:3cqw;opacity:0;transition:opacity .25s}' +
    '.wv-bubble.wv-has{opacity:1}' +
    '.wv-bubble::after{content:"";position:absolute;left:50%;bottom:-.8cqw;width:1.6cqw;height:1.6cqw;margin-left:-.8cqw;background:' + INK + ';transform:rotate(45deg)}' +
    '.wv-scout svg{width:20cqw;height:auto;overflow:visible}' +
    '.wv-tail{transform-box:view-box;transform-origin:124px 150px;animation:wvWag .5s ease-in-out infinite alternate}' +
    '.wv-eyes{transform-box:view-box;transform-origin:100px 54px;animation:wvBlinkE 4.5s infinite}' +
    '.wv-head{transform-box:view-box;transform-origin:100px 100px;transition:transform .4s}' +
    '.wv-tilt .wv-head{transform:rotate(-7deg)}' +
    '.wv-mouth{transform-box:view-box;transform-origin:100px 80px;transform:scaleY(.55);transition:transform .08s}' +
    '.wv-flap .wv-mouth{transform:scaleY(1.15)}' +
    '.wv-cap{position:absolute;left:4cqw;right:4cqw;bottom:2.4cqw;display:none;justify-content:center;pointer-events:none}' +
    '.wv-cap span{max-width:100%;padding:.8cqw 1.6cqw;border-radius:1cqw;background:rgba(38,38,38,.88);color:#fff;font-size:1.8cqw;line-height:1.4;font-weight:600;text-align:center}' +
    '.wv-capon.wv-s-motion .wv-cap.wv-has{display:flex}' +
    '.wv-ai{position:absolute;left:1.6cqw;top:1.4cqw;z-index:2;padding:.3cqw 1cqw;border-radius:9px;background:rgba(38,38,38,.08);color:#3F4040;font-size:1.3cqw;font-weight:700}' +
    '.wv-over{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:1.4cqw;background:rgba(255,255,255,.72);border:0;width:100%;cursor:pointer;font:inherit;color:' + INK + '}' +
    '.wv-over b{display:flex;align-items:center;justify-content:center;width:10cqw;height:10cqw;border-radius:50%;background:' + RED + ';color:#fff;box-shadow:0 1cqw 3cqw rgba(38,38,38,.25)}' +
    '.wv-over span{font-size:2cqw;font-weight:800}' +
    '.wv-ctrl{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:8px}' +
    '.wv-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:36px;height:36px;padding:0 10px;border-radius:8px;border:1.5px solid #C9CAC8;background:#fff;color:' + INK + ';font:inherit;font-size:13px;font-weight:700;cursor:pointer}' +
    '.wv-btn:hover{border-color:' + INK + '} .wv-btn:focus-visible{outline:2px solid ' + RED + ';outline-offset:2px}' +
    '.wv-btn[aria-pressed="true"]{background:' + INK + ';color:#fff;border-color:' + INK + '}' +
    '.wv-prog{flex:1 1 120px;display:flex;gap:4px;align-items:center;min-width:100px}' +
    '.wv-seg{flex:1;height:6px;border-radius:9px;background:#E3E3E1;border:0;padding:0;cursor:pointer}' +
    '.wv-seg.wv-done{background:' + INK + '} .wv-seg.wv-cur{background:' + RED + '}' +
    '.wv-count{font-size:12px;font-weight:700;color:#5C5D5D;min-width:42px;text-align:right}' +
    '.wv:fullscreen,.wv.wv-full{position:fixed;inset:0;z-index:2147483000;margin:0;display:flex;flex-direction:column;justify-content:center;gap:10px;padding:2vh 3vw;box-sizing:border-box;background:#F5F5F4}' +
    '.wv:fullscreen .wv-stage,.wv.wv-full .wv-stage{width:min(100%,calc((100vh - 4vh - 64px) * 16 / 9));margin:0 auto}' +
    '.wv:fullscreen .wv-ctrl,.wv.wv-full .wv-ctrl{width:min(100%,calc((100vh - 4vh - 64px) * 16 / 9));margin:0 auto}' +
    '@keyframes wvWag{from{transform:rotate(-14deg)}to{transform:rotate(16deg)}}' +
    '@keyframes wvBlinkE{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}' +
    '@keyframes wvBlink{50%{opacity:0}}' +
    '@keyframes wvZoom{from{transform:scale(1)}to{transform:scale(1.06)}}' +
    '@keyframes wvFloat{from{transform:translate(0,0)}to{transform:translate(6cqw,4cqw)}}' +
    '@media (prefers-reduced-motion:reduce){.wv *{animation:none!important;transition:none!important}}';

  var SCOUT = '<svg viewBox="0 0 200 170" aria-hidden="true"><g class="wv-tail"><path d="M124 150 Q158 150 157 112" stroke="#1F1D1C" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M158 124 Q159 116 157 112" stroke="#B9733A" stroke-width="9" fill="none" stroke-linecap="round"/></g>' +
    '<g class="scout-body"><path d="M84 122 C72 120 62 131 62 145 C62 154 66 159 74 159 L88 159 C90 145 90 130 84 122 Z" fill="#1F1D1C"></path><path d="M 116 122 C 128 120 138 131 138 145 C 138 154 134 159 126 159 L 112 159 C 110 145 110 130 116 122 Z" fill="#1F1D1C"></path><path d="M68 148 C67 138 73 131 81 130" stroke="#34302E" stroke-width="2" fill="none" stroke-linecap="round"></path><path d="M 132 148 C 133 138 127 131 119 130" stroke="#34302E" stroke-width="2" fill="none" stroke-linecap="round"></path><path d="M63 154 Q62 161 70 161 Q79 161 79 154 Z" fill="#B9733A"></path><path d="M 137 154 Q 138 161 130 161 Q 121 161 121 154 Z" fill="#B9733A"></path><path d="M81 102 C73 118 71 140 73 162 L127 162 C129 140 127 118 119 102 Z" fill="#1F1D1C"></path><path d="M91 106 Q100 102 109 106 Q112 126 100 146 Q88 126 91 106 Z" fill="#FAF7F2"></path><ellipse cx="85" cy="116" rx="4" ry="3" fill="#B9733A"></ellipse><ellipse cx="115" cy="116" rx="4" ry="3" fill="#B9733A"></ellipse><path d="M79 130 C78 142 78 151 79 159 L93 159 C94 151 94 142 92 130 Q86 126 79 130 Z" fill="#2A2625"></path><path d="M 121 130 C 122 142 122 151 121 159 L 107 159 C 106 151 106 142 108 130 Q 114 126 121 130 Z" fill="#2A2625"></path><path d="M79 145 C79 150 79 155 79 159 L93 159 C93 155 93 150 93 145 Q86 148 79 145 Z" fill="#B9733A"></path><path d="M 121 145 C 121 150 121 155 121 159 L 107 159 C 107 155 107 150 107 145 Q 114 148 121 145 Z" fill="#B9733A"></path><path d="M77 156 Q76 165 86 165 Q96 165 95 156 Z" fill="#C98A52"></path><path d="M 123 156 Q 124 165 114 165 Q 104 165 105 156 Z" fill="#C98A52"></path><path d="M83 159 V164 M89 159 V164" stroke="#8C5A32" stroke-width="1.4" stroke-linecap="round"></path><path d="M 117 159 V 164 M 111 159 V 164" stroke="#8C5A32" stroke-width="1.4" stroke-linecap="round"></path></g><path d="M78 100 Q100 113 122 100" stroke="#EE3826" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="100" cy="109" r="3.5" fill="none" stroke="#9A9B99" stroke-width="2"/><rect x="94.5" y="111" width="11" height="18" rx="5" fill="#B5B6B4" stroke="#7D7E7D" stroke-width="1.5"></rect>' +
    '<g class="wv-head"><path d="M64 50 L54 4 Q80 14 92 34 Z" fill="#1F1D1C"/><path d="M66 42 L60 15 Q76 22 84 34 Z" fill="#C98A6A"/><g transform="translate(122 50) scale(0.8) translate(-122 -50)"><path d="M110 42 L127 12 L151 15 L135 58 Z" fill="#1F1D1C" stroke="#1F1D1C" stroke-width="3" stroke-linejoin="round"/><path d="M120 42 L130 17 L146 19 L136 52 Z" fill="#C98A6A"/><path d="M127 12 L151 15 L164 38 Z" fill="#2E2A28" stroke="#2E2A28" stroke-width="3" stroke-linejoin="round"/></g>' +
    '<circle cx="100" cy="62" r="39" fill="#1F1D1C"/><ellipse cx="76" cy="75" rx="14" ry="11" fill="#B9733A"/><ellipse cx="124" cy="75" rx="14" ry="11" fill="#B9733A"/><ellipse cx="84" cy="41" rx="6.5" ry="4.2" fill="#C7864A" transform="rotate(-12 84 41)"/><ellipse cx="116" cy="41" rx="6.5" ry="4.2" fill="#C7864A" transform="rotate(12 116 41)"/><ellipse cx="100" cy="80" rx="20" ry="15" fill="#B7B0A7"/><path d="M93 46 Q100 44 107 46 L106 70 Q100 73 94 70 Z" fill="#1F1D1C"/><ellipse cx="100" cy="93" rx="10" ry="6" fill="#FAF7F2"/>' +
    '<g class="wv-eyes"><circle cx="84" cy="54" r="6" fill="#4A2C17"/><circle cx="116" cy="54" r="6" fill="#4A2C17"/><circle cx="84" cy="54" r="3.4" fill="#120C08"/><circle cx="116" cy="54" r="3.4" fill="#120C08"/><circle cx="86" cy="52" r="1.8" fill="#FFF"/><circle cx="118" cy="52" r="1.8" fill="#FFF"/></g>' +
    '<ellipse cx="100" cy="70" rx="9" ry="6.5" fill="#121110"/><ellipse cx="97" cy="68" rx="2.5" ry="1.4" fill="#5C5D5D"/><g class="wv-mouth"><path d="M86 80 Q100 97 114 80 Q100 86 86 80 Z" fill="#3A1E1E"/><path d="M94 86 Q100 103 106 86 Z" fill="#F08C8C"/></g></g></svg>';

  var ICON = {
    full: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/></svg>',
    exitfull: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3"/></svg>',
    play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>',
    pause: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
    prev: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
    next: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
    replay: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    sound: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>',
    big: '<svg width="40%" height="40%" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>',
  };

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var sentences = function (t) { t = String(t || '').replace(/\s+/g, ' ').trim(); if (!t) return []; var out = t.match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g) || [t]; return out.map(function (x) { return x.trim(); }).filter(Boolean); };
  var hasSpeech = function () { return 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function'; };

  // Natural voices (Google Chirp 3: HD) come from the site's /api/tts function; each line is fetched once and reused.
  var GVOICES = { female: ['Achernar', 'Aoede', 'Autonoe', 'Callirrhoe', 'Despina', 'Erinome', 'Gacrux', 'Kore', 'Laomedeia', 'Leda', 'Pulcherrima', 'Sulafat', 'Vindemiatrix', 'Zephyr'], male: ['Achird', 'Algenib', 'Algieba', 'Alnilam', 'Charon', 'Enceladus', 'Fenrir', 'Iapetus', 'Orus', 'Puck', 'Rasalgethi', 'Sadachbia', 'Sadaltager', 'Schedar', 'Umbriel', 'Zubenelgenubi'] };
  var ttsCache = {}, ttsDown = null;
  function tts(text, voice, rate) {
    var k = voice + '|' + rate + '|' + text;
    if (!ttsCache[k]) ttsCache[k] = fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: text, voice: 'en-US-Chirp3-HD-' + voice, rate: rate }) })
      .then(function (r) { if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) { var e = new Error(j.error || 'voice error ' + r.status); e.status = r.status; throw e; }); return r.blob(); })
      .then(function (b) { return URL.createObjectURL(b); })
      .catch(function (e) { delete ttsCache[k]; if (e.status === 501 || e.status === 404 || e.status === 400) ttsDown = e.message; throw e; });
    return ttsCache[k];
  }
  function voices() { return hasSpeech() ? window.speechSynthesis.getVoices() : []; }
  function pickVoice(name) {
    var vs = voices(); if (!vs.length) return null;
    return vs.find(function (v) { return v.name === name; }) || vs.find(function (v) { return /en[-_]US/i.test(v.lang) && /natural|aria|jenny|samantha|google us/i.test(v.name); }) || vs.find(function (v) { return /^en/i.test(v.lang); }) || vs[0];
  }

  function injectCss() { if (document.getElementById('wv-css')) return; var st = document.createElement('style'); st.id = 'wv-css'; st.textContent = CSS; document.head.appendChild(st); }

  function sceneHtml(sc, idx) {
    var L = sc.layout || 'bullets', pts = (sc.points || []).filter(function (p) { return String(p).trim(); });
    var h = '<h2 class="wv-h wv-in" data-k="h">' + esc(sc.heading || '') + '</h2>';
    if (L === 'title') return '<div class="wv-bar wv-in" data-k="h"></div>' + h + (pts[0] ? '<p class="wv-sub wv-in" data-k="0">' + esc(pts.join(' ')) + '</p>' : '');
    if (L === 'callout') return h + '<div class="wv-call wv-in" data-k="0"><div class="wv-big">' + esc(pts[0] || '') + '</div>' + (pts[1] ? '<div class="wv-label">' + esc(pts.slice(1).join(' ')) + '</div>' : '') + '</div>';
    if (L === 'image') return '<div class="wv-imgwrap"><div class="wv-img wv-in" data-k="0">' + (sc.img ? '<img alt="' + esc(sc.imgAlt || sc.heading || 'Screenshot') + '" src="' + esc(sc.img) + '">' : '<span style="font-size:1.8cqw;color:#5C5D5D">Add an image to this scene</span>') + '</div><div class="wv-imgtxt">' + h + pts.map(function (p, i) { return '<p class="wv-sub wv-in" data-k="' + (i + 1) + '">' + esc(p) + '</p>'; }).join('') + '</div></div>';
    var steps = L === 'steps';
    return h + '<ul class="wv-list">' + pts.map(function (p, i) { return '<li class="wv-li wv-in" data-k="' + i + '">' + (steps ? '<span class="wv-num">' + (i + 1) + '</span>' : '<span class="wv-dot"></span>') + '<span>' + esc(p) + '</span></li>'; }).join('') + '</ul>';
  }

  function Player(el, data) {
    var self = this, L = data.lesson || {}, scenes = (L.scenes || []).filter(Boolean);
    var style = L.style === 'motion' ? 'motion' : 'scout';
    this.el = el; this.dead = false;
    var st = { i: Math.min(Math.max(0, data.start || 0), Math.max(0, scenes.length - 1)), s: 0, playing: false, ended: false, sound: L.voiceover !== false, cc: true, token: 0 };
    el.innerHTML = '';
    var root = document.createElement('div');
    root.className = 'wv wv-s-' + style + (style === 'scout' ? ' wv-scout-on' : '') + ' wv-capon';
    root.innerHTML = '<div class="wv-stage" role="region" aria-label="' + esc(L.title || 'Video lesson') + '">' +
      (style === 'motion' ? '<div class="wv-bg"><i style="width:30cqw;height:30cqw;left:-8cqw;top:-10cqw"></i><i style="width:18cqw;height:18cqw;right:-4cqw;bottom:-6cqw;animation-duration:18s;background:#262626"></i><i style="width:8cqw;height:8cqw;right:18cqw;top:8cqw;animation-duration:11s"></i></div>' : '') +
      '<div class="wv-scene"></div><div class="wv-scout"><div class="wv-bubble" aria-live="polite"></div>' + SCOUT + '</div><div class="wv-cap" aria-live="polite"><span></span></div>' +
      '<button type="button" class="wv-over"><b>' + ICON.big + '</b><span>Play video</span></button></div>' +
      '<div class="wv-ctrl"><button type="button" class="wv-btn" data-a="prev" aria-label="Previous scene">' + ICON.prev + '</button><button type="button" class="wv-btn" data-a="play" aria-label="Play">' + ICON.play + '</button><button type="button" class="wv-btn" data-a="next" aria-label="Next scene">' + ICON.next + '</button>' +
      '<div class="wv-prog"></div><span class="wv-count"></span>' +
      '<button type="button" class="wv-btn" data-a="sound" aria-pressed="' + st.sound + '" aria-label="Voiceover">' + ICON.sound + '</button><button type="button" class="wv-btn" data-a="cc" aria-pressed="true" aria-label="Captions">CC</button><button type="button" class="wv-btn" data-a="full" aria-label="Full screen" title="Full screen">' + ICON.full + '</button></div>';
    el.appendChild(root);
    var q = function (s) { return root.querySelector(s); };
    var stage = q('.wv-stage'), sceneEl = q('.wv-scene'), bubble = q('.wv-bubble'), cap = q('.wv-cap'), capT = q('.wv-cap span'), over = q('.wv-over'), scout = q('.wv-scout'), prog = q('.wv-prog'), count = q('.wv-count'), playBtn = q('[data-a="play"]');
    var natural = function () { return L.voiceEngine === 'google' && !!L.gVoice && !ttsDown && location.protocol !== 'file:'; };
    var audio = null, actx = null, raf = 0;
    var timers = [];
    var clearT = function () { timers.forEach(clearTimeout); timers = []; };
    var later = function (fn, ms) { var t = setTimeout(function () { if (!self.dead) fn(); }, ms); timers.push(t); return t; };
    var stopSpeech = function () { if (hasSpeech()) try { window.speechSynthesis.cancel(); } catch (e) {} if (audio) { try { audio.pause(); } catch (e) {} audio = null; } cancelAnimationFrame(raf); scout.classList.remove('wv-flap'); };

    function caption(text) {
      bubble.textContent = text || ''; bubble.classList.toggle('wv-has', !!text && st.cc);
      capT.textContent = text || ''; cap.classList.toggle('wv-has', !!text);
      root.classList.toggle('wv-capon', st.cc);
    }
    function renderProg() {
      prog.innerHTML = scenes.map(function (_, k) { return '<button type="button" class="wv-seg' + (k < st.i ? ' wv-done' : k === st.i ? ' wv-cur' : '') + '" data-seg="' + k + '" aria-label="Go to scene ' + (k + 1) + '"></button>'; }).join('');
      count.textContent = scenes.length ? (st.i + 1) + ' / ' + scenes.length : '0 / 0';
      playBtn.innerHTML = st.playing ? ICON.pause : st.ended ? ICON.replay : ICON.play;
      playBtn.setAttribute('aria-label', st.playing ? 'Pause' : st.ended ? 'Replay' : 'Play');
    }
    function reveal(k) { sceneEl.querySelectorAll('.wv-in[data-k="' + k + '"]').forEach(function (n) { n.classList.add('wv-show'); }); }
    function revealAll() { sceneEl.querySelectorAll('.wv-in').forEach(function (n) { n.classList.add('wv-show'); }); }
    function typeHeading() {
      var h = sceneEl.querySelector('.wv-h'); if (!h) return; var full = h.textContent; h.textContent = ''; h.classList.add('wv-show', 'wv-type-caret');
      var n = 0, step = Math.max(18, Math.min(55, 900 / Math.max(1, full.length)));
      (function tick() { if (self.dead) return; n++; h.textContent = full.slice(0, n); if (n < full.length) later(tick, step); else later(function () { h.classList.remove('wv-type-caret'); }, 600); })();
    }
    function showScene(fresh) {
      var sc = scenes[st.i] || {};
      var anim = style === 'motion' ? (sc.anim || 'rise') : 'fade';
      sceneEl.className = 'wv-scene wv-' + (sc.layout || 'bullets') + ' wv-a-' + (anim === 'type' ? 'fade' : anim);
      sceneEl.innerHTML = scenes.length ? sceneHtml(sc, st.i) : '<p class="wv-sub">This video has no scenes yet.</p>';
      if (fresh) { scout.classList.add('wv-tilt'); later(function () { scout.classList.remove('wv-tilt'); }, 700); }
      requestAnimationFrame(function () {
        if (anim === 'type') typeHeading(); else reveal('h');
        if (!st.playing) { revealAll(); }
      });
      renderProg();
    }
    function pointsCount() { return sceneEl.querySelectorAll('.wv-in[data-k]:not([data-k="h"])').length; }
    function revealFor(si, total) {
      var P = pointsCount(); if (!P) return;
      var upto = total <= 1 ? P : Math.floor(((si + 1) / total) * P + 0.0001);
      if (si === 0) upto = Math.max(1, upto);
      for (var k = 0; k < Math.max(upto, si === total - 1 ? P : 0); k++) reveal(k);
      if (upto >= P) for (var k2 = 0; k2 < P; k2++) reveal(k2);
    }
    function speak(text, done) {
      var token = st.token;
      var t0 = Date.now(), minMs = Math.max(1200, text.split(/\s+/).length * 260), finished = false;
      var fin = function () {
        if (self.dead || token !== st.token || finished) return; finished = true; scout.classList.remove('wv-flap');
        var left = minMs - (Date.now() - t0); if (left > 0) later(function () { if (token === st.token) done(); }, left); else done();
      };
      if (!st.sound || (!hasSpeech() && !natural())) {
        var words = text.split(/\s+/).length, dur = Math.max(1800, words * 380);
        var flap = function () { if (self.dead || token !== st.token || !st.playing) return; scout.classList.toggle('wv-flap'); later(flap, 140); };
        if (st.sound && style === 'scout') flap();
        later(fin, dur); return;
      }
      if (natural()) {
        var rate = Number(L.rate) || 1;
        return tts(text, L.gVoice, rate).then(function (url) {
          if (self.dead || token !== st.token) return;
          var a = new Audio(url); audio = a;
          a.onended = function () { cancelAnimationFrame(raf); fin(); };
          a.onerror = function () { cancelAnimationFrame(raf); browserSpeak(text, token, fin); };
          if (style === 'scout') {
            try {
              actx = actx || new (window.AudioContext || window.webkitAudioContext)();
              if (actx.state === 'suspended') actx.resume();
              var src = actx.createMediaElementSource(a), an = actx.createAnalyser(); an.fftSize = 512;
              src.connect(an); an.connect(actx.destination);
              var buf = new Uint8Array(an.fftSize);
              var tick = function () { if (self.dead || token !== st.token || audio !== a) return; an.getByteTimeDomainData(buf); var sum = 0; for (var i = 0; i < buf.length; i++) { var x = (buf[i] - 128) / 128; sum += x * x; } scout.classList.toggle('wv-flap', Math.sqrt(sum / buf.length) > 0.045); raf = requestAnimationFrame(tick); };
              tick();
            } catch (e) {}
          }
          a.play().catch(function () { browserSpeak(text, token, fin); });
        }, function () { if (!self.dead && token === st.token) browserSpeak(text, token, fin); });
      }
      browserSpeak(text, token, fin);
    }
    function browserSpeak(text, token, fin) {
      if (!hasSpeech()) { later(fin, Math.max(1800, text.split(/\s+/).length * 380)); return; }
      var u = new SpeechSynthesisUtterance(text), v = pickVoice(L.voice);
      if (v) u.voice = v; u.rate = Number(L.rate) || 1; u.pitch = style === 'scout' ? 1.1 : 1;
      var boundary = false;
      u.onstart = function () { if (token !== st.token) return; var f = function () { if (self.dead || token !== st.token || boundary) return; scout.classList.toggle('wv-flap'); later(f, 150); }; f(); };
      u.onboundary = function (e) { if (token !== st.token || e.name === 'sentence') return; boundary = true; scout.classList.add('wv-flap'); later(function () { scout.classList.remove('wv-flap'); }, 120); };
      u.onend = fin; u.onerror = function (e) { if (e && (e.error === 'interrupted' || e.error === 'canceled')) return; fin(); };
      // Some browsers never fire onend; fall back after a generous estimate.
      var guard = later(function () { if (token === st.token && st.playing && !window.speechSynthesis.speaking) fin(); }, Math.max(4000, text.length * 120));
      window.speechSynthesis.speak(u);
    }
    function runScene() {
      var sc = scenes[st.i] || {}, ss = sentences(sc.narration);
      if (!ss.length) ss = [String(sc.heading || '').trim() || ' '];
      var go = function (k) {
        if (self.dead || !st.playing) return;
        if (k >= ss.length) {
          revealAll(); caption('');
          return later(function () { if (!st.playing) return; if (st.i < scenes.length - 1) { st.i++; st.s = 0; st.token++; showScene(true); runScene(); } else { st.playing = false; st.ended = true; caption(''); over.style.display = 'flex'; over.querySelector('span').textContent = 'Watch again'; renderProg(); } }, 700);
        }
        st.s = k; caption(ss[k].trim()); revealFor(k, ss.length);
        if (natural() && st.sound) { var nx = ss[k + 1] || (scenes[st.i + 1] && sentences(scenes[st.i + 1].narration)[0]); if (nx) tts(nx, L.gVoice, Number(L.rate) || 1).catch(function () {}); }
        speak(ss[k], function () { go(k + 1); });
      };
      later(function () { go(st.s || 0); }, 450);
    }
    function play() {
      if (!scenes.length) return;
      if (st.ended) { st.i = 0; st.s = 0; st.ended = false; }
      st.playing = true; st.token++; over.style.display = 'none'; clearT(); stopSpeech(); showScene(true); runScene(); renderProg();
    }
    function pause() { st.playing = false; st.token++; clearT(); stopSpeech(); revealAll(); renderProg(); }
    function jump(i) { var was = st.playing; pause(); st.i = Math.max(0, Math.min(scenes.length - 1, i)); st.s = 0; st.ended = false; showScene(true); caption(''); if (was) play(); }
    over.addEventListener('click', play);
    root.querySelector('.wv-ctrl').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var a = b.getAttribute('data-a'), seg = b.getAttribute('data-seg');
      if (seg != null) return jump(+seg);
      if (a === 'play') return st.playing ? pause() : play();
      if (a === 'prev') return jump(st.i - 1);
      if (a === 'next') return jump(st.i + 1);
      if (a === 'sound') { st.sound = !st.sound; b.setAttribute('aria-pressed', String(st.sound)); if (st.playing) { pause(); play(); } return; }
      if (a === 'cc') { st.cc = !st.cc; b.setAttribute('aria-pressed', String(st.cc)); caption(capT.textContent); }
      if (a === 'full') toggleFull();
    });
    // Full screen: the real browser full screen where it's supported, otherwise fill the window (iPhone).
    var fsEl = function () { return document.fullscreenElement || document.webkitFullscreenElement; };
    var isFull = function () { return fsEl() === root || root.classList.contains('wv-full'); };
    function syncFull() { var b = root.querySelector('[data-a="full"]'); if (!b) return; var f = isFull(); b.innerHTML = f ? ICON.exitfull : ICON.full; b.setAttribute('aria-label', f ? 'Exit full screen' : 'Full screen'); b.title = f ? 'Exit full screen' : 'Full screen'; }
    function toggleFull() {
      if (isFull()) { if (fsEl() === root) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { root.classList.remove('wv-full'); document.body.style.overflow = ''; } }
      else { var req = root.requestFullscreen || root.webkitRequestFullscreen; if (req) { var pr = req.call(root); if (pr && pr.catch) pr.catch(function () { root.classList.add('wv-full'); document.body.style.overflow = 'hidden'; syncFull(); }); } else { root.classList.add('wv-full'); document.body.style.overflow = 'hidden'; } }
      setTimeout(syncFull, 60);
    }
    var onFs = function () { syncFull(); };
    document.addEventListener('fullscreenchange', onFs); document.addEventListener('webkitfullscreenchange', onFs);
    var onKey = function (e) { if (e.key === 'Escape' && root.classList.contains('wv-full')) toggleFull(); };
    document.addEventListener('keydown', onKey);
    showScene(false); caption('');
    if (!scenes.length) over.style.display = 'none';
    this.destroy = function () { self.dead = true; st.token++; clearT(); stopSpeech(); document.removeEventListener('fullscreenchange', onFs); document.removeEventListener('webkitfullscreenchange', onFs); document.removeEventListener('keydown', onKey); if (root.classList.contains('wv-full')) document.body.style.overflow = ''; };
  }

  var players = [];
  function scan() {
    players = players.filter(function (p) { if (!document.contains(p.el) || p.el.getAttribute('data-wsi-video') !== p.key) { p.player.destroy(); if (document.contains(p.el)) p.el.__wv = null; return false; } return true; });
    document.querySelectorAll('[data-wsi-video]').forEach(function (el) {
      var key = el.getAttribute('data-wsi-video'); if (!key || key.indexOf('{{') >= 0 || el.__wv === key) return;
      var data = window.WSIVideoData[key]; if (!data) return;
      injectCss(); el.__wv = key;
      players.push({ el: el, key: key, player: new Player(el, data) });
    });
  }
  var pending = false;
  var schedule = function () { if (pending) return; pending = true; requestAnimationFrame(function () { pending = false; scan(); }); };
  function start() {
    scan();
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-wsi-video'] });
    if (hasSpeech()) window.speechSynthesis.onvoiceschanged = function () { window.dispatchEvent(new Event('wsi-voices')); };
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);

  window.WSIVideo = {
    scan: scan,
    hasSpeech: hasSpeech,
    naturalVoices: function () { return GVOICES.female.map(function (n) { return { value: 'g:' + n, label: n + ' (female, natural)' }; }).concat(GVOICES.male.map(function (n) { return { value: 'g:' + n, label: n + ' (male, natural)' }; })).sort(function (a, b) { return a.label.localeCompare(b.label); }); },
    tts: tts, naturalProblem: function () { return ttsDown; },
    voiceList: function () { return voices().filter(function (v) { return /^en/i.test(v.lang); }).map(function (v) { return { value: v.name, label: v.name.replace(/^Microsoft |^Google /, '') + ' (' + v.lang + ')' }; }); },
    sample: function () {
      return { type: 'video', title: 'Video lesson', mins: 3, style: 'scout', voiceover: true, voice: '', voiceEngine: 'google', gVoice: 'Puck', rate: 1, scenes: [
        { layout: 'title', heading: 'Welcome!', points: ['A quick walkthrough from Scout'], narration: "Hi, I'm Scout! Let's fetch the important parts of this training together.", anim: 'rise' },
        { layout: 'bullets', heading: 'What you will learn', points: ['The first thing to know', 'The second thing to know', 'Where to get help'], narration: 'Here is what we will cover. First, the first thing to know. Then the second. And finally, where to get help.', anim: 'slide' },
        { layout: 'callout', heading: 'Remember', points: ['Key takeaway', 'One short line that explains it'], narration: 'If you remember one thing, make it this.', anim: 'pop' },
      ] };
    },
  };
})();
