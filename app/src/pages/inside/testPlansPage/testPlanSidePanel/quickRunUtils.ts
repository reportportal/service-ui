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

import { Execution, ExecutionStatus, ExtendedTestCase } from 'types/testCase';

export const QUICK_RUN_STATE = {
  QUICK_RUN: 'quickRun',
  CONTINUE_TESTING: 'continueTesting',
  OPEN_IN_QUICK_LAUNCH: 'openInQuickLaunch',
} as const;

export type QuickRunState = (typeof QUICK_RUN_STATE)[keyof typeof QUICK_RUN_STATE];

// Statuses of an execution that has a result; To run and In progress have none yet.
const RESULT_STATUSES: ReadonlySet<ExecutionStatus> = new Set([
  ExecutionStatus.PASSED,
  ExecutionStatus.FAILED,
  ExecutionStatus.SKIPPED,
]);

export const hasResult = (execution?: Execution | null): execution is Execution =>
  Boolean(execution && RESULT_STATUSES.has(execution.status));

export const getQuickLaunchExecution = (executions?: Execution[]): Execution | undefined =>
  executions?.find((execution) => execution.launch?.quickLaunch);

export const getQuickRunState = (quickLaunchExecution?: Execution): QuickRunState => {
  if (!quickLaunchExecution) {
    return QUICK_RUN_STATE.QUICK_RUN;
  }

  return hasResult(quickLaunchExecution)
    ? QUICK_RUN_STATE.OPEN_IN_QUICK_LAUNCH
    : QUICK_RUN_STATE.CONTINUE_TESTING;
};

// "Executions in launches" lists only executions with a result, so an unfinished one (for example
// in the Quick launch) is not shown there.
export const getExecutionsWithResult = (executions?: Execution[]): Execution[] =>
  executions?.filter(hasResult) ?? [];

// The latest execution with a result: an unfinished execution does not change the coverage.
export const getLastExecutionWithResult = (
  testCase?: Pick<ExtendedTestCase, 'lastExecution' | 'executions'> | null,
): Execution | undefined =>
  [testCase?.lastExecution, ...(testCase?.executions ?? [])]
    .filter(hasResult)
    .reduce<
      Execution | undefined
    >((latest, execution) => (!latest || (execution.startedAt ?? 0) > (latest.startedAt ?? 0) ? execution : latest), undefined);
