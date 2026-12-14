// 엔진: 화면과 무관한 규칙. node(봇)와 브라우저 양쪽에서 같은 코드로 돈다.
// 판 번호 3(취뽀하겠어): 3학년 2학기에 '내 스펙'을 넣고 시작. 정규학기 2턴(전반·후반) + 방학 1턴, 졸업 뒤 2턴
(function () {
'use strict';
const JH = globalThis.JH = globalThis.JH || {};
const G = JH.G = {};
const CAP = 100;
const FAM = { high: { allow: 150, par: 1, cash: 120, n: '여유 있는 집' }, mid: { allow: 95, par: 0.5, cash: 70, n: '보통 집' }, low: { allow: 40, par: 0, cash: 20, n: '빠듯한 집' } };
const HOME = { home: { live: 35, n: '본가 통학' }, dorm: { live: 60, n: '기숙사' }, solo: { live: 105, n: '자취방' } };
const MAJOR = {}; const SYN = {};
for (const k in JH.MAJORS) { MAJOR[k] = JH.MAJORS[k].n; SYN[k] = JH.MAJORS[k].syn; }
G.FAM = FAM; G.HOME = HOME; G.MAJOR = MAJOR; G.VER = 3;
const SK = ['major', 'lang', 'code', 'ai', 'exp', 'soc', 'idea', 'exam', 'res', 'cert'];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// 한 턴 크기에 맞춘 값 (정규학기는 한 학기가 2턴이라 턴당 돈을 줄였다)
const TF = { allowT: 0.66, liveT: 0.62, allowL: 0.3, hpT: 10, mpT: 5, thenMul: 1.6, gain: 0.8 };
const PEOPLE = ['rival', 'senior', 'prof', 'boss', 'love'];

// ---------- 난수
function rnd(S) { S.rs = (S.rs + 0x6D2B79F5) | 0; let t = Math.imul(S.rs ^ (S.rs >>> 15), 1 | S.rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function pick(S, a) { return a[Math.floor(rnd(S) * a.length)]; }
function shuffle(S, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(S) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
G.rnd = rnd; G.pick = pick; G.shuffle = shuffle;
const T = (S, v) => (typeof v === 'function' ? v(S) : v);

// ---------- 시작
// 3학년 2학기 전반부터: 3-2(2턴) · 3학년 겨울방학 · 4-1(2턴, 후반 상반기 공채) · 4학년 여름방학 · 4-2(2턴, 전반 하반기 공채) · 4학년 겨울방학(수시·공공) · 졸업 후 2턴
function buildSched() {
  const L = [];
  const T = (y, tn, h, half, hire) => ({ k: 't', y, tn, half, base: y + '학년 ' + (h + 1) + '학기', label: y + '학년 ' + (h + 1) + '학기 ' + (half === 1 ? '전반' : '후반'), part: half === 1 ? '개강 ~ 중간고사' : '중간고사 이후 ~ 기말', season: h ? 'fall' : 'spring', slots: 4, hire });
  const V = (y, tn, h, hire) => ({ k: 'v', y, tn, half: 0, base: y + '학년 ' + (h + 1) + '학기', label: y + '학년 ' + (h ? '겨울' : '여름') + '방학', part: '', season: h ? 'winter' : 'summer', slots: 4, hire });
  L.push(T(3, 6, 1, 1, 0), T(3, 6, 1, 2, 0), V(3, 6, 1, 0), T(4, 7, 0, 1, 0), T(4, 7, 0, 2, 1), V(4, 7, 0, 0), T(4, 8, 1, 1, 2), T(4, 8, 1, 2, 0), V(4, 8, 1, 3));
  L.push({ k: 'post', y: 5, tn: 9, half: 0, base: '졸업 후', label: '졸업 후 상반기', part: '', season: 'spring', slots: 4, hire: 4 });
  L.push({ k: 'post', y: 5, tn: 10, half: 0, base: '졸업 후', label: '졸업 후 하반기', part: '', season: 'fall', slots: 4, hire: 5, last: true });
  return L;
}
G.buildSched = buildSched;
// '내 스펙'을 시작 능력치·경험·아는 사람으로 바꾼다
function applySpec(S, sp) {
  const st = Object.assign({}, JH.SPEC_BASE); const tags = {}; const met = { rival: 4 };
  const add = (fx) => {
    if (!fx) return;
    for (const k in fx.st || {}) st[k] = (st[k] || 0) + fx.st[k];
    for (const k in fx.tg || {}) tags[k] = (tags[k] || 0) + fx.tg[k];
    for (const k in fx.met || {}) met[k] = Math.max(met[k] || 0, fx.met[k]);
  };
  for (const pg of JH.SPEC_PAGES) for (const f of pg.fields) {
    const vals = f.multi ? (sp[f.k] || []) : [sp[f.k]];
    vals.forEach((v) => { const x = JH.specOpt(f.k, v); if (x) add(x[3]); });
  }
  add(JH.MAJORS[sp.major] || JH.MAJORS.biz);
  if (sp.gpa === 'g4' || sp.gpa === 'g5' || tags.society) met.prof = 3;
  for (const k of SK) st[k] = clamp(st[k] || 0, 0, CAP);
  S.st = st; S.tags = tags;
  for (const k in met) { S.met[k] = 1; S.rel[k] = met[k]; }
  S.gpaPrior = JH.specGpa(sp); S.gpa = S.gpaPrior; S.gpas = [];
}
G.applySpec = applySpec;
function calcGpa(S) { const n = S.gpas.length; S.gpa = (S.gpaPrior * 5 + S.gpas.reduce((a, b) => a + b, 0)) / (5 + n); }
G.newGame = function (o) {
  o = o || {};
  const sp = o.spec ? JSON.parse(JSON.stringify(o.spec)) : JH.specDefault();
  const S = { v: G.VER, rs: (o.seed == null ? Math.floor(Math.random() * 2 ** 31) : o.seed) | 0, name: '나', spec: sp, gender: sp.sex === 'f' ? 'f' : 'm', major: JH.MAJORS[sp.major] ? sp.major : 'biz', fam: sp.fam || 'mid', home: sp.home || 'dorm', job: JH.JOBS[sp.job] ? sp.job : 'none', ind: JH.INDS[sp.ind] ? sp.ind : 'any', want: JH.wantV(sp.want) };
  S.pstudy = 0;
  S.hp = 82; S.mp = 72; S.cash = FAM[S.fam].cash; S.debt = 0;
  S.flags = {}; S.seen = {}; S.delayed = []; S.used = {}; S.hist = [];
  S.rel = { rival: 0, senior: 0, prof: 0, boss: 0, love: 0 }; S.met = {}; S.love = { st: 'none', name: null, via: null, neglect: 0, exes: 0 };
  applySpec(S, sp);
  startLove(S, sp.love);
  if (sp.lb) G.applyLookback(S, sp.lb);   // 1~3학년 돌아보기(없으면 원래 판과 똑같이 시작)
  S.sched = buildSched(); S.i = 0; S.pc = 0; S.leaves = (S.lb && S.lb.big === 'leave') ? 1 : 0; S.forced = 0;
  S.hire = { fails: 0, eco: 0, rounds: 0, gap: 0 }; S.hr = null;
  S.queue = []; S.cur = null; S.ending = null; S.touched = {}; S.news = null;
  begin(S);
  S.cur = { t: 'plan' };
  return S;
};
function P(S) { return S.sched[S.i]; }
function begin(S) {
  S.P = P(S); S.touched = {}; S.plan = null; S.news = null;
  if (!(S.P.k === 't' && S.P.half === 2)) S.pstudy = 0;   // 학기 후반은 전반에서 이어서 센다
  if (S.P.hire) { const h = pick(S, JH.HEADLINES); S.news = h.t; S.hire.eco = h.e; S.hire.ecoInd = h.ind || null; }
  else if (rnd(S) < 0.4) { S.news = pick(S, JH.HEADLINES).t; }
}
G.begin = begin;
G.isLove = (S) => S.love.st === 'dating' || S.love.st === 'engaged';
// 데이트를 할 수 있는 사이(썸 포함)
G.loveOn = (S) => S.love.st === 'met' || G.isLove(S);
// 새 연애 상대 이름(지금·예전 상대와 겹치지 않게)
G.newName = function (S) { const used = [S.love.name].concat(S.love.names || []); const L = JH.LOVE_NAMES.filter((n) => used.indexOf(n) < 0); return pick(S, L.length ? L : JH.LOVE_NAMES); };
// 시작 때 고른 연애 상태: 없음 / 썸 / 연애 중
function startLove(S, v) {
  if (v !== 'some' && v !== 'dating') return;
  const L = S.love; L.name = G.newName(S); L.via = 'start'; L.neglect = 0; S.met.love = 1;
  if (v === 'some') { L.st = 'met'; S.rel.love = 8; S.flags.some_start = 1; }
  else { L.st = 'dating'; S.rel.love = 10; S.flags.ever_dated = 1; S.flags.dating_start = 1; tag(S, 'dating'); }
}
// '1~3학년 돌아보기' 답을 시작 상태에 더한다. 스펙 입력값을 기준으로 조금 더하고 뺀다(능력치 0~100 안, 학점 prior 1.5~4.3).
G.applyLookback = function (S, lb) {
  S.lb = {};
  for (const q of JH.LB) {
    const o = JH.lbOpt(q.k, lb[q.k]); if (!o) continue;
    S.lb[q.k] = o.v;
    const fx = o.fx(S.spec || {}, S);
    for (const k in fx.st || {}) S.st[k] = clamp((S.st[k] || 0) + (fx.st[k] > 0 ? fx.st[k] * (JH.LB_GAIN == null ? 0.5 : JH.LB_GAIN) : fx.st[k]), 0, CAP);   // 얻는 쪽은 JH.LB_GAIN 배(합격률이 원본과 비슷하게 맞춘 값)
    if (fx.gpa) { S.gpaPrior = clamp(S.gpaPrior + fx.gpa, 1.5, 4.3); S.gpa = S.gpaPrior; }
    if (fx.cash) S.cash += fx.cash; if (fx.debt) S.debt += fx.debt; if (fx.hp) S.hp += fx.hp; if (fx.mp) S.mp += fx.mp;
    for (const k in fx.met || {}) { if (!S.met[k]) { S.met[k] = 1; S.rel[k] = Math.max(S.rel[k] || 0, fx.met[k]); } }
    for (const k in fx.rel || {}) { if (S.met[k] && (k !== 'love' || G.loveOn(S))) S.rel[k] = clamp((S.rel[k] || 0) + fx.rel[k], 0, 30); }
    for (const k in fx.tg || {}) tag(S, k, fx.tg[k]);
    for (const k in fx.fl || {}) S.flags[k] = fx.fl[k];
  }
  vit(S);
};
// 지금까지 한 활동(이번 판에서 실제로 고른 것)
G.did = function (S, ids) { let n = 0; for (const y in S.used) for (const id of ids) n += S.used[y][id] || 0; return n; };

// ---------- 능력치
function snap(S) { return { hp: S.hp, mp: S.mp, cash: S.cash, debt: S.debt, st: Object.assign({}, S.st), gpa: S.gpa }; }
function diff(a, S) {
  const d = {};
  for (const k of ['hp', 'mp', 'cash', 'debt']) { const v = S[k] - a[k]; if (Math.abs(v) >= 0.3) d[k] = v; }
  d.st = {}; for (const k of SK) { const v = S.st[k] - a.st[k]; if (Math.abs(v) >= 0.3) d.st[k] = v; }
  return d;
}
function addStat(S, k, g, mult) {
  if (!g) return;
  if (g > 0) { const eff = g * TF.gain * (mult == null ? 1 : mult) * Math.max(0.1, 1 - Math.pow(S.st[k] / CAP, 1.15) * 1.0); S.st[k] = clamp(S.st[k] + eff, 0, CAP); S.touched[k] = 1; }
  else S.st[k] = clamp(S.st[k] + g, 0, CAP);
}
function vit(S) { S.hp = clamp(S.hp, 0, 100); S.mp = clamp(S.mp, 0, 100); if (S.cash < 0) { S.debt += -S.cash; S.cash = 0; } }
function tag(S, k, n) { S.tags[k] = (S.tags[k] || 0) + (n == null ? 1 : n); }
function condMult(S) { return (S.hp < 20 ? 0.55 : S.hp < 40 ? 0.8 : 1) * (S.mp < 20 ? 0.6 : S.mp < 40 ? 0.85 : 1); }
function loveSet(S, v) {
  const L = S.love;
  if (v === 'met') { L.st = 'met'; S.met.love = 1; L.neglect = 0; if (!L.name) L.name = G.newName(S); }
  else if (v === 'met_meeting') { L.st = 'met'; L.name = '다온'; L.via = 'meeting'; S.met.love = 1; L.neglect = 0; }
  else if (v === 'met_blind') { L.st = 'met'; L.name = '해솔'; L.via = 'blind'; S.met.love = 1; L.neglect = 0; }
  else if (v === 'dating') { L.st = 'dating'; L.neglect = 0; S.met.love = 1; S.flags.ever_dated = 1; }
  else if (v === 'engaged') { L.st = 'engaged'; L.neglect = 0; S.flags.engaged = 1; }
  else if (v === 'none') { L.st = 'none'; S.rel.love = 0; S.met.love = 0; }
  else if (v === 'ex') { L.st = 'ex'; L.exes = (L.exes || 0) + 1; S.rel.love = 0; S.met.love = 0; }
}
function applyFx(S, fx) {
  if (!fx) return;
  if (fx.hp) S.hp += fx.hp; if (fx.mp) S.mp += fx.mp; if (fx.cash) S.cash += fx.cash; if (fx.debt) S.debt += fx.debt;
  if (fx.st) for (const k in fx.st) { if (fx.st[k] > 0) addStat(S, k, fx.st[k], 1); else S.st[k] = clamp(S.st[k] + fx.st[k], 0, CAP); }
  if (fx.tg) for (const k in fx.tg) tag(S, k, fx.tg[k]);
  if (fx.fl) for (const k in fx.fl) { if (k === 'forced') S.forced = Math.max(S.forced, fx.fl[k] * 2); else if (k === 'solo') S.home = 'solo'; else if (k === 'homeback') S.home = 'home'; else S.flags[k] = fx.fl[k]; }
  if (fx.meet) S.met[fx.meet] = 1;
  if (fx.job && JH.JOBS[fx.job]) { S.job = fx.job; if (S.spec) S.spec.job = fx.job; }
  if (fx.want && S.spec) { let i = JH.WANTS.findIndex((w) => w.k === S.spec.want); i = clamp(i + fx.want, 0, JH.WANTS.length - 1); S.spec.want = JH.WANTS[i].k; S.want = JH.WANTS[i].v; }
  if (fx.lp) { const L = S.love; if (L.name !== fx.lp.name) { if (L.name) (L.names = L.names || []).push(L.name); S.rel.love = 0; L.neglect = 0; } L.name = fx.lp.name; L.via = fx.lp.via || null; }
  if (fx.love) loveSet(S, fx.love);
  if (fx.rel) for (const k in fx.rel) { if (S.met[k] || (k === 'love' && G.loveOn(S))) S.rel[k] = clamp((S.rel[k] || 0) + fx.rel[k], 0, 30); }
  vit(S);
}

// ---------- 활동 가용성
G.avail = function (S, a, plan, slotIdx) {
  const p = S.P, used = plan.reduce((n, id) => n + (id ? JH.ACT[id].s : 0), 0);
  if (a.w === 't' && p.k !== 't') return '학기 중에만';
  if (a.w === 'v' && p.k === 't') return '방학·졸업 후에만';
  const cap = p.slots - G.forcedSlots(S);
  if (used + a.s > cap) return '칸이 모자람';
  if (a.req) { const r = a.req(S); if (r) return r; }
  const spend = plan.reduce((n, id) => n + (id ? Math.max(0, -JH.ACT[id].d[2]) : 0), 0);
  if (a.d[2] < 0 && S.cash < spend + -a.d[2]) return '돈이 모자람';
  if (a.id === 'intern_conv' && (S.tags.intern_conv || 0) >= 2) return '두 번까지';
  if ((a.id === 'date' || a.id === 'rolling' || a.id === 'blind_act' || a.id === 'meeting_act') && plan.indexOf(a.id) >= 0) return '한 턴에 한 번';
  return null;
};
G.forcedSlots = (S) => Math.min(S.forced || 0, S.P.slots);
G.slotsFilled = (S, plan) => plan.reduce((n, id) => n + (id ? JH.ACT[id].s : 0), 0);

// ---------- 휴학 (한 학기 = 전반·후반 2턴을 통째로 쉬고, 그 학기는 뒤로 밀린다)
G.canLeave = (S) => S.P.k === 't' && S.P.half === 1 && S.P.tn <= 7 && S.leaves < 1 && !S.P.hire;
G.leave = function (S) {
  const p = S.P;
  const mk = (half) => ({ k: 'leave', y: p.y, tn: p.tn, half, base: p.base, label: p.base + ' 휴학 ' + (half === 1 ? '전반' : '후반'), part: half === 1 ? '쉬는 학기 앞부분' : '쉬는 학기 뒷부분', season: p.season, slots: 5, hire: 0 });
  const vp = { k: 'v', y: p.y, tn: p.tn, half: 0, base: p.base, label: p.base + ' 휴학 중 방학', part: '', season: p.season === 'spring' ? 'summer' : 'winter', slots: 4, hire: 0 };
  S.sched.splice(S.i, 0, mk(1), mk(2), vp); S.leaves++; S.flags.leave = 1; tag(S, 'leave');
  S.P = S.sched[S.i]; S.pstudy = 0; S.news = '이번 학기는 휴학. 등록금 걱정은 줄고 다른 걱정이 늘었다.';
};

// ---------- 일정 확정
G.commit = function (S, plan) {
  const p = S.P; const q = [];
  plan = plan.slice();
  let forcedN = 0;
  if (S.forced > 0) { forcedN = Math.min(S.forced, p.slots); S.forced = 0; }
  const seq = []; let slot = 0, rep = {};
  for (let f = 0; f < forcedN; f++) seq.push({ id: 'rest', slot: slot++, forced: true });
  for (const id of plan) { if (!id) continue; if (slot >= p.slots) break; seq.push({ id, slot }); slot += JH.ACT[id].s; }
  while (slot < p.slots) { seq.push({ id: 'rest', slot: slot++, forced: true, fill: true }); }
  S.plan = seq.map((x) => x.id);
  S.hist.push({ label: p.label, acts: seq.map((x) => x.id) });
  const yk = 'y' + p.y; S.used[yk] = S.used[yk] || {};
  for (const s of seq) {
    const a = JH.ACT[s.id]; const r = rep[s.id] || 0; rep[s.id] = r + 1;
    S.used[yk][s.id] = (S.used[yk][s.id] || 0) + 1;
    const before = snap(S);
    const rf = [1, 0.9, 0.75, 0.6, 0.5][Math.min(r, 4)];
    const cm = condMult(S) * rf;
    S.hp += a.d[0]; S.mp += a.d[1]; S.cash += a.d[2];
    const syn = SYN[S.major] || {};
    for (const k in a.g) { if (k === 'study') { S.pstudy += a.g[k] * cm; continue; } addStat(S, k, a.g[k], cm * (syn[k] || 1)); }
    for (const k in a.tg) tag(S, k, a.tg[k]);
    if (a.gpa && !s.forced) { S.gpaPrior = Math.min(4.3, S.gpaPrior + a.gpa * cm); calcGpa(S); }
    // 같이 오르는 친밀도 (만난 사람만)
    const rl = []; const ra = JH.REL_ACT[a.id];
    if (ra && !s.forced) for (const k in ra) { if (S.met[k] && (k !== 'love' || G.loveOn(S))) { const lb = JH.relLv(S, k); S.rel[k] = clamp(S.rel[k] + ra[k] * rf, 0, 30); rl.push({ k, up: JH.relLv(S, k) > lb }); } }
    vit(S);
    const n = (S.seen['L:' + a.id] = (S.seen['L:' + a.id] || 0) + 1);
    const LL = (a.Lsome && S.love.st === 'met') ? a.Lsome : a.L;
    let text = LL[(n - 1 + Math.floor(rnd(S) * 2)) % LL.length];
    // 결과가 갈리는 활동(소개팅·미팅): 잘 됨 / 애매 / 망함
    if (a.out && !s.forced) { const o = a.out(S, () => rnd(S)); applyFx(S, o.fx); text = o.r; }
    text = text.replace(/\{love\}/g, JH.relNm(S, 'love'));
    const d = diff(before, S);
    q.push({ t: 'scene', act: a.id, slot: s.slot, forced: !!s.forced, n: a.n, i: a.i, sc: a.sc, text: s.fill ? '일정이 비어 있어 그냥 쉬었다.' : text, d, rl });
  }
  q.push({ task: 'aMini' }, { task: 'events' }, { task: 'vitals' });
  if (p.hire) q.push({ task: 'hire' });
  else if (S.plan.indexOf('rolling') >= 0) q.push({ task: 'hire', roll: true });
  q.push({ task: 'settle' }, { task: 'next' });
  S.queue = q; S.cur = null;
};

// ---------- 진행
G.advance = function (S) {
  for (let guard = 0; guard < 200; guard++) {
    if (S.queue.length) {
      const it = S.queue.shift();
      if (it.task) { TASK[it.task](S, it); continue; }
      S.cur = it; return it;
    }
    if (S.ending) { S.cur = { t: 'ending', id: S.ending }; return S.cur; }
    S.cur = { t: 'plan' }; return S.cur;
  }
  throw new Error('advance loop');
};
const TASK = {};
function pushFront(S, steps) { S.queue.unshift.apply(S.queue, steps); }

// --- 활동 중 미니게임
TASK.aMini = function (S) {
  if (rnd(S) > 0.5) return;
  const cand = []; (S.plan || []).forEach((id, i) => { const a = JH.ACT[id]; if (a && a.mini && S.plan.indexOf(id) === i) cand.push(a); });
  if (!cand.length) return;
  const a = pick(S, cand);
  const ctx = { level: ['civil', 'ncs', 'bank_exam', 'apt'].indexOf(a.id) >= 0 ? 2 : 1, practice: true, apps: [{ id: 'practice', co: '연습 공고', need: shuffle(S, JH.COMP).slice(0, 2) }] };
  pushFront(S, [{ t: 'mini', kind: a.mini, cb: 'aMini', act: a.id, title: a.n + ' - ' + MINI_TITLE[a.mini], data: G.mini(S, a.mini, ctx) }]);
};
const MINI_TITLE = { essay: '자소서 쓰기', interview: '면접 질문 답하기', aptitude: '인적성 모의고사', coding: '코딩 테스트', timing: '타이밍 맞추기', memory: 'AI 역량검사' };
G.MINI_TITLE = MINI_TITLE;
G.miniDone = function (S, score, mode, extra) {
  const c = S.cur; score = clamp(score, 0, 1);
  if (c.cb === 'aMini') {
    const a = JH.ACT[c.act]; const f = (score - 0.5) * 0.8; const before = snap(S);
    const cm = condMult(S);
    for (const k in a.g) { if (k === 'study') { S.pstudy += a.g[k] * f; continue; } addStat(S, k, a.g[k] * f, cm); }
    if (a.d[2] > 0) S.cash += a.d[2] * f * 0.6;
    if (a.id === 'intern_conv' || a.id === 'intern_exp') S.flags.int_score = score;
    vit(S);
    c.res = { score, text: score >= 0.75 ? '아주 잘 해냈다. 결과가 눈에 보인다.' : score >= 0.45 ? '무난히 마쳤다.' : '삐끗했다. 다음에는 더 잘하자.', d: diff(before, S) };
  } else if (c.cb === 'hMini') {
    resolveStage(S, c, score, mode, extra);
  }
};

// --- 사건
function eventPool(S) {
  const out = [];
  for (const e of JH.EVENTS) {
    if (!(e.w > 0)) continue; const n = S.seen[e.id] || 0; if (n > (e.rep || 0)) continue;
    let ok = true; try { ok = !e.cond || e.cond(S); } catch (x) { ok = false; }
    if (ok) out.push(e);
  }
  return out;
}
function mkEvent(S, e) {
  S.seen[e.id] = (S.seen[e.id] || 0) + 1; if (e.fl) S.flags[e.fl] = 1;
  return { t: 'event', id: e.id, title: e.t, e: e.e, text: T(S, e.x), choices: e.ch.map((c) => ({ l: T(S, c.l) })), res: null, who: e.who || null };
}
TASK.events = function (S) {
  const p = S.P; const steps = [];
  S.delayed = S.delayed.filter((d) => { if (d.at <= S.pc) { const e = JH.EV[d.id]; if (e) steps.push(mkEvent(S, e)); return false; } return true; });
  let n = rnd(S) < (p.k === 't' ? 0.66 : p.k === 'leave' ? 0.55 : 0.75) ? 1 : 0; if (rnd(S) < 0.25) n++;
  let pool = eventPool(S);
  // 꼭 나와야 하는 사건(졸업 유예 신청 기간 등)
  pool.filter((e) => e.force).forEach((e) => { steps.push(mkEvent(S, e)); });
  pool = pool.filter((e) => !e.force);
  // 이번 턴에 소개팅·미팅을 직접 나갔으면 무작위 미팅·소개팅 사건은 겹쳐 뜨지 않는다
  const pl = S.plan || [];
  if (pl.indexOf('blind_act') >= 0 || pl.indexOf('meeting_act') >= 0) pool = pool.filter((e) => e.id !== 'meeting' && e.id !== 'blind_date');
  while (n > 0 && pool.length) {
    let tot = 0; pool.forEach((e) => { tot += e.w * (e.ppl ? 1.8 : 1); }); let r = rnd(S) * tot, ch = pool[0];
    for (const e of pool) { r -= e.w * (e.ppl ? 1.8 : 1); if (r <= 0) { ch = e; break; } }
    steps.push(mkEvent(S, ch)); pool = pool.filter((e) => e !== ch); n--;
  }
  pushFront(S, steps);
};
G.choose = function (S, i) {
  const c = S.cur; const e = JH.EV[c.id]; const ch = e.ch[i]; const before = snap(S);
  const lb = {}; PEOPLE.forEach((k) => { lb[k] = JH.relLv(S, k); });
  let text = T(S, ch.r), fx = ch.fx;
  if (ch.dyn) { const o = ch.dyn(S, () => rnd(S)); text = o.r; fx = o.fx; applyFx(S, fx); }
  else if (ch.risk && rnd(S) >= ch.risk.p) { text = ch.risk.r2; fx = ch.risk.fx2; applyFx(S, ch.fx && { tg: ch.fx.tg }); applyFx(S, fx); }
  else applyFx(S, fx);
  if (fx && fx.special === 'mil') { S.hp = Math.max(S.hp, 85); }
  if (ch.then) S.delayed.push({ id: ch.then[0], at: S.pc + Math.max(1, Math.round(ch.then[1] * TF.thenMul)) });
  vit(S);
  const lvUp = []; PEOPLE.forEach((k) => { const a = JH.relLv(S, k); if (a > lb[k]) lvUp.push({ k, lv: a }); });
  const lvDn = []; PEOPLE.forEach((k) => { const a = JH.relLv(S, k); if (a < lb[k]) lvDn.push({ k, lv: a }); });
  c.res = { text, d: diff(before, S), pick: i, lvUp, lvDn, love: S.love.st };
};
TASK.vitals = function (S) {
  const st = [];
  if (S.hp <= 8) { st.push(mkEvent(S, JH.EV.collapse)); S.forced = Math.max(S.forced, 2); S.hp = Math.max(S.hp, 12); }
  if (S.mp <= 10) { st.push(mkEvent(S, JH.EV.burnout)); }
  pushFront(S, st);
};

// ---------- 정산
function termGpa(S) {
  const sp = S.pstudy / 2 + 2;
  let g = 2.2 + 0.13 * sp + 0.005 * S.st.major + (rnd(S) - 0.5) * 0.45;
  if (S.mp < 30) g -= 0.25; if (S.hp < 30) g -= 0.15;
  g = 0.45 * S.gpaPrior + 0.55 * g;   // 지금까지의 학점 습관이 이어진다
  if (g > 4.0) g = 4.0 + (g - 4.0) * 0.5;
  return clamp(g, 0.3, 4.5);
}
function loveTick(S, lines) {
  const L = S.love; const nm = JH.relNm(S, 'love'); const pl = S.plan || [];
  const dated = pl.indexOf('date') >= 0 || pl.indexOf('friends') >= 0;
  // 썸: 만날 시간을 안 내면 흐지부지된다
  if (L.st === 'met') {
    if (dated) { L.neglect = 0; return; }
    L.neglect++; S.rel.love = Math.max(0, S.rel.love - 1.5);
    if (L.neglect >= 3 || S.rel.love <= 0) { lines.push(nm + '과의 썸은 연락이 뜸해지다 흐지부지 끝났다. 바빴다는 말밖에 할 말이 없다.'); loveSet(S, 'none'); S.mp -= 2; }
    else if (L.neglect === 2) lines.push(nm + '과 연락이 뜸해졌다. 이대로면 흐지부지될 것 같다.');
    return;
  }
  if (!G.isLove(S)) return;
  if (dated) { L.neglect = 0; S.mp += 2; }
  else { L.neglect++; S.rel.love = Math.max(0, S.rel.love - 1.0); S.mp -= 1; if (L.neglect === 1) lines.push(nm + '과 만날 시간을 못 냈다. 연락이 뜸해지는 게 느껴진다.'); }
  S.cash -= 2;
  if (S.P.hire) { S.mp -= 1; lines.push('취업 준비로 마음이 바쁜 시즌이라 연애에 쓸 힘이 모자란다.'); }
  if (L.st === 'dating') {
    if (L.neglect >= 3) { L.neglect = 0; S.delayed.push({ id: 'love_cold', at: S.pc }); }
    else if (S.rel.love < 2 && !S.delayed.some((d) => d.id === 'breakup')) S.delayed.push({ id: 'breakup', at: S.pc });
  }
}
TASK.settle = function (S) {
  const p = S.P; const before = snap(S); const lines = []; let tuition = null, tg = null;
  const fam = FAM[S.fam];
  if (p.k === 't' && p.half === 2) {
    tg = termGpa(S); S.gpas.push(tg); calcGpa(S);
    const sch = tg >= 3.8 ? 0.7 : tg >= 3.3 ? 0.35 : 0; const bill = 300 * (1 - sch); const par = bill * fam.par; const me = bill - par;
    S.debt += me; tuition = { bill: Math.round(bill), sch, parents: Math.round(par), loan: Math.round(me) };
  } else if (p.k === 't') {
    const g = clamp(0.45 * S.gpaPrior + 0.55 * (2.2 + 0.13 * (S.pstudy + 2) + 0.005 * S.st.major), 0.3, 4.2);
    lines.push('중간고사를 치렀다. 지금 느낌으로는 학점 ' + g.toFixed(1) + ' 안팎. 후반 공부에 따라 달라진다.');
  }
  const allow = p.k === 't' ? fam.allow * TF.allowT : p.k === 'v' ? fam.allow * 0.5 : p.k === 'leave' ? fam.allow * TF.allowL : fam.allow * 0.3;
  const live = HOME[S.home].live * (p.k === 'v' ? 0.7 : p.k === 't' || p.k === 'leave' ? TF.liveT : 1);
  S.cash += allow - live;
  S.hp += p.k === 't' ? TF.hpT : p.k === 'leave' ? 12 : 15; S.mp += p.k === 'leave' ? 6 : TF.mpT;
  if (S.home === 'home' && p.k === 't') { S.hp -= 2; S.mp -= 1; }
  if (S.debt > 1500 && (p.k !== 't' || p.half === 2)) S.mp -= S.debt > 2500 ? 4 : 2;
  if (p.k === 'post' && !S.flags.defer) { S.hire.gap++; S.mp -= 1 + S.hire.gap; }
  else if (p.k === 'post') { S.mp -= 1; }
  loveTick(S, lines);
  if (S.cash < 0) { S.debt += -S.cash; S.cash = 0; S.mp -= 3; lines.push('카드값이 밀려 빚이 늘었다.'); }
  else if (S.cash > 250 && S.debt > 0) { const r = Math.min(S.debt, S.cash - 150); S.cash -= r; S.debt -= r; lines.push('여윳돈으로 빚을 ' + Math.round(r) + '만원 갚았다.'); }
  // 인턴 평가
  if (S.plan && S.plan.indexOf('intern_conv') >= 0) {
    const sc = S.flags.int_score == null ? 0.5 : S.flags.int_score;
    if (rnd(S) < 0.25 + S.st.exp / 160 + sc * 0.25 - (S.hp < 30 ? 0.15 : 0) + (S.tags.intern_conv > 1 ? 0.05 : 0)) { if (!S.flags.conv_ok) { S.flags.conv_ok = 1; S.flags.conv_co = pick(S, JH.COMPANY.big.concat(JH.COMPANY.mid)); S.flags.conv_sal = JH.COMPANY.big.indexOf(S.flags.conv_co) >= 0 ? 4800 : 3700; lines.push('인턴 평가가 좋았다. 정규직 전환 이야기가 오갔다.'); } }
    S.flags.int_score = null;
  }
  // 능력치 감쇠
  for (const k of SK) {
    const v = S.st[k]; const used = S.touched[k];
    let dec = 0; if (v < 14) continue;
    if (k === 'lang' || k === 'code' || k === 'ai' || k === 'exam') dec = used ? 0.3 : 1.0 + v * 0.02;
    else if (k === 'major') dec = used ? 0 : 0.6 + v * 0.01;
    else if (k === 'soc' || k === 'idea') dec = used ? 0 : 0.4 + v * 0.008;
    if (dec) S.st[k] = Math.max(0, v - dec);
  }
  vit(S);
  S.cur = null;
  pushFront(S, [{ t: 'sum', label: p.label, part: p.part, kind: p.k, half: p.half, gpa: tg, gpaAll: S.gpa, tuition, lines, d: diff(before, S), hp: S.hp, mp: S.mp, cash: Math.round(S.cash), debt: Math.round(S.debt), allow: Math.round(allow), live: Math.round(live) }]);
};
TASK.next = function (S) {
  S.pc++; S.i++;
  if (S.i >= S.sched.length) { endFail(S); return; }
  const np = S.sched[S.i];
  if (np.k === 'post' && S.flags.defer && np.label.indexOf('유예') < 0) { np.label = '졸업 유예 중 · ' + (np.tn === 9 ? '상반기' : '하반기'); np.base = '졸업 유예'; }
  begin(S); S.cur = null;
};

// ---------- 인물 보너스: 채용 시즌에 '그때 그 일이 돌아왔다'
G.returns = function (S) {
  const out = [];
  JH.RETURNS.forEach((r) => { let ok = false; try { ok = r.ok(S); } catch (e) { ok = false; } if (ok) out.push({ k: r.k, text: r.text(S), bonus: r.bonus(S) || {}, int: r.int ? r.int(S) : 0, mp: r.mp || 0 }); });
  return out;
};
function retBonus(S, id) { let t = 0; G.returns(S).forEach((r) => { t += (r.bonus[id] || 0) + (r.bonus.all || 0); }); return t; }
function retInt(S) { let t = 0; G.returns(S).forEach((r) => { t += r.int || 0; }); return t; }

// ---------- 채용
// 관심 직무에 맞는 경험이 얼마나 쌓였나 (0~12)
G.jobFit = function (S) {
  const J = JH.JOBS[S.job]; if (!J || S.job === 'none') return 0;
  let t = 0; J.tg.forEach((k) => { t += Math.min(2, S.tags[k] || 0) * 1.6; });
  let s = 0; J.st.forEach((k) => { s += S.st[k] || 0; }); s /= Math.max(1, J.st.length);
  t += s / 12 + Math.min(2, S.tags.job_explore || 0) * 0.8;
  return Math.min(12, t);
};
// 희망 초봉이 높을수록 같은 범주 안에서도 더 센 회사를 노리게 된다(기준이 오른다)
G.thrEff = function (S, id) {
  const T0 = JH.TRACKS[id]; let t = T0.thr;
  if (T0.sal) { const lo = T0.sal[0], hi = T0.sal[1]; t += (T0.spread == null ? 8 : T0.spread) * clamp((S.want - lo) / (hi - lo), 0, 1) - (S.want < lo ? 2 : 0); }
  if (S.hr && S.hr.roll || (S.cur && S.cur.roll)) t += 3;   // 수시는 경력자(중고신입)와도 겨룬다
  return t + (JH.THR_ADJ || 0);
};
G.salFor = function (S, id) { const T0 = JH.TRACKS[id]; if (!T0 || !T0.sal) return null; return Math.round(clamp(S.want, T0.sal[0], T0.sal[1]) / 10) * 10; };
G.fitParts = function (S, id) {
  const T0 = JH.TRACKS[id]; const sch = JH.SCHOOL[S.spec && S.spec.school] || JH.SCHOOL.metro;
  const v = Object.assign({}, S.st, { g: S.gpa / 4.5 * 100, ca: Math.max(S.st.code, S.st.ai * 0.9), sch: sch.v });
  let base = 0; for (const k in T0.w) base += T0.w[k] * (v[k] || 0);
  const jf = G.jobFit(S); const jobOk = T0.jobs.indexOf(S.job) >= 0;
  const job = S.job === 'none' ? -1 : jobOk ? jf * 0.8 : -2;
  const indOk = T0.ind.indexOf(S.ind) >= 0;
  const ind = indOk ? 1.5 + Math.min(3, S.tags.ind_study || 0) * 0.8 : Math.min(2, S.tags.ind_study || 0) * 0.3;
  let extra = 0;
  if (sch.local && (id === 'pub' || id === 'pubinst')) extra += 4;      // 비수도권 공공기관 지역인재 35% 의무채용
  if (sch.college && (id === 'mfg' || id === 'hosp' || id === 'small')) extra += 3;
  const eco = S.hire.ecoInd ? (T0.ind.indexOf(S.hire.ecoInd) >= 0 ? S.hire.eco || 0 : 0) : (S.hire.eco || 0);
  let pen = 0;
  if (S.P.k === 'post') pen += Math.min(6, S.hire.gap * 2) * (S.tags.gap_story ? 0.4 : 1);
  if (S.mp < 25) pen += 3;
  return { base, bonus: T0.bonus(S), job, jobOk, ind, indOk, extra, eco, ret: (S.P.hire ? retBonus(S, id) : 0), pen };
};
G.fit = function (S, id) { const p = G.fitParts(S, id); return p.base + p.bonus + p.job + p.ind + p.extra + p.eco + p.ret - p.pen; };
G.tier = function (S, id) { const d = G.fit(S, id) - G.thrEff(S, id); return d >= 6 ? '안정' : d >= -4 ? '적정' : d >= -14 ? '도전' : '무모'; };
// 이번 시즌에 공고가 열린 범주. 공무원 필기는 1년에 한 번, 대기업 공채는 겨울에 없음, 나머지는 시즌마다 일부가 닫힌다
G.openNow = function (S, roll) {
  const round = roll ? 'r' : S.P.hire; const out = {};
  JH.TRACK_ORDER.forEach((id) => {
    const T0 = JH.TRACKS[id];
    if (roll && !T0.roll) { out[id] = '수시 공고 없음'; return; }
    if (!roll && T0.season && T0.season.indexOf(round) < 0) { out[id] = T0.seasonWhy || '이번 시즌 공고 없음'; return; }
    if (T0.always || T0.grp === 'alt') return;
    if (rnd(S) < (roll ? 0.35 : 0.2)) out[id] = '이번 시즌 공고 없음';
  });
  return out;
};
G.hireOptions = function (S, roll, closed) {
  closed = closed || {};
  return JH.TRACK_ORDER.filter((id) => !roll || JH.TRACKS[id].roll).map((id) => {
    const T0 = JH.TRACKS[id]; const lock = closed[id] || (T0.lock ? T0.lock(S) : null); const sal = G.salFor(S, id);
    return { id, n: T0.n, i: T0.i, grp: T0.grp, lock, tier: lock ? null : G.tier(S, id), cost: T0.cost, sal, band: T0.sal, low: !!(T0.sal && T0.sal[1] < S.want), comp: T0.comp, sees: T0.sees, jobOk: T0.jobs.indexOf(S.job) >= 0, indOk: T0.ind.indexOf(S.ind) >= 0 };
  });
};
TASK.hire = function (S, it) {
  const roll = !!(it && it.roll);
  S.hire.rounds++;
  const ret = roll ? [] : G.returns(S); let mp = 0; ret.forEach((r) => { mp += r.mp || 0; }); if (mp) { S.mp += mp; vit(S); }
  pushFront(S, [{ t: 'hire_pick', news: roll ? null : S.news, round: roll ? 'r' : S.P.hire, roll, last: !roll && !!S.P.last, opts: G.hireOptions(S, roll, G.openNow(S, roll)), max: roll ? 2 : 3, conv: !roll && S.flags.conv_ok ? S.flags.conv_co : null, returns: ret.map((r) => ({ k: r.k, text: r.text })) }]);
};
G.hirePick = function (S, ids) {
  const c = S.cur; ids = ids.slice(0, c && c.max ? c.max : 3);
  c.picked = ids.slice();
  const coFor = (id) => (id === 'big' && JH.BIG_BY_IND[S.ind] && rnd(S) < 0.7 ? JH.BIG_BY_IND[S.ind] : JH.COMPANY[id] ? pick(S, JH.COMPANY[id]) : null);
  const apps = ids.map((id) => ({ id, co: coFor(id), sal: G.salFor(S, id), alive: true, log: [], need: JH.TRACK_POOL[id] ? shuffle(S, JH.TRACK_POOL[id]).slice(0, 2) : [] }));
  let spend = 0; apps.forEach((a) => { spend += JH.TRACKS[a.id].cost; });
  S.cash -= spend; S.hp -= apps.length * 2; S.mp -= apps.length; vit(S);
  const stages = []; ['doc', 'exam', 'test', 'task', 'int', 'launch'].forEach((s) => { if (apps.some((a) => JH.TRACKS[a.id].st.indexOf(s) >= 0)) stages.push(s); });
  S.hr = { apps, stages, si: 0, scores: {}, convUsed: false, roll: !!(c && c.roll) };
  S.queue = [{ task: 'hstage' }, { task: 'hoffers' }].concat(S.queue);
};
const STAGE_NAME = { doc: '서류', exam: '필기시험', test: '인적성·필기', task: '직무 과제', int: '면접', launch: '결과' };
const STAGE_MINI = { doc: 'essay', exam: 'aptitude', task: 'coding', int: 'interview' };
const CUTOFF = { 1: 0.34, 2: 0.4, 3: 0.5 };
TASK.hstage = function (S) {
  const h = S.hr; if (!h) return;
  while (h.si < h.stages.length) {
    const s = h.stages[h.si]; const alive = h.apps.filter((a) => a.alive && JH.TRACKS[a.id].st.indexOf(s) >= 0);
    if (!alive.length) { h.si++; continue; }
    let kind = STAGE_MINI[s];
    if (s === 'test') kind = alive.some((a) => JH.TRACKS[a.id].aiTest) && rnd(S) < 0.5 ? 'memory' : 'aptitude';
    if (s === 'launch') { resolveStage(S, { stage: 'launch' }, 0.5); return; }
    const level = Math.max.apply(null, alive.map((a) => JH.TRACKS[a.id].apt || 1));
    const f0 = JH.TRACKS[alive[0].id].focus; const focus = f0 && alive.every((a) => JH.TRACKS[a.id].focus && JH.TRACKS[a.id].focus.join() === f0.join()) ? f0 : null;
    const intro = { doc: '서류를 쓰는 시간이다. 공고를 읽고 어떤 경험을 어떤 순서로 쓸지 고르자.', exam: '필기시험장. 시계가 크게 걸려 있다.', test: kind === 'memory' ? 'AI 역량검사 화면이 열렸다. 순서를 기억하자.' : '인적성 검사지가 돌았다. 시계가 먼저 보인다.', task: '코딩 테스트 화면이 켜졌다. 제한 시간은 짧다.', int: '면접실 문이 열린다. 화면 속 시계가 돌아간다.' }[s];
    const data = G.mini(S, kind, { apps: alive, level, focus, stage: s }); let intr = intro;
    if (s === 'int' && rnd(S) < 0.4) { data.ai = true; data.time = Math.max(10, data.time - 2); intr = 'AI 면접이다. 카메라 속 면접관은 표정이 없다. 제한 시간 안에 답하자.'; }
    if (kind === 'aptitude') intr += ' (' + ['', '기초', '중간', '어려움'][level] + ' 난이도 · ' + data.qs.length + '문제)';
    pushFront(S, [{ t: 'mini', kind, cb: 'hMini', stage: s, level: kind === 'aptitude' ? level : 0, title: STAGE_NAME[s] + (data.ai ? ' (AI 면접)' : '') + ' - ' + MINI_TITLE[kind], intro: intr, data }]);
    return;
  }
};
function passP(fit, thr) { return 1 / (1 + Math.exp(-((fit - thr) / 7 + (JH.PASS_OFF == null ? 0 : JH.PASS_OFF)))); }
function resolveStage(S, c, score, mode, extra) {
  const h = S.hr; const s = c.stage; const lines = []; let extraNote = null;
  const alive = h.apps.filter((a) => a.alive && JH.TRACKS[a.id].st.indexOf(s) >= 0);
  const prep = Math.min(3, S.tags.interview_prep || 0);
  let flag = null, flagDrop = 0;
  const per = {};
  if (s === 'doc') {
    if (mode === 'raw' && rnd(S) < 0.45) { flag = 'AI로 쓴 티가 난다는 평가가 붙었다.'; flagDrop = 0.3; }
    else if (mode === 'edit' && S.st.ai < 25 && rnd(S) < 0.12) { flag = '손질이 어설픈 AI 문장이 걸렸다.'; flagDrop = 0.15; }
    h.scores.doc = score; extraNote = flag || (extra && extra.note) || null;
    if (extra && extra.mix) extraNote = (flag ? flag + ' ' : '') + extra.mix;
  } else { h.scores[s] = score; if (extra && extra.note) extraNote = extra.note; }
  const cut = c.level ? CUTOFF[c.level] : 0;
  for (const a of alive) {
    const T0 = JH.TRACKS[a.id]; let fit = G.fit(S, a.id); let ok;
    const jobOk = T0.jobs.indexOf(S.job) >= 0;
    if (s === 'doc') { const sc = clamp(((extra && extra.perApp && extra.perApp[a.id] != null) ? extra.perApp[a.id] : score) - flagDrop, 0, 1); fit += (sc - 0.5) * 28 + prep * 1.0 + Math.min(2, S.tags.essay_fb || 0) * 1.2 + (jobOk ? G.jobFit(S) * 0.3 : 0); if ((a.id === 'pub' || a.id === 'pubinst') && mode === 'raw') fit -= 5; per[a.id] = sc; }
    else if (s === 'exam') fit += (score - 0.5) * 32;
    else if (s === 'test') fit += (score - 0.5) * 36;
    else if (s === 'task') fit += (score - 0.5) * 26;
    else if (s === 'int') { fit += (score - 0.5) * 38 + (S.st.soc - 40) * 0.1 + prep * 1.2 + retInt(S) + (jobOk ? G.jobFit(S) * 0.3 : 0); if (S.P.k === 'post' && S.hire.gap > 0 && !S.tags.gap_story) fit -= 2; }
    else if (s === 'launch') { const t = a.id === 'found' ? 49 : 40; ok = rnd(S) < passP(fit, t) * (a.id === 'found' ? 0.75 : 0.85); }
    let cutFail = false;
    if (s !== 'launch') { cutFail = cut && score < cut && (s === 'test' || s === 'exam'); ok = !cutFail && rnd(S) < passP(fit, G.thrEff(S, a.id)); }
    a.alive = ok;
    const nm = (a.co ? a.co + ' ' : '') + '(' + T0.n + ')';
    a.log.push(STAGE_NAME[s] + (ok ? ' 통과' : ' 탈락'));
    lines.push({ ok, id: a.id, text: T0.i + ' ' + nm + ' ' + STAGE_NAME[s] + (s === 'launch' ? (ok ? ' 성공' : ' 실패') : (ok ? ' 합격' : ' 불합격')) + (cutFail ? ' (과락)' : '') });
    if (!ok) { S.hire.fails++; S.mp -= 2; }
  }
  vit(S); h.si++;
  const res = { lines, note: extraNote, stage: s, score, per };
  if (s === 'launch') pushFront(S, [{ t: 'hire_res', res }, { task: 'hstage' }]);
  else { S.cur.res = res; pushFront(S, [{ task: 'hstage' }]); }
}
TASK.hoffers = function (S) {
  const h = S.hr; if (!h) return;
  const offers = []; h.apps.forEach((a) => { if (a.alive) offers.push({ id: a.id, co: a.co, n: JH.TRACKS[a.id].n, i: JH.TRACKS[a.id].i, sal: a.sal, low: a.sal != null && a.sal < S.want }); });
  if (!h.roll && S.flags.conv_ok && !S.flags.conv_done) { const sal = S.flags.conv_sal || 4000; offers.push({ id: 'intern', co: S.flags.conv_co, n: '인턴 정규직 전환', i: '🪪', sal, low: sal < S.want }); S.flags.conv_done = 1; }
  S.hr = null;
  if (offers.length) { pushFront(S, [{ t: 'offer', offers, want: S.want, last: !h.roll && !!S.P.last, roll: h.roll, res: null }]); }
  else if (h.apps.length) { pushFront(S, [{ t: 'note', text: h.roll ? '수시 지원 결과가 왔다. 이번에는 닿지 않았다. 공고는 또 올라온다.' : '이번 시즌에는 합격 소식이 없었다. 다음 일정으로 마음을 다잡는다.', e: '📭' }]); }
};
G.offerPick = function (S, idx) {
  const c = S.cur;
  if (idx == null || idx < 0) {
    c.res = { text: '이번 제안은 정중히 거절했다. 다음 기회를 본다.' };
    if (c.last) endFail(S);
    return;
  }
  const o = c.offers[idx];
  let text = o.i + ' ' + (o.co || o.n) + '에 합류하기로 했다.' + (o.sal ? ' 첫 연봉은 약 ' + o.sal.toLocaleString() + '만 원.' : '');
  if (o.low) { S.mp -= 4; S.flags.lowpay = 1; vit(S); text += ' 희망보다 낮지만 첫 경력으로 삼기로 했다.'; }
  c.res = { text, accepted: o };
  S.accepted = o; S.queue = []; S.ending = o.id; S.endCo = o.co; S.endSal = o.sal || null;
  // 합격 소식을 연인과 나누는 자리(연애를 이어 온 판에서만)
  const pe = JH.EV.love_promise;
  if (pe && pe.cond(S)) S.queue = [mkEvent(S, pe)];
};
function endFail(S) {
  S.queue = [];
  const t = S.tags;
  if (S.love.st === 'engaged' && JH.relLv(S, 'love') >= 3) S.ending = 'wed';
  else if (S.mp <= 30 || (t.burnout || 0) >= 2) S.ending = 'rest';
  else if ((t.family_shop || 0) >= 4) S.ending = 'family';
  else if ((t.craft || 0) >= 2 || (t.travel || 0) + (t.game || 0) * 0.5 >= 5) S.ending = 'other';
  else S.ending = 'retry';
}

// ---------- 미니게임 데이터
// 자소서: 내 경험 카드
function essayCards(S) {
  const out = [];
  for (const k in JH.TAGCARD) { const n = S.tags[k] || 0; if (n > 0) { const c = JH.TAGCARD[k]; out.push({ tag: k, label: c[0], comps: c[1].slice(), len: c[2], cnt: n }); } }
  if (S.gpa >= 3.6) out.push({ tag: 'f_gpa', label: '학점 관리', comps: ['끈기', '분석'], len: 120, cnt: 1, weak: 0 });
  JH.CARD_FALLBACK.forEach((f) => out.push(Object.assign({ cnt: 1 }, f)));
  return out.slice(0, 9);
}
function cardQ(c, qd, app) {
  const m = c.comps.some((x) => qd.want.indexOf(x) >= 0) ? 1 : 0.25;
  const j = app && app.need && app.need.length ? (c.comps.some((x) => app.need.indexOf(x) >= 0) ? 1 : 0.3) : 0.65;
  let v = 0.55 * m + 0.45 * j;
  if (c.weak) v *= 0.9; else v *= 1 + Math.min(0.15, (c.cnt - 1) * 0.07);
  return Math.min(1, v);
}
// picks: 문항마다 고른 카드 tag 배열(최대 2, 순서가 곧 쓰는 순서)
G.essayScore = function (S, d, picks, mode) {
  const byTag = {}; d.cards.forEach((c) => { byTag[c.tag] = c; });
  const per = {}; let sumAll = 0; let notes = [];
  const apps = d.apps && d.apps.length ? d.apps : [{ id: 'x', need: [] }];
  const aiBase = 0.42 + S.st.ai / 250;
  apps.forEach((app) => {
    const used = {}; let tot = 0;
    d.qs.forEach((qd, qi) => {
      const pk = (picks[qi] || []).map((t) => byTag[t]).filter(Boolean);
      let sc;
      if (!pk.length) sc = 0.15;
      else {
        let len = 0; pk.forEach((c) => { len += c.len; });
        const f = pk.map((c, i) => { let v = cardQ(c, qd, app); if (used[c.tag]) v *= 0.5; return v; });
        if (pk.length === 1) sc = f[0] * 0.9;
        else { const cov = new Set(pk[0].comps.concat(pk[1].comps)); const syn = qd.want.some((w) => cov.has(w)) && pk[0].comps.join() !== pk[1].comps.join() ? 0.04 : 0; sc = 0.65 * f[0] + 0.35 * f[1] + syn; }
        if (mode !== 'edit' && len > qd.limit) sc *= 0.5;
        pk.forEach((c) => { used[c.tag] = 1; });
      }
      tot += Math.min(1, sc);
    });
    let s = tot / d.qs.length;
    if (mode === 'edit') s = 0.5 * s + 0.5 * aiBase;
    per[app.id] = s; sumAll += s;
  });
  if (mode === 'raw') { const base = 0.36 + 0.08 * rnd(S); apps.forEach((a) => { per[a.id] = base; }); sumAll = base * apps.length; }
  // 서로 다른 직무인데 한 글로 냈을 때 '돌려쓰기' 표시
  let mix = null;
  if (apps.length >= 2 && mode !== 'raw') { const vals = apps.map((a) => per[a.id]); if (Math.max.apply(null, vals) - Math.min.apply(null, vals) >= 0.14) mix = '같은 글을 여러 곳에 냈더니, 한 곳에는 잘 맞고 다른 곳에는 덜 맞았다.'; }
  return { score: sumAll / apps.length, perApp: per, mix };
};
function essayData(S, ctx) {
  const apps = (ctx.apps || []).map((a) => ({ id: a.id, co: a.co, need: a.need || [], n: JH.TRACKS[a.id] ? JH.TRACKS[a.id].n : '연습' }));
  const d = { kind: 'essay', modes: true, apps, cards: essayCards(S), qs: shuffle(S, JH.ESSAY_Q).slice(0, 3) };
  d.calc = function (picks, mode) { return G.essayScore(S, d, picks, mode); };
  return d;
}
// 면접: 질문 4개(인성·직무·상황·압박) + 꼬리 질문 한 번
function ivOpt(S, o) {
  let q = o.q, ev = o.q, claim = null;
  if (o.tag) { const has = o.tag.some((k) => (S.tags[k] || 0) > 0); if (has) { claim = 'real'; ev = o.q * 0.95; } else { claim = 'bluff'; q = 0.4; ev = 0.22; } }
  else if (o.st) { if (S.st[o.st[0]] >= o.st[1]) { q = o.q; ev = o.q; } else { q = o.q * 0.45; ev = q; } }
  return { t: o.t, q, ev, claim, lab: o.lab || '', hasTag: !!o.tag, hasSt: !!o.st };
}
function ivFu(S, kind, lab) {
  const F = JH.IVFU[kind];
  const o = F.o.map((x) => { const r = ivOpt(S, x); const out = { t: r.t, q: r.q, k: x.k || '' }; if (x.k === 'pivot' && (S.tags.project || S.tags.contest || S.tags.parttime || S.tags.intern)) out.q = 0.5; return out; });
  return { q: F.q(lab), opts: shuffle(S, o) };
}
function ivQuestion(S, qd) {
  const all = qd.o.map((o) => ivOpt(S, o));
  const real = all.filter((x) => x.claim === 'real'), bl = all.filter((x) => x.claim === 'bluff'), st = all.filter((x) => x.hasSt), gen = all.filter((x) => !x.hasTag && !x.hasSt);
  const out = [];
  if (real.length) out.push(pick(S, real));
  if (bl.length) out.push(pick(S, bl));
  if (st.length) out.push(pick(S, st));
  const genHi = gen.filter((x) => x.q >= 0.3); if (genHi.length) out.push(pick(S, genHi));
  while (out.length < 4) { const rest = all.filter((x) => out.indexOf(x) < 0); if (!rest.length) break; out.push(pick(S, rest)); }
  const opts = shuffle(S, out.slice(0, 4)).map((x) => { x.fu = x.claim === 'real' ? ivFu(S, 'real', x.lab) : x.claim === 'bluff' ? ivFu(S, 'bluff', x.lab) : null; return x; });
  return { k: qd.k, q: qd.q, opts };
}
function interviewData(S, ctx) {
  const by = (k) => JH.IVQ.filter((x) => x.k === k);
  const gapNow = S.P.k === 'post' && S.hire.gap > 0;
  const qs = [pick(S, by('인성')), pick(S, by('직무')), pick(S, by('상황')), gapNow ? JH.IVGAP : pick(S, by('압박'))];
  const order = shuffle(S, qs.slice(0, 3)); order.push(qs[3]);
  const big = ctx.level >= 3;
  const mine = []; for (const k in JH.TAGCARD) { if ((S.tags[k] || 0) > 0) mine.push(JH.TAGCARD[k][0]); }
  const top = SK.map((k) => [k, S.st[k]]).sort((a, b) => b[1] - a[1]).slice(0, 3).map((x) => JH.STATS.filter((t) => t[0] === x[0])[0][1] + ' ' + Math.round(x[1]));
  return { kind: 'interview', time: big ? 13 : 15, qs: order.map((qd) => ivQuestion(S, qd)), gen: ivFu(S, 'gen', ''), mine: mine.slice(0, 7), top };
}
// 면접 점수: answers = { picks:[opt|null x4], fuAt: 꼬리 질문이 붙은 질문 번호(-1이면 마지막에 일반 꼬리 질문), fu: 고른 꼬리 답 | null }
G.ivScore = function (d, a) {
  let tot = 0; const map = { honest: 0.4, fab: 0, evade: 0.1, pivot: 0.25 };
  let caught = false;
  a.picks.forEach((o, i) => { let q = o ? o.q : 0; if (o && i === a.fuAt && o.claim === 'bluff' && a.fu) { q = map[a.fu.k] != null ? map[a.fu.k] : 0.25; if (a.fu.k === 'fab' || a.fu.k === 'evade') caught = true; } tot += q; });
  const fq = a.fu ? a.fu.q : 0; tot += 1.5 * fq;
  let sc = tot / 5.5; if (a.fu && a.fu.k === 'fab') sc -= 0.06;
  return { score: clamp(sc, 0, 1), caught };
};
function pickApt(S, ctx) {
  const level = Math.max(1, Math.min(3, ctx.level || 1));
  const n = ctx.practice ? 3 : level >= 3 ? 5 : level === 2 ? (ctx.focus ? 5 : 4) : 3;
  const qs = JH.QG.make(() => rnd(S), level, n, ctx.focus);
  const hints = Math.min(3, Math.floor(S.st.exam / 25));
  return { kind: 'aptitude', level, qs, hints, tmul: 1 + Math.min(0.3, S.st.exam / 250) };
}
function pickCode(S, n) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const type = Math.floor(rnd(S) * 3); let q, ans;
    if (type === 0) { const N = 3 + Math.floor(rnd(S) * 3), K = 2 + Math.floor(rnd(S) * 3); q = 'total = 0\nfor i in range(1, ' + (N + 1) + '):\n  total += i * ' + K + '\nprint(total)'; ans = K * N * (N + 1) / 2; }
    else if (type === 1) { const A = 3 + Math.floor(rnd(S) * 9), M = 2 + Math.floor(rnd(S) * 3), R = A % M; const hit = rnd(S) < 0.5; const Rr = hit ? R : (R + 1) % M; q = 'x = ' + A + '\nif x % ' + M + ' == ' + Rr + ':\n  x = x * 2\nelse:\n  x = x + 3\nprint(x)'; ans = A % M === Rr ? A * 2 : A + 3; }
    else { const L = [0, 1, 2, 3, 4].map(() => 1 + Math.floor(rnd(S) * 8)); const i = Math.floor(rnd(S) * 5), j = Math.floor(rnd(S) * 5); q = 'a = [' + L.join(', ') + ']\nprint(a[' + i + '] + a[' + j + '])'; ans = L[i] + L[j]; }
    const set = new Set([ans]); while (set.size < 4) set.add(Math.max(0, ans + Math.floor(rnd(S) * 9) - 4 || ans + 5));
    const opts = shuffle(S, Array.from(set));
    out.push({ q, opts: opts.map(String), ans: opts.indexOf(ans) });
  }
  return out;
}
G.mini = function (S, kind, ctx) {
  ctx = ctx || {};
  if (kind === 'essay') return essayData(S, ctx);
  if (kind === 'interview') return interviewData(S, ctx);
  if (kind === 'aptitude') return pickApt(S, ctx);
  if (kind === 'coding') return { kind, time: 25, qs: pickCode(S, 3), tmul: 1 + Math.min(0.3, S.st.code / 250) };
  if (kind === 'memory') { const pool = ['🔺', '🔵', '⭐', '🟩', '🔶', '💜', '⬛', '❤️']; return { kind, pool, seqs: [4, 5].map((n) => shuffle(S, pool).slice(0, n)) }; }
  if (kind === 'timing') return { kind, rounds: 3, width: 0.22 + Math.min(0.1, S.hp / 1000), speed: 0.9 + rnd(S) * 0.5 };
  throw new Error('mini ' + kind);
};
// 봇이 미니게임을 푸는 방식. skill = 집중해서 제대로 푸는 정도(0이면 아무 생각 없이 누르기)
G.botMini = function (S, data, skill) {
  const k = data.kind; let tot = 0, n = 0;
  if (k === 'essay') {
    const mode = skill < 0.1 ? pick(S, ['own', 'edit', 'raw']) : (S.st.ai >= 25 && rnd(S) < 0.6 ? 'edit' : 'own');
    const picks = data.qs.map((qd) => {
      const sc = data.cards.map((c) => { let v = 0; (data.apps.length ? data.apps : [{ need: [] }]).forEach((a) => { v += cardQ(c, qd, a); }); return { c, v }; }).sort((a, b) => b.v - a.v);
      const one = rnd(S) < skill ? sc[0] : pick(S, sc);
      const out = [one.c.tag];
      if (mode === 'own' && rnd(S) < skill * 0.8) { const two = sc.find((x) => x.c.tag !== one.c.tag && one.c.len + x.c.len <= qd.limit); if (two) out.push(two.c.tag); }
      if (mode === 'own' && one.c.len > qd.limit) return [];
      return out;
    });
    const r = G.essayScore(S, data, picks, mode);
    return { score: r.score, mode, extra: { perApp: r.perApp, mix: r.mix } };
  }
  if (k === 'interview') {
    const picks = []; let fuAt = -1, fu = null;
    data.qs.forEach((qd, i) => {
      const best = qd.opts.reduce((b, o) => (o.ev > b.ev ? o : b), qd.opts[0]);
      const o = rnd(S) < skill ? best : pick(S, qd.opts); picks.push(o);
      if (fu === null && o.fu) { fuAt = i; const bf = o.fu.opts.reduce((b, x) => (x.q > b.q ? x : b), o.fu.opts[0]); fu = rnd(S) < skill ? bf : pick(S, o.fu.opts); }
    });
    if (fu === null) { const bf = data.gen.opts.reduce((b, x) => (x.q > b.q ? x : b), data.gen.opts[0]); fu = rnd(S) < skill ? bf : pick(S, data.gen.opts); }
    const r = G.ivScore(data, { picks, fuAt, fu });
    return { score: r.score };
  }
  if (k === 'aptitude') {
    const lv = data.level || 1; const pen = { seq: 0, fig: 0.04, calc: 0.02, data: 0.06, logic: 0.05 };
    data.qs.forEach((q) => { const p = clamp(skill - 0.06 * (lv - 1) - (pen[q.tp] || 0) + S.st.exam / 500 + (data.hints || 0) * 0.015, 0, 0.97); const ok = rnd(S) < p ? 1 : (rnd(S) < 0.25 ? 1 : 0); tot += ok; n++; });
    return { score: tot / n };
  }
  if (k === 'coding') { data.qs.forEach(() => { const okk = rnd(S) < skill + (S.st.code - 30) / 250 ? 1 : rnd(S) < 0.25 ? 1 : 0; tot += okk; n++; }); return { score: tot / n }; }
  if (k === 'memory') { data.seqs.forEach((s) => { s.forEach(() => { tot += rnd(S) < skill + 0.08 ? 1 : 0.25 * (rnd(S) < 0.5 ? 1 : 0); n++; }); }); return { score: tot / n }; }
  return { score: clamp(skill - 0.05 + (rnd(S) - 0.5) * 0.4, 0, 1) };
};

// ---------- 인물·관계 화면용
G.relView = function (S) {
  return JH.PEOPLE_ORDER.map((k) => {
    const P0 = JH.PEOPLE[k]; const met = !!S.met[k] && (k !== 'love' || S.love.st !== 'none');
    const v = S.rel[k] || 0; const l = JH.relLv(S, k); const th = JH.REL_TH; const next = l >= 4 ? null : th[l];
    let st = '';
    if (k === 'love') st = ({ none: '', met: '만나 보고 있는 사이', dating: '연애 중', engaged: '결혼을 약속한 사이', ex: '헤어진 사이' })[S.love.st] || '';
    return { k, e: P0.e, nm: JH.relNm(S, k), role: P0.role, how: P0.how, intro: P0.intro, met, lv: l, v, next, st, flag: k === 'love' && S.love.st === 'ex' };
  });
};

// ---------- 엔딩 요약
G.topExp = function (S) {
  const t = S.tags;
  if (t.intern_conv) return '채용연계형 인턴 경험'; if (t.contest_win) return '공모전 수상'; if (t.startup_try) return '창업 시도'; if (t.intern) return '인턴 경험';
  if (t.project >= 2) return '프로젝트 경험'; if (t.abroad) return '해외 경험'; if (t.club_lead) return '동아리 임원 경험'; if (t.parttime >= 3) return '현장 경험'; return '꾸준히 쌓은 시간';
};
G.summary = function (S) {
  const out = []; const t = S.tags;
  for (const k in JH.TAGNAME) { const n = t[k] || 0; if (n > 0) out.push(JH.TAGNAME[k](n)); }
  return out;
};
G.endingView = function (S) {
  const E = JH.ENDINGS[S.ending]; S.topExp = G.topExp(S);
  const o = { co: S.endCo || '이 회사', sal: S.endSal };
  const top = SK.map((k) => [k, S.st[k]]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const grp = JH.END_GROUP[S.ending] || 'solo'; const nmL = JH.relNm(S, 'love'); const sub = (s) => s.replace(/\{love\}/g, nmL);
  const people = [];
  JH.PEOPLE_ORDER.forEach((k) => {
    const l = JH.relLv(S, k);
    if (k === 'love') { if (G.isLove(S) && l >= 1) people.push({ k, e: JH.PEOPLE[k].e, nm: nmL, lv: l, line: sub(JH.END_LINES.love[grp]) }); }
    else if (l >= 2) people.push({ k, e: JH.PEOPLE[k].e, nm: JH.PEOPLE[k].who, lv: l, line: JH.END_LINES[k][grp] });
  });
  people.sort((a, b) => b.lv - a.lv);
  let epi = null;
  if (S.love.st === 'engaged' && JH.relLv(S, 'love') >= 3) epi = { marry: true, text: sub(JH.MARRY[S.ending === 'wed' ? 'wed' : grp]) };
  else if (S.love.st === 'dating' && JH.relLv(S, 'love') >= 3) epi = { marry: false, text: sub(JH.DATING_END) };
  else if (S.love.st === 'ex' && (S.love.exes || 0) > 0 && S.flags.ever_dated) epi = { marry: false, text: sub(JH.END_EX) };
  const lb = S.lb && JH.lbLine(S.lb) ? { line: JH.lbLine(S.lb), echoes: (JH.LB_ECHO || []).filter((x) => S.seen[x.id]).map((x) => x.t).concat(S.flags.lb_ref ? ['그 선배가 내부 추천을 넣어 줬다'] : []) } : null;
  return { lb, id: S.ending, n: E.n, e: E.e, body: E.body(S, o), hint: E.hint, summary: G.summary(S), top, gpa: S.gpa, cash: Math.round(S.cash), debt: Math.round(S.debt), hist: S.used, people: people.slice(0, 3), epi,
    sal: S.endSal || null, want: S.spec ? JH.wantN(S.spec.want) : '', job: JH.JOBS[S.job] ? JH.JOBS[S.job].n : '', ind: JH.INDS[S.ind] || '', spec: S.spec ? JH.specLine(S.spec) : '', lowpay: !!S.flags.lowpay };
};
G.load = function (S) {
  S.P = S.sched[S.i]; S.cur = { t: 'plan' }; S.queue = [];
  S.rel = Object.assign({ rival: 0, senior: 0, prof: 0, boss: 0, love: 0 }, S.rel || {}); S.met = S.met || {};
  S.love = Object.assign({ st: 'none', name: null, via: null, neglect: 0, exes: 0 }, S.love || {});
  S.flags = S.flags || {}; S.tags = S.tags || {}; S.seen = S.seen || {}; S.delayed = S.delayed || []; S.used = S.used || {}; S.hist = S.hist || [];
  S.hire = Object.assign({ fails: 0, eco: 0, rounds: 0, gap: 0 }, S.hire || {});
  if (!S.spec) S.spec = JH.specDefault();
  if (S.gpaPrior == null) S.gpaPrior = S.gpa || 3.0;
  if (!S.job) S.job = 'none'; if (!S.ind) S.ind = 'any'; if (!S.want) S.want = JH.wantV(S.spec.want);
  return S;
};
G.maxStat = (S) => Math.max.apply(null, SK.map((k) => S.st[k]));
G.SK = SK;
G.snap = snap;
})();
