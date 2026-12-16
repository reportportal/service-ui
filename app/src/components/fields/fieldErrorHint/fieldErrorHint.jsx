/*
 * Copyright 2019 EPAM Systems
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { cloneElement, Component } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames/bind';
import { injectIntl, defineMessages } from 'react-intl';
import {
  REGISTRATION_NAME_MIN_LENGTH,
  REGISTRATION_NAME_MAX_LENGTH,
} from 'common/constants/validation';
import { messages as inviteMessages } from 'common/constants/localization/invitationsLocalization';
import styles from './fieldErrorHint.scss';

const cx = classNames.bind(styles);

const messages = {
  ...defineMessages({
    loginHint: {
      id: 'RegistrationForm.loginHint',
      defaultMessage: 'Email is incorrect. Please enter correct email',
    },
    nameHint: {
      id: 'RegistrationForm.nameHint',
      defaultMessage:
        'Full name may contain {minLength}-{maxLength} characters, using only Latin letters, numbers, spaces, dots, hyphens, underscores, and apostrophes.',
    },
    emailCreateUserHint: {
      id: 'CreateUserModal.emailCreateUserHint',
      defaultMessage: 'Email is incorrect. Please enter correct email',
    },
    oldPasswordHint: {
      id: 'RegistrationForm.oldPasswordHint',
      defaultMessage:
        'Password should contain at least 4 characters; a special symbol; upper-case (A - Z); lower-case',
    },
    emailHint: {
      id: 'Common.validation.email',
      defaultMessage: 'Email is incorrect. Please enter correct email.',
    },
    confirmPasswordHint: {
      id: 'RegistrationForm.confirmPasswordHint',
      defaultMessage: 'The passwords you entered do not match. Please try again.',
    },
    filterNameError: {
      id: 'FiltersPage.filterNameLength',
      defaultMessage: 'Filter name length should have size from 3 to 128 characters.',
    },
    filterNameDuplicateHint: {
      id: 'FiltersPage.filterNameDuplicateHint',
      defaultMessage: 'Filter with the same name already exists in this project.',
    },
    launchNameHint: {
      id: 'LaunchMergeModal.launchNameHint',
      defaultMessage: 'Launch name should have size from 1 to 256.',
    },
    launchDescriptionHint: {
      id: 'LaunchMergeModal.launchDescriptionHint',
      defaultMessage: 'Description should have size not more than 2048 symbols.',
    },
    testCaseDescriptionHint: {
      id: 'DescriptionModal.testCaseDescriptionHint',
      defaultMessage: 'Description should have size not more than 1000 symbols.',
    },
    dashboardNameHint: {
      id: 'AddEditDashboard.dashboardNameHint',
      defaultMessage: 'Dashboard name should have size  from 3 to 128.',
    },
    dashboardNameExistsHint: {
      id: 'AddEditDashboard.dashboardNameExistsHint',
      defaultMessage: 'This name is already in use.',
    },
    testPlanNameExistsHint: {
      id: 'CreateTestPlanModal.testPlanNameExistsHint',
      defaultMessage: 'A test plan with this name already exists in this milestone',
    },
    dashboardNameSearchHint: {
      id: 'SearchDashboardForm.dashboardNameSearchHint',
      defaultMessage: 'Dashboard name should have size from 3 to 128',
    },
    minShouldMatchHint: {
      id: 'AccuracyFormBlock.minShouldMatchHint',
      defaultMessage: 'The parameter should have value from 50 to 100',
    },
    searchLogsMinShouldMatch: {
      id: 'AccuracyFormBlock.searchLogsMinShouldMatch',
      defaultMessage: 'The parameter should have value from 0 to 100',
    },
    profilePassword: {
      id: 'ChangePasswordModal.profilePassword',
      defaultMessage: 'Password should have size from 4 to 256 symbols',
    },
    profileConfirmPassword: {
      id: 'ChangePasswordModal.profileConfirmPassword',
      defaultMessage: 'Passwords do not match',
    },
    profileUserName: {
      id: 'ChangePasswordModal.profileUserName',
      defaultMessage:
        'Full name should have size from 3 to 256 symbols, latin, cyrillic, numeric characters, hyphen, underscore, dot, space.',
    },
    profileEmail: {
      id: 'ChangePasswordModal.profileEmail',
      defaultMessage: 'Email is incorrect.',
    },
    itemNameEntityHint: {
      id: 'LaunchLevelEntities.itemNameEntityHint',
      defaultMessage: 'At least 3 symbols required',
    },
    launchNumericEntityHint: {
      id: 'LaunchLevelEntities.launchNumberEntityHint',
      defaultMessage: 'This filter accepts only digits',
    },
    descriptionEntityHint: {
      id: 'LaunchLevelEntities.descriptionEntityHint',
      defaultMessage: 'Description should have size from 1 to 256',
    },
    descriptionStepLevelEntityHint: {
      id: 'LaunchLevelEntities.descriptionStepLevelEntityHint',
      defaultMessage: 'Description should have size from 1 to 256',
    },
    demoDataPostfixHint: {
      id: 'DemoDataTabForm.demoDataPostfixHint',
      defaultMessage: 'Postfix should have size from 1 to 90',
    },
    recipientsHint: {
      id: 'AddEditNotificationCaseModal.recipientsHint',
      defaultMessage: 'Please enter existent user name on your project or valid email',
    },
    ruleNameHint: {
      id: 'AddEditNotificationModal.ruleNameHint',
      defaultMessage: "Field is required. Rule name should have size from '1' to '55' characters",
    },
    launchesHint: {
      id: 'AddEditNotificationCaseModal.launchesHint',
      defaultMessage: 'Launch name should have size from 1 to 256',
    },
    urlHint: {
      id: 'LinkIssueModal.urlHint',
      defaultMessage: 'Link should match a valid website address',
    },
    issueIdHint: {
      id: 'LinkIssueModal.issueIdHint',
      defaultMessage: 'Issue ID should have size from 1 to 128',
    },
    requirementsLinkHint: {
      id: 'Common.requirementsLinkHint',
      defaultMessage: 'Please enter a valid URL using the format: https://example.com.',
    },
    requiredFieldHint: {
      id: 'Common.requiredFieldHint',
      defaultMessage: 'Field is required',
    },
    githubOrganizationNameHint: {
      id: 'GithubFormFields.organizationNameHint',
      defaultMessage: 'Organization name may contain only Latin, numeric characters and hyphen',
    },
    requiredFieldWithPeriodHint: {
      id: 'Common.requiredFieldWithPeriodHint',
      defaultMessage: 'Field is required.',
    },
    shortRequiredFieldHint: {
      id: 'Common.shortRequiredFieldHint',
      defaultMessage: 'Field is required',
    },
    attributeKeyLengthHint: {
      id: 'AttributeEditor.attributeKeyLengthHint',
      defaultMessage: 'Key should have size from 1 to 512 symbols',
    },
    attributeValueLengthHint: {
      id: 'AttributeEditor.attributeValueLengthHint',
      defaultMessage: 'Value should have size not more than 512 symbols',
    },
    uniqueAttributeKeyHint: {
      id: 'AttributeEditor.uniqueAttributeKeyHint',
      defaultMessage: 'Attribute key should be unique',
    },
    defectLongNameHint: {
      id: 'DefectTypesTab.defectLongNameHint',
      defaultMessage: "Defect Type name should have size from '3' to '55' characters",
    },
    defectShortNameHint: {
      id: 'DefectTypesTab.defectShortNameHint',
      defaultMessage: "Defect Type abbreviation should have size from '1' to '4' characters",
    },
    projectNamePatternHint: {
      id: 'ProjectsPage.projectNamePatternHint',
      defaultMessage:
        'Project name may contain only Latin, numeric characters, hyphen, underscore, dot. Space is permitted',
    },
    projectNameLengthHint: {
      id: 'ProjectsPage.projectNameLengthHint',
      defaultMessage: "Project name should have size from '3' to '60' characters",
    },
    projectDuplicateHint: {
      id: 'ProjectsPage.projectDuplicateHint',
      defaultMessage: 'Project with the same name already exists in this organization',
    },
    organizationNameLengthHint: {
      id: 'OrganizationsPage.organizationNameLengthHint',
      defaultMessage: "Organization name should have size from '3' to '60' characters",
    },
    organizationNamePatternHint: {
      id: 'OrganizationsPage.organizationNamePatternHint',
      defaultMessage:
        'Organization name may contain only Latin, numeric characters, hyphen, underscore, apostrophe, dot. Space is permitted',
    },
    btsIntegrationNameHint: {
      id: 'BtsCommonMessages.btsIntegrationNameHint',
      defaultMessage: 'Integration name should have size from 1 to 55 characters',
    },
    btsUrlHint: {
      id: 'BtsCommonMessages.btsUrlHint',
      defaultMessage: 'Please provide a valid BTS link',
    },
    btsProjectKeyHint: {
      id: 'BtsCommonMessages.btsProjectKeyHint',
      defaultMessage: 'Project key should have size from 1 to 55',
    },
    btsBoardIdHint: {
      id: 'BtsCommonMessages.btsBoardIdHint',
      defaultMessage: 'Board ID should have size from 1 to 55 characters',
    },
    btsProjectIdHint: {
      id: 'BtsCommonMessages.btsProjectIdHint',
      defaultMessage: 'Project ID should have size from 1 to 55',
    },
    btsUserNameHint: {
      id: 'BtsCommonMessages.btsUserNameHint',
      defaultMessage: 'Username should have size from 1 to 55',
    },
    btsPasswordHint: {
      id: 'BtsCommonMessages.btsPasswordHint',
      defaultMessage: 'Password should have size from 1 to 512',
    },
    portFieldHint: {
      id: 'EmailFormFields.portFieldHint',
      defaultMessage: "Only numbers from '1' to '65535' are possible.",
    },
    emailPasswordRequiredOnTargetChangeHint: {
      id: 'EmailFormFields.passwordRequiredOnTargetChangeHint',
      defaultMessage:
        'Enter the password again: the stored one cannot be kept when the host, port or protocol changes.',
    },
    ldapManagerPasswordRequiredOnUrlChangeHint: {
      id: 'LdapFormFields.managerPasswordRequiredOnUrlChangeHint',
      defaultMessage:
        'Enter the manager password again: the stored one cannot be kept when the server URL changes.',
    },
    ldapPasswordAttributeRequiredOnUrlChangeHint: {
      id: 'LdapFormFields.passwordAttributeRequiredOnUrlChangeHint',
      defaultMessage:
        'Enter the password attribute again: the stored one cannot be kept when the server URL changes.',
    },
    patternNameLengthHint: {
      id: 'PatternAnalysis.patternNameLengthHint',
      defaultMessage: 'Pattern name should have size from 1 to 55',
    },
    patternNameDuplicateHint: {
      id: 'PatternAnalysis.patternNameDuplicateHint',
      defaultMessage: 'Pattern with the same name already exists in the project',
    },
    ruleNameDuplicateHint: {
      id: 'Notifications.ruleNameDuplicateHint',
      defaultMessage: 'Rule with the same name already exists for this communication channel',
    },
    footerLinkNameLengthHint: {
      id: 'FooterLink.footerLinkNameLengthHint',
      defaultMessage: "Link name should have a size from '3' to 30' characters",
    },
    footerLinkNameDuplicateHint: {
      id: 'FooterLink.footerLinkNameDuplicateHint',
      defaultMessage: 'Link with the same name already exists',
    },
    footerLinkURLDuplicateHint: {
      id: 'FooterLink.footerLinkURLDuplicateHint',
      defaultMessage: 'Link with the same URL or Email already exists',
    },
    footerLinkUrlHint: {
      id: 'FooterLink.footerLinkUrlHint',
      defaultMessage: 'Please provide a valid URL or Email',
    },
    footerLinkURLLengthHint: {
      id: 'FooterLink.footerLinkURLLengthHint',
      defaultMessage: 'URL or Email should have size not more than 1024 symbols',
    },
    customColumnsDuplicationHint: {
      id: 'ProductStatusControls.customColumnsDuplicationHint',
      defaultMessage: 'Duplicated column names are prohibited',
    },
    booleanFieldHint: {
      id: 'PostIssueModal.booleanFieldHint',
      defaultMessage: 'This field must have only true/false values',
    },
    doubleFieldHint: {
      id: 'PostIssueModal.doubleFieldHint',
      defaultMessage: "This field must be of 'double' type",
    },
    membersSearchHint: {
      id: 'MembersPageToolbar.membersSearchHint',
      defaultMessage: 'Member name must not be empty',
    },
    descriptionHint: {
      id: 'EditItemModal.descriptionHint',
      defaultMessage: "Description should have size from '0' to '2048' symbols",
    },
    apiKeyNameWrongSizeHint: {
      id: 'GenerateApiKeyModal.apiKeyNameWrongSizeHint',
      defaultMessage: 'API Key name should have size from 1 to 40 characters',
    },
    apiKeyNameUniqueHint: {
      id: 'GenerateApiKeyModal.apiKeyNameUniqueHint',
      defaultMessage: 'API Key with the same name already exists',
    },
    apiKeyNameShouldMatch: {
      id: 'GenerateApiKeyModal.apiKeyNameShouldMatch',
      defaultMessage: 'Enter a valid API key: use letters, numbers, -, ., _, ~, /, +',
    },
    deleteAccountReasonSizeHint: {
      id: 'DeleteAccountFeedbackModal.deleteAccountReasonSizeHint',
      defaultMessage: 'The field should have size not more than 128 symbols.',
    },
    keywordMatcherHint: {
      id: 'DeleteProjectModal.keywordMatcherHint',
      defaultMessage: 'The entered text does not match the required keyword',
    },
    emailInviteUserHint: {
      id: 'CreateUserModal.emailInviteUserHint',
      defaultMessage: 'Please enter a valid email',
    },
    projectVersionLengthHint: {
      id: 'ListOfVersionsPage.projectVersionLengthHint',
      defaultMessage: 'Name must not exceed 60 characters',
    },
    enteredTextDoesNotMatchKeyword: {
      id: 'ProductVersionPage.enteredTextDoesNotMatch',
      defaultMessage: 'The entered text does not match the required keyword',
    },
    logTypeNameAlreadyExistsHint: {
      id: 'LogTypeModal.logTypeNameAlreadyExistsHint',
      defaultMessage: 'Log type with the same name already exists on the project',
    },
    logTypeLevelAlreadyExistsHint: {
      id: 'LogTypeModal.logTypeLevelAlreadyExistsHint',
      defaultMessage: 'Log type with the same level already exists on the project',
    },
    logTypeNameInvalidHint: {
      id: 'LogTypeModal.logTypeNameInvalidHint',
      defaultMessage:
        'Log type name may contain only Latin, numeric characters, space (from 3 to 16 symbols)',
    },
    logTypeLevelInvalidHint: {
      id: 'LogTypeModal.logTypeLevelInvalidHint',
      defaultMessage: 'Log level should be a number from 1 to 59999',
    },
  }),
  duplicationOrganization: inviteMessages.duplicationOrganization,
};

const MESSAGE_VALUES = {
  nameHint: {
    minLength: REGISTRATION_NAME_MIN_LENGTH,
    maxLength: REGISTRATION_NAME_MAX_LENGTH,
  },
};

@injectIntl
export class FieldErrorHint extends Component {
  static propTypes = {
    intl: PropTypes.object,
    hintType: PropTypes.string,
    children: PropTypes.node,
    error: PropTypes.string,
    active: PropTypes.bool,
    staticHint: PropTypes.bool,
    widthContent: PropTypes.bool,
    darkView: PropTypes.bool,
    provideHint: PropTypes.bool,
    errorsWithHint: PropTypes.arrayOf(PropTypes.string),
    touched: PropTypes.bool,
    suppressError: PropTypes.bool,
    dataAutomationId: PropTypes.string,
    className: PropTypes.string,
  };

  static defaultProps = {
    intl: {},
    hintType: 'bottom',
    children: null,
    error: '',
    active: false,
    staticHint: false,
    widthContent: false,
    darkView: false,
    provideHint: true,
    errorsWithHint: [],
    touched: false,
    suppressError: false,
    dataAutomationId: '',
    className: '',
  };

  isHintVisible = () => {
    const { error, active, staticHint } = this.props;
    if (staticHint) {
      return !!error;
    }

    return !!error && active;
  };

  render() {
    const {
      hintType,
      children,
      intl,
      error,
      active,
      staticHint,
      widthContent,
      darkView,
      provideHint,
      errorsWithHint,
      dataAutomationId,
      className,
      suppressError,
      ...rest
    } = this.props;
    const showHintWithError = errorsWithHint.includes(error);
    const classes = cx('field-error-hint', `type-${hintType}`, className);
    const formattedError =
      error && messages[error]
        ? intl.formatMessage(messages[error], MESSAGE_VALUES[error] || {})
        : error;

    return (
      <div className={classes} data-automation-id={dataAutomationId}>
        {children &&
          cloneElement(children, {
            error: suppressError ? undefined : formattedError,
            active,
            showHintWithError,
            ...rest,
            onChange: (...args) => {
              if (typeof rest.onChange === 'function') {
                rest.onChange(...args);
              }
              if (typeof children.props.onChange === 'function') {
                children.props.onChange(...args);
              }
            },
            onBlur: (...args) => {
              if (typeof rest.onBlur === 'function') {
                rest.onBlur(...args);
              }
              if (typeof children.props.onBlur === 'function') {
                children.props.onBlur(...args);
              }
            },
          })}
        {provideHint && (
          <div
            className={cx('hint', `type-${hintType}`, {
              'static-hint': staticHint,
              visible: this.isHintVisible(),
            })}
          >
            <div
              className={cx('hint-content', `type-${hintType}`, {
                'static-hint': staticHint,
                'width-content': widthContent,
                'dark-view': darkView,
              })}
            >
              {error && messages[error]
                ? intl.formatMessage(messages[error], MESSAGE_VALUES[error] || {})
                : error}
            </div>
          </div>
        )}
      </div>
    );
  }
}
