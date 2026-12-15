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

import { FC, useEffect, useMemo, useRef } from 'react';
import { useIntl } from 'react-intl';
import { useDispatch } from 'react-redux';
import { InjectedFormProps, reduxForm } from 'redux-form';
import { Modal, SystemMessage } from '@reportportal/ui-kit';
import { noop } from 'es-toolkit';
import { VoidFn } from '@reportportal/ui-kit/common';

import { createClassnames } from 'common/utils';
import { apiErrorNotificationAction } from 'common/manualLaunches/batchResultNotifications';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import { INCOMPLETE_ATTRIBUTE_ERROR } from 'common/utils/validation/constants';
import { useTextareaAutoResize } from 'common/hooks';
import { LoadingSubmitButton } from 'components/loadingSubmitButton';
import { ModalLoadingOverlay } from 'components/modalLoadingOverlay';
import type { Attribute } from 'pages/inside/common/launchFormFields/types';
import { NewLaunchFields } from 'pages/inside/common/launchFormFields/newLaunchFields';
import { LAUNCH_FORM_FIELD_NAMES } from 'pages/inside/common/launchFormFields/constants';
import {
  getInitialTestPlanLinkValues,
  InitialTestPlanLink,
} from 'pages/inside/common/launchFormFields/testPlanLink';
import { useSourceMilestone } from 'pages/inside/testPlansPage/testPlanModals/duplicateTestPlanModal/useSourceMilestone';
import { useModalButtons } from 'hooks/useModalButtons';

import type { ManualLaunchData } from '../editManualLaunchModal/types';
import { DUPLICATE_MANUAL_LAUNCH_FORM } from './constants';
import { messages } from './messages';
import { TestCaseFilterField } from './testCaseFilterField';
import { DuplicateLaunchFormData, useDuplicateManualLaunch } from './useDuplicateManualLaunch';
import { getLaunchCopyName } from './utils';

import styles from './duplicateManualLaunchModal.scss';

const cx = createClassnames(styles);

export interface DuplicateManualLaunchModalProps {
  data: ManualLaunchData;
  onSuccess?: VoidFn;
}

interface DuplicateManualLaunchFormProps extends DuplicateManualLaunchModalProps {
  initialTestPlanLink: InitialTestPlanLink | null;
  isTestPlanLoading: boolean;
}

const DuplicateManualLaunchModalComponent = ({
  data,
  onSuccess = noop,
  initialTestPlanLink,
  isTestPlanLoading,
  handleSubmit,
  invalid,
  dirty,
}: DuplicateManualLaunchFormProps &
  InjectedFormProps<DuplicateLaunchFormData, DuplicateManualLaunchFormProps>) => {
  const { formatMessage } = useIntl();
  const descriptionRef = useRef<HTMLTextAreaElement | null>(null);

  useTextareaAutoResize(descriptionRef);

  const { handleSubmit: duplicateLaunch, isLoading } = useDuplicateManualLaunch({
    launchId: data.id,
    onSuccess,
  });

  const onSubmit = useMemo(
    // redux-form stays submitting until the request settles
    () => (formValues: DuplicateLaunchFormData) => duplicateLaunch(formValues).catch(noop),
    [duplicateLaunch],
  );

  // As in Create Launch, Add to Launch and Edit Launch: Duplicate is disabled while the form is
  // invalid. The copy opens pre-filled and valid, so no change is required to submit it.
  const { okButton, cancelButton, hideModal } = useModalButtons({
    okButtonText: (
      <LoadingSubmitButton isLoading={isLoading}>
        {formatMessage(COMMON_LOCALE_KEYS.DUPLICATE)}
      </LoadingSubmitButton>
    ),
    isLoading,
    isSubmitButtonDisabled: invalid || isTestPlanLoading,
    onSubmit: handleSubmit(onSubmit) as VoidFn,
  });

  return (
    <Modal
      title={formatMessage(messages.duplicateLaunch)}
      okButton={okButton}
      cancelButton={cancelButton}
      // the modal stays open while the copy is created: the request closes it when it succeeds
      allowCloseOutside={!dirty && !isLoading}
      onClose={isLoading ? noop : hideModal}
      className={cx('duplicate-manual-launch-modal')}
      scrollable
    >
      <form
        onSubmit={handleSubmit(onSubmit) as (event: React.FormEvent) => void}
        className={cx('duplicate-manual-launch-modal__form')}
      >
        <SystemMessage mode="info">{formatMessage(messages.infoMessage)}</SystemMessage>
        <NewLaunchFields
          hideTestPlanField={false}
          descriptionRef={descriptionRef}
          initialTestPlanLink={initialTestPlanLink}
          autocompleteProps={{
            useFixedPositioning: true,
            keyMenuClassName: 'attribute-key-dropdown',
            valueMenuClassName: 'attribute-value-dropdown',
          }}
        />
        <TestCaseFilterField launchId={data.id} />
        <ModalLoadingOverlay isVisible={isTestPlanLoading} />
      </form>
    </Modal>
  );
};

const DuplicateManualLaunchModalReduxForm = reduxForm<
  DuplicateLaunchFormData,
  DuplicateManualLaunchFormProps
>({
  form: DUPLICATE_MANUAL_LAUNCH_FORM,
  destroyOnUnmount: true,
  enableReinitialize: true,
  // the Milestone of the source launch's Test Plan arrives after the form opens
  keepDirtyOnReinitialize: true,
  validate: (values) => {
    const errors: Partial<Record<keyof DuplicateLaunchFormData, string>> = {};

    if (
      Array.isArray(values.attributes) &&
      values.attributes.some((attr: Attribute) => attr.edited)
    ) {
      errors.attributes = INCOMPLETE_ATTRIBUTE_ERROR;
    }

    return errors;
  },
})(DuplicateManualLaunchModalComponent);

export const DuplicateManualLaunchModal: FC<DuplicateManualLaunchModalProps> = (props) => {
  const { testPlan } = props.data;
  const dispatch = useDispatch();
  // The Test plan block is preselected with the Test Plan of the source launch.
  const {
    milestone,
    isLoading: isTestPlanLoading,
    error: milestoneError,
  } = useSourceMilestone(testPlan?.milestone?.id);

  // The Milestone field stays empty if it cannot be loaded: say why, so the user picks it again.
  useEffect(() => {
    if (milestoneError) {
      dispatch(apiErrorNotificationAction(milestoneError));
    }
  }, [dispatch, milestoneError]);

  const initialTestPlanLink = useMemo(
    () => (testPlan ? { milestone, testPlan: { id: testPlan.id, name: testPlan.name } } : null),
    [milestone, testPlan],
  );

  const initialValues = useMemo(
    () => ({
      [LAUNCH_FORM_FIELD_NAMES.NAME]: getLaunchCopyName(props.data.name),
      [LAUNCH_FORM_FIELD_NAMES.DESCRIPTION]: props.data.description || '',
      [LAUNCH_FORM_FIELD_NAMES.ATTRIBUTES]: props.data.attributes || [],
      ...getInitialTestPlanLinkValues(initialTestPlanLink),
    }),
    [props.data, initialTestPlanLink],
  );

  return (
    <DuplicateManualLaunchModalReduxForm
      {...props}
      initialValues={initialValues}
      initialTestPlanLink={initialTestPlanLink}
      isTestPlanLoading={isTestPlanLoading}
    />
  );
};
