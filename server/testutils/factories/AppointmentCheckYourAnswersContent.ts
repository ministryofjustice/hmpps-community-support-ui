import { Factory } from 'fishery'
import { AppointmentCheckYourAnswersContent } from '../../appointment/create-an-appointment/check-your-answers/AppointmentCheckYourAnswersViewModel'

class AppointmentCheckYourAnswersContentFactory extends Factory<AppointmentCheckYourAnswersContent> {}

export default AppointmentCheckYourAnswersContentFactory.define(() => ({
  pageTitle: 'Check your answers before submitting the appointment',
  pageHeader: 'Check your answers before submitting the appointment',
  summaryTitle: 'Appointment details',
  dateLabel: 'Date',
  startTimeLabel: 'Start time',
  methodLabel: 'Method',
  probationOfficeLabel: 'Probation office',
  prisonLabel: 'Prison',
  appointmentAddressLabel: 'Appointment address',
  reasonSessionNotInPersonLabel: 'Reason session is not in person',
  meetAtTheGateLabel: 'Is this a meet at the gate session?',
  informedLabel: 'How {{ firstname }} was informed about the session',
  whatHappensNextHeading: 'What happens next',
  retrospectiveAppointmentText:
    "As you've entered a date and time in the past, we'll ask you to add appointment feedback.",
  changeLinkText: 'Change',
  changeLinkVisualText: 'appointment details',
  changeLinkHref: '/referral/{{ id }}/create-an-appointment/appointment-type',
  continueButtonText: 'Continue',
  submitButtonText: 'Submit',
  submitHref: '/referral/{{ id }}/create-an-appointment/check-your-answers',
  backLink: '/referral/{{ id }}/create-an-appointment/appointment-type',
}))
