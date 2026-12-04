// The Fun Train preloaded training library: 33 courses in 7 categories.
// Generated from Kevin's "Fun Train Training Library" spec. Edit here, or override per course from the admin panel.
// Safety & Compliance courses are general education, not a substitute for legally required training.
export const TRAIN_LIBRARY_VERSION = 1;

export const TRAIN_LIBRARY = [
 {
  "id": "c-comm",
  "name": "Professional Communication",
  "description": "Effective communication is essential to a successful workplace. This course teaches employees how to communicate clearly, professionally, and respectfully across different situations and communication channels. Employees will learn how to write effective emails, communicate through workplace messaging platforms, participate in meetings, and adjust their communication style based on their audience.",
  "emoji": "💬",
  "color": "#3651ad",
  "category": "Professionalism & Communication",
  "categoryFull": "Workplace Professionalism and Communication",
  "minutes": 45,
  "length": "30–45 minutes",
  "objectives": [
   "Understand the importance of clear and professional communication.",
   "Write effective workplace emails and messages.",
   "Choose appropriate communication channels.",
   "Communicate professionally in person, over the phone, and virtually.",
   "Avoid common communication mistakes and misunderstandings."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "The Fundamentals of Professional Communication",
    "slides": [
     {
      "id": "m1s1",
      "title": "The Fundamentals of Professional Communication",
      "bullets": [
       "Why communication matters in the workplace.",
       "Verbal versus written communication.",
       "Tone, clarity, and professionalism.",
       "Understanding your audience.",
       "Common communication mistakes."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Email and Written Communication",
    "slides": [
     {
      "id": "m2s1",
      "title": "Email and Written Communication",
      "bullets": [
       "Writing clear and effective subject lines.",
       "Structuring professional emails.",
       "Choosing appropriate greetings and closings.",
       "Avoiding confusing language and unnecessary messages.",
       "Proofreading before sending.",
       "Understanding when an email is not the best communication method."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Workplace Messaging and Digital Communication",
    "slides": [
     {
      "id": "m3s1",
      "title": "Workplace Messaging and Digital Communication",
      "bullets": [
       "Appropriate use of workplace messaging platforms.",
       "Understanding response-time expectations.",
       "Knowing when to use a message, email, phone call, or meeting.",
       "Professional conduct in group chats.",
       "Communicating effectively with remote coworkers."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Verbal Communication",
    "slides": [
     {
      "id": "m4s1",
      "title": "Verbal Communication",
      "bullets": [
       "Speaking clearly and confidently.",
       "Choosing appropriate language.",
       "Asking questions and confirming understanding.",
       "Communicating professionally during meetings and conversations.",
       "Avoiding interruptions and talking over others."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Putting It Into Practice",
    "slides": [
     {
      "id": "m5s1",
      "title": "Putting It Into Practice",
      "bullets": [
       "Reviewing examples of effective and ineffective workplace communication.",
       "Rewriting poorly written emails.",
       "Choosing the appropriate communication method for different situations."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Email Makeover",
    "prompt": "Rewrite an unprofessional or confusing email."
   },
   {
    "id": "x2",
    "title": "Choose Your Channel",
    "prompt": "Decide whether a situation calls for an email, message, phone call, or meeting."
   },
   {
    "id": "x3",
    "title": "Communication Challenge",
    "prompt": "Identify the best way to communicate in several workplace scenarios."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What is the most important goal of a professional workplace email?",
     "options": [
      "Use as many details as possible.",
      "Communicate the necessary information clearly and appropriately.",
      "Make the email sound formal regardless of the audience.",
      "Keep the email as short as possible, even if information is missing."
     ],
     "answer": 1,
     "explain": "The best answer is B: Communicate the necessary information clearly and appropriately."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "When is a phone call generally preferable to an email?",
     "options": [
      "When the subject is complex or requires immediate discussion.",
      "Whenever you disagree with a coworker.",
      "When you want to avoid creating a written record.",
      "When the information is not important."
     ],
     "answer": 0,
     "explain": "The best answer is A: When the subject is complex or requires immediate discussion."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "What should you do before sending an important workplace email?",
     "options": [
      "Send it immediately.",
      "Add as many recipients as possible.",
      "Review it for clarity, accuracy, tone, and errors.",
      "Use all capital letters for important information."
     ],
     "answer": 2,
     "explain": "The best answer is C: Review it for clarity, accuracy, tone, and errors."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-conflict-resolution",
  "name": "Conflict Resolution",
  "description": "Disagreements and misunderstandings are inevitable in the workplace. This course teaches employees how to address conflict constructively, manage difficult conversations, understand different perspectives, and work toward solutions. The goal is to reduce unnecessary tension and encourage a more respectful and collaborative work environment.",
  "emoji": "🤝",
  "color": "#3651ad",
  "category": "Professionalism & Communication",
  "categoryFull": "Workplace Professionalism and Communication",
  "minutes": 45,
  "length": "30–45 minutes",
  "objectives": [
   "Recognize common causes of workplace conflict.",
   "Understand how personal assumptions and communication styles contribute to disagreements.",
   "Address problems directly and professionally.",
   "Use techniques to de-escalate difficult situations.",
   "Work toward mutually acceptable solutions.",
   "Know when to involve a supervisor or human resources."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Workplace Conflict",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Workplace Conflict",
      "bullets": [
       "Common causes of workplace disagreements.",
       "Differences in personalities, priorities, and communication styles.",
       "Misunderstandings and assumptions.",
       "The difference between productive disagreement and destructive conflict.",
       "How unresolved conflict affects employees and organizations."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Managing Your Response",
    "slides": [
     {
      "id": "m2s1",
      "title": "Managing Your Response",
      "bullets": [
       "Recognizing emotional reactions.",
       "Avoiding impulsive responses.",
       "Separating facts from assumptions.",
       "Understanding the other person's perspective.",
       "Maintaining professionalism during disagreements."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Having Difficult Conversations",
    "slides": [
     {
      "id": "m3s1",
      "title": "Having Difficult Conversations",
      "bullets": [
       "Addressing problems early.",
       "Choosing the right time and setting.",
       "Using specific examples rather than personal accusations.",
       "Asking questions and listening.",
       "Focusing on behavior and outcomes rather than personalities."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Finding Solutions",
    "slides": [
     {
      "id": "m4s1",
      "title": "Finding Solutions",
      "bullets": [
       "Identifying the actual problem.",
       "Finding common ground.",
       "Considering possible solutions.",
       "Agreeing on next steps.",
       "Following up to make sure the issue has been addressed."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "When Conflict Requires Additional Help",
    "slides": [
     {
      "id": "m5s1",
      "title": "When Conflict Requires Additional Help",
      "bullets": [
       "Recognizing situations that cannot be resolved informally.",
       "When to involve management or HR.",
       "Reporting harassment, discrimination, threats, or other serious misconduct.",
       "Understanding why retaliation is unacceptable."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Conflict Scenario",
    "prompt": "Choose how to respond to a disagreement between coworkers."
   },
   {
    "id": "x2",
    "title": "Find Common Ground",
    "prompt": "Identify possible solutions to a workplace dispute."
   },
   {
    "id": "x3",
    "title": "Response Rewrite",
    "prompt": "Turn an emotionally charged response into a constructive one."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What is generally the best approach when addressing a workplace disagreement?",
     "options": [
      "Avoid the person indefinitely.",
      "Discuss the issue respectfully and focus on specific behaviors or concerns.",
      "Complain to other coworkers.",
      "Send an angry email explaining your position."
     ],
     "answer": 1,
     "explain": "The best answer is B: Discuss the issue respectfully and focus on specific behaviors or concerns."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "Why is it important to address conflict early?",
     "options": [
      "It guarantees everyone will agree.",
      "It prevents employees from having different opinions.",
      "It can prevent misunderstandings from becoming larger problems.",
      "It eliminates the need for management."
     ],
     "answer": 2,
     "explain": "The best answer is C: It can prevent misunderstandings from becoming larger problems."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "Which situation should generally be escalated to HR or an appropriate manager?",
     "options": [
      "A disagreement about lunch plans.",
      "A difference of opinion about a routine task.",
      "A coworker repeatedly making discriminatory comments.",
      "A disagreement about a meeting time."
     ],
     "answer": 2,
     "explain": "The best answer is C: A coworker repeatedly making discriminatory comments."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-active-listening",
  "name": "Active Listening",
  "description": "Listening is one of the most important workplace communication skills, yet it is frequently overlooked. This course teaches employees how to listen attentively, ask meaningful questions, recognize misunderstandings, and demonstrate that they understand what others are communicating.",
  "emoji": "👂",
  "color": "#3651ad",
  "category": "Professionalism & Communication",
  "categoryFull": "Workplace Professionalism and Communication",
  "minutes": 30,
  "length": "20–30 minutes",
  "objectives": [
   "Understand the difference between hearing and active listening.",
   "Recognize common barriers to effective listening.",
   "Ask questions that improve understanding.",
   "Demonstrate attention and engagement.",
   "Confirm information before responding or taking action."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "What Active Listening Means",
    "slides": [
     {
      "id": "m1s1",
      "title": "What Active Listening Means",
      "bullets": [
       "Hearing versus listening.",
       "Why listening improves teamwork and productivity.",
       "The importance of understanding before responding.",
       "How poor listening creates workplace problems."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Barriers to Effective Listening",
    "slides": [
     {
      "id": "m2s1",
      "title": "Barriers to Effective Listening",
      "bullets": [
       "Distractions and multitasking.",
       "Making assumptions.",
       "Preparing your response instead of listening.",
       "Interrupting and changing the subject.",
       "Allowing emotions to interfere with understanding."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Techniques for Better Listening",
    "slides": [
     {
      "id": "m3s1",
      "title": "Techniques for Better Listening",
      "bullets": [
       "Giving the speaker your attention.",
       "Asking clarifying questions.",
       "Paraphrasing important information.",
       "Recognizing verbal and nonverbal communication.",
       "Confirming instructions and expectations."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Applying Active Listening",
    "slides": [
     {
      "id": "m4s1",
      "title": "Applying Active Listening",
      "bullets": [
       "Listening during meetings.",
       "Understanding customer concerns.",
       "Receiving feedback.",
       "Supporting coworkers.",
       "Listening during difficult conversations."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "What Did They Say?",
    "prompt": "Review a conversation and identify the key information."
   },
   {
    "id": "x2",
    "title": "Ask Better Questions",
    "prompt": "Choose the best follow-up questions for different situations."
   },
   {
    "id": "x3",
    "title": "Listening Challenge",
    "prompt": "Identify what was misunderstood in a workplace conversation."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What is an example of active listening?",
     "options": [
      "Planning your response while someone is speaking.",
      "Interrupting to offer advice.",
      "Paraphrasing what someone said to confirm understanding.",
      "Looking at your phone while listening."
     ],
     "answer": 2,
     "explain": "The best answer is C: Paraphrasing what someone said to confirm understanding."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "Which behavior can interfere with effective listening?",
     "options": [
      "Asking clarifying questions.",
      "Making assumptions before hearing the full explanation.",
      "Maintaining attention.",
      "Summarizing important information."
     ],
     "answer": 1,
     "explain": "The best answer is B: Making assumptions before hearing the full explanation."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "What should you do if you are unsure about an instruction?",
     "options": [
      "Guess what the person meant.",
      "Wait until the deadline passes.",
      "Ask questions and confirm your understanding.",
      "Ask a coworker to make the decision for you."
     ],
     "answer": 2,
     "explain": "The best answer is C: Ask questions and confirm your understanding."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-giving-receiving-feedback",
  "name": "Giving and Receiving Feedback",
  "description": "Constructive feedback helps employees improve performance, strengthen relationships, and develop professionally. This course teaches employees and managers how to provide useful feedback, receive criticism without becoming defensive, and turn feedback into meaningful improvement.",
  "emoji": "🔁",
  "color": "#3651ad",
  "category": "Professionalism & Communication",
  "categoryFull": "Workplace Professionalism and Communication",
  "minutes": 40,
  "length": "30–40 minutes",
  "objectives": [
   "Understand the purpose of constructive feedback.",
   "Provide specific and actionable feedback.",
   "Separate feedback about behavior from personal criticism.",
   "Receive feedback professionally.",
   "Develop an improvement plan based on feedback."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Feedback",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Feedback",
      "bullets": [
       "Why feedback is important.",
       "Positive, constructive, and corrective feedback.",
       "The difference between feedback and personal criticism.",
       "How feedback supports professional development."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Giving Effective Feedback",
    "slides": [
     {
      "id": "m2s1",
      "title": "Giving Effective Feedback",
      "bullets": [
       "Be specific and focus on observable behavior.",
       "Address issues promptly and respectfully.",
       "Explain the impact of the behavior.",
       "Offer practical recommendations.",
       "Balance recognition with opportunities for improvement."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Receiving Feedback",
    "slides": [
     {
      "id": "m3s1",
      "title": "Receiving Feedback",
      "bullets": [
       "Listening without immediately becoming defensive.",
       "Asking questions for clarification.",
       "Recognizing opportunities for improvement.",
       "Separating personal feelings from professional development.",
       "Thanking someone for constructive input."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Turning Feedback Into Action",
    "slides": [
     {
      "id": "m4s1",
      "title": "Turning Feedback Into Action",
      "bullets": [
       "Identifying areas for improvement.",
       "Establishing measurable goals.",
       "Creating an action plan.",
       "Tracking progress.",
       "Following up."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Feedback Makeover",
    "prompt": "Rewrite vague or overly critical feedback."
   },
   {
    "id": "x2",
    "title": "Your Response",
    "prompt": "Choose how to respond to several examples of constructive criticism."
   },
   {
    "id": "x3",
    "title": "Improvement Plan",
    "prompt": "Create a simple plan based on a fictional performance review."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "Which is the best example of constructive feedback?",
     "options": [
      "You are terrible at communicating.",
      "You need to do better.",
      "Your reports have been missing important details. Let's review the process for checking them before submission.",
      "Everyone is frustrated with you."
     ],
     "answer": 2,
     "explain": "The best answer is C: Your reports have been missing important details. Let's review the process for checking them before submission."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What should you do when receiving constructive feedback?",
     "options": [
      "Immediately argue your position.",
      "Listen, ask questions, and consider how to apply the feedback.",
      "Ignore it if you disagree.",
      "Take it as a personal attack."
     ],
     "answer": 1,
     "explain": "The best answer is B: Listen, ask questions, and consider how to apply the feedback."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "What makes feedback actionable?",
     "options": [
      "It includes specific observations and practical next steps.",
      "It is delivered loudly.",
      "It avoids discussing problems.",
      "It focuses on personality traits."
     ],
     "answer": 0,
     "explain": "The best answer is A: It includes specific observations and practical next steps."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-workplace-etiquette",
  "name": "Workplace Etiquette",
  "description": "Professional etiquette establishes expectations for respectful and considerate behavior in the workplace. This course covers everyday interactions, meetings, shared spaces, workplace technology, and professional conduct. It helps employees understand how their actions affect coworkers and the overall work environment.",
  "emoji": "🎩",
  "color": "#3651ad",
  "category": "Professionalism & Communication",
  "categoryFull": "Workplace Professionalism and Communication",
  "minutes": 30,
  "length": "20–30 minutes",
  "objectives": [
   "Understand basic standards of professional behavior.",
   "Demonstrate respect for coworkers and customers.",
   "Follow appropriate meeting and communication etiquette.",
   "Maintain shared workspaces responsibly.",
   "Understand expectations for in-person, remote, and hybrid work."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Everyday Professionalism",
    "slides": [
     {
      "id": "m1s1",
      "title": "Everyday Professionalism",
      "bullets": [
       "Respectful interactions.",
       "Courtesy and consideration.",
       "Personal responsibility.",
       "Appropriate workplace conversations.",
       "Respecting individual differences."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Meeting Etiquette",
    "slides": [
     {
      "id": "m2s1",
      "title": "Meeting Etiquette",
      "bullets": [
       "Arriving prepared and on time.",
       "Participating constructively.",
       "Avoiding interruptions.",
       "Managing devices and distractions.",
       "Respecting meeting schedules."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Shared Spaces",
    "slides": [
     {
      "id": "m3s1",
      "title": "Shared Spaces",
      "bullets": [
       "Keeping common areas clean.",
       "Respecting personal belongings.",
       "Noise and phone etiquette.",
       "Shared equipment and resources.",
       "Kitchen and breakroom expectations."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Digital Etiquette",
    "slides": [
     {
      "id": "m4s1",
      "title": "Digital Etiquette",
      "bullets": [
       "Professional messaging.",
       "Video meeting etiquette.",
       "Appropriate use of workplace technology.",
       "Respecting communication boundaries.",
       "Understanding after-hours expectations."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Etiquette or Not?",
    "prompt": "Identify appropriate and inappropriate workplace behaviors."
   },
   {
    "id": "x2",
    "title": "Meeting Makeover",
    "prompt": "Find the problems in a fictional meeting."
   },
   {
    "id": "x3",
    "title": "Workplace Scenarios",
    "prompt": "Choose the most considerate response to common situations."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What should you do when attending a scheduled meeting?",
     "options": [
      "Arrive prepared and on time.",
      "Take unrelated phone calls.",
      "Interrupt whenever you have an idea.",
      "Wait until someone asks you to participate."
     ],
     "answer": 0,
     "explain": "The best answer is A: Arrive prepared and on time."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What is an appropriate way to handle a shared workspace?",
     "options": [
      "Leave your belongings wherever convenient.",
      "Keep the area clean and respect others using it.",
      "Use shared supplies without replacing them.",
      "Play audio without considering others."
     ],
     "answer": 1,
     "explain": "The best answer is B: Keep the area clean and respect others using it."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "Which is an example of professional digital etiquette?",
     "options": [
      "Sending messages in all capital letters.",
      "Including everyone in every message.",
      "Using clear language and an appropriate tone.",
      "Expecting immediate responses to every message."
     ],
     "answer": 2,
     "explain": "The best answer is C: Using clear language and an appropriate tone."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-time",
  "name": "Time Management and Prioritization",
  "description": "Employees often have competing priorities, deadlines, meetings, and unexpected responsibilities. This course teaches practical techniques for managing time, organizing workloads, prioritizing important tasks, and completing work efficiently.",
  "emoji": "⏳",
  "color": "#8b5cf6",
  "category": "Personal Development",
  "categoryFull": "Personal Development and Productivity",
  "minutes": 40,
  "length": "30–40 minutes",
  "objectives": [
   "Identify time-management challenges.",
   "Prioritize tasks based on importance and urgency.",
   "Plan daily and weekly workloads.",
   "Reduce procrastination.",
   "Manage interruptions and competing deadlines."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding How You Use Your Time",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding How You Use Your Time",
      "bullets": [
       "Identifying common time wasters.",
       "Recognizing productivity patterns.",
       "Understanding the difference between busy and productive.",
       "Evaluating current work habits."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Prioritizing Responsibilities",
    "slides": [
     {
      "id": "m2s1",
      "title": "Prioritizing Responsibilities",
      "bullets": [
       "Important versus urgent tasks.",
       "The Eisenhower Matrix.",
       "Identifying high-impact activities.",
       "Managing competing deadlines.",
       "Knowing when to ask for clarification."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Planning Your Workday",
    "slides": [
     {
      "id": "m3s1",
      "title": "Planning Your Workday",
      "bullets": [
       "Daily and weekly planning.",
       "Breaking large projects into smaller tasks.",
       "Scheduling focused work periods.",
       "Building realistic timelines.",
       "Allowing time for unexpected responsibilities."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Overcoming Procrastination",
    "slides": [
     {
      "id": "m4s1",
      "title": "Overcoming Procrastination",
      "bullets": [
       "Why people procrastinate.",
       "Breaking tasks into manageable steps.",
       "Setting deadlines and milestones.",
       "Managing distractions.",
       "Building consistency."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Priority Challenge",
    "prompt": "Organize a list of tasks according to urgency and importance."
   },
   {
    "id": "x2",
    "title": "Calendar Makeover",
    "prompt": "Create a more productive schedule from a fictional workday."
   },
   {
    "id": "x3",
    "title": "Deadline Dilemma",
    "prompt": "Decide how to handle several competing assignments."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What should generally receive the highest priority?",
     "options": [
      "Every task marked urgent.",
      "Important work with an approaching deadline.",
      "The easiest task.",
      "Tasks that coworkers find interesting."
     ],
     "answer": 1,
     "explain": "The best answer is B: Important work with an approaching deadline."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What is the purpose of breaking a large project into smaller tasks?",
     "options": [
      "To make the project appear more complicated.",
      "To avoid setting deadlines.",
      "To make progress easier to plan and track.",
      "To eliminate the need for communication."
     ],
     "answer": 2,
     "explain": "The best answer is C: To make progress easier to plan and track."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "What is the Eisenhower Matrix used for?",
     "options": [
      "Organizing tasks by importance and urgency.",
      "Tracking employee attendance.",
      "Calculating project expenses.",
      "Measuring customer satisfaction."
     ],
     "answer": 0,
     "explain": "The best answer is A: Organizing tasks by importance and urgency."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-productivity-focus",
  "name": "Productivity and Focus",
  "description": "Being productive is about working effectively and directing attention toward meaningful tasks. This course teaches employees how to improve concentration, reduce distractions, establish productive routines, and maintain consistent performance throughout the workday.",
  "emoji": "🎯",
  "color": "#8b5cf6",
  "category": "Personal Development",
  "categoryFull": "Personal Development and Productivity",
  "minutes": 35,
  "length": "25–35 minutes",
  "objectives": [
   "Identify common distractions.",
   "Understand personal productivity habits.",
   "Use techniques to improve focus.",
   "Establish effective work routines.",
   "Balance focused work with breaks and recovery."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Productivity",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Productivity",
      "bullets": [
       "Activity versus accomplishment.",
       "Identifying personal productivity patterns.",
       "Understanding energy and attention.",
       "Recognizing ineffective work habits."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Managing Distractions",
    "slides": [
     {
      "id": "m2s1",
      "title": "Managing Distractions",
      "bullets": [
       "Digital notifications.",
       "Unnecessary interruptions.",
       "Multitasking and task switching.",
       "Managing workplace noise.",
       "Establishing boundaries."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Focus Techniques",
    "slides": [
     {
      "id": "m3s1",
      "title": "Focus Techniques",
      "bullets": [
       "Time blocking.",
       "The Pomodoro technique.",
       "Single-tasking.",
       "Setting specific work objectives.",
       "Creating an environment that supports concentration."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Maintaining Sustainable Productivity",
    "slides": [
     {
      "id": "m4s1",
      "title": "Maintaining Sustainable Productivity",
      "bullets": [
       "Taking effective breaks.",
       "Managing energy throughout the day.",
       "Establishing consistent routines.",
       "Avoiding unnecessary overwork.",
       "Knowing when to ask for help."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Distraction Detective",
    "prompt": "Identify productivity problems in a fictional workday."
   },
   {
    "id": "x2",
    "title": "Focus Plan",
    "prompt": "Build a personal strategy for completing an important assignment."
   },
   {
    "id": "x3",
    "title": "Multitasking Myth",
    "prompt": "Compare the consequences of multitasking and focused work."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What is a common disadvantage of multitasking?",
     "options": [
      "It always improves accuracy.",
      "It can increase task-switching time and mistakes.",
      "It eliminates distractions.",
      "It makes every task faster."
     ],
     "answer": 1,
     "explain": "The best answer is B: It can increase task-switching time and mistakes."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What is time blocking?",
     "options": [
      "Scheduling specific periods for particular activities.",
      "Avoiding all meetings.",
      "Completing tasks without a plan.",
      "Working continuously without breaks."
     ],
     "answer": 0,
     "explain": "The best answer is A: Scheduling specific periods for particular activities."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "Why are breaks useful?",
     "options": [
      "They eliminate the need to plan.",
      "They allow employees to avoid difficult tasks.",
      "They can help restore attention and manage fatigue.",
      "They guarantee higher productivity."
     ],
     "answer": 2,
     "explain": "The best answer is C: They can help restore attention and manage fatigue."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-critical-thinking-problem-solving",
  "name": "Critical Thinking and Problem Solving",
  "description": "Strong problem-solving skills help employees make better decisions, recognize opportunities, and respond effectively to challenges. This course teaches employees how to evaluate information, identify underlying problems, consider alternatives, and make thoughtful decisions rather than relying on assumptions.",
  "emoji": "🧩",
  "color": "#8b5cf6",
  "category": "Personal Development",
  "categoryFull": "Personal Development and Productivity",
  "minutes": 45,
  "length": "35–45 minutes",
  "objectives": [
   "Distinguish facts from opinions and assumptions.",
   "Identify root causes of problems.",
   "Evaluate possible solutions.",
   "Recognize common thinking errors and biases.",
   "Make decisions using available evidence."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "The Fundamentals of Critical Thinking",
    "slides": [
     {
      "id": "m1s1",
      "title": "The Fundamentals of Critical Thinking",
      "bullets": [
       "What critical thinking means.",
       "Why assumptions can lead to poor decisions.",
       "Facts, opinions, and interpretations.",
       "Asking questions before accepting information."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Identifying the Real Problem",
    "slides": [
     {
      "id": "m2s1",
      "title": "Identifying the Real Problem",
      "bullets": [
       "Defining the problem.",
       "Gathering relevant information.",
       "Identifying symptoms versus root causes.",
       "The Five Whys technique.",
       "Understanding contributing factors."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Evaluating Solutions",
    "slides": [
     {
      "id": "m3s1",
      "title": "Evaluating Solutions",
      "bullets": [
       "Brainstorming alternatives.",
       "Evaluating risks and benefits.",
       "Considering short-term and long-term effects.",
       "Recognizing unintended consequences.",
       "Using evidence to compare options."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Making Better Decisions",
    "slides": [
     {
      "id": "m4s1",
      "title": "Making Better Decisions",
      "bullets": [
       "Decision-making frameworks.",
       "Recognizing cognitive biases.",
       "Knowing when additional information is needed.",
       "Taking responsibility for decisions.",
       "Evaluating outcomes and learning from mistakes."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Find the Root Cause",
    "prompt": "Investigate why a fictional workplace problem keeps happening."
   },
   {
    "id": "x2",
    "title": "Fact or Assumption",
    "prompt": "Identify unsupported conclusions in a scenario."
   },
   {
    "id": "x3",
    "title": "Decision Challenge",
    "prompt": "Compare several possible solutions and select the best one."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What is the purpose of the Five Whys technique?",
     "options": [
      "To identify the underlying cause of a problem.",
      "To assign blame.",
      "To generate five possible employees responsible.",
      "To avoid making decisions."
     ],
     "answer": 0,
     "explain": "The best answer is A: To identify the underlying cause of a problem."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What is an assumption?",
     "options": [
      "Information supported by verified evidence.",
      "A conclusion accepted without sufficient evidence.",
      "A documented procedure.",
      "A measurable result."
     ],
     "answer": 1,
     "explain": "The best answer is B: A conclusion accepted without sufficient evidence."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "What should you do when evaluating potential solutions?",
     "options": [
      "Choose the first idea.",
      "Consider evidence, risks, benefits, and possible outcomes.",
      "Ignore potential consequences.",
      "Choose the most popular option automatically."
     ],
     "answer": 1,
     "explain": "The best answer is B: Consider evidence, risks, benefits, and possible outcomes."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-adaptability-managing-change",
  "name": "Adaptability and Managing Change",
  "description": "Change is a regular part of modern workplaces. New technology, processes, leadership, organizational structures, and customer expectations require employees to adjust. This course helps employees understand how to respond constructively to change, manage uncertainty, and remain productive during transitions.",
  "emoji": "🔄",
  "color": "#8b5cf6",
  "category": "Personal Development",
  "categoryFull": "Personal Development and Productivity",
  "minutes": 35,
  "length": "25–35 minutes",
  "objectives": [
   "Understand why organizations change.",
   "Recognize common reactions to change.",
   "Develop strategies for managing uncertainty.",
   "Maintain flexibility when priorities shift.",
   "Communicate concerns constructively."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Workplace Change",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Workplace Change",
      "bullets": [
       "Common reasons organizations change.",
       "Technology and process improvements.",
       "Organizational growth and restructuring.",
       "Internal and external influences.",
       "Why change can be challenging."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Responding to Change",
    "slides": [
     {
      "id": "m2s1",
      "title": "Responding to Change",
      "bullets": [
       "Common emotional responses.",
       "Understanding resistance.",
       "Separating concerns from assumptions.",
       "Identifying what you can control.",
       "Maintaining a constructive mindset."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Developing Adaptability",
    "slides": [
     {
      "id": "m3s1",
      "title": "Developing Adaptability",
      "bullets": [
       "Learning new skills.",
       "Adjusting to changing priorities.",
       "Experimenting with new approaches.",
       "Seeking clarification and support.",
       "Remaining open to feedback."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Supporting Workplace Transitions",
    "slides": [
     {
      "id": "m4s1",
      "title": "Supporting Workplace Transitions",
      "bullets": [
       "Communicating concerns appropriately.",
       "Helping coworkers adjust.",
       "Sharing knowledge.",
       "Providing useful feedback about new processes.",
       "Recognizing progress."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Change Challenge",
    "prompt": "Respond to a fictional workplace restructuring."
   },
   {
    "id": "x2",
    "title": "What Can You Control?",
    "prompt": "Separate controllable and uncontrollable factors in a changing situation."
   },
   {
    "id": "x3",
    "title": "New Process Scenario",
    "prompt": "Choose how to respond when a familiar procedure changes."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What is a constructive response to a new workplace process?",
     "options": [
      "Refuse to use it.",
      "Learn how it works and ask questions when necessary.",
      "Continue using the old process without approval.",
      "Assume it will fail."
     ],
     "answer": 1,
     "explain": "The best answer is B: Learn how it works and ask questions when necessary."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What is one way to manage uncertainty?",
     "options": [
      "Rely on rumors.",
      "Avoid communication.",
      "Seek accurate information and clarify expectations.",
      "Assume the worst."
     ],
     "answer": 2,
     "explain": "The best answer is C: Seek accurate information and clarify expectations."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "What does adaptability involve?",
     "options": [
      "Adjusting effectively when circumstances change.",
      "Agreeing with every decision.",
      "Avoiding new responsibilities.",
      "Never questioning existing procedures."
     ],
     "answer": 0,
     "explain": "The best answer is A: Adjusting effectively when circumstances change."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-goal-setting-accountability",
  "name": "Goal Setting and Accountability",
  "description": "Employees perform more effectively when they understand expectations, have clear objectives, and take responsibility for results. This course introduces practical goal-setting methods, accountability habits, progress tracking, and techniques for following through on commitments.",
  "emoji": "🏁",
  "color": "#8b5cf6",
  "category": "Personal Development",
  "categoryFull": "Personal Development and Productivity",
  "minutes": 35,
  "length": "25–35 minutes",
  "objectives": [
   "Create clear and measurable goals.",
   "Understand the SMART goal framework.",
   "Break long-term goals into manageable milestones.",
   "Monitor progress and adjust plans.",
   "Take responsibility for commitments and results."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Effective Goals",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Effective Goals",
      "bullets": [
       "Why goals matter.",
       "Personal versus professional goals.",
       "Connecting individual goals to organizational objectives.",
       "Setting realistic expectations."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "The SMART Goal Framework",
    "slides": [
     {
      "id": "m2s1",
      "title": "The SMART Goal Framework",
      "bullets": [
       "Specific.",
       "Measurable.",
       "Achievable.",
       "Relevant.",
       "Time-bound.",
       "Examples of effective and ineffective goals."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Creating an Action Plan",
    "slides": [
     {
      "id": "m3s1",
      "title": "Creating an Action Plan",
      "bullets": [
       "Breaking goals into milestones.",
       "Identifying necessary resources.",
       "Establishing deadlines.",
       "Anticipating obstacles.",
       "Defining measures of success."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Accountability and Follow-Through",
    "slides": [
     {
      "id": "m4s1",
      "title": "Accountability and Follow-Through",
      "bullets": [
       "Taking ownership of responsibilities.",
       "Communicating progress.",
       "Meeting commitments.",
       "Addressing missed deadlines.",
       "Learning from setbacks."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "SMART Goal Makeover",
    "prompt": "Turn vague objectives into measurable goals."
   },
   {
    "id": "x2",
    "title": "Milestone Builder",
    "prompt": "Break a larger objective into smaller steps."
   },
   {
    "id": "x3",
    "title": "Accountability Scenario",
    "prompt": "Decide how to handle a missed commitment."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What does the M in SMART goals represent?",
     "options": [
      "Meaningful.",
      "Measurable.",
      "Motivational.",
      "Manageable."
     ],
     "answer": 1,
     "explain": "The best answer is B: Measurable."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "Which is the best example of a measurable goal?",
     "options": [
      "Improve communication.",
      "Work harder.",
      "Complete all assigned reports by Friday for the next four weeks.",
      "Become more organized someday."
     ],
     "answer": 2,
     "explain": "The best answer is C: Complete all assigned reports by Friday for the next four weeks."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "What is accountability?",
     "options": [
      "Taking responsibility for commitments and results.",
      "Assigning every problem to someone else.",
      "Avoiding difficult conversations.",
      "Focusing only on successful outcomes."
     ],
     "answer": 0,
     "explain": "The best answer is A: Taking responsibility for commitments and results."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-lead",
  "name": "Leadership Fundamentals",
  "description": "Effective leadership requires more than assigning tasks and overseeing performance. This course introduces the fundamental skills of successful leadership, including building trust, communicating expectations, motivating employees, making decisions, and creating an environment where people can succeed.",
  "emoji": "♟️",
  "color": "#f97316",
  "category": "Leadership & Management",
  "categoryFull": "Leadership and Management",
  "minutes": 50,
  "length": "40–50 minutes",
  "objectives": [
   "Understand the responsibilities of a leader.",
   "Build trust and credibility.",
   "Communicate expectations clearly.",
   "Motivate and support employees.",
   "Lead by example.",
   "Recognize the impact of leadership behavior on workplace culture."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Leadership",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Leadership",
      "bullets": [
       "What effective leadership looks like.",
       "Leadership versus management.",
       "Different leadership styles.",
       "Leading by example.",
       "The importance of consistency and integrity."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Building Trust",
    "slides": [
     {
      "id": "m2s1",
      "title": "Building Trust",
      "bullets": [
       "Honesty and transparency.",
       "Following through on commitments.",
       "Treating employees fairly.",
       "Creating psychological safety.",
       "Admitting mistakes."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Communicating as a Leader",
    "slides": [
     {
      "id": "m3s1",
      "title": "Communicating as a Leader",
      "bullets": [
       "Setting clear expectations.",
       "Explaining decisions.",
       "Listening to employee concerns.",
       "Providing direction and support.",
       "Communicating during difficult situations."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Motivating and Developing Employees",
    "slides": [
     {
      "id": "m4s1",
      "title": "Motivating and Developing Employees",
      "bullets": [
       "Understanding individual motivators.",
       "Recognizing achievements.",
       "Encouraging professional growth.",
       "Providing opportunities for development.",
       "Supporting employee engagement."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Leading Through Challenges",
    "slides": [
     {
      "id": "m5s1",
      "title": "Leading Through Challenges",
      "bullets": [
       "Making difficult decisions.",
       "Addressing performance problems.",
       "Managing disagreements.",
       "Remaining composed under pressure.",
       "Learning from mistakes."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Leadership Scenario",
    "prompt": "Choose how to respond to a challenging employee situation."
   },
   {
    "id": "x2",
    "title": "Trust Builder",
    "prompt": "Identify behaviors that strengthen or damage employee trust."
   },
   {
    "id": "x3",
    "title": "Leadership Self-Assessment",
    "prompt": "Evaluate personal leadership strengths and development opportunities."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "Which behavior is most likely to build trust?",
     "options": [
      "Making promises that cannot be guaranteed.",
      "Consistently following through on commitments.",
      "Avoiding difficult conversations.",
      "Applying different standards to different employees."
     ],
     "answer": 1,
     "explain": "The best answer is B: Consistently following through on commitments."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What is an important responsibility of a leader?",
     "options": [
      "Making every decision without input.",
      "Avoiding employee feedback.",
      "Providing clear direction and supporting employee success.",
      "Focusing exclusively on mistakes."
     ],
     "answer": 2,
     "explain": "The best answer is C: Providing clear direction and supporting employee success."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "What does leading by example mean?",
     "options": [
      "Demonstrating the behavior and standards expected of others.",
      "Assigning all difficult work to employees.",
      "Avoiding responsibility.",
      "Expecting employees to follow rules that leaders ignore."
     ],
     "answer": 0,
     "explain": "The best answer is A: Demonstrating the behavior and standards expected of others."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-effective-performance-management",
  "name": "Effective Performance Management",
  "description": "Performance management is an ongoing process of setting expectations, monitoring progress, providing feedback, and helping employees improve. This course teaches managers how to establish clear performance standards, conduct productive reviews, recognize achievement, and address performance concerns fairly and consistently.",
  "emoji": "📈",
  "color": "#f97316",
  "category": "Leadership & Management",
  "categoryFull": "Leadership and Management",
  "minutes": 45,
  "length": "35–45 minutes",
  "objectives": [
   "Establish clear performance expectations.",
   "Monitor employee performance consistently.",
   "Conduct meaningful performance conversations.",
   "Address underperformance constructively.",
   "Recognize achievement.",
   "Create development plans."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Establishing Expectations",
    "slides": [
     {
      "id": "m1s1",
      "title": "Establishing Expectations",
      "bullets": [
       "Defining responsibilities.",
       "Setting measurable performance standards.",
       "Communicating priorities.",
       "Connecting individual responsibilities to team goals.",
       "Avoiding unclear or conflicting expectations."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Monitoring Performance",
    "slides": [
     {
      "id": "m2s1",
      "title": "Monitoring Performance",
      "bullets": [
       "Measuring results and behaviors.",
       "Conducting regular check-ins.",
       "Documenting relevant performance information.",
       "Identifying trends.",
       "Recognizing improvement opportunities."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Conducting Performance Reviews",
    "slides": [
     {
      "id": "m3s1",
      "title": "Conducting Performance Reviews",
      "bullets": [
       "Preparing for performance discussions.",
       "Reviewing measurable outcomes.",
       "Providing balanced feedback.",
       "Encouraging employee input.",
       "Setting future objectives."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Addressing Performance Problems",
    "slides": [
     {
      "id": "m4s1",
      "title": "Addressing Performance Problems",
      "bullets": [
       "Identifying performance gaps.",
       "Determining contributing factors.",
       "Communicating concerns.",
       "Providing support and resources.",
       "Establishing improvement expectations.",
       "Following up consistently."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Recognizing and Developing Employees",
    "slides": [
     {
      "id": "m5s1",
      "title": "Recognizing and Developing Employees",
      "bullets": [
       "Recognizing strong performance.",
       "Identifying employee strengths.",
       "Creating development opportunities.",
       "Establishing career goals.",
       "Supporting continuous improvement."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Performance Review Practice",
    "prompt": "Evaluate a fictional employee's performance and prepare feedback."
   },
   {
    "id": "x2",
    "title": "Improvement Plan",
    "prompt": "Develop an action plan for an employee struggling with a particular responsibility."
   },
   {
    "id": "x3",
    "title": "Recognition Challenge",
    "prompt": "Identify meaningful ways to acknowledge strong performance."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "Performance management should generally be:",
     "options": [
      "Limited to an annual review.",
      "An ongoing process of communication and improvement.",
      "Used only when employees make mistakes.",
      "Managed exclusively by HR."
     ],
     "answer": 1,
     "explain": "The best answer is B: An ongoing process of communication and improvement."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What should a manager do when an employee consistently misses expectations?",
     "options": [
      "Ignore the issue.",
      "Immediately assume the employee is unwilling to improve.",
      "Identify the performance gap, discuss contributing factors, and establish clear next steps.",
      "Publicly criticize the employee."
     ],
     "answer": 2,
     "explain": "The best answer is C: Identify the performance gap, discuss contributing factors, and establish clear next steps."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "What makes a performance goal useful?",
     "options": [
      "It is measurable and clearly communicated.",
      "It changes every day.",
      "It is based on assumptions.",
      "It is identical for every employee regardless of role."
     ],
     "answer": 0,
     "explain": "The best answer is A: It is measurable and clearly communicated."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-team",
  "name": "Building and Managing Effective Teams",
  "description": "Successful teams depend on communication, trust, cooperation, and shared accountability. This course teaches employees and managers how to build stronger working relationships, clarify team responsibilities, address collaboration challenges, and work toward common objectives.",
  "emoji": "👥",
  "color": "#f97316",
  "category": "Leadership & Management",
  "categoryFull": "Leadership and Management",
  "minutes": 45,
  "length": "35–45 minutes",
  "objectives": [
   "Understand the characteristics of effective teams.",
   "Establish clear roles and responsibilities.",
   "Improve team communication.",
   "Build trust and cooperation.",
   "Address team disagreements.",
   "Encourage shared accountability."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "What Makes a Team Effective?",
    "slides": [
     {
      "id": "m1s1",
      "title": "What Makes a Team Effective?",
      "bullets": [
       "Shared objectives.",
       "Clear responsibilities.",
       "Complementary strengths.",
       "Mutual respect.",
       "Communication and accountability."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Understanding Team Dynamics",
    "slides": [
     {
      "id": "m2s1",
      "title": "Understanding Team Dynamics",
      "bullets": [
       "Different working styles.",
       "Individual strengths and weaknesses.",
       "Group decision-making.",
       "Team roles.",
       "Common causes of team dysfunction."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Building Trust and Collaboration",
    "slides": [
     {
      "id": "m3s1",
      "title": "Building Trust and Collaboration",
      "bullets": [
       "Reliability and follow-through.",
       "Sharing information.",
       "Supporting coworkers.",
       "Encouraging different perspectives.",
       "Creating an environment where employees can speak up."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Managing Team Challenges",
    "slides": [
     {
      "id": "m4s1",
      "title": "Managing Team Challenges",
      "bullets": [
       "Unclear responsibilities.",
       "Communication breakdowns.",
       "Unequal workloads.",
       "Disagreements and competing priorities.",
       "Resolving problems constructively."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Working Toward Shared Goals",
    "slides": [
     {
      "id": "m5s1",
      "title": "Working Toward Shared Goals",
      "bullets": [
       "Defining team objectives.",
       "Coordinating responsibilities.",
       "Measuring progress.",
       "Celebrating accomplishments.",
       "Learning from setbacks."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Teamwork Challenge",
    "prompt": "Assign responsibilities to a fictional team facing a deadline."
   },
   {
    "id": "x2",
    "title": "The Missing Link",
    "prompt": "Identify what caused a team project to fail."
   },
   {
    "id": "x3",
    "title": "Team Agreement",
    "prompt": "Create a set of expectations for effective collaboration."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What is an important characteristic of an effective team?",
     "options": [
      "Everyone works independently without communicating.",
      "Team members understand their responsibilities and shared goals.",
      "Only the manager contributes ideas.",
      "Employees compete for information."
     ],
     "answer": 1,
     "explain": "The best answer is B: Team members understand their responsibilities and shared goals."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What should happen when team responsibilities are unclear?",
     "options": [
      "Employees should make assumptions.",
      "The problem should be ignored.",
      "Responsibilities and expectations should be clarified.",
      "Everyone should perform the same tasks."
     ],
     "answer": 2,
     "explain": "The best answer is C: Responsibilities and expectations should be clarified."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "Why is psychological safety important for teams?",
     "options": [
      "It allows employees to raise concerns and share ideas without unreasonable fear of negative consequences.",
      "It eliminates accountability.",
      "It prevents disagreements.",
      "It guarantees that every idea will be accepted."
     ],
     "answer": 0,
     "explain": "The best answer is A: It allows employees to raise concerns and share ideas without unreasonable fear of negative consequences."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-coaching-mentoring-employees",
  "name": "Coaching and Mentoring Employees",
  "description": "Coaching and mentoring help employees build skills, improve performance, and reach their professional potential. This course teaches managers and experienced employees how to guide others, ask effective questions, share knowledge, provide encouragement, and support professional development.",
  "emoji": "🧭",
  "color": "#f97316",
  "category": "Leadership & Management",
  "categoryFull": "Leadership and Management",
  "minutes": 45,
  "length": "35–45 minutes",
  "objectives": [
   "Understand the difference between coaching and mentoring.",
   "Ask questions that encourage problem-solving.",
   "Provide guidance without taking over.",
   "Support employee development.",
   "Establish meaningful development goals.",
   "Build productive mentoring relationships."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Coaching Versus Mentoring",
    "slides": [
     {
      "id": "m1s1",
      "title": "Coaching Versus Mentoring",
      "bullets": [
       "Definitions and differences.",
       "When coaching is appropriate.",
       "When mentoring is appropriate.",
       "Responsibilities of the coach or mentor.",
       "Expectations of the employee."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Effective Coaching Conversations",
    "slides": [
     {
      "id": "m2s1",
      "title": "Effective Coaching Conversations",
      "bullets": [
       "Asking open-ended questions.",
       "Understanding challenges.",
       "Encouraging independent thinking.",
       "Providing constructive guidance.",
       "Agreeing on practical next steps."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Building a Mentoring Relationship",
    "slides": [
     {
      "id": "m3s1",
      "title": "Building a Mentoring Relationship",
      "bullets": [
       "Establishing trust.",
       "Setting expectations.",
       "Sharing experience and knowledge.",
       "Maintaining appropriate boundaries.",
       "Creating consistent communication."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Supporting Professional Development",
    "slides": [
     {
      "id": "m4s1",
      "title": "Supporting Professional Development",
      "bullets": [
       "Identifying strengths and opportunities.",
       "Setting development goals.",
       "Encouraging new responsibilities.",
       "Tracking progress.",
       "Recognizing improvement."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Coaching Conversation",
    "prompt": "Choose the best questions to help an employee solve a problem."
   },
   {
    "id": "x2",
    "title": "Mentor Match",
    "prompt": "Identify the skills and experience needed for a fictional mentoring relationship."
   },
   {
    "id": "x3",
    "title": "Development Plan",
    "prompt": "Create a simple employee growth plan."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What is a key difference between coaching and mentoring?",
     "options": [
      "Coaching generally focuses on developing specific skills or improving performance, while mentoring often involves broader professional guidance.",
      "Coaching is only for executives.",
      "Mentoring never involves career development.",
      "There is no difference."
     ],
     "answer": 0,
     "explain": "The best answer is A: Coaching generally focuses on developing specific skills or improving performance, while mentoring often involves broader professional guidance."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "Which is an effective coaching question?",
     "options": [
      "Why can't you figure this out?",
      "What options have you considered so far?",
      "Don't you think my solution is better?",
      "Why did you make that mistake?"
     ],
     "answer": 1,
     "explain": "The best answer is B: What options have you considered so far?"
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "What is important in a successful mentoring relationship?",
     "options": [
      "Unclear expectations.",
      "One-sided communication.",
      "Trust, consistency, and agreed-upon goals.",
      "Avoiding difficult subjects."
     ],
     "answer": 2,
     "explain": "The best answer is C: Trust, consistency, and agreed-upon goals."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-delegation-decision-making",
  "name": "Delegation and Decision Making",
  "description": "Effective managers understand how to assign responsibilities, empower employees, and make decisions at the appropriate level. This course teaches practical delegation methods, decision-making frameworks, and techniques for balancing oversight with employee independence.",
  "emoji": "✅",
  "color": "#f97316",
  "category": "Leadership & Management",
  "categoryFull": "Leadership and Management",
  "minutes": 40,
  "length": "30–40 minutes",
  "objectives": [
   "Understand the benefits of delegation.",
   "Match assignments to employee skills and capacity.",
   "Communicate responsibilities and expectations.",
   "Avoid micromanagement.",
   "Make informed decisions.",
   "Understand when to escalate an issue."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "The Purpose of Delegation",
    "slides": [
     {
      "id": "m1s1",
      "title": "The Purpose of Delegation",
      "bullets": [
       "Why delegation matters.",
       "Developing employee skills.",
       "Improving efficiency.",
       "Understanding what should and should not be delegated.",
       "Common delegation mistakes."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Assigning Responsibilities",
    "slides": [
     {
      "id": "m2s1",
      "title": "Assigning Responsibilities",
      "bullets": [
       "Selecting the right person.",
       "Evaluating workload and capabilities.",
       "Defining desired outcomes.",
       "Establishing deadlines.",
       "Providing necessary resources and authority."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Monitoring Without Micromanaging",
    "slides": [
     {
      "id": "m3s1",
      "title": "Monitoring Without Micromanaging",
      "bullets": [
       "Setting appropriate checkpoints.",
       "Encouraging employee ownership.",
       "Providing support.",
       "Recognizing when intervention is necessary.",
       "Allowing room for independent problem-solving."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Making Better Decisions",
    "slides": [
     {
      "id": "m4s1",
      "title": "Making Better Decisions",
      "bullets": [
       "Identifying the decision to be made.",
       "Gathering relevant information.",
       "Evaluating alternatives.",
       "Considering risks and consequences.",
       "Making and communicating decisions."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Knowing When to Escalate",
    "slides": [
     {
      "id": "m5s1",
      "title": "Knowing When to Escalate",
      "bullets": [
       "Understanding decision-making authority.",
       "Recognizing financial, legal, safety, and operational risks.",
       "Knowing when approval is required.",
       "Communicating urgent issues."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Delegation Challenge",
    "prompt": "Assign tasks to employees based on their skills and availability."
   },
   {
    "id": "x2",
    "title": "Decision Matrix",
    "prompt": "Compare several options using agreed-upon criteria."
   },
   {
    "id": "x3",
    "title": "Escalation Scenario",
    "prompt": "Determine which situations require management approval."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What should be communicated when delegating a task?",
     "options": [
      "Only the deadline.",
      "The expected outcome, responsibilities, resources, and deadline.",
      "Nothing beyond the task name.",
      "A vague description of the desired result."
     ],
     "answer": 1,
     "explain": "The best answer is B: The expected outcome, responsibilities, resources, and deadline."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What is micromanagement?",
     "options": [
      "Providing appropriate support.",
      "Giving employees clear expectations.",
      "Excessively controlling or monitoring how employees complete their work.",
      "Delegating responsibilities."
     ],
     "answer": 2,
     "explain": "The best answer is C: Excessively controlling or monitoring how employees complete their work."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "When should an employee escalate a decision?",
     "options": [
      "Whenever a routine task becomes inconvenient.",
      "When the issue exceeds their authority or involves significant risk.",
      "Whenever they disagree with a coworker.",
      "Only after a problem occurs."
     ],
     "answer": 1,
     "explain": "The best answer is B: When the issue exceeds their authority or involves significant risk."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-creating-positive-workplace-culture",
  "name": "Creating a Positive Workplace Culture",
  "description": "Workplace culture is shaped by everyday behaviors, leadership decisions, communication, and the way employees treat one another. This course explains how employees contribute to a positive work environment and how trust, respect, accountability, and shared values influence workplace satisfaction and performance.",
  "emoji": "🌱",
  "color": "#22a35a",
  "category": "Culture & Engagement",
  "categoryFull": "Workplace Culture and Employee Engagement",
  "minutes": 40,
  "length": "30–40 minutes",
  "objectives": [
   "Understand what workplace culture means.",
   "Identify behaviors that strengthen or weaken culture.",
   "Recognize the role of trust and respect.",
   "Contribute to a supportive work environment.",
   "Understand how individual actions influence the larger organization."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Workplace Culture",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Workplace Culture",
      "bullets": [
       "What workplace culture is.",
       "Shared values and expectations.",
       "Formal policies versus everyday behavior.",
       "How culture develops.",
       "The influence of leadership and employees."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "The Building Blocks of a Positive Culture",
    "slides": [
     {
      "id": "m2s1",
      "title": "The Building Blocks of a Positive Culture",
      "bullets": [
       "Respect.",
       "Trust.",
       "Communication.",
       "Fairness.",
       "Accountability.",
       "Recognition and appreciation."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Everyday Actions That Shape Culture",
    "slides": [
     {
      "id": "m3s1",
      "title": "Everyday Actions That Shape Culture",
      "bullets": [
       "Supporting coworkers.",
       "Following through on commitments.",
       "Sharing information.",
       "Recognizing contributions.",
       "Addressing problems constructively."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Building a Culture of Belonging",
    "slides": [
     {
      "id": "m4s1",
      "title": "Building a Culture of Belonging",
      "bullets": [
       "Welcoming new employees.",
       "Encouraging participation.",
       "Respecting different perspectives.",
       "Making employees feel valued.",
       "Avoiding exclusionary behavior."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Taking Responsibility for Culture",
    "slides": [
     {
      "id": "m5s1",
      "title": "Taking Responsibility for Culture",
      "bullets": [
       "Understanding individual influence.",
       "Identifying areas for improvement.",
       "Encouraging positive behaviors.",
       "Providing constructive feedback.",
       "Participating in culture-building activities."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Culture Check",
    "prompt": "Identify behaviors that improve or damage a fictional workplace culture."
   },
   {
    "id": "x2",
    "title": "The Ripple Effect",
    "prompt": "Examine how one employee's behavior affects coworkers."
   },
   {
    "id": "x3",
    "title": "Culture Action Plan",
    "prompt": "Identify three actions employees can take to improve their workplace."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "Who contributes to workplace culture?",
     "options": [
      "Only senior management.",
      "Only HR.",
      "Everyone in the organization.",
      "Only employees with leadership titles."
     ],
     "answer": 2,
     "explain": "The best answer is C: Everyone in the organization."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "Which behavior supports a positive workplace culture?",
     "options": [
      "Withholding important information.",
      "Recognizing coworkers and following through on commitments.",
      "Ignoring workplace concerns.",
      "Taking credit for someone else's work."
     ],
     "answer": 1,
     "explain": "The best answer is B: Recognizing coworkers and following through on commitments."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "What is one way employees can influence workplace culture?",
     "options": [
      "By consistently demonstrating respectful and accountable behavior.",
      "By avoiding coworkers.",
      "By ignoring organizational values.",
      "By refusing to provide feedback."
     ],
     "answer": 0,
     "explain": "The best answer is A: By consistently demonstrating respectful and accountable behavior."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-recognition-appreciation",
  "name": "Recognition and Appreciation",
  "description": "Meaningful recognition helps employees feel valued and reinforces positive workplace behaviors. This course explains why appreciation matters, how to recognize coworkers appropriately, and how employees and managers can create a culture where contributions are noticed and celebrated.",
  "emoji": "👏",
  "color": "#22a35a",
  "category": "Culture & Engagement",
  "categoryFull": "Workplace Culture and Employee Engagement",
  "minutes": 30,
  "length": "20–30 minutes",
  "objectives": [
   "Understand the impact of employee recognition.",
   "Identify meaningful opportunities to recognize others.",
   "Provide specific and sincere appreciation.",
   "Understand different recognition preferences.",
   "Encourage peer-to-peer recognition."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Why Recognition Matters",
    "slides": [
     {
      "id": "m1s1",
      "title": "Why Recognition Matters",
      "bullets": [
       "The relationship between recognition and engagement.",
       "How appreciation influences motivation.",
       "The impact of feeling overlooked.",
       "Recognition and employee retention.",
       "The difference between recognition and rewards."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Making Recognition Meaningful",
    "slides": [
     {
      "id": "m2s1",
      "title": "Making Recognition Meaningful",
      "bullets": [
       "Being specific.",
       "Recognizing effort and results.",
       "Providing timely appreciation.",
       "Avoiding generic or insincere praise.",
       "Recognizing behaviors that reflect company values."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Different Ways to Recognize Employees",
    "slides": [
     {
      "id": "m3s1",
      "title": "Different Ways to Recognize Employees",
      "bullets": [
       "Public recognition.",
       "Private appreciation.",
       "Peer-to-peer recognition.",
       "Milestones and accomplishments.",
       "Non-monetary and monetary rewards."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Building Recognition Into Everyday Work",
    "slides": [
     {
      "id": "m4s1",
      "title": "Building Recognition Into Everyday Work",
      "bullets": [
       "Looking for opportunities to recognize coworkers.",
       "Making recognition inclusive.",
       "Avoiding favoritism.",
       "Encouraging managers to recognize employees regularly.",
       "Creating sustainable recognition habits."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Recognition Rewrite",
    "prompt": "Turn generic praise into meaningful recognition."
   },
   {
    "id": "x2",
    "title": "Who Deserves Recognition?",
    "prompt": "Review a workplace scenario and identify opportunities to acknowledge contributions."
   },
   {
    "id": "x3",
    "title": "Appreciation Challenge",
    "prompt": "Write a specific recognition message for a coworker."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What makes recognition meaningful?",
     "options": [
      "It is specific, sincere, and timely.",
      "It is always public.",
      "It is limited to top performers.",
      "It is provided only once a year."
     ],
     "answer": 0,
     "explain": "The best answer is A: It is specific, sincere, and timely."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What is an example of peer-to-peer recognition?",
     "options": [
      "A manager assigning a task.",
      "An employee thanking a coworker for helping complete an important project.",
      "An employee submitting a timesheet.",
      "A supervisor conducting an annual review."
     ],
     "answer": 1,
     "explain": "The best answer is B: An employee thanking a coworker for helping complete an important project."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "Should recognition only be given for major accomplishments?",
     "options": [
      "Yes, everyday contributions do not matter.",
      "No, meaningful everyday contributions and positive behaviors also deserve recognition.",
      "Yes, unless an employee requests it.",
      "No, but only managers should provide it."
     ],
     "answer": 1,
     "explain": "The best answer is B: No, meaningful everyday contributions and positive behaviors also deserve recognition."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-diversity-equity-inclusion-belonging",
  "name": "Diversity, Equity, Inclusion and Belonging",
  "description": "A respectful and inclusive workplace allows employees to contribute their perspectives, experiences, and abilities. This course introduces the principles of diversity, equity, inclusion, and belonging, helping employees recognize bias, communicate respectfully, and contribute to an environment where everyone is treated fairly.",
  "emoji": "🌍",
  "color": "#22a35a",
  "category": "Culture & Engagement",
  "categoryFull": "Workplace Culture and Employee Engagement",
  "minutes": 45,
  "length": "35–45 minutes",
  "objectives": [
   "Understand diversity, equity, inclusion, and belonging.",
   "Recognize unconscious bias and assumptions.",
   "Identify exclusionary workplace behaviors.",
   "Communicate respectfully across differences.",
   "Understand how to respond to inappropriate behavior."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding DEI and Belonging",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding DEI and Belonging",
      "bullets": [
       "Definitions of diversity, equity, inclusion, and belonging.",
       "Why inclusive workplaces matter.",
       "Different experiences and perspectives.",
       "The relationship between belonging and engagement."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Recognizing Bias",
    "slides": [
     {
      "id": "m2s1",
      "title": "Recognizing Bias",
      "bullets": [
       "What unconscious bias means.",
       "Common workplace assumptions.",
       "Stereotypes and generalizations.",
       "How bias can influence decisions.",
       "Recognizing personal blind spots."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Inclusive Communication",
    "slides": [
     {
      "id": "m3s1",
      "title": "Inclusive Communication",
      "bullets": [
       "Respectful language.",
       "Listening to different perspectives.",
       "Avoiding assumptions.",
       "Understanding cultural differences.",
       "Creating opportunities for participation."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Inclusive Workplace Behavior",
    "slides": [
     {
      "id": "m4s1",
      "title": "Inclusive Workplace Behavior",
      "bullets": [
       "Fair treatment.",
       "Equitable access to opportunities.",
       "Avoiding exclusion.",
       "Recognizing inappropriate conduct.",
       "Supporting respectful workplace interactions."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Taking Action",
    "slides": [
     {
      "id": "m5s1",
      "title": "Taking Action",
      "bullets": [
       "Addressing concerns appropriately.",
       "Supporting coworkers.",
       "Understanding reporting options.",
       "Encouraging inclusive practices.",
       "Continuing to learn."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Bias or Fact?",
    "prompt": "Identify assumptions in fictional workplace situations."
   },
   {
    "id": "x2",
    "title": "Inclusion Challenge",
    "prompt": "Choose ways to make a meeting or team activity more inclusive."
   },
   {
    "id": "x3",
    "title": "Perspective Exercise",
    "prompt": "Consider how the same workplace situation might affect different employees."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What does inclusion mean in the workplace?",
     "options": [
      "Making everyone behave identically.",
      "Creating opportunities for employees to participate and contribute.",
      "Limiting discussions to management.",
      "Avoiding differences."
     ],
     "answer": 1,
     "explain": "The best answer is B: Creating opportunities for employees to participate and contribute."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What is unconscious bias?",
     "options": [
      "A deliberate policy.",
      "An automatic assumption or association that can influence judgment.",
      "A documented performance standard.",
      "A form of workplace recognition."
     ],
     "answer": 1,
     "explain": "The best answer is B: An automatic assumption or association that can influence judgment."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "What is an appropriate response when you notice a coworker being excluded from a work discussion?",
     "options": [
      "Ignore it.",
      "Make a joke about it.",
      "Look for an appropriate way to include their perspective.",
      "Assume they do not want to participate."
     ],
     "answer": 2,
     "explain": "The best answer is C: Look for an appropriate way to include their perspective."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-remote-hybrid-workplace-success",
  "name": "Remote and Hybrid Workplace Success",
  "description": "Remote and hybrid work require employees to communicate, collaborate, and manage responsibilities without always being physically together. This course covers effective remote work habits, digital collaboration, communication expectations, accountability, and maintaining connections with coworkers.",
  "emoji": "🏠",
  "color": "#22a35a",
  "category": "Culture & Engagement",
  "categoryFull": "Workplace Culture and Employee Engagement",
  "minutes": 40,
  "length": "30–40 minutes",
  "objectives": [
   "Understand expectations for remote and hybrid work.",
   "Communicate effectively with distributed teams.",
   "Manage time and responsibilities independently.",
   "Use digital collaboration tools appropriately.",
   "Maintain professional relationships remotely."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Remote and Hybrid Work",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Remote and Hybrid Work",
      "bullets": [
       "Differences between remote, hybrid, and office-based work.",
       "Common benefits and challenges.",
       "Understanding organizational expectations.",
       "Maintaining professional standards."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Communication and Availability",
    "slides": [
     {
      "id": "m2s1",
      "title": "Communication and Availability",
      "bullets": [
       "Setting communication expectations.",
       "Using messaging and video platforms.",
       "Providing status updates.",
       "Responding within agreed timeframes.",
       "Knowing when to schedule a conversation."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Productivity and Accountability",
    "slides": [
     {
      "id": "m3s1",
      "title": "Productivity and Accountability",
      "bullets": [
       "Establishing a productive work environment.",
       "Managing time independently.",
       "Setting daily priorities.",
       "Tracking assignments.",
       "Communicating delays and obstacles."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Digital Collaboration",
    "slides": [
     {
      "id": "m4s1",
      "title": "Digital Collaboration",
      "bullets": [
       "Sharing documents.",
       "Managing projects.",
       "Participating in virtual meetings.",
       "Avoiding communication silos.",
       "Keeping information organized."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Staying Connected",
    "slides": [
     {
      "id": "m5s1",
      "title": "Staying Connected",
      "bullets": [
       "Building relationships remotely.",
       "Participating in team activities.",
       "Supporting coworkers.",
       "Maintaining a sense of belonging.",
       "Avoiding unnecessary isolation."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Remote Work Dilemma",
    "prompt": "Decide how to handle common remote-work challenges."
   },
   {
    "id": "x2",
    "title": "Communication Challenge",
    "prompt": "Select the best channel for different situations."
   },
   {
    "id": "x3",
    "title": "Virtual Meeting Makeover",
    "prompt": "Identify problems in a fictional video meeting."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What is an important remote-work habit?",
     "options": [
      "Waiting for coworkers to request updates.",
      "Communicating progress and obstacles proactively.",
      "Avoiding all meetings.",
      "Remaining unavailable throughout the day."
     ],
     "answer": 1,
     "explain": "The best answer is B: Communicating progress and obstacles proactively."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "How can remote employees maintain team connections?",
     "options": [
      "Participate in communication and collaboration opportunities.",
      "Avoid informal conversations.",
      "Only communicate when something goes wrong.",
      "Work independently without sharing information."
     ],
     "answer": 0,
     "explain": "The best answer is A: Participate in communication and collaboration opportunities."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "What should employees do when working remotely if they cannot meet a deadline?",
     "options": [
      "Wait until someone notices.",
      "Change the deadline without telling anyone.",
      "Communicate the issue and discuss next steps as early as possible.",
      "Ignore the assignment."
     ],
     "answer": 2,
     "explain": "The best answer is C: Communicate the issue and discuss next steps as early as possible."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-workplace-stress-resilience",
  "name": "Workplace Stress and Resilience",
  "description": "Workplace pressure, competing responsibilities, and unexpected challenges can affect employee well-being and performance. This course helps employees recognize common sources of work-related stress, develop practical coping strategies, establish healthy boundaries, and understand when additional support may be appropriate.",
  "emoji": "🧘",
  "color": "#22a35a",
  "category": "Culture & Engagement",
  "categoryFull": "Workplace Culture and Employee Engagement",
  "minutes": 40,
  "length": "30–40 minutes",
  "objectives": [
   "Recognize common workplace stressors.",
   "Identify personal signs of stress.",
   "Develop healthy coping strategies.",
   "Manage pressure and challenging situations.",
   "Establish appropriate work-life boundaries.",
   "Recognize when to seek support."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Workplace Stress",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Workplace Stress",
      "bullets": [
       "Common workplace stressors.",
       "Workload and deadline pressure.",
       "Unclear expectations.",
       "Interpersonal conflict.",
       "The difference between manageable pressure and persistent stress."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Recognizing the Signs",
    "slides": [
     {
      "id": "m2s1",
      "title": "Recognizing the Signs",
      "bullets": [
       "Emotional responses.",
       "Physical signs of stress.",
       "Changes in concentration and productivity.",
       "Irritability and fatigue.",
       "Recognizing when stress is becoming difficult to manage."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Practical Stress Management",
    "slides": [
     {
      "id": "m3s1",
      "title": "Practical Stress Management",
      "bullets": [
       "Prioritizing responsibilities.",
       "Taking appropriate breaks.",
       "Using relaxation techniques.",
       "Managing challenging conversations.",
       "Asking for assistance."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Developing Resilience",
    "slides": [
     {
      "id": "m4s1",
      "title": "Developing Resilience",
      "bullets": [
       "Responding constructively to setbacks.",
       "Maintaining perspective.",
       "Building healthy routines.",
       "Learning from challenges.",
       "Recognizing personal strengths."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Boundaries and Support",
    "slides": [
     {
      "id": "m5s1",
      "title": "Boundaries and Support",
      "bullets": [
       "Managing work-life boundaries.",
       "Communicating workload concerns.",
       "Understanding available workplace resources.",
       "Seeking professional support when appropriate.",
       "Recognizing when a problem requires organizational action."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Stressor Identification",
    "prompt": "Identify common workplace stressors in a fictional scenario."
   },
   {
    "id": "x2",
    "title": "Reset Your Day",
    "prompt": "Build a realistic plan for handling an overwhelming workload."
   },
   {
    "id": "x3",
    "title": "Boundary Challenge",
    "prompt": "Choose an appropriate response to situations involving unreasonable work expectations."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "Which can be a sign of workplace stress?",
     "options": [
      "Difficulty concentrating.",
      "Improved communication in every situation.",
      "Elimination of fatigue.",
      "Increased certainty about every decision."
     ],
     "answer": 0,
     "explain": "The best answer is A: Difficulty concentrating."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What is a constructive response to an unmanageable workload?",
     "options": [
      "Ignore deadlines.",
      "Communicate priorities and capacity concerns with an appropriate manager.",
      "Stop communicating.",
      "Assume the workload will resolve itself."
     ],
     "answer": 1,
     "explain": "The best answer is B: Communicate priorities and capacity concerns with an appropriate manager."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "What does resilience involve?",
     "options": [
      "Never experiencing stress.",
      "Ignoring problems.",
      "Developing the ability to respond constructively to challenges and setbacks.",
      "Avoiding all change."
     ],
     "answer": 2,
     "explain": "The best answer is C: Developing the ability to respond constructively to challenges and setbacks."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-ai-tools-workplace-productivity",
  "name": "AI Tools and Workplace Productivity",
  "description": "Artificial intelligence tools are increasingly being used to support everyday workplace tasks. This course introduces employees to practical applications of AI, effective prompting, reviewing AI-generated information, and responsible use of these tools. Employees will learn how AI can support productivity while understanding its limitations and risks.",
  "emoji": "🤖",
  "color": "#0ea5e9",
  "category": "Technology & Security",
  "categoryFull": "Technology, Security and Modern Work",
  "minutes": 45,
  "length": "35–45 minutes",
  "objectives": [
   "Understand basic concepts behind generative AI.",
   "Identify practical workplace uses for AI.",
   "Write effective prompts.",
   "Evaluate AI-generated information.",
   "Recognize privacy, accuracy, and security risks.",
   "Use AI responsibly and in accordance with company policies."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Artificial Intelligence",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Artificial Intelligence",
      "bullets": [
       "What AI is and how generative AI works at a basic level.",
       "Common workplace AI applications.",
       "AI assistants and productivity tools.",
       "Capabilities and limitations.",
       "Understanding that AI can produce incorrect information."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Using AI at Work",
    "slides": [
     {
      "id": "m2s1",
      "title": "Using AI at Work",
      "bullets": [
       "Drafting emails and documents.",
       "Summarizing information.",
       "Brainstorming ideas.",
       "Organizing information.",
       "Research assistance.",
       "Supporting repetitive tasks."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Writing Effective Prompts",
    "slides": [
     {
      "id": "m3s1",
      "title": "Writing Effective Prompts",
      "bullets": [
       "Providing clear instructions.",
       "Including relevant context.",
       "Defining the desired format.",
       "Specifying audience and tone.",
       "Refining prompts through follow-up questions.",
       "Reviewing and improving results."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Evaluating AI Results",
    "slides": [
     {
      "id": "m4s1",
      "title": "Evaluating AI Results",
      "bullets": [
       "Checking factual accuracy.",
       "Verifying sources.",
       "Recognizing fabricated information.",
       "Reviewing calculations and recommendations.",
       "Applying human judgment."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Responsible AI Use",
    "slides": [
     {
      "id": "m5s1",
      "title": "Responsible AI Use",
      "bullets": [
       "Protecting confidential information.",
       "Avoiding unnecessary personal data.",
       "Understanding copyright and ownership considerations.",
       "Following company AI policies.",
       "Recognizing when human approval is necessary."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Prompt Improvement",
    "prompt": "Turn a vague prompt into a clear and useful instruction."
   },
   {
    "id": "x2",
    "title": "AI Fact Check",
    "prompt": "Identify questionable statements in a sample AI-generated response."
   },
   {
    "id": "x3",
    "title": "Productivity Challenge",
    "prompt": "Identify workplace tasks where AI could save time."
   },
   {
    "id": "x4",
    "title": "Safe or Unsafe?",
    "prompt": "Decide whether specific information should be entered into an AI tool."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What is an effective AI prompt?",
     "options": [
      "A vague request with no context.",
      "A clear instruction that provides relevant context and desired results.",
      "A single word.",
      "An instruction to generate information without restrictions."
     ],
     "answer": 1,
     "explain": "The best answer is B: A clear instruction that provides relevant context and desired results."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "Why should employees verify AI-generated information?",
     "options": [
      "AI always uses outdated information.",
      "AI can generate inaccurate or fabricated information.",
      "AI cannot summarize documents.",
      "AI never understands instructions."
     ],
     "answer": 1,
     "explain": "The best answer is B: AI can generate inaccurate or fabricated information."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "What should employees do before entering confidential company information into an AI tool?",
     "options": [
      "Enter it if the tool is popular.",
      "Remove identifying information without checking company policy.",
      "Follow company policies and use only approved tools and processes.",
      "Assume the information will remain private."
     ],
     "answer": 2,
     "explain": "The best answer is C: Follow company policies and use only approved tools and processes."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-cyber",
  "name": "Cybersecurity Awareness",
  "description": "Cybersecurity is everyone's responsibility. Employees are often the first line of defense against phishing, fraud, malware, and unauthorized access. This course teaches employees how to recognize common cyber threats, protect accounts and devices, and respond appropriately to suspicious activity.",
  "emoji": "🛡️",
  "color": "#0ea5e9",
  "category": "Technology & Security",
  "categoryFull": "Technology, Security and Modern Work",
  "minutes": 40,
  "length": "30–40 minutes",
  "objectives": [
   "Recognize common cybersecurity threats.",
   "Identify suspicious emails and messages.",
   "Create and protect strong passwords.",
   "Use multifactor authentication.",
   "Protect devices and company systems.",
   "Report potential security incidents."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Cybersecurity",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Cybersecurity",
      "bullets": [
       "Why cybersecurity matters.",
       "Common types of cyberattacks.",
       "How employees can become targets.",
       "The consequences of security breaches."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Phishing and Social Engineering",
    "slides": [
     {
      "id": "m2s1",
      "title": "Phishing and Social Engineering",
      "bullets": [
       "Recognizing suspicious emails.",
       "Fake invoices and payment requests.",
       "Impersonation and executive fraud.",
       "Suspicious links and attachments.",
       "Unexpected requests for sensitive information."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Password and Account Security",
    "slides": [
     {
      "id": "m3s1",
      "title": "Password and Account Security",
      "bullets": [
       "Creating strong, unique passwords.",
       "Using approved password managers.",
       "Multifactor authentication.",
       "Recognizing account compromise.",
       "Avoiding password reuse."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Protecting Devices and Information",
    "slides": [
     {
      "id": "m4s1",
      "title": "Protecting Devices and Information",
      "bullets": [
       "Keeping software updated.",
       "Locking unattended devices.",
       "Using secure networks.",
       "Safe handling of attachments.",
       "Recognizing unauthorized software and applications."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Reporting and Responding to Incidents",
    "slides": [
     {
      "id": "m5s1",
      "title": "Reporting and Responding to Incidents",
      "bullets": [
       "What to do after clicking a suspicious link.",
       "Reporting suspected phishing.",
       "Recognizing unusual account activity.",
       "Following company incident procedures.",
       "Why early reporting matters."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Phishing Detective",
    "prompt": "Identify warning signs in sample emails."
   },
   {
    "id": "x2",
    "title": "Password Challenge",
    "prompt": "Evaluate password security practices."
   },
   {
    "id": "x3",
    "title": "Security Scenario",
    "prompt": "Choose the appropriate response to a suspected account compromise."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "Which is a common sign of a phishing email?",
     "options": [
      "An unexpected request to click a link and provide account credentials.",
      "A familiar coworker sending an expected document.",
      "A scheduled internal meeting invitation.",
      "A routine company announcement."
     ],
     "answer": 0,
     "explain": "The best answer is A: An unexpected request to click a link and provide account credentials."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What should you do if you accidentally click a suspicious link?",
     "options": [
      "Ignore it.",
      "Immediately delete your browser history.",
      "Follow company incident-reporting procedures and notify the appropriate IT or security contact.",
      "Forward the link to coworkers."
     ],
     "answer": 2,
     "explain": "The best answer is C: Follow company incident-reporting procedures and notify the appropriate IT or security contact."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "Why is multifactor authentication useful?",
     "options": [
      "It eliminates every cybersecurity risk.",
      "It adds another layer of account protection.",
      "It removes the need for passwords.",
      "It prevents employees from accessing company systems."
     ],
     "answer": 1,
     "explain": "The best answer is B: It adds another layer of account protection."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-privacy",
  "name": "Data Privacy and Information Security",
  "description": "Employees regularly handle information belonging to customers, coworkers, and their organizations. This course teaches employees how to recognize sensitive information, protect confidential data, share information securely, and follow appropriate privacy practices.",
  "emoji": "🔒",
  "color": "#0ea5e9",
  "category": "Technology & Security",
  "categoryFull": "Technology, Security and Modern Work",
  "minutes": 40,
  "length": "30–40 minutes",
  "objectives": [
   "Understand basic data privacy principles.",
   "Identify sensitive and confidential information.",
   "Handle personal and business information appropriately.",
   "Recognize risks associated with sharing data.",
   "Follow secure storage and communication practices.",
   "Understand how to report potential data exposure."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Data Privacy",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Data Privacy",
      "bullets": [
       "What personal information means.",
       "Sensitive and confidential business information.",
       "Customer and employee data.",
       "Why privacy matters.",
       "Basic principles of responsible information handling."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Handling Sensitive Information",
    "slides": [
     {
      "id": "m2s1",
      "title": "Handling Sensitive Information",
      "bullets": [
       "Accessing only information needed for your role.",
       "Protecting documents and records.",
       "Avoiding unnecessary copies.",
       "Secure disposal of information.",
       "Recognizing unauthorized access."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Sharing Information Safely",
    "slides": [
     {
      "id": "m3s1",
      "title": "Sharing Information Safely",
      "bullets": [
       "Verifying recipients.",
       "Using approved file-sharing methods.",
       "Avoiding public links to confidential documents.",
       "Understanding email and attachment risks.",
       "Protecting information when working remotely."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Data Privacy in Everyday Work",
    "slides": [
     {
      "id": "m4s1",
      "title": "Data Privacy in Everyday Work",
      "bullets": [
       "Protecting employee records.",
       "Handling customer information.",
       "Using approved systems.",
       "Recognizing privacy concerns in AI tools.",
       "Following company policies and applicable requirements."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Responding to Data Incidents",
    "slides": [
     {
      "id": "m5s1",
      "title": "Responding to Data Incidents",
      "bullets": [
       "Recognizing accidental disclosures.",
       "Reporting lost devices.",
       "Responding to misdirected emails.",
       "Understanding the importance of prompt reporting.",
       "Following incident procedures."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Sensitive or Not?",
    "prompt": "Identify information that requires protection."
   },
   {
    "id": "x2",
    "title": "Data Sharing Challenge",
    "prompt": "Choose the safest way to share documents."
   },
   {
    "id": "x3",
    "title": "Privacy Incident Scenario",
    "prompt": "Decide what to do after sending information to the wrong recipient."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What is an important principle of data privacy?",
     "options": [
      "Share information whenever it is convenient.",
      "Access and use information only as authorized and necessary.",
      "Keep copies of every document.",
      "Send sensitive information through personal email."
     ],
     "answer": 1,
     "explain": "The best answer is B: Access and use information only as authorized and necessary."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What should you do if confidential information is sent to the wrong recipient?",
     "options": [
      "Ignore the mistake.",
      "Delete your sent email and assume the problem is resolved.",
      "Promptly report the incident according to company procedures.",
      "Ask the recipient to forward it to someone else."
     ],
     "answer": 2,
     "explain": "The best answer is C: Promptly report the incident according to company procedures."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "Which is the safest way to share a confidential document?",
     "options": [
      "Use an approved secure sharing method and verify access permissions.",
      "Post it in a public group.",
      "Use a personal file-sharing account.",
      "Send it to an unverified address."
     ],
     "answer": 0,
     "explain": "The best answer is A: Use an approved secure sharing method and verify access permissions."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-digital-workplace-skills",
  "name": "Digital Workplace Skills",
  "description": "Modern workplaces rely on digital tools to communicate, organize information, manage projects, and collaborate. This course helps employees develop practical digital workplace skills, including effective use of shared documents, calendars, messaging platforms, virtual meetings, and digital task-management tools.",
  "emoji": "💻",
  "color": "#0ea5e9",
  "category": "Technology & Security",
  "categoryFull": "Technology, Security and Modern Work",
  "minutes": 35,
  "length": "25–35 minutes",
  "objectives": [
   "Understand common workplace collaboration tools.",
   "Manage digital communication effectively.",
   "Organize files and documents.",
   "Use shared calendars and scheduling tools.",
   "Participate effectively in virtual meetings.",
   "Follow good digital organization practices."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Digital Workplace Tools",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Digital Workplace Tools",
      "bullets": [
       "Communication platforms.",
       "Document-sharing systems.",
       "Project-management applications.",
       "Scheduling and calendar tools.",
       "Understanding company-approved systems."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Managing Digital Communication",
    "slides": [
     {
      "id": "m2s1",
      "title": "Managing Digital Communication",
      "bullets": [
       "Email organization.",
       "Messaging etiquette.",
       "Notifications and availability.",
       "Managing group conversations.",
       "Avoiding unnecessary digital interruptions."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Working With Shared Documents",
    "slides": [
     {
      "id": "m3s1",
      "title": "Working With Shared Documents",
      "bullets": [
       "File organization.",
       "Naming conventions.",
       "Document permissions.",
       "Version control.",
       "Collaborating without overwriting others' work."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Scheduling and Collaboration",
    "slides": [
     {
      "id": "m4s1",
      "title": "Scheduling and Collaboration",
      "bullets": [
       "Calendar management.",
       "Scheduling meetings.",
       "Sharing availability.",
       "Virtual meeting preparation.",
       "Following up on action items."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Digital Organization",
    "slides": [
     {
      "id": "m5s1",
      "title": "Digital Organization",
      "bullets": [
       "Organizing tasks.",
       "Managing deadlines.",
       "Keeping project information current.",
       "Maintaining useful documentation.",
       "Following company technology policies."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Digital Organization Challenge",
    "prompt": "Organize a collection of fictional files and tasks."
   },
   {
    "id": "x2",
    "title": "Calendar Challenge",
    "prompt": "Resolve scheduling conflicts."
   },
   {
    "id": "x3",
    "title": "Collaboration Scenario",
    "prompt": "Identify the best digital tool for a particular workplace task."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "Why are consistent file-naming conventions useful?",
     "options": [
      "They make files harder to find.",
      "They help employees locate and organize documents.",
      "They eliminate the need for folders.",
      "They prevent all document errors."
     ],
     "answer": 1,
     "explain": "The best answer is B: They help employees locate and organize documents."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What should you check before sharing a document?",
     "options": [
      "Whether the recipient has appropriate access permissions.",
      "Whether the file name is entertaining.",
      "Whether everyone in the company can access it.",
      "Whether the document has been downloaded by someone else."
     ],
     "answer": 0,
     "explain": "The best answer is A: Whether the recipient has appropriate access permissions."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "What is an effective virtual meeting practice?",
     "options": [
      "Join without reviewing the topic.",
      "Avoid contributing.",
      "Arrive prepared and follow up on assigned action items.",
      "Schedule overlapping meetings."
     ],
     "answer": 2,
     "explain": "The best answer is C: Arrive prepared and follow up on assigned action items."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-cs",
  "name": "Customer Service Excellence",
  "description": "Every customer interaction influences how people view an organization. This course teaches employees how to understand customer needs, communicate professionally, manage expectations, solve problems, and create positive customer experiences.",
  "emoji": "⭐",
  "color": "#d97706",
  "category": "Customer Service & Business",
  "categoryFull": "Customer Service and Business Skills",
  "minutes": 40,
  "length": "30–40 minutes",
  "objectives": [
   "Understand the fundamentals of customer service.",
   "Identify customer needs and expectations.",
   "Communicate clearly and professionally.",
   "Handle questions and concerns.",
   "Resolve problems effectively.",
   "Create consistent customer experiences."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Customer Service",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Customer Service",
      "bullets": [
       "Why customer experience matters.",
       "Internal versus external customers.",
       "Customer expectations.",
       "The impact of employee behavior.",
       "Building trust and loyalty."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Understanding Customer Needs",
    "slides": [
     {
      "id": "m2s1",
      "title": "Understanding Customer Needs",
      "bullets": [
       "Asking effective questions.",
       "Listening to customer concerns.",
       "Identifying the actual problem.",
       "Understanding expectations.",
       "Avoiding assumptions."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Communicating With Customers",
    "slides": [
     {
      "id": "m3s1",
      "title": "Communicating With Customers",
      "bullets": [
       "Professional language and tone.",
       "Clear explanations.",
       "Managing expectations.",
       "Providing accurate information.",
       "Following up when necessary."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Delivering Excellent Service",
    "slides": [
     {
      "id": "m4s1",
      "title": "Delivering Excellent Service",
      "bullets": [
       "Responsiveness.",
       "Reliability.",
       "Personal accountability.",
       "Consistency.",
       "Going beyond basic expectations appropriately."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Improving the Customer Experience",
    "slides": [
     {
      "id": "m5s1",
      "title": "Improving the Customer Experience",
      "bullets": [
       "Collecting feedback.",
       "Identifying recurring problems.",
       "Learning from complaints.",
       "Recognizing opportunities to improve.",
       "Building long-term relationships."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Customer Experience Challenge",
    "prompt": "Choose how to respond to different customer situations."
   },
   {
    "id": "x2",
    "title": "Service Makeover",
    "prompt": "Improve a poor customer interaction."
   },
   {
    "id": "x3",
    "title": "Identify the Need",
    "prompt": "Determine what a customer is actually asking for."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What is the first step in addressing a customer concern?",
     "options": [
      "Defend the company.",
      "Listen and understand the customer's issue.",
      "Immediately offer a discount.",
      "Transfer the customer to another employee."
     ],
     "answer": 1,
     "explain": "The best answer is B: Listen and understand the customer's issue."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What should an employee do if they do not know the answer to a customer question?",
     "options": [
      "Guess.",
      "Ignore the question.",
      "Explain that they will verify the information and follow up.",
      "Provide an answer that sounds convincing."
     ],
     "answer": 2,
     "explain": "The best answer is C: Explain that they will verify the information and follow up."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "What contributes to a positive customer experience?",
     "options": [
      "Clear communication and reliable follow-through.",
      "Unexplained delays.",
      "Inconsistent information.",
      "Avoiding customer feedback."
     ],
     "answer": 0,
     "explain": "The best answer is A: Clear communication and reliable follow-through."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-handling-difficult-customers",
  "name": "Handling Difficult Customers",
  "description": "Customer complaints and difficult interactions are challenging, but how employees respond can make a significant difference. This course teaches employees how to remain professional, de-escalate tense situations, understand customer frustrations, and work toward practical resolutions.",
  "emoji": "😤",
  "color": "#d97706",
  "category": "Customer Service & Business",
  "categoryFull": "Customer Service and Business Skills",
  "minutes": 40,
  "length": "30–40 minutes",
  "objectives": [
   "Recognize common reasons customers become frustrated.",
   "Maintain professionalism under pressure.",
   "Use de-escalation techniques.",
   "Respond to complaints with empathy.",
   "Identify practical solutions.",
   "Know when to involve a supervisor."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Difficult Customer Situations",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Difficult Customer Situations",
      "bullets": [
       "Common causes of customer frustration.",
       "Unmet expectations.",
       "Delays and service problems.",
       "Miscommunication.",
       "Recognizing emotional responses."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Managing Your Own Response",
    "slides": [
     {
      "id": "m2s1",
      "title": "Managing Your Own Response",
      "bullets": [
       "Staying calm.",
       "Avoiding defensive reactions.",
       "Maintaining appropriate language.",
       "Managing tone and body language.",
       "Recognizing when to pause a conversation."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "De-Escalation Techniques",
    "slides": [
     {
      "id": "m3s1",
      "title": "De-Escalation Techniques",
      "bullets": [
       "Allowing customers to explain concerns.",
       "Acknowledging frustration.",
       "Asking clarifying questions.",
       "Avoiding arguments.",
       "Communicating what can be done."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Resolving Complaints",
    "slides": [
     {
      "id": "m4s1",
      "title": "Resolving Complaints",
      "bullets": [
       "Identifying the actual problem.",
       "Explaining available solutions.",
       "Setting realistic expectations.",
       "Taking ownership where appropriate.",
       "Following up."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Difficult Situations and Escalation",
    "slides": [
     {
      "id": "m5s1",
      "title": "Difficult Situations and Escalation",
      "bullets": [
       "Recognizing unreasonable demands.",
       "Handling abusive or threatening behavior.",
       "Knowing when to involve a supervisor.",
       "Following safety and workplace policies.",
       "Documenting important interactions."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "De-Escalation Challenge",
    "prompt": "Choose the most effective response to an angry customer."
   },
   {
    "id": "x2",
    "title": "Response Rewrite",
    "prompt": "Turn defensive statements into professional responses."
   },
   {
    "id": "x3",
    "title": "Resolution Scenario",
    "prompt": "Select an appropriate solution based on company policy."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What is generally the best first response to an upset customer?",
     "options": [
      "Tell them they are wrong.",
      "Listen and acknowledge their concern.",
      "Interrupt with company policy.",
      "End the conversation."
     ],
     "answer": 1,
     "explain": "The best answer is B: Listen and acknowledge their concern."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What should an employee do when a customer becomes threatening?",
     "options": [
      "Continue arguing.",
      "Ignore workplace safety procedures.",
      "Follow safety procedures and involve an appropriate supervisor or authority.",
      "Make promises to calm the customer."
     ],
     "answer": 2,
     "explain": "The best answer is C: Follow safety procedures and involve an appropriate supervisor or authority."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "Why should employees avoid becoming defensive?",
     "options": [
      "It can escalate the interaction and make resolution more difficult.",
      "Customers are always correct.",
      "Employees should never explain company policies.",
      "It guarantees the customer will leave."
     ],
     "answer": 0,
     "explain": "The best answer is A: It can escalate the interaction and make resolution more difficult."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-negotiation-persuasion",
  "name": "Negotiation and Persuasion",
  "description": "Negotiation and persuasion are useful skills across many workplace roles, not just sales. Employees negotiate priorities, deadlines, resources, expectations, and solutions every day. This course teaches employees how to understand different interests, communicate value, handle objections, and reach productive agreements.",
  "emoji": "🗣️",
  "color": "#d97706",
  "category": "Customer Service & Business",
  "categoryFull": "Customer Service and Business Skills",
  "minutes": 45,
  "length": "35–45 minutes",
  "objectives": [
   "Understand basic negotiation principles.",
   "Identify the interests of different parties.",
   "Prepare for workplace negotiations.",
   "Communicate ideas persuasively.",
   "Respond to objections.",
   "Work toward mutually beneficial agreements."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Negotiation",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Negotiation",
      "bullets": [
       "Everyday workplace negotiations.",
       "Negotiation versus persuasion.",
       "Interests and positions.",
       "Understanding different perspectives.",
       "Identifying desired outcomes."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Preparing for a Negotiation",
    "slides": [
     {
      "id": "m2s1",
      "title": "Preparing for a Negotiation",
      "bullets": [
       "Defining objectives.",
       "Gathering relevant information.",
       "Identifying priorities.",
       "Understanding alternatives.",
       "Establishing acceptable outcomes."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Communicating Persuasively",
    "slides": [
     {
      "id": "m3s1",
      "title": "Communicating Persuasively",
      "bullets": [
       "Presenting ideas clearly.",
       "Explaining benefits.",
       "Using evidence and examples.",
       "Asking effective questions.",
       "Building credibility."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Handling Objections and Disagreements",
    "slides": [
     {
      "id": "m4s1",
      "title": "Handling Objections and Disagreements",
      "bullets": [
       "Listening to concerns.",
       "Identifying underlying objections.",
       "Responding without becoming defensive.",
       "Finding common ground.",
       "Adjusting proposals when appropriate."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Reaching Agreements",
    "slides": [
     {
      "id": "m5s1",
      "title": "Reaching Agreements",
      "bullets": [
       "Exploring options.",
       "Evaluating trade-offs.",
       "Confirming expectations.",
       "Documenting agreements.",
       "Following through on commitments."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Negotiation Scenario",
    "prompt": "Negotiate project deadlines and resource availability."
   },
   {
    "id": "x2",
    "title": "Handle the Objection",
    "prompt": "Choose an effective response to common workplace objections."
   },
   {
    "id": "x3",
    "title": "Find the Win-Win",
    "prompt": "Identify solutions that address the interests of multiple parties."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What should you do before entering a negotiation?",
     "options": [
      "Decide that your original proposal cannot change.",
      "Understand your objectives, priorities, and alternatives.",
      "Avoid gathering information.",
      "Assume the other person will agree."
     ],
     "answer": 1,
     "explain": "The best answer is B: Understand your objectives, priorities, and alternatives."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What is a win-win outcome?",
     "options": [
      "One party gets everything.",
      "Both parties reach an agreement that addresses important interests.",
      "No one makes a decision.",
      "One party avoids explaining its position."
     ],
     "answer": 1,
     "explain": "The best answer is B: Both parties reach an agreement that addresses important interests."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "What is an effective way to handle an objection?",
     "options": [
      "Ignore it.",
      "Interrupt the other person.",
      "Understand the concern and respond with relevant information.",
      "Immediately end the negotiation."
     ],
     "answer": 2,
     "explain": "The best answer is C: Understand the concern and respond with relevant information."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-business-awareness-financial-literacy",
  "name": "Business Awareness and Financial Literacy",
  "description": "Employees make decisions every day that influence organizational costs, revenue, efficiency, and customer satisfaction. This course introduces basic business and financial concepts so employees can better understand how organizations operate and how their work contributes to overall business performance.",
  "emoji": "💵",
  "color": "#d97706",
  "category": "Customer Service & Business",
  "categoryFull": "Customer Service and Business Skills",
  "minutes": 45,
  "length": "35–45 minutes",
  "objectives": [
   "Understand basic business financial concepts.",
   "Distinguish revenue, expenses, and profit.",
   "Understand the importance of budgets.",
   "Recognize how operational decisions affect costs.",
   "Understand the connection between customer satisfaction and business performance.",
   "Recognize how individual contributions support organizational goals."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "How Businesses Operate",
    "slides": [
     {
      "id": "m1s1",
      "title": "How Businesses Operate",
      "bullets": [
       "Products and services.",
       "Customers and markets.",
       "Revenue generation.",
       "Business expenses.",
       "Profitability and sustainability."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Understanding Basic Financial Terms",
    "slides": [
     {
      "id": "m2s1",
      "title": "Understanding Basic Financial Terms",
      "bullets": [
       "Revenue.",
       "Expenses.",
       "Gross profit.",
       "Net profit.",
       "Cash flow.",
       "Budgets.",
       "Basic financial statements."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Managing Costs and Resources",
    "slides": [
     {
      "id": "m3s1",
      "title": "Managing Costs and Resources",
      "bullets": [
       "Direct and indirect costs.",
       "Waste and inefficiency.",
       "Resource management.",
       "Budget awareness.",
       "The cost of mistakes and rework."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Understanding Business Performance",
    "slides": [
     {
      "id": "m4s1",
      "title": "Understanding Business Performance",
      "bullets": [
       "Productivity.",
       "Customer retention.",
       "Quality.",
       "Operational efficiency.",
       "Performance measurements.",
       "Short-term versus long-term results."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Connecting Individual Work to Business Results",
    "slides": [
     {
      "id": "m5s1",
      "title": "Connecting Individual Work to Business Results",
      "bullets": [
       "Understanding the value of each role.",
       "Making cost-conscious decisions.",
       "Protecting company resources.",
       "Improving processes.",
       "Contributing to organizational goals."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Business Budget Challenge",
    "prompt": "Allocate a fictional department budget."
   },
   {
    "id": "x2",
    "title": "Profit or Loss",
    "prompt": "Calculate simple revenue, expense, and profit examples."
   },
   {
    "id": "x3",
    "title": "The Cost of Mistakes",
    "prompt": "Examine how rework and waste affect business performance."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What is revenue?",
     "options": [
      "Money a business earns from selling products or services before expenses.",
      "Total business expenses.",
      "The amount remaining after all expenses.",
      "The amount owed to employees."
     ],
     "answer": 0,
     "explain": "The best answer is A: Money a business earns from selling products or services before expenses."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What happens when a business's expenses exceed its revenue?",
     "options": [
      "It automatically becomes more profitable.",
      "It generally operates at a loss.",
      "Its revenue increases.",
      "Its cash flow is guaranteed to improve."
     ],
     "answer": 1,
     "explain": "The best answer is B: It generally operates at a loss."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "How can employees help improve business performance?",
     "options": [
      "Ignore waste.",
      "Use resources responsibly and identify opportunities to improve efficiency.",
      "Avoid customer feedback.",
      "Focus only on individual tasks."
     ],
     "answer": 1,
     "explain": "The best answer is B: Use resources responsibly and identify opportunities to improve efficiency."
    }
   ]
  },
  "compliance": false,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-general-workplace-safety",
  "name": "General Workplace Safety",
  "description": "Workplace safety is a shared responsibility. This course introduces employees to common workplace hazards, safe work practices, accident prevention, and procedures for reporting unsafe conditions. It provides general awareness that can be supplemented with job-specific safety instruction.",
  "emoji": "⛑️",
  "color": "#e5484d",
  "category": "Safety & Compliance",
  "categoryFull": "Workplace Safety and Compliance",
  "minutes": 35,
  "length": "25–35 minutes",
  "objectives": [
   "Recognize common workplace hazards.",
   "Understand basic accident-prevention practices.",
   "Maintain safe work areas.",
   "Report unsafe conditions.",
   "Understand individual safety responsibilities."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Workplace Safety",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Workplace Safety",
      "bullets": [
       "Why workplace safety matters.",
       "Common workplace accidents.",
       "Employee and employer responsibilities.",
       "Identifying hazards before incidents occur."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Recognizing Common Hazards",
    "slides": [
     {
      "id": "m2s1",
      "title": "Recognizing Common Hazards",
      "bullets": [
       "Slips, trips, and falls.",
       "Electrical hazards.",
       "Poor housekeeping.",
       "Improper equipment use.",
       "Ergonomic risks.",
       "Workplace-specific hazards."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Preventing Accidents",
    "slides": [
     {
      "id": "m3s1",
      "title": "Preventing Accidents",
      "bullets": [
       "Maintaining clear walkways.",
       "Following procedures.",
       "Using equipment correctly.",
       "Wearing required protective equipment.",
       "Avoiding unsafe shortcuts."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Reporting Safety Concerns",
    "slides": [
     {
      "id": "m4s1",
      "title": "Reporting Safety Concerns",
      "bullets": [
       "Identifying unsafe conditions.",
       "Reporting near misses.",
       "Following company procedures.",
       "Communicating hazards.",
       "Understanding why prompt reporting matters."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Building a Safety-Conscious Workplace",
    "slides": [
     {
      "id": "m5s1",
      "title": "Building a Safety-Conscious Workplace",
      "bullets": [
       "Everyday safety habits.",
       "Encouraging coworkers to follow procedures.",
       "Participating in safety discussions.",
       "Learning from incidents.",
       "Maintaining awareness."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Hazard Hunt",
    "prompt": "Identify safety problems in workplace photographs."
   },
   {
    "id": "x2",
    "title": "Safe or Unsafe?",
    "prompt": "Evaluate common workplace behaviors."
   },
   {
    "id": "x3",
    "title": "Incident Scenario",
    "prompt": "Choose the correct response to an accident or near miss."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What should an employee do after identifying an unsafe workplace condition?",
     "options": [
      "Ignore it.",
      "Report it according to company procedures.",
      "Assume someone else will handle it.",
      "Wait until an accident occurs."
     ],
     "answer": 1,
     "explain": "The best answer is B: Report it according to company procedures."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What is a near miss?",
     "options": [
      "An incident that almost caused harm but did not result in injury or damage.",
      "A scheduled safety inspection.",
      "A completed accident report.",
      "A minor workplace disagreement."
     ],
     "answer": 0,
     "explain": "The best answer is A: An incident that almost caused harm but did not result in injury or damage."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "Why is housekeeping important for workplace safety?",
     "options": [
      "It makes the workplace look better but has no safety impact.",
      "It can reduce hazards such as trips, falls, and blocked exits.",
      "It eliminates the need for safety procedures.",
      "It is only relevant in warehouses."
     ],
     "answer": 1,
     "explain": "The best answer is B: It can reduce hazards such as trips, falls, and blocked exits."
    }
   ]
  },
  "compliance": true,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-emergency-preparedness",
  "name": "Emergency Preparedness",
  "description": "Employees should understand how to respond when an emergency occurs. This course introduces general emergency preparedness principles, including evacuation procedures, severe weather, fire response, communication, and knowing where to find workplace emergency information.",
  "emoji": "🚨",
  "color": "#e5484d",
  "category": "Safety & Compliance",
  "categoryFull": "Workplace Safety and Compliance",
  "minutes": 35,
  "length": "25–35 minutes",
  "objectives": [
   "Recognize common workplace emergencies.",
   "Understand the importance of emergency plans.",
   "Identify evacuation procedures and exits.",
   "Understand basic fire and severe-weather response principles.",
   "Know how to communicate during emergencies.",
   "Understand individual responsibilities during an emergency."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Workplace Emergencies",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Workplace Emergencies",
      "bullets": [
       "Common workplace emergencies.",
       "Fire and smoke.",
       "Severe weather.",
       "Medical emergencies.",
       "Security threats.",
       "Utility and equipment failures."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Emergency Plans and Procedures",
    "slides": [
     {
      "id": "m2s1",
      "title": "Emergency Plans and Procedures",
      "bullets": [
       "Understanding company emergency plans.",
       "Identifying evacuation routes.",
       "Knowing designated meeting locations.",
       "Understanding alarm systems.",
       "Knowing who is responsible for emergency coordination."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Fire and Evacuation Awareness",
    "slides": [
     {
      "id": "m3s1",
      "title": "Fire and Evacuation Awareness",
      "bullets": [
       "Recognizing fire hazards.",
       "Responding to alarms.",
       "Using evacuation routes.",
       "Avoiding elevators when evacuation procedures prohibit them.",
       "Accounting for employees after evacuation.",
       "Understanding that firefighting should only be attempted by appropriately trained individuals when safe."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Severe Weather and Other Emergencies",
    "slides": [
     {
      "id": "m4s1",
      "title": "Severe Weather and Other Emergencies",
      "bullets": [
       "Recognizing severe-weather alerts.",
       "Understanding shelter locations.",
       "Following local emergency instructions.",
       "Responding to security threats.",
       "Knowing when to contact emergency services."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Communication and Preparedness",
    "slides": [
     {
      "id": "m5s1",
      "title": "Communication and Preparedness",
      "bullets": [
       "Emergency contact information.",
       "Reporting incidents.",
       "Following official instructions.",
       "Understanding responsibilities for visitors and contractors.",
       "Reviewing emergency plans regularly."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Emergency Exit Challenge",
    "prompt": "Identify the appropriate evacuation route from a sample workplace layout."
   },
   {
    "id": "x2",
    "title": "What Would You Do?",
    "prompt": "Respond to fictional emergency situations."
   },
   {
    "id": "x3",
    "title": "Preparedness Check",
    "prompt": "Identify important information employees should know before an emergency occurs."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What should you do when a workplace evacuation alarm sounds?",
     "options": [
      "Finish your current task.",
      "Follow the established evacuation procedure.",
      "Wait for a coworker to leave first.",
      "Collect all personal belongings."
     ],
     "answer": 1,
     "explain": "The best answer is B: Follow the established evacuation procedure."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "Where should employees go after evacuating?",
     "options": [
      "Home immediately.",
      "To the designated assembly location.",
      "To the nearest parking space.",
      "Back inside to check for coworkers."
     ],
     "answer": 1,
     "explain": "The best answer is B: To the designated assembly location."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "What should employees do during a severe-weather emergency?",
     "options": [
      "Follow the workplace emergency plan and official instructions.",
      "Assume the weather will pass.",
      "Leave the building without checking procedures.",
      "Ignore alerts."
     ],
     "answer": 0,
     "explain": "The best answer is A: Follow the workplace emergency plan and official instructions."
    }
   ]
  },
  "compliance": true,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-workplace-harassment-prevention",
  "name": "Workplace Harassment Prevention",
  "description": "A respectful workplace requires employees to understand appropriate conduct, recognize harassment, and know how to report concerns. This course introduces workplace harassment prevention, inappropriate behavior, retaliation, reporting options, and the importance of maintaining professional boundaries.",
  "emoji": "🚫",
  "color": "#e5484d",
  "category": "Safety & Compliance",
  "categoryFull": "Workplace Safety and Compliance",
  "minutes": 45,
  "length": "35–45 minutes",
  "objectives": [
   "Understand what workplace harassment means.",
   "Recognize examples of inappropriate workplace behavior.",
   "Understand the importance of professional boundaries.",
   "Know how to report concerns.",
   "Understand retaliation and why it is prohibited.",
   "Recognize the responsibilities of employees and managers."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Workplace Harassment",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Workplace Harassment",
      "bullets": [
       "General definition of workplace harassment.",
       "Different forms of inappropriate conduct.",
       "Verbal, physical, and visual behavior.",
       "Workplace conduct that may violate company policies or applicable law.",
       "Understanding that harassment concerns should be taken seriously."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Recognizing Inappropriate Behavior",
    "slides": [
     {
      "id": "m2s1",
      "title": "Recognizing Inappropriate Behavior",
      "bullets": [
       "Offensive comments and jokes.",
       "Unwanted conduct.",
       "Bullying and intimidation.",
       "Discriminatory behavior.",
       "Inappropriate messages and digital communication.",
       "Repeated unwanted behavior."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Professional Boundaries and Respect",
    "slides": [
     {
      "id": "m3s1",
      "title": "Professional Boundaries and Respect",
      "bullets": [
       "Appropriate workplace interactions.",
       "Respecting personal boundaries.",
       "Understanding power differences.",
       "Professional communication.",
       "Recognizing the impact of workplace behavior."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Reporting and Responding to Concerns",
    "slides": [
     {
      "id": "m4s1",
      "title": "Reporting and Responding to Concerns",
      "bullets": [
       "Available reporting channels.",
       "Reporting concerns in good faith.",
       "Supporting coworkers who raise concerns.",
       "Management and HR responsibilities.",
       "Maintaining confidentiality as appropriate.",
       "Understanding that concerns should be investigated fairly."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Retaliation and Prevention",
    "slides": [
     {
      "id": "m5s1",
      "title": "Retaliation and Prevention",
      "bullets": [
       "What retaliation means.",
       "Examples of retaliatory conduct.",
       "Why retaliation is prohibited.",
       "Supporting employees who report concerns.",
       "Maintaining a respectful work environment."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Appropriate or Inappropriate?",
    "prompt": "Evaluate fictional workplace scenarios."
   },
   {
    "id": "x2",
    "title": "What Would You Do?",
    "prompt": "Choose an appropriate response to a harassment concern."
   },
   {
    "id": "x3",
    "title": "Reporting Scenario",
    "prompt": "Identify the proper reporting channels in a fictional organization."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What should an employee do if they experience or witness potential workplace harassment?",
     "options": [
      "Ignore it.",
      "Follow the organization's reporting procedures or seek assistance through an appropriate channel.",
      "Post about it publicly.",
      "Assume nothing can be done."
     ],
     "answer": 1,
     "explain": "The best answer is B: Follow the organization's reporting procedures or seek assistance through an appropriate channel."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What is retaliation?",
     "options": [
      "Providing constructive feedback.",
      "Taking an adverse action against someone because they raised a concern or participated in a protected process.",
      "Assigning normal job responsibilities.",
      "Conducting a performance review."
     ],
     "answer": 1,
     "explain": "The best answer is B: Taking an adverse action against someone because they raised a concern or participated in a protected process."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "Who is responsible for maintaining a respectful workplace?",
     "options": [
      "Only HR.",
      "Only managers.",
      "Everyone in the organization, with responsibilities that vary by role.",
      "Only senior leadership."
     ],
     "answer": 2,
     "explain": "The best answer is C: Everyone in the organization, with responsibilities that vary by role."
    }
   ]
  },
  "compliance": true,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-workplace-ethics-integrity",
  "name": "Workplace Ethics and Integrity",
  "description": "Ethical behavior builds trust between employees, customers, business partners, and organizations. This course teaches employees how to recognize ethical dilemmas, manage conflicts of interest, protect confidential information, and make decisions consistent with professional standards and company policies.",
  "emoji": "⚖️",
  "color": "#e5484d",
  "category": "Safety & Compliance",
  "categoryFull": "Workplace Safety and Compliance",
  "minutes": 40,
  "length": "30–40 minutes",
  "objectives": [
   "Understand workplace ethics and integrity.",
   "Recognize common ethical dilemmas.",
   "Identify potential conflicts of interest.",
   "Protect confidential information.",
   "Make responsible decisions.",
   "Understand reporting options for suspected misconduct."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Ethics and Integrity",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Ethics and Integrity",
      "bullets": [
       "What workplace ethics means.",
       "Honesty and accountability.",
       "Professional standards.",
       "Company policies and values.",
       "The importance of trust."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Recognizing Ethical Dilemmas",
    "slides": [
     {
      "id": "m2s1",
      "title": "Recognizing Ethical Dilemmas",
      "bullets": [
       "Conflicts between personal and professional interests.",
       "Pressure to ignore procedures.",
       "Misuse of company resources.",
       "Misrepresentation of information.",
       "Unfair treatment."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Conflicts of Interest",
    "slides": [
     {
      "id": "m3s1",
      "title": "Conflicts of Interest",
      "bullets": [
       "Personal relationships and business decisions.",
       "Gifts and entertainment.",
       "Outside employment.",
       "Financial interests.",
       "Disclosure and approval procedures."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Protecting Information and Resources",
    "slides": [
     {
      "id": "m4s1",
      "title": "Protecting Information and Resources",
      "bullets": [
       "Confidential information.",
       "Responsible use of company property.",
       "Accurate reporting.",
       "Financial integrity.",
       "Protecting customer and employee information."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Making Ethical Decisions",
    "slides": [
     {
      "id": "m5s1",
      "title": "Making Ethical Decisions",
      "bullets": [
       "Identifying the issue.",
       "Reviewing applicable policies.",
       "Considering who may be affected.",
       "Seeking guidance.",
       "Reporting suspected misconduct.",
       "Understanding protection against retaliation."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Ethics Challenge",
    "prompt": "Evaluate realistic workplace dilemmas."
   },
   {
    "id": "x2",
    "title": "Conflict of Interest?",
    "prompt": "Identify potential conflicts in different situations."
   },
   {
    "id": "x3",
    "title": "Decision Framework",
    "prompt": "Apply an ethical decision-making process to a fictional scenario."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What is a conflict of interest?",
     "options": [
      "A disagreement between coworkers.",
      "A situation where personal interests could improperly influence professional responsibilities.",
      "A difference in working styles.",
      "A disagreement about scheduling."
     ],
     "answer": 1,
     "explain": "The best answer is B: A situation where personal interests could improperly influence professional responsibilities."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "What should an employee do if asked to falsify a business report?",
     "options": [
      "Follow the instruction.",
      "Ignore the issue.",
      "Refuse to participate and report the concern through an appropriate channel.",
      "Change the report slightly."
     ],
     "answer": 2,
     "explain": "The best answer is C: Refuse to participate and report the concern through an appropriate channel."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "Why is transparency important when a potential conflict of interest arises?",
     "options": [
      "It allows the organization to evaluate and address the situation appropriately.",
      "It guarantees the employee will receive a promotion.",
      "It eliminates the need for company policies.",
      "It makes the conflict irrelevant."
     ],
     "answer": 0,
     "explain": "The best answer is A: It allows the organization to evaluate and address the situation appropriately."
    }
   ]
  },
  "compliance": true,
  "preloaded": true,
  "version": 1
 },
 {
  "id": "c-ergonomics-injury-prevention",
  "name": "Ergonomics and Injury Prevention",
  "description": "Ergonomics focuses on designing workspaces and tasks to reduce physical strain and support employee comfort and safety. This course introduces employees to basic ergonomic principles, workstation setup, posture, repetitive movement risks, and ways to recognize and report potential injury hazards.",
  "emoji": "🪑",
  "color": "#e5484d",
  "category": "Safety & Compliance",
  "categoryFull": "Workplace Safety and Compliance",
  "minutes": 35,
  "length": "25–35 minutes",
  "objectives": [
   "Understand basic ergonomic principles.",
   "Recognize common ergonomic risks.",
   "Set up a workstation appropriately.",
   "Understand the importance of movement and breaks.",
   "Recognize early signs of physical strain.",
   "Report potential workplace injury concerns."
  ],
  "modules": [
   {
    "id": "m1",
    "title": "Understanding Ergonomics",
    "slides": [
     {
      "id": "m1s1",
      "title": "Understanding Ergonomics",
      "bullets": [
       "What ergonomics means.",
       "How work conditions affect the body.",
       "Common ergonomic problems.",
       "Repetitive movements and awkward postures.",
       "Why prevention matters."
      ]
     }
    ]
   },
   {
    "id": "m2",
    "title": "Office and Computer Workstations",
    "slides": [
     {
      "id": "m2s1",
      "title": "Office and Computer Workstations",
      "bullets": [
       "Chair and desk positioning.",
       "Monitor height and distance.",
       "Keyboard and mouse placement.",
       "Neutral posture.",
       "Lighting and screen positioning."
      ]
     }
    ]
   },
   {
    "id": "m3",
    "title": "Movement and Repetitive Tasks",
    "slides": [
     {
      "id": "m3s1",
      "title": "Movement and Repetitive Tasks",
      "bullets": [
       "Changing positions throughout the day.",
       "Appropriate breaks.",
       "Reducing repetitive strain.",
       "Safe movement habits.",
       "Recognizing fatigue and discomfort."
      ]
     }
    ]
   },
   {
    "id": "m4",
    "title": "Ergonomics Beyond the Office",
    "slides": [
     {
      "id": "m4s1",
      "title": "Ergonomics Beyond the Office",
      "bullets": [
       "General lifting principles.",
       "Reaching and carrying.",
       "Standing workstations.",
       "Repetitive physical tasks.",
       "Recognizing task-specific risks."
      ]
     }
    ]
   },
   {
    "id": "m5",
    "title": "Recognizing and Reporting Problems",
    "slides": [
     {
      "id": "m5s1",
      "title": "Recognizing and Reporting Problems",
      "bullets": [
       "Early signs of discomfort.",
       "Reporting unsafe work conditions.",
       "Requesting workstation adjustments.",
       "Following workplace safety procedures.",
       "Understanding when professional evaluation may be appropriate."
      ]
     }
    ]
   }
  ],
  "exercises": [
   {
    "id": "x1",
    "title": "Workstation Makeover",
    "prompt": "Identify ergonomic problems in a sample workstation."
   },
   {
    "id": "x2",
    "title": "Spot the Risk",
    "prompt": "Review images of common workplace tasks and identify potential hazards."
   },
   {
    "id": "x3",
    "title": "Ergonomic Checklist",
    "prompt": "Complete a basic workstation review."
   }
  ],
  "quiz": {
   "questions": [
    {
     "id": "q1",
     "type": "mc",
     "q": "What is an example of good workstation ergonomics?",
     "options": [
      "Placing the monitor at an appropriate height and maintaining a comfortable posture.",
      "Keeping the keyboard far away.",
      "Working in the same position all day.",
      "Reaching repeatedly for frequently used items."
     ],
     "answer": 0,
     "explain": "The best answer is A: Placing the monitor at an appropriate height and maintaining a comfortable posture."
    },
    {
     "id": "q2",
     "type": "mc",
     "q": "Why is changing positions throughout the workday helpful?",
     "options": [
      "It eliminates every injury risk.",
      "It can reduce prolonged static posture and physical strain.",
      "It removes the need for an appropriate workstation.",
      "It guarantees perfect posture."
     ],
     "answer": 1,
     "explain": "The best answer is B: It can reduce prolonged static posture and physical strain."
    },
    {
     "id": "q3",
     "type": "mc",
     "q": "What should an employee do if a workstation causes recurring discomfort?",
     "options": [
      "Ignore it.",
      "Make an unauthorized equipment modification.",
      "Report the concern and request an appropriate assessment or adjustment.",
      "Wait until the discomfort becomes severe."
     ],
     "answer": 2,
     "explain": "The best answer is C: Report the concern and request an appropriate assessment or adjustment."
    }
   ]
  },
  "compliance": true,
  "preloaded": true,
  "version": 1
 }
];
