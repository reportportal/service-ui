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

import { runSaga } from 'redux-saga';
import { fetch } from 'common/utils';
import { FolderTreeViewMode, FolderTreeViewModeScope } from 'common/utils/folderUtils';
import { testCaseSagas } from './sagas';
import { deleteFolderAction, DeleteFolderParams } from './actionCreators';
import { DELETE_FOLDER_SUCCESS, GET_TEST_CASES_BY_FOLDER_ID } from './constants';

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: jest.fn(),
}));

const mockedFetch = fetch as unknown as jest.Mock;

const USER_ID = 'user-1';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

// Root (1) > Child (2) > Grandchild (3); Other root (4).
const folders = [
  { id: 1, name: 'Root', parentFolderId: null, countOfTestCases: 1 },
  { id: 2, name: 'Child', parentFolderId: 1, countOfTestCases: 1 },
  { id: 3, name: 'Grandchild', parentFolderId: 2, countOfTestCases: 1 },
  { id: 4, name: 'Other root', parentFolderId: null, countOfTestCases: 1 },
];

const saveViewMode = (viewMode: FolderTreeViewMode) =>
  localStorage.setItem(
    `${USER_ID}_settings`,
    JSON.stringify({
      [`${FolderTreeViewModeScope.TEST_CASE_LIBRARY}FolderTreeViewMode`]: viewMode,
    }),
  );

interface AnyAction {
  type: string;
  payload?: unknown;
}

const deleteFolder = async (deletedFolderId: number, activeFolderId: number) => {
  const dispatched: AnyAction[] = [];
  let listeners: Array<(action: AnyAction) => void> = [];
  const state = {
    project: { info: { projectKey: 'demo' } },
    user: { info: { userId: USER_ID } },
    location: {
      payload: { organizationSlug: 'org', projectSlug: 'prj' },
      query: { offset: '20', testCasesSearchParams: 'login' },
    },
    testCase: {
      folders: { data: folders },
      testCases: { list: [], page: { number: 2, size: 20, totalElements: 30, totalPages: 2 } },
    },
  };
  const io = {
    dispatch: (action: AnyAction) => {
      dispatched.push(action);
      listeners.forEach((listener) => listener(action));
    },
    getState: () => state,
    subscribe: (listener: (action: AnyAction) => void) => {
      listeners.push(listener);

      return () => {
        listeners = listeners.filter((item) => item !== listener);
      };
    },
  };
  const task = runSaga(io, testCaseSagas);
  const setAllTestCases = jest.fn();

  io.dispatch(
    deleteFolderAction({
      folder: { id: deletedFolderId },
      activeFolderId,
      setAllTestCases,
    } as unknown as DeleteFolderParams),
  );
  await flush();
  task.cancel();

  const requestedUrls = (mockedFetch.mock.calls as Array<[string]>).map(([url]) => url);
  const listRequests = requestedUrls.filter((url) => url.includes('/tms/test-case?'));

  return { dispatched, setAllTestCases, listRequests };
};

describe('controllers/testCase/sagas: folder delete in "All test cases within subfolders"', () => {
  beforeEach(() => {
    mockedFetch.mockReset();
    mockedFetch.mockResolvedValue({ content: [], page: { totalElements: 0 } });
    localStorage.clear();
  });

  test('reloads the list of the selected folder with the current page when a subfolder is deleted', async () => {
    saveViewMode(FolderTreeViewMode.SUBFOLDERS);

    const { dispatched, setAllTestCases, listRequests } = await deleteFolder(3, 1);

    const types = dispatched.map(({ type }) => type);
    expect(types.indexOf(GET_TEST_CASES_BY_FOLDER_ID)).toBeGreaterThan(
      types.indexOf(DELETE_FOLDER_SUCCESS),
    );
    expect(setAllTestCases).not.toHaveBeenCalled();
    expect(listRequests).toHaveLength(1);

    const query = new URLSearchParams(listRequests[0].split('?')[1]);
    expect(query.get('filter.eq.testFolderIdWithSubfolders')).toBe('1');
    expect(query.get('filter.cnt.name')).toBe('login');
    expect(query.get('offset')).toBe('20');
    expect(query.get('limit')).toBe('20');
  });

  test.each([FolderTreeViewMode.TREE, FolderTreeViewMode.FLAT])(
    'does not reload the list in the %s mode',
    async (viewMode) => {
      saveViewMode(viewMode);

      const { listRequests } = await deleteFolder(3, 1);

      expect(listRequests).toHaveLength(0);
    },
  );

  test('does not reload the list when the deleted folder is outside the selected folder', async () => {
    saveViewMode(FolderTreeViewMode.SUBFOLDERS);

    const { listRequests, setAllTestCases } = await deleteFolder(4, 1);

    expect(listRequests).toHaveLength(0);
    expect(setAllTestCases).not.toHaveBeenCalled();
  });

  test.each([
    ['the selected folder', 1],
    ['an ancestor of the selected folder', 2],
  ])('opens All test cases without a second request when %s is deleted', async (_, deletedId) => {
    saveViewMode(FolderTreeViewMode.SUBFOLDERS);

    const { listRequests, setAllTestCases } = await deleteFolder(
      deletedId,
      deletedId === 1 ? 1 : 3,
    );

    expect(setAllTestCases).toHaveBeenCalledTimes(1);
    expect(listRequests).toHaveLength(0);
  });
});
