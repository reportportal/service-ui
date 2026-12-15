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

import { ChangeEvent, ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Field, WrappedFieldProps } from 'redux-form';
import { Checkbox, FieldLabel, Radio } from '@reportportal/ui-kit';
import { isNil } from 'es-toolkit';

import { createClassnames } from 'common/utils';
import { PriorityIcon } from 'pages/inside/common/priorityIcon';
import {
  StatusOptionLabel,
  STATUS_OPTION_MESSAGES,
} from 'pages/inside/common/testCaseList/filterSidePanel';
import { messages as priorityMessages } from 'pages/inside/testCaseLibraryPage/createTestCaseModal/basicInformation/messages';
import type { TestCasePriority } from 'types/testCase';

import { TEST_CASE_FILTER_FIELD } from './constants';
import { messages } from './messages';
import { useLaunchTestCaseCounts } from './useLaunchTestCaseCounts';
import {
  ALL_TEST_CASES,
  BY_RESULTS_AND_PRIORITY,
  DEFAULT_TEST_CASE_FILTER,
  FILTER_PRIORITIES,
  FILTER_STATUSES,
  TestCaseFilterMode,
  TestCaseFilterValue,
  toggleValue,
} from './utils';

import styles from './duplicateManualLaunchModal.scss';

const cx = createClassnames(styles);

const PRIORITY_LABELS = {
  blocker: priorityMessages.priorityBlocker,
  critical: priorityMessages.priorityCritical,
  high: priorityMessages.priorityHigh,
  medium: priorityMessages.priorityMedium,
  low: priorityMessages.priorityLow,
  unspecified: priorityMessages.priorityUnspecified,
} as const satisfies Record<TestCasePriority, unknown>;

interface CheckboxGroupProps<T extends string> {
  title: string;
  values: readonly T[];
  checked: T[];
  counts?: Partial<Record<string, number>>;
  isLoading: boolean;
  renderLabel: (value: T) => ReactNode;
  onChange: (checked: T[]) => void;
}

// One group of the filter; a value without executions in the source launch is disabled.
const CheckboxGroup = <T extends string>({
  title,
  values,
  checked,
  counts,
  isLoading,
  renderLabel,
  onChange,
}: CheckboxGroupProps<T>) => (
  <div className={cx('filter-group')}>
    <span className={cx('filter-group__title')}>{title}</span>
    {values.map((value) => {
      const count = counts?.[value.toUpperCase()];

      return (
        <Checkbox
          key={value}
          value={checked.includes(value)}
          disabled={isLoading || count === 0}
          onChange={() => onChange(toggleValue(checked, value, values))}
        >
          <span className={cx('filter-group__item')}>
            {renderLabel(value)}
            {!isNil(count) && <span className={cx('filter-group__count')}>{count}</span>}
          </span>
        </Checkbox>
      );
    })}
  </div>
);

interface TestCaseFilterInputProps extends WrappedFieldProps {
  launchId: number;
}

const TestCaseFilterInput = ({ input, launchId }: TestCaseFilterInputProps) => {
  const { formatMessage } = useIntl();
  const { counts, isLoading } = useLaunchTestCaseCounts(launchId);
  const value = (input.value || DEFAULT_TEST_CASE_FILTER) as TestCaseFilterValue;

  const modeOptions = [
    { value: ALL_TEST_CASES, label: formatMessage(messages.allTestCases), disabled: false },
    {
      value: BY_RESULTS_AND_PRIORITY,
      label: formatMessage(messages.byResultsAndPriority),
      disabled: false,
    },
  ];

  const handleModeChange = (event: ChangeEvent<HTMLInputElement>) =>
    input.onChange({ ...value, mode: event.target.value as TestCaseFilterMode });

  return (
    <div className={cx('test-case-filter')}>
      <FieldLabel>{formatMessage(messages.testCases)}</FieldLabel>
      <div className={cx('test-case-filter__modes')}>
        {modeOptions.map((option) => (
          <Radio
            key={option.value}
            option={option}
            value={value.mode}
            onChange={handleModeChange}
          />
        ))}
      </div>
      {value.mode === BY_RESULTS_AND_PRIORITY && (
        <div className={cx('test-case-filter__groups')}>
          <CheckboxGroup
            title={formatMessage(messages.executionStatus)}
            values={FILTER_STATUSES}
            checked={value.statuses}
            counts={counts?.statuses}
            isLoading={isLoading}
            renderLabel={(status) => (
              <StatusOptionLabel
                status={status}
                label={formatMessage(STATUS_OPTION_MESSAGES[status])}
              />
            )}
            onChange={(statuses) => input.onChange({ ...value, statuses })}
          />
          <CheckboxGroup
            title={formatMessage(messages.priority)}
            values={FILTER_PRIORITIES}
            checked={value.priorities}
            counts={counts?.priorities}
            isLoading={isLoading}
            renderLabel={(priority) => (
              <span className={cx('filter-group__priority')}>
                <PriorityIcon priority={priority} />
                {formatMessage(PRIORITY_LABELS[priority])}
              </span>
            )}
            onChange={(priorities) => input.onChange({ ...value, priorities })}
          />
        </div>
      )}
    </div>
  );
};

/**
 * Which test cases of the source launch are copied: all of them, or those whose execution has one
 * of the checked statuses AND one of the checked priorities. Nothing checked is valid.
 */
export const TestCaseFilterField = ({ launchId }: { launchId: number }) => (
  <Field name={TEST_CASE_FILTER_FIELD} component={TestCaseFilterInput} launchId={launchId} />
);
