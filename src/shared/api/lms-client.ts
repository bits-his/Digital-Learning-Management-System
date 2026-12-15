import type { AuthUser } from "@/shared/auth/types"
import type { ApplicationRecord } from "@/shared/data/applications/types"
import type { CertificateRecord } from "@/shared/data/mock-certification"
import type {
  Cohort,
  EnrolmentCandidate,
  Facilitator,
  TimetableSlot,
} from "@/shared/data/mock-enrolment"
import type {
  Course,
  LessonMedia,
  LessonType,
  QuizQuestion,
} from "@/shared/data/mock-learning"
import type { MentorshipMessage } from "@/shared/data/mock-mentorship"

export type ApiAddLessonInput = {
  title: string
  type: LessonType
  duration: string
  description: string
  media?: LessonMedia
  quiz?: {
    passingScore: number
    questions: QuizQuestion[]
  }
  assignment?: {
    dueAt: string
    maxScore: number
    brief: string
    allowFileUpload: boolean
    instructions?: string
    questions: Array<{
      id: string
      prompt: string
      type: "short_text" | "long_text" | "file"
      required: boolean
    }>
  }
}

export const TOKEN_KEY = "aaiiri-lms-token"
export const USER_KEY = "aaiiri-auth-user"

const API_BASE = "/api/v1/lms"

type ApiEnvelope<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string } }

export type BootstrapStaff = {
  candidates: EnrolmentCandidate[]
  cohorts: Cohort[]
  timetable: TimetableSlot[]
  courses: Course[]
  facilitators: Facilitator[]
}

export type BootstrapParticipant = {
  courses: Course[]
  enrolment: EnrolmentCandidate | null
  timetable: TimetableSlot[]
  cohorts?: Cohort[]
}

export type BootstrapData = BootstrapStaff | BootstrapParticipant

export function isStaffBootstrap(
  data: BootstrapData
): data is BootstrapStaff {
  return "candidates" in data
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

let bootstrapCache: Promise<BootstrapData> | null = null

export function invalidateBootstrapCache(): void {
  bootstrapCache = null
}

export async function fetchBootstrapCached(
  force = false
): Promise<BootstrapData> {
  if (!force && bootstrapCache) {
    return bootstrapCache
  }
  bootstrapCache = apiRequest<BootstrapData>("/bootstrap")
  return bootstrapCache
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken()
  const headers = new Headers(options.headers)
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json")
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`)
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  let payload: ApiEnvelope<T>
  try {
    payload = (await response.json()) as ApiEnvelope<T>
  } catch {
    throw new Error("Unexpected server response.")
  }

  if (!payload.success) {
    throw new Error(payload.error?.message ?? "Request failed.")
  }

  return payload.data
}

export async function login(input: {
  email: string
  password: string
  role?: AuthUser["role"]
}): Promise<{ token: string; user: AuthUser }> {
  return apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: input.email.trim(),
      password: input.password,
      ...(input.role ? { role: input.role } : {}),
    }),
  })
}

export async function register(input: {
  name: string
  email: string
  password: string
}): Promise<{ token: string; user: AuthUser }> {
  invalidateBootstrapCache()
  return apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify({
      name: input.name.trim(),
      email: input.email.trim(),
      password: input.password,
    }),
  })
}

export async function me(): Promise<{ user: AuthUser }> {
  return apiRequest("/auth/me")
}

export async function logout(): Promise<void> {
  try {
    await apiRequest("/auth/logout", { method: "POST" })
  } catch {
    // ignore network errors on logout
  }
}

export async function bootstrap(): Promise<BootstrapData> {
  return fetchBootstrapCached(true)
}

export async function allocate(
  candidateIds: string[],
  cohortId: string
): Promise<{ candidates: EnrolmentCandidate[] }> {
  invalidateBootstrapCache()
  return apiRequest("/enrolments/allocate", {
    method: "POST",
    body: JSON.stringify({ candidateIds, cohortId }),
  })
}

export async function unallocate(
  candidateIds: string[]
): Promise<{ candidates: EnrolmentCandidate[] }> {
  invalidateBootstrapCache()
  return apiRequest("/enrolments/unallocate", {
    method: "POST",
    body: JSON.stringify({ candidateIds }),
  })
}

export async function invite(
  candidateIds: string[]
): Promise<{ candidates: EnrolmentCandidate[] }> {
  invalidateBootstrapCache()
  return apiRequest("/enrolments/invite", {
    method: "POST",
    body: JSON.stringify({ candidateIds }),
  })
}

export async function activate(
  candidateIds: string[]
): Promise<{ candidates: EnrolmentCandidate[] }> {
  invalidateBootstrapCache()
  return apiRequest("/enrolments/activate", {
    method: "POST",
    body: JSON.stringify({ candidateIds }),
  })
}

export async function resendInvite(
  candidateId: string
): Promise<{ candidate: EnrolmentCandidate }> {
  invalidateBootstrapCache()
  return apiRequest(`/enrolments/${candidateId}/resend-invite`, {
    method: "POST",
  })
}

export async function patchOnboarding(
  candidateId: string,
  status: EnrolmentCandidate["onboarding"]
): Promise<{ candidate: EnrolmentCandidate }> {
  invalidateBootstrapCache()
  return apiRequest(`/enrolments/${candidateId}/onboarding`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  })
}

export async function createCohort(
  input: Omit<Cohort, "facilitators" | "timetablePublished"> & {
    timetablePublished?: boolean
    facilitators?: Facilitator[]
  }
): Promise<{ cohort: Cohort }> {
  invalidateBootstrapCache()
  return apiRequest("/cohorts", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export async function updateCohort(
  cohortId: string,
  patch: Partial<Cohort>
): Promise<{ cohort: Cohort }> {
  invalidateBootstrapCache()
  return apiRequest(`/cohorts/${cohortId}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  })
}

export async function addCohortFacilitator(
  cohortId: string,
  facilitatorId: string
): Promise<{ cohort: Cohort }> {
  invalidateBootstrapCache()
  return apiRequest(`/cohorts/${cohortId}/facilitators`, {
    method: "POST",
    body: JSON.stringify({ facilitatorId }),
  })
}

export async function removeCohortFacilitator(
  cohortId: string,
  facilitatorId: string
): Promise<{ cohort: Cohort }> {
  invalidateBootstrapCache()
  return apiRequest(`/cohorts/${cohortId}/facilitators/${facilitatorId}`, {
    method: "DELETE",
  })
}

export async function publishTimetable(
  cohortId: string
): Promise<{ cohort: Cohort }> {
  invalidateBootstrapCache()
  return apiRequest(`/cohorts/${cohortId}/publish-timetable`, {
    method: "POST",
  })
}

export async function createTimetableSlot(
  slot: Omit<TimetableSlot, "id"> & { id?: string }
): Promise<{ slot: TimetableSlot }> {
  invalidateBootstrapCache()
  return apiRequest("/timetable", {
    method: "POST",
    body: JSON.stringify(slot),
  })
}

export async function deleteTimetableSlot(slotId: string): Promise<void> {
  invalidateBootstrapCache()
  await apiRequest(`/timetable/${slotId}`, { method: "DELETE" })
}

export async function listFacilitators(): Promise<{
  facilitators: Facilitator[]
}> {
  return apiRequest("/facilitators")
}

async function uploadFormFile(
  path: string,
  field: string,
  file: File,
  failureLabel: string
): Promise<{ url: string; fileName: string; mimeType: string; size: number }> {
  const token = getToken()
  const form = new FormData()
  form.append(field, file)

  const headers = new Headers()
  if (token) headers.set("Authorization", `Bearer ${token}`)

  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers,
    body: form,
  })

  let payload: ApiEnvelope<{
    url: string
    fileName: string
    mimeType: string
    size: number
  }>
  try {
    payload = (await response.json()) as typeof payload
  } catch {
    throw new Error("Unexpected server response.")
  }

  if (!payload.success) {
    throw new Error(payload.error?.message ?? `${failureLabel} failed.`)
  }

  return payload.data
}

export async function uploadCourseCover(
  file: File
): Promise<{ url: string; fileName: string; mimeType: string; size: number }> {
  return uploadFormFile(
    "/uploads/course-cover",
    "cover",
    file,
    "Cover upload"
  )
}

export async function uploadLessonMedia(
  file: File
): Promise<{ url: string; fileName: string; mimeType: string; size: number }> {
  return uploadFormFile(
    "/uploads/lesson-media",
    "media",
    file,
    "Lesson media upload"
  )
}

export async function createCourse(input: {
  title: string
  shortTitle: string
  description?: string
  coverImage?: string
  facilitator?: string
  facilitatorTitle?: string
  duration?: string
  published?: boolean
  cohortIds?: string[]
}): Promise<{ course: Course }> {
  invalidateBootstrapCache()
  return apiRequest("/courses", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export async function updateCourse(
  courseId: string,
  patch: Partial<Course>
): Promise<{ course: Course }> {
  invalidateBootstrapCache()
  return apiRequest(`/courses/${courseId}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  })
}

export async function publishCourse(
  courseId: string,
  published: boolean
): Promise<{ course: Course }> {
  invalidateBootstrapCache()
  return apiRequest(`/courses/${courseId}/publish`, {
    method: "POST",
    body: JSON.stringify({ published }),
  })
}

export async function setCourseCohorts(
  courseId: string,
  cohortIds: string[]
): Promise<{ course: Course }> {
  invalidateBootstrapCache()
  return apiRequest(`/courses/${courseId}/cohorts`, {
    method: "PUT",
    body: JSON.stringify({ cohortIds }),
  })
}

export async function addModule(
  courseId: string,
  input: { title: string; summary?: string; id?: string; sortOrder?: number }
): Promise<{ course: Course }> {
  invalidateBootstrapCache()
  return apiRequest(`/courses/${courseId}/modules`, {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export async function updateModule(
  courseId: string,
  moduleId: string,
  input: { title?: string; summary?: string }
): Promise<{ course: Course }> {
  invalidateBootstrapCache()
  return apiRequest(`/courses/${courseId}/modules/${moduleId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  })
}

export async function deleteModule(
  courseId: string,
  moduleId: string
): Promise<{ course: Course }> {
  invalidateBootstrapCache()
  return apiRequest(`/courses/${courseId}/modules/${moduleId}`, {
    method: "DELETE",
  })
}

export async function reorderModules(
  courseId: string,
  moduleIds: string[]
): Promise<{ course: Course }> {
  invalidateBootstrapCache()
  return apiRequest(`/courses/${courseId}/modules/order`, {
    method: "PUT",
    body: JSON.stringify({ moduleIds }),
  })
}

function lessonBodyFromInput(input: ApiAddLessonInput) {
  return {
    title: input.title,
    type: input.type as LessonType,
    duration: input.duration,
    description: input.description,
    content: input.description,
    resourceUrl: input.media?.url,
    media: input.media as Record<string, unknown> | undefined,
    quiz: input.quiz as Record<string, unknown> | undefined,
    assignment: input.assignment as Record<string, unknown> | undefined,
  }
}

export async function addLesson(
  courseId: string,
  moduleId: string,
  input: ApiAddLessonInput
): Promise<{ course: Course }> {
  invalidateBootstrapCache()
  return apiRequest(`/courses/${courseId}/modules/${moduleId}/lessons`, {
    method: "POST",
    body: JSON.stringify(lessonBodyFromInput(input)),
  })
}

export async function updateLesson(
  courseId: string,
  lessonId: string,
  input: Partial<ApiAddLessonInput> & { moduleId?: string }
): Promise<{ course: Course }> {
  invalidateBootstrapCache()
  const body: Record<string, unknown> = {}
  if (input.title !== undefined) body.title = input.title
  if (input.type !== undefined) body.type = input.type
  if (input.duration !== undefined) body.duration = input.duration
  if (input.description !== undefined) {
    body.description = input.description
    body.content = input.description
  }
  if (input.media !== undefined) {
    body.media = input.media
    body.resourceUrl = input.media?.url
  }
  if (input.quiz !== undefined) body.quiz = input.quiz
  if (input.assignment !== undefined) body.assignment = input.assignment
  if (input.moduleId !== undefined) body.moduleId = input.moduleId
  return apiRequest(`/courses/${courseId}/lessons/${lessonId}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  })
}

export async function deleteLesson(
  courseId: string,
  lessonId: string
): Promise<{ course: Course }> {
  invalidateBootstrapCache()
  return apiRequest(`/courses/${courseId}/lessons/${lessonId}`, {
    method: "DELETE",
  })
}

export async function reorderLessons(
  courseId: string,
  moduleId: string,
  lessonIds: string[]
): Promise<{ course: Course }> {
  invalidateBootstrapCache()
  return apiRequest(`/courses/${courseId}/modules/${moduleId}/lessons/order`, {
    method: "PUT",
    body: JSON.stringify({ lessonIds }),
  })
}

export async function completeLesson(
  courseId: string,
  lessonId: string,
  completed = true
): Promise<{ course: Course }> {
  invalidateBootstrapCache()
  return apiRequest(`/courses/${courseId}/lessons/${lessonId}/complete`, {
    method: "POST",
    body: JSON.stringify({ completed }),
  })
}

export type LmsApplicationRow = {
  id: string
  userId: string | null
  email: string
  status: string
  payload: ApplicationRecord
  createdAt: string
  updatedAt: string
}

export async function fetchCollections(
  keys?: string[]
): Promise<{ collections: Record<string, unknown> }> {
  const query =
    keys && keys.length > 0
      ? `?keys=${encodeURIComponent(keys.join(","))}`
      : ""
  return apiRequest(`/collections${query}`)
}

export async function putCollection(
  key: string,
  payload: unknown
): Promise<{ key: string; payload: unknown }> {
  return apiRequest(`/collections/${encodeURIComponent(key)}`, {
    method: "PUT",
    body: JSON.stringify({ payload }),
  })
}

export async function appendMentorshipMessage(input: {
  allocationId: string
  author?: "mentor" | "participant"
  authorName?: string
  body: string
  kind?: "guidance" | "question" | "reply"
}): Promise<{ message: MentorshipMessage }> {
  return apiRequest("/collections/mentorship-messages", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export async function listApplications(): Promise<{
  applications: LmsApplicationRow[]
}> {
  return apiRequest("/applications")
}

export async function getApplication(
  id: string
): Promise<{ application: LmsApplicationRow }> {
  return apiRequest(`/applications/${encodeURIComponent(id)}`)
}

export async function createApplication(
  body: Record<string, unknown>
): Promise<{ application: LmsApplicationRow }> {
  return apiRequest("/applications", {
    method: "POST",
    body: JSON.stringify(body),
  })
}

export async function updateApplication(
  id: string,
  body: { status?: string; payload?: Record<string, unknown> }
): Promise<{ application: LmsApplicationRow }> {
  return apiRequest(`/applications/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(body),
  })
}

async function publicApiRequest<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`)
  let payload: ApiEnvelope<T>
  try {
    payload = (await response.json()) as ApiEnvelope<T>
  } catch {
    throw new Error("Unexpected server response.")
  }
  if (!payload.success) {
    throw new Error(payload.error?.message ?? "Request failed.")
  }
  return payload.data
}

export async function verifyCertificate(
  q: string
): Promise<{ certificate: CertificateRecord }> {
  const trimmed = q.trim()
  return publicApiRequest(
    `/certificates/verify?q=${encodeURIComponent(trimmed)}`
  )
}