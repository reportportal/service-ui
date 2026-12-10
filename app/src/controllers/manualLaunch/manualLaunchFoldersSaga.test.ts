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
import { fetch } from 'common/utils';
import { FolderTreeViewMode, FolderTreeViewModeScope } from 'common/utils/folderUtils';
import type { AppState } from 'types/store';
import { manualLaunchesSagas } from './sagas';
import {
  getManualLaunchFoldersAction,
  getManualLaunchTestCaseExecutionsAction,
} from './actionCreators';
import { manualLaunchFoldersReducer } from './reducer';
import { manualLaunchFoldersSelector } from './selectors';

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: jest.fn(),
}));

const mockedFetch = fetch as unknown as jest.Mock;

const USER_ID = 'user-1';
const LAUNCH_ID = 10;
const FOLDERS_URL = /\/launch\/manual\/10\/folder\?/;

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

// Folder 1 is the root; folders 2..250 are its children, so the last ones come on the third page.
const folders = Array.from({ length: 250 }, (_, index) => ({
  id: index + 1,
  name: `Folder ${index + 1}`,
  parentFolderId: index === 0 ? null : 1,
  countOfTestCases: 1,
}));

const setupStore = () => {
  const sagaMiddleware = createSagaMiddleware();
  const store = createStore(
    combineReducers({
      project: (state = { info: { projectKey: 'demo' } }) => state,
      user: (state = { info: { userId: USER_ID } }) => state,
      manualLaunchFolders: manualLaunchFoldersReducer,
    }),
    applyMiddleware(sagaMiddleware),
  );
  sagaMiddleware.run(manualLaunchesSagas);

  return store;
};

const mockFoldersAndExecutions = (folderResolvers: Array<() => void>) => {
  mockedFetch.mockImplementation((url: string) => {
    if (FOLDERS_URL.test(url)) {
      const offset = Number(/offset=(\d+)/.exec(url)?.[1] ?? 0);
      const limit = Number(/limit=(\d+)/.exec(url)?.[1] ?? 0);

      return new Promise((resolve) => {
        folderResolvers.push(() =>
          resolve({
            content: folders.slice(offset, offset + limit),
            page: { totalElements: folders.length },
          }),
        );
      });
    }

    return Promise.resolve({ content: [], page: { totalElements: 0 } });
  });
};

// Answers the folder pages one by one, as the saga requests them.
const resolvePendingFolderPages = async (folderResolvers: Array<() => void>): Promise<void> => {
  const resolveNextPage = folderResolvers.shift();

  if (!resolveNextPage) {
    return;
  }

  resolveNextPage();
  await flush();
  await resolvePendingFolderPages(folderResolvers);
};

describe('controllers/manualLaunch/sagas: launch folders', () => {
  beforeEach(() => {
    mockedFetch.mockReset();
    localStorage.clear();
  });

  test('loads every folder of the launch page by page, with no folder limit', async () => {
    const folderResolvers: Array<() => void> = [];
    mockFoldersAndExecutions(folderResolvers);
    const store = setupStore();

    store.dispatch(getManualLaunchFoldersAction({ launchId: LAUNCH_ID }));
    await flush();
    await resolvePendingFolderPages(folderResolvers);

    const folderUrls = mockedFetch.mock.calls
      .map(([url]: [string]) => url)
      .filter((url) => FOLDERS_URL.test(url));

    expect(folderUrls).toHaveLength(3);
    expect(folderUrls[0]).toContain('offset=0');
    expect(folderUrls[2]).toContain('offset=200');
    folderUrls.forEach((url) => expect(url).toContain('limit=100'));
    expect(manualLaunchFoldersSelector(store.getState() as AppState)).toHaveLength(folders.length);
  });

  test('"All test cases within subfolders" requests the folder with its subfolders by one id, without waiting for the folders', async () => {
    localStorage.setItem(
      `${USER_ID}_settings`,
      JSON.stringify({
        [`${FolderTreeViewModeScope.MANUAL_LAUNCH}FolderTreeViewMode_${LAUNCH_ID}`]:
          FolderTreeViewMode.SUBFOLDERS,
      }),
    );
    const folderResolvers: Array<() => void> = [];
    mockFoldersAndExecutions(folderResolvers);
    const store = setupStore();

    // The route loads the folders and the executions at the same time.
    store.dispatch(getManualLaunchFoldersAction({ launchId: LAUNCH_ID }));
    store.dispatch(getManualLaunchTestCaseExecutionsAction({ launchId: LAUNCH_ID, folderId: 1 }));
    await flush();

    const executionQueries = () =>
      mockedFetch.mock.calls
        .map(([url]: [string]) => url)
        .filter((url) => url.includes('/test-case/execution'))
        .map((url) => new URLSearchParams(url.split('?')[1]));

    // Sent while the first folder page is still loading.
    expect(folderResolvers).toHaveLength(1);
    expect(executionQueries()).toHaveLength(1);
    expect(executionQueries()[0].get('filter.eq.testFolderIdWithSubfolders')).toBe('1');
    expect(executionQueries()[0].get('filter.in.testFolderId')).toBeNull();
    expect(executionQueries()[0].get('filter.eq.testFolderId')).toBeNull();

    await resolvePendingFolderPages(folderResolvers);

    expect(executionQueries()).toHaveLength(1);
  });

  test('Tree view requests the executions of the selected folder only', async () => {
    const folderResolvers: Array<() => void> = [];
    mockFoldersAndExecutions(folderResolvers);
    const store = setupStore();

    store.dispatch(getManualLaunchTestCaseExecutionsAction({ launchId: LAUNCH_ID, folderId: 1 }));
    await flush();

    const executionUrl = mockedFetch.mock.calls
      .map(([url]: [string]) => url)
      .find((url) => url.includes('/test-case/execution'));
    const query = new URLSearchParams(executionUrl?.split('?')[1]);

    expect(query.get('filter.eq.testFolderId')).toBe('1');
    expect(query.get('filter.eq.testFolderIdWithSubfolders')).toBeNull();
  });
});
