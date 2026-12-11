// 활동 장면 연출 데이터 (이모지·CSS 움직임만). props=[이모지, x%, y%, 크기px, 움직임]
(function () {
'use strict';
const JH = globalThis.JH = globalThis.JH || {};
const P = (e, x, y, s, a) => [e, x, y, s, a];
JH.SCENES = {
  desk: { env: 'lib', props: [P('📚', 72, 60, 36, 'flip'), P('💡', 86, 20, 28, 'blink'), P('📝', 56, 76, 26, 'write')], fl: ['💭'] },
  lecture: { env: 'indoor', props: [P('📋', 62, 22, 44, 'pulse'), P('🧑‍🏫', 82, 52, 42, 'sway'), P('📖', 52, 76, 26, 'flip')], fl: ['💤'] },
  lab: { env: 'lab', props: [P('🧪', 62, 58, 34, 'bob'), P('🔬', 80, 56, 42, 'sway'), P('📊', 58, 22, 34, 'pulse')], fl: ['✨'] },
  code: { env: 'night', props: [P('💻', 64, 58, 44, 'write'), P('⌨️', 50, 78, 26, 'write'), P('{ }', 84, 24, 22, 'blink')], fl: ['0', '1', '💾'] },
  ai: { env: 'tech', props: [P('🤖', 72, 48, 50, 'bob'), P('💬', 52, 22, 30, 'pulse'), P('✨', 88, 22, 24, 'blink'), P('💻', 56, 76, 30, 'write')], fl: ['✨', '💬'] },
  cafe: { env: 'cafe', props: [P('☕', 60, 54, 34, 'bob'), P('🧋', 76, 58, 30, 'bob'), P('🥐', 52, 78, 24, 'pulse'), P('🙋', 86, 40, 36, 'sway')], fl: ['💬', '☕'] },
  conv: { env: 'night', props: [P('🏪', 82, 36, 52, 'blink'), P('🛒', 62, 62, 32, 'slide'), P('🌙', 14, 18, 28, 'pulse'), P('🍙', 52, 78, 24, 'bob')], fl: ['🧾'] },
  office: { env: 'office', props: [P('🖥️', 62, 54, 42, 'write'), P('🗂️', 82, 46, 32, 'pulse'), P('🧑‍💼', 88, 68, 38, 'sway'), P('☕', 50, 76, 22, 'bob')], fl: ['📧', '📎'] },
  group: { env: 'indoor', props: [P('🧑‍🤝‍🧑', 68, 58, 42, 'sway'), P('💬', 58, 22, 30, 'pulse'), P('🙋', 86, 48, 36, 'bob')], fl: ['💬', '👍'] },
  stage: { env: 'stage', props: [P('🎤', 60, 60, 36, 'bob'), P('📊', 80, 26, 40, 'pulse'), P('👏', 52, 80, 26, 'pulse'), P('👥', 86, 62, 34, 'sway')], fl: ['👏'] },
  plane: { env: 'sky', props: [P('✈️', 56, 28, 52, 'fly'), P('☁️', 22, 38, 36, 'slide'), P('☁️', 84, 58, 30, 'slide'), P('🧳', 64, 76, 30, 'bob')], fl: ['✨'], me: [26, 70] },
  rest: { env: 'home', props: [P('🛏️', 66, 68, 52, 'pulse'), P('💤', 60, 32, 30, 'float'), P('🌙', 88, 16, 28, 'pulse')], fl: ['💤'] },
  game: { env: 'home', props: [P('🎮', 62, 62, 40, 'shake'), P('🖥️', 80, 46, 42, 'blink'), P('🍕', 52, 78, 26, 'bob')], fl: ['⚔️', '🎯'] },
  gym: { env: 'outdoor', props: [P('🌳', 82, 44, 46, 'sway'), P('☀️', 88, 14, 28, 'pulse'), P('💦', 58, 40, 24, 'float')], fl: ['💦'], me: [30, 64, 'run'] },
  friends: { env: 'cafe', props: [P('🍻', 60, 56, 34, 'bob'), P('👫', 80, 52, 42, 'sway'), P('🍗', 50, 78, 26, 'bob')], fl: ['🎉', '😆'] },
  travel: { env: 'outdoor', props: [P('🏞️', 76, 34, 52, 'pulse'), P('🚌', 54, 72, 36, 'slide'), P('📸', 62, 48, 30, 'blink')], fl: ['✨'] },
  exam: { env: 'indoor', props: [P('📝', 60, 62, 36, 'write'), P('⏱️', 82, 24, 36, 'pulse'), P('😰', 80, 62, 32, 'shake')], fl: ['💦'] },
  startup: { env: 'office', props: [P('💡', 64, 22, 36, 'blink'), P('🟨', 52, 44, 28, 'pulse'), P('🟨', 74, 46, 28, 'pulse'), P('🚀', 84, 66, 40, 'bob')], fl: ['💡'] },
  content: { env: 'home', props: [P('🎬', 62, 60, 38, 'bob'), P('📱', 82, 48, 36, 'pulse'), P('👍', 54, 26, 28, 'float'), P('❤️', 74, 24, 28, 'float')], fl: ['❤️', '👍'] },
  tutor: { env: 'indoor', props: [P('📒', 62, 64, 34, 'write'), P('👦', 80, 56, 40, 'bob'), P('💬', 60, 24, 28, 'pulse')], fl: ['✏️'] },
  volunteer: { env: 'outdoor', props: [P('📦', 62, 64, 34, 'bob'), P('🧑‍🤝‍🧑', 82, 56, 42, 'sway'), P('❤️', 60, 28, 28, 'float')], fl: ['❤️'] },
  counsel: { env: 'home', props: [P('🪑', 72, 66, 36, 'pulse'), P('🌿', 86, 50, 32, 'sway'), P('💭', 58, 28, 30, 'float'), P('🕯️', 52, 74, 24, 'blink')], fl: ['💭'] },
  jobfair: { env: 'hall', props: [P('🪧', 64, 34, 42, 'sway'), P('🧑‍💼', 82, 62, 38, 'bob'), P('📄', 54, 66, 28, 'bob'), P('🏢', 86, 26, 32, 'pulse')], fl: ['📄'] },
  interview: { env: 'office', props: [P('🧑‍💼', 78, 54, 44, 'sway'), P('🪑', 58, 72, 28, 'pulse'), P('💬', 62, 26, 30, 'pulse'), P('📋', 86, 28, 28, 'blink')], fl: ['💬'] },
  home: { env: 'home', props: [P('🏪', 72, 46, 48, 'blink'), P('🧺', 54, 76, 26, 'bob'), P('🧓', 88, 64, 34, 'sway')], fl: ['💬'] },
  craft: { env: 'wood', props: [P('🪚', 62, 58, 38, 'write'), P('🪵', 80, 68, 34, 'pulse'), P('🍳', 52, 28, 28, 'bob')], fl: ['🪵'] },
};
})();
