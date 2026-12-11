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

import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { TestCase } from 'types/testCase';
import type { BatchAddTestCasesRQ } from 'controllers/testPlan/types';

import { useTestLibraryPanel } from './useTestLibraryPanel';

// Library tree: folder 10 (test cases 1, 2) with subfolder 11 (test case 3); folder 12 (test case 4).
const mockState = {
  testCase: {
    folders: {
      data: [
        { id: 10, name: 'A', countOfTestCases: 2, parentFolderId: null },
        { id: 11, name: 'A1', countOfTestCases: 1, parentFolderId: 10 },
        { id: 12, name: 'B', countOfTestCases: 1, parentFolderId: null },
      ],
    },
  },
  testPlan: { activeTestPlan: { id: 7, name: 'Plan' }, testPlanFolders: { content: [] } },
  project: { info: { projectKey: 'project' } },
};
const TEST_CASES_BY_FOLDER: [number, number[]][] = [
  [10, [1, 2]],
  [11, [3]],
  [12, [4]],
];

jest.mock('react-redux', () => ({
  useDispatch: () => jest.fn(),
  useSelector: (selector: (state: unknown) => unknown) => selector(mockState),
}));

jest.mock('common/hooks', () => ({
  useNotification: () => ({ showErrorNotification: jest.fn() }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type HookResult = ReturnType<typeof useTestLibraryPanel>;

describe('useTestLibraryPanel: the panel stays open after Add', () => {
  let root: Root;
  let hook: HookResult;
  let onAddTestCases: jest.Mock;

  const Probe = ({ onRender }: { onRender: (result: HookResult) => void }) => {
    onRender(
      useTestLibraryPanel({ isOpen: true, shouldHideAddedTestCases: false, onAddTestCases }),
    );
    return null;
  };

  const select = (ids: number[]) => {
    act(() => hook.actionsValue.toggleTestCasesSelection(ids));
  };

  const add = async (request: BatchAddTestCasesRQ) => {
    await act(async () => {
      await hook.addTestCases(request);
    });
  };

  const getAddedIds = () =>
    Array.from(hook.stateValue.testCasesMap.values())
      .flatMap(({ addedToTestPlanIds }) => Array.from(addedToTestPlanIds ?? []))
      .sort((a, b) => a - b);

  const getSelectedIds = () => Array.from(hook.stateValue.selectedIds).sort((a, b) => a - b);

  beforeEach(() => {
    // the server reports the test cases the plan holds after the add
    onAddTestCases = jest.fn(({ testCaseIds = [] }: BatchAddTestCasesRQ) =>
      Promise.resolve(testCaseIds),
    );
    root = createRoot(document.createElement('div'));
    act(() =>
      root.render(
        createElement(Probe, {
          onRender: (result) => {
            hook = result;
          },
        }),
      ),
    );
    act(() => {
      TEST_CASES_BY_FOLDER.forEach(([folderId, ids]) =>
        hook.actionsValue.updateFolderTestCases(folderId, {
          testCases: ids.map((id) => ({ id }) as TestCase),
        }),
      );
    });
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('Add to Test Plan adds the selection, shows it as added and clears the selection', async () => {
    select([1, 4]);

    await act(async () => {
      await hook.addToTestPlan();
    });

    expect(onAddTestCases).toHaveBeenCalledWith({ testCaseIds: [1, 4] });
    expect(getAddedIds()).toEqual([1, 4]);
    expect(hook.hasSelection).toBe(false);
  });

  test('a failed add keeps the selection and shows nothing as added', async () => {
    onAddTestCases.mockResolvedValue(null);
    select([1, 4]);

    await act(async () => {
      await hook.addToTestPlan();
    });

    expect(getSelectedIds()).toEqual([1, 4]);
    expect(getAddedIds()).toEqual([]);
  });

  test.each`
    case                                                   | selected     | request                    | added        | stillSelected
    ${'an unselected test case keeps the other selection'} | ${[1]}       | ${{ testCaseIds: [4] }}    | ${[4]}       | ${[1]}
    ${'the dragged selection clears it'}                   | ${[1, 4]}    | ${{ testCaseIds: [1, 4] }} | ${[1, 4]}    | ${[]}
    ${'a folder marks its subtree and deselects it'}       | ${[2, 3, 4]} | ${{ folderIds: [10] }}     | ${[1, 2, 3]} | ${[4]}
    ${'a folder holding the whole selection clears it'}    | ${[2, 3]}    | ${{ folderIds: [10] }}     | ${[1, 2, 3]} | ${[]}
  `(
    'a drop of $case',
    async ({
      selected,
      request,
      added,
      stillSelected,
    }: {
      selected: number[];
      request: BatchAddTestCasesRQ;
      added: number[];
      stillSelected: number[];
    }) => {
      select(selected);

      await add(request);

      expect(onAddTestCases).toHaveBeenCalledWith(request);
      expect(getAddedIds()).toEqual(added);
      expect(getSelectedIds()).toEqual(stillSelected);
    },
  );
});
