import * as React from "react"

import * as lms from "@/shared/api/lms-client"
import { useAuth } from "@/shared/auth/auth-context"
import {
  adminCourseStatus,
  flattenLessons,
  getLessonContext as buildLessonContext,
  participantCourseStatus,
  withCourseCounts,
  type Course,
  type Lesson,
  type LessonMedia,
  type LessonType,
  type Module,
  type QuizQuestion,
} from "@/shared/data/mock-learning"

export type AddLessonInput = {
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

type LearningContextValue = {
  courses: Course[]
  loading: boolean
  error: string | null
  ready: boolean
  getCourseById: (id: string) => Course | undefined
  getLessonContext: (
    courseId: string,
    lessonId: string
  ) => ReturnType<typeof buildLessonContext>
  coursesForCohort: (cohortId: string | null | undefined) => Course[]
  createCourse: (input: {
    title: string
    shortTitle: string
    description: string
    facilitator: string
    facilitatorTitle: string
    duration: string
    cohortIds: string[]
    coverImage?: string
  }) => Promise<Course>
  updateCourse: (
    courseId: string,
    patch: Partial<
      Pick<
        Course,
        | "title"
        | "shortTitle"
        | "description"
        | "facilitator"
        | "facilitatorTitle"
        | "duration"
        | "published"
        | "cohortIds"
        | "coverImage"
      >
    >
  ) => Promise<void>
  setCoursePublished: (courseId: string, published: boolean) => Promise<void>
  setCourseCohorts: (courseId: string, cohortIds: string[]) => Promise<void>
  addModule: (
    courseId: string,
    input: { title: string; summary: string }
  ) => Promise<Module | null>
  updateModule: (
    courseId: string,
    moduleId: string,
    input: { title: string; summary: string }
  ) => Promise<Module | null>
  deleteModule: (courseId: string, moduleId: string) => Promise<void>
  reorderModules: (courseId: string, moduleIds: string[]) => Promise<void>
  addLesson: (
    courseId: string,
    moduleId: string,
    input: AddLessonInput
  ) => Promise<Lesson | null>
  updateLesson: (
    courseId: string,
    lessonId: string,
    input: Partial<AddLessonInput> & { moduleId?: string }
  ) => Promise<Lesson | null>
  deleteLesson: (courseId: string, lessonId: string) => Promise<void>
  reorderLessons: (
    courseId: string,
    moduleId: string,
    lessonIds: string[]
  ) => Promise<void>
  markLessonComplete: (
    courseId: string,
    lessonId: string,
    completed?: boolean
  ) => Promise<void>
  stats: {
    total: number
    published: number
    drafts: number
    assigned: number
  }
}

const LearningContext = React.createContext<LearningContextValue | null>(null)

const DEFAULT_COVER =
  "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1200&h=800&fit=crop"

const LMS_ROLES = new Set(["admin", "mentor", "participant"])

function refreshCourse(course: Course): Course {
  return withCourseCounts(course)
}

function replaceCourse(list: Course[], course: Course): Course[] {
  const normalized = refreshCourse(course)
  const exists = list.some((item) => item.id === normalized.id)
  if (!exists) return [normalized, ...list]
  return list.map((item) => (item.id === normalized.id ? normalized : item))
}

export function LearningProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [courses, setCourses] = React.useState<Course[]>([])
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [ready, setReady] = React.useState(false)

  React.useEffect(() => {
    if (!user || !LMS_ROLES.has(user.role)) {
      setCourses([])
      setLoading(false)
      setError(null)
      setReady(false)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)
    setReady(false)

    void lms
      .fetchBootstrapCached()
      .then((data) => {
        if (cancelled) return
        setCourses((data.courses ?? []).map(refreshCourse))
        setReady(true)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : "Failed to load courses.")
        setCourses([])
        setReady(false)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [user?.id, user?.role])

  const getCourseById = React.useCallback(
    (id: string) => courses.find((course) => course.id === id),
    [courses]
  )

  const getLessonContext = React.useCallback(
    (courseId: string, lessonId: string) =>
      buildLessonContext(courseId, lessonId, courses),
    [courses]
  )

  const coursesForCohort = React.useCallback(
    (cohortId: string | null | undefined) => {
      if (!cohortId) return []
      return courses.filter(
        (course) =>
          course.published && course.cohortIds.includes(cohortId)
      )
    },
    [courses]
  )

  const createCourse = React.useCallback(
    async (input: {
      title: string
      shortTitle: string
      description: string
      facilitator: string
      facilitatorTitle: string
      duration: string
      cohortIds: string[]
      coverImage?: string
    }) => {
      const { course } = await lms.createCourse({
        title: input.title.trim(),
        shortTitle: input.shortTitle.trim() || input.title.trim().slice(0, 24),
        description: input.description.trim(),
        coverImage: input.coverImage?.trim() || DEFAULT_COVER,
        facilitator: input.facilitator.trim() || "Unassigned",
        facilitatorTitle: input.facilitatorTitle.trim() || "Facilitator",
        duration: input.duration.trim() || "2 weeks",
        cohortIds: input.cohortIds,
        published: false,
      })
      const normalized = refreshCourse(course)
      setCourses((prev) => replaceCourse(prev, normalized))
      return normalized
    },
    []
  )

  const updateCourse = React.useCallback(
    async (
      courseId: string,
      patch: Partial<
        Pick<
          Course,
          | "title"
          | "shortTitle"
          | "description"
          | "facilitator"
          | "facilitatorTitle"
          | "duration"
          | "published"
          | "cohortIds"
          | "coverImage"
        >
      >
    ) => {
      const { course } = await lms.updateCourse(courseId, patch)
      setCourses((prev) => replaceCourse(prev, course))
    },
    []
  )

  const setCoursePublished = React.useCallback(
    async (courseId: string, published: boolean) => {
      const { course } = await lms.publishCourse(courseId, published)
      setCourses((prev) => replaceCourse(prev, course))
    },
    []
  )

  const setCourseCohorts = React.useCallback(
    async (courseId: string, cohortIds: string[]) => {
      const { course } = await lms.setCourseCohorts(courseId, cohortIds)
      setCourses((prev) => replaceCourse(prev, course))
    },
    []
  )

  const addModule = React.useCallback(
    async (courseId: string, input: { title: string; summary: string }) => {
      const previous = courses.find((course) => course.id === courseId)
      const { course } = await lms.addModule(courseId, {
        title: input.title.trim(),
        summary: input.summary.trim(),
      })
      setCourses((prev) => replaceCourse(prev, course))
      const module = course.modules.find(
        (item) => !previous?.modules.some((prevMod) => prevMod.id === item.id)
      )
      return module ?? course.modules[course.modules.length - 1] ?? null
    },
    [courses]
  )

  const updateModule = React.useCallback(
    async (
      courseId: string,
      moduleId: string,
      input: { title: string; summary: string }
    ) => {
      const { course } = await lms.updateModule(courseId, moduleId, {
        title: input.title.trim(),
        summary: input.summary.trim(),
      })
      setCourses((prev) => replaceCourse(prev, course))
      return course.modules.find((item) => item.id === moduleId) ?? null
    },
    []
  )

  const deleteModule = React.useCallback(
    async (courseId: string, moduleId: string) => {
      const { course } = await lms.deleteModule(courseId, moduleId)
      setCourses((prev) => replaceCourse(prev, course))
    },
    []
  )

  const reorderModules = React.useCallback(
    async (courseId: string, moduleIds: string[]) => {
      let previous: Course[] = []
      setCourses((prev) => {
        previous = prev
        return prev.map((course) => {
          if (course.id !== courseId) return course
          const byId = new Map(course.modules.map((mod) => [mod.id, mod]))
          const ordered = moduleIds
            .map((id) => byId.get(id))
            .filter((mod): mod is Module => Boolean(mod))
          return refreshCourse({ ...course, modules: ordered })
        })
      })

      try {
        await lms.reorderModules(courseId, moduleIds)
      } catch (error) {
        setCourses(previous)
        throw error
      }
    },
    []
  )

  const addLesson = React.useCallback(
    async (courseId: string, moduleId: string, input: AddLessonInput) => {
      const { course } = await lms.addLesson(courseId, moduleId, input)
      setCourses((prev) => replaceCourse(prev, course))
      const module = course.modules.find((item) => item.id === moduleId)
      const lesson = module?.lessons[module.lessons.length - 1] ?? null
      return lesson
    },
    []
  )

  const updateLesson = React.useCallback(
    async (
      courseId: string,
      lessonId: string,
      input: Partial<AddLessonInput> & { moduleId?: string }
    ) => {
      const { course } = await lms.updateLesson(courseId, lessonId, input)
      setCourses((prev) => replaceCourse(prev, course))
      for (const module of course.modules) {
        const lesson = module.lessons.find((item) => item.id === lessonId)
        if (lesson) return lesson
      }
      return null
    },
    []
  )

  const deleteLesson = React.useCallback(
    async (courseId: string, lessonId: string) => {
      const { course } = await lms.deleteLesson(courseId, lessonId)
      setCourses((prev) => replaceCourse(prev, course))
    },
    []
  )

  const reorderLessons = React.useCallback(
    async (courseId: string, moduleId: string, lessonIds: string[]) => {
      let previous: Course[] = []
      setCourses((prev) => {
        previous = prev
        return prev.map((course) => {
          if (course.id !== courseId) return course
          return refreshCourse({
            ...course,
            modules: course.modules.map((mod) => {
              if (mod.id !== moduleId) return mod
              const byId = new Map(
                mod.lessons.map((lesson) => [lesson.id, lesson])
              )
              const ordered = lessonIds
                .map((id) => byId.get(id))
                .filter((lesson): lesson is Lesson => Boolean(lesson))
              const leftovers = mod.lessons.filter(
                (lesson) => !lessonIds.includes(lesson.id)
              )
              return { ...mod, lessons: [...ordered, ...leftovers] }
            }),
          })
        })
      })

      try {
        // Keep optimistic order locally so the drop doesn't snap back while saving.
        await lms.reorderLessons(courseId, moduleId, lessonIds)
      } catch (error) {
        setCourses(previous)
        throw error
      }
    },
    []
  )

  const markLessonComplete = React.useCallback(
    async (courseId: string, lessonId: string, completed = true) => {
      const { course } = await lms.completeLesson(courseId, lessonId, completed)
      setCourses((prev) => replaceCourse(prev, course))
    },
    []
  )

  const stats = React.useMemo(() => {
    const published = courses.filter((course) => course.published).length
    return {
      total: courses.length,
      published,
      drafts: courses.length - published,
      assigned: courses.filter((course) => course.cohortIds.length > 0).length,
    }
  }, [courses])

  const value = React.useMemo(
    () => ({
      courses,
      loading,
      error,
      ready,
      getCourseById,
      getLessonContext,
      coursesForCohort,
      createCourse,
      updateCourse,
      setCoursePublished,
      setCourseCohorts,
      addModule,
      updateModule,
      deleteModule,
      reorderModules,
      addLesson,
      updateLesson,
      deleteLesson,
      reorderLessons,
      markLessonComplete,
      stats,
    }),
    [
      courses,
      loading,
      error,
      ready,
      getCourseById,
      getLessonContext,
      coursesForCohort,
      createCourse,
      updateCourse,
      setCoursePublished,
      setCourseCohorts,
      addModule,
      updateModule,
      deleteModule,
      reorderModules,
      addLesson,
      updateLesson,
      deleteLesson,
      reorderLessons,
      markLessonComplete,
      stats,
    ]
  )

  return (
    <LearningContext.Provider value={value}>
      {children}
    </LearningContext.Provider>
  )
}

export function useLearning() {
  const context = React.useContext(LearningContext)
  if (!context) {
    throw new Error("useLearning must be used within LearningProvider")
  }
  return context
}

export function useCourseDisplayStatus(course: Course) {
  return course.published
    ? participantCourseStatus(course.progress)
    : adminCourseStatus(course)
}

export function useLessonOutline(course: Course) {
  return flattenLessons(course)
}