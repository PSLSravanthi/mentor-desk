/* ===== MentorDesk data: domains, question bank, skill phrases ===== */

const DOMAINS = [
  { id: "behavioral", label: "Behavioral (All Domains)" },
  { id: "software", label: "Software Engineering" },
  { id: "data", label: "Data & Analytics" },
  { id: "product", label: "Product Management" },
  { id: "marketing", label: "Marketing" },
  { id: "sales", label: "Sales" },
  { id: "finance", label: "Finance" },
  { id: "hr", label: "Human Resources" },
  { id: "healthcare", label: "Healthcare" }
];

/* level: entry | mid | senior */
const QUESTIONS = [
  // ---- Behavioral ----
  { domain: "behavioral", level: "entry", q: "Tell me about yourself.",
    covers: ["A 60–90 second pitch: present role → key achievements → why this role", "Tailor the story to the job you're interviewing for", "End with enthusiasm for this specific opportunity"],
    pitfall: "Reciting your resume chronologically or going over 2 minutes." },
  { domain: "behavioral", level: "entry", q: "Why do you want to leave your current job?",
    covers: ["Stay positive — focus on what you're moving toward, not away from", "Growth, scope, learning, or mission alignment are safe motivators", "Never criticize your current employer or manager"],
    pitfall: "Sounding bitter or making it about salary alone." },
  { domain: "behavioral", level: "mid", q: "Tell me about a time you disagreed with your manager.",
    covers: ["Show respect for the manager while standing by data", "Explain how you presented your case with evidence", "Show the resolution and what you learned, even if you 'lost'"],
    pitfall: "Making the manager the villain, or claiming you've never disagreed." },
  { domain: "behavioral", level: "mid", q: "Describe a time you failed. What did you learn?",
    covers: ["Pick a real failure with real stakes — not a humblebrag", "Own your part without blaming others", "Spend most of the answer on the lesson and how you applied it since"],
    pitfall: "Choosing a fake failure like 'I work too hard'." },
  { domain: "behavioral", level: "mid", q: "Tell me about a time you handled a difficult stakeholder or customer.",
    covers: ["Show empathy and active listening first", "Explain how you found the underlying concern behind the complaint", "Quantify the outcome — retention, satisfaction, unblocked project"],
    pitfall: "Framing the stakeholder as unreasonable instead of showing your influence skills." },
  { domain: "behavioral", level: "senior", q: "Tell me about a time you led a team through a major change.",
    covers: ["Set context: what changed and why it was hard", "Communication strategy — how you brought people along", "Results plus how you supported people who struggled"],
    pitfall: "Focusing on the process and forgetting the people side." },
  { domain: "behavioral", level: "senior", q: "How do you prioritize when everything is urgent?",
    covers: ["Name a framework (impact vs effort, RICE, MoSCoW) but show judgment beyond it", "Give a real example with competing executive demands", "Show how you communicated trade-offs to stakeholders"],
    pitfall: "Claiming you just 'work harder' to do everything." },
  { domain: "behavioral", level: "entry", q: "Where do you see yourself in five years?",
    covers: ["Show ambition aligned with a realistic path at this company", "Emphasize skills you want to build, not just titles", "Connect it to the role you're interviewing for"],
    pitfall: "Saying 'in your seat' or admitting you have no idea." },

  // ---- Software ----
  { domain: "software", level: "entry", q: "Explain the difference between an array and a linked list. When would you use each?",
    covers: ["Contiguous memory vs pointer-chained nodes", "O(1) index access vs O(1) insert/delete at known positions", "Cache locality matters in practice — arrays usually win"],
    pitfall: "Only reciting Big-O without a practical use case." },
  { domain: "software", level: "entry", q: "What happens when you type a URL into a browser and press Enter?",
    covers: ["DNS resolution → TCP/TLS handshake → HTTP request", "Server processing, response, and status codes", "Browser parsing, rendering, and subsequent asset requests"],
    pitfall: "Going too deep on one step and running out of time for the rest." },
  { domain: "software", level: "mid", q: "How would you design a rate limiter for an API?",
    covers: ["Algorithms: token bucket, sliding window, fixed window trade-offs", "Where state lives: in-memory vs Redis for distributed systems", "What to return (429, Retry-After) and how to handle bursts"],
    pitfall: "Ignoring the distributed case — a single-server counter doesn't scale." },
  { domain: "software", level: "mid", q: "Describe a production bug you diagnosed. How did you find the root cause?",
    covers: ["Systematic narrowing: logs, metrics, reproduction, bisection", "How you mitigated impact for users while investigating", "The fix and what you changed to prevent recurrence (tests, alerts)"],
    pitfall: "Jumping to the fix without showing your debugging method." },
  { domain: "software", level: "senior", q: "How do you approach designing a system for 10x scale?",
    covers: ["Identify actual bottlenecks with data before redesigning", "Horizontal scaling, caching layers, async processing, data partitioning", "Trade-offs: consistency vs availability, cost vs complexity"],
    pitfall: "Proposing microservices for everything without justifying the complexity." },
  { domain: "software", level: "senior", q: "How do you raise code quality across a team without slowing delivery?",
    covers: ["Automate the floor: CI, linting, test coverage gates", "Code review culture — teaching reviews, not gatekeeping", "Measuring outcomes: defect escape rate, lead time"],
    pitfall: "Presenting quality and speed as a pure trade-off." },

  // ---- Data ----
  { domain: "data", level: "entry", q: "Explain the difference between INNER JOIN and LEFT JOIN with an example.",
    covers: ["INNER keeps only matches; LEFT keeps all left rows with NULLs", "A concrete example: customers with and without orders", "Mention row-count implications for aggregations"],
    pitfall: "Not knowing what happens to non-matching rows." },
  { domain: "data", level: "entry", q: "What is the difference between correlation and causation?",
    covers: ["Correlation is association; causation requires controlled comparison", "Confounders and a real-world example (ice cream vs drowning)", "How A/B tests or natural experiments establish causality"],
    pitfall: "No example — this question is entirely about explaining clearly." },
  { domain: "data", level: "mid", q: "How would you design an A/B test for a new checkout flow?",
    covers: ["Hypothesis, primary metric, and guardrail metrics", "Sample size / power calculation and test duration", "Randomization unit, novelty effects, and how you'd read the results"],
    pitfall: "Skipping sample size — peeking early invalidates results." },
  { domain: "data", level: "mid", q: "A dashboard metric dropped 20% overnight. Walk me through your investigation.",
    covers: ["Check data pipeline / instrumentation first — is it real?", "Segment: by platform, region, user cohort to isolate the change", "Correlate with releases, campaigns, seasonality, external events"],
    pitfall: "Assuming the drop is real before ruling out tracking bugs." },
  { domain: "data", level: "senior", q: "How do you decide between a simple model and a complex one?",
    covers: ["Baseline first — measure the lift complexity actually buys", "Operational cost: latency, retraining, explainability, maintenance", "Business context: when interpretability is a requirement"],
    pitfall: "Defaulting to the fanciest model to impress." },

  // ---- Product ----
  { domain: "product", level: "entry", q: "How would you improve your favorite product?",
    covers: ["Structure: users → problems → prioritized solutions → metrics", "Pick one user segment and go deep on their pain point", "Define how you'd measure success"],
    pitfall: "Listing features without connecting them to a user problem." },
  { domain: "product", level: "mid", q: "How do you prioritize a product backlog with limited engineering capacity?",
    covers: ["A framework (RICE, weighted scoring) applied to a real example", "How you handle loud stakeholders vs quiet data", "Communicating what you're NOT doing and why"],
    pitfall: "Pretending frameworks decide — judgment and trade-offs are the point." },
  { domain: "product", level: "mid", q: "Tell me about a product decision you got wrong.",
    covers: ["The signal you misread and why the call seemed right at the time", "How you detected it — metrics, user feedback", "How you corrected course and changed your process"],
    pitfall: "Choosing a low-stakes example that shows no real judgment." },
  { domain: "product", level: "senior", q: "How do you set and defend a product roadmap with executives?",
    covers: ["Tie the roadmap to company strategy and measurable outcomes", "How you handle top-down feature requests that don't fit", "Sequencing bets: quick wins vs long-term platform investments"],
    pitfall: "Presenting the roadmap as a feature list instead of an outcome plan." },

  // ---- Marketing ----
  { domain: "marketing", level: "entry", q: "How do you measure the success of a marketing campaign?",
    covers: ["Tie metrics to the campaign goal: awareness vs conversion vs retention", "Funnel metrics: impressions → CTR → conversion → CAC/ROAS", "Attribution challenges and how you account for them"],
    pitfall: "Only mentioning vanity metrics like likes and impressions." },
  { domain: "marketing", level: "mid", q: "A campaign is underperforming mid-flight. What do you do?",
    covers: ["Diagnose which funnel stage is failing — creative, targeting, or landing page", "Quick tests you'd run and how fast you'd read them", "When to optimize vs when to kill the campaign"],
    pitfall: "Vague 'I'd optimize it' without a diagnostic sequence." },
  { domain: "marketing", level: "senior", q: "How would you allocate a marketing budget across channels?",
    covers: ["Start from goals and unit economics (LTV:CAC by channel)", "Portfolio thinking: proven channels vs experimental bets", "Measurement plan and reallocation cadence"],
    pitfall: "Allocating by habit ('we always do paid social') instead of by data." },

  // ---- Sales ----
  { domain: "sales", level: "entry", q: "Sell me this pen.",
    covers: ["Discover first — ask questions about needs before pitching", "Sell the outcome, not the features", "Close with a concrete ask"],
    pitfall: "Launching into features without asking a single question." },
  { domain: "sales", level: "mid", q: "Walk me through your sales process from lead to close.",
    covers: ["A named methodology (SPIN, MEDDIC, Challenger) applied to a real deal", "How you qualify out early to protect your pipeline", "Metrics: conversion rates by stage, cycle length, average deal size"],
    pitfall: "No numbers — sales answers without metrics don't land." },
  { domain: "sales", level: "senior", q: "How do you handle a deal that's stalled at the decision stage?",
    covers: ["Diagnose: missing champion, unclear ROI, competing priority?", "Multi-threading and creating urgency without discount desperation", "A real example with the outcome"],
    pitfall: "Defaulting to 'offer a discount' as the only lever." },

  // ---- Finance ----
  { domain: "finance", level: "entry", q: "Walk me through the three financial statements and how they connect.",
    covers: ["Income statement → net income flows to equity and cash flow", "Balance sheet ties: cash, retained earnings", "A concrete example: how a $10 depreciation change flows through all three"],
    pitfall: "Describing each statement in isolation without the linkages." },
  { domain: "finance", level: "mid", q: "How would you evaluate whether a company should make a major capital investment?",
    covers: ["NPV / IRR / payback with the assumptions that drive them", "Sensitivity analysis on key drivers", "Strategic factors beyond the model"],
    pitfall: "Presenting the model output as the answer without questioning assumptions." },
  { domain: "finance", level: "senior", q: "Tell me about a time your financial analysis changed a business decision.",
    covers: ["The decision at stake and what the initial assumption was", "Your analysis and how you communicated it to non-finance leaders", "The outcome in money saved/earned"],
    pitfall: "Describing the spreadsheet instead of the influence and the outcome." },

  // ---- HR ----
  { domain: "hr", level: "entry", q: "How do you handle a confidential complaint against a popular manager?",
    covers: ["Process integrity: documentation, impartial investigation", "Protecting the complainant from retaliation", "Balancing confidentiality with the duty to act"],
    pitfall: "Suggesting informal resolution for a formal complaint." },
  { domain: "hr", level: "mid", q: "How would you reduce attrition in a team with high turnover?",
    covers: ["Diagnose first: exit interviews, engagement data, manager quality", "Separate compensation issues from culture/growth issues", "A measurable retention plan with a timeline"],
    pitfall: "Proposing perks before diagnosing the actual cause." },
  { domain: "hr", level: "senior", q: "How do you partner with leadership on a workforce restructuring?",
    covers: ["Balancing business needs, legal compliance, and humane treatment", "Communication planning and manager enablement", "Supporting remaining employees — survivor morale is the hidden cost"],
    pitfall: "Treating it as purely a legal/process exercise." },

  // ---- Healthcare ----
  { domain: "healthcare", level: "entry", q: "How do you handle a disagreement with a colleague about patient care?",
    covers: ["Patient safety first — escalation paths and when to use them", "Respectful, evidence-based communication (SBAR framework)", "A real example showing collaboration, not conflict"],
    pitfall: "Avoiding the conflict instead of showing constructive escalation." },
  { domain: "healthcare", level: "mid", q: "Describe a time you had to deliver difficult news to a patient or family.",
    covers: ["Preparation, setting, and empathy-first communication", "Checking understanding and allowing silence", "Follow-up support and coordination with the care team"],
    pitfall: "Focusing on the clinical facts and skipping the human approach." },
  { domain: "healthcare", level: "senior", q: "How would you improve patient outcomes on a unit with limited staffing?",
    covers: ["Data-driven triage of highest-impact interventions", "Workflow redesign, delegation, and technology levers", "Staff wellbeing as a patient-safety factor"],
    pitfall: "Answers that just require 'more staff' — show resourcefulness." }
];

/* ===== Question sections (focus areas) ===== */
const SECTIONS = [
  { id: "all", label: "All sections" },
  { id: "technical", label: "🛠️ Technical" },
  { id: "behavioral", label: "💬 Behavioural" },
  { id: "leadership", label: "🧭 Leadership" },
  { id: "situational", label: "🎬 Situational" }
];

/* Tag every question with a section type. */
const LEADERSHIP_QS = new Set([
  "Tell me about a time you led a team through a major change.",
  "How do you raise code quality across a team without slowing delivery?",
  "How do you set and defend a product roadmap with executives?",
  "How would you allocate a marketing budget across channels?",
  "How do you partner with leadership on a workforce restructuring?",
  "How would you improve patient outcomes on a unit with limited staffing?"
]);
const SITUATIONAL_QS = new Set([
  "How do you prioritize when everything is urgent?",
  "A dashboard metric dropped 20% overnight. Walk me through your investigation.",
  "How would you improve your favorite product?",
  "How do you prioritize a product backlog with limited engineering capacity?",
  "A campaign is underperforming mid-flight. What do you do?",
  "Sell me this pen.",
  "How do you handle a deal that's stalled at the decision stage?",
  "How do you handle a confidential complaint against a popular manager?",
  "How would you reduce attrition in a team with high turnover?"
]);
QUESTIONS.forEach((q) => {
  if (LEADERSHIP_QS.has(q.q)) q.type = "leadership";
  else if (SITUATIONAL_QS.has(q.q)) q.type = "situational";
  else if (/^(tell me about a time|describe a time)/i.test(q.q)) q.type = "behavioral";
  else if (["software", "data", "finance"].includes(q.domain)) q.type = "technical";
  else if (q.q === "Walk me through your sales process from lead to close." ||
           q.q === "How do you measure the success of a marketing campaign?") q.type = "technical";
  else q.type = "behavioral";
});

/* Single-word skills worth surfacing from a resume (multi-word phrases come from SKILL_PHRASES). */
const KNOWN_SKILLS = new Set(("sql,python,java,javascript,typescript,react,angular,node,excel,tableau,jira,aws,azure,gcp," +
  "docker,kubernetes,salesforce,seo,sem,crm,git,linux,figma,photoshop,sap,oracle,mysql,postgresql,mongodb,redis," +
  "html,css,scrum,kanban,negotiation,forecasting,budgeting,recruiting,onboarding,payroll,compliance,auditing," +
  "taxation,nursing,radiology,phlebotomy,spark,hadoop,kafka,dotnet,c#,php,ruby,swift,kotlin").split(","));

/* Skill-specific interview questions used to build the "From your resume" technical section. */
const SKILL_QUESTIONS = {
  "sql": [
    { q: "You need to find and remove duplicate customer records in SQL. Walk me through your approach.",
      covers: ["Detecting duplicates with GROUP BY … HAVING or ROW_NUMBER()", "Deciding which record to keep (latest, most complete)", "Deleting safely — verify first, use a transaction or soft delete"],
      pitfall: "Jumping straight to DELETE without explaining how you'd verify what gets removed." },
    { q: "Explain the difference between WHERE and HAVING, with an example from your own work.",
      covers: ["WHERE filters rows before grouping; HAVING filters after aggregation", "A real query you wrote that needed both", "Why filtering early matters for performance"],
      pitfall: "A textbook definition with no real example — interviewers want applied knowledge." }
  ],
  "python": [
    { q: "Tell me about a problem you automated or solved with Python. What did the code actually do?",
      covers: ["The manual pain point and why Python fit", "Libraries you used (pandas, requests…) and one key design choice", "Time saved or errors reduced — quantify it"],
      pitfall: "Naming libraries without explaining what you actually built with them." }
  ],
  "microsoft excel": [
    { q: "What's the most advanced thing you've built in Excel, and what decision did it drive?",
      covers: ["Features used: pivot tables, XLOOKUP/INDEX-MATCH, macros, Power Query", "Who used it and how often", "The decision or time saving it enabled"],
      pitfall: "Calling basic formulas 'advanced' — be honest and specific about your level." }
  ],
  "power bi": [
    { q: "Walk me through a dashboard you built in Power BI. Who used it and what changed because of it?",
      covers: ["The business question the dashboard answered", "Your data model and refresh strategy, briefly", "A decision a stakeholder made differently because of it"],
      pitfall: "Describing the visuals instead of the decisions they enabled." }
  ],
  "tableau": [
    { q: "Tell me about a Tableau dashboard you're proud of. What made it effective?",
      covers: ["The audience and the question it answered", "Design choices: filters, drill-downs, calculated fields", "Evidence people actually used it"],
      pitfall: "Focusing on chart aesthetics over decision usefulness." }
  ],
  "data analysis": [
    { q: "Tell me about an analysis you did that changed a business decision.",
      covers: ["The question, your method, and the data quality issues you handled", "The insight in one plain-English sentence", "What the business did differently and the measurable result"],
      pitfall: "Explaining the process but forgetting the 'so what'." }
  ],
  "stakeholder management": [
    { q: "Describe a time two stakeholders wanted opposite things. How did you land it?",
      covers: ["How you surfaced the real interests behind each position", "The data or trade-off framework you used to decide", "How you kept the 'losing' stakeholder on side"],
      pitfall: "Claiming you made everyone happy — interviewers know that's rare." }
  ],
  "market research": [
    { q: "Walk me through a piece of market research you ran end-to-end.",
      covers: ["Methodology choice (surveys, interviews, competitor data) and why", "Sample and bias limitations you accounted for", "How the findings shaped the product or campaign"],
      pitfall: "Presenting findings without acknowledging their limitations." }
  ],
  "project management": [
    { q: "Tell me about a project that started slipping. How did you get it back on track?",
      covers: ["How you spotted the slip early", "The recovery lever you pulled — scope, resources, or timeline — and the trade-off", "What you changed in your process afterwards"],
      pitfall: "Blaming the team or the client for the slip." }
  ],
  "digital marketing": [
    { q: "Which campaign are you proudest of? Walk me through targeting, budget, and results.",
      covers: ["Audience, channel, and creative choices", "Budget and the CAC/ROAS you achieved", "One thing you'd do differently next time"],
      pitfall: "Leading with vanity metrics — start with revenue or conversion impact." }
  ],
  "customer service": [
    { q: "Tell me about the most difficult customer you've handled. What happened?",
      covers: ["Staying calm and listening for the real issue", "The resolution and any policy you flexed (and why)", "Whether they stayed a customer — the outcome"],
      pitfall: "Making the customer the villain of the story." }
  ],
  "financial analysis": [
    { q: "Walk me through a financial model or analysis you built that leadership relied on.",
      covers: ["The decision it supported and the key assumptions", "How you sanity-checked and stress-tested it", "The outcome in money terms"],
      pitfall: "Detailing spreadsheet mechanics instead of the decision impact." }
  ],
  "machine learning": [
    { q: "Take a model you've built: walk me from problem framing to production.",
      covers: ["Why ML over rules, and the baseline you had to beat", "Features, model choice, and your evaluation metric — and why that metric", "Monitoring or drift handling after deployment"],
      pitfall: "Skipping the baseline — always show the lift over the simple approach." }
  ],
  "agile methodology": [
    { q: "How does agile actually work on your team — and what would you improve about it?",
      covers: ["Your ceremonies and your role in them", "A concrete example of adapting mid-sprint", "One honest criticism and your proposed fix"],
      pitfall: "Reciting the Agile Manifesto instead of lived experience." }
  ]
};

/* ===== Company prep data ===== */
const COMPANIES = [
  {
    id: "google", name: "Google", emoji: "🔍", industry: "Technology",
    about: "Google scores every interview on four attributes: general cognitive ability, leadership, role-related knowledge, and 'Googleyness' — comfort with ambiguity, intellectual humility, and evidence-based thinking. A hiring committee reviews written feedback from all rounds, so consistency matters more than one brilliant round.",
    values: ["Focus on the user", "Data beats opinion", "Intellectual humility", "Comfort with ambiguity", "Think 10x, not 10%"],
    process: [
      ["Recruiter screen", "20–30 minutes on your background and motivation."],
      ["Phone / virtual screens", "1–2 rounds of role questions — coding for engineers, case-style for other roles."],
      ["Onsite loop", "4–5 rounds covering role skills, leadership, general problem solving, and Googleyness."],
      ["Hiring committee", "A separate committee reviews all written feedback and makes the call."]
    ],
    questions: [
      { q: "Tell me about a time you used data to change someone's mind.", tip: "Google explicitly screens for evidence-first thinking. Name the data, the resistance, and how the decision changed." },
      { q: "How would you improve your favorite Google product?", tip: "Structure it: pick one user segment → their problem → 2–3 solutions → how you'd measure success." },
      { q: "Describe a time you took a big risk and failed.", tip: "Intellectual humility is scored. Own the failure honestly and spend half the answer on what you changed since." },
      { q: "Tell me about a time you had to make progress with ambiguous requirements.", tip: "Show how you created clarity: the questions you asked, the scope you defined, how you iterated." }
    ],
    tips: [
      "Every interviewer writes detailed feedback for the committee — aim to be consistently strong across all rounds.",
      "Quantify everything. Google's culture is data-obsessed and vague claims land poorly.",
      "Prepare a crisp 'Why Google?' tied to a specific product or mission area, not the brand."
    ]
  },
  {
    id: "amazon", name: "Amazon", emoji: "📦", industry: "E-commerce & Cloud",
    about: "Amazon interviews revolve almost entirely around its 16 Leadership Principles. Every behavioral question maps to one, interviewers grade your stories against them, and a 'Bar Raiser' — a trained interviewer from outside the team with veto power — joins every loop.",
    values: ["Customer Obsession", "Ownership", "Dive Deep", "Bias for Action", "Deliver Results", "Earn Trust", "Disagree & Commit"],
    process: [
      ["Application & online assessment", "Role-specific assessment; work simulation for many roles."],
      ["Phone screens", "1–2 rounds mixing role skills with Leadership Principle questions."],
      ["The Loop", "4–6 back-to-back interviews, each assigned specific Leadership Principles."],
      ["Bar Raiser", "One loop interviewer is a Bar Raiser — objective, from another team, with veto power."]
    ],
    questions: [
      { q: "Tell me about a time you disagreed with a decision but committed to it anyway.", tip: "Disagree & Commit. Show you pushed back with data, then executed the final call wholeheartedly." },
      { q: "Describe a time you went above and beyond for a customer.", tip: "Customer Obsession is principle #1. Internal customers count — quantify the outcome for them." },
      { q: "Tell me about a time you made an important decision with incomplete information.", tip: "Bias for Action. Explain the risk you weighed, why waiting was worse, and the result." },
      { q: "Walk me through the most complex problem you've solved. How deep did you go?", tip: "Dive Deep. Bar Raisers probe details relentlessly — pick a story where you truly know the mechanics." },
      { q: "Tell me about a time you missed a goal or deadline.", tip: "Deliver Results + Ownership. No blame-shifting — own it, show the recovery and the process fix." }
    ],
    tips: [
      "STAR format is non-negotiable at Amazon — interviewers are trained on it.",
      "Prepare 8–10 stories and map each to 2+ Leadership Principles; you'll reuse them across the loop.",
      "Say 'I', not 'we'. Interviewers are instructed to dig for your individual contribution.",
      "Expect follow-ups on every number you mention — never inflate."
    ]
  },
  {
    id: "microsoft", name: "Microsoft", emoji: "🪟", industry: "Technology",
    about: "Microsoft's interviews center on growth mindset — Satya Nadella's 'learn-it-all beats know-it-all' culture. Interviewers look for how you learn from failure, collaborate across teams, and grow others, not just what you already know.",
    values: ["Growth mindset", "Customer obsessed", "Diverse & inclusive", "One Microsoft", "Making a difference"],
    process: [
      ["Recruiter screen", "Background, motivation, and team fit."],
      ["Technical / role screen", "1 round validating core skills for the role."],
      ["Virtual loop", "4–5 rounds mixing role skills with behavioral questions."],
      ["'As Appropriate' round", "A senior leader takes the final call, often weighing culture contribution."]
    ],
    questions: [
      { q: "Tell me about a time you failed and what you learned from it.", tip: "The single most Microsoft question. Spend most of your answer on the learning and where you applied it later." },
      { q: "Describe a time you worked with a team outside your own to deliver something.", tip: "'One Microsoft' — cross-team collaboration is scored. Show how you aligned different priorities." },
      { q: "Why Microsoft, and why this team?", tip: "Reference the team's actual products (Azure, M365, Copilot…) and connect them to your own direction." },
      { q: "How do you keep your skills current?", tip: "Growth mindset again — give concrete, recent examples of something you taught yourself." }
    ],
    tips: [
      "Frame every story around learning and growth, even the successes.",
      "Collaboration beats solo heroics here — balance 'I' with genuine credit to partners.",
      "Know what the team ships and one recent announcement about it."
    ]
  },
  {
    id: "meta", name: "Meta", emoji: "♾️", industry: "Social Technology",
    about: "Meta optimizes for impact and speed. Interviewers want evidence you ship fast, measure what you shipped, and communicate directly. Behavioral rounds (internally 'Jedi' interviews for engineers) probe how you handle feedback, conflict, and scale.",
    values: ["Move fast", "Focus on long-term impact", "Build awesome things", "Be direct and respect your colleagues", "Live in the future"],
    process: [
      ["Recruiter screen", "Role, level, and process overview."],
      ["Screening round", "1–2 technical or role-craft interviews."],
      ["Full loop", "3–5 rounds: role craft plus a dedicated behavioral round."],
      ["Debrief & leveling", "Interviewers debrief together; level is set by the pack of evidence."]
    ],
    questions: [
      { q: "Tell me about your highest-impact project. How did you measure the impact?", tip: "Impact is the currency at Meta. Lead with the metric moved and the number of users affected." },
      { q: "Describe a time you shipped something fast and iterated on it.", tip: "Show pragmatic quality: what you cut, what you monitored, and how v2 improved on v1." },
      { q: "Tell me about the hardest feedback you've received. What did you do?", tip: "'Be direct' cuts both ways — show you take blunt feedback without defensiveness." },
      { q: "Tell me about a time you had a conflict with a peer. How was it resolved?", tip: "Directness + respect. Show you addressed it head-on with the person, not around them." }
    ],
    tips: [
      "Quantify reach — users, requests, revenue. 'Improved the flow' means nothing without a number.",
      "Meta levels you from the interview evidence; senior candidates must show scope and influence beyond their team.",
      "Practice being concise — interviewers cover a lot of ground per round."
    ]
  },
  {
    id: "tcs", name: "TCS", emoji: "🏛️", industry: "IT Services & Consulting",
    about: "TCS (a Tata Group company and India's largest IT services firm) hires at scale through the NQT for freshers and skill-based panels for laterals. Interviews test fundamentals, honesty about your resume, adaptability across technologies, and long-term commitment.",
    values: ["Integrity", "Responsibility", "Excellence", "Pioneering", "Unity"],
    process: [
      ["TCS NQT / online test", "Aptitude, reasoning, verbal, and coding sections."],
      ["Technical interview", "Fundamentals of your stack plus a deep walk-through of your projects."],
      ["Managerial round", "Scenario and pressure questions — how you handle deadlines, conflicts, clients."],
      ["HR round", "Relocation, shift flexibility, service agreement, and background verification."]
    ],
    questions: [
      { q: "Walk me through your most recent project. What was your specific contribution?", tip: "They probe everything on your resume. Be precise about YOUR modules, decisions, and challenges." },
      { q: "Are you comfortable relocating or working on any technology we assign?", tip: "Genuine flexibility matters in services — a hesitant answer here is a common rejection reason." },
      { q: "Why TCS over other IT services companies?", tip: "Mention scale, Tata values, learning platforms, and global clients — with a personal reason attached." },
      { q: "Explain a core concept from your field to a non-technical person.", tip: "Communication is half the evaluation. Practice a 60-second plain-language explanation." }
    ],
    tips: [
      "Revise fundamentals — TCS panels start from basics and go deeper only if you're solid.",
      "Never write anything on your resume you can't defend for five minutes.",
      "Know TCS basics: Tata Group, global footprint, and one recent TCS news item."
    ]
  },
  {
    id: "infosys", name: "Infosys", emoji: "💠", industry: "IT Services & Consulting",
    about: "Infosys interviews are structured around its C-LIFE values and weigh communication heavily. Freshers face an online assessment then technical + HR rounds; laterals get skill-specific panels. Showing willingness to learn assigned technologies is essential.",
    values: ["Client value", "Leadership by example", "Integrity & transparency", "Fairness", "Excellence"],
    process: [
      ["Online assessment", "Aptitude, logical reasoning, verbal ability — plus coding for engineering roles."],
      ["Technical interview", "Your core skills, projects, and problem-solving approach."],
      ["HR interview", "Values fit, flexibility, communication, and career intent."]
    ],
    questions: [
      { q: "What do you know about Infosys?", tip: "Know C-LIFE values, key offerings (like Topaz for AI), and one recent headline. Generic answers stand out badly." },
      { q: "Explain a project where you used your strongest skill end-to-end.", tip: "Structure: problem → your approach → tools → measurable result. Keep it under two minutes." },
      { q: "Are you open to learning a completely new technology if the project needs it?", tip: "Say yes with proof — name a time you picked up a new tool quickly." },
      { q: "Where do you see yourself at Infosys in five years?", tip: "Show a growth path within the company — services firms invest in people who plan to stay." }
    ],
    tips: [
      "Communication is explicitly scored — speak in complete, confident sentences.",
      "Certifications (cloud, data, language) genuinely move the needle here.",
      "Practice the verbal section — many strong candidates lose out on English assessment."
    ]
  },
  {
    id: "accenture", name: "Accenture", emoji: "🔺", industry: "Consulting & Technology",
    about: "Accenture assesses communication as heavily as technical skill — there's a dedicated communication assessment in the funnel. Interviews lean on client scenarios: how you'd explain, adapt, and stay professional when the client pushes back.",
    values: ["Client value creation", "One global network", "Respect for the individual", "Best people", "Integrity", "Stewardship"],
    process: [
      ["Cognitive & technical assessment", "Aptitude plus role-specific technical MCQs."],
      ["Communication assessment", "Automated spoken-English evaluation (SVAR or similar)."],
      ["Technical + HR interview", "Often a single combined round covering skills, scenarios, and fit."]
    ],
    questions: [
      { q: "A client rejects your team's recommendation. What do you do?", tip: "Listen first, find the underlying concern, bring data, and know when to escalate vs adapt." },
      { q: "Tell me about a time you had to adapt to a sudden change in plans.", tip: "Consulting is constant change — show composure and a fast, structured re-plan." },
      { q: "How would you explain a technical concept to a non-technical client?", tip: "Actually do it in the interview: pick a concept and explain it with a everyday analogy." },
      { q: "Why consulting, and why Accenture?", tip: "Show you understand the consulting lifestyle — variety, clients, travel — and want it." }
    ],
    tips: [
      "Practice speaking clearly and at a steady pace — the communication assessment filters many candidates.",
      "Frame stories around clients and outcomes, not just technology.",
      "Flexibility across industries and projects is part of the deal — signal you're ready for it."
    ]
  },
  {
    id: "jpmorgan", name: "JPMorgan Chase", emoji: "🏦", industry: "Banking & Financial Services",
    about: "JPMorgan screens for integrity, teamwork, and genuine interest in financial markets. Most campus and many lateral processes start with a recorded HireVue video interview — practicing answers out loud on camera (or with the mic here) is the single best preparation.",
    values: ["Exceptional client service", "Operational excellence", "Integrity & fairness", "Winning as a team"],
    process: [
      ["Application + aptitude games", "Online application, often with Pymetrics-style assessments."],
      ["HireVue video interview", "Recorded answers to timed behavioral questions — no human on the other side."],
      ["Recruiter / phone round", "Fit, motivation, and market awareness."],
      ["Superday", "Back-to-back interviews with the team: behavioral, technical, and markets questions."]
    ],
    questions: [
      { q: "Why JPMorgan, and why this specific division?", tip: "Know the division's business (markets, banking, asset management, tech) — a generic 'big bank' answer fails." },
      { q: "Tell me about a recent financial news story that interested you.", tip: "Follow markets the week before. Have one story, your view on it, and why it matters to the firm." },
      { q: "Describe a time you worked under intense time pressure.", tip: "Banking runs on deadlines — show prioritization, accuracy under speed, and asking for help early." },
      { q: "Tell me about a time you faced an ethical dilemma.", tip: "Integrity questions have one right shape: you flagged it, even at personal cost. Never improvise gray areas." }
    ],
    tips: [
      "Rehearse with the 🎤 mic — HireVue rewards candidates comfortable talking to a screen with a timer.",
      "Keep answers to 90 seconds; HireVue questions are strictly timed.",
      "Read one market-news source daily for the two weeks before your interview."
    ]
  }
];

/* Multi-word skill phrases detected before single-word keywords (all lowercase). */
const SKILL_PHRASES = [
  "machine learning", "deep learning", "data analysis", "data science", "data engineering",
  "project management", "product management", "program management", "stakeholder management",
  "change management", "risk management", "time management", "people management",
  "customer service", "customer success", "customer experience", "account management",
  "business development", "business analysis", "business intelligence", "market research",
  "digital marketing", "content marketing", "email marketing", "social media",
  "search engine optimization", "lead generation", "demand generation", "brand management",
  "financial analysis", "financial modeling", "financial reporting", "budget management",
  "supply chain", "quality assurance", "quality control", "process improvement",
  "continuous improvement", "lean six sigma", "six sigma",
  "software development", "web development", "full stack", "front end", "back end",
  "rest api", "restful api", "unit testing", "test automation", "ci/cd",
  "cloud computing", "microsoft office", "microsoft excel", "power bi",
  "cross functional", "problem solving", "critical thinking", "decision making",
  "public speaking", "conflict resolution", "team leadership", "strategic planning",
  "performance management", "talent acquisition", "employee relations", "employee engagement",
  "patient care", "electronic health records", "clinical research", "regulatory compliance",
  "agile methodology", "scrum master", "user experience", "user research", "user stories", "a/b testing",
  "natural language processing", "computer vision", "artificial intelligence"
];

const STOPWORDS = new Set(("a,an,the,and,or,but,if,then,else,for,to,of,in,on,at,by,with,from,as,is,are,was,were,be,been,being,am," +
  "i,you,he,she,it,we,they,me,him,her,us,them,my,your,his,its,our,their,this,that,these,those,there,here," +
  "will,would,can,could,should,shall,may,might,must,do,does,did,done,have,has,had,having,not,no,nor,so,too,very," +
  "what,which,who,whom,when,where,why,how,all,any,both,each,few,more,most,other,some,such,only,own,same,than," +
  "s,t,just,don,now,also,about,into,through,during,before,after,above,below,up,down,out,off,over,under,again," +
  "job,work,working,role,position,candidate,candidates,applicant,team,teams,company,ability,able,strong,excellent," +
  "years,year,experience,experienced,including,include,includes,required,requirements,requirement,preferred,plus," +
  "responsibilities,responsibility,responsible,duties,skills,skill,knowledge,description,qualification,qualifications," +
  "etc,e.g,i.e,per,across,within,using,use,used,ensure,ensuring,support,supporting,related,relevant,various,new," +
  "well,good,great,help,helping,make,making,made,take,taking,provide,providing,day,daily,must,least,degree,bachelor," +
  "bachelors,master,masters,equivalent,minimum,seeking,looking,ideal,opportunity,benefits,salary,location,remote,hybrid," +
  "onsite,apply,application,us,eeo,employer,diverse,diversity,inclusion,inclusive,gender,race,religion,disability," +
  "veteran,status,orientation,national,origin,color,age,identity,applicants,employment,equal," +
  "join,joining,identify,identifying,maintain,maintaining,build,building,partner,partnering,managers,manager," +
  "opportunities,opportunity,translate,document,documenting,present,presenting,similar,tools,strongly,advanced," +
  "senior,junior,leading,growth,executive,executives,recommendation,recommendations").split(","));

const ACTION_VERBS = [
  "led", "delivered", "launched", "built", "designed", "improved", "reduced", "increased",
  "drove", "owned", "created", "implemented", "optimized", "negotiated", "managed",
  "mentored", "streamlined", "automated", "achieved", "spearheaded", "transformed", "resolved"
];

const WEAK_PHRASES = [
  "i think", "i guess", "kind of", "sort of", "maybe", "i believe", "probably",
  "i feel like", "just", "basically", "actually", "stuff", "things like that",
  "you know", "i mean", "hopefully", "we did", "helped with"
];

const SAMPLE_ANSWER = "In my last role at a retail company, our biggest client was threatening to leave because deliveries kept arriving late. I was asked to take over the account and fix the relationship. I started by meeting the client to listen to their concerns, then traced the delays to a handoff gap between our warehouse and the courier. I redesigned the handoff checklist, set up a daily status alert for the client, and personally reviewed the first two weeks of shipments. As a result, on-time delivery improved from 71% to 96% in one quarter, the client renewed their annual contract worth $400K, and my checklist was adopted across all key accounts.";

const SAMPLE_RESUME = `PRIYA SHARMA
Email: priya.sharma@email.com | Phone: +91 98765 43210 | Bengaluru, India | linkedin.com/in/priyasharma

PROFESSIONAL SUMMARY
Business analyst with 4 years of experience turning data into decisions for e-commerce and retail teams.

WORK EXPERIENCE
Business Analyst — Flipmart E-Commerce (2022–Present)
- Analyzed customer funnel data using SQL and Excel, identifying a checkout drop-off that, once fixed, increased conversion by 12%
- Built weekly sales dashboards in Power BI used by 3 department heads
- Led requirement gathering workshops with cross functional stakeholders for a new returns portal

Junior Analyst — RetailCo (2020–2022)
- Automated monthly reporting with Excel macros, saving 20 hours per month
- Supported market research for two product launches

EDUCATION
B.Com, Delhi University, 2020

SKILLS
SQL, Microsoft Excel, Power BI, data analysis, market research, stakeholder management, requirement gathering`;

const SAMPLE_JD = `Senior Business Analyst — FinEdge Payments

We are seeking a Senior Business Analyst to join our payments product team.

Responsibilities:
- Analyze payment transaction data using SQL and Python to identify growth opportunities
- Partner with product managers on A/B testing and experiment design
- Build and maintain dashboards in Tableau for executive reporting
- Lead stakeholder management across engineering, product, and finance teams
- Document business requirements and translate them into user stories in Agile methodology
- Present insights and recommendations to senior leadership

Requirements:
- 4+ years of experience in business analysis or data analysis
- Advanced SQL; Python is strongly preferred
- Experience with Tableau or similar visualization tools
- Familiarity with Agile methodology and JIRA
- Excellent communication and presentation skills
- Experience in fintech or payments is a plus`;
