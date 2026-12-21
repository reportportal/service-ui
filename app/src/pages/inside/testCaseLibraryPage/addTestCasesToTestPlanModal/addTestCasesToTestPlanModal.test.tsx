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
import type { InjectedFormProps } from 'redux-form';
import type { SegmentedControl } from '@reportportal/ui-kit';

import { mockReactIntl } from 'pages/inside/common/testUtils/sectionTestMocks';

import { AddTestCasesToTestPlanModal } from './addTestCasesToTestPlanModal';
import { AddToTestPlanMode, MODE_FIELD_NAME } from './constants';

type SegmentedControlProps = ComponentProps<typeof SegmentedControl>;

interface ModalStubProps {
  okButton: { disabled: boolean };
  children: ReactNode;
}

const mockModal = jest.fn<null, [Pick<ModalStubProps, 'okButton'>]>();
const mockSegmentedControl = jest.fn<null, [SegmentedControlProps]>(() => null);
const mockNewTestPlanFields = jest.fn<null, [{ emptyMilestonesMessage?: string }]>(() => null);
const mockPicker = jest.fn<null, []>(() => null);
let mockMode: AddToTestPlanMode | undefined;
let mockHasMilestones: boolean | null = true;

jest.mock('@reportportal/ui-kit', () => ({
  Modal: ({ okButton, children }: ModalStubProps) => {
    mockModal({ okButton });
    return <>{children}</>;
  },
  SegmentedControl: (props: SegmentedControlProps) => mockSegmentedControl(props),
}));

jest.mock('react-intl', () => mockReactIntl());

jest.mock('react-redux', () => ({
  ...jest.requireActual<object>('react-redux'),
  useDispatch: () => jest.fn(),
  useSelector: () => mockMode,
}));

jest.mock('pages/inside/common/milestoneTestPlanPicker', () => ({
  milestoneTestPlanPickerMessages: jest.requireActual<{ messages: object }>(
    'pages/inside/common/milestoneTestPlanPicker/messages',
  ).messages,
  MilestoneTestPlanPicker: () => mockPicker(),
  useProjectHasMilestones: () => mockHasMilestones,
}));

jest.mock('./newTestPlanFields', () => ({
  NewTestPlanFields: (props: { emptyMilestonesMessage?: string }) => mockNewTestPlanFields(props),
}));

let mockSelectedTestPlan: { id: number } | null = null;

jest.mock('./useAddTestCasesToTestPlan', () => ({
  useAddTestCasesToTestPlan: () => ({
    isAddTestCasesToTestPlanLoading: false,
    selectedTestPlan: mockSelectedTestPlan,
  }),
}));

jest.mock('./useCreateTestPlanWithTestCases', () => ({
  useCreateTestPlanWithTestCases: () => ({ isCreateTestPlanLoading: false }),
}));

jest.mock('components/loadingSubmitButton', () => ({
  LoadingSubmitButton: ({ children }: { children: ReactNode }) => children,
}));

jest.mock('controllers/modal', () => ({ hideModalAction: jest.fn(), withModal: () => jest.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type ModalProps = Parameters<typeof AddTestCasesToTestPlanModal>[0];

describe('AddTestCasesToTestPlanModal', () => {
  let root: Root;
  const change = jest.fn();

  const render = (invalid = false) => {
    const props = {
      change,
      handleSubmit: (handler: unknown) => handler,
      invalid,
      data: { selectedTestCaseIds: [1, 2] },
    } as unknown as ModalProps & InjectedFormProps;

    act(() => {
      root.render(<AddTestCasesToTestPlanModal {...props} />);
    });
  };

  const getOptions = () => mockSegmentedControl.mock.lastCall?.[0].options ?? [];

  beforeEach(() => {
    jest.clearAllMocks();
    mockMode = AddToTestPlanMode.CREATE;
    mockHasMilestones = true;
    mockSelectedTestPlan = null;
    root = createRoot(document.createElement('div'));
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('opens on "Create new test plan", the first of the two options', () => {
    render();

    expect(getOptions()).toEqual([
      expect.objectContaining({ label: 'Create new test plan', selected: true }),
      expect.objectContaining({
        label: 'Add to existing test plan',
        selected: false,
        disabled: false,
      }),
    ]);
    expect(mockNewTestPlanFields).toHaveBeenCalled();
    expect(mockPicker).not.toHaveBeenCalled();
  });

  test('"Add to existing test plan" shows the Milestone and Test plan picker', () => {
    mockMode = AddToTestPlanMode.EXISTING;
    render();

    expect(getOptions()[1]).toEqual(expect.objectContaining({ selected: true }));
    expect(mockPicker).toHaveBeenCalled();
    expect(mockNewTestPlanFields).not.toHaveBeenCalled();
  });

  test('switching the option changes only the mode, so the values of both options are kept', () => {
    render();

    act(() => mockSegmentedControl.mock.lastCall?.[0].onChange?.(AddToTestPlanMode.EXISTING));

    expect(change).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenCalledWith(MODE_FIELD_NAME, AddToTestPlanMode.EXISTING);
  });

  test('without Milestones only "Create new test plan" is left', () => {
    mockHasMilestones = false;
    mockMode = AddToTestPlanMode.EXISTING;
    render();

    expect(getOptions()[1]).toEqual(
      expect.objectContaining({ disabled: true, tooltip: 'No milestones created yet' }),
    );
    expect(change).toHaveBeenCalledWith(MODE_FIELD_NAME, AddToTestPlanMode.CREATE);
  });

  test('without Milestones the Milestone list says so', () => {
    mockHasMilestones = false;
    render();

    expect(mockNewTestPlanFields).toHaveBeenLastCalledWith({
      className: expect.any(String) as string,
      emptyMilestonesMessage: 'No milestones created yet',
    });
  });

  test.each([
    {
      case: 'new plan, invalid',
      mode: AddToTestPlanMode.CREATE,
      invalid: true,
      plan: null,
      disabled: true,
    },
    {
      case: 'new plan, valid',
      mode: AddToTestPlanMode.CREATE,
      invalid: false,
      plan: null,
      disabled: false,
    },
    {
      case: 'existing, no plan',
      mode: AddToTestPlanMode.EXISTING,
      invalid: false,
      plan: null,
      disabled: true,
    },
    {
      case: 'existing, plan',
      mode: AddToTestPlanMode.EXISTING,
      invalid: false,
      plan: { id: 5 },
      disabled: false,
    },
  ])('Add follows the chosen option: $case', ({ mode, invalid, plan, disabled }) => {
    mockMode = mode;
    mockSelectedTestPlan = plan;
    render(invalid);

    expect(mockModal.mock.lastCall?.[0].okButton.disabled).toBe(disabled);
  });
});
