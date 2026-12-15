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

import { Field, FormSection, WrappedFieldProps } from 'redux-form';

import type { TmsMilestoneRS } from 'controllers/milestone';
import { MilestoneField } from 'pages/inside/common/milestoneTestPlanPicker';
import { TestPlanFormFields } from 'pages/inside/testPlansPage/testPlanModals/testPlanModal';

import { MILESTONE_FIELD_NAME, NEW_TEST_PLAN_SECTION } from './constants';

interface MilestoneInputProps extends WrappedFieldProps {
  emptyListMessage?: string;
}

const MilestoneInput = ({ input, emptyListMessage }: MilestoneInputProps) => (
  <MilestoneField
    value={(input.value || null) as TmsMilestoneRS | null}
    onChange={input.onChange}
    emptyListMessage={emptyListMessage}
  />
);

interface NewTestPlanFieldsProps {
  className?: string;
  /** Shown in the Milestone list when the project has no Milestones. */
  emptyMilestonesMessage?: string;
}

// "Create new test plan": the Milestone, then the fields of Create Test Plan, kept in their own
// form section so that switching to "Add to existing test plan" keeps them.
export const NewTestPlanFields = ({
  className,
  emptyMilestonesMessage,
}: NewTestPlanFieldsProps) => (
  <FormSection name={NEW_TEST_PLAN_SECTION} className={className}>
    <Field
      name={MILESTONE_FIELD_NAME}
      component={MilestoneInput}
      emptyListMessage={emptyMilestonesMessage}
    />
    <TestPlanFormFields />
  </FormSection>
);
