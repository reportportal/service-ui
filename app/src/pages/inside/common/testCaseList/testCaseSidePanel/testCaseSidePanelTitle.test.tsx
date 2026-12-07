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

import { TestCaseSidePanel } from './testCaseSidePanel';

jest.mock('components/folderBreadcrumbs', () => ({
  FolderBreadcrumbs: () => null,
}));

jest.mock('pages/common/popoverControl', () => ({
  PopoverControl: () => null,
}));

jest.mock('pages/inside/testCaseLibraryPage/addToLaunchButton', () => ({
  AddToLaunchButton: () => null,
}));

jest.mock('@reportportal/ui-kit', () => ({
  ...jest.requireActual<object>('@reportportal/ui-kit'),
  Tooltip: ({ children }: { children: ReactNode }) => children,
}));

jest.mock('react-redux', () => ({
  ...jest.requireActual<object>('react-redux'),
  useDispatch: () => jest.fn(),
  useSelector: () => ({ organizationSlug: 'org', projectSlug: 'project' }),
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

const mockPermissions = { canManageTestCases: true };

jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => mockPermissions,
}));

const LONG_NAME = 'A very long test case name that wraps over several lines of the side panel';

const renderTitle = () => {
  const container = document.createElement('div');
  container.innerHTML = renderToStaticMarkup(
    <TestCaseSidePanel
      testCase={
        {
          id: 1,
          displayId: 'TC-1',
          name: LONG_NAME,
          priority: 'HIGH',
          createdAt: 0,
          attributes: [],
          testFolder: { id: 2 },
          manualScenario: { manualScenarioType: 'STEPS', steps: [], requirements: [] },
        } as unknown as ExtendedTestCase
      }
      isVisible
      onClose={jest.fn()}
    />,
  );

  return container.querySelector('.test-name');
};

describe('TestCaseSidePanel title', () => {
  afterEach(() => {
    mockPermissions.canManageTestCases = true;
  });

  it('glues the edit pencil to the last character of the name, so it follows the last word', () => {
    const title = renderTitle();
    const pencil = title.querySelector('[data-automation-id="edit-test-case-name-and-priority"]');
    const nameEnd = pencil.parentElement;

    expect(nameEnd.classList.contains('name-end')).toBe(true);
    expect(nameEnd.parentElement).toBe(title);
    expect(title.lastElementChild).toBe(nameEnd);
    expect(nameEnd.textContent).toBe(LONG_NAME.slice(-1));
    expect(title.textContent).toBe(LONG_NAME);
    expect(title.querySelector('span').getAttribute('title')).toBe(LONG_NAME);
  });

  it('shows only the name to a user who cannot edit test cases', () => {
    mockPermissions.canManageTestCases = false;

    const title = renderTitle();

    expect(title.querySelector('button')).toBeNull();
    expect(title.textContent).toBe(LONG_NAME);
  });
});
