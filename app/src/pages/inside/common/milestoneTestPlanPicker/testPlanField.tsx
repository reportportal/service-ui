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

import { useCallback } from 'react';
import { useIntl } from 'react-intl';
import { useSelector } from 'react-redux';

import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import { projectKeySelector } from 'controllers/project';
import type { TestPlanDto } from 'controllers/testPlan/types';

import { getTestPlansSearchUri } from './getTestPlansSearchUri';
import { PickerField } from './pickerField';

export interface TestPlanFieldProps {
  milestoneId: number | null;
  value: TestPlanDto | null;
  onChange: (testPlan: TestPlanDto | null) => void;
  disabled?: boolean;
  disabledTooltip?: string;
  error?: string;
  onBlur?: () => void;
}

// Required Test Plan field: the Test Plans of one Milestone, newest first, one line each.
export const TestPlanField = ({
  milestoneId,
  value,
  onChange,
  disabled,
  disabledTooltip,
  error,
  onBlur,
}: TestPlanFieldProps) => {
  const { formatMessage } = useIntl();
  const projectKey = useSelector(projectKeySelector);

  const getURI = useCallback(
    (search: string) => getTestPlansSearchUri(projectKey, milestoneId ?? 0, search),
    [projectKey, milestoneId],
  );

  return (
    <PickerField<TestPlanDto>
      label={formatMessage(COMMON_LOCALE_KEYS.TEST_PLAN_LABEL)}
      placeholder={formatMessage(COMMON_LOCALE_KEYS.SELECT_TEST_PLAN_PLACEHOLDER)}
      value={value}
      onChange={onChange}
      getURI={getURI}
      disabled={disabled || milestoneId === null}
      disabledTooltip={disabledTooltip}
      error={error}
      onBlur={onBlur}
    />
  );
};
