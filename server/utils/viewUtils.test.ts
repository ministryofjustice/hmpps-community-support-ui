import { runtime } from 'nunjucks'
import ViewUtils, { createMailtoLink } from './viewUtils'

describe('ViewUtils', () => {
  describe('createMailtoLink', () => {
    it('preserves the inline format without an email heading', () => {
      expect(createMailtoLink('Author', 'author@example.com')).toBe(
        'Author (<a href="mailto:author@example.com" class="govuk-link">author@example.com</a>)',
      )
    })

    it('returns only the email link when requested', () => {
      expect(createMailtoLink('Author', 'author@example.com', true)).toBe(
        '<a href="mailto:author@example.com" class="govuk-link">author@example.com</a>',
      )
    })

    it('shows no link when the email is missing', () => {
      expect(createMailtoLink('Author', '', true)).toBe('')
    })
  })

  describe('escape', () => {
    it('escapes HTML tags', () => {
      expect(ViewUtils.escape('<ul class="foo">')).toBe('&lt;ul class=&quot;foo&quot;&gt;')
    })

    it('escapes HTML reserved characters', () => {
      expect(ViewUtils.escape('It’s a great day for you & me')).toBe('It’s a great day for you &amp; me')
    })
  })

  describe('nl2br', () => {
    it('converts newline characters with html break tags', () => {
      expect(ViewUtils.nl2br('tom\ntom\r\ntom')).toBe('tom<br />\ntom<br />\ntom')
    })

    it('should return the original object when passed a Nunjucks SafeString (Passthrough)', () => {
      const htmlContent = '<strong class="govuk-tag">\nTag\n</strong>'
      const tagValue = new runtime.SafeString(htmlContent)

      const result = ViewUtils.nl2br(tagValue)

      expect(result).toBe(tagValue)
      expect(result).toBeInstanceOf(runtime.SafeString)
    })

    it.each([[null], [undefined], [123], [{ key: 'value' }]])(
      'should return %p untouched if it is not a string',
      input => {
        expect(ViewUtils.nl2br(input)).toBe(input)
      },
    )
  })

  describe('summaryListArgs', () => {
    it('returns a summary list args object for passing to the govukSummaryList macro', () => {
      expect(
        ViewUtils.summaryList([
          { key: { text: 'Risks' }, value: { text: 'No risk' }, actions: { items: [] } },
          { key: { text: 'Gender' }, value: { text: 'Male' }, actions: { items: [] } },
        ]),
      ).toEqual({
        attributes: undefined,
        classes: 'govuk-summary-list refer-and-monitor__intervention-summary-list',
        rows: [
          {
            key: {
              text: 'Risks',
            },
            value: {
              text: 'No risk',
            },
            actions: { items: [] },
          },
          {
            key: {
              text: 'Gender',
            },
            value: {
              text: 'Male',
            },
            actions: { items: [] },
          },
        ],
      })
    })
  })

  describe('with provided options', () => {
    describe('when show borders is set to false', () => {
      it('should add a hide borders class', () => {
        expect(ViewUtils.summaryList([], { showBorders: false })).toEqual({
          classes: 'govuk-summary-list--no-border refer-and-monitor__intervention-summary-list',
          rows: [],
        })
      })
    })
  })

  it('escapes special characters passed iin', () => {
    expect(
      ViewUtils.summaryList([
        {
          key: { text: 'Needs' },
          value: { html: '<ul class="govuk-list"><li>Accommodation&amp;</li>\n<li>Social inclusion</li></ul>' },
          actions: { items: [] },
        },
        {
          key: { text: 'Address' },
          value: {
            html: '<p class="govuk-body">Flat 2</p>\n<p class="govuk-body">27 St James&#39;s Road</p>\n<p class="govuk-body">SY16 1AQ</p>',
          },
          actions: { items: [] },
        },
      ]),
    ).toEqual({
      attributes: undefined,
      classes: 'govuk-summary-list refer-and-monitor__intervention-summary-list',
      rows: [
        {
          key: {
            text: 'Needs',
          },
          value: {
            html: `<ul class="govuk-list"><li>Accommodation&amp;</li>\n<li>Social inclusion</li></ul>`,
          },
          actions: { items: [] },
        },
        {
          key: {
            text: 'Address',
          },
          value: {
            // gitleaks:allow (test fixture address; not a secret)
            html: '<p class="govuk-body">Flat 2</p>\n<p class="govuk-body">27 St James&#39;s Road</p>\n<p class="govuk-body">SY16 1AQ</p>',
          },
          actions: { items: [] },
        },
      ],
    })
  })
})
