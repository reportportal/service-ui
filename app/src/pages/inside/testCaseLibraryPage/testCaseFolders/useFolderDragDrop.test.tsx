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
import { act, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { TREE_DROP_POSITIONS } from '@reportportal/ui-kit/common';
import type { Folder } from 'controllers/testCase/types';

import { FOLDER_NAME_MAX_LENGTH } from './modals/constants';
import { useFolderDragDrop } from './useFolderDragDrop';
import type { DuplicateFolderParams } from './types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const NAME_48 = 'AbcdefghijAbcdefghijAbcdefghijAbcdefghijAbcdefgh';

const createFolder = (id: number, name: string, index: number): Folder => ({
  id,
  name,
  index,
  parentFolderId: null,
  countOfTestCases: 0,
});

const dropDuplicate = (folders: Folder[], draggedId: number, targetId: number) => {
  const onDuplicate = jest.fn<void, [DuplicateFolderParams]>();
  const Probe = () => {
    const { handleDuplicateFolder } = useFolderDragDrop({
      folders,
      onMove: jest.fn(),
      onDuplicate,
    });

    useEffect(() => {
      handleDuplicateFolder(
        { id: draggedId, type: 'folder' } as never,
        targetId,
        TREE_DROP_POSITIONS.AFTER,
      );
    }, [handleDuplicateFolder]);

    return null;
  };
  const root = createRoot(document.createElement('div'));

  act(() => root.render(<Probe />));
  act(() => root.unmount());

  return onDuplicate.mock.calls[0][0].folderName;
};

describe('useFolderDragDrop duplicate', () => {
  test('keeps the name of a 48-symbol folder within 48 symbols', () => {
    const name = dropDuplicate([createFolder(1, NAME_48, 0)], 1, 1);

    expect(name).toBe('AbcdefghijAbcdefghijAbcdefghijAbcdefghijAbcd (1)');
    expect(name).toHaveLength(FOLDER_NAME_MAX_LENGTH);
  });

  test('takes the next free name when a copy "(1)" is duplicated', () => {
    const copy = 'AbcdefghijAbcdefghijAbcdefghijAbcdefghijAbcd (1)';
    const name = dropDuplicate([createFolder(1, NAME_48, 0), createFolder(2, copy, 1)], 2, 2);

    expect(name).toBe('AbcdefghijAbcdefghijAbcdefghijAbcdefghijAbcd (2)');
    expect(name).toHaveLength(FOLDER_NAME_MAX_LENGTH);
  });
});
