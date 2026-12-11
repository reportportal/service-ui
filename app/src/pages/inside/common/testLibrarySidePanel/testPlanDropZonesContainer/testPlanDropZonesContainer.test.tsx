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

import { act, ComponentProps } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { IntlProvider } from 'react-intl';

import { ADD_BY_FOLDER_MAX_FOLDERS } from 'common/constants/tms';
import { TransformedFolder } from 'controllers/testCase';

import { TestPlanDropZones } from '../testPlanDropZones';
import { TestPlanDropZonesContainer } from './testPlanDropZonesContainer';

type DropZonesProps = ComponentProps<typeof TestPlanDropZones>;

const mockDispatch = jest.fn();
const mockFetch = jest.fn();
const mockOpenModal = jest.fn();
const mockShowErrorNotification = jest.fn();
let mockDropZonesProps: DropZonesProps;
const PLAN_LIMIT = 50000;
const LAUNCH_LIMIT = 5000;
const mockLimits: Record<string, number> = {};

jest.mock('react-redux', () => ({
  ...jest.requireActual<Record<string, unknown>>('react-redux'),
  useDispatch: () => mockDispatch,
  useSelector: (selector: (state: unknown) => unknown) =>
    selector({ appInfo: { api: { extensions: { result: mockLimits } } } }),
}));

jest.mock('react-tracking', () => ({
  useTracking: () => ({ trackEvent: jest.fn() }),
}));

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: (...args: unknown[]) => mockFetch(...args) as unknown,
}));

jest.mock('common/hooks', () => ({
  useModal: () => ({ openModal: mockOpenModal }),
  useNotification: () => ({ showErrorNotification: mockShowErrorNotification }),
}));

jest.mock(
  'pages/inside/testPlansPage/testPlanDetailsPage/testPlanFolders/allTestCasesPage',
  () => ({
    AddTestCasesToLaunchModal: () => null,
    ADD_TEST_CASES_TO_LAUNCH_MODAL_KEY: 'addTestCasesToLaunchModal',
  }),
);

// Without a search, as in the library: dropped folders go as folder ids.
jest.mock('../testLibraryPanelContext', () => ({
  usePanelActions: () => ({
    getFolderAddRequest: (folders: Array<{ id: number }>) => ({
      folderIds: folders.map(({ id }) => id),
    }),
  }),
}));

jest.mock('../testPlanDropZones', () => ({
  TestPlanDropZones: (props: DropZonesProps) => {
    mockDropZonesProps = props;
    return null;
  },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const TEST_PLAN_ID = 3;

const folder = (id: number, testsCount: number, folders: TransformedFolder[] = []) =>
  ({ id, name: `Folder ${id}`, testsCount, parentFolderId: null, folders }) as TransformedFolder;

describe('TestPlanDropZonesContainer: dropped folders', () => {
  let root: Root;
  let onAddTestCases: jest.Mock;
  let onClose: jest.Mock;

  const renderContainer = () => {
    act(() => {
      root.render(
        <IntlProvider locale="en">
          <TestPlanDropZonesContainer
            testPlanId={TEST_PLAN_ID}
            onAddTestCases={onAddTestCases}
            onClose={onClose}
          />
        </IntlProvider>,
      );
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockLimits['tms.add-by-folder.max-test-cases.plan'] = PLAN_LIMIT;
    mockLimits['tms.add-by-folder.max-test-cases.launch'] = LAUNCH_LIMIT;
    onAddTestCases = jest.fn().mockResolvedValue([1]);
    onClose = jest.fn();
    root = createRoot(document.createElement('div'));
    renderContainer();
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('adds dropped folders to the plan by id without downloading their test cases', async () => {
    await act(async () => {
      mockDropZonesProps.onAddFolderToTestPlan([folder(1, 2, [folder(2, 3)]), folder(4, 1)]);
      await Promise.resolve();
    });

    expect(onAddTestCases).toHaveBeenCalledWith({ folderIds: [1, 4] });
    expect(mockFetch).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  const dropFolderForLaunch = async () => {
    await act(async () => {
      mockDropZonesProps.onAddFolderAndCreateLaunch([folder(1, 2, [folder(2, 3)])]);
      await Promise.resolve();
    });
  };

  test('opens the launch modal with the test cases the plan accepted for the dropped folders', async () => {
    onAddTestCases.mockResolvedValue([11, 12, 13]);

    await dropFolderForLaunch();

    expect(onAddTestCases).toHaveBeenCalledWith({ folderIds: [1] });
    expect(mockFetch).not.toHaveBeenCalled();
    expect(mockOpenModal).toHaveBeenCalledWith({
      selectedRowsIds: [11, 12, 13],
      testCases: [],
      testPlanId: String(TEST_PLAN_ID),
      source: expect.any(String) as unknown,
      place: expect.any(String) as unknown,
    });
  });

  test('opens no launch modal when the plan accepted no test case', async () => {
    onAddTestCases.mockResolvedValue([]);

    await dropFolderForLaunch();

    expect(onClose).toHaveBeenCalled();
    expect(mockOpenModal).not.toHaveBeenCalled();
  });

  test('folders above the plan limit show the limit message and add nothing to the plan', () => {
    act(() => {
      mockDropZonesProps.onAddFolderToTestPlan([folder(1, PLAN_LIMIT, [folder(2, 1)])]);
    });

    expect(mockShowErrorNotification).toHaveBeenCalledWith({
      messageId: 'addByFolderLimitExceeded',
      values: { count: PLAN_LIMIT + 1, limit: PLAN_LIMIT },
    });
    expect(mockDispatch).not.toHaveBeenCalled();
    expect(onAddTestCases).not.toHaveBeenCalled();
  });

  test.each([
    ['the test plan', 'onAddFolderToTestPlan'],
    ['the test plan and a new launch', 'onAddFolderAndCreateLaunch'],
  ] as const)(
    'more root folders than the API accepts show a message and add nothing to %s',
    (_, handler) => {
      const folders = Array.from({ length: ADD_BY_FOLDER_MAX_FOLDERS + 1 }, (__, index) =>
        folder(index + 1, 1),
      );

      act(() => {
        mockDropZonesProps[handler](folders);
      });

      expect(mockShowErrorNotification).toHaveBeenCalledWith({
        messageId: 'addByFolderTooManyFolders',
        values: { count: ADD_BY_FOLDER_MAX_FOLDERS + 1, limit: ADD_BY_FOLDER_MAX_FOLDERS },
      });
      expect(mockDispatch).not.toHaveBeenCalled();
      expect(onAddTestCases).not.toHaveBeenCalled();
    },
  );

  test('exactly as many root folders as the API accepts are added', async () => {
    const folders = Array.from({ length: ADD_BY_FOLDER_MAX_FOLDERS }, (_, index) =>
      folder(index + 1, 1),
    );

    await act(async () => {
      mockDropZonesProps.onAddFolderToTestPlan(folders);
      await Promise.resolve();
    });

    expect(mockShowErrorNotification).not.toHaveBeenCalled();
    expect(onAddTestCases).toHaveBeenCalledWith({ folderIds: folders.map(({ id }) => id) });
  });

  test('large folders within the plan limit are added to the plan without confirmation', async () => {
    await act(async () => {
      mockDropZonesProps.onAddFolderToTestPlan([folder(1, LAUNCH_LIMIT + 1)]);
      await Promise.resolve();
    });

    expect(mockShowErrorNotification).not.toHaveBeenCalled();
    expect(mockDispatch).not.toHaveBeenCalled();
    expect(onAddTestCases).toHaveBeenCalledWith({ folderIds: [1] });
  });

  test('folders above the launch limit show the launch limit and create no launch', () => {
    act(() => {
      mockDropZonesProps.onAddFolderAndCreateLaunch([folder(1, LAUNCH_LIMIT, [folder(2, 1)])]);
    });

    expect(mockShowErrorNotification).toHaveBeenCalledWith({
      messageId: 'addByFolderLimitExceeded',
      values: { count: LAUNCH_LIMIT + 1, limit: LAUNCH_LIMIT },
    });
    expect(mockDispatch).not.toHaveBeenCalled();
    expect(onAddTestCases).not.toHaveBeenCalled();
    expect(mockOpenModal).not.toHaveBeenCalled();
  });

  test('creating a launch also respects a plan limit set below the launch limit', () => {
    mockLimits['tms.add-by-folder.max-test-cases.plan'] = 2000;
    renderContainer();
    act(() => {
      mockDropZonesProps.onAddFolderAndCreateLaunch([folder(1, 2001)]);
    });

    expect(mockShowErrorNotification).toHaveBeenCalledWith({
      messageId: 'addByFolderLimitExceeded',
      values: { count: 2001, limit: 2000 },
    });
    expect(onAddTestCases).not.toHaveBeenCalled();
  });

  test('large folders within the launch limit ask for confirmation before creating a launch', () => {
    act(() => {
      mockDropZonesProps.onAddFolderAndCreateLaunch([folder(1, 1001)]);
    });

    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: { activeModal: expect.objectContaining({ id: 'confirmationModal' }) as unknown },
      }),
    );
    expect(onAddTestCases).not.toHaveBeenCalled();
  });

  test('falls back to 5000 for both flows when the server publishes no limits', async () => {
    delete mockLimits['tms.add-by-folder.max-test-cases.plan'];
    delete mockLimits['tms.add-by-folder.max-test-cases.launch'];
    renderContainer();
    await act(async () => {
      mockDropZonesProps.onAddFolderToTestPlan([folder(1, 5001)]);
      await Promise.resolve();
    });

    expect(mockShowErrorNotification).toHaveBeenCalledWith({
      messageId: 'addByFolderLimitExceeded',
      values: { count: 5001, limit: 5000 },
    });
    expect(onAddTestCases).not.toHaveBeenCalled();
  });
});
