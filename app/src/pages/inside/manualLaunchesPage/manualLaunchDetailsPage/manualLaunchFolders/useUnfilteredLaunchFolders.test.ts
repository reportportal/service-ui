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

import { fetch } from 'common/utils';

import { fetchAllLaunchFolders } from './useUnfilteredLaunchFolders';

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: jest.fn(),
}));

const fetchMock = fetch as unknown as jest.Mock;

const folder = (id: number) => ({ id, name: `F${id}`, countOfTestCases: 1, parentFolderId: null });

describe('fetchAllLaunchFolders', () => {
  beforeEach(() => fetchMock.mockReset());

  test('requests the launch folders without filters and reads every page', async () => {
    fetchMock
      .mockResolvedValueOnce({ content: [folder(1)], page: { totalElements: 1001 } })
      .mockResolvedValueOnce({ content: [folder(2)], page: { totalElements: 1001 } });

    const folders = await fetchAllLaunchFolders('prj', 7, new AbortController().signal);

    expect(folders.map(({ id }) => id)).toEqual([1, 2]);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const [firstUrl] = fetchMock.mock.calls[0] as [string];
    const [secondUrl] = fetchMock.mock.calls[1] as [string];

    expect(firstUrl).toContain('/launch/manual/7/folder');
    expect(firstUrl).toContain('offset=0');
    expect(firstUrl).not.toContain('filter.');
    expect(secondUrl).toContain('offset=1000');
  });

  test('stops after the first page when it holds every folder', async () => {
    fetchMock.mockResolvedValueOnce({ content: [folder(1)], page: { totalElements: 1 } });

    await fetchAllLaunchFolders('prj', 7, new AbortController().signal);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
