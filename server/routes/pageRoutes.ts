/** Values passed to path builders are raw segments, not already URL-encoded. */
type PathValue = string | number
type QueryScalar = string | number | boolean
export type PageRouteQuery = Readonly<Record<string, QueryScalar | readonly QueryScalar[] | null | undefined>>

type SegmentParameter<Segment extends string> = Segment extends `:${infer Name}` ? Name : never
type PathParameters<Path extends string> = Path extends `${infer Head}/${infer Tail}`
  ? SegmentParameter<Head> | PathParameters<Tail>
  : SegmentParameter<Path>
type RouteArguments<Path extends string> = [PathParameters<Path>] extends [never]
  ? [query?: PageRouteQuery]
  : [params: Readonly<Record<PathParameters<Path>, PathValue>>, query?: PageRouteQuery]

type PageRoute<Path extends string> = Readonly<{
  pattern: Path
  url: (...args: RouteArguments<Path>) => string
}>

function route<Path extends string>(pattern: Path): PageRoute<Path> {
  const parameterNames = Array.from(pattern.matchAll(/:([^/]+)/g), match => match[1])
  const url = (...args: unknown[]): string => {
    const params = parameterNames.length ? (args[0] as Record<string, PathValue> | undefined) : undefined
    const query = args[parameterNames.length ? 1 : 0] as PageRouteQuery | undefined
    const path = pattern.replace(/:([^/]+)/g, (_, name: string) => {
      const value = params?.[name]
      if (value === undefined || value === null || value === '') {
        throw new TypeError(`Missing path parameter "${name}" for "${pattern}"`)
      }
      return encodeURIComponent(String(value))
    })

    const search = new URLSearchParams()
    Object.entries(query ?? {}).forEach(([name, value]) => {
      if (value === undefined || value === null) return
      const values = Array.isArray(value) ? value : [value]
      values.forEach(item => {
        if (item !== undefined && item !== null) search.append(name, String(item))
      })
    })
    const serialized = search.toString()
    return serialized ? `${path}?${serialized}` : path
  }
  return Object.freeze({ pattern, url }) as PageRoute<Path>
}

/** Shared immutable route definitions; no request-specific state is retained. */
const pageRoutes = Object.freeze({
  landing: Object.freeze({
    index: route('/'),
  }),
  auth: Object.freeze({
    error: route('/autherror'),
    signIn: route('/sign-in'),
    callback: route('/sign-in/callback'),
    signOut: route('/sign-out'),
    accountDetails: route('/account-details'),
  }),
  cases: Object.freeze({
    unassigned: route('/unassigned-cases'),
    inProgress: route('/cases-in-progress'),
  }),
  referral: Object.freeze({
    details: route('/referral-details/:id'),
    confirmation: route('/referral/:id/confirmation'),
    assign: route('/referral/:identifier/assign'),
    assignments: route('/referral/referral-assignments/:identifier'),
    progress: route('/progress/:caseReference'),
    appointments: route('/referral/:caseReference/appointments'),
    show: route('/referral/:id'),
  }),
  draftReferral: Object.freeze({
    findPerson: route('/referral/new/find-a-person'),
    confirmPerson: route('/referral/new/confirm-person'),
    checkReferralInformation: route('/referral/check-referral-information'),
    submitReferralInformation: route('/referral/:referralId/submit-referral-information'),
    taskList: route('/referral/task-list'),
    confirmPersonalDetails: route('/referral/task-list/confirm-personal-details'),
    additionalSupportNeeds: route('/referral/task-list/additional-support-needs'),
    needsInterpreter: route('/referral/task-list/needs-an-interpreter'),
    riskSummary: route('/referral/task-list/view-risk-summary'),
    editRiskSummary: route('/referral/task-list/edit-risk-summary'),
    confirmArea: route('/referral/task-list/confirm-an-area-for-referral'),
    selectPersonNeeds: route('/referral/task-list/select-person-needs'),
    serviceEndDate: route('/referral/task-list/service-end-date'),
    serviceDays: route('/referral/task-list/service-days'),
    selectSentence: route('/referral/task-list/select-sentence'),
    offenceSentence: route('/referral/task-list/offence-sentence'),
    additionalInformation: route('/referral/task-list/additional-information-for-the-delivery-partner'),
    selectArea: route('/referral/task-list/select-an-area-for-referral'),
    checkProbationPractitionerDetails: route('/referral/task-list/check-probation-practitioner-details'),
    addContactDetails: route('/referral/new/add-contact-details'),
    confirmContactDetails: route('/referral/new/confirm-contact-details'),
  }),
  appointment: Object.freeze({
    confirmIcs: route('/referral/:caseRefId/appointment/confirm-ics'),
    scheduleIcs: route('/referral/:caseRefId/appointment/schedule-ics'),
    appointmentDetails: route('/referral/:caseRefId/create-an-appointment/appointment-details'),
    viewOrChangeIcs: route('/referral-details/:caseRefId/ics-view-or-change'),
    changedIcsDetails: route('/referral-details/:caseRefId/changed-ics-details/:icsId'),
    viewSessionDetails: route('/referral/:referralId/ics/:icsId/view-session-details'),
    submitIcs: route('/referral/:caseRefId/appointment/submit-ics'),
    selectType: route('/referral/:caseReference/appointment/select-type'),
    appointmentType: route('/referral/:caseReference/create-an-appointment/appointment-type'),
    checkAnswers: route('/referral/:caseReference/create-an-appointment/check-your-answers'),
    changeIcsReason: route('/referral/:caseRefId/ics-change-details/reason'),
    changeIcsCheckAnswers: route('/referral/:caseRefId/ics-change-details/check-answers'),
    submitChangeIcs: route('/referral/:caseRefId/ics-change-details/submit-ics'),
    changeIcs: route('/referral/:caseRefId/ics-change-details'),
  }),
  icsFeedback: Object.freeze({
    didSessionTakePlace: route('/ics-feedback/:caseRefId/did-session-take-place'),
    howSessionTookPlace: route('/ics-feedback/:caseRefId/how-session-took-place'),
    attendance: route('/ics-feedback/:caseId/:appointmentId/attendance'),
    didAttend: route('/ics-feedback/:caseRefId/did-attend'),
    sessionFeedback: route('/ics-feedback/:caseRefId/session-feedback'),
    issuesOrConcerns: route('/ics-feedback/:caseRefId/issues-or-concerns'),
    identifiedAdditionalNeeds: route('/ics-feedback/:caseRefId/identified-additional-needs'),
    nextSteps: route('/ics-feedback/:caseRefId/next-steps'),
    sessionDetails: route('/ics-feedback/:caseRefId/session-details'),
    checkAnswers: route('/ics-feedback/:caseRefId/check-answers'),
    submit: route('/ics-feedback/:caseRefId/submit'),
    viewSessionDetails: route('/ics-feedback/:caseRefId/session/:icsId/details'),
    viewFeedback: route('/ics-feedback/:caseRefId/session/:icsFeedbackId'),
    whySessionDidNotHappen: route('/ics-feedback/:caseRefId/why-did-the-session-not-happen'),
    howTriedToContact: route('/ics-feedback/:caseRefId/how-they-tried-to-contact-the-person'),
  }),
  notes: Object.freeze({
    list: route('/referral/:caseReference/notes'),
    type: route('/referral/:caseReference/notes/type'),
    pathways: route('/referral/:caseReference/notes/pathways'),
    caseNoteDetails: route('/referral/:caseReference/notes/case-note-details'),
    nonContactSessionDetails: route('/referral/:caseReference/notes/non-contact-session-details'),
    checkAnswers: route('/referral/:caseReference/notes/check-your-answers'),
    nonContactSession: route('/referral/:caseReference/notes/non-contact-session/:sessionId'),
    caseNote: route('/referral/:caseReference/notes/:caseNoteId'),
  }),
  actionPlan: Object.freeze({
    show: route('/referral/:id/action-plan'),
    serviceDelivery: route('/referral/:id/service-delivery'),
    removeOutcome: route('/referral/:id/action-plan/remove-outcome'),
    create: route('/referral/:id/action-plan/create'),
    selectNeed: route('/referral/:id/action-plan/select-a-need'),
    selectOutcome: route('/referral/:id/action-plan/select-an-outcome'),
    moveNeed: route('/referral/:id/action-plan/header/:outcomeId/move/:action'),
    activities: route('/referral/:id/action-plan/activities'),
    addActivity: route('/referral/:id/action-plan/activities/add'),
    removeActivity: route('/referral/:id/action-plan/activities/remove'),
    saveActivities: route('/referral/:id/action-plan/save-activities'),
    sessionDeliveryDetails: route('/referral/:id/action-plan/session-delivery-details'),
    changeSessionDeliveryDetails: route('/referral/:id/action-plan/change-session-delivery-details'),
    risksAndAdjustments: route('/referral/:id/action-plan/risks-and-adjustments'),
    changeRisksAndAdjustments: route('/referral/:id/action-plan/change-risks-and-adjustments'),
    serviceEndDateCheck: route('/referral/:id/action-plan/service-end-date-check'),
    changeServiceEndDateCheck: route('/referral/:id/action-plan/change-service-end-date-check'),
    updateServiceEndDate: route('/referral/:id/action-plan/update-service-end-date'),
    changeUpdateServiceEndDate: route('/referral/:id/action-plan/change-update-service-end-date'),
    personInvolvement: route('/referral/:id/action-plan/person-involvement'),
    changePersonInvolvement: route('/referral/:id/action-plan/change-person-involvement'),
    serviceDeliveryCheckAnswers: route('/referral/:id/action-plan/service-delivery-check-your-answers'),
  }),
  withdrawal: Object.freeze({
    reason: route('/referral/:caseIdentifier/withdraw'),
    confirmation: route('/referral/:caseIdentifier/withdraw/confirm'),
    serviceError: route('/referral/:caseIdentifier/withdraw/service-error'),
  }),
  reports: Object.freeze({
    landing: route('/referral/:caseReference/reports'),
    checkYourAnswers: route('/referral/:caseReference/report/jcs/check-your-answers'),
    submission: route('/referral/:caseReference/report/jcs/submissions/:submissionId'),
    justiceCapitalSurveyStart: route('/referral/:caseReference/report/add/justice-capital-survey'),
    justiceCapitalSurvey: route('/referral/:caseReference/report/:survey/:group'),
  }),
})

export default pageRoutes
