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

import { fetchAllFolders } from './fetchAllFolders';

const mockFetch = jest.fn();

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: (...args: unknown[]) => mockFetch(...args) as unknown,
}));

type FetchCall = [string, { method: string; data: Record<string, unknown> }];

const page = (ids: number[], totalCount: number) => ({
  items: ids.map((id) => ({ id, name: `Folder ${id}`, count_of_test_cases: id })),
  total_count: totalCount,
});

describe('fetchAllFolders', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  test('posts the filters as search criteria instead of query params', async () => {
    mockFetch.mockResolvedValue(page([], 0));

    await fetchAllFolders({
      projectKey: 'demo',
      filters: {
        'filter.eq.testPlanId': 7,
        'filter.cnt.testCaseName': 'login',
        'filter.in.testCasePriority': 'HIGH,LOW',
        'filter.has.testCaseAttributeKey': 'smoke,api',
      },
    });

    const [url, params] = mockFetch.mock.calls[0] as FetchCall;
    expect(url).toBe('../api/projects/demo/test-folders/searches');
    expect(params.method).toBe('post');
    expect(params.data).toEqual({
      offset: 0,
      limit: 1000,
      sort: 'id',
      order: 'ASC',
      search_criteria: [
        { filter_key: 'test_plan_id', operation: 'EQ', value: '7' },
        { filter_key: 'test_case_name', operation: 'CNT', value: 'login' },
        { filter_key: 'test_case_priority', operation: 'IN', value: 'HIGH,LOW' },
        { filter_key: 'test_case_attribute_keys', operation: 'HAS', value: 'smoke,api' },
      ],
    });
  });

  test('keeps a large tag filter in the request body', async () => {
    mockFetch.mockResolvedValue(page([], 0));
    const tags = Array.from({ length: 2000 }, (_, index) => `qaspace-label-${index}`).join(',');

    await fetchAllFolders({
      projectKey: 'demo',
      filters: { 'filter.has.testCaseAttributeKey': tags },
    });

    const [url, params] = mockFetch.mock.calls[0] as FetchCall;
    expect(url).not.toContain('?');
    expect(params.data.search_criteria).toEqual([
      { filter_key: 'test_case_attribute_keys', operation: 'HAS', value: tags },
    ]);
  });

  test('requests the remaining pages and maps folders to the UI shape', async () => {
    mockFetch
      .mockResolvedValueOnce({
        items: [{ id: 1, name: 'Root', count_of_test_cases: 2 }],
        total_count: 2500,
      })
      .mockResolvedValueOnce({
        items: [{ id: 2, name: 'Child', count_of_test_cases: 0, parent_folder_id: 1, index: 3 }],
        total_count: 2500,
      })
      .mockResolvedValueOnce(page([3], 2500));

    const folders = await fetchAllFolders({ projectKey: 'demo' });

    const offsets = (mockFetch.mock.calls as FetchCall[]).map(([, { data }]) => data.offset);
    expect(offsets).toEqual([0, 1000, 2000]);
    expect(folders.map(({ id }) => id)).toEqual([1, 2, 3]);
    expect(folders[0]).toMatchObject({ countOfTestCases: 2, parentFolderId: null });
    expect(folders[1]).toMatchObject({ countOfTestCases: 0, parentFolderId: 1, index: 3 });
  });

  test('pages by the limit the server applied when it lowers the requested one', async () => {
    mockFetch
      .mockResolvedValueOnce({ ...page([1], 700), limit: 300 })
      .mockResolvedValueOnce({ ...page([2], 700), limit: 300 })
      .mockResolvedValueOnce({ ...page([3], 700), limit: 300 });

    const folders = await fetchAllFolders({ projectKey: 'demo' });

    const pages = (mockFetch.mock.calls as FetchCall[]).map(([, { data }]) => [
      data.offset,
      data.limit,
    ]);
    expect(pages).toEqual([
      [0, 1000],
      [300, 300],
      [600, 300],
    ]);
    expect(folders.map(({ id }) => id)).toEqual([1, 2, 3]);
  });

  test('sends one requirement criterion per value and skips an empty list', async () => {
    mockFetch.mockResolvedValue(page([], 0));

    await fetchAllFolders({
      projectKey: 'demo',
      filters: {
        'filter.cnt.testCaseRequirement': ['EPMRPP-123492', 'jira.example.com/browse/EPMRPP-500'],
        'filter.in.testCasePriority': [],
      },
    });

    const [, params] = mockFetch.mock.calls[0] as FetchCall;
    expect(params.data.search_criteria).toEqual([
      { filter_key: 'test_case_requirement', operation: 'CNT', value: 'EPMRPP-123492' },
      {
        filter_key: 'test_case_requirement',
        operation: 'CNT',
        value: 'jira.example.com/browse/EPMRPP-500',
      },
    ]);
  });

  test('sends the search conditions and one name criterion per value', async () => {
    mockFetch.mockResolvedValue(page([], 0));

    await fetchAllFolders({
      projectKey: 'demo',
      filters: {
        'filter.cnt.testCaseName': ['api', 'payment'],
        'filter.cnt.testCaseDescription': 'smoke',
        'filter.cnt.testCasePrecondition': 'authorized',
        'filter.cnt.testCaseInstructions': 'card NUMBER',
        'filter.cnt.testCaseExpectedResult': 'PAYMENT ID',
      },
    });

    const [, params] = mockFetch.mock.calls[0] as FetchCall;
    expect(params.data.search_criteria).toEqual([
      { filter_key: 'test_case_name', operation: 'CNT', value: 'api' },
      { filter_key: 'test_case_name', operation: 'CNT', value: 'payment' },
      { filter_key: 'test_case_description', operation: 'CNT', value: 'smoke' },
      { filter_key: 'test_case_precondition', operation: 'CNT', value: 'authorized' },
      { filter_key: 'test_case_instructions', operation: 'CNT', value: 'card NUMBER' },
      { filter_key: 'test_case_expected_result', operation: 'CNT', value: 'PAYMENT ID' },
    ]);
  });

  test('rejects a filter that the search endpoint does not support', async () => {
    await expect(
      fetchAllFolders({ projectKey: 'demo', filters: { 'filter.eq.unknown': 1 } }),
    ).rejects.toThrow('filter.eq.unknown');
    expect(mockFetch).not.toHaveBeenCalled();
  });
});
