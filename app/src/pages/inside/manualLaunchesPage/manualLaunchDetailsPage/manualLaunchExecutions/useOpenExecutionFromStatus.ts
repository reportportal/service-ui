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

import { useCallback, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { IN_PROGRESS } from 'common/constants/testStatuses';
import { updateManualLaunchExecutionStatusAction } from 'controllers/manualLaunch';
import type { TestCaseExecution } from 'controllers/manualLaunch';
import { locationSelector } from 'controllers/pages';
import { MANUAL_LAUNCH_EXECUTION_PAGE } from 'controllers/pages/constants';
import { projectKeySelector } from 'controllers/project';
import { useManualLaunchId, useProjectDetails } from 'hooks/useTypedSelector';
import { ExecutionStatus } from 'pages/inside/manualLaunchesPage/types';

type StatusExecution = Pick<TestCaseExecution, 'id' | 'testCaseId' | 'executionStatus'>;

/**
 * Opens the execution (Run test) page from the status button of an execution row.
 * Play (To run) first sets the execution to In progress; other statuses only open the page.
 */
export const useOpenExecutionFromStatus = () => {
  const dispatch = useDispatch();
  const projectKey = useSelector(projectKeySelector);
  const launchId = useManualLaunchId();
  const { organizationSlug, projectSlug } = useProjectDetails();
  const location = useSelector(locationSelector);
  // The Play request that still waits for its status update. Each click gets its own object, so a
  // late callback of an older request on the same execution cannot act for a newer one. The page
  // opens only if the user has not moved on (another row, the side panel or another page).
  const pendingRunRef = useRef<{ executionId: number } | null>(null);

  // A route change (folder, page, page size, search or filters) or leaving the list cancels it.
  useEffect(
    () => () => {
      pendingRunRef.current = null;
    },
    [location],
  );

  const cancelPendingRun = useCallback(() => {
    pendingRunRef.current = null;
  }, []);

  const openExecutionFromStatus = useCallback(
    ({ id, testCaseId, executionStatus }: StatusExecution) => {
      const executionPageLink = {
        type: MANUAL_LAUNCH_EXECUTION_PAGE,
        payload: { organizationSlug, projectSlug, launchId, testCaseId, executionId: id },
      };

      if (executionStatus !== ExecutionStatus.TO_RUN) {
        pendingRunRef.current = null;
        dispatch(executionPageLink);

        return;
      }

      if (pendingRunRef.current?.executionId === id) {
        return;
      }

      const runRequest = { executionId: id };
      pendingRunRef.current = runRequest;
      dispatch(
        updateManualLaunchExecutionStatusAction({
          projectKey,
          launchId,
          executionId: id,
          status: IN_PROGRESS,
          onSuccess: () => {
            if (pendingRunRef.current === runRequest) {
              dispatch(executionPageLink);
            }
          },
          onFinally: () => {
            if (pendingRunRef.current === runRequest) {
              pendingRunRef.current = null;
            }
          },
        }),
      );
    },
    [dispatch, projectKey, launchId, organizationSlug, projectSlug],
  );

  return { openExecutionFromStatus, cancelPendingRun };
};
