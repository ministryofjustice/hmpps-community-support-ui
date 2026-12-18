import { GovukFrontendRadios } from '@govuk-frontend'
import { SentenceCandidate, SentenceCandidates } from '@community-support-api'
import PresenterBase from '../../presenter/presenterBase'
import { ErrorMiddlewareErrors } from '../../@types/express'
import pageRoutes from '../../routes/pageRoutes'

export default class SentenceSelectionPresenter extends PresenterBase<object> {
  constructor(
    private readonly data: SentenceCandidates | null,
    private readonly errors: ErrorMiddlewareErrors,
    private readonly selectedId?: string,
    private readonly error?: string,
  ) {
    super()
  }

  buildViewModel() {
    const content = this.globalContent().referral.taskList.sentenceSelection
    const radios: GovukFrontendRadios = {
      name: 'sentenceId',
      fieldset: { legend: { text: content.heading, classes: 'govuk-fieldset__legend--l', isPageHeading: true } },
      items: (this.data?.candidates ?? []).map((candidate: SentenceCandidate) => ({
        value: candidate.sentenceId,
        text: candidate.offence || content.notAvailable,
      })),
      value: this.selectedId ?? this.data?.selectedSentenceId ?? null,
      errorMessage: this.errors.messages.sentenceId ?? null,
    }
    return {
      ...content,
      backLink: { href: pageRoutes.draftReferral.serviceDays.url() },
      radios,
      hasCandidates: Boolean(this.data?.candidates.length),
      error: this.error,
    }
  }

  getTemplatePath() {
    return 'referral/selectSentence'
  }
}
