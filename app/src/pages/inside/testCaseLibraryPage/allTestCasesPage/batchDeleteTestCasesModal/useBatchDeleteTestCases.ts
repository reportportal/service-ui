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
import { useDispatch, useSelector } from 'react-redux';
import { VoidFn } from '@reportportal/ui-kit/common/types/commonTypes';

import { fetch } from 'common/utils';
import { URLS } from 'common/urls';
import { useDebouncedSpinner, useNotification } from 'common/hooks';
import { projectKeySelector } from 'controllers/project';
import { getFoldersAction } from 'controllers/testCase';
import {
  BatchSelection,
  getBatchErrorNotification,
  getTestCasesPayload,
  isPluralTarget,
} from 'pages/inside/common/bulkSelection';
import { useRefetchCurrentTestCases } from '../../hooks/useRefetchCurrentTestCases';
import { useFolderCounterUpdate } from '../../hooks/useFolderCounterUpdate';
import { useShowFirstPage } from '../../hooks/useShowFirstPage';

export const useBatchDeleteTestCases = ({
  onSuccess,
  testCasesToDelete,
  selection,
}: {
  onSuccess: VoidFn;
  testCasesToDelete: number;
  // "Select all": the server deletes the test cases of the list instead of testCaseIds
  selection?: BatchSelection;
}) => {
  const dispatch = useDispatch();
  const { isLoading, showSpinner, hideSpinner } = useDebouncedSpinner();
  const projectKey = useSelector(projectKeySelector);
  const refetchCurrentTestCases = useRefetchCurrentTestCases(testCasesToDelete);
  const showFirstPage = useShowFirstPage();
  const { batchFolderCounterUpdate } = useFolderCounterUpdate();
  const { showSuccessNotification, showErrorNotification } = useNotification();

  const batchDelete = useCallback(
    async (testCaseIds: number[], folderDeltasMap: Record<string, number>) => {
      showSpinner();

      try {
        await fetch(URLS.testCasesBatch(projectKey), {
          method: 'DELETE',
          data: getTestCasesPayload(testCaseIds, selection),
        });

        if (selection) {
          // The folders of the test cases on other pages are unknown: reload the counters. The
          // test cases left (the excluded ones) are on the first page.
          dispatch(getFoldersAction({ silent: true }));
          showFirstPage();
        } else {
          batchFolderCounterUpdate({
            folderDeltasMap,
            isRemoval: true,
          });
          refetchCurrentTestCases();
        }

        onSuccess();

        showSuccessNotification({
          messageId: isPluralTarget(testCaseIds, selection)
            ? 'testCasesDeletedSuccess'
            : 'testCaseDeletedSuccess',
        });
      } catch (error: unknown) {
        showErrorNotification(getBatchErrorNotification(error));
      } finally {
        hideSpinner();
      }
    },
    [
      projectKey,
      selection,
      dispatch,
      showSpinner,
      hideSpinner,
      refetchCurrentTestCases,
      showFirstPage,
      onSuccess,
      batchFolderCounterUpdate,
      showSuccessNotification,
      showErrorNotification,
    ],
  );

  return { batchDelete, isLoading };
};
