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

import { act, useEffect } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { IntlProvider } from 'react-intl';
import { createStore } from 'redux';

import { NOTIFICATION_TYPES } from 'controllers/notification';
import { foldersSelector } from 'controllers/testCase';
import { NotificationList } from 'components/main/notification/notificationList/notificationList';

import { useDuplicateFolder } from './useDuplicateFolder';

const mockDispatch = jest.fn();
const mockFetch = jest.fn();
const mockFetchAllFolders = jest.fn();
const mockHandleOperationError = jest.fn();
const mockShowErrorNotification = jest.fn();
const mockHandleOperationSuccess = jest.fn();
const mockUseSelector = jest.fn();
const mockGetDuplicationFailure = jest.fn();

jest.mock('react-redux', () => ({
  ...jest.requireActual<Record<string, unknown>>('react-redux'),
  useDispatch: () => mockDispatch,
  useSelector: (selector: unknown) => mockUseSelector(selector) as unknown,
}));
jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: (...args: unknown[]) => mockFetch(...args) as unknown,
}));
jest.mock('controllers/testCase/utils/fetchAllFolders', () => ({
  fetchAllFolders: (...args: unknown[]) => mockFetchAllFolders(...args) as unknown,
}));
jest.mock('../../../hooks/useFolderOperationUI', () => ({
  useFolderOperationUI: () => ({
    isLoading: false,
    handleOperationStart: jest.fn(),
    handleOperationSuccess: mockHandleOperationSuccess,
    handleOperationError: mockHandleOperationError,
    showErrorNotification: mockShowErrorNotification,
  }),
}));
jest.mock('../../../hooks/useNavigateToFolder', () => ({
  useNavigateToFolder: () => ({ navigateToFolderAfterAction: jest.fn() }),
}));
jest.mock('./duplicationResult', () => ({
  getDuplicationFailure: () => mockGetDuplicationFailure() as unknown,
}));

const PARTIAL_FAILURE = {
  successIds: [],
  successCount: 1,
  totalCount: 2,
  failureCount: 1,
  errors: [
    { id: 5, message: 'Name is too long' },
    { id: 6, message: 'Name is too long' },
  ],
};

const NAME = 'x<form><input type="password"></form>';

// Renders a notification the way the app shows it.
const renderToast = (messageId: string, values: unknown) => {
  const container = document.createElement('div');
  const root = createRoot(container);
  const store = createStore(() => ({
    notifications: [{ uid: 1, type: NOTIFICATION_TYPES.SUCCESS, messageId, values }],
  }));

  act(() =>
    root.render(
      <Provider store={store}>
        <IntlProvider locale="en">
          <NotificationList />
        </IntlProvider>
      </Provider>,
    ),
  );

  return { container, unmount: () => act(() => root.unmount()) };
};

describe('useDuplicateFolder', () => {
  let container: HTMLDivElement;
  let root: Root;
  const hook: { duplicateFolder?: ReturnType<typeof useDuplicateFolder>['duplicateFolder'] } = {};

  const Harness = () => {
    const { duplicateFolder } = useDuplicateFolder();

    useEffect(() => {
      hook.duplicateFolder = duplicateFolder;
    }, [duplicateFolder]);

    return null;
  };

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    jest.clearAllMocks();
    mockUseSelector.mockImplementation(() => 'proj');
    mockGetDuplicationFailure.mockReturnValue(PARTIAL_FAILURE);
    container = document.createElement('div');
    root = createRoot(container);
    act(() => root.render(<Harness />));
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('reports a partial duplication even when the folder refresh fails', async () => {
    mockFetch.mockResolvedValueOnce({ id: 7, name: 'Copy', parentFolderId: null });
    mockFetchAllFolders.mockRejectedValueOnce(new TypeError('refresh failed'));

    await act(() => hook.duplicateFolder?.({ folderId: 3, folderName: 'Copy' }));

    // the copy is done: the operation finishes (the modal closes) and the refresh is a warning
    expect(mockHandleOperationError).not.toHaveBeenCalled();
    expect(mockHandleOperationSuccess).toHaveBeenCalledTimes(1);
    expect(mockHandleOperationSuccess).toHaveBeenCalledWith({ fromDragDrop: false });
    expect(mockShowErrorNotification).not.toHaveBeenCalled();
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          messageId: 'errorOccurredTryAgain',
          type: NOTIFICATION_TYPES.WARNING,
        }) as unknown,
      }),
    );
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          messageId: 'batchPartialFailure',
          type: NOTIFICATION_TYPES.WARNING,
          // The shared partial-failure toast lists each backend message once.
          values: expect.objectContaining({ errors: 'Name is too long' }) as unknown,
        }) as unknown,
      }),
    );
  });

  test('shows the API message when the folder refresh after a duplicate fails', async () => {
    mockFetch.mockResolvedValueOnce({ id: 7, name: 'Copy', parentFolderId: null });
    mockFetchAllFolders.mockRejectedValueOnce({
      errorCode: 5000,
      message: 'Folders are unavailable',
    });

    await act(() => hook.duplicateFolder?.({ folderId: 3, folderName: 'Copy' }));

    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          message: 'Folders are unavailable',
          type: NOTIFICATION_TYPES.WARNING,
        }) as unknown,
      }),
    );
    expect(mockHandleOperationSuccess).toHaveBeenCalledTimes(1);
  });

  // Folders are shared within the project, so their names may come from another user.
  test.each([
    ['a folder', 2, `Folder '${NAME}' has been successfully duplicated to '${NAME}'.`],
    ['the root', null, `Folder '${NAME}' has been successfully duplicated to root folder.`],
  ])(
    'the success toast shows folder names as text when duplicating to %s',
    async (_, parentFolderId, text) => {
      const folders = [
        { id: 2, name: NAME },
        { id: 3, name: NAME },
      ];

      mockUseSelector.mockImplementation((selector) =>
        selector === foldersSelector ? folders : 'proj',
      );
      mockGetDuplicationFailure.mockReturnValue(null);
      mockFetch.mockResolvedValueOnce({ id: 7, name: 'Copy', parentFolderId });
      mockFetchAllFolders.mockResolvedValueOnce(folders);
      act(() => root.render(<Harness />));

      await act(() => hook.duplicateFolder?.({ folderId: 3, folderName: 'Copy' }));

      const [[{ successMessageId, messageValues }]] = mockHandleOperationSuccess.mock.calls as [
        [{ successMessageId: string; messageValues: unknown }],
      ];
      const toast = renderToast(successMessageId, messageValues);

      expect(toast.container.textContent).toContain(text);
      expect(toast.container.querySelector('form, input')).toBeNull();
      toast.unmount();
    },
  );
});
