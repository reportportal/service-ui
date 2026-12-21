/*
 * Copyright 2025 EPAM Systems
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

import { AnyAction, applyMiddleware, combineReducers, createStore, Middleware } from 'redux';
import createSagaMiddleware from 'redux-saga';
import { fetch } from 'common/utils';
import { PROJECT_MILESTONES_PAGE } from 'controllers/pages';
import { SHOW_NOTIFICATION } from 'controllers/notification/constants';

import { testPlanSagas } from './sagas';
import { getTestPlanAction } from './actionCreators';
import { testPlanReducer } from './reducer';
import { testPlanFoldersSelector } from './selectors';

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: jest.fn(),
}));

const mockedFetch = fetch as unknown as jest.Mock;

const TEST_PLAN_ID = 72;
const FOLDERS_URL = /\/test-folders\/searches$/;

interface FolderSearchRequest {
  data: {
    offset: number;
    limit: number;
    search_criteria: { filter_key: string; value: string }[];
  };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

// Folder 1 is the plan root; folders 2..2500 are its children, so the last ones come on the third page.
const folders = Array.from({ length: 2500 }, (_, index) => ({
  id: index + 1,
  name: `Folder ${index + 1}`,
  parent_folder_id: index === 0 ? null : 1,
  count_of_test_cases: 1,
}));

const setupStore = () => {
  const actions: AnyAction[] = [];
  const recordActions: Middleware = () => (next) => (action: AnyAction) => {
    actions.push(action);

    return next(action);
  };
  const sagaMiddleware = createSagaMiddleware();
  const store = createStore(
    combineReducers({
      project: (state = { info: { projectKey: 'demo' } }) => state,
      location: (
        state = { payload: { testPlanId: String(TEST_PLAN_ID) }, prev: { payload: {} } },
      ) => state,
      testPlan: testPlanReducer,
    }),
    applyMiddleware(recordActions, sagaMiddleware),
  );
  sagaMiddleware.run(testPlanSagas);

  return { store, actions };
};

const mockApi = (failingOffset?: number) => {
  mockedFetch.mockImplementation((url: string, options?: FolderSearchRequest) => {
    if (FOLDERS_URL.test(url)) {
      const { offset, limit } = options?.data ?? { offset: 0, limit: 0 };

      if (offset === failingOffset) {
        return Promise.reject(new Error('Internal server error'));
      }

      return Promise.resolve({
        items: folders.slice(offset, offset + limit),
        offset,
        limit,
        total_count: folders.length,
      });
    }

    if (url.includes('/test-case')) {
      return Promise.resolve({ content: [], page: { totalElements: 0 } });
    }

    return Promise.resolve({ id: TEST_PLAN_ID, name: 'Plan' });
  });
};

const folderRequests = () =>
  (mockedFetch.mock.calls as [string, FolderSearchRequest?][]).filter(([url]) =>
    FOLDERS_URL.test(url),
  );

describe('Test Plan folders', () => {
  beforeEach(() => {
    mockedFetch.mockReset();
  });

  it('keeps every folder of the plan, from all pages', async () => {
    mockApi();
    const { store } = setupStore();

    store.dispatch(getTestPlanAction({ testPlanId: TEST_PLAN_ID }));
    await flush();
    await flush();

    expect(folderRequests()).toHaveLength(3);
    expect(
      folderRequests().every(([, request]) =>
        request?.data.search_criteria.some(
          ({ filter_key: key, value }) => key === 'test_plan_id' && value === String(TEST_PLAN_ID),
        ),
      ),
    ).toBe(true);
    expect(testPlanFoldersSelector(store.getState())).toHaveLength(2500);
  });

  it('shows the error and stays on the plan when a page of folders fails', async () => {
    mockApi(1000);
    const { store, actions } = setupStore();

    store.dispatch(getTestPlanAction({ testPlanId: TEST_PLAN_ID }));
    await flush();
    await flush();

    expect(testPlanFoldersSelector(store.getState())).toHaveLength(0);
    expect(actions.some(({ type }) => type === SHOW_NOTIFICATION)).toBe(true);
    expect(actions.some(({ type }) => type === PROJECT_MILESTONES_PAGE)).toBe(false);
  });
});
