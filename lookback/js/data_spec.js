// 시작 화면의 '내 스펙'·목표 자료. 입력값은 이 기기(브라우저) 안에만 저장한다.
// 칸: {k, t(제목), ds(설명), multi(여러 개 고르기), o:[[값, 이름, 설명, 효과]]}
// 효과: st(능력치), tg(경험 태그), met(이미 아는 사람: 친밀도 값)
(function () {
'use strict';
const JH = globalThis.JH = globalThis.JH || {};

JH.SPEC_BASE = { major: 14, lang: 4, code: 2, ai: 4, exp: 2, soc: 8, idea: 6, exam: 5, res: 1, cert: 0 };

// 학교 유형: 실제 학교 이름 대신 묶음. v=서류에서 학교를 보는 회사에 쓰는 값, local=지역인재(비수도권 공공기관 35% 의무) 해당
JH.SCHOOL = {
  top: { n: '서울 상위권', v: 100 }, seoul: { n: '인서울', v: 84 }, metro: { n: '수도권', v: 70 },
  natl: { n: '지방 거점 국립', v: 74, local: 1 }, local: { n: '지방 사립', v: 60, local: 1 }, college: { n: '전문대(전공심화)', v: 50, local: 0, college: 1 },
};
// 전공 계열. syn=활동으로 오르는 능력치 배수
JH.MAJORS = {
  biz: { n: '상경(경영·경제)', st: { soc: 3, exp: 1, cert: 2 }, syn: { soc: 1.1, cert: 1.15, exp: 1.05 } },
  hum: { n: '인문·어문', st: { lang: 6, idea: 2 }, syn: { lang: 1.15, idea: 1.1 } },
  socs: { n: '사회과학', st: { soc: 3, idea: 2, exam: 1 }, syn: { soc: 1.1, exam: 1.1, idea: 1.05 } },
  eng: { n: '공학', st: { code: 5, res: 2, major: 2 }, syn: { code: 1.1, major: 1.1, res: 1.15 } },
  cs: { n: '컴퓨터·IT', st: { code: 12, ai: 4 }, syn: { code: 1.2, ai: 1.1 } },
  sci: { n: '자연과학', st: { res: 4, major: 2, code: 2 }, syn: { res: 1.2, major: 1.1 } },
  art: { n: '디자인·예체능', st: { idea: 10, soc: 2 }, syn: { idea: 1.2 } },
  health: { n: '보건·의료', st: { major: 4, cert: 4, soc: 2 }, syn: { major: 1.1, cert: 1.1 } },
};
const o = (v, n, ds, fx) => [v, n, ds || '', fx || {}];
// 화면 쪽수별 칸
JH.SPEC_PAGES = [
  { t: '기본', fields: [
    { k: 'sex', t: '성별·병역', o: [o('f', '여'), o('mm', '남 · 군필', '', { tg: { mil: 1 }, st: { soc: 3 } }), o('mx', '남 · 해당 없음', '면제 등')] },
    { k: 'school', t: '학교 유형', ds: '공기업·공공기관·공무원은 학교를 가리고 본다(블라인드)', o: [o('top', '서울 상위권'), o('seoul', '인서울'), o('metro', '수도권'), o('natl', '지방 거점 국립', '지역인재 해당'), o('local', '지방 사립', '지역인재 해당'), o('college', '전문대(전공심화)', '기술·현장 직무에 강함')] },
    { k: 'major', t: '전공 계열', o: Object.keys(JH.MAJORS).map((k) => o(k, JH.MAJORS[k].n)) },
  ] },
  { t: '학점·어학', fields: [
    { k: 'gpa', t: '지금까지 학점 (4.5 만점)', o: [o('g1', '2.5 미만', '', { st: {} }), o('g2', '2.5~2.9', '', { st: { major: 1 } }), o('g3', '3.0~3.4', '', { st: { major: 3, exam: 1 } }), o('g4', '3.5~3.9', '', { st: { major: 6, exam: 2 } }), o('g5', '4.0 이상', '', { st: { major: 9, exam: 3 } })] },
    { k: 'toeic', t: '토익', o: [o('t0', '없음'), o('t1', '600점대 이하', '', { st: { lang: 6 } }), o('t2', '700점대', '', { st: { lang: 12 } }), o('t3', '800점대', '', { st: { lang: 19 } }), o('t4', '900점 이상', '', { st: { lang: 26 } })] },
    { k: 'speak', t: '영어 말하기 시험(오픽·토스)', o: [o('s0', '없음'), o('s1', 'IM1~IM2 정도', '', { st: { lang: 4, soc: 1 } }), o('s2', 'IM3~IH 정도', '', { st: { lang: 8, soc: 2 } }), o('s3', 'AL 정도', '', { st: { lang: 13, soc: 3 } })] },
    { k: 'lang2', t: '제2외국어', o: [o('l0', '없음'), o('l1', '기초 회화', '', { st: { lang: 2 }, tg: { lang2: 1 } }), o('l2', '중급 이상 자격', '일본어·중국어 등', { st: { lang: 5 }, tg: { lang2: 2 } })] },
  ] },
  { t: '경험', fields: [
    { k: 'cert', t: '자격증 (여러 개)', multi: true, o: [o('comp', '컴활 1급', '', { st: { cert: 8, exam: 1 }, tg: { cert: 1 } }), o('hist', '한국사', '', { st: { cert: 5, exam: 2 }, tg: { cert: 1 } }), o('data', 'ADsP·SQLD', '데이터', { st: { cert: 6, code: 3 }, tg: { cert: 1, data_cert: 1 } }), o('acct', '전산회계·재경관리사', '', { st: { cert: 6, major: 1 }, tg: { cert: 1, acct_cert: 1 } }), o('ipe', '정보처리기사', '', { st: { cert: 8, code: 3 }, tg: { cert: 1, it_cert: 1 } }), o('tech', '전공 기사·면허', '', { st: { cert: 9, major: 3 }, tg: { cert: 1, tech_cert: 1 } }), o('fin', '금융 자격증', '투자자산운용사 등', { st: { cert: 6, major: 1 }, tg: { cert: 1, fin_cert: 1 } })] },
    { k: 'act', t: '대외활동·동아리 (여러 개)', multi: true, o: [o('club', '동아리', '', { st: { soc: 5 }, tg: { club: 1 }, met: { senior: 4 } }), o('lead', '동아리 임원·학생회', '', { st: { soc: 6, exp: 2 }, tg: { club_lead: 1, club: 1 }, met: { senior: 6 } }), o('sup', '서포터즈·기자단', '', { st: { exp: 4, soc: 3, idea: 2 }, tg: { outreach: 1 } }), o('soc', '직무 학회', '', { st: { exp: 4, major: 2, idea: 2 }, tg: { society: 1, project: 1 } }), o('vol', '봉사', '', { st: { soc: 3 }, tg: { volunteer: 1 } })] },
    { k: 'contest', t: '공모전', o: [o('c0', '없음'), o('c1', '참가해 봤다', '', { st: { idea: 4, exp: 3 }, tg: { contest: 1, project: 1 } }), o('c2', '수상했다', '', { st: { idea: 7, exp: 5 }, tg: { contest: 2, contest_win: 1, portfolio: 1 } })] },
    { k: 'work', t: '인턴·알바 (여러 개)', multi: true, o: [o('svc', '서비스 알바', '카페·매장', { st: { soc: 3, exp: 1 }, tg: { parttime: 1, cafe: 1 }, met: { boss: 4 } }), o('office', '사무·직무 알바', '', { st: { exp: 5 }, tg: { parttime: 1, office: 1 } }), o('tutor', '과외·학원', '', { st: { major: 2, soc: 2 }, tg: { parttime: 1, tutor: 1 } }), o('iexp', '체험형 인턴', '', { st: { exp: 10, soc: 3 }, tg: { intern: 1, intern_exp: 1 } }), o('ilong', '3개월 넘는 인턴', '', { st: { exp: 15, soc: 3 }, tg: { intern: 2 } })] },
    { k: 'proj', t: '프로젝트·포트폴리오', o: [o('p0', '없음'), o('p1', '수업 팀플 정도', '', { st: { exp: 2 }, tg: { project: 1 } }), o('p2', '개인·팀 프로젝트 1~2개', '', { st: { exp: 5, idea: 3, code: 2 }, tg: { project: 1, portfolio: 1 } }), o('p3', '실사용자·성과가 있는 결과물', '', { st: { exp: 9, idea: 5, code: 3 }, tg: { project: 2, portfolio: 2 } })] },
    { k: 'abroad', t: '해외 경험', o: [o('a0', '없음'), o('a1', '여행·단기 연수', '', { st: { lang: 3 }, tg: { travel: 1 } }), o('a2', '교환학생', '', { st: { lang: 10, soc: 4 }, tg: { abroad: 1, exchange: 1 } }), o('a3', '해외 인턴·워홀', '', { st: { lang: 8, exp: 6 }, tg: { abroad: 1, abroad_work: 1 } })] },
    { k: 'digital', t: 'AI·코딩', o: [o('d0', '거의 안 써 봤다'), o('d1', 'AI 도구를 과제·일에 써 봤다', '', { st: { ai: 8 } }), o('d2', '코딩 기초가 있다', '', { st: { code: 8 } }), o('d3', '둘 다', '', { st: { ai: 8, code: 8 } })] },
  ] },
  { t: '생활', fields: [
    { k: 'fam', t: '집안 형편 (용돈·등록금 지원)', o: [o('high', '여유', '용돈 넉넉'), o('mid', '보통', '반반'), o('low', '빠듯', '대출 필요')] },
    { k: 'home', t: '사는 곳 (생활비·체력)', o: [o('home', '본가', '생활비 낮음'), o('dorm', '기숙사'), o('solo', '자취', '월세 높음')] },
    { k: 'love', t: '연애 상태', ds: '썸·연애 중이면 관계가 앞에서 시작한다. 대신 데이트에 시간을 안 쓰면 식는다(취업 준비 시간과 맞바꿈)', o: [o('none', '없음', '소개팅·미팅·고백으로 만날 수 있다'), o('some', '썸', '연락하는 사람이 있다'), o('dating', '연애 중', '처음부터 데이트 칸이 생긴다')] },
  ] },
];
// 관심 직무: tg=이 직무에 맞는 경험, st=이 직무에서 보는 능력치
JH.JOBS = {
  mgmt: { n: '경영지원(인사·총무·재무)', i: '🗂️', tg: ['office', 'acct_cert', 'club_lead', 'council', 'intern'], st: ['soc', 'cert'] },
  sales: { n: '영업·마케팅', i: '📣', tg: ['outreach', 'contest', 'creator', 'parttime', 'cafe', 'intern'], st: ['soc', 'idea'] },
  plan: { n: '기획·전략·PM', i: '🧭', tg: ['contest', 'project', 'society', 'startup', 'portfolio'], st: ['idea', 'exp'] },
  dev: { n: '개발(IT)', i: '💻', tg: ['project', 'bootcamp', 'it_cert', 'portfolio', 'ai_proj', 'codetest'], st: ['code'] },
  data: { n: '데이터·AI', i: '📊', tg: ['data_cert', 'data_proj', 'ai_proj', 'project'], st: ['code', 'ai'] },
  rnd: { n: '연구개발(R&D)', i: '🔬', tg: ['lab', 'paper', 'tech_cert', 'thesis'], st: ['res', 'major'] },
  eng: { n: '생산·품질·설비 엔지니어', i: '🛠️', tg: ['tech_cert', 'intern', 'thesis'], st: ['major', 'cert'] },
  design: { n: '디자인·콘텐츠', i: '🎨', tg: ['creator', 'portfolio', 'contest'], st: ['idea'] },
  fin: { n: '금융(은행·증권·보험)', i: '🏦', tg: ['fin_cert', 'acct_cert', 'fin_prep', 'intern'], st: ['cert', 'exam'] },
  public: { n: '공공·행정', i: '🏛️', tg: ['ncs', 'exam_prep', 'volunteer', 'pub_intern'], st: ['exam'] },
  care: { n: '의료·보건 지원', i: '🩺', tg: ['tech_cert', 'volunteer', 'office'], st: ['major', 'cert'] },
  none: { n: '아직 모름', i: '❔', tg: [], st: [] },
};
JH.JOB_ORDER = ['mgmt', 'sales', 'plan', 'dev', 'data', 'rnd', 'eng', 'design', 'fin', 'public', 'care', 'none'];
JH.INDS = {
  elec: '전자·반도체', auto: '자동차·기계', chem: '화학·에너지', it: 'IT·플랫폼', game: '게임·콘텐츠', fin: '금융',
  retail: '유통·소비재·식품', bio: '바이오·의료', public: '공공·교육', any: '상관없음',
};
JH.IND_ORDER = ['elec', 'auto', 'chem', 'it', 'game', 'fin', 'retail', 'bio', 'public', 'any'];
// 희망 초봉(연, 만원). v=판정에 쓰는 값
JH.WANTS = [
  { k: 'w1', n: '3,000만 미만', v: 2800 }, { k: 'w2', n: '3,000~3,500만', v: 3250 }, { k: 'w3', n: '3,500~4,000만', v: 3750 },
  { k: 'w4', n: '4,000~5,000만', v: 4500 }, { k: 'w5', n: '5,000만 이상', v: 5300 },
];
// 미리 만든 인물(귀찮은 사람용)
JH.PRESETS = [
  { n: '평범한 문과생', e: '📚', ds: '수도권 인문, 학점 3점대 초반, 토익 700점대, 동아리·카페 알바',
    s: { sex: 'f', school: 'metro', major: 'hum', gpa: 'g3', toeic: 't2', speak: 's1', lang2: 'l0', cert: ['comp', 'hist'], act: ['club'], contest: 'c0', work: ['svc'], proj: 'p1', abroad: 'a0', digital: 'd1', fam: 'mid', home: 'home', love: 'none', job: 'sales', ind: 'retail', want: 'w3' } },
  { n: '학점만 높은 공대생', e: '🔩', ds: '지방 거점 국립 공학, 학점 4점대, 경험은 거의 없음',
    s: { sex: 'mm', school: 'natl', major: 'eng', gpa: 'g5', toeic: 't1', speak: 's0', lang2: 'l0', cert: ['tech'], act: [], contest: 'c0', work: [], proj: 'p1', abroad: 'a0', digital: 'd2', fam: 'mid', home: 'dorm', love: 'none', job: 'eng', ind: 'elec', want: 'w4' } },
  { n: '경험 많은 상경생', e: '🧾', ds: '지방 사립 상경, 학점 2점대 후반, 알바·인턴·학생회를 두루',
    s: { sex: 'f', school: 'local', major: 'biz', gpa: 'g2', toeic: 't2', speak: 's1', lang2: 'l0', cert: ['acct', 'comp'], act: ['lead', 'sup'], contest: 'c1', work: ['svc', 'office', 'iexp'], proj: 'p2', abroad: 'a0', digital: 'd1', fam: 'low', home: 'solo', love: 'none', job: 'mgmt', ind: 'any', want: 'w2' } },
  { n: '스펙 탄탄 컴공생', e: '🚀', ds: '인서울 컴퓨터, 학점 3점대 후반, 장기 인턴·공모전 수상·교환학생',
    s: { sex: 'mm', school: 'seoul', major: 'cs', gpa: 'g4', toeic: 't3', speak: 's2', lang2: 'l0', cert: ['data', 'ipe'], act: ['soc'], contest: 'c2', work: ['ilong'], proj: 'p3', abroad: 'a2', digital: 'd3', fam: 'high', home: 'dorm', love: 'none', job: 'dev', ind: 'it', want: 'w5' } },
];
JH.specField = function (k) { for (const p of JH.SPEC_PAGES) for (const f of p.fields) if (f.k === k) return f; return null; };
JH.specDefault = function () { return JSON.parse(JSON.stringify(JH.PRESETS[0].s)); };
// 무작위 스펙(rnd: 0~1 난수 함수)
JH.specRandom = function (rnd) {
  const R = rnd || Math.random; const s = {};
  for (const p of JH.SPEC_PAGES) for (const f of p.fields) {
    if (f.multi) { s[f.k] = f.o.filter(() => R() < 0.3).map((x) => x[0]); }
    else s[f.k] = f.o[Math.floor(R() * f.o.length)][0];
  }
  s.job = JH.JOB_ORDER[Math.floor(R() * JH.JOB_ORDER.length)]; s.ind = JH.IND_ORDER[Math.floor(R() * JH.IND_ORDER.length)]; s.want = JH.WANTS[Math.floor(R() * JH.WANTS.length)].k;
  return s;
};
JH.specOpt = function (k, v) { const f = JH.specField(k); if (!f) return null; for (const x of f.o) if (x[0] === v) return x; return null; };
JH.wantV = function (k) { for (const w of JH.WANTS) if (w.k === k) return w.v; return 3750; };
JH.wantN = function (k) { for (const w of JH.WANTS) if (w.k === k) return w.n; return ''; };
const GPAV = { g1: 2.3, g2: 2.75, g3: 3.2, g4: 3.7, g5: 4.1 };
JH.specGpa = (s) => GPAV[s.gpa] || 3.2;
// 스펙 한 줄 요약(엔딩·능력치 화면)
JH.specLine = function (s) {
  const n = (k) => { const x = JH.specOpt(k, s[k]); return x ? x[1] : ''; };
  return [JH.SCHOOL[s.school] ? JH.SCHOOL[s.school].n : '', JH.MAJORS[s.major] ? JH.MAJORS[s.major].n : '', '학점 ' + n('gpa'), '토익 ' + n('toeic')].join(' · ');
};
})();
