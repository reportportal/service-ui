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
import { VoidFn } from '@reportportal/ui-kit/common';

import { fetch } from 'common/utils';
import { URLS } from 'common/urls';
import { hideModalAction } from 'controllers/modal';
import { useNotification } from 'common/hooks';
import { projectKeySelector } from 'controllers/project';
import { Attribute } from 'types/testCase';
import {
  BatchSelection,
  getBatchErrorNotification,
  getTestCasesPayload,
} from 'pages/inside/common/bulkSelection';

import { useRefetchCurrentTestCases } from '../hooks/useRefetchCurrentTestCases';
import { useShowFirstPage } from './useShowFirstPage';

interface GetBatchEditTagsParams {
  testCaseIds: number[];
}
interface GetBatchEditTagsResponse {
  content: Attribute[];
}
interface PostBatchEditTagsParams {
  testCaseIds: number[];
  attributeKeysToRemove: string[];
  attributeKeysToAdd: string[];
}
interface UseBatchEditTagsParams {
  onSuccess: VoidFn;
  // "Select all": the server reads and edits the tags of the test cases of the list
  selection?: BatchSelection;
}

export const useBatchEditTags = ({ onSuccess, selection }: UseBatchEditTagsParams) => {
  const [isLoadingTags, setIsLoadingTags] = useState(false);
  const [isLoadingTagsUpdating, setIsLoadingTagsUpdating] = useState(false);
  const dispatch = useDispatch();
  const projectKey = useSelector(projectKeySelector);
  const refetchCurrentTestCases = useRefetchCurrentTestCases();
  const showFirstPage = useShowFirstPage();
  const { showSuccessNotification, showErrorNotification } = useNotification();

  const getTags = useCallback(
    async ({ testCaseIds }: GetBatchEditTagsParams) => {
      setIsLoadingTags(true);

      try {
        return await fetch<GetBatchEditTagsResponse>(URLS.testCasesTags(projectKey), {
          method: 'POST',
          data: getTestCasesPayload(testCaseIds, selection),
        });
      } catch (error: unknown) {
        showErrorNotification(getBatchErrorNotification(error));

        return { content: [] };
      } finally {
        setIsLoadingTags(false);
      }
    },
    [setIsLoadingTags, projectKey, selection, showErrorNotification],
  );

  const updateTags = useCallback(
    async ({ testCaseIds, attributeKeysToRemove, attributeKeysToAdd }: PostBatchEditTagsParams) => {
      setIsLoadingTagsUpdating(true);

      try {
        await fetch<undefined>(URLS.testCasesTagsBatch(projectKey), {
          method: 'PATCH',
          data: {
            ...getTestCasesPayload(testCaseIds, selection),
            attributeKeysToRemove,
            attributeKeysToAdd,
          },
        });

        onSuccess();
        dispatch(hideModalAction());

        if (selection) {
          // The edit may take test cases of every page out of a tag filter: the current page may
          // no longer exist, so the list starts again from the first one.
          showFirstPage();
        } else {
          refetchCurrentTestCases();
        }

        showSuccessNotification({ messageId: 'updateTestCasesTagsSuccess' });
      } catch (error: unknown) {
        showErrorNotification(getBatchErrorNotification(error));
      } finally {
        setIsLoadingTagsUpdating(false);
      }
    },
    [
      setIsLoadingTagsUpdating,
      projectKey,
      selection,
      dispatch,
      onSuccess,
      showSuccessNotification,
      showErrorNotification,
      refetchCurrentTestCases,
      showFirstPage,
    ],
  );

  return {
    getTags,
    updateTags,
    isLoadingTags,
    isLoadingTagsUpdating,
  };
};
