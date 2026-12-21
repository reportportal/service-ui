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

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { IntlProvider } from 'react-intl';
import { Provider } from 'react-redux';
import { combineReducers, createStore } from 'redux';
import { change, isValid, reducer as formReducer, reduxForm } from 'redux-form';

import type { TmsMilestoneRS } from 'controllers/milestone';
import { buildMilestone } from 'pages/inside/common/testUtils/milestoneFixtures';

import { validateAddToTestPlanForm } from './addTestCasesToTestPlanModal';
import { ADD_TO_TEST_PLAN_MODAL_FORM, AddToTestPlanMode, MODE_FIELD_NAME } from './constants';
import { NewTestPlanFields } from './newTestPlanFields';
import type { AddTestCasesToTestPlanFormData, AddToTestPlanFieldError } from './types';

const mockMilestone = buildMilestone(3, ['Smoke']);

jest.mock('pages/inside/common/milestoneTestPlanPicker', () => ({
  MilestoneField: ({ onChange }: { onChange: (value: TmsMilestoneRS) => void }) => (
    <button type="button" data-testid="milestone" onClick={() => onChange(mockMilestone)} />
  ),
}));

jest.mock('pages/inside/testPlansPage/testPlanModals/testPlanModal/testPlanAttributes', () => ({
  TestPlanAttributes: () => null,
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// The form of the modal with only the "Create new test plan" fields: the real validation,
// form section and field registration.
const ModeFields = ({ mode }: { mode?: AddToTestPlanMode }) =>
  mode === AddToTestPlanMode.EXISTING ? null : <NewTestPlanFields />;

const TestForm = reduxForm<
  AddTestCasesToTestPlanFormData,
  { mode?: AddToTestPlanMode },
  AddToTestPlanFieldError
>({
  form: ADD_TO_TEST_PLAN_MODAL_FORM,
  initialValues: { mode: AddToTestPlanMode.CREATE },
  validate: validateAddToTestPlanForm,
})(ModeFields);

describe('NewTestPlanFields in the Add to Test Plan form', () => {
  let root: Root;
  let container: HTMLDivElement;
  const store = createStore(combineReducers({ form: formReducer }));
  const isFormValid = () => isValid(ADD_TO_TEST_PLAN_MODAL_FORM)(store.getState());
  const setValue = (field: string, value: unknown) =>
    act(() => {
      store.dispatch(change(ADD_TO_TEST_PLAN_MODAL_FORM, field, value));
    });
  const render = (mode: AddToTestPlanMode) =>
    act(() => {
      root.render(
        <Provider store={store}>
          <IntlProvider locale="en">
            <TestForm mode={mode} />
          </IntlProvider>
        </Provider>,
      );
    });

  beforeEach(() => {
    // the Name field passes form props (active, asyncValidating) on to the ui-kit input, and React
    // reports them as unknown DOM attributes; that is not what these tests check
    jest.spyOn(console, 'error').mockImplementation(() => {});
    container = document.createElement('div');
    root = createRoot(container);
    render(AddToTestPlanMode.CREATE);
  });

  afterEach(() => {
    act(() => root.unmount());
    jest.restoreAllMocks();
  });

  test('is valid only with a Milestone and a Name not used in that Milestone', () => {
    expect(isFormValid()).toBe(false);

    act(() => container.querySelector<HTMLButtonElement>('[data-testid="milestone"]')?.click());
    setValue('newTestPlan.name', 'Smoke');
    expect(isFormValid()).toBe(false);

    setValue('newTestPlan.name', 'Nightly');
    expect(isFormValid()).toBe(true);
  });

  test('keeps the values when the user switches to the other option and back', () => {
    act(() => container.querySelector<HTMLButtonElement>('[data-testid="milestone"]')?.click());
    setValue('newTestPlan.name', 'Nightly');

    setValue(MODE_FIELD_NAME, AddToTestPlanMode.EXISTING);
    render(AddToTestPlanMode.EXISTING);
    setValue(MODE_FIELD_NAME, AddToTestPlanMode.CREATE);
    render(AddToTestPlanMode.CREATE);

    const values = store.getState().form[ADD_TO_TEST_PLAN_MODAL_FORM]
      ?.values as AddTestCasesToTestPlanFormData;
    expect(values.newTestPlan).toEqual(
      expect.objectContaining({ name: 'Nightly', milestone: mockMilestone }),
    );
    expect(container.querySelector('input')?.value).toBe('Nightly');
    expect(isFormValid()).toBe(true);
  });
});
