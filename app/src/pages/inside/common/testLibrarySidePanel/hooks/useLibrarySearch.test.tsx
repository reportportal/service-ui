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

import type { TestCase } from 'types/testCase';

import { fetchAllTestCases } from '../utils/fetchAllTestCases';
import { useLibrarySearch, LIBRARY_SEARCH_DELAY_MS, type LibrarySearch } from './useLibrarySearch';

jest.mock('react-redux', () => ({ useSelector: () => 'demo' }));
const mockShowErrorNotification = jest.fn();

// A stable function, as the real hook returns.
jest.mock('common/hooks', () => ({
  useNotification: () => ({ showErrorNotification: mockShowErrorNotification }),
}));
jest.mock('../utils/fetchAllTestCases', () => ({
  ...jest.requireActual<Record<string, unknown>>('../utils/fetchAllTestCases'),
  fetchAllTestCases: jest.fn(),
}));

const fetchMock = fetchAllTestCases as unknown as jest.Mock;
const testCase = { id: 7, name: 'Visibility Test', testFolder: { id: 1 } } as unknown as TestCase;
const folders = [{ id: 1, name: 'Folder', testsCount: 1, folders: [], parentFolderId: null }];

describe('useLibrarySearch', () => {
  let container: HTMLDivElement;
  let root: Root;
  const capture = jest.fn<void, [LibrarySearch]>();
  const last = () => capture.mock.calls[capture.mock.calls.length - 1][0];

  const Harness = ({ query }: { query: string }) => {
    capture(useLibrarySearch({ query, folders, testPlanId: 5, isOpen: true }));

    return null;
  };

  const renderQuery = (query: string) => act(() => root.render(<Harness query={query} />));
  // Real timers: the debounce is short, and React's async act does not mix well with fake timers.
  const wait = async (ms: number) => {
    await act(async () => {
      await new Promise((resolve) => {
        setTimeout(resolve, ms + 20);
      });
    });
  };

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    fetchMock.mockReset();
    fetchMock.mockResolvedValue([testCase]);
    capture.mockClear();
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('requests the name filter and the test plan filter after the delay', async () => {
    renderQuery(' visibility ');
    expect(fetchMock).not.toHaveBeenCalled();

    await wait(LIBRARY_SEARCH_DELAY_MS);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const calls = fetchMock.mock.calls as [string, Record<string, unknown>][];

    expect(calls[0][1]).toMatchObject({ 'filter.cnt.name': 'visibility' });
    expect(calls[1][1]).toMatchObject({
      'filter.cnt.name': 'visibility',
      'filter.eq.testPlanId': 5,
    });
    expect(last().tree?.folders.map(({ id }) => id)).toEqual([1]);
  });

  test('the same query typed again after a clear is requested again', async () => {
    renderQuery('visibility');
    await wait(LIBRARY_SEARCH_DELAY_MS);
    renderQuery('');
    await wait(0);
    renderQuery('visibility');

    expect(last().isLoading).toBe(true);

    await wait(LIBRARY_SEARCH_DELAY_MS);

    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  test('keeps the test cases a search returned after the search is cleared', async () => {
    renderQuery('visibility');
    await wait(LIBRARY_SEARCH_DELAY_MS);
    renderQuery('');
    await wait(0);

    expect(last().tree).toBeNull();
    expect(last().seenTestCases.get(7)).toBe(testCase);
  });
});
