import {
  GovukFrontendBackLink,
  GovukFrontendButton,
  GovukFrontendCharacterCount,
  GovukFrontendInput,
} from '@govuk-frontend'
import { MojDatePicker } from '@moj-frontend'
import { ComponentsTimeInputNoMeridiem } from '../../../@types/components'

export interface NotesNonContactSessionModel {
  backLink: GovukFrontendBackLink
  pageHeader: string
  date: MojDatePicker
  time: ComponentsTimeInputNoMeridiem
  title: GovukFrontendInput
  activity: GovukFrontendCharacterCount
  submitButton: GovukFrontendButton
}
