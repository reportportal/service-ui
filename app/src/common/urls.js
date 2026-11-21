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

import { stringify } from 'qs';
import { CSV } from 'common/constants/fileTypes';
import { createFilterQuery } from 'components/filterEntities/containers/utils';

export const API_PATH = '/api';

export const DEFAULT_API_URL_PREFIX = '../api/v1';
export const DEFAULT_COMMON_API_URL_PREFIX = '../api';
export const UI_INFO_URL_PREFIX = '../ui/';

const urlBase = `${DEFAULT_API_URL_PREFIX}/`;
const urlCommonBase = `${DEFAULT_COMMON_API_URL_PREFIX}/`;
const uiInfoBase = UI_INFO_URL_PREFIX;
const getQueryParams = (paramsObj, options = {}) =>
  stringify(paramsObj, { addQueryPrefix: true, ...options });
const removeTrailingSlash = (url) => (url.endsWith('/') ? url.slice(0, -1) : url);

export const resolveApiPath = (path) => `${DEFAULT_COMMON_API_URL_PREFIX}${path}`;

export const URLS = {
  apiDocs: (apiType) => `${apiType}/api-docs`,
  dataPhoto: (userId, at, loadThumbnail) =>
    `${urlCommonBase}users/${userId}/avatar${getQueryParams({ at, loadThumbnail })}`,
  userAvatar: (userId, thumbnail, timestamp) =>
    `${urlCommonBase}users/${userId}/avatar${getQueryParams({ thumbnail, ts: timestamp })}`,
  createUser: () => `${urlCommonBase}users`,

  dashboard: (projectKey, id) => `${urlBase}${projectKey}/dashboard/${id}`,
  dashboards: (projectKey, params = {}, queryOptions = {}) =>
    `${urlBase}${projectKey}/dashboard${getQueryParams(params, queryOptions)}`,
  dashboardConfig: (projectKey, id) => `${urlBase}${projectKey}/dashboard/${id}/config`,
  dashboardPreconfigured: (projectKey) => `${urlBase}${projectKey}/dashboard/preconfigured`,

  widget: (projectKey, widgetId = '') =>
    removeTrailingSlash(`${urlBase}${projectKey}/widget/${widgetId}`),
  widgetMultilevel: (projectKey, widgetId, params) =>
    `${urlBase}${projectKey}/widget/multilevel/${widgetId}${getQueryParams({
      ...params,
    })}`,
  widgetPreview: (projectKey) => `${urlBase}${projectKey}/widget/preview`,

  dashboardWidget: (projectKey, dashboardId, widgetId) =>
    removeTrailingSlash(`${urlBase}${projectKey}/dashboard/${dashboardId}/${widgetId}`),

  addDashboardWidget: (projectKey, dashboardId) =>
    `${urlBase}${projectKey}/dashboard/${dashboardId}/add`,

  projectWidget: (projectKey, widgetId = '', interval = '') =>
    `${urlBase}project/${projectKey}/widget/${widgetId}${getQueryParams({ interval })}`,

  filter: (projectKey, id = '') => removeTrailingSlash(`${urlBase}${projectKey}/filter/${id}`),
  filters: (projectKey) => `${urlBase}${projectKey}/filter`,
  filtersSearch: (projectKey) =>
    `${urlBase}${projectKey}/filter?page.sort=name&page.page=1&page.size=50&filter.cnt.name=`,
  searchFilterNames: (projectKey) => `${urlBase}${projectKey}/filter/names`,
  launchesFilters: (projectKey, ids = []) =>
    `${urlBase}${projectKey}/filter/filters?ids=${ids.join(',')}`,

  debug: (projectKey) => `${urlBase}${projectKey}/launch/mode`,

  launch: (projectKey, id) => removeTrailingSlash(`${urlBase}${projectKey}/launch/${id}`),
  launchStatus: (projectKey, ids) => `${urlBase}${projectKey}/launch/status?ids=${ids}`,
  launchByIds: (projectKey, ids) => `${urlBase}${projectKey}/launch?filter.in.id=${ids}`,
  launchAttributeKeysSearch:
    (projectKey) =>
    (searchTerm = '') =>
      `${urlBase}${projectKey}/launch/attribute/keys?filter.cnt.attributeKey=${searchTerm}`,
  itemAttributeKeysAllSearch:
    (projectKey, filterId, isLatest, launchesLimit) =>
    (searchTerm = '') =>
      `${urlBase}${projectKey}/item/attribute/keys/all?filterId=${filterId}&isLatest=${isLatest}&launchesLimit=${launchesLimit}&filter.cnt.attributeKey=${searchTerm}`,
  launchAttributeValuesSearch:
    (projectKey, key = '') =>
    (searchTerm = '') =>
      `${urlBase}${projectKey}/launch/attribute/values?${
        key ? `filter.eq.attributeKey=${key}&` : ''
      }filter.cnt.attributeValue=${searchTerm}`,
  itemAttributeKeysByLaunchName:
    (projectKey, launchName) =>
    (searchTerm = '') =>
      `${urlBase}${projectKey}/item/step/attribute/keys${getQueryParams({
        'filter.eq.name': launchName || undefined,
        'filter.cnt.attributeKey': searchTerm,
      })}`,
  itemAttributeValuesByLaunchName:
    (projectKey, launchName, key) =>
    (searchTerm = '') =>
      `${urlBase}${projectKey}/item/step/attribute/values${getQueryParams({
        'filter.eq.name': launchName || undefined,
        'filter.eq.attributeKey': key || undefined,
        'filter.cnt.attributeValue': searchTerm,
      })}`,
  MLSuggestions: (projectKey, itemId) => `${urlBase}${projectKey}/item/suggest/${itemId}`,
  MLSuggestionsByCluster: (projectKey, clusterId) =>
    `${urlBase}${projectKey}/item/suggest/cluster/${clusterId}`,
  choiceSuggestedItems: (projectKey) => `${urlBase}${projectKey}/item/suggest/choice`,
  launchNameSearch:
    (projectKey) =>
    (searchTerm = '') =>
      `${urlBase}${projectKey}/launch/names?filter.cnt.name=${encodeURIComponent(searchTerm)}`,
  launchesExistingNames: (projectKey) => `${urlBase}${projectKey}/launch/names`,
  launchOwnersSearch:
    (projectKey) =>
    (searchTerm = '') =>
      `${urlBase}${projectKey}/launch/owners?filter.cnt.user=${searchTerm}`,
  launches: (projectKey, ids = []) => `${urlBase}${projectKey}/launch?ids=${ids.join(',')}`,
  launchesLatest: (projectKey, ids) =>
    `${urlBase}${projectKey}/launch/latest${getQueryParams({ ids })}`,
  launchUpdate: (projectKey) => `${urlBase}${projectKey}/launch/update`,
  singleLaunchUpdate: (projectKey, launchId) => `${urlBase}${projectKey}/launch/${launchId}/update`,
  launchesInfo: (projectKey) => `${urlBase}${projectKey}/launch/info`,
  launchStop: (projectKey) => `${urlBase}${projectKey}/launch/stop`,
  launchesItemsUpdate: (projectKey, id, type) => `${urlBase}${projectKey}/${type}/${id}/update`,
  launchesMerge: (projectKey) => `${urlBase}${projectKey}/launch/merge`,
  launchesCompare: (projectKey, ids) =>
    `${urlBase}${projectKey}/launch/compare${getQueryParams({ ids })}`,

  launchImport: (projectKey) => `${urlBase}${projectKey}/launch/import`,
  exportLaunch: (projectKey, launchId, exportType) =>
    `${urlBase}${projectKey}/launch/${launchId}/report${getQueryParams({
      view: String(exportType).toLowerCase(),
    })}`,
  launchAnalyze: (projectKey) => `${urlBase}${projectKey}/launch/analyze`,
  login: () => `${urlCommonBase}sso/oauth/token`,
  logout: () => `${urlBase}auth/logout`,
  sessionToken: () => `${urlCommonBase}sso/me`,

  apiKeys: (userId) => `${urlBase}users/${userId}/api-keys`,
  apiKeyById: (userId, apiKeyId) => `${urlBase}users/${userId}/api-keys/${apiKeyId}`,

  organizationList: (preferencesObj = {}) =>
    `${urlCommonBase}organizations${getQueryParams(preferencesObj)}`,
  organizationSearches: () => `${urlCommonBase}organizations/searches`,
  organizationProjects: (organizationId, preferencesObj = {}) =>
    `${urlCommonBase}organizations/${organizationId}/projects${getQueryParams(preferencesObj)}`,
  organizationProjectsSearches: (organizationId) =>
    `${urlCommonBase}organizations/${organizationId}/projects/searches`,
  organizationUsers: (organizationId, preferencesObj = {}) =>
    `${urlCommonBase}organizations/${organizationId}/users${getQueryParams(preferencesObj)}`,
  organizationUserById: ({ organizationId, userId }) =>
    `${urlCommonBase}organizations/${organizationId}/users/${userId}`,
  organizationUserProjects: (organizationId, userId) =>
    `${urlCommonBase}organizations/${organizationId}/users/${userId}/projects`,
  organizationUserAssignments: (organizationId, userId) =>
    `${urlCommonBase}organizations/${organizationId}/users/${userId}`,
  organizationProjectById: ({ organizationId, projectId }) =>
    `${urlCommonBase}organizations/${organizationId}/projects/${projectId}`,
  organizationSettings: (organizationId) =>
    `${urlCommonBase}organizations/${organizationId}/settings`,
  organizationById: (organizationId) => `${urlCommonBase}organizations/${organizationId}`,
  organizationIntegrations: (organizationId) =>
    `${urlCommonBase}organizations/${organizationId}/integrations`,
  removeOrganizationIntegrationsByType: (organizationId, type) =>
    `${urlCommonBase}organizations/${organizationId}/integrations${getQueryParams({ type })}`,
  organizationIntegrationById: (organizationId, integrationId) =>
    `${urlCommonBase}organizations/${organizationId}/integrations/${integrationId}`,

  projectByName: (projectKey) => `${urlBase}project/${projectKey}`,
  project: (ids = []) => `${urlBase}project?ids=${ids.join(',')}`,
  projectNames: () => `${urlBase}project/names`,
  searchProjectNames: () => `${urlBase}project/names/search`,
  projectDefectType: (projectKey) => `${urlBase}${projectKey}/settings/sub-type`,
  projectDeleteDefectType: (projectKey, id) =>
    removeTrailingSlash(`${urlBase}${projectKey}/settings/sub-type/${id}`),
  projects: () => `${urlBase}project/list`,
  projectPreferences: (projectKey, filterId = '') =>
    removeTrailingSlash(`${urlBase}project/${projectKey}/preference/${filterId}`),
  projectUsers: (projectKey) => `${urlBase}project/${projectKey}/users`,
  searchUsers: (term) =>
    `${urlBase}users/search${getQueryParams({
      term,
    })}`,
  searchAllUsers: () => `${urlCommonBase}users/searches`,
  projectAddPattern: (projectKey) => `${urlBase}${projectKey}/settings/pattern`,
  projectUpdatePattern: (projectKey, patternId) =>
    `${urlBase}${projectKey}/settings/pattern/${patternId}`,
  projectUsernamesSearch:
    (projectKey) =>
    (searchTerm = '') =>
      `${urlBase}project/${projectKey}/usernames?filter.cnt.users=${searchTerm}`,
  projectIndex: (projectKey) => `${urlBase}project/${projectKey}/index`,
  projectLogTypes: (projectKey) => `${urlCommonBase}projects/${projectKey}/log-types`,
  projectLogTypeById: (projectKey, logTypeId) =>
    `${urlCommonBase}projects/${projectKey}/log-types/${logTypeId}`,

  projectStatus: (projectKey, interval) =>
    `${urlBase}project/list/${projectKey}${getQueryParams({
      interval,
    })}`,
  projectSearch: () => `${urlBase}project/list?filter.cnt.name=`,
  projectNameSearch: (searchTerm) => `${urlBase}project/names/search?term=${searchTerm}`,

  exportProjects: (filterEntities, sortingEntities = {}) =>
    `${urlBase}project/export${getQueryParams({
      view: CSV,
      ...createFilterQuery(filterEntities),
      ...sortingEntities,
    })}`,
  suite: (projectKey, suiteId) => removeTrailingSlash(`${urlBase}${projectKey}/item/${suiteId}`),

  notification: (projectKey) => `${urlBase}${projectKey}/settings/notification`,
  notificationById: (projectKey, notificationId) =>
    `${urlBase}${projectKey}/settings/notification/${notificationId}`,

  testCasesTags: (projectKey) => `${urlBase}project/${projectKey}/tms/test-case/attribute`,
  testCasesTagsBatch: (projectKey) =>
    `${urlBase}project/${projectKey}/tms/test-case/attributes/batch`,
  testItems: (projectKey, ids) =>
    removeTrailingSlash(`${urlBase}${projectKey}/item${getQueryParams({ ids })}`),
  testItemsWithProviderType: (projectKey, ids) =>
    `${urlBase}${projectKey}/item/v2${getQueryParams({ ids })}`,
  testItemsBulk: (projectKey) => `${urlBase}${projectKey}/item/bulk`,
  testItem: (projectKey, id = '') => removeTrailingSlash(`${urlBase}${projectKey}/item/${id}`),
  testItemStatistics: (projectKey) => `${urlBase}${projectKey}/item/statistics`,
  testItemUpdate: (projectKey, id = '') => `${urlBase}${projectKey}/item/${id}/update`,
  testItemsHistory: (projectKey, historyDepth, type, id) =>
    `${urlBase}${projectKey}/item/history${getQueryParams({
      historyDepth,
      type,
      'filter.eq.id': id,
    })}`,
  testItemsInfo: (projectKey) => `${urlBase}${projectKey}/item/info`,
  testItemSearch: (projectKey, searchParam = {}) => {
    return `${urlBase}${projectKey}/item/search${getQueryParams(searchParam)}`;
  },
  testItemsLinkIssues: (projectKey) => `${urlBase}${projectKey}/item/issue/link`,
  testItemsUnlinkIssues: (projectKey) => `${urlBase}${projectKey}/item/issue/unlink`,
  testItemAttributeKeysSearch:
    (projectKey, launch = '') =>
    (searchTerm = '') => {
      const params = {
        ...(launch ? { launch } : {}),
        'filter.cnt.attributeKey': searchTerm,
      };
      return `${urlBase}${projectKey}/item/attribute/keys${getQueryParams(params)}`;
    },
  testItemAttributeValuesSearch:
    (projectKey, launch = '', key = '') =>
    (searchTerm = '') => {
      const params = {
        ...(launch ? { launch } : {}),
        ...(key ? { 'filter.eq.attributeKey': key } : {}),
        'filter.cnt.attributeValue': searchTerm,
      };
      return `${urlBase}${projectKey}/item/attribute/values${getQueryParams(params)}`;
    },
  testItemBTSIssuesSearch:
    (projectKey) =>
    (searchTerm = '') =>
      `${urlBase}${projectKey}/item/ticket/ids/all?term=${searchTerm}`,

  logItem: (projectKey, itemId, level) =>
    `${urlBase}${projectKey}/log${getQueryParams({
      'filter.eq.item': itemId,
      ...(level && { 'filter.gte.level': level }),
      'page.page': 1,
      'page.size': 1,
      'page.sort': 'logTime,DESC',
    })}`,
  logItems: (projectKey, itemId, level) =>
    `${urlBase}${projectKey}/log/nested/${itemId}${getQueryParams({
      ...(level && { 'filter.gte.level': level }),
    })}`,
  errorLogs: (projectKey, itemId, level) =>
    `${urlBase}${projectKey}/log/locations/${itemId}${getQueryParams({
      ...(level && { 'filter.gte.level': level }),
    })}`,
  searchLogs: (projectKey, itemId, level) =>
    `${urlBase}${projectKey}/log/locations/search/${itemId}${getQueryParams({
      excludeLogContent: false,
      ...(level && { 'filter.gte.level': level }),
    })}`,
  logsUnderPath: (projectKey, path, excludedRetryParentId) =>
    `${urlBase}${projectKey}/log${getQueryParams({
      'filter.under.path': path,
      'filter.!ex.retryParentId': excludedRetryParentId,
    })}`,
  launchLogs: (projectKey, itemId, level) =>
    `${urlBase}${projectKey}/log${getQueryParams({
      'filter.eq.launch': itemId,
      ...(level && { 'filter.gte.level': level }),
    })}`,
  logItemActivity: (projectKey, itemId) =>
    removeTrailingSlash(`${urlBase}${projectKey}/activity/item/${itemId}`),
  testCaseActivity: (projectKey, testCaseId, query = {}) =>
    removeTrailingSlash(
      `${urlBase}${projectKey}/activity/test-case/${testCaseId}${getQueryParams(query)}`,
    ),
  logItemStackTrace: (projectKey, path, pageSize) =>
    `${urlBase}${projectKey}/log${getQueryParams({
      'filter.under.path': path,
      'page.page': 1,
      'page.size': pageSize,
      'filter.gte.level': 'ERROR',
      'page.sort': 'logTime,DESC',
    })}`,
  logSearch: (projectKey, itemId) => `${urlBase}${projectKey}/log/search/${itemId}`,
  bulkLastLogs: (projectKey) => `${urlBase}${projectKey}/log/under`,
  users: (ids = []) => `${urlBase}users?ids=${ids.join(',')}`,
  invitation: (uuid) => `${urlCommonBase}invitations/${uuid}`,
  userRegistration: () => `${urlBase}users/registration`,
  userPasswordReset: () => `${urlBase}users/password/reset`,
  userPasswordResetToken: (token) => `${urlBase}users/password/reset/${token}`,
  userPasswordRestore: () => `${urlBase}users/password/restore`,
  userChangePassword: () => `${urlBase}users/password/change`,
  userInfo: (userId) => `${urlBase}users/${userId}`,
  deleteUsers: (ids) => `${urlBase}users${getQueryParams({ ids })}`,
  userInviteInternal: (projectKey) => `${urlBase}project/${projectKey}/assign`,
  userInviteExternal: () => `${urlBase}users/bid`,
  userUnassign: (projectKey) => `${urlBase}project/${projectKey}/unassign`,
  userInvitations: () => `${urlCommonBase}invitations`,

  generateDemoData: (projectKey) => `${urlBase}demo/${projectKey}/generate`,
  getFileById: (projectKey, dataId, loadThumbnail) =>
    `${urlBase}data/${projectKey}/${dataId}${getQueryParams({ loadThumbnail })}`,

  createStreamLink: (projectKey, dataId) => `${urlBase}data/${projectKey}/streams/${dataId}/link`,

  githubAuthSettings: () => `${urlCommonBase}settings/oauth/github`, // TODO: to be changed in the future
  analyticsServerSettings: () => `${urlBase}settings/analytics`,
  events: () => `${urlCommonBase}activities/searches`,
  searchEventsBySubjectName:
    (projectName) =>
    (searchTerm = '') =>
      `${urlBase}activities/${projectName}/subjectName?filter.cnt.subjectName=${searchTerm}`,

  exportUsers: (filterEntities) =>
    `${urlBase}users/export${getQueryParams({
      view: 'csv',
      ...createFilterQuery(filterEntities),
    })}`,

  appInfoApi: () => `${urlCommonBase}info`,
  appInfoUi: () => `${uiInfoBase}info`,

  grafanaSession: () => `${urlBase}integration/grafana/session`,

  // marketplace catalogue: plural, and deliberately not the singular `plugin` above
  marketplaceCatalogue: ({ q, category } = {}) =>
    `${urlBase}plugins${getQueryParams({ q: q || undefined, category: category || undefined })}`,
  marketplacePluginDetail: (registryId) => `${urlBase}plugins/${registryId}`,
  marketplacePluginInstall: (registryId) => `${urlBase}plugins/${registryId}/install`,
  // the key goes in through PUT and is never read back: GET answers {configured, customerId}
  marketplaceLicence: () => `${urlBase}plugins/licence`,

  plugin: () => `${urlBase}plugin`,
  pluginById: (pluginId) => `${urlBase}plugin/${pluginId}`,
  pluginPublic: () => `${urlBase}plugin/public`,
  pluginPublicFile: (pluginName, fileKey) =>
    `${urlBase}plugin/public/${pluginName}/file/${fileKey}`,
  pluginCommandCommon: (projectKey, pluginName, command) =>
    `${urlBase}plugin/${projectKey}/${pluginName}/common/${command}`,
  pluginCommandPublic: (pluginName, command) => `${urlBase}plugin/public/${pluginName}/${command}`,
  pluginsCommandsCommon: (pluginName, command) =>
    `${urlCommonBase}plugins/${pluginName}/commands/${command}`,
  globalIntegrationsByPluginName: (pluginName = '') =>
    `${urlBase}integration/global/all/${pluginName}`,
  projectIntegrationByIdCommand: (projectKey, integrationId, command) =>
    `${urlBase}integration/${projectKey}/${integrationId}/${command}`,
  newProjectIntegration: (projectKey, pluginName) =>
    `${urlBase}integration/${projectKey}/${pluginName}`,
  newGlobalIntegration: (pluginName) => `${urlBase}integration/${pluginName}`,
  projectIntegration: (projectKey, integrationId) =>
    `${urlBase}integration/${projectKey}/${integrationId}`,
  globalIntegration: (integrationId) => `${urlBase}integration/${integrationId}`,
  removeProjectIntegrationByType: (projectKey, type) =>
    `${urlBase}integration/${projectKey}/all/${type}`,
  pluginFileImport: (projectKey, pluginName) =>
    `${urlBase}plugin/${projectKey}/${pluginName}/import`,

  btsIntegrationIssueTypes: (projectKey, integrationId) =>
    `${urlBase}bts/${projectKey}/${integrationId}/issue_types`,
  btsGlobalIntegrationIssueTypes: (integrationId) => `${urlBase}bts/${integrationId}/issue_types`,
  btsIntegrationFieldsSet: (projectKey, integrationId, issueType) =>
    `${urlBase}bts/${projectKey}/${integrationId}/fields-set?issueType=${issueType}`,
  btsGlobalIntegrationFieldsSet: (integrationId, issueType) =>
    `${urlBase}bts/${integrationId}/fields-set?issueType=${issueType}`,
  btsIntegrationPostTicket: (projectKey, integrationId) =>
    `${urlBase}bts/${projectKey}/${integrationId}/ticket`,
  runUniqueErrorAnalysis: (projectKey) => `${urlBase}${projectKey}/launch/cluster`,
  clusterByLaunchId: (projectKey, launchId, query) =>
    `${urlBase}${projectKey}/launch/cluster/${launchId}${getQueryParams(query)}`,
  onboarding: (page = 'GENERAL') => `${urlBase}onboarding?page=${page}`,
  instanceSettings: () => `${urlBase}settings`,

  testCaseDetails: (projectKey, testCaseId) =>
    `${urlBase}project/${projectKey}/tms/test-case/${testCaseId}`,
  testPlanTestCaseDetails: (projectKey, testPlanId, testCaseId) =>
    `${urlBase}project/${projectKey}/tms/test-plan/${testPlanId}/test-case/${testCaseId}`,
  testCasesBatch: (projectKey) => `${urlBase}project/${projectKey}/tms/test-case/batch`,
  testCaseBatchDuplicate: (projectKey) =>
    `${urlBase}project/${projectKey}/tms/test-case/batch/duplicate`,
  testCases: (projectKey, query = {}) =>
    `${urlBase}project/${projectKey}/tms/test-case${getQueryParams(query)}`,
  testPlanTestCases: (projectKey, id, query = {}) =>
    `${urlBase}project/${projectKey}/tms/test-plan/${id}/test-case${getQueryParams(query)}`,
  testPlan: (projectKey, query = {}) =>
    `${urlBase}project/${projectKey}/tms/test-plan${getQueryParams(query)}`,
  testPlanNameSearch:
    (projectKey) =>
    (search = '') =>
      `${urlBase}project/${projectKey}/tms/test-plan/name${getQueryParams({
        limit: 20,
        ...(search ? { search } : {}),
      })}`,
  tmsMilestone: (projectKey, query = {}) =>
    `${urlBase}project/${projectKey}/tms/milestone${getQueryParams(query)}`,
  tmsMilestoneById: (projectKey, milestoneId) =>
    `${urlBase}project/${projectKey}/tms/milestone/${milestoneId}`,
  tmsMilestoneDuplicate: (projectKey, milestoneId) =>
    `${urlBase}project/${projectKey}/tms/milestone/${milestoneId}/duplicate`,
  tmsMilestoneAddTestPlan: (projectKey, milestoneId, testPlanId) =>
    `${urlBase}project/${projectKey}/tms/milestone/${milestoneId}/test-plan/${testPlanId}`,
  testPlanTestCasesBatch: (projectKey, testPlanId) =>
    `${urlBase}project/${projectKey}/tms/test-plan/${testPlanId}/test-case/batch`,
  testPlanById: (projectKey, testPlanId) =>
    `${urlBase}project/${projectKey}/tms/test-plan/${testPlanId}`,
  testPlanDuplicate: (projectKey, testPlanId) =>
    `${urlBase}project/${projectKey}/tms/test-plan/${testPlanId}/duplicate`,
  testFolders: (projectKey) => `${urlBase}project/${projectKey}/tms/folder`,
  testFolderSearches: (projectKey) =>
    `${urlCommonBase}projects/${projectKey}/test-folders/searches`,
  testFolderDuplicate: (projectKey, folderId) =>
    `${urlBase}project/${projectKey}/tms/folder/${folderId}/duplicate`,
  folder: (projectKey, folderId) => `${urlBase}project/${projectKey}/tms/folder/${folderId}`,
  attachmentThumbnail: (projectKey, attachmentId) =>
    `${urlBase}project/${projectKey}/tms/attachment/${attachmentId}/thumbnail`,
  tmsAttachmentUpload: (projectKey) => `${urlBase}project/${projectKey}/tms/attachment/upload`,
  tmsAttachmentDownload: (projectKey, attachmentId) =>
    `${urlBase}project/${projectKey}/tms/attachment/${attachmentId}`,
  manualLaunchesList: (projectKey) => `${urlBase}/${projectKey}/launch`,
  manualLaunchById: (projectKey, launchId) =>
    `${urlBase}project/${projectKey}/launch/manual/${launchId}`,
  manualLaunchesListPagination: (projectKey, query = {}) =>
    `${urlBase}project/${projectKey}/launch/manual${getQueryParams(query)}`,
  manualLaunchFolders: (projectKey, launchId, query = {}) =>
    `${urlBase}project/${projectKey}/launch/manual/${launchId}/folder${getQueryParams(query)}`,
  manualLaunchTestCaseExecutions: (projectKey, launchId, query = {}) =>
    `${urlBase}project/${projectKey}/launch/manual/${launchId}/test-case/execution${getQueryParams(query)}`,
  manualLaunchExecutionById: (projectKey, launchId, executionId) =>
    `${urlBase}project/${projectKey}/launch/manual/${launchId}/test-case/execution/${executionId}`,
  manualLaunch: (projectKey) => `${urlBase}project/${projectKey}/launch/manual`,
  addTestCaseToLaunch: (projectKey, launchId) =>
    `${urlBase}project/${projectKey}/launch/manual/${launchId}/test-case`,
  batchAddTestCasesToLaunch: (projectKey, launchId) =>
    `${urlBase}project/${projectKey}/launch/manual/${launchId}/test-case/batch`,
  deleteExecutionFromLaunch: (projectKey, launchId, executionId) =>
    `${urlBase}project/${projectKey}/launch/manual/${launchId}/test-case/execution/${executionId}`,
  batchDeleteExecutionsFromLaunch: (projectKey, launchId) =>
    `${urlBase}project/${projectKey}/launch/manual/${launchId}/test-case/execution`,
  importTestCase: (projectKey, query = {}) =>
    `${urlBase}project/${projectKey}/tms/test-case/import${getQueryParams(query)}`,
  tmsAttributes: (projectKey, query = {}) =>
    `${urlBase}project/${projectKey}/tms/attribute${getQueryParams(query)}`,
  createTmsAttribute: (projectKey) => `${urlBase}project/${projectKey}/tms/attribute`,
  tmsAttributeKeysSearch: (projectKey, query = {}) =>
    `${urlBase}project/${projectKey}/tms/attribute/key${getQueryParams(query)}`,
  tmsAttributeValuesSearch: (projectKey, query = {}) =>
    `${urlBase}project/${projectKey}/tms/attribute/value${getQueryParams(query)}`,

  // AI Factory · DF Bootcamp 2026 PoC (Jira epic EPMRPP-118192). This is a FRONTEND PROPOSAL,
  // not an agreed backend contract (open ask F8) — mocked until the endpoint status board in
  // docs/ai-factory-poc/05-backend-contract.md §0 says integrated. IDs below (P*, C*, L*, R*,
  // F*, A*) refer to that document's sections.
  pipelineCatalog: (projectKey, query = {}) =>
    `${urlBase}project/${projectKey}/pipeline${getQueryParams(query)}`, // LP1
  pipelineCatalogIterations: (projectKey, pipelineId, query = {}) =>
    `${urlBase}project/${projectKey}/pipeline/${pipelineId}/iteration${getQueryParams(query)}`, // LP2
  pipelineIterationById: (projectKey, iterationId) =>
    `${urlBase}project/${projectKey}/pipeline/iteration/${iterationId}`, // LP3
  pipelineStageTrace: (projectKey, iterationId, stageKey, attempt) =>
    `${urlBase}project/${projectKey}/pipeline/iteration/${iterationId}/stage/${encodeURIComponent(stageKey)}/trace${getQueryParams(attempt === undefined ? {} : { attempt })}`,
  pipelineStageTraceAttempts: (projectKey, iterationId, stageKey) =>
    `${urlBase}project/${projectKey}/pipeline/iteration/${iterationId}/stage/${encodeURIComponent(stageKey)}/trace/attempts`,
  retryPipelineStage: (projectKey, iterationId, stageId) =>
    `${urlBase}project/${encodeURIComponent(projectKey)}/pipeline/iteration/${iterationId}/stage/${stageId}/retry`,
  pipelineIterationComparison: (projectKey, iterationId, withIterationId) =>
    `${urlBase}project/${projectKey}/pipeline/iteration/${iterationId}/compare${getQueryParams({
      with: withIterationId,
    })}`, // LP4
  pipelineById: (projectKey, pipelineId) =>
    `${urlBase}project/${projectKey}/pipeline/${pipelineId}`, // LP5
  pipelineCiConnection: (projectKey, pipelineId) =>
    `${urlBase}project/${encodeURIComponent(projectKey)}/pipeline/${pipelineId}/ci-connection`,
  tmsPipelineSettings: (projectKey, pipelineId) =>
    `${urlBase}project/${projectKey}/tms/pipeline/${pipelineId}/settings`, // P4

  projectQualityStandard: (projectKey) => `${urlBase}project/${projectKey}/tms/quality-standard`,

  testCaseAi: (projectKey, testCaseId) =>
    `${urlBase}project/${projectKey}/tms/test-case/${testCaseId}/ai`, // C2

  testCaseLifecycle: (projectKey, testCaseId) =>
    `${urlBase}project/${projectKey}/tms/test-case/${testCaseId}/lifecycle`, // L1
  testCaseLifecycleBatch: (projectKey) =>
    `${urlBase}project/${projectKey}/tms/test-case/lifecycle/batch`, // L2

  liveTestCaseFixRounds: (projectKey, testCaseId) =>
    `${urlBase}project/${projectKey}/tms/test-case/${testCaseId}/review/fix-round`,
  liveTestCaseFixRoundById: (projectKey, testCaseId, fixRoundId) =>
    `${urlBase}project/${projectKey}/tms/test-case/${testCaseId}/review/fix-round/${fixRoundId}`,

  liveTestCaseReview: (projectKey, testCaseId) =>
    `${urlBase}project/${projectKey}/tms/test-case/${testCaseId}/review`,
  liveTestCaseReviewComments: (projectKey, testCaseId) =>
    `${urlBase}project/${projectKey}/tms/test-case/${testCaseId}/review/comment`,
  liveTestCaseReviewCommentById: (projectKey, testCaseId, commentId) =>
    `${urlBase}project/${projectKey}/tms/test-case/${testCaseId}/review/comment/${commentId}`,

  testCaseReviewComments: (projectKey, testCaseId) =>
    `${urlBase}project/${projectKey}/tms/test-case/${testCaseId}/review-comment`, // R1
  testCaseReviewCommentById: (projectKey, testCaseId, commentId) =>
    `${urlBase}project/${projectKey}/tms/test-case/${testCaseId}/review-comment/${commentId}`, // R2
  discardTestCaseReviewComments: (projectKey, testCaseId) =>
    `${urlBase}project/${projectKey}/tms/test-case/${testCaseId}/review-comment${getQueryParams({
      state: 'PENDING',
    })}`, // R3

  testCaseFixRounds: (projectKey, testCaseId) =>
    `${urlBase}project/${projectKey}/tms/test-case/${testCaseId}/fix-round`, // F1 (POST) / F2 (GET)

  tmsAutomationEnvironments: (projectKey) =>
    `${urlBase}project/${projectKey}/tms/automation/environment`, // A1
  tmsAutomation: (projectKey) => `${urlBase}project/${projectKey}/tms/automation`, // A2
};
