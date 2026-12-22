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

import { ExtendedTestCase, ManualScenario, TestCaseManualScenario } from 'types/testCase';

import {
  mockReactIntl,
  mockReactTracking,
  mockUserPermissions,
} from 'pages/inside/common/testUtils/sectionTestMocks';

import { COLLAPSIBLE_SECTIONS_CONFIG, TestCaseSidePanel } from './testCaseSidePanel';

interface MockSectionProps {
  title: string;
  children?: ReactNode;
  isInitiallyExpanded?: boolean;
}

const mockSection = jest.fn<null, [MockSectionProps]>(() => null);

jest.mock('components/collapsibleSection', () => ({
  CollapsibleSection: (props: MockSectionProps) => mockSection(props),
}));

jest.mock('components/folderBreadcrumbs', () => ({
  FolderBreadcrumbs: () => null,
}));

jest.mock('pages/common/popoverControl', () => ({
  PopoverControl: () => null,
}));

// the priority tooltip uses layout effects, which do not run in the static markup render
jest.mock('pages/inside/common/priorityIcon', () => ({
  PriorityIcon: () => null,
}));

jest.mock('react-redux', () => ({
  ...jest.requireActual<object>('react-redux'),
  useDispatch: () => jest.fn(),
  useSelector: () => ({ organizationSlug: 'org', projectSlug: 'project' }),
}));

jest.mock('react-intl', () => mockReactIntl());

jest.mock('react-tracking', () => mockReactTracking());

jest.mock('hooks/useUserPermissions', () => mockUserPermissions({ canManageTestCases: false }));

const getTitleKeys = (manualScenarioType: TestCaseManualScenario) =>
  COLLAPSIBLE_SECTIONS_CONFIG({
    attributes: [],
    scenario: { manualScenarioType, steps: [] } as unknown as ManualScenario,
    testCaseDescription: '',
    requirements: [],
  }).map(({ titleKey }) => titleKey);

describe('COLLAPSIBLE_SECTIONS_CONFIG', () => {
  it('places Description right after Tags for a step-based test case', () => {
    expect(getTitleKeys(TestCaseManualScenario.STEPS)).toEqual([
      'tags',
      'description',
      'requirements',
      'scenarioTitle',
    ]);
  });

  it('places Description right after Tags and Test case attachments last for a text-based test case', () => {
    expect(getTitleKeys(TestCaseManualScenario.TEXT)).toEqual([
      'tags',
      'description',
      'requirements',
      'scenarioTitle',
      'testCaseAttachments',
    ]);
  });
});

describe('TestCaseSidePanel', () => {
  it('keeps every empty section expanded so its empty text is visible', () => {
    const emptyTestCase = {
      id: 1,
      displayId: 'TC-1',
      name: 'Empty test case',
      priority: 'UNSPECIFIED',
      createdAt: 0,
      description: '',
      attributes: [],
      testFolder: { id: 2 },
      manualScenario: { manualScenarioType: TestCaseManualScenario.TEXT, requirements: [] },
    } as unknown as ExtendedTestCase;

    renderToStaticMarkup(
      <TestCaseSidePanel testCase={emptyTestCase} isVisible onClose={jest.fn()} />,
    );
    const sections = mockSection.mock.calls.map(([props]) => props);

    expect(sections.map(({ title }) => title)).toEqual([
      'Tags',
      'Description',
      'Requirements',
      'Scenario',
      'Test case attachments',
    ]);
    sections.forEach(({ children, isInitiallyExpanded }) => {
      expect(children).toBeNull();
      expect(isInitiallyExpanded).not.toBe(false);
    });
  });
});
