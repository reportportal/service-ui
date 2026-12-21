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

import { act, ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import type { TestCaseExecution } from 'controllers/manualLaunch';
import { mockReactIntl } from 'pages/inside/common/testUtils/sectionTestMocks';

import { ExecutionsBulkActions } from './executionsBulkActions';

const mockOpenAddToLaunch = jest.fn();
const mockOpenAddToTestPlan = jest.fn();

jest.mock('react-intl', () => mockReactIntl());
jest.mock('@reportportal/ui-kit', () => ({
  Button: ({
    children,
    disabled,
    onClick,
  }: {
    children: ReactNode;
    disabled?: boolean;
    onClick?: () => void;
  }) => (
    <button type="button" disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
  SystemMessage: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
jest.mock('pages/inside/testCaseLibraryPage/addToLaunchModal', () => ({
  useAddToLaunchModal: () => ({ openModal: mockOpenAddToLaunch }),
}));
jest.mock(
  'pages/inside/testCaseLibraryPage/addTestCasesToTestPlanModal/useAddTestCasesToTestPlanModal',
  () => ({ useAddTestCasesToTestPlanModal: () => ({ openModal: mockOpenAddToTestPlan }) }),
);

const executions = [
  { id: 1, testCaseId: 10, testCaseName: 'Login' },
  { id: 2, testCaseId: 20, testCaseName: 'Logout' },
] as TestCaseExecution[];
const onClearSelection = jest.fn();
const onBeforeOpenModal = jest.fn();

describe('ExecutionsBulkActions', () => {
  let container: HTMLDivElement;
  let root: Root;

  const button = (label: string) =>
    [...container.querySelectorAll('button')].find(({ textContent }) => textContent === label);

  const render = (selectedExecutionIds: number[]) =>
    act(() =>
      root.render(
        <ExecutionsBulkActions
          executions={executions}
          selectedExecutionIds={selectedExecutionIds}
          onClearSelection={onClearSelection}
          onBeforeOpenModal={onBeforeOpenModal}
        />,
      ),
    );

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    jest.clearAllMocks();
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('Add to Launch opens the library modal with the Test Cases of the executions and the info message', () => {
    render([1, 2]);
    act(() => button('Add to Launch')?.click());

    const [data] = mockOpenAddToLaunch.mock.calls[0] as [Record<string, unknown>];
    expect(data).toEqual(
      expect.objectContaining({
        selectedTestCaseIds: [10, 20],
        testCaseName: undefined,
        onClearSelection,
        isUncoveredTestsCheckboxAvailable: false,
      }),
    );
    expect(data.infoMessage).toBeTruthy();
  });

  test('Add to Test Plan opens the library modal with a single Test Case and its name', () => {
    render([2]);
    act(() => button('Add to Test Plan')?.click());

    expect(mockOpenAddToTestPlan).toHaveBeenCalledWith(
      expect.objectContaining({ selectedTestCaseIds: [20], testCaseName: 'Logout' }),
    );
  });

  test.each(['Add to Launch', 'Add to Test Plan'])(
    '%s cancels a pending navigation before the modal opens',
    (label) => {
      render([1]);
      act(() => button(label)?.click());

      const openModal = label === 'Add to Launch' ? mockOpenAddToLaunch : mockOpenAddToTestPlan;
      expect(onBeforeOpenModal).toHaveBeenCalledTimes(1);
      expect(onBeforeOpenModal.mock.invocationCallOrder[0]).toBeLessThan(
        openModal.mock.invocationCallOrder[0],
      );
    },
  );

  test('Add to Test Plan is enabled, so a Test Plan can be created from the modal', () => {
    render([1]);

    expect(button('Add to Test Plan')?.disabled).toBe(false);
  });
});
