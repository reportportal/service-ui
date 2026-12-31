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

import { all, call, put, race, select, take, takeEvery, takeLatest } from 'redux-saga/effects';
import {
  showNotification,
  showDefaultErrorNotification,
  showSuccessNotification,
} from 'controllers/notification';
import { NOTIFICATION_TYPES } from 'controllers/notification/constants';
import { redirect } from 'redux-first-router';
import { URLS } from 'common/urls';
import { fetchDataAction } from 'controllers/fetch';
import { userIdSelector, activeProjectKeySelector } from 'controllers/user';
import { projectKeySelector } from 'controllers/project';
import { hideModalAction } from 'controllers/modal';
import { fetch } from 'common/utils/fetch';
import { setStorageItem } from 'common/utils/storageUtils';
import {
  urlOrganizationAndProjectSelector,
  PROJECT_DASHBOARD_ITEM_PAGE,
  PROJECT_DASHBOARD_PAGE,
  activeDashboardIdSelector,
  pageSelector,
  pagePropertiesSelector,
} from 'controllers/pages';

import { provideEcGA } from 'components/main/analytics/utils';
import { formatEcDashboardData } from 'components/main/analytics/events/common/widgetPages/utils';
import { analyticsEnabledSelector, baseEventParametersSelector } from 'controllers/appInfo';
import { SORTING_KEY } from 'controllers/sorting';
import { PAGE_KEY, SIZE_KEY } from 'controllers/pagination';
import {
  ADD_DASHBOARD,
  DASHBOARD_NAME_FILTER_KEY,
  CHANGE_FULL_WIDTH_MODE,
  CHANGE_VISIBILITY_TYPE,
  DASHBOARDS_FULL_WIDTH_MODE_STORAGE_KEY,
  DASHBOARDS_VISIBILITY_TYPE_STORAGE_KEY,
  FETCH_DASHBOARD,
  FETCH_DASHBOARDS,
  NAMESPACE,
  REMOVE_DASHBOARD,
  UPDATE_DASHBOARD,
  UPDATE_DASHBOARD_WIDGETS,
  REMOVE_DASHBOARD_SUCCESS,
  INCREASE_TOTAL_DASHBOARDS_LOCALLY,
  DECREASE_TOTAL_DASHBOARDS_LOCALLY,
  DUPLICATE_DASHBOARD,
  UPDATE_DASHBOARD_LOCKED,
  SET_UNFILTERED_TOTAL_DASHBOARDS,
} from './constants';
import { querySelector, totalDashboardsSelector } from './selectors';
import {
  addDashboardSuccessAction,
  deleteDashboardSuccessAction,
  updateDashboardItemSuccessAction,
  updateDashboardLockedSuccessAction,
} from './actionCreators';
import { getDashboardNotificationAction, tryParseConfig } from './utils';

function* fetchDashboards({ payload: params }) {
  const projectKey = yield select(activeProjectKeySelector);
  const query = yield select(querySelector);
  const mergedParams = { ...query, ...params };
  const lockedSorting = 'locked,DESC';
  const queryOptions = { arrayFormat: 'repeat' };

  if (Array.isArray(mergedParams[SORTING_KEY])) {
    mergedParams[SORTING_KEY] = [lockedSorting, ...mergedParams[SORTING_KEY]];
  } else {
    mergedParams[SORTING_KEY] = [lockedSorting, mergedParams[SORTING_KEY]].filter(Boolean);
  }

  const isSearch = Boolean(mergedParams[DASHBOARD_NAME_FILTER_KEY]);
  // during a search keep showing the last total until the actual one is loaded, 0 means unknown
  const lastTotal = isSearch ? yield select(totalDashboardsSelector) : null;

  yield put({ type: SET_UNFILTERED_TOTAL_DASHBOARDS, payload: lastTotal });
  yield put(fetchDataAction(NAMESPACE)(URLS.dashboards(projectKey, mergedParams, queryOptions)));

  if (isSearch) {
    try {
      // the response is outdated if a dashboard is added or removed in the meantime
      const { response } = yield race({
        response: call(fetch, URLS.dashboards(projectKey, { [PAGE_KEY]: 1, [SIZE_KEY]: 1 })),
        changed: take([INCREASE_TOTAL_DASHBOARDS_LOCALLY, DECREASE_TOTAL_DASHBOARDS_LOCALLY]),
      });
      if (response) {
        yield put({
          type: SET_UNFILTERED_TOTAL_DASHBOARDS,
          payload: response.page.totalElements,
        });
      }
    } catch {
      // background request: the list itself is not affected
    }
  }
}

function* fetchDashboard() {
  const projectKey = yield select(projectKeySelector);
  const { organizationSlug, projectSlug } = yield select(urlOrganizationAndProjectSelector);
  const activeDashboardId = yield select(activeDashboardIdSelector);
  const isAnalyticsEnabled = yield select(analyticsEnabledSelector);
  let dashboard;
  try {
    dashboard = yield call(fetch, URLS.dashboard(projectKey, activeDashboardId));
    yield put(updateDashboardItemSuccessAction(dashboard));
  } catch (error) {
    yield put(
      redirect({
        type: PROJECT_DASHBOARD_PAGE,
        payload: { organizationSlug, projectSlug },
      }),
    );
  }

  if (isAnalyticsEnabled && dashboard?.widgets.length) {
    const baseEventParameters = yield select(baseEventParametersSelector);

    provideEcGA({
      eventName: 'view_item_list',
      baseEventParameters,
      additionalParameters: {
        item_list_name: dashboard.id,
        items: formatEcDashboardData(dashboard),
      },
    });
  }
}

function* addDashboard({ payload: dashboard }) {
  const projectKey = yield select(projectKeySelector);
  const { organizationSlug, projectSlug } = yield select(urlOrganizationAndProjectSelector);
  const owner = yield select(userIdSelector);
  const { name, onSuccess, onError } = dashboard;
  const isPreconfigured = typeof dashboard.config !== 'undefined';

  try {
    let parsedConfig = null;
    let url = URLS.dashboards(projectKey);
    let data = dashboard;

    if (isPreconfigured) {
      parsedConfig = tryParseConfig(dashboard.config);

      if (!parsedConfig) {
        if (onError) {
          onError();
        }
        yield put(
          showNotification({
            messageId: 'addPreconfigDashboardError',
            type: NOTIFICATION_TYPES.ERROR,
          }),
        );

        return;
      }

      url = URLS.dashboardPreconfigured(projectKey);
      data = {
        name: dashboard.name,
        description: dashboard.description,
        config: parsedConfig,
      };
    }

    const response = yield call(fetch, url, {
      method: 'post',
      data,
    });

    if (onSuccess) {
      onSuccess();
    }

    const { id } = response;

    yield put(addDashboardSuccessAction({ id, owner, ...dashboard }));
    yield put({ type: INCREASE_TOTAL_DASHBOARDS_LOCALLY });
    yield put(
      showNotification({
        messageId: 'addDashboardSuccess',
        type: NOTIFICATION_TYPES.SUCCESS,
      }),
    );

    yield put(hideModalAction());
    const query = yield select(pagePropertiesSelector);
    yield put({
      type: PROJECT_DASHBOARD_ITEM_PAGE,
      payload: { projectSlug, dashboardId: id, organizationSlug },
      meta: {
        query,
      },
    });
  } catch (error) {
    if (isPreconfigured && onError) {
      onError();
    }

    yield put(getDashboardNotificationAction(error, name));
  }
}

function* duplicateDashboard({ payload: dashboard }) {
  const projectKey = yield select(activeProjectKeySelector);
  try {
    const config = yield call(fetch, URLS.dashboardConfig(projectKey, dashboard.id));
    const result = yield call(fetch, URLS.dashboardPreconfigured(projectKey), {
      method: 'post',
      data: {
        name: dashboard.name,
        description: dashboard.description,
        config,
      },
    });

    const newDashboard = yield call(fetch, URLS.dashboard(projectKey, result.id));
    yield put(addDashboardSuccessAction(newDashboard));
    yield put({ type: INCREASE_TOTAL_DASHBOARDS_LOCALLY });

    yield put(
      showNotification({
        messageId: 'duplicateDashboardSuccess',
        type: NOTIFICATION_TYPES.SUCCESS,
      }),
    );
    yield put(hideModalAction());
  } catch (error) {
    yield put(getDashboardNotificationAction(error, dashboard.name));
  }
}

function* updateDashboard({ payload: dashboard }) {
  const projectKey = yield select(projectKeySelector);
  const { name, description, id } = dashboard;

  try {
    yield call(fetch, URLS.dashboard(projectKey, id), {
      method: 'put',
      data: { name, description },
    });
    yield put(updateDashboardItemSuccessAction(dashboard));
    yield put(
      showNotification({
        messageId: 'updateDashboardSuccess',
        type: NOTIFICATION_TYPES.SUCCESS,
      }),
    );
    yield put(hideModalAction());
  } catch (error) {
    yield put(getDashboardNotificationAction(error, name));
  }
}

function* updateDashboardWidgets({ payload: dashboard }) {
  const projectKey = yield select(projectKeySelector);

  try {
    yield call(fetch, URLS.dashboard(projectKey, dashboard.id), {
      method: 'put',
      data: {
        name: dashboard.name,
        updateWidgets: dashboard.widgets,
      },
    });
    yield put(updateDashboardItemSuccessAction(dashboard));
  } catch (error) {
    // e.g. 403 for a locked dashboard: show the server's message
    yield put(showDefaultErrorNotification(error));
  }
}

function* removeDashboard({ payload: id }) {
  try {
    const projectKey = yield select(projectKeySelector);
    yield call(fetch, URLS.dashboard(projectKey, id), {
      method: 'delete',
    });
    yield put(deleteDashboardSuccessAction(id));
    yield put({ type: DECREASE_TOTAL_DASHBOARDS_LOCALLY });
    yield put(
      showNotification({
        messageId: 'deleteDashboardSuccess',
        type: NOTIFICATION_TYPES.SUCCESS,
      }),
    );
  } catch (error) {
    yield put(showDefaultErrorNotification(error));
  }
}

function* redirectAfterDelete({ payload: dashboardId }) {
  const activePage = yield select(pageSelector);
  const { organizationSlug, projectSlug } = yield select(urlOrganizationAndProjectSelector);
  if (activePage === PROJECT_DASHBOARD_ITEM_PAGE) {
    const activeDashboardId = yield select(activeDashboardIdSelector);
    if (activeDashboardId === dashboardId) {
      yield put(hideModalAction());
      yield put(
        redirect({
          type: PROJECT_DASHBOARD_PAGE,
          payload: { organizationSlug, projectSlug },
        }),
      );
    }
  }
}

function changeVisibilityType({ payload: visibilityType }) {
  setStorageItem(DASHBOARDS_VISIBILITY_TYPE_STORAGE_KEY, visibilityType);
}

function changeFullWidthMode({ payload: fullWidthMode }) {
  setStorageItem(DASHBOARDS_FULL_WIDTH_MODE_STORAGE_KEY, fullWidthMode);
}

function* updateDashboardLocked({ payload: { locked, dashboard } }) {
  const projectKey = yield select(projectKeySelector);

  try {
    yield call(fetch, URLS.dashboard(projectKey, dashboard.id), {
      method: 'patch',
      data: { locked },
    });
    yield put(updateDashboardLockedSuccessAction(dashboard.id, locked));
    yield put(showSuccessNotification({ messageId: 'updateDashboardLockedSuccess' }));
  } catch (error) {
    yield put(showDefaultErrorNotification(error));
  }
}

export function* dashboardSagas() {
  yield all([
    yield takeLatest(FETCH_DASHBOARDS, fetchDashboards),
    yield takeEvery(FETCH_DASHBOARD, fetchDashboard),
    yield takeEvery(ADD_DASHBOARD, addDashboard),
    yield takeEvery(UPDATE_DASHBOARD, updateDashboard),
    yield takeEvery(UPDATE_DASHBOARD_WIDGETS, updateDashboardWidgets),
    yield takeEvery(REMOVE_DASHBOARD, removeDashboard),
    yield takeEvery(CHANGE_VISIBILITY_TYPE, changeVisibilityType),
    yield takeEvery(CHANGE_FULL_WIDTH_MODE, changeFullWidthMode),
    yield takeEvery(REMOVE_DASHBOARD_SUCCESS, redirectAfterDelete),
    yield takeEvery(DUPLICATE_DASHBOARD, duplicateDashboard),
    yield takeEvery(UPDATE_DASHBOARD_LOCKED, updateDashboardLocked),
  ]);
}
