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

import { FormEvent, MouseEvent, useState, useCallback, useMemo } from 'react';
import { useIntl } from 'react-intl';
import { useDispatch } from 'react-redux';
import { InjectedFormProps } from 'redux-form';
import { Modal } from '@reportportal/ui-kit';

import { createClassnames } from 'common/utils';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import { hideModalAction } from 'controllers/modal';
import { ModalLoadingOverlay } from 'components/modalLoadingOverlay';
import { LoadingSubmitButton } from 'components/loadingSubmitButton';
import { MODAL_Z_INDEX } from 'common/constants/zIndex';

import { getIsManualCovered } from '../testCaseList/utils';
import { LaunchFormFields } from './launchFormFields';
import { DEFAULT_LAUNCH_MODES_ORDER } from './constants';
import { LaunchFormData, LaunchMode, LaunchOption, BaseLaunchModalProps } from './types';
import { useCreateManualLaunch } from './useCreateManualLaunch';
import { useLinkedLaunchesAvailability } from './useLinkedLaunchesAvailability';

import styles from './launchFormFields.scss';

const cx = createClassnames(styles);

export const BaseLaunchModal = ({
  dirty,
  pristine,
  invalid,
  handleSubmit,
  change,
  testCases,
  selectedTestCaseIds,
  selection,
  folderId,
  folderIds,
  testPlanId,
  modalTitle,
  okButtonText,
  description,
  isUncoveredTestsCheckboxAvailable,
  hideTestPlanField = false,
  defaultMode = LaunchMode.EXISTING,
  modesOrder = DEFAULT_LAUNCH_MODES_ORDER,
  linkedLaunchesTestPlanId,
  className,
  onClearSelection,
  onSubmitSuccess,
}: BaseLaunchModalProps & InjectedFormProps<LaunchFormData>) => {
  const dispatch = useDispatch();
  const { formatMessage } = useIntl();
  const [selectedMode, setSelectedMode] = useState<LaunchMode>(defaultMode);
  const [selectedLaunch, setSelectedLaunch] = useState<LaunchOption | null>(null);
  const { isChecking: isCheckingLinkedLaunches, hasLinkedLaunches } =
    useLinkedLaunchesAvailability(linkedLaunchesTestPlanId);
  const isExistingModeDisabled = !hasLinkedLaunches;
  // Without linked launches the modal opens on "Create new launch".
  const activeMode =
    isExistingModeDisabled && selectedMode === LaunchMode.EXISTING ? LaunchMode.NEW : selectedMode;

  const { handleSubmit: handleCreateLaunch, isLoading } = useCreateManualLaunch(
    testCases,
    activeMode,
    hideTestPlanField ? testPlanId : null,
    selectedLaunch?.id,
    folderIds ?? (folderId === undefined ? undefined : [folderId]),
    onClearSelection,
    onSubmitSuccess,
    selectedTestCaseIds,
    selection,
  );

  const areAllTestCasesCovered = useMemo(
    () =>
      testCases.length > 0 && testCases.every((tc) => getIsManualCovered(tc.lastExecution?.status)),
    [testCases],
  );

  const isSubmitDisabled =
    isLoading ||
    isCheckingLinkedLaunches ||
    invalid ||
    (activeMode === LaunchMode.EXISTING ? !selectedLaunch : pristine);

  const handleModeChange = useCallback(
    (mode: LaunchMode) => {
      if (mode !== activeMode) {
        setSelectedMode(mode);
        setSelectedLaunch(null);
        // Clear the name field when switching modes to prevent type conflicts
        change('name', mode === LaunchMode.NEW ? '' : null);
        // Reset uncoveredTestsOnly checkbox when switching modes
        change('uncoveredTestsOnly', false);
      }
    },
    [activeMode, change],
  );

  const trackedSubmit = handleSubmit((values: LaunchFormData) => handleCreateLaunch(values)) as (
    event?: FormEvent | MouseEvent<HTMLButtonElement>,
  ) => void;

  const handleOkClick = (event: MouseEvent<HTMLButtonElement>) => {
    trackedSubmit(event);
  };

  const okButton = {
    children: (
      <LoadingSubmitButton isLoading={isLoading}>{formatMessage(okButtonText)}</LoadingSubmitButton>
    ),
    onClick: handleOkClick,
    disabled: isSubmitDisabled,
  };

  const cancelButton = {
    children: formatMessage(COMMON_LOCALE_KEYS.CANCEL),
    disabled: isLoading,
  };

  return (
    <Modal
      scrollable
      title={modalTitle}
      okButton={okButton}
      className={className}
      cancelButton={cancelButton}
      allowCloseOutside={!dirty}
      onClose={() => dispatch(hideModalAction())}
      zIndex={MODAL_Z_INDEX}
    >
      <div className={cx('content-wrapper')}>
        <form onSubmit={trackedSubmit}>
          <div className={className ? `${className}__container` : undefined}>
            {!isCheckingLinkedLaunches && (
              <LaunchFormFields
                activeMode={activeMode}
                modesOrder={modesOrder}
                onModeChange={handleModeChange}
                onLaunchSelect={setSelectedLaunch}
                description={description}
                isUncoveredTestsCheckboxAvailable={isUncoveredTestsCheckboxAvailable}
                areAllTestCasesCovered={areAllTestCasesCovered}
                hideTestPlanField={hideTestPlanField}
                linkedLaunchesTestPlanId={linkedLaunchesTestPlanId}
                isExistingModeDisabled={isExistingModeDisabled}
              />
            )}
          </div>
        </form>
        <ModalLoadingOverlay isVisible={isLoading || isCheckingLinkedLaunches} />
      </div>
    </Modal>
  );
};
