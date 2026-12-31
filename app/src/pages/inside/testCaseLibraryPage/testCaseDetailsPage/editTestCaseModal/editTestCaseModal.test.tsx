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
import { change, reducer as formReducer } from 'redux-form';

import { MODAL_Z_INDEX } from 'common/constants/zIndex';
import { mockReactIntl, mockReactTracking } from 'pages/inside/common/testUtils/sectionTestMocks';

import EditTestCaseModal from './editTestCaseModal';

const mockModalProps: { current?: Record<string, unknown> } = {};

jest.mock('react-intl', () => mockReactIntl());
jest.mock('react-tracking', () => mockReactTracking());

jest.mock('@reportportal/ui-kit', () => ({
  Modal: ({ children, ...props }: { children: ReactNode }) => {
    mockModalProps.current = props;
    return <div>{children}</div>;
  },
  FieldText: () => null,
}));

jest.mock('components/fields', () => ({
  FieldProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  FieldErrorHint: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

jest.mock('../../prioritySelect/prioritySelect', () => ({ PrioritySelect: () => null }));

jest.mock('../../hooks/useTestCase', () => ({
  useTestCase: () => ({ patchTestCase: jest.fn(), isLoading: false }),
}));

jest.mock('hooks/useModalButtons', () => ({
  useModalButtons: () => ({ okButton: {}, cancelButton: {}, hideModal: jest.fn() }),
}));

describe('EditTestCaseModal', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  const render = async () => {
    const store = createStore(combineReducers({ form: formReducer }));

    await act(async () => {
      root.render(
        <Provider store={store}>
          <EditTestCaseModal
            data={{ testCaseId: 1, initialValues: { name: 'Login', priority: 'HIGH' } }}
          />
        </Provider>,
      );
      await Promise.resolve();
    });

    return store;
  };

  it('is shown above the test case side panel', async () => {
    await render();

    expect(mockModalProps.current?.zIndex).toBe(MODAL_Z_INDEX);
  });

  it('closes on a click outside only while there are no unsaved changes', async () => {
    const store = await render();

    expect(mockModalProps.current?.allowCloseOutside).toBe(true);

    await act(async () => {
      store.dispatch(change('edit-test-case-form', 'name', 'Login page'));
      await Promise.resolve();
    });

    expect(mockModalProps.current?.allowCloseOutside).toBe(false);
  });
});
