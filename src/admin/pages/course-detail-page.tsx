import { useMemo, useRef, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { motion } from "motion/react"
import { toast } from "sonner"
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  type DragEndEvent,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import {
  SortableContext,
  arrayMove,
  defaultAnimateLayoutChanges,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
  type AnimateLayoutChanges,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  ChevronUpIcon,
  ClipboardCheckIcon,
  EyeIcon,
  FileTextIcon,
  GripVerticalIcon,
  HelpCircleIcon,
  PackageIcon,
  PencilIcon,
  PlayCircleIcon,
  PlusIcon,
  Trash2Icon,
  UploadIcon,
  XIcon,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import * as lms from "@/shared/api/lms-client"
import {
  RichTextEditor,
  RichTextHtml,
  stripHtml,
} from "@/shared/components/rich-text-editor"
import { useDemoData } from "@/shared/data/demo-data-context"
import {
  adminCourseStatus,
  lessonTypeLabel,
  quizQuestionMarks,
  quizTotalMarks,
  type AssignmentQuestion,
  type AssignmentQuestionType,
  type Lesson,
  type LessonMedia,
  type LessonType,
  type QuizQuestion,
} from "@/shared/data/mock-learning"
import { PageLayout } from "@/shared/components/page-layout"
import { useEnrolment } from "@/shared/enrolment/enrolment-context"
import { useLearning } from "@/shared/learning/learning-context"

const LESSON_DURATION_OPTIONS = [
  "5 min",
  "10 min",
  "15 min",
  "20 min",
  "30 min",
  "45 min",
  "1 hour",
] as const

const lessonIcon: Record<LessonType, typeof PlayCircleIcon> = {
  video: PlayCircleIcon,
  document: FileTextIcon,
  resource: PackageIcon,
  quiz: HelpCircleIcon,
  assignment: ClipboardCheckIcon,
}

type MediaLessonType = Exclude<LessonType, "quiz" | "assignment">

const ACCEPT: Record<MediaLessonType, string> = {
  video: "video/mp4,video/webm,video/quicktime",
  document: ".pdf,.doc,.docx,application/pdf",
  resource: ".pdf,.ppt,.pptx,.xls,.xlsx,.zip,image/*",
}

const MAX_BYTES: Record<MediaLessonType, number> = {
  video: 200 * 1024 * 1024,
  document: 25 * 1024 * 1024,
  resource: 50 * 1024 * 1024,
}

function formatBytes(size: number) {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

function emptyQuestion(): QuizQuestion {
  const a = crypto.randomUUID().slice(0, 6)
  const b = crypto.randomUUID().slice(0, 6)
  return {
    id: `q-${crypto.randomUUID().slice(0, 8)}`,
    prompt: "",
    options: [
      { id: `o-${a}`, label: "" },
      { id: `o-${b}`, label: "" },
    ],
    correctOptionId: `o-${a}`,
    marks: 1,
  }
}

function emptyAssignmentQuestion(): AssignmentQuestion {
  return {
    id: `aq-${crypto.randomUUID().slice(0, 8)}`,
    prompt: "",
    type: "long_text",
    required: true,
  }
}

const animateLessonLayoutChanges: AnimateLayoutChanges = (args) => {
  const { isSorting, wasDragging } = args
  // Avoid the post-drop snap/flicker once the list has already reordered.
  if (isSorting || wasDragging) return false
  return defaultAnimateLayoutChanges(args)
}

function SortableLessonCard({
  item,
  lessonIndex,
  expanded,
  locked,
  onToggleExpand,
  onEdit,
  onDelete,
}: {
  item: Lesson
  lessonIndex: number
  expanded: boolean
  locked: boolean
  onToggleExpand: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: item.id,
    disabled: locked,
    animateLayoutChanges: animateLessonLayoutChanges,
  })
  const Icon = lessonIcon[item.type]

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition: isDragging ? undefined : transition,
      }}
      className={`rounded-lg border border-border/70 bg-background ${
        isDragging ? "z-10 shadow-md ring-1 ring-border" : ""
      }`}
    >
      <div className="flex flex-col gap-3 px-3 py-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-1 gap-2">
          {locked ? null : (
            <button
              type="button"
              className="mt-0.5 flex size-8 shrink-0 cursor-grab items-center justify-center rounded-md text-muted-foreground hover:bg-muted active:cursor-grabbing"
              aria-label="Drag to reorder"
              {...attributes}
              {...listeners}
            >
              <GripVerticalIcon className="size-4" />
            </button>
          )}
          <button
            type="button"
            className="flex min-w-0 flex-1 gap-3 text-left"
            onClick={onToggleExpand}
          >
            <div className="mt-0.5 flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Icon className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium">
                {lessonIndex + 1}. {item.title}
              </p>
              <p className="text-xs text-muted-foreground">
                {lessonTypeLabel(item.type)} · {item.duration}
                {item.media
                  ? ` · ${item.media.fileName}`
                  : item.quiz
                    ? ` · ${item.quiz.questions.length} questions`
                    : item.assignment
                      ? ` · due ${item.assignment.dueAt} · ${item.assignment.questions.length} questions`
                      : ""}
              </p>
            </div>
            {expanded ? (
              <ChevronUpIcon className="mt-1 size-4 shrink-0 text-muted-foreground" />
            ) : (
              <ChevronDownIcon className="mt-1 size-4 shrink-0 text-muted-foreground" />
            )}
          </button>
        </div>
        {locked ? null : (
          <div className="flex flex-wrap items-center gap-1 pl-10 sm:pl-0">
            <Button size="sm" variant="outline" onClick={onEdit}>
              <PencilIcon data-icon="inline-start" />
              Edit
            </Button>
            <Button size="sm" variant="ghost" onClick={onDelete}>
              <Trash2Icon className="size-4 text-destructive" />
            </Button>
          </div>
        )}
      </div>
      {expanded ? (
        <div className="space-y-3 border-t bg-muted/20 px-3 py-3 text-sm">
          {item.description || item.content ? (
            item.type === "document" ? (
              <RichTextHtml html={item.content || item.description} />
            ) : (
              <p className="text-muted-foreground">
                {item.description || item.content}
              </p>
            )
          ) : null}
          {item.media ? (
            <p>
              File:{" "}
              <span className="font-medium">{item.media.fileName}</span>
            </p>
          ) : null}
          {item.quiz ? (
            <div className="space-y-2">
              <p className="font-medium">
                Quiz · pass at {item.quiz.passingScore}% ·{" "}
                {quizTotalMarks(item.quiz.questions)} marks total
              </p>
              {item.quiz.questions.map((question, qIndex) => (
                <div
                  key={question.id}
                  className="rounded-md border bg-background p-2"
                >
                  <p className="font-medium">
                    {qIndex + 1}. {question.prompt}{" "}
                    <span className="font-normal text-muted-foreground">
                      ({quizQuestionMarks(question)} mark
                      {quizQuestionMarks(question) === 1 ? "" : "s"})
                    </span>
                  </p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted-foreground">
                    {question.options.map((option) => (
                      <li key={option.id}>
                        {option.label}
                        {option.id === question.correctOptionId ? " ✓" : ""}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : null}
          {item.assignment ? (
            <div className="space-y-2">
              <p className="font-medium">
                Assignment · due {item.assignment.dueAt} · max{" "}
                {item.assignment.maxScore}
              </p>
              <p className="text-muted-foreground">{item.assignment.brief}</p>
              {item.assignment.instructions ? (
                <p className="text-muted-foreground">
                  {item.assignment.instructions}
                </p>
              ) : null}
              {item.assignment.questions.map((question, qIndex) => (
                <div
                  key={question.id}
                  className="rounded-md border bg-background p-2"
                >
                  <p className="font-medium">
                    {qIndex + 1}. {question.prompt}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {question.type === "short_text"
                      ? "Short text"
                      : question.type === "long_text"
                        ? "Long text"
                        : "File upload"}
                    {question.required ? " · required" : " · optional"}
                  </p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function validateMediaFile(
  file: File,
  type: MediaLessonType
): { ok: true; media: LessonMedia } | { ok: false; message: string } {
  if (file.size <= 0) {
    return { ok: false, message: "File is empty." }
  }
  if (file.size > MAX_BYTES[type]) {
    return {
      ok: false,
      message: `File is too large. Max ${formatBytes(MAX_BYTES[type])} for ${type}.`,
    }
  }
  if (type === "video" && !file.type.startsWith("video/")) {
    return { ok: false, message: "Choose a video file (MP4, WebM, or MOV)." }
  }
  if (
    type === "document" &&
    !(
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf") ||
      file.name.toLowerCase().endsWith(".doc") ||
      file.name.toLowerCase().endsWith(".docx")
    )
  ) {
    return { ok: false, message: "Choose a PDF or Word document." }
  }

  return {
    ok: true,
    media: {
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type || "application/octet-stream",
      url: URL.createObjectURL(file),
      validated: true,
      validationMessage: "File looks valid and is ready to attach.",
    },
  }
}

export function AdminCourseDetailPage() {
  const { courseId = "" } = useParams()
  const { cohorts } = useEnrolment()
  const {
    getCourseById,
    setCoursePublished,
    setCourseCohorts,
    updateCourse,
    addModule,
    updateModule,
    deleteModule,
    reorderModules,
    addLesson,
    updateLesson,
    deleteLesson,
    reorderLessons,
  } = useLearning()
  const { setAssignments } = useDemoData()
  const course = getCourseById(courseId)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)

  const [moduleOpen, setModuleOpen] = useState(false)
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null)
  const [lessonOpen, setLessonOpen] = useState(false)
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null)
  const [expandedLessonId, setExpandedLessonId] = useState<string | null>(null)
  const [moduleTitle, setModuleTitle] = useState("")
  const [moduleSummary, setModuleSummary] = useState("")
  const [lessonModuleId, setLessonModuleId] = useState("")
  const [lessonTitle, setLessonTitle] = useState("")
  const [lessonType, setLessonType] = useState<LessonType>("video")
  const [lessonDuration, setLessonDuration] = useState("15 min")
  const [lessonDescription, setLessonDescription] = useState("")
  const [media, setMedia] = useState<LessonMedia | null>(null)
  const [pendingMediaFile, setPendingMediaFile] = useState<File | null>(null)
  const [mediaError, setMediaError] = useState("")
  const [mediaUploading, setMediaUploading] = useState(false)
  const [quizPassing, setQuizPassing] = useState(70)
  const [questions, setQuestions] = useState<QuizQuestion[]>([emptyQuestion()])
  const [assignmentDue, setAssignmentDue] = useState("")
  const [assignmentMaxScore, setAssignmentMaxScore] = useState(100)
  const [assignmentBrief, setAssignmentBrief] = useState("")
  const [assignmentInstructions, setAssignmentInstructions] = useState("")
  const [allowFileUpload, setAllowFileUpload] = useState(true)
  const [assignmentQuestions, setAssignmentQuestions] = useState<
    AssignmentQuestion[]
  >([emptyAssignmentQuestion(), emptyAssignmentQuestion()])
  const [cohortToAdd, setCohortToAdd] = useState("")

  const assignedCohorts = useMemo(() => {
    if (!course) return []
    return course.cohortIds
      .map((id) => cohorts.find((item) => item.id === id))
      .filter(Boolean)
  }, [course, cohorts])

  const availableCohorts = useMemo(() => {
    if (!course) return cohorts
    return cohorts.filter((item) => !course.cohortIds.includes(item.id))
  }, [course, cohorts])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  if (!course) {
    return (
      <PageLayout variant="bare">
        <p className="text-sm text-muted-foreground">Course not found.</p>
        <Button asChild variant="outline" size="sm" className="w-fit">
          <Link to="/admin/courses">Back to courses</Link>
        </Button>
      </PageLayout>
    )
  }

  const resolvedCourse = course
  const status = adminCourseStatus(resolvedCourse)
  const locked = resolvedCourse.published

  function resetModuleForm() {
    setEditingModuleId(null)
    setModuleTitle("")
    setModuleSummary("")
  }

  function openCreateModule() {
    resetModuleForm()
    setModuleOpen(true)
  }

  function openEditModule(module: { id: string; title: string; summary: string }) {
    setEditingModuleId(module.id)
    setModuleTitle(module.title)
    setModuleSummary(module.summary)
    setModuleOpen(true)
  }

  function resetLessonForm() {
    setEditingLessonId(null)
    setLessonTitle("")
    setLessonDescription("")
    setLessonDuration("15 min")
    setLessonType("video")
    setMedia(null)
    setPendingMediaFile(null)
    setMediaError("")
    setMediaUploading(false)
    setQuizPassing(70)
    setQuestions([emptyQuestion()])
    setAssignmentDue("")
    setAssignmentMaxScore(100)
    setAssignmentBrief("")
    setAssignmentInstructions("")
    setAllowFileUpload(true)
    setAssignmentQuestions([
      emptyAssignmentQuestion(),
      emptyAssignmentQuestion(),
    ])
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  function openCreateLesson(moduleId: string, type: LessonType = "video") {
    resetLessonForm()
    setLessonModuleId(moduleId)
    setLessonType(type)
    if (type === "assignment") setLessonDuration("45 min")
    if (type === "quiz") setLessonDuration("10 min")
    setLessonOpen(true)
  }

  function openEditLesson(moduleId: string, lesson: Lesson) {
    setEditingLessonId(lesson.id)
    setLessonModuleId(moduleId)
    setLessonTitle(lesson.title)
    setLessonType(lesson.type)
    setLessonDuration(lesson.duration)
    setLessonDescription(lesson.description || lesson.content || "")
    setMedia(lesson.media ?? null)
    setPendingMediaFile(null)
    setMediaError("")
    setMediaUploading(false)
    setQuizPassing(lesson.quiz?.passingScore ?? 70)
    setQuestions(
      lesson.quiz?.questions?.length
        ? lesson.quiz.questions.map((question) => ({
            ...question,
            marks: quizQuestionMarks(question),
          }))
        : [emptyQuestion()]
    )
    setAssignmentDue(lesson.assignment?.dueAt ?? "")
    setAssignmentMaxScore(lesson.assignment?.maxScore ?? 100)
    setAssignmentBrief(lesson.assignment?.brief ?? "")
    setAssignmentInstructions(lesson.assignment?.instructions ?? "")
    setAllowFileUpload(lesson.assignment?.allowFileUpload ?? true)
    setAssignmentQuestions(
      lesson.assignment?.questions?.length
        ? lesson.assignment.questions
        : [emptyAssignmentQuestion(), emptyAssignmentQuestion()]
    )
    setLessonOpen(true)
  }

  async function handleDeleteLesson(lessonId: string) {
    if (locked) {
      toast.error("Unpublish the course before editing")
      return
    }
    if (!window.confirm("Delete this item from the module?")) return
    try {
      await deleteLesson(resolvedCourse.id, lessonId)
      setAssignments((prev) => prev.filter((item) => item.id !== lessonId))
      if (expandedLessonId === lessonId) setExpandedLessonId(null)
      toast.success("Deleted")
    } catch {
      toast.error("Could not delete")
    }
  }

  async function handleCoverUpload(fileList: FileList | null) {
    if (locked) {
      toast.error("Unpublish the course before editing")
      return
    }
    const file = fileList?.[0]
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file (JPG, PNG, or WebP)")
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Cover image must be 5MB or smaller")
      return
    }
    try {
      const uploaded = await lms.uploadCourseCover(file)
      await updateCourse(resolvedCourse.id, { coverImage: uploaded.url })
      toast.success("Cover image updated")
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update cover"
      )
    }
  }

  function handleLessonDragEnd(moduleId: string, event: DragEndEvent) {
    if (locked) return
    const { active, over } = event
    if (!over || active.id === over.id) return
    const module = resolvedCourse.modules.find((item) => item.id === moduleId)
    if (!module) return
    const ids = module.lessons.map((item) => item.id)
    const oldIndex = ids.indexOf(String(active.id))
    const newIndex = ids.indexOf(String(over.id))
    if (oldIndex < 0 || newIndex < 0) return
    const nextIds = arrayMove(ids, oldIndex, newIndex)
    void reorderLessons(resolvedCourse.id, moduleId, nextIds).catch(() => {
      toast.error("Could not reorder")
    })
  }

  async function addAssignedCohort() {
    if (locked) {
      toast.error("Unpublish the course before editing")
      return
    }
    if (!cohortToAdd) return
    try {
      await setCourseCohorts(resolvedCourse.id, [
        ...resolvedCourse.cohortIds,
        cohortToAdd,
      ])
      setCohortToAdd("")
      toast.success("Cohort assigned")
    } catch {
      toast.error("Could not assign cohort")
    }
  }

  async function removeAssignedCohort(id: string) {
    if (locked) {
      toast.error("Unpublish the course before editing")
      return
    }
    try {
      await setCourseCohorts(
        resolvedCourse.id,
        resolvedCourse.cohortIds.filter((item) => item !== id)
      )
    } catch {
      toast.error("Could not remove cohort")
    }
  }

  async function handleSaveModule() {
    if (locked) {
      toast.error("Unpublish the course before editing")
      return
    }
    if (!moduleTitle.trim()) {
      toast.error("Module title is required")
      return
    }
    try {
      if (editingModuleId) {
        await updateModule(resolvedCourse.id, editingModuleId, {
          title: moduleTitle,
          summary: moduleSummary,
        })
        toast.success("Module updated")
      } else {
        await addModule(resolvedCourse.id, {
          title: moduleTitle,
          summary: moduleSummary,
        })
        toast.success("Module added")
      }
      setModuleOpen(false)
      resetModuleForm()
    } catch {
      toast.error(
        editingModuleId ? "Could not update module" : "Could not add module"
      )
    }
  }

  async function handleDeleteModule(moduleId: string, lessonCount: number) {
    if (locked) {
      toast.error("Unpublish the course before editing")
      return
    }
    const message =
      lessonCount > 0
        ? `Delete this module and its ${lessonCount} lesson${lessonCount === 1 ? "" : "s"}?`
        : "Delete this module?"
    if (!window.confirm(message)) return
    try {
      await deleteModule(resolvedCourse.id, moduleId)
      toast.success("Module deleted")
    } catch {
      toast.error("Could not delete module")
    }
  }

  async function handleMoveModule(moduleId: string, direction: "up" | "down") {
    if (locked) {
      toast.error("Unpublish the course before editing")
      return
    }
    const ids = resolvedCourse.modules.map((item) => item.id)
    const index = ids.indexOf(moduleId)
    if (index < 0) return
    const target = direction === "up" ? index - 1 : index + 1
    if (target < 0 || target >= ids.length) return
    const next = [...ids]
    ;[next[index], next[target]] = [next[target], next[index]]
    try {
      await reorderModules(resolvedCourse.id, next)
    } catch {
      toast.error("Could not reorder modules")
    }
  }

  function handleFileChange(fileList: FileList | null) {
    const file = fileList?.[0]
    if (!file) return
    if (lessonType === "quiz" || lessonType === "assignment") return
    const result = validateMediaFile(file, lessonType)
    if (!result.ok) {
      setMedia(null)
      setPendingMediaFile(null)
      setMediaError(result.message)
      return
    }
    if (media?.url?.startsWith("blob:")) {
      URL.revokeObjectURL(media.url)
    }
    setMediaError("")
    setPendingMediaFile(file)
    setMedia(result.media)
  }

  async function resolveLessonMedia(): Promise<LessonMedia | null> {
    if (!pendingMediaFile) {
      if (media?.validated && media.url && !media.url.startsWith("blob:")) {
        return media
      }
      return null
    }
    setMediaUploading(true)
    try {
      const uploaded = await lms.uploadLessonMedia(pendingMediaFile)
      const next: LessonMedia = {
        fileName: uploaded.fileName || pendingMediaFile.name,
        fileSize: uploaded.size || pendingMediaFile.size,
        mimeType: uploaded.mimeType || pendingMediaFile.type,
        url: uploaded.url,
        validated: true,
        validationMessage: "Uploaded and ready for learners to stream.",
      }
      if (media?.url?.startsWith("blob:")) {
        URL.revokeObjectURL(media.url)
      }
      setMedia(next)
      setPendingMediaFile(null)
      return next
    } finally {
      setMediaUploading(false)
    }
  }

  async function handleSaveLesson() {
    if (locked) {
      toast.error("Unpublish the course before editing")
      return
    }
    if (!lessonModuleId) {
      toast.error("Choose a module")
      return
    }
    if (!lessonTitle.trim()) {
      toast.error("Title is required")
      return
    }

    let payload: Parameters<typeof addLesson>[2] | null = null

    if (lessonType === "quiz") {
      const cleaned = questions
        .map((question) => ({
          ...question,
          prompt: question.prompt.trim(),
          marks: quizQuestionMarks(question),
          options: question.options
            .map((option) => ({ ...option, label: option.label.trim() }))
            .filter((option) => option.label),
        }))
        .filter((question) => question.prompt && question.options.length >= 2)

      if (cleaned.length === 0) {
        toast.error("Add at least one quiz question with two options")
        return
      }
      for (const question of cleaned) {
        if (
          !question.options.some(
            (option) => option.id === question.correctOptionId
          )
        ) {
          toast.error("Each question needs a correct answer selected")
          return
        }
      }

      payload = {
        title: lessonTitle.trim(),
        type: "quiz",
        duration: lessonDuration || "10 min",
        description: lessonDescription || "Module knowledge check",
        quiz: { passingScore: quizPassing, questions: cleaned },
      }
    } else if (lessonType === "assignment") {
      if (!assignmentDue) {
        toast.error("Set a due date for the assignment")
        return
      }
      if (!assignmentBrief.trim()) {
        toast.error("Write a brief so learners know what to submit")
        return
      }
      const cleanedQuestions = assignmentQuestions
        .map((question) => ({
          ...question,
          prompt: question.prompt.trim(),
        }))
        .filter((question) => question.prompt)
      if (cleanedQuestions.length === 0) {
        toast.error("Add at least one assignment question")
        return
      }

      payload = {
        title: lessonTitle.trim(),
        type: "assignment",
        duration: lessonDuration || "45 min",
        description:
          lessonDescription ||
          "Submit your work for facilitator review before the due date.",
        assignment: {
          dueAt: assignmentDue,
          maxScore: Math.min(100, Math.max(1, assignmentMaxScore || 100)),
          brief: assignmentBrief.trim(),
          allowFileUpload,
          instructions: assignmentInstructions.trim() || undefined,
          questions: cleanedQuestions,
        },
      }
    } else if (lessonType === "document") {
      if (!stripHtml(lessonDescription)) {
        toast.error("Add the reading content for this write lesson")
        return
      }
      let attached: LessonMedia | undefined
      try {
        attached = (await resolveLessonMedia()) ?? undefined
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Could not upload attachment"
        )
        return
      }
      payload = {
        title: lessonTitle.trim(),
        type: "document",
        duration: lessonDuration || "15 min",
        description: lessonDescription,
        media: attached,
      }
    } else {
      if (!media?.validated && !pendingMediaFile) {
        toast.error("Choose a file for this lesson type")
        return
      }
      let uploadedMedia: LessonMedia | null = null
      try {
        uploadedMedia = await resolveLessonMedia()
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Could not upload lesson file"
        )
        return
      }
      if (!uploadedMedia) {
        toast.error("Upload the lesson file to the server before saving")
        return
      }
      payload = {
        title: lessonTitle.trim(),
        type: lessonType,
        duration: lessonDuration,
        description: lessonDescription,
        media: uploadedMedia,
      }
    }

    try {
      const saved = editingLessonId
        ? await updateLesson(resolvedCourse.id, editingLessonId, {
            ...payload,
            moduleId: lessonModuleId,
          })
        : await addLesson(resolvedCourse.id, lessonModuleId, payload)

      const assignmentPayload = payload.assignment
      if (payload.type === "assignment" && saved && assignmentPayload) {
        const moduleTitleLabel =
          resolvedCourse.modules.find((item) => item.id === lessonModuleId)
            ?.title ?? "Module"
        setAssignments((prev) => [
          ...prev.filter((item) => item.id !== saved.id),
          {
            id: saved.id,
            title: payload.title,
            brief: assignmentPayload.brief,
            module: moduleTitleLabel,
            cohort: assignedCohorts[0]?.name ?? "Assigned cohorts",
            due: assignmentPayload.dueAt,
            maxScore: assignmentPayload.maxScore,
            status: "Published",
            courseId: resolvedCourse.id,
            moduleId: lessonModuleId,
            lessonId: saved.id,
            allowFileUpload: assignmentPayload.allowFileUpload,
            instructions: assignmentPayload.instructions,
            questions: assignmentPayload.questions,
          },
        ])
      }

      toast.success(editingLessonId ? "Saved changes" : "Added to module")
      setLessonOpen(false)
      resetLessonForm()
    } catch {
      toast.error(editingLessonId ? "Could not save changes" : "Could not add")
    }
  }

  return (
    <PageLayout variant="bare">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link to="/admin/courses">
            <ArrowLeftIcon data-icon="inline-start" />
            Courses
          </Link>
        </Button>
        <div className="flex flex-wrap gap-2">
          {locked ? null : (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  openCreateLesson(course.modules[0]?.id ?? "", "video")
                }
                disabled={course.modules.length === 0}
              >
                <PlusIcon data-icon="inline-start" />
                Add lesson
              </Button>
              <Button size="sm" variant="secondary" onClick={openCreateModule}>
                <PlusIcon data-icon="inline-start" />
                Add module
              </Button>
            </>
          )}
          <Button asChild size="sm" variant="secondary">
            <Link to={`/admin/courses/${course.id}/preview`}>
              <EyeIcon data-icon="inline-start" />
              Preview as learner
            </Link>
          </Button>
          <Button
            size="sm"
            variant={locked ? "outline" : "default"}
            onClick={() => {
              if (
                !course.published &&
                !window.confirm(
                  "Publish this course? It will go live for assigned cohorts and editing will be locked until you unpublish."
                )
              ) {
                return
              }
              void setCoursePublished(course.id, !course.published)
                .then(() => {
                  toast.success(
                    course.published
                      ? "Course unpublished — editing is unlocked"
                      : "Course published and locked for editing"
                  )
                })
                .catch(() => toast.error("Could not update publish status"))
            }}
          >
            {course.published ? "Unpublish to edit" : "Publish course"}
          </Button>
        </div>
      </div>

      {locked ? (
        <Alert>
          <AlertTitle>Published — editing locked</AlertTitle>
          <AlertDescription>
            This course is live. Unpublish it if you need to change modules,
            lessons, cover, or cohort assignments.
          </AlertDescription>
        </Alert>
      ) : null}

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid gap-4 overflow-hidden rounded-2xl border lg:grid-cols-[1.3fr_1fr]"
      >
        <div className="relative min-h-52">
          <img
            src={course.coverImage}
            alt=""
            className="absolute inset-0 size-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-black/20" />
          <div className="relative flex h-full flex-col justify-end p-6 text-white">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="w-fit">
                {status}
              </Badge>
              {locked ? null : (
                <>
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={(event) => {
                      void handleCoverUpload(event.target.files)
                      event.target.value = ""
                    }}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="w-fit"
                    onClick={() => coverInputRef.current?.click()}
                  >
                    <UploadIcon data-icon="inline-start" />
                    Change cover
                  </Button>
                </>
              )}
            </div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight md:text-3xl">
              {course.title}
            </h1>
            <p className="mt-2 max-w-xl text-sm text-white/80">
              {course.description}
            </p>
          </div>
        </div>
        <div className="flex flex-col justify-center gap-4 bg-muted/30 p-6">
          <div>
            <p className="text-xs tracking-wide text-muted-foreground uppercase">
              Facilitator
            </p>
            <p className="font-medium">{course.facilitator}</p>
            <p className="text-sm text-muted-foreground">
              {course.facilitatorTitle}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-sm">
            <div>
              <p className="text-muted-foreground">Modules</p>
              <p className="font-heading text-xl font-semibold">
                {course.moduleCount}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Lessons</p>
              <p className="font-heading text-xl font-semibold">
                {course.lessonCount}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Duration</p>
              <p className="font-heading text-xl font-semibold">
                {course.duration}
              </p>
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="assign-cohort">Assign cohort</Label>
            {locked ? null : (
              <div className="flex gap-2">
                <select
                  id="assign-cohort"
                  className="h-9 min-w-0 flex-1 rounded-lg border bg-background px-2 text-sm"
                  value={cohortToAdd}
                  onChange={(event) => setCohortToAdd(event.target.value)}
                >
                  <option value="">Select a cohort…</option>
                  {availableCohorts.map((cohort) => (
                    <option key={cohort.id} value={cohort.id}>
                      {cohort.name}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!cohortToAdd}
                  onClick={addAssignedCohort}
                >
                  Add
                </Button>
              </div>
            )}
            <div className="flex flex-wrap gap-1.5">
              {assignedCohorts.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No cohorts assigned yet.
                </p>
              ) : (
                assignedCohorts.map((cohort) =>
                  cohort ? (
                    <Badge
                      key={cohort.id}
                      variant="secondary"
                      className={locked ? undefined : "gap-1 pr-1"}
                    >
                      {cohort.name}
                      {locked ? null : (
                        <button
                          type="button"
                          className="rounded-full p-0.5 hover:bg-foreground/10"
                          onClick={() => removeAssignedCohort(cohort.id)}
                          aria-label={`Remove ${cohort.name}`}
                        >
                          <XIcon className="size-3" />
                        </button>
                      )}
                    </Badge>
                  ) : null
                )
              )}
            </div>
          </div>
        </div>
      </motion.div>

      <div className="flex flex-col gap-4">
        {course.modules.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-10 text-center">
            <p className="font-heading text-lg font-semibold">No modules yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Add a module, then attach lessons, quizzes, or assignments.
            </p>
            {locked ? null : (
              <Button className="mt-4" onClick={openCreateModule}>
                <PlusIcon data-icon="inline-start" />
                Add first module
              </Button>
            )}
          </div>
        ) : (
          course.modules.map((module, moduleIndex) => (
            <motion.div
              key={module.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 * moduleIndex }}
            >
              <Card className="shadow-none">
                <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
                  <div>
                    <CardDescription>Module {moduleIndex + 1}</CardDescription>
                    <CardTitle className="font-heading text-lg">
                      {module.title}
                    </CardTitle>
                    <CardDescription>{module.summary}</CardDescription>
                  </div>
                  {locked ? null : (
                    <div className="flex flex-wrap items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={moduleIndex === 0}
                        onClick={() => void handleMoveModule(module.id, "up")}
                        aria-label="Move module up"
                      >
                        <ChevronUpIcon className="size-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={
                          moduleIndex === resolvedCourse.modules.length - 1
                        }
                        onClick={() => void handleMoveModule(module.id, "down")}
                        aria-label="Move module down"
                      >
                        <ChevronDownIcon className="size-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openCreateLesson(module.id)}
                      >
                        <PlusIcon data-icon="inline-start" />
                        Add
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditModule(module)}
                      >
                        <PencilIcon data-icon="inline-start" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          void handleDeleteModule(
                            module.id,
                            module.lessons.length
                          )
                        }
                      >
                        <Trash2Icon className="size-4 text-destructive" />
                      </Button>
                    </div>
                  )}
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  {module.lessons.length === 0 ? (
                    <p className="rounded-lg border border-dashed px-3 py-4 text-sm text-muted-foreground">
                      {locked
                        ? "No items in this module."
                        : "No items yet. Add a video, write, resource, quiz, or assignment."}
                    </p>
                  ) : (
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={(event) =>
                        handleLessonDragEnd(module.id, event)
                      }
                    >
                      <SortableContext
                        items={module.lessons.map((lesson) => lesson.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        <div className="flex flex-col gap-2">
                          {module.lessons.map((item, lessonIndex) => (
                            <SortableLessonCard
                              key={item.id}
                              item={item}
                              lessonIndex={lessonIndex}
                              expanded={expandedLessonId === item.id}
                              locked={locked}
                              onToggleExpand={() =>
                                setExpandedLessonId(
                                  expandedLessonId === item.id ? null : item.id
                                )
                              }
                              onEdit={() => openEditLesson(module.id, item)}
                              onDelete={() => void handleDeleteLesson(item.id)}
                            />
                          ))}
                        </div>
                      </SortableContext>
                    </DndContext>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))
        )}
      </div>

      <Dialog
        open={moduleOpen}
        onOpenChange={(open) => {
          setModuleOpen(open)
          if (!open) resetModuleForm()
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingModuleId ? "Edit module" : "Add module"}
            </DialogTitle>
            <DialogDescription>
              Group related lessons into a curriculum chapter.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="grid gap-2">
              <Label htmlFor="module-title">Title</Label>
              <Input
                id="module-title"
                value={moduleTitle}
                onChange={(event) => setModuleTitle(event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="module-summary">Summary</Label>
              <textarea
                id="module-summary"
                className="min-h-24 rounded-lg border bg-background px-3 py-2 text-sm"
                value={moduleSummary}
                onChange={(event) => setModuleSummary(event.target.value)}
              />
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModuleOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => void handleSaveModule()}>
              {editingModuleId ? "Save changes" : "Add module"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={lessonOpen}
        onOpenChange={(open) => {
          setLessonOpen(open)
          if (!open) resetLessonForm()
        }}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {editingLessonId ? "Edit lesson" : "Add lesson"}
            </DialogTitle>
            <DialogDescription>
              Choose a type, then fill in the fields for that lesson.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="grid gap-2">
              <Label htmlFor="lesson-type">Type</Label>
              <select
                id="lesson-type"
                className="h-9 rounded-lg border bg-background px-2 text-sm"
                value={lessonType}
                disabled={Boolean(editingLessonId)}
                onChange={(event) => {
                  const next = event.target.value as LessonType
                  setLessonType(next)
                  setMedia(null)
                  setMediaError("")
                  if (next === "assignment") setLessonDuration("45 min")
                  if (next === "quiz") setLessonDuration("10 min")
                  if (fileInputRef.current) fileInputRef.current.value = ""
                }}
              >
                <option value="video">
                  Video — learners watch an uploaded video
                </option>
                <option value="document">
                  Write — reading lesson with formatted text
                </option>
                <option value="resource">
                  Resource — downloadable files (PDF, slides, zip)
                </option>
                <option value="quiz">
                  Quiz — multiple-choice questions, auto-marked
                </option>
                <option value="assignment">
                  Assignment — submit answers for facilitator marking
                </option>
              </select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="lesson-module">Module</Label>
              <select
                id="lesson-module"
                className="h-9 rounded-lg border bg-background px-2 text-sm"
                value={lessonModuleId}
                onChange={(event) => setLessonModuleId(event.target.value)}
              >
                <option value="">Choose module…</option>
                {course.modules.map((module, moduleIndex) => {
                  const lessonCount = module.lessons.length
                  const countLabel =
                    lessonCount === 0
                      ? "empty"
                      : `${lessonCount} lesson${lessonCount === 1 ? "" : "s"}`
                  return (
                    <option key={module.id} value={module.id}>
                      {moduleIndex + 1}. {module.title} ({countLabel})
                    </option>
                  )
                })}
              </select>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-2 sm:col-span-2">
                <Label htmlFor="lesson-title">Title</Label>
                <Input
                  id="lesson-title"
                  value={lessonTitle}
                  onChange={(event) => setLessonTitle(event.target.value)}
                  placeholder={
                    lessonType === "assignment"
                      ? "e.g. Export readiness checklist"
                      : lessonType === "quiz"
                        ? "e.g. Module knowledge check"
                        : "Lesson title"
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="lesson-duration">
                  {lessonType === "quiz" || lessonType === "assignment"
                    ? "Expected time to complete"
                    : "Duration"}
                </Label>
                <select
                  id="lesson-duration"
                  className="h-9 rounded-lg border bg-background px-2 text-sm"
                  value={
                    LESSON_DURATION_OPTIONS.includes(
                      lessonDuration as (typeof LESSON_DURATION_OPTIONS)[number]
                    )
                      ? lessonDuration
                      : ""
                  }
                  onChange={(event) => setLessonDuration(event.target.value)}
                >
                  <option value="" disabled>
                    Choose time…
                  </option>
                  {LESSON_DURATION_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                  {lessonDuration &&
                  !LESSON_DURATION_OPTIONS.includes(
                    lessonDuration as (typeof LESSON_DURATION_OPTIONS)[number]
                  ) ? (
                    <option value={lessonDuration}>{lessonDuration}</option>
                  ) : null}
                </select>
              </div>
            </div>

            {lessonType === "document" ? (
              <div className="grid gap-2">
                <Label>Reading content</Label>
                <RichTextEditor
                  key={editingLessonId ?? "new-write"}
                  value={lessonDescription}
                  onChange={setLessonDescription}
                  placeholder="Write the reading learners should go through…"
                />
              </div>
            ) : lessonType === "video" || lessonType === "resource" ? (
              <div className="grid gap-2">
                <Label htmlFor="lesson-desc">Description (optional)</Label>
                <textarea
                  id="lesson-desc"
                  className="min-h-16 rounded-lg border bg-background px-3 py-2 text-sm"
                  value={lessonDescription}
                  onChange={(event) => setLessonDescription(event.target.value)}
                  placeholder="Short note for learners…"
                />
              </div>
            ) : null}

            {lessonType === "assignment" ? (
              <div className="grid gap-3 rounded-xl border p-3">
                <div>
                  <p className="text-sm font-medium">Assignment details</p>
                  <p className="text-xs text-muted-foreground">
                    Learners submit evidence. Facilitators score submissions
                    from Grading.
                  </p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label htmlFor="assign-due">Due date</Label>
                    <Input
                      id="assign-due"
                      type="date"
                      value={assignmentDue}
                      onChange={(event) => setAssignmentDue(event.target.value)}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="assign-max">Max score</Label>
                    <Input
                      id="assign-max"
                      type="number"
                      min={1}
                      max={100}
                      value={assignmentMaxScore}
                      onChange={(event) =>
                        setAssignmentMaxScore(
                          Number(event.target.value) || 100
                        )
                      }
                    />
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="assign-brief">What should they produce?</Label>
                  <textarea
                    id="assign-brief"
                    className="min-h-20 rounded-lg border bg-background px-3 py-2 text-sm"
                    placeholder="Overall outcome for this module check…"
                    value={assignmentBrief}
                    onChange={(event) => setAssignmentBrief(event.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="assign-instructions">
                    Extra instructions (optional)
                  </Label>
                  <textarea
                    id="assign-instructions"
                    className="min-h-14 rounded-lg border bg-background px-3 py-2 text-sm"
                    placeholder="Formats, length, what you’ll mark against…"
                    value={assignmentInstructions}
                    onChange={(event) =>
                      setAssignmentInstructions(event.target.value)
                    }
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={allowFileUpload}
                    onChange={(event) =>
                      setAllowFileUpload(event.target.checked)
                    }
                  />
                  Allow an extra supporting file upload
                </label>

                <div className="grid gap-3 border-t pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium">Questions</p>
                      <p className="text-xs text-muted-foreground">
                        Learners answer each question. Facilitators mark the
                        whole submission manually.
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setAssignmentQuestions((prev) => [
                          ...prev,
                          emptyAssignmentQuestion(),
                        ])
                      }
                    >
                      <PlusIcon data-icon="inline-start" />
                      Add question
                    </Button>
                  </div>
                  {assignmentQuestions.map((question, index) => (
                    <div
                      key={question.id}
                      className="grid gap-2 rounded-lg border bg-muted/20 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <Label htmlFor={`aq-${question.id}`}>
                          Question {index + 1}
                        </Label>
                        {assignmentQuestions.length > 1 ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setAssignmentQuestions((prev) =>
                                prev.filter((item) => item.id !== question.id)
                              )
                            }
                          >
                            <Trash2Icon data-icon="inline-start" />
                            Remove
                          </Button>
                        ) : null}
                      </div>
                      <Input
                        id={`aq-${question.id}`}
                        placeholder="Ask the learner…"
                        value={question.prompt}
                        onChange={(event) =>
                          setAssignmentQuestions((prev) =>
                            prev.map((item) =>
                              item.id === question.id
                                ? { ...item, prompt: event.target.value }
                                : item
                            )
                          )
                        }
                      />
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div className="grid gap-1">
                          <Label
                            htmlFor={`aq-type-${question.id}`}
                            className="text-xs"
                          >
                            Answer type
                          </Label>
                          <select
                            id={`aq-type-${question.id}`}
                            className="h-9 rounded-lg border bg-background px-2 text-sm"
                            value={question.type}
                            onChange={(event) =>
                              setAssignmentQuestions((prev) =>
                                prev.map((item) =>
                                  item.id === question.id
                                    ? {
                                        ...item,
                                        type: event.target
                                          .value as AssignmentQuestionType,
                                      }
                                    : item
                                )
                              )
                            }
                          >
                            <option value="short_text">Short text</option>
                            <option value="long_text">Long text</option>
                            <option value="file">File upload</option>
                          </select>
                        </div>
                        <label className="flex items-end gap-2 pb-2 text-sm">
                          <input
                            type="checkbox"
                            className="size-4 accent-primary"
                            checked={question.required}
                            onChange={(event) =>
                              setAssignmentQuestions((prev) =>
                                prev.map((item) =>
                                  item.id === question.id
                                    ? {
                                        ...item,
                                        required: event.target.checked,
                                      }
                                    : item
                                )
                              )
                            }
                          />
                          Required
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : lessonType === "quiz" ? (
              <div className="grid gap-3 rounded-xl border p-3">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">Quiz questions</p>
                    <p className="text-xs text-muted-foreground">
                      Set marks per question. Pass % uses marks earned ÷ total
                      marks.
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Total marks: {quizTotalMarks(questions)}
                    </p>
                  </div>
                  <div className="grid gap-1">
                    <Label htmlFor="pass-score" className="text-xs">
                      Passing score %
                    </Label>
                    <Input
                      id="pass-score"
                      type="number"
                      min={1}
                      max={100}
                      className="w-24"
                      value={quizPassing}
                      onChange={(event) =>
                        setQuizPassing(Number(event.target.value) || 70)
                      }
                    />
                  </div>
                </div>

                {questions.map((question, questionIndex) => (
                  <div
                    key={question.id}
                    className="grid gap-2 rounded-lg border bg-muted/20 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Label htmlFor={`q-${question.id}`}>
                        Question {questionIndex + 1}
                      </Label>
                      {questions.length > 1 ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setQuestions((prev) =>
                              prev.filter((item) => item.id !== question.id)
                            )
                          }
                        >
                          <Trash2Icon data-icon="inline-start" />
                          Remove
                        </Button>
                      ) : null}
                    </div>
                    <div className="grid gap-2 sm:grid-cols-[1fr_7rem]">
                      <Input
                        id={`q-${question.id}`}
                        placeholder="Ask the learner…"
                        value={question.prompt}
                        onChange={(event) =>
                          setQuestions((prev) =>
                            prev.map((item) =>
                              item.id === question.id
                                ? { ...item, prompt: event.target.value }
                                : item
                            )
                          )
                        }
                      />
                      <div className="grid gap-1">
                        <Label
                          htmlFor={`q-marks-${question.id}`}
                          className="text-xs"
                        >
                          Marks
                        </Label>
                        <Input
                          id={`q-marks-${question.id}`}
                          type="number"
                          min={1}
                          max={100}
                          value={question.marks ?? 1}
                          onChange={(event) =>
                            setQuestions((prev) =>
                              prev.map((item) =>
                                item.id === question.id
                                  ? {
                                      ...item,
                                      marks: Math.max(
                                        1,
                                        Number(event.target.value) || 1
                                      ),
                                    }
                                  : item
                              )
                            )
                          }
                        />
                      </div>
                    </div>
                    <div className="grid gap-2">
                      {question.options.map((option, optionIndex) => (
                        <div key={option.id} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`correct-${question.id}`}
                            className="size-4 accent-primary"
                            checked={question.correctOptionId === option.id}
                            onChange={() =>
                              setQuestions((prev) =>
                                prev.map((item) =>
                                  item.id === question.id
                                    ? { ...item, correctOptionId: option.id }
                                    : item
                                )
                              )
                            }
                            aria-label={`Mark option ${optionIndex + 1} correct`}
                          />
                          <Input
                            placeholder={`Option ${optionIndex + 1}`}
                            value={option.label}
                            onChange={(event) =>
                              setQuestions((prev) =>
                                prev.map((item) =>
                                  item.id === question.id
                                    ? {
                                        ...item,
                                        options: item.options.map((entry) =>
                                          entry.id === option.id
                                            ? {
                                                ...entry,
                                                label: event.target.value,
                                              }
                                            : entry
                                        ),
                                      }
                                    : item
                                )
                              )
                            }
                          />
                        </div>
                      ))}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="w-fit"
                        onClick={() =>
                          setQuestions((prev) =>
                            prev.map((item) =>
                              item.id === question.id
                                ? {
                                    ...item,
                                    options: [
                                      ...item.options,
                                      {
                                        id: `o-${crypto.randomUUID().slice(0, 6)}`,
                                        label: "",
                                      },
                                    ],
                                  }
                                : item
                            )
                          )
                        }
                      >
                        Add option
                      </Button>
                    </div>
                  </div>
                ))}

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="w-fit"
                  onClick={() =>
                    setQuestions((prev) => [...prev, emptyQuestion()])
                  }
                >
                  <PlusIcon data-icon="inline-start" />
                  Add question
                </Button>
              </div>
            ) : lessonType === "video" ||
              lessonType === "resource" ||
              lessonType === "document" ? (
              <div className="grid gap-3 rounded-xl border p-3">
                <div>
                  <p className="text-sm font-medium">
                    {lessonType === "document"
                      ? "Optional attachment"
                      : `Upload ${lessonType} file`}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {lessonType === "document"
                      ? "Write lessons are reading-first. Attach a PDF or Word file only if needed."
                      : lessonType === "video"
                        ? "Video uploads to the server and streams for learners (buffers as they watch)."
                        : "File uploads to the server so learners can open it."}
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept={ACCEPT[lessonType as MediaLessonType]}
                  onChange={(event) => handleFileChange(event.target.files)}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="w-fit"
                  disabled={mediaUploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <UploadIcon data-icon="inline-start" />
                  Choose file
                </Button>
                {mediaUploading ? (
                  <p className="text-sm text-muted-foreground">
                    Uploading to server…
                  </p>
                ) : null}
                {mediaError ? (
                  <p className="text-sm text-destructive">{mediaError}</p>
                ) : null}
                {media ? (
                  <div className="rounded-lg border bg-background p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium">{media.fileName}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatBytes(media.fileSize)} · {media.mimeType || "file"}
                        </p>
                        <p className="mt-1 inline-flex items-center gap-1 text-xs text-primary">
                          <CheckCircle2Icon className="size-3.5" />
                          {pendingMediaFile
                            ? "Selected — will upload when you save"
                            : media.url.startsWith("/uploads/")
                              ? "Stored on server for streaming"
                              : media.validationMessage}
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          if (media.url.startsWith("blob:")) {
                            URL.revokeObjectURL(media.url)
                          }
                          setMedia(null)
                          setPendingMediaFile(null)
                          if (fileInputRef.current) fileInputRef.current.value = ""
                        }}
                      >
                        Remove
                      </Button>
                    </div>
                    {lessonType === "video" ? (
                      <video
                        src={media.url}
                        controls
                        playsInline
                        preload="metadata"
                        className="mt-3 max-h-48 w-full rounded-lg bg-black"
                      />
                    ) : media.mimeType.startsWith("image/") ? (
                      <img
                        src={media.url}
                        alt=""
                        className="mt-3 max-h-48 rounded-lg object-contain"
                      />
                    ) : (
                      <iframe
                        title={media.fileName}
                        src={media.url}
                        className="mt-3 h-48 w-full rounded-lg border bg-muted/30"
                      />
                    )}
                  </div>
                ) : null}
              </div>
            ) : null}
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLessonOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => void handleSaveLesson()}
              disabled={mediaUploading}
            >
              {mediaUploading
                ? "Uploading…"
                : editingLessonId
                  ? "Save changes"
                  : lessonType === "assignment"
                    ? "Add assignment"
                    : lessonType === "quiz"
                      ? "Add quiz"
                      : "Add lesson"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageLayout>
  )
}
