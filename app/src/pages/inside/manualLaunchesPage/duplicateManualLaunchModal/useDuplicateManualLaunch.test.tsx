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

import { act } from 'react';
import { createRoot } from 'react-dom/client';

import { mockReactIntl } from 'pages/inside/common/testUtils/sectionTestMocks';
import { mockCommonUtilsFetch } from 'pages/inside/common/testUtils/modalTestMocks';
import { hideModalAction } from 'controllers/modal';
import { TestPlanLinkMode } from 'pages/inside/common/launchFormFields/testPlanLink';

import { DuplicateLaunchFormData, useDuplicateManualLaunch } from './useDuplicateManualLaunch';

const mockFetch = jest.fn<Promise<unknown>, [string, { data?: unknown }?]>();
const mockDispatch = jest.fn();
const mockOnSuccess = jest.fn();

jest.mock('react-intl', () => mockReactIntl());
jest.mock('react-redux', () => ({
  ...jest.requireActual<object>('react-redux'),
  useDispatch: () => mockDispatch,
  useSelector: () => 'project',
}));
jest.mock('common/utils', () => mockCommonUtilsFetch(() => mockFetch));
jest.mock('hooks/useHasTestPlans', () => ({ resetHasTestPlansCache: jest.fn() }));

const baseValues = {
  name: ' Smoke (Copy 1) ',
  description: 'Nightly',
  attributes: [
    { key: 'team', value: 'qa' },
    { key: '', value: '' },
  ],
  linkToTestPlan: true,
  testPlanMode: TestPlanLinkMode.EXISTING,
  testPlan: { id: 700, name: 'Smoke' },
} as unknown as DuplicateLaunchFormData;

type SubmitForm = (formValues: DuplicateLaunchFormData) => Promise<void>;

const submit = async (values: DuplicateLaunchFormData) => {
  const hook: { submit?: SubmitForm } = {};
  const capture = (handleSubmit: SubmitForm) => {
    hook.submit = handleSubmit;
  };
  const Probe = () => {
    capture(useDuplicateManualLaunch({ launchId: 5, onSuccess: mockOnSuccess }).handleSubmit);
    return null;
  };
  const root = createRoot(document.createElement('div'));

  act(() => root.render(<Probe />));
  await act(() => hook.submit?.(values) ?? Promise.resolve());
  act(() => root.unmount());
};

describe('useDuplicateManualLaunch', () => {
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    jest.clearAllMocks();
  });

  test.each([
    { case: 'all test cases', testCaseFilter: undefined, expected: undefined },
    {
      case: 'nothing checked',
      testCaseFilter: { mode: 'byResultsAndPriority', statuses: [], priorities: [] },
      expected: { statuses: [], priorities: [] },
    },
    {
      case: 'failed, blocker',
      testCaseFilter: {
        mode: 'byResultsAndPriority',
        statuses: ['FAILED'],
        priorities: ['blocker'],
      },
      expected: { statuses: ['FAILED'], priorities: ['BLOCKER'] },
    },
  ])(
    'sends one request with the launch, its test plan and $case',
    async ({ testCaseFilter, expected }) => {
      mockFetch.mockResolvedValue({ id: 6 });

      await submit({ ...baseValues, testCaseFilter } as DuplicateLaunchFormData);

      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(mockFetch.mock.calls[0][0]).toContain('/launch/manual/5/duplicate');
      expect(mockFetch.mock.calls[0][1]?.data).toEqual({
        name: 'Smoke (Copy 1)',
        description: 'Nightly',
        attributes: [{ key: 'team', value: 'qa' }],
        testPlan: { id: 700 },
        ...(expected ? { testCaseFilter: expected } : {}),
      });
      expect(mockDispatch).toHaveBeenCalledWith(hideModalAction());
      expect(mockOnSuccess).toHaveBeenCalled();
    },
  );

  test('sends one request while the first one is pending', async () => {
    let resolveRequest: (value: unknown) => void = () => {};
    mockFetch.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }),
    );
    const hook: { submit?: SubmitForm } = {};
    const capture = (handleSubmit: SubmitForm) => {
      hook.submit = handleSubmit;
    };
    const Probe = () => {
      capture(useDuplicateManualLaunch({ launchId: 5, onSuccess: mockOnSuccess }).handleSubmit);
      return null;
    };
    const root = createRoot(document.createElement('div'));

    act(() => root.render(<Probe />));
    let first: Promise<void> | undefined;

    act(() => {
      first = hook.submit?.(baseValues);
    });
    await act(() => hook.submit?.(baseValues) ?? Promise.resolve());

    expect(mockFetch).toHaveBeenCalledTimes(1);

    resolveRequest({ id: 6 });
    await act(() => first ?? Promise.resolve());
    act(() => root.unmount());

    expect(mockOnSuccess).toHaveBeenCalledTimes(1);
  });

  test('keeps the modal open when the request fails', async () => {
    mockFetch.mockRejectedValue({ message: 'Quick launch 5 cannot be duplicated' });

    await submit(baseValues);

    expect(mockDispatch).not.toHaveBeenCalledWith(hideModalAction());
    expect(mockOnSuccess).not.toHaveBeenCalled();
    expect(JSON.stringify(mockDispatch.mock.calls)).toContain(
      'Quick launch 5 cannot be duplicated',
    );
  });
});
