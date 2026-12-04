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
import type { Folder } from 'controllers/testCase/types';

import { fetchAllTestPlanFolders } from './fetchAllTestPlanFolders';

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: jest.fn(),
}));

const mockedFetch = fetch as unknown as jest.Mock;

const PAGE_SIZE = 1000;

const makeFolders = (count: number, countOfTestCases = 1): Folder[] =>
  Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: `Folder ${index + 1}`,
    parentFolderId: index === 0 ? null : 1,
    countOfTestCases,
  }));

const getParam = (url: string, name: string) => new URL(url, 'http://host').searchParams.get(name);

/** Serves the folders as the API does: pages of `limit` from `offset`, plus the given parents on every page. */
const serveFolders = (folders: Folder[], paddedParents: Folder[] = []) => {
  mockedFetch.mockImplementation((url: string) => {
    const offset = Number(getParam(url, 'offset'));
    const limit = Number(getParam(url, 'limit'));

    return Promise.resolve({
      content: [...folders.slice(offset, offset + limit), ...paddedParents],
      page: {
        number: offset / limit + 1,
        size: limit,
        totalElements: folders.length,
        totalPages: Math.ceil(folders.length / limit),
      },
    });
  });
};

const requestedUrls = () => mockedFetch.mock.calls.map(([url]) => url as string);

describe('fetchAllTestPlanFolders', () => {
  beforeEach(() => {
    mockedFetch.mockReset();
  });

  it('loads more than 100 folders of a plan, asking for an explicit page size', async () => {
    const folders = makeFolders(145);
    serveFolders(folders);

    const result = await fetchAllTestPlanFolders({ projectKey: 'demo', testPlanId: 72 });

    expect(result.content).toHaveLength(145);
    expect(result.page.totalElements).toBe(145);
    expect(requestedUrls()).toHaveLength(1);

    const [url] = requestedUrls();

    expect(url).toContain('/project/demo/tms/folder?');
    expect(getParam(url, 'filter.eq.testPlanId')).toBe('72');
    expect(getParam(url, 'offset')).toBe('0');
    expect(getParam(url, 'limit')).toBe(String(PAGE_SIZE));
  });

  it('loads every page and joins them when the plan has more folders than one page', async () => {
    const folders = makeFolders(2500);
    serveFolders(folders);

    const result = await fetchAllTestPlanFolders({ projectKey: 'demo', testPlanId: 72 });

    expect(requestedUrls().map((url) => getParam(url, 'offset'))).toEqual(['0', '1000', '2000']);
    expect(requestedUrls().every((url) => getParam(url, 'filter.eq.testPlanId') === '72')).toBe(
      true,
    );
    expect(result.content).toHaveLength(2500);
    expect(result.content.map(({ id }) => id)).toEqual(folders.map(({ id }) => id));
  });

  it('keeps one entry per folder when the API repeats parents on every page', async () => {
    // Folder 2500 holds test cases of the plan and comes on the third page; the API also adds it to every
    // page as a parent with 0 test cases, so the entry with the test cases must win.
    const folders = makeFolders(2500);
    const parent = { ...folders[2499], countOfTestCases: 0 };
    serveFolders(folders, [parent]);

    const result = await fetchAllTestPlanFolders({ projectKey: 'demo', testPlanId: 72 });

    expect(result.content).toHaveLength(2500);
    expect(new Set(result.content.map(({ id }) => id)).size).toBe(2500);
    expect(result.content.find(({ id }) => id === 2500)?.countOfTestCases).toBe(1);
  });

  it('fails when one of the pages fails, instead of returning an incomplete list', async () => {
    const folders = makeFolders(2500);
    serveFolders(folders);
    const error = new Error('Internal server error');
    const serve = mockedFetch.getMockImplementation() as (url: string) => Promise<unknown>;
    mockedFetch.mockImplementation((url: string) =>
      getParam(url, 'offset') === '1000' ? Promise.reject(error) : serve(url),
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
    mockedFetch.mock.calls.forEach(([, options]) => {
      expect((options as { signal?: AbortSignal }).signal).toBe(controller.signal);
    });
  });
});
