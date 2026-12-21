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

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import type { TransformedFolder } from 'controllers/testCase';
import type { TestCase } from 'types/testCase';

import { buildSearchTree } from '../utils/buildSearchTree';
import type { NumberSet } from '../testLibraryPanelContext';
import { useSearchFolderSelection, getVisibleTestCaseIds } from './useSearchFolderSelection';

const testCase = (id: number, folderId: number) =>
  ({ id, name: `Case ${id}`, testFolder: { id: folderId } }) as unknown as TestCase;

const matchingFolder: TransformedFolder = {
  id: 3,
  name: 'Case folder',
  testsCount: 5,
  folders: [],
  parentFolderId: 1,
};
const partialChild: TransformedFolder = {
  id: 2,
  name: 'Other',
  testsCount: 4,
  folders: [],
  parentFolderId: 1,
};
const root: TransformedFolder = {
  id: 1,
  name: 'Root',
  testsCount: 0,
  folders: [partialChild, matchingFolder],
  parentFolderId: null,
};

const tree = buildSearchTree({
  folders: [root],
  query: 'case',
  matchedTestCases: [testCase(21, 2), testCase(22, 2)],
  testPlanTestCaseIds: new Set([22]),
});

type Selection = ReturnType<typeof useSearchFolderSelection>;

describe('useSearchFolderSelection', () => {
  let container: HTMLDivElement;
  let reactRoot: Root;
  let selectedIds: NumberSet;
  const captureSelection = jest.fn<void, [Selection]>();
  const setSelectedIds = (update: NumberSet | ((previous: NumberSet) => NumberSet)) => {
    selectedIds = typeof update === 'function' ? update(selectedIds) : update;
  };
  const selection = () => captureSelection.mock.calls[captureSelection.mock.calls.length - 1][0];
  const batchSelectFolder = jest.fn(() => Promise.resolve());
  const batchDeselectFolder = jest.fn();

  const Harness = ({ withTree }: { withTree: boolean }) => {
    captureSelection(
      useSearchFolderSelection({
        tree: withTree ? tree : null,
        setSelectedTestCasesIds: setSelectedIds,
        batchSelectFolder,
        batchDeselectFolder,
      }),
    );

    return null;
  };

  const renderHarness = (withTree: boolean) =>
    act(() => reactRoot.render(<Harness withTree={withTree} />));

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    jest.clearAllMocks();
    selectedIds = new Set();
    container = document.createElement('div');
    reactRoot = createRoot(container);
  });

  afterEach(() => {
    act(() => reactRoot.unmount());
  });

  test('a folder kept for its matches selects only the visible test cases that are not added', async () => {
    renderHarness(true);

    await act(() => selection().batchSelectFolder(tree.folders[0]));

    expect(selectedIds).toEqual(new Set([21]));
    expect(batchSelectFolder).toHaveBeenCalledTimes(1);
    expect(batchSelectFolder).toHaveBeenCalledWith(matchingFolder);
  });

  test('deselects the same test cases and the whole content of matching folders', () => {
    renderHarness(true);
    selectedIds = new Set([21, 99]);

    act(() => selection().batchDeselectFolder(tree.folders[0]));

    expect(selectedIds).toEqual(new Set([99]));
    expect(batchDeselectFolder).toHaveBeenCalledWith(matchingFolder);
  });

  test('a dragged folder carries only what it shows: matching test cases and whole folders', () => {
    renderHarness(true);

    expect(selection().getFolderAddRequest([tree.folders[0]])).toEqual({
      testCaseIds: [21],
      folderIds: [matchingFolder.id],
    });
  });

  test('without a search a dragged folder goes as its folder id', () => {
    renderHarness(false);

    expect(selection().getFolderAddRequest([root])).toEqual({ folderIds: [root.id] });
  });

  test('without a search the library selection is used as is', async () => {
    renderHarness(false);

    await act(() => selection().batchSelectFolder(root));

    expect(batchSelectFolder).toHaveBeenCalledWith(root);
    expect(selectedIds.size).toBe(0);
  });

  test('getVisibleTestCaseIds skips test cases already in the Test Plan', () => {
    expect(getVisibleTestCaseIds(tree, 2)).toEqual([21]);
  });
});
