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

import type { TestCaseExecution } from 'controllers/manualLaunch';

import { getSelectedTestCases } from './utils';

const execution = (id: number, testCaseId: number, testCaseName: string) =>
  ({ id, testCaseId, testCaseName }) as TestCaseExecution;

const executions = [
  execution(1, 10, 'Login'),
  execution(2, 20, 'Logout'),
  execution(3, 10, 'Login'),
  execution(4, 30, 'Reset password'),
];

describe('getSelectedTestCases', () => {
  test.each([
    {
      case: 'several Test Cases in list order, each once, without a name',
      selected: [4, 3, 1, 2],
      expected: { testCaseIds: [10, 20, 30], testCaseName: undefined },
    },
    {
      case: 'two executions of one Test Case: one Test Case with its name',
      selected: [1, 3],
      expected: { testCaseIds: [10], testCaseName: 'Login' },
    },
    {
      case: 'a selected execution no longer on the page is skipped',
      selected: [2, 99],
      expected: { testCaseIds: [20], testCaseName: 'Logout' },
    },
  ])('$case', ({ selected, expected }) => {
    expect(getSelectedTestCases(executions, selected)).toEqual(expected);
  });
});
