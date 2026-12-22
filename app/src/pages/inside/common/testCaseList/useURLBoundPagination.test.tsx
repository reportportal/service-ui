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
import { createRoot, Root } from 'react-dom/client';
import { IntlProvider } from 'react-intl';
import { Provider } from 'react-redux';
import { createStore } from 'redux';

import { TABLE_PAGE_SIZE_OPTIONS } from 'pages/inside/common/paginationConstants';

import { useURLBoundPagination } from './useURLBoundPagination';

jest.mock('redux-first-router', () => ({ push: jest.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const USER_ID = 'user-1';
const SETTINGS_KEY = `${USER_ID}_settings`;
const NAMESPACE = 'manualLaunchTestCaseExecutions';

let container: HTMLDivElement;
let root: Root;

const Harness = ({ pageSizeOptions }: { pageSizeOptions?: number[] }) => {
  const { pageSize, activePage } = useURLBoundPagination({
    pageData: { number: 1, size: 50, totalElements: 500, totalPages: 10 },
    defaultQueryParams: { offset: 0, limit: 50 },
    namespace: NAMESPACE,
    shouldSaveUserPreferences: true,
    baseUrl: '/launch',
    pageSizeOptions,
  });

  return (
    <>
      <span data-id="page-size">{pageSize}</span>
      <span data-id="active-page">{activePage}</span>
    </>
  );
};

const shown = (id: string) => Number(container.querySelector(`[data-id="${id}"]`)?.textContent);

const renderPagination = (
  query: Record<string, string> = {},
  { pageSizeOptions }: { pageSizeOptions?: number[] } = {
    pageSizeOptions: TABLE_PAGE_SIZE_OPTIONS,
  },
) => {
  const store = createStore(() => ({ user: { info: { userId: USER_ID } }, location: { query } }));

  act(() => {
    root.render(
      <Provider store={store}>
        <IntlProvider locale="en">
          <Harness pageSizeOptions={pageSizeOptions} />
        </IntlProvider>
      </Provider>,
    );
  });
};

const savePageSize = (size: number) =>
  localStorage.setItem(SETTINGS_KEY, JSON.stringify({ [`${NAMESPACE}PageSize`]: size }));

describe('useURLBoundPagination page size options (EPMRPP-121576)', () => {
  beforeEach(() => {
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    localStorage.clear();
  });

  test('shows the default page size instead of a saved size that is not in the options', () => {
    savePageSize(25);

    renderPagination();

    expect(shown('page-size')).toBe(50);
  });

  test('keeps a saved size that is in the options', () => {
    savePageSize(100);

    renderPagination();

    expect(shown('page-size')).toBe(100);
  });

  test('shows the default page size instead of a URL size that is not in the options', () => {
    renderPagination({ offset: '100', limit: '25' });

    expect(shown('page-size')).toBe(50);
    expect(shown('active-page')).toBe(3);
  });

  test('keeps any saved size when no options are given', () => {
    savePageSize(25);

    renderPagination({}, {});

    expect(shown('page-size')).toBe(25);
  });
});
