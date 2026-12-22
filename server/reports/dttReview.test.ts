import { buildDttReview, buildDttSubmission, firstIncompleteGroup, isValidDttAnswer } from './dttReview'
import {
  choiceQuestionId,
  dttCheckAnswers,
  dttDraft,
  dttGroups,
  highAnswerId,
  textQuestionId,
  versionId,
} from '../testutils/dttData'

describe('DTT review', () => {
  const review = buildDttReview(dttCheckAnswers, dttGroups)

  it('maps sections by question IDs, preserving BFF order and non-contiguous group ordinals', () => {
    const reordered = buildDttReview(
      { ...dttCheckAnswers, summaryLists: [...dttCheckAnswers.summaryLists].reverse() },
      dttGroups,
    )
    expect(reordered.sections.map(section => section.ordinal)).toEqual([7, 1])
  })

  it('creates only the applicable answer field and excludes answers outside this survey', () => {
    expect(buildDttSubmission(review, [...dttDraft.answers, { questionId: 'old', response: 'old' }])).toEqual({
      versionId,
      answers: [
        { questionId: choiceQuestionId, possibleAnswerId: highAnswerId },
        { questionId: textQuestionId, freeText: 'Some details' },
      ],
    })
  })

  it.each(['', ' ', 'unknown-option'])('rejects invalid choice answer %j', response => {
    expect(isValidDttAnswer(dttGroups[0].questions[0], response)).toBe(false)
    expect(firstIncompleteGroup(review, [{ questionId: choiceQuestionId, response }])).toBe(1)
  })

  it('finds the first incomplete group in navigation order and blocks submission', () => {
    expect(firstIncompleteGroup(review, dttDraft.answers.slice(0, 1))).toBe(7)
    expect(() => buildDttSubmission(review, [])).toThrow('Incomplete DTT answers')
    expect(firstIncompleteGroup(review, dttDraft.answers)).toBeUndefined()
  })

  it('rejects unknown, duplicate, missing and mixed-group summary questions', () => {
    const changed = structuredClone(dttCheckAnswers)
    changed.summaryLists[0].rows[0].questionId = 'missing'
    expect(() => buildDttReview(changed, dttGroups)).toThrow('Invalid DTT summary question')
    expect(() => buildDttReview(dttCheckAnswers, [dttGroups[0], ...dttGroups])).toThrow('Duplicate DTT question')
    expect(() =>
      buildDttReview({ ...dttCheckAnswers, summaryLists: [dttCheckAnswers.summaryLists[0]] }, dttGroups),
    ).toThrow('Incomplete DTT summary')
    expect(() =>
      buildDttReview(
        {
          ...dttCheckAnswers,
          summaryLists: [{ title: 'Mixed', rows: dttCheckAnswers.summaryLists.flatMap(section => section.rows) }],
        },
        dttGroups,
      ),
    ).toThrow('one question group')
  })
})
