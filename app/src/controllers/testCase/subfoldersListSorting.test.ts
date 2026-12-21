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
import { testCaseSagas } from './sagas';
import { getAllTestCasesAction, getTestCaseByFolderIdAction } from './actionCreators';

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: jest.fn(),
}));

const mockedFetch = fetch as unknown as jest.Mock;

const USER_ID = 'user-1';
const SETTINGS_KEY = `${USER_ID}_settings`;

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const folders = [
  { id: 1, name: 'Root', parentFolderId: null, countOfTestCases: 1 },
  { id: 2, name: 'Child', parentFolderId: 1, countOfTestCases: 1 },
  { id: 3, name: 'Grandchild', parentFolderId: 2, countOfTestCases: 1 },
];

const setupStore = () => {
  const sagaMiddleware = createSagaMiddleware();
  const state = {
    project: { info: { projectKey: 'demo' } },
    user: { info: { userId: USER_ID } },
    testCase: { folders: { data: folders } },
  };
  const store = createStore((s = state) => s, applyMiddleware(sagaMiddleware));
  sagaMiddleware.run(testCaseSagas);

  return store;
};

const lastRequestQuery = () => {
  const calls = mockedFetch.mock.calls as Array<[string]>;
  const [url] = calls[calls.length - 1];

  return new URLSearchParams(url.split('?')[1]);
};

describe('controllers/testCase/sagas: "All test cases within subfolders" list', () => {
  beforeEach(() => {
    mockedFetch.mockReset();
    mockedFetch.mockResolvedValue({ content: [], page: { totalElements: 0 } });
    localStorage.clear();
  });

  test('is requested for the folder and all its subfolders and sorted as "All test cases"', async () => {
    // Custom order is the saved option (EPMRPP-115683); the subfolders list must not use it.
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        [`${FolderTreeViewModeScope.TEST_CASE_LIBRARY}FolderTreeViewMode`]:
          FolderTreeViewMode.SUBFOLDERS,
        testCaseListSorting: { field: 'position', direction: 'ASC' },
      }),
    );
    const store = setupStore();

    store.dispatch(getAllTestCasesAction({ offset: 0, limit: 20 }));
    await flush();
    const allTestCasesQuery = lastRequestQuery();

    store.dispatch(getTestCaseByFolderIdAction({ folderId: 1, offset: 0, limit: 20 }));
    await flush();
    const subfoldersQuery = lastRequestQuery();

    expect(subfoldersQuery.get('filter.eq.testFolderIdWithSubfolders')).toBe('1');
    expect(subfoldersQuery.get('filter.in.testFolderId')).toBeNull();
    expect(subfoldersQuery.get('filter.eq.testFolderId')).toBeNull();
    expect(subfoldersQuery.get('sort')).toBe(allTestCasesQuery.get('sort'));
  });
});
