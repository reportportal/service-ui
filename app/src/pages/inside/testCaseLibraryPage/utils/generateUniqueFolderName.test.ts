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
import { FOLDER_NAME_MAX_LENGTH } from '../testCaseFolders/modals/constants';
import { generateUniqueFolderName, getSiblingFoldersInParent } from './generateUniqueFolderName';

const NAME_48 = 'AbcdefghijAbcdefghijAbcdefghijAbcdefghijAbcdefgh';

describe('generateUniqueFolderName', () => {
  test('adds the suffix to a short name', () => {
    expect(generateUniqueFolderName('Folder A', [])).toBe('Folder A (1)');
  });

  test('keeps a name that fits the limit with the suffix', () => {
    const name = 'a'.repeat(FOLDER_NAME_MAX_LENGTH - 4);

    expect(generateUniqueFolderName(name, [])).toBe(`${name} (1)`);
  });

  test('cuts a 48-symbol name so the result fits 48 symbols', () => {
    const result = generateUniqueFolderName(NAME_48, [{ name: NAME_48 }]);

    expect(result).toBe('AbcdefghijAbcdefghijAbcdefghijAbcdefghijAbcd (1)');
    expect(result).toHaveLength(FOLDER_NAME_MAX_LENGTH);
  });

  test('cuts a name longer than the limit', () => {
    expect(generateUniqueFolderName('x'.repeat(60), [])).toHaveLength(FOLDER_NAME_MAX_LENGTH);
  });

  test('takes the next free number when the copy already exists', () => {
    expect(
      generateUniqueFolderName('Folder A', [{ name: 'Folder A' }, { name: 'Folder A (1)' }]),
    ).toBe('Folder A (2)');
  });

  test('proposes the next free name when a copy "(1)" is duplicated', () => {
    const copy = 'AbcdefghijAbcdefghijAbcdefghijAbcdefghijAbcd (1)';
    const result = generateUniqueFolderName(copy, [{ name: NAME_48 }, { name: copy }]);

    expect(result).toBe('AbcdefghijAbcdefghijAbcdefghijAbcdefghijAbcd (2)');
    expect(result).toHaveLength(FOLDER_NAME_MAX_LENGTH);
  });

  test('checks the uniqueness on the cut name', () => {
    const otherName = `${NAME_48.slice(0, 44)}Zzzz`;
    const siblings = [
      { name: NAME_48 },
      { name: otherName },
      { name: 'AbcdefghijAbcdefghijAbcdefghijAbcdefghijAbcd (1)' },
    ];

    const result = generateUniqueFolderName(otherName, siblings);

    expect(result).toBe('AbcdefghijAbcdefghijAbcdefghijAbcdefghijAbcd (2)');
    expect(result).toHaveLength(FOLDER_NAME_MAX_LENGTH);
  });

  test('cuts one more symbol when the number gets two digits', () => {
    const siblings = Array.from({ length: 9 }, (_, i) => ({
      name: `AbcdefghijAbcdefghijAbcdefghijAbcdefghijAbcd (${i + 1})`,
    }));

    const result = generateUniqueFolderName(NAME_48, siblings);

    expect(result).toBe('AbcdefghijAbcdefghijAbcdefghijAbcdefghijAbc (10)');
    expect(result).toHaveLength(FOLDER_NAME_MAX_LENGTH);
  });
});

describe('getSiblingFoldersInParent', () => {
  const folders: Array<{ id: number; parentFolderId?: number | null; name: string }> = [
    { id: 1, parentFolderId: null, name: 'Root A' },
    { id: 2, parentFolderId: 1, name: 'Child' },
    { id: 3, name: 'Root B' },
  ];

  test('returns the root folders, also when the parent id is not set', () => {
    expect(getSiblingFoldersInParent(folders, null).map(({ id }) => id)).toEqual([1, 3]);
  });

  test('returns the children of a folder', () => {
    expect(getSiblingFoldersInParent(folders, 1).map(({ id }) => id)).toEqual([2]);
  });
});
