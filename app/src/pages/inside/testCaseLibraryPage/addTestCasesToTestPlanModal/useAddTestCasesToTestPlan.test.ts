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

import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { URLS } from 'common/urls';
import { hideModalAction } from 'controllers/modal';
import type { TestPlanDto } from 'controllers/testPlan/types';
import type { BatchSelection } from 'pages/inside/common/bulkSelection';
import { buildMilestone } from 'pages/inside/common/testUtils/milestoneFixtures';

import { useAddTestCasesToTestPlan } from './useAddTestCasesToTestPlan';
import { useCreateTestPlanWithTestCases } from './useCreateTestPlanWithTestCases';
import { AddTestCasesToTestPlanModalData } from './types';

const mockDispatch = jest.fn();
const mockFetch = jest.fn();
const mockShowSuccessNotification = jest.fn();
const mockShowErrorNotification = jest.fn();
const PLAN_LIMIT = 50000;
const LAUNCH_LIMIT = 5000;
const mockState = {
  project: { info: { projectKey: 'demo' } },
  testCase: { folders: { data: [] as unknown[] } },
  form: {},
  appInfo: {
    api: {
      extensions: {
        result: {
          'tms.add-by-folder.max-test-cases.plan': PLAN_LIMIT,
          'tms.add-by-folder.max-test-cases.launch': LAUNCH_LIMIT,
        },
      },
    },
  },
};

jest.mock('react-redux', () => ({
  ...jest.requireActual<Record<string, unknown>>('react-redux'),
  useDispatch: () => mockDispatch,
  useSelector: (selector: (state: unknown) => unknown) => selector(mockState),
}));

jest.mock('react-tracking', () => ({
  useTracking: () => ({ trackEvent: jest.fn() }),
}));

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: (...args: unknown[]) => mockFetch(...args) as unknown,
}));

jest.mock('common/hooks', () => ({
  useDebouncedSpinner: () => ({ isLoading: false, showSpinner: jest.fn(), hideSpinner: jest.fn() }),
  useNotification: () => ({
    showSuccessNotification: mockShowSuccessNotification,
    showErrorNotification: mockShowErrorNotification,
  }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type HookResult = ReturnType<typeof useAddTestCasesToTestPlan>;

const TEST_PLAN_ID = 11;
const FOLDER_ID = 4;
const testPlan = { id: TEST_PLAN_ID, name: 'Plan' } as TestPlanDto;
const SELECTION: BatchSelection = {
  selectAll: true,
  filter: { 'filter.eq.testFolderId': ['12'] },
  excludedIds: [9],
};

const Probe = <R>({ useHook, onRender }: { useHook: () => R; onRender: (result: R) => void }) => {
  onRender(useHook());
  return null;
};

const renderHook = <R>(root: Root, useHook: () => R) => {
  let result = {} as R;

  act(() => {
    root.render(
      createElement(Probe<R>, {
        useHook,
        onRender: (value) => {
          result = value;
        },
      }),
    );
  });

  return () => result;
};

describe('useAddTestCasesToTestPlan', () => {
  let root: Root;
  let getHook: () => HookResult;

  const render = (data: AddTestCasesToTestPlanModalData) => {
    getHook = renderHook(root, () => useAddTestCasesToTestPlan({ ...data, change: jest.fn() }));
  };

  const submit = async () => {
    await act(async () => {
      await getHook().addTestCasesToTestPlan({ selectedTestPlan: testPlan });
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    root = createRoot(document.createElement('div'));
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('adds a folder by its id without downloading its test cases', async () => {
    mockFetch.mockResolvedValueOnce({
      totalCount: 3,
      successCount: 3,
      failureCount: 0,
      successTestCaseIds: [1, 2, 3],
    });
    render({ folderId: FOLDER_ID, itemCount: 3 });

    await submit();

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(URLS.testPlanTestCasesBatch('demo', TEST_PLAN_ID), {
      method: 'post',
      data: { folderIds: [FOLDER_ID] },
    });
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          type: 'success',
          messageId: 'testCasesAddedTo',
          values: { name: 'Plan', addedCount: 3, skippedCount: 0 },
        }) as unknown,
      }),
    );
    expect(mockShowErrorNotification).not.toHaveBeenCalled();
  });

  test('does nothing for a folder without test cases', async () => {
    render({ folderId: FOLDER_ID, itemCount: 0 });

    await submit();

    expect(mockFetch).not.toHaveBeenCalled();
    expect(mockShowSuccessNotification).not.toHaveBeenCalled();
    expect(mockShowErrorNotification).not.toHaveBeenCalled();
  });

  test('a folder whose test cases are already in the plan informs, not a partial failure', async () => {
    mockFetch.mockResolvedValueOnce({
      totalCount: 2,
      successCount: 0,
      skippedCount: 2,
      failureCount: 0,
      successTestCaseIds: [],
      skippedTestCaseIds: [1, 2],
      errors: [],
    });
    render({ folderId: FOLDER_ID, itemCount: 2 });

    await submit();

    expect(mockDispatch).not.toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({ messageId: 'batchPartialFailure' }) as unknown,
      }),
    );
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          type: 'info',
          messageId: 'testCasesAlreadyExistIn',
        }) as unknown,
      }),
    );
  });

  test('a folder above the plan limit shows the limit message and sends nothing', async () => {
    render({ folderId: FOLDER_ID, itemCount: PLAN_LIMIT + 1 });

    await submit();

    expect(mockFetch).not.toHaveBeenCalled();
    expect(mockShowErrorNotification).toHaveBeenCalledWith({
      messageId: 'addByFolderLimitExceeded',
      values: { count: PLAN_LIMIT + 1, limit: PLAN_LIMIT },
    });
  });

  test('during a search the plan limit counts the whole subtree, not the matching test cases', async () => {
    mockState.testCase.folders.data = [
      { id: FOLDER_ID, name: 'Root', countOfTestCases: PLAN_LIMIT, parentFolderId: null },
      { id: FOLDER_ID + 1, name: 'Child', countOfTestCases: 1, parentFolderId: FOLDER_ID },
    ];
    render({ folderId: FOLDER_ID, itemCount: 1 });

    await submit();
    mockState.testCase.folders.data = [];

    expect(mockFetch).not.toHaveBeenCalled();
    expect(mockShowErrorNotification).toHaveBeenCalledWith({
      messageId: 'addByFolderLimitExceeded',
      values: { count: PLAN_LIMIT + 1, limit: PLAN_LIMIT },
    });
  });

  test('a folder above the launch limit but within the plan limit is added to the plan', async () => {
    mockFetch.mockResolvedValueOnce({ totalCount: 1, successCount: 1, failureCount: 0 });
    render({ folderId: FOLDER_ID, itemCount: LAUNCH_LIMIT + 1 });

    await submit();

    expect(mockFetch).toHaveBeenCalledWith(URLS.testPlanTestCasesBatch('demo', TEST_PLAN_ID), {
      method: 'post',
      data: { folderIds: [FOLDER_ID] },
    });
    expect(mockShowErrorNotification).not.toHaveBeenCalled();
  });

  test('a folder rejected by the server shows the server message', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mockFetch.mockRejectedValueOnce({
      errorCode: 40016,
      message: 'Folders contain 6000 test cases, the limit per request is 5000',
    });
    render({ folderId: FOLDER_ID, itemCount: 10 });

    await submit();

    expect(mockShowErrorNotification).toHaveBeenCalledWith({
      message: 'Folders contain 6000 test cases, the limit per request is 5000',
      messageId: undefined,
    });
  });

  test('selected test cases are still sent as ids', async () => {
    mockFetch.mockResolvedValueOnce({ totalCount: 2, successCount: 2, failureCount: 0 });
    render({ selectedTestCaseIds: [7, 8] });

    await submit();

    expect(mockFetch).toHaveBeenCalledWith(URLS.testPlanTestCasesBatch('demo', TEST_PLAN_ID), {
      method: 'post',
      data: { testCaseIds: [7, 8] },
    });
  });
});

describe('useCreateTestPlanWithTestCases', () => {
  const milestone = buildMilestone(3, ['Smoke']);
  const newTestPlan = { name: 'Sprint <5>', description: 'Notes', attributes: [], milestone };
  let root: Root;

  const submit = async (data: AddTestCasesToTestPlanModalData) => {
    const getHook = renderHook(root, () => useCreateTestPlanWithTestCases(data));

    await act(async () => {
      await getHook().createTestPlanWithTestCases({ newTestPlan });
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    root = createRoot(document.createElement('div'));
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test.each([
    {
      source: 'selected test cases',
      data: { selectedTestCaseIds: [7, 8] },
      testCases: { testCaseIds: [7, 8] },
    },
    {
      source: 'a folder',
      data: { folderId: FOLDER_ID, itemCount: 2 },
      testCases: { folderIds: [FOLDER_ID] },
    },
    {
      source: 'a folder of unknown size',
      data: { folderId: FOLDER_ID },
      testCases: { folderIds: [FOLDER_ID] },
    },
    {
      source: 'a "Select all" selection',
      data: { selectedTestCaseIds: [7, 8], selection: SELECTION, selectedCount: 2 },
      testCases: { selection: SELECTION },
    },
  ])(
    'creates the plan with $source in one request and names it in the alert',
    async ({ data, testCases }) => {
      mockFetch.mockResolvedValueOnce({
        id: 90,
        name: newTestPlan.name,
        addTestCasesStatistic: { successCount: 2 },
      });

      await submit(data);

      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(mockFetch).toHaveBeenCalledWith(URLS.testPlan('demo'), {
        method: 'post',
        data: {
          name: newTestPlan.name,
          description: newTestPlan.description,
          attributes: [],
          milestoneId: milestone.id,
          ...testCases,
        },
      });
      expect(mockDispatch).toHaveBeenCalledWith(hideModalAction());
      expect(mockShowSuccessNotification).toHaveBeenCalledWith({
        messageId: 'testPlanWithTestCasesCreatedSuccess',
        values: { name: 'Sprint &lt;5&gt;', count: 2 },
      });
    },
  );

  test('counts the whole "Select all" selection when the server does not return a count', async () => {
    mockFetch.mockResolvedValueOnce({ id: 90, name: newTestPlan.name });

    await submit({ selectedTestCaseIds: [7, 8], selection: SELECTION, selectedCount: 120 });

    expect(mockFetch).toHaveBeenCalledWith(URLS.testPlan('demo'), {
      method: 'post',
      data: expect.objectContaining({ selection: SELECTION }) as unknown,
    });
    const [, { data }] = mockFetch.mock.calls[0] as [string, { data: Record<string, unknown> }];
    expect(data).not.toHaveProperty('testCaseIds');
    expect(mockShowSuccessNotification).toHaveBeenCalledWith({
      messageId: 'testPlanWithTestCasesCreatedSuccess',
      values: { name: 'Sprint &lt;5&gt;', count: 120 },
    });
  });

  test('sends nothing for an empty "Select all" selection', async () => {
    await submit({ selectedTestCaseIds: [], selection: SELECTION, selectedCount: 0 });

    expect(mockFetch).not.toHaveBeenCalled();
    expect(mockShowSuccessNotification).not.toHaveBeenCalled();
  });

  test('keeps the modal open with the server error when nothing could be created', async () => {
    mockFetch.mockRejectedValueOnce({ errorCode: 4041, message: 'Test cases [8] not found' });

    await submit({ selectedTestCaseIds: [7, 8] });

    expect(mockDispatch).not.toHaveBeenCalledWith(hideModalAction());
    expect(mockShowSuccessNotification).not.toHaveBeenCalled();
    expect(mockShowErrorNotification).toHaveBeenCalledWith({
      message: 'Test cases [8] not found',
      messageId: undefined,
    });
  });

  test.each([
    { case: 'above the plan limit', itemCount: PLAN_LIMIT + 1, notified: true },
    { case: 'without test cases', itemCount: 0, notified: false },
  ])('sends nothing for a folder $case', async ({ itemCount, notified }) => {
    await submit({ folderId: FOLDER_ID, itemCount });

    expect(mockFetch).not.toHaveBeenCalled();
    expect(mockShowErrorNotification).toHaveBeenCalledTimes(notified ? 1 : 0);
  });
});
