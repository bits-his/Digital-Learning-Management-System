import type {
  Assignment,
  AssignmentSubmission,
  ParticipantPerformance,
  Quiz,
  QuizAttempt,
} from "@/shared/data/mock-assessment"
import type { EligibilityCheck, CertificateRecord } from "@/shared/data/mock-certification"
import type {
  EnterpriseProfile,
  MatchMeeting,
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

export function getAssignmentById(assignments: Assignment[], id: string) {
  return assignments.find((item) => item.id === id)
}

export function getQuizById(quizzes: Quiz[], id: string) {
  return quizzes.find((item) => item.id === id)
}

export function getParticipantSubmissions(
  assignmentSubmissions: AssignmentSubmission[],
  participantId: string
) {
  return assignmentSubmissions.filter((item) => item.participantId === participantId)
}

export function getParticipantQuizAttempts(
  quizAttempts: QuizAttempt[],
  participantId: string
) {
  return quizAttempts.filter((item) => item.participantId === participantId)
}

export function getParticipantPerformance(
  participantPerformance: ParticipantPerformance[],
  participantId: string
) {
  return participantPerformance.find((item) => item.participantId === participantId)
}

export function getPendingGrading(assignmentSubmissions: AssignmentSubmission[]) {
  return assignmentSubmissions.filter((item) => item.status === "Submitted")
}

export function getMentorProfileByUserId(
  mentorProfiles: MentorProfile[],
  userId: string
) {
  return mentorProfiles.find((item) => item.userId === userId)
}

export function getAllocationsForMentor(
  mentorshipAllocations: MentorshipAllocation[],
  mentorId: string
) {
  return mentorshipAllocations.filter((item) => item.mentorId === mentorId)
}

export function getAllocationsForParticipant(
  mentorshipAllocations: MentorshipAllocation[],
  participantId: string
) {
  return mentorshipAllocations.filter(
    (item) => item.participantId === participantId
  )
}

export function getSessionsForMentor(
  mentorshipSessions: MentorshipSession[],
  mentorId: string
) {
  return mentorshipSessions.filter((item) => item.mentorId === mentorId)
}

export function getSessionsForParticipant(
  mentorshipSessions: MentorshipSession[],
  participantId: string
) {
  return mentorshipSessions.filter(
    (item) => item.participantId === participantId
  )
}

export function getReportsForMentor(
  mentorReports: MentorReport[],
  mentorId: string
) {
  return mentorReports.filter((item) => item.mentorId === mentorId)
}

export function getThreadMessages(
  mentorshipMessages: MentorshipMessage[],
  allocationId: string
): MentorshipMessage[] {
  return mentorshipMessages
    .filter((item) => item.allocationId === allocationId)
    .sort((a, b) => a.sentAt.localeCompare(b.sentAt))
}

export function getEnterpriseByParticipant(
  enterpriseProfiles: EnterpriseProfile[],
  participantId: string
) {
  return enterpriseProfiles.find((item) => item.participantId === participantId)
}

export function getMatchesForEnterprise(
  matchRequests: MatchRequest[],
  enterpriseId: string
) {
  return matchRequests.filter((item) => item.enterpriseId === enterpriseId)
}

export function getPartnerById(partnerProfiles: PartnerProfile[], id: string) {
  return partnerProfiles.find((item) => item.id === id)
}

export function getRecommendedMatches(matchRequests: MatchRequest[]) {
  return matchRequests.filter(
    (item) => item.stage === "Recommended" || item.stage === "Requested"
  )
}

export function getMeetingsForEnterprise(
  matchMeetings: MatchMeeting[],
  enterpriseName: string
) {
  return matchMeetings.filter((item) => item.enterpriseName === enterpriseName)
}

export function computeReadinessScore(items: ReadinessItem[]) {
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0)
  const earned = items.reduce((sum, item) => {
    if (item.status === "Completed") return sum + item.weight
    if (item.status === "In progress") return sum + item.weight * 0.5
    return sum
  }, 0)
  return Math.round((earned / totalWeight) * 100)
}

export function isMatchUnlocked(
  enterpriseProfiles: EnterpriseProfile[],
  participantId: string,
  readinessItems: ReadinessItem[]
) {
  const enterprise = getEnterpriseByParticipant(enterpriseProfiles, participantId)
  if (enterprise?.matchEligible) return true
  return computeReadinessScore(readinessItems) >= 75
}

export type ParticipantEligibilityView = {
  checks: EligibilityCheck[]
  eligible: boolean
  progressLabel: string
}

export function getParticipantEligibility(
  certificationEligibility: Record<string, ParticipantEligibilityView>,
  participantId: string
): ParticipantEligibilityView | undefined {
  return certificationEligibility[participantId]
}

export function getCertificatesForParticipant(
  issuedCertificates: CertificateRecord[],
  participantId: string
) {
  return issuedCertificates.filter(
    (item) => item.participantId === participantId && item.status === "Issued"
  )
}

export function readinessKey(participantId: string) {
  return `readiness:${participantId}`
}

export function parseReadinessCollections(
  collections: Record<string, unknown>
): Record<string, ReadinessItem[]> {
  const out: Record<string, ReadinessItem[]> = {}
  for (const [key, payload] of Object.entries(collections)) {
    if (key.startsWith("readiness:")) {
      const participantId = key.slice("readiness:".length)
      out[participantId] = payload as ReadinessItem[]
    }
  }
  return out
}