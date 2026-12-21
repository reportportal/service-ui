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

import { FOLDER_NAME_MAX_LENGTH } from '../constants';
import { getDuplicateFolderName } from './getDuplicateFolderName';

describe('getDuplicateFolderName', () => {
  test('adds the suffix to a short name', () => {
    expect(getDuplicateFolderName('Folder A')).toBe('Folder A (1)');
  });

  test('keeps a name that fits the limit with the suffix', () => {
    const name = 'a'.repeat(FOLDER_NAME_MAX_LENGTH - 4);

    expect(getDuplicateFolderName(name)).toBe(`${name} (1)`);
  });

  test('cuts a 48-symbol name so the result fits 48 symbols', () => {
    const result = getDuplicateFolderName('AbcdefghijAbcdefghijAbcdefghijAbcdefghijAbcdefgh');

    expect(result).toBe('AbcdefghijAbcdefghijAbcdefghijAbcdefghijAbcd (1)');
    expect(result).toHaveLength(FOLDER_NAME_MAX_LENGTH);
  });

  test('cuts a name longer than the limit', () => {
    expect(getDuplicateFolderName('x'.repeat(60))).toHaveLength(FOLDER_NAME_MAX_LENGTH);
  });
});
