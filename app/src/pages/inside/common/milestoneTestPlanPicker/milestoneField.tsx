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

import { ReactNode, useCallback } from 'react';
import { useIntl } from 'react-intl';
import { useSelector } from 'react-redux';
import { AutocompleteOption } from '@reportportal/ui-kit/autocompletes';

import { createClassnames } from 'common/utils';
import { projectKeySelector } from 'controllers/project';
import type { TmsMilestoneRS } from 'controllers/milestone';

import { getMilestonesSearchUri } from './getMilestonesSearchUri';
import { PickerField, PickerFieldProps } from './pickerField';
import { messages } from './messages';
import { formatMilestoneDates } from './utils';

import styles from './milestoneTestPlanPicker.scss';

const cx = createClassnames(styles);

const renderMilestoneOption: PickerFieldProps<TmsMilestoneRS>['renderOption'] = (
  milestone,
  index,
  _isNew,
  getItemProps,
) => (
  <AutocompleteOption {...getItemProps?.({ item: milestone, index })} key={milestone.id}>
    <>
      <p className={cx('milestone-option__name')}>{milestone.name}</p>
      <p className={cx('milestone-option__dates')}>{formatMilestoneDates(milestone)}</p>
    </>
  </AutocompleteOption>
);

export interface MilestoneFieldProps {
  value: TmsMilestoneRS | null;
  onChange: (milestone: TmsMilestoneRS | null) => void;
  disabled?: boolean;
  disabledTooltip?: string;
  notice?: ReactNode;
  /** Shown in the open list when it has no Milestones. */
  emptyListMessage?: string;
}

// Required Milestone field: Milestones in the order of the Milestones page, dates as a second line.
export const MilestoneField = ({
  value,
  onChange,
  disabled,
  disabledTooltip,
  notice,
  emptyListMessage,
}: MilestoneFieldProps) => {
  const { formatMessage } = useIntl();
  const projectKey = useSelector(projectKeySelector);

  const getURI = useCallback(
    (search: string) => getMilestonesSearchUri(projectKey, search),
    [projectKey],
  );

  return (
    <PickerField<TmsMilestoneRS>
      label={formatMessage(messages.milestoneLabel)}
      placeholder={formatMessage(messages.selectMilestonePlaceholder)}
      value={value}
      onChange={onChange}
      getURI={getURI}
      renderOption={renderMilestoneOption}
      disabled={disabled}
      disabledTooltip={disabledTooltip}
      notice={notice}
      emptyListMessage={emptyListMessage}
    />
  );
};
