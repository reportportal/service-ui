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

import { FormEvent, MouseEvent, ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { useDispatch } from 'react-redux';
import { InjectedFormProps, reduxForm } from 'redux-form';
import { Modal, FieldText, FieldTextFlex } from '@reportportal/ui-kit';

import { createClassnames } from 'common/utils';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import { hideModalAction } from 'controllers/modal';
import { commonValidators } from 'common/utils/validation';
import { FieldErrorHint, FieldProvider } from 'components/fields';
import { ModalLoadingOverlay } from 'components/modalLoadingOverlay';
import { LoadingSubmitButton } from 'components/loadingSubmitButton';
import { commonMessages } from 'pages/inside/common/common-messages';
import type { TmsMilestoneRS } from 'controllers/milestone';

import type { TestCasesCopyValue } from '../duplicateTestPlanModal/testCasesBlock';
import { TestPlanAttributes } from './testPlanAttributes';
import { messages } from './messages';

import styles from './testPlanModal.scss';
import {
  DESCRIPTION_FIELD,
  DESCRIPTION_FIELD_MAX_LENGTH,
  NAME_FIELD,
  NAME_FIELD_MAX_LENGTH,
} from '../constants';

const cx = createClassnames(styles);

export interface Attribute {
  value: string;
  system?: boolean;
  key?: string;
  edited?: boolean;
  new?: boolean;
}

export interface TestPlanFormValues {
  name: string;
  description: string;
  attributes: Attribute[];
  milestone?: TmsMilestoneRS | null;
  /** Duplicate only: which Test Cases of the source plan the copy links. */
  testCases?: TestCasesCopyValue;
}

const isEmptyAttributeField = (value?: string) => !value?.trim();

const hasInvalidEditableAttributes = (attributes: Attribute[] = []) =>
  attributes.some(
    ({ edited, new: isNew, key, value }) =>
      (edited || isNew) && (isEmptyAttributeField(key) || isEmptyAttributeField(value)),
  );

interface TestPlanModalProps {
  title: string;
  submitButtonText: string;
  isLoading: boolean;
  requiresChanges?: boolean;
  formName: string; // eslint-disable-line react/no-unused-prop-types
  initialValues?: Partial<TestPlanFormValues>; // eslint-disable-line react/no-unused-prop-types
  /** A required Milestone field shown before the Name, bound to the `milestone` form value. */
  milestoneField?: ReactNode;
  /** Fields shown after the Description, before the attributes. */
  afterDescriptionFields?: ReactNode;
  onSubmit: (values: TestPlanFormValues) => Promise<void>;
}

export const validateTestPlanForm = (
  { name, attributes, milestone }: TestPlanFormValues,
  { milestoneField }: Pick<TestPlanModalProps, 'milestoneField'>,
) => ({
  name: commonValidators.requiredField(name),
  attributes: hasInvalidEditableAttributes(attributes)
    ? commonValidators.requiredField('')
    : undefined,
  milestone: milestoneField ? commonValidators.requiredField(milestone) : undefined,
});

export const initialValues: Partial<TestPlanFormValues> = {
  name: '',
  description: '',
  attributes: [],
};

const TestPlanModalComponent = ({
  title,
  submitButtonText,
  isLoading,
  onSubmit,
  requiresChanges,
  milestoneField,
  afterDescriptionFields,
  dirty,
  invalid,
  handleSubmit,
}: TestPlanModalProps & InjectedFormProps<TestPlanFormValues>) => {
  const dispatch = useDispatch();
  const { formatMessage } = useIntl();

  const isSubmitDisabled = requiresChanges ? isLoading || !dirty || invalid : isLoading || invalid;

  const okButton = {
    children: <LoadingSubmitButton isLoading={isLoading}>{submitButtonText}</LoadingSubmitButton>,
    onClick: handleSubmit(onSubmit) as (event: MouseEvent<HTMLButtonElement>) => void,
    disabled: isSubmitDisabled,
  };

  const cancelButton = {
    children: formatMessage(COMMON_LOCALE_KEYS.CANCEL),
    disabled: isLoading,
  };

  return (
    <Modal
      title={title}
      okButton={okButton}
      className={cx('test-plan-modal')}
      cancelButton={cancelButton}
      allowCloseOutside={!dirty}
      onClose={() => dispatch(hideModalAction())}
      scrollable
    >
      <div className={cx('test-plan-modal__content-wrapper')}>
        <form onSubmit={handleSubmit(onSubmit) as (event: FormEvent) => void}>
          <div className={cx('test-plan-modal__container')}>
            {milestoneField}
            <FieldProvider
              name={NAME_FIELD}
              placeholder={formatMessage(messages.enterTestPlanName)}
            >
              <FieldErrorHint provideHint={false}>
                <FieldText
                  label={formatMessage(COMMON_LOCALE_KEYS.NAME)}
                  defaultWidth={false}
                  isRequired
                  maxLength={NAME_FIELD_MAX_LENGTH}
                />
              </FieldErrorHint>
            </FieldProvider>
            <FieldProvider
              name={DESCRIPTION_FIELD}
              placeholder={formatMessage(messages.addTestPlanDescription)}
            >
              <FieldErrorHint provideHint={false}>
                <FieldTextFlex
                  label={formatMessage(commonMessages.description)}
                  value=""
                  maxLength={DESCRIPTION_FIELD_MAX_LENGTH}
                  maxLengthDisplay={DESCRIPTION_FIELD_MAX_LENGTH}
                />
              </FieldErrorHint>
            </FieldProvider>
            {afterDescriptionFields}
            <TestPlanAttributes />
          </div>
        </form>
        <ModalLoadingOverlay isVisible={isLoading} />
      </div>
    </Modal>
  );
};

const CreateTestPlanModalForm = reduxForm<TestPlanFormValues, TestPlanModalProps>({
  form: 'create-test-plan-modal-form',
  enableReinitialize: true,
  validate: validateTestPlanForm,
})(TestPlanModalComponent);

const EditTestPlanModalForm = reduxForm<TestPlanFormValues, TestPlanModalProps>({
  form: 'edit-test-plan-modal-form',
  enableReinitialize: true,
  validate: validateTestPlanForm,
})(TestPlanModalComponent);

const DuplicateTestPlanModalForm = reduxForm<TestPlanFormValues, TestPlanModalProps>({
  form: 'duplicate-test-plan-modal-form',
  enableReinitialize: true,
  // The preselected Milestone arrives after the modal opens. Without this, redux-form puts the new
  // initial values in the same update that skips validation, and the stale "Milestone is required"
  // error keeps Duplicate disabled until the user edits a field.
  keepDirtyOnReinitialize: true,
  validate: validateTestPlanForm,
})(TestPlanModalComponent);

const TEST_PLAN_MODAL_FORMS: Record<
  TestPlanModalProps['formName'],
  typeof CreateTestPlanModalForm
> = {
  'create-test-plan-modal-form': CreateTestPlanModalForm,
  'edit-test-plan-modal-form': EditTestPlanModalForm,
  'duplicate-test-plan-modal-form': DuplicateTestPlanModalForm,
};

export const TestPlanModal = (props: TestPlanModalProps) => {
  const FormWrapper = TEST_PLAN_MODAL_FORMS[props.formName];

  return <FormWrapper {...props} initialValues={props.initialValues || initialValues} />;
};
