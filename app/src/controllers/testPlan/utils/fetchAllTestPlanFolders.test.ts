/*
 * Copyright 2025 EPAM Systems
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

import { fetch } from 'common/utils';

import { fetchAllTestPlanFolders } from './fetchAllTestPlanFolders';

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: jest.fn(),
}));

const mockedFetch = fetch as unknown as jest.Mock;

const PAGE_SIZE = 1000;

interface FolderDto {
  id: number;
  name: string;
  parent_folder_id: number | null;
  count_of_test_cases: number;
}

interface SearchRequest {
  method: string;
  signal?: AbortSignal;
  data: {
    offset: number;
    limit: number;
    search_criteria: { filter_key: string; operation: string; value: string }[];
  };
}

const makeFolders = (count: number, countOfTestCases = 1): FolderDto[] =>
  Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: `Folder ${index + 1}`,
    parent_folder_id: index === 0 ? null : 1,
    count_of_test_cases: countOfTestCases,
  }));

/** Serves the folders as the API does: pages of `limit` from `offset`, plus the given parents on every page. */
const serveFolders = (folders: FolderDto[], paddedParents: FolderDto[] = []) => {
  mockedFetch.mockImplementation((_url: string, { data }: SearchRequest) =>
    Promise.resolve({
      items: [...folders.slice(data.offset, data.offset + data.limit), ...paddedParents],
      offset: data.offset,
      limit: data.limit,
      total_count: folders.length,
    }),
  );
};

const requests = () => mockedFetch.mock.calls as [string, SearchRequest][];

describe('fetchAllTestPlanFolders', () => {
  beforeEach(() => {
    mockedFetch.mockReset();
  });

  it('loads more than 100 folders of a plan, asking for an explicit page size', async () => {
    serveFolders(makeFolders(145));

    const result = await fetchAllTestPlanFolders({ projectKey: 'demo', testPlanId: 72 });

    expect(result).toHaveLength(145);
    expect(requests()).toHaveLength(1);

    const [[url, { method, data }]] = requests();

    expect(url).toContain('/projects/demo/test-folders/searches');
    expect(method).toBe('post');
    expect(data.search_criteria).toEqual([
      { filter_key: 'test_plan_id', operation: 'EQ', value: '72' },
    ]);
    expect(data.offset).toBe(0);
    expect(data.limit).toBe(PAGE_SIZE);
  });

  it('loads every page and joins them when the plan has more folders than one page', async () => {
    const folders = makeFolders(2500);
    serveFolders(folders);

    const result = await fetchAllTestPlanFolders({ projectKey: 'demo', testPlanId: 72 });

    expect(requests().map(([, { data }]) => data.offset)).toEqual([0, 1000, 2000]);
    expect(requests().every(([, { data }]) => data.search_criteria[0]?.value === '72')).toBe(true);
    expect(result).toHaveLength(2500);
    expect(result.map(({ id }) => id)).toEqual(folders.map(({ id }) => id));
  });

  it('keeps one entry per folder when the API repeats parents on every page', async () => {
    // Folder 2500 holds test cases of the plan and comes on the third page; the API also adds it to every
    // page as a parent with 0 test cases, so the entry with the test cases must win.
    const folders = makeFolders(2500);
    const parent = { ...folders[2499], count_of_test_cases: 0 };
    serveFolders(folders, [parent]);

    const result = await fetchAllTestPlanFolders({ projectKey: 'demo', testPlanId: 72 });

    expect(result).toHaveLength(2500);
    expect(new Set(result.map(({ id }) => id)).size).toBe(2500);
    expect(result.find(({ id }) => id === 2500)?.countOfTestCases).toBe(1);
  });

  it('fails when one of the pages fails, instead of returning an incomplete list', async () => {
    serveFolders(makeFolders(2500));
    const error = new Error('Internal server error');
    const serve = mockedFetch.getMockImplementation() as (
      url: string,
      request: SearchRequest,
    ) => Promise<unknown>;
    mockedFetch.mockImplementation((url: string, request: SearchRequest) =>
      request.data.offset === 1000 ? Promise.reject(error) : serve(url, request),
    );

    await expect(fetchAllTestPlanFolders({ projectKey: 'demo', testPlanId: 72 })).rejects.toBe(
      error,
    );
  });

  it('passes the abort signal to every page request', async () => {
    serveFolders(makeFolders(2500));
    const controller = new AbortController();

    await fetchAllTestPlanFolders({
      projectKey: 'demo',
      testPlanId: 72,
      signal: controller.signal,
    });

    expect(mockedFetch).toHaveBeenCalledTimes(3);
    requests().forEach(([, { signal }]) => {
      expect(signal).toBe(controller.signal);
    });
  });
});
