/*
 * Copyright 2026 EPAM Systems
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

import React, { PureComponent } from 'react';
import PropTypes from 'prop-types';
import { CSSTransition, TransitionGroup } from 'react-transition-group';
import classNames from 'classnames/bind';
import { connect } from 'react-redux';
import { hideNotification } from 'controllers/notification';
import { SystemAlert } from '@reportportal/ui-kit';
import Parser from 'html-react-parser';
import DOMPurify from 'dompurify';
import { defineMessages, injectIntl } from 'react-intl';
import styles from './notificationList.scss';

const cx = classNames.bind(styles);

const NOTIFICATION_PORTAL_ATTR = 'data-notification-portal';

export const notificationMessages = defineMessages({
  successLogin: { id: 'NotificationItem.successLogin', defaultMessage: 'Signed in successfully' },
  failureDefault: {
    id: 'NotificationItem.failureDefault',
    defaultMessage: 'An error occurred while connecting to server: {error}',
  },
  loginAddressLocked: {
    id: 'NotificationItem.loginAddressLocked',
    defaultMessage:
      'An error occurred while connecting to server: Address is locked due to several incorrect login attempts',
  },
  infoLogout: { id: 'NotificationItem.infoLogout', defaultMessage: 'You have been logged out' },
  assignSuccess: {
    id: 'ProjectsPage.assignSuccess',
    defaultMessage: 'You have been assigned to the project',
  },
  assignError: {
    id: 'ProjectsPage.assignError',
    defaultMessage: 'An error occurred during assigning to the project',
  },
  unassignSuccess: {
    id: 'Assignment.unassignSuccess',
    defaultMessage: 'User {name} has been unassigned successfully',
  },
  unassignProjectError: {
    id: 'Assignment.unassignProjectError',
    defaultMessage: 'An error occurred during unassigning from the project',
  },
  changeProjectRoleSuccess: {
    id: 'Assignment.changeProjectRoleSuccess',
    defaultMessage: 'User {name} role has been changed successfully',
  },
  changeProjectRoleError: {
    id: 'Assignment.changeProjectRoleError',
    defaultMessage: 'An error occurred during changing the user role',
  },
  assignToOrganizationSuccess: {
    id: 'OrganizationsPage.assignToOrganizationSuccess',
    defaultMessage: 'User {name} has been assigned successfully',
  },
  assignToOrganizationError: {
    id: 'OrganizationsPage.assignToOrganizationError',
    defaultMessage: 'An error occurred during assigning to the organization',
  },
  unassignOrganizationError: {
    id: 'Assignment.unassignOrganizationError',
    defaultMessage: 'An error occurred during unassigning from the organization',
  },
  assignmentUpdatedSuccess: {
    id: 'Assignment.assignmentUpdatedSuccess',
    defaultMessage: 'Assignment of {name} has been updated successfully',
  },
  assignToProjectSuccess: {
    id: 'Assignment.assignToProjectSuccess',
    defaultMessage: 'User has been assigned successfully',
  },
  assignToProjectError: {
    id: 'Assignment.assignToProjectError',
    defaultMessage: 'An error occurred while assigning to the project',
  },
  updateAssignmentsError: {
    id: 'Assignment.updateAssignmentsError',
    defaultMessage: 'An error occurred while updating assignments',
  },
  deleteError: {
    id: 'ProjectsPage.deleteError',
    defaultMessage: 'An error occurred during deleting the project',
  },
  deleteProjectSuccess: {
    id: 'ProjectsPage.deleteProjectSuccess',
    defaultMessage: "The project ''{name}'' has been successfully deleted",
  },
  deleteOrganizationError: {
    id: 'OrganizationsPage.deleteOrganizationError',
    defaultMessage: 'An error occurred during deleting the organization',
  },
  deleteOrganizationSuccess: {
    id: 'OrganizationsPage.deleteOrganizationSuccess',
    defaultMessage: 'The organization has been deleted successfully',
  },
  updateProjectSuccess: {
    id: 'ProjectsPage.updateProjectSuccess',
    defaultMessage: 'The project has been updated successfully',
  },
  addDefectTypeSuccess: {
    id: 'Project.addDefectTypeSuccess',
    defaultMessage: 'Defect Type has been successfully created',
  },
  updateDefectTypeSuccess: {
    id: 'Project.updateDefectTypeSuccess',
    defaultMessage: 'Defect Type has been successfully updated',
  },
  deleteDefectTypeSuccess: {
    id: 'Project.deleteDefectTypeSuccess',
    defaultMessage: 'Defect Type has been deleted successfully',
  },
  updateProjectNotificationsConfigurationSuccess: {
    id: 'NotificationsTab.updateProjectNotificationsConfigurationSuccess',
    defaultMessage: 'Notification settings were successfully updated!',
  },
  addProjectSuccess: {
    id: 'ProjectsPage.addProjectSuccess',
    defaultMessage: "The project ''{name}'' was successfully created",
  },
  projectExists: {
    id: 'ProjectsPage.projectExists',
    defaultMessage: "Project with the same name ''{name}'' already exists in this organization",
  },
  createOrganizationSuccess: {
    id: 'OrganizationsPage.createOrganizationSuccess',
    defaultMessage: 'The organization has been created successfully',
  },
  organizationExists: {
    id: 'OrganizationsPage.organizationExists',
    defaultMessage: 'An organization with the same name or slug already exists in the instance',
  },
  resetToGlobalSuccess: {
    id: 'InstancesSection.resetToGlobalSuccess',
    defaultMessage: 'Global integrations successfully applied',
  },
  addIntegrationSuccess: {
    id: 'InstancesSection.addIntegrationSuccess',
    defaultMessage: 'Integration has been created successfully',
  },
  removePluginSuccess: {
    id: 'InstancesSection.removePluginSuccess',
    defaultMessage: 'Plugin has been uninstalled successfully',
  },
  // Short and with no sub-text, because it is transient — anything that has to be read belongs on
  // the page the admin is about to land on, not in an alert that dismisses itself.
  pluginUploaded: {
    id: 'UploadPluginModal.pluginUploaded',
    defaultMessage: 'Plugin uploaded',
  },
  // Names the version, because install, update and rollback are the same request and only the
  // version says which of the three just happened.
  marketplacePluginInstalled: {
    id: 'PluginsCatalog.marketplacePluginInstalled',
    defaultMessage: 'Version {version} is now active. The plugin is in Installed plugins.',
  },
  // The one confirmation of a save — there is no inline message under the card. It says that the
  // key is checked at install rather than at save, at the moment the admin would otherwise assume
  // the job is finished.
  updateMarketplaceLicenceSuccess: {
    id: 'MarketplaceLicence.updateSuccess',
    defaultMessage:
      'License has been successfully added. You can now install premium plugins — the license is checked the first time you do.',
  },
  removeMarketplaceLicenceSuccess: {
    id: 'MarketplaceLicence.removeSuccess',
    defaultMessage: 'License has been successfully removed.',
  },
  // only when the server's answer carried no message of its own
  updateMarketplaceLicenceFailed: {
    id: 'MarketplaceLicence.updateFailed',
    defaultMessage: 'License could not be saved. Please try again.',
  },
  removeMarketplaceLicenceFailed: {
    id: 'MarketplaceLicence.removeFailed',
    defaultMessage: 'License could not be removed. Please try again.',
  },
  // the endpoint refuses these bodies outright, so the operator is told what is wrong with the
  // request rather than that a request failed
  marketplaceInstallVersionUnknown: {
    id: 'MarketplaceInstall.versionUnknown',
    defaultMessage:
      'This plugin cannot be installed: the registry did not state which version to install',
  },
  marketplaceLicenceRefused: {
    id: 'MarketplaceLicence.refused',
    defaultMessage:
      'Enter both a customer ID and a licence key, neither blank and each within the length the registry accepts',
  },
  // One per failure the registry names, because the next move differs in every case: renew the
  // licence, pick another version, upload a jar, or simply wait. Which one is shown is decided in
  // controllers/plugins from the error code, so these ids are part of that contract.
  marketplaceInstallLicenceRejected: {
    id: 'MarketplaceInstall.licenceRejected',
    defaultMessage:
      'The marketplace rejected the license on this instance, so nothing was installed. Check the license key in the instance Settings.',
  },
  marketplaceInstallVersionBlocked: {
    id: 'MarketplaceInstall.versionBlocked',
    defaultMessage:
      "This version is blocked and can't be installed. Choose another version, or upload a .jar you already have manually.",
  },
  marketplaceInstallPluginRemoved: {
    id: 'MarketplaceInstall.pluginRemoved',
    defaultMessage:
      'This plugin was removed from the marketplace, so nothing was installed. The only way to install it now is by uploading a .jar file.',
  },
  marketplaceInstallRegistryUnreachable: {
    id: 'MarketplaceInstall.registryUnreachable',
    defaultMessage:
      "Can't connect to the plugin marketplace. Installed plugins keep running, but nothing can be installed until the connection returns.",
  },
  marketplaceInstallDownloadFailed: {
    id: 'MarketplaceInstall.downloadFailed',
    defaultMessage:
      "Couldn't install the plugin. The download did not complete, so nothing was installed and the instance is unchanged. Try again in a few minutes.",
  },
  marketplaceInstallIncompatible: {
    id: 'MarketplaceInstall.incompatible',
    defaultMessage:
      "This version doesn't run on the ReportPortal release this instance uses, so nothing was installed. Choose a version that supports it.",
  },
  // Refused rather than guessed: either the instance cannot say which ReportPortal release it runs,
  // or the version declares a range that will not parse. Both are the instance's problem rather than
  // the plugin's, so this points at the instance instead of offering another version.
  marketplaceInstallCompatibilityUnknown: {
    id: 'MarketplaceInstall.compatibilityUnknown',
    defaultMessage:
      'Compatibility could not be checked, so nothing was installed. Ask an administrator to confirm which ReportPortal release this instance reports.',
  },
  updateIntegrationSuccess: {
    id: 'IntegrationSettingsContainer.updateIntegrationSuccess',
    defaultMessage: 'Integration has been updated successfully',
  },
  removeIntegrationSuccess: {
    id: 'ConnectionSection.removeIntegrationSuccess',
    defaultMessage: 'Integration has been deleted successfully',
  },
  addDashboardSuccess: {
    id: 'DashboardPage.addDashboardSuccess',
    defaultMessage: 'Dashboard has been created successfully.',
  },
  updateDashboardSuccess: {
    id: 'DashboardPage.updateDashboardSuccess',
    defaultMessage: 'Dashboard has been updated successfully',
  },
  deleteDashboardSuccess: {
    id: 'DashboardPage.deleteDashboardSuccess',
    defaultMessage: 'Dashboard has been deleted',
  },
  addPreconfigDashboardError: {
    id: 'DashboardPage.addPreconfigDashboardError',
    defaultMessage: "Dashboard can't be created. Please check the pasted configuration.",
  },
  updateDashboardLockedSuccess: {
    id: 'DashboardPage.updateDashboardLockedSuccess',
    defaultMessage: 'Dashboard lock status has been changed successfully',
  },
  duplicateDashboardSuccess: {
    id: 'Notifications.duplicateDashboardSuccess',
    defaultMessage: 'Dashboard has been duplicated successfully',
  },
  dashboardConfigurationCopied: {
    id: 'Notifications.dashboardConfigurationCopied',
    defaultMessage: 'Dashboard configuration has been copied to clipboard successfully',
  },
  copyLinkFailed: {
    id: 'ExternalUserInvitationModal.copyLinkFailed',
    defaultMessage: 'Failed to copy link',
  },
  dashboardExists: {
    id: 'DashboardPage.dashboardExists',
    defaultMessage: "Dashboard with the same name ''{name}'' already exists on the project",
  },
  addPatternSuccess: {
    id: 'PatternAnalysis.addPatternSuccess',
    defaultMessage: 'Pattern rule has been created',
  },
  updatePatternSuccess: {
    id: 'PatternAnalysis.updatePatternSuccess',
    defaultMessage: 'Pattern rule updated successfully',
  },
  deletePatternSuccess: {
    id: 'PatternAnalysis.deletePatternSuccess',
    defaultMessage: 'Pattern rule deleted successfully',
  },
  updatePAStateSuccess: {
    id: 'PatternAnalysis.updatePAStateSuccess',
    defaultMessage: 'Pattern analysis settings were successfully updated',
  },
  saveFilterSuccess: {
    id: 'LaunchFiltersToolbar.saveFilterSuccess',
    defaultMessage: 'Filter has been saved',
  },
  updateFilterSuccess: {
    id: 'LaunchFiltersToolbar.updateFilterSuccess',
    defaultMessage: 'Filter has been updated',
  },
  deleteTestItemSuccess: {
    id: 'TestItemsPage.success',
    defaultMessage: 'Item was deleted',
  },
  deleteTestItemMultipleSuccess: {
    id: 'TestItemsPage.successMultiple',
    defaultMessage: 'Items were deleted',
  },
  fetchApiKeysError: {
    id: 'ProfilePage.apiKeys.fetchApiKeysError',
    defaultMessage: 'An error occurred during fetch API keys',
  },
  loadedItemsWithDisplayedLaunches: {
    id: 'TestCaseSearch.loadedItemsWithDisplayedLaunches',
    defaultMessage:
      "Loaded tests are grouped under the launches due to the active 'Display launches' toggle.",
  },
  updateSessionExpirationSuccess: {
    id: 'ProfilePage.updateSessionExpirationSuccess',
    defaultMessage: 'Session inactivity timeout has been changed successfully',
  },
  updateOrganizationSettingsSuccess: {
    id: 'OrganizationSettingsPage.updateSettingsSuccess',
    defaultMessage: 'Organization settings have been updated successfully',
  },
  updateOrganizationNameSuccess: {
    id: 'OrganizationsPage.updateOrganizationNameSuccess',
    defaultMessage: 'Organization name has been updated successfully',
  },
  testCaseFolderCreatedSuccess: {
    id: 'TestCaseLibraryPage.testCaseFolderCreatedSuccess',
    defaultMessage: 'Folder has been created successfully.',
  },
  testCaseFolderDeletedSuccess: {
    id: 'TestCaseLibraryPage.testCaseFolderDeletedSuccess',
    defaultMessage: 'Folder has been deleted successfully.',
  },
  testCaseFolderDuplicatedSuccess: {
    id: 'TestCaseLibraryPage.testCaseFolderDuplicatedSuccess',
    defaultMessage:
      "Folder ''{folderName}'' has been successfully duplicated to {targetFolderName, select, null {root folder} other {''{targetFolderName}''}}.",
  },
  testCasesDuplicatedSuccess: {
    id: 'TestCaseLibraryPage.testCasesDuplicatedSuccess',
    defaultMessage: 'Test cases have been duplicated successfully.',
  },
  testCaseDeletedSuccess: {
    id: 'TestCaseLibraryPage.testCaseDeletedSuccess',
    defaultMessage: 'Test case has been deleted successfully.',
  },
  testCasesDeletedSuccess: {
    id: 'TestCaseLibraryPage.testCasesDeletedSuccess',
    defaultMessage: 'Test cases have been deleted successfully.',
  },
  executionDeletedSuccess: {
    id: 'ManualLaunchPage.executionDeletedSuccess',
    defaultMessage: 'Test execution has been deleted successfully.',
  },
  executionsDeletedSuccess: {
    id: 'ManualLaunchPage.executionsDeletedSuccess',
    defaultMessage: 'Test executions have been deleted successfully.',
  },
  testCaseDescriptionUpdateSuccess: {
    id: 'TestCaseLibraryPage.testCaseDescriptionUpdateSuccess',
    defaultMessage: 'Test case description has been updated successfully.',
  },
  testCaseFolderRenamedSuccess: {
    id: 'TestCaseLibraryPage.testCaseFolderRenamedSuccess',
    defaultMessage: 'Folder has been renamed successfully.',
  },
  testCaseCreatedSuccess: {
    id: 'TestCaseLibraryPage.testCaseCreatedSuccess',
    defaultMessage: 'Test Case has been created successfully.',
  },
  testCaseDuplicatedSuccess: {
    id: 'TestCaseLibraryPage.testCaseDuplicatedSuccess',
    defaultMessage: 'Test Case has been duplicated successfully.',
  },
  testCaseUpdatedSuccess: {
    id: 'TestCaseLibraryPage.testCaseUpdatedSuccess',
    defaultMessage: 'Test Case has been updated successfully.',
  },
  testCaseTagsSkipped: {
    id: 'TestCaseLibraryPage.testCaseTagsSkipped',
    defaultMessage:
      'The Test Case was saved without these tags because they could not be created or found: {tags}',
  },
  testCaseMovedSuccess: {
    id: 'TestCaseLibraryPage.testCaseMovedSuccess',
    defaultMessage: 'Test Case has been moved successfully.',
  },
  testCaseMovedSuccessWithDetails: {
    id: 'TestCaseLibraryPage.testCaseMovedSuccessWithDetails',
    defaultMessage: "Test Case ''{testCaseName}'' has been successfully moved to ''{folderName}''.",
  },
  testCaseDuplicatedSuccessWithDetails: {
    id: 'TestCaseLibraryPage.testCaseDuplicatedSuccessWithDetails',
    defaultMessage:
      "Test Case ''{testCaseName}'' has been successfully duplicated to ''{folderName}''.",
  },
  testCasesMovedSuccess: {
    id: 'TestCaseLibraryPage.testCasesMovedSuccess',
    defaultMessage: 'Test Cases have been moved successfully.',
  },
  testCaseFolderMovedSuccess: {
    id: 'TestCaseLibraryPage.testCaseFolderMovedSuccess',
    defaultMessage:
      "Folder ''{folderName}'' has been successfully moved to {targetFolderName, select, null {root folder} other {''{targetFolderName}''}}.",
  },
  testCaseFolderMoveFailed: {
    id: 'TestCaseLibraryPage.testCaseFolderMoveFailed',
    defaultMessage: 'Failed to move Folder.',
  },
  testCaseBulkUpdateSuccess: {
    id: 'TestCaseLibraryPage.testCaseBulkUpdateSuccess',
    defaultMessage: 'Test Cases have been updated successfully.',
  },
  testCaseCreationFailed: {
    id: 'TestCaseLibraryPage.testCaseCreationFailed',
    defaultMessage: 'Failed to create Test Case.',
  },
  testCaseUpdateFailed: {
    id: 'TestCaseLibraryPage.testCaseUpdateFailed',
    defaultMessage: 'Failed to update Test Case.',
  },
  testCaseMoveFailed: {
    id: 'TestCaseLibraryPage.testCaseMoveFailed',
    defaultMessage: 'Failed to move Test Case.',
  },
  testCasesAddingToTestPlanFailed: {
    id: 'TestCaseLibraryPage.testCasesAddingToTestPlanFailed',
    defaultMessage: 'Failed to add selected Test Cases to the Test Plan.',
  },
  testCaseAddingToTestPlanFailed: {
    id: 'TestCaseLibraryPage.testCaseAddingToTestPlanFailed',
    defaultMessage: 'Failed to add selected Test Case to the Test Plan.',
  },
  addByFolderLimitExceeded: {
    id: 'TestCaseLibraryPage.addByFolderLimitExceeded',
    defaultMessage:
      'The selected folders contain {count} test cases, but at most {limit} test cases can be added from folders at once. Add smaller folders or select test cases instead.',
  },
  addByFolderTooManyFolders: {
    id: 'TestCaseLibraryPage.addByFolderTooManyFolders',
    defaultMessage:
      '{count} folders are selected, but at most {limit} folders can be added at once. Select fewer folders or their parent folder.',
  },
  errorOccurredTryAgain: {
    id: 'Common.errorOccurredTryAgain',
    defaultMessage: 'An error occurred. Please try again later.',
  },
  batchPartialFailure: {
    id: 'Common.batchPartialFailure',
    defaultMessage:
      '{successCount} of {totalCount} items were processed, {failureCount} failed. {errors}',
  },
  testCaseAddedTo: {
    id: 'Common.testCaseAddedTo',
    defaultMessage: 'Test case has been added to {name}.',
  },
  testCasesAddedTo: {
    id: 'Common.testCasesAddedTo',
    defaultMessage: 'Test cases have been added to {name}.',
  },
  testCaseAlreadyExistsIn: {
    id: 'Common.testCaseAlreadyExistsIn',
    defaultMessage: 'The selected test case already exists in {name}.',
  },
  testCasesAlreadyExistIn: {
    id: 'Common.testCasesAlreadyExistIn',
    defaultMessage: 'No changes made. All selected test cases already exist in {name}.',
  },
  testCasesPartiallyAddedTo: {
    id: 'Common.testCasesPartiallyAddedTo',
    defaultMessage:
      '{addedCount} test case(s) added to {name}. {skippedCount} test case(s) already existed and were skipped.',
  },
  redirectWarningMessage: {
    id: 'TestCaseLibraryPage.redirectWarningMessage',
    defaultMessage:
      'The item you are trying to access may have been deleted or doesn’t exist. You have been redirected to the Test Case Library.',
  },
  testPlanCreatedSuccess: {
    id: 'MilestonesPage.testPlanCreatedSuccess',
    defaultMessage: 'Test Plan has been created successfully.',
  },
  testPlanWithTestCasesCreatedSuccess: {
    id: 'TestCaseLibraryPage.testPlanWithTestCasesCreatedSuccess',
    defaultMessage:
      'Test plan "{name}" has been created. {count, plural, one {# test case} other {# test cases}} added.',
  },
  testPlanCreatedButNotLinkedToMilestone: {
    id: 'MilestonesPage.testPlanCreatedButNotLinkedToMilestone',
    defaultMessage:
      'Test Plan was created, but it could not be linked to the Milestone. You can link it manually later.',
  },
  testPlanLoadingFailed: {
    id: 'MilestonesPage.testPlanLoadingFailed',
    defaultMessage: 'Failed to load Test Plans.',
  },
  milestoneLoadingFailed: {
    id: 'MilestonesPage.milestoneLoadingFailed',
    defaultMessage: 'Failed to load Milestones.',
  },
  milestoneCreatedSuccess: {
    id: 'MilestonesPage.milestoneCreatedSuccess',
    defaultMessage: 'Milestone has been created successfully.',
  },
  milestoneUpdatedSuccess: {
    id: 'MilestonesPage.milestoneUpdatedSuccess',
    defaultMessage: 'Changes for the Milestone has been saved successfully.',
  },
  milestoneDuplicatedSuccess: {
    id: 'MilestonesPage.milestoneDuplicatedSuccess',
    defaultMessage: 'Milestone has been duplicated successfully.',
  },
  milestoneDeletedSuccess: {
    id: 'MilestonesPage.milestoneDeletedSuccess',
    defaultMessage: 'Milestone has been deleted successfully.',
  },
  milestoneTestingStartedSuccess: {
    id: 'MilestonesPage.milestoneTestingStartedSuccess',
    defaultMessage: 'Testing started for the milestone.',
  },
  milestoneCompletedSuccess: {
    id: 'MilestonesPage.milestoneCompletedSuccess',
    defaultMessage: 'Milestone completed.',
  },
  milestoneStatusChangedToTestingSuccess: {
    id: 'MilestonesPage.milestoneStatusChangedToTestingSuccess',
    defaultMessage: 'The status has been changed to Testing.',
  },
  milestoneStatusChangedToScheduledSuccess: {
    id: 'MilestonesPage.milestoneStatusChangedToScheduledSuccess',
    defaultMessage: 'The status has been changed to Scheduled.',
  },
  testPlanRedirectWarningMessage: {
    id: 'MilestonesPage.testPlanRedirectWarningMessage',
    defaultMessage:
      "The item you are trying to access may have been deleted or doesn't exist. You have been redirected to Test Plans.",
  },
  manualLaunchesLoadingFailed: {
    id: 'ManualLaunchesPage.manualLaunchesLoadingFailed',
    defaultMessage: 'Failed to load Manual Launches.',
  },
  manualLaunchRedirectWarningMessage: {
    id: 'ManualLaunchesPage.manualLaunchRedirectWarningMessage',
    defaultMessage:
      "The item you are trying to access may have been deleted or doesn't exist. You have been redirected to Manual Launches.",
  },
  executionStatusUpdated: {
    id: 'ManualLaunchesPage.executionStatusUpdated',
    defaultMessage: 'Status updated: Test marked as {status}.',
  },
  executionCommentSaved: {
    id: 'ManualLaunchesPage.executionCommentSaved',
    defaultMessage: 'Execution comment saved.',
  },
  testPlanUpdatedSuccess: {
    id: 'MilestonesPage.testPlanUpdatedSuccess',
    defaultMessage: 'Test Plan has been updated successfully.',
  },
  quickLaunchCreatedSuccess: {
    id: 'TestPlanSidePanel.quickLaunchCreatedSuccess',
    defaultMessage: '{launchName} has been created.',
  },
  testPlanDuplicatedSuccess: {
    id: 'MilestonesPage.testPlanDuplicatedSuccess',
    defaultMessage: 'Test Plan has been duplicated successfully.',
  },
  testPlanDeletedSuccess: {
    id: 'MilestonesPage.testPlanDeletedSuccess',
    defaultMessage: 'Test Plan has been deleted successfully.',
  },
  removeFromTestPlanSuccess: {
    id: 'RemoveTestCasesFromTestPlanModal.successMessage',
    defaultMessage:
      '{count, plural, one {Test case has} other {Test cases have}} been successfully removed from the Test Plan',
  },
  manualLaunchDeletedSuccess: {
    id: 'ManualLaunchesPage.manualLaunchDeletedSuccess',
    defaultMessage: 'Launch "{name}" has been deleted successfully.',
  },
  manualLaunchesBatchDeletedSuccess: {
    id: 'ManualLaunchesPage.manualLaunchesBatchDeletedSuccess',
    defaultMessage:
      '{count} {count, plural, one {launch has} other {launches have}} been deleted successfully.',
  },
  importSuccessToFolder: {
    id: 'ImportTestCaseModal.importSuccessToFolder',
    defaultMessage: 'Test cases have been imported successfully to folder {folderName}.',
  },
  importSuccess: {
    id: 'ImportTestCaseModal.importSuccess',
    defaultMessage: 'Test cases have been imported successfully.',
  },
  importTestCaseFailed: {
    id: 'ImportTestCaseModal.testCaseImportFailed',
    defaultMessage: 'Failed to import Test Case.',
  },
  createLogTypeSuccess: {
    id: 'LogTypeModal.create.createLogTypeSuccess',
    defaultMessage: 'Log type has been created successfully',
  },
  createLogTypeError: {
    id: 'LogTypeModal.create.createLogTypeError',
    defaultMessage: 'Failed to save new log type. Please try again',
  },
  updateLogTypeSuccess: {
    id: 'LogTypeModal.update.updateLogTypeSuccess',
    defaultMessage: 'The log type has been updated successfully',
  },
  updateLogTypeError: {
    id: 'LogTypeModal.update.updateLogTypeError',
    defaultMessage: 'Failed to update the log type. Please try again',
  },
  deleteLogTypeSuccess: {
    id: 'LogTypeModal.delete.deleteLogTypeSuccess',
    defaultMessage: 'The log type has been deleted successfully',
  },
  deleteLogTypeError: {
    id: 'LogTypeModal.delete.deleteLogTypeError',
    defaultMessage: 'Failed to delete the log type. Please try again',
  },
  updateTestCasesTagsSuccess: {
    id: 'TestCasesTags.update.deleteTagsSuccess',
    defaultMessage: 'Tags for selected test cases have been updated successfully!',
  },
});

@injectIntl
@connect(
  (state) => ({
    notifications: state.notifications,
  }),
  {
    hideNotification,
  },
)
export class NotificationList extends PureComponent {
  static propTypes = {
    notifications: PropTypes.arrayOf(PropTypes.object).isRequired,
    hideNotification: PropTypes.func.isRequired,
    intl: PropTypes.object.isRequired,
  };

  render() {
    const { formatMessage } = this.props.intl;
    return (
      <div
        className={cx('notification-list')}
        data-automation-id="notificationsContainer"
        {...{ [NOTIFICATION_PORTAL_ATTR]: '' }}
      >
        <TransitionGroup>
          {this.props.notifications.map(
            ({ uid, type, duration, typographyColor, messageId, values, message }) => (
              <CSSTransition key={uid} timeout={1000} classNames="notification-transition">
                <div className={cx('notification-item-wrapper')}>
                  <SystemAlert
                    type={type}
                    typographyColor={typographyColor}
                    duration={duration}
                    title={Parser(
                      DOMPurify.sanitize(
                        messageId && notificationMessages[messageId]
                          ? formatMessage(notificationMessages[messageId], values)
                          : message,
                        { ADD_ATTR: ['target'] },
                      ),
                    )}
                    onClose={() => this.props.hideNotification(uid)}
                    className={cx('notification-item')}
                    dataAutomationId="notificationItem"
                  />
                </div>
              </CSSTransition>
            ),
          )}
        </TransitionGroup>
      </div>
    );
  }
}
