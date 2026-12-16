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
import { useDispatch } from 'react-redux';
import { Field, Fields, touch, WrappedFieldProps, WrappedFieldsProps } from 'redux-form';
import { FieldText, FieldTextFlex, SegmentedControl, Toggle, Tooltip } from '@reportportal/ui-kit';

import { createClassnames } from 'common/utils';
import { MODAL_POPUP_Z_INDEX } from 'common/constants/zIndex';
import type { TmsMilestoneRS } from 'controllers/milestone';
import type { TestPlanDto } from 'controllers/testPlan/types';
import {
  MilestoneField,
  MilestoneTestPlanPicker,
  milestoneTestPlanPickerMessages,
  useProjectHasMilestones,
} from 'pages/inside/common/milestoneTestPlanPicker';
import { TestPlanAttributes } from 'pages/inside/testPlansPage/testPlanModals/testPlanModal/testPlanAttributes';
import { messages as testPlanModalMessages } from 'pages/inside/testPlansPage/testPlanModals/testPlanModal/messages';

import type { InitialTestPlanLink, TestPlanOption } from '../types';
import {
  TEST_PLAN_DESCRIPTION_MAX_LENGTH,
  TEST_PLAN_LINK_CONTROL_FIELDS,
  TEST_PLAN_LINK_FIELD_NAMES,
  TEST_PLAN_NAME_MAX_LENGTH,
  TestPlanLinkError,
  TestPlanLinkMode,
} from './constants';
import {
  validateMilestone,
  validateNewTestPlanAttributes,
  validateNewTestPlanName,
  validateTestPlan,
} from './utils';
import { messages } from './messages';

import styles from './testPlanLinkBlock.scss';

const cx = createClassnames(styles);

const { LINK_TO_TEST_PLAN, MODE, MILESTONE, TEST_PLAN } = TEST_PLAN_LINK_FIELD_NAMES;

const CONTROL_FIELD_VALIDATORS = {
  [MILESTONE]: validateMilestone,
  [TEST_PLAN]: validateTestPlan,
};

const ERROR_MESSAGES = {
  [TestPlanLinkError.SELECT_TEST_PLAN]: messages.selectTestPlan,
  [TestPlanLinkError.TEST_PLAN_NAME_REQUIRED]: messages.testPlanNameRequired,
  [TestPlanLinkError.TEST_PLAN_NAME_TAKEN]: messages.testPlanNameTaken,
};

const useErrorText = ({ error, touched, submitFailed }: WrappedFieldProps['meta']) => {
  const { formatMessage } = useIntl();
  const message = ERROR_MESSAGES[error as keyof typeof ERROR_MESSAGES];

  return message && (touched || submitFailed) ? formatMessage(message) : undefined;
};

const NewTestPlanNameInput = ({ input, meta }: WrappedFieldProps) => {
  const { formatMessage } = useIntl();
  const error = useErrorText(meta);

  return (
    <FieldText
      {...input}
      label={formatMessage(messages.testPlanName)}
      placeholder={formatMessage(testPlanModalMessages.enterTestPlanName)}
      maxLength={TEST_PLAN_NAME_MAX_LENGTH}
      defaultWidth={false}
      error={error}
      touched={!!error}
      isRequired
    />
  );
};

const NewTestPlanDescriptionInput = ({ input }: WrappedFieldProps) => {
  const { formatMessage } = useIntl();

  return (
    <FieldTextFlex
      {...input}
      label={formatMessage(messages.testPlanDescription)}
      placeholder={formatMessage(testPlanModalMessages.addTestPlanDescription)}
      maxLength={TEST_PLAN_DESCRIPTION_MAX_LENGTH}
      maxLengthDisplay={TEST_PLAN_DESCRIPTION_MAX_LENGTH}
    />
  );
};

type TestPlanLinkControlsProps = WrappedFieldsProps & {
  hasMilestones: boolean | null;
  initialLink?: InitialTestPlanLink | null;
};

const TestPlanLinkControls = ({
  hasMilestones,
  initialLink,
  ...fields
}: TestPlanLinkControlsProps) => {
  const { formatMessage } = useIntl();
  const dispatch = useDispatch();
  const link = fields[LINK_TO_TEST_PLAN];
  const mode = fields[MODE];
  const milestone = fields[MILESTONE];
  const testPlan = fields[TEST_PLAN];

  const isLinked = !!link.input.value;
  const activeMode = (mode.input.value || TestPlanLinkMode.EXISTING) as TestPlanLinkMode;
  const selectedMilestone = (milestone.input.value || null) as TmsMilestoneRS | null;
  const selectedTestPlan = (testPlan.input.value || null) as TestPlanOption | null;
  const testPlanError = useErrorText(testPlan.meta);
  // A launch already linked to a Test Plan can always be unlinked, and linked back to that plan.
  const isToggleDisabled = hasMilestones === false && !isLinked && !initialLink;
  const tooltipRoot = document.getElementById('tooltip-root') || document.body;

  const handleLinkChange = ({ target }: ChangeEvent<HTMLInputElement>) => {
    link.input.onChange(target.checked);

    // Edit Launch: turning the link on again brings back the Test Plan the launch is linked to.
    if (target.checked && initialLink) {
      mode.input.onChange(TestPlanLinkMode.EXISTING);
      milestone.input.onChange(initialLink.milestone);
      testPlan.input.onChange(initialLink.testPlan);
    }
  };

  // The Milestone is shared by both modes: a new Milestone clears a Test Plan of the previous one.
  const handleNewModeMilestoneChange = (nextMilestone: TmsMilestoneRS | null) => {
    if (nextMilestone?.id !== selectedMilestone?.id) {
      testPlan.input.onChange(null);
    }
    milestone.input.onChange(nextMilestone);
  };

  const toggle = (
    <Toggle
      value={isLinked}
      onChange={handleLinkChange}
      disabled={isToggleDisabled}
      className={cx('test-plan-link__toggle')}
    >
      {formatMessage(messages.linkToTestPlan)}
    </Toggle>
  );

  return (
    <>
      {isToggleDisabled ? (
        <Tooltip
          content={formatMessage(milestoneTestPlanPickerMessages.noMilestonesCreatedYet)}
          placement="top"
          wrapperClassName={cx('test-plan-link__toggle-tooltip')}
          zIndex={MODAL_POPUP_Z_INDEX}
          portalRoot={tooltipRoot}
        >
          {toggle}
        </Tooltip>
      ) : (
        toggle
      )}
      <p className={cx('test-plan-link__description')}>{formatMessage(messages.description)}</p>

      {isLinked && (
        <div className={cx('test-plan-link__fields')}>
          <SegmentedControl
            className={cx('test-plan-link__modes')}
            ariaLabel={formatMessage(messages.title)}
            onChange={(value) => mode.input.onChange(value)}
            options={[TestPlanLinkMode.EXISTING, TestPlanLinkMode.NEW].map((value) => ({
              value,
              label: formatMessage(messages[value]),
              selected: value === activeMode,
            }))}
          />

          {activeMode === TestPlanLinkMode.NEW ? (
            <>
              <MilestoneField value={selectedMilestone} onChange={handleNewModeMilestoneChange} />
              <Field
                name={TEST_PLAN_LINK_FIELD_NAMES.NEW_TEST_PLAN_NAME}
                component={NewTestPlanNameInput}
                validate={validateNewTestPlanName}
              />
              <Field
                name={TEST_PLAN_LINK_FIELD_NAMES.NEW_TEST_PLAN_DESCRIPTION}
                component={NewTestPlanDescriptionInput}
              />
              <TestPlanAttributes
                name={TEST_PLAN_LINK_FIELD_NAMES.NEW_TEST_PLAN_ATTRIBUTES}
                validate={validateNewTestPlanAttributes}
              />
            </>
          ) : (
            <MilestoneTestPlanPicker
              milestone={selectedMilestone}
              // the picker needs only the id and the name of the Test Plan
              testPlan={selectedTestPlan as TestPlanDto | null}
              onMilestoneChange={milestone.input.onChange}
              onTestPlanChange={testPlan.input.onChange}
              testPlanError={testPlanError}
              onTestPlanBlur={() => dispatch(touch(testPlan.meta.form, TEST_PLAN))}
            />
          )}
        </div>
      )}
    </>
  );
};

export interface TestPlanLinkBlockProps {
  /** Shown under the block, e.g. the "Test plan changed" warning of Edit Launch. */
  notice?: ReactNode;
  /** Edit Launch: the Test Plan the launch is linked to, restored when the link is turned on again. */
  initialLink?: InitialTestPlanLink | null;
}

/**
 * The Test plan block of the launch modals: the "Link to test plan" toggle, then Existing (Milestone
 * and Test Plan) or New (a Test Plan created with the launch). It validates its own fields, so a form
 * only renders it and sends `getTestPlanLinkRQ(values)` as the launch's `testPlan`.
 */
export const TestPlanLinkBlock = ({ notice, initialLink }: TestPlanLinkBlockProps) => {
  const { formatMessage } = useIntl();
  const hasMilestones = useProjectHasMilestones();

  return (
    <div className={cx('test-plan-link')}>
      <p className={cx('test-plan-link__title')}>{formatMessage(messages.title)}</p>
      <Fields
        names={TEST_PLAN_LINK_CONTROL_FIELDS}
        component={TestPlanLinkControls}
        validate={CONTROL_FIELD_VALIDATORS}
        hasMilestones={hasMilestones}
        initialLink={initialLink}
      />
      {notice && <div className={cx('test-plan-link__notice')}>{notice}</div>}
    </div>
  );
};
