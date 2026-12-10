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

import { act, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

import { Execution, ExecutionStatus, ExtendedTestCase } from 'types/testCase';

import { mockReactIntl, mockReactTracking } from 'pages/inside/common/testUtils/sectionTestMocks';

import { TestPlanSidePanel } from './testPlanSidePanel';
import { QUICK_RUN_STATE, QuickRunState } from './quickRunUtils';

const mockPermissions = {
  canManageTestCases: true,
  canCreateManualLaunch: true,
  canManageExecutions: true,
};
const mockQuickRun = { state: QUICK_RUN_STATE.QUICK_RUN as QuickRunState, isRunning: false };
const mockExecutionStatusCard = jest.fn<null, [{ executions: Execution[] }]>(() => null);

const execution = (id: number, status: ExecutionStatus): Execution => ({
  id,
  status,
  startedAt: id,
  duration: 0,
  launch: { id, name: `Launch ${id}`, number: 1, quickLaunch: id === 2 },
});

const mockExecutions = [
  execution(1, ExecutionStatus.PASSED),
  execution(2, ExecutionStatus.IN_PROGRESS),
  execution(3, ExecutionStatus.TO_RUN),
  execution(4, ExecutionStatus.SKIPPED),
];

jest.mock('components/collapsibleSection', () => ({
  CollapsibleSection: ({ children }: { children?: ReactNode }) => children ?? null,
}));

jest.mock('./executionStatusCard', () => ({
  ExecutionStatusCard: (props: { executions: Execution[] }) => mockExecutionStatusCard(props),
}));

jest.mock('react-dom', () => ({
  ...jest.requireActual<object>('react-dom'),
  createPortal: (node: ReactNode) => node,
}));

jest.mock('@reportportal/ui-kit', () => ({
  ...jest.requireActual<object>('@reportportal/ui-kit'),
  SidePanel: ({
    contentComponent,
    footerComponent,
  }: {
    contentComponent: ReactNode;
    footerComponent: ReactNode;
  }) => (
    <>
      {contentComponent}
      {footerComponent}
    </>
  ),
}));

jest.mock('react-redux', () => ({
  ...jest.requireActual<object>('react-redux'),
  useDispatch: () => jest.fn(),
  useSelector: () => ({
    organizationSlug: 'org',
    projectSlug: 'project',
    payload: { testPlanId: '3' },
  }),
}));

jest.mock('react-intl', () => mockReactIntl());

jest.mock('react-tracking', () => mockReactTracking());

jest.mock('hooks/useUserPermissions', () => ({ useUserPermissions: () => mockPermissions }));

jest.mock('./useQuickRun', () => ({
  useQuickRun: () => ({ ...mockQuickRun, runQuickRun: jest.fn() }),
}));

jest.mock('../testPlanModals', () => ({
  useRemoveTestCasesFromTestPlanModal: () => ({ openModal: jest.fn() }),
}));

jest.mock(
  '../testPlanDetailsPage/testPlanFolders/allTestCasesPage/addTestCasesToLaunchModal',
  () => ({
    useAddTestCasesToLaunchModal: () => ({ openModal: jest.fn() }),
  }),
);

jest.mock('./useTestCaseDetails', () => ({
  useTestCaseDetails: () => ({
    isLoading: false,
    isManualCovered: false,
    testCaseDetails: {
      id: 2,
      displayId: 'TC-2',
      name: 'Test case',
      attributes: [],
      executions: mockExecutions,
      manualScenario: { manualScenarioType: 'STEPS', steps: [{ id: 1 }], requirements: [] },
    },
  }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const renderPanel = () => {
  const container = document.createElement('div');
  const root = createRoot(container);
  act(() => {
    root.render(
      <TestPlanSidePanel
        testPlan={{ id: 2, name: 'Test case' } as ExtendedTestCase}
        isVisible
        onClose={jest.fn()}
      />,
    );
  });
  const button = container.querySelector('[data-automation-id="test-plan-quick-run"]');
  const label = button?.textContent ?? null;
  act(() => root.unmount());
  return label;
};

describe('TestPlanSidePanel Quick Run', () => {
  beforeEach(() => {
    mockPermissions.canCreateManualLaunch = true;
    mockPermissions.canManageExecutions = true;
    mockQuickRun.state = QUICK_RUN_STATE.QUICK_RUN;
  });

  test.each([
    [QUICK_RUN_STATE.QUICK_RUN, 'Quick Run'],
    [QUICK_RUN_STATE.CONTINUE_TESTING, 'Continue Testing'],
    [QUICK_RUN_STATE.OPEN_IN_QUICK_LAUNCH, 'Open in Quick Launch'],
  ])('the primary button for %s reads "%s"', (state, label) => {
    mockQuickRun.state = state;

    expect(renderPanel()).toBe(label);
  });

  test.each(['canCreateManualLaunch', 'canManageExecutions'] as const)(
    'is not shown without %s (Viewers)',
    (permission) => {
      mockPermissions[permission] = false;

      expect(renderPanel()).toBeNull();
    },
  );

  test('Executions in launches lists only executions with a result', () => {
    renderPanel();

    const { executions } = mockExecutionStatusCard.mock.calls.at(-1)[0];
    expect(executions.map(({ id }) => id)).toEqual([1, 4]);
  });
});
