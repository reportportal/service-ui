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

import { useCallback } from 'react';

import { TransformedFolder } from 'controllers/testCase';
import type { BatchAddTestCasesRQ } from 'controllers/testPlan/types';

import { NumberSet, SetState } from '../testLibraryPanelContext';
import type { SearchTree } from '../utils/buildSearchTree';
import { addToSet, removeFromSet } from '../utils';

interface UseSearchFolderSelectionParams {
  tree: SearchTree | null;
  setSelectedTestCasesIds: SetState<NumberSet>;
  batchSelectFolder: (folder: TransformedFolder) => Promise<void>;
  batchDeselectFolder: (folder: TransformedFolder) => void;
}

export const getVisibleTestCaseIds = (tree: SearchTree, folderId: number): number[] => {
  const entry = tree.testCasesMap.get(folderId);

  return (entry?.testCases ?? [])
    .filter(({ id }) => !entry?.addedToTestPlanIds?.has(id))
    .map(({ id }) => id);
};

/**
 * What dropped folders add to the plan. A folder shown whole goes as a folder id: the server adds
 * its subtree, so nothing is downloaded. During a search, a folder kept only for its matches adds
 * the matching test cases it shows, and its subfolders the same way.
 */
export const getFolderAddRequest = (
  tree: SearchTree | null,
  folders: TransformedFolder[],
): BatchAddTestCasesRQ => {
  const testCaseIds: number[] = [];
  const folderIds: number[] = [];
  const collect = (node: TransformedFolder) => {
    if (!tree?.partialFolderIds.has(node.id)) {
      folderIds.push(node.id);

      return;
    }

    testCaseIds.push(...getVisibleTestCaseIds(tree, node.id));
    node.folders.forEach(collect);
  };

  folders.forEach(collect);

  return {
    ...(testCaseIds.length > 0 && { testCaseIds }),
    ...(folderIds.length > 0 && { folderIds }),
  };
};

/**
 * During a search a folder checkbox (and a folder drag) covers only what the folder shows:
 * the matching test cases of the folders kept for a match, and the whole content of
 * the folders whose own name matches (EPMRPP-116273).
 */
export const useSearchFolderSelection = ({
  tree,
  setSelectedTestCasesIds,
  batchSelectFolder,
  batchDeselectFolder,
}: UseSearchFolderSelectionParams) => {
  const selectFolder = useCallback(
    async (folder: TransformedFolder): Promise<void> => {
      const select = async (node: TransformedFolder): Promise<void> => {
        if (!tree?.partialFolderIds.has(node.id)) {
          await batchSelectFolder(node);

          return;
        }

        addToSet({ setter: setSelectedTestCasesIds, ids: getVisibleTestCaseIds(tree, node.id) });
        await Promise.all(node.folders.map(select));
      };

      await select(folder);
    },
    [tree, batchSelectFolder, setSelectedTestCasesIds],
  );

  const deselectFolder = useCallback(
    (folder: TransformedFolder): void => {
      const deselect = (node: TransformedFolder): void => {
        if (!tree?.partialFolderIds.has(node.id)) {
          batchDeselectFolder(node);

          return;
        }

        removeFromSet({
          setter: setSelectedTestCasesIds,
          ids: getVisibleTestCaseIds(tree, node.id),
        });
        node.folders.forEach(deselect);
      };

      deselect(folder);
    },
    [tree, batchDeselectFolder, setSelectedTestCasesIds],
  );

  const getFolderAddRequestOfTree = useCallback(
    (folders: TransformedFolder[]) => getFolderAddRequest(tree, folders),
    [tree],
  );

  return {
    batchSelectFolder: selectFolder,
    batchDeselectFolder: deselectFolder,
    getFolderAddRequest: getFolderAddRequestOfTree,
  };
};
