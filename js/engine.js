// 엔진: 화면과 무관한 규칙. node(봇)와 브라우저 양쪽에서 같은 코드로 돈다.
(function () {
'use strict';
const JH = globalThis.JH = globalThis.JH || {};
const G = JH.G = {};
const CAP = 100;
const FAM = { high: { allow: 150, par: 1, cash: 120, n: '여유 있는 집' }, mid: { allow: 95, par: 0.5, cash: 70, n: '보통 집' }, low: { allow: 40, par: 0, cash: 20, n: '빠듯한 집' } };
const HOME = { home: { live: 35, n: '본가 통학' }, dorm: { live: 60, n: '기숙사' }, solo: { live: 105, n: '자취방' } };
const MAJOR = { biz: '경영·경제', eng: '공학·IT', hum: '인문·사회', art: '디자인·예체능' };
const SYN = { biz: { soc: 1.12, cert: 1.15, exp: 1.05 }, eng: { code: 1.2, major: 1.1, res: 1.15 }, hum: { lang: 1.15, idea: 1.1, soc: 1.05 }, art: { idea: 1.2, soc: 1.0 } };
G.FAM = FAM; G.HOME = HOME; G.MAJOR = MAJOR;
const SK = ['major', 'lang', 'code', 'ai', 'exp', 'soc', 'idea', 'exam', 'res', 'cert'];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---------- 난수
function rnd(S) { S.rs = (S.rs + 0x6D2B79F5) | 0; let t = Math.imul(S.rs ^ (S.rs >>> 15), 1 | S.rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function pick(S, a) { return a[Math.floor(rnd(S) * a.length)]; }
function shuffle(S, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(S) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
G.rnd = rnd; G.pick = pick; G.shuffle = shuffle;

// ---------- 시작
function buildSched() {
  const L = []; let tn = 0;
  for (let y = 1; y <= 4; y++) for (let h = 0; h < 2; h++) {
    tn++;
    L.push({ k: 't', y, tn, label: y + '학년 ' + (h + 1) + '학기', season: h ? 'fall' : 'spring', slots: 4, hire: tn === 7 ? 1 : tn === 8 ? 2 : 0 });
    L.push({ k: 'v', y, tn, label: y + '학년 ' + (h ? '겨울' : '여름') + '방학', season: h ? 'winter' : 'summer', slots: 4, hire: y === 4 && h === 1 ? 3 : 0 });
  }
  L.push({ k: 'post', y: 5, tn: 9, label: '졸업 후 상반기', season: 'spring', slots: 4, hire: 4 });
  L.push({ k: 'post', y: 5, tn: 10, label: '졸업 후 하반기', season: 'fall', slots: 4, hire: 5, last: true });
  return L;
}
G.newGame = function (o) {
  o = o || {};
  const S = { v: 1, rs: (o.seed == null ? Math.floor(Math.random() * 2 ** 31) : o.seed) | 0, name: o.name || '나', gender: o.gender || 'f', major: o.major || 'biz', fam: o.fam || 'mid', home: o.home || 'dorm' };
  const base = { major: 12, lang: 6, code: 3, ai: 3, exp: 2, soc: 6, idea: 5, exam: 6, res: 1, cert: 0 };
  if (S.major === 'biz') { base.soc += 4; base.exp += 2; }
  if (S.major === 'eng') { base.code += 9; base.ai += 3; base.res += 3; }
  if (S.major === 'hum') { base.lang += 8; base.idea += 3; }
  if (S.major === 'art') { base.idea += 10; base.soc += 2; }
  S.st = base; S.gpa = 3.0; S.gpas = []; S.pstudy = 0;
  S.hp = 82; S.mp = 72; S.cash = FAM[S.fam].cash; S.debt = 0;
  S.tags = {}; S.flags = {}; S.seen = {}; S.delayed = []; S.used = {}; S.hist = [];
  S.sched = buildSched(); S.i = 0; S.pc = 0; S.leaves = 0; S.forced = 0;
  S.hire = { fails: 0, eco: 0, rounds: 0, gap: 0 }; S.hr = null;
  S.queue = []; S.cur = null; S.ending = null; S.touched = {}; S.news = null;
  begin(S);
  S.cur = { t: 'plan' };
  return S;
};
function P(S) { return S.sched[S.i]; }
function begin(S) {
  S.P = P(S); S.touched = {}; S.pstudy = 0; S.plan = null; S.news = null;
  if (S.P.hire) { const h = pick(S, JH.HEADLINES); S.news = h.t; S.hire.eco = h.e; }
  else if (rnd(S) < 0.55) { S.news = pick(S, JH.HEADLINES).t; }
}
G.begin = begin;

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
  if (g > 0) { const eff = g * (mult == null ? 1 : mult) * Math.max(0.1, 1 - Math.pow(S.st[k] / CAP, 1.15) * 1.0); S.st[k] = clamp(S.st[k] + eff, 0, CAP); S.touched[k] = 1; }
  else S.st[k] = clamp(S.st[k] + g, 0, CAP);
}
function vit(S) { S.hp = clamp(S.hp, 0, 100); S.mp = clamp(S.mp, 0, 100); if (S.cash < 0) { S.debt += -S.cash; S.cash = 0; } }
function tag(S, k, n) { S.tags[k] = (S.tags[k] || 0) + (n == null ? 1 : n); }
function condMult(S) { return (S.hp < 20 ? 0.55 : S.hp < 40 ? 0.8 : 1) * (S.mp < 20 ? 0.6 : S.mp < 40 ? 0.85 : 1); }
function applyFx(S, fx) {
  if (!fx) return;
  if (fx.hp) S.hp += fx.hp; if (fx.mp) S.mp += fx.mp; if (fx.cash) S.cash += fx.cash; if (fx.debt) S.debt += fx.debt;
  if (fx.st) for (const k in fx.st) { if (fx.st[k] > 0) addStat(S, k, fx.st[k], 1); else S.st[k] = clamp(S.st[k] + fx.st[k], 0, CAP); }
  if (fx.tg) for (const k in fx.tg) tag(S, k, fx.tg[k]);
  if (fx.fl) for (const k in fx.fl) { if (k === 'forced') S.forced = Math.max(S.forced, fx.fl[k] * 2); else if (k === 'solo') S.home = 'solo'; else if (k === 'homeback') S.home = 'home'; else S.flags[k] = fx.fl[k]; }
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
  if (a.id === 'exchange' && S.leaves > 0 && false) return '';
  return null;
};
G.forcedSlots = (S) => Math.min(S.forced || 0, S.P.slots);
G.slotsFilled = (S, plan) => plan.reduce((n, id) => n + (id ? JH.ACT[id].s : 0), 0);

// ---------- 휴학
G.canLeave = (S) => S.P.k === 't' && S.P.tn <= 6 && S.leaves < 2 && !S.P.hire;
G.leave = function (S) {
  const p = S.P;
  const lp = { k: 'leave', y: p.y, tn: p.tn, label: p.label + ' 휴학', season: p.season, slots: 5, hire: 0 };
  const vp = { k: 'v', y: p.y, tn: p.tn, label: p.label.replace('학기', '') + ' 휴학 중 방학', season: p.season === 'spring' ? 'summer' : 'winter', slots: 4, hire: 0 };
  S.sched.splice(S.i, 0, lp, vp); S.leaves++; S.flags.leave = 1; tag(S, 'leave');
  S.P = lp; S.news = '이번 학기는 휴학. 등록금 걱정은 줄고 다른 걱정이 늘었다.';
};

// ---------- 일정 확정
G.commit = function (S, plan) {
  const p = S.P; const q = [];
  plan = plan.slice();
  // 쓰러짐·번아웃 뒤 강제 휴식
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
    const cm = condMult(S) * [1, 0.9, 0.75, 0.6, 0.5][Math.min(r, 4)];
    S.hp += a.d[0] * (a.d[0] < 0 ? 1 : 1); S.mp += a.d[1]; S.cash += a.d[2];
    const syn = SYN[S.major] || {};
    for (const k in a.g) { if (k === 'study') { S.pstudy += a.g[k] * cm; continue; } addStat(S, k, a.g[k], cm * (syn[k] || 1)); }
    if (a.g.study && a.id !== 'rest') S.pstudy += 0;
    for (const k in a.tg) tag(S, k, a.tg[k]);
    vit(S);
    const n = (S.seen['L:' + a.id] = (S.seen['L:' + a.id] || 0) + 1);
    const text = a.L[(n - 1 + Math.floor(rnd(S) * 2)) % a.L.length];
    const d = diff(before, S);
    q.push({ t: 'scene', act: a.id, slot: s.slot, forced: !!s.forced, n: a.n, i: a.i, sc: a.sc, text: s.fill ? '일정이 비어 있어 그냥 쉬었다.' : text, d });
  }
  q.push({ task: 'aMini' }, { task: 'events' }, { task: 'vitals' });
  if (p.hire) q.push({ task: 'hire' });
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
  if (rnd(S) > 0.6) return;
  const cand = []; (S.plan || []).forEach((id, i) => { const a = JH.ACT[id]; if (a && a.mini && S.plan.indexOf(id) === i) cand.push(a); });
  if (!cand.length) return;
  const a = pick(S, cand);
  pushFront(S, [{ t: 'mini', kind: a.mini, cb: 'aMini', act: a.id, title: a.n + ' - ' + MINI_TITLE[a.mini], data: G.mini(S, a.mini) }]);
};
const MINI_TITLE = { essay: '자소서 문장 고르기', interview: '면접 질문 답하기', aptitude: '인적성 모의고사', coding: '코딩 테스트', timing: '타이밍 맞추기', memory: 'AI 역량검사' };
G.MINI_TITLE = MINI_TITLE;
G.miniDone = function (S, score, mode) {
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
    resolveStage(S, c, score, mode);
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
  return { t: 'event', id: e.id, title: e.t, e: e.e, text: e.x, choices: e.ch.map((c) => ({ l: c.l })), res: null };
}
TASK.events = function (S) {
  const p = S.P; const steps = [];
  S.delayed = S.delayed.filter((d) => { if (d.at <= S.pc) { const e = JH.EV[d.id]; if (e) steps.push(mkEvent(S, e)); return false; } return true; });
  let n = rnd(S) < (p.k === 't' ? 0.88 : 0.7) ? 1 : 0; if (rnd(S) < 0.2 && (p.y >= 3 || p.hire)) n++;
  let pool = eventPool(S);
  while (n > 0 && pool.length) {
    let tot = 0; pool.forEach((e) => { tot += e.w; }); let r = rnd(S) * tot, ch = pool[0];
    for (const e of pool) { r -= e.w; if (r <= 0) { ch = e; break; } }
    steps.push(mkEvent(S, ch)); pool = pool.filter((e) => e !== ch); n--;
  }
  pushFront(S, steps);
};
G.choose = function (S, i) {
  const c = S.cur; const e = JH.EV[c.id]; const ch = e.ch[i]; const before = snap(S);
  let text = ch.r, fx = ch.fx;
  if (ch.risk && rnd(S) >= ch.risk.p) { text = ch.risk.r2; fx = ch.risk.fx2; applyFx(S, ch.fx && { tg: ch.fx.tg }); applyFx(S, fx); }
  else applyFx(S, fx);
  if (fx && fx.special === 'mil') { S.hp = Math.max(S.hp, 85); }
  if (ch.then) S.delayed.push({ id: ch.then[0], at: S.pc + ch.then[1] });
  vit(S); c.res = { text, d: diff(before, S), pick: i };
};
TASK.vitals = function (S) {
  const st = [];
  if (S.hp <= 8) { st.push(mkEvent(S, JH.EV.collapse)); S.forced = Math.max(S.forced, 2); S.hp = Math.max(S.hp, 12); }
  if (S.mp <= 10) { st.push(mkEvent(S, JH.EV.burnout)); }
  pushFront(S, st);
};

// ---------- 정산
function termGpa(S) {
  const sp = S.pstudy + 2;
  let g = 2.2 + 0.13 * sp + 0.005 * S.st.major + (rnd(S) - 0.5) * 0.45;
  if (S.mp < 30) g -= 0.25; if (S.hp < 30) g -= 0.15;
  if (g > 4.0) g = 4.0 + (g - 4.0) * 0.5;
  return clamp(g, 0.3, 4.5);
}
TASK.settle = function (S) {
  const p = S.P; const before = snap(S); const lines = []; let tuition = null, tg = null;
  const fam = FAM[S.fam];
  if (p.k === 't') {
    tg = termGpa(S); S.gpas.push(tg); S.gpa = S.gpas.reduce((a, b) => a + b, 0) / S.gpas.length;
    const sch = tg >= 3.8 ? 0.7 : tg >= 3.3 ? 0.35 : 0; const bill = 300 * (1 - sch); const par = bill * fam.par; const me = bill - par;
    S.debt += me; tuition = { bill: Math.round(bill), sch, parents: Math.round(par), loan: Math.round(me) };
  }
  const allow = p.k === 't' ? fam.allow : p.k === 'v' ? fam.allow * 0.5 : p.k === 'leave' ? fam.allow * 0.4 : fam.allow * 0.3;
  const live = HOME[S.home].live * (p.k === 'v' ? 0.7 : 1);
  S.cash += allow - live;
  S.hp += p.k === 't' ? 10 : 15; S.mp += 5;
  if (S.home === 'home' && p.k === 't') { S.hp -= 3; S.mp -= 1; }
  if (S.debt > 1500) S.mp -= S.debt > 2500 ? 4 : 2;
  if (p.k === 'post') { S.hire.gap++; S.mp -= 1 + S.hire.gap; }
  if (S.cash < 0) { S.debt += -S.cash; S.cash = 0; S.mp -= 3; lines.push('카드값이 밀려 빚이 늘었다.'); }
  else if (S.cash > 250 && S.debt > 0) { const r = Math.min(S.debt, S.cash - 150); S.cash -= r; S.debt -= r; lines.push('여윳돈으로 빚을 ' + Math.round(r) + '만원 갚았다.'); }
  // 인턴 평가
  if (S.plan && S.plan.indexOf('intern_conv') >= 0) {
    const sc = S.flags.int_score == null ? 0.5 : S.flags.int_score;
    if (rnd(S) < 0.3 + S.st.exp / 160 + sc * 0.25 - (S.hp < 30 ? 0.15 : 0) + (S.tags.intern_conv > 1 ? 0.05 : 0)) { if (!S.flags.conv_ok) { S.flags.conv_ok = 1; S.flags.conv_co = pick(S, JH.COMPANY.big.concat(JH.COMPANY.mid)); lines.push('인턴 평가가 좋았다. 정규직 전환 이야기가 오갔다.'); } }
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
  pushFront(S, [{ t: 'sum', label: p.label, kind: p.k, gpa: tg, gpaAll: S.gpa, tuition, lines, d: diff(before, S), hp: S.hp, mp: S.mp, cash: Math.round(S.cash), debt: Math.round(S.debt), allow: Math.round(allow), live: Math.round(live) }]);
};
TASK.next = function (S) {
  S.pc++; S.i++;
  if (S.i >= S.sched.length) { endFail(S); return; }
  begin(S); S.cur = null;
};

// ---------- 채용
G.fit = function (S, id) {
  const T = JH.TRACKS[id]; const v = Object.assign({}, S.st, { g: S.gpa / 4.5 * 100, ca: Math.max(S.st.code, S.st.ai * 0.9) });
  let f = 0; for (const k in T.w) f += T.w[k] * (v[k] || 0);
  f += T.bonus(S) + (S.hire.eco || 0);
  if (S.P.k === 'post') f -= Math.min(6, S.hire.gap * 2) * (S.tags.gap_story ? 0.4 : 1);
  if (S.mp < 25) f -= 3;
  return f;
};
G.tier = function (S, id) { const d = G.fit(S, id) - JH.TRACKS[id].thr; return d >= 6 ? '안정' : d >= -4 ? '적정' : d >= -14 ? '도전' : '무모'; };
G.hireOptions = function (S) {
  return JH.TRACK_ORDER.map((id) => { const T = JH.TRACKS[id]; const lock = T.lock ? T.lock(S) : null; return { id, n: T.n, i: T.i, lock, tier: lock ? null : G.tier(S, id), cost: T.cost }; });
};
TASK.hire = function (S) {
  S.hire.rounds++;
  pushFront(S, [{ t: 'hire_pick', news: S.news, round: S.P.hire, last: !!S.P.last, opts: G.hireOptions(S), max: 3, conv: S.flags.conv_ok ? S.flags.conv_co : null }]);
};
G.hirePick = function (S, ids) {
  ids = ids.slice(0, 3);
  const c = S.cur; c.picked = ids.slice();
  const apps = ids.map((id) => ({ id, co: JH.COMPANY[id] ? pick(S, JH.COMPANY[id]) : null, alive: true, log: [] }));
  let spend = 0; apps.forEach((a) => { spend += JH.TRACKS[a.id].cost; });
  S.cash -= spend; S.hp -= apps.length * 2; S.mp -= apps.length; vit(S);
  const stages = []; ['doc', 'exam', 'test', 'task', 'int', 'launch'].forEach((s) => { if (apps.some((a) => JH.TRACKS[a.id].st.indexOf(s) >= 0)) stages.push(s); });
  S.hr = { apps, stages, si: 0, scores: {}, convUsed: false };
  S.queue = [{ task: 'hstage' }, { task: 'hoffers' }].concat(S.queue);
};
const STAGE_NAME = { doc: '서류', exam: '필기시험', test: '인적성·필기', task: '직무 과제', int: '면접', launch: '결과' };
const STAGE_MINI = { doc: 'essay', exam: 'aptitude', task: 'coding', int: 'interview' };
TASK.hstage = function (S) {
  const h = S.hr; if (!h) return;
  while (h.si < h.stages.length) {
    const s = h.stages[h.si]; const alive = h.apps.filter((a) => a.alive && JH.TRACKS[a.id].st.indexOf(s) >= 0);
    if (!alive.length) { h.si++; continue; }
    let kind = STAGE_MINI[s];
    if (s === 'test') kind = alive.some((a) => ['big', 'foreign'].indexOf(a.id) >= 0) && rnd(S) < 0.5 ? 'memory' : 'aptitude';
    if (s === 'launch') { resolveStage(S, { stage: 'launch' }, 0.5); return; }
    const intro = { doc: '서류를 쓰는 시간이다. 자소서 문장을 고르자.', exam: '필기시험장. 시계가 크게 걸려 있다.', test: kind === 'memory' ? 'AI 역량검사 화면이 열렸다. 순서를 기억하자.' : '인적성 검사지가 돌았다. 시계가 먼저 보인다.', task: '코딩 테스트 화면이 켜졌다. 제한 시간은 짧다.', int: '면접실 문이 열린다. 화면 속 시계가 돌아간다.' }[s];
    const data = G.mini(S, kind); let intr = intro;
    if (s === 'int' && rnd(S) < 0.4) { data.ai = true; intr = 'AI 면접이다. 카메라 속 면접관은 표정이 없다. 제한 시간 안에 답하자.'; }
    pushFront(S, [{ t: 'mini', kind, cb: 'hMini', stage: s, title: STAGE_NAME[s] + (data.ai ? ' (AI 면접)' : '') + ' - ' + MINI_TITLE[kind], intro: intr, data }]);
    return;
  }
};
function passP(fit, thr) { return 1 / (1 + Math.exp(-((fit - thr) / 7 + 0.85))); }
function resolveStage(S, c, score, mode) {
  const h = S.hr; const s = c.stage; const lines = []; let extra = null;
  const alive = h.apps.filter((a) => a.alive && JH.TRACKS[a.id].st.indexOf(s) >= 0);
  const prep = Math.min(3, S.tags.interview_prep || 0);
  let flag = null;
  if (s === 'doc') {
    let sc = score;
    if (mode === 'raw') sc = clamp(score + 0.18, 0, 1); else if (mode === 'edit') sc = clamp(score + 0.08, 0, 1);
    h.scores.doc = sc;
    if (mode === 'raw' && rnd(S) < 0.45) { flag = 'AI로 쓴 티가 난다는 평가가 붙었다.'; h.scores.doc -= 0.35; }
    else if (mode === 'edit' && S.st.ai < 25 && rnd(S) < 0.12) { flag = '손질이 어설픈 AI 문장이 걸렸다.'; h.scores.doc -= 0.2; }
    extra = flag;
  } else h.scores[s] = score;
  for (const a of alive) {
    const T = JH.TRACKS[a.id]; let fit = G.fit(S, a.id); let ok;
    if (s === 'doc') { fit += (h.scores.doc - 0.5) * 16 + prep * 1.0; if (a.id === 'pub' && mode === 'raw') fit -= 5; if (a.id === 'grad') fit += 0; }
    else if (s === 'exam') fit += (score - 0.5) * 18;
    else if (s === 'test') fit += (score - 0.5) * 26 + (a.id === 'pub' ? 0 : 0);
    else if (s === 'task') fit += (score - 0.5) * 26;
    else if (s === 'int') { fit += (score - 0.5) * 28 + (S.st.soc - 40) * 0.1 + prep * 1.2; if (S.P.k === 'post' && S.hire.gap > 0 && !S.tags.gap_story) fit -= 2; }
    else if (s === 'launch') { const t = a.id === 'found' ? 44 : 38; ok = rnd(S) < passP(fit, t) * (a.id === 'found' ? 0.75 : 0.85); }
    if (s !== 'launch') ok = rnd(S) < passP(fit, T.thr);
    a.alive = ok;
    const nm = (a.co ? a.co + ' ' : '') + '(' + T.n + ')';
    a.log.push(STAGE_NAME[s] + (ok ? ' 통과' : ' 탈락'));
    lines.push({ ok, id: a.id, text: T.i + ' ' + nm + ' ' + STAGE_NAME[s] + (s === 'launch' ? (ok ? ' 성공' : ' 실패') : (ok ? ' 합격' : ' 불합격')) });
    if (!ok) { S.hire.fails++; S.mp -= 2; }
  }
  vit(S); h.si++;
  const res = { lines, note: extra, stage: s, score };
  if (s === 'launch') pushFront(S, [{ t: 'hire_res', res }, { task: 'hstage' }]);
  else { S.cur.res = res; pushFront(S, [{ task: 'hstage' }]); }
}
TASK.hoffers = function (S) {
  const h = S.hr; if (!h) return;
  const offers = []; h.apps.forEach((a) => { if (a.alive) offers.push({ id: a.id, co: a.co, n: JH.TRACKS[a.id].n, i: JH.TRACKS[a.id].i }); });
  if (S.flags.conv_ok && !S.flags.conv_done) { offers.push({ id: 'intern', co: S.flags.conv_co, n: '인턴 정규직 전환(금턴)', i: '🪪' }); S.flags.conv_done = 1; }
  S.hr = null;
  if (offers.length) { pushFront(S, [{ t: 'offer', offers, last: !!S.P.last, res: null }]); }
  else if (h.apps.length) { pushFront(S, [{ t: 'note', text: '이번 시즌에는 합격 소식이 없었다. 다음 일정으로 마음을 다잡는다.', e: '📭' }]); }
};
G.offerPick = function (S, idx) {
  const c = S.cur;
  if (idx == null || idx < 0) {
    c.res = { text: '이번 제안은 정중히 거절했다. 다음 기회를 본다.' };
    if (S.P.last) endFail(S);
    return;
  }
  const o = c.offers[idx]; c.res = { text: o.i + ' ' + (o.co || o.n) + '에 합류하기로 했다.', accepted: o };
  S.accepted = o; S.queue = []; S.ending = o.id; S.endCo = o.co;
};
function endFail(S) {
  S.queue = [];
  const t = S.tags;
  if (S.mp <= 30 || (t.burnout || 0) >= 2) S.ending = 'rest';
  else if ((t.family_shop || 0) >= 4) S.ending = 'family';
  else if ((t.craft || 0) >= 2 || (t.travel || 0) + (t.game || 0) * 0.5 >= 5) S.ending = 'other';
  else S.ending = 'retry';
}

// ---------- 미니게임 데이터
function pickEssay(S) {
  return JH.ESSAY.map((E) => {
    const sp = E.sp.filter((x) => (S.tags[x.tag] || 0) > 0);
    const good = sp.length ? { t: pick(S, sp).text, q: 1 } : { t: '공고 20개를 비교하며 반복되는 요구 역량을 정리한 경험이 있습니다.', q: 0.6 };
    const opts = shuffle(S, [good, { t: pick(S, E.gen), q: 0.2 }, { t: pick(S, E.ai), q: 0.38 }]);
    return { p: E.p, opts };
  });
}
function pickApt(S, n) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const type = Math.floor(rnd(S) * 4); let seq, ans;
    if (type === 0) { const a = 1 + Math.floor(rnd(S) * 9), d = 2 + Math.floor(rnd(S) * 6); seq = [0, 1, 2, 3, 4].map((i) => a + d * i); ans = a + d * 5; }
    else if (type === 1) { const a = 1 + Math.floor(rnd(S) * 3), r = 2 + Math.floor(rnd(S) * 2); seq = [0, 1, 2, 3].map((i) => a * Math.pow(r, i)); ans = a * Math.pow(r, 4); }
    else if (type === 2) { const a = 3 + Math.floor(rnd(S) * 8), u = 4 + Math.floor(rnd(S) * 5), w = 1 + Math.floor(rnd(S) * 3); seq = [a, a + u, a + u - w, a + 2 * u - w, a + 2 * u - 2 * w]; ans = a + 3 * u - 2 * w; }
    else { const a = 1 + Math.floor(rnd(S) * 6); seq = [a, a + 1, a + 3, a + 6, a + 10]; ans = a + 15; }
    const set = new Set([ans]); while (set.size < 4) set.add(ans + (Math.floor(rnd(S) * 9) - 4) * (1 + Math.floor(rnd(S) * 2)) || ans + 7);
    const opts = shuffle(S, Array.from(set));
    out.push({ q: seq.join(', ') + ', ?', opts: opts.map(String), ans: opts.indexOf(ans) });
  }
  return out;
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
G.mini = function (S, kind) {
  if (kind === 'essay') return { kind, qs: pickEssay(S), modes: true };
  if (kind === 'interview') {
    let bank = JH.INTERVIEW.filter((x) => !x.gap); const gapQ = JH.INTERVIEW.find((x) => x.gap);
    let qs = shuffle(S, bank).slice(0, 3);
    if (S.P.k === 'post' && S.hire.gap > 0) qs[0] = gapQ;
    return { kind, time: 9, qs: qs.map((x) => ({ q: x.q, opts: shuffle(S, x.o.map((o) => ({ t: o[0], q: o[1] }))) })) };
  }
  if (kind === 'aptitude') return { kind, time: 22, qs: pickApt(S, 3) };
  if (kind === 'coding') return { kind, time: 25, qs: pickCode(S, 3) };
  if (kind === 'memory') { const pool = ['🔺', '🔵', '⭐', '🟩', '🔶', '💜', '⬛', '❤️']; return { kind, pool, seqs: [4, 5].map((n) => shuffle(S, pool).slice(0, n)) }; }
  if (kind === 'timing') return { kind, rounds: 3, width: 0.22 + Math.min(0.1, S.hp / 1000), speed: 0.9 + rnd(S) * 0.5 };
  throw new Error('mini ' + kind);
};
// 봇이 미니게임을 푸는 방식. skill = 한 문제를 제대로 고를 확률
G.botMini = function (S, data, skill) {
  const k = data.kind; let tot = 0, n = 0;
  if (k === 'essay' || k === 'interview') { data.qs.forEach((q) => { const best = q.opts.reduce((b, o) => (o.q > b.q ? o : b), q.opts[0]); const o = rnd(S) < skill ? best : pick(S, q.opts); tot += o.q; n++; }); return { score: tot / n, mode: k === 'essay' ? (S.st.ai >= 25 ? 'edit' : 'own') : undefined }; }
  if (k === 'aptitude' || k === 'coding') { data.qs.forEach((q) => { const okk = rnd(S) < skill + (k === 'coding' ? (S.st.code - 30) / 250 : 0) ? 1 : rnd(S) < 0.25 ? 1 : 0; tot += okk; n++; }); return { score: tot / n }; }
  if (k === 'memory') { data.seqs.forEach((s) => { s.forEach(() => { tot += rnd(S) < skill + 0.08 ? 1 : 0.25 * (rnd(S) < 0.5 ? 1 : 0); n++; }); }); return { score: tot / n }; }
  return { score: clamp(skill - 0.05 + (rnd(S) - 0.5) * 0.4, 0, 1) };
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
  const o = { co: S.endCo || '이 회사' };
  const top = SK.map((k) => [k, S.st[k]]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return { id: S.ending, n: E.n, e: E.e, body: E.body(S, o), hint: E.hint, summary: G.summary(S), top, gpa: S.gpa, cash: Math.round(S.cash), debt: Math.round(S.debt), hist: S.used };
};
G.load = function (S) { S.P = S.sched[S.i]; S.cur = { t: 'plan' }; S.queue = []; return S; };
G.maxStat = (S) => Math.max.apply(null, SK.map((k) => S.st[k]));
G.SK = SK;
G.snap = snap;
})();
