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

import type { TransformedFolder } from 'controllers/testCase';
import type { TestCase } from 'types/testCase';

import { buildSearchTree, isNameMatch } from './buildSearchTree';

const folder = (
  id: number,
  name: string,
  testsCount: number,
  folders: TransformedFolder[] = [],
  parentFolderId: number | null = null,
): TransformedFolder => ({ id, name, testsCount, folders, parentFolderId });

const testCase = (id: number, name: string, folderId: number) =>
  ({ id, name, testFolder: { id: folderId } }) as unknown as TestCase;

// Main Flow > Email notifications > Accessibility compliance; Activity Test; API integration
const access = folder(3, 'Accessibility compliance', 3, [], 2);
const email = folder(2, 'Email notifications', 1, [access], 1);
const main = folder(1, 'Main Flow', 0, [email]);
const activity = folder(4, 'Activity Test', 2);
const api = folder(5, 'API integration', 1);
const folders = [main, activity, api];

describe('buildSearchTree', () => {
  test('keeps parent folders of matching test cases and only the matches inside them', () => {
    const tree = buildSearchTree({
      folders,
      query: 'visibility',
      matchedTestCases: [
        testCase(10, 'Visibility Test 1', 3),
        testCase(11, 'Visibility Test 2', 3),
      ],
      testPlanTestCaseIds: new Set([10]),
    });

    expect(tree.folders.map(({ id }) => id)).toEqual([1]);
    expect(tree.folders[0].folders[0].folders[0]).toMatchObject({ id: 3, testsCount: 2 });
    expect(tree.folders[0].testsCount).toBe(0);
    expect([...tree.partialFolderIds]).toEqual([3, 2, 1]);
    expect(tree.testCasesMap.get(3)?.testCases.map(({ id }) => id)).toEqual([10, 11]);
    expect(tree.testCasesMap.get(3)?.addedToTestPlanIds).toEqual(new Set([10]));
    expect(tree.testPlanCountByFolderId.get(3)).toBe(1);
    expect(tree.expandedIds).toEqual(new Set([3, 2, 1]));
  });

  test('a folder whose name matches keeps its whole content and stays collapsed', () => {
    const tree = buildSearchTree({
      folders,
      query: 'TEST',
      matchedTestCases: [],
      testPlanTestCaseIds: new Set(),
    });

    expect(tree.folders).toEqual([activity]);
    expect(tree.partialFolderIds.size).toBe(0);
    expect(tree.expandedIds.size).toBe(0);
  });

  test('a matching folder is expanded when something inside it matches too', () => {
    const tree = buildSearchTree({
      folders,
      query: 'test',
      matchedTestCases: [testCase(20, 'Smoke test', 4)],
      testPlanTestCaseIds: new Set(),
    });

    expect(tree.folders).toEqual([activity]);
    expect(tree.expandedIds).toEqual(new Set([4]));
  });

  test('returns no folders when nothing matches', () => {
    const tree = buildSearchTree({
      folders,
      query: 'zzqx',
      matchedTestCases: [],
      testPlanTestCaseIds: new Set(),
    });

    expect(tree.folders).toEqual([]);
  });

  test('matches names case-insensitively and ignores surrounding spaces in the query', () => {
    expect(isNameMatch('Performance testing', ' TEST ')).toBe(true);
    expect(isNameMatch('Main Flow', 'test')).toBe(false);
  });
});
