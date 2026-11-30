# ACs

## AC1 – Select Non-contact activity note
Given the Delivery Partner is on the "Note type" page
When the Delivery Partner selects "Non-contact activity note"
And selects "Continue"
Then the "What pathway does this non-contact activity relate to?" page is displayed

## AC2 – Validation when no note type selected
Given the Delivery Partner is on the "Note type" page
And no note type has been selected
When the Delivery Partner selects "Continue"
Then ‘There is a problem’ is displayed above the ‘Note Type’ heading
And the error message "Select the type of note you want to add" is displayed under ‘There is a problem’
And the error message "Select the type of note you want to add" is displayed above the note type options
And the page is not submitted

## AC3 – Display the pathway options
Given the Delivery Partner has selected "Non-contact activity note"
When the "What pathway does this non-contact activity relate to?" page is displayed
Then the following options are displayed:

- Community links
- Housing support
- Jobs and skills support
- Money management
And a "Continue" button is displayed

## AC4 – Select one or more pathway(s)
Given the Delivery Partner is on the "What pathway does this non-contact activity relate to?" page
When the Delivery Partner selects one or more pathway options
And selects "Continue"
Then the "Details of the non-contact activity" page is displayed

## AC5 – Validation when no pathway selected
Given the Delivery Partner is on the "What pathway does this non-contact activity relate to?" page
And no pathway option has been selected
When the Delivery Partner selects "Continue"
Then ‘There is a problem’ is displayed above the ‘What pathway does this non-contact activity relate to?’ heading
And the error message "Select what pathway this activity relates to" is displayed under the ‘There is a problem’
And the error message "Select what pathway this activity relates to" is displayed above the pathway options
And the page is not submitted

## AC6 – Display non-contact activity detail fields
Given the Delivery Partner has completed the pathway selection
When the "Details of the non-contact activity" page is displayed
Then the Delivery Partner is asked "When did this activity take place?"
And a date field is displayed
And the Delivery Partner is asked "How long did it take?"
And an "Hours" field is displayed
And a "Minutes" field is displayed
And an "Activity title" field is displayed
And an "Activity details" field is displayed
And a "Continue" button is displayed

## AC7 – Enter the activity date
Scenario: Enter the activity date manually
   Given the Delivery Partner is on the "Details of the non-contact activity" page
   When the Delivery Partner enters a date in the date field
   Then the date can be entered in the format shown in the hint text

Scenario: Select the activity date using the date picker
   Given the Delivery Partner is on the "Details of the non-contact activity" page
   When the Delivery Partner selects the calendar button
   Then a calendar is displayed
   And the Delivery Partner can select a date

## AC8 – Enter time spent
Given the Delivery Partner is on the "Details of the non-contact activity" page
When the Delivery Partner enters the time spent on the activity
Then the time can be entered using the "Hours" and "Minutes" fields

## AC9 – Enter activity title
Given the Delivery Partner is on the "Details of the non-contact activity" page
When the Delivery Partner enters an activity title
Then the activity title is entered in the ‘Activity title' text box

## AC10 – Validation when Activity title is not entered
Given the Delivery Partner is on the "Details of the non-contact activity" page
And the "Activity title" field is empty
And all other mandatory fields have been correctly completed
When the Delivery Partner selects "Continue"
Then ‘There is a problem’ is displayed above the ‘Details of the non-contact activity’ heading
And the error message "Enter a title for the activity" is displayed under ‘There is a problem’
And the error message "Enter a title for the activity" is displayed below the ‘Activity title’ label and above the ‘Activity title’ text box
And the page is not submitted

## AC11 – Validation where Activity title exceeded 100 characters
Given the Delivery Partner is on the "Details of the non-contact activity" page
And the Activity title contains more than 100 characters
And all other mandatory fields have been correctly completed
When the Delivery Partner selects "Continue"
Then ‘There is a problem’ is displayed above the ‘Details of the non-contact activity’ heading
And the error message "Activity title must be 100 characters or less" is displayed under ‘There is a problem’
And the error message "Activity title must be 100 characters or less" is displayed below the ‘Activity title’ label and above the ‘Activity title’ text box
And the page is not submitted

## AC12 – Enter activity details
Given the Delivery Partner is on the "Details of the non-contact activity" page
When the Delivery Partner enters activity details
Then the activity details is entered in the ‘Activity details' text box

## AC13 – Validation when Activity details are not entered
Given the Delivery Partner is on the "Details of the non-contact activity" page
And the "Activity details" field is empty
And all other mandatory fields have been correctly completed
When the Delivery Partner selects "Continue"
Then ‘There is a problem’ is displayed above the ‘Details of the non-contact activity’ heading
And the error message "Enter the details of the activity" is displayed under ‘There is a problem’
And the error message "Enter the details of the activity" is displayed below the ‘Activity details’ label and above the ‘Activity details’ text box
And the page is not submitted

## AC14 – Display the remaining character count for activity details
Given the Delivery Partner is on the "Details of the non-contact activity" page
Then the character count message ‘You have 12,000 characters remaining’ is displayed below the ‘Activity details’ text box
When the Delivery Partner enters or deletes characters in the ‘Activity details’ text box
Then the number of characters remaining is updated

## AC15 - Validation when activity details exceed 12,000 characters
Given the Delivery Partner is on the ‘Details of the non-contact activity’ page
And the Delivery Partner has entered more than 12,000 characters in the ‘Activity details’ text box
And all other mandatory fields have been correctly completed
When the Delivery Partner selects ‘Continue’
Then ‘There is a problem’ is displayed above the ‘Details of the non-contact activity’ heading
And the error message ‘Activity details must be 12,000 characters or less’ is displayed under ‘There is a problem’
And the error message ‘Activity details must be 12,000 characters or less’ is displayed below the ‘Activity details’ label and above the ‘Activity details’ text box
And the character count message ‘You have XX characters too many’ is displayed below the ‘Activity details’ text box
And the number of characters over the limit updates as the Delivery Partner enters or deletes characters
And the page is not submitted

‘XX’ represents the actual number of characters the Delivery Partner is over the 12,000-character limit.

## AC16 – Continue to Check your answers
Given the Delivery Partner is on the "Details of the non-contact activity" page
And all required questions have been answered
When the Delivery Partner selects "Continue"
Then the "Check your answers" page is displayed

## AC17 – Validation if activity date is not entered or invalid
  Scenario: No activity date entered
    Given the Delivery Partner is on the ‘Details of the non-contact activity’ page
    And no activity date has been entered
    And all other mandatory fields have been correctly completed
    When the Delivery Partner selects ‘Continue’
    Then ‘There is a problem’ is displayed above the ‘Details of the non-contact activity’ heading
    And the error message "Enter or select the date the activity took place" is displayed under the ‘There is a problem’
    And the inline error message "Enter or select the date the activity took place" is displayed above the date field
    And the page is not submitted

Scenario: Invalid activity date entered
    Given the Delivery Partner is on the ‘Details of the non-contact activity’ page
    And the activity date has been entered in an invalid format
    And all other mandatory fields have been correctly completed
    When the Delivery Partner selects ‘Continue’
    Then ‘There is a problem’ is displayed above the ‘Details of the non-contact activity’ heading
    And the error message “Enter a date in the correct format, for example, 17/5/2027” is displayed under the ‘There is a problem’
    And the inline error message “Enter a date in the correct format, for example, 17/5/2027” is displayed above the date field
    And the page is not submitted

## AC18 – Validation if activity date is in the future
Given the Delivery Partner is on the "Details of the non-contact activity" page
And the activity date entered is in the future
And all other mandatory fields have been correctly completed
When the Delivery Partner selects "Continue"
Then ‘There is a problem’ is displayed above the ‘Details of the non-contact activity’ heading
And the error message "Date must be today or in the past" is displayed under ‘There is a problem’
And the inline error message "Date must be today or in the past" is displayed above the date field
And the page is not submitted

## AC19 – Validation if no activity duration is entered
Given the Delivery Partner is on the "Details of the non-contact activity" page
And no activity duration has been entered
And all other mandatory fields have been correctly completed
When the Delivery Partner selects "Continue"
Then ‘There is a problem’ is displayed above the ‘Details of the non-contact activity’ heading
And the error message "Enter how long it took” is displayed under ‘There is a problem’
And the error message "Enter how long it took” is displayed below the ‘How long did it take?’ label and above the ‘Hours’ and ‘Minutes’ fields
And the page is not submitted


AC20 - Validation Activity duration entries
Scenario: Hours contains an invalid value
  Given the Delivery Partner is on the "Details of the non-contact activity" page
  And enters a value in "Hours" that contains anything other than numbers
  And all other mandatory fields have been correctly completed
  When the Delivery Partner selects "Continue"
  Then ‘There is a problem’ is displayed above the ‘Details of the non-contact activity’ heading
  And the error message "Hours must only include numbers 0 to 9” is displayed under ‘There is a problem’
  And the inline error message "Hours must only include numbers 0 to 9” is displayed below the ‘How long did it take?’ label and above the ‘Hours’ and ‘Minutes’ fields
  And the page is not submitted

## Scenario: Hours exceeds the maximum value
  Given the Delivery Partner is on the "Details of the non-contact activity" page
  And enters a value greater than 99 in "Hours"
  And all other mandatory fields have been correctly completed
  When the Delivery Partner selects "Continue"
  Then ‘There is a problem’ is displayed above the ‘Details of the non-contact activity’ heading
  And the error message "Hours must be 99 or less” is displayed under ‘There is a problem’
  And the inline error message "Hours must be 99 or less”  is displayed under the ‘How long did it take?’ label
  And the page is not submitted

Scenario: Minutes contains an invalid value
  Given the Delivery Partner is on the "Details of the non-contact activity" page
  And enters a value in "Minutes" that contains anything other than numbers
  And all other mandatory fields have been correctly completed
  When the Delivery Partner selects "Continue"
  Then ‘There is a problem’ is displayed above the ‘Details of the non-contact activity’ heading
  And the error message "Minutes must only include numbers 0 to 9” is displayed under ‘There is a problem’
  And the inline error message “Minutes must only include numbers 0 to 9”  is displayed under the ‘How long did it take?’ label
  And the page is not submitted

Scenario: Minutes exceeds the maximum value
  Given the Delivery Partner is on the "Details of the non-contact activity" page
  And enters a value greater than 59 in "Minutes"
  And all other mandatory fields have been correctly completed
  When the Delivery Partner selects "Continue"
  Then ‘There is a problem’ is displayed above the ‘Details of the non-contact activity’ heading
  And the error message "Minutes must be 59 or less” is displayed under ‘There is a problem’
  And the inline error message "Minutes must be 59 or less”  is displayed under the ‘How long did it take?’ label
  And the page is not submitted

AC21 - Enter either Hours or Minutes
Scenario: Only Hours is entered
  Given the Delivery Partner is on the "Details of the non-contact activity" page
  And enters a valid value in "Hours"
  And leaves "Minutes" empty
  And completes the other required information
  When the Delivery Partner selects "Continue"
  Then the "Check your answers" page is displayed

Scenario: Only Minutes is entered
  Given the Delivery Partner is on the "Details of the non-contact activity" page
  And leaves "Hours" empty
  And enters a valid value in "Minutes"
  And completes the other required information
  When the Delivery Partner selects "Continue"
  Then the "Check your answers" page is displayed

AC22 – Review non-contact activity before submission
Given the Delivery Partner has entered valid non-contact activity information
When the "Check your answers" page is displayed
Then the Delivery Partner can review:
- Note type
- Related pathways
- Date
- How long it took
- Activity title
- Activity details
And the information displayed matches the information previously entered
And a ‘Change' link is available for each editable section
And a 'Submit’ button is displayed

AC23 – Display non-contact activity information in the required format
Scenario: Display a single related pathway
  Given the Delivery Partner selected one pathway for the non-contact activity
  When the ‘Check your answers’ page is displayed
  Then the label ‘Related pathway’ is displayed
  And the selected pathway is displayed

Scenario: Display multiple related pathways
  Given the Delivery Partner selected more than one pathway for the non-contact activity
  When the ‘Check your answers’ page is displayed
  Then the label ‘Related pathways’ is displayed
  And the selected pathways are displayed

Scenario: Display the activity date
  Given the Delivery Partner entered or selected an activity date
  When the ‘Check your answers’ page is displayed
  Then the activity date is displayed in the format ‘[full day] [DD] [full month] YYYY’

Scenario: Display the activity duration
   Given the Delivery Partner entered the activity duration
   When the ‘Check your answers’ page is displayed
   Then the duration is displayed using:

        ‘hour’ when the value is 1

        ‘hours’ when the value is more than 1

        ‘minute’ when the value is 1

        ‘minutes’ when the value is more than 1

AC24 – Change Note type from non-contact activity to case note
Given the Delivery Partner is on the ‘Check your answers’ page
And ‘Details of the non-contact activity’ is displayed
When the Delivery Partner  selects ‘Change’ for Note Type
Then the ‘Note type’ page is displayed
And ‘Non-contact activity note’ is shown as the previously selected option
When the Delivery Partner selects case note
And selects ‘Continue’
Then the ‘What pathway does this case note relate to?’ page in the case note journey is displayed
And they continue to answer the questions in the case note journey

## AC25 – Change link for Related pathway selected on Check your answer page
Given the Delivery Partner is on the ‘Check your answers’ page
When the Delivery Partner selects ‘Change’ for Related pathways
Then the ‘What pathway does this non-contact activity relate to?’ page is displayed
And the previously selected pathway or pathways are shown
When the Delivery Partner updates the selected pathway or pathways
And selects ‘Continue’
Then the ‘Check your answers’ page is displayed
And the updated pathway or pathways are displayed
And the previously selected pathway or pathways are no longer displayed

## AC26 – Change non-contact activity information before submitting
Given the Delivery Partner is on the ‘Check your answers’ page
And ‘Details of the non-contact activity’ is displayed
When the Delivery Partner selects ‘Change’ for either:
Date
How long it took
Activity title
Activity details
Then the ‘Details of the non-contact activity’ page is displayed
And the information previously entered is displayed
When the Delivery Partner updates the information
And selects ‘Continue’
Then the ‘Check your answers’ page is displayed
And any changes are reflected

## AC27: Retain information when navigating back
Given the Delivery Partner has entered or selected information during the non-contact journey
When the Delivery Partner uses “Back” to return from:
‘Check your answers’ to ‘Details of the non-contact activity’
‘Details of the non-contact activity’ to ‘What pathway does this non-contact activity relate to?’
‘What pathway does this non-contact activity relate to? ’to ‘Note type’
Then the information previously entered or selected on the page the Delivery Partner returns to is retained
When the Delivery Partner selects “Back” from the ‘Note type’ page
Then the ‘Notes’ page is displayed

## AC28 – Successfully create a non-contact activity
Given the Delivery Partner is on the "Check your answers" page
When the Delivery Partner selects "Submit"
Then the non-contact activity is created
And the Delivery Partner is returned to the Notes page on the Notes tab
And the confirmation message ‘You added a non-contact activity note’ is displayed
And a ‘Dismiss’ link is displayed to the right of ‘You added a non-contact activity note’
And the ‘Add a note’ button is displayed
And the newly created non-contact activity is displayed in the list of notes


| Field    | Validation                          | Error Message                                                          | done |
| -------- | ----------------------------------- | ---------------------------------------------------------------------- | ---- |
| Date     | Empty                               | Enter or select the date the activity took place                       | ✓    |
| Date     | Invalid format                      | Enter a date in the correct format, for example, 17/5/2027             | ❌    |
| Date     | Future date                         | Date must be today or in the past                                      | ❌    |
| Duration | (Hours + Minutes)                   | Both empty	Enter how long it took                                      | ❌    |
| Hours    | Contains non-numeric characters     | Hours must only include numbers 0 to 9                                 | ❌    |
| Hours    | Greater than 99                     | Hours must be 99 or less                                               | ❌    |
| Minutes  | Contains non-numeric characters     | Minutes must only include numbers 0 to 9                               | ❌    |
| Minutes  | Greater than 59                     | Minutes must be 59 or less                                             | ❌    |
| Activity | title                               | Empty	Enter a title for the activity                                   | ❌    |
| Activity | title                               | More than 100 characters	Activity title must be 100 characters or less | ❌    |
| Activity | details	Empty                       | Enter the details of the activity                                      | ❌    |
| Activity | details	More than 12,000 characters | Activity details must be 12,000 characters or less                     | ❌    |
