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

import { ExecutionStatus } from 'types/testCase';

import {
  ALL_TEST_CASES,
  BY_RESULTS_AND_PRIORITY,
  FILTER_STATUSES,
  getLaunchCopyName,
  getTestCaseFilterRQ,
  TestCaseFilterValue,
  toggleValue,
} from './utils';

describe('getTestCaseFilterRQ', () => {
  test.each<{ case: string; value?: TestCaseFilterValue; expected: unknown }>([
    { case: 'no value: all test cases', value: undefined, expected: undefined },
    {
      case: 'all test cases, even with values kept from the filter',
      value: { mode: ALL_TEST_CASES, statuses: [ExecutionStatus.FAILED], priorities: ['high'] },
      expected: undefined,
    },
    {
      case: 'nothing checked: both groups empty, so the launch is empty',
      value: { mode: BY_RESULTS_AND_PRIORITY, statuses: [], priorities: [] },
      expected: { statuses: [], priorities: [] },
    },
    {
      case: 'checked values, priorities in upper case',
      value: {
        mode: BY_RESULTS_AND_PRIORITY,
        statuses: [ExecutionStatus.FAILED, ExecutionStatus.SKIPPED],
        priorities: ['blocker', 'critical'],
      },
      expected: { statuses: ['FAILED', 'SKIPPED'], priorities: ['BLOCKER', 'CRITICAL'] },
    },
  ])('$case', ({ value, expected }) => {
    expect(getTestCaseFilterRQ(value)).toEqual(expected);
  });
});

describe('getLaunchCopyName', () => {
  test.each([
    { source: 'Smoke', expected: 'Smoke (Copy 1)' },
    { source: 'Smoke (Copy 1)', expected: 'Smoke (Copy 2)' },
    { source: 'Smoke (Copy 9)', expected: 'Smoke (Copy 10)' },
    { source: 'Smoke (Copy 199)', expected: 'Smoke (Copy 200)' },
    { source: 'Smoke (Copy 9007199254740992)', expected: 'Smoke (Copy 9007199254740993)' },
  ])('$source gives $expected', ({ source, expected }) => {
    expect(getLaunchCopyName(source)).toBe(expected);
  });

  test('keeps the suffix within the launch name limit', () => {
    const name = getLaunchCopyName('a'.repeat(255));

    expect(name).toHaveLength(255);
    expect(name.endsWith(' (Copy 1)')).toBe(true);
  });
});

test.each([
  {
    case: 'adds in status order',
    checked: [ExecutionStatus.SKIPPED],
    expected: ['FAILED', 'SKIPPED'],
  },
  { case: 'removes a checked one', checked: [ExecutionStatus.FAILED], expected: [] },
])('toggleValue $case', ({ checked, expected }) => {
  expect(toggleValue([...checked], ExecutionStatus.FAILED, FILTER_STATUSES)).toEqual(expected);
});
