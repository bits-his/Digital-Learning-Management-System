import * as React from "react"

import * as lms from "@/shared/api/lms-client"
import { isStaffBootstrap } from "@/shared/api/lms-client"
import { useAuth } from "@/shared/auth/auth-context"
import type {
  Cohort,
  EnrolmentCandidate,
  Facilitator,
  TimetableSlot,
} from "@/shared/data/mock-enrolment"

type EnrolmentContextValue = {
  candidates: EnrolmentCandidate[]
  cohorts: Cohort[]
  timetable: TimetableSlot[]
  facilitators: Facilitator[]
  loading: boolean
  error: string | null
  ready: boolean
  allocate: (
    candidateIds: string[],
    cohortId: string
  ) => Promise<{ ok: boolean; message: string }>
  unallocate: (candidateIds: string[]) => Promise<void>
  invite: (candidateIds: string[]) => Promise<void>
  activate: (candidateIds: string[]) => Promise<void>
  resendInvite: (candidateId: string) => Promise<void>
  markOnboarding: (
    candidateId: string,
    status: EnrolmentCandidate["onboarding"]
  ) => Promise<void>
  createCohort: (input: {
    name: string
    capacity: number
    startDate: string
    endDate: string
    description: string
  }) => Promise<Cohort>
  updateCohort: (cohortId: string, patch: Partial<Cohort>) => Promise<void>
  addFacilitator: (
    cohortId: string,
    facilitator: Facilitator
  ) => Promise<{ ok: boolean; message: string }>
  removeFacilitator: (
    cohortId: string,
    facilitatorId: string
  ) => Promise<void>
  publishTimetable: (cohortId: string) => Promise<void>
  addTimetableSlot: (
    slot: Omit<TimetableSlot, "id">
  ) => Promise<TimetableSlot>
  removeTimetableSlot: (slotId: string) => Promise<void>
  cohortMembers: (cohortId: string) => EnrolmentCandidate[]
  cohortOccupancy: (cohortId: string) => {
    enrolled: number
    capacity: number
    remaining: number
  }
  stats: {
    selected: number
    activated: number
    allocated: number
    onboarded: number
    awaitingAllocation: number
    awaitingInvite: number
  }
}

const EnrolmentContext = React.createContext<EnrolmentContextValue | null>(null)

function mergeCandidate(
  list: EnrolmentCandidate[],
  updated: EnrolmentCandidate
): EnrolmentCandidate[] {
  return list.map((item) => (item.id === updated.id ? updated : item))
}

function replaceCohort(list: Cohort[], cohort: Cohort): Cohort[] {
  const exists = list.some((item) => item.id === cohort.id)
  if (!exists) return [cohort, ...list]
  return list.map((item) => (item.id === cohort.id ? cohort : item))
}

const LMS_ROLES = new Set(["admin", "mentor", "participant"])

export function EnrolmentProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [candidates, setCandidates] = React.useState<EnrolmentCandidate[]>([])
  const [cohorts, setCohorts] = React.useState<Cohort[]>([])
  const [timetable, setTimetable] = React.useState<TimetableSlot[]>([])
  const [facilitators, setFacilitators] = React.useState<Facilitator[]>([])
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [ready, setReady] = React.useState(false)

  React.useEffect(() => {
    if (!user || !LMS_ROLES.has(user.role)) {
      setCandidates([])
      setCohorts([])
      setTimetable([])
      setFacilitators([])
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
        if (isStaffBootstrap(data)) {
          setCandidates(data.candidates)
          setCohorts(data.cohorts)
          setTimetable(data.timetable)
          setFacilitators(data.facilitators ?? [])
        } else {
          setCandidates(data.enrolment ? [data.enrolment] : [])
          setCohorts(data.cohorts ?? [])
          setTimetable(data.timetable ?? [])
          setFacilitators([])
        }
        setReady(true)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : "Failed to load enrolment.")
        setCandidates([])
        setCohorts([])
        setTimetable([])
        setFacilitators([])
        setReady(false)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [user?.id, user?.role])

  const cohortMembers = React.useCallback(
    (cohortId: string) =>
      candidates.filter((candidate) => candidate.cohortId === cohortId),
    [candidates]
  )

  const cohortOccupancy = React.useCallback(
    (cohortId: string) => {
      const cohort = cohorts.find((item) => item.id === cohortId)
      const enrolled = candidates.filter(
        (candidate) => candidate.cohortId === cohortId
      ).length
      const capacity = cohort?.capacity ?? 0
      return {
        enrolled,
        capacity,
        remaining: Math.max(capacity - enrolled, 0),
      }
    },
    [candidates, cohorts]
  )

  const allocate = React.useCallback(
    async (candidateIds: string[], cohortId: string) => {
      const cohort = cohorts.find((item) => item.id === cohortId)
      if (!cohort) {
        return { ok: false, message: "Cohort not found." }
      }

      const { remaining } = cohortOccupancy(cohortId)
      const currentlyInOther = candidates.filter(
        (candidate) =>
          candidateIds.includes(candidate.id) &&
          candidate.cohortId !== cohortId
      ).length

      if (currentlyInOther > remaining) {
        return {
          ok: false,
          message: `${cohort.name} only has ${remaining} seat${remaining === 1 ? "" : "s"} remaining.`,
        }
      }

      try {
        const { candidates: next } = await lms.allocate(candidateIds, cohortId)
        setCandidates(next)
        return {
          ok: true,
          message: `Allocated ${candidateIds.length} participant${candidateIds.length === 1 ? "" : "s"} to ${cohort.name}.`,
        }
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : "Allocation failed.",
        }
      }
    },
    [candidates, cohortOccupancy, cohorts]
  )

  const unallocate = React.useCallback(async (candidateIds: string[]) => {
    const { candidates: next } = await lms.unallocate(candidateIds)
    setCandidates(next)
  }, [])

  const invite = React.useCallback(async (candidateIds: string[]) => {
    const { candidates: next } = await lms.invite(candidateIds)
    setCandidates(next)
  }, [])

  const activate = React.useCallback(async (candidateIds: string[]) => {
    const { candidates: next } = await lms.activate(candidateIds)
    setCandidates(next)
  }, [])

  const resendInvite = React.useCallback(async (candidateId: string) => {
    const { candidate } = await lms.resendInvite(candidateId)
    setCandidates((prev) => mergeCandidate(prev, candidate))
  }, [])

  const markOnboarding = React.useCallback(
    async (candidateId: string, status: EnrolmentCandidate["onboarding"]) => {
      const { candidate } = await lms.patchOnboarding(candidateId, status)
      setCandidates((prev) => mergeCandidate(prev, candidate))
    },
    []
  )

  const createCohort = React.useCallback(
    async (input: {
      name: string
      capacity: number
      startDate: string
      endDate: string
      description: string
    }) => {
      const { cohort } = await lms.createCohort({
        id: `cohort-${crypto.randomUUID().slice(0, 8)}`,
        name: input.name,
        capacity: input.capacity,
        startDate: input.startDate,
        endDate: input.endDate,
        description: input.description,
        status: "Planning",
        programme: "2027 Bootcamp",
        progress: 0,
        timetablePublished: false,
      })
      setCohorts((prev) => [cohort, ...prev])
      return cohort
    },
    []
  )

  const updateCohort = React.useCallback(
    async (cohortId: string, patch: Partial<Cohort>) => {
      const { cohort } = await lms.updateCohort(cohortId, patch)
      setCohorts((prev) => replaceCohort(prev, cohort))
    },
    []
  )

  const addFacilitator = React.useCallback(
    async (cohortId: string, facilitator: Facilitator) => {
      const cohort = cohorts.find((item) => item.id === cohortId)
      if (!cohort) {
        return { ok: false, message: "Cohort not found." }
      }
      if (cohort.facilitators.some((item) => item.id === facilitator.id)) {
        return {
          ok: false,
          message: `${facilitator.name} is already on this cohort.`,
        }
      }
      try {
        const { cohort: updated } = await lms.addCohortFacilitator(
          cohortId,
          facilitator.id
        )
        setCohorts((prev) => replaceCohort(prev, updated))
        return {
          ok: true,
          message: `${facilitator.name} added to ${cohort.name}.`,
        }
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : "Could not add facilitator.",
        }
      }
    },
    [cohorts]
  )

  const removeFacilitator = React.useCallback(
    async (cohortId: string, facilitatorId: string) => {
      const { cohort } = await lms.removeCohortFacilitator(
        cohortId,
        facilitatorId
      )
      setCohorts((prev) => replaceCohort(prev, cohort))
    },
    []
  )

  const publishTimetable = React.useCallback(async (cohortId: string) => {
    const { cohort } = await lms.publishTimetable(cohortId)
    setCohorts((prev) => replaceCohort(prev, cohort))
  }, [])

  const addTimetableSlot = React.useCallback(
    async (slot: Omit<TimetableSlot, "id">) => {
      const { slot: created } = await lms.createTimetableSlot(slot)
      setTimetable((prev) => [...prev, created])
      setCohorts((prev) =>
        prev.map((cohort) =>
          cohort.id === slot.cohortId
            ? { ...cohort, timetablePublished: false }
            : cohort
        )
      )
      return created
    },
    []
  )

  const removeTimetableSlot = React.useCallback(async (slotId: string) => {
    const target = timetable.find((slot) => slot.id === slotId)
    await lms.deleteTimetableSlot(slotId)
    setTimetable((prev) => prev.filter((slot) => slot.id !== slotId))
    if (target) {
      setCohorts((prev) =>
        prev.map((cohort) =>
          cohort.id === target.cohortId
            ? { ...cohort, timetablePublished: false }
            : cohort
        )
      )
    }
  }, [timetable])

  const stats = React.useMemo(() => {
    const selected = candidates.length
    const activated = candidates.filter(
      (candidate) => candidate.accountStatus === "Activated"
    ).length
    const allocated = candidates.filter(
      (candidate) => candidate.cohortId
    ).length
    const onboarded = candidates.filter(
      (candidate) => candidate.onboarding === "Complete"
    ).length
    const awaitingAllocation = candidates.filter(
      (candidate) => !candidate.cohortId
    ).length
    const awaitingInvite = candidates.filter(
      (candidate) =>
        candidate.cohortId && candidate.accountStatus === "Pending activation"
    ).length

    return {
      selected,
      activated,
      allocated,
      onboarded,
      awaitingAllocation,
      awaitingInvite,
    }
  }, [candidates])

  const value = React.useMemo(
    () => ({
      candidates,
      cohorts,
      timetable,
      facilitators,
      loading,
      error,
      ready,
      allocate,
      unallocate,
      invite,
      activate,
      resendInvite,
      markOnboarding,
      createCohort,
      updateCohort,
      addFacilitator,
      removeFacilitator,
      publishTimetable,
      addTimetableSlot,
      removeTimetableSlot,
      cohortMembers,
      cohortOccupancy,
      stats,
    }),
    [
      activate,
      addFacilitator,
      addTimetableSlot,
      allocate,
      candidates,
      cohortMembers,
      cohortOccupancy,
      cohorts,
      createCohort,
      error,
      facilitators,
      invite,
      loading,
      markOnboarding,
      publishTimetable,
      ready,
      removeFacilitator,
      removeTimetableSlot,
      resendInvite,
      stats,
      timetable,
      unallocate,
      updateCohort,
    ]
  )

  return (
    <EnrolmentContext.Provider value={value}>
      {children}
    </EnrolmentContext.Provider>
  )
}

export function useEnrolment() {
  const context = React.useContext(EnrolmentContext)
  if (!context) {
    throw new Error("useEnrolment must be used within EnrolmentProvider")
  }
  return context
}