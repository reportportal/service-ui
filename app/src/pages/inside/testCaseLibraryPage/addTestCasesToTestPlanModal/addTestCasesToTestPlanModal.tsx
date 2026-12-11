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

import { ReactNode, useMemo } from 'react';
import { useIntl } from 'react-intl';
import { useDispatch } from 'react-redux';
import { InjectedFormProps, reduxForm, SubmitHandler } from 'redux-form';

import { Modal } from '@reportportal/ui-kit';

import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import { createClassnames } from 'common/utils';
import { commonValidators } from 'common/utils/validation';
import { LoadingSubmitButton } from 'components/loadingSubmitButton';
import { hideModalAction, withModal } from 'controllers/modal';
import { MODAL_Z_INDEX } from 'common/constants/zIndex';
import { MilestoneTestPlanPicker } from 'pages/inside/common/milestoneTestPlanPicker';

import { ADD_TO_TEST_PLAN_MODAL_FORM } from './constants';
import { messages } from './messages';
import { AddTestCasesToTestPlanFormData, AddTestCasesToTestPlanModalProps } from './types';
import { useAddTestCasesToTestPlan } from './useAddTestCasesToTestPlan';

import styles from './addTestCasesToTestPlanModal.module.scss';

type AddTestCasesSubmitHandler = SubmitHandler<
  AddTestCasesToTestPlanFormData,
  AddTestCasesToTestPlanModalProps
>;

const cx = createClassnames(styles);

export const ADD_TO_TEST_PLAN_MODAL_KEY = 'addToTestPlanModalKey';

// Both fields are required: a Milestone, then a Test Plan of that Milestone.
export const validateAddToTestPlanForm = ({
  milestone,
  selectedTestPlan,
}: Partial<AddTestCasesToTestPlanFormData>) => ({
  milestone: commonValidators.requiredField(milestone),
  selectedTestPlan: commonValidators.requiredField(selectedTestPlan),
});

export const AddTestCasesToTestPlanModal = ({
  change,
  handleSubmit,
  data: { folderId, itemCount, selectedTestCaseIds, testCaseName, selection, selectedCount },
  invalid,
}: AddTestCasesToTestPlanModalProps &
  InjectedFormProps<AddTestCasesToTestPlanFormData, AddTestCasesToTestPlanModalProps>) => {
  const { formatMessage } = useIntl();
  const dispatch = useDispatch();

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
      onClose={() => dispatch(hideModalAction())}
      okButton={{
        children: (
          <LoadingSubmitButton isLoading={isAddTestCasesToTestPlanLoading}>
            {formatMessage(COMMON_LOCALE_KEYS.ADD)}
          </LoadingSubmitButton>
        ),
        type: 'submit',
        onClick: handleSubmit(addTestCasesToTestPlan) as AddTestCasesSubmitHandler,
        disabled: invalid || !selectedTestPlan || isAddTestCasesToTestPlanLoading,
      }}
      cancelButton={{
        children: formatMessage(COMMON_LOCALE_KEYS.CANCEL),
        onClick: () => dispatch(hideModalAction()),
      }}
    >
      <form onSubmit={handleSubmit(addTestCasesToTestPlan) as AddTestCasesSubmitHandler}>
        <div>
          {description && <p className={cx('description')}>{description}</p>}
          <MilestoneTestPlanPicker
            milestone={selectedMilestone}
            testPlan={selectedTestPlan}
            onMilestoneChange={setSelectedMilestone}
            onTestPlanChange={setSelectedTestPlan}
            noTestPlansNotice="message"
          />
        </div>
      </form>
    </Modal>
  );
};

export default withModal(ADD_TO_TEST_PLAN_MODAL_KEY)(
  reduxForm<AddTestCasesToTestPlanFormData, AddTestCasesToTestPlanModalProps>({
    form: ADD_TO_TEST_PLAN_MODAL_FORM,
    destroyOnUnmount: true,
    validate: validateAddToTestPlanForm,
  })(AddTestCasesToTestPlanModal),
);
