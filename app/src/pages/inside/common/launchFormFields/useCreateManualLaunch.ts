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
import { addTestCasesResultNotification } from 'controllers/testPlan/batchResult';
import { fetchAllFolders } from 'controllers/testCase/utils/fetchAllFolders';
import type { BatchAddTestCasesRQ } from 'controllers/testPlan/types';
import { countSubtreeTestCases } from 'common/utils/folderUtils';
import { addByFolderLaunchLimitSelector, addByFolderPlanLimitSelector } from 'controllers/appInfo';
import { resetHasTestPlansCache } from 'hooks/useHasTestPlans';

import { getIsManualCovered } from 'pages/inside/common/testCaseList/utils';
import type { BatchSelection } from 'pages/inside/common/bulkSelection';
import { CreateManualLaunchDto, isLaunchObject, LaunchFormData, LaunchMode } from './types';
import { ExtendedTestCase } from 'types/testCase';
import { ManualLaunchItem } from 'pages/inside/manualLaunchesPage/types';
import { generateUUID } from './utils';
import { messages } from './messages';
// the helpers only: the block component is not needed by the request logic
import { getTestPlanLinkRQ, isNewTestPlanRQ } from './testPlanLink/utils';
import { fetchAllTestPlanTestCases } from '../testLibrarySidePanel/utils';

const resolveTestCaseIds = ({
  selectedTestCaseIds,
  submitTestCases,
  uncoveredTestsOnly,
}: {
  selectedTestCaseIds?: number[];
  submitTestCases: ExtendedTestCase[];
  uncoveredTestsOnly?: boolean;
}): number[] => {
  if (selectedTestCaseIds?.length) {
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

export const buildCreateManualLaunchDto = ({
  formValues,
  testCaseIds,
  folderIds,
  selection,
  testPlanId,
}: {
  formValues: LaunchFormData;
  testCaseIds: number[];
  folderIds?: number[];
  selection?: BatchSelection;
  testPlanId?: number | null;
}): CreateManualLaunchDto => {
  // A launch created from a Test Plan belongs to it; otherwise the Test plan block decides.
  const testPlan = isNumber(testPlanId) ? { id: testPlanId } : getTestPlanLinkRQ(formValues);

  return {
    name: isString(formValues.name) ? formValues.name : '',
    uuid: generateUUID(),
    startTime: new Date().toISOString(),
    mode: 'DEFAULT',
    testCaseIds,
    ...(!isEmpty(folderIds) && { folderIds }),
    ...(selection && { selection }),
    attributes: (formValues.attributes || []).filter((attr) => attr.key && attr.value),
    description: formValues.description || '',
    ...(testPlan && { testPlan }),
  };
};

export const createNewManualLaunch = async (
  projectKey: string,
  launchData: CreateManualLaunchDto,
): Promise<void> => {
  await fetch(URLS.manualLaunch(projectKey), {
    method: 'POST',
    data: launchData,
  });
};

// "Select all" sends the selection; the plan sync then uses the IDs the server added.
type AddTestCasesToLaunchRQ = BatchAddTestCasesRQ & { selection?: BatchSelection };

interface AddToExistingLaunchResult {
  result: BatchResult;
  // Set when the test cases were added to the launch but syncing them to its test plan failed.
  planSyncError?: unknown;
}

// Only the test cases that really landed in the launch go to its test plan. Folders go as they are:
// the server adds their subtrees idempotently, so the plan gets the same test cases in one request.
const getPlanSyncRequest = (
  { testCaseIds = [], folderIds }: AddTestCasesToLaunchRQ,
  result: BatchResult,
): BatchAddTestCasesRQ | null => {
  if (!isEmpty(folderIds)) {
    return result.successCount > 0 ? { folderIds } : null;
  }

  const failedTestCaseIds = getBatchFailedIds(result);
  let addedTestCaseIds: number[] = [];

  if (!isEmpty(result.successIds)) {
    addedTestCaseIds = result.successIds.map(Number);
  } else if (result.successCount > 0 && failedTestCaseIds.length === result.failureCount) {
    addedTestCaseIds = testCaseIds.filter((id) => !failedTestCaseIds.includes(id));
  }

  return isEmpty(addedTestCaseIds) ? null : { testCaseIds: addedTestCaseIds };
};

const getExistingLaunchRequest = ({
  folderIds,
  selection,
  testCaseIds,
}: AddTestCasesToLaunchRQ): AddTestCasesToLaunchRQ => {
  if (!isEmpty(folderIds)) {
    return { folderIds };
  }

  return selection ? { selection } : { testCaseIds };
};

const fetchLaunchDetail = (projectKey: string, launchId: number): Promise<ManualLaunchItem> =>
  fetch(URLS.manualLaunchById(projectKey, launchId));

const addTestCasesToExistingLaunch = async (
  projectKey: string,
  launchId: number,
  request: AddTestCasesToLaunchRQ,
): Promise<AddToExistingLaunchResult> => {
  const response: unknown = await fetch(URLS.batchAddTestCasesToLaunch(projectKey, launchId), {
    method: 'POST',
    data: request,
  });
  const result = readBatchResult(response, request.testCaseIds?.length);
  const planSyncRequest = getPlanSyncRequest(request, result);

  if (!planSyncRequest) {
    return { result };
  }

  try {
    // The link is read after the add: the plan may have changed since the folder limit check.
    const launchDetail = await fetchLaunchDetail(projectKey, launchId);
    const linkedTestPlanId = launchDetail?.testPlan?.id;

    if (isNumber(linkedTestPlanId)) {
      await fetch(URLS.testPlanTestCasesBatch(projectKey, linkedTestPlanId), {
        method: 'POST',
        data: planSyncRequest,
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
  folderIds?: number[],
  onClearSelection?: () => void,
  onSubmitSuccess?: (mode: LaunchMode) => void,
  selectedTestCaseIds?: number[],
  selection?: BatchSelection,
) => {
  const [isLoading, setIsLoading] = useState(false);
  const dispatch = useDispatch();
  const projectKey = useSelector(projectKeySelector);
  const folders = useSelector(foldersSelector);
  const addByFolderLaunchLimit = useSelector(addByFolderLaunchLimitSelector);
  const addByFolderPlanLimit = useSelector(addByFolderPlanLimitSelector);
  const { formatMessage } = useIntl();

  const showLaunchCreationError = useCallback(() => {
    dispatch(
      showErrorNotification({
        message: formatMessage(messages.launchCreationFailed),
      }),
    );
  }, [dispatch, formatMessage]);

  const isFolderSubmit = !isEmpty(folderIds);

  const getTestCasesForSubmit = useCallback(async () => {
    try {
      if (isNumber(testPlanId) && !selectedTestCaseIds?.length) {
        return await fetchAllTestPlanTestCases(projectKey, testPlanId);
      }

      return testCases;
    } catch {
      showLaunchCreationError();

      return null;
    }
  }, [projectKey, selectedTestCaseIds, showLaunchCreationError, testCases, testPlanId]);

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

      const linkedTestPlan = getTestPlanLinkRQ(formValues);
      const resolvedTestPlanId =
        testPlanId ?? (isNewTestPlanRQ(linkedTestPlan) ? undefined : linkedTestPlan?.id);
      const isWholeTestPlanSubmit =
        isNumber(resolvedTestPlanId) &&
        !isFolderSubmit &&
        !selectedTestCaseIds?.length &&
        !selection;
      const shouldCreateWholePlan =
        activeMode === LaunchMode.NEW && isWholeTestPlanSubmit && !formValues.uncoveredTestsOnly;

      try {
        const existingLaunchId = isLaunchObject(formValues.name)
          ? formValues.name.id
          : selectedLaunchId;
        if (isFolderSubmit) {
          let folderTestCasesCount = countSubtreeTestCases(folderIds ?? [], folders);
          const isFolderTreeLoaded = (folderIds ?? []).every((folderId) =>
            folders.some(({ id }) => id === folderId),
          );

          // Empty folders (the tree is loaded, so 0 is a real count) have nothing to add: no request
          // and no success toast. Without the tree the server decides.
          if (isFolderTreeLoaded && folderTestCasesCount === 0) {
            return;
          }

          let folderLimit = addByFolderLaunchLimit;

          // Folders added to an existing launch also go to its test plan (see
          // addTestCasesToExistingLaunch), so a linked launch is bound by the lower of both limits.
          // The launch is loaded only when the plan limit can decide: a count between both limits,
          // or no count as a folder is missing from the loaded tree.
          const canPlanLimitDecide = isFolderTreeLoaded
            ? folderTestCasesCount > addByFolderPlanLimit &&
              folderTestCasesCount <= addByFolderLaunchLimit
            : addByFolderPlanLimit < addByFolderLaunchLimit;

          if (activeMode === LaunchMode.EXISTING && existingLaunchId && canPlanLimitDecide) {
            const launchDetail = await fetchLaunchDetail(projectKey, existingLaunchId);

            if (isNumber(launchDetail?.testPlan?.id)) {
              folderLimit = addByFolderPlanLimit;

              // The server checks only the launch limit when it adds to the launch, so the count is
              // read from the whole tree before the launch is changed.
              if (!isFolderTreeLoaded) {
                folderTestCasesCount = countSubtreeTestCases(
                  folderIds ?? [],
                  await fetchAllFolders({ projectKey }),
                );
              }
            }
          }

          // The loaded tree can be out of date: count again from the server before rejecting.
          if (isFolderTreeLoaded && folderTestCasesCount > folderLimit) {
            folderTestCasesCount = countSubtreeTestCases(
              folderIds ?? [],
              await fetchAllFolders({ projectKey }),
            );
          }

          if (folderTestCasesCount > folderLimit) {
            dispatch(
              showErrorNotification({
                messageId: 'addByFolderLimitExceeded',
                values: { count: folderTestCasesCount, limit: folderLimit },
              }),
            );

            return;
          }
        }

        let testCaseIds: number[] = [];

        // Folders and a "Select all" selection are resolved by the server, so no test case of
        // them is downloaded here.
        if (!shouldCreateWholePlan && !isFolderSubmit && !selection) {
          const submitTestCases = await getTestCasesForSubmit();

          if (!submitTestCases) {
            return;
          }

          testCaseIds = resolveTestCaseIds({
            selectedTestCaseIds,
            submitTestCases,
            uncoveredTestsOnly: formValues.uncoveredTestsOnly,
          });

          if (isEmpty(testCaseIds)) {
            showLaunchCreationError();

            return;
          }
        }

        if (activeMode === LaunchMode.EXISTING) {
          if (!existingLaunchId) {
            return;
          }

          const launchName = isLaunchObject(formValues.name) ? formValues.name.name : '';

          const { result, planSyncError } = await addTestCasesToExistingLaunch(
            projectKey,
            existingLaunchId,
            getExistingLaunchRequest({ folderIds, selection: submitSelection, testCaseIds }),
          );

          if (result.failureCount > 0) {
            dispatch(batchPartialFailureNotificationAction(result));
          } else {
            dispatch(addTestCasesResultNotification(result, launchName));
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

          if (result.successCount === 0 && result.failureCount > 0) {
            // Nothing was added because of errors: keep the modal open so the user can change the
            // selection. Test cases already in the launch are not errors: the add is complete.
            return;
          }
        } else if (activeMode === LaunchMode.NEW) {
          const launchData = buildCreateManualLaunchDto({
            formValues,
            testCaseIds,
            folderIds,
            selection: submitSelection,
            testPlanId,
          });

          await createNewManualLaunch(projectKey, launchData);

          if (isNewTestPlanRQ(launchData.testPlan)) {
            // "Add to Test Plan" checks whether a plan in a Milestone exists
            resetHasTestPlansCache();
          }

          dispatch(
            showSuccessNotification({
              message: isNewTestPlanRQ(launchData.testPlan)
                ? formatMessage(messages.launchAndTestPlanCreatedSuccess, {
                    launchName: launchData.name,
                    testPlanName: launchData.testPlan.name,
                  })
                : formatMessage(messages.launchCreatedSuccess, { launchName: launchData.name }),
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
      isFolderSubmit,
      folderIds,
      folders,
      addByFolderLaunchLimit,
      addByFolderPlanLimit,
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
