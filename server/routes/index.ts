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
import pageRoutes from './pageRoutes'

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

  router.get(pageRoutes.landing.index.pattern, async (req, res, next) => {
    await auditService.logPageView(Page.INDEX_PAGE, { who: res.locals.user.username, correlationId: req.id })
    next()
  })

  get(pageRoutes.landing.index.pattern, (req, res) => landingController.showLandingPage(req, res))

  // NOTE: Generic `:id` route is declared after more-specific `/referral/*` routes

  get(pageRoutes.referral.details.pattern, (req, res) => referralController.showReferralDetailsPage(req, res))

  get(pageRoutes.draftReferral.findPerson.pattern, (req, res, next) =>
    referralController.handleGetFindPersonRequest(req, res, next),
  )

  post(pageRoutes.draftReferral.findPerson.pattern, (req, res) =>
    referralController.handlePostFindPersonRequest(req, res),
  )

  post(pageRoutes.draftReferral.confirmPerson.pattern, (req, res) =>
    referralController.communityServiceProviderPage(req, res),
  )

  get(pageRoutes.referral.confirmation.pattern, (req, res) => referralController.viewConfirmation(req, res))

  get(pageRoutes.draftReferral.checkReferralInformation.pattern, (req, res) =>
    draftReferralController.checkReferralInformation(req, res),
  )

  post(pageRoutes.draftReferral.submitReferralInformation.pattern, (req, res) =>
    draftReferralController.submitReferralInformation(req, res),
  )

  get(pageRoutes.cases.unassigned.pattern, (req, res) => caseListController.showCaseList(req, res))

  get(pageRoutes.cases.inProgress.pattern, (req, res) => caseListController.showCaseList(req, res))

  get(pageRoutes.referral.assign.pattern, (req, res) => referralController.showAssignCaseWorkersPage(req, res))

  post(pageRoutes.referral.assign.pattern, (req, res) => referralController.submitReferralUserAssignments(req, res))

  get(pageRoutes.referral.assignments.pattern, (req, res) => referralController.showAssignCaseWorkersPage(req, res))

  get(pageRoutes.appointment.confirmIcs.pattern, (req, res) => appointmentController.checkIcs(req, res))

  get(pageRoutes.appointment.scheduleIcs.pattern, (req, res) => appointmentController.showScheduleIcs(req, res))

  post(pageRoutes.appointment.scheduleIcs.pattern, (req, res) => appointmentController.scheduleIcs(req, res))

  get(pageRoutes.appointment.appointmentDetails.pattern, (req, res) =>
    appointmentController.showCreateAppointmentDetails(req, res),
  )

  post(pageRoutes.appointment.appointmentDetails.pattern, (req, res) =>
    appointmentController.createAppointmentDetails(req, res),
  )

  get(pageRoutes.appointment.viewOrChangeIcs.pattern, (req, res) => appointmentController.viewOrChangeIcs(req, res))

  get(pageRoutes.appointment.changedIcsDetails.pattern, (req, res) => appointmentController.viewIcsDetails(req, res))

  get(pageRoutes.icsFeedback.howSessionTookPlace.pattern, (req, res) =>
    appointmentController.showHowSessionTookPlace(req, res),
  )

  post(pageRoutes.icsFeedback.howSessionTookPlace.pattern, async (req, res) =>
    appointmentController.recordHowSessionTookPlace(req, res),
  )

  get(pageRoutes.icsFeedback.didSessionTakePlace.pattern, async (req, res) =>
    appointmentController.didSessionTakePlace(req, res),
  )

  post(pageRoutes.icsFeedback.didSessionTakePlace.pattern, async (req, res) =>
    appointmentController.recordDidSessionTakePlace(req, res),
  )

  get(pageRoutes.appointment.viewSessionDetails.pattern, async (req, res) =>
    appointmentController.viewChangeSessionDetails(req, res),
  )

  post(pageRoutes.appointment.submitIcs.pattern, async (req, res) => appointmentController.submitIcs(req, res))

  get(pageRoutes.referral.progress.pattern, (req, res) => referralController.showReferralProgressDetails(req, res))

  get(pageRoutes.referral.appointments.pattern, (req, res) => referralController.showReferralAppointments(req, res))

  get(pageRoutes.notes.list.pattern, (req, res) => notesController.showReferralNotes(req, res))

  get(pageRoutes.notes.type.pattern, (req, res) => notesController.showNotesType(req, res))

  post(pageRoutes.notes.type.pattern, (req, res) => notesController.submitNotesType(req, res))

  get(pageRoutes.notes.pathways.pattern, (req, res) => notesController.showPathways(req, res))

  post(pageRoutes.notes.pathways.pattern, (req, res) => notesController.submitPathways(req, res))

  get(pageRoutes.notes.caseNoteDetails.pattern, (req, res) => notesController.showCaseNoteDetails(req, res))

  post(pageRoutes.notes.caseNoteDetails.pattern, (req, res) => notesController.submitCaseNoteDetails(req, res))

  get(pageRoutes.notes.nonContactSessionDetails.pattern, (req, res) =>
    notesController.showNonContactSessionDetails(req, res),
  )

  post(pageRoutes.notes.nonContactSessionDetails.pattern, (req, res) =>
    notesController.submitNonContactSessionDetails(req, res),
  )

  get(pageRoutes.notes.checkAnswers.pattern, (req, res) => notesController.showCheckYourAnswers(req, res))

  post(pageRoutes.notes.checkAnswers.pattern, (req, res) => notesController.submitCheckYourAnswers(req, res))

  get(pageRoutes.notes.nonContactSession.pattern, (req, res) => notesController.showNonContactSession(req, res))

  get(pageRoutes.notes.caseNote.pattern, (req, res) => notesController.showCaseNote(req, res))

  get(pageRoutes.appointment.selectType.pattern, (req, res) => referralController.showSelectAppointmentType(req, res))

  get(pageRoutes.appointment.appointmentType.pattern, (req, res) => appointmentController.showAppointmentType(req, res))

  post(pageRoutes.appointment.appointmentType.pattern, (req, res) =>
    appointmentController.submitAppointmentType(req, res),
  )

  get(pageRoutes.referral.appointments.pattern, (req, res) => referralController.showReferralAppointments(req, res))

  get(pageRoutes.appointment.selectType.pattern, (req, res) => referralController.showSelectAppointmentType(req, res))

  get(pageRoutes.appointment.checkAnswers.pattern, (req, res) =>
    appointmentController.showAppointmentCheckYourAnswers(req, res),
  )

  post(pageRoutes.appointment.checkAnswers.pattern, (req, res) => appointmentController.submitAppointment(req, res))

  get(pageRoutes.icsFeedback.attendance.pattern, async (req, res) =>
    appointmentController.icsAppointmentAttendance(req, res),
  )

  post(pageRoutes.icsFeedback.attendance.pattern, async (req, res) =>
    appointmentController.recordIcsAppointmentAttendance(req, res),
  )

  get(pageRoutes.icsFeedback.didAttend.pattern, async (req, res) => appointmentController.getDidAttend(req, res))

  post(pageRoutes.icsFeedback.didAttend.pattern, async (req, res) => appointmentController.recordDidAttend(req, res))

  get(pageRoutes.icsFeedback.sessionFeedback.pattern, (req, res) => appointmentController.getSessionFeedback(req, res))

  post(pageRoutes.icsFeedback.sessionFeedback.pattern, (req, res) =>
    appointmentController.submitSessionFeedback(req, res),
  )

  get(pageRoutes.icsFeedback.issuesOrConcerns.pattern, (req, res) =>
    appointmentController.getIssuesOrConcerns(req, res),
  )

  post(pageRoutes.icsFeedback.issuesOrConcerns.pattern, (req, res) =>
    appointmentController.submitIssuesOrConcerns(req, res),
  )

  get(pageRoutes.icsFeedback.identifiedAdditionalNeeds.pattern, (req, res) =>
    appointmentController.getIdentifiedAdditionalNeeds(req, res),
  )

  post(pageRoutes.icsFeedback.identifiedAdditionalNeeds.pattern, (req, res) =>
    appointmentController.submitIdentifiedAdditionalNeeds(req, res),
  )

  get(pageRoutes.icsFeedback.nextSteps.pattern, (req, res) => appointmentController.getNextSteps(req, res))

  post(pageRoutes.icsFeedback.nextSteps.pattern, (req, res) => appointmentController.submitNextSteps(req, res))

  get(pageRoutes.icsFeedback.sessionDetails.pattern, (req, res) => appointmentController.sessionDetails(req, res))

  post(pageRoutes.icsFeedback.sessionDetails.pattern, (req, res) =>
    appointmentController.recordSessionDetails(req, res),
  )

  get(pageRoutes.icsFeedback.checkAnswers.pattern, (req, res) => appointmentController.checkIcsFeedback(req, res))

  post(pageRoutes.icsFeedback.submit.pattern, (req, res) => appointmentController.submitFeedback(req, res))

  get(pageRoutes.icsFeedback.viewSessionDetails.pattern, (req, res) =>
    icsFeedbackController.viewSessionDetails(req, res),
  )

  get(pageRoutes.icsFeedback.viewFeedback.pattern, (req, res) => icsFeedbackController.viewFeedback(req, res))

  get(pageRoutes.icsFeedback.whySessionDidNotHappen.pattern, (req, res) =>
    appointmentController.whyDidSessionNotHappen(req, res),
  )

  post(pageRoutes.icsFeedback.whySessionDidNotHappen.pattern, (req, res) =>
    appointmentController.recordWhySessionDidNotHappen(req, res),
  )

  get(pageRoutes.icsFeedback.howTriedToContact.pattern, (req, res) =>
    appointmentController.howTheyTriedToContactThePerson(req, res),
  )

  post(pageRoutes.icsFeedback.howTriedToContact.pattern, (req, res) =>
    appointmentController.recordHowTheyTriedToContactThePerson(req, res),
  )

  get(pageRoutes.appointment.changeIcsReason.pattern, (req, res) =>
    appointmentController.changeIcsDetailsReason(req, res),
  )

  post(pageRoutes.appointment.changeIcsReason.pattern, (req, res) =>
    appointmentController.recordChangeIcsDetailsReason(req, res),
  )

  get(pageRoutes.appointment.changeIcsCheckAnswers.pattern, (req, res) =>
    appointmentController.changeIcsDetailsCYA(req, res),
  )

  post(pageRoutes.appointment.submitChangeIcs.pattern, (req, res) =>
    appointmentController.submitChangeIcsDetails(req, res),
  )

  get(pageRoutes.appointment.changeIcs.pattern, (req, res) => appointmentController.showRescheduleIcs(req, res))

  post(pageRoutes.appointment.changeIcs.pattern, (req, res) => appointmentController.rescheduleIcs(req, res))

  get(pageRoutes.draftReferral.confirmPersonalDetails.pattern, (req, res) =>
    referralController.showConfirmPersonalDetails(req, res),
  )

  get(pageRoutes.draftReferral.additionalSupportNeeds.pattern, (req, res) =>
    draftReferralController.showAdditionalSupportNeeds(req, res),
  )

  post(pageRoutes.draftReferral.additionalSupportNeeds.pattern, (req, res) =>
    draftReferralController.additionalSupportNeeds(req, res),
  )

  get(pageRoutes.draftReferral.needsInterpreter.pattern, (req, res) =>
    draftReferralController.showNeedsAnInterpreter(req, res),
  )

  post(pageRoutes.draftReferral.needsInterpreter.pattern, (req, res) =>
    draftReferralController.needsAnInterpreter(req, res),
  )

  get(pageRoutes.draftReferral.riskSummary.pattern, (req, res) => referralController.showRiskSummary(req, res))

  post(pageRoutes.draftReferral.riskSummary.pattern, (req, res) => referralController.confirmRiskSummary(req, res))

  get(pageRoutes.draftReferral.editRiskSummary.pattern, (req, res) => referralController.showEditRiskSummary(req, res))

  post(pageRoutes.draftReferral.editRiskSummary.pattern, (req, res) =>
    referralController.submitEditRiskSummary(req, res),
  )

  get(pageRoutes.draftReferral.confirmArea.pattern, (req, res) =>
    referralController.showConfirmAnAreaForReferral(req, res),
  )

  post(pageRoutes.draftReferral.confirmArea.pattern, (req, res) =>
    referralController.submitConfirmAnAreaForReferral(req, res),
  )

  post(pageRoutes.draftReferral.confirmPersonalDetails.pattern, (req, res) =>
    referralController.confirmPersonalDetails(req, res),
  )

  get(pageRoutes.draftReferral.taskList.pattern, (req, res) => referralController.showTaskList(req, res))

  get(pageRoutes.actionPlan.show.pattern, (req, res) => actionPlanController.showActionPlanPage(req, res))

  get(pageRoutes.actionPlan.serviceDelivery.pattern, (req, res) =>
    actionPlanController.showServiceDeliveryPage(req, res),
  )

  get(pageRoutes.actionPlan.removeOutcome.pattern, (req, res) => actionPlanController.showRemoveOutcomePage(req, res))

  post(pageRoutes.actionPlan.removeOutcome.pattern, (req, res) => actionPlanController.removeOutcome(req, res))

  post(pageRoutes.actionPlan.create.pattern, (req, res) => actionPlanController.createActionPlan(req, res))

  get(pageRoutes.actionPlan.selectNeed.pattern, (req, res) => actionPlanController.showSelectANeedPage(req, res))

  post(pageRoutes.actionPlan.selectNeed.pattern, (req, res) => actionPlanController.submitSelectedNeed(req, res))

  get(pageRoutes.actionPlan.selectOutcome.pattern, (req, res) => actionPlanController.showSelectOutcomePage(req, res))

  post(pageRoutes.actionPlan.selectOutcome.pattern, (req, res) => actionPlanController.submitOutcome(req, res))

  get(pageRoutes.actionPlan.moveNeed.pattern, (req, res) => actionPlanController.moveNeed(req, res))

  get(pageRoutes.actionPlan.activities.pattern, (req, res) => actionPlanController.showViewActivitiesPage(req, res))

  get(pageRoutes.actionPlan.addActivity.pattern, (req, res) => actionPlanController.showAddActivityPage(req, res))

  post(pageRoutes.actionPlan.addActivity.pattern, (req, res) => actionPlanController.addActivity(req, res))

  get(pageRoutes.actionPlan.removeActivity.pattern, (req, res) => actionPlanController.showRemoveActivityPage(req, res))

  post(pageRoutes.actionPlan.removeActivity.pattern, (req, res) => actionPlanController.removeActivity(req, res))

  post(pageRoutes.actionPlan.saveActivities.pattern, (req, res) => actionPlanController.saveActivities(req, res))

  get(pageRoutes.actionPlan.sessionDeliveryDetails.pattern, (req, res) =>
    actionPlanController.showSessionDeliveryDetailsPage(req, res),
  )

  get(pageRoutes.actionPlan.changeSessionDeliveryDetails.pattern, (req, res) =>
    actionPlanController.showSessionDeliveryDetailsPage(req, res, true),
  )

  post(pageRoutes.actionPlan.sessionDeliveryDetails.pattern, (req, res) =>
    actionPlanController.submitSessionDeliveryDetailsPage(req, res),
  )

  post(pageRoutes.actionPlan.changeSessionDeliveryDetails.pattern, (req, res) =>
    actionPlanController.submitSessionDeliveryDetailsPage(req, res, true),
  )

  get(pageRoutes.actionPlan.risksAndAdjustments.pattern, (req, res) =>
    actionPlanController.showRisksAndAdjustmentsPage(req, res),
  )

  get(pageRoutes.actionPlan.changeRisksAndAdjustments.pattern, (req, res) =>
    actionPlanController.showRisksAndAdjustmentsPage(req, res, true),
  )

  post(pageRoutes.actionPlan.risksAndAdjustments.pattern, (req, res) =>
    actionPlanController.submitRisksAndAdjustmentsPage(req, res),
  )

  post(pageRoutes.actionPlan.changeRisksAndAdjustments.pattern, (req, res) =>
    actionPlanController.submitRisksAndAdjustmentsPage(req, res, true),
  )

  get(pageRoutes.actionPlan.serviceEndDateCheck.pattern, (req, res) =>
    actionPlanController.showServiceEndDateCheckPage(req, res),
  )

  get(pageRoutes.actionPlan.changeServiceEndDateCheck.pattern, (req, res) =>
    actionPlanController.showServiceEndDateCheckPage(req, res, true),
  )

  post(pageRoutes.actionPlan.serviceEndDateCheck.pattern, (req, res) =>
    actionPlanController.submitServiceEndDateCheckPage(req, res),
  )

  post(pageRoutes.actionPlan.changeServiceEndDateCheck.pattern, (req, res) =>
    actionPlanController.submitServiceEndDateCheckPage(req, res, true),
  )

  get(pageRoutes.actionPlan.updateServiceEndDate.pattern, (req, res) =>
    actionPlanController.showUpdateServiceEndDatePage(req, res),
  )

  get(pageRoutes.actionPlan.changeUpdateServiceEndDate.pattern, (req, res) =>
    actionPlanController.showUpdateServiceEndDatePage(req, res, true),
  )

  post(pageRoutes.actionPlan.updateServiceEndDate.pattern, (req, res) =>
    actionPlanController.submitUpdateServiceEndDatePage(req, res),
  )

  post(pageRoutes.actionPlan.changeUpdateServiceEndDate.pattern, (req, res) =>
    actionPlanController.submitUpdateServiceEndDatePage(req, res, true),
  )

  get(pageRoutes.actionPlan.personInvolvement.pattern, (req, res) =>
    actionPlanController.showUserInvolvementPage(req, res),
  )

  get(pageRoutes.actionPlan.changePersonInvolvement.pattern, (req, res) =>
    actionPlanController.showUserInvolvementPage(req, res, true),
  )

  post(pageRoutes.actionPlan.personInvolvement.pattern, (req, res) =>
    actionPlanController.submitUserInvolvementPage(req, res),
  )

  post(pageRoutes.actionPlan.changePersonInvolvement.pattern, (req, res) =>
    actionPlanController.submitUserInvolvementPage(req, res),
  )

  get(pageRoutes.actionPlan.serviceDeliveryCheckAnswers.pattern, (req, res) =>
    actionPlanController.showServiceDeliveryCheckYourAnswersPage(req, res),
  )

  post(pageRoutes.actionPlan.serviceDeliveryCheckAnswers.pattern, (req, res) =>
    actionPlanController.submitServiceDeliveryCheckYourAnswersPage(req, res),
  )

  get(pageRoutes.withdrawal.reason.pattern, (req, res) => withdrawalController.showReason(req, res))

  post(pageRoutes.withdrawal.reason.pattern, (req, res) => withdrawalController.submitReason(req, res))

  get(pageRoutes.withdrawal.confirmation.pattern, (req, res) => withdrawalController.showConfirmation(req, res))

  post(pageRoutes.withdrawal.confirmation.pattern, (req, res) => withdrawalController.submitConfirmation(req, res))

  get(pageRoutes.withdrawal.serviceError.pattern, (req, res) => withdrawalController.showServiceError(req, res))

  get(pageRoutes.draftReferral.selectPersonNeeds.pattern, (req, res) => referralController.showPersonNeeds(req, res))

  post(pageRoutes.draftReferral.selectPersonNeeds.pattern, (req, res) => referralController.recordPersonNeeds(req, res))

  get(pageRoutes.draftReferral.serviceEndDate.pattern, (req, res) =>
    draftReferralController.showServiceEndDatePage(req, res),
  )

  post(pageRoutes.draftReferral.serviceEndDate.pattern, (req, res) =>
    draftReferralController.updateServiceEndDatePage(req, res),
  )

  get(pageRoutes.draftReferral.serviceDays.pattern, (req, res) => draftReferralController.showServiceDaysPage(req, res))

  post(pageRoutes.draftReferral.serviceDays.pattern, (req, res) =>
    draftReferralController.updateServiceDaysPage(req, res),
  )

  get(pageRoutes.draftReferral.selectSentence.pattern, (req, res) =>
    draftReferralController.showSelectSentence(req, res),
  )

  post(pageRoutes.draftReferral.selectSentence.pattern, (req, res) => draftReferralController.selectSentence(req, res))

  get(pageRoutes.draftReferral.offenceSentence.pattern, (req, res) =>
    draftReferralController.showOffenceSentencePage(req, res),
  )

  post(pageRoutes.draftReferral.offenceSentence.pattern, (req, res) =>
    draftReferralController.updateOffenceSentencePage(req, res),
  )

  get(pageRoutes.draftReferral.additionalInformation.pattern, (req, res) =>
    draftReferralController.showAdditionalInformationForDeliveryPartner(req, res),
  )

  post(pageRoutes.draftReferral.additionalInformation.pattern, (req, res) =>
    draftReferralController.additionalInformationForDeliveryPartner(req, res),
  )

  getOrPost(pageRoutes.draftReferral.selectArea.pattern, (req, res) => referralController.showSelectArea(req, res))

  getOrPost(pageRoutes.draftReferral.checkProbationPractitionerDetails.pattern, (req, res) =>
    referralController.showCheckPPDetails(req, res),
  )

  getOrPost(pageRoutes.draftReferral.addContactDetails.pattern, (req, res) =>
    referralController.showAddContactDetails(req, res),
  )

  getOrPost(pageRoutes.draftReferral.confirmContactDetails.pattern, (req, res) =>
    referralController.confirmAddContactDetails(req, res),
  )

  get(pageRoutes.reports.landing.pattern, (req, res) => reportController.showLanding(req, res))
  get(pageRoutes.reports.submission.pattern, (req, res) => reportController.showSubmission(req, res))
  get(pageRoutes.reports.justiceCapitalSurveyStart.pattern, (req, res) => reportController.startJCSReport(req, res))
  get(pageRoutes.reports.checkYourAnswers.pattern, (req, res) => reportController.showCheckYourAnswers(req, res))
  post(pageRoutes.reports.checkYourAnswers.pattern, (req, res) => reportController.submitCheckYourAnswers(req, res))
  get(pageRoutes.reports.justiceCapitalSurvey.pattern, (req, res) => reportController.runSurvey(req, res))
  post(pageRoutes.reports.justiceCapitalSurvey.pattern, (req, res) => reportController.submitSurveyAnswers(req, res))

  get(pageRoutes.referral.show.pattern, (req, res, next) => referralController.showReferralPage(req, res, next))

  return router
}
