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

import { useCallback } from 'react';
import { isEmpty } from 'es-toolkit/compat';
import { useDispatch, useSelector } from 'react-redux';

import { fetch } from 'common/utils';
import { getApiErrorMessage, readBatchResult } from 'common/utils/apiResponse';
import { URLS } from 'common/urls';
import { useDebouncedSpinner, useNotification } from 'common/hooks';
import { projectKeySelector } from 'controllers/project';
import { activeTestPlanSelector } from 'controllers/testPlan';
import {
  addTestCasesResultNotification,
  batchPartialFailureNotification,
} from 'controllers/testPlan/batchResult';
import type { BatchAddTestCasesRQ } from 'controllers/testPlan/types';
import { useTestPlanId } from 'hooks/useTypedSelector';

import { useReloadActiveTestPlan } from './useReloadActiveTestPlan';

export const useAddTestCasesToCurrentTestPlan = () => {
  const dispatch = useDispatch();
  const projectKey = useSelector(projectKeySelector);
  const testPlanId = useTestPlanId();
  const testPlanName = useSelector(activeTestPlanSelector)?.name ?? '';
  const { showErrorNotification } = useNotification();
  const { isLoading, showSpinner, hideSpinner } = useDebouncedSpinner();
  const reloadActiveTestPlan = useReloadActiveTestPlan();

  // Resolves to the ids of the requested test cases the plan holds after the add (also those that
  // were already in it), or null when the add failed or was partial.
  const addTestCasesToCurrentTestPlan = useCallback(
    async (request: BatchAddTestCasesRQ): Promise<number[] | null> => {
      const numericTestPlanId = Number(testPlanId);

      if (!numericTestPlanId) {
        return null;
      }

      try {
        showSpinner();

        const response: unknown = await fetch(
          URLS.testPlanTestCasesBatch(projectKey, numericTestPlanId),
          {
            method: 'post',
            data: request,
          },
        );
        const batchResult = readBatchResult(response, request.testCaseIds?.length);

        reloadActiveTestPlan();

        if (batchResult.failureCount > 0) {
          // the library panel keeps the selection so the user sees what was not added
          dispatch(batchPartialFailureNotification(batchResult));

          return null;
        }

        dispatch(addTestCasesResultNotification(batchResult, testPlanName));

        // the plan holds the added test cases and the skipped ones it already had
        const planTestCaseIds = [...batchResult.successIds, ...(batchResult.skippedIds ?? [])];

        return isEmpty(planTestCaseIds) ? (request.testCaseIds ?? []) : planTestCaseIds.map(Number);
      } catch (error) {
        const message = getApiErrorMessage(error);

        showErrorNotification({
          message,
          messageId: message ? undefined : 'testCasesAddingToTestPlanFailed',
        });
        console.error(error);

        return null;
      } finally {
        hideSpinner();
      }
    },
    [
      projectKey,
      testPlanId,
      dispatch,
      reloadActiveTestPlan,
      showSpinner,
      hideSpinner,
      testPlanName,
      showErrorNotification,
    ],
  );

  return {
    isAddingTestCases: isLoading,
    addTestCasesToCurrentTestPlan,
  };
};
