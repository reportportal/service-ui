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
import { push } from 'redux-first-router';

import { useShowFirstPage } from './useShowFirstPage';

const mockDispatch = jest.fn();
let mockQuery: Record<string, string> = {};

jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: (selector: () => unknown) => selector(),
}));

jest.mock('redux-first-router', () => ({ push: jest.fn() }));

jest.mock('controllers/pages', () => ({
  locationQuerySelector: () => mockQuery,
  payloadSelector: () => ({ testCasePageRoute: 'folder/4' }),
  urlFolderIdSelector: () => '4',
  urlOrganizationSlugSelector: () => 'org',
  urlProjectSlugSelector: () => 'project',
}));

jest.mock('controllers/testCase', () => ({
  getTestCaseByFolderIdAction: (payload: unknown) => ({ type: 'BY_FOLDER', payload }),
  getAllTestCasesAction: (payload: unknown) => ({ type: 'ALL', payload }),
  testCasesPageSelector: () => ({ number: 3, size: 20, totalPages: 3, totalElements: 41 }),
}));

const renderShowFirstPage = () => {
  let showFirstPage = () => {};
  const capture = (callback: () => void) => {
    showFirstPage = callback;
  };
  const Harness = () => {
    capture(useShowFirstPage());
    return null;
  };

  act(() => createRoot(document.createElement('div')).render(createElement(Harness)));

  return () => showFirstPage();
};

describe('useShowFirstPage', () => {
  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    mockDispatch.mockClear();
    (push as jest.Mock).mockClear();
  });

  test('moves to the first page through the URL when another page is open', () => {
    mockQuery = { offset: '40', limit: '20', testCasesSearchParams: 'login' };

    renderShowFirstPage()();

    expect(push).toHaveBeenCalledWith(
      '/organizations/org/projects/project/testLibrary/folder/4?offset=0&limit=20&testCasesSearchParams=login',
    );
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  test('reloads the first page with the search and the filters when it is open', () => {
    mockQuery = {
      testCasesSearchParams: 'login',
      filterPriorities: 'high',
      filterRequirements: 'REQ-1',
      filterSearch: 'name:login',
    };

    renderShowFirstPage()();

    expect(push).not.toHaveBeenCalled();
    expect(mockDispatch).toHaveBeenCalledWith({
      type: 'BY_FOLDER',
      payload: {
        folderId: 4,
        offset: 0,
        limit: 20,
        testCasesSearchParams: 'login',
        filterPriorities: 'high',
        filterTags: undefined,
        filterRequirements: 'REQ-1',
        filterSearch: 'name:login',
      },
    });
  });
});
