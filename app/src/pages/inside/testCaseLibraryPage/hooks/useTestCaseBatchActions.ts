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
import { noop } from 'es-toolkit';
import { VoidFn } from '@reportportal/ui-kit/common';

import { fetch } from 'common/utils';
import { URLS } from 'common/urls';
import { hideModalAction } from 'controllers/modal';
import { useDebouncedSpinner, useNotification } from 'common/hooks';
import { FolderWithFullPath, getFoldersAction } from 'controllers/testCase';
import { projectKeySelector } from 'controllers/project';
import {
  BatchSelection,
  getBatchErrorNotification,
  getTestCasesPayload,
  isPluralTarget,
} from 'pages/inside/common/bulkSelection';

import { NewFolderData } from '../utils/getFolderFromFormValues';
import { useFolderActions } from './useFolderActions';
import { useRefetchCurrentTestCases } from './useRefetchCurrentTestCases';
import { useNavigateToFolder } from './useNavigateToFolder';
import { useFolderCounterUpdate } from './useFolderCounterUpdate';
import { processFolderDestination } from '../utils/processFolderDestination';

const getFolderPayload = (folder: FolderWithFullPath | NewFolderData): Record<string, unknown> => {
  if ('fullPath' in folder) {
    return { testFolderId: folder.id };
  }

  return {
    testFolder: {
      name: folder.name,
      ...(folder.parentTestFolderId != null && { parentTestFolderId: folder.parentTestFolderId }),
    },
  };
};

interface BatchMoveParams {
  testCaseIds: number[];
  // "Select all": the server moves the test cases of the list instead of testCaseIds
  selection?: BatchSelection;
  destinationFolder: FolderWithFullPath | NewFolderData;
  sourceFolderDeltasMap?: Record<string, number>;
  onSuccess?: () => void;
}

interface BatchMoveResponse {
  testFolderId: number;
  testCaseIds?: number[];
}

interface BatchUpdatePriorityPayload {
  testCaseIds: number[];
  selection?: BatchSelection;
  priority: string;
}

export const useTestCaseBatchActions = () => {
  const { isLoading, showSpinner, hideSpinner } = useDebouncedSpinner();
  const dispatch = useDispatch();
  const projectKey = useSelector(projectKeySelector);
  const { createNewStoreFolder } = useFolderActions();
  const { batchFolderCounterUpdate, updateFolderCounter } = useFolderCounterUpdate();
  const { navigateToFolderAfterAction } = useNavigateToFolder();
  const refetchCurrentTestCases = useRefetchCurrentTestCases();
  const { showSuccessNotification, showErrorNotification } = useNotification();

  const batchMove = useCallback(
    async ({
      testCaseIds,
      selection,
      destinationFolder,
      sourceFolderDeltasMap = {},
      onSuccess = noop,
    }: BatchMoveParams) => {
      try {
        showSpinner();

        const response = await fetch<BatchMoveResponse>(URLS.testCasesBatch(projectKey), {
          method: 'PATCH',
          data: {
            ...getTestCasesPayload(testCaseIds, selection),
            ...getFolderPayload(destinationFolder),
          },
        });
        const movedCount = response?.testCaseIds?.length ?? testCaseIds.length;

        const { targetFolderId, newFolderDetails, isNewFolder } = processFolderDestination({
          destination: destinationFolder,
          responseFolderId: response?.testFolderId,
        });

        if (isNewFolder && Boolean(newFolderDetails)) {
          createNewStoreFolder({
            id: targetFolderId,
            folderName: newFolderDetails.name,
            parentFolderId: newFolderDetails.parentTestFolderId,
            countOfTestCases: movedCount,
          });
        } else {
          updateFolderCounter({
            folderId: targetFolderId,
            delta: movedCount,
          });
        }

        if (selection) {
          // The source folders of the test cases on other pages are unknown: reload the counters
          dispatch(getFoldersAction({ silent: true }));
        } else {
          batchFolderCounterUpdate({ folderDeltasMap: sourceFolderDeltasMap, isRemoval: true });
        }

        navigateToFolderAfterAction({
          targetFolderId,
          newFolderDetails,
        });

        dispatch(hideModalAction());
        onSuccess();
        showSuccessNotification({
          messageId: isPluralTarget(testCaseIds, selection)
            ? 'testCasesMovedSuccess'
            : 'testCaseMovedSuccess',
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
      batchFolderCounterUpdate,
      navigateToFolderAfterAction,
      dispatch,
      createNewStoreFolder,
      updateFolderCounter,
      hideSpinner,
      showSuccessNotification,
      showErrorNotification,
    ],
  );

  const batchUpdatePriority = useCallback(
    async ({ testCaseIds, selection, priority }: BatchUpdatePriorityPayload, onSuccess: VoidFn) => {
      try {
        showSpinner();

        await fetch(URLS.testCasesBatch(projectKey), {
          method: 'PATCH',
          data: { ...getTestCasesPayload(testCaseIds, selection), priority },
        });

        onSuccess();

        refetchCurrentTestCases();

        dispatch(hideModalAction());
        showSuccessNotification({
          messageId: isPluralTarget(testCaseIds, selection)
            ? 'testCaseBulkUpdateSuccess'
            : 'testCaseUpdatedSuccess',
        });
      } catch (error: unknown) {
        showErrorNotification({
          message: (error as Error).message,
        });
      } finally {
        hideSpinner();
      }
    },
    [
      projectKey,
      dispatch,
      showSpinner,
      hideSpinner,
      refetchCurrentTestCases,
      showSuccessNotification,
      showErrorNotification,
    ],
  );

  return {
    isLoading,
    batchMove,
    batchUpdatePriority,
  };
};
