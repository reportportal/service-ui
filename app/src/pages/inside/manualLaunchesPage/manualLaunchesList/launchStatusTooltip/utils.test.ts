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
  getLaunchStatusSummary,
  getWholePercents,
  hasLaunchStatusBar,
  type LaunchStatusCounts,
} from './utils';

const { PASSED, FAILED, SKIPPED } = ExecutionStatus;

const counts = (
  [successTests, failedTests, skippedTests, inProgressTests, testsToRun]: number[],
  totalTests = successTests + failedTests + skippedTests + inProgressTests + testsToRun,
): LaunchStatusCounts => ({
  totalTests,
  successTests,
  failedTests,
  skippedTests,
  inProgressTests,
  testsToRun,
});

describe('launchStatusTooltip utils', () => {
  describe('getWholePercents', () => {
    test.each([
      ['an even split', [1, 1], [50, 50]],
      ['a three-way tie, leftover to the first', [1, 1, 1], [34, 33, 33]],
      ['equal remainders, leftover by order', [1, 1, 4], [17, 17, 66]],
      ['the largest remainder first', [1, 2, 4], [14, 29, 57]],
      ['a tiny share rounded down', [999, 1, 0], [100, 0, 0]],
      ['a small share rounded up', [149, 1, 0], [99, 1, 0]],
      ['one status', [0, 7, 0], [0, 100, 0]],
      ['nothing executed', [0, 0, 0], [0, 0, 0]],
    ])('%s: %j -> %j', (_, input, expected) => {
      const percents = getWholePercents(input);

      expect(percents).toEqual(expected);
      expect(percents.reduce((sum, percent) => sum + percent, 0)).toBe(
        input.some(Boolean) ? 100 : 0,
      );
    });
  });

  describe('getLaunchStatusSummary', () => {
    test.each([
      [
        'an active launch with every status',
        counts([3, 2, 1, 1, 3]),
        {
          total: 10,
          notExecuted: 4,
          shares: [
            { status: PASSED, count: 3, percent: 50 },
            { status: FAILED, count: 2, percent: 33 },
            { status: SKIPPED, count: 1, percent: 17 },
          ],
        },
      ],
      [
        'a completed launch: no Not executed count',
        counts([6, 3, 1, 0, 0]),
        {
          total: 10,
          notExecuted: 0,
          shares: [
            { status: PASSED, count: 6, percent: 60 },
            { status: FAILED, count: 3, percent: 30 },
            { status: SKIPPED, count: 1, percent: 10 },
          ],
        },
      ],
      [
        'a new launch: only Total and Not executed',
        counts([0, 0, 0, 0, 5]),
        {
          total: 5,
          notExecuted: 5,
          shares: [],
        },
      ],
      [
        'one status with large numbers, written in full',
        counts([0, 10000, 0, 0, 0]),
        { total: 10000, notExecuted: 0, shares: [{ status: FAILED, count: 10000, percent: 100 }] },
      ],
      [
        'Total taken from the launch, not from the sum',
        counts([1, 0, 0, 2, 0], 12),
        { total: 12, notExecuted: 2, shares: [{ status: PASSED, count: 1, percent: 100 }] },
      ],
      ['missing counts', {}, { total: 0, notExecuted: 0, shares: [] }],
    ])('%s', (_, input, expected) => {
      expect(getLaunchStatusSummary(input)).toEqual(expected);
    });
  });

  describe('hasLaunchStatusBar', () => {
    test.each([
      ['a launch without executions', counts([0, 0, 0, 0, 0]), false],
      ['missing counts', { totalTests: null }, false],
      ['a new launch', counts([0, 0, 0, 0, 1]), true],
      ['a launch in progress', counts([0, 0, 0, 1, 0]), true],
      ['a completed launch', counts([0, 0, 1, 0, 0]), true],
    ])('%s -> %s', (_, input, expected) => {
      expect(hasLaunchStatusBar(input)).toBe(expected);
    });
  });
});
