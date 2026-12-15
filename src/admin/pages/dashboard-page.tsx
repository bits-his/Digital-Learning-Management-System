import { Link } from "react-router-dom"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/shared/auth/auth-context"
import { useDemoData } from "@/shared/data/demo-data-context"
import { NextMove, SectionLabel } from "@/shared/components/next-move"
import { PageIntro } from "@/shared/components/page-intro"
import {
  StatusLabel,
  WorkList,
  WorkRow,
} from "@/shared/components/work-row"

export function AdminDashboardPage() {
  const { user } = useAuth()
  const {
    ready,
    adminApplications,
    adminSessions,
    adminStats,
    getPendingGrading,
  } = useDemoData()
  const pendingGrades = getPendingGrading()

  if (!ready) {
    return (
      <p className="text-sm text-muted-foreground">Loading programme data…</p>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <PageIntro
        eyebrow={`Welcome, ${user?.name.split(" ")[0]}`}
        title="Run the programme by what’s urgent"
        description="Applications, grading, and live sessions — ordered for action, not decoration."
      />

      {pendingGrades[0] ? (
        <NextMove
          label="Facilitator attention"
          title={`${pendingGrades.length} submission${pendingGrades.length === 1 ? "" : "s"} waiting to be graded`}
          detail="Learners can’t see feedback until you score them."
          cta="Open grading inbox"
          to="/admin/grading"
          tone="attention"
        />
      ) : (
        <NextMove
          title="Grading inbox is clear"
          detail="Scan applications or check mentor allocations next."
          cta="Review applications"
          to="/admin/applications"
        />
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {adminStats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-foreground/10 bg-card/70 p-4 backdrop-blur-sm"
          >
            <p className="text-xs tracking-[0.14em] text-muted-foreground uppercase">
              {stat.label}
            </p>
            <p className="mt-2 font-heading text-3xl font-semibold">
              {stat.value}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{stat.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <SectionLabel>Applications needing review</SectionLabel>
            <Button asChild size="sm" variant="outline">
              <Link to="/admin/applications">All</Link>
            </Button>
          </div>
          <WorkList>
            {adminApplications.slice(0, 3).map((app) => (
              <WorkRow
                key={app.id}
                title={app.business}
                meta={`${app.id} · ${app.country} · ${app.sector}`}
                status={<StatusLabel tone="primary">{app.status}</StatusLabel>}
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toast.message(`Opened ${app.id}`)}
                  >
                    Review
                  </Button>
                }
              />
            ))}
          </WorkList>
        </div>

        <div className="space-y-3">
          <SectionLabel>Upcoming live sessions</SectionLabel>
          <WorkList>
            {adminSessions.map((session) => (
              <WorkRow
                key={session.title}
                title={session.title}
                meta={`${session.date} · ${session.time} · ${session.platform}`}
                action={
                  <Button
                    size="sm"
                    onClick={() =>
                      toast.success(`Join link copied for ${session.title}`)
                    }
                  >
                    Copy link
                  </Button>
                }
              >
                <p className="text-sm text-muted-foreground">
                  {session.attendees} registered
                </p>
              </WorkRow>
            ))}
          </WorkList>
        </div>
      </div>
    </div>
  )
}
