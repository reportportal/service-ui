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

import { applyMiddleware, combineReducers, createStore } from 'redux';
import createSagaMiddleware from 'redux-saga';
import { fetch } from 'common/utils/fetch';
import { fetchSuccessAction } from 'controllers/fetch';
import { duplicateDashboardAction, fetchDashboardsAction } from './actionCreators';
import {
  DASHBOARD_NAME_FILTER_KEY,
  DECREASE_TOTAL_DASHBOARDS_LOCALLY,
  NAMESPACE,
} from './constants';
import { dashboardReducer } from './reducer';
import { dashboardSagas } from './sagas';
import { totalDashboardsSelector } from './selectors';

jest.mock('common/utils/fetch', () => ({
  ...jest.requireActual('common/utils/fetch'),
  fetch: jest.fn(),
}));

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('controllers/dashboard/sagas: total dashboards', () => {
  let store;
  let task;
  let countRequests;

  const getTotal = () => totalDashboardsSelector(store.getState());
  const search = (name) =>
    store.dispatch(fetchDashboardsAction({ [DASHBOARD_NAME_FILTER_KEY]: name }));
  const clearSearch = () => store.dispatch(fetchDashboardsAction());
  const receiveList = (totalElements) =>
    store.dispatch(fetchSuccessAction(NAMESPACE, { content: [], page: { totalElements } }));
  const receiveCount = (index, totalElements) => {
    countRequests[index].resolve({ page: { totalElements } });
    return flush();
  };
  const failCount = (index) => {
    countRequests[index].reject(new Error('failed'));
    return flush();
  };

  beforeEach(() => {
    countRequests = [];
    fetch.mockReset();
    fetch.mockImplementation(
      (url) =>
        new Promise((resolve, reject) => {
          countRequests.push({ url, resolve, reject });
        }),
    );
    const sagaMiddleware = createSagaMiddleware();
    store = createStore(
      combineReducers({
        dashboards: dashboardReducer,
        location: (state = { query: {} }) => state,
        user: (state = {}) => state,
      }),
      applyMiddleware(sagaMiddleware),
    );
    task = sagaMiddleware.run(dashboardSagas);
  });

  afterEach(() => {
    task.cancel();
  });

  test('keeps the total of all dashboards during a search', async () => {
    clearSearch();
    receiveList(3000);
    expect(countRequests).toHaveLength(0);

    search('demo');
    receiveList(5);
    expect(getTotal()).toBe(3000);
    expect(countRequests[0].url).not.toContain(DASHBOARD_NAME_FILTER_KEY);

    await receiveCount(0, 3000);
    expect(getTotal()).toBe(3000);
  });

  test('requests the total again after a failed request instead of using the matches', async () => {
    search('demo');
    receiveList(5);
    await failCount(0);

    search('demo 1');
    expect(getTotal()).toBe(0);
    await receiveCount(1, 3000);
    expect(getTotal()).toBe(3000);
  });

  test('replaces the total left from another project', async () => {
    clearSearch();
    receiveList(3000);

    search('demo');
    receiveList(2);
    await receiveCount(0, 10);
    expect(getTotal()).toBe(10);
  });

  test('ignores the total requested before a dashboard was removed', async () => {
    clearSearch();
    receiveList(3000);
    search('demo');
    receiveList(5);

    store.dispatch({ type: DECREASE_TOTAL_DASHBOARDS_LOCALLY });
    await receiveCount(0, 3000);
    expect(getTotal()).toBe(2999);
  });

  test('increases the total after a dashboard is duplicated', async () => {
    clearSearch();
    receiveList(1);
    fetch.mockResolvedValue({ id: 2 });

    store.dispatch(duplicateDashboardAction({ id: 1, name: 'demo_copy' }));
    await flush();
    expect(getTotal()).toBe(2);
  });

  test('ignores the total of a cleared search', async () => {
    search('demo');
    clearSearch();
    receiveList(2999);

    await receiveCount(0, 3000);
    expect(getTotal()).toBe(2999);
  });
});
