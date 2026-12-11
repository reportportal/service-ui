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

import { useEffect, useState, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { projectKeySelector } from 'controllers/project';
import { fetch } from 'common/utils';
import { getApiErrorMessage } from 'common/utils/apiResponse';
import { URLS } from 'common/urls';
import { showErrorNotification } from 'controllers/notification';
import { useDebouncedSpinner } from 'common/hooks';
import { ExtendedTestCase } from 'types/testCase';
import { getIsManualCovered } from 'pages/inside/common/testCaseList/utils';

import { getLastExecutionWithResult } from './quickRunUtils';

interface UseTestCaseDetailsParams {
  testCaseId: number | null;
  testPlanId?: number | null;
}

export const useTestCaseDetails = ({ testCaseId, testPlanId }: UseTestCaseDetailsParams) => {
  const { isLoading, showSpinner, hideSpinner } = useDebouncedSpinner();
  const [testCaseDetails, setTestCaseDetails] = useState<ExtendedTestCase | null>(null);
  const [isFailed, setIsFailed] = useState(false);

  const dispatch = useDispatch();
  const projectKey = useSelector(projectKeySelector);

  useEffect(() => {
    // never show the previous test case's details under the newly selected one
    setTestCaseDetails(null);
    setIsFailed(false);

    if (!testCaseId) {
      return;
    }

    const abortController = new AbortController();

    const fetchTestCaseDetails = async () => {
      try {
        showSpinner();

        const url =
          testPlanId && testCaseId
            ? URLS.testPlanTestCaseDetails(projectKey, testPlanId, testCaseId)
            : URLS.testCaseDetails(projectKey, testCaseId);

        const response = await fetch<ExtendedTestCase>(url, {
          signal: abortController.signal,
        });

        setTestCaseDetails(response);
      } catch (error) {
        if (abortController.signal.aborted) {
          return;
        }

        setIsFailed(true);
        dispatch(
          showErrorNotification({
            message: getApiErrorMessage(error),
            messageId: getApiErrorMessage(error) ? '' : 'errorOccurredTryAgain',
          }),
        );
      } finally {
        if (!abortController.signal.aborted) {
          hideSpinner();
        }
      }
    };

    fetchTestCaseDetails();

    return () => {
      abortController.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectKey, testCaseId, testPlanId]);

  // An unfinished execution (To run, In progress), for example in the Quick launch, does not
  // change the coverage.
  const isManualCovered = useMemo(
    () => getIsManualCovered(getLastExecutionWithResult(testCaseDetails)?.status),
    [testCaseDetails],
  );

  return {
    testCaseDetails,
    isLoading,
    isFailed,
    isManualCovered,
  };
};
