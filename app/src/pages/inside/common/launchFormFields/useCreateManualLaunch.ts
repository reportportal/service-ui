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

import { useCallback, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useIntl } from 'react-intl';
import { isString } from 'es-toolkit';
import { isEmpty, isNumber } from 'es-toolkit/compat';

import { URLS } from 'common/urls';
import { fetch } from 'common/utils';
import { BatchResult, getApiErrorMessage, readBatchResult } from 'common/utils/apiResponse';
import {
  batchPartialFailureNotificationAction,
  getBatchFailedIds,
} from 'common/manualLaunches/batchResultNotifications';
import { projectKeySelector } from 'controllers/project';
import { hideModalAction } from 'controllers/modal';
import {
  showErrorNotification,
  showSuccessNotification,
  showWarningNotification,
} from 'controllers/notification';
import { foldersSelector } from 'controllers/testCase';
import { getAllSubfolderIds } from 'common/utils/folderUtils';

import { getIsManualCovered } from 'pages/inside/common/testCaseList/utils';
import {
  BatchSelection,
  getTestCasesPayload,
  isPluralTarget,
} from 'pages/inside/common/bulkSelection';
import { CreateManualLaunchDto, isLaunchObject, LaunchFormData, LaunchMode } from './types';
import { ExtendedTestCase } from 'types/testCase';
import { ManualLaunchItem } from 'pages/inside/manualLaunchesPage/types';
import { generateUUID } from './utils';
import { messages } from './messages';
import {
  fetchAllTestCasesByFolderIds,
  fetchAllTestPlanTestCases,
} from '../testLibrarySidePanel/utils';

const resolveTestCaseIds = ({
  folderId,
  selectedTestCaseIds,
  submitTestCases,
  uncoveredTestsOnly,
}: {
  folderId?: number;
  selectedTestCaseIds?: number[];
  submitTestCases: ExtendedTestCase[];
  uncoveredTestsOnly?: boolean;
}): number[] => {
  if (!folderId && selectedTestCaseIds?.length) {
    if (!uncoveredTestsOnly) {
      return selectedTestCaseIds;
    }

    return selectedTestCaseIds.filter((id) => {
      const testCase = submitTestCases.find((item) => item.id === id);

      return testCase ? !getIsManualCovered(testCase.lastExecution?.status) : true;
    });
  }

  const addedTestCases = uncoveredTestsOnly
    ? submitTestCases.filter((testCase) => !getIsManualCovered(testCase.lastExecution?.status))
    : submitTestCases;

  return addedTestCases.map((testCase) => testCase.id);
};

const buildCreateManualLaunchDto = ({
  formValues,
  testCaseIds,
  selection,
  testPlanId,
}: {
  formValues: LaunchFormData;
  testCaseIds: number[];
  selection?: BatchSelection;
  testPlanId?: number | null;
}): CreateManualLaunchDto => ({
  name: isString(formValues.name) ? formValues.name : '',
  uuid: generateUUID(),
  startTime: new Date().toISOString(),
  mode: 'DEFAULT',
  ...getTestCasesPayload(testCaseIds, selection),
  attributes: (formValues.attributes || []).filter((attr) => attr.key && attr.value),
  description: formValues.description || '',
  ...(isNumber(testPlanId) && { testPlan: { id: testPlanId } }),
});

const createNewManualLaunch = async (
  projectKey: string,
  launchData: CreateManualLaunchDto,
): Promise<void> => {
  await fetch(URLS.manualLaunch(projectKey), {
    method: 'POST',
    data: launchData,
  });
};

interface AddToExistingLaunchResult {
  result: BatchResult;
  // Set when the test cases were added to the launch but syncing them to its test plan failed.
  planSyncError?: unknown;
}

const addTestCasesToExistingLaunch = async (
  projectKey: string,
  launchId: number,
  testCaseIds: number[],
  selection?: BatchSelection,
): Promise<AddToExistingLaunchResult> => {
  const response: unknown = await fetch(URLS.batchAddTestCasesToLaunch(projectKey, launchId), {
    method: 'POST',
    data: getTestCasesPayload(testCaseIds, selection),
  });
  const result = readBatchResult(response, testCaseIds.length);
  // Only the test cases that really landed in the launch go to its test plan.
  const failedTestCaseIds = getBatchFailedIds(result);
  let addedTestCaseIds: number[] = [];

  if (!isEmpty(result.successIds)) {
    addedTestCaseIds = result.successIds.map(Number);
  } else if (failedTestCaseIds.length === result.failureCount) {
    addedTestCaseIds = testCaseIds.filter((id) => !failedTestCaseIds.includes(id));
  }

  if (isEmpty(addedTestCaseIds)) {
    return { result };
  }

  try {
    const launchDetail: ManualLaunchItem = await fetch(URLS.manualLaunchById(projectKey, launchId));
    const linkedTestPlanId = launchDetail?.testPlan?.id;

    if (isNumber(linkedTestPlanId)) {
      await fetch(URLS.testPlanTestCasesBatch(projectKey, linkedTestPlanId), {
        method: 'POST',
        data: { testCaseIds: addedTestCaseIds },
      });
    }
  } catch (planSyncError) {
    return { result, planSyncError };
  }

  return { result };
};

export const useCreateManualLaunch = (
  testCases: ExtendedTestCase[],
  activeMode: LaunchMode,
  testPlanId?: number | null,
  selectedLaunchId?: number,
  folderId?: number,
  onClearSelection?: () => void,
  onSubmitSuccess?: (mode: LaunchMode) => void,
  selectedTestCaseIds?: number[],
  selection?: BatchSelection,
) => {
  const [isLoading, setIsLoading] = useState(false);
  const dispatch = useDispatch();
  const projectKey = useSelector(projectKeySelector);
  const folders = useSelector(foldersSelector);
  const { formatMessage } = useIntl();

  const showLaunchCreationError = useCallback(() => {
    dispatch(
      showErrorNotification({
        message: formatMessage(messages.launchCreationFailed),
      }),
    );
  }, [dispatch, formatMessage]);

  const getTestCasesForSubmit = useCallback(async () => {
    try {
      if (folderId) {
        return await fetchAllTestCasesByFolderIds(
          projectKey,
          getAllSubfolderIds(folderId, folders),
        );
      }

      if (isNumber(testPlanId) && !selectedTestCaseIds?.length) {
        return await fetchAllTestPlanTestCases(projectKey, testPlanId);
      }

      return testCases;
    } catch {
      showLaunchCreationError();

      return null;
    }
  }, [
    folderId,
    folders,
    projectKey,
    selectedTestCaseIds,
    showLaunchCreationError,
    testCases,
    testPlanId,
  ]);

  const finishSuccessfully = useCallback(() => {
    onSubmitSuccess?.(activeMode);
    onClearSelection?.();
    dispatch(hideModalAction());
  }, [activeMode, dispatch, onClearSelection, onSubmitSuccess]);

  const handleSubmit = useCallback(
    async (formValues: LaunchFormData) => {
      setIsLoading(true);

      // The server applies "uncovered tests only" to a selection of a Test Plan list
      const submitSelection =
        selection && formValues.uncoveredTestsOnly
          ? { ...selection, uncoveredOnly: true }
          : selection;

      const resolvedTestPlanId = testPlanId ?? formValues.testPlan?.id;
      const isWholeTestPlanSubmit =
        isNumber(resolvedTestPlanId) && !folderId && !selectedTestCaseIds?.length && !selection;
      const shouldCreateWholePlan =
        activeMode === LaunchMode.NEW && isWholeTestPlanSubmit && !formValues.uncoveredTestsOnly;

      try {
        let testCaseIds: number[] = [];
        let primaryTestCaseName: string | undefined;

        // After "Select all" the server resolves the test cases of the list
        if (!shouldCreateWholePlan && !selection) {
          const submitTestCases = await getTestCasesForSubmit();

          if (!submitTestCases) {
            return;
          }

          testCaseIds = resolveTestCaseIds({
            folderId,
            selectedTestCaseIds,
            submitTestCases,
            uncoveredTestsOnly: formValues.uncoveredTestsOnly,
          });

          if (isEmpty(testCaseIds)) {
            showLaunchCreationError();

            return;
          }

          primaryTestCaseName = submitTestCases.find(
            (testCase) => testCase.id === testCaseIds[0],
          )?.name;
        }

        if (activeMode === LaunchMode.EXISTING) {
          const launchId = isLaunchObject(formValues.name) ? formValues.name.id : selectedLaunchId;

          if (!launchId) {
            return;
          }

          const { result, planSyncError } = await addTestCasesToExistingLaunch(
            projectKey,
            launchId,
            testCaseIds,
            submitSelection,
          );

          if (result.failureCount > 0) {
            dispatch(batchPartialFailureNotificationAction(result));
          } else {
            dispatch(
              showSuccessNotification({
                message: isPluralTarget(testCaseIds, selection)
                  ? formatMessage(messages.testCasesAddedSuccess)
                  : formatMessage(messages.testCaseAddedSuccess, {
                      testCaseName: primaryTestCaseName,
                    }),
              }),
            );
          }

          if (planSyncError) {
            dispatch(
              showWarningNotification({
                message: formatMessage(messages.testPlanSyncFailed, {
                  reason: getApiErrorMessage(planSyncError) ?? '',
                }),
              }),
            );
          }

          if (result.successCount === 0) {
            // Nothing was added: keep the modal open so the user can change the selection.
            return;
          }
        } else if (activeMode === LaunchMode.NEW) {
          const launchData = buildCreateManualLaunchDto({
            formValues,
            testCaseIds,
            selection: submitSelection,
            testPlanId: resolvedTestPlanId,
          });

          await createNewManualLaunch(projectKey, launchData);

          dispatch(
            showSuccessNotification({
              message: formatMessage(messages.launchCreatedSuccess, {
                launchName: launchData.name,
              }),
            }),
          );
        } else {
          return;
        }

        finishSuccessfully();
      } catch (error: unknown) {
        const { message } = (error as Record<string, string>) ?? {};

        dispatch(
          showErrorNotification({
            message: message || formatMessage(messages.launchCreationFailed),
          }),
        );
      } finally {
        setIsLoading(false);
      }
    },
    [
      testPlanId,
      getTestCasesForSubmit,
      folderId,
      selectedTestCaseIds,
      selection,
      selectedLaunchId,
      activeMode,
      finishSuccessfully,
      dispatch,
      projectKey,
      formatMessage,
      showLaunchCreationError,
    ],
  );

  return {
    handleSubmit,
    isLoading,
  };
};
