// Fun & Games library: the 17 game types, their ready-to-play starter content, prebuilt Escape Room themes,
// the Survey Showdown question library, achievement badges and the moderation word list.
// A client admin creates a game from one of these types; the starter content is copied into the game so they
// can edit it without changing the library.

const svg = (s) => `data:image/svg+xml;utf8,${encodeURIComponent(s)}`;

// ---------- built-in art (so every game works before anyone uploads an image) ----------
function officeScene(b = false) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
  <rect width="400" height="300" fill="#e9e4f7"/><rect y="210" width="400" height="90" fill="#c7b9a5"/>
  <rect x="30" y="30" width="120" height="90" rx="4" fill="#9dd4f5" stroke="#fff" stroke-width="6"/>
  <circle cx="${b ? 120 : 70}" cy="60" r="16" fill="#fbbf24"/>
  <path d="M30 110 l30-25 25 20 25-30 40 35 v10 h-120z" fill="#6aa86a"/>
  <rect x="270" y="30" width="80" height="60" fill="#fff" stroke="#7c5c3c" stroke-width="5"/>
  <path d="M280 80 l20-25 15 15 10-10 15 20z" fill="${b ? '#e5484d' : '#3b82f6'}"/>
  <circle cx="200" cy="55" r="22" fill="#fff" stroke="#1b2559" stroke-width="4"/>
  <line x1="200" y1="55" x2="200" y2="40" stroke="#1b2559" stroke-width="3"/>
  <line x1="200" y1="55" x2="${b ? 188 : 212}" y2="${b ? 62 : 60}" stroke="#1b2559" stroke-width="3"/>
  <rect x="60" y="190" width="280" height="14" fill="#8b5a2b"/><rect x="75" y="204" width="10" height="70" fill="#8b5a2b"/><rect x="315" y="204" width="10" height="70" fill="#8b5a2b"/>
  <rect x="150" y="120" width="100" height="65" rx="4" fill="#1b2559"/><rect x="157" y="127" width="86" height="51" fill="${b ? '#22a35a' : '#3651ad'}"/><rect x="190" y="185" width="20" height="6" fill="#1b2559"/>
  <rect x="270" y="165" width="22" height="25" rx="3" fill="${b ? '#8b5cf6' : '#f97316'}"/><path d="M292 170 q10 7 0 14" stroke="${b ? '#8b5cf6' : '#f97316'}" stroke-width="4" fill="none"/>
  <rect x="80" y="160" width="14" height="30" fill="#e5484d"/><rect x="95" y="155" width="14" height="35" fill="#3b82f6"/>${b ? '' : '<rect x="110" y="163" width="14" height="27" fill="#22a35a"/>'}
  <rect x="352" y="170" width="26" height="40" fill="#b45309"/><path d="M365 170 q-25 -30 -5 -60 q5 25 5 60 q0 -40 20 -55 q-5 35 -20 55" fill="#16a34a"/>${b ? '' : '<path d="M365 170 q20 -15 25 -40 q-15 15 -25 40" fill="#16a34a"/>'}
  <path d="M310 190 l10 -40 h-15 l-10 -15 h30 l-5 15 z" fill="#fde68a" stroke="#1b2559" stroke-width="2"/>
  </svg>`;
}
export const SPOT_DIFFS = [
  { x: 17.5, y: 20, r: 7, label: 'The sun moved' },
  { x: 73, y: 22, r: 7, label: 'Picture color' },
  { x: 49, y: 19, r: 6, label: 'Clock hands' },
  { x: 50, y: 51, r: 9, label: 'Screen color' },
  { x: 70, y: 59, r: 6, label: 'Mug color' },
  { x: 29, y: 59, r: 5, label: 'Missing book' },
  { x: 94, y: 48, r: 6, label: 'Missing leaf' },
];
function landscape() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">
  <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f97316"/><stop offset=".6" stop-color="#fbbf24"/><stop offset="1" stop-color="#fde68a"/></linearGradient>
  <linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3651ad"/><stop offset="1" stop-color="#1b2559"/></linearGradient></defs>
  <rect width="600" height="400" fill="url(#s)"/><circle cx="430" cy="140" r="55" fill="#fff7d6"/>
  <path d="M0 260 L110 120 L190 220 L290 90 L400 230 L480 150 L600 250 V400 H0z" fill="#8b5cf6"/>
  <path d="M260 125 L290 90 L320 128 L300 120 L290 135 L278 120z" fill="#fff"/>
  <path d="M0 290 L150 200 L260 270 L380 190 L600 300 V400 H0z" fill="#6d28d9"/>
  <rect y="300" width="600" height="100" fill="url(#w)"/>
  <path d="M60 330 h80 M200 350 h120 M380 325 h90 M470 365 h70" stroke="#93c5fd" stroke-width="4" stroke-linecap="round"/>
  <g fill="#14532d"><path d="M40 300 l20-60 20 60z"/><path d="M75 300 l15-45 15 45z"/><path d="M520 300 l22-70 22 70z"/><path d="M560 300 l15-45 15 45z"/></g>
  <path d="M80 70 q15-10 30 0 q15-10 30 0" stroke="#1b2559" stroke-width="3" fill="none"/><path d="M160 50 q10-7 20 0 q10-7 20 0" stroke="#1b2559" stroke-width="3" fill="none"/>
  <text x="300" y="385" font-family="Arial" font-weight="bold" font-size="26" fill="#fde68a" text-anchor="middle">FUN INTENDED</text>
  </svg>`;
}
export const ART = {
  spotA: svg(officeScene(false)),
  spotB: svg(officeScene(true)),
  puzzle: svg(landscape()),
  caption: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260"><rect width="400" height="260" fill="#e9e4f7"/><rect x="40" y="150" width="320" height="16" fill="#8b5a2b"/><rect x="140" y="80" width="120" height="70" rx="6" fill="#1b2559"/><rect x="148" y="88" width="104" height="54" fill="#9dd4f5"/><circle cx="200" cy="115" r="18" fill="#fbbf24"/><circle cx="194" cy="111" r="2.5" fill="#1b2559"/><circle cx="206" cy="111" r="2.5" fill="#1b2559"/><path d="M192 120 q8 7 16 0" stroke="#1b2559" stroke-width="2.5" fill="none"/><path d="M95 150 q-5-50 25-55 q10 25 -5 55z" fill="#d97706"/><circle cx="110" cy="90" r="16" fill="#d97706"/><circle cx="104" cy="86" r="2.5" fill="#1b2559"/><circle cx="116" cy="86" r="2.5" fill="#1b2559"/><path d="M98 78 l-6 -12 l10 6z M122 78 l6 -12 l-10 6z" fill="#b45309"/><path d="M106 96 q4 3 8 0" stroke="#1b2559" stroke-width="2" fill="none"/><rect x="104" y="100" width="12" height="14" fill="#1b2559"/><path d="M110 100 l-3 6 l3 8 l3 -8z" fill="#e5484d"/><text x="200" y="215" font-family="Arial" font-size="18" fill="#1b2559" text-anchor="middle">Monday, 9:00 AM</text></svg>`),
};

// ---------- the 17 game types ----------
// modes: which play modes the game supports. phases: games that run in stages (collect -> play, submit -> vote ...).
// tag: which achievement badge family a game counts toward.
export const GAME_TYPES = [
  {
    type: 'jeopardy', name: 'Jeopardy', category: 'Knowledge & Strategy', emoji: '🧠', color: '#3651ad', tag: 'trivia', modes: ['individual', 'team'],
    description: 'Pick a category and a point value, then answer before the clock runs out. Harder questions are worth more.',
    howTo: ['Join on your own or with your team.', 'Choose a category and point value from the board.', 'Type your answer before the timer ends.', 'Correct answers earn the points shown. Wrong answers may cost points if the admin turned that on.', 'Finish the board, then wager on Final Jeopardy if it is on.'],
    content: () => ({
      timeLimit: 30, penalty: false,
      categories: [
        { name: 'Our Company', clues: [['What does HR stand for?', 'Human Resources'], ['What is the name of our employee rewards platform?', 'Fun Intended|FunIntended'], ['What do you call the people who buy from us?', 'Customers|Clients'], ['What does PTO stand for?', 'Paid Time Off'], ['What does KPI stand for?', 'Key Performance Indicator']] },
        { name: 'Geography', clues: [['Which ocean is the largest?', 'Pacific'], ['What is the capital of Texas?', 'Austin'], ['Which river flows through Cairo?', 'Nile'], ['What is the smallest country in the world?', 'Vatican City|Vatican'], ['Which country has the most time zones?', 'France']] },
        { name: 'Science', clues: [['What planet is known as the Red Planet?', 'Mars'], ['What gas do plants absorb from the air?', 'Carbon Dioxide|CO2'], ['What is H2O commonly called?', 'Water'], ['How many bones are in the adult human body?', '206'], ['What is the hardest natural substance?', 'Diamond']] },
        { name: 'Movies & TV', clues: [['What color is Shrek?', 'Green'], ['Which wizard school does Harry Potter attend?', 'Hogwarts'], ['In Toy Story, what is the cowboy\'s name?', 'Woody'], ['Which movie features the line "I\'ll be back"?', 'The Terminator|Terminator'], ['What TV show is set at Dunder Mifflin?', 'The Office|Office']] },
        { name: 'Food', clues: [['What fruit is used to make guacamole?', 'Avocado'], ['What country did pizza originate in?', 'Italy'], ['What is the main ingredient in hummus?', 'Chickpeas|Chickpea|Garbanzo'], ['What spice gives curry its yellow color?', 'Turmeric'], ['What nut is used to make marzipan?', 'Almond|Almonds']] },
        { name: 'Workplace Tech', clues: [['What does "www" stand for?', 'World Wide Web'], ['What key combination usually copies text on Windows?', 'Ctrl C|Control C|Ctrl+C'], ['What is a common name for a fake email that tries to steal passwords?', 'Phishing|Phish'], ['What does PDF stand for?', 'Portable Document Format'], ['What does VPN stand for?', 'Virtual Private Network']] },
      ].map((c) => ({ name: c.name, clues: c.clues.map(([q, a], i) => ({ value: (i + 1) * 100, q, a, imageUrl: '' })) })),
      final: { enabled: true, category: 'Famous Firsts', q: 'In 1969, who was the first person to walk on the Moon?', a: 'Neil Armstrong|Armstrong' },
    }),
  },
  {
    type: 'showdown', name: 'Survey Showdown', category: 'Knowledge & Strategy', emoji: '📊', color: '#f97316', tag: 'trivia', modes: ['individual', 'team'], phases: ['collect', 'review', 'play'],
    description: 'Guess the most popular answers your coworkers gave. The more people who said it, the more it is worth.',
    howTo: ['First, answer the survey question anonymously.', 'When the survey closes, answers are grouped and ranked.', 'Then guess the most popular answers. Each answer is worth the number of people who gave it.', 'Three strikes and the round is over. Clear the board for a bonus.'],
    content: () => ({
      source: 'collect', maxAnswers: 3, minResponses: 3, show: 6, strikes: true, maxStrikes: 3, clearBonus: 50,
      questions: SHOWDOWN_LIBRARY.slice(0, 3).map((q) => ({ id: q.id, q: q.q, answers: q.answers.map(([text, count]) => ({ text, count, aliases: [] })) })),
    }),
  },
  {
    type: 'wwyd', name: 'What Would You Do?', category: 'Knowledge & Strategy', emoji: '🤔', color: '#0ea5e9', tag: 'trivia', modes: ['individual', 'team'],
    description: 'Real workplace situations. Pick what you would do, see what happens next, and learn why.',
    howTo: ['Read the situation.', 'Choose how you would respond.', 'See the outcome and why it was a good or poor choice.', 'Some situations have several steps. Your choices decide what happens next.'],
    content: () => ({
      count: 0,
      scenarios: [
        { id: 'refund', title: 'The Late Delivery', subject: 'Customer Service', imageUrl: '', start: 's1', steps: [
          { id: 's1', text: 'A customer is upset because a product arrived late and is demanding a refund. Company policy allows refunds only under certain circumstances. What would you do?', choices: [
            { text: 'Immediately issue a refund.', points: 25, outcome: 'The customer is happy, but you skipped the policy check.', explanation: 'Refunds outside the policy cost the company and are unfair to other customers. Check the policy first.', next: '' },
            { text: 'Explain the policy and offer an alternative solution.', points: 100, outcome: 'The customer calms down and asks what you can offer.', explanation: 'Acknowledging the problem and offering options keeps trust while following policy.', next: 's2' },
            { text: 'Transfer the customer to another department without explanation.', points: 0, outcome: 'The customer is now more frustrated and leaves a bad review.', explanation: 'Unexplained transfers make customers feel ignored.', next: '' },
            { text: 'End the conversation.', points: 0, outcome: 'The customer escalates to your manager.', explanation: 'Never end a conversation with an upset customer without a resolution path.', next: '' },
          ] },
          { id: 's2', text: 'The customer says, "Fine, what can you do for me?" What do you offer?', choices: [
            { text: 'Free expedited shipping on their next order and a sincere apology.', points: 100, outcome: 'The customer thanks you and places another order.', explanation: 'A concrete, policy-friendly gesture turns a bad experience into loyalty.', next: '' },
            { text: 'Nothing. The policy is the policy.', points: 20, outcome: 'The customer accepts it but says they will shop elsewhere.', explanation: 'Following policy is right, but offering nothing loses the relationship.', next: '' },
            { text: 'Promise a refund anyway to end the call.', points: 10, outcome: 'Finance rejects the refund and the customer calls back angrier.', explanation: 'Do not promise what you cannot deliver.', next: '' },
          ] },
        ] },
        { id: 'credit', title: 'Who Gets the Credit?', subject: 'Teamwork', imageUrl: '', start: 's1', steps: [
          { id: 's1', text: 'In a meeting, your manager praises you for an idea that a quieter coworker actually came up with. What would you do?', choices: [
            { text: 'Say thank you and move on.', points: 0, outcome: 'Your coworker notices and stops sharing ideas with you.', explanation: 'Taking credit, even passively, damages trust.', next: '' },
            { text: 'Say, "Thanks, but it was actually Jordan\'s idea. Jordan, want to share more?"', points: 100, outcome: 'Jordan explains the idea and the team builds on it.', explanation: 'Giving credit publicly builds trust and encourages quieter voices.', next: '' },
            { text: 'Tell your coworker privately later that you are sorry.', points: 40, outcome: 'Your coworker appreciates it, but the manager still has the wrong impression.', explanation: 'A private apology helps, but correcting the record publicly is better.', next: '' },
          ] },
        ] },
        { id: 'phish', title: 'The Urgent Email', subject: 'Security', imageUrl: '', start: 's1', steps: [
          { id: 's1', text: 'You get an email that looks like it is from the CEO asking you to buy gift cards urgently and send the codes. What would you do?', choices: [
            { text: 'Buy the gift cards. The CEO needs them.', points: 0, outcome: 'The money is gone. It was a scam.', explanation: 'Urgent requests for gift cards are a classic phishing scam.', next: '' },
            { text: 'Reply to the email to ask if it is real.', points: 20, outcome: 'The scammer replies, "Yes, hurry!"', explanation: 'Replying goes to the scammer. Verify through a different channel.', next: '' },
            { text: 'Report it to IT and verify with the CEO\'s office by phone.', points: 100, outcome: 'IT blocks the sender and warns everyone.', explanation: 'Report and verify through a known channel. Great job.', next: '' },
          ] },
        ] },
      ],
    }),
  },
  {
    type: 'price', name: 'The Price Is Right', category: 'Knowledge & Strategy', emoji: '🏷️', color: '#22a35a', tag: 'trivia', modes: ['individual', 'team'],
    description: 'Guess the retail price. Closest without going over wins the round.',
    howTo: ['Look at the product and description.', 'Enter your best guess for the retail price.', 'Closest guess without going over wins the round.', 'An exact guess earns a bonus.'],
    content: () => ({
      theme: 'Office & Tech', timeLimit: 30, roundPoints: 100, exactBonus: 50, reveal: 'immediate',
      rounds: [
        { id: 'r1', name: 'Wireless Noise-Canceling Headphones', description: 'Over-ear, 30-hour battery, popular brand.', imageUrl: '', emoji: '🎧', price: 349 },
        { id: 'r2', name: 'Ergonomic Office Chair', description: 'Mesh back, adjustable arms and lumbar support.', imageUrl: '', emoji: '🪑', price: 289 },
        { id: 'r3', name: 'Drip Coffee Maker (12 cup)', description: 'Programmable, glass carafe.', imageUrl: '', emoji: '☕', price: 59 },
        { id: 'r4', name: '15-inch Laptop', description: '16GB memory, 512GB storage.', imageUrl: '', emoji: '💻', price: 899 },
        { id: 'r5', name: 'Box of 12 Dry-Erase Markers', description: 'Assorted colors, chisel tip.', imageUrl: '', emoji: '🖍️', price: 14 },
      ],
    }),
  },
  {
    type: 'mystery', name: 'The Mystery Files', category: 'Knowledge & Strategy', emoji: '🕵️', color: '#1b2559', tag: 'puzzle', modes: ['individual', 'team'],
    description: 'Examine the evidence, unlock clues and name the culprit.',
    howTo: ['Read the case introduction.', 'Review the suspects and the evidence.', 'Unlock hidden clues by answering their questions.', 'When you are sure, accuse a suspect. You only get one accusation.'],
    content: () => ({
      difficulty: 'Medium', timeLimit: 20,
      title: 'The Case of the Missing Trophy',
      intro: 'The Employee of the Year trophy has disappeared from the executive conference room. It was there at 5:00 PM on Thursday and gone by 8:00 AM Friday. Four people had badge access to the room that evening.',
      imageUrl: '',
      suspects: [
        { id: 'a', name: 'Alex (Facilities)', description: 'Has keys to every room. Was finishing a lighting repair.', emoji: '🔧' },
        { id: 'b', name: 'Blake (Sales)', description: 'Was runner-up for Employee of the Year. Stayed late for a client call.', emoji: '📞' },
        { id: 'c', name: 'Casey (Marketing)', description: 'Was photographing the trophy for the newsletter.', emoji: '📷' },
        { id: 'd', name: 'Devon (IT)', description: 'Was updating the conference room display.', emoji: '💻' },
      ],
      clues: [
        { id: 'log', title: 'Badge access log', kind: 'Log', text: 'Alex 5:40 PM in / 6:10 PM out. Casey 6:15 PM in / 6:20 PM out. Devon 7:05 PM in / 7:50 PM out. Blake 6:30 PM in / 6:35 PM out.' },
        { id: 'w1', title: 'Statement from Casey', kind: 'Witness statement', text: '"I came back to take the photo, but the trophy shelf was empty. I assumed it had been moved for cleaning."' },
        { id: 'cam', title: 'Hallway camera still', kind: 'Evidence', text: 'At 6:11 PM, a person in a facilities uniform is seen carrying a covered box toward the loading dock.', unlock: { question: 'How many minutes did Casey spend in the room?', answer: '5|five' } },
        { id: 'w2', title: 'Statement from the night guard', kind: 'Witness statement', text: '"Alex told me the trophy had a loose base and he was taking it to the workshop to fix it. He asked me not to tell anyone because it was a surprise."', unlock: { question: 'Which room is next to the loading dock: Workshop, Mailroom or Lobby? (Hint: facilities works there)', answer: 'Workshop' }, after: 'cam' },
      ],
      questions: [
        { id: 'q1', q: 'Who was the last person in the room before Casey?', options: ['Alex', 'Blake', 'Devon'], answer: 0, points: 50 },
        { id: 'q2', q: 'Why could Casey not have taken it?', options: ['The shelf was already empty when Casey arrived', 'Casey has no badge', 'Casey was on vacation'], answer: 0, points: 50 },
      ],
      solution: { suspectId: 'a', explanation: 'Alex was the last person in the room before the shelf was found empty, was seen carrying a covered box at 6:11 PM, and the guard confirmed Alex took the trophy to the workshop. Mystery solved: it was being repaired as a surprise!' },
      scoring: { solve: 500, timeBonus: 250, wrongPenalty: 0 },
    }),
  },
  {
    type: 'escape', name: 'Escape Room', category: 'Puzzle & Skill', emoji: '🔐', color: '#7c3aed', tag: 'puzzle', modes: ['individual', 'team'],
    description: 'Search the room, solve the puzzles and escape before time runs out.',
    howTo: ['Click objects in the room to find puzzles.', 'Solving a puzzle reveals a clue you may need later.', 'Some puzzles stay locked until you solve others.', 'Stuck? Buy a hint with game points.', 'Solve everything before the timer hits zero to escape.'],
    content: () => escapeTheme('office'),
  },
  {
    type: 'spot', name: 'Spot the Difference', category: 'Puzzle & Skill', emoji: '🔍', color: '#db2777', tag: 'puzzle', modes: ['individual'],
    description: 'Two pictures, a few sneaky differences. Find them all before time runs out.',
    howTo: ['Compare the two pictures.', 'Click or tap where you see a difference.', 'Wrong clicks cost a few seconds.', 'Find them all for a speed bonus.'],
    content: () => ({ imageA: ART.spotA, imageB: ART.spotB, diffs: SPOT_DIFFS.map((d) => ({ ...d })), timeLimit: 120, penaltySeconds: 5, pointsPer: 100, speedBonus: 200, difficulty: 'Medium', theme: 'Office' }),
  },
  {
    type: 'puzzle', name: 'Puzzle Race', category: 'Puzzle & Skill', emoji: '🧩', color: '#f59e0b', tag: 'puzzle', modes: ['individual', 'team', 'company'],
    description: 'Drag the pieces into place. Race your coworkers, or build one giant company puzzle together.',
    howTo: ['Drag each piece to where it belongs.', 'Pieces lock in when they are in the right spot.', 'Finish fastest to win.', 'In a company puzzle, everyone places pieces on the same board.'],
    content: () => ({ imageUrl: ART.puzzle, rows: 3, cols: 4, timeLimit: 300, difficulty: 'Easy', completePoints: 300, speedBonus: 200 }),
  },
  {
    type: 'memory', name: 'Memory Master', category: 'Puzzle & Skill', emoji: '🃏', color: '#10b981', tag: 'puzzle', modes: ['individual'],
    description: 'Flip two cards at a time and match every pair in as few moves as possible.',
    howTo: ['Click a card to flip it, then flip a second one.', 'Matching pairs stay face up.', 'Match them all with the fewest moves and fastest time.'],
    content: () => ({ difficulty: 'Medium', timeLimit: 180, display: 'emoji', basePoints: 500, movePenalty: 10,
      cards: ['🏆', '🎉', '🚀', '💡', '⭐', '🎯', '🤝', '☕'].map((e) => ({ label: e, imageUrl: '' })) }),
  },
  {
    type: 'wordsearch', name: 'Word Detective', category: 'Puzzle & Skill', emoji: '🔤', color: '#3b82f6', tag: 'puzzle', modes: ['individual'],
    description: 'Find the hidden words in the letter grid: across, down or diagonal.',
    howTo: ['Find each word in the grid.', 'Click the first letter, then the last letter of the word.', 'Found words are crossed off.', 'Find them all quickly for a bonus.'],
    content: () => ({ size: 12, directions: 'medium', timeLimit: 300, pointsPer: 25, completeBonus: 150, difficulty: 'Medium',
      words: ['TEAMWORK', 'KUDOS', 'MENTOR', 'REWARD', 'TRAINING', 'CELEBRATE', 'GROWTH', 'SUCCESS', 'BONUS', 'SMILE'] }),
  },
  {
    type: 'scavenger', name: 'Scavenger Hunt', category: 'Creative & Social', emoji: '📸', color: '#e5484d', tag: 'creative', modes: ['individual', 'team'],
    description: 'Find things, do things, snap a photo as proof. Works in the office, at home or across locations.',
    howTo: ['Read each challenge and its clue.', 'Find the item or complete the activity.', 'Upload a photo (or a note) as proof.', 'An admin approves submissions. Most approved challenges wins.'],
    content: () => ({ review: true, completeBonus: 100,
      items: [
        ['Find something that represents our company', 'Logos, products, colors... get creative.', 50],
        ['Take a picture of something blue', 'Any shade counts.', 20],
        ['Find an item that is older than you are', 'Ask around if you need to.', 40],
        ['Take a picture with a coworker from another department', 'Remote? A video call screenshot counts.', 60],
        ['Find something that makes your workday better', 'Coffee? Plants? Your dog?', 30],
      ].map(([title, clue, points], i) => ({ id: `i${i + 1}`, title, clue, points, proof: 'photo', imageUrl: '' })) }),
  },
  {
    type: 'caption', name: 'Caption Contest', category: 'Creative & Social', emoji: '💬', color: '#8b5cf6', tag: 'creative', modes: ['individual'], phases: ['submit', 'vote', 'results'],
    description: 'Write the funniest caption for the picture, then vote for your favorites.',
    howTo: ['Look at the picture and write a caption.', 'When submissions close, captions are shown without names.', 'Vote for your favorite (not your own).', 'The caption with the most votes wins.'],
    content: () => ({ imageUrl: ART.caption, prompt: 'What is the dog thinking?', maxPerPerson: 1, moderate: false, anonymous: true, votesPerPerson: 1 }),
  },
  {
    type: 'whosthat', name: "Who's That?", category: 'Creative & Social', emoji: '🙋', color: '#0d9488', tag: 'social', modes: ['individual', 'team'], phases: ['collect', 'review', 'play'],
    description: 'Share a surprising fact about yourself, then guess which coworker each fact belongs to.',
    howTo: ['Submit one or more interesting facts about yourself (or opt out).', 'When submissions close, facts are shown without names.', 'Pick which coworker you think each fact belongs to.', 'Earn points for every correct guess.'],
    content: () => ({ maxFacts: 2, approval: true, perRound: 10, options: 4, pointsPer: 20, themes: ['Hobbies', 'Travel', 'Childhood', 'Unusual experiences'] }),
  },
  {
    type: 'thisorthat', name: 'This or That', category: 'Creative & Social', emoji: '⚖️', color: '#d97706', tag: 'social', modes: ['individual'],
    description: 'Quick picks between two options. See how your coworkers voted and predict the winner.',
    howTo: ['Pick one of the two options.', 'Optionally predict which side most people will pick.', 'See how everyone voted.', 'Comment if comments are on.'],
    content: () => ({ anonymous: true, comments: true, predict: true, pointsPerVote: 2, predictBonus: 3, showResults: 'after-vote', theme: 'Getting to know us',
      questions: [['Coffee', 'Tea', '☕', '🍵'], ['Beach vacation', 'Mountain vacation', '🏖️', '🏔️'], ['Work from home', 'Work in the office', '🏠', '🏢'], ['Early bird', 'Night owl', '🐦', '🦉'], ['Pizza', 'Tacos', '🍕', '🌮'], ['Summer', 'Winter', '☀️', '❄️']]
        .map(([a, b, ea, eb], i) => ({ id: `q${i + 1}`, q: '', a: { label: a, emoji: ea, imageUrl: '' }, b: { label: b, emoji: eb, imageUrl: '' } })) }),
  },
  {
    type: 'bingo', name: 'Team Bingo', category: 'Team & Collaboration', emoji: '🎱', color: '#16a34a', tag: 'team', modes: ['individual', 'team'],
    description: 'Complete real activities to mark your bingo card. First to finish the pattern wins.',
    howTo: ['Every player gets their own shuffled card.', 'Do the activity on a square, then mark it (some need proof).', 'Complete the winning pattern to call BINGO.', 'Extra lines and a full card earn bonus points.'],
    content: () => ({ size: 4, pattern: 'line', randomize: true, review: false, squarePoints: 10, linePoints: 50, blackoutPoints: 200,
      squares: ['Recognize a coworker', 'Attend a company event', 'Complete a training course', 'Meet someone from another department', 'Submit a workplace suggestion', 'Participate in a company game', 'Help a coworker with a project', 'Complete a daily challenge', 'Share a win in the feed', 'Take a walking meeting', 'Learn a coworker\'s hobby', 'Say thank you to someone in another team', 'Clean up your desktop', 'Try a new lunch spot', 'Ask a manager for feedback', 'Post a photo of your workspace']
        .map((text, i) => ({ id: `b${i + 1}`, text, emoji: '', proof: i % 4 === 0 ? 'text' : 'none' })) }),
  },
  {
    type: 'race', name: 'The Amazing Race', category: 'Team & Collaboration', emoji: '🏁', color: '#e11d48', tag: 'team', modes: ['team', 'individual'],
    description: 'Teams race through checkpoints of trivia, puzzles, photos and scenarios. First to the finish wins.',
    howTo: ['Your team starts at checkpoint 1.', 'Complete each challenge to unlock the next checkpoint.', 'Anyone on the team can solve a checkpoint for everyone.', 'First team across the finish line wins the top bonus.'],
    content: () => ({ theme: 'Around the Office', inOrder: true, timeLimit: 0, finishBonus: [300, 200, 100],
      checkpoints: [
        { id: 'c1', title: 'Company Trivia', kind: 'trivia', prompt: 'What does our rewards platform call its points shop?', options: ['Company Store', 'Gift Barn', 'Point Palace'], answer: '0', points: 100 },
        { id: 'c2', title: 'Word Puzzle', kind: 'scramble', prompt: 'Unscramble this word:', word: 'TEAMWORK', answer: 'TEAMWORK', points: 100 },
        { id: 'c3', title: 'Photo Stop', kind: 'photo', prompt: 'Submit a photo of something with our logo on it.', answer: '', points: 100 },
        { id: 'c4', title: 'Workplace Scenario', kind: 'scenario', prompt: 'A coworker looks overwhelmed before a deadline. What is the best first step?', options: ['Ignore it, everyone is busy', 'Ask if there is anything you can take off their plate', 'Tell their manager right away'], answer: '1', points: 100 },
        { id: 'c5', title: 'Final Team Challenge', kind: 'challenge', prompt: 'As a team, write a one-sentence team motto that includes the word "fun".', answer: '*fun*', points: 150 },
      ] }),
  },
  {
    type: 'story', name: 'Story Chain', category: 'Team & Collaboration', emoji: '📖', color: '#9333ea', tag: 'creative', modes: ['company'], phases: ['write', 'vote', 'results'],
    description: 'Build a story one sentence at a time with your coworkers, then vote for the best one.',
    howTo: ['Read the story so far.', 'Add one sentence when it is your turn.', 'Keep it friendly: every sentence is screened before it appears.', 'When the stories are finished, vote for your favorite.'],
    content: () => ({ prompt: 'It was an ordinary Monday morning until everyone arrived at the office and discovered that the CEO had been replaced by a golden retriever.',
      theme: 'Comedy', stories: 2, length: 12, perPerson: 3, wordLimit: 30, order: 'random', turnMinutes: 0, voting: true, voteCategory: 'Funniest story' }),
  },
];
export const TYPE_MAP = Object.fromEntries(GAME_TYPES.map((t) => [t.type, t]));
export const CATEGORIES = ['Knowledge & Strategy', 'Puzzle & Skill', 'Creative & Social', 'Team & Collaboration'];

// ---------- prebuilt Escape Room themes ----------
// Puzzle kinds: code (number/letters), word (text), choice (multiple choice), match (pair items), order (put in order).
const ESCAPE = {
  office: { theme: 'Escape the Office', intro: 'It is 6:00 PM on Friday and the office door has auto-locked. The facilities team left you a trail of puzzles. Solve them all to get out before the weekend starts without you!', bg: 'linear-gradient(160deg,#3651ad,#1b2559)',
    objects: [['desk', '🗄️', 'Filing cabinet', 12, 62], ['clock', '🕰️', 'Wall clock', 48, 18], ['plant', '🪴', 'Office plant', 85, 60], ['board', '📋', 'Whiteboard', 30, 25], ['door', '🚪', 'Exit door', 70, 30]],
    puzzles: [
      { id: 'desk', title: 'The Filing Cabinet', kind: 'order', prompt: 'The drawers are labeled with months. Open them in calendar order.', items: ['March', 'January', 'April', 'February'], answer: 'January|February|March|April', reward: 'Inside the last drawer: a sticky note that says "The clock knows the first digit."', hint: 'Jan, Feb, Mar, Apr.' },
      { id: 'clock', title: 'The Stopped Clock', kind: 'choice', prompt: 'The clock stopped at 3:00. A note says: "Add the hours on the clock face in the top half (12, 1, 2, 3, 9, 10, 11) and keep the last digit."', options: ['8', '6', '2', '4'], answer: '8', reward: 'First digit of the door code: 8.', hint: '12+1+2+3+9+10+11 = 48.', requires: ['desk'] },
      { id: 'board', title: 'The Whiteboard', kind: 'match', prompt: 'Match each department to what it does.', pairs: [['HR', 'Hiring and benefits'], ['IT', 'Computers and networks'], ['Finance', 'Budgets and payroll'], ['Marketing', 'Brand and campaigns']], reward: 'Someone wrote "Second digit = number of departments" in the corner.', hint: 'Count the departments on the board.' },
      { id: 'plant', title: 'The Office Plant', kind: 'word', prompt: 'A tag on the pot reads: "I have keys but open no locks. I have space but no room. You can enter, but you cannot go outside." What am I?', answer: 'keyboard|a keyboard', reward: 'Taped under the pot: "Last two digits = 2 and 5".', hint: 'You type on it.' },
      { id: 'door', title: 'The Exit Door', kind: 'code', prompt: 'Enter the 4-digit door code.', answer: '8425', reward: 'The door clicks open. You escaped!', hint: 'First digit from the clock, second from the whiteboard, last two from the plant.', requires: ['clock', 'board', 'plant'] },
    ] },
  files: { theme: 'The Missing Files', intro: 'The quarterly report has vanished from the shared drive minutes before the board meeting. Follow the digital trail to recover it.', bg: 'linear-gradient(160deg,#0f766e,#134e4a)',
    objects: [['inbox', '📧', 'Email inbox', 15, 30], ['trash', '🗑️', 'Recycle bin', 80, 65], ['server', '🖥️', 'Server rack', 50, 55], ['vault', '🔒', 'Secure folder', 75, 22]],
    puzzles: [
      { id: 'inbox', title: 'Suspicious Email', kind: 'choice', prompt: 'Which of these emails is most likely phishing?', options: ['Team lunch Friday', 'URGENT: verify your password here', 'Updated holiday calendar'], answer: 'URGENT: verify your password here', reward: 'The phishing email contained the word "ORBIT".', hint: 'Look for urgency and password requests.' },
      { id: 'trash', title: 'The Recycle Bin', kind: 'order', prompt: 'Restore the file versions from oldest to newest.', items: ['v3_final', 'v1_draft', 'v4_FINAL_final', 'v2_review'], answer: 'v1_draft|v2_review|v3_final|v4_FINAL_final', reward: 'v4 is password protected. Its hint: "the word from the phishing email, backwards".', hint: 'Follow the version numbers.' },
      { id: 'server', title: 'Server Rack', kind: 'match', prompt: 'Match each term to its meaning.', pairs: [['Backup', 'A saved copy'], ['Firewall', 'Blocks unwanted traffic'], ['Encryption', 'Scrambles data'], ['Cloud', 'Remote servers']], reward: 'The server log shows the file was moved to the Secure folder.', hint: 'Think about what each word protects.' },
      { id: 'vault', title: 'Secure Folder', kind: 'word', prompt: 'Enter the password for the secure folder.', answer: 'tibro', reward: 'The quarterly report is recovered. You escaped!', hint: 'ORBIT backwards.', requires: ['inbox', 'trash', 'server'] },
    ] },
  lab: { theme: 'The Locked Laboratory', intro: 'An experiment went sideways and the lab has sealed itself. Mix the right formula to unlock the doors.', bg: 'linear-gradient(160deg,#4d7c0f,#14532d)',
    objects: [['beakers', '⚗️', 'Beakers', 20, 55], ['periodic', '🧪', 'Periodic table', 55, 20], ['microscope', '🔬', 'Microscope', 80, 60], ['hatch', '🚪', 'Lab hatch', 50, 70]],
    puzzles: [
      { id: 'periodic', title: 'Periodic Table', kind: 'match', prompt: 'Match each element to its symbol.', pairs: [['Oxygen', 'O'], ['Gold', 'Au'], ['Iron', 'Fe'], ['Sodium', 'Na']], reward: 'A note: "The answer to the beakers is the chemical formula for water."', hint: 'Au comes from the Latin "aurum".' },
      { id: 'beakers', title: 'The Beakers', kind: 'word', prompt: 'Type the formula that the beakers must make.', answer: 'h2o', reward: 'The beakers turn blue. Digit unlocked: 7.', hint: 'Two hydrogens, one oxygen.', requires: ['periodic'] },
      { id: 'microscope', title: 'The Microscope', kind: 'choice', prompt: 'Under the lens: "How many legs does an insect have?"', options: ['4', '6', '8', '10'], answer: '6', reward: 'Digit unlocked: 6.', hint: 'Spiders are not insects.' },
      { id: 'hatch', title: 'Lab Hatch', kind: 'code', prompt: 'Enter the two-digit hatch code (beakers digit, then microscope digit).', answer: '76', reward: 'The hatch hisses open. You escaped!', hint: 'Beakers gave 7, microscope gave 6.', requires: ['beakers', 'microscope'] },
    ] },
  bank: { theme: 'The Bank Heist (Reverse!)', intro: 'You are the security team. Someone tried to crack the vault. Re-lock it by solving the thief\'s puzzles before the timer runs out.', bg: 'linear-gradient(160deg,#a16207,#713f12)',
    objects: [['safe', '🧰', 'Safe deposit box', 20, 60], ['camera', '📹', 'Security camera', 75, 20], ['ledger', '📒', 'Ledger', 50, 55], ['vault', '🏦', 'Main vault', 80, 65]],
    puzzles: [
      { id: 'ledger', title: 'The Ledger', kind: 'code', prompt: 'The ledger shows deposits of 120, 80 and 50. What is the total?', answer: '250', reward: 'Digits 2-5-0 are written in the margin.', hint: 'Add them up.' },
      { id: 'camera', title: 'Security Camera', kind: 'choice', prompt: 'The footage shows the thief wore gloves. Which clue is still useful?', options: ['Fingerprints', 'Shoe prints', 'Handwriting on gloves'], answer: 'Shoe prints', reward: 'The shoe print is a size 9.', hint: 'Gloves cover hands only.' },
      { id: 'safe', title: 'Safe Deposit Box', kind: 'order', prompt: 'Put the security steps in order.', items: ['Lock the vault', 'Count the cash', 'Close the safe boxes', 'Set the alarm'], answer: 'Count the cash|Close the safe boxes|Lock the vault|Set the alarm', reward: 'Final digit hint: the shoe size.', hint: 'You count before you close.' },
      { id: 'vault', title: 'Main Vault', kind: 'code', prompt: 'Enter the 4-digit re-lock code: the ledger total, then the shoe size.', answer: '2509', reward: 'Vault secured. You escaped!', hint: '250 then 9.', requires: ['ledger', 'camera', 'safe'] },
    ] },
  meeting: { theme: 'The Secret Meeting Room', intro: 'You were invited to a secret meeting, but the room is locked and the invite is in riddles.', bg: 'linear-gradient(160deg,#be185d,#831843)',
    objects: [['invite', '✉️', 'Invitation', 15, 30], ['projector', '📽️', 'Projector', 50, 20], ['chairs', '🪑', 'Chairs', 30, 65], ['door', '🚪', 'Meeting room door', 80, 55]],
    puzzles: [
      { id: 'invite', title: 'The Invitation', kind: 'word', prompt: 'The invite says: "What gets wetter the more it dries?"', answer: 'towel|a towel', reward: 'P.S. "Count the chairs."', hint: 'You use it after a shower.' },
      { id: 'chairs', title: 'The Chairs', kind: 'choice', prompt: 'There are 3 rows of chairs with 4 chairs each, minus 2 broken ones. How many usable chairs?', options: ['10', '12', '14', '8'], answer: '10', reward: 'First two digits: 10.', hint: '3 x 4 - 2.', requires: ['invite'] },
      { id: 'projector', title: 'The Projector', kind: 'match', prompt: 'Match the meeting term to its meaning.', pairs: [['Agenda', 'List of topics'], ['Minutes', 'Meeting notes'], ['Action item', 'A task to do'], ['Quorum', 'Minimum attendance']], reward: 'Slide 4 says: "Last two digits: 44".', hint: 'Minutes are not about time here.' },
      { id: 'door', title: 'The Door', kind: 'code', prompt: 'Enter the 4-digit code.', answer: '1044', reward: 'Welcome to the secret meeting. It was a surprise party for you! You escaped!', hint: 'Chairs then projector.', requires: ['chairs', 'projector'] },
    ] },
};
export const ESCAPE_THEMES = Object.entries(ESCAPE).map(([id, t]) => ({ id, name: t.theme }));
export function escapeTheme(id = 'office') {
  const t = ESCAPE[id] || ESCAPE.office;
  return {
    themeId: id, theme: t.theme, intro: t.intro, background: t.bg, imageUrl: '', timeLimit: 15, difficulty: 'Medium', hintCost: 50,
    basePoints: 1000, timeBonus: 500,
    objects: t.objects.map(([puzzleId, emoji, label, x, y]) => ({ id: puzzleId, puzzleId, emoji, label, x, y })),
    puzzles: t.puzzles.map((p) => ({ requires: [], options: [], items: [], pairs: [], imageUrl: '', ...p })),
  };
}

// ---------- Survey Showdown question library (answers = sample results from a national-style survey) ----------
export const SHOWDOWN_LIBRARY = [
  { id: 'L1', q: 'Name something people do on their lunch break.', answers: [['Eat', 38], ['Check their phone', 22], ['Go for a walk', 14], ['Nap', 9], ['Run errands', 8], ['Read', 5]] },
  { id: 'L2', q: 'Name something you always find in an office kitchen.', answers: [['Coffee maker', 35], ['Microwave', 25], ['Fridge', 18], ['Dirty dishes', 10], ['Snacks', 7], ['Water cooler', 5]] },
  { id: 'L3', q: 'Name a reason someone might be late to work.', answers: [['Traffic', 40], ['Overslept', 25], ['Kids', 12], ['Car trouble', 10], ['Weather', 8], ['Coffee line', 5]] },
  { id: 'L4', q: 'Name something people bring to a meeting.', answers: [['Laptop', 32], ['Coffee', 25], ['Notebook', 20], ['Phone', 12], ['Pen', 7], ['Snacks', 4]] },
  { id: 'L5', q: 'Name a popular team-building activity.', answers: [['Escape room', 28], ['Happy hour', 24], ['Potluck', 16], ['Bowling', 14], ['Trivia', 10], ['Volunteering', 8]] },
  { id: 'L6', q: 'Name something that makes a workday better.', answers: [['Coffee', 33], ['Good coworkers', 22], ['Free food', 18], ['Music', 12], ['Leaving early', 9], ['Sunshine', 6]] },
  { id: 'L7', q: 'Name a word people overuse in meetings.', answers: [['Synergy', 30], ['Circle back', 25], ['Bandwidth', 18], ['Leverage', 12], ['Touch base', 10], ['Pivot', 5]] },
  { id: 'L8', q: 'Name a place people go on vacation.', answers: [['Beach', 36], ['Mountains', 20], ['Disney', 16], ['Europe', 12], ['Las Vegas', 9], ['Cruise', 7]] },
  { id: 'L9', q: 'Name something people keep on their desk.', answers: [['Photos', 30], ['Plant', 22], ['Water bottle', 18], ['Snacks', 14], ['Sticky notes', 10], ['Mug', 6]] },
  { id: 'L10', q: 'Name a popular office snack.', answers: [['Chips', 30], ['Candy', 24], ['Granola bar', 18], ['Fruit', 14], ['Popcorn', 9], ['Nuts', 5]] },
  { id: 'L11', q: 'Name something you do on a Friday afternoon.', answers: [['Plan the weekend', 30], ['Leave early', 25], ['Clean my desk', 15], ['Answer emails', 14], ['Happy hour', 10], ['Watch the clock', 6]] },
  { id: 'L12', q: 'Name an app everyone has on their phone.', answers: [['Email', 28], ['Facebook', 22], ['Maps', 18], ['Weather', 14], ['Instagram', 10], ['Calendar', 8]] },
];

// ---------- achievement badges ----------
export const BADGES = [
  { id: 'fg-first', name: 'First Game Played', emoji: '🎮', description: 'Played your first Fun & Games game.' },
  { id: 'fg-ten', name: '10 Games Completed', emoji: '🔟', description: 'Completed 10 games.' },
  { id: 'fg-fivewins', name: '5 Games Won', emoji: '🥇', description: 'Finished first in 5 games.' },
  { id: 'fg-team', name: 'Team Player', emoji: '🤝', description: 'Completed 3 team games.' },
  { id: 'fg-champion', name: 'Competition Champion', emoji: '🏆', description: 'Won a team or department competition.' },
  { id: 'fg-puzzle', name: 'Puzzle Master', emoji: '🧩', description: 'Completed 5 puzzle games.' },
  { id: 'fg-trivia', name: 'Trivia Champion', emoji: '🧠', description: 'Won 3 trivia and knowledge games.' },
  { id: 'fg-creative', name: 'Creative Genius', emoji: '🎨', description: 'Won a creative game such as Caption Contest or Story Chain.' },
];

// Default point awards (each game can override). These are Fun Rewards points paid from the company bank.
export const DEFAULT_POINTS = { participate: 10, complete: 20, win: 100, second: 60, third: 30, team: 15 };
export const DEFAULT_SETTINGS = () => ({
  activeTypes: Object.fromEntries(GAME_TYPES.map((t) => [t.type, true])),
  points: { ...DEFAULT_POINTS, monthlyGames: 5, monthlyPoints: 50, milestones: [{ games: 10, points: 100 }, { games: 25, points: 250 }, { games: 50, points: 500 }] },
  badges: true,
  announceWins: true,
  moderation: { extraWords: [], requireApproval: false },
});

// ---------- moderation ----------
// Screens free text (Story Chain, captions, facts, comments, scavenger notes). It catches common profanity,
// slurs, sexual content, threats and harassment, including l33t spellings and stretched letters. Admins can add
// their own words in Fun & Games settings.
export const BLOCKED_WORDS = [
  'fuck', 'fucking', 'fucker', 'motherfucker', 'shit', 'shitty', 'bullshit', 'bitch', 'bastard', 'asshole', 'dick', 'dickhead', 'cock', 'pussy', 'cunt', 'twat', 'wanker', 'prick', 'slut', 'whore', 'douche', 'damn', 'goddamn', 'crap', 'piss', 'jackass', 'dumbass',
  'sex', 'sexy', 'porn', 'porno', 'nude', 'nudes', 'naked', 'boobs', 'tits', 'penis', 'vagina', 'orgasm', 'horny', 'blowjob', 'handjob', 'dildo', 'fetish', 'erotic', 'stripper', 'hooker', 'rape', 'rapist', 'molest',
  'nigger', 'nigga', 'faggot', 'fag', 'retard', 'retarded', 'spic', 'chink', 'kike', 'wetback', 'tranny', 'dyke', 'gook', 'raghead', 'towelhead', 'beaner', 'coon',
  'nazi', 'hitler', 'kkk', 'terrorist', 'suicide', 'heroin', 'cocaine', 'meth',
];
export const BLOCKED_PATTERNS = [
  /\b(i|we)('?ll| will| am going to|'m going to| gonna)\s+(kill|hurt|shoot|stab|beat|murder)\b/i,
  /\b(kill|shoot|stab|murder|hang)\s+(you|him|her|them|yourself|everyone)\b/i,
  /\bkys\b/i,
  /\b(go\s+die|drop\s+dead)\b/i,
  /\byou('re| are)\s+(so\s+)?(stupid|ugly|fat|worthless|useless|an idiot|a loser|pathetic)\b/i,
  /\b(bomb|gun|shooting)\s+(the|this)\s+(office|building|school)\b/i,
];
