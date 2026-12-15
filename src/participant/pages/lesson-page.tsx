import { useEffect, useMemo, useRef, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { motion } from "motion/react"
import { toast } from "sonner"
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleIcon,
  ClipboardCheckIcon,
  DownloadIcon,
  FileTextIcon,
  HelpCircleIcon,
  PackageIcon,
  PlayCircleIcon,
  PlayIcon,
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { useAuth } from "@/shared/auth/auth-context"
import { RichTextHtml } from "@/shared/components/rich-text-editor"
import { useDemoData } from "@/shared/data/demo-data-context"
import {
  lessonTypeLabel,
  quizEarnedMarks,
  quizQuestionMarks,
  quizTotalMarks,
  type LessonType,
} from "@/shared/data/mock-learning"
import { useLearning } from "@/shared/learning/learning-context"
import { useParticipantAccess } from "@/shared/learning/use-participant-access"

const outlineIcon: Record<LessonType, typeof PlayCircleIcon> = {
  video: PlayCircleIcon,
  document: FileTextIcon,
  resource: PackageIcon,
  quiz: HelpCircleIcon,
  assignment: ClipboardCheckIcon,
}

function formatBytes(size: number) {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

function formatDue(dueAt: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dueAt)) {
    const date = new Date(`${dueAt}T12:00:00`)
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    }
  }
  return dueAt
}

export function ParticipantLessonPage({
  preview = false,
}: {
  preview?: boolean
}) {
  const navigate = useNavigate()
  const { courseId = "", lessonId = "" } = useParams()
  const { user } = useAuth()
  const { getLessonContext, markLessonComplete } = useLearning()
  const {
    getParticipantSubmissions,
    getAssignmentById,
    setAssignmentSubmissions,
  } = useDemoData()
  const { courses, onboarded } = useParticipantAccess()
  const context = useMemo(
    () => getLessonContext(courseId, lessonId),
    [courseId, lessonId, getLessonContext]
  )
  const hasAccess = courses.some((item) => item.id === courseId)
  const courseBase = preview
    ? `/admin/courses/${courseId}/preview`
    : `/participant/courses/${courseId}`
  const lessonPath = (id: string) => `${courseBase}/lessons/${id}`
  const participantId = user?.id ?? "participant-1"
  const [completed, setCompleted] = useState(
    () => context?.lesson.completed ?? false
  )
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [quizSubmitted, setQuizSubmitted] = useState(false)
  const [quizScore, setQuizScore] = useState<number | null>(null)
  const [assignmentAnswers, setAssignmentAnswers] = useState<
    Record<string, string>
  >({})
  const [questionFiles, setQuestionFiles] = useState<
    Record<string, File | null>
  >({})
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const submission = useMemo(() => {
    return getParticipantSubmissions(participantId).find(
      (item) => item.assignmentId === lessonId
    )
  }, [getParticipantSubmissions, participantId, lessonId])

  useEffect(() => {
    setCompleted(context?.lesson.completed ?? false)
    setAnswers({})
    setQuizSubmitted(false)
    setQuizScore(null)
    const fromSubmission: Record<string, string> = {}
    for (const answer of submission?.answers ?? []) {
      if (answer.text) fromSubmission[answer.questionId] = answer.text
      if (answer.fileName) fromSubmission[answer.questionId] = answer.fileName
    }
    setAssignmentAnswers(fromSubmission)
    setQuestionFiles({})
    setUploadFile(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }, [context?.lesson.completed, lessonId, submission?.answers])

  if (!context || (!preview && (!hasAccess || !onboarded))) {
    return (
      <div className="flex flex-col gap-3">
        <h1 className="font-heading text-2xl font-semibold">
          {!context
            ? "Lesson not found"
            : !onboarded
              ? "Finish onboarding to open lessons"
              : "This lesson is not available for your cohort"}
        </h1>
        <Button asChild variant="outline" size="sm" className="w-fit">
          <Link to={preview ? `/admin/courses/${courseId}` : "/participant/courses"}>
            {preview ? "Back to course" : "Back to courses"}
          </Link>
        </Button>
      </div>
    )
  }

  const { course, module, lesson, previous, next, position, total } = context
  const progressPct = Math.round((position / total) * 100)
  const quiz = lesson.quiz
  const media = lesson.media
  const assignment =
    lesson.assignment ??
    (() => {
      const linked = getAssignmentById(lesson.id)
      if (!linked) return undefined
      return {
        dueAt: linked.due,
        maxScore: linked.maxScore,
        brief: linked.brief,
        allowFileUpload: linked.allowFileUpload ?? true,
        instructions: linked.instructions,
        questions: linked.questions ?? [],
      }
    })()
  const assignmentLocked =
    submission?.status === "Submitted" || submission?.status === "Graded"

  function markComplete() {
    if (preview) {
      setCompleted(true)
      toast.message("Preview only — progress is not saved")
      return
    }
    void markLessonComplete(course.id, lesson.id, true)
      .then(() => {
        setCompleted(true)
        toast.success("Lesson marked complete")
      })
      .catch(() => toast.error("Could not update progress"))
  }

  function go(targetId: string | undefined) {
    if (!targetId) return
    navigate(lessonPath(targetId))
  }

  function submitAssignment() {
    if (!assignment) return
    if (preview) {
      setCompleted(true)
      toast.message("Preview only — submission is not saved")
      return
    }
    const questions = assignment.questions ?? []
    for (const question of questions) {
      if (!question.required) continue
      if (question.type === "file") {
        const existing = submission?.answers?.find(
          (item) => item.questionId === question.id
        )?.fileName
        if (!questionFiles[question.id] && !existing) {
          toast.error(`Upload a file for: ${question.prompt}`)
          return
        }
      } else if (!assignmentAnswers[question.id]?.trim()) {
        toast.error(`Answer required: ${question.prompt}`)
        return
      }
    }

    const builtAnswers = questions.map((question) => {
      if (question.type === "file") {
        return {
          questionId: question.id,
          fileName:
            questionFiles[question.id]?.name ??
            submission?.answers?.find((item) => item.questionId === question.id)
              ?.fileName,
        }
      }
      return {
        questionId: question.id,
        text: assignmentAnswers[question.id]?.trim() || undefined,
      }
    })

    const fileName = uploadFile?.name ?? submission?.fileName
    setAssignmentSubmissions((prev) => {
      const existing = prev.find(
        (item) =>
          item.assignmentId === lesson.id &&
          item.participantId === participantId
      )
      if (existing) {
        return prev.map((item) =>
          item.id === existing.id
            ? {
                ...item,
                status: "Submitted",
                submittedAt: "Today",
                fileName,
                answers: builtAnswers,
              }
            : item
        )
      }
      return [
        ...prev,
        {
          id: `sub-${crypto.randomUUID().slice(0, 8)}`,
          assignmentId: lesson.id,
          participantId,
          participantName: user?.name ?? "Participant",
          organization: user?.organization ?? "Enterprise",
          status: "Submitted",
          submittedAt: "Today",
          fileName,
          answers: builtAnswers,
        },
      ]
    })
    void markLessonComplete(course.id, lesson.id, true)
      .then(() => {
        setCompleted(true)
        toast.success("Submitted — waiting for facilitator feedback")
      })
      .catch(() =>
        toast.success("Submitted — waiting for facilitator feedback")
      )
    setUploadFile(null)
    setQuestionFiles({})
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  function submitQuiz() {
    if (!quiz) return
    const unanswered = quiz.questions.some(
      (question) => !answers[question.id]
    )
    if (unanswered) {
      toast.error("Answer every question before submitting")
      return
    }
    const totalMarks = quizTotalMarks(quiz.questions)
    const earnedMarks = quizEarnedMarks(quiz.questions, answers)
    const score =
      totalMarks > 0 ? Math.round((earnedMarks / totalMarks) * 100) : 0
    setQuizScore(score)
    setQuizSubmitted(true)
    if (score >= quiz.passingScore) {
      if (preview) {
        setCompleted(true)
        toast.message(
          `Preview ${earnedMarks}/${totalMarks} marks (${score}%) — not saved`
        )
        return
      }
      void markLessonComplete(course.id, lesson.id, true)
        .then(() => {
          setCompleted(true)
          toast.success(`Passed with ${earnedMarks}/${totalMarks} marks (${score}%)`)
        })
        .catch(() => toast.error("Could not save quiz progress"))
    } else {
      toast.message(
        preview
          ? `Preview ${earnedMarks}/${totalMarks} marks (${score}%) — need ${quiz.passingScore}% to pass`
          : `Scored ${earnedMarks}/${totalMarks} marks (${score}%) — need ${quiz.passingScore}% to pass`
      )
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {preview ? (
        <Alert>
          <AlertTitle>Learner preview</AlertTitle>
          <AlertDescription>
            You’re viewing this lesson as a participant would. Progress is not
            saved.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link to={courseBase}>
            <ArrowLeftIcon data-icon="inline-start" />
            {course.shortTitle}
          </Link>
        </Button>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span>
            Lesson {position} of {total}
          </span>
          <div className="w-28">
            <Progress value={progressPct} />
          </div>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <motion.div
          key={lesson.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-4"
        >
          <div className="overflow-hidden rounded-2xl border bg-zinc-950 text-white">
            {lesson.type === "video" ? (
              media?.url ? (
                <video
                  key={media.url}
                  src={media.url}
                  controls
                  playsInline
                  preload="metadata"
                  className="aspect-video w-full bg-black"
                />
              ) : (
                <div className="relative aspect-video bg-[radial-gradient(circle_at_30%_20%,oklch(0.35_0.06_150),transparent_45%),linear-gradient(160deg,#0b1220,#111827)]">
                  <img
                    src={course.coverImage}
                    alt=""
                    className="absolute inset-0 size-full object-cover opacity-35"
                  />
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                    <button
                      type="button"
                      className="flex size-16 items-center justify-center rounded-full bg-white/95 text-zinc-900 shadow-lg transition hover:scale-105"
                      onClick={() =>
                        toast.message("No uploaded video yet for this lesson")
                      }
                    >
                      <PlayIcon className="size-6 fill-current" />
                    </button>
                    <p className="text-sm text-white/80">
                      {lesson.duration} video
                    </p>
                  </div>
                </div>
              )
            ) : lesson.type === "quiz" ? (
              <div className="flex aspect-[16/9] flex-col items-center justify-center gap-3 bg-[linear-gradient(160deg,oklch(0.25_0.03_150),oklch(0.18_0.02_160))] p-8 text-center">
                <p className="font-heading text-lg font-semibold">
                  Knowledge check
                </p>
                <p className="max-w-md text-sm text-white/70">
                  {quiz
                    ? `${quiz.questions.length} questions · ${quizTotalMarks(quiz.questions)} marks · pass at ${quiz.passingScore}%`
                    : lesson.description}
                </p>
              </div>
            ) : lesson.type === "assignment" ? (
              <div className="flex aspect-[16/9] flex-col items-center justify-center gap-3 bg-[linear-gradient(160deg,oklch(0.28_0.04_145),oklch(0.16_0.02_160))] p-8 text-center">
                <ClipboardCheckIcon className="size-10 text-primary" />
                <p className="font-heading text-lg font-semibold">
                  Course assignment
                </p>
                <p className="max-w-md text-sm text-white/70">
                  {assignment
                    ? `Due ${formatDue(assignment.dueAt)} · ${assignment.questions?.length ?? 0} questions · max ${assignment.maxScore} points`
                    : lesson.description}
                </p>
                {submission ? (
                  <Badge variant="secondary">{submission.status}</Badge>
                ) : null}
              </div>
            ) : (
              <div className="flex aspect-[16/9] flex-col items-center justify-center gap-3 bg-[linear-gradient(160deg,oklch(0.25_0.03_150),oklch(0.18_0.02_160))] p-8 text-center">
                {media?.mimeType.startsWith("image/") ? (
                  <img
                    src={media.url}
                    alt=""
                    className="max-h-48 rounded-lg object-contain"
                  />
                ) : (
                  <FileTextIcon className="size-10 text-primary" />
                )}
                <p className="font-heading text-lg font-semibold">
                  {lesson.type === "resource"
                    ? "Learning resource"
                    : "Reading pack"}
                </p>
                <p className="max-w-md text-sm text-white/70">
                  {media?.fileName ?? lesson.description}
                </p>
                {media?.url ? (
                  <Button asChild variant="secondary" size="sm">
                    <a href={media.url} download={media.fileName}>
                      <DownloadIcon data-icon="inline-start" />
                      Download file
                    </a>
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => toast.message("No file attached yet")}
                  >
                    <DownloadIcon data-icon="inline-start" />
                    Open resource
                  </Button>
                )}
              </div>
            )}
          </div>

          <Card className="shadow-none">
            <CardHeader>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{lessonTypeLabel(lesson.type)}</Badge>
                <Badge variant={completed ? "default" : "secondary"}>
                  {completed ? "Completed" : "In progress"}
                </Badge>
              </div>
              <CardTitle className="font-heading text-2xl">
                {lesson.title}
              </CardTitle>
              <CardDescription>
                {module.title} · {lesson.duration}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {lesson.type === "document" ? (
                <RichTextHtml html={lesson.content || lesson.description} />
              ) : lesson.content || lesson.description ? (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {lesson.content || lesson.description}
                </p>
              ) : null}

              {lesson.type === "assignment" && assignment ? (
                <div className="flex flex-col gap-4">
                  <div className="rounded-xl border bg-muted/20 p-4">
                    <p className="text-sm font-medium">Brief</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {assignment.brief}
                    </p>
                    {assignment.instructions ? (
                      <p className="mt-3 text-sm text-muted-foreground">
                        <span className="font-medium text-foreground">
                          Instructions:{" "}
                        </span>
                        {assignment.instructions}
                      </p>
                    ) : null}
                    <p className="mt-3 text-xs text-muted-foreground">
                      Due {formatDue(assignment.dueAt)} · Facilitators mark this
                      manually
                    </p>
                  </div>

                  {submission?.status === "Graded" ? (
                    <div className="space-y-3">
                      <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm">
                        <p className="font-medium">
                          Score {submission.score}/{assignment.maxScore}
                        </p>
                        <p className="mt-1 text-muted-foreground">
                          {submission.feedback}
                        </p>
                      </div>
                      {(assignment.questions ?? []).map((question, index) => {
                        const answer = submission.answers?.find(
                          (item) => item.questionId === question.id
                        )
                        return (
                          <div
                            key={question.id}
                            className="rounded-xl border p-3 text-sm"
                          >
                            <p className="font-medium">
                              {index + 1}. {question.prompt}
                            </p>
                            <p className="mt-1 text-muted-foreground">
                              {answer?.text ||
                                answer?.fileName ||
                                "No answer recorded"}
                            </p>
                          </div>
                        )
                      })}
                    </div>
                  ) : assignmentLocked ? (
                    <div className="space-y-3">
                      <div className="rounded-xl border p-4 text-sm text-muted-foreground">
                        Submitted
                        {submission?.fileName ? (
                          <>
                            {" "}
                            with supporting file{" "}
                            <span className="font-medium text-foreground">
                              {submission.fileName}
                            </span>
                          </>
                        ) : null}
                        . Waiting for facilitator feedback.
                      </div>
                      {(assignment.questions ?? []).map((question, index) => {
                        const answer = submission?.answers?.find(
                          (item) => item.questionId === question.id
                        )
                        return (
                          <div
                            key={question.id}
                            className="rounded-xl border p-3 text-sm"
                          >
                            <p className="font-medium">
                              {index + 1}. {question.prompt}
                            </p>
                            <p className="mt-1 text-muted-foreground">
                              {answer?.text ||
                                answer?.fileName ||
                                "No answer recorded"}
                            </p>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {(assignment.questions ?? []).map((question, index) => (
                        <div
                          key={question.id}
                          className="grid gap-2 rounded-xl border p-3"
                        >
                          <Label htmlFor={`assign-q-${question.id}`}>
                            {index + 1}. {question.prompt}
                            {question.required ? (
                              <span className="text-destructive"> *</span>
                            ) : (
                              <span className="text-muted-foreground">
                                {" "}
                                (optional)
                              </span>
                            )}
                          </Label>
                          {question.type === "file" ? (
                            <div className="grid gap-1">
                              <Input
                                id={`assign-q-${question.id}`}
                                type="file"
                                accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.zip"
                                className="h-auto min-h-10 cursor-pointer py-2 file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-primary-foreground"
                                onChange={(event) => {
                                  const file = event.target.files?.[0] ?? null
                                  setQuestionFiles((prev) => ({
                                    ...prev,
                                    [question.id]: file,
                                  }))
                                  if (file) {
                                    toast.message(`Selected ${file.name}`)
                                  }
                                }}
                              />
                              {questionFiles[question.id] ? (
                                <p className="text-xs text-muted-foreground">
                                  Ready: {questionFiles[question.id]!.name} (
                                  {formatBytes(
                                    questionFiles[question.id]!.size
                                  )}
                                  )
                                </p>
                              ) : null}
                            </div>
                          ) : question.type === "short_text" ? (
                            <Input
                              id={`assign-q-${question.id}`}
                              value={assignmentAnswers[question.id] ?? ""}
                              onChange={(event) =>
                                setAssignmentAnswers((prev) => ({
                                  ...prev,
                                  [question.id]: event.target.value,
                                }))
                              }
                              placeholder="Your answer…"
                            />
                          ) : (
                            <textarea
                              id={`assign-q-${question.id}`}
                              className="min-h-24 rounded-lg border bg-background px-3 py-2 text-sm"
                              value={assignmentAnswers[question.id] ?? ""}
                              onChange={(event) =>
                                setAssignmentAnswers((prev) => ({
                                  ...prev,
                                  [question.id]: event.target.value,
                                }))
                              }
                              placeholder="Write your answer…"
                            />
                          )}
                        </div>
                      ))}
                      {assignment.allowFileUpload ? (
                        <div className="grid gap-2 rounded-xl border border-dashed p-3">
                          <Label htmlFor="assignment-file">
                            Supporting file (optional)
                          </Label>
                          <Input
                            id="assignment-file"
                            ref={fileInputRef}
                            type="file"
                            accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.zip"
                            className="h-auto min-h-10 cursor-pointer py-2 file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-primary-foreground"
                            onChange={(event) => {
                              const file = event.target.files?.[0] ?? null
                              setUploadFile(file)
                              if (file) toast.message(`Selected ${file.name}`)
                            }}
                          />
                          {uploadFile ? (
                            <p className="text-sm text-muted-foreground">
                              Ready:{" "}
                              <span className="font-medium text-foreground">
                                {uploadFile.name}
                              </span>{" "}
                              ({formatBytes(uploadFile.size)})
                            </p>
                          ) : null}
                        </div>
                      ) : null}
                      <Button onClick={submitAssignment} className="w-fit">
                        Submit for grading
                      </Button>
                    </div>
                  )}
                </div>
              ) : null}

              {lesson.type === "quiz" && quiz ? (
                <div className="flex flex-col gap-4">
                  {quiz.questions.map((question, index) => {
                    const marks = quizQuestionMarks(question)
                    return (
                      <div
                        key={question.id}
                        className="rounded-xl border p-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-sm font-medium">
                            {index + 1}. {question.prompt}
                          </p>
                          <Badge variant="outline" className="shrink-0">
                            {marks} mark{marks === 1 ? "" : "s"}
                          </Badge>
                        </div>
                        <div className="mt-3 flex flex-col gap-2">
                          {question.options.map((option) => {
                            const selected = answers[question.id] === option.id
                            const showResult = quizSubmitted
                            const isCorrect =
                              option.id === question.correctOptionId
                            return (
                              <label
                                key={option.id}
                                className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                                  selected ? "border-primary bg-primary/5" : ""
                                } ${
                                  showResult && isCorrect
                                    ? "border-primary"
                                    : showResult && selected && !isCorrect
                                      ? "border-destructive"
                                      : ""
                                }`}
                              >
                                <input
                                  type="radio"
                                  className="size-4 accent-primary"
                                  name={question.id}
                                  checked={selected}
                                  disabled={quizSubmitted && completed}
                                  onChange={() =>
                                    setAnswers((prev) => ({
                                      ...prev,
                                      [question.id]: option.id,
                                    }))
                                  }
                                />
                                {option.label}
                              </label>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })}
                  {quizScore !== null ? (
                    <p className="text-sm text-muted-foreground">
                      Score: {quizEarnedMarks(quiz.questions, answers)}/
                      {quizTotalMarks(quiz.questions)} marks ({quizScore}%) ·
                      Pass mark {quiz.passingScore}%
                    </p>
                  ) : null}
                  {!completed ? (
                    <Button onClick={submitQuiz} className="w-fit">
                      Submit quiz
                    </Button>
                  ) : null}
                </div>
              ) : null}

              <div className="flex flex-wrap gap-2">
                {lesson.type === "video" ||
                lesson.type === "document" ||
                lesson.type === "resource" ? (
                  !completed ? (
                    <Button onClick={markComplete}>
                      <CheckCircle2Icon data-icon="inline-start" />
                      Mark complete
                    </Button>
                  ) : (
                    <Button variant="outline" disabled>
                      <CheckCircle2Icon data-icon="inline-start" />
                      Completed
                    </Button>
                  )
                ) : null}
                {(lesson.type === "assignment" && assignmentLocked) ||
                (lesson.type === "quiz" && completed) ? (
                  <Button variant="outline" disabled>
                    <CheckCircle2Icon data-icon="inline-start" />
                    {lesson.type === "assignment"
                      ? submission?.status === "Graded"
                        ? "Graded"
                        : "Submitted"
                      : "Completed"}
                  </Button>
                ) : null}
                <Button
                  variant="outline"
                  disabled={!previous}
                  onClick={() => go(previous?.id)}
                >
                  <ChevronLeftIcon data-icon="inline-start" />
                  Previous
                </Button>
                <Button disabled={!next} onClick={() => go(next?.id)}>
                  Next lesson
                  <ChevronRightIcon data-icon="inline-end" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <Card className="h-fit shadow-none">
          <CardHeader>
            <CardTitle className="font-heading text-base">
              Course outline
            </CardTitle>
            <CardDescription>{course.title}</CardDescription>
          </CardHeader>
          <CardContent className="flex max-h-[70vh] flex-col gap-4 overflow-auto">
            {course.modules.map((item, moduleIndex) => (
              <div key={item.id} className="flex flex-col gap-1.5">
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Module {moduleIndex + 1} · {item.title}
                </p>
                {item.lessons.length === 0 ? (
                  <p className="px-2 py-1.5 text-xs text-muted-foreground">
                    No lessons yet
                  </p>
                ) : (
                  item.lessons.map((entry) => {
                    const active = entry.id === lesson.id
                    const Icon = outlineIcon[entry.type]
                    return (
                      <Link
                        key={entry.id}
                        to={lessonPath(entry.id)}
                        className={`flex items-start gap-2 rounded-md px-2 py-1.5 text-sm transition-colors ${
                          active
                            ? "bg-primary/10 font-medium text-primary"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                      >
                        <Icon className="mt-0.5 size-3.5 shrink-0" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">{entry.title}</span>
                          <span className="block text-[11px] font-normal opacity-80">
                            {lessonTypeLabel(entry.type)} · {entry.duration}
                          </span>
                        </span>
                        {entry.completed ? (
                          <CheckCircle2Icon className="mt-0.5 size-3.5 shrink-0 text-primary" />
                        ) : (
                          <CircleIcon className="mt-0.5 size-3.5 shrink-0 opacity-40" />
                        )}
                      </Link>
                    )
                  })
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
