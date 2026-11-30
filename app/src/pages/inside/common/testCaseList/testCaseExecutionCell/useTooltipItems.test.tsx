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
import { createRoot, Root } from 'react-dom/client';

import { PopoverItem } from 'pages/common/popoverControl/popoverControl';
import { TMS_INSTANCE_KEY } from 'pages/inside/common/constants';
import { ExtendedTestCase, TestCaseManualScenario } from 'types/testCase';

import { useTooltipItems } from './useTooltipItems';

const mockOpenAddToLaunchModal = jest.fn();
const mockPermissions = { canManageTestCases: true };

jest.mock('react-intl', () => ({
  useIntl: () => ({
    formatMessage: ({ defaultMessage }: { defaultMessage: string }) => defaultMessage,
  }),
  defineMessages: (messages: unknown) => messages,
}));
jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => mockPermissions,
}));
jest.mock('pages/inside/testCaseLibraryPage/addToLaunchModal', () => ({
  useAddToLaunchModal: () => ({ openModal: mockOpenAddToLaunchModal }),
}));
jest.mock('pages/inside/testPlansPage/testPlanModals', () => ({
  useRemoveTestCasesFromTestPlanModal: () => ({ openModal: jest.fn() }),
  removeTestCasesFromTestPlanMessages: {
    removeFromTestPlanTitle: { id: 'remove', defaultMessage: 'Remove from Test Plan' },
  },
}));
jest.mock('../useTestCaseTooltipItems', () => ({
  useTestCaseTooltipItems: () => [{ label: 'Duplicate' }, { label: 'Delete test case' }],
}));

const ADD_TO_LAUNCH = 'Add to Launch';

const filledTestCase = {
  id: 7,
  name: 'Login works',
  manualScenario: {
    manualScenarioType: TestCaseManualScenario.TEXT,
    instructions: 'Open the login page',
  },
} as unknown as ExtendedTestCase;

const emptyTestCase = { id: 8, name: 'Empty', manualScenario: undefined } as ExtendedTestCase;

describe('useTooltipItems', () => {
  let container: HTMLDivElement;
  let root: Root;
  let items: PopoverItem[] | undefined;

  const Probe = ({
    instanceKey,
    testCase,
    onItems,
  }: {
    instanceKey: TMS_INSTANCE_KEY;
    testCase: ExtendedTestCase;
    onItems: (value?: PopoverItem[]) => void;
  }) => {
    onItems(useTooltipItems({ instanceKey, testCase }));

    return null;
  };

  const render = (instanceKey: TMS_INSTANCE_KEY, testCase: ExtendedTestCase) => {
    act(() => {
      root.render(
        <Probe
          instanceKey={instanceKey}
          testCase={testCase}
          onItems={(value) => {
            items = value;
          }}
        />,
      );
    });
  };

  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    mockPermissions.canManageTestCases = true;
    mockOpenAddToLaunchModal.mockClear();
    items = undefined;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  test('puts "Add to Launch" first in the Test Case Library row menu', () => {
    render(TMS_INSTANCE_KEY.TEST_CASE, filledTestCase);

    expect(items?.map(({ label }) => label)).toEqual([
      ADD_TO_LAUNCH,
      'Duplicate',
      'Delete test case',
    ]);
    expect(items?.[0].disabled).toBe(false);
    expect(items?.[0].tooltip).toBeUndefined();
  });

  test('opens the Add to Launch modal for the row test case', () => {
    render(TMS_INSTANCE_KEY.TEST_CASE, filledTestCase);

    act(() => items?.[0].onClick?.());

    expect(mockOpenAddToLaunchModal).toHaveBeenCalledWith({
      selectedTestCaseIds: [7],
      isUncoveredTestsCheckboxAvailable: false,
    });
  });

  test('disables "Add to Launch" with a tooltip when the scenario is empty', () => {
    render(TMS_INSTANCE_KEY.TEST_CASE, emptyTestCase);

    expect(items?.[0].label).toBe(ADD_TO_LAUNCH);
    expect(items?.[0].disabled).toBe(true);
    expect(items?.[0].tooltip).toBeTruthy();
  });

  test('hides "Add to Launch" without the permission to manage test cases', () => {
    mockPermissions.canManageTestCases = false;
    render(TMS_INSTANCE_KEY.TEST_CASE, filledTestCase);

    expect(items?.map(({ label }) => label)).not.toContain(ADD_TO_LAUNCH);
  });

  test('does not add "Add to Launch" to the Manual Launch row menu', () => {
    render(TMS_INSTANCE_KEY.MANUAL_LAUNCH, filledTestCase);

    expect(items?.map(({ label }) => label)).not.toContain(ADD_TO_LAUNCH);
  });
});
