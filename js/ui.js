// 화면. 엔진(G)이 주는 단계(step)를 차례로 그린다.
(function () {
'use strict';
const JH = globalThis.JH, G = JH.G, MG = JH.MG;
const $ = (s, e) => (e || document).querySelector(s);
const SAVE = 'jh_save_v3', OLDSAVE = 'jh_save_v1', OLDSAVE2 = 'jh_save_v2', DEX = 'jh_dex_v1', LASTLB = 'jh_lblast_v1';   // 판 저장(취뽀하겠어 v3) / 예전 판 저장 / 엔딩 도감 / 지난 판 돌아보기 답
const HEART = (n) => '♥'.repeat(n) + '♡'.repeat(4 - n);
const FAST = /[?&]fast=1/.test(location.search);
const SLOTL = ['평일 오전', '평일 오후', '저녁·밤', '주말', '여가'];
let S = null, plan = [], planPc = -1, timers = [], sheetCat = 0, hudOv = null, held = null, menuOn = false;
const clearT = () => { timers.forEach((t) => { clearTimeout(t); clearInterval(t); }); timers = []; MG.clear(); };
const later = (fn, ms) => { const t = setTimeout(fn, FAST ? Math.min(ms, 150) : ms); timers.push(t); return t; };
const on = (sel, fn, root) => (root || document).querySelectorAll(sel).forEach((e) => { e.onclick = () => fn(e); });
const STN = {}; JH.STATS.forEach((s) => { STN[s[0]] = s; });
const HNAME = { hp: '체력', mp: '멘탈' };

// ---------- 저장
function save() { try { const c = Object.assign({}, S); delete c.cur; delete c.queue; delete c.P; delete c.__before; localStorage.setItem(SAVE, JSON.stringify(c)); } catch (e) { /* 저장 불가 */ } }
function loadSave() { try { const j = localStorage.getItem(SAVE); if (!j) return null; const o = JSON.parse(j); if (!o || o.v !== G.VER) return null; return G.load(o); } catch (e) { return null; } }
function lastLb() { try { const o = JSON.parse(localStorage.getItem(LASTLB) || 'null'); return o && JH.LB.every((q) => JH.lbOpt(q.k, o[q.k])) ? o : null; } catch (e) { return null; } }
function saveLastLb(lb) { try { localStorage.setItem(LASTLB, JSON.stringify(lb)); } catch (e) { /* */ } }
function dex() { try { return JSON.parse(localStorage.getItem(DEX) || '{}'); } catch (e) { return {}; } }
function markDex(id) { const d = dex(); d[id] = (d[id] || 0) + 1; try { localStorage.setItem(DEX, JSON.stringify(d)); } catch (e) { /* */ } }

// ---------- 공통 조각
function set(main, foot) { clearT(); $('#main').innerHTML = main; $('#main').scrollTop = 0; $('#foot').innerHTML = foot || ''; $('#foot').style.display = foot ? 'flex' : 'none'; }
function fmt(v) { const a = Math.abs(v); return (v > 0 ? '+' : '-') + Math.max(1, Math.round(a)); }
function chips(d) {
  if (!d) return '';
  const o = []; let n = 0;
  const add = (cls, t) => { o.push('<span class="chip ' + cls + '" style="animation-delay:' + (n++ * 0.07) + 's">' + t + '</span>'); };
  if (d.hp) add(d.hp > 0 ? 'up' : 'dn', '❤️ 체력 ' + fmt(d.hp));
  if (d.mp) add(d.mp > 0 ? 'up' : 'dn', '🧠 멘탈 ' + fmt(d.mp));
  if (d.cash) add(d.cash > 0 ? 'up' : 'dn', '💰 ' + fmt(d.cash) + '만원');
  if (d.debt) add(d.debt > 0 ? 'dn' : 'up', '💳 빚 ' + fmt(d.debt) + '만원');
  for (const k in d.st || {}) add(d.st[k] > 0 ? 'up' : 'dn', STN[k][2] + ' ' + STN[k][1] + ' ' + fmt(d.st[k]));
  return o.length ? '<div class="chips">' + o.join('') + '</div>' : '';
}
function costChips(a) {
  const o = [];
  if (a.d[0]) o.push('❤️' + (a.d[0] > 0 ? '+' : '') + a.d[0]);
  if (a.d[1]) o.push('🧠' + (a.d[1] > 0 ? '+' : '') + a.d[1]);
  if (a.d[2]) o.push('💰' + (a.d[2] > 0 ? '+' : '') + a.d[2]);
  return o.map((t) => '<span>' + t + '</span>').join('');
}
function gainTxt(a) { const o = []; for (const k in a.g) if (STN[k]) o.push(STN[k][1] + '+'); if (a.g.study && !STN.study) o.push('학점'); return o.join(' · '); }
function hud() {
  if (!S) { $('#hud').innerHTML = '<div class="r1"><span class="lab">취뽀하겠어</span></div>'; return; }
  const v = hudOv || { hp: S.hp, mp: S.mp, cash: S.cash, debt: S.debt };
  const pips = S.sched.map((p, i) => '<span class="pip ' + (p.k === 'v' ? 'v ' : '') + (p.half === 1 ? 'h1 ' : '') + (i < S.i ? 'done ' : i === S.i ? 'on ' : '') + (p.hire ? 'hire' : '') + '" title="' + p.label + '"></span>').join('');
  $('#hud').innerHTML = '<div class="r1"><span class="lab">' + S.P.label + (S.P.part ? ' <small>' + S.P.part + '</small>' : '') + '</span><button class="menu" id="mn">☰</button></div><div class="pips">' + pips + '</div>' +
    '<div class="m"><div class="mm">❤️ 체력<b>' + Math.round(v.hp) + '</b><div class="bar ' + (v.hp < 30 ? 'low' : '') + '"><i style="width:' + v.hp + '%"></i></div></div>' +
    '<div class="mm">🧠 멘탈<b>' + Math.round(v.mp) + '</b><div class="bar mp ' + (v.mp < 30 ? 'low' : '') + '"><i style="width:' + v.mp + '%"></i></div></div>' +
    '<div class="mm">💰 돈<b>' + Math.round(v.cash) + '만</b></div><div class="mm debt">💳 빚<b>' + Math.round(v.debt) + '만</b></div></div>';
  $('#mn').onclick = openMenu;
}

// ---------- 제목·시작
function title() {
  S = null; hud(); const sv = loadSave(); let oldNote = '';
  try { if (localStorage.getItem(OLDSAVE) || localStorage.getItem(OLDSAVE2)) { localStorage.removeItem(OLDSAVE); localStorage.removeItem(OLDSAVE2); oldNote = '<div class="news" style="margin-top:14px">📦 예전 판(1학년부터 시작하던 판)의 저장은 새 규칙(3학년 2학기에 내 스펙으로 시작)과 맞지 않아 이어 할 수 없다. 새로 시작해 주세요. 엔딩 도감은 그대로 남아 있다.</div>'; } } catch (e) { /* */ }
  const tpic = JH.PIC.scene({ bg: JH.PIC.titleBg(), cls: 'tpic', props: [['📄', 58, 30, 26, 'fly'], ['📄', 30, 40, 20, 'fly'], ['🌳', 92, 74, 40, 'sway']],
    extra: '<div class="pa walker" style="left:8%;top:80%;font-size:70px"><i class="a-walk">🧑‍🎓</i></div><div class="ttlbox"><div class="logo"><i class="a-bob">💼</i></div><h1>취뽀하겠어</h1></div>' });
  set(tpic + '<div class="ttl"><p class="sub tsub">3학년 2학기, 지금 내 스펙에서 시작한다.<br>졸업까지 남은 1년 반, 무엇을 하고 어디에 낼지 고른다.<br>스펙이 낮아도 길은 있고, 높아도 저절로 붙지는 않는다.<br>시작 전에 1~3학년을 돌아보는 질문 5개가 있다.</p></div>' + oldNote +
    (sv ? '<div class="card sub" style="margin-top:14px">저장된 판: ' + sv.sched[sv.i].label + ' · ' + JH.G.MAJOR[sv.major] + '</div>' : ''),
    (sv ? '<button class="btn pri" id="ct">이어 하기</button>' : '') + '<button class="btn ' + (sv ? '' : 'pri') + '" id="nw">새로 시작</button><button class="btn sm" id="dx">📖 도감</button>');
  if (sv) $('#ct').onclick = () => { S = sv; hud(); go(); };
  $('#nw').onclick = () => setup(); $('#dx').onclick = () => openMenu('dex');
}
// 시작: 내 스펙 넣기(전부 고르기, 타자 없음) -> 관심 직무·산업·희망 초봉 -> 확인
const PRIV = '<div class="priv">🔒 입력한 스펙은 이 기기(브라우저) 안에만 저장되고 어디로도 보내지 않는다.</div>';
function setup(sp0, page0) {
  const sp = sp0 || JH.specDefault(); let pi = page0 || 0; const SPN = JH.SPEC_PAGES.length; const NP = SPN + 2 + JH.LB.length;   // 스펙 쪽 + 목표 + 돌아보기 질문 5개 + 확인
  const FIRSTLB = SPN + 1;
  const lbAns = (k) => (sp.lb || {})[k];
  const lbDone = () => JH.LB.every((q) => lbAns(q.k));
  function lbChips(o) {
    const fx = o.fx(sp); const out = []; const add = (up, t) => out.push('<span class="chip ' + (up ? 'up' : 'dn') + '">' + (up ? '+' : '-') + t + '</span>');
    for (const k in fx.st || {}) if (STN[k] && fx.st[k]) add(fx.st[k] > 0, STN[k][1]);
    if (fx.gpa) add(fx.gpa > 0, '학점');
    if (fx.cash) add(fx.cash > 0, '돈'); if (fx.debt) add(false, '빚');
    if (fx.hp) add(fx.hp > 0, '체력'); if (fx.mp) add(fx.mp > 0, '멘탈');
    const who = {}; for (const k in fx.met || {}) who[k] = 1; for (const k in fx.rel || {}) if (fx.rel[k] > 0) who[k] = 1;
    for (const k in who) { if (k === 'love' && !G.loveOn({ love: { st: sp.love === 'dating' ? 'dating' : sp.love === 'some' ? 'met' : 'none' } })) continue; add(true, (k === 'love' ? '연인' : JH.PEOPLE[k].who) + ' 사이'); }
    for (const k in fx.rel || {}) if (fx.rel[k] < 0) add(false, JH.PEOPLE[k].who + ' 사이');
    if (o.v === 'leave') add(false, '이후 휴학 카드');
    return '<div class="chips" style="margin-top:6px">' + out.join('') + '</div>';
  }
  function lbPage(qi) {
    const q = JH.LB[qi]; const cur = lbAns(q.k);
    const last = qi === 0 ? lastLb() : null;
    return (qi === 0 ? '<div class="priv" style="background:#fff9db;border-color:#ffe066;color:#8a6d00">' + JH.LB_INTRO + '</div>' : '') +
      (last ? '<button class="btn" id="lbsame" style="width:100%;margin:0 0 10px;flex:none;flex-direction:column;align-items:flex-start;gap:2px;padding:8px 14px;text-align:left">↩ 지난번과 같게<span class="sub" style="font-weight:400;font-size:13px">' + JH.lbLine(last) + '</span></button>' : '') +
      '<div class="card"><div class="fl">' + q.q + '</div><div class="pick" style="grid-template-columns:1fr">' + q.o.map((o) => '<button class="opt ' + (cur === o.v ? 'on' : '') + '" data-lbq="' + q.k + '" data-lbv="' + o.v + '"><div class="nm">' + o.t + '</div><div class="ds">' + o.ds(sp) + '</div>' + lbChips(o) + '</button>').join('') + '</div></div>';
  }
  const btn = (k, v, t, ds, on) => '<button class="opt ' + (on ? 'on' : '') + '" data-k="' + k + '" data-v="' + v + '"><div class="nm">' + t + '</div>' + (ds ? '<div class="ds">' + ds + '</div>' : '') + '</button>';
  function field(f) {
    const cur = sp[f.k];
    const on = (v) => (f.multi ? (cur || []).indexOf(v) >= 0 : cur === v);
    return '<div class="card"><div class="fl">' + f.t + '</div>' + (f.ds ? '<div class="sub">' + f.ds + '</div>' : '') + '<div class="pick">' +
      (f.multi ? btn(f.k, '__none', '없음', '', !(cur || []).length) : '') + f.o.map((x) => btn(f.k, x[0], x[1], x[2], on(x[0]))).join('') + '</div></div>';
  }
  function goalPage() {
    return '<div class="card"><div class="fl">관심 직무</div><div class="sub">쌓은 경험이 직무와 맞으면 서류·면접에 유리하다</div><div class="pick">' + JH.JOB_ORDER.map((k) => btn('job', k, JH.JOBS[k].i + ' ' + JH.JOBS[k].n, '', sp.job === k)).join('') + '</div></div>' +
      '<div class="card"><div class="fl">관심 산업</div><div class="sub">맞는 산업에 지원하면 지원 동기가 산다</div><div class="pick">' + JH.IND_ORDER.map((k) => btn('ind', k, JH.INDS[k], '', sp.ind === k)).join('') + '</div></div>' +
      '<div class="card"><div class="fl">희망 초봉(연)</div><div class="sub">눈높이가 높으면 맞는 회사가 줄고, 같은 범주 안에서도 더 센 곳과 겨룬다</div><div class="pick">' + JH.WANTS.map((w) => btn('want', w.k, w.n, '', sp.want === w.k)).join('') + '</div></div>';
  }
  function confirmPage() {
    const T = G.newGame({ seed: 1, spec: sp });
    const nm = (k) => { const x = JH.specOpt(k, sp[k]); return x ? x[1] : '-'; };
    const ml = (k) => { const f = JH.specField(k); const v = sp[k] || []; return v.length ? f.o.filter((x) => v.indexOf(x[0]) >= 0).map((x) => x[1]).join(', ') : '없음'; };
    const rows = [['학교', JH.SCHOOL[sp.school].n], ['전공', JH.MAJORS[sp.major].n], ['학점', nm('gpa')], ['토익', nm('toeic')], ['말하기', nm('speak')], ['제2외국어', nm('lang2')], ['자격증', ml('cert')], ['대외활동', ml('act')], ['공모전', nm('contest')], ['인턴·알바', ml('work')], ['프로젝트', nm('proj')], ['해외', nm('abroad')], ['AI·코딩', nm('digital')], ['성별·병역', nm('sex')], ['집·사는 곳', nm('fam') + ' · ' + nm('home')], ['연애 상태', nm('love') === '-' ? '없음' : nm('love')]];
    const met = JH.PEOPLE_ORDER.filter((k) => k !== 'love' && T.met[k]).map((k) => JH.PEOPLE[k].e + ' ' + JH.PEOPLE[k].who).join(', ');
    const lbRows = JH.LB.map((q) => { const o = JH.lbOpt(q.k, lbAns(q.k)); return '<tr><th>' + q.t + '</th><td>' + (o ? o.t : '-') + '</td></tr>'; }).join('');
    return '<div class="card"><b>내 스펙</b><table class="spt">' + rows.map((r) => '<tr><th>' + r[0] + '</th><td>' + r[1] + '</td></tr>').join('') + '</table></div>' +
      '<div class="card"><b>1~3학년 돌아보기</b><table class="spt">' + lbRows + '</table></div>' +
      '<div class="card"><b>목표</b><div class="sub" style="margin-top:4px">' + JH.JOBS[sp.job].i + ' ' + JH.JOBS[sp.job].n + ' · ' + JH.INDS[sp.ind] + ' · 희망 초봉 ' + JH.wantN(sp.want) + '</div></div>' +
      '<div class="card"><b>시작 능력치</b> <span class="sub">학점 ' + T.gpa.toFixed(2) + '</span><div class="stl">' + JH.STATS.map((s) => '<div class="sr"><span>' + s[2] + ' ' + s[1] + '</span><span class="b"><i style="width:' + T.st[s[0]] + '%"></i></span><b>' + Math.round(T.st[s[0]]) + '</b></div>').join('') + '</div>' +
      (met ? '<div class="sub" style="margin-top:6px">이미 아는 사람: ' + met + '</div>' : '') + '</div>' +
      '<div class="sub" style="margin:0 2px 8px">어떤 스펙이든 길은 있다. 넓게 여는 곳(중소·스타트업·공공기관 등)과 직무 경험을 쌓는 길이 있고, 높은 스펙도 준비 없이는 떨어진다.</div>';
  }
  function draw() {
    const inLb = pi >= FIRSTLB && pi < NP - 1;
    const pt = pi < SPN ? JH.SPEC_PAGES[pi].t : pi === SPN ? '목표' : inLb ? '질문 ' + (pi - SPN) + '/' + JH.LB.length : '확인';
    let body = '<h2>' + (inLb ? JH.LB_TITLE : '내 스펙 넣기') + ' <span class="sub">' + (pi + 1) + ' / ' + NP + ' · ' + pt + '</span></h2><div class="steps">' + Array.from({ length: NP }, (_, i) => '<i class="' + (i < pi ? 'done' : i === pi ? 'on' : '') + '"></i>').join('') + '</div>';
    if (pi === 0) body += PRIV + '<div class="card"><div class="fl">귀찮다면 미리 만든 인물로</div><div class="pick">' + JH.PRESETS.map((p, i) => '<button class="opt" data-pre="' + i + '"><div class="nm">' + p.e + ' ' + p.n + '</div><div class="ds">' + p.ds + '</div></button>').join('') + '<button class="opt" data-pre="rnd"><div class="nm">🎲 랜덤</div><div class="ds">모든 칸을 무작위로</div></button></div></div>';
    if (pi < SPN) body += JH.SPEC_PAGES[pi].fields.map(field).join('');
    else if (pi === SPN) body += goalPage();
    else if (inLb) body += lbPage(pi - FIRSTLB);
    else body += confirmPage() + PRIV;
    const lbNo = inLb && !lbAns(JH.LB[pi - FIRSTLB].k);
    set(body, '<button class="btn" id="bk">' + (pi ? '◀ 이전' : '처음으로') + '</button><button class="btn pri" id="go"' + (lbNo ? ' disabled' : '') + '>' + (pi < NP - 1 ? '다음 ▶' : '3학년 2학기 시작 ▶') + '</button>');
    if ($('#lbsame')) $('#lbsame').onclick = () => { sp.lb = Object.assign({}, lastLb()); pi = NP - 1; draw(); };
    on('[data-lbq]', (e) => { (sp.lb = sp.lb || {})[e.dataset.lbq] = e.dataset.lbv; pi++; draw(); });
    on('[data-k]', (e) => {
      const k = e.dataset.k, v = e.dataset.v; const f = JH.specField(k); const top = $('#main').scrollTop;
      if (f && f.multi) { if (v === '__none') sp[k] = []; else { const a = sp[k] || (sp[k] = []); const i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); } }
      else sp[k] = v;
      draw(); $('#main').scrollTop = top;
    });
    on('[data-pre]', (e) => { const v = e.dataset.pre; const n = v === 'rnd' ? JH.specRandom() : JSON.parse(JSON.stringify(JH.PRESETS[+v].s)); for (const k in sp) delete sp[k]; Object.assign(sp, n); pi = FIRSTLB; draw(); });
    $('#bk').onclick = () => { if (pi) { pi--; draw(); } else title(); };
    $('#go').onclick = () => {
      if (pi < NP - 1) { pi++; draw(); return; }
      if (sp.lb) saveLastLb(sp.lb);
      S = G.newGame({ spec: sp }); plan = []; planPc = -1; try { localStorage.removeItem(SAVE); } catch (e) { /* */ } hud(); go();
    };
  }
  draw();
}

// ---------- 흐름
function go() { hudOv = null; hud(); dispatch(G.advance(S)); }
function dispatch(c) {
  hudOv = null;
  const f = { plan: planScreen, scene: sceneBatch, event: eventScreen, mini: miniScreen, sum: sumScreen, hire_pick: hirePickScreen, offer: offerScreen, note: noteScreen, hire_res: hireResScreen, ending: endingScreen }[c.t];
  if (!f) throw new Error('step ' + c.t);
  f(c);
}

// ---------- 일정표
function prefill() {
  const cap = S.P.slots - G.forcedSlots(S), out = [];
  for (const id of (S.lastPlan || [])) { const a = JH.ACT[id]; if (!a) continue; if (G.slotsFilled(S, out) + a.s > cap) continue; if (!G.avail(S, a, out, out.length)) out.push(id); }
  // 연애 중이면 데이트 칸을 먼저 채워 둔다(빼도 된다)
  if (G.loveOn(S) && out.indexOf('date') < 0 && out.indexOf('friends') < 0) {
    for (let t = 0; t < 2; t++) { if (!G.avail(S, JH.ACT.date, out, out.length)) { out.push('date'); break; } if (out.length) out.pop(); }
  }
  return out;
}
function avatar() { return S.gender === 'm' ? '👨‍🎓' : '👩‍🎓'; }
function planScreen() {
  const p = S.P; const forced = G.forcedSlots(S), cap = p.slots - forced;
  if (planPc !== S.pc) { plan = prefill(); planPc = S.pc; }
  save(); hud();
  const used = G.slotsFilled(S, plan); let k = forced; const rows = [];
  for (let f = 0; f < forced; f++) rows.push('<div class="slot lock"><span class="when">' + SLOTL[f] + '</span><span class="ic">🛌</span><span class="tx"><span class="nm">쉬어야 한다</span><span class="cs"><span>몸과 마음이 먼저 파업했다</span></span></span></div>');
  plan.forEach((id, i) => { const a = JH.ACT[id]; const lab = a.s > 1 ? SLOTL[k] + ' ~ ' + SLOTL[k + a.s - 1] : SLOTL[k]; k += a.s; rows.push('<button class="slot w' + a.s + '" data-i="' + i + '"><span class="when">' + lab + '</span><span class="ic">' + a.i + '</span><span class="tx"><span class="nm">' + a.n + '</span><span class="cs">' + costChips(a) + '<span style="color:#364fc7">' + gainTxt(a) + '</span></span></span><span class="x" data-x="' + i + '" role="button">✕</span></button>'); });
  for (let e = used; e < cap; e++) { rows.push('<button class="slot empty" data-add="1"><span class="when" style="color:#aab">' + SLOTL[k++] + '</span>＋ 일정 고르기</button>'); }
  let hp = 0, mp = 0, cash = 0; plan.forEach((id) => { const a = JH.ACT[id]; hp += a.d[0]; mp += a.d[1]; cash += a.d[2]; });
  const pv = '<div class="pv"><span class="chip">예상</span><span class="chip ' + (hp >= 0 ? 'up' : 'dn') + '">❤️ ' + (hp >= 0 ? '+' : '') + hp + '</span><span class="chip ' + (mp >= 0 ? 'up' : 'dn') + '">🧠 ' + (mp >= 0 ? '+' : '') + mp + '</span><span class="chip ' + (cash >= 0 ? 'up' : 'dn') + '">💰 ' + (cash >= 0 ? '+' : '') + cash + '만</span></div>';
  const lowW = S.hp < 30 ? '<div class="news" style="background:#ffe3e3;border-color:#ffa8a8">⚠️ 체력이 바닥이다. 쉬는 칸이 없으면 쓰러질 수 있다.</div>' : S.mp < 25 ? '<div class="news" style="background:#ffe3e3;border-color:#ffa8a8">⚠️ 멘탈이 위험하다. 번아웃이 가까워 온다.</div>' : '';
  // 그림: 계절 배경 + 나 + 이번 턴 계획판(고른 활동 아이콘이 칸마다 붙는다). 안내·뉴스·경고는 그림 아래쪽 글 상자로.
  const cells = []; for (let f = 0; f < forced; f++) cells.push('<i class="lk">🛌</i>');
  plan.forEach((id) => { const a = JH.ACT[id]; for (let s = 0; s < a.s; s++) cells.push('<i class="on">' + a.i + '</i>'); });
  for (let e = used; e < cap; e++) cells.push('<i class="em">＋</i>');
  const board = '<div class="board"><div class="bh">이번 계획 ' + (used + forced) + '/' + p.slots + '</div><div class="bcells">' + cells.join('') + '</div></div>';
  const tip = S.pc === 0 ? '<div class="tl">👆 빈 칸을 눌러 활동을 고르면 한 턴이 진행된다. 정규 학기는 전반·후반 두 턴, 방학은 한 턴이다. 4학년 1학기 후반에 첫 공채가 열리고, \'수시 공고 지원\'으로는 언제든 낼 수 있다. 목표: ' + JH.JOBS[S.job].n + ' · ' + JH.INDS[S.ind] + ' · 희망 초봉 ' + JH.wantN(S.spec.want) + (G.loveOn(S) ? '<br>💞 ' + JH.relNm(S, 'love') + (S.love.st === 'met' ? '과 썸 타는 중' : '과 연애 중') + '. 데이트 칸을 빼면 관계가 식는다.' : '') + '</div>' : '';
  const box = tip + (S.news ? '<div class="tl">📰 ' + S.news + '</div>' : '') + (lowW ? '<div class="tl warn">' + lowW.replace(/<[^>]+>/g, '') + '</div>' : '');
  const banner = JH.PIC.scene({ env: { spring: 'outdoor', summer: 'outdoor', fall: 'home', winter: 'night' }[p.season], t: { spring: 0, summer: 1, fall: 2, winter: 2 }[p.season], cls: 'planpic', tag: p.label + (p.hire ? ' · 채용 시즌' : ''),
    top: p.part ? '<span class="pt ' + (p.half === 1 ? 'on' : 'done') + '">전반 · 개강~중간고사</span><span class="pt ' + (p.half === 2 ? 'on' : '') + '">후반 · 중간 이후~기말</span>' : '',
    me: avatar(), meAt: [20, box ? 52 : 60, 84], mood: S.hp < 30 ? '💦' : S.mp < 25 ? '😮‍💨' : '',
    props: [[{ spring: '🌸', summer: '🌞', fall: '🍂', winter: '❄️' }[p.season], 46, 30, 30, 'float'], [p.k === 'post' ? '🏙️' : p.k === 'v' ? '🏖️' : '🏫', 44, box ? 54 : 62, 56, 'pulse'], [p.k === 'post' ? '📄' : '🚶', 34, box ? 60 : 68, 28, 'slide']],
    extra: board, box });
  set(banner + '<div class="slots">' + rows.join('') + '</div>' + pv +
    '<div style="display:flex;gap:8px;margin-top:4px;flex-wrap:wrap"><button class="btn sm" id="stt">📊 능력치</button><button class="btn sm" id="rls">💞 관계</button>' + (G.canLeave(S) ? '<button class="btn sm" id="lv">🛌 이번 학기 휴학</button>' : '') + (used < cap ? '<button class="btn sm" id="fillr">빈 칸은 쉬기</button>' : '') + '</div>',
    '<button class="btn pri" id="run" ' + (used < cap ? 'disabled' : '') + '>이 일정으로 진행 ▶</button>');
  on('[data-i]', (e) => openSheet(+e.dataset.i));
  on('[data-add]', () => openSheet(-1));
  on('[data-x]', (e) => { plan.splice(+e.dataset.x, 1); planScreen(); });
  $('#stt').onclick = () => openMenu('stat'); $('#rls').onclick = () => openMenu('rel');
  if ($('#lv')) $('#lv').onclick = () => { G.leave(S); plan = []; planPc = -1; hud(); planScreen(); };
  if ($('#fillr')) $('#fillr').onclick = () => { while (G.slotsFilled(S, plan) < cap) plan.push('rest'); planScreen(); };
  $('#run').onclick = () => {
    S.lastPlan = plan.slice(); const before = { hp: S.hp, mp: S.mp, cash: S.cash, debt: S.debt };
    G.commit(S, plan); hudOv = before; S.__before = before; G.advance(S) && 0;
    // advance 는 이미 첫 단계를 꺼냈으므로 그것을 처리한다
    dispatch(S.cur);
  };
  document.onkeydown = null;
}
// 활동 고르기 시트
function openSheet(idx) {
  const cap = S.P.slots - G.forcedSlots(S);
  const others = plan.filter((_, i) => i !== idx);
  const sh = $('#sheet'); sh.classList.add('on');
  function draw() {
    const cat = JH.CATS[sheetCat];
    const list = JH.ACTS.filter((a) => a.c === cat);
    sh.innerHTML = '<div class="pn"><div class="hd"><span>무엇을 할까? <span class="sub">' + (idx >= 0 ? '바꾸기' : '추가') + '</span></span><button class="btn sm" id="sx" style="min-height:36px;padding:0 14px;flex:none">닫기</button></div>' +
      '<div class="tabs">' + JH.CATS.map((c, i) => '<button class="tab ' + (i === sheetCat ? 'on' : '') + '" data-c="' + i + '">' + c + '</button>').join('') + '</div><div class="grid">' +
      list.map((a) => {
        let why = G.avail(S, a, others, others.length);
        if (!why && G.slotsFilled(S, others) + a.s > cap) why = '칸이 모자람';
        return '<button class="ac ' + (why ? 'off' : '') + '" data-a="' + a.id + '" ' + (why ? 'data-off="1"' : '') + '><div class="t"><span>' + a.i + '</span>' + a.n + (a.s > 1 ? ' <small>(' + a.s + '칸)</small>' : '') + '</div><div class="g">' + (a.hint || gainTxt(a) || '회복·생활') + '</div><div class="c">' + costChips(a) + '</div>' + (why ? '<div class="why">' + why + '</div>' : '') + '</button>';
      }).join('') + '</div></div>';
    on('[data-c]', (e) => { sheetCat = +e.dataset.c; draw(); });
    $('#sx').onclick = close;
    on('[data-a]', (e) => { if (e.dataset.off) return; const id = e.dataset.a; if (idx >= 0) plan[idx] = id; else plan.push(id); close(); planScreen(); });
  }
  function close() { sh.classList.remove('on'); sh.innerHTML = ''; }
  sh.onclick = (e) => { if (e.target === sh) close(); };
  draw();
}

// ---------- 장면
// 활동 장면: 예전 무대(이모지 배치)를 그대로 쓰고 크기만 키운다(1.5배). 위치는 그림 위쪽 72% 안으로 줄여 아래 글 상자와 안 겹치게.
function stageHtml(sc, slot, name, mood, box) {
  const sd = JH.SCENES[sc] || JH.SCENES.desk; const t = Math.min(3, slot); const K = 1.5; const Y = (y) => Math.round(y * 0.72);
  let h = '<div class="stage pic big env-' + sd.env + ' t' + t + '">' + JH.PIC.bg(sd.env) + '<div class="tint"></div><span class="tag">' + name + '</span><span class="sun">' + ['☀️', '🌤️', '🌙', '🌈'][t] + '</span>';
  sd.props.forEach((p) => { h += '<div class="pa" style="left:' + p[1] + '%;top:' + Y(p[2]) + '%;font-size:' + Math.round(p[3] * K) + 'px"><i class="a-' + p[4] + '">' + p[0] + '</i></div>'; });
  const me = sd.me || [28, 64];
  h += '<div class="pa" style="left:' + me[0] + '%;top:' + Y(me[1]) + '%;font-size:' + Math.round(56 * K) + 'px"><i class="a-' + (me[2] || 'bob') + '">' + avatar() + '</i></div>';
  if (mood) h += '<div class="pa" style="left:' + (me[0] + 9) + '%;top:' + Y(me[1] - 24) + '%;font-size:30px"><i class="a-float">' + mood + '</i></div>';
  (sd.fl || []).forEach((f, i) => { h += '<div class="pa" style="left:' + (46 + i * 14) + '%;top:' + Y(46 - i * 4) + '%;font-size:28px;animation-delay:' + (i * 0.6) + 's"><i class="a-float" style="animation-delay:' + (i * 0.6) + 's">' + f + '</i></div>'; });
  if (box) h += '<div class="tbox">' + box + '</div>';
  return h + '</div>';
}
function relChips(rl) {
  if (!rl || !rl.length) return '';
  return '<div class="chips">' + rl.map((r) => '<span class="chip ' + (r.up ? 'lvup' : 'rl') + '">💞 ' + JH.relWho(S, r.k) + (r.up ? ' 한 단계 가까워졌다 ' + HEART(JH.relLv(S, r.k)) : ' 친밀 ▲') + '</span>').join('') + '</div>';
}
function sceneBatch(first) {
  const list = [first]; let nxt;
  for (;;) { nxt = G.advance(S); if (nxt.t === 'scene') list.push(nxt); else break; }
  held = nxt;
  let k = 0; const base = S.__before || { hp: S.hp, mp: S.mp, cash: S.cash, debt: S.debt }; const cum = Object.assign({}, base);
  const ids = list.map((s) => s.d);
  function show() {
    const s = list[k];
    for (const f of ['hp', 'mp', 'cash', 'debt']) cum[f] += s.d[f] || 0;
    hudOv = { hp: Math.max(0, Math.min(100, cum.hp)), mp: Math.max(0, Math.min(100, cum.mp)), cash: Math.max(0, cum.cash), debt: cum.debt }; hud();
    const mood = (cum.hp < 25 ? '💦' : cum.mp < 25 ? '😮‍💨' : '');
    set(stageHtml(s.sc, s.slot, s.n, mood, '<div class="cap"><b>' + s.i + ' ' + s.n + '</b>' + s.text + '</div>') + '<div class="prog">' + list.map((_, i) => '<i class="' + (i < k ? 'done' : i === k ? 'on' : '') + '"></i>').join('') + '</div>' +
      chips(s.d) + relChips(s.rl), '<button class="btn" id="skip">건너뛰기 ⏭</button><button class="btn pri" id="nx">' + (k + 1 < list.length ? '다음 ▶' : '계속 ▶') + '</button>');
    const adv = () => { k++; if (k < list.length) show(); else { hudOv = null; hud(); dispatch(held); } };
    $('#nx').onclick = adv; $('.stage').onclick = adv;
    $('#skip').onclick = () => { hudOv = null; hud(); dispatch(held); };
    later(adv, 2900);
  }
  show();
}

// ---------- 사건
function eventScreen(c) {
  hud();
  const wb = c.who ? ((c.who === 'love' && (!S.met.love || S.love.st === 'none' || S.love.st === 'ex')) ? '<div class="whob">💞 새로운 만남</div>' : '<div class="whob">' + JH.PEOPLE[c.who].e + ' ' + JH.relWho(S, c.who) + ' · ' + JH.PEOPLE[c.who].role + ' ' + HEART(JH.relLv(S, c.who)) + '</div>') : '';
  const pic = JH.PIC.scene({ env: JH.PIC.envFor(c.id, c.who, S.P && S.P.season), t: S.P ? { spring: 0, summer: 1, fall: 2, winter: 2 }[S.P.season] : 0, cls: 'evpic',
    top: wb, me: avatar(), meAt: [22, 50, 84], props: [[c.e, 68, 45, 104, 'bob']], box: '<b>' + c.title + '</b>' + c.text });
  set(pic + '<div id="chs">' + c.choices.map((x, i) => '<button class="ch" data-i="' + i + '">' + x.l + '</button>').join('') + '</div><div id="rs"></div>', '');
  on('[data-i]', (e) => {
    G.choose(S, +e.dataset.i); hud();
    const dd = (c.res && c.res.d) || {}; let sc = (dd.hp || 0) + (dd.mp || 0) + (dd.cash || 0) / 10; for (const k in dd.st || {}) sc += dd.st[k];
    $('.evpic').insertAdjacentHTML('beforeend', '<div class="pa" style="left:31%;top:20%;font-size:34px"><i class="a-float">' + (sc >= 0 ? '✨' : '💦') + '</i></div>');
    $('#chs').innerHTML = '<div class="ch" style="background:#edf2ff;border-color:var(--pri)">' + c.choices[+e.dataset.i].l + '</div>';
    const lvl = (c.res.lvUp || []).map((x) => '<div class="lvline up">💞 ' + JH.relWho(S, x.k) + '과(와)의 사이가 한 단계 올랐다 ' + HEART(x.lv) + '</div>').join('') + (c.res.lvDn || []).map((x) => '<div class="lvline dn">💔 ' + JH.relWho(S, x.k) + '과(와)의 사이가 멀어졌다 ' + HEART(x.lv) + '</div>').join('');
    const lvm = { met: '<div class="lvline up">💘 ' + JH.relNm(S, 'love') + '과 썸이 시작됐다. 데이트 칸으로 이어 가자.</div>', dating: '<div class="lvline up">💑 ' + JH.relNm(S, 'love') + '과 연애를 시작했다. 이제 일정표에 데이트 칸이 생긴다.</div>', engaged: '<div class="lvline up">💍 ' + JH.relNm(S, 'love') + '과 결혼을 약속했다.</div>', ex: '<div class="lvline dn">💔 연인과 헤어졌다.</div>' };
    const ls = /^(meeting|blind_date|love_first|love_future|love_cold|breakup|crush_me|crush_got|crush_tempt|love_promise)$/.test(c.id) ? (lvm[c.res.love] || '') : '';
    $('#rs').innerHTML = '<div class="res">' + c.res.text + chips(c.res.d) + lvl + ls + '</div>';
    $('#foot').style.display = 'flex'; $('#foot').innerHTML = '<button class="btn pri" id="nx">계속 ▶</button>'; $('#nx').onclick = go;
    $('#main').scrollTop = 999;
  });
}

// ---------- 미니게임
function miniScreen(c) {
  hud();
  const iv = c.data && c.data.kind === 'interview';
  const head = '<div class="sub">' + (c.act ? '🎮 미니게임' : '📝 전형') + '</div><h2>' + c.title + '</h2>' + (c.intro ? '<div class="sub">' + c.intro + '</div>' : '');
  // 면접: 위쪽에 면접실 그림(면접관과 나), 제목·안내는 그림 속 글 상자로. 다른 미니게임은 예전 그대로.
  const top = iv ? JH.PIC.scene({ env: 'office', t: 0, cls: 'ivpic', me: avatar(), meAt: [18, 46, 70, 'bob'], props: [[c.data.ai ? '🤖' : '🧑‍💼', 62, 40, 66, 'sway'], ['🧑‍💼', 84, 42, 56, 'sway'], ['📋', 73, 66, 30, 'blink']], extra: '<div class="desk"></div>', box: head }) : '<div class="card">' + head + '</div>';
  set(top + '<div id="mg"' + (iv ? ' class="iv"' : '') + '></div>', '');
  MG.run(c.data, $('#mg'), (score, mode, extra) => {
    G.miniDone(S, score, mode, extra); hud();
    const pc = Math.round(score * 100);
    const env = c.cb === 'aMini' ? ((JH.SCENES[(JH.ACT[c.act] || {}).sc] || {}).env || 'indoor') : 'office';
    const lab = c.cb === 'aMini' ? '결과' : ({ doc: '서류 전형', exam: '필기시험', test: '인적성·필기', task: '직무 과제', int: '면접' }[c.stage] || '결과') + ' 점수';
    const pic = JH.PIC.scene({ env, t: 0, cls: 'respic', me: avatar(), meAt: [22, 60, 84], mood: pc >= 70 ? '✨' : pc >= 40 ? '💭' : '💦',
      extra: '<div class="board sboard"><div class="bh">' + lab + '</div><div class="score">' + pc + '점</div></div>', box: c.cb === 'aMini' ? '<div>' + c.res.text + '</div>' : '' });
    let body;
    if (c.cb === 'aMini') body = pic + chips(c.res.d);
    else body = pic + (c.stage === 'doc' && c.data.apps && c.data.apps.length > 1 ? '<div class="card sub">회사별 서류 점수: ' + c.data.apps.map((a) => (a.co || a.n) + ' ' + Math.round(((c.res.per || {})[a.id] || 0) * 100)).join(' · ') + '</div>' : '') + (c.res.note ? '<div class="news" style="background:#ffe3e3;border-color:#ffa8a8">⚠️ ' + c.res.note + '</div>' : '') + c.res.lines.map((l) => '<div class="pass ' + (l.ok ? 'ok' : 'no') + '">' + (l.ok ? '✅' : '❌') + ' ' + l.text + '</div>').join('');
    set(body, '<button class="btn pri" id="nx">계속 ▶</button>'); $('#nx').onclick = go;
  });
}
function hireResScreen(c) {
  const okN = c.res.lines.filter((l) => l.ok).length;
  hud(); set(JH.PIC.scene({ env: 'hall', t: 0, cls: 'respic', tag: '결과', me: avatar(), meAt: [22, 60, 84], mood: okN ? '✨' : '💦',
    extra: '<div class="board"><div class="bh">결과</div><div class="bcells">' + c.res.lines.map((l) => '<i>' + (l.ok ? '✅' : '❌') + '</i>').join('') + '</div></div>' }) + c.res.lines.map((l) => '<div class="pass ' + (l.ok ? 'ok' : 'no') + '">' + (l.ok ? '✅' : '❌') + ' ' + l.text + '</div>').join(''), '<button class="btn pri" id="nx">계속 ▶</button>'); $('#nx').onclick = go;
}
function seasonEnv() { return S && S.P ? { spring: 'outdoor', summer: 'outdoor', fall: 'home', winter: 'night' }[S.P.season] : 'home'; }
function seasonT() { return S && S.P ? { spring: 0, summer: 1, fall: 2, winter: 2 }[S.P.season] : 0; }
function noteScreen(c) { hud(); set(JH.PIC.scene({ env: seasonEnv(), t: seasonT(), cls: 'respic', me: avatar(), meAt: [24, 50, 84], props: [[c.e || '📌', 68, 45, 96, 'bob']], box: c.text }),'<button class="btn pri" id="nx">계속 ▶</button>'); $('#nx').onclick = go; }

// ---------- 정산
function sumScreen(c) {
  hud();
  const t = c.tuition; let tx = '';
  if (c.kind === 't' && c.gpa != null) tx += '<div class="card"><b>🎓 이번 학기 학점 ' + c.gpa.toFixed(2) + '</b> <span class="sub">(누적 ' + c.gpaAll.toFixed(2) + ' / 4.5)</span><br><span class="sub">등록금 ' + t.bill + '만원' + (t.sch ? ' (성적 장학금 ' + Math.round(t.sch * 100) + '% 반영)' : '') + ' · 부모님 ' + t.parents + '만 · 학자금 대출 ' + t.loan + '만</span></div>';
  tx += '<div class="card"><span class="sub">용돈 +' + c.allow + '만 · 생활비 -' + c.live + '만 · 알바·활동 수입은 위 장면에 반영</span>' + c.lines.map((l) => '<br>' + l).join('') + '</div>';
  const pic = JH.PIC.scene({ env: 'home', t: seasonT(), cls: 'sumpic', tag: c.label + ' 정산', top: c.part ? '<span class="pt on">' + c.part + '</span>' : '', me: avatar(), meAt: [22, 60, 84],
    props: [['🧾', 60, 50, 64, 'pulse'], [c.kind === 't' ? '🎓' : '🏖️', 84, 32, 48, 'bob'], ['💰', 82, 66, 44, 'bob']] });
  set(pic + tx + '<div class="card"><div class="sub">쉬고 난 뒤의 변화</div>' + chips(c.d) + '</div>', '<button class="btn pri" id="nx">다음 ▶</button>'); $('#nx').onclick = go;
}

// ---------- 채용
function hirePickScreen(c) {
  hud(); const sel = [];
  const rn = { r: '수시 채용 공고', 1: '상반기 공채 시즌', 2: '하반기 공채 시즌', 3: '겨울 수시·공공 채용', 4: '졸업 후 상반기', 5: '졸업 후 하반기 (마지막 기회)' }[c.round];
  const man = (v) => (v / 1000).toFixed(1).replace(/\.0$/, '') + '천';
  function optHtml(o) {
    const badges = (o.jobOk ? '<span class="bd ok">관심 직무</span>' : '') + (o.indOk ? '<span class="bd ok">관심 산업</span>' : '') + (o.low ? '<span class="bd lo">희망보다 낮음</span>' : '');
    const ds = o.lock ? '🔒 ' + o.lock : (o.band ? '연봉 ' + man(o.band[0]) + '~' + man(o.band[1]) + '만' : '연봉 따로 없음') + ' · 경쟁 ' + o.comp + '<br>보는 것: ' + o.sees;
    return '<button class="opt ' + (sel.indexOf(o.id) >= 0 ? 'on ' : '') + (o.lock ? 'lk' : '') + '" data-id="' + o.id + '" ' + (o.lock ? 'data-lk="1"' : '') + '><div class="nm">' + o.i + ' ' + o.n + (o.tier ? '<span class="tier ' + o.tier + '">' + o.tier + '</span>' : '') + '</div>' + (badges ? '<div class="bds">' + badges + '</div>' : '') + '<div class="ds">' + ds + '</div></button>';
  }
  function draw() {
    const grp = (g) => { const L = c.opts.filter((o) => o.grp === g); return L.length ? '<div class="gh">' + JH.TRACK_GRP[g] + '</div>' + L.map(optHtml).join('') : ''; };
    set('<h2>📨 ' + rn + '</h2>' + (c.news ? '<div class="news">📰 ' + c.news + '</div>' : '') + (c.conv ? '<div class="news" style="background:#e7f5ff;border-color:#a5d8ff">🪪 ' + c.conv + '에서 정규직 전환 제안이 와 있다. 다음 화면에서 고를 수 있다.</div>' : '') +
      (c.returns && c.returns.length ? '<div class="card rets"><b>💞 돌아온 인연</b>' + c.returns.map((r) => '<div class="ret">' + JH.PEOPLE[r.k].e + ' ' + r.text + '</div>').join('') + '<div class="sub" style="margin-top:6px">이 인연은 지원 점수에 보태진다.</div></div>' : '') +
      '<div class="sub" style="margin-bottom:8px">' + (c.roll ? '수시 공고는 최대 2곳. ' : '최대 3곳까지 지원한다. ') + '난이도는 지금 내 능력치와 희망 초봉(' + JH.wantN(S.spec.want) + ') 기준이다.</div>' +
      grp('corp') + grp('pub') + grp('alt'),
      '<button class="btn pri" id="ap">' + (sel.length ? sel.length + '곳 지원하기 ▶' : (c.last ? '이번엔 지원하지 않는다' : '이번엔 건너뛴다')) + '</button>');
    on('[data-id]', (e) => { if (e.dataset.lk) return; const id = e.dataset.id, i = sel.indexOf(id); const top = $('#main').scrollTop; if (i >= 0) sel.splice(i, 1); else if (sel.length < c.max) sel.push(id); draw(); $('#main').scrollTop = top; });
    $('#ap').onclick = () => { G.hirePick(S, sel); go(); };
  }
  draw();
}
function offerScreen(c) {
  hud();
  const sl = (o) => (o.sal ? ' · 연봉 약 ' + o.sal.toLocaleString() + '만' + (o.low ? ' <span class="bd lo">희망보다 낮음</span>' : '') : '');
  set(JH.PIC.scene({ env: seasonEnv(), t: seasonT(), cls: 'evpic', me: avatar(), meAt: [22, 50, 84], mood: '✨', props: [['📬', 68, 45, 100, 'bob'], ['🎉', 50, 16, 30, 'float']],
    box: '<b>합격 소식이 왔다!</b>어디로 갈까? 거절하면 다음 기회를 노려야 한다' + (c.last ? ' (마지막 기회다)' : '') + '.' }) + '<div id="of">' + c.offers.map((o, i) => '<button class="ch" data-i="' + i + '">' + o.i + ' ' + (o.co || '') + ' ' + o.n + sl(o) + '</button>').join('') + '<button class="ch" data-i="-1" style="color:#c92a2a">모두 거절하고 더 도전한다</button></div><div id="rs"></div>', '');
  on('[data-i]', (e) => { G.offerPick(S, +e.dataset.i); $('#of').innerHTML = ''; $('#rs').innerHTML = '<div class="res">' + c.res.text + '</div>'; $('#foot').style.display = 'flex'; $('#foot').innerHTML = '<button class="btn pri" id="nx">계속 ▶</button>'; $('#nx').onclick = go; });
}

// ---------- 엔딩
function endingScreen(c) {
  const v = G.endingView(S); markDex(c.id); if (v.epi && v.epi.marry) markDex('marry'); try { localStorage.removeItem(SAVE); } catch (e) { /* */ }
  hudOv = null; hud();
  const dxx = dex(); const seen = JH.END_ORDER.filter((id) => dxx[id]).length;
  let cf = ''; for (let i = 0; i < 14; i++) cf += '<span class="cf" style="left:' + (i * 7 + 2) + '%;animation-delay:' + (i * 0.25) + 's">' + ['🎉', '✨', '🎊'][i % 3] + '</span>';
  const top = v.top.map((t) => STN[t[0]][2] + ' ' + STN[t[0]][1] + ' ' + Math.round(t[1])).join(' · ');
  set('<div class="end"><div class="pic stage env-stage endpic">' + JH.PIC.bg('stage') + cf + '<div class="em">' + v.e + '</div><div class="stamp">' + v.n + '</div></div><p class="rise" style="animation-delay:.9s">' + v.body + '</p>' +
    (v.sal ? '<div class="card rise" style="text-align:left;animation-delay:1.1s"><b>💰 첫 연봉 약 ' + v.sal.toLocaleString() + '만 원</b><div class="sub">희망 초봉 ' + v.want + (v.lowpay ? ' · 희망보다 낮게 시작했다' : '') + '</div></div>' : '') + '<div class="card rise" style="text-align:left;animation-delay:1.2s"><b>내가 해 온 일</b><div class="chips">' + (v.summary.length ? v.summary.map((s) => '<span class="chip">' + s + '</span>').join('') : '<span class="chip">특별한 경험 없음</span>') + '</div><div class="sub" style="margin-top:8px">학점 ' + v.gpa.toFixed(2) + ' · 강점 ' + top + ' · 돈 ' + v.cash + '만 · 빚 ' + v.debt + '만</div><div class="sub" style="margin-top:4px">시작 스펙: ' + v.spec + '<br>목표: ' + v.job + ' · ' + v.ind + '</div></div>' +
    (v.lb ? '<div class="card rise lbend" style="text-align:left;animation-delay:1.3s"><b>🔙 돌아보기에서 고른 것</b><div class="sub" style="margin-top:4px;font-size:14px;color:#333">' + v.lb.line + '</div>' + (v.lb.echoes.length ? '<div class="sub" style="margin-top:6px">그 시간이 본편에서 돌아온 일 · ' + v.lb.echoes.join(' / ') + '</div>' : '<div class="sub" style="margin-top:6px">이번 판에서는 그때 일이 따로 돌아오지는 않았다.</div>') + '</div>' : '') +
    (v.people.length ? '<div class="card rise people" style="text-align:left;animation-delay:1.35s"><b>같이 보낸 사람들</b>' + v.people.map((p) => '<div class="pl">' + p.e + ' <b>' + p.nm + '</b> <span class="hr">' + HEART(p.lv) + '</span><div>' + p.line + '</div></div>').join('') + '</div>' : '') +
    (v.epi ? '<div class="card rise epi' + (v.epi.marry ? ' marry' : '') + '" style="text-align:left;animation-delay:1.5s"><b>' + (v.epi.marry ? '💍 후일담 - 몇 년 뒤, 결혼' : '📖 후일담') + '</b><p style="margin:6px 0 0">' + v.epi.text + '</p></div>' : '') +
    '<div class="card rise" style="text-align:left;animation-delay:1.7s">' + v.hint + '<div class="sub" style="margin-top:6px">엔딩 도감 ' + seen + ' / ' + JH.END_ORDER.length + (dxx.marry ? ' · 결혼 후일담 ' + dxx.marry + '번' : '') + '</div></div></div>',
    '<button class="btn sm" id="dx">📖 도감</button><button class="btn pri" id="again">다시 하기 ▶</button>');
  $('#dx').onclick = () => openMenu('dex'); $('#again').onclick = title;
}

// ---------- 메뉴
function openMenu(tab) {
  if (typeof tab !== 'string') tab = 'stat';
  menuOn = true; const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'ovm'; $('#app').appendChild(ov);
  function draw(t) {
    let b = '';
    if (t === 'stat') {
      if (!S) b = '<div class="card">게임을 시작하면 볼 수 있다.</div>';
      else b = '<div class="card"><div class="stl">' + JH.STATS.map((s) => '<div class="sr"><span>' + s[2] + ' ' + s[1] + '</span><span class="b"><i style="width:' + S.st[s[0]] + '%"></i></span><b>' + Math.round(S.st[s[0]]) + '</b></div>').join('') + '</div></div>' +
        '<div class="card">🎓 학점 ' + S.gpa.toFixed(2) + ' / 4.5<br><span class="sub">직무 경험이 서류에서 가장 크게 본다. 학점만 올린 캐릭터는 막힌다.</span></div><div class="card"><b>내 목표</b><div class="sub">' + JH.JOBS[S.job].i + ' ' + JH.JOBS[S.job].n + ' · ' + JH.INDS[S.ind] + ' · 희망 초봉 ' + JH.wantN(S.spec.want) + '<br>관심 직무에 맞는 경험 ' + Math.round(G.jobFit(S)) + ' / 12' + (S.job === 'none' ? ' (직무를 정하면 서류에 보탬이 된다)' : '') + '<br>시작 스펙: ' + JH.specLine(S.spec) + '</div></div><div class="card"><b>경험 기록</b><div class="chips">' + (G.summary(S).map((x) => '<span class="chip">' + x + '</span>').join('') || '<span class="sub">아직 없음</span>') + '</div></div>';
    } else if (t === 'rel') {
      if (!S) b = '<div class="card">게임을 시작하면 볼 수 있다.</div>';
      else b = '<div class="sub" style="margin:0 2px 8px">같은 이름의 사람들이 졸업까지 계속 나온다. 따로 칸을 쓰지 않아도, 관련된 활동을 하면 같이 가까워진다.</div>' + G.relView(S).map((r) => '<div class="card rv ' + (r.met ? '' : 'no') + '"><div class="rt"><span class="re">' + (r.met ? r.e : '❔') + '</span><div><b>' + (r.met ? r.nm : '아직 만나지 못한 사람') + '</b> <span class="sub">' + r.role + '</span><div class="hr">' + HEART(r.met ? r.lv : 0) + (r.st ? ' <span class="sub">' + r.st + '</span>' : '') + '</div></div></div>' +
        (r.met ? '<div class="rbar"><i style="width:' + Math.min(100, Math.round((r.next ? r.v / r.next : 1) * 100)) + '%"></i></div><div class="sub">' + (r.lv >= 4 ? '가장 가까운 사이' : '다음 단계까지 ' + Math.max(0, Math.ceil(r.next - r.v)) + ' 더') + ' · 같이 오르는 활동: ' + r.how + '</div>' : '<div class="sub">만나는 계기: ' + r.intro + '</div>') + '</div>').join('');
    } else if (t === 'dex') {
      const d = dex();
      b = '<div class="dx">' + JH.END_ORDER.map((id) => { const E = JH.ENDINGS[id]; const n = d[id]; return n ? '<div class="it"><div class="e">' + E.e + '</div><b>' + E.n + '</b><div class="sub">' + n + '번 도달</div></div>' : '<div class="it no"><div class="e">❔</div>아직 못 본 갈래</div>'; }).join('') + (d.marry ? '<div class="it"><div class="e">💍</div><b>결혼 후일담</b><div class="sub">' + d.marry + '번 도달</div></div>' : '<div class="it no"><div class="e">❔</div>결혼 후일담은 아직</div>') + '</div>';
    } else {
      b = '<div class="card"><button class="btn" id="rs">처음 화면으로 (저장은 유지)</button></div>';
    }
    ov.innerHTML = '<div style="display:flex;gap:6px;margin-bottom:10px"><button class="tab btn sm ' + (t === 'stat' ? 'pri' : '') + '" data-t="stat">📊 능력치</button><button class="btn sm ' + (t === 'rel' ? 'pri' : '') + '" data-t="rel">💞 관계</button><button class="btn sm ' + (t === 'dex' ? 'pri' : '') + '" data-t="dex">📖 도감</button><button class="btn sm ' + (t === 'etc' ? 'pri' : '') + '" data-t="etc">⚙️ 기타</button><button class="btn sm" id="cl" style="margin-left:auto">닫기</button></div>' + b;
    on('[data-t]', (e) => draw(e.dataset.t), ov); $('#cl', ov).onclick = () => { ov.remove(); menuOn = false; };
    if (t === 'etc') $('#rs', ov).onclick = () => { ov.remove(); menuOn = false; title(); };
  }
  draw(tab);
}

// ---------- 시험용 연결 (자동 화면 확인에서 사용)
globalThis.JHUI = {
  get S() { return S; }, go, dispatch, title, setup, hud,
  state(x) { S = x; hud(); },
  demoScene(actId, slot) { const a = JH.ACT[actId]; set(stageHtml(a.sc, slot || 0, a.n, '', '<div class="cap"><b>' + a.i + ' ' + a.n + '</b>' + a.L[0] + '</div>') + '<div class="prog"><i class="on"></i><i></i><i></i><i></i></div>' + chips({ hp: a.d[0], mp: a.d[1], st: Object.assign({}, a.g) }), '<button class="btn">건너뛰기 ⏭</button><button class="btn pri">다음 ▶</button>'); },
  demoMini(kind, ctx, given) { const data = given || G.mini(S, kind, ctx || { level: 2, apps: [{ id: 'mid', co: '세림테크', need: ['직무이해', '책임'] }, { id: 'big', co: '한울전자', need: ['협업', '문제해결'] }] }); set('<div class="card"><div class="sub">🎮 미니게임</div><h2>' + G.MINI_TITLE[kind] + '</h2></div><div id="mg"></div>', ''); MG.run(data, $('#mg'), () => {}); },
  openMenu,
  demoEvent(id) { const e = JH.EV[id]; const c = { t: 'event', id, title: e.t, e: e.e, text: typeof e.x === 'function' ? e.x(S) : e.x, choices: e.ch.map((x) => ({ l: typeof x.l === 'function' ? x.l(S) : x.l })), res: null, who: e.who || null }; S.cur = c; eventScreen(c); },
};
hud(); title();
})();
