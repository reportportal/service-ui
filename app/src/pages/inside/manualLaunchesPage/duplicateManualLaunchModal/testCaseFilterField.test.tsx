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

import { TEST_CASE_FILTER_FIELD } from './constants';
import { TestCaseFilterField } from './testCaseFilterField';

const FORM = 'test-case-filter-test';
const LAUNCH_ID = 9;

const mockFetch = jest.fn<Promise<unknown>, [string, { data?: unknown }?]>();

jest.mock('common/utils', () => mockCommonUtilsFetch(() => mockFetch));

const TestForm = reduxForm({ form: FORM })(() => <TestCaseFilterField launchId={LAUNCH_ID} />);

const COUNTS = {
  statuses: { TO_RUN: 0, IN_PROGRESS: 0, PASSED: 3, FAILED: 1, SKIPPED: 1 },
  priorities: { BLOCKER: 0, CRITICAL: 2, HIGH: 0, MEDIUM: 0, LOW: 0, UNSPECIFIED: 3 },
};

describe('TestCaseFilterField', () => {
  let container: HTMLDivElement;
  let root: Root;
  let store: ReturnType<typeof createStore>;

  const radios = () => [...container.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
  const checkboxes = () => [
    ...container.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
  ];
  const filterValue = () =>
    (getFormValues(FORM)(store.getState()) as Record<string, unknown> | undefined)?.[
      TEST_CASE_FILTER_FIELD
    ];

  const openFilter = async (counts: Promise<unknown>) => {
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
    // All test cases is the default and shows no checkbox
    expect(radios()[0].checked).toBe(true);
    expect(checkboxes()).toHaveLength(0);
    act(() => radios()[1].click());
  };

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    jest.clearAllMocks();
    store = createStore(
      combineReducers({ form: formReducer, project: () => ({ info: { projectKey: 'project' } }) }),
    );
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('shows the status and priority groups with counts; a value without executions is disabled', async () => {
    await openFilter(Promise.resolve(COUNTS));

    expect(mockFetch.mock.calls[0][0]).toContain(`/launch/manual/${LAUNCH_ID}/test-case/count`);
    // To run, In progress, Passed, Failed, Skipped, then Blocker … Unspecified
    expect(checkboxes().map(({ disabled }) => disabled)).toEqual([
      true,
      true,
      false,
      false,
      false,
      true,
      false,
      true,
      true,
      true,
      false,
    ]);
    expect(container.textContent).toContain('Failed1');
    expect(filterValue()).toEqual({ mode: 'byResultsAndPriority', statuses: [], priorities: [] });

    act(() => checkboxes()[4].click());
    act(() => checkboxes()[3].click());
    act(() => checkboxes()[6].click());

    expect(filterValue()).toEqual({
      mode: 'byResultsAndPriority',
      statuses: ['FAILED', 'SKIPPED'],
      priorities: ['critical'],
    });
  });

  test('keeps every value available when the counts cannot be loaded', async () => {
    await openFilter(Promise.reject(new Error('Server error')));

    expect(checkboxes()).toHaveLength(11);
    expect(checkboxes().every(({ disabled }) => !disabled)).toBe(true);
    expect(container.textContent).not.toMatch(/\d/);
  });
});
