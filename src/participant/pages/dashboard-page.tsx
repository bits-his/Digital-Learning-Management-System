import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/shared/auth/auth-context"
import { participantCourseStatus } from "@/shared/data/mock-learning"
import { useDemoData } from "@/shared/data/demo-data-context"
import { JourneyRail } from "@/shared/components/journey-rail"
import { NextMove, SectionLabel } from "@/shared/components/next-move"
import { PageIntro } from "@/shared/components/page-intro"
import {
  HonestProgress,
  StatusLabel,
  WorkList,
  WorkRow,
} from "@/shared/components/work-row"
import { useParticipantAccess } from "@/shared/learning/use-participant-access"

export function ParticipantDashboardPage() {
  const { user } = useAuth()
  const { courses, publishedSlots, cohort, onboarded } = useParticipantAccess()
  const {
    ready,
    getParticipantSubmissions,
    getParticipantPerformance,
    getAllocationsForParticipant,
    getSessionsForParticipant,
  } = useDemoData()
  const participantId = user?.id ?? "participant-1"
  const submissions = getParticipantSubmissions(participantId)
  const performance = getParticipantPerformance(participantId)
  const nextAssignment =
    submissions.find((item) => item.status === "In progress") ??
    submissions.find((item) => item.status === "Not started")
  const mentor = getAllocationsForParticipant(participantId)[0]
  const nextSession = getSessionsForParticipant(participantId).find(
    (item) => item.status === "Scheduled"
  )
  const courseInProgress =
    courses.find((course) => course.progress > 0 && course.progress < 100) ??
    courses[0]
  const nextSlot = publishedSlots[0]

  if (!ready) {
    return (
      <p className="text-sm text-muted-foreground">Loading your dashboard…</p>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <PageIntro
        eyebrow={`Hello, ${user?.name.split(" ")[0]}`}
        title="Today is about one clear next step"
        description={
          cohort
            ? `${cohort.name} · what should I do now, what’s due, and how am I tracking?`
            : "Ignore the noise. This hub answers: what should I do now, what’s due, and how am I tracking?"
        }
      />

      <JourneyRail
        steps={[
          {
            id: "learn",
            label: "Learn",
            state: onboarded && courses.length > 0 ? "done" : "current",
          },
          {
            id: "assess",
            label: "Assess",
            state: nextAssignment ? "current" : "done",
          },
          {
            id: "mentor",
            label: "Mentor",
            state: nextSession ? "current" : mentor ? "upcoming" : "upcoming",
          },
          {
            id: "ready",
            label: "Ready",
            state:
              (performance?.overallScore ?? 0) >= 80 ? "done" : "upcoming",
          },
        ]}
      />

      {!onboarded ? (
        <NextMove
          title="Finish onboarding to unlock learning"
          detail="Confirm your account, join your cohort, then open courses and the timetable."
          cta="Continue onboarding"
          to="/participant/onboarding"
          tone="attention"
        />
      ) : nextAssignment ? (
        <NextMove
          title="Finish your open assignment"
          detail="Evidence beats intention. Submit what’s in progress so facilitators can grade you."
          cta="Open courses"
          to="/participant/courses"
          tone="attention"
        />
      ) : nextSession ? (
        <NextMove
          title={`Prepare for: ${nextSession.focus}`}
          detail={`${nextSession.date} · ${nextSession.time} with ${nextSession.mentorName}`}
          cta="View mentorship"
          to="/participant/mentorship"
        />
      ) : nextSlot ? (
        <NextMove
          title={`Next session: ${nextSlot.title}`}
          detail={`${nextSlot.day} · ${nextSlot.time} · ${nextSlot.location}`}
          cta="Open timetable"
          to="/participant/timetable"
        />
      ) : (
        <NextMove
          title="Take a quick quiz while you’re warm"
          detail="Short checks lock learning into your performance record."
          cta="Open courses"
          to="/participant/courses"
        />
      )}

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-3">
          <SectionLabel>Learning in motion</SectionLabel>
          {courses.length === 0 ? (
            <p className="rounded-xl border border-dashed px-4 py-8 text-sm text-muted-foreground">
              No published courses for your cohort yet.
            </p>
          ) : (
            <WorkList>
              {courses.slice(0, 3).map((course) => {
                const status = participantCourseStatus(course.progress)
                return (
                  <WorkRow
                    key={course.id}
                    title={course.title}
                    meta={`${course.progress}% of modules`}
                    status={
                      <StatusLabel
                        tone={status === "Completed" ? "success" : "primary"}
                      >
                        {status}
                      </StatusLabel>
                    }
                  >
                    <HonestProgress
                      label="Module progress"
                      percent={course.progress}
                    />
                  </WorkRow>
                )
              })}
            </WorkList>
          )}
          <Button asChild variant="outline" size="sm" className="w-fit">
            <Link to="/participant/courses">All courses</Link>
          </Button>
        </div>

        <div className="space-y-4 rounded-xl border border-foreground/10 bg-card/70 p-5 backdrop-blur-sm">
          <SectionLabel>At a glance</SectionLabel>
          <HonestProgress
            label="Overall performance"
            percent={performance?.overallScore ?? 0}
          />
          <div className="space-y-2 text-sm">
            <p className="text-muted-foreground">
              Mentor:{" "}
              <span className="font-medium text-foreground">
                {mentor?.mentorName ?? "Not allocated yet"}
              </span>
            </p>
            <p className="text-muted-foreground">
              Focus course:{" "}
              <span className="font-medium text-foreground">
                {courseInProgress?.title ?? "None in progress"}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm">
              <Link to="/participant/performance">Performance</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/participant/mentorship">Mentorship</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
