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

import { ExecutionSidePanel } from './executionSidePanel';

interface MockSectionProps {
  title: string;
  children?: ReactNode;
}

const mockSection = jest.fn<null, [MockSectionProps]>(() => null);

jest.mock('components/collapsibleSection', () => ({
  CollapsibleSection: (props: MockSectionProps) => mockSection(props),
}));

jest.mock('@reportportal/ui-kit', () => ({
  ...jest.requireActual<object>('@reportportal/ui-kit'),
  SidePanel: ({ contentComponent }: { contentComponent: ReactNode }) => contentComponent,
}));

jest.mock('react-redux', () => ({
  ...jest.requireActual<object>('react-redux'),
  useDispatch: () => jest.fn(),
  useSelector: () => [],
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

jest.mock('hooks/useTypedSelector', () => ({
  useManualLaunchId: () => 1,
  useProjectDetails: () => ({ organizationSlug: 'org', projectSlug: 'project' }),
}));

jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => ({ canManageExecutions: false }),
}));

jest.mock('./useExecutionDetails', () => ({
  useExecutionDetails: () => ({
    isLoading: false,
    executionDetails: {
      id: 1,
      testCaseId: 2,
      testCaseName: 'Execution',
      executionStatus: 'TO_RUN',
      executionComment: {},
      attributes: [],
      requirements: [],
      manualScenario: { manualScenarioType: 'STEPS', steps: [] },
    },
  }),
}));

describe('ExecutionSidePanel', () => {
  it('shows Tags, Description, Requirements and Scenario in this order', () => {
    renderToStaticMarkup(<ExecutionSidePanel executionId={1} onClose={jest.fn()} />);

    expect(mockSection.mock.calls.map(([{ title }]) => title)).toEqual([
      'Tags',
      'Description',
      'Requirements',
      'Scenario',
    ]);
  });
});
