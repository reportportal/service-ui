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
import { Provider } from 'react-redux';
import { combineReducers, createStore } from 'redux';
import { change, reducer as formReducer } from 'redux-form';

import { mockReactIntl } from 'pages/inside/common/testUtils/sectionTestMocks';

import { CREATE_MANUAL_LAUNCH_FORM } from './constants';
import { CreateManualLaunchModal } from './createManualLaunchModal';

const mockState: { fieldsProps?: Record<string, unknown>; buttons?: Record<string, unknown> } = {};

jest.mock('react-intl', () => mockReactIntl());

jest.mock('@reportportal/ui-kit', () => ({
  Modal: ({ children }: { children: unknown }) => <div>{children as never}</div>,
}));

// The launch name and the Test plan block register their fields with field-level validators.
jest.mock('pages/inside/common/launchFormFields/newLaunchFields', () => {
  const { Field } = jest.requireActual<typeof import('redux-form')>('redux-form');
  const { validateTestPlan } = jest.requireActual<
    typeof import('pages/inside/common/launchFormFields/testPlanLink/utils')
  >('pages/inside/common/launchFormFields/testPlanLink/utils');
  const requireName = (value: string) => (value?.trim() ? undefined : 'required');
  const Input = () => null;

  return {
    NewLaunchFields: (props: Record<string, unknown>) => {
      mockState.fieldsProps = props;
      return (
        <>
          <Field name="name" component={Input} validate={requireName} />
          <Field name="testPlan" component={Input} validate={validateTestPlan} />
        </>
      );
    },
  };
});

jest.mock('hooks/useModalButtons', () => ({
  useModalButtons: (props: Record<string, unknown>) => {
    mockState.buttons = props;
    return { okButton: {}, cancelButton: {}, hideModal: jest.fn() };
  },
}));

jest.mock('common/hooks', () => ({ useTextareaAutoResize: jest.fn() }));

jest.mock('./useCreateManualLaunchFromList', () => ({
  useCreateManualLaunchFromList: () => ({ handleSubmit: jest.fn(), isLoading: false }),
}));

describe('CreateManualLaunchModal', () => {
  let container: HTMLDivElement;
  let root: Root;
  let store: ReturnType<typeof createStore>;

  const isCreateDisabled = () => mockState.buttons?.isSubmitButtonDisabled;
  const changeField = (field: string, value: unknown) =>
    act(() => {
      store.dispatch(change(CREATE_MANUAL_LAUNCH_FORM, field, value));
    });

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    delete mockState.fieldsProps;
    delete mockState.buttons;
    store = createStore(combineReducers({ form: formReducer }));
    container = document.createElement('div');
    root = createRoot(container);
    act(() =>
      root.render(
        <Provider store={store}>
          <CreateManualLaunchModal />
        </Provider>,
      ),
    );
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('shows the Test plan block (the "Link to test plan" toggle)', () => {
    expect(mockState.fieldsProps).toBeDefined();
    expect(mockState.fieldsProps?.hideTestPlanField).toBeUndefined();
  });

  test('Create is disabled on open, before any field is touched', () => {
    expect(isCreateDisabled()).toBe(true);
  });

  test('Create is enabled once the launch has a name', () => {
    changeField('name', 'Regression');

    expect(isCreateDisabled()).toBe(false);
  });

  test('Create is disabled while the toggle is on and no test plan is chosen', () => {
    changeField('name', 'Regression');
    changeField('linkToTestPlan', true);

    expect(isCreateDisabled()).toBe(true);

    changeField('testPlan', { id: 70, name: 'Smoke' });

    expect(isCreateDisabled()).toBe(false);
  });

  test('Create is disabled again when the name is cleared', () => {
    changeField('name', 'Regression');
    changeField('name', '  ');

    expect(isCreateDisabled()).toBe(true);
  });
});
