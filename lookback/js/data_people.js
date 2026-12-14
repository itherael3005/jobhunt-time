// 고정 인물 5명(모두 지어낸 이름), 친밀도 단계, 활동과의 연결, 채용 때 돌아오는 일, 엔딩 한마디
(function () {
'use strict';
const JH = globalThis.JH = globalThis.JH || {};
const TH = [3, 7, 12, 18];   // 친밀도 값이 이만큼이면 ♥ 1~4단계
JH.PEOPLE = {
  rival: { nm: '도하', who: '도하', e: '🧑‍🎓', role: '같은 과 동기 · 라이벌', how: '전공 공부·스터디·공모전·친구 활동', intro: '전공 팀플(처음부터 아는 사이)' },
  senior: { nm: '서진', who: '서진 선배', e: '🎸', role: '동아리 선배', how: '동아리·학생회·대외활동·박람회', intro: '동아리 뒤풀이(동아리를 했다면 처음부터 아는 사이)' },
  prof: { nm: '변 교수님', who: '변 교수님', e: '👨‍🏫', role: '지도 교수', how: '전공 공부·연구실·대학원 준비', intro: '전공 수업 질문(학점이 높으면 처음부터 아는 사이)' },
  boss: { nm: '오 사장님', who: '오 사장님', e: '🧑‍🍳', role: '알바 사장님', how: '카페·편의점 알바', intro: '카페·편의점 알바 첫 달(서비스 알바를 했다면 처음부터 아는 사이)' },
  love: { nm: '연인', who: '연인', e: '💞', role: '연애 상대', how: '데이트·친구·연애·여행 (썸일 때도 데이트로 이어 간다)', intro: '미팅·소개팅, 스터디·동아리·알바·인턴에서 고백, 또는 처음부터 썸·연애 중' },
};
// 연애 상대 이름(모두 지어낸 이름, 성별이 드러나지 않고 받침이 있는 이름만: '이·과·은' 조사가 맞게)
JH.LOVE_NAMES = ['하람', '이안', '윤슬', '라온', '은결', '시온', '지안', '채원', '하율', '도담', '서율', '예준'];
JH.PEOPLE_ORDER = ['rival', 'senior', 'prof', 'boss', 'love'];
JH.relLv = function (S, k) { const v = (S.rel && S.rel[k]) || 0; return v >= TH[3] ? 4 : v >= TH[2] ? 3 : v >= TH[1] ? 2 : v >= TH[0] ? 1 : 0; };
JH.relNm = function (S, k) { return k === 'love' ? ((S.love && S.love.name) || '연인') : JH.PEOPLE[k].nm; };
JH.relWho = function (S, k) { return k === 'love' ? JH.relNm(S, k) : JH.PEOPLE[k].who; };
JH.REL_TH = TH;
// 활동을 하면 같이 오르는 친밀도(만난 사람만). 값은 한 칸당.
JH.REL_ACT = {
  study: { rival: 0.6, prof: 0.5 }, cram: { rival: 0.5 }, essay_study: { rival: 1.0, senior: 0.5 }, contest: { rival: 1.0, senior: 0.6 }, toeic: { rival: 0.5 },
  lab: { prof: 1.7 }, grad_prep: { prof: 1.3 }, retake: { prof: 0.4 }, thesis: { prof: 1.0 }, society: { senior: 0.5, rival: 0.4 }, coffee: { senior: 0.4 }, cert_tech: { prof: 0.4 },
  club: { senior: 1.3 }, club_lead: { senior: 1.6 }, council: { senior: 1.0 }, outreach: { senior: 0.8 }, jobfair: { senior: 0.6 }, career: { senior: 0.4 },
  cafe: { boss: 1.4 }, conv: { boss: 1.2 }, family_shop: { boss: 0.3 },
  friends: { rival: 0.6, love: 1.2 }, date: { love: 1.9 }, travel: { love: 0.9 },
};
// 채용 시즌에 돌아오는 일. 가산은 지원 갈래별(all=전부). int 는 면접 전형 가산.
JH.RETURNS = [
  { k: 'senior', ok: (S) => JH.relLv(S, 'senior') >= 3,
    bonus: (S) => { const m = S.flags.fest_lead ? 1.5 : 1; const r = (S.tags.referral || 0) ? 2 : 0; return { mid: 3 * m + r, small: 3 * m + r, startup: 3 * m + r, big: 2 * m + r, itp: 2 * m + r, retail: 2 * m + r, pub: 1, foreign: 1 }; },
    text: (S) => S.flags.fest_lead
      ? '서진 선배: "우리 팀 인턴 공고 보냈다. 축제 때 네가 만든 일정표, 아직 기억나." ▶ 그때 그 일이 돌아왔다. 축제를 맡았던 일이 지원서의 한 줄이 되었다.'
      : '서진 선배가 사내 채용 공고를 보내 줬다. "환영회 때 간식 당번 안 시킨 보답이다." ▶ 그때 그 인연이 돌아왔다.' },
  { k: 'rival', ok: (S) => JH.relLv(S, 'rival') >= 3,
    bonus: (S) => ({ all: 1.5 }), int: (S) => (S.flags.ivpact ? 2.5 : 1),
    text: (S) => S.flags.ivpact
      ? '도하: "너 면접 언제야? 그때 같이 하던 모의면접, 오늘도 한 번 하자." ▶ 그때 그 일이 돌아왔다. 둘이서 주고받던 모의면접이 지금 입에 붙어 있다.'
      : (S.tags.study_buddy ? '도하가 오답 노트 사진을 보냈다. "우리 같이 만든 거, 이번에도 써먹자." ▶ 그때 그 일이 돌아왔다.' : '도하: "나도 같은 시즌에 낸다. 이번엔 누가 먼저 붙나 보자." 경쟁자가 있다는 건 생각보다 든든하다.') },
  { k: 'prof', ok: (S) => JH.relLv(S, 'prof') >= 3,
    bonus: (S) => ({ grad: 3 + (S.tags.lab ? 1 : 0), bio: 2, mfg: 1, pub: 1, big: 1, foreign: 1 }),
    text: (S) => '변 교수님이 추천서 초안을 먼저 보내 오셨다. "수업 때 질문하던 학생이라고 쓰겠네." ▶ ' + (S.tags.lab || S.flags.prof_ask ? '그때 연구실에서 보낸 시간이 돌아왔다.' : '그때 찾아가 질문하던 일이 돌아왔다.') },
  { k: 'boss', ok: (S) => JH.relLv(S, 'boss') >= 3,
    bonus: (S) => { const m = S.tags.boss_ref ? 1.5 : 1; return { mid: 3 * m, small: 3 * m, retail: 3 * m, hosp: 2 * m, startup: 2 * m, pub: 1 * m, big: 1 }; },
    text: (S) => '오 사장님이 경력확인서를 써 줬다. "여기서 일한 시간, 이력서에 당당하게 써." ▶ 그때 가게에서 보낸 시간이 돌아왔다.' },
  { k: 'love', ok: (S) => JH.relLv(S, 'love') >= 2 && (S.love.st === 'dating' || S.love.st === 'engaged'),
    bonus: (S) => ({ all: 1 }),
    text: (S) => JH.relNm(S, 'love') + '이 면접 전날 짧게 보냈다. "오늘은 걱정 안 할게. 내일 끝나면 맛있는 거 먹자." 멘탈이 조금 올랐다.', mp: 3 },
];
// 엔딩 한마디: 엔딩 묶음(corp, grad, solo, rest)별
JH.END_GROUP = { big: 'corp', mid: 'corp', small: 'corp', startup: 'corp', pub: 'corp', pubinst: 'corp', gov: 'corp', foreign: 'corp', fin: 'corp', itp: 'corp', mfg: 'corp', retail: 'corp', game: 'corp', media: 'corp', bio: 'corp', hosp: 'corp', global: 'corp', intern: 'corp', grad: 'grad', found: 'solo', free: 'solo', family: 'solo', other: 'solo', wed: 'solo', rest: 'rest', retry: 'rest' };
JH.END_LINES = {
  rival: {
    corp: '도하에게서 문자가 왔다. "합격 축하. 이번엔 네가 먼저네. 연봉 협상은 내가 이길 거다."',
    grad: '도하가 연구실 앞에 컵커피를 두고 갔다. "대학원은 안 간다더니. 네 점수를 끝내 못 이겼다."',
    solo: '도하가 단톡방에 적었다. "네가 정한 길이면 일단 믿어 본다. 내 점수는 아직 안 졌다."',
    rest: '도하가 말없이 밥을 샀다. "서두르지 마. 어차피 우린 평생 라이벌이야. 천천히 와."' },
  senior: {
    corp: '서진 선배가 컵라면 한 박스를 보냈다. "사회생활 생존 키트야. 첫 월급 날 밥은 네가 사는 거 알지?"',
    grad: '서진 선배가 문자를 보냈다. "연구실 밥이 맛있다더라. 가끔은 동아리방 간식도 먹으러 와."',
    solo: '서진 선배의 답장. "네 이름으로 하는 일이면 간식 당번은 면제다. 가끔 와서 배운 거 알려 줘."',
    rest: '서진 선배가 동아리방 열쇠를 건넸다. "쉬고 싶을 땐 여기 와. 간식은 아직 내가 책임진다."' },
  prof: {
    corp: '변 교수님의 메일. "자네가 수업에서 하던 질문이 이제 현장의 답이 되겠군. 건강 챙기게."',
    grad: '변 교수님이 연구실 문을 열어 주셨다. "자, 첫 학기는 논문을 읽는 법부터 하세."',
    solo: '변 교수님의 짧은 문자. "길이 없는 쪽을 골랐군. 질문하던 습관만 잃지 말게."',
    rest: '변 교수님이 차를 내주셨다. "답을 서두르는 학생보다 질문을 오래 들고 있는 학생이 나는 좋더군."' },
  boss: {
    corp: '오 사장님이 가게 유리창에 소식을 써 붙였다. "우리 가게 출신 신입사원 탄생!" 손님들이 박수를 쳤다.',
    grad: '오 사장님이 커피 한 상자를 보냈다. "공부하다 졸리면 마셔. 월급날처럼은 못 줘도."',
    solo: '오 사장님이 영수증 묶음 파일을 건넸다. "장부는 처음부터 제대로 써. 사장 선배의 유일한 조언이다."',
    rest: '오 사장님이 마감 후 따뜻한 국을 끓여 놓았다. "돌아오고 싶을 때 오면 돼. 앞치마는 그대로야."' },
  love: {
    corp: '{love}이 퇴근 시간에 맞춰 연락했다. "오늘은 내가 살게. 취업 턱이잖아." 같이 걷는 퇴근길이 길었다.',
    grad: '{love}이 연구실 앞으로 도시락을 보냈다. "논문 쓰다 굶지 말고."',
    solo: '{love}은 "네가 정한 길이면 나도 같이 걷는다"고 했다.',
    rest: '{love}은 아무 말 없이 손을 잡고 동네를 한 바퀴 걸었다. 그것만으로 충분했다.' },
};
JH.END_EX = '헤어진 {love}의 소식이 SNS로 흘러왔다. 잘 지내는 것 같다. 그걸로 됐다.';
JH.MARRY = {
  corp: '몇 년 뒤, {love}과 함께 작은 전셋집에 입주했다. 청첩장에 적은 날짜는 연차를 미리 써 둔 금요일이다. 두 사람 월급을 합친 첫 가계부는 놀랍도록 엉성했다.',
  grad: '몇 년 뒤, 학위 수여식 사진 옆에 결혼식 사진이 나란히 걸렸다. 연구실 동료들이 축가를 맡았다. 논문 감사의 글 첫 줄은 {love}의 이름이다.',
  solo: '몇 년 뒤, 둘이서 작은 결혼식을 올렸다. 하객은 단골과 친구 마흔 명. 통장은 불안정하지만 식탁은 둘이서 채운다.',
  rest: '몇 년 뒤, 천천히 돌아온 나는 {love}과 결혼식 날짜를 잡았다. 그동안 기다려 준 사람이 옆에 있었다는 사실이 가장 큰 합격이다.',
  wed: '몇 년 뒤, 합격 메일보다 청첩장이 먼저 나왔다. 둘이서 반반씩 일을 하며 살림을 꾸린 시간이 이야기가 되었다.',
};
JH.DATING_END = '아직 결혼 이야기는 먼 이야기지만, {love}과의 약속은 매주 이어지고 있다.';
})();
