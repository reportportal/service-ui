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
import { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { ExtendedTestCase } from 'types/testCase';

import { TestPlanSidePanel } from './testPlanSidePanel';

interface MockSectionProps {
  title: string;
  children?: ReactNode;
}

const mockSection = jest.fn<null, [MockSectionProps]>(() => null);

jest.mock('components/collapsibleSection', () => ({
  CollapsibleSection: (props: MockSectionProps) => mockSection(props),
}));

jest.mock('react-dom', () => ({
  ...jest.requireActual<object>('react-dom'),
  createPortal: (node: ReactNode) => node,
}));

jest.mock('@reportportal/ui-kit', () => ({
  ...jest.requireActual<object>('@reportportal/ui-kit'),
  SidePanel: ({ contentComponent }: { contentComponent: ReactNode }) => contentComponent,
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

jest.mock('react-intl', () => ({
  ...jest.requireActual<object>('react-intl'),
  useIntl: () => ({
    formatMessage: ({ defaultMessage }: { defaultMessage: string }) => defaultMessage,
  }),
}));

jest.mock('react-tracking', () => ({
  useTracking: () => ({ trackEvent: jest.fn() }),
}));

jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => ({ canManageTestCases: false, canCreateManualLaunch: false }),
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
      executions: [],
      manualScenario: { manualScenarioType: 'STEPS', steps: [], requirements: [] },
    },
  }),
}));

describe('TestPlanSidePanel', () => {
  it('shows Tags, Description, Requirements and Scenario in this order after the executions', () => {
    renderToStaticMarkup(
      <TestPlanSidePanel
        testPlan={{ id: 2, name: 'Test case' } as ExtendedTestCase}
        isVisible
        onClose={jest.fn()}
      />,
    );

    expect(mockSection.mock.calls.map(([{ title }]) => title)).toEqual([
      'Latest executions in Launches within the Test Plan',
      'Tags',
      'Description',
      'Requirements',
      'Manual scenario',
    ]);
  });
});
