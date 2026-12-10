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

import { getNotExecutedCount } from 'controllers/manualLaunch';
import { ExecutionStatus } from 'types/testCase';

export type ExecutedStatus =
  | ExecutionStatus.PASSED
  | ExecutionStatus.FAILED
  | ExecutionStatus.SKIPPED;

export interface LaunchStatusCounts {
  totalTests?: number | null;
  successTests?: number | null;
  failedTests?: number | null;
  skippedTests?: number | null;
  inProgressTests?: number | null;
  testsToRun?: number | null;
}

export interface ExecutedStatusShare {
  status: ExecutedStatus;
  count: number;
  percent: number;
}

export interface LaunchStatusSummary {
  total: number;
  notExecuted: number;
  shares: ExecutedStatusShare[];
}

const FULL_SHARE = 100;

/**
 * Whole percents of each count in their sum that add up to exactly 100 (largest remainder method).
 * Leftover points go to the largest fractional parts; on a tie, to the earlier count.
 * Returns zeros when the sum is 0.
 */
export const getWholePercents = (counts: number[]): number[] => {
  const sum = counts.reduce((acc, count) => acc + count, 0);

  if (sum <= 0) {
    return counts.map(() => 0);
  }

  // integer arithmetic: equal remainders stay equal, so ties are decided by order only
  const percents = counts.map((count) => Math.floor((count * FULL_SHARE) / sum));
  const leftover = FULL_SHARE - percents.reduce((acc, percent) => acc + percent, 0);

  counts
    .map((count, index) => ({ index, remainder: (count * FULL_SHARE) % sum }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index)
    .slice(0, leftover)
    .forEach(({ index }) => {
      percents[index] += 1;
    });

  return percents;
};

/**
 * Rows of the progress bar tooltip: Total, Not executed (To run + In progress) and the executed
 * statuses with their share of executed Test Cases. Statuses with 0 Test Cases are left out.
 */
export const getLaunchStatusSummary = ({
  totalTests,
  successTests,
  failedTests,
  skippedTests,
  inProgressTests,
  testsToRun,
}: LaunchStatusCounts): LaunchStatusSummary => {
  const executed: [ExecutedStatus, number][] = [
    [ExecutionStatus.PASSED, successTests ?? 0],
    [ExecutionStatus.FAILED, failedTests ?? 0],
    [ExecutionStatus.SKIPPED, skippedTests ?? 0],
  ];
  const percents = getWholePercents(executed.map(([, count]) => count));

  return {
    total: totalTests ?? 0,
    notExecuted: getNotExecutedCount({
      toRun: testsToRun ?? 0,
      inProgress: inProgressTests ?? 0,
    }),
    shares: executed
      .map(([status, count], index) => ({ status, count, percent: percents[index] }))
      .filter(({ count }) => count > 0),
  };
};

/** The progress bar is drawn only when the launch has at least one Test Case with a status. */
export const hasLaunchStatusBar = ({
  successTests,
  failedTests,
  skippedTests,
  inProgressTests,
  testsToRun,
}: LaunchStatusCounts): boolean =>
  [successTests, failedTests, skippedTests, inProgressTests, testsToRun].some(
    (count) => (count ?? 0) >= 1,
  );
