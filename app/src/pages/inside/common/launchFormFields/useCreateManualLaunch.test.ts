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
import { mount } from 'enzyme';
import { IntlProvider } from 'react-intl';
import { URLS } from 'common/urls';
import { fetch } from 'common/utils';
import { NOTIFICATION_TYPES } from 'controllers/notification';
import { hideModalAction } from 'controllers/modal';
import { ExtendedTestCase } from 'types/testCase';
import { buildMilestone } from 'pages/inside/common/testUtils/milestoneFixtures';
import { useCreateManualLaunch } from './useCreateManualLaunch';
import { LaunchFormData, LaunchMode } from './types';
import { TestPlanLinkMode } from './testPlanLink';

const mockDispatch = jest.fn();
const PLAN_LIMIT = 50000;
const LAUNCH_LIMIT = 5000;
const mockState = {
  project: { info: { projectKey: 'demo' } },
  testCase: { folders: { data: [] as unknown[] } },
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

const mockResetHasTestPlansCache = jest.fn();

jest.mock('hooks/useHasTestPlans', () => ({
  ...jest.requireActual<Record<string, unknown>>('hooks/useHasTestPlans'),
  resetHasTestPlansCache: () => {
    mockResetHasTestPlansCache();
  },
}));

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: jest.fn(),
}));

const mockedFetch = fetch as unknown as jest.Mock;
const LAUNCH_ID = 5;
const TEST_PLAN_ID = 9;
const testCases = [{ id: 1 }, { id: 2 }, { id: 3 }] as ExtendedTestCase[];
const formValues: LaunchFormData = { name: { id: LAUNCH_ID, name: 'launch' }, attributes: [] };

type HandleSubmit = ReturnType<typeof useCreateManualLaunch>['handleSubmit'];

const renderHook = (
  onSubmitSuccess: jest.Mock,
  {
    mode = LaunchMode.EXISTING,
    folderIds,
    selectedTestCaseIds = [1, 2, 3],
  }: { mode?: LaunchMode; folderIds?: number[]; selectedTestCaseIds?: number[] } = {},
) => {
  let handleSubmit: HandleSubmit | null = null;
  const capture = (result: ReturnType<typeof useCreateManualLaunch>) => {
    handleSubmit = result.handleSubmit;
  };
  const Harness = () => {
    capture(
      useCreateManualLaunch(
        testCases,
        mode,
        null,
        LAUNCH_ID,
        folderIds,
        undefined,
        onSubmitSuccess,
        selectedTestCaseIds,
      ),
    );
    return null;
  };
  mount(createElement(IntlProvider, { locale: 'en' }, createElement(Harness)));
  return (values: LaunchFormData) => handleSubmit?.(values);
};

const mockFetchByUrl = (responses: Record<string, () => Promise<unknown>>) => {
  mockedFetch.mockImplementation((url: string) => responses[url]());
};

const notificationTypes = () =>
  mockDispatch.mock.calls.map(
    ([action]: [{ type: string; payload?: { type?: string } }]) => action.payload?.type,
  );

describe('useCreateManualLaunch: add to existing launch', () => {
  beforeEach(() => {
    mockDispatch.mockClear();
    mockedFetch.mockReset();
  });

  test('a partial add warns and syncs only the added test cases to the test plan', async () => {
    mockFetchByUrl({
      [URLS.batchAddTestCasesToLaunch('demo', LAUNCH_ID)]: () =>
        Promise.resolve({
          totalCount: 3,
          successCount: 2,
          failureCount: 1,
          successTestCaseIds: [1, 3],
          errors: [{ testCaseId: 2, errorMessage: 'Already in the launch' }],
        }),
      [URLS.manualLaunchById('demo', LAUNCH_ID)]: () =>
        Promise.resolve({ id: LAUNCH_ID, testPlan: { id: TEST_PLAN_ID } }),
      [URLS.testPlanTestCasesBatch('demo', TEST_PLAN_ID)]: () => Promise.resolve({}),
    });
    const onSubmitSuccess = jest.fn();
    const handleSubmit = renderHook(onSubmitSuccess);

    await act(async () => {
      await handleSubmit(formValues);
    });

    expect(mockedFetch).toHaveBeenCalledWith(URLS.testPlanTestCasesBatch('demo', TEST_PLAN_ID), {
      method: 'POST',
      data: { testCaseIds: [1, 3] },
    });
    expect(notificationTypes()).toContain(NOTIFICATION_TYPES.WARNING);
    expect(notificationTypes()).not.toContain(NOTIFICATION_TYPES.SUCCESS);
    expect(onSubmitSuccess).toHaveBeenCalled();
  });

  test('a failed test plan sync is a warning, not a failure of the launch update', async () => {
    mockFetchByUrl({
      [URLS.batchAddTestCasesToLaunch('demo', LAUNCH_ID)]: () =>
        Promise.resolve({ totalCount: 3, successCount: 3, failureCount: 0 }),
      [URLS.manualLaunchById('demo', LAUNCH_ID)]: () =>
        Promise.resolve({ id: LAUNCH_ID, testPlan: { id: TEST_PLAN_ID } }),
      [URLS.testPlanTestCasesBatch('demo', TEST_PLAN_ID)]: () =>
        Promise.reject(new Error('Plan is archived')),
    });
    const onSubmitSuccess = jest.fn();
    const handleSubmit = renderHook(onSubmitSuccess);

    await act(async () => {
      await handleSubmit(formValues);
    });

    expect(notificationTypes()).toEqual([NOTIFICATION_TYPES.SUCCESS, NOTIFICATION_TYPES.WARNING]);
    expect(onSubmitSuccess).toHaveBeenCalledWith(LaunchMode.EXISTING);
  });

  test('an add where every test case is rejected warns once and keeps the modal open', async () => {
    mockFetchByUrl({
      [URLS.batchAddTestCasesToLaunch('demo', LAUNCH_ID)]: () =>
        Promise.resolve({
          totalCount: 3,
          successCount: 0,
          failureCount: 3,
          successTestCaseIds: [],
          errors: [
            { testCaseId: 1, errorMessage: 'Already in the launch' },
            { testCaseId: 2, errorMessage: 'Already in the launch' },
            { testCaseId: 3, errorMessage: 'Already in the launch' },
          ],
        }),
      [URLS.manualLaunchById('demo', LAUNCH_ID)]: () =>
        Promise.resolve({ id: LAUNCH_ID, testPlan: { id: TEST_PLAN_ID } }),
      [URLS.testPlanTestCasesBatch('demo', TEST_PLAN_ID)]: () => Promise.resolve({}),
    });
    const onSubmitSuccess = jest.fn();
    const handleSubmit = renderHook(onSubmitSuccess);

    await act(async () => {
      await handleSubmit(formValues);
    });

    expect(notificationTypes()).toEqual([NOTIFICATION_TYPES.WARNING]);
    expect(mockedFetch).not.toHaveBeenCalledWith(
      URLS.testPlanTestCasesBatch('demo', TEST_PLAN_ID),
      expect.anything(),
    );
    expect(mockDispatch).not.toHaveBeenCalledWith(hideModalAction());
    expect(onSubmitSuccess).not.toHaveBeenCalled();
  });
});

describe('useCreateManualLaunch: add folders', () => {
  const FOLDER_ID = 21;
  const SUBFOLDER_ID = 22;
  const setLibraryFolders = (rootCount: number, subfolderCount: number) => {
    mockState.testCase.folders.data = [
      { id: FOLDER_ID, name: 'Root', countOfTestCases: rootCount, parentFolderId: null },
      {
        id: SUBFOLDER_ID,
        name: 'Child',
        countOfTestCases: subfolderCount,
        parentFolderId: FOLDER_ID,
      },
    ];
  };
  const requestedUrls = () => mockedFetch.mock.calls.map(([url]: [string]) => url);

  beforeEach(() => {
    mockDispatch.mockClear();
    mockedFetch.mockReset();
    setLibraryFolders(2, 3);
  });

  test('adds a folder to an existing launch and its test plan by folder id', async () => {
    mockFetchByUrl({
      [URLS.batchAddTestCasesToLaunch('demo', LAUNCH_ID)]: () =>
        Promise.resolve({
          totalCount: 5,
          successCount: 5,
          failureCount: 0,
          successTestCaseIds: [1, 2, 3, 4, 5],
          errors: [],
        }),
      [URLS.manualLaunchById('demo', LAUNCH_ID)]: () =>
        Promise.resolve({ id: LAUNCH_ID, testPlan: { id: TEST_PLAN_ID } }),
      [URLS.testPlanTestCasesBatch('demo', TEST_PLAN_ID)]: () => Promise.resolve({}),
    });
    const onSubmitSuccess = jest.fn();
    const handleSubmit = renderHook(onSubmitSuccess, {
      folderIds: [FOLDER_ID],
      selectedTestCaseIds: undefined,
    });

    await act(async () => {
      await handleSubmit(formValues);
    });

    expect(requestedUrls()).toEqual([
      URLS.batchAddTestCasesToLaunch('demo', LAUNCH_ID),
      URLS.manualLaunchById('demo', LAUNCH_ID),
      URLS.testPlanTestCasesBatch('demo', TEST_PLAN_ID),
    ]);
    expect(mockedFetch).toHaveBeenCalledWith(URLS.batchAddTestCasesToLaunch('demo', LAUNCH_ID), {
      method: 'POST',
      data: { folderIds: [FOLDER_ID] },
    });
    expect(mockedFetch).toHaveBeenCalledWith(URLS.testPlanTestCasesBatch('demo', TEST_PLAN_ID), {
      method: 'POST',
      data: { folderIds: [FOLDER_ID] },
    });
    expect(notificationTypes()).toEqual([NOTIFICATION_TYPES.SUCCESS]);
    expect(onSubmitSuccess).toHaveBeenCalledWith(LaunchMode.EXISTING);
  });

  test('creates a new launch from a folder without downloading its test cases', async () => {
    mockFetchByUrl({
      [URLS.manualLaunch('demo')]: () => Promise.resolve({ id: LAUNCH_ID }),
    });
    const onSubmitSuccess = jest.fn();
    const handleSubmit = renderHook(onSubmitSuccess, {
      mode: LaunchMode.NEW,
      folderIds: [FOLDER_ID],
      selectedTestCaseIds: undefined,
    });

    await act(async () => {
      await handleSubmit({ name: 'New launch', attributes: [] });
    });

    expect(requestedUrls()).toEqual([URLS.manualLaunch('demo')]);
    expect(mockedFetch).toHaveBeenCalledWith(URLS.manualLaunch('demo'), {
      method: 'POST',
      data: expect.objectContaining({
        name: 'New launch',
        testCaseIds: [],
        folderIds: [FOLDER_ID],
      }) as unknown,
    });
    expect(onSubmitSuccess).toHaveBeenCalledWith(LaunchMode.NEW);
  });

  test.each([LaunchMode.EXISTING, LaunchMode.NEW])(
    'an empty folder sends nothing and shows no success (%s launch)',
    async (mode) => {
      setLibraryFolders(0, 0);
      const onSubmitSuccess = jest.fn();
      const handleSubmit = renderHook(onSubmitSuccess, {
        mode,
        folderIds: [FOLDER_ID],
        selectedTestCaseIds: undefined,
      });

      await act(async () => {
        await handleSubmit(
          mode === LaunchMode.NEW ? { name: 'New launch', attributes: [] } : formValues,
        );
      });

      expect(mockedFetch).not.toHaveBeenCalled();
      expect(notificationTypes()).not.toContain(NOTIFICATION_TYPES.SUCCESS);
      expect(onSubmitSuccess).not.toHaveBeenCalled();
    },
  );

  test('a folder missing from the loaded tree is still sent: the server counts it', async () => {
    mockFetchByUrl({
      [URLS.manualLaunch('demo')]: () => Promise.resolve({ id: LAUNCH_ID }),
    });
    mockState.testCase.folders.data = [];
    const onSubmitSuccess = jest.fn();
    const handleSubmit = renderHook(onSubmitSuccess, {
      mode: LaunchMode.NEW,
      folderIds: [FOLDER_ID],
      selectedTestCaseIds: undefined,
    });

    await act(async () => {
      await handleSubmit({ name: 'New launch', attributes: [] });
    });

    expect(mockedFetch).toHaveBeenCalledWith(URLS.manualLaunch('demo'), {
      method: 'POST',
      data: expect.objectContaining({ folderIds: [FOLDER_ID] }) as unknown,
    });
    expect(onSubmitSuccess).toHaveBeenCalledWith(LaunchMode.NEW);
  });

  test('a folder subtree above the launch limit shows the limit message and sends nothing', async () => {
    setLibraryFolders(LAUNCH_LIMIT, 1);
    const onSubmitSuccess = jest.fn();
    const handleSubmit = renderHook(onSubmitSuccess, {
      folderIds: [FOLDER_ID],
      selectedTestCaseIds: undefined,
    });

    await act(async () => {
      await handleSubmit(formValues);
    });

    expect(mockedFetch).not.toHaveBeenCalled();
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          type: NOTIFICATION_TYPES.ERROR,
          messageId: 'addByFolderLimitExceeded',
          values: { count: LAUNCH_LIMIT + 1, limit: LAUNCH_LIMIT },
        }) as unknown,
      }),
    );
    expect(onSubmitSuccess).not.toHaveBeenCalled();
  });

  describe('with a plan limit below the launch limit', () => {
    const LOWER_PLAN_LIMIT = 5000;
    const HIGHER_LAUNCH_LIMIT = 10000;
    const FOLDER_COUNT = 6000;
    const limits = mockState.appInfo.api.extensions.result;

    beforeEach(() => {
      limits['tms.add-by-folder.max-test-cases.plan'] = LOWER_PLAN_LIMIT;
      limits['tms.add-by-folder.max-test-cases.launch'] = HIGHER_LAUNCH_LIMIT;
      setLibraryFolders(FOLDER_COUNT - 1, 1);
    });

    afterEach(() => {
      limits['tms.add-by-folder.max-test-cases.plan'] = PLAN_LIMIT;
      limits['tms.add-by-folder.max-test-cases.launch'] = LAUNCH_LIMIT;
    });

    test('rejects a folder above the plan limit for a launch linked to a test plan before adding anything', async () => {
      mockFetchByUrl({
        [URLS.manualLaunchById('demo', LAUNCH_ID)]: () =>
          Promise.resolve({ id: LAUNCH_ID, testPlan: { id: TEST_PLAN_ID } }),
      });
      const onSubmitSuccess = jest.fn();
      const handleSubmit = renderHook(onSubmitSuccess, {
        folderIds: [FOLDER_ID],
        selectedTestCaseIds: undefined,
      });

      await act(async () => {
        await handleSubmit(formValues);
      });

      expect(requestedUrls()).toEqual([URLS.manualLaunchById('demo', LAUNCH_ID)]);
      expect(mockDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: expect.objectContaining({
            type: NOTIFICATION_TYPES.ERROR,
            messageId: 'addByFolderLimitExceeded',
            values: { count: FOLDER_COUNT, limit: LOWER_PLAN_LIMIT },
          }) as unknown,
        }),
      );
      expect(notificationTypes()).toEqual([NOTIFICATION_TYPES.ERROR]);
      expect(onSubmitSuccess).not.toHaveBeenCalled();
    });

    test('adds a folder within the launch limit to a launch without a test plan', async () => {
      mockFetchByUrl({
        [URLS.manualLaunchById('demo', LAUNCH_ID)]: () => Promise.resolve({ id: LAUNCH_ID }),
        [URLS.batchAddTestCasesToLaunch('demo', LAUNCH_ID)]: () =>
          Promise.resolve({
            totalCount: FOLDER_COUNT,
            successCount: FOLDER_COUNT,
            failureCount: 0,
            errors: [],
          }),
      });
      const onSubmitSuccess = jest.fn();
      const handleSubmit = renderHook(onSubmitSuccess, {
        folderIds: [FOLDER_ID],
        selectedTestCaseIds: undefined,
      });

      await act(async () => {
        await handleSubmit(formValues);
      });

      // The launch loaded for the limit check is reused, not requested again.
      expect(requestedUrls()).toEqual([
        URLS.manualLaunchById('demo', LAUNCH_ID),
        URLS.batchAddTestCasesToLaunch('demo', LAUNCH_ID),
      ]);
      expect(notificationTypes()).toEqual([NOTIFICATION_TYPES.SUCCESS]);
      expect(onSubmitSuccess).toHaveBeenCalledWith(LaunchMode.EXISTING);
    });

    describe('when the folder is missing from the loaded tree', () => {
      const foldersUrl = URLS.testFolderSearches('demo');
      const fetchedTree = () =>
        Promise.resolve({
          items: [
            {
              id: FOLDER_ID,
              name: 'Root',
              count_of_test_cases: FOLDER_COUNT - 1,
              parent_folder_id: null,
            },
            {
              id: SUBFOLDER_ID,
              name: 'Child',
              count_of_test_cases: 1,
              parent_folder_id: FOLDER_ID,
            },
          ],
          total_count: 2,
        });

      beforeEach(() => {
        mockState.testCase.folders.data = [];
      });

      test('counts the folder from the whole tree for a launch linked to a test plan and rejects it above the plan limit before adding anything', async () => {
        mockFetchByUrl({
          [URLS.manualLaunchById('demo', LAUNCH_ID)]: () =>
            Promise.resolve({ id: LAUNCH_ID, testPlan: { id: TEST_PLAN_ID } }),
          [foldersUrl]: fetchedTree,
        });
        const onSubmitSuccess = jest.fn();
        const handleSubmit = renderHook(onSubmitSuccess, {
          folderIds: [FOLDER_ID],
          selectedTestCaseIds: undefined,
        });

        await act(async () => {
          await handleSubmit(formValues);
        });

        expect(requestedUrls()).toEqual([URLS.manualLaunchById('demo', LAUNCH_ID), foldersUrl]);
        expect(mockDispatch).toHaveBeenCalledWith(
          expect.objectContaining({
            payload: expect.objectContaining({
              type: NOTIFICATION_TYPES.ERROR,
              messageId: 'addByFolderLimitExceeded',
              values: { count: FOLDER_COUNT, limit: LOWER_PLAN_LIMIT },
            }) as unknown,
          }),
        );
        expect(notificationTypes()).toEqual([NOTIFICATION_TYPES.ERROR]);
        expect(onSubmitSuccess).not.toHaveBeenCalled();
      });

      test('adds the folder to a launch without a test plan without loading the folders: the server checks the launch limit', async () => {
        mockFetchByUrl({
          [URLS.manualLaunchById('demo', LAUNCH_ID)]: () => Promise.resolve({ id: LAUNCH_ID }),
          [URLS.batchAddTestCasesToLaunch('demo', LAUNCH_ID)]: () =>
            Promise.resolve({
              totalCount: FOLDER_COUNT,
              successCount: FOLDER_COUNT,
              failureCount: 0,
              errors: [],
            }),
        });
        const onSubmitSuccess = jest.fn();
        const handleSubmit = renderHook(onSubmitSuccess, {
          folderIds: [FOLDER_ID],
          selectedTestCaseIds: undefined,
        });

        await act(async () => {
          await handleSubmit(formValues);
        });

        expect(requestedUrls()).toEqual([
          URLS.manualLaunchById('demo', LAUNCH_ID),
          URLS.batchAddTestCasesToLaunch('demo', LAUNCH_ID),
        ]);
        expect(notificationTypes()).toEqual([NOTIFICATION_TYPES.SUCCESS]);
        expect(onSubmitSuccess).toHaveBeenCalledWith(LaunchMode.EXISTING);
      });
    });

    test('rejects a folder above the launch limit without loading the launch', async () => {
      setLibraryFolders(HIGHER_LAUNCH_LIMIT, 1);
      const onSubmitSuccess = jest.fn();
      const handleSubmit = renderHook(onSubmitSuccess, {
        folderIds: [FOLDER_ID],
        selectedTestCaseIds: undefined,
      });

      await act(async () => {
        await handleSubmit(formValues);
      });

      expect(mockedFetch).not.toHaveBeenCalled();
      expect(mockDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: expect.objectContaining({
            messageId: 'addByFolderLimitExceeded',
            values: { count: HIGHER_LAUNCH_LIMIT + 1, limit: HIGHER_LAUNCH_LIMIT },
          }) as unknown,
        }),
      );
    });

    test('a new launch uses the launch limit: the server only links it to the test plan', async () => {
      mockFetchByUrl({
        [URLS.manualLaunch('demo')]: () => Promise.resolve({ id: LAUNCH_ID }),
      });
      const onSubmitSuccess = jest.fn();
      const handleSubmit = renderHook(onSubmitSuccess, {
        mode: LaunchMode.NEW,
        folderIds: [FOLDER_ID],
        selectedTestCaseIds: undefined,
      });

      await act(async () => {
        await handleSubmit({
          name: 'New launch',
          attributes: [],
          linkToTestPlan: true,
          testPlan: { id: TEST_PLAN_ID, name: 'plan' },
        });
      });

      expect(requestedUrls()).toEqual([URLS.manualLaunch('demo')]);
      expect(onSubmitSuccess).toHaveBeenCalledWith(LaunchMode.NEW);
    });
  });

  test('a folder rejected by the server over the limit shows the server message', async () => {
    mockFetchByUrl({
      [URLS.batchAddTestCasesToLaunch('demo', LAUNCH_ID)]: () =>
        Promise.reject(
          Object.assign(
            new Error('Folders contain 6000 test cases, the limit per request is 5000'),
            { errorCode: 40016 },
          ),
        ),
    });
    const onSubmitSuccess = jest.fn();
    const handleSubmit = renderHook(onSubmitSuccess, {
      folderIds: [FOLDER_ID],
      selectedTestCaseIds: undefined,
    });

    await act(async () => {
      await handleSubmit(formValues);
    });

    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          type: NOTIFICATION_TYPES.ERROR,
          message: 'Folders contain 6000 test cases, the limit per request is 5000',
        }) as unknown,
      }),
    );
    expect(onSubmitSuccess).not.toHaveBeenCalled();
  });
});

describe('useCreateManualLaunch: Test plan block of a new launch', () => {
  const MILESTONE = buildMilestone(4, ['Smoke']);
  const keptValues = {
    milestone: MILESTONE,
    testPlan: { id: TEST_PLAN_ID, name: 'Smoke' },
    newTestPlan: {
      name: ' Sprint plan ',
      description: 'Plan of the sprint',
      attributes: [
        { key: 'team', value: 'qa' },
        { value: '', edited: true },
      ],
    },
  };

  const successMessages = () =>
    mockDispatch.mock.calls
      .map(([action]: [{ payload?: { type?: string; message?: string } }]) => action.payload)
      .filter((payload) => payload?.type === NOTIFICATION_TYPES.SUCCESS)
      .map((payload) => payload?.message);

  beforeEach(() => {
    mockDispatch.mockClear();
    mockResetHasTestPlansCache.mockClear();
    mockedFetch.mockReset();
    mockFetchByUrl({ [URLS.manualLaunch('demo')]: () => Promise.resolve({ id: LAUNCH_ID }) });
  });

  test.each([
    {
      case: 'the toggle is off, although values were entered',
      link: { linkToTestPlan: false, testPlanMode: TestPlanLinkMode.NEW },
      testPlan: undefined,
      message: 'Launch "New launch" has been created successfully',
      isNewPlan: false,
    },
    {
      case: 'an existing Test Plan is chosen',
      link: { linkToTestPlan: true, testPlanMode: TestPlanLinkMode.EXISTING },
      testPlan: { id: TEST_PLAN_ID },
      message: 'Launch "New launch" has been created successfully',
      isNewPlan: false,
    },
    {
      case: 'a new Test Plan is created with the launch',
      link: { linkToTestPlan: true, testPlanMode: TestPlanLinkMode.NEW },
      testPlan: {
        name: 'Sprint plan',
        description: 'Plan of the sprint',
        milestoneId: MILESTONE.id,
        attributes: [{ key: 'team', value: 'qa' }],
      },
      message: 'Launch "New launch" and test plan "Sprint plan" have been created.',
      isNewPlan: true,
    },
  ])('sends only the visible fields when $case', async ({ link, testPlan, message, isNewPlan }) => {
    const handleSubmit = renderHook(jest.fn(), { mode: LaunchMode.NEW, selectedTestCaseIds: [1] });

    await act(async () => {
      await handleSubmit({ name: 'New launch', attributes: [], ...keptValues, ...link });
    });

    const [, { data }] = mockedFetch.mock.calls[0] as [string, { data: Record<string, unknown> }];
    expect(data.testCaseIds).toEqual([1]);
    expect(data.testPlan).toEqual(testPlan);
    expect(successMessages()).toEqual([message]);
    // "Add to Test Plan" checks again whether a plan in a Milestone exists
    expect(mockResetHasTestPlansCache).toHaveBeenCalledTimes(isNewPlan ? 1 : 0);
  });
});
