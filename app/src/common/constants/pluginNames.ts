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
  BTS_GROUP_TYPE,
  NOTIFICATION_GROUP_TYPE,
  AUTHORIZATION_GROUP_TYPE,
  OTHER_GROUP_TYPE,
} from './pluginsGroupTypes';

export const JIRA = 'plugin-bts-jira';
export const JIRA_CLOUD = 'plugin-bts-jira-cloud';
export const AZURE_DEV_OPS = 'plugin-bts-azure';
export const GITLAB = 'plugin-bts-gitlab';
export const MONDAY = 'plugin-bts-monday';
export const RALLY = 'plugin-bts-rally';
export const EMAIL = 'email';
export const SLACK = 'plugin-notification-slack';
export const TELEGRAM = 'plugin-notification-telegram';
export const SAUCE_LABS = 'plugin-other-saucelabs';
export const SAUCE_LABS_TITLE = 'Sauce Labs';
export const MOBITRU = 'plugin-other-mobitru';
export const JUNIT = 'plugin-import-junit';
export const ROBOT_FRAMEWORK = 'plugin-import-robot';
export const SAML = 'plugin-auth-saml';
export const LDAP = 'plugin-auth-ldap';
export const GITHUB = 'plugin-auth-github';
export const EPAM = 'plugin-auth-epam';
export const ORGANIZATION = 'plugin-other-organization';
export const ORGANIZATION_DASHBOARDS = 'plugin-other-orgdashboards';
export const QUALITY_GATE = 'plugin-other-qualitygates';
export const TEST_EXECUTION = 'plugin-other-testexecution';
export const TEAMS = 'plugin-notification-teams';

export const AUTH_PROVIDER_LABELS: Record<string, string> = {
  [SAML]: 'SAML',
  [LDAP]: 'LDAP',
  [GITHUB]: 'GITHUB',
  [EPAM]: 'EPAM',
};

// Product names for the "Login with {provider}" button. LDAP is absent on purpose: it has no such button
export const AUTH_PROVIDER_PRODUCT_NAMES: Record<string, string> = {
  [SAML]: 'SAML',
  [GITHUB]: 'GitHub',
  [EPAM]: 'EPAM',
};

// TODO: calculate it dynamically
export const PLUGIN_NAMES_BY_GROUP_TYPES_MAP = {
  [BTS_GROUP_TYPE]: [JIRA, RALLY],
  [NOTIFICATION_GROUP_TYPE]: [EMAIL],
  [OTHER_GROUP_TYPE]: [SAUCE_LABS, MOBITRU],
  [AUTHORIZATION_GROUP_TYPE]: [SAML, LDAP, GITHUB],
};

// TODO: calculate it dynamically
export const GROUP_TYPES_BY_PLUGIN_NAMES_MAP = {
  [JIRA]: BTS_GROUP_TYPE,
  [RALLY]: BTS_GROUP_TYPE,
  [EMAIL]: NOTIFICATION_GROUP_TYPE,
  [SAML]: AUTHORIZATION_GROUP_TYPE,
  [LDAP]: AUTHORIZATION_GROUP_TYPE,
  [GITHUB]: AUTHORIZATION_GROUP_TYPE,
  [SAUCE_LABS]: OTHER_GROUP_TYPE,
  [MOBITRU]: OTHER_GROUP_TYPE,
};
