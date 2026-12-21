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

import { useCallback, ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { useTracking } from 'react-tracking';
import { reduxForm, InjectedFormProps } from 'redux-form';
import { Modal } from '@reportportal/ui-kit';
import { VoidFn } from '@reportportal/ui-kit/common';

import {
  MOVE_DESTINATION_STATUS,
  TEST_CASE_LIBRARY_EVENTS,
  type MoveDestinationStatusType,
} from 'analyticsEvents/testCaseLibraryPageEvents';
import { UseModalData } from 'common/hooks';
import { createClassnames } from 'common/utils';
import { withModal } from 'controllers/modal';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import { ModalLoadingOverlay } from 'components/modalLoadingOverlay';
import { MODAL_Z_INDEX } from 'common/constants/zIndex';
import { ExtendedTestCase } from 'types/testCase';

import { ButtonSwitcherOption } from 'pages/inside/common/buttonSwitcher';

import { DestinationFolderSwitch } from '../testCaseFolders/shared/DestinationFolderSwitch';
import { commonFolderMessages } from '../testCaseFolders/modals/commonFolderMessages';
import { useFolderModalMode } from '../hooks/useFolderModalMode';
import { useModalButtons } from 'hooks/useModalButtons';
import { BatchSelection } from 'pages/inside/common/bulkSelection';
import { validateFolderModalForm } from '../utils/validateFolderModalForm';
import { getFolderFromFormValues } from '../utils/getFolderFromFormValues';
import { FolderModalFormValues, FOLDER_MODAL_INITIAL_VALUES } from '../utils/folderModalFormConfig';
import { useTestCase } from '../hooks/useTestCase';
import { messages } from './messages';

import styles from './moveTestCaseModal.scss';

const cx = createClassnames(styles);

export const MOVE_TEST_CASE_MODAL_KEY = 'moveTestCaseModalKey';
const MOVE_TEST_CASE_FORM = 'moveTestCaseForm';

export interface MoveTestCaseModalData {
  testCase?: ExtendedTestCase;
  selectedTestCaseIds?: number[];
  // "Select all": the test cases of the list; selectedCount is their number
  selection?: BatchSelection;
  selectedCount?: number;
  sourceFolderDeltasMap?: Record<string, number>;
  onClearSelection?: VoidFn;
}

type MoveTestCaseModalProps = UseModalData<MoveTestCaseModalData>;

const MoveTestCaseModal = reduxForm<FolderModalFormValues, MoveTestCaseModalProps>({
  form: MOVE_TEST_CASE_FORM,
  destroyOnUnmount: true,
  initialValues: FOLDER_MODAL_INITIAL_VALUES,
  shouldValidate: () => true,
  validate: (values) => validateFolderModalForm(values),
})(({
  dirty,
  pristine,
  invalid,
  data: {
    testCase,
    selectedTestCaseIds = [],
    selection,
    selectedCount = selectedTestCaseIds.length,
    sourceFolderDeltasMap = {},
    onClearSelection,
  },
  handleSubmit,
  change,
}: MoveTestCaseModalProps & InjectedFormProps<FolderModalFormValues, MoveTestCaseModalProps>) => {
  const { formatMessage } = useIntl();
  const { trackEvent } = useTracking();
  const { isLoading, patchTestCase, batchMove } = useTestCase();
  const { currentMode, handleModeChange } = useFolderModalMode({ change });

  const isBatch = selectedCount > 0;

  const destinationStatus: MoveDestinationStatusType =
    currentMode === ButtonSwitcherOption.NEW
      ? MOVE_DESTINATION_STATUS.NEW_FOLDER
      : MOVE_DESTINATION_STATUS.EXISTING_FOLDER;

  const moveTestCase = useCallback(
    async (values: FolderModalFormValues) => {
      if (!testCase) {
        return;
      }

      await patchTestCase({
        testCaseId: testCase.id,
        destinationFolder: getFolderFromFormValues(values),
        testCasesSourceFolderId: testCase.testFolder?.id,
        successMessageId: 'testCaseMovedSuccess',
        errorMessageId: 'testCaseMoveFailed',
      });
    },
    [testCase, patchTestCase],
  );

  const batchMoveTestCases = useCallback(
    async (values: FolderModalFormValues) => {
      const destinationFolder = getFolderFromFormValues(values);

      if (destinationFolder) {
        await batchMove({
          testCaseIds: selectedTestCaseIds,
          selection,
          destinationFolder,
          sourceFolderDeltasMap,
          onSuccess: onClearSelection,
        });
      }
    },
    [selectedTestCaseIds, selection, sourceFolderDeltasMap, onClearSelection, batchMove],
  );

  const onSubmit = useCallback(
    async (values: FolderModalFormValues) => {
      if (isBatch) {
        trackEvent(TEST_CASE_LIBRARY_EVENTS.submitBulkMoveToFolder(destinationStatus));
        await batchMoveTestCases(values);
      } else {
        trackEvent(
          TEST_CASE_LIBRARY_EVENTS.submitMoveTestCase(
            destinationStatus,
            testCase ? String(testCase.id) : undefined,
          ),
        );
        await moveTestCase(values);
      }
    },
    [isBatch, batchMoveTestCases, moveTestCase, trackEvent, destinationStatus, testCase],
  );

  const { okButton, cancelButton, hideModal } = useModalButtons({
    okButtonText: formatMessage(COMMON_LOCALE_KEYS.MOVE),
    isLoading,
    isSubmitButtonDisabled: pristine || invalid,
    onSubmit: handleSubmit(onSubmit) as VoidFn,
  });

  const description = isBatch
    ? formatMessage(messages.moveTestCasesDescription, {
        count: selectedCount,
        b: (text: ReactNode) => <b>{text}</b>,
      })
    : formatMessage(messages.moveTestCaseDescription, {
        testCaseName: testCase?.name,
        b: (text: ReactNode) => <b>{text}</b>,
      });

  const excludeFolderIds = testCase?.testFolder?.id ? [testCase.testFolder.id] : [];

  return (
    <Modal
      title={
        isBatch ? formatMessage(messages.moveToFolder) : formatMessage(messages.moveTestCaseTitle)
      }
      okButton={okButton}
      cancelButton={cancelButton}
      allowCloseOutside={!dirty}
      onClose={hideModal}
      zIndex={MODAL_Z_INDEX}
    >
      <form className={cx('move-test-case-modal__form')}>
        <DestinationFolderSwitch
          formName={MOVE_TEST_CASE_FORM}
          description={description}
          existingFolderButtonLabel={formatMessage(commonFolderMessages.moveToExistingFolder)}
          newFolderButtonLabel={formatMessage(commonFolderMessages.createNewFolder)}
          rootFolderToggleLabel={formatMessage(commonFolderMessages.createAsRootFolder)}
          currentMode={currentMode}
          excludeFolderIds={excludeFolderIds}
          change={change}
          onModeChange={handleModeChange}
        />
        <ModalLoadingOverlay isVisible={isLoading} />
      </form>
    </Modal>
  );
});

export default withModal(MOVE_TEST_CASE_MODAL_KEY)(MoveTestCaseModal);
