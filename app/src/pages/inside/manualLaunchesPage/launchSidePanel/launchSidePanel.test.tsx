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

import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { LaunchSidePanel } from './launchSidePanel';

interface MockSidePanelProps {
  descriptionComponent?: ReactNode;
  footerComponent?: ReactNode;
}

const mockCreateElement = createElement;
const mockLaunch: { testPlan?: { id: number; name: string } } = {};

jest.mock('@reportportal/ui-kit', () => ({
  ...jest.requireActual<object>('@reportportal/ui-kit'),
  SidePanel: ({ descriptionComponent, footerComponent }: MockSidePanelProps) =>
    mockCreateElement(
      'div',
      null,
      mockCreateElement('div', { id: 'description' }, descriptionComponent),
      mockCreateElement('div', { id: 'footer' }, footerComponent),
    ),
}));

jest.mock('react-intl', () => ({
  ...jest.requireActual<object>('react-intl'),
  useIntl: () => ({
    formatMessage: ({ defaultMessage }: { defaultMessage: string }) => defaultMessage,
  }),
}));

jest.mock('react-redux', () => ({ useDispatch: () => jest.fn() }));
jest.mock('react-tracking', () => ({ useTracking: () => ({ trackEvent: jest.fn() }) }));
jest.mock('common/hooks', () => ({ useOnClickOutside: jest.fn() }));
jest.mock('hooks/useTypedSelector', () => ({
  useProjectDetails: () => ({ organizationSlug: 'org', projectSlug: 'project' }),
}));
jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => ({ canEditLaunch: true }),
}));
jest.mock('components/collapsibleSection', () => ({ CollapsibleSection: () => null }));
jest.mock('components/fields/expandedTextSection', () => ({ ExpandedTextSection: () => null }));
jest.mock('../testStatisticsChart', () => ({ TestStatisticsChart: () => null }));
jest.mock('../launchAttribute', () => ({ LaunchAttribute: () => null }));
jest.mock('../editManualLaunchModal', () => ({
  useEditManualLaunchModal: () => ({ openModal: jest.fn() }),
}));
const mockLaunchDetails = {
  id: 1,
  displayId: 'ML1',
  name: 'Launch',
  attributes: [],
  executionStatistic: { total: 1, passed: 0, failed: 0, skipped: 0, toRun: 1, inProgress: 0 },
  quickLaunch: false,
};

jest.mock('./useLaunchDetails', () => ({
  useLaunchDetails: () => ({
    isLoading: false,
    refetchLaunchDetails: jest.fn(),
    launchDetails: { ...mockLaunchDetails, testPlan: mockLaunch.testPlan },
  }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

describe('LaunchSidePanel', () => {
  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  const renderEditButton = (quickLaunch: boolean) => {
    mockLaunchDetails.quickLaunch = quickLaunch;
    act(() => {
      root.render(
        createElement(LaunchSidePanel, { launchId: 1, isVisible: true, onClose: jest.fn() }),
      );
    });

    return container.querySelector('[data-automation-id="launch-edit-launch"]');
  };

  test('labels the edit button "Edit Launch" in Title Case', () => {
    expect(renderEditButton(false)?.textContent).toBe('Edit Launch');
  });

  test('has no Edit Launch button for the Quick launch of a test plan', () => {
    expect(renderEditButton(true)).toBeNull();
  });

  test.each([
    {
      case: 'the name of the linked Test Plan',
      testPlan: { id: 3, name: 'Smoke' },
      expected: 'Smoke',
    },
    { case: 'a dash for a launch without a Test Plan', testPlan: undefined, expected: '—' },
  ])('shows $case', ({ testPlan, expected }) => {
    mockLaunch.testPlan = testPlan;
    act(() => {
      root.render(
        createElement(LaunchSidePanel, { launchId: 1, isVisible: true, onClose: jest.fn() }),
      );
    });

    const testPlanRow = [
      ...container.querySelectorAll('#description [class*="meta-item-row"]'),
    ].find((row) => row.textContent?.startsWith('Test Plan:'));

    expect(testPlanRow?.textContent).toBe(`Test Plan:${expected}`);
  });
});
