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
import { createRoot } from 'react-dom/client';

import { TransformedFolder } from 'controllers/testCase';
import { TestCase } from 'types/testCase';

import { FlatSelectableRow, useFlattenedSelectableTree } from './useFlattenedSelectableTree';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const FOLDER_ID = 10;
const folder: TransformedFolder = {
  id: FOLDER_ID,
  name: 'Auth',
  testsCount: 2,
  parentFolderId: null,
  folders: [],
};

const getTestCaseRows = (
  addedIds: number[],
  shouldHideAddedTestCases: boolean,
  testPlanCount?: number,
) => {
  let rows: FlatSelectableRow[] = [];
  const Probe = ({ onRender }: { onRender: (result: FlatSelectableRow[]) => void }) => {
    onRender(
      useFlattenedSelectableTree({
        folders: [folder],
        expandedFolderIds: new Set([FOLDER_ID]),
        testCasesMap: new Map([
          [
            FOLDER_ID,
            {
              testCases: [{ id: 1 }, { id: 2 }] as TestCase[],
              page: null,
              isLoading: false,
              addedToTestPlanIds: new Set(addedIds),
            },
          ],
        ]),
        shouldHideAddedTestCases,
        testPlanCountByFolderId: new Map(testPlanCount == null ? [] : [[FOLDER_ID, testPlanCount]]),
      }),
    );
    return null;
  };
  const root = createRoot(document.createElement('div'));

  act(() =>
    root.render(
      createElement(Probe, {
        onRender: (result) => {
          rows = result;
        },
      }),
    ),
  );
  act(() => root.unmount());

  return rows.flatMap((row) =>
    row.type === 'testCase' ? [[row.testCase.id, row.isAddedToTestPlan]] : [],
  );
};

describe('useFlattenedSelectableTree: added test cases', () => {
  test.each`
    case                                                     | addedIds | hide     | testPlanCount | expected
    ${'stay as added with Hide added off'}                   | ${[1]}   | ${false} | ${undefined}  | ${[[1, true], [2, false]]}
    ${'disappear with Hide added on'}                        | ${[1]}   | ${true}  | ${undefined}  | ${[[2, false]]}
    ${'are all pages of a folder that is fully in the plan'} | ${[]}    | ${false} | ${2}          | ${[[1, true], [2, true]]}
  `(
    '$case',
    ({
      addedIds,
      hide,
      testPlanCount,
      expected,
    }: {
      addedIds: number[];
      hide: boolean;
      testPlanCount?: number;
      expected: [number, boolean][];
    }) => {
      expect(getTestCaseRows(addedIds, hide, testPlanCount)).toEqual(expected);
    },
  );
});
