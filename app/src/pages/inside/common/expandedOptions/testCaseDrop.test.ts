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

import type { TreeDragItem } from '@reportportal/ui-kit/common';
import type { ExtendedTestCase } from 'types/testCase';

import { createTestCaseDropHandler, getTestCasesOutsideFolder } from './utils';

const testCase = (id: number, folderId: number) =>
  ({ id, name: `TC ${id}`, testFolder: { id: folderId } }) as unknown as ExtendedTestCase;

describe('createTestCaseDropHandler', () => {
  it('passes the dragged block and the callback to the action', () => {
    const action = jest.fn();
    const onMoved = jest.fn();
    const testCases = [testCase(1, 10), testCase(2, 10)];

    createTestCaseDropHandler(action)(
      { id: 1, testCase: testCases[0], testCases, onMoved } as unknown as TreeDragItem,
      '20',
      'inside',
    );

    expect(action).toHaveBeenCalledWith(testCases[0], 20, { testCases, onMoved });
  });

  it('does nothing for an item without a test case', () => {
    const action = jest.fn();

    createTestCaseDropHandler(action)({ id: 5 } as unknown as TreeDragItem, 20, 'inside');

    expect(action).not.toHaveBeenCalled();
  });
});

describe('getTestCasesOutsideFolder', () => {
  it('keeps only the test cases that are not in the target folder', () => {
    const testCases = [testCase(1, 10), testCase(2, 20), testCase(3, 30)];

    expect(getTestCasesOutsideFolder(testCases, 20).map(({ id }) => id)).toEqual([1, 3]);
  });
});
