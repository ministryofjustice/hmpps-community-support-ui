import { AppointmentIcsResponse } from '@community-support-api'

const getSessionTypeLabel = (
  appointmentType?: AppointmentIcsResponse['appointmentType'] | 'INITIAL_CONTACT_SESSION',
): string => {
  switch (appointmentType) {
    case 'ICS':
    case 'INITIAL_CONTACT_SESSION':
      return 'ICS'
    case 'CONTACT_SESSION':
      return 'contact session'
    case 'PRE_RELEASE_SESSION':
      return 'pre-release session'
    case 'POST_RELEASE_SESSION':
      return 'post-release session'
    case 'HANDOVER_SESSION':
      return 'handover session'
    default:
      return 'session'
  }
}

export default getSessionTypeLabel
