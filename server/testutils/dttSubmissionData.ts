import { DttSubmissionBffDto } from '@community-support-api'

const dttSubmission: DttSubmissionBffDto = {
  submissionId: '66666666-6666-4666-8666-666666666666',
  versionId: '55555555-5555-4555-8555-555555555555',
  pageTitle: 'Justice capital survey results - Community Support',
  title: 'Justice capital survey',
  heading: 'Survey results',
  summaryLists: [
    {
      title: 'Wellbeing',
      rows: [
        {
          questionId: '11111111-1111-4111-8111-111111111111',
          key: { text: 'Wellbeing score' },
          value: { text: '8 out of 10' },
        },
      ],
    },
  ],
}

export default dttSubmission
