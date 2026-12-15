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
import { mockReactIntl, mockReactTracking } from 'pages/inside/common/testUtils/sectionTestMocks';
import { buildMilestone } from 'pages/inside/common/testUtils/milestoneFixtures';
import { TestPlanLinkMode } from 'pages/inside/common/launchFormFields/testPlanLink';

import { EDIT_MANUAL_LAUNCH_FORM } from './constants';
import { EditManualLaunchModal } from './editManualLaunchModal';
import type { ManualLaunchData } from './types';

type MockNode = ReactNode;
type MockProps = Record<string, unknown>;

const mockProps: Record<string, MockProps | undefined> = {};
const mockMilestone: { value: TmsMilestoneRS | null; isLoading: boolean; error: unknown } = {
  value: null,
  isLoading: false,
  error: null,
};
const mockUseSourceMilestone = jest.fn();

jest.mock('react-intl', () => mockReactIntl());
jest.mock('react-tracking', () => mockReactTracking());

jest.mock('@reportportal/ui-kit', () => ({
  Modal: ({ children }: { children: MockNode }) => <div>{children}</div>,
  SystemMessage: ({ header, children }: { header: string; children: MockNode }) => (
    <div data-warning={header}>{children}</div>
  ),
}));

jest.mock('pages/inside/common/launchFormFields/newLaunchFields', () => ({
  NewLaunchFields: (props: MockProps & { testPlanNotice?: MockNode }) => {
    mockProps.fields = props;
    return <div data-notice>{props.testPlanNotice}</div>;
  },
}));

jest.mock(
  'pages/inside/testPlansPage/testPlanModals/duplicateTestPlanModal/useSourceMilestone',
  () => ({
    useSourceMilestone: (milestoneId?: number) => {
      mockUseSourceMilestone(milestoneId);
      return {
        milestone: mockMilestone.value,
        isLoading: mockMilestone.isLoading,
        error: mockMilestone.error,
      };
    },
  }),
);

jest.mock('components/modalLoadingOverlay', () => ({
  ModalLoadingOverlay: (props: MockProps) => {
    mockProps.overlay = props;
    return null;
  },
}));

jest.mock('hooks/useModalButtons', () => ({
  useModalButtons: (props: MockProps) => {
    mockProps.buttons = props;
    return { okButton: {}, cancelButton: {}, hideModal: jest.fn() };
  },
}));

jest.mock('common/hooks', () => ({ useTextareaAutoResize: jest.fn() }));

jest.mock('./useEditManualLaunch', () => ({
  useEditManualLaunch: () => ({ handleSubmit: jest.fn(), isLoading: false }),
}));

const milestone = buildMilestone(7, ['Smoke']);
const linkedLaunch: ManualLaunchData = {
  id: 1,
  name: 'Launch',
  attributes: [],
  testPlan: { id: 700, name: 'Smoke', milestone: { id: milestone.id, name: milestone.name } },
};
const unlinkedLaunch: ManualLaunchData = { id: 2, name: 'Launch', attributes: [] };

describe('EditManualLaunchModal: Test plan block', () => {
  let container: HTMLDivElement;
  let root: Root;
  let store: ReturnType<typeof createStore>;

  const formValues = () => getFormValues(EDIT_MANUAL_LAUNCH_FORM)(store.getState()) as MockProps;
  const warning = () =>
    container.querySelector('[data-warning]')?.getAttribute('data-warning') ?? null;

  const render = async (data: ManualLaunchData) => {
    await act(async () => {
      root.render(
        <Provider store={store}>
          <EditManualLaunchModal data={data} />
        </Provider>,
      );
      await Promise.resolve();
    });
  };

  const changeField = (field: string, value: unknown) =>
    act(async () => {
      store.dispatch(change(EDIT_MANUAL_LAUNCH_FORM, field, value));
      await Promise.resolve();
    });

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    Object.keys(mockProps).forEach((key) => delete mockProps[key]);
    mockMilestone.value = milestone;
    mockMilestone.isLoading = false;
    mockMilestone.error = null;
    store = createStore(combineReducers({ form: formReducer }));
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  test('a linked launch opens on, Existing, with its Milestone and Test Plan', async () => {
    await render(linkedLaunch);

    expect(mockUseSourceMilestone).toHaveBeenLastCalledWith(milestone.id);
    expect(formValues()).toEqual(
      expect.objectContaining({
        linkToTestPlan: true,
        testPlanMode: TestPlanLinkMode.EXISTING,
        milestone,
        testPlan: { id: 700, name: 'Smoke' },
      }),
    );
    expect(mockProps.fields?.initialTestPlanLink).toEqual({
      milestone,
      testPlan: { id: 700, name: 'Smoke' },
    });
    expect(warning()).toBeNull();
  });

  test('waits for the Milestone of the linked plan before Save is possible', async () => {
    mockMilestone.isLoading = true;
    await render(linkedLaunch);

    expect(mockProps.overlay?.isVisible).toBe(true);
    expect(mockProps.buttons?.isSubmitButtonDisabled).toBe(true);
  });

  test('a launch without a Test Plan opens off', async () => {
    mockMilestone.value = null;
    await render(unlinkedLaunch);

    expect(mockUseSourceMilestone).toHaveBeenLastCalledWith(undefined);
    expect(formValues()).toEqual(expect.objectContaining({ linkToTestPlan: false }));
    expect(mockProps.fields?.initialTestPlanLink).toBeNull();
  });

  test.each([
    {
      case: 'the link is turned off',
      data: linkedLaunch,
      field: 'linkToTestPlan',
      value: false,
      expected: 'Test plan removed',
    },
    {
      case: 'another Test Plan is chosen',
      data: linkedLaunch,
      field: 'testPlan',
      value: { id: 800, name: 'Other' },
      expected: 'Test plan changed',
    },
    {
      case: 'a new Test Plan replaces the linked one',
      data: linkedLaunch,
      field: 'testPlanMode',
      value: TestPlanLinkMode.NEW,
      expected: 'Test plan changed',
    },
    {
      case: 'a launch without a plan gets a new one',
      data: unlinkedLaunch,
      field: 'testPlanMode',
      value: TestPlanLinkMode.NEW,
      expected: null,
    },
  ])('warning when $case', async ({ data, field, value, expected }) => {
    await render(data);
    if (!data.testPlan) {
      await changeField('linkToTestPlan', true);
    }

    await changeField(field, value);

    expect(warning()).toBe(expected);
  });

  test.each([
    {
      case: 'shows the backend error',
      error: { errorCode: 40400, message: 'Milestone not found' },
      shown: true,
    },
    { case: 'shows nothing', error: null, shown: false },
  ])('loading the Milestone of the linked plan $case', async ({ error, shown }) => {
    mockMilestone.value = null;
    mockMilestone.error = error;
    const dispatchSpy = jest.spyOn(store, 'dispatch');

    await render(linkedLaunch);

    const notifications = dispatchSpy.mock.calls
      .map(([action]) => action as { type: string; payload?: { message?: string } })
      .filter(({ type }) => type === SHOW_NOTIFICATION);

    expect(notifications.map(({ payload }) => payload?.message)).toEqual(
      shown ? ['Milestone not found'] : [],
    );
  });
});
