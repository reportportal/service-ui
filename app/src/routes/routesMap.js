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

import { redirect, actionToPath, pathToAction } from 'redux-first-router';
import qs from 'qs';
import {
  userInfoSelector,
  getUserSettingsFromStorage,
  isAdminSelector,
  activeProjectKeySelector,
} from 'controllers/user';
import {
  LOGIN_PAGE,
  REGISTRATION_PAGE,
  PROJECT_DASHBOARD_PAGE,
  PROJECT_PAGE,
  PROJECT_DASHBOARD_ITEM_PAGE,
  PROJECT_DASHBOARD_PRINT_PAGE,
  PROJECT_SETTINGS_TAB_PAGE,
  PROJECT_LOG_PAGE,
  PROJECT_USERDEBUG_LOG_PAGE,
  PROJECT_USERDEBUG_PAGE,
  HISTORY_PAGE,
  UNIQUE_ERRORS_PAGE,
  ALL_USERS_PAGE,
  SERVER_SETTINGS_PAGE,
  SERVER_SETTINGS_TAB_PAGE,
  LAUNCHES_PAGE,
  MANUAL_LAUNCHES_PAGE,
  MANUAL_LAUNCH_DETAILS_PAGE,
  MANUAL_LAUNCH_EXECUTION_PAGE,
  PROJECT_LAUNCHES_PAGE,
  PLUGINS_PAGE,
  NOT_FOUND,
  OAUTH_SUCCESS,
  HOME_PAGE,
  TEST_ITEM_PAGE,
  pageSelector,
  clearPageStateAction,
  PLUGIN_UI_EXTENSION_ADMIN_PAGE,
  ACCOUNT_REMOVED_PAGE,
  PROJECT_PLUGIN_PAGE,
  ORGANIZATION_PLUGIN_PAGE,
  ORGANIZATION_PROJECTS_PAGE,
  ORGANIZATION_USERS_PAGE,
  ORGANIZATION_SETTINGS_PAGE,
  ORGANIZATION_SETTINGS_TAB_PAGE,
  USER_PROFILE_PAGE,
  USER_PROFILE_PAGE_ORGANIZATION_LEVEL,
  USER_PROFILE_PAGE_PROJECT_LEVEL,
  USER_PROFILE_SUB_PAGE,
  USER_PROFILE_SUB_PAGE_ORGANIZATION_LEVEL,
  USER_PROFILE_SUB_PAGE_PROJECT_LEVEL,
  ORGANIZATIONS_PAGE,
  ORGANIZATIONS_ACTIVITY_PAGE,
  PRODUCT_VERSIONS_TAB_PAGE,
  PRODUCT_VERSIONS_PAGE,
  TEST_CASE_LIBRARY_PAGE,
} from 'controllers/pages';
import {
  GENERAL,
  ACCESS_CONFIGURATION,
  ANALYTICS,
  LINKS_AND_BRANDING,
  FEATURES,
} from 'common/constants/settingsTabs';
import { ANONYMOUS_REDIRECT_PATH_STORAGE_KEY, isAuthorizedSelector } from 'controllers/auth';
import {
  fetchDashboardsAction,
  fetchDashboardAction,
  changeFullWidthModeAction,
  changeVisibilityTypeAction,
} from 'controllers/dashboard';
import {
  fetchLaunchesAction,
  setDebugMode,
  unselectAllLaunchesAction,
  launchDistinctSelector,
} from 'controllers/launch';
import { fetchPluginsAction, fetchGlobalIntegrationsAction } from 'controllers/plugins';
import { fetchTestItemsAction, setLevelAction } from 'controllers/testItem';
import { fetchFiltersPageAction } from 'controllers/filter';
import { fetchMembersAction } from 'controllers/members';
import { fetchAllUsersAction } from 'controllers/instance/allUsers/actionCreators';
import { fetchLogPageData } from 'controllers/log';
import { fetchHistoryPageInfoAction } from 'controllers/itemsHistory';
import { setSessionItem, updateStorageItem } from 'common/utils/storageUtils';
import { fetchClustersAction } from 'controllers/uniqueErrors';
import { GET_TEST_CASE_DETAILS, getFoldersAction } from 'controllers/testCase';
import { LAST_VISITED_PATH_STORAGE_KEY } from 'controllers/initialData/constants';
import {
  API_KEYS_ROUTE,
  CONFIG_EXAMPLES_ROUTE,
  ASSIGNMENTS_ROUTE,
  MCP_ROUTE,
} from 'common/constants/userProfileRoutes';
import { parseQueryToFilterEntityAction } from 'controllers/filter/actionCreators';
import { fetchFilteredOrganizationsAction } from 'controllers/instance/organizations';
import { fetchProjectAction, projectKeySelector } from 'controllers/project';
import {
  prepareActiveOrganizationProjectsAction,
  prepareActiveOrganizationSettingsAction,
} from 'controllers/organization/actionCreators';
import { prepareActiveOrganizationUsersAction } from 'controllers/organization/users';
import { LIST_OF_VERSIONS } from 'pages/inside/productVersionsPage/constants';
import {
  PRODUCT_VERSION_PAGE,
  PRODUCT_VERSION_TAB_PAGE,
  PROJECT_MILESTONES_PAGE,
  PROJECT_TEST_PLAN_DETAILS_PAGE,
  PROJECT_PIPELINES_PAGE,
  PROJECT_PIPELINE_ITERATION_PAGE,
  PROJECT_PIPELINE_STAGE_TRACE_PAGE,
  PROJECT_PIPELINE_COMPARISON_PAGE,
} from 'controllers/pages/constants';
import {
  getPipelinesAction,
  getPipelineIterationDetailsAction,
} from 'controllers/aiFactory/pipelines';
import { isAiFactoryEnabled } from 'controllers/aiFactory';
import { DOCUMENTATION } from 'pages/inside/productVersionPage/constants';
import { pageRendering, ANONYMOUS_ACCESS, ADMIN_ACCESS } from './constants';
import { fetchOrganizationEventsDataAction } from 'controllers/instance/actionCreators';
import { canSeeActivityOption } from 'common/utils/permissions';
import {
  getTestPlanAction,
  TEST_PLAN_TEST_CASES_NAMESPACE,
  defaultTestPlanTestCasesQueryParams,
} from 'controllers/testPlan';
import {
  getMilestonesAction,
  MILESTONES_NAMESPACE,
  defaultMilestoneQueryParams,
} from 'controllers/milestone';
import {
  MANUAL_LAUNCHES_NAMESPACE,
  defaultManualLaunchesQueryParams,
  getManualLaunchesAction,
  getManualLaunchAction,
  getManualLaunchFoldersAction,
  getManualLaunchTestCaseExecutionsAction,
  getManualLaunchExecutionAction,
  buildGetManualLaunchTestCaseExecutionsParams,
  getManualLaunchDetailsFetchParams,
} from 'controllers/manualLaunch';
import {
  MANUAL_LAUNCHES_FILTER_URL_KEYS,
  resolveFilterCompositeAttributeForApi,
  resolveFilterRetentionPolicyForApi,
} from 'common/manualLaunches/manualLaunchesFilterUrl';
import { getRouterParams } from 'common/utils';
import { importantLaunchesEnabledSelector } from 'controllers/appInfo';

const redirectRoute = (path, createNewAction, onRedirect = () => {}) => ({
  path,
  isRedirectOnly: true,
  thunk: (dispatch, getState) => {
    const { location } = getState();
    const newAction = createNewAction(location.payload, getState);
    onRedirect(dispatch);
    dispatch(redirect(newAction));
  },
});

const getLastPathRoute = (userId) => {
  const userSettings = getUserSettingsFromStorage(userId);
  if (userSettings?.lastPath) {
    const lastPathAction = pathToAction(userSettings.lastPath, routesMap, qs);
    // a stale path that no longer resolves must not send the user to "page not found"
    return lastPathAction.type === NOT_FOUND ? null : lastPathAction;
  }
  return null;
};

// Pages that make no sense as a place to return to after login / when opening /login.
const shouldStoreLastPath = (pageType) =>
  pageType !== NOT_FOUND &&
  pageType !== OAUTH_SUCCESS &&
  pageType !== PROJECT_DASHBOARD_PRINT_PAGE &&
  !routesMap[pageType]?.isRedirectOnly;

/*
 * Define the correct redirect route based on user assignments.
 * See EPMRPP-105682:
 * a) instance only — 'All organizations' page
 * b) single project — project 'Dashboards' page
 * c) one organization, several projects — organization 'Projects' page
 * d) several organizations — 'All organizations' page
 * e) one organization only — organization 'Projects' page
 */
export const getRedirectRoute = (user) => {
  const assignedOrganizations = user?.assignedOrganizations || {};
  const assignedProjects = user?.assignedProjects || {};
  const orgCount = Object.keys(assignedOrganizations).length;
  const projCount = Object.keys(assignedProjects).length;

  // Single project — find its organization and go to project dashboard
  if (projCount === 1) {
    const project = Object.values(assignedProjects)[0];
    const organization = Object.values(assignedOrganizations).find(
      (org) => org.organizationId === project.organizationId,
    );
    if (organization) {
      return {
        type: PROJECT_DASHBOARD_PAGE,
        payload: {
          organizationSlug: organization.organizationSlug,
          projectSlug: project.projectSlug,
        },
      };
    }
  }

  // Single organization — go to organization projects page
  if (orgCount === 1) {
    const organization = Object.values(assignedOrganizations)[0];
    return {
      type: ORGANIZATION_PROJECTS_PAGE,
      payload: { organizationSlug: organization.organizationSlug },
    };
  }

  // No assignments, multiple organizations, or fallback
  return { type: ORGANIZATIONS_PAGE };
};

const routesMap = {
  [HOME_PAGE]: redirectRoute('/', (payload) => ({ type: LOGIN_PAGE, payload })),

  [LOGIN_PAGE]: '/login',
  [ACCOUNT_REMOVED_PAGE]: '/accountRemoved',
  [REGISTRATION_PAGE]: '/registration',
  [OAUTH_SUCCESS]: '/authSuccess',
  [NOT_FOUND]: '/notfound',

  [USER_PROFILE_PAGE]: redirectRoute('/userProfile', () => ({
    type: USER_PROFILE_SUB_PAGE,
    payload: { profileRoute: ASSIGNMENTS_ROUTE },
  })),

  [USER_PROFILE_SUB_PAGE]: `/userProfile/:profileRoute(${ASSIGNMENTS_ROUTE}|${API_KEYS_ROUTE}|${CONFIG_EXAMPLES_ROUTE}|${MCP_ROUTE})`,

  [USER_PROFILE_PAGE_ORGANIZATION_LEVEL]: redirectRoute(
    '/organizations/:organizationSlug/userProfile',
    ({ organizationSlug }) => ({
      type: USER_PROFILE_SUB_PAGE_ORGANIZATION_LEVEL,
      payload: { organizationSlug, profileRoute: ASSIGNMENTS_ROUTE },
    }),
  ),

  [USER_PROFILE_SUB_PAGE_ORGANIZATION_LEVEL]: `/organizations/:organizationSlug/userProfile/:profileRoute(${ASSIGNMENTS_ROUTE}|${API_KEYS_ROUTE}|${CONFIG_EXAMPLES_ROUTE}|${MCP_ROUTE})`,

  [USER_PROFILE_PAGE_PROJECT_LEVEL]: redirectRoute(
    '/organizations/:organizationSlug/projects/:projectSlug/userProfile',
    (payload) => ({
      type: USER_PROFILE_SUB_PAGE_PROJECT_LEVEL,
      payload: { ...payload, profileRoute: ASSIGNMENTS_ROUTE },
    }),
  ),

  [USER_PROFILE_SUB_PAGE_PROJECT_LEVEL]: `/organizations/:organizationSlug/projects/:projectSlug/userProfile/:profileRoute(${ASSIGNMENTS_ROUTE}|${API_KEYS_ROUTE}|${CONFIG_EXAMPLES_ROUTE}|${MCP_ROUTE})`,

  API_PAGE_INSTANCE_LEVEL: '/api',
  API_PAGE_ORGANIZATION_LEVEL: '/organizations/:organizationSlug/api',
  API_PAGE_PROJECT_LEVEL: '/organizations/:organizationSlug/projects/:projectSlug/api',

  EXPLORE_CLOUD_PAGE_INSTANCE_LEVEL: '/explore-cloud',
  EXPLORE_CLOUD_PAGE_ORGANIZATION_LEVEL: '/organizations/:organizationSlug/explore-cloud',
  EXPLORE_CLOUD_PAGE_PROJECT_LEVEL:
    '/organizations/:organizationSlug/projects/:projectSlug/explore-cloud',

  [ALL_USERS_PAGE]: {
    path: '/users',
    thunk: (dispatch) => dispatch(fetchAllUsersAction()),
  },
  [SERVER_SETTINGS_PAGE]: redirectRoute('/settings', () => ({
    type: SERVER_SETTINGS_TAB_PAGE,
    payload: { settingsTab: ACCESS_CONFIGURATION },
  })),
  [SERVER_SETTINGS_TAB_PAGE]: `/settings/:settingsTab(${ACCESS_CONFIGURATION}|${FEATURES}|${ANALYTICS}|${LINKS_AND_BRANDING})`,
  [PLUGINS_PAGE]: {
    path: '/plugins',
    thunk: (dispatch) => {
      dispatch(fetchPluginsAction());
      dispatch(fetchGlobalIntegrationsAction());
    },
  },

  [ORGANIZATIONS_PAGE]: {
    path: '/organizations',
    thunk: (dispatch) => {
      dispatch(fetchFilteredOrganizationsAction());
    },
  },

  [ORGANIZATIONS_ACTIVITY_PAGE]: {
    path: '/organizations/:organizationSlug/activity',
    thunk: (dispatch, getState) => {
      const state = getState();
      const hasAccess = canSeeActivityOption({ userRole: state.user.info.userRole });

      if (!hasAccess) {
        return dispatch(redirect({ type: ORGANIZATIONS_PAGE }));
      }

      const {
        location: { payload },
      } = state;
      dispatch(fetchOrganizationEventsDataAction(payload));
    },
  },

  [ORGANIZATION_PROJECTS_PAGE]: {
    path: '/organizations/:organizationSlug/projects',
    thunk: (dispatch, getState) => {
      const {
        location: { payload },
      } = getState();
      dispatch(prepareActiveOrganizationProjectsAction(payload));
    },
  },

  [ORGANIZATION_USERS_PAGE]: {
    path: '/organizations/:organizationSlug/users',
    thunk: (dispatch, getState) => {
      const {
        location: { payload },
      } = getState();
      dispatch(prepareActiveOrganizationUsersAction(payload));
    },
  },

  [ORGANIZATION_SETTINGS_PAGE]: redirectRoute(
    '/organizations/:organizationSlug/settings',
    (payload) => ({
      type: ORGANIZATION_SETTINGS_TAB_PAGE,
      payload: { ...payload, settingsTab: GENERAL },
    }),
  ),

  [ORGANIZATION_SETTINGS_TAB_PAGE]: {
    path: `/organizations/:organizationSlug/settings/:settingsTab/:subTab*`,
    thunk: (dispatch, getState) => {
      const {
        location: { payload },
      } = getState();
      // Organization settings are shown on the General tab only.
      if (payload.settingsTab === GENERAL) {
        dispatch(prepareActiveOrganizationSettingsAction(payload));
      }
    },
  },

  [PROJECT_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug',
    thunk: (dispatch, getState) => {
      const state = getState();
      dispatch(
        redirect({
          type: PROJECT_DASHBOARD_PAGE,
          payload: {
            organizationSlug: state.location.payload.organizationSlug,
            projectSlug: state.location.payload.projectSlug,
          },
        }),
      );
    },
  },
  [PROJECT_DASHBOARD_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/dashboard',
    thunk: (dispatch) => {
      dispatch(fetchDashboardsAction());
      dispatch(changeVisibilityTypeAction());
    },
  },
  [PROJECT_DASHBOARD_ITEM_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/dashboard/:dashboardId',
    thunk: (dispatch) => {
      dispatch(changeFullWidthModeAction());
      dispatch(fetchDashboardAction());
    },
  },
  [PROJECT_DASHBOARD_PRINT_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/dashboard/:dashboardId/print',
    thunk: (dispatch) => {
      dispatch(fetchDashboardAction());
    },
  },
  [LAUNCHES_PAGE]: redirectRoute(
    '/organizations/:organizationSlug/projects/:projectSlug/launches',
    (payload, getState) => ({
      type: PROJECT_LAUNCHES_PAGE,
      payload: { ...payload, filterId: launchDistinctSelector(getState()) },
    }),
    (dispatch) => {
      dispatch(unselectAllLaunchesAction());
    },
  ),
  [MANUAL_LAUNCHES_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/manualLaunches',
    thunk: (dispatch, getState) => {
      const state = getState();
      const { offset, limit } = getRouterParams({
        namespace: MANUAL_LAUNCHES_NAMESPACE,
        defaultParams: defaultManualLaunchesQueryParams,
        state,
      });

      const { searchQuery, ...query } = state.location?.query ?? {};

      const rawStatuses = query[MANUAL_LAUNCHES_FILTER_URL_KEYS.STATUSES];
      const filterStatuses = rawStatuses ? rawStatuses.split(',').filter(Boolean) : undefined;

      const rawStartTimeFrom = query[MANUAL_LAUNCHES_FILTER_URL_KEYS.START_TIME_FROM];
      const filterStartTimeFrom = rawStartTimeFrom ? Number(rawStartTimeFrom) : undefined;

      const rawStartTimeTo = query[MANUAL_LAUNCHES_FILTER_URL_KEYS.START_TIME_TO];
      const filterEndTimeTo = rawStartTimeTo ? Number(rawStartTimeTo) : undefined;

      dispatch(
        getManualLaunchesAction({
          offset,
          limit,
          searchQuery,
          filterStatuses,
          filterCompletion: query[MANUAL_LAUNCHES_FILTER_URL_KEYS.COMPLETION] || undefined,
          filterRetentionPolicy: importantLaunchesEnabledSelector(state)
            ? resolveFilterRetentionPolicyForApi(query)
            : undefined,
          filterStartTimeFrom: Number.isFinite(filterStartTimeFrom)
            ? filterStartTimeFrom
            : undefined,
          filterEndTimeTo: Number.isFinite(filterEndTimeTo) ? filterEndTimeTo : undefined,
          filterTestPlan: query[MANUAL_LAUNCHES_FILTER_URL_KEYS.TEST_PLAN] || undefined,
          filterCompositeAttribute: resolveFilterCompositeAttributeForApi(query),
        }),
      );
    },
  },
  [MANUAL_LAUNCH_EXECUTION_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/manualLaunches/:launchId/testCase/:testCaseId/execution/:executionId',
    thunk: (dispatch, getState) => {
      const state = getState();
      const { launchId, executionId } = state.location?.payload || {};

      if (launchId && executionId) {
        dispatch(getManualLaunchAction({ launchId }));
        dispatch(getManualLaunchFoldersAction({ launchId }));
        dispatch(getManualLaunchExecutionAction({ launchId, executionId }));
      }
    },
  },
  [MANUAL_LAUNCH_DETAILS_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/manualLaunches/:launchId/:manualLaunchPageRoute*',
    thunk: (dispatch, getState) => {
      const state = getState();
      const params = getManualLaunchDetailsFetchParams(state);
      const { launchId, filterPriorities, filterTags, statusFilter } = params;

      if (launchId) {
        dispatch(getManualLaunchAction({ launchId }));

        // Load folders
        dispatch(
          getManualLaunchFoldersAction({
            launchId,
            offset: 0,
            limit: 100,
            ...(filterPriorities && { filterPriorities }),
            ...(filterTags && { filterTags }),
            ...(statusFilter && { statusFilter }),
          }),
        );

        const executionsParams = buildGetManualLaunchTestCaseExecutionsParams(params);

        if (executionsParams) {
          dispatch(getManualLaunchTestCaseExecutionsAction(executionsParams));
        }
      }
    },
  },
  [PROJECT_LAUNCHES_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/launches/:filterId',
    thunk: (dispatch) => {
      dispatch(setDebugMode(false));
      dispatch(setLevelAction(''));
      dispatch(parseQueryToFilterEntityAction());
    },
  },
  [HISTORY_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/launches/:filterId/:testItemIds+/history',
    thunk: (dispatch) => {
      dispatch(fetchHistoryPageInfoAction());
    },
  },
  [UNIQUE_ERRORS_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/launches/:filterId/:testItemIds+/uniqueErrors',
    thunk: (dispatch) => {
      dispatch(fetchClustersAction());
    },
  },
  PROJECT_FILTERS_PAGE: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/filters',
    thunk: (dispatch, getState, { action }) => {
      const location = action.meta?.location || {};
      dispatch(fetchFiltersPageAction(location.kind !== 'load'));
    },
  },
  [PROJECT_LOG_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/launches/:filterId/:testItemIds+/log',
    thunk: (dispatch) => {
      dispatch(setDebugMode(false));
      dispatch(fetchLogPageData());
    },
  },
  [PROJECT_USERDEBUG_LOG_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/userdebug/:filterId/:testItemIds+/log',
    thunk: (dispatch) => {
      dispatch(setDebugMode(true));
      dispatch(fetchLogPageData());
    },
  },
  [PROJECT_USERDEBUG_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/userdebug/:filterId',
    thunk: (dispatch) => {
      dispatch(setDebugMode(true));
      dispatch(setLevelAction(''));
      dispatch(fetchLaunchesAction());
    },
  },
  PROJECT_USERDEBUG_TEST_ITEM_PAGE: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/userdebug/:filterId/:testItemIds+',
    thunk: (dispatch) => {
      dispatch(setDebugMode(true));
      dispatch(fetchTestItemsAction());
    },
  },
  PROJECT_MEMBERS_PAGE: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/members',
    thunk: (dispatch) => dispatch(fetchMembersAction()),
  },
  PROJECT_SETTINGS_PAGE: redirectRoute(
    '/organizations/:organizationSlug/projects/:projectSlug/settings',
    (payload) => ({
      type: PROJECT_SETTINGS_TAB_PAGE,
      payload: { ...payload, settingsTab: GENERAL },
    }),
  ),
  [PROJECT_SETTINGS_TAB_PAGE]: {
    path: `/organizations/:organizationSlug/projects/:projectSlug/settings/:settingsTab/:subTab*`,
    thunk: (dispatch, getState) => {
      const state = getState();
      const {
        location: { payload, prev },
      } = state;
      // Organization settings are shown on the General tab only.
      if (payload.settingsTab === GENERAL) {
        dispatch(prepareActiveOrganizationSettingsAction(payload));
      }
      const projectKey = activeProjectKeySelector(state);
      // A tab switch inside Settings keeps the loaded project; entering Settings refreshes it,
      // so values changed elsewhere (another tab, another user) are not shown stale.
      const isTabSwitch = prev?.type === PROJECT_SETTINGS_TAB_PAGE;
      if (projectKey && (projectKey !== projectKeySelector(state) || !isTabSwitch)) {
        dispatch(fetchProjectAction(projectKey, true));
      }
    },
  },
  PROJECT_SANDBOX_PAGE: '/organizations/:organizationSlug/projects/:projectSlug/sandbox',
  [TEST_ITEM_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/launches/:filterId/:testItemIds+',
    thunk: (dispatch) => {
      dispatch(setDebugMode(false));
      dispatch(fetchTestItemsAction());
    },
  },
  [PLUGIN_UI_EXTENSION_ADMIN_PAGE]: '/plugin/:pluginPage/:pluginRoute*',
  [ORGANIZATION_PLUGIN_PAGE]:
    '/organizations/:organizationSlug/plugin/:pluginPage/:pluginRoute*',
  [PROJECT_PLUGIN_PAGE]:
    '/organizations/:organizationSlug/projects/:projectSlug/plugin/:pluginPage/:pluginRoute*',
  [TEST_CASE_LIBRARY_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/testLibrary/:testCasePageRoute*',
    thunk: (dispatch, getState) => {
      const state = getState();
      const match = state.location.payload?.testCasePageRoute?.match(/test-cases\/(\d+)/);
      const testCaseId = match ? match[1] : null;

      if (testCaseId) {
        dispatch({ type: GET_TEST_CASE_DETAILS, payload: { testCaseId } });
      }

      dispatch(getFoldersAction());
    },
  },
  [PRODUCT_VERSIONS_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/productVersions',
    thunk: (dispatch, getState) => {
      const { location } = getState();
      dispatch(
        redirect({
          type: PRODUCT_VERSIONS_TAB_PAGE,
          payload: { ...location.payload, subPage: LIST_OF_VERSIONS },
        }),
      );
    },
  },
  [PRODUCT_VERSIONS_TAB_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/productVersions/:subPage',
  },
  [PRODUCT_VERSION_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/productVersions/listOfVersions/:productVersionId',
    thunk: (dispatch, getState) => {
      const { location } = getState();
      dispatch(
        redirect({
          type: PRODUCT_VERSION_TAB_PAGE,
          payload: { ...location.payload, productVersionTab: DOCUMENTATION },
        }),
      );
    },
  },
  [PRODUCT_VERSION_TAB_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/productVersions/listOfVersions/:productVersionId/:productVersionTab',
  },

  [PROJECT_MILESTONES_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/milestones',
    thunk: (dispatch, getState) => {
      const state = getState();
      const { offset, limit } = getRouterParams({
        namespace: MILESTONES_NAMESPACE,
        defaultParams: defaultMilestoneQueryParams,
        state,
      });

      dispatch(getMilestonesAction({ offset, limit }));
    },
  },
  [PROJECT_PIPELINES_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/pipelines',
    thunk: (dispatch) => {
      // Toggle OFF must make no request to the new endpoints (03-frontend-architecture.md §3);
      // PipelinesPage itself redirects away when off, but that happens after this thunk runs.
      if (isAiFactoryEnabled()) {
        dispatch(getPipelinesAction());
      }
    },
  },
  [PROJECT_PIPELINE_COMPARISON_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/pipelines/compare',
    thunk: (dispatch) => {
      if (isAiFactoryEnabled()) {
        dispatch(getPipelinesAction());
      }
    },
  },
  [PROJECT_PIPELINE_STAGE_TRACE_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/pipelines/:pipelineId/iterations/:iterationId/stages/:stageKey/trace',
  },
  [PROJECT_PIPELINE_ITERATION_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/pipelines/:pipelineId/iterations/:iterationId',
    thunk: (dispatch, getState) => {
      // Same toggle-OFF guard as PROJECT_PIPELINES_PAGE above.
      if (isAiFactoryEnabled()) {
        const { pipelineId, iterationId } = getState().location.payload;
        dispatch(getPipelineIterationDetailsAction(Number(pipelineId), Number(iterationId)));
      }
    },
  },
  [PROJECT_TEST_PLAN_DETAILS_PAGE]: {
    path: '/organizations/:organizationSlug/projects/:projectSlug/milestones/:testPlanId/:testPlanRoute*',
    thunk: (dispatch, getState) => {
      const state = getState();
      const testPlanId = state.location?.payload?.testPlanId;
      const testPlanRoute = state.location?.payload?.testPlanRoute;
      const match = testPlanRoute?.match(/folder\/(\d+)/);
      const folderId = match ? match[1] : null;
      const { offset, limit } = getRouterParams({
        namespace: TEST_PLAN_TEST_CASES_NAMESPACE,
        defaultParams: defaultTestPlanTestCasesQueryParams,
        state,
      });

      const testCasesSearchParams = state.location?.query?.testCasesSearchParams;

      dispatch(getTestPlanAction({ testPlanId, folderId, offset, limit, testCasesSearchParams }));
    },
  },
};

export const ROUTE_ACTION_TYPES = new Set(Object.keys(routesMap));

export const onBeforeRouteChange = (dispatch, getState, { action }) => {
  const { type: nextPageType } = action;

  const currentPageType = pageSelector(getState());
  const authorized = isAuthorizedSelector(getState());
  const user = userInfoSelector(getState());
  const userId = user?.userId;
  const isAdmin = isAdminSelector(getState());

  if (nextPageType !== currentPageType) {
    dispatch(clearPageStateAction(currentPageType, nextPageType));
  }

  const page = pageRendering[nextPageType];
  const redirectPath = actionToPath(action, routesMap, qs);

  // the OAuth callback URL carries the access token
  if (redirectPath && nextPageType !== OAUTH_SUCCESS) {
    setSessionItem(LAST_VISITED_PATH_STORAGE_KEY, redirectPath);
  }

  if (page) {
    const { access } = page;

    switch (access) {
      case ANONYMOUS_ACCESS:
        // a new OAuth login replaces the current session (handled by the auth saga)
        if (authorized && nextPageType !== OAUTH_SUCCESS) {
          const redirectRoute = getLastPathRoute(userId) || getRedirectRoute(user);
          dispatch(redirect(redirectRoute));
        }
        break;
      case ADMIN_ACCESS:
        if (authorized && !isAdmin) {
          dispatch(
            redirect({
              type: ORGANIZATIONS_PAGE,
            }),
          );
        } else if (!authorized) {
          setSessionItem(ANONYMOUS_REDIRECT_PATH_STORAGE_KEY, redirectPath);
          dispatch(
            redirect({
              type: LOGIN_PAGE,
            }),
          );
        } else if (shouldStoreLastPath(nextPageType)) {
          updateStorageItem(`${userId}_settings`, {
            lastPath: redirectPath,
          });
        }
        break;
      default:
        if (!authorized) {
          setSessionItem(ANONYMOUS_REDIRECT_PATH_STORAGE_KEY, redirectPath);
          dispatch(
            redirect({
              type: LOGIN_PAGE,
              meta: {
                query: { redirectPath },
              },
            }),
          );
        } else if (shouldStoreLastPath(nextPageType)) {
          updateStorageItem(`${userId}_settings`, {
            lastPath: redirectPath,
          });
        }
    }
  }
};

export default routesMap;
