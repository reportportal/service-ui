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

import { useIntl } from 'react-intl';
import { SystemMessage } from '@reportportal/ui-kit';

import { createClassnames } from 'common/utils';
import type { TmsMilestoneRS } from 'controllers/milestone';
import type { TestPlanDto } from 'controllers/testPlan/types';

import { MilestoneField } from './milestoneField';
import { TestPlanField } from './testPlanField';
import { useProjectHasMilestones } from './useProjectHasMilestones';
import { messages } from './messages';
import { hasTestPlans } from './utils';

import styles from './milestoneTestPlanPicker.scss';

const cx = createClassnames(styles);

/**
 * How a Milestone without Test Plans is reported: an info message under the Milestone field
 * (Add to Test Plan) or a tooltip on the disabled Test Plan field (launch modals).
 */
export type NoTestPlansNotice = 'message' | 'tooltip';

export interface MilestoneTestPlanPickerProps {
  milestone: TmsMilestoneRS | null;
  testPlan: TestPlanDto | null;
  onMilestoneChange: (milestone: TmsMilestoneRS | null) => void;
  onTestPlanChange: (testPlan: TestPlanDto | null) => void;
  noTestPlansNotice?: NoTestPlansNotice;
  /** Shown under the Test Plan field, e.g. when the form is submitted without a Test Plan. */
  testPlanError?: string;
  onTestPlanBlur?: () => void;
}

/**
 * Two required fields: a Milestone first, then a Test Plan of that Milestone. The Test Plan field
 * is disabled until a Milestone with Test Plans is chosen, and choosing another Milestone clears it.
 */
export const MilestoneTestPlanPicker = ({
  milestone,
  testPlan,
  onMilestoneChange,
  onTestPlanChange,
  noTestPlansNotice = 'tooltip',
  testPlanError,
  onTestPlanBlur,
}: MilestoneTestPlanPickerProps) => {
  const { formatMessage } = useIntl();
  const hasMilestones = useProjectHasMilestones();

  const hasNoMilestones = hasMilestones === false;
  const isMilestoneWithoutPlans = !!milestone && !hasTestPlans(milestone);
  const noTestPlansText = formatMessage(messages.noTestPlansInMilestone);

  const handleMilestoneChange = (nextMilestone: TmsMilestoneRS | null) => {
    if (nextMilestone?.id !== milestone?.id) {
      onTestPlanChange(null);
    }
    onMilestoneChange(nextMilestone);
  };

  return (
    <div className={cx('milestone-test-plan-picker')}>
      <MilestoneField
        value={milestone}
        onChange={handleMilestoneChange}
        disabled={hasNoMilestones}
        disabledTooltip={
          hasNoMilestones ? formatMessage(messages.noMilestonesCreatedYet) : undefined
        }
        notice={
          isMilestoneWithoutPlans &&
          noTestPlansNotice === 'message' && (
            <SystemMessage mode="info">{noTestPlansText}</SystemMessage>
          )
        }
      />
      <TestPlanField
        // the options loaded for one Milestone must not be offered for another
        key={milestone?.id ?? 'none'}
        milestoneId={milestone?.id ?? null}
        value={testPlan}
        onChange={onTestPlanChange}
        disabled={isMilestoneWithoutPlans}
        disabledTooltip={
          isMilestoneWithoutPlans && noTestPlansNotice === 'tooltip' ? noTestPlansText : undefined
        }
        error={testPlanError}
        onBlur={onTestPlanBlur}
      />
    </div>
  );
};
