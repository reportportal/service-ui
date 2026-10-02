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

import { useCallback, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { projectKeySelector } from 'controllers/project';
import { FolderWithFullPath, GET_TEST_CASE_DETAILS } from 'controllers/testCase';
import { hideModalAction } from 'controllers/modal';
import { showWarningNotification } from 'controllers/notification';
import { useAiFactoryEnabled } from 'controllers/aiFactory';
import { fetch } from 'common/utils';
import { useDebouncedSpinner, useNotification } from 'common/hooks';
import { urlFolderIdSelector } from 'controllers/pages';
import { NotificationMessageKey } from 'common/hooks/useNotification';
import { URLS } from 'common/urls';
import { getApiErrorMessage } from 'common/utils/apiResponse';
import { escapeHtml } from 'common/utils/escapeHtml';
import { ScenarioUpdateRS } from 'types/aiFactory';
import { Attribute } from 'types/testCase';

import { CreateTestCaseFormData } from '../types';
import {
  buildManualScenario,
  buildTestCaseData,
  processFolder,
} from '../createTestCaseModal/testCaseUtils';
import { NewFolderData } from '../utils/getFolderFromFormValues';
import { useFolderActions } from './useFolderActions';
import { useRefetchCurrentTestCases } from './useRefetchCurrentTestCases';
import {
  createNewTags as createTestCaseTags,
  getSkippedTagNames,
  saveTestCaseWithRequirementRetry,
} from './testCaseSaveUtils';

export interface TestCaseResponse extends Partial<ScenarioUpdateRS> {
  id?: number;
  testFolder?: {
    id: number;
  };
}

interface UpdateTestCaseOptions {
  testCaseId: number;
  testCasesSourceFolderId?: number;
  destinationFolder?: FolderWithFullPath | NewFolderData;
  successMessageId?: NotificationMessageKey;
  successMessageValues?: Record<string, unknown>;
  errorMessageId?: NotificationMessageKey;
  payload?: UpdateTestCasePayload;
  onSuccess?: (response: unknown) => void;
}

export interface UpdateTestCasePayload {
  name?: string;
  priority?: string;
  testFolderId?: number;
}

export const useTestCaseMutations = (testCaseId?: number) => {
  const isAiFactoryEnabled = useAiFactoryEnabled();
  const { isLoading, showSpinner, hideSpinner } = useDebouncedSpinner();
  const dispatch = useDispatch();
  const projectKey = useSelector(projectKeySelector);
  const { processFolderDestinationAndComplete } = useFolderActions();
  const refetchCurrentTestCases = useRefetchCurrentTestCases();
  const currentUrlFolderId = useSelector(urlFolderIdSelector);
  const currentUrlFolderIdRef = useRef<string>(currentUrlFolderId);

  useEffect(() => {
    currentUrlFolderIdRef.current = currentUrlFolderId;
  }, [currentUrlFolderId]);
  const { showSuccessNotification, showErrorNotification } = useNotification();

  const completeFolderDestination = useCallback(
    ({
      newFolderDetails,
      existingFolderId,
      responseFolderId,
      sourceFolderId,
    }: {
      newFolderDetails?: NewFolderData;
      existingFolderId?: number;
      responseFolderId?: number;
      sourceFolderId?: number;
    }) => {
      const destination =
        newFolderDetails ||
        (existingFolderId ? ({ id: existingFolderId } as FolderWithFullPath) : null);

      if (destination) {
        processFolderDestinationAndComplete({
          destination,
          responseFolderId,
          sourceFolderId,
          testCaseCount: 1,
        });
      }
    },
    [processFolderDestinationAndComplete],
  );

  const createNewTags = useCallback(
    (attributes: Attribute[] = []) => createTestCaseTags(projectKey, attributes),
    [projectKey],
  );

  const handleTestCaseCreation = useCallback(
    async (
      payload: CreateTestCaseFormData,
      options: {
        url: string;
        method: 'POST' | 'PUT';
        successMessageId: NotificationMessageKey;
        errorMessageId: NotificationMessageKey;
        currentFolderId?: number;
        isDetailsPage?: boolean;
      },
    ): Promise<TestCaseResponse | null> => {
      try {
        showSpinner();

        const updatedAttributes = await createNewTags(payload.attributes);

        const manualScenario = buildManualScenario(payload);
        const { newFolderDetails, existingFolderId } = processFolder(payload.folder);

        const response = await saveTestCaseWithRequirementRetry<
          TestCaseResponse,
          ReturnType<typeof buildTestCaseData>
        >({
          url: options.url,
          method: options.method,
          data: buildTestCaseData(payload, manualScenario, updatedAttributes),
          projectKey,
          testCaseId: options.method === 'PUT' ? testCaseId : undefined,
        });

        const refreshedTestCaseId = response?.id ?? testCaseId;
        const folderIdFromResponse = response?.testFolder?.id;

        if (refreshedTestCaseId) {
          dispatch({ type: GET_TEST_CASE_DETAILS, payload: { testCaseId: refreshedTestCaseId } });

          // Read the latest folder id from ref to handle navigation that may
          // have happened while the request was in-flight.
          const latestUrlFolderId = currentUrlFolderIdRef.current;

          // Only refetch the current list when the operation is not on the
          // details page AND either:
          // - the user currently views all test cases (no folder in URL, represented
          //   by an empty string), in which case the edited test case may appear
          //   there regardless of its folder; OR
          // - the response folder matches the current URL folder.
          const isAllCasesView = latestUrlFolderId === '';
          const folderMatches =
            folderIdFromResponse != null && String(folderIdFromResponse) === latestUrlFolderId;

          const shouldRefetchList = !options.isDetailsPage && (isAllCasesView || folderMatches);

          if (shouldRefetchList) {
            refetchCurrentTestCases();
          }
        }

        if (isAiFactoryEnabled && options.method === 'PUT' && !options.isDetailsPage) {
          refetchCurrentTestCases();
        }

        dispatch(hideModalAction());
        let successMessageId = options.successMessageId;
        if (isAiFactoryEnabled && response?.lifecycleChanged === 'TO_DRAFT') {
          successMessageId = 'testCaseScenarioChangedToDraft';
        } else if (isAiFactoryEnabled && response?.lifecycleChanged === 'TO_READY') {
          successMessageId = 'testCaseScenarioChangedToReady';
        }

        showSuccessNotification({ messageId: successMessageId });

        // The save does not fail for a tag that could not be created or found, but the user must know.
        const skippedTagNames = getSkippedTagNames(payload.attributes, updatedAttributes);

        if (skippedTagNames.length > 0) {
          dispatch(
            showWarningNotification({
              messageId: 'testCaseTagsSkipped',
              values: { tags: escapeHtml(skippedTagNames.join(', ')) },
            }),
          );
        }

        if (!options.isDetailsPage && options.method === 'POST') {
          completeFolderDestination({
            newFolderDetails,
            existingFolderId,
            responseFolderId: response?.testFolder?.id,
          });
        }

        return response ?? null;
      } catch (error) {
        const message = getApiErrorMessage(error);

        showErrorNotification({ messageId: message ? undefined : options.errorMessageId, message });
        return null;
      } finally {
        hideSpinner();
      }
    },
    [
      showSpinner,
      hideSpinner,
      createNewTags,
      projectKey,
      dispatch,
      completeFolderDestination,
      showSuccessNotification,
      showErrorNotification,
      testCaseId,
      refetchCurrentTestCases,
      currentUrlFolderId,
      isAiFactoryEnabled,
    ],
  );

  const createTestCase = useCallback(
    (
      payload: CreateTestCaseFormData,
      options: { successMessageId?: NotificationMessageKey } = {},
    ) =>
      handleTestCaseCreation(payload, {
        url: URLS.testCases(projectKey),
        method: 'POST',
        successMessageId: options.successMessageId ?? 'testCaseCreatedSuccess',
        errorMessageId: 'testCaseCreationFailed',
      }),
    [projectKey, handleTestCaseCreation],
  );

  const editTestCase = useCallback(
    async (
      payload: CreateTestCaseFormData,
      currentFolderId?: number,
      isDetailsPage?: boolean,
    ): Promise<TestCaseResponse | null> => {
      if (!testCaseId) {
        showErrorNotification({ messageId: 'testCaseUpdateFailed' });

        return null;
      }

      return handleTestCaseCreation(payload, {
        url: URLS.testCaseDetails(projectKey, testCaseId.toString()),
        method: 'PUT',
        successMessageId: 'testCaseUpdatedSuccess',
        errorMessageId: 'testCaseUpdateFailed',
        currentFolderId,
        isDetailsPage,
      });
    },
    [testCaseId, projectKey, handleTestCaseCreation, showErrorNotification],
  );

  const patchTestCase = useCallback(
    async ({
      testCaseId: targetTestCaseId,
      testCasesSourceFolderId,
      destinationFolder,
      payload = {},
      successMessageId = 'testCaseUpdatedSuccess',
      successMessageValues,
      errorMessageId = 'testCaseUpdateFailed',
      onSuccess,
    }: UpdateTestCaseOptions) => {
      const resolvedTestCaseId = targetTestCaseId ?? testCaseId;

      if (!resolvedTestCaseId) {
        showErrorNotification({ messageId: errorMessageId });

        return;
      }

      try {
        showSpinner();

        const folderData = destinationFolder ? processFolder(destinationFolder) : undefined;
        const data = {
          ...payload,
          ...folderData?.payload,
        };
        const newFolderDetails = folderData?.newFolderDetails;
        const existingFolderId = folderData?.existingFolderId;

        const response = await fetch<TestCaseResponse>(
          URLS.testCaseDetails(projectKey, resolvedTestCaseId.toString()),
          {
            method: 'PATCH',
            data,
          },
        );

        if (payload && !destinationFolder) {
          dispatch({ type: GET_TEST_CASE_DETAILS, payload: { testCaseId: resolvedTestCaseId } });
          refetchCurrentTestCases();
        }

        dispatch(hideModalAction());
        showSuccessNotification({ messageId: successMessageId, values: successMessageValues });

        if (destinationFolder) {
          completeFolderDestination({
            newFolderDetails,
            existingFolderId,
            responseFolderId: response?.testFolder?.id,
            sourceFolderId: testCasesSourceFolderId,
          });
        }

        onSuccess?.(response);
      } catch (error) {
        showErrorNotification({
          messageId: errorMessageId,
          message: (error as Error).message,
        });
      } finally {
        hideSpinner();
      }
    },
    [
      testCaseId,
      projectKey,
      dispatch,
      showSpinner,
      hideSpinner,
      completeFolderDestination,
      refetchCurrentTestCases,
      showSuccessNotification,
      showErrorNotification,
    ],
  );

  return {
    isLoading,
    createTestCase,
    editTestCase,
    patchTestCase,
  };
};
