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

import {
  ALL_TEST_CASES,
  BY_PRIORITY,
  getPrioritiesPayload,
  toPriorityCounts,
  togglePriority,
} from './utils';

describe('getPrioritiesPayload', () => {
  test.each([
    { case: 'no value: all test cases', value: undefined, expected: {} },
    {
      case: 'all test cases, even with priorities kept from By priority',
      value: { mode: ALL_TEST_CASES, priorities: ['blocker'] } as const,
      expected: {},
    },
    {
      case: 'nothing checked: an empty list, so the copy is empty',
      value: { mode: BY_PRIORITY, priorities: [] } as const,
      expected: { priorities: [] },
    },
    {
      case: 'checked priorities in upper case',
      value: { mode: BY_PRIORITY, priorities: ['blocker', 'critical'] } as const,
      expected: { priorities: ['BLOCKER', 'CRITICAL'] },
    },
  ])('$case', ({ value, expected }) => {
    expect(getPrioritiesPayload(value && { ...value, priorities: [...value.priorities] })).toEqual(
      expected,
    );
  });
});

test('toPriorityCounts reads the upper-case counts and skips unknown keys', () => {
  expect(toPriorityCounts({ BLOCKER: 2, CRITICAL: 0, MAJOR: 7 })).toEqual({
    blocker: 2,
    critical: 0,
  });
});

test.each([
  { case: 'adds in priority order', priorities: ['low'], expected: ['blocker', 'low'] },
  { case: 'removes a checked one', priorities: ['blocker', 'low'], expected: ['low'] },
] as const)('togglePriority $case', ({ priorities, expected }) => {
  expect(togglePriority([...priorities], 'blocker')).toEqual(expected);
});
