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

import { STATUS_TYPES } from 'pages/inside/common/testCaseList/constants';
import type { TestCasePriority } from 'types/testCase';

export const TEST_CASES_FIELD = 'testCases';

export const ALL_TEST_CASES = 'all';
export const BY_PRIORITY = 'byPriority';

export type TestCasesCopyMode = typeof ALL_TEST_CASES | typeof BY_PRIORITY;

export interface TestCasesCopyValue {
  mode: TestCasesCopyMode;
  priorities: TestCasePriority[];
}

export const DEFAULT_TEST_CASES_COPY: TestCasesCopyValue = {
  mode: ALL_TEST_CASES,
  priorities: [],
};

// The order of the checkboxes: from the highest priority to Unspecified.
export const PRIORITIES: readonly TestCasePriority[] = Object.values(STATUS_TYPES);

export type PriorityCounts = Partial<Record<TestCasePriority, number>>;

/**
 * The `priorities` of the duplicate request. "All test cases" sends nothing, so every Test Case is
 * copied. "By priority" sends the checked priorities, an empty list included: nothing checked
 * gives an empty Test Plan.
 */
export const getPrioritiesPayload = (value?: TestCasesCopyValue): { priorities?: string[] } =>
  value?.mode === BY_PRIORITY
    ? { priorities: value.priorities.map((priority) => priority.toUpperCase()) }
    : {};

// The API returns the counts by upper-case priority.
export const toPriorityCounts = (response: Record<string, number>): PriorityCounts =>
  PRIORITIES.reduce<PriorityCounts>((counts, priority) => {
    const count = response[priority.toUpperCase()];

    return typeof count === 'number' ? { ...counts, [priority]: count } : counts;
  }, {});

export const togglePriority = (
  priorities: TestCasePriority[],
  priority: TestCasePriority,
): TestCasePriority[] =>
  priorities.includes(priority)
    ? priorities.filter((item) => item !== priority)
    : PRIORITIES.filter((item) => item === priority || priorities.includes(item));
