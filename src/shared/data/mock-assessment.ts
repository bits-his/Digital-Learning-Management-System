export type AssessmentStatus = "Draft" | "Published" | "Closed"

export type SubmissionStatus =
  | "Not started"
  | "In progress"
  | "Submitted"
  | "Graded"
  | "Overdue"

export type QuizQuestion = {
  id: string
  prompt: string
  options: string[]
  correctIndex: number
}

export type Quiz = {
  id: string
  title: string
  module: string
  cohort: string
  status: AssessmentStatus
  durationMinutes: number
  passingScore: number
  questions: QuizQuestion[]
}

export type AssignmentAnswer = {
  questionId: string
  text?: string
  fileName?: string
}

export type Assignment = {
  id: string
  title: string
  brief: string
  module: string
  cohort: string
  due: string
  maxScore: number
  status: AssessmentStatus
  /** Course-scoped linkage — assignments live inside courses */
  courseId?: string
  moduleId?: string
  lessonId?: string
  allowFileUpload?: boolean
  instructions?: string
  questions?: Array<{
    id: string
    prompt: string
    type: "short_text" | "long_text" | "file"
    required: boolean
  }>
}

export type AssignmentSubmission = {
  id: string
  assignmentId: string
  participantId: string
  participantName: string
  organization: string
  status: SubmissionStatus
  submittedAt?: string
  fileName?: string
  /** @deprecated Prefer answers — kept for older submissions */
  textResponse?: string
  answers?: AssignmentAnswer[]
  score?: number
  feedback?: string
}

export type QuizAttempt = {
  id: string
  quizId: string
  participantId: string
  participantName: string
  status: SubmissionStatus
  score?: number
  answeredAt?: string
}

export type CompetencyScore = {
  area: string
  score: number
  target: number
}

export type ParticipantPerformance = {
  participantId: string
  participantName: string
  organization: string
  cohort: string
  overallScore: number
  assignmentsCompleted: number
  assignmentsTotal: number
  quizzesCompleted: number
  quizzesTotal: number
  competencies: CompetencyScore[]
}

export const quizzes: Quiz[] = [
  {
    id: "quiz-1",
    title: "Export readiness fundamentals",
    module: "Export Readiness and International Trade",
    cohort: "Cohort 2027-A",
    status: "Published",
    durationMinutes: 20,
    passingScore: 70,
    questions: [
      {
        id: "q1",
        prompt: "Which document proves a product’s country of origin for AGOA?",
        options: [
          "Commercial invoice only",
          "Certificate of origin",
          "Business registration",
          "Pitch deck",
        ],
        correctIndex: 1,
      },
      {
        id: "q2",
        prompt: "AfCFTA primarily aims to:",
        options: [
          "Replace national currencies",
          "Reduce barriers to intra-African trade",
          "Fund every startup equally",
          "Replace WTO rules",
        ],
        correctIndex: 1,
      },
      {
        id: "q3",
        prompt: "A strong export readiness checklist should include:",
        options: [
          "Only branding assets",
          "Compliance, logistics, and market fit",
          "Social media followers only",
          "Office furniture inventory",
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: "quiz-2",
    title: "Investor pitch basics",
    module: "Investor Pitch Development",
    cohort: "Cohort 2027-A",
    status: "Published",
    durationMinutes: 15,
    passingScore: 75,
    questions: [
      {
        id: "q1",
        prompt: "An investor pitch should lead with:",
        options: [
          "Team hobbies",
          "Problem, solution, and traction",
          "Office lease terms",
          "Competitor logos only",
        ],
        correctIndex: 1,
      },
      {
        id: "q2",
        prompt: "Unit economics help investors understand:",
        options: [
          "Office Wi-Fi speed",
          "Profitability per customer or unit",
          "Brand colour palette",
          "Conference attendance",
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: "quiz-3",
    title: "Financial projections check",
    module: "Business Strategy and Investment Readiness",
    cohort: "Cohort 2027-B",
    status: "Draft",
    durationMinutes: 25,
    passingScore: 70,
    questions: [
      {
        id: "q1",
        prompt: "A 3-statement model typically includes:",
        options: [
          "P&L, balance sheet, cash flow",
          "Twitter analytics only",
          "HR policies only",
          "Supplier menus",
        ],
        correctIndex: 0,
      },
    ],
  },
]

export const assignments: Assignment[] = [
  {
    id: "crs-2-l8",
    title: "Export readiness checklist",
    brief:
      "Complete the export readiness checklist for your primary product line, including compliance, packaging, and logistics notes.",
    module: "Market entry planning",
    cohort: "Cohort 2027-A",
    due: "2027-02-10",
    maxScore: 100,
    status: "Published",
    courseId: "crs-2",
    moduleId: "crs-2-m3",
    lessonId: "crs-2-l8",
    allowFileUpload: true,
    instructions: "Answer every question. Upload your completed checklist as supporting evidence.",
    questions: [
      {
        id: "aq-2-1",
        prompt: "Which product line are you assessing for export readiness?",
        type: "short_text",
        required: true,
      },
      {
        id: "aq-2-2",
        prompt: "List your top three readiness gaps (compliance, packaging, or logistics).",
        type: "long_text",
        required: true,
      },
      {
        id: "aq-2-3",
        prompt: "What is your next concrete action in the next 30 days?",
        type: "short_text",
        required: true,
      },
      {
        id: "aq-2-4",
        prompt: "Upload your completed export readiness checklist.",
        type: "file",
        required: true,
      },
    ],
  },
  {
    id: "crs-3-l6",
    title: "Market access brief — North America",
    brief:
      "Prepare a 2–3 page market access brief covering demand signals, channels, and regulatory considerations for North America.",
    module: "Applying the opportunity",
    cohort: "Cohort 2027-A",
    due: "2027-02-14",
    maxScore: 100,
    status: "Published",
    courseId: "crs-3",
    moduleId: "crs-3-m2",
    lessonId: "crs-3-l6",
    allowFileUpload: true,
    instructions: "Answer each prompt, then attach your full brief PDF/DOCX.",
    questions: [
      {
        id: "aq-3-1",
        prompt: "Which North American segment are you targeting first, and why?",
        type: "long_text",
        required: true,
      },
      {
        id: "aq-3-2",
        prompt: "Name two demand signals that support this corridor.",
        type: "long_text",
        required: true,
      },
      {
        id: "aq-3-3",
        prompt: "What regulatory or standards risk is most important for your product?",
        type: "short_text",
        required: true,
      },
      {
        id: "aq-3-4",
        prompt: "Upload your market access brief (PDF or Word).",
        type: "file",
        required: true,
      },
    ],
  },
  {
    id: "crs-4-l5",
    title: "Draft investor pitch deck",
    brief:
      "Submit a 10–12 slide investor pitch deck covering problem, solution, market, traction, and ask.",
    module: "Rehearsal & feedback",
    cohort: "Cohort 2027-A",
    due: "2027-02-21",
    maxScore: 100,
    status: "Published",
    courseId: "crs-4",
    moduleId: "crs-4-m2",
    lessonId: "crs-4-l5",
    allowFileUpload: true,
    instructions: "Answer the reflection questions and upload your deck.",
    questions: [
      {
        id: "aq-4-1",
        prompt: "In one sentence, what problem does your venture solve?",
        type: "short_text",
        required: true,
      },
      {
        id: "aq-4-2",
        prompt: "What traction evidence will you lead with in the deck?",
        type: "long_text",
        required: true,
      },
      {
        id: "aq-4-3",
        prompt: "What open questions do you want facilitator feedback on?",
        type: "long_text",
        required: false,
      },
      {
        id: "aq-4-4",
        prompt: "Upload your 10–12 slide investor pitch deck.",
        type: "file",
        required: true,
      },
    ],
  },
]

export const assignmentSubmissions: AssignmentSubmission[] = [
  {
    id: "sub-1",
    assignmentId: "crs-2-l8",
    participantId: "participant-1",
    participantName: "Chidi Nwosu",
    organization: "GreenHarvest Agro",
    status: "Graded",
    submittedAt: "8 Feb 2027",
    fileName: "greenharvest-export-checklist.pdf",
    answers: [
      {
        questionId: "aq-2-1",
        text: "Dried hibiscus and spice blends for foodservice buyers.",
      },
      {
        questionId: "aq-2-2",
        text: "Cold-chain partners, certificate of origin process, and last-mile packaging.",
      },
      {
        questionId: "aq-2-3",
        text: "Lock a freight forwarder quote and complete COO paperwork draft.",
      },
      {
        questionId: "aq-2-4",
        fileName: "greenharvest-export-checklist.pdf",
      },
    ],
    score: 86,
    feedback:
      "Strong compliance section. Add clearer logistics lead times before the next review.",
  },
  {
    id: "sub-2",
    assignmentId: "crs-3-l6",
    participantId: "participant-1",
    participantName: "Chidi Nwosu",
    organization: "GreenHarvest Agro",
    status: "In progress",
  },
  {
    id: "sub-3",
    assignmentId: "crs-4-l5",
    participantId: "participant-1",
    participantName: "Chidi Nwosu",
    organization: "GreenHarvest Agro",
    status: "Not started",
  },
  {
    id: "sub-4",
    assignmentId: "crs-2-l8",
    participantId: "participant-2",
    participantName: "Fatima Bello",
    organization: "Savanna Foods Ltd",
    status: "Submitted",
    submittedAt: "9 Feb 2027",
    fileName: "savanna-export-checklist.docx",
    answers: [
      {
        questionId: "aq-2-1",
        text: "Ready-to-cook grain mixes for retail.",
      },
      {
        questionId: "aq-2-2",
        text: "Labelling standards, freight forwarder contracts, and shelf-life testing.",
      },
      {
        questionId: "aq-2-3",
        text: "Book a labelling consultant and request three freight quotes.",
      },
      {
        questionId: "aq-2-4",
        fileName: "savanna-export-checklist.docx",
      },
    ],
  },
  {
    id: "sub-5",
    assignmentId: "crs-3-l6",
    participantId: "participant-2",
    participantName: "Fatima Bello",
    organization: "Savanna Foods Ltd",
    status: "Submitted",
    submittedAt: "11 Feb 2027",
    fileName: "savanna-na-market-brief.pdf",
    answers: [
      {
        questionId: "aq-3-1",
        text: "US specialty grocery chains — stronger margin and AGOA fit for our spice line.",
      },
      {
        questionId: "aq-3-2",
        text: "Rising African sauce category growth; importer RFQs from Houston and Atlanta.",
      },
      {
        questionId: "aq-3-3",
        text: "FDA labelling and allergen declarations.",
      },
      {
        questionId: "aq-3-4",
        fileName: "savanna-na-market-brief.pdf",
      },
    ],
  },
]

export const quizAttempts: QuizAttempt[] = [
  {
    id: "attempt-1",
    quizId: "quiz-1",
    participantId: "participant-1",
    participantName: "Chidi Nwosu",
    status: "Graded",
    score: 100,
    answeredAt: "5 Feb 2027",
  },
  {
    id: "attempt-2",
    quizId: "quiz-2",
    participantId: "participant-1",
    participantName: "Chidi Nwosu",
    status: "Not started",
  },
  {
    id: "attempt-3",
    quizId: "quiz-1",
    participantId: "participant-2",
    participantName: "Fatima Bello",
    status: "Graded",
    score: 67,
    answeredAt: "6 Feb 2027",
  },
]

export const participantPerformance: ParticipantPerformance[] = [
  {
    participantId: "participant-1",
    participantName: "Chidi Nwosu",
    organization: "GreenHarvest Agro",
    cohort: "Cohort 2027-A",
    overallScore: 78,
    assignmentsCompleted: 1,
    assignmentsTotal: 3,
    quizzesCompleted: 1,
    quizzesTotal: 2,
    competencies: [
      { area: "Export readiness", score: 82, target: 80 },
      { area: "Financial literacy", score: 70, target: 75 },
      { area: "Pitch quality", score: 65, target: 80 },
      { area: "Market research", score: 74, target: 75 },
      { area: "Investment readiness", score: 71, target: 80 },
    ],
  },
  {
    participantId: "participant-2",
    participantName: "Fatima Bello",
    organization: "Savanna Foods Ltd",
    cohort: "Cohort 2027-A",
    overallScore: 72,
    assignmentsCompleted: 0,
    assignmentsTotal: 3,
    quizzesCompleted: 1,
    quizzesTotal: 2,
    competencies: [
      { area: "Export readiness", score: 68, target: 80 },
      { area: "Financial literacy", score: 75, target: 75 },
      { area: "Pitch quality", score: 60, target: 80 },
      { area: "Market research", score: 78, target: 75 },
      { area: "Investment readiness", score: 66, target: 80 },
    ],
  },
]

