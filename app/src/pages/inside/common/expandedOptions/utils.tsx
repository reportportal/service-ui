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

import { isEmpty } from 'es-toolkit/compat';
import { TreeDragItem, TreeDropPosition } from '@reportportal/ui-kit/common';

import { getParentFoldersIds } from 'common/utils/folderUtils';
import { TransformedFolder } from 'controllers/testCase';
import { ExtendedTestCase } from 'types/testCase';

import type { TestCaseFolderActionCallback } from './types';

export const hasMatchInTree = (folder: TransformedFolder, query: string): boolean => {
  if (!query) return true;

  const lowerQuery = query.toLowerCase().trim();
  if (folder?.name?.toLowerCase().includes(lowerQuery)) {
    return true;
  }

  return (folder?.folders ?? []).some((child) => hasMatchInTree(child, lowerQuery));
};

export const hasChildMatch = (folder: TransformedFolder, query: string): boolean => {
  if (!query) return false;

  const lowerQuery = query.toLowerCase().trim();
  return (folder?.folders ?? []).some((child) => hasMatchInTree(child, lowerQuery));
};

export const collectFoldersToExpand = (
  folders: TransformedFolder[],
  query: string,
  result: number[] = [],
): number[] => {
  if (!query) return result;

  folders.forEach((folder) => {
    const childrenMatch = hasChildMatch(folder, query);

    if (childrenMatch) {
      result.push(folder.id);
    }

    if (!isEmpty(folder.folders)) {
      collectFoldersToExpand(folder.folders, query, result);
    }
  });

  return result;
};

export const getExpandableFolderIds = (
  folders: TransformedFolder[],
  result: number[] = [],
): number[] => {
  folders.forEach((folder) => {
    if (!isEmpty(folder.folders)) {
      result.push(folder.id);

      getExpandableFolderIds(folder.folders, result);
    }
  });

  return result;
};

/**
 * Returns a copy of the folder tree with every counter set to 0.
 * Used when a search or filter matches nothing: the tree stays and shows the filtered counts.
 */
export const resetFolderTestsCount = (folders: TransformedFolder[]): TransformedFolder[] =>
  folders.map((folder) => ({
    ...folder,
    testsCount: 0,
    folders: resetFolderTestsCount(folder.folders ?? []),
  }));

interface GetHiddenActiveFolderIndicatorIdParams {
  folders: TransformedFolder[];
  activeFolderId: number | null;
  expandedIds: number[];
}

const flattenFolderTree = (folders: TransformedFolder[]): TransformedFolder[] => {
  const result: TransformedFolder[] = [];

  const getFoldersRecursively = (list: TransformedFolder[]) => {
    list.forEach((folder) => {
      result.push(folder);
      getFoldersRecursively(folder.folders ?? []);
    });
  };

  getFoldersRecursively(folders);

  return result;
};

export const getHiddenActiveFolderIndicatorId = ({
  folders,
  activeFolderId,
  expandedIds,
}: GetHiddenActiveFolderIndicatorIdParams): number | null => {
  if (activeFolderId === null) {
    return null;
  }

  const ancestorIds = getParentFoldersIds(activeFolderId, flattenFolderTree(folders)).slice(1);
  const expandedSet = new Set(expandedIds);

  return [...ancestorIds].reverse().find((id) => !expandedSet.has(id)) ?? null;
};

// Test cases of a dropped block that are not in the target folder yet
export const getTestCasesOutsideFolder = (
  testCases: ExtendedTestCase[],
  targetFolderId: number,
): ExtendedTestCase[] => testCases.filter(({ testFolder }) => testFolder?.id !== targetFolderId);

export const createTestCaseDropHandler = (action: TestCaseFolderActionCallback | undefined) => {
  return (draggedItem: TreeDragItem, targetId: string | number, _position: TreeDropPosition) => {
    const item = draggedItem as TreeDragItem & {
      testCase?: ExtendedTestCase;
      testCases?: ExtendedTestCase[];
      onMoved?: (movedTestCaseIds: number[]) => void;
    };
    if (item.testCase && action) {
      void action(item.testCase, Number(targetId), {
        testCases: item.testCases,
        onMoved: item.onMoved,
      });
    }
  };
};

/** Total test cases of every folder together with all its subfolders, by folder id. */
export const getSubfolderTotalsById = (folders: TransformedFolder[]): Map<number, number> => {
  const totals = new Map<number, number>();

  const collectTotal = (folder: TransformedFolder): number => {
    const total = (folder.folders ?? []).reduce(
      (sum, subfolder) => sum + collectTotal(subfolder),
      folder.testsCount || 0,
    );

    totals.set(folder.id, total);

    return total;
  };

  folders.forEach(collectTotal);

  return totals;
};
