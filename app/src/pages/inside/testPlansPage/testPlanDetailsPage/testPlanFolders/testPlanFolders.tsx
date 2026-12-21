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

import { useCallback, useEffect, useMemo } from 'react';
import { useSelector, useDispatch, useStore } from 'react-redux';
import { omit } from 'es-toolkit';

import {
  defaultTestPlanTestCasesQueryParams,
  expandTestPlanFoldersToLevelAction,
  getTestPlanAction,
  testPlanTestCasesSelector,
  TEST_PLAN_TEST_CASES_NAMESPACE,
} from 'controllers/testPlan';
import { PROJECT_TEST_PLAN_DETAILS_PAGE, locationSelector } from 'controllers/pages';
import { getRouterParams } from 'common/utils';
import type { AppState } from 'types/store';
import { TMS_INSTANCE_KEY } from 'pages/inside/common/constants';
import { useTestPlanActiveFolders } from 'pages/inside/common/hooks';
import { useFolderTreeViewMode } from 'hooks/useFolderTreeViewMode';
import { FolderTreeViewMode } from 'common/utils/folderUtils';

import { ExpandedOptions } from '../../../common/expandedOptions';
import { AllTestCasesPage } from './allTestCasesPage';

interface TestPlanFoldersProps {
  isLoading?: boolean;
}

export const TestPlanFolders = ({ isLoading = false }: TestPlanFoldersProps) => {
  const dispatch = useDispatch();
  const store = useStore<AppState>();
  const testCases = useSelector(testPlanTestCasesSelector);
  const location = useSelector(locationSelector);
  const testCasesSearchParams = location?.query?.testCasesSearchParams;
  const { activeFolderId, activeFolder, payload, folders, transformedFolders } =
    useTestPlanActiveFolders();
  const { viewMode, setViewMode } = useFolderTreeViewMode({
    instanceKey: TMS_INSTANCE_KEY.TEST_PLAN,
    scopeId: payload.testPlanId,
  });

  const searchExtraFilters = useMemo(
    () => ({ 'filter.eq.testPlanId': payload.testPlanId }),
    [payload.testPlanId],
  );

  useEffect(() => {
    dispatch(expandTestPlanFoldersToLevelAction({ folderId: activeFolderId, folders }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setAllTestCases = () => {
    if (activeFolderId) {
      dispatch({
        type: PROJECT_TEST_PLAN_DETAILS_PAGE,
        payload: {
          ...payload,
          testPlanRoute: undefined,
        },
        meta: { query: { testCasesSearchParams } },
      });
    }
  };

  const handleViewModeChange = useCallback(
    (nextViewMode: FolderTreeViewMode) => {
      const isSubfoldersModeChanged =
        nextViewMode === FolderTreeViewMode.SUBFOLDERS ||
        viewMode === FolderTreeViewMode.SUBFOLDERS;

      setViewMode(nextViewMode);

      // Only the list of a selected folder depends on the "All test cases within subfolders" mode.
      if (!activeFolderId || !isSubfoldersModeChanged) {
        return;
      }

      const { offset, limit } = getRouterParams({
        namespace: TEST_PLAN_TEST_CASES_NAMESPACE,
        defaultParams: defaultTestPlanTestCasesQueryParams,
        state: store.getState(),
      });

      // The list changes, so start again from the first page.
      if (Number(offset) > 0) {
        dispatch({
          type: PROJECT_TEST_PLAN_DETAILS_PAGE,
          payload,
          meta: { query: omit(location?.query ?? {}, ['offset']) },
        });

        return;
      }

      dispatch(
        getTestPlanAction({
          testPlanId: payload.testPlanId,
          folderId: activeFolderId,
          offset,
          limit,
          testCasesSearchParams,
          testCasesOnly: true,
        }),
      );
    },
    [
      viewMode,
      setViewMode,
      activeFolderId,
      store,
      dispatch,
      payload,
      location?.query,
      testCasesSearchParams,
    ],
  );

  const handleFolderClick = (id: number) => {
    if (id !== activeFolderId) {
      dispatch({
        type: PROJECT_TEST_PLAN_DETAILS_PAGE,
        payload: {
          ...payload,
          testPlanRoute: `folder/${id}`,
        },
        meta: { query: { testCasesSearchParams } },
      });
    }
  };

  return (
    <ExpandedOptions
      activeFolderId={activeFolderId}
      folders={transformedFolders}
      instanceKey={TMS_INSTANCE_KEY.TEST_PLAN}
      viewMode={viewMode}
      onViewModeChange={handleViewModeChange}
      searchQuery={testCasesSearchParams}
      searchExtraFilters={searchExtraFilters}
      searchAllFolders={folders}
      onFolderClick={handleFolderClick}
      setAllTestCases={setAllTestCases}
    >
      <AllTestCasesPage
        testCases={testCases}
        loading={isLoading}
        instanceKey={TMS_INSTANCE_KEY.TEST_PLAN}
        folderName={activeFolder?.name}
      />
    </ExpandedOptions>
  );
};
