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

import { joinNameWithSuffix } from 'common/utils/getNextDuplicateName';
import { MANUAL_LAUNCH_FILTER_EXECUTION_STATUSES } from 'controllers/manualLaunch';
import { STATUS_TYPES } from 'pages/inside/common/testCaseList/constants';
import { LAUNCH_NAME_MAX_LENGTH } from 'pages/inside/common/launchFormFields/constants';
import type { TestCasePriority } from 'types/testCase';

export const ALL_TEST_CASES = 'all';
export const BY_RESULTS_AND_PRIORITY = 'byResultsAndPriority';

export type TestCaseFilterMode = typeof ALL_TEST_CASES | typeof BY_RESULTS_AND_PRIORITY;
export type FilterStatus = (typeof MANUAL_LAUNCH_FILTER_EXECUTION_STATUSES)[number];

export interface TestCaseFilterValue {
  mode: TestCaseFilterMode;
  statuses: FilterStatus[];
  priorities: TestCasePriority[];
}

export const DEFAULT_TEST_CASE_FILTER: TestCaseFilterValue = {
  mode: ALL_TEST_CASES,
  statuses: [],
  priorities: [],
};

export const FILTER_STATUSES: readonly FilterStatus[] = MANUAL_LAUNCH_FILTER_EXECUTION_STATUSES;
export const FILTER_PRIORITIES: readonly TestCasePriority[] = Object.values(STATUS_TYPES);

// Counts of the source launch, by upper-case status and priority.
export interface LaunchTestCaseCounts {
  statuses: Partial<Record<string, number>>;
  priorities: Partial<Record<string, number>>;
}

export interface TestCaseFilterRQ {
  statuses: string[];
  priorities: string[];
}

/**
 * The `testCaseFilter` of the duplicate request. "All test cases" sends none, so every test case
 * is copied. "By results and priority" sends both groups, empty ones included: a group with
 * nothing checked does not filter, and nothing checked at all gives an empty launch.
 */
export const getTestCaseFilterRQ = (value?: TestCaseFilterValue): TestCaseFilterRQ | undefined =>
  value?.mode === BY_RESULTS_AND_PRIORITY
    ? {
        statuses: [...value.statuses],
        priorities: value.priorities.map((priority) => priority.toUpperCase()),
      }
    : undefined;

/** Toggles a value and keeps the order of `allValues`. */
export const toggleValue = <T>(values: T[], value: T, allValues: readonly T[]): T[] =>
  values.includes(value)
    ? values.filter((item) => item !== value)
    : allValues.filter((item) => item === value || values.includes(item));

const COPY_SUFFIX_PATTERN = / \(Copy (\d+)\)$/;

/** Adds 1 to a decimal number given as digits, exactly at any length: "9" gives "10". */
const incrementDigits = (digits: string): string => {
  const result = digits.split('');
  let index = result.length - 1;

  while (index >= 0 && result[index] === '9') {
    result[index] = '0';
    index -= 1;
  }

  if (index < 0) {
    return `1${result.join('')}`;
  }

  result[index] = String(Number(result[index]) + 1);

  return result.join('');
};

/**
 * "{name} (Copy 1)". A source that is already a copy keeps one suffix: "Smoke (Copy 1)" gives
 * "Smoke (Copy 2)". The name stays within the launch name limit.
 */
export const getLaunchCopyName = (sourceName: string): string => {
  const match = COPY_SUFFIX_PATTERN.exec(sourceName);
  const baseName = sourceName.replace(COPY_SUFFIX_PATTERN, '').trimEnd();
  const copyNumber = match ? incrementDigits(match[1]) : '1';

  return joinNameWithSuffix(baseName, ` (Copy ${copyNumber})`, LAUNCH_NAME_MAX_LENGTH);
};
