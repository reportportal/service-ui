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
import { getFormValues, reducer as formReducer, reduxForm } from 'redux-form';

import { mockCommonUtilsFetch } from 'pages/inside/common/testUtils/modalTestMocks';

import { TestCasesBlock } from './testCasesBlock';

const FORM = 'test-cases-block-test';
const TEST_PLAN_ID = 5;

const mockFetch = jest.fn<Promise<unknown>, [string, { data?: unknown }?]>();

jest.mock('common/utils', () => mockCommonUtilsFetch(() => mockFetch));

const TestForm = reduxForm({ form: FORM })(() => <TestCasesBlock testPlanId={TEST_PLAN_ID} />);

describe('TestCasesBlock', () => {
  let container: HTMLDivElement;
  let root: Root;
  let store: ReturnType<typeof createStore>;

  const radios = () => [...container.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
  const checkboxes = () => [
    ...container.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
  ];
  const formValue = () =>
    (getFormValues(FORM)(store.getState()) as { testCases?: unknown })?.testCases;

  const renderAndChooseByPriority = async (counts: Promise<unknown>) => {
    mockFetch.mockReturnValue(counts);
    await act(async () => {
      root.render(
        <Provider store={store}>
          <IntlProvider locale="en">
            <TestForm />
          </IntlProvider>
        </Provider>,
      );
      await counts.catch(() => undefined);
    });
    expect(radios()[0].checked).toBe(true);
    expect(checkboxes()).toHaveLength(0);
    act(() => radios()[1].click());
  };

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    jest.clearAllMocks();
    store = createStore(
      combineReducers({
        form: formReducer,
        project: () => ({ info: { projectKey: 'project' } }),
      }),
    );
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('shows a checkbox per priority with its count, and disables a priority without test cases', async () => {
    await renderAndChooseByPriority(
      Promise.resolve({ BLOCKER: 2, CRITICAL: 0, HIGH: 1, MEDIUM: 0, LOW: 0, UNSPECIFIED: 3 }),
    );

    expect(mockFetch.mock.calls[0][0]).toContain(
      `/tms/test-plan/${TEST_PLAN_ID}/test-case/count-by-priority`,
    );
    expect(checkboxes().map(({ disabled }) => disabled)).toEqual([
      false,
      true,
      false,
      true,
      true,
      false,
    ]);
    expect(container.textContent).toContain('Blocker2');
    // nothing checked is a valid choice: an empty copy
    expect(formValue()).toEqual({ mode: 'byPriority', priorities: [] });

    act(() => checkboxes()[0].click());

    expect(formValue()).toEqual({ mode: 'byPriority', priorities: ['blocker'] });
  });

  test('keeps every priority available when the counts cannot be loaded', async () => {
    await renderAndChooseByPriority(Promise.reject(new Error('Server error')));

    expect(checkboxes()).toHaveLength(6);
    expect(checkboxes().every(({ disabled }) => !disabled)).toBe(true);
    expect(container.textContent).not.toMatch(/\d/);
  });
});
