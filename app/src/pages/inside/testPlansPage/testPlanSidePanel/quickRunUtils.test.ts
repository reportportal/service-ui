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

import { Execution, ExecutionStatus } from 'types/testCase';

import {
  QUICK_RUN_STATE,
  QuickRunState,
  getExecutionsWithResult,
  getLastExecutionWithResult,
  getQuickLaunchExecution,
  getQuickRunState,
} from './quickRunUtils';

const execution = (
  id: number,
  status: ExecutionStatus,
  { quickLaunch = false, startedAt = id } = {},
): Execution => ({
  id,
  status,
  startedAt,
  duration: 0,
  launch: { id: id * 10, name: `Launch ${id}`, number: 1, quickLaunch },
});

describe('quickRunUtils', () => {
  test.each<[ExecutionStatus | undefined, QuickRunState]>([
    [undefined, QUICK_RUN_STATE.QUICK_RUN],
    [ExecutionStatus.TO_RUN, QUICK_RUN_STATE.CONTINUE_TESTING],
    [ExecutionStatus.IN_PROGRESS, QUICK_RUN_STATE.CONTINUE_TESTING],
    [ExecutionStatus.PASSED, QUICK_RUN_STATE.OPEN_IN_QUICK_LAUNCH],
    [ExecutionStatus.FAILED, QUICK_RUN_STATE.OPEN_IN_QUICK_LAUNCH],
    [ExecutionStatus.SKIPPED, QUICK_RUN_STATE.OPEN_IN_QUICK_LAUNCH],
  ])('Quick launch execution %s gives the %s button', (status, state) => {
    const executions = [execution(1, ExecutionStatus.PASSED)];
    if (status) {
      executions.push(execution(2, status, { quickLaunch: true }));
    }

    expect(getQuickRunState(getQuickLaunchExecution(executions))).toBe(state);
  });

  test('lists only executions with a result', () => {
    const executions = [
      execution(1, ExecutionStatus.PASSED),
      execution(2, ExecutionStatus.IN_PROGRESS, { quickLaunch: true }),
      execution(3, ExecutionStatus.TO_RUN),
      execution(4, ExecutionStatus.FAILED),
      execution(5, ExecutionStatus.SKIPPED),
    ];

    expect(getExecutionsWithResult(executions).map(({ id }) => id)).toEqual([1, 4, 5]);
    expect(getExecutionsWithResult(undefined)).toEqual([]);
  });

  test('an unfinished last execution does not hide the latest result', () => {
    const passed = execution(1, ExecutionStatus.PASSED);
    const inProgress = execution(2, ExecutionStatus.IN_PROGRESS, { quickLaunch: true });

    expect(
      getLastExecutionWithResult({ lastExecution: inProgress, executions: [inProgress, passed] }),
    ).toBe(passed);
    expect(
      getLastExecutionWithResult({ lastExecution: inProgress, executions: [] }),
    ).toBeUndefined();
    expect(getLastExecutionWithResult(null)).toBeUndefined();
  });
});
