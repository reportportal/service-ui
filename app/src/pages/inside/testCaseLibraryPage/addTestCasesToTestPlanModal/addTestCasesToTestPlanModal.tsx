/*
 * Copyright 2025 EPAM Systems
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

import { ReactNode, useEffect, useMemo } from 'react';
import { useIntl } from 'react-intl';
import { useDispatch, useSelector } from 'react-redux';
import { formValueSelector, InjectedFormProps, reduxForm, SubmitHandler } from 'redux-form';

import { Modal, SegmentedControl } from '@reportportal/ui-kit';

import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import { createClassnames } from 'common/utils';
import { commonValidators } from 'common/utils/validation';
import { LoadingSubmitButton } from 'components/loadingSubmitButton';
import { hideModalAction, withModal } from 'controllers/modal';
import { MODAL_Z_INDEX } from 'common/constants/zIndex';
import type { TmsMilestoneRS } from 'controllers/milestone';
import {
  MilestoneTestPlanPicker,
  milestoneTestPlanPickerMessages,
  useProjectHasMilestones,
} from 'pages/inside/common/milestoneTestPlanPicker';
import {
  validateTestPlanForm,
  type TestPlanFormValues,
} from 'pages/inside/testPlansPage/testPlanModals/testPlanModal';

import {
  ADD_TO_TEST_PLAN_MODAL_FORM,
  AddToTestPlanMode,
  MODE_FIELD_NAME,
  NEW_TEST_PLAN_SECTION,
} from './constants';
import { messages } from './messages';
import {
  AddTestCasesToTestPlanFormData,
  AddTestCasesToTestPlanModalProps,
  AddToTestPlanFieldError,
} from './types';
import { useAddTestCasesToTestPlan } from './useAddTestCasesToTestPlan';
import { useCreateTestPlanWithTestCases } from './useCreateTestPlanWithTestCases';
import { NewTestPlanFields } from './newTestPlanFields';

import styles from './addTestCasesToTestPlanModal.module.scss';

type AddTestCasesSubmitHandler = SubmitHandler<
  AddTestCasesToTestPlanFormData,
  AddTestCasesToTestPlanModalProps
>;

const cx = createClassnames(styles);

const selectFormValue = formValueSelector(ADD_TO_TEST_PLAN_MODAL_FORM);

export const ADD_TO_TEST_PLAN_MODAL_KEY = 'addToTestPlanModalKey';

const normalizeName = (name: string) => name.trim().toLocaleLowerCase();

const isNameTakenInMilestone = (name?: string, milestone?: TmsMilestoneRS | null) =>
  !!name?.trim() &&
  !!milestone?.testPlans?.some((testPlan) => normalizeName(testPlan.name) === normalizeName(name));

// Create Test Plan validation with a required Milestone, and a name not used in that Milestone.
const validateNewTestPlan = (newTestPlan: Partial<TestPlanFormValues> = {}) => {
  const errors = validateTestPlanForm(newTestPlan as TestPlanFormValues, { milestoneField: true });

  return {
    ...errors,
    name:
      errors.name ||
      (isNameTakenInMilestone(newTestPlan.name, newTestPlan.milestone)
        ? 'testPlanNameExistsHint'
        : undefined),
  };
};

// Only the chosen option is validated: "Create new test plan" needs a Milestone and a Name,
// "Add to existing test plan" a Milestone, then a Test Plan of that Milestone.
export const validateAddToTestPlanForm = ({
  mode,
  milestone,
  selectedTestPlan,
  newTestPlan,
}: Partial<AddTestCasesToTestPlanFormData>) =>
  mode === AddToTestPlanMode.EXISTING
    ? {
        milestone: commonValidators.requiredField(milestone),
        selectedTestPlan: commonValidators.requiredField(selectedTestPlan),
      }
    : { [NEW_TEST_PLAN_SECTION]: validateNewTestPlan(newTestPlan) };

export const AddTestCasesToTestPlanModal = ({
  change,
  handleSubmit,
  data,
  invalid,
}: AddTestCasesToTestPlanModalProps &
  InjectedFormProps<
    AddTestCasesToTestPlanFormData,
    AddTestCasesToTestPlanModalProps,
    AddToTestPlanFieldError
  >) => {
  const {
    folderId,
    itemCount,
    selectedTestCaseIds,
    testCaseName,
    infoMessage,
    selection,
    selectedCount,
  } = data;
  const { formatMessage } = useIntl();
  const dispatch = useDispatch();
  const hasMilestones = useProjectHasMilestones();
  const hasNoMilestones = hasMilestones === false;

  const isFromFolder = folderId && !selectedTestCaseIds;
  const testCaseCount = isFromFolder
    ? itemCount
    : (selectedCount ?? selectedTestCaseIds?.length ?? 0);

  const {
    isAddTestCasesToTestPlanLoading,
    selectedMilestone,
    selectedTestPlan,
    setSelectedMilestone,
    setSelectedTestPlan,
    addTestCasesToTestPlan,
  } = useAddTestCasesToTestPlan({
    folderId,
    itemCount,
    selectedTestCaseIds,
    selection,
    selectedCount,
    change,
  });
  const { isCreateTestPlanLoading, createTestPlanWithTestCases } =
    useCreateTestPlanWithTestCases(data);

  const mode = useSelector((state) => selectFormValue(state, MODE_FIELD_NAME) as AddToTestPlanMode);
  const isCreateMode = mode !== AddToTestPlanMode.EXISTING;
  const isLoading = isAddTestCasesToTestPlanLoading || isCreateTestPlanLoading;
  const onSubmit = handleSubmit(
    isCreateMode ? createTestPlanWithTestCases : addTestCasesToTestPlan,
  ) as AddTestCasesSubmitHandler;
  const noMilestonesText = formatMessage(milestoneTestPlanPickerMessages.noMilestonesCreatedYet);

  // without Milestones only "Create new test plan" is left
  useEffect(() => {
    if (hasNoMilestones && !isCreateMode) {
      change(MODE_FIELD_NAME, AddToTestPlanMode.CREATE);
    }
  }, [hasNoMilestones, isCreateMode, change]);

  const modeOptions = useMemo(
    () => [
      {
        value: AddToTestPlanMode.CREATE,
        label: formatMessage(messages.createNewTestPlan),
        selected: isCreateMode,
      },
      {
        value: AddToTestPlanMode.EXISTING,
        label: formatMessage(messages.addToExistingTestPlan),
        selected: !isCreateMode,
        disabled: hasNoMilestones,
        tooltip: hasNoMilestones ? noMilestonesText : undefined,
      },
    ],
    [formatMessage, isCreateMode, hasNoMilestones, noMilestonesText],
  );

  // the intro counts the Test Cases, or names a single one when its name is known
  const description = useMemo(() => {
    const bold = (value: ReactNode) => <b className={cx('selected-test-cases')}>{value}</b>;

    if (testCaseCount > 1) {
      return formatMessage(messages.description, { testPlansQuantity: testCaseCount, bold });
    }

    return testCaseName ? formatMessage(messages.singleDescription, { testCaseName, bold }) : null;
  }, [formatMessage, testCaseCount, testCaseName]);

  return (
    <Modal
      title={formatMessage(COMMON_LOCALE_KEYS.ADD_TO_TEST_PLAN)}
      zIndex={MODAL_Z_INDEX}
      scrollable
      onClose={() => dispatch(hideModalAction())}
      okButton={{
        children: (
          <LoadingSubmitButton isLoading={isLoading}>
            {formatMessage(COMMON_LOCALE_KEYS.ADD)}
          </LoadingSubmitButton>
        ),
        type: 'submit',
        onClick: onSubmit,
        // the picker values are not registered fields, so redux-form does not count their errors
        disabled: invalid || isLoading || (!isCreateMode && !selectedTestPlan),
      }}
      cancelButton={{
        children: formatMessage(COMMON_LOCALE_KEYS.CANCEL),
        onClick: () => dispatch(hideModalAction()),
      }}
    >
      <form onSubmit={onSubmit}>
        <div>
          {description && <p className={cx('description')}>{description}</p>}
          {infoMessage}
          <SegmentedControl
            className={cx('mode')}
            ariaLabel={formatMessage(COMMON_LOCALE_KEYS.ADD_TO_TEST_PLAN)}
            options={modeOptions}
            onChange={(value) => change(MODE_FIELD_NAME, value)}
          />
          {isCreateMode ? (
            <NewTestPlanFields
              className={cx('fields')}
              emptyMilestonesMessage={hasNoMilestones ? noMilestonesText : undefined}
            />
          ) : (
            <MilestoneTestPlanPicker
              milestone={selectedMilestone}
              testPlan={selectedTestPlan}
              onMilestoneChange={setSelectedMilestone}
              onTestPlanChange={setSelectedTestPlan}
              noTestPlansNotice="message"
            />
          )}
        </div>
      </form>
    </Modal>
  );
};

export default withModal(ADD_TO_TEST_PLAN_MODAL_KEY)(
  reduxForm<
    AddTestCasesToTestPlanFormData,
    AddTestCasesToTestPlanModalProps,
    AddToTestPlanFieldError
  >({
    form: ADD_TO_TEST_PLAN_MODAL_FORM,
    destroyOnUnmount: true,
    initialValues: { mode: AddToTestPlanMode.CREATE },
    validate: validateAddToTestPlanForm,
  })(AddTestCasesToTestPlanModal),
);
