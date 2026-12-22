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

import { MessageDescriptor } from 'react-intl';
import { NOT_FOUND } from 'redux-first-router';
import {
  ACCOUNT_REMOVED_PAGE,
  ALL_USERS_PAGE,
  API_PAGE_INSTANCE_LEVEL,
  API_PAGE_ORGANIZATION_LEVEL,
  API_PAGE_PROJECT_LEVEL,
  EXPLORE_CLOUD_PAGE_INSTANCE_LEVEL,
  EXPLORE_CLOUD_PAGE_ORGANIZATION_LEVEL,
  EXPLORE_CLOUD_PAGE_PROJECT_LEVEL,
  HISTORY_PAGE,
  LAUNCHES_PAGE,
  LOGIN_PAGE,
  MANUAL_LAUNCHES_PAGE,
  MANUAL_LAUNCH_DETAILS_PAGE,
  MANUAL_LAUNCH_EXECUTION_PAGE,
  OAUTH_SUCCESS,
  ORGANIZATIONS_ACTIVITY_PAGE,
  ORGANIZATIONS_PAGE,
  ORGANIZATION_PLUGIN_PAGE,
  ORGANIZATION_PROJECTS_PAGE,
  ORGANIZATION_SETTINGS_PAGE,
  ORGANIZATION_SETTINGS_TAB_PAGE,
  ORGANIZATION_USERS_PAGE,
  PLUGINS_PAGE,
  PLUGIN_UI_EXTENSION_ADMIN_PAGE,
  PRODUCT_VERSIONS_PAGE,
  PRODUCT_VERSIONS_TAB_PAGE,
  PRODUCT_VERSION_PAGE,
  PRODUCT_VERSION_TAB_PAGE,
  PROJECT_DASHBOARD_ITEM_PAGE,
  PROJECT_DASHBOARD_PAGE,
  PROJECT_DASHBOARD_PRINT_PAGE,
  PROJECT_FILTERS_PAGE,
  PROJECT_LAUNCHES_PAGE,
  PROJECT_LOG_PAGE,
  PROJECT_MEMBERS_PAGE,
  PROJECT_MILESTONES_PAGE,
  PROJECT_PLUGIN_PAGE,
  PROJECT_SANDBOX_PAGE,
  PROJECT_SETTINGS_PAGE,
  PROJECT_SETTINGS_TAB_PAGE,
  PROJECT_TEST_PLAN_DETAILS_PAGE,
  PROJECT_USERDEBUG_LOG_PAGE,
  PROJECT_USERDEBUG_PAGE,
  PROJECT_USERDEBUG_TEST_ITEM_PAGE,
  REGISTRATION_PAGE,
  SERVER_SETTINGS_PAGE,
  SERVER_SETTINGS_TAB_PAGE,
  TEST_CASE_DETAILS_PAGE,
  TEST_CASE_LIBRARY_PAGE,
  TEST_ITEM_PAGE,
  UNIQUE_ERRORS_PAGE,
  USER_PROFILE_PAGE,
  USER_PROFILE_PAGE_ORGANIZATION_LEVEL,
  USER_PROFILE_PAGE_PROJECT_LEVEL,
  USER_PROFILE_SUB_PAGE,
  USER_PROFILE_SUB_PAGE_ORGANIZATION_LEVEL,
  USER_PROFILE_SUB_PAGE_PROJECT_LEVEL,
} from 'controllers/pages/constants';
import { messages as sidebarMessages } from 'layouts/messages';
import { messages as appSidebarMessages } from 'layouts/common/appSidebar/messages';
import { messages } from './messages';

/*
 * Static title parts for every page, from the most specific to the most generic.
 * The product name is appended by the formatter, so it is not listed here.
 * An empty list means the page title is the product name only.
 * Names of entities (project, launch, dashboard, ...) are not part of this map on purpose:
 * they are user data and are added separately.
 */
export const PAGE_TITLES: Record<string, MessageDescriptor[]> = {
  [NOT_FOUND]: [messages.notFound],
  [LOGIN_PAGE]: [messages.login],
  [REGISTRATION_PAGE]: [messages.registration],
  [ACCOUNT_REMOVED_PAGE]: [messages.accountRemoved],
  [OAUTH_SUCCESS]: [],

  [ORGANIZATIONS_PAGE]: [sidebarMessages.organizations],
  [ALL_USERS_PAGE]: [sidebarMessages.allUsers],
  [SERVER_SETTINGS_PAGE]: [sidebarMessages.settings],
  [SERVER_SETTINGS_TAB_PAGE]: [sidebarMessages.settings],
  [PLUGINS_PAGE]: [sidebarMessages.plugins],
  [PLUGIN_UI_EXTENSION_ADMIN_PAGE]: [],
  [API_PAGE_INSTANCE_LEVEL]: [messages.api],
  [API_PAGE_ORGANIZATION_LEVEL]: [messages.api],
  [API_PAGE_PROJECT_LEVEL]: [messages.api],
  [EXPLORE_CLOUD_PAGE_INSTANCE_LEVEL]: [appSidebarMessages.exploreCloudVersion],
  [EXPLORE_CLOUD_PAGE_ORGANIZATION_LEVEL]: [appSidebarMessages.exploreCloudVersion],
  [EXPLORE_CLOUD_PAGE_PROJECT_LEVEL]: [appSidebarMessages.exploreCloudVersion],
  [USER_PROFILE_PAGE]: [messages.profile],
  [USER_PROFILE_PAGE_ORGANIZATION_LEVEL]: [messages.profile],
  [USER_PROFILE_PAGE_PROJECT_LEVEL]: [messages.profile],
  [USER_PROFILE_SUB_PAGE]: [messages.profile],
  [USER_PROFILE_SUB_PAGE_ORGANIZATION_LEVEL]: [messages.profile],
  [USER_PROFILE_SUB_PAGE_PROJECT_LEVEL]: [messages.profile],

  [ORGANIZATION_PROJECTS_PAGE]: [sidebarMessages.projects],
  [ORGANIZATIONS_ACTIVITY_PAGE]: [messages.organizationActivity],
  [ORGANIZATION_USERS_PAGE]: [sidebarMessages.users],
  [ORGANIZATION_SETTINGS_PAGE]: [sidebarMessages.organizationSettings],
  [ORGANIZATION_SETTINGS_TAB_PAGE]: [sidebarMessages.organizationSettings],
  [ORGANIZATION_PLUGIN_PAGE]: [],

  [PROJECT_DASHBOARD_PAGE]: [sidebarMessages.dashboards],
  [PROJECT_DASHBOARD_ITEM_PAGE]: [sidebarMessages.dashboards],
  [PROJECT_DASHBOARD_PRINT_PAGE]: [sidebarMessages.dashboards],
  [PROJECT_FILTERS_PAGE]: [sidebarMessages.filters],
  [LAUNCHES_PAGE]: [sidebarMessages.launches],
  [PROJECT_LAUNCHES_PAGE]: [sidebarMessages.launches],
  [TEST_ITEM_PAGE]: [sidebarMessages.launches],
  [PROJECT_LOG_PAGE]: [messages.log, sidebarMessages.launches],
  [HISTORY_PAGE]: [messages.history, sidebarMessages.launches],
  [UNIQUE_ERRORS_PAGE]: [messages.uniqueErrors, sidebarMessages.launches],
  [PROJECT_USERDEBUG_PAGE]: [sidebarMessages.debugMode],
  [PROJECT_USERDEBUG_TEST_ITEM_PAGE]: [sidebarMessages.debugMode],
  [PROJECT_USERDEBUG_LOG_PAGE]: [messages.log, sidebarMessages.debugMode],
  [PROJECT_MEMBERS_PAGE]: [sidebarMessages.projectTeam],
  [PROJECT_SETTINGS_PAGE]: [sidebarMessages.projectsSettings],
  [PROJECT_SETTINGS_TAB_PAGE]: [sidebarMessages.projectsSettings],
  [PROJECT_SANDBOX_PAGE]: [messages.sandbox],
  [PROJECT_PLUGIN_PAGE]: [],

  [TEST_CASE_LIBRARY_PAGE]: [sidebarMessages.testCaseLibrary],
  [TEST_CASE_DETAILS_PAGE]: [sidebarMessages.testCaseLibrary],
  [MANUAL_LAUNCHES_PAGE]: [sidebarMessages.manualLaunches],
  [MANUAL_LAUNCH_DETAILS_PAGE]: [sidebarMessages.manualLaunches],
  [MANUAL_LAUNCH_EXECUTION_PAGE]: [sidebarMessages.manualLaunches],
  [PROJECT_MILESTONES_PAGE]: [sidebarMessages.milestones],
  [PROJECT_TEST_PLAN_DETAILS_PAGE]: [sidebarMessages.milestones],
  [PRODUCT_VERSIONS_PAGE]: [sidebarMessages.productVersions],
  [PRODUCT_VERSIONS_TAB_PAGE]: [sidebarMessages.productVersions],
  [PRODUCT_VERSION_PAGE]: [sidebarMessages.productVersions],
  [PRODUCT_VERSION_TAB_PAGE]: [sidebarMessages.productVersions],
};
