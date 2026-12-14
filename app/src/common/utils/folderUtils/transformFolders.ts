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

import { isEmpty, isNil } from 'es-toolkit/compat';

export interface BaseFolder {
  id: number;
  name: string;
  description?: string;
  countOfTestCases?: number;
  parentFolderId?: number | null;
  index?: number;
}

export interface TransformedFolder {
  id: number;
  name: string;
  description?: string;
  testsCount: number;
  parentFolderId: number | null;
  index?: number;
  folders: TransformedFolder[];
}

/**
 * Transforms a flat list of folders into a hierarchical structure for display
 * This is a shared utility used across test cases, test plans, and manual launches
 */
export const transformFoldersToDisplay = (folders: BaseFolder[]): TransformedFolder[] => {
  if (isEmpty(folders)) {
    return [];
  }

  const folderMap = new Map<number | null, TransformedFolder>();

  folderMap.set(null, { id: 0, name: '', testsCount: 0, parentFolderId: null, folders: [] });

  folders.forEach((folder) => {
    folderMap.set(folder.id, {
      name: folder.name,
      testsCount: folder.countOfTestCases || 0,
      description: folder.description,
      id: folder.id,
      parentFolderId: folder.parentFolderId ?? null,
      index: folder.index,
      folders: [],
    });
  });

  folders.forEach((folder) => {
    const transformedFolder = folderMap.get(folder.id);
    if (!transformedFolder) return;

    const parentFolder = folderMap.get(folder.parentFolderId ?? null) || folderMap.get(null);

    if (parentFolder) {
      parentFolder.folders.push(transformedFolder);
    }
  });

  const sortFolders = (folders: TransformedFolder[]): TransformedFolder[] => {
    const sortedFolders = [...folders];
    sortedFolders.sort((a, b) => {
      if (!isNil(a.index) && !isNil(b.index)) {
        return a.index - b.index;
      }

      if (!isNil(a.index)) return -1;

      if (!isNil(b.index)) return 1;

      return 0;
    });

    return sortedFolders.map((folder) => ({
      ...folder,
      folders: sortFolders(folder.folders),
    }));
  };

  const rootFolders = folderMap.get(null)?.folders || [];
  return sortFolders(rootFolders);
};

/**
 * Collects every folder id in a transformed folder tree (depth-first).
 */
export const collectAllTransformedFolderIds = (folders: TransformedFolder[]): number[] => {
  const ids: number[] = [];

  const traverse = (list: TransformedFolder[]) => {
    list.forEach((folder) => {
      ids.push(folder.id);

      if (!isEmpty(folder.folders)) {
        traverse(folder.folders);
      }
    });
  };

  traverse(folders);

  return ids;
};

/**
 * Recursively collects all folder IDs that should be deleted when a folder is deleted
 * (including all subfolders)
 */
const groupChildIdsByParentId = (folders: BaseFolder[]): Map<number, number[]> => {
  const childIdsByParentId = new Map<number, number[]>();

  folders.forEach(({ id, parentFolderId }) => {
    if (isNil(parentFolderId)) {
      return;
    }

    const childIds = childIdsByParentId.get(parentFolderId);

    if (childIds) {
      childIds.push(id);
    } else {
      childIdsByParentId.set(parentFolderId, [id]);
    }
  });

  return childIdsByParentId;
};

export const getAllFolderIdsToDelete = (targetId: number, folderList: BaseFolder[]): number[] => {
  const idsToDelete: number[] = [];
  const childIdsByParentId = groupChildIdsByParentId(folderList);

  const collectIds = (id: number) => {
    idsToDelete.push(id);

    childIdsByParentId.get(id)?.forEach(collectIds);
  };

  collectIds(targetId);

  return idsToDelete;
};

export const filterEmptyFolders = (folders: TransformedFolder[]): TransformedFolder[] => {
  const hasContent = (folder: TransformedFolder): boolean => {
    return folder.testsCount > 0 || folder.folders?.some(hasContent);
  };

  const filterRecursive = (folders: TransformedFolder[]): TransformedFolder[] => {
    return folders.filter(hasContent).map((folder) => ({
      ...folder,
      folders: filterRecursive(folder.folders),
    }));
  };

  return filterRecursive(folders);
};

/**
 * Recursively collects all subfolder IDs for a given folder
 */
export const getAllSubfolderIds = (folderId: number, folders: BaseFolder[]): number[] => {
  const subfolderIds: number[] = [folderId];
  const childIdsByParentId = groupChildIdsByParentId(folders);

  const collectSubfolderIds = (parentId: number) => {
    childIdsByParentId.get(parentId)?.forEach((childId) => {
      subfolderIds.push(childId);
      collectSubfolderIds(childId);
    });
  };

  collectSubfolderIds(folderId);

  return subfolderIds;
};

interface FolderWithTestsCount {
  testsCount?: number;
  folders?: FolderWithTestsCount[];
}

/**
 * Test cases in the given folders of a transformed tree and all their subfolders
 * (testsCount is per folder).
 */
export const countFolderTestCases = (folders: FolderWithTestsCount[]): number =>
  folders.reduce(
    (total, folder) =>
      total + (folder.testsCount || 0) + countFolderTestCases(folder.folders ?? []),
    0,
  );

/**
 * Test cases in the given folders and all their subfolders, read from the flat folder list
 * (countOfTestCases is per folder): 0 when the list is not loaded.
 */
export const countSubtreeTestCases = (folderIds: number[], folders: BaseFolder[]): number => {
  const subtreeIds = new Set(
    folderIds.flatMap((folderId) => getAllSubfolderIds(folderId, folders)),
  );

  return folders
    .filter(({ id }) => subtreeIds.has(id))
    .reduce((total, { countOfTestCases }) => total + (countOfTestCases || 0), 0);
};

export const getParentFolders = <T extends BaseFolder>(folderId: number, folders: T[]) => {
  if (isEmpty(folders)) {
    return [];
  }

  const folderMap = new Map<number, T>(folders.map((folder) => [folder.id, folder]));
  const iteratedFolders = new Set<number>();

  const getParentFolder = (id: number | null | undefined): T[] => {
    if (id === null || id === undefined || iteratedFolders.has(id)) {
      return [];
    }

    iteratedFolders.add(id);

    const folder = folderMap.get(id);

    if (!folder) {
      return [];
    }

    return [folder, ...getParentFolder(folder.parentFolderId)];
  };

  return getParentFolder(folderId);
};

export const getParentFoldersIds = <T extends BaseFolder>(folderId: number, folders: T[]) =>
  getParentFolders(folderId, folders).map((folder) => folder.id);
