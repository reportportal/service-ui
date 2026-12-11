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

import { TestCase } from 'types/testCase';

import { FolderTestCases } from '../testLibraryPanelContext';
import { getAddedTestCaseIds, markTestCasesAdded } from './markTestCasesAdded';

const entry = (ids: number[], addedIds?: number[]): FolderTestCases => ({
  testCases: ids.map((id) => ({ id }) as TestCase),
  page: null,
  isLoading: false,
  addedToTestPlanIds: addedIds && new Set(addedIds),
});

// folder 1: test cases 1, 2 (2 already in the plan); folder 2: 3, 4; folder 3: 5
const testCasesMap = new Map([
  [1, entry([1, 2], [2])],
  [2, entry([3, 4])],
  [3, entry([5])],
]);

describe('getAddedTestCaseIds', () => {
  test.each`
    case                                    | testCaseIds | folderIds | expected
    ${'listed test cases'}                  | ${[1, 9]}   | ${[]}     | ${[1, 9]}
    ${'loaded test cases of added folders'} | ${[]}       | ${[2, 3]} | ${[3, 4, 5]}
    ${'both'}                               | ${[1]}      | ${[2, 7]} | ${[1, 3, 4]}
  `(
    'collects $case',
    ({
      testCaseIds,
      folderIds,
      expected,
    }: {
      testCaseIds: number[];
      folderIds: number[];
      expected: number[];
    }) => {
      expect(getAddedTestCaseIds(testCasesMap, testCaseIds, new Set(folderIds))).toEqual(
        new Set(expected),
      );
    },
  );
});

describe('markTestCasesAdded', () => {
  test('marks the added test cases in every loaded folder and keeps the ones already added', () => {
    const result = markTestCasesAdded(testCasesMap, new Set([1, 3, 9]));

    expect(result.get(1)?.addedToTestPlanIds).toEqual(new Set([2, 1]));
    expect(result.get(2)?.addedToTestPlanIds).toEqual(new Set([3]));
  });

  test('keeps the entries without newly added test cases unchanged', () => {
    const result = markTestCasesAdded(testCasesMap, new Set([2]));

    expect(result.get(1)).toBe(testCasesMap.get(1));
    expect(result.get(3)).toBe(testCasesMap.get(3));
  });
});
