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

/**
 * The library Test Cases of the selected executions, in the order of the list, each once. The name
 * is set only for a single Test Case: the modals name it in their intro.
 */
export const getSelectedTestCases = (
  executions: TestCaseExecution[],
  selectedExecutionIds: number[],
): { testCaseIds: number[]; testCaseName?: string } => {
  const selected = new Set(selectedExecutionIds);
  const names = new Map<number, string>();

  executions
    .filter(({ id }) => selected.has(id))
    .forEach(({ testCaseId, testCaseName }) => {
      if (!names.has(testCaseId)) {
        names.set(testCaseId, testCaseName);
      }
    });

  const testCaseIds = [...names.keys()];

  return {
    testCaseIds,
    testCaseName: testCaseIds.length === 1 ? names.get(testCaseIds[0]) : undefined,
  };
};
