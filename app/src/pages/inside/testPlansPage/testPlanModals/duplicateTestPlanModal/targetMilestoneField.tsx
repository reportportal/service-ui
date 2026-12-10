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

import { useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  change,
  Field,
  formValueSelector,
  getFormInitialValues,
  WrappedFieldProps,
} from 'redux-form';

import type { TmsMilestoneRS } from 'controllers/milestone';
import { MilestoneField } from 'pages/inside/common/milestoneTestPlanPicker';

import { NAME_FIELD } from '../constants';
import { getNextCopyName } from './utils';

export const DUPLICATE_TEST_PLAN_FORM = 'duplicate-test-plan-modal-form';
export const TARGET_MILESTONE_FIELD = 'milestone';

const selectFormValue = formValueSelector(DUPLICATE_TEST_PLAN_FORM);
const selectInitialValues = getFormInitialValues(DUPLICATE_TEST_PLAN_FORM);

interface TargetMilestoneInputProps extends WrappedFieldProps {
  sourceName: string;
}

const TargetMilestoneInput = ({ input, sourceName }: TargetMilestoneInputProps) => {
  const dispatch = useDispatch();
  const currentName = useSelector((state) => selectFormValue(state, NAME_FIELD) as string);
  const initialName = useSelector(
    (state) => (selectInitialValues(state) as { name?: string } | undefined)?.name ?? '',
  );
  // The last name written here; until the first Milestone change it is the prefilled name. Once the
  // Name differs from it at a Milestone change, the user owns the Name and it is never replaced.
  const lastGeneratedNameRef = useRef<string | null>(null);
  const isNameEditedRef = useRef(false);
  const milestone = (input.value || null) as TmsMilestoneRS | null;

  const handleChange = (nextMilestone: TmsMilestoneRS | null) => {
    const lastGeneratedName = lastGeneratedNameRef.current ?? initialName;

    isNameEditedRef.current ||= currentName !== lastGeneratedName;

    if (!isNameEditedRef.current) {
      const nextName = getNextCopyName(sourceName, nextMilestone);

      lastGeneratedNameRef.current = nextName;
      if (nextName !== currentName) {
        dispatch(change(DUPLICATE_TEST_PLAN_FORM, NAME_FIELD, nextName));
      }
    }
    input.onChange(nextMilestone);
  };

  return <MilestoneField value={milestone} onChange={handleChange} />;
};

// The Milestone the copy is created in; the source plan stays in its own Milestone.
export const TargetMilestoneField = ({ sourceName }: { sourceName: string }) => (
  <Field name={TARGET_MILESTONE_FIELD} component={TargetMilestoneInput} sourceName={sourceName} />
);
