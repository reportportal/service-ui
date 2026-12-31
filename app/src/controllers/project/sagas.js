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

import {
  takeEvery,
  take,
  all,
  put,
  select,
  call,
  race,
  fork,
  join,
  cancel,
} from 'redux-saga/effects';
import { redirect } from 'redux-first-router';
import { URLS } from 'common/urls';
import {
  showNotification,
  showDefaultErrorNotification,
  NOTIFICATION_TYPES,
  showSuccessNotification,
  showErrorNotification,
} from 'controllers/notification';
import { hideModalAction } from 'controllers/modal';
import { showScreenLockAction, hideScreenLockAction } from 'controllers/screenLock';
import { fetch } from 'common/utils';
import { ERROR_CANCELED, ERROR_UNAUTHORIZED } from 'common/utils/fetch';
import { setProjectIntegrationsAction } from 'controllers/plugins/actionCreators';
import {
  addFilterAction,
  fetchUserFiltersSuccessAction,
  removeFilterAction,
  activeFilterSelector,
} from 'controllers/filter';
import { userRolesSelector, ORGANIZATION_PROJECTS_PAGE } from 'controllers/pages';
import { canWorkWithFilters } from 'common/utils/permissions';
import { fetchDataAction } from 'controllers/fetch';
import { syncTmsUserSettingsInBackground } from 'controllers/tmsUserSettings/sagas';
import {
  UPDATE_DEFECT_TYPE,
  ADD_DEFECT_TYPE,
  DELETE_DEFECT_TYPE,
  ADD_PATTERN,
  UPDATE_PATTERN,
  DELETE_PATTERN,
  PA_ATTRIBUTE_ENABLED_KEY,
  UPDATE_PA_STATE,
  FETCH_PROJECT,
  FETCH_PROJECT_PREFERENCES,
  FETCH_CONFIGURATION_ATTRIBUTES,
  HIDE_FILTER_ON_LAUNCHES,
  SHOW_FILTER_ON_LAUNCHES,
  FETCH_LOG_TYPES,
  LOG_TYPES_NAMESPACE,
  CREATE_LOG_TYPE,
  UPDATE_PROJECT_FILTER_PREFERENCES,
  ADD_PROJECT_NOTIFICATION,
  NOTIFICATIONS_ATTRIBUTE_ENABLED_KEY,
  UPDATE_NOTIFICATION_STATE,
  UPDATE_PROJECT_NOTIFICATION,
  DELETE_PROJECT_NOTIFICATION,
  FETCH_PROJECT_NOTIFICATIONS,
  FETCH_EXISTING_LAUNCH_NAMES,
  UPDATE_LOG_TYPE,
  DELETE_LOG_TYPE,
  PREPARE_ACTIVE_PROJECT,
  FETCH_PROJECT_SUCCESS,
  FETCH_PROJECT_ERROR,
  ERROR_CODES,
} from './constants';
import {
  updateDefectTypeSuccessAction,
  addDefectTypeSuccessAction,
  deleteDefectTypeSuccessAction,
  addPatternSuccessAction,
  updatePatternSuccessAction,
  deletePatternSuccessAction,
  updateConfigurationAttributesAction,
  fetchProjectAction,
  fetchProjectPreferencesAction,
  fetchProjectSuccessAction,
  fetchProjectErrorAction,
  fetchProjectPreferencesSuccessAction,
  fetchProjectPreferencesErrorAction,
  updateProjectFilterPreferencesAction,
  addProjectNotificationSuccessAction,
  fetchProjectNotificationsSuccessAction,
  deleteProjectNotificationSuccessAction,
  updateProjectNotificationSuccessAction,
  setProjectNotificationsLoadingAction,
  fetchExistingLaunchNamesSuccessAction,
  fetchLogTypesAction,
  createLogTypeSuccessAction,
  updateLogTypeSuccessAction,
  deleteLogTypeSuccessAction,
} from './actionCreators';
import { patternsSelector, projectKeySelector } from './selectors';
import { withActiveOrganization } from 'controllers/organization/withActiveOrganizationSaga';
import {
  setActiveProjectKeyAction,
  activeProjectKeySelector,
  activeProjectSelector,
} from 'controllers/user';
import { stringEqual } from 'common/utils/stringUtils';

let latestActiveProjectRequestId = 0;

// Requests aborted on logout and session expiry are not failures to report: the logout flow informs the user.
const isSilentRequestError = (error) =>
  [ERROR_CANCELED, ERROR_UNAUTHORIZED].includes(error?.message);

function* showRequestErrorNotification(error) {
  if (!isSilentRequestError(error)) {
    yield put(showDefaultErrorNotification(error));
  }
}

const isProjectResultFor = (projectKey) => (action) =>
  (action.type === FETCH_PROJECT_SUCCESS && action.payload?.projectKey === projectKey) ||
  (action.type === FETCH_PROJECT_ERROR && action.payload?.projectKey === projectKey);

function* loadProject(key) {
  yield put(setActiveProjectKeyAction(key));
  yield put(fetchProjectAction(key));

  const { result } = yield race({
    result: take(isProjectResultFor(key)),
    superseded: take(PREPARE_ACTIVE_PROJECT),
  });
  return result;
}

export function* withActiveProject(
  organizationSlug,
  projectSlug,
  projectKey,
  onActiveProjectReady,
) {
  const fallbackRedirect = redirect({
    type: ORGANIZATION_PROJECTS_PAGE,
    payload: { organizationSlug },
  });
  latestActiveProjectRequestId += 1;
  const requestId = latestActiveProjectRequestId;
  // A newer project navigation (or a different active project) supersedes this one: stop silently.
  const isSuperseded = function* isSupersededNavigation() {
    if (requestId !== latestActiveProjectRequestId) {
      return true;
    }
    const activeProject = yield select(activeProjectSelector);
    return (
      !stringEqual(activeProject.organizationSlug, organizationSlug) ||
      !stringEqual(activeProject.projectSlug, projectSlug)
    );
  };

  // on the first load the project does not wait for its organization when its key is known;
  // later it waits, so the open page keeps its own project until the new one is ready
  const isFirstProject = !(yield select(activeProjectKeySelector));
  const projectRequest = projectKey && isFirstProject ? yield fork(loadProject, projectKey) : null;

  const onActiveOrgReady = function* onActiveOrgReady(organizationId) {
    try {
      let resolvedKey = projectKey;

      if (!resolvedKey) {
        const { items } = yield call(
          fetch,
          URLS.organizationProjects(organizationId, { slug: projectSlug }),
        );
        resolvedKey = items?.[0]?.key;
      }

      if (yield* isSuperseded()) {
        return;
      }

      if (!resolvedKey) {
        yield put(fallbackRedirect);
        return;
      }

      const result = projectRequest
        ? yield join(projectRequest)
        : yield call(loadProject, resolvedKey);
      if (!result || (yield* isSuperseded())) {
        return;
      }
      if (result.type === FETCH_PROJECT_ERROR) {
        yield put(fallbackRedirect);
        return;
      }

      yield* onActiveProjectReady(resolvedKey);
    } catch (error) {
      if (yield* isSuperseded()) {
        return;
      }
      yield put(showDefaultErrorNotification(error));
      yield put(fallbackRedirect);
    }
  };

  // the route action is held until the project is ready, so the URL cannot tell a superseded navigation
  yield* withActiveOrganization(organizationSlug, onActiveOrgReady, isSuperseded);
}

function* updateDefectType({ payload: defectTypes }) {
  yield put(showScreenLockAction());
  try {
    const projectKey = yield select(projectKeySelector);
    const data = {
      ids: defectTypes,
    };
    yield call(fetch, URLS.projectDefectType(projectKey), {
      method: 'put',
      data,
    });
    yield put(updateDefectTypeSuccessAction(defectTypes));
    yield put(
      showNotification({
        messageId: 'updateDefectTypeSuccess',
        type: NOTIFICATION_TYPES.SUCCESS,
      }),
    );
    yield put(hideModalAction());
  } catch (error) {
    yield put(showDefaultErrorNotification(error));
  } finally {
    yield put(hideScreenLockAction());
  }
}

function* watchUpdateDefectType() {
  yield takeEvery(UPDATE_DEFECT_TYPE, updateDefectType);
}

function* addDefectType({ payload: defectType }) {
  yield put(showScreenLockAction());
  try {
    const projectKey = yield select(projectKeySelector);
    const response = yield call(fetch, URLS.projectDefectType(projectKey), {
      method: 'post',
      data: defectType,
    });
    yield put(addDefectTypeSuccessAction({ ...response, ...defectType }));
    yield put(
      showNotification({
        messageId: 'addDefectTypeSuccess',
        type: NOTIFICATION_TYPES.SUCCESS,
      }),
    );
    yield put(hideModalAction());
  } catch (error) {
    yield put(showDefaultErrorNotification(error));
  } finally {
    yield put(hideScreenLockAction());
  }
}

function* watchAddDefectType() {
  yield takeEvery(ADD_DEFECT_TYPE, addDefectType);
}

function* deleteDefectType({ payload: defectType }) {
  yield put(showScreenLockAction());
  try {
    const projectKey = yield select(projectKeySelector);
    yield call(fetch, URLS.projectDeleteDefectType(projectKey, defectType.id), {
      method: 'delete',
    });
    yield put(deleteDefectTypeSuccessAction(defectType));
    yield put(
      showNotification({
        messageId: 'deleteDefectTypeSuccess',
        type: NOTIFICATION_TYPES.SUCCESS,
      }),
    );
    yield put(hideModalAction());
  } catch (error) {
    yield put(showDefaultErrorNotification(error));
  } finally {
    yield put(hideScreenLockAction());
  }
}

function* watchDeleteDefectType() {
  yield takeEvery(DELETE_DEFECT_TYPE, deleteDefectType);
}

export function* fetchProjectNotifications() {
  yield put(setProjectNotificationsLoadingAction(true));
  try {
    const projectKey = yield select(projectKeySelector);
    const notifications = yield call(fetch, URLS.notification(projectKey));
    yield put(fetchProjectNotificationsSuccessAction(notifications));
  } catch (error) {
    yield put(showDefaultErrorNotification(error));
  } finally {
    yield put(setProjectNotificationsLoadingAction(false));
  }
}

function* watchFetchProjectNotifications() {
  yield takeEvery(FETCH_PROJECT_NOTIFICATIONS, fetchProjectNotifications);
}

export function* fetchExistingLaunchNames({ payload: payloadProjectKey }) {
  try {
    const projectKey = payloadProjectKey || (yield select(projectKeySelector));
    if (!projectKey) {
      return;
    }
    const existingLaunchNames = yield call(fetch, URLS.launchesExistingNames(projectKey));
    yield put(fetchExistingLaunchNamesSuccessAction(existingLaunchNames));
  } catch (error) {
    yield put(showDefaultErrorNotification(error));
  }
}

function* watchFetchExistingLaunchNames() {
  yield takeEvery(FETCH_EXISTING_LAUNCH_NAMES, fetchExistingLaunchNames);
}

function* updateNotificationState({
  notificationState: enabled,
  pluginName: attributeKey = NOTIFICATIONS_ATTRIBUTE_ENABLED_KEY,
}) {
  const projectKey = yield select(projectKeySelector);
  const updatedConfig = {
    configuration: {
      attributes: {
        [attributeKey]: enabled.toString(),
      },
    },
  };

  yield call(fetch, URLS.projectByName(projectKey), {
    method: 'put',
    data: updatedConfig,
  });
  yield put(updateConfigurationAttributesAction(updatedConfig));
}

function* addProjectNotification({ payload: { notification, triggerAddingEvent = () => {} } }) {
  try {
    const projectKey = yield select(projectKeySelector);

    const response = yield call(fetch, URLS.notification(projectKey), {
      method: 'post',
      data: notification,
    });

    yield put(addProjectNotificationSuccessAction({ ...notification, ...response }));
    yield put(
      showNotification({
        messageId: 'updateProjectNotificationsConfigurationSuccess',
        type: NOTIFICATION_TYPES.SUCCESS,
      }),
    );
    triggerAddingEvent(response.id);
    yield put(hideModalAction());
  } catch (error) {
    yield put(showDefaultErrorNotification(error));
  }
}

function* watchAddProjectNotification() {
  yield takeEvery(ADD_PROJECT_NOTIFICATION, addProjectNotification);
}

function* updateProjectNotification({ payload: notification }) {
  yield put(showScreenLockAction());
  try {
    const projectKey = yield select(projectKeySelector);

    yield call(fetch, URLS.notification(projectKey), {
      method: 'put',
      data: notification,
    });
    yield put(updateProjectNotificationSuccessAction(notification));
    yield put(
      showNotification({
        messageId: 'updateProjectNotificationsConfigurationSuccess',
        type: NOTIFICATION_TYPES.SUCCESS,
      }),
    );
    yield put(hideModalAction());
  } catch (error) {
    yield put(showDefaultErrorNotification(error));
  } finally {
    yield put(hideScreenLockAction());
  }
}

function* watchUpdateProjectNotification() {
  yield takeEvery(UPDATE_PROJECT_NOTIFICATION, updateProjectNotification);
}

function* deleteProjectNotification({ payload: id }) {
  yield put(showScreenLockAction());
  try {
    const projectKey = yield select(projectKeySelector);

    yield call(fetch, URLS.notificationById(projectKey, id), {
      method: 'delete',
    });
    yield put(deleteProjectNotificationSuccessAction(id));
    yield put(
      showNotification({
        messageId: 'updateProjectNotificationsConfigurationSuccess',
        type: NOTIFICATION_TYPES.SUCCESS,
      }),
    );
    yield put(hideModalAction());
  } catch (error) {
    yield put(showDefaultErrorNotification(error));
  } finally {
    yield put(hideScreenLockAction());
  }
}

function* watchDeleteProjectNotification() {
  yield takeEvery(DELETE_PROJECT_NOTIFICATION, deleteProjectNotification);
}

function* updateNotificationStateWithNotification({ payload: enabled }) {
  yield put(showScreenLockAction());
  try {
    yield call(updateNotificationState, enabled);
    yield put(
      showNotification({
        messageId: 'updateProjectNotificationsConfigurationSuccess',
        type: NOTIFICATION_TYPES.SUCCESS,
      }),
    );
  } catch (error) {
    yield put(showDefaultErrorNotification(error));
  } finally {
    yield put(hideScreenLockAction());
  }
}

function* watchUpdateNotificationState() {
  yield takeEvery(UPDATE_NOTIFICATION_STATE, updateNotificationStateWithNotification);
}

function* updatePAState(PAEnabled) {
  const projectKey = yield select(projectKeySelector);
  const updatedConfig = {
    configuration: {
      attributes: {
        [PA_ATTRIBUTE_ENABLED_KEY]: PAEnabled.toString(),
      },
    },
  };

  yield call(fetch, URLS.projectByName(projectKey), {
    method: 'put',
    data: updatedConfig,
  });
  yield put(updateConfigurationAttributesAction(updatedConfig));
}

function* addPattern({ payload: pattern }) {
  try {
    const projectKey = yield select(projectKeySelector);
    const response = yield call(fetch, URLS.projectAddPattern(projectKey), {
      method: 'post',
      data: pattern,
    });
    const patterns = yield select(patternsSelector);
    if (!patterns.length) {
      yield call(updatePAState, true);
    }
    yield put(addPatternSuccessAction({ ...pattern, ...response }));
    yield put(
      showNotification({
        messageId: 'addPatternSuccess',
        type: NOTIFICATION_TYPES.SUCCESS,
      }),
    );
  } catch (error) {
    yield put(showDefaultErrorNotification(error));
  }
}

function* watchAddPattern() {
  yield takeEvery(ADD_PATTERN, addPattern);
}

function* updatePattern({ payload: pattern }) {
  try {
    const projectKey = yield select(projectKeySelector);
    yield call(fetch, URLS.projectUpdatePattern(projectKey, pattern.id), {
      method: 'put',
      data: {
        name: pattern.name,
        enabled: pattern.enabled,
      },
    });
    yield put(updatePatternSuccessAction(pattern));
    yield put(
      showNotification({
        messageId: 'updatePatternSuccess',
        type: NOTIFICATION_TYPES.SUCCESS,
      }),
    );
  } catch (error) {
    yield put(showDefaultErrorNotification(error));
  }
}

function* watchUpdatePattern() {
  yield takeEvery(UPDATE_PATTERN, updatePattern);
}

function* deletePattern({ payload: pattern }) {
  try {
    const projectKey = yield select(projectKeySelector);
    yield call(fetch, URLS.projectUpdatePattern(projectKey, pattern.id), { method: 'delete' });
    yield put(deletePatternSuccessAction(pattern));
    yield put(
      showNotification({
        messageId: 'deletePatternSuccess',
        type: NOTIFICATION_TYPES.SUCCESS,
      }),
    );
  } catch (error) {
    yield put(showDefaultErrorNotification(error));
  }
}

function* watchDeletePattern() {
  yield takeEvery(DELETE_PATTERN, deletePattern);
}

function* updatePAStateWithNotification({ payload: PAEnabled }) {
  yield put(showScreenLockAction());
  try {
    yield call(updatePAState, PAEnabled);
    yield put(
      showNotification({
        messageId: 'updatePAStateSuccess',
        type: NOTIFICATION_TYPES.SUCCESS,
      }),
    );
  } catch (error) {
    yield put(showDefaultErrorNotification(error));
  } finally {
    yield put(hideScreenLockAction());
  }
}

function* watchUpdatePAState() {
  yield takeEvery(UPDATE_PA_STATE, updatePAStateWithNotification);
}

let latestFetchProjectRequestId = 0;

export function* fetchProject({ payload: { projectKey, fetchInfoOnly } }) {
  latestFetchProjectRequestId += 1;
  const requestId = latestFetchProjectRequestId;
  const isStale = function* isStaleResponse() {
    const activeProjectKey = yield select(activeProjectKeySelector);
    return (
      requestId !== latestFetchProjectRequestId ||
      (Boolean(activeProjectKey) && Boolean(projectKey) && activeProjectKey !== projectKey)
    );
  };

  let tmsUserSettingsSync = null;
  try {
    let project = null;
    if (projectKey) {
      // TMS list settings are loaded together with the project, but only the TMS pages wait for them
      // (tmsUserSettingsRouteMiddleware)
      if (!fetchInfoOnly) {
        tmsUserSettingsSync = yield fork(syncTmsUserSettingsInBackground, projectKey);
      }
      project = yield call(fetch, URLS.projectByName(projectKey));
      if (yield* isStale()) {
        return;
      }
      yield put(setProjectIntegrationsAction(project.integrations));
    }
    yield put(fetchProjectSuccessAction(project));

    const userRoles = yield select(userRolesSelector);
    const hasFilterPermissions = canWorkWithFilters(userRoles);

    if (!fetchInfoOnly && projectKey) {
      if (hasFilterPermissions) {
        yield put(fetchProjectPreferencesAction(project.projectKey));
      }
      yield put(fetchLogTypesAction(project.projectKey));
    }
  } catch (error) {
    if (tmsUserSettingsSync) {
      yield cancel(tmsUserSettingsSync);
    }
    if (yield* isStale()) {
      return;
    }
    yield put(fetchProjectErrorAction(error, projectKey));
    yield put(showDefaultErrorNotification(error));
  }
}
function* watchFetchProject() {
  yield takeEvery(FETCH_PROJECT, fetchProject);
}

export function* prepareActiveProject({
  payload: { organizationSlug, projectSlug, projectKey, action },
}) {
  yield* withActiveProject(
    organizationSlug,
    projectSlug,
    projectKey,
    function* onActiveProjectReady() {
      yield put(action);
    },
  );
}

function* watchPrepareActiveProject() {
  yield takeEvery(PREPARE_ACTIVE_PROJECT, prepareActiveProject);
}

export function* fetchProjectPreferences({ payload: projectKey }) {
  try {
    const preferences = yield call(fetch, URLS.projectPreferences(projectKey));
    yield put(fetchProjectPreferencesSuccessAction(preferences));
    yield put(fetchUserFiltersSuccessAction(preferences.filters));
  } catch (error) {
    if (!isSilentRequestError(error)) {
      yield put(fetchProjectPreferencesErrorAction());
    }
    yield call(showRequestErrorNotification, error);
  }
}

function* watchFetchProjectPreferences() {
  yield takeEvery(FETCH_PROJECT_PREFERENCES, fetchProjectPreferences);
}

export function* fetchConfigurationAttributes({ payload: projectKey }) {
  try {
    const project = yield call(fetch, URLS.projectByName(projectKey));
    yield put(updateConfigurationAttributesAction(project));
  } catch (error) {
    yield call(showRequestErrorNotification, error);
  }
}

function* watchFetchConfigurationAttributes() {
  yield takeEvery(FETCH_CONFIGURATION_ATTRIBUTES, fetchConfigurationAttributes);
}

function* hideFilterOnLaunches({ payload: filter }) {
  yield put(removeFilterAction(filter.id));
  yield put(updateProjectFilterPreferencesAction(filter.id, 'DELETE'));
}

function* watchHideFilterOnLaunches() {
  yield takeEvery(HIDE_FILTER_ON_LAUNCHES, hideFilterOnLaunches);
}

export function* showFilterOnLaunches({ payload: filter }) {
  const activeFilter = yield select(activeFilterSelector);
  if (!activeFilter || filter.id !== activeFilter.id) {
    yield put(addFilterAction(filter));
    const userRoles = yield select(userRolesSelector);
    if (canWorkWithFilters(userRoles)) {
      yield put(updateProjectFilterPreferencesAction(filter.id, 'PUT'));
    }
  }
}

function* watchShowFilterOnLaunches() {
  yield takeEvery(SHOW_FILTER_ON_LAUNCHES, showFilterOnLaunches);
}

export function* updateProjectFilterPreferences({ payload = {} }) {
  const { filterId, method } = payload;
  try {
    const projectKey = yield select(projectKeySelector);
    yield call(fetch, URLS.projectPreferences(projectKey, filterId), { method });
  } catch (error) {
    // the filter is already displayed on launches, which is what the PUT was meant to achieve
    if (method === 'PUT' && error?.errorCode === ERROR_CODES.PREFERENCE_EXISTS) {
      return;
    }
    yield call(showRequestErrorNotification, error);
  }
}

function* watchUpdateProjectFilterPreferences() {
  yield takeEvery(UPDATE_PROJECT_FILTER_PREFERENCES, updateProjectFilterPreferences);
}

function* fetchLogTypes({ payload: projectKey }) {
  yield put(fetchDataAction(LOG_TYPES_NAMESPACE)(URLS.projectLogTypes(projectKey)));
}

function* watchFetchLogTypes() {
  yield takeEvery(FETCH_LOG_TYPES, fetchLogTypes);
}

function* createLogType({ payload: { data, projectKey, onSuccess } }) {
  yield put(showScreenLockAction());
  try {
    const response = yield call(fetch, URLS.projectLogTypes(projectKey), { method: 'POST', data });
    yield put(createLogTypeSuccessAction(response));
    yield put(showSuccessNotification({ messageId: 'createLogTypeSuccess' }));
    onSuccess?.();
  } catch {
    yield put(showErrorNotification({ messageId: 'createLogTypeError' }));
  } finally {
    yield put(hideScreenLockAction());
  }
}

function* watchCreateLogType() {
  yield takeEvery(CREATE_LOG_TYPE, createLogType);
}

function* updateLogType({ payload: { data, logTypeId, projectKey, onSuccess } }) {
  yield put(showScreenLockAction());
  try {
    yield call(fetch, URLS.projectLogTypeById(projectKey, logTypeId), { method: 'PUT', data });
    yield put(updateLogTypeSuccessAction({ ...data, id: logTypeId }));
    yield put(showSuccessNotification({ messageId: 'updateLogTypeSuccess' }));
    onSuccess?.();
  } catch {
    yield put(showErrorNotification({ messageId: 'updateLogTypeError' }));
  } finally {
    yield put(hideScreenLockAction());
  }
}

function* watchUpdateLogType() {
  yield takeEvery(UPDATE_LOG_TYPE, updateLogType);
}

function* deleteLogType({ payload: { logTypeId, projectKey, onSuccess } }) {
  yield put(showScreenLockAction());
  try {
    yield call(fetch, URLS.projectLogTypeById(projectKey, logTypeId), { method: 'DELETE' });
    yield put(deleteLogTypeSuccessAction(logTypeId));
    yield put(showSuccessNotification({ messageId: 'deleteLogTypeSuccess' }));
    onSuccess?.();
  } catch {
    yield put(showErrorNotification({ messageId: 'deleteLogTypeError' }));
  } finally {
    yield put(hideScreenLockAction());
  }
}

function* watchDeleteLogType() {
  yield takeEvery(DELETE_LOG_TYPE, deleteLogType);
}

export function* projectSagas() {
  yield all([
    watchUpdateDefectType(),
    watchAddDefectType(),
    watchDeleteDefectType(),
    watchAddPattern(),
    watchUpdatePattern(),
    watchUpdatePAState(),
    watchDeletePattern(),
    watchFetchProject(),
    watchPrepareActiveProject(),
    watchFetchProjectPreferences(),
    watchFetchConfigurationAttributes(),
    watchHideFilterOnLaunches(),
    watchShowFilterOnLaunches(),
    watchUpdateProjectFilterPreferences(),
    watchAddProjectNotification(),
    watchUpdateNotificationState(),
    watchUpdateProjectNotification(),
    watchDeleteProjectNotification(),
    watchFetchProjectNotifications(),
    watchFetchExistingLaunchNames(),
    watchFetchLogTypes(),
    watchCreateLogType(),
    watchUpdateLogType(),
    watchDeleteLogType(),
  ]);
}
