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

import {
  EMAIL_CONFIG_FILTERING_OPTION,
  NOTIFICATION_RULE_FILTERING_OPTION,
} from './eventsObjectTypes';

export const START_LAUNCH = 'startLaunch';
export const FINISH_LAUNCH = 'finishLaunch';
export const DELETE_LAUNCH = 'deleteLaunch';
export const MARK_LAUNCH_AS_IMPORTANT = 'markLaunchAsImportant';
export const UNMARK_LAUNCH_AS_IMPORTANT = 'unmarkLaunchAsImportant';
export const POST_ISSUE = 'postIssue';
export const LINK_ISSUE = 'linkIssue';
export const UNLINK_ISSUE = 'unlinkIssue';
export const ASSIGN_USER = 'assignUser';
export const UNASSIGN_USER = 'unassignUser';
export const CHANGE_ROLE = 'changeRole';
export const CREATE_DASHBOARD = 'createDashboard';
export const UPDATE_DASHBOARD = 'updateDashboard';
export const UPDATE_DASHBOARD_STATE = 'updateDashboardState';
export const DELETE_DASHBOARD = 'deleteDashboard';
export const CREATE_ORGANIZATION_DASHBOARD = 'createOrganizationDashboard';
export const UPDATE_ORGANIZATION_DASHBOARD = 'updateOrganizationDashboard';
export const DELETE_ORGANIZATION_DASHBOARD = 'deleteOrganizationDashboard';
export const CREATE_WIDGET = 'createWidget';
export const UPDATE_WIDGET = 'updateWidget';
export const DELETE_WIDGET = 'deleteWidget';
export const CREATE_FILTER = 'createFilter';
export const UPDATE_FILTER = 'updateFilter';
export const DELETE_FILTER = 'deleteFilter';
export const CREATE_INTEGRATION = 'createIntegration';
export const UPDATE_INTEGRATION = 'updateIntegration';
export const DELETE_INTEGRATION = 'deleteIntegration';
export const UPDATE_PROJECT = 'updateProject';
export const UPDATE_PROJECT_NAME = 'updateProjectName';
export const UPDATE_NOTIFICATIONS = 'emailConfig';
export const NOTIFICATION_RULE = 'notificationRule';
export const UPDATE_NOTIFICATION_SETTINGS = 'updateNotificationSettings';
export const CREATE_NOTIFICATION_RULE = 'createNotificationRule';
export const UPDATE_NOTIFICATION_RULE = 'updateNotificationRule';
export const DELETE_NOTIFICATION_RULE = 'deleteNotificationRule';
export const UPDATE_ANALYZER = 'updateAnalyzer';
export const GENERATE_INDEX = 'generateIndex';
export const DELETE_INDEX = 'deleteIndex';
export const CREATE_DEFECT = 'createDefect';
export const UPDATE_DEFECT = 'updateDefect';
export const DELETE_DEFECT = 'deleteDefect';
export const CREATE_LOG_TYPE = 'createLogType';
export const UPDATE_LOG_TYPE = 'updateLogType';
export const DELETE_LOG_TYPE = 'deleteLogType';
export const START_IMPORT = 'startImport';
export const FINISH_IMPORT = 'finishImport';
export const UPDATE_ITEM = 'updateItem';
export const LINK_ISSUE_AA = 'linkIssueAa';
export const ANALYZE_ITEM = 'analyzeItem';
export const CREATE_PATTERN = 'createPattern';
export const UPDATE_PATTERN = 'updatePattern';
export const UPDATE_AUTO_PATTERN_ANALYSIS_SETTINGS = 'updatePatternAnalysisSettings';
export const DELETE_PATTERN = 'deletePattern';
export const MATCHED_PATTERN = 'patternMatched';
export const CREATE_PROJECT = 'createProject';
export const CREATE_ORGANIZATION = 'createOrganization';
export const UPDATE_ORGANIZATION = 'updateOrganization';
export const CREATE_INVITATION_LINK = 'createInvitationLink';
export const IMPORT = 'import';

// grouped actions
export const ACTIONS_WITH_BTS_ISSUES = 'btsIssuesActions';
export const ACTIONS_WITH_DASHBOARDS = 'dashboardsActions';
export const ACTIONS_WITH_WIDGETS = 'widgetsActions';
export const ACTIONS_WITH_FILTERS = 'filtersActions';
export const ACTIONS_WITH_INTEGRATIONS = 'integrationsActions';
export const ACTIONS_WITH_AA_SETTINGS = 'aaSettingsActions';
export const ACTIONS_WITH_NOTIFICATION_RULE_SETTINGS = 'notificationRuleSettingsActions';
export const ACTIONS_WITH_NOTIFICATION_RULES = 'notificationRuleActions';
export const ACTIONS_WITH_DEFECTS = 'defectsActions';
export const ACTIONS_WITH_LOG_TYPES = 'logTypesActions';
export const ACTIONS_WITH_IMPORT = 'importActions';
export const ACTIONS_UPDATE_DASHBOARD = 'updateDashboardActions';
export const ACTIONS_WITH_LAUNCH = 'launchActions';
export const ACTIONS_UPDATE_TEST_ITEM = 'updateTestItemActions';
export const ACTIONS_WITH_NOTIFICATIONS = 'notificationsActions';
export const ACTIONS_WITH_PROJECT = 'projectActions';

export const GROUP_TO_ACTION_MAP = {
  [ACTIONS_WITH_BTS_ISSUES]: [POST_ISSUE, LINK_ISSUE, UNLINK_ISSUE],
  [ACTIONS_WITH_DASHBOARDS]: [CREATE_DASHBOARD, UPDATE_DASHBOARD, DELETE_DASHBOARD, UPDATE_DASHBOARD_STATE],
  [ACTIONS_UPDATE_DASHBOARD]: [UPDATE_DASHBOARD, UPDATE_DASHBOARD_STATE],
  [ACTIONS_WITH_WIDGETS]: [CREATE_WIDGET, UPDATE_WIDGET, DELETE_WIDGET],
  [ACTIONS_WITH_FILTERS]: [CREATE_FILTER, UPDATE_FILTER, DELETE_FILTER],
  [ACTIONS_WITH_INTEGRATIONS]: [CREATE_INTEGRATION, UPDATE_INTEGRATION, DELETE_INTEGRATION],
  [ACTIONS_WITH_AA_SETTINGS]: [UPDATE_ANALYZER, GENERATE_INDEX, DELETE_INDEX],
  [ACTIONS_WITH_NOTIFICATION_RULE_SETTINGS]: [UPDATE_NOTIFICATION_SETTINGS],
  [ACTIONS_WITH_NOTIFICATION_RULES]: [
    CREATE_NOTIFICATION_RULE,
    UPDATE_NOTIFICATION_RULE,
    DELETE_NOTIFICATION_RULE,
  ],
  [ACTIONS_WITH_DEFECTS]: [CREATE_DEFECT, UPDATE_DEFECT, DELETE_DEFECT],
  [ACTIONS_WITH_LOG_TYPES]: [CREATE_LOG_TYPE, UPDATE_LOG_TYPE, DELETE_LOG_TYPE],
  [ACTIONS_WITH_IMPORT]: [START_IMPORT, FINISH_IMPORT],
  [ACTIONS_UPDATE_TEST_ITEM]: [UPDATE_ITEM, ANALYZE_ITEM],
  [ACTIONS_WITH_NOTIFICATIONS]: [NOTIFICATION_RULE_FILTERING_OPTION, EMAIL_CONFIG_FILTERING_OPTION],
  [ACTIONS_WITH_PROJECT]: [UPDATE_PROJECT, UPDATE_PROJECT_NAME],
};

export const ACTION_TO_GROUP_MAP = {
  [POST_ISSUE]: ACTIONS_WITH_BTS_ISSUES,
  [LINK_ISSUE]: ACTIONS_WITH_BTS_ISSUES,
  [UNLINK_ISSUE]: ACTIONS_WITH_BTS_ISSUES,

  [CREATE_DASHBOARD]: ACTIONS_WITH_DASHBOARDS,
  [UPDATE_DASHBOARD]: ACTIONS_WITH_DASHBOARDS,
  [DELETE_DASHBOARD]: ACTIONS_WITH_DASHBOARDS,
  [UPDATE_DASHBOARD_STATE]: ACTIONS_WITH_DASHBOARDS,

  [CREATE_WIDGET]: ACTIONS_WITH_WIDGETS,
  [UPDATE_WIDGET]: ACTIONS_WITH_WIDGETS,
  [DELETE_WIDGET]: ACTIONS_WITH_WIDGETS,

  [CREATE_FILTER]: ACTIONS_WITH_FILTERS,
  [UPDATE_FILTER]: ACTIONS_WITH_FILTERS,
  [DELETE_FILTER]: ACTIONS_WITH_FILTERS,

  [CREATE_INTEGRATION]: ACTIONS_WITH_INTEGRATIONS,
  [UPDATE_INTEGRATION]: ACTIONS_WITH_INTEGRATIONS,
  [DELETE_INTEGRATION]: ACTIONS_WITH_INTEGRATIONS,

  [UPDATE_ANALYZER]: ACTIONS_WITH_AA_SETTINGS,
  [GENERATE_INDEX]: ACTIONS_WITH_AA_SETTINGS,
  [DELETE_INDEX]: ACTIONS_WITH_AA_SETTINGS,

  [UPDATE_NOTIFICATION_SETTINGS]: ACTIONS_WITH_NOTIFICATION_RULE_SETTINGS,
  [CREATE_NOTIFICATION_RULE]: ACTIONS_WITH_NOTIFICATION_RULES,
  [UPDATE_NOTIFICATION_RULE]: ACTIONS_WITH_NOTIFICATION_RULES,
  [DELETE_NOTIFICATION_RULE]: ACTIONS_WITH_NOTIFICATION_RULES,

  [CREATE_DEFECT]: ACTIONS_WITH_DEFECTS,
  [UPDATE_DEFECT]: ACTIONS_WITH_DEFECTS,
  [DELETE_DEFECT]: ACTIONS_WITH_DEFECTS,

  [CREATE_LOG_TYPE]: ACTIONS_WITH_LOG_TYPES,
  [UPDATE_LOG_TYPE]: ACTIONS_WITH_LOG_TYPES,
  [DELETE_LOG_TYPE]: ACTIONS_WITH_LOG_TYPES,

  [START_IMPORT]: ACTIONS_WITH_IMPORT,
  [FINISH_IMPORT]: ACTIONS_WITH_IMPORT,

  [UPDATE_ITEM]: ACTIONS_UPDATE_TEST_ITEM,
  [ANALYZE_ITEM]: ACTIONS_UPDATE_TEST_ITEM,

  [UPDATE_PROJECT]: ACTIONS_WITH_PROJECT,
  [UPDATE_PROJECT_NAME]: ACTIONS_WITH_PROJECT,
};
