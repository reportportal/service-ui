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

import { useCallback, useMemo } from 'react';
import { useIntl } from 'react-intl';
import { Button, SystemMessage } from '@reportportal/ui-kit';
import { VoidFn } from '@reportportal/ui-kit/common';

import { createClassnames } from 'common/utils';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import type { TestCaseExecution } from 'controllers/manualLaunch';
import { useAddToLaunchModal } from 'pages/inside/testCaseLibraryPage/addToLaunchModal';
import { useAddTestCasesToTestPlanModal } from 'pages/inside/testCaseLibraryPage/addTestCasesToTestPlanModal/useAddTestCasesToTestPlanModal';

import { messages } from './messages';
import { getSelectedTestCases } from './utils';

import styles from './executionsBulkActions.scss';

const cx = createClassnames(styles);

interface ExecutionsBulkActionsProps {
  executions: TestCaseExecution[];
  selectedExecutionIds: number[];
  onClearSelection: VoidFn;
  /** Called before a modal opens, e.g. to cancel a pending navigation to an execution. */
  onBeforeOpenModal?: VoidFn;
}

/**
 * Add to Launch and Add to Test Plan for the selected executions of a Manual Launch (LTP-008). They
 * open the modals of the Test Case Library with the library Test Cases of the executions.
 */
export const ExecutionsBulkActions = ({
  executions,
  selectedExecutionIds,
  onClearSelection,
  onBeforeOpenModal,
}: ExecutionsBulkActionsProps) => {
  const { formatMessage } = useIntl();
  const { openModal: openAddToLaunchModal } = useAddToLaunchModal();
  const { openModal: openAddToTestPlanModal } = useAddTestCasesToTestPlanModal();

  const { testCaseIds, testCaseName } = useMemo(
    () => getSelectedTestCases(executions, selectedExecutionIds),
    [executions, selectedExecutionIds],
  );

  const infoMessage = useMemo(
    () => (
      <div className={cx('info-message')}>
        <SystemMessage mode="info">{formatMessage(messages.infoMessage)}</SystemMessage>
      </div>
    ),
    [formatMessage],
  );

  const handleAddToLaunch = useCallback(() => {
    onBeforeOpenModal?.();
    openAddToLaunchModal({
      selectedTestCaseIds: testCaseIds,
      testCaseName,
      infoMessage,
      onClearSelection,
      isUncoveredTestsCheckboxAvailable: false,
    });
  }, [
    onBeforeOpenModal,
    openAddToLaunchModal,
    testCaseIds,
    testCaseName,
    infoMessage,
    onClearSelection,
  ]);

  const handleAddToTestPlan = useCallback(() => {
    onBeforeOpenModal?.();
    openAddToTestPlanModal({ selectedTestCaseIds: testCaseIds, testCaseName, infoMessage });
  }, [onBeforeOpenModal, openAddToTestPlanModal, testCaseIds, testCaseName, infoMessage]);

  return (
    <>
      <Button variant="ghost" onClick={handleAddToLaunch}>
        {formatMessage(COMMON_LOCALE_KEYS.ADD_TO_LAUNCH)}
      </Button>
      {/* the modal can also create a Test Plan, so it is open without Test Plans too */}
      <Button variant="ghost" onClick={handleAddToTestPlan}>
        {formatMessage(COMMON_LOCALE_KEYS.ADD_TO_TEST_PLAN)}
      </Button>
    </>
  );
};
