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

import { act, ComponentProps, ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { IntlProvider } from 'react-intl';
import { Provider } from 'react-redux';
import { combineReducers, createStore } from 'redux';
import { reducer as formReducer } from 'redux-form';

import { mockReactTracking } from 'pages/inside/common/testUtils/sectionTestMocks';
import { AddToLaunchModal } from 'pages/inside/testCaseLibraryPage/addToLaunchModal/addToLaunchModal';
import { AddTestCasesToTestPlanModal } from 'pages/inside/testCaseLibraryPage/addTestCasesToTestPlanModal/addTestCasesToTestPlanModal';

// The modals of the Test Case Library opened from a Manual Launch: the intro names a Test Case
// that is not in the library list, and the info message is shown under it.

jest.mock('react-tracking', () => mockReactTracking());
jest.mock('@reportportal/ui-kit', () => ({
  Modal: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SegmentedControl: () => null,
}));
jest.mock('pages/inside/common/launchFormFields', () => ({
  ...jest.requireActual<object>('pages/inside/common/launchFormFields/types'),
  ...jest.requireActual<object>('pages/inside/common/launchFormFields/constants'),
  BaseLaunchModal: ({ description }: { description: ReactNode }) => <div>{description}</div>,
}));
jest.mock('controllers/testCase', () => ({
  testCasesSelector: () => [],
  testCaseDetailsSelector: () => null,
}));
jest.mock('pages/inside/common/milestoneTestPlanPicker', () => ({
  milestoneTestPlanPickerMessages: jest.requireActual<{ messages: object }>(
    'pages/inside/common/milestoneTestPlanPicker/messages',
  ).messages,
  MilestoneTestPlanPicker: () => null,
  useProjectHasMilestones: () => true,
}));
jest.mock('pages/inside/testCaseLibraryPage/addTestCasesToTestPlanModal/newTestPlanFields', () => ({
  NewTestPlanFields: () => null,
}));
jest.mock(
  'pages/inside/testCaseLibraryPage/addTestCasesToTestPlanModal/useCreateTestPlanWithTestCases',
  () => ({
    useCreateTestPlanWithTestCases: () => ({
      isCreateTestPlanLoading: false,
      createTestPlanWithTestCases: jest.fn(),
    }),
  }),
);
jest.mock(
  'pages/inside/testCaseLibraryPage/addTestCasesToTestPlanModal/useAddTestCasesToTestPlan',
  () => ({
    useAddTestCasesToTestPlan: () => ({
      isAddTestCasesToTestPlanLoading: false,
      selectedMilestone: null,
      selectedTestPlan: null,
      setSelectedMilestone: jest.fn(),
      setSelectedTestPlan: jest.fn(),
      addTestCasesToTestPlan: jest.fn(),
    }),
  }),
);

const infoMessage = <span data-info>Taken from the library</span>;

describe('Add modals opened from a Manual Launch', () => {
  let container: HTMLDivElement;
  let root: Root;

  const render = (node: ReactNode) =>
    act(() =>
      root.render(
        <Provider store={createStore(combineReducers({ form: formReducer }))}>
          <IntlProvider locale="en">{node}</IntlProvider>
        </Provider>,
      ),
    );

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('Add to Launch names the single Test Case and shows the info message', () => {
    render(
      <AddToLaunchModal
        selectedTestCaseIds={[20]}
        testCaseName="Logout"
        infoMessage={infoMessage}
      />,
    );

    expect(container.textContent).toContain('Logout');
    expect(container.querySelector('[data-info]')).not.toBeNull();
  });

  test('Add to Test Plan shows the info message under the intro', () => {
    const props = {
      change: jest.fn(),
      handleSubmit: () => jest.fn(),
      invalid: false,
      data: { selectedTestCaseIds: [10, 20], infoMessage },
    } as unknown as ComponentProps<typeof AddTestCasesToTestPlanModal>;

    render(<AddTestCasesToTestPlanModal {...props} />);

    expect(container.textContent).toContain('2');
    expect(container.querySelector('[data-info]')).not.toBeNull();
  });
});
