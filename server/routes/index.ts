import { type RequestHandler, Router } from 'express'

import type { Services } from '../services'
import { Page } from '../services/auditService'

import ActionPlanController from '../referral/actionPlan/actionPlanController'
import AppointmentController from '../appointment/appointmentController'
import asyncMiddleware from '../middleware/asyncMiddleware'
import CaseListController from '../caseList/caseListController'
import DraftReferralController from '../referral/draftReferralController'
import IcsFeedbackController from '../appointment/icsFeedbackController'
import LandingController from '../landing/landingController'
import ReferralController from '../referral/referralController'
import NotesController from '../referral/notes/notesController'
import WithdrawalController from '../referral/withdrawal/withdrawalController'
import ReportController from '../reports/reportController'

export default function routes({
  auditService,
  personService,
  referralService,
  caseListService,
  appointmentService,
  referenceDataService,
  communityServiceProviderService,
  withdrawalService,
  reportService,
}: Services): Router {
  const router = Router()
  const get = (path: string | string[], handler: RequestHandler) => router.get(path, asyncMiddleware(handler))

  // unused for now but added for future expansion

  const post = (path: string, handler: RequestHandler): Router => router.post(path, asyncMiddleware(handler))

  const referralController = new ReferralController(referralService, personService, communityServiceProviderService)
  const notesController = new NotesController(referralService)
  const getOrPost = (path: string, handler: RequestHandler) =>
    router.route(path).get(asyncMiddleware(handler)).post(asyncMiddleware(handler))
  const draftReferralController = new DraftReferralController(referralService)
  const caseListController = new CaseListController(caseListService)
  const appointmentController = new AppointmentController(referralService, appointmentService, referenceDataService)
  const icsFeedbackController = new IcsFeedbackController(appointmentService)
  const landingController = new LandingController()
  const actionPlanController = new ActionPlanController(referralService)
  const withdrawalController = new WithdrawalController(referralService, withdrawalService)
  const reportController = new ReportController(reportService)

  router.get('/', async (req, res, next) => {
    await auditService.logPageView(Page.INDEX_PAGE, { who: res.locals.user.username, correlationId: req.id })
    next()
  })

  get('/', (req, res) => landingController.showLandingPage(req, res))

  // NOTE: Generic `:id` route is declared after more-specific `/referral/*` routes

  get('/referral-details/:id', (req, res) => referralController.showReferralDetailsPage(req, res))

  get('/referral/new/find-a-person', (req, res, next) => referralController.handleGetFindPersonRequest(req, res, next))

  post('/referral/new/find-a-person', (req, res) => referralController.handlePostFindPersonRequest(req, res))

  post('/referral/new/confirm-person', (req, res) => referralController.communityServiceProviderPage(req, res))

  get('/referral/:id/confirmation', (req, res) => referralController.viewConfirmation(req, res))

  get('/referral/check-referral-information', (req, res) => draftReferralController.checkReferralInformation(req, res))

  post('/referral/:referralId/submit-referral-information', (req, res) =>
    draftReferralController.submitReferralInformation(req, res),
  )

  get('/unassigned-cases', (req, res) => caseListController.showCaseList(req, res))

  get('/cases-in-progress', (req, res) => caseListController.showCaseList(req, res))

  get('/referral/:identifier/assign', (req, res) => referralController.showAssignCaseWorkersPage(req, res))

  post('/referral/:identifier/assign', (req, res) => referralController.submitReferralUserAssignments(req, res))

  get('/referral/referral-assignments/:identifier', (req, res) =>
    referralController.showAssignCaseWorkersPage(req, res),
  )

  get('/referral/:caseRefId/appointment/confirm-ics', (req, res) => appointmentController.checkIcs(req, res))

  get('/referral/:caseRefId/appointment/schedule-ics', (req, res) => appointmentController.showScheduleIcs(req, res))

  post('/referral/:caseRefId/appointment/schedule-ics', (req, res) => appointmentController.scheduleIcs(req, res))

  get('/referral/:caseRefId/create-an-appointment/appointment-details', (req, res) =>
    appointmentController.showCreateAppointmentDetails(req, res),
  )

  post('/referral/:caseRefId/create-an-appointment/appointment-details', (req, res) =>
    appointmentController.createAppointmentDetails(req, res),
  )

  get('/referral-details/:caseRefId/ics-view-or-change', (req, res) => appointmentController.viewOrChangeIcs(req, res))

  get('/referral-details/:caseRefId/changed-ics-details/:icsId', (req, res) =>
    appointmentController.viewIcsDetails(req, res),
  )

  get('/ics-feedback/:caseRefId/did-session-take-place', async (req, res) =>
    appointmentController.didSessionTakePlace(req, res),
  )

  post('/ics-feedback/:caseRefId/did-session-take-place', async (req, res) =>
    appointmentController.recordDidSessionTakePlace(req, res),
  )

  get('/referral/:referralId/ics/:icsId/view-session-details', async (req, res) =>
    appointmentController.viewChangeSessionDetails(req, res),
  )

  post('/referral/:caseRefId/appointment/submit-ics', async (req, res) => appointmentController.submitIcs(req, res))

  get('/progress/:caseReference', (req, res) => referralController.showReferralProgressDetails(req, res))

  get('/referral/:caseReference/appointments', (req, res) => referralController.showReferralAppointments(req, res))

  get('/referral/:caseReference/notes', (req, res) => notesController.showReferralNotes(req, res))

  get('/referral/:caseReference/notes/type', (req, res) => notesController.showNotesType(req, res))

  post('/referral/:caseReference/notes/type', (req, res) => notesController.submitNotesType(req, res))

  get('/referral/:caseReference/notes/pathways', (req, res) => notesController.showPathways(req, res))

  post('/referral/:caseReference/notes/pathways', (req, res) => notesController.submitPathways(req, res))

  get('/referral/:caseReference/notes/case-note-details', (req, res) => notesController.showCaseNoteDetails(req, res))

  post('/referral/:caseReference/notes/case-note-details', (req, res) =>
    notesController.submitCaseNoteDetails(req, res),
  )

  get('/referral/:caseReference/notes/non-contact-session-details', (req, res) =>
    notesController.showNonContactSessionDetails(req, res),
  )

  post('/referral/:caseReference/notes/non-contact-session-details', (req, res) =>
    notesController.submitNonContactSessionDetails(req, res),
  )

  get('/referral/:caseReference/notes/check-your-answers', (req, res) => notesController.showCheckYourAnswers(req, res))

  post('/referral/:caseReference/notes/check-your-answers', (req, res) =>
    notesController.submitCheckYourAnswers(req, res),
  )

  get('/referral/:caseReference/notes/non-contact-session/:sessionId', (req, res) =>
    notesController.showNonContactSession(req, res),
  )

  get('/referral/:caseReference/notes/:caseNoteId', (req, res) => notesController.showCaseNote(req, res))

  get('/referral/:caseReference/appointment/select-type', (req, res) =>
    referralController.showSelectAppointmentType(req, res),
  )

  get('/referral/:caseReference/create-an-appointment/appointment-type', (req, res) =>
    appointmentController.showAppointmentType(req, res),
  )

  post('/referral/:caseReference/create-an-appointment/appointment-type', (req, res) =>
    appointmentController.submitAppointmentType(req, res),
  )

  get('/referral/:caseReference/appointments', (req, res) => referralController.showReferralAppointments(req, res))

  get('/referral/:caseReference/appointment/select-type', (req, res) =>
    referralController.showSelectAppointmentType(req, res),
  )

  get('/referral/:caseReference/create-an-appointment/check-your-answers', (req, res) =>
    appointmentController.showAppointmentCheckYourAnswers(req, res),
  )

  post('/referral/:caseReference/create-an-appointment/check-your-answers', (req, res) =>
    appointmentController.submitAppointment(req, res),
  )

  get('/ics-feedback/:caseId/:appointmentId/attendance/from-appointments', (req, res) =>
    appointmentController.startIcsAppointmentAttendance(req, res, 'appointments'),
  )

  get('/ics-feedback/:caseId/:appointmentId/attendance/from-progress', (req, res) =>
    appointmentController.startIcsAppointmentAttendance(req, res, 'progress'),
  )

  get('/ics-feedback/:caseId/:appointmentId/attendance', async (req, res) =>
    appointmentController.icsAppointmentAttendance(req, res),
  )

  post('/ics-feedback/:caseId/:appointmentId/attendance', async (req, res) =>
    appointmentController.recordIcsAppointmentAttendance(req, res),
  )

  get('/ics-feedback/:caseRefId/did-attend', async (req, res) => appointmentController.getDidAttend(req, res))

  post('/ics-feedback/:caseRefId/did-attend', async (req, res) => appointmentController.recordDidAttend(req, res))

  get('/ics-feedback/:caseRefId/session-feedback', (req, res) => appointmentController.getSessionFeedback(req, res))

  post('/ics-feedback/:caseRefId/session-feedback', (req, res) => appointmentController.submitSessionFeedback(req, res))

  get('/ics-feedback/:caseRefId/issues-or-concerns', (req, res) => appointmentController.getIssuesOrConcerns(req, res))

  post('/ics-feedback/:caseRefId/issues-or-concerns', (req, res) =>
    appointmentController.submitIssuesOrConcerns(req, res),
  )

  get('/ics-feedback/:caseRefId/identified-additional-needs', (req, res) =>
    appointmentController.getIdentifiedAdditionalNeeds(req, res),
  )

  post('/ics-feedback/:caseRefId/identified-additional-needs', (req, res) =>
    appointmentController.submitIdentifiedAdditionalNeeds(req, res),
  )

  get('/ics-feedback/:caseRefId/next-steps', (req, res) => appointmentController.getNextSteps(req, res))

  post('/ics-feedback/:caseRefId/next-steps', (req, res) => appointmentController.submitNextSteps(req, res))

  get('/ics-feedback/:caseRefId/session-details', (req, res) => appointmentController.sessionDetails(req, res))

  post('/ics-feedback/:caseRefId/session-details', (req, res) => appointmentController.recordSessionDetails(req, res))

  get('/ics-feedback/:caseRefId/check-answers', (req, res) => appointmentController.checkIcsFeedback(req, res))

  post('/ics-feedback/:caseRefId/submit', (req, res) => appointmentController.submitFeedback(req, res))

  get('/ics-feedback/:caseRefId/session/:icsFeedbackId/details', (req, res) =>
    icsFeedbackController.viewSessionDetails(req, res),
  )

  get('/ics-feedback/:caseRefId/session/:icsFeedbackId', (req, res) => icsFeedbackController.viewFeedback(req, res))

  get('/ics-feedback/:caseRefId/why-did-the-session-not-happen', (req, res) =>
    appointmentController.whyDidSessionNotHappen(req, res),
  )

  post('/ics-feedback/:caseRefId/why-did-the-session-not-happen', (req, res) =>
    appointmentController.recordWhySessionDidNotHappen(req, res),
  )

  get('/ics-feedback/:caseRefId/how-they-tried-to-contact-the-person', (req, res) =>
    appointmentController.howTheyTriedToContactThePerson(req, res),
  )

  post('/ics-feedback/:caseRefId/how-they-tried-to-contact-the-person', (req, res) =>
    appointmentController.recordHowTheyTriedToContactThePerson(req, res),
  )

  get('/referral/:caseRefId/ics-change-details/reason', (req, res) =>
    appointmentController.changeIcsDetailsReason(req, res),
  )

  post('/referral/:caseRefId/ics-change-details/reason', (req, res) =>
    appointmentController.recordChangeIcsDetailsReason(req, res),
  )

  get('/referral/:caseRefId/ics-change-details/check-answers', (req, res) =>
    appointmentController.changeIcsDetailsCYA(req, res),
  )

  post('/referral/:caseRefId/ics-change-details/submit-ics', (req, res) =>
    appointmentController.submitChangeIcsDetails(req, res),
  )

  get('/referral/:caseRefId/ics-change-details', (req, res) => appointmentController.showRescheduleIcs(req, res))

  post('/referral/:caseRefId/ics-change-details', (req, res) => appointmentController.rescheduleIcs(req, res))

  get('/referral/task-list/confirm-personal-details', (req, res) =>
    referralController.showConfirmPersonalDetails(req, res),
  )

  get('/referral/task-list/additional-support-needs', (req, res) =>
    draftReferralController.showAdditionalSupportNeeds(req, res),
  )

  post('/referral/task-list/additional-support-needs', (req, res) =>
    draftReferralController.additionalSupportNeeds(req, res),
  )

  get('/referral/task-list/needs-an-interpreter', (req, res) =>
    draftReferralController.showNeedsAnInterpreter(req, res),
  )

  post('/referral/task-list/needs-an-interpreter', (req, res) => draftReferralController.needsAnInterpreter(req, res))

  get('/referral/task-list/view-risk-summary', (req, res) => referralController.showRiskSummary(req, res))

  post('/referral/task-list/view-risk-summary', (req, res) => referralController.confirmRiskSummary(req, res))

  get('/referral/task-list/edit-risk-summary', (req, res) => referralController.showEditRiskSummary(req, res))

  post('/referral/task-list/edit-risk-summary', (req, res) => referralController.submitEditRiskSummary(req, res))

  get('/referral/task-list/confirm-an-area-for-referral', (req, res) =>
    referralController.showConfirmAnAreaForReferral(req, res),
  )

  post('/referral/task-list/confirm-an-area-for-referral', (req, res) =>
    referralController.submitConfirmAnAreaForReferral(req, res),
  )

  post('/referral/task-list/confirm-personal-details', (req, res) =>
    referralController.confirmPersonalDetails(req, res),
  )

  get('/referral/task-list', (req, res) => referralController.showTaskList(req, res))

  get('/referral/:id/action-plan', (req, res) => actionPlanController.showActionPlanPage(req, res))

  get('/referral/:id/service-delivery', (req, res) => actionPlanController.showServiceDeliveryPage(req, res))

  get('/referral/:id/action-plan/remove-outcome', (req, res) => actionPlanController.showRemoveOutcomePage(req, res))

  post('/referral/:id/action-plan/remove-outcome', (req, res) => actionPlanController.removeOutcome(req, res))

  post('/referral/:id/action-plan/create', (req, res) => actionPlanController.createActionPlan(req, res))

  get('/referral/:id/action-plan/select-a-need', (req, res) => actionPlanController.showSelectANeedPage(req, res))

  post('/referral/:id/action-plan/select-a-need', (req, res) => actionPlanController.submitSelectedNeed(req, res))

  get('/referral/:id/action-plan/select-an-outcome', (req, res) => actionPlanController.showSelectOutcomePage(req, res))

  post('/referral/:id/action-plan/select-an-outcome', (req, res) => actionPlanController.submitOutcome(req, res))

  get('/referral/:id/action-plan/header/:outcomeId/move/:action', (req, res) => actionPlanController.moveNeed(req, res))

  get('/referral/:id/action-plan/activities', (req, res) => actionPlanController.showViewActivitiesPage(req, res))

  get('/referral/:id/action-plan/activities/add', (req, res) => actionPlanController.showAddActivityPage(req, res))

  post('/referral/:id/action-plan/activities/add', (req, res) => actionPlanController.addActivity(req, res))

  get('/referral/:id/action-plan/activities/remove', (req, res) =>
    actionPlanController.showRemoveActivityPage(req, res),
  )

  post('/referral/:id/action-plan/activities/remove', (req, res) => actionPlanController.removeActivity(req, res))

  post('/referral/:id/action-plan/save-activities', (req, res) => actionPlanController.saveActivities(req, res))

  get('/referral/:id/action-plan/session-delivery-details', (req, res) =>
    actionPlanController.showSessionDeliveryDetailsPage(req, res),
  )

  get('/referral/:id/action-plan/change-session-delivery-details', (req, res) =>
    actionPlanController.showSessionDeliveryDetailsPage(req, res, true),
  )

  post('/referral/:id/action-plan/session-delivery-details', (req, res) =>
    actionPlanController.submitSessionDeliveryDetailsPage(req, res),
  )

  post('/referral/:id/action-plan/change-session-delivery-details', (req, res) =>
    actionPlanController.submitSessionDeliveryDetailsPage(req, res, true),
  )

  get('/referral/:id/action-plan/risks-and-adjustments', (req, res) =>
    actionPlanController.showRisksAndAdjustmentsPage(req, res),
  )

  get('/referral/:id/action-plan/change-risks-and-adjustments', (req, res) =>
    actionPlanController.showRisksAndAdjustmentsPage(req, res, true),
  )

  post('/referral/:id/action-plan/risks-and-adjustments', (req, res) =>
    actionPlanController.submitRisksAndAdjustmentsPage(req, res),
  )

  post('/referral/:id/action-plan/change-risks-and-adjustments', (req, res) =>
    actionPlanController.submitRisksAndAdjustmentsPage(req, res, true),
  )

  get('/referral/:id/action-plan/service-end-date-check', (req, res) =>
    actionPlanController.showServiceEndDateCheckPage(req, res),
  )

  get('/referral/:id/action-plan/change-service-end-date-check', (req, res) =>
    actionPlanController.showServiceEndDateCheckPage(req, res, true),
  )

  post('/referral/:id/action-plan/service-end-date-check', (req, res) =>
    actionPlanController.submitServiceEndDateCheckPage(req, res),
  )

  post('/referral/:id/action-plan/change-service-end-date-check', (req, res) =>
    actionPlanController.submitServiceEndDateCheckPage(req, res, true),
  )

  get('/referral/:id/action-plan/update-service-end-date', (req, res) =>
    actionPlanController.showUpdateServiceEndDatePage(req, res),
  )

  get('/referral/:id/action-plan/change-update-service-end-date', (req, res) =>
    actionPlanController.showUpdateServiceEndDatePage(req, res, true),
  )

  post('/referral/:id/action-plan/update-service-end-date', (req, res) =>
    actionPlanController.submitUpdateServiceEndDatePage(req, res),
  )

  post('/referral/:id/action-plan/change-update-service-end-date', (req, res) =>
    actionPlanController.submitUpdateServiceEndDatePage(req, res, true),
  )

  get('/referral/:id/action-plan/person-involvement', (req, res) =>
    actionPlanController.showUserInvolvementPage(req, res),
  )

  get('/referral/:id/action-plan/change-person-involvement', (req, res) =>
    actionPlanController.showUserInvolvementPage(req, res, true),
  )

  post('/referral/:id/action-plan/person-involvement', (req, res) =>
    actionPlanController.submitUserInvolvementPage(req, res),
  )

  post('/referral/:id/action-plan/change-person-involvement', (req, res) =>
    actionPlanController.submitUserInvolvementPage(req, res),
  )

  get('/referral/:id/action-plan/service-delivery-check-your-answers', (req, res) =>
    actionPlanController.showServiceDeliveryCheckYourAnswersPage(req, res),
  )

  post('/referral/:id/action-plan/service-delivery-check-your-answers', (req, res) =>
    actionPlanController.submitServiceDeliveryCheckYourAnswersPage(req, res),
  )

  get('/referral/:caseIdentifier/withdraw', (req, res) => withdrawalController.showReason(req, res))

  post('/referral/:caseIdentifier/withdraw', (req, res) => withdrawalController.submitReason(req, res))

  get('/referral/:caseIdentifier/withdraw/confirm', (req, res) => withdrawalController.showConfirmation(req, res))

  post('/referral/:caseIdentifier/withdraw/confirm', (req, res) => withdrawalController.submitConfirmation(req, res))

  get('/referral/:caseIdentifier/withdraw/service-error', (req, res) => withdrawalController.showServiceError(req, res))

  get('/referral/task-list/select-person-needs', (req, res) => referralController.showPersonNeeds(req, res))

  post('/referral/task-list/select-person-needs', (req, res) => referralController.recordPersonNeeds(req, res))

  get('/referral/task-list/service-end-date', (req, res) => draftReferralController.showServiceEndDatePage(req, res))

  post('/referral/task-list/service-end-date', (req, res) => draftReferralController.updateServiceEndDatePage(req, res))

  get('/referral/task-list/service-days', (req, res) => draftReferralController.showServiceDaysPage(req, res))

  post('/referral/task-list/service-days', (req, res) => draftReferralController.updateServiceDaysPage(req, res))

  get('/referral/task-list/select-sentence', (req, res) => draftReferralController.showSelectSentence(req, res))

  post('/referral/task-list/select-sentence', (req, res) => draftReferralController.selectSentence(req, res))

  get('/referral/task-list/offence-sentence', (req, res) => draftReferralController.showOffenceSentencePage(req, res))

  post('/referral/task-list/offence-sentence', (req, res) =>
    draftReferralController.updateOffenceSentencePage(req, res),
  )

  get('/referral/task-list/additional-information-for-the-delivery-partner', (req, res) =>
    draftReferralController.showAdditionalInformationForDeliveryPartner(req, res),
  )

  post('/referral/task-list/additional-information-for-the-delivery-partner', (req, res) =>
    draftReferralController.additionalInformationForDeliveryPartner(req, res),
  )

  getOrPost('/referral/task-list/select-an-area-for-referral', (req, res) =>
    referralController.showSelectArea(req, res),
  )

  getOrPost('/referral/task-list/check-probation-practitioner-details', (req, res) =>
    referralController.showCheckPPDetails(req, res),
  )

  getOrPost('/referral/new/add-contact-details', (req, res) => referralController.showAddContactDetails(req, res))

  getOrPost('/referral/new/confirm-contact-details', (req, res) =>
    referralController.confirmAddContactDetails(req, res),
  )

  get('/referral/:caseReference/reports', (req, res) => reportController.showLanding(req, res))
  get('/referral/:caseReference/report/add/justice-capital-survey', (req, res) =>
    reportController.startJCSReport(req, res),
  )

  get('/referral/:id', (req, res, next) => referralController.showReferralPage(req, res, next))

  return router
}
