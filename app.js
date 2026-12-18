/* Midterm Prep — app logic. One page, no build step.
   Written answers are marked live by AI through the class server (the
   Fine Tuning backend, action 'aiMark'); the page never holds an API key.
   If the server can't answer, a rule check marks the answer instead. */
(function () {
  'use strict';
  var API = window.MP_API_URL || '';
  var MOCKS = window.MP_MOCKS, TYPES = window.MP_TYPES;
  var KEY = 'midtermprep.v1';
  var app = document.getElementById('app');
  var store = load();
  var V = { mock: null, idx: 0 };

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function para(s) { return esc(s).split('\n').map(function (l) { return l ? '<p>' + l + '</p>' : ''; }).join(''); }
  function flat(m) { var out = []; m.sections.forEach(function (s) { s.items.forEach(function (it) { out.push({ sec: s, item: it }); }); }); return out; }
  function rec(m) { return (store[m.id] = store[m.id] || {}); }
  function total(m) { return flat(m).reduce(function (a, x) { return a + x.item.pts; }, 0); }
  function got(m) { var r = rec(m); return flat(m).reduce(function (a, x) { var e = r[x.item.id]; return a + (e ? e.score : 0); }, 0); }
  function done(m) { var r = rec(m); return flat(m).filter(function (x) { return r[x.item.id]; }).length; }
  function norm(s) { return String(s || '').toLowerCase().replace(/[\u2018\u2019\u02bc`]/g, "'").replace(/\s+/g, ' ').trim(); }

  /* ----------------------------------------------------------- AI marking */
  var ai = { off: false, fails: 0 };
  function askAI(payload) {
    if (!API || ai.off) return Promise.resolve(null);
    function once() {
      var ctl = window.AbortController ? new AbortController() : null;
      var t = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
      return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'aiMark', payload: payload }), signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.json(); })
        .then(function (j) { clearTimeout(t); return (j && j.ok && typeof j.correct === 'boolean') ? j : { ok: false, error: (j && j.error) || 'bad' }; })
        .catch(function () { clearTimeout(t); return { ok: false, error: 'network' }; });
    }
    return once().then(function (j) {
      if (j.ok) { ai.fails = 0; return j; }
      if (/no-key|Unknown action|limit|empty/i.test(j.error)) { ai.off = true; return null; }
      return once().then(function (k) {
        if (k.ok) { ai.fails = 0; return k; }
        if (++ai.fails >= 3) ai.off = true;
        return null;
      });
    });
  }
  var CONTEXT = 'MIDTERM PREP (Gateway to the World B2, Units 5 AND 6). This item may test modals (Unit 5), conditionals / wish / unless / in case (Unit 6), money vocabulary and idioms (Unit 5) or health vocabulary and idioms (Unit 6). Mark the grammar point or idiom named in the teacher\u2019s note. ';
  function markFix(item, answer) {
    return askAI({ kind: 'correct the error', id: item.id,
      instructions: CONTEXT + item.q + ' The student must fix the error and write the complete sentence; only the error should change.',
      sentence: item.sentence, evidence: item.stem, model: item.model, notes: item.notes, student: answer.slice(0, 400)
    }).then(function (r) {
      if (r) return { ok: r.correct, by: 'ai', feedback: r.feedback, corrected: r.corrected, polish: r.polish };
      var a = norm(answer);
      var ok = item.ok.some(function (re) { return re.test(a); }) && !item.bad.some(function (re) { return re.test(a); });
      return { ok: ok, by: 'rules', feedback: ok ? 'The error is fixed.' : item.tip, corrected: '', polish: '' };
    });
  }
  function markPart(item, part, answer) {
    return askAI({ kind: 'write one sentence', id: item.id,
      instructions: CONTEXT + part.label + ' One sentence only. It must use the facts in the situation.',
      evidence: item.stem, model: part.model, notes: part.notes, student: answer.slice(0, 400)
    }).then(function (r) {
      if (r) return { ok: r.correct, by: 'ai', feedback: r.feedback, corrected: r.corrected, polish: r.polish };
      var a = norm(answer), ok;
      if (part.ok) ok = part.ok.every(function (re) { return re.test(a); });
      else if (/shouldn'?t have/.test(part.label)) ok = /should ?n[o']?t have \w+(ed|t|n|e)\b/.test(a);
      else if (/third/.test(part.label)) ok = /if .*had \w+.*(would|might|could)( not)? have \w+/.test(a);
      else ok = /if .*(will|can|'ll) \w+/.test(a) && !/if [^,]* will/.test(a.split(',')[0] || '');
      return { ok: ok, by: 'rules', feedback: ok ? 'The grammar pattern looks right. Check your vocabulary item or idiom too.' : 'Check the pattern: ' + part.label.replace(/^\d\.\s*/, ''), corrected: '', polish: '' };
    });
  }

  /* ---------------------------------------------------------------- home */
  function home() {
    V.mock = null;
    var h = '<header class="top"><div class="brand">Midterm Prep</div><div class="sub">Gateway B2 \u00b7 Units 5 &amp; 6 \u00b7 for Mikii</div></header>';
    h += '<section class="hero"><h1>Get ready for the midterm</h1><p>Two practice tests built like your teacher\u2019s mock test (four sections, the same five question types), plus an Idioms Workout on the money and health idioms of both units and a Modal Verbs Workout on the Unit 5 grammar (rules, advice and guesses from evidence), and a Conditionals Workout on the Unit 6 grammar. ' +
      'Written answers are checked live by AI, with feedback after every answer.</p></section>';
    h += '<div class="cards">';
    MOCKS.forEach(function (m, i) {
      var d = done(m), n = flat(m).length, g = got(m), t = total(m);
      h += '<div class="card"><div class="num">' + (i + 1) + '</div><div class="cbody"><h3>' + esc(m.name) + '</h3><p>' + esc(m.blurb) + '</p>' +
        '<p class="state">' + (d === 0 ? 'Not started' : d < n ? d + ' of ' + n + ' answered \u00b7 ' + g + ' / ' + t + ' points' : 'Finished \u00b7 ' + g + ' / ' + t + ' points') + '</p>' +
        '<div class="bar"><span style="width:' + Math.round(d / n * 100) + '%"></span></div>' +
        '<div class="acts"><button class="btn primary" data-open="' + m.id + '">' + (d === 0 ? 'Start' : d < n ? 'Continue' : 'See results') + '</button>' +
        (d ? ' <button class="btn" data-reset="' + m.id + '">Start again</button>' : '') + '</div></div></div>';
    });
    h += '<div class="card guide"><div class="num">?</div><div class="cbody"><h3>Strategy guide</h3><p>A decision tree for each of the five question types. Read it before you start.</p>' +
      '<div class="acts"><button class="btn primary" id="guide">Open the guide</button></div></div></div></div>';
    h += '<div class="cards"><div class="card guide"><div class="num">\u2605</div><div class="cbody"><h3>Idiom bank</h3><p>All 19 money and health idioms from Units 5 and 6: meaning, an example and the small word to watch. Read it before the Idioms Workout.</p>' +
      '<div class="acts"><button class="btn primary" id="bank">Open the idiom bank</button></div></div></div></div>';
    app.innerHTML = h;
    document.getElementById('bank').onclick = bank;
    app.querySelectorAll('[data-open]').forEach(function (b) { b.onclick = function () { open(b.dataset.open); }; });
    app.querySelectorAll('[data-reset]').forEach(function (b) { b.onclick = function () { store[b.dataset.reset] = {}; save(); home(); }; });
    document.getElementById('guide').onclick = guide;
    scrollTo(0, 0);
  }

  function treeHtml(t) {
    return '<ol class="tree">' + t.tree.map(function (s) { return '<li><b>' + esc(s[0]) + '</b><span>' + esc(s[1]) + '</span></li>'; }).join('') + '</ol>';
  }
  function guide() {
    var h = '<header class="top"><button class="btn ghost" id="back">\u2190 Home</button><div class="brand">Strategy guide</div></header>';
    h += '<section class="hero small"><h1>Five question types, five decision trees</h1><p>Follow the steps in order. Each step cuts the options down.</p></section>';
    Object.keys(TYPES).forEach(function (k) { h += '<div class="panel"><h3>' + esc(TYPES[k].name) + '</h3>' + treeHtml(TYPES[k]) + '</div>'; });
    app.innerHTML = h;
    document.getElementById('back').onclick = home;
    scrollTo(0, 0);
  }

  function bank() {
    var h = '<header class="top"><button class="btn ghost" id="back">\u2190 Home</button><div class="brand">Idiom bank</div></header>';
    h += '<section class="hero small"><h1>Units 5 &amp; 6 idioms</h1><p>Healthy is UP, ill is DOWN: back on your feet, up and about, on top of the world \u2194 come down with, under the weather. Learn each idiom as one fixed block, small words included.</p></section>';
    (window.MP_IDIOMS || []).forEach(function (g) {
      h += '<div class="panel"><h3>' + esc(g.name) + '</h3><ol class="tree">' + g.rows.map(function (r) {
        return '<li><b>' + esc(r[0]) + ' <span style="font-weight:600">= ' + esc(r[1]) + '</span></b><span>\u201c' + esc(r[2]) + '\u201d<br><i>Watch:</i> ' + esc(r[3]) + '</span></li>';
      }).join('') + '</ol></div>';
    });
    h += '<div class="acts center"><button class="btn primary" id="goidi">Start the Idioms Workout</button></div>';
    app.innerHTML = h;
    document.getElementById('back').onclick = home;
    document.getElementById('goidi').onclick = function () { open('idi'); };
    scrollTo(0, 0);
  }

  /* -------------------------------------------------------------- runner */
  function open(id) {
    V.mock = MOCKS.filter(function (m) { return m.id === id; })[0];
    var list = flat(V.mock), r = rec(V.mock);
    V.idx = 0;
    for (var i = 0; i < list.length; i++) { if (!r[list[i].item.id]) { V.idx = i; break; } if (i === list.length - 1) { return results(); } }
    item();
  }

  function item() {
    var list = flat(V.mock), x = list[V.idx], it = x.item, sec = x.sec, r = rec(V.mock)[it.id];
    var h = '<header class="top"><button class="btn ghost" id="back">\u2190 Home</button><div class="brand">' + esc(V.mock.name) + '</div>' +
      '<div class="score">' + got(V.mock) + ' / ' + total(V.mock) + ' pts</div></header>';
    h += '<div class="progress"><span style="width:' + Math.round(V.idx / list.length * 100) + '%"></span></div>';
    h += '<div class="sechead"><span>Section ' + sec.id.toUpperCase() + '</span> ' + esc(sec.name) + '</div>';
    h += '<article class="q" id="q"><div class="qtop"><h2>' + esc(TYPES[it.type].name) + '</h2><span class="pts">' + it.pts + ' point' + (it.pts > 1 ? 's' : '') + '</span></div>';
    h += '<div class="stem">' + para(it.stem) + '</div>';
    if (it.sentence) h += '<blockquote>\u201c' + esc(it.sentence) + '\u201d</blockquote>';
    h += '<p class="ask">' + esc(it.q) + '</p>';
    h += '<button class="link" id="strat">Show the strategy \u25be</button><div class="stratbox hidden" id="stratbox">' + treeHtml(TYPES[it.type]) + '</div>';
    if (it.kind === 'mcq' || it.kind === 'multi') {
      h += '<div class="opts">' + it.options.map(function (o, i) {
        return '<label class="opt"><input type="' + (it.kind === 'multi' ? 'checkbox' : 'radio') + '" name="o" value="' + i + '"><span>' + esc(o) + '</span></label>';
      }).join('') + '</div>';
    } else if (it.kind === 'fix') {
      h += '<textarea id="ans" rows="3" placeholder="Rewrite the complete sentence here"></textarea>';
    } else {
      h += it.parts.map(function (p, i) { return '<div class="part"><p class="plabel">' + esc(p.label) + '</p><textarea id="ans' + i + '" rows="2" placeholder="Sentence ' + (i + 1) + '"></textarea><div class="fb hidden" id="fb' + i + '"></div></div>'; }).join('');
    }
    h += '<div class="fb hidden" id="fb"></div>';
    h += '<div class="acts"><button class="btn primary" id="check">Check my answer</button>' +
      '<button class="btn hidden" id="again">Try again</button><button class="btn hidden" id="model">Show a model answer</button>' +
      '<button class="btn primary hidden" id="next">' + (V.idx === list.length - 1 ? 'See my results' : 'Next question \u2192') + '</button></div>';
    h += '</article>';
    app.innerHTML = h;
    document.getElementById('back').onclick = home;
    document.getElementById('strat').onclick = function () { document.getElementById('stratbox').classList.toggle('hidden'); };
    document.getElementById('next').onclick = function () { if (V.idx < list.length - 1) { V.idx++; item(); } else results(); };
    document.getElementById('check').onclick = function () { check(it); };
    document.getElementById('again').onclick = function () { retry(it); };
    document.getElementById('model').onclick = function () { showModel(it); };
    if (it.kind === 'multi') app.querySelectorAll('input[type=checkbox]').forEach(function (c) {
      c.onchange = function () { var on = app.querySelectorAll('input:checked'); if (on.length > 2) c.checked = false; };
    });
    if (r) replay(it, r);
    scrollTo(0, 0);
  }

  function show(id, html, cls) { var e = document.getElementById(id); e.className = 'fb ' + cls; e.innerHTML = html; }
  function hide(id) { document.getElementById(id).classList.add('hidden'); }
  function unhide(id) { document.getElementById(id).classList.remove('hidden'); }
  function badge(by) { return '<span class="badge ' + by + '">' + (by === 'ai' ? '\u2728 Checked by AI' : 'Checked by the rule checker (AI offline)') + '</span>'; }

  function record(it, score, extra) {
    var r = rec(V.mock);
    if (!r[it.id]) { r[it.id] = Object.assign({ score: score, at: Date.now() }, extra || {}); save(); }
    document.querySelector('.score').textContent = got(V.mock) + ' / ' + total(V.mock) + ' pts';
  }

  function check(it) {
    if (it.kind === 'mcq') {
      var c = app.querySelector('input:checked'); if (!c) return show('fb', 'Choose an answer first.', 'warn');
      var i = +c.value; markOpts(it, [i]);
      var ok = i === it.answer;
      show('fb', (ok ? '<b>\u2714 Correct.</b> ' + esc(it.why) : '<b>\u2718 Not this one.</b> ' + esc(it.wrong[i] || '') + '<br><b>The answer:</b> ' + esc(it.options[it.answer]).replace(/[.]$/, '') + '. ' + esc(it.why)), ok ? 'good' : 'bad');
      record(it, ok ? it.pts : 0, { pick: [i] }); lock();
    } else if (it.kind === 'multi') {
      var cs = [].map.call(app.querySelectorAll('input:checked'), function (e) { return +e.value; });
      if (cs.length !== 2) return show('fb', 'Choose TWO answers.', 'warn');
      markOpts(it, cs);
      var hit = cs.filter(function (v) { return it.answers.indexOf(v) > -1; }).length;
      var msg = cs.filter(function (v) { return it.answers.indexOf(v) < 0; }).map(function (v) { return '\u2022 ' + esc(it.wrong[v] || ''); }).join('<br>');
      show('fb', '<b>' + (hit === 2 ? '\u2714 Both correct.' : hit === 1 ? 'One of two correct.' : '\u2718 Neither is right.') + '</b> ' + (msg ? '<br>' + msg + '<br>' : '') + esc(it.why), hit === 2 ? 'good' : hit ? 'part' : 'bad');
      record(it, hit * it.pts / 2, { pick: cs }); lock();
    } else if (it.kind === 'fix') {
      var a = document.getElementById('ans').value.trim(); if (a.length < 5) return show('fb', 'Write the complete sentence first.', 'warn');
      busy(true); show('fb', '<span class="spin"></span> Checking your answer with AI\u2026', 'wait');
      markFix(it, a).then(function (res) {
        busy(false);
        var html = badge(res.by) + '<b>' + (res.ok ? '\u2714 Correct.' : '\u2718 Not yet.') + '</b> ' + esc(res.feedback);
        if (res.polish) html += '<br><i>Polish:</i> ' + esc(res.polish);
        show('fb', html, res.ok ? 'good' : 'bad');
        var first = !rec(V.mock)[it.id];
        record(it, res.ok ? it.pts : 0, { answer: a, ok: res.ok });
        if (!first && res.ok) document.getElementById('fb').insertAdjacentHTML('beforeend', '<br><small>Well fixed! Your first try counts for the score.</small>');
        document.getElementById('ans').disabled = true;
        hide('check'); unhide('next'); unhide('model'); if (!res.ok) unhide('again');
      });
    } else {
      var answers = it.parts.map(function (p, i) { return document.getElementById('ans' + i).value.trim(); });
      if (answers.some(function (s) { return s.length < 8; })) return show('fb', 'Write all three sentences first.', 'warn');
      busy(true); show('fb', '<span class="spin"></span> Checking your three sentences with AI\u2026', 'wait');
      Promise.all(it.parts.map(function (p, i) { return markPart(it, p, answers[i]); })).then(function (rs) {
        busy(false);
        var n = 0;
        rs.forEach(function (res, i) {
          if (res.ok) n++;
          var html = badge(res.by) + '<b>' + (res.ok ? '\u2714 Sentence ' + (i + 1) + ' works.' : '\u2718 Sentence ' + (i + 1) + ' needs work.') + '</b> ' + esc(res.feedback);
          if (res.polish) html += '<br><i>Polish:</i> ' + esc(res.polish);
          show('fb' + i, html, res.ok ? 'good' : 'bad');
          document.getElementById('ans' + i).disabled = true;
        });
        show('fb', '<b>' + n + ' of 3 sentences correct.</b>', n === 3 ? 'good' : n ? 'part' : 'bad');
        record(it, n, { answers: answers, oks: rs.map(function (x) { return x.ok; }) });
        hide('check'); unhide('next'); unhide('model'); if (n < 3) unhide('again');
      });
    }
  }
  function busy(on) { var b = document.getElementById('check'); b.disabled = on; b.textContent = on ? 'Checking\u2026' : 'Check my answer'; }
  function lock() { app.querySelectorAll('.opts input').forEach(function (e) { e.disabled = true; }); hide('check'); unhide('next'); }
  function markOpts(it, picks) {
    var keys = it.kind === 'multi' ? it.answers : [it.answer];
    app.querySelectorAll('.opt').forEach(function (l, i) {
      if (keys.indexOf(i) > -1) l.classList.add('key'); else if (picks.indexOf(i) > -1) l.classList.add('miss');
    });
  }
  function retry(it) {
    hide('again'); hide('next'); unhide('check');
    if (it.kind === 'fix') { var a = document.getElementById('ans'); a.disabled = false; a.focus(); }
    else it.parts.forEach(function (p, i) { var e = document.getElementById('ans' + i), r = rec(V.mock)[it.id]; if (!(r.oks && r.oks[i])) { e.disabled = false; } });
    show('fb', 'Fix it using the feedback, then check again. Your first try already counts; this one is for practice.', 'wait');
  }
  function showModel(it) {
    var m = it.kind === 'fix' ? '<b>Model answer:</b> ' + esc(it.model) : it.parts.map(function (p, i) { return '<b>Model ' + (i + 1) + ':</b> ' + esc(p.model); }).join('<br>');
    document.getElementById('fb').insertAdjacentHTML('beforeend', '<div class="model">' + m + '<br><small>Other correct answers are possible.</small></div>');
    hide('model');
  }
  function replay(it, r) {
    if (it.kind === 'mcq' || it.kind === 'multi') {
      app.querySelectorAll('.opts input').forEach(function (e) { if (r.pick.indexOf(+e.value) > -1) e.checked = true; });
      markOpts(it, r.pick);
      var ok = r.score === it.pts;
      show('fb', (ok ? '<b>\u2714 Correct.</b> ' : '<b>You scored ' + r.score + ' / ' + it.pts + '.</b> ') + esc(it.why), ok ? 'good' : 'bad');
      lock();
    } else {
      if (it.kind === 'fix') { var a = document.getElementById('ans'); a.value = r.answer; a.disabled = true; }
      else it.parts.forEach(function (p, i) { var e = document.getElementById('ans' + i); e.value = r.answers[i]; e.disabled = true; });
      show('fb', '<b>Already answered: ' + r.score + ' / ' + it.pts + '.</b>', r.score === it.pts ? 'good' : 'bad');
      hide('check'); unhide('next'); unhide('model');
    }
  }

  /* ------------------------------------------------------------- results */
  function results() {
    var m = V.mock, r = rec(m), g = got(m), t = total(m), pc = Math.round(g / t * 100);
    var h = '<header class="top"><button class="btn ghost" id="back">\u2190 Home</button><div class="brand">' + esc(m.name) + ': results</div></header>';
    h += '<section class="hero small"><h1>' + g + ' / ' + t + ' points (' + pc + '%)</h1><p>' + (pc >= 85 ? 'Excellent. You are ready.' : pc >= 65 ? 'Good work. Revise the sections below.' : 'Keep going. Read the strategy guide and try again.') + '</p></section>';
    m.sections.forEach(function (s) {
      var sg = 0, st = 0, miss = [];
      s.items.forEach(function (it) { st += it.pts; var e = r[it.id]; sg += e ? e.score : 0; if (!e || e.score < it.pts) miss.push(TYPES[it.type].name); });
      h += '<div class="panel"><h3>Section ' + s.id.toUpperCase() + ': ' + esc(s.name) + ' <span class="pts">' + sg + ' / ' + st + '</span></h3>' +
        (miss.length ? '<p>Revise: ' + esc(miss.filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', ')) + '.</p>' : '<p>Full marks!</p>') + '</div>';
    });
    h += '<div class="acts center"><button class="btn primary" id="guide2">Open the strategy guide</button> <button class="btn" id="again2">Start this mock again</button></div>';
    app.innerHTML = h;
    document.getElementById('back').onclick = home;
    document.getElementById('guide2').onclick = guide;
    document.getElementById('again2').onclick = function () { store[m.id] = {}; save(); open(m.id); };
    scrollTo(0, 0);
  }

  window.MP = { home: home, open: open, guide: guide, bank: bank };
  home();
})();
