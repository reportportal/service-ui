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

import { fetch } from 'common/utils';
import { URLS } from 'common/urls';
import { hideModalAction } from 'controllers/modal';
import { useDebouncedSpinner, useNotification } from 'common/hooks';
import { NotificationMessageKey } from 'common/hooks/useNotification';
import { projectKeySelector } from 'controllers/project';
import { FolderWithFullPath } from 'controllers/testCase';
import {
  BatchSelection,
  getBatchErrorNotification,
  getTestCasesPayload,
  isPluralTarget,
} from 'pages/inside/common/bulkSelection';

import { useFolderActions } from '../../hooks/useFolderActions';

interface BatchDuplicateParams {
  testCaseIds: number[];
  testFolderId?: number;
  testFolder?: {
    name: string;
    parentTestFolderId?: number;
  };
  successMessageId?: NotificationMessageKey;
  successMessageValues?: Record<string, unknown>;
}

interface BatchDuplicateResponse {
  testFolderId: number;
  testCases?: unknown[];
}

export const useBatchDuplicateTestCases = ({
  onSuccess,
  selection,
}: {
  onSuccess: () => void;
  // "Select all": the server duplicates the test cases of the list instead of testCaseIds
  selection?: BatchSelection;
}) => {
  const { isLoading, showSpinner, hideSpinner } = useDebouncedSpinner();
  const dispatch = useDispatch();
  const projectKey = useSelector(projectKeySelector);
  const { processFolderDestinationAndComplete } = useFolderActions();
  const { showSuccessNotification, showErrorNotification } = useNotification();

  const batchDuplicateTestCases = useCallback(
    async ({
      testCaseIds,
      testFolder,
      testFolderId,
      successMessageId,
      successMessageValues,
    }: BatchDuplicateParams) => {
      showSpinner();

      try {
        const response = await fetch<BatchDuplicateResponse>(
          URLS.testCaseBatchDuplicate(projectKey),
          {
            method: 'POST',
            data: { ...getTestCasesPayload(testCaseIds, selection), testFolder, testFolderId },
          },
        );

        processFolderDestinationAndComplete({
          destination: testFolder ?? ({ id: response.testFolderId } as FolderWithFullPath),
          responseFolderId: response.testFolderId,
          testCaseCount: response.testCases?.length ?? testCaseIds.length,
        });

        dispatch(hideModalAction());
        onSuccess();

        const defaultMessageId: NotificationMessageKey = isPluralTarget(testCaseIds, selection)
          ? 'testCasesDuplicatedSuccess'
          : 'testCaseDuplicatedSuccess';

        showSuccessNotification({
          messageId: successMessageId ?? defaultMessageId,
          values: successMessageValues,
        });
      } catch (error: unknown) {
        showErrorNotification(getBatchErrorNotification(error));
      } finally {
        hideSpinner();
      }
    },
    [
      showSpinner,
      projectKey,
      dispatch,
      onSuccess,
      selection,
      processFolderDestinationAndComplete,
      hideSpinner,
      showSuccessNotification,
      showErrorNotification,
    ],
  );

  return { batchDuplicateTestCases, isLoading };
};
