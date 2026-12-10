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
import { change, reducer as formReducer, reduxForm } from 'redux-form';

import { RequirementFormRow } from '../../../types';
import { Requirements } from './requirements';

// The real hint wrapper hands every redux-form prop (active, asyncValidating…) to the input, which
// React reports as unknown DOM attributes; this test is about row keys, so pass only the value.
jest.mock('components/fields', () => {
  const { cloneElement } = jest.requireActual<typeof import('react')>('react');

  return {
    ...jest.requireActual<Record<string, unknown>>('components/fields'),
    FieldErrorHint: ({
      children,
      value,
      onChange,
    }: {
      children: React.ReactElement;
      value: string;
      onChange: (value: string) => void;
    }) => cloneElement(children, { value, onChange }),
  };
});

const FORM_NAME = 'requirementsTestForm';

const RequirementsForm = reduxForm<{ requirements: RequirementFormRow[] }>({ form: FORM_NAME })(
  () => <Requirements />,
);

describe('Requirements', () => {
  let container: HTMLDivElement;
  let root: Root;
  let store: ReturnType<typeof createStore>;

  const rowsOf = () =>
    (store.getState() as { form: Record<string, { values: { requirements: RequirementFormRow[] } }> })
      .form[FORM_NAME].values.requirements;
  const inputs = () => Array.from(container.querySelectorAll('input'));
  const deleteButtons = () => Array.from(container.querySelectorAll('button.delete-button'));
  const addButton = () =>
    Array.from(container.querySelectorAll('button')).find(
      (button) => button.textContent === 'Add Requirement',
    );

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    store = createStore(combineReducers({ form: formReducer }));
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() =>
      root.render(
        <Provider store={store}>
          <IntlProvider locale="en">
            <RequirementsForm
              initialValues={{
                requirements: [
                  { key: 'srv-1', id: 'srv-1', value: 'REQ-1' },
                  { key: 'srv-2', id: 'srv-2', value: 'REQ-2' },
                ],
              }}
            />
          </IntlProvider>
        </Provider>,
      ),
    );
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  test('keeps each row bound to its own input when an earlier row is deleted', () => {
    act(() => addButton()?.click());
    act(() => {
      store.dispatch(change(FORM_NAME, 'requirements[2].value', 'REQ-3'));
    });
    const [, secondInput, thirdInput] = inputs();

    act(() => (deleteButtons()[0] as HTMLButtonElement).click());

    expect(inputs().map((input) => input.value)).toEqual(['REQ-2', 'REQ-3']);
    // Stable keys: React keeps the DOM node of each remaining row instead of reusing the deleted one.
    expect(inputs()[0]).toBe(secondInput);
    expect(inputs()[1]).toBe(thirdInput);
    expect(rowsOf().map(({ id }) => id)).toEqual(['srv-2', undefined]);
  });

  test('gives every added row a unique key that is not a server id', () => {
    act(() => addButton()?.click());
    act(() => (deleteButtons()[0] as HTMLButtonElement).click());
    act(() => addButton()?.click());

    const keys = rowsOf().map(({ key }) => key);

    expect(keys).toHaveLength(3);
    expect(new Set(keys).size).toBe(3);
    expect(keys[0]).toBe('srv-2');
    expect(rowsOf().slice(1).every(({ id }) => id === undefined)).toBe(true);
  });
});
