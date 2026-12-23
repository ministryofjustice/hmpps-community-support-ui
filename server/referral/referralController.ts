import { Request, Response, NextFunction } from 'express'
import {
  ReferralUserAssignmentsResponse,
  AssignmentFailureDto,
  UpdateProbationPractitionerDetailsRequest,
} from '@community-support-api'
import { globalContent } from '../../assets/content/GlobalContent'
import ReferralService from '../services/referralService'
import PersonService from '../services/personService'
import CommunityServiceProviderService from '../services/communityServiceProviderService'
import ConfirmationPresenter from './confirmation/confirmationPresenter'
import FoundPersonPresenter from './foundPerson/foundPersonPresenter'
import logger from '../../logger'
import ReferralDetailsPresenter from './referralDetails/ReferralDetailsPresenter'
import ReferralProgressPresenter from './progress/referralProgressPresenter'
import ReferralAppointmentsPresenter from './appointments/referralAppointmentsPresenter'
import { ErrorMiddlewareErrors } from '../@types/express'
import ConfirmPersonalDetailsPresenter from './confirmPersonalDetails/ConfirmPersonalDetailsPresenter'
import TaskListPresenter from './taskList/TaskListPresenter'
import RiskSummaryPresenter from './riskSummary/RiskSummaryPresenter'
import buildRiskInformationRequest from './riskSummary/buildRiskInformationRequest'
import EditRiskSummaryPresenter from './editRiskSummary/EditRiskSummaryPresenter'
import buildRiskInformationRequestFromForm from './editRiskSummary/buildRiskInformationRequestFromForm'
import PersonNeedsPresenter, { personNeedsFormData } from './personNeeds/PersonNeedsPresenter'
import buildPersonNeedsRequest, { PersonNeeds } from './personNeeds/buildPersonNeedsRequest'
import { validateRequestBodyAgainstSchema } from '../validation/validationUtils'
import { PersonNeedsSchema } from '../validation/PersonNeedsFormData'
import SelectAreaPresenter from './selectArea/SelectAreaPresenter'
import { SelectAreaSchema } from '../validation/SelectAreaFormData'
import AddContactDetailsPresenter from './addContactDetails/addContactDetailsPresenter'
import ConfirmAnAreaForReferralPresenter from './confirmAnAreaForReferral/ConfirmAnAreaForReferralPresenter'
import CheckPPDetailsPresenter from './checkPPDetails/checkPPDetailsPresenter'
import { CheckPPDetailsSchema } from '../validation/CheckPPDetailsFormData'
import { AddContactDetailsSchemaBuilder } from '../validation/AddContactDetailsFormData'
import ConfirmContactDetailsPresenter from './addContactDetails/confirmContactDetailsPresenter'
import pageRoutes from '../routes/pageRoutes'

export default class ReferralController {
  private static readonly CRN_REGEX = /^[A-Za-z]\d{6}$/

  private static readonly PRISON_NUMBER_REGEX = /^[A-Z]\d{4}[A-Z]{2}$/

  constructor(
    private readonly referralService: ReferralService,
    private readonly personService: PersonService,
    private readonly communityServiceProviderService: CommunityServiceProviderService,
  ) {}

  private static isValidPersonIdentifier(personIdentifier: string): boolean {
    const normalized = personIdentifier.trim().toUpperCase()
    return ReferralController.CRN_REGEX.test(normalized) || ReferralController.PRISON_NUMBER_REGEX.test(normalized)
  }

  async showReferralPage(req: Request, res: Response, _next: NextFunction) {
    const referralId = req.params.id as string
    const { username } = res.locals.user
    const referral = await this.referralService.getReferralById(referralId, username)
    return res.render('referral/referral', { referral })
  }

  async showReferralDetailsPage(req: Request, res: Response) {
    const referralId = req.params.id as string
    const results = req.session.assignmentResults ? { ...req.session.assignmentResults } : null
    delete req.session.assignmentResults
    const sessionNotification = req.session.referralDetailsNotification
    const notification = sessionNotification?.caseReference === referralId ? sessionNotification : undefined
    delete req.session.referralDetailsNotification
    const { username, authSource } = res.locals.user
    return this.referralService
      .getCaseDetailsByCaseIdentifier(referralId, username)
      .then(dto => new ReferralDetailsPresenter(dto, results, authSource, notification))
      .then(presenter => presenter.renderPage(res))
  }

  async handlePostFindPersonRequest(req: Request, res: Response) {
    const personIdentifier = (req.body.personIdentifier as string | undefined) ?? ''
    const { username } = res.locals.user
    const trimmedIdentifier = personIdentifier.trim()

    if (!trimmedIdentifier) {
      req.flash('personIdentifierError', 'Enter a CRN or prison number')
      return res.redirect(pageRoutes.draftReferral.findPerson.url())
    }

    if (!ReferralController.isValidPersonIdentifier(trimmedIdentifier)) {
      req.flash(
        'personIdentifierError',
        'Enter a CRN or prison number in the correct format, like X123456 for a CRN or D0168GH for a prison number',
      )
      return res.redirect(pageRoutes.draftReferral.findPerson.url())
    }

    try {
      const normalizedIdentifier = trimmedIdentifier.toUpperCase()
      const foundPerson = await this.personService.getPersonByIdentifier(normalizedIdentifier, username)
      const presenter = new FoundPersonPresenter(foundPerson)
      req.session.referralCreationDetails = { personDetails: foundPerson }
      req.session.personId = foundPerson.personIdentifier
      return presenter.renderPage(res)
    } catch (error) {
      if (error.responseStatus === 404) {
        req.flash('personIdentifierError', `No person with that CRN or prison number found`)
      } else {
        logger.error('Error finding person by identifier:', error)
        req.flash('personIdentifierError', 'An unexpected error occurred. Please try again.')
      }
      return res.redirect(pageRoutes.draftReferral.findPerson.url())
    }
  }

  async handleGetFindPersonRequest(req: Request, res: Response, _next: NextFunction) {
    return res.render('referral/findPerson', {
      content: {
        backLink: { href: pageRoutes.landing.index.url() },
      },
    })
  }

  async viewConfirmation(req: Request, res: Response): Promise<void> {
    const referralId = req.params.id as string
    const { username } = res.locals.user
    const referral = await this.referralService.getReferralById(referralId, username)

    const presenter = new ConfirmationPresenter(referral)

    return presenter.renderPage(res)
  }

  async showAssignCaseWorkersPage(req: Request, res: Response) {
    const { identifier } = req.params as { identifier: string }
    const { username } = res.locals.user
    const viewModel = {
      content: {
        referralId: identifier,
        backLink: {
          href: pageRoutes.referral.details.url({ id: identifier }),
        },
      },
    }
    try {
      const caseworkers = await this.referralService.getReferralUserAssignments(identifier, username)
      return res.render('referral/assign', { ...viewModel, caseworkers })
    } catch (error) {
      if (error.responseStatus === 404) {
        req.flash('referralIdError', `No referral with identifier '${identifier}' found`)
        return res.render('referral/assign', {
          ...viewModel,
          errors: {
            list: [{ href: '#referralIdError', text: `No referral with identifier '${identifier}' found` }],
            messages: { referralIdError: { text: `No referral with identifier '${identifier}' found` } },
          },
        })
      }
      req.flash('retrievalError', 'An unexpected error when retrieving user assignments. Please try again.')
      return res.render('referral/assign', {
        ...viewModel,
        errors: {
          list: [
            {
              href: '#retrievalError',
              text: `An unexpected error when retrieving user assignments. Please try again.`,
            },
          ],
          messages: {
            retrievalError: { text: `An unexpected error when retrieving user assignments. Please try again.` },
          },
        },
      })
    }
  }

  async submitReferralUserAssignments(req: Request, res: Response): Promise<void> {
    const { username } = res.locals.user
    const { identifier } = req.params as { identifier: string }
    const { caseworkers } = req.body
    const viewModel = {
      content: {
        referralId: identifier,
        backLink: {
          href: pageRoutes.referral.details.url({ id: identifier }),
        },
      },
    }

    const errors: ErrorMiddlewareErrors = { list: [], messages: {} }

    const referralUserAssignmentsRequest = {
      emails: caseworkers
        .map((item: { email_address?: string }) => item?.email_address)
        .filter((email: { email?: string }) => typeof email === 'string'),
    }

    try {
      const referralUserAssignmentsResponse = await this.referralService.submitReferralUserAssignments(
        identifier,
        referralUserAssignmentsRequest,
        username,
      )
      if (referralUserAssignmentsResponse.success) {
        req.session.assignmentResults = referralUserAssignmentsResponse as ReferralUserAssignmentsResponse
        return res.redirect(pageRoutes.referral.details.url({ id: identifier }))
      }
      req.session.assignmentResults = referralUserAssignmentsResponse as ReferralUserAssignmentsResponse
      return res.redirect(pageRoutes.referral.assign.url({ identifier }))
    } catch (error) {
      if (error.responseStatus === 400) {
        const referralUserAssignmentsResponse = error.data || {}
        const formattedCaseworkers = caseworkers.map((item: { email_address?: string }) => ({
          emailAddress: item?.email_address ?? '',
        }))
        const uniqueCaseworkers = Array.from(
          new Map(formattedCaseworkers.map((item: { emailAddress: string }) => [item.emailAddress, item])).values(),
        )

        if (referralUserAssignmentsResponse.failureList.length === 0 && referralUserAssignmentsResponse.message) {
          errors.list.push({ href: `#generalError`, text: referralUserAssignmentsResponse.message })
          errors.messages.generalError = { text: referralUserAssignmentsResponse.message }
        }

        const fieldErrors: Record<string, { text: string }> = {}
        referralUserAssignmentsResponse.failureList.forEach((failure: AssignmentFailureDto, index: number) => {
          if (!failure.reason?.trim()) {
            return
          }
          const key = `caseworkers[${index}][email_address]`
          fieldErrors[key] = { text: failure.reason.trim() }
          errors.list.push({ href: `#caseworkers[${index}][email_address]`, text: failure.reason.trim() })
          errors.messages[`caseworkers[${index}][email_address]`] = { text: failure.reason.trim() }
        })

        return res.render('referral/assign', {
          ...viewModel,
          caseworkers: uniqueCaseworkers,
          errors,
          fieldErrors,
        })
      }

      if (error.responseStatus === 404) {
        req.flash('referralError', `No referral with identifier '${identifier}' found`)
      } else {
        req.flash('assignmentError', 'An unexpected error when assigning case workers. Please try again.')
      }
      return res.redirect(pageRoutes.referral.assign.url({ identifier }).slice(1))
    }
  }

  async showReferralProgressDetails(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    const { username, authSource } = res.locals.user
    const sessionBanner = req.session.referralProgressBanner
    const bannerContent = sessionBanner?.caseReference === caseReference ? sessionBanner : undefined

    delete req.session.referralProgressBanner
    delete req.session.icsFeedbackSubmission

    const referralProgress = await this.referralService.getReferralProgress(caseReference, username)

    const presenter = new ReferralProgressPresenter(referralProgress, caseReference, bannerContent, authSource)

    return presenter.renderPage(res)
  }

  async showReferralAppointments(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    const { username } = res.locals.user
    const feedbackNotification =
      req.session.appointmentFeedbackMessage?.caseReference === caseReference
        ? req.session.appointmentFeedbackMessage
        : undefined
    const successNotification = feedbackNotification
      ? ({ type: 'ICS_FEEDBACK' } as const)
      : req.session.createdAppointmentMessage
    const appointments = await this.referralService.getReferralAppointments(caseReference, username)
    const presenter = new ReferralAppointmentsPresenter(appointments, caseReference, successNotification)
    if (feedbackNotification) {
      delete req.session.appointmentFeedbackMessage
    } else {
      delete req.session.createdAppointmentMessage
    }
    return presenter.renderPage(res)
  }

  showSelectAppointmentType(req: Request, res: Response) {
    const { caseReference } = req.params as { caseReference: string }
    const content = globalContent.referral.id.appointment.selectType
    return res.render('referral/selectAppointmentType', {
      content: {
        ...content,
        backLink: {
          href: pageRoutes.referral.appointments.url({ caseReference }),
          text: content.backLinkText,
        },
      },
    })
  }

  async showTaskList(req: Request, res: Response) {
    const { username } = res.locals.user
    const { draftReferralId } = req.session
    req.session.ppDetails = undefined
    if (!draftReferralId) {
      return res.redirect(pageRoutes.draftReferral.findPerson.url())
    }

    const taskListStatus = await this.referralService.getTaskListStatus(draftReferralId, username)
    const presenter = new TaskListPresenter(taskListStatus)
    return presenter.renderPage(res)
  }

  async showConfirmPersonalDetails(req: Request, res: Response): Promise<void> {
    const { username } = res.locals.user
    const draftReferralKey = req.session.draftReferralId

    if (draftReferralKey) {
      try {
        const data = await this.referralService.getPersonalDetails(draftReferralKey, username)
        const presenter = new ConfirmPersonalDetailsPresenter(data)
        return presenter.renderPage(res)
      } catch (e) {
        logger.error(e)
        req.flash('confirmPersonalDetailsError', 'something has gone wrong')
        return res.redirect(pageRoutes.draftReferral.findPerson.url())
      }
    }
    return res.redirect(pageRoutes.draftReferral.findPerson.url())
  }

  async confirmPersonalDetails(req: Request, res: Response) {
    const draftReferralId = req.session?.draftReferralId
    if (draftReferralId) {
      return res.redirect(pageRoutes.draftReferral.taskList.url())
    }
    return res.redirect(pageRoutes.draftReferral.findPerson.url())
  }

  async showRiskSummary(req: Request, res: Response) {
    const { username } = res.locals.user
    const draftReferralKey = req.session?.draftReferralId

    if (!draftReferralKey) {
      return res.redirect(pageRoutes.draftReferral.findPerson.url())
    }

    const risk = await this.referralService.getRoshRisksByReferralId(draftReferralKey, username)
    const presenter = new RiskSummaryPresenter(risk, draftReferralKey)
    return presenter.renderPage(res)
  }

  async confirmRiskSummary(req: Request, res: Response): Promise<void> {
    const { username } = res.locals.user
    const draftReferralKey = req.session?.draftReferralId
    if (!draftReferralKey) {
      return res.redirect(pageRoutes.draftReferral.findPerson.url())
    }

    const risk = await this.referralService.getRoshRisksByReferralId(draftReferralKey, username)
    const riskInformation = buildRiskInformationRequest(risk)
    await this.referralService.saveRiskInformation(draftReferralKey, riskInformation, username)
    return res.redirect(pageRoutes.draftReferral.taskList.url())
  }

  async showEditRiskSummary(req: Request, res: Response) {
    const { username } = res.locals.user
    const draftReferralKey = req.session?.draftReferralId

    if (!draftReferralKey) {
      return res.redirect(pageRoutes.draftReferral.findPerson.url())
    }

    const risk = await this.referralService.getRoshRisksByReferralId(draftReferralKey, username)
    const presenter = new EditRiskSummaryPresenter(risk)
    return presenter.renderPage(res)
  }

  async submitEditRiskSummary(req: Request, res: Response): Promise<void> {
    const { username } = res.locals.user
    const draftReferralKey = req.session?.draftReferralId
    if (!draftReferralKey) {
      return res.redirect(pageRoutes.draftReferral.findPerson.url())
    }

    const riskInformation = buildRiskInformationRequestFromForm(req.body)
    await this.referralService.saveRiskInformation(draftReferralKey, riskInformation, username)
    return res.redirect(pageRoutes.draftReferral.riskSummary.url())
  }

  async showConfirmAnAreaForReferral(req: Request, res: Response) {
    const { username } = res.locals.user
    const draftReferralKey = req.session?.draftReferralId
    const providerId = req.session?.selectedProviderId
    const personDetails = req.session?.referralCreationDetails?.personDetails

    if (!draftReferralKey || !personDetails) {
      return res.redirect(pageRoutes.draftReferral.findPerson.url())
    }

    if (!providerId) {
      return res.redirect(pageRoutes.draftReferral.selectArea.url())
    }

    const providerDetails = await this.communityServiceProviderService.getCommunityServiceProviderDetails(
      draftReferralKey,
      providerId,
      username,
    )
    const presenter = new ConfirmAnAreaForReferralPresenter(providerDetails, personDetails)
    return presenter.renderPage(res)
  }

  async submitConfirmAnAreaForReferral(req: Request, res: Response): Promise<void> {
    const { username } = res.locals.user
    const draftReferralKey = req.session?.draftReferralId
    const providerId = req.session?.selectedProviderId

    if (!draftReferralKey) {
      return res.redirect(pageRoutes.draftReferral.findPerson.url())
    }

    if (!providerId) {
      return res.redirect(pageRoutes.draftReferral.selectArea.url())
    }

    await this.communityServiceProviderService.saveCommunityServiceProvider(draftReferralKey, providerId, username)
    return res.redirect(pageRoutes.draftReferral.taskList.url())
  }

  async communityServiceProviderPage(req: Request, res: Response) {
    const { username } = res.locals.user
    const referralRequest = {
      personIdentifier: req.session.personId,
    }
    try {
      const draftReferral = await this.referralService.createReferral(referralRequest, username)
      delete req.session.personId
      req.session.draftReferralId = draftReferral.referralId
      res.redirect(pageRoutes.draftReferral.taskList.url())
    } catch (e) {
      logger.error(e)
      res.redirect(pageRoutes.draftReferral.findPerson.url())
    }
  }

  async showPersonNeeds(req: Request, res: Response) {
    const { username } = res.locals.user
    const draftReferralId = req.session?.draftReferralId
    if (!draftReferralId) {
      return res.redirect(pageRoutes.draftReferral.findPerson.url())
    }

    let pageData: personNeedsFormData
    if (req.session.referralCreationDetails.personNeeds) {
      pageData = {
        referralId: draftReferralId,
        refereeName: {
          firstName: req.session.referralCreationDetails.personDetails.firstName,
          middleName: req.session.referralCreationDetails.personDetails.middleNames,
          lastName: req.session.referralCreationDetails.personDetails.lastName,
        },
      }
      if (req.session.referralCreationDetails.personNeeds.personNeedsCheckboxes) {
        pageData.hasAccommodationNeeds =
          req.session.referralCreationDetails.personNeeds?.personNeedsCheckboxes.includes('accommodation')
        pageData.accommodationDetails = req.session.referralCreationDetails.personNeeds?.accommodationInput
        pageData.hasEmploymentEducationNeeds =
          req.session.referralCreationDetails.personNeeds?.personNeedsCheckboxes.includes('employment')
        pageData.employmentEducationDetails = req.session.referralCreationDetails.personNeeds?.employmentInput
        pageData.hasFinancialNeeds =
          req.session.referralCreationDetails.personNeeds?.personNeedsCheckboxes.includes('finances')
        pageData.financialDetails = req.session.referralCreationDetails.personNeeds?.financesInput
        pageData.hasPersonalRelationshipsCommunityNeeds =
          req.session.referralCreationDetails.personNeeds?.personNeedsCheckboxes.includes('relationships')
        pageData.personalRelationshipsCommunityDetails =
          req.session.referralCreationDetails.personNeeds?.relationshipsInput
        pageData.hasDrugUseNeeds =
          req.session.referralCreationDetails.personNeeds?.personNeedsCheckboxes.includes('drugUse')
        pageData.drugUseDetails = req.session.referralCreationDetails.personNeeds?.drugUseInput
        pageData.hasAlcoholUseNeeds =
          req.session.referralCreationDetails.personNeeds?.personNeedsCheckboxes.includes('alcoholUse')
        pageData.alcoholUseDetails = req.session.referralCreationDetails.personNeeds?.alcoholUseInput
        pageData.hasHealthWellbeingNeeds =
          req.session.referralCreationDetails.personNeeds?.personNeedsCheckboxes.includes('health')
        pageData.healthWellbeingDetails = req.session.referralCreationDetails.personNeeds?.healthInput
        pageData.hasThinkingBehavioursAttitudeNeeds =
          req.session.referralCreationDetails.personNeeds?.personNeedsCheckboxes.includes('thinking')
        pageData.thinkingBehavioursAttitudeDetails = req.session.referralCreationDetails.personNeeds?.thinkingInput
      }
    } else {
      try {
        pageData = await this.referralService.getPersonNeeds(draftReferralId, username)
      } catch {
        logger.info(
          `No criminogenic needs found for person identifier ${req.session.referralCreationDetails.personDetails.personIdentifier}`,
        )
        pageData = {
          referralId: draftReferralId,
          refereeName: {
            firstName: req.session.referralCreationDetails.personDetails.firstName,
            middleName: req.session.referralCreationDetails.personDetails.middleNames,
            lastName: req.session.referralCreationDetails.personDetails.lastName,
          },
        }
      }
    }
    const validationErrors = res.locals.errors

    const presenter = new PersonNeedsPresenter(pageData, validationErrors)
    return presenter.renderPage(res)
  }

  async recordPersonNeeds(req: Request, res: Response) {
    const { username } = res.locals.user
    const draftReferralId = req.session?.draftReferralId
    if (!draftReferralId) {
      return res.redirect(pageRoutes.draftReferral.findPerson.url())
    }
    const { referralCreationDetails } = req.session
    referralCreationDetails.personNeeds = req.body as PersonNeeds

    return validateRequestBodyAgainstSchema(PersonNeedsSchema, req, res, async () => {
      const personNeedsRequest = buildPersonNeedsRequest(req.body as PersonNeeds)
      await this.referralService.savePersonNeeds(draftReferralId, personNeedsRequest, username)
      delete req.session.referralCreationDetails.personNeeds
      return res.redirect(pageRoutes.draftReferral.taskList.url())
    })
  }

  async showSelectArea(req: Request, res: Response) {
    const { username } = res.locals.user
    const draftReferralKey = req.session?.draftReferralId

    if (!draftReferralKey) {
      return res.redirect(pageRoutes.draftReferral.findPerson.url())
    }

    if (req.method === 'POST') {
      return validateRequestBodyAgainstSchema(SelectAreaSchema, req, res, async form => {
        req.session.selectedProviderId = form.selectArea
        return res.redirect(pageRoutes.draftReferral.confirmArea.url())
      })
    }
    const validationErrors = res.locals.errors
    const locations = await this.referralService.getCommunitySupportServiceProviders(username)
    const presenter = new SelectAreaPresenter(
      req.session.referralCreationDetails.personDetails,
      locations,
      validationErrors,
      req.session.selectedProviderId,
    )
    return presenter.renderPage(res)
  }

  async showCheckPPDetails(req: Request, res: Response) {
    const { username } = res.locals.user
    const draftReferralKey = req.session?.draftReferralId

    if (!draftReferralKey) {
      return res.redirect(pageRoutes.draftReferral.findPerson.url())
    }
    const probationPractitionerDetails = await this.referralService.getPPDetails(draftReferralKey, username)
    if (req.method === 'POST') {
      return validateRequestBodyAgainstSchema(CheckPPDetailsSchema, req, res, async form => {
        if (form.detailsCorrect === 'true') {
          const ppDetailsToSend: UpdateProbationPractitionerDetailsRequest = {
            ...probationPractitionerDetails,
            ppDetailsFoundAndCorrect: true,
            pduId: probationPractitionerDetails?.pdu?.id ?? null,
          }
          await this.referralService.submitPPDetails(draftReferralKey, username, ppDetailsToSend)
          return res.redirect(pageRoutes.draftReferral.taskList.url())
        }

        return res.redirect(pageRoutes.draftReferral.addContactDetails.url({ fromPP: true }))
      })
    }
    req.session.ppDetails = undefined
    const validationErrors = res.locals.errors
    const presenter = new CheckPPDetailsPresenter(
      req.session.referralCreationDetails.personDetails,
      probationPractitionerDetails,
      validationErrors,
    )
    return presenter.renderPage(res)
  }

  async showAddContactDetails(req: Request, res: Response) {
    const { username } = res.locals.user
    const { fromPP } = req.query
    const draftReferralKey = req.session?.draftReferralId

    if (!draftReferralKey) {
      return res.redirect(pageRoutes.draftReferral.findPerson.url())
    }

    const isFromPP = fromPP === 'true'

    if (req.method === 'POST') {
      // Fetch the current reference data so submitted pdu/probationOffice ids can be validated
      // against real options, rather than trusting arbitrary client-supplied ids.
      const [probationOffices, pdus] = await Promise.all([
        this.referralService.getProbationOffices(username),
        this.referralService.getPDUs(username),
      ])
      const schema = AddContactDetailsSchemaBuilder(
        pdus.map(pdu => pdu.id),
        probationOffices.map(office => office.probationOfficeId),
      )
      return validateRequestBodyAgainstSchema(schema, req, res, async form => {
        const pduInfo = JSON.parse(form.pdu)
        const probationOfficeInfo = form.probationOffice
          ? JSON.parse(form.probationOffice)
          : { code: '', name: 'Not entered' }
        req.session.ppDetails = {
          ...form,
          pduId: pduInfo.id,
          pduName: pduInfo.name,
          probationOfficeId: probationOfficeInfo.id,
          probationOfficeName: probationOfficeInfo.name,
        }
        return res.redirect(pageRoutes.draftReferral.confirmContactDetails.url({ fromPP: isFromPP }))
      })
    }

    const flashData = req.flash('value')
    const flashedInputData = flashData.length > 0 ? JSON.parse(flashData[0]) : undefined

    // Prefill priority: flashed data from a failed submission, then an in-progress session draft,
    // then (if we haven't already established the PP details are wrong) previously saved details from the API
    let userInputData = flashedInputData ?? req.session.ppDetails

    if (!userInputData && !fromPP) {
      const ppDetails = await this.referralService.getPPDetails(draftReferralKey, username)
      // Stringify the pdu and probation office so that they can be used to pre-populate the select fields
      userInputData = {
        ...ppDetails,
        pdu: JSON.stringify(ppDetails.pdu),
        probationOffice: JSON.stringify(ppDetails.probationOffice),
      }
    }

    const validationErrors = res.locals.errors
    const probationOffices = await this.referralService.getProbationOffices(username)
    const pdus = await this.referralService.getPDUs(username)
    const presenter = new AddContactDetailsPresenter(
      req.session.referralCreationDetails.personDetails,
      probationOffices,
      pdus,
      isFromPP,
      validationErrors,
      userInputData,
    )
    return presenter.renderPage(res)
  }

  async confirmAddContactDetails(req: Request, res: Response) {
    const { username } = res.locals.user
    const { fromPP } = req.query
    const draftReferralKey = req.session?.draftReferralId

    if (!draftReferralKey) {
      return res.redirect(pageRoutes.draftReferral.findPerson.url())
    }

    if (!req.session.ppDetails) {
      return res.redirect(pageRoutes.draftReferral.addContactDetails.url())
    }

    if (req.method === 'POST') {
      const { pdu, probationOffice, pduName, probationOfficeName, ...ppDetails } = req.session
        .ppDetails as typeof req.session.ppDetails & {
        pdu?: string
        probationOffice?: string
      }
      const contactDetails = { ...ppDetails, ppDetailsFoundAndCorrect: false }
      await this.referralService.submitContactDetails(draftReferralKey, username, contactDetails)
      req.session.ppDetails = undefined
      return res.redirect(pageRoutes.draftReferral.taskList.url())
    }
    const isFromPP = fromPP === 'true'

    const presenter = new ConfirmContactDetailsPresenter(
      req.session.referralCreationDetails.personDetails,
      req.session.ppDetails,
      isFromPP,
    )
    return presenter.renderPage(res)
  }
}
