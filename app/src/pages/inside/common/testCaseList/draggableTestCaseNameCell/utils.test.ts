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

import type { ExtendedTestCase } from 'types/testCase';

import { getDraggedTestCases } from './utils';

const testCase = (id: number) => ({ id }) as unknown as ExtendedTestCase;

describe('getDraggedTestCases', () => {
  const selected = [testCase(2), testCase(4)];

  it('drags all selected test cases of the page when a selected one is dragged', () => {
    expect(getDraggedTestCases(testCase(4), selected)).toBe(selected);
  });

  it('drags only the test case when it is not selected', () => {
    expect(getDraggedTestCases(testCase(3), selected).map(({ id }) => id)).toEqual([3]);
  });

  it('drags only the test case when nothing is selected', () => {
    expect(getDraggedTestCases(testCase(1)).map(({ id }) => id)).toEqual([1]);
  });
});
