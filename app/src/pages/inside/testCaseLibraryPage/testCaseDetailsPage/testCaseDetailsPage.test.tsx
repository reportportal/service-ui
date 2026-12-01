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

import { ExtendedTestCase, TestCaseManualScenario } from 'types/testCase';

import { TestCaseDetailsPage } from './testCaseDetailsPage';

interface MockSectionProps {
  title: string;
  children?: ReactNode;
  isInitiallyExpanded?: boolean;
}

const mockSection = jest.fn<null, [MockSectionProps]>(() => null);
let mockTestCase: ExtendedTestCase;

jest.mock('components/collapsibleSection', () => ({
  CollapsibleSectionWithHeaderControl: (props: MockSectionProps) => mockSection(props),
}));

jest.mock('layouts/settingsLayout', () => ({
  SettingsLayout: ({ children }: { children: ReactNode }) => children,
}));

jest.mock('components/main/scrollWrapper', () => ({
  ScrollWrapper: ({ children }: { children: ReactNode }) => children,
}));

jest.mock('./testCaseDetailsHeader', () => ({
  TestCaseDetailsHeader: () => null,
}));

jest.mock('../emptyState/details/detailsEmptyState', () => ({
  DetailsEmptyState: () => null,
}));

jest.mock('../../common/attachmentsWithSlider', () => ({
  AttachmentsWithSlider: () => null,
}));

jest.mock('../addTestCasesToTestPlanModal/useAddTestCasesToTestPlanModal', () => ({
  useAddTestCasesToTestPlanModal: () => ({ openModal: jest.fn() }),
}));

jest.mock('./descriptionModal', () => ({
  useDescriptionModal: () => ({ openModal: jest.fn() }),
}));

jest.mock('./useTestCaseTags', () => ({
  useTestCaseTags: () => ({ addTag: jest.fn(), removeTag: jest.fn(), isLoading: false }),
}));

jest.mock('../tagPopover', () => ({
  TagPopover: () => null,
}));

jest.mock('react-redux', () => ({
  ...jest.requireActual<object>('react-redux'),
  useSelector: (selector: () => unknown) => selector(),
}));

jest.mock('controllers/testCase', () => ({
  isLoadingTestCaseDetailsSelector: () => false,
  testCaseDetailsSelector: () => mockTestCase,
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
  useUserPermissions: () => ({ canManageTestCases: false }),
}));

describe('TestCaseDetailsPage', () => {
  beforeEach(() => {
    mockSection.mockClear();
  });

  it('keeps empty sections expanded so their empty text is visible', () => {
    mockTestCase = {
      id: 1,
      displayId: 'TC-1',
      name: 'Test case without tags, description, requirements and scenario',
      priority: 'UNSPECIFIED',
      createdAt: 0,
      description: '',
      attributes: [],
      testFolder: { id: 2 },
      manualScenario: {
        manualScenarioType: TestCaseManualScenario.TEXT,
        requirements: [],
        attachments: [{ id: 3, fileName: 'file.png' }],
      },
    } as unknown as ExtendedTestCase;

    renderToStaticMarkup(<TestCaseDetailsPage />);
    const sections = mockSection.mock.calls.map(([props]) => props);

    expect(sections.map(({ title }) => title)).toEqual([
      'Tags',
      'Description',
      'Requirements',
      'Scenario',
      'Attachments',
    ]);

    const emptySections = sections.filter(({ children }) => !children);

    expect(emptySections.map(({ title }) => title)).toEqual([
      'Tags',
      'Description',
      'Requirements',
      'Scenario',
    ]);
    sections.forEach(({ isInitiallyExpanded }) => {
      expect(isInitiallyExpanded).not.toBe(false);
    });
  });
});
