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
import { reducer as formReducer } from 'redux-form';

import { mockReactIntl } from 'pages/inside/common/testUtils/sectionTestMocks';

import { CreateManualLaunchModal } from './createManualLaunchModal';

const mockFieldsProps: { value?: Record<string, unknown> } = {};

jest.mock('react-intl', () => mockReactIntl());

jest.mock('@reportportal/ui-kit', () => ({
  Modal: ({ children }: { children: unknown }) => <div>{children as never}</div>,
}));

jest.mock('pages/inside/common/launchFormFields/newLaunchFields', () => ({
  NewLaunchFields: (props: Record<string, unknown>) => {
    mockFieldsProps.value = props;
    return null;
  },
}));

jest.mock('hooks/useModalButtons', () => ({
  useModalButtons: () => ({ okButton: {}, cancelButton: {}, hideModal: jest.fn() }),
}));

jest.mock('common/hooks', () => ({ useTextareaAutoResize: jest.fn() }));

jest.mock('./useCreateManualLaunchFromList', () => ({
  useCreateManualLaunchFromList: () => ({ handleSubmit: jest.fn(), isLoading: false }),
}));

describe('CreateManualLaunchModal', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    delete mockFieldsProps.value;
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('shows the Test plan block (the "Link to test plan" toggle)', () => {
    const store = createStore(combineReducers({ form: formReducer }));

    act(() =>
      root.render(
        <Provider store={store}>
          <CreateManualLaunchModal />
        </Provider>,
      ),
    );

    expect(mockFieldsProps.value).toBeDefined();
    expect(mockFieldsProps.value?.hideTestPlanField).toBeUndefined();
  });
});
