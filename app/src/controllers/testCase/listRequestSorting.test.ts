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

import { applyMiddleware, createStore } from 'redux';
import createSagaMiddleware from 'redux-saga';
import { fetch } from 'common/utils';
import { testCaseSagas } from './sagas';
import { getAllTestCasesAction, getTestCaseByFolderIdAction } from './actionCreators';

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: jest.fn(),
}));

const mockedFetch = fetch as unknown as jest.Mock;

const USER_ID = 'user-1';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const setupStore = () => {
  const sagaMiddleware = createSagaMiddleware();
  const state = {
    project: { info: { projectKey: 'demo' } },
    user: { info: { userId: USER_ID } },
    testCase: { folders: { data: [{ id: 1, name: 'Root', parentFolderId: null }] } },
  };
  const store = createStore((s = state) => s, applyMiddleware(sagaMiddleware));
  sagaMiddleware.run(testCaseSagas);

  return store;
};

const lastRequestQuery = () => {
  const calls = mockedFetch.mock.calls as Array<[string]>;
  const [url] = calls[calls.length - 1];

  return new URLSearchParams(url.split('?')[1]);
};

const listParams = {
  offset: 0,
  limit: 20,
  testCasesSearchParams: 'login',
  filterTags: 'smoke',
  filterRequirements: 'REQ-1',
  filterSearch: JSON.stringify({ description: 'checkout' }),
};

describe('controllers/testCase/sagas: sorting of the Test Case list requests', () => {
  beforeEach(() => {
    mockedFetch.mockReset();
    mockedFetch.mockResolvedValue({ content: [], page: { totalElements: 0 } });
    localStorage.clear();
    localStorage.setItem(
      `${USER_ID}_settings`,
      JSON.stringify({ testCaseListSorting: { field: 'name', direction: 'ASC' } }),
    );
  });

  test.each([
    ['all test cases', () => getAllTestCasesAction(listParams)],
    ['a folder', () => getTestCaseByFolderIdAction({ folderId: 1, ...listParams })],
  ])('sends the saved sorting with the search and filters of %s', async (_, createAction) => {
    const store = setupStore();

    store.dispatch(createAction());
    await flush();
    const query = lastRequestQuery();

    expect(query.get('sort')).toBe('name,ASC');
    expect(query.getAll('filter.cnt.name')).toContain('login');
    expect(query.get('filter.cnt.description')).toBe('checkout');
    expect(query.get('filter.cnt.requirement')).toBe('REQ-1');
    expect(query.get('filter.has.attributeKey')).toBe('smoke');
  });
});
