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

import { applyMiddleware, createStore } from 'redux';
import createSagaMiddleware from 'redux-saga';
import { fetch } from 'common/utils';
import { FolderTreeViewMode, FolderTreeViewModeScope } from 'common/utils/folderUtils';
import { testPlanSagas } from './sagas';
import { getTestPlanAction } from './actionCreators';

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: jest.fn(),
}));

const mockedFetch = fetch as unknown as jest.Mock;

const USER_ID = 'user-1';
const TEST_PLAN_ID = '20';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

// Plan tree: Root (1) > Feedback (2, no plan test cases) > Performance (3); Other root (4).
const planFolders = [
  { id: 1, name: 'Root', parentFolderId: null, countOfTestCases: 1 },
  { id: 2, name: 'Feedback', parentFolderId: 1, countOfTestCases: 0 },
  { id: 3, name: 'Performance', parentFolderId: 2, countOfTestCases: 2 },
  { id: 4, name: 'Other root', parentFolderId: null, countOfTestCases: 2 },
];

const setupStore = (prevTestPlanId?: string) => {
  const sagaMiddleware = createSagaMiddleware();
  const state = {
    project: { info: { projectKey: 'demo' } },
    user: { info: { userId: USER_ID } },
    location: {
      payload: { testPlanId: TEST_PLAN_ID },
      prev: { payload: { testPlanId: prevTestPlanId } },
    },
    testPlan: { testPlanFolders: { content: planFolders } },
    testCase: {},
  };
  const store = createStore((s = state) => s, applyMiddleware(sagaMiddleware));
  sagaMiddleware.run(testPlanSagas);

  return store;
};

const saveViewMode = (viewMode: FolderTreeViewMode) =>
  localStorage.setItem(
    `${USER_ID}_settings`,
    JSON.stringify({
      [`${FolderTreeViewModeScope.TEST_PLAN}FolderTreeViewMode_${TEST_PLAN_ID}`]: viewMode,
    }),
  );

const requestedUrls = () => mockedFetch.mock.calls.map(([url]: [string]) => url);

const testCasesQuery = () => {
  const url = requestedUrls().find((requestUrl) => requestUrl.includes('/test-case'));

  return new URLSearchParams(url?.split('?')[1]);
};

describe('controllers/testPlan/sagas: tree view modes', () => {
  beforeEach(() => {
    mockedFetch.mockReset();
    // one body serves the plan, its folders search page and its test cases page
    mockedFetch.mockResolvedValue({
      content: [],
      page: { totalElements: 0 },
      items: [],
      total_count: 0,
    });
    localStorage.clear();
  });

  test('"All test cases within subfolders" requests the folder with its subfolders by one id', async () => {
    saveViewMode(FolderTreeViewMode.SUBFOLDERS);
    const store = setupStore(TEST_PLAN_ID);

    store.dispatch(getTestPlanAction({ testPlanId: TEST_PLAN_ID, folderId: 1, offset: 0 }));
    await flush();

    expect(testCasesQuery().get('filter.eq.testFolderIdWithSubfolders')).toBe('1');
    expect(testCasesQuery().get('filter.in.testFolderId')).toBeNull();
    expect(testCasesQuery().get('filter.eq.testFolderId')).toBeNull();
  });

  test('Tree and Flat view request only the selected folder', async () => {
    saveViewMode(FolderTreeViewMode.FLAT);
    const store = setupStore(TEST_PLAN_ID);

    store.dispatch(getTestPlanAction({ testPlanId: TEST_PLAN_ID, folderId: 1, offset: 0 }));
    await flush();

    expect(testCasesQuery().get('filter.eq.testFolderId')).toBe('1');
    expect(testCasesQuery().get('filter.eq.testFolderIdWithSubfolders')).toBeNull();
  });

  test('a list-only reload after a view mode switch does not reload the plan and its folders', async () => {
    saveViewMode(FolderTreeViewMode.SUBFOLDERS);
    // Opened from another page: a route load would reload the plan.
    const store = setupStore(undefined);

    store.dispatch(
      getTestPlanAction({ testPlanId: TEST_PLAN_ID, folderId: 1, offset: 0, testCasesOnly: true }),
    );
    await flush();

    expect(requestedUrls()).toHaveLength(1);
    expect(requestedUrls()[0]).toContain(`/tms/test-plan/${TEST_PLAN_ID}/test-case`);
  });

  test('a forced plan reload is not skipped by a list-only reload', async () => {
    saveViewMode(FolderTreeViewMode.SUBFOLDERS);
    const store = setupStore(TEST_PLAN_ID);

    store.dispatch(
      getTestPlanAction({
        testPlanId: TEST_PLAN_ID,
        folderId: 1,
        offset: 0,
        testCasesOnly: true,
        forceReloadPlan: true,
      }),
    );
    await flush();

    expect(requestedUrls()).toHaveLength(3);
    expect(requestedUrls()[0]).toContain(`/tms/test-plan/${TEST_PLAN_ID}`);
    expect(testCasesQuery().get('filter.eq.testFolderIdWithSubfolders')).toBe('1');
  });
});
