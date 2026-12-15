import * as React from "react"

import {
  appendMentorshipMessage as apiAppendMentorshipMessage,
  fetchCollections,
  putCollection,
} from "@/shared/api/lms-client"
import { useAuth } from "@/shared/auth/auth-context"
import type {
  Assignment,
  AssignmentSubmission,
  ParticipantPerformance,
  Quiz,
  QuizAttempt,
} from "@/shared/data/mock-assessment"
import type { EligibilityRule, CertificateRecord } from "@/shared/data/mock-certification"
import type { CourseItem } from "@/shared/data/mock-courses"
import {
  computeReadinessScore,
  getAllocationsForMentor,
  getAllocationsForParticipant,
  getAssignmentById,
  getCertificatesForParticipant,
  getEnterpriseByParticipant,
  getMatchesForEnterprise,
  getMeetingsForEnterprise,
  getMentorProfileByUserId,
  getParticipantEligibility,
  getParticipantPerformance,
  getParticipantQuizAttempts,
  getParticipantSubmissions,
  getPartnerById,
  getPendingGrading,
  getQuizById,
  getRecommendedMatches,
  getReportsForMentor,
  getSessionsForMentor,
  getSessionsForParticipant,
  getThreadMessages,
  isMatchUnlocked,
  parseReadinessCollections,
  readinessKey,
  type ParticipantEligibilityView,
} from "@/shared/data/demo-data-helpers"
import type {
  EnterpriseProfile,
  MatchMeeting,
  MatchOutcome,
  MatchRequest,
  PartnerProfile,
  ReadinessItem,
} from "@/shared/data/mock-matchmaking"
import type {
  MentorProfile,
  MentorReport,
  MentorshipAllocation,
  MentorshipMessage,
  MentorshipSession,
} from "@/shared/data/mock-mentorship"

type StatCard = { label: string; value: string; hint: string }
type AdminApplicationRow = {
  id: string
  business: string
  country: string
  sector: string
  status: string
  score: number
}
type AdminCohortRow = {
  name: string
  participants: number
  facilitators: number
  progress: number
  status: string
}
type AdminSessionRow = {
  title: string
  date: string
  time: string
  attendees: number
  platform: string
}
type ParticipantCourseRow = {
  title: string
  progress: number
  status: string
}
type ParticipantAssignmentRow = {
  title: string
  due: string
  status: string
}
type ParticipantSessionRow = {
  title: string
  date: string
  time: string
  status: string
}
type ReadinessChecklistRow = { area: string; status: string }
type OnboardingStep = { id: string; title: string; description: string }

export type DemoDataContextValue = {
  ready: boolean
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  quizzes: Quiz[]
  setQuizzes: (
    next: Quiz[] | ((prev: Quiz[]) => Quiz[])
  ) => void | Promise<void>
  assignments: Assignment[]
  setAssignments: (
    next: Assignment[] | ((prev: Assignment[]) => Assignment[])
  ) => void | Promise<void>
  assignmentSubmissions: AssignmentSubmission[]
  setAssignmentSubmissions: (
    next:
      | AssignmentSubmission[]
      | ((prev: AssignmentSubmission[]) => AssignmentSubmission[])
  ) => void | Promise<void>
  quizAttempts: QuizAttempt[]
  setQuizAttempts: (
    next: QuizAttempt[] | ((prev: QuizAttempt[]) => QuizAttempt[])
  ) => void | Promise<void>
  participantPerformance: ParticipantPerformance[]
  mentorProfiles: MentorProfile[]
  setMentorProfiles: (
    next: MentorProfile[] | ((prev: MentorProfile[]) => MentorProfile[])
  ) => void | Promise<void>
  mentorshipAllocations: MentorshipAllocation[]
  setMentorshipAllocations: (
    next:
      | MentorshipAllocation[]
      | ((prev: MentorshipAllocation[]) => MentorshipAllocation[])
  ) => void | Promise<void>
  mentorshipSessions: MentorshipSession[]
  setMentorshipSessions: (
    next:
      | MentorshipSession[]
      | ((prev: MentorshipSession[]) => MentorshipSession[])
  ) => void | Promise<void>
  mentorReports: MentorReport[]
  setMentorReports: (
    next: MentorReport[] | ((prev: MentorReport[]) => MentorReport[])
  ) => void | Promise<void>
  mentorshipMessages: MentorshipMessage[]
  mentorGuidancePrompts: string[]
  participantQuestionPrompts: string[]
  partnerProfiles: PartnerProfile[]
  setPartnerProfiles: (
    next: PartnerProfile[] | ((prev: PartnerProfile[]) => PartnerProfile[])
  ) => void | Promise<void>
  enterpriseProfiles: EnterpriseProfile[]
  matchRequests: MatchRequest[]
  setMatchRequests: (
    next: MatchRequest[] | ((prev: MatchRequest[]) => MatchRequest[])
  ) => void | Promise<void>
  matchMeetings: MatchMeeting[]
  setMatchMeetings: (
    next: MatchMeeting[] | ((prev: MatchMeeting[]) => MatchMeeting[])
  ) => void | Promise<void>
  matchOutcomes: MatchOutcome[]
  setMatchOutcomes: (
    next: MatchOutcome[] | ((prev: MatchOutcome[]) => MatchOutcome[])
  ) => void | Promise<void>
  certificationRules: EligibilityRule[]
  issuedCertificates: CertificateRecord[]
  setIssuedCertificates: (
    next:
      | CertificateRecord[]
      | ((prev: CertificateRecord[]) => CertificateRecord[])
  ) => void | Promise<void>
  certificationEligibility: Record<string, ParticipantEligibilityView>
  adminStats: StatCard[]
  adminApplications: AdminApplicationRow[]
  adminCohorts: AdminCohortRow[]
  adminSessions: AdminSessionRow[]
  participantStats: StatCard[]
  participantCourses: ParticipantCourseRow[]
  participantAssignments: ParticipantAssignmentRow[]
  participantSessions: ParticipantSessionRow[]
  readinessChecklist: ReadinessChecklistRow[]
  catalogCourses: CourseItem[]
  featuredCourse: CourseItem | undefined
  gridCourses: CourseItem[]
  onboardingSteps: OnboardingStep[]
  getAssignmentById: (id: string) => Assignment | undefined
  getQuizById: (id: string) => Quiz | undefined
  getParticipantSubmissions: (participantId: string) => AssignmentSubmission[]
  getParticipantQuizAttempts: (participantId: string) => QuizAttempt[]
  getParticipantPerformance: (
    participantId: string
  ) => ParticipantPerformance | undefined
  getPendingGrading: () => AssignmentSubmission[]
  getMentorProfileByUserId: (userId: string) => MentorProfile | undefined
  getAllocationsForMentor: (mentorId: string) => MentorshipAllocation[]
  getAllocationsForParticipant: (
    participantId: string
  ) => MentorshipAllocation[]
  getSessionsForMentor: (mentorId: string) => MentorshipSession[]
  getSessionsForParticipant: (participantId: string) => MentorshipSession[]
  getReportsForMentor: (mentorId: string) => MentorReport[]
  getThreadMessages: (allocationId: string) => MentorshipMessage[]
  appendMentorshipMessage: (input: {
    allocationId: string
    author: MentorshipMessage["author"]
    authorName: string
    body: string
    kind?: MentorshipMessage["kind"]
  }) => Promise<MentorshipMessage>
  getEnterpriseByParticipant: (
    participantId: string
  ) => EnterpriseProfile | undefined
  getMatchesForEnterprise: (enterpriseId: string) => MatchRequest[]
  getPartnerById: (id: string) => PartnerProfile | undefined
  getRecommendedMatches: () => MatchRequest[]
  getMeetingsForEnterprise: (enterpriseName: string) => MatchMeeting[]
  computeReadinessScore: (items: ReadinessItem[]) => number
  loadReadinessItems: (participantId: string) => ReadinessItem[]
  saveReadiness: (participantId: string, items: ReadinessItem[]) => Promise<void>
  isMatchUnlocked: (participantId: string) => boolean
  getParticipantEligibility: (
    participantId: string
  ) => ParticipantEligibilityView | undefined
  getCertificatesForParticipant: (
    participantId: string
  ) => CertificateRecord[]
  putCollectionKey: (key: string, payload: unknown) => Promise<void>
}

const DemoDataContext = React.createContext<DemoDataContextValue | null>(null)

function asArray<T>(value: unknown, fallback: T[] = []): T[] {
  return Array.isArray(value) ? (value as T[]) : fallback
}

function asRecord<T extends Record<string, unknown>>(
  value: unknown,
  fallback: T
): T {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as T)
    : fallback
}

const EMPTY: DemoDataContextValue = {
  ready: false,
  loading: false,
  error: null,
  refresh: async () => {},
  quizzes: [],
  setQuizzes: () => {},
  assignments: [],
  setAssignments: () => {},
  assignmentSubmissions: [],
  setAssignmentSubmissions: () => {},
  quizAttempts: [],
  setQuizAttempts: () => {},
  participantPerformance: [],
  mentorProfiles: [],
  setMentorProfiles: () => {},
  mentorshipAllocations: [],
  setMentorshipAllocations: () => {},
  mentorshipSessions: [],
  setMentorshipSessions: () => {},
  mentorReports: [],
  setMentorReports: () => {},
  mentorshipMessages: [],
  mentorGuidancePrompts: [],
  participantQuestionPrompts: [],
  partnerProfiles: [],
  setPartnerProfiles: () => {},
  enterpriseProfiles: [],
  matchRequests: [],
  setMatchRequests: () => {},
  matchMeetings: [],
  setMatchMeetings: () => {},
  matchOutcomes: [],
  setMatchOutcomes: () => {},
  certificationRules: [],
  issuedCertificates: [],
  setIssuedCertificates: () => {},
  certificationEligibility: {},
  adminStats: [],
  adminApplications: [],
  adminCohorts: [],
  adminSessions: [],
  participantStats: [],
  participantCourses: [],
  participantAssignments: [],
  participantSessions: [],
  readinessChecklist: [],
  catalogCourses: [],
  featuredCourse: undefined,
  gridCourses: [],
  onboardingSteps: [],
  getAssignmentById: () => undefined,
  getQuizById: () => undefined,
  getParticipantSubmissions: () => [],
  getParticipantQuizAttempts: () => [],
  getParticipantPerformance: () => undefined,
  getPendingGrading: () => [],
  getMentorProfileByUserId: () => undefined,
  getAllocationsForMentor: () => [],
  getAllocationsForParticipant: () => [],
  getSessionsForMentor: () => [],
  getSessionsForParticipant: () => [],
  getReportsForMentor: () => [],
  getThreadMessages: () => [],
  appendMentorshipMessage: async () => {
    throw new Error("Not authenticated")
  },
  getEnterpriseByParticipant: () => undefined,
  getMatchesForEnterprise: () => [],
  getPartnerById: () => undefined,
  getRecommendedMatches: () => [],
  getMeetingsForEnterprise: () => [],
  computeReadinessScore,
  loadReadinessItems: () => [],
  saveReadiness: async () => {},
  isMatchUnlocked: () => false,
  getParticipantEligibility: () => undefined,
  getCertificatesForParticipant: () => [],
  putCollectionKey: async () => {},
}

export function DemoDataProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth()
  const [ready, setReady] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const [quizzes, setQuizzesState] = React.useState<Quiz[]>([])
  const [assignments, setAssignmentsState] = React.useState<Assignment[]>([])
  const [assignmentSubmissions, setAssignmentSubmissionsState] = React.useState<
    AssignmentSubmission[]
  >([])
  const [quizAttempts, setQuizAttemptsState] = React.useState<QuizAttempt[]>([])
  const [participantPerformance, setParticipantPerformance] = React.useState<
    ParticipantPerformance[]
  >([])
  const [mentorProfiles, setMentorProfilesState] = React.useState<MentorProfile[]>(
    []
  )
  const [mentorshipAllocations, setMentorshipAllocationsState] = React.useState<
    MentorshipAllocation[]
  >([])
  const [mentorshipSessions, setMentorshipSessionsState] = React.useState<
    MentorshipSession[]
  >([])
  const [mentorReports, setMentorReportsState] = React.useState<MentorReport[]>(
    []
  )
  const [mentorshipMessages, setMentorshipMessages] = React.useState<
    MentorshipMessage[]
  >([])
  const [mentorGuidancePrompts, setMentorGuidancePrompts] = React.useState<
    string[]
  >([])
  const [participantQuestionPrompts, setParticipantQuestionPrompts] =
    React.useState<string[]>([])
  const [partnerProfiles, setPartnerProfilesState] = React.useState<PartnerProfile[]>(
    []
  )
  const [enterpriseProfiles, setEnterpriseProfiles] = React.useState<
    EnterpriseProfile[]
  >([])
  const [matchRequests, setMatchRequestsState] = React.useState<MatchRequest[]>(
    []
  )
  const [matchMeetings, setMatchMeetingsState] = React.useState<MatchMeeting[]>(
    []
  )
  const [matchOutcomes, setMatchOutcomesState] = React.useState<MatchOutcome[]>(
    []
  )
  const [certificationRules, setCertificationRules] = React.useState<
    EligibilityRule[]
  >([])
  const [issuedCertificates, setIssuedCertificatesState] = React.useState<
    CertificateRecord[]
  >([])
  const [certificationEligibility, setCertificationEligibility] = React.useState<
    Record<string, ParticipantEligibilityView>
  >({})
  const [adminStats, setAdminStats] = React.useState<StatCard[]>([])
  const [adminApplications, setAdminApplications] = React.useState<
    AdminApplicationRow[]
  >([])
  const [adminCohorts, setAdminCohorts] = React.useState<AdminCohortRow[]>([])
  const [adminSessions, setAdminSessions] = React.useState<AdminSessionRow[]>([])
  const [participantStats, setParticipantStats] = React.useState<StatCard[]>([])
  const [participantCourses, setParticipantCourses] = React.useState<
    ParticipantCourseRow[]
  >([])
  const [participantAssignments, setParticipantAssignments] = React.useState<
    ParticipantAssignmentRow[]
  >([])
  const [participantSessions, setParticipantSessions] = React.useState<
    ParticipantSessionRow[]
  >([])
  const [readinessChecklist, setReadinessChecklist] = React.useState<
    ReadinessChecklistRow[]
  >([])
  const [catalogCourses, setCatalogCourses] = React.useState<CourseItem[]>([])
  const [onboardingSteps, setOnboardingSteps] = React.useState<OnboardingStep[]>(
    []
  )
  const [readinessByParticipant, setReadinessByParticipant] = React.useState<
    Record<string, ReadinessItem[]>
  >({})
  const [readinessTemplate, setReadinessTemplate] = React.useState<
    ReadinessItem[]
  >([])

  const featuredCourse =
    catalogCourses.find((course) => course.featured) ?? catalogCourses[0]
  const gridCourses = catalogCourses.filter((course) => !course.featured)

  const applyCollections = React.useCallback(
    (collections: Record<string, unknown>) => {
      setQuizzesState(asArray(collections.quizzes))
      setAssignmentsState(asArray(collections.assignments))
      setAssignmentSubmissionsState(asArray(collections.assignmentSubmissions))
      setQuizAttemptsState(asArray(collections.quizAttempts))
      setParticipantPerformance(asArray(collections.participantPerformance))
      setMentorProfilesState(asArray(collections.mentorProfiles))
      setMentorshipAllocationsState(asArray(collections.mentorshipAllocations))
      setMentorshipSessionsState(asArray(collections.mentorshipSessions))
      setMentorReportsState(asArray(collections.mentorReports))
      setMentorshipMessages(asArray(collections.mentorshipMessages))
      setMentorGuidancePrompts(asArray(collections.mentorGuidancePrompts))
      setParticipantQuestionPrompts(asArray(collections.participantQuestionPrompts))
      setPartnerProfilesState(asArray(collections.partnerProfiles))
      setEnterpriseProfiles(asArray(collections.enterpriseProfiles))
      setReadinessTemplate(asArray(collections.readinessTemplate))
      setMatchRequestsState(asArray(collections.matchRequests))
      setMatchMeetingsState(asArray(collections.matchMeetings))
      setMatchOutcomesState(asArray(collections.matchOutcomes))
      setCertificationRules(asArray(collections.certificationRules))
      setIssuedCertificatesState(asArray(collections.issuedCertificates))
      setCertificationEligibility(
        asRecord(collections.certificationEligibility, {})
      )
      setAdminStats(asArray(collections.adminStats))
      setAdminApplications(asArray(collections.adminApplications))
      setAdminCohorts(asArray(collections.adminCohorts))
      setAdminSessions(asArray(collections.adminSessions))
      setParticipantStats(asArray(collections.participantStats))
      setParticipantCourses(asArray(collections.participantCourses))
      setParticipantAssignments(asArray(collections.participantAssignments))
      setParticipantSessions(asArray(collections.participantSessions))
      setReadinessChecklist(asArray(collections.readinessChecklist))
      setCatalogCourses(asArray(collections.catalogCourses))
      setOnboardingSteps(asArray(collections.onboardingSteps))
      setReadinessByParticipant(parseReadinessCollections(collections))
    },
    []
  )

  const load = React.useCallback(async () => {
    if (!isAuthenticated) {
      applyCollections({})
      setReady(false)
      setError(null)
      return
    }

    setLoading(true)
    setError(null)
    try {
      const { collections } = await fetchCollections()
      applyCollections(collections)
      setReady(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load demo data.")
      setReady(false)
    } finally {
      setLoading(false)
    }
  }, [applyCollections, isAuthenticated])

  React.useEffect(() => {
    void load()
  }, [load])

  const makePersistingSetter = React.useCallback(
    <T,>(
      key: string,
      setter: React.Dispatch<React.SetStateAction<T>>
    ) => {
      return (next: T | ((prev: T) => T)) => {
        setter((prev) => {
          const value = typeof next === "function" ? (next as (p: T) => T)(prev) : next
          void putCollection(key, value).catch(() => {
            setError("Failed to save changes.")
          })
          return value
        })
      }
    },
    []
  )

  const loadReadinessItems = React.useCallback(
    (participantId: string): ReadinessItem[] => {
      const stored = readinessByParticipant[participantId]
      if (stored?.length) return stored.map((item) => ({ ...item }))
      if (readinessTemplate.length) {
        return readinessTemplate.map((item) => ({ ...item }))
      }
      return []
    },
    [readinessByParticipant, readinessTemplate]
  )

  const saveReadiness = React.useCallback(
    async (participantId: string, items: ReadinessItem[]) => {
      const key = readinessKey(participantId)
      setReadinessByParticipant((prev) => ({ ...prev, [participantId]: items }))
      await putCollection(key, items)
    },
    []
  )

  const appendMentorshipMessage = React.useCallback(
    async (input: {
      allocationId: string
      author: MentorshipMessage["author"]
      authorName: string
      body: string
      kind?: MentorshipMessage["kind"]
    }) => {
      const { message } = await apiAppendMentorshipMessage(input)
      setMentorshipMessages((prev) => [...prev, message])
      return message
    },
    []
  )

  const putCollectionKey = React.useCallback(async (key: string, payload: unknown) => {
    await putCollection(key, payload)
  }, [])

  const value = React.useMemo<DemoDataContextValue>(
    () => ({
      ready,
      loading,
      error,
      refresh: load,
      quizzes,
      setQuizzes: makePersistingSetter("quizzes", setQuizzesState),
      assignments,
      setAssignments: makePersistingSetter("assignments", setAssignmentsState),
      assignmentSubmissions,
      setAssignmentSubmissions: makePersistingSetter(
        "assignmentSubmissions",
        setAssignmentSubmissionsState
      ),
      quizAttempts,
      setQuizAttempts: makePersistingSetter("quizAttempts", setQuizAttemptsState),
      participantPerformance,
      mentorProfiles,
      setMentorProfiles: makePersistingSetter("mentorProfiles", setMentorProfilesState),
      mentorshipAllocations,
      setMentorshipAllocations: makePersistingSetter(
        "mentorshipAllocations",
        setMentorshipAllocationsState
      ),
      mentorshipSessions,
      setMentorshipSessions: makePersistingSetter(
        "mentorshipSessions",
        setMentorshipSessionsState
      ),
      mentorReports,
      setMentorReports: makePersistingSetter("mentorReports", setMentorReportsState),
      mentorshipMessages,
      mentorGuidancePrompts,
      participantQuestionPrompts,
      partnerProfiles,
      setPartnerProfiles: makePersistingSetter("partnerProfiles", setPartnerProfilesState),
      enterpriseProfiles,
      matchRequests,
      setMatchRequests: makePersistingSetter("matchRequests", setMatchRequestsState),
      matchMeetings,
      setMatchMeetings: makePersistingSetter("matchMeetings", setMatchMeetingsState),
      matchOutcomes,
      setMatchOutcomes: makePersistingSetter("matchOutcomes", setMatchOutcomesState),
      certificationRules,
      issuedCertificates,
      setIssuedCertificates: makePersistingSetter(
        "issuedCertificates",
        setIssuedCertificatesState
      ),
      certificationEligibility,
      adminStats,
      adminApplications,
      adminCohorts,
      adminSessions,
      participantStats,
      participantCourses,
      participantAssignments,
      participantSessions,
      readinessChecklist,
      catalogCourses,
      featuredCourse,
      gridCourses,
      onboardingSteps,
      getAssignmentById: (id) => getAssignmentById(assignments, id),
      getQuizById: (id) => getQuizById(quizzes, id),
      getParticipantSubmissions: (participantId) =>
        getParticipantSubmissions(assignmentSubmissions, participantId),
      getParticipantQuizAttempts: (participantId) =>
        getParticipantQuizAttempts(quizAttempts, participantId),
      getParticipantPerformance: (participantId) =>
        getParticipantPerformance(participantPerformance, participantId),
      getPendingGrading: () => getPendingGrading(assignmentSubmissions),
      getMentorProfileByUserId: (userId) =>
        getMentorProfileByUserId(mentorProfiles, userId),
      getAllocationsForMentor: (mentorId) =>
        getAllocationsForMentor(mentorshipAllocations, mentorId),
      getAllocationsForParticipant: (participantId) =>
        getAllocationsForParticipant(mentorshipAllocations, participantId),
      getSessionsForMentor: (mentorId) =>
        getSessionsForMentor(mentorshipSessions, mentorId),
      getSessionsForParticipant: (participantId) =>
        getSessionsForParticipant(mentorshipSessions, participantId),
      getReportsForMentor: (mentorId) =>
        getReportsForMentor(mentorReports, mentorId),
      getThreadMessages: (allocationId) =>
        getThreadMessages(mentorshipMessages, allocationId),
      appendMentorshipMessage,
      getEnterpriseByParticipant: (participantId) =>
        getEnterpriseByParticipant(enterpriseProfiles, participantId),
      getMatchesForEnterprise: (enterpriseId) =>
        getMatchesForEnterprise(matchRequests, enterpriseId),
      getPartnerById: (id) => getPartnerById(partnerProfiles, id),
      getRecommendedMatches: () => getRecommendedMatches(matchRequests),
      getMeetingsForEnterprise: (enterpriseName) =>
        getMeetingsForEnterprise(matchMeetings, enterpriseName),
      computeReadinessScore,
      loadReadinessItems,
      saveReadiness,
      isMatchUnlocked: (participantId) =>
        isMatchUnlocked(
          enterpriseProfiles,
          participantId,
          loadReadinessItems(participantId)
        ),
      getParticipantEligibility: (participantId) =>
        getParticipantEligibility(certificationEligibility, participantId),
      getCertificatesForParticipant: (participantId) =>
        getCertificatesForParticipant(issuedCertificates, participantId),
      putCollectionKey,
    }),
    [
      ready,
      loading,
      error,
      load,
      quizzes,
      assignments,
      assignmentSubmissions,
      quizAttempts,
      participantPerformance,
      mentorProfiles,
      mentorshipAllocations,
      mentorshipSessions,
      mentorReports,
      mentorshipMessages,
      mentorGuidancePrompts,
      participantQuestionPrompts,
      partnerProfiles,
      enterpriseProfiles,
      matchRequests,
      matchMeetings,
      matchOutcomes,
      certificationRules,
      issuedCertificates,
      certificationEligibility,
      adminStats,
      adminApplications,
      adminCohorts,
      adminSessions,
      participantStats,
      participantCourses,
      participantAssignments,
      participantSessions,
      readinessChecklist,
      catalogCourses,
      featuredCourse,
      gridCourses,
      onboardingSteps,
      makePersistingSetter,
      appendMentorshipMessage,
      loadReadinessItems,
      saveReadiness,
      putCollectionKey,
    ]
  )

  return (
    <DemoDataContext.Provider value={isAuthenticated ? value : EMPTY}>
      {children}
    </DemoDataContext.Provider>
  )
}

export function useDemoData() {
  const context = React.useContext(DemoDataContext)
  if (!context) {
    throw new Error("useDemoData must be used within DemoDataProvider")
  }
  return context
}