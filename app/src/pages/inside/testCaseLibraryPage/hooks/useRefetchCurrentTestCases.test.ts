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

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

import { useRefetchCurrentTestCases } from './useRefetchCurrentTestCases';

const mockDispatch = jest.fn();
const mockUpdateUrl = jest.fn();
let mockQuery: Record<string, string> = {};
let mockUrlFolderId = '';
let mockIsSingleItemOnTheLastPage = false;

jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: (selector: () => unknown) => selector(),
}));

jest.mock('controllers/pages', () => ({
  locationQuerySelector: () => mockQuery,
  urlFolderIdSelector: () => mockUrlFolderId,
}));

jest.mock('controllers/testCase', () => ({
  getTestCaseByFolderIdAction: (payload: unknown) => ({ type: 'BY_FOLDER', payload }),
  getAllTestCasesAction: (payload: unknown) => ({ type: 'ALL', payload }),
  testCasesPageSelector: () => ({ number: 2, size: 20, totalPages: 3, totalElements: 41 }),
}));

jest.mock('./useLastItemOnThePage', () => ({
  useLastItemOnThePage: () => ({
    isSingleItemOnTheLastPage: mockIsSingleItemOnTheLastPage,
    updateUrl: mockUpdateUrl,
  }),
}));

const renderRefetch = () => {
  let refetch = () => {};
  const capture = (callback: () => void) => {
    refetch = callback;
  };
  const Harness = () => {
    capture(useRefetchCurrentTestCases());
    return null;
  };

  act(() => createRoot(document.createElement('div')).render(createElement(Harness)));

  return () => refetch();
};

const FILTER_QUERY = {
  testCasesSearchParams: 'login',
  filterPriorities: 'HIGH',
  filterTags: 'smoke',
  filterRequirements: 'REQ-1',
  filterSearch: 'checkout',
};

describe('useRefetchCurrentTestCases', () => {
  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    mockDispatch.mockClear();
    mockUpdateUrl.mockClear();
    mockQuery = { offset: '20', limit: '20', ...FILTER_QUERY };
    mockUrlFolderId = '';
    mockIsSingleItemOnTheLastPage = false;
  });

  test('keeps the applied search and filters when refetching all test cases', () => {
    renderRefetch()();

    expect(mockDispatch).toHaveBeenCalledWith({
      type: 'ALL',
      payload: { offset: 20, limit: 20, ...FILTER_QUERY },
    });
  });

  test('keeps the applied search and filters when refetching the folder test cases', () => {
    mockUrlFolderId = '4';

    renderRefetch()();

    expect(mockDispatch).toHaveBeenCalledWith({
      type: 'BY_FOLDER',
      payload: { folderId: 4, offset: 20, limit: 20, ...FILTER_QUERY },
    });
  });

  test('opens the previous page instead of refetching when the last item of the page is gone', () => {
    mockIsSingleItemOnTheLastPage = true;

    renderRefetch()();

    expect(mockUpdateUrl).toHaveBeenCalled();
    expect(mockDispatch).not.toHaveBeenCalled();
  });
});
