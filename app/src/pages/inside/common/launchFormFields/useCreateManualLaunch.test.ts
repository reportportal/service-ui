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
import { buildCreateManualLaunchDto, useCreateManualLaunch } from './useCreateManualLaunch';
import { LaunchFormData, LaunchMode } from './types';

const mockDispatch = jest.fn();
const mockState = { project: { info: { projectKey: 'demo' } } };

jest.mock('react-redux', () => ({
  ...jest.requireActual<Record<string, unknown>>('react-redux'),
  useDispatch: () => mockDispatch,
  useSelector: (selector: (state: unknown) => unknown) => selector(mockState),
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

const renderHook = (onSubmitSuccess: jest.Mock) => {
  let handleSubmit: HandleSubmit | null = null;
  const capture = (result: ReturnType<typeof useCreateManualLaunch>) => {
    handleSubmit = result.handleSubmit;
  };
  const Harness = () => {
    capture(
      useCreateManualLaunch(
        testCases,
        LaunchMode.EXISTING,
        null,
        LAUNCH_ID,
        undefined,
        undefined,
        onSubmitSuccess,
        [1, 2, 3],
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

const newLaunchFormValues: LaunchFormData = {
  name: 'it2 launch',
  description: 'Regression run',
  attributes: [
    { key: 'os', value: 'linux' },
    { key: 'browser', value: '' },
    { value: 'no-key' },
  ],
};

describe('buildCreateManualLaunchDto', () => {
  it('sends the Test Plan and no test cases when a launch is created from the list', () => {
    const dto = buildCreateManualLaunchDto({ formValues: newLaunchFormValues, testCaseIds: [], testPlanId: 17 });

    expect(dto).toMatchObject({
      name: 'it2 launch',
      description: 'Regression run',
      mode: 'DEFAULT',
      testCaseIds: [],
      testPlan: { id: 17 },
      attributes: [{ key: 'os', value: 'linux' }],
    });
    expect(dto.uuid).toEqual(expect.any(String));
    expect(Number.isNaN(Date.parse(dto.startTime))).toBe(false);
  });

  it('omits the Test Plan when none is selected', () => {
    const dto = buildCreateManualLaunchDto({ formValues: newLaunchFormValues, testCaseIds: [], testPlanId: undefined });

    expect(dto).not.toHaveProperty('testPlan');
  });

  it('sends an empty name when the name is not a string', () => {
    const dto = buildCreateManualLaunchDto({
      formValues: { ...newLaunchFormValues, name: { id: 1, name: 'existing' } },
      testCaseIds: [1],
    });

    expect(dto.name).toBe('');
  });
});
