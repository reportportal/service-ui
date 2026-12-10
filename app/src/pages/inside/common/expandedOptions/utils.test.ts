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

import type { TransformedFolder } from 'controllers/testCase';

import { resetFolderTestsCount } from './utils';

describe('resetFolderTestsCount', () => {
  test('sets every counter in the tree to 0 and keeps the structure', () => {
    const folders = [
      {
        id: 1,
        name: 'A',
        parentFolderId: null,
        testsCount: 4,
        folders: [{ id: 2, name: 'B', parentFolderId: 1, testsCount: 7, folders: [] }],
      },
      { id: 3, name: 'C', parentFolderId: null, testsCount: 0, folders: [] },
    ] as TransformedFolder[];

    const result = resetFolderTestsCount(folders);

    expect(result.map(({ id, testsCount }) => [id, testsCount])).toEqual([
      [1, 0],
      [3, 0],
    ]);
    expect(result[0].folders).toEqual([{ ...folders[0].folders[0], testsCount: 0 }]);
    expect(folders[0].testsCount).toBe(4);
  });

  test('returns an empty list for an empty tree', () => {
    expect(resetFolderTestsCount([])).toEqual([]);
  });
});
