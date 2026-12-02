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

import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { isNil } from 'es-toolkit/compat';

import { URLS } from 'common/urls';
import { fetch } from 'common/utils';
import { fetchSuccessAction } from 'controllers/fetch';
import { projectKeySelector } from 'controllers/project';
import { NAMESPACE } from 'controllers/testCase/constants';
import { foldersSelector } from 'controllers/testCase';
import { fetchAllFolders } from 'controllers/testCase/utils/fetchAllFolders';
import { batchPartialFailureNotification } from 'controllers/testPlan/batchResult';
import { getApiErrorMessage } from 'common/utils/apiResponse';
import {
  showNotification,
  NOTIFICATION_TYPES,
  NOTIFICATION_TYPOGRAPHY_COLOR_TYPES,
  WARNING_NOTIFICATION_DURATION,
} from 'controllers/notification';

import { useNavigateToFolder } from '../../../hooks/useNavigateToFolder';
import { useFolderOperationUI } from '../../../hooks/useFolderOperationUI';
import { getFolderNames } from '../../../utils/getFolderNames';
import { escapeHtml } from 'common/utils/escapeHtml';

import { DuplicateFolderResponse, getDuplicationFailure } from './duplicationResult';

export const useDuplicateFolder = () => {
  const {
    isLoading,
    handleOperationStart,
    handleOperationSuccess,
    handleOperationError,
    showErrorNotification,
  } = useFolderOperationUI();
  const dispatch = useDispatch();
  const projectKey = useSelector(projectKeySelector);
  const allFolders = useSelector(foldersSelector);
  const { navigateToFolderAfterAction } = useNavigateToFolder();

  const duplicateFolder = useCallback(
    async ({
      folderId,
      folderName,
      parentFolderId,
      index,
      fromDragDrop,
    }: {
      folderId: number;
      folderName: string;
      parentFolderId?: number | null;
      index?: number;
      fromDragDrop?: boolean;
    }) => {
      const isDragDropOperation = Boolean(fromDragDrop);
      handleOperationStart({ fromDragDrop: isDragDropOperation });

      let duplicatedFolder: DuplicateFolderResponse;

      try {
        const data: { name: string; parentTestFolderId?: number; index?: number } = {
          name: folderName,
          index,
        };

        if (!isNil(parentFolderId)) {
          data.parentTestFolderId = parentFolderId;
        }

        duplicatedFolder = await fetch<DuplicateFolderResponse>(
          URLS.testFolderDuplicate(projectKey, folderId),
          {
            method: 'POST',
            data,
          },
        );
      } catch (error) {
        const message = getApiErrorMessage(error);

        showErrorNotification({
          messageId: message ? undefined : 'errorOccurredTryAgain',
          message,
        });
        handleOperationError({ fromDragDrop: isDragDropOperation });

        return;
      }

      // The copy is already done: report a partial result even if the folder refresh fails.
      const duplicationFailure = getDuplicationFailure(duplicatedFolder);

      if (duplicationFailure) {
        dispatch(batchPartialFailureNotification(duplicationFailure));
      }

      try {
        const updatedFolders = await fetchAllFolders({ projectKey });

        dispatch(fetchSuccessAction(NAMESPACE, { content: updatedFolders }));
      } catch (error) {
        const message = getApiErrorMessage(error);

        // The copy exists on the server: finish the operation (the modal closes, so a second
        // "Create" cannot make a second copy) and report the failed refresh as a warning.
        dispatch(
          showNotification({
            type: NOTIFICATION_TYPES.WARNING,
            typographyColor: NOTIFICATION_TYPOGRAPHY_COLOR_TYPES.BLACK,
            duration: WARNING_NOTIFICATION_DURATION,
            messageId: message ? undefined : 'errorOccurredTryAgain',
            message,
          }),
        );
        handleOperationSuccess({ fromDragDrop: isDragDropOperation });

        return;
      }

      const { folderName: originalFolderName, targetFolderName } = getFolderNames(
        allFolders,
        folderId,
        duplicatedFolder.parentFolderId,
      );

      handleOperationSuccess({
        fromDragDrop: isDragDropOperation,
        skipFolderRefresh: true,
        successMessageId: duplicationFailure ? undefined : 'testCaseFolderDuplicatedSuccess',
        messageValues: {
          folderName: escapeHtml(originalFolderName),
          // null selects the "root folder" text of the message, so it is kept as is
          targetFolderName: targetFolderName && escapeHtml(targetFolderName),
        },
      });

      navigateToFolderAfterAction({
        targetFolderId: duplicatedFolder.id,
        newFolderDetails: {
          name: duplicatedFolder.name,
          parentTestFolderId: duplicatedFolder.parentFolderId,
        },
      });
    },
    [
      projectKey,
      dispatch,
      handleOperationStart,
      handleOperationSuccess,
      handleOperationError,
      navigateToFolderAfterAction,
      showErrorNotification,
      allFolders,
    ],
  );

  return { duplicateFolder, isLoading };
};
