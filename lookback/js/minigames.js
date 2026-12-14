// 미니게임 화면. JH.MG.run(data, root, done) : done(score 0~1, mode, extra)
(function () {
'use strict';
const JH = globalThis.JH = globalThis.JH || {};
const MG = JH.MG = {};
let T = [];
MG.clear = function () { T.forEach((t) => { clearTimeout(t); clearInterval(t); }); T = []; if (MG.raf) cancelAnimationFrame(MG.raf); MG.raf = 0; };
const later = (fn, ms) => { const t = setTimeout(fn, ms); T.push(t); return t; };
const fast = () => /[?&]fast=1/.test(location.search);
const sp = (ms) => (fast() ? Math.min(ms, 120) : ms);
const sh = (a) => a.slice().sort(() => Math.random() - 0.5);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function timer(root, sec, onEnd) {
  const bar = root.querySelector('.timer i'); if (!bar) return;
  bar.style.transition = 'none'; bar.style.width = '100%'; void bar.offsetWidth;
  bar.style.transition = 'width ' + sec + 's linear'; bar.style.width = '0%';
  return later(onEnd, sec * 1000);
}
const cchip = (list) => list.map((c) => '<span class="cx">' + c + '</span>').join('');

// ----- 자소서: 공고를 읽고, 문항마다 내 경험을 어떤 순서로 쓸지 고른다
function essay(d, root, done) {
  let mode = 'own'; const picks = []; let qi = 0;
  const jd = d.apps.length ? '<div class="card jd"><div class="sub">📋 지원 공고에서 읽은 것</div>' + d.apps.map((a) => '<div class="jr"><b>' + esc((a.co ? a.co + ' ' : '') + '(' + a.n + ')') + '</b> ' + cchip(a.need) + '</div>').join('') + (d.apps.length >= 2 ? '<div class="sub" style="margin-top:6px">여러 곳에 한 글을 내면 회사마다 맞는 정도가 달라진다.</div>' : '') + '</div>' : '';
  function pickMode() {
    root.innerHTML = '<div class="mg">' + jd + '<div class="q" style="font-size:18px;margin:6px 0 10px">자소서를 어떻게 쓸까?</div><div class="opts one">' +
      '<button class="o" data-m="own">✍️ 직접 쓴다<br><small>문항마다 내 경험을 골라 순서를 정한다. 가장 정직하고 가장 오래 걸린다</small></button>' +
      '<button class="o" data-m="edit">🤝 AI 초안을 받고 내 경험을 끼워 넣는다<br><small>문항마다 경험 하나만 고른다. 손질이 어설프면 티가 난다</small></button>' +
      '<button class="o" data-m="raw">🤖 AI가 쓴 그대로 낸다<br><small>바로 낸다. AI 탐지기에 걸릴 수 있다</small></button></div></div>';
    root.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { mode = b.dataset.m; if (mode === 'raw') finish(); else q(); }; });
  }
  function finish() { const r = d.calc(picks, mode); done(r.score, mode, { perApp: r.perApp, mix: r.mix }); }
  function q() {
    const x = d.qs[qi]; const max = mode === 'edit' ? 1 : 2; const sel = picks[qi] = picks[qi] || [];
    const usedBefore = {}; for (let k = 0; k < qi; k++) (picks[k] || []).forEach((t) => { usedBefore[t] = 1; });
    function draw() {
      let len = 0; sel.forEach((t) => { const c = d.cards.filter((z) => z.tag === t)[0]; len += c.len; });
      const lim = mode === 'edit' ? 0 : x.limit;
      root.innerHTML = '<div class="mg"><div class="sub">' + (qi + 1) + ' / ' + d.qs.length + ' 문항' + (mode === 'edit' ? ' · AI 초안 + 내 경험' : '') + '</div>' +
        '<div class="bubble">「' + x.p + '」' + (lim ? ' <small>(' + x.limit + '자 이내)</small>' : '') + '<div class="sub" style="font-weight:600;margin-top:4px">이 문항이 보는 것 ' + cchip(x.want) + '</div></div>' +
        '<div class="sub" style="text-align:left;margin:2px 2px 6px">' + (mode === 'edit' ? '끼워 넣을 경험을 하나 고르세요.' : '경험을 1~2개 고르세요. 먼저 고른 것이 주 사례가 되고, 두 번째는 보조로 들어갑니다.') + '</div>' +
        '<div class="cards">' + d.cards.map((c) => {
          const at = sel.indexOf(c.tag); const over = at < 0 && lim && len + c.len > lim; const full = at < 0 && sel.length >= max;
          return '<button class="cardx ' + (at >= 0 ? 'on ' : '') + (over || full ? 'off' : '') + '" data-t="' + c.tag + '"><span class="no">' + (at >= 0 ? ['①', '②'][at] : '') + '</span><span class="tx"><b>' + c.label + '</b> <small>' + c.len + '자</small>' + (c.weak ? ' <small>(약한 경험)</small>' : '') + (usedBefore[c.tag] ? ' <small class="rd">앞 문항에 이미 씀</small>' : '') + '<br>' + cchip(c.comps) + '</span></button>';
        }).join('') + '</div>' +
        '<div class="cnt ' + (lim && len > lim ? 'over' : '') + '">' + (lim ? '글자 수 ' + len + ' / ' + lim : '선택 ' + sel.length + ' / ' + max) + '</div>' +
        '<button class="btn pri" id="enx" style="width:100%;margin-top:8px" ' + (sel.length ? '' : 'disabled') + '>' + (qi + 1 < d.qs.length ? '다음 문항 ▶' : '제출하기 ▶') + '</button></div>';
      root.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { if (b.classList.contains('off')) return; const t = b.dataset.t; const at = sel.indexOf(t); if (at >= 0) sel.splice(at, 1); else sel.push(t); draw(); }; });
      root.querySelector('#enx').onclick = () => { qi++; if (qi < d.qs.length) q(); else finish(); };
    }
    draw();
  }
  pickMode();
}
// ----- 면접: 질문 4개 + 꼬리 질문 한 번
function interview(d, root, done) {
  let i = 0; const picks = []; let fuAt = -1, fu = null;
  const head = () => '<div class="mine"><div class="sub">내 경험: ' + (d.mine.length ? d.mine.join(' · ') : '내세울 경험이 많지 않다') + '</div><div class="sub">강점: ' + d.top.join(' · ') + '</div></div>';
  function ask(obj, tagTxt, isFu, onPick) {
    let ans = false;
    const shown = isFu ? obj.opts : obj.opts;
    root.innerHTML = '<div class="mg"><div class="sub">' + tagTxt + '  (제한 ' + d.time + '초)</div><div class="timer"><i></i></div><div class="who">' + (d.ai ? '🤖' : '🧑‍💼') + '</div><div class="bubble' + (isFu ? ' fu' : '') + '">' + (isFu ? '<b>꼬리 질문</b> ' : '') + esc(obj.q) + '</div><div class="opts one">' +
      shown.map((o, k) => '<button class="o" data-k="' + k + '">' + esc(o.t) + '</button>').join('') + '</div><div class="sub" id="rx" style="min-height:22px;margin-top:8px"></div>' + head() + '</div>';
    const next = (o, msg) => { if (ans) return; ans = true; root.querySelector('#rx').textContent = msg; root.querySelectorAll('[data-k]').forEach((z) => { z.disabled = true; }); later(() => onPick(o), sp(800)); };
    const react = (q) => (q >= 0.8 ? '면접관이 고개를 끄덕인다.' : q >= 0.5 ? '면접관이 메모를 한다.' : '면접관의 표정이 굳는다.');
    root.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { const o = shown[+b.dataset.k]; b.classList.add('pk'); next(o, react(o.claim === 'bluff' ? 0.7 : o.q)); }; });
    timer(root, d.time, () => next(null, '시간이 지났다. 침묵이 길었다.'));
  }
  function finish() {
    const r = JH.G.ivScore(d, { picks, fuAt, fu });
    done(r.score, undefined, { note: r.caught ? '꼬리 질문에서 답이 흔들려 앞의 말까지 의심을 샀다.' : null });
  }
  function nextQ() {
    i++;
    if (i < d.qs.length) { qn(); return; }
    if (fu === null) { ask(d.gen, '꼬리 질문', true, (o) => { fu = o || { q: 0, k: 'evade' }; finish(); }); } else finish();
  }
  function qn() {
    const qd = d.qs[i];
    ask(qd, (i + 1) + ' / ' + d.qs.length + ' · ' + qd.k + ' 질문', false, (o) => {
      picks.push(o);
      if (fu === null && o && o.fu) { fuAt = i; ask(o.fu, '꼬리 질문', true, (f) => { fu = f || { q: 0, k: 'evade' }; nextQ(); }); }
      else nextQ();
    });
  }
  qn();
}
// ----- 인적성·코딩 (객관식)
function quiz(d, root, done) {
  let i = 0, ok = 0; const code = d.kind === 'coding'; let hints = d.hints || 0;
  function q() {
    const x = d.qs[i]; let ans = false; const sec = Math.round((code ? d.time : x.t) * (d.tmul || 1));
    const body = code ? '<div class="sub" style="margin-top:8px">출력되는 값은?</div><pre class="q">' + esc(x.q) + '</pre>'
      : '<div class="chiprow"><span class="cx tp">' + x.tl + '</span></div>' + '<div class="q qq ' + x.tp + '">' + esc(x.q) + '</div>' + (x.table ? '<table class="tb"><tr>' + x.table.head.map((h) => '<th>' + h + '</th>').join('') + '</tr>' + x.table.rows.map((r) => '<tr>' + r.map((c, k) => (k ? '<td>' : '<th>') + c + (k ? '</td>' : '</th>')).join('') + '</tr>').join('') + '</table>' : '');
    root.innerHTML = '<div class="mg"><div class="sub">' + (code ? '코딩 테스트' : '인적성') + ' ' + (i + 1) + ' / ' + d.qs.length + '  (제한 ' + sec + '초)' + (d.level ? ' · ' + ['', '기초', '중간', '어려움'][d.level] : '') + '</div><div class="timer"><i></i></div>' + body +
      '<div class="opts ' + (code || x.tp === 'seq' || x.tp === 'calc' || x.tp === 'data' || x.tp === 'fig' ? '' : 'one') + (x.tp === 'fig' ? ' figo' : '') + '">' + x.opts.map((o, k) => '<button class="o" data-k="' + k + '">' + esc(o) + '</button>').join('') + '</div>' +
      (!code && d.hints ? '<button class="btn sm" id="hint" style="margin-top:10px;width:100%" ' + (hints > 0 ? '' : 'disabled') + '>💡 힌트: 틀린 보기 하나 지우기 (남은 ' + hints + '번)</button>' : '') + '</div>';
    const fin = (k) => { if (ans) return; ans = true; const good = k === x.ans; if (good) ok++; root.querySelectorAll('[data-k]').forEach((z) => { z.disabled = true; if (+z.dataset.k === x.ans) z.classList.add('ok'); else if (+z.dataset.k === k) z.classList.add('no'); }); later(() => { i++; if (i < d.qs.length) q(); else done(ok / d.qs.length); }, sp(650)); };
    root.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => fin(+b.dataset.k); });
    const hb = root.querySelector('#hint');
    if (hb) hb.onclick = () => { if (ans || hints <= 0) return; const live = Array.from(root.querySelectorAll('[data-k]:not([disabled])')).filter((z) => +z.dataset.k !== x.ans); if (!live.length) return; const z = live[Math.floor(Math.random() * live.length)]; z.disabled = true; z.style.opacity = '.25'; hints--; hb.textContent = '💡 힌트 (남은 ' + hints + '번)'; if (hints <= 0) hb.disabled = true; };
    timer(root, sec, () => fin(-1));
  }
  q();
}
// ----- AI 역량검사(순서 기억)
function memory(d, root, done) {
  let r = 0, good = 0, total = 0;
  function round() {
    const seq = d.seqs[r]; total += seq.length;
    root.innerHTML = '<div class="mg"><div class="sub">라운드 ' + (r + 1) + ' / ' + d.seqs.length + '</div><div class="q">나오는 순서를 기억하세요</div><div class="mem" id="mm"></div><div class="sub">AI가 반응 속도와 기억력을 보고 있다</div></div>';
    const mm = root.querySelector('#mm'); let k = 0;
    const iv = setInterval(() => { if (k >= seq.length) { clearInterval(iv); later(input, sp(300)); mm.textContent = ''; return; } mm.textContent = seq[k]; k++; }, sp(750)); T.push(iv);
  }
  function input() {
    const seq = d.seqs[r]; let k = 0;
    root.innerHTML = '<div class="mg"><div class="q">같은 순서로 눌러 주세요</div><div class="mem" id="dots">' + seq.map(() => '<span class="dot"></span>').join('') + '</div><div class="mpool">' + sh(d.pool).map((e) => '<button class="o" data-e="' + e + '">' + e + '</button>').join('') + '</div></div>';
    root.querySelectorAll('[data-e]').forEach((b) => { b.onclick = () => { if (k >= seq.length) return; const hit = b.dataset.e === seq[k]; if (hit) good++; root.querySelectorAll('.dot')[k].classList.add('on'); root.querySelectorAll('.dot')[k].textContent = b.dataset.e; k++; if (k >= seq.length) { r++; later(() => { if (r < d.seqs.length) round(); else done(good / total); }, sp(500)); } }; });
  }
  round();
}
// ----- 타이밍
function timing(d, root, done) {
  let r = 0, tot = 0;
  function round() {
    const w = d.width * (1 - r * 0.12), c = 0.22 + Math.random() * 0.56, z0 = c - w / 2;
    root.innerHTML = '<div class="mg"><div class="sub">라운드 ' + (r + 1) + ' / ' + d.rounds + '</div><div class="q">초록 구간에서 눌러 주세요!</div><div class="tmbar"><div class="zone" style="left:' + (z0 * 100) + '%;width:' + (w * 100) + '%"></div><div class="mk" id="mk"></div></div><button class="btn pri" id="tap" style="width:100%;min-height:64px;font-size:20px">지금!</button><div class="score" id="fb" style="font-size:22px;min-height:36px"></div></div>';
    const mk = root.querySelector('#mk'); let t0 = performance.now(), stop = false, pos = 0;
    const per = 1700 / d.speed;
    function loop(now) { if (stop) return; const ph = ((now - t0) % per) / per; pos = ph < 0.5 ? ph * 2 : 2 - ph * 2; mk.style.left = (pos * 100) + '%'; MG.raf = requestAnimationFrame(loop); }
    MG.raf = requestAnimationFrame(loop);
    root.querySelector('#tap').onclick = () => {
      if (stop) return; stop = true; const dist = Math.max(0, Math.abs(pos - c) - w / 2); const s = Math.max(0, 1 - dist / 0.3); tot += s;
      root.querySelector('#fb').textContent = s >= 0.95 ? '👍 딱 맞다!' : s >= 0.5 ? '🙂 괜찮다' : '😅 아쉽다'; root.querySelector('#tap').disabled = true;
      later(() => { r++; if (r < d.rounds) round(); else done(tot / d.rounds); }, sp(700));
    };
  }
  round();
}
MG.run = function (data, root, done) {
  MG.clear();
  ({ essay, interview, aptitude: quiz, coding: quiz, memory, timing })[data.kind](data, root, done);
};
})();
