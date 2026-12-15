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

import { ChangeEvent } from 'react';
import { useIntl } from 'react-intl';
import { Field, WrappedFieldProps } from 'redux-form';
import { Checkbox, FieldLabel, Radio } from '@reportportal/ui-kit';
import { isNil } from 'es-toolkit';

import { createClassnames } from 'common/utils';
import { PriorityIcon } from 'pages/inside/common/priorityIcon';
import { messages as priorityMessages } from 'pages/inside/testCaseLibraryPage/createTestCaseModal/basicInformation/messages';
import type { TestCasePriority } from 'types/testCase';

import { messages } from './messages';
import { usePriorityCounts } from './usePriorityCounts';
import {
  ALL_TEST_CASES,
  BY_PRIORITY,
  DEFAULT_TEST_CASES_COPY,
  PRIORITIES,
  TEST_CASES_FIELD,
  TestCasesCopyMode,
  TestCasesCopyValue,
  togglePriority,
} from './utils';

import styles from './testCasesBlock.scss';

const cx = createClassnames(styles);

const PRIORITY_LABELS = {
  blocker: priorityMessages.priorityBlocker,
  critical: priorityMessages.priorityCritical,
  high: priorityMessages.priorityHigh,
  medium: priorityMessages.priorityMedium,
  low: priorityMessages.priorityLow,
  unspecified: priorityMessages.priorityUnspecified,
} as const satisfies Record<TestCasePriority, unknown>;

interface TestCasesInputProps extends WrappedFieldProps {
  testPlanId: number;
}

const TestCasesInput = ({ input, testPlanId }: TestCasesInputProps) => {
  const { formatMessage } = useIntl();
  const { counts, isLoading } = usePriorityCounts(testPlanId);
  const value = (input.value || DEFAULT_TEST_CASES_COPY) as TestCasesCopyValue;

  const modeOptions = [
    { value: ALL_TEST_CASES, label: formatMessage(messages.allTestCases), disabled: false },
    { value: BY_PRIORITY, label: formatMessage(messages.byPriority), disabled: false },
  ];

  const handleModeChange = (event: ChangeEvent<HTMLInputElement>) =>
    input.onChange({ ...value, mode: event.target.value as TestCasesCopyMode });

  const handlePriorityChange = (priority: TestCasePriority) =>
    input.onChange({ ...value, priorities: togglePriority(value.priorities, priority) });

  return (
    <div className={cx('test-cases-block')}>
      <FieldLabel>{formatMessage(messages.testCases)}</FieldLabel>
      <div className={cx('test-cases-block__modes')}>
        {modeOptions.map((option) => (
          <Radio
            key={option.value}
            option={option}
            value={value.mode}
            onChange={handleModeChange}
          />
        ))}
      </div>
      {value.mode === BY_PRIORITY && (
        <div className={cx('test-cases-block__priorities')}>
          {PRIORITIES.map((priority) => {
            const count = counts?.[priority];

            return (
              <Checkbox
                key={priority}
                value={value.priorities.includes(priority)}
                // a priority without Test Cases in the source plan cannot be chosen
                disabled={isLoading || count === 0}
                onChange={() => handlePriorityChange(priority)}
              >
                <span className={cx('test-cases-block__priority')}>
                  <PriorityIcon priority={priority} />
                  {formatMessage(PRIORITY_LABELS[priority])}
                  {!isNil(count) && <span className={cx('test-cases-block__count')}>{count}</span>}
                </span>
              </Checkbox>
            );
          })}
        </div>
      )}
    </div>
  );
};

/**
 * Which Test Cases of the source plan the copy links: all of them, or only those of the checked
 * priorities. Nothing checked is valid and gives an empty Test Plan.
 */
export const TestCasesBlock = ({ testPlanId }: { testPlanId: number }) => (
  <Field name={TEST_CASES_FIELD} component={TestCasesInput} testPlanId={testPlanId} />
);
