import { ParticipantCourseDetailPage } from "@/participant/pages/course-detail-page"
import { ParticipantLessonPage } from "@/participant/pages/lesson-page"

export function AdminCoursePreviewPage() {
  return <ParticipantCourseDetailPage preview />
}

export function AdminLessonPreviewPage() {
  return <ParticipantLessonPage preview />
}
