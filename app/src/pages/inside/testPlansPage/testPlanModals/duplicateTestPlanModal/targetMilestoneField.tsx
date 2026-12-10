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

import { useDispatch, useSelector } from 'react-redux';
import { change, Field, formValueSelector, WrappedFieldProps } from 'redux-form';

import type { TmsMilestoneRS } from 'controllers/milestone';
import { MilestoneField } from 'pages/inside/common/milestoneTestPlanPicker';

import { NAME_FIELD } from '../constants';
import { getNameForTargetMilestone } from './utils';

export const DUPLICATE_TEST_PLAN_FORM = 'duplicate-test-plan-modal-form';
export const TARGET_MILESTONE_FIELD = 'milestone';

const selectFormValue = formValueSelector(DUPLICATE_TEST_PLAN_FORM);

interface TargetMilestoneInputProps extends WrappedFieldProps {
  sourceName: string;
}

const TargetMilestoneInput = ({ input, sourceName }: TargetMilestoneInputProps) => {
  const dispatch = useDispatch();
  const currentName = useSelector((state) => selectFormValue(state, NAME_FIELD) as string);
  const milestone = (input.value || null) as TmsMilestoneRS | null;

  const handleChange = (nextMilestone: TmsMilestoneRS | null) => {
    const nextName = getNameForTargetMilestone(currentName, sourceName, milestone, nextMilestone);

    if (nextName !== currentName) {
      dispatch(change(DUPLICATE_TEST_PLAN_FORM, NAME_FIELD, nextName));
    }
    input.onChange(nextMilestone);
  };

  return <MilestoneField value={milestone} onChange={handleChange} />;
};

// The Milestone the copy is created in; the source plan stays in its own Milestone.
export const TargetMilestoneField = ({ sourceName }: { sourceName: string }) => (
  <Field name={TARGET_MILESTONE_FIELD} component={TargetMilestoneInput} sourceName={sourceName} />
);
