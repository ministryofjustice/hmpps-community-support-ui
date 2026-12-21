import { GovukFrontendTaskListItemStatus } from '@govuk-frontend'
import { TaskListStatusDto, TaskListStatusItem } from '@community-support-api'
import PresenterBase from '../../presenter/presenterBase'
import { TaskListViewModel, TaskListContent } from './TaskListViewModel'
import pageRoutes from '../../routes/pageRoutes'

const getStatusTag = (status: TaskListStatusItem): GovukFrontendTaskListItemStatus =>
  status.tag ? { tag: { text: status.statusText, classes: status.tag } } : { text: status.statusText }

const getTaskListStatus = (data: TaskListStatusDto) => {
  return {
    personalDetails: getStatusTag(data.confirmPersonalDetailsStatus),
    riskInformation: getStatusTag(data.checkRiskInformationStatus),
    personNeeds: getStatusTag(data.selectThePersonsNeedsStatus),
    supportNeeds: getStatusTag(data.addAdditionalSupportNeedsStatus),
    contactDetails: getStatusTag(data.contactDetailsStatus.status),
    additionalReferralInformation: getStatusTag(data.addAdditionalInformationStatus),
    selectAnAreaForReferral: getStatusTag(data.selectAnAreaForReferralStatus),
    checkAnswers: getStatusTag(data.checkYourAnswersStatus),
  }
}

export default class TaskListPresenter extends PresenterBase<TaskListViewModel> {
  constructor(private readonly data: TaskListStatusDto) {
    super()
  }

  private buildTaskList(content: TaskListContent) {
    const status = getTaskListStatus(this.data)
    return {
      personalDetails: {
        title: content.personalDetails.title.replace('{{ firstName }}', this.data.refereeName.firstName),
        taskList: {
          items: [
            {
              title: { text: content.personalDetails.subTasks.confirmPersonalDetails.text },
              href: pageRoutes.draftReferral.confirmPersonalDetails.url(),
              status: status.personalDetails,
            },
            {
              title: { text: content.personalDetails.subTasks.checkRiskInformation.text },
              href: pageRoutes.draftReferral.riskSummary.url(),
              status: status.riskInformation,
            },
            {
              title: { text: content.personalDetails.subTasks.addSupportNeeds.text },
              href: pageRoutes.draftReferral.additionalSupportNeeds.url(),
              status: status.supportNeeds,
            },
          ],
        },
      },
      referralInformation: {
        title: content.referralInformation.title,
        taskList: {
          items: [
            {
              title: { text: content.referralInformation.subTasks.selectPersonNeeds.text },
              href: pageRoutes.draftReferral.selectPersonNeeds.url(),
              status: status.personNeeds,
            },
            {
              title: { text: content.referralInformation.subTasks.selectArea.text },
              href: pageRoutes.draftReferral.selectArea.url(),
              status: status.selectAnAreaForReferral,
            },
            {
              title: { text: content.referralInformation.subTasks.additionalReferralInformation.text },
              href: pageRoutes.draftReferral.serviceEndDate.url(),
              status: status.additionalReferralInformation,
            },
          ],
        },
      },
      contactDetails: {
        title: content.contactDetails.title,
        taskList: {
          items: [
            this.data.contactDetailsStatus.isProbationPractitioner
              ? {
                  title: { text: content.contactDetails.subTasks.checkPPDetails.text },
                  href: pageRoutes.draftReferral.checkProbationPractitionerDetails.url(),
                  status: status.contactDetails,
                }
              : {
                  title: { text: content.contactDetails.subTasks.addContactDetails.text },
                  href: pageRoutes.draftReferral.addContactDetails.url(),
                  status: status.contactDetails,
                },
          ],
        },
      },
      checkAnswers: {
        title: content.checkAnswers.title,
        taskList: {
          items: [
            {
              title: { text: content.checkAnswers.subTasks.checkAnswersAndSubmit.text },
              href:
                this.data.checkYourAnswersStatus.statusText === 'Cannot Start Yet'
                  ? undefined
                  : pageRoutes.draftReferral.checkReferralInformation.url(),
              status: status.checkAnswers,
            },
          ],
        },
      },
    }
  }

  buildViewModel(): TaskListViewModel {
    const content = this.globalContent().referral.taskList.page
    return {
      pageTitle: content.pageTitle,
      pageHeader: content.pageHeader.replace(
        '{{ fullName }}',
        `${this.data.refereeName.firstName} ${this.data.refereeName.lastName}`,
      ),
      pageSubHeader: content.pageSubHeader,
      backLink: { href: pageRoutes.draftReferral.findPerson.url() },
      taskListItemsBySection: this.buildTaskList(content.taskList),
    }
  }

  getTemplatePath(): string {
    return 'referral/taskList'
  }
}
