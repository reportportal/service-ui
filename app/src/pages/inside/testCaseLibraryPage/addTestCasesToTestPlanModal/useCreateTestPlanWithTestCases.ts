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

import { useDispatch, useSelector } from 'react-redux';

import { URLS } from 'common/urls';
import { escapeHtml, fetch } from 'common/utils';
import { getApiErrorMessage } from 'common/utils/apiResponse';
import { useDebouncedSpinner, useNotification } from 'common/hooks';
import { projectKeySelector } from 'controllers/project';
import { hideModalAction } from 'controllers/modal';
import { addByFolderPlanLimitSelector } from 'controllers/appInfo';

import type {
  AddTestCasesToTestPlanFormData,
  AddTestCasesToTestPlanModalData,
  CreatedTestPlanWithTestCases,
} from './types';

/**
 * "Create new test plan": one request creates the Test Plan in the chosen Milestone and adds the
 * Test Cases to it. If it fails, the server creates nothing and the modal stays open with the error.
 * After "Select all" the selection is sent instead of the IDs: the server adds the test cases of
 * the list, on every page, without the excluded ones.
 */
export const useCreateTestPlanWithTestCases = ({
  folderId,
  itemCount,
  selectedTestCaseIds,
  selection,
  selectedCount,
}: AddTestCasesToTestPlanModalData) => {
  const { isLoading, showSpinner, hideSpinner } = useDebouncedSpinner();
  const dispatch = useDispatch();
  const projectKey = useSelector(projectKeySelector);
  const addByFolderLimit = useSelector(addByFolderPlanLimitSelector);
  const { showSuccessNotification, showErrorNotification } = useNotification();

  const createTestPlanWithTestCases = async ({
    newTestPlan = {},
  }: Partial<AddTestCasesToTestPlanFormData>): Promise<void> => {
    const isFromFolder = folderId !== undefined;
    const isSelectAll = !isFromFolder && !!selection;
    const selectionCount = isSelectAll ? selectedCount : selectedTestCaseIds?.length;
    const count = (isFromFolder ? itemCount : selectionCount) ?? 0;

    // an empty folder (known count) or no selection: nothing to add, so no plan is created
    if (isFromFolder ? itemCount === 0 : count === 0) {
      return;
    }

    if (isFromFolder && count > addByFolderLimit) {
      showErrorNotification({
        messageId: 'addByFolderLimitExceeded',
        values: { count, limit: addByFolderLimit },
      });

      return;
    }

    // a folder is sent as is: the server adds its whole subtree; "Select all" sends the selection
    const getTestCases = () => {
      if (isFromFolder) {
        return { folderIds: [folderId] };
      }

      return isSelectAll ? { selection } : { testCaseIds: selectedTestCaseIds };
    };

    const { name, description, attributes, milestone } = newTestPlan;

    showSpinner();

    try {
      const created = await fetch<CreatedTestPlanWithTestCases>(URLS.testPlan(projectKey), {
        method: 'post',
        data: {
          name,
          description,
          attributes,
          milestoneId: milestone?.id,
          ...getTestCases(),
        },
      });

      dispatch(hideModalAction());
      showSuccessNotification({
        messageId: 'testPlanWithTestCasesCreatedSuccess',
        values: {
          name: escapeHtml(created.name),
          count: created.addTestCasesStatistic?.successCount ?? count,
        },
      });
    } catch (error) {
      const message = getApiErrorMessage(error);

      showErrorNotification({ message, messageId: message ? undefined : 'errorOccurredTryAgain' });
    } finally {
      hideSpinner();
    }
  };

  return { isCreateTestPlanLoading: isLoading, createTestPlanWithTestCases };
};
