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

import { groupBy } from 'es-toolkit';

import { TransformedFolder } from 'controllers/testCase';
import { TestCase } from 'types/testCase';

import type { FolderTestCases } from '../testLibraryPanelContext';
import { getFolderCacheEntry } from './getFolderCacheEntry';

export interface SearchTree {
  /** Folders to show: matching folders with their whole content, and the folders on the way to a match. */
  folders: TransformedFolder[];
  /**
   * Folders kept only because something inside matches. They show only the matching test cases
   * (taken from `testCasesMap`) and the subfolders that lead to a match.
   */
  partialFolderIds: Set<number>;
  /** Matching test cases of the partial folders, with the ones already in the Test Plan. */
  testCasesMap: Map<number, FolderTestCases>;
  /** Test cases already in the Test Plan per partial folder (for "Hide added"). */
  testPlanCountByFolderId: Map<number, number>;
  /** Folders expanded when the results appear: every folder that contains a match. */
  expandedIds: Set<number>;
}

export const isNameMatch = (name: string, query: string): boolean =>
  name.toLowerCase().includes(query.trim().toLowerCase());

interface BuildSearchTreeParams {
  folders: TransformedFolder[];
  query: string;
  matchedTestCases: TestCase[];
  testPlanTestCaseIds: Set<number>;
}

/**
 * Builds the side panel tree for a search: only folders and test cases whose names contain
 * the query, with their parent folders (EPMRPP-116273).
 */
export const buildSearchTree = ({
  folders,
  query,
  matchedTestCases,
  testPlanTestCaseIds,
}: BuildSearchTreeParams): SearchTree => {
  const matchesByFolderId = groupBy(matchedTestCases, (testCase) => testCase.testFolder.id);
  const partialFolderIds = new Set<number>();
  const testCasesMap = new Map<number, FolderTestCases>();
  const testPlanCountByFolderId = new Map<number, number>();
  const expandedIds = new Set<number>();

  const hasMatchInside = (folder: TransformedFolder): boolean =>
    Boolean(matchesByFolderId[folder.id]) ||
    folder.folders.some((child) => isNameMatch(child.name, query) || hasMatchInside(child));

  const collectExpandedInMatchedFolder = (folder: TransformedFolder) => {
    if (hasMatchInside(folder)) {
      expandedIds.add(folder.id);
    }

    folder.folders.forEach(collectExpandedInMatchedFolder);
  };

  const buildFolder = (folder: TransformedFolder): TransformedFolder | null => {
    if (isNameMatch(folder.name, query)) {
      collectExpandedInMatchedFolder(folder);

      return folder;
    }

    const childFolders = folder.folders
      .map(buildFolder)
      .filter((child): child is TransformedFolder => child !== null);
    const folderMatches = matchesByFolderId[folder.id] ?? [];

    if (childFolders.length === 0 && folderMatches.length === 0) {
      return null;
    }

    const cacheEntry = getFolderCacheEntry(folderMatches, testPlanTestCaseIds);

    partialFolderIds.add(folder.id);
    expandedIds.add(folder.id);
    testCasesMap.set(folder.id, cacheEntry);
    testPlanCountByFolderId.set(folder.id, cacheEntry.addedToTestPlanIds?.size ?? 0);

    return { ...folder, testsCount: folderMatches.length, folders: childFolders };
  };

  const searchFolders = folders
    .map(buildFolder)
    .filter((folder): folder is TransformedFolder => folder !== null);

  return {
    folders: searchFolders,
    partialFolderIds,
    testCasesMap,
    testPlanCountByFolderId,
    expandedIds,
  };
};
