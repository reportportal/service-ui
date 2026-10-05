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

import { useEffect, useMemo, useCallback, useRef, useState } from 'react';
import { useIntl } from 'react-intl';
import { useDispatch, useSelector } from 'react-redux';
import { useTracking } from 'react-tracking';
import { Button, PlusIcon } from '@reportportal/ui-kit';
import { noop } from 'es-toolkit';

import {
  TEST_CASE_LIBRARY_EVENTS,
  type FolderTreeViewControlElementName,
} from 'analyticsEvents/testCaseLibraryPageEvents';

import { createClassnames, getStorageItem } from 'common/utils';
import { buildFolderFilterParams } from 'pages/inside/common/testCaseList/filterSidePanel/utils';
import {
  transformedFoldersSelector,
  areFoldersLoadingSelector,
  getAllTestCasesAction,
  getTestCaseByFolderIdAction,
  isLoadingTestCasesSelector,
  testCasesSelector,
  foldersSelector,
  testCasesPageSelector,
  successfulTestCasesLoadRevisionSelector,
  settledTestCasesRevisionSelector,
  FolderWithFullPath,
} from 'controllers/testCase';
import {
  getTestCaseAiFilterParams,
  getTestCaseAiQueryParams,
} from 'controllers/testCase/actionCreators';
import { useAiFactoryEnabled } from 'controllers/aiFactory';
import { projectKeySelector } from 'controllers/project';
import {
  locationSelector,
  TEST_CASE_LIBRARY_PAGE,
  urlFolderIdSelector,
  urlOrganizationSlugSelector,
  urlProjectSlugSelector,
} from 'controllers/pages';
import {
  NOTIFICATION_TYPES,
  NOTIFICATION_TYPOGRAPHY_COLOR_TYPES,
  WARNING_NOTIFICATION_DURATION,
  showNotification,
} from 'controllers/notification';
import { useUserPermissions } from 'hooks/useUserPermissions';
import { TMS_INSTANCE_KEY } from 'pages/inside/common/constants';
import { TestCasePageDefaultValues } from 'pages/inside/common/testCaseList/constants';
import { userIdSelector } from 'controllers/user';
import { ExtendedTestCase } from 'types/testCase';
import { findFolderById } from 'pages/inside/common/hooks';
import { useReviewQueueCount } from 'pages/inside/aiFactory/library';

import { ExpandedOptions } from '../../common/expandedOptions';
import { commonMessages } from '../commonMessages';
import { useCreateFolderModal } from './modals/createFolderModal';
import { AllTestCasesPage } from '../allTestCasesPage';
import { useNavigateToFolder } from '../hooks/useNavigateToFolder';
import { useMoveFolder } from './modals/moveFolderModal/useMoveFolder';
import { useDuplicateFolder } from './modals/duplicateFolderModal/useDuplicateFolder';
import { useFolderDragDrop } from './useFolderDragDrop';
import { useTestCase } from '../hooks/useTestCase';
import { useBatchDuplicateTestCases } from '../allTestCasesPage/batchDuplicateTestCasesModal/useBatchDuplicateTestCases';

import styles from './testCaseFolders.scss';

const cx = createClassnames(styles);

export const TestCaseFolders = () => {
  const { formatMessage } = useIntl();
  const isAiFactoryFeatureEnabled = useAiFactoryEnabled();
  const { trackEvent } = useTracking();
  const dispatch = useDispatch();
  const { openModal: openCreateFolderModal } = useCreateFolderModal();

  const handleCreateFolderClick = useCallback(() => {
    trackEvent(TEST_CASE_LIBRARY_EVENTS.CLICK_START_CREATE_FOLDER);
    openCreateFolderModal();
  }, [trackEvent, openCreateFolderModal]);

  const handleFolderTreeViewControl = useCallback(
    (elementName: FolderTreeViewControlElementName) => {
      trackEvent(TEST_CASE_LIBRARY_EVENTS.clickFolderTreeViewControl(elementName));
    },
    [trackEvent],
  );
  const { navigateToFolder, expandFoldersToLevel } = useNavigateToFolder();
  const urlFolderId = useSelector(urlFolderIdSelector);
  const { moveFolder } = useMoveFolder();
  const { duplicateFolder } = useDuplicateFolder();
  const { patchTestCase } = useTestCase();
  const { batchDuplicateTestCases } = useBatchDuplicateTestCases({ onSuccess: noop });
  const isLoadingTestCases = useSelector(isLoadingTestCasesSelector);
  const testCases = useSelector(testCasesSelector);
  const testCasesPageData = useSelector(testCasesPageSelector);
  const successfulLoadRevision = useSelector(successfulTestCasesLoadRevisionSelector);
  const settledRevision = useSelector(settledTestCasesRevisionSelector);
  const organizationSlug = useSelector(urlOrganizationSlugSelector);
  const projectSlug = useSelector(urlProjectSlugSelector);
  const projectKey = useSelector(projectKeySelector);
  const initialFolders = useSelector(foldersSelector);
  const folders = useSelector(transformedFoldersSelector);
  const areFoldersLoading = useSelector(areFoldersLoadingSelector);
  const { query } = useSelector(locationSelector);
  const userId = useSelector(userIdSelector) as string;
  const { canManageTestCases } = useUserPermissions();
  const reviewQueueCount = useReviewQueueCount(
    projectKey,
    isAiFactoryFeatureEnabled,
    successfulLoadRevision,
  );

  const urlFolderIdNumber = Number(urlFolderId);
  const activeFolder = useMemo(
    () => initialFolders.find(({ id }) => id === Number(urlFolderId)),
    [urlFolderId, initialFolders],
  );
  const userSettings = getStorageItem(`${userId}_settings`) as Record<string, unknown> | undefined;
  const savedLimit = userSettings?.testCaseListPageSize as number;
  const queryParams = useMemo(
    () => ({
      limit: Number(query?.limit) || savedLimit || TestCasePageDefaultValues.limit,
      offset: Number(query?.offset) || TestCasePageDefaultValues.offset,
      testCasesSearchParams: query?.testCasesSearchParams,
      filterPriorities: query?.filterPriorities,
      filterTags: query?.filterTags,
      ...(isAiFactoryFeatureEnabled ? getTestCaseAiFilterParams(query) : {}),
    }),
    [isAiFactoryFeatureEnabled, query, savedLimit],
  );

  const searchExtraFilters = useMemo(
    () => buildFolderFilterParams(queryParams.filterPriorities, queryParams.filterTags),
    [queryParams.filterPriorities, queryParams.filterTags],
  );

  const currentQueryKey = useMemo(
    () =>
      [
        urlFolderId ?? '',
        queryParams.limit,
        queryParams.offset,
        queryParams.testCasesSearchParams ?? '',
        queryParams.filterPriorities ?? '',
        queryParams.filterTags ?? '',
        queryParams.lifecycle ?? '',
        queryParams.hasAi === undefined ? '' : String(queryParams.hasAi),
        queryParams.iterationId ?? '',
      ].join('|'),
    [
      urlFolderId,
      queryParams.limit,
      queryParams.offset,
      queryParams.testCasesSearchParams,
      queryParams.filterPriorities,
      queryParams.filterTags,
      queryParams.lifecycle,
      queryParams.hasAi,
      queryParams.iterationId,
    ],
  );
  const [loadedQueryKey, setLoadedQueryKey] = useState<string | null>(null);
  const requestQueryKeyRef = useRef(currentQueryKey);

  // Keep the latest URL query key. Settlement must follow SET/CLEAR (settledRevision),
  // not STOP_LOADING — takeLatest cancellation also stops loading and would mark the
  // next page as loaded while Redux still holds the previous rows. With takeLatest,
  // a successful SET always belongs to the latest dispatched query.
  useEffect(() => {
    requestQueryKeyRef.current = currentQueryKey;
  }, [currentQueryKey]);

  useEffect(() => {
    if (settledRevision > 0) {
      setLoadedQueryKey(requestQueryKeyRef.current);
    }
  }, [settledRevision]);

  const isTestCasesQueryStale = loadedQueryKey !== currentQueryKey;

  const navigateToAllTestCases = useCallback(() => {
    dispatch({
      type: TEST_CASE_LIBRARY_PAGE,
      payload: {
        organizationSlug,
        projectSlug,
      },
      query: {
        ...(query?.testCasesSearchParams && { testCasesSearchParams: query.testCasesSearchParams }),
        ...(query?.filterPriorities && { filterPriorities: query.filterPriorities }),
        ...(query?.filterTags && { filterTags: query.filterTags }),
        ...(isAiFactoryFeatureEnabled ? getTestCaseAiQueryParams(query) : {}),
      },
    });
  }, [dispatch, isAiFactoryFeatureEnabled, organizationSlug, projectSlug, query]);

  useEffect(() => {
    if (urlFolderId && !activeFolder) {
      navigateToAllTestCases();

      dispatch(
        showNotification({
          messageId: 'redirectWarningMessage',
          type: NOTIFICATION_TYPES.WARNING,
          typographyColor: NOTIFICATION_TYPOGRAPHY_COLOR_TYPES.BLACK,
          duration: WARNING_NOTIFICATION_DURATION,
        }),
      );
    }
  }, [activeFolder, urlFolderId, dispatch, navigateToAllTestCases]);

  useEffect(() => {
    if (urlFolderId) {
      dispatch(
        getTestCaseByFolderIdAction({
          folderId: urlFolderIdNumber,
          ...queryParams,
        }),
      );

      expandFoldersToLevel(urlFolderIdNumber);
    } else if (!activeFolder && urlFolderId === '') {
      dispatch(getAllTestCasesAction(queryParams));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    urlFolderId,
    queryParams.limit,
    queryParams.offset,
    queryParams.testCasesSearchParams,
    queryParams.filterPriorities,
    queryParams.filterTags,
    queryParams.lifecycle,
    queryParams.hasAi,
    queryParams.iterationId,
  ]);

  const handleFolderClick = (id: number) => {
    navigateToFolder({ folderId: id });
  };

  const renderCreateFolderButton = () =>
    canManageTestCases ? (
      <Button
        variant="text"
        icon={<PlusIcon />}
        className={cx('sidebar-actions__create')}
        adjustWidthOn="content"
        onClick={handleCreateFolderClick}
      >
        {formatMessage(commonMessages.createFolder)}
      </Button>
    ) : null;

  // The dragged folder shows a spinner and cannot be dragged again until its request finishes.
  const [pendingFolderIds, setPendingFolderIds] = useState<number[]>([]);
  const runFolderDrop = (folderId: number, operation: () => Promise<void>) => {
    if (pendingFolderIds.includes(folderId)) {
      return;
    }

    setPendingFolderIds((ids) => [...ids, folderId]);
    // Fire-and-forget: moveFolder/duplicateFolder report their own errors, and the catch below
    // swallows anything else so the returned promise never rejects.
    void operation()
      .catch(noop)
      .finally(() => setPendingFolderIds((ids) => ids.filter((id) => id !== folderId)));
  };

  const { handleMoveFolder, handleDuplicateFolder } = useFolderDragDrop({
    folders: initialFolders,
    onMove: (params) => {
      runFolderDrop(params.folderId, () =>
        moveFolder({ ...params, parentTestFolderId: params.parentFolderId }),
      );
    },
    onDuplicate: (params) => {
      runFolderDrop(params.folderId, () => duplicateFolder(params));
    },
  });

  const handleMoveTestCase = useCallback(
    async (testCase: ExtendedTestCase, targetFolderId: number) => {
      const destinationFolder = findFolderById(folders, targetFolderId);

      if (!destinationFolder) return;

      const destinationFolderPayload: FolderWithFullPath = {
        id: destinationFolder.id,
        name: destinationFolder.name,
        description: destinationFolder.description ?? '',
        fullPath: '',
      };

      await patchTestCase({
        testCaseId: testCase.id,
        testCasesSourceFolderId: testCase.testFolder?.id,
        destinationFolder: destinationFolderPayload,
        successMessageId: 'testCaseMovedSuccessWithDetails',
        successMessageValues: {
          testCaseName: testCase.name,
          folderName: destinationFolder.name,
        },
      });
    },
    [folders, patchTestCase],
  );

  const handleDuplicateTestCase = useCallback(
    async (testCase: ExtendedTestCase, targetFolderId: number) => {
      const destinationFolder = findFolderById(folders, targetFolderId);

      if (!destinationFolder) return;

      await batchDuplicateTestCases({
        testCaseIds: [testCase.id],
        testFolderId: destinationFolder.id,
        successMessageId: 'testCaseDuplicatedSuccessWithDetails',
        successMessageValues: {
          testCaseName: testCase.name,
          folderName: destinationFolder.name,
        },
      });
    },
    [folders, batchDuplicateTestCases],
  );

  return (
    <ExpandedOptions
      activeFolderId={urlFolderIdNumber || null}
      folders={folders}
      instanceKey={TMS_INSTANCE_KEY.TEST_CASE}
      searchQuery={queryParams.testCasesSearchParams}
      searchExtraFilters={searchExtraFilters}
      setAllTestCases={navigateToAllTestCases}
      onFolderClick={handleFolderClick}
      renderCreateFolderButton={renderCreateFolderButton}
      onMoveFolder={canManageTestCases ? handleMoveFolder : undefined}
      onDuplicateFolder={canManageTestCases ? handleDuplicateFolder : undefined}
      onMoveTestCase={canManageTestCases ? handleMoveTestCase : undefined}
      onDuplicateTestCase={canManageTestCases ? handleDuplicateTestCase : undefined}
      onFolderTreeViewControl={handleFolderTreeViewControl}
      pendingFolderIds={pendingFolderIds}
    >
      <AllTestCasesPage
        testCases={testCases}
        testCasesPageData={testCasesPageData}
        instanceKey={TMS_INSTANCE_KEY.TEST_CASE}
        isLoading={isLoadingTestCases || isTestCasesQueryStale || areFoldersLoading}
        reviewQueueCount={reviewQueueCount}
      />
    </ExpandedOptions>
  );
};
