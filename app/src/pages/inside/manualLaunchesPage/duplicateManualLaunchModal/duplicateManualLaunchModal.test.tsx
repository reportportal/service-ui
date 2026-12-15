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

import { act, ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { combineReducers, createStore } from 'redux';
import { change, getFormValues, reducer as formReducer } from 'redux-form';

import type { TmsMilestoneRS } from 'controllers/milestone';
import { SHOW_NOTIFICATION } from 'controllers/notification/constants';
import { mockReactIntl } from 'pages/inside/common/testUtils/sectionTestMocks';
import { buildMilestone } from 'pages/inside/common/testUtils/milestoneFixtures';

import type { ManualLaunchData } from '../editManualLaunchModal/types';
import { DUPLICATE_MANUAL_LAUNCH_FORM } from './constants';
import { DuplicateManualLaunchModal } from './duplicateManualLaunchModal';

type MockProps = Record<string, unknown>;

const mockProps: Record<string, MockProps | undefined> = {};
const mockMilestone: { value: TmsMilestoneRS | null; isLoading: boolean; error: unknown } = {
  value: null,
  isLoading: false,
  error: null,
};
const mockDuplicate = { isLoading: false, hideModal: jest.fn() };

jest.mock('react-intl', () => mockReactIntl());

jest.mock('@reportportal/ui-kit', () => ({
  Modal: ({ title, children, ...props }: { title: string; children: ReactNode }) => {
    mockProps.modal = props;
    return <div data-title={title}>{children}</div>;
  },
  SystemMessage: ({ children }: { children: ReactNode }) => <div data-info>{children}</div>,
}));

// The launch name and the Test plan block register their fields with field-level validators;
// the attributes field is checked by the form's own validate.
jest.mock('pages/inside/common/launchFormFields/newLaunchFields', () => {
  const { Field } = jest.requireActual<typeof import('redux-form')>('redux-form');
  const { validateTestPlan } = jest.requireActual<
    typeof import('pages/inside/common/launchFormFields/testPlanLink/utils')
  >('pages/inside/common/launchFormFields/testPlanLink/utils');
  const requireName = (value: string) => (value?.trim() ? undefined : 'required');
  const Input = () => null;

  return {
    NewLaunchFields: (props: MockProps) => {
      mockProps.fields = props;
      return (
        <>
          <Field name="name" component={Input} validate={requireName} />
          <Field name="testPlan" component={Input} validate={validateTestPlan} />
          <Field name="attributes" component={Input} />
        </>
      );
    },
  };
});

jest.mock('./testCaseFilterField', () => ({
  TestCaseFilterField: (props: MockProps) => {
    mockProps.filter = props;
    return null;
  },
}));

jest.mock(
  'pages/inside/testPlansPage/testPlanModals/duplicateTestPlanModal/useSourceMilestone',
  () => ({
    useSourceMilestone: () => ({
      milestone: mockMilestone.value,
      isLoading: mockMilestone.isLoading,
      error: mockMilestone.error,
    }),
  }),
);

jest.mock('components/modalLoadingOverlay', () => ({ ModalLoadingOverlay: () => null }));

jest.mock('hooks/useModalButtons', () => ({
  useModalButtons: (props: MockProps) => {
    mockProps.buttons = props;
    return { okButton: {}, cancelButton: {}, hideModal: mockDuplicate.hideModal };
  },
}));

jest.mock('common/hooks', () => ({ useTextareaAutoResize: jest.fn() }));

jest.mock('./useDuplicateManualLaunch', () => ({
  useDuplicateManualLaunch: () => ({ handleSubmit: jest.fn(), isLoading: mockDuplicate.isLoading }),
}));

const milestone = buildMilestone(7, ['Smoke']);
const sourceLaunch: ManualLaunchData = {
  id: 5,
  name: 'Regression',
  description: 'Nightly',
  attributes: [{ key: 'team', value: 'qa' }],
  testPlan: { id: 700, name: 'Smoke', milestone: { id: milestone.id, name: milestone.name } },
};

describe('DuplicateManualLaunchModal', () => {
  let container: HTMLDivElement;
  let root: Root;
  let store: ReturnType<typeof createStore>;

  const render = async (data: ManualLaunchData) => {
    await act(async () => {
      root.render(
        <Provider store={store}>
          <DuplicateManualLaunchModal data={data} />
        </Provider>,
      );
      await Promise.resolve();
    });
  };

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    Object.keys(mockProps).forEach((key) => delete mockProps[key]);
    mockMilestone.value = milestone;
    mockMilestone.isLoading = false;
    mockMilestone.error = null;
    mockDuplicate.isLoading = false;
    store = createStore(combineReducers({ form: formReducer }));
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  const isDuplicateDisabled = () => mockProps.buttons?.isSubmitButtonDisabled;
  const changeField = (field: string, value: unknown) =>
    act(async () => {
      store.dispatch(change(DUPLICATE_MANUAL_LAUNCH_FORM, field, value));
      await Promise.resolve();
    });

  test('opens with the copy name, description, attributes and the Test Plan of the source launch', async () => {
    await render(sourceLaunch);

    expect(container.querySelector('[data-title]')?.getAttribute('data-title')).toBe(
      'Duplicate Launch',
    );
    expect(container.querySelector('[data-info]')?.textContent).toContain(
      'as they are now in the Test Case Library',
    );
    expect(getFormValues(DUPLICATE_MANUAL_LAUNCH_FORM)(store.getState())).toEqual(
      expect.objectContaining({
        name: 'Regression (Copy 1)',
        description: 'Nightly',
        attributes: [{ key: 'team', value: 'qa' }],
        linkToTestPlan: true,
        milestone,
        testPlan: { id: 700, name: 'Smoke' },
      }),
    );
    expect(mockProps.fields?.hideTestPlanField).toBe(false);
    expect(mockProps.filter?.launchId).toBe(5);
    // the copy can be created at once, without a change
    expect(mockProps.buttons?.isSubmitButtonDisabled).toBe(false);
  });

  test('waits for the Milestone of the source Test Plan before Duplicate is enabled', async () => {
    mockMilestone.isLoading = true;
    await render(sourceLaunch);

    expect(mockProps.buttons?.isSubmitButtonDisabled).toBe(true);
  });

  test('cannot be closed while the copy is being created', async () => {
    mockDuplicate.isLoading = true;
    await render(sourceLaunch);

    expect(mockProps.modal?.allowCloseOutside).toBe(false);
    expect(mockProps.modal?.onClose).not.toBe(mockDuplicate.hideModal);
  });

  test('can be closed when no request is pending', async () => {
    await render(sourceLaunch);

    expect(mockProps.modal?.allowCloseOutside).toBe(true);
    expect(mockProps.modal?.onClose).toBe(mockDuplicate.hideModal);
  });

  test('a launch without a Test Plan opens with the block off', async () => {
    await render({ ...sourceLaunch, testPlan: null });

    expect(getFormValues(DUPLICATE_MANUAL_LAUNCH_FORM)(store.getState())).toEqual(
      expect.objectContaining({ linkToTestPlan: false }),
    );
  });

  test('Duplicate is disabled while the name is empty', async () => {
    await render(sourceLaunch);

    await changeField('name', '  ');
    expect(isDuplicateDisabled()).toBe(true);

    await changeField('name', 'Regression copy');
    expect(isDuplicateDisabled()).toBe(false);
  });

  test('Duplicate is disabled while the toggle is on and no test plan is chosen', async () => {
    await render({ ...sourceLaunch, testPlan: null });
    expect(isDuplicateDisabled()).toBe(false);

    await changeField('linkToTestPlan', true);
    expect(isDuplicateDisabled()).toBe(true);

    await changeField('testPlan', { id: 800, name: 'Other' });
    expect(isDuplicateDisabled()).toBe(false);
  });

  test('Duplicate is disabled while an attribute is being edited', async () => {
    await render(sourceLaunch);

    await changeField('attributes', [{ key: 'team', value: '', edited: true }]);
    expect(isDuplicateDisabled()).toBe(true);
  });

  test.each([
    {
      case: 'shows the backend error',
      error: { errorCode: 40400, message: 'Milestone not found' },
      shown: true,
    },
    { case: 'shows nothing', error: null, shown: false },
  ])('loading the Milestone of the source Test Plan $case', async ({ error, shown }) => {
    mockMilestone.value = null;
    mockMilestone.error = error;
    const dispatchSpy = jest.spyOn(store, 'dispatch');

    await render(sourceLaunch);

    const notifications = dispatchSpy.mock.calls
      .map(([action]) => action as { type: string; payload?: { message?: string } })
      .filter(({ type }) => type === SHOW_NOTIFICATION);

    expect(notifications.map(({ payload }) => payload?.message)).toEqual(
      shown ? ['Milestone not found'] : [],
    );
  });
});
