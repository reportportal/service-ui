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

import { createSelector } from 'reselect';
import { idSelector, isAdminSelector } from 'controllers/user/selectors';
import {
  autoAnalysisEnabledSelector,
  enabledPattersSelector,
  patternAnalysisEnabledSelector,
  projectInfoIdSelector,
} from 'controllers/project/selectors';
import {
  activeOrganizationIdSelector,
  activeOrganizationTypeSelector,
} from 'controllers/organization/selectors';
import { pageLevelSelector } from 'controllers/pages/selectors';
import {
  PASSWORD_MAX_ALLOWED_LENGTH,
  PASSWORD_MIN_ALLOWED_LENGTH,
} from 'common/constants/validation';
import { ADD_BY_FOLDER_FALLBACK_LIMIT } from 'common/constants/tms';
import { isHostedInstanceType } from './isHostedInstanceType';
import {
  ANALYTICS_INSTANCE_KEY,
  ANALYTICS_ALL_KEY,
  OLD_HISTORY_KEY,
  GA_MEASUREMENT_ID,
  INSTANCE_TYPE,
  NOT_PROVIDED,
  ALLOW_DELETE_ACCOUNT,
  SSO_USERS_ONLY_KEY,
  SERVER_SESSION_EXPIRATION_KEY,
  SERVER_SIDEBAR_LINKS_KEY,
  IMPORTANT_LAUNCHES_FEATURE_KEY,
  PERSONAL_ORGANIZATIONS_KEY,
  TMS_ENABLED_KEY,
  PASSWORD_MIN_LENGTH_KEY,
  TMS_ADD_BY_FOLDER_PLAN_LIMIT_KEY,
  TMS_ADD_BY_FOLDER_LAUNCH_LIMIT_KEY,
} from './constants';

export const appInfoSelector = (state) => state.appInfo || {};
const apiInfoSelector = (state) => appInfoSelector(state).api || {};
const uiInfoSelector = (state) => appInfoSelector(state).ui || {};

export const uiBuildVersionSelector = (state) => {
  const uiInfo = uiInfoSelector(state);
  return uiInfo.build ? uiInfo.build.version : '';
};
export const apiBuildVersionSelector = (state) => {
  const apiInfo = apiInfoSelector(state);
  return apiInfo.build ? apiInfo.build.version : '';
};

const environmentSelector = (state) => apiInfoSelector(state).environment || {};
const apiJobsSelector = (state) => apiInfoSelector(state).jobs || {};
const extensionsSelector = (state) => apiInfoSelector(state).extensions || {};
const extensionsConfigSelector = (state) => extensionsSelector(state).result || {};
export const instanceIdSelector = (state) =>
  extensionsConfigSelector(state)[ANALYTICS_INSTANCE_KEY] || '';
export const analyticsEnabledSelector = (state) =>
  extensionsConfigSelector(state)[ANALYTICS_ALL_KEY] === 'true';
export const analyzerExtensionsSelector = (state) => extensionsSelector(state).analyzers || [];
export const isAnalyzerAvailableSelector = (state) =>
  analyzerExtensionsSelector(state).some((analyzer) => !!analyzer.available);
export const authExtensionsSelector = (state) => apiInfoSelector(state).authExtensions || {};
export const ssoUsersOnlySelector = (state) =>
  extensionsConfigSelector(state)[SSO_USERS_ONLY_KEY] === 'true';
export const personalOrganizationsSelector = (state) =>
  extensionsConfigSelector(state)[PERSONAL_ORGANIZATIONS_KEY]?.toLowerCase() === 'true';
export const importantLaunchesEnabledSelector = (state) =>
  extensionsConfigSelector(state)[IMPORTANT_LAUNCHES_FEATURE_KEY] === 'true';
export const sessionExpirationTimeSelector = (state) =>
  Number(extensionsConfigSelector(state)[SERVER_SESSION_EXPIRATION_KEY]) || Infinity;

export const passwordMinLengthSelector = (state) => {
  const raw = Number(extensionsConfigSelector(state)[PASSWORD_MIN_LENGTH_KEY]);
  if (!Number.isFinite(raw) || raw <= 0) return PASSWORD_MIN_ALLOWED_LENGTH;
  const normalized = Math.trunc(raw);
  return Math.max(PASSWORD_MIN_ALLOWED_LENGTH, Math.min(normalized, PASSWORD_MAX_ALLOWED_LENGTH));
};
// The server publishes the limits as integers (a numeric string is accepted too); a server that does
// not publish them, or a value that is not a positive number, falls back to the old single limit.
const toAddByFolderLimit = (raw) => {
  const isNumeric = typeof raw === 'number' || (typeof raw === 'string' && raw.trim() !== '');
  const limit = isNumeric ? Math.trunc(Number(raw)) : NaN;

  return Number.isFinite(limit) && limit > 0 ? limit : ADD_BY_FOLDER_FALLBACK_LIMIT;
};
const addByFolderLimitSelector = (key) => (state) =>
  toAddByFolderLimit(extensionsConfigSelector(state)[key]);
export const addByFolderPlanLimitSelector = addByFolderLimitSelector(
  TMS_ADD_BY_FOLDER_PLAN_LIMIT_KEY,
);
export const addByFolderLaunchLimitSelector = addByFolderLimitSelector(
  TMS_ADD_BY_FOLDER_LAUNCH_LIMIT_KEY,
);
const isSidebarLink = (link) => typeof link?.name === 'string' && typeof link?.url === 'string';

// The setting is free text on the server: a malformed value must not break every page.
export const serverSidebarLinksSelector = createSelector(
  extensionsConfigSelector,
  (extensionsConfig) => {
    try {
      const links = JSON.parse(extensionsConfig?.[SERVER_SIDEBAR_LINKS_KEY] || `[]`);
      return Array.isArray(links) ? links.filter(isSidebarLink) : [];
    } catch {
      return [];
    }
  },
);
export const isOldHistorySelector = (state) =>
  environmentSelector(state)[OLD_HISTORY_KEY] === 'true';
export const isDemoInstanceSelector = (state) => !!apiJobsSelector(state).flushingDataTrigger;
export const flushDataInSelector = (state) =>
  apiJobsSelector(state).flushingDataTrigger?.triggersIn || null;
export const gaMeasurementIdSelector = (state) => environmentSelector(state)[GA_MEASUREMENT_ID];
export const instanceTypeSelector = (state) =>
  environmentSelector(state)[INSTANCE_TYPE] || NOT_PROVIDED;
export const shouldShowExploreCloudPromoSelector = (state) =>
  !isHostedInstanceType(instanceTypeSelector(state));
export const allowDeleteAccountSelector = (state) =>
  environmentSelector(state)[ALLOW_DELETE_ACCOUNT] === 'true';
export const tmsEnabledSelector = (state) => environmentSelector(state)[TMS_ENABLED_KEY] === 'true';
export const baseEventParametersSelector = createSelector(
  instanceIdSelector,
  apiBuildVersionSelector,
  idSelector,
  autoAnalysisEnabledSelector,
  patternAnalysisEnabledSelector,
  projectInfoIdSelector,
  isAdminSelector,
  isAnalyzerAvailableSelector,
  enabledPattersSelector,
  activeOrganizationIdSelector,
  activeOrganizationTypeSelector,
  pageLevelSelector,
  (
    instanceId,
    buildVersion,
    userId,
    isAutoAnalyzerEnabled,
    isPatternAnalyzerEnabled,
    projectInfoId,
    isAdmin,
    isAnalyzerAvailable,
    enabledPatterns,
    organizationId,
    entryType,
    pageLevel,
  ) => ({
    instanceId,
    buildVersion,
    userId,
    isAutoAnalyzerEnabled,
    isPatternAnalyzerEnabled:
      !!enabledPatterns.length && String(isPatternAnalyzerEnabled) === 'true',
    projectInfoId,
    isAdmin,
    isAnalyzerAvailable,
    organizationId,
    entryType,
    pageLevel,
  }),
);
