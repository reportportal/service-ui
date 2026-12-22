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

import { joinNameWithSuffix } from 'common/utils/getNextDuplicateName';

import { FOLDER_NAME_MAX_LENGTH } from '../testCaseFolders/modals/constants';

const DUPLICATE_NUMBER_PATTERN = / \(\d+\)$/;

export const getSiblingFoldersInParent = <T extends { id: number; parentFolderId?: number | null }>(
  allFolders: T[],
  targetParentFolderId: number | null | undefined,
  excludeFolderId?: number,
): T[] => {
  return allFolders.filter(
    (folder) =>
      (folder.parentFolderId ?? null) === (targetParentFolderId ?? null) &&
      (excludeFolderId == null || folder.id !== excludeFolderId),
  );
};

// Suggests "Name (1)", "Name (2)", ... skipping the names already taken by the siblings.
// The base name is cut so the whole name fits maxLength, and the uniqueness is checked
// on the cut name, otherwise the server appends its own suffix and the limit is broken.
export const generateUniqueFolderName = (
  baseName: string,
  existingFolders: Array<{ name: string }>,
  maxLength: number = FOLDER_NAME_MAX_LENGTH,
): string => {
  const nameWithoutNumber = baseName.replace(DUPLICATE_NUMBER_PATTERN, '');
  const existingNames = new Set(existingFolders.map(({ name }) => name));
  let counter = 1;
  let newName = joinNameWithSuffix(nameWithoutNumber, ` (${counter})`, maxLength);

  while (existingNames.has(newName)) {
    counter += 1;
    newName = joinNameWithSuffix(nameWithoutNumber, ` (${counter})`, maxLength);
  }

  return newName;
};
