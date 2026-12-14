// '1~3학년 돌아보기'(견본): 새 게임 시작 때 질문 5개에 답하면 시작 능력치·돈·인간관계가 조금씩 갈리고,
// 고른 것에 따라 본편(4학년)에 그때 일이 다시 돌아오는 사건이 뜬다. 정답은 없고, 얻는 게 있으면 잃는 게 있다.
// 선택지 효과 fx(sp): {st:{능력치:값}, gpa:학점 보정, cash, debt, hp, mp, rel:{인물:값}, met:{인물:처음 만났다면 친밀도}, tg:{}, fl:{}, leave:1}
// 스펙 입력과 겹치면(이미 동아리·알바·교환학생을 입력했으면) 입력값을 기준으로 더하고 빼는 폭을 줄인다.
(function () {
'use strict';
const JH = globalThis.JH = globalThis.JH || {};
const has = (sp, k, v) => { const x = sp && sp[k]; return Array.isArray(x) ? x.indexOf(v) >= 0 : x === v; };
const anyOf = (sp, k, vs) => vs.some((v) => has(sp, k, v));
const hasClub = (sp) => anyOf(sp, 'act', ['club', 'lead']);
const hasSvc = (sp) => has(sp, 'work', 'svc');
const gpaHi = (sp) => sp && (sp.gpa === 'g4' || sp.gpa === 'g5');
const abroadIn = (sp) => sp && (sp.abroad === 'a2' || sp.abroad === 'a3');
const loveOnSp = (sp) => sp && (sp.love === 'some' || sp.love === 'dating');

JH.LB_GAIN = 0.3;   // 능력치 얻는 쪽에 곱하는 값(잃는 쪽은 그대로). 합격률이 원본과 비슷하도록 맞춘 값
JH.LB_TITLE = '1~3학년 돌아보기';
JH.LB_INTRO = '지금 내 스펙은 지난 2년 반의 결과다. 그 시간을 어떻게 보냈는지 다섯 가지를 고른다. 정답은 없다. 얻는 것이 있으면 잃는 것도 있고, 고른 일은 4학년에 다시 돌아오기도 한다.';
JH.LB = [
  { k: 'y1', t: '1학년', q: '새내기 시절, 나는 학교에서 주로 어디에 있었나?', o: [
    { v: 'club', n: '동아리방', t: '동아리방에서 살다시피 했다',
      ds: (sp) => (hasClub(sp) ? '입력한 동아리 활동을 1학년 때부터 깊게 했다' : '한 학기 반짝했지만 선배 한 명과는 이어졌다'),
      fx: (sp) => ({ st: { soc: hasClub(sp) ? 2 : 3 }, gpa: -0.08, cash: -8, hp: -3, met: { senior: 3 }, rel: { senior: 1 }, fl: { lb_club: 1 } }) },
    { v: 'peer', n: '과 동기들', t: '과 동기들과 몰려다녔다',
      ds: () => '스터디도 술자리도 늘 같이였다',
      fx: () => ({ st: { soc: 2 }, gpa: -0.04, cash: -10, mp: 1, rel: { rival: 3 } }) },
    { v: 'class', n: '강의실', t: '수업과 과제부터 챙겼다',
      ds: () => '교수님 질문 시간에 늘 앞자리에 앉았다',
      fx: (sp) => ({ st: { major: 4.5, soc: -1 }, gpa: 0.12, mp: -2, met: { prof: 3 }, rel: { prof: gpaHi(sp) ? 1 : 2 } }) },
    { v: 'solo', n: '도서관·내 방', t: '혼자 지내며 내 속도로 적응했다',
      ds: () => '사람은 적었지만 읽고 생각한 시간이 길었다',
      fx: () => ({ st: { idea: 4, soc: -1, major: 2 }, mp: 5, hp: 2 }) },
  ] },
  { k: 'study', t: '2학년 전공', q: '전공 수업이 본격적으로 어려워졌을 때, 나는?', o: [
    { v: 'dig', n: '파고들기', t: '재미를 붙여 깊이 파고들었다',
      ds: () => '질문이 늘었고, 시간은 그만큼 사라졌다',
      fx: () => ({ st: { major: 4, idea: 1, exp: -1 }, gpa: 0.08, hp: -3, rel: { prof: 1.5 }, met: { prof: 3 } }) },
    { v: 'hack', n: '요령', t: '시험만 효율적으로 요령 있게 쳤다',
      ds: () => '족보와 기출을 모으는 데 선수가 되었다',
      fx: () => ({ st: { exam: 3, major: -1 }, gpa: 0.05, mp: 2 }) },
    { v: 'ease', n: '학점 반쯤 포기', t: '학점은 반쯤 놓고 다른 걸 해 봤다',
      ds: () => '성적표는 흔들렸지만 해 본 것은 많다',
      fx: () => ({ st: { exp: 3, idea: 2, soc: 1 }, gpa: -0.15, mp: 2 }) },
    { v: 'grind', n: '밤샘', t: '밤을 새워서라도 버텼다',
      ds: () => '점수는 지켰지만 몸이 먼저 지쳤다',
      fx: () => ({ st: { major: 2 }, gpa: 0.08, hp: -8, mp: -4 }) },
  ] },
  { k: 'money', t: '알바·돈', q: '생활비와 용돈은 어떻게 마련했나?', o: [
    { v: 'part', n: '꾸준한 알바', t: '알바를 꾸준히 이어 갔다',
      ds: (sp) => (hasSvc(sp) ? '입력한 서비스 알바를 학기 중에도 계속했다' : '한 가게에서 오래 일했다'),
      fx: (sp) => ({ st: { exp: 2, soc: 1 }, gpa: -0.05, cash: 8, hp: -5, met: { boss: 3 }, rel: { boss: hasSvc(sp) ? 1 : 1.5 }, fl: { lb_job: 1 }, tg: hasSvc(sp) ? {} : { parttime: 1 } }) },
    { v: 'save', n: '아껴 쓰기', t: '용돈 안에서 아껴 썼다',
      ds: () => '통장은 지켰지만 약속은 자주 거절했다',
      fx: () => ({ cash: 40, mp: -1 }) },
    { v: 'loan', n: '대출로 시간 사기', t: '대출을 받아 공부할 시간을 샀다',
      ds: () => '이자는 쌓이지만 시간 여유는 생겼다',
      fx: () => ({ cash: 30, debt: 120, mp: -1, st: { major: 2, idea: 2 }, hp: 3 }) },
    { v: 'short', n: '단기 일 여러 곳', t: '방학마다 단기 일을 여러 곳에서 해 봤다',
      ds: () => '한 곳에 오래 있진 못했지만 본 곳은 많다',
      fx: () => ({ st: { exp: 3, soc: 2, idea: 1 }, cash: 2, hp: -3, fl: { lb_job: 1 } }) },
  ] },
  { k: 'people', t: '연애·관계', q: '사람 사이에서 나는 무엇에 마음을 썼나?', o: [
    { v: 'love', n: '연애', t: '연애에 마음을 크게 썼다',
      ds: (sp) => (loveOnSp(sp) ? '지금 사이로 이어진 시간이다' : '지금은 아니어도 한때 크게 마음을 쓴 사람이 있었다'),
      fx: (sp) => ({ st: { soc: 5 }, gpa: -0.02, cash: -2, mp: loveOnSp(sp) ? 3 : 0, rel: loveOnSp(sp) ? { love: 3 } : {} }) },
    { v: 'wide', n: '넓은 친구', t: '친구를 넓게 사귀었다',
      ds: () => '단톡방은 많고 일정은 늘 빡빡했다',
      fx: () => ({ st: { soc: 4 }, gpa: -0.04, cash: -6, hp: -2, rel: { rival: 1.5, senior: 1 } }) },
    { v: 'deep', n: '깊은 친구', t: '마음 맞는 친구 한 명과 오래 붙어 다녔다',
      ds: () => '같은 과 동기 도하와 서로의 사정을 다 아는 사이가 됐다',
      fx: () => ({ st: { soc: 1 }, mp: 3, rel: { rival: 3 }, fl: { lb_pact: 1 } }) },
    { v: 'self', n: '내 일정 먼저', t: '사람보다 내 일정이 먼저였다',
      ds: () => '해야 할 일은 해냈고, 연락은 자주 놓쳤다',
      fx: () => ({ st: { exp: 2, exam: 2 }, gpa: 0.04, mp: -2 }) },
  ] },
  { k: 'big', t: '큰 선택', q: '2~3학년 사이, 큰 선택을 하나 했다면?', o: [
    { v: 'abroad', n: '교환학생', t: '교환학생으로 한 학기를 다녀왔다',
      ds: (sp) => (abroadIn(sp) ? '입력한 해외 경험과 이어진다. 돈을 꽤 썼다' : '언어와 시야는 넓어졌고 통장은 가벼워졌다'),
      fx: (sp) => (abroadIn(sp) ? { st: { lang: 2, soc: 1 }, cash: -10, fl: { lb_abroad: 1 } } : { st: { lang: 5, soc: 2, idea: 1 }, gpa: -0.04, cash: -30, fl: { lb_abroad: 1 }, tg: { abroad: 1, exchange: 1 } }) },
    { v: 'leave', n: '휴학', t: '휴학하고 일과 여행으로 한 해를 보냈다',
      ds: () => '경험과 여유를 얻은 대신 3학년 2학기 이후 휴학 카드는 없다',
      fx: () => ({ st: { exp: 4 }, cash: 8, mp: 3, hp: 4, leave: 1, fl: { lb_gap: 1 } }) },
    { v: 'double', n: '복수전공', t: '복수전공에 도전했다',
      ds: () => '배운 것은 늘었고 학점과 체력은 줄었다',
      fx: () => ({ st: { major: 3, idea: 2 }, gpa: -0.08, mp: -2, hp: -3 }) },
    { v: 'steady', n: '한 길로 쭉', t: '큰 변화 없이 한 길로 계속 다녔다',
      ds: () => '크게 얻은 것도, 잃은 것도 없는 안정이었다',
      fx: () => ({ gpa: 0.08, mp: 4, cash: 10 }) },
  ] },
];
JH.LB_BY = {}; JH.LB.forEach((q) => { JH.LB_BY[q.k] = q; });
JH.lbOpt = function (k, v) { const q = JH.LB_BY[k]; if (!q) return null; for (const o of q.o) if (o.v === v) return o; return null; };
// 서로 다른 값이 뒤섞이지 않게 기본(무작위) 답
JH.lbRandom = function (rnd) { const R = rnd || Math.random; const lb = {}; JH.LB.forEach((q) => { lb[q.k] = q.o[Math.floor(R() * q.o.length)].v; }); return lb; };
// 결과 화면 한 줄: 고른 것의 짧은 이름
JH.lbLine = function (lb) { return JH.LB.filter((q) => lb && lb[q.k]).map((q) => { const o = JH.lbOpt(q.k, lb[q.k]); return o ? o.n : ''; }).filter(Boolean).join(' · '); };

// ---------- 본편에서 그때 일이 돌아오는 사건(고른 답에 따라서만 뜬다)
const E = JH.EVENTS, EV = JH.EV;
function ev(id, t, e, x, ch, o) { const z = Object.assign({ id, t, e, x, ch, w: 1, cond: null }, o || {}); E.push(z); EV[id] = z; }
function c(l, r, fx, ex) { return Object.assign({ l, r, fx: fx || {} }, ex || {}); }
const Y = (S) => S.P.y, K = (S) => S.P.k, H = (S) => S.P.half || 0;
const sw = (S) => JH.relWho(S, 'senior');

// 1) 돌아보기 '동아리방' -> 4학년 1학기 전반, 그 선배가 현직자로 돌아온다
ev('lb_club_senior', '그 동아리 선배, 이제 현직자', '🎸',
  (S) => '취업 특강 연사 명단에서 낯익은 이름을 봤다. 1학년 때 같이 동아리방 간식을 나르던 ' + sw(S) + '이다. 이제 입사 3년 차 현직자라고 한다. 강연이 끝나자 선배가 먼저 알아봤다. "너 그때 막내 맞지? 졸업반이라며?"', [
  c('커피를 사 들고 가서 직무 이야기를 묻는다', '선배는 "그건 공고에 안 나와 있는 얘기야"라며 하루 일과부터 팀 분위기까지 풀어 줬다. 막연하던 직무가 조금 또렷해졌다.', { st: { exp: 2 }, tg: { job_explore: 1 }, rel: { senior: 2 } }),
  c('내 서류를 한번 봐 달라고 솔직하게 부탁한다', '선배가 서류를 읽더니 "이 문장은 빼고, 그때 축제 일은 넣어라"고 고쳐 줬다. 며칠 뒤 사내 채용 공고도 보내 줬다.', { tg: { essay_fb: 1 }, rel: { senior: 1.5 }, fl: { lb_ref: 1 } }, { risk: { p: 0.55, r2: '선배는 난처해했다. "그건 내가 해 줄 수 있는 선이 아니야." 어색한 침묵 속에 커피만 식어 갔다.', fx2: { mp: -3, rel: { senior: -0.5 } } } }),
  c('안부만 묻고 돌아선다', '선배는 "밥 한번 먹자"고 했지만 우리 둘 다 날짜는 말하지 않았다.', { mp: 1, rel: { senior: 0.5 } }),
], { cond: (S) => !!S.flags.lb_club && K(S) === 't' && Y(S) === 4 && H(S) === 1, w: 1, force: 1, who: 'senior' });

// 2) 돌아보기 '알바'·'단기 일' -> 3학년 겨울방학, 자소서에 그 경험을 쓴다
ev('lb_job_story', '자소서 문항, 그때 그 일', '📝',
  (S) => '자소서 문항이 눈에 들어왔다. "가장 오래 몰입했던 경험을 쓰세요." ' + (S.lb && S.lb.money === 'short' ? '방학마다 여기저기서 했던 단기 일들이 한꺼번에 떠올랐다. 하나로 묶자니 말이 안 되고, 하나만 쓰자니 아깝다.' : '카운터 뒤에서 보낸 그 긴 시간이 떠올랐다. 쓸 만한 이야기인지, 그냥 알바인지 아직 판단이 안 선다.'), [
  c('일 하나를 골라 구체적인 장면으로 쓴다', '손님이 항의하던 날 어떻게 풀었는지를 순서대로 적었다. 쓰고 보니 면접에서 그대로 말할 수 있는 이야기였다.', { st: { soc: 1.5 }, tg: { essay_fb: 1 }, mp: 1 }),
  c('성과를 숫자로 키워서 쓴다', '', {}, { dyn: (S, R) => (R() < 0.5 ? { r: '"매출 12% 향상"이라고 썼다. 근거를 같이 적어 두었더니 오히려 믿음직한 문장이 되었다.', fx: { tg: { essay_fb: 1 }, st: { exp: 1 } } } : { r: '숫자를 키워 쓰고 나니 면접 대비 때 "이 수치의 근거는요?"에서 말이 막혔다. 식은땀이 났다.', fx: { mp: -4 } }) }),
  c('이 경험은 접고 다른 이야기로 채운다', '알바 이야기는 접었다. 무난하지만 어디서나 본 듯한 글이 되었다.', { mp: 1 }),
], { cond: (S) => !!S.flags.lb_job && K(S) === 'v' && Y(S) === 3, w: 1, force: 1 });

// 3) 돌아보기 '교환학생'·'휴학' -> 4학년 1학기 전반, 면접 준비에서 그 시간을 설명한다
ev('lb_gap_story', '"그 시간에 뭘 하셨죠?"', '🧳',
  (S) => (S.flags.lb_gap ? '면접 스터디에서 한 명이 물었다. "중간에 한 해를 쉬셨네요. 그 시간에 무엇을 하셨죠?" 일과 여행으로 보낸 그 한 해가 서류에는 빈칸으로 보인다.' : '면접 스터디에서 한 명이 물었다. "교환학생 경험이요, 그래서 무엇을 배우셨죠?" 즐거웠던 기억은 많은데 문장으로 꺼내려니 막힌다.'), [
  c('그 시간에 한 일을 장면과 숫자로 정리해 둔다', '노트에 날짜순으로 적었다. 하다 보니 쉬었던 것이 아니라 다른 방식으로 일했던 시간이었다.', { tg: { interview_prep: 1, gap_story: 1 }, mp: -1, st: { soc: 1 } }),
  c('동기에게 모의 질문을 부탁한다', '도하가 "너 이 질문 나오면 눈을 피하더라"고 알려 줬다. 고칠 곳이 보였다.', { tg: { interview_prep: 1 }, rel: { rival: 1 } }),
  c('그때 느낀 대로 말하기로 한다', '준비 없이 말하니 솔직하긴 했다. 좋았는지는 면접장에 가 봐야 안다.', { mp: 2 }),
], { cond: (S) => !!(S.flags.lb_gap || S.flags.lb_abroad) && K(S) === 't' && Y(S) === 4 && H(S) === 1, w: 1, force: 1 });

// 4) 돌아보기 '깊은 친구' -> 4학년 1학기 후반, 도하와 같은 시즌 지원
ev('lb_pact_friend', '같은 시즌에 낸 도하', '🧑‍🎓',
  () => '도하가 1학년 때부터 해 온 말이 있다. "우리 둘 중 누가 먼저 붙든 밥은 산다." 오늘 도하가 연락했다. "나도 같은 시즌에 낸다. 이번 주말에 모의면접 한 번 하자."', [
  c('좋다고 하고 주말에 서로 질문을 던져 준다', '둘이서 번갈아 면접관이 되었다. 도하는 내 말버릇을, 나는 도하의 한숨을 짚어 줬다. 입에 붙는 답이 생겼다.', { rel: { rival: 2 }, mp: 1, fl: { lb_pact_do: 1 } }),
  c('경쟁자이니 거리를 둔다', '"각자 준비하자"고 답했다. 도하는 짧게 "그래"라고 했다. 혼자 하는 준비는 조용했다.', { mp: -1, rel: { rival: -1 } }),
  c('모의면접 대신 서로 자소서를 바꿔 읽는다', '서로의 자소서를 읽다가 같은 경험을 전혀 다르게 쓴 걸 봤다. 문장이 조금 정리됐다.', { tg: { essay_fb: 1 }, rel: { rival: 1 } }),
], { cond: (S) => !!S.flags.lb_pact && K(S) === 't' && Y(S) === 4 && H(S) === 2, w: 1, force: 1, who: 'rival' });

// ---------- 돌아온 일(채용 시즌에 서류·면접에 더해진다)
const R = JH.RETURNS;
R.push({ k: 'senior', lb: 1, ok: (S) => !!S.flags.lb_ref,
  bonus: () => ({ mid: 1.2, small: 1.2, startup: 1.2, big: 0.9, itp: 0.9, retail: 0.9, pub: 0.4, foreign: 0.4 }),
  text: (S) => sw(S) + '이 내부 추천 메일을 보내 줬다. "서류 올라가기 전에 내가 한마디 해 놨어." ▶ 1학년 때 동아리방에서 시작된 인연이 돌아왔다.' });
R.push({ k: 'rival', lb: 1, ok: (S) => !!S.flags.lb_pact_do,
  bonus: () => ({ all: 0.3 }), int: () => 1.0,
  text: () => '도하가 면접 전날 문자를 보냈다. "주말에 하던 거 기억나지? 그대로만 해." ▶ 1학년부터 이어 온 친구가 입에 붙은 답을 남겼다.' });

// 돌아보기 선택이 본편에서 다시 나타난 흔적(결과 화면에 쓴다)
JH.LB_ECHO = [
  { id: 'lb_club_senior', t: '동아리 선배를 현직자로 다시 만났다' },
  { id: 'lb_job_story', t: '알바·단기 일 경험을 자소서 문항에서 다시 마주했다' },
  { id: 'lb_gap_story', t: '쉬거나 떠난 시간을 면접 준비에서 다시 짚었다' },
  { id: 'lb_pact_friend', t: '오래 붙어 다닌 친구와 같은 시즌에 지원했다' },
];
})();
