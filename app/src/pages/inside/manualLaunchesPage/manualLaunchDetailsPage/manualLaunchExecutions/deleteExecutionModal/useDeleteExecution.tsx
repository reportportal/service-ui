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
import { useDispatch, useSelector, useStore } from 'react-redux';
import { hideModalAction } from 'controllers/modal';
import { projectKeySelector } from 'controllers/project';
import { useDebouncedSpinner, useNotification } from 'common/hooks';
import { URLS } from 'common/urls';
import { fetch } from 'common/utils';
import { readBatchResult } from 'common/utils/apiResponse';
import {
  apiErrorNotificationAction,
  batchPartialFailureNotificationAction,
  getBatchRetainedIds,
} from 'common/manualLaunches/batchResultNotifications';
import {
  buildGetManualLaunchFoldersParams,
  buildGetManualLaunchTestCaseExecutionsParams,
  getManualLaunchTestCaseExecutionsAction,
  getManualLaunchFoldersAction,
  getManualLaunchAction,
  getManualLaunchDetailsFetchParams,
} from 'controllers/manualLaunch';

import type { DeleteExecutionModalData } from './types';

export const useDeleteExecution = () => {
  const { isLoading, showSpinner, hideSpinner } = useDebouncedSpinner();
  const dispatch = useDispatch();
  const store = useStore();
  const projectKey = useSelector(projectKeySelector);
  const { showSuccessNotification } = useNotification();

  const deleteExecutions = useCallback(
    async (payload: DeleteExecutionModalData) => {
      showSpinner();

      try {
        if (payload.type === 'single') {
          await fetch(
            URLS.deleteExecutionFromLaunch(projectKey, payload.launchId, payload.execution.id),
            { method: 'delete' },
          );
          showSuccessNotification({ messageId: 'executionDeletedSuccess' });
        } else {
          const response = await fetch(
            URLS.batchDeleteExecutionsFromLaunch(projectKey, payload.launchId),
            {
              method: 'DELETE',
              // "Select all": the server deletes the executions of the list instead of the IDs
              data: payload.selection
                ? { selection: payload.selection }
                : { executionIds: payload.executionIds },
            },
          );
          const count = payload.count ?? payload.executionIds.length;
          const result = readBatchResult(response, count);

          if (result.failureCount > 0) {
            // Keep the executions that were not deleted selected so the user can see and retry them.
            dispatch(batchPartialFailureNotificationAction(result));
            payload.onKeepSelection?.(getBatchRetainedIds(result, payload.executionIds));
          } else {
            showSuccessNotification({
              messageId: count > 1 ? 'executionsDeletedSuccess' : 'executionDeletedSuccess',
            });
            payload.onClearSelection?.();
          }
        }

        const params = getManualLaunchDetailsFetchParams(store.getState());
        const executionsParams = buildGetManualLaunchTestCaseExecutionsParams(
          params,
          payload.launchId,
        );

        dispatch(hideModalAction());
        if (executionsParams) {
          dispatch(getManualLaunchTestCaseExecutionsAction(executionsParams));
        }
        dispatch(
          getManualLaunchFoldersAction(buildGetManualLaunchFoldersParams(params, payload.launchId)),
        );
        dispatch(getManualLaunchAction({ launchId: payload.launchId, force: true }));
      } catch (error) {
        dispatch(apiErrorNotificationAction(error));
      } finally {
        hideSpinner();
      }
    },
    [projectKey, dispatch, store, showSpinner, hideSpinner, showSuccessNotification],
  );

  return { isLoading, deleteExecutions };
};
