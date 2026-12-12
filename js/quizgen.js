// 인적성 문제 생성기. 문제는 매번 새로 만들고, 정답이 하나뿐인 것만 내보낸다.
// 사용: JH.QG.make(R, level, n, focus) -> [{tp,tl,q,table?,opts,ans,t,chk}]   R: () => [0,1) 난수
// level 1(연습·중소) 2(공기업·공시) 3(대기업)
(function () {
'use strict';
const JH = globalThis.JH = globalThis.JH || {};
const QG = JH.QG = {};
const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
const pick = (R, a) => a[Math.floor(R() * a.length)];
function shuf(R, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
const comma = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// 보기 만들기: ans 와 오답 후보에서 서로 다른 4개
function mk(R, ans, wr, fmt, allowNeg) {
  fmt = fmt || String;
  const seen = new Set([fmt(ans)]); const w = [];
  shuf(R, wr).forEach((v) => { const s = fmt(v); if (Number.isFinite(v) && !seen.has(s) && (allowNeg || v > 0)) { seen.add(s); w.push(v); } });
  let g = 0;
  while (w.length < 3 && g++ < 300) {
    const step = Math.max(1, Math.round(Math.abs(ans) * 0.06));
    const v = ans + ri(R, 1, 6) * step * (R() < 0.5 ? -1 : 1); const s = fmt(v);
    if (!seen.has(s) && (allowNeg || v > 0)) { seen.add(s); w.push(v); }
  }
  const all = shuf(R, [ans].concat(w.slice(0, 3)));
  return { opts: all.map(fmt), ans: all.indexOf(ans) };
}

// 글자 보기용: 후보에서 서로 다른 오답 3개를 고른다(모자라면 null)
function mkS(R, ans, wr) {
  const seen = new Set([ans]); const w = [];
  shuf(R, wr).forEach((v) => { if (!seen.has(v)) { seen.add(v); w.push(v); } });
  if (w.length < 3) return null;
  const all = shuf(R, [ans].concat(w.slice(0, 3)));
  return { opts: all, ans: all.indexOf(ans) };
}

// ---------------- 수열
// 풀이기: 보이는 앞부분에 맞는 모든 규칙이 예측하는 다음 값의 집합
function seqPredict(t) {
  const n = t.length, out = new Set(); const d = []; for (let i = 1; i < n; i++) d.push(t[i] - t[i - 1]);
  if (d.length >= 2 && d.every((x) => x === d[0])) out.add(t[n - 1] + d[0]);                                  // 등차
  if (n >= 3 && t[0] !== 0 && t[1] % t[0] === 0) { const r = t[1] / t[0]; if (r !== 0 && t.every((x, i) => i === 0 || x === t[i - 1] * r)) out.add(t[n - 1] * r); } // 등비
  if (d.length >= 3) { const dd = d.slice(1).map((x, i) => x - d[i]); if (dd.every((x) => x === dd[0])) out.add(t[n - 1] + d[d.length - 1] + dd[0]); } // 계차가 등차
  if (d.length >= 4 && d.every((x, i) => i < 2 || x === d[i - 2])) out.add(t[n - 1] + d[d.length - 2]);       // 번갈아 더하고 빼기
  if (n >= 4) for (let s = 0; s <= 6; s++) { const c = t[0] - s * s; if (t.every((x, i) => x === (i + s) * (i + s) + c)) out.add((n + s) * (n + s) + c); } // 제곱수 + 상수
  if (n >= 5 && t.every((x, i) => i < 2 || x === t[i - 1] + t[i - 2])) out.add(t[n - 1] + t[n - 2]);          // 앞 두 수의 합
  if (n >= 6) {                                                                                                 // 홀짝 따로
    const A = t.filter((_, i) => i % 2 === 0), B = t.filter((_, i) => i % 2 === 1);
    const ar = (x) => x.length >= 3 && x.every((v, i) => i < 2 || v - x[i - 1] === x[1] - x[0]);
    if (ar(A) && ar(B)) { const X = n % 2 === 0 ? A : B; out.add(X[X.length - 1] + X[1] - X[0]); }
  }
  if (n >= 4) for (const p of [2, 3, 4, -2]) { const c = t[1] - p * t[0]; if (t.every((x, i) => i === 0 || x === p * t[i - 1] + c)) out.add(p * t[n - 1] + c); } // 곱하고 더하기
  return out;
}
QG.seqPredict = seqPredict;
function genSeq(R, level) {
  const fams = level <= 1 ? ['arith', 'arith', 'geo', 'dd'] : level === 2 ? ['arith', 'geo', 'dd', 'alt', 'sq', 'fib', 'aff'] : ['dd', 'alt', 'sq', 'fib', 'aff', 'inter', 'inter', 'geo'];
  for (let tr = 0; tr < 200; tr++) {
    const f = pick(R, fams); let t = [], n = 5, rule = '';
    if (f === 'arith') { const a = ri(R, 2, 30), d = pick(R, [2, 3, 4, 5, 6, 7, 8, 9, -3, -4, -5]); n = 5; for (let i = 0; i < 6; i++) t.push(a + d * i); rule = '일정하게 ' + (d > 0 ? '+' : '') + d; }
    else if (f === 'geo') { const a = ri(R, 1, 4), r = ri(R, 2, 3); n = level >= 2 ? 5 : 4; for (let i = 0; i < n + 1; i++) t.push(a * Math.pow(r, i)); rule = '×' + r; }
    else if (f === 'dd') { const a = ri(R, 1, 9), d0 = ri(R, 1, 3), k = ri(R, 1, 3); n = 5; t = [a]; for (let i = 0; i < 5; i++) t.push(t[i] + d0 + k * i); rule = '차이가 ' + d0 + '씩 늘어남'; }
    else if (f === 'alt') { const a = ri(R, 8, 24), u = ri(R, 4, 10), w = ri(R, 1, u - 1); n = 6; t = [a]; for (let i = 0; i < 6; i++) t.push(t[i] + (i % 2 === 0 ? u : -w)); rule = '+' + u + ', -' + w + ' 반복'; }
    else if (f === 'sq') { const s = ri(R, 1, 4), c = ri(R, -3, 6); n = 5; for (let i = 0; i < 6; i++) t.push((i + s) * (i + s) + c); rule = '제곱수'; }
    else if (f === 'fib') { const a = ri(R, 1, 5), b = ri(R, 1, 7); n = 6; t = [a, b]; for (let i = 2; i < 7; i++) t.push(t[i - 1] + t[i - 2]); rule = '앞 두 수의 합'; }
    else if (f === 'aff') { const p = pick(R, [2, 3]), c = pick(R, [-3, -2, -1, 1, 2, 3, 4]), a = ri(R, 1, 4); n = 5; t = [a]; for (let i = 0; i < 5; i++) t.push(p * t[i] + c); rule = '×' + p + (c > 0 ? '+' : '') + c; }
    else { const a1 = ri(R, 1, 12), d1 = ri(R, 2, 6), b1 = ri(R, 20, 40), d2 = pick(R, [-2, -3, -4, 3, 4, 5]); n = 7; for (let i = 0; i < 8; i++) t.push(i % 2 === 0 ? a1 + d1 * (i / 2) : b1 + d2 * ((i - 1) / 2)); rule = '홀수 번째와 짝수 번째가 따로'; }
    const shown = t.slice(0, n), ans = t[n];
    if (t.some((x) => Math.abs(x) > 999 || x < -50)) continue;
    const pr = seqPredict(shown); if (pr.size !== 1 || !pr.has(ans)) continue;
    const dl = shown[n - 1] - shown[n - 2];
    const m = mk(R, ans, [ans + 1, ans - 1, ans + dl, ans - dl, shown[n - 1] + dl, ans + 2, ans - 2, shown[n - 1] * 2, ans + 10, ans - 10], null, true);
    return { tp: 'seq', tl: '수열', q: '다음에 올 수는?\n' + shown.join(', ') + ', ?', opts: m.opts, ans: m.ans, t: 32, chk: { shown, ans } };
  }
  throw new Error('seq gen');
}

// ---------------- 도형·규칙
const SHP = ['■', '▲', '●', '◆', '★'];
const ARR = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
const COL = ['🔴', '🟡', '🔵'];
// 한 속성의 열에서 다음 값 후보: 주기 p(1~4)로 두 번 이상 확인되는 것, 숫자면 등차도
function attrPredict(a, numeric) {
  const n = a.length, out = new Set();
  for (let p = 1; p <= 4; p++) { if (n - p < 2) continue; let ok = true; for (let i = p; i < n; i++) if (a[i] !== a[i - p]) { ok = false; break; } if (ok) out.add(a[n - p]); }
  if (numeric && n >= 3) { const d = a[1] - a[0]; if (a.every((x, i) => i === 0 || x - a[i - 1] === d)) out.add(a[n - 1] + d); }
  return out;
}
QG.attrPredict = attrPredict;
function genFig(R, level) {
  const kinds = level <= 1 ? ['cyc', 'latin', 'rot'] : ['cyc', 'latin', 'latin2', 'rot'];
  for (let tr = 0; tr < 200; tr++) {
    const kd = pick(R, kinds);
    if (kd === 'cyc') {
      const p = pick(R, [2, 3]), sh = shuf(R, SHP).slice(0, p); const n = 6;
      const cnt = level <= 1 ? null : (level === 2 ? 'inc' : 'cyc2');
      const cs = []; const shp = []; const cn = [];
      let c0 = ri(R, 1, 2); const cv = shuf(R, [1, 2, 3, 4]).slice(0, 2);
      for (let i = 0; i < n + 1; i++) { shp.push(sh[i % p]); cn.push(cnt === null ? 1 : cnt === 'inc' ? c0 + i : cv[i % 2]); }
      if (cnt === 'inc' && c0 + n > 7) continue;
      const cell = (i) => shp[i].repeat(cn[i]);
      const a1 = attrPredict(shp.slice(0, n), false), a2 = attrPredict(cn.slice(0, n), true);
      if (a1.size !== 1 || !a1.has(shp[n])) continue; if (cnt !== null && (a2.size !== 1 || !a2.has(cn[n]))) continue;
      const ans = cell(n); const wr = [shp[n].repeat(Math.max(1, cn[n] + 1)), sh[(n + 1) % p].repeat(cn[n]), shp[n].repeat(Math.max(1, cn[n] - 1)), shp[n - 1].repeat(cn[n]), shp[n].repeat(cn[n - 1])];
      const m = mkS(R, ans, wr); if (!m) continue;
      const seq = []; for (let i = 0; i < n; i++) seq.push(cell(i));
      return { tp: 'fig', tl: '도형 규칙', q: '규칙을 찾아 ?에 들어갈 것을 고르세요.\n' + seq.join('  ') + '  ?', opts: m.opts, ans: m.ans, t: 38, chk: { kind: 'cyc', shp: shp.slice(0, n), cn: cn.slice(0, n), cnt: cnt !== null, ans } };
    }
    if (kd === 'latin' || kd === 'latin2') {
      const sy = shuf(R, SHP).slice(0, 3); const two = kd === 'latin2';
      const s1 = ri(R, 1, 2), s2 = ri(R, 1, 2); const ro = shuf(R, [0, 1, 2]), co = shuf(R, [0, 1, 2]);
      const cc = shuf(R, COL);
      const sym = (r, c) => sy[(co[c] + ro[r] * s1) % 3];
      const col = (r, c) => cc[(co[c] * 2 + ro[r] * s2 + 0) % 3];
      // 색 배열이 라틴이 되도록 확인
      const g = []; for (let r = 0; r < 3; r++) { g.push([]); for (let c = 0; c < 3; c++) g[r].push({ s: sym(r, c), c: two ? col(r, c) : '' }); }
      const lat = (f) => { for (let r = 0; r < 3; r++) { if (new Set(g[r].map(f)).size < 3) return false; } for (let c = 0; c < 3; c++) { if (new Set(g.map((row) => f(row[c]))).size < 3) return false; } return true; };
      if (!lat((x) => x.s) || (two && !lat((x) => x.c))) continue;
      const hr = ri(R, 0, 2), hc = ri(R, 0, 2); const tgt = g[hr][hc]; const str = (x) => x.c + x.s;
      const rows = g.map((row, r) => row.map((x, c) => (r === hr && c === hc ? '❔' : str(x))).join('  '));
      const other = SHP.filter((x) => sy.indexOf(x) < 0)[0];
      const cand = [];
      sy.forEach((s) => { if (!two) cand.push(s); }); if (!two) cand.push(other);
      if (two) { sy.forEach((s) => COL.forEach((c) => cand.push(c + s))); }
      const ans = str(tgt); const wr = cand.filter((x) => x !== ans);
      const m = mkS(R, ans, two ? [tgt.c + sy.filter((s) => s !== tgt.s)[0], COL.filter((c) => c !== tgt.c)[0] + tgt.s, COL.filter((c) => c !== tgt.c)[1] + tgt.s, tgt.c + sy.filter((s) => s !== tgt.s)[1]] : wr);
      if (!m) continue;
      return { tp: 'fig', tl: '도형 규칙', q: '가로·세로 줄마다 규칙이 있습니다. ❔에 들어갈 것은?\n' + rows.join('\n'), opts: m.opts, ans: m.ans, t: 38, chk: { kind: 'latin', grid: g.map((row) => row.map((x) => str(x))), hr, hc, ans } };
    }
    if (kd === 'rot') {
      const n = 5; const inc = level >= 2 && R() < 0.6; const s0 = ri(R, 1, 3) * (R() < 0.5 ? 1 : -1); const a0 = ri(R, 0, 7);
      const t = [a0]; let step = s0; for (let i = 0; i < n; i++) { t.push(((t[i] + step) % 8 + 8) % 8); if (inc) step += (s0 > 0 ? 1 : -1); }
      const shown = t.slice(0, n), ans = t[n];
      // 풀이: 회전 폭 일정 / 회전 폭이 1씩 커짐 두 가지 규칙
      const dif = []; for (let i = 1; i < n; i++) dif.push(((shown[i] - shown[i - 1]) % 8 + 8) % 8);
      const pr = new Set();
      if (dif.every((x) => x === dif[0])) pr.add((shown[n - 1] + dif[0]) % 8);
      for (const sg of [1, -1]) { let ok = true; for (let i = 1; i < dif.length; i++) if (((dif[i] - dif[i - 1]) % 8 + 8) % 8 !== (sg > 0 ? 1 : 7)) ok = false; if (ok) pr.add((((shown[n - 1] + dif[dif.length - 1] + sg) % 8) + 8) % 8); }
      if (pr.size !== 1 || !pr.has(ans)) continue;
      const wr = []; for (let k = 0; k < 8; k++) if (k !== ans) wr.push(ARR[k]);
      const m = mkS(R, ARR[ans], wr); if (!m) continue;
      return { tp: 'fig', tl: '도형 규칙', q: '화살표가 규칙대로 돌고 있습니다. 물음표에 올 화살표는?\n' + shown.map((x) => ARR[x]).join('   ') + '   ?', opts: m.opts, ans: m.ans, t: 34, chk: { kind: 'rot', shown, ans } };
    }
  }
  throw new Error('fig gen');
}

// ---------------- 자료해석
const TBL = [
  { rows: ['영업1팀', '영업2팀', '기획팀', '개발팀', '운영팀'], unit: '억 원', what: '매출' },
  { rows: ['A제품', 'B제품', 'C제품', 'D제품', 'E제품'], unit: '만 개', what: '판매량' },
  { rows: ['서울', '부산', '대구', '광주', '대전'], unit: '만 명', what: '방문자' },
];
function genData(R, level) {
  const kinds = level <= 1 ? ['sum', 'diff', 'avg'] : level === 2 ? ['sum', 'diff', 'growth', 'share', 'avg', 'maxdiff'] : ['growth', 'share', 'maxgrowth', 'maxdiff', 'sumdiff'];
  for (let tr = 0; tr < 300; tr++) {
    const T = pick(R, TBL); const nr = level >= 3 ? 4 : 3; const rows = T.rows.slice(0, nr); const cols = pick(R, [['1분기', '2분기', '3분기', '4분기'], ['2022년', '2023년', '2024년', '2025년']]);
    const lo = level <= 1 ? 4 : 8, hi = level <= 1 ? 20 : 40; // 10 단위
    const v = rows.map(() => cols.map(() => ri(R, lo, hi) * 10));
    const kd = pick(R, kinds); let q, ans, wr, fmt = (x) => comma(x) + T.unit, chk;
    const r1 = ri(R, 0, nr - 1); let r2 = ri(R, 0, nr - 1); if (r2 === r1) r2 = (r1 + 1) % nr; const c1 = ri(R, 0, 3);
    if (kd === 'sum') { ans = v[r1].reduce((a, b) => a + b, 0); q = rows[r1] + '의 4개 기간 ' + T.what + ' 합계는?'; wr = [ans - v[r1][c1], ans + 10, ans - 10, ans + v[r1][c1], Math.round(ans / 4)]; chk = { kd, r1 }; }
    else if (kd === 'avg') { const s = v[r1].reduce((a, b) => a + b, 0); if (s % 20) v[r1][3] += 10; const s2 = v[r1].reduce((a, b) => a + b, 0); if (s2 % 4) continue; ans = s2 / 4; q = rows[r1] + '의 기간 평균 ' + T.what + '은?'; wr = [s2, ans + 10, ans - 10, ans + 20, Math.round(s2 / 3)]; chk = { kd, r1 }; }
    else if (kd === 'diff') { if (v[r1][c1] === v[r2][c1]) continue; const a = Math.max(v[r1][c1], v[r2][c1]), b = Math.min(v[r1][c1], v[r2][c1]); ans = a - b; q = cols[c1] + ' ' + gwa(rows[r1]) + ' ' + rows[r2] + '의 ' + T.what + ' 차이는?'; wr = [a + b, ans + 10, ans - 10, ans + 20]; chk = { kd, r1, r2, c1 }; }
    else if (kd === 'maxdiff') { const df = cols.map((_, c) => Math.abs(v[r1][c] - v[r2][c])); ans = Math.max.apply(null, df); if (df.filter((x) => x === ans).length > 1 && false) continue; q = gwa(rows[r1]) + ' ' + rows[r2] + '의 ' + T.what + ' 차이가 가장 큰 기간의 차이는?'; wr = df.filter((x) => x !== ans).concat([ans + 10, ans - 10, ans + 20]); chk = { kd, r1, r2 }; }
    else if (kd === 'sumdiff') { const a = v[r1].reduce((x, y) => x + y, 0), b = v[r2].reduce((x, y) => x + y, 0); if (a === b) continue; ans = Math.abs(a - b); q = gwa(rows[r1]) + ' ' + rows[r2] + '의 4개 기간 ' + T.what + ' 합계 차이는?'; wr = [a + b, ans + 10, ans - 10, ans + 40]; chk = { kd, r1, r2 }; }
    else if (kd === 'growth') {
      const a = pick(R, [40, 60, 80, 100, 120, 140, 160, 200, 240, 300]), g = pick(R, [10, 20, 25, 30, 40, 50]); const b = a * (100 + g) / 100; if (b !== Math.round(b)) continue;
      const cc = ri(R, 0, 2); v[r1][cc] = a; v[r1][cc + 1] = b; ans = g; fmt = (x) => x + '%'; q = rows[r1] + '의 ' + cols[cc] + ' 대비 ' + cols[cc + 1] + ' ' + T.what + ' 증가율은?'; wr = [g + 5, g - 5, g + 10, Math.round((b - a) / b * 100), Math.round(b - a)]; chk = { kd, r1, cc };
    }
    else if (kd === 'maxgrowth') {
      const gs = shuf(R, [10, 20, 25, 50, 20, 25]).slice(0, 3); let a = pick(R, [80, 100, 160, 200, 400]); const row = [a]; let okk = true;
      for (const g of gs) { const b = row[row.length - 1] * (100 + g) / 100; if (b !== Math.round(b)) { okk = false; break; } row.push(b); }
      if (!okk) continue; const mx = Math.max.apply(null, gs); if (gs.filter((x) => x === mx).length > 1) continue;
      v[r1] = row; ans = mx; fmt = (x) => x + '%'; q = rows[r1] + '의 ' + T.what + ' 증가율(전 기간 대비) 중 가장 큰 값은?'; wr = gs.filter((x) => x !== mx).concat([mx + 5, mx - 5, mx + 10]); chk = { kd, r1 };
    }
    else if (kd === 'share') {
      const tot = pick(R, [200, 250, 400, 500]); const cc = ri(R, 0, 3); const part = nr; const base = []; let left = tot;
      for (let r = 0; r < part - 1; r++) { const x = ri(R, 2, Math.max(2, Math.floor(left / (part - r) / 5))) * 5; base.push(x); left -= x; }
      if (left <= 0) continue; base.push(left); const sh = shuf(R, base); for (let r = 0; r < nr; r++) v[r][cc] = sh[r];
      const val = v[r1][cc]; const pc = val * 100 / tot; if (pc !== Math.round(pc) || pc < 5) continue;
      ans = pc; fmt = (x) => x + '%'; q = cols[cc] + ' 전체 ' + T.what + ' 중 ' + rows[r1] + '의 비중은?'; wr = [Math.round(val / (tot - val) * 100), pc + 5, pc - 5, pc + 10, Math.round(val)]; chk = { kd, r1, cc };
    }
    if (!(ans > 0)) continue; if (v.some((row) => row.some((x) => !(x > 0) || x !== Math.round(x)))) continue;
    const m = mk(R, ans, wr, fmt); if (new Set(m.opts).size < 4) continue;
    return { tp: 'data', tl: '자료해석', q: '[' + T.what + ' 단위: ' + T.unit + ']\n' + q, table: { head: [''].concat(cols), rows: rows.map((n, r) => [n].concat(v[r])) }, opts: m.opts, ans: m.ans, t: level >= 3 ? 55 : 48, chk: Object.assign({ ans, v, rows, cols }, chk) };
  }
  throw new Error('data gen');
}

// ---------------- 언어 추리
const NAMES = ['가영', '나래', '다솜', '라온', '마루'];
const bat = (w) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c % 28 !== 0; };
const eun = (w) => w + (bat(w) ? '은' : '는'), gwa = (w) => w + (bat(w) ? '과' : '와');
function perms(n) { const o = []; const a = []; (function rec(u) { if (a.length === n) { o.push(a.slice()); return; } for (let i = 0; i < n; i++) if (!u[i]) { u[i] = 1; a.push(i); rec(u); a.pop(); u[i] = 0; } })([]); return o; }
function genOrder(R, level) {
  const n = level >= 3 ? 5 : 4; const names = NAMES.slice(0, n); const P = perms(n);
  for (let tr = 0; tr < 200; tr++) {
    const hid = shuf(R, [0, 1, 2, 3, 4].slice(0, n)); // hid[pos] = 사람 번호 (pos: 0..n-1)
    const posOf = []; hid.forEach((p, i) => { posOf[p] = i; });
    const S = [];
    for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) if (x !== y) {
      S.push({ t: eun(names[x]) + ' ' + names[y] + '보다 앞에 선다.', f: (po) => po[x] < po[y] });
      S.push({ t: eun(names[x]) + ' ' + names[y] + '의 바로 뒤에 선다.', f: (po) => po[x] === po[y] + 1 });
      S.push({ t: gwa(names[x]) + ' ' + names[y] + ' 사이에는 정확히 한 명이 서 있다.', f: (po) => Math.abs(po[x] - po[y]) === 2 });
    }
    for (let x = 0; x < n; x++) {
      S.push({ t: eun(names[x]) + ' 맨 앞이 아니다.', f: (po) => po[x] !== 0 }); S.push({ t: eun(names[x]) + ' 맨 뒤가 아니다.', f: (po) => po[x] !== n - 1 });
      S.push({ t: eun(names[x]) + ' 짝수 번째에 선다.', f: (po) => (po[x] + 1) % 2 === 0 }); S.push({ t: eun(names[x]) + ' 홀수 번째에 선다.', f: (po) => (po[x] + 1) % 2 === 1 });
    }
    const T = shuf(R, S.filter((s) => s.f(posOf)));
    const cnt = (st) => { let c = 0; for (const pm of P) { const po = []; pm.forEach((p, i) => { po[p] = i; }); if (st.every((s) => s.f(po))) c++; } return c; };
    let used = []; for (const s of T) { used.push(s); if (cnt(used) === 1) break; if (used.length > 8) break; }
    if (cnt(used) !== 1) continue;
    for (let i = used.length - 1; i >= 0; i--) { const tmp = used.slice(0, i).concat(used.slice(i + 1)); if (cnt(tmp) === 1) used = tmp; }
    if (used.length < 3 || used.length > (n === 4 ? 4 : 5)) continue;
    const k = ri(R, 1, n); const who = hid[k - 1];
    const cands = shuf(R, names.map((_, i) => i).filter((i) => i !== who)).slice(0, 3).concat([who]);
    const opt = shuf(R, cands); const strs = opt.map((i) => names[i]);
    return { tp: 'logic', tl: '언어 추리', q: names.length + '명이 한 줄로 서 있습니다. 조건이 모두 참일 때, 앞에서 ' + k + '번째는?\n' + shuf(R, used).map((s, i) => (i + 1) + '. ' + s.t).join('\n'), opts: strs, ans: opt.indexOf(who), t: 55, chk: { kind: 'order', n, stm: used.map((s) => s.t), k, ansName: names[who] } };
  }
  throw new Error('order gen');
}
function genLiar(R, level) {
  const n = level >= 3 ? 4 : 3; const names = NAMES.slice(0, n);
  for (let tr = 0; tr < 300; tr++) {
    const st = []; for (let i = 0; i < n; i++) { let j = ri(R, 0, n - 1); if (j === i) j = (j + 1) % n; st.push({ j, liar: R() < 0.5 }); }
    // 시나리오: 거짓말쟁이는 정확히 한 명 L
    const okL = []; for (let L = 0; L < n; L++) {
      let ok = true; for (let i = 0; i < n; i++) { const claimTrue = st[i].liar ? st[i].j === L : st[i].j !== L; const truthful = i !== L; if (claimTrue !== truthful) { ok = false; break; } }
      if (ok) okL.push(L);
    }
    if (okL.length !== 1) continue; const L = okL[0];
    const strs = names.map((x, i) => x + ': "' + eun(names[st[i].j]) + (st[i].liar ? ' 거짓말을 한다."' : ' 진실을 말한다."'));
    const opt = names.slice(); if (n === 3) opt.push('알 수 없다'); const o2 = shuf(R, opt);
    return { tp: 'logic', tl: '언어 추리', q: names.length + '명 중 정확히 한 명만 거짓말을 합니다. 거짓말을 하는 사람은?\n' + strs.join('\n'), opts: o2, ans: o2.indexOf(names[L]), t: 55, chk: { kind: 'liar', n, st, ansName: names[L] } };
  }
  throw new Error('liar gen');
}
function genLogic(R, level) { return level >= 2 && R() < 0.4 ? genLiar(R, level) : genOrder(R, level); }

// ---------------- 응용 계산
let WORK2 = null, WORK3 = null;
function work2() { if (WORK2) return WORK2; WORK2 = []; for (let a = 4; a <= 60; a++) for (let b = a; b <= 60; b++) if ((a * b) % (a + b) === 0 && a * b / (a + b) >= 2 && a !== b) WORK2.push([a, b, a * b / (a + b)]); return WORK2; }
function work3() { if (WORK3) return WORK3; WORK3 = []; for (let a = 6; a <= 40; a++) for (let b = a; b <= 60; b++) for (let c = b; c <= 60; c++) { const num = a * b * c, den = a * b + b * c + a * c; if (num % den === 0 && num / den >= 2 && a !== b && b !== c) WORK3.push([a, b, c, num / den]); } return WORK3; }
function genCalc(R, level) {
  const kinds = level <= 1 ? ['work', 'meet', 'avg', 'ratio'] : level === 2 ? ['work', 'meet', 'avg', 'ratio', 'conc', 'profit', 'age'] : ['work3', 'meet', 'conc', 'profit', 'age', 'conc2'];
  for (let tr = 0; tr < 300; tr++) {
    const kd = pick(R, kinds); let q, ans, wr, fmt = String, chk;
    if (kd === 'work') { const [a, b, x] = pick(R, work2()); q = '가영은 혼자 하면 ' + a + '일, 나래는 혼자 하면 ' + b + '일 걸리는 일이 있다. 둘이 함께 하면 며칠이 걸릴까?'; ans = x; wr = [(a + b) / 2, a + b, b - a, x + 1, x - 1, Math.round((a + b) / 3)]; fmt = (z) => z + '일'; chk = { kd, a, b }; }
    else if (kd === 'work3') { const [a, b, c, x] = pick(R, work3()); q = '가영 혼자 ' + a + '일, 나래 혼자 ' + b + '일, 다솜 혼자 ' + c + '일 걸리는 일이 있다. 셋이 함께 하면 며칠이 걸릴까?'; ans = x; wr = [x + 1, x - 1, Math.round((a + b + c) / 3), Math.round(a * b / (a + b)), x + 2, x - 2]; fmt = (z) => z + '일'; chk = { kd, a, b, c }; }
    else if (kd === 'meet') {
      const va = pick(R, [40, 50, 60, 70, 80]), vb = pick(R, [30, 40, 50, 60, 90]), t = pick(R, [6, 12, 15, 18, 24, 30, 36, 45, 48]); const s = va + vb; if ((s * t) % 60) continue; const D = s * t / 60; if (D < 4) continue;
      q = '가영은 시속 ' + va + 'km, 나래는 시속 ' + vb + 'km로 ' + D + 'km 떨어진 두 지점에서 서로를 향해 동시에 출발했다. 몇 분 뒤에 만날까?'; ans = t; wr = [t * 2, Math.round(D / va * 60), Math.round(D / vb * 60), t + 6, t - 6, Math.round(D / (va - vb || 10) * 60)]; fmt = (z) => z + '분'; chk = { kd, va, vb, D };
    }
    else if (kd === 'avg') { const n = ri(R, 4, 8), m = ri(R, 60, 82), k = ri(R, 1, 3); const nw = (n + 1) * (m + k) - n * m; if (nw > 100) continue; q = n + '명의 평균 점수는 ' + m + '점이다. 한 명이 새로 들어와 평균이 ' + (m + k) + '점이 되었다. 새로 들어온 사람의 점수는?'; ans = nw; wr = [m + k, m + (n + 1) * k - k, nw - n, nw + n, 2 * (m + k) - m, m + 2 * k]; fmt = (z) => z + '점'; chk = { kd, n, m, k }; }
    else if (kd === 'ratio') { const p = ri(R, 2, 5), q2 = ri(R, p + 1, 8); const T = (p + q2) * ri(R, 4, 12); q = '가영과 나래가 가진 구슬의 비는 ' + p + ':' + q2 + '이고, 합은 ' + T + '개다. 나래가 가영보다 몇 개 더 많을까?'; ans = T * (q2 - p) / (p + q2); wr = [T * q2 / (p + q2), T * p / (p + q2), T / (p + q2), ans + (p + q2), ans * 2]; fmt = (z) => z + '개'; chk = { kd, p, q2, T }; }
    else if (kd === 'conc') {
      const a = pick(R, [5, 10, 15, 20, 25]), x = pick(R, [100, 200, 300, 400, 500, 600]), y = pick(R, [100, 150, 200, 250, 300, 400]); const salt = a * x / 100; if (salt !== Math.round(salt)) continue; const c = salt * 100 / (x + y); if (c !== Math.round(c) || c < 2) continue;
      q = a + '% 소금물 ' + x + 'g에 물 ' + y + 'g을 더 넣었다. 새 소금물의 농도는?'; ans = c; wr = [a - 2, a / 2, Math.round(salt * 100 / y), c + 2, c - 1, Math.round(a * x / (x + y))]; fmt = (z) => z + '%'; chk = { kd, a, x, y };
    }
    else if (kd === 'conc2') {
      const a = pick(R, [10, 20, 25]), x = pick(R, [200, 300, 400, 500]), z = pick(R, [20, 30, 40, 50, 60, 100]); const salt = a * x / 100; const c = (salt + z) * 100 / (x + z); if (c !== Math.round(c)) continue;
      q = a + '% 소금물 ' + x + 'g에 소금 ' + z + 'g을 더 녹였다. 새 소금물의 농도는?'; ans = c; wr = [a + Math.round(z / 10), Math.round(z * 100 / (x + z)), a + 5, c + 3, c - 2, Math.round((salt + z) * 100 / x)]; fmt = (w) => w + '%'; chk = { kd, a, x, z };
    }
    else if (kd === 'profit') {
      const cost = pick(R, [10000, 12000, 15000, 20000, 25000, 30000, 40000, 50000]), p = pick(R, [20, 25, 30, 40, 50]), d = pick(R, [10, 20, 25, 30]);
      const list = cost * (100 + p) / 100, sale = list * (100 - d) / 100; if (list !== Math.round(list) || sale !== Math.round(sale) || sale <= cost) continue;
      q = '원가 ' + comma(cost) + '원인 물건에 ' + p + '%의 이익을 붙여 정가를 정하고, 정가의 ' + d + '%를 할인해 팔았다. 이 물건 한 개의 이익은?'; ans = sale - cost; wr = [list - cost, cost * p / 100, cost * (p - d) / 100, list * d / 100, sale, ans + 500, ans - 500, ans + 1000]; fmt = (w) => comma(w) + '원'; chk = { kd, cost, p, d };
    }
    else if (kd === 'age') {
      const m = pick(R, [4, 5, 6, 7]), k = pick(R, [2, 3]); if (m <= k) continue; const t = ri(R, 2, 12); const num = (k - 1) * t; if (num % (m - k)) continue; const s = num / (m - k); if (s < 6 || s > 22) continue;
      q = '지금 아버지의 나이는 아들의 ' + m + '배이다. ' + t + '년 뒤에는 아버지의 나이가 아들의 ' + k + '배가 된다. 지금 아들의 나이는?'; ans = s; wr = [s + 2, s - 2, s + t, m * s, s + 1, s - 1, t * 2 + 1]; fmt = (w) => w + '살'; chk = { kd, m, k, t };
    }
    if (!(ans > 0) || ans !== Math.round(ans)) continue;
    const m = mk(R, ans, wr, fmt); if (new Set(m.opts).size < 4) continue;
    return { tp: 'calc', tl: '응용 계산', q, opts: m.opts, ans: m.ans, t: level >= 3 ? 60 : 55, chk: Object.assign({ ans }, chk) };
  }
  throw new Error('calc gen');
}

const GEN = { seq: genSeq, fig: genFig, data: genData, logic: genLogic, calc: genCalc };
QG.GEN = GEN;
const TYPES = { 1: ['seq', 'fig', 'calc'], 2: ['seq', 'fig', 'data', 'logic', 'calc'], 3: ['seq', 'fig', 'data', 'logic', 'calc'] };
QG.make = function (R, level, n, focus) {
  level = Math.max(1, Math.min(3, level || 1)); let ty = shuf(R, focus && focus.length ? focus.slice() : TYPES[level]); const out = [];
  while (out.length < n) { const t = out.length < ty.length ? ty[out.length] : pick(R, ty); out.push(GEN[t](R, level)); }
  return out;
};
QG.TL = { seq: '수열', fig: '도형 규칙', data: '자료해석', logic: '언어 추리', calc: '응용 계산' };
})();
