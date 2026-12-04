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

import { fetchAllFolders } from 'controllers/testCase/utils/fetchAllFolders';
import type { Folder } from 'controllers/testCase/types';

import type { TestPlanFoldersDto } from '../types';

/**
 * Loads every folder of a Test Plan, page by page, so the plan tree and the subfolders list are complete
 * (the API returns 100 folders when no limit is given).
 *
 * With a filter the API also adds the parents of the folders of a page, with 0 test cases. A parent can
 * therefore come on several pages, or as such a parent on one page and as a plan folder on another: keep one
 * entry per folder, the one with the most test cases.
 */
export const fetchAllTestPlanFolders = async ({
  projectKey,
  testPlanId,
  signal,
}: {
  projectKey: string;
  testPlanId: string | number;
  signal?: AbortSignal;
}): Promise<TestPlanFoldersDto> => {
  const folders = await fetchAllFolders({
    projectKey,
    filters: { 'filter.eq.testPlanId': testPlanId },
    signal,
  });

  const folderById = new Map<number, Folder>();

  folders.forEach((folder) => {
    const known = folderById.get(folder.id);

    if (!known || folder.countOfTestCases > known.countOfTestCases) {
      folderById.set(folder.id, folder);
    }
  });

  const content = Array.from(folderById.values());

  return {
    content,
    page: { number: 1, size: content.length, totalElements: content.length, totalPages: 1 },
  };
};
