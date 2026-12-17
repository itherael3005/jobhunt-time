// 그림 중심 화면(12-17): 화면 위쪽 절반을 차지하는 장면 그림. 바탕은 코드로 그린 SVG, 사람·물건은 기존 이모지.
// 규칙·숫자·글은 건드리지 않는다. ui.js 가 JH.PIC.scene(...) 으로 그림 HTML 을 받아 화면 위에 놓는다.
(function () {
'use strict';
const JH = globalThis.JH = globalThis.JH || {};
const svg = (body, cls) => '<svg class="bg ' + (cls || '') + '" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + body + '</svg>';
const R = (x, y, w, h, f, o) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '"' + (o ? ' ' + o : '') + '/>';
const C = (x, y, r, f, o) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"' + (o ? ' ' + o : '') + '/>';
const cloud = (x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" fill="#fff" opacity=".9"><ellipse cx="0" cy="0" rx="26" ry="11"/><ellipse cx="-14" cy="-6" rx="13" ry="10"/><ellipse cx="10" cy="-9" rx="15" ry="12"/></g>';
const STARS = [[22, 20], [60, 44], [96, 14], [140, 36], [182, 12], [230, 30], [268, 52], [300, 18], [342, 40], [380, 16], [44, 82], [160, 70], [252, 86], [362, 78]];
function books(x, y, w) { let o = '', cx = x; const cols = ['#c0392b', '#2e86de', '#27ae60', '#f39c12', '#8e44ad', '#16a085', '#d35400']; let i = 0; while (cx < x + w - 6) { const bw = 6 + (i * 7) % 6, bh = 22 + (i * 5) % 9; o += R(cx, y - bh, bw, bh, cols[i % cols.length]); cx += bw + 1; i++; } return o; }
function shelf(x, y, w, h) { let o = R(x, y, w, h, '#8b5e3c') + R(x + 4, y + 4, w - 8, h - 8, '#5e3b22'); for (let k = 1; k <= 3; k++) { const sy = y + 4 + k * (h - 8) / 3; o += books(x + 6, sy - 2, w - 12) + R(x + 4, sy - 2, w - 8, 3, '#8b5e3c'); } return o; }
function city(y, col, lit) { const B = [[0, 70, 40], [44, 100, 34], [82, 60, 46], [132, 120, 30], [166, 84, 42], [212, 132, 36], [252, 74, 44], [300, 110, 34], [338, 90, 62]]; let o = ''; B.forEach((b, i) => { o += R(b[0], y - b[1], b[2], b[1], col); for (let wy = y - b[1] + 8; wy < y - 6; wy += 12) for (let wx = b[0] + 5; wx < b[0] + b[2] - 6; wx += 9) if ((wx * 7 + wy * 3 + i) % 5 < 3) o += R(wx, wy, 4, 5, lit, 'class="win"'); }); return o; }
const BG = {
  indoor: () => svg(R(110, 34, 180, 92, '#3f6b4f', 'rx="4"') + R(104, 28, 192, 6, '#a0794f') + '<path d="M128 60h70M128 76h110M128 92h50" stroke="#e8f5e9" stroke-width="3" stroke-linecap="round" opacity=".8"/>' + C(340, 46, 16, '#fff', 'stroke="#555" stroke-width="3"') + '<path d="M340 46v-9M340 46l7 4" stroke="#333" stroke-width="2.4"/>' + R(30, 228, 90, 14, '#b07a4f', 'rx="3"') + R(160, 236, 90, 14, '#b07a4f', 'rx="3"') + R(290, 228, 90, 14, '#b07a4f', 'rx="3"')),
  lib: () => svg(shelf(14, 40, 110, 158) + shelf(276, 40, 110, 158) + R(150, 50, 100, 70, '#cfe8ff', 'rx="4" stroke="#fff" stroke-width="5"') + '<path d="M200 50v70M150 85h100" stroke="#fff" stroke-width="4"/>'),
  lab: () => svg(R(24, 70, 120, 6, '#7a8a90') + R(24, 130, 120, 6, '#7a8a90') + [40, 70, 100, 124].map((x, i) => '<path d="M' + x + ' ' + (68 - i % 2 * 4) + 'v-14h8v14l8 14h-24z" fill="' + ['#74c0fc', '#8ce99a', '#ffd43b', '#f783ac'][i] + '" opacity=".9"/>').join('') + [52, 92, 120].map((x, i) => C(x, 120, 8, ['#b197fc', '#63e6be', '#ffa94d'][i])).join('') + R(250, 40, 120, 86, '#e3fafc', 'stroke="#fff" stroke-width="6" rx="3"') + '<path d="M310 40v86M250 83h120" stroke="#fff" stroke-width="4"/>'),
  night: () => svg('<g class="twk">' + STARS.map((s, i) => C(s[0], s[1], i % 3 ? 1.6 : 2.4, '#fff')).join('') + '</g>' + C(330, 40, 18, '#fff3bf') + C(338, 34, 16, '#2f3a73') + city(200, '#1b2048', '#ffe066')),
  tech: () => svg('<g stroke="#b9acff" stroke-width="1" opacity=".55">' + [40, 80, 120, 160].map((y) => '<path d="M0 ' + y + 'h400"/>').join('') + [50, 110, 170, 230, 290, 350].map((x) => '<path d="M' + x + ' 0v198"/>').join('') + '</g><g class="twk">' + [[50, 40], [170, 80], [290, 120], [350, 40], [110, 160]].map((p) => C(p[0], p[1], 4, '#7048e8')).join('') + '</g>' + R(250, 60, 110, 70, '#2b2257', 'rx="6"') + '<path d="M262 80h40M262 94h70M262 108h30" stroke="#8ce99a" stroke-width="4" stroke-linecap="round"/>'),
  cafe: () => svg([80, 200, 320].map((x, i) => '<g class="lamp" style="animation-delay:' + i * 0.4 + 's;transform-origin:' + x + 'px 0px"><path d="M' + x + ' 0v40" stroke="#5c3d2e" stroke-width="2"/><path d="M' + (x - 18) + ' 58a18 18 0 0 1 36 0z" fill="#e8590c"/>' + C(x, 60, 5, '#fff3bf') + '</g>').join('') + R(130, 80, 140, 70, '#3b2a20', 'rx="6"') + '<path d="M146 100h60M146 116h90M146 132h40" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>' + R(0, 172, 400, 26, '#8b5a33')),
  office: () => svg(R(30, 30, 160, 120, '#bcd7f5', 'stroke="#fff" stroke-width="6"') + '<svg x="33" y="33" width="154" height="114" viewBox="0 0 400 150" preserveAspectRatio="xMidYMax slice" opacity=".8">' + city(150, '#7d93b8', '#e7f5ff') + '</svg>' + [44, 60, 76, 92, 108, 124].map((y) => '<path d="M33 ' + y + 'h154" stroke="#fff" stroke-width="2" opacity=".5"/>').join('') + R(230, 40, 140, 60, '#fff', 'rx="4" stroke="#adb5bd" stroke-width="3"') + '<path d="M246 86l24-20 20 12 24-24 30 18" fill="none" stroke="#3b5bdb" stroke-width="4"/>' + R(0, 176, 400, 22, '#6f7f99')),
  stage: () => svg('<g class="spot">' + '<path d="M80 0L20 300h140z" fill="#fff" opacity=".12"/><path d="M320 0L240 300h140z" fill="#fff" opacity=".12"/></g>' + R(0, 0, 40, 300, '#8b1a2b') + R(360, 0, 40, 300, '#8b1a2b') + R(0, 0, 400, 22, '#6d1422') + R(40, 236, 320, 64, '#3a2a5c')),
  sky: () => svg('<g class="drift">' + cloud(60, 60, 1.2) + cloud(300, 40, 1) + cloud(200, 140, 1.4) + cloud(360, 200, 1.1) + '</g>' + R(0, 260, 400, 40, '#8ce99a')),
  home: () => svg(R(250, 30, 110, 100, '#d0ebff', 'stroke="#fff" stroke-width="6"') + '<path d="M305 30v100M250 80h110" stroke="#fff" stroke-width="4"/>' + '<path d="M240 26h20v112h-20zM350 26h20v112h-20z" fill="#ff8787" opacity=".85"/>' + R(60, 50, 60, 44, '#fff', 'stroke="#c9a46b" stroke-width="5"') + '<path d="M66 88l16-18 12 10 10-8 10 16z" fill="#69db7c"/>' + '<ellipse cx="200" cy="262" rx="150" ry="22" fill="#e599a7" opacity=".55"/>'),
  outdoor: () => svg('<g class="drift">' + cloud(70, 40, 1) + cloud(250, 26, .8) + cloud(360, 60, 1.1) + '</g>' + '<ellipse cx="80" cy="200" rx="160" ry="60" fill="#a9e34b" opacity=".6"/><ellipse cx="330" cy="205" rx="170" ry="55" fill="#94d82d" opacity=".55"/>' + R(150, 96, 110, 90, '#f1e3c8') + '<path d="M140 98l65-40 65 40z" fill="#c0392b"/>' + [164, 196, 228].map((x) => R(x, 120, 18, 22, '#74c0fc')).join('') + R(196, 156, 22, 30, '#8b5e3c') + C(205, 78, 9, '#fff', 'stroke="#555" stroke-width="2"')),
  hall: () => svg([40, 150, 260].map((x, i) => '<g class="lamp" style="animation-delay:' + i * 0.5 + 's;transform-origin:' + (x + 50) + 'px 0px"><path d="M' + (x + 10) + ' 0v24M' + (x + 90) + ' 0v24" stroke="#666" stroke-width="2"/>' + R(x, 24, 100, 34, ['#4c6ef5', '#f76707', '#12b886'][i], 'rx="4"') + '<path d="M' + (x + 14) + ' 41h72" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/></g>').join('') + [20, 150, 280].map((x) => R(x, 128, 100, 56, '#fff', 'rx="4" stroke="#adb5bd" stroke-width="3"') + R(x, 120, 100, 12, '#ced4da')).join('')),
  wood: () => svg([30, 60, 90, 120, 150, 180].map((y) => '<path d="M0 ' + y + 'h400" stroke="#d9bf9a" stroke-width="2"/>').join('') + R(250, 40, 120, 8, '#7a5230') + [266, 300, 334].map((x) => '<path d="M' + x + ' 48v40" stroke="#555" stroke-width="5"/>' + R(x - 8, 86, 16, 10, '#adb5bd')).join('')),
};
// 첫 화면: 캠퍼스에서 회사 빌딩 쪽으로 걸어가는 길
function titleBg() {
  return svg('<defs><linearGradient id="tsk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5c7cfa"/><stop offset=".7" stop-color="#a5d8ff"/><stop offset="1" stop-color="#ffe8cc"/></linearGradient></defs>' + R(0, 0, 400, 300, 'url(#tsk)') + C(330, 70, 26, '#fff3bf', 'class="sunp"') +
    '<g class="drift">' + cloud(60, 50, 1.1) + cloud(220, 30, .8) + cloud(380, 110, 1) + '</g>' +
    '<g opacity=".9">' + city(232, '#4c6ef5', '#e7f5ff').replace(/<rect x="(\d+)"/g, (m, x) => (+x < 200 ? '<rect x="-999"' : m)) + '</g>' +
    R(14, 128, 130, 104, '#f1e3c8') + '<path d="M4 130l75-46 75 46z" fill="#c0392b"/>' + R(62, 52, 34, 40, '#f1e3c8') + '<path d="M56 54l23-20 23 20z" fill="#a61e4d"/>' + C(79, 72, 10, '#fff', 'stroke="#555" stroke-width="2"') + '<path d="M79 72v-6M79 72l5 3" stroke="#333" stroke-width="1.6"/>' +
    [28, 60, 92].map((x) => R(x, 150, 20, 24, '#74c0fc')).join('') + R(66, 192, 26, 40, '#8b5e3c') +
    R(0, 232, 400, 68, '#69db7c') + '<path d="M0 262C120 246 260 250 400 236v26C260 274 120 272 0 290z" fill="#ced4da"/><path d="M0 274C120 260 260 262 400 250" stroke="#fff" stroke-width="3" stroke-dasharray="14 12" fill="none"/>', 'tbg');
}
const ENVS = Object.keys(BG);
function envFor(id, who, season) {
  const W = { prof: 'lab', boss: 'cafe', rival: 'lib', senior: 'hall', love: 'cafe' };
  if (who && W[who]) return W[who];
  const T = [[/intern|interview|_iv|job|offer|culture|salary|rolling|posting|career_fair|manager|alumni|chat_mentor|local_talent|defer/, 'office'], [/^ai_|startup|side_project|mvp|viral|ai_wave/, 'tech'], [/rent|family|roommate|sick|burnout|slump|collapse|tuition|cash|debt|loan|stock|scam|ghost|friend_|youth|news|used/, 'home'], [/exam|study|cert|contest|team|group|ta_|lab|late_start|exchange|foreign/, 'lib'], [/festival|stray|bike|photo|summer/, 'outdoor'], [/craft|shop/, 'wood'], [/cafe|sponsor/, 'cafe']];
  for (const t of T) if (t[0].test(id || '')) return t[1];
  return { spring: 'outdoor', summer: 'outdoor', fall: 'home', winter: 'night' }[season] || 'indoor';
}
const pa = (e, x, y, s, a, extra) => '<div class="pa" style="left:' + x + '%;top:' + y + '%;font-size:' + s + 'px' + (extra || '') + '"><i class="a-' + (a || 'bob') + '">' + e + '</i></div>';
// o: {env, t, cls, tag, me, meAt:[x,y,size], mood, props:[[e,x,y,size,anim]], box(글 상자 HTML), top(그림 위 띠 HTML), extra(그림 안 다른 HTML)}
function scene(o) {
  const env = BG[o.env] ? o.env : 'indoor';
  let h = '<div class="pic stage env-' + env + ' t' + (o.t || 0) + ' ' + (o.cls || '') + '">' + (o.bg || BG[env]()) + '<div class="tint"></div>';
  (o.props || []).forEach((p) => { h += pa(p[0], p[1], p[2], p[3], p[4]); });
  if (o.me) { const m = o.meAt || [26, 56, 84]; h += pa(o.me, m[0], m[1], m[2], m[3] || 'bob'); if (o.mood) h += pa(o.mood, m[0] + 9, m[1] - 20, 28, 'float'); }
  if (o.extra) h += o.extra;
  if (o.top) h += '<div class="ptop' + (o.tag ? ' low' : '') + '">' + o.top + '</div>';
  if (o.tag) h += '<span class="tag">' + o.tag + '</span>';
  if (o.box) h += '<div class="tbox">' + o.box + '</div>';
  return h + '</div>';
}
JH.PIC = { scene, titleBg, envFor, bg: (env) => (BG[env] || BG.indoor)(), ENVS };
})();
