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

import { FolderTestCases } from '../testLibraryPanelContext';

// Loaded test cases that an add request covered: the listed test cases and every loaded test case of
// the added folders (the dropped folders and their subfolders).
export const getAddedTestCaseIds = (
  testCasesMap: Map<number, FolderTestCases>,
  testCaseIds: number[],
  addedFolderIds: Set<number>,
): Set<number> => {
  const addedIds = new Set(testCaseIds);

  addedFolderIds.forEach((folderId) => {
    testCasesMap.get(folderId)?.testCases.forEach(({ id }) => addedIds.add(id));
  });

  return addedIds;
};

// Shows the added test cases as added in the panel, which stays open after Add.
export const markTestCasesAdded = (
  testCasesMap: Map<number, FolderTestCases>,
  addedIds: Set<number>,
): Map<number, FolderTestCases> =>
  new Map(
    Array.from(testCasesMap, ([folderId, entry]) => {
      const newlyAddedIds = entry.testCases
        .map(({ id }) => id)
        .filter((id) => addedIds.has(id) && !entry.addedToTestPlanIds?.has(id));

      if (newlyAddedIds.length === 0) {
        return [folderId, entry];
      }

      return [
        folderId,
        {
          ...entry,
          addedToTestPlanIds: new Set([...(entry.addedToTestPlanIds ?? []), ...newlyAddedIds]),
        },
      ];
    }),
  );
