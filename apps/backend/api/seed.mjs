// Default data used the first time the platform starts, and when a new
// client is provisioned. Everything here is editable from the admin panel.
import { TRAIN_LIBRARY } from './train-library.mjs';

export const MODULES = [
  { id: 'rewards', name: 'Fun Rewards', tagline: 'Celebrate. Motivate. Retain.', icon: '🏆', description: 'Recognition feed, points, rewards shop, birthdays and anniversaries.' },
  { id: 'games', name: 'Fun & Games', tagline: 'Play. Compete. Connect.', icon: '🎮', description: 'Games, challenges, tournaments and leaderboards.' },
  { id: 'train', name: 'The Fun Train', tagline: 'Learn. Grow. Advance. Engage.', icon: '🚂', description: 'Learning management: assigned trainings, library, quizzes.' },
  { id: 'fluence', name: 'FunFluence', tagline: 'Connect. Learn. Grow. Improve.', icon: '🤝', description: 'Mentorship matching, sessions, prompts and group sessions.' },
];

export const SUB_FEATURES = [
  { id: 'rewardsShop', module: 'rewards', name: 'Rewards shop' },
  { id: 'gifPosts', module: 'rewards', name: 'GIFs in posts' },
  { id: 'celebrations', module: 'rewards', name: 'Birthdays & anniversaries' },
  { id: 'leaderboards', module: 'rewards', name: 'Leaderboards' },
  { id: 'tournaments', module: 'games', name: 'Weekly tournaments' },
  { id: 'quizzes', module: 'train', name: 'Skill quizzes' },
  { id: 'createTraining', module: 'train', name: 'Client-created trainings' },
  { id: 'groupSessions', module: 'fluence', name: 'Group mentorship sessions' },
  { id: 'surveyBuilder', module: 'fluence', name: 'Survey builder' },
];

export function defaultFeatures() {
  const f = {};
  for (const m of MODULES) f[m.id] = true;
  for (const s of SUB_FEATURES) f[s.id] = true;
  return f;
}

export const DEFAULT_PAGES = {
  home: { title: 'Welcome back, {firstName}!', subtitle: 'Your hub for recognition, games, learning and mentorship.', cta: 'Give Recognition' },
  rewards: { title: 'Fun Rewards', subtitle: 'Celebrate. Motivate. Retain.', body: 'Recognize great work and reward performance in real time.', cta: 'Give Recognition' },
  games: { title: 'Welcome to Fun & Games!', subtitle: 'Play exciting games, challenge coworkers, and boost team morale!', cta: 'Launch Game' },
  train: { title: 'Welcome Aboard!', subtitle: 'Fuel your professional growth with engaging and interactive training.', cta: 'Give Recognition', promo: "Don't forget to check the Training Library for new skills to learn and upskill your career!" },
  fluence: { title: 'Welcome Back, {firstName}!', subtitle: 'Connect. Learn. Grow. Improve.', cta: 'Give Recognition' },
};

export const DEFAULT_GAMES = [
  { id: 'g-trivia', name: 'Trivia Challenge', description: 'Test your knowledge across various categories!', emoji: '💡', color: '#f59e0b', type: 'trivia', points: 145 },
  { id: 'g-scramble', name: 'Word Scramble', description: 'Unscramble the letters to form words.', emoji: '🔤', color: '#3b82f6', type: 'scramble', points: 100 },
  { id: 'g-race', name: 'Leaderboard Race', description: 'Score points each week to climb the ranks!', emoji: '🏁', color: '#8b5cf6', type: 'race', points: 120 },
  { id: 'g-memory', name: 'Memory Match', description: 'Test your memory and match the cards!', emoji: '🃏', color: '#10b981', type: 'memory', points: 110 },
  { id: 'g-quiz', name: 'Quiz Quest', description: 'Level up by answering a new quiz each day.', emoji: '🧭', color: '#ef4444', type: 'trivia', points: 210 },
];

// The Fun Train's preloaded library (33 courses): see train-library.mjs.
export const DEFAULT_COURSES = TRAIN_LIBRARY;

export const DEFAULT_REWARDS = [
  { id: 'r-amazon', name: 'Amazon Gift Card', description: '$25 digital gift card', emoji: '🎁', cost: 2500, category: 'Gift cards' },
  { id: 'r-mug', name: 'Coffee Mug', description: 'Branded company mug', emoji: '☕', cost: 800, category: 'Swag' },
  { id: 'r-movie', name: 'Movie Tickets', description: 'Two tickets to any showing', emoji: '🎬', cost: 1500, category: 'Experiences' },
  { id: 'r-headphones', name: 'Wireless Headphones', description: 'Noise-cancelling headphones', emoji: '🎧', cost: 9000, category: 'Tech' },
  { id: 'r-pto', name: 'Half Day Off', description: 'Four hours of extra PTO', emoji: '🌴', cost: 5000, category: 'Time off' },
  { id: 'r-lunch', name: 'Team Lunch', description: 'Lunch for you and two coworkers', emoji: '🍕', cost: 3000, category: 'Experiences' },
];

export const DEFAULT_VALUES = ['Ownership', 'Teamwork', 'Customer First', 'Innovation', 'Integrity'];

export function platformSeed() {
  return {
    version: 1,
    admins: [], // filled by core on first run
    features: { modules: MODULES, subFeatures: SUB_FEATURES },
    pages: DEFAULT_PAGES,
    catalogs: { games: DEFAULT_GAMES, courses: DEFAULT_COURSES, rewards: DEFAULT_REWARDS },
    clients: [], // index: [{ id, name, status, plan, createdAt }]
    audit: [],
  };
}

export function newClientDoc({ id, name, plan = 'standard', features, branding = {}, sites = {} }) {
  return {
    client: {
      id, name, plan, status: 'active',
      createdAt: new Date().toISOString(),
      features: { ...defaultFeatures(), ...(features || {}) },
      branding: { companyName: name, primaryColor: '#f97316', accentColor: '#2b3f8f', logoUrl: '', ...branding },
      sites: { adminUrl: '', employeeUrl: '', ...sites },
      pageOverrides: {},
      hidden: { games: [], courses: [], rewards: [] },
      recognition: { values: DEFAULT_VALUES, monthlyAllowance: 500, maxPerRecognition: 250 },
      // Company points bank: bought each month on the card on file, spent by managers/admin and completion rewards.
      bank: { balance: 0, monthlyPoints: 10000, lastMonthly: '', lowThreshold: 2000 },
      rewards: { training: 20, game: 20, gameMinScore: 100, mentorship: 10, announce: true },
      adminLimit: 1,
      marketplaceUrl: '',
    },
    // doc.ledger is created by points.mjs ensurePoints() the first time the client loads, with opening balances.
    users: [], posts: [], orders: [], assignments: [], mentorships: [], sessions: [], results: [], events: [],
    games: [], courses: [], rewards: [], // client-specific additions to the platform catalogs
  };
}

const day = (offset) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);

// A fully populated client that mirrors the screen concepts.
export function demoData(doc, passwordHash) {
  const people = [
    ['u-sarah', 'Sarah Kim', 'sarah@acme.demo', 'employee', 'Marketing Specialist', 'Marketing', 3950],
    ['u-david', 'David Smith', 'david@acme.demo', 'manager', 'Senior Developer', 'IT', 2400],
    ['u-emma', 'Emma Parker', 'emma@acme.demo', 'employee', 'Account Manager', 'Sales', 4200],
    ['u-luke', 'Luke Adams', 'luke@acme.demo', 'employee', 'Support Lead', 'Support', 1800],
    ['u-swong', 'Sarah Wong', 'swong@acme.demo', 'employee', 'Designer', 'Product', 1650],
    ['u-jason', 'Jason Lee', 'jason@acme.demo', 'employee', 'Analyst', 'Finance', 1200],
    ['u-ben', 'Ben Cutler', 'ben@acme.demo', 'employee', 'Engineer', 'IT', 950],
    ['u-alicia', 'Alicia Gomez', 'alicia@acme.demo', 'employee', 'HR Partner', 'People', 3100],
    ['u-mary', 'Mary Wong', 'mary@acme.demo', 'employee', 'Recruiter', 'People', 700],
    ['u-john', 'John Smith', 'john@acme.demo', 'employee', 'Sales Rep', 'Sales', 600],
    ['u-adam', 'Adam Green', 'adam@acme.demo', 'manager', 'Operations Manager', 'Operations', 2000],
  ];
  const birthdays = { 'u-mary': day(6), 'u-luke': day(20) };
  const hires = { 'u-john': day(-365 * 3 + 12), 'u-emma': day(-365 * 2 + 30) };
  for (const [id, name, email, role, title, department, points] of people) {
    doc.users.push({ id, name, email, role, title, department, points, allowance: role === 'manager' ? 1500 : 0, passwordHash, active: true,
      address: id === 'u-sarah' ? { line1: '120 Congress Ave', line2: 'Apt 4', city: 'Austin', state: 'TX', zip: '78701', country: 'US' } : {},
      birthday: birthdays[id] || '', hireDate: hires[id] || day(-400), createdAt: new Date().toISOString() });
  }
  doc.client.bank = { ...doc.client.bank, balance: 6500, monthlyPoints: 10000 };
  const t = (h) => new Date(Date.now() - h * 36e5).toISOString();
  doc.posts.push(
    { id: 'p1', type: 'post', authorId: 'u-luke', text: 'Guess the office costume party! 🍌🌽🍕', gif: 'party', likes: ['u-emma', 'u-david'], comments: [], createdAt: t(2) },
    { id: 'p2', type: 'recognition', authorId: 'u-david', toUserId: 'u-emma', value: 'Ownership', points: 250, text: 'Took charge of a tricky client situation and turned it into a big win. Great work Emma!', likes: ['u-sarah', 'u-alicia'], comments: [{ userId: 'u-alicia', text: 'So deserved!', createdAt: t(4) }], createdAt: t(5) },
    { id: 'p3', type: 'recognition', authorId: 'u-david', toUserId: 'u-ben', value: 'Teamwork', points: 100, text: 'Helped train the new team member with patience and a positive attitude.', likes: ['u-sarah'], comments: [], createdAt: t(26) },
  );
  doc.orders.push(
    { id: 'o1', userId: 'u-sarah', rewardId: 'r-amazon', name: 'Amazon Gift Card', cost: 2500, status: 'Delivered', createdAt: t(24 * 10) },
    { id: 'o2', userId: 'u-sarah', rewardId: 'r-mug', name: 'Coffee Mug', cost: 800, status: 'Completed', createdAt: t(24 * 30) },
    { id: 'o3', userId: 'u-sarah', rewardId: 'r-movie', name: 'Movie Tickets', cost: 1500, status: 'Processing', createdAt: t(24 * 2) },
  );
  // The Fun Train: Sarah has a mix of overdue, due-soon, in-progress and completed trainings.
  const A = (id, courseId, due, extra = {}) => ({ id, userId: 'u-sarah', courseId, due, assignedAt: day(-21) + 'T15:00:00.000Z', assignedBy: 'u-admin', mandatory: true, progress: 0, status: 'not_started', seen: [], attempts: [], ...extra });
  const done = (d, score) => ({ status: 'completed', progress: 100, completedAt: day(d) + 'T16:00:00.000Z', passed: true, bestScore: score, pointsAwarded: score === 100 ? 40 : 30,
    attempts: [{ at: day(d) + 'T16:00:00.000Z', score, passed: true, missed: score === 100 ? [] : ['q2'] }], timeSpent: 35 * 60, activityDays: [day(d)] });
  doc.assignments.push(
    A('a1', 'c-giving-receiving-feedback', day(2), { progress: 45, status: 'in_progress', seen: ['intro', 's:m1:m1s1', 's:m2:m2s1'], startedAt: day(-2), activityDays: [day(-2), day(-1)], timeSpent: 14 * 60 }),
    A('a2', 'c-lead', day(-5)),
    A('a3', 'c-cyber', day(6), { mandatory: true }),
    A('a4', 'c-time', day(20), { mandatory: false }),
    A('a5', 'c-comm', day(-30), done(-28, 100)),
    A('a6', 'c-cs', day(-35), done(-33, 67)),
    A('a7', 'c-team', day(-40), done(-38, 100)),
    A('a8', 'c-privacy', day(-48), done(-46, 100)),
    { ...A('a9', 'c-workplace-etiquette', day(10)), userId: 'u-luke' },
    { ...A('a10', 'c-cyber', day(-3)), userId: 'u-luke' },
    { ...A('a11', 'c-cyber', day(-3), done(-4, 67)), userId: 'u-emma' },
    { ...A('a12', 'c-cyber', day(-3), { progress: 60, status: 'in_progress', seen: ['intro', 's:m1:m1s1', 's:m2:m2s1', 's:m3:m3s1'], attempts: [{ at: day(-1) + 'T10:00:00.000Z', score: 33, passed: false, missed: ['q1', 'q3'] }], bestScore: 33, timeSpent: 25 * 60 }), userId: 'u-ben' },
  );
  const names = { 'c-comm': 'Professional Communication', 'c-cs': 'Customer Service Excellence', 'c-team': 'Building and Managing Effective Teams', 'c-privacy': 'Data Privacy and Information Security', 'c-cyber': 'Cybersecurity Awareness' };
  doc.certificates = doc.assignments.filter((a) => a.status === 'completed').map((a) => {
    a.certificateId = `cert-${a.id}`;
    return { id: a.certificateId, userId: a.userId, userName: doc.users.find((u) => u.id === a.userId)?.name, courseId: a.courseId, courseName: names[a.courseId], completedAt: a.completedAt, score: a.bestScore, passingScore: 60, courseVersion: 1, issuedAt: a.completedAt };
  });
  doc.users.find((u) => u.id === 'u-sarah').badges = [
    { id: 'bg-tr1', badgeId: 'tr-first-course', at: day(-46) + 'T16:00:00.000Z', fromUserId: null, postId: null, source: 'train', name: 'First Course Completed', emoji: '🎓', color: '#3651ad' },
    { id: 'bg-tr2', badgeId: 'tr-perfect-score', at: day(-46) + 'T16:00:00.000Z', fromUserId: null, postId: null, source: 'train', name: 'Perfect Score', emoji: '💯', color: '#3651ad' },
    { id: 'bg-tr3', badgeId: 'tr-learning-enthusiast', at: day(-33) + 'T16:00:00.000Z', fromUserId: null, postId: null, source: 'train', name: 'Learning Enthusiast', emoji: '📚', color: '#3651ad' },
  ];
  doc.mentorships.push({ id: 'm1', mentorId: 'u-david', menteeId: 'u-sarah', startedAt: day(-60), goal: 'Grow into a team lead role', totalSessions: 6, notes: [] });
  doc.sessions.push(
    { id: 's1', mentorshipId: 'm1', title: 'Introductory Meeting', date: day(-58), time: '14:00', status: 'completed' },
    { id: 's2', mentorshipId: 'm1', title: 'Goal Setting Workshop', date: day(-44), time: '14:00', status: 'completed' },
    { id: 's3', mentorshipId: 'm1', title: 'Team Feedback Strategies', date: day(-30), time: '14:00', status: 'completed' },
    { id: 's4', mentorshipId: 'm1', title: 'Handling Conflict', date: day(-14), time: '14:00', status: 'completed' },
    { id: 's5', mentorshipId: 'm1', title: 'Next session', date: day(1), time: '14:00', status: 'scheduled', prompt: "What's one challenge you've faced in the past month and how did you overcome it?" },
    { id: 's6', group: true, title: 'Leadership Tips!', date: day(8), time: '10:00', status: 'scheduled', hostIds: ['u-david', 'u-emma'], attendeeIds: ['u-adam'] },
  );
  doc.results.push(
    { id: 'r1', userId: 'u-luke', gameId: 'g-trivia', score: 520, points: 145, label: 'Weekly Tournament', createdAt: t(3) },
    { id: 'r2', userId: 'u-emma', gameId: 'g-quiz', score: 440, points: 210, label: 'Reached Rank 4', createdAt: t(6) },
    { id: 'r3', userId: 'u-swong', gameId: 'g-scramble', score: 455, points: 100, label: '', createdAt: t(30) },
    { id: 'r4', userId: 'u-jason', gameId: 'g-memory', score: 400, points: 110, label: '', createdAt: t(40) },
    { id: 'r5', userId: 'u-ben', gameId: 'g-trivia', score: 385, points: 90, label: '', createdAt: t(50) },
    { id: 'r6', userId: 'u-sarah', gameId: 'g-memory', score: 870, points: 110, label: '', createdAt: t(70) },
  );
  return doc;
}
