import { Request, Response } from 'express'
import z from 'zod'
import {
  AdditionalInformationForTheDeliveryPartner,
  AdditionalSupportNeedsRequest,
  ServiceEndDatePageDto,
} from '@community-support-api'
import { globalContent } from '../../assets/content/GlobalContent'
import ReferralService from '../services/referralService'
import AdditionalSuportNeedsPresenter from './additionalSupportNeeds/AdditionalSupportNeedsPresenter'
import {
  formatDynamicErrorMessages,
  validateRequestBody,
  validateRequestBodyAgainstSchema,
} from '../validation/validationUtils'
import {
  AdditionalSuportNeedsFormData,
  AdditionalSuportNeedsFormDataSchemaBuilder,
} from '../validation/AdditionalSuportNeedsFormData'
import logger from '../../logger'
import NeedsAnInterpreterPresenter from './needsAnInterpreter/NeedsAnInterpreterPresenter'
import {
  NeedsAnInterpreterFormDataSchemaBuilder,
  NeedsAnInterpreterFormData,
} from '../validation/NeedsAnInterpreterFormDataSchema'
import { ErrorMiddlewareErrors } from '../@types/express'
import additionalSupportNeedsResolver from './additionalSupportNeeds/additionalSupportNeedsResolver'
import { ServiceDaysFormData, ServiceDaysSchema } from '../validation/ServiceDaysFormData'
import ServiceDaysPagePresenter from './serviceDays/ServiceDaysPagePresenter'
import { ServiceEndDateSchema, ServiceEndDateFormData } from '../validation/ServiceEndDateFormData'
import ServiceEndDatePagePresenter from './serviceEndDate/ServiceEndDatePagePresenter'
import CheckReferralInformationPresenter from './check-referral-information/checkReferralInformationPresenter'
import AdditionalInformationForTheDeliveryPartnerPresenter from './additionalInformationForTheDeliveryPartner /AdditionalInformationForTheDeliveryPartnerPresenter'
import {
  additionalInformationForDeliveryPartnerValidator,
  AdditionalInformationForTheDeliveryPartnerFormData,
} from '../validation/AdditionalInformationForTheDeliveryPartnerFormData'
import OffenceSentencePresenter from './OffenceSentence/OffenceSentencePresenter'
import { OffenceSentenceFormData, OffenceSentenceSchema } from '../validation/OffenceSentenceFormData'
import SentenceSelectionPresenter from './OffenceSentence/SentenceSelectionPresenter'
import pageRoutes from '../routes/pageRoutes'

const findAPersonURL = pageRoutes.draftReferral.findPerson.url()
const taskListURL = pageRoutes.draftReferral.taskList.url()
const additionalSupportNeedsURL = pageRoutes.draftReferral.additionalSupportNeeds.url()
const needsInterpreterURL = pageRoutes.draftReferral.needsInterpreter.url()
const serviceEndDateURL = pageRoutes.draftReferral.serviceEndDate.url()
const serviceDaysURL = pageRoutes.draftReferral.serviceDays.url()
const offenceSentenceURL = pageRoutes.draftReferral.offenceSentence.url()
const selectSentenceURL = pageRoutes.draftReferral.selectSentence.url()
const sentenceSaveError = (error: unknown): string =>
  typeof error === 'object' && error !== null && 'responseStatus' in error && error.responseStatus === 400
    ? globalContent.referral.taskList.sentenceSelection.selectionError
    : globalContent.referral.taskList.sentenceSelection.saveError
const additionalInformationForDeliveryPartnerURL = pageRoutes.draftReferral.additionalInformation.url()

const additionalSupportNeedsBodyLookup: Record<string, keyof AdditionalSupportNeedsRequest> = {
  Anything: 'anythingElse',
  Caring: 'caringResponsibilities',
  Diversity: 'diversity',
  Employment: 'employmentResponsibilities',
  Location: 'locationTravel',
  Mental: 'mentalEmotionalHealth',
  Neurodiversity: 'neurodiversity',
  Physical: 'physicalHealth',
}

const buildDateStringFromForm = (form: ServiceEndDateFormData): string => {
  const day = Number.parseInt(form['target_service_completion_date-day'], 10)
  const month = Number.parseInt(form['target_service_completion_date-month'], 10)
  const year = Number.parseInt(form['target_service_completion_date-year'], 10)

  return new Date(year, month - 1, day).toISOString()
}

export default class DraftReferralController {
  constructor(private readonly referralService: ReferralService) {}

  async showAdditionalSupportNeeds(req: Request, res: Response) {
    const { username } = res.locals.user
    const draftReferralId = req.session?.draftReferralId
    if (draftReferralId) {
      try {
        const postBodyDataRaw = req.flash('value').at(0)
        const postBodyData = JSON.parse(postBodyDataRaw || '{}')
        const additionalSupportNeeds = await this.referralService.getAdditionalSupportNeeds(draftReferralId, username)
        const validationErrors: ErrorMiddlewareErrors = formatDynamicErrorMessages(
          res.locals.errors,
          '{{ firstname }}',
          additionalSupportNeeds.refereeName.firstName,
        )
        const resolvedData = additionalSupportNeedsResolver(postBodyData, additionalSupportNeeds)
        const presenter = new AdditionalSuportNeedsPresenter(resolvedData, validationErrors)
        return presenter.renderPage(res)
      } catch (e) {
        logger.error(e)
        req.flash('confirmPersonalDetailsError', 'something has gone wrong')
        return res.redirect(findAPersonURL)
      }
    }
    return res.redirect(findAPersonURL)
  }

  async additionalSupportNeeds(req: Request, res: Response) {
    const { username } = res.locals.user
    const draftReferralId = req.session?.draftReferralId
    if (draftReferralId) {
      try {
        const additionalSupportNeeds = await this.referralService.getAdditionalSupportNeeds(draftReferralId, username)
        const schema = AdditionalSuportNeedsFormDataSchemaBuilder(additionalSupportNeeds.refereeName.firstName)
        return validateRequestBodyAgainstSchema(schema, req, res, async (data: AdditionalSuportNeedsFormData) => {
          const needsAdditionalSupport = !data.AdditionalNeeds.includes('none')
          const selectedData = Object.fromEntries(
            data.AdditionalNeeds.filter(selection => selection !== 'none').map(selection => [
              additionalSupportNeedsBodyLookup[selection],
              data[`${selection}Value`],
            ]),
          )
          const body = { needsAdditionalSupport, ...selectedData }
          await this.referralService.submitAdditionalSupportNeeds(body, draftReferralId, username)
          return res.redirect(needsInterpreterURL)
        })
      } catch (e) {
        logger.error(e)
        req.flash(`additionalSupportNeedsError`, `something went wrong`)
        return res.redirect(additionalSupportNeedsURL)
      }
    }
    return res.redirect(findAPersonURL)
  }

  async showNeedsAnInterpreter(req: Request, res: Response) {
    const { username } = res.locals.user
    const draftReferralId = req.session?.draftReferralId
    if (!draftReferralId) {
      return res.redirect(findAPersonURL)
    }
    try {
      const pageData = await this.referralService.getNeedsInterpreterPageData(draftReferralId, username)
      const validationErrors: ErrorMiddlewareErrors = formatDynamicErrorMessages(
        res.locals.errors,
        '{{ firstname }}',
        pageData.refereeName.firstName,
      )
      const presenter = new NeedsAnInterpreterPresenter(pageData, validationErrors)
      return presenter.renderPage(res)
    } catch (e) {
      logger.error(e)
      return res.redirect(findAPersonURL)
    }
  }

  async needsAnInterpreter(req: Request, res: Response) {
    const { username } = res.locals.user
    const draftReferralId = req.session?.draftReferralId
    if (draftReferralId) {
      try {
        const additionalSupportNeeds = await this.referralService.getAdditionalSupportNeeds(draftReferralId, username)
        const schema = NeedsAnInterpreterFormDataSchemaBuilder(additionalSupportNeeds.refereeName.firstName)
        return validateRequestBodyAgainstSchema(schema, req, res, async (data: NeedsAnInterpreterFormData) => {
          await this.referralService.submitNeedsAnInterpreter(data, draftReferralId, username)
          return res.redirect(taskListURL)
        })
      } catch (e) {
        logger.error(e)
        return res.redirect(findAPersonURL)
      }
    }
    return res.redirect(findAPersonURL)
  }

  async showServiceEndDatePage(req: Request, res: Response) {
    const { username } = res.locals.user
    const referralId = req.session?.draftReferralId
    const formData = req.session.serviceEndDateForm
    const validationErrors = res.locals.errors
    delete req.session.serviceEndDateForm

    let data: ServiceEndDatePageDto = {
      target_service_completion_date: undefined,
      target_service_completion_reason: undefined,
    }

    if (referralId) {
      try {
        data = await this.referralService.getServiceEndDatePage(referralId, username)
      } catch {
        logger.info(`No existing service end date found for referral ${referralId}`)
      }
    }

    res.locals.errors = validationErrors
    const presenter = new ServiceEndDatePagePresenter(
      data,
      formData
        ? {
            day: formData.target_service_completion_date_day,
            month: formData.target_service_completion_date_month,
            year: formData.target_service_completion_date_year,
            reason: formData.target_service_completion_reason,
          }
        : undefined,
    )
    return presenter.renderPage(res)
  }

  async updateServiceEndDatePage(req: Request, res: Response) {
    const { username } = res.locals.user
    const referralId = req.session?.draftReferralId

    if (!referralId) {
      return res.redirect(taskListURL)
    }

    req.session.serviceEndDateForm = {
      target_service_completion_date_day: req.body['target_service_completion_date-day'],
      target_service_completion_date_month: req.body['target_service_completion_date-month'],
      target_service_completion_date_year: req.body['target_service_completion_date-year'],
      target_service_completion_reason: req.body.target_service_completion_reason,
    }

    return validateRequestBodyAgainstSchema(ServiceEndDateSchema, req, res, async (form: ServiceEndDateFormData) => {
      try {
        const updateData: ServiceEndDatePageDto = {
          target_service_completion_date: buildDateStringFromForm(form),
          target_service_completion_reason: form.target_service_completion_reason.trim(),
        }

        await this.referralService.updateServiceEndDatePage(referralId, updateData, username)
        delete req.session.serviceEndDateForm
        return res.redirect(serviceDaysURL)
      } catch (e) {
        logger.error(e)
        const updateErrorMessage =
          globalContent.referral.taskList.serviceEndDate.updateError ||
          'Something has gone wrong updating the service end date'
        req.flash('serviceEndDateError', updateErrorMessage)
        return res.redirect(serviceEndDateURL)
      }
    })
  }

  async showServiceDaysPage(req: Request, res: Response) {
    const { username } = res.locals.user
    const referralId = req.session?.draftReferralId
    const postFormDataRaw = req.flash('value').at(0)
    const formData = JSON.parse(postFormDataRaw || '{}')
    const validationErrors = res.locals.errors

    if (!referralId) {
      return res.redirect(taskListURL)
    }

    try {
      const data = await this.referralService.getServiceDaysPage(referralId, username)
      const presenter = new ServiceDaysPagePresenter(data, validationErrors, formData)
      return presenter.renderPage(res)
    } catch (error) {
      logger.error('Error retrieving service days page:', error)
      req.flash('serviceDaysError', 'Failed to load service days page')
      return res.redirect(taskListURL)
    }
  }

  async updateServiceDaysPage(req: Request, res: Response) {
    const { username } = res.locals.user
    const referralId = req.session?.draftReferralId

    if (!referralId) {
      return res.redirect(taskListURL)
    }

    return validateRequestBodyAgainstSchema(ServiceDaysSchema, req, res, async (form: ServiceDaysFormData) => {
      try {
        const updateData = {
          service_days: form.serviceDays,
        }

        await this.referralService.updateServiceDaysPage(referralId, updateData, username)
        return res.redirect(selectSentenceURL)
      } catch (e) {
        logger.error(e)
        const updateErrorMessage = 'Something has gone wrong updating the service days'
        req.flash('serviceDaysError', updateErrorMessage)
        return res.redirect(serviceDaysURL)
      }
    })
  }

  async showSelectSentence(req: Request, res: Response) {
    const referralId = req.session?.draftReferralId
    if (!referralId) return res.redirect(taskListURL)
    const { username } = res.locals.user
    const formData = JSON.parse(req.flash('value').at(0) || '{}')
    const error = req.flash('sentenceSelectionError').at(0)
    try {
      const data = await this.referralService.getSentenceCandidates(referralId, username)
      if (!error && (data.candidates.length === 1 || (data.candidates.length === 0 && data.selectedSentenceId))) {
        return res.redirect(offenceSentenceURL)
      }
      // Future remand referrals may need a path through this flow without a sentence; contacts and appointments need consideration.
      return new SentenceSelectionPresenter(data, res.locals.errors, formData.sentenceId, error).renderPage(res)
    } catch (e) {
      logger.error('Error retrieving sentence candidates:', e)
      return new SentenceSelectionPresenter(
        null,
        res.locals.errors,
        undefined,
        globalContent.referral.taskList.sentenceSelection.retrievalError,
      ).renderPage(res)
    }
  }

  async selectSentence(req: Request, res: Response) {
    const referralId = req.session?.draftReferralId
    if (!referralId) return res.redirect(taskListURL)
    const schema = z.object({
      sentenceId: z.string({ error: 'Select a sentence' }).regex(/^\d+$/, 'Select a sentence'),
    })
    return validateRequestBodyAgainstSchema(schema, req, res, async ({ sentenceId }) => {
      try {
        await this.referralService.selectSentence(referralId, sentenceId, res.locals.user.username)
        return res.redirect(offenceSentenceURL)
      } catch (e) {
        logger.error('Error selecting sentence:', e)
        req.flash('sentenceSelectionError', sentenceSaveError(e))
        return res.redirect(selectSentenceURL)
      }
    })
  }

  async showOffenceSentencePage(req: Request, res: Response) {
    const { username } = res.locals.user
    const referralId = req.session?.draftReferralId
    const postFormDataRaw = req.flash('value').at(0)
    const formData = postFormDataRaw ? JSON.parse(postFormDataRaw) : req.session.offenceSentenceForm || {}
    const validationErrors = res.locals.errors

    if (!referralId) {
      logger.warn('Missing draft Referral Id in showOffenceSentencePage; redirecting to task list')
      return res.redirect(taskListURL)
    }

    try {
      const candidates = await this.referralService.getSentenceCandidates(referralId, username)
      const sentenceId =
        candidates.selectedSentenceId ??
        (candidates.candidates.length === 1 ? candidates.candidates[0].sentenceId : undefined)
      // Future remand referrals may need to continue without a sentence ID.
      if (!sentenceId) return res.redirect(selectSentenceURL)
      const data = await this.referralService.getOffenceSentencePage(referralId, username, sentenceId)
      const presenter = new OffenceSentencePresenter(
        data,
        validationErrors,
        formData,
        sentenceId,
        candidates.candidates.length > 1,
      )
      return presenter.renderPage(res)
    } catch (error) {
      logger.error('Error retrieving offence sentence page:', error)
      return new SentenceSelectionPresenter(
        null,
        validationErrors,
        undefined,
        globalContent.referral.taskList.sentenceSelection.retrievalError,
      ).renderPage(res)
    }
  }

  async updateOffenceSentencePage(req: Request, res: Response) {
    const { username } = res.locals.user
    const referralId = req.session?.draftReferralId

    if (!referralId) {
      logger.warn('Missing draft Referral Id in updateOffenceSentencePage; redirecting to task list')
      return res.redirect(taskListURL)
    }

    return validateRequestBodyAgainstSchema(OffenceSentenceSchema, req, res, async (form: OffenceSentenceFormData) => {
      try {
        await this.referralService.updateOffenceSentencePage(referralId, form, username)
        delete req.session.offenceSentenceForm
        return res.redirect(additionalInformationForDeliveryPartnerURL)
      } catch (e) {
        logger.error(e)
        req.session.offenceSentenceForm = {
          hasLicenceConditionsOrZones: form.hasLicenceConditionsOrZones ? 'Yes' : 'No',
          licenceConditionsOrZonesDetails: form.licenceConditionsOrZonesDetails ?? '',
        }
        req.flash('sentenceSelectionError', sentenceSaveError(e))
        return res.redirect(selectSentenceURL)
      }
    })
  }

  async checkReferralInformation(req: Request, res: Response): Promise<void> {
    const { username } = res.locals.user
    const draftReferralId = req.session?.draftReferralId

    if (!draftReferralId) {
      return res.redirect(findAPersonURL)
    }

    try {
      const draftReferralDetails = await this.referralService.getCheckDraftReferralDetails(draftReferralId, username)
      const presenter = new CheckReferralInformationPresenter(draftReferralDetails)
      return presenter.renderPage(res)
    } catch (error) {
      logger.error('Error retrieving referral:', error)
      req.flash('Retrieving referral', 'An unexpected error when retrieving a referral. Please try again.')
      return res.redirect(findAPersonURL)
    }
  }

  async submitReferralInformation(req: Request, res: Response): Promise<void> {
    const { username } = res.locals.user
    const { referralId } = req.params as { referralId: string }

    try {
      const submitReferralResponse = await this.referralService.submitReferralById(referralId, username)
      return res.redirect(`/referral/${submitReferralResponse.referralId}/confirmation`)
    } catch (error) {
      if (error.responseStatus === 409) {
        logger.info('Referral already submitted')
        return res.redirect(`/referral/${referralId}/confirmation`)
      }
      logger.error('Error in submitting a referral:', error)
      throw error
    }
  }

  async showAdditionalInformationForDeliveryPartner(req: Request, res: Response) {
    const { username } = res.locals.user
    const draftReferralId = req.session?.draftReferralId
    if (!draftReferralId) {
      return res.redirect(findAPersonURL)
    }
    try {
      const postFormDataRaw = req.flash('value').at(0)
      const formData = JSON.parse(postFormDataRaw || '{}')
      const bffData = await this.referralService.getAdditionalInformationForDeliveryPartner(draftReferralId, username)
      const pageData: AdditionalInformationForTheDeliveryPartner = formData.details
        ? { ...bffData, details: { selected: 'Yes', value: formData.details } }
        : bffData
      const validationErrors: ErrorMiddlewareErrors = formatDynamicErrorMessages(
        res.locals.errors,
        '{{ firstname }}',
        pageData.refereeName.firstName,
      )
      const presenter = new AdditionalInformationForTheDeliveryPartnerPresenter(pageData, validationErrors)
      return presenter.renderPage(res)
    } catch (e) {
      logger.error(e)
      return res.redirect(findAPersonURL)
    }
  }

  async additionalInformationForDeliveryPartner(req: Request, res: Response) {
    const { username } = res.locals.user
    const draftReferralId = req.session?.draftReferralId
    if (draftReferralId) {
      return validateRequestBody(additionalInformationForDeliveryPartnerValidator, req, res, async body => {
        const selection = body.details
        const data: AdditionalInformationForTheDeliveryPartnerFormData =
          selection.selected === 'Yes'
            ? { additionalInformation: 'Yes', details: selection.value }
            : { additionalInformation: 'No' }
        await this.referralService.submitAdditionalInformationForDeliveryPartner(data, draftReferralId, username)
        return res.redirect(taskListURL)
      })
    }
    return res.redirect(findAPersonURL)
  }
}
