// 미니게임 화면. JH.MG.run(data, root, done) : done(score 0~1, mode)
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

function timer(root, sec, onEnd) {
  const bar = root.querySelector('.timer i'); if (!bar) return;
  bar.style.transition = 'none'; bar.style.width = '100%'; void bar.offsetWidth;
  bar.style.transition = 'width ' + sec + 's linear'; bar.style.width = '0%';
  return later(onEnd, sec * 1000);
}

// ----- 자소서 문장 고르기
function essay(d, root, done) {
  let i = 0, tot = 0, mode = 'own';
  function pickMode() {
    root.innerHTML = '<div class="mg"><div class="who">📝</div><div class="q">자소서를 어떻게 쓸까?</div><div class="opts one">' +
      '<button class="o" data-m="own">✍️ 직접 쓴다<br><small>시간은 걸리지만 진정성이 산다</small></button>' +
      '<button class="o" data-m="edit">🤝 AI 초안을 받고 내 경험으로 고친다<br><small>빠르고 무난하다. 손질이 어설프면 티가 난다</small></button>' +
      '<button class="o" data-m="raw">🤖 AI가 쓴 그대로 낸다<br><small>빠르다. AI 탐지기에 걸릴 수 있다</small></button></div></div>';
    root.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { mode = b.dataset.m; q(); }; });
  }
  function q() {
    const x = d.qs[i];
    root.innerHTML = '<div class="mg"><div class="sub">' + (i + 1) + ' / ' + d.qs.length + '</div><div class="bubble">「' + x.p + '」에 쓸 문장은?</div><div class="opts one">' +
      x.opts.map((o, k) => '<button class="o" data-k="' + k + '">' + o.t + '</button>').join('') + '</div></div>';
    root.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { tot += x.opts[+b.dataset.k].q; root.querySelectorAll('[data-k]').forEach((z) => { z.disabled = true; }); b.classList.add('ok'); later(() => { i++; if (i < d.qs.length) q(); else done(tot / d.qs.length, mode); }, sp(450)); }; });
  }
  pickMode();
}
// ----- 면접
function interview(d, root, done) {
  let i = 0, tot = 0;
  function q() {
    const x = d.qs[i]; let ans = false;
    root.innerHTML = '<div class="mg"><div class="sub">' + (i + 1) + ' / ' + d.qs.length + '  (제한 ' + d.time + '초)</div><div class="timer"><i></i></div><div class="who">' + (d.ai ? '🤖' : '🧑‍💼') + '</div><div class="bubble">' + x.q + '</div><div class="opts one">' +
      x.opts.map((o, k) => '<button class="o" data-k="' + k + '">' + o.t + '</button>').join('') + '</div><div class="sub" id="rx" style="min-height:22px;margin-top:8px"></div></div>';
    const next = (qv, msg) => { if (ans) return; ans = true; tot += qv; root.querySelector('#rx').textContent = msg; root.querySelectorAll('[data-k]').forEach((z) => { z.disabled = true; }); later(() => { i++; if (i < d.qs.length) q(); else done(tot / d.qs.length); }, sp(800)); };
    root.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { const o = x.opts[+b.dataset.k]; b.classList.add(o.q >= 0.6 ? 'ok' : 'no'); next(o.q, o.q >= 0.8 ? '면접관이 고개를 끄덕인다.' : o.q >= 0.4 ? '면접관이 메모를 한다.' : '면접관의 표정이 굳는다.'); }; });
    timer(root, d.time, () => next(0, '시간이 지났다. 침묵이 길었다.'));
  }
  q();
}
// ----- 인적성·코딩 (객관식)
function quiz(d, root, done) {
  let i = 0, ok = 0; const code = d.kind === 'coding';
  function q() {
    const x = d.qs[i]; let ans = false;
    root.innerHTML = '<div class="mg"><div class="sub">' + (code ? '코딩 테스트' : '인적성') + ' ' + (i + 1) + ' / ' + d.qs.length + '  (제한 ' + d.time + '초)</div><div class="timer"><i></i></div>' +
      (code ? '<div class="sub" style="margin-top:8px">출력되는 값은?</div><pre class="q">' + x.q + '</pre>' : '<div class="sub" style="margin-top:8px">다음에 올 숫자는?</div><div class="q">' + x.q + '</div>') +
      '<div class="opts">' + x.opts.map((o, k) => '<button class="o" data-k="' + k + '">' + o + '</button>').join('') + '</div></div>';
    const fin = (k) => { if (ans) return; ans = true; const good = k === x.ans; if (good) ok++; root.querySelectorAll('[data-k]').forEach((z) => { z.disabled = true; if (+z.dataset.k === x.ans) z.classList.add('ok'); else if (+z.dataset.k === k) z.classList.add('no'); }); later(() => { i++; if (i < d.qs.length) q(); else done(ok / d.qs.length); }, sp(650)); };
    root.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => fin(+b.dataset.k); });
    timer(root, d.time, () => fin(-1));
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
